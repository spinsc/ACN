// Sinal de falta de ESTOQUE na linha da fila (Onda 2 do Almoxarifado, item 2.4, 15/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. a linha da OP cujo estoque não cobre a lista mostra o selo vermelho com o nome do item; a que cobre, não
//   B. o detalhe do selo diz quanto precisa, quanto há e quanto falta; o item sem controle de estoque não acusa
//   C. o filtro "Posso fechar agora" não inclui a OP sem estoque
//   D. a leitura é em lote: UM pedido de cadastros e UM de movimentos por ciclo, não um por OP
//   E. o kit reaberto já baixou parte do material: o que a OP já baixou não conta de novo
//   F. leitura recusada vira faixa vermelha ("não foi possível conferir"), nunca "o estoque cobre"
//   G. no Telecom não há sinal nem leitura de estoque
//   H. layout em celular e tablet
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_sinal_de_estoque.cjs [pasta das fotos]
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
  responsavel_almox: null, status_bom: 'BOM Liberado', itens_vendidos: [], kit_conferencia: null, saida_conjunta_id: null, pausa_comercial_em: null, veiculo_id: null,
  data_chegada_pcp: '2026-11-02T12:00:00.000Z', partes_adaptacao: null, excluida_em: null, data_liberacao_almox: new Date(Date.now() - 2 * 86400000).toISOString() };
const L = (item_id, quantidade, nome) => ({ item_id, nome, unidade: 'un', quantidade });
const IT_A = uuid(801), IT_B = uuid(802), IT_C = uuid(803);   // A: sobra; B: pouco; C: sem controle
const op = (n, opl, bom, extra) => ({ ...base, id: uuid(950 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-10), data_prevista_entrega: dia(5 + n), modelo: 'ZZ RANGER', bom_itens: bom, ...extra });
const OP1 = op(1, 'A9831.2612', [L(IT_A, 4, 'ZZ CABO'), L(IT_B, 9, 'ZZ CONECTOR')]);       // B: precisa 9, há 3 → falta 6
const OP2 = op(2, 'A9832.2612', [L(IT_A, 2, 'ZZ CABO'), L(IT_C, 99, 'ZZ SEM CONTROLE')]);   // cobre (C não é controlado)
const OP3 = op(3, 'A9833.2612', [L(IT_B, 5, 'ZZ CONECTOR'), L(IT_B, 4, 'ZZ CONECTOR')], { status_almox: 'Kit OK' });   // soma 9, já baixou 6 → precisa 3, há 3: cobre
const CADASTRO = [
  { id: IT_A, codigo: '9001', nome: 'ZZ CABO', unidade: 'un', estoque_atual: 50, controla_estoque: true },
  { id: IT_B, codigo: '9002', nome: 'ZZ CONECTOR', unidade: 'un', estoque_atual: 3, controla_estoque: true },
  { id: IT_C, codigo: '9003', nome: 'ZZ SEM CONTROLE', unidade: 'un', estoque_atual: 0, controla_estoque: false },
];
const MOVIMENTOS = [{ item_id: IT_B, tipo: 'saida', quantidade: 6, vinculo_id: OP3.id }];

