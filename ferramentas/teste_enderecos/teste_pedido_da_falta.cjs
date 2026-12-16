// O pedido de compra da falta de material de uma OP (Onda 2 do Almoxarifado, item 2.3, 15/12/2026), na tela e na gravação, com tudo INVENTADO e toda gravação bloqueada:
//   A. a linha da fila mostra "Aguardando PC-… · prev. dd/mm" (e "em compra", e vários pedidos, e ATRASADO em vermelho); a OP sem pedido não mostra nada
//   B. a leitura é UMA só para a tela toda e olha só pedido de falta de OP ainda a caminho; leitura recusada vira faixa vermelha ("não foi possível conferir"), nunca "a OP não espera nada"
//   C. o pedido automático da falta de uma OP sai com OP, prazo da OP e prioridade "OP parada" (a gravação REAL de `garantirRequisicaoReposicao`, chamada pelo próprio código da tela)
//   D. a reposição da prateleira (sem OP) sai como sempre: sem OP, sem prazo, sem prioridade
//   E. as travas enxergam o pedido da OP: com pedido aberto da mesma OP nada novo é gravado; a conta do "já pedido" soma os pedidos das OPs
//   F. o Compras mostra "Falta para a OP" (vermelho) e a reposição segue "Reposição de estoque" (verde); o quadro "Compras" da OP traz o pedido da falta
//   G. no Telecom não há leitura nem selo; layout em celular e tablet
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pedido_da_falta.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null,
  responsavel_almox: null, status_bom: 'BOM Liberado', itens_vendidos: [], bom_itens: [], kit_conferencia: null, saida_conjunta_id: null, pausa_comercial_em: null, veiculo_id: null,
  data_chegada_pcp: '2026-11-02T12:00:00.000Z', partes_adaptacao: null, excluida_em: null, data_liberacao_almox: new Date(Date.now() - 2 * 86400000).toISOString() };
const op = (n, opl) => ({ ...base, id: uuid(960 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-10), data_prevista_entrega: dia(5 + n), modelo: 'ZZ RANGER' });
const OP1 = op(1, 'A9841.2612'), OP2 = op(2, 'A9842.2612'), OP3 = op(3, 'A9843.2612'), OP4 = op(4, 'A9844.2612');
const ITEM = { id: uuid(850), codigo: '9002', nome: 'ZZ CONECTOR', unidade: 'un', estoque_minimo: 5, estoque_ideal: 10, origem_producao: null, setor_fabricante: null };
const ped = (extra) => ({ id: uuid(870), numero_pedido: 'PC-90001', status_compra: 'Comprado', opl: 'A9841.2612', itens: [{ nome: 'ZZ CONECTOR', quantidade: 6 }], prazo_entrega: dia(6), data_prevista_recebimento: dia(4), ...extra });
const DIA_BR = (iso) => iso.split('-').reverse().join('/').slice(0, 5);
// OP1: um pedido comprado com previsão; OP2: dois (um comprado, um em cotação); OP3: previsão que já passou; OP4: nada
const PEDIDOS = [
  ped(),
  ped({ id: uuid(871), numero_pedido: 'PC-90002', opl: 'A9842.2612', data_prevista_recebimento: dia(7) }),
  ped({ id: uuid(872), numero_pedido: 'PC-90003', opl: 'A9842.2612', status_compra: 'Pendente', data_prevista_recebimento: null }),
  ped({ id: uuid(873), numero_pedido: 'PC-90004', opl: 'A9843.2612', data_prevista_recebimento: dia(-3) }),
];

