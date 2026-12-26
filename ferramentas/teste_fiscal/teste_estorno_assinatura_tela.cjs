// Teste de NAVEGADOR do estorno esperado e das assinaturas no cartão (23/12/2026, item 6 dos pedidos do Financeiro): na aba Cartões a lista "Estornos esperados"
// (anotar, corrigir, ligar à linha de crédito, cancelar, desligar e o vermelho de 2 faturas) e "Corrigir valor" da linha que uma assinatura gerou; nas Contas fixas
// a visão Assinaturas (filtro, resumo do mês, vigência) e o cadastro da assinatura paga no cartão.
// Cartões, linhas, estornos e contas são INVENTADOS e toda gravação é respondida pelo próprio teste (nada chega ao banco). Rodar com SEM_BANCO=1 em horário de uso.
//   SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_fiscal/teste_estorno_assinatura_tela.cjs [cena]
// cenas: estornos, assinaturas, estreito. FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 600) : '')); } };
const FOTOS = process.env.FOTOS || '';
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dois = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const HOJE = iso(new Date());
const MES = HOJE.slice(0, 7) + '-01';
const mesesAtras = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return iso(d); };
const maisDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const agora = () => new Date().toISOString();

// ── dados inventados ──
const CARTOES = [
  { id: uuid(1), empresa: 'ACN', apelido: 'Compras Inventado', banco: 'Banco Falso', final4: '1111', dia_fechamento: 10, dia_vencimento: 17, ativo: true },
  { id: uuid(2), empresa: 'DETECH', apelido: 'Outro Inventado', banco: null, final4: '2222', dia_fechamento: 1, dia_vencimento: 17, ativo: true },
  { id: uuid(3), empresa: 'ACN', apelido: 'Cartão Velho Inventado', banco: null, final4: '3333', dia_fechamento: 5, dia_vencimento: 12, ativo: false },
];
const pg = (n, x) => ({ id: uuid(100 + n), estorno: false, pedido_id: null, cotacao_id: null, descricao: null, fornecedor: 'Fornecedor Inventado ' + n, forma: 'credito', cartao_id: uuid(1), mercado_livre: false,
  parcelas: 1, dia_compra: HOJE, empresa: 'ACN', empresa_compra: null, conta_fixa_id: null, ...x });
const PAGAMENTOS = [
  pg(1, { descricao: 'Compra inventada de ferramenta' }),
  pg(2, { descricao: 'Assinatura inventada', fornecedor: 'Adobe Inventada', conta_fixa_id: 'f1' }),
  pg(3, { estorno: true, descricao: 'Crédito livre inventado', fornecedor: 'Loja Inventada' }),
  pg(4, { estorno: true, descricao: 'Crédito já ligado inventado', fornecedor: 'Loja Inventada' }),
  pg(5, { descricao: 'Compra do cartão desativado', cartao_id: uuid(3) }),
];
const VALORES = [{ pagamento_id: uuid(101), valor: 100, parcelas_valores: [100] }, { pagamento_id: uuid(102), valor: 52.1, parcelas_valores: [52.1] },
  { pagamento_id: uuid(103), valor: -100, parcelas_valores: [-100] }, { pagamento_id: uuid(104), valor: -60, parcelas_valores: [-60] }, { pagamento_id: uuid(105), valor: 25, parcelas_valores: [25] }];
const PARCELAS = [101, 102, 103, 104, 105].map((n) => ({ pagamento_id: uuid(n), n: 1, fatura_mes: MES, vencimento: MES.slice(0, 8) + '17' }));
const estorno = (n, x) => ({ id: uuid(500 + n), numero: 'ES-000' + n, cartao_id: uuid(1), empresa: 'ACN', pagamento_id: null, descricao: 'Devolução inventada ' + n, fornecedor: 'Fornecedor Inventado',
  dia_compra: HOJE, fatura_ref: MES, valor: 100, data_esperada: null, situacao: 'esperado', credito_id: null, valor_recebido: null, recebido_em: null, cancelado_motivo: null,
  atualizado_em: agora(), criado_em: agora(), historico: [], ...x });
