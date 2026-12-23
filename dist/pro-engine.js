/* NetLab Pro: pedagogical physical layer and deterministic packet traversal. */
const PORT_MEDIA={
 rj45:{label:'RJ45 cuivre',rates:[10,100,1000,2500,5000,10000]},
 sfp:{label:'SFP 1G',rates:[1000]},
 sfpplus:{label:'SFP+ 1/10G',rates:[1000,10000]},
 sfp28:{label:'SFP28 10/25G',rates:[10000,25000]},
 sfp56:{label:'SFP56 25/50G',rates:[25000,50000]},
 qsfp:{label:'QSFP+ 40G',rates:[40000]},
 qsfp28:{label:'QSFP28 40/100G',rates:[40000,100000]},
 qsfpdd:{label:'QSFP-DD 100/400G',rates:[100000,400000]},
 osfp:{label:'OSFP 400/800G',rates:[400000,800000]},
 serial:{label:'Serial WAN',rates:[2]},
 console:{label:'Console RJ45',rates:[]},
 usbconsole:{label:'Console USB',rates:[]},
 usb:{label:'USB hôte',rates:[]},
 rs232:{label:'RS-232',rates:[]}
};
const M=(id,name,type,category,description,groups,mdix=true,layer3=false)=>({id,name,type,category,description,groups,mdix,layer3});
function group(prefix,count,media,rates,start=1){return {prefix,count,media,rates,start}}
const MODELS=[
 M('pc','PC de laboratoire','pc','Terminaux','Carte réseau Ethernet, configuration IPv4 et console.',[group('eth',1,'rj45',[100,1000,2500],0),group('usb',1,'usb',[],0),group('rs232',1,'rs232',[],0)]),
 M('server','Serveur entreprise','pc','Terminaux','Serveur virtuel configurable : DHCP, DNS, web, fichiers, NTP et Syslog.',[group('eth',2,'rj45',[1000,10000],0),group('te0/',2,'sfpplus',[10000],1),group('usb',1,'usb',[],0)]),
 M('legacy-sw','Switch IOS 2960 (TP)','switch','Switches','Profil historique, ports FastEthernet et deux uplinks Gigabit.',[group('fa0/',24,'rj45',[10,100]),group('gi0/',2,'rj45',[10,100,1000]),group('con',1,'console',[],0)],false),
 M('legacy-r','Routeur IOS (TP)','router','Routeurs','Profil de cours : trois ports Gigabit et deux ports série.',[group('gi0/',3,'rj45',[10,100,1000],0),group('se0/',2,'serial',[2],0),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],false,true),
 M('3560','Catalyst 3560 (L3)','switch','Switches','Profil historique multicouche, routage IPv4 et VLAN.',[group('fa0/',24,'rj45',[10,100]),group('gi0/',2,'sfp',[1000]),group('con',1,'console',[],0)],false,true),
 M('9200','Catalyst 9200','switch','Switches','Profil accès entreprise, cuivre Gigabit et uplinks optiques.',[group('gi1/0/',24,'rj45',[10,100,1000]),group('te1/1/',4,'sfpplus',[1000,10000]),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('9300','Catalyst 9300 / 9300X','switch','Switches','Profil accès multigigabit, uplinks 25G, routage L3.',[group('gi1/0/',24,'rj45',[100,1000,2500,5000,10000]),group('twe1/1/',4,'sfp28',[10000,25000]),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('9500','Catalyst 9500 / 9500X','switch','Switches','Profil cœur/distribution, interfaces 25G et 100G.',[group('twe1/0/',16,'sfp28',[10000,25000]),group('hu1/0/',4,'qsfp28',[40000,100000]),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('9600','Catalyst 9600','switch','Switches','Profil cœur modulaire 25/50G et 100/400G.',[group('twe1/0/',8,'sfp28',[10000,25000]),group('fif1/1/',4,'sfp56',[25000,50000]),group('hu1/2/',4,'qsfp28',[40000,100000]),group('fourhu1/3/',4,'qsfpdd',[100000,400000]),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('industrial','Switch industriel (profil)','switch','Switches','Profil compact pour atelier, cuivre et fibre Gigabit.',[group('gi1/',8,'rj45',[100,1000]),group('gi2/',2,'sfp',[1000]),group('con',1,'console',[],0)],true,false),
 M('isr','ISR 4000 (TP)','router','Routeurs','Profil routeur WAN historique avec cuivre, SFP, série.',[group('gi0/0/',3,'rj45',[10,100,1000],0),group('gi0/1/',2,'sfp',[1000],0),group('se0/1/',2,'serial',[2],0),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('8200','Catalyst 8200','router','Routeurs','Profil edge de succursale, 1/10GbE.',[group('gi0/0/',2,'rj45',[100,1000],0),group('te0/0/',2,'sfpplus',[1000,10000],2),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('8300','Catalyst 8300','router','Routeurs','Profil edge entreprise, ports cuivre et optiques.',[group('gi0/0/',4,'rj45',[100,1000,2500],0),group('te0/0/',2,'sfpplus',[1000,10000],4),group('con',1,'console',[],0),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('8235','Cisco 8235-E-G2','router','Routeurs','Profil Secure Router, deux RJ45 multigigabit et deux SFP/SFP+.',[group('gi0/0/',2,'rj45',[1000,2500],0),group('te0/0/',2,'sfpplus',[1000,10000],2),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('8375','Cisco 8375-E-G2','router','Routeurs','Profil Secure Router, quatre RJ45 multigigabit et deux SFP/SFP+.',[group('gi0/0/',4,'rj45',[1000,2500],0),group('te0/0/',2,'sfpplus',[1000,10000],4),group('usbcon',1,'usbconsole',[],0)],true,true),
 M('dc800','Switch datacenter 800G (générique)','switch','Switches','Profil pédagogique générique à très haut débit, OSFP et QSFP-DD.',[group('eight0/',4,'osfp',[400000,800000]),group('fourhu0/',4,'qsfpdd',[100000,400000]),group('hu0/',4,'qsfp28',[100000]),group('usbcon',1,'usbconsole',[],0)],true,true)
];
const C=(id,name,family,a,b,rates,max,color,desc,kind='data')=>({id,name,family,a,b,rates,max,color,desc,kind});
const copper=['rj45'],optical=['sfp','sfpplus','sfp28','sfp56','qsfp','qsfp28','qsfpdd','osfp'],optLow=['sfp','sfpplus','sfp28','sfp56'],optHigh=['qsfp','qsfp28','qsfpdd','osfp'];
const CABLES=[
 C('cat5e','RJ45 Cat 5e droit','Cuivre',copper,copper,[10,100,1000],100,'#56cbea','Ethernet 10/100/1000BASE-T ; liaison cuivre classique, 100 m de canal.'),
 C('cat6','RJ45 Cat 6 droit','Cuivre',copper,copper,[10,100,1000,2500,5000,10000],100,'#33bfdc','Gigabit / multigigabit ; 10G limité à 55 m dans ce modèle pédagogique.'),
 C('cat6a','RJ45 Cat 6A droit','Cuivre',copper,copper,[10,100,1000,2500,5000,10000],100,'#24d3a5','10GBASE-T jusqu’à 100 m dans des conditions conformes.'),
 C('cat7','RJ45 Cat 7 / 7A (profil)','Cuivre',copper,copper,[10,100,1000,2500,5000,10000],100,'#23c78d','Modèle simplifié via connecteurs RJ45 compatibles ; vérifier le système de connectique réel.'),
 C('cat8','RJ45 Cat 8 (profil 25/40G)','Cuivre',copper,copper,[10,100,1000,2500,5000,10000,25000,40000],30,'#81e1c0','Canal court de datacenter ; le débit dépend des ports compatibles.'),
 C('cross','RJ45 croisé','Cuivre',copper,copper,[10,100,1000],100,'#facc65','Câble croisé pour équipements anciens ; Auto-MDI/MDIX rend souvent cette distinction inutile.'),
 C('om2','Fibre MM OM2 LC-LC','Fibre',optLow,optLow,[1000,10000],82,'#fbad55','Profil conservateur pour liaison multimode courte avec modules compatibles.'),
 C('om3','Fibre MM OM3 LC-LC','Fibre',optLow,optLow,[1000,10000,25000],300,'#f9b65e','Fibre multimode avec optiques SR compatibles ; portée simplifiée.'),
 C('om4','Fibre MM OM4 LC-LC','Fibre',optLow,optLow,[1000,10000,25000,50000],400,'#af9aff','Optiques SR multimodes ; portée indicative, dépend du débit et du module.'),
 C('om5','Fibre MM OM5 LC-LC','Fibre',optLow,optLow,[1000,10000,25000,50000],400,'#b8ee68','Fibre multimode large bande ; modules appariés supposés.'),
 C('os2','Fibre SM OS2 LC-LC LR','Fibre',optical,optical,[1000,10000,25000,50000,100000,400000],10000,'#ffd75c','Fibre monomode avec transceivers compatibles supposés ; portée LR de profil.'),
 C('os2-er','Fibre SM OS2 ER','Fibre',optical,optical,[1000,10000,25000,100000,400000],40000,'#ffbf4b','Profil monomode longue portée ; budget optique non simulé.'),
 C('mpo-mm','Fibre MM MPO/MTP SR','Fibre',optHigh,optHigh,[40000,100000,400000,800000],100,'#f39bc4','Fibre parallèle avec connecteurs MPO/MTP ; modules SR appariés.'),
 C('mpo-sm','Fibre SM MPO/MTP DR','Fibre',optHigh,optHigh,[100000,400000,800000],500,'#f8d568','Liaison parallèle monomode, profil DR court.'),
 C('dac','DAC cuivre passif','Direct attach',optical,optical,[10000,25000,50000,40000,100000,400000,800000],5,'#60a5fa','Twinax avec connecteurs intégrés de même famille ; rack / très courte distance.'),
 C('acc','ACC/AEC cuivre actif','Direct attach',optical,optical,[25000,50000,100000,400000,800000],7,'#529afc','Câble cuivre actif pour haut débit et courte distance ; profil simplifié.'),
 C('aoc','AOC optique actif','Direct attach',optical,optical,[10000,25000,40000,50000,100000,400000,800000],100,'#b899f9','Câble optique actif à connecteurs intégrés compatibles.'),
 C('serial','Série DCE / DTE','WAN', ['serial'],['serial'],[2],15,'#f59e0b','Liaison série de TP ; port source DCE, clock rate requis sur ce côté.'),
 C('rollover','Console rollover RJ45 / DB9','Gestion',['rs232'],['console'],[],15,'#b8a0ff','Accès console via RS-232 et port console. Ne transporte pas IP.','management'),
 C('usb-console','Console USB','Gestion',['usb'],['usbconsole'],[],5,'#c4b5fd','Console USB hôte vers USB console ; ne transporte pas IP.','management')
];
const mdl=id=>MODELS.find(x=>x.id===id)||MODELS[0];
const cableProfile=id=>CABLES.find(x=>x.id===id)||CABLES[0];
function inferModel(d){return d.type==='pc'?'pc':d.type==='router'?'legacy-r':'legacy-sw'}
function portMedia(p){return p.media||'rj45'}
function portRates(p){return p.rates|| (p.name.startsWith('fa')?[10,100]:[10,100,1000])}
function modelDevice(model,id,name,x,y){let m=mdl(model),d=createDevice(m.type,id,name,x,y);d.model=m.id;d.power=true;d.routing=m.type==='router';d.interfaces={};for(let g of m.groups)for(let i=g.start;i<g.start+g.count;i++){let n=g.prefix+i;let q=port(n,m.type);q.media=g.media;q.rates=g.rates;q.management=['console','usbconsole','usb','rs232'].includes(g.media);if(q.management){q.mode='management';q.up=true;}if(g.media==='serial'){q.clock=0;q.mode='routed'}if(m.type==='pc')q.mode='routed';d.interfaces[n]=q}return d}
function migrateLab(s){if(!s||!Array.isArray(s.devices))return;for(let d of s.devices){d.model=d.model||inferModel(d);d.power=d.power!==false;let m=mdl(d.model);for(let g of m.groups)for(let i=g.start;i<g.start+g.count;i++){let n=g.prefix+i;if(!d.interfaces[n]){let q=port(n,d.type);q.management=['console','usbconsole','usb','rs232'].includes(g.media);if(q.management){q.mode='management';q.up=true}d.interfaces[n]=q;}let q=d.interfaces[n];q.media=g.media;q.rates=g.rates;if(g.media==='serial')q.clock??=0;}for(let p of Object.values(d.interfaces))if(!p.media&&!p.name.startsWith('vlan')){p.media='rj45';p.rates=portRates(p)}}for(let l of s.links){if(!l.id)l.id='L'+(++s.uid);if(!l.kind)l.kind='cat5e';if(l.length===undefined)l.length=3;if(!l.kindSet){if(l.kind==='cat5e'){let aa=device(s,l.a),bb=device(s,l.b);if(aa?.type===bb?.type&&!mdl(aa.model).mdix&&!mdl(bb.model).mdix)l.kind='cross'}l.kindSet=true}}s.proVersion=2}
function physicalStatus(s,l){let a=device(s,l.a),b=device(s,l.b),ap=getPort(a,l.ap),bp=getPort(b,l.bp),c=cableProfile(l.kind),len=Number(l.length??3);let fail=(code,why,at,pt,fix)=>({data:false,connected:false,code,why,at,pt,fix,speed:0,kind:c.kind});
 if(!a||!b||!ap||!bp)return fail('port','Port ou équipement supprimé',a?.id||l.a,l.ap,'Reconnectez la liaison à un port existant.');
 if(a.power===false||b.power===false){let d=a.power===false?a:b;return fail('power',d.name+' est hors tension.',d.id,d.id===a.id?l.ap:l.bp,'Allumez cet équipement.')}
 let am=portMedia(ap),bm=portMedia(bp);if(!(c.a.includes(am)&&c.b.includes(bm)||c.b.includes(am)&&c.a.includes(bm)))return fail('media',c.name+' incompatible avec '+PORT_MEDIA[am]?.label+' et '+PORT_MEDIA[bm]?.label,a.id,l.ap,'Choisissez des ports et un câble de même technologie.');
 if(!Number.isFinite(len)||len<=0||len>c.max)return fail('length','Longueur '+len+' m hors profil du câble (max. '+c.max+' m).',a.id,l.ap,'Réduisez la longueur ou choisissez une liaison adaptée.');
 if(!ap.up||!bp.up){let d=!ap.up?a:b,pt=!ap.up?l.ap:l.bp;return fail('shutdown',d.name+' '+pt+' est administrativement désactivé.',d.id,pt,d.type==='pc'?'Activez le port dans l’inspecteur.':'interface '+pt+' → no shutdown')}
 if(c.kind==='management')return {data:false,connected:true,code:'console',why:'Connexion de gestion locale : aucun transport IP.',at:a.id,pt:l.ap,fix:'Pour le ping, reliez les interfaces Ethernet ou série.',speed:0,kind:'management'};
 if(['dac','acc','aoc'].includes(c.id)&&am!==bm)return fail('form','Les connecteurs intégrés nécessitent des formats identiques.',a.id,l.ap,'Utilisez deux ports du même format ou des modules fibre compatibles.');
 if(c.id==='serial'&&!ap.clock)return fail('clock','Horloge absente sur le côté DCE : '+a.name+' '+l.ap,a.id,l.ap,'interface '+l.ap+' → clock rate 64000');
 if(am==='rj45'&&bm==='rj45'&&!mdl(a.model||inferModel(a)).mdix&&!mdl(b.model||inferModel(b)).mdix){const like=(a.type==='switch')===(b.type==='switch');if(like&&c.id!=='cross'||!like&&c.id==='cross')return fail('mdi','Le type droit/croisé ne correspond pas à ces interfaces anciennes.',a.id,l.ap,'Essayez un câble '+(like?'croisé':'droit')+'.')}
 let ar=portRates(ap),br=portRates(bp),rates=c.rates.filter(r=>ar.includes(r)&&br.includes(r));if(c.id==='cat6'&&len>55)rates=rates.filter(r=>r<10000);if(ap.speed!=='auto')rates=rates.filter(r=>r===Number(ap.speed));if(bp.speed!=='auto')rates=rates.filter(r=>r===Number(bp.speed));if(!rates.length)return fail('rate','Aucun débit commun pris en charge.',a.id,l.ap,'Vérifiez le débit des ports, du câble et la négociation.');
 return {data:true,connected:true,code:'up',why:'Liaison opérationnelle',at:a.id,pt:l.ap,fix:'',speed:Math.max(...rates),kind:'data'};
}
function reason(layer,code,at,pt,message,fix,steps=[]){return {layer,code,at,pt,message,fix,steps}}
const step=(l,id,phase='request')=>{let [to,tp]=opposite(l,id);return {link:l.id,from:id,fromPort:l.a===id?l.ap:l.bp,to,toPort:tp,phase}}
function topoDistances(s,target){let q=[target.id],dist={[target.id]:0};while(q.length){let id=q.shift();for(let l of s.links){if(l.a!==id&&l.b!==id)continue;let [n]=opposite(l,id);if(dist[n]===undefined){dist[n]=dist[id]+1;q.push(n)}}}return dist}
function walkL2(s,from,fp,to,tp){
 if(from.id===to.id)return fp===tp?{ok:true,steps:[]}:{ok:false,diagnostic:reason('L2','same',from.id,fp,'Interface cible non joignable localement.','Vérifiez les adresses et interfaces.')};
 let stpCache=new Map(),q=[],seen=new Set(),fails=[],dist=topoDistances(s,to),begin=getPort(from,fp);
 function mark(layer,code,did,p,msg,fix,steps){fails.push({...reason(layer,code,did,p,msg,fix,steps),dist:dist[did]??999})}
 if(!begin||!begin.up||from.power===false)return {ok:false,diagnostic:reason('L1','shutdown',from.id,fp,'Interface source inactive.','Allumez l’équipement et activez le port.')};
 if(fp.startsWith('vlan')){if(!from.vlans[begin.vlan])return {ok:false,diagnostic:reason('L2','missing-vlan',from.id,fp,'VLAN '+begin.vlan+' absent sur '+from.name+'.','Créez le VLAN associé à la SVI.')};for(let p of Object.values(from.interfaces)){if(!p.up||p.management||p.mode==='routed')continue;if(p.mode==='access'&&p.vlan===begin.vlan)q.push([from.id,p.name,null,[]]);if(p.mode==='trunk'&&vlanAllowed(p,begin.vlan))q.push([from.id,p.name,begin.vlan===p.native?null:begin.vlan,[]]);}}
 else q.push([from.id,fp,null,[]]);
 while(q.length){let [id,p,tag,hops]=q.shift(),key=id+'|'+p+'|'+tag;if(seen.has(key))continue;seen.add(key);let l=cable(s,id,p);if(!l){if(!hops.length)mark('L1','cable',id,p,'Aucun câble sur '+device(s,id).name+' '+p+'.','Reliez ce port à un port compatible.',hops);continue}
 let [dest,dp]=opposite(l,id),dd=device(s,dest),inp=getPort(dd,dp),st=physicalStatus(s,l);if(!st.data){mark(st.kind==='management'?'L2':'L1',st.code,st.at||id,st.pt||p,st.why,st.fix,hops);continue}
 if(typeof stpPermits==='function'&&!stpPermits(s,l,id,p,tag,stpCache)){mark('L2','stp-block',id,p,'Port bloqué par STP pour prévenir une boucle.','Consultez show spanning-tree.',hops);continue}let path=[...hops,step(l,id)];if(dest===to.id&&dp===tp){if(tag===null)return {ok:true,steps:path};mark('L2','tag',dest,dp,'La destination reçoit une trame taguée inattendue.','Vérifiez le mode access et le VLAN natif.',path);continue}
 if((dd.type!=='switch'&&dd.model!=='dsl-router')||inp.mode==='routed'){mark('L3','wrong-hop',dest,dp,dd.name+' termine la liaison de couche 2 avant la destination.','Vérifiez la passerelle et le prochain saut.',path);continue}
 let v=inp.mode==='trunk'?(tag===null?inp.native:tag):(tag===null?inp.vlan:null);
 if(v===null){mark('L2','access-tag',dest,dp,'Trame 802.1Q taguée reçue sur un port access.','Configurez les deux extrémités du trunk de manière cohérente.',path);continue}
 if(!dd.vlans[v]){mark('L2','missing-vlan',dest,dp,'VLAN '+v+' absent sur '+dd.name+'.','Créez le VLAN '+v+' sur '+dd.name+'.',path);continue}
 if(inp.mode==='trunk'&&!vlanAllowed(inp,v)){mark('L2','trunk-allow',dest,dp,'Le trunk '+dp+' n’autorise pas le VLAN '+v+'.','Autorisez ce VLAN sur le trunk.',path);continue}
 if(dest===to.id&&tp==='vlan'+v&&getPort(dd,tp)?.up)return {ok:true,steps:path};
 for(let out of Object.values(dd.interfaces)){if(out.name===dp||out.name.startsWith('vlan')||out.mode==='routed'||out.management)continue;let next=cable(s,dest,out.name);if(!next)continue;let [neigh,np]=opposite(next,dest);if(!out.up){mark('L1','shutdown',dest,out.name,dd.name+' '+out.name+' est administrativement désactivé.','interface '+out.name+' → no shutdown',path);continue}
 if(out.mode==='access'){if(out.vlan===v)q.push([dest,out.name,null,path]);else if((dist[neigh]??999)<=(dist[dest]??999))mark('L2','vlan-mismatch',dest,out.name,'VLAN '+v+' reçu, mais le port '+out.name+' appartient au VLAN '+out.vlan+'.','Affectez les deux ports aux VLAN voulus ou configurez le routage inter-VLAN.',path);}
 if(out.mode==='trunk'){if(vlanAllowed(out,v))q.push([dest,out.name,v===out.native?null:v,path]);else mark('L2','trunk-allow',dest,out.name,'VLAN '+v+' non autorisé sur le trunk '+out.name+'.','Vérifiez switchport trunk allowed vlan.',path)}
 }
 }
 const diagnostic=fails.sort((a,b)=>a.dist-b.dist||b.steps.length-a.steps.length)[0]||reason('L2','unreachable',from.id,fp,'Aucun chemin de couche 2 compatible.','Contrôlez les câbles, les ports access, les trunks et les VLAN.');
 return {ok:false,diagnostic,steps:diagnostic.steps}
}
function configuredIP(s,ip){return s.devices.flatMap(d=>Object.values(d.interfaces).filter(p=>p.ip===ip).map(p=>({d,p})))}
function ipsFor(d){return Object.values(d.interfaces).filter(p=>!p.management&&p.ip&&valIP(p.ip)&&maskPrefix(p.mask)>=0)}
function resolveHop(s,cur,ips,ip){let choices=configuredIP(s,ip);if(!choices.length&&cur.model==='dsl-router'&&ip===WAN_GATEWAY){
 const line=cable(s,cur.id,'dsl0');
 return {ok:false,diagnostic:line?reason('L3','provider-ip',cur.id,'dsl0','La ligne de '+cur.name+' cherche la passerelle '+ip+' qui manque côté FAI.','Dans les propriétés du Cloud, comparez son IPv4 avec le prochain saut de la route par défaut du modem.'):reason('L1','cable',cur.id,'dsl0',cur.name+' ne possède aucune ligne ADSL.','Reliez DSL0 au Cloud Internet avec Auto câble puis choisissez ADSL RJ11.')};
}
if(!choices.length)return {ok:false,diagnostic:reason('L3','next-ip',cur.id,ips[0]?.name,'Adresse du prochain saut '+ip+' absente du réseau virtuel.','Vérifiez l’adresse de passerelle ou de prochain saut.')};
 if(choices.length>1)return {ok:false,diagnostic:reason('L3','duplicate',choices[0].d.id,choices[0].p.name,'Adresse IPv4 dupliquée : '+ip+'.','Attribuez une adresse unique à chaque interface.')};
 let dest=choices[0],eligible=ips.filter(p=>sameSubnet(p.ip,ip,p.mask));if(!eligible.length)return {ok:false,diagnostic:reason('L3','next-subnet',cur.id,ips[0]?.name,'Le prochain saut '+ip+' n’est dans aucun sous-réseau connecté.','Corrigez l’adresse, le masque ou le prochain saut.')};
 let last;for(let p of eligible){let w=walkL2(s,cur,p.name,dest.d,dest.p.name);if(w.ok&&dest.p.up&&dest.d.power!==false)return {ok:true,steps:w.steps,dest,source:p};last=w.diagnostic||reason('L1','down',dest.d.id,dest.p.name,'Interface destinataire inactive.','Activez le port. ',w.steps||[])}return {ok:false,diagnostic:last}
}
function routeWalk(s,from,targetIP,forcedSource=null){
 let academyTable=typeof learnedRoutes==='function'?learnedRoutes(s):null;let all=configuredIP(s,targetIP),cur=from,steps=[],visited=new Set(),sourceIP=null,logical=[from.id];
 const fail=(d)=>({ok:false,steps:[...steps,...(d.steps||[])],diagnostic:d,sourceIP,logical});
 if(!valIP(targetIP))return fail(reason('L3','invalid-ip',from.id,null,'Adresse IPv4 cible invalide.','Saisissez une adresse IPv4 valide.'));
 if(all.length===0)return fail(reason('L3','unknown-ip',from.id,null,'Aucune interface virtuelle ne possède '+targetIP+'.','Configurez une adresse IPv4 sur l’équipement cible.'));
 if(all.length>1)return fail(reason('L3','duplicate',all[0].d.id,all[0].p.name,'Adresse IPv4 dupliquée : '+targetIP+'.','Attribuez des adresses uniques.'));
 let target=all[0];
 for(let ttl=16;ttl>0;ttl--){
 if(cur.power===false)return fail(reason('L1','power',cur.id,null,cur.name+' est hors tension.','Allumez cet équipement.'));
 if(visited.has(cur.id))return fail(reason('L3','loop',cur.id,null,'Boucle de routage détectée sur '+cur.name+'.','Corrigez les routes et prochains sauts.'));visited.add(cur.id);
 if(cur.id!==from.id&&cur.id!==target.d.id&&typeof fwDenied==='function'&&fwDenied(cur))return fail(reason('L3','firewall-policy',cur.id,null,cur.name+' refuse le transfert IP.','Vérifiez la politique du pare-feu virtuel.'));if(cur.id===target.d.id){if(!target.p.up)return fail(reason('L1','shutdown',cur.id,target.p.name,'Interface cible administrativement désactivée.','Activez cette interface.'));return {ok:true,steps,logical,sourceIP:sourceIP||targetIP}}
 let ips=ipsFor(cur);if(cur.id===from.id&&forcedSource)ips=ips.filter(p=>p.ip===forcedSource);
 if(!ips.length)return fail(reason('L3','no-ip',cur.id,null,cur.name+' ne possède pas d’adresse IPv4 valide.','Attribuez une adresse IPv4 et un masque.'));
 let direct=ips.filter(p=>sameSubnet(p.ip,targetIP,p.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask)),hop=null;
 let routes=cur.routing?(academyTable?academyRoutes(s,cur,academyTable):cur.routes).filter(r=>sameSubnet(targetIP,r.net,r.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask)):[];
 let activeDirect=direct.filter(p=>p.up&&statusPort(s,cur,p.name)==='up');
 let best=activeDirect[0],stat=routes[0];
 if(best&&(!stat||maskPrefix(best.mask)>=maskPrefix(stat.mask))){hop=resolveHop(s,cur,activeDirect.filter(p=>p.mask===best.mask),targetIP);if(!hop.ok)return fail(hop.diagnostic)}
 else if(stat){hop=resolveHop(s,cur,ips,stat.next);if(!hop.ok)return fail(hop.diagnostic)}
 else if(direct.length){hop=resolveHop(s,cur,direct,targetIP);if(!hop.ok)return fail(hop.diagnostic)}
 else if(cur.type==='pc'||(cur.type==='switch'&&!cur.routing)){
 if(cur.id!==from.id)return fail(reason('L3','not-router',cur.id,null,cur.name+' ne transfère pas les paquets entre réseaux.','Utilisez un routeur ou activez le routage sur un switch L3 compatible.'));
 if(!valIP(cur.gateway))return fail(reason('L3','no-gateway',cur.id,null,'Destination hors sous-réseau et passerelle absente sur '+cur.name+'.','Configurez la passerelle IPv4 du terminal.'));
 hop=resolveHop(s,cur,ips,cur.gateway);if(!hop.ok)return fail(hop.diagnostic);
 }else if(cur.routing){let routes=(academyTable?academyRoutes(s,cur,academyTable):cur.routes).filter(r=>sameSubnet(targetIP,r.net,r.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask));if(!routes.length)return fail(reason('L3','no-route',cur.id,null,'Aucune route vers '+targetIP+' dans la table de '+cur.name+'.','Ajoutez une route statique valide ou une route par défaut. Vérifiez show ip route.'));
 hop=resolveHop(s,cur,ips,routes[0].next);if(!hop.ok)return fail(hop.diagnostic);
 }else return fail(reason('L3','not-router',cur.id,null,'Routage IPv4 désactivé.','Activez le routage IPv4 sur un équipement compatible.'));
 if(!sourceIP)sourceIP=hop.source.ip;steps.push(...hop.steps);cur=hop.dest.d;logical.push(cur.id);if(cur.id!==target.d.id&&!cur.routing)return fail(reason('L3','bad-gateway',cur.id,hop.dest.p.name,'Le prochain saut '+cur.name+' ne fait pas de routage.','Configurez une passerelle qui possède une fonction L3.'));
 }
 return fail(reason('L3','ttl',cur.id,null,'TTL simulé épuisé.','Vérifiez les boucles de routage.'));
}
function tracePing(s,from,targetIP){if(!from)return {ok:false,path:[],steps:[],diagnostic:reason('L3','source',null,null,'Source non sélectionnée.','Choisissez un équipement source.'),message:'Source absente.'};let fw=routeWalk(s,from,targetIP);let steps=(fw.steps||[]).map(x=>({...x,phase:'request'})),logical=fw.logical||[from.id];if(!fw.ok)return {ok:false,steps,path:logical.map(id=>device(s,id)?.name||id),source:from.id,target:targetIP,sourceIP:fw.sourceIP,diagnostic:fw.diagnostic,message:'.....\nSuccess rate is 0 percent (0/5)\n'+fw.diagnostic.message};
 let t=configuredIP(s,targetIP)[0],rv=routeWalk(s,t.d,fw.sourceIP);steps.push(...(rv.steps||[]).map(x=>({...x,phase:'reply'})));let ok=rv.ok,diag=ok?null:{...rv.diagnostic,message:'Écho reçu, mais réponse impossible : '+rv.diagnostic.message,phase:'reply'};return {ok,steps,source:from.id,target:targetIP,sourceIP:fw.sourceIP,path:logical.map(id=>device(s,id)?.name||id),diagnostic:diag,message:ok?'!!!!!\nSuccess rate is 100 percent (5/5)':'.....\nSuccess rate is 0 percent (0/5)\n'+diag.message}}
l2=function(s,from,fp,to,tp){return walkL2(s,from,fp,to,tp).ok};
ping=function(s,d,ip){return tracePing(s,d,ip)};
const oldExec=execCmd;
execCmd=function(s,d,raw){let v=raw.trim().toLowerCase(),a=v.split(/\s+/);if(d.mode==='int'&&a[0]==='clock'&&a[1]==='rate'){let p=d.interfaces[d.current],r=Number(a[2]);if(p?.media!=='serial'||!Number.isFinite(r)||r<=0)return {text:'% clock rate est réservé à une interface série DCE.',error:true};p.clock=r;return {text:'',error:false}}
 if(d.power===false)return {text:'% Équipement hors tension.',error:true};
 if(d.type==='switch'&&d.mode==='global'&&v==='ip routing'&&!mdl(d.model||inferModel(d)).layer3)return {text:'% Ce profil est un switch couche 2. Choisissez un modèle L3.',error:true};
 return oldExec(s,d,raw)
};
const proRunBase=running;
running=function(d){let clean={...d,interfaces:Object.fromEntries(Object.entries(d.interfaces).filter(([n,p])=>!p.management))};let txt=proRunBase(clean);for(let p of Object.values(clean.interfaces))if(p.media==='serial'&&p.clock){let start='interface '+pretty(p.name)+'\n';txt=txt.replace(start,start+' clock rate '+p.clock+'\n')}return txt};
const proExecBase=execCmd;
execCmd=function(s,d,raw){let v=raw.trim().toLowerCase(),p=d.interfaces[d.current];if(d.mode==='int'&&p?.management&&/^(ip address|switchport|no switchport|speed|duplex)/.test(v))return {text:'% Port de gestion/console : pas de configuration Ethernet ou IP.',error:true};
if(d.mode==='int'&&v==='no switchport'&&d.type==='switch'&&!mdl(d.model||inferModel(d)).layer3)return {text:'% Ce modèle est un switch couche 2.',error:true};
if(d.mode==='int'&&p&&v.startsWith('speed ')){let value=v.split(/\s+/)[1];if(value==='auto'||portRates(p).includes(Number(value))){p.speed=value;return {text:'',error:false}}return {text:'% Débit non pris en charge sur ce port.',error:true}}return proExecBase(s,d,raw)};
const baseInitial=initial;
initial=function(scenario='vlan'){if(scenario!=='diagnostic')return baseInitial(scenario);let s=baseInitial('vlan');s.scenario='diagnostic';migrateLab(s);let sw=device(s,'s1');sw.vlans[10]='ETUDIANTS';sw.vlans[20]='ADMIN';sw.interfaces['fa0/1'].vlan=10;sw.interfaces['fa0/2'].vlan=20;sw.interfaces['fa0/2'].up=false;s.links[0].kind='cat6a';s.links[0].length=145;return s}
