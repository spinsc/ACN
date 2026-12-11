// Teste de NAVEGADOR de duas peças da P4 das contas a pagar (11/12/2026): (1) a lista "Faturamento de Compras — NF do Fornecedor" do Financeiro virou só consulta (decisão do Matheus:
// "vira consulta"; o botão "Pago" saiu) e (2) a janela da viagem mostra, na parte do Financeiro, o título que nasceu da verba liberada (decisão: "liberar gera o título").
// Os pagamentos de compra, a viagem e o título são INVENTADOS (leitura simulada); o resto da tela lê o banco real com a conta ZZTESTE e TODA gravação é bloqueada.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core).
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

const fat = (id, o) => ({ id, pedido_id: 'p-' + id, numero_oc: 'OC-2026-9' + id.slice(-3), numero_pedido: 'PC-9' + id.slice(-4), fornecedor: 'FORNECEDOR INVENTADO', centro_custo: 'CC INVENTADO',
  valor: 100, status_faturamento: 'aguardando_recebimento', recebimento_confirmado: false, nf_fornecedor_numero: null, nf_fornecedor_url: null, data_pagamento: null, pago_por_titulos_em: null,
  criado_em: '2026-12-10T10:00:00Z', ...o });
const FATURAMENTOS = [
  fat('zz-fat-0001', { status_faturamento: 'liberado', recebimento_confirmado: true }),
  fat('zz-fat-0002', { status_faturamento: 'pago', recebimento_confirmado: true, pago_por_titulos_em: '2026-12-11T15:00:00Z', data_pagamento: '2026-12-11' }),
  fat('zz-fat-0003', { status_faturamento: 'pago', recebimento_confirmado: true, nf_fornecedor_numero: '4455', data_pagamento: '2026-11-20' }),
  fat('zz-fat-0004', {}),
];
const ID_VIAGEM = '00000000-0000-4000-8000-00000000a001';
const viagem = (o = {}) => ({ id: ID_VIAGEM, titulo: 'Viagem inventada P4', status: 'provisionamento', data_saida: '2026-12-23', pessoas: 2, vinculo: null, origem: null, paradas: [], ida_e_volta: true,
  otimizar_ordem: false, rota: null, custos: {}, km_total: null, horas_viagem: null, total_custo: null, total_orcamento: null, criado_em: '2026-12-10T10:00:00Z', criado_por_nome: 'ZZTESTE',
  atualizado_em: '2026-12-11T10:00:00Z', atualizado_por_nome: 'ZZTESTE', status_desde: '2026-12-11T10:00:00Z', historico: [], op_ids: [], chave_origem: null, sugestao_destino: null, equipe: [],
  frota_id: null, veiculo_nome: null, veiculo_placa: null, km_saida: null, servico_descricao: null, contrato_obs: null, contrato_anexos: [], verba_total: 800, pedagio_modo: null, hotel: null,
  vinculos: [], km_volta: null, custo_real: null, comprovantes: [], aviso_saida_em: null, verba_liberada_em: '2026-12-12T10:00:00Z', verba_liberada_por: 'ZZTESTE', verba_liberada_valor: 800,
  atendimento_setor: null, verba_empresa: 'ACN', ...o });
let viagemAgora = viagem();
let respostaDoTitulo = { status: 200, body: [{ numero: 'TP-90777', situacao: 'aberto', vencimento: '2026-12-23', programado_para: null, aprovado: false, pago_em: null, cancelado_motivo: null, valor: 800 }] };
const pedidosDoTitulo = [];

const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_faturamento\?/.test(url)) return { body: FATURAMENTOS };
  if (/\/rest\/v1\/pcp_pedidos_faturamento_valores\?/.test(url)) return { body: FATURAMENTOS.map(f => ({ faturamento_id: f.id, id: f.id, valor: f.valor })) };
  if (/\/rest\/v1\/viagens\?/.test(url) && url.includes(ID_VIAGEM)) return { body: /maybeSingle|vnd\.pgrst\.object/.test(JSON.stringify(r.headers())) ? viagemAgora : [viagemAgora] };
  if (/rpc\/viagem_titulos_da_verba/.test(url)) { pedidosDoTitulo.push(JSON.parse(r.postData() || '{}')); return respostaDoTitulo; }
  return null;
};
const texto = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));

