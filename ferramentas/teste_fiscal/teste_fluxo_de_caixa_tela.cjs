// Teste de NAVEGADOR da aba "Fluxo de caixa" do Financeiro (R4, 24/12/2026). TODA gravação é abortada ou respondida pelo próprio teste: só se confere o que SERIA gravado.
// Contas, vendas e valores são INVENTADOS (a leitura vem de um servidor de mentira). Rode com SEM_BANCO=1: servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core.
// FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const HOJE = '2026-12-24';

let seq = 0;
const titulo = (o) => ({ id: 'tp' + (++seq), numero: 'TP-9000' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'k' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1,
  credor_nome: 'FORNECEDOR INVENTADO', entre_empresas: false, nota_numero: 500 + seq, emissao_dia: '2026-12-01', vencimento: '2027-01-05', valor: 100, situacao: 'aberto', antes_do_inicio: false,
  atualizado_em: '2026-12-24T10:00:00+00:00', pedidos: [], ...o });
const receber = (o) => ({ id: 'tr' + (++seq), numero: 'TR-9000' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'r' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null,
  cliente_nome: 'PREFEITURA INVENTADA', cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1600 + seq, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02', descricao: null,
  vencimento: '2027-01-10', vencimento_a_confirmar: false, valor: 1000, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null,
  antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0,
  atualizado_em: '2026-12-24T10:00:00+00:00', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null, bordero_situacao: null, ...o });
const TITULOS = [
  titulo({ vencimento: '2026-12-29', valor: 1000, credor_nome: 'ALUMINIO INVENTADO' }),
  titulo({ vencimento: '2026-12-10', valor: 300, credor_nome: 'VENCIDA INVENTADA' }),
  titulo({ vencimento: '2027-01-05', valor: 200, empresa: 'DETECH' }),
];
const CONTAS = [
  receber({ vencimento: '2027-01-10', valor: 5000 }),
  receber({ vencimento: '2027-01-08', valor: 70, entre_empresas: true, cliente_nome: 'DETECH (outra empresa do grupo)' }),
  receber({ vencimento: '2026-12-15', valor: 150, cliente_nome: 'CLIENTE VENCIDO INVENTADO' }),
];
const PREVISAO = (o) => ({ pedido_id: 'p1', numero_pedido: 'PC-90001', numero_oc: null, status_compra: 'Comprado', empresa: 'ACN', descricao: null, cotacao_id: 'q1', fornecedor: 'COMPRA INVENTADA',
  fornecedor_cadastro_id: null, cnpj: null, valor: 400, condicao: 'à vista', situacao_entrega: null, data_recebimento: null, data_prevista: '2027-01-04', centro_custo: null, dispensa: null, ...o });
const PREVISOES = [PREVISAO({}), PREVISAO({ pedido_id: 'p2', numero_pedido: 'PC-90002', empresa: null, valor: 100, data_prevista: '2027-01-06', cotacao_id: 'q2' })];
const FIXA = { id: 'cf1', numero: 'CF-901', descricao: 'Aluguel inventado', empresa: 'ACN', credor_nome: 'IMOBILIARIA INVENTADA', valor: 1000, valor_muda: false, dia_vencimento: 10, inicio: '2026-12-01',
  fim: null, ativo: true, rateio: [], historico: [], titulos: 0, assinatura: false, cartao_id: null, ultimo: null, ultimo_cartao: null, criado_em: '', atualizado_em: '' };
const OP = (o) => ({ id: 'op1', opl: 'A9001.2612', status_geral: 'Em Produção', fluxo_entrega: null, tipo_projeto: null, data_prevista_entrega: '2027-01-15', data_emissao_nf: null, empresa: 'ACN',
  cliente_nome: 'CLIENTE DA VENDA', cliente_doc: '', entre_empresas: false, valor_total: 2000, valor_mao_de_obra: null, frete_cobrado: null, notas: [], ...o });
