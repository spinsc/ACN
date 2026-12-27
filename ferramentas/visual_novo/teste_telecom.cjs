// Testa o Telecom no visual novo (etapa 6): Visão geral, Vendas, Campo, a moldura e as abas de dentro. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_telecom.cjs      SO=visao|campo|quadro|lista|janelas|gravar|falha|abas|operador|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./telecom_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '.acn-tel .acn-vn-kc, .acn-tel .acn-vn-item, .acn-tel tbody tr td, .acn-tel .acn-faixa, .acn-tel .acn-tel-vazio, .acn-tel .acn-vtel-vazio, .acn-tel .acn-vn-coluna, .acn-tel .acn-empty';
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDaProducao: 'quadro', simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 40000 }); await espera(1800);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'tel-' + n + '.png') }) : null);
const DET = '.acn-tel .acn-vn-detalhe ', ITEM = '.acn-tel .acn-vn-item-abrir', MENU = '[role=menuitem]', VISAO = '.acn-tel .acn-vn-visao button', KPI = '.acn-tel-kpi', ABA = '.acn-tel .acn-vn-abas [role=tab]', J = n => `[role=dialog][aria-label="${n}"] `;
const hash = p => p.evaluate(() => location.hash);
const marcar = async (p, alvo, nome) => { await p.evaluate((s, q) => { document.querySelectorAll('[data-n=x]').forEach(e => { delete e.dataset.n; }); const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(q)); if (e) e.dataset.n = 'x'; }, alvo, nome); return '[data-n=x] '; };
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const item = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, r, 900); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const { CARDS, OPS, est } = dados;
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));

