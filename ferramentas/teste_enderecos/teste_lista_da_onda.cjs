// O item 5.10 do plano do Almoxarifado na tela (15/12/2026), com OPs INVENTADAS e toda gravação bloqueada: caixinhas na fila, "Imprimir lista" junta, etiquetas da caixa e o menu de cada linha.
//   A. marcar OPs (uma a uma, o lote inteiro e todas) e a barra das marcadas
//   B. o papel da lista junta: total, quanto vai em cada OP, o já separado descontado e a ordem das prateleiras
//   C. etiquetas das marcadas e a lista e a etiqueta de UMA OP pelo menu da linha, sem abrir o kiting
//   D. navegador que bloqueia a janela e endereços que não são lidos
//   E. o Telecom não ganha as caixinhas; layout em celular e tablet
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_lista_da_onda.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const I = (n, nome, codigo, quantidade, unidade = 'un') => ({ item_id: uuid(n), nome, codigo, unidade, quantidade });
const CABO = q => I(821, 'ZZ CABO 70MM', 'Z123', q, 'm'), CONECTOR = q => I(822, 'ZZ CONECTOR X', 'Z456', q), PARAFUSO = q => I(823, 'ZZ PARAFUSO M10', 'Z789', q);
const LOCAIS = { [uuid(821)]: 'C-09', [uuid(823)]: 'A-01' };   // o conector não tem endereço: vai para o fim
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [], modelo: 'ZZ HILUX', placa: 'ZZZ1A23',
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null,
  kit_conferencia: null, pausa_comercial_em: null, veiculo_id: null, almox_motivo_espera: null, almox_motivo_obs: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(940 + n), opl, opl_norm: opl.toLowerCase(), ...extra });
const OP_KIT = op(1, 'A9831.2612', { bom_itens: [CABO(5), CONECTOR(4), PARAFUSO(10)], kit_conferencia: { agrupado: true, linhas: [{ ...CABO(5), separado: 2 }] } });
const OP_L1 = op(2, 'A9821.2612/01', { bom_itens: [CABO(5), PARAFUSO(10)] });
const OP_L2 = op(3, 'A9821.2612/02', { bom_itens: [CABO(5), PARAFUSO(10)] });
const OP_SEM = op(4, 'A9823.2612', { bom_itens: [] });
const TODAS = [OP_KIT, OP_L1, OP_L2, OP_SEM];

