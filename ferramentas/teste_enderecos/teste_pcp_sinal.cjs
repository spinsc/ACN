// Onda 3 do PCP, 3.1 e 3.2 (16/12/2026): o sinal da estrutura do carro na triagem e na lista de OPs do Comercial, e a leitura que falha. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_sinal.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const CONJ = uuid(61), SIRENE = uuid(62), PARAF = uuid(63), BARRA = uuid(67), VEIC = uuid(65), VEIC2 = uuid(68), PERG = uuid(69), OPC1 = uuid(70), OPC2 = uuid(71);
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC,
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, data_liberacao_bom: null, bom_itens: [] };
const item = (id, nome, quantidade = 1) => ({ item_id: id, nome, quantidade });
const CONJUNTO = item(CONJ, 'CONJUNTO ELETRICO'), SIR = item(SIRENE, 'ZZ SIRENE'), BAR = item(BARRA, 'ZZ BARRA');
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const TODAS = [
  op(51, { itens_vendidos: [CONJUNTO, SIR, BAR] }),                                  // item nunca adaptado + pergunta
  op(52, { veiculo_id: VEIC2, itens_vendidos: [CONJUNTO, SIR] }),                     // carro sem estrutura
  op(53, { tipo_projeto: 'Radio', veiculo_id: null, itens_vendidos: [CONJUNTO, SIR] }),   // Rádio sem veículo: sem sinal
  op(54, { itens_vendidos: [SIR] }),                                                  // venda sem Conjunto: sem sinal
  op(55, { veiculo_id: null, itens_vendidos: [CONJUNTO, SIR] }),                      // sem veículo do catálogo
  op(58, { veiculo_id: VEIC2, status_geral: 'Aguardando Almox', status_bom: 'BOM Liberado', itens_vendidos: [CONJUNTO, SIR] }),   // já passou do PCP: sem sinal
  op(60, { id: uuid(60), opl: 'ZZ60/01', opl_norm: 'zz60/01', veiculo_id: VEIC2, itens_vendidos: [CONJUNTO, SIR] }),
  op(61, { id: uuid(72), opl: 'ZZ60/02', opl_norm: 'zz60/02', veiculo_id: VEIC2, itens_vendidos: [CONJUNTO, SIR] }),
];

