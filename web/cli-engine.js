/* Analyseur d'abréviations IOS pour le sous-ensemble simulé. Aucun accès à des équipements réels. */
const CLI_MODES={user:'EXEC utilisateur >',priv:'EXEC privilégié #',global:'Configuration globale',int:'Configuration interface',range:'Configuration plage',vlan:'Configuration VLAN',dhcp:'Configuration DHCP',pc:'Console PC'};
const CLI_PATTERNS=[];
function cliPattern(modes,syntax,types='all'){CLI_PATTERNS.push({modes:modes.split(' '),words:syntax.split(' '),types});}
const allConf='global int range vlan dhcp router-config';
const interfaces='int range';
cliPattern('user priv','enable');cliPattern('priv','disable');
cliPattern('priv','configure terminal');
cliPattern('user priv '+allConf,'exit');cliPattern(allConf,'end');
cliPattern('user priv','show version');cliPattern('user priv','show clock');cliPattern('user priv','show history');
for(let cmd of ['show running-config','show startup-config','show ip interface brief','show interfaces status','show interfaces trunk','show interfaces switchport','show mac address-table','show vlan brief','show vlan','show ip route','show ip arp','show arp','show cdp neighbors','show lldp neighbors','show logging','show ip dhcp binding','show ip dhcp pool','show inventory'])cliPattern('priv',cmd);
cliPattern('priv','show interfaces @');cliPattern('priv','show interfaces @ switchport');cliPattern('priv','show ip interface @');
cliPattern('user priv','ping @');cliPattern('user priv','traceroute @');cliPattern('priv','copy running-config startup-config');cliPattern('priv','write memory');cliPattern('priv','terminal length 0');
for(let cmd of ['hostname @','interface @','interface vlan @','interface range +','ip default-gateway @','ip routing','no ip routing','ip route @ @ @','no ip route @ @ @','ip dhcp excluded-address @','ip dhcp excluded-address @ @','no ip dhcp excluded-address @','no ip dhcp excluded-address @ @','ip dhcp pool @','no ip dhcp pool @','vlan @','no vlan @'])cliPattern(allConf,cmd);
for(let cmd of ['description +','no description','ip address @ @','no ip address','shutdown','no shutdown','speed @','duplex @','clock rate @','switchport','no switchport','switchport mode access','switchport mode trunk','switchport access vlan @','switchport trunk allowed vlan @','switchport trunk native vlan @'])cliPattern(interfaces,cmd);
cliPattern('vlan','name +');for(let cmd of ['network @ @','default-router @','dns-server @','lease @'])cliPattern('dhcp',cmd);
const exactTokens=new Set(['0']);
function cliMatch(words,input){let out=[],score=0,i=0;for(let w of words){if(w==='+'){if(i>=input.length)return null;out.push(input.slice(i).join(' '));i=input.length;continue}let v=input[i++];if(v===undefined)return null;if(w==='@'){out.push(v);continue}let lower=v.toLowerCase();if(exactTokens.has(w)?lower!==w:!w.startsWith(lower))return null;out.push(w);score+=lower===w?3:1;}return i===input.length?{value:out.join(' '),score}:null;}
function cliExpand(raw,mode){let c=raw.trim();if(!c||mode==='pc'||c==='?'||c==='help')return {value:c};let input=c.split(/\s+/);if(mode==='priv'&&/^wr$/i.test(c))return {value:'write memory'};if(allConf.split(' ').includes(mode)&&input[0].toLowerCase()==='do'&&input.length>1){let r=cliExpand(input.slice(1).join(' '),'priv');return r.error?r:{value:'do '+r.value};}
let matches=CLI_PATTERNS.filter(p=>p.modes.includes(mode)).map(p=>cliMatch(p.words,input)).filter(Boolean);if(!matches.length)return {value:c};let max=Math.max(...matches.map(m=>m.score)),choices=[...new Set(matches.filter(m=>m.score===max).map(m=>m.value))];if(choices.length>1)return {error:'Commande ambiguë : '+choices.join(' / ')+'. Précisez la syntaxe.'};return {value:choices[0]};}
function cliRange(d,text){let ports=[];for(let segment of text.split(',')){let m=segment.trim().match(/^(.+?)(?:\s*-\s*(\d+))?$/);if(!m)return null;let first=normalizePort(m[1]);let pm=first.match(/^(.*?)(\d+)$/);if(!pm||!d.interfaces[first]||d.interfaces[first].management||first.startsWith('vlan'))return null;let start=+pm[2],end=m[2]===undefined?start:+m[2];if(end<start||end-start>128)return null;for(let i=start;i<=end;i++){let id=pm[1]+i;if(!d.interfaces[id]||d.interfaces[id].management)return null;if(!ports.includes(id))ports.push(id)}}return ports.length&&ports.length<=128?ports:null;}
const cliBase=execCmd;
execCmd=function(s,d,raw){let c=raw.trim();if(!d.power&&d.power!==undefined)return cliBase(s,d,raw);if(d.type==='pc'){if(/^en(?:able)?$/i.test(c))return {text:'% enable (en) est une commande IOS. Sélectionnez un switch ou un routeur pour accéder au mode privilégié.',error:true};return cliBase(s,d,raw)}
let e=cliExpand(c,d.mode);if(e.error)return {text:'% '+e.error,error:true};let v=e.value,w=v.toLowerCase();if(w==='wr')v='write memory';if(w==='write memory'&&d.mode==='priv')v='write memory';
if(w==='?'||w==='help'){let group=CLI_PATTERNS.filter(p=>p.modes.includes(d.mode)).map(p=>p.words.map(t=>t==='@'?'<valeur>':t==='+'?'<arguments>':t).join(' '));return {text:'Mode : '+(CLI_MODES[d.mode]||d.mode)+'\n'+[...new Set(group)].join('\n')+'\nUtilisez le sélecteur pour les détails.',error:false}}
if(w==='show inventory'&&d.mode==='priv')return {text:'Inventaire virtuel — '+d.name+'\n'+mdl(d.model).name+'\n'+Object.values(d.interfaces).map(p=>pretty(p.name)+' · '+(PORT_MEDIA[p.media]?.label||p.media||'Logique')).join('\n')+'\nProfil pédagogique, pas un inventaire Cisco exact.',error:false};
if(w.startsWith('do show ')&&allConf.split(' ').includes(d.mode)){let old=d.mode;d.mode='priv';try{return execCmd(s,d,v.slice(3))}finally{d.mode=old}}
if(w.startsWith('interface range ')&&allConf.split(' ').includes(d.mode)){let p=cliRange(d,v.slice(16));if(!p)return {text:'% Plage invalide ou port inexistant. Exemple : interface range fa0/1 - 4',error:true};d.mode='range';d.current='';d.rangePorts=p;return {text:p.length+' interface(s) sélectionnée(s) : '+p.join(', '),error:false}}
if(d.mode==='range'){if(w==='exit'||w==='end'){d.mode=w==='end'?'priv':'global';d.current='';delete d.rangePorts;return {text:'',error:false}}if(!/^(hostname |interface |vlan |ip (?:routing|route|default-gateway|dhcp)\b|no (?:ip route|ip routing|vlan|ip dhcp)\b)/i.test(w)){let ids=d.rangePorts||[];if(!ids.length)return {text:'% Plage vide : sélectionnez les interfaces.',error:true};let trial=JSON.parse(JSON.stringify(d));trial.mode='int';for(let id of ids){trial.current=id;let r=cliBase(s,trial,v);if(r.error)return {text:'% '+id+' : '+r.text.replace(/^% /,'')+' — aucune modification appliquée à la plage.',error:true}}d.interfaces=trial.interfaces;d.vlans=trial.vlans;d.events=trial.events;return {text:'Configuration appliquée à '+ids.length+' interfaces.',error:false}}}
if(d.mode!=='global'&&allConf.split(' ').includes(d.mode)&&/^(interface |vlan |hostname |ip routing$|no ip routing$|ip route |ip default-gateway |ip dhcp |no ip route |no vlan |no ip dhcp )/i.test(w)){let prev=d.mode,cur=d.current;d.mode='global';d.current='';let r=cliBase(s,d,v);if(r.error){d.mode=prev;d.current=cur}else delete d.rangePorts;return r;}
return cliBase(s,d,v)};
/* Raccourcis lisibles, volontairement conservateurs. La disponibilité exacte dépend du mode et de l'image IOS. */
const CLI_ABBR={'enable':'en','disable':'dis','configure':'conf','terminal':'term','hostname':'host','interface':'int','interfaces':'int','description':'desc','shutdown':'shut','running-config':'run','startup-config':'start','show':'sh','version':'ver','clock':'cl','router':'router','switchport':'sw','spanning-tree':'spanning-tree','allowed':'allow','native':'nat','access':'acc','trunk':'tr','brief':'br','memory':'mem','logging':'log','neighbor':'nei','neighbors':'nei','statistics':'stat','translations':'trans','excluded-address':'excluded-address','binding':'bind','default-gateway':'default-gateway','default-router':'default-router','address':'add','route':'route','history':'hist','status':'stat','inventory':'inv','length':'len','summary':'summ','processes':'proc','policy-map':'policy-map','startup-config':'start'};
const CLI_SHORT_EXACT={'configure terminal':'conf t','copy running-config startup-config':'copy run start','write memory':'wr','terminal length 0':'term len 0','show ip interface brief':'sh ip int br','show interfaces switchport':'sh int switchport','show vlan brief':'sh vlan br','show interfaces trunk':'sh int trunk','show interfaces status':'sh int status','show running-config':'sh run','show startup-config':'sh start','show ip dhcp binding':'sh ip dhcp bind','show ip dhcp pool':'sh ip dhcp pool','no shutdown':'no shut','ip address <IP> <masque>':'ip add <IP> <masque>'};
function cliShortcut(cmd){if(CLI_SHORT_EXACT[cmd])return CLI_SHORT_EXACT[cmd];return cmd.split(/(<[^>]+>|\s+)/).map(x=>CLI_ABBR[x]||x).join('');}
if(typeof COMMANDS!=='undefined'){
 for(let c of COMMANDS){c.shortcut=cliShortcut(c.cmd);if(c.cmd==='interface range <plage>'||c.cmd==='show inventory')c.live=true;}
 const add=(module,cmd,mode,why,example)=>{if(!COMMANDS.some(c=>c.cmd===cmd)){let m=MODULES.find(x=>x.id===module);COMMANDS.push({id:module+'-v4-'+COMMANDS.length,module,level:m.level,cmd,mode,why,example,live:true,shortcut:cliShortcut(cmd)})}};
 add('base','no description','Interface','Retirer la description de l’interface.','no description');
 add('base','no ip address','Interface L3','Supprimer l’adresse IPv4 d’une interface.','no ip address');
 add('switch','no vlan <id>','Globale','Supprimer un VLAN de la base VLAN ; contrôler ensuite les ports dépendants.','no vlan 10');
 add('switch','switchport','Interface L2','Repasser une interface compatible en port commuté.','switchport');
 add('routing','no ip route <réseau> <masque> <prochain-saut>','Globale','Retirer une route statique précise.','no ip route 192.168.20.0 255.255.255.0 10.0.0.2');
 add('routing','no ip routing','Globale','Désactiver le routage IPv4 sur un commutateur compatible.','no ip routing');
 add('base','clock rate <valeur>','Interface','Fournir une horloge à une liaison série côté DCE.','clock rate 64000');
 add('services','no ip dhcp pool <nom>','Globale','Supprimer un pool DHCP configuré.','no ip dhcp pool LAN10');
 add('services','no ip dhcp excluded-address <début> <fin>','Globale','Retirer une exclusion DHCP.','no ip dhcp excluded-address 192.168.10.1 192.168.10.20');
}
/* Vérifications supplémentaires calculées sur les configurations virtuelles. */
for(let cmd of ['show interfaces','show interfaces description','show running-config interface @','show vlan id @','show ip route @'])cliPattern('priv',cmd);
cliPattern(allConf,'default interface @');cliPattern(allConf,'no ip default-gateway');
for(let cmd of ['no switchport access vlan','no switchport trunk native vlan','no switchport trunk allowed vlan'])cliPattern(interfaces,cmd);
function cliHelpPartial(d,raw){let value=raw.trimEnd(),last=value.lastIndexOf('?');if(last<0||last!==value.length-1)return null;let prefix=value.slice(0,-1),incomplete=!/\s$/.test(prefix),input=prefix.trim().split(/\s+/).filter(Boolean),mode=d.mode,doExec=input[0]?.toLowerCase()==='do'&&allConf.split(' ').includes(mode);if(doExec){mode='priv';input.shift()}let words=CLI_PATTERNS.filter(p=>p.modes.includes(mode)).filter(p=>input.every((v,i)=>{let t=p.words[i];return t==='+'||t==='@'||(t&&t.startsWith(v.toLowerCase()))}));if(incomplete&&input.length)words=words.filter(p=>p.words.length>=input.length);let opts=[...new Set(words.map(p=>p.words.map(t=>t==='@'?'<valeur>':t==='+'?'<arguments>':t).join(' ')))];return opts.length?'Syntaxes possibles dans ce mode :\n'+opts.join('\n'):'% Aucune syntaxe correspondante dans ce mode.'}
function cliCompleteToken(d,raw){let mode=d.mode,input=raw.trimEnd().split(/\s+/),doExec=input[0]?.toLowerCase()==='do'&&allConf.split(' ').includes(mode);if(doExec){mode='priv';input.shift()}let ending=/\s$/.test(raw),i=ending?input.length:input.length-1;if(i<0)return null;let prev=input.slice(0,i),part=ending?'':input[i].toLowerCase();let words=[...new Set(CLI_PATTERNS.filter(p=>p.modes.includes(mode)&&prev.every((v,j)=>p.words[j]==='@'||p.words[j]==='+'||p.words[j]?.startsWith(v.toLowerCase()))).map(p=>p.words[i]).filter(w=>w&&w!=='@'&&w!=='+'&&w.startsWith(part)))];if(words.length!==1)return null;return (doExec?'do ':'')+[...prev,words[0]].join(' ')+' ';}
const cliV4Base=execCmd;
execCmd=function(s,d,raw){if(d.type==='pc'||d.power===false)return cliV4Base(s,d,raw);let r=cliExpand(raw,d.mode),v=r.value||'',w=v.toLowerCase();
 if(raw.trim().endsWith('?')&&raw.trim()!=='?')return {text:cliHelpPartial(d,raw)||'Aucune syntaxe correspondante.',error:false};
 if(d.mode==='priv'&&w==='show interfaces description')return dhcpOK(rows([['Interface','Status','Protocol','Description'],...Object.values(d.interfaces).map(p=>[p.name,statusPort(s,d,p.name),statusPort(s,d,p.name)==='up'?'up':'down',p.description||'—'])]));
 if(d.mode==='priv'&&w==='show interfaces')return dhcpOK(Object.values(d.interfaces).map(p=>show(s,d,'show interfaces '+p.name)).join('\n\n'));
 if(d.mode==='priv'&&w.startsWith('show running-config interface ')){let id=normalizePort(v.slice('show running-config interface '.length));if(!d.interfaces[id])return dhcpError('Interface inconnue.');let start='interface '+pretty(id),lines=running(d).split('\n'),at=lines.indexOf(start);if(at<0)return dhcpError('Interface non configurable dans ce profil.');let end=lines.indexOf('!',at+1);return dhcpOK(lines.slice(at,end<0?undefined:end).join('\n'))}
 if(d.mode==='priv'&&w.startsWith('show vlan id ')){let n=+v.split(' ').at(-1);if(d.type!=='switch'||!d.vlans[n])return dhcpError('VLAN absent de ce switch.');return dhcpOK(rows([['VLAN','Name','Status','Ports'],[n,d.vlans[n],'active',Object.values(d.interfaces).filter(p=>p.mode==='access'&&p.vlan===n&&!p.management).map(p=>p.name).join(', ')||'—']]))}
 if(d.mode==='priv'&&w.startsWith('show ip route ')){let ip=v.split(' ').at(-1);if(!valIP(ip))return dhcpError('Adresse IPv4 invalide.');let direct=activeIPs(s,d).filter(p=>sameSubnet(p.ip,ip,p.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask))[0],stat=d.routes.filter(q=>sameSubnet(ip,q.net,q.mask)).sort((a,b)=>maskPrefix(b.mask)-maskPrefix(a.mask))[0];if(direct&&(!stat||maskPrefix(direct.mask)>=maskPrefix(stat.mask)))return dhcpOK('C '+numIP((ipNum(direct.ip)&ipNum(direct.mask))>>>0)+'/'+maskPrefix(direct.mask)+' directement connecté, '+direct.name);if(stat)return dhcpOK('S '+stat.net+'/'+maskPrefix(stat.mask)+' via '+stat.next+(activeIPs(s,d).some(p=>adjacent(s,d,p,stat.next))?'':' · prochain saut inaccessible'));return dhcpOK('Aucune route vers '+ip+'.')}
 if(allConf.split(' ').includes(d.mode)&&w.startsWith('default interface ')){let id=normalizePort(v.slice('default interface '.length)),fresh=modelDevice(d.model,'temporary','temp',0,0).interfaces[id];if(!fresh||fresh.management)return dhcpError('Interface physique configurable requise.');d.interfaces[id]=fresh;return dhcpOK('Interface '+id+' restaurée aux paramètres de son profil. Le câble est conservé.')}
 if(allConf.split(' ').includes(d.mode)&&w==='no ip default-gateway'){d.gateway='';return dhcpOK()}
 if(['int','range'].includes(d.mode)&&/^no switchport (access vlan|trunk native vlan|trunk allowed vlan)$/.test(w)){let ids=d.mode==='range'?d.rangePorts||[]:[d.current];if(d.type!=='switch'||!ids.length||ids.some(id=>!d.interfaces[id]||d.interfaces[id].mode==='routed'||d.interfaces[id].management))return dhcpError('Commande réservée aux ports commutés.');for(let id of ids){let p=d.interfaces[id];if(w.includes('access'))p.vlan=1;else if(w.includes('native'))p.native=1;else p.allowed='all';}return dhcpOK('Valeur par défaut restaurée.')}
 return cliV4Base(s,d,raw)};
