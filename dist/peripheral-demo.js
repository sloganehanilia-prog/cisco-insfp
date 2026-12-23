/* Local synthetic device activity. A demo link is a manually switched association
 * in the educational canvas, not a network connection or a packet-delivery result.
 * No sockets, network APIs, routing, addresses, authentication or protocols. */
const PERIPHERAL_DEMOS={
 printer:{media:['ethernet'],action:'Imprimer une page témoin',done:'Page témoin fictive affichée.',preview:'document',caption:'Impression de démonstration'},
 'printer-wifi':{media:['ethernet','wifi'],action:'Imprimer une page témoin',done:'Page témoin fictive affichée.',preview:'document',caption:'Impression de démonstration'},
 scanner:{media:['ethernet','wifi'],action:'Numériser une page témoin',done:'Document témoin fictif affiché.',preview:'document',caption:'Numérisation de démonstration'},
 nas:{media:['ethernet'],action:'Afficher un fichier témoin',done:'Fichier exemple fictif affiché.',preview:'document',caption:'Fichier de démonstration'},
 phone:{media:['ethernet','wifi'],action:'Afficher un appel témoin',done:'Animation d’appel fictif lancée.',preview:'phone',caption:'Appel de démonstration'},
 camera:{media:['ethernet','wifi'],action:'Afficher une image témoin',done:'Image synthétique affichée.',preview:'camera',caption:'Image de démonstration'},
 laptop:{media:['ethernet','wifi'],action:'Afficher un message témoin',done:'Message fictif affiché.',preview:'message',caption:'Message de démonstration'},
 tablet:{media:['wifi'],action:'Afficher un message témoin',done:'Message fictif affiché.',preview:'message',caption:'Message de démonstration'},
 'dsl-router':{media:['ethernet','wifi'],action:'Afficher l’activité témoin',done:'Indicateur fictif d’activité affiché.',preview:'modem',caption:'Activité de démonstration'}
};
const demoMediaLabel=m=>m==='wifi'?'Wi-Fi':'Ethernet';
const demoDevice=id=>diagramPlacementObjects().find(d=>d.id===id)||null;
const demoProfile=id=>PERIPHERAL_DEMOS[diagramState().objects.find(d=>d.id===id)?.model]||null;
const demoAllowed=(id,medium)=>!!demoDevice(id)&&(!demoProfile(id)||demoProfile(id).media.includes(medium));
const demoPair=(a,b,medium)=>a!==b&&['ethernet','wifi'].includes(medium)&&!!(demoProfile(a)||demoProfile(b))&&demoAllowed(a,medium)&&demoAllowed(b,medium);
const demoSame=(x,a,b,media)=>x.media===media&&(x.a===a&&x.b===b||x.a===b&&x.b===a);
const demoSeen=new WeakSet();
function demoState(){
 const s=diagramState();
 if(!demoSeen.has(lab)){
  let result=[],ids=new Set();
  for(const r of Array.isArray(s.demoLinks)?s.demoLinks.slice(0,120):[]){
   if(!r||typeof r.id!=='string'||!/^diagram-[a-z0-9-]{1,64}$/i.test(r.id)||ids.has(r.id)||!demoPair(r.a,r.b,r.media)||result.some(x=>demoSame(x,r.a,r.b,r.media)))continue;
   ids.add(r.id);result.push({id:r.id,a:r.a,b:r.b,media:r.media,on:r.on===true});
  }
  s.demoLinks=result;demoSeen.add(lab);
 }
 return s.demoLinks;
}
function demoLinksFor(id){return demoState().filter(x=>x.a===id||x.b===id)}
function demoOther(link,id){return demoDevice(link.a===id?link.b:link.a)}
function demoCreate(a,b,media){
 if(!demoPair(a,b,media))return {ok:false,message:'Choisissez deux éléments distincts et un support proposé par leurs profils de démonstration.'};
 const links=demoState();
 if(links.some(x=>demoSame(x,a,b,media)))return {ok:false,message:'Cette liaison de démonstration existe déjà.'};
 if(links.length>=120)return {ok:false,message:'Limite de 120 liaisons pédagogiques.'};
 const link={id:diagramId(),a,b,media,on:true};links.push(link);return {ok:true,link};
}
function demoRemove(id){const links=demoState(),i=links.findIndex(l=>l.id===id);if(i<0)return false;links.splice(i,1);return true}
function demoRemoveFor(id){const links=demoState();for(let i=links.length-1;i>=0;i--)if(links[i].a===id||links[i].b===id)links.splice(i,1)}
function demoActivity(id){const m=demoProfile(id);if(!m)return null;const active=demoLinksFor(id).find(l=>l.on&&demoDevice(l.a)&&demoDevice(l.b));return active?{ok:true,link:active,profile:m}:{ok:false,profile:m,message:'Aucune liaison de démonstration activée.'};}
function demoSave(message){renderCanvas();renderInspector();persistPro();if(message)toast(message);}
function demoSVG(tag,attrs,parent){const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;}
function drawDemoLinks(){
 const svg=$('#proWires');if(!svg)return;svg.querySelectorAll('.peripheral-demo-layer').forEach(x=>x.remove());let layer=demoSVG('g',{class:'peripheral-demo-layer','aria-hidden':'true'},svg);
 for(const l of demoState()){
  const a=demoDevice(l.a),b=demoDevice(l.b);if(!a||!b)continue;
  const A=gridPoint(a),B=gridPoint(b),color=l.on?(l.media==='wifi'?'#bd9af5':'#48cad9'):'#718096',mx=(A.x+B.x)*5,my=(A.y+B.y)*3;
  const line=demoSVG('line',{x1:A.x*10,y1:A.y*6,x2:B.x*10,y2:B.y*6,stroke:color,'stroke-width':l.on?2.5:1.4,'stroke-dasharray':l.on&&l.media==='ethernet'?'none':'6 6','stroke-linecap':'round','vector-effect':'non-scaling-stroke',class:'peripheral-demo-wire'},layer);
  demoSVG('title',{},line).textContent=demoMediaLabel(l.media)+' · '+(l.on?'Démo activée':'Démo suspendue');
  const text=demoSVG('text',{x:mx,y:my-6,fill:color,'text-anchor':'middle',class:'peripheral-demo-wire-label'},layer);text.textContent=demoMediaLabel(l.media)+' · démo'+(l.on?'':' ⏸');
 }
}
function demoStatusDots(){
 const ns=$('#proNodes');if(!ns)return;
 for(const o of diagramState().objects){
   const el=ns.querySelector('[data-diagram-object="'+CSS.escape(o.id)+'"]');if(!el)continue;
   const ls=demoLinksFor(o.id),active=ls.some(l=>l.on);
   el.classList.toggle('demo-connected',active);
   const dot=document.createElement('span');dot.className='peripheral-demo-dot '+(active?'active':'');dot.title=active?'Démonstration activée':ls.length?'Démonstration suspendue':'Sans liaison de démonstration';dot.setAttribute('aria-label',dot.title);el.append(dot);el.title+=' · '+dot.title;
 }
}
const demoBaseDraw=diagramDrawLines;
diagramDrawLines=function(){demoBaseDraw();drawDemoLinks()};
const demoBaseObjects=renderDiagramObjects;
renderDiagramObjects=function(){demoBaseObjects();demoStatusDots();const stat=$('#proStats');if(stat&&demoState().length)stat.textContent+=' · '+demoState().length+' liaisons démo';};
function demoPulse(l,id){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const svg=$('#proWires');if(!svg)return;
 const a=demoDevice(id),b=demoOther(l,id);if(!a||!b)return;
 const A=gridPoint(a),B=gridPoint(b),dot=demoSVG('circle',{cx:A.x*10,cy:A.y*6,r:6,fill:'#ffe89a',stroke:'#17263a','stroke-width':2,class:'peripheral-demo-token'},svg);
 for(const [attr,from,to] of [['cx',A.x*10,B.x*10],['cy',A.y*6,B.y*6]]){const anim=demoSVG('animate',{attributeName:attr,from,to,dur:'0.85s',fill:'freeze'},dot);if(typeof anim.beginElement==='function')anim.beginElement();}
 setTimeout(()=>dot.remove(),950);
}
function demoPreview(m){
 const views={
 document:'<div class="demo-paper"><strong>NETLAB · EXEMPLE</strong><i></i><i></i><i></i><small>Document fictif</small></div>',
 camera:'<div class="demo-camera-preview"><svg viewBox="0 0 150 78" role="img" aria-label="Image synthétique de paysage"><rect width="150" height="78" fill="#85c0da"/><circle cx="113" cy="18" r="9" fill="#ffdd8e"/><path d="M0 70L40 22l28 37 23-40 59 51v8H0" fill="#3c6f8f"/><path d="M0 73l48-24 37 24 30-13 35 18H0" fill="#4da37d"/></svg><small>Image générée localement</small></div>',
 phone:'<div class="demo-message">☎ &nbsp; Appel fictif · 00:01</div>',
 message:'<div class="demo-message">✉ &nbsp; Bonjour NetLab !<small>Message témoin local</small></div>',
 modem:'<div class="demo-message">● &nbsp; Activité de démonstration<small>Indicateur fictif, pas de trafic réseau.</small></div>'
 };
 return views[m.preview]||views.message;
}
function renderDemoPanel(o){
 const box=$('#deviceInspector');if(!box||diagramIsGroup(o))return;
 const m=demoProfile(o.id);if(!m)return;
 const panel=document.createElement('section');panel.className='peripheral-demo-panel';
 const targets=diagramPlacementObjects().filter(d=>d.id!==o.id&&m.media.some(media=>demoPair(o.id,d.id,media))),links=demoLinksFor(o.id);
 panel.innerHTML='<div class="demo-panel-heading"><h4>Liaisons de démonstration</h4><span class="tag">Atelier local</span></div><p class="demo-small">Supports du profil : '+m.media.map(demoMediaLabel).join(' / ')+'. Les liens et activités ci-dessous sont fictifs et ne vérifient ni ports, ni association, ni connectivité IP.</p>'
 +'<form id="demoConnection" class="pro-config-form"><label>Équipement associé<select name="peer"><option value="">Choisir un équipement…</option>'+targets.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+'</option>').join('')+'</select></label><label>Support<select name="media">'+m.media.map(x=>'<option value="'+x+'">'+demoMediaLabel(x)+'</option>').join('')+'</select></label><button class="btn primary" type="submit" '+(!targets.length?'disabled':'')+'>+ Ajouter la liaison démo</button></form>'
 +(!targets.length?'<p class="demo-small">Ajoutez un second élément au laboratoire pour créer une liaison.</p>':'')
 +'<div class="demo-link-list">'+(links.length?links.map(l=>'<article class="demo-link-card"><div><strong>'+esc(demoOther(l,o.id)?.name||'Élément absent')+'</strong><small>'+demoMediaLabel(l.media)+' · '+(l.on?'Activée pour la démo':'Suspendue')+'</small></div><span class="demo-indicator '+(l.on?'on':'')+'"></span><div class="button-row"><button type="button" class="btn" data-demo-toggle="'+esc(l.id)+'">'+(l.on?'Suspendre':'Activer')+'</button><button type="button" class="btn danger" data-demo-delete="'+esc(l.id)+'">Retirer</button></div></article>').join(''):'<p class="demo-small">Aucune liaison de démonstration.</p>')+'</div>'
 +'<div class="demo-action"><h4>Activité du périphérique</h4><button type="button" class="btn primary" id="runPeripheralDemo">'+esc(m.action)+'</button><div id="peripheralDemoResult" role="status" aria-live="polite"><p class="demo-small">Aucun essai lancé.</p></div></div>';
 const body=box.querySelector('.diagram-inspector')||box;
 const labels=body.querySelector('.diagram-label-panel');
 if(labels)body.insertBefore(panel,labels);else body.append(panel);
 if(!o.target){const legacy=body.querySelector('[name="target"]')?.closest('label');if(legacy){if(legacy.nextElementSibling?.tagName==='SMALL')legacy.nextElementSibling.hidden=true;legacy.hidden=true;}}
 const form=panel.querySelector('form'),peer=form.elements.peer,media=form.elements.media;
 let sync=()=>{for(const opt of media.options)opt.disabled=!!peer.value&&!demoPair(o.id,peer.value,opt.value);if(media.selectedOptions[0]?.disabled)media.value=Array.from(media.options).find(x=>!x.disabled)?.value||'';};
 peer.onchange=sync;
 if(pro.demoPrefill?.id===o.id&&targets.some(d=>d.id===pro.demoPrefill.peer))peer.value=pro.demoPrefill.peer;
 sync();
 form.onsubmit=e=>{e.preventDefault();const r=demoCreate(o.id,peer.value,media.value);if(!r.ok)return toast(r.message);pro.demoPrefill=null;demoSave('Liaison '+demoMediaLabel(r.link.media)+' de démonstration ajoutée.');};
 panel.querySelectorAll('[data-demo-toggle]').forEach(btn=>btn.onclick=()=>{const link=demoState().find(x=>x.id===btn.dataset.demoToggle);if(link){link.on=!link.on;demoSave(link.on?'Liaison de démonstration activée.':'Liaison de démonstration suspendue.');}});
 panel.querySelectorAll('[data-demo-delete]').forEach(btn=>btn.onclick=()=>{if(demoRemove(btn.dataset.demoDelete))demoSave('Liaison de démonstration retirée.');});
 panel.querySelector('#runPeripheralDemo').onclick=()=>{const r=demoActivity(o.id),result=panel.querySelector('#peripheralDemoResult');if(!r?.ok){result.innerHTML='<p class="demo-result disabled">'+esc(r?.message||'Démonstration indisponible.')+'</p>';return;}result.innerHTML='<p class="demo-result success">'+esc(r.profile.done)+'</p>'+demoPreview(r.profile)+'<small class="demo-small">Exemple synthétique : ce résultat n’atteste d’aucun échange réseau.</small>';demoPulse(r.link,o.id);};
}
const demoBaseInspector=renderDiagramInspector;
renderDiagramInspector=function(o){demoBaseInspector(o);renderDemoPanel(o)};
const demoBaseRemoveObject=removeDiagram;
removeDiagram=function(o){if(o&&!diagramIsGroup(o))demoRemoveFor(o.id);return demoBaseRemoveObject(o)};
const demoBaseRemoveDevice=removeDevice;
removeDevice=function(id){demoRemoveFor(id);return demoBaseRemoveDevice(id)};
const demoBasePalette=renderModels;
renderModels=function(){demoBasePalette();for(const b of $('#modelList')?.querySelectorAll('[data-diagram-model]')||[]){const p=PERIPHERAL_DEMOS[b.dataset.diagramModel];if(p)b.querySelector('small').textContent=p.media.map(demoMediaLabel).join(' / ')+' · démo';}};

// When the learner clicks a peripheral with the existing cable selector, open
// the demonstration inspector and (if chosen) preselect the visual peer.
// The real cable tool is never given a demonstration-object ID.
const demoBaseSelectDiagram=selectDiagram;
selectDiagram=function(id){
 const mode=pro.tool,peer=pro.wireStart,o=diagramState().objects.find(d=>d.id===id);
 if(o&&['wire','auto-wire'].includes(mode)){
  pro.demoPrefill={id,peer:peer&&demoDevice(peer)?peer:''};
  demoBaseSelectDiagram(id);
  toast('Périphérique : choisissez Ethernet ou Wi-Fi dans Liaisons de démonstration.');
  return;
 }
 if(pro.demoPrefill?.id!==id)pro.demoPrefill=null;
 return demoBaseSelectDiagram(id);
};
