const fs=require('fs'),vm=require('vm');
const src=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine','autocable-engine'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+String.raw`
let tests=0;
function check(x,m){tests++;if(!x)throw Error(m)}
function pair(m1,m2){let s=initial('free');s.devices=[modelDevice(m1,'a','A',20,20),modelDevice(m2,'b','B',70,70)];s.links=[];return s}
function valid(s,r,m){check(r.ok,m+': '+r.message);check(physicalStatus(s,r.link).connected,m+' physical');check(!labStateError(s),m+' schema')}
function unchanged(s,before,m){check(JSON.stringify(s)===before,m+' no mutation')}
let s=pair('pc','legacy-sw'),before=JSON.stringify(s),r=planAutoCable(s,'a','b');
check(r.ok,'planning');unchanged(s,before,'planning pure');
r=applyAutoCable(s,'a','b');valid(s,r,'PC switch');check(r.link.kind==='cat6a'&&r.link.bp==='gi0/1'&&r.status.speed===1000,'fastest compatible RJ45');
before=JSON.stringify(s);check(!applyAutoCable(s,'a','b').ok,'duplicate');unchanged(s,before,'duplicate');
s=pair('legacy-r','legacy-r');r=applyAutoCable(s,'a','b');valid(s,r,'legacy router');check(r.link.kind==='cross','legacy crossed');check(s.devices.every(d=>d.interfaces['gi0/0'].up),'both routers enabled');
s=pair('8300','9300');r=applyAutoCable(s,'a','b');valid(s,r,'modern optical');check(r.status.speed===10000&&r.link.kind==='om4','10G optical with compatible transceivers');
s=pair('dc800','dc800');r=applyAutoCable(s,'a','b');valid(s,r,'datacenter');check(r.status.speed===800000&&r.link.kind==='mpo-mm','800G MPO');
s=pair('pc','9500');before=JSON.stringify(s);check(!applyAutoCable(s,'a','b').ok,'incompatible media');unchanged(s,before,'incompatible');
s=pair('pc','legacy-sw');s.devices[1].power=false;before=JSON.stringify(s);check(!applyAutoCable(s,'a','b').ok,'powered off');unchanged(s,before,'powered off');
s=pair('pc','legacy-sw');let c=modelDevice('pc','c','C',50,50);s.devices.push(c);let existing=applyAutoCable(s,'a','b');valid(s,existing,'first PC');before=JSON.stringify(s);check(!applyAutoCable(s,'a','c').ok,'no free port');unchanged(s,before,'port occupied');r=applyAutoCable(s,'c','b');valid(s,r,'second PC');check(r.link.bp!==existing.link.bp,'distinct switch port');
s=pair('wan-cloud','legacy-r');let router=s.devices[1];Object.assign(router.interfaces['gi0/1'],{ip:'198.51.100.2',mask:'255.255.255.252',description:'WAN',speed:'100',duplex:'half'});wanNat(router).roles['gi0/1']='outside';let saved=JSON.stringify(router.nat);r=applyAutoCable(s,'a','b');valid(s,r,'Cloud router');check(r.link.ap==='gi0/0'&&r.link.bp==='gi0/1','WAN configured interfaces');check(router.interfaces['gi0/1'].ip==='198.51.100.2'&&router.interfaces['gi0/1'].description==='WAN'&&router.interfaces['gi0/1'].speed==='auto'&&router.interfaces['gi0/1'].duplex==='auto'&&JSON.stringify(router.nat)===saved,'IP NAT preserved and physical settings auto');
s=pair('legacy-sw','legacy-sw');for(let d of s.devices){Object.assign(d.interfaces['fa0/4'],{mode:'trunk',native:10,allowed:'10,20'});}
r=applyAutoCable(s,'a','b');valid(s,r,'trunk');check(r.link.ap==='fa0/4'&&r.link.bp==='fa0/4'&&s.devices.every(d=>d.interfaces['fa0/4'].allowed==='10,20'),'trunk preserved');
s=pair('legacy-r','legacy-r');for(let d of s.devices)d.interfaces=Object.fromEntries(Object.entries(d.interfaces).filter(([n])=>n.startsWith('se')));
r=applyAutoCable(s,'a','b');valid(s,r,'serial only');check(r.link.kind==='serial'&&s.devices[0].interfaces[r.link.ap].clock===64000,'DCE clock');
s=pair('legacy-sw','pc');for(let d of s.devices)d.interfaces=Object.fromEntries(Object.entries(d.interfaces).filter(([n,p])=>p.management));before=JSON.stringify(s);check(!applyAutoCable(s,'a','b').ok,'console excluded');unchanged(s,before,'console excluded');
s=pair('pc','legacy-sw');before=JSON.stringify(s);check(!applyAutoCable(s,'a','a').ok,'self cable');unchanged(s,before,'self cable');check(!applyAutoCable(s,'a','missing').ok,'missing equipment');unchanged(s,before,'missing');
console.log('Auto câble : '+tests+' assertions réussies.');
`;
vm.runInNewContext(src,{console});
