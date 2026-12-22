const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const program=fs.readFileSync('web/engine.js','utf8')+`
function test(){
const assert=(x,m)=>{if(!x)throw new Error(m)};
function cli(s,id,commands){const d=device(s,id);for(let c of commands.split(';')){let r=execCmd(s,d,c);assert(!r.error,id+' '+c+' '+r.text)}}
let v=initial('vlan');
assert(ping(v,device(v,'p1'),'192.168.10.11').ok,'same default VLAN');
cli(v,'s1','enable;configure terminal;vlan 10;name ETUDIANTS;exit;interface fa0/1;switchport mode access;switchport access vlan 10;exit');
assert(!ping(v,device(v,'p1'),'192.168.10.11').ok,'separate VLANs');
cli(v,'s1','interface fa0/2;switchport mode access;switchport access vlan 10;end;copy running-config startup-config');
assert(ping(v,device(v,'p1'),'192.168.10.11').ok,'same VLAN 10');
assert(device(v,'s1').saved===running(device(v,'s1')),'saved config');
cli(v,'s1','configure terminal;interface fa0/1;shutdown');
assert(!ping(v,device(v,'p1'),'192.168.10.11').ok,'shutdown');
let t=initial('trunk');
for(let id of ['s1','s2'])cli(t,id,'enable;configure terminal;vlan 10;name STUDENTS;exit;interface fa0/1;switchport access vlan 10;exit;interface gi0/2;switchport mode trunk;switchport trunk allowed vlan 10;end');
assert(ping(t,device(t,'p1'),'192.168.10.11').ok,'trunk ping');
let r=initial('route');
assert(!ping(r,device(r,'p1'),'192.168.20.10').ok,'not configured');
cli(r,'r1','enable;configure terminal;interface gi0/0;ip address 192.168.10.1 255.255.255.0;no shutdown;exit;interface gi0/1;ip address 10.0.0.1 255.255.255.252;no shutdown;exit;ip route 192.168.20.0 255.255.255.0 10.0.0.2;end');
cli(r,'r2','enable;configure terminal;interface gi0/0;ip address 10.0.0.2 255.255.255.252;no shutdown;exit;interface gi0/1;ip address 192.168.20.1 255.255.255.0;no shutdown;exit');
assert(!ping(r,device(r,'p1'),'192.168.20.10').ok,'missing reverse route');
cli(r,'r2','ip route 192.168.10.0 255.255.255.0 10.0.0.1;end;show ip route');
assert(ping(r,device(r,'p1'),'192.168.20.10').ok,'static route round trip');
assert(maskPrefix('255.255.128.0')===17,'mask');
assert(maskPrefix('255.0.255.0')===-1,'invalid mask');
return 'PASS: VLAN isolation, trunk transport, route round-trip, interface state, config persistence and masks';
}
test()`;
console.log(vm.runInNewContext(program));
