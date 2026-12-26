// Sobra de OP cancelada ou devolvida na aba "A conferir" do Almoxarifado (5.11, 16/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. a lista aparece com a situação de cada OP e o número na aba; a excluída não vira link; a janela vem com tudo o que foi baixado
//   B. campo vazio e mais que o baixado são recusados; desistir da pergunta não grava; devolver grava o que foi digitado, uma vez só (clique duplo), e a lista é relida
//   C. a devolvida pode "ficar guardada" (lista vazia) e a cancelada diz "Nada voltou"
//   D. a OP que voltou a andar: a janela fecha com o aviso e a lista é relida
//   E. leitura que falha vira faixa vermelha e "!" na aba, nunca "nada a conferir"
//   F. clicar fora depois de digitar pergunta (sem "Salvar e fechar"); o extrato chama a entrada de "voltou do kit"
//   G. o Telecom não lê; celular
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_sobra_de_op.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };

const CABO = uuid(801), LUVA = uuid(802);
const itens = () => [{ item_id: CABO, codigo: '123', nome: 'ZZ CABO', unidade: 'M', quantidade: 2.5 }, { item_id: LUVA, codigo: '456', nome: 'ZZ LUVA', unidade: 'PAR', quantidade: 4 }];
const TODAS = () => [
  { opl_id: uuid(901), opl: 'A9901.2612', cliente: 'ZZ UM', status: 'Cancelado', excluida: false, itens: itens() },
  { opl_id: uuid(902), opl: 'A9902.2612', cliente: 'ZZ DOIS', status: 'Devolvida PCP', excluida: false, itens: itens() },
  { opl_id: uuid(903), opl: 'A9903.2612', cliente: 'ZZ TRES', status: 'Cancelado', excluida: true, itens: itens().slice(0, 1) },
];
const estado = { ops: TODAS(), falha: false, reler: false, leituras: 0, decisoes: [] };
const simular = (url) => {
  const u = desc(url);
  if (/\/rest\/v1\/rpc\/estoque_sobras_de_op/.test(u)) { estado.leituras++; return estado.falha ? { status: 500, body: { message: 'falha simulada' } } : { body: { ok: true, ops: estado.ops } }; }
  if (/\/rest\/v1\/estoque_movimentos\?/.test(u) && !/motivo=eq\./.test(u)) return { body: [{ id: uuid(950), item_id: CABO, item_nome: 'ZZ CABO', tipo: 'entrada', motivo: 'kiting', quantidade: 2.5, saldo_depois: 12, vinculo_descricao: 'OP A9901.2612', criado_em: new Date().toISOString() }] };
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /controla_estoque=eq\.true/.test(u)) return { body: [{ id: CABO, codigo: '123', nome: 'ZZ CABO', unidade: 'M', estoque_atual: 12, controla_estoque: true, estoque_minimo: null, estoque_ideal: null, local_estoque: null }] };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/rpc\/estoque_sobra_decidir/.test(url)) {
    const c = JSON.parse(corpo || '{}'); estado.decisoes.push(c);
    if (estado.reler) return { body: { erro: 'A OP A9901.2612 voltou a andar (Em Espera PCP). A lista foi atualizada.', reler: true } };
    estado.ops = estado.ops.filter((o) => o.opl_id !== c.p_opl_id);
    return { body: { ok: true, devolvidos: c.p_devolver } };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const PAINEL = '[data-painel="sobras"]', JAN = '.acn-sobra-jan';
const texto = (page, s) => page.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ') : null; }, s);
const abaConferir = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-almx .acn-vn-abas button')].find((x) => x.innerText.includes('A conferir')); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
const conferir = (page, opl) => page.evaluate((s, o) => { const d = [...document.querySelectorAll(s + ' .acn-alm-pend')].find((x) => x.innerText.includes(o)); const b = d && [...d.querySelectorAll('button')].find((y) => /CONFERIR O QUE VOLTOU/i.test(y.innerText)); if (!b) return false; b.click(); return true; }, PAINEL, opl);
const botao = (page, re) => page.evaluate((j, s) => { const b = [...document.querySelectorAll(j + ' button')].find((x) => new RegExp(s).test(x.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; }, JAN, re);
const campo = async (page, nome, valor) => {
  const sel = `${JAN} input[aria-label="Quanto voltou de ${nome}"]`;
  await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor !== '') await page.type(sel, valor);
};
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
// o botão de confirmar é o que não é o de desistir (a pergunta que fala em coisa definitiva o pinta de vermelho)
const confirmarDialogo = async (page) => { await page.evaluate(() => document.querySelector('.acn-dialogo .acn-dialogo-btn:not(.secundario)').click()); await espera(2500); };
const desistirDialogo = async (page) => { await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].find((x) => /Cancelar|Não/i.test(x.innerText)); if (b) b.click(); }); await espera(600); };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')).join(' | '));
const abrirTela = async (page, rota = '#/almoxarifado/conferir') => { await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000); };

