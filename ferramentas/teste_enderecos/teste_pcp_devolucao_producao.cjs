// PCP, item 4.2 (16/12/2026, D7): a Produção devolve a OP ao PCP pela mesma porta do Almoxarifado. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_devolucao_producao.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Inicio Producao', status_almox: 'Kit OK',
  data_chegada_pcp: '2026-12-10T12:00:00Z', data_entrada: '2026-12-10T12:00:00Z', data_prevista_entrega: '2027-01-15', status_bom: 'BOM Liberado', bom_itens: [], itens_vendidos: [], modelo: 'ZZ CARRO' };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const PRODUCAO = [
  op(91, { data_chegada_veiculo: '2026-12-20' }),
  op(92, { status_geral: 'Em Producao', data_inicio_producao: '2026-12-15T12:00:00Z' }),
  op(93, { status_geral: 'Retrabalho', obs_reprovacao_cq: 'ZZ reprovada' }),
  op(94, { fluxo_entrega: 'adaptacao_externa' }),
];
const DA_PCP = [op(95, { status_geral: 'Kit OK - Aguardando PCP' })];
const PCP_USUARIO = { id: uuid(96), nome: 'ZZ PCP Pessoa', ativo: true, perfil: 'Comercial', abas_permitidas: ['pcp'] };
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    const um = (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1];
    const todas = [...PRODUCAO, ...DA_PCP];
    if (um) return { body: obj ? todas.find((o) => o.id === um) || null : todas.filter((o) => o.id === um) };
    if (ids.length) return { body: todas.filter((o) => ids.includes(o.id)) };
    if (/Aguardando Inicio Producao/.test(u) && /select=\*/.test(u) && !/Kit OK/.test(u)) return { body: PRODUCAO };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: DA_PCP };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /ativo=eq\.true/.test(u)) return { body: [PCP_USUARIO] };
  if (/\/rest\/v1\/op_devolucoes\?/.test(url)) return { body: [{ opl_id: uuid(95), opl: 'ZZ95', origem: 'Produção', destino: 'pcp', categoria: 'carro_nao_chegou', motivo: 'ZZ o carro nao veio', criado_em: '2026-12-16T10:00:00Z' }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: [{ id }] }; }
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirTela = async (rota, texto) => {
    await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((t) => [...document.querySelectorAll('table tbody tr')].some((x) => x.innerText.includes(t)), { timeout: 30000 }, texto); await espera(1500);
  };
  const clicar = (texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('button, [role="menuitem"]')].reverse().find((x) => x.innerText.trim() === t && x.offsetParent); if (!b) return false; b.click(); return true; }, texto);
  const abrirMenu = async (o) => { await page.evaluate((o) => { const tr = [...document.querySelectorAll('table tbody tr')].find((x) => x.innerText.includes(o));
    tr?.querySelector('button[aria-label="Mais ações"], button[title="Mais ações"]')?.click(); }, o); await espera(500); };
  const temItem = () => page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], [role="menu"] button')].some((x) => x.innerText.trim() === 'Devolver ao PCP'));
  const opcoes = () => page.evaluate(() => [...document.querySelectorAll('#dvo-categoria option')].map((o) => o.value).filter(Boolean));
  const janela = () => page.evaluate(() => document.querySelector('.acn-dvo-jan')?.innerText || '');
  const abrirDevolucao = async (o) => { await abrirMenu(o); await clicar('Devolver ao PCP'); await espera(900); };
  const fechar = async () => { await clicar('Cancelar'); await espera(600); };
  const devolver = async (categoria, motivo) => { await page.select('#dvo-categoria', categoria); await page.type('.acn-dvo-motivo', motivo); await espera(300); await clicar('CONFIRMAR DEVOLUÇÃO'); await espera(3000); };
  const corpo = (g) => JSON.parse(g.corpo || 'null');
  const escritas = (re, metodo) => gravacoes.filter((g) => re.test(g.url) && (!metodo || g.metodo === metodo));

  console.log('\n1) onde dá para devolver');
  await abrirTela('#/producao', 'ZZ91');
  for (const o of ['ZZ91', 'ZZ92', 'ZZ93']) { await abrirMenu(o); confere(`${o}: tem "Devolver ao PCP"`, await temItem()); await page.keyboard.press('Escape'); await espera(400); }

  console.log('\n2) as categorias de cada momento');
  await abrirDevolucao('ZZ91');
  const c91 = await opcoes();
  confere('antes de começar, na matriz: o carro e a peça', c91.includes('carro_nao_chegou') && c91.includes('peca_nao_instala'), c91);
  await page.select('#dvo-categoria', 'carro_nao_chegou'); await espera(400);
  confere('com "o carro não chegou" a janela diz que o kit continua', /kit pronto/.test(await janela()) && /esperar o carro/.test(await janela()), await janela());
  if (pasta) await page.screenshot({ path: path.join(pasta, 'dev_prod_1_carro.png') });
  await fechar();
  await abrirDevolucao('ZZ92'); const c92 = await opcoes(); confere('em produção: sem o carro', !c92.includes('carro_nao_chegou') && c92.includes('peca_nao_instala'), c92); await fechar();
  await abrirDevolucao('ZZ93'); const c93 = await opcoes(); confere('no retrabalho: sem o carro', !c93.includes('carro_nao_chegou') && c93.includes('peca_nao_instala'), c93); await fechar();
  await abrirDevolucao('ZZ94'); const c94 = await opcoes(); confere('externa: sem o carro', !c94.includes('carro_nao_chegou') && c94.includes('peca_nao_instala'), c94); await fechar();
  confere('só de olhar, nada foi gravado', gravacoes.filter((g) => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map((g) => g.url));

  console.log('\n3) o carro não chegou: volta com o kit pronto');
  await abrirDevolucao('ZZ91'); await devolver('carro_nao_chegou', 'ZZ o carro nao veio hoje');
  const p1 = escritas(/\/rest\/v1\/oples\?/, 'PATCH').map(corpo);
  confere('vai para "Kit OK - Aguardando PCP" sem mexer na lista', p1.length === 1 && p1[0].status_geral === 'Kit OK - Aguardando PCP' && !('status_bom' in p1[0]) && !('status_almox' in p1[0]) && !('partes_adaptacao' in p1[0]), p1);
  confere('a gravação confere a etapa de antes', /status_geral=eq\.Aguardando%20Inicio%20Producao|status_geral=eq\.Aguardando Inicio Producao/.test(desc(escritas(/\/rest\/v1\/oples\?/, 'PATCH')[0].url)), escritas(/\/rest\/v1\/oples\?/, 'PATCH')[0]?.url);
  confere('não solta a reserva', escritas(/estoque_reservas/).length === 0);
  const d1 = escritas(/op_devolucoes/, 'POST').map(corpo).flat();
  confere('registra a devolução da Produção', d1.length === 1 && d1[0].origem === 'Produção' && d1[0].categoria === 'carro_nao_chegou', d1);
  const l1 = escritas(/logs_movimentacao_opl/, 'POST').map(corpo).flat();
  confere('histórico com o setor de sempre e a frase do carro', l1.length === 1 && l1[0].setor === 'Producao' && /carro não chegou/.test(l1[0].evento), l1);
  const m1 = escritas(/mencoes/, 'POST').map(corpo).flat();
  confere('avisa o PCP que o kit continua pronto', m1.some((m) => m.mencionado_id === PCP_USUARIO.id && /pela Produção/.test(m.texto_trecho) && /kit continua pronto/.test(m.texto_trecho)), m1);

  console.log('\n4) a peça não instala: a lista volta a ser revista');
  await abrirTela('#/producao', 'ZZ92');
  const antes = { p: escritas(/\/rest\/v1\/oples\?/, 'PATCH').length, d: escritas(/op_devolucoes/, 'POST').length };
  await abrirDevolucao('ZZ92'); await devolver('peca_nao_instala', 'ZZ o suporte nao encaixa');
  const p2 = escritas(/\/rest\/v1\/oples\?/, 'PATCH').slice(antes.p).map(corpo);
  confere('vai para "Em Espera PCP" com a lista a rever', p2.length === 1 && p2[0].status_geral === 'Em Espera PCP' && p2[0].status_bom === null && p2[0].obs_devolucao_producao.includes('suporte'), p2);
  confere('e solta a reserva', escritas(/estoque_reservas/, 'PATCH').length === 1);
  confere('registrada como peça não instala', escritas(/op_devolucoes/, 'POST').slice(antes.d).map(corpo).flat().some((x) => x.categoria === 'peca_nao_instala'));

  console.log('\n5) o PCP vê o motivo da OP que voltou sem o carro');
  await abrirTela('#/pcp', 'ZZ95');
  const linha = await page.evaluate(() => [...document.querySelectorAll('table tbody tr')].find((x) => x.innerText.includes('ZZ95'))?.innerText || '');
  confere('selo "Devolvida 1×" e o motivo na linha', /Devolvida 1×/.test(linha) && /O carro não chegou: ZZ o carro nao veio/.test(linha), linha);
  confere('e o botão de liberar a produção', /LIBERAR PRODUCAO/.test(linha), linha);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'dev_prod_2_pcp.png') });

  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina.slice(0, 3));
  await browser.close();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
