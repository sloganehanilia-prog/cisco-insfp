/* Matériel du laboratoire : mêmes ports, câbles, traces et adresses que les PC. */
const operationNames={
 printer:'Imprimer une page', 'printer-wifi':'Imprimer une page', scanner:'Transférer un document',
 nas:'Déposer un fichier',camera:'Demander une image',phone:'Tester un appel',
 laptop:'Envoyer un message',tablet:'Envoyer un message'
};
const peripheralPage=labPage;
labPage=function(){return peripheralPage().replace('<button id="proNew"','<button class="btn" id="officeLab">Bureau connecté</button><button id="proNew"')};
const peripheralSetup=initLab;
initLab=function(){
 peripheralSetup();
 $('#officeLab').onclick=()=>actionDialog('Charger le bureau connecté ?','Le brouillon sera remplacé par un réseau prêt à tester. Vos sauvegardes restent disponibles.','Charger le bureau',()=>{
  restoreState(officeLab());setProjectName('Bureau connecté');
  $('#pingSource').value='lap';$('#pingDest').value='pr';updateDestination();renderTrace();fitCamera();
  toast('Portable vers imprimante Wi-Fi • lancez le ping.');
 });
};
const basePortPanel=renderPorts;
renderPorts=function(d){
 basePortPanel(d);
 if(!isDual(d)&&!isBox(d))return;
 const panel=document.createElement('section');panel.className='peripheral-settings';
 const box=isBox(d),p=d.interfaces.eth0,link=box?null:cable(lab,d.id,'eth0');
 const ssid=wifiProfile(d),radio=box||p.media==='wifi';
 const summary=box?'LAN · '+(d.interfaces.vlan1.ip||'sans adresse')+' / WAN · '+(d.interfaces.dsl0.ip||'sans adresse'):p.ip||'Sans IPv4';
 const status=link&&physicalStatus(lab,link);
 panel.innerHTML='<div class="peripheral-top"><strong>'+esc(summary)+'</strong><span class="tag">'+(box?'ADSL':d.dhcpLease?'DHCP':'Manuel')+'</span></div>'+
 (box?'<p>VLAN1 est la passerelle commune aux ports LAN et Wi-Fi. DSL0 relie le Cloud ADSL. Le formulaire LAN ajuste le pool DHCP et la règle NAT. Après un changement de réseau, renouvelez les baux.</p><button class="btn" id="officeSettings">Configurer le LAN et le DHCP</button>':
 '<div class="peripheral-medium"><button class="btn" id="mediumEther" aria-pressed="'+(!radio)+'">Ethernet</button><button class="btn" id="mediumWifi" aria-pressed="'+radio+'">Wi-Fi</button></div>'+
 '<p class="'+(status?.data?'good':'')+'">'+esc(link?(status.data?'Connecté à '+device(lab,opposite(link,d.id)[0]).name+' · '+speedText(status.speed):status.why):'Aucune liaison · un seul support actif à la fois.')+'</p>'+
 '<div class="button-row">'+(link?'<button class="btn" id="unlinkEndpoint">Déconnecter</button>':radio?'<button class="btn primary" id="joinRadio">Associer Wi-Fi</button>':'<button class="btn primary" id="joinEther">Relier par câble</button>')+
 '<button class="btn" id="leaseEndpoint">Obtenir une IP par DHCP</button></div>')+
 (radio?'<div class="peripheral-top"><span>'+esc(ssid.ssid)+' · '+esc(ssid.security.toUpperCase())+'</span><button id="profileRadio" class="btn">Profil Wi-Fi</button></div>':'');
 $('#inspectTab').prepend(panel);
 const bind=(id,fn)=>{const b=panel.querySelector('#'+id);if(b)b.onclick=fn};
 bind('profileRadio',openAcademyDevice);
 if(box){bind('officeSettings',()=>officeSettings(d));return;}
 for(const [id,media] of [['mediumEther','rj45'],['mediumWifi','wifi']])bind(id,()=>{
   const res=selectMedium(lab,d,media);if(!res.ok)return toast(res.message);
   cleanTrace();refreshPro();
 });
 bind('joinRadio',openAcademyWifi);
 bind('joinEther',()=>{pro.cable='cat6a';$('#proCable').value=pro.cable;renderCableInfo();openLinkDialog(d.id)});
 bind('unlinkEndpoint',()=>removeLink(link.id));
 bind('leaseEndpoint',()=>{const res=execCmd(lab,d,'ipconfig /renew');d.logs.push({type:res.error?'error':'output',text:res.text});cleanTrace();refreshPro();toast(res.error?res.text:'Bail DHCP obtenu · '+d.interfaces.eth0.ip)});
 const activity=document.createElement('section');activity.className='peripheral-settings';
 const others=lab.devices.filter(x=>x!==d&&x.type==='pc');
 activity.innerHTML='<strong>Activité réseau</strong><label>Poste distant<select id="devicePeer">'+others.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name+' · '+(x.interfaces.eth0.ip||'sans IPv4'))+'</option>').join('')+'</select></label><div class="button-row"><button class="btn primary" id="deviceJob">'+esc(operationNames[d.model])+'</button><button class="btn" id="devicePing">Ping animé</button></div><p id="jobResult" role="status">'+(others.length?'L’activité utilise un aller-retour IP. Le service métier est simplifié.':'Ajoutez un autre terminal pour essayer.')+'</p>';
 $('#inspectTab').append(activity);
 for(const btn of activity.querySelectorAll('button'))btn.disabled=!others.length;
 const peer=()=>device(lab,$('#devicePeer').value);
 $('#devicePing').onclick=()=>{$('#pingSource').value=peer().id;$('#pingDest').value=d.id;updateDestination();sendProPing()};
 $('#deviceJob').onclick=()=>{
   const other=peer(),push=['scanner','tablet','laptop'].includes(d.model);
   const src=push?d:other,dest=push?other:d;
   const result=peripheralExchange(lab,src,dest);
   const text=operationNames[d.model]+' · '+src.name+' → '+dest.name+' · '+(result.ok?'réussi dans le simulateur':result.message);
   const out=$('#jobResult');out.textContent=text;out.className=result.ok?'good':'warning';
   for(const x of [d,other]){x.logs.push({type:result.ok?'output':'error',text});x.logs=x.logs.slice(-200)}
   renderConsole();persistPro();
 };
};
function officeSettings(d){
 const p=d.interfaces.vlan1,pool=d.dhcp?.pools?.LAN;
 const dlg=showProjectDialog('Réseau local · '+d.name,'<form class="pro-config-form" id="officeConfig"><p class="lab-notice">Le profil utilise un LAN /24. L’application ajuste la passerelle, le pool LAN et la règle NAT du modem. Renouvelez ensuite les baux des clients.</p><label>Adresse IPv4 LAN<input name="address" required value="'+esc(p.ip)+'"></label><label><input name="enabled" type="checkbox" '+(pool?'checked':'')+'> Distribuer les adresses par DHCP</label><div class="pro-form-grid"><label>Début<input name="first" value="'+esc(pool?.start||'')+'"></label><label>Fin<input name="last" value="'+esc(pool?.end||'')+'"></label></div><label>Serveur DNS<input name="dns" value="'+esc(pool?.dns||WAN_DNS)+'"></label><p class="warning" role="alert"></p><button class="btn primary">Appliquer au LAN</button></form>');
 const form=$('#officeConfig');
 form.elements.address.onchange=()=>{let a=form.elements.address.value.trim();if(valIP(a)){const prefix=a.slice(0,a.lastIndexOf('.')+1);form.elements.first.value=prefix+'100';form.elements.last.value=prefix+'199'}};
 form.onsubmit=e=>{
  e.preventDefault();const values=new FormData(form);
  const res=configureOffice(lab,d,values.get('address').trim(),values.has('enabled'),values.get('first').trim(),values.get('last').trim(),values.get('dns').trim());
  if(!res.ok){form.querySelector('.warning').textContent=res.message;return}
  dlg.close();cleanTrace();refreshPro();toast('LAN modifié. Renouvelez les baux DHCP.');
 };
}
const setupMaterialInspector=renderInspector;
renderInspector=function(){
 setupMaterialInspector();
 if(!Array.isArray(lab.migrationNotes)||!lab.migrationNotes.length)return;
 const card=document.createElement('details');card.className='peripheral-settings';
 card.innerHTML='<summary>Import V18 · liaisons à revoir ('+lab.migrationNotes.length+')</summary>'+lab.migrationNotes.map(n=>'<p>'+esc(n)+'</p>').join('')+'<button class="btn">Fermer cet avis</button>';
 card.querySelector('button').onclick=()=>{delete lab.migrationNotes;card.remove();persistPro()};$('#deviceInspector').prepend(card);
};

