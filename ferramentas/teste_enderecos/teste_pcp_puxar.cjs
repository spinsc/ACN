// Onda 4 do PCP, 4.1 (16/12/2026, D3): o PCP puxa a OP de volta do Almoxarifado. Tudo inventado (SEM_BANCO=1); a função do banco é simulada (ela tem o teste dela, em SQL).
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_puxar.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', data_chegada_pcp: '2026-12-14T12:00:00Z',
  data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: 'BOM Liberado', bom_itens: [], itens_vendidos: [] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const TODAS = [op(81), op(82), op(83, { status_geral: 'Em Espera PCP', status_bom: null }), op(84, { pausa_comercial_em: '2026-12-15T12:00:00Z' })];
const ALMOX = { id: uuid(90), nome: 'ZZ Almox Pessoa', ativo: true, perfil: 'Almoxarifado', abas_permitidas: ['almoxarifado'] };
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)) };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /ativo=eq\.true/.test(u)) return { body: [ALMOX] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rpc\/op_puxar_para_o_pcp/.test(url)) return { body: corpo && corpo.includes(uuid(82)) ? { resultado: 'comecou', porque: 'há itens separados e salvos' } : { resultado: 'puxada' } };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1200);
  };
  const clicar = (texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('button, [role="menuitem"]')].reverse().find((x) => x.innerText.trim() === t && x.offsetParent); if (!b) return false; b.click(); return true; }, texto);
  const abrirMenu = async (o) => {
    await page.evaluate((o) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.split('\n')[0].trim() === o);
      tr?.querySelector('button[aria-label="Mais ações da OP"], button[title="Mais ações da OP"]')?.click(); }, o);
    await espera(500);
  };
  const temItem = () => page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], [role="menu"] button')].some((x) => /Puxar de volta/.test(x.innerText)));
  const dialogo = () => page.evaluate(() => { const d = [...document.querySelectorAll('.modal-overlay, [role="dialog"], [role="alertdialog"]')].pop(); return d ? d.innerText : ''; });
  const rpcs = () => gravacoes.filter((g) => /\/rpc\/op_puxar/.test(g.url));
  const mencoes = () => gravacoes.filter((g) => /\/rest\/v1\/mencoes/.test(g.url) && g.metodo === 'POST').map((g) => JSON.parse(g.corpo)).flat();
  const digitar = async (texto) => { const campo = await page.$('.modal-overlay textarea, .modal-overlay input[type="text"], [role="dialog"] textarea, [role="dialog"] input'); await campo.click(); await page.keyboard.type(texto); };
  const puxar = async (o, motivo) => { await abrirMenu(o); await clicar('Puxar de volta para o PCP'); await espera(800); await digitar(motivo); await clicar('Confirmar'); await espera(2500); };

  await abrirPcp();
  console.log('\n1) onde aparece');
  await abrirMenu('ZZ81'); confere('na OP que está no Almoxarifado', await temItem()); await page.keyboard.press('Escape'); await espera(300);
  await abrirMenu('ZZ83'); confere('não na que ainda está em "Em Espera PCP"', !(await temItem())); await page.keyboard.press('Escape'); await espera(300);
  await abrirMenu('ZZ84'); confere('não na OP pausada', !(await temItem())); await page.keyboard.press('Escape'); await espera(300);

  console.log('\n2) motivo curto não chama o banco');
  await puxar('ZZ81', 'ab');
  confere('sem chamada e com aviso', rpcs().length === 0 && /5 letras/.test(await page.evaluate(() => document.body.innerText)));

  console.log('\n3) volta para o PCP');
  await abrirPcp();
  await puxar('ZZ81', 'lista com item errado');
  confere('chamou a função com a OP e o motivo', rpcs().length === 1 && rpcs()[0].corpo.includes(uuid(81)) && rpcs()[0].corpo.includes('lista com item errado'), rpcs().map((g) => g.corpo));
  confere('avisou o Almoxarifado para não separar', mencoes().some((m) => m.mencionado_id === ALMOX.id && /puxou a OP ZZ81 de volta/.test(m.texto_trecho) && m.aba_destino === 'almoxarifado'), mencoes());
  confere('e diz que voltou', /voltou para o PCP/.test(await page.evaluate(() => document.body.innerText)));

  console.log('\n4) o kit já começou: vira pedido');
  await abrirPcp();
  let n = mencoes().length;
  await puxar('ZZ82', 'lista com item errado');
  const d = await dialogo();
  confere('pergunta antes de mandar o pedido', /O kit já começou/.test(d) && /ZZ82: há itens separados e salvos/.test(d), d);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'puxar_1_pedido.png') });
  confere('sem avisar ainda', mencoes().length === n, mencoes().slice(n));
  await clicar('Confirmar'); await espera(2500);
  confere('mandou o pedido ao Almoxarifado, com o motivo e o porquê', mencoes().slice(n).some((m) => m.mencionado_id === ALMOX.id && /pede para devolver a OP ZZ82/.test(m.texto_trecho) && /há itens separados/.test(m.texto_trecho)), mencoes().slice(n));
  confere('e guardou no andamento da OP', gravacoes.some((g) => /op_acompanhamentos/.test(g.url) && /pede para devolver a OP ZZ82/.test(g.corpo || '')));

  confere('a tela não mexeu direto na OP nem na reserva (só pela função)', gravacoes.filter((g) => /\/rest\/v1\/(oples|estoque_reservas)\?/.test(g.url) && g.metodo !== 'GET').length === 0);
  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina.slice(0, 3));
  await browser.close();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
