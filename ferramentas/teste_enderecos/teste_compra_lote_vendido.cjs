// "Solicitar compra para o lote" (lista "OPs em aberto" do CRM) com "Sugerir pelo que foi vendido" (relato do Matheus em 10/12/2026: o botão não aparecia no lote).
// As OPs são INVENTADAS; o cadastro de itens é lido do banco real só para montar a lista; toda gravação é bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_compra_lote_vendido.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const VENDA = [
  { nome: 'SINALIZADOR SLIMLED4 G2 VERMELHO', quantidade: 2 },
  { nome: 'SIRENE D100S', quantidade: 1 },
  { nome: 'INSTALACAO DE KIT ADAPTACAO', quantidade: 1 },
];
const VENDA_B = [{ nome: 'SINALIZADOR SLIMLED4 G2 VERMELHO', quantidade: 4 }];
const op = (n, base, itens, extra = {}) => ({
  id: `aaaaaaaa-0000-4000-8000-0000000000${n}`, opl: base, cliente_nome: 'ZZTESTE Cliente', modelo: 'Duster', tipo_projeto: 'Adaptação',
  status_geral: 'Em Produção', data_entrada: '2026-12-01T12:00:00Z', fluxo_entrega: 'adaptacao_matriz', quantidade: 1, crm_oportunidade_id: null,
  _itens: itens, ...extra,
});
const OPS = [
  op('11', 'ZZ9001.2612/01', VENDA), op('12', 'ZZ9001.2612/02', VENDA), op('13', 'ZZ9001.2612/03', VENDA),
  op('21', 'ZZ9002.2612/01', VENDA), op('22', 'ZZ9002.2612/02', VENDA_B),
  op('31', 'ZZ9003.2612', VENDA),
  op('41', 'ZZ9004.2612/01', VENDA), op('42', 'ZZ9004.2612/02', VENDA),
];
const lidas = [];
let falharLeitura = false;
const simular = (url) => {
  if (url.includes('/rest/v1/oples?') && url.includes('pausa_comercial_em') && !url.includes('id=in.')) return { body: OPS.map(({ _itens, ...o }) => o) };
  if (url.includes('/rest/v1/oples?') && url.includes('select=id,itens_vendidos')) {
    const ids = (url.match(/id=in\.\(([^)]*)\)/) || [])[1] || '';
    lidas.push(ids);
    if (falharLeitura || ids.includes('000000000041')) return { status: 500, body: { message: 'leitura recusada (teste)' } };
    return { body: OPS.filter(o => ids.includes(o.id)).map(o => ({ id: o.id, itens_vendidos: o._itens })) };
  }
  return null;
};

