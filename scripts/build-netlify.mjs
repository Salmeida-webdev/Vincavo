import {cp,rm,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await rm('dist/site',{recursive:true,force:true});
await cp('public','dist/site',{recursive:true});
const read=path=>readFile('public/'+path,'utf8');
const [qr,catalog,landing,app]=await Promise.all(['qr.js','catalog-data.js','landing.js','app.js'].map(read));
// The application has four local modules with explicit, fixed exports.
const wrap=(source,names)=>'(()=>{\n'+source.replace(/^export /gm,'')+'\nreturn {'+names+'};\n})()';
const imports=/^import \{qrSvg\} from '\.\/qr\.js';\nimport \{catalogData\} from '\.\/catalog-data\.js';\nimport \{landingContent,selectStage\} from '\.\/landing\.js';\n/;
if(!imports.test(app))throw Error('Importações da aplicação alteradas');
const bundle=[
 '(()=>{\n"use strict";',
 'const {qrSvg}='+wrap(qr,'qrSvg')+';',
 'const {catalogData}='+wrap(catalog,'catalogData')+';',
 'const {landingContent,selectStage}='+wrap(landing,'landingContent,selectStage')+';',
 app.replace(imports,''),
 '})();'
].join('\n');
const hash=createHash('sha256').update(bundle).digest('base64');
await writeFile('dist/site/vincavo.bundle.js',bundle);
let html=await readFile('dist/site/index.html','utf8');
const pattern=/<script type="module" src="\/app\.js"><\/script>/;
if(!pattern.test(html))throw Error('Entrada HTML não encontrada');
html=html.replace(pattern,'<script src="/vincavo.bundle.js" integrity="sha256-'+hash+'" crossorigin="anonymous" defer></script>');
await writeFile('dist/site/index.html',html);
const csp="default-src 'self'; script-src 'sha256-"+hash+"' 'strict-dynamic' 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'";
await writeFile('dist/site/_headers','/*\n  Content-Security-Policy: '+csp+'\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(self), microphone=(), geolocation=()\n/sw.js\n  Cache-Control: no-cache\n');
let sw=await read('sw.js');
sw=sw.replace('vincavo-shell-v3','vincavo-shell-v4').replace("'/app.js'","'/vincavo.bundle.js'");
await writeFile('dist/site/sw.js',sw);
console.log('Netlify build pronto em dist/site');
