// Indicador do Almoxarifado no Dashboard e nas Metas KPI do Admin (14/12/2026): mediana do tempo do kit dos últimos 30 dias, com dados INVENTADOS e gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_kpi_almox.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const estado = { kitsFalham: false, pedidos: [] };
const simular = (url) => {
  if (/\/rest\/v1\/oples\?/.test(url) && /data_recebimento_almox=gte/.test(url)) {
    estado.pedidos.push(url);
    if (estado.kitsFalham) return { status: 500, body: { message: 'ZZ falha inventada' } };
    return { body: [2, 4, 18, 20, 30].map((h) => ({ tempo_almoxarifado_horas: h })) };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(url) && /tempo_execucao_horas=gt\.0/.test(url)) {
    return { body: [{ setor_destino: 'Almoxarifado', tempo_execucao_horas: 100 }, { setor_destino: 'Chicotes', tempo_execucao_horas: 10 }] };
  }
  return null;
};
const linha = (page, nome) => page.evaluate((n) => { const tr = [...document.querySelectorAll('table tbody tr')].find((x) => x.cells[0] && x.cells[0].innerText.trim().toUpperCase() === n); return tr ? [...tr.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim()) : null; }, nome);

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/dashboard', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    let a = await linha(page, 'ALMOXARIFADO');
    confere('Dashboard: o Almoxarifado mostra a mediana dos kits (18 h), em Atenção', !!a && a.includes('18 h') && a.includes('Atenção') && a.includes('8 h') && a.includes('24 h'), a);
    confere('a linha diz o que está sendo medido', !!a && /Tempo do kit: mediana dos últimos 30 dias/.test(a[1]), a);
    const c = await linha(page, 'CHICOTES');
    confere('os outros setores seguem pelas demandas', !!c && c.includes('10 h'), c);
    const desde = (estado.pedidos[0] || '').match(/data_recebimento_almox=gte\.([0-9T:.\-]+Z)/);
    const dias = desde ? (Date.now() - new Date(desde[1]).getTime()) / 86400000 : 0;
    confere('pede só os últimos 30 dias', dias > 29.9 && dias < 30.1, estado.pedidos[0]);
    await page.screenshot({ path: path.join(FOTOS, 'kpi_dashboard.png') });

    await page.goto(BASE + '#/admin/kpis', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
    a = await linha(page, 'ALMOXARIFADO');
    confere('Metas KPI do Admin: o mesmo 18 h, 5 kits, Atenção', !!a && a.includes('18 h') && a.includes('5') && a.includes('Atenção'), a);

    estado.kitsFalham = true;
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim().toUpperCase() === 'RECALCULAR').click()); await espera(2500);
    a = await linha(page, 'ALMOXARIFADO');
    const corpo = await page.evaluate(() => document.body.innerText);
    confere('leitura dos kits recusada vira "Não lido", com o aviso, e não "Sem dados"', !!a && a.includes('Não lido') && /o tempo dos kits/.test(corpo), a);
    confere('sem gravação e sem erro de página', t.gravacoes.filter((g) => !/rpc\/|audit_log/.test(g.url)).length === 0 && t.falhasDePagina.length === 0, { gravacoes: t.gravacoes.map((g) => g.url.slice(0, 80)), falhas: t.falhasDePagina });
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
