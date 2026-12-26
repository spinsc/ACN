// Testa os Serviços de terceiros no visual novo (etapa 11): Quadro, Agenda, Lista, Tabela, filtros, pagamento em lote, ordens de pintura, cadastros, modelo do contrato, relatório e as janelas.
// O banco é o de mentira do manual (terceiros_dados_inventados.cjs): guarda o que a tela grava, confere a permissão e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_terceiros_vn.cjs     SO=quadro|lista|proteger|tabela|lote|ordens|cadastros|modelo|operador|falha|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./terceiros_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem ' + x); const P = i.tagName === 'TEXTAREA' ? HTMLTextAreaElement : i.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'terc-' + n + '.png') }) : null);
const hash = p => p.evaluate(() => location.hash);
const PRONTO = '.acn-terc .acn-terc-card, .acn-terc .acn-vn-item, .acn-terc table, .acn-terc .acn-faixa, .acn-terc-agenda, .acn-tcv-pagina';
async function abrirEm(rota, o = {}) {
  const b = D.criar({ quem: o.usuario }); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 60000 }); await espera(900);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(600); }
  return { ...t, p, b };
}
const ITEM = '.acn-terc .acn-vn-item-abrir', VISAO = '.acn-terc .acn-vn-visao button', ABA = '.acn-terc [role=tab]', DET = '.acn-vn-detalhe ', MENU = '[role=menuitem]', J = '[role=dialog] ';
const abrirItem = async (p, trecho) => { await p.evaluate((s, t) => { const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(t)); if (!e) throw new Error('sem a linha ' + t); e.click(); }, ITEM, trecho); await espera(500); };
const cartao = s => `.acn-terc-card[data-servico="${s.id}"] `;
const menuDe = async (p, raiz) => { await clicar(p, raiz + 'button[aria-label^="Ações d"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(150); return l; };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const arrastar = (p, de, para) => p.evaluate((a, col) => {
  const c = document.querySelector(a), alvo = document.querySelector(`.acn-vn-coluna[data-coluna="${col}"]`), dt = new DataTransfer(), ev = (e, n) => e.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt }));
  ev(c, 'dragstart'); return new Promise(r => setTimeout(() => { ev(alvo, 'dragover'); setTimeout(() => { const m = alvo.hasAttribute('data-alvo'); ev(alvo, 'drop'); ev(c, 'dragend'); setTimeout(() => r(m), 500); }, 80); }, 80));
}, de.trim(), para);

