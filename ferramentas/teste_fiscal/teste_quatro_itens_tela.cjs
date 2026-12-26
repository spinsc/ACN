// Teste de NAVEGADOR dos quatro itens de 26/12/2026: saldos só para quem pode, conciliação que dá baixa, folha no fluxo e pedido por e-mail ao fornecedor.
// TODA gravação é respondida pelo próprio teste (só se confere o que SERIA gravado); os dados são INVENTADOS. Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core.
const { abrir, espera, esperarSistema, BASE, ID_ZZTESTE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const HOJE = '2026-12-24';
const certo = body => ({ status: 200, body });

const titulo = { id: 'tp1', numero: 'TP-90001', empresa: 'ACN', origem: 'nota_parcela', chave: 'k1', parcela_n: 1, parcela_numero: '001', parcelas_total: 1, credor_nome: 'ALUMINIO INVENTADO',
  entre_empresas: false, nota_numero: 501, emissao_dia: '2026-12-01', vencimento: '2026-12-20', valor: 990, situacao: 'aberto', antes_do_inicio: false, atualizado_em: '2026-12-24T10:00:00+00:00', pedidos: [] };
const FLUXO = verSaldos => ({
  hoje: HOJE, inicio: '2026-12-01', config: { prazo_padrao_dias: 30, atualizado_por: null }, ver_saldos: verSaldos,
  contas: [{ id: 'C1', empresa: 'ACN', apelido: 'BB ACN', ativo: true }], saldos: verSaldos ? [{ conta_id: 'C1', dia: '2026-12-23', saldo: 80000, observacao: null, por: 'x' }] : [],
  extratos: [], movimentos: [], notas_licitacao: [], empenhos: [], ops: [],
});
const FOLHA = { pode: true, dia_util: 5, encargos_pct: null, atualizado_por: null, sem_salario: 1, pessoas: 25, pagamentos: [{ dia: '2027-01-07', empresa: 'ACN', total: 50000, pessoas: 24, mes: '2026-12' }] };
const FORNECEDOR = { id: 'f1', nome: 'FORNECEDOR INVENTADO', nome_norm: 'fornecedor inventado', razao_social: null, cnpj_cpf: null, contato_nome: null, telefone: null, email: null, cep: null, logradouro: null,
  numero: null, complemento: null, bairro: null, cidade: null, uf: null, condicao_pagamento: null, categorias: [], observacao: null, ativo: true, recebe_pedido_automatico: false };

let verSaldos = true;
const simular = (url) => {
  if (/rpc\/financeiro_fluxo_ler/.test(url)) return certo(FLUXO(verSaldos));
  if (/rpc\/financeiro_folha_prevista/.test(url)) return certo(FOLHA);
  if (/rpc\/financeiro_titulos_ler/.test(url)) return certo({ titulos: [titulo], hoje: HOJE, inicio: '2026-12-01', eu: { admin: true, gerente: false, limite: 5000, perfis: [], eu_id: ID_ZZTESTE, pagos_fora_ate: null } });
  if (/rpc\/financeiro_receber_ler/.test(url)) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: [], prazos: [], medias: [], sem_xml: { total: 0, linhas: [] } });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] });
  if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo({ hoje: HOJE, contas: [] });
  if (/\/rest\/v1\/contas_bancarias/.test(url)) return certo([{ id: 'CB1', empresa: 'ACN', apelido: 'BB ACN', banco: '001', agencia: '1', conta: '123', digito: null, titular: null, ativo: true }]);
  if (/\/rest\/v1\/conciliacao_extratos/.test(url)) return certo([{ conta: 'BB ACN' }]);
  if (/\/rest\/v1\/conciliacao_lancamentos/.test(url)) return certo(/status=eq\.conciliado/.test(url) ? [] : [{ id: 'L1', data: '2026-12-21', valor: -1000, descricao: 'PAGTO ALUMINIO INVENTADO', documento: '77', status: 'pendente', conta: 'BB ACN', conta_id: 'CB1' }]);
  if (/\/rest\/v1\/compras_fornecedores/.test(url)) return certo([FORNECEDOR]);
  if (/\/rest\/v1\/(cartoes|compras_pagamentos|compras_pagamentos_parcelas|compras_pagamentos_valores|financeiro_titulos)(\?|$)/.test(url)) return certo([]);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/financeiro_(folha|fluxo)_gravar/.test(url)) return certo({ ok: true });
  if (/rpc\/financeiro_conciliar/.test(url)) return certo({ ok: true });
  if (/\/rest\/v1\/compras_fornecedores/.test(url)) return { status: 201, body: [{ ...FORNECEDOR, id: 'f2', nome: 'NOVO INVENTADO', email: 'vendas@exemplo.com.br', recebe_pedido_automatico: true }] };
  return null;
};

