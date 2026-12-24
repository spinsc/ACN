// Teste no navegador: as melhorias de MÉDIA prioridade da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026).
// Cenas: M1 "Levar para" em cada linha (OP pelo setor que a separa, estoque, demanda geral, Engenharia) e o "Avisar a Engenharia" só na linha do item esperado;
// M2 as etiquetas em folha A4; M3 marcar linhas e receber em sequência com a mesma NF (fornecedores diferentes barram); M4 fechar no meio para a sequência;
// M5 a lista "Recebidos hoje" (resumo, situações, Ver pedido só de leitura, etiqueta com a NF, fotos, troca de dia no endereço, dia inválido);
// M6 leitura recusada (a fila e a lista do dia não dizem "nada"); M7 a fila se atualiza sozinha a cada minuto, sem fechar a janela aberta; M8 celular.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); os pedidos, as OPs, a espera da Engenharia
// e os comprovantes são INVENTADOS, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_media.cjs
// (a cena M7 espera um minuto de propósito: `PULAR_M7=1` a deixa de fora)
const { responderEntradaNoEstoque, abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const path = require('path');
const FOTOS = process.env.FOTOS || '';
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: false }); };

const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const HOJE = diaMais(0), ONTEM = diaMais(-1);

const PID_A = 'cccccccc-0000-4000-8000-000000000a01', PID_B = 'cccccccc-0000-4000-8000-000000000a02', PID_C = 'cccccccc-0000-4000-8000-000000000a03';
const PID_D = 'cccccccc-0000-4000-8000-000000000a04', PID_E = 'cccccccc-0000-4000-8000-000000000a05';
const OP_A = 'bbbbbbbb-0000-4000-8000-000000000a01';
const IT305 = 'dddddddd-0000-4000-8000-000000000305';
const COT_X = 'eeeeeeee-0000-4000-8000-0000000000aa', COT_Y = 'eeeeeeee-0000-4000-8000-0000000000ab';
const BASE_PEDIDO = {
  codigo_antigo: null, valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null,
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, data_criacao: '2026-11-18T10:00:00Z',
  ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO', prazo_entrega: '2026-12-15',
  vinculo_tipo: null, vinculo_descricao: null, opl: null, observacoes_compra: null, vencedora_id: null, vencedoras: null,
};
// A: compra de uma OP de Rádio em envio (quem separa é o Telecom), um fornecedor, dois itens
const PEDIDO_A = { ...BASE_PEDIDO, id: PID_A, numero_pedido: 'PC-ZZA01', numero_oc: 'OC-ZZ-A01', descricao_material: 'ZZ MATERIAL DO RÁDIO', fornecedor: 'ZZ RADIOCOM',
  quantidade: 7, quantidade_comprada: 7, data_prevista_recebimento: diaMais(-3), vinculo_tipo: 'op', vinculo_id: OP_A, vinculo_descricao: 'ZZR0001.2612', opl: 'ZZR0001.2612',
  itens: [{ nome: 'ZZ ANTENA VHF', quantidade: 2, quantidade_comprada: 2, descricao: '' }, { nome: 'ZZ CABO RG58', quantidade: 5, quantidade_comprada: 5, produto_codigo: '305', item_id: IT305, descricao: '' }] };
// B: dois fornecedores (X hoje, Y daqui a 5 dias), demanda geral; a Engenharia espera o item do Y
const PEDIDO_B = { ...BASE_PEDIDO, id: PID_B, numero_pedido: 'PC-ZZA02', numero_oc: 'OC-ZZ-A02', descricao_material: 'ZZ COMPONENTES', fornecedor: 'ZZ FORNECEDOR X',
  quantidade: 30, quantidade_comprada: 30, data_prevista_recebimento: diaMais(5), vencedora_id: COT_X,
  vencedoras: [{ cotacao_id: COT_X, itens: [0, 1], fornecedor: 'ZZ FORNECEDOR X' }, { cotacao_id: COT_Y, itens: [2], fornecedor: 'ZZ FORNECEDOR Y' }],
  itens: [{ nome: 'ZZ RESISTOR 10K', quantidade: 20, quantidade_comprada: 20, descricao: '' }, { nome: 'ZZ DIODO 15V', quantidade: 5, quantidade_comprada: 5, descricao: '' }, { nome: 'ZZ RACK DE TETO', quantidade: 1, quantidade_comprada: 1, descricao: '' }] };
// C: reposição de estoque, coletada
const PEDIDO_C = { ...BASE_PEDIDO, id: PID_C, numero_pedido: 'PC-ZZA03', numero_oc: 'OC-ZZ-A03', descricao_material: 'ZZ EPI', fornecedor: 'ZZ LOJA DE EPI', quantidade: 10, quantidade_comprada: 10,
  data_prevista_recebimento: diaMais(-2), forma_recebimento: 'coleta', coletado_em: diaMais(-1) + 'T15:00:00Z', coletado_por_nome: 'Comprador ZZ', vinculo_tipo: 'estoque', vinculo_descricao: 'ZZ LUVA',
  itens: [{ nome: 'ZZ LUVA NITRÍLICA', quantidade: 10, quantidade_comprada: 10, descricao: '' }] };
