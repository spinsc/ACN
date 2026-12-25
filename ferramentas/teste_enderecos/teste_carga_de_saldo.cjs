// Carga do saldo por planilha na tela (14/12/2026), com itens INVENTADOS e toda gravação bloqueada (nada chega ao banco).
// 1) baixar o modelo; 2) colar, conferir e gravar; 3) o banco recusa; 4) enviar .xlsx e .csv; 5) leitura do cadastro que falha; 6) celular.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_carga_de_saldo.cjs [pasta das fotos]
const os = require('os');
const fs = require('fs');
const path = require('path');
const XLSX = require(path.join(__dirname, '../../node_modules/xlsx'));
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const item = (n, extra = {}) => ({ id: uuid(800 + n), codigo: 'ZZ' + n, nome: 'ZZ ITEM ' + n, unidade: 'UN', categoria: null, ativo: true, controla_estoque: true, estoque_atual: 10, estoque_minimo: 1, estoque_ideal: 5,
  local_estoque: null, tem_inacabado: false, estoque_inacabado: 0, eh_conjunto_instalacao: false, categoria_estoque_id: null, origem_producao: 'externa', setor_fabricante: null, ...extra });
const ITENS = [item(1, { local_estoque: 'B-2' }), item(2, { controla_estoque: false, estoque_atual: 0 }), item(3, { local_estoque: 'A-1', unidade: 'MT' }), item(4)];
const CONTROLADOS = ITENS.filter(i => i.controla_estoque);