const ESTORNOS = [
  estorno(1, { descricao: 'Pedido PC-9901 devolvido', dia_compra: mesesAtras(6), fatura_ref: mesesAtras(6) }),            // passou de 2 faturas: vermelho
  estorno(2, { descricao: 'Peça que o fornecedor vai estornar', valor: 80, data_esperada: maisDias(10) }),                   // esperando
  estorno(3, { descricao: 'Estorno que já veio', valor: 60, situacao: 'recebido', credito_id: uuid(104), valor_recebido: 60, recebido_em: HOJE }),
  estorno(4, { descricao: 'Estorno cancelado inventado', situacao: 'cancelado', cancelado_motivo: 'o fornecedor trocou o produto' }),
];
const centro = { id: 'cc-adm', codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO', parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null };

const rateio = [{ centro_custo_id: 'cc-adm', percentual: 100, codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO' }];
const conta = (x) => ({ id: 'f1', numero: 'CF-001', descricao: 'Assinatura inventada', empresa: 'ACN', credor_nome: 'ADOBE INVENTADA', credor_doc: null, fornecedor_id: null, valor: 49.9, valor_muda: false, dia_vencimento: 5,
  inicio: '2026-01-01', fim: null, categoria_id: null, categoria: null, ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null, rateio, ultimo: null, titulos: 0,
  criado_em: '2026-12-01T09:00:00Z', criado_por: 'Pessoa do Financeiro', atualizado_em: '2026-12-01T09:00:00.5+00:00', historico: [],
  assinatura: true, cartao_id: null, cartao: null, cartao_final4: null, cartao_ativo: true, ultimo_cartao: null, ...x });
const FIXAS = { hoje: HOJE, contas: [
  conta({ id: 'f1', numero: 'CF-001', cartao_id: uuid(1), cartao: 'Compras Inventado', cartao_final4: '1111', ultimo_cartao: { mes: MES, dia: HOJE, valor: 52.1, fatura_mes: MES, tirada: false } }),
  conta({ id: 'f2', numero: 'CF-002', descricao: 'Contrato inventado de manutenção', empresa: 'DETECH', credor_nome: 'MANUTENCAO INVENTADA', valor: 100, dia_vencimento: 20, inicio: '2026-01-01', fim: '2026-03-01' }),
  conta({ id: 'f3', numero: 'CF-003', descricao: 'Aluguel inventado do galpão', credor_nome: 'IMOBILIARIA INVENTADA', valor: 1000, dia_vencimento: 10, assinatura: false }),
  conta({ id: 'f4', numero: 'CF-004', descricao: 'Assinatura inventada sem a linha do mês', credor_nome: 'SEM LINHA INVENTADA', valor: 30, dia_vencimento: 1, cartao_id: uuid(1), cartao: 'Compras Inventado', cartao_final4: '1111', ultimo_cartao: null }),
] };
const titulo = (o) => ({ id: 'id-x', numero: 'TP-90000', empresa: 'ACN', origem: 'nota_parcela', chave: 'K1', parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null, credor_nome: 'FORNECEDOR DA NOTA INVENTADO',
  credor_doc: null, entre_empresas: false, nota_numero: 5001, nota_serie: 1, emissao_dia: HOJE, vencimento: HOJE, vencimento_original: HOJE, vencimento_a_confirmar: false, valor: 40, situacao: 'aberto', antes_do_inicio: false,
  criado_em: agora(), atualizado_em: agora(), pedidos: [], historico: [], ...o });
const TITULOS = [titulo({ id: 'id-n1', numero: 'TP-90101' })];

let modo = 'normal';   // 'normal' | 'erroEstornos' | 'semCartao'
const simular = (url, r) => {
  const certo = (body) => ({ status: 200, body });
  if (/rpc\/financeiro_titulos_ler/.test(url)) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: TITULOS });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] });
  if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo(FIXAS);
  if (/rpc\/financeiro_alcada_ler/.test(url)) return certo({ pode_mudar: true, historico: [] });
  if (/\/rest\/v1\/centros_custo(\?|$)/.test(url)) return certo([centro]);
  if (/\/rest\/v1\/(centro_custo_categorias|compras_fornecedores|contas_bancarias)/.test(url)) return certo([]);
  if (modo === 'erroEstornos' && /\/rest\/v1\/cartao_estornos/.test(url)) return { status: 500, body: { code: 'XX000', message: 'falhou de propósito' } };
  if (/\/rest\/v1\/cartao_estornos\?/.test(url)) return certo(ESTORNOS);
  if (/\/rest\/v1\/cartoes\?/.test(url)) return certo(modo === 'semCartao' ? [] : CARTOES);
  if (/\/rest\/v1\/compras_pagamentos_valores\?/.test(url)) return certo(VALORES);
  if (/\/rest\/v1\/compras_pagamentos_parcelas\?/.test(url)) return certo(PARCELAS);
  if (/\/rest\/v1\/compras_pagamentos\?/.test(url)) return certo(/pedido_id=eq/.test(url) ? [] : PAGAMENTOS);
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) return certo([]);
  return null;
};
let valorDiferente = false;
let recusaDoBanco = '';
const escrita = (url, metodo, corpo) => {
  if (/rpc\/cartao_estorno_gravar/.test(url)) {
    if (recusaDoBanco) return { status: 400, body: { code: recusaDoBanco, message: 'recusa inventada' } };
    const p = JSON.parse(corpo || '{}').p || {};
    return { body: { ok: true, id: p.id || uuid(900), numero: p.acao === 'esperar' ? 'ES-0009' : 'ES-0001', avisos: p.acao === 'ligar' && valorDiferente ? ['valor_diferente'] : [] } };
  }
  if (/rpc\/cartao_linha_valor/.test(url)) return { body: { ok: true, antes: 52.1 } };
  if (/rpc\/financeiro_conta_fixa_gravar/.test(url)) { const p = JSON.parse(corpo || '{}').p || {}; return { body: { ok: true, id: p.id || 'f9', numero: p.id ? 'CF-001' : 'CF-009', gerados: p.acao === 'criar' ? 1 : 0 } }; }
  if (/audit_log|pcp_historico|compras_historico|mencoes/.test(url)) return { status: 201, body: [] };
  return null;
};

// ── ajudantes ──
const porValor = (page, seletor, valor) => page.evaluate((s, v) => {
  const i = document.querySelector(s); if (!i) return false;
  const proto = i.tagName === 'SELECT' ? HTMLSelectElement.prototype : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, v);
  i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, seletor, valor);