async function principal() {
  console.log('A) A lista');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await abrirTela(page);
    const p = await texto(page, PAINEL);
    confere('as três OPs com material baixado aparecem, com a situação', /Material de OP cancelada ou devolvida \(3\)/.test(p || '') && /A9901\.2612 Cancelada/.test(p) && /A9902\.2612 Devolvida ao PCP/.test(p) && /A9903\.2612 Excluída/.test(p), p);
    confere('com o que está baixado de cada uma', /2,5 M ZZ CABO · 4 PAR ZZ LUVA/.test(p), p);
    confere('o número na aba conta as três', /A conferir 3$/.test(await abaConferir(page)), await abaConferir(page));
    const links = await page.evaluate((s) => [...document.querySelectorAll(s + ' .acn-alm-pend-titulo')].map((d) => [d.innerText.includes('A9903'), !!d.querySelector('button, a')]), PAINEL);
    confere('a excluída não vira link (ela não abre); as outras viram', links.every(([excl, temLink]) => excl !== temLink), links);
    await page.screenshot({ path: path.join(FOTOS, 'sobra-1-lista.png') });

    console.log('B) Devolver');
    confere('a janela abre', await conferir(page, 'A9901.2612'));
    await page.waitForSelector(JAN, { timeout: 8000 }); await espera(500);
    const valores = await page.evaluate((j) => [...document.querySelectorAll(j + ' input')].map((i) => i.value), JAN);
    confere('vem com tudo o que foi baixado, com vírgula', valores.join('|') === '2,5|4', valores);
    await campo(page, 'ZZ CABO', '');
    await botao(page, '^Devolver ao estoque$'); await espera(600);
    confere('campo vazio é recusado, sem perguntar nem gravar', /Informe quanto voltou de ZZ CABO/.test(await texto(page, JAN)) && !(await dialogo(page)) && estado.decisoes.length === 0, await texto(page, JAN));
    await campo(page, 'ZZ CABO', '3');
    await botao(page, '^Devolver ao estoque$'); await espera(600);
    confere('mais que o baixado é recusado', /só há 2,5 M baixado/.test(await texto(page, JAN)) && estado.decisoes.length === 0, await texto(page, JAN));
    await campo(page, 'ZZ CABO', '1,5'); await campo(page, 'ZZ LUVA', '0');
    await botao(page, '^Devolver ao estoque$'); await espera(700);
    const q = await dialogo(page);
    confere('pergunta antes, dizendo o que entra e o que acontece com o resto', /OP A9901\.2612/.test(q || '') && /1,5 M ZZ CABO/.test(q) && !/LUVA/.test(q) && /fica como usado/.test(q), q);
    await desistirDialogo(page);
    confere('desistir não grava e a janela continua com o digitado', estado.decisoes.length === 0 && !!(await page.$(JAN)) && await page.evaluate((j) => document.querySelector(j + ' input').value, JAN) === '1,5');
    // clique duplo: uma pergunta e uma gravação
    await page.evaluate((j) => { const b = [...document.querySelectorAll(j + ' button')].find((x) => x.innerText.trim() === 'Devolver ao estoque'); b.click(); b.click(); }, JAN);
    await espera(700);
    const nDialogos = await page.evaluate(() => document.querySelectorAll('.acn-dialogo').length);
    const leiturasAntes = estado.leituras;
    await confirmarDialogo(page);
    confere('clique duplo: uma pergunta só e uma gravação só', nDialogos === 1 && estado.decisoes.length === 1, { nDialogos, n: estado.decisoes.length });
    const d = estado.decisoes[0] || {};
    confere('grava a OP e só o que voltou, com quem conferiu', d.p_opl_id === TODAS()[0].opl_id && JSON.stringify(d.p_devolver) === JSON.stringify([{ item_id: CABO, quantidade: 1.5 }]) && !!d.p_por_nome, d);
    confere('a janela fecha, o aviso diz o que houve e a lista é relida', !(await page.$(JAN)) && /Devolvido ao estoque \(OP A9901\.2612\)/.test(await avisos(page)) && estado.leituras > leiturasAntes && !/A9901/.test(await texto(page, PAINEL)), { av: await avisos(page), p: await texto(page, PAINEL) });

    console.log('C) Ficar guardado e nada voltou');
    await conferir(page, 'A9902.2612'); await page.waitForSelector(JAN, { timeout: 8000 }); await espera(400);
    await botao(page, '^Fica guardado com a OP$'); await espera(700);
    confere('a devolvida pergunta "fica guardado com ela"', /fica guardado com ela/.test((await dialogo(page)) || ''), await dialogo(page));
    await confirmarDialogo(page);
    confere('grava a lista vazia', estado.decisoes.length === 2 && Array.isArray(estado.decisoes[1].p_devolver) && estado.decisoes[1].p_devolver.length === 0, estado.decisoes[1]);
    await conferir(page, 'A9903.2612'); await page.waitForSelector(JAN, { timeout: 8000 }); await espera(400);
    const botoes = await page.evaluate((j) => [...document.querySelectorAll(j + ' .acn-modal-rodape button')].map((b) => b.innerText.trim()), JAN);
    confere('a cancelada (ou excluída) oferece "Nada voltou", e não "guardar"', botoes.includes('Nada voltou') && !botoes.some((b) => /guardado/.test(b)), botoes);
    await botao(page, '^Cancelar$'); await espera(500);
    confere('Cancelar fecha sem gravar', !(await page.$(JAN)) && estado.decisoes.length === 2);

    console.log('D) A OP voltou a andar');
    estado.reler = true; const antesD = estado.leituras;
    await conferir(page, 'A9903.2612'); await page.waitForSelector(JAN, { timeout: 8000 }); await espera(400);
    await botao(page, '^Nada voltou$'); await espera(700); await confirmarDialogo(page);
    confere('a janela fecha, o aviso vermelho diz o motivo e a lista é relida', !(await page.$(JAN)) && /voltou a andar/.test(await avisos(page)) && estado.leituras > antesD, await avisos(page));
    estado.reler = false;

    console.log('F) Clicar fora e o extrato');
    await conferir(page, 'A9903.2612'); await page.waitForSelector(JAN, { timeout: 8000 }); await espera(400);
    await campo(page, 'ZZ CABO', '1');
    await page.mouse.click(5, 450); await espera(900);
    const s = await dialogo(page);
    confere('clicar fora depois de digitar pergunta, sem oferecer "Salvar e fechar"', !!s && /Fechar sem salvar/.test(s) && !/Salvar e fechar/.test(s), s);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button')].find((x) => /Fechar sem salvar/.test(x.innerText)); if (b) b.click(); }); await espera(600);
    await abrirTela(page, '#/almoxarifado/estoque');
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Últimos movimentos/i.test(x.innerText)); if (b) b.click(); }); await espera(700);
    const ext = await page.evaluate(() => { const tb = document.querySelector('[data-teste=extrato] table'); return tb ? tb.innerText.replace(/\s+/g, ' ') : null; });
    confere('o extrato chama a entrada de "voltou do kit"', /voltou do kit — OP A9901\.2612/.test(ext || '') && !/kiting —/.test(ext), ext);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function falha() {
  console.log('E) Leitura que falha');
  estado.ops = TODAS(); estado.falha = true;
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await abrirTela(page);
    const corpo = await page.evaluate(() => document.body.innerText);
    confere('faixa vermelha que diz que não deu para ler', /Não foi possível ler o material de OPs canceladas ou devolvidas/.test(corpo) && !/Nada esperando conferência agora/.test(corpo), corpo.slice(0, 200));
    confere('e a aba mostra "!"', /A conferir !$/.test(await abaConferir(page)), await abaConferir(page));
    estado.falha = false;
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Tentar de novo' && x.getClientRects().length); if (b) b.click(); }); await espera(2500);
    confere('"Tentar de novo" lê e mostra', /\(3\)/.test((await texto(page, PAINEL)) || ''), await texto(page, PAINEL));
    estado.ops = [];
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    confere('sem nada a conferir, diz isso e não mostra o quadro', /Nada esperando conferência agora/.test(await page.evaluate(() => document.body.innerText)) && !(await page.$(PAINEL)));
    estado.ops = TODAS();
  } finally { await browser.close(); }
}

