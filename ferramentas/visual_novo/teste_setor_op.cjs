// Testa os QUADROS DA OP DENTRO DAS TELAS DE SETOR no visual novo (etapa 2, última fatia): demandas do setor, histórico de movimentações, pendências por OP e o resumo do lote.
// Dados INVENTADOS e toda gravação bloqueada. O relógio da página é posto numa quarta-feira às 10h (dentro do horário) ou às 20h (fora).
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_setor_op.cjs      SO=demandas|fora|historico|lote|falhas|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid } = require('./op_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 600) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };

const DEZ = '2026-12-23T13:00:00Z', VINTE = '2026-12-23T23:00:00Z';
const dem = (n, x) => ({ id: uuid(n), setor_destino: 'Almoxarifado', status: 'Pendente', numero_opl: 'A9001.2612', data_abertura: '2026-12-21T12:00:00Z', logs_demanda: [], segundos_pausados: 0, pausado: false, aberto_por: 'Marina Exemplo', ...x });
const DEMANDAS = [
  dem(900, { descricao: 'Separar o cabo de teste' }),
  dem(901, { descricao: '[AJUSTE] Trocar o suporte da sirene por um mais comprido, conferir a furação e devolver o antigo', status: 'Em Andamento', data_inicio: '2026-12-23T12:00:00Z', responsavel_nome: 'Otávio Exemplo', observacoes_execucao: 'Peça na bancada 2.\nVer https://exemplo.invalid/peca', logs_demanda: [{ texto: 'Iniciado. Responsavel: Otávio Exemplo', usuario: 'Otávio Exemplo', hora: '2026-12-23T12:00:00Z' }] }),
  dem(902, { descricao: 'Fazer dois chicotes', status: 'Em Andamento', numero_opl: null, data_inicio: '2026-12-22T12:00:00Z', pausado: true, data_pausa: '2026-12-22T14:00:00Z', responsavel_nome: 'Lia Exemplo' }),
  dem(903, { descricao: 'Chicote com estoque', status: 'Em Andamento', data_inicio: '2026-12-23T12:30:00Z', responsavel_nome: 'Lia Exemplo', item_id: uuid(950), quantidade: 44, unidade: 'un' }),
];
const LOGS = Array.from({ length: 6 }, (_, i) => ({ id: uuid(960 + i), opl_id: uuid(1), numero_opl: 'A9001.2612', setor: 'PCP', evento: i ? 'BOM liberada para o kiting.' : 'Kit devolvido porque faltou o chicote da sirene, com um texto bem comprido para ver como a linha quebra.', status_anterior: 'Em Espera PCP', status_novo: 'Aguardando Almox', usuario_nome: i % 2 ? 'Lia Exemplo' : 'Otávio Exemplo', data_hora: `2026-12-2${i % 3}T12:00:00Z` }));
const vistos = [];
const simular = ({ falha } = {}) => { const base = banco({ falha }); return (url, r) => {
  if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
  if (r.method() === 'GET' && /\/demandas_setoriais\?/.test(url)) {
    const id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1], um = /pgrst\.object/.test(String(r.headers().accept || ''));
    if (id) { const l = DEMANDAS.filter(d => d.id === id); return { body: um ? l[0] || null : l }; }
    if (/setor_destino=eq\.Almoxarifado/.test(url)) return { body: DEMANDAS };
    if (/numero_opl=eq\./.test(url)) return { body: /A9001/.test(url) ? DEMANDAS.slice(0, 2) : [] };
    return { body: [] };
  }
  if (r.method() === 'GET' && /\/logs_movimentacao_opl\?/.test(url) && /limit=/.test(url) && !/opl_id=/.test(url)) { vistos.push(url); return { body: LOGS }; }
  return base(url, r);
}; };
async function abrirEm(rota, { agora = DEZ, falha, ...o } = {}) {
  const t = await entrar({ largura: 1440, altura: 900, simular: simular({ falha }), escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: uuid(900) }] }), ...o }), p = t.page;
  await p.evaluateOnNewDocument(a => { const D = Date, d = D.now() - new D(a).getTime(); window.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() - d); } static now() { return D.now() - d; } }; }, agora);
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-dse, .acn-mov, .acn-jop', { timeout: 40000 }); await espera(2000);
  return { ...t, p };
}
const visivel = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, visivel);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q); if (e) e.click(); return !!e; }, s, t, visivel);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'setor-' + n + '.png') }) : null);
const dialogo = p => texto(p, '.acn-dialogo, [role=alertdialog]');
const linha = n => `.acn-dse tr[data-demanda="${uuid(n)}"] `;
const gravou = (t, tabela) => t.gravacoes.filter(g => new RegExp(`/${tabela}(\\?|$)`).test(g.url));
const daDemanda = t => gravou(t, 'demandas_setoriais').map(g => JSON.parse(g.corpo));

