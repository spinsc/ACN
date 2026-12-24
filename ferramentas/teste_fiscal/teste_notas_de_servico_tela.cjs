// Teste de NAVEGADOR da visão "Notas de serviço" das Contas a pagar (P5, 24/12/2026). TODA gravação é respondida pelo próprio teste ou abortada: só se confere o que SERIA gravado.
// Notas, prestadores e títulos INVENTADOS. Rodar da raiz, com o servidor de desenvolvimento desta pasta de pé:  SEM_BANCO=1 NODE_PATH=<puppeteer-core> node ferramentas/teste_fiscal/teste_notas_de_servico_tela.cjs
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

const tit = (o) => ({
  id: o.id, numero: o.numero, empresa: 'ACN', origem: 'avulso', chave: o.id, parcela_n: 1, parcela_numero: null, parcelas_total: null, fornecedor_id: null, credor_nome: 'PRESTADOR INVENTADO', credor_doc: '33333333000133',
  entre_empresas: false, nota_numero: null, nota_serie: null, emissao_dia: null, vencimento: '2026-12-20', vencimento_original: '2026-12-20', vencimento_a_confirmar: false, valor: 500, situacao: 'aberto',
  antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null, cancelado_origem: null, criado_em: '2026-12-10T10:00:00Z', atualizado_em: '2026-12-10T10:00:00.1+00:00', tipo_nota: null, pedidos: [],
  historico: null, nota: null, descricao: 'Conta inventada', ...o,
});
const SERVICO = { chave: 'S1', numero: 93, emissao_dia: '2026-12-10', municipio: 'CIDADE INVENTADA', cancelada: false, so_pdf: false, valor_servico: 1000, desconto: 0, total_retencoes: 100, ret_iss: 100, ret_irrf: 0, ret_inss: 0, ret_sociais: 0, valor_liquido: 900, descricao: 'Pintura inventada' };
const TITULOS = [
  tit({ id: 'id-nfse', numero: 'TP-90100', origem: 'nfse', chave: 'S1', nota_numero: 93, emissao_dia: '2026-12-10', valor: 900, vencimento: '2026-12-10', vencimento_original: '2026-12-10', vencimento_a_confirmar: true, descricao: null, parcela_n: 0, servico: SERVICO }),
  tit({ id: 'id-avulsa', numero: 'TP-90101', valor: 900, descricao: 'Pintura lançada à mão', categoria: 'Serviços', competencia: '2026-12-01', rateio: [] }),
];
const nota = (o) => ({ chave: 'N' + o.numero, situacao: 'segurada', motivo_segurada: 'Já há conta deste prestador no sistema (TP-90101).', motivo: null, decidido_por: null, decidido_em: null, numero: o.numero, emissao_dia: '2026-12-10', empresa: 'ACN',
  prestador_nome: 'PRESTADOR INVENTADO', prestador_doc: '33333333000133', cancelada: false, valor_servico: 900, total_retencoes: 0, valor_liquido: 900, descricao: null, conta: null,
  contas: [{ id: 'id-avulsa', numero: 'TP-90101', origem: 'avulso', valor: 900, vencimento: '2026-12-20', situacao: 'aberto', pago_em: null, descricao: 'Pintura lançada à mão', nota_numero: null },
    { id: 'id-outra', numero: 'TP-90102', origem: 'conta_fixa', valor: 850, vencimento: '2026-12-25', situacao: 'aberto', pago_em: null, descricao: null, nota_numero: null }], pedidos: [], ...o });
const FILA = [
  nota({ numero: 201, pedidos: [{ numero: 'PT-00001', status: 'em_analise', valor: 900 }] }),
  nota({ numero: 202, cancelada: true, valor_liquido: 120 }),
  nota({ numero: 203, situacao: 'ligada', conta: { id: 'id-avulsa', numero: 'TP-90101', valor: 900, situacao: 'aberto' }, decidido_por: 'PESSOA INVENTADA', contas: [] }),
  nota({ numero: 204, situacao: 'dispensada', motivo: 'paga no cartão', decidido_por: 'PESSOA INVENTADA', contas: [] }),
];

