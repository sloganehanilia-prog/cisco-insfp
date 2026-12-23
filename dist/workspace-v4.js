/* Atelier V4 — assistant IOS, espace de travail adaptable et navigation tactile. */
const PC_CLI=[
{cmd:'ipconfig',shortcut:'ipconfig',mode:'Console PC',why:'Afficher les paramètres IPv4 du terminal.',example:'ipconfig',live:true},
{cmd:'ip <adresse> <masque> [passerelle]',shortcut:'ip',mode:'Console PC',why:'Attribuer manuellement les paramètres IPv4 au terminal virtuel.',example:'ip 192.168.10.10 255.255.255.0 192.168.10.1',live:true},
{cmd:'ipconfig /renew',shortcut:'dhcp',mode:'Console PC',why:'Demander ou renouveler un bail DHCP dans le réseau virtuel.',example:'ipconfig /renew',live:true},
{cmd:'ipconfig /release',shortcut:'ipconfig /release',mode:'Console PC',why:'Libérer le bail DHCP local.',example:'ipconfig /release',live:true},
{cmd:'ping <IP>',shortcut:'ping <IP>',mode:'Console PC',why:'Tester la connectivité IPv4 aller-retour et afficher la trace ICMP.',example:'ping 192.168.10.11',live:true},
{cmd:'tracert <IP>',shortcut:'tracert <IP>',mode:'Console PC',why:'Afficher le chemin de routage virtuel vers une destination.',example:'tracert 192.168.10.11',live:true},
{cmd:'help',shortcut:'help',mode:'Console PC',why:'Afficher les commandes de ce terminal.',example:'help',live:true}
].map((c,i)=>({...c,id:'pc-v4-'+i,module:'pc',level:'beginner'}));
PC_CLI.push(...SERVICE_CLI);
const workspaceMarkupV3=labPage;
labPage=function(){let html=workspaceMarkupV3();return html
 .replace('<div class="pro-workbench">','<div class="lab-workspace" id="labWorkspace"><div class="workspace-bar"><div class="workspace-label"><span class="workspace-dot"></span><strong>Espace de travail</strong><small>Topologie + interfaces + console</small></div><div class="workspace-jumps"><button class="btn" id="jumpGraph">Topologie</button><button class="btn" id="jumpInspector">Interfaces</button><button class="btn" id="jumpConsole">Console IOS</button><button class="btn primary" id="workspaceFull" aria-pressed="false">⛶ Plein écran</button></div></div><div class="workspace-main"><div class="workspace-graph"><div class="pro-workbench">')
 .replace('<div class="pro-panels">','</div><div class="pro-panels">')
 .replace('<section class="panel pro-audit">','</div><div class="workspace-extras"><section class="panel pro-audit">')
 .replace('<dialog id="proLinkDialog"','</div><dialog id="proLinkDialog"')
 .replace('<div class="pro-board" id="proBoard">','<div class="pro-stage" id="proStage"><div class="pro-board" id="proBoard">')
 .replace('<div class="pro-grid-caption">','</div><div class="pro-grid-caption">')
 .replace('<button class="iconbtn" id="fitCanvas"','<button class="iconbtn" id="fitView" title="Ajuster la vue" aria-label="Ajuster la vue">Ajuster</button><button class="iconbtn" id="fitCanvas"')
 .replace('>GLISSER POUR DÉPLACER · CLIQUER POUR CONFIGURER<','>Glisser le fond pour naviguer · Ctrl + molette ou pincement pour zoomer<')
 .replace('<div id="termHelp" class="term-help"></div></div></section>', '<div id="termHelp" class="term-help"></div></div><section class="cli-assistant" id="cliAssistant" aria-label="Aide aux commandes"><div class="cli-assistant-head"><label for="cliChoice">Commandes disponibles</label><label class="cli-toggle"><input type="checkbox" id="cliAll"> Tout afficher</label></div><select id="cliChoice" aria-label="Choisir une commande"><option value="">Choisir une commande…</option></select><div id="cliDetails" class="cli-details" hidden></div></section><section id="serviceExchange" class="service-exchange" hidden></section></section>')
 +'</div>'};
