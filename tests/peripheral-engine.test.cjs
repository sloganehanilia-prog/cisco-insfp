const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine','autocable-engine','academy-engine','access-engine','peripheral-engine'];
vm.runInNewContext(files.map(f=>fs.readFileSync('web/'+f+'.js','utf8')).join('\n')+String.raw`
const setup=()=>({...initial('free'),devices:[],links:[],scenario:'free',uid:100,selected:null});
const add=(s,m,id=m)=>{const x=modelDevice(m,id,id,40,40);s.devices.push(x);return x};
const validate=s=>assert.equal(labStateError(s),'');
const ok=r=>{assert.ok(r.ok,JSON.stringify(r));return r};
const renew=(s,d)=>{const r=execCmd(s,d,'ipconfig /renew');assert.ok(!r.error,r.text);return r};
for(const [model] of ENDPOINTS){
 for(const media of ['rj45','wifi']){
 let s=setup(),r=add(s,'dsl-router','mr'),cloud=add(s,'wan-cloud','isp'),p=add(s,model,'user'),pc=add(s,'pc','peer');
 ok(applyAccessLink(s,r.id,cloud.id,'adsl-rj11'));
 ok(selectMedium(s,p,media));const link=ok(applyAutoCable(s,p.id,r.id)).link;
 assert.equal(link.kind==='wifi',media==='wifi');ok(applyAutoCable(s,r.id,pc.id));migrateLab(s);validate(s);
 renew(s,p);renew(s,pc);assert.notEqual(p.interfaces.eth0.ip,pc.interfaces.eth0.ip);
 ok(tracePing(s,pc,p.interfaces.eth0.ip));ok(tracePing(s,p,pc.interfaces.eth0.ip));ok(tracePing(s,p,'192.168.10.1'));
 ok(wanResult(s,p,'203.0.113.10','ICMP',true));validate(s);
 const dns=execCmd(s,p,'nslookup google.com');assert.equal(dns.resolvedIP,'203.0.113.10',dns.text);
 const web=execCmd(s,p,'https google.com');assert.match(web.text,/200 OK/);
 const restored=normalizeLabTransient(JSON.parse(JSON.stringify(s)));migrateLab(restored);validate(restored);
 assert.equal(device(restored,p.id).interfaces.eth0.media,media);ok(tracePing(restored,device(restored,pc.id),p.interfaces.eth0.ip));
 assert.equal(selectMedium(s,p,media==='wifi'?'rj45':'wifi').ok,false);
 if(media==='wifi'){p.wifi={ssid:'incorrect',security:'wpa2'};assert.equal(physicalStatus(s,link).code,'wifi-profile');assert.equal(tracePing(s,pc,p.interfaces.eth0.ip).ok,false);delete p.wifi;}
 p.power=false;assert.equal(peripheralExchange(s,pc,p).ok,false);p.power=true;
 s.links=s.links.filter(x=>x!==link);assert.equal(peripheralExchange(s,pc,p).ok,false);
 }
 console.log('OK',model,'Ethernet et Wi-Fi, DHCP + DNS + ICMP + NAT + HTTPS, pannes et restauration');
}
let s=setup(),ap=add(s,'wifi-ap','ap'),sw=add(s,'legacy-sw','sw'),p=add(s,'printer','print'),q=add(s,'laptop','lap');
ok(associateWifi(s,ap.id,p.id));ok(applyAutoCable(s,ap.id,sw.id));ok(applyAutoCable(s,q.id,sw.id));
execCmd(s,p,'ip 192.168.1.8 255.255.255.0');execCmd(s,q,'ip 192.168.1.9 255.255.255.0');
ok(peripheralExchange(s,q,p));validate(s);
let old=setup();add(old,'legacy-sw','s1');old.diagram={objects:[{id:'diagram-pr',name:'IMP1',model:'printer',x:1,y:2}],labels:{'diagram-pr':'Accueil'},groups:[],demoLinks:[{a:'diagram-pr',b:'s1',media:'ethernet',on:true}]};
migrateLab(old);migrateLab(old);validate(old);assert.equal(old.links.length,1);assert.equal(old.devices.length,2);assert.equal(old.diagram.labels['diagram-pr'],'Accueil');assert.equal(old.diagram.objects.length,0);
console.log('OK AP et switch, migration V18');
`,{assert,console});