(async () => {
  const { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ simular });
  // ver_como_encerrar: o sistema confere ao abrir que ninguém está 'vendo como'; storage/v1/object/sign: o endereço assinado das imagens da tela Início (por baixo da janela da viagem), que só LÊ
  const doSistema = (g) => /ver_como_encerrar|audit_log|marcar_visto|visualiza|storage\/v1\/object\/sign\//.test(g.url);
  try {
    // ═══ C1: a lista de compras virou consulta ═══
    await page.goto(BASE + '#/financeiro', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-faturamento-compras="consulta"]', { timeout: 30000 }); await espera(800);
    const sec = await page.evaluate(() => {
      const s = document.querySelector('[data-faturamento-compras="consulta"]');
      const linha = (n) => [...s.querySelectorAll('tbody tr')].find(tr => tr.innerText.includes(n))?.innerText.replace(/\s+/g, ' ') || '';
      return { faixa: s.querySelector('.acn-faixa')?.innerText.replace(/\s+/g, ' ') || '', botoes: [...s.querySelectorAll('button')].map(b => b.innerText.trim()), arquivos: s.querySelectorAll('input[type="file"], input.acn-input').length,
        liberado: linha('OC-2026-9001'), porTitulos: linha('OC-2026-9002'), antigo: linha('OC-2026-9003'), aguardando: linha('OC-2026-9004') };
    });
    confere('C1: a faixa diz que a lista é só consulta e que a compra se paga pelos títulos', /só para consulta/.test(sec.faixa) && /títulos das notas de entrada/.test(sec.faixa), sec.faixa);
    confere('C1: não há mais botão "Pago" nem campo de NF ou arquivo', !sec.botoes.includes('Pago') && sec.arquivos === 0, JSON.stringify(sec));
    confere('C1: a linha liberada manda pagar pelos títulos nas Contas a pagar', /Pague pelos títulos das notas nas Contas a pagar/.test(sec.liberado), sec.liberado);
    confere('C1: a linha paga pelos títulos diz isso, com o dia', /Pago pelos títulos em 11\/12\/2026/.test(sec.porTitulos), sec.porTitulos);
    confere('C1: a linha paga à mão antes continua como estava', /NF 4455 · pago em 20\/11\/2026/.test(sec.antigo), sec.antigo);
    confere('C1: a linha aguardando recebimento não oferece nada', /Aguardando recebimento/.test(sec.aguardando) && /—/.test(sec.aguardando), sec.aguardando);
    await page.evaluate(() => [...document.querySelectorAll('[data-faturamento-compras="consulta"] button')].find(b => b.innerText.trim() === 'Abrir as Contas a pagar').click());
    await espera(1500);
    confere('C1: "Abrir as Contas a pagar" troca para a aba', (await page.evaluate(() => location.hash)) === '#/financeiro/contas-a-pagar', await page.evaluate(() => location.hash));

    // ═══ C2: o título da verba na janela da viagem ═══
    const abrirViagem = async () => {
      await page.goto(BASE + '#/viagem/' + ID_VIAGEM, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForFunction(() => !!document.querySelector('[data-titulo-da-verba]'), { timeout: 30000 }).catch(() => {});
      await espera(800);
      return page.evaluate(() => { const e = document.querySelector('[data-titulo-da-verba]'); return e ? { tipo: e.getAttribute('data-titulo-da-verba'), texto: e.innerText.replace(/\s+/g, ' '), botoes: [...e.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; });
    };
    let t = await abrirViagem();
    confere('C2: a janela da viagem lê o título da verba pela função do banco, pela viagem certa', pedidosDoTitulo.some(p => p.p_viagem === ID_VIAGEM), JSON.stringify(pedidosDoTitulo));
    confere('C2: mostra o número, o valor e onde o título está', !!t && t.tipo === '1' && /Título TP-90777/.test(t.texto) && /R\$\s*800,00/.test(t.texto) && /A pagar, vence 23\/12\/2026/.test(t.texto), JSON.stringify(t));
    confere('C2: diz que programar, aprovar e pagar é nas Contas a pagar e leva até lá', !!t && /é nas Contas a pagar/.test(t.texto) && t.botoes.includes('Abrir nas Contas a pagar'), JSON.stringify(t));
    await page.evaluate(() => [...document.querySelectorAll('[data-titulo-da-verba] button')].find(b => b.innerText.trim() === 'Abrir nas Contas a pagar').click());
    await espera(1500);
    confere('C2: "Abrir nas Contas a pagar" vai ao título pelo endereço', (await page.evaluate(() => location.hash)) === '#/financeiro/contas-a-pagar?titulo=TP-90777', await page.evaluate(() => location.hash));

    respostaDoTitulo = { status: 200, body: [{ numero: 'TP-90777', situacao: 'aberto', vencimento: '2026-12-23', programado_para: '2026-12-22', aprovado: true, pago_em: null, cancelado_motivo: null, valor: 800 }] };
    t = await abrirViagem();
    confere('C2: o título aprovado diz para quando', !!t && /Aprovado para pagar em 22\/12\/2026/.test(t.texto), JSON.stringify(t));
    respostaDoTitulo = { status: 200, body: [{ numero: 'TP-90777', situacao: 'cancelado', vencimento: '2026-12-23', programado_para: null, aprovado: false, pago_em: null, cancelado_motivo: 'a verba mudou depois de liberada', valor: 800 }] };
    t = await abrirViagem();
    confere('C2: o título cancelado pela verba mudada diz isso e que liberar de novo cria outro', !!t && t.tipo === 'cancelado' && /a verba mudou depois de liberada/.test(t.texto) && /Liberar de novo cria outro/.test(t.texto), JSON.stringify(t));
    respostaDoTitulo = { status: 200, body: [] };
    viagemAgora = viagem({ verba_liberada_em: '2026-12-05T10:00:00Z' });
    t = await abrirViagem();
    confere('C2: verba liberada antes da P4 diz que não tem título (de propósito)', !!t && t.tipo === 'antes', JSON.stringify(t));
    viagemAgora = viagem();
    t = await abrirViagem();
    confere('C2: verba liberada depois da P4 sem título avisa em vermelho', !!t && t.tipo === 'falta' && /não apareceu nas Contas a pagar/.test(t.texto), JSON.stringify(t));
    respostaDoTitulo = { status: 500, body: { message: 'boom', code: 'XX000' } };
    t = await abrirViagem();
    confere('C2: leitura recusada diz que não leu, nunca "sem título"', !!t && t.tipo === 'erro' && /Não foi possível ler o título/.test(t.texto), JSON.stringify(t));
    respostaDoTitulo = { status: 200, body: [] };
    viagemAgora = viagem({ verba_liberada_em: null, verba_liberada_valor: null });
    t = await abrirViagem();
    confere('C2: verba ainda não liberada não mostra o quadro do título', t === null, JSON.stringify(t));

    confere('C3: nada foi gravado', gravacoes.filter(g => !doSistema(g)).length === 0, JSON.stringify(gravacoes.filter(g => !doSistema(g)).map(g => g.metodo + ' ' + g.url.slice(0, 120))));
    const graves = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of [45]\d\d|Histórico de alterações NÃO gravado/.test(e));
    confere('C3: sem erro de console nem exceção de página', graves.length === 0 && falhasDePagina.length === 0, JSON.stringify([graves.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
  } finally {
    await browser.close();
  }
  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