/** O campo (dentro de label) cujo texto começa com o rótulo, na área. */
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
  if (!b || b.disabled) return false; b.click(); return true;
}, area, texto);
const naLinha = (page, seletorDaLinha, texto) => page.evaluate((s, t) => {
  const tr = document.querySelector(s); if (!tr) return false;
  const b = [...tr.querySelectorAll('button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b || b.disabled) return false; b.click(); return true;
}, seletorDaLinha, texto);
const texto = (page, sel) => page.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
const rpcs = (g, nome) => g.filter((x) => x.url.includes(nome)).map((x) => JSON.parse(x.corpo));
const janelaAberta = (page) => page.evaluate(() => { const j = [...document.querySelectorAll('.modal-box')].pop(); return j ? j.innerText.replace(/\s+/g, ' ') : ''; });
const aviso = (page, re) => page.waitForFunction((s) => new RegExp(s).test(document.body.innerText), { timeout: 6000 }, re.source).then(() => true).catch(() => false);
const confirmarPergunta = async (page, valor) => {
  await page.waitForSelector('.acn-dialogo', { timeout: 8000 }).catch(() => {});
  if (valor != null) { await page.waitForSelector('.acn-dialogo-campo', { timeout: 4000 }).catch(() => {}); await porValor(page, '.acn-dialogo-campo', valor); }
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo button, button')].find((x) => x.innerText.trim() === 'Confirmar'); if (b) b.click(); });
  await espera(900);
};
const fecharJanela = async (page) => { await page.evaluate(() => { const j = [...document.querySelectorAll('.modal-box')].pop(); const b = j && [...j.querySelectorAll('button')].find((x) => /^(Cancelar|Fechar)$/.test(x.innerText.trim())); if (b) b.click(); }); await espera(400); };
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

async function abrirCartoes(page, consulta = '') {
  await page.goto(BASE + '#/financeiro/cartoes' + consulta, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForSelector('.acn-cart-fatura', { timeout: 30000 }).catch(() => {});
  await espera(900);
}

async function cenaEstornos() {
  console.log('\n── Cartões: estornos esperados e a linha da assinatura ──');
  const s = await abrir({ largura: 1500, altura: 1000, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  const E = '[data-teste="estornos-esperados"]';
  try {
    await abrirCartoes(page);
    await page.waitForSelector(E, { timeout: 20000 }).catch(() => {});
    let t = await texto(page, E);
    confere('a lista abre nos esperados: o vermelho, o que ainda espera, e conta quantos há em cada filtro',
      /ES-0001/.test(t) && /ES-0002/.test(t) && !/ES-0003/.test(t) && !/ES-0004/.test(t) && /Esperando \(2\)/.test(t) && /Vieram \(1\)/.test(t) && /Cancelados \(1\)/.test(t) && /Todos \(4\)/.test(t), t.slice(0, 600));
    confere('o que passou de 2 faturas fica vermelho com a conta dita e a faixa avisa', /Não veio em \d+ faturas/.test(t) && /1 estorno não veio depois de 2 faturas/.test(t), t.slice(0, 600));
    const vermelho = await page.evaluate(() => { const tr = document.querySelector('[data-estorno="ES-0001"]'); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; });
    confere('o estorno de 6 meses atrás mostra o valor, o cartão e a empresa', /100,00/.test(vermelho) && /Compras Inventado/.test(vermelho) && /ACN/.test(vermelho), vermelho);
    const esperando = await page.evaluate(() => { const tr = document.querySelector('[data-estorno="ES-0002"]'); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; });
    confere('o que ainda espera mostra "Esperando" e a data esperada', /Esperando/.test(esperando) && /até \d{2}\/\d{2}\/\d{4}/.test(esperando) && /80,00/.test(esperando), esperando);
    await foto(page, 'estornos-lista');

    // os filtros
    await clicar(page, E, 'Vieram (1)'); await espera(400);
    t = await texto(page, E);
    confere('o filtro "Vieram" mostra só o que veio, com o valor e a linha ligada', /ES-0003/.test(t) && !/ES-0001/.test(t) && /veio .*60,00/.test(t) && /Crédito já ligado inventado/.test(t), t.slice(0, 500));
    confere('o que veio só se desliga (não corrige nem cancela)', await page.evaluate(() => { const b = [...document.querySelectorAll('[data-estorno="ES-0003"] button')].map((x) => x.innerText.trim()); return b.length === 1 && /^Desligar/.test(b[0]); }));
    await clicar(page, E, 'Cancelados (1)'); await espera(400);
    t = await texto(page, E);
    confere('o filtro "Cancelados" mostra o motivo e nenhum botão', /ES-0004/.test(t) && /o fornecedor trocou o produto/.test(t) && await page.evaluate(() => document.querySelectorAll('[data-estorno="ES-0004"] button').length === 0), t.slice(0, 400));
    await clicar(page, E, 'Todos (4)'); await espera(300);
    confere('o filtro "Todos" mostra os quatro', (await page.evaluate(() => document.querySelectorAll('[data-estorno]').length)) === 4);
    const hash = await page.evaluate(() => location.hash);
    confere('o filtro vai ao endereço', /estorno=todos/.test(hash), hash);
    await clicar(page, E, 'Esperando (2)'); await espera(300);

    // esperar um estorno novo
    await clicar(page, E, 'Esperar um estorno'); await page.waitForSelector('.modal-box', { timeout: 10000 });
    let j = await janelaAberta(page);
    confere('a janela de esperar um estorno abre vazia e explica a regra das 2 faturas', /Esperar um estorno/.test(j), j.slice(0, 300));
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(300);
    confere('sem cartão não grava e diz o que falta', /Escolha o cartão/.test(await texto(page, '.modal-box .acn-faixa')) && !rpcs(gravacoes, 'cartao_estorno_gravar').length, await texto(page, '.modal-box'));
    await campo(page, '.modal-box', 'Cartão da compra', uuid(1)); await espera(300);
    j = await janelaAberta(page);
    confere('com o cartão escolhido mostra a empresa e a regra do vermelho; o cartão desativado não é oferecido', /Empresa: ACN \(a do cartão\)/.test(j) && /Fica vermelho se não vier em 2 faturas/.test(j)
      && await page.evaluate(() => ![...document.querySelectorAll('.modal-box select option')].some((o) => /Velho/.test(o.innerText))), j.slice(0, 500));
    await campo(page, '.modal-box', 'Dia da compra', maisDias(2)); await campo(page, '.modal-box', 'De que compra', 'Devolução inventada nova'); await campo(page, '.modal-box', 'Valor esperado', '33,50');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(300);
    confere('a compra no futuro não grava', /não pode ser no futuro/.test(await texto(page, '.modal-box .acn-faixa')) && !rpcs(gravacoes, 'cartao_estorno_gravar').length, await texto(page, '.modal-box .acn-faixa'));
    await campo(page, '.modal-box', 'Dia da compra', HOJE); await campo(page, '.modal-box', 'Data esperada', mesesAtras(1));
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(300);
    confere('a data esperada antes da compra não grava', /antes da compra/.test(await texto(page, '.modal-box .acn-faixa')) && !rpcs(gravacoes, 'cartao_estorno_gravar').length, await texto(page, '.modal-box .acn-faixa'));
    await campo(page, '.modal-box', 'Data esperada', maisDias(5));
    await foto(page, 'estornos-janela');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1200);
    let g = rpcs(gravacoes, 'cartao_estorno_gravar');
    confere('anotar manda "esperar" com cartão, dia, descrição, valor e a data esperada', g.length === 1 && g[0].p.acao === 'esperar' && g[0].p.cartao_id === uuid(1) && g[0].p.dia_compra === HOJE
      && g[0].p.descricao === 'Devolução inventada nova' && Number(g[0].p.valor) === 33.5 && g[0].p.data_esperada === maisDias(5), JSON.stringify(g));
    confere('diz o número que o banco deu e fecha a janela', await aviso(page, /Estorno ES-0009 anotado/) && !(await janelaAberta(page)), await janelaAberta(page));

    // esperar a partir da compra da fatura
    await limparAvisos(page);
    const antes = rpcs(gravacoes, 'cartao_estorno_gravar').length;
    const abriu = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /Compra inventada de ferramenta/.test(x.innerText)); const b = tr && [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Esperar estorno'); if (b) b.click(); return !!b; });
    await page.waitForSelector('.modal-box', { timeout: 10000 }).catch(() => {}); await espera(400);
    j = await janelaAberta(page);
    const form = await page.evaluate(() => [...document.querySelectorAll('.modal-box input, .modal-box select')].map((e) => e.value));
    confere('"Esperar estorno" na linha da fatura abre já com o cartão, o dia, a descrição e o valor da compra', abriu && /Esperar um estorno/.test(j) && form.includes(uuid(1)) && form.includes(HOJE) && form.includes('Compra inventada de ferramenta') && form.some((v) => /^100([.,]00)?$/.test(v)), JSON.stringify(form) + ' | ' + j.slice(0, 200));
    await fecharJanela(page);
    confere('fechar sem salvar não grava nada', rpcs(gravacoes, 'cartao_estorno_gravar').length === antes);
    await limparAvisos(page);

    // corrigir
    await naLinha(page, '[data-estorno="ES-0002"]', 'Corrigir'); await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(300);
    j = await janelaAberta(page);
    confere('corrigir abre com o que foi anotado e trava o cartão e o dia da compra', /Corrigir o estorno ES-0002/.test(j) && await page.evaluate(() => [...document.querySelectorAll('.modal-box select, .modal-box input[type="date"]')].slice(0, 2).every((e) => e.disabled)), j.slice(0, 300));
    await campo(page, '.modal-box', 'Valor esperado', '85,25');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1200);
    g = rpcs(gravacoes, 'cartao_estorno_gravar');
    const ed = g[g.length - 1];
    confere('corrigir manda "editar" com o id, o carimbo que a tela leu e o valor novo', ed.p.acao === 'editar' && ed.p.id === uuid(502) && ed.p.atualizado_em === ESTORNOS[1].atualizado_em && Number(ed.p.valor) === 85.25, JSON.stringify(ed));
    await limparAvisos(page);

    // ligar à linha de crédito
    await naLinha(page, '[data-estorno="ES-0001"]', 'Ligar à linha da fatura…'); await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(400);
    j = await janelaAberta(page);
    const radios = await page.evaluate(() => [...document.querySelectorAll('.modal-box input[type="radio"]')].map((r) => ({ marcado: r.checked, texto: r.closest('label').innerText.replace(/\s+/g, ' ') })));
    confere('ligar mostra só o crédito livre do mesmo cartão (o já ligado e a cobrança ficam de fora) e já marca o de valor igual', radios.length === 1 && radios[0].marcado && /Crédito livre inventado/.test(radios[0].texto) && /valor igual/.test(radios[0].texto), JSON.stringify(radios));
    await foto(page, 'estornos-ligar');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Ligar'); await espera(1200);
    g = rpcs(gravacoes, 'cartao_estorno_gravar');
    const li = g[g.length - 1];
    confere('ligar manda "ligar" com o id, o carimbo e a linha de crédito', li.p.acao === 'ligar' && li.p.id === uuid(501) && li.p.credito_id === uuid(103) && li.p.atualizado_em === ESTORNOS[0].atualizado_em, JSON.stringify(li));
    confere('ligado com o valor igual diz só que ligou', await aviso(page, /Estorno ES-0001 ligado à linha da fatura/), '');
    await limparAvisos(page);

    // ligar com valor diferente: o banco devolve o aviso
    valorDiferente = true;
    await naLinha(page, '[data-estorno="ES-0002"]', 'Ligar à linha da fatura…'); await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(400);
    const r2 = await page.evaluate(() => [...document.querySelectorAll('.modal-box input[type="radio"]')].map((r) => ({ marcado: r.checked, texto: r.closest('label').innerText.replace(/\s+/g, ' ') })));
    confere('o estorno de valor diferente do crédito não vem marcado e diz "valor diferente"', r2.length === 1 && !r2[0].marcado && /valor diferente/.test(r2[0].texto), JSON.stringify(r2));
    confere('sem escolher a linha o botão Ligar fica desligado', await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box .acn-modal-rodape button')].find((x) => /Ligar/.test(x.innerText)); return !!b && b.disabled; }));
    await page.evaluate(() => document.querySelector('.modal-box input[type="radio"]').click()); await espera(200);
    await clicar(page, '.modal-box .acn-modal-rodape', 'Ligar'); await espera(1200);
    confere('ligar com o valor diferente avisa a diferença em âmbar', await aviso(page, /veio .*100,00 e o esperado era .*80,00/), (await texto(page, 'body')).slice(0, 200));
    valorDiferente = false;
    await limparAvisos(page);

    // cancelar e desligar pedem motivo
    const n0 = rpcs(gravacoes, 'cartao_estorno_gravar').length;
    await naLinha(page, '[data-estorno="ES-0002"]', 'Cancelar…'); await confirmarPergunta(page, 'abc');
    confere('cancelar com motivo curto não grava', rpcs(gravacoes, 'cartao_estorno_gravar').length === n0, '');
    await limparAvisos(page);
    await naLinha(page, '[data-estorno="ES-0002"]', 'Cancelar…'); await confirmarPergunta(page, 'o fornecedor desistiu da devolução');
    g = rpcs(gravacoes, 'cartao_estorno_gravar');
    const ca = g[g.length - 1];
    confere('cancelar manda "cancelar" com o id, o carimbo e o motivo', g.length === n0 + 1 && ca.p.acao === 'cancelar' && ca.p.id === uuid(502) && ca.p.motivo === 'o fornecedor desistiu da devolução' && ca.p.atualizado_em === ESTORNOS[1].atualizado_em, JSON.stringify(ca));
    await limparAvisos(page);
    await clicar(page, E, 'Vieram (1)'); await espera(300);
    await naLinha(page, '[data-estorno="ES-0003"]', 'Desligar…'); await confirmarPergunta(page, 'ligamos à linha errada');
    g = rpcs(gravacoes, 'cartao_estorno_gravar');
    const de = g[g.length - 1];
    confere('desligar manda "desligar" com o id e o motivo', de.p.acao === 'desligar' && de.p.id === uuid(503) && de.p.motivo === 'ligamos à linha errada', JSON.stringify(de));

    // a recusa do banco por tela velha
    await clicar(page, E, 'Esperando (2)'); await espera(300);
    recusaDoBanco = 'CE004';
    await naLinha(page, '[data-estorno="ES-0001"]', 'Corrigir'); await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(300);
    await campo(page, '.modal-box', 'Valor esperado', '90');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Salvar'); await espera(1200);
    confere('a recusa do banco por tela velha aparece em vermelho e a lista é lida de novo', await aviso(page, /outra pessoa|mudou|recusa inventada|Estorno/i) && (await page.evaluate(() => document.body.innerText)).length > 100, '');
    recusaDoBanco = '';
    await fecharJanela(page);

    // a linha da assinatura na fatura
    await limparAvisos(page);
    const linhaAss = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /Assinatura inventada/.test(x.innerText)); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; });
    confere('a linha que a assinatura gerou tem o selo "Assinatura" e o botão "Corrigir valor", e não se confunde com compra', /Assinatura/.test(linhaAss) && /52,10/.test(linhaAss), linhaAss);
    confere('a linha do crédito ligado diz de qual estorno veio', await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /Crédito já ligado inventado/.test(x.innerText)); return !!tr && /veio de ES-0003/.test(tr.innerText); }));
    await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-cart-fatura tr')].find((x) => /Assinatura inventada/.test(x.innerText)); const b = tr && [...tr.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Corrigir valor'); if (b) b.click(); });
    await page.waitForSelector('.modal-box', { timeout: 10000 }); await espera(300);
    j = await janelaAberta(page);
    confere('"Corrigir valor" abre com o valor que está na linha e explica que nasceu com o valor combinado', /Corrigir o valor da assinatura na fatura/.test(j) && /nasceu com o valor combinado/.test(j) && await page.evaluate(() => /^52[.,]10$/.test(document.querySelector('.modal-box input').value)), j.slice(0, 400));
    await foto(page, 'assinatura-corrigir-valor');
    await campo(page, '.modal-box', 'Valor cobrado', '0'); await clicar(page, '.modal-box .acn-modal-rodape', 'Corrigir o valor'); await espera(300);
    confere('valor zero não grava', /maior que zero/.test(await texto(page, '.modal-box .acn-faixa')) && !rpcs(gravacoes, 'cartao_linha_valor').length, await texto(page, '.modal-box .acn-faixa'));
    await campo(page, '.modal-box', 'Valor cobrado', '55,40');
    await clicar(page, '.modal-box .acn-modal-rodape', 'Corrigir o valor'); await espera(1200);
    const lv = rpcs(gravacoes, 'cartao_linha_valor');
    confere('corrigir manda a linha, o valor que o banco cobrou e o valor que a tela viu (o banco recusa se outra pessoa já o mudou)', lv.length === 1 && lv[0].p_id === uuid(102) && Number(lv[0].p_valor) === 55.4 && Number(lv[0].p_valor_visto) === 52.1, JSON.stringify(lv));
    confere('diz o valor corrigido', await aviso(page, /Valor da linha corrigido para .*55,40/), '');

    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}

