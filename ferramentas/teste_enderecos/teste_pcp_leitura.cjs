// A leitura leve do PCP (Onda 1.4 do PLANO_PCP.md, 15/12/2026), com OPs INVENTADAS (SEM_BANCO=1) e gravações barradas. Espera duas batidas de 1 minuto (leva ~2 min 30 s).
// 1) a primeira leitura pede a impressão digital e baixa as OPs pelo id (nunca a fila inteira); os blocos de baixo ficam fora da OP encerrada e as devoluções só das OPs da triagem;
// 2) sem mudança, a batida seguinte não baixa OP nenhuma;
// 3) com uma OP mudada e uma nova, baixa só as duas, atualiza a mudada, deixa a nova de fora com "1 OP nova" e "Atualizar a lista" a põe.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_leitura.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_bom: null, bom_itens: [], itens_vendidos: [],
  almox_horas_na_fila: 0, data_chegada_pcp: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z' };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, data_prevista_entrega: '2027-01-15', ...extra });
const OP1 = op(21), OP2 = op(22), OP3 = op(23);
let linhas = [OP1, OP2];                 // o "banco"
const marca = new Map([[OP1.id, 'a'], [OP2.id, 'a'], [OP3.id, 'a']]);

const registro = [];   // os pedidos desta tela, em ordem
const idsDaUrl = (u) => ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
const simular = (url, r) => {
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) { registro.push({ tipo: 'marcas', url, corpo: r.postData() || '' }); return { body: linhas.map((o) => ({ id: o.id, marca: marca.get(o.id) })) }; }
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/select=\*/.test(url) && /id=in\./.test(url)) { const ids = idsDaUrl(url); registro.push({ tipo: 'baixar', ids }); return { body: linhas.filter((o) => ids.includes(o.id)) }; }
    if (/select=\*/.test(url) && /status_geral=in\./.test(url)) { registro.push({ tipo: 'inteira', url }); return { body: linhas }; }
    if (/status_almox=in\./.test(url) && !/select=\*/.test(url)) registro.push({ tipo: 'falta', url });
    if (/serralheria_status=in\./.test(url)) registro.push({ tipo: 'serralheria', url });
    return { body: objeto(r.headers()) ? null : [] };
  }
  if (/\/rest\/v1\/op_devolucoes\?/.test(url)) { registro.push({ tipo: 'devolucoes', url }); return { body: [] }; }
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};
const desde = (i, tipo) => registro.slice(i).filter((x) => x.tipo === tipo);
const nasLinhas = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].map((tr) => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()));

async function esperarBatida(deQuantas) {
  const ate = Date.now() + 90000;
  while (Date.now() < ate && registro.filter((x) => x.tipo === 'marcas').length < deQuantas) await espera(1000);
  await espera(2500);
}

(async () => {
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, largura: 1600 });
  await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
  await espera(2000);

  console.log('\n1) a primeira leitura');
  confere('pediu a impressão digital da triagem', desde(0, 'marcas').length >= 1 && /"p_status":\["Em Espera PCP","Aguardando Almox"/.test(desde(0, 'marcas')[0].corpo), desde(0, 'marcas').map((x) => x.corpo));
  confere('baixou as duas OPs pelo id, nunca a fila inteira', desde(0, 'baixar').some((b) => b.ids.length === 2) && desde(0, 'inteira').length === 0, registro.map((x) => x.tipo));
  confere('os blocos de baixo pedem só OP viva', desde(0, 'falta').every((x) => /status_geral=not\.in/.test(x.url)) && desde(0, 'serralheria').every((x) => /status_geral=not\.in/.test(x.url)) && desde(0, 'falta').length > 0);
  confere('as devoluções só das OPs da triagem', desde(0, 'devolucoes').length > 0 && desde(0, 'devolucoes').every((x) => x.url.includes(OP1.id) && x.url.includes(OP2.id)), desde(0, 'devolucoes').map((x) => x.url));
  confere('as duas OPs na tela', (await nasLinhas(page)).length === 2, await nasLinhas(page));

  console.log('\n2) um minuto depois, sem mudança');
  const i2 = registro.length, n2 = registro.filter((x) => x.tipo === 'marcas').length;
  await esperarBatida(n2 + 1);
  confere('pediu a impressão digital de novo', desde(i2, 'marcas').length >= 1, desde(i2, 'marcas').length);
  confere('e não baixou OP nenhuma', desde(i2, 'baixar').length === 0 && desde(i2, 'inteira').length === 0, registro.slice(i2).map((x) => x.tipo));

  console.log('\n3) uma OP mudou e chegou uma nova');
  linhas = [{ ...OP1, cliente_nome: 'ZZ Cliente MUDOU' }, OP2, OP3];
  marca.set(OP1.id, 'b');
  const i3 = registro.length, n3 = registro.filter((x) => x.tipo === 'marcas').length;
  await esperarBatida(n3 + 1);
  const baixadas = desde(i3, 'baixar').flatMap((b) => b.ids).sort();
  confere('baixou só a mudada e a nova', JSON.stringify(baixadas) === JSON.stringify([OP1.id, OP3.id].sort()), baixadas);
  const texto = await page.evaluate(() => document.querySelector('#pcp-bloco-triagem').innerText);
  confere('a mudada se atualizou', texto.includes('ZZ Cliente MUDOU'), texto.slice(0, 300));
  confere('a nova não empurrou a lista, e o aviso diz', !(await nasLinhas(page)).includes(OP3.opl) && /1 OP nova na triagem \(ZZ23\)/.test(texto), await nasLinhas(page));
  await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem button')].find((b) => b.innerText.trim() === 'Atualizar a lista')?.click());
  await espera(2500);
  confere('"Atualizar a lista" põe a nova', (await nasLinhas(page)).includes(OP3.opl), await nasLinhas(page));
  confere('nada gravado além da rotina do login', gravacoes.filter((g) => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map((g) => g.url));
  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
