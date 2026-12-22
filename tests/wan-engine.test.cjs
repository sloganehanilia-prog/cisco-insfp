const fs=require('fs'),vm=require('vm');
const src=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+String.raw`
function assert(x,m){if(!x)throw Error(m)}
let s=initial('internet'),r=device(s,'r1'),pc=device(s,'p1'),pc2=device(s,'p2'),cloud=device(s,'isp1');
function cmd(d,c){let res=execCmd(s,d,c);assert(!res.error,c+' → '+res.text);return res}
function fail(d,c){let res=execCmd(s,d,c);assert(res.error,c+' should fail: '+res.text);return res}
assert(isWanCloud(cloud)&&!labStateError(s),'TP7 state valid: '+labStateError(s));assert(!wanResult(s,pc,'203.0.113.10').ok,'Default route required');
cmd(r,'en');cmd(r,'conf t');cmd(r,'ip route 0.0.0.0 0.0.0.0 198.51.100.1');
assert(wanResult(s,pc,'203.0.113.10').diagnostic.code==='nat-required','NAT required for private LAN');
fail(pc,'nslookup google.com');
cmd(r,'int gi0/0');cmd(r,'ip nat inside');cmd(r,'exit');cmd(r,'int gi0/1');cmd(r,'ip nat outside');cmd(r,'exit');cmd(r,'access-list 1 permit 192.168.10.0 0.0.0.255');cmd(r,'ip nat inside source list 1 interface gi0/1 overload');cmd(r,'end');
let t=wanResult(s,pc,'203.0.113.10','ICMP',true);
assert(t.ok&&t.nat.insideLocal==='192.168.10.10'&&t.nat.insideGlobal==='198.51.100.2'&&t.steps.length===6,'Routed NAT forward/back '+JSON.stringify(t));
assert(cmd(pc,'nslookup google.com').resolvedIP==='203.0.113.10','Cloud DNS result');
assert(cmd(pc,'ping google.com').text.includes('100 percent'),'Ping name');
assert(cmd(pc,'https google.com').text.includes('200 OK · PAGE VIRTUELLE'),'HTTPS virtual page');
assert(pc.serviceResult.configStamp===networkConfigStamp(s),'Fresh web trace');
assert(cmd(pc2,'http example.com').text.includes('Example Domain'),'Second PC via same outside IP');
assert(r.nat.table.some(x=>x.insideLocal==='192.168.10.10')&&r.nat.table.some(x=>x.insideLocal==='192.168.10.11'),'PAT clients tracked');
let srv=modelDevice('server','srvtest','SRVTEST',25,25);Object.assign(srv.interfaces.eth0,{ip:'192.168.10.50',mask:'255.255.255.0'});srv.gateway='192.168.10.1';srv.dns=WAN_DNS;s.devices.push(srv);s.links.push({id:'L'+(++s.uid),a:srv.id,ap:'eth0',b:'s1',bp:'gi0/2',kind:'cat6a',length:3,kindSet:true});assert(cmd(srv,'https iana.org').text.includes('IANA'),'Server can browse via NAT');
assert(new Set(r.nat.table.map(x=>x.globalPort)).size===r.nat.table.length,'Unique translated identifiers');
assert(cmd(r,'sh ip nat translations').text.includes('198.51.100.2'),'IOS show NAT alias');
assert(running(r).includes('ip nat inside source list 1 interface gi0/1 overload'),'Running config');
assert(!labStateError(s),'Valid saved NAT configuration: '+labStateError(s));
let old=pc.serviceResult.configStamp;cloud.power=false;
assert(!wanResult(s,pc,'203.0.113.10').ok&&old!==networkConfigStamp(s),'Cloud power outage invalidates trace');cloud.power=true;
let wire=s.links.find(l=>l.b===cloud.id);wire.length=150;assert(!wanResult(s,pc,'203.0.113.10').ok,'Disconnected WAN');wire.length=3;
fail(pc,'nslookup unknown.lab.test');
cmd(r,'conf t');cmd(r,'no ip nat inside source list 1 interface gi0/1 overload');cmd(r,'end');assert(!wanResult(s,pc,'203.0.113.10').ok,'Removing NAT breaks internet');
cmd(r,'clear ip nat translation *');assert(!r.nat.table.length,'Clear table');
let clone=normalizeLabTransient(JSON.parse(JSON.stringify(s)));assert(!labStateError(clone)&&device(clone,'r1').nat.roles['gi0/0']==='inside','NAT saved state preserved');
console.log('PASS: Cloud catalog, default route, NAT roles/ACL/PAT, two clients, DNS, ping, HTTP/HTTPS, translations, outage, invalidation, restore');
`;
vm.runInNewContext(src,{console});
