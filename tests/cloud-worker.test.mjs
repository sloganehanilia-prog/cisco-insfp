import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from '../dist/server/index.js';
const engine=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine','autocable-engine','academy-engine'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n');
const state=JSON.parse(vm.runInNewContext(engine+'\nJSON.stringify(examTemplate("ospf"))',{console}));
const store=new Map();
const BUCKET={
 async put(key,body,options){store.set(key,{key,body,uploaded:new Date(),customMetadata:options.customMetadata});},
 async list({prefix,limit}){return {objects:[...store.values()].filter(x=>x.key.startsWith(prefix)).slice(0,limit)}},
 async get(key){return store.get(key)||null},
 async head(key){return store.get(key)||null},
 async delete(key){store.delete(key)}
};
const make=(path='',method='GET',user='u1',body,extra={})=>new Request('https://netlab.test/api/netlab/projects'+path,{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),'Content-Type':'application/json',...extra},...(body!==undefined?{body:JSON.stringify(body)}:{})});
const call=(...a)=>worker.fetch(make(...a),{BUCKET});
let r=await call('','GET',null);assert.equal(r.status,401);
r=await worker.fetch(new Request('https://netlab.test/'),{BUCKET});assert.equal(r.status,200);assert.match(await r.text(),/academy-ui.js/);
r=await worker.fetch(new Request('https://netlab.test/academy-engine.js'),{BUCKET});assert.equal(r.status,200);assert.match(await r.text(),/dynamicTopology/);
r=await call('','POST','u1',{name:'TP OSPF',state,progress:{learned:['base-0','bad'],scores:{ospf:{score:15,date:'2026-12-21'}}}});assert.equal(r.status,201);let {id}=await r.json();
r=await call();assert.equal((await r.json()).projects.length,1);
r=await call('','GET','u2');assert.equal((await r.json()).projects.length,0);
r=await call('/'+id,'GET','u2');assert.equal(r.status,404);
r=await call('/'+id,'DELETE','u2');assert.equal(r.status,404);
r=await call('/'+id);assert.equal(r.status,200);let saved=await r.json();assert.deepEqual(saved.state,state);assert.deepEqual(saved.progress.learned,['base-0']);assert.equal(saved.progress.scores.ospf.score,15);
r=await call('','POST','u1',{name:'bad',state:{}});assert.equal(r.status,400);
r=await call('','POST','u1',{name:'test',state}, {'Sec-Fetch-Site':'cross-site'});assert.equal(r.status,403);
r=await call('','POST','u1',{name:'test',state,progress:{junk:'x'.repeat(2*1024*1024)}});assert.equal(r.status,400);
r=await call('/'+id,'DELETE','u1');assert.equal(r.status,200);assert.equal(store.size,0);
r=await worker.fetch(make(),{});assert.equal(r.status,503);
console.log('Cloud Worker : création, liste, relecture, suppression, identité, séparation des comptes, validation et limites — PASS (stockage simulé en test).');
