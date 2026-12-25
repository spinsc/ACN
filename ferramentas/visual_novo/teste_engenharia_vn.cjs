// Testa a Engenharia no visual novo (etapa 9): a moldura, o Quadro (Quadro, Agenda, Lista, Tabela) e a Análise. Dados INVENTADOS e toda gravação bloqueada.
// O arrastar, os filtros e a janela de iniciar a etapa estão em ../teste_enderecos/teste_engenharia_quadro.cjs.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_engenharia_vn.cjs      SO=lista|passos|operador|analise|falha|layout   FOTOS=<pasta fora do repositório>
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
const PRONTO = '.acn-eq .acn-vn-kc, .acn-eq .acn-vn-item, .acn-eq tbody tr td, .acn-eq .acn-faixa, .acn-eq-agenda, [data-teste=os-veiculares], .acn-eng .acn-faixa';
const ESCRITA = (u, m, corpo, cab) => { const id = (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x', x = { ...([...dados.PROJETOS, ...dados.TAREFAS, ...dados.DEMANDAS, ...dados.OSS].find(l => l.id === id) || { id }), ...(m === 'PATCH' ? JSON.parse(corpo || '{}') : {}) }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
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

(async () => {
  const partes = { lista, passos, filtrado, operador, analise, falha, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