let lerFalha = false, bancoRecusa = false;
const leituras = { controlados: 0 };
const simular = (url, r) => {
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/codigo=in\./.test(url)) return lerFalha ? { status: 500, body: { message: 'falha inventada' } } : { body: ITENS.filter(i => new RegExp(`[(,"]${i.codigo}[),"]`).test(url)) };
    if (/controla_estoque=eq\.true/.test(url)) { leituras.controlados++; return { body: CONTROLADOS }; }
  }
  if (/\/rest\/v1\/oples\?/.test(url)) return { body: objeto(r.headers()) ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/rpc\/estoque_carregar_saldo/.test(url)) {
    if (bancoRecusa) return { status: 400, body: { code: 'CS004', message: 'O saldo do item ZZ1 (ZZ ITEM 1) mudou depois da conferência. Confira a planilha de novo.' } };
    const linhas = JSON.parse(corpo).p_linhas;
    return { body: { ok: true, linhas: linhas.map((l, i) => ({ item_id: l.item_id, saldo_anterior: l.saldo_visto, saldo_depois: l.quantidade, entrou: l.item_id === uuid(802), no_minimo: i === 0 })) } };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const rpcs = (g) => g.filter(x => /rpc\/estoque_carregar_saldo/.test(x.url)).map(x => JSON.parse(x.corpo));
const outrasGravacoes = (g) => g.filter(x => /\/rest\/v1\/(cadastro_itens|estoque_movimentos|pcp_pedidos_compra|almoxarifado)/.test(x.url));
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const textoDaJanela = (page) => page.evaluate(() => document.querySelector('.acn-carga-jan')?.innerText.replace(/\s+/g, ' ') || '');
const tabelas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-carga-jan table')].map(t => [...t.querySelectorAll('tbody tr')].map(tr => [...tr.cells].map(c => c.innerText.trim()))));
const resumo = (page) => page.evaluate(() => document.querySelector('.acn-carga-resumo')?.innerText.replace(/\s+/g, ' ') || '');
const colar = async (page, texto) => {
  await page.evaluate(() => { const t = document.querySelector('#carga-texto'); t.focus(); t.select(); });
  await page.evaluate((v) => { const t = document.querySelector('#carga-texto'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, v); t.dispatchEvent(new Event('input', { bubbles: true })); }, texto);
  await espera(200);
  return clicar(page, '.acn-carga-jan', 'Conferir o que colei');
};
const abrirJanela = async (page) => { await clicar(page, '.acn-main', 'Carregar planilha'); await page.waitForSelector('.acn-carga-jan', { timeout: 8000 }); await espera(300); };
const fecharJanela = async (page) => { await page.evaluate(() => document.querySelector('.acn-carga-jan .acn-fechar').click()); await espera(300); };
// guarda o arquivo que o sistema mandaria baixar
const capturarDownload = (page) => page.evaluate(() => { window.__baixado = null; const orig = URL.createObjectURL; URL.createObjectURL = (b) => { window.__baixado = b; return orig.call(URL, b); }; });
const lerDownload = async (page) => {
  await page.waitForFunction(() => !!window.__baixado, { timeout: 15000 });
  const b64 = await page.evaluate(async () => { const u = new Uint8Array(await window.__baixado.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); window.__baixado = null; return btoa(s); });
  const wb = XLSX.read(Buffer.from(b64, 'base64'), { type: 'buffer' });
  return Object.fromEntries(wb.SheetNames.map(n => [n, XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' })]));
};

const COLADO = 'Código\tQuantidade contada\tLocal\tUnidade\nZZ1\t12\t\tUN\nZZ2\t3\tc-9\t\nZZ3\t\t\tMT\nZZ4\t1\t\tMT\nZZ999\t2\t\t\nZZ4\t\t\t';

async function computador() {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste=tabela-estoque]', { timeout: 30000 }); await espera(1500);
    await capturarDownload(page);

    console.log('1) Modelo');
    confere('o painel tem o botão "Carregar planilha"', await clicar(page, '.acn-main', 'Carregar planilha'));
    await page.waitForSelector('.acn-carga-jan', { timeout: 8000 });
    confere('abre a janela e diz que a quantidade contada substitui o saldo', /substitui o saldo/.test(await textoDaJanela(page)));
    await clicar(page, '.acn-carga-jan', 'Baixar o modelo');
    const modelo = (await lerDownload(page))['Contagem'];
    confere('o modelo tem os títulos', modelo[0].join('|') === 'Código|Item|Unidade|Local|Quantidade contada', modelo[0]);
    confere('traz os controlados na ordem do endereço, com a quantidade em branco', modelo.slice(1).map(l => l[0]).join() === 'ZZ3,ZZ1,ZZ4' && modelo.slice(1).every(l => l[4] === ''), modelo.slice(1));

    console.log('2) Colar, conferir e gravar');
    gravacoes.length = 0;
    confere('confere o que foi colado', await colar(page, COLADO));
    await page.waitForSelector('.acn-carga-resumo', { timeout: 10000 }); await espera(300);
    const r = await resumo(page);
    confere('resumo: 2 para gravar, 1 entra no controle, 2 com problema, 2 sem quantidade', /2 para gravar/.test(r) && /1 entra no controle/.test(r) && /1 endereço novo/.test(r) && /2 com problema/.test(r) && /2 sem quantidade/.test(r), r);
    let [problemas, prontas] = await tabelas(page);
    confere('unidade diferente e código desconhecido aparecem com o motivo', problemas.length === 2 && /Unidade diferente/.test(problemas[0][3]) && problemas[1][1] === 'ZZ999' && /não encontrado/.test(problemas[1][3]), problemas);
    confere('mostra saldo, contado, diferença e endereço', prontas.length === 2 && prontas[0][1] === '10 UN' && prontas[0][2] === '12' && prontas[0][3] === '+2' && prontas[0][4] === 'B-2' && prontas[1][4] === 'C-9' && /entra no controle/.test(prontas[1][5]), prontas);
    confere('o problema sai em vermelho (a mesma cor do aviso)', await page.evaluate(() => { const cor = (e) => getComputedStyle(e).color; const [r, g, b] = cor(document.querySelector('.acn-carga-jan td.acn-carga-ruim')).match(/\d+/g).map(Number); return r > 140 && g < 80 && b < 80; }));
    confere('nada foi gravado na conferência', rpcs(gravacoes).length === 0);
    await page.screenshot({ path: path.join(FOTOS, 'carga-1-conferencia.png') });

    await clicar(page, '.acn-carga-jan', 'Gravar');
    await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
    const pergunta = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText);
    confere('pergunta antes e diz que as linhas com problema ficam de fora', /substitui|no lugar do saldo/.test(pergunta) && /de fora/.test(pergunta), pergunta);
    await clicar(page, '.acn-dialogo', 'Cancelar'); await espera(500);
    confere('cancelar não grava', rpcs(gravacoes).length === 0);

    const antes = leituras.controlados;
    await clicar(page, '.acn-carga-jan', 'Gravar');
    await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click());
    await page.waitForSelector('.acn-carga-resultado', { timeout: 10000 }); await espera(800);
    const envios = rpcs(gravacoes);
    confere('uma chamada só ao banco', envios.length === 1, envios);
    const p = envios[0]?.p_linhas || [];
    const de = (n) => p.find(l => l.item_id === uuid(800 + n));
    confere('leva o saldo visto e o endereço só quando veio', de(1)?.quantidade === 12 && de(1)?.saldo_visto === 10 && de(1)?.local === null && de(2)?.local === 'C-9' && de(2)?.quantidade === 3, p);
    confere('em branco e com problema não vão', !de(3) && !p.some(l => l.quantidade === null), p);
    confere('quem gravou vai junto', !!envios[0]?.p_criado_por_nome, envios[0]);
    confere('não mexe em cadastro, extrato nem pede compra por fora', outrasGravacoes(gravacoes).length === 0, outrasGravacoes(gravacoes));
    const fim = await textoDaJanela(page);
    confere('o resultado diz quantos, quem entrou no controle e o mínimo', /Saldo gravado para/.test(fim) && /entrou no controle/.test(fim) && /Nada foi pedido sozinho/.test(fim), fim);
    confere('a lista do estoque é relida', leituras.controlados > antes, [antes, leituras.controlados]);
    confere('depois de gravar não há como gravar de novo', !(await clicar(page, '.acn-carga-jan .acn-modal-rodape', 'Gravar ')));
    await capturarDownload(page);
    await clicar(page, '.acn-carga-jan', 'Baixar o relatório');
    const rel = await lerDownload(page);
    confere('o relatório traz a gravação e os problemas', rel['Gravação']?.length === p.length + 1 && rel['Com problema']?.length === 3 && rel['Gravação'].slice(1).every(l => /gravado/.test(l[8]) && !/NÃO/.test(l[8])), rel);
    await page.screenshot({ path: path.join(FOTOS, 'carga-2-gravado.png') });
    await fecharJanela(page);

    console.log('3) O banco recusa');
    bancoRecusa = true; gravacoes.length = 0;
    await abrirJanela(page);
    await colar(page, 'Código\tQuantidade\nZZ1\t12');
    await page.waitForSelector('.acn-carga-resumo', { timeout: 10000 });
    await clicar(page, '.acn-carga-jan', 'Gravar');
    await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click());
    await page.waitForSelector('.acn-carga-resultado', { timeout: 10000 }); await espera(300);
    confere('diz que nada foi gravado e o motivo, em vermelho', await page.evaluate(() => { const f = document.querySelector('.acn-carga-resultado').closest('.acn-faixa'); return f.classList.contains('tom-erro') && /Nada foi gravado/.test(f.innerText) && /mudou depois da conferência/.test(f.innerText); }));
    bancoRecusa = false;
    await fecharJanela(page);

    console.log('4) Arquivos');
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'carga-'));
    const arqX = path.join(pasta, 'contagem.xlsx');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Código', 'Item', 'Unidade', 'Local', 'Quantidade contada'], ['ZZ1', 'x', 'UN', 'B-2', 15], ['ZZ3', 'y', 'MT', 'A-1', 2.5], ['ZZ4', 'z', 'UN', '', 0]]), 'Contagem');
    fs.writeFileSync(arqX, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
    const arqC = path.join(pasta, 'contagem.csv');
    fs.writeFileSync(arqC, Buffer.from('Código;Quantidade contada;Local\r\nZZ1;1.000;galpão 2\r\n', 'latin1'));

    await abrirJanela(page);
    await (await page.$('#carga-arquivo')).uploadFile(arqX);
    await page.waitForSelector('.acn-carga-resumo', { timeout: 20000 }); await espera(300);
    let [linhas] = await tabelas(page);
    confere('.xlsx: três linhas, com 2,5 e zero valendo', linhas.length === 3 && linhas.some(l => l[2] === '2,5') && linhas.some(l => l[2] === '0' && l[3] === '-10'), linhas);
    await clicar(page, '.acn-carga-jan', 'Trocar a planilha'); await espera(300);
    await (await page.$('#carga-arquivo')).uploadFile(arqC);
    await page.waitForSelector('.acn-carga-resumo', { timeout: 20000 }); await espera(300);
    [linhas] = await tabelas(page);
    confere('.csv do Excel brasileiro: acento certo e "1.000" é mil', linhas.length === 1 && linhas[0][2] === '1.000' && linhas[0][4] === 'GALPÃO 2', linhas);
    await fecharJanela(page);

    console.log('5) Cadastro que não se lê');
    lerFalha = true;
    await abrirJanela(page);
    await colar(page, 'Código\tQuantidade\nZZ1\t12'); await espera(3500);
    const f = await textoDaJanela(page);
    confere('diz que não leu o cadastro e não monta conferência', /Não foi possível ler o cadastro/.test(f) && !(await page.$('.acn-carga-resumo')) && !/não encontrado/.test(f), f);
    lerFalha = false;
    await colar(page, 'Item\tQuantidade\tLocal\tOutro\nx\t1\t2\t3'); await espera(800);
    confere('planilha sem os títulos certos é recusada com a explicação', /linha de títulos/.test(await textoDaJanela(page)));
    await fecharJanela(page);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
    fs.rmSync(pasta, { recursive: true, force: true });
  } finally { await browser.close(); }
}

