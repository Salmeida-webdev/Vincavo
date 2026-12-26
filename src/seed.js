async function seed(db) {
 const exists=await first(db,"SELECT id FROM tenants WHERE id='demo-eletron'"); if(exists)return;
 const password=await hashPassword('Vincavo@2026','vincavo-demo-salt');
 const roles=['Administrador','Gestor operacional','Atendente','Despachante','Técnico interno','Técnico externo','Estoquista','Operador de caixa','Financeiro','Cliente'];
 let groups=new Map();const add=(sql,...args)=>{if(!groups.has(sql))groups.set(sql,[]);groups.get(sql).push(args)};
 const now=new Date().toISOString();
 const days=(d)=>new Date(Date.now()+d*86400000).toISOString();
 const tenants=[['demo-eletron','Oficina Circuito','Eletrônicos'],['demo-clima','Clima Nordeste','Climatização'],['demo-industria','Polo Industrial','Manutenção industrial']];
 const names=[['Notebook Dell Latitude','Placa de controle','Monitor profissional','Impressora térmica'],['Ar-condicionado Carrier','Chiller industrial','Climatizador comercial','Condensadora'],['Motor trifásico','Bomba hidráulica','Inversor de frequência','Compressor industrial']];
 for(let t=0;t<tenants.length;t++){
  const [tenant,name,segment]=tenants[t];
  add('INSERT OR IGNORE INTO tenants(id,name,segment) VALUES(?,?,?)',tenant,name,segment);
  for(let i=0;i<roles.length;i++){
   const uid=tenant+'-u'+i;
   add('INSERT OR IGNORE INTO users(id,tenant_id,name,email,role,password_hash,client_id) VALUES(?,?,?,?,?,?,?)',uid,tenant,i===0?'Alex Almeida':roles[i]+' · '+name,roles[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ /g,'.')+'.'+t+'@demo.vincavo.local',roles[i],password,i===9?tenant+'-c0':null);
  }
  const rec=(id,kind,title,status,data,created=now)=>add('INSERT OR IGNORE INTO records(id,tenant_id,kind,name,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)',id,tenant,kind,title,status,JSON.stringify(data),created,created);
  rec(tenant+'-unit','units','Unidade central','Ativo',{type:'Oficina',address:'Recife, PE'});
  for(let i=0;i<4;i++){
   let c=tenant+'-c'+i,e=tenant+'-e'+i;
   rec(c,'clients',['Comercial Horizonte','Grupo Aurora','Centro São Bento','Indústria Vale'][i],'Ativo',{contact:'Responsável '+(i+1),email:'contato'+i+'@example.com',phone:'(81) 90000-000'+i,address:'Recife, PE',lat:-8.05-i*.015,lng:-34.9-i*.01});
   rec(e,'equipment',names[t][i],'Ativo',{clientId:c,type:segment,manufacturer:['Dell','Carrier','WEG'][t],model:'Linha '+(i+1),serial:'SN-'+t+'00'+i,location:'Unidade do cliente',nextMaintenance:days(30).slice(0,10)});
  }
  const statuses=['Em diagnóstico','Aguardando aprovação','Em manutenção','Em testes','Pronta para entrega','Aberta','Aguardando peças','Concluída'];
  for(let i=0;i<8;i++){
   let customer=i===1?0:i%4,c=tenant+'-c'+customer,e=tenant+'-e'+customer;
   rec(tenant+'-o'+i,'orders','OS-'+String(1001+i),statuses[i],{clientId:c,equipmentId:e,technician:tenant+'-u'+(i%2?5:4),priority:i===0?'Urgente':i===2?'Alta':'Normal',due:days(i-1).slice(0,10),defect:'Verificar funcionamento e desempenho',diagnosis:i===0?'Inspeção inicial em andamento.':''},days(-i*2));
  }
  for(let i=0;i<3;i++){
   let id=tenant+'-p'+i;
   rec(id,'products',['Placa eletrônica','Sensor de temperatura','Conector industrial'][i],'Ativo',{sku:'VC-'+t+'00'+i,category:'Componentes',cost:160,price:280,minimum:3,quantity:i===1?1:12,unit:'Depósito central'});
   add('INSERT OR IGNORE INTO inventory(id,tenant_id,quantity,reserved) VALUES(?,?,?,0)',id,tenant,i===1?1:12);
  }
  rec(tenant+'-q0','quotes','Orçamento 1002','Enviado',{orderId:tenant+'-o1',labor:180,parts:280,travel:40,discount:0,validUntil:days(7).slice(0,10),warrantyDays:90});
  rec(tenant+'-v0','visits','Visita técnica','Agendada',{orderId:tenant+'-o2',technician:tenant+'-u5',start:days(1).slice(0,16),duration:60,travelTime:30,address:'Recife, PE'});
  rec(tenant+'-d0','devices','Sensor principal','Ativo',{equipmentId:tenant+'-e0',metric:'Temperatura',limit:80,interval:60});
  for(let i=0;i<12;i++)add('INSERT OR IGNORE INTO readings(id,tenant_id,device_id,value,metric,measured_at,received_at) VALUES(?,?,?,?,?,?,?)',tenant+'-r'+i,tenant,tenant+'-d0',48+i*.8,'Temperatura',new Date(Date.now()-(12-i)*300000).toISOString(),now);
  rec(tenant+'-f0','finance','Receita de manutenção','Pago',{type:'Receita',amount:500,orderId:tenant+'-o7'},days(-3));
  rec(tenant+'-s0','suppliers','Componentes Nordeste','Ativo',{contact:'Comercial',email:'vendas@example.com'});
  rec(tenant+'-m0','messages','Ordem recebida','Processada',{clientId:tenant+'-c0',channel:'Interno',body:'Seu equipamento foi recebido para diagnóstico.'});
 }
 let statements=[];
 for(const [sql,rows] of groups){
  let match=sql.match(/VALUES\(([^)]+)\)/);if(!match)throw Error('Seed SQL inválido');
  let width=rows[0].length,size=Math.floor(90/width);
  for(let i=0;i<rows.length;i+=size){let chunk=rows.slice(i,i+size),values=chunk.map(()=> '('+match[1]+')').join(',');
   statements.push(db.prepare(sql.replace(match[0],'VALUES'+values)).bind(...chunk.flat()));}
 }
 await db.batch(statements);
}
