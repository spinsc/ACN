// Medir o Almoxarifado (Onda 3, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada: painel do dia e motivo da espera (uma OP e um lote).
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_almox_medicao.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, responsavel_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [], bom_itens: [], kit_conferencia: null, saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null, almox_motivo_espera: null, almox_motivo_obs: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(980 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-10), data_liberacao_pcp: null, data_liberacao_almox: null, data_prevista_entrega: dia(20), ...extra });
const estado = { linhas: [op(1, 'A9781.2612', { data_prevista_entrega: dia(-3), data_entrada: dia(-8) }), op(2, 'A9782.2612/1', { data_entrada: dia(-2) }), op(3, 'A9782.2612/2', { data_entrada: dia(-2) })] };

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/tempo_almoxarifado_horas/.test(url) && /data_recebimento_almox=gte/.test(url)) return { body: [{ tempo_almoxarifado_horas: 2 }, { tempo_almoxarifado_horas: 4 }, { tempo_almoxarifado_horas: 30 }] };
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(url)) return { body: [] };
    if (/status_geral=in\./.test(url) && /select=\*/.test(url)) return { body: estado.linhas };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') {
    const id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1];
    estado.linhas = estado.linhas.map(l => l.id === id ? { ...l, ...JSON.parse(corpo || '{}') } : l);
    return { body: [{ id }] };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const painel = (page) => page.evaluate(() => [...document.querySelectorAll('[data-painel="hoje"] .acn-kpi')].map(k => k.innerText.replace(/\s+/g, ' ').trim()));
const menuDaLinha = async (page, texto, item) => {
  const abriu = await page.evaluate((t) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(t) && x.getClientRects().length); const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (!b) return false; b.click(); return true; }, texto);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate((i) => { const b = [...document.querySelectorAll('.acn-menu-item')].find(x => x.innerText.trim() === i); if (!b) return false; b.click(); return true; }, item);
};
const botaoDaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('[aria-label="Motivo da espera"] button')].find(x => x.innerText.trim().toUpperCase() === t.toUpperCase()); if (!b) return false; b.click(); return true; }, texto);
const gravadas = (t) => t.gravacoes.filter(g => /\/rest\/v1\/oples\?/.test(g.url)).map(g => JSON.parse(g.corpo || '{}'));
const historico = (t) => t.gravacoes.filter(g => /logs_movimentacao_opl/.test(g.url)).map(g => JSON.parse(g.corpo || '[]')[0]);

(async () => {
  const t = await abrir({ largura: 1366, altura: 768, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const p = await painel(page);
    confere('o painel do dia: na fila, atrasadas, espera do meio e a mais antiga', p.length === 5 && /Na fila 3/i.test(p[0]) && /Atrasadas 1/i.test(p[1]) && /Espera do meio 2/i.test(p[2]) && /A mais antiga 8 dias · A9781/i.test(p[3]), p);
    confere('e o tempo do kit dos últimos 30 dias (metade fecha em até)', /Kit fecha em 4 h.*metade de 3 kits \(30 dias\)/i.test(p[4] || ''), p[4]);
    await page.screenshot({ path: path.join(FOTOS, 'medicao_painel.png') });

    confere('o menu da linha tem "Motivo da espera"', await menuDaLinha(page, 'A9781.2612', 'Motivo da espera'));
    await espera(500);
    await limparAlertas(page);
    await botaoDaJanela(page, 'Salvar motivo'); await espera(400);
    let al = await page.evaluate(() => sessionStorage.getItem('__alertas') || '');
    confere('sem escolher não grava', /Escolha o motivo/.test(al) && gravadas(t).length === 0, al);
    await page.select('#alm-motivo', 'outro'); await limparAlertas(page);
    await botaoDaJanela(page, 'Salvar motivo'); await espera(400);
    al = await page.evaluate(() => sessionStorage.getItem('__alertas') || '');
    confere('"Outro" exige escrever', /escreva o que está segurando/.test(al) && gravadas(t).length === 0, al);
    await page.type('#alm-motivo-obs', 'ZZ esperando pintura');
    await botaoDaJanela(page, 'Salvar motivo'); await espera(1500);
    const g = gravadas(t), h = historico(t);
    confere('grava o motivo na OP e no histórico, sem mudar a etapa', g.length === 1 && g[0].almox_motivo_espera === 'outro' && g[0].almox_motivo_obs === 'ZZ esperando pintura' && !('status_geral' in g[0]) && h.length === 1 && /Motivo da espera do kit: ZZ esperando pintura/.test(h[0].evento) && h[0].status_anterior === h[0].status_novo, { g, h });
    confere('a janela fecha e a linha mostra a espera', await page.evaluate(() => !document.querySelector('[aria-label="Motivo da espera"]') && /Espera: ZZ esperando pintura/.test(document.body.innerText)));

    confere('no lote, o motivo vale para as unidades', await menuDaLinha(page, 'Lote —', 'Motivo da espera do lote'));
    await espera(500); await page.select('#alm-motivo', 'material');
    await botaoDaJanela(page, 'Salvar motivo'); await espera(1800);
    confere('grava nas duas unidades', gravadas(t).length === 3 && gravadas(t).slice(1).every(x => x.almox_motivo_espera === 'material' && x.almox_motivo_obs === null), gravadas(t));

    await menuDaLinha(page, 'A9781.2612', 'Motivo da espera'); await espera(500);
    confere('reabrindo, vem o motivo que está lá', await page.evaluate(() => document.querySelector('#alm-motivo').value === 'outro' && document.querySelector('#alm-motivo-obs').value === 'ZZ esperando pintura'));
    await botaoDaJanela(page, 'Tirar o motivo'); await espera(1500);
    const ult = gravadas(t).pop();
    confere('"Tirar o motivo" limpa os dois campos', ult.almox_motivo_espera === null && ult.almox_motivo_obs === null && !/Espera: ZZ esperando/.test(await page.evaluate(() => document.body.innerText)), ult);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
