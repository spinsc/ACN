// Endereço de prateleira na tela (14/12/2026), com OP e itens INVENTADOS e toda gravação bloqueada (nada chega ao banco):
// 1) a conferência do kit mostra o endereço de cada item e a lista impressa sai na ordem do caminho;
// 2) a aba Estoque tem a coluna Local, grava o que se anota (Enter), desiste com Esc e filtra pela prateleira;
// 3) a ficha do item (cadastro) tem o campo e o manda na gravação.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_local_estoque.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const [IA, IB, IC] = [uuid(901), uuid(902), uuid(903)];
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null };
const OP = { ...base, id: uuid(61), opl: 'A9961.2612', opl_norm: 'a9961.2612', bom_itens: [
  { item_id: IA, nome: 'ZZ PARAFUSO', codigo: 'ZZ1', unidade: 'UN', quantidade: 4 },
  { item_id: IB, nome: 'ZZ SIRENE', codigo: 'ZZ2', unidade: 'UN', quantidade: 1 },
  { item_id: IC, nome: 'ZZ CHICOTE', codigo: 'ZZ3', unidade: 'UN', quantidade: 1 },
] };
const controlado = (id, codigo, nome, local) => ({ id, codigo, nome, unidade: 'UN', estoque_atual: 10, estoque_minimo: 1, estoque_ideal: 5, ativo: true, origem_producao: 'externa', setor_fabricante: null,
  tem_inacabado: false, estoque_inacabado: 0, inacabado_minimo: null, inacabado_ideal: null, servico_acabamento: null, servico_bruto: null, categoria_estoque_id: null, local_estoque: local });
const CONTROLADOS = [controlado(IA, 'ZZ1', 'ZZ PARAFUSO', 'A-10'), controlado(IB, 'ZZ2', 'ZZ SIRENE', 'A-2'), controlado(IC, 'ZZ3', 'ZZ CHICOTE', null),
  // o campo de filtro só aparece com mais de 6 itens
  ...[4, 5, 6, 7].map(n => controlado(uuid(900 + n), 'ZZ' + n, 'ZZ OUTRO ' + n, null))];

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null/.test(url)) return { body: [] };
    if (url.includes(`id=eq.${OP.id}`)) return { body: obj ? OP : [OP] };
    if (/status_geral=in\./.test(url)) return { body: [OP] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/select=id,local_estoque&/.test(url)) return { body: CONTROLADOS.filter(c => c.local_estoque && url.includes(c.id)).map(c => ({ id: c.id, local_estoque: c.local_estoque })) };
    if (/controla_estoque=eq\.true/.test(url)) return { body: CONTROLADOS };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/cadastro_itens\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const patches = (g) => g.filter(x => x.metodo === 'PATCH' && /\/rest\/v1\/cadastro_itens\?/.test(x.url)).map(x => JSON.parse(x.corpo));
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const linhaDoEstoque = (page, nome) => page.evaluate((n) => {
  const tr = [...document.querySelectorAll('[data-teste=tabela-estoque] tbody tr[data-item]')].find(x => x.innerText.includes(n));
  return tr ? tr.cells[2].innerText.trim() : null;
}, nome);

