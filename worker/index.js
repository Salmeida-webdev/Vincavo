/* Vincavo API. The build embeds ASSETS, SCHEMA, CATALOG and seed(). */
const roles=['Administrador','Gestor operacional','Atendente','Despachante','Técnico interno','Técnico externo','Estoquista','Operador de caixa','Financeiro','Cliente'];
const grants={
 'Administrador':['*'],'Gestor operacional':['*'],
 'Atendente':['clients','equipment','orders','quotes','visits','messages','units','custody','requests'],
 'Despachante':['clients','equipment','orders','visits','team','transfers','custody','requests'],
 'Técnico interno':['clients','equipment','orders','quotes','products','warranties','devices','alerts'],
 'Técnico externo':['clients','equipment','orders','visits','products','transfers','sales','warranties','devices','alerts','custody'],
 'Estoquista':['products','suppliers','purchases','transfers','orders','movements'],
 'Operador de caixa':['sales','orders','quotes','products','finance'],
 'Financeiro':['finance','sales','quotes','orders','contracts','purchases'],
 'Cliente':['clients','equipment','orders','quotes','visits','warranties','contracts','messages','requests']
};
const writeKinds={
 'Atendente':['clients','equipment','orders','quotes','visits','messages','requests','custody'],
 'Despachante':['visits','orders','transfers','custody','requests'],
 'Técnico interno':['orders','devices','alerts'],
 'Técnico externo':['orders','visits','transfers','sales','alerts','custody'],
 'Estoquista':['products','suppliers','purchases','transfers'],
 'Operador de caixa':['sales','finance'],
 'Financeiro':['finance'],
 'Cliente':[]
};
const id=()=>crypto.randomUUID(), now=()=>new Date().toISOString();
const enc=new TextEncoder();
const hex=(b)=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function digest(s){return hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))}
async function hashPassword(p,salt=id()){
 const key=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256);
 return salt+':'+hex(bits);
}
function same(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const first=(db,sql,...args)=>stmt(db,sql,...args).first();
const all=async(db,sql,...args)=>(await stmt(db,sql,...args).all()).results||[];
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function readAllowed(u,k){return (u.custom?.read||grants[u.role]||[]).some(x=>x==='*'||x===k)}
function writeAllowed(u,k){return u.role==='Administrador'||(u.custom?.write?u.custom.write.includes(k):['Gestor operacional'].includes(u.role)||(writeKinds[u.role]||[]).includes(k))}
function decode(r){return r?{...r,data:JSON.parse(r.data||'{}')}:null}
async function record(db,tenant,rid,kind){let r=await first(db,'SELECT * FROM records WHERE id=? AND tenant_id=?',rid,tenant);if(!r||kind&&r.kind!==kind)fail('Registro não encontrado.',404);return decode(r)}
async function canReadRecord(db,u,r){
 if(!readAllowed(u,r.kind)||!visible(u,r))return false;
 if(u.role==='Cliente'&&['quotes','visits','warranties'].includes(r.kind)){
  let o=await record(db,u.tenant_id,r.data.orderId,'orders');return o.data.clientId===u.client_id;
 }
 return true;
}
function visible(u,r){
 if(u.role==='Cliente'){
  if(r.kind==='clients')return r.id===u.client_id;
  if(['orders','equipment','contracts','messages','requests'].includes(r.kind))return r.data.clientId===u.client_id;
  return true;
 }
 if(u.role==='Técnico externo'&&r.kind==='orders')return r.data.technician===u.id;
 return true;
}
function eventStmt(db,u,action,kind,rid,detail={}){return stmt(db,'INSERT INTO events(id,tenant_id,user_id,action,kind,record_id,detail,created_at) VALUES(?,?,?,?,?,?,?,?)',id(),u.tenant_id,u.id,action,kind,rid,JSON.stringify(detail),now())}
function json(data,status=200,headers={}){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}})}
function cookie(req,token,clear=false){return 'vincavo_session='+token+'; Path=/; HttpOnly; SameSite=Strict; '+(new URL(req.url).protocol==='https:'?'Secure; ':'')+'Max-Age='+(clear?0:28800)}
async function auth(req,db){
 const raw=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('vincavo_session='))?.slice(16) || (req.headers.get('authorization')||'').replace(/^Bearer /,'');
 if(!raw)fail('Entre para continuar.',401);
 const u=await first(db,'SELECT u.id,u.tenant_id,u.name,u.email,u.role,u.client_id,t.settings FROM sessions s JOIN users u ON u.id=s.user_id JOIN tenants t ON t.id=u.tenant_id WHERE s.token_hash=? AND s.expires>? AND u.active=1',await digest(raw),Date.now());
 if(!u)fail('Sessão expirada.',401);let settings=JSON.parse(u.settings||'{}');u.custom=settings.permissions?.[u.role];delete u.settings;return u;
}
function splitSchema(){
 let list=[],buf='',trigger=false;
 for(let line of SCHEMA.split('\n')){line=line.trim();if(!line||line.startsWith('--')||line.startsWith('PRAGMA'))continue;
  if(line.startsWith('CREATE TRIGGER'))trigger=true;
  buf+=(buf?' ':'')+line;
  if((!trigger&&line.endsWith(';'))||(trigger&&line==='END;')){list.push(buf);buf='';trigger=false}
 }return list;
}
let initPromise;
async function init(db,preview){
 if(!preview)return;
 if(!initPromise)initPromise=(async()=>{
  if(!await first(db,"SELECT name FROM sqlite_master WHERE type='table' AND name='attachment_visibility'"))await db.batch(splitSchema().map(sql=>db.prepare(sql)));
  await seed(db);
 })().catch(e=>{initPromise=null;throw e});
 await initPromise;
}
async function validate(db,u,kind,data,existing){
 const spec=Object.hasOwn(CATALOG,kind)?CATALOG[kind]:null; if(!spec||!spec.fields.length)fail('Módulo inválido.');
 if(!data||typeof data!=='object'||Array.isArray(data))fail('Dados inválidos.');
 const clean={};
 for(const [key,label,type] of spec.fields){
  let val=data[key];if(val===undefined||val===null||val==='')continue;
  if(type==='number'||type==='money'){val=Number(val);let min=['lat','lng'].includes(key)?-180:0;if(!Number.isFinite(val)||val<min||val>1e10)fail(label+' inválido.');}
  else {val=String(val).trim();if(val.length>5000)fail(label+' muito longo.');}
  if(type?.startsWith('ref:')){let r=await record(db,u.tenant_id,val,type.slice(4));if(!visible(u,r))fail('Referência não autorizada.',403)}
  if(type==='user'){if(!await first(db,'SELECT id FROM users WHERE id=? AND tenant_id=? AND active=1',val,u.tenant_id))fail('Técnico inválido.')}
  if(type?.startsWith('select:')&&!type.slice(7).split('|').includes(val))fail(label+' inválido.');
  clean[key]=val;
 }
 if(kind==='orders'&&clean.equipmentId&&clean.clientId){let e=await record(db,u.tenant_id,clean.equipmentId,'equipment');if(e.data.clientId!==clean.clientId)fail('Equipamento não pertence ao cliente.')}
 if(kind==='orders'&&(!clean.clientId||!clean.equipmentId))fail('Informe cliente e equipamento.');
 if(kind==='equipment'&&!clean.clientId)fail('Informe o cliente.');
 if(kind==='quotes'&&!clean.orderId)fail('Informe a ordem.');
 if(kind==='visits'){
  if(!clean.technician||!clean.start||!clean.duration||!clean.orderId)fail('Informe ordem, técnico, início e duração.');
  const start=Date.parse(clean.start),end=start+(clean.duration+(clean.travelTime||0))*60000;
  if(!Number.isFinite(start)||clean.duration<=0)fail('Horário inválido.');
  const visits=await all(db,"SELECT * FROM records WHERE tenant_id=? AND kind='visits' AND status NOT IN ('Cancelada','Finalizada')",u.tenant_id);
  for(const raw of visits){const v=decode(raw);if(v.id===existing?.id||v.data.technician!==clean.technician)continue;
   const a=Date.parse(v.data.start),b=a+((v.data.duration||0)+(v.data.travelTime||0))*60000;
   if(start<b&&end>a)fail('O técnico já possui uma visita ou bloqueio neste período.',409);
  }
 }
 return clean;
}
async function mutate(db,u,body){
 const {kind}=body; if(!writeAllowed(u,kind))fail('Sem permissão para alterar este módulo.',403);
 if(['audit','movements'].includes(kind))fail('Módulo somente leitura.',403);
 const existing=body.id?await record(db,u.tenant_id,body.id,kind):null;
 if(existing&&!await canReadRecord(db,u,existing))fail('Acesso negado.',403);
 if(existing&&body.version!==existing.version)fail('Registro alterado em outro dispositivo. Recarregue antes de salvar.',409);
 if(existing&&kind==='quotes'&&existing.status!=='Rascunho')fail('Orçamento enviado é preservado. Crie uma nova versão.',409);
 if(kind==='sales'&&body.status==='Recebida')fail('Use a ação de recebimento.');
 let name=String(body.name||'').trim();
 if(kind==='orders'&&!existing){let counter=await first(db,"INSERT INTO counters(tenant_id,kind,value) VALUES(?,'orders',2000) ON CONFLICT(tenant_id,kind) DO UPDATE SET value=value+1 RETURNING value",u.tenant_id);name='OS-'+counter.value+(name?' · '+name:'');}
 if(!name||name.length>180)fail('Informe um nome válido.');
 const data=await validate(db,u,kind,body.data||{},existing);
 const spec=CATALOG[kind];let status=body.status||(spec.statuses?.[0]||'Ativo');
 if(spec.statuses&&!spec.statuses.includes(status))fail('Estado inválido.');
 if(kind==='quotes'&&status==='Aprovado')fail('Use a aprovação do cliente.');
 if(kind==='purchases'&&['Recebida','Parcialmente recebida'].includes(status))fail('Use o recebimento de compra.');
 const rid=existing?.id||id(),stamp=now();
 let batch=[];
 if(existing)batch.push(stmt(db,'UPDATE records SET name=?,status=?,data=?,version=version+1,updated_at=? WHERE id=? AND tenant_id=? AND version=?',name,status,JSON.stringify(data),stamp,rid,u.tenant_id,existing.version));
 else batch.push(stmt(db,'INSERT INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',rid,u.tenant_id,kind,name,status,JSON.stringify(data),stamp,stamp));
 if(kind==='products'&&!existing){let q=Number(data.quantity||0);if(!Number.isInteger(q))fail('Quantidade deve ser inteira.');
  batch.push(stmt(db,'INSERT INTO inventory(id,tenant_id,quantity,reserved) VALUES(?,?,?,0)',rid,u.tenant_id,q));}
 if(kind==='orders'&&existing&&status==='Cancelada')batch.push(stmt(db,"UPDATE reservations SET state='released' WHERE tenant_id=? AND order_id=? AND state='reserved'",u.tenant_id,rid));
 batch.push(eventStmt(db,u,existing?'Atualizado':'Criado',kind,rid));
 if(kind==='orders'&&(!existing||existing.status!==status)){
  let messageId=id(),message={clientId:data.clientId,channel:'WhatsApp simulado',body:'Ordem '+name+' · '+status};
  batch.push(stmt(db,'INSERT INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',messageId,u.tenant_id,'messages','Atualização · '+name,'Processada',JSON.stringify(message),stamp,stamp));
 }
 if(body.operationId){
  const op=String(body.operationId);if(!/^[a-zA-Z0-9_-]{8,100}$/.test(op))fail('Operação inválida.');
  batch.push(stmt(db,'INSERT INTO operations(id,tenant_id,user_id,result,created_at) VALUES(?,?,?,?,?)',op,u.tenant_id,u.id,JSON.stringify({id:rid,kind,name,status,data,version:(existing?.version||0)+1,created_at:existing?.created_at||stamp,updated_at:stamp,tenant_id:u.tenant_id}),stamp));
 }
 let result;try{result=await db.batch(batch)}catch(e){if(/Conflito de agenda|constraint|unique|check/i.test(String(e)))fail('Conflito de agenda, versão ou operação duplicada.',409);throw e}if(existing&&result[0]?.meta?.changes===0)fail('Conflito de versão.',409);
 return await record(db,u.tenant_id,rid,kind);
}
async function action(db,u,b){
 const op=String(b.operationId||'');if(!/^[a-zA-Z0-9_-]{8,100}$/.test(op))fail('Identificador de operação inválido.');
 let previous=await first(db,'SELECT result,user_id FROM operations WHERE tenant_id=? AND id=?',u.tenant_id,op);
 if(previous){if(previous.user_id!==u.id)fail('Acesso negado.',403);return JSON.parse(previous.result)}
 let batch=[],result={},stamp=now();
 const allow=(k)=>{if(!writeAllowed(u,k))fail('Sem permissão.',403)};
 if(b.action==='approveQuote'){
  let q=await record(db,u.tenant_id,b.id,'quotes'),o=await record(db,u.tenant_id,q.data.orderId,'orders');
  if(u.role==='Cliente'){if(o.data.clientId!==u.client_id)fail('Acesso negado.',403)}else allow('quotes');
  if(q.status!=='Enviado')fail('Orçamento indisponível para decisão.',409);
  let status=b.decision==='approve'?'Aprovado':b.decision==='reject'?'Recusado':'Alterações solicitadas';
  if(status!=='Aprovado'&&!String(b.reason||'').trim())fail('Informe a justificativa.');
  const d={...q.data,decisionAt:stamp,decisionReason:String(b.reason||'').slice(0,1000)};
  batch.push(stmt(db,'UPDATE records SET status=?,data=?,version=version+1,updated_at=? WHERE id=? AND tenant_id=? AND status=?',status,JSON.stringify(d),stamp,q.id,u.tenant_id,'Enviado'));
  if(status==='Aprovado')batch.push(stmt(db,"UPDATE records SET status='Orçamento aprovado',version=version+1,updated_at=? WHERE id=? AND tenant_id=?",stamp,o.id,u.tenant_id));
  batch.push(eventStmt(db,u,status,'quotes',q.id));result={id:q.id,status};
 }else if(['reserve','consume','release'].includes(b.action)){
  if(!['Administrador','Gestor operacional','Estoquista','Técnico interno','Técnico externo'].includes(u.role))fail('Sem permissão de estoque.',403);
  let order=await record(db,u.tenant_id,b.orderId,'orders');if(!visible(u,order))fail('Acesso negado.',403);
  await record(db,u.tenant_id,b.productId,'products');
  let qty=Number(b.quantity);if(!Number.isSafeInteger(qty)||qty<1||qty>10000)fail('Quantidade inválida.');
  let res=await first(db,'SELECT * FROM reservations WHERE tenant_id=? AND order_id=? AND product_id=?',u.tenant_id,b.orderId,b.productId);
  if(b.action==='reserve'){
   if(res)fail('Esta peça já possui movimentação nesta ordem.',409);
   let rid=id();batch.push(stmt(db,"INSERT INTO reservations(id,tenant_id,order_id,product_id,quantity,state) VALUES(?,?,?,?,?,'reserved')",rid,u.tenant_id,b.orderId,b.productId,qty));
   result={id:rid,state:'reserved'};
  }else{
   if(!res||res.state!=='reserved')fail('Reserva não disponível.',409);
   let state=b.action==='consume'?'used':'released';
   batch.push(stmt(db,"UPDATE reservations SET state=? WHERE id=? AND state='reserved'",state,res.id));
   batch.push(stmt(db,'INSERT INTO movements(id,tenant_id,product_id,order_id,quantity,type,created_at) VALUES(?,?,?,?,?,?,?)',id(),u.tenant_id,b.productId,b.orderId,res.quantity,state,stamp));
   result={id:res.id,state};
  }
  batch.push(eventStmt(db,u,b.action,'products',b.productId,result));
 }else if(b.action==='payment'){
  if(!['Administrador','Gestor operacional','Operador de caixa','Financeiro','Técnico externo'].includes(u.role))fail('Sem permissão.',403);
  let order=await record(db,u.tenant_id,b.orderId,'orders');if(!visible(u,order))fail('Acesso negado.',403);
  let cents=Math.round(Number(b.amount)*100);if(!Number.isSafeInteger(cents)||cents<=0||cents>1e10)fail('Valor inválido.');
  if(!['Pix','Dinheiro','Crédito','Débito','Combinado'].includes(b.method))fail('Forma inválida.');
  let pid=id();batch.push(stmt(db,'INSERT INTO payments(id,tenant_id,order_id,amount,method,created_at,operation_id) VALUES(?,?,?,?,?,?,?)',pid,u.tenant_id,b.orderId,cents,b.method,stamp,op));
  let data={orderId:b.orderId,amount:cents/100,method:b.method};
  batch.push(stmt(db,'INSERT INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',pid,u.tenant_id,'sales','Recebimento '+order.name,'Recebida',JSON.stringify(data),stamp,stamp));
  batch.push(eventStmt(db,u,'Recebido','sales',pid,data));result={id:pid,amount:cents/100};
 }else if(b.action==='customerRequest'){
  if(u.role!=='Cliente'||!u.client_id)fail('Acesso negado.',403);
  if(!['Manutenção','Visita','Reagendamento','Alteração','Avaliação'].includes(b.type)||!String(b.notes||'').trim())fail('Informe o tipo e a descrição.');
  if(b.equipmentId){let e=await record(db,u.tenant_id,b.equipmentId,'equipment');if(e.data.clientId!==u.client_id)fail('Acesso negado.',403)}
  if(b.orderId){let o=await record(db,u.tenant_id,b.orderId,'orders');if(o.data.clientId!==u.client_id)fail('Acesso negado.',403)}
  let rid=id(),data={clientId:u.client_id,type:b.type,notes:String(b.notes).slice(0,5000),equipmentId:b.equipmentId||'',orderId:b.orderId||''};
  batch.push(stmt(db,'INSERT INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',rid,u.tenant_id,'requests',b.type+' · cliente','Pendente',JSON.stringify(data),stamp,stamp));
  batch.push(eventStmt(db,u,'Solicitação recebida','requests',rid));result={id:rid};
 }else if(b.action==='mobileStock'){
  if(!['Administrador','Gestor operacional','Estoquista','Técnico externo'].includes(u.role))fail('Sem permissão.',403);
  await record(db,u.tenant_id,b.productId,'products');
  if(!await first(db,'SELECT id FROM users WHERE id=? AND tenant_id=?',b.technician,u.tenant_id))fail('Técnico inválido.');
  if(u.role==='Técnico externo'&&u.id!==b.technician)fail('Acesso negado.',403);
  let q=Number(b.quantity);if(!Number.isSafeInteger(q)||q<1||!['dispatch','return','use'].includes(b.type))fail('Movimentação inválida.');
  let mid=id();batch.push(stmt(db,'INSERT INTO mobile_moves(id,tenant_id,product_id,technician,quantity,type,created_at) VALUES(?,?,?,?,?,?,?)',mid,u.tenant_id,b.productId,b.technician,q,b.type,stamp));
  batch.push(eventStmt(db,u,'Carga móvel','products',b.productId,{quantity:q,type:b.type}));result={id:mid};
 }else if(b.action==='receivePurchase'){
  allow('purchases');let purchase=await record(db,u.tenant_id,b.id,'purchases'),q=Number(b.quantity);
  if(!Number.isSafeInteger(q)||q<1)fail('Quantidade inválida.');
  let rid=id();batch.push(stmt(db,'INSERT INTO purchase_receipts(id,tenant_id,purchase_id,quantity,created_at) VALUES(?,?,?,?,?)',rid,u.tenant_id,purchase.id,q,stamp));
  let amount=q*Number(purchase.data.cost||0),data={type:'Conta a pagar',amount,due:purchase.data.expected,notes:purchase.name};
  batch.push(stmt(db,'INSERT INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',id(),u.tenant_id,'finance','Compra · '+purchase.name,'Pendente',JSON.stringify(data),stamp,stamp));
  batch.push(eventStmt(db,u,'Compra recebida','purchases',purchase.id,{quantity:q}));result={id:rid};
 }else if(b.action==='cashOpen'||b.action==='cashClose'){
  allow('sales');let amount=Math.round(Number(b.amount||0)*100);if(!Number.isSafeInteger(amount)||amount<0)fail('Valor inválido.');
  if(b.action==='cashOpen'){
   if(await first(db,"SELECT id FROM cash_sessions WHERE tenant_id=? AND user_id=? AND state='open'",u.tenant_id,u.id))fail('Caixa já aberto.',409);
   let cid=id();batch.push(stmt(db,"INSERT INTO cash_sessions(id,tenant_id,user_id,opening,state,created_at) VALUES(?,?,?,?,'open',?)",cid,u.tenant_id,u.id,amount,stamp));result={id:cid};
  }else{
   let c=await first(db,"SELECT id FROM cash_sessions WHERE tenant_id=? AND user_id=? AND state='open'",u.tenant_id,u.id);if(!c)fail('Nenhum caixa aberto.',409);
   batch.push(stmt(db,"UPDATE cash_sessions SET state='closed',closing=?,closed_at=? WHERE id=?",amount,stamp,c.id));result={id:c.id};
  }
  batch.push(eventStmt(db,u,b.action,'sales',result.id));
 }else if(b.action==='preventive'){
  if(!['Administrador','Gestor operacional'].includes(u.role))fail('Sem permissão.',403);
  let contracts=(await all(db,"SELECT * FROM records WHERE tenant_id=? AND kind='contracts' AND status NOT IN ('Cancelado','Cancelada')",u.tenant_id)).map(decode),created=0;
  for(const c of contracts){
   let day=c.data.next,frequency=Number(c.data.frequency);
   if(!day||day>stamp.slice(0,10)||!Number.isInteger(frequency)||frequency<1||!c.data.equipmentId||!c.data.clientId)continue;
   let rid='preventive-'+c.id+'-'+day;
   if(await first(db,'SELECT id FROM records WHERE id=?',rid))continue;
   let data={clientId:c.data.clientId,equipmentId:c.data.equipmentId,priority:'Normal',due:day,defect:'Manutenção preventiva · '+c.name};
   let next=new Date(Date.parse(day)+frequency*86400000).toISOString().slice(0,10);
   await db.batch([stmt(db,'INSERT OR IGNORE INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',rid,u.tenant_id,'orders','Preventiva '+c.name,'Aberta',JSON.stringify(data),stamp,stamp),stmt(db,'UPDATE records SET data=?,version=version+1,updated_at=? WHERE id=? AND tenant_id=?',JSON.stringify({...c.data,next}),stamp,c.id,u.tenant_id),eventStmt(db,u,'Preventiva gerada','orders',rid)]);created++;
  }
  result={created};
 }else if(b.action==='deviceKey'){
  allow('devices');await record(db,u.tenant_id,b.id,'devices');let key=id()+id();
  batch.push(stmt(db,'INSERT OR REPLACE INTO device_keys(device_id,tenant_id,key_hash) VALUES(?,?,?)',b.id,u.tenant_id,await digest(key)));
  batch.push(eventStmt(db,u,'Credencial renovada','devices',b.id));result={key};
 }else if(b.action==='simulate'){
  allow('devices');let d=await record(db,u.tenant_id,b.id,'devices');
  return await ingest(db,d,{id:op,value:Number(b.value),measuredAt:b.measuredAt},u);
 }else fail('Ação desconhecida.');
 batch.push(stmt(db,'INSERT INTO operations(id,tenant_id,user_id,result,created_at) VALUES(?,?,?,?,?)',op,u.tenant_id,u.id,JSON.stringify(b.action==='deviceKey'?{created:true}:result),stamp));
 try{await db.batch(batch)}catch(e){
  let p=await first(db,'SELECT result,user_id FROM operations WHERE tenant_id=? AND id=?',u.tenant_id,op);
  if(p&&p.user_id===u.id)return JSON.parse(p.result);
  if(/constraint|unique|check|inválido|insuficiente|excedida|indisponível/i.test(String(e)))fail('Conflito de estoque ou operação duplicada.',409);throw e;
 }
 return result;
}
async function ingest(db,d,b,u){
 const value=Number(b.value);if(!Number.isFinite(value)||Math.abs(value)>1e9)fail('Leitura inválida.');
 const measured=b.measuredAt||now();if(!Number.isFinite(Date.parse(measured)))fail('Data inválida.');
 const rid=d.id+'-'+String(b.id||id()).slice(0,100),stamp=now();
 if(await first(db,'SELECT id FROM readings WHERE id=? AND tenant_id=?',rid,d.tenant_id))return {duplicate:true};
 let batch=[stmt(db,'INSERT OR IGNORE INTO readings(id,tenant_id,device_id,value,metric,measured_at,received_at) VALUES(?,?,?,?,?,?,?)',rid,d.tenant_id,d.id,value,d.data.metric||'Temperatura',new Date(measured).toISOString(),stamp)];
 if(value>Number(d.data.limit||0)){
  // A stable alert key and INSERT OR IGNORE prevent duplicate open occurrences.
  let alertId='alert-'+d.id,orderId='iot-order-'+d.id;
  let existing=await first(db,'SELECT status FROM records WHERE id=? AND tenant_id=?',alertId,d.tenant_id);
  if(!existing||existing.status==='Resolvida'){
   let e=await record(db,d.tenant_id,d.data.equipmentId,'equipment');
   let od={clientId:e.data.clientId,equipmentId:e.id,priority:'Alta',defect:'Alerta de '+d.data.metric};
   batch.push(stmt(db,'INSERT OR IGNORE INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',orderId,d.tenant_id,'orders','Manutenção IoT','Aberta',JSON.stringify(od),stamp,stamp));
   batch.push(stmt(db,'INSERT OR REPLACE INTO records(id,tenant_id,kind,name,status,data,version,created_at,updated_at) VALUES(?,?,?,?,?,?,COALESCE((SELECT version+1 FROM records WHERE id=?),1),?,?)',alertId,d.tenant_id,'alerts','Limite excedido','Aberta',JSON.stringify({deviceId:d.id,orderId,notes:'Leitura '+value}),alertId,stamp,stamp));
  }
 }
 if(u)batch.push(eventStmt(db,u,'Leitura recebida','devices',d.id,{value}));
 await db.batch(batch);return {id:rid,received:true};
}
async function getUserData(db,u){
 let rows=(await all(db,'SELECT * FROM records WHERE tenant_id=? ORDER BY updated_at DESC LIMIT 5000',u.tenant_id)).map(decode);
 const orders=new Map(rows.filter(r=>r.kind==='orders').map(r=>[r.id,r]));
 rows=rows.filter(r=>readAllowed(u,r.kind)&&visible(u,r));
 if(u.role==='Cliente')rows=rows.filter(r=>!['quotes','visits','warranties'].includes(r.kind)||orders.get(r.data.orderId)?.data.clientId===u.client_id).map(r=>{
  if(r.kind==='orders'){let {notes,...safe}=r.data;return {...r,data:safe}}return r;
 });
 const ids=new Set(rows.map(r=>r.id));
 let [inventory,reservations,events,readings,users,tenant,movements,mobileStock,cashSessions]=await Promise.all([
  readAllowed(u,'products')?all(db,'SELECT * FROM inventory WHERE tenant_id=?',u.tenant_id):[],
  readAllowed(u,'products')?all(db,'SELECT * FROM reservations WHERE tenant_id=?',u.tenant_id):[],
  readAllowed(u,'audit')?all(db,'SELECT * FROM events WHERE tenant_id=? ORDER BY created_at DESC LIMIT 100',u.tenant_id):[],
  readAllowed(u,'devices')?all(db,'SELECT * FROM readings WHERE tenant_id=? ORDER BY measured_at DESC LIMIT 1000',u.tenant_id):[],
  u.role==='Cliente'?[]:all(db,'SELECT id,name,role,email,active FROM users WHERE tenant_id=?',u.tenant_id),
  first(db,'SELECT id,name,segment,settings FROM tenants WHERE id=?',u.tenant_id),
  readAllowed(u,'movements')?all(db,'SELECT * FROM movements WHERE tenant_id=? ORDER BY created_at DESC LIMIT 500',u.tenant_id):[],
  readAllowed(u,'transfers')||readAllowed(u,'products')?all(db,'SELECT * FROM mobile_stock WHERE tenant_id=?',u.tenant_id):[],
  readAllowed(u,'sales')?all(db,'SELECT * FROM cash_sessions WHERE tenant_id=? AND user_id=? ORDER BY created_at DESC LIMIT 20',u.tenant_id,u.id):[]
 ]);
 if(u.role==='Técnico externo')reservations=reservations.filter(r=>ids.has(r.order_id));
 return {user:u,tenant,records:rows,inventory,reservations,events,readings,users,movements,mobileStock,cashSessions,permissions:Object.fromEntries(Object.keys(CATALOG).map(k=>[k,{read:readAllowed(u,k),write:writeAllowed(u,k)}]))};
}
async function bodyJson(req){let t=await req.text();if(t.length>7100000)fail('Arquivo ou solicitação muito grande.',413);try{return JSON.parse(t||'{}')}catch{fail('JSON inválido.')}}
async function handle(req,env){
 const url=new URL(req.url),p=url.pathname;
 let db=env.DB;
 if(!p.startsWith('/api/')){
  let asset=ASSETS[p==='/'?'/index.html':p];
  if(!asset)return new Response('Página não encontrada',{status:404});
  const bytes=Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));
  return new Response(bytes,{headers:{'content-type':asset.type,'cache-control':p.startsWith('/assets/')?'public,max-age=86400':'no-cache','x-content-type-options':'nosniff','referrer-policy':'same-origin','content-security-policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"}});
 }
 if(!db)return json({error:'Banco D1 não configurado.'},503);
 if(env.PROXY_SECRET&&!same(req.headers.get('x-vincavo-proxy'),env.PROXY_SECRET))fail('Acesso negado.',403);
 const preview=PREVIEW||env.DEMO_MODE==='true';
 const showcase=!!env.DEMO_DB&&env.SHOWCASE==='true';
 const session=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('vincavo_session='))?.slice(16)||(req.headers.get('authorization')||'').replace(/^Bearer /,'');
 if(showcase&&session.startsWith('d.'))db=env.DEMO_DB;
 if(showcase&&p==='/api/login'&&req.method==='POST'){
  const credentials=await req.clone().json().catch(()=>({}));
  if(String(credentials.email||'').trim().toLowerCase().endsWith('@demo.vincavo.local'))db=env.DEMO_DB;
 }
 if(showcase&&(p==='/api/demo-profiles'||db===env.DEMO_DB))await init(env.DEMO_DB,true);
 else await init(db,preview);
 if(req.method!=='GET'&&req.method!=='HEAD'){
  const origin=req.headers.get('origin');
  if(origin&&origin!==url.origin)fail('Origem não autorizada.',403);
  if(!origin&&req.headers.get('sec-fetch-site')==='cross-site')fail('Origem não autorizada.',403);
 }
 if(p==='/api/demo-profiles'&&req.method==='GET'){
  if(!preview&&!showcase) return json({enabled:false});
  const sample=showcase?env.DEMO_DB:db;
  return json({enabled:true,password:'Vincavo@2026',tenants:await all(sample,"SELECT id,name,segment FROM tenants WHERE id IN ('demo-eletron','demo-clima','demo-industria')"),profiles:await all(sample,"SELECT id,tenant_id,name,email,role FROM users WHERE active=1 AND email LIKE '%@demo.vincavo.local' AND tenant_id IN ('demo-eletron','demo-clima','demo-industria') ORDER BY id")});
 }
 if(p==='/api/login'&&req.method==='POST'){
  let b=await bodyJson(req),email=String(b.email||'').trim().toLowerCase(),key=await digest(email+'|'+(req.headers.get('x-vincavo-client-ip')||req.headers.get('cf-connecting-ip')||'local'));
  let attempt=await first(db,'SELECT * FROM login_attempts WHERE key=?',key);
  if(attempt&&Date.now()-attempt.since<900000&&attempt.count>=15)fail('Muitas tentativas. Tente novamente em 15 minutos.',429);
  let user=await first(db,'SELECT * FROM users WHERE email=? AND active=1',email);
  let salt=user?.password_hash?.split(':')[0]||'invalid-salt';
  let ok=same(await hashPassword(String(b.password||'').slice(0,256),salt),user?.password_hash);
  if(!ok){
   await stmt(db,'INSERT INTO login_attempts(key,count,since) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN since<? THEN 1 ELSE count+1 END,since=CASE WHEN since<? THEN excluded.since ELSE since END',key,Date.now(),Date.now()-900000,Date.now()-900000).run();
   fail('E-mail ou senha inválidos.',401);
  }
  let token=(showcase&&db===env.DEMO_DB?'d.':'')+id()+id();await db.batch([stmt(db,'INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)',await digest(token),user.id,Date.now()+28800000),stmt(db,'DELETE FROM login_attempts WHERE key=?',key)]);
  return json({ok:true},200,{'set-cookie':cookie(req,token)});
 }
 if(p==='/api/telemetry'&&req.method==='POST'){
  let key=(req.headers.get('authorization')||'').replace(/^Bearer /,'');
  let k=await first(db,'SELECT device_id,tenant_id FROM device_keys WHERE key_hash=?',await digest(key));
  if(!key||!k)fail('Credencial de dispositivo inválida.',401);
  let d=await record(db,k.tenant_id,k.device_id,'devices');
  return json(await ingest(db,d,await bodyJson(req),null));
 }
 const u=await auth(req,db);
 if(p==='/api/logout'&&req.method==='POST'){
  let raw=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('vincavo_session='))?.slice(16)||(req.headers.get('authorization')||'').replace(/^Bearer /,'');
  await stmt(db,'DELETE FROM sessions WHERE token_hash=?',await digest(raw||'')).run();
  return json({ok:true},200,{'set-cookie':cookie(req,'',true)});
 }
 if(p==='/api/bootstrap'&&req.method==='GET')return json(await getUserData(db,u));
 if(p==='/api/password'&&req.method==='POST'){
  if(showcase&&db===env.DEMO_DB)fail('A senha dos perfis de apresentação é compartilhada.',403);
  let b=await bodyJson(req),row=await first(db,'SELECT password_hash FROM users WHERE id=? AND tenant_id=?',u.id,u.tenant_id);
  if(typeof b.password!=='string'||b.password.length<12||b.password.length>256)fail('Use uma senha de 12 a 256 caracteres.');
  let old=await hashPassword(String(b.current||'').slice(0,256),row.password_hash.split(':')[0]);
  if(!same(old,row.password_hash))fail('Senha atual incorreta.',403);
  await db.batch([stmt(db,'UPDATE users SET password_hash=? WHERE id=? AND tenant_id=?',await hashPassword(b.password),u.id,u.tenant_id),stmt(db,'DELETE FROM sessions WHERE user_id=?',u.id),eventStmt(db,u,'Senha alterada','users',u.id)]);
  return json({ok:true},200,{'set-cookie':cookie(req,'',true)});
 }
 if(p==='/api/records'&&req.method==='POST'){
  let b=await bodyJson(req),op=String(b.operationId||'');
  if(op){
   if(!/^[a-zA-Z0-9_-]{8,100}$/.test(op))fail('Operação inválida.');
   let prev=await first(db,'SELECT * FROM operations WHERE tenant_id=? AND id=?',u.tenant_id,op);
   if(prev){if(prev.user_id!==u.id)fail('Acesso negado.',403);return json(JSON.parse(prev.result))}
  }
  return json(await mutate(db,u,b));
 }
 if(p==='/api/action'&&req.method==='POST')return json(await action(db,u,await bodyJson(req)));
 if(p==='/api/users'&&req.method==='POST'){
  if(u.role!=='Administrador')fail('Acesso negado.',403);
  let b=await bodyJson(req),email=String(b.email||'').trim().toLowerCase(),name=String(b.name||'').trim();
  if(showcase&&db===env.DEMO_DB&&!email.endsWith('@demo.vincavo.local'))fail('Use um endereço de teste do ambiente de apresentação.');
  if(!name||!email.includes('@')||!roles.includes(b.role)||String(b.password||'').length<10)fail('Informe nome, e-mail, perfil e senha de pelo menos 10 caracteres.');
  if(b.clientId)await record(db,u.tenant_id,b.clientId,'clients');
  if(b.role==='Cliente'&&!b.clientId)fail('Vincule o cliente.');
  let uid=id();try{await db.batch([stmt(db,'INSERT INTO users(id,tenant_id,name,email,role,password_hash,client_id) VALUES(?,?,?,?,?,?,?)',uid,u.tenant_id,name,email,b.role,await hashPassword(b.password),b.clientId||null),eventStmt(db,u,'Usuário criado','users',uid)])}catch{fail('E-mail já cadastrado ou dados inválidos.',409)}
  return json({id:uid});
 }
 if(p==='/api/settings'&&req.method==='POST'){
  if(u.role!=='Administrador')fail('Acesso negado.',403);
  let b=await bodyJson(req),settings={};
  if(!b.permissions||typeof b.permissions!=='object')fail('Permissões inválidas.');
  settings.permissions={};
  for(const role of roles.filter(x=>x!=='Administrador')){
   let v=b.permissions[role];if(!v)continue;
   const clean=a=>Array.isArray(a)?a.filter(k=>Object.keys(CATALOG).includes(k)):[];
   settings.permissions[role]={read:clean(v.read),write:clean(v.write)};
  }
  await db.batch([stmt(db,'UPDATE tenants SET settings=? WHERE id=?',JSON.stringify(settings),u.tenant_id),eventStmt(db,u,'Permissões atualizadas','settings',u.tenant_id)]);
  return json({ok:true});
 }
 if(p==='/api/attachments'&&req.method==='POST'){
  let b=await bodyJson(req),r=await record(db,u.tenant_id,b.recordId);
  if(!writeAllowed(u,r.kind)||!visible(u,r))fail('Acesso negado.',403);
  let max=env.BUCKET?7000000:600000;
  if(!['image/png','image/jpeg','image/webp','application/pdf','video/mp4'].includes(b.mime)||typeof b.content!=='string'||b.content.length>max||!/^[A-Za-z0-9+/=]+$/.test(b.content))fail('Formato inválido ou arquivo acima do limite de armazenamento.');
  let aid=id(),content=b.content;
  if(env.BUCKET){let key=u.tenant_id+'/'+aid;await env.BUCKET.put(key,Uint8Array.from(atob(content),c=>c.charCodeAt(0)),{httpMetadata:{contentType:b.mime}});content='r2:'+key;}
  await db.batch([stmt(db,'INSERT INTO attachments(id,tenant_id,record_id,name,mime,content,created_at) VALUES(?,?,?,?,?,?,?)',aid,u.tenant_id,r.id,String(b.name||'anexo').slice(0,150),b.mime,content,now()),stmt(db,'INSERT INTO attachment_visibility(attachment_id,shared) VALUES(?,?)',aid,b.shared===true?1:0),eventStmt(db,u,'Anexo incluído',r.kind,r.id)]);
  return json({id:aid});
 }
 if(p==='/api/attachments'&&req.method==='GET'){
  let rid=url.searchParams.get('recordId'),r=await record(db,u.tenant_id,rid);
  if(!await canReadRecord(db,u,r))fail('Acesso negado.',403);
  return json(await all(db,'SELECT a.id,a.name,a.mime,a.created_at,coalesce(v.shared,0) AS shared FROM attachments a LEFT JOIN attachment_visibility v ON v.attachment_id=a.id WHERE a.tenant_id=? AND a.record_id=? AND (?=0 OR v.shared=1)',u.tenant_id,rid,u.role==='Cliente'?1:0));
 }
 if(p.startsWith('/api/files/')&&req.method==='GET'){
  let a=await first(db,'SELECT * FROM attachments WHERE id=? AND tenant_id=?',p.slice(11),u.tenant_id);
  if(!a)fail('Anexo não encontrado.',404);
  let r=await record(db,u.tenant_id,a.record_id);
  if(!await canReadRecord(db,u,r))fail('Acesso negado.',403);
  if(u.role==='Cliente'&&!await first(db,'SELECT attachment_id FROM attachment_visibility WHERE attachment_id=? AND shared=1',a.id))fail('Acesso negado.',403);
  let bytes;if(a.content.startsWith('r2:')){if(!env.BUCKET)fail('Armazenamento indisponível.',503);let obj=await env.BUCKET.get(a.content.slice(3));if(!obj)fail('Arquivo não encontrado.',404);bytes=obj.body;}else bytes=Uint8Array.from(atob(a.content),c=>c.charCodeAt(0));
  return new Response(bytes,{headers:{'content-type':a.mime,'content-disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(a.name),'cache-control':'no-store','x-content-type-options':'nosniff'}});
 }
 return json({error:'Rota não encontrada.'},404);
}
export default {async fetch(req,env){try{return await handle(req,env)}catch(e){
 if(e.status)return json({error:e.message},e.status);
 console.error('Vincavo request failed',String(e).slice(0,300));
 return json({error:'Não foi possível concluir a operação.'},500);
}}};
