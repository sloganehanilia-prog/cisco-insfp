/* FAI et NAT/PAT exclusivement virtuels. Aucun ping, proxy, DNS ou trafic réel. */
const WAN_SITES=[
 {host:'google.com',aliases:['google.com','www.google.com'],ip:'203.0.113.10',name:'Google',text:'Destination web de démonstration. La vraie page Google peut être ouverte séparément dans votre navigateur.'},
 {host:'example.com',aliases:['example.com','www.example.com'],ip:'203.0.113.20',name:'Example Domain',text:'Site pédagogique : cette réponse est produite par le Cloud Internet virtuel.'},
 {host:'iana.org',aliases:['iana.org','www.iana.org'],ip:'203.0.113.30',name:'IANA',text:'Destination de démonstration pour comprendre DNS, HTTP et HTTPS.'}
];
const WAN_DNS='203.0.113.53',WAN_GATEWAY='198.51.100.1',WAN_MASK='255.255.255.252';
const wanSiteByHost=h=>WAN_SITES.find(x=>x.aliases.includes(String(h).toLowerCase().replace(/\.$/,'')));
const wanSiteByIP=ip=>WAN_SITES.find(x=>x.ip===ip);
const isWanIP=ip=>ip===WAN_DNS||!!wanSiteByIP(ip);
const isWanCloud=d=>d?.model==='wan-cloud';
MODELS.push(M('wan-cloud','Cloud Internet / FAI','router','Internet','FAI pédagogique : passerelle WAN, DNS public et sites Internet virtuels. Aucun trafic réel.',[group('gi0/',2,'rj45',[100,1000],0)],true,true));
const wanDeviceBase=modelDevice;
modelDevice=function(model,id,name,x,y){let d=wanDeviceBase(model,id,name,x,y);if(isWanCloud(d)){Object.assign(d.interfaces['gi0/0'],{ip:WAN_GATEWAY,mask:WAN_MASK,up:true});d.mode='user';d.routing=true}return d};
const wanConfiguredBase=configuredIP;
configuredIP=function(s,ip){let local=wanConfiguredBase(s,ip);if(local.length||!isWanIP(ip))return local;return s.devices.filter(isWanCloud).map(d=>({d,p:{name:'internet',ip,mask:'255.255.255.255',up:d.power!==false,mode:'routed'}}))};
const isPrivateWanIP=ip=>valIP(ip)&&(/^(10\.|192\.168\.)/.test(ip)||(/^172\./.test(ip)&&+ip.split('.')[1]>=16&&+ip.split('.')[1]<=31)||(/^100\./.test(ip)&&+ip.split('.')[1]>=64&&+ip.split('.')[1]<=127)||/^(127\.|169\.254\.|0\.)/.test(ip));
function wanNat(d){let n=d.nat;if(!n||typeof n!=='object'||Array.isArray(n))n=d.nat={};n.rules=Array.isArray(n.rules)?n.rules:[];n.roles=n.roles&&typeof n.roles==='object'&&!Array.isArray(n.roles)?n.roles:{};n.table=Array.isArray(n.table)?n.table:[];return n}
function wanNatEndpoint(ip,port,protocol){return ip+(port?(protocol==='ICMP'?' · id '+port:':'+port):'')}
function wildcardMatch(ip,net,wild){return valIP(ip)&&valIP(net)&&valIP(wild)&&((ipNum(ip)&~ipNum(wild))>>>0)===((ipNum(net)&~ipNum(wild))>>>0)}
function natRuleMatch(n,ip){return n.rules.some(a=>wildcardMatch(ip,a.net,a.wild))}
function wanResult(s,from,ip,protocol='ICMP',record=false){
 const fw=routeWalk(s,from,ip),fsteps=(fw.steps||[]).map(h=>({...h,phase:'request'})),logical=fw.logical||[from.id];
 const finish=(ok,steps,diag,extra={})=>({ok,source:from.id,target:ip,sourceIP:fw.sourceIP,steps,path:logical.map(id=>device(s,id)?.name||id),diagnostic:diag,message:ok?'!!!!!\nSuccess rate is 100 percent (5/5)':'.....\nSuccess rate is 0 percent (0/5)\n'+diag.message,...extra});
 if(!fw.ok){if(!s.devices.some(isWanCloud))return finish(false,fsteps,reason('L1','cloud-absent',from.id,null,'Aucun Cloud Internet dans la topologie.','Ajoutez Cloud Internet / FAI puis reliez un routeur.'));return finish(false,fsteps,fw.diagnostic);}
 const end=configuredIP(s,ip)[0]?.d;if(!isWanCloud(end))return finish(false,fsteps,reason('L3','wan-target',from.id,null,'Destination Internet virtuelle absente.','Ajoutez un Cloud Internet.'));
 let translated=fw.sourceIP,edge=null,entry=null;
 if(isPrivateWanIP(fw.sourceIP)){
  for(let i=logical.length-2;i>=0;i--){
   let d=device(s,logical[i]);if(!d||d.type==='pc'||!d.routing||isWanCloud(d))continue;let enter=fsteps.find(h=>h.to===d.id),leave=fsteps.find(h=>h.from===d.id),n=d.nat;
   if(!enter||!leave||!n?.overload||n.outside!==leave.fromPort||n.roles?.[d.model==='dsl-router'&&getPort(d,enter.toPort)?.mode==='access'?'vlan1':enter.toPort]!=='inside'||n.roles?.[leave.fromPort]!=='outside'||!natRuleMatch(n,fw.sourceIP))continue;
   let p=getPort(d,leave.fromPort);if(!p?.up||!valIP(p.ip)||isPrivateWanIP(p.ip))continue;translated=p.ip;edge=d;
   let old=(n.table||[]).find(x=>x.protocol===protocol&&x.insideLocal===fw.sourceIP&&x.outsideGlobal===ip),occupied=new Set((n.table||[]).map(x=>x.globalPort));let globalPort=old?.globalPort||40000;while(!old?.globalPort&&occupied.has(globalPort))globalPort++;
   entry={protocol,insideLocal:fw.sourceIP,insideGlobal:translated,outsideGlobal:ip,localPort:old?.localPort||50000+(ipNum(fw.sourceIP)%1000),globalPort,outsidePort:protocol==='DNS'?53:protocol==='HTTPS'?443:protocol==='HTTP'?80:null};break;
  }
  if(!edge){let id=logical.length>1?logical.at(-2):from.id,d=device(s,id)||from;
   let i=fsteps.findIndex(h=>h.from===d.id),steps=i>=0?fsteps.slice(0,i):fsteps;
   return finish(false,steps,reason('L3','nat-required',d.id,fsteps[i]?.fromPort||null,'Le trafic à adresse privée '+fw.sourceIP+' atteint la sortie WAN sans traduction NAT/PAT valide.','Vérifiez les rôles inside/outside, la liste des adresses du LAN et la règle overload.'));
  }
 }
 const back=routeWalk(s,end,translated),bsteps=(back.steps||[]).map(h=>({...h,phase:'reply'}));
 if(!back.ok)return finish(false,[...fsteps,...bsteps],{...back.diagnostic,message:'Réponse Internet impossible : '+back.diagnostic.message,phase:'reply'});
 if(edge){let local=routeWalk(s,edge,fw.sourceIP),lsteps=(local.steps||[]).map(h=>({...h,phase:'reply'}));
  if(!local.ok)return finish(false,[...fsteps,...bsteps,...lsteps],{...local.diagnostic,message:'Après dé-traduction NAT : '+local.diagnostic.message,phase:'reply'});
  if(record){let n=wanNat(edge);n.table=n.table.filter(r=>!(r.protocol===protocol&&r.insideLocal===entry.insideLocal&&r.outsideGlobal===ip));n.table.push(entry);n.table=n.table.slice(-100)}
  return finish(true,[...fsteps,...bsteps,...lsteps],null,{nat:entry,edge:edge.name,cloud:end.name});
 }
 return finish(true,[...fsteps,...bsteps],null,{cloud:end.name});
}
function usesProviderPath(s,ip){
 const owners=wanConfiguredBase(s,ip);
 return owners.length?owners.length===1&&isWanCloud(owners[0].d):isWanIP(ip);
}
const wanPingBase=tracePing;
tracePing=function(s,from,ip){return from&&usesProviderPath(s,ip)?wanResult(s,from,ip,'ICMP',false):wanPingBase(s,from,ip)};
const wanDnsBase=resolveLabDNS;
resolveLabDNS=function(s,d,name,explicit=''){let dns=explicit||dnsAddress(d);if(dns!==WAN_DNS||wanConfiguredBase(s,dns).length)return wanDnsBase(s,d,name,explicit);delete d.lastDns;let site=wanSiteByHost(name),t=wanResult(s,d,dns,'DNS',true),events=[{name:'Requête DNS',detail:d.name+' → DNS virtuel '+WAN_DNS+' : '+name}];
 let steps=t.steps.map(h=>({...h,packet:'DNS · '+(h.phase==='reply'?'réponse':'requête')}));
 if(!t.ok)return traceService(d,'DNS',t.diagnostic.message,false,steps,events,t.diagnostic,dns);
 if(!site)return traceService(d,'DNS','Nom absent du catalogue Internet virtuel. Essayez google.com, example.com ou iana.org.',false,steps,[...events,{name:'NXDOMAIN',detail:'Ce nom n’est pas émulé.'}],reason('L7','wan-dns-name',configuredIP(s,dns)[0]?.d.id,null,'Le nom n’existe pas dans le catalogue simulé.','Sélectionnez un site de démonstration.'),dns);
 let r=traceService(d,'DNS','DNS public virtuel : '+WAN_DNS+'\nNom : '+name+'\nAdresse de documentation : '+site.ip,true,steps,[...events,{name:'Réponse A',detail:name+' → '+site.ip}],null,dns);d.lastDns={name,ip:site.ip,server:configuredIP(s,dns)[0]?.d.id};return {...r,resolvedIP:site.ip};
};
const wanServiceBase=runLabService;
runLabService=function(s,d,key,host,args=[]){
 if(!['http','https'].includes(key))return wanServiceBase(s,d,key,host,args);
 // Local DNS records take precedence, even for a name also present in the demonstration catalog.
 let ip=host,site=wanSiteByIP(ip),dnsSteps=[];
 if(!valIP(ip)){let q=resolveLabDNS(s,d,host);if(q.error)return q;ip=q.resolvedIP;site=wanSiteByIP(ip);dnsSteps=q.serviceResult?.steps||[];}
 if(!site||wanConfiguredBase(s,ip).length)return wanServiceBase(s,d,key,ip,args);
 let label=key.toUpperCase(),t=wanResult(s,d,ip,label,true),steps=[...dnsSteps,...t.steps.map(h=>({...h,packet:label+' · '+(h.phase==='reply'?'réponse':'requête')}))],events=[{name:'Navigation '+label,detail:host+' → '+ip+' (adresse de documentation)'}];
 if(t.nat)events.push({name:'NAT/PAT',detail:t.edge+' : '+t.nat.insideLocal+' → '+t.nat.insideGlobal});
 if(!t.ok)return traceService(d,label,t.diagnostic.message,false,steps,events,t.diagnostic,ip);
 return traceService(d,label,'200 OK · PAGE VIRTUELLE\n'+site.name+'\n'+site.text,true,steps,[...events,{name:'Réponse',detail:'Page de démonstration reçue via le Cloud virtuel.'}],null,ip);
};
const wanRunningBase=running;
running=function(d){let t=wanRunningBase(d),n=d.nat;if(!n)return t;let lines=[];for(let a of n.rules||[])lines.push('access-list 1 permit '+a.net+' '+a.wild);for(let [port,role] of Object.entries(n.roles||{})){let mark='interface '+pretty(port)+'\n';t=t.replace(mark,mark+' ip nat '+role+'\n')}if(n.overload&&n.outside)lines.push('ip nat inside source list 1 interface '+n.outside+' overload');return lines.length?t.replace(/\nend$/,'\n'+lines.join('\n')+'\nend'):t};
function natCommand(s,d,raw){
 let a=raw.trim().toLowerCase().split(/\s+/),w=a.join(' '),m=d.mode,n=d.nat;
 if(d.power===false||d.type!=='router'||isWanCloud(d))return null;
 if(w==='show ip nat translations'||w==='show ip nat statistics'||w==='do show ip nat translations'||w==='do show ip nat statistics'){
  if(m!=='priv'&&!(w.startsWith('do ')&&allConf.split(' ').includes(m)))return srvErr('Passez en mode privilégié (enable).');
  if(w.endsWith('statistics'))return srvOk('NAT/PAT virtuel\nInside : '+Object.keys(n?.roles||{}).filter(k=>n.roles[k]==='inside').join(', ')+'\nOutside : '+(n?.outside||'—')+'\nRègle overload : '+(n?.overload?'active':'non configurée')+'\nTraductions : '+(n?.table?.length||0));
  return srvOk(rows([['Protocole','Inside local','Inside global','Outside global'],...(n?.table||[]).map(x=>[x.protocol,wanNatEndpoint(x.insideLocal,x.localPort,x.protocol),wanNatEndpoint(x.insideGlobal,x.globalPort,x.protocol),wanNatEndpoint(x.outsideGlobal,x.outsidePort,x.protocol)])]));
 }
 if(w==='clear ip nat translation *'&&m==='priv'){wanNat(d).table=[];return srvOk('Table NAT virtuelle vidée.')}
 let role=w.match(/^(no )?ip nat (inside|outside)$/);if(role){
  let p=getPort(d,d.current);if(m!=='int'||!p||p.management||p.mode!=='routed')return srvErr('Sélectionnez une interface L3 en mode configuration.');
  n=wanNat(d);if(role[1])delete n.roles[p.name];else n.roles[p.name]=role[2];n.table=[];return srvOk('Rôle NAT : '+(n.roles[p.name]||'aucun'));
 }
 if(/^access-list 1 permit /.test(w)||w==='no access-list 1'){
  if(m!=='global')return srvErr('Mode configuration globale requis.');
  n=wanNat(d);if(w==='no access-list 1'){n.rules=[];n.table=[];return srvOk()}
  if(a.length!==5||!valIP(a[3])||!valIP(a[4]))return srvErr('Syntaxe : access-list 1 permit RÉSEAU MASQUE_GÉNÉRIQUE');
  if(n.rules.length>=32)return srvErr('32 réseaux maximum pour ce TP.');
  if(!n.rules.some(x=>x.net===a[3]&&x.wild===a[4]))n.rules.push({net:a[3],wild:a[4]});n.table=[];return srvOk();
 }
 let pat=w.match(/^(no )?ip nat inside source list 1 interface (\S+) overload$/);
 if(pat){if(m!=='global')return srvErr('Mode configuration globale requis.');let id=normalizePort(pat[2]),p=getPort(d,id);if(!p||p.management||p.mode!=='routed')return srvErr('Interface de sortie L3 inconnue.');
  n=wanNat(d);n.overload=!pat[1];n.outside=pat[1]?'':id;n.table=[];return srvOk(n.overload?'Règle PAT configurée.':'Règle PAT retirée.');}
 return null;
}
for(let [m,c] of [['int','ip nat inside'],['int','ip nat outside'],['int','no ip nat inside'],['int','no ip nat outside'],['global','access-list 1 permit @ @'],['global','no access-list 1'],['global','ip nat inside source list 1 interface @ overload'],['global','no ip nat inside source list 1 interface @ overload'],['priv','show ip nat translations'],['priv','show ip nat statistics'],['priv','clear ip nat translation *']])cliPattern(m,c);
const wanExecBase=execCmd;
execCmd=function(s,d,raw){let expanded=d.type==='pc'?raw:cliExpand(raw,d.mode).value||raw;let r=natCommand(s,d,expanded);if(r)return r;let output=wanExecBase(s,d,raw);let m=expanded.trim().match(/^ping\s+(\S+)$/i),ip=output.resolvedIP||m?.[1];if(m&&usesProviderPath(s,ip)&&!output.error){let t=wanResult(s,d,ip,'ICMP',true);output.text=(output.resolvedIP?'Résolution : '+m[1]+' → '+ip+'\n':'')+t.message+(t.nat?'\nNAT/PAT : '+t.nat.insideLocal+' → '+t.nat.insideGlobal:'');}return output};
const wanInitialBase=initial;
initial=function(scenario='vlan'){if(scenario!=='internet')return wanInitialBase(scenario);let s=wanInitialBase('free');s.scenario='internet';migrateLab(s);let r=device(s,'r1');r.x=51;r.y=26;device(s,'s1').y=52;for(let [id,ip] of [['p1','192.168.10.10'],['p2','192.168.10.11']]){let d=device(s,id);Object.assign(d.interfaces.eth0,{ip,mask:'255.255.255.0'});d.gateway='192.168.10.1';d.dns=WAN_DNS}Object.assign(r.interfaces['gi0/0'],{ip:'192.168.10.1',mask:'255.255.255.0',up:true});Object.assign(r.interfaces['gi0/1'],{ip:'198.51.100.2',mask:WAN_MASK,up:true});s.devices.push(modelDevice('wan-cloud','isp1','INTERNET',83,19));s.links.push({id:'L'+(++s.uid),a:'r1',ap:'gi0/1',b:'isp1',bp:'gi0/0',kind:'cat6a',length:3,kindSet:true});s.selected='r1';return s};
if(typeof COMMANDS!=='undefined'){
 const natExamples={
  'ip nat inside':'ip nat inside','ip nat outside':'ip nat outside',
  'ip nat inside source list <ACL> interface <port> overload':'ip nat inside source list 1 interface gi0/1 overload',
  'show ip nat translations':'show ip nat translations','show ip nat statistics':'show ip nat statistics'
 };
 for(const c of COMMANDS)if(Object.hasOwn(natExamples,c.cmd)){c.live=true;c.example=natExamples[c.cmd];c.why+=' Dans NetLab : simulation locale sur routeur, ACL standard 1 et interface WAN.'}
 COMMANDS.push({id:'wan-nat-acl',module:'services',level:'intermediate',cmd:'access-list 1 permit <réseau> <wildcard>',mode:'Globale',live:true,shortcut:'access-list 1 permit <réseau> <wildcard>',why:'Définir les adresses source du LAN autorisées à être traduites par le PAT. Le wildcard est l’inverse du masque.',example:'access-list 1 permit 192.168.10.0 0.0.0.255'});
 COMMANDS.push({id:'wan-nat-clear',module:'services',level:'intermediate',cmd:'clear ip nat translation *',mode:'Privilégié #',live:true,shortcut:'clear ip nat translation *',why:'Vider la table de traductions du routeur virtuel sans supprimer sa configuration.',example:'clear ip nat translation *'});
}
