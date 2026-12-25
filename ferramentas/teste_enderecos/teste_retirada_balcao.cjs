// Retirada de balcão (Almoxarifado 5.7, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_retirada_balcao.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ITEM = { id: uuid(700), codigo: 'ZZ700', nome: 'ZZ FITA ISOLANTE', unidade: 'UN', estoque_atual: 10, estoque_minimo: null, estoque_ideal: null, ativo: true, controla_estoque: true };
const PESSOAS = [{ id: uuid(711), nome: 'ZZ SERRALHEIRO', cargo: 'Serralheiro' }, { id: uuid(712), nome: 'ZZ VENDEDOR', cargo: 'Vendas' }, { id: uuid(713), nome: 'ZZ SEM SETOR', cargo: null }];
const DEPARTAMENTOS = [{ id: uuid(721), nome: 'SERRALHERIA', nome_norm: 'serralheria', ordem: 1 }, { id: uuid(722), nome: 'COMERCIAL', nome_norm: 'comercial', ordem: 2 }];
const VINCULOS = [{ funcionario_id: PESSOAS[0].id, departamento_id: DEPARTAMENTOS[0].id }, { funcionario_id: PESSOAS[1].id, departamento_id: DEPARTAMENTOS[1].id }];
const centro = (n, codigo, nome) => ({ id: uuid(n), codigo, nome, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null });
const CENTROS = [centro(731, 'PROD-006', 'ZZ TELECOM'), centro(732, 'PROD-008.01', 'ZZ SERRALHERIA'), centro(733, 'PROD-008.05', 'ZZ USO GERAL')];