async function visao() {
  const t = await abrirEm('/telecom'), { p } = t;
  try {
    await foto(p, 'visao'); confere('seis abas, com a contagem de quem separa e instala', (await textos(p, ABA)).join('|') === 'Visão geral|Vendas|Separação e envio 3|Instalação 3|Campo|Locação', await textos(p, ABA));
    confere('um cartão por etapa, sem o de retrabalho vazio', (await textos(p, KPI)).join('|') === '1 Com o PCP|2 Para separar|1 Para embalar e enviar|0 Parte pronta, espera o outro setor|1 Kit pronto, com o PCP|2 Para instalar|1 Em instalação', await textos(p, KPI));
    confere('abre em lista, com as oito OPs em grupos por etapa', (await textos(p, ITEM)).length === 8 && /Para separar · 2/i.test(await texto(p, '.acn-tel .acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    confere('a lista diz o prazo', /A902\.2612.*Atrasada 3 dias/.test(await texto(p, ITEM)) && /A903\.2612.*Vence hoje/.test(await texto(p, ITEM)) && /A907\.2612.*Sem prazo/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await clicar(p, ITEM, 'A902.2612'); await foto(p, 'visao-detalhe'); const d = await texto(p, DET.trim());
    confere('detalhe: cliente, etapa, itens vendidos e a ajuda da etapa', /Concessionária Exemplo/.test(d) && /Para separar/.test(d) && /Rádio de exemplo/.test(d) && /separa: Telecom/.test(d) && /fechar o kit/.test(d), d);
    confere('detalhe: leva à separação e abre a OP', (await textos(p, DET + 'button')).join('|') === 'Ir para a separação|Abrir a OP', await textos(p, DET + 'button'));
    await clicar(p, ITEM, 'A901.2612'); confere('com o PCP só acompanha', (await textos(p, DET + 'button')).join('|') === 'Abrir a OP' && /só acompanha/.test(await texto(p, DET.trim())));
    await clicar(p, KPI, '2 Para instalar'); confere('o cartão filtra', (await textos(p, ITEM)).length === 2 && /Para instalar \(2\)/.test(await texto(p, '.acn-tel-quadro-cab'))); await clicar(p, '.acn-tel-quadro-cab button', 'Ver todas'); confere('Ver todas tira o filtro', (await textos(p, ITEM)).length === 8);
    await clicar(p, VISAO, 'Tabela'); await foto(p, 'visao-tabela'); confere('a tabela tem todas as colunas', (await textos(p, '.acn-tel-quadro th')).join('|').toLowerCase() === 'op|cliente|veículo / modelo|etapa|entrega prevista|ações' && (await p.$$('.acn-tel-quadro tbody tr')).length === 8, await textos(p, '.acn-tel-quadro th')); confere('a visão vai ao endereço', /ver=tabela/.test(await hash(p)), await hash(p));
    confere('tabela: Acompanhando onde não há o que fazer', (await textos(p, '.acn-tel-quadro td .acn-fraco')).filter(x => x === 'Acompanhando').length === 2);
    confere('análises e demandas continuam embaixo', /Análises e demandas/.test(await texto(p, '.acn-tel-titulo-demandas')) && await p.evaluate(() => !!(document.querySelector('.acn-tel-quadro').compareDocumentPosition(document.querySelector('.acn-tel-titulo-demandas')) & 4)));
    await clicar(p, '.acn-tel-quadro tbody button', 'Ir para a instalação', 1800); confere('vai à instalação', /#\/telecom\/instalacao/.test(await hash(p)), await hash(p)); await p.goBack(); await espera(1200); confere('o Voltar volta à Visão geral', !(await p.$('.acn-adp')) && !!(await p.$('.acn-tel-kpis')), await hash(p));
    await clicar(p, VISAO, 'Lista'); await clicar(p, ITEM, 'A906.2612'); await clicar(p, DET + 'button', 'Abrir a OP', 1200); confere('abre a OP pelo endereço', /#\/op\/A906/i.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}

async function campo() {
  const t = await abrirEm('/telecom/campo'), { p } = t;
  try {
    await foto(p, 'campo'); confere('viagens do Telecom e o que está sem viagem', /Viagens em curso · 3/i.test(await texto(p, '.acn-vn-grupo')) && /Sem viagem · 2/i.test(await texto(p, '.acn-vn-grupo')) && !/outro setor/.test(await texto(p, ITEM)), await textos(p, '.acn-vn-grupo'));
    confere('explica como a viagem nasce', /nasce sozinha quando o kit fecha/.test(await texto(p, '.acn-vn-painel')));
    await clicar(p, ITEM, 'Instalação de rádios'); confere('detalhe da viagem', /Provisionamento/.test(await texto(p, DET.trim())) && /A906\.2612/.test(await texto(p, DET.trim())) && (await textos(p, DET + 'button')).includes('Abrir a viagem'), await texto(p, DET.trim())); await foto(p, 'campo-viagem');
    await clicar(p, ITEM, 'Visita técnica'); confere('visita avulsa', /Visita avulsa/.test(await texto(p, DET.trim()))); await clicar(p, ITEM, 'Atendimento — Hospital'); confere('viagem sem data e com a OS', /sem data/.test(await texto(p, DET.trim())) && /OS-9002/.test(await texto(p, DET.trim())));
    confere('Criar viagem começa desligado', await p.evaluate(() => [...document.querySelectorAll('.acn-tel button')].find(b => b.innerText.trim() === 'Criar viagem')?.disabled === true));
    await clicar(p, ITEM, 'A960.2612'); await clicar(p, DET + 'button', 'Levar na viagem'); confere('marca pelo detalhe', await p.$eval('[aria-label="Levar a OP A960.2612 na viagem"]', e => e.checked)); confere('abrir a caixinha não troca o registro', /A960/.test(await texto(p, DET + 'h1')));
    await p.click('[aria-label="Levar a OS OS-9001 na viagem"]'); await espera(300); confere('marca pela caixinha', (await textos(p, '.acn-tel button')).includes('Criar viagem com os 2 marcados'), await textos(p, '.acn-tel .acn-vn-barra button'));
    await clicar(p, VISAO, 'Tabela'); await foto(p, 'campo-tabela'); confere('tabelas com todas as colunas e a marca mantida', (await textos(p, '.acn-tel-quadro th')).join('|').toLowerCase() === 'viagem|etapa|saída|ops e os do telecom|ações|levar|o quê|cliente|etapa' && (await p.$$('.acn-tel-quadro input:checked')).length === 2, await textos(p, '.acn-tel-quadro th'));
    await clicar(p, '.acn-tel button', 'Criar viagem com', 3500); confere('abre a Nova viagem com as ligações', /viagens/.test(await hash(p)) && /A960\.2612/.test(await texto(p, 'body')) && /OS-9001/.test(await texto(p, 'body')), await hash(p)); confere('nada foi gravado', !gravou(t, 'POST', /viagens/).length); semErro(t);
  } finally { await t.browser.close(); }
}
async function campo2() {
  const t = await abrirEm('/telecom/campo?ver=tabela'), { p } = t;
  try {
    await clicar(p, '.acn-tel tbody button', 'Abrir a viagem', 2500); confere('abre a viagem pelo endereço', /viagem\/00000000/.test(await hash(p)), await hash(p));
    await p.goto('about:blank'); await p.goto(BASE + '#/telecom/campo', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM); await espera(1500);
    await clicar(p, '.acn-tel button', 'Nova visita avulsa', 3500); confere('visita avulsa abre a Nova viagem marcada', /viagens/.test(await hash(p)) && await p.evaluate(() => [...document.querySelectorAll('label')].some(l => /Atendimento do Telecom/.test(l.innerText) && l.querySelector('input')?.checked)), await hash(p));
    await p.goto('about:blank'); await p.goto(BASE + '#/telecom/campo', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM); await espera(1500); await clicar(p, '.acn-tel button', 'Abrir a tela Viagens', 2500); confere('abre a tela Viagens', /#\/viagens/.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}

const MENUS = { 'Shopping Exemplo': 'Abrir e anotar|Fazer a cotação|Enviar proposta|Abrir no CRM|Registrar perda|O cliente desistiu', 'Hotel Proposta': 'Abrir e anotar|Cotação (Formação de Preços)|Pedido fechado|Abrir no CRM|Registrar perda|O cliente desistiu', 'Clube Fechado': 'Abrir e anotar|Fazer a cotação|Lançar OP|Abrir no CRM', 'Mercado Com OP': 'Abrir e anotar|Fazer a cotação|Lançar outra OP|Abrir no CRM', 'Escola Faturada': 'Abrir e anotar|Abrir no CRM', 'Posto Perdido': 'Abrir e anotar|Abrir no CRM', 'Bar Desistente': 'Abrir e anotar|Reativar contato|Abrir no CRM' };
const PASSO = { 'Shopping Exemplo': 'Enviar proposta', 'Hotel Proposta': 'Pedido fechado', 'Clube Fechado': 'Lançar OP', 'Bar Desistente': 'Reativar contato' };
async function quadro() {
  const t = await abrirEm('/telecom/vendas'), { p } = t;
  try {
    await foto(p, 'vendas'); confere('abre no quadro, com as cinco etapas', (await textos(p, '.acn-vn-coluna h4')).join('|') === 'Lead|Proposta enviada|Pedido fechado|Faturado|Perdido' && (await textos(p, '.acn-vn-coluna > header em')).join('|') === '3|1|2|1|2', await textos(p, '.acn-vn-coluna > header'));
    confere('o resumo', /4 contato\(s\) em andamento · 1 com o contato atrasado · 1 parado\(s\)/.test(await texto(p, '.acn-vtel-resumo')), await texto(p, '.acn-vtel-resumo'));
    for (const [nome, m] of Object.entries(MENUS)) { const r = await marcar(p, '[data-teste=vtel-card]', nome); const l = (await menuDe(p, r)).join('|'); confere('menu do cartão: ' + nome, l === m, l); }
    const c = async n => texto(p, (await marcar(p, '[data-teste=vtel-card]', n)).trim());
    confere('cartão: valor, contato, próximo e temperatura', /12\.500,00/.test(await c('Shopping Exemplo')) && /Contato Exemplo/.test(await c('Shopping Exemplo')) && /Próximo contato: .* às 14:00/.test(await c('Shopping Exemplo')) && /Morno/.test(await c('Shopping Exemplo')), await c('Shopping Exemplo'));
    confere('cartão: atrasado e parado', /Contato atrasado: /.test(await c('Condomínio Atrasado')) && /Parado há 9 dias/.test(await c('Empresa Parada'))); confere('cartão: PV, cotação e OP', /PV 1901/.test(await c('Hotel Proposta')) && /Cotação \(2 versões\)/.test(await c('Hotel Proposta')) && /Sem OP/.test(await c('Clube Fechado')) && /OP A1903\.2612/.test(await c('Mercado Com OP')) && /Desistiu/.test(await c('Bar Desistente')));
    await clicar(p, '.acn-vtel-focos button', 'Retornos de hoje (1)'); confere('foco: hoje', (await textos(p, '[data-teste=vtel-card]')).length === 1); await clicar(p, '.acn-vtel-focos button', 'Contato atrasado (1)'); confere('foco: atrasado', /Condomínio Atrasado/.test(await texto(p, '[data-teste=vtel-card]'))); await clicar(p, '.acn-vtel-focos button', 'Parados há 7+ dias (1)'); confere('foco: parados', /Empresa Parada/.test(await texto(p, '[data-teste=vtel-card]'))); await clicar(p, '.acn-vtel-focos button', 'Todos');
    await p.type('.acn-vtel .acn-vn-busca input', 'condominio'); await espera(400); confere('a busca não liga para acento', (await textos(p, '[data-teste=vtel-card]')).length === 1); await clicar(p, '[aria-label="Limpar a busca"]');
    await clicar(p, (await marcar(p, '[data-teste=vtel-card]', 'Hotel Proposta')) + '.acn-vtel-valor'); confere('clicar no cartão abre o contato', !!(await p.$(J('Contato').trim()))); confere('o menu não abre o contato por baixo', (await p.$$('[role=dialog]')).length === 1);
    confere('contato: andamento ao lado e os itens separados', /Etapa: Enviado/.test(await texto(p, '[data-teste=vtel-andamento]')) && (await p.$$('.acn-vtel-item')).length === 2 && await p.$eval('[aria-label="Quantidade do item 1"]', e => e.value) === '10'); await foto(p, 'contato');
    await clicar(p, J('Contato') + 'button', 'Fechar'); confere('fecha', !(await p.$(J('Contato').trim()))); await clicar(p, '[data-teste=vtel-card] .acn-selo, [data-teste=vtel-card] button', 'Cotação', 2500); confere('o selo abre a cotação', !!(await p.$('[data-teste=vtel-cotacao]')) && !(await p.$('[data-teste=vtel-janela]'))); await foto(p, 'cotacao'); await clicar(p, '[data-teste=vtel-cotacao] .acn-modal-rodape button', 'Fechar', 900); semErro(t);
  } finally { await t.browser.close(); }
}
async function lista() {
  const t = await abrirEm('/telecom/vendas/lista'), { p } = t;
  try {
    await foto(p, 'vendas-lista'); confere('em aberto à vista, faturado e perdido recolhidos', (await textos(p, ITEM)).length === 6 && /Perdido · 2/i.test(await texto(p, '.acn-vn-grupo')), await textos(p, '.acn-vn-grupo'));
    await clicar(p, '.acn-vn-grupo', 'Perdido'); await clicar(p, '.acn-vn-grupo', 'Faturado'); confere('abre os grupos', (await textos(p, ITEM)).length === 9);
    for (const [nome, m] of Object.entries(MENUS)) { await clicar(p, ITEM, nome, 700); const l = (await menuDe(p, DET)).join('|'), b = (await textos(p, DET + '.acn-vn-acoes .acn-b')).filter(x => !/^Mais/.test(x)); confere('detalhe: o mesmo menu do cartão: ' + nome, l === m, l); confere('detalhe: o próximo passo: ' + nome, b.join('|') === [PASSO[nome], 'Abrir e anotar'].filter(Boolean).join('|'), b); }
    await clicar(p, ITEM, 'Posto Perdido', 700); confere('o motivo da perda', /Preço/.test(await texto(p, DET + '.acn-vn-faixa'))); await clicar(p, ITEM, 'Condomínio Atrasado', 700); await foto(p, 'vendas-detalhe'); const d = await texto(p, DET.trim());
    confere('detalhe: alerta, itens, contato e andamento', /Contato atrasado/.test(d) && /10x rádio portátil/.test(d) && /contato@exemplo\.invalid/.test(d) && /Etapa: Enviado/.test(d) && /Vendedora Exemplo/.test(d), d);
    await clicar(p, VISAO, 'Tabela'); await foto(p, 'vendas-tabela'); confere('tabela: as colunas de sempre e o endereço', (await textos(p, '.acn-vtel-tabela th')).join('|').toLowerCase() === 'cliente|assunto|contato|etapa|valor|próximo contato|responsável|ações' && (await p.$$('.acn-vtel-tabela tbody tr')).length === 9 && /vendas\/tabela/.test(await hash(p)), await textos(p, '.acn-vtel-tabela th'));
    confere('tabela: o mesmo menu', (await menuDe(p, await marcar(p, '.acn-vtel-tabela tbody tr', 'Clube Fechado'))).join('|') === MENUS['Clube Fechado']); await clicar(p, '.acn-vtel-tabela tbody tr', 'Clube Fechado'); confere('tabela: a linha abre o contato', !!(await p.$('[data-teste=vtel-janela]'))); await clicar(p, J('Contato') + 'button', 'Fechar');
    await clicar(p, VISAO, 'Perdas'); await foto(p, 'vendas-perdas'); confere('perdas: total, motivos e linhas', /2 contato\(s\) encerrado\(s\) · R\$ 4\.000,00/.test(await texto(p, '[data-teste=vtel-perdas]')) && /Escrito sem a lista/.test(await texto(p, '.acn-vtel-motivos')) && /Adiou a obra/.test(await texto(p, '.acn-vtel-tabela')) && !(await textos(p, '.acn-vtel-focos')).length, await texto(p, '[data-teste=vtel-perdas]'));
    await clicar(p, '[data-teste=vtel-perdas] .acn-chips button', 'Tudo'); await clicar(p, '[data-teste=vtel-perdas] tbody tr', '', 600); confere('perdas: a linha abre o contato', !!(await p.$('[data-teste=vtel-janela]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function gravar() {
  const t = await abrirEm('/telecom/vendas'), { p } = t; const card = n => marcar(p, '[data-teste=vtel-card]', n); const aviso = () => texto(p, '[class*=acn-aviso], [class*=toast], [role=alert], [role=status]');
  try {
    await clicar(p, '.acn-tel button', 'Novo contato'); await foto(p, 'novo'); await clicar(p, J('Novo contato') + 'button', 'Lançar contato'); confere('novo contato: diz o que falta', /Preencha o cliente/.test(await aviso()), await aviso()); confere('e não grava', !gravou(t, 'POST', /crm_oportunidades/).length);
    await por(p, '#vt-orgao', 'Hospital Exemplo'); await por(p, '#vt-titulo', 'Rádios'); await por(p, '#vt-nome', 'Contato'); await por(p, '#vt-mail', 'a@exemplo.invalid'); await p.type('[aria-label="Descrição do item 1"]', 'radio'); await espera(900); confere('busca o item no cadastro', /9001/.test(await texto(p, '[data-teste=vtel-sugestoes]'))); await p.evaluate(() => document.querySelector('[data-teste=vtel-sugestoes] > div').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(200);
    await p.click('.modal-overlay', { offset: { x: 5, y: 5 } }).catch(() => {}); await espera(500); confere('clicar fora com algo digitado pergunta', /Continuar na janela/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Continuar');
    await clicar(p, J('Novo contato') + 'button', 'Lançar contato', 1500); const novo = [].concat(gravou(t, 'POST', /crm_oportunidades/)[0]?.corpo || {})[0]; confere('novo contato grava em Lead, marcado do Telecom', novo.orgao === 'Hospital Exemplo' && novo.setor_venda === 'telecom' && novo.estagio_id === est('lead') && novo.objeto_principal === '1x RÁDIO PORTÁTIL DE EXEMPLO', novo);
    await clicar(p, (await card('Shopping Exemplo')) + '.acn-vn-kc-codigo', ''); await por(p, J('Contato') + 'textarea', 'nota de prova'); await espera(200); await clicar(p, J('Contato') + 'button', 'Salvar anotação', 1200); confere('anotação grava no histórico e conta como movimento', gravou(t, 'POST', /crm_historico/)[0]?.corpo.texto === 'nota de prova' && gravou(t, 'PATCH', /crm_oportunidades/).length === 1, t.gravacoes.map(g => g.url)); await por(p, '#vt-titulo', 'Assunto novo'); await clicar(p, J('Contato') + 'button', 'Gravar', 1500); confere('contato grava os campos', gravou(t, 'PATCH', /crm_oportunidades/)[1]?.corpo.titulo === 'Assunto novo' && gravou(t, 'PATCH', /crm_oportunidades/)[1].corpo.valor_registrado === 12500, gravou(t, 'PATCH', /crm_oportunidades/)[1]);
    await item(p, await card('Shopping Exemplo'), 'Enviar proposta'); await foto(p, 'enviar'); confere('enviar: a temperatura já vem', !!(await p.$(J('Enviar proposta') + '[aria-pressed=true]'))); await clicar(p, J('Enviar proposta') + 'button', 'Confirmar envio'); confere('enviar sem PV não grava', /4 dígitos/.test(await aviso()));
    await p.type('#vt-pv', '1999'); await clicar(p, J('Enviar proposta') + 'button', 'Confirmar envio', 1800); const env = gravou(t, 'PATCH', /crm_oportunidades/)[2]; confere('enviar grava conferindo a etapa, com agenda e histórico', env?.corpo.numero_pv === '1999' && env.corpo.estagio_id === est('enviado') && env.url.includes('estagio_id=eq.' + est('lead')) && gravou(t, 'POST', /agenda_compromissos/).length === 1 && gravou(t, 'POST', /crm_historico/).length === 2, env);
    await item(p, await card('Shopping Exemplo'), 'Registrar perda'); await foto(p, 'perda'); await clicar(p, J('Registrar perda') + '.acn-modal-rodape button', 'Confirmar'); confere('perda sem motivo não grava', gravou(t, 'PATCH', /crm_oportunidades/).length === 3); await p.select('#vt-motivo', 'Preço'); await por(p, '#vt-motivo-detalhe', 'muito alto'); await espera(800); await clicar(p, J('Registrar perda') + '.acn-modal-rodape button', 'Confirmar', 1800); confere('perda grava o motivo', gravou(t, 'PATCH', /crm_oportunidades/)[3]?.corpo.motivo_perda === 'Preço — muito alto' && gravou(t, 'PATCH', /crm_oportunidades/)[3].corpo.estagio_id === est('perdido'), gravou(t, 'PATCH', /crm_oportunidades/)[3]);
    await item(p, await card('Shopping Exemplo'), 'O cliente desistiu'); confere('desistência', !!(await p.$(J('O cliente desistiu').trim()))); await clicar(p, J('O cliente desistiu') + 'button', 'Cancelar');
    await item(p, await card('Bar Desistente'), 'Reativar'); await espera(800); confere('reativar volta a Lead', gravou(t, 'PATCH', /crm_oportunidades/)[4]?.corpo.estagio_id === est('lead'), gravou(t, 'PATCH', /crm_oportunidades/).length);
    await item(p, await card('Hotel Proposta'), 'Pedido fechado'); await foto(p, 'fechar'); await clicar(p, J('Pedido fechado') + '.acn-chips button', 'Detech'); await clicar(p, J('Pedido fechado') + 'button', 'Fechar pedido', 3500); const fec = gravou(t, 'PATCH', /crm_oportunidades/)[5]; confere('pedido fechado grava a empresa e a etapa', fec?.corpo.empresa_vencedora === 'DETECH' && fec.corpo.estagio_id === est('ganho'), fec); await foto(p, 'nova-op'); confere('e abre a Nova OP já preenchida', /Hotel Proposta/.test(await p.evaluate(() => [...document.querySelectorAll('.acn-nop-ov input')].map(i => i.value).join('|') + document.querySelector('.acn-nop-ov')?.innerText)) && /1901/.test(await p.evaluate(() => [...document.querySelectorAll('.acn-nop-ov input')].map(i => i.value).join('|')))); confere('a Nova OP tem a moldura nova dela, por cima da tela', await p.evaluate(() => { const m = document.querySelector('.acn-nop-ov'); return !!m && m.classList.contains('acn-vn') && !m.parentElement.closest('.acn-vn'); })); semErro(t);
  } finally { await t.browser.close(); }
}
async function filtrado() {   // o contato aberto na Lista que sai do filtro: o detalhe tem de acompanhar a última leitura
  const c = JSON.parse(JSON.stringify(CARDS)), alvo = c.find(x => x.orgao === 'Condomínio Atrasado'); let hist = [];
  const t = await abrirEm('/telecom/vendas/lista', { simular: (u, r) => (/\/crm_oportunidades\?/.test(u) && /setor_venda=eq\.telecom/.test(u) ? { body: c } : /\/crm_historico\?/.test(u) ? { body: hist } : dados.simular(u, r)), escritaSimulada: (u, m, corpo, cab) => { const b = JSON.parse(corpo || 'null'); if (m === 'PATCH' && /crm_oportunidades/.test(u) && u.includes(alvo.id)) Object.assign(alvo, b); if (m === 'POST' && /crm_historico/.test(u)) hist = [{ id: 'h' + hist.length, criado_em: new Date().toISOString(), ...[].concat(b)[0] }, ...hist]; return ESCRITA(u, m, corpo, cab); } }), { p } = t;
  try {
    await clicar(p, '.acn-vtel-focos button', 'Contato atrasado (1)'); await clicar(p, ITEM, 'Condomínio Atrasado', 700); await clicar(p, DET + 'button', 'Enviar proposta'); await p.type('#vt-pv', '1977'); await por(p, '#vt-env-dia', dados.dia(8)); await espera(200); await clicar(p, J('Enviar proposta') + 'button', 'Confirmar envio', 2200);
    const d = await texto(p, DET.trim()); confere('saiu do filtro: o detalhe mostra a etapa e a data novas', !(await textos(p, ITEM)).length && /Proposta enviada/.test(d) && /PV 1977/.test(d) && !/Contato atrasado:/.test(d) && (await textos(p, DET + '.acn-vn-acoes .acn-b'))[0] === 'Pedido fechado', d); await clicar(p, DET + 'button', 'Abrir e anotar'); confere('e a janela abre com a data nova, não com a antiga', await p.$eval('#vt-prox', e => e.value) === dados.dia(8), await p.$eval('#vt-prox', e => e.value));
    await por(p, J('Contato') + 'textarea', 'liguei hoje'); await espera(200); await clicar(p, J('Contato') + 'button', 'Salvar anotação', 1200); await clicar(p, J('Contato') + '.acn-modal-rodape button', 'Fechar', 1800); confere('a anotação aparece no detalhe ao fechar', /liguei hoje/.test(await texto(p, DET.trim())), await texto(p, DET.trim())); semErro(t);
  } finally { await t.browser.close(); }
}
async function lancar() {
  const { USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
  const t = await abrirEm('/telecom/vendas', { usuario: { ...USUARIO_ADMIN, abas_permitidas: [...(USUARIO_ADMIN.abas_permitidas || []), 'crm'] } }), { p } = t;
  try {
    await item(p, await marcar(p, '[data-teste=vtel-card]', 'Mercado Com OP'), 'Lançar outra OP'); confere('com OP, pergunta antes', /já tem a OP A1903\.2612/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar'); confere('cancelar não abre', !(await p.$('.acn-nop-ov')));
    await item(p, await marcar(p, '[data-teste=vtel-card]', 'Clube Fechado'), 'Lançar OP'); await espera(2500); confere('sem OP, abre direto', !!(await p.$('.acn-nop-ov'))); await p.goto('about:blank'); await p.goto(BASE + '#/telecom/vendas', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('[data-teste=vtel-card]'); await espera(1500);
    await item(p, await marcar(p, '[data-teste=vtel-card]', 'Hotel Proposta'), 'Abrir no CRM'); await espera(1800); confere('abre no CRM', /#\/crm/.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const erro = { status: 500, body: { message: 'leitura de prova recusada' } }, quando = r => u => (r.test(u) ? erro : dados.simular(u));
  const t = await abrirEm('/telecom', { simular: quando(/\/oples\?/) }); try { confere('visão: diz que não leu, nunca que não há', /Não foi possível ler as OPs do Telecom/.test(await texto(t.p, '.acn-tel .acn-faixa')) && /Sem leitura das OPs/.test(await texto(t.p, '.acn-tel-quadro')) && (await textos(t.p, ABA)).includes('Instalação'), await textos(t.p, ABA)); } finally { await t.browser.close(); }
  const c = await abrirEm('/telecom/campo', { simular: quando(/\/viagens\?/) }); try { confere('campo: diz que não leu', /Não foi possível ler as viagens/.test(await texto(c.p, '.acn-tel .acn-faixa')) && /Sem leitura das viagens/.test(await texto(c.p, '.acn-vn-itens'))); } finally { await c.browser.close(); }
  const v = await abrirEm('/telecom/vendas/lista', { simular: quando(/\/crm_oportunidades\?/) }); try { confere('vendas: diz que não leu', /Não consegui ler os contatos/.test(await texto(v.p, '.acn-tel .acn-faixa')) && !/Nenhum contato ainda/.test(await texto(v.p, '.acn-tel')) && /Não foi possível ler/.test(await texto(v.p, '.acn-vn-itens')), await texto(v.p, '.acn-vtel')); } finally { await v.browser.close(); }
  const o = await abrirEm('/telecom/vendas', { simular: quando(/\/oples\?.*crm_oportunidade_id/) }); try { confere('vendas: sem ler as OPs não afirma "Sem OP"', !/Sem OP/.test(await texto(o.p, '[data-teste=vtel-card]'))); await item(o.p, await marcar(o.p, '[data-teste=vtel-card]', 'Clube Fechado'), 'Lançar OP'); confere('e pergunta antes de lançar', /Não consegui conferir se este contato já tem OP/.test(await texto(o.p, '.acn-dialogo'))); } finally { await o.browser.close(); }
}
async function abas() {
  const t = await abrirEm('/telecom/separacao'), { p } = t;
  try {
    await espera(1500); await foto(p, 'separacao'); confere('separação: a tela de sempre, fora da moldura nova', await p.evaluate(() => { const c = document.querySelector('.acn-tel > .acn-vn-conteudo'); return !!c && !c.closest('.acn-vn') && c.innerText.length > 100; }) && /A902\.2612/.test(await texto(p, '.acn-tel')), (await texto(p, '.acn-tel')).slice(0, 300)); confere('separação: as abas são as novas', !!(await p.$('.acn-tel .acn-vn .acn-vn-abas')));
    await clicar(p, ABA, 'Instalação', 1800); await foto(p, 'instalacao'); confere('instalação ocupa a altura da janela', await p.$eval('.acn-adp-dentro', e => { const r = e.getBoundingClientRect(); return Math.abs(r.bottom - innerHeight) < 4 && r.width > innerWidth - 130; }), await p.$eval('.acn-adp-dentro', e => e.getBoundingClientRect().toJSON()));
    await clicar(p, '.acn-adp .acn-vn-visao button', 'Demandas', 1200); confere('instalação: demandas e histórico rolam por dentro', await p.$eval('.acn-adp-dentro', e => getComputedStyle(e).overflowY === 'auto' && e.getBoundingClientRect().bottom <= innerHeight + 2)); await foto(p, 'instalacao-demandas');
    await p.goto('about:blank'); await p.goto(BASE + '#/telecom/demandas', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(KPI); confere('o endereço antigo das demandas abre a Visão geral', /Visão geral/.test(await texto(p, '.acn-set-abas [aria-selected=true]'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function operador() {   // o operador de vendas: Telecom sem a aba CRM
  const t = await abrirEm('/telecom/vendas', { usuario: { id: '00000000-0000-4000-8000-0000000000aa', nome: 'Operadora Exemplo', email: 'operadora@exemplo.invalid', perfil: 'Telecom', ativo: true, abas_permitidas: ['telecom'], ver_valores: false } }), { p } = t;
  try { confere('operador vê o quadro', (await textos(p, '[data-teste=vtel-card]')).length === 9); await item(p, await marcar(p, '[data-teste=vtel-card]', 'Hotel Proposta'), 'Abrir no CRM'); confere('sem a aba CRM, avisa e fica', /não tem a aba CRM/.test(await texto(p, 'body')) && /telecom/.test(await hash(p))); await foto(p, 'operador'); semErro(t); } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/telecom', o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  const ir = async r => { await p.evaluate(x => { location.hash = '#/telecom' + x; }, r); await espera(1800); };
  const volta = async () => { if (estreito) await clicar(p, '.acn-vn-voltar', '', 400); };
  try {
    await mede('visao', '.acn-set-abas, .acn-tel-kpis, .acn-tel-quadro'); await clicar(p, ITEM, 'A902.2612'); await mede('visao-detalhe', '.acn-tel-quadro'); await volta(); await clicar(p, VISAO, 'Tabela'); await mede('visao-tabela', '.acn-tel-quadro');
    await ir('/vendas'); await mede('vendas', '.acn-tel'); await ir('/vendas/lista'); await mede('vendas-lista', '.acn-tel'); await clicar(p, ITEM, 'Condomínio Atrasado', 700); await mede('vendas-detalhe', '.acn-tel'); await volta(); await ir('/vendas/tabela'); await mede('vendas-tabela', '.acn-tel'); await ir('/vendas/perdas'); await mede('vendas-perdas', '.acn-tel');
    await ir('/vendas'); await clicar(p, '[data-teste=vtel-card] .acn-vn-kc-codigo', 'Shopping Exemplo', 700); await mede('contato', '[data-teste=vtel-janela]'); await clicar(p, J('Contato') + '.acn-modal-rodape button', 'Fechar'); await item(p, await marcar(p, '[data-teste=vtel-card]', 'Shopping Exemplo'), 'Enviar proposta'); await mede('enviar', '[data-teste=vtel-enviar]'); await clicar(p, J('Enviar proposta') + 'button', 'Cancelar');
    await ir('/campo'); await mede('campo', '.acn-tel'); await clicar(p, ITEM, 'A960.2612'); await mede('campo-detalhe', '.acn-tel'); await volta(); await clicar(p, VISAO, 'Tabela'); await mede('campo-tabela', '.acn-tel'); await ir('/instalacao'); await mede('instalacao', '.acn-tel'); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { visao, campo, campo2, quadro, lista, gravar, filtrado, lancar, falha, abas, operador, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