async function demandas() {
  const t = await abrirEm('/almoxarifado/demandas'), { p } = t;
  try {
    await foto(p, 'demandas'); const q = await texto(p, '.acn-dse');
    confere('demandas: título com a contagem, sem aviso de horário', /Demandas \/ Ajustes para Almoxarifado \(4\)/.test(q) && !/Fora do horário/.test(q), q.slice(0, 200));
    const b = async n => (await textos(p, linha(n) + 'button')).join('|');
    confere('pendente: iniciar', await b(900) === 'Iniciar|Ver|Acompanhar|Observação', await b(900));
    confere('em andamento: concluir e pausar, com o tempo correndo', await b(901) === 'Concluir|Pausar|Ver|Acompanhar|Observação' && /01:00:\d\d/.test(await texto(p, linha(901))), await texto(p, linha(901)));
    confere('pausada: retomar, sem concluir; sem OP não há acompanhar', await b(902) === 'Retomar|Ver|Observação' && /Pausado/.test(await texto(p, linha(902))), await b(902));
    confere('ajuste marcado, sem a etiqueta crua', /Ajuste Trocar o suporte/.test(await texto(p, linha(901))) && !/\[AJUSTE\]/.test(q));
    const t1 = await texto(p, linha(901) + '.acn-dse-tempo'); await espera(2100); confere('o relógio anda', t1 !== await texto(p, linha(901) + '.acn-dse-tempo'), t1);
    // iniciar
    await clicar(p, linha(900) + 'button', 'Iniciar'); const I = '[role=dialog][aria-label="Iniciar a demanda"] '; await foto(p, 'iniciar');
    confere('iniciar: diz a demanda e pede o responsável', /Separar o cabo de teste.*Responsável \*.*Iniciar.*Cancelar/.test(await texto(p, I)), await texto(p, I));
    await p.select(I + 'select', 'Rui Exemplo').catch(() => {}); await espera(300); await clicar(p, I + '.acn-modal-rodape button', 'Iniciar', 1500);
    const g = daDemanda(t)[0] || {}; confere('iniciar: grava situação, início e histórico', g.status === 'Em Andamento' && !!g.data_inicio && /Iniciado\. Responsavel: \S/.test(JSON.stringify(g.logs_demanda)) && g.pausado === false, g);
    // pausar, retomar
    t.gravacoes.length = 0; await clicar(p, linha(901) + 'button', 'Pausar', 1200); let x = daDemanda(t)[0] || {}; confere('pausar: grava a pausa e guarda o histórico de antes', x.pausado === true && x.logs_demanda.length === 2, x);
    t.gravacoes.length = 0; await clicar(p, linha(902) + 'button', 'Retomar', 1200); x = daDemanda(t)[0] || {}; confere('retomar: soma o tempo parado', x.pausado === false && x.segundos_pausados > 80000 && x.data_pausa === null, x);
    // concluir
    t.gravacoes.length = 0; await clicar(p, linha(901) + 'button', 'Concluir', 700); confere('concluir: pergunta antes', /Concluir a demanda da OP A9001\.2612/.test(await dialogo(p)), await dialogo(p));
    await p.evaluate(() => { const l = [...document.querySelectorAll('.acn-dialogo button')]; (l.find(k => k.classList.contains('primario')) || l[l.length - 1]).click(); }); await espera(1300); x = daDemanda(t)[0] || {}; confere('concluir: grava com o tempo útil', x.status === 'Concluido' && x.tempo_execucao_horas > .9, x);
    await clicar(p, linha(903) + 'button', 'Concluir', 700); confere('concluir item de estoque: pergunta quanto saiu', /Quanto foi produzido de verdade.*Pedido: 44 un/.test(await dialogo(p)), await dialogo(p)); await p.keyboard.press('Escape'); await espera(500); if (await dialogo(p)) await clicar(p, '.acn-dialogo button', 'Cancelar', 500);
    // observação
    t.gravacoes.length = 0; await clicar(p, linha(901) + 'button', 'Observação'); const O = '[role=dialog][aria-label="Observação da demanda"] ';
    await p.type(O + 'textarea', 'Furação conferida'); await p.mouse.click(4, 450); await espera(600); confere('observação: clicar fora oferece salvar', /Salvar e fechar/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await clicar(p, O + '.acn-modal-rodape button', 'Salvar', 1300); x = daDemanda(t)[0] || {}; confere('observação: grava e fecha', x.observacoes_execucao === 'Furação conferida' && x.logs_demanda.length === 2 && !(await textos(p, O)).length, x);
    // ver e acompanhar
    await clicar(p, linha(901) + 'button', 'Ver'); await foto(p, 'ver'); const v = await texto(p, '[role=dialog][aria-label="Detalhes da Demanda"]');
    confere('ver: tudo da demanda', [/Ajuste/, /Trocar o suporte/, /Status Em Andamento/, /OP A9001\.2612/, /Setor Almoxarifado/, /Responsável Otávio Exemplo/, /Tempo útil 01:0/, /Aberta em 21\/12\/2026/, /Iniciada em 23\/12\/2026/, /Concluída em —/, /Aberto por Marina Exemplo/, /Peça na bancada 2/, /Histórico de Ações.*Iniciado\. Responsavel/i].every(k => k.test(v)), v);
    confere('ver: link da observação', await p.evaluate(() => !!document.querySelector('[aria-label="Detalhes da Demanda"] a[href="https://exemplo.invalid/peca"]')));
    await p.mouse.click(4, 450); await espera(500); confere('ver: clicar fora fecha', !(await textos(p, '[aria-label="Detalhes da Demanda"]')).length);
    await clicar(p, linha(901) + 'button', 'Acompanhar', 1200); confere('acompanhar abre o andamento da OP', /Acompanhamentos.*OP A9001\.2612 — Almoxarifado/.test(await texto(p, '[role=dialog][aria-label="Acompanhamentos"]')));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function fora() {
  const t = await abrirEm('/almoxarifado/demandas', { agora: VINTE }), { p } = t;
  try {
    await foto(p, 'fora'); const q = await texto(p, '.acn-dse'); confere('fora do horário: avisa e para os relógios', /Fora do horário comercial — timers pausados/.test(q) && /Pausado/.test(await texto(p, linha(901))), q.slice(0, 200));
    const b = (await textos(p, linha(901) + 'button')).join('|'); confere('fora do horário: não pausa nem conclui', b === 'Ver|Acompanhar|Observação' && /Aguardando o horário/.test(await texto(p, linha(901))), b);
    confere('fora do horário: a pendente ainda inicia', /^Iniciar/.test((await textos(p, linha(900) + 'button')).join('|')));
  } finally { await t.browser.close(); }
}

const abaHist = async p => { if (!(await textos(p, '.acn-mov-corpo')).length) await clicar(p, '.acn-mov-cab', '', 1200); };
async function historico() {
  const t = await abrirEm('/almoxarifado/historico'), { p } = t;
  try {
    await foto(p, 'historico'); let s = await texto(p, '.acn-mov');
    confere('histórico: já aberto, com filtros, contagem e colunas', /Operador.*Data início.*Data fim.*Buscar.*6 registro\(s\).*DATA\/HORA.*OP.*SETOR.*EVENTO.*OPERADOR.*STATUS ANTERIOR/i.test(s) && !/Limpar/.test(s), s.slice(0, 400));
    confere('histórico: a linha inteira', /Otávio Exemplo Em Espera PCP → Aguardando Almox/.test(s));
    vistos.length = 0; await p.select('.acn-mov-filtros select', 'Lia Exemplo'); await p.evaluate(() => { const c = document.querySelectorAll('.acn-mov-filtros input')[0]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, '2026-12-20'); c.dispatchEvent(new Event('input', { bubbles: true })); }); await espera(300);
    confere('histórico: filtrar sozinho não lê', !vistos.length); await clicar(p, '.acn-mov-filtros button', 'Buscar', 1200); confere('histórico: Buscar lê com os filtros', vistos.some(u => /usuario_nome=ilike\.%Lia.Exemplo%/.test(u) && /data_hora=gte\.2026-12-20T00:00:00/.test(u)), vistos);
    vistos.length = 0; await clicar(p, '.acn-mov-filtros button', 'Limpar', 1200); confere('histórico: Limpar lê tudo e some', vistos.some(u => /limit=200/.test(u)) && !vistos.some(u => /ilike/.test(u)) && !(await textos(p, '.acn-mov-filtros button')).includes('Limpar'), vistos);
    await clicar(p, '.acn-mov .acn-chips button', 'Em Processo'); await foto(p, 'processo'); s = await texto(p, '.acn-mov'); confere('em processo: OP, cliente, último registro', /A9001\.2612 Prefeitura de Vale Azul Adaptação.*Kit devolvido.*Pendências/.test(s), s.slice(0, 500));
    await p.evaluate(() => [...document.querySelectorAll('.acn-mov tr')].find(x => /A9001\.2612/.test(x.innerText)).querySelector('button').click()); await espera(1200); await foto(p, 'pendencias'); const P = '[role=dialog][aria-label="Pendências da OP"] ';
    confere('pendências: quantas, onde, o quê', /Pendências — OP A9001\.2612 2 pendência\(s\) em aberto em Almoxarifado.*Separar o cabo de teste Pendente — 21\/12\/2026.*Ajuste Trocar o suporte.*Em Andamento Otávio Exemplo/.test(await texto(p, P)), await texto(p, P));
    await clicar(p, P + '.acn-modal-rodape button', 'Fechar'); await p.evaluate(() => [...document.querySelectorAll('.acn-mov tr')].find(x => /A9002\.2612/.test(x.innerText)).querySelector('button').click()); await espera(1000); confere('pendências: nenhuma', /Nenhuma pendência aberta para esta OP/.test(await texto(p, P)));
    await p.mouse.click(4, 450); await espera(500); await clicar(p, '.acn-mov-cab', ''); confere('o título fecha e abre o quadro', !(await textos(p, '.acn-mov-corpo')).length && await p.evaluate(() => document.querySelector('.acn-mov-cab').getAttribute('aria-expanded') === 'false'));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

const LOTE = '[role=dialog][aria-label="Resumo do lote"] ';
const abrirResumo = async p => { await p.waitForSelector('.acn-jop', { timeout: 30000 }); await espera(1000); await clicar(p, '.acn-jop > .acn-modal-cab button', 'Mais ações da OP', 400); await clicar(p, '.acn-menu [role=menuitem]', 'Resumo do lote', 1500); };
async function lote() {
  let t = await abrirEm('/op/A9005.2612%2F01'), { p } = t;
  try {
    await abrirResumo(p); await foto(p, 'lote'); const s = await texto(p, LOTE);
    confere('lote: cabeçalho, situações e colunas', /Resumo do lote — OP A9005\.2612 Prefeitura de Vale Azul · 2 unidade\(s\) · progresso médio 35% · valor total R\$ 0,00/.test(s) && /Em Espera PCP: 2/.test(s) && /UNIDADE STATUS PROGRESSO VEÍCULO TÉCNICO SERVIÇOS PRAZO VALOR/i.test(s), s.slice(0, 400));
    confere('lote: a unidade de onde se veio em destaque; sem responsável dito', await p.evaluate(x => document.querySelectorAll(x + 'tr[data-atual]').length === 1, LOTE) && /sem responsável/.test(s));
    await p.evaluate(() => { window.__papel = ''; window.open = () => ({ document: { write: h => { window.__papel += h; }, close() {} }, print() {} }); }); await clicar(p, LOTE + 'button', 'Imprimir', 600);
    confere('lote: o papel sai com as unidades e o valor', await p.evaluate(() => /Resumo do lote — OP A9005\.2612/.test(window.__papel) && /A9005\.2612\/02/.test(window.__papel) && /<th>Valor<\/th>/.test(window.__papel)));
    await clicar(p, LOTE + '.acn-modal-rodape button', 'Fechar'); confere('lote: fecha só o resumo', !(await textos(p, LOTE)).length && (await textos(p, '.acn-jop')).length === 1);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
  t = await abrirEm('/op/A9005.2612%2F01', { usuario: { ...USUARIO_ADMIN, perfil: 'Gerente PCP', abas_permitidas: null, ver_valores: false } }); p = t.p;
  try { await abrirResumo(p); const s = await texto(p, LOTE); confere('lote sem "Ver valores": nem coluna nem total', !/R\$|VALOR/i.test(s), s); } finally { await t.browser.close(); }
}

async function falhas() {
  const t = await abrirEm('/almoxarifado/historico', { falha: /\/(logs_movimentacao_opl\?.*limit|demandas_setoriais)/ }), { p } = t;
  try {
    const s = await texto(p, '.acn-mov'); await foto(p, 'falhas'); confere('histórico não lido: diz, e nunca "nenhum"', /Não foi possível ler a lista de operadores/.test(s) && /Não foi possível ler os registros de movimentação/.test(s) && !/Nenhum registro/.test(s), s);
    await clicar(p, '.acn-mov .acn-chips button', 'Em Processo'); await p.evaluate(() => [...document.querySelectorAll('.acn-mov tr button')][0].click()); await espera(1000);
    confere('pendências não lidas: diz e deixa tentar de novo', /Não foi possível ler as pendências desta OP.*Tentar de novo/.test(await texto(p, '[aria-label="Pendências da OP"]')) && !/Nenhuma pendência/.test(await texto(p, '[aria-label="Pendências da OP"]')));
    await p.evaluate(() => { location.hash = '#/almoxarifado/demandas'; }); await espera(1800); confere('demandas não lidas: o quadro continua, com o aviso', /Não foi possível atualizar as demandas de Almoxarifado/.test(await texto(p, '.acn-dse')), await texto(p, '.acn-dse'));
  } finally { await t.browser.close(); }
}

const TAMANHOS = [['computador', 1440, 900, false], ['notebook', 1180, 720, false], ['tablet-deitado', 1180, 820, true], ['tablet', 820, 1180, true], ['celular', 390, 844, true], ['celular-pequeno', 360, 640, true]];
const layout = Object.fromEntries(TAMANHOS.map(([nome, largura, altura, toque]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/almoxarifado/demandas', { largura, altura, toque }), { p } = t;
  const mede = async (o, sel) => { for (const tema of ['claro', 'escuro']) { await p.evaluate(e => document.body.classList.toggle('dark', e), tema === 'escuro'); await espera(700); const r = await medir(p, sel); confere(`medida ${o} ${nome} ${tema}`, !r.length, r); await foto(p, `${nome}-${tema}-${o}`); } };
  try {
    await p.evaluate(() => document.querySelector('.acn-dse').scrollIntoView()); await mede('demandas', '.acn-dse');
    await clicar(p, linha(901) + 'button', 'Ver'); await mede('ver', '[aria-label="Detalhes da Demanda"]'); await clicar(p, '[aria-label="Detalhes da Demanda"] .acn-fechar', '');
    await clicar(p, linha(900) + 'button', 'Iniciar'); await mede('iniciar', '[aria-label="Iniciar a demanda"]'); await clicar(p, '[aria-label="Iniciar a demanda"] .acn-fechar', '');
    await p.evaluate(() => { location.hash = '#/almoxarifado/historico'; }); await espera(1500); await abaHist(p); await mede('historico', '.acn-mov');
    await clicar(p, '.acn-mov .acn-chips button', 'Em Processo'); await mede('processo', '.acn-mov'); await p.evaluate(() => [...document.querySelectorAll('.acn-mov tr')].find(x => /A9001\.2612/.test(x.innerText)).querySelector('button').click()); await espera(900); await mede('pendencias', '[aria-label="Pendências da OP"]'); await clicar(p, '[aria-label="Pendências da OP"] .acn-fechar', '');
    await p.evaluate(() => { location.hash = '#/op/A9005.2612%2F01'; }); await espera(1500); await abrirResumo(p); await mede('lote', LOTE);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { demandas, fora, historico, lote, falhas, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
