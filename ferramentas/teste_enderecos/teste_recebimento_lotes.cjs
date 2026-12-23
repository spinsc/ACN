// Teste no navegador: as melhorias de alta prioridade da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026).
// Cenas: F1 a fila com a barra (busca, filtros com contagem, ordem, imprimir) e o selo "Parcial" com o que falta; F2 filtros e ordem no endereço (link, F5, valor
// inválido); F3 a busca; F4 a chave da DANFE (acha o fornecedor pelo CNPJ e abre o recebimento com a NF; nota de quem não está no cadastro; chave com dígito errado);
// F5 o lote parcial (entra o que chegou, sem mexer na entrega; a Engenharia é avisada pela chegada); F6 o último lote fecha o pedido com as NFs e as quantidades somadas
// e encerra os lotes; F7 divergência por avaria exige foto; F8 imprimir a lista de conferência; F9 celular.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); os pedidos, os lotes e o cadastro do fornecedor são
// INVENTADOS, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_lotes.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { responderEntradaNoEstoque, abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const FOTOS = process.env.FOTOS || '';
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: false }); };

// as datas são relativas a hoje (a fila compara com o dia de hoje do navegador, no fuso desta máquina)
const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const HOJE = diaMais(0);
const diaBr = (dia) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

const PID_A = 'cccccccc-0000-4000-8000-000000000901', PID_B = 'cccccccc-0000-4000-8000-000000000902', PID_C = 'cccccccc-0000-4000-8000-000000000903';
const IT305 = 'dddddddd-0000-4000-8000-000000000305', IT819 = 'dddddddd-0000-4000-8000-000000000819', ITRES = 'dddddddd-0000-4000-8000-000000000111';
const COT_X = 'eeeeeeee-0000-4000-8000-00000000009a', COT_Y = 'eeeeeeee-0000-4000-8000-00000000009b';
const BASE_PEDIDO = {
  codigo_antigo: null, valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null,
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, data_criacao: '2026-11-18T10:00:00Z',
  ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO', prazo_entrega: '2026-12-15',
  vinculo_tipo: null, vinculo_descricao: null, opl: null, observacoes_compra: null,
};
// A: um fornecedor só, três itens, atrasado, com um lote parcial já recebido (6 dos 12 parafusos)
const PEDIDO_A = {
  ...BASE_PEDIDO, id: PID_A, numero_pedido: 'PC-ZZ901', numero_oc: 'OC-ZZ-0901', descricao_material: 'ZZ MATERIAL DA OP', fornecedor: 'FORNECEDOR ZZ A',
  quantidade: 17, quantidade_comprada: 19, data_prevista_recebimento: diaMais(-3), vencedora_id: null, vencedoras: null, vinculo_tipo: 'op', vinculo_descricao: 'ZZA1749.2611', opl: 'ZZA1749.2611',
  itens: [
    { nome: 'ZZ PARAFUSO M6', quantidade: 10, quantidade_comprada: 12, produto_codigo: '305', item_id: IT305, descricao: 'inox' },
    { nome: 'ZZ CABO PP 2X1', quantidade: 5, quantidade_comprada: 5, descricao: '' },
    { nome: 'ZZ SUPORTE DE TETO', quantidade: 2, quantidade_comprada: 2, produto_codigo: '819', item_id: IT819, descricao: '' },
  ],
};
// B: dois fornecedores; X chega hoje, Y daqui a 5 dias
const PEDIDO_B = {
  ...BASE_PEDIDO, id: PID_B, numero_pedido: 'PC-ZZ902', numero_oc: 'OC-ZZ-0902', descricao_material: 'ZZ COMPONENTES ELETRÔNICOS', fornecedor: 'ZZ FORNECEDOR X',
  quantidade: 30, quantidade_comprada: 30, data_prevista_recebimento: diaMais(5), vencedora_id: COT_X,
  vencedoras: [{ cotacao_id: COT_X, itens: [0, 1], fornecedor: 'ZZ FORNECEDOR X' }, { cotacao_id: COT_Y, itens: [2], fornecedor: 'ZZ FORNECEDOR Y' }],
  itens: [
    { nome: 'ZZ RESISTOR 10K', quantidade: 20, quantidade_comprada: 20, produto_codigo: '111', item_id: ITRES, descricao: '' },
    { nome: 'ZZ DIODO 15V', quantidade: 5, quantidade_comprada: 5, descricao: 'zener' },
    { nome: 'ZZ TRANSISTOR', quantidade: 5, quantidade_comprada: 5, produto_codigo: '305', item_id: IT305, descricao: '' },
  ],
};
// C: coletado pelo Compras (a conferir), já com divergência, o pedido mais recente
const PEDIDO_C = {
  ...BASE_PEDIDO, id: PID_C, numero_pedido: 'PC-ZZ903', numero_oc: 'OC-ZZ-0903', descricao_material: 'ZZ EPI', fornecedor: 'ZZ LOJA DE EPI', data_criacao: '2026-12-05T09:00:00Z',
  quantidade: 10, quantidade_comprada: 10, data_prevista_recebimento: diaMais(-2), vencedora_id: null, vencedoras: null, forma_recebimento: 'coleta', coletado_em: diaMais(-1) + 'T15:00:00Z', coletado_por_nome: 'Comprador ZZ',
  tem_divergencia: true, itens: [{ nome: 'ZZ LUVA NITRÍLICA', quantidade: 10, quantidade_comprada: 10, descricao: '' }],
};
const PEDIDOS = [PEDIDO_A, PEDIDO_B, PEDIDO_C];
const UNIDADES = { [IT305]: 'un', [IT819]: 'pç', [ITRES]: 'un' };
const linhaDeEntrega = (id, cot, forn, itens, dia) => ({ id, pedido_id: PID_B, cotacao_id: cot, fornecedor: forn, itens, data_prevista: dia, situacao: 'aguardando', numero_nf: null, data_recebimento_real: null,
  quantidade_recebida: null, observacoes: null, recebida_em: null, recebida_por: null, alerta_mencionado_em: null, posicao_em: null });
