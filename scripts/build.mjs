import {readFile,readdir,mkdir,writeFile,rm,copyFile} from 'node:fs/promises';
import {extname,join} from 'node:path';
const root=new URL('../',import.meta.url),path=p=>new URL(p,root);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
let assets={};
async function walk(dir,prefix=''){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const name=prefix+'/'+e.name,file=join(dir,e.name);
  if(e.isDirectory())await walk(file,name);
  else assets[name]={type:mime[extname(file)]||'application/octet-stream',body:(await readFile(file)).toString('base64')};
 }
}
await walk(path('public').pathname);
const source=await readFile(path('worker/index.js'),'utf8'),schema=await readFile(path('migrations/0001.sql'),'utf8'),catalog=await readFile(path('public/catalog.json'),'utf8'),seed=await readFile(path('src/seed.js'),'utf8');
await rm(path('dist'),{recursive:true,force:true});
await mkdir(path('dist/server'),{recursive:true});await mkdir(path('dist/.openai'),{recursive:true});
await writeFile(path('dist/server/index.js'),['const ASSETS='+JSON.stringify(assets)+';','const SCHEMA='+JSON.stringify(schema)+';','const CATALOG='+catalog+';','const PREVIEW='+String(process.env.VINCAVO_PREVIEW==='true')+';',seed,source].join('\n'));
// Sites hosting configuration is not required for local tests.
console.log('Vincavo Worker built with '+Object.keys(assets).length+' assets');
