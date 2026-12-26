const upstream='https://vincavo-api.lmxsds.workers.dev';
export const config={path:'/api/*'};
export default async function handler(req,context){
 const secret=process.env.VINCAVO_PROXY_SECRET;
 if(!secret)return Response.json({error:'Serviço indisponível.'},{status:503});
 const url=new URL(req.url);
 if(!['GET','POST','HEAD'].includes(req.method))return new Response(null,{status:405});
 const origin=req.headers.get('origin');
 if(origin&&origin!==url.origin)return new Response(null,{status:403});
 if(!origin&&req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403});
 const h=new Headers();
 for(const k of ['content-type','cookie','authorization'])if(req.headers.has(k))h.set(k,req.headers.get(k));
 h.set('x-vincavo-proxy',secret);
 if(context.ip)h.set('x-vincavo-client-ip',context.ip);
 h.set('origin',upstream);
 try{
  const res=await fetch(upstream+url.pathname+url.search,{method:req.method,headers:h,...(!['GET','HEAD'].includes(req.method)?{body:await req.arrayBuffer()}:{}),redirect:'error',signal:AbortSignal.timeout(18000)});
  const out=new Headers(res.headers);
  out.delete('content-security-policy');out.delete('transfer-encoding');out.set('cache-control','no-store');
  return new Response(res.body,{status:res.status,headers:out});
 }catch{return Response.json({error:'Servidor temporariamente indisponível.'},{status:503});}
}
