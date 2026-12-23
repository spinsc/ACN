// 16/12/2026 (pedido do Matheus): o Controle de Qualidade saiu do fluxo. Na tela: Concluir leva a OP direto à etapa seguinte e a aba não existe mais. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_sem_cq.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Producao', status_almox: 'Kit OK', status_bom: 'BOM Liberado', bom_itens: [], itens_vendidos: [],
  data_entrada: '2026-12-10T12:00:00Z', data_inicio_producao: '2026-12-15T12:00:00Z', data_prevista_entrega: '2027-01-15', modelo: 'ZZ CARRO', boxes: ['BOX 01'] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const OPS = [op(71, {}), op(72, { fluxo_entrega: 'fabricacao_serralheria_envio', serralheria_status: 'Concluido' }), op(73, { fat_antecipado_em: '2026-12-01T12:00:00Z' }), op(74, {})];
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const um = (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1];
    if (um) return { body: obj ? OPS.find((o) => o.id === um) || null : OPS.filter((o) => o.id === um) };
    if (/status_geral=in\./.test(u) && /Em Producao/.test(u)) return { body: OPS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
// a OP ZZ74 'mudou de etapa' no banco: a gravação não pega linha nenhuma
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: id === uuid(74) ? [] : [{ id }] }; }
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

(async () => {
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirTela = async (rota) => { await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500); };
  const concluir = (o) => page.evaluate((o) => { const tr = [...document.querySelectorAll('table tbody tr')].find((x) => x.innerText.includes(o)); const b = tr && [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Concluir'); if (!b) return false; b.click(); return true; }, o).then(async (ok) => { if (ok) { await espera(600); await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => ['Confirmar', 'Sim, continuar'].includes(x.innerText.trim()))?.click()); } return ok; });
  const patches = () => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH').map((g) => JSON.parse(g.corpo || 'null'));

  console.log('\n1) Concluir leva direto à etapa seguinte');
  await abrirTela('#/producao');
  for (const [o, esperado] of [['ZZ71', 'Aguardando Liberacao Comercial'], ['ZZ72', 'Aguardando Embalagem'], ['ZZ73', 'Aguarda Emissao NF']]) {
    const antes = patches().length;
    confere(`${o}: tem o botão Concluir`, await concluir(o));
    await espera(3000);
    const p = patches().slice(antes);
    confere(`${o}: vai a "${esperado}", sem CQ`, p.length === 1 && p[0].status_geral === esperado && !('data_entrada_cq' in p[0]) && !!p[0].data_conclusao_producao, p);
    if (o === 'ZZ73') confere('faturamento antecipado: a hora da liberação vai junto', p[0]?.data_liberacao_comercial === '2026-12-01T12:00:00Z', p[0]);
  }
  const logs = gravacoes.filter((g) => /logs_movimentacao_opl/.test(g.url) && g.metodo === 'POST').map((g) => JSON.parse(g.corpo || 'null')).flat();
  confere('o histórico diz para onde foi', logs.some((l) => /segue para a liberação do Comercial/.test(l.evento)) && !logs.some((l) => /CQ/.test(l.evento)), logs.map((l) => l.evento));

  const antesDaVelha = gravacoes.filter((g) => /logs_movimentacao_opl|op_acompanhamentos/.test(g.url)).length;
  confere('ZZ74: tem o botão Concluir', await concluir('ZZ74'));
  await espera(3000);
  confere('a OP que mudou de etapa não grava histórico nem andamento', gravacoes.filter((g) => /logs_movimentacao_opl|op_acompanhamentos/.test(g.url)).length === antesDaVelha);
  confere('a gravação confere a etapa de antes', gravacoes.some((g) => /oples\?/.test(g.url) && g.metodo === 'PATCH' && /status_geral=eq\.Em Producao/.test(desc(g.url))));

  console.log('\n2) a aba não existe mais');
  await abrirTela('#/qualidade');
  const texto = await page.evaluate(() => document.body.innerText);
  confere('o link antigo não abre a tela (cai no Início)', !/OPs para Auditoria|Controle de Qualidade —/.test(texto) && /Bem-vindo/.test(texto), texto.slice(0, 300));
  await page.evaluate(() => document.querySelector('.acn-hamburger')?.click()); await espera(600);
  const menu = await page.evaluate(() => [...document.querySelectorAll('.sidebar-rotulo')].map((x) => x.textContent.trim()));
  confere('o menu não tem "Controle de qualidade"', !menu.includes('Controle de qualidade'), menu);

  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina.slice(0, 3));
  await browser.close();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