const texto = page => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const clicar = (page, rotulo) => page.evaluate(r => { const b = [...document.querySelectorAll('button')].reverse().find(x => x.offsetParent && (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const abas = page => page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map(x => x.innerText.trim()));
const ir = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1200); };
const corpos = (gravacoes, re) => gravacoes.filter(g => re.test(g.url)).map(g => { try { return typeof g.corpo === 'string' ? JSON.parse(g.corpo) : g.corpo; } catch (e) { return g.corpo; } });

(async () => {
  // ── Admin ──
  const ctx = await abrir({ simular, escritaSimulada: (url) => gravar(url) });
  const { page, gravacoes, falhasDePagina } = ctx;
  try {
    // A) folha no fluxo
    await ir(page, '#/financeiro/fluxo-de-caixa');
    await page.waitForFunction(() => !!document.querySelector('[data-fluxo-de-caixa] table.acn-fx-tabela'), { timeout: 30000 });
    await espera(700);
    const semana = await page.evaluate(() => (document.querySelector('tr[data-periodo="2027-01-04"]')?.innerText || '').replace(/\s+/g, ' '));
    confere('A1: a folha de 50.000 sai na semana do 5º dia útil', /50\.000,00/.test(semana), semana);
    confere('A2: aviso vermelho de quem está sem salário', /1 pessoa\(s\) CLT ativa\(s\) sem salário/.test(await texto(page)));
    await clicar(page, 'Saldo das contas e prazo'); await espera(600);
    confere('A3: a janela tem o dia útil (5) e os encargos em branco', await page.evaluate(() => document.querySelector('#fx-folha-dia')?.value === '5' && document.querySelector('#fx-folha-enc')?.value === ''));
    await page.focus('#fx-folha-dia'); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await page.keyboard.type('6'); await page.type('#fx-folha-enc', '28,5');
    await clicar(page, 'Salvar folha'); await espera(900);
    const fg = corpos(gravacoes, /folha_gravar/)[0];
    confere('A4: grava o dia 6 e 28.5% de encargos', fg && fg.p && fg.p.dia_util === '6' && fg.p.encargos_pct === '28.5', JSON.stringify(fg));

    // B) saldos: Admin vê a conciliação
    await ir(page, '#/financeiro');
    confere('B1: o Admin vê a aba Conciliação bancária', (await abas(page)).some(a => a.includes('Conciliação')));

    // C) conciliação que dá baixa
    await ir(page, '#/financeiro/conciliacao');
    await page.waitForFunction(() => /PAGTO ALUMINIO/.test(document.body.innerText), { timeout: 30000 });
    await clicar(page, 'Conciliar'); await espera(700);
    let t = await texto(page);
    confere('C1: o painel mostra a conta a pagar, "Não aprovado" e a diferença de 10,00', /Conta a pagar TP-90001/.test(t) && /Não aprovado/.test(t) && /Diferença R\$ 10,00/.test(t), t.slice(t.indexOf('Contas a pagar'), t.indexOf('Contas a pagar') + 300));
    await page.evaluate(() => [...document.querySelectorAll('[data-candidato="titulo"] button')].find(b => b.innerText.trim() === 'Conciliar').click()); await espera(500);
    t = await texto(page);
    confere('C2: pede a explicação da diferença (juros, multa, desconto)', /Diga o que é a diferença/.test(t));
    await page.evaluate(() => [...document.querySelectorAll('[data-candidato="titulo"] button')].find(b => b.innerText.trim() === 'Confirmar').click()); await espera(700);
    const perg = await page.evaluate(() => document.body.innerText);
    confere('C3: a pergunta avisa que fica como pago sem aprovação', /pago sem aprovação/.test(perg));
    await page.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.innerText.trim() === 'Confirmar'); bs[bs.length - 1].click(); }); await espera(1200);
    const cg = corpos(gravacoes, /financeiro_conciliar/)[0];
    confere('C4: manda ao banco a baixa do título com 10,00 de juros', cg && cg.p && cg.p.tipo === 'titulo' && cg.p.alvo_id === 'tp1' && cg.p.lancamento_id === 'L1' && cg.p.juros === 10 && cg.p.desconto === 0, JSON.stringify(cg));

    // D) fornecedor com pedido por e-mail
    await ir(page, '#/compras/fornecedores');
    await page.waitForFunction(() => /FORNECEDOR INVENTADO/.test(document.body.innerText), { timeout: 30000 });
    await clicar(page, 'Cadastrar fornecedor'); await espera(700);
    await page.type('.acn-forn-grade input.acn-input', 'Novo Inventado');
    await page.click('.acn-forn-marca input[type="checkbox"]');
    await clicar(page, 'Cadastrar'); await espera(800);
    confere('D1: marcado sem e-mail não grava e diz o motivo', /informe o e-mail do fornecedor/.test(await page.evaluate(() => document.body.innerText)) && !corpos(gravacoes, /compras_fornecedores/).length);
    await page.type('.acn-forn-grade input[type="email"]', 'vendas@exemplo.com.br');
    await clicar(page, 'Cadastrar'); await espera(1200);
    const fo = corpos(gravacoes, /compras_fornecedores/)[0];
    confere('D2: grava a marca junto do e-mail', Array.isArray(fo) && fo[0].recebe_pedido_automatico === true && fo[0].email === 'vendas@exemplo.com.br', JSON.stringify(fo));
    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); }
  await ctx.browser.close();

  // ── Quem tem o Financeiro, mas não a marca de saldos ──
  verSaldos = false;
  const semMarca = { id: ID_ZZTESTE, nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Gerente administrativo', abas_permitidas: ['financeiro'], ver_valores: true };
  const c2 = await abrir({ usuario: semMarca, simular, escritaSimulada: (url) => gravar(url) });
  try {
    await ir(c2.page, '#/financeiro/fluxo-de-caixa');
    await c2.page.waitForFunction(() => !!document.querySelector('[data-fluxo-de-caixa] table.acn-fx-tabela'), { timeout: 30000 });
    await espera(700);
    const lista = await abas(c2.page);
    confere('E1: sem a marca não há aba Conciliação', lista.length > 0 && !lista.some(a => a.includes('Conciliação')), JSON.stringify(lista));
    const saldo = await c2.page.evaluate(() => (document.querySelector('[data-kpi="saldo"]')?.innerText || '').replace(/\s+/g, ' '));
    confere('E2: o saldo aparece como sem permissão, nunca como número', /sem permissão/i.test(saldo) && !/80\.000/.test(saldo), saldo);
    await ir(c2.page, '#/financeiro/conciliacao');
    confere('E3: nem pelo endereço a conciliação abre', !/Importar extrato/.test(await texto(c2.page)));
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); }
  await c2.browser.close();

  console.log(`\n${ok} OK, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