async function conferencia() {
  console.log('1) Conferência do kit e lista impressa');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    confere('abre o kit da OP inventada', await clicar(page, '.acn-main', 'KITING 100%'));
    await page.waitForSelector('.acn-alm-kiting .acn-local-selo', { timeout: 20000 }); await espera(500);
    const selos = await page.evaluate(() => [...document.querySelectorAll('.acn-alm-kiting tbody tr')].map(tr => [tr.cells[1]?.innerText || '', tr.querySelector('.acn-local-selo')?.innerText.trim() || '']).filter(x => x[0]));
    const de = (n) => (selos.find(s => s[0].includes(n)) || [])[1];
    confere('cada item mostra o seu endereço; o que não tem não mostra nada', de('ZZ PARAFUSO') === 'A-10' && de('ZZ SIRENE') === 'A-2' && de('ZZ CHICOTE') === '', selos);
    await page.evaluate(() => { window.__impresso = ''; window.open = () => ({ document: { write: (h) => { window.__impresso += h; }, close() {} }, focus() {} }); });
    confere('imprime a lista', await clicar(page, '.acn-alm-kiting', 'Imprimir lista'));
    const html = await page.evaluate(() => window.__impresso);
    const nomes = [...html.matchAll(/<td class="nome">(ZZ [A-Z]+)/g)].map(m => m[1]);
    confere('a lista sai na ordem do caminho (A-2, A-10, e sem endereço no fim)', nomes.join() === 'ZZ SIRENE,ZZ PARAFUSO,ZZ CHICOTE', nomes);
    confere('com a coluna Local', html.includes('<th>Local</th>') && html.includes('<td class="loc">A-2</td>'));
    await page.screenshot({ path: path.join(FOTOS, 'local-1-kit.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function estoque() {
  console.log('2) Aba Estoque');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('[data-teste=tabela-estoque]', { timeout: 20000 }); await espera(1500);
    confere('a tabela tem a coluna Local', await page.evaluate(() => [...document.querySelectorAll('[data-teste=tabela-estoque] thead th')].map(th => th.innerText.trim().toUpperCase())[2] === 'LOCAL'));
    confere('mostra o que está anotado', (await linhaDoEstoque(page, 'ZZ PARAFUSO')) === 'A-10' && (await linhaDoEstoque(page, 'ZZ CHICOTE')) === 'anotar', [await linhaDoEstoque(page, 'ZZ PARAFUSO'), await linhaDoEstoque(page, 'ZZ CHICOTE')]);

    const abrirCampo = (nome) => page.evaluate((n) => [...document.querySelectorAll('[data-teste=tabela-estoque] tbody tr[data-item]')].find(x => x.innerText.includes(n)).cells[2].querySelector('button').click(), nome);
    gravacoes.length = 0;
    await abrirCampo('ZZ CHICOTE'); await page.waitForSelector('.acn-local-inp', { timeout: 5000 });
    await page.type('.acn-local-inp', 'b-7'); await page.keyboard.press('Enter'); await espera(1500);
    let p = patches(gravacoes);
    confere('Enter grava uma vez, em maiúsculas', p.length === 1 && p[0].local_estoque === 'B-7', p);
    confere('e a tabela passa a mostrar o endereço', (await linhaDoEstoque(page, 'ZZ CHICOTE')) === 'B-7', await linhaDoEstoque(page, 'ZZ CHICOTE'));

    gravacoes.length = 0;
    await abrirCampo('ZZ SIRENE'); await page.waitForSelector('.acn-local-inp', { timeout: 5000 });
    await page.type('.acn-local-inp', 'XYZ'); await page.keyboard.press('Escape'); await espera(800);
    confere('Esc desiste sem gravar', patches(gravacoes).length === 0 && (await linhaDoEstoque(page, 'ZZ SIRENE')) === 'A-2', patches(gravacoes));

    gravacoes.length = 0;
    await abrirCampo('ZZ PARAFUSO'); await page.waitForSelector('.acn-local-inp', { timeout: 5000 });
    await page.evaluate(() => document.querySelector('.acn-local-inp').blur()); await espera(800);
    confere('sair do campo sem mudar não grava nada', patches(gravacoes).length === 0, patches(gravacoes));

    await page.type('[data-busca-estoque]', 'b-7'); await espera(500);
    confere('filtrar pelo endereço lista a prateleira', await page.evaluate(() => [...document.querySelectorAll('[data-teste=tabela-estoque] tbody tr[data-item]')].map(r => r.cells[1].innerText.trim()).join() === 'ZZ CHICOTE'));
    await page.screenshot({ path: path.join(FOTOS, 'local-2-estoque.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function ficha() {
  console.log('3) Ficha do item');
  const t = await abrir({ largura: 1366, altura: 900, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/cadastro-itens', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-cit-b.acn-cit-ed', { timeout: 40000 });
    await page.evaluate(() => document.querySelector('.acn-cit-b.acn-cit-ed').click());
    await page.waitForSelector('input[aria-label="Local na prateleira"]', { timeout: 20000 });
    confere('a ficha tem o campo "Local na prateleira"', true);
    await page.click('input[aria-label="Local na prateleira"]', { clickCount: 3 }); await page.type('input[aria-label="Local na prateleira"]', 'c-1');
    gravacoes.length = 0;
    confere('salva a ficha', await clicar(page, 'body', 'Salvar Alterações'));
    await espera(2500);
    const p = patches(gravacoes).filter(x => 'local_estoque' in x);
    confere('a gravação leva o endereço em maiúsculas', p.length === 1 && p[0].local_estoque === 'C-1', patches(gravacoes).map(x => x.local_estoque));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  await conferencia();
  await estoque();
  await ficha();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
