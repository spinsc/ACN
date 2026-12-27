// Testa o Compras no visual novo (etapa 10): Quadro, Lista, Tabela, Demandas e histórico, filtros e as janelas pequenas. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_compras_vn.cjs      SO=quadro|lista|tabela|janelas|gravar|falha|corrida|releitura|filtros|operador|abas|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./compras_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const { PEDIDOS } = dados;
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '.acn-cpr .acn-cmp-card, .acn-cpr .acn-vn-item, .acn-cpr tbody tr td, .acn-cpr .acn-faixa, .acn-cpr .acn-cmp-forn-linha';
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
const APROVADOR = { ...USUARIO_ADMIN, pode_aprovar_compra: true };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoCompras: 'quadro', simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 60000 }); await espera(1200);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : i.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'cpr-' + n + '.png') }) : null);
const N = i => PEDIDOS[i].numero_pedido, CARTAO = i => `.acn-cmp-card[data-pedido="${N(i)}"] `, DET = '[data-teste=cmp-detalhe] ', ITEM = '.acn-cpr .acn-vn-item-abrir', MENU = '[role=menuitem]', VISAO = '.acn-cpr .acn-vn-visao button', J = n => `[role=dialog][aria-label="${n}"] `;
const abrirItem = async (p, i) => { await p.evaluate(x => { const e = document.querySelector(`.acn-vn-item-abrir[data-id="${x}"]`); if (!e) throw new Error('sem a linha ' + x); e.click(); }, PEDIDOS[i].id); await espera(450); };
const linhaDe = i => `tr[data-alvo-teste="${i}"] `;
const marcarLinha = (p, i) => p.evaluate((n, k) => { const e = [...document.querySelectorAll('.acn-cpr-tabela tbody tr')].find(x => x.innerText.includes(n)); if (!e) throw new Error('sem ' + n); e.dataset.alvoTeste = k; }, N(i), i);
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label="Etapa, edição e descarte"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(150); return l; };
const pelo = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label="Etapa, edição e descarte"]', '', 250); await clicar(p, MENU, r, 700); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));
const contagens = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-cpr .acn-vn-coluna')].map(c => [c.dataset.coluna, c.querySelector('header em').innerText])));
const arrastar = (p, de, para) => p.evaluate((a, b) => {
  const c = document.querySelector(a), col = document.querySelector(`.acn-vn-coluna[data-coluna="${b}"]`), dt = new DataTransfer(), ev = (e, n) => e.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt }));
  ev(c, 'dragstart'); return new Promise(r => setTimeout(() => { ev(col, 'dragover'); setTimeout(() => { const alvo = col.hasAttribute('data-alvo'); ev(col, 'drop'); ev(c, 'dragend'); setTimeout(() => r(alvo), 500); }, 80); }, 80));
}, de.trim(), para);