function openInternetCheck(id){
 const devices=lab.devices.filter(d=>d.type==='pc'||(d.type==='router'&&!isWanCloud(d)));
 const d=devices.find(x=>x.id===id)||devices.find(x=>x.type==='pc')||devices[0];
 if(!d)return showProjectDialog('Tester Internet','<p>Ajoutez un modem-routeur ou un client à la grille.</p>');
 const rows=internetChecks(lab,d.id),fault=rows.find(x=>!x.pass);
 const dlg=showProjectDialog('Tester Internet · V20','<div class="pro-config-form"><label>Départ<select id="internetOrigin">'+devices.map(x=>'<option value="'+esc(x.id)+'" '+(x===d?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>'+
 rows.map(r=>'<article class="peripheral-settings"><div class="peripheral-top"><strong>'+esc(r.name)+'</strong><span class="tag '+(r.pass?'beginner':'advanced')+'">'+(r.pass?'✓ OK':'✕ Échec')+'</span></div><p>'+esc(r.info)+'</p>'+(r.pass?'':'<strong>'+esc(device(lab,r.at)?.name||d.name)+' · '+esc(r.pt||r.name)+'</strong><p>'+esc(r.fix)+'</p>')+'</article>').join('')+
 '<p id="leaseFeedback" role="status"></p><div class="button-row">'+(fault?'<button class="btn" id="checkLocate">Inspecter la panne</button>':'')+
 (d.type==='pc'&&(!d.interfaces.eth0.ip||d.dhcpLease)?'<button class="btn" id="checkLease">'+(d.dhcpLease?'Renouveler le bail DHCP':'Obtenir une adresse par DHCP')+'</button>':'')+
 '<button class="btn primary" id="checkAnimate">Animer le ping Internet</button></div></div>');
 $('#internetOrigin').onchange=e=>openInternetCheck(e.target.value);
 if(fault)$('#checkLocate').onclick=()=>{dlg.close();pro.selectedLink=null;pro.diagramSelection=null;lab.selected=device(lab,fault.at)?.id||d.id;pro.inspector='ports';pro.port=fault.pt||null;renderCanvas();renderInspector();renderConsole();$('#deviceInspector').scrollIntoView({block:'nearest'})};
 if($('#checkLease'))$('#checkLease').onclick=()=>{
  const r=requestDHCP(lab,d);
  if(r.error){$('#leaseFeedback').textContent=r.text;return}
  cleanTrace();refreshPro();openInternetCheck(d.id);
 };
 $('#checkAnimate').onclick=()=>{dlg.close();$('#pingSource').value=d.id;$('#pingDest').value=lab.devices.find(isWanCloud)?.id||'';$('#pingIP').value=WAN_SITES[0].ip;$('#pingIP').dataset.manual='1';startTrace(d,WAN_SITES[0].ip,true)};
}
const pageBeforeInternetCheck=labPage,initBeforeInternetCheck=initLab;
labPage=function(){return pageBeforeInternetCheck().replace('<button class="btn" id="officeLab"','<button class="btn primary" id="internetCheck">Tester Internet</button><button class="btn" id="officeLab"')};
initLab=function(){
 initBeforeInternetCheck();
 $('#internetCheck').onclick=()=>openInternetCheck(lab.selected);
 const source=$('#pingSource'),previous=source.onchange;
 source.onchange=function(e){
  previous?.call(this,e);
  if(!$('#pingIP').dataset.manual)updateDestination();
 };
};
