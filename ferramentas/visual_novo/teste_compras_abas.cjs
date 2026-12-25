// Testa as abas Fornecedores e Estoque comparado e as demandas do Compras no visual novo (etapa 10, fatia 3). Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_compras_abas.cjs      SO=fornecedores|gravar|ficha|falha|estoque|demandas|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./compras_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const id = n => `00000000-0000-4000-8000-0000000000${n}`;
const FORN = [
  { ...dados.FORNECEDORES[0], razao_social: 'Ferragens Exemplo Comércio Ltda', cnpj_cpf: '11222333000181', contato_nome: 'Contato Exemplo', telefone: '(48) 99999-0000', email: 'vendas@exemplo.invalid', cep: '88130-000', logradouro: 'Rua de Exemplo', numero: '10', bairro: 'Centro', cidade: 'Palhoça', uf: 'SC', condicao_pagamento: '28 dias', categorias: ['Ferragens e fixação', 'Outros'], observacao: 'Pedido mínimo de exemplo' },
  { ...dados.FORNECEDORES[1], categorias: [] }, { ...dados.FORNECEDORES[2], categorias: [], cidade: 'Lages', uf: 'SC' }];
const item = (n, o) => ({ id: id(n), ativo: true, controla_estoque: true, origem_producao: null, setor_fabricante: null, tem_inacabado: false, estoque_inacabado: null, unidade: 'un', estoque_minimo: null, estoque_ideal: null, ...o });
const ITENS = [item('a1', { codigo: '100', nome: 'CABO INVENTADO', unidade: 'm', estoque_atual: 10, estoque_minimo: 20, estoque_ideal: 50 }), item('b1', { codigo: '200', nome: 'CONECTOR INVENTADO', estoque_atual: 5, estoque_minimo: 10, estoque_ideal: 20 }), item('c1', { codigo: '300', nome: 'FUSIVEL INVENTADO', estoque_atual: 100, estoque_minimo: 10, estoque_ideal: 20 })];
const DEMANDAS = [
  { ...dados.DEMANDAS[0], numero_opl: 'A901.2612' }, { ...dados.DEMANDAS[0], id: id('d2'), status: 'Em Andamento', descricao: 'Cotar chapa de exemplo', responsavel_nome: 'Comprador Exemplo', data_inicio: new Date(Date.now() - 36e5).toISOString() },
  { ...dados.DEMANDAS[0], id: id('d3'), status: 'Concluido', descricao: 'Compra antiga de exemplo', responsavel_nome: 'Comprador Exemplo', tempo_execucao_horas: 2 }];
const simular = (u, r) => {
  let x = u; try { x = decodeURIComponent(u); } catch { /* um % solto: segue como veio */ }
  if (/\/rest\/v1\/compras_fornecedores\?/.test(x)) return { body: FORN };
  if (/\/rest\/v1\/demandas_setoriais\?/.test(x) && /Compras/.test(x)) { const s = (x.match(/[?&]status=eq\.([^&]*)/) || [])[1]; return { body: DEMANDAS.filter(d => !s || d.status === s.replace(/\+/g, ' ')) }; }
  if (/\/rest\/v1\/cadastro_itens\?/.test(x)) return { body: /controla_estoque=eq\.true/.test(x) ? ITENS : [] };
  if (/\/rest\/v1\/estoque_reservas/.test(x)) return { body: [{ item_id: id('a1'), quantidade: 4, numero_opl: 'A999.2612' }] };
  return dados.simular(u, r);
};
const ESCRITA = (u, m, corpo, cab) => { const x = { ...FORN[0], id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x', ...(JSON.parse(corpo || '{}')) }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoCompras: 'quadro', visaoDasAbasDoCompras: 'lista', visaoDoSetor: 'lista', simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-cpr .acn-vn-item, .acn-cpr tbody tr td, .acn-cpr .acn-faixa', { timeout: 60000 }); await espera(1500);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => { const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t, V); if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms); };
const digitar = async (p, s, v) => { await p.focus(s); await p.$eval(s, e => e.select()); await p.keyboard.type(v); await espera(400); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'cab-' + n + '.png') }) : null);
const hash = p => p.evaluate(() => location.hash);
const gravou = (t, r) => t.gravacoes.filter(g => r.test(g.url)).map(g => ({ m: g.metodo, corpo: JSON.parse(g.corpo || 'null') }));
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const ITEM = '.acn-cpr .acn-vn-item-abrir', VISAO = '.acn-cpr .acn-vn-visao button', FICHA = '[data-teste=detalhe-fornecedor] ', BUSCA = '.acn-cpr .acn-vn-busca input', J = n => `[role=dialog][aria-label="${n}"] `;

