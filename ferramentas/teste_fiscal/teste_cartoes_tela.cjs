// Teste de NAVEGADOR dos cartões (16/12/2026, fatias C1 e C2): a aba "Cartões" do Financeiro (fechar a fatura, diferença com centro de custo), a forma de pagamento na
// "Confirmar compra" e no Resumo do pedido, e nas Contas a pagar o título da fatura e o botão "Está no cartão".
// Cartões, pedidos e lançamentos são INVENTADOS e toda gravação é respondida pelo próprio teste (nada chega ao banco). Rodar com SEM_BANCO=1 em horário de uso.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_fiscal/teste_cartoes_tela.cjs
// FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 500) : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dois = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const HOJE = iso(new Date());
const MES = HOJE.slice(0, 7) + '-01';
const agora = () => new Date().toISOString();

const CARTOES = [
  { id: uuid(1), empresa: 'ACN', apelido: 'Compras Inventado', banco: 'Banco Falso', final4: '1111', dia_fechamento: 31, dia_vencimento: 5, ativo: true },
  { id: uuid(2), empresa: 'DETECH', apelido: 'Outro Inventado', banco: null, final4: '2222', dia_fechamento: 1, dia_vencimento: 17, ativo: true },
];
const pg = (n, x) => ({ id: uuid(100 + n), estorno: false, pedido_id: null, cotacao_id: null, descricao: null, fornecedor: 'Fornecedor Inventado ' + n, forma: 'credito', cartao_id: uuid(1), mercado_livre: false, parcelas: 1, dia_compra: HOJE, empresa: 'ACN', empresa_compra: 'ACN', ...x });
const PAGAMENTOS = [
  pg(1, { pedido_id: uuid(10), mercado_livre: true }),
  pg(2, { descricao: 'Seguro inventado', empresa_compra: null }),
  pg(3, { pedido_id: uuid(11), cartao_id: uuid(2), empresa: 'DETECH', empresa_compra: 'ACN' }),
];
const VALORES = [{ pagamento_id: uuid(101), valor: 100, parcelas_valores: [100] }, { pagamento_id: uuid(102), valor: 50.5, parcelas_valores: [50.5] }, { pagamento_id: uuid(103), valor: 30, parcelas_valores: [30] }];
const PARCELAS = [101, 102, 103].map((n) => ({ pagamento_id: uuid(n), n: 1, fatura_mes: MES, vencimento: MES.slice(0, 8) + '28' }));

const pc = (n, x) => ({
  id: uuid(n), numero_pedido: 'PC-99' + dois(n), codigo_antigo: null, descricao_material: 'Material inventado ' + n, quantidade: 2, quantidade_comprada: null, status_compra: 'Aprovado', opl: null,
  fornecedor: 'Fornecedor Inventado', vencedora_id: uuid(40 + n), vencedoras: [{ cotacao_id: uuid(40 + n), fornecedor: 'Fornecedor Inventado', itens: [0] }], itens: [{ nome: 'Item inventado ' + n, quantidade: 2, unidade: 'un' }],
  numero_oc: null, data_criacao: agora(), atualizado_em: agora(), criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', forma_recebimento: null, coletado_em: null, data_prevista_recebimento: null, reprocessos: 0,
  vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, centro_custo: null, centro_custo_id: null, departamento_id: null, observacoes_compra: null, justificativa_vencedora: null, empresa: null, historico: [], ...x,
});
const PEDIDOS = [pc(1), pc(3, { status_compra: 'Comprado', empresa: 'ACN', numero_oc: 'OC-2026-9003', data_prevista_recebimento: HOJE, quantidade_comprada: 2 })];
const NUMEROS = [{ id: uuid(10), numero_pedido: 'PC-9910', status_compra: 'Comprado' }, { id: uuid(11), numero_pedido: 'PC-9911', status_compra: 'Comprado' }];

