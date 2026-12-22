const fs=require('fs'), vm=require('vm');
const code=fs.readFileSync('web/engine.js','utf8')+'\n'+fs.readFileSync('web/pro-engine.js','utf8')+'\n'+String.raw`
function check(){
 const assert=(x,m)=>{if(!x)throw new Error(m)};
 function cli(s,id,commands){let d=device(s,id);for(let c of commands.split(';')){let r=execCmd(s,d,c);assert(!r.error,id+' '+c+' '+r.text)}}
 let v=initial('vlan');migrateLab(v);
 let r=tracePing(v,device(v,'p1'),'192.168.10.11');
 assert(r.ok&&r.steps.length===4,'successful request + reply with switch hops '+JSON.stringify(r));
 cli(v,'s1','enable;configure terminal;vlan 10;name ETUDIANTS;exit;interface fa0/1;switchport access vlan 10;end');
 r=tracePing(v,device(v,'p1'),'192.168.10.11');assert(!r.ok&&r.diagnostic.code==='vlan-mismatch'&&r.diagnostic.at==='s1','VLAN mismatch: '+JSON.stringify(r));
 cli(v,'s1','configure terminal;interface fa0/2;switchport access vlan 10;end');
 assert(tracePing(v,device(v,'p1'),'192.168.10.11').ok,'VLAN repaired');
 cli(v,'s1','configure terminal;interface fa0/2;shutdown;end');r=tracePing(v,device(v,'p1'),'192.168.10.11');assert(!r.ok&&r.diagnostic.code==='shutdown','shutdown error');
 cli(v,'s1','configure terminal;interface fa0/2;no shutdown;end');v.links[0].length=140;r=tracePing(v,device(v,'p1'),'192.168.10.11');assert(!r.ok&&r.diagnostic.code==='length','length error');
 v.links[0].length=3;v.links[0].kind='om4';r=tracePing(v,device(v,'p1'),'192.168.10.11');assert(!r.ok&&r.diagnostic.code==='media','media mismatch');
 v.links[0].kind='cat6a';assert(tracePing(v,device(v,'p1'),'192.168.10.11').ok,'link restored');
 let t=initial('trunk');migrateLab(t);for(let id of ['s1','s2'])cli(t,id,'enable;configure terminal;vlan 10;name STUDENTS;exit;interface fa0/1;switchport access vlan 10;exit;interface gi0/2;switchport mode trunk;switchport trunk allowed vlan 10;end');
 r=tracePing(t,device(t,'p1'),'192.168.10.11');assert(r.ok&&r.steps.length===6,'trunk path');
 cli(t,'s2','configure terminal;interface gi0/2;switchport trunk allowed vlan 20;end');r=tracePing(t,device(t,'p1'),'192.168.10.11');assert(!r.ok&&r.diagnostic.code==='trunk-allow','trunk VLAN error: '+JSON.stringify(r));
 let rt=initial('route');migrateLab(rt);cli(rt,'r1','enable;configure terminal;interface gi0/0;ip address 192.168.10.1 255.255.255.0;no shutdown;exit;interface gi0/1;ip address 10.0.0.1 255.255.255.252;no shutdown;exit;ip route 192.168.20.0 255.255.255.0 10.0.0.2;end');
 cli(rt,'r2','enable;configure terminal;interface gi0/0;ip address 10.0.0.2 255.255.255.252;no shutdown;exit;interface gi0/1;ip address 192.168.20.1 255.255.255.0;no shutdown;exit;end');
 r=tracePing(rt,device(rt,'p1'),'192.168.20.10');assert(!r.ok&&r.diagnostic.phase==='reply'&&r.diagnostic.code==='no-route'&&r.diagnostic.at==='r2','reverse route error: '+JSON.stringify(r));
 cli(rt,'r2','configure terminal;ip route 192.168.10.0 255.255.255.0 10.0.0.1;end');r=tracePing(rt,device(rt,'p1'),'192.168.20.10');assert(r.ok&&r.steps.length===6,'route round trip: '+JSON.stringify(r));
 device(rt,'p1').gateway='';r=tracePing(rt,device(rt,'p1'),'192.168.20.10');assert(!r.ok&&r.diagnostic.code==='no-gateway','missing gateway');
 let a=modelDevice('dc800','a','A',20,20),b=modelDevice('dc800','b','B',80,80),s={devices:[a,b],links:[]};let l={id:'l1',a:'a',ap:'eight0/1',b:'b',bp:'eight0/1',kind:'aoc',length:3};s.links=[l];assert(physicalStatus(s,l).speed===800000,'800G direct attach');
 let ra=modelDevice('legacy-r','ra','RA',10,10),rb=modelDevice('legacy-r','rb','RB',90,90);ra.interfaces['se0/0'].up=true;rb.interfaces['se0/0'].up=true;let w={id:'l2',a:'ra',ap:'se0/0',b:'rb',bp:'se0/0',kind:'serial',length:3},ss={devices:[ra,rb],links:[w]};assert(physicalStatus(ss,w).code==='clock','DCE clock missing');ra.interfaces['se0/0'].clock=64000;assert(physicalStatus(ss,w).data,'serial connected');
 let fault=initial('diagnostic');let pc=device(fault,'p1'),sw=device(fault,'s1');assert(tracePing(fault,pc,'192.168.10.11').diagnostic.code==='length','diagnostic TP first fault');fault.links[0].length=3;assert(tracePing(fault,pc,'192.168.10.11').diagnostic.code==='shutdown','diagnostic TP second fault');sw.interfaces['fa0/2'].up=true;assert(tracePing(fault,pc,'192.168.10.11').diagnostic.code==='vlan-mismatch','diagnostic TP third fault');sw.interfaces['fa0/2'].vlan=10;assert(tracePing(fault,pc,'192.168.10.11').ok,'diagnostic TP fully repaired');
 return 'PASS: physical compatibility, length, power/admin, 800G, serial clock, exact VLAN and trunk failures, forward/reverse routed ICMP, gateway diagnostics';
}
check()`;
console.log(vm.runInNewContext(code));
