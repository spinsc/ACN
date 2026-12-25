// Testa a aba Estoque do Almoxarifado no visual novo (etapa 4): saldos e comparado, em Lista, Tabela e Movimentos, e as janelas. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_estoque.cjs      SO=lista|iguais|janelas|filtros|saiDoFiltro|muitos|quemve|falha|vazio|comparado|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./estoque_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const T = '.acn-almx ', ITEM = T + '.acn-vn-item-abrir', DET = T + '.acn-vn-detalhe ', VISAO = T + '.acn-estq-topo .acn-vn-visao button', VER = T + '.acn-estq-topo [aria-label="Ver o estoque"] button', ACAO = T + '.acn-estq-acoes button', LINHA = T + '[data-teste=tabela-estoque] tbody tr[data-item]',
  MOSTRAR = T + '.acn-estq-barra [aria-label=Mostrar] button', MENU = '[role=menuitem]', J = n => `[role=dialog][aria-label="${n}"] `, DIALOGO = '.acn-dialogo ';
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1] || 'x', local_estoque: (() => { try { return JSON.parse(corpo || '{}').local_estoque; } catch { return null; } })(), ok: true, saldo_depois: 5 }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') || /\/rpc\//.test(u) ? x : [x] }; };
async function abrirEm(rota = '/almoxarifado/estoque', o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoAlmox: 'lista', visaoDoEstoque: 'lista', simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(T + '.acn-estq-topo', { timeout: 40000 }); await espera(2500);
  await p.evaluate(() => { const j = document.querySelector('[role=alertdialog]'); if (j) [...j.querySelectorAll('button')].pop().click(); }); await espera(400);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !b.disabled && (!q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q))); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v, ms = 300) => { await p.evaluate((x, val) => { const i = document.querySelector(x), P = i.tagName === 'SELECT' ? HTMLSelectElement : i.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v); await espera(ms); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'estoque-' + n + '.png') }) : null);
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações de"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const abrirItem = (p, c) => clicar(p, ITEM, c, 350);
const temJanela = (p, n) => p.evaluate(s => !!document.querySelector(s), J(n).trim());