const CENTROS = [{ id: 'cc-adm', codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO', parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null }];
const TIT_FATURA = { id: 'id-fat', numero: 'TP-90100', chave: `cartao:${uuid(2)}:${MES}`, situacao: 'aberto', valor: 30, origem: 'cartao_fatura' };
let fechada = false;
// os títulos da janela das Contas a pagar (inventados): a fatura e uma nota em duas parcelas
const titulo = (o) => ({ id: 'id-x', numero: 'TP-90000', empresa: 'ACN', origem: 'nota_parcela', chave: 'K1', parcela_n: 1, parcela_numero: '001', parcelas_total: 2, fornecedor_id: null, credor_nome: 'FORNECEDOR DA NOTA INVENTADO',
  credor_doc: null, entre_empresas: false, nota_numero: 5001, nota_serie: 1, emissao_dia: HOJE, vencimento: HOJE, vencimento_original: HOJE, vencimento_a_confirmar: false, valor: 40, situacao: 'aberto', antes_do_inicio: false,
  criado_em: agora(), atualizado_em: agora(), pedidos: [], historico: [], ...o });
const TITULOS = [titulo({ id: 'id-n1', numero: 'TP-90101' }), titulo({ id: 'id-n2', numero: 'TP-90102', parcela_n: 2, parcela_numero: '002' }),
  titulo({ id: 'id-fat', numero: 'TP-90100', origem: 'cartao_fatura', chave: TIT_FATURA.chave, parcela_n: 0, parcela_numero: null, parcelas_total: 1, nota_numero: null, nota_serie: null, empresa: 'DETECH', valor: 30, credor_nome: 'Cartão Outro Inventado (final 2222)', descricao: 'Fatura do cartão Outro Inventado' })];
let modo = 'normal';
const simular = (url, r) => {
  if (/\/rest\/v1\/financeiro_titulos\?/.test(url)) return { body: fechada ? [TIT_FATURA] : [] };
  if (/rpc\/financeiro_titulos_ler/.test(url)) {
    const ids = (JSON.parse(r.postData() || '{}').p_ids) || [];
    return { body: { hoje: HOJE, inicio: '2026-12-01', titulos: ids.length ? TITULOS.filter((t) => ids.includes(t.id)) : TITULOS } };
  }
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return { body: { pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] } };
  if (/\/rest\/v1\/centros_custo(\?|$)/.test(url)) return { body: CENTROS };
  if (/\/rest\/v1\/(centro_custo_categorias|compras_fornecedores|contas_bancarias)/.test(url)) return { body: [] };
  if (modo === 'erro' && /\/rest\/v1\/(cartoes|compras_pagamentos)/.test(url)) return { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } };
  if (/\/rest\/v1\/cartoes\?/.test(url)) return { body: modo === 'semcartao' ? [] : CARTOES };
  if (/\/rest\/v1\/compras_pagamentos_valores\?/.test(url)) return { body: VALORES };
  if (/\/rest\/v1\/compras_pagamentos_parcelas\?/.test(url)) return { body: PARCELAS };
  if (/\/rest\/v1\/compras_pagamentos\?/.test(url)) return { body: /pedido_id=eq/.test(url) ? [] : PAGAMENTOS };
  if (/\/rest\/v1\/pcp_pedidos_compra_valores\?/.test(url)) return { body: PEDIDOS.map((p) => ({ pedido_id: p.id, valor_compra: 300, vencedoras_valores: { [p.vencedora_id]: 300 }, itens_valores: [] })) };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /order=data_criacao/.test(url)) return { body: PEDIDOS };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /select=id%2Cnumero_pedido|select=id,numero_pedido/.test(url)) return { body: NUMEROS };
  return null;
};
const escrita = (url, metodo) => {
  if (/rpc\/cartao_fatura_fechar/.test(url)) { fechada = true; return { body: { id: 'id-fat', numero: 'TP-90100', valor: 30, vencimento: MES } }; }
  if (/rpc\/financeiro_titulo_gravar/.test(url)) return { body: { ok: true, numeros: [], compras_pagas: [] } };
  if (/\/rest\/v1\/cartoes/.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [{ id: uuid(3) }] };
  if (/rpc\/compra_pagamento_gravar/.test(url)) return { body: { id: uuid(900), corrigiu: false } };
  if (/rpc\/compra_pagamento_cancelar/.test(url)) return { body: { ok: true } };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [] };
  if (/audit_log|pcp_historico|compras_historico|mencoes|compras_entregas/.test(url)) return { status: 201, body: [] };
  return null;
};