const ENTREGAS = [
  linhaDeEntrega('ffffffff-0000-4000-8000-00000000009a', COT_X, 'ZZ FORNECEDOR X', [0, 1], HOJE),
  linhaDeEntrega('ffffffff-0000-4000-8000-00000000009b', COT_Y, 'ZZ FORNECEDOR Y', [2], diaMais(5)),
];
const LOTE_A1 = { id: 'aaaaaaaa-0000-4000-8000-000000000901', pedido_id: PID_A, cotacao_id: null, fornecedor: 'FORNECEDOR ZZ A', numero_nf: '5001', dia: diaMais(-1),
  itens: [{ posicao: 0, nome: 'ZZ PARAFUSO M6', recebido: 6 }], quantidade: 6, observacoes: null, fotos: [], encerrado_em: null, encerrado_por: null,
  criado_em: diaMais(-1) + 'T10:00:00Z', criado_por: 'zz@teste.invalid', criado_por_nome: 'Pessoa ZZ' };
let LOTES = [];
const reiniciar = () => { LOTES = [{ ...LOTE_A1 }]; };
reiniciar();
// o cadastro de fornecedores do Compras: só o X tem CNPJ (o mesmo da chave da nota inventada)
const CNPJ_X = '12345678000195';
const comDv = (base43) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(base43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return base43 + (r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => comDv('42' + '2612' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678');
const CHAVE_X = chaveDe(CNPJ_X, 4321);
const CHAVE_SEM = chaveDe('99999999000191', 777);

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const idsDaUrl = (url, campo) => { const m = new RegExp(campo + '=in\\.\\(([^)]*)\\)').exec(url); if (m) return m[1].split(',').map(s => s.replace(/"/g, '')); const e = new RegExp(campo + '=eq\\.([^&]+)').exec(url); return e ? [e[1]] : null; };
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    const ids = idsDaUrl(url, 'id');
    if (ids) { const achados = PEDIDOS.filter(p => ids.includes(p.id)); if (!achados.length && !/cccccccc/.test(url)) return null; return { body: ehObjeto(r) ? (achados[0] || null) : achados }; }
    if (/status_compra=eq\.Comprado/.test(url)) return { body: PEDIDOS };
    return null;
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) { const ids = idsDaUrl(url, 'pedido_id') || []; return { body: ENTREGAS.filter(e => ids.includes(e.pedido_id)) }; }
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url)) { const ids = idsDaUrl(url, 'pedido_id') || []; return { body: LOTES.filter(l => ids.includes(l.pedido_id) && !l.encerrado_em) }; }
  if (/\/rest\/v1\/compras_fornecedores\?select=nome,cnpj_cpf/.test(url)) { const cnpjs = idsDaUrl(url, 'cnpj_cpf') || []; return { body: cnpjs.some(c => c.replace(/\D/g, '') === CNPJ_X) ? [{ nome: 'ZZ FORNECEDOR X', cnpj_cpf: '12.345.678/0001-95' }] : [] }; }
  if (/\/rest\/v1\/cadastro_itens\?select=id,unidade/.test(url)) { const ids = idsDaUrl(url, 'id') || []; return { body: ids.filter(i => UNIDADES[i]).map(i => ({ id: i, unidade: UNIDADES[i] })) }; }
  if (/\/rest\/v1\/(pcp_pedidos_compra_anexos|pcp_pedidos_compra_valores|compras_chegadas_itens)\?/.test(url) && /cccccccc/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
let lotesNovos = 0;
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url) && metodo === 'POST') {
    const linha = { id: 'aaaaaaaa-0000-4000-8000-00000000099' + (++lotesNovos), encerrado_em: null, encerrado_por: null, criado_em: new Date().toISOString(), ...JSON.parse(corpo) };
    LOTES.push(linha);
    return { status: 201, body: linha };
  }
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url) && metodo === 'PATCH') {
    const ids = idsDaUrl(url, 'id') || [];
    const achados = LOTES.filter(l => ids.includes(l.id) && !l.encerrado_em);
    for (const l of achados) Object.assign(l, JSON.parse(corpo));
    return { body: achados.map(l => ({ id: l.id })) };
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (/id=eq\.([^&]+)/.exec(url) || [])[1] }] };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (/id=eq\.([^&]+)/.exec(url) || [])[1] }] };
  if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/x', Id: 'zz' } };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