function curMode(d){return !d?'none':d.type==='pc'?'pc':d.mode}
function commandApplicable(c,d){if(!d||!c.live)return false;if(/^(ip nat|show ip nat|clear ip nat|access-list 1)/.test(c.cmd)&&(d.type!=='router'||isWanCloud(d)))return false;if(c.labIOS)return d.type!=='pc'&&d.mode==='priv';if(c.serverOnly)return isLabServer(d);if(d.type==='pc')return c.module==='pc';if(c.module==='pc')return false;
 let m=d.mode,conf=allConf.split(' ').includes(m),p=d.interfaces[d.current]||d.interfaces[pro.port],cmd=c.cmd;
 if(cmd==='?'||cmd==='exit')return true;if(cmd==='enable')return ['user','priv'].includes(m);if(cmd==='end'||cmd.startsWith('do '))return conf;
 if(['show clock','show version','show history','ping <IP>','traceroute <IP>'].includes(cmd))return ['user','priv'].includes(m);
 if(c.mode.includes('Privilégié')||c.mode==='EXEC')return m==='priv'||(conf&&cmd.startsWith('show '));
 if(c.mode==='Globale'){if(/^vlan |^no vlan |^interface vlan/.test(cmd)&&d.type!=='switch')return false;if(/ip dhcp (pool|excluded-address)|no ip dhcp/.test(cmd)&&d.type==='switch'&&!mdl(d.model).layer3)return false;if(cmd==='ip routing'&&d.type==='switch'&&!mdl(d.model).layer3)return false;return conf;}
 if(c.mode==='VLAN')return m==='vlan';if(c.mode==='Pool DHCP')return m==='dhcp';
 if(c.mode.startsWith('Interface')){if(!['int','range'].includes(m))return false;if(c.mode.includes('L2')&&(d.type!=='switch'||(p?.mode==='routed'&&!cmd.startsWith('switchport')&&m!=='range')))return false;if(c.mode.includes('L3')&&p?.mode==='access'&&!cmd.startsWith('no switchport')&&m!=='range')return false;if(cmd.startsWith('switchport')&&d.type!=='switch')return false;return true}
 return false;
}
function cmdListFor(d){return d?.type==='pc'?[...PC_CLI.filter(c=>!c.labIOS&&(!c.serverOnly||isLabServer(d))),...COMMANDS]:[...COMMANDS,...SERVICE_CLI.filter(c=>c.labIOS)]}
function literalExample(c,d){let ex=c.example.split('\n').filter(Boolean).at(-1)||c.cmd;
 ex=ex.replace(/^[A-Za-z0-9_-]+(?:\([^)]*\))?[>#]\s*/,'');
 let ports=d?Object.values(d.interfaces).filter(p=>!p.management&&!p.name.startsWith('vlan')):[],picked=ports.find(p=>p.name===d?.current)||ports.find(p=>p.name===pro.port)||ports[0];
 if(c.cmd==='interface <type/numéro>'&&picked)ex='interface '+picked.name;
 if(c.cmd==='interface range <plage>'&&ports.length){let p=ports.find(x=>{let m=x.name.match(/^(.*?)(\d+)$/);return m&&d.interfaces[m[1]+(+m[2]+1)]})||ports[0],m=p.name.match(/^(.*?)(\d+)$/);ex='interface range '+p.name+(m&&d.interfaces[m[1]+(+m[2]+1)]?' - '+(+m[2]+1):'')}
 if(c.cmd.includes('<interface>')&&picked&&(c.cmd.startsWith('show ')||c.cmd.startsWith('default ')))ex=c.cmd.replace('<interface>',picked.name);
 if(c.cmd==='show interfaces switchport')ex='show interfaces switchport';
 if(c.cmd==='ping <IP>'||c.cmd==='traceroute <IP>'||c.cmd==='tracert <IP>'){let target=lab.devices.find(x=>x.id!==d?.id&&ipsFor(x).length);if(target)ex=c.cmd.split(' ')[0]+' '+ipsFor(target)[0].ip;}
 if(c.cmd==='do <commande show>')ex='do show ip interface brief';
 if(d&&allConf.split(' ').includes(d.mode)&&ex.startsWith('show '))ex='do '+ex;
 return ex;
}
function shortExample(c,d){if(c.id.startsWith('srv-cli-'))return literalExample(c,d);let ex=literalExample(c,d),isDo=ex.startsWith('do '),base=isDo?ex.slice(3):ex;let tokens=base.split(' '),pattern=c.cmd.split(' '),short=c.shortcut.split(' ');if(c.cmd==='write memory')return (isDo?'do ':'')+'wr';if(c.cmd==='configure terminal')return 'conf t';if(c.cmd==='interface range <plage>')return base.replace(/^interface /,'int ');if(c.cmd.includes('<')&&pattern.length===short.length){let n=pattern.findIndex(t=>t.startsWith('<'));if(n>=0){for(let i=0;i<n;i++){if(tokens[i]?.toLowerCase()===pattern[i])tokens[i]=short[i]}return (isDo?'do ':'')+tokens.join(' ');}}if(base===c.cmd)return (isDo?'do ':'')+c.shortcut;return (isDo?'do ':'')+base.split(' ').map((t,i)=>i===0&&CLI_ABBR[t]?CLI_ABBR[t]:t).join(' ')}
let cliSelected='',cliLastDevice='',cliLastMode='';
function renderCli(){
 let sel=$('#cliChoice');if(!sel)return;
 let d=currentDevice(),mode=curMode(d),deviceChanged=(d?.id||'')!==cliLastDevice,newContext=deviceChanged||mode!==cliLastMode;
 if(newContext){cliLastDevice=d?.id||'';cliLastMode=mode;cliSelected='';$('#cliAll').checked=false;if(deviceChanged)$('#terminalInput').value='';}
 let items=cmdListFor(d),available=items.filter(c=>commandApplicable(c,d)),other=items.filter(c=>!commandApplicable(c,d)),all=$('#cliAll').checked;
 const option=c=>'<option value="'+esc(c.id)+'">'+esc(c.cmd)+' ('+esc(c.shortcut||c.cmd)+')'+(c.live?'':' · référence')+'</option>';
 sel.innerHTML='<option value="">'+(d?'Choisir une commande…':'Sélectionnez un équipement')+'</option>'+available.map(option).join('')+(all&&other.length?'<optgroup label="Autres modes et référence">'+other.map(option).join('')+'</optgroup>':'');
 sel.disabled=!d||(!available.length&&!all);$('#cliAll').disabled=!d;
 if((all?items:available).some(c=>c.id===cliSelected))sel.value=cliSelected;else{sel.value='';cliSelected='';}
 renderCliDetail();
}
function renderCliDetail(){
 let d=currentDevice(),c=cmdListFor(d).find(c=>c.id===$('#cliChoice')?.value),box=$('#cliDetails');if(!box)return;
 box.hidden=!c;if(!c){box.innerHTML='';return;}
 let applicable=commandApplicable(c,d),enabled=!!d&&d.power&&applicable,ex=literalExample(c,d),sh=shortExample(c,d);
 box.innerHTML='<p>'+esc(c.why)+'</p><div class="cli-example-line"><code>'+esc(ex)+'</code>'+(enabled&&sh!==ex?'<button type="button" class="btn cli-short" id="cliInsertShort" title="Insérer la forme abrégée">Raccourci : '+esc(sh)+'</button>':'')+'</div>'+(!c.live?'<small class="cli-guide">Référence uniquement · non simulée</small>':!applicable?'<small class="cli-guide">Mode requis : '+esc(c.mode)+'</small>':!d.power?'<small class="cli-guide">Équipement éteint</small>':'');
 let short=$('#cliInsertShort');if(short)short.onclick=()=>insertCli(true,true);
}
function insertCli(short=false,focus=false){
 let d=currentDevice(),c=cmdListFor(d).find(c=>c.id===$('#cliChoice').value);if(!c||!commandApplicable(c,d)||!d.power)return;
 let field=$('#terminalInput');field.value=short?shortExample(c,d):literalExample(c,d);
 if(focus){field.focus({preventScroll:true});field.setSelectionRange?.(field.value.length,field.value.length);}
}
const consoleWorkspaceBase=renderConsole;
renderConsole=function(){consoleWorkspaceBase();renderCli();};
/* Géométrie : la grille occupe toujours toute la surface visible ; le monde
   s'étend lorsque le zoom révèle de nouvelles coordonnées. */
let viewportObserver=null,panPointers=new Map(),panOrigin=null,pinchOrigin=null,cameraFrame=0,gridGeo=null,gridBoard=null;
function cameraDimensions(){let v=$('#proCanvas');if(!v)return null;return {width:v.clientWidth||640,height:v.clientHeight||380}}
function gridCameraGeometry(){let g=cameraDimensions()||{width:640,height:380};return gridGeo||NetLabGrid.geometry(g.width,g.height,pro.zoom,typeof diagramWorldObjects==="function"?diagramWorldObjects():lab.devices)}
function gridPoint(p){return NetLabGrid.project(gridCameraGeometry(),p)}
function gridWorldFromClient(x,y){let b=$('#proBoard').getBoundingClientRect();return NetLabGrid.unproject(gridCameraGeometry(),{x:(x-b.left)/b.width*100,y:(y-b.top)/b.height*100})}
function suggestGridPlacement(){let v=$('#proCanvas'),b=$('#proBoard'),g=gridCameraGeometry();if(!v||!b)return {x:50,y:50};let r=v.getBoundingClientRect(),br=b.getBoundingClientRect(),lo=gridWorldFromClient(Math.max(r.left,br.left),Math.max(r.top,br.top)),hi=gridWorldFromClient(Math.min(r.left+v.clientWidth,br.right),Math.min(r.top+v.clientHeight,br.bottom));return NetLabGrid.suggestedPosition(g,{left:lo.x,right:hi.x,top:lo.y,bottom:hi.y},typeof diagramPlacementObjects==="function"?diagramPlacementObjects():lab.devices)}
function reprojectMarkers(){let p=$('#packet'),d=device(lab,pro.location);if(p?.classList.contains('show')&&d){let pos=gridPoint(d);p.style.left=pos.x+'%';p.style.top=pos.y+'%'}if($('#faultPin')?.classList.contains('show')&&pro.trace?.diagnostic)showFault(pro.trace.diagnostic)}
function sizeCamera(anchor,draw=true){let v=$('#proCanvas'),stage=$('#proStage'),b=$('#proBoard'),geo=cameraDimensions();if(!v||!stage||!b||!geo)return;
 let old=b.getBoundingClientRect(),vr=v.getBoundingClientRect(),a=anchor||{x:vr.left+v.clientWidth/2,y:vr.top+v.clientHeight/2};
 let target=gridBoard===b&&gridGeo&&old.width&&old.height?NetLabGrid.unproject(gridGeo,{x:(a.x-old.left)/old.width*100,y:(a.y-old.top)/old.height*100}):{x:50,y:50};
 let next=NetLabGrid.geometry(geo.width,geo.height,pro.zoom,typeof diagramWorldObjects==="function"?diagramWorldObjects():lab.devices),changed=gridBoard!==b||!gridGeo||['width','height','zoom'].some(k=>gridGeo[k]!==next[k])||gridGeo.x.min!==next.x.min||gridGeo.y.min!==next.y.min||gridGeo.x.scale!==next.x.scale||gridGeo.y.scale!==next.y.scale;
 if(!changed)return;
 gridGeo=next;gridBoard=b;stage.style.width=next.width+'px';stage.style.height=next.height+'px';b.style.width=next.width+'px';b.style.height=next.height+'px';b.style.setProperty('--node-scale',next.nodeScale);
 // The visible floor is the same element that accepts drops; grid spacing follows zoom.
 let minor=Math.max(9,Math.round(19.2*pro.zoom)),major=minor*5;b.style.backgroundSize=major+'px '+major+'px,'+major+'px '+major+'px,'+minor+'px '+minor+'px';$('#zoomReset').textContent=Math.round(pro.zoom*100)+'%';
 if(changed){let now=b.getBoundingClientRect(),point=NetLabGrid.project(next,target);v.scrollLeft+=now.left+point.x/100*now.width-a.x;v.scrollTop+=now.top+point.y/100*now.height-a.y;}
 if(draw&&changed){canvasWorkspaceBase();reprojectMarkers();}
}
function centerCamera(){let v=$('#proCanvas');if(!v)return;v.scrollLeft=(v.scrollWidth-v.clientWidth)/2;v.scrollTop=(v.scrollHeight-v.clientHeight)/2;}
function zoomCamera(z,anchor){pro.zoom=Math.round(Math.min(3,Math.max(.35,z))*100)/100;sizeCamera(anchor);}
function fitCamera(){let g=cameraDimensions();if(!g)return;zoomCamera(NetLabGrid.fitZoom(g.width,g.height,typeof diagramWorldObjects==="function"?diagramWorldObjects():lab.devices));centerCamera();}
const canvasWorkspaceBase=renderCanvas;
renderCanvas=function(){if(!$('#proBoard'))return;sizeCamera(undefined,false);canvasWorkspaceBase();reprojectMarkers();};
function bindCamera(){let v=$('#proCanvas');if(!v)return;panPointers.clear();panOrigin=null;pinchOrigin=null;
 v.addEventListener('dragover',e=>{if(!Array.from(e.dataTransfer?.types||[]).includes('application/x-netlab-model'))return;e.preventDefault();e.dataTransfer.dropEffect='copy';v.classList.add('drop-target')});
 v.addEventListener('dragleave',e=>{if(!v.contains(e.relatedTarget))v.classList.remove('drop-target')});
 v.addEventListener('drop',e=>{v.classList.remove('drop-target');let model=e.dataTransfer?.getData('application/x-netlab-model');if(!model||!MODELS.some(m=>m.id===model))return;e.preventDefault();let g=gridCameraGeometry(),p=NetLabGrid.clampPosition(g,gridWorldFromClient(e.clientX,e.clientY),g.nodeWidth/2+3,g.nodeHeight/2+3);addModel(model,p)});

 $('#zoomIn').onclick=()=>zoomCamera(pro.zoom*1.18);$('#zoomOut').onclick=()=>zoomCamera(pro.zoom/1.18);$('#zoomReset').onclick=()=>{zoomCamera(1);centerCamera()};$('#fitView').onclick=fitCamera;
 v.tabIndex=0;v.setAttribute('aria-label','Topologie interactive ; utilisez les flèches pour déplacer la vue et les boutons de zoom.');v.addEventListener('keydown',e=>{if(e.target!==v)return;let dirs={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]};if(dirs[e.key]){e.preventDefault();v.scrollBy(...dirs[e.key])}});
 v.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoomCamera(pro.zoom*Math.exp(-e.deltaY*.002),{x:e.clientX,y:e.clientY})}},{passive:false});
 const pos=e=>({x:e.clientX,y:e.clientY});
 function gesture(){let p=[...panPointers.values()];if(p.length>=2){let [a,b]=p;pinchOrigin={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom:pro.zoom};panOrigin=null;}else if(p.length===1){panOrigin={...p[0],left:v.scrollLeft,top:v.scrollTop};pinchOrigin=null}else{panOrigin=pinchOrigin=null;v.classList.remove('panning')}}
 v.addEventListener('pointerdown',e=>{if(e.target.closest('.pro-device,[data-link],button')||e.button!==0)return;panPointers.set(e.pointerId,pos(e));v.setPointerCapture(e.pointerId);gesture();v.classList.add('panning')});
 v.addEventListener('pointermove',e=>{if(!panPointers.has(e.pointerId))return;panPointers.set(e.pointerId,pos(e));let p=[...panPointers.values()];if(p.length>=2&&pinchOrigin){let [a,b]=p,dist=Math.hypot(a.x-b.x,a.y-b.y);if(pinchOrigin.distance>1)zoomCamera(pinchOrigin.zoom*dist/pinchOrigin.distance,{x:(a.x+b.x)/2,y:(a.y+b.y)/2})}else if(panOrigin){v.scrollLeft=panOrigin.left+panOrigin.x-e.clientX;v.scrollTop=panOrigin.top+panOrigin.y-e.clientY}});
 const end=e=>{if(panPointers.delete(e.pointerId))gesture()};v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end);v.addEventListener('lostpointercapture',end);
 viewportObserver?.disconnect();if(typeof ResizeObserver!=='undefined'){let prior='';viewportObserver=new ResizeObserver(()=>{let key=v.clientWidth+'x'+v.clientHeight;if(key===prior)return;prior=key;cancelAnimationFrame(cameraFrame);cameraFrame=requestAnimationFrame(()=>sizeCamera())});viewportObserver.observe(v,{box:'border-box'})}sizeCamera();if(v.clientWidth<640)fitCamera();else centerCamera();
}
let workspaceExpanded=false;
function syncWorkspace(){let w=$('#labWorkspace'),b=$('#workspaceFull');if(!w||!b)return;w.classList.toggle('workspace-expanded',workspaceExpanded);$('#jumpInspector').classList.remove('active');$('#jumpConsole').classList.toggle('active',workspaceExpanded);document.body.classList.toggle('workspace-open',workspaceExpanded);b.textContent=workspaceExpanded?'✕ Quitter le plein écran':'⛶ Plein écran';b.setAttribute('aria-pressed',String(workspaceExpanded));$('#fullTopo').title=workspaceExpanded?'Quitter le plein écran':'Plein écran du laboratoire';$('#fullTopo').setAttribute('aria-label',$('#fullTopo').title);requestAnimationFrame(()=>{sizeCamera();centerCamera();if(workspaceExpanded) $('.pro-panels').scrollTop=0})}
async function toggleWorkspace(){let w=$('#labWorkspace');if(!w)return;if(workspaceExpanded){workspaceExpanded=false;syncWorkspace();if(document.fullscreenElement===w)try{await document.exitFullscreen()}catch{};return}
 workspaceExpanded=true;syncWorkspace();if(w.requestFullscreen&&document.fullscreenEnabled)try{await w.requestFullscreen();}catch{/* Mode étendu CSS dans les environnements qui refusent le plein écran natif. */}}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&workspaceExpanded){workspaceExpanded=false;syncWorkspace()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&workspaceExpanded&&!document.querySelector('dialog[open]')&&!document.fullscreenElement){workspaceExpanded=false;syncWorkspace()}});