let modoFila = 'ok', modoGravar = 'ok';
const certo = (body) => ({ status: 200, body });
const simular = (url, r) => {
  if (/rpc\/financeiro_titulos_ler/.test(url)) {
    const c = JSON.parse(r.postData() || '{}');
    const lista = c.p_ids && c.p_ids.length ? TITULOS.filter(t => c.p_ids.includes(t.id)).map(t => ({ ...t, historico: [] })) : TITULOS;
    return certo({ hoje: '2026-12-24', inicio: '2026-12-01', eu: { admin: true, gerente: false, limite: 5000, perfis: [], eu_id: 'U' }, titulos: lista });
  }
  if (/rpc\/financeiro_notas_servico_ler/.test(url)) {
    if (modoFila === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    if (modoFila === 'ausente') return { status: 404, body: { message: 'Could not find the function', code: 'PGRST202' } };
    return certo({ hoje: '2026-12-24', notas: FILA });
  }
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: '2026-12-24', inicio: '2026-12-01', previsoes: [] });
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/financeiro_titulos_refazer/.test(url)) return { status: 200, body: { notas: 208, servicos: 2, criados: 0, cancelados: 0, reabertos: 0 } };
  if (/rpc\/financeiro_nota_servico_gravar/.test(url)) {
    if (modoGravar === 'mudou') return { status: 400, body: { message: 'Outra pessoa (ou o sistema) já mexeu nesta nota. Leia de novo e confira.', code: 'NS004' } };
    return { status: 200, body: { ok: true, situacao: 'x', numero: 'TP-90101' } };
  }
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' '));
const linha = (page, n) => page.evaluate((x) => (document.querySelector(`tr[data-nota-de-servico="${x}"]`)?.innerText || '').replace(/\s+/g, ' '), n);
const botaoNaLinha = (page, n, rotulo) => page.evaluate((x, r) => { const b = [...(document.querySelector(`tr[data-nota-de-servico="${x}"]`)?.querySelectorAll('button') || [])].find(y => (y.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, n, rotulo);
const escolher = (page, n, valor) => page.evaluate((x, v) => { const s = document.querySelector(`tr[data-nota-de-servico="${x}"] select`); if (!s) return null; if (v === undefined) return s.value; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, v); s.dispatchEvent(new Event('change', { bubbles: true })); return v; }, n, valor);
const temPergunta = (page) => page.evaluate(() => !!document.querySelector('.acn-dialogo'));
const responder = async (page, valor) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300); if (valor != null) { await page.focus('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', valor); } await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario')); b && b.click(); }); await espera(800); };
const enviados = (gravacoes, desde) => gravacoes.slice(desde).filter(g => /rpc\/financeiro_nota_servico_gravar/.test(g.url)).map(g => JSON.parse(g.corpo).p);
const abrirAba = async (page, consulta = '') => {
  await page.goto(BASE + '#/financeiro/contas-a-pagar' + consulta, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-contas-a-pagar]') && !/Lendo (as contas a pagar|as notas de serviço)/.test(document.body.innerText), { timeout: 30000 });
  await espera(900);
};

(async () => {
  const ctx = await abrir({ simular, escritaSimulada: (url) => gravar(url) });
  const { page, gravacoes, falhasDePagina } = ctx;
  try {
    await abrirAba(page);
    let t = await texto(page);
    confere('S1: a visão nova aparece com quantas esperam', /Notas de serviço ?2/.test(t), t.slice(0, 160));
    confere('S1: os títulos avisam que há notas esperando', /2 nota\(s\) de serviço esperando você/.test(t));
    confere('S1: o título de nota de serviço tem nome e selo', /NFS-e 93 Serviço/.test(t), t.match(/TP-90100.{0,120}/)?.[0]);

    await abrirAba(page, '?visao=servicos');
    t = await texto(page);
    const kpi = await page.evaluate(() => document.querySelector('[data-kpi-nfse="esperando"]')?.innerText.replace(/\s+/g, ' '));
    confere('S2: conta as que esperam e soma sem a cancelada', /2 .*900,00/.test(kpi || ''), kpi);
    confere('S2: só as que esperam na lista', await page.evaluate(() => document.querySelectorAll('tr[data-nota-de-servico]').length) === 2);
    confere('S2: a linha diz por que espera e o pedido pendente', /Já há conta deste prestador/.test(await linha(page, 201)) && /Pedido de pagamento PT-00001 \(em análise/.test(await linha(page, 201)));
    const cancelada = await linha(page, 202);
    confere('S2: a cancelada só se dispensa', /Nota cancelada/.test(cancelada) && /Não vira conta/.test(cancelada) && !/criar título/.test(cancelada) && await escolher(page, 202) === null, cancelada);
    confere('S2: a conta de mesmo valor já vem escolhida', await escolher(page, 201) === 'id-avulsa');

    let n = gravacoes.length;
    await botaoNaLinha(page, 201, 'Ligar'); await espera(900);
    let p = enviados(gravacoes, n)[0];
    confere('S3: ligar manda a conta e a situação que a tela viu', p && p.acao === 'ligar' && p.titulo_id === 'id-avulsa' && p.chave === 'N201' && p.situacao === 'segurada', JSON.stringify(p));
    confere('S3: e avisa o que foi feito', /ligada à conta TP-90101/.test(await texto(page)));

    await abrirAba(page, '?visao=servicos');
    await escolher(page, 201, 'id-outra'); await espera(300);
    confere('S4: avisa o valor diferente', /diferente do líquido/.test(await linha(page, 201)));
    n = gravacoes.length;
    await botaoNaLinha(page, 201, 'Ligar'); await espera(500);
    confere('S4: valor diferente pergunta antes de ligar', await temPergunta(page) && enviados(gravacoes, n).length === 0);
    await responder(page);
    confere('S4: confirmado, liga na escolhida', enviados(gravacoes, n)[0]?.titulo_id === 'id-outra');

    await abrirAba(page, '?visao=servicos');
    n = gravacoes.length;
    await botaoNaLinha(page, 201, 'É outra: criar título'); await responder(page);
    confere('S5: "é outra" pede confirmação e manda criar', enviados(gravacoes, n)[0]?.acao === 'criar', JSON.stringify(enviados(gravacoes, n)));

    await abrirAba(page, '?visao=servicos');
    n = gravacoes.length;
    await botaoNaLinha(page, 201, 'Não vira conta'); await responder(page, 'x');
    confere('S6: motivo curto não grava nada', enviados(gravacoes, n).length === 0 && /Diga o motivo/.test(await texto(page)));
    await botaoNaLinha(page, 201, 'Não vira conta'); await responder(page, 'paga no cartão');
    confere('S6: com motivo, dispensa', enviados(gravacoes, n)[0]?.motivo === 'paga no cartão' && enviados(gravacoes, n)[0]?.acao === 'dispensar');

    modoGravar = 'mudou';
    await abrirAba(page, '?visao=servicos');
    await botaoNaLinha(page, 201, 'Ligar'); await espera(900);
    t = await texto(page);
    confere('S7: recusa do banco fica na tela com "Ler de novo"', /já mexeu nesta nota/.test(t) && /Ler de novo/.test(t));
    modoGravar = 'ok';

    await abrirAba(page, '?visao=servicos&fila=ligadas');
    confere('S8: a ligada mostra a conta', /Ligada à conta TP-90101/.test(await linha(page, 203)));
    n = gravacoes.length;
    await botaoNaLinha(page, 203, 'Desfazer'); await responder(page);
    confere('S8: desfazer manda voltar, com a situação vista', enviados(gravacoes, n)[0]?.acao === 'voltar' && enviados(gravacoes, n)[0]?.situacao === 'ligada');
    await abrirAba(page, '?visao=servicos&fila=ligadas');
    await botaoNaLinha(page, 203, 'TP-90101'); await espera(1200);
    const janela = await page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' ').replace(/\s+/g, ' '));
    confere('S8: o número abre a conta por cima da fila', /Título TP-90101/.test(janela), janela.slice(0, 80));
    confere('S8: a conta avisa a outra do mesmo prestador', /Há outra conta deste prestador \(TP-90100\)/.test(janela), janela.slice(0, 300));

    await abrirAba(page, '?titulo=TP-90100'); await espera(1000);
    const j2 = await page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' ').replace(/\s+/g, ' '));
    confere('S9: a janela do título mostra a nota e o imposto retido', /A nota de serviço \(NFS-e 93\)/i.test(j2) && /ISS R\$ ?100,00/.test(j2) && /Líquido ao prestador/i.test(j2), j2.slice(0, 300));
    confere('S9: e avisa a outra conta do mesmo prestador', /Há outra conta deste prestador \(TP-90101\)/.test(j2));

    modoFila = 'erro';
    await abrirAba(page, '?visao=servicos');
    t = await texto(page);
    confere('S10: leitura que falha é vermelha e não vira fila vazia', /Não foi possível ler as notas de serviço/.test(t) && !/Nenhuma nota esperando/.test(t) && await page.evaluate(() => document.querySelector('[data-kpi-nfse="esperando"] .val')?.innerText) === '—', t.slice(0, 200));

    modoFila = 'ausente';
    await abrirAba(page, '?visao=servicos');
    t = await texto(page);
    confere('S11: banco sem a novidade: a visão nem aparece e a aba segue normal', !/Notas de serviço ?\d|data-notas/.test(t) && await page.evaluate(() => !document.querySelector('[data-notas-de-servico]') && !!document.querySelector('.acn-cap-tabela')) && !/Não foi possível/.test(t), t.slice(0, 200));
    modoFila = 'ok';

    await abrirAba(page);
    await page.evaluate(() => [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim().startsWith('Conferir com as notas'))?.click()); await responder(page);
    confere('S13: conferir com as notas cita as notas de serviço', /208 nota\(s\), 2 nota\(s\) de serviço, /.test(await texto(page)), (await texto(page)).slice(0, 300));

    for (const largura of [1366, 1024, 820]) {
      await page.setViewport({ width: largura, height: 900 });
      await abrirAba(page, '?visao=servicos');
      const m = await page.evaluate(() => {
        const cobertas = [...document.querySelectorAll('tr[data-nota-de-servico]')].filter(tr => tr.children[1].getBoundingClientRect().right > tr.children[3].getBoundingClientRect().left + 1).length;
        const r = document.querySelector('[data-notas-de-servico] .acn-rolagem');
        return { cobertas, sobra: r.scrollWidth - r.clientWidth };
      });
      confere(`S14: a ${largura}px o motivo não fica debaixo das ações`, m.cobertas === 0, JSON.stringify(m));
      if (process.env.FOTOS) await page.screenshot({ path: process.env.FOTOS + '/nfse-' + largura + '.png' });
    }

    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true });
    await abrirAba(page, '?visao=servicos'); await espera(800);
    confere('S12: no celular não sobra rolagem para o lado', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    confere('Sem erro de tela durante o teste', falhasDePagina.length === 0, falhasDePagina.join(' | ').slice(0, 300));
  } catch (e) {
    falhas++; console.log('FALHOU com erro: ' + e.stack);
  } finally {
    console.log(`\n${ok} conferências certas, ${falhas} falharam.`);
    await ctx.browser.close();
    process.exit(falhas ? 1 : 0);
  }
})();