async function celular() {
  console.log('6) Celular');
  const t = await abrir({ largura: 375, altura: 740, toque: true, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste=tabela-estoque]', { timeout: 30000 }); await espera(1500);
    await abrirJanela(page);
    await colar(page, COLADO); await page.waitForSelector('.acn-carga-resumo', { timeout: 10000 }); await espera(800);
    const m = await page.evaluate(() => {
      const j = document.querySelector('.acn-carga-jan'), r = j.getBoundingClientRect(), c = j.querySelector('.acn-modal-corpo');
      const fora = [...j.querySelectorAll('button, td, .acn-carga-resumo span')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => e.innerText.slice(0, 40));
      const rod = j.querySelector('.acn-modal-rodape').getBoundingClientRect();
      return { l: Math.round(r.left), d: Math.round(r.right), baixo: Math.round(rod.bottom), alto: innerHeight, corpo: c.scrollWidth - c.clientWidth, fora };
    });
    confere('a janela cabe no celular, sem nada vazando para o lado', m.l >= 0 && m.d <= 375 && m.corpo <= 1 && m.fora.length === 0, m);
    confere('o rodapé com o botão de gravar fica à vista', m.baixo <= m.alto, m);
    await page.screenshot({ path: path.join(FOTOS, 'carga-3-celular.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  await computador();
  await celular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