const estado = { recusar: false, leiturasDaFalta: [], jaTem: false, comprasDaOp: [], pedidosDePessoa: [], leiturasDePessoa: [] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = desc(url);
  // o pedido feito por uma PESSOA para a OP ("Pedir este item"), que as travas passaram a enxergar (16/12/2026)
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u) && /vinculo_tipo=eq\.op/.test(u) && /itens=cs\./.test(u)) { estado.leiturasDePessoa.push(u); return { body: estado.pedidosDePessoa }; }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u) && /vinculo_tipo=eq\.estoque/.test(u)) {
    if (/select=id,numero_pedido,status_compra,opl,itens/.test(u)) {                       // A leitura em lote da fila
      estado.leiturasDaFalta.push(u);
      return estado.recusar ? { status: 500, body: { message: 'falha simulada' } } : { body: PEDIDOS.filter(p => new RegExp('[(,"]' + p.opl.replace('.', '\\.') + '[,")]').test(u)) };
    }
    if (/select=id,numero_pedido,status_compra(&|$)/.test(u) && /vinculo_id=eq\./.test(u)) return { body: estado.jaTem ? [{ id: uuid(880), numero_pedido: 'PC-90009', status_compra: 'Pendente' }] : [] };   // a trava `reposicaoEmAberto`
    if (/select=itens/.test(u)) return { body: estado.comprasDaOp };                          // a conta do "já pedido" (`quantidadeJaPedidaParaOps`)
    if (/select=id,numero_pedido,descricao_material/.test(u)) return { body: PEDIDOS.filter(p => p.opl === 'A9841.2612').map(p => ({ ...p, descricao_material: 'Falta para a OP A9841.2612 — ZZ CONECTOR', vinculo_tipo: 'estoque', vinculo_id: ITEM.id, status_compra: p.status_compra, criado_por_nome: 'ZZ', data_criacao: '2026-12-15T09:00:00Z' })) };   // o quadro da OP
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u) && /id,numero_pedido,descricao_material/.test(u)) return { body: [] };
  if (/\/rest\/v1\/demandas_setoriais\?/.test(u) && /item_id=eq\./.test(u)) return { body: [] };
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    return { body: obj ? null : [OP1, OP2, OP3, OP4] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'POST') return { status: 201, body: objeto(headers) ? { id: uuid(890), numero_pedido: 'PC-90010' } : [{ id: uuid(890), numero_pedido: 'PC-90010' }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const selos = (page) => page.evaluate(() => [...document.querySelectorAll('tbody tr')].map(tr => { const s = tr.querySelector('[data-teste="aguardando-pc"]'); return { opl: (tr.innerText.match(/A98\d\d\.2612/) || [''])[0], texto: s ? s.innerText.replace(/\s+/g, ' ').trim() : null, titulo: s && s.querySelector('[title]') ? s.querySelector('[title]').getAttribute('title') : null, vermelho: s ? !!s.querySelector('[data-acn-familia="erro"], .acn-selo.erro, [class*="erro"]') : false }; }).filter(x => x.opl));
// chama o código REAL da tela (`Estoque.tsx`) dentro da página, para provar o que ele grava
const chamarDaTela = (page, fn, arg) => page.evaluate(async (f, a) => { const m = await import('/ACN/src/Estoque.tsx'); return await m[f](a); }, fn, arg);

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(6000);

    // ── A. a linha da fila ──
    let l = await selos(page);
    const s1 = l.find(x => /A9841/.test(x.opl)), s2 = l.find(x => /A9842/.test(x.opl)), s3 = l.find(x => /A9843/.test(x.opl)), s4 = l.find(x => /A9844/.test(x.opl));
    confere('as 4 OPs aparecem na fila', l.length === 4, l.map(x => x.opl));
    confere('OP com pedido comprado: "Aguardando PC-90001 · prev. dd/mm"', s1 && s1.texto === `Aguardando PC-90001 · prev. ${DIA_BR(dia(4))}`, s1);
    confere('OP com dois pedidos (um ainda em compra): a contagem e quantos faltam comprar, sem prometer data', s2 && s2.texto === 'Aguardando 2 pedidos · 1 ainda em compra', s2);
    confere('o detalhe lista cada pedido com o item e a situação', s2 && /PC-90002: ZZ CONECTOR \(6\) — chega/.test(s2.titulo || '') && /PC-90003: ZZ CONECTOR \(6\) — ainda em compra \(Pendente\)/.test(s2.titulo || ''), s2 && s2.titulo);
    confere('previsão que passou: o selo diz "Atrasado:" e é vermelho', s3 && s3.texto === `Atrasado: PC-90004 · prev. ${DIA_BR(dia(-3))}` && s3.vermelho, s3);
    confere('OP sem pedido não mostra nada', s4 && s4.texto === null, s4);
    confere('o selo normal não é vermelho (é informação)', s1 && !s1.vermelho, s1);
    await page.screenshot({ path: path.join(FOTOS, 'pedido_falta_fila_desktop.png') });

    // ── B. a leitura ──
    confere('a leitura é UMA só para a tela toda, só do que está a caminho', estado.leiturasDaFalta.length >= 1 && estado.leiturasDaFalta.length <= 2 && estado.leiturasDaFalta.every(u => /opl=in\./.test(u) && /status_compra=not\.in\.\(.*Recebido.*Descartada.*\)/.test(u)) && ['A9841', 'A9842', 'A9843', 'A9844'].every(n => estado.leiturasDaFalta[0].includes(n)), estado.leiturasDaFalta);
    estado.recusar = true;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(6000);
    const corpo = await page.evaluate(() => document.body.innerText);
    l = await selos(page);
    confere('leitura recusada: faixa vermelha que diz que NÃO quer dizer que não haja pedido', /Não foi possível conferir se já há pedido de compra para a falta das OPs/.test(corpo) && /NÃO quer dizer/.test(corpo), corpo.slice(0, 200));
    confere('com a leitura recusada nenhuma linha afirma o que a OP espera', l.every(x => x.texto === null), l);
    estado.recusar = false;

    // ── C. o pedido da falta de uma OP, gravado pelo código da tela ──
    t.gravacoes.length = 0;
    const r1 = await chamarDaTela(page, 'garantirRequisicaoReposicao', { item: ITEM, quantidade: 6, saldo: 3, reservado: 9, disponivel: -6, op: OP1, jaPedido: 0, currentUser: { email: 'zz@teste.local', nome: 'ZZ TESTE' } });
    const posts = t.gravacoes.filter(g => g.metodo === 'POST' && /pcp_pedidos_compra\?/.test(g.url)).map(g => JSON.parse(g.corpo || '[]')).flat();
    const p1 = posts[0] || {};
    confere('o pedido da falta de uma OP foi criado (1 gravação)', r1 && r1.criada === true && posts.length === 1, { r1, n: posts.length });
    confere('leva o número da OP (`opl`)', p1.opl === 'A9841.2612', p1.opl);
    confere('leva o prazo da OP', p1.prazo_entrega === OP1.data_prevista_entrega, { prazo: p1.prazo_entrega, op: OP1.data_prevista_entrega });
    confere('leva a prioridade "OP parada" nas observações', /(^|\n)Prioridade: OP parada(\n|$)/.test(p1.observacoes_compra || ''), p1.observacoes_compra);
    confere('o título diz a OP e a observação diz que foi automático e o cliente', /^Falta para a OP A9841\.2612 — ZZ CONECTOR/.test(p1.descricao_material || '') && /ninguém digitou/.test(p1.observacoes_compra || '') && /ZZCLIENTE 1/.test(p1.observacoes_compra || ''), { d: p1.descricao_material, o: p1.observacoes_compra });
    confere('continua ligado ao ITEM (é por esse elo que as travas o acham) e vem do estoque automático', p1.vinculo_tipo === 'estoque' && p1.vinculo_id === ITEM.id && p1.criado_por_setor === 'Estoque (automático)', { v: p1.vinculo_tipo, id: p1.vinculo_id, s: p1.criado_por_setor });
    confere('a quantidade e o item do pedido são os da falta', p1.quantidade === 6 && Array.isArray(p1.itens) && p1.itens[0].quantidade === 6 && p1.itens[0].nome === 'ZZ CONECTOR', { q: p1.quantidade, itens: p1.itens });

    // ── D. a reposição da prateleira ──
    t.gravacoes.length = 0;
    const r2 = await chamarDaTela(page, 'garantirRequisicaoReposicao', { item: ITEM, quantidade: 7, saldo: 2, reservado: 0, disponivel: 2, currentUser: { email: 'zz@teste.local', nome: 'ZZ TESTE' } });
    const p2 = t.gravacoes.filter(g => g.metodo === 'POST' && /pcp_pedidos_compra\?/.test(g.url)).map(g => JSON.parse(g.corpo || '[]')).flat()[0] || {};
    confere('a reposição da prateleira foi criada', r2 && r2.criada === true, r2);
    confere('...sem OP, sem prazo e sem prioridade, com o título de sempre', p2.opl == null && p2.prazo_entrega == null && !/Prioridade:/.test(p2.observacoes_compra || '') && /^Reposição de estoque — ZZ CONECTOR/.test(p2.descricao_material || ''), p2);

    // ── E. as travas ──
    t.gravacoes.length = 0; estado.jaTem = true;
    const r3 = await chamarDaTela(page, 'garantirRequisicaoReposicao', { item: ITEM, quantidade: 6, saldo: 3, reservado: 9, disponivel: -6, op: OP1, jaPedido: 0, currentUser: { email: 'zz@teste.local', nome: 'ZZ TESTE' } });
    confere('trava 1: com pedido aberto da mesma OP, nada é gravado e a resposta diz qual pedido já existe', r3 && r3.jaExistia === true && r3.numero_pedido === 'PC-90009' && t.gravacoes.filter(g => g.metodo === 'POST').length === 0, r3);
    estado.jaTem = false;
    const consulta = estado.leiturasDaFalta.length;   // só para conferir que as leituras abaixo são outras
    estado.comprasDaOp = [{ itens: [{ nome: 'ZZ CONECTOR', quantidade: 4 }] }, { itens: [{ nome: 'ZZ CONECTOR', quantidade: 3 }] }];
    const ja = await chamarDaTela(page, 'quantidadeJaPedidaParaOps', ITEM);
    confere('trava 2: a conta do "já pedido pelas OPs" soma os pedidos de compra das OPs (4 + 3)', ja && ja.total === 7 && !ja.erro, ja);
    estado.comprasDaOp = [];

    // o pedido feito à mão para a OP também é material a caminho
    t.gravacoes.length = 0; estado.leiturasDePessoa.length = 0;
    estado.pedidosDePessoa = [{ id: uuid(881), numero_pedido: 'PC-90020', status_compra: 'Pendente', itens: [{ item_id: ITEM.id, nome: 'ZZ CONECTOR', quantidade: 2 }, { item_id: uuid(851), nome: 'ZZ OUTRO', quantidade: 50 }] }];
    const r4 = await chamarDaTela(page, 'garantirRequisicaoReposicao', { item: ITEM, quantidade: 6, saldo: 3, reservado: 9, disponivel: -6, op: OP1, jaPedido: 0, currentUser: { email: 'zz@teste.local', nome: 'ZZ TESTE' } });
    confere('trava 3: com pedido de uma pessoa para a mesma OP com este item, o automático não compra de novo', r4 && r4.jaExistia === true && r4.numero_pedido === 'PC-90020' && t.gravacoes.filter(g => g.metodo === 'POST').length === 0, r4);
    confere('...procurando só na OP e só este item', estado.leiturasDePessoa.length === 1 && estado.leiturasDePessoa[0].includes('vinculo_id=eq.' + OP1.id) && estado.leiturasDePessoa[0].includes(ITEM.id), estado.leiturasDePessoa);
    const ja2 = await chamarDaTela(page, 'quantidadeJaPedidaParaOps', ITEM);
    confere('trava 4: a conta do "já pedido" soma o pedido da pessoa, só a linha deste item (2, não 52)', ja2 && ja2.total === 2 && !ja2.erro, ja2);
    estado.pedidosDePessoa = [];

    // ── F. o Compras ──
    const origem = await page.evaluate(async () => {
      const m = await import('/ACN/src/ComprasFluxo.tsx');
      return { falta: m.origemDaRequisicao({ vinculo_tipo: 'estoque', opl: 'A9841.2612', vinculo_descricao: '9002 · ZZ CONECTOR' }), reposicao: m.origemDaRequisicao({ vinculo_tipo: 'estoque', opl: null, vinculo_descricao: '9002 · ZZ CONECTOR' }), daOp: m.origemDaRequisicao({ vinculo_tipo: 'op', opl: 'A1.2612', vinculo_descricao: 'A1.2612 — X' }) };
    });
    confere('Compras: o pedido da falta de OP é "Falta para a OP", vermelho, com a OP no detalhe', origem.falta.label === 'Falta para a OP' && origem.falta.opParada === true && origem.falta.cor === '#b91c1c' && /A9841\.2612/.test(origem.falta.detalhe), origem.falta);
    confere('Compras: a reposição da prateleira segue "Reposição de estoque" (verde)', origem.reposicao.label === 'Reposição de estoque' && origem.reposicao.opParada === false && origem.reposicao.cor === '#0f766e', origem.reposicao);
    confere('Compras: o pedido digitado pela OP segue "Demanda de OP"', origem.daOp.label === 'Demanda de OP', origem.daOp);
    const quadro = await page.evaluate(async () => { const m = await import('/ACN/src/ComprasLigadas.tsx'); return await m.lerComprasLigadas({ vinculoTipo: 'op', vinculoId: 'ffffffff-0000-4000-8000-000000000001', opl: 'A9841.2612' }); });
    confere('o quadro "Compras" da OP traz o pedido da falta (ligado ao item, com o número da OP)', !quadro.erro && quadro.lista.length === 1 && quadro.lista[0].numero_pedido === 'PC-90001' && quadro.lista[0].vinculo_tipo === 'estoque', quadro);

    // ── G. layout ──
    for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
      await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5500);
      const c = await page.evaluate(() => { const s = [...document.querySelectorAll('[data-teste="aguardando-pc"]')][1]; if (!s) return null; s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { larg: window.innerWidth, doc: document.documentElement.scrollWidth, direita: Math.round(r.right), esquerda: Math.round(r.left), texto: s.innerText.replace(/\s+/g, ' ') }; });
      confere('layout ' + nome + ': o selo (o mais comprido) aparece e cabe na largura', c && c.direita <= c.larg + 1 && c.esquerda >= -1 && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'pedido_falta_fila_' + nome + '.png') });
    }
    confere('sem erro de página no Almoxarifado', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  // ── G. Telecom: sem leitura nem selo ──
  const t2 = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  try {
    estado.leiturasDaFalta.length = 0;
    await t2.page.goto(BASE + '#/telecom', { waitUntil: 'domcontentloaded' }); await esperarSistema(t2.page); await espera(6000);
    const sinais = await t2.page.evaluate(() => document.querySelectorAll('[data-teste="aguardando-pc"]').length);
    confere('Telecom: nenhum selo e nenhuma leitura de pedido de falta', sinais === 0 && estado.leiturasDaFalta.length === 0, { sinais, leituras: estado.leiturasDaFalta.length });
  } finally { await t2.browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