async function quadro() {
  const t = await abrirEm('/terceiros'), { p, b } = t;
  try {
    const cols = await p.evaluate(() => [...document.querySelectorAll('.acn-vn-coluna')].map(c => c.querySelector('h4').innerText + ' ' + c.querySelector('em').innerText));
    confere('cinco colunas com a contagem dos carros', cols.join('|') === 'A definir 11|Agendado 10|Realizado 7|Pagamento solicitado 1|Pago 1', cols);
    confere('as abas e as contagens', (await textos(p, ABA)).join('|') === 'Serviços 21|Relatório do mês|Ordens de pintura 2|Prestadores 5|Tipos de serviço 9|Modelo do contrato', await textos(p, ABA));
    confere('as quatro visões', (await textos(p, VISAO)).join('|') === 'Quadro|Agenda|Lista|Tabela');
    confere('os contadores', (await textos(p, '[aria-label=Pendências] button')).join('|') === 'Tudo|Sem prestador 8|Sem data 11|Atrasados 3|Choque de data 2|A pagar 6', await textos(p, '[aria-label=Pendências] button'));
    const tom = s => p.$eval(cartao(s).trim(), e => e.dataset.tom);
    confere('vermelho só no atrasado e no choque; hoje em âmbar; A definir sem cor', await tom(b.S.atras) === 'ruim' && await tom(b.S.c1) === 'ruim' && await tom(b.S.hoje) === 'atencao' && await tom(b.S.fun) === 'neutro', [await tom(b.S.atras), await tom(b.S.hoje), await tom(b.S.fun)]);
    const c = await texto(p, cartao(b.S.mec)); confere('o cartão diz veículo, prestador, dia, saída da vistoria, quem pediu e valor', /S10 · JKL4M56/.test(c) && /Mecânica do Vale/.test(c) && /dia todo/.test(c) && /No prestador desde/.test(c) && /Bruno SAC/.test(c) && /R\$ 1\.200,00/.test(c), c);
    confere('o cartão do grupo soma os carros', /3 carros/.test(await texto(p, '.acn-terc-grupo')) && /TS-00001 a TS-00003/.test(await texto(p, '.acn-terc-grupo')));
    confere('menu do agendado', JSON.stringify(await menuDe(p, cartao(b.S.hoje))) === JSON.stringify(['Abrir', 'Imprimir contrato', 'Dar como realizado', 'Reagendar (outro dia, período ou prestador)', 'Voltar para A definir (tira o dia marcado)', 'Cancelar o serviço']), await menuDe(p, cartao(b.S.hoje)));
    confere('arrastar marca a coluna', await arrastar(p, cartao(b.S.hoje), 'realizado')); confere('soltar em Realizado abre a janela', /Dar como realizado/.test(await texto(p, J)));
    await por(p, '#terc-re-valor', '850'); await clicar(p, J + '.acn-modal-rodape button', 'Dar como realizado', 900); confere('gravou: foi para Realizado', b.S.hoje.status === 'realizado' && b.S.hoje.valor_final === 850 && await p.$eval(cartao(b.S.hoje).trim(), e => e.closest('[data-coluna]').dataset.coluna) === 'realizado', b.S.hoje.status);
    await arrastar(p, cartao(b.S.fun), 'pago'); confere('soltar em Pago é recusado com o porquê', /Quem põe o serviço em "Pago" é o Financeiro/.test(await texto(p, '.acn-aviso')) && b.S.fun.status !== 'realizado', await texto(p, '.acn-aviso'));
    await arrastar(p, cartao(b.S.r1), 'pagamento_pedido'); confere('soltar em Pagamento solicitado abre o pedido', /Pedir pagamento/.test(await p.evaluate(() => document.querySelector('[role=dialog]')?.getAttribute('aria-label') || ''))); await clicar(p, J + 'button', 'Cancelar');
    await clicar(p, cartao(b.S.fun) + '.acn-vn-kc-codigo', '', 700); confere('o nome abre a janela do serviço, com o endereço', /TS-00005/.test(await texto(p, J)) && (await hash(p)) === '#/terceiros/servico/' + b.S.fun.id, await hash(p));
    await clicar(p, J + 'button', 'Ver o histórico', 700); confere('o histórico', /Pedido/.test(await texto(p, '.acn-terc-historico'))); await clicar(p, J + 'button', 'Editar dados'); await por(p, '#terc-e-obs', 'Outra observação'); await clicar(p, J + 'button', 'Salvar alterações', 800);
    confere('editar grava e volta à leitura', b.S.fun.observacao === 'Outra observação' && /Outra observação/.test(await texto(p, J)), b.S.fun.observacao);
    await clicar(p, J + 'button[aria-label=Fechar]', '', 500); confere('o X fecha e o endereço volta', !(await p.$('[role=dialog]')) && (await hash(p)) === '#/terceiros', await hash(p));
    await clicar(p, '.acn-terc-grupo .acn-vn-kc-codigo', '', 700); confere('o cartão do grupo abre os carros', (await p.$$(J + 'tr[data-servico]')).length === 3); await clicar(p, J + 'button', 'Ajustar os marcados'); await por(p, '#terc-g-prest', b.P.PA.id); await clicar(p, J + 'button', 'Aplicar a 3', 500); await clicar(p, '.acn-dialogo button', 'OK', 900).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 900));
    confere('ajustar os três de uma vez', b.S.g.every(s => s.prestador_id === b.P.PA.id), b.S.g.map(s => s.prestador_id)); semErro(t);
  } finally { await t.browser.close(); }
}
async function lista() {
  const t = await abrirEm('/terceiros/lista'), { p, b } = t;
  try {
    confere('grupos por etapa, com Pago recolhido', (await textos(p, '.acn-vn-grupo')).join('|').toLowerCase() === 'a definir · 7|agendado · 7|realizado · 6|pagamento solicitado · 1|pago · 1', await textos(p, '.acn-vn-grupo'));
    const menuEBotoes = async (s, trecho) => { await clicar(p, VISAO, 'Quadro', 600); const m = await menuDe(p, cartao(s)); await clicar(p, VISAO, 'Lista', 600); await abrirItem(p, trecho); const bt = await textos(p, DET + 'button'); return { falta: m.filter(x => x !== 'Abrir' && !bt.includes(x)), m, bt }; };
    for (const [k, tr] of [['fun', 'A1760'], ['hoje', 'A1700'], ['atras', 'A1650'], ['r1', b.S.r1.numero], ['mec', 'A1740'], ['e4', 'D0900']]) { const r = await menuEBotoes(b.S[k], tr); confere(`${k}: tudo do menu do cartão está em botão ao lado da Lista`, !r.falta.length && r.m.length > 2, r); }
    await abrirItem(p, 'A1760'); await foto(p, 'lista'); let d = await texto(p, DET);
    confere('o detalhe tem os dados da janela', ['TS-00005 · Funilaria', 'Pintura Rápida', 'Levar o desenho impresso', 'Porta direita', 'orcamento.pdf', 'R$ 700,00', 'Ver o histórico', 'Anexar arquivos', 'Baixar todos (2)'].every(x => d.includes(x)), d);
    await clicar(p, DET + 'button', 'Editar dados', 700); await p.goBack(); await espera(500); await p.goForward(); await espera(900); confere('fechada pelo Voltar, a janela reabre na ficha', /TS-00005/.test(await texto(p, J)) && !(await p.$(J + '#terc-e-desc'))); await clicar(p, J + 'button[aria-label=Fechar]', '', 500);
    await clicar(p, DET + 'button[aria-label^="Tirar o anexo"]', '', 400); await clicar(p, '.acn-dialogo button', 'Cancelar', 400); await abrirItem(p, 'A1740'); confere('mexer nos anexos não conta como mudança por salvar', !(await p.$('.acn-dialogo')) && /A1740/.test(await texto(p, DET)), await texto(p, '.acn-dialogo')); await abrirItem(p, 'A1760');
    await clicar(p, DET + 'button', 'Editar dados', 700); confere('Editar dados abre a janela já na edição', !!(await p.$(J + '#terc-e-desc'))); await por(p, '#terc-e-desc', 'Funilaria das duas laterais'); await clicar(p, J + 'button', 'Salvar alterações', 900); await clicar(p, J + 'button[aria-label=Fechar]', '', 500);
    confere('o detalhe mostra o que foi gravado', /Funilaria das duas laterais/.test(await texto(p, DET)) && b.S.fun.descricao === 'Funilaria das duas laterais');
    await clicar(p, DET + 'button', 'Dar como realizado', 500); await por(p, '#terc-re-valor', '700'); await clicar(p, J + '.acn-modal-rodape button', 'Dar como realizado', 1000);
    d = await texto(p, DET); confere('o serviço que andou continua aberto ao lado, com os passos novos', /TS-00005/.test(d) && /Reabrir/.test(d) && /Pedir pagamento/.test(d) && !/Agendar \(/.test(d), d);
    await clicar(p, DET + 'button', 'Reabrir', 400); await p.type('.acn-dialogo input, .acn-dialogo textarea', 'Ficou uma marca na porta'); await clicar(p, '.acn-dialogo button', 'OK', 900).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 900)); confere('reabrir com motivo', b.S.fun.status === 'agendado', b.S.fun.status);
    await abrirItem(p, '3 carros · venda A1673'); d = await texto(p, DET); confere('o grupo ao lado: carros, passos e ajuste', (await p.$$(DET + 'tr[data-servico]')).length === 3 && /3 de 3 carros marcados/.test(d) && /Ajustar os marcados/.test(d) && /Imprimir contrato/.test(d), d);
    await clicar(p, DET + 'tbody input[type=checkbox]'); await clicar(p, DET + 'button', 'Agendar', 500); await por(p, '#terc-ag-prest', b.P.PA.id); await por(p, '#terc-ag-dia', b.dia(5)); await clicar(p, J + 'button', 'Tarde'); await clicar(p, J + '.acn-modal-rodape button', 'Agendar', 1000);
    confere('agendar só os marcados do grupo', b.S.g.map(s => s.status).join() === 'solicitado,agendado,agendado', b.S.g.map(s => s.status)); confere('o detalhe segue num cartão da mesma venda', /A1673/.test(await texto(p, DET)));
    await p.type('[aria-label="Buscar serviço"]', 'A1740'); await espera(500); confere('a busca filtra a Lista e o detalhe aberto não some', (await textos(p, ITEM)).length === 1 && /A1673/.test(await texto(p, DET)) && /não está mais na lista/.test(await texto(p, DET)), await textos(p, ITEM));
    await clicar(p, 'button', 'Limpar filtros'); await clicar(p, 'button', 'Mais filtros'); await clicar(p, '[aria-label=Ver] button', 'Cancelados'); confere('os cancelados abertos', (await textos(p, ITEM)).length === 1 && /1\)/.test(await texto(p, 'button[aria-expanded=true]')), await textos(p, ITEM)); await abrirItem(p, b.S.canc.numero); confere('o cancelado diz o motivo e não tem passo', /Cliente desistiu da lavagem/.test(await texto(p, DET)) && /peça de novo/.test(await texto(p, DET)));
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM, { timeout: 40000 }); confere('o F5 fica na Lista', (await hash(p)) === '#/terceiros/lista'); semErro(t);
  } finally { await t.browser.close(); }
}
async function proteger() {
  const t = await abrirEm('/terceiros/lista'), { p, b } = t;
  try {
    await abrirItem(p, '3 carros · venda A1673'); await clicar(p, DET + 'tbody input[type=checkbox]'); await abrirItem(p, 'A1760'); confere('marcar um carro não é mudança: troca sem perguntar', /TS-00005/.test(await texto(p, DET)) && !(await p.$('.acn-dialogo')));
    await abrirItem(p, '3 carros · venda A1673'); await clicar(p, DET + 'button', 'Ajustar os marcados'); await p.type('#terc-g-obs', 'Cuidar do vidro'); await abrirItem(p, 'A1760'); confere('ajuste digitado e não aplicado: trocar pergunta antes', /salv/i.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo'));
    await clicar(p, '.acn-dialogo button', 'Continuar'); confere('Continuar mantém o que foi digitado', await p.$eval('#terc-g-obs', e => e.value) === 'Cuidar do vidro'); await clicar(p, VISAO, 'Quadro'); confere('trocar de visão também pergunta', !!(await p.$('.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Continuar');
    await clicar(p, DET + 'button', 'Aplicar a 3', 500); await clicar(p, '.acn-dialogo button', 'OK', 900).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 900)); confere('aplicou nos três', b.S.g.every(s => s.observacao === 'Cuidar do vidro')); await abrirItem(p, 'A1760'); confere('depois de aplicar troca sem perguntar', !(await p.$('.acn-dialogo')) && /TS-00005/.test(await texto(p, DET)), await texto(p, '.acn-dialogo'));
    await clicar(p, ABA, 'Modelo do contrato', 900); confere('modelo aberto pela aba com o texto gravado', (await p.$eval('textarea', e => e.value)).startsWith('Do objeto') && !/ainda não salvas/.test(await texto(p, '.acn-tcv-pagina'))); await p.type('textarea', 'x'); await clicar(p, ABA, 'Serviços'); confere('texto do contrato mudado: sair da aba pergunta', !!(await p.$('.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Salvar', 1200); confere('salvar ao sair guarda SEM aprovar', b.config.aprovada === false && /x/.test(String(b.config.clausulas)) && !/Aprovar este texto/.test(await texto(p, '.acn-dialogo')), [b.config.aprovada, await texto(p, '.acn-dialogo')]); semErro(t);
  } finally { await t.browser.close(); }
}
async function tabela() {
  const t = await abrirEm('/terceiros/tabela'), { p, b } = t;
  try {
    confere('todas as colunas', (await textos(p, '[data-teste=tabela-servicos] th')).filter(Boolean).join('|').toLowerCase() === 'marcar os 6 serviços a pagar desta lista|nº|tipo|descrição|veículo|ligação|prestador|dia|situação|valor|pedido por|há|ações' || (await textos(p, '[data-teste=tabela-servicos] th')).filter(Boolean).join('|').toLowerCase() === 'nº|tipo|descrição|veículo|ligação|prestador|dia|situação|valor|pedido por|há|ações', await textos(p, '[data-teste=tabela-servicos] th'));
    confere('uma linha por carro e a soma', (await p.$$('tr[data-servico]')).length === 30 && /30 serviços · combinado R\$ 14\.620,00 \(6 sem valor\) · final dos realizados R\$ 6\.490,00/.test(await texto(p, '.acn-terc-lista-cab')), await texto(p, '.acn-terc-lista-cab'));
    await por(p, 'select[aria-label="Ordenar a lista"]', 'numero'); await espera(300); confere('ordenar pelo número', (await textos(p, 'tr[data-servico]'))[0].startsWith('TS-00032'), (await textos(p, 'tr[data-servico]'))[0]);
    await por(p, 'select[aria-label="Filtrar por tipo de serviço"]', b.T['Plotagem']); await espera(300); confere('filtro por tipo', (await p.$$('tr[data-servico]')).length === 3); await clicar(p, 'button', 'Limpar filtros'); await clicar(p, '[aria-label=Pendências] button', 'Atrasados'); confere('contador de atrasados', (await p.$$('tr[data-servico]')).length === 3); await clicar(p, '[aria-label=Pendências] button', 'Tudo');
    await clicar(p, 'button', 'Mais filtros'); await por(p, 'select[aria-label="Filtrar por quem pediu"]', 'u-bruno-sac'); await espera(300); const doBruno = (await p.$$('tr[data-servico]')).length; confere('quem pediu', doBruno > 0 && doBruno < 10, doBruno); await clicar(p, 'button', 'Menos filtros'); confere('filtro ligado escondido aparece no botão', (await textos(p, 'button')).includes('Mais filtros (1)')); await clicar(p, 'button', 'Limpar filtros');
    confere('a nota do que ficou de fora', /1 serviço mais antigo fica de fora/.test(await texto(p, '.acn-terc-janela'))); await clicar(p, 'button', 'Mostrar todos', 1200); confere('Mostrar todos traz o antigo', (await p.$$('tr[data-servico]')).length === 31 && /de qualquer data/.test(await texto(p, '.acn-terc-janela')), (await p.$$('tr[data-servico]')).length);
    await clicar(p, `tr[data-servico="${b.S.r1.id}"] td:nth-child(3)`, '', 700); confere('a linha abre a janela', /TS-/.test(await texto(p, J + 'h1'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function lote() {
  const t = await abrirEm('/terceiros'), { p, b } = t;
  try {
    await clicar(p, `input[aria-label="Marcar o serviço ${b.S.r1.numero} para o pagamento"]`); await clicar(p, VISAO, 'Lista', 600); confere('o que foi marcado no Quadro segue marcado na Lista', /1 serviço marcado/.test(await texto(p, '.acn-terc-barra-lote')) && await p.$eval(`input[aria-label="Marcar o serviço ${b.S.r1.numero} para o pagamento"]`, e => e.checked)); await foto(p, 'lote');
    await clicar(p, `input[aria-label="Marcar o serviço ${b.S.r2.numero} para o pagamento"]`); confere('dois prestadores: diz o porquê e desliga', /de um prestador só/.test(await texto(p, '.acn-terc-barra-lote')) && await p.evaluate(() => [...document.querySelectorAll('.acn-terc-barra-lote button')][0].disabled)); await clicar(p, `input[aria-label="Marcar o serviço ${b.S.r2.numero} para o pagamento"]`);
    await clicar(p, '.acn-terc-barra-lote button', 'Pedir pagamento', 600); confere('a janela já traz o favorecido e avisa a nota', await p.$eval('#terc-pg-fav', e => e.value) === 'Pintura Rápida' && /Sem a nota fiscal/.test(await texto(p, J))); await por(p, '#terc-pg-venc', b.dia(10)); await clicar(p, J + 'button', 'Pedir ao Financeiro', 1000);
    confere('pediu: só os códigos, sem valor', b.pedidosDePagamento.length === 1 && !('valor' in b.pedidosDePagamento[0].p_pagamento) && b.pedidosDePagamento[0].p_ids.join() === b.S.r1.id, b.pedidosDePagamento); confere('a barra some e o serviço muda de grupo', !(await p.$('.acn-terc-barra-lote')) && /pagamento solicitado · 2/i.test(await texto(p, '.acn-vn-grupo')), await texto(p, '.acn-vn-grupo'));
    await clicar(p, 'button', 'Fechar o mês', 600); await por(p, '[data-fech=mes]', b.M0); await espera(200); await por(p, '[data-fech=prestador]', b.P.PC.id); await espera(300); await por(p, '[data-fech=numero]', '99'); await p.click(J + 'input[inputmode=decimal]'); await p.keyboard.type('400'); await espera(300); confere('fechar o mês: a diferença desliga o pedido', /R\$ 80,00/.test(await texto(p, J)) && await p.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].find(x => /Pedir pagamento da nota/.test(x.innerText)).disabled), await texto(p, J + 'dl')); semErro(t);
  } finally { await t.browser.close(); }
}
async function ordens() {
  const t = await abrirEm('/terceiros/ordens'), { p, b } = t;
  try {
    confere('a Lista começa pela fila e segue com as ordens em andamento', (await textos(p, ITEM)).length === 3 && /Serviços esperando uma ordem 5/.test((await textos(p, ITEM))[0]) && /OT-00002 Retorno atrasado/.test((await textos(p, ITEM))[1]), await textos(p, ITEM));
    for (const s of b.S.e) await clicar(p, DET + `input[aria-label="Marcar o serviço ${s.numero}"]`, '', 80); await clicar(p, DET + 'button', 'Montar ordem com 3', 600); await por(p, '#terc-or-prest', b.P.PE.id); await por(p, '#terc-or-envio', b.dia(2)); await por(p, '#terc-or-ret', b.dia(6)); await clicar(p, J + 'button', 'Montar a ordem', 1100);
    confere('montou e abriu a ordem nova', b.ordens.length === 5 && /Ordem OT-00005/.test(await texto(p, J)), await texto(p, J + 'h1')); await clicar(p, J + 'button[aria-label=Fechar]');
    await abrirItem(p, 'OT-00001'); await foto(p, 'ordens'); const bt = await textos(p, DET + 'button'); confere('os passos da ordem ao lado', ['Enviar as peças', 'Alterar', 'Incluir serviços', 'Tirar os marcados', 'Imprimir a ordem', 'Imprimir contrato', 'Cancelar a ordem', 'Ver o histórico'].every(x => bt.includes(x)), bt);
    await clicar(p, DET + 'tbody input[type=checkbox]'); await clicar(p, DET + 'button', 'Tirar os marcados (1)', 400); await p.type('.acn-dialogo input, .acn-dialogo textarea', 'Peça com defeito'); await clicar(p, '.acn-dialogo button', 'OK', 900).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 900)); confere('tirar um serviço da ordem', b.S.m.filter(s => s.ordem_id).length === 2 && (await p.$$(DET + 'tr[data-servico]')).length === 2, b.S.m.map(s => s.ordem_id));
    await abrirItem(p, 'OT-00002'); confere('atrasada: o que fazer', /As peças deviam ter voltado/.test(await texto(p, DET))); await clicar(p, DET + 'button', 'Registrar o retorno', 600); await por(p, '#terc-rt-igual', '400'); await clicar(p, J + 'button', 'Fechar a ordem', 400); await clicar(p, '.acn-dialogo button', 'OK', 1000).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 1000)); confere('retorno fecha a ordem e os serviços', b.OE.status === 'fechada' && b.S.v.every(s => s.status === 'realizado'), b.OE.status);
    await por(p, '[aria-label="Buscar ordem"]', 'zzz'); await espera(300); confere('busca sem resultado diz por quê, com outra ordem aberta', /Nenhuma ordem nesta visão/.test(await texto(p, '.acn-vn-lista'))); await por(p, '[aria-label="Buscar ordem"]', ''); await clicar(p, '[aria-label=Ver] button', 'Todas'); confere('todas as ordens', (await textos(p, ITEM)).length === 6, await textos(p, ITEM)); await clicar(p, VISAO, 'Tabela', 500); confere('a Tabela tem a fila e as ordens com as colunas', (await textos(p, '.acn-tcv-pagina th')).join('|').toLowerCase().includes('ordem|prestador|situação|serviços|envio|retorno|ações') && (await p.$$('tr[data-ordem]')).length === 5, await textos(p, '.acn-tcv-pagina th')); semErro(t);
  } finally { await t.browser.close(); }
}
async function cadastros() {
  const t = await abrirEm('/terceiros/prestadores'), { p, b } = t;
  try {
    confere('prestadores ativos em lista', (await textos(p, ITEM)).length === 5); await abrirItem(p, 'Auto Película Sul'); const d = await texto(p, DET); confere('a ficha', ['Marcos Lima', '(48) 99999-0001', '11.222.333/0001-44', 'Rua das Flores, 120', 'busca o carro na fábrica', 'Editar', 'Desativar'].every(x => d.includes(x)), d); await foto(p, 'prestadores');
    await clicar(p, DET + 'button', 'Editar', 600); confere('Editar traz os dados', await p.$eval('#terc-p-nome', e => e.value) === 'Auto Película Sul'); await clicar(p, J + 'button', 'Cancelar'); await clicar(p, '[aria-label=Situação] button', 'Inativos'); await abrirItem(p, 'Serralheria Antiga'); confere('o inativo se reativa', (await textos(p, DET + 'button')).includes('Reativar')); await clicar(p, VISAO, 'Tabela'); confere('a Tabela dos prestadores', (await textos(p, 'th')).join('|').toLowerCase() === 'prestador|cnpj / cpf|contato|cidade|serviços que faz|pedidos|ações', await textos(p, 'th'));
    await clicar(p, ABA, 'Tipos de serviço', 700); confere('os dez tipos, com o inativo marcado', (await textos(p, ITEM)).length === 10 && /Inativo/.test(await texto(p, ITEM))); await abrirItem(p, 'Pintura eletrostática'); confere('as regras do tipo', /Quem pediu/i.test(await texto(p, DET)) && /Sim/.test(await texto(p, DET)) && /Posição/.test(await texto(p, DET)), await texto(p, DET));
    await clicar(p, ABA, 'Prestadores', 600); confere('cada aba lembra a sua visão', !!(await p.$('.acn-tcv table')) && !(await p.$(ITEM))); await clicar(p, ABA, 'Relatório do mês', 1200); confere('o relatório', /Serviços realizados 8/.test(await texto(p, '.acn-kpis')) && (await textos(p, '.acn-terc-rel-nome')).length === 5, await texto(p, '.acn-kpis')); await clicar(p, '.acn-terc-rel-nome', 'Auto Película Sul'); confere('abre os serviços do prestador', /Película fumê da viatura 07/.test(await texto(p, '.acn-terc-rel-detalhe'))); await clicar(p, '.acn-terc-rel-detalhe button', b.S.r2.numero, 900); confere('e o serviço', new RegExp(b.S.r2.numero).test(await texto(p, J + 'h1'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function modelo() {
  const t = await abrirEm('/terceiros/modelo'), { p, b } = t;
  try {
    confere('aberto pelo link, o modelo mostra o texto gravado (antes vinha vazio)', (await p.$eval('textarea', e => e.value)).includes('Do objeto') && (await p.$$('.acn-terc-modelo-empresa')).length === 2 && !/ainda não salvas/.test(await texto(p, '.acn-tcv-pagina')), await texto(p, '.acn-tcv-pagina'));
    await por(p, '#terc-m-0-telefone', '(48) 3000-0000'); await espera(200); confere('avisa a mudança', /ainda não salvas/.test(await texto(p, '.acn-tcv-pagina'))); await clicar(p, 'button', 'Salvar', 800); confere('salva sem aprovar', b.config.empresas[0].telefone === '(48) 3000-0000' && b.config.aprovada === false); await clicar(p, 'button', 'Salvar e aprovar', 400); await clicar(p, '.acn-dialogo button', 'OK', 900).catch(() => clicar(p, '.acn-dialogo button', 'Confirmar', 900)); confere('aprova', b.config.aprovada === true && /Texto aprovado/.test(await texto(p, '.acn-tcv-pagina'))); await clicar(p, ABA, 'Serviços', 600); confere('depois de salvar sai sem perguntar', !(await p.$('.acn-dialogo'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function operador() {
  const t = await abrirEm('/terceiros', { usuario: D.ANA }), { p, b } = t;
  try {
    const tudo = await texto(p, '.acn-terc'); confere('quem não vê valores: sem reais, sem A pagar e sem Fechar o mês', !/R\$/.test(tudo) && !/A pagar/.test(tudo) && !/Fechar o mês/.test(tudo) && !/Acima do combinado/.test(tudo));
    confere('o que é da Adaptação ela não agenda', JSON.stringify(await menuDe(p, cartao(b.S.novo))) === JSON.stringify(['Abrir', 'Imprimir contrato', 'Dar como realizado', 'Cancelar o pedido']), await menuDe(p, cartao(b.S.novo))); confere('o que não é dela só se abre e imprime', JSON.stringify(await menuDe(p, cartao(b.S.mec))) === JSON.stringify(['Abrir', 'Imprimir contrato']));
    await clicar(p, VISAO, 'Lista', 600); await abrirItem(p, 'A1740'); const d = await texto(p, DET); confere('ao lado: sem valores, sem editar, com o porquê', !/R\$|Valores|Editar dados/.test(d) && /Só quem pediu o serviço/.test(d), d); await clicar(p, VISAO, 'Tabela', 600); confere('a Tabela sem a coluna Valor', !(await textos(p, 'th')).some(x => /valor/i.test(x)));
    await clicar(p, ABA, 'Ordens de pintura', 700); confere('na fila não marca nem monta', !(await p.$(DET + 'input[type=checkbox]')) && !(await textos(p, DET + 'button')).some(x => /Montar/.test(x)) && /você vê a fila/.test(await texto(p, DET))); await clicar(p, ABA, 'Prestadores', 700); await abrirItem(p, 'Lava Jato'); confere('prestador só para ler', !(await textos(p, DET + 'button')).length && !(await textos(p, '.acn-terc button')).includes('Cadastrar prestador')); await clicar(p, ABA, 'Tipos de serviço', 700); await abrirItem(p, 'Lavagem'); confere('tipo só para ler, sem a posição', !(await textos(p, DET + 'button')).length && !/Posição/.test(await texto(p, DET))); await clicar(p, ABA, 'Modelo do contrato', 700); confere('modelo só para ler', !(await p.$('textarea')) && /Do objeto/.test(await texto(p, '.acn-terc-modelo-lista'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm('/terceiros/lista', { antes: b => { b.lerFalha = true; } }), { p, b } = t;
  try {
    confere('leitura recusada: aviso vermelho e nunca "nenhum serviço"', /Não foi possível ler os serviços/.test(await texto(p, '.acn-pcp-faixas')) && !/Ainda não há serviços|Nenhum serviço/.test(await texto(p, '.acn-terc')), await texto(p, '.acn-terc')); b.lerFalha = false; await clicar(p, '.acn-pcp-faixas button', 'Tentar de novo', 1200); confere('tentar de novo lê', (await textos(p, ITEM)).length === 21, (await textos(p, ITEM)).length);
    b.falharDemandas = true; b.falharOrdens = true; b.falharSaidas = true; await abrirItem(p, 'A1740'); await clicar(p, '.acn-terc button[aria-label=Atualizar]', '', 1300); confere('as saídas que não foram lidas são ditas, e o detalhe continua', /Não foi possível conferir/.test(await texto(p, '.acn-pcp-faixas')) && /A1740/.test(await texto(p, DET)), await texto(p, '.acn-pcp-faixas')); await clicar(p, ABA, 'Ordens de pintura', 600); confere('ordens não lidas: aviso, com a lista de antes', /Não foi possível ler as ordens/.test(await texto(p, '.acn-pcp-faixas')) && (await textos(p, ITEM)).length === 3); semErro(t);
  } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).flatMap(([nome, o]) => [['a', async (p, b, mede) => {
  await mede('quadro', '.acn-terc'); if (o.largura < 640) { await clicar(p, '.acn-set button', 'Agendado'); confere(`${nome}: uma etapa por vez`, (await p.$$('.acn-vn-coluna')).length === 1); }
  await clicar(p, 'button', 'Mais filtros'); await mede('filtros', '.acn-terc-barra'); await clicar(p, 'button', 'Menos filtros');
  for (const v of ['Agenda', 'Tabela', 'Lista']) { await clicar(p, VISAO, v, 700); await mede(v.toLowerCase(), '.acn-terc'); }
  await abrirItem(p, 'A1760'); await mede('detalhe', '.acn-terc'); if (o.largura < 900) await clicar(p, '.acn-vn-voltar'); await abrirItem(p, '3 carros · venda A1673'); await clicar(p, DET + 'button', 'Ajustar os marcados'); await mede('grupo', '.acn-terc');
}], ['b', async (p, b, mede) => {
  for (const a of ['Relatório do mês', 'Ordens de pintura', 'Prestadores', 'Tipos de serviço', 'Modelo do contrato']) { await clicar(p, ABA, a, 900); await mede(a.split(' ')[0].toLowerCase(), '.acn-terc'); }
  await clicar(p, 'button', 'Solicitar serviço', 700); await por(p, '#terc-s-tipo', b.T['Pintura eletrostática']); await clicar(p, J + 'button', 'Adicionar peça'); await mede('pedir', '[role=dialog]'); await clicar(p, J + 'button[aria-label=Fechar]', '', 400); await clicar(p, '.acn-dialogo button', 'Fechar sem salvar').catch(() => {});
  const srv = async s => { await p.evaluate(h => { location.hash = h; }, '#/terceiros/servico/' + s.id); await p.waitForSelector('[role=dialog]', { timeout: 15000 }); await espera(600); };
  await srv(b.S.r1); await mede('realizado', '[role=dialog]'); await clicar(p, J + 'button', 'Pedir pagamento', 600); await mede('pagamento', '[role=dialog]'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar', 400); await clicar(p, J + 'button[aria-label=Fechar]', '', 500);
  await srv(b.S.novo); await clicar(p, J + 'button', 'Agendar', 500); await mede('agendar', '[role=dialog]'); await clicar(p, J + '.acn-modal-rodape button', 'Cancelar', 400); await clicar(p, J + 'button[aria-label=Fechar]', '', 500); await srv(b.S.v[0]); await clicar(p, J + 'button', 'Registrar o retorno', 600); confere(`${nome}: sem janela a mais`, !(await p.$('.acn-dialogo'))); await mede('retorno', '[role=dialog]');
}]].map(([l, f]) => [`layout-${nome}-${l}`, async () => {
  const t = await abrirEm('/terceiros', o), { p, b } = t;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz), sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try { await f(p, b, mede); semErro(t); } finally { await t.browser.close(); }
}])));

(async () => {
  const partes = { quadro, lista, proteger, tabela, lote, ordens, cadastros, modelo, operador, falha, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 400)}`); } };
  await Promise.all(Array.from({ length: 6 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