window.addEventListener('hashchange',()=>{if(route()!=='lab'){workspaceExpanded=false;document.body.classList.remove('workspace-open');viewportObserver?.disconnect();if(document.fullscreenElement?.id==='labWorkspace')document.exitFullscreen().catch(()=>{})}});
const setupWorkspaceBase=initLab;
initLab=function(){setupWorkspaceBase();cliLastDevice='';cliLastMode='';cliSelected='';workspaceExpanded=false;syncWorkspace();$('#cliAll').onchange=renderCli;$('#cliChoice').onchange=()=>{cliSelected=$('#cliChoice').value;renderCliDetail();insertCli()};renderCli();
 // Préserver l'historique ; Tab effectue uniquement une expansion valide.
 let field=$('#terminalInput'),prev=field.onkeydown;field.onkeydown=e=>{if(e.key==='Tab'&&field.value.trim()){let d=currentDevice(),r=d&&cliExpand(field.value,d.mode),partial=d&&d.type!=='pc'&&cliCompleteToken(d,field.value);if(r&&!r.error&&r.value!==field.value.trim()){e.preventDefault();field.value=r.value;return}if(partial){e.preventDefault();field.value=partial;return}}prev?.(e)};
 $('#workspaceFull').onclick=toggleWorkspace;$('#fullTopo').onclick=toggleWorkspace;
 
 $('#jumpGraph').onclick=()=>{if(workspaceExpanded&&matchMedia('(min-width:1101px)').matches){$('.workspace-graph').scrollTo({top:0,behavior:'smooth'})}else $('.pro-workbench').scrollIntoView({block:'start',behavior:'smooth'})};
 function panelJump(panel){
  let target=$('.pro-'+panel),split=workspaceExpanded&&matchMedia('(min-width:1101px)').matches;
  if(split){let container=$('.pro-panels');container.scrollTo({top:container.scrollTop+target.getBoundingClientRect().top-container.getBoundingClientRect().top,behavior:'smooth'});}
  else target.scrollIntoView({block:'start',behavior:'smooth'});
  $('#jumpInspector').classList.toggle('active',panel==='inspector');$('#jumpConsole').classList.toggle('active',panel==='console');
 }
 $('#jumpInspector').onclick=()=>panelJump('inspector');$('#jumpConsole').onclick=()=>panelJump('console');
 
 $('#quickDetails').onclick=()=>$('.pro-sim').scrollIntoView({block:'start',behavior:'smooth'});
 bindCamera();
};
if(route()==='lab')render();
