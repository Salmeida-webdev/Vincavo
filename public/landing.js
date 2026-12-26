const photo=(name,alt,cls='',eager=false)=>`<img class="${cls}" src="/assets/${name}.webp" srcset="/assets/${name}-sm.webp 560w, /assets/${name}.webp 1200w" sizes="(max-width: 760px) 100vw, 48vw" alt="${alt}" ${eager?'fetchpriority="high" decoding="async"':'loading="lazy" decoding="async"'}>`;
const solutions=[
 ['diagnostico','Diagnóstico e reparo','Registre sintomas, laudos, peças e testes em uma ordem acompanhada do recebimento à entrega.'],
 ['inspecao','Serviços em campo','Organize visitas, responsáveis e prazos. Consulte o histórico do equipamento antes de sair.'],
 ['pecas','Estoque e compras','Controle reservas, consumo, reposições e transferências entre unidades e equipes.']
];
const journeys=[
 ['oficina','Oficina','Receba o equipamento, documente o diagnóstico e acompanhe o reparo até os testes finais.'],
 ['campo','Atendimento externo','Distribua visitas e registre a execução no local com o histórico da unidade.'],
 ['estoque','Suprimentos','Acompanhe componentes disponíveis, reservas e compras em andamento.'],
 ['equipe','Gestão','Reúna indicadores de operação, receitas e qualidade para orientar as decisões.']
];
const stages=[
 ['Recebimento','A equipe registra o cliente, identifica o equipamento e abre a ordem com o problema informado. O histórico fica vinculado ao equipamento.','Cadastro do equipamento','Ordem aberta'],
 ['Diagnóstico','O técnico consulta a ordem, registra a análise e prepara o orçamento com mão de obra e peças. O cliente pode acompanhar a decisão.','Laudo técnico','Orçamento para aprovação'],
 ['Execução','Após a aprovação, a equipe acompanha o reparo ou agenda a visita. As peças podem ser reservadas e a utilização registrada na ordem.','Reserva de peças','Serviço em execução'],
 ['Entrega','A equipe registra os testes, atualiza a etapa e acompanha a entrega. O recebimento e os dados de garantia podem ser consultados nos módulos correspondentes.','Testes e entrega','Histórico atualizado']
];
const modules=[
 ['01','Ordens de serviço','Abertura, diagnóstico, prioridades, responsáveis e acompanhamento por etapa no Kanban.'],
 ['02','Clientes e equipamentos','Cadastros vinculados, identificação por número de série e consulta do histórico técnico.'],
 ['03','Orçamentos e aprovações','Composição de valores, envio para decisão e registro de aprovação ou solicitação de alteração.'],
 ['04','Agenda e despacho','Visitas com responsável, horário e duração, com verificação de conflitos de agenda.'],
 ['05','Estoque e compras','Saldos, reservas, consumo, recebimento de compras e movimentação de cargas.'],
 ['06','Caixa e financeiro','Registro de vendas, recebimentos e lançamentos para acompanhar a operação.'],
 ['07','Garantias e contratos','Acompanhamento de retornos, vigências e atividades de manutenção preventiva.'],
 ['08','Telemetria e ocorrências','Consulta de leituras de dispositivos e geração de ocorrências conforme limites configurados.']
];
const roles=[
 ['Administrador','Configura usuários e permissões, acompanha a empresa e consulta a auditoria.'],
 ['Gestor operacional','Acompanha indicadores, ordens, equipes e gargalos da operação.'],
 ['Atendimento e despacho','Cadastra solicitações e organiza visitas conforme as permissões do perfil.'],
 ['Técnicos','Consultam ordens, registram a execução e acompanham os serviços atribuídos.'],
 ['Estoque e financeiro','Controlam componentes, compras e registros de recebimento conforme o acesso.'],
 ['Cliente','Consulta os serviços vinculados ao seu cadastro e decide sobre orçamentos.']
];
const faqs=[
 ['Para quais empresas o Vincavo foi pensado?','Para operações de assistência técnica e manutenção de eletrônicos, eletrodomésticos, climatização, segurança, redes e equipamentos industriais ou comerciais. A configuração depende da rotina de cada empresa.'],
 ['É possível acompanhar uma ordem do início ao fim?','Sim. A ordem reúne o equipamento, o problema informado, o responsável, a prioridade, o prazo e as atualizações de etapa. O orçamento e as movimentações de peças podem ser vinculados ao serviço.'],
 ['Como o cliente aprova um orçamento?','O perfil de cliente acessa os registros vinculados ao seu cadastro e pode registrar a decisão sobre o orçamento. A equipe acompanha o estado dessa decisão.'],
 ['O sistema ajuda a evitar conflitos de visita?','A agenda registra técnico, início e duração. Ao salvar uma visita, a aplicação verifica conflitos de horário para o responsável.'],
 ['Como funciona o controle de peças?','A equipe consulta o saldo disponível, reserva componentes para uma ordem e registra o consumo ou a liberação da reserva. Compras e movimentações ficam registradas nos módulos de suprimentos.'],
 ['O que acontece quando a conexão cai?','O modo offline pode ser preparado no dispositivo para consultar dados salvos e enfileirar operações compatíveis. A sincronização precisa de conexão e pode exigir revisão de conflitos.'],
 ['Posso usar no celular?','A interface se adapta a telas menores e oferece instalação como PWA nos navegadores compatíveis. Os recursos disponíveis dependem do navegador e do dispositivo.'],
 ['A telemetria gera alertas?','As leituras recebidas são comparadas aos limites configurados para o dispositivo. Uma leitura acima do limite pode gerar uma ocorrência e uma ordem para acompanhamento.'],
 ['O financeiro realiza pagamentos bancários?','O módulo registra vendas e recebimentos para controle interno. A movimentação bancária depende de integração com o provedor de pagamento utilizado pela empresa.']
];
function heading(kicker,title,desc=''){
 return `<div class="v-section-head"><div><div class="v-kicker">${kicker}</div><h2>${title}</h2></div>${desc?`<p>${desc}</p>`:''}</div>`;
}
function stagePanel(s,i){
 return `<div class="stage-panel" id="stage-panel-${i}" role="tabpanel" aria-labelledby="stage-tab-${i}" ${i?'hidden':''}><div><span class="v-index">Etapa 0${i+1}</span><h3>${s[0]}</h3><p>${s[1]}</p></div><div class="stage-result"><small>Registros da etapa</small><strong>${s[2]}</strong><strong>${s[3]}</strong></div></div>`;
}
export function landingContent(header,footer){
 return header()+`<main class="marketing">
 <section class="v-hero"><div class="v-hero-inner"><div class="v-hero-copy"><div class="v-kicker"><i></i> Gestão técnica integrada</div><h1>Controle cada etapa<br>do <em>serviço técnico.</em></h1><p>Da entrada do equipamento à entrega. Vincavo conecta oficina, equipes em campo, peças e financeiro em uma operação organizada.</p><div class="actions"><a class="btn lime" href="#/login">Acessar plataforma</a><a class="btn darkghost" href="#/section/solucoes">Explorar soluções</a></div></div>
 <div class="v-hero-media">${photo('oficina','Técnico realizando diagnóstico em bancada eletrônica','',true)}<div class="v-photo-caption"><span class="live-dot"></span><div><strong>Oficina conectada</strong><small>Diagnóstico · execução · entrega</small></div></div></div></div>
 <div class="v-process"><span><b>01</b> Recebimento</span><span><b>02</b> Diagnóstico</span><span><b>03</b> Execução</span><span><b>04</b> Entrega</span></div></section>
 <section id="solucoes" class="v-section">${heading('Soluções','Uma operação conectada','Os registros de cada serviço acompanham o trabalho das equipes e os recursos utilizados.')}
 <div class="v-solutions">${solutions.map(([im,title,desc],i)=>`<article class="v-solution">${photo(im,title)}<div class="v-solution-copy"><span class="v-index">0${i+1}</span><h3>${title}</h3><p>${desc}</p></div></article>`).join('')}</div></section>
 <section id="fluxo" class="v-section v-flow">${heading('Fluxo de serviço','Uma ordem, do início ao fim','Selecione uma etapa para ver como os registros avançam entre atendimento, oficina e gestão.')}
 <div class="stage-tabs" role="tablist" aria-label="Etapas do serviço">${stages.map((s,i)=>`<button type="button" role="tab" id="stage-tab-${i}" aria-controls="stage-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-stage="${i}"><b>0${i+1}</b> ${s[0]}</button>`).join('')}</div>
 <div class="stage-panels">${stages.map(stagePanel).join('')}</div></section>
 <section id="modulos" class="v-section">${heading('Módulos','Ferramentas para cada rotina','Consulte o que cada área reúne para manter o serviço e seus registros organizados.')}
 <div class="module-directory">${modules.map(([n,t,d])=>`<article class="module-entry"><span class="module-number">${n}</span><div><h3>${t}</h3><p>${d}</p></div></article>`).join('')}</div></section>
 <section id="operacao" class="v-section v-operations">${heading('Ambientes de trabalho','Visões para cada equipe','Uma base compartilhada, com acesso conforme o perfil e a empresa ativa.')}
 <div class="v-journeys">${journeys.map(([im,title,desc],i)=>`<article class="v-journey">${photo(im,title)}<div><span class="v-index">0${i+1}</span><h3>${title}</h3><p>${desc}</p></div></article>`).join('')}</div></section>
 <section id="perfis" class="v-section">${heading('Perfis de acesso','Cada equipe com sua área','As permissões definem quais registros podem ser consultados ou alterados em cada rotina.')}
 <div class="role-grid">${roles.map(([t,d])=>`<article class="role-entry"><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>
 <section id="segmentos" class="v-section v-segments"><div><div class="v-kicker">Aplicações</div><h2>Para operações de manutenção</h2><p>O Vincavo organiza serviços que passam por diagnóstico, execução, peças e acompanhamento do cliente.</p></div>
 <div class="segment-list">${['Eletrônicos e informática','Climatização','Segurança eletrônica','Redes e provedores','Instalações elétricas','Máquinas industriais','Eletrodomésticos','Equipamentos comerciais'].map(t=>`<span>${t}</span>`).join('')}</div></section>
 <section id="acompanhamento" class="v-section v-benefits"><div><div class="v-kicker">Gestão e acompanhamento</div><h2>Informação para decidir</h2><p>Indicadores e históricos ajudam a identificar gargalos e acompanhar o serviço.</p><a class="btn" href="#/login">Entrar na plataforma</a></div>
 <div class="v-benefit-list"><article><strong>Ordens e prazos</strong><p>Filtre etapas, prioridades e responsáveis no painel e no Kanban.</p></article><article><strong>Peças disponíveis</strong><p>Consulte saldos e reservas antes de confirmar o uso de componentes.</p></article><article><strong>Telemetria e qualidade</strong><p>Acompanhe leituras, ocorrências e retornos de manutenção.</p></article></div></section>
 <section id="instalacao" class="v-section v-benefits"><div><div class="v-kicker">Aplicativos</div><h2>Vincavo no seu dispositivo</h2><p>Instale o aplicativo web pelo navegador ou obtenha a versão para Windows. Prepare os dados no painel para trabalhar offline e sincronizar depois.</p><div class="actions"><button class="btn" data-action="install-pwa">Instalar PWA</button><a class="btn ghost" href="https://github.com/Salmeida-webdev/Vincavo/releases/download/v1.0.0/Vincavo-Setup.exe">Baixar para Windows</a></div></div><div class="v-benefit-list"><article><strong>Aplicativo web</strong><p>Use a opção Instalar aplicativo do navegador. No iPhone, use Compartilhar e Adicionar à Tela de Início.</p></article><article><strong>Windows x64</strong><p>Instalador com interface local. A primeira entrada exige conexão e a preparação dos dados no painel.</p></article></div></section>
 <section id="duvidas" class="v-section v-faq">${heading('Dúvidas frequentes','Perguntas sobre a plataforma','Abra uma pergunta para consultar os detalhes.')}
 <div class="faq-list">${faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
 <section class="v-cta"><div><div class="v-kicker">Vincavo</div><h2>Conheça a central de operações</h2><p>Selecione a empresa e o perfil para explorar o painel e os fluxos disponíveis.</p></div><a class="btn lime" href="#/login">Acessar plataforma</a></section></main>`+footer();
}
export function selectStage(index,focus=false){
 const tabs=[...document.querySelectorAll('[data-stage]')];
 if(!tabs[index])return;
 tabs.forEach((tab,i)=>{
  tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;
  const panel=document.getElementById('stage-panel-'+i);if(panel)panel.hidden=i!==index;
 });
 if(focus)tabs[index].focus();
}
