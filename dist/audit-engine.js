/* Validation et diagnostic du laboratoire virtuel, sans accès au réseau réel. */
const labObject=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const labString=(x,n=20000)=>typeof x==='string'&&x.length<=n;
const labID=x=>labString(x,64)&&/^[A-Za-z0-9_-]+$/.test(x)&&!['__proto__','prototype','constructor'].includes(x)&&(!/^[dl]\d+$/i.test(x)||Number(x.slice(1))<10000000);
const labPortID=x=>labString(x,40)&&/^[a-z][a-z0-9/]*[0-9]$/i.test(x);
const optionalIP=x=>x===''||valIP(x);
function labStateError(s,{legacy=false}={}){
 if(!labObject(s)||s.version!==VERSION||!['free','route','vlan','trunk','diagnostic','dhcp','services','internet'].includes(s.scenario)||!Array.isArray(s.devices)||s.devices.length>32||!Array.isArray(s.links)||s.links.length>180)return 'Structure, version ou taille du projet incorrecte.';
 const ids=new Map(),linkIds=new Set(),used=new Set();
 for(const d of s.devices){
  if(!labObject(d)||!labID(d.id)||ids.has(d.id)||!['pc','router','switch'].includes(d.type)||!labString(d.name,80)||!d.name.trim()||!Number.isFinite(d.x)||!Number.isFinite(d.y)||Math.abs(d.x)>100000||Math.abs(d.y)>100000)return 'Équipement invalide ou identifiant en double.';
  if(d.model!==undefined&&!MODELS.some(m=>m.id===d.model&&m.type===d.type))return d.name+' : profil matériel inconnu.';
  if(!labObject(d.interfaces)||Object.keys(d.interfaces).length<1||Object.keys(d.interfaces).length>256||!labObject(d.vlans)||!Array.isArray(d.routes)||d.routes.length>1024||!Array.isArray(d.logs)||!Array.isArray(d.history)||!Array.isArray(d.events)||!optionalIP(d.gateway)||typeof d.routing!=='boolean'||(d.power!==undefined&&typeof d.power!=='boolean')||!labString(d.current,64)||!['pc','user','priv','global','int','range','vlan','dhcp','router-config'].includes(d.mode)||((d.type==='pc')!==(d.mode==='pc')))return d.name+' : configuration incomplète.';
  if(!d.logs.every(x=>labObject(x)&&['command','output','error'].includes(x.type)&&labString(x.text,100000))||!d.history.every(x=>labString(x,20000))||!d.events.every(x=>labString(x,20000))||!(d.saved===null||d.saved===undefined||labString(d.saved,200000)))return d.name+' : historique ou sauvegarde invalide.';
  for(const [n,p] of Object.entries(d.interfaces)){
   if(!labPortID(n)||!labObject(p)||p.name!==n||typeof p.up!=='boolean'||!['access','trunk','routed','management'].includes(p.mode)||!labVlan(p.vlan)||!labVlan(p.native)||!validVlanList(p.allowed)||!optionalIP(p.ip)||(p.ip?maskPrefix(p.mask)<0:!optionalIP(p.mask))||!labString(p.description,2000)||!['auto','full','half'].includes(p.duplex)||!(p.speed==='auto'||Number.isFinite(Number(p.speed))&&Number(p.speed)>0)||p.media!==undefined&&!Object.hasOwn(PORT_MEDIA,p.media)||p.rates!==undefined&&(!Array.isArray(p.rates)||!p.rates.every(r=>Number.isFinite(r)&&r>0)))return d.name+' : interface '+n+' invalide.';
  }
  if(d.type==='pc'&&!Object.hasOwn(d.interfaces,'eth0'))return d.name+' : interface eth0 absente.';
  if(Object.entries(d.vlans).some(([n,v])=>!labVlan(Number(n))||!labString(v,2000))||d.routes.some(r=>!labObject(r)||!valIP(r.net)||maskPrefix(r.mask)<0||!valIP(r.next)))return d.name+' : VLAN ou route invalide.';
  if(d.mode==='int'&&!Object.hasOwn(d.interfaces,d.current)||d.mode==='range'&&(!Array.isArray(d.rangePorts)||!d.rangePorts.length||d.rangePorts.some(n=>!Object.hasOwn(d.interfaces,n)))||d.mode==='vlan'&&!Object.hasOwn(d.vlans,d.current))return d.name+' : contexte IOS invalide.';
  if(d.dhcp!==undefined){let q=d.dhcp;if(!labObject(q)||!labObject(q.pools)||Object.keys(q.pools).length>32||!Array.isArray(q.excluded)||q.excluded.length>64||q.excluded.some(r=>!labObject(r)||!valIP(r.first)||!valIP(r.last)||ipNum(r.first)>ipNum(r.last)))return d.name+' : configuration DHCP invalide.';
   for(const [n,p] of Object.entries(q.pools)){if(!labID(n)||!labObject(p)||p.net!==undefined&&(!valIP(p.net)||maskPrefix(p.mask)<1||maskPrefix(p.mask)>30)||['start','end','gateway','dns'].some(k=>p[k]!==undefined&&!optionalIP(p[k]))||p.days!==undefined&&(!Number.isInteger(p.days)||p.days<1||p.days>365))return d.name+' : pool DHCP invalide.'}
   if(d.mode==='dhcp'&&!Object.hasOwn(q.pools,d.current))return d.name+' : pool sélectionné absent.';
  }else if(d.mode==='dhcp')return d.name+' : pool sélectionné absent.';
  if(d.dhcpLease!==undefined&&(!labObject(d.dhcpLease)||!labID(d.dhcpLease.server)||!labID(d.dhcpLease.pool)||!valIP(d.dhcpLease.ip)||!optionalIP(d.dhcpLease.dns||'')))return d.name+' : bail DHCP invalide.';
  if(d.nat!==undefined){let n=d.nat;if(d.type!=='router'||!labObject(n)||!labObject(n.roles)||Object.entries(n.roles).some(([k,v])=>!Object.hasOwn(d.interfaces,k)||!['inside','outside'].includes(v))||!Array.isArray(n.rules)||n.rules.length>32||n.rules.some(r=>!labObject(r)||!valIP(r.net)||!valIP(r.wild))||n.overload!==undefined&&typeof n.overload!=='boolean'||n.overload&&!Object.hasOwn(d.interfaces,n.outside)||!Array.isArray(n.table)||n.table.length>100||n.table.some(r=>!labObject(r)||!labString(r.protocol,20)||!valIP(r.insideLocal)||!valIP(r.insideGlobal)||!valIP(r.outsideGlobal)))return d.name+' : configuration NAT invalide.'}
  ids.set(d.id,d);
 }
 for(const l of s.links){
  if(!labObject(l)||!ids.has(l.a)||!ids.has(l.b)||l.a===l.b||!labPortID(l.ap)||!labPortID(l.bp)||!Object.hasOwn(ids.get(l.a).interfaces,l.ap)||!Object.hasOwn(ids.get(l.b).interfaces,l.bp)||l.ap.startsWith('vlan')||l.bp.startsWith('vlan'))return 'Liaison vers un équipement ou port absent.';
  if((!legacy||l.id!==undefined)&&(!labID(l.id)||linkIds.has(l.id))||(!legacy||l.kind!==undefined)&&!CABLES.some(c=>c.id===l.kind)||(!legacy||l.length!==undefined)&&(!Number.isFinite(l.length)||l.length<=0||l.length>100000))return 'Identifiant, type ou longueur de câble invalide.';
  for(const u of [l.a+'|'+l.ap,l.b+'|'+l.bp]){if(used.has(u))return 'Un même port est relié à plusieurs câbles.';used.add(u)}if(l.id)linkIds.add(l.id);
 }
 return '';
}
function normalizeLabTransient(s){
 // Les rapports éphémères ne doivent pas empêcher l’ouverture d’un projet.
 for(const d of s.devices){delete d.serviceResult;delete d.lastDns;if(isLabServer(d))serverState(d);else delete d.services}
 s.lastPing=null;
 if(!s.devices.some(d=>d.id===s.selected))s.selected=s.devices[0]?.id||null;
 s.uid=Math.max(Number.isSafeInteger(s.uid)&&s.uid>=0&&s.uid<10000000?s.uid:10,10,...s.devices.map(d=>/^d\d+$/.test(d.id)?Number(d.id.slice(1)):0),...s.links.map(l=>/^l\d+$/i.test(l.id||'')?Number(l.id.slice(1)):0));
 return s;
}
function networkConfigKey(s){
 return JSON.stringify({links:s.links.map(({id,a,ap,b,bp,kind,length})=>[id,a,ap,b,bp,kind,length]),devices:s.devices.map(d=>({id:d.id,name:d.name,model:d.model,power:d.power,interfaces:d.interfaces,vlans:d.vlans,routes:d.routes,routing:d.routing,gateway:d.gateway,advanced:d.advanced,wifi:d.wifi,firewallPolicy:d.firewallPolicy,dns:d.dns,dhcp:d.dhcp,dhcpLease:d.dhcpLease,nat:d.nat?{rules:d.nat.rules,roles:d.nat.roles,outside:d.nat.outside,overload:d.nat.overload}:null,services:d.services?{enabled:d.services.enabled,records:d.services.records,files:d.services.files,web:d.services.web}:null}))});
}

