/* NetLab — matériel illustratif et annotations de schéma.
   Les périphériques ont un atelier de démonstration indépendant du moteur IOS. */
const DIAGRAM_CATALOG = [
 {id:'printer',name:'Imprimante réseau',prefix:'IMP',kind:'peripheral',icon:'printer',desc:'Imprimante partagée : représente un point de service d’impression dans un bureau.'},
 {id:'printer-wifi',name:'Imprimante Wi-Fi',prefix:'IMW',kind:'peripheral',icon:'wifi-printer',desc:'Imprimante sans fil : représente un périphérique d’impression mobile.'},
 {id:'scanner',name:'Scanner / multifonction',prefix:'SCAN',kind:'peripheral',icon:'scanner',desc:'Périphérique de numérisation de documents.'},
 {id:'nas',name:'Serveur NAS',prefix:'NAS',kind:'peripheral',icon:'nas',desc:'Équipement de stockage partagé. Le symbole représente un service de fichiers.'},
 {id:'phone',name:'Téléphone IP',prefix:'TEL',kind:'peripheral',icon:'phone',desc:'Terminal de téléphonie sur réseau informatique.'},
 {id:'camera',name:'Caméra IP',prefix:'CAM',kind:'peripheral',icon:'camera',desc:'Caméra connectée représentée dans le plan des locaux.'},
 {id:'laptop',name:'Ordinateur portable',prefix:'LAP',kind:'peripheral',icon:'laptop',desc:'Poste de travail mobile représenté dans une topologie.'},
 {id:'tablet',name:'Tablette',prefix:'TAB',kind:'peripheral',icon:'tablet',desc:'Terminal tactile mobile utilisé pour représenter les appareils des utilisateurs.'},
 {id:'dsl-router',name:'Modem-routeur ADSL',prefix:'MR',kind:'access',icon:'modem',desc:'Équipement combiné : modem et fonctions de routeur. Distinct du modem-pont simulé. Ce profil possède une démonstration interactive, sans émulation du routage.'}
];
const diagramProfile=id=>DIAGRAM_CATALOG.find(x=>x.id===id);
const DIAGRAM_ICONS={
 printer:'<path d="M7 8V3h10v5M7 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-3"/><path d="M7 14h10v7H7zM17 11h2"/>',
 'wifi-printer':'<path d="M7 10h10v3m-9 8h8v-5H8zM8 18H4V12h16v6h-4"/><path d="M3 5a14 14 0 0 1 18 0M7 8a8 8 0 0 1 10 0"/>',
 scanner:'<path d="M4 14l3-7h10l3 7M2 14h20v6H2zM6 17h3m5 0h5"/>',
 nas:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M6 7h.1M12 7h.1M18 7h.1M6 17h.1M12 17h.1M18 17h.1"/>',
 phone:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M6 7c1 5 4 8 9 9l2-3-3-2-2 2-3-3 1-2-2-2z"/>',
 camera:'<rect x="2" y="5" width="15" height="12" rx="3"/><circle cx="9.5" cy="11" r="3"/><path d="M17 9l5-3v10l-5-3M9 17v4m-4 0h8"/>',
 laptop:'<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M4 16l-3 4h22l-3-4M9 18h6"/>',
 tablet:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 5h6m-4 14h2"/>',
 modem:'<rect x="2" y="8" width="20" height="12" rx="3"/><path d="M5 8V3m14 5V3M6 15h.1M10 15h.1M14 15h.1m4-2v4"/>'
};
function diagramIcon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(DIAGRAM_ICONS[k]||DIAGRAM_ICONS.printer)+'</svg>'}
const diagramSeen=new WeakSet();
const diagramNum=(v,f,min,max)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):f;
const diagramColor=v=>/^#[\da-f]{6}$/i.test(v||'')?v:'#36a9e4';
const diagramName=(v,f='')=>typeof v==='string'?(v.trim().slice(0,70)||f):f;
function diagramState(){
 if(!diagramSeen.has(lab)){
   const raw=lab.diagram&&typeof lab.diagram==='object'?lab.diagram:{},seen=new Set();
   const idOK=x=>typeof x==='string'&&/^diagram-[a-z0-9-]{1,64}$/i.test(x)&&!seen.has(x)&&!!seen.add(x);
   const objects=(Array.isArray(raw.objects)?raw.objects:[]).slice(0,40).filter(x=>x&&diagramProfile(x.model)&&idOK(x.id)).map(x=>({id:x.id,model:x.model,name:diagramName(x.name,diagramProfile(x.model).name),x:diagramNum(x.x,50,-5000,5000),y:diagramNum(x.y,50,-5000,5000),target:typeof x.target==='string'?x.target:''}));
   const groups=(Array.isArray(raw.groups)?raw.groups:[]).slice(0,20).filter(x=>x&&idOK(x.id)).map(x=>({id:x.id,name:diagramName(x.name,'Zone'),x:diagramNum(x.x,10,-5000,5000),y:diagramNum(x.y,10,-5000,5000),w:diagramNum(x.w,40,10,300),h:diagramNum(x.h,35,10,300),color:diagramColor(x.color),opacity:diagramNum(x.opacity,18,5,65)}));
   const labels={};const validIds=new Set([...lab.devices,...objects].map(x=>x.id));
   if(raw.labels&&typeof raw.labels==='object')for(const [id,v] of Object.entries(raw.labels))if(validIds.has(id)&&typeof v==='string'&&v.trim())labels[id]=v.trim().slice(0,120);
   lab.diagram={objects,groups,labels,demoLinks:Array.isArray(raw.demoLinks)?raw.demoLinks.slice(0,120):[]};diagramSeen.add(lab);
 }
 return lab.diagram;
}
function diagramPlacementObjects(){return [...lab.devices,...diagramState().objects]}
function diagramWorldObjects(){return [...diagramPlacementObjects(),...diagramState().groups.flatMap(g=>[{x:g.x,y:g.y},{x:g.x+g.w,y:g.y+g.h}])]}
const diagramId=()=> 'diagram-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
function selectedDiagram(){const s=diagramState(),id=pro.diagramSelection;return s.objects.find(o=>o.id===id)||s.groups.find(o=>o.id===id)||null}
const diagramIsGroup=o=>!!o&&Object.hasOwn(o,'w');
function selectDiagram(id){pro.diagramSelection=id;lab.selected=null;pro.selectedLink=null;pro.wireStart=null;pro.tool='select';renderCanvas();renderInspector();renderConsole();}
function addDiagramObject(id,position){
 const s=diagramState(),m=diagramProfile(id);if(!m)return;if(s.objects.length>=40)return toast('40 périphériques pédagogiques maximum.');
 let i=1;while(diagramPlacementObjects().some(x=>x.name===m.prefix+i))i++;
 const p=position||suggestGridPlacement(),o={id:diagramId(),model:id,name:m.prefix+i,x:p.x,y:p.y,target:''};s.objects.push(o);selectDiagram(o.id);persistPro();toast(m.name+' ajouté au schéma.');
}
function addDiagramGroup(){
 const s=diagramState();if(s.groups.length>=20)return toast('20 zones maximum.');
 const p=suggestGridPlacement(),g={id:diagramId(),name:'Réseau '+String.fromCharCode(65+s.groups.length),x:p.x-20,y:p.y-17.5,w:40,h:35,color:['#ee5465','#3b82f6','#19b98c','#d5a03b'][s.groups.length%4],opacity:18};
 s.groups.push(g);selectDiagram(g.id);persistPro();toast('Zone ajoutée. Modifiez son titre, sa couleur ou ses dimensions.');
}
function removeDiagram(o){const s=diagramState();if(diagramIsGroup(o))s.groups=s.groups.filter(x=>x.id!==o.id);else{s.objects=s.objects.filter(x=>x.id!==o.id);delete s.labels[o.id];}pro.diagramSelection=null;renderCanvas();renderInspector();renderConsole();persistPro();toast('Élément de schéma supprimé. Annuler pour restaurer.')}
function diagramRGBA(color,a){const n=parseInt(diagramColor(color).slice(1),16);return 'rgba('+[(n>>16)&255,(n>>8)&255,n&255,a/100].join(',')+')'}
function diagramSetPosition(el,x){const p=gridPoint(x);el.style.left=p.x+'%';el.style.top=p.y+'%';}
function diagramDrawGroup(el,g){const a=gridPoint(g),b=gridPoint({x:g.x+g.w,y:g.y+g.h});el.style.left=a.x+'%';el.style.top=a.y+'%';el.style.width=(b.x-a.x)+'%';el.style.height=(b.y-a.y)+'%';el.style.setProperty('--zone-color',g.color);const n=parseInt(g.color.slice(1),16),light=((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000;el.style.setProperty('--zone-text',light>135?'#081522':'#ffffff');el.style.backgroundColor=diagramRGBA(g.color,g.opacity);}
function diagramDrag(e,o,el,group=false,resize=false){
 if(e.button!==0)return;e.stopPropagation();e.preventDefault();
 const start={x:e.clientX,y:e.clientY},orig={x:o.x,y:o.y,w:o.w,h:o.h},p0=gridWorldFromClient(start.x,start.y);let moved=false;
 const move=ev=>{if(ev.pointerId!==e.pointerId)return;const p=gridWorldFromClient(ev.clientX,ev.clientY);if(!moved&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)<4)return;moved=true;
  if(resize){o.w=diagramNum(orig.w+p.x-p0.x,40,10,300);o.h=diagramNum(orig.h+p.y-p0.y,35,10,300);}
  else{o.x=orig.x+p.x-p0.x;o.y=orig.y+p.y-p0.y;}
  if(group)diagramDrawGroup(el,o);else{diagramSetPosition(el,o);diagramDrawLines();}
 };
 const finish=ev=>{if(ev.pointerId!==e.pointerId)return;window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',finish);window.removeEventListener('pointercancel',finish);selectDiagram(o.id);if(moved)persistPro();};
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',finish);window.addEventListener('pointercancel',finish);
}
function diagramDrawLines(){const svg=$('#proWires');if(!svg)return;svg.querySelectorAll('.diagram-association').forEach(x=>x.remove());for(const o of diagramState().objects){const target=lab.devices.find(d=>d.id===o.target);if(!target)continue;const A=gridPoint(o),B=gridPoint(target),l=document.createElementNS('http://www.w3.org/2000/svg','line');for(const [k,v] of Object.entries({x1:A.x*10,y1:A.y*6,x2:B.x*10,y2:B.y*6,stroke:'#91bad5','stroke-dasharray':'5 6','stroke-width':2,'vector-effect':'non-scaling-stroke',class:'diagram-association','aria-label':'Association graphique uniquement'}))l.setAttribute(k,v);svg.append(l);}}
function diagramAttachLabel(node,id){const label=diagramState().labels[id];if(!node||!label)return;let tag=document.createElement('span');tag.className='diagram-attached-label';tag.textContent=label;tag.title=label;node.append(tag);}
function renderDiagramObjects(){
 const ns=$('#proNodes'),board=$('#proBoard');if(!ns||!board)return;
 const s=diagramState();if(lab.selected||pro.selectedLink)pro.diagramSelection=null;
 let layer=$('#diagramGroups');if(!layer){layer=document.createElement('div');layer.id='diagramGroups';layer.className='diagram-groups';board.prepend(layer);}
 layer.replaceChildren();for(const g of s.groups){const el=document.createElement('div');el.className='diagram-zone'+(g.id===pro.diagramSelection?' selected':'');el.dataset.zone=g.id;el.innerHTML='<button type="button" class="diagram-zone-title">'+esc(g.name)+'</button><button type="button" class="diagram-zone-resize" title="Redimensionner" aria-label="Redimensionner la zone">↘</button>';diagramDrawGroup(el,g);el.firstChild.onpointerdown=e=>diagramDrag(e,g,el,true,false);el.lastChild.onpointerdown=e=>diagramDrag(e,g,el,true,true);el.firstChild.onclick=()=>selectDiagram(g.id);layer.append(el);}
 if(s.objects.length||s.groups.length)ns.querySelector('.pro-empty-canvas')?.remove();
 for(const d of lab.devices)diagramAttachLabel(ns.querySelector('[data-device="'+CSS.escape(d.id)+'"]'),d.id);
 for(const o of s.objects){const m=diagramProfile(o.model),el=document.createElement('button');el.type='button';el.className='pro-device diagram-object'+(o.id===pro.diagramSelection?' selected':'');el.dataset.diagramObject=o.id;el.title=m.name+' · atelier périphérique';el.setAttribute('aria-label',o.name+' · '+m.name+' · atelier périphérique');el.innerHTML='<div class="pro-device-hardware diagram-object-icon">'+diagramIcon(m.icon)+'</div><strong>'+esc(o.name)+'</strong><small>'+esc(m.name)+'</small>';diagramSetPosition(el,o);diagramAttachLabel(el,o.id);el.onpointerdown=e=>diagramDrag(e,o,el);el.onclick=()=>selectDiagram(o.id);ns.append(el);}
 diagramDrawLines();
 const stat=$('#proStats');if(stat&&(s.objects.length||s.groups.length))stat.textContent+=' · '+s.objects.length+' périphériques · '+s.groups.length+' zones';
}
function diagramLabelPanel(box,id){
 const panel=document.createElement('section');panel.className='diagram-label-panel';panel.innerHTML='<h4>Étiquette de schéma</h4><p>Ce texte suit automatiquement l’équipement lors de ses déplacements.</p><form class="diagram-label-form"><textarea rows="2" maxlength="120" placeholder="Ex. Bureau accueil, réseau A" aria-label="Texte attaché">'+esc(diagramState().labels[id]||'')+'</textarea><div class="button-row"><button class="btn primary" type="submit">Enregistrer le texte</button><button class="btn" type="button" data-clear-label>Effacer</button></div></form>';box.append(panel);
 const save=val=>{const s=diagramState();if(val.trim())s.labels[id]=val.trim().slice(0,120);else delete s.labels[id];renderCanvas();persistPro();toast('Étiquette mise à jour.');};
 panel.querySelector('form').onsubmit=e=>{e.preventDefault();save(panel.querySelector('textarea').value);};
 panel.querySelector('[data-clear-label]').onclick=()=>{panel.querySelector('textarea').value='';save('')};
}
function renderDiagramInspector(o){
 const box=$('#deviceInspector');if(!box)return;$('#selectedBadge').textContent=o.name;
 const group=diagramIsGroup(o),m=diagramProfile(o.model);
 box.innerHTML='<div class="pro-inspector-body diagram-inspector"><div class="pro-device-info"><div class="pro-mini diagram-object-icon">'+(group?'▧':diagramIcon(m.icon))+'</div><div><h3>'+esc(o.name)+'</h3><p>'+esc(group?'Zone de présentation indépendante du réseau':m.name+' · atelier interactif')+'</p></div></div><p class="lab-notice">'+esc(group?'Déplacez la zone par son titre ou redimensionnez-la par son coin. Elle n’altère aucun réseau.':m.desc+' Les liaisons de démonstration sont indépendantes du moteur IOS.')+'</p><form id="diagramEdit" class="pro-config-form"><label>'+ (group?'Titre de la zone':'Nom de l’objet')+'<input name="title" maxlength="70" required value="'+esc(o.name)+'"></label>'+(group?'<div class="pro-form-grid"><label>Couleur<input name="color" type="color" value="'+o.color+'"></label><label>Opacité <output id="zoneOpacityValue">'+o.opacity+' %</output><input name="opacity" type="range" min="5" max="65" value="'+o.opacity+'"></label><label>Largeur (unités)<input name="width" type="number" min="10" max="300" value="'+Math.round(o.w)+'"></label><label>Hauteur (unités)<input name="height" type="number" min="10" max="300" value="'+Math.round(o.h)+'"></label></div>':'<label>Ancienne association de schéma (facultative)<select name="target"><option value="">Aucune</option>'+lab.devices.map(d=>'<option value="'+esc(d.id)+'" '+(o.target===d.id?'selected':'')+'>'+esc(d.name)+'</option>').join('')+'</select></label><small>Utilisez le panneau Liaisons de démonstration pour les nouveaux essais.</small>')+'<div class="button-row"><button class="btn primary" type="submit">Appliquer</button><button class="btn danger" type="button" id="diagramRemove">Supprimer</button></div></form></div>';
 const f=$('#diagramEdit');if(group)f.elements.opacity.oninput=()=>{$('#zoneOpacityValue').textContent=f.elements.opacity.value+' %';};f.onsubmit=e=>{e.preventDefault();o.name=diagramName(f.elements.title.value,o.name);if(group){o.color=diagramColor(f.elements.color.value);o.opacity=diagramNum(f.elements.opacity.value,18,5,65);o.w=diagramNum(f.elements.width.value,40,10,300);o.h=diagramNum(f.elements.height.value,35,10,300);}else{o.target=lab.devices.some(d=>d.id===f.elements.target.value)?f.elements.target.value:'';}renderCanvas();renderInspector();persistPro();toast('Modifications enregistrées.');};$('#diagramRemove').onclick=()=>removeDiagram(o);if(!group)diagramLabelPanel(box.firstChild,o.id);
}
const diagramBaseInspector=renderInspector;
renderInspector=function(){const o=selectedDiagram();if(o&&!lab.selected&&!pro.selectedLink)return renderDiagramInspector(o);diagramBaseInspector();const d=currentDevice();if(d&&$('#deviceInspector')&&!pro.selectedLink)diagramLabelPanel($('#deviceInspector'),d.id);};
const diagramRemoveBase=removeSelection;
removeSelection=function(){const o=selectedDiagram();if(o&&!lab.selected&&!pro.selectedLink)return removeDiagram(o);return diagramRemoveBase();};
const diagramBaseRemoveDevice=removeDevice;
removeDevice=function(id){const s=diagramState();delete s.labels[id];for(const o of s.objects)if(o.target===id)o.target='';return diagramBaseRemoveDevice(id);};
const diagramBaseSelect=selectNode;
selectNode=function(id){pro.diagramSelection=null;if(pro.tool==='pdu'&&isAccessModem(device(lab,id))){pro.tool='select';pro.wireStart=null;diagramBaseSelect(id);return toast('Ce modem-pont représente un accès, pas un terminal ICMP.');}return diagramBaseSelect(id);};
const diagramBaseMarkup=labPage;
labPage=function(){return diagramBaseMarkup().replace('<input id="modelSearch"','<div class="diagram-palette-controls"><button class="btn" id="addDiagramZone">+ Zone colorée</button></div><input id="modelSearch"').replace('<button data-cat="access">Modems / ONT</button>','<button data-cat="access">Modems / ONT</button><button data-cat="diagram">Périphériques</button>').replace(MODELS.length+' profils',MODELS.length+' profils + '+DIAGRAM_CATALOG.length+' périphériques');};
const diagramBaseModels=renderModels;
renderModels=function(){
 diagramBaseModels();const list=$('#modelList');if(!list)return;const q=($('#modelSearch')?.value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const found=DIAGRAM_CATALOG.filter(m=>(pro.filter==='all'||pro.filter==='diagram'&&m.kind==='peripheral'||pro.filter==='access'&&m.kind==='access')&&(m.name+' '+m.desc).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q));
 if(found.length)list.querySelector('.lab-notice')?.remove();if(pro.filter==='diagram'||found.length){const banner=document.createElement('div');banner.className='diagram-catalog-caption';banner.textContent='Périphériques • atelier interactif';list.append(banner);}
 for(const m of found){const b=document.createElement('button');b.type='button';b.className='pro-model diagram-model';b.dataset.diagramModel=m.id;b.title=m.desc;b.innerHTML='<div class="pro-mini diagram-object-icon">'+diagramIcon(m.icon)+'</div><span><strong>'+esc(m.name)+'</strong><small>Démo de périphérique</small></span><b>+</b>';b.onclick=()=>addDiagramObject(m.id);b.draggable=true;b.ondragstart=e=>{e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('application/x-netlab-diagram',m.id)};list.append(b);}
};
const diagramBaseAdd=addModel;addModel=function(...args){pro.diagramSelection=null;return diagramBaseAdd(...args);};
// Présentation exacte des fonctions du terminal d'accès; aucun changement du moteur.
for(const m of MODELS){if(['adsl-modem','access-modem','ont-gpon','ont-xgs'].includes(m.id)){m.name=m.name.replace(' (TP)','')+' · pont';m.description+=' Profil pont : pas d’interface IP terminale simulée.';}}
const diagramBaseModelsOptions=optionModels;
optionModels=function(type,selected){if(type!=='switch')return diagramBaseModelsOptions(type,selected);const isBridge=isAccessModem({model:selected});return MODELS.filter(m=>m.type===type&&isAccessModem({model:m.id})===isBridge).map(m=>'<option value="'+esc(m.id)+'" '+(m.id===selected?'selected':'')+'>'+esc(m.name)+'</option>').join('');};
const diagramBasePorts=renderPorts;
renderPorts=function(d){if(!isAccessModem(d))return diagramBasePorts(d);
 const tab=$('#inspectTab'),ports=Object.values(d.interfaces);tab.innerHTML='<div class="lab-notice"><strong>Mode pont (Bridge)</strong><p>Ce terminal représente la liaison d’accès. Il ne simule pas les fonctions d’un modem-routeur et n’est pas une destination IP.</p></div><div class="diagram-port-list">'+ports.map(p=>'<article><div><strong>'+esc(portShort(p))+'</strong><small>'+esc(PORT_MEDIA[portMedia(p)]?.label||'Interface')+'</small></div><span class="tag">'+esc(portDesc(d,p).state)+'</span></article>').join('')+'</div><p class="lab-notice">Les ports du pont sont présentés comme des interfaces physiques, sans réglages VLAN ou IPv4 dans cette vue. Sélectionnez un câble du dessin pour voir sa fiche.</p>';};
const diagramBaseNetwork=renderNetworkConfig;
renderNetworkConfig=function(d){if(!isAccessModem(d))return diagramBaseNetwork(d);$('#inspectTab').innerHTML='<div class="lab-notice"><strong>Adresse IPv4 : non applicable au profil pont</strong><p>Le modem ou l’ONT représenté dans ce laboratoire est un terminal d’accès. Le modem-routeur est une autre catégorie d’équipement. Aucun champ d’adressage n’est proposé ici.</p></div><p class="lab-notice">Ce profil pédagogique peut être présent dans la topologie sans être choisi comme source ou destination IP.</p>';};
const diagramBaseConsole=renderConsole;
renderConsole=function(){diagramBaseConsole();const d=currentDevice(),o=selectedDiagram(),blocked=!!o||isAccessModem(d);for(const id of ['helpTerm','multiCfg','clearTerm'])if($('#'+id))$('#'+id).disabled=blocked||!d;if($('#termForm button[type=submit]'))$('#termForm button[type=submit]').disabled=blocked||!d;if(!blocked)return;$('#termTitle').textContent=o?'Atelier · '+o.name:'Fiche · '+d.name;$('#terminalInput').disabled=true;$('#terminalInput').value='';$('#termPrompt').textContent='—';$('#termHelp').textContent=o?'Démo de périphérique, sans console IOS.':'Profil pont : pas de console IOS simulée.';$('#terminalLog').textContent=o?'Utilisez l’inspecteur pour les liaisons et activités de démonstration.':'Ce terminal d’accès est représenté en mode pont.';};
const diagramBaseSubmit=submitPro;
submitPro=function(...args){if(selectedDiagram()||isAccessModem(currentDevice()))return;return diagramBaseSubmit(...args);};
const diagramBaseCli=renderCli;
renderCli=function(){diagramBaseCli();if(selectedDiagram()||isAccessModem(currentDevice())){const sel=$('#cliChoice');if(sel){sel.innerHTML='<option>Non applicable à cet équipement</option>';sel.disabled=true;}if($('#cliAll'))$('#cliAll').disabled=true;if($('#cliDetails'))$('#cliDetails').hidden=true;}};
const diagramBasePing=refreshPingOptions;
refreshPingOptions=function(){
 diagramBasePing();const a=$('#pingSource'),b=$('#pingDest');if(!a||!b)return;let before=b.value;
 for(const select of [a,b])for(const opt of Array.from(select.options))if(isAccessModem(device(lab,opt.value)))opt.remove();
 const available=Array.from(a.options).filter(x=>x.value);if(!available.length){a.innerHTML='<option value="">Aucun terminal IP</option>';b.innerHTML=a.innerHTML;$('#pingIP').value='';}
 else{if(!a.value)a.value=available[0].value;if(!b.value||b.value===a.value)b.value=available.find(o=>o.value!==a.value)?.value||'';if(before!==b.value)updateDestination();}
 if(!a.value||!b.value||a.value===b.value){if($('#sendPing'))$('#sendPing').disabled=true;if($('#quickPing'))$('#quickPing').disabled=true;}
};
const diagramBaseInit=initLab;
initLab=function(){
 diagramBaseInit();diagramState();$('#addDiagramZone').onclick=addDiagramGroup;
 const v=$('#proCanvas');v.addEventListener('dragover',e=>{if(Array.from(e.dataTransfer.types).includes('application/x-netlab-diagram')){e.preventDefault();e.dataTransfer.dropEffect='copy';v.classList.add('drop-target')}});
 v.addEventListener('drop',e=>{const id=e.dataTransfer.getData('application/x-netlab-diagram');if(!diagramProfile(id))return;e.preventDefault();v.classList.remove('drop-target');addDiagramObject(id,gridWorldFromClient(e.clientX,e.clientY));});
 $('#pingSource').onchange=()=>{const a=$('#pingSource'),b=$('#pingDest');if(a.value===b.value)b.value=Array.from(b.options).find(o=>o.value&&o.value!==a.value)?.value||'';updateDestination();};
 const note=document.createElement('p');note.className='diagram-mode-note';note.textContent='Les zones et étiquettes organisent le schéma. Les périphériques proposent un atelier de démonstration indépendant.';$('.diagram-palette-controls').append(note);
 renderCanvas();renderInspector();renderConsole();
};
