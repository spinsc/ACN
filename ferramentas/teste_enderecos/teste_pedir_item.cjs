// "Pedir este item" na separação do kit (Almoxarifado, plano 2.1, 16/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. o botão aparece na linha que falta (não na completa, nem na que já foi pedida); quantidade já vem; motivo obrigatório; vira pedido no Compras ligado à OP, avisa o PCP e o Compras,
//      a linha passa a "já pedido" e o kit 100% espera o material
//   B. item fabricado aqui vai ao setor, não ao Compras
//   C. leitura dos pedidos que falha: avisa e não pede em dobro
//   D. o Telecom não tem o botão
//   E. celular
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pedir_item.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const CABO = { item_id: uuid(801), nome: 'ZZ CABO 70MM', codigo: '123', unidade: 'm', quantidade: 5 };
const CONECTOR = { item_id: uuid(802), nome: 'ZZ CONECTOR', codigo: '456', unidade: 'un', quantidade: 4 };
const CHICOTE = { item_id: uuid(803), nome: 'ZZ CHICOTE', codigo: '789', unidade: 'un', quantidade: 2 };
const SIRENE = { item_id: uuid(804), nome: 'ZZ SIRENE', codigo: '321', unidade: 'un', quantidade: 1 };
const ITENS = [CABO, CONECTOR, CHICOTE, SIRENE].map((i) => ({ id: i.item_id, codigo: i.codigo, nome: i.nome, unidade: i.unidade, controla_estoque: false, estoque_atual: 0, estoque_minimo: null, estoque_ideal: null, local_estoque: null, tem_serial: false,
  origem_producao: i === CHICOTE ? 'interna' : 'externa', setor_fabricante: i === CHICOTE ? 'Chicotes' : null }));
const OP = { id: uuid(961), opl: 'A9821.2612', opl_norm: 'a9821.2612', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null,
  responsavel_almox: null, status_bom: 'BOM Liberado', itens_vendidos: [], saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null, almox_motivo_espera: null, almox_motivo_obs: null, veiculo_id: null,
  data_chegada_pcp: '2026-12-02T12:00:00.000Z', partes_adaptacao: null, cliente_nome: 'ZZCLIENTE', data_entrada: dia(-6), data_prevista_entrega: dia(7), modelo: 'ZZ RANGER', pendencias_kit: {},
  bom_itens: [CABO, CONECTOR, CHICOTE, SIRENE], kit_conferencia: { agrupado: true, linhas: [{ item_id: CONECTOR.item_id, unidade: 'un', nome: CONECTOR.nome, separado: 4 }] } };
const USUARIOS = [
  { id: uuid(901), nome: 'ZZ RESPONSAVEL PCP', ativo: true, perfil: 'Admin', abas_permitidas: [] },
  { id: uuid(902), nome: 'ZZ COMPRAS UM', ativo: true, perfil: 'Compras', abas_permitidas: ['compras'] },
];
const AUTOMATICO = { id: uuid(970), numero_pedido: 'PC-AUTO', status_compra: 'Pendente', vinculo_tipo: 'estoque', vinculo_id: SIRENE.item_id, opl: OP.opl, itens: [{ nome: SIRENE.nome, quantidade: 1 }] };

