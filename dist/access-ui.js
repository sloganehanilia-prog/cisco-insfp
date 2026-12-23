/* UI for the fictional access network and physical fault explanations. */
const accessMarkupBase=labPage;
labPage=function(){return accessMarkupBase()
 .replace('<button class="btn" id="academyPacket">Analyse OSI</button>','<button class="btn" id="academyPacket">Analyse OSI</button><button class="btn" id="accessHelp">FTTH / ADSL</button><button class="btn primary" id="accessDiagnostic">Diagnostic détaillé</button>')
 .replace('<button data-cat="cloud">Internet</button>','<button data-cat="cloud">Internet</button><button data-cat="access">Modems / ONT</button>');};
const accessRackBase=rackVisual;
rackVisual=function(d){if(!isAccessModem(d))return accessRackBase(d);return '<div class="access-hardware"><div class="access-leds"><i></i><i></i><i></i></div><strong>'+(d.model==='adsl-modem'?'DSL':d.model==='ont-xgs'?'XGS':'ONT')+'</strong><div class="access-jacks"><span></span><span></span></div></div>'};
function showAccessHelp(){
 showProjectDialog('Accès Internet · FTTH ou ADSL','<p class="lab-notice">Ces profils représentent une ligne opérateur fictive. Aucun signal optique, DSL ni trafic réel n’est émis.</p><div class="access-path"><span>Cloud / FAI</span><b>→</b><span>Modem ou ONT</span><b>→</b><span>Routeur / LAN</span></div><div class="access-cards">'+ACCESS_TYPES.map(t=>'<article><strong>'+esc(t.label)+'</strong><p>'+esc(t.text)+'</p><small>Profil TP : '+esc(speedText(t.rate))+' · '+t.max.toLocaleString('fr-FR')+' m max. simulés</small></article>').join('')+'</div><ol class="access-steps"><li>Dans Matériel → Modems / ONT, ajoutez le terminal de votre choix.</li><li>Activez Auto câble ou Relier et sélectionnez le Cloud puis le modem. Choisissez la technologie proposée.</li><li>Reliez la sortie Ethernet du modem au reste du réseau virtuel. Le modem est représenté ici en mode pont, pas comme un routeur intégré.</li><li>Effectuez un ping virtuel et utilisez Diagnostic détaillé pour examiner le résultat.</li></ol><button class="btn primary" id="accessShowModels">Afficher les modems / ONT</button>');
 $('#accessShowModels').onclick=()=>{$('#projectDialog').close();$('#modelCats [data-cat="access"]')?.click();$('.pro-palette')?.scrollIntoView({block:'nearest'});};
}
function openAccessChoice(aid,bid,existing=null){
 const a=device(lab,aid),b=device(lab,bid);
 if(!isAccessPair(a,b))return;
 const old=existing?lab.links.find(l=>l.id===existing):null,available=ACCESS_TYPES.filter(t=>accessPortFor(a,t)&&accessPortFor(b,t));
 const choices=available.map(t=>'<label class="access-option"><input type="radio" name="accessTech" value="'+t.id+'" '+((old?.kind===t.id||available.length===1)?'checked':'')+'><span><strong>'+esc(t.label)+'</strong><small>'+esc(t.text)+'</small></span></label>').join('');
 const dlg=showProjectDialog(old?'Modifier l’accès opérateur':'Choisir la ligne Internet','<p class="access-endpoints">'+esc(a.name)+' <b>↔</b> '+esc(b.name)+'</p><form class="pro-config-form" id="accessForm"><div class="access-cards">'+choices+'</div><label>Longueur de ligne (mètres)<input type="number" id="accessLen" min="0.1" step="any" max="100000" value="'+(old?.length??3)+'" required></label><div id="accessChoiceStatus" class="pro-validation" role="status">Sélectionnez une technologie.</div><button class="btn primary" id="accessApply" type="submit" disabled>Relier les équipements</button></form>');
 function update(){
  const kind=$('#accessForm input:checked')?.value,t=accessType(kind),status=$('#accessChoiceStatus'),btn=$('#accessApply');
  if(!t){status.textContent='Sélectionnez une technologie.';btn.disabled=true;return;}
  const result=accessPlan(lab,aid,bid,kind,Number($('#accessLen').value),existing);
  status.className='pro-validation '+(result.ok?'ok':'bad');btn.disabled=!result.ok;
  status.innerHTML=result.ok?'<strong>'+esc(result.ap.name.toUpperCase()+' ↔ '+result.bp.name.toUpperCase())+'</strong><p>'+esc(t.label)+' · '+esc(speedText(t.rate))+' (profil TP).'+(Number($('#accessLen').value)>t.max?' La longueur dépasse la portée du profil : la liaison sera en panne.':'')+'</p>':esc(result.message);
 }
 $('#accessForm').oninput=update;
 $('#accessForm').onsubmit=e=>{e.preventDefault();let kind=$('#accessForm input:checked')?.value,r=applyAccessLink(lab,aid,bid,kind,Number($('#accessLen').value),existing);if(!r.ok){update();return;}dlg.close();pro.tool='select';pro.wireStart=null;pro.autoError=null;pro.selectedLink=r.link.id;lab.selected=aid;pro.port=null;cleanTrace();refreshPro();toast(r.status.data?'Ligne '+accessType(kind).short+' connectée.':'Ligne ajoutée : ouvrez le diagnostic détaillé.');};
 update();
}
const accessNodeBase=selectNode;
selectNode=function(id){
 if((pro.tool==='auto-wire'||pro.tool==='wire')&&pro.wireStart&&pro.wireStart!==id&&isAccessPair(device(lab,pro.wireStart),device(lab,id))){const a=pro.wireStart;pro.wireStart=null;pro.tool='select';renderCanvas();openAccessChoice(a,id);return;}
 return accessNodeBase(id);
};
const accessLinkDialogBase=openLinkDialog;
openLinkDialog=function(a=null,b=null,existing=null){const old=existing?lab.links.find(l=>l.id===existing):null;a=old?.a||a;b=old?.b||b;if(a&&b&&isAccessPair(device(lab,a),device(lab,b)))return openAccessChoice(a,b,existing);return accessLinkDialogBase(a,b,existing);};
const accessPopulateBase=populateLinkPorts;
populateLinkPorts=function(a,b){
 const sa=$('#connectA'),sb=$('#connectB'),sc=$('#connectCable');if(!sa||!sb||!sc)return accessPopulateBase(a,b);
 const da=device(lab,sa.value),db=device(lab,sb.value),pair=isAccessPair(da,db);
 for(const option of sc.options){const t=accessType(option.value);option.disabled=pair?!(t&&accessPortFor(da,t)&&accessPortFor(db,t)):!!t;}
 if(sc.selectedOptions[0]?.disabled){const o=Array.from(sc.options).find(x=>!x.disabled);if(o)sc.value=o.value;a=null;b=null;}
 return accessPopulateBase(a,b);
};
const accessValidateBase=validateLinkDialog;
validateLinkDialog=function(){
 const valid=accessValidateBase();if(!valid)return false;
 const link={a:$('#connectA').value,b:$('#connectB').value,ap:$('#connectAP').value,bp:$('#connectBP').value,kind:$('#connectCable').value};
 if(isAccessPair(device(lab,link.a),device(lab,link.b))){
  const p=accessPlan(lab,link.a,link.b,link.kind,Number($('#connectLen').value),editingLink);
  if(!p.ok||p.link.ap!==link.ap||p.link.bp!==link.bp){$('#linkValidation').className='pro-validation bad';$('#linkValidation').textContent=p.ok?'Sélectionnez les deux ports de ligne compatibles.':p.message;return false;}
 }else if(accessType(link.kind))return false;
 return true;
};
const accessSaveBase=saveLink;
saveLink=function(e){
 const a=$('#connectA').value,b=$('#connectB').value;
 if(!isAccessPair(device(lab,a),device(lab,b)))return accessSaveBase(e);
 e.preventDefault();if(!validateLinkDialog())return toast('Sélectionnez une ligne compatible.');
 const r=applyAccessLink(lab,a,b,$('#connectCable').value,Number($('#connectLen').value),editingLink);
 if(!r.ok)return toast(r.message);$('#proLinkDialog').close();editingLink=null;pro.tool='select';pro.wireStart=null;pro.selectedLink=r.link.id;lab.selected=a;cleanTrace();refreshPro();toast(r.status.data?'Ligne opérateur active.':'Ligne en panne : diagnostic disponible.');
};
function diagnosticSteps(code){
 const common=['Vérifiez la localisation indiquée sur la grille du laboratoire.','Ouvrez les propriétés de l’équipement ou de la liaison concernée.','Après la correction, relancez le même test pour comparer le résultat.'];
 const map={
 'no-ip':['Examinez l’adresse du terminal virtuel signalé dans l’inspecteur.','Comparez l’adresse et le masque au plan fourni dans votre exercice. Une interface sans adresse ne peut pas envoyer un paquet IP.','Complétez le champ manquant dans le TP puis relancez le test.'],
 'invalid-ip':['Vérifiez la valeur saisie dans le test et le plan d’adressage du TP.','Une adresse IPv4 contient quatre nombres de 0 à 255 ; une adresse incorrecte ne peut pas identifier une destination.','Sélectionnez une adresse valide du laboratoire puis relancez.'],
 'unknown-ip':['Repérez la destination indiquée dans le test.','Comparez-la aux adresses des équipements présents sur la grille. Une adresse absente du modèle ne correspond à aucun terminal.','Choisissez le terminal attendu dans la liste de destination du TP.'],
 'duplicate':['Comparez les adresses des terminaux virtuels dans le plan d’adressage.','Deux interfaces avec la même adresse créent une ambiguïté : le moteur ne peut pas identifier un destinataire unique.','Reprenez les valeurs distinctes prévues par l’exercice et retestez.'],
 'no-gateway':['Ouvrez le plan d’adressage de l’exercice.','Une destination située hors du réseau local nécessite une passerelle ; cette valeur manque sur le terminal virtuel.','Vérifiez la passerelle prévue pour ce terminal dans l’exercice et relancez le ping.'],
 'bad-gateway':['Comparez la passerelle affichée à celle prévue dans le plan du TP.','Le moteur doit pouvoir joindre le premier saut depuis le réseau local du terminal.','Repérez la divergence dans le plan d’adressage et retestez après correction.'],
 'no-route':['Suivez le chemin prévu dans la topologie de l’exercice.','Le moteur a atteint un équipement qui ne connaît pas la destination virtuelle. Le chemin logique est donc interrompu.','Consultez le plan de routage du TP et comparez-le au chemin affiché dans Analyse OSI.'],
 'cloud-absent':['Vérifiez si le Cloud Internet virtuel figure sur la grille.','Un site de démonstration nécessite la présence du Cloud du laboratoire.','Ajoutez le profil Cloud Internet et examinez les liaisons opérateur.'],
 'missing-vlan':['Comparez le réseau logique indiqué dans l’exercice avec celui du commutateur sélectionné.','Le VLAN attendu n’existe pas dans le modèle de cet équipement ; la trame ne peut pas y être transmise.','Consultez les informations du VLAN dans le plan du TP et relancez le test après correction.'],
 'vlan-mismatch':['Comparez les étiquettes VLAN des deux ports identifiés sur la grille.','La trame virtuelle ne traverse pas deux groupes logiques incompatibles.','Vérifiez leur cohérence par rapport à l’exercice.'],
 'wan-dns-name':['Vérifiez le nom saisi dans le navigateur virtuel.','Les destinations simulées sont listées dans les propriétés du Cloud ; un nom non inclus ne reçoit pas de réponse.','Sélectionnez un domaine de démonstration disponible et relancez le test.'],
 'access-mode':['Ouvrez la liaison Cloud–modem.','Choisissez la fibre ou l’ADSL selon le profil du modem ; conservez Ethernet pour la sortie LAN.','Vérifiez que la liaison apparaît active dans le laboratoire.'],
 'access-endpoint':['Vérifiez les deux extrémités du câble dans le laboratoire.','Un terminal ONT ou modem DSL correspond à la ligne opérateur ; un port Ethernet ordinaire ne représente pas ce terminal.','Sélectionnez la paire d’équipements compatible.'],
 'access-busy':['Repérez la ligne opérateur déjà présente.','Modifiez ou retirez cette ancienne ligne avant de choisir une nouvelle technologie.','Vérifiez qu’un seul accès opérateur est présent dans ce TP.'],
 'media':['Comparez le libellé de chacun des ports et le type du câble.','Dans Modifier la liaison, choisissez un câble et des ports de la même technologie.','Contrôlez à nouveau le statut de la liaison.'],
 'length':['Ouvrez les propriétés du câble dans le laboratoire.','Comparez sa longueur à la portée indiquée par le profil de simulation.','Adaptez la longueur de l’exercice à ce profil puis vérifiez le statut.'],
 'power':['Sélectionnez l’équipement indiqué.','Vérifiez son état d’alimentation dans l’inspecteur du laboratoire.','Réactivez l’équipement virtuel puis vérifiez ses liaisons.'],
 'shutdown':['Sélectionnez le port signalé dans l’inspecteur.','Vérifiez l’état administratif du port virtuel et son alimentation.','Réactivez le port dans le laboratoire puis relancez le test.'],
 'cable':['Sélectionnez le port ou l’équipement localisé.','Cherchez une liaison absente dans la grille.','Ajoutez une liaison virtuelle de média compatible, puis contrôlez son état.'],
 'rate':['Comparez les débits disponibles dans les profils des deux ports.','Vérifiez dans les propriétés de laboratoire qu’ils ont un débit commun.','Relancez le diagnostic physique.'],
 'port':['Vérifiez que les deux équipements et les ports sont toujours présents.','Modifiez la liaison virtuelle pour sélectionner des ports existants.','Relancez le diagnostic.']
 };return map[code]||common;
}
const accessLocation=d=>esc(device(lab,d.at)?.name||'Non localisé')+(d.pt?' · '+esc(d.pt.toUpperCase()):'');
function openDetailedDiagnostic(link=null){
 const trace=link?null:pro.trace,checks=link?(()=>{const p=physicalStatus(lab,link);return [{...p,ok:p.data,status:p.data?'OK':'Échec',title:cableProfile(link.kind).name,message:p.why,detail:p.data?'Le support physique est compatible et actif.':p.fix,link:link.id}]})():accessChecks(lab);
 const diag=trace&&!trace.ok?trace.diagnostic:null;
 let faults=checks.filter(x=>!x.ok);if(diag)faults=[{...diag,title:'Résultat du test '+(trace.protocol||'ICMP'),detail:'Blocage identifié par le moteur du laboratoire, dans la couche '+diag.layer+'.'},...faults.filter(x=>x.code!==diag.code||x.at!==diag.at)];
 const locationButtons=[];
 const sections=faults.map((f,i)=>{locationButtons.push(f);return '<article class="access-fault"><div class="access-fault-title"><span class="tag advanced">Échec</span><strong>'+esc(f.title)+'</strong></div><p><b>Localisation :</b> '+accessLocation(f)+'</p><p><b>Cause :</b> '+esc(f.message)+'</p><p>'+esc(f.detail||'')+'</p><h4>Correction dans le laboratoire</h4><ol class="access-steps">'+diagnosticSteps(f.code).map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol><button class="btn" data-access-locate="'+i+'" '+(!device(lab,f.at)&&!f.link?'disabled':'')+'>Localiser sur la grille</button></article>'}).join('');
 const traceStatus=trace?'<div class="access-test-result '+(trace.ok?'access-pass':'access-failed')+'"><strong>'+esc(trace.protocol||'ICMP')+' · '+(trace.ok?'Test réussi':'Test échoué')+'</strong><small>'+esc(device(lab,trace.source)?.name||trace.sourceIP||'Source')+' → '+esc(trace.target||'Destination')+'</small></div>':'<p class="lab-notice">Aucun test de bout en bout sélectionné ici. Les états ci-dessous concernent uniquement les liaisons physiques virtuelles. Lancez un ping pour analyser la communication complète.</p>';
 const dlg=showProjectDialog('Diagnostic détaillé',traceStatus+(checks.length?'<h4>Contrôles physiques '+(link?'de la liaison':'Internet')+'</h4><div class="access-checks">'+checks.map(c=>'<div><span class="access-state '+(c.ok?'good':'warning')+'">'+(c.ok?'✓':'!')+'</span><span><strong>'+esc(c.title)+'</strong><small>'+esc(c.message)+'</small></span></div>').join('')+'</div>':(!trace?'<p>Aucun accès Internet à analyser dans ce laboratoire. Ajoutez du matériel ou lancez un test entre deux équipements.</p>':''))+sections+(!faults.length&&checks.length?'<p class="lab-notice">Aucun défaut physique détecté sur les contrôles affichés. Un ping reste nécessaire pour valider la communication complète.</p>':'')+'<p class="access-footnote">Résultats calculés uniquement à partir du laboratoire virtuel.</p>');
 dlg.querySelectorAll('[data-access-locate]').forEach(b=>b.onclick=()=>{const f=locationButtons[+b.dataset.accessLocate];dlg.close();pro.tool='select';pro.selectedLink=f.link||null;if(device(lab,f.at))lab.selected=f.at;pro.port=f.pt||null;pro.inspector='ports';renderCanvas();renderInspector();renderConsole();$('.pro-canvas-shell')?.scrollIntoView({block:'nearest'});});
}
const accessTraceBase=renderTrace;
renderTrace=function(){accessTraceBase();if(pro.trace&&!pro.trace.ok&&pro.finished&&$('#pingSummary')&&!$('#accessTraceDetails')){const b=document.createElement('button');b.id='accessTraceDetails';b.className='btn primary';b.textContent='Voir le problème et la solution';b.onclick=()=>openDetailedDiagnostic();($('#pingSummary .pro-diagnosis')||$('#pingSummary')).append(b);}};
const accessInspectorBase=renderInspector;
renderInspector=function(){accessInspectorBase();const link=lab.links.find(l=>l.id===pro.selectedLink),d=currentDevice();if(!$('#deviceInspector')||(!link&&!isAccessModem(d)&&!isWanCloud(d)))return;const b=document.createElement('button');b.className='btn access-inspector-button';b.textContent=link?'Diagnostic de la liaison':'Diagnostic de l’accès Internet';b.onclick=()=>openDetailedDiagnostic(link);$('#deviceInspector').append(b);};
const accessInitBase=initLab;
initLab=function(){accessInitBase();$('#accessHelp').onclick=showAccessHelp;$('#accessDiagnostic').onclick=()=>openDetailedDiagnostic();};
render();
