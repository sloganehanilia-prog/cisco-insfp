const fs=require('fs'),vm=require('vm');
const code=['engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+String.raw`
function assert(x,m){if(!x)throw Error(m)}
const s=initial('services'),server=device(s,'srv1'),a=device(s,'p1'),b=device(s,'p2'),r=device(s,'r1');
function run(d,c){const x=execCmd(s,d,c);assert(!x.error,c+': '+x.text);return x}
function fail(d,c){const x=execCmd(s,d,c);assert(x.error,'Expected failure: '+c);return x}
assert(s.scenario==='services'&&server.model==='server','TP server present');
assert(physicalStatus(s,s.links.find(x=>x.a==='srv1')).data,'Server link negotiates');
fail(a,'ipconfig /renew');fail(server,'service dhcp on');
Object.assign(server.interfaces.eth0,{ip:'192.168.10.2',mask:'255.255.255.0'});server.gateway='192.168.10.1';
fail(server,'dhcp pool 192.168.10.2 192.168.10.99 255.255.255.0 192.168.10.1 192.168.10.2');
run(server,'dhcp pool 192.168.10.20 192.168.10.21 255.255.255.0 192.168.10.1 192.168.10.2 2');
run(server,'service dhcp on');let lease=run(a,'ipconfig /renew');run(b,'ipconfig /renew');
assert(a.interfaces.eth0.ip==='192.168.10.20'&&b.interfaces.eth0.ip==='192.168.10.21','Leases respect scope');
assert(a.dhcpLease.server==='srv1'&&a.dhcpLease.dns==='192.168.10.2'&&a.gateway==='192.168.10.1','Standalone lease DHCP options');
assert(lease.serviceResult.events.map(x=>x.name).join(',')==='Discover,Offer,Request,Acknowledge','DORA phases');
assert(lease.serviceResult.steps.length===8,'DORA actual switch hops');
assert(tracePing(s,a,'192.168.10.2').ok,'Reach server');
fail(a,'nslookup intranet.lab.test');run(server,'service dns on');fail(a,'nslookup intranet.lab.test');
run(server,'dns add intranet.lab.test 192.168.10.2');let lookup=run(a,'nslookup intranet.lab.test');
assert(lookup.resolvedIP==='192.168.10.2'&&lookup.serviceResult.steps.length===4,'DNS trace forward and return');
assert(run(a,'ping intranet.lab.test').resolvedIP==='192.168.10.2','Ping hostname');
fail(a,'http intranet.lab.test');run(server,'service http on');run(server,'web set Bonjour NetLab');
assert(run(a,'http intranet.lab.test').text.includes('Bonjour NetLab'),'HTTP page');
run(server,'service https on');assert(run(a,'https intranet.lab.test').text.includes('200 OK'),'HTTPS model');
run(server,'file add cours.txt Mon cours');run(server,'service ftp on');run(server,'service tftp on');
assert(run(a,'ftp 192.168.10.2 cours.txt').text.includes('Mon cours'),'FTP read');
assert(run(a,'tftp 192.168.10.2 cours.txt').text.includes('Mon cours'),'TFTP read');fail(a,'ftp 192.168.10.2 absent.txt');
run(r,'enable');run(r,'backup-config 192.168.10.2 R1.cfg');assert(serverState(server).files.some(x=>x.name==='R1.cfg'&&x.text.includes('hostname R1')),'Virtual IOS backup');
run(server,'service ntp on');run(a,'ntp 192.168.10.2');assert(a.virtualClock,'Virtual clock');
run(server,'service syslog on');run(a,'syslog 192.168.10.2 test');assert(serverState(server).journal.some(j=>j.protocol==='syslog'&&j.message==='test'),'Syslog receipt');
run(server,'service dhcp off');fail(a,'ipconfig /renew');run(server,'service dhcp on');run(a,'ipconfig /release');run(a,'ipconfig /renew');
s.links=s.links.filter(l=>l.a!=='srv1');fail(a,'nslookup intranet.lab.test');const failDhcp=fail(a,'ipconfig /renew');assert(failDhcp.serviceResult.diagnostic,'Failure diagnostic');
const clone=JSON.parse(JSON.stringify(s));assert(serverState(device(clone,'srv1')).records[0].name==='intranet.lab.test','Persisted settings');
console.log('PASS: standalone DHCP/DORA, DNS A, ping by name, HTTP/HTTPS, FTP/TFTP, virtual configs, NTP/Syslog, failures and persistence');
`;
vm.runInNewContext(code,{console});