const porValor = (page, seletor, valor) => page.evaluate((s, v) => {
  const i = document.querySelector(s); if (!i) return false;
  const proto = i.tagName === 'SELECT' ? HTMLSelectElement.prototype : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, v);
  i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, seletor, valor);
/** O campo cujo rótulo começa com o texto, dentro da área. */
const campo = async (page, area, rotulo, valor) => {
  const marcado = await page.evaluate((a, r) => {
    document.querySelectorAll('[data-campo-teste]').forEach((e) => e.removeAttribute('data-campo-teste'));
    const l = [...document.querySelectorAll(a + ' label')].find((x) => x.innerText.trim().startsWith(r));
    const i = l && l.querySelector('input, select, textarea'); if (i) i.setAttribute('data-campo-teste', '1'); return !!i;
  }, area, rotulo);
  if (!marcado) return false;
  return porValor(page, '[data-campo-teste]', valor);
};
const clicar = (page, area, texto) => page.evaluate((s, t) => {
  const a = document.querySelector(s); if (!a) return false;
  const b = [...a.querySelectorAll('button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b) return false; b.click(); return true;
}, area, texto);
const texto = (page, sel) => page.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
const rpcs = (g, nome) => g.filter((x) => x.url.includes(nome)).map((x) => JSON.parse(x.corpo));

async function cenaFinanceiro() {
  console.log('\n── Financeiro: a aba Cartões ──');
  const s = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await page.goto(BASE + '#/financeiro/cartoes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-cart-fatura', { timeout: 30000 }).catch(() => {});
    await espera(800);
    let t = await texto(page, '.acn-cart');
    confere('a aba abre com as duas faturas, os totais e o recado de que a nota sai sozinha', /Compras Inventado/.test(t) && /Outro Inventado/.test(t) && /150,50/.test(t) && /180,50/.test(t) && /tirado das Contas a pagar sozinho/.test(t), t.slice(0, 500));
    confere('o número do pedido, o gasto avulso e a marca do Mercado Livre aparecem', /PC-9910/.test(t) && /Seguro inventado/.test(t) && /Mercado Livre/.test(t), t.slice(0, 500));
    const acerto = await texto(page, '[data-teste="entre-empresas"]');
    confere('o cartão da DETECH pagando compra da ACN entra em "Acertar entre as duas empresas"', /DETECH pagou pela ACN/.test(acerto) && /PC-9911/.test(acerto), acerto);
    await foto(page, 'cartoes-faturas');

    await clicar(page, '.acn-cart-barra', 'DETECH'); await espera(500);
    t = await texto(page, '.acn-cart');
    const hash = await page.evaluate(() => location.hash);
    confere('o filtro DETECH vai ao endereço e mostra só o cartão dela', /empresa=DETECH/.test(hash) && /Outro Inventado/.test(t) && !/Compras Inventado \(/.test(t.split('Acertar')[0]), hash + ' | ' + t.slice(0, 300));
    await clicar(page, '.acn-cart-barra', 'Todas'); await espera(400);

    // cadastro
    await clicar(page, '.acn-cart-barra', 'Cartões cadastrados');
    await page.waitForSelector('.modal-box', { timeout: 10000 });
    await campo(page, '.modal-box', 'Empresa', 'ACN');
    await campo(page, '.modal-box', 'Nome do cartão', 'Novo Inventado');
    await campo(page, '.modal-box', '4 últimos', '12');
    await campo(page, '.modal-box', 'Dia do fechamento', '8');
    await campo(page, '.modal-box', 'Dia do vencimento', '15');
    await clicar(page, '.modal-box', 'Cadastrar cartão'); await espera(400);
    confere('com menos de 4 dígitos não grava e diz por quê', /4 últimos dígitos/.test(await texto(page, '.modal-box .acn-faixa')) && !gravacoes.some((g) => /rest\/v1\/cartoes/.test(g.url)), await texto(page, '.modal-box'));
    await campo(page, '.modal-box', '4 últimos', '3333');
    await clicar(page, '.modal-box', 'Cadastrar cartão'); await espera(900);
    const novo = gravacoes.filter((g) => g.metodo === 'POST' && /rest\/v1\/cartoes/.test(g.url)).map((g) => JSON.parse(g.corpo))[0];
    confere('o cartão novo vai com a empresa, o final e os dias em número', !!novo && novo.empresa === 'ACN' && novo.final4 === '3333' && novo.dia_fechamento === 8 && novo.dia_vencimento === 15, JSON.stringify(novo));
    await clicar(page, '.modal-box .acn-modal-rodape', 'Fechar'); await espera(400);

    // fechar a fatura: a do cartão que fecha no fim do mês ainda não pode; a outra pode
    const barraDe = (id) => `[data-fatura="${uuid(id)}"] .acn-cart-barra`;
    const b1 = await page.evaluate((s) => { const b = [...document.querySelectorAll(s + ' button')].find((x) => x.innerText.trim() === 'Fechar fatura'); return { desligado: !!b && b.disabled, texto: document.querySelector(s).innerText }; }, barraDe(1));
    confere('a fatura que ainda não fechou no banco não pode ser fechada, e a tela diz quando', b1.desligado && /fecha em/.test(b1.texto), JSON.stringify(b1));
    await clicar(page, barraDe(2), 'Lançar diferença'); await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(600);
    confere('"Lançar diferença" abre já na fatura certa', /Lançar diferença na fatura de/.test(await texto(page, '.modal-box')), await texto(page, '.modal-box'));
    await campo(page, '.modal-box', 'Tipo', 'estorno');
    await campo(page, '.modal-box', 'O que é', 'Estorno inventado');
    await campo(page, '.modal-box', 'Valor no cartão', '5');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(300);
    confere('sem o centro de custo não grava', /centro de custo/i.test(await texto(page, '.modal-box .acn-faixa')) && !rpcs(gravacoes, 'compra_pagamento_gravar').length, await texto(page, '.modal-box .acn-faixa'));
    await porValor(page, '#cart-centro-0', 'cc-adm');
    await foto(page, 'cartoes-diferenca');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1200);
    const d = rpcs(gravacoes, 'compra_pagamento_gravar')[0];
    confere('o estorno vai com a fatura escolhida, o centro de custo e sem parcelas', !!d && d.p.estorno === true && d.p.fatura_mes === MES && d.p.parcelas === 1 && d.p.rateio.length === 1 && d.p.rateio[0].centro_custo_id === 'cc-adm' && d.p.rateio[0].percentual === 100, JSON.stringify(d));
    await clicar(page, barraDe(2), 'Fechar fatura'); await espera(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Confirmar'); if (b) b.click(); });
    await espera(1500);
    const f = rpcs(gravacoes, 'cartao_fatura_fechar')[0];
    const depois = await texto(page, barraDe(2));
    confere('fechar a fatura pede confirmação, manda o cartão e o mês, e a tela passa a mostrar o título', !!f && f.p_cartao === uuid(2) && f.p_mes === MES && /Fechada · TP-90100/.test(depois) && !/Lançar diferença/.test(depois), JSON.stringify(f) + ' | ' + depois);
    const acoes = await page.evaluate((id) => [...document.querySelectorAll(`[data-fatura="${id}"] tbody tr`)].map((tr) => tr.lastElementChild.innerText.trim()), uuid(2));
    confere('as linhas da fatura fechada não se tiram', acoes.length === 1 && acoes[0] === 'fatura fechada', JSON.stringify(acoes));
    await foto(page, 'cartoes-fechada');

    // gasto avulso
    await clicar(page, '.acn-cart-barra', 'Lançar gasto no cartão');
    await page.waitForSelector('.modal-box', { timeout: 10000 });
    const antesDoSalvar = rpcs(gravacoes, 'compra_pagamento_gravar').length;
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(300);
    confere('o gasto sem descrição não grava', /Escreva o que é o gasto/.test(await texto(page, '.modal-box .acn-faixa')) && rpcs(gravacoes, 'compra_pagamento_gravar').length === antesDoSalvar, '');
    await campo(page, '.modal-box', 'O que é', 'Assinatura inventada');
    await campo(page, '.modal-box', 'Cartão', uuid(1));
    await campo(page, '.modal-box', 'Em quantas vezes', '3');
    await campo(page, '.modal-box', 'Valor no cartão', '100');
    await porValor(page, '#cart-centro-0', 'cc-adm');
    await espera(300);
    const previa = await texto(page, '.modal-box [data-teste="previa-parcelas"]');
    confere('a prévia diz em que fatura cai e quanto é cada parcela', /3 parcelas; a primeira cai na fatura de/.test(previa) && /R\$\s33,34/.test(previa) && /R\$\s33,33/.test(previa), previa);
    await foto(page, 'cartoes-gasto');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1200);
    const g = rpcs(gravacoes, 'compra_pagamento_gravar')[1];
    confere('o gasto avulso vai sem pedido, no crédito, com cartão, parcelas, dia e valor', !!g && g.p.pedido_id === null && g.p.forma === 'credito' && g.p.cartao_id === uuid(1) && g.p.parcelas === 3 && g.p.dia_compra === HOJE && Number(g.p.valor) === 100 && g.p.descricao === 'Assinatura inventada', JSON.stringify(g));

    // tirar o gasto avulso
    await page.waitForSelector('.acn-cart-fatura', { timeout: 10000 });
    const tirou = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /Seguro inventado/.test(x.innerText)); const b = tr && [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Tirar'); if (b) b.click(); return !!b; });
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }).catch(() => {});
    await porValor(page, '.acn-dialogo-campo', 'lançado errado');
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Confirmar'); if (b) b.click(); });
    await espera(1000);
    const c = rpcs(gravacoes, 'compra_pagamento_cancelar')[0];
    confere('tirar o gasto pede o motivo e manda o cancelamento', tirou && !!c && c.p_id === uuid(102) && c.p_motivo === 'lançado errado', JSON.stringify({ tirou, c }));
    const doPedido = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /PC-9910/.test(x.innerText)); return tr ? tr.lastElementChild.innerText.trim() : ''; });
    confere('o que veio de um pedido não se tira por ali', doPedido === 'pelo pedido', doPedido);

    modo = 'erro';
    await clicar(page, '.acn-cart-barra', 'Atualizar'); await espera(1500);
    t = await texto(page, '.acn-cart');
    confere('leitura recusada vira faixa vermelha, sem dizer que não há nada', /Não foi possível ler os cartões/.test(t) && !/Nada lançado/.test(t), t.slice(0, 300));
    modo = 'normal';
    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

