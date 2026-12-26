// Testa a moldura do Financeiro e a aba Centros de custo no visual novo (etapa 20, primeira fatia), com um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_financeiro_centros_vn.cjs     SO=lista|tabela|janelas|…|layout-pc   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./financeiro_dados_inventados.cjs'), { medir } = require('./medir.cjs'), { C } = D;
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ate = async (f, ms = 6000) => { const fim = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > fim) return x; await espera(120); } };
const clicar = async (p, s, t, ms = 400) => {
  const ok = await ate(() => p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V));
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v, ms = 200) => { await p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); const proto = Object.getPrototypeOf(i); Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v); await espera(ms); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'fin-' + n + '.png') }) : null);
async function abrirEm(rota, o = {}) {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDosCadastros: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-fin .acn-vn-item, .acn-fin table, .acn-fin .acn-faixa, .acn-fin .acn-empty', { timeout: 60000 }); await espera(700);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(400); }
  return { ...t, p, b };
}
const J = '.acn-vn-janela ', ITEM = '.acn-vn-item-abrir', DET = '.acn-vn-detalhe ', TOPO = '.acn-pcp-topo ', VISAO = '.acn-fin .acn-vn-visao button', ABA = '.acn-fin [role=tab]';
const naUltima = (p, s) => p.evaluate((q, v) => { const j = [...document.querySelectorAll('.acn-vn-janela')].filter(eval(v)).pop(); return j ? [...j.querySelectorAll(q)].map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')) : []; }, s, V);
const clicarNaUltima = async (p, t, ms = 500) => { const ok = await ate(() => p.evaluate((q, v) => { const j = [...document.querySelectorAll('.acn-vn-janela')].filter(eval(v)).pop(); const e = j && [...j.querySelectorAll('button')].find(b => [b.innerText.trim(), b.getAttribute('aria-label') || ''].some(x => x.replace(/\s+/g, ' ').startsWith(q))); if (!e || e.disabled) return false; e.click(); return true; }, t, V)); if (!ok) throw new Error(`na janela, sem ${t}: ${(await naUltima(p, 'button')).join(' | ')}`); await espera(ms); };
const item = async (p, t) => { if (!await ate(() => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); e?.click(); return !!e; }, ITEM, t))) throw new Error('sem ' + t); await espera(700); };
const sim = async (p, ms = 900) => { await ate(() => p.$('.acn-dialogo')); const b = (await textos(p, '.acn-dialogo button')).find(x => !/^(Cancelar|Não|Voltar|Continuar|Fechar)/.test(x)); await clicar(p, '.acn-dialogo button', b, ms); };
const hash = p => p.evaluate(() => location.hash), de = (b, tab, m) => b.gravacoes.filter(g => g.tab === tab && (!m || g.metodo === m));
const cena = async (rota, o, fazer) => { const t = await abrirEm(rota, o); try { await fazer(t.p, t.b, t); confere(rota + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); } finally { await t.browser.close(); } };
const avisos = async p => (await lerAlertas(p)).join(' | ') + ' ' + await texto(p, '.acn-aviso');
const linhas = p => textos(p, ITEM), janelas = p => p.$$eval('.acn-vn-janela', l => l.length);

