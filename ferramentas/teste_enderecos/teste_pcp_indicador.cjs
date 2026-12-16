// PCP 6.2 (D6, 16/12/2026): o indicador do PCP em dois trechos no Dashboard e nas Metas KPI do Admin. Números inventados (SEM_BANCO=1); nada é gravado.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_indicador.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };
const linhas = (campo, valores) => valores.map((v) => ({ [campo]: v }));

let recusar = false;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url) => {
  const u = desc(url);
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/select=pcp_horas_ate_kiting(&|$)/.test(u)) return recusar ? { status: 500, body: { message: 'ZZ recusado' } } : { body: linhas('pcp_horas_ate_kiting', [2, 6, 30]) };
    if (/select=pcp_horas_ate_producao(&|$)/.test(u)) return recusar ? { status: 500, body: { message: 'ZZ recusado' } } : { body: linhas('pcp_horas_ate_producao', [1, 5, 9]) };
  }
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};
const linhaDe = (page, nome) => page.evaluate((n) => [...document.querySelectorAll('tbody tr')].find((tr) => (tr.cells[0]?.innerText || '').trim().toUpperCase() === n.toUpperCase())?.innerText || '', nome);

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, largura: 1500, altura: 950 });
  const ir = async (hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000); };

  console.log('\n1) Dashboard');
  await ir('#/dashboard');
  const k = await linhaDe(page, 'PCP até o kiting'), p = await linhaDe(page, 'PCP kit à produção');
  confere('"PCP até o kiting": mediana 6 h, dentro da meta de 8', /\b6([,.]0)? ?h/i.test(k) && /No prazo/i.test(k), k);
  confere('"PCP kit à produção": mediana 5 h, atenção (meta 4, tolera 8)', /\b5([,.]0)? ?h/i.test(p) && /Aten/i.test(p), p);
  confere('não há mais a linha "PCP" antiga', !(await linhaDe(page, 'PCP')));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'indicador_dashboard.png') });

  console.log('\n2) Metas KPI do Admin');
  await ir('#/admin/kpis');
  const ak = await linhaDe(page, 'PCP ATÉ O KITING'), ap = await linhaDe(page, 'PCP KIT À PRODUÇÃO');
  confere('os dois trechos com meta, tolerância, mediana e quantidade', /8 h.*24 h.*6 h.*3.*No prazo/is.test(ak) && /4 h.*8 h.*5 h.*3.*Aten/is.test(ap), [ak, ap]);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'indicador_admin.png') });

  console.log('\n3) leitura recusada');
  recusar = true;
  await ir('#/admin/kpis');
  const rk = await linhaDe(page, 'PCP ATÉ O KITING');
  const faixa = await page.evaluate(() => document.body.innerText);
  confere('"Não lido", nunca "Sem dados"', /Não lido/.test(rk), rk);
  confere('a faixa diz que foi o tempo do PCP', /o tempo do PCP/.test(faixa));
  confere('nada foi gravado', gravacoes.filter((g) => /\/rest\/v1\/oples/.test(g.url) && g.metodo !== 'GET').length === 0);

  confere('sem erro de tela', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
