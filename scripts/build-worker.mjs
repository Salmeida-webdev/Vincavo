import {readFile,mkdir,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const [schema,catalog,seed,worker]=await Promise.all(['migrations/0001.sql','public/catalog.json','src/seed.js','worker/index.js'].map(read));
await mkdir('dist/worker',{recursive:true});
await writeFile('dist/worker/index.mjs',['const ASSETS={};','const SCHEMA='+JSON.stringify(schema)+';','const CATALOG='+catalog+';','const PREVIEW=false;',seed,worker].join('\n'));
