// Testa o Comercial / CRM no visual novo (etapa 15, fatia 1): o quadro, as OPs em aberto (Lista, Tabela e Excluídas), o Relatório, os Faturamentos e as Últimas visualizadas, com leitura e gravação recusadas e o layout.
// Banco de mentira (comercial_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_comercial_vn.cjs     SO=quadro|celular|ops|paridade|outras|falha|vendedor|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./comercial_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 600) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'crm-' + n + '.png') }) : null);
async function abrirEm(o = {}) {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, permissoes_crm: ['totais_vendas', 'painel_faturamentos', 'relatorio_vendedores'], ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + (o.rota || 'crm'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector(o.espera || '.acn-crm-card', { timeout: 60000 }); await espera(1300);
  await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"]').forEach(x => x.click()));
  if (o.escuro) await p.evaluate(() => document.body.classList.add('dark')); await espera(500);
  return { ...t, p, b };
}
const CARD = '.acn-crm-card', COL = '.acn-crm-col', ITEM = '.acn-vn-item-abrir', DET = '[data-teste=crm-detalhe-op] ', LOTE = '[data-teste=crm-detalhe-lote] ', VISAO = '.acn-crm-vn .acn-vn-visao button', FILA = '[data-teste=fila-opls] button', J = '.acn-vn-janela, .modal-box';
const hash = p => p.evaluate(() => location.hash), semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const menuDe = async (p, alvo) => { await p.evaluate(a => { const e = typeof a === 'string' ? document.querySelector(a) : null; e.scrollIntoView({ block: 'center' }); }, alvo); await espera(120); await p.evaluate(a => document.querySelector(a).click(), alvo); await espera(250); const m = await textos(p, '[role=menuitem]'); await p.keyboard.press('Escape'); await espera(120); return m; };
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(500));
const cardDe = (p, t) => p.evaluate(x => { const c = [...document.querySelectorAll('.acn-crm-card')].find(e => e.innerText.includes(x)); return c && { tom: c.dataset.tom, txt: c.innerText.replace(/\s+/g, ' '), col: c.closest('.acn-crm-col').dataset.coluna }; }, t);
// arrasta o primeiro card de uma coluna para outra coluna, ou para cima do enésimo card da mesma
const arrastar = async (p, de, para, sobre = null) => {
  await p.evaluate(d => { document.querySelector(`.acn-crm-col[data-coluna="${d}"] .acn-crm-card`).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })); }, de); await espera(120);
  await p.evaluate((q, s) => { const col = document.querySelector(`.acn-crm-col[data-coluna="${q}"]`), alvo = s === null ? col : col.querySelectorAll('.acn-crm-card')[s]; for (const t of ['dragenter', 'dragover', 'drop']) alvo.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); }, para, sobre); await espera(900);
};
const daTab = (b, tab) => b.gravacoes.filter(g => g.tab === tab);

