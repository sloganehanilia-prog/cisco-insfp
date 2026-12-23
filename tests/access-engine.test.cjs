const fs=require('fs'),vm=require('vm');
const engines=['catalog','engine','pro-engine','dhcp-engine','cli-engine','service-engine','wan-engine','audit-engine','autocable-engine','academy-engine','access-engine'];
vm.runInNewContext(engines.map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')+String.raw`
function assert(v,m){if(!v)throw Error(m);}
for(const t of ACCESS_TYPES){
 const s=initial('internet'),cloud=device(s,'isp1'),r=device(s,'r1'),m=modelDevice('access-modem','mod1','MODEM',70,25);
 assert(!labStateError(s),'Legacy valid');assert(physicalStatus(s,s.links.find(l=>l.b===cloud.id)).data,'Legacy Ethernet still active');
 s.devices.push(m);
 assert(!accessPlan(s,cloud.id,m.id,t.id).ok,'Cloud already connected');
 s.links=s.links.filter(l=>l.a!==cloud.id&&l.b!==cloud.id);
 assert(!planAutoCable(s,cloud.id,m.id).ok,'Technology choice required');
 const a=applyAccessLink(s,cloud.id,m.id,t.id,3),b=applyAutoCable(s,m.id,r.id);
 assert(a.ok&&a.status.data&&b.ok,t.short+' wiring');
 assert(cloud.wanAccessPort===t.port&&cloud.interfaces[t.port].ip===WAN_GATEWAY&&!cloud.interfaces['gi0/0'].ip,'Gateway moves once');
 assert(!labStateError(s),'Saved project valid: '+labStateError(s));
 const restored=JSON.parse(JSON.stringify(s));migrateLab(restored);assert(!labStateError(restored),'Reload');
 const savedCloud=device(restored,'isp1');
 savedCloud.interfaces[t.port].ip='';savedCloud.interfaces[t.port].mask='';
 migrateLab(restored);
 assert(configuredIP(restored,WAN_GATEWAY).length===1&&savedCloud.interfaces[t.port].ip===WAN_GATEWAY,'Restoration '+t.short);
 assert(tracePing(restored,device(restored,'r1'),WAN_GATEWAY).ok,'Gateway ping '+t.short);
 assert(walkL2(s,r,'gi0/1',cloud,t.port).ok,'Packets traverse modem');
 assert(accessChecks(s).every(c=>c.ok),'Healthy access checks');
 a.link.length=t.max+1;
 assert(!physicalStatus(s,a.link).data&&physicalStatus(s,a.link).code==='length','Length is diagnosed');
 assert(accessChecks(s).some(c=>c.code==='length'&&!c.ok),'Length appears in diagnostic');
 a.link.length=3;m.power=false;
 assert(accessChecks(s).some(c=>c.code==='power'&&c.at===m.id),'Fault localised to modem');
 m.power=true;m.interfaces[t.port].up=false;
 assert(accessChecks(s).some(c=>c.code==='shutdown'&&c.at===m.id&&c.pt===t.port),'Fault localised to port');
 m.interfaces[t.port].up=true;
 assert(!accessPlan(s,cloud.id,m.id,t.id).ok,'Second connection refused');
 let next=ACCESS_TYPES.find(x=>x.id!==t.id),edit=applyAccessLink(s,cloud.id,m.id,next.id,3,a.link.id);
 assert(edit.ok&&edit.status.data&&s.links.filter(l=>l.id===a.link.id).length===1,'Edit is atomic');
 assert(cloud.wanAccessPort===next.port&&cloud.interfaces[next.port].ip===WAN_GATEWAY,'Gateway follows edited technology');
 s.links=s.links.filter(l=>l.id!==edit.link.id);migrateLab(s);
 assert(cloud.interfaces['gi0/0'].ip===WAN_GATEWAY&&!cloud.interfaces[next.port].ip,'Removal restores Ethernet default');
 assert(accessChecks(s).some(c=>c.code==='cable'&&c.at===m.id),'Missing line diagnosed');
 const wrong={a:cloud.id,b:m.id,ap:'gi0/0',bp:'gi0/0',kind:'cat6a',length:3};
 assert(physicalStatus(s,wrong).code==='access-mode','RJ45 is not a last-mile modem connection');
 const dedicated=modelDevice('adsl-modem','d99','DSL',20,20);s.devices.push(dedicated);
 const before=JSON.stringify(s);assert(!applyAccessLink(s,cloud.id,dedicated.id,'pon-gpon').ok,'Reject incompatible technology');assert(JSON.stringify(s)===before,'Failed edit does not mutate');
}
console.log('Access profiles, compatible ports, editing, faults, migration and project validation: OK');
`,{console});