if(typeof COMMANDS!=='undefined'){
 const entries=[
 ['trouble','show interfaces','Privilégié #','Afficher l’état et les réglages des interfaces virtuelles.','show interfaces',1],
 ['trouble','show interfaces description','Privilégié #','Lister les descriptions, ports et états pour identifier rapidement les liaisons.','show interfaces description',1],
 ['base','show running-config interface <interface>','Privilégié #','Consulter uniquement la configuration active d’une interface.','show running-config interface gi0/1',1],
 ['switch','show vlan id <id>','Privilégié #','Vérifier un VLAN précis et les ports associés.','show vlan id 10',1],
 ['routing','show ip route <IP>','Privilégié #','Identifier la route connectée ou statique la plus spécifique vers une adresse.','show ip route 192.168.20.10',1],
 ['base','default interface <interface>','Globale','Réinitialiser une interface à ses paramètres d’origine ; le câblage physique est conservé.','default interface gi0/1',1],
 ['base','no ip default-gateway','Globale','Retirer la passerelle de gestion configurée.','no ip default-gateway',1],
 ['switch','no switchport access vlan','Interface L2','Rétablir le VLAN d’accès par défaut (VLAN 1).','no switchport access vlan',1],
 ['switch','no switchport trunk native vlan','Interface L2','Rétablir le VLAN natif par défaut (VLAN 1).','no switchport trunk native vlan',1],
 ['switch','no switchport trunk allowed vlan','Interface L2','Rétablir les VLAN autorisés par défaut sur le trunk.','no switchport trunk allowed vlan',1],
 ['base','show users','Privilégié #','Lister les sessions administratives ouvertes sur un équipement réel.','show users',0],
 ['base','show privilege','EXEC','Vérifier le niveau de privilège de la session IOS.','show privilege',0],
 ['base','show file systems','Privilégié #','Lister les systèmes de stockage disponibles pour les fichiers et configurations.','show file systems',0],
 ['base','dir flash:','Privilégié #','Consulter les fichiers stockés en mémoire flash, selon la plateforme.','dir flash:',0],
 ['base','show boot','Privilégié #','Vérifier les paramètres de démarrage et l’image sélectionnée.','show boot',0],
 ['switch','show interfaces transceiver detail','Privilégié #','Contrôler les paramètres optiques des modules compatibles.','show interfaces transceiver detail',0],
 ['switch','show power inline','Privilégié #','Vérifier l’alimentation PoE et les périphériques alimentés par le switch.','show power inline',0],
 ['switch','power inline auto','Interface','Activer la négociation d’alimentation PoE lorsqu’elle est disponible.','power inline auto',0],
 ['switch','show interfaces switchport','Privilégié #','Vérifier la configuration commutée.','show interfaces switchport',1],
 ['routing','show ip ospf interface brief','Privilégié #','Vérifier les interfaces OSPF, leurs zones et états.','show ip ospf interface brief',0],
 ['routing','show ipv6 interface brief','Privilégié #','Lister les adresses IPv6 et états des interfaces.','show ipv6 interface brief',0],
 ['routing','show ipv6 neighbors','Privilégié #','Consulter le voisinage IPv6 appris par Neighbor Discovery.','show ipv6 neighbors',0],
 ['routing','ipv6 enable','Interface','Activer IPv6 et la génération d’une adresse link-local sur l’interface.','ipv6 enable',0],
 ['routing','show ip cef','Privilégié #','Consulter la table de transfert Cisco Express Forwarding sur les équipements compatibles.','show ip cef',0],
 ['services','show hosts','Privilégié #','Vérifier les informations locales de résolution de noms.','show hosts',0],
 ['services','show ntp associations','Privilégié #','Contrôler les sources de synchronisation NTP.','show ntp associations',0],
 ['services','ip dhcp excluded-address <IP>','Globale','Réserver une seule adresse IPv4 à une configuration statique.','ip dhcp excluded-address 192.168.10.1',1],
 ['advanced','show etherchannel port-channel','Privilégié #','Vérifier l’agrégation de liens et les groupes de ports.','show etherchannel port-channel',0],
 ['advanced','show spanning-tree root','Privilégié #','Identifier les ponts racines et chemins principaux de STP.','show spanning-tree root',0],
 ['advanced','show spanning-tree inconsistentports','Privilégié #','Identifier les ports bloqués pour incohérence Spanning Tree.','show spanning-tree inconsistentports',0],
 ['advanced','show lacp neighbor','Privilégié #','Vérifier le voisinage LACP et le partenaire de négociation.','show lacp neighbor',0],
 ['trouble','show environment','Privilégié #','Consulter les informations d’alimentation et de température selon le matériel.','show environment',0],
 ['trouble','show processes memory','Privilégié #','Identifier les processus qui utilisent la mémoire sur un équipement réel.','show processes memory',0],
 ['trouble','show interfaces counters','Privilégié #','Examiner les compteurs de trafic et les erreurs sur du matériel compatible.','show interfaces counters',0],
 ['security','show ip access-lists','Privilégié #','Vérifier les ACL IPv4 configurées et les règles correspondantes.','show ip access-lists',0],
 ['security','show ssh','Privilégié #','Vérifier les sessions SSH administratives et leur état.','show ssh',0]
 ];
 for(let [module,cmd,mode,why,example,live] of entries){if(COMMANDS.some(c=>c.cmd===cmd))continue;let m=MODULES.find(x=>x.id===module);COMMANDS.push({id:module+'-v4-'+COMMANDS.length,module,level:m.level,cmd,mode,why,example,live:!!live,shortcut:cliShortcut(cmd)});}
}
