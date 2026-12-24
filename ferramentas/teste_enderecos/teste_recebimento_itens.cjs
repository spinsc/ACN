// Teste no navegador: o que deve chegar em cada linha do recebimento (pedido do Matheus em 11/12/2026: "quem recebe não consegue analisar o que deveria
// estar chegando em cada linha ... deve poder abrir o PC e ver a lista de material previsto para chegar naquela linha e poder dar um recebimento mais assertivo").
// Cenas: R1 a fila mostra os itens de cada entrega e para quem é; R2 "Ver pedido" abre só os itens do fornecedor da linha e leva ao recebimento;
// R3 um item a menos vira divergência escrita item a item; R4 "Voltar ao comprado" desfaz a divergência marcada sozinha e o recebimento grava a soma;
// R5 "Confere" à mão com item diferente pergunta antes; R6 campo vazio barra; R7 entrega que aponta itens que saíram da lista volta ao número único, com aviso;
// R8 celular: a janela e a fila cabem na tela.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); os pedidos são INVENTADOS, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_itens.cjs
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const FOTOS = process.env.FOTOS || '';
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: false }); };

const PID_A = 'cccccccc-0000-4000-8000-000000000801';
const PID_B = 'cccccccc-0000-4000-8000-000000000802';
const IT305 = 'dddddddd-0000-4000-8000-000000000305', IT819 = 'dddddddd-0000-4000-8000-000000000819', ITRES = 'dddddddd-0000-4000-8000-000000000111';
const COT_X = 'eeeeeeee-0000-4000-8000-00000000000a', COT_Y = 'eeeeeeee-0000-4000-8000-00000000000b', COT_Z = 'eeeeeeee-0000-4000-8000-00000000000c';
const BASE_PEDIDO = {
  codigo_antigo: null, valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null,
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, data_criacao: '2026-11-18T10:00:00Z',
  ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO', prazo_entrega: '2026-12-15',
};
// A: um fornecedor só, três itens, para uma OP (a descrição antiga traz a linha do item, que o nome do pedido não mostra)
const PEDIDO_A = {
  ...BASE_PEDIDO, id: PID_A, numero_pedido: 'PC-ZZ801', numero_oc: 'OC-ZZ-0801', descricao_material: 'ZZ MATERIAL DA OP\n12× ZZ PARAFUSO M6', fornecedor: 'FORNECEDOR ZZ A',
  quantidade: 17, quantidade_comprada: 19, data_prevista_recebimento: '2026-12-20', vencedora_id: null, vencedoras: null, vinculo_tipo: 'op', vinculo_descricao: 'ZZA1749.2611', opl: 'ZZA1749.2611',
  observacoes_compra: 'Prioridade: Alta\nEntregar na doca 2',
  itens: [
    { nome: 'ZZ PARAFUSO M6', quantidade: 10, quantidade_comprada: 12, produto_codigo: '305', item_id: IT305, descricao: 'inox' },
    { nome: 'ZZ CABO PP 2X1', quantidade: 5, quantidade_comprada: 5, descricao: '' },
    { nome: 'ZZ SUPORTE DE TETO', quantidade: 2, quantidade_comprada: 2, produto_codigo: '819', item_id: IT819, descricao: '' },
  ],
};
// B: três fornecedores; Y aponta um item que existe e um que saiu da lista; Z só aponta itens que saíram (como o PC-00354 real em 11/12/2026)
const PEDIDO_B = {
  ...BASE_PEDIDO, id: PID_B, numero_pedido: 'PC-ZZ802', numero_oc: 'OC-ZZ-0802', descricao_material: 'ZZ COMPONENTES ELETRÔNICOS', fornecedor: 'ZZ FORNECEDOR X',
  quantidade: 30, quantidade_comprada: 30, data_prevista_recebimento: '2026-12-20', vencedora_id: COT_X, vinculo_tipo: null, vinculo_descricao: null, opl: null, observacoes_compra: 'Conferir a tensão dos diodos',
  vencedoras: [{ cotacao_id: COT_X, itens: [0, 1], fornecedor: 'ZZ FORNECEDOR X' }, { cotacao_id: COT_Y, itens: [2, 9], fornecedor: 'ZZ FORNECEDOR Y' }, { cotacao_id: COT_Z, itens: [14, 15], fornecedor: 'ZZ FORNECEDOR Z' }],
  itens: [
    { nome: 'ZZ RESISTOR 10K', quantidade: 20, quantidade_comprada: 20, produto_codigo: '111', item_id: ITRES, descricao: '' },
    { nome: 'ZZ DIODO 15V', quantidade: 5, quantidade_comprada: 5, descricao: 'zener' },
    { nome: 'ZZ TRANSISTOR', quantidade: 5, quantidade_comprada: 5, produto_codigo: '305', item_id: IT305, descricao: '' },
  ],
};
const PEDIDOS = [PEDIDO_A, PEDIDO_B];
const UNIDADES = { [IT305]: 'un', [IT819]: 'pç', [ITRES]: 'un' };
const linhaDeEntrega = (id, cot, forn, itens, dia) => ({ id, pedido_id: PID_B, cotacao_id: cot, fornecedor: forn, itens, data_prevista: dia, situacao: 'aguardando', numero_nf: null, data_recebimento_real: null,
  quantidade_recebida: null, observacoes: null, recebida_em: null, recebida_por: null, alerta_mencionado_em: null, posicao_em: null });