async function cenaContas() {
  console.log('\n── Contas a pagar: o título da fatura e "Está no cartão" ──');
  const s = await abrir({ largura: 1600, altura: 950, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await page.goto(BASE + '#/financeiro/contas-a-pagar?titulo=TP-90100', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[data-origem-do-titulo="cartao"] .acn-cart-linha', { timeout: 30000 }).catch(() => {});
    const q = await texto(page, '[data-origem-do-titulo="cartao"]');
    confere('a janela do título da fatura lista as linhas dela', /PC-9911/.test(q) && /Fornecedor Inventado 3/.test(q) && /30,00/.test(q), q);
    await foto(page, 'contas-titulo-fatura');
    await page.goto(BASE + '#/financeiro/contas-a-pagar?titulo=TP-90101', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('[data-esta-no-cartao]', { timeout: 30000 }).catch(() => {});
    await clicar(page, '[data-esta-no-cartao]', 'Está no cartão'); await espera(500);
    await page.evaluate(() => { const j = [...document.querySelectorAll('.modal-box[role="dialog"]')].pop(); if (j) j.setAttribute('data-janela-teste', '1'); });
    const j = await texto(page, '[data-janela-teste]');
    confere('pergunta se já está na fatura, avisando que os 2 títulos da nota saem', /2 título\(s\) aberto\(s\) desta nota/.test(j) && /80,00/.test(j), j);
    await foto(page, 'contas-esta-no-cartao');
    await clicar(page, '[data-janela-teste] .acn-modal-rodape', 'Já está na fatura'); await espera(1500);
    const g = rpcs(gravacoes, 'financeiro_titulo_gravar');
    confere('"Já está na fatura" cancela os dois títulos da nota com o motivo', g.length === 2 && g.every((x) => x.p.acao === 'cancelar' && /cartão/.test(x.p.motivo)) && g.map((x) => x.p.id).sort().join() === 'id-n1,id-n2', JSON.stringify(g));
    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

async function cenaCompra() {
  console.log('\n── Compras: a forma de pagamento na compra e no resumo ──');
  const s = await abrir({ largura: 1700, altura: 1000, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('PC-9901'), { timeout: 40000 });
    await espera(1000);
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button')) {
        if (!/^Confirmar/.test(b.innerText.trim())) continue;
        let p = b.parentElement;
        for (let i = 0; i < 8 && p; i++, p = p.parentElement) if ((p.innerText || '').includes('PC-9901')) { b.click(); return; }
      }
    });
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Confirmar compra'), { timeout: 10000 }).catch(() => {});
    const marcou = await page.evaluate(() => { const e = document.querySelector('[data-pagamento-fornecedor]'); let p = e; while (p && !/modal-box|modal-overlay/.test(p.className || '')) p = p.parentElement; if (p) p.setAttribute('data-area-teste', '1'); return !!p; });
    const A = '[data-area-teste]';
    confere('a "Confirmar compra" tem o bloco "Como será pago" por fornecedor', marcou && /como será pago/i.test(await texto(page, A)), await texto(page, A));
    await clicar(page, A + ' [data-escolha-empresa]', 'ACN');
    await porValor(page, A + ' input[type="date"]', '2030-01-15');
    await limparAlertas(page);
    await clicar(page, A, 'Confirmar compra'); await espera(600);
    let al = await lerAlertas(page);
    confere('sem a forma de pagamento a compra NÃO é confirmada', al.some((a) => /forma de pagamento/i.test(a)) && !gravacoes.some((g) => g.metodo === 'PATCH' && /pcp_pedidos_compra/.test(g.url)), JSON.stringify(al));

    await campo(page, A, 'Forma de pagamento', 'credito');
    await espera(300);
    await campo(page, A, 'Cartão', uuid(2));
    await campo(page, A, 'Em quantas vezes', '3');
    await espera(300);
    const bloco = await texto(page, A);
    confere('cartão da DETECH numa compra da ACN avisa em vermelho antes de confirmar', /O cartão é da DETECH e quem compra é a ACN/.test(bloco), bloco.slice(-500));
    confere('o valor vem da cotação escolhida e a prévia divide em 3', /100,00/.test(await texto(page, A + ' [data-teste="previa-parcelas"]')), await texto(page, A + ' [data-teste="previa-parcelas"]'));
    await foto(page, 'cartoes-confirmar-compra');
    await clicar(page, A, 'Confirmar compra'); await espera(2500);
    const patch = gravacoes.filter((g) => g.metodo === 'PATCH' && /pcp_pedidos_compra\?/.test(g.url)).map((g) => JSON.parse(g.corpo))[0];
    const g = rpcs(gravacoes, 'compra_pagamento_gravar')[0];
    confere('a compra é confirmada e a forma de pagamento é gravada em seguida, por fornecedor', !!patch && patch.status_compra === 'Comprado' && !!g && g.p.pedido_id === uuid(1) && g.p.cotacao_id === uuid(41) && g.p.cartao_id === uuid(2) && g.p.parcelas === 3 && Number(g.p.valor) === 300 && g.p.anterior_id === null, JSON.stringify({ patch: patch && patch.status_compra, g }));

    // o resumo de um pedido já comprado, sem forma informada
    await page.evaluate(() => { for (const m of document.querySelectorAll('.modal-overlay')) { const b = [...m.querySelectorAll('button')].find((x) => /^(Cancelar|Fechar)$/.test(x.innerText.trim())); if (b) b.click(); } });
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('PC-9903'), { timeout: 40000 });
    await espera(1000);
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button')) {
        if (!/^Resumo/.test(b.getAttribute('title') || '')) continue;
        let p = b.parentElement;
        for (let i = 0; i < 8 && p; i++, p = p.parentElement) if ((p.innerText || '').includes('PC-9903') && !(p.innerText || '').includes('PC-9901')) { b.click(); return; }
      }
    });
    await page.waitForSelector('[data-teste="pagamento-do-pedido"] .acn-cart-linha', { timeout: 15000 }).catch(() => {});
    const quadro = await texto(page, '[data-teste="pagamento-do-pedido"]');
    confere('o Resumo do pedido comprado diz que a forma não foi informada e deixa informar', /não informada/.test(quadro) && /Informar/.test(quadro), quadro);
    await clicar(page, '[data-teste="pagamento-do-pedido"]', 'Informar'); await espera(500);
    await page.evaluate(() => { const j = [...document.querySelectorAll('.modal-box[role="dialog"]')].pop(); if (j) j.setAttribute('data-janela-teste', '1'); });
    await campo(page, '[data-janela-teste]', 'Forma de pagamento', 'pix');
    await clicar(page, '[data-janela-teste] .acn-modal-rodape', 'Salvar'); await espera(1200);
    const g2 = rpcs(gravacoes, 'compra_pagamento_gravar')[1];
    confere('informar Pix no resumo grava o pedido sem cartão nem parcelas', !!g2 && g2.p.pedido_id === uuid(3) && g2.p.forma === 'pix' && g2.p.cartao_id === null && g2.p.parcelas === 1 && g2.p.dia_compra === null, JSON.stringify(g2));
    await foto(page, 'cartoes-resumo');
    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