const estado = { fila: TODAS, locaisFalham: false };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  let u; try { u = decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { u = String(url); }
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    const alvo = TODAS.find(o => u.includes(`id=eq.${o.id}`));
    if (alvo) return { body: obj ? alvo : [alvo] };
    if (/status_geral=in\./.test(u)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /local_estoque/.test(u)) {
    if (estado.locaisFalham) return { status: 500, body: { message: 'falhou de propósito', code: 'XX000' } };
    return { body: Object.entries(LOCAIS).filter(([id]) => u.includes(id)).map(([id, local_estoque]) => ({ id, local_estoque })) };
  }
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos|estoque_movimentos)\?/.test(u)) return { body: [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

// ── ajudantes ──
const abrirTela = async (rota, opcoes = {}) => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  t.papeis = [];
  t.page.on('popup', p => t.papeis.push(p));
  await t.page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  return t;
};
const marcar = async (page, rotulo) => { await page.click(`input[aria-label="${rotulo}"]`); await espera(250); };
const caixa = (page, rotulo) => page.evaluate(r => { const c = document.querySelector(`input[aria-label="${r}"]`); return c ? { marcada: c.checked, parcial: c.indeterminate } : null; }, rotulo);
const barra = page => page.evaluate(() => { const b = document.querySelector('[data-teste="barra-marcadas"]'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
const clicarBotao = (page, texto, dentro = 'body') => page.evaluate((t, d) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase() === t.toUpperCase());
  if (!b || b.disabled) return false;
  b.click(); return true;
}, texto, dentro);
const doMenu = async (page, opl, texto) => {
  const abriu = await page.evaluate(o => { const b = document.querySelector(`button[aria-label="Mais ações da OP ${o}"]`); if (!b) return false; b.click(); return true; }, opl);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate(t => { const b = [...document.querySelectorAll('[role="menuitem"], .acn-menu button, .acn-menu-item')].find(x => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto);
};
/** Espera o papel `n` (janela nova) ter conteúdo e devolve o texto dele. */
const papel = async (t, n = 1) => {
  for (let i = 0; i < 60 && t.papeis.length < n; i++) await espera(150);
  const p = t.papeis[n - 1];
  if (!p) return '';
  for (let i = 0; i < 40; i++) {
    const texto = await p.evaluate(() => document.body ? document.body.innerText : '').catch(() => '');
    if (texto.trim()) return texto.replace(/[ \t]+/g, ' ');
    await espera(150);
  }
  return '';
};
const avisos = page => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ')));
const erros = [];

async function cenaABC() {
  console.log('A) marcar as OPs');
  estado.fila = TODAS; estado.locaisFalham = false;
  const t = await abrirTela('#/almoxarifado');
  const { page, browser } = t;
  page.on('pageerror', e => erros.push(e.message));
  try {
    confere('a fila tem a caixinha de cada linha e a do lote', !!(await caixa(page, `Marcar a OP ${OP_KIT.opl}`)) && !!(await caixa(page, 'Marcar as 2 unidades do lote A9821.2612')), await page.evaluate(() => [...document.querySelectorAll('input.acn-alm-marcar')].map(i => i.getAttribute('aria-label'))));
    confere('sem nada marcado não há barra', (await barra(page)) === null, await barra(page));
    await page.screenshot({ path: path.join(FOTOS, 'onda510-A0-fila.png') });
    await marcar(page, `Marcar a OP ${OP_KIT.opl}`);
    confere('uma marcada: a barra diz 1 OP', /^1 OP marcada /.test(await barra(page) || ''), await barra(page));
    confere('a caixinha do cabeçalho fica "algumas"', (await caixa(page, 'Marcar todas as OPs desta lista'))?.parcial === true, await caixa(page, 'Marcar todas as OPs desta lista'));
    await marcar(page, 'Marcar as 2 unidades do lote A9821.2612');
    confere('o lote marca as duas unidades: 3 OPs', /^3 OPs marcadas /.test(await barra(page) || ''), await barra(page));
    await page.evaluate(() => [...document.querySelectorAll('button')].find(x => /^Ver 2 unidades/.test(x.innerText.trim())).click()); await espera(400);
    confere('as unidades expandidas aparecem marcadas', (await caixa(page, `Marcar a OP ${OP_L1.opl}`))?.marcada && (await caixa(page, `Marcar a OP ${OP_L2.opl}`))?.marcada);
    await marcar(page, `Marcar a OP ${OP_L2.opl}`);
    confere('desmarcar uma unidade deixa o lote "algumas" e a barra em 2', (await caixa(page, 'Marcar as 2 unidades do lote A9821.2612'))?.parcial === true && /^2 OPs marcadas /.test(await barra(page) || ''), await barra(page));
    await marcar(page, `Marcar a OP ${OP_L2.opl}`);
    await page.screenshot({ path: path.join(FOTOS, 'onda510-A1-marcadas.png') });

    console.log('B) o papel da lista junta');
    confere('o botão "Imprimir lista" da barra abre a janela', await clicarBotao(page, 'Imprimir lista', '[data-teste="barra-marcadas"]'));
    const texto = await papel(t, 1);
    confere('o papel é a lista de 3 OPs, com os números', /Lista de separação — 3 OPs/.test(texto) && texto.includes('A9831.2612') && texto.includes('A9821.2612/01') && texto.includes('A9821.2612/02'), texto.slice(0, 400));
    const linhas = await t.papeis[0].evaluate(() => [...document.querySelectorAll('tbody tr')].map(tr => [...tr.cells].map(c => c.innerText.trim())));
    const por = nome => linhas.find(l => l[3] === nome) || [];
    confere('o cabo soma 13 m, já descontados os 2 separados na primeira OP', por('ZZ CABO 70MM')[4] === '13 m' && por('ZZ CABO 70MM')[5] === 'A9831.2612: 3 · 5 em cada: A9821.2612/01, A9821.2612/02', por('ZZ CABO 70MM'));
    confere('o parafuso soma 30 e vai 10 em cada', por('ZZ PARAFUSO M10')[4] === '30 un' && por('ZZ PARAFUSO M10')[5].startsWith('10 em cada'), por('ZZ PARAFUSO M10'));
    confere('o conector é só da primeira OP', por('ZZ CONECTOR X')[5] === 'A9831.2612: 4', por('ZZ CONECTOR X'));
    confere('a ordem é a das prateleiras: A-01, C-09 e o sem endereço no fim', linhas.map(l => l[3]).join('|') === 'ZZ PARAFUSO M10|ZZ CABO 70MM|ZZ CONECTOR X' && linhas[0][1] === 'A-01' && linhas[2][1] === '—', linhas.map(l => [l[1], l[3]]));
    confere('o papel avisa o que foi descontado', /Já descontado o que está salvo na separação de: A9831\.2612/.test(texto), texto.slice(0, 500));
    await t.papeis[0].setViewport({ width: 900, height: 700 }); await t.papeis[0].screenshot({ path: path.join(FOTOS, 'onda510-B1-lista-junta.png') });
    confere('marcar e imprimir não grava nada', t.gravacoes.filter(g => /\/rest\/v1\/(oples|estoque)/.test(g.url)).length === 0, t.gravacoes.map(g => g.metodo + ' ' + g.url.slice(-60)));
    confere('as marcas continuam depois de imprimir', /^3 OPs marcadas /.test(await barra(page) || ''));

    console.log('C) etiquetas e o menu da linha');
    confere('"Imprimir etiquetas" abre a janela', await clicarBotao(page, 'Imprimir etiquetas', '[data-teste="barra-marcadas"]'));
    const etq = await papel(t, 2);
    confere('saem 3 etiquetas, com OP, cliente, veículo, prazo e volume', (etq.match(/CAIXA DO KIT/g) || []).length === 3 && etq.includes('A9831.2612') && etq.includes('ZZTESTE Cliente') && etq.includes('ZZ HILUX · ZZZ1A23') && /Entrega: 30\/12\/2026/.test(etq) && /Volume _+ de _+/.test(etq), etq.slice(0, 400));
    await t.papeis[1].setViewport({ width: 800, height: 600 }); await t.papeis[1].screenshot({ path: path.join(FOTOS, 'onda510-C1-etiquetas.png') });

    confere('o menu da linha tem "Imprimir lista"', await doMenu(page, OP_KIT.opl, 'Imprimir lista'));
    const uma = await papel(t, 3);
    confere('a lista de UMA OP é a mesma do kiting (o planejado), com endereço e sem abrir a janela do kit', /Lista de separação — OP A9831\.2612/.test(uma) && /5 m/.test(uma) && /A-01/.test(uma) && !(await page.$('.acn-alm-kiting')), uma.slice(0, 400));
    confere('o menu da linha tem a etiqueta da caixa', await doMenu(page, OP_KIT.opl, 'Imprimir etiqueta da caixa'));
    confere('sai uma etiqueta só', ((await papel(t, 4)).match(/CAIXA DO KIT/g) || []).length === 1);
    confere('OP sem lista de material não oferece "Imprimir lista"', (await doMenu(page, OP_SEM.opl, 'Imprimir lista')) === false);
    await page.keyboard.press('Escape'); await espera(300);

    confere('"Limpar" tira todas as marcas', await clicarBotao(page, 'Limpar', '[data-teste="barra-marcadas"]') && (await barra(page)) === null);
    await marcar(page, 'Marcar todas as OPs desta lista');
    confere('o cabeçalho marca todas as 4', /^4 OPs marcadas /.test(await barra(page) || ''), await barra(page));
    await clicarBotao(page, 'Imprimir lista', '[data-teste="barra-marcadas"]');
    const todas = await papel(t, 5);
    confere('a OP sem lista é nomeada no papel', /Sem lista de material, não entram nesta lista: A9823\.2612/.test(todas), todas.slice(0, 600));
  } finally { await browser.close(); }
}

async function cenaD() {
  console.log('D) janela bloqueada e endereços não lidos');
  estado.fila = TODAS; estado.locaisFalham = true;
  const t = await abrirTela('#/almoxarifado');
  const { page, browser } = t;
  page.on('pageerror', e => erros.push(e.message));
  try {
    await marcar(page, `Marcar a OP ${OP_KIT.opl}`);
    await clicarBotao(page, 'Imprimir lista', '[data-teste="barra-marcadas"]');
    const texto = await papel(t, 1);
    confere('sem os endereços o papel sai mesmo assim e diz isso', /Lista de separação — 1 OP/.test(texto) && /endereços de prateleira não foram lidos/.test(texto) && !/C-09/.test(texto), texto.slice(0, 500));
    await espera(600);
    confere('a tela avisa em vermelho que não leu os endereços', (await avisos(page)).some(a => /não foi possível ler os endereços/i.test(a)), await avisos(page));
    await page.evaluate(() => { window.open = () => null; });
    await clicarBotao(page, 'Imprimir etiquetas', '[data-teste="barra-marcadas"]'); await espera(600);
    confere('janela bloqueada pelo navegador: aviso em vermelho', (await avisos(page)).some(a => /navegador bloqueou/i.test(a)), await avisos(page));
    await page.screenshot({ path: path.join(FOTOS, 'onda510-D1-avisos.png') });
  } finally { await browser.close(); estado.locaisFalham = false; }
}

async function cenaE() {
  console.log('E) Telecom e layout');
  estado.fila = [op(9, 'A9840.2612', { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', bom_itens: [CABO(1)], frete_responsavel: 'CIF' })];
  const tt = await abrirTela('#/telecom/separacao');
  try {
    const v = await tt.page.evaluate(() => ({ marcar: document.querySelectorAll('input.acn-alm-marcar').length, linha: [...document.querySelectorAll('tbody tr')].some(tr => tr.innerText.includes('A9840.2612')) }));
    // a linha tem de estar na tela: sem ela "nenhuma caixinha" não provaria nada
    confere('o Telecom tem a OP na fila e não ganha as caixinhas', v.linha && v.marcar === 0, v);
    confere('o menu da linha no Telecom abre, sem as duas impressões', (await doMenu(tt.page, 'A9840.2612', 'Ver detalhes')) === true);
    await tt.page.keyboard.press('Escape'); await espera(300);
    await clicarBotao(tt.page, 'Fechar'); await espera(400);
    confere('o Telecom não oferece imprimir lista nem etiqueta', (await doMenu(tt.page, 'A9840.2612', 'Imprimir lista')) === false && (await doMenu(tt.page, 'A9840.2612', 'Imprimir etiqueta da caixa')) === false);
  } finally { await tt.browser.close(); }

  estado.fila = TODAS;
  for (const [nome, largura, altura] of [['celular', 390, 844], ['tablet', 820, 1100]]) {
    const t = await abrirTela('#/almoxarifado', { largura, altura, toque: true });
    try {
      await marcar(t.page, `Marcar a OP ${OP_KIT.opl}`);
      const m = await t.page.evaluate(() => {
        const b = document.querySelector('[data-teste="barra-marcadas"]');
        const r = b ? b.getBoundingClientRect() : null;
        const botoes = b ? [...b.querySelectorAll('button')].map(x => x.getBoundingClientRect()) : [];
        return { largura: document.documentElement.clientWidth, rola: document.documentElement.scrollWidth, barra: r && { l: r.left, r: r.right }, fora: botoes.filter(x => x.right > window.innerWidth + 1 || x.left < -1).length, alt: botoes.map(x => Math.round(x.height)) };
      });
      confere(`layout ${nome}: a barra cabe na tela e os botões não vazam`, !!m.barra && m.barra.l >= -1 && m.barra.r <= m.largura + 1 && m.fora === 0, m);
      confere(`layout ${nome}: botões com alvo de toque de 32 px ou mais`, m.alt.every(h => h >= 32), m.alt);
      await t.page.screenshot({ path: path.join(FOTOS, `onda510-E-${nome}.png`) });
    } finally { await t.browser.close(); }
  }
}

(async () => {
  const so = process.env.SO ? process.env.SO.split(',') : null;
  try { if (!so || so.includes('ABC')) await cenaABC(); if (!so || so.includes('D')) await cenaD(); if (!so || so.includes('E')) await cenaE(); } catch (e) { falhas++; console.log('  ERRO', e.stack || e.message); }
  confere('sem erro de página', erros.length === 0, erros);
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
