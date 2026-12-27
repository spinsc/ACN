// PCP 5.2 (D11, 16/12/2026): a prévia do "Liberar kiting" no navegador. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_previa_kiting.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const SIRENE = uuid(71), CHICOTE = uuid(72), BRACO = uuid(73), VEIC = uuid(74);
const linha = (item_id, nome, quantidade) => ({ item_id, nome, codigo: '', unidade: 'UN', quantidade });
const OP1 = { id: uuid(75), opl: 'ZZ75', opl_norm: 'zz75', cliente_nome: 'ZZ Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP',
  veiculo_id: VEIC, data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: 'BOM Liberado', data_liberacao_bom: '2026-12-15T12:00:00Z', itens_vendidos: [],
  bom_itens: [linha(SIRENE, 'ZZ SIRENE', 2), linha(CHICOTE, 'ZZ CHICOTE', 1), linha(BRACO, 'ZZ BRACO', 1)] };

let recusarDemandas = false, reservado = false;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const CAD = [
  { id: SIRENE, nome: 'ZZ SIRENE', controla_estoque: true, tem_inacabado: false, origem_producao: 'comprada', setor_fabricante: null },
  { id: CHICOTE, nome: 'ZZ CHICOTE', controla_estoque: true, tem_inacabado: false, origem_producao: 'interna', setor_fabricante: 'Chicotes' },
  { id: BRACO, nome: 'ZZ BRACO', controla_estoque: false, tem_inacabado: false, origem_producao: 'interna', setor_fabricante: 'Serralheria' },
];
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: ids.includes(OP1.id) ? [OP1] : [] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: [OP1] };
    if (u.includes('id=eq.' + OP1.id)) return { body: obj ? OP1 : [OP1] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    const um = CAD.find((i) => u.includes('id=eq.' + i.id));
    if (um) return { body: obj ? { ...um, codigo: '', unidade: 'UN' } : [um] };
    if (/ativo=eq\.false/.test(u) || /eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [] };
    if (/origem_producao=eq\.interna/.test(u)) return { body: CAD.filter((i) => i.origem_producao === 'interna' && u.includes(i.id)) };
    if (/select=id,nome,controla_estoque/.test(u)) return { body: CAD.filter((i) => u.includes(i.id)) };
    return { body: obj ? null : [] };
  }
  // depois que a reserva foi gravada (simulada), a visão do estoque passa a mostrá-la
  if (/\/rest\/v1\/vw_estoque_disponivel\?/.test(url) && reservado) return { body: [{ item_id: SIRENE, nome: 'ZZ SIRENE', estoque_atual: 0, reservado: 2, estoque_minimo: null, estoque_ideal: null }] };
  if (/\/rest\/v1\/vw_estoque_disponivel\?/.test(url)) return { body: [{ item_id: SIRENE, estoque_atual: 0, reservado: 0, estoque_minimo: null, estoque_ideal: null }, { item_id: CHICOTE, estoque_atual: 0, reservado: 0, estoque_minimo: null, estoque_ideal: null }] };
  if (/\/rest\/v1\/demandas_avulsas\?/.test(url) && /setor=in\./.test(u)) {
    if (recusarDemandas) return { status: 500, body: { message: 'ZZ leitura recusada' } };
    return { body: [{ titulo: 'Serralheria — ZZ75', setor: 'Serralheria', vinculos: [{ tipo: 'op', id: OP1.id }], itens: [{ item_id: BRACO }] }] };
  }
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};

