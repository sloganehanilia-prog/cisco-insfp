// Only the hosting-dependent cloud UI is adapted. No network simulation changes.
const vercelLabInitBase=initLab;
function vercelLocalNotice(){
  showProjectDialog('Enregistrer et retrouver vos projets',
    '<p class="lab-notice">Cette édition Vercel conserve les projets et la progression dans le navigateur. Le stockage cloud privé de ChatGPT n’est pas connecté à cet hébergement.</p><p>Pour déplacer un laboratoire vers un autre appareil, exportez son fichier JSON puis importez-le sur cet appareil.</p><div class="button-row"><button class="btn primary" id="vercelSaveLocal">Sauvegarder sur cet appareil</button><button class="btn" id="vercelOpenLocal">Mes projets locaux</button></div>');
  $('#vercelSaveLocal').onclick=saveProjectDialog;
  $('#vercelOpenLocal').onclick=openProjectsDialog;
}
initLab=function(){
  vercelLabInitBase();
  const button=$('#academyCloud');
  if(button){button.textContent='Stockage & portabilité';button.title='Sauvegardes locales et export JSON';button.onclick=vercelLocalNotice;}
};
if(route()==='lab'){
  const button=$('#academyCloud');
  if(button){button.textContent='Stockage & portabilité';button.title='Sauvegardes locales et export JSON';button.onclick=vercelLocalNotice;}
}
