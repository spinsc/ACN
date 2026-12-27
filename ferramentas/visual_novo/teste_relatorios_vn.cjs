// Testa Relatórios e o Dashboard geral no visual novo (etapa 24), com dados inventados (relatorios_dados_inventados.cjs). `relatorios_de_antes.json` é o retrato de cada relatório na versão anterior:
// colunas, linhas, números, botões e campos; o teste confere que nada disso se perdeu.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_relatorios_vn.cjs     SO=retrato|navegar|…|layout-…   FOTOS=<pasta fora do repositório>   RETRATO=1 grava o de antes
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./relatorios_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const ARQ = path.join(__dirname, 'relatorios_de_antes.json'), RETRATO = process.env.RETRATO, FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
const IDS = ['servico', 'opls', 'finalizadas', 'porsetor', 'atrasadas', 'paradas', 'recebenv', 'avulsas', 'area', 'producao', 'centrocusto', 'comissoes', 'markup', 'devolucoes', 'cargapcp', 'bomcerta', 'custohora'];
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve(); const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };   // uma entrada da conta de teste por vez
const cena = async (rota, o, fazer) => {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  try {
    await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(1500);
    if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
    await fazer(p, b, t); confere(rota + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); const g = t.gravacoes.filter(x => !/ver_como_encerrar/.test(x.url)); confere(rota + ': nada foi gravado', !g.length, g);
  } finally { await t.browser.close(); }
};
const ir = async (p, aba) => { await p.evaluate(a => { location.hash = '#/relatorios' + (a === 'opls' ? '' : '/' + a); }, aba); await espera(900); };
/** O que o relatório mostra: cada tabela (colunas e linhas, também das fechadas), cada número, botão, filtro e campo. */
const retratar = p => p.evaluate(() => {
  const t = e => (e.textContent || '').replace(/\s+/g, ' ').trim(), area = document.querySelector('[data-teste=relatorio]') || document.querySelector('.acn-main'), fora = e => e.closest('[aria-label="Relatório"]') || e.closest('.acn-tela-cab');
  return { tabelas: [...area.querySelectorAll('table')].map(x => ({ colunas: [...x.querySelectorAll('thead th')].map(t), linhas: [...x.querySelectorAll('tbody tr')].map(l => [...l.children].map(t).join(' | ')) })),
    numeros: [...area.querySelectorAll('.acn-kpi')].map(k => [...k.children].map(t).join(' = ')), botoes: [...area.querySelectorAll('button')].filter(e => !fora(e)).map(e => t(e) || e.getAttribute('aria-label')).filter(Boolean), campos: [...area.querySelectorAll('input, select')].filter(e => !fora(e)).map(e => e.type + ':' + (e.getAttribute('aria-label') || t(e.closest('.form-group')?.querySelector('label') || e)) + '=' + e.value) };
});
const retratos = async () => {
  const r = {};
  await cena('relatorios', {}, async p => {
    for (const a of IDS) { await ir(p, a); r[a] = await retratar(p); }
    await ir(p, 'comissoes'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Produção, Serralheria/.test(b.innerText.trim())).click()); await espera(1200); r['comissoes-producao'] = await retratar(p);
    await ir(p, 'recebenv'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Envios\/Entregas/.test(b.innerText.trim())).click()); await espera(400); r['recebenv-envios'] = await retratar(p);
    await ir(p, 'producao'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Agrupar/.test(b.innerText.trim())).click()); await espera(400); r['producao-junto'] = await retratar(p);
    await ir(p, 'custohora'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Mostrar$/.test(b.innerText.trim())).click()); await espera(400); r['custohora-pessoas'] = await retratar(p);
  });
  await cena('dashboard', {}, async p => { await espera(1500); r.dashboard = await retratar(p); });
  return r;
};
(async () => {
  if (RETRATO) { fs.writeFileSync(ARQ, JSON.stringify({ dia: D.HOJE, ...(await retratos()) }, null, 1)); console.log('retrato gravado', erros); return; }
})().catch(e => { console.error(e); process.exit(1); });
