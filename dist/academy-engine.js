/* NetLab Academy — simulation locale déterministe, sans accès à des équipements réels. */
const advProtocols=['ospf','eigrp','bgp'];
function advConfig(d){return d.advanced||(d.advanced={protocols:{},stp:{},ipv6Routing:false,ipv6Routes:[],ipv6Gateway:''});}
function advGet(d){return d?.advanced||{protocols:{},stp:{},ipv6Routing:false,ipv6Routes:[],ipv6Gateway:''};}
const advL3=d=>d.type==='router'&&!isWanCloud(d)||d.type==='switch'&&mdl(d.model).layer3;
const advPort=p=>p&&!p.management&&p.mode==='routed';
function ipv6Number(s){if(typeof s!=='string'||!s||s.length>39||s.includes('%')||s.includes('.')||s.split('::').length>2)return null;let halves=s.toLowerCase().split('::'),parts=halves.flatMap(x=>x?x.split(':'):[]);if(parts.some(x=>!/^[0-9a-f]{1,4}$/.test(x)))return null;if(halves.length===1&&parts.length!==8||halves.length===2&&parts.length>=8)return null;if(halves.length===2){let left=halves[0]?halves[0].split(':'):[],right=halves[1]?halves[1].split(':'):[];parts=[...left,...Array(8-left.length-right.length).fill('0'),...right]}return parts.reduce((n,x)=>(n<<16n)|BigInt('0x'+x),0n);}
function ipv6CIDR(s){if(typeof s!=='string'||!/^.+\/\d{1,3}$/.test(s))return null;let [addr,p]=s.split('/'),n=ipv6Number(addr),prefix=+p;return n===null||prefix<0||prefix>128?null:{addr:addr.toLowerCase(),number:n,prefix};}
function ipv6Format(n){let a=Array.from({length:8},(_,i)=>((n>>BigInt((7-i)*16))&65535n).toString(16)),best=-1,len=0;for(let i=0;i<8;i++){if(a[i]!=='0')continue;let j=i;while(j<8&&a[j]==='0')j++;if(j-i>len){best=i;len=j-i;}i=j-1;}return len>=2?a.slice(0,best).join(':')+'::'+a.slice(best+len).join(':'):a.join(':');}
const same6=(a,b,p)=>a!==null&&b!==null&&p>=0&&p<=128&&(a>>BigInt(128-p))===(b>>BigInt(128-p));
function ip6Ports(d){return Object.values(d.interfaces).filter(p=>advPort(p)&&ipv6CIDR(p.ipv6||''));}
function fwDenied(d){return d.model==='firewall-lab'&&d.firewallPolicy==='deny';}
PORT_MEDIA.wifi={label:'Radio Wi-Fi virtuelle',rates:[100,300,600]};
MODELS.push(M('wifi-ap','Point d’accès Wi-Fi (TP)','switch','Wi-Fi','Pont Ethernet / Wi-Fi pédagogique. Quatre associations virtuelles, profils WPA2/WPA3.',[group('gi0/',2,'rj45',[100,1000],0),group('wlan',4,'wifi',[100,300,600],0)],true,false),
 M('wifi-client','PC Wi-Fi (TP)','pc','Wi-Fi','Terminal sans fil du laboratoire, même configuration IP que les PC filaires.',[group('eth',1,'wifi',[100,300,600],0)],true,false),
 M('firewall-lab','Pare-feu routé (TP)','router','Sécurité','Pare-feu pédagogique à politique de transfert IP autorisé/refusé ; aucun trafic réel.',[group('gi0/',3,'rj45',[100,1000],0)],true,true));
