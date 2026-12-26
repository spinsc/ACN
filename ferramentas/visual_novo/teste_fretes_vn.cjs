// Testa os Fretes e as Retiradas da Logística no visual novo (etapa 12): Quadro, Lista, Tabela, Retiradas, a janela do frete, o frete novo, quem não vê valores, leitura recusada e o layout.
// Banco de mentira (logistica_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_fretes_vn.cjs     SO=quadro|lista|retiradas|operador|falha|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./logistica_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'fre-' + n + '.png') }) : null);
async function abrirEm(rota, o = {}) {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDasRetiradas: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/logistica/fretes' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-fre .acn-vn-kc, .acn-fre .acn-vn-item, .acn-fre table, .acn-fre .acn-faixa', { timeout: 60000 }); await espera(900);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p, b };
}
const CART = f => `.acn-fre-card[data-frete="${f.id}"]`, J = '.acn-fre-jan ', ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-do-frete] ', VISAO = '.acn-fre-barra .acn-vn-visao button', MENU = '[role=menuitem]';
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(450));
const menuDe = async (p, raiz) => { await clicar(p, raiz + ' button[aria-label^="Mais ações"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(150); return l.join('|'); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const hash = p => p.evaluate(() => location.hash);

async function quadro() {
  const t = await abrirEm(''), { p, b } = t;
  try {
    const cols = await p.evaluate(() => [...document.querySelectorAll('.acn-fre-col')].map(c => c.querySelector('h4').innerText + ' ' + c.querySelector('em').innerText).join('|'));
    confere('cinco colunas com a contagem', cols === 'Em cotação 3|Aguardando aprovação 1|Pronto para sair 1|Em trânsito 2|Entregue 1', cols);
    confere('quatro visões, com a contagem das retiradas', (await textos(p, VISAO)).join('|') === 'Quadro|Lista|Tabela|Retiradas 1', await textos(p, VISAO));
    confere('os cinco números', (await textos(p, '.acn-fre-kpi .val')).join() === '3,1,2,4,1', await textos(p, '.acn-fre-kpi'));
    const tom = f => p.$eval(CART(f), e => e.dataset.tom);
    confere('vermelho só em quem pede ação', await tom(b.F.parado) === 'ruim' && await tom(b.F.aprov) === 'ruim' && await tom(b.F.semCot) === 'neutro');
    confere('a borda vermelha se vê', await p.$eval(CART(b.F.parado), e => getComputedStyle(e).borderLeftColor) !== await p.$eval(CART(b.F.semCot), e => getComputedStyle(e).borderLeftColor));
    confere('aproveitamento recolhido, abre com os envios', !(await textos(p, '.acn-aprov-grupo')).length); await clicar(p, '.acn-fre-aprov-cab button', '');
    confere('aproveitamento aberto: prazo e juntar', /2 envios/.test(await texto(p, '.acn-aprov-grupo')) && (await textos(p, '.acn-aprov-grupo button')).join() === 'Juntar numa carga' && (await textos(p, '.acn-aprov-janela select')).length === 1, await texto(p, '.acn-aprov-grupo'));
    confere('saída conjunta com Ver e Registrar', (await textos(p, '[data-teste=saidas-conjuntas] button')).join('|') === 'Ver|Registrar a saída');
    await clicar(p, CART(b.F.entrada) + ' .acn-vn-kc-codigo', '', 900);
    confere('o nome abre a janela, com o endereço', /Baterias/.test(await texto(p, J + 'h1')) && (await hash(p)).endsWith('/frete/' + b.F.entrada.id), await hash(p));
    confere('rodapé: confirmar primeiro, desligado; o que falta por extenso', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Confirmar transportadora|Fechar|Cancelar frete' && /Falta escolher a transportadora vencedora e escrever a justificativa/.test(await texto(p, J + '.acn-modal-rodape')), await textos(p, J + '.acn-modal-rodape button'));
    confere('ao lado: data, dados e embalagem', /Entrega prevista/.test(await texto(p, J + '.acn-vn-janela-lado')) && /Empresa do frete/i.test(await texto(p, J + '.acn-vn-janela-lado')) && /Editar embalagem/.test(await texto(p, J + '.acn-vn-janela-lado')) && /Copiar pedido de cotação/.test(await texto(p, J + '.acn-vn-janela-lado')));
    await clicar(p, J + 'button', 'Editar embalagem'); confere('os cinco campos da embalagem', (await p.$$(J + '#emb-vol,' + J + '#emb-peso,' + J + '#emb-alt,' + J + '#emb-larg,' + J + '#emb-comp')).length === 5);
    await por(p, '#emb-peso', '30,5'); await clicar(p, J + 'button', 'Salvar embalagem', 900); confere('gravou o peso', b.F.entrada.peso_total === 30.5, b.F.entrada.peso_total);
    await clicar(p, J + 'button[aria-label=Fechar]', '', 700); confere('o X fecha e tira o endereço', !(await textos(p, J)).length && (await hash(p)) === '#/logistica/fretes', await hash(p));
    await clicar(p, CART(b.F.pronto), '', 800); confere('pronto para sair: registrar a saída do grupo', (await textos(p, J + '.acn-modal-rodape button'))[0] === 'Registrar a saída do grupo', await textos(p, J + '.acn-modal-rodape button')); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await clicar(p, CART(b.F.parado), '', 800); confere('em trânsito: CT-e, rastreio, canhoto e retirada', /CT-e e rastreio/.test(await texto(p, J)) && /Canhoto obrigatório/.test(await texto(p, J)) && !!(await p.$(J + '[data-teste=retirada-do-frete]')) && /Retirada da carga/i.test(await texto(p, J)) && await p.$eval(J + '.acn-modal-rodape button', e => e.disabled));
    await clicar(p, J + '[data-teste=retirada-do-frete] button', 'Carga retirada', 600); const vao = await p.evaluate(() => { const j = document.querySelector('.acn-ret-jan').getBoundingClientRect(), m = document.querySelector('.acn-ret-jan .acn-vn-janela-meio').getBoundingClientRect(); return [m.left - j.left, j.right - m.right]; }); confere('a janela da retirada, aberta de dentro da do frete, não sai torta', Math.abs(vao[0] - vao[1]) < 20, vao);
    await clicar(p, '.acn-ret-jan button', 'Cancelar'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await p.evaluate(() => { window.__aba = document.querySelector('[role=tab][aria-selected=true]'); }); await clicar(p, '[role=tab]', 'Relatório', 900); confere('trocar de aba não refaz a barra de abas', await p.evaluate(() => window.__aba.isConnected)); await clicar(p, '[role=tab]', 'Fretes', 1500);
    await clicar(p, '.acn-fre-barra button', 'Novo frete'); await por(p, '#nf-desc', 'Frete do teste'); await clicar(p, '.acn-fre-jan-novo button', 'Registrar frete', 1200);
    confere('o frete novo aparece no quadro', /Frete do teste/.test(await texto(p, '.acn-fre-col[data-coluna=cotacao]')) && !(await textos(p, '.acn-fre-jan-novo')).length);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function lista() {
  const t = await abrirEm('?visao=lista'), { p, b } = t;
  try {
    const sel = f => p.evaluate(id => [...document.querySelectorAll('.acn-vn-item')].some(e => e.innerText.includes(id)), f.descricao);
    confere('entregue começa recolhido', !(await sel(b.F.entregue)) && /ENTREGUE · 1/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    const naLista = {};
    for (const f of [b.F.semCot, b.F.entrada, b.F.aprov, b.F.pronto, b.F.parado, b.F.rastro]) { await abrirItem(p, f.descricao); naLista[f.id] = [(await textos(p, DET + '.acn-vn-acoes > button'))[0], await menuDe(p, DET + '.acn-vn-acoes')]; }
    confere('o detalhe diz rota, carga, etapa e o porquê de cada selo', /Joinville\/SC → Palhoça\/SC/.test(await texto(p, DET)) && /35260812345678/.test(await texto(p, DET)) && (await textos(p, DET + '.acn-fre-etapa')).length === 4);
    await clicar(p, DET + '.acn-vn-acoes > button', '', 900); confere('o botão do detalhe abre a janela do passo', /Peças compradas/.test(await texto(p, J + 'h1'))); await clicar(p, J + '.acn-modal-rodape button', 'Fechar', 700);
    confere('fechar volta à Lista com o frete aberto', /Peças compradas/.test(await texto(p, DET + 'h1')) && /visao=lista/.test(await hash(p)), await hash(p));
    await abrirItem(p, b.F.semCot.descricao); await clicar(p, DET + 'button[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, 'Cancelar frete'); await por(p, '.acn-dialogo-campo', 'Cliente desistiu'); await clicar(p, '.acn-dialogo-btn.primario, .acn-dialogo-btn.perigo', '', 1200);
    confere('cancelado: sai da lista, o detalhe mostra a situação de agora e não oferece cancelar de novo', b.F.semCot.status === 'Cancelado' && /Cancelado/.test(await texto(p, DET + '.acn-vn-titulo')) && !/Cancelar frete/.test(await menuDe(p, DET + '.acn-vn-acoes')), await texto(p, DET + '.acn-vn-titulo'));
    await clicar(p, VISAO, 'Tabela', 700); confere('a Tabela vai ao endereço e tem as sete colunas', /visao=tabela/.test(await hash(p)) && (await textos(p, '.acn-fre-lista thead th')).length === 7);
    for (const f of [b.F.entrada, b.F.aprov, b.F.pronto, b.F.parado, b.F.rastro]) { const tr = `.acn-fre-lista tr[data-frete="${f.id}"]`; const la = [(await textos(p, tr + ' td:last-child button'))[0], await menuDe(p, tr)]; confere('mesmo botão e menu na Lista e na Tabela: ' + f.descricao, JSON.stringify(la) === JSON.stringify(naLista[f.id]), [la, naLista[f.id]]); }
    semErro(t);
  } finally { await t.browser.close(); }
}
async function retiradas() {
  const t = await abrirEm('?visao=retiradas'), { p, b } = t, R = '[data-teste=detalhe-da-retirada] ';
  try {
    await abrirItem(p, 'A9007.2612'); confere('a carga ao lado: quem, quando e volumes', /Motorista do cliente/.test(await texto(p, R)) && /FOB/.test(await texto(p, R)));
    confere('menu da retirada', await menuDe(p, R) === 'Registrar a carga retirada|Mudar a coleta combinada|Cancelar o registro', await menuDe(p, R));
    await clicar(p, R + 'button', 'Carga retirada', 600); await clicar(p, '[data-teste=janela-registrar-retirada] .acn-modal-rodape button', 'Registrar', 1200);
    confere('registrou, fechou a janela e o detalhe mostra a leitura de agora', !!b.retiradas[0].retirada_em && !(await textos(p, '[data-teste=janela-registrar-retirada]')).length && /Retirada em/.test(await texto(p, R)) && !(await textos(p, R + 'button')).includes('Carga retirada'), await texto(p, R));
    await clicar(p, '[aria-label="Como mostrar as retiradas"] button', 'Tabela', 500); confere('a Tabela e a página que rola', (await textos(p, '.acn-ret-lista thead th')).length === 7 || /Nenhuma carga com este filtro/.test(await texto(p, '.acn-ret'))); confere('lembrada no navegador', await p.evaluate(() => localStorage.getItem('acn_retiradas_visao')) === 'tabela');
    await clicar(p, '[aria-label="Como mostrar as retiradas"] button', 'Lista', 500); await clicar(p, '[aria-label="Filtrar retiradas"] button', 'Em trânsito', 500); await abrirItem(p, 'A9006.2612');
    await clicar(p, R + 'button[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, 'Combinar a coleta', 500); await por(p, '#ret-comb-quando', b.dia(2) + 'T09:00'); await clicar(p, '[data-teste=janela-combinar-retirada] .acn-modal-rodape button', 'Combinar', 1200);
    confere('combinar a que não tinha registro: o detalhe aberto mostra a data nova', /09:00/.test(await texto(p, R)) && !/retirada não registrada/.test(await texto(p, R)), await texto(p, R));
    await clicar(p, R + 'button[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, 'Mudar a coleta', 500); confere('mudar abre com a data combinada (nunca vazia)', await p.$eval('#ret-comb-quando', e => e.value) === b.dia(2) + 'T09:00', await p.$eval('#ret-comb-quando', e => e.value));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function operador() {
  for (const v of ['', '?visao=lista', '?visao=tabela']) {
    const t = await abrirEm(v, { usuario: D.LOGISTICA }), { p, b } = t;
    try { if (v === '?visao=lista') await abrirItem(p, b.F.parado.descricao); confere('quem não vê valores não vê dinheiro ' + v, !/R\$/.test(await texto(p, '.acn-fre'))); if (!v) { await clicar(p, CART(b.F.aprov), '', 900); confere('não aprova: botões desligados', await p.$$eval(J + '.acn-modal-rodape button', l => l.slice(0, 2).every(x => x.disabled)) && !/R\$ ?\d/.test(await texto(p, J)), await texto(p, J)); } semErro(t); } finally { await t.browser.close(); }
  }
}
async function falha() {
  for (const v of ['', '?visao=lista']) { const t = await abrirEm(v, { antes: b => { b.falha.fretes = true; } }); try { const x = await texto(t.p, '.acn-fre'); confere('leitura recusada avisa e não diz que não há frete ' + v, /Não foi possível ler os fretes/.test(x) && !/Nenhum frete/.test(x), x.slice(0, 300)); semErro(t); } finally { await t.browser.close(); } }
  const t = await abrirEm('?visao=retiradas', { antes: b => { b.falha.retiradas = true; } }); try { const x = await texto(t.p, '.acn-ret'); confere('retiradas recusadas', /Não foi possível ler as retiradas/.test(x) && !/Nenhuma/.test(x), x); } finally { await t.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).flatMap(([n, o]) => ['quadro', 'lista'].map(q => [`layout-${n}-${q}`, async () => {
  const t = await abrirEm(q === 'lista' ? '?visao=lista' : '', o), { p, b } = t;
  const mede = async (parte, raiz) => { await foto(p, `${n}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`layout ${n} ${parte}`, !r.length, r); };
  try {
    if (q === 'quadro') {
      await mede('quadro', '.acn-fre');
      for (const [k, f] of [['cotacao', b.F.entrada], ['aprovacao', b.F.aprov], ['transito', b.F.parado]]) { await p.evaluate(id => { location.hash = '#/logistica/frete/' + id; }, f.id); await p.waitForSelector(J, { timeout: 15000 }); await espera(900); await mede('janela-' + k, '.acn-fre-jan'); await clicar(p, J + 'button[aria-label=Fechar]', '', 600); }
      await clicar(p, '.acn-fre-barra button', 'Novo frete', 500); await mede('novo', '.acn-fre-jan-novo');
    } else {
      await mede('lista', '.acn-fre'); await abrirItem(p, b.F.parado.descricao); await mede('detalhe', '.acn-fre'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '');
      await clicar(p, VISAO, 'Tabela', 700); await mede('tabela', '.acn-fre'); await clicar(p, VISAO, 'Retiradas', 700); await mede('retiradas', '.acn-fre'); await abrirItem(p, 'A9007.2612'); await mede('retirada', '.acn-fre'); await clicar(p, '[data-teste=detalhe-da-retirada] button', 'Carga retirada', 700); await mede('registrar', '.acn-ret-jan');
    }
    semErro(t);
  } finally { await t.browser.close(); }
}])));
(async () => {
  const partes = { quadro, lista, retiradas, operador, falha, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
