// Testa a Engenharia no visual novo (etapa 9): a moldura, o Quadro (Quadro, Agenda, Lista, Tabela) e a Análise. Dados INVENTADOS e toda gravação bloqueada.
// O arrastar, os filtros e a janela de iniciar a etapa estão em ../teste_enderecos/teste_engenharia_quadro.cjs.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_engenharia_vn.cjs      SO=lista|passos|operador|analise|falha|horas|tabela|minhas|extras|relatorios|layout|lh (layout de Horas/Tarefas)|dev|devgrava|devsalvo|ld (layout do Desenvolvimento)   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./engenharia_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const { uuid } = dados;
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '.acn-eq .acn-vn-kc, .acn-eq .acn-vn-item, .acn-eq tbody tr td, .acn-eq .acn-faixa, .acn-eq-agenda, [data-teste=os-veiculares], .acn-eng .acn-faixa, .acn-ht .acn-vn-item, .acn-ht tbody tr td, .acn-ht .acn-vn-dados, .acn-dsv .acn-vn-kc, .acn-dsv .acn-vn-item, .acn-dsv .acn-faixa';
const ESCRITA = (u, m, corpo, cab) => { const id = (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x', x = { ...([...dados.PROJETOS, ...dados.TAREFAS, ...dados.DEMANDAS, ...dados.OSS, ...dados.HORAS, ...dados.EXTRAS, ...dados.DEVS, ...dados.ITENS_PCP].find(l => l.id === id) || { id }), ...(m === 'PATCH' ? JSON.parse(corpo || '{}') : {}) }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  if (o.escuro) await p.evaluateOnNewDocument(() => { localStorage.setItem('acn_dark', '1'); localStorage.setItem('darkMode', 'true'); });
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); if (o.escuro) await p.evaluate(() => document.body.classList.add('dark'));
  await p.waitForSelector(PRONTO, { timeout: 40000 }); await espera(1500);
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'eng-' + n + '.png') }) : null);
const DET = '.acn-eng .acn-vn-detalhe ', ITEM = '.acn-eng .acn-vn-item-abrir', VISAO = '.acn-eng .acn-vn-visao button', ABA = '.acn-eng .acn-vn-abas [role=tab]', ACAO = DET + '.acn-vn-acoes .acn-b', DIALOGO = '.acn-dialogo-rodape .acn-dialogo-btn';
const hash = p => p.evaluate(() => location.hash);
async function filtrado() {   // o item gravado que sai do filtro: o detalhe acompanha a última leitura e não oferece o passo de novo
  const d = JSON.parse(JSON.stringify(dados.DEMANDAS)), alvo = d.find(x => x.titulo === 'Medir o carro do cliente');
  const t = await abrirEm('/engenharia/quadro?visao=lista&foco=atrasados', { simular: (u, r) => (/\/demandas_avulsas\?/.test(u) ? { body: /object\+json/.test(r.headers().accept || '') ? d.find(x => u.includes(x.id)) || null : u.includes('id=eq.') ? d.filter(x => u.includes(x.id)) : d } : dados.simular(u, r)), escritaSimulada: (u, m, c, cab) => { if (m === 'PATCH' && u.includes(alvo.id)) Object.assign(alvo, JSON.parse(c)); return ESCRITA(u, m, c, cab); } }), { p } = t;
  try { await clicar(p, ITEM, 'Medir o carro'); await clicar(p, ACAO, 'Concluir', 700); await clicar(p, DIALOGO + ':not(.secundario)', '', 2200); const x = await texto(p, DET.trim()); confere('saiu do filtro: o detalhe diz Concluída e não oferece Concluir de novo', (await textos(p, ITEM)).length === 1 && /Concluída em/.test(x) && (await textos(p, ACAO)).join('|') === 'Abrir', [x, await textos(p, ACAO)]); confere('a busca tem o nome de sempre', !!(await p.$('[aria-label="Buscar no quadro da Engenharia"]'))); semErro(t); } finally { await t.browser.close(); }
}
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));

