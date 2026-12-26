import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {LocalD1} from '../scripts/database.mjs';
execFileSync(process.execPath,['scripts/build.mjs'],{env:{...process.env,VINCAVO_PREVIEW:'true'}});
const worker=(await import('../dist/server/index.js')).default,db=new LocalD1();
async function call(path,body,cookie){
 const headers={...(body?{'content-type':'application/json'}:{}),...(cookie?{cookie}:{})};
 const r=await worker.fetch(new Request('https://vincavo.test/api/'+path,{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(body)}:{})}),{DB:db});
 let data=await r.json();return {status:r.status,data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
async function login(email){let r=await call('login',{email,password:'Vincavo@2026'});assert.equal(r.status,200,JSON.stringify(r.data));return r.cookie;}
test('demo, isolation, inventory, approvals, schedule and idempotent payments',async()=>{
 const p=await call('demo-profiles');assert.equal(p.status,200,JSON.stringify(p.data));assert.equal(p.data.tenants.length,3);
 const admin=await login('administrador.0@demo.vincavo.local'),other=await login('administrador.1@demo.vincavo.local'),client=await login('cliente.0@demo.vincavo.local');
 let a=await call('bootstrap',null,admin),b=await call('bootstrap',null,other),c=await call('bootstrap',null,client);
 assert.equal(a.status,200);assert.ok(a.data.records.every(r=>r.tenant_id===a.data.user.tenant_id));
 assert.ok(b.data.records.every(r=>r.tenant_id===b.data.user.tenant_id));
 assert.ok(c.data.records.filter(r=>r.kind==='orders').every(r=>r.data.clientId===c.data.user.client_id));
 const denied=await call('records',{kind:'orders',name:'Teste',data:{clientId:'demo-clima-c0',equipmentId:'demo-clima-e0'}},admin);assert.equal(denied.status,404);
 const payment={action:'payment',orderId:'demo-eletron-o0',amount:500,method:'Pix',operationId:'test-payment-0001'};
 let p1=await call('action',payment,admin),p2=await call('action',payment,admin);
 assert.equal(p1.status,200,JSON.stringify(p1.data));assert.deepEqual(p1.data,p2.data);
 let reserve={action:'reserve',orderId:'demo-eletron-o0',productId:'demo-eletron-p1',quantity:1,operationId:'test-reserve-0001'};
 assert.equal((await call('action',reserve,admin)).status,200);
 assert.equal((await call('action',{...reserve,orderId:'demo-eletron-o1',operationId:'test-reserve-0002'},admin)).status,409);
 assert.equal((await call('action',{action:'consume',orderId:reserve.orderId,productId:reserve.productId,quantity:1,operationId:'test-consume-0001'},admin)).status,200);
 let q=await call('action',{action:'approveQuote',id:'demo-eletron-q0',decision:'approve',operationId:'test-approve-0001'},client);assert.equal(q.status,200,JSON.stringify(q.data));
 let conflict=await call('records',{kind:'visits',name:'Conflito',status:'Agendada',data:{orderId:'demo-eletron-o2',technician:'demo-eletron-u5',start:a.data.records.find(r=>r.id==='demo-eletron-v0').data.start,duration:60}},admin);
 assert.equal(conflict.status,409,JSON.stringify(conflict.data));
 let sim=await call('action',{action:'simulate',id:'demo-eletron-d0',value:100,operationId:'test-simulate-0001'},admin);assert.equal(sim.status,200,JSON.stringify(sim.data));
 let final=await call('bootstrap',null,admin);assert.equal(final.data.records.filter(r=>r.id==='iot-order-demo-eletron-d0').length,1);
 assert.equal((await call('records',{kind:'clients',name:'Intruso',data:{}},client)).status,403);
 db.close();
});
