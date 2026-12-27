// Testa as janelas do SAC (etapa 23, quarta fatia): as de cada passo da OS, as do lote e a Nova OS. Só dados inventados (sac_dados_inventados.cjs); nada chega ao banco de verdade.
// Compara com a versão anterior (`sac_janelas_de_antes.json`): títulos, campos, botões e textos de cada janela, e o que cada uma grava depois de preenchida e confirmada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_sac_janelas.cjs     SO=passos|nova|lote|fechar|cortes|layout-…   FOTOS=<pasta>
//   RETRATO=<arquivo> só grava o retrato da versão que está em BASE (foi assim que o de antes foi feito, no site publicado)
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./sac_dados_inventados.cjs'), { medir } = require('./medir.cjs'), BOTOES = require('./sac_botoes_de_antes.json');
const ARQ = path.join(__dirname, 'sac_janelas_de_antes.json'), RETRATO = process.env.RETRATO, ANTES = RETRATO ? {} : JSON.parse(fs.readFileSync(ARQ, 'utf8')), agora = {};
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
/** Compara com o retrato de antes: nada do que havia pode faltar; o que é novo (só o X de fechar) é dito em `podeSobrar`. */
const comparar = (nome, x, podeSobrar = []) => {
  agora[nome] = x; if (RETRATO) return; const a = ANTES[nome]; if (!a) { erros.push('sem retrato de antes: ' + nome); return; }
  for (const k of Object.keys(a)) { const faz = l => l.map(i => JSON.stringify(i)), A = faz(a[k]), B = faz(x[k] || []), resto = [...B], falta = A.filter(i => { const j = resto.indexOf(i); if (j < 0) return true; resto.splice(j, 1); return false; }), sobra = resto.filter(i => !podeSobrar.map(s => JSON.stringify(s)).includes(i)); confere(`${nome}: ${k}`, !falta.length && !sobra.length, { falta, sobra }); }
};
let vez = Promise.resolve(); const entrar = o => { const m = vez.then(() => abrir(o)); vez = m.catch(() => {}); return m; };
const ate = async (f, ms = 6000) => { const fim = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > fim) return x; await espera(100); } };
const arquivo = path.join(os.tmpdir(), 'zzteste-foto.png'); fs.writeFileSync(arquivo, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
const cena = async (o, fazer) => {
  const b = D.criar(), t = await entrar({ largura: 1440, altura: 900, visaoDoSac: 'tabela', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  try { await p.evaluateOnNewDocument(() => { window.open = () => null; }); await p.goto(BASE + '#/sac', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-sacv-tabela, [data-teste=cartao-os]', { timeout: 60000 }); await espera(1200); if (o.escuro) await p.evaluate(() => document.body.classList.add('dark')); await p.evaluate(AJUDAS); await fazer(p, b); confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); } finally { await t.browser.close(); }
};
const AJUDAS = () => {
  const visivel = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, limpo = s => (s || '').replace(/\s+/g, ' ').trim();
  window.__j = () => [...document.querySelectorAll('.modal-overlay')].filter(visivel).at(-1) || null;
  window.__clicar = (raiz, t) => { const e = [...raiz.querySelectorAll('button, [role=menuitem]')].filter(visivel).find(b => !b.disabled && limpo(b.innerText || b.getAttribute('aria-label')).startsWith(t)); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; };
  window.__retrato = () => { const j = window.__j(); if (!j) return null; const w = document.createTreeWalker(j, NodeFilter.SHOW_TEXT), t = []; while (w.nextNode()) { const x = limpo(w.currentNode.data).replace(/\d\d:\d\d/g, 'HH:MM'); if (x) t.push(x); } return { textos: t, campos: [...j.querySelectorAll('input, select, textarea')].map(e => [e.tagName, e.type, e.placeholder || '', e.type === 'checkbox' || e.type === 'radio' ? String(e.checked) : e.value, e.disabled, e.accept || '', !!e.multiple, e.min || '', e.max || '', e.tagName === 'SELECT' ? [...e.options].map(o => o.text).join('/') : '']), botoes: [...j.querySelectorAll('button')].map(b => [limpo(b.textContent) || b.getAttribute('aria-label') || '?', b.disabled]) }; };
  window.__por = (e, v) => { e.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, v); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.blur(); };
  window.__preencher = () => { const j = window.__j(); for (const e of j.querySelectorAll('input, select, textarea')) { if (e.disabled || !visivel(e) || ['file', 'checkbox', 'radio'].includes(e.type)) continue; const v = e.tagName === 'SELECT' ? [...e.options].filter(o => o.value && !o.disabled).at(-1)?.value : e.type === 'date' ? (e.max || '2027-01-20') : e.type === 'number' ? '2' : e.id === 'efo-doc' ? '11144477735' : e.inputMode === 'decimal' || /valor/i.test(e.id) ? '1234,50' : /R\$|0,00/.test(e.placeholder) ? '1234,50' : 'Texto de teste'; if (v) window.__por(e, v); } };
  window.__assinar = () => { const c = window.__j()?.querySelector('canvas'); if (!c) return; const r = c.getBoundingClientRect(), ev = (n, x, y) => c.dispatchEvent(new MouseEvent(n, { bubbles: true, clientX: r.left + x, clientY: r.top + y })); ev('mousedown', 20, 20); ev('mousemove', 60, 50); ev('mousemove', 120, 30); ev('mouseup', 120, 30); };
};
const linha = n => `tr[data-os^="${n}"]`;
const agir = async (p, n, acao) => {   // um botão da linha ou um item do menu ⋯
  if (await p.evaluate((s, t) => window.__clicar(document.querySelector(s).querySelector('td:last-child'), t), linha(n), acao)) { await espera(500); return; }
  await p.evaluate(s => document.querySelector(s + ' [aria-label="Mais ações da OS"]').click(), linha(n)); await espera(150);
  if (!await p.evaluate(t => window.__clicar(document.querySelector('[role=menu]'), t), acao)) throw new Error(`${n}: sem "${acao}"`); await espera(500);
};
const dialogo = p => p.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
const X = ['Fechar', false];
const FORA = /^(DADOS DA OS|MOVER A OS|ENCERRAR A OS|PDF|Acompanhamento|Compras|Serviço de terceiro|Atendimento é do Telecom|Tirar a marca|Aguardando Fiscal|Copiar OS)/;   // já no formato novo em outra fatia, ou sem janela
const rotulo = a => a.replace(/ \(R\$.*/, '');
const acoes = () => { const l = [], vistos = new Set(); for (const [n, { bt, menu }] of Object.entries(BOTOES)) for (const a of [...bt, ...menu]) { if (FORA.test(a)) continue; const comum = /^(Responsável|Financeiro|Anexar|Registrar|Cancelar OS|Previsão)/.test(a); if (comum && vistos.has(a)) continue; vistos.add(a); l.push([n, rotulo(a)]); } return l; };

const emPartes = async (lista, k, f) => { const fila = [...lista]; await Promise.all(Array.from({ length: k }, async () => { for (let x; (x = fila.shift());) { try { await f(x); } catch (e) { erros.push(`${JSON.stringify(x)} parou: ${String(e.stack || e).slice(0, 400)}`); } } })); };
/** Cada ação de cada OS, uma página por ação: retrato da janela, depois preenche, confirma e compara o que foi gravado. */
const passos = () => emPartes(acoes(), 5, async ([n, a]) => cena({}, async (p, b) => {
  const nome = `${n} ${a}`; await agir(p, n, a); const d = await dialogo(p); let r = await p.evaluate(() => window.__retrato());
  if (d) { comparar(nome + ' (pergunta)', { textos: [d] }); return; }
  if (!r) { comparar(nome + ' (sem janela)', { grava: b.gravacoes.map(g => g.tab), textos: [] }); return; }
  comparar(nome, r, [X, 'Fechar']);
  await p.evaluate(() => window.__preencher()); await espera(150); await p.evaluate(() => window.__assinar()); await espera(100); await p.evaluate(() => window.__clicar(window.__j(), 'Confirmar Assinatura')); await espera(200);
  const f = await p.$('.modal-overlay input[type=file]'); if (f) { await f.uploadFile(arquivo); await espera(200); }
  await p.evaluate(() => { const j = window.__j(); (j.querySelector('.acn-modal-rodape .acn-b-primario, .acn-modal-acoes .acn-b-primario, .acn-modal-rodape .acn-b-perigo') || { click() {} }).click(); }); await espera(900);
  for (let i = 0; i < 2 && await dialogo(p); i++) { await p.evaluate(() => { const c = document.querySelector('.acn-dialogo input, .acn-dialogo textarea'); if (c) window.__por(c, 'Motivo de teste'); const l = [...document.querySelectorAll('.acn-dialogo button')]; (l.find(x => !/^(Cancelar|Não|Voltar|Continuar|Fechar)/.test(x.innerText.trim())) || l[0]).click(); }); await espera(800); }
  const limpa = v => JSON.stringify(v, (k, x) => typeof x === 'string' ? x.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, 'QUANDO').replace(/\d{13}/g, 'MS').replace(/\d\d:\d\d(:\d\d)?/g, 'HH:MM').replace(/data:image[^"]+/, 'IMAGEM') : x);
  comparar(nome + ' (grava)', { gravacoes: b.gravacoes.filter(g => !/object\/sign/.test(g.url)).map(g => [g.tab, g.metodo, limpa(g.corpo).slice(0, 1500), g.url.replace(/^.*\/v1\//, '').replace(/\d{13}/g, 'MS').replace(/\d{4}-\d\d-\d\dT[^&]*/g, 'QUANDO')].join(' ')), avisos: [(await lerAlertas(p)).join(' | ').replace(/\d\d:\d\d/g, 'HH:MM')], aberta: [String(await p.evaluate(() => !!window.__j()))] });
}));
const abrirNova = async p => { await p.evaluate(() => window.__clicar(document.querySelector('.acn-sacv'), 'Nova OS')); await espera(700); };
const nova = async () => {
  await cena({}, async p => {
    await abrirNova(p); comparar('Nova OS', await p.evaluate(() => window.__retrato()), [X]);
    await p.evaluate(() => { const d = document.querySelector('[data-teste=mais-dados]'); if (d && !d.open) d.querySelector('summary').click(); }); await espera(300); comparar('Nova OS: mais dados', await p.evaluate(() => window.__retrato()), [X]);
    await p.evaluate(() => window.__clicar(window.__j(), 'novo')); await espera(500); comparar('Novo equipamento', await p.evaluate(() => window.__retrato()), [X]); await p.evaluate(() => window.__clicar(window.__j(), 'Cancelar')); await espera(300);
    for (let i = 0; i < 6; i++) { const ha = await p.evaluate(k => { const c = window.__j().querySelectorAll('input[type=checkbox], input[type=radio]')[k]; if (!c) return false; c.click(); return true; }, i); await espera(500); if (ha) comparar('Nova OS: caixa ' + (i + 1), await p.evaluate(() => window.__retrato()), [X]); }
  });
  await cena({}, async p => { await abrirNova(p); const n = await p.evaluate(() => { const s = [...window.__j().querySelectorAll('select')].find(x => [...x.options].some(o => o.text === 'Garantia')); return [...s.options].map(o => o.value).filter(Boolean); }); for (const v of n) { await p.evaluate(x => { const s = [...window.__j().querySelectorAll('select')].find(q => [...q.options].some(o => o.text === 'Garantia')); window.__por(s, x); }, v); await espera(600); comparar('Nova OS: tipo ' + v, await p.evaluate(() => window.__retrato()), [X]); } });
  for (const lote of [false, true]) await cena({}, async (p, b) => {
    await abrirNova(p); await p.evaluate(() => window.__preencher()); await espera(400);
    if (lote) { await p.evaluate(() => { const c = [...window.__j().querySelectorAll('label')].find(l => /Criar uma OS para cada/.test(l.innerText)).querySelector('input'); if (!c.checked) c.click(); }); await espera(400); comparar('Nova OS: dois equipamentos, em lote', await p.evaluate(() => window.__retrato()), [X]); }
    await p.evaluate(() => window.__preencher()); await espera(400); await p.evaluate(() => window.__clicar(window.__j(), 'ABRIR OS')); await espera(4000);
    comparar('Nova OS: grava' + (lote ? ' em lote' : ''), { gravacoes: b.gravacoes.map(g => g.tab + ' ' + g.metodo + ' ' + Object.entries(g.corpo).filter(([k]) => !/_em$|^data_|id$/.test(k)).map(([k, v]) => k + '=' + JSON.stringify(v)).sort().join(' ').replace(/OS-0\d+/g, 'OS-N').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'QUANDO').replace(/\d\d:\d\d(:\d\d)?/g, 'HH:MM').slice(0, 1700)), avisos: [(await lerAlertas(p)).join(' | ').replace(/OS-0\d+/g, 'OS-N')], aberta: [String(await p.evaluate(() => !!window.__j()))] });
  });
};
const lote = () => cena({ visaoDoSac: 'quadro' }, async (p, b) => {
  const L = t => p.evaluate(x => window.__clicar(document.querySelector('[data-teste=cartao-lote]'), x), t);
  await L('Registrar'); await espera(600); comparar('Lote: registrar', await p.evaluate(() => window.__retrato()), [X]); await p.evaluate(() => window.__clicar(window.__j(), 'Desmarcar')); await espera(200); await p.evaluate(() => window.__clicar(window.__j(), 'Registrar')); await espera(300); comparar('Lote: registrar sem marcar', await p.evaluate(() => window.__retrato()), [X]); await p.evaluate(() => window.__clicar(window.__j(), 'Cancelar')); await espera(300);
  await L('Passar as OS'); await espera(600); const n = await p.evaluate(() => [...document.querySelector('#passagem-escolha').options].map(o => o.value));
  for (const v of n) { await p.evaluate(x => window.__por(document.querySelector('#passagem-escolha'), x), v); await espera(250); comparar('Lote: passar ' + v, await p.evaluate(() => window.__retrato()), [X]); }
  confere('lote: nada gravado só de olhar', !b.gravacoes.length, b.gravacoes);
});
const fechar = () => cena({}, async p => {   // R15: digitou, clicou fora ou no X: pergunta (é o ouvinte do sistema)
  for (const [n, a] of [['OS-0111', 'Itens'], ['OS-0103', 'Enviar'], ['OS-0101', 'Financeiro']]) {
    await agir(p, n, a); await p.evaluate(() => { const j = window.__j(); j.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); j.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); j.click(); }); await espera(500); confere(a + ': clicar fora fecha a janela intacta', !(await p.evaluate(() => !!window.__j())) && !(await dialogo(p)), await dialogo(p));
    await agir(p, n, a); await p.evaluate(() => window.__preencher()); await espera(200); await p.evaluate(() => { const j = window.__j(); j.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); j.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); j.click(); }); await espera(500); confere(a + ': mexida, clicar fora pergunta', /sem salvar|Continuar/i.test(await dialogo(p)), await dialogo(p));
    await p.evaluate(() => window.__clicar(document.querySelector('.acn-dialogo'), 'Continuar')); await espera(300); confere(a + ': continuar mantém', await p.evaluate(() => !!window.__j())); await p.evaluate(() => window.__clicar(window.__j().querySelector('.acn-modal-rodape'), 'Cancelar') || window.__clicar(window.__j().querySelector('.acn-modal-rodape'), 'Fechar')); await espera(400);
    if (await dialogo(p)) await p.evaluate(() => window.__clicar(document.querySelector('.acn-dialogo'), 'Fechar sem')); await espera(300);
  }
});
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 360, altura: 740, toque: true, escuro: true } };
const VER = [['OS-0111', 'Itens'], ['OS-0117', 'Enviar ao Fiscal'], ['OS-0115', 'Resolver'], ['OS-0104', 'Aprovar'], ['OS-0104', 'Reprovar'], ['OS-0109', 'Entrega'], ['OS-0103', 'Enviar'], ['OS-0112', 'Aprovado'], ['OS-0114', 'Aceite'], ['OS-0107', 'Enviar ao Fiscal'], ['OS-0101', 'Anexar'], ['OS-0101', 'Responsável'], ['OS-0101', 'Financeiro'], ['OS-0101', 'Registrar'], ['OS-0101', 'Mover para Aprovado'], ['OS-0118', 'Previsão'], ['OS-0121', 'Passar as OS']];
const layout = {}; for (const [t, o] of Object.entries(TAM)) layout['layout-' + t] = () => cena(o, async p => {
  const ver = async nome => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `jan-${t}-${nome}.png`) }); const m = await medir(p, '.acn-vn-janela'); confere(`layout ${t} ${nome}`, !m.length, m); };
  for (const [n, a] of VER) { await agir(p, n, a); if (!await p.evaluate(() => !!window.__j())) { confere(`layout ${t} ${n} ${a}: abriu`, false, await dialogo(p)); await p.keyboard.press('Escape'); continue; } await ver(`${n}-${a.replace(/\W+/g, '')}`); await p.evaluate(() => window.__clicar(window.__j(), 'Fechar')); await espera(250); }
  await abrirNova(p); await ver('nova'); await p.evaluate(() => { document.querySelector('[data-teste=mais-dados] summary')?.click(); document.querySelector('[data-teste=mais-dados]')?.scrollIntoView(); }); await espera(300); await ver('nova-mais');
});
const cortes = async () => { for (const o of [{}, { largura: 820, altura: 1180, toque: true }]) await cena(o, async p => {   // nada digitado sai cortado do campo (achado da revisão, 27/12/2026)
  await agir(p, 'OS-0111', 'Itens'); await p.evaluate(() => { const c = window.__j().querySelectorAll('tbody input'); ['SIR-100200', 'Sirene', '1250', '125000,00'].forEach((v, i) => window.__por(c[i], v)); }); await espera(300);
  const r = await p.evaluate(() => [...window.__j().querySelectorAll('tbody input')].map(e => [e.value, e.scrollWidth - e.clientWidth])); confere('itens da cotação: nada cortado ' + (o.largura || 1440), r.every(x => x[1] <= 0), r);
}); };
(async () => {
  const partes = { passos, nova, lote, ...(RETRATO ? {} : { fechar, cortes, ...layout }) }, so = process.env.SO && process.env.SO.split(','), fila = Object.entries(partes).filter(([n]) => !so || so.includes(n));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda()]);
  if (RETRATO) fs.writeFileSync(RETRATO, JSON.stringify(Object.fromEntries(Object.entries(agora).sort()), null, 0).replace(/\},"/g, '},\n"') + '\n');
  for (const e of erros) console.log('FALHA ' + e); console.log(`${certos} conferências certas, ${erros.length} falha(s)` + (RETRATO ? `, ${Object.keys(agora).length} retratos` : '')); process.exit(erros.length ? 1 : 0);
})();
