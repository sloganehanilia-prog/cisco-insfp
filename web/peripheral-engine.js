/* Profils du laboratoire local. Un terminal bascule entre ses deux supports
   sur une seule interface logique pour conserver DHCP, DNS et la console PC. */
const ENDPOINTS = [
 ['printer','Imprimante réseau','IMP','printer','Impression partagée','rj45'],
 ['printer-wifi','Imprimante Wi-Fi','IMW','wifi-printer','Impression partagée','wifi'],
 ['scanner','Scanner multifonction','SCAN','scanner','Numérisation de documents','rj45'],
 ['nas','Serveur NAS','NAS','nas','Stockage de fichiers','rj45'],
 ['phone','Téléphone IP','TEL','phone','Téléphonie IP','rj45'],
 ['camera','Caméra IP','CAM','camera','Vidéosurveillance','rj45'],
 ['laptop','Ordinateur portable','LAP','laptop','Poste de travail mobile','rj45'],
 ['tablet','Tablette','TAB','tablet','Terminal mobile','wifi']
];
const endpointRates=medium=>medium==='wifi'?[100,300,600]:[100,1000];
for(const [id,name,prefix,glyph,role,medium] of ENDPOINTS){
 const m=M(id,name,'pc','Périphériques',role+' · Ethernet ou Wi-Fi, IPv4, DHCP et DNS. Un support actif à la fois.',[group('eth',1,medium,endpointRates(medium),0)]);
 MODELS.push({...m,prefix,glyph,dual:true});
}
MODELS.push({...M('dsl-router','Modem-routeur ADSL','router','Accès Internet','ADSL RJ11, 4 ports LAN et 8 associations Wi-Fi. Passerelle, DHCP et NAT/PAT préconfigurés.',[
 group('gi0/',4,'rj45',[100,1000],0),group('wlan',8,'wifi',[100,300,600],0),group('dsl',1,'adsl',[20],0)
],true,true),prefix:'MR',glyph:'modem'});
const isBox=d=>d?.model==='dsl-router';
const isDual=d=>!!d&&MODELS.some(m=>m.id===d.model&&m.dual);
const hasRadio=d=>isRadioAP(d)||isRadioClient(d);
function selectMedium(s,d,medium){
 const p=d?.interfaces?.eth0;
 if(!isDual(d)||!p||!['rj45','wifi'].includes(medium))return {ok:false,message:'Support indisponible.'};
 if(p.media===medium)return {ok:true};
 if(cable(s,d.id,p.name))return {ok:false,message:'Retirez la liaison actuelle avant de changer de support.'};
 releaseDHCP(d);d.medium=medium;Object.assign(p,{media:medium,rates:endpointRates(medium),speed:'auto',duplex:'auto'});
 return {ok:true};
}
const createCoreDevice=modelDevice;
modelDevice=function(model,...args){
 const d=createCoreDevice(model,...args);
 if(isDual(d))d.medium=d.interfaces.eth0.media;
 if(isBox(d)){
  for(const p of Object.values(d.interfaces))Object.assign(p,{up:true,mode:p.name==='dsl0'?'routed':'access'});
  d.interfaces.vlan1={...port('vlan1','router'),up:true,ip:'192.168.10.1',mask:'255.255.255.0'};
  Object.assign(d.interfaces.dsl0,{ip:'198.51.100.2',mask:WAN_MASK});
  d.routes=[{net:'0.0.0.0',mask:'0.0.0.0',next:WAN_GATEWAY}];
  d.dhcp={excluded:[],pools:{LAN:{net:'192.168.10.0',mask:'255.255.255.0',gateway:'192.168.10.1',dns:WAN_DNS,start:'192.168.10.100',end:'192.168.10.199',days:1}}};
  d.nat={roles:{vlan1:'inside',dsl0:'outside'},outside:'dsl0',overload:true,rules:[{net:'192.168.10.0',wild:'0.0.0.255',acl:1}],table:[]};
 }
 return d;
};
const wiredPlan=planAutoCable;
planAutoCable=function(s,aid,bid){
 const a=device(s,aid),b=device(s,bid);
 if(!a||!b)return wiredPlan(s,aid,bid);
 const client=isRadioClient(a)?a:isRadioClient(b)?b:null;
 const ap=isRadioAP(a)?a:isRadioAP(b)?b:null;
 if(client&&ap&&client.interfaces.eth0.media==='wifi'){
  if(s.links.length>=180||client.power===false||ap.power===false)return {ok:false,message:'Vérifiez l’alimentation et la limite de liaisons.'};
  const q=client.interfaces.eth0,p=Object.values(ap.interfaces).find(p=>p.media==='wifi'&&!cable(s,ap.id,p.name));
  if(!p||cable(s,client.id,q.name))return {ok:false,message:'Aucune radio libre ou client déjà connecté.'};
  const pa={...p,up:true},pb={...q,up:true};
  const link={a:ap.id,ap:p.name,b:client.id,bp:q.name,kind:'wifi',length:3,kindSet:true,auto:true};
  const status=physicalStatus({...s,devices:s.devices.map(d=>d===ap?{...d,interfaces:{...d.interfaces,[p.name]:pa}}:d===client?{...d,interfaces:{...d.interfaces,eth0:pb}}:d)},link);
  if(!status.data)return {ok:false,message:status.why+' '+status.fix};
  return a===ap?{ok:true,link,status,pa,pb}:{ok:true,link:{...link,a:client.id,ap:q.name,b:ap.id,bp:p.name},status,pa:pb,pb:pa};
 }
 // Auto choisit le cuivre sur les terminaux libres si le voisin ne propose pas de radio.
 const devices=s.devices.map(d=>{
  if((d!==a&&d!==b)||!isDual(d)||d.interfaces.eth0.media!=='wifi'||cable(s,d.id,'eth0'))return d;
  return {...d,interfaces:{...d.interfaces,eth0:{...d.interfaces.eth0,media:'rj45',rates:endpointRates('rj45')}}};
 });
 return wiredPlan({...s,devices},aid,bid);
};
const connectCore=applyAutoCable;
applyAutoCable=function(s,a,b){
 const r=connectCore(s,a,b);
 if(r.ok)for(const id of [a,b]){const d=device(s,id);if(isDual(d)){if(d.medium!==d.interfaces.eth0.media)releaseDHCP(d);d.medium=d.interfaces.eth0.media}}
 return r;
};
const originalMigration=migrateLab;
migrateLab=function(s){
 if(!Array.isArray(s?.devices)||!Array.isArray(s?.links))return;
 const diagram=s.diagram;
 const old=Array.isArray(diagram?.objects)?diagram.objects.slice(0,40):[];
 const converted=new Set(),warnings=[];
 if(old.length){
  const keep=[];
  for(const o of old){
   if(s.devices.length>=72||!o||!MODELS.some(m=>m.glyph&&m.id===o.model)||!labID(o.id)||device(s,o.id)||!Number.isFinite(o.x)||!Number.isFinite(o.y)){keep.push(o);continue}
   let name=String(o.name||mdl(o.model).prefix).trim().slice(0,70)||mdl(o.model).prefix;
   const base=name;let idx=1;while(s.devices.some(d=>d.name===name))name=base+'-'+idx++;
   s.devices.push(modelDevice(o.model,o.id,name,o.x,o.y));converted.add(o.id);
  }
  diagram.objects=keep;
 }
 originalMigration(s);
 for(const d of s.devices.filter(isDual)){
  const p=d.interfaces.eth0;
  d.medium=['rj45','wifi'].includes(d.medium)?d.medium:p.media;
  p.media=d.medium;p.rates=endpointRates(d.medium);
 }
 if(!converted.size)return;
 const connections=[...(Array.isArray(diagram.demoLinks)?diagram.demoLinks.slice(0,120):[]),...old.filter(o=>o?.target).map(o=>({a:o.id,b:o.target,media:'ethernet',on:true}))];
 for(const l of connections){
  if(!l||(!converted.has(l.a)&&!converted.has(l.b)))continue;
  const a=device(s,l.a),b=device(s,l.b);
  if(!a||!b||a===b)continue;
  let result;
  if(l.on!==true)result={ok:false,message:'liaison démo suspendue'};
  else if(isAccessPair(a,b)&&[a,b].some(isBox))result=applyAccessLink(s,a.id,b.id,'adsl-rj11');
  else if(l.media==='wifi'){
   const [ap,client]=isRadioAP(a)?[a,b]:[b,a];
   result=associateWifi(s,ap.id,client.id);
  }else{
   for(const d of [a,b])if(isDual(d)&&!cable(s,d.id,'eth0'))selectMedium(s,d,'rj45');
   result=applyAutoCable(s,a.id,b.id);
  }
  if(!result.ok)warnings.push(a.name+' ↔ '+b.name+' · '+result.message);
 }
 delete diagram.demoLinks;
 s.migrationNotes=warnings;
};
// A service operation requires a complete return path through the IP simulator.
function peripheralExchange(s,from,to){
 if(!from||!to||from===to)return {ok:false,message:'Choisissez deux appareils distincts.'};
 const ip=ipsFor(to)[0]?.ip;
 if(!ip)return {ok:false,message:to.name+' est sans adresse IPv4.'};
 const trace=tracePing(s,from,ip);
 return {ok:trace.ok,trace,message:trace.ok?'Aller-retour IP vérifié.':trace.diagnostic?.message||'Échange impossible.'};
}
function officeLab(){
 const s={...initial('free'),scenario:'free',devices:[],links:[],uid:100,selected:'pr',lastPing:null};
 const add=(m,id,name,x,y)=>{const d=modelDevice(m,id,name,x,y);s.devices.push(d);return d};
 const cloud=add('wan-cloud','isp','FAI',50,12),router=add('dsl-router','mr','MR1',50,45);
 const laptop=add('laptop','lap','LAP1',16,45),printer=add('printer-wifi','pr','IMP1',84,45);
 const nas=add('nas','nas','NAS1',27,83),tablet=add('tablet','tab','TAB1',73,83);
 const requireLink=r=>{if(!r.ok||!r.status.data)throw new Error(r.message||r.status.why)};
 requireLink(applyAccessLink(s,cloud.id,router.id,'adsl-rj11'));
 for(const d of [laptop,printer,nas,tablet]){
  requireLink(applyAutoCable(s,d.id,router.id));
  const lease=requestDHCP(s,d);if(lease.error)throw new Error(lease.text);
 }
 return s;
}
function configureOffice(s,d,ip,enabled,start,end,dns){
 const mask='255.255.255.0',bad=message=>({ok:false,message});
 if(!isBox(d)||!isUsableHost(ip,mask)||!isPrivateWanIP(ip)||! /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))return bad('Choisissez une adresse privée utilisable en /24.');
 if(configuredIP(s,ip).some(x=>x.d!==d))return bad('Adresse déjà utilisée.');
 const net=numIP((ipNum(ip)&ipNum(mask))>>>0);
 if(enabled&&(![start,end].every(a=>isUsableHost(a,mask)&&sameSubnet(a,ip,mask))||ipNum(start)>ipNum(end)||!valIP(dns)))return bad('Vérifiez la plage DHCP du LAN et le DNS.');
 Object.assign(d.interfaces.vlan1,{ip,mask});
 const pools=dhcpSettings(d).pools;
 if(enabled)pools.LAN={net,mask,gateway:ip,start,end,dns,days:1};else delete pools.LAN;
 const n=wanNat(d);n.rules=[{net,wild:'0.0.0.255',acl:1}];n.table=[];
 return {ok:true};
}