const NOMES = 'Pendências|Contas a pagar|Contas a receber|Fluxo de caixa|Por empresa|Pagamentos de terceiros|Centros de custo|Conciliação bancária|Cartões|Mercado Livre|Tarefas|Custo por OP|Notas de entrada|Veículos|Demandas';
const abas = () => cena('financeiro', {}, async p => {
  confere('abas: as quinze, na ordem de sempre', (await textos(p, ABA)).map(x => x.replace(/ \d+$/, '')).join('|') === NOMES, await textos(p, ABA));
  for (const [rotulo, rota] of [['Pendências', 'pendencias'], ['Contas a pagar', 'contas-a-pagar'], ['Contas a receber', 'contas-a-receber'], ['Fluxo de caixa', 'fluxo-de-caixa'], ['Por empresa', 'por-empresa'], ['Pagamentos de terceiros', 'pagamentos'], ['Conciliação bancária', 'conciliacao'], ['Cartões', 'cartoes'], ['Mercado Livre', 'mercado-livre'], ['Tarefas', 'kanban'], ['Custo por OP', 'custoop'], ['Notas de entrada', 'entrada'], ['Veículos', 'veiculos'], ['Demandas', 'demandas']]) {
    await clicar(p, ABA, rotulo, 700); const corpo = await ate(async () => { const t = await texto(p, '.acn-vn-conteudo'); return t.length > 20 && t; }, 9000);
    confere(`abas: ${rotulo} abre com endereço e conteúdo`, (await hash(p)).startsWith('#/financeiro/' + rota) && !!corpo && !/Não foi possível abrir esta tela/.test(corpo), [await hash(p), String(corpo).slice(0, 80)]);
  }
  await clicar(p, '.acn-fin button', 'Abrir Pagamentos de terceiros'); confere('abas: o recado das Demandas leva aos Pagamentos', /pagamentos/.test(await hash(p)));
});
const semPermissao = () => cena('financeiro', { usuario: D.SEM_ADMIN }, async p => {
  const l = (await textos(p, ABA)).map(x => x.replace(/ \d+$/, '')).join('|');
  confere('sem ver valores: as abas de dinheiro não aparecem', l === 'Pendências|Pagamentos de terceiros|Centros de custo|Cartões|Mercado Livre|Tarefas|Custo por OP|Notas de entrada|Veículos|Demandas', l);
  confere('quem não é da gestão: sem Gerenciar Centros', !(await textos(p, TOPO + 'button')).some(x => /Gerenciar/.test(x)));
  await item(p, 'ADMINISTRATIVO'); await espera(500);
  const bot = await textos(p, DET + 'button'); confere('quem não é da gestão: sem Editar nos lançamentos', !bot.some(x => x === 'Editar'), bot);
  confere('quem não é da gestão: Enviar resumo desligado', await p.$$eval(DET + 'button', l => l.find(x => /Enviar resumo/.test(x.innerText))?.disabled === true));
  await clicar(p, TOPO + 'button', 'Fechamento do mês'); confere('quem não é da gestão: vê o fechamento e não fecha', /Só Admin e gerentes fecham o mês/.test(await texto(p, J)) && await p.$$eval(J + 'td button', l => l.length === 12 && l.every(b => b.disabled)));
});
const lista = () => cena('financeiro', {}, async (p, b, t) => {
  let l = await linhas(p); confere('lista: abre na Lista, com os centros e o sem centro', (await textos(p, VISAO)).join('|') === 'Lista|Tabela' && l.length === 5, l); await foto(p, 'lista');
  confere('lista: o pai soma o filho', /^PROD-001 R\$ 1\.960,00 PRODUCAO INVENTADA 6 lançamento\(s\) · 1 recebida\(s\) · 1 pendente\(s\)/.test(l.find(x => /^PROD-001 /.test(x)) || ''), l);
  confere('lista: o filho mostra a cadeia', l.some(x => /^PROD-001 > PROD-001\.01 R\$ 1\.040,00 PINTURA/.test(x)), l); confere('lista: os sem centro têm selo', l.filter(x => /Sem centro/i.test(x)).length === 2, l);
  const meio = await texto(p, '.acn-pcp-inicio'); confere('lista: os números e o gráfico no meio', /Total gasto ?R\$ 2\.650,00/.test(meio) && /Centros ativos ?4/.test(meio) && /Recebidas ?1/.test(meio) && /Pendentes ?1/.test(meio) && /Despesas por centro/i.test(meio), meio);
  confere('lista: a faixa das compras sem centro', /2 compra\(s\) sem centro/.test(await texto(p, '.acn-pcp-faixas')));
  const antes = b.lidas.filter(u => /centro_custo_despesas/.test(u)).length;
  await item(p, 'ADMINISTRATIVO'); let d = await ate(async () => { const x = await texto(p, DET); return /Orçado/.test(x) && x; }) || await texto(p, DET); await foto(p, 'centro');
  confere('ficha: orçado, realizado, comprometido e saldo com a conta a pagar', /Orçado ?R\$ 100,00/.test(d) && /Realizado ?R\$ 140,00/.test(d) && /Comprometido ?R\$ 70,00/.test(d) && /Saldo ?-R\$ 110,00/.test(d), d);
  confere('ficha: o estouro avisa em vermelho', /passou do orçamento/.test(await texto(p, DET + '[role=alert]')), await texto(p, DET + '[role=alert]'));
  confere('ficha: os quadros do painel', ['Comparativo', 'Mês a mês', 'Por fornecedor', 'Por categoria', 'Custo por OP', 'Últimos lançamentos'].every(x => d.toLowerCase().includes(x.toLowerCase())), d.slice(0, 500));
  confere('ficha: os lançamentos com os selos', /Internet inventada/.test(d) && /Conta paga/i.test(d) && /pela conta a pagar/.test(d) && /Despesa avulsa/i.test(d));
  await item(p, 'PRODUCAO'); d = await ate(async () => { const x = await texto(p, DET); return /Filhos deste centro/i.test(x) && x; });
  confere('ficha: trocar de centro não relê tudo', b.lidas.filter(u => /centro_custo_despesas/.test(u)).length === antes + 1, [antes, b.lidas.filter(u => /centro_custo_despesas/.test(u)).length]);
  confere('ficha: o contrato mostra o pago e as parcelas', /Pago R\$ 300,00 de R\$ 900,00 \(33%\)/.test(d) && /1 de 3 parcelas/.test(d), d.slice(0, 900)); confere('ficha: responsável e empresa', /Pessoa Responsavel/.test(d) && /ACN/.test(d));
  await clicar(p, DET + 'button', 'Abrir o painel de PROD-001.01', 900); d = await texto(p, DET); confere('ficha: abre o filho e volta', /PINTURA INVENTADA/.test(d) && /Voltar para PROD-001/.test(d) && /OC-9999-0001/.test(d), d.slice(0, 300));
  confere('ficha: a OC se imprime', (await textos(p, DET + 'button')).includes('Imprimir Ordem de Compra')); await clicar(p, DET + 'button', 'Voltar para PROD-001', 700); confere('ficha: voltou ao pai', /^PROD-001$/.test((await textos(p, DET + 'h1'))[0]));
  await p.select('select[aria-label="Mês do painel"]', '1'); await espera(400); confere('ficha: trocar o mês do painel', /Janeiro de/.test(await texto(p, DET))); await clicar(p, ITEM, '', 700); confere('ficha: escolher o mês não pergunta ao sair', !await p.$('.acn-dialogo'));
  await item(p, '(Sem Centro)'); d = await texto(p, DET); confere('sem centro: mostra as compras', /PC-90104/.test(d) && /não entram no painel/.test(d), d);
  await p.select('select[aria-label="Etapa da compra"]', 'Recebido'); await espera(500); confere('filtro: a etapa vai ao endereço e a ficha aberta fica', /etapa=Recebido/.test(await hash(p)) && /não tem mais compra/.test(await texto(p, DET)), await hash(p)); await p.select('select[aria-label="Etapa da compra"]', '');
  await clicar(p, TOPO + '.acn-chips button', 'Pagamento das compras', 600); d = await texto(p, '.acn-vn-conteudo'); await foto(p, 'pagamento');
  confere('pagamento: a lista de consulta com as três situações', /Pago pelos títulos em/.test(d) && /NF 4321 · pago em/.test(d) && /Pague pelos títulos/.test(d) && /só para consulta/.test(d), d);
  await p.select('select[aria-label="Situação do faturamento"]', 'liberado'); await espera(300); confere('pagamento: o filtro', (await p.$$('[data-faturamento-compras] tbody tr')).length === 1); await clicar(p, '[data-faturamento-compras] button', 'Abrir as Contas a pagar', 700); confere('pagamento: leva às Contas a pagar', /contas-a-pagar/.test(await hash(p)));
  confere('lista: nada gravado', !b.gravacoes.filter(g => !/vist|entity|visualiz|centros_custo_alertas|mencoes/.test(g.tab)).length, b.gravacoes.map(g => g.tab)); confere('lista: sem página quebrada', !t.falhasDePagina.length, t.falhasDePagina);
});
const tabela = () => cena('financeiro?ver=tabela', {}, async p => {
  const c = (await textos(p, '.acn-fin .acn-pcp-bloco th')).join('|').toUpperCase(); confere('tabela: as colunas de sempre', /^CENTRO DE CUSTO\|QTD\. COMPRAS\|TOTAL GASTO\|RECEBIDAS\|PENDENTES\|VER\|OC\|Nº PEDIDO\|FORNECEDOR\|CENTRO DE CUSTO\|VALOR\|STATUS\|AÇÃO$/.test(c), c); await foto(p, 'tabela');
  const t = await texto(p, '.acn-vn-conteudo'); confere('tabela: números, gráfico, total e pagamento', /TOTAL GERAL 10 R\$ 2\.650,00/.test(t) && /Total gasto/.test(t) && /Despesas por Centro/i.test(t) && /Faturamento de Compras/i.test(t), t.slice(0, 900));
  await clicar(p, '.acn-fin-linha', 'PROD-001 —', 900); confere('tabela: a linha abre o painel', /Mês a mês/i.test(await texto(p, J)) && (await naUltima(p, '.acn-modal-rodape button')).join('|') === 'Fechar|Ver compras e despesas|Exportar para Excel|Enviar resumo', await naUltima(p, '.acn-modal-rodape button')); await foto(p, 'painel');
  await clicarNaUltima(p, 'Ver compras e despesas', 700); confere('tabela: do painel às compras', /Compras — PROD-001/.test(await texto(p, J)) && await janelas(p) === 1); await foto(p, 'compras'); await clicarNaUltima(p, 'Fechar');
  await clicar(p, '.acn-fin-linha button', 'Ver', 600); confere('tabela: Ver abre as compras', /lançamento\(s\) · Total/.test(await texto(p, J))); await p.keyboard.press('Escape'); await espera(200); if (await janelas(p)) await clicarNaUltima(p, 'Fechar');
  await p.focus('.acn-fin-linha'); await p.keyboard.press('Enter'); await espera(700); confere('tabela: a linha também abre pelo teclado', await janelas(p) === 1);
});
const gravar = () => cena('financeiro', {}, async (p, b) => {
  await item(p, 'PRODUCAO'); await ate(async () => /Filhos deste/i.test(await texto(p, DET)));
  await clicar(p, DET + 'button', '+ Medição', 900); let t = await texto(p, J); confere('medição: diz o já pago e sugere a parcela', /Já pago: R\$ 300,00/.test(t) && /Parcela 2 de 3 — sugestão: R\$ 300,00/.test(t) && await p.$eval('#mm-valor', e => e.value) === '300,00', t); await foto(p, 'medicao');
  await por(p, '#mm-valor', '700,00'); confere('medição: avisa o excedente', /ultrapassa o valor total negociado em R\$ 100,00/.test(await texto(p, J))); await por(p, '#mm-valor', '300,00'); await clicarNaUltima(p, 'Lançar Medição', 1300);
  let g = de(b, 'centro_custo_despesas', 'POST')[0]?.corpo?.[0]; confere('medição: grava a parcela no centro', g && g.valor === 300 && g.despesa_pai_id === C(202) && g.descricao === 'Parcela 2/3 — Reforma inventada' && g.empresa === 'ACN', g);
  t = await ate(async () => { const x = await texto(p, DET); return /2 de 3 parcelas/.test(x) && x; }); confere('medição: a ficha ao lado acompanha', !!t && /Pago R\$ 600,00/.test(t) && await janelas(p) === 0, String(t).slice(0, 300));
  await p.evaluate(() => [...document.querySelectorAll('.acn-vn-detalhe tr')].find(r => /Lona inventada/.test(r.innerText)).querySelector('button').click()); await espera(800); t = await texto(p, J); await foto(p, 'editar');
  confere('editar: os botões e os campos', (await naUltima(p, '.acn-modal-rodape button')).join('|') === 'Salvar|Cancelar|Excluir' && /À Vista/.test(t) && /Comprovante/.test(t) && /Lançado por Pessoa do Financeiro/.test(t), await naUltima(p, '.acn-modal-rodape button'));
  await por(p, '#el-desc', 'Lona corrigida'); await por(p, '#el-valor', '150,00'); await clicarNaUltima(p, 'Salvar', 1300); g = de(b, 'centro_custo_despesas', 'PATCH')[0]?.corpo; confere('editar: grava só o que mudou', g && g.descricao === 'Lona corrigida' && g.valor === 150 && !('categoria_id' in g), g);
  confere('editar: a lista e a ficha acompanham', await ate(async () => /Lona corrigida/.test(await texto(p, DET))) && (await linhas(p)).some(x => /^PROD-001 R\$ 2\.290,00/.test(x)), await linhas(p));
  await p.evaluate(() => [...document.querySelectorAll('.acn-vn-detalhe tr')].find(r => /PC-90102/.test(r.innerText)).querySelector('button').click()); await espera(800); confere('pedido: a janela de corrigir', /Editar pedido de compra — PC-90102/.test(await texto(p, J)) && /são alterados no módulo de Compras/.test(await texto(p, J)));
  await por(p, '#ep-desc', 'Material corrigido'); await clicarNaUltima(p, 'Salvar', 1200); g = de(b, 'pcp_pedidos_compra', 'PATCH')[0]?.corpo; confere('pedido: grava sem mexer na data', g && g.descricao_material === 'Material corrigido' && !('data_solicitacao' in g), g);
  await p.evaluate(() => [...document.querySelectorAll('.acn-vn-detalhe tr')].find(r => /Rateada/.test(r.innerText)).querySelector('button').click()); await espera(900); confere('rateio: diz as partes e oferece excluir tudo', /é uma parte de um rateio/.test(await texto(p, J)) && (await naUltima(p, '.acn-modal-rodape button')).join('|') === 'Salvar|Cancelar|Excluir o rateio todo|Excluir', await naUltima(p, '.acn-modal-rodape button'));
  await clicarNaUltima(p, 'Excluir o rateio', 500); confere('rateio: pergunta com o total', /2 parte\(s\), R\$ 100,00 no total/.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo')); await sim(p, 1300); confere('rateio: apaga pelo grupo', de(b, 'centro_custo_despesas', 'DELETE').some(x => x.url.includes('rateio_grupo_id=eq.' + C(888))), de(b, 'centro_custo_despesas', 'DELETE'));
  await clicar(p, DET + 'button', 'Enviar resumo', 600); confere('resumo: pergunta para quem vai', /para Pessoa Responsavel \(responsavel@teste\.invalid\)/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar'); confere('resumo: cancelar não envia', !b.gravacoes.some(g => /send-email/.test(g.url || g.tab)));
});
const semCentro = () => cena('financeiro', {}, async (p, b) => {
  await clicar(p, '.acn-pcp-faixas button', 'Corrigir', 900); let t = await texto(p, J); await foto(p, 'sem-centro');
  confere('sem centro: a lista, com a sugestão pelo texto', /2 compra\(s\) sem centro · 1 com centro/.test(t) && /sugerido pelo texto/i.test(t) && (await naUltima(p, '.acn-modal-rodape button')).join('|') === 'Conferir e gravar (1)|Fechar', await naUltima(p, '.acn-modal-rodape button'));
  await p.click('input[aria-label="Marcar PC-90104"]'); await p.select('select[aria-label="Centro para as compras marcadas"]', C(2)); await espera(200); await clicarNaUltima(p, 'Aplicar às marcadas (1)', 300); await clicarNaUltima(p, 'Conferir e gravar (2)', 700);
  t = await texto(p, '.acn-dialogo'); confere('sem centro: a conferência mostra cada uma', /PC-90103 → ADM-001/.test(t) && /PC-90104 → PROD-001\.01/.test(t), t); await sim(p, 1500);
  const g = de(b, 'aplicar_centro_em_compras')[0]?.corpo; confere('sem centro: grava pela função', g?.p_itens?.length === 2 && g.p_itens.some(i => i.pedido_id === C(104) && i.centro_id === C(2)), g); confere('sem centro: a lista esvazia', /Nenhuma compra sem centro/.test(await texto(p, J))); await clicarNaUltima(p, 'Fechar', 700); confere('sem centro: a faixa some', !/sem centro/.test(await texto(p, '.acn-pcp-faixas')));
});
const gerenciar = () => cena('financeiro', {}, async (p, b) => {
  await clicar(p, TOPO + 'button', 'Gerenciar Centros', 1100); let t = await texto(p, J); await foto(p, 'gerenciar'); confere('gerenciar: a árvore e as regras', /PROD-001\.01/.test(t) && /Exigir o centro de custo/.test(t) && /Compras sem centro \(\d\)/.test(t) && !/DESATIVADO/.test(t), t.slice(0, 700));
  await clicarNaUltima(p, 'Novo centro de custo', 700); await por(p, '#cc-sigla', 'ADM'); confere('novo centro: sugere o código', await p.$eval('#cc-codigo', e => e.value) === 'ADM-010', await p.$eval('#cc-codigo', e => e.value)); await por(p, '#cc-nome', 'NOVO INVENTADO');
  await por(p, 'input[aria-label="Valor anual para dividir igual"]', '1200,00'); await clicarNaUltima(p, 'Dividir igual', 300); t = await texto(p, J); confere('novo centro: divide o orçamento', /Total de \d+: R\$ 1\.200,00/.test(t)); await foto(p, 'ficha');
  await p.evaluate(() => { const f = [...document.querySelectorAll('.modal-overlay')].pop(); for (const e of ['mousedown', 'mouseup', 'click']) f.dispatchEvent(new MouseEvent(e, { bubbles: true, clientX: 3, clientY: 3 })); }); await espera(500); t = await texto(p, '.acn-dialogo'); confere('novo centro: clicar fora pergunta', /Salvar e fechar/.test(t) && /Continuar/.test(t), t); await clicar(p, '.acn-dialogo button', 'Continuar');
  await clicarNaUltima(p, 'Salvar', 1300); const g = de(b, 'centros_custo', 'POST')[0]?.corpo, o = de(b, 'centros_custo_orcamento', 'POST')[0]?.corpo; confere('novo centro: grava o centro e os 12 meses', (g?.[0] || g)?.codigo === 'ADM-010' && o?.length === 12 && o[0].valor === 100, [g, o?.length]); confere('novo centro: volta à lista de centros', await janelas(p) === 1);
  await clicarNaUltima(p, 'Tipos de centro', 600); confere('tipos: a janela', /Tipos de centro de custo/.test(await texto(p, J)) && (await naUltima(p, 'input')).length === 3); await foto(p, 'tipos'); await clicarNaUltima(p, 'Fechar');
  await clicarNaUltima(p, 'Lançar despesa avulsa no centro ADM-001', 700); await clicarNaUltima(p, 'Lançar despesa', 300); confere('despesa: sem valor não grava', /Informe um valor válido/.test(await texto(p, J)) && !de(b, 'centro_custo_despesas', 'POST').length); await por(p, '#dp-valor', '100,00'); await por(p, '#dp-desc', 'Despesa rateada');
  await p.evaluate(() => [...document.querySelectorAll('.acn-cc-desp input[type=checkbox]')].pop().click()); await espera(300); await p.select('select[aria-label="Centro da parte 2"]', C(2)); await espera(300); t = await texto(p, J); confere('despesa: a prévia do rateio', /R\$ 60,00/.test(t) && /R\$ 40,00/.test(t) && /Soma: 100% ✓/.test(t)); await foto(p, 'despesa');
  await clicarNaUltima(p, 'Lançar despesa', 1300); const d = de(b, 'centro_custo_despesas', 'POST')[0]?.corpo; confere('despesa: grava as duas partes, da empresa do centro', d?.length === 2 && d[0].valor === 60 && d[1].valor === 40 && d.every(x => x.empresa === 'DETECH') && d[0].rateio_grupo_id === d[1].rateio_grupo_id, d);
  await clicarNaUltima(p, 'Abrir o painel do centro ADM-001', 1000); confere('gerenciar: o painel do centro', /Mês a mês/i.test(await texto(p, J))); await clicarNaUltima(p, 'Fechar'); await clicarNaUltima(p, 'Fechar', 900); confere('gerenciar: fechou', await janelas(p) === 0);
});
const fechamento = () => cena('financeiro', { dados: { fechado: true } }, async (p, b) => {
  confere('mês fechado: a faixa diz quem fechou', await ate(async () => /está fechado \(por Pessoa que Fechou/.test(await texto(p, '.acn-pcp-faixas'))), await texto(p, '.acn-pcp-faixas'));
  await item(p, 'PRODUCAO'); await ate(async () => /Mês fechado/i.test(await texto(p, DET))); confere('mês fechado: o selo na ficha', /Mês fechado/i.test(await texto(p, DET)));
  await p.evaluate(() => [...document.querySelectorAll('.acn-vn-detalhe tr')].find(r => /Lona inventada/.test(r.innerText)).querySelector('button').click()); await espera(900); confere('mês fechado: Salvar e Excluir desligados', await p.$$eval(J + '.acn-modal-rodape button', l => l.filter(b => b.disabled).map(b => b.innerText.trim()).join('|')) === 'Salvar|Excluir'); await clicarNaUltima(p, 'Cancelar');
  await clicar(p, TOPO + 'button', 'Fechamento do mês', 800); let t = await texto(p, J); await foto(p, 'fechamento'); confere('fechamento: os doze meses e a reabertura', (await p.$$(J + 'tbody tr')).length === 13 && /faltou uma despesa inventada/.test(t) && /reaberto 1 vez/.test(t), t.slice(0, 500));
  await clicarNaUltima(p, 'Fechar o mês', 900); t = await texto(p, '.acn-dialogo'); confere('fechamento: a conferência antes de fechar', /Fechar janeiro/i.test(t) && /Só o Admin reabre/.test(t), t); await clicar(p, '.acn-dialogo button', 'Cancelar', 400); confere('fechamento: cancelar não grava', !de(b, 'centro_custo_fechamentos', 'POST').length);
  await clicarNaUltima(p, 'Reabrir o mês', 600); await p.type('.acn-dialogo textarea, .acn-dialogo input', 'motivo inventado'); await sim(p, 1200); const g = de(b, 'centro_custo_fechamentos', 'PATCH')[0]?.corpo; confere('fechamento: reabrir pede o motivo e grava', g?.motivo_reabertura === 'motivo inventado', g);
});
const falhas = async () => {
  await cena('financeiro', { antes: b => { b.falha.pcp_pedidos_compra = true; } }, async (p, b) => {
    const t = await texto(p, '.acn-fin'); confere('falha: avisa e não mostra zero', /Não foi possível ler o Financeiro/.test(t) && !/R\$ 0,00/.test(t) && !/Nenhuma compra encontrada/.test(t) && !/0 compra\(s\)/.test(t), t.slice(0, 500)); await foto(p, 'falha');
    b.falha.pcp_pedidos_compra = false; await clicar(p, '.acn-pcp-faixas button', 'Tentar de novo', 1200); confere('falha: tentar de novo lê', (await linhas(p)).length === 5);
    b.falha.contas = true; await item(p, 'ADMINISTRATIVO'); await espera(500); confere('falha: a ficha do centro avisa', /Não foi possível ler os lançamentos/.test(await texto(p, DET)), (await texto(p, DET)).slice(0, 300)); b.falha.contas = false; await clicar(p, DET + 'button', 'Tentar de novo', 900); confere('falha: a ficha lê de novo', /Orçado/.test(await texto(p, DET)));
    b.falha.pcp_pedidos_compra = true; await clicar(p, TOPO + 'button', 'Atualizar', 1000); confere('falha depois de ler: mantém os números e diz', /última leitura que deu certo/.test(await texto(p, '.acn-pcp-faixas')) && (await linhas(p)).length === 5);
  });
  await cena('financeiro', { dados: { vazio: true } }, async p => { confere('vazio: diz que não há compra', /Nenhuma compra encontrada no período/.test(await texto(p, '.acn-fin'))); });
  await cena('financeiro', { largura: 1440 }, async p => { await p.evaluate(id => { window.__acnDeepLink = { contexto: 'centro_custo', contextoId: id }; window.dispatchEvent(new CustomEvent('acn:abrir-registro', { detail: { contexto: 'centro_custo', contextoId: id } })); }, C(3)); await espera(900); confere('menção de orçamento: abre o painel do centro', /ADM-001 — ADMINISTRATIVO/.test(await texto(p, J))); });
};
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = {};
for (const [n, o] of Object.entries(TAM)) {
  const mede = p => async (parte, raiz = '.acn-fin') => { await foto(p, `${n}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); if (await p.$('.acn-vn-ld')) { const h = await p.$eval('.acn-vn-ld', e => e.clientHeight); if (h < 260) r.push('sobrou pouca altura para a lista: ' + h); } confere(`layout ${n} ${parte}`, !r.length, r); };
  const voltar = async p => { if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', ''); };
  layout[`layout-${n}-tela`] = () => cena('financeiro', { ...o, dados: { muitos: 20 } }, async p => { const m = mede(p); await m('lista'); await item(p, 'PRODUCAO'); await ate(async () => /Filhos deste/i.test(await texto(p, DET))); await m('centro'); await voltar(p); await clicar(p, TOPO + '.acn-chips button', 'Pagamento', 600); await m('pagamento'); await clicar(p, VISAO, 'Tabela', 700); await m('tabela'); await clicar(p, '.acn-fin-linha', 'PROD-001 —', 1000); await m('painel', J); await clicarNaUltima(p, 'Ver compras', 700); await m('compras', J); });
  layout[`layout-${n}-janelas`] = () => cena('financeiro', { ...o, dados: { fechado: false } }, async p => { const m = mede(p); await clicar(p, '.acn-pcp-faixas button', 'Corrigir', 900); await m('semcentro', J); await clicarNaUltima(p, 'Fechar'); await clicar(p, TOPO + 'button', 'Fechamento', 800); await m('fechamento', J); await clicarNaUltima(p, 'Fechar'); await clicar(p, TOPO + 'button', 'Gerenciar', 1000); await m('gerenciar', J); await clicarNaUltima(p, 'Editar o centro PROD-001', 800); await m('ficha', '.acn-cc-ficha'); await clicarNaUltima(p, 'Cancelar'); await clicarNaUltima(p, 'Tipos de centro', 600); await m('tipos', '.acn-cc-tipos'); await clicarNaUltima(p, 'Fechar'); await clicarNaUltima(p, 'Lançar despesa avulsa no centro ADM-001', 700); await p.evaluate(() => [...document.querySelectorAll('.acn-cc-desp input[type=checkbox]')].pop().click()); await espera(300); await m('despesa', '.acn-cc-desp'); await clicarNaUltima(p, 'Cancelar', 600); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem'); await clicarNaUltima(p, 'Fechar', 700); await item(p, 'PRODUCAO'); await ate(async () => /Filhos deste/i.test(await texto(p, DET))); await clicar(p, DET + 'button', '+ Medição', 800); await m('medicao', J); await clicarNaUltima(p, 'Cancelar', 500); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem'); await p.evaluate(() => [...document.querySelectorAll('.acn-vn-detalhe tr')].find(r => /Rateada/.test(r.innerText)).querySelector('button').click()); await espera(900); await m('editar', J); });
}
(async () => {
  const partes = { abas, permissao: semPermissao, lista, tabela, gravar, semcentro: semCentro, gerenciar, fechamento, falhas, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 400)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
