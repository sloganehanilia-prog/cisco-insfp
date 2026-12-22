/* All service transactions stay in the virtual topology. No real network traffic. */
const SERVICE_META={
 dhcp:{name:'DHCP',port:'UDP 67/68',why:'Attribue IP, masque, passerelle et DNS sur un domaine de diffusion.'},
 dns:{name:'DNS',port:'UDP/TCP 53',why:'Résout un nom local en adresse IPv4 (enregistrement A).'},
 http:{name:'HTTP',port:'TCP 80',why:'Distribue une page web virtuelle.'},
 https:{name:'HTTPS',port:'TCP 443',why:'Représente un accès web sécurisé ; TLS et certificats non émulés.'},
 ftp:{name:'FTP',port:'TCP 21',why:'Simule la lecture de fichiers ; pas de vraie session FTP ni authentification.'},
 tftp:{name:'TFTP',port:'UDP 69',why:'Simule le transfert de fichiers et la sauvegarde de configurations locales.'},
 ntp:{name:'NTP',port:'UDP 123',why:'Synchronise l’horloge virtuelle avec la référence du serveur.'},
 syslog:{name:'Syslog',port:'UDP 514',why:'Centralise les messages des équipements virtuels.'}
};
const isLabServer=d=>d?.type==='pc'&&d.model==='server';
function validLocalName(n){return typeof n==='string'&&n.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(n)}
function validLabFile(n){return typeof n==='string'&&/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(n)&&!n.includes('..')}
function serverState(d){
 let x=d.services;if(!x||typeof x!=='object'||Array.isArray(x))x=d.services={};
 x.enabled=Object.fromEntries(Object.keys(SERVICE_META).map(k=>[k,x.enabled?.[k]===true]));
 x.records=Array.isArray(x.records)?x.records.filter(r=>r&&validLocalName(r.name)&&valIP(r.ip)).slice(0,100):[];
 x.files=Array.isArray(x.files)?x.files.filter(r=>r&&validLabFile(r.name)&&typeof r.text==='string').slice(0,20).map(r=>({name:r.name,text:r.text.slice(0,20000)})):[];
 x.journal=Array.isArray(x.journal)?x.journal.filter(r=>r&&typeof r.message==='string'&&typeof r.time==='string'&&typeof r.protocol==='string').slice(-80):[];
 x.web=typeof x.web==='string'?x.web.slice(0,2000):'Bienvenue sur le serveur NetLab.';return x;
}
const srvOk=(text='')=>({text,error:false}),srvErr=text=>({text:'% '+text,error:true});
function serviceJournal(d,protocol,message,client='Local'){let q=serverState(d);q.journal.push({time:new Date().toISOString(),protocol,client,message:String(message).slice(0,500)});q.journal=q.journal.slice(-80)}
function serviceEnable(d,key,on){if(!isLabServer(d)||!Object.hasOwn(SERVICE_META,key))return srvErr('Service inconnu.');if(!d.power)return srvErr('Serveur hors tension.');if(on&&key==='dhcp'&&!d.dhcp?.pools?.LAN)return srvErr('Configurez le pool DHCP avant de l’activer.');serverState(d).enabled[key]=!!on;serviceJournal(d,key,on?'Service activé':'Service désactivé');return srvOk(SERVICE_META[key].name+' : '+(on?'activé':'désactivé'))}
function configureServerPool(d,start,end,mask,gateway='',dns='',days=1){
 if(!isLabServer(d)||!d.power)return srvErr('Sélectionnez un serveur allumé.');
 const prefix=maskPrefix(mask);
 if(!valIP(start)||!valIP(end)||prefix<1||prefix>30||!sameSubnet(start,end,mask)||ipNum(start)>ipNum(end))return srvErr('Plage et masque invalides : les adresses doivent être dans le même sous-réseau.');
 const network=(ipNum(start)&ipNum(mask))>>>0,broadcast=network+2**(32-prefix)-1;
 if(ipNum(start)<=network||ipNum(end)>=broadcast)return srvErr('Les adresses réseau et broadcast ne sont pas attribuables.');
 const port=ipsFor(d).find(p=>p.up&&p.mask===mask&&sameSubnet(p.ip,start,mask));
 if(!port)return srvErr('Configurez d’abord une IP fixe et un masque identique sur une interface active du serveur.');
 if(ipsFor(d).some(q=>ipNum(q.ip)>=ipNum(start)&&ipNum(q.ip)<=ipNum(end)))return srvErr('La plage ne doit pas inclure l’adresse du serveur.');
 if(gateway&&(!valIP(gateway)||!sameSubnet(gateway,start,mask)||ipNum(gateway)<=network||ipNum(gateway)>=broadcast||gateway===port.ip||(ipNum(gateway)>=ipNum(start)&&ipNum(gateway)<=ipNum(end))))return srvErr('La passerelle doit être une IP hôte du même réseau, hors plage et différente du serveur.');
 if(dns&&(!valIP(dns)||sameSubnet(dns,start,mask)&&(!isUsableHost(dns,mask)||ipNum(dns)>=ipNum(start)&&ipNum(dns)<=ipNum(end))))return srvErr('Adresse DNS invalide ou située dans la plage DHCP. Réservez l’adresse du serveur DNS.');
 if(!Number.isInteger(days)||days<1||days>365)return srvErr('Durée du bail : 1 à 365 jours.');
 d.dhcp={pools:{LAN:{net:numIP(network),mask,start,end,gateway,dns,days}},excluded:[]};
 serviceJournal(d,'dhcp','Pool '+start+' – '+end+' /'+prefix+' enregistré');return srvOk('Pool LAN : '+start+' – '+end+' /'+prefix+'\nPasserelle : '+(gateway||'—')+' · DNS : '+(dns||'—')+' · Bail : '+days+' j');
}
function saveDnsRecord(d,name,ip){name=String(name).trim().toLowerCase().replace(/\.$/,'');if(!validLocalName(name)||!valIP(ip))return srvErr('Nom complet (ex. intranet.lab.test) et adresse IPv4 valides requis.');let q=serverState(d),r=q.records.find(x=>x.name===name);if(!r&&q.records.length>=100)return srvErr('100 enregistrements maximum.');if(r)r.ip=ip;else q.records.push({name,ip});serviceJournal(d,'dns','A '+name+' → '+ip);return srvOk('Enregistrement A : '+name+' → '+ip)}
function removeDnsRecord(d,name){let q=serverState(d),n=q.records.length;q.records=q.records.filter(x=>x.name!==String(name).toLowerCase());return n!==q.records.length?srvOk('Enregistrement supprimé.'):srvErr('Nom introuvable.')}
function saveLabFile(d,name,content){if(!validLabFile(name)||typeof content!=='string'||content.length>20000)return srvErr('Fichier invalide (20 000 caractères maximum).');let q=serverState(d),f=q.files.find(x=>x.name===name);if(!f&&q.files.length>=20)return srvErr('20 fichiers maximum.');if(f)f.text=content;else q.files.push({name,text:content});return srvOk('Fichier virtuel enregistré : '+name)}
function dnsAddress(d){return d.dhcpLease?.dns||d.dns||''}
function traceService(d,protocol,text,ok,steps=[],events=[],diag=null,target=''){
 let result={protocol,source:d.id,target,ok,message:String(text).slice(0,2200),steps:steps.slice(0,256),events:events.slice(0,12),diagnostic:diag||(!ok?reason('Service','service',d.id,null,text,'Vérifiez les adresses, le service et le câblage.'):null)};
 d.serviceResult=result;return {...(ok?srvOk(text):srvErr(text)),serviceResult:result}
}
function labelledSteps(steps,packet,phase){return (steps||[]).map(s=>({...s,packet,phase}))}
function serviceRoute(s,d,ip,label){let t=tracePing(s,d,ip);return {t,steps:t.steps.map(h=>({...h,packet:label+(h.phase==='reply'?' · réponse':' · requête')})),server:configuredIP(s,ip).length===1?configuredIP(s,ip)[0].d:null}}
const requestDHCPBase=requestDHCP;
requestDHCP=function(s,client){
 if(isLabServer(client)&&serverState(client).enabled.dhcp)return traceService(client,'DHCP','Utilisez une IP statique pour le serveur DHCP.',false);
 let r=requestDHCPBase(s,client),x=r.dhcpExchange;
 if(r.error||!x){
  let diag=null,steps=[];
  if(r.text.includes('Aucun pool')){
   let targets=s.devices.flatMap(d=>d.power&&d.id!==client.id&&(d.type!=='pc'||isLabServer(d)&&d.services?.enabled?.dhcp)?Object.values(d.dhcp?.pools||{}).flatMap(p=>ipsFor(d).filter(q=>q.up&&sameSubnet(q.ip,p.net,p.mask)).map(q=>({d,q}))):[]);
   let faults=targets.map(({d,q})=>walkL2(s,client,'eth0',d,q.name)).filter(v=>!v.ok&&v.diagnostic);
   if(faults.length){diag=faults[0].diagnostic;steps=labelledSteps(faults[0].steps,'Discover','request');}
  }
  return traceService(client,'DHCP',r.text.replace(/^% /,'')+(diag?' '+diag.message:''),false,steps,[{name:'Discover',detail:'Recherche d’un serveur sur le même domaine L2.'},{name:'Échec',detail:diag?.message||r.text.replace(/^% /,'')}],diag)
 }
 let server=device(s,x.server),steps=[...labelledSteps(x.forward,'Discover','request'),...labelledSteps(x.reverse,'Offer','reply'),...labelledSteps(x.forward,'Request','request'),...labelledSteps(x.reverse,'Acknowledge','reply')];
 if(isLabServer(server))serviceJournal(server,'dhcp','Bail '+x.ip+' attribué',client.name);
 return traceService(client,'DHCP',r.text,true,steps,[{name:'Discover',detail:client.name+' recherche un serveur sur son VLAN.'},{name:'Offer',detail:server.name+' propose '+x.ip+'.'},{name:'Request',detail:client.name+' demande cette adresse.'},{name:'Acknowledge',detail:server.name+' confirme IP, masque, passerelle et DNS.'}],null,server.name)
};
function resolveLabDNS(s,client,name,explicit=''){
 name=String(name).trim().toLowerCase().replace(/\.$/,'');delete client.lastDns;let ip=explicit||dnsAddress(client),label='DNS';
 if(!validLocalName(name))return traceService(client,label,'Nom invalide : utilisez intranet.lab.test.',false);
 if(!valIP(ip))return traceService(client,label,'Aucun DNS IPv4 configuré. Renseignez dns-server IP ou obtenez un bail DHCP.',false);
 let {t,steps,server}=serviceRoute(s,client,ip,label),query=[{name:'Requête A',detail:client.name+' demande '+name+' au DNS '+ip+'.'}];
 if(!t.ok)return traceService(client,label,t.diagnostic.message,false,steps,query,t.diagnostic,ip);
 if(!isLabServer(server)||!serverState(server).enabled.dns)return traceService(client,label,'Le serveur est joignable mais DNS inactif.',false,steps.filter(x=>x.phase!=='reply'),query,reason('L7','dns-off',server?.id||client.id,null,'Service DNS inactif.','Activez DNS sur le serveur.'),ip);
 let record=serverState(server).records.find(r=>r.name===name);serviceJournal(server,'dns',record?name+' → '+record.ip:'NXDOMAIN '+name,client.name);
 if(!record)return traceService(client,label,'NXDOMAIN : aucun enregistrement A pour '+name+'.',false,steps,[...query,{name:'NXDOMAIN',detail:'Le serveur répond mais le nom est inconnu.'}],reason('L7','nxdomain',server.id,null,'Nom absent de la zone locale.','Créez un enregistrement A.'),ip);
 client.lastDns={name,ip:record.ip,server:server.id};let result=traceService(client,label,'Serveur DNS : '+server.name+' ('+ip+')\nNom : '+name+'\nAdresse : '+record.ip,true,steps,[...query,{name:'Réponse A',detail:name+' → '+record.ip}],null,ip);return {...result,resolvedIP:record.ip}
}
function runLabService(s,client,key,host,args=[]){
 let ip=host;if(!valIP(ip)){let r=resolveLabDNS(s,client,host);if(r.error)return r;ip=r.resolvedIP}
 let label=SERVICE_META[key].name,{t,steps,server}=serviceRoute(s,client,ip,label),events=[{name:'Requête',detail:client.name+' → '+ip+' · '+SERVICE_META[key].port}];
 if(!t.ok)return traceService(client,label,t.diagnostic.message,false,steps,events,t.diagnostic,ip);
 if(!isLabServer(server)||!serverState(server).enabled[key])return traceService(client,label,'Serveur joignable, '+label+' arrêté ou absent.',false,steps.filter(x=>x.phase!=='reply'),events,reason('L7','service-off',server?.id||client.id,null,label+' inactif.','Activez le service.'),ip);
 let q=serverState(server),out='';
 if(key==='http'||key==='https')out='200 OK (simulation '+label+')\n'+q.web;
 if(key==='ftp'||key==='tftp'){
  if(args[0]==='--backup'){if(key!=='tftp')return srvErr('Utilisez TFTP.');let r=saveLabFile(server,args[1],running(client));if(r.error)return r;out='Configuration virtuelle sauvegardée dans '+args[1]+'.'}
  else{let f=q.files.find(x=>x.name===args[0]);if(!f)return traceService(client,label,'Fichier virtuel introuvable.',false,steps,events,reason('L7','file-missing',server.id,null,'Fichier absent.','Ajoutez un fichier dans Services.'),ip);out='Fichier reçu : '+f.name+'\n'+f.text.slice(0,2000)}
 }
 if(key==='ntp'){client.virtualClock=new Date().toISOString();out='Horloge virtuelle synchronisée : '+client.virtualClock}
 if(key==='syslog'){if(!args.join(' ').trim())return srvErr('Saisissez un message.');out='Message reçu par '+server.name+'.'}
 serviceJournal(server,key,key==='syslog'?args.join(' '):out.split('\n')[0],client.name);
 return traceService(client,label,out,true,steps,[...events,{name:'Réponse',detail:out.split('\n')[0]}],null,ip)
}
const srvExecBase=execCmd;
execCmd=function(s,d,raw){
 let input=raw.trim(),a=input.split(/\s+/),cmd=a[0]?.toLowerCase(),w=input.toLowerCase();if(!d.power)return srvExecBase(s,d,raw);
 if(isLabServer(d)){
  if(w==='services')return srvOk(Object.entries(SERVICE_META).map(([k,m])=>m.name+' · '+m.port+' · '+(serverState(d).enabled[k]?'ON':'OFF')).join('\n'));
  if(cmd==='service'&&a.length===3&&['on','off'].includes(a[2]))return serviceEnable(d,a[1].toLowerCase(),a[2]==='on');
  if(cmd==='dhcp'&&a[1]==='pool'&&a.length>=7&&a.length<=8)return configureServerPool(d,a[2],a[3],a[4],a[5]==='-'?'':a[5],a[6]==='-'?'':a[6],a[7]?+a[7]:1);
  if(w==='dhcp show')return srvOk((d.dhcp?.pools?.LAN?JSON.stringify(d.dhcp.pools.LAN,null,2):'Aucun pool.')+'\n'+dhcpRows(s,d).map(x=>x.name+' · '+x.dhcpLease.ip).join('\n'));
  if(cmd==='dns'&&a[1]==='add'&&a.length===4)return saveDnsRecord(d,a[2],a[3]);
  if(cmd==='dns'&&a[1]==='delete'&&a.length===3)return removeDnsRecord(d,a[2]);
  if(w==='dns show')return srvOk(serverState(d).records.map(r=>r.name+' A '+r.ip).join('\n')||'Aucun enregistrement.');
  if(cmd==='web'&&a[1]==='set'&&a.length>2){serverState(d).web=a.slice(2).join(' ').slice(0,2000);return srvOk('Page virtuelle enregistrée.')}
  if(cmd==='file'&&a[1]==='add'&&a.length>=4)return saveLabFile(d,a[2],a.slice(3).join(' '));
  if(cmd==='file'&&a[1]==='delete'&&a.length===3){let q=serverState(d),n=q.files.length;q.files=q.files.filter(x=>x.name!==a[2]);return n!==q.files.length?srvOk('Fichier supprimé.'):srvErr('Fichier introuvable.')}
  if(w==='file list')return srvOk(serverState(d).files.map(f=>f.name+' · '+f.text.length+' caractères').join('\n')||'Aucun fichier.');
  if(w==='journal')return srvOk(serverState(d).journal.map(r=>r.protocol.toUpperCase()+' '+r.client+' : '+r.message).join('\n')||'Journal vide.');
 }
 if(d.type==='pc'){
  if(cmd==='dns-server'&&a.length===2&&valIP(a[1])){if(d.dhcpLease)d.dhcpLease.dns=a[1];else d.dns=a[1];return srvOk('DNS configuré : '+a[1])}
  if(w==='ipconfig /all'){let r=srvExecBase(s,d,'ipconfig');return {...r,text:r.text+'\nDNS : '+(dnsAddress(d)||'Non configuré')+'\nMode : '+(d.dhcpLease?'DHCP':'Statique')}}
  if(cmd==='nslookup'&&a.length>=2&&a.length<=3)return resolveLabDNS(s,d,a[1],a[2]||'');
  if(cmd==='ping'&&a.length===2&&!valIP(a[1])){let r=resolveLabDNS(s,d,a[1]);if(r.error)return r;let p=srvExecBase(s,d,'ping '+r.resolvedIP);return {...p,resolvedIP:r.resolvedIP,text:'Résolution : '+a[1]+' → '+r.resolvedIP+'\n'+p.text}}
  if(['http','https','ftp','tftp','ntp','syslog'].includes(cmd)&&a.length>=2)return runLabService(s,d,cmd,a[1],a.slice(2));
  if(w==='help'||w==='?'){let r=srvExecBase(s,d,raw);return {...r,text:r.text+'\nipconfig /all · dns-server IP · nslookup NOM [DNS] · ping NOM\nhttp HÔTE · https HÔTE · ftp HÔTE FICHIER · tftp HÔTE FICHIER · ntp HÔTE · syslog HÔTE MESSAGE'+(isLabServer(d)?'\nservices · service NOM on|off · dhcp pool DÉBUT FIN MASQUE PASSERELLE DNS [JOURS] · dhcp show · dns add NOM IP · dns delete NOM · dns show · web set TEXTE · file add NOM TEXTE · file list · file delete NOM · journal':'')}}
 }
 if(cmd==='backup-config'&&a.length===3&&d.type!=='pc'){if(d.mode!=='priv')return srvErr('Passez en mode enable.');return runLabService(s,d,'tftp',a[1],['--backup',a[2]])}
 return srvExecBase(s,d,raw)
};
const serviceInitialBase=initial;
initial=function(scenario='vlan'){if(scenario!=='services')return serviceInitialBase(scenario);let s=serviceInitialBase('free');s.scenario='services';migrateLab(s);Object.assign(device(s,'r1').interfaces['gi0/0'],{ip:'192.168.10.1',mask:'255.255.255.0',up:true});s.devices.push(modelDevice('server','srv1','SRV1',82,32));s.links.push({id:'L'+(++s.uid),a:'srv1',ap:'eth0',b:'s1',bp:'gi0/2',kind:'cat6a',length:3,kindSet:true});s.selected='srv1';return s}