const estado = { pedidos: [AUTOMATICO], demandas: [], falhaPedidos: false, pausada: false, fila: [OP] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = desc(url);
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /abas_permitidas/.test(u) && /ativo=eq\.true/.test(u)) return { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(u)) return { body: [{ perfil: 'PCP', usuario_id: uuid(901) }] };
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u) && /id=in\./.test(u) && estado.pausada) return { body: [{ id: OP.id, opl: OP.opl, pausa_comercial_em: new Date().toISOString(), pausa_comercial_motivo: 'ZZ cliente pediu', pausa_comercial_por: 'ZZ COMERCIAL' }] };
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) {
    const um = /[?&]id=eq\.([0-9a-f-]+)/.exec(u);
    const lista = um ? ITENS.filter((i) => i.id === um[1]) : ITENS;
    return { body: obj ? lista[0] || null : lista };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u)) {
    const doKit = /vinculo_tipo=eq\.(op|estoque)/.exec(u);
    if (doKit && /vinculo_id=eq\.|opl=eq\./.test(u) && /select=numero_pedido/.test(u)) {
      if (estado.falhaPedidos) return { status: 500, body: { message: 'falha simulada' } };
      return { body: estado.pedidos.filter((p) => p.vinculo_tipo === doKit[1]) };
    }
    if (/vencedoras/.test(u)) return { body: estado.pedidos.filter((p) => p.vinculo_tipo === 'op') };   // o índice de pendências
    return { body: [] };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(u) && /opl_id=eq\./.test(u)) return { body: estado.demandas };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  const c = () => { const j = JSON.parse(corpo || '{}'); return Array.isArray(j) ? j[0] : j; };
  if (/\/rest\/v1\/pcp_pedidos_compra/.test(url) && metodo === 'POST') {
    const novo = { ...c(), id: uuid(971), numero_pedido: 'PC-ZZ001', status_compra: 'Pendente' };
    estado.pedidos.push(novo); return { status: 201, body: { id: novo.id, numero_pedido: novo.numero_pedido } };
  }
  if (/\/rest\/v1\/demandas_setoriais/.test(url) && metodo === 'POST') {
    const d = { ...c(), id: uuid(972), numero_demanda: 'CH-ZZ1' };
    estado.demandas.push(d); return { status: 201, body: { id: d.id, numero_demanda: d.numero_demanda } };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const KIT = '.acn-alm-kiting', JAN = '.acn-alm-pedir';
const corpos = (t, re, metodo = 'POST') => t.gravacoes.filter((g) => re.test(g.url) && (!metodo || g.metodo === metodo)).map((g) => JSON.parse(g.corpo || '{}')).flatMap((c) => (Array.isArray(c) ? c : [c]));
const linhaDo = (page, nome) => page.evaluate((k, n) => {
  const tr = [...document.querySelectorAll(k + ' tbody tr')].find((x) => x.innerText.includes(n));
  return tr ? { texto: tr.innerText.replace(/\s+/g, ' '), botao: !!tr.querySelector('button[aria-label^="Pedir "]') } : null;
}, KIT, nome);
const clicarPedirDaLinha = (page, nome) => page.evaluate((k, n) => { const b = document.querySelector(`${k} button[aria-label="Pedir ${n}"]`); if (!b) return false; b.click(); return true; }, KIT, nome);
const janela = (page) => page.evaluate((j) => { const x = document.querySelector(j); return x ? { texto: x.innerText.replace(/\s+/g, ' '), qtd: x.querySelector('#alm-pedir-qtd').value } : null; }, JAN);
const clicarNaJanela = (page, re) => page.evaluate((j, s) => { const b = [...document.querySelectorAll(j + ' button')].find((x) => new RegExp(s).test(x.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; }, JAN, re);
// o teste clica pelo texto, então um botão invisível passaria: aqui se mede a cor de fundo e a letra do botão de verdade
const botaoPedirAparece = (page) => page.evaluate((j) => { const b = [...document.querySelectorAll(j + ' button')].find((x) => x.innerText.trim() === 'Pedir'); if (!b || !b.getClientRects().length) return false; const e = getComputedStyle(b); const fundo = e.backgroundColor, letra = e.color; return fundo !== 'rgba(0, 0, 0, 0)' && fundo !== 'rgb(255, 255, 255)' && fundo !== letra; }, JAN);
const abrirKit = async (t, opl = OP.opl, rota = '#/almoxarifado') => {
  await t.page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  const abriu = await t.page.evaluate((o) => { const tr = [...document.querySelectorAll('tr')].find((x) => x.innerText.includes(o) && x.getClientRects().length); const b = tr && [...tr.querySelectorAll('button')].find((y) => /KITING 100%|SEPARAR/i.test(y.innerText)); if (!b) return false; b.click(); return true; }, opl);
  if (abriu) { await t.page.waitForSelector(KIT, { timeout: 20000 }); await espera(2000); }
  return abriu;
};

async function principal() {
  console.log('A) Pedir ao Compras');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    confere('o kit abre', await abrirKit(t));
    const cabo = await linhaDo(page, CABO.nome), conector = await linhaDo(page, CONECTOR.nome), sirene = await linhaDo(page, SIRENE.nome);
    confere('a linha que falta tem o botão Pedir', !!cabo && cabo.botao, cabo);
    confere('a linha completa não tem', !!conector && !conector.botao, conector);
    confere('a que já foi pedida pelo estoque diz "já pedido" e não tem botão', !!sirene && !sirene.botao && /já pedido: PC-AUTO/.test(sirene.texto), sirene);
    await page.screenshot({ path: path.join(FOTOS, 'pedir-1-kit.png') });
    await clicarPedirDaLinha(page, CABO.nome); await espera(800);
    let j = await janela(page);
    confere('a quantidade já vem com o que falta e a janela diz o destino e o prazo', !!j && j.qtd === '5' && /Vai ao Compras/.test(j.texto) && new RegExp(`Prazo: ${dia(7).split('-').reverse().join('/')}`).test(j.texto), j);
    t.gravacoes.length = 0;
    await clicarNaJanela(page, '^Pedir$'); await espera(600);
    j = await janela(page);
    confere('sem motivo não pede', !!j && /Escreva o motivo/.test(j.texto) && t.gravacoes.length === 0, j);
    await page.click('#alm-pedir-qtd', { clickCount: 3 }); await page.keyboard.press('Backspace'); await page.type('#alm-pedir-qtd', '2,5');
    await page.type('#alm-pedir-motivo', 'acabou na prateleira');
    confere('o botão Pedir aparece (tem cor de fundo, não é branco no branco)', await botaoPedirAparece(page));
    await page.screenshot({ path: path.join(FOTOS, 'pedir-2-janela.png') });
    // clique duplo: uma requisição só
    await page.evaluate((s) => { const b = [...document.querySelectorAll(s + ' button')].find((x) => x.innerText.trim() === 'Pedir'); b.click(); b.click(); }, JAN);
    await espera(5000);
    const pc = corpos(t, /\/rest\/v1\/pcp_pedidos_compra/);
    confere('uma requisição só, mesmo com clique duplo', pc.length === 1, pc.length);
    const p = pc[0] || {};
    confere('com o item, a quantidade, a OP como vínculo, o prazo e a prioridade "OP parada"', p.vinculo_tipo === 'op' && p.vinculo_id === OP.id && p.opl === OP.opl && p.prazo_entrega === dia(7) && /^Prioridade: OP parada/.test(p.observacoes_compra || '') && p.itens?.[0]?.quantidade === 2.5 && p.itens?.[0]?.item_id === CABO.item_id, p);
    confere('o motivo vai na descrição e o setor é o Almoxarifado', /Falta para a OP A9821\.2612 — ZZ CABO 70MM\nacabou na prateleira/.test(p.descricao_material || '') && p.criado_por_setor === 'Almoxarifado', p.descricao_material);
    const men = corpos(t, /\/rest\/v1\/mencoes/);
    confere('avisa o PCP e o Compras, com o número do pedido', men.length === 2 && men.every((m) => /OP A9821\.2612 — falta de material \(Almoxarifado\): 2,5 m ZZ CABO 70MM \(cód 123\) — acabou na prateleira · pedido PC-ZZ001 no Compras/.test(m.texto_trecho)), men.map((m) => [m.mencionado_nome, m.texto_trecho]));
    confere('e deixa no andamento da OP', corpos(t, /\/rest\/v1\/op_acompanhamentos/).length === 1);
    confere('nada de gravar a OP nem o estoque', !t.gravacoes.some((g) => /\/rest\/v1\/(oples|estoque)|rpc\/estoque/.test(g.url)));
    confere('a janela fecha', !(await janela(page)));
    const depois = await linhaDo(page, CABO.nome);
    confere('a linha passa a "já pedido: PC-ZZ001"', !!depois && !depois.botao && /já pedido: PC-ZZ001/.test(depois.texto), depois);
    const fila = await page.evaluate((o) => [...document.querySelectorAll('tr')].filter((x) => x.innerText.includes(o) && x.getClientRects().length && !x.closest('.acn-alm-kiting')).map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | '), OP.opl);
    confere('a OP passa a esperar o material: o Kit 100% da fila diz "p/ chegar"', /p\/ chegar/.test(fila), fila);

    console.log('B) Item fabricado aqui');
    t.gravacoes.length = 0;
    await clicarPedirDaLinha(page, CHICOTE.nome); await espera(900);
    j = await janela(page);
    confere('a janela diz que vai ao setor Chicotes', !!j && /Vai ao setor Chicotes/.test(j.texto), j);
    await page.type('#alm-pedir-motivo', 'sem chicote pronto');
    await clicarNaJanela(page, '^Pedir$'); await espera(4000);
    const d = corpos(t, /\/rest\/v1\/demandas_setoriais/);
    confere('vira demanda para o setor, ligada à OP, e nada vai ao Compras', d.length === 1 && d[0].setor_destino === 'Chicotes' && d[0].setor_origem === 'Almoxarifado' && d[0].tipo_solicitacao === 'falta_op' && d[0].opl_id === OP.id && d[0].quantidade === 2 && /sem chicote pronto/.test(d[0].descricao) && corpos(t, /\/rest\/v1\/pcp_pedidos_compra/).length === 0, d);
    confere('o histórico da demanda diz que foi pedido no kit', /Pedido na separação do kit/.test(d[0]?.logs_demanda?.[0]?.texto || ''), d[0]?.logs_demanda);
    confere('o aviso diz o setor', corpos(t, /\/rest\/v1\/mencoes/).every((m) => /pedido ao setor Chicotes \(CH-ZZ1\)/.test(m.texto_trecho)));
    const ch = await linhaDo(page, CHICOTE.nome);
    confere('a linha do chicote passa a "já pedido: Chicotes CH-ZZ1"', !!ch && /já pedido: Chicotes CH-ZZ1/.test(ch.texto), ch);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function leituraFalha() {
  console.log('C) Leitura dos pedidos falha');
  estado.pedidos = [AUTOMATICO]; estado.demandas = []; estado.falhaPedidos = true;
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await abrirKit(t);
    const aviso = await page.evaluate((k) => document.querySelector(k).innerText, KIT);
    confere('o kit avisa que não conferiu o que já foi pedido', /Não foi possível conferir o que já foi pedido/.test(aviso));
    await clicarPedirDaLinha(page, CABO.nome); await espera(800);
    await page.type('#alm-pedir-motivo', 'acabou');
    t.gravacoes.length = 0;
    await clicarNaJanela(page, '^Pedir$'); await espera(3000);
    const j = await janela(page);
    confere('não pede e diz por quê', !!j && /Não consegui conferir se este item já foi pedido/.test(j.texto) && t.gravacoes.length === 0, j);
  } finally { await browser.close(); estado.falhaPedidos = false; }

  console.log('C2) Outra pessoa pediu o item com o kit aberto');
  estado.pedidos = [AUTOMATICO];
  const t2 = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  try {
    await abrirKit(t2);
    estado.pedidos.push({ id: uuid(973), numero_pedido: 'PC-OUTRA', status_compra: 'Pendente', vinculo_tipo: 'op', vinculo_id: OP.id, opl: OP.opl, itens: [{ nome: CABO.nome, quantidade: 5 }] });
    await clicarPedirDaLinha(t2.page, CABO.nome); await espera(800);
    await t2.page.type('#alm-pedir-motivo', 'acabou');
    t2.gravacoes.length = 0;
    await clicarNaJanela(t2.page, '^Pedir$'); await espera(3000);
    const j2 = await janela(t2.page);
    confere('confere de novo na hora e não pede em dobro', !!j2 && /já foi pedido para esta OP \(PC-OUTRA\)/.test(j2.texto) && t2.gravacoes.length === 0, j2);
  } finally { await t2.browser.close(); }
}

async function pausada() {
  console.log('C3) A OP foi pausada com o kit aberto');
  estado.pedidos = [AUTOMATICO]; estado.demandas = [];
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  try {
    await abrirKit(t);
    await clicarPedirDaLinha(t.page, CABO.nome); await espera(800);
    await t.page.type('#alm-pedir-motivo', 'acabou');
    estado.pausada = true; t.gravacoes.length = 0;
    await clicarNaJanela(t.page, '^Pedir$'); await espera(3000);
    const j = await janela(t.page);
    confere('OP pausada pelo Comercial: não pede nada e diz por quê', !!j && /pausada pelo Comercial/.test(j.texto) && t.gravacoes.length === 0, j);
  } finally { await t.browser.close(); estado.pausada = false; }
}

async function telecom() {
  console.log('D) Telecom não tem o botão');
  // Rádio com veículo em adaptação: quem separa é o Telecom, e é pela MESMA janela de kit (a de embalar não tem o botão nem no Almoxarifado)
  estado.fila = [{ ...OP, id: uuid(962), opl: 'A9822.2612', opl_norm: 'a9822.2612', tipo_projeto: 'Radio', fluxo_entrega: 'adaptacao_matriz', veiculo_id: uuid(990), kit_conferencia: null }];
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/telecom/separacao', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    const abriu = await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find((x) => x.innerText.includes('A9822.2612') && x.getClientRects().length); const b = tr && [...tr.querySelectorAll('button')].find((y) => /EMBALAR|KITING|SEPARAR/i.test(y.innerText)); if (!b) return false; b.click(); return true; });
    await espera(3000);
    const temBotao = await page.evaluate(() => !!document.querySelector('button[aria-label^="Pedir "]'));
    const temLista = await page.evaluate((k) => !!document.querySelector(k) && document.querySelector(k).innerText.includes('ZZ CABO 70MM'), KIT);
    confere('abre a janela de kit do Telecom, com a lista e sem o botão Pedir', abriu && temLista && !temBotao, { abriu, temLista, temBotao });
  } finally { await browser.close(); estado.fila = [OP]; }
}

async function celular() {
  console.log('E) Celular');
  estado.pedidos = [AUTOMATICO];
  const t = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await abrirKit(t);
    await clicarPedirDaLinha(page, CABO.nome); await espera(800);
    const c = await page.evaluate((s) => { const x = document.querySelector(s); if (!x) return null; const r = x.getBoundingClientRect(); return { larg: window.innerWidth, esq: Math.round(r.left), dir: Math.round(r.right), doc: document.documentElement.scrollWidth, fora: [...x.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1).length }; }, JAN);
    confere('a janela cabe no celular', !!c && c.esq >= 0 && c.dir <= c.larg + 1 && c.fora === 0 && c.doc <= c.larg + 1, c);
    confere('e o botão Pedir aparece no celular', await botaoPedirAparece(page));
    await page.screenshot({ path: path.join(FOTOS, 'pedir-3-celular.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  const so = (process.env.SO || 'A,C,D,E').split(',');
  if (so.includes('A')) await principal();
  if (so.includes('C')) { await leituraFalha(); await pausada(); }
  if (so.includes('D')) await telecom();
  if (so.includes('E')) await celular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