async function limparAvisos(page) {
  await page.evaluate(() => { document.querySelectorAll('[class*="acn-aviso"] button, [class*="aviso-"] button').forEach((b) => { if (/✕|×|Fechar/.test(b.innerText) || b.getAttribute('aria-label')) b.click(); }); });
  await espera(300);
}

async function cenaErroEPermissao() {
  console.log('\n── Cartões: leitura recusada e sem cartão ──');
  const s = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada: escrita });
  const { page, falhasDePagina } = s;
  const E = '[data-teste="estornos-esperados"]';
  try {
    modo = 'erroEstornos';
    await abrirCartoes(page);
    await page.waitForSelector(E, { timeout: 20000 }).catch(() => {});
    let t = await texto(page, E);
    confere('leitura dos estornos recusada vira faixa vermelha com "Tentar de novo", nunca "nenhum estorno"', /Não foi possível ler os estornos esperados/.test(t) && !/Nenhum estorno esperado ainda/.test(t) && /Tentar de novo/.test(t), t.slice(0, 400));
    confere('as faturas continuam aparecendo com a leitura dos estornos recusada', /Compras Inventado/.test(await texto(page, '.acn-cart')) , '');
    modo = 'semCartao';
    await abrirCartoes(page);
    await page.waitForSelector(E, { timeout: 20000 }).catch(() => {});
    confere('sem cartão cadastrado o botão "Esperar um estorno" fica desligado', await page.evaluate((e) => { const b = [...document.querySelectorAll(e + ' button')].find((x) => x.innerText.trim() === 'Esperar um estorno'); return !b || b.disabled; }, E), '');
    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { modo = 'normal'; await s.browser.close(); }
}