async function fornecedores() {
  const t = await abrirEm('/compras/fornecedores'), { p } = t;
  try {
    confere('abre na Lista só com os ativos', (await textos(p, ITEM)).length === 2 && /Escolha um fornecedor/.test(await texto(p, '.acn-vn-painel')) && /só aceita fornecedor cadastrado aqui/.test(await texto(p, '.acn-vn-painel')), await textos(p, ITEM));
    await clicar(p, ITEM, 'Ferragens'); await foto(p, 'fornecedor'); const f = await texto(p, FICHA);
    confere('a ficha tem tudo do cadastro', [/Ferragens Exemplo Comércio Ltda/, /11\.222\.333\/0001-81/, /Contato Exemplo/, /\(48\) 99999-0000/, /vendas@exemplo\.invalid/, /Rua de Exemplo, 10/, /88130-000/, /Palhoça \/ SC/, /28 dias/, /Ferragens e fixação, Outros/, /Pedido mínimo de exemplo/, /Cotações 1/i].every(r => r.test(f)), f);
    await digitar(p, BUSCA, 'palhoca'); confere('a busca olha a cidade, sem acento', (await textos(p, ITEM)).length === 1, await textos(p, ITEM)); await digitar(p, BUSCA, 'zzz nada'); confere('busca sem resultado diz que é do filtro', /Nenhum fornecedor encontrado com esse filtro/.test(await texto(p, '.acn-cpr'))); await clicar(p, '.acn-vn-busca-limpar');
    await clicar(p, '.acn-cpr .acn-chips button', 'Inativos'); confere('Inativos', (await textos(p, ITEM)).length === 1 && /Inativo/.test(await texto(p, ITEM)), await textos(p, ITEM)); await clicar(p, ITEM); confere('o inativo se reativa', /Reativar/.test(await texto(p, FICHA)) && !/Desativar/.test(await texto(p, FICHA))); await clicar(p, '.acn-cpr .acn-chips button', 'Todos'); confere('Todos', (await textos(p, ITEM)).length === 3);
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'fornecedores-tabela'); confere('Tabela: as sete colunas, no endereço', (await textos(p, '.acn-cpr-tabela th')).join('|').toLowerCase() === 'fornecedor|cnpj / cpf|contato|cidade|fornece|cotações|ações' && (await p.$$('.acn-cpr-tabela tbody tr')).length === 3 && /ver=tabela/.test(await hash(p)), [await textos(p, '.acn-cpr-tabela th'), await hash(p)]);
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-cpr-tabela tbody tr', { timeout: 40000 }); confere('o F5 fica na Tabela', /ver=tabela/.test(await hash(p)) || !!(await p.$('.acn-cpr-tabela'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function gravar() {
  const t = await abrirEm('/compras/fornecedores'), { p } = t;
  try {
    await clicar(p, ITEM, 'Ferragens'); await clicar(p, FICHA + 'button', 'Editar'); confere('Editar abre a janela preenchida', await p.$eval(J('Editar fornecedor') + 'input', e => e.value) === 'Ferragens Exemplo'); await clicar(p, J('Editar fornecedor') + 'button', 'Cancelar');
    await clicar(p, FICHA + 'button', 'Desativar'); confere('Desativar pergunta e diz das cotações', /Desativar o fornecedor "Ferragens Exemplo"/.test(await texto(p, 'body')) && /cotaç/.test(await texto(p, 'body'))); confere('nada gravado antes do sim', !gravou(t, /compras_fornecedores/).length);
    await clicar(p, '[role=dialog] button, [role=alertdialog] button', 'Sim, continuar', 1200); confere('grava ativo = falso', gravou(t, /compras_fornecedores/)[0]?.corpo.ativo === false, gravou(t, /compras_fornecedores/));
    await clicar(p, '.acn-cpr button', 'Cadastrar fornecedor'); confere('Cadastrar abre a janela vazia', await p.$eval(J('Cadastrar fornecedor') + 'input', e => e.value) === ''); semErro(t);
  } finally { await t.browser.close(); }
}
async function ficha() {   // a ficha aberta acompanha o cadastro mesmo quando o filtro tira o fornecedor da lista
  let l = FORN.map(f => ({ ...f })), fora = false; const lista = (u, r) => (/compras_fornecedores\?/.test(u) && r.method() === 'GET' ? (fora ? { status: 500, body: { message: 'ZZ fora' } } : { body: l }) : simular(u, r));
  const t = await abrirEm('/compras/fornecedores', { simular: lista, escritaSimulada: (u, m, corpo, cab) => { if (/compras_fornecedores/.test(u) && m === 'PATCH') l = l.map(f => (u.includes(f.id) ? { ...f, ...JSON.parse(corpo) } : f)); return ESCRITA(u, m, corpo, cab); } }), { p } = t, E = J('Editar fornecedor');
  try {
    await digitar(p, BUSCA, 'ferragens'); await clicar(p, ITEM, 'Ferragens'); await clicar(p, FICHA + 'button', 'Editar'); await digitar(p, E + 'input', 'Parafusaria Exemplo'); await clicar(p, E + 'button', 'Salvar', 1500);
    confere('a ficha mostra o nome corrigido', /Parafusaria Exemplo/.test(await texto(p, FICHA)), await texto(p, FICHA)); await clicar(p, FICHA + 'button', 'Editar'); confere('Editar de novo abre o que foi gravado', await p.$eval(E + 'input', e => e.value) === 'Parafusaria Exemplo', await p.$eval(E + 'input', e => e.value)); await clicar(p, E + 'button', 'Cancelar');
    await clicar(p, FICHA + 'button', 'Desativar'); await clicar(p, '[role=dialog] button, [role=alertdialog] button', 'Sim, continuar', 1500); const x = await texto(p, FICHA); confere('desativado: a ficha diz Inativo e oferece Reativar', /Inativo/.test(x) && /Reativar/.test(x) && !/Desativar/.test(x), x);
    fora = true; await clicar(p, FICHA + 'button', 'Reativar', 1800); const y = await texto(p, '.acn-cpr'); confere('leitura recusada depois de gravar: ficha sem botão e sem dizer que o filtro escondeu', /Não foi possível ler/.test(y) && !(await textos(p, FICHA + 'button')).length && !/o filtro o esconde/.test(y), y); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm('/compras/fornecedores', { simular: (u, r) => (/compras_fornecedores\?|estoque_reservas/.test(u) ? { status: 500, body: { message: 'ZZ fora' } } : simular(u, r)) }), { p } = t;
  try {
    const x = await texto(p, '.acn-cpr'); confere('leitura recusada: avisa e não diz que não há fornecedor', /Não foi possível ler os fornecedores/.test(x) && !/Nenhum fornecedor cadastrado ainda/.test(x), x); await clicar(p, VISAO, 'Tabela', 600); const y = await texto(p, '.acn-cpr'); confere('na Tabela também', /Não foi possível ler os fornecedores/.test(y) && !/Nenhum fornecedor cadastrado ainda/.test(y), y);
    await clicar(p, '.acn-vn-abas [role=tab]', 'Estoque comparado', 2500); const z = await texto(p, '.acn-cpr'); confere('Estoque: leitura recusada avisa e não monta nada', /Não foi possível montar o estoque comparado/.test(z) && !(await textos(p, ITEM)).length, z);
  } finally { await t.browser.close(); }
}
async function estoque() {
  const t = await abrirEm('/compras/estoque'), { p } = t, DET = '[data-teste=detalhe-comparado] ';
  try {
    confere('abre na Lista', (await textos(p, ITEM)).length === 3, await textos(p, ITEM)); await clicar(p, ITEM, '100'); await foto(p, 'estoque'); const x = await texto(p, DET); confere('o detalhe tem os oito números e a reserva', [/Saldo 10/i, /Reservado 4/i, /Disponível 6/i, /Mínimo 20/i, /Ideal 50/i, /OP A999\.2612/].every(r => r.test(x)), x);
    await clicar(p, '.acn-cpr .acn-chips:not(.acn-vn-visao) button', 'Vai faltar'); confere('o filtro vai para o endereço', /comparar=falta/.test(await hash(p)), await hash(p)); await clicar(p, VISAO, 'Tabela', 900); await foto(p, 'estoque-tabela'); confere('a Tabela mantém o filtro', (await p.$$('tr[data-item-comparado]')).length > 0 && /comparar=falta/.test(await hash(p)) && /ver=tabela/.test(await hash(p)), await hash(p));
    await clicar(p, VISAO, 'Lista', 700); confere('volta à Lista', !!(await p.$('.acn-vn-ld'))); confere('os botões de atualizar e baixar seguem', (await textos(p, '.acn-cpr .acn-vn-barra button')).some(b => /Baixar planilha/.test(b)) && (await textos(p, '.acn-cpr .acn-vn-barra button')).some(b => /Atualizar/.test(b))); semErro(t);
  } finally { await t.browser.close(); }
}
async function demandas() {
  const t = await abrirEm('/compras?ver=demandas'), { p } = t, S = '.acn-setor ', VS = S + '.acn-vn-visao button';
  try {
    await p.waitForSelector(S + '.acn-vn-item', { timeout: 20000 }); await foto(p, 'demandas'); confere('as demandas em lista, por situação', (await textos(p, S + '.acn-vn-grupo')).join('|').toLowerCase().replace(/ · /g, ' ') === 'em andamento 1|pendentes 1|concluídas 1', await textos(p, S + '.acn-vn-grupo'));
    confere('o selo diz o que se pede ao Compras', (await textos(p, S + '.acn-vn-item')).filter(x => /COMPRA/.test(x)).length === 2, await textos(p, S + '.acn-vn-item')); await clicar(p, S + '.acn-vn-item-abrir', '', 700); const b = await textos(p, S + '.acn-vn-acoes button'); confere('os passos da demanda em andamento', ['Concluir', 'Observação', 'Pausar'].every(x => b.includes(x)), b); await clicar(p, S + '.acn-vn-acoes button', 'Concluir', 1200); confere('Concluir abre a janela da compra', !!(await p.$('#cc-prazo')) && !!(await p.$('#cc-centro'))); await clicar(p, J('Concluir compra') + 'button', 'Cancelar');
    await digitar(p, S + '.acn-vn-busca input', 'cotar'); confere('a busca é só das demandas', (await textos(p, S + '.acn-vn-item-abrir')).length === 1, await textos(p, S + '.acn-vn-item-abrir')); await clicar(p, S + '.acn-vn-busca-limpar');
    await clicar(p, VS, 'Tabela', 800); await foto(p, 'demandas-tabela'); confere('Tabela, sem sair das demandas', /ver=demandas/.test(await hash(p)) && /demandas=tabela/.test(await hash(p)) && (await textos(p, S + 'th')).join('|').toLowerCase().includes('op ref.|descrição|status'), await hash(p)); confere('o número da OP abre a OP', (await textos(p, S + 'td .acn-link-b')).some(x => /A901\.2612/.test(x)), await textos(p, S + 'td .acn-link-b'));
    confere('os outros quadros continuam', /Relatórios — Compras/i.test(await texto(p, S)), (await texto(p, S)).slice(0, 500)); semErro(t);
  } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/compras/fornecedores', o), { p } = t;
  const mede = async (parte, raiz = '.acn-cpr') => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz), s = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (s > 1) r.push('a área rola para o lado: ' + s); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  const ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await espera(2200); };
  try {
    await mede('fornecedores'); await clicar(p, ITEM, 'Ferragens'); await mede('ficha'); await ir('#/compras/fornecedores?ver=tabela'); await mede('fornecedores-tabela');
    await ir('#/compras/estoque'); await mede('estoque'); await clicar(p, ITEM, '100'); await mede('estoque-item'); await ir('#/compras/estoque?ver=tabela'); await mede('estoque-tabela');
    await ir('#/compras?ver=demandas'); await p.evaluate(() => document.querySelector('.acn-set-ld')?.scrollIntoView()); await mede('demandas', '.acn-cpr .acn-pcp-topo, .acn-setor .acn-set-ld'); await clicar(p, '.acn-setor .acn-vn-item-abrir', '', 600); await mede('demanda', '.acn-setor .acn-set-ld'); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { fornecedores, gravar, ficha, falha, estoque, demandas, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 400)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