// sem nenhum cartão cadastrado a compra no cartão NÃO trava: confirma, avisa em vermelho e não grava pagamento
async function cenaSemCartao() {
  console.log('\n── Compras: ainda sem cartão cadastrado ──');
  modo = 'semcartao';
  const s = await abrir({ largura: 1700, altura: 1000, simular, escritaSimulada: escrita });
  const { page, gravacoes } = s;
  try {
    await page.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('PC-9901'), { timeout: 40000 });
    await espera(1000);
    await page.evaluate(() => {
      for (const b of document.querySelectorAll('button')) {
        if (!/^Confirmar/.test(b.innerText.trim())) continue;
        let p = b.parentElement;
        for (let i = 0; i < 8 && p; i++, p = p.parentElement) if ((p.innerText || '').includes('PC-9901')) { b.click(); return; }
      }
    });
    await page.waitForSelector('[data-pagamento-fornecedor]', { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => { const e = document.querySelector('[data-pagamento-fornecedor]'); let p = e; while (p && !/modal-box|modal-overlay/.test(p.className || '')) p = p.parentElement; if (p) p.setAttribute('data-area-teste', '1'); });
    const A = '[data-area-teste]';
    await clicar(page, A + ' [data-escolha-empresa]', 'ACN');
    await porValor(page, A + ' input[type="date"]', '2030-01-15');
    await campo(page, A, 'Forma de pagamento', 'credito'); await espera(400);
    const t = await texto(page, A);
    confere('avisa que não há cartão para escolher e que o cartão não fica registrado', /Nenhum cartão para escolher/.test(t) && /o cartão NÃO fica registrado/.test(t), t.slice(-600));
    await clicar(page, A, 'Confirmar compra'); await espera(2500);
    const patch = gravacoes.filter((g) => g.metodo === 'PATCH' && /pcp_pedidos_compra\?/.test(g.url)).map((g) => JSON.parse(g.corpo))[0];
    confere('a compra é confirmada mesmo assim, e nenhum pagamento é gravado', !!patch && patch.status_compra === 'Comprado' && !rpcs(gravacoes, 'compra_pagamento_gravar').length, JSON.stringify(patch));
  } finally { modo = 'normal'; await s.browser.close(); }
}

(async () => {
  const cenas = { financeiro: cenaFinanceiro, contas: cenaContas, compra: cenaCompra, semcartao: cenaSemCartao };
  const pedida = process.argv[2];
  for (const [nome, fn] of Object.entries(cenas)) if (!pedida || pedida === nome) await fn();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