// D: o mesmo fornecedor X, outro pedido (veio na mesma NF que o X do B)
const PEDIDO_D = { ...BASE_PEDIDO, id: PID_D, numero_pedido: 'PC-ZZA04', numero_oc: 'OC-ZZ-A04', descricao_material: 'ZZ CONECTORES', fornecedor: 'ZZ Fornecedor X', criado_por_nome: 'Outra Pessoa ZZ',
  quantidade: 8, quantidade_comprada: 8, data_prevista_recebimento: diaMais(1), itens: [{ nome: 'ZZ CONECTOR MOLEX', quantidade: 8, quantidade_comprada: 8, descricao: '' }] };
// E: aparece na fila só depois (M7: a fila se atualiza sozinha)
const PEDIDO_E = { ...BASE_PEDIDO, id: PID_E, numero_pedido: 'PC-ZZA05', numero_oc: 'OC-ZZ-A05', descricao_material: 'ZZ CHEGOU DEPOIS', fornecedor: 'ZZ NOVO', quantidade: 1, quantidade_comprada: 1,
  data_prevista_recebimento: diaMais(2), itens: [{ nome: 'ZZ ITEM NOVO', quantidade: 1, quantidade_comprada: 1, descricao: '' }] };
const TODOS = [PEDIDO_A, PEDIDO_B, PEDIDO_C, PEDIDO_D, PEDIDO_E];
const linhaDeEntrega = (id, cot, forn, itens, dia) => ({ id, pedido_id: PID_B, cotacao_id: cot, fornecedor: forn, itens, data_prevista: dia, situacao: 'aguardando', numero_nf: null, data_recebimento_real: null,
  quantidade_recebida: null, observacoes: null, recebida_em: null, recebida_por: null, alerta_mencionado_em: null, posicao_em: null });
