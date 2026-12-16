// PCP 4.6 (16/12/2026): "posso kitar?" na triagem (estoque livre × lista de material) e "Aguardando PC-…" no bloco de falta. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_estoque_triagem.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const SIRENE = uuid(81);
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z',
  data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: 'BOM Liberado', data_liberacao_bom: '2026-12-15T12:00:00Z', itens_vendidos: [], bom_itens: [{ item_id: SIRENE, nome: 'ZZ SIRENE', codigo: '', unidade: 'UN', quantidade: 2 }] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const SEM = op(82), RESERVADA = op(83);
const COM_FALTA = op(84, { status_geral: 'Aguardando Almox', status_almox: 'Falta de Material', obs_almox: '2 un ZZ SIRENE — aguardando' });

let recusar = false;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_almox=in\./.test(u)) return { body: [COM_FALTA] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: [SEM, RESERVADA] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/select=id,codigo,nome,unidade,estoque_atual,controla_estoque/.test(u)) return { body: [{ id: SIRENE, codigo: '', nome: 'ZZ SIRENE', unidade: 'UN', estoque_atual: 5, controla_estoque: true }] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/vw_estoque_disponivel\?/.test(url)) return recusar ? { status: 500, body: { message: 'ZZ visao recusada' } } : { body: [{ item_id: SIRENE, reservado: 4 }] };
  if (/\/rest\/v1\/estoque_reservas\?/.test(url)) return { body: [{ opl_id: RESERVADA.id, item_id: SIRENE, quantidade: 2 }] };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /opl=in\./.test(u)) return { body: [{ id: uuid(85), numero_pedido: 'PC-00777', status_compra: 'Comprado', opl: COM_FALTA.opl, itens: [{ nome: 'ZZ SIRENE', quantidade: 2 }], data_prevista_recebimento: '2027-01-05' }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};

const linhaDa = (page, opl) => page.evaluate((o) => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.split('\n')[0].trim() === o)?.innerText || '', opl);

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, largura: 1500, altura: 950 });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(3500);
  };

  console.log('\n1) "posso kitar?" na triagem: 5 na prateleira, 4 reservados a outras OPs, a lista leva 2');
  await abrirPcp();
  confere('a OP sem reserva vê que o livre (1) não cobre', /Estoque não cobre: ZZ SIRENE/.test(await linhaDa(page, 'ZZ82')), await linhaDa(page, 'ZZ82'));
  const dica = await page.evaluate(() => document.querySelector('[data-teste="sinal-estoque-pcp"] [title]')?.getAttribute('title') || '');
  confere('a dica diz precisa 2, há 1 livre', /precisa de 2 UN, há 1 UN livre — faltam 1/.test(dica), dica);
  confere('a OP que já tem a própria reserva de 2 não acusa', !/Estoque não cobre/.test(await linhaDa(page, 'ZZ83')), await linhaDa(page, 'ZZ83'));
  const bloco = await page.evaluate(() => document.querySelector('#pcp-bloco-falta')?.innerText || '');
  confere('o bloco de falta diz o pedido e a previsão', /Aguardando PC-00777 · prev\. 05\/01/.test(bloco), bloco);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'estoque_1.png') });
  confere('só olhar não grava nada', gravacoes.filter((g) => g.metodo !== 'GET' && g.metodo !== 'HEAD' && !/\/rpc\//.test(g.url)).length === 0);

  console.log('\n2) leitura recusada é dita em vermelho, sem afirmar que o estoque cobre');
  recusar = true;
  await abrirPcp();
  const tela = await page.evaluate(() => document.body.innerText);
  confere('faixa vermelha com o motivo', /Não foi possível conferir o estoque e as compras das OPs \(ZZ visao recusada/.test(tela), tela.slice(0, 600));
  confere('nenhum selo de estoque', !(await page.$('[data-teste="sinal-estoque-pcp"]')));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'estoque_2_erro.png') });

  confere('sem erro de tela', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