// Tests indépendants sur une copie. Aucun bail ni entrée NAT du projet n'est modifié.
function internetChecks(state,id){
 const s=JSON.parse(JSON.stringify(state)), d=device(s,id), rows=[];
 if(!d)return rows;
 const row=(name,pass,info,fix='',at=id,pt='')=>rows.push({name,pass,info,fix,at,pt});
 const test=(name,r,info)=>{
  const f=r.diagnostic;
  row(name,r.ok,r.ok?info:f?.message||r.message,f?.fix||'',f?.at||id,f?.pt||'');
  return r.ok;
 };
 if(!d.power){row('Alimentation',false,d.name+' est éteint.','Rallumez cet équipement dans Propriétés.');return rows}
 if(d.type==='pc'){
  const p=d.interfaces.eth0, l=cable(s,id,'eth0'), status=l&&physicalStatus(s,l);
  if(!status?.data){
   row('Liaison locale',false,status?.why||'Aucune liaison sur ETH0.',status?.fix||'Reliez le client au LAN par Ethernet ou associez sa carte Wi-Fi.',status?.at||id,status?.pt||'eth0');return rows
  }
  row('Liaison locale',true,d.name+' · '+(p.media==='wifi'?'Wi-Fi':'Ethernet'));
  if(!p.ip){
   const trial=requestDHCP(s,d);
   row('IPv4 / DHCP',false,trial.error?trial.text:'Aucune IPv4. Le serveur propose '+p.ip+'.',trial.error?'Vérifiez le service DHCP et les adresses disponibles sur ce réseau local.':'Cliquez sur Obtenir une adresse par DHCP ou saisissez une IPv4 manuelle.',id,'eth0');return rows
  }
  if(!isUsableHost(p.ip,p.mask)||configuredIP(s,p.ip).length>1){
   row('IPv4',false,'Adresse incorrecte ou déjà utilisée · '+p.ip,'Attribuez une adresse hôte unique et un masque valide.',id,'eth0');return rows
  }
  row('IPv4',true,p.ip+' / '+maskPrefix(p.mask)+(d.dhcpLease?' · DHCP':' · manuelle'));
  if(!valIP(d.gateway)||d.gateway===p.ip||!sameSubnet(p.ip,d.gateway,p.mask)){
   row('Passerelle LAN',false,'La passerelle '+(d.gateway||'absente')+' ne convient pas à ce réseau.','Utilisez l’IPv4 LAN du routeur du même sous-réseau ou renouvelez le bail DHCP.',id,'eth0');return rows
  }
  if(!test('Passerelle LAN',tracePing(s,d,d.gateway),d.gateway))return rows;
 }
 const cloud=s.devices.find(isWanCloud);
 if(!cloud){row('Accès FAI',false,'Aucun Cloud Internet.','Ajoutez le Cloud et reliez-le à votre équipement d’accès.');return rows}
 const line=s.links.find(l=>l.a===cloud.id||l.b===cloud.id);
 if(!line){row('Accès FAI',false,cloud.name+' est isolé.','Utilisez Auto câble entre le Cloud et le modem-routeur puis choisissez ADSL.',cloud.id);return rows}
 const ph=physicalStatus(s,line);
 if(!ph.data){row('Ligne FAI',false,ph.why,ph.fix,ph.at,ph.pt);return rows}
 row('Ligne FAI',true,cloud.name+' · '+ph.speed+' Mb/s');
 const t=wanResult(s,d,WAN_SITES[0].ip);
 if(!test('Internet par IPv4',t,t.path.join(' → ')+(t.nat?' · NAT '+t.nat.insideLocal+' → '+t.nat.insideGlobal:'')))return rows;
 if(d.type!=='pc')return rows;
 const dns=dnsAddress(d);
 const q=resolveLabDNS(s,d,'google.com');
 if(q.error){
  const f=q.serviceResult?.diagnostic;
  row('DNS',false,(dns||'Aucun DNS')+' · '+q.text,'Le trajet IP fonctionne. Vérifiez le DNS du client ou du pool DHCP, puis renouvelez le bail. Le DNS du FAI virtuel est '+WAN_DNS+'. Pour un DNS local, vérifiez aussi son enregistrement A.',f?.at||id,f?.pt);return rows
 }
 row('DNS',true,dns+' · google.com → '+q.resolvedIP);
 const web=runLabService(s,d,'https','google.com');
 test('HTTPS',web.serviceResult||{ok:false,message:web.text},web.text.split('\n')[0]);
 return rows;
}