CABLES.push(C('wifi','Association Wi-Fi (virtuelle)','Sans fil',['wifi'],['wifi'],[100,300,600],100,'#c084fc','Association AP-client : SSID et profil de sécurité doivent correspondre. Pas de simulation radio réelle.'));
function isRadioAP(d){return d?.model==='wifi-ap'||d?.model==='dsl-router'}
function isRadioClient(d){return d?.model==='wifi-client'||!!d&&MODELS.some(m=>m.dual&&m.id===d.model)}
function wifiProfile(d){return d.wifi||{ssid:'NETLAB',security:'wpa2'};}
const academyPhysicalBase=physicalStatus;
physicalStatus=function(s,l){
 let st=academyPhysicalBase(s,l);if(l.kind!=='wifi'||!st.connected)return st;
 let a=device(s,l.a),b=device(s,l.b),pa=wifiProfile(a),pb=wifiProfile(b);
 if(!(isRadioAP(a)&&isRadioClient(b)||isRadioAP(b)&&isRadioClient(a))||pa.ssid!==pb.ssid||pa.security!==pb.security)return {...st,data:false,connected:false,speed:0,code:'wifi-profile',why:'Association Wi-Fi refusée : AP/client, SSID ou sécurité incompatibles.',fix:'Vérifiez le SSID et le profil WPA2/WPA3 du point d’accès et du terminal.'};
 return {...st,why:'Association Wi-Fi virtuelle opérationnelle'};
};
/* STP : arbre déterministe par VLAN, avec priorité racine et coût de lien. */
function stpTopology(s,vlan){
 const nodes=s.devices.filter(d=>d.type==='switch'&&d.power!==false&&d.vlans[vlan]),ids=new Set(nodes.map(d=>d.id));
 const edges=s.links.filter(l=>{if(!ids.has(l.a)||!ids.has(l.b)||!physicalStatus(s,l).data)return false;let a=getPort(device(s,l.a),l.ap),b=getPort(device(s,l.b),l.bp);let has=p=>p.mode==='access'?p.vlan===vlan:p.mode==='trunk'&&vlanAllowed(p,vlan);return has(a)&&has(b)&&(a.mode===b.mode?a.mode!=='trunk'||(a.native===vlan)===(b.native===vlan):(a.mode==='trunk'?a.native:b.native)===vlan);});
 const priority=d=>advGet(d).stp?.[vlan]??32768;
 const order=(a,b)=>priority(a)-priority(b)||a.id.localeCompare(b.id);
 const blocked=new Set(edges.map(e=>e.id)),roots={},distance={},unseen=new Set(ids);
 while(unseen.size){let root=nodes.filter(d=>unseen.has(d.id)).sort(order)[0],cost={[root.id]:0},parents={},pending=new Set([root.id]);
  while(pending.size){let id=[...pending].sort((a,b)=>cost[a]-cost[b]||a.localeCompare(b))[0];pending.delete(id);if(!unseen.has(id))continue;unseen.delete(id);roots[id]=root.id;distance[id]=cost[id];if(parents[id])blocked.delete(parents[id]);for(let e of edges){let peer=e.a===id?e.b:e.b===id?e.a:null;if(!peer||!unseen.has(peer))continue;let n=cost[id]+Math.max(1,Math.round(20000000/physicalStatus(s,e).speed));if(cost[peer]===undefined||n<cost[peer]||n===cost[peer]&&e.id.localeCompare(parents[peer])<0){cost[peer]=n;parents[peer]=e.id;pending.add(peer);}}}
 }
 return {vlan,roots,blocked,distance,edges};
}
function stpPermits(s,l,id,port,tag,cache){let d=device(s,id),other=device(s,l.a===id?l.b:l.a);if(d?.type!=='switch'||other?.type!=='switch')return true;let p=getPort(d,port);if(!p||p.mode==='routed')return true;let v=p.mode==='access'?p.vlan:tag??p.native;if(!cache.has(v))cache.set(v,stpTopology(s,v));return !cache.get(v).blocked.has(l.id);}
/* Routage : adjacences vérifiées par le moteur L2, annonces connectées uniquement. */
const advNet=(p)=>({net:numIP((ipNum(p.ip)&ipNum(p.mask))>>>0),mask:p.mask});
function advMatch(p,n){return valIP(p.ip)&&valIP(n.net)&&valIP(n.wild)&&((ipNum(p.ip)&~ipNum(n.wild))>>>0)===((ipNum(n.net)&~ipNum(n.wild))>>>0);}
function advNetworks(d,k,p){let r=advGet(d).protocols?.[k];if(!r)return [];return r.networks.filter(n=>k==='bgp'?n.net===advNet(p).net&&n.mask===p.mask:advMatch(p,n));}
function advActive(s,d){return ipsFor(d).filter(p=>advPort(p)&&p.up&&statusPort(s,d,p.name)==='up');}
function dynamicTopology(s){
 const nodes=s.devices.filter(d=>advL3(d)&&d.routing&&d.power!==false&&Object.keys(advGet(d).protocols||{}).length),ports=new Map(nodes.map(d=>[d.id,advActive(s,d)]));
 const adj=Object.fromEntries(advProtocols.map(k=>[k,[]]));
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){let a=nodes[i],b=nodes[j];for(let p of ports.get(a.id))for(let q of ports.get(b.id)){
 if(!sameSubnet(p.ip,q.ip,p.mask)||p.mask!==q.mask||p.ip===q.ip)continue;
 let shared=advProtocols.filter(k=>{let x=advGet(a).protocols[k],y=advGet(b).protocols[k];if(!x||!y)return false;if(k==='bgp')return x.neighbors?.[q.ip]===y.id&&y.neighbors?.[p.ip]===x.id;if(k==='eigrp')return x.id===y.id&&advNetworks(a,k,p).length&&advNetworks(b,k,q).length;return advNetworks(a,k,p).some(n=>advNetworks(b,k,q).some(m=>m.area===n.area));});
 if(!shared.length)continue;let w=walkL2(s,a,p.name,b,q.name);if(!w.ok||!walkL2(s,b,q.name,a,p.name).ok)continue;
 let speed=Math.min(...w.steps.map(h=>physicalStatus(s,s.links.find(l=>l.id===h.link)).speed),100000);
 for(let k of shared){let x=advGet(a).protocols[k],y=advGet(b).protocols[k];let cost=k==='ospf'?Math.max(1,Math.round(1000/speed)):1;adj[k].push({a:a.id,b:b.id,ap:p.name,bp:q.name,aip:p.ip,bip:q.ip,cost,external:k==='bgp'&&x.id!==y.id,area:k==='ospf'?advNetworks(a,k,p).find(n=>advNetworks(b,k,q).some(m=>m.area===n.area))?.area:null});}
 }}
 return {nodes,ports,adj};
}
function learnedRoutes(s,top=dynamicTopology(s)){
 let tables=Object.fromEntries(s.devices.map(d=>[d.id,[]]));
 for(let source of top.nodes)for(let k of advProtocols){
 let own=advGet(source).protocols[k];if(!own)continue;let best={[source.id]:{cost:0,next:null,path:[source.id],asPath:[],firstExternal:false}},todo=new Set([source.id]),settled=new Set();
 while(todo.size){let id=[...todo].sort((a,b)=>best[a].cost-best[b].cost||a.localeCompare(b))[0];todo.delete(id);if(settled.has(id))continue;settled.add(id);let state=best[id],d=device(s,id);
 if(id!==source.id){for(let p of top.ports.get(id)||[]){if(!advNetworks(d,k,p).length)continue;let n=advNet(p);if(top.ports.get(source.id).some(q=>advNet(q).net===n.net&&q.mask===n.mask))continue;tables[source.id].push({...n,next:state.next,protocol:k,ad:k==='ospf'?110:k==='eigrp'?90:state.firstExternal?20:200,metric:state.cost,path:state.path,asPath:state.asPath});}}
 for(let e of top.adj[k]){let neighbor=e.a===id?e.b:e.b===id?e.a:null;if(!neighbor||settled.has(neighbor)||state.path.includes(neighbor))continue;let peer=device(s,neighbor),asn=advGet(peer).protocols[k].id;
 if(k==='bgp'&&e.external&&(asn===own.id||state.asPath.includes(asn)))continue;
 let n={cost:state.cost+e.cost,next:state.next||(e.a===id?e.bip:e.aip),path:[...state.path,neighbor],asPath:k==='bgp'&&e.external?[...state.asPath,asn]:state.asPath,firstExternal:state.next?state.firstExternal:e.external};if(!best[neighbor]||n.cost<best[neighbor].cost){best[neighbor]=n;todo.add(neighbor);}}
 }
 }
 for(let id of Object.keys(tables)){let map=new Map();for(let r of tables[id].sort((a,b)=>a.ad-b.ad||a.metric-b.metric||a.next.localeCompare(b.next))){let key=r.net+'/'+r.mask;if(!map.has(key))map.set(key,r);}tables[id]=[...map.values()];}return tables;
}
function academyRoutes(s,d,tables){return [...d.routes.map(r=>({...r,ad:1,metric:0})),...(tables?.[d.id]||[])].sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask)||a.ad-b.ad||a.metric-b.metric);}
function routeWalk6(s,source,targetAddr,forced=null){
 let target=ipv6Number(targetAddr),steps=[],logical=[source.id],sourceIP=null,seen=new Set();
 const fail=(code,d,pt,msg,fix)=>({ok:false,steps,logical,sourceIP,diagnostic:reason('L3',code,d.id,pt,msg,fix)});
 let find=n=>s.devices.flatMap(d=>ip6Ports(d).filter(p=>ipv6CIDR(p.ipv6).number===n).map(p=>({d,p})));
 if(target===null)return fail('ipv6-invalid',source,null,'Adresse IPv6 invalide.','Utilisez une adresse IPv6 valide.');
 let targets=find(target);if(targets.length!==1)return fail(targets.length?'ipv6-duplicate':'ipv6-unknown',source,null,targets.length?'Adresse IPv6 dupliquée.':'Aucune interface avec cette IPv6.','Vérifiez les adresses IPv6.');let end=targets[0],cur=source;
 for(let i=0;i<32;i++){if(cur.power===false)return fail('power',cur,null,'Équipement hors tension.','Allumez cet équipement.');if(seen.has(cur.id))return fail('ipv6-loop',cur,null,'Boucle de routage IPv6.','Vérifiez les routes IPv6.');seen.add(cur.id);
 if(cur.id===end.d.id)return end.p.up?{ok:true,steps,sourceIP:sourceIP||ipv6CIDR(end.p.ipv6).addr,logical}:fail('shutdown',cur,end.p.name,'Interface IPv6 inactive.','Activez le port.');
 if(cur!==source&&(!advGet(cur).ipv6Routing||fwDenied(cur)))return fail('ipv6-forward',cur,null,'Transfert IPv6 désactivé ou refusé.','Vérifiez ipv6 unicast-routing ou la politique du pare-feu.');
 let ports=ip6Ports(cur).filter(p=>p.up&&(!forced||cur!==source||ipv6CIDR(p.ipv6).number===ipv6Number(forced)));
 if(!ports.length)return fail('ipv6-no-address',cur,null,'Aucune interface IPv6 active.','Attribuez une adresse IPv6 et un préfixe.');
 let direct=ports.filter(p=>same6(ipv6CIDR(p.ipv6).number,target,ipv6CIDR(p.ipv6).prefix)).sort((a,b)=>ipv6CIDR(b.ipv6).prefix-ipv6CIDR(a.ipv6).prefix);
 let conf=advGet(cur),routes=(conf.ipv6Routing?conf.ipv6Routes:[]).filter(r=>{let c=ipv6CIDR(r.dest);return c&&same6(c.number,target,c.prefix)}).sort((a,b)=>ipv6CIDR(b.dest).prefix-ipv6CIDR(a.dest).prefix);
 let hop=direct.length&&(!routes.length||ipv6CIDR(direct[0].ipv6).prefix>=ipv6CIDR(routes[0].dest).prefix)?target:ipv6Number(routes[0]?.next||conf.ipv6Gateway||'');
 if(hop===null)return fail('ipv6-no-route',cur,null,'Aucune route IPv6 vers '+targetAddr+'.','Configurez une passerelle ou une route IPv6.');
 let ns=find(hop);if(ns.length!==1)return fail('ipv6-neighbor',cur,null,'Prochain saut IPv6 absent ou dupliqué.','Vérifiez le prochain saut.');
 let n=ns[0],eligible=ports.filter(p=>same6(ipv6CIDR(p.ipv6).number,hop,ipv6CIDR(p.ipv6).prefix));let last;
 for(let p of eligible){let w=walkL2(s,cur,p.name,n.d,n.p.name);if(w.ok&&n.p.up){if(!sourceIP)sourceIP=ipv6CIDR(p.ipv6).addr;steps.push(...w.steps);cur=n.d;logical.push(cur.id);last=null;break;}last=w.diagnostic;}if(last)return {...fail('ipv6-l2',cur,null,last.message,last.fix),diagnostic:last,steps:[...steps,...(last.steps||[])]};if(!eligible.length)return fail('ipv6-next-subnet',cur,null,'La passerelle IPv6 n’est pas sur un lien local.','Vérifiez le préfixe et le prochain saut.');
 }
 return fail('ipv6-hop-limit',cur,null,'Hop Limit épuisé.','Contrôlez les routes.');
}
function tracePing6(s,d,ip){if(!d)return {ok:false,steps:[],path:[],diagnostic:reason('L3','ipv6-source',null,null,'Source absente.','Sélectionnez une source.')};let f=routeWalk6(s,d,ip),steps=f.steps.map(x=>({...x,phase:'request'})),r=null;if(f.ok){let target=device(s,f.logical.at(-1));r=routeWalk6(s,target,f.sourceIP);steps.push(...r.steps.map(x=>({...x,phase:'reply'})));}let ok=!!(f.ok&&r?.ok),diagnostic=ok?null:f.ok?{...r.diagnostic,message:'Réponse ICMPv6 impossible : '+r.diagnostic.message,phase:'reply'}:f.diagnostic;return {ok,protocol:'ICMPv6',steps,path:f.logical.map(id=>device(s,id)?.name||id),source:d.id,target:ip,sourceIP:f.sourceIP,diagnostic,message:ok?'!!!!!\nICMPv6 : 5/5 réponses':'.....\nICMPv6 : 0/5 réponses\n'+diagnostic.message};}
const academyPingBase=tracePing;
tracePing=function(s,d,ip){return String(ip).includes(':')?tracePing6(s,d,ip):academyPingBase(s,d,ip)};
/* CLI IOS : commandes réellement reliées aux états précédents. */
CLI_MODES['router-config']='Configuration routeur';
for(let c of ['router ospf @','router eigrp @','router bgp @','no router ospf @','no router eigrp @','no router bgp @','ipv6 unicast-routing','no ipv6 unicast-routing','ipv6 route @ @','no ipv6 route @ @','spanning-tree vlan @ priority @'])cliPattern('global',c);
for(let c of ['network @ @ area @','network @ @','network @ mask @','no network @ @ area @','no network @ @','no network @ mask @','neighbor @ remote-as @','no neighbor @','exit','end'])cliPattern('router-config',c);
for(let c of ['ipv6 address @','no ipv6 address'])cliPattern('int',c);
for(let c of ['show ip protocols','show ip ospf neighbor','show ip eigrp neighbors','show ip bgp summary','show ip bgp','show spanning-tree','show spanning-tree vlan @','show ipv6 route','show ipv6 interface brief','show ipv6 neighbors'])cliPattern('priv',c);
function protocolReport(s,d,k){let top=dynamicTopology(s),a=top.adj[k].filter(e=>e.a===d.id||e.b===d.id),rows=a.map(e=>{let peer=device(s,e.a===d.id?e.b:e.a),ip=e.a===d.id?e.bip:e.aip;return peer.name+'  '+ip+'  '+(k==='ospf'?'FULL · area '+e.area:k==='eigrp'?'UP · AS '+advGet(peer).protocols[k].id:'Established · AS '+advGet(peer).protocols[k].id)});return k.toUpperCase()+' · adjacences virtuelles\n'+(rows.join('\n')||'Aucune adjacence opérationnelle. Vérifiez sous-réseau, interfaces et paramètres du protocole.');}
function ipv6RouteReport(s,d){let connected=ip6Ports(d).filter(p=>p.up).map(p=>{let c=ipv6CIDR(p.ipv6),bits=BigInt(128-c.prefix);return 'C   '+ipv6Format(c.number>>bits<<bits)+'/'+c.prefix+' · '+p.name});return 'IPv6 · routes connectées et statiques\n'+[...connected,...advGet(d).ipv6Routes.map(r=>'S   '+r.dest+' via '+r.next)].join('\n');}
const academyExecBase=execCmd;
execCmd=function(s,d,raw){
 if(d.power===false)return academyExecBase(s,d,raw);
 let a=raw.trim(),exp=cliExpand(a,d.mode),cmd=exp.value||a,v=cmd.toLowerCase(),ok=text=>({text,error:false}),err=text=>({text:'% '+text,error:true}),m;
 if(exp.error)return err(exp.error);
 if(d.type==='pc'){
  if((m=a.match(/^ipv6\s+(\S+)(?:\s+(\S+))?$/i))){let c=ipv6CIDR(m[1]);if(!c||m[2]&&ipv6Number(m[2])===null)return err('Syntaxe : ipv6 adresse/préfixe [passerelle IPv6]');d.interfaces.eth0.ipv6=c.addr+'/'+c.prefix;advConfig(d).ipv6Gateway=m[2]||'';return ok('Configuration IPv6 enregistrée.');}
  if(/^ipconfig(?: \/all)?$/i.test(a)&&d.interfaces.eth0.ipv6){let out=academyExecBase(s,d,raw);return ok(out.text+'\nIPv6 : '+d.interfaces.eth0.ipv6+'\nPasserelle IPv6 : '+(advGet(d).ipv6Gateway||'—'));}
 }
 if(d.type!=='pc'&&d.mode==='global'&&(m=v.match(/^(no )?router (ospf|eigrp|bgp) (\d+)$/))){let [,remove,k,id]=m;id=+id;if(!advL3(d)||!d.routing)return err('Activez le routage IPv4 sur un équipement L3 compatible.');if(id<1||id>65535)return err('Identifiant de processus / AS : 1 à 65535.');let p=advConfig(d).protocols;if(remove){if(p[k]?.id!==id)return err('Processus absent.');delete p[k];return ok('Processus retiré.');}if(p[k]&&p[k].id!==id)return err('Un seul processus '+k.toUpperCase()+' par équipement dans ce laboratoire.');p[k]??={id,networks:[],neighbors:{}};d.advProcess=k;d.mode='router-config';return ok('');}
 if(d.mode==='router-config'){
  let k=d.advProcess,conf=advGet(d).protocols[k];if(!conf)return err('Processus absent ; utilisez end.');
  if(v==='exit'||v==='end'){d.mode=v==='end'?'priv':'global';delete d.advProcess;return ok('');}
  if(v==='?'||v==='help')return ok(k==='ospf'?'network adresse wildcard area id\nno network adresse wildcard area id\nexit · end':k==='eigrp'?'network adresse wildcard\nno network adresse wildcard\nexit · end':'network réseau mask masque\nneighbor IP remote-as AS\nno neighbor IP\nexit · end');
  if(v.startsWith('do show ')){let temp=d.mode;d.mode='priv';let out=execCmd(s,d,cmd.slice(3));d.mode=temp;return out}
  if((m=v.match(/^(no )?network (\S+) (?:mask (\S+)|(\S+)(?: area (\d+))?)$/))){let [,remove,net,mask,wild,area]=m;if(!valIP(net)||k==='bgp'&&(!mask||maskPrefix(mask)<0||advNet({ip:net,mask}).net!==net)||k!=='bgp'&&(!valIP(wild)||mask)||k==='ospf'&&(area===undefined||+area>4294967295)||k==='eigrp'&&area!==undefined)return err('Paramètres network invalides pour '+k.toUpperCase());let n=k==='bgp'?{net,mask}:k==='ospf'?{net,wild,area:+area}:{net,wild};let match=x=>JSON.stringify(x)===JSON.stringify(n);if(remove)conf.networks=conf.networks.filter(x=>!match(x));else if(!conf.networks.some(match)){if(conf.networks.length>=32)return err('Limite de 32 annonces.');conf.networks.push(n);}return ok('');}
  if(k==='bgp'&&(m=v.match(/^neighbor (\S+) remote-as (\d+)$/))){if(!valIP(m[1])||+m[2]<1||+m[2]>65535)return err('Voisin ou AS invalide.');if(Object.keys(conf.neighbors).length>=32&&!conf.neighbors[m[1]])return err('Limite de voisins atteinte.');conf.neighbors[m[1]]=+m[2];return ok('');}
  if(k==='bgp'&&(m=v.match(/^no neighbor (\S+)$/))){delete conf.neighbors[m[1]];return ok('');}
  return err('Commande non prise en charge dans ce sous-mode. Tapez ?.');
 }
 if(d.type!=='pc'&&d.mode==='global'){
  if(/^((no )?ipv6 unicast-routing)$/.test(v)){if(!advL3(d))return err('Un équipement L3 est requis.');advConfig(d).ipv6Routing=!v.startsWith('no');return ok('');}
  if((m=v.match(/^(no )?ipv6 route (\S+) (\S+)$/))){let c=ipv6CIDR(m[2]);if(!advL3(d)||!c||ipv6Number(m[3])===null||(c.number>>BigInt(128-c.prefix)<<BigInt(128-c.prefix))!==c.number)return err('Route IPv6 invalide.');let list=advConfig(d).ipv6Routes,match=r=>r.dest===m[2]&&r.next===m[3];if(m[1])advConfig(d).ipv6Routes=list.filter(r=>!match(r));else if(!list.some(match)){if(list.length>=128)return err('Limite de 128 routes IPv6.');list.push({dest:m[2],next:m[3]});}return ok('');}
  if((m=v.match(/^spanning-tree vlan (\d+) priority (\d+)$/))){let vlan=+m[1],p=+m[2];if(d.type!=='switch'||!d.vlans[vlan]||p<0||p>61440||p%4096)return err('VLAN existant et priorité multiple de 4096 (0–61440) requis.');advConfig(d).stp[vlan]=p;return ok('');}
 }
 if(d.mode==='int'&&(m=v.match(/^ipv6 address (\S+)$/))){let c=ipv6CIDR(m[1]),p=getPort(d,d.current);if(!advPort(p)||!c)return err('Interface routée et IPv6/préfixe valides requis.');p.ipv6=c.addr+'/'+c.prefix;return ok('');}
 if(d.mode==='int'&&v==='no ipv6 address'){delete getPort(d,d.current).ipv6;return ok('');}
 if(d.mode==='priv'){
  if((m=v.match(/^show ip route (\S+)$/))&&valIP(m[1])){let routes=academyRoutes(s,d,learnedRoutes(s)).filter(r=>sameSubnet(m[1],r.net,r.mask));let direct=advActive(s,d).filter(p=>sameSubnet(p.ip,m[1],p.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask))[0];if(direct&&(!routes.length||maskPrefix(direct.mask)>=maskPrefix(routes[0].mask)))return ok('Connected via '+direct.name+' · '+direct.ip+'/'+maskPrefix(direct.mask));let route=routes[0];return ok(route?route.net+'/'+maskPrefix(route.mask)+' via '+route.next+' · '+(route.protocol||'statique')+' ['+route.ad+'/'+route.metric+']':'Aucune route vers '+m[1]);}
  if(v==='show ip route'){let o=academyExecBase(s,d,'show ip route'),r=learnedRoutes(s)[d.id]||[];return ok(o.text+'\nCodes dynamiques : O - OSPF, D - EIGRP, B - BGP\n'+r.map(x=>({ospf:'O',eigrp:'D',bgp:'B'}[x.protocol])+'   '+x.net+'/'+maskPrefix(x.mask)+' ['+x.ad+'/'+x.metric+'] via '+x.next).join('\n'));}
  if(v==='show ip protocols')return ok(advProtocols.filter(k=>advGet(d).protocols[k]).map(k=>k.toUpperCase()+' '+advGet(d).protocols[k].id+' · '+advGet(d).protocols[k].networks.length+' annonces configurées').join('\n')||'Aucun processus de routage dynamique.');
  if(v==='show ip ospf neighbor')return ok(protocolReport(s,d,'ospf'));
  if(v==='show ip eigrp neighbors')return ok(protocolReport(s,d,'eigrp'));
  if(v==='show ip bgp summary')return ok(protocolReport(s,d,'bgp'));
  if(v==='show ip bgp')return ok(learnedRoutes(s)[d.id].filter(r=>r.protocol==='bgp').map(r=>r.net+'/'+maskPrefix(r.mask)+' via '+r.next+' AS_PATH '+r.asPath.join(' ')).join('\n')||'Aucune route BGP apprise.');
  if((m=v.match(/^show spanning-tree(?: vlan (\d+))?$/))){if(d.type!=='switch')return err('Commande destinée aux switches.');let vlans=m[1]?[+m[1]]:Object.keys(d.vlans).map(Number);return ok(vlans.map(vlan=>{let t=stpTopology(s,vlan),root=device(s,t.roots[d.id]);return 'VLAN '+vlan+' · Root '+(root?.name||'—')+' · Priorité '+(advGet(d).stp[vlan]??32768)+'\n'+t.edges.filter(e=>e.a===d.id||e.b===d.id).map(e=>(e.a===d.id?e.ap:e.bp)+'  '+(t.blocked.has(e.id)?'ALTERNATE / DISCARDING (liaison)':'FORWARDING')).join('\n')}).join('\n'));}
  if(v==='show ipv6 route')return ok(ipv6RouteReport(s,d));
  if(v==='show ipv6 interface brief')return ok(ip6Ports(d).map(p=>p.name+'  '+p.ipv6+'  '+statusPort(s,d,p.name)).join('\n')||'Aucune interface IPv6 configurée.');
  if(v==='show ipv6 neighbors')return ok(s.devices.flatMap(peer=>peer===d?[]:ip6Ports(peer).filter(q=>ip6Ports(d).some(p=>p.up&&q.up&&same6(ipv6CIDR(p.ipv6).number,ipv6CIDR(q.ipv6).number,ipv6CIDR(p.ipv6).prefix)&&walkL2(s,d,p.name,peer,q.name).ok)).map(p=>ipv6CIDR(p.ipv6).addr+'  '+peer.name+'  REACHABLE (virtuel)')).join('\n')||'Aucun voisin IPv6 joignable.');
 }
 if((d.type==='pc'||['priv','user'].includes(d.mode))&&(m=a.match(/^(ping|tracert|traceroute)\s+([0-9a-f:]+)$/i))&&m[2].includes(':')){let t=tracePing6(s,d,m[2]);s.lastPing={source:d.id,target:m[2],ok:t.ok,path:t.path};return ok(m[1].toLowerCase()==='ping'?t.message:t.path.join(' → ')+(t.ok?'':' · '+t.diagnostic.message));}
 return academyExecBase(s,d,raw);
};
const academyRunningBase=running;
running=function(d){let txt=academyRunningBase(d),a=advGet(d),lines=[];
 if(a.ipv6Routing)lines.push('ipv6 unicast-routing');
 for(let r of a.ipv6Routes)lines.push('ipv6 route '+r.dest+' '+r.next);
 for(let p of ip6Ports(d))txt=txt.replace('interface '+pretty(p.name)+'\n','interface '+pretty(p.name)+'\n ipv6 address '+p.ipv6+'\n');
 for(let [v,p] of Object.entries(a.stp))lines.push('spanning-tree vlan '+v+' priority '+p);
 for(let k of advProtocols){let p=a.protocols[k];if(!p)continue;lines.push('router '+k+' '+p.id);for(let n of p.networks)lines.push(' network '+n.net+' '+(k==='bgp'?'mask '+n.mask:n.wild+(k==='ospf'?' area '+n.area:'')));for(let [ip,asn] of Object.entries(p.neighbors||{}))lines.push(' neighbor '+ip+' remote-as '+asn);lines.push('!');}
 return lines.length?txt.replace(/\nend\s*$/,'\n'+lines.join('\n')+'\nend'):txt;
};
const academyStateBase=labStateError;
labStateError=function(s,opts){let e=academyStateBase(s,opts);if(e)return e;for(let d of s.devices){
 for(let p of Object.values(d.interfaces))if(p.ipv6!==undefined&&!ipv6CIDR(p.ipv6))return d.name+' : IPv6 invalide.';
 if(d.wifi!==undefined&&(!labObject(d.wifi)||!labString(d.wifi.ssid,32)||!d.wifi.ssid.trim()||!['wpa2','wpa3','open'].includes(d.wifi.security)))return d.name+' : profil Wi-Fi invalide.';
 if(d.firewallPolicy!==undefined&&!['allow','deny'].includes(d.firewallPolicy))return d.name+' : politique pare-feu invalide.';
 if(d.advanced!==undefined){let a=d.advanced;if(!labObject(a)||!labObject(a.protocols)||!labObject(a.stp)||typeof a.ipv6Routing!=='boolean'||!Array.isArray(a.ipv6Routes)||a.ipv6Routes.length>128||a.ipv6Routes.some(r=>!labObject(r)||!ipv6CIDR(r.dest)||ipv6Number(r.next)===null)||typeof a.ipv6Gateway!=='string'||a.ipv6Gateway&&ipv6Number(a.ipv6Gateway)===null)return d.name+' : configuration avancée invalide.';
 if(Object.entries(a.stp).some(([v,p])=>!labVlan(+v)||!Number.isInteger(p)||p<0||p>61440||p%4096))return d.name+' : priorité STP invalide.';
 for(let [k,p] of Object.entries(a.protocols)){if(!advProtocols.includes(k)||!labObject(p)||!Number.isInteger(p.id)||p.id<1||p.id>65535||!Array.isArray(p.networks)||p.networks.length>32||!labObject(p.neighbors)||Object.keys(p.neighbors).length>32||Object.entries(p.neighbors).some(([ip,n])=>!valIP(ip)||!Number.isInteger(n)||n<1||n>65535)||p.networks.some(n=>!labObject(n)||!valIP(n.net)||(k==='bgp'?maskPrefix(n.mask)<0:!valIP(n.wild)||k==='ospf'&&(!Number.isInteger(n.area)||n.area<0||n.area>4294967295))))return d.name+' : processus de routage invalide.';}
 }if(d.mode==='router-config'&&!advGet(d).protocols[d.advProcess])return d.name+' : sous-mode routeur invalide.';
 }return '';};
