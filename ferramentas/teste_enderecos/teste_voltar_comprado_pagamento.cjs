// Teste no navegador: "Voltar para Comprado" de um pedido RECEBIDO devolve o pagamento ao fornecedor a "aguardando recebimento" no Financeiro
// (pedido do Matheus em 10/12/2026, depois do PC-00274 recebido por engano: antes a etapa voltava e o pagamento continuava LIBERADO).
// Cenas: V1 a leitura do pagamento falha → nada muda; V2 o pagamento já está PAGO → a pergunta aparece e "Cancelar" não muda nada;
// V3 o pagamento está liberado → o pedido volta, depois o pagamento volta a aguardar, e o histórico guarda isso.
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); o pedido é INVENTADO, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_voltar_comprado_pagamento.cjs
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const FOTOS = process.env.FOTOS || '';
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const PID = 'cccccccc-0000-4000-8000-000000000275';
const PEDIDO = {
  id: PID, numero_pedido: 'PC-ZZ275', numero_oc: 'OC-ZZ-0275', codigo_antigo: null, descricao_material: 'ZZ PEÇA INVENTADA', fornecedor: 'FORNECEDOR ZZ', quantidade: 6, quantidade_comprada: 6,
  valor_compra: null, status_compra: 'Recebido', status_execucao: 'Pendente', data_prevista_recebimento: '2026-12-05', vencedora_id: null, vencedoras: null, itens: [{ nome: 'ZZ PEÇA INVENTADA', quantidade: 6 }],
  forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_tipo: null, vinculo_id: null,
  vinculo_descricao: null, opl: null, data_criacao: '2026-11-18T10:00:00Z', ultima_movimentacao_em: '2026-12-09T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: '229 serie 1',
  data_recebimento_real: '2026-12-09', quantidade_recebida: 6, data_conclusao: '2026-12-09', alerta_entrega_mencionado_em: null, centro_custo: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN',
};
let modoPagamento = 'falha';   // 'falha' | 'pago' | 'liberado'
const PAGAMENTO = () => ({ id: 'ffffffff-0000-4000-8000-000000000275', pedido_id: PID, status_faturamento: modoPagamento === 'pago' ? 'pago' : 'liberado', data_pagamento: modoPagamento === 'pago' ? '2026-12-09' : null, recebimento_confirmado: true });

const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/id=eq\./.test(url)) return /id=eq\.cccccccc/.test(url) ? { body: ehObjeto(r) ? PEDIDO : [PEDIDO] } : null;
    if (/id=in\./.test(url) && !/cccccccc/.test(url)) return null;
    return { body: [PEDIDO] };
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/pcp_pedidos_compra_historico\?/.test(url)) return /cccccccc/.test(url) ? { body: [] } : null;
  if (/\/rest\/v1\/pcp_pedidos_faturamento\?/.test(url) && /pedido_id=eq\.cccccccc/.test(url)) {
    if (modoPagamento === 'falha') return { status: 500, body: { message: 'falha simulada na leitura', code: 'XX000' } };
    return { body: ehObjeto(r) ? PAGAMENTO() : [PAGAMENTO()] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: PID }] };
  if (/pcp_pedidos_faturamento\?/.test(url) && metodo === 'PATCH') return { body: [{ id: 'ffffffff-0000-4000-8000-000000000275' }] };
  return { status: 201, body: [] };
};

const escritas = (gravacoes) => gravacoes.filter(g => g.metodo !== 'GET' && g.metodo !== 'HEAD' && g.metodo !== 'OPTIONS').map(g => ({ ...g, tabela: (/rest\/v1\/([a-z_]+)/.exec(g.url) || [])[1] }));
const avisosDaTela = async (page, alertas) => [...alertas, ...await page.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]'))];

async function abrirJanelaDeVoltar(page) {
  await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  // o pedido recebido fica recolhido em "Mostrar Recebidos e descartados" na tabela do Compras
  await page.waitForFunction(() => /PC-ZZ275|Mostrar Recebidos/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 40000 });
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button.acn-cmp-toggle')].find(x => /^Mostrar Recebidos/.test(x.innerText.trim())); b?.click(); });
  await page.waitForFunction(() => /PC-ZZ275/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 20000 });
  await espera(1200);
  const abriuMenu = await page.evaluate(() => {
    const cartoes = [...document.querySelectorAll('.acn-main *')].filter(e => e.children.length && /PC-ZZ275/.test(e.innerText) && e.querySelector('button[aria-haspopup]'));
    const cartao = cartoes.sort((a, b) => a.innerText.length - b.innerText.length)[0];
    const b = cartao?.querySelector('button[aria-haspopup]'); b?.click(); return !!b;
  });
  await espera(500);
  const clicou = await page.evaluate(() => { const it = [...document.querySelectorAll('[role="menuitem"], [role="menu"] button, .acn-menu button')].find(x => /Voltar para Comprado/.test(x.innerText)); it?.click(); return !!it; });
  if (!abriuMenu || !clicou) return false;
  await page.waitForFunction(() => /Voltar para "Comprado"/.test(document.querySelector('.modal-box')?.innerText || ''), { timeout: 20000 });
  const campos = await page.$$('.modal-box textarea');
  await campos[0].type('Recebido por engano, o material não chegou');
  await campos[1].type('Receber de novo quando chegar');
  return true;
}
const clicarVoltar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /^Voltar para Comprado$/.test(x.innerText.trim())); b?.click(); return !!b; });

