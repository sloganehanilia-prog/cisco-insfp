const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('dist/index.html','utf8');
const registry=new Map();
function elem(key){
 if(registry.has(key))return registry.get(key);
 let e={tagName:'div',value:'',style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},innerHTML:'',innerText:'',textContent:'',options:[],selectedOptions:[],children:[],clientWidth:960,clientHeight:500,append(){},prepend(){},insertBefore(){},remove(){},setAttribute(){},focus(){},querySelectorAll(){return []},querySelector(k){return elem(k)},addEventListener(){},getBoundingClientRect:()=>({width:960,height:500,left:0,top:0,bottom:500,right:960}),closest(){return elem('parent')},scrollIntoView(){},replaceChildren(){},showModal(){},close(){}};
 Object.defineProperty(e,'innerHTML',{get(){return this._html||''},set(value){this._html=value;this.options=[...String(value).matchAll(/<option value="([^"]*)"/g)].map(m=>({value:m[1],remove(){e.options=e.options.filter(x=>x!==this)}}));}});
 registry.set(key,e);return e;
}
const doc={...elem('doc'),body:elem('body'),documentElement:elem('html'),createElement:n=>elem('created:'+n),getElementById:n=>elem('#'+n)};
const env=vm.createContext({console,document:doc,location:{hash:'#lab'},localStorage:{getItem:()=>null,setItem(){}},window:{addEventListener(){},scrollTo(){}},setTimeout(){},clearTimeout(){},requestAnimationFrame(){},cancelAnimationFrame(){},CSS:{escape:String},assert,URL,Intl,structuredClone});
for(const [,f] of html.matchAll(/<script src="(.*?)"/g)){const src=fs.readFileSync('dist/'+f,'utf8');vm.runInContext(src,env,{filename:f})}
vm.runInContext(`
const markup19=labPage();
for(const id of ['officeLab','addDiagramZone','modelCats','academyWifi','sendPing'])assert.ok(markup19.includes('id="'+id+'"'),id);
assert.ok(markup19.includes('data-cat="diagram"'));
pro.filter='diagram';renderModels();assert.equal(($('#modelList').innerHTML.match(/data-model=/g)||[]).length,9);
restoreState(officeLab());
assert.equal(labStateError(lab),'');
assert.equal(lab.links.length,5);
assert.ok(tracePing(lab,device(lab,'lap'),device(lab,'pr').interfaces.eth0.ip).ok);
for(const m of MODELS.filter(x=>x.glyph)){
 addModel(m.id,{x:4,y:4});assert.equal(currentDevice().model,m.id);
 assert.ok($('#proNodes').innerHTML.includes('network-glyph'));assert.ok($('#deviceInspector').innerHTML.includes(m.name));
 assert.ok($('#pingDest').innerHTML.includes(currentDevice().id));
 for(const t of ['config','routes','ports']){pro.inspector=t;renderInspector()}
 assert.equal(labStateError(lab),'');removeDevice(lab.selected);
}
console.log('PASS Integrated JS / lab controls, 9 profiles, inspectors, scenario, rendering + deletion');
`,env);