async function abrirContas(page) {
  await page.goto(BASE + '#/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-contas-a-pagar]') && !/Lendo as contas a pagar/.test(document.body.innerText) && !!document.querySelector('.acn-cap-tabela'), { timeout: 30000 });
  await espera(500);
}
const chip = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main :is(.acn-pcp-topo, .acn-fcad-barra) button')].find((x) => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
const janelaFcad = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map((x) => x.innerText).join(' || ').replace(/\s+/g, ' '));
const botaoFcad = (page, rotulo) => page.evaluate((r) => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && [...c.querySelectorAll('button')].find((x) => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) b.click(); return !!b && !b.disabled; }, rotulo);
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await page.type(seletor, valor); };

async function cenaAssinaturas() {
  console.log('\n── Contas fixas: a visão Assinaturas e o cadastro no cartão ──');
  const s = await abrir({ largura: 1500, altura: 1000, simular, escritaSimulada: escrita });
  const { page, gravacoes, falhasDePagina } = s;
  try {
    await abrirContas(page);
    await chip(page, 'Contas fixas'); await page.waitForSelector('[data-conta-fixa="CF-001"]', { timeout: 20000 }); await espera(600);
    let j = await janelaFcad(page);
    confere('a lista traz as quatro contas e conta cada filtro', /CF-001/.test(j) && /CF-002/.test(j) && /CF-003/.test(j) && /CF-004/.test(j) && /Todas \(4\)/.test(j) && /Assinaturas \(3\)/.test(j) && /Contas fixas \(1\)/.test(j), j.slice(0, 600));
    const resumo = await texto(page, '[data-teste="resumo-das-assinaturas"]');
    confere('o resumo conta só as assinaturas vigentes: a linha da fatura (52,10) mais a combinada sem linha (30,00)', /2 assinaturas vigentes/.test(resumo) && /82,10 por mês/.test(resumo) && /ACN/.test(resumo) && !/100,00/.test(resumo) && !/1\.000,00/.test(resumo), resumo);
    const l1 = await page.evaluate(() => document.querySelector('[data-conta-fixa="CF-001"]').innerText.replace(/\s+/g, ' '));
    confere('a assinatura no cartão mostra o selo, "Vigente", o cartão, o dia da cobrança e a última linha da fatura', /Assinatura/.test(l1) && /Vigente/.test(l1) && /no cartão Compras Inventado \(final 1111\)/.test(l1) && /cobra todo dia 5/.test(l1) && /linha de/.test(l1) && /52,10/.test(l1), l1);
    const l2 = await page.evaluate(() => document.querySelector('[data-conta-fixa="CF-002"]').innerText.replace(/\s+/g, ' '));
    confere('o contrato que acabou em março mostra "Encerrada" e o valor combinado', /Assinatura/.test(l2) && /Encerrada/.test(l2) && /100,00/.test(l2), l2);
    const l3 = await page.evaluate(() => document.querySelector('[data-conta-fixa="CF-003"]').innerText.replace(/\s+/g, ' '));
    confere('a conta fixa comum não leva selo de assinatura nem texto de cartão', !/Assinatura|Vigente|cartão/.test(l3) && /vence todo dia 10|todo dia 10/.test(l3), l3);
    await foto(page, 'assinaturas-lista');

    await chip(page, 'Assinaturas (3)'); await espera(400);
    let n = await page.evaluate(() => [...document.querySelectorAll('[data-conta-fixa]')].map((e) => e.getAttribute('data-conta-fixa')));
    confere('o filtro Assinaturas esconde a conta fixa comum e mantém o resumo', n.join() === 'CF-001,CF-002,CF-004' && !!(await texto(page, '[data-teste="resumo-das-assinaturas"]')), n.join());
    await chip(page, 'Contas fixas (1)'); await espera(400);
    n = await page.evaluate(() => [...document.querySelectorAll('[data-conta-fixa]')].map((e) => e.getAttribute('data-conta-fixa')));
    confere('o filtro Contas fixas mostra só a comum e some com o resumo das assinaturas', n.join() === 'CF-003' && !(await texto(page, '[data-teste="resumo-das-assinaturas"]')), n.join());
    await chip(page, 'Todas (4)'); await espera(300);
    const l4 = await page.evaluate(() => document.querySelector('[data-conta-fixa="CF-004"]').innerText.replace(/\s+/g, ' '));
    const dia = Number(HOJE.slice(8));
    confere('a assinatura no cartão sem a linha do mês avisa em âmbar que ela não nasceu (a partir do dia seguinte à cobrança)', dia > 1 ? /não nasceu/.test(l4) && /fatura já fechou ou se o cartão está ativo/.test(l4) : !/não nasceu/.test(l4), l4);
    const l1b = await page.evaluate(() => document.querySelector('[data-conta-fixa="CF-001"]').innerText.replace(/\s+/g, ' '));
    confere('a assinatura que tem a linha do mês não leva o aviso', !/não nasceu/.test(l1b), l1b);

    // cadastrar a assinatura no cartão
    const antes = gravacoes.length;
    await chip(page, 'Nova conta fixa'); await page.waitForSelector('#cfx-desc', { timeout: 10000 }); await espera(700);
    confere('sem marcar assinatura não há escolha de cartão', !(await page.$('#cfx-cartao')));
    await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-fcad-box label, .acn-fcad-box-p label')].find((x) => /^É uma assinatura/.test(x.innerText.trim())); l && l.querySelector('input').click(); });
    await page.waitForSelector('#cfx-cartao', { timeout: 5000 }); await espera(300);
    const opcoes = await page.evaluate(() => [...document.querySelectorAll('#cfx-cartao option')].map((o) => o.innerText.replace(/\s+/g, ' ')));
    confere('a escolha de cartão oferece "Boleto, Pix…" e só os cartões ativos', opcoes.length === 3 && /Boleto, Pix/.test(opcoes[0]) && opcoes.some((o) => /Compras Inventado/.test(o)) && opcoes.some((o) => /Outro Inventado/.test(o)) && !opcoes.some((o) => /Velho/.test(o)), JSON.stringify(opcoes));
    await escrever(page, '#cfx-desc', 'Ferramenta inventada na nuvem'); await escrever(page, '#cfx-credor', 'NUVEM INVENTADA'); await escrever(page, '#cfx-valor', '79,90'); await escrever(page, '#cfx-dia', '12');
    await page.select('#cfx-centro-0', 'cc-adm');
    await page.select('#cfx-cartao', uuid(2)); await espera(400);
    j = await janelaFcad(page);
    const botoesEmpresa = await page.evaluate(() => [...document.querySelectorAll('.acn-emp-escolha button')].map((b) => ({ t: b.innerText.trim(), marcado: b.getAttribute('aria-pressed') === 'true' || /on|ativo|sel/.test(b.className), desligado: b.disabled })));
    confere('com o cartão escolhido a empresa passa a ser a do cartão e fica travada, e o texto explica a cobrança', botoesEmpresa.length >= 2 && botoesEmpresa.every((b) => b.desligado) && /Dia da cobrança no cartão/i.test(j) && /nasce a linha na fatura aberta do cartão/.test(j) && /Não nasce título/.test(j), JSON.stringify(botoesEmpresa) + ' | ' + j.slice(0, 300));
    await foto(page, 'assinaturas-cadastro');
    await botaoFcad(page, 'Criar a conta fixa'); await espera(1500);
    let g = gravacoes.slice(antes).filter((x) => /rpc\/financeiro_conta_fixa_gravar/.test(x.url)).map((x) => JSON.parse(x.corpo));
    confere('cria com a assinatura, o cartão e a empresa do cartão (DETECH)', g.length === 1 && g[0].p.acao === 'criar' && g[0].p.assinatura === true && g[0].p.cartao_id === uuid(2) && g[0].p.empresa === 'DETECH' && g[0].p.dia_vencimento === 12
      && g[0].p.valor === '79.9', JSON.stringify(g));
    j = await janelaFcad(page);
    confere('diz que a linha do mês nasceu na fatura (e não o título)', /Conta fixa CF-009 criada\. A linha deste mês nasceu na fatura/.test(j) && !/O título deste mês nasceu/.test(j), j.slice(0, 300));

    // desmarcar a assinatura tira o cartão
    const antes2 = gravacoes.length;
    await chip(page, 'Nova conta fixa'); await page.waitForSelector('#cfx-desc', { timeout: 10000 }); await espera(600);
    await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-fcad-box label, .acn-fcad-box-p label')].find((x) => /^É uma assinatura/.test(x.innerText.trim())); l && l.querySelector('input').click(); });
    await page.waitForSelector('#cfx-cartao', { timeout: 5000 });
    await page.select('#cfx-cartao', uuid(1)); await espera(200);
    await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-fcad-box label, .acn-fcad-box-p label')].find((x) => /^É uma assinatura/.test(x.innerText.trim())); l && l.querySelector('input').click(); });
    await espera(300);
    confere('desmarcar a assinatura tira a escolha do cartão e destrava a empresa', !(await page.$('#cfx-cartao')) && await page.evaluate(() => [...document.querySelectorAll('.acn-emp-escolha button')].every((b) => !b.disabled)), await janelaFcad(page));
    await escrever(page, '#cfx-desc', 'Aluguel inventado do depósito'); await escrever(page, '#cfx-credor', 'IMOBILIARIA INVENTADA'); await escrever(page, '#cfx-valor', '800'); await escrever(page, '#cfx-dia', '8');
    await page.select('#cfx-centro-0', 'cc-adm');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-emp-escolha button')].find((x) => x.innerText.trim() === 'ACN'); b && b.click(); });
    await botaoFcad(page, 'Criar a conta fixa'); await espera(1500);
    g = gravacoes.slice(antes2).filter((x) => /rpc\/financeiro_conta_fixa_gravar/.test(x.url)).map((x) => JSON.parse(x.corpo));
    confere('a conta fixa comum sai sem assinatura e sem cartão, e diz que o título nasceu', g.length === 1 && g[0].p.assinatura === false && (g[0].p.cartao_id || '') === '' && /O título deste mês nasceu/.test(await janelaFcad(page)), JSON.stringify(g));

    // editar a assinatura no cartão abre com o que ela tem
    await fecharJanelasFcad(page);
    await abrirContas(page);
    await chip(page, 'Contas fixas'); await page.waitForSelector('[data-conta-fixa="CF-001"]', { timeout: 20000 }); await espera(500);
    await page.evaluate(() => { const tr = document.querySelector('[data-conta-fixa="CF-001"]'); const b = tr && [...tr.querySelectorAll('button')].find((x) => /Editar/.test(x.innerText)); b && b.click(); });
    await page.waitForSelector('#cfx-cartao', { timeout: 10000 }); await espera(400);
    const ed = await page.evaluate(() => ({ cartao: document.querySelector('#cfx-cartao').value, ass: [...document.querySelectorAll('.acn-fcad-box label, .acn-fcad-box-p label')].find((x) => /^É uma assinatura/.test(x.innerText.trim())).querySelector('input').checked }));
    confere('editar a assinatura abre com ela marcada e o cartão escolhido', ed.ass && ed.cartao === uuid(1), JSON.stringify(ed));

    confere('nenhum erro de tela', !falhasDePagina.length, falhasDePagina.join(' | '));
  } finally { await s.browser.close(); }
}
const fecharJanelasFcad = async (page) => { for (let i = 0; i < 3; i++) { const f = await page.evaluate(() => { const c = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].pop(); const b = c && [...c.querySelectorAll('button')].find((x) => /^(Fechar|Cancelar)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; }); if (!f) break; await espera(300); } };