async function quadro() {
  const t = await abrirEm('/compras'), { p } = t;
  try {
    await foto(p, 'quadro');
    confere('oito colunas com a contagem', JSON.stringify(await contagens(p)) === JSON.stringify({ Pendente: '2', 'Em Andamento': '2', 'Aguardando Aprovação': '1', Aprovado: '1', Comprado: '3', Recebido: '12', Devolvida: '1', Descartada: '1' }), await contagens(p));
    confere('Recebido mostra os 10 mais recentes e o botão com todos', (await p.$$('[data-coluna=Recebido] .acn-cmp-card')).length === 10 && (await textos(p, '[data-coluna=Recebido] button')).includes('Ver todos os recebidos (12)'));
    const c = async i => texto(p, CARTAO(i).trim());
    confere('cartão atrasado', /Atrasada desde/.test(await c(5)) && await p.$eval(CARTAO(5), e => e.dataset.tom) === 'ruim', await c(5));
    confere('cartão da falta de uma OP', /OP parada/.test(await c(3)) && /Falta para a OP/.test(await c(3)) && /Reprocesso nº 1/.test(await c(3)), await c(3));
    confere('cartão com fornecedor, valor, OC e chegada', /Distribuidora Exemplo/.test(await c(6)) && /R\$ 890,00/.test(await c(6)) && /OC-2026-9002/.test(await c(6)) && /Chega/.test(await c(6)) && /link/.test(await c(6)), await c(6));
    confere('coleta de hoje', /Coleta hoje/.test(await c(7)) && /Aguardando coleta/.test(await c(7)), await c(7));
    confere('devolvida e descartada dizem o motivo', /Falta dizer a medida/.test(await c(8)) && /Já havia no estoque/.test(await c(10)));
    confere('corrigido pelo solicitante', /Corrigido pelo solicitante/.test(await c(9)));
    confere('ver mais abre a descrição sem abrir o resumo', await (async () => { await clicar(p, CARTAO(1) + '.acn-cmp-vermais'); return /ver menos/.test(await c(1)) && !(await p.$('.modal-overlay')); })());
    const passos = []; for (const i of [0, 2, 3, 4, 5]) passos.push((await textos(p, CARTAO(i) + '.acn-adp-pe button')).join(','));
    confere('o próximo passo de cada etapa', passos.join('|') === 'Iniciar|Cotações|Aprovação|Confirmar|', passos);
    const m = await menuDe(p, CARTAO(6));
    confere('o menu tem tudo o que a Tabela mostra em botões', ['Resumo da solicitação', 'Ver/Corrigir Cotações', 'Acompanhamento', 'Observações', 'Editar vínculo e link', 'Centro de custo', 'Departamento', 'Prazo prometido', 'Alterar o prazo de entrega', 'Imprimir a solicitação', 'Imprimir OC-2026-9002', 'Avançar para Recebido', 'Voltar para Aprovado (reprocesso)'].every(x => m.includes(x)), m);
    confere('arrastar marca a coluna', await arrastar(p, CARTAO(0), 'Em Andamento')); confere('Pendente → Em Andamento pede o comprador', /comprador/i.test(await texto(p, '.modal-overlay')), await texto(p, '.modal-overlay')); await p.keyboard.press('Escape'); await clicar(p, '.modal-overlay button', 'Cancelar');
    await arrastar(p, CARTAO(4), 'Descartada'); confere('arrastar para Descartada abre o descarte', /Descart/.test(await texto(p, '.modal-overlay'))); await clicar(p, '.modal-overlay button', 'Cancelar');
    await arrastar(p, CARTAO(0), 'Comprado'); confere('pular etapa é recusado', (await lerAlertas(p)).some(x => /Avance uma etapa por vez/.test(x)), await lerAlertas(p)); confere('nada gravado ao arrastar', !gravou(t, 'PATCH', /pcp_pedidos_compra/).length);
    await clicar(p, CARTAO(4) + '.acn-vn-kc-codigo', '', 900); confere('o número abre o Resumo', /Resumo da solicitação/.test(await p.evaluate(() => document.querySelector('.modal-overlay [role=dialog]')?.getAttribute('aria-label') || ''))); semErro(t);
  } finally { await t.browser.close(); }
}
async function lista() {
  const t = await abrirEm('/compras?ver=lista'), { p } = t;
  try {
    confere('grupos por etapa, com Recebido e Descartada recolhidos', (await textos(p, '.acn-vn-grupo')).join('|').toLowerCase() === 'pendente · 2|em andamento · 2|aguardando aprovação · 1|aprovado · 1|comprado · 3|recebido · 12|devolvida · 1|descartada · 1' && (await textos(p, ITEM)).length === 10, await textos(p, '.acn-vn-grupo'));
    await abrirItem(p, 5); await foto(p, 'lista'); let d = await texto(p, DET);
    confere('detalhe do comprado atrasado', /Racks Exemplo/.test(d) && /R\$ 1\.500,00/.test(d) && /Atrasada desde/.test(d) && /Aguarda recebimento na Logística/.test(d) && /OC-2026-9001/.test(d), d);
    const b = await textos(p, DET + 'button'); confere('ações do detalhe', ['Ver/Corrigir Cotações', 'Resumo', 'Alterar o prazo de entrega', 'Alterar prazo prometido'].every(x => b.includes(x)) && b.filter(x => x === 'Definir').length === 2, b);
    await abrirItem(p, 1); d = await texto(p, DET); confere('detalhe: prioridade, observação, OP e vínculo', /Prioridade Alta/.test(d) && /turno da manhã/.test(d) && /A901\.2612/.test(d) && !/Prioridade: Alta/.test(d), d);
    await abrirItem(p, 2); d = await texto(p, DET); confere('detalhe: centro, departamento e comprador', /PROD-008/.test(d) && /Produção/.test(d) && /Comprador Exemplo/.test(d), d);
    await abrirItem(p, 8); confere('detalhe da devolvida', /Falta dizer a medida/.test(await texto(p, DET)));
    for (const i of [0, 3, 4, 6, 7]) { await abrirItem(p, i); const lst = await menuDe(p, DET + '.acn-vn-acoes '); await clicar(p, VISAO, 'Quadro', 700); const q = await menuDe(p, CARTAO(i)); await clicar(p, VISAO, 'Lista', 700); confere(`${N(i)}: o mesmo menu no Quadro e na Lista`, lst.join('|') === q.join('|') && q.length > 7, { lst, q }); }
    await por(p, '[data-teste=cmp-busca-geral]', 'Racks'); await espera(500); confere('a busca filtra a lista', (await textos(p, ITEM)).length === 1 && /1 de 23/.test(await texto(p, '[data-teste=cmp-busca-resumo]')), await textos(p, ITEM));
    confere('o pedido aberto que saiu da lista continua, com os botões', /mudou de situação ou o filtro/.test(await texto(p, '.acn-vn-detalhe')) && (await textos(p, DET + '.acn-vn-acoes button')).length > 1);
    await clicar(p, '[data-teste=cmp-busca-resumo] button', 'Limpar busca'); confere('Limpar busca', (await textos(p, ITEM)).length === 10);
    await por(p, 'select[aria-label=Status]', 'Pendente'); await espera(1500); confere('status: só os pendentes, lidos do banco', (await textos(p, ITEM)).length === 2, await textos(p, ITEM)); confere('fora do status lido o detalhe fica sem botões', /mudou de situação/.test(await texto(p, DET)) && !(await p.$(DET + '.acn-vn-acoes')));
    await clicar(p, DET + 'button', 'Ver todas', 1500); confere('Ver todas volta a todos', (await textos(p, ITEM)).length === 10); semErro(t);
  } finally { await t.browser.close(); }
}
async function tabela() {
  const t = await abrirEm('/compras?ver=tabela'), { p } = t;
  try {
    await foto(p, 'tabela'); confere('todas as colunas', (await textos(p, '.acn-cpr-tabela th')).join('|').toLowerCase() === 'nº pedido|op|descrição|qtd|fornecedor|valor da compra|centro de custo|departamento|prev. recebimento|prazo prometido|status|ações', await textos(p, '.acn-cpr-tabela th'));
    const n = async () => (await p.$$('.acn-cpr-tabela tbody tr')).length; confere('ativos à vista e os encerrados recolhidos', await n() === 11, await n()); await clicar(p, '.acn-cmp-toggle', 'Mostrar Recebidos e descartados (13)'); confere('mostra os recebidos e descartados', await n() === 24, await n()); await clicar(p, '.acn-cmp-toggle', 'Ocultar');
    await marcarLinha(p, 6); const b = await textos(p, linhaDe(6) + 'td:last-child button'); confere('botões da linha comprada', ['Ver/Corrigir Cotações', 'Resumo', 'Vínculo e link', 'Acompanhamento', 'Observações', 'Imprimir', 'OC'].every(x => b.includes(x)), b);
    confere('a linha não pede data: a entrega se informa em Confirmar compra', !(await p.$('.acn-cpr-tabela input[type=date]')));
    confere('os quadros do setor continuam embaixo', /Demanda de compra de exemplo/.test(await texto(p, '.acn-setor')) && await p.evaluate(() => !!(document.querySelector('.acn-cpr-tabela').compareDocumentPosition(document.querySelector('.acn-cpr .acn-setor')) & 4)));
    await por(p, 'select[aria-label=Status]', 'Comprado'); await espera(1300); await por(p, '[data-teste=cmp-busca-geral]', 'Racks'); await espera(400); confere('a busca vale também com um status escolhido', await n() === 1, await n()); await por(p, '[data-teste=cmp-busca-geral]', ''); await por(p, 'select[aria-label=Status]', ''); await espera(1300);
    await por(p, '[data-teste=cmp-ordem]', 'valor_maior'); await espera(400); confere('a ordem por valor', /PC-90006/.test((await textos(p, '.acn-cpr-tabela tbody tr'))[0]), (await textos(p, '.acn-cpr-tabela tbody tr'))[0]);
    await clicar(p, VISAO, 'Demandas', 800); await foto(p, 'demandas'); confere('demandas e histórico', /ver=demandas/.test(await p.evaluate(() => location.hash)) && /Demanda de compra de exemplo/.test(await texto(p, '.acn-setor')) && !(await p.$('.acn-cpr-tabela')));
    confere('a contagem das demandas na visão', (await textos(p, VISAO)).some(x => /Demandas e histórico 1/.test(x)), await textos(p, VISAO)); semErro(t);
  } finally { await t.browser.close(); }
}
async function filtros() {
  const t = await abrirEm('/compras', { usuario: APROVADOR }), { p } = t;
  try {
    confere('filtros com a contagem', (await textos(p, '[aria-label=Mostrar] button')).join('|') === 'Todas|Atrasadas 1|OP parada 1', await textos(p, '[aria-label=Mostrar] button')); await clicar(p, '[aria-label=Mostrar] button', 'Atrasadas');
    confere('só a atrasada, e o endereço guarda', (await p.$$('.acn-cmp-card')).length === 1 && /mostrar=atrasadas/.test(await p.evaluate(() => location.hash))); await clicar(p, '[data-teste=cmp-busca-resumo] button', 'Ver todas'); confere('Ver todas', (await p.$$('.acn-cmp-card')).length === 21, (await p.$$('.acn-cmp-card')).length);
    confere('quem aprova vê o que espera', /Esperando a sua aprovação \(1\)/.test(await texto(p, '[data-teste=cmp-aprovacao]')) && /PC-90004/.test(await texto(p, '[data-teste=cmp-aprovacao]')), await texto(p, '[data-teste=cmp-aprovacao]')); await clicar(p, '[data-teste=cmp-aprovacao] button', 'Ver e decidir'); await foto(p, 'aprovacao');
    confere('aberta, mostra cada compra', /Suporte de retrovisor/.test(await texto(p, '[data-teste=cmp-aprovacao]')) && /1 cotação/.test(await texto(p, '[data-teste=cmp-aprovacao]')), await texto(p, '[data-teste=cmp-aprovacao]')); await clicar(p, '[data-teste=cmp-aprovacao] button', 'Abrir e decidir', 1200);
    confere('abre a Mesa pelo endereço do pedido', /#\/compras\/pedido\//.test(await p.evaluate(() => location.hash)) && !!(await p.$('[aria-label="Mesa de cotações"]'))); await p.goBack(); await espera(900); confere('o Voltar fecha a Mesa', !(await p.$('[aria-label="Mesa de cotações"]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function janelas() {
  const t = await abrirEm('/compras'), { p } = t, ve = async (nome, abre, r) => { await abre(); const x = await texto(p, J(nome).trim()); await foto(p, 'j-' + nome.replace(/\W+/g, '-')); const ruins = await medir(p, J(nome).trim()); confere(`janela ${nome}`, r.every(q => x.includes(q)), x); confere(`janela ${nome}: leitura e corte`, !ruins.length, ruins.slice(0, 8)); await clicar(p, J(nome) + '.acn-fechar'); confere(`janela ${nome} fecha no X`, !(await p.$(J(nome).trim()))); };
  try {
    await ve('Centro de custo', () => pelo(p, CARTAO(0), 'Centro de custo'), ['PC-90001', 'Terminal macho', 'Número da OP', 'Salvar Centro de Custo']); await ve('Departamento', () => pelo(p, CARTAO(0), 'Departamento'), ['PC-90001', 'Departamento *', 'Salvar Departamento']);
    await ve('Observações', () => pelo(p, CARTAO(1), 'Observações'), ['turno da manhã', 'Nova observação']); await ve('Prazo prometido de entrega', () => pelo(p, CARTAO(0), 'Prazo prometido'), ['Data prometida', 'Produção Interna', 'Cliente Direto']); await ve('Vínculo e link', () => pelo(p, CARTAO(6), 'Editar vínculo e link'), ['PC-90007', 'Link (opcional)']);
    await ve('Coletas', () => clicar(p, '.acn-cpr button', 'Coletas', 900), ['Coletas pelo Compras (1)', 'PC-90008', 'Registrar coleta', 'Mudar o dia']); await ve('Centros de custo', () => clicar(p, '.acn-cpr button', 'Centros de Custo', 900), ['Centros de Custo']);
    await ve('Recebidos', () => clicar(p, '.acn-cmp-recebidos-btn', '', 600), ['Recebidos (12)', 'Recebido de exemplo 12']); await clicar(p, '.acn-cmp-recebidos-btn', '', 600); await por(p, '[aria-label="Buscar nos recebidos"]', N(17)); await espera(400); confere('busca nos recebidos', (await p.$$(J('Recebidos') + 'tbody tr')).length === 1); await clicar(p, J('Recebidos') + 'tbody button', '', 900); confere('abre o resumo do recebido', !!(await p.$('[aria-label="Resumo da solicitação"]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function gravar() {
  const t = await abrirEm('/compras'), { p } = t, ult = () => gravou(t, 'PATCH', /pcp_pedidos_compra\?/).pop();
  try {
    await pelo(p, CARTAO(0), 'Centro de custo'); await clicar(p, J('Centro de custo') + '.acn-chips button', 'Centro'); await clicar(p, '.acn-cmp-centro', 'PROD-008'); await clicar(p, J('Centro de custo') + 'button', 'Salvar', 1200); confere('grava o centro pelo código', ult()?.corpo.centro_custo_id === dados.CENTROS[0].id && /PROD-008/.test(ult().corpo.centro_custo) && ult().url.includes(PEDIDOS[0].id), ult());
    await pelo(p, CARTAO(0), 'Centro de custo'); await por(p, J('Centro de custo') + 'input', 'A901'); await espera(800); await clicar(p, '.acn-cmp-opres-item'); await clicar(p, J('Centro de custo') + 'button', 'Salvar', 1200); confere('grava a OP como centro', ult()?.corpo.centro_custo === 'OP A901.2612' && ult().corpo.centro_custo_id === null, ult());
    await pelo(p, CARTAO(0), 'Departamento'); await por(p, J('Departamento') + 'select', dados.DEPARTAMENTOS[0].id); await clicar(p, J('Departamento') + 'button', 'Salvar', 1200); confere('grava o departamento', ult()?.corpo.departamento_id === dados.DEPARTAMENTOS[0].id, ult());
    await pelo(p, CARTAO(0), 'Prazo prometido'); await por(p, J('Prazo prometido de entrega') + 'input[type=date]', dados.dia(5)); await clicar(p, J('Prazo prometido de entrega') + '.acn-chips button', 'Cliente'); await clicar(p, J('Prazo prometido de entrega') + '.acn-modal-rodape button', 'Salvar', 1200); confere('grava o prazo prometido', JSON.stringify(ult()?.corpo) === JSON.stringify({ prazo_prometido_entrega: dados.dia(5), prazo_prometido_destino: 'cliente' }), ult());
    await pelo(p, CARTAO(1), 'Observações'); await por(p, J('Observações') + 'textarea', 'Nota nova de exemplo'); await espera(200); await clicar(p, J('Observações') + 'button', 'Salvar', 1200); confere('a observação soma à de antes', /turno da manhã\n\[.*ZZTESTE.*\]: Nota nova de exemplo/.test(ult()?.corpo.observacoes_compra || ''), ult());
    await pelo(p, CARTAO(0), 'Vínculo e link'); await por(p, J('Vínculo e link') + 'input[placeholder^="https"]', 'https://exemplo.invalid/x'); await clicar(p, J('Vínculo e link') + 'button', 'Salvar', 1200); confere('grava o link', ult()?.corpo.link_url === 'https://exemplo.invalid/x', ult());
    await clicar(p, '.acn-cpr button', 'Coletas', 900); await clicar(p, J('Coletas') + 'button', 'Registrar coleta', 1200); confere('registra a coleta', gravou(t, 'PATCH', /pcp_pedidos_compra\?/).some(g => g.corpo.coletado_em), gravou(t, 'PATCH', /pcp_pedidos/)); await clicar(p, J('Coletas') + '.acn-fechar');
    await arrastar(p, CARTAO(2), 'Aguardando Aprovação'); await espera(900); confere('sem cotação não vai à aprovação', (await lerAlertas(p)).some(x => /pelo menos uma cotação/.test(x)), await lerAlertas(p)); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  let falhar = true; const t = await abrirEm('/compras', { simular: (u, r) => falhar && /\/pcp_pedidos_compra\?select=\*/.test(u) && r.method() !== 'HEAD' ? { status: 500, body: { message: 'ZZ banco fora' } } : falhar && /compras_departamentos/.test(u) ? { status: 500, body: { message: 'ZZ sem departamentos' } } : dados.simular(u, r) }), { p } = t;
  try {
    await foto(p, 'falha'); const f = await texto(p, '.acn-pcp-faixas'); confere('leitura recusada avisa e nunca diz que não há', /ZZ banco fora/.test(f) && /não quer dizer que não haja/.test(f) && /departamentos: ZZ sem departamentos/.test(f) && !/Nenhuma requisição/.test(await texto(p, '.acn-cpr .acn-vn-conteudo')) && /Não lida/.test(await texto(p, '.acn-vn-coluna')), [f, await texto(p, '.acn-vn-coluna')]);
    falhar = false; await p.evaluate(() => [...document.querySelectorAll('.acn-pcp-faixas .acn-faixa')].forEach(x => x.querySelector('button')?.click())); await espera(1800); confere('Tentar de novo lê', (await p.$$('.acn-cmp-card')).length === 21 && !(await p.$('.acn-pcp-faixas')), await texto(p, '.acn-pcp-faixas')); semErro(t);
  } finally { await t.browser.close(); }
}
async function operador() {
  const t = await abrirEm('/compras', { usuario: { id: '00000000-0000-4000-8000-0000000000aa', nome: 'Operador Exemplo', email: 'operador@exemplo.invalid', perfil: 'Almoxarifado', ativo: true, abas_permitidas: ['compras'], ver_valores: false } }), { p } = t;
  try {
    confere('sem ver valores, nenhum valor no quadro', (await p.$$('.acn-cmp-card')).length === 21 && !/R\$/.test(await texto(p, '.acn-cpr')) && !(await p.$('[data-teste=cmp-ordem] option[value=valor_maior]'))); const m = await menuDe(p, CARTAO(6)); confere('o Almoxarifado só avança o comprado', m.includes('Avançar para Recebido') && !m.some(x => /Voltar para|Descartar|prazo de entrega/.test(x)), m);
    const m0 = await menuDe(p, CARTAO(0)); confere('e não mexe nos outros', !m0.some(x => /Avançar|Voltar|Descartar|Devolver|Editar solicitação/.test(x)), m0); await clicar(p, VISAO, 'Lista', 700); await abrirItem(p, 6); confere('nem no detalhe', !/R\$/.test(await texto(p, DET)) && !(await textos(p, DET + 'button')).includes('Alterar o prazo de entrega')); await foto(p, 'operador');
    await clicar(p, VISAO, 'Tabela', 700); confere('nem na tabela', !/valor da compra/i.test(await texto(p, '.acn-cpr-tabela th')) && !/R\$/.test(await texto(p, '.acn-cpr-tabela'))); await clicar(p, VISAO, 'Quadro', 600); await arrastar(p, CARTAO(0), 'Em Andamento'); confere('arrastar sem permissão é recusado', (await lerAlertas(p)).some(x => /Só Compras/.test(x)) && !(await p.$('.modal-overlay')), await lerAlertas(p)); semErro(t);
  } finally { await t.browser.close(); }
}
async function abas() {
  const t = await abrirEm('/compras/fornecedores'), { p } = t, ABA = '.acn-vn .acn-vn-abas [role=tab]';
  try {
    confere('cinco abas, com a contagem dos fornecedores ativos', (await textos(p, ABA)).join('|') === 'Requisições|Fornecedores 2|Notas de entrada|Mercado Livre|Estoque comparado', await textos(p, ABA)); await foto(p, 'fornecedores'); for (const [a, r] of [['Notas de entrada', /entrada/], ['Mercado Livre', /mercado-livre/], ['Estoque comparado', /estoque/]]) { await clicar(p, ABA, a, 2500); confere(`aba ${a} no endereço`, r.test(await p.evaluate(() => location.hash)) && (await texto(p, '.acn-vn .acn-vn-conteudo')).length > 40, await p.evaluate(() => location.hash)); await foto(p, 'aba-' + a.replace(/\W+/g, '-')); }
    await clicar(p, ABA, 'Requisições', 900); confere('volta às requisições', (await p.$$('.acn-cmp-card')).length === 21); await clicar(p, VISAO, 'Lista', 500); await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-vn-item', { timeout: 40000 }); confere('o F5 fica na mesma visão', /ver=lista/.test(await p.evaluate(() => location.hash)) || !!(await p.$('.acn-vn-ld'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function corrida() {
  // a leitura de todos sai lenta; a pessoa escolhe Pendente antes de ela voltar: a resposta atrasada não pode trocar a lista
  let lenta = false; const t = await abrirEm('/compras?ver=lista', { simular: (u, r) => { const x = dados.simular(u, r); return lenta && /\/pcp_pedidos_compra\?select=\*/.test(u) && !/status_compra=eq/.test(u) ? new Promise(ok => setTimeout(() => ok(x), 2500)) : x; } }), { p } = t;
  try {
    lenta = true; await por(p, 'select[aria-label=Status]', 'Pendente'); await espera(900); await por(p, 'select[aria-label=Status]', ''); await espera(200); await por(p, 'select[aria-label=Status]', 'Pendente'); await espera(900); confere('corrida: a escolha nova aparece', (await textos(p, ITEM)).length === 2, await textos(p, ITEM));
    await espera(2800); confere('corrida: a resposta atrasada não apaga a lista', (await textos(p, ITEM)).length === 2 && !/Carregando/.test(await texto(p, '.acn-cpr .acn-vn-itens')), await texto(p, '.acn-cpr .acn-vn-itens')); semErro(t);
  } finally { await t.browser.close(); }
}
async function releitura() {
  let falhar = false; const t = await abrirEm('/compras?ver=lista', { simular: (u, r) => falhar && /\/pcp_pedidos_compra\?select=\*/.test(u) && r.method() !== 'HEAD' ? { status: 500, body: { message: 'ZZ caiu' } } : /entidades_com_alteracao_nao_vista/.test(u) ? { body: [PEDIDOS[0].id] } : dados.simular(u, r) }), { p } = t;
  try {
    const linha = await p.evaluate(id => document.querySelector(`.acn-vn-item-abrir[data-id="${id}"]`).innerText, PEDIDOS[0].id); confere('a linha diz que mudou desde que a pessoa viu', /Alterada desde que você viu/.test(linha), linha);
    await abrirItem(p, 0); falhar = true; await pelo(p, DET + '.acn-vn-acoes ', 'Departamento'); await por(p, J('Departamento') + 'select', dados.DEPARTAMENTOS[0].id); await clicar(p, J('Departamento') + 'button', 'Salvar', 1500);
    const d = await texto(p, '.acn-vn-detalhe'); confere('releitura que falha: o detalhe diz a verdade e fica sem botões', /Não foi possível reler este pedido/.test(d) && !/mudou de situação/.test(d) && !(await p.$(DET + '.acn-vn-acoes')), d); semErro(t);
  } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/compras', { ...o, usuario: APROVADOR }), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try {
    await mede('quadro', '.acn-cpr'); if (o.largura < 640) { confere(`${nome}: mover pelo seletor`, !!(await p.$('.acn-cmp-mover'))); await por(p, '.acn-cmp-mover', 'Em Andamento'); await espera(500); confere(`${nome}: o seletor abre a janela do passo`, /comprador/i.test(await texto(p, '.modal-overlay'))); await clicar(p, '.modal-overlay button', 'Cancelar'); }
    await clicar(p, '[data-teste=cmp-aprovacao] button', 'Ver e decidir'); await mede('aprovacao', '[data-teste=cmp-aprovacao]'); await clicar(p, '[data-teste=cmp-aprovacao] button', 'Recolher');
    await clicar(p, VISAO, 'Lista', 700); await mede('lista', '.acn-cpr'); await abrirItem(p, 6); await mede('detalhe', '.acn-cpr'); if (estreito) await clicar(p, '.acn-vn-voltar'); await clicar(p, VISAO, 'Tabela', 900); await mede('tabela', '.acn-pcp-topo, .acn-cpr-tabela');
    await clicar(p, VISAO, 'Quadro', 600); await clicar(p, '.acn-cpr button', 'Coletas', 900); await mede('coletas', J('Coletas').trim()); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { quadro, lista, tabela, filtros, janelas, gravar, falha, operador, abas, corrida, releitura, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 400)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