const estado = { semRh: false };
const simular = (url) => {
  if (/\/rest\/v1\/cadastro_itens\?/.test(url) && /controla_estoque=eq\.true/.test(url)) return { body: [ITEM] };
  if (/\/rest\/v1\/rh_funcionarios_basico\?/.test(url)) return estado.semRh ? { status: 500, body: { message: 'falha simulada do RH' } } : { body: PESSOAS };
  if (/\/rest\/v1\/rh_departamentos\?/.test(url)) return { body: DEPARTAMENTOS };
  if (/\/rest\/v1\/rh_funcionario_departamentos\?/.test(url)) return { body: VINCULOS };
  if (/\/rest\/v1\/centros_custo\?/.test(url)) return { body: CENTROS };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/rpc\/estoque_movimentar/.test(url)) return { body: { ok: true, saldo_depois: 8, negativo: false } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const CAIXA = '[data-teste=retirada]';
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
/** abre o n-ésimo campo de busca da janela e escolhe a opção cujo texto contém `texto` */
async function escolher(page, rotuloDoCampo, texto) {
  const aberto = await page.evaluate((c, r) => {
    const botoes = [...document.querySelectorAll(c + ' .acn-selbusca-btn')];
    const alvo = botoes.find(b => (b.closest('[data-linha-retirada]') ? 'item' : (b.closest('[data-bloco]').querySelector('.acn-ajuda') ? 'destino' : 'pessoa')) === r);
    if (!alvo) return false;
    alvo.click(); return true;
  }, CAIXA, rotuloDoCampo);
  if (!aberto) throw new Error('campo de busca não achado: ' + rotuloDoCampo);
  await page.waitForSelector('.acn-selbusca-lista .acn-selbusca-op', { timeout: 8000 });
  const opcao = await page.evaluateHandle((t) => [...document.querySelectorAll('.acn-selbusca-op')].find(o => o.innerText.includes(t)), texto);
  await opcao.asElement().click();
  await espera(350);
}
const campos = (page) => page.evaluate((c) => ({
  textos: [...document.querySelectorAll(c + ' .acn-selbusca-btn')].map(b => b.innerText.trim()),
  ajuda: document.querySelector(c + ' [data-bloco=destino] .acn-ajuda')?.innerText || '',
  chips: [...document.querySelectorAll(c + ' [data-bloco=destino] .acn-chips button')].map(b => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')),
}), CAIXA);
const movimentos = (g) => g.filter(x => /rpc\/estoque_movimentar/.test(x.url)).map(x => JSON.parse(x.corpo));
const abrirJanela = async (t) => {
  await t.page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4000);
  if (!await clicar(t.page, '.acn-main', 'Registrar retirada')) throw new Error('não achei o botão da retirada');
  await t.page.waitForSelector(CAIXA + ' .acn-selbusca-btn', { timeout: 15000 }); await espera(1500);
};

async function principal() {
  console.log('1) Retirada com pessoa do RH e destino sugerido');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await abrirJanela(t);
    let c = await campos(page);
    confere('o destino é obrigatório: só "Centro de custo" e "Uma OP", sem "Uso geral"', c.chips.join() === 'Centro de custo*,Uma OP', c.chips);
    confere('sem pessoa, o centro não vem preenchido e a tela explica', /procure o centro/i.test(c.textos.join('|')) && /vem pelo setor/.test(c.ajuda), c);
    await escolher(page, 'pessoa', 'ZZ SERRALHEIRO');
    c = await campos(page);
    confere('o centro vem do setor da pessoa', c.textos.some(x => x.includes('PROD-008.01')) && /Sugerido pelo setor/.test(c.ajuda), c);
    await escolher(page, 'pessoa', 'ZZ VENDEDOR');
    c = await campos(page);
    confere('setor sem centro próprio: uso geral, e diz isso', c.textos.some(x => x.includes('PROD-008.05')) && /não tem setor com centro próprio/.test(c.ajuda), c);
    await escolher(page, 'destino', 'ZZ TELECOM');
    await escolher(page, 'pessoa', 'ZZ SERRALHEIRO');
    c = await campos(page);
    confere('o centro escolhido à mão não é trocado quando muda a pessoa', c.textos.some(x => x.includes('PROD-006')), c);
    await escolher(page, 'item', 'ZZ FITA');
    await page.type(CAIXA + ' .acn-estq-qtd', '2');
    await page.screenshot({ path: path.join(FOTOS, 'retirada-1.png') });
    // 14/12/2026: "clicar fora fecha toda janela" (JanelaFecharFora.ts): com algo preenchido, tem de perguntar antes
    await page.mouse.click(5, 5); await espera(700);
    confere('clicar fora com a retirada preenchida pergunta antes e não perde nada', !!(await page.$(CAIXA)) && /sem salvar/i.test(await page.evaluate(() => document.querySelector('.acn-dialogo')?.innerText || '')));
    await clicar(page, '.acn-dialogo', 'Continuar na janela'); await espera(500);
    await clicar(page, CAIXA, 'Conferir e registrar'); await page.waitForSelector('[data-teste=retirada-conferir]', { timeout: 8000 });
    const conf = await page.evaluate(() => document.querySelector('[data-teste=retirada-resumo]').innerText.replace(/\s+/g, ' '));
    confere('a confirmação diz quem e para onde', /ZZ SERRALHEIRO · para PROD-006 · ZZ TELECOM/.test(conf), conf);
    confere('nada é gravado antes de confirmar', movimentos(gravacoes).length === 0);
    await clicar(page, '[data-teste=retirada-conferir]', 'Confirmar baixa'); await espera(2000);
    const m = movimentos(gravacoes);
    confere('grava a retirada com o nome da lista e o centro de custo', m.length === 1 && m[0].p_retirado_por_nome === 'ZZ SERRALHEIRO' && m[0].p_vinculo_tipo === 'centro_custo' && m[0].p_vinculo_id === CENTROS[0].id && m[0].p_quantidade === 2 && /PROD-006/.test(m[0].p_vinculo_descricao), m);
    confere('a janela fecha', !(await page.$(CAIXA)));

    console.log('2) Gente de fora, e o que falta');
    gravacoes.length = 0;
    await clicar(page, '.acn-main', 'Registrar retirada'); await page.waitForSelector(CAIXA + ' .acn-selbusca-btn', { timeout: 15000 }); await espera(1500);
    await escolher(page, 'pessoa', 'Outra pessoa');
    await page.type(CAIXA + ' input[aria-label="Nome de quem levou"]', '  ZZ Motorista  ');
    await espera(500);
    c = await campos(page);
    confere('"Outra pessoa" abre o campo do nome e sugere uso geral', c.textos.some(x => x.includes('PROD-008.05')), c);
    await escolher(page, 'item', 'ZZ FITA');
    await page.type(CAIXA + ' .acn-estq-qtd', '1');
    await clicar(page, CAIXA + ' [data-bloco=destino] .acn-chips', 'Uma OP'); await espera(800);
    await limparAlertas(page);
    await clicar(page, CAIXA, 'Conferir e registrar'); await espera(900);
    const alertas = await page.evaluate(() => sessionStorage.getItem('__alertas') || '');
    confere('destino "Uma OP" sem escolher a OP não passa', /Escolha a OP/.test(alertas) && !(await page.$('[data-teste=retirada-conferir]')), alertas);
    await clicar(page, CAIXA + ' [data-bloco=destino] .acn-chips', 'Centro de custo'); await espera(500);
    await clicar(page, CAIXA, 'Conferir e registrar'); await page.waitForSelector('[data-teste=retirada-conferir]', { timeout: 8000 });
    await clicar(page, '[data-teste=retirada-conferir]', 'Confirmar baixa'); await espera(2000);
    const m2 = movimentos(gravacoes);
    confere('grava o nome digitado, sem os espaços das pontas', m2.length === 1 && m2[0].p_retirado_por_nome === 'ZZ Motorista' && m2[0].p_vinculo_id === CENTROS[2].id, m2);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function semRh() {
  console.log('3) A lista do RH não vem');
  estado.semRh = true;
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  try {
    await abrirJanela(t);
    const texto = await t.page.evaluate((c) => document.querySelector(c).innerText, CAIXA);
    confere('diz que a lista não veio e deixa digitar', /lista do RH não veio/.test(texto) && !!(await t.page.$(CAIXA + ' input[aria-label="Nome de quem levou"]')), texto.slice(0, 300));
    await t.page.type(CAIXA + ' input[aria-label="Nome de quem levou"]', 'ZZ Alguem'); await espera(600);
    const c = await campos(t.page);
    confere('e o destino continua sugerido (uso geral)', c.textos.some(x => x.includes('PROD-008.05')), c);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); estado.semRh = false; }
}

async function celular() {
  console.log('4) Celular');
  const t = await abrir({ largura: 375, altura: 740, toque: true, simular, escritaSimulada });
  try {
    await abrirJanela(t);
    await escolher(t.page, 'pessoa', 'ZZ SERRALHEIRO');
    const m = await t.page.evaluate((c) => {
      const j = document.querySelector(c), r = j.getBoundingClientRect();
      const fora = [...j.querySelectorAll('button, input, .acn-ajuda, label')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => e.tagName + ' ' + (e.innerText || e.placeholder || '').slice(0, 30));
      return { l: Math.round(r.left), d: Math.round(r.right), rola: j.scrollWidth - j.clientWidth, fora };
    }, CAIXA);
    confere('a janela cabe no celular', m.l >= 0 && m.d <= 375 && m.rola <= 1 && m.fora.length === 0, m);
    await t.page.screenshot({ path: path.join(FOTOS, 'retirada-2-celular.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

(async () => {
  await principal();
  await semRh();
  await celular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