const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/estoque_reservas/.test(url) && metodo === 'POST') reservado = true;
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: [{ id: OP1.id }] };
  if (/\/rest\/v1\/pcp_pedidos_compra/.test(url) && metodo === 'POST') return { status: 201, body: { id: uuid(79), numero_pedido: 'PC-99999' } };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const textoDa = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText || '', sel);

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirJanela = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody button')].some((b) => b.innerText.trim() === 'Liberar kiting'), { timeout: 30000 }); await espera(1000);
    await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody button')].find((b) => b.innerText.trim() === 'Liberar kiting').click());
    await page.waitForSelector('.acn-pcp-kiting', { timeout: 20000 }); await espera(3000);
  };

  console.log('\n1) a prévia na janela do kiting');
  await abrirJanela();
  const previa = await textoDa(page, '[data-teste="previa-do-kiting"]');
  confere('diz quantos pedidos e quantos "OP parada"', /abre 2 pedido\(s\) sozinho — 1 como "OP parada"/i.test(previa), previa);
  confere('a sirene é compra para a OP, com o selo', /OP parada\s*2 × ZZ SIRENE — compra para ZZ75/i.test(previa), previa);
  confere('o chicote é fabricação do setor, sem o selo', /\n1 × ZZ CHICOTE — fabricação \(Chicotes\) para ZZ75/.test('\n' + previa.split('\n').find((l) => l.includes('CHICOTE'))), previa);
  const janela = await textoDa(page, '.acn-pcp-kiting');
  confere('na lista do fabricado, o chicote diz que o sistema já vai pedir', /ZZ CHICOTE[^\n]*[\s\S]{0,80}o sistema já vai pedir: não precisa marcar/i.test(janela), janela);
  confere('e o braço diz que já tem demanda aberta', /ZZ BRACO[^\n]*[\s\S]{0,80}já tem demanda aberta: Serralheria — ZZ75/i.test(janela), janela);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'previa_1.png') });
  const escritas = gravacoes.filter((g) => g.metodo !== 'GET' && g.metodo !== 'HEAD' && !/\/rpc\//.test(g.url));
  confere('só abrir a janela não grava nada', escritas.length === 0, escritas.map((g) => g.metodo + ' ' + g.url));

  console.log('\n2) leitura recusada é dita, em vermelho, e a janela continua usável');
  recusarDemandas = true;
  await abrirJanela();
  const txt = await textoDa(page, '.acn-pcp-kiting');
  confere('diz que não conseguiu conferir', /Não foi possível conferir o que o kiting vai pedir sozinho \(ZZ leitura recusada\)/.test(txt), txt);
  confere('e não diz que nada vai ser pedido', !(await page.$('[data-teste="previa-do-kiting"]')));
  confere('o botão de liberar segue ligado', await page.evaluate(() => [...document.querySelectorAll('.acn-pcp-kiting button')].some((b) => b.innerText.includes('Liberar kiting') && !b.disabled)));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'previa_2_erro.png') });

  console.log('\n3) ao liberar: o pedido automático leva a OP e o prazo; a demanda marcada sai com prazo e prioridade');
  recusarDemandas = false;
  await abrirJanela();
  await page.evaluate(() => [...document.querySelectorAll('.acn-pcp-kiting button')].find((b) => /Todos de Chicotes/.test(b.innerText)).click()); await espera(600);
  const antes = gravacoes.length;
  await page.evaluate(() => [...document.querySelectorAll('.acn-pcp-kiting button')].find((b) => /Liberar kiting e abrir demandas/.test(b.innerText)).click()); await espera(5000);
  const feitas = gravacoes.slice(antes).filter((g) => g.metodo === 'POST');
  const corpo = (re) => feitas.filter((g) => re.test(g.url)).map((g) => String(g.corpo || g.body || ''));
  const compra = corpo(/pcp_pedidos_compra(\?|$)/)[0] || '';
  confere('o pedido automático leva a OP', /"opl":"ZZ75"/.test(compra), compra || feitas.map((g) => g.url));
  confere('o prazo da OP', /"prazo_entrega":"2027-01-15"/.test(compra), compra);
  confere('e a "OP parada"', /OP parada/.test(compra), compra);
  const demanda = corpo(/demandas_avulsas/)[0] || '';
  confere('a demanda de chicote sai com o prazo da OP e prioridade Alta', /"prioridade":"Alta"/.test(demanda) && /"prazo":"2027-01-15T15:00:00/.test(demanda), demanda);

  confere('sem erro de tela', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