let ENTREGAS, NA_FILA, MANIFESTOS, falharPedidos = false, falharDia = false, leiturasDaFila = 0;
const reiniciar = () => {
  ENTREGAS = [linhaDeEntrega('ffffffff-0000-4000-8000-0000000000aa', COT_X, 'ZZ FORNECEDOR X', [0, 1], HOJE), linhaDeEntrega('ffffffff-0000-4000-8000-0000000000ab', COT_Y, 'ZZ FORNECEDOR Y', [2], diaMais(5))];
  NA_FILA = new Set([PID_A, PID_B, PID_C, PID_D]);
  MANIFESTOS = [
    { id: 'm-1', tipo: 'Recebimento', data: HOJE, data_criacao: new Date(Date.now() - 3 * 3600e3).toISOString(), remetente: 'ZZ RADIOCOM', nf_referencia: '0005001', descricao: 'ZZ ANTENA VHF: 2 un', quantidade: '2', nf_conferida: true, pedido_compra_id: PID_A, criado_por: 'a@zz', criado_por_nome: 'Recebedor ZZ', fotos: ['privado:logistica/recebimento/zz_1.png'], observacoes: null },
    { id: 'm-2', tipo: 'Recebimento', data: ONTEM, data_criacao: new Date(Date.now() - 2 * 3600e3).toISOString(), remetente: 'ZZ LOJA DE EPI', nf_referencia: '6001', descricao: 'Lote parcial: 4× ZZ LUVA NITRÍLICA', quantidade: '4', nf_conferida: true, pedido_compra_id: PID_C, criado_por: 'a@zz', criado_por_nome: 'Recebedor ZZ', fotos: [], observacoes: null },
    { id: 'm-3', tipo: 'Recebimento', data: HOJE, data_criacao: new Date(Date.now() - 1 * 3600e3).toISOString(), remetente: 'ZZ AVULSO', nf_referencia: '', descricao: 'Caixa sem pedido', quantidade: '1', nf_conferida: false, pedido_compra_id: null, criado_por: 'a@zz', criado_por_nome: 'Recebedor ZZ', fotos: [], observacoes: null },
  ];
  falharPedidos = false; falharDia = false;
};
reiniciar();
const MANIFESTO_ONTEM = { id: 'm-9', tipo: 'Recebimento', data: ONTEM, data_criacao: ONTEM + 'T14:00:00-03:00', remetente: 'ZZ DE ONTEM', nf_referencia: '9009', descricao: 'ZZ coisa de ontem', quantidade: '3', nf_conferida: false, pedido_compra_id: PID_D, criado_por: 'a@zz', criado_por_nome: 'Recebedor ZZ', fotos: [], observacoes: null };
const ESPERA = { id: 'eeee0000-0000-4000-8000-000000000001', titulo: 'ZZ Suporte da barra', numero_opl: null, situacao: 'em_andamento',
  espera_material: { itens: [{ pedido_id: PID_B, chave: 'i2', nome: 'ZZ RACK DE TETO', numero_oc: 'OC-ZZ-A02' }], chegou_em: null, liberada: null } };

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const idsDaUrl = (url, campo) => { const m = new RegExp(campo + '=in\\.\\(([^)]*)\\)').exec(url); if (m) return m[1].split(',').map(s => s.replace(/"/g, '')); const e = new RegExp(campo + '=eq\\.([^&]+)').exec(url); return e ? [e[1]] : null; };
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/status_compra=eq\.Comprado/.test(url)) { leiturasDaFila++; return falharPedidos ? { status: 500, body: { message: 'ZZ banco fora do ar' } } : { body: TODOS.filter(p => NA_FILA.has(p.id)) }; }
    const ids = idsDaUrl(url, 'id');
    if (ids) { const achados = TODOS.filter(p => ids.includes(p.id)); if (!achados.length && !/cccccccc/.test(url)) return null; return { body: ehObjeto(r) ? (achados[0] || null) : achados }; }
    return null;
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) { const ids = idsDaUrl(url, 'pedido_id') || []; return { body: ENTREGAS.filter(e => ids.includes(e.pedido_id)) }; }
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/oples\?select=id,/.test(url)) {
    const op = { id: OP_A, opl: 'ZZR0001.2612', tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', itens_vendidos: [], veiculo_id: null, data_chegada_pcp: null };
    const ids = idsDaUrl(url, 'id') || [], opls = idsDaUrl(url, 'opl') || [];
    return { body: ids.includes(OP_A) || opls.includes('ZZR0001.2612') ? [op] : [] };
  }
  if (/\/rest\/v1\/engenharia_desenvolvimento\?select=id,titulo,numero_opl,situacao,espera_material/.test(url)) return { body: [ESPERA] };
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && /tipo=eq\.Recebimento/.test(url)) {
    if (falharDia) return { status: 500, body: { message: 'ZZ comprovantes fora do ar' } };
    const de = (/data_criacao=gte\.([^&]+)/.exec(url) || [])[1], ate = (/data_criacao=lt\.([^&]+)/.exec(url) || [])[1];
    const dentro = [...MANIFESTOS, MANIFESTO_ONTEM].filter(m => new Date(m.data_criacao) >= new Date(de) && new Date(m.data_criacao) < new Date(ate));
    return { body: dentro.sort((a, b) => b.data_criacao.localeCompare(a.data_criacao)) };
  }
  if (/\/rest\/v1\/cadastro_itens\?select=id,unidade/.test(url)) { const ids = idsDaUrl(url, 'id') || []; return { body: ids.filter(i => i === IT305).map(i => ({ id: i, unidade: 'm' })) }; }
  if (/\/rest\/v1\/(pcp_pedidos_compra_anexos|pcp_pedidos_compra_valores|compras_chegadas_itens)\?/.test(url) && /cccccccc/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/compras_entregas\?/.test(url) && metodo === 'PATCH') {
    const id = (/id=eq\.([^&]+)/.exec(url) || [])[1];
    const e = ENTREGAS.find(x => x.id === id); if (e) Object.assign(e, JSON.parse(corpo || '{}'));
    return { body: [{ id }] };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') {
    const id = (/id=eq\.([^&]+)/.exec(url) || [])[1];
    if (JSON.parse(corpo || '{}').status_compra === 'Recebido') NA_FILA.delete(id);
    return { body: [{ id }] };
  }
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && metodo === 'POST') {
    for (const m of [].concat(JSON.parse(corpo || '[]'))) MANIFESTOS.push({ id: 'm-novo-' + MANIFESTOS.length, data_criacao: new Date().toISOString(), fotos: [], ...m });
    return { status: 201, body: [] };
  }
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