async function abrirMenuDoLote(page, base, rotulo) {
  await page.evaluate((b) => {
    const tr = [...document.querySelectorAll('tr')].find(t => t.innerText.includes(b) && t.querySelector('[aria-label="Mais ações deste lote"]'));
    tr.querySelector('[aria-label="Mais ações deste lote"]').click();
  }, base); await espera(500);
  await page.evaluate((r) => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item')].find(b => b.innerText.trim() === r).click(), rotulo); await espera(1200);
}
const estado = (page) => page.evaluate(() => {
  const j = document.querySelector('.acn-compra-jan');
  if (!j) return null;
  const caixa = [...j.querySelectorAll('.acn-sco-lote input[type=checkbox]')][0];
  return {
    texto: j.innerText.replace(/\s+/g, ' '),
    temBotao: [...j.querySelectorAll('button')].some(b => b.innerText.includes('Sugerir pelo que foi vendido')),
    marcada: caixa ? caixa.checked : null,
    aviso: (j.querySelector('.acn-sco-sugerir') || {}).innerText || '',
    nomes: [...j.querySelectorAll('input')].map(i => i.value).filter(v => /SLIMLED4|D100S|INSTALACAO/i.test(v)),
  };
});
const sugerir = async (page) => { await page.evaluate(() => [...document.querySelectorAll('.acn-compra-jan button')].find(b => b.innerText.includes('Sugerir pelo que foi vendido')).click()); await espera(5000); };
const fechar = async (page) => { await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-compra-jan button')].find(x => /Cancelar|Fechar/.test(x.innerText)); if (b) b.click(); }); await espera(600); };

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, simular });
  const { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('ZZ9001.2612'), { timeout: 60000 }); await espera(1500);

    // 1) lote com as unidades iguais: lista por veículo e a caixa "vale para o lote inteiro" marcada sozinha
    await abrirMenuDoLote(page, 'ZZ9001.2612', 'Solicitar compra para o lote');
    let e = await estado(page);
    confere(e && e.temBotao, 'o lote tem "Sugerir pelo que foi vendido"', e && e.texto.slice(0, 200));
    confere(e && e.marcada === false && e.texto.includes('3 veículos'), 'a caixa do lote existe e começa desmarcada', e && e.marcada);
    confere(lidas.length === 0, 'abrir a janela não lê a venda (só no clique)', lidas);
    await sugerir(page);
    e = await estado(page);
    confere(lidas.some(l => ['11', '12', '13'].every(n => l.includes('0000000000' + n))), 'lê a venda das 3 unidades', lidas);
    confere(e.nomes.some(n => /SLIMLED4/.test(n)) && e.nomes.some(n => /D100S/.test(n)), 'a lista recebe os itens vendidos', e.nomes);
    confere(!e.nomes.some(n => /INSTALACAO/.test(n)), 'o serviço de instalação fica de fora', e.nomes);
    confere(e.marcada === true && e.aviso.includes('marquei'), 'marca "vale para o lote inteiro" e avisa', [e.marcada, e.aviso]);
    confere(e.texto.includes('2 por veículo') && e.texto.includes('6 no pedido'), 'a prévia mostra 2 por veículo → 6 no pedido', e.texto.slice(0, 600));
    await page.screenshot({ path: path.join(FOTOS, 'compra-lote-1.png') });
    await fechar(page);

    // 2) lote com vendas diferentes: a lista é a soma e a caixa não é marcada
    lidas.length = 0;
    await abrirMenuDoLote(page, 'ZZ9002.2612', 'Solicitar compra para o lote');
    await sugerir(page);
    e = await estado(page);
    confere(e.marcada === false && e.aviso.includes('vendas diferentes'), 'vendas diferentes: não marca e avisa que é a soma', [e.marcada, e.aviso]);
    const qtdSlim = await page.evaluate(() => {
      const linhas = [...document.querySelectorAll('.acn-compra-jan input')];
      const i = linhas.findIndex(x => /SLIMLED4/.test(x.value));
      return linhas.slice(i + 1, i + 4).map(x => x.value);
    });
    confere(qtdSlim.includes('6'), 'a soma das duas unidades dá 6 Slimled4 (2 + 4)', qtdSlim);
    await fechar(page);

    // 3) leitura recusada vira erro, nunca "nada vendido"
    await abrirMenuDoLote(page, 'ZZ9004.2612', 'Solicitar compra para o lote');
    await sugerir(page);
    e = await estado(page);
    confere(/Não foi possível montar a lista/.test(e.aviso) && e.nomes.length === 0, 'leitura recusada avisa e não monta nada', e.aviso);
    await fechar(page);

    // 4) OP avulsa da lista também tem o botão
    lidas.length = 0;
    await page.evaluate(() => {
      const tr = [...document.querySelectorAll('tr')].find(t => t.innerText.includes('ZZ9003.2612') && t.querySelector('[aria-label*="Mais ações"]'));
      tr.querySelector('[aria-label*="Mais ações"]').click();
    }); await espera(500);
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item')].find(b => b.innerText.trim() === 'Solicitar compra').click()); await espera(1200);
    e = await estado(page);
    confere(e && e.temBotao && e.marcada === null, 'a OP avulsa tem o botão e não tem a caixa do lote', e && [e.temBotao, e.marcada]);
    await sugerir(page);
    e = await estado(page);
    confere(lidas.length === 1 && e.nomes.some(n => /SLIMLED4/.test(n)), 'a OP avulsa sugere pela própria venda', [lidas, e.nomes]);
    await fechar(page);

    const reais = gravacoes.filter(g => !/\/rpc\/(ver_como_encerrar|ops_excluidas_para_o_comercial)/.test(g.url));
    confere(reais.length === 0, 'nada foi gravado (as duas leituras por função que o teste bloqueia não contam)', reais.map(g => g.metodo + ' ' + g.url.slice(0, 80)));
  } catch (err) { falhas++; console.log('ERRO', err && err.stack || err); }
  finally { await browser.close(); console.log(`ok ${ok}, falhas ${falhas}`); process.exit(falhas ? 1 : 0); }
})();