const FLUXO = () => ({
  hoje: HOJE, inicio: '2026-12-01', config: { prazo_padrao_dias: 30, atualizado_por: null },
  contas: [{ id: 'C1', empresa: 'ACN', apelido: 'BB ACN', ativo: true }, { id: 'C2', empresa: 'DETECH', apelido: 'Sicredi DETECH', ativo: true }],
  saldos: [{ conta_id: 'C1', dia: '2026-12-23', saldo: 10000, observacao: null, por: 'Pessoa do Financeiro' }], extratos: [],
  movimentos: [{ conta_id: 'C1', dia: '2026-12-24', valor: -500 }],
  notas_licitacao: [], empenhos: [{ id: 'e1', empresa: 'ACN', numero_ne: 'NE-1', orgao: 'ORGAO INVENTADO', instrumento_id: 'i1', instrumento: 'ATA 1', data_limite: '2027-01-08', falta: 600, sem_preco: 0, licitacao_com_op: false }],
  ops: [OP({}), OP({ id: 'op2', opl: 'A9002.2612', data_prevista_entrega: '2026-12-01', valor_total: 700, cliente_nome: 'ENTREGA ATRASADA' }),
    OP({ id: 'op3', opl: 'A9003.2612', status_geral: 'Faturado', data_emissao_nf: '2026-12-10', valor_total: 900, cliente_nome: 'NOTA SEM XML', notas: [{ num: 7, servico: false, coberta: false }] })],
});

let modo = 'ok';   // 'ok' | 'sem-pagar' | 'negativo'
const simular = (url, r) => {
  const certo = body => ({ status: 200, body });
  if (/rpc\/financeiro_fluxo_ler/.test(url)) return certo(FLUXO());
  if (/rpc\/financeiro_titulos_ler/.test(url)) {
    if (modo === 'sem-pagar') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    const lista = modo === 'negativo' ? [...TITULOS, titulo({ vencimento: '2026-12-30', valor: 50000, credor_nome: 'CONTA ENORME' })] : TITULOS;
    return certo({ titulos: lista, hoje: HOJE, inicio: '2026-12-01', eu: null });
  }
  if (/rpc\/financeiro_receber_ler/.test(url)) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: CONTAS, prazos: [], medias: [], sem_xml: { total: 0, linhas: [] } });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: PREVISOES });
  if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo({ hoje: HOJE, contas: [FIXA] });
  if (/\/rest\/v1\/(cartoes|compras_pagamentos|compras_pagamentos_parcelas|compras_pagamentos_valores|financeiro_titulos)(\?|$)/.test(url)) return certo([]);
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/financeiro_fluxo_gravar/.test(url)) return { status: 200, body: { ok: true } };
  return null;
};

