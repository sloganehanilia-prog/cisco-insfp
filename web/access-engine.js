/* Access networks: closed, deterministic educational model, not real optical/DSL equipment. */
const ACCESS_TYPES=[
 {id:'pon-gpon',media:'pon-gpon',port:'pon0',label:'Fibre FTTH · GPON',short:'GPON',rate:1000,max:20000,color:'#f6c55d',text:'Fibre monomode vers ONT. Le terminal optique convertit le signal lumineux en Ethernet. Le débit et la portée sont des valeurs simplifiées du TP.'},
 {id:'pon-xgs',media:'pon-xgs',port:'xgs0',label:'Fibre FTTH · XGS-PON',short:'XGS-PON',rate:10000,max:20000,color:'#b299ff',text:'Profil optique 10 Gbit/s du laboratoire. L’ONT et le Cloud doivent utiliser la même technologie PON.'},
 {id:'adsl-rj11',media:'adsl',port:'dsl0',label:'ADSL · paire téléphonique RJ11',short:'ADSL',rate:20,max:3000,color:'#f59e0b',text:'Cuivre téléphonique, distinct du RJ45 Ethernet. Le modem DSL représente la synchronisation de la ligne. La portée et le débit sont indicatifs dans ce modèle.'}
];
const accessType=id=>ACCESS_TYPES.find(t=>t.id===id);
const isAccessModem=d=>['access-modem','ont-gpon','ont-xgs','adsl-modem'].includes(d?.model);
const accessTerminal=d=>isAccessModem(d)||d?.model==='dsl-router';
const isAccessPair=(a,b)=>isWanCloud(a)&&accessTerminal(b)||isWanCloud(b)&&accessTerminal(a);
const accessMedia=p=>ACCESS_TYPES.some(t=>t.media===portMedia(p));
for(const t of ACCESS_TYPES){
 PORT_MEDIA[t.media]={label:t.label,rates:[t.rate]};
 CABLES.push(C(t.id,t.label,t.media==='adsl'?'WAN':'Fibre',[t.media],[t.media],[t.rate],t.max,t.color,t.text));
 mdl('wan-cloud').groups.push(group(t.port.slice(0,-1),1,t.media,[t.rate],0));
}
const accessGroups=types=>[...types.map(t=>group(t.port.slice(0,-1),1,t.media,[t.rate],0)),group('gi0/',1,'rj45',[100,1000,10000],0)];
MODELS.push(
 M('access-modem','Modem / ONT multimode (TP)','switch','Accès Internet','Terminal pédagogique multimode : sélectionnez FTTH GPON, XGS-PON ou ADSL. Un seul accès opérateur, sortie Ethernet.',accessGroups(ACCESS_TYPES)),
 M('ont-gpon','ONT fibre GPON','switch','Accès Internet','Terminaison optique GPON et sortie Ethernet.',accessGroups([ACCESS_TYPES[0]])),
 M('ont-xgs','ONT fibre XGS-PON','switch','Accès Internet','Terminaison optique XGS-PON et sortie Ethernet.',accessGroups([ACCESS_TYPES[1]])),
 M('adsl-modem','Modem ADSL','switch','Accès Internet','Entrée téléphonique RJ11 et sortie Ethernet.',accessGroups([ACCESS_TYPES[2]]))
);
const accessPortFor=(d,t)=>Object.values(d?.interfaces||{}).find(p=>portMedia(p)===t.media);
function accessLinkProblem(s,l,ignore=null){
 const a=device(s,l.a),b=device(s,l.b),t=accessType(l.kind);
 if(t&&!isAccessPair(a,b))return {code:'access-endpoint',why:'Cette liaison opérateur doit relier un Cloud Internet à un modem ou ONT compatible.',at:isAccessModem(a)?a.id:b?.id||l.a,pt:isAccessModem(a)?l.ap:l.bp,fix:'Dans le laboratoire, sélectionnez le Cloud et un modem/ONT de la technologie choisie.'};
 if(!t&&isAccessPair(a,b))return {code:'access-mode',why:'Le lien Cloud → modem nécessite une fibre FTTH ou une paire téléphonique ADSL.',at:isAccessModem(a)?a.id:b.id,pt:isAccessModem(a)?l.ap:l.bp,fix:'Modifiez la liaison et sélectionnez FTTH ou ADSL. La sortie du modem vers le routeur est Ethernet.'};
 if(t&&isAccessPair(a,b)){
  const cloud=isWanCloud(a)?a:b,modem=accessTerminal(a)?a:b;
  if(s.links.some(k=>k!==l&&k.id!==ignore&&(k.a===cloud.id||k.b===cloud.id||(accessType(k.kind)&&(k.a===modem.id||k.b===modem.id)))))return {code:'access-busy',why:'Le Cloud ou le modem a déjà un accès opérateur dans ce TP.',at:cloud.id,pt:cloud.id===a.id?l.ap:l.bp,fix:'Retirez ou modifiez l’ancienne liaison opérateur avant de sélectionner un autre accès.'};
 }
 return null;
}
const accessPhysicalBase=physicalStatus;
physicalStatus=function(s,l){
 const p=accessLinkProblem(s,l,l.id);
 return p?{...p,data:false,connected:false,speed:0,kind:'data'}:accessPhysicalBase(s,l);
};
function reconcileAccess(s){
 for(const cloud of s.devices.filter(isWanCloud)){
  const line=s.links.find(l=>accessType(l.kind)&&(l.a===cloud.id||l.b===cloud.id)&&isAccessPair(device(s,l.a),device(s,l.b))&&portMedia(getPort(cloud,l.a===cloud.id?l.ap:l.bp)||{})===accessType(l.kind).media);
  const direct=s.links.find(l=>!accessType(l.kind)&&(l.a===cloud.id||l.b===cloud.id)&&portMedia(getPort(cloud,l.a===cloud.id?l.ap:l.bp)||{})==='rj45');
  const active=line||direct;
  const wanted=active?(active.a===cloud.id?active.ap:active.bp):'gi0/0';
  const next=getPort(cloud,wanted);
  if(!next)continue;
  // The FAI owns its default address. Rebuild its binding from the actual link,
  // including a V19 save with missing or stale wanAccessPort metadata.
  const ports=Object.values(cloud.interfaces).filter(p=>!p.management);
  const defaults=ports.filter(p=>p.ip===WAN_GATEWAY&&(!p.mask||p.mask===WAN_MASK));
  if((!next.ip||defaults.includes(next))&&(defaults.length||!ports.some(p=>p.ip))){
    for(const p of defaults)if(p!==next){p.ip='';p.mask=''}
    next.ip=WAN_GATEWAY;next.mask=WAN_MASK;
  }
  cloud.wanAccessPort=wanted;
 }
}
const accessMigrateBase=migrateLab;
migrateLab=function(s){accessMigrateBase(s);if(Array.isArray(s?.devices)&&Array.isArray(s.links))reconcileAccess(s)};
const accessAutoBase=planAutoCable;
planAutoCable=function(s,a,b){if(isAccessPair(device(s,a),device(s,b)))return {ok:false,message:'Sélectionnez la technologie FTTH ou ADSL.'};return accessAutoBase(s,a,b)};
function accessPlan(s,aid,bid,kind,length=3,editing=null){
 const a=device(s,aid),b=device(s,bid),t=accessType(kind),fail=message=>({ok:false,message});
 if(!t||!isAccessPair(a,b))return fail('Choisissez un Cloud et un modem/ONT compatibles.');
 const ap=accessPortFor(a,t),bp=accessPortFor(b,t);
 if(!ap||!bp)return fail('Le modem ne dispose pas du port '+t.label+'.');
 const occupied=(d,p)=>s.links.some(l=>l.id!==editing&&(l.a===d.id&&l.ap===p.name||l.b===d.id&&l.bp===p.name));
 if(occupied(a,ap)||occupied(b,bp))return fail('Un port de ligne est déjà utilisé.');
 if(s.links.length>=180&&!editing)return fail('Limite de liaisons atteinte.');
 const link={a:aid,b:bid,ap:ap.name,bp:bp.name,kind,length:Number(length),kindSet:true};
 const issue=accessLinkProblem(s,link,editing);
 if(issue)return fail(issue.why+' '+issue.fix);
 if(!Number.isFinite(link.length)||link.length<=0||link.length>100000)return fail('Saisissez une longueur valide en mètres.');
 return {ok:true,link,a,b,ap,bp,t};
}
function applyAccessLink(s,aid,bid,kind,length=3,editing=null){
 const r=accessPlan(s,aid,bid,kind,length,editing);
 if(!r.ok)return r;
 let uid=Number.isSafeInteger(s.uid)?s.uid:10;
 if(!editing){do{uid++}while(s.links.some(l=>l.id==='L'+uid));if(uid>=10000000)return {ok:false,message:'Limite de projet atteinte.'};}
 r.link.id=editing||'L'+uid;
 if(editing)s.links=s.links.filter(l=>l.id!==editing);
 // Auto connexion active les ports sélectionnés, sans modifier les autres réglages.
 r.ap.up=true;r.bp.up=true;s.uid=uid;s.links.push(r.link);reconcileAccess(s);
 return {ok:true,link:r.link,status:physicalStatus(s,r.link)};
}
function accessChecks(s){
 const out=[];
 for(const cloud of s.devices.filter(isWanCloud)){
  const links=s.links.filter(l=>l.a===cloud.id||l.b===cloud.id);
  if(!links.length){out.push({ok:false,status:'Échec',code:'cable',at:cloud.id,pt:'',title:'Sortie opérateur',message:'Le Cloud est isolé.',detail:'Dans la grille, ajoutez un modem/ONT compatible et choisissez une ligne fibre ou ADSL. Une ancienne liaison Ethernet directe reste possible.'});continue;}
  for(const l of links){
   const p=physicalStatus(s,l),other=device(s,l.a===cloud.id?l.b:l.a);
   out.push({ok:p.data,status:p.data?'OK':'Échec',code:p.code,at:p.at,pt:p.pt,link:l.id,title:'Cloud → '+(other?.name||'équipement'),message:p.data?cableProfile(l.kind).name+' · '+p.speed+' Mbit/s (profil simulé)':p.why,detail:p.data?'La ligne physique du modèle est active. Ce résultat ne confirme pas encore le ping ni les services.':p.fix});
  }
 }
 for(const modem of s.devices.filter(isAccessModem)){
  const line=s.links.find(l=>accessType(l.kind)&&(l.a===modem.id||l.b===modem.id));
  if(!line)out.push({ok:false,status:'Échec',code:'cable',at:modem.id,pt:'',title:modem.name+' · entrée opérateur',message:'Aucune ligne FTTH/ADSL connectée.',detail:'Reliez le modem au Cloud avec Auto câble et choisissez une technologie compatible.'});
  const lan=cable(s,modem.id,'gi0/0');
  if(!lan)out.push({ok:false,status:'Échec',code:'cable',at:modem.id,pt:'gi0/0',title:modem.name+' · sortie Ethernet',message:'Aucun câble sur la sortie LAN.',detail:'Dans la grille, reliez la sortie Ethernet du modem au routeur du laboratoire.'});
  else{const p=physicalStatus(s,lan);out.push({ok:p.data,status:p.data?'OK':'Échec',code:p.code,at:p.at,pt:p.pt,link:lan.id,title:modem.name+' · sortie Ethernet',message:p.data?'Liaison Ethernet active.':p.why,detail:p.data?'La liaison de données locale est disponible dans le modèle.':p.fix});}
 }
 return out;
}