const deDado = (gravacoes) => gravacoes.filter(g => !/rpc\/ver_como_/.test(g.url));
const corpos = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '\\?').test(g.url) && g.metodo === metodo).map(g => [].concat(JSON.parse(g.corpo || 'null'))).flat();
const textoDe = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].map(tr => ({
  pedido: tr.getAttribute('data-recebimento-pedido'), fornecedor: tr.getAttribute('data-recebimento-fornecedor'),
  resumo: (tr.querySelector('[data-resumo-itens]')?.innerText || '').trim(), parcial: (tr.querySelector('[data-selo-parcial]')?.innerText || '').replace(/\s+/g, ' ').trim(),
  celulas: [...tr.cells].map(td => td.innerText.replace(/\s+/g, ' ').trim()),
})));
const rotulo = (l) => l.fornecedor || l.pedido;
async function abrirFila(page, consulta = '') {
  await page.goto(BASE + '#/logistica/recebimento' + consulta, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-barra-fila]'), { timeout: 40000 });
  await espera(800);
}
const esperarLinhas = (page, n) => page.waitForFunction((k) => document.querySelectorAll('.acn-main tr[data-recebimento-pedido]').length === k, { timeout: 15000 }, n).then(() => true, () => false);
const clicarNaLinha = (page, pedido, fornecedor, botao) => page.evaluate((p, f, b) => {
  const tr = [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].find(t => t.getAttribute('data-recebimento-pedido') === p && (!f || t.getAttribute('data-recebimento-fornecedor') === f));
  const bt = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim() === b); if (bt) bt.click(); return !!bt;
}, pedido, fornecedor, botao);
// 14/12/2026: imprimir a lista de uma linha ficou no menu ⋯
async function clicarNoMenu(page, pedido, fornecedor, item) {
  const abriu = await clicarNoBotaoDoMenu(page, pedido, fornecedor);
  if (!abriu) return false;
  await espera(350);
  return page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-menu [role="menuitem"]')].find(x => x.innerText.trim() === t); if (b) b.click(); return !!b; }, item);
}
const clicarNoBotaoDoMenu = (page, pedido, fornecedor) => page.evaluate((p, f) => {
  const tr = [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].find(t => t.getAttribute('data-recebimento-pedido') === p && (!f || t.getAttribute('data-recebimento-fornecedor') === f));
  const bt = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (bt) bt.click(); return !!bt;
}, pedido, fornecedor);
async function esperarJanelaDeReceber(page) {
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(800);
}
const linhasDaConferencia = (page) => page.evaluate(() => [...document.querySelectorAll('[data-conferencia-itens] tr[data-item-conferido]')].map(tr => ({
  nome: tr.getAttribute('data-item-conferido'), valor: tr.querySelector('input')?.value, celulas: [...tr.cells].map(c => c.innerText.trim()),
})));
async function digitarItem(page, nome, valor) {
  const campo = await page.$(`.modal-box input[aria-label="Quantidade que chegou de ${nome}"]`);
  await campo.focus();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (valor) await campo.type(valor);
  await espera(250);
}
async function digitarNf(page, nf) { const c = await page.$('.modal-box input[placeholder="Ex: 004821"]'); await c.click({ clickCount: 3 }); await c.type(nf); }
const valorDaNf = (page) => page.evaluate(() => document.querySelector('.modal-box input[placeholder="Ex: 004821"]')?.value);
const chipAtivo = (page) => page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-chips button')].find(b => b.getAttribute('aria-pressed') === 'true')?.innerText.trim());
const clicarChip = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box .acn-chips button')].find(x => x.innerText.trim() === t); b?.click(); return !!b; }, texto);
const clicarNaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
const esperarGravacao = (gravacoes, tabela, metodo) => new Promise((ok) => { const ini = Date.now(); const v = () => (corpos(gravacoes, tabela, metodo).length || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });
const chipsDaFila = (page) => page.evaluate(() => [...document.querySelectorAll('[data-barra-fila] .acn-chips button')].map(b => b.innerText.trim()));
const clicarChipDaFila = (page, comeco) => page.evaluate((c) => { const b = [...document.querySelectorAll('[data-barra-fila] .acn-chips button')].find(x => x.innerText.trim().startsWith(c)); b?.click(); return !!b; }, comeco);
async function buscar(page, texto) {
  const campo = await page.$('[data-busca-fila]');
  await campo.focus();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (texto) await campo.type(texto, { delay: 2 });
  await espera(500);
}

(async () => {
  let { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ F1: a fila com a barra, os filtros com contagem e o selo "Parcial" ═══
    await abrirFila(page);
    confere('F1: as quatro entregas aparecem', await esperarLinhas(page, 4));
    await foto(page, 'f1-fila');
    let ls = await linhas(page);
    const chips = await chipsDaFila(page);
    confere('F1: os filtros dizem quantas entregas cada um mostra', JSON.stringify(chips) === JSON.stringify(['Todas (4)', 'Atrasadas (1)', 'Previstas para hoje (1)', 'Próximos 7 dias (2)', 'Coletadas, a conferir (1)', 'Parciais (1)', 'Com divergência (1)']), JSON.stringify(chips));
    confere('F1: a ordem de partida é a previsão, a mais antiga primeiro', JSON.stringify(ls.map(rotulo)) === JSON.stringify(['PC-ZZ901', 'PC-ZZ903', 'ZZ FORNECEDOR X', 'ZZ FORNECEDOR Y']), JSON.stringify(ls.map(rotulo)));
    const a1 = ls.find(l => l.pedido === 'PC-ZZ901');
    confere('F1: a linha com lote parcial tem o selo com a NF e o dia', a1?.parcial === `Parcial: 1 lote já chegou (NF 5001 em ${diaBr(diaMais(-1))})`, a1?.parcial);
    confere('F1: a linha com lote mostra o que FALTA (6 dos 12 parafusos)', /Falta:/.test(a1?.celulas[2] || '') && a1?.resumo === '6 un ZZ PARAFUSO M6 · 5× ZZ CABO PP 2X1 · 2 pç ZZ SUPORTE DE TETO', JSON.stringify(a1));
    confere('F1: o botão imprime todas as que estão na tela', /Imprimir as 4 listas/.test(await textoDe(page, '[data-barra-fila]')));

    // ═══ F2: filtros e ordem no endereço ═══
    await clicarChipDaFila(page, 'Atrasadas');
    confere('F2: "Atrasadas" deixa só o pedido atrasado', await esperarLinhas(page, 1) && (await linhas(page))[0]?.pedido === 'PC-ZZ901');
    confere('F2: o filtro vai para o endereço', /#\/logistica\/recebimento\?fila=atrasadas$/.test(page.url()), page.url());
    await abrirFila(page, '?fila=coletadas&ordem=fornecedor');
    ls = await linhas(page);
    confere('F2: o link com o filtro abre filtrado (F5)', ls.length === 1 && ls[0].pedido === 'PC-ZZ903', JSON.stringify(ls.map(rotulo)));
    confere('F2: o link com a ordem escolhe a ordem', await page.evaluate(() => document.querySelector('[data-barra-fila] select')?.value) === 'fornecedor');
    await clicarChipDaFila(page, 'Todas');
    await esperarLinhas(page, 4);
    ls = await linhas(page);
    confere('F2: ordem por fornecedor (A a Z)', JSON.stringify(ls.map(rotulo)) === JSON.stringify(['PC-ZZ901', 'ZZ FORNECEDOR X', 'ZZ FORNECEDOR Y', 'PC-ZZ903']), JSON.stringify(ls.map(rotulo)));
    await abrirFila(page, '?fila=zzz');
    await espera(800);
    confere('F2: filtro inválido no link vira "Todas" e sai da barra', (await linhas(page)).length === 4 && !/fila=/.test(page.url()), page.url());
    await page.select('[data-barra-fila] select', 'recentes');
    await espera(500);
    ls = await linhas(page);
    confere('F2: "Pedido mais recente primeiro" põe o pedido de dezembro no alto', ls[0]?.pedido === 'PC-ZZ903' && ls[3]?.pedido === 'PC-ZZ901', JSON.stringify(ls.map(rotulo)));
    confere('F2: a ordem também vai para o endereço', /ordem=recentes/.test(page.url()), page.url());

    // ═══ F3: a busca ═══
    await abrirFila(page);
    await buscar(page, 'oc-zz-0903');
    confere('F3: busca pela OC', JSON.stringify((await linhas(page)).map(rotulo)) === '["PC-ZZ903"]');
    await buscar(page, 'nitrilica');
    confere('F3: busca pelo item, sem acento', JSON.stringify((await linhas(page)).map(rotulo)) === '["PC-ZZ903"]');
    await buscar(page, 'transistor');
    confere('F3: busca acha o fornecedor que traz o item (só a linha dele)', JSON.stringify((await linhas(page)).map(rotulo)) === '["ZZ FORNECEDOR Y"]');
    await buscar(page, 'zza1749');
    confere('F3: busca pelo "para quem" (a OP)', JSON.stringify((await linhas(page)).map(rotulo)) === '["PC-ZZ901"]');
    await buscar(page, 'nada que exista');
    confere('F3: busca sem resultado diz isso', /Nenhuma entrega com esta busca/.test(await textoDe(page, '[data-fila-vazia]')));

    // ═══ F4: a chave da DANFE ═══
    await buscar(page, CHAVE_X);
    await page.waitForSelector('[data-faixa-chave="achou"]', { timeout: 15000 }).catch(() => {});
    const f4 = await textoDe(page, '[data-faixa-chave]');
    confere('F4: a chave acha o fornecedor pelo CNPJ e mostra só a entrega dele', JSON.stringify((await linhas(page)).map(rotulo)) === '["ZZ FORNECEDOR X"]' && /NF-e 4321 \(série 1\) do CNPJ 12\.345\.678\/0001-95/.test(f4), f4);
    confere('F4: a faixa oferece receber com a NF', /Receber com a NF 4321/.test(f4));
    await foto(page, 'f4-chave');
    gravacoes.length = 0;
    await page.focus('[data-busca-fila]');
    await page.keyboard.press('Enter');
    await esperarJanelaDeReceber(page);
    confere('F4: Enter (o fim da leitura do código de barras) abre o recebimento do fornecedor da nota', /Receber Pedido — PC-ZZ902 · ZZ FORNECEDOR X/.test(await textoDe(page, '.modal-box')));
    confere('F4: a NF já vem preenchida com o número da chave', await valorDaNf(page) === '4321', await valorDaNf(page));
    confere('F4: ler a chave não grava nada', !deDado(gravacoes).length, JSON.stringify(deDado(gravacoes).map(g => g.url)));
    await clicarNaJanela(page, 'Cancelar');
    await espera(400);
    await buscar(page, CHAVE_SEM);
    await page.waitForSelector('[data-faixa-chave="nenhuma"]', { timeout: 15000 }).catch(() => {});
    const f4b = await textoDe(page, '[data-faixa-chave]');
    confere('F4: nota de fornecedor sem CNPJ no cadastro: faixa vermelha com o caminho, nenhuma linha', /Nenhuma entrega na fila do fornecedor da NF-e 777/.test(f4b) && /não está no cadastro de fornecedores do Compras \(ou o cadastro está sem o CNPJ\)/.test(f4b) && !(await linhas(page)).length
      && await page.evaluate(() => !!document.querySelector('[data-faixa-chave="nenhuma"] .acn-faixa.tom-erro')), f4b);
    const errada = CHAVE_X.slice(0, 43) + String((Number(CHAVE_X[43]) + 1) % 10);
    await buscar(page, errada);
    const f4c = await textoDe(page, '[data-faixa-chave="errada"]');
    confere('F4: chave com dígito errado avisa em vermelho e a fila segue inteira', /não confere/.test(f4c) && (await linhas(page)).length === 4, f4c);
    await buscar(page, '');

    // ═══ F5: o lote parcial ═══
    gravacoes.length = 0;
    await clicarNaLinha(page, 'PC-ZZ901', null, 'Receber');
    await esperarJanelaDeReceber(page);
    const aviso5 = await textoDe(page, '[data-aviso-lotes]');
    confere('F5: a janela avisa o lote que já chegou', /Parte desta entrega já chegou: 1 lote já chegou \(NF 5001/.test(aviso5), aviso5);
    let conf = await linhasDaConferencia(page);
    confere('F5: a conferência começa pelo que falta e mostra comprado e já chegou', JSON.stringify(conf.map(c => [c.nome, c.valor, c.celulas[2], c.celulas[3], c.celulas[4]])) ===
      JSON.stringify([['ZZ PARAFUSO M6', '6', '12', '6', '6'], ['ZZ CABO PP 2X1', '5', '5', '0', '5'], ['ZZ SUPORTE DE TETO', '2', '2', '0', '2']]), JSON.stringify(conf));
    await clicarChip(page, 'Chegou parte, o resto vem depois');
    await espera(300);
    await digitarItem(page, 'ZZ CABO PP 2X1', '2');
    await digitarItem(page, 'ZZ SUPORTE DE TETO', '0');
    confere('F5: a escolha "Chegou parte" fica (a janela não volta sozinha para divergência)', await chipAtivo(page) === 'Chegou parte, o resto vem depois', await chipAtivo(page));
    confere('F5: sem a escolha de divergência, nada pede para descrever divergência', !(await page.$('[data-divergencia-automatica]')) && !!(await page.$('[data-parcial]')));
    confere('F5: o botão diz "Registrar lote parcial"', await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].some(b => b.innerText.trim() === 'Registrar lote parcial')));
    await foto(page, 'f5-lote');
    await digitarNf(page, '5002');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Registrar lote parcial');
    await esperarGravacao(gravacoes, 'compras_recebimentos_parciais', 'POST');
    await esperarGravacao(gravacoes, 'pcp_pedidos_compra_historico', 'POST');
    await espera(2000);
    const lote5 = corpos(gravacoes, 'compras_recebimentos_parciais', 'POST')[0] || {};
    confere('F5: o lote grava a NF, o dia, o fornecedor e só os itens que chegaram', lote5.pedido_id === PID_A && lote5.numero_nf === '5002' && lote5.dia === HOJE && lote5.fornecedor === 'FORNECEDOR ZZ A' && lote5.quantidade === 8
      && JSON.stringify(lote5.itens) === JSON.stringify([{ posicao: 0, nome: 'ZZ PARAFUSO M6', recebido: 6 }, { posicao: 1, nome: 'ZZ CABO PP 2X1', recebido: 2 }]), JSON.stringify(lote5));
    const man5 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('F5: o comprovante diz que é lote parcial, o que chegou e o que falta', /^Lote parcial: 6× ZZ PARAFUSO M6; 2× ZZ CABO PP 2X1$/.test(man5.descricao || '') && man5.quantidade === 8 && man5.nf_conferida === true
      && /falta: .*ZZ CABO PP 2X1.*ZZ SUPORTE DE TETO/.test(man5.observacoes || '') && !/PARAFUSO/.test((man5.observacoes || '').split('falta:')[1] || ''), JSON.stringify(man5));
    const h5 = corpos(gravacoes, 'pcp_pedidos_compra_historico', 'POST')[0] || {};
    confere('F5: o histórico do Compras registra o lote (não muda a etapa)', h5.tipo === 'recebimento' && /Lote parcial recebido por/.test(h5.motivo || '') && /continua em Comprado/.test(h5.motivo || '') && h5.status_de === 'Comprado' && h5.status_para === 'Comprado', JSON.stringify(h5));
    const ch5 = corpos(gravacoes, 'compras_chegadas_itens', 'POST');
    confere('F5: a Engenharia recebe a chegada de cada item, com o que chegou ao todo (6 + 6 parafusos)', ch5.length === 2 && ch5.some(c => c.chave === 'i0' && c.quantidade === 12) && ch5.some(c => c.chave === 'i1' && c.quantidade === 2), JSON.stringify(ch5));
    confere('F5: o lote não mexe na entrega nem no pedido', !corpos(gravacoes, 'pcp_pedidos_compra', 'PATCH').length && !corpos(gravacoes, 'compras_entregas', 'PATCH').length && !corpos(gravacoes, 'demandas_setoriais', 'POST').length,
      JSON.stringify(deDado(gravacoes).map(g => g.metodo + ' ' + g.url.split('?')[0])));
    await espera(1500);
    const a5 = (await linhas(page)).find(l => l.pedido === 'PC-ZZ901');
    confere('F5: a linha continua na fila com os dois lotes e o que falta', /^Parcial: 2 lotes já chegaram/.test(a5?.parcial || '') && a5?.resumo === '3× ZZ CABO PP 2X1 · 2 pç ZZ SUPORTE DE TETO', JSON.stringify(a5));

    // ═══ F6: o último lote fecha o pedido com as NFs e as quantidades somadas ═══
    gravacoes.length = 0;
    await clicarNaLinha(page, 'PC-ZZ901', null, 'Receber');
    await esperarJanelaDeReceber(page);
    conf = await linhasDaConferencia(page);
    confere('F6: a conferência traz o que ainda falta (0 parafuso, 3 cabos, 2 suportes)', JSON.stringify(conf.map(c => c.valor)) === '["0","3","2"]', JSON.stringify(conf));
    confere('F6: com o que falta preenchido, "Confere" fica marcado', await chipAtivo(page) === 'Confere com o pedido');
    await digitarNf(page, '5003');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, 'pcp_pedidos_compra_historico', 'POST');
    await espera(2000);
    const ped6 = corpos(gravacoes, 'pcp_pedidos_compra', 'PATCH')[0] || {};
    confere('F6: o pedido vira Recebido com as três NFs e a soma de tudo (19)', ped6.status_compra === 'Recebido' && ped6.quantidade_recebida === 19 && ped6.numero_nf === '5001 / 5002 / 5003', JSON.stringify(ped6));
    const enc6 = gravacoes.filter(g => /compras_recebimentos_parciais\?/.test(g.url) && g.metodo === 'PATCH');
    confere('F6: os dois lotes são encerrados (nunca contam de novo)', enc6.length === 1 && (idsDaUrl(enc6[0].url, 'id') || []).length === 2 && !!JSON.parse(enc6[0].corpo).encerrado_em, JSON.stringify(enc6.map(g => g.url)));
    const man6 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('F6: o comprovante de agora leva só o que chegou agora (5)', man6.quantidade === 5, JSON.stringify(man6));
    const h6 = corpos(gravacoes, 'pcp_pedidos_compra_historico', 'POST')[0] || {};
    confere('F6: o histórico diz os lotes que somou e guarda o que já tinha chegado de cada item', h6.tipo === 'avanco' && /Somando os lotes que já tinham chegado \(NF 5001/.test(h6.motivo || '') && h6.dados?.itens?.[0]?.ja_chegou === 12, JSON.stringify(h6));
    confere('F6: nenhum lote novo gravado no recebimento final', !corpos(gravacoes, 'compras_recebimentos_parciais', 'POST').length);

    // ═══ F7: divergência por avaria (sem diferença de quantidade) exige foto ═══
    await espera(1500);
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarNaLinha(page, 'PC-ZZ903', null, 'Receber');
    await esperarJanelaDeReceber(page);
    await clicarChip(page, 'Tem divergência');
    await espera(300);
    confere('F7: a avaria pede a foto em vermelho', /anexe pelo menos uma foto/.test(await textoDe(page, '[data-fotos-recebimento]')));
    await page.type('.modal-box textarea', 'duas caixas molhadas');
    await digitarNf(page, '6001');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Registrar Divergência');
    await espera(900);
    const al7 = await lerAlertas(page);
    confere('F7: sem foto, a divergência por avaria é barrada e nada é gravado', al7.some(t => /anexe pelo menos uma foto/.test(t)) && !deDado(gravacoes).length, JSON.stringify(al7) + ' / ' + deDado(gravacoes).length);
    const png = path.join(os.tmpdir(), 'zz_foto_recebimento.png');
    fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
    const campoFoto = await page.$('.modal-box input[aria-label="Fotos do recebimento"]');
    await campoFoto.uploadFile(png);
    await espera(500);
    confere('F7: a foto escolhida aparece na lista', /zz_foto_recebimento\.png/.test(await textoDe(page, '[data-fotos-recebimento]')));
    await foto(page, 'f7-avaria-foto');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Registrar Divergência');
    await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST');
    await espera(1500);
    const sub7 = gravacoes.filter(g => /\/storage\/v1\/object\//.test(g.url));
    const man7 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('F7: com a foto, ela sobe à pasta privada da Logística e vai no comprovante', sub7.length === 1 && /acn-privado\/logistica\/recebimento\//.test(sub7[0].url) && Array.isArray(man7.fotos) && man7.fotos.length === 1 && /^privado:logistica\/recebimento\//.test(man7.fotos[0]), JSON.stringify({ sub: sub7.map(g => g.url), fotos: man7.fotos }));
    const d7 = corpos(gravacoes, 'demandas_setoriais', 'POST')[0] || {};
    confere('F7: a divergência segue para o Compras como sempre', /duas caixas molhadas/.test(d7.descricao || ''), d7.descricao);

    // F7b: pedido sem lista de itens — a diferença no número único é divergência de quantidade, não avaria: não pede foto
    const itensC = PEDIDO_C.itens;
    PEDIDO_C.itens = [];
    try {
      await abrirFila(page);
      gravacoes.length = 0;
      await limparAlertas(page);
      await clicarNaLinha(page, 'PC-ZZ903', null, 'Receber');
      await esperarJanelaDeReceber(page);
      const campoQtd = await page.$('.modal-box input[type="number"]');
      await campoQtd.focus();
      await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
      await campoQtd.type('8');
      await clicarChip(page, 'Tem divergência');
      await espera(300);
      confere('F7b: sem lista, quantidade diferente não pede foto', !/anexe pelo menos uma foto/.test(await textoDe(page, '[data-fotos-recebimento]')));
      await page.type('.modal-box textarea', 'vieram 8 de 10');
      await digitarNf(page, '6002');
      await responderEntradaNoEstoque(page);
      await clicarNaJanela(page, 'Registrar Divergência');
      await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST');
      await espera(1200);
      const al7b = await lerAlertas(page);
      confere('F7b: e grava a divergência sem foto', !al7b.some(t => /foto/.test(t)) && (corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {}).quantidade === 8, JSON.stringify(al7b));
    } finally { PEDIDO_C.itens = itensC; }

    // ═══ F8: imprimir a lista de conferência ═══
    reiniciar();   // o F6 encerrou os lotes do pedido A: volta ao lote de partida
    await abrirFila(page);
    await esperarLinhas(page, 4);
    await page.evaluate(() => { window.__folhas = []; window.open = () => ({ document: { write: (h) => window.__folhas.push(h), close() {} } }); });
    await page.evaluate(() => [...document.querySelectorAll('[data-barra-fila] button')].find(b => /^Imprimir as 4 listas$/.test(b.innerText.trim()))?.click());
    await espera(400);
    const h8 = await page.evaluate(() => window.__folhas.join(''));
    confere('F8: "Imprimir as 4 listas" monta uma folha por entrega', (h8.match(/<section class="folha/g) || []).length === 4 && /Conferência do recebimento — PC-ZZ901/.test(h8) && /ZZ LUVA NITRÍLICA/.test(h8), h8.slice(0, 300));
    confere('F8: a folha do pedido com lote mostra o que já chegou e avisa', /Já chegou parte desta entrega: 1 lote já chegou/.test(h8) && /<th class="q">Já chegou<\/th>/.test(h8));
    confere('F8: a folha não leva valor em reais', !/R\$/.test(h8));
    await page.evaluate(() => { window.__folhas = []; });
    await clicarNoMenu(page, 'PC-ZZ902', 'ZZ FORNECEDOR Y', 'Imprimir a lista');
    await espera(300);
    const h8b = await page.evaluate(() => window.__folhas.join(''));
    confere('F8: o "Imprimir" da linha imprime só aquela entrega, com os itens do fornecedor', (h8b.match(/<section class="folha/g) || []).length === 1 && /ZZ TRANSISTOR/.test(h8b) && !/ZZ RESISTOR/.test(h8b), h8b.slice(0, 200));

    confere('nenhum erro de página', !falhasDePagina.length && !consoleErros.some(e => /TypeError|ReferenceError|is not a function|Warning: Each child/.test(e)), [...falhasDePagina, ...consoleErros].slice(0, 3).join(' | '));
    await browser.close();

    // ═══ F9: celular — a barra e a janela com lote cabem na tela ═══
    reiniciar();
    ({ browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada }));
    await abrirFila(page);
    const medir = (sel) => page.evaluate((s) => { const e = document.querySelector(s); const r = e ? e.getBoundingClientRect() : null; return { jan: window.innerWidth, esq: r ? Math.round(r.left) : -1, dir: r ? Math.round(r.right) : 9999 }; }, sel);
    const m9 = await medir('[data-barra-fila]');
    const campos9 = await page.evaluate(() => ['[data-busca-fila]', '[data-barra-fila] select'].map(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? Math.round(r.right) : 9999; }));
    confere('F9: no celular a barra da fila (busca, ordem e filtros) cabe na tela', m9.esq >= 0 && m9.dir <= m9.jan + 1 && campos9.every(d => d <= m9.jan), JSON.stringify({ m9, campos9 }));
    await foto(page, 'f9-celular-fila');
    await clicarNaLinha(page, 'PC-ZZ901', null, 'Receber');
    await esperarJanelaDeReceber(page);
    const j9 = await medir('.modal-box');
    const in9 = await page.evaluate(() => [...document.querySelectorAll('[data-conferencia-itens] input, .modal-box input[aria-label="Fotos do recebimento"]')].map(i => Math.round(i.getBoundingClientRect().right)));
    confere('F9: a janela com as colunas do lote e o campo de fotos cabem na tela', j9.esq >= 0 && j9.dir <= j9.jan + 1 && in9.length === 4 && in9.every(d => d <= j9.jan), JSON.stringify({ j9, in9 }));
    await foto(page, 'f9-celular-janela');
    confere('F9: nenhum erro de página no celular', !falhasDePagina.length, falhasDePagina.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
    await foto(page, 'erro');
  } finally {
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