async function telecomECelular() {
  console.log('G) Telecom e celular');
  estado.ops = TODAS();
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  try {
    estado.leituras = 0;
    await abrirTela(t.page, '#/telecom/separacao');
    confere('o Telecom não lê nem mostra o quadro', estado.leituras === 0 && !(await t.page.$(PAINEL)), estado.leituras);
  } finally { await t.browser.close(); }
  const m = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada });
  try {
    await abrirTela(m.page);
    await conferir(m.page, 'A9901.2612'); await m.page.waitForSelector(JAN, { timeout: 8000 }); await espera(800);
    const c = await m.page.evaluate((s) => { const x = document.querySelector(s); const r = x.getBoundingClientRect(); return { larg: window.innerWidth, esq: Math.round(r.left), dir: Math.round(r.right), doc: document.documentElement.scrollWidth, fora: [...x.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1 && !e.closest('.acn-rolagem')).length }; }, JAN);
    confere('a janela cabe no celular', c.esq >= 0 && c.dir <= c.larg + 1 && c.fora === 0 && c.doc <= c.larg + 1, c);
    await m.page.screenshot({ path: path.join(FOTOS, 'sobra-2-celular.png') });
    confere('sem erro de página', m.falhasDePagina.length === 0, m.falhasDePagina);
  } finally { await m.browser.close(); }
}

(async () => {
  const so = (process.env.SO || 'A,E,G').split(',');
  if (so.includes('A')) await principal();
  if (so.includes('E')) await falha();
  if (so.includes('G')) await telecomECelular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
