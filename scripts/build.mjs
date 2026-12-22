import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(), web=path.join(root,'web');
const assets={};
for(const f of fs.readdirSync(web)){let ext=path.extname(f),type=({'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'})[ext];if(type)assets['/'+f]={type,body:fs.readFileSync(path.join(web,f),'utf8')};}
if(!assets['/index.html'])throw Error('index.html missing');
const engines=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine','autocable-engine','academy-engine','access-engine'].map(n=>fs.readFileSync(path.join(web,n+'.js'),'utf8')).join('\n');
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/index.js','const SITE_ASSETS = '+JSON.stringify(assets)+';\n'+engines+'\n'+fs.readFileSync('worker/index.js','utf8'));
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Worker built:',Object.keys(assets).length,'assets');