let quebrarMaterial = false;
let leiturasDeMaterial = 0;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)).map((o) => (/select=id,itens_vendidos/.test(u) ? { id: o.id, itens_vendidos: o.itens_vendidos } : o)) };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: TODAS };
    if (/status_geral=not\.in\./.test(u)) return { body: TODAS.map((o) => { const { itens_vendidos, ...resto } = o; return resto; }) };   // a lista do Comercial não traz os itens
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [{ id: CONJ, codigo: '1687', nome: 'CONJUNTO ELETRICO' }] };
    if (/select=id,categoria/.test(u)) return { body: [{ id: CONJ, categoria: 'CONJUNTO' }, { id: SIRENE, categoria: 'SIRENE' }, { id: BARRA, categoria: 'BARRA' }] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/veiculos\?/.test(url)) {   // a leitura de UM veículo (maybeSingle) só pode devolver um
    const um = (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1];
    const lista = [VEIC, VEIC2].filter((id) => !um || id === um).map((id) => ({ id, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }));
    return { body: obj ? lista[0] || null : lista };
  }
  if (/\/rest\/v1\/veiculo_item_materiais\?/.test(url)) {
    leiturasDeMaterial++;
    if (quebrarMaterial) return { status: 500, body: { message: 'leitura de teste que falha' } };
    if (u.includes(VEIC2)) return { body: [] };
    if (/select=item_id&/.test(u)) return { body: u.includes(SIRENE) ? [{ item_id: SIRENE }] : [] };
    return { body: [{ id: uuid(66), veiculo_id: VEIC, item_id: SIRENE, material_item_id: PARAF, quantidade: 4, acao: 'adicionar', opcao_id: null, multiplicar_pergunta_id: null,
      material: { id: PARAF, codigo: 'ZZ1', nome: 'ZZ PARAFUSO', unidade: 'UN', controla_estoque: false } }] };
  }
  if (/\/rest\/v1\/item_perguntas\?/.test(url)) return { body: u.includes(SIRENE) ? [{ id: PERG, item_id: SIRENE, texto: 'ZZ Onde vai a sirene?', ordem: 1, tipo: 'opcao', opcao_pai_id: null, quando_veiculo_tipo: null }] : [] };
  if (/\/rest\/v1\/item_pergunta_opcoes\?/.test(url)) return { body: [{ id: OPC1, pergunta_id: PERG, texto: 'Frente', ordem: 1 }, { id: OPC2, pergunta_id: PERG, texto: 'Traseira', ordem: 2 }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada: () => ({ status: 200, body: [] }), largura: 1500, altura: 950 });
  const textoDaLinha = (opl, raiz) => page.evaluate((o, r) => { const tr = [...document.querySelectorAll(`${r} tbody tr`)].find((x) => [...x.querySelectorAll('td')].some((c) => c.innerText.split('\n')[0].trim() === o));
    return tr?.querySelector('[data-teste="estrutura"]')?.innerText.replace(/\s+/g, ' ').trim() ?? ''; }, opl, raiz);
  const abrirTela = async (rota, seletor) => {
    await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((s) => document.querySelector(s), { timeout: 30000 }, seletor); await espera(3500);
  };

  console.log('\n1) a triagem do PCP');
  await abrirTela('#/pcp', '#pcp-bloco-triagem tbody tr td');
  const T = '#pcp-bloco-triagem';
  const l51 = await textoDaLinha('ZZ51', T);
  confere('item nunca adaptado e pergunta sem resposta', /1 item nunca adaptado/.test(l51) && /1 pergunta sem resposta/.test(l51), l51);
  confere('e não diz que o carro está sem estrutura', !/sem estrutura/.test(l51), l51);
  const l52 = await textoDaLinha('ZZ52', T);
  confere('carro sem estrutura', /sem estrutura neste carro/.test(l52) && !/nunca adaptado/.test(l52), l52);
  confere('Rádio sem veículo: sem sinal', (await textoDaLinha('ZZ53', T)) === '', await textoDaLinha('ZZ53', T));
  confere('venda sem Conjunto Elétrico: sem sinal', (await textoDaLinha('ZZ54', T)) === '', await textoDaLinha('ZZ54', T));
  const l55 = await textoDaLinha('ZZ55', T);
  confere('sem veículo do catálogo', /sem veículo do catálogo/.test(l55), l55);
  confere('quem já passou do PCP: sem sinal', (await textoDaLinha('ZZ58', T)) === '', await textoDaLinha('ZZ58', T));
  confere('o lote diz quantas unidades têm ponto', /2 unidades com ponto na estrutura/.test(await page.evaluate(() => document.querySelector('[data-teste="estrutura-lote"]')?.innerText || '')));
  confere('o vermelho é a classe de erro', await page.evaluate(() => !!document.querySelector('#pcp-bloco-triagem [data-teste="estrutura"] .acn-txt-erro')));
  confere('não lê o mesmo carro e a mesma venda duas vezes', leiturasDeMaterial <= 8, leiturasDeMaterial);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'sinal_1_pcp.png') });

  console.log('\n2) a lista do Comercial');
  await abrirTela('#/crm/opls', 'table tbody tr td');
  const c51 = await textoDaLinha('ZZ51', 'body');
  confere('o mesmo sinal aparece no Comercial', /1 item nunca adaptado/.test(c51), c51);
  confere('e o lote também', (await page.evaluate(() => document.querySelector('[data-teste="estrutura-lote"]')?.innerText || '')).includes('2 unidades'));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'sinal_2_crm.png') });

  console.log('\n3) a leitura que falha');
  quebrarMaterial = true;
  await abrirTela('#/pcp', '#pcp-bloco-triagem tbody tr td');
  const faixa = await page.evaluate(() => document.querySelector('[data-teste="erro-estrutura"]')?.innerText || '');
  confere('faixa vermelha dizendo que não conferiu', /Não foi possível conferir a estrutura do carro/.test(faixa), faixa);
  confere('e nenhuma linha afirma "sem estrutura"', await page.evaluate(() => ![...document.querySelectorAll('[data-teste="estrutura"]')].some((x) => /sem estrutura/.test(x.innerText))));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'sinal_3_falha.png') });

  confere('nada foi gravado', gravacoes.filter((g) => !/rpc\/(ver_como_encerrar|ops_excluidas_para_o_comercial)|\/auth\//.test(g.url)).length === 0, gravacoes.map((g) => g.url).filter((x) => !/ver_como/.test(x)));
  confere('sem erro de página', !falhasDePagina.length, falhasDePagina.slice(0, 3));
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  await browser.close();
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
