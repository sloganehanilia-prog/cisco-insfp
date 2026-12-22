// Portable static export for Vercel; the original web/ files remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const web=path.join(root,'web'),dist=path.join(root,'dist');
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist,{recursive:true});
fs.cpSync(web,dist,{recursive:true});
fs.copyFileSync(path.join(root,'scripts','vercel-local.js'),path.join(dist,'vercel-local.js'));
const index=path.join(dist,'index.html'),html=fs.readFileSync(index,'utf8');
if(!html.includes('</body>'))throw Error('index.html incomplet');
fs.writeFileSync(index,html.replace('</body>','<script src="vercel-local.js"></script></body>'));
console.log('NetLab — export Vercel : '+fs.readdirSync(dist).length+' fichiers.');