async function quadro() {
  const t = await abrirEm({ antes: b => b.naoVistas.push(D.doEst('e2')[0].id) }), { p, b } = t;
  try {
    await foto(p, 'quadro');
    confere('as oito colunas, com a contagem', (await textos(p, COL + ' > header em')).join('|') === '4|4|14|4|5|3|3|2', await textos(p, COL + ' > header em'));
    confere('o alto diz quantos cards e o pipeline', /^39 cards · Pipeline: R\$/.test(await texto(p, '.acn-crm-conta')), await texto(p, '.acn-crm-conta'));
    confere('a soma dos preços e as sub-etapas na coluna', /R\$ [\d,.]+ mil/.test(await texto(p, COL + '[data-coluna="Enviado"] .acn-crm-col-apoio')) && /Téc\. 5 · Doc\. 4 · Orç\. 5/.test(await texto(p, COL + '[data-coluna="Enviado"] .acn-crm-col-apoio')));
    confere('no Empenhado, quantas de cada empresa', /ACN \d+ · DTC \d+/.test(await texto(p, COL + '[data-coluna="Empenhado"] header')));
    const c = await cardDe(p, 'PE 108/2026-SRP'); confere('o card traz tudo', ['OP A1812.2612', 'R$ 12.480.350,90', '1/3', 'Análise 1/2', '72.0%', 'ACN · Pós-vendas'].every(x => c.txt.includes(x)), c);
    confere('contato atrasado em vermelho, contato de hoje em âmbar, perdido neutro', (await cardDe(p, 'PE 104/2026-SRP')).tom === 'ruim' && (await p.$$eval(CARD, l => l.filter(x => /Contato hoje/.test(x.innerText) && !/OP a cancelar|Prazo em risco|Sem OP|atraso/.test(x.innerText)).every(x => x.dataset.tom === 'atencao' || /Faturado|Empenhado|Perdido|Desist/.test(x.closest('.acn-crm-col').dataset.coluna)))) && (await p.$$eval(COL + '[data-coluna="Perdido"] .acn-crm-card', l => l.every(x => x.dataset.tom === 'neutro'))));
    confere('só o alterado diz que mudou', (await p.$$eval(CARD, l => l.filter(x => /Alterado desde que você viu/.test(x.innerText)).length)) === 1);
    confere('venda ganha sem OP', (await textos(p, CARD + ' .acn-selo')).filter(x => x === 'Sem OP').length === 3, (await textos(p, CARD + ' .acn-selo')).filter(x => x === 'Sem OP').length);
    // sub-etapa e carros previstos gravam na hora, sem abrir o card
    b.gravacoes.length = 0; const sub = '.acn-crm-col[data-coluna="Estimativa"] .acn-crm-sub'; const antes = await p.$eval(sub, e => e.value); await por(p, sub, antes === 'suspenso' ? 'aguardando' : 'suspenso'); await espera(1200);
    confere('a sub-etapa grava', daTab(b, 'crm_oportunidades').length === 1 && daTab(b, 'crm_oportunidades')[0].corpo.sub_status, b.gravacoes); confere('e não abre o card', !(await p.$('.acn-crm-ab-fundo')));
    b.gravacoes.length = 0; const prev = '.acn-crm-col[data-coluna="Aguardando Empenho"] .acn-crm-prev-in'; await p.focus(prev); await p.$eval(prev, e => e.select()); await p.keyboard.type('7'); await p.keyboard.press('Enter'); await espera(900);
    confere('os carros previstos gravam uma vez', daTab(b, 'crm_oportunidades').length === 1 && daTab(b, 'crm_oportunidades')[0].corpo.carros_previstos === 7, b.gravacoes);
    // arrastar: outra ordem na mesma coluna, e outra etapa pela porta de sempre
    b.gravacoes.length = 0; await arrastar(p, 'Lead', 'Lead', 2); confere('soltar em cima de outro muda a ordem', b.gravacoes.some(g => /crm_reordenar_cards/.test(g.tab)) && !daTab(b, 'crm_oportunidades').length, b.gravacoes.map(g => g.tab));
    b.gravacoes.length = 0; await arrastar(p, 'Lead', 'Enviado'); confere('para Enviado abre a janela da proposta', /Enviar Proposta/.test(await texto(p, J)) && !daTab(b, 'crm_oportunidades').length, await texto(p, J)); await clicar(p, J + ' button, .modal-box button', 'Cancelar');
    b.gravacoes.length = 0; await arrastar(p, 'Lead', 'Estimativa'); confere('para Estimativa move', daTab(b, 'crm_oportunidades').some(g => g.corpo.estagio_id === 'e1' && /estagio_id=eq\.e2/.test(g.url)), b.gravacoes.map(g => [g.tab, g.corpo]));
    b.falha.gravar = 'crm_oportunidades'; await arrastar(p, 'Estimativa', 'Lead'); confere('gravação recusada: avisa e o card fica', /Não foi possível mover o card/.test((await lerAlertas(p)).join(' ') + await texto(p, '.acn-avisos'))); b.falha.gravar = '';
    // filtros
    await clicar(p, '.acn-crm-filtros button', 'Retorno atrasado'); const so = await p.$$eval(CARD, l => l.map(x => x.innerText)); confere('acompanhar: só os atrasados', so.length > 0 && so.every(x => /Contato atrasado/.test(x)) && /foco=atrasados/.test(await hash(p)), [so.length, await hash(p)]);
    await clicar(p, '.acn-crm-filtros button', 'Limpar filtros'); confere('limpar filtros volta tudo', (await p.$$(CARD)).length === 39 && !/foco=/.test(await hash(p)), await hash(p));
    await por(p, '.acn-crm-busca input', 'a1812'); await espera(500); confere('a busca acha pela OP', (await p.$$(CARD)).length === 1); await por(p, '.acn-crm-busca input', ''); await espera(400);
    await clicar(p, '.acn-crm-resumo button', 'Recolher'); confere('os números se recolhem', (await textos(p, '.acn-crm-resumo button')).join() === 'Mostrar os números do funil' && !(await p.$('.acn-pipe'))); await clicar(p, '.acn-crm-resumo button', 'Mostrar');
    // abrir
    await clicar(p, COL + '[data-coluna="Lead"] .acn-vn-kc-codigo', '', 900); confere('o nome abre o card, com endereço', !!(await p.$('.acn-crm-ab-fundo')) && /#\/crm\/card\//.test(await hash(p)), await hash(p)); await clicar(p, '.acn-crm-ab-acoes button[aria-label="Fechar"]', '', 600);
    confere('perdido não abre', !(await p.$(COL + '[data-coluna="Perdido"] button.acn-vn-kc-codigo'))); await clicar(p, COL + '[data-coluna="Lead"] .acn-kadd', '+ Adicionar', 600); confere('Adicionar abre a venda nova', /Nova Venda Direta/.test(await texto(p, J))); await clicar(p, '.modal-box button, ' + J + ' button', 'Cancelar');
    await clicar(p, CARD + ' .acn-selo.clicavel', 'Frio', 600); confere('a temperatura se muda pelo selo', /Temperatura do Lead/.test(await texto(p, J))); await clicar(p, '.modal-box button, ' + J + ' button', 'Cancelar');
    semErro(t);
  } finally { await t.browser.close(); }
}
async function celular() {
  const t = await abrirEm({ largura: 390, altura: 844, toque: true }), { p, b } = t;
  try {
    confere('uma etapa por vez', (await p.$$(COL)).length === 1); confere('os filtros atrás do botão', !(await textos(p, '.acn-crm-filtros select')).length); await clicar(p, '.acn-crm-filtros-bt', 'Filtros'); confere('o botão mostra os filtros', (await textos(p, '.acn-crm-filtros select')).length === 3);
    await clicar(p, '.acn-set-bt', 'Lead'); confere('troca de etapa', await p.$eval(COL, e => e.dataset.coluna) === 'Lead');
    b.gravacoes.length = 0; await p.select('select.acn-crm-mover', 'e1'); await espera(1200); confere('Mover para… move sem arrastar', daTab(b, 'crm_oportunidades').some(g => g.corpo.estagio_id === 'e1'), b.gravacoes.map(g => g.tab)); semErro(t);
  } finally { await t.browser.close(); }
}
async function ops() {
  const t = await abrirEm({ rota: 'crm/opls', espera: ITEM, antes: b => { b.excluidas.push(D.EXCLUIDA); b.naoVistas.push(b.T.oples[2].id); } }), { p, b } = t;
  try {
    await foto(p, 'ops'); confere('abre na Lista, com Tabela e Excluídas', (await textos(p, VISAO)).join('|').replace(/ ?\d+$/, '') === 'Lista|Tabela|Excluídas', await textos(p, VISAO));
    confere('os grupos na ordem da urgência', /DEVOLVIDAS · 2.*LIBERAR AO FISCAL · 2.*SEGUEM O CAMINHO/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    confere('o lote é uma linha só', (await textos(p, ITEM)).filter(x => /A1850\.2612/.test(x)).length === 1 && /lote de 3/.test((await textos(p, ITEM)).find(x => /A1850/.test(x))));
    confere('a alterada diz isso', (await textos(p, ITEM)).filter(x => /Alterada desde/.test(x)).length === 1);
    await abrirItem(p, 'A1813.2612'); const d = await texto(p, DET); await foto(p, 'ops-detalhe');
    confere('a devolvida: motivo, próximo passo e perguntas', /Devolvida ao Comercial/.test(d) && /Faltou o CNPJ/.test(d) && (await textos(p, DET + '.acn-vn-acoes button')).slice(0, 2).join('|') === 'Reenviar ao PCP|Responder perguntas', await textos(p, DET + '.acn-vn-acoes button'));
    confere('escolher ao lado não muda o endereço', await hash(p) === '#/crm/opls', await hash(p));
    await abrirItem(p, 'A1850.2612'); confere('o lote traz as unidades', (await textos(p, LOTE + '[data-teste=crm-unidades] tbody tr')).length === 3 && /menor prazo/.test(await texto(p, LOTE + '[data-teste=resumo-do-lote]')));
    await clicar(p, LOTE + '[data-teste=crm-unidades] button', 'A1850.2612/02'); confere('a unidade abre ao lado e aparece sob o lote', /A1850\.2612\/02/.test(await texto(p, DET + 'h1')) && (await textos(p, ITEM)).filter(x => /A1850/.test(x)).length === 2); await clicar(p, DET + 'button', 'Ver o lote'); confere('e volta ao lote', !!(await p.$(LOTE)));
    await abrirItem(p, 'A1814.2612'); await clicar(p, DET + 'button', 'Liberar Fiscal', 1500); confere('Liberar Fiscal abre a conferência, sem gravar', !!(await p.$('[data-teste="liberar-fiscal"]')) && !daTab(b, 'oples').length); await p.keyboard.press('Escape'); await clicar(p, '[data-teste="liberar-fiscal"] button', 'Cancelar').catch(() => {});
    await p.goto(BASE + '#/crm/opls', { waitUntil: 'domcontentloaded' }); await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM, { timeout: 40000 }); await espera(900);
    await abrirItem(p, 'A1816.2612'); await clicar(p, DET + 'button', 'Confirmar entrega', 600); await por(p, '.acn-crm-entrega input, .acn-vn-janela input', 'Recebedor Inventado'); await espera(200); await clicar(p, J + ' button, .modal-box button', 'CONFIRMAR').catch(() => clicar(p, '.acn-vn-janela button', 'Confirmar')); await espera(1500);
    confere('a entrega grava', daTab(b, 'oples').some(g => g.corpo.status_geral === 'Faturado' && g.corpo.cliente_recebeu_nome === 'Recebedor Inventado'), b.gravacoes.map(g => g.tab));
    confere('saiu da lista: o detalhe diz isso e fica sem botões que gravam', /saiu das OPs em aberto/.test(await texto(p, DET)) && !(await textos(p, DET + 'button')).includes('Confirmar entrega'), await textos(p, DET + 'button'));
    await clicar(p, FILA, 'Liberar ao Fiscal'); confere('o chip filtra e tira os grupos', (await textos(p, ITEM)).length === 2 && !(await p.$('.acn-vn-grupo')) && /fila=liberar/.test(await hash(p)), await textos(p, ITEM)); await clicar(p, FILA, 'Liberar ao Fiscal');
    await clicar(p, FILA, 'Sem OP'); confere('Sem OP lista os cards', (await textos(p, '[data-teste=fila-sem-op] tbody tr')).length === 3 && (await textos(p, '[data-teste=fila-sem-op] tbody tr:first-child button')).join('|') === 'Lançar OP|Abrir o card'); await clicar(p, FILA, 'Tudo');
    await p.select('select[aria-label="Status da OP"]', 'Em Espera PCP'); await espera(400); confere('o status filtra', (await textos(p, ITEM)).length > 0 && (await textos(p, ITEM)).every(x => /Em Espera PCP/.test(x)), await textos(p, ITEM)); await clicar(p, '.acn-crm-filtros button', 'Limpar filtros');
    await clicar(p, VISAO, 'Excluídas'); confere('as excluídas', /A1777\.2611/.test(await texto(p, '[data-teste=ops-excluidas]')) && /ver=excluidas/.test(await hash(p))); await clicar(p, VISAO, 'Tabela');
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-crm-opls table', { timeout: 40000 }); await espera(700);
    confere('a visão fica lembrada, com as doze colunas', (await textos(p, '.acn-crm-opls > .acn-crm-rolax thead th')).join('|').toUpperCase() === '|OP|CLIENTE|TIPO/VEÍCULO|EMPRESA|STATUS|ONDE ESTÁ / DESDE|ENTRADA|PRAZO|RESPONSÁVEL|CRM|AÇÕES', await textos(p, '.acn-crm-opls thead th')); confere('as excluídas embaixo da Tabela', !!(await p.$('.acn-crm-opls [data-teste=ops-excluidas]')));
    await p.evaluate(() => [...document.querySelectorAll('.acn-crm-opl-check')].slice(0, 2).forEach(x => x.click())); await espera(400); confere('marcar traz as ações em lote', (await textos(p, '.acn-crm-lote-barra button')).join('|') === 'Liberar Fiscal em Lote|Confirmar Entrega em Lote|Editar selecionadas|Limpar seleção', await textos(p, '.acn-crm-lote-barra button')); await foto(p, 'ops-tabela');
    semErro(t);
  } finally { await t.browser.close(); }
}
/** OP por OP: os mesmos botões e o mesmo menu na Lista e na Tabela. */
async function paridade() {
  const t = await abrirEm({ rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table' }), { p } = t, daTabela = {}, daLista = {};
  try {
    await p.evaluate(() => [...document.querySelectorAll('.acn-crm-opls button')].filter(b => /^Ver \d+$/.test(b.innerText.trim())).forEach(b => b.click())); await espera(500);
    const linhas = await p.$$eval('.acn-crm-opls > .acn-crm-rolax tbody tr', l => l.map((x, i) => { x.dataset.n = i; return { n: i, op: (x.innerText.match(/[AD]\d+\.\d+(\/\d+)?/) || [''])[0], lote: x.classList.contains('acn-crm-opl-lote') }; }));
    for (const l of linhas) { const s = `tr[data-n="${l.n}"] `; daTabela[(l.lote ? 'lote ' : '') + l.op] = [(await textos(p, s + 'td:last-child .acn-crm-opl-acoes button')).filter(x => !/^(Ver \d+|Ocultar|Mais ações)/.test(x)), await menuDe(p, s + 'td:last-child button[aria-label^="Mais ações dest"]')]; }
    await clicar(p, VISAO, 'Lista', 700); const itens = await textos(p, ITEM);
    const guardar = async (chave, raiz) => { daLista[chave] = [(await textos(p, raiz + '.acn-vn-acoes button, ' + raiz + '.acn-crm-det-extras button')).filter(x => !/^(Abrir a OP inteira|Mais ações)/.test(x)), await menuDe(p, raiz + 'button[aria-label^="Mais ações dest"]')]; };
    for (const i of itens) { const op = i.match(/[AD]\d+\.\d+/)[0]; await abrirItem(p, op); if (/lote de/.test(i)) { await guardar('lote ' + op, LOTE); for (const u of ['/01', '/02', '/03']) { await clicar(p, LOTE + '[data-teste=crm-unidades] button', op + u); await guardar(op + u, DET); await clicar(p, DET + 'button', 'Ver o lote'); } } else await guardar(op, DET); }
    confere('as mesmas OPs nas duas visões', Object.keys(daTabela).sort().join() === Object.keys(daLista).sort().join() && Object.keys(daLista).length === 16, [Object.keys(daTabela), Object.keys(daLista)]);
    for (const k of Object.keys(daTabela)) confere('mesmos botões e menu: ' + k, JSON.stringify(daTabela[k]) === JSON.stringify(daLista[k]), [daTabela[k], daLista[k]]);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function outras() {
  const t = await abrirEm({ rota: 'crm/relatorio', espera: '.acn-crm-rel-linha' }), { p } = t;
  try {
    const r = await texto(p, '.acn-crm-rel'); confere('o relatório tem os números, os indicadores, as perdas e as etapas', ['Em negociação', 'Propostas que viraram venda', 'Tempo em cada etapa', 'Espera pela liberação ao Fiscal', 'Por que perdemos', 'Aguardando Empenho'].every(x => r.includes(x))); confere('todas as oportunidades por etapa', (await p.$$('.acn-crm-rel-linha')).length === 39);
    await clicar(p, '.acn-crm-periodo button', 'Tudo'); confere('o período vai ao endereço', /periodo=0/.test(await hash(p))); await p.focus('.acn-crm-rel-linha'); await p.keyboard.press('Enter'); await espera(900); confere('a linha abre o card pelo teclado', !!(await p.$('.acn-crm-ab-fundo'))); await clicar(p, '.acn-crm-ab-acoes button[aria-label="Fechar"]', '', 600);
    await clicar(p, '.acn-vn-abas [role=tab]', 'Últimas visualizadas', 900); confere('as últimas visualizadas', (await p.$$('.acn-crm-rec-linha')).length === 4, (await p.$$('.acn-crm-rec-linha')).length); await clicar(p, '.acn-crm-rec-linha', '', 900); confere('e abrem o card', !!(await p.$('.acn-crm-ab-fundo'))); await clicar(p, '.acn-crm-ab-acoes button[aria-label="Fechar"]', '', 600);
    await clicar(p, '.acn-vn-abas [role=tab]', 'Faturamentos', 700); confere('os faturamentos: dez colunas, totais e rodapé', (await p.$$('.acn-crm-fat-tabela thead th')).length === 10 && /Total vendido.*Faturado.*A faturar/.test(await texto(p, '.acn-crm-fat-kpis')) && /8 registros/.test(await texto(p, '.acn-crm-fat-rodape')), await texto(p, '.acn-crm-fat-rodape')); await clicar(p, '[aria-label="Situação do faturamento"] button', 'Faturados'); confere('o filtro de situação', /4 registros/.test(await texto(p, '.acn-crm-fat-rodape')));
    await clicar(p, 'button[aria-label="Editar venda"]', '', 600); confere('editar venda abre a janela', /Editar Venda/.test(await texto(p, J))); await clicar(p, '.modal-box button, ' + J + ' button', 'Cancelar'); await clicar(p, '.acn-vn-abas [role=tab]', 'Agenda', 900); confere('a agenda', /Agenda/i.test(await texto(p, '.acn-crm-agenda'))); await clicar(p, '.acn-vn-abas [role=tab]', 'Contatos', 1500); confere('os contatos continuam', /Júlia Exemplo/.test(await texto(p, '.acn-crm-vn'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm({ espera: '.acn-faixa', antes: b => { b.falha.crm_oportunidades = true; } }), { p, b } = t;
  try {
    confere('quadro não lido: avisa e não diz que não há', /Não foi possível ler o quadro do CRM/.test(await texto(p, '.acn-crm-vn')) && !/Nenhum card/.test(await texto(p, '.acn-crm-vn')), await texto(p, '.acn-crm-vn')); b.falha.crm_oportunidades = false; await clicar(p, '.acn-faixa button', 'Tentar de novo', 1800); confere('tentar de novo lê', (await p.$$(CARD)).length === 39);
    b.falha.oples = true; await clicar(p, '.acn-vn-abas [role=tab]', 'OPs em aberto', 1500); const x = await texto(p, '.acn-crm-vn'); confere('OPs não lidas: avisa e não diz que não há', /Não foi possível ler as OPs em aberto/.test(x) && !/Nenhuma OP em aberto/.test(x), x); b.falha.oples = false; await p.evaluate(() => [...document.querySelectorAll('.acn-faixa')].find(f => /OPs em aberto/.test(f.innerText)).querySelector('button').click()); await espera(1800); confere('e relê', (await textos(p, ITEM)).length > 5); semErro(t);
  } finally { await t.browser.close(); }
}
async function vendedor() {
  const t = await abrirEm({ usuario: D.VENDEDOR }), { p } = t;
  try {
    confere('sem a permissão, sem pipeline, sem Faturamentos e sem passar cards', !/Pipeline/.test(await texto(p, '.acn-crm-conta')) && !(await textos(p, '.acn-vn-abas [role=tab]')).includes('Faturamentos') && !(await textos(p, '.acn-crm-topo button')).includes('Passar cards e OPs'), await textos(p, '.acn-vn-abas [role=tab]'));
    confere('os números do funil em quantidade, sem reais', !/R\$/.test(await texto(p, '.acn-crm-resumo')), await texto(p, '.acn-crm-resumo')); const m = await menuDe(p, CARD + ' button[aria-label="Ações do cartão"]'); confere('o menu do card sem Excluir', m.includes('Copiar card') && !m.includes('Excluir'), m);
    await clicar(p, '.acn-vn-abas [role=tab]', 'OPs em aberto', 1800); confere('abre nas vendas dela', (await p.$$eval('[aria-label="De quem"] button', l => l.find(x => x.getAttribute('aria-pressed') === 'true')?.innerText)) === 'Minhas vendas'); semErro(t);
  } finally { await t.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).map(([n, o]) => [`layout-${n}`, async () => {
  const t = await abrirEm({ ...o, antes: b => { b.excluidas.push(D.EXCLUIDA); b.naoVistas.push(b.T.oples[2].id, D.doEst('e2')[0].id); } }), { p } = t;
  const mede = async parte => { await foto(p, `${n}-${parte}`); const r = await medir(p, '.acn-crm-vn'), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`layout ${n} ${parte}`, !r.length, r); };
  const aba = async (x, ms = 1200) => { await clicar(p, '.acn-vn-abas [role=tab]', x, ms); if (o.escuro) await p.evaluate(() => document.body.classList.add('dark')); await espera(300); };
  try {
    await mede('quadro'); await aba('OPs em aberto', 1800); await mede('ops'); await abrirItem(p, 'A1813.2612'); await mede('ops-detalhe'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', ''); await abrirItem(p, 'A1850.2612'); await mede('ops-lote'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '');
    await clicar(p, VISAO, 'Tabela', 900); await mede('ops-tabela'); await clicar(p, VISAO, 'Excluídas', 600); await mede('excluidas'); await clicar(p, VISAO, 'Lista', 500); await aba('Relatório', 1500); await mede('relatorio'); await aba('Últimas visualizadas'); await mede('recentes'); await aba('Faturamentos'); await mede('faturamentos'); semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partes = { quadro, celular, ops, paridade, outras, falha, vendedor, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
