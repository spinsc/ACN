// Testa o Aguardando Recebimento, o Histórico e o Relatório da Logística no visual novo (etapa 12): Lista, Tabela, Recebidos hoje, Volta do pátio, as janelas, quem não vê valores, leitura recusada e o layout.
// Banco de mentira (recebimento_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_recebimento_vn.cjs     SO=lista|tabela|receber|historico|relatorio|operador|falha|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./recebimento_dados_inventados.cjs'), { medir } = require('./medir.cjs');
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
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'rec-' + n + '.png') }) : null);
async function abrirEm(rota, o = {}) {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDaLogistica: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/logistica/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-log .acn-vn-item, .acn-log table, .acn-log .acn-faixa', { timeout: 60000 }); await espera(1200);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p, b };
}
const J = '.acn-vn-janela ', ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-do-recebimento] ', VISAO = '.acn-log .acn-vn-visao button', MENU = '[role=menuitem]';
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(450));
const menuDe = async (p, raiz) => { await clicar(p, raiz + ' button[aria-label^="Mais ações"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(150); return l.join('|'); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const hash = p => p.evaluate(() => location.hash);
const TODOS = ['atrasado', 'coletado', 'hoje', 'varios', 'parcial'];

async function lista() {
  const t = await abrirEm('recebimento'), { p, b } = t;
  try {
    confere('abre na Lista, com as quatro visões e as contagens', (await textos(p, VISAO)).join('|') === 'Lista|Tabela|Recebidos hoje 1|Volta do pátio 2', await textos(p, VISAO));
    confere('os grupos por previsão', /ATRASADA.*COLETADA.*HOJE.*DIAS.*DEPOIS/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    confere('seis entregas de cinco pedidos', (await textos(p, ITEM)).length === 6 && /\(5 · 6 entregas de fornecedores\)/.test(await texto(p, '.acn-rec-conta')), await textos(p, ITEM));
    confere('o retorno atrasado do pátio avisa na Lista', /1 saída do pátio com o retorno atrasado/.test(await texto(p, '.acn-pcp-faixas')), await texto(p, '.acn-pcp-faixas'));
    await abrirItem(p, b.P.atrasado.numero_pedido); await foto(p, 'lista');
    const d = await texto(p, DET); confere('o detalhe do atrasado: selo, previsão, valor, itens e para onde levar', /atrasado/i.test(d) && /R\$ 1\.501,00/.test(d) && /Parafuso sextavado M8 x 40/.test(d) && /Arruela lisa/.test(d) && /Almoxarifado/.test(d) && /Pessoa Inventada/.test(d), d);
    confere('Receber primeiro, Ver pedido e o menu', (await textos(p, DET + '.acn-vn-acoes button')).join('|').startsWith('Receber|Ver pedido|Mais ações'), await textos(p, DET + '.acn-vn-acoes button'));
    confere('o menu imprime a lista e as etiquetas', (await menuDe(p, DET)) === 'Imprimir a lista|Imprimir etiquetas');
    await abrirItem(p, 'Racks Inventados'); confere('o que a Engenharia espera: aviso e botão', /Engenharia espera item desta compra/.test(await texto(p, DET)) && (await textos(p, DET + 'button')).includes('Avisar a Engenharia'), await textos(p, DET + 'button'));
    confere('só os itens deste fornecedor', (await textos(p, DET + 'tbody tr')).length === 1);
    await clicar(p, DET + 'button', 'Avisar a Engenharia', 900); confere('Avisar a Engenharia abre a chegada de itens', /Chegada de itens — OC-2026-0904/.test(await texto(p, J + 'h1')), await texto(p, J)); await foto(p, 'chegada'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await abrirItem(p, 'Barras Inventadas'); confere('o outro fornecedor não tem o botão da Engenharia', !(await textos(p, DET + 'button')).includes('Avisar a Engenharia'));
    await abrirItem(p, b.P.parcial.numero_pedido); confere('o parcial mostra o que falta', /Parcial/.test(await texto(p, DET)) && /Falta chegar/.test(await texto(p, DET)) && /6/.test((await textos(p, DET + 'tbody tr'))[0]) && /30/.test((await textos(p, DET + 'tbody tr'))[1]), await textos(p, DET + 'tbody tr'));
    await clicar(p, DET + 'button', 'Ver pedido', 900); const v = await texto(p, J); confere('Ver pedido: itens, para quem, anexos e o botão de receber', /O que deve chegar/i.test(v) && /Para quem é/i.test(v) && /Anexos do pedido/i.test(v) && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Receber este pedido|Fechar', v); await foto(p, 'ver-pedido'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await por(p, '[data-busca-fila]', 'antena'); await espera(500); confere('a busca acha pelo item', (await textos(p, ITEM)).length === 1 && /Eletrônica/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await por(p, '[data-busca-fila]', 'nada disso'); await espera(500); confere('busca sem resultado diz isso', /Nenhuma entrega com esta busca/.test(await texto(p, '[data-fila-vazia]'))); await por(p, '[data-busca-fila]', ''); await espera(400);
    await clicar(p, '[data-barra-fila] .acn-chips button', 'Atrasadas'); confere('o filtro vai ao endereço', /fila=atrasadas/.test(await hash(p)) && (await textos(p, ITEM)).length === 1, await hash(p)); await clicar(p, '[data-barra-fila] .acn-chips button', 'Todas');
    await p.select('[data-barra-fila] select', 'fornecedor'); await espera(400); confere('noutra ordem, sem grupos', !(await textos(p, '.acn-vn-grupo')).length && (await textos(p, ITEM)).length === 6);
    await p.evaluate(() => document.querySelectorAll('.acn-rec-caixa input')[0].click()); await espera(300); confere('marcar na Lista mostra a barra da mesma NF', !!(await p.$('[data-barra-marcadas]')));
    await clicar(p, VISAO, 'Recebidos hoje'); confere('recebidos do dia, com a NF e a etiqueta', /7001/.test(await texto(p, '[data-recebidos-do-dia]')) && /Etiqueta/.test(await texto(p, '[data-recebidos-do-dia]')) && !(await textos(p, ITEM)).length, await texto(p, '[data-recebidos-do-dia]')); await foto(p, 'dia');
    await clicar(p, '[data-recebidos-do-dia] button', 'Fotos', 700); confere('as fotos do recebimento abrem', /Fotos — /.test(await texto(p, J + 'h1'))); await clicar(p, J + 'button[aria-label=Fechar]', '');
    await clicar(p, VISAO, 'Volta do pátio'); confere('o pátio: as duas saídas e o registrar retorno', (await textos(p, '.acn-rec-patio tbody tr')).length === 2 && /Registrar retorno/.test(await texto(p, '.acn-rec-patio')), await textos(p, '.acn-rec-patio tbody tr')); await foto(p, 'patio');
    semErro(t);
  } finally { await t.browser.close(); }
}
async function tabela() {
  const t = await abrirEm('recebimento'), { p, b } = t;
  try {
    const naLista = {}; for (const k of TODOS) { await abrirItem(p, b.P[k].numero_pedido); naLista[k] = (await textos(p, DET + '.acn-vn-acoes button')).filter(x => !/^Mais/.test(x)).sort().join('|') + ' ⋯ ' + await menuDe(p, DET); }
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'tabela');
    confere('as colunas de sempre', (await textos(p, '.acn-rec-card thead th')).join('|').toUpperCase() === 'MESMA NF|PEDIDO / OC|O QUE DEVE CHEGAR|FORNECEDOR|QTD|VALOR|PREVISÃO|AÇÃO', await textos(p, '.acn-rec-card thead th'));
    for (const k of TODOS) { const l = `.acn-rec-card tr[data-recebimento-pedido="${b.P[k].numero_pedido}"]`; const la = await p.evaluate(s => [...document.querySelector(s).querySelectorAll('td:last-child button')].map(x => x.innerText.trim()).filter(Boolean).sort().join('|'), l); confere('os mesmos botões na Lista e na Tabela: ' + k, la + ' ⋯ ' + await menuDe(p, l) === naLista[k], [la, naLista[k]]); }
    confere('embaixo, como antes: os recebidos do dia e o pátio', (await textos(p, '[data-recebidos-do-dia]')).length === 1 && (await textos(p, '.acn-rec-patio')).length === 1);
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-rec-card table', { timeout: 20000 }).catch(() => {}); confere('a Tabela fica lembrada', (await textos(p, '.acn-rec-card table')).length === 1);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function receber() {
  const t = await abrirEm('recebimento'), { p, b } = t;
  try {
    await abrirItem(p, b.P.atrasado.numero_pedido); await clicar(p, DET + 'button', 'Receber', 1200); await foto(p, 'receber');
    const x = await texto(p, J); confere('a janela de receber: título, itens e as três conferências', /Receber Pedido — PC-00901/.test(x) && /Parafuso sextavado/.test(x) && /Chegou parte/.test(x), x.slice(0, 400));
    confere('o principal primeiro no rodapé', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Confirmar Recebimento|Cancelar', await textos(p, J + '.acn-modal-rodape button'));
    await clicar(p, J + 'button', 'Confirmar Recebimento', 900); confere('sem a NF não grava', !b.gravacoes.some(g => g.tab === 'logistica_manifestos'));
    const nf = await p.evaluate(() => { const l = [...document.querySelectorAll('.acn-rec-modal label')].find(e => /n[úu]mero da nf/i.test(e.innerText)); const i = l?.parentElement.querySelector('input'); if (!i) return false; i.id ||= 'zz-nf'; return '#' + i.id; }); confere('achou o campo da NF', !!nf);
    if (nf) await por(p, nf, '8123'); await espera(500); for (let i = 0; i < 2; i++) await p.evaluate(() => [...document.querySelectorAll('.acn-rec-modal button')].filter(e => e.innerText.trim() === 'Não é de estoque')[0]?.click()).then(() => espera(200)); await clicar(p, J + 'button', 'Confirmar Recebimento', 1500);
    for (let i = 0; i < 4 && (await textos(p, '[role=alertdialog] button')).length; i++) { const l = await textos(p, '[role=alertdialog] button'); await clicar(p, '[role=alertdialog] button', l.find(q => !/cancel|voltar|não/i.test(q)) || l[0], 1200); }
    await espera(1500); confere('gravou o comprovante e o pedido', b.gravacoes.some(g => g.tab === 'logistica_manifestos') && b.P.atrasado.status_compra === 'Recebido', [b.P.atrasado.status_compra, b.gravacoes.map(g => g.metodo + ' ' + g.tab), (await texto(p, '[role=alert], [role=status], .acn-aviso, .acn-toast')).slice(-400), await p.$eval('#zz-nf', e => e.value).catch(() => 'sem campo')]);
    await espera(1200); confere('saiu da fila: o detalhe avisa e perde os botões', /não está mais na fila/.test(await texto(p, DET)) && !(await textos(p, DET + '.acn-vn-acoes button')).length, await texto(p, DET)); await foto(p, 'recebido');
    confere('e entrou nos recebidos de hoje', (await textos(p, VISAO)).includes('Recebidos hoje 2'), await textos(p, VISAO));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function historico() {
  const t = await abrirEm('historico'), { p, b } = t;
  try {
    await p.evaluate(() => { window.__pdf = 0; window.open = () => { window.__pdf++; return { document: { write() {}, close() {} }, focus() {}, print() {}, close() {}, set onload(f) {} }; }; });
    confere('abre na Lista, com os tipos contados', (await textos(p, '.acn-log [aria-label="Tipo de registro"] button')).join('|').replace(/[()]/g, '') === 'Todos 2|Recebimentos 1|Envios 1|Transferências 0', await textos(p, '.acn-log [aria-label="Tipo de registro"] button'));
    await abrirItem(p, 'Tintas Inventadas'); const d = await texto(p, '[data-teste=detalhe-do-registro]'); confere('o registro: dados, observação, quem registrou e fotos', /7001/.test(d) && /Caixa amassada/.test(d) && /Pessoa Inventada/.test(d) && /Fotos \(1\)/i.test(d) && /Gerar PDF/.test(d), d); await foto(p, 'historico');
    await por(p, '.acn-log .acn-vn-busca input', 'ABC1D23'); await espera(400); confere('a busca acha pela placa', (await textos(p, ITEM)).length === 1 && /ACN/.test(await texto(p, ITEM))); await por(p, '.acn-log .acn-vn-busca input', ''); await espera(400);
    await clicar(p, VISAO, 'Tabela', 600); confere('as onze colunas de sempre', (await textos(p, '.acn-log thead th')).length === 11 && (await textos(p, '.acn-log tbody tr')).length === 2); await foto(p, 'historico-tabela');
    await clicar(p, '.acn-log tbody button', 'Ver', 600); confere('Ver abre os Detalhes do Manifesto', /Detalhes do Manifesto/.test(await texto(p, J + 'h1')) && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Gerar PDF|Fechar'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await clicar(p, '.acn-log tbody button', '1 foto', 600); confere('as fotos abrem', /Fotos — Recebimento/.test(await texto(p, J + 'h1'))); await clicar(p, J + '.acn-modal-rodape button', 'Fechar');
    await clicar(p, '.acn-log button', 'Novo Registro', 600); await foto(p, 'novo'); const campos = await textos(p, J + 'label'); confere('o novo registro tem os campos de antes', ['Tipo', 'Data', 'Remetente', 'Destinat', 'Quantidade', 'Peso', 'NF Ref', 'Placa', 'Observa', 'Fotos'].every(c => campos.some(x => x.toLowerCase().includes(c.toLowerCase()))), campos);
    confere('Registrar primeiro, Cancelar depois', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Registrar|Cancelar'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); confere('Cancelar fecha sem gravar', !(await textos(p, J)).length && !b.gravacoes.some(g => g.tab === 'logistica_manifestos'));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function relatorio() {
  const t = await abrirEm('relatorio'), { p } = t;
  try { await clicar(p, '.acn-log button', 'Filtrar', 900); await foto(p, 'relatorio'); const x = await texto(p, '.acn-log-relatorio'); confere('filtros, totais, por mercadoria e movimentos', /Totais do Período/i.test(x) && /Recebimentos \(IN\)/i.test(x) && /Saldo/i.test(x) && /Por Tipo de Mercadoria/i.test(x) && /Movimentos do Período \(2\)/i.test(x) && /Tintas Inventadas/.test(x), x); semErro(t); } finally { await t.browser.close(); }
}
async function operador() {
  const t = await abrirEm('recebimento', { usuario: D.LOGISTICA }), { p, b } = t;
  try { await abrirItem(p, b.P.hoje.numero_pedido); confere('sem Ver valores: nada em reais na Lista, e recebe', !/R\$|Valor/.test(await texto(p, '.acn-log')) && (await textos(p, DET + 'button')).includes('Receber')); await clicar(p, VISAO, 'Tabela', 600); confere('nem a coluna Valor na Tabela', !/R\$/.test(await texto(p, '.acn-log')) && !(await textos(p, '.acn-rec-card th')).some(x => /valor/i.test(x))); semErro(t); } finally { await t.browser.close(); }
}
async function falha() {
  const um = async (nome, rota, antes, sim, nao) => { const t = await abrirEm(rota, { antes }); try { const x = await texto(t.p, '.acn-log'); confere(nome, sim.test(x) && !nao.test(x), x.slice(0, 500)); semErro(t); } finally { await t.browser.close(); } };
  await um('pedidos não lidos: avisa e não diz que não há', 'recebimento', b => { b.falha.pedidos = true; }, /Não (foi possível|consegui)/i, /Nenhum pedido comprado/);
  await um('entregas não lidas: avisa e desliga o Receber', 'recebimento', b => { b.falha.entregas = true; }, /entregas/i, /Nenhum pedido comprado/);
  await um('pátio não lido: a Lista avisa', 'recebimento', b => { b.falha.patio = true; }, /Não foi possível ler as saídas do pátio/, /Nenhum pedido comprado/);
  await um('recebidos do dia não lidos: a Lista avisa', 'recebimento', b => { b.falha.manifestos = true; }, /Não foi possível ler os recebidos do dia/, /Nenhum pedido comprado/);
  await um('histórico não lido', 'historico', b => { b.falha.manifestos = true; }, /Não foi possível ler o histórico/, /Nenhum manifesto/);
  await um('relatório não lido', 'relatorio', b => { b.falha.manifestos = true; }, /Não foi possível ler as movimentações/, /Nenhum moviment|Período \(0\)/i);
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).flatMap(([n, o]) => ['fila', 'janelas', 'historico'].map(q => [`layout-${n}-${q}`, async () => {
  const t = await abrirEm(q === 'historico' ? 'historico' : 'recebimento', o), { p, b } = t;
  const mede = async (parte, raiz) => { await foto(p, `${n}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`layout ${n} ${parte}`, !r.length, r); };
  const voltar = async () => { if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', ''); };
  try {
    if (q === 'fila') {
      await mede('fila', '.acn-log'); await abrirItem(p, 'Racks Inventados'); await mede('entrega', '.acn-log'); await voltar();
      for (const [v, k] of [['Tabela', 'tabela'], ['Recebidos hoje', 'dia'], ['Volta do pátio', 'patio']]) { await clicar(p, VISAO, v, 700); await mede(k, '.acn-log'); }
    } else if (q === 'janelas') {
      await abrirItem(p, b.P.parcial.numero_pedido); await clicar(p, DET + 'button', 'Receber', 1300); await mede('receber', '.acn-rec-modal'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar');
      await clicar(p, DET + 'button', 'Ver pedido', 900); await mede('ver-pedido', '.acn-rec-jan'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar'); await voltar();
      await abrirItem(p, 'Racks Inventados'); await clicar(p, DET + 'button', 'Avisar a Engenharia', 900); await mede('chegada', '.acn-rec-jan');
    } else {
      await mede('historico', '.acn-log'); await abrirItem(p, 'Tintas Inventadas'); await mede('registro', '.acn-log'); await voltar(); await clicar(p, VISAO, 'Tabela', 600); await mede('hist-tabela', '.acn-log');
      await clicar(p, '.acn-log button', 'Novo Registro', 600); await mede('novo', '.acn-log-novo'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar'); await clicar(p, '[role=tab]', 'Relatório', 1200); await mede('relatorio', '.acn-log');
    }
    semErro(t);
  } finally { await t.browser.close(); }
}])));
(async () => {
  const partes = { lista, tabela, receber, historico, relatorio, operador, falha, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