(async () => {
  const { browser, page, gravacoes, alertas, consoleErros } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ V1: a leitura do pagamento falha → nada é gravado ═══
    modoPagamento = 'falha';
    const abriu1 = await abrirJanelaDeVoltar(page);
    confere('V1: o menu do cartão Recebido tem "Voltar para Comprado" e a janela abriu', abriu1);
    const textoJanela = await page.evaluate(() => (document.querySelector('.modal-box')?.innerText || '').replace(/\s+/g, ' '));
    confere('V1: a janela avisa que o pagamento volta a "aguardando recebimento" no Financeiro', /o pagamento ao fornecedor volta a "aguardando recebimento" no Financeiro/.test(textoJanela), textoJanela.slice(0, 300));
    await foto(page, 'v1-janela');
    gravacoes.length = 0;
    await clicarVoltar(page);
    await espera(2500);
    let av = await avisosDaTela(page, alertas);
    confere('V1: a leitura recusada avisa e diz que nada foi alterado', av.some(a => /Não foi possível conferir o pagamento desta compra no Financeiro .*Nada foi alterado/.test(a)), JSON.stringify(av.slice(-3)));
    confere('V1: nenhuma gravação foi feita', escritas(gravacoes).length === 0, JSON.stringify(escritas(gravacoes).map(e => e.tabela + ':' + e.metodo)));

    // ═══ V2: já pago → pergunta; "Cancelar" não muda nada ═══
    modoPagamento = 'pago';
    await abrirJanelaDeVoltar(page);
    gravacoes.length = 0;
    await clicarVoltar(page);
    await page.waitForSelector('.acn-dialogo', { timeout: 10000 }).catch(() => {});
    const pergunta = await page.evaluate(() => (document.querySelector('.acn-dialogo')?.innerText || '').replace(/\s+/g, ' '));
    confere('V2: com o pagamento já pago, a pergunta aparece', /já marcou esta compra como PAGA/.test(pergunta), pergunta);
    await foto(page, 'v2-pergunta');
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(b => b.innerText.trim() === 'Cancelar')?.click());
    await espera(1500);
    confere('V2: "Cancelar" não grava nada', escritas(gravacoes).length === 0, JSON.stringify(escritas(gravacoes).map(e => e.tabela + ':' + e.metodo)));

    // ═══ V3: liberado → o pedido volta e o pagamento volta a aguardar ═══
    modoPagamento = 'liberado';
    await abrirJanelaDeVoltar(page);
    gravacoes.length = 0;
    const antesAlertas = (await avisosDaTela(page, alertas)).length;
    await clicarVoltar(page);
    await new Promise((ok) => { const ini = Date.now(); const v = () => (escritas(gravacoes).some(e => e.tabela === 'pcp_pedidos_compra_historico') || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });
    await espera(800);
    const es = escritas(gravacoes);
    const ordem = es.map(e => e.tabela + ':' + e.metodo);
    const iPedido = ordem.indexOf('pcp_pedidos_compra:PATCH'), iPag = ordem.indexOf('pcp_pedidos_faturamento:PATCH'), iHist = ordem.indexOf('pcp_pedidos_compra_historico:POST');
    confere('V3: o pedido volta antes, depois o pagamento, depois o histórico', iPedido >= 0 && iPag > iPedido && iHist > iPag, ordem.join(' > '));
    const patchPedido = es[iPedido] ? JSON.parse(es[iPedido].corpo) : {};
    confere('V3: o pedido vai para Comprado', patchPedido.status_compra === 'Comprado', JSON.stringify(patchPedido));
    const pag = es[iPag] || {};
    const corpoPag = pag.corpo ? JSON.parse(pag.corpo) : {};
    const urlPag = decodeURIComponent(String(pag.url || '').replace(/\+/g, ' '));
    confere('V3: o pagamento volta a "aguardando_recebimento", sem a confirmação do recebimento', corpoPag.status_faturamento === 'aguardando_recebimento' && corpoPag.recebimento_confirmado === false && corpoPag.recebimento_confirmado_em === null, JSON.stringify(corpoPag));
    confere('V3: a gravação do pagamento só pega o deste pedido e o que ainda não foi pago', /pedido_id=eq\.cccccccc-0000-4000-8000-000000000275/.test(urlPag) && /data_pagamento=is\.null/.test(urlPag) && /status_faturamento=neq\.pago/.test(urlPag), urlPag);
    const hist = es[iHist] ? [].concat(JSON.parse(es[iHist].corpo))[0] : {};
    confere('V3: o histórico é um Reprocesso de Recebido para Comprado e guarda que o pagamento voltou', hist.tipo === 'retorno' && hist.status_de === 'Recebido' && hist.status_para === 'Comprado' && hist.dados?.pagamento === 'voltou_a_aguardar', JSON.stringify(hist).slice(0, 400));
    av = (await avisosDaTela(page, alertas)).slice(antesAlertas);
    confere('V3: nenhum aviso de falha do pagamento apareceu', !av.some(a => /pagamento NÃO voltou/.test(a)), JSON.stringify(av));
    await foto(page, 'v3-depois');

    confere('nenhum erro de página no console', !consoleErros.some(e => /TypeError|ReferenceError|is not a function/.test(e)), consoleErros.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
    await foto(page, 'erro');
  } finally {
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