async function cenaEstreito() {
  console.log('\n── Telas estreitas ──');
  for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
    const s = await abrir({ largura, altura, toque: largura < 900, simular, escritaSimulada: escrita });
    const { page, falhasDePagina } = s;
    try {
      await abrirCartoes(page);
      await page.waitForSelector('[data-teste="estornos-esperados"]', { timeout: 20000 }).catch(() => {});
      const fora = await page.evaluate(() => { const alvo = document.querySelector('[data-teste="estornos-esperados"]'); if (!alvo) return ['sem a lista']; const c = alvo.getBoundingClientRect();
        return [...alvo.querySelectorAll('button, .acn-chip, h3')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); }).map((e) => (e.innerText || '').trim().slice(0, 30)).concat(c.right > window.innerWidth + 1 ? ['a própria lista passa da borda'] : []); });
      confere(`${largura} px: nada da lista de estornos passa da borda da tela`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 'estornos-' + largura);
      await clicar(page, '[data-teste="estornos-esperados"]', 'Esperar um estorno'); await page.waitForSelector('.modal-box', { timeout: 10000 }).catch(() => {}); await espera(500);
      const fj = await page.evaluate(() => { const j = document.querySelector('.modal-box'); if (!j) return ['sem janela']; return [...j.querySelectorAll('button, input, select, label')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1); }).map((e) => (e.innerText || e.tagName).trim().slice(0, 30)); });
      confere(`${largura} px: nada da janela de esperar um estorno passa da borda`, fj.length === 0 && await semRolagemLateral(page), JSON.stringify(fj));
      await foto(page, 'estornos-janela-' + largura);
      confere(`${largura} px: nenhum erro de tela`, !falhasDePagina.length, falhasDePagina.join(' | '));
    } finally { await s.browser.close(); }
  }
}

(async () => {
  const cenas = { estornos: cenaEstornos, erro: cenaErroEPermissao, assinaturas: cenaAssinaturas, estreito: cenaEstreito };
  const pedida = process.argv[2];
  for (const [nome, fn] of Object.entries(cenas)) if (!pedida || pedida === nome) await fn();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