const estado = { recusar: false, pedidosItens: 0, pedidosMov: 0 };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = desc(url);
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /select=id,codigo,nome,unidade,estoque_atual,controla_estoque/.test(u) && /id=in\./.test(u)) {
    estado.pedidosItens++;
    return estado.recusar ? { status: 500, body: { message: 'falha simulada' } } : { body: CADASTRO };
  }
  if (/\/rest\/v1\/estoque_movimentos\?/.test(u) && /motivo=eq\.kiting/.test(u) && /vinculo_id=in\./.test(u)) { estado.pedidosMov++; return { body: MOVIMENTOS }; }
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    return { body: obj ? null : [OP1, OP2, OP3] };
  }
  return null;
};
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('tbody tr')].map(tr => ({ txt: tr.innerText.replace(/\s+/g, ' ').trim(), sinal: tr.querySelector('[data-teste="sinal-estoque"]') ? tr.querySelector('[data-teste="sinal-estoque"]').innerText.replace(/\s+/g, ' ').trim() : null, titulo: tr.querySelector('[data-teste="sinal-estoque"] [title]') ? tr.querySelector('[data-teste="sinal-estoque"] [title]').getAttribute('title') : null })).filter(l => /A983\d\.2612/.test(l.txt)));
const chip = (page, rot) => page.evaluate((r) => { const b = [...document.querySelectorAll('button, [role=tab]')].find(x => new RegExp('^' + r, 'i').test(x.innerText.trim())); if (!b) return false; b.click(); return true; }, rot);

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada: () => ({ status: 200, body: [] }) });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(6000);
    let l = await linhas(page);
    confere('as 3 OPs aparecem na fila', l.length === 3, l.map(x => x.txt.slice(0, 40)));
    const l1 = l.find(x => /A9831/.test(x.txt)), l2 = l.find(x => /A9832/.test(x.txt)), l3 = l.find(x => /A9833/.test(x.txt));
    confere('a OP cujo estoque não cobre mostra o selo com o nome do item', l1 && l1.sinal === 'Estoque não cobre: ZZ CONECTOR', l1 && l1.sinal);
    confere('a OP que cobre (item sem controle não conta) não mostra o selo', l2 && l2.sinal === null, l2 && l2.sinal);
    confere('a OP que já baixou parte do kit (reaberto) não conta o que já saiu: cobre', l3 && l3.sinal === null, l3 && l3.sinal);
    confere('o detalhe do selo diz quanto precisa, quanto há e quanto falta', l1 && /ZZ CONECTOR \(cód 9002\): precisa de 9 un, há 3 un — faltam 6/.test(l1.titulo || '') && /É só um aviso/.test(l1.titulo || ''), l1 && l1.titulo);
    confere('a leitura é em lote: 1 pedido de cadastros e 1 de movimentos (não um por OP)', estado.pedidosItens >= 1 && estado.pedidosItens <= 2 && estado.pedidosMov >= 1 && estado.pedidosMov <= 2, { itens: estado.pedidosItens, mov: estado.pedidosMov });
    await page.screenshot({ path: path.join(FOTOS, 'sinal_estoque_desktop.png') });

    confere('"Posso fechar agora": a OP sem estoque fica de fora', await chip(page, 'Posso fechar agora')); await espera(800);
    l = await linhas(page);
    confere('o filtro mostra a que cobre e esconde a sem estoque', l.some(x => /A9832/.test(x.txt)) && !l.some(x => /A9831/.test(x.txt)), l.map(x => x.txt.slice(0, 30)));
    await chip(page, 'Todas'); await espera(500);

    // ── F. leitura recusada ──
    estado.recusar = true;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(6000);
    const corpoTela = await page.evaluate(() => document.body.innerText);
    confere('leitura recusada: faixa vermelha diz que não conseguiu conferir o estoque', /Não foi possível conferir se o estoque cobre as listas de material/.test(corpoTela) && /continua valendo/.test(corpoTela), corpoTela.slice(0, 160));
    l = await linhas(page);
    confere('com a leitura recusada nenhuma linha afirma que o estoque cobre nem acusa falta', l.every(x => x.sinal === null) && !/estoque cobre ok|estoque cobre a lista/i.test(corpoTela));
    estado.recusar = false;

    // ── H. layout ──
    for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
      await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5500);
      const c = await page.evaluate(() => { const s = document.querySelector('[data-teste="sinal-estoque"]'); if (!s) return null; s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { larg: window.innerWidth, doc: document.documentElement.scrollWidth, direita: Math.round(r.right), esquerda: Math.round(r.left), texto: s.innerText.replace(/\s+/g, ' ') }; });
      confere('layout ' + nome + ': o selo aparece e cabe na largura', c && c.direita <= c.larg + 1 && c.esquerda >= -1 && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'sinal_estoque_' + nome + '.png') });
    }
    confere('sem erro de página no Almoxarifado', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  // ── G. Telecom: não há sinal nem leitura de estoque ──
  const t2 = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada: () => ({ status: 200, body: [] }) });
  try {
    estado.pedidosItens = 0; estado.pedidosMov = 0;
    await t2.page.goto(BASE + '#/telecom', { waitUntil: 'domcontentloaded' }); await esperarSistema(t2.page); await espera(6000);
    const sinais = await t2.page.evaluate(() => document.querySelectorAll('[data-teste="sinal-estoque"]').length);
    confere('Telecom: nenhum sinal de estoque e nenhuma leitura do cadastro de estoque', sinais === 0 && estado.pedidosItens === 0 && estado.pedidosMov === 0, { sinais, itens: estado.pedidosItens, mov: estado.pedidosMov });
  } finally { await t2.browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
