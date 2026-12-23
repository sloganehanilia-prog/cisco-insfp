/* Test the independent educational activity state; no network calls or protocol tests. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const web=path.join(__dirname,'../web'),read=f=>fs.readFileSync(path.join(web,f),'utf8');
const env={console,lab:{devices:[{id:'p1',name:'PC1',x:25,y:30},{id:'p2',name:'PC2',x:40,y:50}],links:[]},pro:{diagramSelection:null},MODELS:[],$$:()=>[], $:()=>null,esc:String,toast:()=>{},persistPro:()=>{},suggestGridPlacement:()=>({x:50,y:45}),gridPoint:p=>p,renderCanvas:()=>{},renderInspector:()=>{},renderConsole:()=>{},renderCli:()=>{},renderPorts:()=>{},renderNetworkConfig:()=>{},renderModels:()=>{},labPage:()=>'',selectNode:()=>{},removeDevice:()=>{},removeSelection:()=>{},addModel:()=>{},optionModels:()=>'<option>normal</option>',refreshPingOptions:()=>{},submitPro:()=>{},initLab:()=>{},isAccessModem:()=>false};
vm.createContext(env);vm.runInContext(read('diagram-ui.js'),env);vm.runInContext(read('peripheral-demo.js'),env);
const run=s=>vm.runInContext(s,env);
run('selectDiagram=function(id){pro.diagramSelection=id};renderInspector=()=>{};renderConsole=()=>{};');
assert.equal(run('Object.keys(PERIPHERAL_DEMOS).length'),9);
run('for(const p of DIAGRAM_CATALOG)addDiagramObject(p.id)');
assert.equal(env.lab.diagram.objects.length,9);
const get=model=>env.lab.diagram.objects.find(x=>x.model===model).id;
for(const o of env.lab.diagram.objects)assert.equal(run('demoActivity('+JSON.stringify(o.id)+').ok'),false);
for(const o of env.lab.diagram.objects){
 const profile=run('PERIPHERAL_DEMOS['+JSON.stringify(o.model)+']');
 for(const media of profile.media){
   const r=run('demoCreate('+JSON.stringify(o.id)+',"p1",'+JSON.stringify(media)+')');
   assert.equal(r.ok,true,o.model+' '+media);assert.equal(run('demoActivity('+JSON.stringify(o.id)+').ok'),true);
 }
}
assert.equal(run('demoCreate('+JSON.stringify(get('printer'))+',"p2","wifi").ok'),false);
assert.equal(run('demoCreate('+JSON.stringify(get('tablet'))+',"p2","ethernet").ok'),false);
assert.equal(run('demoCreate('+JSON.stringify(get('printer'))+',"p1","ethernet").ok'),false);
assert.equal(run('demoCreate("missing","p1","ethernet").ok'),false);
const printer=get('printer'),wifi=get('printer-wifi');
assert.equal(run('demoCreate('+JSON.stringify(printer)+','+JSON.stringify(wifi)+',"ethernet").ok'),true);
run('for(const l of demoLinksFor('+JSON.stringify(printer)+'))l.on=false');
assert.equal(run('demoActivity('+JSON.stringify(printer)+').ok'),false);
const originalCount=env.lab.diagram.demoLinks.length;
env.lab=JSON.parse(JSON.stringify(env.lab));assert.equal(run('demoState().length'),originalCount);
assert.equal(run('demoActivity('+JSON.stringify(printer)+').ok'),false);
assert.equal(run('demoActivity('+JSON.stringify(wifi)+').ok'),true);
run('removeDiagram(diagramState().objects.find(x=>x.model==="printer"))');
assert.equal(run('demoLinksFor('+JSON.stringify(printer)+').length'),0);
assert.equal(run('demoState().every(x=>x.a!=='+JSON.stringify(printer)+'&&x.b!=='+JSON.stringify(printer)+')'),true);
run('demoRemoveFor("p1")');assert.equal(run('demoState().some(x=>x.a==="p1"||x.b==="p1")'),false);
assert.deepEqual(env.lab.links,[]);assert.equal(env.lab.devices.length,2);
env.lab.diagram.demoLinks.push({id:'bad',a:'p1',b:'p2',media:'wifi',on:true});env.lab=JSON.parse(JSON.stringify(env.lab));assert.equal(run('demoState().some(x=>x.id==="bad")'),false);
assert.ok(read('index.html').indexOf('peripheral-demo.js')>read('index.html').indexOf('diagram-ui.js'));
console.log('PASS — 9 independent activity profiles, media choices, activation/suspension, duplicate prevention, deletion, saved state, old-project normalization and separation from network data.');