async function lista() {
  const t = await abrirEm(), { p } = t;
  try {
    await foto(p, 'lista');
    confere('as três visões e os dois modos', (await textos(p, VISAO)).join('|') === 'Lista|Tabela|Movimentos e reposição' && (await textos(p, VER)).join('|') === 'Saldos e contagem|Comparado com o que vai chegar', [await textos(p, VISAO), await textos(p, VER)]);
    confere('todas as ações do estoque', (await textos(p, ACAO)).join('|') === 'Registrar retirada|Conferir mínimos|Colocar item sob controle|Reservas|Retiradas por setor|Lista de contagem|Carregar planilha|Categorias', await textos(p, ACAO));
    confere('os grupos, com quem precisa de reposição', (await textos(p, T + '.acn-vn-grupo')).map(x => x.toLowerCase()).join('|') === 'sinalização de exemplo (2 precisam de reposição) · 3|fixação de exemplo (1 precisa de reposição) · 2|sem categoria · 1', await textos(p, T + '.acn-vn-grupo'));
    const l = await texto(p, ITEM);
    confere('a linha diz saldo, reserva, endereço e situação', /E201 abaixo do mínimo Sirene inventada 100 W saldo 8 UN · A-01/.test(l) && /E202 sem saldo/.test(l) && /E203 ok Cabo inventado 2,5 mm saldo 120,50 M · 20 reservado · B-02/.test(l) && /E204 saldo negativo/.test(l) && /4 sem acabamento \(mín\. 20\) · no mínimo/.test(l), l);
    confere('os chips contam', (await textos(p, MOSTRAR)).join('|') === 'Todos 6|Precisam de reposição 3', await textos(p, MOSTRAR));
    confere('nada escolhido explica o controle', /Só os itens desta lista têm controle/.test(await texto(p, T + '.acn-vn-vazio')));
    await abrirItem(p, 'E203'); await foto(p, 'detalhe'); let d = await texto(p, DET.trim());
    confere('detalhe: os cinco números', /Saldo 120,50 M Reservado 20 Disponível 100,50 Mínimo 10 Ideal 40/i.test(d), d);
    confere('detalhe: endereço, categoria e ações', (await textos(p, DET + '.acn-vn-acoes .acn-b')).filter(x => !/^Mais/.test(x)).join('|') === 'Contar|Definir mínimo e ideal' && /B-02/.test(d) && await p.evaluate(s => document.querySelector(s).value, DET + 'select') === dados.CATEGORIAS[0].id, await textos(p, DET + '.acn-b'));
    await abrirItem(p, 'E206'); d = await texto(p, DET.trim()); confere('disponível negativo em vermelho; sem mínimo é traço', /Disponível -4|Disponível −4/i.test(d) && /Mínimo — Ideal —/i.test(d) && await p.evaluate(s => !!document.querySelector(s), DET + '.acn-vn-dados [data-tom=ruim]'), d);
    await abrirItem(p, 'E205'); confere('peça em dois estados', /4 sem acabamento \(mín\. 20\) · no mínimo/.test(await texto(p, DET + '.acn-vn-faixa')));
    // endereço: grava na hora e trocar de item não pergunta
    await clicar(p, DET + '.acn-estq-onde .acn-b', 'anotar', 250); await por(p, DET + '.acn-local-inp', 'C-09'); await p.keyboard.press('Enter'); await espera(900);
    confere('o endereço grava com Enter e aparece', gravou(t, 'PATCH', /cadastro_itens/).some(g => g.corpo.local_estoque === 'C-09') && /C-09/.test(await texto(p, DET + '.acn-estq-onde')) && /C-09/.test(await texto(p, ITEM)), gravou(t, 'PATCH', /./));
    await por(p, DET + 'select', dados.CATEGORIAS[0].id, 900);
    confere('a categoria grava na hora e o item muda de grupo', gravou(t, 'PATCH', /cadastro_itens/).some(g => g.corpo.categoria_estoque_id === dados.CATEGORIAS[0].id) && /fixação de exemplo \(1 precisa de reposição\) · 1/i.test(await texto(p, T + '.acn-vn-grupo')), await textos(p, T + '.acn-vn-grupo'));
    await abrirItem(p, 'E201'); confere('trocar de item depois de gravar não pergunta nada', !(await p.$(DIALOGO)) && /Sirene inventada/.test(await texto(p, DET + 'h1')));
    semErro(t);
  } finally { await t.browser.close(); }
}
/** Na Lista e na Tabela cada item tem o mesmo botão, o mesmo menu e a mesma situação. */
async function iguais() {
  const t = await abrirEm(), { p } = t, daLista = {};
  try {
    for (const i of dados.ITENS) { await abrirItem(p, i.codigo); daLista[i.codigo] = [await texto(p, DET + '[data-acao=contar]'), (await menuDe(p, DET)).join('|'), (await textos(p, DET + '.acn-vn-titulo .acn-vn-selo')).join()]; }
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'tabela');
    confere('a visão vai para o endereço e é lembrada', /visao=tabela/.test(await p.evaluate(() => location.hash)) && await p.evaluate(() => localStorage.getItem('acn_estoque_visao')) === 'tabela');
    confere('as colunas de sempre', (await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.trim()).join('|'), T + '[data-teste=tabela-estoque] thead th')) === 'Código|Item|Local|Categoria|Saldo|Reservado|Disponível|Mínimo|Ideal|Situação|Ações');
    confere('o cabeçalho de cada grupo', /Sinalização de exemplo · 3 itens · 2 precisando de reposição/.test(await texto(p, T + '.acn-estq-grupo')), await textos(p, T + '.acn-estq-grupo'));
    for (const i of dados.ITENS) {
      const r = `${LINHA}[data-item=${i.codigo}] `, daTabela = [await texto(p, r + '[data-acao=contar]'), (await menuDe(p, r)).join('|'), (await textos(p, r + '.acn-vn-selo')).join()];
      confere('igual nas duas visões: ' + i.codigo, JSON.stringify(daTabela) === JSON.stringify(daLista[i.codigo]) && daTabela[0] === 'Contar' && daTabela[1] === 'Definir mínimo e ideal|Tirar do controle de estoque', [daLista[i.codigo], daTabela]);
    }
    confere('na Tabela os movimentos e a reposição ficam embaixo', /Solicitar Reposição de Estoque/.test(await texto(p, T + '.acn-estq-embaixo')) && /Últimos movimentos \(5\)/.test(await texto(p, T + '.acn-estq-embaixo')));
    await clicar(p, VISAO, 'Movimentos', 700); await foto(p, 'movimentos'); const m = await texto(p, T + '.acn-estq-embaixo');
    confere('movimentos: cada motivo por extenso', /retirada — Pessoa Exemplo → PROD-008\.05/.test(m) && /contagem — Almoxarife Exemplo/.test(m) && /kiting — OP A901\.2612/.test(m) && /voltou do kit — OP A990\.2612/.test(m) && /compra_recebida/.test(m) && /−2/.test(m) && /=10/.test(m) && /\+2/.test(m), m);
    confere('reposição: as solicitações e a situação', /Suporte inventado — 6 · OP A903\.2612 Aguardando Liberação PCP/.test(m) && /Roteado para Chicotes/.test(m), m);
    await clicar(p, T + '[data-teste=reposicao] .acn-b', 'Nova Solicitação', 700); confere('a janela de nova solicitação abre', /reposição/i.test(await texto(p, '.modal-overlay h1')), await texto(p, '.modal-overlay h1')); await foto(p, 'j-reposicao'); await por(p, '#alm-rep-item', 'sire', 1200); await p.evaluate(() => { const e = document.querySelector('.acn-sugestao-item'); if (e) e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); await espera(300); await por(p, '#alm-rep-qtd', '3'); await clicar(p, J('Solicitar reposição de estoque') + 'button', 'Solicitar', 1500); confere('a solicitação grava e fecha', gravou(t, 'POST', /almoxarifado_solicitacoes_reposicao/).length === 1 && !(await temJanela(p, 'Solicitar reposição de estoque')), t.gravacoes.map(g => g.url));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function janelas() {
  const t = await abrirEm(), { p } = t;
  try {
    await abrirItem(p, 'E201'); await clicar(p, DET + '[data-acao=contar]', '', 500); await foto(p, 'j-contagem');
    confere('contagem cega: não mostra o saldo', !/\b8\b/.test(await texto(p, J('Contagem'))) && /Sirene inventada/.test(await texto(p, J('Contagem'))), await texto(p, J('Contagem')));
    await por(p, '#est-contagem', '8'); await por(p, '#est-contagem-obs', 'no fundo'); await clicar(p, J('Contagem') + 'button', 'Gravar contagem', 1800);
    const c = gravou(t, 'POST', /rpc\/estoque_movimentar/); confere('a contagem grava uma vez, como contagem, e fecha', c.length === 1 && JSON.stringify(c[0].corpo).includes('"contagem"') && JSON.stringify(c[0].corpo).includes('no fundo') && !(await temJanela(p, 'Contagem')), c);
    confere('depois de gravar o detalhe continua aberto', /Sirene inventada/.test(await texto(p, DET + 'h1')));
    await p.evaluate(() => document.querySelectorAll('.acn-aviso .acn-fechar, .acn-avisos button').forEach(b => b.click()));

    await clicar(p, DET + '.acn-vn-acoes .acn-b', 'Definir mínimo', 500); await foto(p, 'j-limites');
    confere('mínimo e ideal: vêm preenchidos', await p.evaluate(() => [document.querySelector('#est-minimo').value, document.querySelector('#est-ideal').value].join()) === '10,40' && /Saldo de hoje: 8 UN/.test(await texto(p, J('Mínimo e ideal'))));
    await por(p, '#est-ideal', '5'); await clicar(p, J('Mínimo e ideal') + 'button', 'Salvar', 700); confere('ideal menor que o mínimo não grava', !gravou(t, 'PATCH', /cadastro_itens/).length && await temJanela(p, 'Mínimo e ideal'));
    await por(p, '#est-ideal', '60'); await clicar(p, J('Mínimo e ideal') + 'button', 'Salvar', 1500); confere('salva os dois e fecha', JSON.stringify(gravou(t, 'PATCH', /cadastro_itens/).map(g => g.corpo)) === '[{"estoque_minimo":10,"estoque_ideal":60}]' && !(await temJanela(p, 'Mínimo e ideal')), gravou(t, 'PATCH', /./));

    await clicar(p, DET + '[aria-label^="Mais ações de"]', '', 250); await clicar(p, MENU, 'Tirar do controle', 600); confere('tirar do controle pergunta antes', /Tirar "Sirene inventada 100 W" do controle de estoque/.test(await texto(p, DIALOGO))); await clicar(p, DIALOGO + 'button', 'Cancelar', 500);
    confere('cancelar não grava', gravou(t, 'PATCH', /cadastro_itens/).length === 1);

    await clicar(p, ACAO, 'Colocar item', 500); await por(p, J('Colocar item sob controle') + 'input', 'rele', 1200); await foto(p, 'j-colocar');
    confere('acha o item fora do controle', /E290 Relé inventado sem controle/.test(await texto(p, J('Colocar item sob controle')))); await clicar(p, J('Colocar item sob controle') + 'button', 'Controlar', 600);
    confere('pergunta e grava', /Colocar "Relé inventado sem controle" sob controle/.test(await texto(p, DIALOGO))); await p.evaluate(s => [...document.querySelectorAll(s)].find(b => /primario/.test(b.className)).click(), DIALOGO + 'button'); await espera(1500);
    confere('liga o controle do item certo', gravou(t, 'PATCH', /cadastro_itens/).some(g => g.corpo.controla_estoque === true && g.url.includes(dados.FORA[0].id))); await clicar(p, J('Colocar item sob controle') + 'button', 'Fechar', 500);

    await clicar(p, ACAO, 'Categorias', 500); await foto(p, 'j-categorias'); const cats = await texto(p, J('Categorias do estoque'));
    confere('categorias: as duas, com a contagem', /Sinalização de exemplo · 3 itens/.test(cats) && /Fixação de exemplo · 2 itens/.test(cats), cats);
    await por(p, J('Categorias do estoque') + '[aria-label="Nova categoria"]', 'fixação de exemplo'); await clicar(p, J('Categorias do estoque') + 'button', 'Criar', 600); confere('nome repetido não cria', !gravou(t, 'POST', /estoque_categorias/).length);
    await por(p, J('Categorias do estoque') + '[aria-label="Nova categoria"]', 'Fios'); await clicar(p, J('Categorias do estoque') + 'button', 'Criar', 1200); confere('cria a categoria', gravou(t, 'POST', /estoque_categorias/).some(g => JSON.stringify(g.corpo).includes('"Fios"')));
    await clicar(p, J('Categorias do estoque') + 'button', 'Descer Sinalização', 1200); confere('muda a ordem das duas', gravou(t, 'PATCH', /estoque_categorias/).length === 2);
    await clicar(p, J('Categorias do estoque') + 'button', 'Renomear Fixação', 300); await por(p, J('Categorias do estoque') + '[aria-label^="Novo nome"]', 'Fixadores'); await clicar(p, J('Categorias do estoque') + 'button', 'Salvar', 1200); confere('renomeia', gravou(t, 'PATCH', /estoque_categorias/).some(g => g.corpo.nome === 'Fixadores'));
    await clicar(p, J('Categorias do estoque') + 'button', 'Apagar Sinalização', 600); confere('apagar pergunta e diz quantos itens ficam sem', /3 item\(ns\) dela ficam sem categoria/.test(await texto(p, DIALOGO))); await clicar(p, DIALOGO + 'button', 'Cancelar', 400); await clicar(p, J('Categorias do estoque') + 'button', 'Fechar', 500);
    if (await p.$(DIALOGO)) await clicar(p, DIALOGO + 'button', 'sem salvar', 500);

    for (const [acao, nome, dentro] of [['Registrar retirada', 'Registrar retirada de material', /Quem retirou[\s\S]*Para onde foi[\s\S]*O que saiu/], ['Reservas', 'Reservas abertas', /E203[\s\S]*A901\.2612/], ['Retiradas por setor', 'Retiradas por setor', /Nenhuma retirada registrada/], ['Lista de contagem', 'Lista de contagem', /6 itens vão para a lista/], ['Carregar planilha', 'Carregar o saldo por planilha', /6 já controlados/]]) {
      await clicar(p, ACAO, acao, 1500); await foto(p, 'j-' + acao.toLowerCase().replace(/\W+/g, '-')); const x = await texto(p, J(nome).trim());
      confere('abre: ' + nome, dentro.test(x), x); await clicar(p, J(nome) + '.acn-fechar', '', 500); confere('o X fecha: ' + nome, !(await temJanela(p, nome)));
    }
    await clicar(p, ACAO, 'Conferir mínimos', 600); confere('conferir mínimos pergunta antes', /Conferir todos os itens sob controle/.test(await texto(p, DIALOGO))); await clicar(p, DIALOGO + 'button', 'Cancelar', 400);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function filtros() {
  const t = await abrirEm(), { p } = t, busca = T + '[data-busca-estoque]';
  try {
    await por(p, busca, 'b-02'); confere('a busca acha pelo endereço', (await textos(p, ITEM)).length === 1 && /E203/.test(await texto(p, ITEM))); await por(p, busca, '');
    await por(p, T + '.acn-estq-filtro-cat', dados.CATEGORIAS[1].id); confere('filtra pela categoria, e os chips acompanham', (await textos(p, ITEM)).length === 2 && (await textos(p, MOSTRAR)).join('|') === 'Todos 2|Precisam de reposição 1', await textos(p, MOSTRAR));
    await clicar(p, MOSTRAR, 'Precisam'); confere('só o que precisa de reposição', (await textos(p, ITEM)).length === 1 && /E204/.test(await texto(p, ITEM))); await por(p, T + '.acn-estq-filtro-cat', 'sem');
    confere('sem categoria: nenhum precisa', /Nenhum item deste filtro precisa de reposição/.test(await texto(p, T + '.acn-empty')), await texto(p, T + '.acn-empty'));
    await clicar(p, VISAO, 'Tabela', 600); confere('o filtro vale na Tabela', /Nenhum item deste filtro/.test(await texto(p, T + '.acn-empty')) && !(await p.$(LINHA)));
    await clicar(p, MOSTRAR, 'Todos'); await por(p, T + '.acn-estq-filtro-cat', ''); confere('limpar traz tudo de volta', (await textos(p, LINHA)).length === 6);
    await clicar(p, T + '.acn-vn-abas [role=tab]', 'Fila', 700); await clicar(p, T + '.acn-vn-abas [role=tab]', 'Estoque', 900); confere('sair da aba e voltar mantém a visão', (await textos(p, LINHA)).length === 6);
    semErro(t);
  } finally { await t.browser.close(); }
}
/** O item que sai do filtro por causa do que se gravou mostra o valor novo, e o filtro de categoria sempre se limpa. */
async function saiDoFiltro() {
  const itens = dados.ITENS.map(i => ({ ...i })), muda = (u, m, c, cab) => { const i = itens.find(x => u.includes('id=eq.' + x.id)); if (m === 'PATCH' && i) Object.assign(i, JSON.parse(c)); return ESCRITA(u, m, c, cab); };
  const t = await abrirEm(undefined, { simular: dados.simularEstoque({ itens }), escritaSimulada: muda }), { p } = t, limites = () => clicar(p, DET + '.acn-vn-acoes .acn-b', 'Definir mínimo', 500);
  try {
    await clicar(p, MOSTRAR, 'Precisam'); await abrirItem(p, 'E201'); await limites(); await por(p, '#est-minimo', '2'); await clicar(p, J('Mínimo e ideal') + 'button', 'Salvar', 2500);
    confere('baixou o mínimo e saiu do filtro: o detalhe mostra o novo', !/E201/.test(await texto(p, ITEM)) && /Mínimo 2 /i.test(await texto(p, DET.trim())) && /ok/.test(await texto(p, DET + '.acn-vn-titulo .acn-vn-selo')), await texto(p, DET.trim()));
    await limites(); confere('reabrir a janela traz o valor novo', await p.$eval('#est-minimo', e => e.value) === '2'); await clicar(p, J('Mínimo e ideal') + 'button', 'Cancelar', 400);
    await clicar(p, MOSTRAR, 'Todos'); await por(p, T + '.acn-estq-filtro-cat', 'sem'); await abrirItem(p, 'E206'); await por(p, DET + 'select', dados.CATEGORIAS[1].id, 900);
    confere('categorizou o último sem categoria: o detalhe mostra a categoria nova', await p.$eval(DET + 'select', e => e.value) === dados.CATEGORIAS[1].id);
    confere('e o filtro continua dizendo qual é', await p.$eval(T + '.acn-estq-filtro-cat', e => e.value) === 'sem'); await clicar(p, T + '.acn-estq-barra button', 'Limpar a categoria', 500);
    confere('limpar a categoria traz todos', (await textos(p, ITEM)).length === 6);
    await clicar(p, VER, 'Comparado', 2000); await abrirItem(p, 'E201'); await clicar(p, T + '.acn-vn-abas [role=tab]', 'Fila', 700); await clicar(p, T + '.acn-vn-abas [role=tab]', 'Estoque', 2000);
    confere('voltar ao comparado não diz que o item sumiu', !/não está na lista/.test(await texto(p, T + '.acn-vn-painel')) && (await textos(p, ITEM)).length >= 6);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function muitos() {
  const itens = Array.from({ length: 700 }, (_, k) => ({ ...dados.ITENS[2], id: `00000000-0000-4000-9b00-${String(k).padStart(12, '0')}`, codigo: 'M' + k, nome: 'Item inventado ' + k }));
  const t = await abrirEm(undefined, { simular: dados.simularEstoque({ itens }) }), { p } = t;
  try {
    confere('desenha 300 e diz quantos são', (await textos(p, ITEM)).length === 300 && /Mostrando 300 de 700/.test(await texto(p, T + '.acn-vn-itens .acn-faixa')) && /700 ao todo, na tela/i.test(await texto(p, T + '.acn-vn-grupo')), await textos(p, T + '.acn-vn-grupo'));
    await clicar(p, T + '.acn-vn-itens .acn-faixa button', 'Mostrar mais', 600); confere('mostrar mais 300', (await textos(p, ITEM)).length === 600);
    await por(p, T + '[data-busca-estoque]', 'M699', 500); confere('a busca olha todos', (await textos(p, ITEM)).length === 1);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function quemve() {
  const t = await abrirEm(undefined, { usuario: { id: '00000000-0000-4000-8000-0000000000ff', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Produção', abas_permitidas: ['almoxarifado'] } }), { p } = t;
  try {
    await foto(p, 'so-consulta'); confere('quem não gere o estoque só consulta', (await textos(p, ACAO)).join('|') === 'Reservas|Retiradas por setor', await textos(p, ACAO));
    await abrirItem(p, 'E203'); confere('detalhe sem contar, sem menu, sem categoria e com o endereço só de ler', !(await p.$(DET + '[data-acao=contar]')) && !(await p.$(DET + 'select')) && !(await textos(p, DET + '.acn-b')).length && /B-02/.test(await texto(p, DET.trim())), await textos(p, DET + '.acn-b'));
    await clicar(p, VISAO, 'Tabela', 600); confere('Tabela sem Categoria nem Ações', (await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.trim()).join('|'), T + '[data-teste=tabela-estoque] thead th')) === 'Código|Item|Local|Saldo|Reservado|Disponível|Mínimo|Ideal|Situação');
    semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm(undefined, { simular: dados.simularEstoque({ falha: 'tudo' }) }), { p } = t;
  try {
    await foto(p, 'falha'); const f = await texto(p, T + '.acn-pcp-aba .acn-pcp-faixas');
    confere('leitura recusada: diz o que não leu, com Tentar de novo', /a lista de itens \(falha inventada\), as reservas \(falha inventada\), o extrato \(falha inventada\)/.test(f) && /categorias do estoque \(falha inventada\)/.test(f) && /Tentar de novo/.test(f), f);
    confere('e não diz que não há item, nem zero', !/Nenhum item sob controle ainda/.test(await texto(p, '.acn-almx')) && (await textos(p, MOSTRAR)).join('|') === 'Todos|Precisam de reposição', await textos(p, MOSTRAR));
    await clicar(p, VISAO, 'Movimentos', 600); confere('movimentos: não diz que não houve', /Não foi possível ler o extrato/.test(await texto(p, T + '[data-teste=extrato]')));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function vazio() {
  const t = await abrirEm(undefined, { simular: dados.simularEstoque({ itens: [], semCategoria: true }) }), { p } = t;
  try {
    confere('sem item: explica por onde começar', /Nenhum item sob controle ainda\. Comece pelos que mais saem/.test(await texto(p, T + '.acn-vn-itens')), await texto(p, T + '.acn-vn-itens'));
    confere('sem item não há retirada nem conferência, e dá para colocar o primeiro', (await textos(p, ACAO)).join('|') === 'Colocar item sob controle|Reservas|Retiradas por setor|Lista de contagem|Carregar planilha|Categorias', await textos(p, ACAO));
    confere('sem categoria não há filtro dela', !(await p.$(T + '.acn-estq-filtro-cat')));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function comparado() {
  const t = await abrirEm('/almoxarifado/estoque?ver=comparado'), { p } = t;
  try {
    await p.waitForSelector(ITEM, { timeout: 20000 }); await espera(800); await foto(p, 'comparado');
    confere('o comparado só tem Lista e Tabela', (await textos(p, VISAO)).join('|') === 'Lista|Tabela', await textos(p, VISAO));
    const ordem = await textos(p, ITEM); confere('o que vai faltar primeiro, com a situação', /Vai faltar/.test(ordem[0]) && ordem.length >= 6, ordem);
    await abrirItem(p, 'E201'); await foto(p, 'comparado-detalhe'); let d = await texto(p, DET.trim());
    confere('detalhe: o que chega e a compra atrasada', /A chegar 30/i.test(d) && /Há compra atrasada/.test(d) && /PC-90001 · Fornecedor inventado · 30 UN/.test(d), d);
    await abrirItem(p, 'E202'); d = await texto(p, DET.trim()); confere('o pedido não comprado aparece à parte', /Não comprado 5/i.test(d) && /PC-90002 · Aprovado · 5 UN/.test(d), d);
    confere('linha de pedido sem item do cadastro é avisada', /1 linha\(s\) de pedido em aberto não dizem/.test(await texto(p, T + '.acn-pcp-aba .acn-pcp-faixas'))); await clicar(p, T + '.acn-pcp-faixas button', 'Ver quais'); confere('ver quais', /PC-90002 · Aprovado · 7 × Peça inventada sem cadastro/.test(await texto(p, T + '.acn-pcp-aba .acn-pcp-faixas')));
    await clicar(p, MOSTRAR, 'Coberto', 600); confere('o filtro vai para o endereço', /comparar=coberto/.test(await p.evaluate(() => location.hash)) && (await textos(p, ITEM)).every(x => /Coberto/.test(x)), await textos(p, ITEM)); await clicar(p, MOSTRAR, 'Todos', 500);
    await clicar(p, VISAO, 'Tabela', 900); await foto(p, 'comparado-tabela'); confere('Tabela: os quatro números que filtram e as colunas', (await textos(p, T + '[data-kpi-comparado]')).length === 4 && (await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.trim()).join('|'), T + '.acn-ecp-tabela thead th')) === 'Item|Saldo|Reservado|Disponível|A chegar|Não comprado|Mínimo / ideal|Situação|');
    await clicar(p, VER, 'Saldos', 900); confere('voltar aos saldos', (await textos(p, LINHA)).length === 6 && !/ver=/.test(await p.evaluate(() => location.hash)));
    await clicar(p, VER, 'Comparado', 1500); await clicar(p, VISAO, 'Lista', 900); await abrirItem(p, 'E201'); await clicar(p, DET + '.acn-ecp-link', 'PC-90001', 1800); confere('o número do pedido abre o pedido', /#\/compras\/pedido\//.test(await p.evaluate(() => location.hash)));
    semErro(t);
  } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 640, toque: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm(undefined, o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz = T.trim()) => { await foto(p, nome + '-' + parte); const r = await medir(p, raiz); confere(nome + ': ' + parte + ' sem problema de leitura ou corte', !r.length, r.slice(0, 8)); };
  try {
    await mede('lista'); await abrirItem(p, 'E205'); await mede('detalhe');
    if (estreito) { confere(nome + ': o detalhe toma a tela e volta', !(await textos(p, ITEM)).length); await clicar(p, T + '.acn-vn-voltar', '', 400); confere(nome + ': voltou à lista', (await textos(p, ITEM)).length === 6); }
    await clicar(p, VISAO, 'Tabela', 900); await mede('tabela'); await clicar(p, VISAO, 'Movimentos', 700); await mede('movimentos');
    await clicar(p, T + '[data-teste=reposicao] .acn-b', 'Nova Solicitação', 600); await mede('j-reposicao', J('Solicitar reposição de estoque').trim()); await clicar(p, J('Solicitar reposição de estoque') + '.acn-fechar', '', 400);
    await clicar(p, VER, 'Comparado', 2000); await mede('comparado'); await clicar(p, ITEM, 'E201', 500); await mede('comparado-detalhe'); if (estreito) await clicar(p, T + '.acn-vn-voltar', '', 400);
    await clicar(p, VER, 'Saldos', 700); await clicar(p, VISAO, 'Lista', 700);
    for (const [acao, j] of [['Registrar retirada', 'Registrar retirada de material'], ['Colocar item', 'Colocar item sob controle'], ['Reservas', 'Reservas abertas'], ['Retiradas por setor', 'Retiradas por setor'], ['Lista de contagem', 'Lista de contagem'], ['Carregar planilha', 'Carregar o saldo por planilha'], ['Categorias', 'Categorias do estoque']]) {
      await clicar(p, ACAO, acao, 1100); await mede('j-' + acao.toLowerCase().replace(/\W+/g, '-'), J(j).trim()); await clicar(p, J(j) + '.acn-fechar', '', 400);
    }
    if (!(await p.$(DET + '[data-acao=contar]')) || estreito) await abrirItem(p, 'E201');
    await clicar(p, DET + '[data-acao=contar]', '', 500); await mede('j-contagem', J('Contagem').trim()); await clicar(p, J('Contagem') + '.acn-fechar', '', 400);
    await clicar(p, DET + '.acn-vn-acoes .acn-b', 'Definir mínimo', 500); await mede('j-limites', J('Mínimo e ideal').trim());
    semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partes = { lista, iguais, janelas, filtros, saiDoFiltro, muitos, quemve, falha, vazio, comparado, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(x[0] + ' parou: ' + e.message.slice(0, 500)); } } };
  await Promise.all(Array.from({ length: Number(process.env.JUNTOS || 2) }, trabalhar));
  console.log(`${certos} certas, ${erros.length} falha(s)`); erros.forEach(e => console.log('FALHA ' + e)); process.exit(erros.length ? 1 : 0);
})();
