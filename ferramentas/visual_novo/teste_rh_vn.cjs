// Testa o RH, as Comissões e o Ponto no visual novo (etapa 22), com um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_rh_vn.cjs     SO=pessoas|janelas|…|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./rh_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ate = async (f, ms = 6000) => { const fim = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > fim) return x; await espera(100); } };
const clicar = async (p, s, t, ms = 350) => {
  const ok = await ate(() => p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !b.disabled && (!q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q))); if (!e) return false; e.click(); return true; }, s, t, V));
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v, ms = 250) => { await p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); const proto = Object.getPrototypeOf(i); Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v); await espera(ms); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'rh-' + n + '.png') }) : null);
async function abrirEm(rota, o = {}) {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDosCadastros: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector(o.pronta || '.acn-rh', { timeout: 45000 }); await ate(async () => !/Carregando/.test(await texto(p, '.acn-vn-tela')), 20000);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(400); }
  await espera(300); return { ...t, p, b };
}
const cena = async (nome, rota, o, fazer) => { const t = await abrirEm(rota, o); try { await fazer(t.p, t.b, t); confere(nome + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); } finally { await t.browser.close(); } };
const ITEM = '.acn-vn-item-abrir', DET = '.acn-vn-detalhe ', TOPO = '.acn-pcp-topo ', J = '.acn-vn-janela ', PE = J + '.acn-modal-rodape button', VISAO = '.acn-vn-visao button', FAIXAS = '.acn-pcp-faixas', ACOES = DET + '.acn-vn-acoes button';
const item = async (p, t, ms = 700) => { if (!await ate(() => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); e?.click(); return !!e; }, ITEM, t))) throw new Error('sem ' + t); await espera(ms); };
const responder = async (p, escreve, ms = 900) => { await p.waitForSelector('.acn-dialogo', { timeout: 8000 }); await espera(150); const t = await texto(p, '.acn-dialogo'); if (escreve !== undefined) await por(p, '.acn-dialogo input, .acn-dialogo textarea', escreve); await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario'))?.click()); await espera(ms); return t; };
const hash = p => p.evaluate(() => location.hash), de = (b, nome, m) => b.gravacoes.filter(g => g.nome === nome && (!m || g.metodo === m)), grupos = p => textos(p, '.acn-vn-grupo'), linhas = p => textos(p, ITEM), avisos = p => texto(p, '.acn-aviso, .acn-toast, [role="status"], [role="alert"]');
const campo = async (p, rotulo, v) => { await p.evaluate((s, r) => { document.querySelectorAll('[data-campo-teste]').forEach(e => e.removeAttribute('data-campo-teste')); const l = [...document.querySelectorAll(s + 'label')].find(x => x.innerText.trim().startsWith(r)); const i = l?.querySelector('input, select, textarea'); if (!i) throw new Error('sem campo ' + r); i.setAttribute('data-campo-teste', '1'); }, J, rotulo); await por(p, '[data-campo-teste]', v); };
const janela = p => p.waitForSelector(J, { timeout: 8000 }).then(() => espera(350)), nb = s => s.replace(/\u00a0/g, ' ');

const espia = () => cena('espia', 'rh', {}, async (p, b, t) => {
  for (const r of ['rh', 'rh/colaboradores', 'rh/ponto', 'rh/ponto/tratar', 'rh/ponto/mes', 'rh/ponto/extras', 'rh/ponto/horas', 'rh/ponto/vinculos', 'rh/comissoes', 'rh/relatorios', 'rh/autorizacoes']) {
    await p.evaluate(h => { location.hash = '#/' + h; }, r); await espera(1300); await foto(p, 'e-' + r.replace(/\//g, '-'));
    if (await p.$(ITEM)) { await p.click(ITEM); await espera(900); await foto(p, 'e-' + r.replace(/\//g, '-') + '-ficha'); }
  }
});
(async () => {
  const cenas = { espia };
  const fila = Object.entries(cenas).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || (s === 'layout' && n.startsWith('layout')) || (s === 'funcao' && !n.startsWith('layout'))));
  const um = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]}: parou: ${String(e.message || e).slice(0, 400)}`); } } };
  await Promise.all(Array.from({ length: 5 }, um));
  for (const e of erros) console.log('ERRO ' + e);
  console.log(`${certos} certos, ${erros.length} erros`);
  process.exit(erros.length ? 1 : 0);
})();
