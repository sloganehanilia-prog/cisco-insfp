/* Sélection et activation de liaisons uniquement dans le laboratoire virtuel. */
const autoCablePriority=['cat6a','cat6','cat5e','cross','om4','om3','om2','mpo-mm','dac','aoc','acc','os2','mpo-sm','om5','os2-er','cat7','cat8','serial'];
const autoDataPorts=d=>Object.values(d.interfaces).filter(p=>!p.management&&p.mode!=='management'&&!p.name.startsWith('vlan'));
function autoPortPreference(d,p,other){
 // Respecter les interfaces WAN déjà prévues, puis préférer un port approprié au rôle.
 if(isWanCloud(d))return p.ip?100:0;
 if(d.type==='router'&&d.nat?.roles?.[p.name]===(isWanCloud(other)?'outside':'inside'))return 30;
 if(d.type==='switch'&&other.type==='pc')return p.mode==='access'?10:0;
 if(d.type==='switch'&&other.type==='switch')return p.mode==='trunk'?10:0;
 return d.type==='router'&&p.ip?5:0;
}
function planAutoCable(s,aid,bid){
 const fail=message=>({ok:false,message});
 const a=device(s,aid),b=device(s,bid);
 if(!a||!b)return fail('Sélectionnez deux équipements existants.');
 if(aid===bid)return fail('Choisissez un autre équipement.');
 if(s.links.length>=180)return fail('Le projet a atteint sa limite de 180 liaisons.');
 for(const d of [a,b])if(d.power===false)return fail(d.name+' est éteint : allumez-le dans son inspecteur avant de le relier.');
 if(s.links.some(l=>l.a===aid&&l.b===bid||l.a===bid&&l.b===aid))return fail('Ces équipements sont déjà reliés. Utilisez le câblage manuel pour ajouter une liaison parallèle.');
 const ap=autoDataPorts(a).filter(p=>!cable(s,aid,p.name)),bp=autoDataPorts(b).filter(p=>!cable(s,bid,p.name));
 if(!ap.length)return fail(a.name+' : aucun port de données libre. Libérez une interface ou changez de matériel.');
 if(!bp.length)return fail(b.name+' : aucun port de données libre. Libérez une interface ou changez de matériel.');
 let best=null;
 for(const p of ap)for(const q of bp){
  const am=portMedia(p),bm=portMedia(q);
  for(const c of CABLES){
   if(c.id==='wifi'||c.kind!=='data'||!(c.a.includes(am)&&c.b.includes(bm)||c.a.includes(bm)&&c.b.includes(am)))continue;
   const pa={...p,up:true,speed:'auto',duplex:'auto'},pb={...q,up:true,speed:'auto',duplex:'auto'};
   if(c.id==='serial'&&!pa.clock)pa.clock=64000;
   const link={a:aid,b:bid,ap:p.name,bp:q.name,kind:c.id,length:Math.min(3,c.max),kindSet:true,auto:true};
   const virtual={...s,devices:[{...a,interfaces:{...a.interfaces,[p.name]:pa}},{...b,interfaces:{...b.interfaces,[q.name]:pb}}]};
   const status=physicalStatus(virtual,link);
   if(!status.data||!status.connected)continue;
   // Prefer Ethernet to serial, then intentional port choices, negotiated speed, cable type.
   const rank=[c.id==='serial'?0:1,autoPortPreference(a,p,b)+autoPortPreference(b,q,a),status.speed,-autoCablePriority.indexOf(c.id),Number(p.up)+Number(q.up)];
   if(!best||rank.some((v,i)=>v>best.rank[i]&&rank.slice(0,i).every((x,j)=>x===best.rank[j])))best={ok:true,link,status,pa,pb,rank};
  }
 }
 return best||fail('Aucune paire de ports de données libres compatible entre '+a.name+' et '+b.name+'. Vérifiez les médias (RJ45, fibre, série) et les débits communs.');
}
function applyAutoCable(s,aid,bid){
 const r=planAutoCable(s,aid,bid);
 if(!r.ok)return r;
 // Allocate a unique link ID before applying the single atomic edit.
 let uid=Number.isSafeInteger(s.uid)?s.uid:10;
 do{uid++;}while(s.links.some(l=>l.id==='L'+uid));
 if(uid>=10000000)return {ok:false,message:'Limite des identifiants atteinte. Exportez et créez un nouveau laboratoire.'};
 const a=device(s,aid),b=device(s,bid);
 Object.assign(a.interfaces[r.link.ap],r.pa);
 Object.assign(b.interfaces[r.link.bp],r.pb);
 s.uid=uid;r.link.id='L'+uid;s.links.push(r.link);
 return r;
}