const corpos = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '\\?').test(g.url) && g.metodo === metodo).map(g => [].concat(JSON.parse(g.corpo || 'null'))).flat();
const textoDe = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].map(tr => ({
  pedido: tr.getAttribute('data-recebimento-pedido'), fornecedor: tr.getAttribute('data-recebimento-fornecedor'),
  levar: (tr.querySelector('[data-levar-para]')?.innerText || '').replace(/\s+/g, ' ').trim(), levarSetor: tr.querySelector('[data-levar-para]')?.getAttribute('data-levar-para'),
  avisarEng: !!tr.querySelector('[data-avisar-engenharia]'), botoes: [...tr.querySelectorAll('button')].map(b => b.innerText.trim()),
})));
const chaveDe = (l) => l.fornecedor ? `${l.pedido}/${l.fornecedor}` : l.pedido;
async function abrirFila(page, consulta = '') {
  await page.goto(BASE + '#/logistica/recebimento' + consulta, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-barra-fila]') || /Não foi possível ler a fila/.test(document.body.innerText), { timeout: 40000 });
  await espera(1200);
}
const esperarLinhas = (page, n) => page.waitForFunction((k) => document.querySelectorAll('.acn-main tr[data-recebimento-pedido]').length === k, { timeout: 15000 }, n).then(() => true, () => false);
const acharLinha = (pedido, fornecedor) => `[...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].find(t => t.getAttribute('data-recebimento-pedido') === ${JSON.stringify(pedido)} && (${JSON.stringify(fornecedor)} === null || t.getAttribute('data-recebimento-fornecedor') === ${JSON.stringify(fornecedor)}))`;
const clicarNaLinha = (page, pedido, fornecedor, botao) => page.evaluate(`(() => { const tr = ${acharLinha(pedido, fornecedor)}; const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim() === ${JSON.stringify(botao)}); if (b) b.click(); return !!b; })()`);
// 14/12/2026: imprimir ficou no menu ⋯ da linha
async function clicarNoMenu(page, pedido, fornecedor, item) {
  const abriu = await page.evaluate(`(() => { const tr = ${acharLinha(pedido, fornecedor)}; const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (b) b.click(); return !!b; })()`);
  if (!abriu) return false;
  await espera(350);
  return page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-menu [role="menuitem"]')].find(x => x.innerText.trim() === t); if (b) b.click(); return !!b; }, item);
}
const marcarLinha = (page, pedido, fornecedor) => page.evaluate(`(() => { const tr = ${acharLinha(pedido, fornecedor)}; const c = tr && tr.querySelector('[data-marcar-linha]'); if (c) c.click(); return !!c; })()`);
const clicarNaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
const clicarEm = (page, sel, texto) => page.evaluate((s, t) => { const b = [...document.querySelectorAll(s + ' button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, sel, texto);
async function esperarJanelaDeReceber(page) {
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(900);
}
async function digitarNf(page, nf) { const c = await page.$('.modal-box input[placeholder="Ex: 004821"]'); await c.click({ clickCount: 3 }); await c.type(nf); }
const valorDaNf = (page) => page.evaluate(() => document.querySelector('.modal-box input[placeholder="Ex: 004821"]')?.value);
const valorDoDia = (page) => page.evaluate(() => [...document.querySelectorAll('.modal-box input[type="date"]')][0]?.value);
const esperarGravacao = (gravacoes, tabela, metodo, n = 1) => new Promise((ok) => { const ini = Date.now(); const v = () => (corpos(gravacoes, tabela, metodo).length >= n || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });
// a janela de impressão: o teste a troca por uma que só guarda o HTML escrito
const prenderImpressao = (page) => page.evaluate(() => { window.__impressoes = []; window.open = () => ({ document: { write: (h) => window.__impressoes.push(h), close() {} } }); });
const impressoes = (page) => page.evaluate(() => window.__impressoes || []);
const recebidos = (page) => page.evaluate(() => [...document.querySelectorAll('[data-recebidos-do-dia] tr[data-recebido-situacao]')].map(tr => ({
  pedido: tr.getAttribute('data-recebido-pedido'), situacao: tr.getAttribute('data-recebido-situacao'), celulas: [...tr.cells].map(c => c.innerText.replace(/\s+/g, ' ').trim()),
})));

(async () => {
  let { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ M1: "Levar para" e o "Avisar a Engenharia" ═══
    await abrirFila(page);
    confere('M1: as cinco entregas aparecem', await esperarLinhas(page, 5));
    await page.waitForFunction(() => /Telecom/.test(document.querySelector('[data-recebimento-pedido="PC-ZZA01"] [data-levar-para]')?.innerText || ''), { timeout: 15000 }).catch(() => {});
    let ls = await linhas(page);
    const por = Object.fromEntries(ls.map(l => [chaveDe(l), l]));
    confere('M1: a compra da OP de Rádio em envio vai para quem a separa (Telecom)', por['PC-ZZA01']?.levar === 'Levar para: Telecom', JSON.stringify(por['PC-ZZA01']));
    confere('M1: a reposição de estoque vai para o Almoxarifado', por['PC-ZZA03']?.levar === 'Levar para: Almoxarifado', por['PC-ZZA03']?.levar);
    confere('M1: a demanda geral vai para quem pediu', por['PC-ZZA02/ZZ FORNECEDOR X']?.levar === 'Levar para: Pessoa ZZ' && por['PC-ZZA04']?.levar === 'Levar para: Outra Pessoa ZZ', JSON.stringify([por['PC-ZZA02/ZZ FORNECEDOR X']?.levar, por['PC-ZZA04']?.levar]));
    confere('M1: a linha do fornecedor que traz o item esperado diz a Engenharia', por['PC-ZZA02/ZZ FORNECEDOR Y']?.levar === 'Levar para: Pessoa ZZ (e Engenharia: 1 item)', por['PC-ZZA02/ZZ FORNECEDOR Y']?.levar);
    confere('M1: "Avisar a Engenharia" só na linha do item esperado', ls.filter(l => l.avisarEng).map(chaveDe).join() === 'PC-ZZA02/ZZ FORNECEDOR Y', JSON.stringify(ls.map(l => [chaveDe(l), l.avisarEng])));
    confere('M1: o botão antigo "Chegada de itens" saiu das linhas', !ls.some(l => l.botoes.includes('Chegada de itens')), JSON.stringify(ls.map(l => l.botoes)));
    confere('M1: toda linha tem o menu ⋯ e a caixa de marcar, sem os botões soltos de imprimir', ls.every(l => !l.botoes.includes('Etiquetas') && !l.botoes.includes('Imprimir')) && await page.evaluate(() => [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].every(t => !!t.querySelector('button[aria-label^="Mais ações"]'))) && await page.evaluate(() => document.querySelectorAll('.acn-main tr[data-recebimento-pedido] [data-marcar-linha]').length) === 5);
    confere('M1: o cabeçalho diz a hora da última atualização', /atualizada às \d{2}:\d{2}/.test(await textoDe(page, '[data-fila-atualizada]')));
    await foto(page, 'm1-fila');

    // ═══ M2: as etiquetas ═══
    await prenderImpressao(page);
    await clicarNoMenu(page, 'PC-ZZA01', null, 'Imprimir etiquetas');
    await espera(300);
    let imp = await impressoes(page);
    const etq = imp[0] || '';
    confere('M2: uma etiqueta por item, com o setor, o item e a quantidade com unidade', (etq.match(/class="etq"/g) || []).length === 2 && /<div class="setor">Telecom<\/div>/.test(etq) && /<b>5 m<\/b> ZZ CABO RG58/.test(etq) && /<b>2<\/b> ZZ ANTENA VHF/.test(etq), etq.slice(0, 300));
    confere('M2: a etiqueta tem o pedido, a OC, a linha para a NF e não leva dinheiro', /PC-ZZA01<\/b> · OC-ZZ-A01/.test(etq) && /NF __________/.test(etq) && !/R\$/.test(etq));
    await clicarNoMenu(page, 'PC-ZZA02', 'ZZ FORNECEDOR Y', 'Imprimir etiquetas');
    await espera(300);
    imp = await impressoes(page);
    confere('M2: o item que a Engenharia espera sai com "Engenharia" e o projeto', /<div class="setor">Engenharia<\/div>/.test(imp[1] || '') && /Desenvolvimento espera: ZZ Suporte da barra/.test(imp[1] || ''), (imp[1] || '').slice(0, 400));
    confere('M2: imprimir etiquetas não grava nada', !gravacoes.filter(g => !/rpc\/ver_como_/.test(g.url)).length);

    // ═══ M3: marcar e receber em sequência com a mesma NF ═══
    await marcarLinha(page, 'PC-ZZA02', 'ZZ FORNECEDOR X');
    await espera(300);
    confere('M3: uma linha marcada só diz o que falta (sem vermelho) e o botão fica desligado',
      /1 linha marcada/.test(await textoDe(page, '[data-barra-marcadas]')) && /duas ou mais/.test(await textoDe(page, '[data-barra-marcadas]'))
      && await page.evaluate(() => [...document.querySelectorAll('[data-barra-marcadas] button')].find(b => /em sequência/.test(b.innerText))?.disabled === true));
    await marcarLinha(page, 'PC-ZZA04', null);
    await marcarLinha(page, 'PC-ZZA01', null);
    await espera(300);
    const barraMista = await textoDe(page, '[data-barra-marcadas]');
    confere('M3: fornecedores diferentes: vermelho, com os nomes, e o botão desligado', /fornecedores diferentes \(ZZ RADIOCOM, ZZ FORNECEDOR X\)/.test(barraMista)
      && await page.evaluate(() => !!document.querySelector('[data-barra-marcadas] .acn-faixa.tom-erro')), barraMista);
    await marcarLinha(page, 'PC-ZZA01', null);
    await espera(300);
    const barra = await textoDe(page, '[data-barra-marcadas]');
    confere('M3: o mesmo fornecedor escrito de outro jeito ("ZZ Fornecedor X") pode', /2 linhas marcadas · ZZ FORNECEDOR X/.test(barra) && /Receber os 2 em sequência \(mesma NF\)/.test(barra), barra);
    await foto(page, 'm3-marcadas');
    gravacoes.length = 0;
    await limparAlertas(page);
    await clicarEm(page, '[data-barra-marcadas]', 'Receber os 2 em sequência (mesma NF)');
    await esperarJanelaDeReceber(page);
    confere('M3: a primeira janela é a do X do PC-ZZA02 (previsão mais antiga) e diz "1 de 2"', /Receber Pedido — PC-ZZA02 · ZZ FORNECEDOR X/.test(await textoDe(page, '.modal-box')) && await page.evaluate(() => document.querySelector('[data-faixa-sequencia]')?.getAttribute('data-faixa-sequencia')) === '1/2');
    await digitarNf(page, '7777');
    await page.evaluate((d) => { const c = document.querySelector('.modal-box input[type="date"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(c, d); c.dispatchEvent(new Event('input', { bubbles: true })); }, ONTEM);
    await espera(300);
    await foto(page, 'm3-sequencia-1');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST', 1);
    await page.waitForFunction(() => document.querySelector('[data-faixa-sequencia]')?.getAttribute('data-faixa-sequencia') === '2/2', { timeout: 30000 }).catch(() => {});
    await esperarJanelaDeReceber(page);
    confere('M3: a segunda janela abre sozinha, é a do PC-ZZA04 e diz "2 de 2" com o que já foi recebido', /Receber Pedido — PC-ZZA04/.test(await textoDe(page, '.modal-box')) && /Já recebidos nesta sequência: PC-ZZA02/.test(await textoDe(page, '[data-faixa-sequencia]')), await textoDe(page, '.modal-box'));
    confere('M3: a NF e o dia do pedido anterior já vêm preenchidos', await valorDaNf(page) === '7777' && await valorDoDia(page) === ONTEM, JSON.stringify([await valorDaNf(page), await valorDoDia(page)]));
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST', 2);
    await page.waitForFunction(() => !document.querySelector('[data-faixa-sequencia]'), { timeout: 30000 }).catch(() => {});
    await espera(1200);
    const man3 = corpos(gravacoes, 'logistica_manifestos', 'POST');
    confere('M3: dois comprovantes, cada um do seu pedido, com a mesma NF e o mesmo dia', man3.length === 2 && man3.every(m => m.nf_referencia === '7777' && m.data === ONTEM) && man3[0].pedido_compra_id === PID_B && man3[1].pedido_compra_id === PID_D, JSON.stringify(man3.map(m => [m.pedido_compra_id, m.nf_referencia, m.data])));
    confere('M3: cada pedido conferiu os SEUS itens (o X do PC-ZZA02 e o conector do PC-ZZA04)', /ZZ RESISTOR 10K/.test(man3[0]?.descricao || '') && !/MOLEX/.test(man3[0]?.descricao || '') && /ZZ CONECTOR MOLEX/.test(man3[1]?.descricao || ''), JSON.stringify(man3.map(m => m.descricao)));
    const avisos3 = await page.evaluate(() => document.body.innerText);
    confere('M3: no fim, o aviso diz os pedidos e a NF', /Sequência concluída: 2 pedidos recebidos com a NF 7777 \(PC-ZZA02, PC-ZZA04\)/.test(avisos3));
    confere('M3: as marcas saem e a fila relê sem os recebidos', await esperarLinhas(page, 3) && !(await page.$('[data-barra-marcadas]')), JSON.stringify((await linhas(page)).map(chaveDe)));

    // ═══ M4: fechar no meio para a sequência ═══
    reiniciar();
    await abrirFila(page);
    await esperarLinhas(page, 5);
    await marcarLinha(page, 'PC-ZZA02', 'ZZ FORNECEDOR X');
    await marcarLinha(page, 'PC-ZZA04', null);
    await espera(300);
    gravacoes.length = 0;
    await clicarEm(page, '[data-barra-marcadas]', 'Receber os 2 em sequência (mesma NF)');
    await esperarJanelaDeReceber(page);
    await clicarNaJanela(page, 'Cancelar');
    await espera(1200);
    confere('M4: fechar a primeira janela para a sequência sem gravar nada e as linhas seguem marcadas',
      !(await page.$('.modal-box')) && !corpos(gravacoes, 'logistica_manifestos', 'POST').length && /2 linhas marcadas/.test(await textoDe(page, '[data-barra-marcadas]')));
    await clicarEm(page, '[data-barra-marcadas]', 'Desmarcar');
    await espera(300);
    confere('M4: "Desmarcar" limpa as marcas', !(await page.$('[data-barra-marcadas]')));

    // ═══ M5: a lista "Recebidos hoje" ═══
    await page.waitForFunction(() => document.querySelectorAll('[data-recebidos-do-dia] tr[data-recebido-situacao]').length >= 2, { timeout: 20000 }).catch(() => {});
    let rec = await recebidos(page);
    confere('M5: a lista de hoje traz os três registros de hoje, o mais novo primeiro', rec.length === 3 && JSON.stringify(rec.map(r => r.situacao)) === '["avulso","parcial","confere"]', JSON.stringify(rec.map(r => [r.pedido, r.situacao])));
    confere('M5: o título e o resumo (notas diferentes, sem NF em vermelho)', /Recebidos hoje \(3\)/.test(await textoDe(page, '[data-recebidos-do-dia] .sec-hdr')) && /3 registros · 2 notas diferentes · 1 lote parcial · 1 sem número de NF/.test(await textoDe(page, '[data-resumo-do-dia]')), await textoDe(page, '[data-resumo-do-dia]'));
    const parcial5 = rec.find(r => r.situacao === 'parcial');
    confere('M5: o lote parcial lançado hoje com a chegada de ontem diz o dia da chegada', /chegou em/.test(parcial5?.celulas[4] || '') && parcial5?.pedido === 'PC-ZZA03', JSON.stringify(parcial5));
    const conf5 = rec.find(r => r.situacao === 'confere');
    confere('M5: a linha mostra o pedido, a OC, o fornecedor, a NF e quem registrou', conf5?.celulas[1] === 'PC-ZZA01 OC-ZZ-A01' && conf5?.celulas[2] === 'ZZ RADIOCOM' && conf5?.celulas[3] === '0005001' && conf5?.celulas[6] === 'Recebedor ZZ', JSON.stringify(conf5));
    await foto(page, 'm5-recebidos');
    await prenderImpressao(page);
    await page.evaluate(() => { const tr = document.querySelector('[data-recebidos-do-dia] tr[data-recebido-situacao="confere"]'); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Etiqueta')?.click(); });
    await espera(300);
    imp = await impressoes(page);
    confere('M5: a etiqueta de algo já recebido leva a NF e o dia da chegada, e o destino (Telecom)', /NF 0005001 · Chegou /.test(imp[0] || '') && /<div class="setor">Telecom<\/div>/.test(imp[0] || ''), (imp[0] || '').slice(0, 300));
    await clicarEm(page, '[data-recebidos-do-dia]', 'Imprimir a lista do dia');
    await espera(300);
    imp = await impressoes(page);
    confere('M5: a folha do dia lista os três registros com a coluna para marcar a nota', (imp[1] || '').match(/<tr>\s*<td>/g)?.length === 3 && /a coluna "Nota" é para marcar à mão/.test(imp[1] || ''));
    await page.evaluate(() => { const tr = document.querySelector('[data-recebidos-do-dia] tr[data-recebido-situacao="confere"]'); [...tr.querySelectorAll('button')].find(b => /^Fotos/.test(b.innerText.trim()))?.click(); });
    await page.waitForSelector('[aria-label="Fotos do recebimento"].modal-box', { timeout: 8000 }).catch(() => {});
    confere('M5: "Fotos (1)" abre a janela das fotos', !!(await page.$('[aria-label="Fotos do recebimento"]')) && /Fotos — PC-ZZA01 · NF 0005001/.test(await textoDe(page, '[aria-label="Fotos do recebimento"]')));
    await page.evaluate(() => document.querySelector('[aria-label="Fotos do recebimento"] [aria-label="Fechar"]')?.click());
    await espera(300);
    await page.evaluate(() => { const tr = document.querySelector('[data-recebidos-do-dia] tr[data-recebido-situacao="confere"]'); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Ver pedido')?.click(); });
    await page.waitForFunction(() => /ZZ ANTENA VHF/.test(document.querySelector('.modal-box')?.innerText || ''), { timeout: 15000 }).catch(() => {});
    const ver5 = await textoDe(page, '.modal-box');
    confere('M5: "Ver pedido" abre o pedido recebido só para leitura (sem "Receber")', /PC-ZZA01/.test(ver5) && /ZZ ANTENA VHF/.test(ver5) && !(await page.evaluate(() => [...document.querySelectorAll('.modal-box button')].some(b => /^Receber/.test(b.innerText.trim())))), ver5.slice(0, 200));
    await page.keyboard.press('Escape');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /^(Fechar|×)$/.test(x.innerText.trim()) || x.getAttribute('aria-label') === 'Fechar'); b?.click(); });
    await espera(400);
    await clicarEm(page, '[data-recebidos-do-dia] .acn-rec-dias', 'Ontem');
    await page.waitForFunction(() => /Recebidos em/.test(document.querySelector('[data-recebidos-do-dia] .sec-hdr')?.innerText || ''), { timeout: 15000 }).catch(() => {});
    await espera(800);
    rec = await recebidos(page);
    confere('M5: "Ontem" troca o dia, vai para o endereço e mostra só o de ontem', new RegExp(`dia=${ONTEM}`).test(page.url()) && rec.length === 1 && rec[0].situacao === 'divergencia' && rec[0].pedido === 'PC-ZZA04', page.url() + ' ' + JSON.stringify(rec.map(r => r.pedido)));
    await abrirFila(page, `?dia=${ONTEM}`);
    await page.waitForFunction(() => document.querySelectorAll('[data-recebidos-do-dia] tr[data-recebido-situacao]').length === 1, { timeout: 15000 }).catch(() => {});
    confere('M5: o link com o dia abre naquele dia (F5)', (await recebidos(page)).length === 1 && /Recebidos em/.test(await textoDe(page, '[data-recebidos-do-dia] .sec-hdr')));
    await abrirFila(page, '?dia=2099-01-01');
    await espera(800);
    confere('M5: dia no futuro no link vira hoje e sai da barra', /Recebidos hoje/.test(await textoDe(page, '[data-recebidos-do-dia] .sec-hdr')) && !/dia=/.test(page.url()), page.url());

    // ═══ M6: leitura recusada não vira "nada" ═══
    falharDia = true;
    await abrirFila(page);
    await page.waitForFunction(() => /Não foi possível ler o que foi recebido neste dia/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    const t6 = await textoDe(page, '[data-recebidos-do-dia]');
    confere('M6: a lista do dia que não foi lida diz isso em vermelho, sem "Nada foi registrado"', /Não foi possível ler o que foi recebido neste dia \(ZZ comprovantes fora do ar\)\. Isto não quer dizer que nada foi recebido/.test(t6) && !/Nada foi registrado/.test(t6), t6.slice(0, 300));
    falharDia = false; falharPedidos = true;
    await abrirFila(page);
    await page.waitForFunction(() => /Não foi possível ler a fila/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    const t6b = await textoDe(page, '.acn-main');
    confere('M6: a fila que não foi lida diz isso em vermelho, sem "Nenhum pedido comprado"', /Não foi possível ler a fila \(ZZ banco fora do ar\)/.test(t6b) && !/Nenhum pedido comprado aguardando recebimento/.test(t6b), t6b.slice(0, 300));
    falharPedidos = false;

    // ═══ M7: a fila se atualiza sozinha a cada minuto ═══
    if (!process.env.PULAR_M7) {
      reiniciar();
      await abrirFila(page);
      await esperarLinhas(page, 5);
      await clicarNaLinha(page, 'PC-ZZA03', null, 'Ver pedido');
      await page.waitForFunction(() => /ZZ LUVA/.test(document.querySelector('.modal-box')?.innerText || ''), { timeout: 15000 }).catch(() => {});
      const antes = leiturasDaFila;
      NA_FILA.add(PID_E);
      const apareceu = await page.waitForFunction(() => !!document.querySelector('.acn-main tr[data-recebimento-pedido="PC-ZZA05"]'), { timeout: 75000 }).then(() => true, () => false);
      confere('M7: em até um minuto a fila relê sozinha e o pedido novo aparece', apareceu && leiturasDaFila > antes, `${antes} → ${leiturasDaFila}`);
      confere('M7: a janela aberta continua aberta e a tabela não piscou para "Carregando"', /ZZ LUVA/.test(await textoDe(page, '.modal-box')) && !(await page.evaluate(() => /Carregando\.\.\./.test(document.querySelector('.acn-main .sec-card')?.innerText || ''))));
    }

    // ═══ M8: celular ═══
    await browser.close();
    ({ browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada }));
    reiniciar();
    await abrirFila(page);
    await esperarLinhas(page, 5);
    await marcarLinha(page, 'PC-ZZA02', 'ZZ FORNECEDOR X');
    await marcarLinha(page, 'PC-ZZA04', null);
    await espera(500);
    const larg = await page.evaluate(() => {
      const main = document.querySelector('.acn-main'); const barra = document.querySelector('[data-barra-marcadas]'); const dia = document.querySelector('[data-recebidos-do-dia] .acn-rec-dias');
      const fora = (el) => el ? el.getBoundingClientRect().right > window.innerWidth + 1 : true;
      return { pagina: document.documentElement.scrollWidth <= window.innerWidth + 1, barra: !fora(barra), dia: !fora(dia), main: !!main };
    });
    confere('M8: no celular, a barra das marcadas e a escolha do dia cabem na tela', larg.barra && larg.dia, JSON.stringify(larg));
    await foto(page, 'm8-celular');

    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
    const errosQueImportam = consoleErros.filter(e => !/Failed to load resource|net::ERR_FAILED|status of 500|favicon/i.test(e));
    confere('sem erro no console', !errosQueImportam.length, errosQueImportam.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
  } finally {
    await browser.close();
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? `, ${falhas} FALHA(S)` : ''}`);
    process.exit(falhas ? 1 : 0);
  }
})();