async function lista() {
  const t = await abrirEm('/engenharia/quadro'), { p } = t;
  try {
    await foto(p, 'quadro'); confere('cinco abas, na ordem de sempre', (await textos(p, ABA)).map(x => x.replace(/ \d+$/, '')).join('|') === 'Quadro|Análise|Desenvolvimento|Estruturas|Horas/Tarefas', await textos(p, ABA));
    confere('quatro visões, abre no Quadro', (await textos(p, VISAO)).join('|') === 'Quadro|Agenda por pessoa|Lista|Tabela' && !!(await p.$('.acn-eq-quadro')), await textos(p, VISAO));
    confere('o quadro ocupa a altura da janela', await p.$eval('.acn-eq-quadro', e => Math.abs(e.getBoundingClientRect().bottom - innerHeight) < 4), await p.$eval('.acn-eq-quadro', e => e.getBoundingClientRect().bottom));
    confere('o cartão diz tipo, OP, responsável e prazo', /Barra sinalizadora de exemplo Projeto OP A901\.2612.*etapa 3\. Desenvolvimento · Prefeitura Exemplo.*Ana Projetista.*Prev\. da etapa/.test(await texto(p, `[data-item="projeto:${uuid(2)}"]`)), await texto(p, `[data-item="projeto:${uuid(2)}"]`));
    confere('a coluna explica o que é', await p.$eval('.acn-eq-col[data-coluna=pausada] .acn-eq-ajuda', e => /pausa/.test(e.title)));
    await clicar(p, VISAO, 'Lista'); confere('Lista no endereço', /visao=lista/.test(await hash(p)), await hash(p));
    confere('os abertos em grupos, os concluídos recolhidos', (await textos(p, ITEM)).length === 10 && /A fazer · 5/i.test(await texto(p, '.acn-vn-grupo')) && /Concluída · 1/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    await clicar(p, '.acn-vn-grupo', 'Concluída'); confere('o grupo abre', (await textos(p, ITEM)).length === 11);
    await clicar(p, ITEM, 'Pausada no almoço'); await foto(p, 'lista'); let d = await texto(p, DET.trim());
    confere('detalhe: situação, responsável, prazo e o motivo da pausa', /Pausada ou aguardando/.test(d) && /Ana Projetista/.test(d) && /Por que está parada: almoço/.test(d), d);
    confere('os passos do arrastar viram botões, o próximo primeiro', (await textos(p, ACAO)).join('|') === 'Retomar|Concluir|Abrir', await textos(p, ACAO));
    await clicar(p, ITEM, 'Medir o carro'); confere('demanda pendente: iniciar e concluir', (await textos(p, ACAO)).join('|') === 'Iniciar|Concluir|Abrir', await textos(p, ACAO));
    await clicar(p, ITEM, 'Demanda com etapas'); confere('demanda com etapas: só abrir', (await textos(p, ACAO)).join('|') === 'Abrir' && /Sem responsável/.test(await texto(p, DET.trim())), await textos(p, ACAO));
    await clicar(p, ITEM, 'Barra sinalizadora'); confere('projeto em andamento: pausar (gerente)', (await textos(p, ACAO)).join('|') === 'Pausar o projeto|Abrir', await textos(p, ACAO));
    await clicar(p, ITEM, 'Suporte pausado'); confere('projeto pausado: retomar (gerente)', (await textos(p, ACAO)).join('|') === 'Retomar o projeto|Abrir', await textos(p, ACAO));
    await clicar(p, ITEM, 'Kit de exemplo'); confere('concluído: só abrir, com o dia', (await textos(p, ACAO)).join('|') === 'Abrir' && /Concluída em/.test(await texto(p, DET.trim())));
    await clicar(p, '.acn-eq-num', 'Atrasados'); confere('o filtro vale na lista e o detalhe aberto fica', (await textos(p, ITEM)).length === 2 && /não está mais na lista/.test(await texto(p, DET.trim())), await textos(p, ITEM));
    await clicar(p, '.acn-eq-numeros .acn-b', 'Mostrar tudo'); confere('Mostrar tudo tira o foco', (await textos(p, ITEM)).length === 11);
    await clicar(p, ITEM, 'Demanda com etapas'); await clicar(p, ACAO, 'Abrir', 1200); confere('abre a demanda pelo endereço', /#\/demanda\//.test(await hash(p)), await hash(p));
    await p.goBack(); await espera(1000); await clicar(p, VISAO, 'Tabela'); await foto(p, 'tabela');
    confere('a tabela tem as colunas de sempre', (await textos(p, '.acn-eq-tabela th')).join('|').toLowerCase() === 'tipo|item|situação|responsável|prazo|alertas|ações' && (await p.$$('.acn-eq-tabela tbody tr')).length === 11, await textos(p, '.acn-eq-tabela th'));
    confere('a tabela não diz "Sem prazo" nos alertas', !/Sem prazo/.test(await texto(p, '.acn-eq-alertas')));
    await clicar(p, VISAO, 'Agenda'); await clicar(p, '.acn-eq-agenda button', 'Próxima semana'); await foto(p, 'agenda'); confere('agenda: sobrecarga', /Prazos atropelando.*Ana Projetista/.test(await texto(p, '.acn-eq-agenda .acn-faixa')) && (await p.$$('.acn-eq-ag-cel.choque')).length === 1);
    await clicar(p, '.acn-eq-agenda .acn-chips button', 'Mês'); await foto(p, 'agenda-mes'); confere('agenda: mês em grade', (await p.$$('.acn-eq-ag-mdia')).length >= 28 && (await p.$$('.acn-eq-visita')).length > 0); semErro(t);
  } finally { await t.browser.close(); }
}

async function passos() {   // os botões da Lista gravam exatamente o que o arrastar grava
  const t = await abrirEm('/engenharia/quadro?visao=lista'), { p } = t;
  try {
    await clicar(p, ITEM, 'Desenho do gabinete'); await clicar(p, ACAO, 'Concluir', 700); await clicar(p, DIALOGO + ':not(.secundario)', '', 1500);
    let g = gravou(t, 'PATCH', /demandas_avulsas/)[0]; confere('concluir a demanda, só se ainda está em andamento', g && g.corpo.status === 'Concluída' && g.corpo.data_fim && /status=eq\.Em Andamento/.test(g.url), g); confere('diz o que fez', /Feito: concluir/.test(await texto(p, '.acn-eq-faixas')));
    await clicar(p, ITEM, 'Revisar lista'); await clicar(p, ACAO, 'Pausar', 700); await p.type('.acn-dialogo-campo', 'reunião'); await clicar(p, DIALOGO + ':not(.secundario)', '', 1500);
    g = gravou(t, 'PATCH', /engenharia_horas_tarefas/)[0]; confere('pausar a tarefa com o motivo', g && g.corpo.status === 'pausada' && g.corpo.pausas[0].motivo === 'reunião' && /status=eq\.em_andamento/.test(g.url), g);
    const antes = t.gravacoes.length; await clicar(p, ITEM, 'Barra sinalizadora'); await clicar(p, ACAO, 'Pausar o projeto', 700); await clicar(p, DIALOGO + '.secundario', '', 700); confere('cancelar o motivo não grava', t.gravacoes.length === antes);
    await clicar(p, ITEM, 'Rack lateral'); confere('projeto por iniciar', (await textos(p, ACAO))[0] === 'Iniciar a etapa', await textos(p, ACAO)); await clicar(p, ACAO, 'Iniciar a etapa', 900); await foto(p, 'iniciar'); confere('abre a janela da etapa', /Iniciar a etapa 1\. Concepção/.test(await texto(p, '.acn-eq-modal'))); await clicar(p, '.acn-eq-modal .acn-modal-rodape button', 'Cancelar'); confere('cancelar fecha', !(await p.$('.acn-eq-modal'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function operador() {   // quem não é gerente: não pausa nem retoma projeto e só vê as próprias tarefas
  const t = await abrirEm('/engenharia/quadro?visao=lista', { usuario: { id: uuid(900), nome: 'Bruno Desenhista', email: 'bruno@exemplo.invalid', perfil: 'Engenharia', ativo: true, abas_permitidas: ['engenharia'], ver_valores: false } }), { p } = t;
  try { await clicar(p, ITEM, 'Suporte pausado'); confere('não gerente: sem retomar', (await textos(p, ACAO)).join('|') === 'Abrir', await textos(p, ACAO)); await clicar(p, ITEM, 'Barra sinalizadora'); confere('não gerente: sem pausar', (await textos(p, ACAO)).join('|') === 'Abrir'); confere('avisa que só vê as suas tarefas', /só as suas/.test(await texto(p, '.acn-eq-faixas')), await texto(p, '.acn-eq-faixas')); semErro(t); } finally { await t.browser.close(); }
}

async function analise() {
  const t = await abrirEm('/engenharia/analise'), { p } = t, OS = '[data-teste=os-veiculares] ';
  try {
    await foto(p, 'analise'); await p.$eval(OS.trim(), e => e.scrollIntoView()); await espera(300); await foto(p, 'analise-os');
    confere('agenda, demandas e OS, na ordem de sempre', await p.evaluate(() => { const s = [...document.querySelectorAll('.acn-eng > .acn-vn-conteudo > *')].map(e => e.innerText.slice(0, 200)); return s.findIndex(x => /Agenda/i.test(x)) === 0 && s.findIndex(x => /OS Veiculares/i.test(x)) > s.findIndex(x => /Demanda/i.test(x)); }), await p.evaluate(() => [...document.querySelectorAll('.acn-eng > .acn-vn-conteudo > *')].map(e => e.innerText.slice(0, 40))));
    await clicar(p, OS + '.acn-vn-item-abrir', 'OS-091'); let d = await texto(p, '[data-teste=detalhe-os-eng]'); confere('a OS ao lado, com o veículo e as observações', /Carro de Exemplo/.test(d) && /CHASSIEXEMPLO01/.test(d) && /Conferir o suporte antes/.test(d) && /Ana Projetista/.test(d), d);
    await clicar(p, OS + '.acn-vn-item-abrir', 'OS-092'); d = await texto(p, '[data-teste=detalhe-os-eng]'); confere('sem modelo e sem chassi à vista', /sem modelo/.test(d) && /sem chassi/.test(d) && /Nenhuma observação/.test(d), d);
    await clicar(p, OS + '.acn-vn-visao button', 'Tabela'); await foto(p, 'analise-tabela'); confere('tabela: as colunas de sempre, no endereço', (await textos(p, OS + 'th')).join('|').toLowerCase() === 'nº os|cliente|veículo|tipo|status|abertura|ação' && /ver=tabela/.test(await hash(p)), [await textos(p, OS + 'th'), await hash(p)]);
    await clicar(p, OS + 'tbody button', 'Obs.'); const J = '[role=dialog][aria-label="Acompanhamento da OS"] '; await foto(p, 'obs'); confere('a janela mostra o histórico', /Conferir o suporte/.test(await texto(p, J.trim())) && /exclusivo da Produção/.test(await texto(p, J.trim())));
    await clicar(p, J + 'button', 'Salvar observação'); confere('vazia não grava', !gravou(t, 'PATCH', /sac_ordens_servico/).length && !!(await p.$(J.trim())));
    await p.type('#eng-obs-os', 'medida conferida'); await clicar(p, J + 'button', 'Salvar observação', 1200); const g = gravou(t, 'PATCH', /sac_ordens_servico/)[0]; confere('grava a observação junto das antigas', g && g.corpo.logs_acompanhamento_eng.length === 2 && g.corpo.logs_acompanhamento_eng[1].texto === 'medida conferida' && g.corpo.logs_acompanhamento_eng[1].usuario && !(await p.$(J.trim())), g);
    await clicar(p, ABA, 'Horas/Tarefas', 1800); confere('vai às outras abas', /#\/engenharia\/horas/.test(await hash(p)) && /Nova Tarefa/.test(await texto(p, '.acn-eng')), await hash(p)); await clicar(p, ABA, 'Estruturas', 1500); await foto(p, 'estruturas'); await clicar(p, ABA, 'Desenvolvimento', 1800); await foto(p, 'desenvolvimento'); confere('Desenvolvimento segue abrindo', /Barra sinalizadora/.test(await texto(p, '.acn-eng')) && !/desenvolvimento/.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}

async function falha() {
  const erro = { status: 500, body: { message: 'leitura de prova recusada' } }, quando = r => u => (r.test(u) ? erro : dados.simular(u));
  const t = await abrirEm('/engenharia/quadro', { simular: quando(/engenharia_horas_tarefas\?/) }); try { confere('quadro: diz o que não leu e mostra o resto', /Não foi possível ler/.test(await texto(t.p, '.acn-eq-faixas')) && (await t.p.$$('.acn-eq-card')).length === 7, await texto(t.p, '.acn-eq-faixas')); } finally { await t.browser.close(); }
  const a = await abrirEm('/engenharia/analise', { simular: quando(/sac_ordens_servico\?/) }); try { confere('análise: diz que não leu as OS', /Não foi possível ler o acompanhamento/.test(await texto(a.p, '.acn-eng .acn-faixa')) && !(await a.p.$('[data-teste=os-veiculares]'))); } finally { await a.browser.close(); }
}

const MENU = '[role=menuitem]', NAO = DIALOGO + '.secundario', SIM = DIALOGO + ':not(.secundario)', H = { simular: dados.simularHoras }, J = n => `[role=dialog][aria-label="${n}"] `;
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label="Mais ações da tarefa"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const doMenu = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label="Mais ações da tarefa"]', '', 250); await clicar(p, MENU, r, 700); };
const PARTE = '.acn-ht-partes button', LINHA = n => `.acn-ht-tabela tr[data-tarefa="${dados.HORAS.find(x => x.titulo === n).id}"] `;
const pausaSozinha = t => gravou(t, 'PATCH', /engenharia_horas_tarefas/).filter(g => !g.corpo.pausas || !g.corpo.pausas.some(x => x.automatica));   // fora a pausa automática do fim do horário

async function horas() {
  const t = await abrirEm('/engenharia/horas', H), { p } = t;
  try {
    await foto(p, 'horas'); confere('quatro partes, com os pedidos que esperam', (await textos(p, PARTE)).join('|').replace(/ ?2/, ' 2') === 'Tarefas|Relatório por Período|Horas extras 2|Relatório gerencial', await textos(p, PARTE));
    confere('abre em Lista, por situação, concluídas recolhidas', (await textos(p, ITEM)).length === 3 && /Concluída · 1/i.test(await texto(p, '.acn-vn-grupo')) && /Controle de Horas\/Tarefas \(4\)/.test(await texto(p, '.acn-ht-titulo')), await textos(p, '.acn-vn-grupo'));
    confere('avisa os pedidos de hora extra', /2 pedidos de hora extra aguardam sua aprovação/.test(await texto(p, '.acn-ht-faixas')));
    confere('a atrasada em vermelho na lista', /Desenho pausado e atrasado Atrasada .*atrasada/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await clicar(p, ITEM, 'Desenho em andamento'); await foto(p, 'horas-detalhe'); const d = await texto(p, DET.trim());
    confere('detalhe: tempo, responsável, OP, observação e pausas', /Tempo \d+:\d\d/.test(d) && /Ana Projetista/.test(d) && /OP A901\.2612/.test(d) && /Medida do teto/.test(d) && /Pausas \(1\)/i.test(d) && /reunião/.test(d), d);
    confere('botões: concluir e pausar', (await textos(p, ACAO)).filter(x => !/Mais/.test(x)).sort().join('|') === 'Concluir|Pausar', await textos(p, ACAO));
    confere('menu com tudo o que havia', (await menuDe(p, DET)).join('|') === 'Abrir em janela (com link)|Ver observações|Editar descrição|Definir prazo|Trocar OP vinculada|Anexos (1)|Participantes', await menuDe(p, DET));
    await clicar(p, ACAO, 'Pausar'); await clicar(p, J('Pausar Tarefa') + 'button', 'Confirmar'); confere('pausar sem motivo não grava', !pausaSozinha(t).length && !!(await p.$(J('Pausar Tarefa').trim()))); await p.type('#acn-ht-motivo', 'almoço'); await foto(p, 'pausar'); await clicar(p, J('Pausar Tarefa') + 'button', 'Confirmar', 1000);
    let g = pausaSozinha(t).pop(); confere('pausa com o motivo', g && g.corpo.status === 'pausada' && g.corpo.pausas[1].motivo === 'almoço', g);
    await clicar(p, ACAO, 'Concluir', 600); await clicar(p, NAO, '', 400); const n = pausaSozinha(t).length; await clicar(p, ACAO, 'Concluir', 600); await clicar(p, SIM, '', 1000); g = pausaSozinha(t).pop(); confere('concluir pergunta e grava o tempo contado', pausaSozinha(t).length === n + 1 && g.corpo.status === 'concluida' && g.corpo.tempo_total_segundos >= 0, g);
    await doMenu(p, DET, 'Ver observações'); confere('observação abre com o texto e só salva se mudou', await p.$eval(J('Observações da tarefa') + 'textarea', e => e.value === 'Medida do teto: 1,20 m.') && await p.$eval(J('Observações da tarefa') + '[data-acn-salvar]', e => e.disabled)); await p.type(J('Observações da tarefa') + 'textarea', ' Conferido.'); await clicar(p, J('Observações da tarefa') + 'button', 'Salvar', 900); g = pausaSozinha(t).pop(); confere('grava só a observação', JSON.stringify(g.corpo) === JSON.stringify({ observacoes: 'Medida do teto: 1,20 m. Conferido.' }), g);
    await doMenu(p, DET, 'Editar descrição'); await p.type(J('Descrição da tarefa') + 'input', ' (rev. 2)'); await p.keyboard.press('Enter'); await espera(900); g = pausaSozinha(t).pop(); confere('edita a descrição, também com Enter', g.corpo.titulo === 'Desenho em andamento (rev. 2)' && !(await p.$(J('Descrição da tarefa').trim())), g);
    await doMenu(p, DET, 'Definir prazo'); await p.evaluate(() => { const i = document.querySelector('#acn-ht-prazo-edit'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '2027-01-20'); i.dispatchEvent(new Event('input', { bubbles: true })); }); await clicar(p, J('Prazo da tarefa') + 'button', 'Salvar prazo', 900); g = pausaSozinha(t).pop(); confere('grava o prazo', g.corpo.prazo === '2027-01-20', g);
    await doMenu(p, DET, 'Trocar OP'); await p.evaluate(() => { const i = document.querySelector('[aria-label="Buscar OP"]'); i.focus(); i.select(); }); await p.type('[aria-label="Buscar OP"]', 'A90'); await espera(700); await clicar(p, '.acn-ht-achadas button', 'A901.2612'); confere('diz a OP escolhida', /Vinculado a A901\.2612/.test(await texto(p, J('OP da tarefa').trim()))); await foto(p, 'op'); await clicar(p, J('OP da tarefa') + 'button', 'Tirar vínculo', 900); g = pausaSozinha(t).pop(); confere('tira o vínculo', g.corpo.opl_id === null && g.corpo.numero_opl === null, g);
    await doMenu(p, DET, 'Anexos'); await espera(600); await foto(p, 'anexos'); confere('anexos: o arquivo, quem enviou e o campo', /desenho-de-exemplo\.pdf/.test(await texto(p, J('Anexos da tarefa').trim())) && !!(await p.$(J('Anexos da tarefa') + 'input[type=file]')) && /Remover/.test(await texto(p, J('Anexos da tarefa') + 'button'))); await clicar(p, J('Anexos da tarefa') + '.acn-modal-rodape button', 'Fechar');
    await doMenu(p, DET, 'Participantes'); confere('participantes abre', !!(await p.$('.modal-overlay'))); await p.goto('about:blank'); await p.goto(BASE + '#/engenharia/horas', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM); await espera(1200);
    await clicar(p, ITEM, 'Desenho pausado'); confere('pausada: retomar primeiro, pausa automática à vista', (await textos(p, ACAO)).filter(x => !/Mais/.test(x)).join('|') === 'Retomar|Concluir' && /automática · fim do horário/.test(await texto(p, DET.trim())) && /Carla Participante/.test(await texto(p, DET.trim())), await textos(p, ACAO));
    await clicar(p, '.acn-vn-grupo', 'Concluída'); await clicar(p, ITEM, 'Tarefa concluída'); confere('concluída: sem editar nem prazo', (await menuDe(p, DET)).join('|') === 'Abrir em janela (com link)|Adicionar observação|Trocar OP vinculada|Anexar arquivo|Participantes', await menuDe(p, DET));
    await clicar(p, '.acn-ht-topo .acn-chips:not(.acn-vn-visao) button', 'Não Iniciada'); confere('o filtro de situação', (await textos(p, ITEM)).length === 1 && /não está mais na lista/.test(await texto(p, DET.trim())), await textos(p, ITEM)); await clicar(p, '.acn-ht-topo .acn-chips:not(.acn-vn-visao) button', 'Todas'); await p.select('[aria-label=Operador]', 'Bruno Desenhista'); await espera(300); confere('o operador', (await textos(p, ITEM)).length === 1); await p.select('[aria-label=Operador]', ''); await p.type('.acn-vn-busca input', 'a901'); await espera(300); confere('a busca acha pela OP, também a concluída', /\(2\)/.test(await texto(p, '.acn-ht-titulo')) && (await textos(p, ITEM)).length === 2, await textos(p, ITEM));
    await clicar(p, '.acn-vn-barra button', 'Nova Tarefa'); await foto(p, 'nova'); await clicar(p, J('Nova Tarefa') + 'button', 'Criar'); confere('sem título não cria', !gravou(t, 'POST', /engenharia_horas_tarefas/).length); await p.type(J('Nova Tarefa') + 'textarea', 'Tarefa nova'); await clicar(p, J('Nova Tarefa') + 'button', 'Criar', 1500); g = gravou(t, 'POST', /engenharia_horas_tarefas/)[0]; confere('cria a tarefa', g && [].concat(g.corpo)[0].titulo === 'Tarefa nova' && [].concat(g.corpo)[0].status === 'nao_iniciada', g); semErro(t);
  } finally { await t.browser.close(); }
}

async function tabela() {   // a Tabela oferece os mesmos botões e o mesmo menu do detalhe
  const t = await abrirEm('/engenharia/horas?ver=tabela', H), { p } = t;
  try {
    await foto(p, 'horas-tabela'); confere('as colunas de sempre', (await textos(p, '.acn-ht-tabela th')).join('|').toLowerCase() === 'tarefa|responsável|status|tempo|início|ações' && (await p.$$('.acn-ht-tabela tbody tr')).length === 4, await textos(p, '.acn-ht-tabela th'));
    const naTabela = {}; for (const x of dados.HORAS) naTabela[x.titulo] = [(await textos(p, LINHA(x.titulo) + '.acn-ht-acoes > .acn-b')).filter(y => !/Mais/.test(y)).join('|'), (await menuDe(p, LINHA(x.titulo))).filter(y => !/pausas/.test(y)).join('|')];
    await doMenu(p, LINHA('Desenho em andamento'), 'Ver pausas (1)'); confere('as pausas abrem embaixo da linha', /Motivo: reunião/.test(await texto(p, '.acn-ht-tabela .acn-ht-pausas')));
    await clicar(p, LINHA('Desenho em andamento') + '[aria-label="Ver observações"]', ''); confere('o ícone abre a observação', !!(await p.$(J('Observações da tarefa').trim()))); await clicar(p, J('Observações da tarefa') + '.acn-modal-rodape button', 'Fechar');
    await clicar(p, '.acn-ht-topo .acn-vn-visao button', 'Lista'); await clicar(p, '.acn-vn-grupo', 'Concluída');
    for (const x of dados.HORAS) { await clicar(p, ITEM, x.titulo); const l = [(await textos(p, DET + '.acn-vn-acoes > .acn-b')).join('|'), (await menuDe(p, DET)).join('|')]; confere('mesmos botões e menu: ' + x.titulo, JSON.stringify(l) === JSON.stringify(naTabela[x.titulo]), [l, naTabela[x.titulo]]); }
    await doMenu(p, DET, 'Abrir em janela'); await espera(700); await foto(p, 'janela'); confere('abre a janela pelo endereço', /#\/engenharia\/tarefa\//.test(await hash(p)) && /Tarefa concluída/.test(await texto(p, J('Tarefa da Engenharia').trim()))); semErro(t);
  } finally { await t.browser.close(); }
}

const BRUNO = { id: uuid(900), nome: 'Bruno Desenhista', email: 'bruno@exemplo.invalid', perfil: 'Engenharia', ativo: true, abas_permitidas: ['engenharia'], ver_valores: false };
async function minhas() {
  const t = await abrirEm('/engenharia/horas', { ...H, usuario: BRUNO }), { p } = t;
  try {
    confere('só as minhas, sem operador e sem gerencial', (await textos(p, ITEM)).length === 1 && /Minhas tarefas \(1\)/.test(await texto(p, '.acn-ht-titulo')) && !(await p.$('[aria-label=Operador]')) && (await textos(p, PARTE)).join('|') === 'Tarefas|Relatório por Período|Horas extras', await textos(p, PARTE));
    await clicar(p, PARTE, 'Horas extras', 1200); await foto(p, 'extras-minhas'); confere('horas extras: as minhas, com cancelar e solicitar', (await textos(p, '.acn-hx .acn-vn-item-abrir')).length === 1 && /Solicitar hora extra/.test(await texto(p, '.acn-hx-barra')) && !(await p.$('[data-teste=hx-aguardando]')));
    await clicar(p, '.acn-hx .acn-vn-item-abrir', 'Bruno'); confere('só cancelar', (await textos(p, '[data-teste=detalhe-hora-extra] .acn-b')).join('|') === 'Cancelar pedido', await textos(p, '[data-teste=detalhe-hora-extra] .acn-b')); await clicar(p, '[data-teste=detalhe-hora-extra] .acn-b', 'Cancelar', 1200); const g = gravou(t, 'PATCH', /horas_extras/)[0]; confere('cancela só o pendente', g && g.corpo.status === 'cancelada' && /status=eq\.pendente/.test(g.url), g);
    await clicar(p, PARTE, 'Relatório por Período', 1200); confere('relatório: as minhas horas, sem filtro de pessoa', /Suas horas — Bruno/.test(await texto(p, '.acn-ht-dono')) && !(await p.$('.acn-ht-filtros select'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function extras() {
  const t = await abrirEm('/engenharia/horas/extras', H), { p } = t, DHX = '[data-teste=detalhe-hora-extra] ';
  try {
    await foto(p, 'extras'); confere('quem aprova vê os dois pedidos em cima', (await textos(p, '[data-teste=hx-aguardando] .acn-b')).join('|') === 'Aprovar|Recusar|Aprovar|Recusar' && /Aguardando sua aprovação \(2\)/.test(await texto(p, '[data-teste=hx-aguardando]')), await texto(p, '[data-teste=hx-aguardando]'));
    confere('filtros com a contagem', (await textos(p, '.acn-hx-barra .acn-chips:not(.acn-vn-visao) button')).map(x => x.replace(/\s+/g, ' ')).join('|') === 'Todas 4|Aguardando 2|Aprovadas 1|Recusadas 1|Canceladas 0', await textos(p, '.acn-hx-barra .acn-chips:not(.acn-vn-visao) button'));
    await clicar(p, '.acn-hx .acn-vn-item-abrir', 'Ana Projetista'); confere('detalhe com os botões', (await textos(p, DHX + '.acn-b')).join('|') === 'Aprovar|Recusar' && /Terminar o desenho/.test(await texto(p, DHX.trim())), await texto(p, DHX.trim()));
    await clicar(p, DHX + '.acn-b', 'Recusar'); await clicar(p, J('Recusar hora extra') + '.acn-modal-rodape button', 'Recusar'); confere('recusar pede o motivo', !gravou(t, 'PATCH', /horas_extras/).length); await foto(p, 'recusar'); await p.type(J('Recusar hora extra') + 'textarea', 'sem necessidade'); await clicar(p, J('Recusar hora extra') + '.acn-modal-rodape button', 'Recusar', 1500); let g = gravou(t, 'PATCH', /horas_extras/)[0]; confere('grava a recusa só do pendente', g && g.corpo.status === 'recusada' && g.corpo.resposta === 'sem necessidade' && /status=eq\.pendente/.test(g.url), g);
    await clicar(p, '[data-teste=hx-aguardando] .acn-b', 'Aprovar'); await clicar(p, J('Aprovar hora extra') + '.acn-modal-rodape button', 'Aprovar', 1500); g = gravou(t, 'PATCH', /horas_extras/)[1]; confere('aprova com o horário', g && g.corpo.status === 'aprovada' && g.corpo.inicio && g.corpo.fim, g);
    await clicar(p, '.acn-hx-barra .acn-chips:not(.acn-vn-visao) button', 'Recusadas'); await clicar(p, '.acn-hx .acn-vn-item-abrir', 'Ana'); confere('respondida: a resposta e nenhum botão', /Fica para segunda/.test(await texto(p, DHX.trim())) && !(await textos(p, DHX + '.acn-b')).length); await clicar(p, '.acn-hx-barra .acn-chips:not(.acn-vn-visao) button', 'Todas');
    await clicar(p, '.acn-hx-barra .acn-vn-visao button', 'Tabela'); await foto(p, 'extras-tabela'); confere('tabela com as colunas de sempre', (await textos(p, '.acn-hx th')).join('|').toLowerCase() === 'pessoa|quando|motivo|situação|resposta|ações' && (await p.$$('.acn-hx tbody tr')).length === 4 && (await textos(p, '.acn-hx tbody .acn-b')).length === 4 && /registro direto/.test(await texto(p, '.acn-hx tbody')));
    await clicar(p, '.acn-hx-barra button', 'Registrar hora extra', 900); await foto(p, 'registrar'); await clicar(p, J('Registrar hora extra') + '.acn-modal-rodape button', 'Registrar'); confere('sem motivo não registra', !gravou(t, 'POST', /horas_extras/).length); await clicar(p, J('Registrar hora extra') + '.acn-modal-rodape button', 'Cancelar'); semErro(t);
  } finally { await t.browser.close(); }
  const erro = { status: 500, body: { message: 'leitura de prova recusada' } };
  const f = await abrirEm('/engenharia/horas', { simular: (u, r) => (/engenharia_horas_tarefas\?/.test(u) ? erro : dados.simularHoras(u, r)) }); try { confere('tarefas não lidas: diz, e não afirma que não há', /Não foi possível ler as tarefas.*não quer dizer que não haja tarefas/.test(await texto(f.p, '.acn-ht-faixas')) && !/cadastrada ainda/.test(await texto(f.p, '.acn-ht')), await texto(f.p, '.acn-ht-faixas')); } finally { await f.browser.close(); }
}

async function falhaAnexos() {
  const t = await abrirEm('/engenharia/horas', { simular: (u, r) => (/engenharia_tarefas_anexos\?/.test(u) ? { status: 500, body: { message: 'leitura de prova recusada' } } : dados.simularHoras(u, r)) }), { p } = t;
  try { await clicar(p, ITEM, 'Desenho em andamento'); await doMenu(p, DET, 'Anexar arquivo'); await espera(500); const x = await texto(p, J('Anexos da tarefa').trim()); confere('anexos não lidos: diz, e não afirma que não há', /Não foi possível ler os arquivos/.test(x) && !/Nenhum arquivo/.test(x), x); await clicar(p, J('Anexos da tarefa') + '.acn-modal-rodape button', 'Fechar'); await doMenu(p, DET, 'Editar descrição'); await p.focus(J('Descrição da tarefa') + 'input'); await p.keyboard.press('Escape'); await espera(400); confere('Esc cancela a descrição', !(await p.$(J('Descrição da tarefa').trim()))); } finally { await t.browser.close(); }
}

async function relatorios() {
  const t = await abrirEm('/engenharia/horas/gerencial', H), { p } = t;
  try {
    await espera(1200); await foto(p, 'gerencial'); const x = await texto(p, '.acn-ht-rola');
    confere('gerencial: os quatro números', ['Horas trabalhadas', 'Tarefas', 'Média por tarefa', 'Tempo em pausa'].every(r => x.includes(r)) && /no período/.test(x), x.slice(0, 400));
    confere('gerencial: os oito quadros', JSON.stringify((await textos(p, '.acn-ht-rola .acn-pcp-bloco h2')).map(y => y.replace(/ ·.*| \(.*/, ''))) === JSON.stringify(['Por pessoa', 'Horas por dia', 'Horas por OP', 'Horas por cliente', 'Motivos de pausa', 'Pedidos de hora extra', 'Atividades do período']), await textos(p, '.acn-ht-rola .acn-pcp-bloco h2'));
    confere('gerencial: o cliente da OP', /Prefeitura Exemplo/.test(x)); await p.select('.acn-ht-filtros select', 'Bruno Desenhista'); await espera(400); confere('gerencial: filtra a pessoa', /Atividades do período \(1\)/.test(await texto(p, '.acn-ht-rola')) && !/Desenho pausado/.test(await texto(p, '.acn-ht-rola')));
    confere('gerencial: imprimir ligado', await p.$eval('.acn-ht-direita', e => !e.disabled && /Imprimir/.test(e.innerText)));
    await clicar(p, PARTE, 'Relatório por Período', 1500); await foto(p, 'relatorio'); const y = await texto(p, '.acn-ht-rola'); confere('por período: totais, responsáveis e motivos', ['Tarefas no Período', 'Concluídas no Período', 'Em Andamento/Pausadas', 'Horas Trabalhadas', 'Horas Extras', 'Por Responsável', 'Motivos de Pausa Mais Frequentes'].every(r => y.toLowerCase().includes(r.toLowerCase())) && /Ana Projetista/.test(y), y.slice(0, 500)); semErro(t);
  } finally { await t.browser.close(); }
}

const D = { simular: dados.simularDev }, CARTAO = n => `.acn-dq-card[data-demanda="${uuid(n)}"] `, JD = J('Demanda de desenvolvimento');
async function dev() {
  const t = await abrirEm('/engenharia', D), { p } = t;
  try {
    await foto(p, 'dev'); confere('abre no quadro, uma coluna por etapa', (await textos(p, '.acn-dq-col h4')).join('|') === 'A definir|1. Concepção|2. Criação|3. Desenvolvimento|4. Prototipagem|5. Validação|6. Produção|7. Acabamento|8. Entrega|Pedidos do PCP|Concluídas|Canceladas', await textos(p, '.acn-dq-col h4'));
    confere('situações com a contagem', (await textos(p, '.acn-dsv .acn-filtros button')).join('|') === 'Todas 8|Em andamento 6|Concluídas 1|Canceladas 1', await textos(p, '.acn-dsv .acn-filtros button'));
    confere('os oito alertas, os zerados apagados', (await p.$$('.acn-dev-alerta')).length === 8 && /Atrasadas ?1/.test((await texto(p, '[data-alerta=atrasada]'))) && await p.$eval('[data-alerta=custo]', e => e.classList.contains('apagado') && /dentro da meta/.test(e.title)), await textos(p, '.acn-dev-alerta'));
    const c = await texto(p, CARTAO(7)); confere('cartão: OP, atraso, etapa, responsável, previsão e idade', /OP A902\.2612 — Suporte com etapa atrasada/.test(c) && /atrasada/i.test(c) && /1\/8/.test(c) && /Ana Projetista/.test(c) && /Prev\. /.test(c) && /mexida há 1 dia/.test(c) && /Produto novo/i.test(c), c);
    confere('cartão automático e do PCP', /Automática/.test(await texto(p, CARTAO(5))) && /Pedido do PCP/.test(await texto(p, CARTAO(8))) && /Pediu: Solicitante Exemplo/.test(await texto(p, CARTAO(1))), [await texto(p, CARTAO(5)), await texto(p, CARTAO(8))]);
    await clicar(p, '.acn-dev-alerta', 'Atrasadas'); confere('o alerta filtra', (await p.$$('.acn-dq-card')).length === 1); await clicar(p, '.acn-dev-alerta', 'Atrasadas'); await clicar(p, '.acn-dsv .acn-filtros button', 'Canceladas'); confere('só a coluna das canceladas', (await textos(p, '.acn-dq-col h4')).join('|') === 'Canceladas'); await clicar(p, '.acn-dsv .acn-filtros button', 'Todas');
    await clicar(p, CARTAO(2) + 'button', 'Abrir', 1200); await foto(p, 'dev-janela'); let j = await texto(p, JD.trim()); confere('a janela mostra a demanda inteira', /Barra sinalizadora/.test(j) && /2\/8 etapas · 25% concluído/.test(j) && /suporte novo/.test(j) && /croqui-de-exemplo/.test(j) && /Área Livre/i.test(j) && /Solicitar serviço de terceiro/.test(j) && /Histórico/i.test(j) && /projeto\//.test(await hash(p)), j.slice(0, 700));
    confere('menu do gerente', !!(await p.$(JD + '[aria-label="Ações do gerente"]'))); await clicar(p, JD + '[aria-label="Ações do gerente"]', '', 300); confere('com os passos de sempre', (await textos(p, MENU)).join('|') === 'Voltar para a etapa anterior|Alterar o tipo de desenvolvimento|Pausar a demanda|Cancelar a demanda', await textos(p, MENU)); await p.keyboard.press('Escape'); await clicar(p, JD + '.acn-modal-rodape button', 'Fechar', 700); confere('fecha', !(await p.$(JD.trim())) && !/projeto/.test(await hash(p)));
    await clicar(p, '.acn-dsv .acn-vn-visao button', 'Lista'); confere('a Lista agrupa por etapa', (await textos(p, ITEM)).length === 6 && /Concluídas · 1/i.test(await texto(p, '.acn-vn-grupo')) && /visao=lista/.test(await hash(p)), await textos(p, '.acn-vn-grupo'));
    await clicar(p, ITEM, 'OP A902'); await foto(p, 'dev-lista'); j = await texto(p, DET.trim()); confere('a demanda ao lado', /Suporte com etapa atrasada/.test(j) && /Etapa atrasada há 4 dias/.test(j) && /Abrir em janela/.test(j) && /Área Livre/i.test(j), j.slice(0, 500));
    confere('as oito etapas, com a de agora marcada', (await p.$$(DET + '.acn-vn-passos > li')).length === 8 && /Criação/.test(await texto(p, DET + '.acn-vn-passos > [aria-current=step]')));
    await clicar(p, ITEM, 'Defletor'); confere('sem tipo: pede o tipo', /Qual é o tipo deste desenvolvimento/.test(await texto(p, DET + '.acn-dev-tipo')), await texto(p, DET.trim())); await clicar(p, ITEM, 'OP A903'); await espera(600); await foto(p, 'dev-pcp'); j = await texto(p, DET.trim()); confere('pedido do PCP: os itens e as ações', /Aguardando a Engenharia/.test(j) && /Estrutura da barra no carro novo/.test(j) && /1 de 2 item/.test(j) && /Preciso para/.test(j) && (await textos(p, DET + 'td .acn-b')).join('|') === 'Iniciar|Cancelar|Reabrir', [j.slice(0, 600), await textos(p, DET + 'td .acn-b')]);
    await clicar(p, ITEM, 'Suporte pausado'); confere('pausada: a faixa', /Demanda pausada: nada avança/.test(await texto(p, DET.trim()))); await clicar(p, '.acn-vn-grupo', 'Canceladas'); await clicar(p, ITEM, 'Suporte cancelado'); confere('cancelada: o motivo, sem serviço de terceiro', /cliente desistiu/.test(await texto(p, DET.trim())) && !/Solicitar serviço/.test(await texto(p, DET.trim())));
    await clicar(p, ITEM, 'OP A902'); await p.type(DET + '.acn-dev-livre textarea', 'medir de novo'); await clicar(p, ITEM, 'Defletor', 500); confere('com algo por salvar, pergunta antes de trocar', /salv/i.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo')); await clicar(p, '.acn-dialogo button', 'Continuar'); confere('e continua onde estava', await p.$eval(DET + '.acn-dev-livre textarea', e => e.value === 'medir de novo'));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function devgrava() {
  const t = await abrirEm('/engenharia?visao=lista', D), { p } = t, U = () => gravou(t, 'PATCH', /engenharia_desenvolvimento\?/).pop();
  try {
    await clicar(p, ITEM, 'OP A902'); await p.type(DET + '.acn-dev-livre textarea', 'medir de novo'); await clicar(p, DET + 'button', 'Salvar área livre', 1200); confere('grava a área livre', U() && U().corpo.area_livre === 'medir de novo', U());
    await clicar(p, DET + '[aria-label="Ações do gerente"]', '', 300); await clicar(p, MENU, 'Pausar', 700); await p.type('.acn-dialogo-campo', 'falta desenho'); await clicar(p, SIM, '', 1300); confere('pausa com o motivo, só se ninguém mexeu', U().corpo.situacao === 'pausada' && /falta desenho/.test(JSON.stringify(U().corpo.historico)) && /atualizado_em=eq/.test(U().url), U());
    await clicar(p, DET + 'button', 'Abrir em janela', 900); confere('abre em janela pelo endereço', !!(await p.$(JD.trim())) && /projeto\//.test(await hash(p))); await clicar(p, JD + '.acn-modal-rodape button', 'Fechar', 700);
    await clicar(p, DET + 'button', 'Solicitar serviço de terceiro', 1800); confere('pede serviço de terceiro ligado ao projeto', /OP A902\.2612 — Suporte com etapa atrasada/.test(await texto(p, '.modal-overlay')), (await texto(p, '.modal-overlay')).slice(0, 300)); await p.goto('about:blank'); await p.goto(BASE + '#/engenharia', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-dq-card'); await espera(800);
    const N = J('Nova demanda de desenvolvimento'); await clicar(p, '.acn-dsv-topo button', 'Nova demanda', 700); await foto(p, 'dev-nova'); await clicar(p, N + 'button', 'Criar'); confere('sem título não cria', !gravou(t, 'POST', /engenharia_desenvolvimento/).length); await p.type(N + 'input[placeholder^="Ex: Suporte"]', 'Peça nova'); await clicar(p, N + 'button', 'Criar'); confere('sem tipo não cria', !gravou(t, 'POST', /engenharia_desenvolvimento/).length); await p.select(N + '[aria-label="Tipo de desenvolvimento"]', 'produto_novo'); await clicar(p, N + 'button', 'Criar', 1500);
    const g = gravou(t, 'POST', /engenharia_desenvolvimento/)[0], c = g && [].concat(g.corpo)[0]; confere('cria com as oito etapas, o tipo e o solicitante', c && c.titulo === 'Peça nova' && c.etapas.length === 8 && c.tipo_desenvolvimento === 'produto_novo' && c.solicitante_nome && c.origem === 'manual' && !(await p.$(N.trim())), g); semErro(t);
  } finally { await t.browser.close(); }
  const o = await abrirEm('/engenharia?visao=lista', { ...D, usuario: BRUNO }); try { await clicar(o.p, ITEM, 'OP A902'); confere('quem não é gerente não tem o menu', !(await o.p.$('[aria-label="Ações do gerente"]')) && /Área Livre/i.test(await texto(o.p, DET.trim()))); } finally { await o.browser.close(); }
  const f = await abrirEm('/engenharia', { simular: (u, r) => (/engenharia_desenvolvimento\?/.test(u) ? { status: 500, body: { message: 'leitura de prova recusada' } } : dados.simular(u, r)) }); try { confere('demandas não lidas: diz, e não afirma que não há', /Não foi possível ler as demandas/.test(await texto(f.p, '.acn-dsv')) && !/cadastrada ainda/.test(await texto(f.p, '.acn-dsv')), await texto(f.p, '.acn-dsv')); } finally { await f.browser.close(); }
}

async function devsalvo() {   // cada parte da demanda grava sozinha: o que gravou não pergunta mais, e o que está digitado em outra parte continua perguntando
  const t = await abrirEm('/engenharia?visao=lista', D), { p } = t, OBS = DET + 'textarea[aria-label="Nova observação"]', LIVRE = DET + '.acn-dev-livre textarea', pergunta = async () => (await p.$$('.acn-dialogo-rodape')).length > 0;
  const titulo = () => texto(p, DET.trim()).then(x => x.slice(0, 120)), N = J('Nova demanda de desenvolvimento'), dicas = () => p.$$eval(DET + '.acn-vn-passos li', l => l.map(e => e.title));
  try {
    await clicar(p, ITEM, 'OP A902'); await p.type(LIVRE, 'primeira nota'); await clicar(p, DET + 'button', 'Salvar área livre', 1500);
    await clicar(p, ITEM, 'Rack lateral', 900); confere('área livre salva: trocar de demanda não pergunta', !await pergunta() && /Rack lateral/.test(await titulo()), await titulo());
    await clicar(p, ITEM, 'OP A902'); await p.type(LIVRE, 'nota esquecida'); await clicar(p, ITEM, 'Rack lateral', 900); confere('área livre por salvar: pergunta', await pergunta());
    await clicar(p, DIALOGO, 'Continuar', 600); confere('continuar mantém o digitado', /nota esquecida/.test(await p.$eval(LIVRE, e => e.value)));
    await clicar(p, DET + 'button', 'Abrir em janela', 900); confere('abrir na janela com algo por salvar pergunta antes', await pergunta() && !(await p.$(JD.trim()))); await clicar(p, DIALOGO, 'Continuar', 600);
    confere('a demanda de prova tem etapa em andamento', !!(await p.$(OBS)));
    await p.type(OBS, 'observação de prova'); await clicar(p, DET + 'button', 'Salvar observação', 1800);
    await clicar(p, ITEM, 'Rack lateral', 900); confere('gravar a observação não cala o aviso da área livre digitada', await pergunta());
    await clicar(p, DIALOGO, 'Fechar sem salvar', 900); confere('sem salvar: troca de demanda', /Rack lateral/.test(await titulo()), await titulo());
    await clicar(p, ITEM, 'OP A902'); await p.type(OBS, 'segunda'); const n = t.gravacoes.length; await clicar(p, ITEM, 'Rack lateral', 900); confere('observação digitada: pergunta', await pergunta());
    await clicar(p, DIALOGO, 'Salvar', 3500); confere('Salvar da pergunta grava a observação e troca', t.gravacoes.length > n && /Rack lateral/.test(await titulo()), [t.gravacoes.length - n, await titulo()]);
    await clicar(p, '.acn-dsv-topo button', 'Nova demanda', 700); await p.type(N + 'textarea', 'texto por salvar'); await clicar(p, N + '.acn-fechar', '', 700); confere('o X da nova demanda pergunta antes de jogar fora', await pergunta() && !!(await p.$(N.trim())));
    await clicar(p, DIALOGO, 'Continuar', 500); await clicar(p, N + 'button', 'Cancelar', 600);
    await clicar(p, ITEM, 'OP A902'); const d = await dicas(); confere('os passos dizem a situação na dica', d.some(x => /: Concluída$/.test(x)) && d.some(x => /: Pendente$/.test(x)), d); semErro(t);
  } finally { await t.browser.close(); }
}

const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, 'celular-deitado': { largura: 780, altura: 390, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/engenharia/quadro', o), { p } = t, estreito = o.largura < 960;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  const ir = async r => { await p.evaluate(x => { location.hash = '#/engenharia' + x; }, r); await espera(1500); };
  try {
    await mede('quadro', '.acn-eng'); confere(`${nome}: o quadro tem altura para trabalhar`, await p.$eval('.acn-eq-quadro', e => e.getBoundingClientRect().height) > 330, await p.$eval('.acn-eq-quadro', e => e.getBoundingClientRect().height));
    await ir('/quadro?visao=agenda'); await clicar(p, '.acn-eq-agenda button', 'Próxima semana'); await mede('agenda', '.acn-eng'); await clicar(p, '.acn-eq-agenda .acn-chips button', 'Mês'); await mede('agenda-mes', '.acn-eng');
    await ir('/quadro?visao=lista'); await mede('lista', '.acn-eng'); await clicar(p, ITEM, 'Desenho atrasado'); await mede('detalhe', '.acn-eng'); if (estreito) await clicar(p, '.acn-vn-voltar', ''); await clicar(p, ITEM, 'Rack lateral'); await clicar(p, ACAO, 'Iniciar a etapa', 800); await mede('iniciar', '.acn-eq-modal'); await clicar(p, '.acn-eq-modal .acn-modal-rodape button', 'Cancelar'); if (estreito) await clicar(p, '.acn-vn-voltar', '');
    await ir('/quadro?visao=tabela'); await mede('tabela', '.acn-eng');
    await ir('/analise'); await p.$eval('[data-teste=os-veiculares]', e => e.scrollIntoView()); await espera(300); await mede('os', '[data-teste=os-veiculares]'); await clicar(p, '[data-teste=os-veiculares] .acn-vn-item-abrir', 'OS-091'); await mede('os-detalhe', '[data-teste=os-veiculares]'); await clicar(p, '[data-teste=detalhe-os-eng] button', 'Escrever'); await mede('obs', '[role=dialog][aria-label="Acompanhamento da OS"]'); await clicar(p, '[role=dialog][aria-label="Acompanhamento da OS"] .acn-modal-rodape button', 'Fechar');
    if (estreito) await clicar(p, '[data-teste=os-veiculares] .acn-vn-voltar', ''); await clicar(p, '[data-teste=os-veiculares] .acn-vn-visao button', 'Tabela'); await mede('os-tabela', '[data-teste=os-veiculares]'); semErro(t);
  } finally { await t.browser.close(); }
}]));

const lh = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['lh-' + nome, async () => {
  const t = await abrirEm('/engenharia/horas', { ...o, ...H }), { p } = t, estreito = o.largura < 960;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try {
    await mede('horas', '.acn-eng'); await clicar(p, ITEM, 'Desenho em andamento'); await mede('horas-detalhe', '.acn-eng');
    for (const [item, nomeJ, foco] of [['Ver observações', 'Observações da tarefa'], ['Definir prazo', 'Prazo da tarefa'], ['Trocar OP', 'OP da tarefa'], ['Anexos', 'Anexos da tarefa']]) { await doMenu(p, DET, item); await mede('j-' + nomeJ.split(' ')[0].toLowerCase(), J(nomeJ).trim()); await clicar(p, J(nomeJ) + '.acn-fechar', ''); }
    await clicar(p, ACAO, 'Pausar'); await mede('j-pausar', J('Pausar Tarefa').trim()); await clicar(p, J('Pausar Tarefa') + '.acn-fechar', ''); if (estreito) await clicar(p, '.acn-vn-voltar', '');
    await clicar(p, '.acn-vn-barra button', 'Nova Tarefa'); await mede('j-nova', J('Nova Tarefa').trim()); await clicar(p, J('Nova Tarefa') + '.acn-fechar', ''); await clicar(p, '.acn-ht-topo .acn-vn-visao button', 'Tabela'); await mede('horas-tabela', '.acn-eng');
    await clicar(p, PARTE, 'Horas extras', 1000); await mede('extras', '.acn-eng'); await clicar(p, '[data-teste=hx-aguardando] .acn-b', 'Aprovar'); await mede('j-aprovar', J('Aprovar hora extra').trim()); await clicar(p, J('Aprovar hora extra') + '.acn-fechar', ''); await clicar(p, '.acn-hx .acn-vn-item-abrir', 'Ana'); await mede('extras-detalhe', '.acn-hx-ld'); if (estreito) await clicar(p, '.acn-hx .acn-vn-voltar', ''); await clicar(p, '.acn-hx-barra .acn-vn-visao button', 'Tabela'); await mede('extras-tabela', '.acn-hx'); await clicar(p, '.acn-hx-barra button', 'Registrar', 800); await mede('j-registrar', J('Registrar hora extra').trim()); await clicar(p, J('Registrar hora extra') + '.acn-fechar', '');
    await clicar(p, PARTE, 'Relatório gerencial', 1500); await mede('gerencial', '.acn-eng'); await clicar(p, PARTE, 'Relatório por Período', 1300); await mede('relatorio', '.acn-eng'); semErro(t);
  } finally { await t.browser.close(); }
}]));

const ld = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['ld-' + nome, async () => {
  const t = await abrirEm('/engenharia', { ...o, ...D }), { p } = t, estreito = o.largura < 960;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 10)); };
  try {
    await mede('dev', '.acn-eng'); confere(`${nome}: o quadro tem altura para trabalhar`, await p.$eval('.acn-dq-quadro', e => e.getBoundingClientRect().height) > 300, await p.$eval('.acn-dq-quadro', e => e.getBoundingClientRect().height));
    await clicar(p, CARTAO(2) + 'button', 'Abrir', 1200); await mede('dev-janela', JD.trim()); await clicar(p, JD + '.acn-modal-rodape button', 'Fechar', 700); await clicar(p, '.acn-dsv-topo button', 'Nova demanda', 700); await mede('dev-nova', J('Nova demanda de desenvolvimento').trim()); await clicar(p, J('Nova demanda de desenvolvimento') + '.acn-fechar', '');
    await clicar(p, '.acn-dsv .acn-vn-visao button', 'Lista'); await mede('dev-lista', '.acn-eng'); for (const x of ['OP A902', 'Defletor', 'OP A903', 'Rack lateral']) { await clicar(p, ITEM, x, 700); await mede('dev-' + x.replace(/\W/g, ''), '.acn-dsv'); if (estreito) await clicar(p, '.acn-vn-voltar', ''); } semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { dev, devgrava, devsalvo, ...ld, horas, tabela, minhas, extras, falhaAnexos, relatorios, ...lh, lista, passos, filtrado, operador, analise, falha, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