let ENTREGAS = [];
const reiniciarEntregas = () => {
  ENTREGAS = [
    linhaDeEntrega('ffffffff-0000-4000-8000-00000000000a', COT_X, 'ZZ FORNECEDOR X', [0, 1], '2026-12-09'),
    linhaDeEntrega('ffffffff-0000-4000-8000-00000000000b', COT_Y, 'ZZ FORNECEDOR Y', [2, 9], '2026-12-18'),
    linhaDeEntrega('ffffffff-0000-4000-8000-00000000000c', COT_Z, 'ZZ FORNECEDOR Z', [14, 15], '2026-12-22'),
  ];
};
reiniciarEntregas();

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const idsDaUrl = (url, campo) => { const m = new RegExp(campo + '=in\\.\\(([^)]*)\\)').exec(url); if (m) return m[1].split(',').map(s => s.replace(/"/g, '')); const e = new RegExp(campo + '=eq\\.([^&]+)').exec(url); return e ? [e[1]] : null; };
const simular = (url, r) => {
  if (/\/rest\/v1\/cadastro_itens\?select=id%2Cnome|\/rest\/v1\/cadastro_itens\?select=id,nome/.test(url)) { const ids = idsDaUrl(url, 'id') || []; return { body: ids.filter(i => UNIDADES[i]).map(i => ({ id: i, nome: 'ZZ ITEM ' + i.slice(-3), unidade: UNIDADES[i], controla_estoque: true, compra_multiplo: 100 })) }; }
  if (/\/rest\/v1\/compras_entradas_estoque\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    const ids = idsDaUrl(url, 'id');
    if (ids) { const achados = PEDIDOS.filter(p => ids.includes(p.id)); if (!achados.length && !/cccccccc/.test(url)) return null; return { body: ehObjeto(r) ? (achados[0] || null) : achados }; }
    if (/status_compra=eq\.Comprado/.test(url)) return { body: PEDIDOS };
    return null;
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) { const ids = idsDaUrl(url, 'pedido_id') || []; return { body: ENTREGAS.filter(e => ids.includes(e.pedido_id)) }; }
  if (/\/rest\/v1\/cadastro_itens\?select=id,unidade/.test(url)) { const ids = idsDaUrl(url, 'id') || []; return { body: ids.filter(i => UNIDADES[i]).map(i => ({ id: i, unidade: UNIDADES[i] })) }; }
  if (/\/rest\/v1\/(pcp_pedidos_compra_anexos|pcp_pedidos_compra_valores|compras_chegadas_itens)\?/.test(url) && /cccccccc/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/compras_entregas\?/.test(url) && metodo === 'PATCH') {
    const id = (/id=eq\.([^&]+)/.exec(url) || [])[1];
    const e = ENTREGAS.find(x => x.id === id && x.situacao !== 'recebida');
    if (!e) return { body: [] };
    Object.assign(e, JSON.parse(corpo));
    return { body: [{ id }] };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (/id=eq\.([^&]+)/.exec(url) || [])[1] }] };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

// a abertura do sistema encerra o 'Ver como' (uma função do banco); não é gravação de dado do recebimento
const deDado = (gravacoes) => gravacoes.filter(g => !/rpc\/ver_como_/.test(g.url));
const corpos = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '\\?').test(g.url) && g.metodo === metodo).map(g => [].concat(JSON.parse(g.corpo || 'null'))).flat();
const textoDe = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].map(tr => ({
  pedido: tr.getAttribute('data-recebimento-pedido'), fornecedor: tr.getAttribute('data-recebimento-fornecedor'),
  resumo: (tr.querySelector('[data-resumo-itens]')?.innerText || '').trim(), para: (tr.querySelector('[data-para-quem]')?.innerText || '').trim(),
  celulas: [...tr.cells].map(td => td.innerText.replace(/\s+/g, ' ').trim()),
})));
async function abrirFila(page) {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => document.querySelectorAll('.acn-main tr[data-recebimento-pedido="PC-ZZ802"]').length >= 3 && !!document.querySelector('.acn-main tr[data-recebimento-pedido="PC-ZZ801"]'), { timeout: 40000 });
  await espera(500);
}
const clicarNaLinha = (page, pedido, fornecedor, botao) => page.evaluate((p, f, b) => {
  const tr = [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].find(t => t.getAttribute('data-recebimento-pedido') === p && (!f || t.getAttribute('data-recebimento-fornecedor') === f));
  const bt = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim() === b); if (bt) bt.click(); return !!bt;
}, pedido, fornecedor, botao);
async function esperarJanelaDeReceber(page) {
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(700);
}
const linhasDaConferencia = (page) => page.evaluate(() => [...document.querySelectorAll('[data-conferencia-itens] tr[data-item-conferido]')].map(tr => ({
  nome: tr.getAttribute('data-item-conferido'), valor: tr.querySelector('input')?.value, situacao: tr.cells[5]?.innerText.trim(), un: tr.cells[3]?.innerText.trim(), alerta: tr.classList.contains('acn-linha-alerta'),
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
const chipAtivo = (page) => page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-chips button')].find(b => b.getAttribute('aria-pressed') === 'true')?.innerText.trim());
const responderSemItem = async (page) => { await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-rec-est')].filter(b => b.querySelector('input[placeholder="Qual item do cadastro é este?"]')).forEach(b => [...b.querySelectorAll('button')].find(x => x.innerText.trim() === 'Não é de estoque')?.click())); await espera(300); };
const clicarNaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
const esperarGravacao = (gravacoes, tabela, metodo) => new Promise((ok) => { const ini = Date.now(); const v = () => (corpos(gravacoes, tabela, metodo).length || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });

(async () => {
  let { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ R1: a fila mostra os itens de cada entrega e para quem é ═══
    await abrirFila(page);
    await foto(page, 'r1-fila');
    const ls = await linhas(page);
    const a = ls.find(l => l.pedido === 'PC-ZZ801');
    const x = ls.find(l => l.fornecedor === 'ZZ FORNECEDOR X'), y = ls.find(l => l.fornecedor === 'ZZ FORNECEDOR Y'), z = ls.find(l => l.fornecedor === 'ZZ FORNECEDOR Z');
    confere('R1: o pedido de três fornecedores tem uma linha por fornecedor', ls.filter(l => l.pedido === 'PC-ZZ802').length === 3, JSON.stringify(ls.map(l => l.fornecedor)));
    confere('R1: a linha do pedido de um fornecedor mostra todos os itens, com quantidade comprada e unidade do cadastro', a?.resumo === '12 un ZZ PARAFUSO M6 · 5× ZZ CABO PP 2X1 · 2 pç ZZ SUPORTE DE TETO', a?.resumo);
    confere('R1: o nome do pedido não repete a linha do item ("12× ZZ PARAFUSO M6")', /^ZZ MATERIAL DA OP/.test(a?.celulas[2] || '') && !/12× ZZ PARAFUSO/.test((a?.celulas[2] || '').split('12 un')[0]), a?.celulas[2]);
    confere('R1: a linha diz para quem é (a OP)', a?.para === 'Para: OP ZZA1749.2611', a?.para);
    confere('R1: a coluna Qtd diz quantos itens (não soma unidades diferentes)', a?.celulas[4] === '3 itens', a?.celulas[4]);
    confere('R1: a linha do fornecedor X mostra só os itens dele', x?.resumo === '20 un ZZ RESISTOR 10K · 5× ZZ DIODO 15V' && x?.celulas[4] === '2 itens', JSON.stringify(x));
    confere('R1: a linha do fornecedor Y mostra o item dele e avisa o item que saiu da lista', y?.resumo === '5 un ZZ TRANSISTOR' && /Itens fora da lista do pedido/.test(y?.celulas[2] || '') && y?.celulas[4] === '5 un', JSON.stringify(y));
    confere('R1: a linha do fornecedor Z (só itens que saíram da lista) não inventa item e avisa', z?.resumo === '' && /Itens fora da lista do pedido/.test(z?.celulas[2] || ''), JSON.stringify(z));
    confere('R1: toda linha tem o botão "Ver pedido"', ls.length >= 4 && (await page.evaluate(() => [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido]')].every(tr => [...tr.querySelectorAll('button')].some(b => b.innerText.trim() === 'Ver pedido')))));

    // ═══ R2: "Ver pedido" mostra só os itens do fornecedor da linha e leva ao recebimento ═══
    gravacoes.length = 0;
    await clicarNaLinha(page, 'PC-ZZ802', 'ZZ FORNECEDOR X', 'Ver pedido');
    await page.waitForFunction(() => document.querySelector('[data-teste="ver-pedido-recebimento"] [data-item-previsto]') && !/Lendo o pedido/.test(document.querySelector('[data-teste="ver-pedido-recebimento"]').innerText), { timeout: 30000 });
    await espera(600);
    await foto(page, 'r2-ver-pedido');
    const previstos = await page.evaluate(() => [...document.querySelectorAll('[data-teste="ver-pedido-recebimento"] tr[data-item-previsto]')].map(tr => [...tr.cells].map(c => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ')));
    confere('R2: a janela lista só os itens do fornecedor X, com código, quantidade e unidade', JSON.stringify(previstos) === JSON.stringify(['111 | ZZ RESISTOR 10K | 20 | un', '— | ZZ DIODO 15V zener | 5 | —']), JSON.stringify(previstos));
    const outros = await textoDe(page, '[data-teste="ver-pedido-recebimento"] [data-outros-fornecedores]');
    confere('R2: os outros fornecedores aparecem à parte, com o que trazem', /ZZ FORNECEDOR Y/.test(outros) && /5 un ZZ TRANSISTOR/.test(outros) && /ZZ FORNECEDOR Z/.test(outros) && /não estão mais na lista/.test(outros), outros);
    const janelaB = await textoDe(page, '[data-teste="ver-pedido-recebimento"]');
    confere('R2: a janela mostra para quem é, quem pediu, o comprador, as observações e os anexos', /Uso geral \(sem vínculo\)/.test(janelaB) && /Pessoa ZZ · Teste/.test(janelaB) && /Comprador ZZ/.test(janelaB) && /Conferir a tensão dos diodos/.test(janelaB) && /Nenhum anexo/.test(janelaB), janelaB.slice(0, 500));
    confere('R2: a janela não grava nada', !deDado(gravacoes).length, JSON.stringify(gravacoes.map(g => g.url)));
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="ver-pedido-recebimento"] button')].find(x => x.innerText.trim() === 'Receber esta entrega'); b?.click(); });
    await esperarJanelaDeReceber(page);
    confere('R2: "Receber esta entrega" abre a janela de receber do fornecedor X', /Receber Pedido — PC-ZZ802 · ZZ FORNECEDOR X/.test(await textoDe(page, '.modal-box')));

    // ═══ R3: um item a menos vira divergência, escrita item a item ═══
    let conf = await linhasDaConferencia(page);
    confere('R3: a conferência vem com os itens de X e a quantidade comprada preenchida', JSON.stringify(conf.map(c => [c.nome, c.valor, c.un])) === JSON.stringify([['ZZ RESISTOR 10K', '20', 'un'], ['ZZ DIODO 15V', '5', '—']]), JSON.stringify(conf));
    confere('R3: com tudo como comprado, "Confere com o pedido" fica marcado', await chipAtivo(page) === 'Confere com o pedido');
    await digitarItem(page, 'ZZ RESISTOR 10K', '16');
    conf = await linhasDaConferencia(page);
    confere('R3: o item a menos fica em vermelho com "Faltam 4"', conf[0].situacao === 'Faltam 4' && conf[0].alerta && conf[1].situacao === 'Confere', JSON.stringify(conf));
    confere('R3: a janela marca "Tem divergência" sozinha', await chipAtivo(page) === 'Tem divergência');
    const auto = await textoDe(page, '[data-divergencia-automatica]');
    confere('R3: o texto da divergência já vem escrito item a item', auto === 'O que não bateu: ZZ RESISTOR 10K: chegaram 16 de 20 un (faltam 4)', auto);
    confere('R3: o total é a soma dos itens', /Total que chegou: 21 de 25 comprados em 2 itens/.test(await textoDe(page, '[data-total-recebido]')), await textoDe(page, '[data-total-recebido]'));
    confere('R3: com a lista de itens, o campo único de quantidade some', !(await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-label')].some(l => l.textContent.trim() === 'Quantidade Recebida'))));
    await foto(page, 'r3-divergencia');
    await digitarNf(page, '900');
    await page.type('.modal-box textarea', 'caixa amassada');
    await responderSemItem(page);
    await clicarNaJanela(page, 'Registrar Divergência');
    await esperarGravacao(gravacoes, 'pcp_pedidos_compra_historico', 'POST');
    await espera(1500);
    const man3 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('R3: o comprovante (manifesto) diz o que chegou de cada item e a soma', man3.descricao === '16 un ZZ RESISTOR 10K; 5× ZZ DIODO 15V' && man3.quantidade === 21 && man3.remetente === 'ZZ FORNECEDOR X', JSON.stringify(man3));
    const ent3 = corpos(gravacoes, 'compras_entregas', 'PATCH')[0] || {};
    confere('R3: a entrega de X fica com divergência e o texto item a item + o que a pessoa escreveu', ent3.situacao === 'divergencia' && ent3.observacoes === 'ZZ RESISTOR 10K: chegaram 16 de 20 un (faltam 4) — caixa amassada' && ent3.quantidade_recebida === 21, JSON.stringify(ent3));
    const h3 = corpos(gravacoes, 'pcp_pedidos_compra_historico', 'POST')[0] || {};
    confere('R3: o histórico guarda a divergência e a conferência de cada item', h3.tipo === 'recebimento_divergencia' && /Divergência: ZZ RESISTOR 10K: chegaram 16 de 20 un \(faltam 4\) — caixa amassada\./.test(h3.motivo || '')
      && JSON.stringify(h3.dados?.itens) === JSON.stringify([{ posicao: 0, nome: 'ZZ RESISTOR 10K', codigo: '111', unidade: 'un', comprado: 20, recebido: 16 }, { posicao: 1, nome: 'ZZ DIODO 15V', codigo: null, unidade: null, comprado: 5, recebido: 5 }]), JSON.stringify(h3));
    const d3 = corpos(gravacoes, 'demandas_setoriais', 'POST')[0] || {};
    confere('R3: a pendência do Compras diz o que faltou item a item', /\[DIVERGÊNCIA NO RECEBIMENTO\] Pedido PC-ZZ802/.test(d3.descricao || '') && /ZZ RESISTOR 10K: chegaram 16 de 20 un \(faltam 4\)/.test(d3.descricao || ''), d3.descricao);

    // ═══ R4: "Voltar ao comprado" desfaz a divergência marcada sozinha; o recebimento grava a soma ═══
    gravacoes.length = 0;
    await abrirFila(page);
    await clicarNaLinha(page, 'PC-ZZ801', null, 'Receber');
    await esperarJanelaDeReceber(page);
    conf = await linhasDaConferencia(page);
    confere('R4: a conferência do pedido de um fornecedor traz os três itens', conf.length === 3 && conf[0].valor === '12' && conf[2].un === 'pç', JSON.stringify(conf));
    const sub4 = await textoDe(page, '.modal-box .acn-modal-sub');
    confere('R4: o alto da janela diz quantos itens e para quem é (não soma unidades)', /3 itens/.test(sub4) && /Para: OP ZZA1749\.2611/.test(sub4) && !/Qtd pedida/.test(sub4), sub4);
    await digitarItem(page, 'ZZ CABO PP 2X1', '0');
    confere('R4: item que não chegou: "Não chegou" e divergência marcada sozinha', (await linhasDaConferencia(page))[1].situacao === 'Não chegou' && await chipAtivo(page) === 'Tem divergência');
    await clicarNaJanela(page, 'Voltar ao comprado');
    await espera(400);
    confere('R4: "Voltar ao comprado" repõe as quantidades e desmarca a divergência', (await linhasDaConferencia(page))[1].valor === '5' && await chipAtivo(page) === 'Confere com o pedido');
    await digitarNf(page, '901');
    await responderSemItem(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, 'pcp_pedidos_compra_historico', 'POST');
    await espera(1500);
    const man4 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('R4: o manifesto grava a soma (19) e cada item', man4.quantidade === 19 && man4.descricao === '12 un ZZ PARAFUSO M6; 5× ZZ CABO PP 2X1; 2 pç ZZ SUPORTE DE TETO' && man4.nf_conferida === true, JSON.stringify(man4));
    const ped4 = corpos(gravacoes, 'pcp_pedidos_compra', 'PATCH')[0] || {};
    confere('R4: o pedido vira Recebido com a quantidade somada', ped4.status_compra === 'Recebido' && ped4.quantidade_recebida === 19 && ped4.tem_divergencia === false, JSON.stringify(ped4));
    const h4 = corpos(gravacoes, 'pcp_pedidos_compra_historico', 'POST')[0] || {};
    confere('R4: o histórico diz conferido, quantidade 19, e guarda os três itens', h4.tipo === 'avanco' && /quantidade 19\. Conferido\./.test(h4.motivo || '') && h4.dados?.itens?.length === 3, JSON.stringify(h4));

    // ═══ R5: "Confere" à mão com item diferente pergunta antes de gravar ═══
    gravacoes.length = 0;
    await abrirFila(page);
    await clicarNaLinha(page, 'PC-ZZ801', null, 'Receber');
    await esperarJanelaDeReceber(page);
    await digitarItem(page, 'ZZ PARAFUSO M6', '10');
    await page.evaluate(() => { [...document.querySelectorAll('.modal-box .acn-chips button')].find(b => b.innerText.trim() === 'Confere com o pedido')?.click(); });
    await espera(300);
    const faixa5 = await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()).find(t => /não bate com o comprado/.test(t)) || '');
    confere('R5: com "Confere" à mão e item diferente, a faixa vermelha avisa', /A quantidade não bate com o comprado em 1 item: ZZ PARAFUSO M6: chegaram 10 de 12 un \(faltam 2\)/.test(faixa5), faixa5);
    confere('R5: a escolha à mão fica (a janela não volta sozinha para divergência)', await chipAtivo(page) === 'Confere com o pedido');
    await digitarNf(page, '902');
    await responderSemItem(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await page.waitForSelector('.acn-dialogo', { timeout: 10000 }).catch(() => {});
    const pergunta = await textoDe(page, '.acn-dialogo');
    confere('R5: antes de gravar, a pergunta mostra o que não bateu', /A quantidade não bate com o comprado/.test(pergunta) && /ZZ PARAFUSO M6: chegaram 10 de 12 un \(faltam 2\)/.test(pergunta) && /CONFERIDO mesmo assim/.test(pergunta), pergunta);
    await foto(page, 'r5-pergunta');
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(b => b.innerText.trim() === 'Cancelar')?.click());
    await espera(1200);
    confere('R5: "Cancelar" na pergunta não grava nada', !deDado(gravacoes).length, JSON.stringify(gravacoes.map(g => g.metodo + ' ' + g.url)));

    // ═══ R6: campo vazio barra (vazio não vale como zero) ═══
    await limparAlertas(page);
    await digitarItem(page, 'ZZ CABO PP 2X1', '');
    confere('R6: o item vazio pede a quantidade', (await linhasDaConferencia(page))[1].situacao === 'Informe (0 se não chegou)');
    await responderSemItem(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await espera(900);
    const al6 = await lerAlertas(page);
    confere('R6: a gravação é barrada com a frase certa e nada é gravado', al6.some(t => t === 'Informe quanto chegou de ZZ CABO PP 2X1 (0 se não chegou).') && !deDado(gravacoes).length, JSON.stringify(al6) + ' / ' + deDado(gravacoes).length);
    await clicarNaJanela(page, 'Cancelar');
    await espera(400);

    // ═══ R7: a entrega que só aponta itens que saíram da lista volta ao número único, com aviso ═══
    await clicarNaLinha(page, 'PC-ZZ802', 'ZZ FORNECEDOR Z', 'Receber');
    await esperarJanelaDeReceber(page);
    const j7 = await textoDe(page, '.modal-box');
    confere('R7: sem item que exista, a janela avisa em vermelho e volta ao campo de quantidade único', /aponta 2 itens que não estão mais na lista do pedido \(posição 15, 16\)/.test(j7) && !(await page.$('[data-conferencia-itens]'))
      && await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-label')].some(l => l.textContent.trim() === 'Quantidade Recebida')), j7.slice(0, 900));
    await foto(page, 'r7-itens-fora');
    await clicarNaJanela(page, 'Cancelar');

    // ═══ E1: a compra recebida entra no saldo (5.13): linha sem item é respondida, a unidade é convertida e o banco recebe o total ═══
    gravacoes.length = 0;
    await abrirFila(page);
    await clicarNaLinha(page, 'PC-ZZ801', null, 'Receber');
    await esperarJanelaDeReceber(page);
    const quadro = await textoDe(page, '[data-teste="entrada-no-estoque"]');
    confere('E1: o quadro mostra o item do cadastro de cada linha e pede o da linha digitada', /ZZ ITEM 305/.test(quadro) && /ZZ CABO PP 2X1/.test(quadro), quadro);
    await digitarNf(page, '950');
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await espera(800);
    confere('E1: sem dizer o item do cabo, não grava', !deDado(gravacoes).length && (await lerAlertas(page)).some(t => /escolha o item do cadastro/.test(t)), JSON.stringify(await lerAlertas(page)));
    await limparAlertas(page);
    await responderSemItem(page);
    await page.evaluate(() => [...document.querySelectorAll('.modal-box .acn-rec-est button')].find(b => b.innerText.trim() === 'Embalagem de 100')?.click());
    await espera(300);
    confere('E1: a conta da unidade aparece', /entram 1200 un/.test(await textoDe(page, '[data-teste="entrada-no-estoque"]')), await textoDe(page, '[data-teste="entrada-no-estoque"]'));
    await foto(page, 'e1-entrada');
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await new Promise((ok) => { const ini = Date.now(); const v = () => (gravacoes.some(g => /rpc\/estoque_receber_compra/.test(g.url)) || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });
    const rpc = JSON.parse(gravacoes.find(g => /rpc\/estoque_receber_compra/.test(g.url))?.corpo || '{}');
    confere('E1: o banco recebe o total e o fator de cada linha', rpc.p_pedido === PID_A && rpc.p_parte === '' && JSON.stringify(rpc.p_linhas?.map(l => [l.indice, !!l.item_id, l.total_compra, l.fator])) === JSON.stringify([[0, true, 12, 100], [1, false, 5, 1], [2, true, 2, 1]]), JSON.stringify(rpc));

    confere('nenhum erro de página', !falhasDePagina.length && !consoleErros.some(e => /TypeError|ReferenceError|is not a function|Warning: Each child/.test(e)), [...falhasDePagina, ...consoleErros].slice(0, 3).join(' | '));
    await browser.close();

    // ═══ R8: celular — a fila e as duas janelas cabem na tela ═══
    reiniciarEntregas();
    ({ browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada }));
    await abrirFila(page);
    const cabe = () => page.evaluate(() => { const m = document.querySelector('.modal-box'); const r = m ? m.getBoundingClientRect() : null; return { doc: document.documentElement.scrollWidth, jan: window.innerWidth, dir: r ? Math.round(r.right) : 0, esq: r ? Math.round(r.left) : 0 }; });
    let c8 = await cabe();
    confere('R8: no celular a fila não estoura a largura da tela', c8.doc <= c8.jan + 1, JSON.stringify(c8));
    await clicarNaLinha(page, 'PC-ZZ801', null, 'Ver pedido');
    await page.waitForFunction(() => document.querySelector('[data-teste="ver-pedido-recebimento"] [data-item-previsto]'), { timeout: 30000 });
    await espera(600);
    c8 = await cabe();
    confere('R8: a janela "Ver pedido" cabe na tela do celular', c8.esq >= 0 && c8.dir <= c8.jan + 1 && c8.doc <= c8.jan + 1, JSON.stringify(c8));
    await foto(page, 'r8-celular-ver-pedido');
    await page.evaluate(() => { [...document.querySelectorAll('[data-teste="ver-pedido-recebimento"] button')].find(x => x.innerText.trim() === 'Receber este pedido')?.click(); });
    await esperarJanelaDeReceber(page);
    c8 = await cabe();
    const campos = await page.evaluate(() => [...document.querySelectorAll('[data-conferencia-itens] input')].map(i => { const r = i.getBoundingClientRect(); return Math.round(r.right); }));
    confere('R8: a janela de receber e os campos de quantidade cabem na tela do celular', c8.esq >= 0 && c8.dir <= c8.jan + 1 && campos.length === 3 && campos.every(d => d <= c8.jan), JSON.stringify({ c8, campos }));
    await foto(page, 'r8-celular-receber');
    confere('R8: nenhum erro de página no celular', !falhasDePagina.length, falhasDePagina.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
    await foto(page, 'erro');
  } finally {
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