/* Examens pratiques : scores calculés sur l'état réel du réseau, jamais sur les clics. */
const ACADEMY_EXAMS=[
{id:'ospf',title:'OSPF · réseau d’entreprise',level:'Intermédiaire',description:'Trois routeurs, deux LAN. Créez les adjacences OSPF en area 0 et annoncez les réseaux connectés.',hints:['Sur chaque routeur : enable, configure terminal, router ospf 1.','Ajoutez network réseau wildcard area 0 pour chaque sous-réseau connecté.','show ip ospf neighbor, show ip route, ping de PC1 vers PC2.']},
{id:'eigrp',title:'EIGRP · routage dynamique',level:'Intermédiaire',description:'Même infrastructure, utilisez l’AS 100 et les annonces network. Vérifiez les adjacences et les routes D.',hints:['router eigrp 100','network réseau wildcard','show ip eigrp neighbors, show ip route.']},
{id:'bgp',title:'BGP · interconnexion de trois AS',level:'Avancé',description:'R1 AS 65001, R2 AS 65002, R3 AS 65003. Déclarez les voisins réciproques et annoncez les deux LAN.',hints:['router bgp 65001 (adaptez l’AS).','neighbor IP-du-voisin remote-as AS-du-voisin','network réseau mask masque (LAN connecté). show ip bgp summary.']},
{id:'stp',title:'STP · réseau redondant',level:'Intermédiaire',description:'Trois commutateurs en triangle. Faites de SW2 la racine du VLAN 1 avec une priorité 4096. Vérifiez le blocage et le ping.',hints:['Sur SW2 : spanning-tree vlan 1 priority 4096.','show spanning-tree vlan 1 sur chaque switch.','Débranchez un lien actif, puis observez le nouveau chemin.']},
{id:'ipv6',title:'IPv6 · deux sous-réseaux',level:'Intermédiaire',description:'Attribuez 2001:db8:10::10/64 à PC1, 2001:db8:10::1/64 au routeur côté gauche, 2001:db8:20::1/64 côté droit et 2001:db8:20::20/64 à PC2. Configurez les passerelles et le routage IPv6.',hints:['Sur les PC : ipv6 adresse/préfixe passerelle.','Sur routeur : ipv6 unicast-routing puis interface gi0/0 ou gi0/1, ipv6 address adresse/préfixe.','show ipv6 interface brief, show ipv6 route, ping 2001:db8:20::20.']},
{id:'wifi',title:'Wi-Fi · association et accès LAN',level:'Débutant',description:'Associez PC-WIFI à AP1 avec le SSID FORMATION et le profil WPA3. Attribuez un IPv4 dans le même réseau que SRV1 et testez le ping.',hints:['Sélectionnez AP1 et PC-WIFI puis utilisez Config. avancée pour modifier leur profil Wi-Fi.','Associer Wi-Fi relie le port radio du client à un port AP libre.','PC-WIFI : ip 192.168.40.10 255.255.255.0 ; SRV1 : 192.168.40.20/24.']},
{id:'firewall',title:'Pare-feu · filtrage inter-réseaux',level:'Intermédiaire',description:'Deux LAN reliés à FW1. Vérifiez d’abord la connectivité, puis refusez le transfert IP sur le pare-feu. La panne doit provenir de la politique, pas du câble.',hints:['L’adressage et le routage sont préparés. Vérifiez le ping dans les deux sens.','Sélectionnez FW1 puis Config. avancée, politique Refuser le transfert.','Le diagnostic attendu est firewall-policy ; les liens doivent rester actifs.']}
];
function examTemplate(id){
 let s=initial('free');s.devices=[];s.links=[];s.uid=20;s.academyExam=id;s.scenario='free';s.lastPing=null;
 let add=(id,m,n,x,y)=>{let d=modelDevice(m,id,n,x,y);s.devices.push(d);return d},addr=(d,p,ip,mask='255.255.255.0')=>Object.assign(d.interfaces[p],{ip,mask,up:true}),link=(a,ap,b,bp,kind='cat6a')=>s.links.push({id:'L'+(++s.uid),a:a.id,ap,b:b.id,bp,kind,length:3,kindSet:true});
 if(['ospf','eigrp','bgp'].includes(id)){
 let p=add('p1','pc','PC1',10,60),r1=add('r1','legacy-r','R1',28,40),r2=add('r2','legacy-r','R2',50,20),r3=add('r3','legacy-r','R3',72,40),q=add('p2','pc','PC2',90,60);addr(p,'eth0','192.168.10.10');p.gateway='192.168.10.1';addr(q,'eth0','192.168.20.20');q.gateway='192.168.20.1';addr(r1,'gi0/0','192.168.10.1');addr(r1,'gi0/1','10.0.12.1','255.255.255.252');addr(r2,'gi0/0','10.0.12.2','255.255.255.252');addr(r2,'gi0/1','10.0.23.1','255.255.255.252');addr(r3,'gi0/0','10.0.23.2','255.255.255.252');addr(r3,'gi0/1','192.168.20.1');link(p,'eth0',r1,'gi0/0');link(r1,'gi0/1',r2,'gi0/0','cross');link(r2,'gi0/1',r3,'gi0/0','cross');link(r3,'gi0/1',q,'eth0');s.selected='r1';
 }else if(id==='stp'){let a=add('s1','legacy-sw','SW1',23,40),b=add('s2','legacy-sw','SW2',50,15),c=add('s3','legacy-sw','SW3',77,40),p=add('p1','pc','PC1',15,78),q=add('p2','pc','PC2',85,78);addr(p,'eth0','192.168.10.10');addr(q,'eth0','192.168.10.20');link(a,'gi0/1',b,'gi0/1','cross');link(b,'gi0/2',c,'gi0/1','cross');link(c,'gi0/2',a,'gi0/2','cross');link(p,'eth0',a,'fa0/1');link(q,'eth0',c,'fa0/1');s.selected='s2';
 }else if(id==='wifi'){let p=add('p1','wifi-client','PC-WIFI',18,52),a=add('ap1','wifi-ap','AP1',49,32),q=add('srv1','server','SRV1',80,52);addr(q,'eth0','192.168.40.20');link(a,'gi0/0',q,'eth0');s.selected='ap1';
 }else{let p=add('p1','pc','PC1',15,55),r=add('r1',id==='firewall'?'firewall-lab':'legacy-r',id==='firewall'?'FW1':'R1',50,30),q=add('p2','pc','PC2',85,55);r.interfaces['gi0/0'].up=true;r.interfaces['gi0/1'].up=true;link(p,'eth0',r,'gi0/0');link(r,'gi0/1',q,'eth0');if(id==='firewall'){addr(p,'eth0','192.168.10.10');p.gateway='192.168.10.1';addr(q,'eth0','192.168.20.20');q.gateway='192.168.20.1';addr(r,'gi0/0','192.168.10.1');addr(r,'gi0/1','192.168.20.1');r.firewallPolicy='allow';}s.selected='r1';}
 return s;
}
function examScore(s,id=s.academyExam){let exam=ACADEMY_EXAMS.find(e=>e.id===id);if(!exam)return null;
 let results=[],add=(label,ok,points,fix)=>results.push({label,ok:!!ok,points,fix}),p=device(s,'p1'),q=device(s,'p2'),r=device(s,'r1'),check=(d,ip)=>!!d&&tracePing(s,d,ip).ok;
 if(advProtocols.includes(id)){let t=dynamicTopology(s),routes=learnedRoutes(s,t),r3=device(s,'r3');add('Les trois processus sont configurés', ['r1','r2','r3'].every((k,i)=>{let c=advGet(device(s,k)||{}).protocols[id];return c&&(id==='ospf'||c.id===(id==='eigrp'?100:65001+i))}),4,'Configurez le processus demandé sur chaque routeur.');add('Deux adjacences opérationnelles',t.adj[id].length===2,6,'Vérifiez les network/area ou les voisins et AS.');add('Routes distantes apprises dans les deux sens',routes.r1?.some(x=>x.net==='192.168.20.0'&&x.protocol===id)&&routes.r3?.some(x=>x.net==='192.168.10.0'&&x.protocol===id),6,'Annoncez les réseaux LAN connectés.');add('Ping aller-retour PC1 → PC2',check(p,'192.168.20.20'),4,'Vérifiez les routes et les passerelles.');
 }else if(id==='stp'){let t=stpTopology(s,1);add('SW2 racine VLAN 1',t.roots.s1==='s2'&&t.roots.s2==='s2'&&t.roots.s3==='s2',8,'Configurez priorité 4096 sur SW2.');add('Redondance : 3 liens et 1 bloqué',t.edges.length===3&&t.blocked.size===1,6,'Conservez le triangle de trois commutateurs.');add('Ping PC1 → PC2',check(p,'192.168.10.20'),6,'Vérifiez l’arbre et les interfaces.');}
 else if(id==='ipv6'){let is=(d,n,ip)=>getPort(d,n)?.ipv6&&ipv6CIDR(getPort(d,n).ipv6)?.number===ipv6CIDR(ip)?.number&&ipv6CIDR(getPort(d,n).ipv6)?.prefix===64;add('IPv6 PC1 et PC2',is(p,'eth0','2001:db8:10::10/64')&&is(q,'eth0','2001:db8:20::20/64'),4,'Attribuez les adresses /64 demandées.');add('Interfaces IPv6 du routeur',is(r,'gi0/0','2001:db8:10::1/64')&&is(r,'gi0/1','2001:db8:20::1/64'),6,'Configurez les deux interfaces L3.');add('Routage IPv6 et passerelles',!!r&&advGet(r).ipv6Routing&&ipv6Number(advGet(p||{}).ipv6Gateway)===ipv6Number('2001:db8:10::1')&&ipv6Number(advGet(q||{}).ipv6Gateway)===ipv6Number('2001:db8:20::1'),4,'Activez le transfert IPv6 et les passerelles PC.');add('Ping ICMPv6 aller-retour',check(p,'2001:db8:20::20'),6,'Contrôlez le routage et les liens.');}
 else if(id==='wifi'){let a=device(s,'ap1');add('SSID et sécurité WPA3 sur AP et client',a&&p&&[a,p].every(d=>wifiProfile(d).ssid==='FORMATION'&&wifiProfile(d).security==='wpa3'),6,'Appliquez le profil demandé aux deux appareils.');add('Association radio opérationnelle',s.links.some(l=>l.kind==='wifi'&&physicalStatus(s,l).data),6,'Associez le client à l’AP.');add('IPv4 correcte',getPort(p,'eth0')?.ip==='192.168.40.10',4,'Configurez le PC en /24.');add('Ping du serveur',check(p,'192.168.40.20'),4,'Vérifiez le pont Wi-Fi et la configuration IP.');}
 else if(id==='firewall'){let t=p?tracePing(s,p,'192.168.20.20'):null;add('Liens physiques actifs',s.links.length===2&&s.links.every(l=>physicalStatus(s,l).data),5,'Contrôlez les deux câbles.');add('Pare-feu en politique de refus',r?.model==='firewall-lab'&&fwDenied(r),5,'Appliquez le refus dans Config. avancée.');add('Ping bloqué précisément par la politique',t?.diagnostic?.code==='firewall-policy'&&t.diagnostic.at==='r1',10,'Le trafic doit être bloqué par FW1 et non par une panne physique ou IP.');}
 return {exam,results,score:results.reduce((n,x)=>n+(x.ok?x.points:0),0),max:20};
}
function associateWifi(s,apId,clientId){let a=device(s,apId),b=device(s,clientId);if(!isRadioAP(a)||!isRadioClient(b))return {ok:false,message:'Sélectionnez un point d’accès et un terminal Wi-Fi.'};if(s.links.length>=180)return {ok:false,message:'Limite de liaisons atteinte.'};if(!a.power||!b.power)return {ok:false,message:'Les équipements doivent être allumés.'};let p=Object.values(a.interfaces).find(p=>p.media==='wifi'&&!cable(s,a.id,p.name)),q=b.interfaces.eth0;if(!p||cable(s,b.id,q.name))return {ok:false,message:'Aucune radio libre ou client déjà associé.'};if(q.media!=='wifi'){const switched=selectMedium(s,b,'wifi');if(!switched.ok)return switched;}
let l={id:'L'+(++s.uid),a:a.id,ap:p.name,b:b.id,bp:q.name,kind:'wifi',length:3,kindSet:true};p.up=true;q.up=true;s.links.push(l);return {ok:true,link:l,status:physicalStatus(s,l)};}
/* Référentiel : rendre les commandes existantes exécutables et ajouter les syntaxes utiles. */
const academyLiveCommands=['router ospf','network <IP> <wildcard> area','show ip ospf neighbor','router bgp','neighbor <IP> remote-as','show ip bgp summary','show spanning-tree','spanning-tree vlan <id> priority','ipv6 unicast-routing','ipv6 address','ipv6 route','show ipv6 route','show ip protocols','show ip bgp','show ipv6 interface brief','show ipv6 neighbors'];
for(let c of COMMANDS)if(academyLiveCommands.some(x=>c.cmd.startsWith(x)))c.live=true;
const academyCommands=[
['routing','router eigrp <AS>','Globale','Active EIGRP dans le système autonome demandé.','router eigrp 100'],
['routing','network <IP> <wildcard>','Routeur EIGRP','Active EIGRP sur les interfaces IPv4 correspondantes et annonce leurs réseaux.','network 10.0.12.0 0.0.0.3'],
['routing','show ip eigrp neighbors','Privilégié #','Affiche les adjacences EIGRP opérationnelles calculées.','show ip eigrp neighbors'],
['routing','show ip protocols','Privilégié #','Vérifie les processus de routage et les annonces configurées.','show ip protocols'],
['advanced','network <réseau> mask <masque>','Routeur BGP','Annonce un préfixe IPv4 connecté exact dans BGP.','network 192.168.10.0 mask 255.255.255.0'],
['advanced','show ip bgp','Privilégié #','Affiche les routes BGP apprises avec prochain saut et AS_PATH.','show ip bgp'],
['switch','spanning-tree vlan <id> priority <priorité>','Globale','Influence l’élection du bridge racine du VLAN. Une priorité basse est préférée.','spanning-tree vlan 1 priority 4096'],
['switch','show spanning-tree vlan <id>','Privilégié #','Présente la racine du VLAN et l’état des liaisons redondantes.','show spanning-tree vlan 1'],
['routing','show ipv6 interface brief','Privilégié #','Vérifie les adresses IPv6 et l’état des interfaces.','show ipv6 interface brief'],
['routing','show ipv6 neighbors','Privilégié #','Affiche les voisins IPv6 joignables calculés dans le laboratoire.','show ipv6 neighbors'],
['routing','no ipv6 address','Interface','Supprime l’adresse IPv6 de l’interface sélectionnée.','no ipv6 address'],
['routing','no ipv6 unicast-routing','Globale','Désactive le transfert IPv6.','no ipv6 unicast-routing'],
['routing','no router ospf <processus>','Globale','Supprime le processus OSPF et ses annonces.','no router ospf 1'],
['routing','no router eigrp <AS>','Globale','Supprime le processus EIGRP.','no router eigrp 100'],
['advanced','no router bgp <AS>','Globale','Supprime le processus BGP.','no router bgp 65001']
];
for(let [module,cmd,mode,why,example] of academyCommands){let existing=COMMANDS.find(c=>c.cmd===cmd);if(existing){existing.live=true;continue;}COMMANDS.push({id:'academy-'+COMMANDS.length,module,level:MODULES.find(m=>m.id===module).level,cmd,mode,why,example,live:true,shortcut:cliShortcut(cmd)});}
