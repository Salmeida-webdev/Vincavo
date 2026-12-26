import {qrSvg} from './qr.js';
import {catalogData} from './catalog-data.js';
import {landingContent,selectStage} from './landing.js';
const app=document.querySelector('#app'),overlay=document.querySelector('#overlay'),toast=document.querySelector('#toast');
const $=(s,root=document)=>root.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=(n,light=false)=>'<img alt="" class="icon'+(light?' light':'')+'" src="/assets/'+esc(n)+'.png">';
const brand=(light=false)=>'<a href="#/" aria-label="Vincavo, início" class="brand'+(light?' light':'')+'"><span class="brand-symbol"><img src="/assets/brand-mark.png" alt="" width="42" height="32"></span><img class="brand-word" src="/assets/brand-word.png" alt="" width="116" height="26"></a>';
const money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n)||0);
const date=v=>v?new Date(v.length===10?v+'T12:00:00':v).toLocaleDateString('pt-BR'):'—';
const dt=v=>v?new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
const uid=()=>crypto.randomUUID();
let dashboardMode='executive';
let catalog=catalogData,state=null,profiles=null,route='',kind='dashboard',filter='',search='',view='cards',period='30',offline=false,installPrompt=null,offlineReady=false;
let queue=[],refreshTimer;
function tell(msg){toast.textContent=msg;toast.style.display='block';clearTimeout(tell.t);tell.t=setTimeout(()=>toast.style.display='none',3800)}
async function api(path,body){
 if(window.VincavoNative){
  let reply=JSON.parse(window.VincavoNative.request(path,body===undefined?'GET':'POST',JSON.stringify(body||{})));
  if(reply.network){offline=true;throw Object.assign(new Error('Sem conexão com o servidor.'),{network:true})}
  offline=false;if(reply.status>=400)throw Object.assign(new Error(reply.data?.error||'Falha na operação.'),{status:reply.status});return reply.data;
 }
 let r;try{r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',signal:AbortSignal.timeout(20000)});}
 catch(e){offline=true;throw Object.assign(new Error('Sem conexão com o servidor.'),{network:true})}
 if(r.status===503){offline=true;throw Object.assign(new Error('Sem conexão com o servidor.'),{network:true})}
 offline=false;let data;try{data=await r.json()}catch{throw new Error('Resposta inválida do servidor.')}
 if(!r.ok)throw Object.assign(new Error(data.error||'Falha na operação.'),{status:r.status});return data;
}
function footer(){return '<footer class="footer"><span>Desenvolvido por LMX Soluções Digitais/Segundo Almeida</span><span class="demo">DEMONSTRAÇÃO</span></footer>'}
function header(){
 let links=[['solucoes','Soluções'],['fluxo','Fluxo'],['modulos','Módulos'],['perfis','Perfis'],['instalacao','Instalação'],['duvidas','Dúvidas']].map(([id,t])=>'<a href="#/section/'+id+'">'+t+'</a>').join('');
 return '<header class="site-header">'+brand(true)+'<nav aria-label="Navegação do site"><div class="desktop-nav">'+links+'</div><details class="mobile-nav"><summary>Menu</summary><div>'+links+'</div></details><a class="btn lime" href="#/login">Acessar plataforma</a></nav></header>';
}
function landing(){
 app.innerHTML=landingContent(header,footer);
 if(route.includes('/section/'))requestAnimationFrame(()=>document.getElementById(route.split('/').pop())?.scrollIntoView());
}
async function login(){
 if(route!=='/login')return;
 let p=profiles||{enabled:false};
 app.innerHTML=header()+'<main class="login-layout"><section class="login-art"><div class="eyebrow" style="color:var(--lime)">Acesso operacional</div><h1>Vincavo</h1><p>Entre na central de gestão e acompanhe os serviços da sua unidade.</p><img src="/assets/campo.webp" alt="Técnico em atendimento externo"></section><section class="login-form"><div><div class="eyebrow muted">Área de acesso</div><h2>Entrar na plataforma</h2></div>'+(p.enabled?'<div class="field"><label for="tenant">Empresa</label><select id="tenant">'+p.tenants.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></div><div class="field"><label for="role">Perfil de acesso</label><select id="role"></select></div>':'')+'<form id="login-form" class="checklist"><div class="field"><label for="email">E-mail</label><input id="email" type="email" autocomplete="username" required></div><div class="field"><label for="password">Senha</label><input id="password" type="password" autocomplete="current-password" required></div><p class="error" id="login-error" role="alert"></p><button class="btn" type="submit">Entrar no painel</button></form>'+(p.enabled?'<p class="hint">Selecione a empresa e o perfil para preencher as credenciais de acesso.</p>':'')+'</section></main>'+footer();
 if(p.enabled){
  const fill=()=>{let v=p.profiles.find(x=>x.id===$('#role').value);if(v){$('#email').value=v.email;$('#password').value=p.password}};
  const roles=()=>{let list=p.profiles.filter(x=>x.tenant_id===$('#tenant').value);let order=['Administrador','Gestor operacional','Atendente','Despachante','Técnico interno','Técnico externo','Estoquista','Operador de caixa','Financeiro','Cliente'];list.sort((a,b)=>order.indexOf(a.role)-order.indexOf(b.role));$('#role').innerHTML=list.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.role)+'</option>').join('');fill()};
  $('#tenant').onchange=roles;$('#role').onchange=fill;roles();
 }
 $('#login-form').onsubmit=async e=>{e.preventDefault();let b=e.submitter;b.disabled=true;try{await api('login',{email:$('#email').value,password:$('#password').value});state=null;location.hash='#/app/dashboard'}catch(err){$('#login-error').textContent=err.message}finally{b.disabled=false}};
 if(!profiles){
  api('demo-profiles').then(p=>{
   profiles=p;
   if(route==='/login'&&document.activeElement?.closest('#login-form')===null&&!$('#email')?.value)login();
  }).catch(()=>{});
 }
}
async function loadState(){
 state=await api('bootstrap');offline=false;
 if(offlineReady)await storeLocal('snapshot',state);
}
const groups=[['Visão geral',['dashboard','board','visits','dispatch']],['Operação',['orders','clients','equipment','quotes','custody','requests','warranties','contracts']],['Suprimentos',['products','suppliers','purchases','transfers','movements']],['Gestão',['sales','finance','devices','alerts','messages','units','team','users','audit','settings','offline']]];
const extra={dashboard:['Visão geral','grid'],board:['Kanban','clipboard'],dispatch:['Despacho','truck'],users:['Usuários e perfis','users'],settings:['Configurações','shield'],offline:['Sincronização','wifi']};
const label=k=>extra[k]?.[0]||catalog[k]?.label||k;
const icon=k=>extra[k]?.[1]||catalog[k]?.icon||'grid';
function allowed(k){
 if(!state)return false;
 if(['dashboard','offline'].includes(k))return true;
 if(['users','settings'].includes(k))return state.user.role==='Administrador';
 if(k==='board'||k==='dispatch')return state.permissions[k==='board'?'orders':'visits']?.read;
 return state.permissions[k]?.read;
}
function shell(){
 let u=state.user;
 app.innerHTML='<div class="shell"><aside class="sidebar" aria-label="Navegação principal">'+brand(true)+'<button class="btn darkghost small side-close" data-action="menu">Fechar</button><div class="tenant-box"><small>Empresa ativa</small><strong>'+esc(state.tenant.name)+'</strong><small>'+esc(state.tenant.segment)+'</small></div>'+groups.map(([g,ks])=>{let list=ks.filter(allowed);return list.length?'<div class="nav-group"><div class="nav-label">'+g+'</div>'+list.map(k=>'<a class="nav-item '+(kind===k?'active':'')+'" href="#/app/'+k+'">'+ico(icon(k),kind!==k)+esc(label(k))+'</a>').join('')+'</div>':''}).join('')+'<div class="sidebar-bottom"><small>Vincavo · v1.0</small><button class="btn darkghost small" data-action="password">Senha</button><button class="btn darkghost small" data-action="logout">Sair</button></div></aside><div class="main"><header class="topbar"><div class="inline"><button class="btn ghost small menu-toggle" data-action="menu" aria-label="Abrir menu">Menu</button><strong>'+esc(label(kind))+'</strong></div><div class="user"><div class="user-text"><strong>'+esc(u.name)+'</strong><br><small>'+esc(u.role)+'</small></div><div class="avatar">'+esc(u.name[0])+'</div></div></header><main class="workspace" id="workspace"></main>'+footer()+'</div></div>';
}
const rows=k=>state.records.filter(r=>r.kind===k);
const find=id=>state.records.find(r=>r.id===id);
function badge(s){let cl=/Conclu|Entregue|Aprovado|Pago|Recebida|Resolvida|Ativo|Finalizada/.test(s)?'good':/Cancel|Recus|Falha|Urgente|Vencido/.test(s)?'bad':/Aguard|Pendente|Aberta|Solicitada|Atras/.test(s)?'warn':'';return '<span class="badge '+cl+'">'+esc(s)+'</span>'}
function link(k,t,filterBy=''){return '<a class="btn ghost small" href="#/app/'+k+(filterBy?'?filter='+encodeURIComponent(filterBy):'')+'">'+esc(t)+'</a>'}
function metric(title,value,ic,k,f=''){return '<a class="metric" href="#/app/'+k+(f?'?filter='+encodeURIComponent(f):'')+'"><div class="metric-top"><span class="icon-wrap">'+ico(ic)+'</span><span class="meta">Ver detalhes</span></div><strong>'+esc(value)+'</strong><span class="meta">'+esc(title)+'</span></a>'}
function executiveDashboard(){
 let orders=rows('orders'),active=orders.filter(o=>!['Concluída','Entregue','Cancelada'].includes(o.status));
 let cutoff=Date.now()-Number(period)*86400000;
 let sales=rows('sales').filter(r=>r.status==='Recebida'&&Date.parse(r.created_at)>=cutoff);
 let fin=rows('finance').filter(r=>r.status==='Pago'&&Date.parse(r.created_at)>=cutoff);
 let revenue=sales.reduce((a,r)=>a+Number(r.data.amount||0),0)+fin.filter(r=>r.data.type==='Receita'&&!sales.some(s=>s.data.orderId&&s.data.orderId===r.data.orderId)).reduce((a,r)=>a+Number(r.data.amount||0),0);
 let low=state.inventory.filter(i=>i.quantity-i.reserved<=Number(find(i.id)?.data.minimum||0));
 let statusCounts={};for(let r of active)statusCounts[r.status]=(statusCounts[r.status]||0)+1;
 let colors=['#50334f','#987994','#d4f05a','#675d69','#c7b8c5','#867294'];
 let total=active.length,angle=0,stops=[];
 let legend=Object.entries(statusCounts).map(([s,n],i)=>{let a=angle;angle+=100*n/Math.max(total,1);stops.push(colors[i%6]+' '+a+'% '+angle+'%');return '<button data-action="status-filter" data-value="'+esc(s)+'"><i style="background:'+colors[i%6]+'"></i>'+esc(s)+'<b>'+n+'</b></button>'}).join('');
 let days=Array.from({length:7},(_,i)=>{let d=new Date(Date.now()-(6-i)*86400000);return {label:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}),key:d.toISOString().slice(0,10)}});
 let vals=days.map(d=>orders.filter(o=>o.created_at.slice(0,10)===d.key).length),max=Math.max(...vals,1);
 let points=vals.map((v,i)=>[36+i*54,135-v/max*100]);
 let line=points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
 let chart='<svg class="chart" viewBox="0 0 400 170" role="img" aria-label="Ordens abertas nos últimos sete dias"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#987994" stop-opacity=".5"/><stop offset="1" stop-color="#987994" stop-opacity=".03"/></linearGradient></defs>'+[35,85,135].map(y=>'<path d="M35 '+y+'H365" stroke="#ddd5da" stroke-dasharray="4 4"/>').join('')+'<path d="'+line+' L360 135 L36 135Z" fill="url(#area)"/><path d="'+line+'" fill="none" stroke="#50334f" stroke-width="3" stroke-linejoin="round"/>'+points.map((p,i)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#50334f"/><text x="'+p[0]+'" y="158" text-anchor="middle">'+days[i].label+'</text>').join('')+'</svg>';
 return '<section class="welcome"><div class="welcome-copy"><div class="eyebrow">Central de operações</div><h2>Visão da operação</h2><p>Acompanhe serviços, equipe e movimentações de '+esc(state.tenant.name)+'.</p></div><img src="/assets/campo.webp" alt=""></section><div class="page-title"><div><h2>Indicadores</h2><p>Dados da empresa e do perfil ativo.</p></div><select id="period" aria-label="Período" style="width:auto"><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="365">Último ano</option></select></div><div class="metric-grid">'+metric('Ordens em aberto',total,'clipboard','orders')+metric('Receita no período',money(revenue),'wallet',allowed('finance')?'finance':'orders')+metric('Visitas agendadas',rows('visits').filter(r=>r.status==='Agendada').length,'calendar',allowed('visits')?'visits':'orders')+metric('Peças abaixo do mínimo',low.length,'box',allowed('products')?'products':'orders')+'</div><div class="dashboard-grid"><section class="panel"><div class="panel-head"><div><h3>Entradas de ordens</h3><p>Últimos sete dias</p></div>'+link('board','Abrir Kanban')+'</div>'+chart+'</section><section class="panel"><div class="panel-head"><div><h3>Distribuição por etapa</h3><p>Ordens em andamento</p></div></div><div class="donut-row"><div class="donut" style="background:'+(stops.length?'conic-gradient('+stops.join(',')+')':'#ddd5da')+'"><div class="donut-inner"><strong>'+total+'</strong><small>Ordens</small></div></div><div class="legend">'+legend+'</div></div></section></div><section class="panel"><div class="panel-head"><div><h3>Ordens recentes</h3><p>Acesse os detalhes e acompanhe o atendimento.</p></div>'+link('orders','Ver ordens')+'</div><div class="record-grid">'+orders.slice(0,6).map(r=>card(r)).join('')+'</div></section>';
}
const imagery={
 orders:['diagnostico','oficina','inspecao','campo'],equipment:['diagnostico','inspecao','oficina','campo'],
 visits:['inspecao','campo'],products:['pecas','estoque'],purchases:['estoque','pecas'],
 clients:['equipe','campo'],quotes:['equipe','diagnostico'],custody:['campo','oficina'],
 warranties:['oficina','diagnostico'],contracts:['equipe'],suppliers:['pecas','estoque'],
 devices:['inspecao','diagnostico'],alerts:['inspecao','campo'],team:['equipe','campo'],units:['estoque','oficina'],
 transfers:['estoque','campo'],requests:['equipe','oficina']
};
function cardPhoto(r){
 let list=imagery[r.kind];if(!list)return '';
 let ref=find(r.data?.equipmentId),seed=ref?.name||r.name||r.id;
 let hash=Array.from(seed).reduce((a,c)=>a+c.charCodeAt(0),0);
 let sequence=r.kind==='orders'&&r.id.match(/-o(\d+)$/);
 let orderPhotos=['diagnostico','equipe','oficina','testes','campo','inspecao','pecas','estoque'];
 let image=sequence?orderPhotos[Number(sequence[1])%orderPhotos.length]:list[hash%list.length];
 return '<div class="record-media"><img loading="lazy" decoding="async" src="/assets/'+image+'.webp" srcset="/assets/'+image+'-sm.webp 560w, /assets/'+image+'.webp 1200w" sizes="(max-width: 600px) 92vw, (max-width: 1100px) 40vw, 28vw" alt=""><div class="media-shade"></div>'+badge(r.status)+'</div>';
}
function card(r,draggable=false){
 let d=r.data||{},sub=d.clientId?find(d.clientId)?.name:d.equipmentId?find(d.equipmentId)?.name:d.orderId?find(d.orderId)?.name:d.sku||d.serial||'';
 let inv=state.inventory.find(x=>x.id===r.id),photo=cardPhoto(r);
 let priority=d.priority,priorityClass=priority==='Urgente'?'urgent':priority==='Alta'?'high':'';
 return '<article class="record-card '+(photo?'has-media':'data-card')+'" '+(draggable?'draggable="true" data-drag="'+esc(r.id)+'"':'')+'>'+photo+'<div class="record-body">'+(photo?'':'<div class="card-top"><span class="data-label">'+esc(catalog[r.kind]?.singular||label(r.kind))+'</span>'+badge(r.status)+'</div>')+'<h3>'+esc(r.name)+'</h3><p class="record-sub">'+esc(sub||catalog[r.kind]?.singular||'Registro')+'</p><div class="record-meta">'+(priority?'<span class="priority '+priorityClass+'">'+esc(priority)+'</span>':'')+(d.due?'<span>Prazo · '+date(d.due)+'</span>':'')+(inv?'<span>Disponível · '+(inv.quantity-inv.reserved)+'</span>':'')+'</div><div class="card-footer"><small>'+date(r.updated_at)+'</small><button class="btn ghost small" data-action="detail" data-id="'+esc(r.id)+'">Detalhes</button></div></div></article>';
}
function modulePage(){
 let k=kind,spec=catalog[k],actual=k==='board'?'orders':k==='dispatch'?'visits':k;
 if(!spec&& !['board','dispatch'].includes(k))return specialPage();
 spec=catalog[actual];let can=state.permissions[actual]?.write;
 let img=actual==='products'?'estoque':actual==='visits'?'campo':null;
 let opts=(spec.statuses||[]).map(s=>'<option '+(filter===s?'selected':'')+' value="'+esc(s)+'">'+esc(s)+'</option>').join('');
 return '<div class="page-title"><div><div class="eyebrow muted">Vincavo · Operação</div><h1>'+esc(label(k))+'</h1><p>'+esc(k==='board'?'Movimente ordens entre etapas e abra os detalhes.':k==='dispatch'?'Distribuição de visitas e equipes.':'Gerencie os registros da sua empresa.')+'</p></div><div class="actions">'+(can?'<button class="btn" data-action="new" data-kind="'+actual+'">'+ico('plus',true)+' Novo registro</button>':'')+'</div></div>'+(img?'<img class="photo-band" src="/assets/'+img+'.webp" alt="">':'')+'<div class="toolbar">'+(actual==='equipment'?'<button class="btn ghost small" data-action="scan">Ler QR</button>':'')+'<input id="search" type="search" aria-label="Buscar registros" placeholder="Buscar registros" value="'+esc(search)+'">'+(opts?'<select id="filter" aria-label="Filtrar por estado"><option value="">Todos os estados</option>'+opts+'</select>':'')+(actual==='visits'?'<button class="btn ghost small" data-action="calendar">'+(calendarView?'Cartões':'Calendário')+'</button>':'')+(actual==='orders'?'<button class="btn ghost small" data-action="toggle-view">'+(k==='board'||view==='board'?'Visão em cartões':'Kanban')+'</button>':'')+'<button class="btn ghost small" data-action="export" data-kind="'+actual+'">Exportar</button></div><div id="results"></div>';
}
function filteredRows(){
 let actual=kind==='board'?'orders':kind==='dispatch'?'visits':kind;
 return rows(actual).filter(r=>(!filter||r.status===filter)&&(!search||(r.name+' '+r.status+' '+JSON.stringify(r.data)).toLowerCase().includes(search.toLowerCase())));
}
function results(){
 let root=$('#results');if(!root)return;
 let actual=kind==='board'?'orders':kind==='dispatch'?'visits':kind,list=filteredRows();
 if(kind==='board'||actual==='orders'&&view==='board'){
  let groups=[['Entrada',['Aberta','Equipamento recebido','Aguardando triagem']],['Diagnóstico',['Em diagnóstico','Orçamento elaborado','Aguardando aprovação']],['Execução',['Orçamento aprovado','Aguardando peças','Em manutenção']],['Testes e entrega',['Em testes','Pronta para entrega','Entregue']],['Encerramento',['Concluída','Cancelada','Retorno em garantia']]];
  root.innerHTML='<div class="board">'+groups.map(([n,ss])=>'<section class="lane" data-lane="'+esc(ss[0])+'"><h3>'+n+' · '+list.filter(r=>ss.includes(r.status)).length+'</h3>'+list.filter(r=>ss.includes(r.status)).map(r=>card(r,true)).join('')+'</section>').join('')+'</div>';
  root.querySelectorAll('[data-drag]').forEach(el=>el.ondragstart=e=>e.dataTransfer.setData('text/plain',el.dataset.drag));
  root.querySelectorAll('[data-lane]').forEach(el=>{el.ondragover=e=>e.preventDefault();el.ondrop=async e=>{e.preventDefault();let r=find(e.dataTransfer.getData('text/plain'));if(!r)return;let target=prompt('Etapa de destino',el.dataset.lane);if(!catalog.orders.statuses.includes(target))return;try{await saveRecord({...r,status:target});tell('Etapa atualizada.')}catch(err){tell(err.message)}}});
 }else root.innerHTML=list.length?'<div class="record-grid">'+list.map(r=>card(r)).join('')+'</div>':'<div class="empty">Nenhum registro encontrado.</div>';
}
function modal(title,html){
 overlay.innerHTML='<div class="modal-back" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="modal-head"><h2>'+esc(title)+'</h2><button class="btn ghost small" data-action="close">Fechar</button></div>'+html+'</section></div>';
 $('.modal button')?.focus();
}
function close(){overlay.innerHTML=''}
function optionsFor(type,k){
 if(type?.startsWith('ref:'))return rows(type.slice(4)).map(r=>[r.id,r.name]);
 if(type==='user')return state.users.filter(u=>u.role.startsWith('Técnico')).map(u=>[u.id,u.name]);
 if(type?.startsWith('select:'))return type.slice(7).split('|').map(v=>[v,v]);
 return null;
}
function field(key,label,type,value){
 let opts=optionsFor(type,key),v=esc(value??''),control='';
 if(opts)control='<select name="'+key+'"><option value="">Selecione</option>'+opts.map(([id,name])=>'<option value="'+esc(id)+'" '+(id===value?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>';
 else if(type==='textarea')control='<textarea name="'+key+'">'+v+'</textarea>';
 else control='<input name="'+key+'" type="'+(type==='money'||type==='number'?'number':type==='date'||type==='datetime-local'?type:'text')+'" '+(type==='money'?'min="0" step="0.01"':type==='number'?'step="any"':'')+' value="'+v+'">';
 return '<div class="field '+(type==='textarea'?'full':'')+'"><label>'+esc(label)+control+'</label></div>';
}
function edit(k,r=null,copy=null){
 let spec=catalog[k],data=r?.data||copy?.data||{},status=r?.status||spec.statuses?.[0]||'Ativo';
 modal((r?'Editar ':'Novo registro · ')+spec.singular,'<form id="record-form"><div class="form-grid"><div class="field full"><label>Nome ou identificação<input name="name" '+(k==='orders'&&!r?'':'required')+' maxlength="180" value="'+esc(r?.name||copy?.name||'')+'"></label></div>'+spec.fields.map(([k,l,t])=>field(k,l,t,data[k])).join('')+(spec.statuses?'<div class="field full"><label>Estado<select name="status">'+spec.statuses.filter(s=>s!=='Aprovado'||status==='Aprovado').map(s=>'<option '+(s===status?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div>':'')+'</div><p class="error" id="form-error" role="alert"></p><div class="actions"><button class="btn ghost" type="button" data-action="close">Cancelar</button><button class="btn" type="submit">Salvar registro</button></div></form>');
 $('#record-form').onsubmit=async e=>{
  e.preventDefault();let f=new FormData(e.target),d={};for(let [key,,type] of spec.fields){let v=f.get(key);if(v!==null&&v!=='')d[key]=type==='number'||type==='money'?Number(v):v}
  let body={kind:k,name:f.get('name'),status:f.get('status')||status,data:d,operationId:uid(),...(r?{id:r.id,version:r.version}:{})};
  e.submitter.disabled=true;
  try{await saveRecord(body);close();tell(offline?'Salvo na fila local.':'Registro salvo.')}catch(err){$('#form-error').textContent=err.message}finally{if(e.submitter)e.submitter.disabled=false}
 };
}
async function saveRecord(body){
 try{await api('records',body);await loadState();renderApp();}
 catch(e){if(e.network&&offlineReady){queue.push({path:'records',body});await storeLocal('queue',queue);tell('Operação guardada para sincronização.');return}throw e}
}
function displayValue(key,v,type){
 if(type?.startsWith('ref:'))return find(v)?.name||v;
 if(type==='user')return state.users.find(u=>u.id===v)?.name||v;
 if(type==='money')return money(v);
 if(type==='date')return date(v);
 if(type==='datetime-local')return dt(v);
 return String(v);
}
async function detail(rid){
 let r=find(rid);if(!r)return;
 let spec=catalog[r.kind],can=state.permissions[r.kind]?.write,buttons='';
 if(can&&!(r.kind==='quotes'&&r.status!=='Rascunho'))buttons+='<button class="btn" data-action="edit" data-id="'+esc(r.id)+'">Editar</button>';
 if(r.kind==='quotes'&&r.status==='Enviado'&&(state.user.role==='Cliente'||can))buttons+='<button class="btn lime" data-action="decision" data-id="'+esc(r.id)+'">Decidir orçamento</button>';
 if(r.kind==='quotes'&&can&&r.status!=='Rascunho')buttons+='<button class="btn ghost" data-action="copy" data-id="'+esc(r.id)+'">Nova versão</button>';
 if(r.kind==='orders'&&allowed('products'))buttons+='<button class="btn ghost" data-action="stock" data-id="'+esc(r.id)+'">Peças da ordem</button>';
 if(r.kind==='orders'&&allowed('sales'))buttons+='<button class="btn ghost" data-action="pay" data-id="'+esc(r.id)+'">Receber</button>';
 if(r.kind==='custody'&&can)buttons+='<button class="btn ghost" data-action="signature" data-id="'+esc(r.id)+'">Assinatura</button>';
 if(r.kind==='purchases'&&can&&['Aprovada','Pedida','Parcialmente recebida'].includes(r.status))buttons+='<button class="btn ghost" data-action="purchase-receive" data-id="'+esc(r.id)+'">Receber compra</button>';
 if(r.kind==='equipment')buttons+='<button class="btn ghost" data-action="qr" data-id="'+esc(r.id)+'">QR do equipamento</button>';
 if(r.kind==='devices'&&can)buttons+='<button class="btn ghost" data-action="simulate" data-id="'+esc(r.id)+'">Simular leitura</button><button class="btn ghost" data-action="device-key" data-id="'+esc(r.id)+'">Credencial</button>';
 buttons+='<button class="btn ghost" data-action="print" data-id="'+esc(r.id)+'">Imprimir / PDF</button>';
 modal(r.name,'<div class="status-line">'+badge(r.status)+'<small>Versão '+r.version+'</small></div><div class="detail-list">'+(spec?.fields||[]).filter(([k])=>r.data[k]!==undefined&&r.data[k]!=='').map(([k,l,t])=>'<div class="detail-line"><span>'+esc(l)+'</span><strong>'+esc(displayValue(k,r.data[k],t))+'</strong></div>').join('')+'</div><div id="attachments"></div><div class="actions">'+buttons+'</div>');
 if(['orders','equipment','quotes','clients'].includes(r.kind)){
  try{let files=await api('attachments?recordId='+encodeURIComponent(r.id));let root=$('#attachments');if(!root)return;
   root.innerHTML='<h3 style="margin-top:16px">Anexos</h3>'+files.map(f=>'<p><a class="btn ghost small" href="/api/files/'+esc(f.id)+'">'+esc(f.name)+'</a></p>').join('')+(can?'<label class="btn ghost small">Adicionar arquivo<input id="upload" type="file" accept="image/png,image/jpeg,image/webp,application/pdf,video/mp4" hidden></label>':'');
   if($('#upload'))$('#upload').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(f.size>5250000)return tell('Limite de 5,25 MB por arquivo.');let reader=new FileReader();reader.onload=async()=>{try{await api('attachments',{recordId:r.id,name:f.name,mime:f.type,shared:confirm('Disponibilizar este anexo ao cliente?'),content:String(reader.result).split(',')[1]});tell('Anexo enviado.');detail(r.id)}catch(err){tell(err.message)}};reader.readAsDataURL(f)};
  }catch{}
 }
}
async function doAction(b){let body={...b,operationId:uid()};try{let result=await api('action',body);await loadState();renderApp();return result}catch(e){if(e.network&&offlineReady&&['reserve','consume','release','payment','approveQuote'].includes(b.action)){queue.push({path:'action',body});await storeLocal('queue',queue);return {queued:true}}throw e}}
function decision(r){
 modal('Decisão do orçamento','<form id="action-form"><div class="field"><label>Decisão<select name="decision"><option value="approve">Aprovar</option><option value="reject">Recusar</option><option value="change">Solicitar alterações</option></select></label></div><div class="field"><label>Justificativa<textarea name="reason"></textarea></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Confirmar decisão</button></div></form>');
 bindAction(async f=>doAction({action:'approveQuote',id:r.id,decision:f.get('decision'),reason:f.get('reason')}));
}
function bindAction(fn){
 $('#action-form').onsubmit=async e=>{e.preventDefault();e.submitter.disabled=true;try{await fn(new FormData(e.target));close();tell('Operação concluída.')}catch(err){$('#action-error').textContent=err.message}finally{if(e.submitter)e.submitter.disabled=false}};
}
function stock(r){
 let available=rows('products');
 modal('Peças · '+r.name,'<form id="action-form"><div class="field"><label>Peça<select name="productId" required>'+available.map(p=>{let i=state.inventory.find(x=>x.id===p.id);return '<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+((i?.quantity||0)-(i?.reserved||0))+' disponíveis</option>'}).join('')+'</select></label></div><div class="field"><label>Quantidade<input name="quantity" type="number" min="1" step="1" value="1" required></label></div><div class="field"><label>Operação<select name="action"><option value="reserve">Reservar</option><option value="consume">Confirmar utilização</option><option value="release">Liberar reserva</option></select></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Confirmar</button></div></form>');
 bindAction(f=>doAction({action:f.get('action'),orderId:r.id,productId:f.get('productId'),quantity:Number(f.get('quantity'))}));
}
function pay(r){
 modal('Registrar recebimento','<form id="action-form"><div class="field"><label>Valor (R$)<input name="amount" type="number" min=".01" step=".01" required></label></div><div class="field"><label>Forma<select name="method">'+['Pix','Dinheiro','Crédito','Débito','Combinado'].map(v=>'<option>'+v+'</option>').join('')+'</select></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Registrar recebimento</button></div></form>');
 bindAction(f=>doAction({action:'payment',orderId:r.id,amount:Number(f.get('amount')),method:f.get('method')}));
}
function simulate(r){
 modal('Simulador IoT','<form id="action-form"><div class="field"><label>Leitura ('+esc(r.data.metric)+')<input name="value" type="number" step="any" value="'+esc(r.data.limit||80)+'" required></label></div><p>Acima do limite configurado, uma ocorrência e uma ordem serão geradas.</p><p class="error" id="action-error"></p><div class="actions"><button class="btn">Enviar leitura</button></div></form>');
 bindAction(f=>doAction({action:'simulate',id:r.id,value:Number(f.get('value'))}));
}
async function deviceKey(r){
 try{let v=await doAction({action:'deviceKey',id:r.id});modal('Credencial do dispositivo','<p>Copie a credencial agora e guarde em local seguro.</p><textarea readonly>'+esc(v.key)+'</textarea>')}catch(e){tell(e.message)}
}
function exportRows(k){
 let list=k==='audit'?state.events:k==='movements'?[]:filteredRows();
 modal('Exportar '+label(k),'<p>'+list.length+' registros no filtro atual.</p><div class="actions"><button class="btn ghost" data-action="download" data-format="csv" data-kind="'+esc(k)+'">CSV</button><button class="btn" data-action="download" data-format="xls" data-kind="'+esc(k)+'">Excel</button></div>');
}
function download(k,format){
 let list=k==='audit'?state.events:filteredRows();let cols=['Nome','Estado','Atualização',...(catalog[k]?.fields||[]).map(f=>f[1])];
 let data=list.map(r=>[r.name,r.status,r.updated_at,...(catalog[k]?.fields||[]).map(([key,,t])=>displayValue(key,r.data?.[key]??'',t))]);
 let safe=v=>{let s=String(v??'');return /^[=+\-@\t\r]/.test(s)?"'"+s:s};
 let content=format==='csv'?'\ufeff'+[cols,...data].map(row=>row.map(v=>'"'+safe(v).replace(/"/g,'""')+'"').join(';')).join('\n'):'<html><meta charset="utf-8"><table>'+[cols,...data].map(row=>'<tr>'+row.map(v=>'<td>'+esc(safe(v))+'</td>').join('')+'</tr>').join('')+'</table></html>';
 let blob=new Blob([content],{type:format==='csv'?'text/csv;charset=utf-8':'application/vnd.ms-excel'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='vincavo-'+k+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);close();
}
function printRecord(r){
 let w=window.open('','_blank');if(!w)return tell('Permita a abertura de uma nova janela.');
 w.document.write('<!doctype html><html lang="pt-BR"><head><title>'+esc(r.name)+'</title><style>body{font:16px Arial;color:#28242c;padding:35px}h1{color:#50334f}p{border-bottom:1px solid #ddd;padding:8px}</style></head><body><h1>Vincavo</h1><h2>'+esc(catalog[r.kind]?.singular)+' · '+esc(r.name)+'</h2><p>Estado: '+esc(r.status)+'</p>'+(catalog[r.kind]?.fields||[]).filter(([k])=>r.data[k]!==undefined).map(([k,l,t])=>'<p><b>'+esc(l)+'</b> '+esc(displayValue(k,r.data[k],t))+'</p>').join('')+'<p>Desenvolvido por LMX Soluções Digitais/Segundo Almeida</p></body></html>');
 w.document.close();w.focus();w.print();
}
function specialPage(){
 if(kind==='users')return '<div class="page-title"><div><h1>Usuários e perfis</h1><p>Acessos da empresa ativa.</p></div><button class="btn" data-action="new-user">Novo usuário</button></div><div class="record-grid">'+state.users.map(u=>'<article class="record-card"><div class="icon-wrap">'+ico('users')+'</div><h3>'+esc(u.name)+'</h3><p>'+esc(u.email)+'</p>'+badge(u.role)+'</article>').join('')+'</div>';
 if(kind==='audit'||kind==='movements'){
  let list=kind==='audit'?state.events:state.movements||[];
  return '<div class="page-title"><div><h1>'+esc(label(kind))+'</h1><p>Histórico de operações registradas.</p></div></div><div class="record-grid">'+(list.length?list.map(e=>'<article class="record-card"><span class="icon-wrap">'+ico('activity')+'</span><h3>'+esc(e.action||e.type)+'</h3><p>'+esc(e.kind||e.product_id||'')+'</p><small>'+dt(e.created_at)+'</small></article>').join(''):'<div class="empty">Nenhuma movimentação registrada.</div>')+'</div>';
 }
 if(kind==='settings')return '<div class="page-title"><div><h1>Configurações</h1><p>Empresa, permissões e rotinas.</p></div></div><div class="panel"><h3>'+esc(state.tenant.name)+'</h3><p>'+esc(state.tenant.segment)+'</p><div class="actions"><button class="btn" data-action="maintenance">Processar preventivas</button><button class="btn ghost" data-action="permissions">Editar permissões</button></div></div>';
 if(kind==='offline')return '<div class="page-title"><div><h1>Sincronização</h1><p>Prepare os dados autorizados para trabalhar sem conexão.</p></div></div><div class="panel"><div class="status-line"><span class="icon-wrap">'+ico('wifi')+'</span><h3>'+ (navigator.onLine?'Conectado':'Sem conexão')+'</h3></div><p>Os dados serão mantidos neste dispositivo até sair da conta. Use apenas em equipamento confiável.</p><div class="actions"><button class="btn" data-action="prepare-offline">'+(offlineReady?'Atualizar dados locais':'Preparar modo offline')+'</button><button class="btn ghost" data-action="sync">Sincronizar fila ('+queue.length+')</button>'+(installPrompt?'<button class="btn ghost" data-action="install">Instalar PWA</button>':'')+'<a class="btn ghost" href="#/section/instalacao">Instalar aplicativo</a>'+'</div></div><div class="record-grid" style="margin-top:16px">'+queue.map((q,i)=>'<article class="record-card"><h3>'+esc(q.body.kind||q.path)+'</h3><p>Pendente de sincronização</p><small>'+esc(q.error||'Aguardando conexão')+'</small></article>').join('')+'</div>';
 return '';
}
function extraDashboard(k){
 if(k==='devices'&&state.readings?.length){
  let data=state.readings.slice(0,24).reverse(),max=Math.max(...data.map(r=>r.value),1),min=Math.min(...data.map(r=>r.value),0);
  let pts=data.map((r,i)=>[20+i*350/Math.max(data.length-1,1),130-(r.value-min)/Math.max(max-min,1)*100]);
  let path=pts.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
  return '<section class="panel" style="margin-bottom:16px"><div class="panel-head"><div><h3>Leituras recentes</h3><p>'+esc(data[data.length-1]?.metric||'Telemetria')+' · '+data.length+' eventos</p></div></div><svg class="chart" viewBox="0 0 400 155" role="img" aria-label="Histórico de leituras"><path d="M20 30H370M20 80H370M20 130H370" stroke="#ddd5da" stroke-dasharray="4 4"/><path d="'+path+'" fill="none" stroke="#50334f" stroke-width="3"/>'+pts.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="#987994"/>').join('')+'</svg></section>';
 }
 if(k==='dispatch'||k==='visits'){
  let clients=rows('clients').filter(r=>Number.isFinite(Number(r.data.lat))&&Number.isFinite(Number(r.data.lng)));
  if(!clients.length)return '';
  let lats=clients.map(r=>Number(r.data.lat)),lngs=clients.map(r=>Number(r.data.lng)),a=Math.min(...lats),b=Math.max(...lats),c=Math.min(...lngs),d=Math.max(...lngs);
  return '<section class="panel" style="margin-bottom:16px"><div class="panel-head"><div><h3>Distribuição geográfica</h3><p>Visão local por coordenadas dos clientes.</p></div></div><svg class="chart" viewBox="0 0 400 165" role="img" aria-label="Distribuição por coordenadas"><defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#ddd5da"/></pattern></defs><rect width="400" height="165" rx="12" fill="#f4f1ea"/><rect width="400" height="165" fill="url(#grid)"/>'+clients.map(r=>{let x=25+(Number(r.data.lng)-c)/Math.max(d-c,.001)*340,y=140-(Number(r.data.lat)-a)/Math.max(b-a,.001)*110;return '<circle cx="'+x+'" cy="'+y+'" r="7" fill="#50334f" stroke="#d4f05a" stroke-width="3"><title>'+esc(r.name)+'</title></circle>'}).join('')+'</svg></section>';
 }
 return '';
}
function newUser(){
 modal('Novo usuário','<form id="action-form"><div class="form-grid"><div class="field"><label>Nome<input name="name" required></label></div><div class="field"><label>E-mail<input type="email" name="email" required></label></div><div class="field"><label>Senha inicial<input type="password" name="password" minlength="10" required></label></div><div class="field"><label>Perfil<select name="role">'+['Administrador','Gestor operacional','Atendente','Despachante','Técnico interno','Técnico externo','Estoquista','Operador de caixa','Financeiro','Cliente'].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><div class="field full"><label>Cliente vinculado<select name="clientId"><option value="">Nenhum</option>'+rows('clients').map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')+'</select></label></div></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Criar usuário</button></div></form>');
 bindAction(async f=>{await api('users',Object.fromEntries(f));await loadState();renderApp()});
}
function dbLocal(){return new Promise((resolve,reject)=>{let r=indexedDB.open('vincavo-offline',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function storeLocal(key,value){if(window.VincavoNative){window.VincavoNative.putLocal(key,JSON.stringify(value));return}let db=await dbLocal();return new Promise((resolve,reject)=>{let t=db.transaction('kv','readwrite');t.objectStore('kv').put(value,key);t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)})}
async function readLocal(key){if(window.VincavoNative){let v=window.VincavoNative.getLocal(key);return v?JSON.parse(v):null}let db=await dbLocal();return new Promise((resolve,reject)=>{let r=db.transaction('kv').objectStore('kv').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>reject(r.error)})}
async function clearLocal(){if(window.VincavoNative){window.VincavoNative.clearLocal();return}let db=await dbLocal();return new Promise(resolve=>{let t=db.transaction('kv','readwrite');t.objectStore('kv').clear();t.oncomplete=()=>{db.close();resolve()}})}
async function sync(){
 if(!offlineReady)return tell('Prepare o modo offline primeiro.');
 let pending=[];
 for(let q of queue){try{await api(q.path,q.body)}catch(e){pending.push({...q,error:e.message})}}
 queue=pending;await storeLocal('queue',queue);await loadState();renderApp();tell(queue.length?'Há operações que precisam de revisão.':'Sincronização concluída.');
}
async function routeTo(){
 route=location.hash.slice(1)||'/';close();
 if(route==='/login'){await login();return}
 if(route.startsWith('/app/')){
  if(!state){
   app.innerHTML=header()+'<main class="workspace route-pending" aria-live="polite"><div class="v-kicker">Vincavo</div><h1>Preparando sua área de trabalho</h1><div class="pending-grid"><i></i><i></i><i></i></div></main>'+footer();
   try{await loadState()}catch(e){
    if(e.network){let saved=await readLocal('snapshot').catch(()=>null);if(saved){state=saved;offlineReady=true;queue=await readLocal('queue')||[]}else{location.hash='#/login';return}}
    else if(e.status===401){location.hash='#/login';return}
    else{app.innerHTML=header()+'<main class="workspace"><section class="panel"><h1>Não foi possível abrir o painel</h1><p>'+esc(e.message)+'</p><div class="actions"><button class="btn" data-action="retry-panel">Tentar novamente</button><a class="btn ghost" href="#/login">Voltar ao acesso</a></div></section></main>'+footer();return}
   }
  }
  let [path,query]=route.slice(5).split('?');kind=path||'dashboard';filter=new URLSearchParams(query||'').get('filter')||'';search='';view='cards';
  if(!allowed(kind)){kind='dashboard'}
  renderApp();return;
 }
 landing();
}
function renderApp(){
 if(!state)return;
 shell();let root=$('#workspace');
 if(kind==='dashboard'){root.innerHTML=dashboard();if($('#period')){$('#period').value=period;$('#period').onchange=e=>{period=e.target.value;renderApp()}}return}
 if(['users','settings','offline','audit','movements'].includes(kind)){root.innerHTML=specialPage();return}
 root.innerHTML=modulePage();if(kind==='requests'&&state.user.role==='Cliente')root.insertAdjacentHTML('afterbegin','<div class="actions" style="margin-bottom:16px"><button class="btn" data-action="customer-request">Nova solicitação</button></div>');if(kind==='transfers'&&state.permissions.transfers?.write)root.insertAdjacentHTML('afterbegin','<div class="actions" style="margin-bottom:16px"><button class="btn" data-action="mobile-stock">Movimentar carga</button></div>');if(kind==='sales'&&state.permissions.sales?.write)root.insertAdjacentHTML('afterbegin','<div class="actions" style="margin-bottom:16px"><button class="btn" data-action="cash">Abrir ou fechar caixa</button></div>');let extra=extraDashboard(kind);if(kind==='visits'&&calendarView&&$('#results')){$('#results').innerHTML=calendarPage();return}if(extra&&$('#results'))$('#results').insertAdjacentHTML('beforebegin',extra);
 if($('#search'))$('#search').oninput=e=>{search=e.target.value;results()};
 if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;results()};
 results();
}
document.addEventListener('click',async e=>{
 let stage=e.target.closest('[data-stage]');
 if(stage){selectStage(Number(stage.dataset.stage));return}
 let el=e.target.closest('[data-action]');if(!el)return;
 let a=el.dataset.action,r=find(el.dataset.id);
 try{
  if(a==='close')close();
  else if(a==='retry-panel')await routeTo();
  else if(a==='menu')$('.shell')?.classList.toggle('nav-open');
  else if(a==='password'){
   modal('Alterar senha','<form id="action-form"><div class="field"><label>Senha atual<input type="password" name="current" autocomplete="current-password" required></label></div><div class="field"><label>Nova senha<input type="password" name="password" autocomplete="new-password" minlength="12" required></label></div><p class="error" id="action-error"></p><button class="btn">Alterar senha</button></form>');
   bindAction(async f=>{await api('password',Object.fromEntries(f));await clearLocal();state=null;offlineReady=false;queue=[];location.hash='#/login'});
  }
  else if(a==='logout'){ if(queue.length&&!confirm('Há operações pendentes neste dispositivo. Sair e apagar a fila local?'))return;await api('logout',{}).catch(()=>{});await clearLocal();state=null;queue=[];offlineReady=false;location.hash='#/login'}
  else if(a==='new')edit(el.dataset.kind);
  else if(a==='detail')await detail(el.dataset.id);
  else if(a==='edit'&&r)edit(r.kind,r);
  else if(a==='copy'&&r)edit(r.kind,null,{name:r.name+' · revisão',data:r.data});
  else if(a==='decision'&&r)decision(r);
  else if(a==='stock'&&r)stock(r);
  else if(a==='pay'&&r)pay(r);
  else if(a==='simulate'&&r)simulate(r);
  else if(a==='device-key'&&r)await deviceKey(r);
  else if(a==='print'&&r)printRecord(r);
  else if(a==='qr'&&r)modal('QR · '+r.name,qrSvg('vincavo:'+r.id)+'<p class="mono">'+esc(r.id)+'</p>');
  else if(a==='scan')scanQR();
  else if(a==='permissions')permissionsEditor();
  else if(a==='signature'&&r)signature(r);
  else if(a==='customer-request')customerRequest();
  else if(a==='purchase-receive'&&r)receivePurchase(r);
  else if(a==='mobile-stock')mobileStock();
  else if(a==='cash')cashAction();
  else if(a==='dashboard-mode'){dashboardMode=el.dataset.value;renderApp()}
  else if(a==='calendar'){calendarView=!calendarView;renderApp()}
  else if(a==='calendar-step'){calendarMonth+=Number(el.dataset.value);renderApp()}
  else if(a==='toggle-view'){if(kind==='board'){location.hash='#/app/orders'}else{view=view==='board'?'cards':'board';renderApp()}}
  else if(a==='status-filter')location.hash='#/app/orders?filter='+encodeURIComponent(el.dataset.value);
  else if(a==='export')exportRows(el.dataset.kind);
  else if(a==='download')download(el.dataset.kind,el.dataset.format);
  else if(a==='new-user')newUser();
  else if(a==='prepare-offline'){await storeLocal('snapshot',state);await storeLocal('queue',queue);offlineReady=true;renderApp();tell('Dados disponíveis neste dispositivo.')}
  else if(a==='sync')await sync();
  else if((a==='install'||a==='install-pwa')&&installPrompt){await installPrompt.prompt();installPrompt=null}
  else if(a==='install-pwa'){tell('Use a opção Instalar aplicativo no menu do navegador. No iPhone, use Compartilhar e Adicionar à Tela de Início.')}
  else if(a==='maintenance'){let v=await doAction({action:'preventive'});tell(v.created+' preventivas geradas.')}
 }catch(err){tell(err.message)}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')close();
 let stage=e.target.closest('[data-stage]');if(!stage)return;
 let index=Number(stage.dataset.stage),count=document.querySelectorAll('[data-stage]').length;
 let next=e.key==='ArrowRight'?(index+1)%count:e.key==='ArrowLeft'?(index+count-1)%count:e.key==='Home'?0:e.key==='End'?count-1:null;
 if(next!==null){e.preventDefault();selectStage(next,true)}
});
overlay.addEventListener('click',e=>{if(e.target.classList.contains('modal-back'))close()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
window.addEventListener('online',()=>{tell('Conexão restabelecida.');if(offlineReady&&queue.length)sync().catch(e=>tell(e.message))});
window.addEventListener('offline',()=>tell('Sem conexão.'));
window.addEventListener('hashchange',routeTo);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state&&route.startsWith('/app/')&&!overlay.innerHTML)loadState().then(renderApp).catch(()=>{})});
setInterval(()=>{if(!document.hidden&&state&&route.startsWith('/app/')&&!overlay.innerHTML&&navigator.onLine)loadState().then(renderApp).catch(()=>{})},45000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// A interface abre imediatamente. O armazenamento local é opcional.
routeTo().catch(()=>{location.hash='#/login'});
Promise.all([readLocal('snapshot').catch(()=>null),readLocal('queue').catch(()=>null)]).then(([s,q])=>{if(s){offlineReady=true;queue=q||[];}});
function permissionsEditor(){
 let roles=['Gestor operacional','Atendente','Despachante','Técnico interno','Técnico externo','Estoquista','Operador de caixa','Financeiro','Cliente'];
 let settings={};try{settings=JSON.parse(state.tenant.settings||'{}').permissions||{}}catch{}
 modal('Permissões por perfil','<form id="action-form"><div class="field"><label>Perfil<select id="permission-role">'+roles.map(r=>'<option>'+esc(r)+'</option>').join('')+'</select></label></div><div id="permission-fields"></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Salvar permissões</button></div></form>');
 function show(){let r=$('#permission-role').value,p=settings[r]||{read:Object.keys(catalog),write:[]};
 $('#permission-fields').innerHTML='<div class="checklist">'+Object.keys(catalog).map(k=>'<label><input type="checkbox" name="read" value="'+k+'" '+(p.read.includes(k)?'checked':'')+'> Consultar '+esc(catalog[k].label)+' <input type="checkbox" name="write" value="'+k+'" '+(p.write.includes(k)?'checked':'')+'> Alterar</label>').join('')+'</div>';}
 $('#permission-role').onchange=show;show();
 bindAction(async f=>{let role=$('#permission-role').value;settings[role]={read:f.getAll('read'),write:f.getAll('write')};await api('settings',{permissions:settings});await loadState();renderApp()});
}
let scanStream=null,scanTimer=null;
function stopScan(){clearInterval(scanTimer);scanStream?.getTracks().forEach(t=>t.stop());scanStream=null}
async function scanQR(){
 modal('Ler QR do equipamento','<video id="scan-video" autoplay playsinline style="width:100%;border-radius:12px"></video><form id="action-form"><div class="field"><label>Identificador<input name="code" placeholder="vincavo:identificador" required></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Consultar</button></div></form>');
 const open=code=>{let rid=String(code).replace(/^vincavo:/,'');let r=find(rid);if(!r||r.kind!=='equipment')throw Error('Equipamento não encontrado ou sem acesso.');stopScan();detail(r.id)};
 bindAction(async f=>{open(f.get('code'));return {keep:true}});
 $('#action-form').onsubmit=e=>{e.preventDefault();try{open(new FormData(e.target).get('code'))}catch(err){$('#action-error').textContent=err.message}};
 if(!('BarcodeDetector' in window))return;
 try{scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});let v=$('#scan-video');if(!v){stopScan();return}v.srcObject=scanStream;let detector=new BarcodeDetector({formats:['qr_code']});
 scanTimer=setInterval(async()=>{try{if(!$('#scan-video'))return stopScan();let codes=await detector.detect(v);if(codes[0])open(codes[0].rawValue)}catch{}},700);
 }catch{tell('Câmera indisponível. Informe o identificador.')}
}
let calendarView=false,calendarMonth=0;
function dashboard(){
 const modes=[['executive','Executivo'],['operation','Operacional'],['stock','Estoque'],['quality','Qualidade'],['technical','Técnico']];
 let tabs='<div class="dashboard-tabs" aria-label="Visões do painel">'+modes.filter(([k])=>k==='executive'||k==='operation'&&allowed('orders')||k==='stock'&&allowed('products')||k==='quality'&&allowed('warranties')||k==='technical'&&allowed('devices')).map(([k,l])=>'<button class="btn small '+(dashboardMode===k?'':'ghost')+'" data-action="dashboard-mode" data-value="'+k+'">'+l+'</button>').join('')+'</div>';
 if(dashboardMode==='executive')return tabs+executiveDashboard();
 let orders=rows('orders'),inv=state.inventory,visits=rows('visits'),devices=rows('devices'),alerts=rows('alerts'),w=rows('warranties');
 let entries=[],list=[],title='';
 if(dashboardMode==='operation'){
  title='Operação diária';let overdue=orders.filter(r=>r.data.due&&r.data.due<new Date().toISOString().slice(0,10)&&!['Concluída','Entregue','Cancelada'].includes(r.status));
  entries=[['Ordens abertas',orders.filter(r=>!['Concluída','Entregue','Cancelada'].includes(r.status)).length,'clipboard','orders'],['Visitas previstas',visits.filter(r=>r.status==='Agendada').length,'calendar','visits','Agendada'],['Aguardando peças',orders.filter(r=>r.status==='Aguardando peças').length,'box','orders','Aguardando peças'],['Em atraso',overdue.length,'alert','orders']];
  list=overdue.length?overdue:orders.slice(0,6);
 }else if(dashboardMode==='stock'){
  title='Saúde do estoque';let low=inv.filter(i=>i.quantity-i.reserved<=Number(find(i.id)?.data.minimum||0));
  entries=[['Produtos',inv.length,'box','products'],['Unidades reservadas',inv.reduce((a,i)=>a+i.reserved,0),'clipboard','products'],['Abaixo do mínimo',low.length,'alert','products'],['Valor em estoque',money(inv.reduce((a,i)=>a+i.quantity*Number(find(i.id)?.data.cost||0),0)),'wallet','products']];
  list=low.map(i=>find(i.id)).filter(Boolean);
 }else if(dashboardMode==='quality'){
  title='Qualidade dos serviços';let returns=orders.filter(r=>r.status==='Retorno em garantia');
  entries=[['Retornos',returns.length,'shield','orders','Retorno em garantia'],['Garantias',w.length,'shield','warranties'],['Concluídas',orders.filter(r=>r.status==='Concluída').length,'clipboard','orders','Concluída'],['Em testes',orders.filter(r=>r.status==='Em testes').length,'activity','orders','Em testes']];list=returns.length?returns:w.slice(0,6);
 }else{
  title='Monitoramento técnico';let readings=state.readings;
  entries=[['Dispositivos',devices.length,'cpu','devices'],['Ocorrências abertas',alerts.filter(r=>r.status==='Aberta').length,'alert','alerts','Aberta'],['Leituras recentes',readings.length,'activity','devices'],['Fila offline',queue.length,'wifi','offline']];list=alerts.length?alerts:devices;
 }
 return tabs+'<div class="page-title"><div><div class="eyebrow muted">Painel Vincavo</div><h1>'+title+'</h1><p>Indicadores da empresa ativa.</p></div></div><div class="metric-grid">'+entries.map(x=>metric(...x)).join('')+'</div><section class="panel"><div class="panel-head"><h3>Registros relacionados</h3></div><div class="record-grid">'+(list.length?list.slice(0,9).map(r=>card(r)).join(''):'<div class="empty">Sem registros neste indicador.</div>')+'</div></section>';
}
function calendarPage(){
 let current=new Date();current.setDate(1);current.setMonth(current.getMonth()+calendarMonth);
 let year=current.getFullYear(),month=current.getMonth(),count=new Date(year,month+1,0).getDate(),offset=current.getDay();
 let items=filteredRows();
 return '<div class="panel"><div class="panel-head"><h3>'+current.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})+'</h3><div class="actions"><button class="btn ghost small" data-action="calendar-step" data-value="-1">Anterior</button><button class="btn ghost small" data-action="calendar-step" data-value="1">Próximo</button></div></div><div class="calendar-grid">'+['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d=>'<div class="cal-head">'+d+'</div>').join('')+Array.from({length:offset},()=>'<div class="cal-day blank"></div>').join('')+Array.from({length:count},(_,i)=>{
 let key=year+'-'+String(month+1).padStart(2,'0')+'-'+String(i+1).padStart(2,'0');let list=items.filter(r=>r.data.start?.slice(0,10)===key);
 return '<div class="cal-day"><strong>'+(i+1)+'</strong>'+list.map(r=>'<button class="cal-event" data-action="detail" data-id="'+esc(r.id)+'">'+esc(r.name)+'</button>').join('')+'</div>';
 }).join('')+'</div></div>';
}
function receivePurchase(r){
 modal('Receber · '+r.name,'<form id="action-form"><div class="field"><label>Quantidade recebida<input name="quantity" type="number" min="1" step="1" required value="1"></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Confirmar recebimento</button></div></form>');
 bindAction(f=>doAction({action:'receivePurchase',id:r.id,quantity:Number(f.get('quantity'))}));
}
function mobileStock(){
 modal('Movimentação de carga móvel','<form id="action-form"><div class="form-grid"><div class="field full"><label>Peça<select name="productId" required>'+rows('products').map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')+'</select></label></div><div class="field"><label>Técnico<select name="technician" required>'+state.users.filter(u=>u.role.startsWith('Técnico')).map(u=>'<option value="'+esc(u.id)+'">'+esc(u.name)+'</option>').join('')+'</select></label></div><div class="field"><label>Operação<select name="type"><option value="dispatch">Enviar para carga</option><option value="return">Devolver ao depósito</option><option value="use">Utilizar na carga</option></select></label></div><div class="field"><label>Quantidade<input name="quantity" type="number" min="1" step="1" value="1" required></label></div></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Confirmar</button></div></form>');
 bindAction(f=>doAction({action:'mobileStock',...Object.fromEntries(f),quantity:Number(f.get('quantity'))}));
}
function cashAction(){
 let open=state.cashSessions?.some(c=>c.state==='open');
 modal(open?'Fechar caixa':'Abrir caixa','<form id="action-form"><div class="field"><label>'+(open?'Valor contado (R$)':'Fundo inicial (R$)')+'<input name="amount" type="number" min="0" step=".01" required value="0"></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Confirmar</button></div></form>');
 bindAction(f=>doAction({action:open?'cashClose':'cashOpen',amount:Number(f.get('amount'))}));
}
function customerRequest(){
 modal('Nova solicitação','<form id="action-form"><div class="field"><label>Tipo<select name="type">'+['Manutenção','Visita','Reagendamento','Alteração','Avaliação'].map(t=>'<option>'+t+'</option>').join('')+'</select></label></div><div class="field"><label>Equipamento<select name="equipmentId"><option value="">Selecione</option>'+rows('equipment').map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')+'</select></label></div><div class="field"><label>Descrição<textarea name="notes" required></textarea></label></div><p class="error" id="action-error"></p><div class="actions"><button class="btn">Enviar solicitação</button></div></form>');
 bindAction(f=>doAction({action:'customerRequest',...Object.fromEntries(f)}));
}
function signature(r){
 modal('Assinatura de recebimento','<p>Assine na área abaixo.</p><canvas id="signature-pad" width="560" height="200" style="width:100%;background:white;border:1px solid #ddd5da;border-radius:12px;touch-action:none"></canvas><p class="error" id="sig-error"></p><div class="actions"><button class="btn ghost" id="sig-clear">Limpar</button><button class="btn" id="sig-save">Salvar assinatura</button></div>');
 let canvas=$('#signature-pad'),ctx=canvas.getContext('2d'),drawing=false,used=false;
 ctx.lineWidth=2.5;ctx.lineCap='round';ctx.strokeStyle='#28242c';
 function pos(e){let a=canvas.getBoundingClientRect();return [(e.clientX-a.left)*canvas.width/a.width,(e.clientY-a.top)*canvas.height/a.height]}
 canvas.onpointerdown=e=>{drawing=true;used=true;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...pos(e))};
 canvas.onpointermove=e=>{if(drawing){ctx.lineTo(...pos(e));ctx.stroke()}};
 canvas.onpointerup=canvas.onpointercancel=()=>drawing=false;
 $('#sig-clear').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);used=false};
 $('#sig-save').onclick=async()=>{if(!used){$('#sig-error').textContent='Faça a assinatura antes de salvar.';return}
  try{await api('attachments',{recordId:r.id,name:'assinatura.png',mime:'image/png',shared:true,content:canvas.toDataURL('image/png').split(',')[1]});close();tell('Assinatura registrada.')}catch(e){$('#sig-error').textContent=e.message}
 };
}