const texto = page => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = page => page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' || ').replace(/\s+/g, ' '));
const kpi = (page, nome) => page.evaluate(n => (document.querySelector(`[data-kpi="${n}"]`)?.innerText || '').replace(/\s+/g, ' '), nome);
const linha = (page, de) => page.evaluate(d => (document.querySelector(`tr[data-periodo="${d}"]`)?.innerText || '').replace(/\s+/g, ' '), de);
const botao = (page, rotulo) => page.evaluate(r => { const b = [...document.querySelectorAll('.acn-main button, .acn-fcad-box button, .acn-fcad-box-p button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const fecharJanelas = async page => { for (let i = 0; i < 3; i++) { const f = await page.evaluate(() => { const c = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].pop(); const b = c && c.querySelector('button[aria-label="Fechar"]'); if (b) { b.click(); return true; } return false; }); if (!f) break; await espera(300); } };
const semRolagemLateral = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png'), fullPage: true }); };
const abrirAba = async (page, consulta = '') => {
  await page.goto(BASE + '#/financeiro/fluxo-de-caixa' + consulta, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-fluxo-de-caixa] table.acn-fx-tabela'), { timeout: 30000 });
  await espera(700);
};

(async () => {
  const ctx = await abrir({ simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // S1: a aba, os números e a tabela por semana
    await abrirAba(page);
    let t = await texto(page);
    confere('S1: abre pelo endereço, com a aba no Financeiro', await page.evaluate(() => location.hash) === '#/financeiro/fluxo-de-caixa' && await page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].some(x => x.innerText.includes('Fluxo de caixa'))));
    confere('S1: saldo de hoje 9.500,00 (10.000 informado menos 500 pago depois)', /9\.500,00/.test(await kpi(page, 'saldo')), await kpi(page, 'saldo'));
    confere('S1: entradas em 30 dias 5.900,00 (sem o entre as empresas)', /5\.900,00/.test(await kpi(page, 'entradas')), await kpi(page, 'entradas'));
    confere('S1: saídas em 30 dias 3.000,00 (com a vencida a pagar)', /3\.000,00/.test(await kpi(page, 'saidas')), await kpi(page, 'saidas'));
    confere('S1: 2 fora do saldo (a receber vencida e a venda atrasada)', /2/.test(await kpi(page, 'fora')), await kpi(page, 'fora'));
    confere('S1: avisa que falta o saldo da DETECH', /Sem saldo de partida: Sicredi DETECH/.test(t), t.slice(0, 400));
    let l = await linha(page, '2027-01-04');
    confere('S1: a semana de 04/01: entra 5.000 lançado e 900 previsto; sai 200 lançado e 1.500 previsto', /5\.000,00/.test(l) && /900,00/.test(l) && /200,00/.test(l) && /1\.500,00/.test(l), l);
    confere('S1: os dois saldos ao fim da semana (13.000,00 só o lançado, 12.400,00 com o previsto)', /13\.000,00/.test(l) && /12\.400,00/.test(l), l);
    confere('S1: a vencida a pagar sai na semana de hoje', /300,00/.test(await linha(page, HOJE)), await linha(page, HOJE));
    confere('S1: avisa em vermelho quanto a pagar vencido sai hoje', /300,00 em 1 conta\(s\) a pagar já vencida\(s\) estão saindo hoje/.test(t), t.slice(0, 700));
    await botao(page, 'Ver quais'); await espera(500);
    const jv = await janela(page);
    confere('S1: "Ver quais" mostra a conta e o dia em que venceu', /VENCIDA INVENTADA/.test(jv) && /venceu 10\/12\/2026/.test(jv) && !/ALUMINIO INVENTADO/.test(jv), jv.slice(0, 400));
    await fecharJanelas(page);
    confere('S1: o que é entre ACN e DETECH é dito', /entre ACN e DETECH \(1\) fica fora/.test(t));
    confere('S1: os grupos fora do saldo', /Vencido e não baixado · 1/.test(t) && /Entrega ou prazo já passou · 1/.test(t), t.slice(-600));
    confere('S1: só olhar não grava nada', gravacoes.filter(g => !/audit_log|ver_como_encerrar/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.url)));
    confere('S1: sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'r4-semana');

    // S2: ver os lançamentos de um período e abrir o título
    await page.evaluate(() => document.querySelector('tr[data-periodo="2026-12-28"] button').click()); await espera(500);
    let j = await janela(page);
    confere('S2: a janela mostra o lançamento com a origem e a empresa', /ALUMINIO INVENTADO/.test(j) && /Conta a pagar/.test(j) && /ACN/.test(j), j.slice(0, 400));
    await page.evaluate(() => document.querySelector('.acn-fcad-box button[aria-label^="Abrir ALUMINIO"]').click()); await espera(900);
    confere('S2: "Abrir" leva às contas a pagar com o título', /contas-a-pagar\?titulo=TP-90001/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
    await fecharJanelas(page);

    // S3: por empresa
    await abrirAba(page, '?empresa=ACN');
    t = await texto(page);
    confere('S3: na ACN o entre as empresas conta (5.970,00 de entrada) e o sem empresa vira pendência', /5\.970,00/.test(await kpi(page, 'entradas')) && /Sem empresa · 1/.test(t), await kpi(page, 'entradas'));
    confere('S3: na ACN saem 2.700,00', /2\.700,00/.test(await kpi(page, 'saidas')), await kpi(page, 'saidas'));
    await abrirAba(page, '?empresa=DETECH');
    t = await texto(page);
    confere('S3: DETECH sem saldo informado: sem número, nunca zero', /—/.test(await kpi(page, 'saldo')) && /a tela mostra só as entradas e saídas/.test(t), await kpi(page, 'saldo'));

    // S4: por mês e por dia
    await abrirAba(page, '?ver=mes');
    l = await linha(page, '2027-02-01');
    confere('S4: fevereiro traz a venda (2.000) e o empenho (600) previstos e o aluguel', /2\.600,00/.test(l) && /1\.000,00/.test(l), l);
    await abrirAba(page, '?ver=dia');
    confere('S4: por dia, 31 linhas', await page.evaluate(() => document.querySelectorAll('table.acn-fx-tabela tbody tr').length) === 31);

    // S5: informar o saldo e o prazo
    await abrirAba(page);
    let desde = gravacoes.length;
    await botao(page, 'Saldo das contas e prazo'); await espera(600);
    await page.type('.acn-fcad-box [data-conta-do-banco="Sicredi DETECH"] input:not([type="checkbox"])', '1500');
    await page.click('.acn-fcad-box [data-conta-do-banco="Sicredi DETECH"] input[type="checkbox"]');
    await page.evaluate(() => document.querySelector('.acn-fcad-box [data-conta-do-banco="Sicredi DETECH"] button').click()); await espera(1500);
    let p = gravacoes.slice(desde).filter(g => /financeiro_fluxo_gravar/.test(g.url)).map(g => JSON.parse(g.corpo).p);
    confere('S5: o saldo vai com a conta, o dia de hoje e o sinal negativo', p.length === 1 && p[0].acao === 'saldo' && p[0].conta_id === 'C2' && p[0].dia === HOJE && Number(p[0].saldo) === -1500, JSON.stringify(p));
    desde = gravacoes.length;
    await page.click('#fx-prazo'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.type('#fx-prazo', '45');
    await botao(page, 'Salvar prazo'); await espera(1500);
    p = gravacoes.slice(desde).filter(g => /financeiro_fluxo_gravar/.test(g.url)).map(g => JSON.parse(g.corpo).p);
    confere('S5: o prazo padrão vai como 45 dias', p.length === 1 && p[0].acao === 'prazo' && p[0].dias === '45', JSON.stringify(p));
    await foto(page, 'r4-saldos');
    await fecharJanelas(page);

    // S6: o saldo que fica negativo
    modo = 'negativo'; await abrirAba(page);
    t = await texto(page);
    confere('S6: avisa em vermelho o dia em que fica negativo', /o saldo fica negativo em 30\/12\/2026/.test(t), t.slice(0, 500));

    // S7: leitura que falha
    modo = 'sem-pagar'; await abrirAba(page);
    t = await texto(page);
    confere('S7: diz que está incompleto e não mostra saldo', /INCOMPLETOS/.test(t) && /contas a pagar/.test(t) && /—/.test(await kpi(page, 'saldo')), await kpi(page, 'saldo'));
    modo = 'ok';

    // S8: celular e tablet
    for (const [w, h, nome] of [[390, 844, 'celular'], [820, 1180, 'tablet']]) {
      await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 640 });
      await abrirAba(page);
      confere(`S8: sem rolagem lateral no ${nome}`, await semRolagemLateral(page));
      await foto(page, 'r4-' + nome);
      await page.evaluate(() => document.querySelector('table.acn-fx-tabela').scrollIntoView({ block: 'start' })); await espera(400);
      await foto(page, 'r4-' + nome + '-tabela');
    }
    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
    const erros = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 500/.test(e));
    confere('sem erro no console', !erros.length, erros.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('FALHOU o teste parou: ' + (e && e.stack || e));
  } finally {
    await ctx.browser.close();
    console.log(`\n${ok} certas, ${falhas} falhas.`);
    process.exit(falhas ? 1 : 0);
  }
})();
