import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../dist/server/index.js';
for(const [name,type] of [['favicon.svg','image/svg+xml'],['favicon-32.png','image/png'],['favicon.ico','image/x-icon'],['apple-touch-icon.png','image/png']]){
 const res=await worker.fetch(new Request('https://netlab.test/'+name),{});
 assert.equal(res.status,200);assert.ok(res.headers.get('Content-Type').startsWith(type));
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync('web/'+name));
 const head=await worker.fetch(new Request('https://netlab.test/'+name,{method:'HEAD'}),{});
 assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
}
const res=await worker.fetch(new Request('https://netlab.test/'),{});
const html=await res.text();
for(const name of ['favicon.svg','favicon-32.png','favicon.ico','apple-touch-icon.png'])assert.ok(html.includes('href="/'+name+'"'));
console.log('Favicon : 4 formats servis et référencés, contenu binaire intact.');