function addressPlan(s){
 return s.devices.flatMap(d=>Object.values(d.interfaces).filter(p=>!p.management&&(p.ip||p.mode==='routed'&&(p.name==='eth0'||cable(s,d.id,p.name)))).map(p=>({
  id:d.id,device:d.name,port:p.name,ip:p.ip||'',mask:p.mask||'',cidr:p.ip&&maskPrefix(p.mask)>=0?numIP((ipNum(p.ip)&ipNum(p.mask))>>>0)+'/'+maskPrefix(p.mask):'',
  gateway:d.gateway||'',dns:d.type==='pc'?dnsAddress(d):'',source:d.dhcpLease?.ip===p.ip&&p.name==='eth0'?'DHCP':p.ip?'Statique':'Non configuré',status:statusPort(s,d,p.name)
 })));
}
function extraLabIssues(s){
 let out=[],add=(level,msg,d,p)=>out.push({level,msg,id:d.id,port:p?.name});
 for(const l of s.links){
  let a=device(s,l.a),b=device(s,l.b),p=getPort(a,l.ap),q=getPort(b,l.bp),st=physicalStatus(s,l);
  if(!st.data)continue;
  if(p.duplex!=='auto'&&q.duplex!=='auto'&&p.duplex!==q.duplex)add('Duplex',a.name+' '+p.name+' et '+b.name+' '+q.name+' : duplex forcés différents. Un vrai lien peut subir des pertes ; harmonisez les paramètres.',a,p);
  if(a.type==='switch'&&b.type==='switch'&&p.mode!=='routed'&&q.mode!=='routed'){
   if(p.mode!==q.mode)add('VLAN',a.name+' '+p.name+' ↔ '+b.name+' '+q.name+' : modes access/trunk différents.',a,p);
   else if(p.mode==='trunk'&&p.native!==q.native)add('VLAN natif','VLAN natifs différents sur '+a.name+' ↔ '+b.name+'.',a,p);
   else if(p.mode==='access'&&p.vlan!==q.vlan)add('VLAN access','VLAN access différents sur '+a.name+' ↔ '+b.name+'.',a,p);
  }
  if(p.ip&&q.ip&&p.mode==='routed'&&q.mode==='routed'&&(!sameSubnet(p.ip,q.ip,p.mask)||!sameSubnet(q.ip,p.ip,q.mask)))add('Sous-réseau',a.name+' '+p.name+' et '+b.name+' '+q.name+' : adresses de la liaison hors du même sous-réseau.',a,p);
 }
 for(const d of s.devices){
  for(const p of Object.values(d.interfaces))if(p.ip&&!isUsableHost(p.ip,p.mask))add('IPv4 hôte',d.name+' '+p.name+' : adresse réseau/broadcast ou masque incorrect.',d,p);
  if(d.gateway&&d.power&&ipsFor(d).some(p=>p.up&&sameSubnet(p.ip,d.gateway,p.mask))){const target=configuredIP(s,d.gateway);if(target.length!==1||target[0].d.id===d.id||!target[0].d.routing||!ipsFor(d).some(p=>p.up&&sameSubnet(p.ip,d.gateway,p.mask)&&walkL2(s,d,p.name,target[0]?.d,target[0]?.p?.name).ok))add('Passerelle',d.name+' : passerelle '+d.gateway+' absente, non routante ou non joignable sur le LAN.',d);}
  if(d.dhcpLease){const server=device(s,d.dhcpLease.server),pool=server?.dhcp?.pools?.[d.dhcpLease.pool];if(!server||!pool||!server.power||isLabServer(server)&&!server.services?.enabled?.dhcp||!sameSubnet(d.dhcpLease.ip,pool?.net,pool?.mask)||pool?.start&&ipNum(d.dhcpLease.ip)<ipNum(pool.start)||pool?.end&&ipNum(d.dhcpLease.ip)>ipNum(pool.end))add('Bail DHCP',d.name+' : bail à renouveler ; serveur/pool indisponible ou plage modifiée.',d,d.interfaces.eth0);}
  if(isLabServer(d)&&d.power&&Object.values(d.services?.enabled||{}).some(Boolean)&&!ipsFor(d).some(p=>p.up))add('Services',d.name+' : service actif sans adresse IPv4 sur une interface active.',d,d.interfaces.eth0);
 }
 return out;
}

function networkConfigStamp(s){let h=2166136261,k=networkConfigKey(s);for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);return (h>>>0).toString(36);}

const auditExecBase=execCmd;
execCmd=function(s,d,raw){const previous=d.serviceResult;const r=auditExecBase(s,d,raw);if(d.serviceResult&&d.serviceResult!==previous)d.serviceResult.configStamp=networkConfigStamp(s);return r};
