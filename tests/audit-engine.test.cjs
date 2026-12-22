const fs=require('fs'),vm=require('vm');
const src=['engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+String.raw`
function assert(x,m){if(!x)throw Error(m)}
let copy=x=>JSON.parse(JSON.stringify(x));
for(let scenario of ['free','route','vlan','trunk','diagnostic','dhcp','services','internet']){
 let s=initial(scenario);migrateLab(s);assert(!labStateError(s),scenario+': '+labStateError(s));assert(!labStateError(normalizeLabTransient(copy(s))),scenario+' restored');
}
let s=initial('services');migrateLab(s);let srv=device(s,'srv1'),a=device(s,'p1'),sw=device(s,'s1'),r=device(s,'r1');
for(let mutate of [
 x=>x.devices[0]=null,x=>delete x.devices[0].interfaces,x=>x.devices[0].mode='oops',x=>x.links[0].ap='constructor',x=>x.links.push({...x.links[0],id:'L99'}),x=>x.devices[0].interfaces['gi0/0'].allowed='20-10',x=>x.devices[0].dhcp={pools:null,excluded:[]},x=>x.devices[0].model='not-a-model',x=>x.devices[0].logs=[null],x=>x.devices[0].interfaces['gi0/0'].rates='bad'
]){let bad=copy(s);mutate(bad);assert(labStateError(bad),'Malformed data rejected safely');}
assert(!getPort(r,'constructor'),'Only existing interface keys permitted');
assert(!validVlanList('20-10')&&validVlanList('1,10-20,40'),'VLAN range validation');
assert(isUsableHost('10.0.0.1','255.255.255.0')&&!isUsableHost('10.0.0.255','255.255.255.0')&&isUsableHost('10.0.0.0','255.255.255.254'),'Usable IPv4 host rules');
Object.assign(srv.interfaces.eth0,{ip:'192.168.10.2',mask:'255.255.255.0'});srv.gateway='192.168.10.1';
assert(configureServerPool(srv,'192.168.10.20','192.168.10.99','255.255.255.0','192.168.10.1','192.168.10.50',1).error,'DNS outside scope required');
assert(!configureServerPool(srv,'192.168.10.20','192.168.10.99','255.255.255.0','192.168.10.1','192.168.10.2',1).error,'Pool accepted');
assert(!execCmd(s,srv,'service dhcp on').error,'Start DHCP');assert(!execCmd(s,a,'ipconfig /renew').error,'Renew DHCP');
assert(a.serviceResult.configStamp===networkConfigStamp(s),'Fresh trace stamp');
assert(addressPlan(s).find(row=>row.device==='PC1').source==='DHCP','Address inventory DHCP');
assert(!labStateError(s),'Configured server and lease pass validation');
s.links.find(l=>l.a==='p1').length=101;assert(a.serviceResult.configStamp!==networkConfigStamp(s),'Changed cable invalidates trace');s.links.find(l=>l.a==='p1').length=3;
srv.power=false;assert(extraLabIssues(s).some(x=>x.level==='Bail DHCP'),'Stale DHCP lease detected');srv.power=true;
assert(statusPort(s,srv,'eth0')==='up','Server port up');srv.power=false;assert(statusPort(s,srv,'eth0')==='administratively down','Powered-off port down');srv.power=true;
let t=initial('trunk');migrateLab(t);let s1=device(t,'s1'),s2=device(t,'s2');
s1.vlans[10]='TP';s2.vlans[10]='TP';for(const d of [s1,s2]){let p=d.interfaces['gi0/2'];p.mode='trunk';p.allowed='10';}
let svi=port('vlan10','router');Object.assign(svi,{vlan:10,up:true,ip:'192.168.10.1',mask:'255.255.255.0'});s1.interfaces.vlan10=svi;
assert(statusPort(t,s1,'vlan10')==='up','SVI operational via trunk alone');
s1.interfaces['gi0/2'].duplex='half';s2.interfaces['gi0/2'].duplex='full';assert(extraLabIssues(t).some(x=>x.level==='Duplex'),'Duplex mismatch reported as warning');
let routed=initial('route');migrateLab(routed);let ra=device(routed,'r1'),rb=device(routed,'r2');
Object.assign(ra.interfaces['gi0/0'],{up:true,ip:'192.168.10.1',mask:'255.255.0.0'});
Object.assign(ra.interfaces['gi0/1'],{up:true,ip:'10.0.0.1',mask:'255.255.255.252'});
Object.assign(rb.interfaces['gi0/0'],{up:true,ip:'10.0.0.2',mask:'255.255.255.252'});
Object.assign(rb.interfaces['gi0/1'],{up:true,ip:'192.168.20.1',mask:'255.255.255.0'});
ra.routes=[{net:'192.168.20.0',mask:'255.255.255.0',next:'10.0.0.2'}];
rb.routes=[{net:'192.168.10.0',mask:'255.255.255.0',next:'10.0.0.1'}];
assert(tracePing(routed,device(routed,'p1'),'192.168.20.10').ok,'More specific static route wins over broad connected route');
let restored=normalizeLabTransient(copy(s));assert(!device(restored,'p1').serviceResult&&device(restored,'p1').dhcpLease,'Restore keeps configuration, removes stale operational report');
console.log('PASS: 7 scenarios, 10 malformed inputs, IPv4/VLAN validation, server pool, trace invalidation, DHCP inventory, stale lease, power, trunk SVI and duplex diagnostic');
`;
vm.runInNewContext(src,{console});
