import {createServer} from 'node:http';
import {mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {LocalD1} from './database.mjs';
execFileSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit',env:{...process.env,VINCAVO_PREVIEW:'true'}});
const worker=(await import('../dist/server/index.js')).default;
mkdirSync('.data',{recursive:true});
const db=new LocalD1('.data/vincavo.sqlite');
createServer(async(req,res)=>{
 try{
  let chunks=[];for await(const c of req)chunks.push(c);
  let body=Buffer.concat(chunks),url='http://'+(req.headers.host||'localhost:3000')+req.url;
  let request=new Request(url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body}: {})});
  let response=await worker.fetch(request,{DB:db});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){console.error(e);res.writeHead(500);res.end('Erro interno')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Vincavo local disponível'));
