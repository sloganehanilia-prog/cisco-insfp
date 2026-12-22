/* Private, account-scoped cloud repository of virtual laboratory snapshots. */
const SITE_API='/api/netlab/projects',MAX_SNAPSHOT=2*1024*1024,MAX_PROJECTS=100;
const siteHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...siteHeaders,'Content-Type':'application/json; charset=utf-8'}});}
async function readJSON(request){if(!request.body)throw new Error('Corps JSON requis.');if(Number(request.headers.get('Content-Length'))>MAX_SNAPSHOT)throw new Error('Copie trop volumineuse (2 Mo maximum).');let r=request.body.getReader(),chunks=[],size=0;while(true){let {done,value}=await r.read();if(done)break;size+=value.byteLength;if(size>MAX_SNAPSHOT){await r.cancel();throw new Error('Copie trop volumineuse (2 Mo maximum).');}chunks.push(value);}let bytes=new Uint8Array(size),offset=0;for(let c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return JSON.parse(new TextDecoder().decode(bytes));}
function sanitizeProgress(p){let known=new Set(COMMANDS.map(c=>c.id));let ids=k=>Array.isArray(p?.[k])?[...new Set(p[k].filter(x=>typeof x==='string'&&known.has(x)))].slice(0,1000):[];let scores={};for(let e of ACADEMY_EXAMS){let n=p?.scores?.[e.id];if(n&&Number.isInteger(n.score)&&n.score>=0&&n.score<=20)scores[e.id]={score:n.score,date:typeof n.date==='string'?n.date.slice(0,40):''};}return {learned:ids('learned'),favorites:ids('favorites'),completed:Array.isArray(p?.completed)?p.completed.filter(x=>typeof x==='string'&&x.length<=80).slice(0,100):[],scores};}
async function cloudApi(request,env,url){
 let user=request.headers.get('oai-authenticated-user-id');if(!user)return reply({error:'Connectez-vous à votre compte ChatGPT pour utiliser les projets cloud.'},401);
 if(!env.BUCKET)return reply({error:'Stockage cloud non disponible. Utilisez la sauvegarde locale ou l’export JSON.'},503);
 if(request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Requête intersite refusée.'},403);
 const suffix=url.pathname.slice(SITE_API.length),isList=suffix==='',id=suffix.slice(1);
 if(!isList&&(!suffix.startsWith('/')||!/^[0-9a-f-]{36}$/.test(id)))return reply({error:'Identifiant invalide.'},404);
 const prefix='netlab-projects/'+encodeURIComponent(user)+'/',key=prefix+id;
 if(request.method==='GET'&&isList){let page=await env.BUCKET.list({prefix,limit:MAX_PROJECTS,include:['customMetadata']});return reply({projects:page.objects.map(o=>({id:o.key.slice(prefix.length),name:o.customMetadata?.name||'Laboratoire',created:o.customMetadata?.created||o.uploaded.toISOString()})).sort((a,b)=>b.created.localeCompare(a.created))});}
 if(request.method==='GET'&&!isList){let object=await env.BUCKET.get(key);if(!object)return reply({error:'Copie introuvable.'},404);return new Response(object.body,{headers:{...siteHeaders,'Content-Type':'application/json; charset=utf-8'}});}
 if(request.method==='POST'&&isList){
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply({error:'Format JSON requis.'},415);
  let data;try{data=await readJSON(request);}catch{return reply({error:'Copie JSON invalide ou supérieure à 2 Mo.'},400);}
  let name=typeof data?.name==='string'?data.name.trim():'';
  if(!name||name.length>60)return reply({error:'Nom de projet requis (60 caractères maximum).'},400);
  let error;try{error=labStateError(data.state)}catch{error='Structure du projet invalide.';}if(error)return reply({error},400);
  let list=await env.BUCKET.list({prefix,limit:MAX_PROJECTS});if(list.objects.length>=MAX_PROJECTS)return reply({error:'Limite de 100 copies cloud atteinte. Exportez ou supprimez les anciennes copies.'},409);
  let id=crypto.randomUUID(),created=new Date().toISOString(),doc={id,name,created,state:data.state,progress:sanitizeProgress(data.progress)};
  await env.BUCKET.put(prefix+id,JSON.stringify(doc),{httpMetadata:{contentType:'application/json'},customMetadata:{name,created}});return reply({id,name,created},201);
 }
 if(request.method==='DELETE'&&!isList){let object=await env.BUCKET.head(key);if(!object)return reply({error:'Copie introuvable.'},404);await env.BUCKET.delete(key);return reply({deleted:true});}
 return reply({error:'Méthode non autorisée.'},405);
}
export default {async fetch(request,env){let url=new URL(request.url);try{
 if(url.pathname===SITE_API||url.pathname.startsWith(SITE_API+'/'))return await cloudApi(request,env,url);
 if(!['GET','HEAD'].includes(request.method))return reply({error:'Méthode non autorisée.'},405);
 const path=url.pathname==='/'?'/index.html':url.pathname,asset=Object.hasOwn(SITE_ASSETS,path)?SITE_ASSETS[path]:null;
 if(!asset)return new Response('Page introuvable.',{status:404,headers:siteHeaders});
 const body=request.method==='HEAD'?null:asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
 return new Response(body,{headers:{...siteHeaders,'Content-Type':asset.type}});
 }catch(e){console.error('NetLab request failed',e?.name||'Error');return reply({error:'Erreur de service. Réessayez ou utilisez les sauvegardes locales.'},500);}
}};
