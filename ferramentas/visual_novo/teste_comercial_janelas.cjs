// Testa as janelas do Comercial, o card aberto e os Contatos no visual novo (etapa 15, fatia 2): o que cada uma mostra, o que grava, a recusa do banco, quem não é gerente e o layout.
// Banco de mentira (comercial_dados_inventados.cjs): nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_comercial_janelas.cjs     SO=cartao|funil|card|contatos|ops|vendedor|layout   FOTOS=<pasta fora do repositório>   RETRATO=1 imprime o que cada janela tem
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, clicarNoMenu, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./comercial_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS, RETRATO = !!process.env.RETRATO; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [], retratos = {};
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || e.title || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v);
async function abrirEm(o = {}) {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, permissoes_crm: ['totais_vendas', 'painel_faturamentos', 'relatorio_vendedores'], ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + (o.rota || 'crm'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector(o.espera || '.acn-crm-card', { timeout: 60000 }); await espera(1300);
  await p.evaluate(() => document.querySelectorAll('.acn-cta-pilha button[aria-label="Fechar"], .acn-cta-banner-x').forEach(x => x.click()));
  if (o.escuro) await p.evaluate(() => document.body.classList.add('dark')); await espera(500);
  return { ...t, p, b };
}
const J = '.modal-overlay .modal-box, .acn-ctt-modal', AB = '.acn-crm-ab-raiz ', daTab = (b, tab) => b.gravacoes.filter(g => g.tab === tab), semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const jan = p => texto(p, J);
/** o que a janela de cima tem: rótulos, campos e botões */
const retrato = async (p, nome, raiz) => {
  const r = await p.evaluate((sel, v) => { const vis = eval(v), l = [...document.querySelectorAll(sel)].filter(vis), j = l[l.length - 1]; if (!j) return null; const n = x => (x || '').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF✕✓\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
    return { rotulos: [...j.querySelectorAll('label, .acn-label, .acn-ctt-rot')].filter(vis).map(e => n(e.innerText)).filter(Boolean), campos: [...j.querySelectorAll('input, select, textarea, [contenteditable=true]')].filter(vis).map(e => e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? ':' + e.type : '') + (e.placeholder ? ' ' + n(e.placeholder) : '') + (e.disabled ? ' travado' : '')), botoes: [...j.querySelectorAll('button')].filter(vis).map(e => n(e.innerText) || e.getAttribute('aria-label') || e.title) }; }, raiz || J, V);
  retratos[nome] = r; return r;
};
const temTudo = (nome, r, campos, botoes) => confere(nome, !!r && campos.every(x => [...r.rotulos, ...r.campos].some(y => y.toLowerCase().includes(x.toLowerCase()))) && botoes.every(x => r.botoes.some(y => y.toLowerCase().startsWith(x.toLowerCase()))), r);
/** espera o texto chegar (a leitura é de rede e a máquina pode estar cheia); não chegou, a conferência seguinte falha */
const ate = (p, s, re) => p.waitForFunction((x, r) => [...document.querySelectorAll(x)].some(e => new RegExp(r).test(e.innerText)), { timeout: 12000 }, s, re).catch(() => {});
const coluna = n => `.acn-crm-col[data-coluna="${n}"]`;
const menuDo = async (p, col, item, ms = 700) => { await p.evaluate(s => document.querySelector(s + ' .acn-crm-card button[aria-label="Ações do cartão"]').click(), coluna(col)); await espera(300); await clicar(p, '[role=menuitem]', item, ms); };
const arrastar = async (p, de, para) => {
  await p.evaluate(d => document.querySelector(d + ' .acn-crm-card').dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })), coluna(de)); await espera(120);
  await p.evaluate(q => { const c = document.querySelector(q); for (const t of ['dragenter', 'dragover', 'drop']) c.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); }, coluna(para)); await espera(1000);
};
const fecharJ = (p, t = 'Cancelar') => clicar(p, J.split(', ').map(x => x + ' button').join(', '), t);
const JB = J.split(', ').map(x => x + ' button').join(', ');

async function cartao() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, 'button', 'Nova venda direta', 700); temTudo('Nova venda: os campos', await retrato(p, 'nova venda'), ['Título *', 'Valor Estimado', 'Cliente', 'Responsável', 'Nome *', 'Telefone', 'E-mail', 'Próximo Contato', 'Hora do Contato', 'Empresa Faturante', 'Valor ACN/Detech'], ['Cancelar', 'Salvar']);
    b.gravacoes.length = 0; await fecharJ(p, 'Salvar'); confere('Nova venda sem contato não grava', !daTab(b, 'crm_oportunidades').length && /Nova Venda Direta/.test(await jan(p)), b.gravacoes.map(g => g.tab)); await p.evaluate(() => document.querySelectorAll('.acn-avisos button[aria-label*="echar"]').forEach(x => x.click()));
    await por(p, 'input[placeholder^="Ex: Projeto Rádios"]', 'Venda inventada'); await por(p, 'input[placeholder="Nome do contato"]', 'Contato Inventado'); await por(p, 'input[placeholder="email@exemplo.com"]', 'contato@exemplo.com'); await espera(200); await fecharJ(p, 'Salvar'); await espera(1500);
    const g = daTab(b, 'crm_oportunidades').find(x => x.metodo === 'POST'); confere('Nova venda grava uma vez', !!g && g.corpo.titulo === 'Venda inventada' && g.corpo.contato_email === 'contato@exemplo.com' && daTab(b, 'crm_oportunidades').filter(x => x.metodo === 'POST').length === 1, b.gravacoes.map(x => [x.tab, x.corpo.titulo])); confere('e fecha', !(await jan(p)), await jan(p));
    await menuDo(p, 'Enviado', 'Copiar card'); confere('Copiar card diz de onde veio', /Copiar card/.test(await jan(p)) && /Cópia de/.test(await jan(p)) && /não vêm junto/.test(await jan(p))); await fecharJ(p);
    // andamento
    await menuDo(p, 'Enviado', 'Atualizar andamento', 1200); const a = await jan(p); await retrato(p, 'andamento'); confere('andamento: o histórico, quem e a marca de editada', /Cliente pediu prazo maior/.test(a) && /Enviado o catálogo/.test(a) && /editada/.test(a), a); confere('só a própria atualização se edita', (await textos(p, '[aria-label="Editar esta atualização"]')).length === 1);
    await clicar(p, '[aria-label="Editar esta atualização"]', ''); confere('editar abre o campo', (await textos(p, JB)).includes('Salvar edição')); await clicar(p, '.acn-ate-acoes button', 'Cancelar');
    await p.evaluate(() => { const e = document.querySelector('.modal-box [contenteditable=true]'); e.focus(); document.execCommand('insertText', false, 'Atualização inventada'); }); await espera(300); b.gravacoes.length = 0; await fecharJ(p, 'Registrar'); await espera(900);
    confere('registrar grava no histórico', daTab(b, 'crm_historico').some(x => /Atualização inventada/.test(x.corpo.texto || x.corpo[0]?.texto || '')), b.gravacoes.map(x => [x.tab, x.corpo])); await clicar(p, J.split(', ').map(x => x + ' button[aria-label="Fechar"]').join(', '), '');
    // temperatura
    await menuDo(p, 'Enviado', 'Temperatura'); temTudo('temperatura: as três', await retrato(p, 'temperatura'), [], ['Frio', 'Morno', 'Quente', 'Cancelar', 'Salvar']); b.gravacoes.length = 0; await fecharJ(p, 'Quente'); await fecharJ(p, 'Salvar'); await espera(700); confere('temperatura grava', daTab(b, 'crm_oportunidades').some(x => x.corpo.temperatura === 'quente') && !(await jan(p)), b.gravacoes.map(x => x.corpo));
    // vincular
    await menuDo(p, 'Empenhado', 'Vincular a processo'); await retrato(p, 'vincular'); await por(p, '.modal-box input[placeholder*="Buscar por número"]', 'PE 900'); await espera(900); confere('vincular: acha o processo', /PE 900\/2026 — Processo inventado/.test(await jan(p)), await jan(p));
    b.falha.licitacoes = true; await por(p, '.modal-box input[placeholder*="Buscar por número"]', 'PE 901'); await espera(700); confere('busca recusada avisa e não diz que não existe', /Não foi possível buscar os processos/.test(await jan(p)) && !/Nenhum processo encontrado/.test(await jan(p))); b.falha.licitacoes = false;
    await por(p, '.modal-box input[placeholder*="Buscar por número"]', 'PE 900'); await espera(700); b.gravacoes.length = 0; await clicar(p, '.acn-crm-vinc-item', '', 900); confere('vincular grava', daTab(b, 'crm_oportunidades').some(x => x.corpo.licitacao_processo_id), b.gravacoes.map(x => x.corpo)); if (await jan(p)) await fecharJ(p, 'Fechar');
    await menuDo(p, 'Estimativa', 'Converter em licitação'); temTudo('converter: os dois caminhos', await retrato(p, 'converter'), [], ['Processo Licitatório', 'Adesão a ATA', 'Cancelar']); await fecharJ(p);
    // venda e OS
    await menuDo(p, 'Empenhado', 'Nova venda'); temTudo('venda filha: os campos', await retrato(p, 'venda'), ['Nº da OP Vinculada', 'Órgão Aderente', 'Descrição do Item', 'Quantidade', 'Valor Unitário', 'Valor Total', 'Status Faturamento', 'Operador Responsável', 'Observações'], ['Cancelar', 'Salvar Venda Filha']);
    await p.select('.modal-box select', 'faturado'); await espera(300); temTudo('faturada pede a nota', await retrato(p, 'venda faturada'), ['Número da NF', 'Data do Faturamento'], []); await por(p, '.modal-box input[placeholder^="Ex: Corpo de Bombeiros"]', 'Órgão Inventado'); await por(p, '.modal-box input[placeholder="320000"]', '1000'); b.gravacoes.length = 0; await fecharJ(p, 'Salvar Venda Filha'); await espera(900);
    confere('a venda grava', daTab(b, 'crm_vendas').some(x => x.corpo.orgao_aderente === 'Órgão Inventado'), b.gravacoes.map(x => [x.tab, x.corpo])); if (await jan(p)) await fecharJ(p);
    // passar cards
    await clicar(p, 'button', 'Passar cards e OPs', 1500); await retrato(p, 'carteira'); confere('passar cards: de quem e para quem', (await textos(p, '#carteira-de, #carteira-para')).length === 2 && (await textos(p, JB)).some(x => x === 'Passar'), await textos(p, JB)); await fecharJ(p); semErro(t);
  } finally { await t.browser.close(); }
}
async function funil() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await arrastar(p, 'Lead', 'Enviado'); temTudo('enviar a proposta', await retrato(p, 'enviar'), ['Número do PV', 'Temperatura do Lead', 'Próximo Contato'], ['Frio', 'Morno', 'Quente', 'Cancelar', 'Confirmar Envio']); b.gravacoes.length = 0; await fecharJ(p, 'Confirmar Envio'); confere('sem o PV não envia', !daTab(b, 'crm_oportunidades').length); await p.evaluate(() => document.querySelectorAll('.acn-avisos button').forEach(x => x.click())); await fecharJ(p);
    await arrastar(p, 'Lead', 'Empenhado'); temTudo('venda ganha', await retrato(p, 'ganha'), [], ['ACN', 'DETECH', 'Cancelar']); confere('pergunta a empresa', /Qual empresa fatura esta venda/.test(await jan(p))); await fecharJ(p);
    await arrastar(p, 'Lead', 'Perdido'); await retrato(p, 'perda'); confere('perda: o motivo', /Por que perdemos/.test(await jan(p)) && (await textos(p, JB)).includes('Confirmar Perda'), await jan(p)); b.gravacoes.length = 0; await fecharJ(p, 'Confirmar Perda'); confere('sem motivo não perde', !daTab(b, 'crm_oportunidades').length); await p.evaluate(() => document.querySelectorAll('.acn-avisos button').forEach(x => x.click())); await fecharJ(p);
    await arrastar(p, 'Lead', 'Desistência'); await retrato(p, 'desistencia'); confere('desistência: o motivo', /Motivo da desistência/.test(await jan(p)) && (await textos(p, JB)).includes('Confirmar Desistência'), await jan(p)); await fecharJ(p);
    await arrastar(p, 'Empenhado', 'Faturado'); await retrato(p, 'faturado'); confere('faturado: diz as OPs que faltam', /Ainda não pode ir para Faturado/.test(await jan(p)) && /A1850\.2612/.test(await jan(p)), await jan(p)); await fecharJ(p, 'Entendido'); confere('Entendido fecha', !(await jan(p)));
    await arrastar(p, 'Enviado', 'Aguardando Empenho'); await retrato(p, 'checklist'); confere('checklist: os itens e a trava', /Checklist Obrigatório/i.test(await jan(p)) && (await textos(p, '.acn-crm-gate-item')).length === 3 && (await textos(p, JB)).includes('Itens pendentes'), await jan(p));
    b.gravacoes.length = 0; await clicar(p, '.acn-crm-gate-item:not(:has(.ok))', '', 900); confere('marcar o item grava', daTab(b, 'crm_checklist_progresso').length === 1, b.gravacoes.map(x => x.tab)); await fecharJ(p); semErro(t);
  } finally { await t.browser.close(); }
}
async function card() {
  const id = D.doEst('e3')[0].id, t = await abrirEm({ rota: 'crm/card/' + id, espera: '.acn-crm-ab-fundo' }), { p, b } = t;
  try {
    await espera(800); temTudo('o card: todos os campos', await retrato(p, 'card dados', '.acn-crm-ab-esq'), ['Título *', 'Nº do Orçamento', 'Valor Estimado', 'Previsão de Fechamento', 'Prazo de Entrega', 'Nº do PV', 'Estágio', 'Tipo de negócio', 'Cliente', 'Responsável', 'Nome *', 'Telefone', 'E-mail', 'Próximo Contato', 'Hora do Contato'], ['Copiar o link', 'Minimizar', 'Fechar', 'Ir para a OP', 'Salvar Alterações', 'Nova OP / OS']);
    const abas = await textos(p, '.acn-crm-ab-abas [role=tab]'); confere('as sete abas', abas.join('|') === 'Andamento|Cotações|Formação de Preços|Arquivos|Custos e Docs Técnicos|Informações Importantes|Análise', abas);
    confere('o andamento', /Cliente pediu prazo maior/.test(await texto(p, '.acn-crm-ab-dir-corpo')) && (await textos(p, '[aria-label="Excluir esta atualização"]')).length === 2 && (await textos(p, '[aria-label="Editar esta atualização"]')).length === 1);
    b.gravacoes.length = 0; await por(p, '.acn-crm-ab-dir-corpo textarea', 'Andamento inventado'); await espera(200); await clicar(p, '.acn-crm-ab-dir-corpo button', 'Registrar', 900); confere('registrar o andamento grava', JSON.stringify(daTab(b, 'crm_historico')).includes('Andamento inventado'), b.gravacoes.map(x => x.tab));
    await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Arquivos', 600); await ate(p, '.acn-crm-ab-dir-corpo', 'Termo de referência'); await retrato(p, 'card arquivos', '.acn-crm-ab-dir'); confere('os arquivos', /Adicionar em Arquivos/.test(await texto(p, '.acn-crm-ab-dir-corpo')) && /Termo de referência inventado/.test(await texto(p, '.acn-crm-ab-dir-corpo')) && /Versão assinada/.test(await texto(p, '.acn-crm-ab-dir-corpo')));
    await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Análise', 600); await ate(p, '.acn-crm-ab-dir-corpo', 'Conferir o prazo'); await retrato(p, 'card analise', '.acn-crm-ab-dir'); confere('a análise', /Notas \/ Observações/i.test(await texto(p, '.acn-crm-ab-dir-corpo')) && /Conferir o prazo de entrega/.test(await texto(p, '.acn-crm-ab-dir-corpo')) && /Histórico \(1\)/i.test(await texto(p, '.acn-crm-ab-dir-corpo')));
    await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Cotações', 900); await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Informações Importantes', 900); confere('sem documento, diz isso', /Nenhum documento registrado/.test(await texto(p, '.acn-crm-ab-dir-corpo')));
    b.falha.licitacao_documentos = true; await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Custos', 600); await ate(p, '.acn-crm-ab-dir-corpo', 'Não foi possível ler esta aba'); confere('aba não lida avisa e não diz que não há', /Não foi possível ler esta aba/.test(await texto(p, '.acn-crm-ab-dir-corpo')) && !/Nenhum documento registrado/.test(await texto(p, '.acn-crm-ab-dir-corpo')), await texto(p, '.acn-crm-ab-dir-corpo')); b.falha.licitacao_documentos = false;
    // anexos
    await clicar(p, '.acn-anx-contagem', '', 1200); await retrato(p, 'anexos'); const x = await jan(p); const cx = await p.$eval('.acn-anx-ov', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round).join(); }); confere('a janela dos documentos cobre a tela inteira', cx === '0,0,0,0', cx); confere('documentos e imagens', /Documentos e Imagens/.test(x) && /Proposta comercial inventada/.test(x) && /2 arquivos/.test(x) && (await textos(p, '[aria-label="Remover arquivo"]')).length === 2, x); await clicar(p, '.acn-anx-filtro button', 'Edital'); confere('filtrar por tipo', (await textos(p, '.acn-anx-item')).length === 1); await fecharJ(p, 'Fechar');
    await clicar(p, '.acn-crm-ab-linha button', 'Mudar'); confere('Mudar a temperatura abre por cima do card', await p.evaluate(() => { const j = document.querySelector('.acn-crm-temp'), r = j.getBoundingClientRect(); return j.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 30)); })); await fecharJ(p);
    // três modos e minimizar
    await clicar(p, '.acn-msp button', '◧'); confere('só o formulário', !(await textos(p, '.acn-crm-ab-abas [role=tab]')).length); await clicar(p, '.acn-msp button', '◨'); confere('só as abas, com os mesmos botões', (await textos(p, '.acn-crm-ab-abas-fim button')).length === 6 && !(await textos(p, '.acn-crm-ab-esq')).length, await textos(p, '.acn-crm-ab-abas-fim button')); await clicar(p, '.acn-msp button', '◫');
    await clicar(p, AB + 'button[aria-label="Minimizar"]', ''); confere('minimiza', !(await p.$('.acn-crm-ab-fundo')) && (await textos(p, '.acn-crm-ab-min button')).join('|') === 'Restaurar|Fechar'); await clicar(p, '.acn-crm-ab-min button', 'Restaurar', 700);
    await por(p, '.acn-crm-ab-esq input[placeholder="Ex: 280000"]', '5000'); await espera(200); b.gravacoes.length = 0; await clicar(p, AB + 'button', 'Salvar Alterações', 1500); confere('salvar grava o valor', daTab(b, 'crm_oportunidades').some(y => Number(y.corpo.valor_registrado) === 5000), b.gravacoes.map(y => [y.tab, y.corpo.valor_registrado]));
    await clicar(p, '.acn-crm-ab-ir-op', '', 1500); confere('Ir para a OP abre a OP por cima', /A1812\.2612/.test(await texto(p, '.acn-opl-overlay, .modal-box')), (await texto(p, '.modal-box')).slice(0, 200)); semErro(t);
  } finally { await t.browser.close(); }
}
async function contatos() {
  const t = await abrirEm({ rota: 'crm/contatos', espera: '[data-teste=contatos], .acn-ctt-raiz' }), { p, b } = t, ITEM = '.acn-vn-item-abrir, .acn-ctt-card';
  try {
    confere('a lista e a contagem', (await textos(p, ITEM)).length === 6 && /6 contatos/.test(await texto(p, '[data-teste=contatos], .acn-ctt-raiz')), await textos(p, ITEM)); await clicar(p, ITEM, 'Cap. Contato'); const f = await texto(p, '[data-teste=ficha-contato]');
    confere('a ficha: dados, observação, histórico e quem cadastrou', ['+55 (48) 99999-0000', '(48) 3333-0000', 'Prefere contato pela manhã', 'Confirmou a visita', 'Pediu desconto maior', 'Texto inventado da conversa', 'Cadastrado por'].every(x => f.includes(x)), f); confere('os botões da ficha', (await textos(p, '[data-teste=ficha-contato] button')).join('|') === 'Fechar|Registrar contato|Editar|Excluir|Nova interação', await textos(p, '[data-teste=ficha-contato] button'));
    await clicar(p, '[data-teste=ficha-contato] button', 'Registrar contato'); temTudo('interação: os campos', await retrato(p, 'interacao'), ['Tipo de Interação', 'Resultado', 'Data e Hora', 'Resumo da interação', 'Vincular a Oportunidade', 'udio'], ['Ligação', 'WhatsApp', 'E-mail', 'Reunião', 'Visita', 'Outro', 'Positivo', 'Neutro', 'Negativo', 'Cancelar', 'Salvar Interação']);
    b.gravacoes.length = 0; await fecharJ(p, 'Salvar Interação'); confere('sem resumo não grava', !daTab(b, 'crm_interacoes').length); await fecharJ(p, 'Visita'); await fecharJ(p, 'Neutro'); await por(p, '#ctt-resumo', 'Resumo inventado'); await fecharJ(p, 'Salvar Interação'); await espera(900); const g = daTab(b, 'crm_interacoes')[0]?.corpo; confere('a interação grava', g?.tipo === 'visita' && g?.resultado === 'neutro' && g?.descricao === 'Resumo inventado' && g?.contato_id === 'ct1' && !(await jan(p)), g);
    await clicar(p, '[data-teste=ficha-contato] button', 'Editar'); temTudo('contato: os campos', await retrato(p, 'contato'), ['Nome *', 'Cargo', 'Empresa / Órgão', 'Vincular a Cliente', 'WhatsApp', 'E-mail', 'Telefone fixo', 'LinkedIn', 'Operador Responsável', 'Observações', 'Foco ID'], ['Cancelar', 'Salvar Contato']);
    b.falha.gravar = 'crm_contatos'; await fecharJ(p, 'Salvar Contato'); await espera(700); confere('gravação recusada: avisa e a janela fica', /Editar Contato/.test(await jan(p)) && /Não foi possível salvar o contato/.test((await lerAlertas(p)).join(' ') + await texto(p, '.acn-avisos'))); b.falha.gravar = ''; b.gravacoes.length = 0; await fecharJ(p, 'Salvar Contato'); await espera(900); confere('salva', daTab(b, 'crm_contatos').length === 1 && !(await jan(p)));
    await clicar(p, '[data-teste=ficha-contato] button', 'Excluir', 600); confere('excluir avisa do histórico', /histórico de 2 interações dele também será apagado/.test(await texto(p, '[role=dialog], [role=alertdialog]')), await texto(p, '[role=dialog], [role=alertdialog]')); await clicar(p, '[role=dialog] button, [role=alertdialog] button', 'Cancelar');
    await por(p, '[data-teste=contatos] input[type=search]', 'zzz nada'); await espera(400); confere('busca vazia, e o contato aberto continua à vista', /Nenhum contato encontrado/.test(await texto(p, '[data-teste=contatos]')) && !!(await p.$('[data-teste=ficha-contato]'))); await clicar(p, '[data-teste=ficha-contato] button', 'Fechar'); confere('Fechar tira a ficha', !(await p.$('[data-teste=ficha-contato]'))); await por(p, '[data-teste=contatos] input[type=search]', ''); await clicar(p, 'button', 'Novo Contato'); confere('novo contato', /Novo Contato/.test(await jan(p))); await fecharJ(p); semErro(t);
  } finally { await t.browser.close(); }
  const u = await abrirEm({ rota: 'crm/contatos', espera: '.acn-faixa', antes: b => { b.falha.crm_contatos = true; } });
  try { const x = await texto(u.p, '[data-teste=contatos]'); confere('contatos não lidos: avisa e não diz que não há', /Não foi possível carregar os contatos/.test(x) && !/Nenhum contato cadastrado/.test(x), x); } finally { await u.browser.close(); }
}
async function ops() {
  const t = await abrirEm({ rota: 'crm/opls?ver=tabela', espera: '.acn-crm-opls table', antes: x => x.T.oples.forEach(o => { if (/A1850/.test(o.opl)) { o.chassi = null; o.placa = null; } }) }), { p, b } = t;
  try {
    await p.evaluate(() => [...document.querySelectorAll('tr')].find(x => /lote/i.test(x.className) && /A1850/.test(x.innerText)).querySelector('button[aria-label^="Mais ações"]').click()); await espera(300); await clicar(p, '[role=menuitem]', 'Chassi, placa', 1200);
    temTudo('lote: os campos por unidade', await retrato(p, 'lote'), ['Chassi', 'Placa', 'CNPJ Faturamento', 'Razão Social'], ['Aplicar às unidades', 'Cancelar', 'Salvar 2 Unidades']); confere('as unidades com carro, e a de envio fica de fora', (await textos(p, '.acn-crm-lote-unidade')).length === 2 && /1 unidade\(s\) de envio deste lote ficam de fora/.test(await jan(p)));
    await por(p, '.acn-crm-lote-cola', '9BWZZZ377VT000001'); await fecharJ(p, 'Aplicar às unidades', 700); const cs = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('.acn-crm-lote-unidade input'), i => i.value).join('|')); confere('colar distribui', cs.includes('9BWZZZ377VT000001'), cs); await fecharJ(p).catch(() => {}); if (await jan(p)) await clicar(p, '[role=alertdialog] button, ' + JB, 'Fechar sem salvar').catch(() => {});
    semErro(t); void b;
  } finally { await t.browser.close(); }
}
async function vendedor() {
  const id = D.doEst('e3')[0].id, t = await abrirEm({ rota: 'crm/card/' + id, espera: '.acn-crm-ab-fundo', usuario: D.VENDEDOR }), { p } = t;
  try {
    await espera(800); const r = await retrato(p, 'card vendedora', '.acn-crm-ab-esq'); confere('sem ser Admin: não exclui e não edita atualização de outro', !(await textos(p, '[aria-label="Excluir esta atualização"], [aria-label="Editar esta atualização"]')).length, await textos(p, '.acn-crm-ab-dir-corpo button')); confere('PV: preenchido fica travado', !/só admin\/gerente altera/.test((r?.rotulos || []).join(' ')) || r.campos.some(x => /0000 travado/.test(x)), r); semErro(t);
  } finally { await t.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
/** 27/12/2026: o ✕, o Fechar, o Voltar, a troca de aba e a barra minimizada fechavam o card (ou a aba) com texto por salvar, sem perguntar; e minimizar deixava a nota da Área Livre em branco. */
const SAIR = '.acn-dialogo-saida', MIN = '.acn-crm-ab-min button', TAB = '.acn-crm-ab-abas [role=tab]', VALOR = '.acn-crm-ab-esq input[placeholder="Ex: 280000"]', AND = '.acn-crm-ab-dir-corpo textarea', NOTA = '.acn-crm-nota-editor';
const ferramentasDeSair = (p, b) => {
  const aberta = async () => !!(await texto(p, '.acn-crm-ab-titulo')), nada = async nome => { confere('sair, ' + nome + ': fecha sem perguntar', !(await texto(p, SAIR)) && !(await aberta()), await texto(p, SAIR)); };
  const pergunta = async (nome, itens, resposta = 'Continuar') => { const x = await texto(p, SAIR), l = await textos(p, SAIR + ' li'); confere('sair, ' + nome + ': pergunta e diz o quê', [...l].sort().join('|') === [...itens].sort().join('|'), [x, l]); await clicar(p, SAIR + ' button', resposta, 700); };
  const escrever = async (s, x) => { await p.click(s); await p.keyboard.type(x); await espera(150); }, abrir = async () => { await p.evaluate(i => { location.hash = '#/crm/card/' + i; }, D.doEst('e3')[0].id); await p.waitForSelector('.acn-crm-ab-fundo', { timeout: 20000 }); await espera(900); };
  return { aberta, nada, pergunta, escrever, abrir, x: () => clicar(p, AB + 'button[aria-label="Fechar"]', '', 700) };
};
async function sairCard() {
  const t = await abrirEm(), { p, b } = t, { aberta, nada, pergunta, escrever, abrir, x } = ferramentasDeSair(p, b), hash = () => p.evaluate(() => location.hash);
  try {
    await abrir(); await x(); await nada('nada mudado');
    await abrir(); await por(p, VALOR, '4321'); await espera(200); await x(); await pergunta('o ✕', ['Dados do card']); confere('sair: continuar mantém o digitado', await aberta() && /4\.321/.test(await p.$eval(VALOR, e => e.value)), await p.$eval(VALOR, e => e.value));
    await escrever(AND, 'Andamento por gravar'); await clicar(p, '.acn-crm-ab-rodape button', 'Fechar', 600); await pergunta('o Fechar do rodapé', ['Dados do card', 'Nova atualização do andamento']);
    // gravado não conta mais, mesmo com a caixa fora da tela
    await clicar(p, '.acn-crm-ab-dir-corpo button', 'Registrar', 900); await clicar(p, TAB, 'Arquivos', 700); confere('sair: gravado o andamento, a aba troca direto', !(await texto(p, SAIR)) && /Adicionar em Arquivos/.test(await texto(p, '.acn-crm-ab-dir-corpo'))); await clicar(p, AB + 'button', 'Salvar Alterações', 1500); await x(); await nada('tudo gravado');
    // o Voltar do navegador
    await abrir(); const deLa = await hash(); await por(p, VALOR, '9876'); await espera(200); await p.goBack(); await espera(700); confere('sair, Voltar: a janela e o endereço ficam', await aberta() && await hash() === deLa, await hash()); await pergunta('Voltar', ['Dados do card']); await p.goBack(); await espera(700); await pergunta('Voltar de novo', ['Dados do card'], 'Fechar sem salvar'); await espera(600); confere('sair, Voltar: descartar fecha e a barra volta à tela', !(await aberta()) && await hash() === '#/crm', await hash());
    await abrir(); confere('sair: descartado não volta', !/9\.876/.test(await p.$eval(VALOR, e => e.value)), await p.$eval(VALOR, e => e.value)); await p.goBack(); await espera(900); await nada('Voltar sem nada mudado');
    // a legenda escrita num card não aparece em outro
    await abrir(); await clicar(p, TAB, 'Arquivos', 700); await escrever('.acn-crm-ab-dir-corpo input[placeholder^="Legenda"]', 'Legenda solta'); await x(); await pergunta('legenda', ['Texto ou arquivo ainda não adicionado'], 'Fechar sem salvar'); await clicar(p, coluna('Lead') + ' .acn-crm-card-tit, ' + coluna('Lead') + ' .acn-crm-card button', '', 1200); await clicar(p, TAB, 'Arquivos', 700); confere('sair: a legenda descartada não passa para outro card', await p.$eval('.acn-crm-ab-dir-corpo input[placeholder^="Legenda"]', e => e.value) === ''); await x(); await nada('outro card');
    semErro(t);
  } finally { await t.browser.close(); }
}
async function sairNota() {
  const t = await abrirEm(), { p, b } = t, { aberta, nada, pergunta, escrever, abrir, x } = ferramentasDeSair(p, b), nota = () => p.$eval(NOTA, e => e.innerText.trim());
  b.T.licitacao_documentos.push({ id: 'dn', licitacao_id: D.doEst('e3')[0].id, categoria: 'nota__andamento', nome: '__nota_livre__', conteudo: '<div>Nota que já existia</div>', criado_em: '2026-12-01T12:00:00Z' });
  try {
    await abrir(); await espera(500); confere('nota: carrega a gravada', await nota() === 'Nota que já existia', await nota()); await x(); await nada('nota só lida');
    await abrir(); await espera(500); await escrever(NOTA, ' e mais'); await clicar(p, TAB, 'Custos', 600); confere('nota: trocar de aba pergunta', /Sair desta aba sem salvar\?/.test(await texto(p, SAIR)), await texto(p, SAIR)); await pergunta('trocar de aba', ['Nota da Área Livre']); confere('nota: continua na aba, com o texto', /e mais/.test(await nota()) && /Andamento/.test(await p.$eval(TAB + '[aria-selected=true]', e => e.innerText)), await nota());
    // minimizar guarda a janela inteira
    await clicar(p, AB + 'button[aria-label="Minimizar"]', '', 500); confere('minimizada: a janela sai da vista', !(await aberta()) && !(await p.$('.acn-crm-ab-fundo'))); await clicar(p, MIN, 'Fechar', 600); await pergunta('o ✕ da barra minimizada', ['Nota da Área Livre']);
    await clicar(p, coluna('Lead') + ' .acn-crm-card-tit, ' + coluna('Lead') + ' .acn-crm-card button', '', 700); await pergunta('abrir outro card', ['Nota da Área Livre']); await clicarNoMenu(p, 'Início'); await espera(700); await pergunta('ir para outra tela', ['Nota da Área Livre']); confere('sair: continuar fica na tela do Comercial', /^#\/crm/.test(await p.evaluate(() => location.hash)) && !!(await textos(p, MIN)).length);
    await clicar(p, MIN, 'Restaurar', 700); confere('minimizar e restaurar mantém a nota (antes ficava em branco)', /Nota que já existia/.test(await nota()) && /e mais/.test(await nota()), await nota());
    b.gravacoes.length = 0; await clicar(p, '.acn-crm-nota-rodape button', 'Salvar Nota', 900); confere('nota: grava o texto inteiro', daTab(b, 'licitacao_documentos').some(g => /Nota que já existia/.test(JSON.stringify(g.corpo)) && /e mais/.test(JSON.stringify(g.corpo))), b.gravacoes.map(g => g.corpo)); await clicar(p, TAB, 'Custos', 700); confere('nota: gravada, a aba troca direto', !(await texto(p, SAIR)) && /Adicionar em Custos/.test(await texto(p, '.acn-crm-ab-dir-corpo')));
    // salvar com outro estágio fecha a janela: o andamento por gravar não vai junto calado
    await clicar(p, TAB, 'Andamento', 700); await escrever(AND, 'Por gravar'); const est = await p.$$eval('.acn-crm-ab-esq select', l => l.flatMap(s => [...s.options]).find(o => /Desist|Perdid/.test(o.text))?.value); await p.evaluate(v => { const s = [...document.querySelectorAll('.acn-crm-ab-esq select')].find(x => [...x.options].some(o => o.value === v)); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, est); await espera(300);
    b.gravacoes.length = 0; await clicar(p, AB + 'button', 'Salvar Alterações', 900); confere('estágio: diz por que fecha', /Salvar com outro estágio fecha esta janela/.test(await texto(p, SAIR)), await texto(p, SAIR)); await pergunta('salvar com outro estágio', ['Nova atualização do andamento']); confere('estágio: nada gravado e a janela fica', !daTab(b, 'crm_oportunidades').length && await aberta()); semErro(t);
  } finally { await t.browser.close(); }
}
/** 27/12/2026, achados da revisão: com o card minimizado (ou uma OP por cima dele) o resto da tela segue valendo, e era por ali que o digitado ainda se perdia. */
const lento = (p, ms, so = '') => p.evaluate((m, metodo) => { const f = window.fetchDeAntes ||= window.fetch; window.fetch = (...a) => (!metodo || (a[1]?.method || 'GET') === metodo ? new Promise(r => setTimeout(r, m)) : Promise.resolve()).then(() => f(...a)); }, ms, so);
const minimizar = p => clicar(p, AB + 'button[aria-label="Minimizar"]', '', 500);
async function sairMinimizada() {
  const t = await abrirEm(), { p, b } = t, { aberta, pergunta, escrever, abrir, x } = ferramentasDeSair(p, b), id = D.doEst('e3')[0].id, linha = b.T.crm_oportunidades.find(o => o.id === id), titulo = linha.titulo, valor = () => p.$eval(VALOR, e => e.value), nota = () => p.$eval(NOTA, e => e.innerText.trim()), campos = () => p.$$eval('.acn-crm-ab-esq input', l => l.map(e => e.value).join('|')), DOIS = ['Dados do card', 'Nota da Área Livre'];
  b.T.licitacao_documentos.push({ id: 'dn', licitacao_id: id, categoria: 'nota__andamento', nome: '__nota_livre__', conteudo: '<div>Nota que já existia</div>', criado_em: '2026-12-01T12:00:00Z' });
  try {
    await abrir(); await espera(500); await escrever(NOTA, ' e mais'); await clicar(p, '.acn-crm-ab-linha button', 'Mudar'); await fecharJ(p, 'Quente'); await fecharJ(p, 'Salvar'); await espera(1200); confere('mudar a temperatura não desmonta a janela nem apaga a nota', await aberta() && /Nota que já existia/.test(await nota()) && /e mais/.test(await nota()), await nota());
    await por(p, VALOR, '4321'); await espera(200); await minimizar(p); confere('minimizada: o ✕ da barra não fica debaixo do chat', await p.evaluate(s => { const e = [...document.querySelectorAll(s)].pop(), r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.getAttribute('aria-label') === 'Fechar' && (e === x || e.contains(x)); }, '.acn-crm-ab-min button')); await clicar(p, 'button', 'Nova venda direta', 700); await por(p, 'input[placeholder^="Ex: Projeto Rádios"]', 'Outra venda'); await espera(200); await fecharJ(p); await clicar(p, '.acn-dialogo button', 'Fechar sem salvar', 600); await clicar(p, MIN, 'Restaurar', 700);
    confere('a Nova venda não escreve por cima do card minimizado', /4\.321/.test(await valor()) && !/Outra venda/.test(await campos()) && (await campos()).includes(titulo), await campos());
    await minimizar(p); await p.evaluate(i => window.dispatchEvent(new CustomEvent('analise:abrir-origem', { detail: { origem: 'crm', origemId: i } })), id); await espera(700); confere('a busca pelo próprio card o restaura, sem perguntar', !(await texto(p, SAIR)) && await aberta() && /4\.321/.test(await valor()), await texto(p, SAIR));
    await minimizar(p); await p.evaluate(() => import(performance.getEntriesByType('resource').map(r => r.name).find(n => /\/EnderecoDoNavegador\.ts/.test(n))).then(m => m.abrirComoLink('#/logistica/fretes')));   // o mesmo arquivo que a tela carregou
     await espera(700); await pergunta('atalho aberto como link', DOIS); confere('e a tela fica', /^#\/crm/.test(await p.evaluate(() => location.hash)) && !!(await textos(p, MIN)).length);
    await p.evaluate(() => { sessionStorage.setItem('pendingOsFromCrm', '{}'); window.dispatchEvent(new CustomEvent('crm:navegar-sac')); }); await espera(700); await pergunta('lançar a OS de outro card', DOIS); confere('ficando, o recado da OS some', await p.evaluate(() => sessionStorage.getItem('pendingOsFromCrm')) === null);
    await p.evaluate(() => { sessionStorage.setItem('pendingOsFromViagem', '{}'); window.dispatchEvent(new CustomEvent('acn:trocar-aba', { detail: { aba: 'sac' } })); }); await espera(700); await pergunta('gerar a OS de uma viagem', DOIS); confere('ficando, o recado da viagem some', await p.evaluate(() => sessionStorage.getItem('pendingOsFromViagem')) === null);
    // salvar outra coisa da tela não é salvar o card
    await clicar(p, 'button', 'Nova venda direta', 700); await por(p, 'input[placeholder^="Ex: Projeto Rádios"]', 'Outra venda'); await por(p, 'input[placeholder="Nome do contato"]', 'Contato Inventado'); await por(p, 'input[placeholder="email@exemplo.com"]', 'contato@exemplo.com'); await espera(200); await lento(p, 1500, 'POST'); await fecharJ(p, 'Salvar'); await clicar(p, MIN, 'Fechar', 500); await pergunta('fechar enquanto a venda nova é salva', DOIS); await lento(p, 0); await espera(2600);
    // sem nada por salvar, o card que mudou enquanto estava minimizado volta com os dados de agora
    await clicar(p, MIN, 'Restaurar', 600); await x(); await pergunta('fechar', DOIS, 'Fechar sem salvar'); await abrir(); await minimizar(p); Object.assign(linha, { nome_contato: 'Mudou lá fora' });
    await clicar(p, MIN, 'Restaurar', 1000); confere('sem nada por salvar, volta com os dados de agora', /Mudou lá fora/.test(await campos()), await campos()); semErro(t);
  } finally { await t.browser.close(); }
}
async function sairCaminhos() {
  const t = await abrirEm(), { p, b } = t, { aberta, nada, pergunta, escrever, abrir, x } = ferramentasDeSair(p, b), [id, outro] = [D.doEst('e3')[0].id, b.T.crm_oportunidades.find(o => o.id !== D.doEst('e3')[0].id).id], hash = () => p.evaluate(() => location.hash), ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await espera(1300); };
  b.T.licitacao_documentos.push({ id: 'dn', licitacao_id: id, categoria: 'nota__andamento', nome: '__nota_livre__', conteudo: '<div>Nota que já existia</div>', criado_em: '2026-12-01T12:00:00Z' });
  try {
    // a OP por cima do card: o atalho que volta ao Comercial fecharia os dois
    await abrir(); await escrever(AND, 'Por gravar'); await ir('#/op/' + b.T.oples[0].opl); confere('a OP abre por cima e nada pergunta', !(await texto(p, SAIR)) && /^#\/op\//.test(await hash()), await hash()); await p.evaluate(() => window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'crm' } }))); await espera(700); await pergunta('OP por cima, voltar ao Comercial', ['Nova atualização do andamento']); confere('continua onde estava', /^#\/op\//.test(await hash()) && !!(await p.$('.acn-crm-ab-fundo')), await hash());
    await p.goBack(); await espera(900); confere('fechando a OP, o card e o texto ficam', await hash() === '#/crm/card/' + id && await p.$eval(AND, e => e.value) === 'Por gravar', await hash()); await x(); await pergunta('fechar', ['Nova atualização do andamento'], 'Fechar sem salvar'); await espera(500);
    // o mesmo com a OP aberta antes do card: recusado o Voltar, o ✕ da OP não leva o card junto
    await ir('#/op/' + b.T.oples[0].opl); await abrir(); await escrever(AND, 'Por gravar'); await p.goBack(); await espera(1000); confere('Voltar traz a OP por cima, sem perguntar', !(await texto(p, SAIR)) && /^#\/op\//.test(await hash()), await hash()); await p.goBack(); await espera(800); await pergunta('Voltar com a OP por cima', ['Nova atualização do andamento']); await clicar(p, '.acn-opl-overlay button[aria-label="Fechar"]', '', 1200);
    confere('o ✕ da OP deixa o card, o texto e a barra dele', !(await texto(p, SAIR)) && await hash() === '#/crm/card/' + id && await p.$eval(AND, e => e.value) === 'Por gravar', await hash()); await x(); await pergunta('fechar', ['Nova atualização do andamento'], 'Fechar sem salvar'); await espera(500);
    // recusar o Avançar não deixa o outro card no caminho do ✕
    await ir('#/crm/card/' + id); await ir('#/crm/card/' + outro); await p.goBack(); await espera(1300); await por(p, VALOR, '4321'); await espera(200); await p.goForward(); await espera(800); await pergunta('Avançar', ['Dados do card']); confere('Avançar: a barra fica no card', await hash() === '#/crm/card/' + id, await hash()); await x(); await pergunta('fechar depois do Avançar', ['Dados do card'], 'Fechar sem salvar'); await espera(1500); confere('o ✕ volta à lista, não ao card recusado', !(await aberta()) && await hash() === '#/crm', await hash());
    // a nota que não foi lida não se salva; o que se escreveu ali ainda se avisa, e fica ao tentar de novo
    b.falha.licitacao_documentos = true; await abrir(); await espera(900); await escrever(NOTA, 'Escrito sem ler'); await x(); await pergunta('nota não lida', ['Nota da Área Livre']); b.falha.licitacao_documentos = false; const deNovo = await p.evaluateHandle(() => { let e = document.querySelector('.acn-crm-nota-editor'); while (e && ![...e.querySelectorAll('button')].some(x => /Tentar de novo/.test(x.innerText))) e = e.parentElement; return [...e.querySelectorAll('button')].find(x => /Tentar de novo/.test(x.innerText)); }); await deNovo.click(); await espera(900); const n = await p.$eval(NOTA, e => e.innerText); confere('tentar de novo traz a nota e mantém o escrito', /Nota que já existia/.test(n) && /Escrito sem ler/.test(n), n);
    // antes de a nota chegar não se salva por cima dela
    await clicar(p, TAB, 'Arquivos', 300); if (await texto(p, SAIR)) await clicar(p, SAIR + ' button', 'Sair sem salvar', 700); await lento(p, 2000, 'GET'); await clicar(p, TAB, 'Andamento', 300); await escrever(NOTA, 'Escrito antes'); b.gravacoes.length = 0; await clicar(p, '.acn-crm-nota-rodape button', 'Salvar Nota', 400); confere('nota ainda não lida: não salva por cima', !b.gravacoes.length && /está sendo lida/.test(await texto(p, '.acn-avisos')), [b.gravacoes.map(g => g.tab), await texto(p, '.acn-avisos')]); await espera(3200); await lento(p, 0); const antes = await p.$eval(NOTA, e => e.innerText); confere('e o escrito fica abaixo dela', /Nota que já existia/.test(antes) && /Escrito antes/.test(antes), antes);
    // registrar o arquivo não é registrar o andamento
    await escrever(AND, 'Andamento parado'); await clicar(p, TAB, 'Arquivos', 300); if (await texto(p, SAIR)) await clicar(p, SAIR + ' button', 'Sair sem salvar', 700); await escrever('.acn-crm-ab-dir-corpo input[placeholder^="Legenda"]', 'Legenda indo'); await lento(p, 1500, 'POST'); await clicar(p, '.acn-crm-ab-dir-corpo button', 'Salvar', 200); const LEGENDA = '.acn-crm-ab-dir-corpo input[placeholder^="Legenda"]'; await por(p, LEGENDA, 'Legenda do próximo'); await x(); await pergunta('fechar enquanto o arquivo é salvo', ['Nova atualização do andamento']); await lento(p, 0); await espera(2000); confere('a legenda do próximo arquivo fica quando o primeiro termina', await p.$eval(LEGENDA, e => e.value) === 'Legenda do próximo', await p.$eval(LEGENDA, e => e.value));
    await lento(p, 1500, 'POST'); await clicar(p, '.acn-crm-ab-dir-corpo button', 'Salvar', 200); await clicar(p, TAB, 'Andamento', 900); await lento(p, 0); await espera(2200); confere('o arquivo que termina depois não esvazia a aba em que se está', !/Nenhuma atualização registrada/.test(await texto(p, '.acn-crm-ab-dir-corpo')), await texto(p, '.acn-crm-ab-dir-corpo')); await p.evaluate(s => { const e = document.querySelector(s); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, ''); e.dispatchEvent(new Event('input', { bubbles: true })); }, AND); await escrever(NOTA, ' fim');
    // a gravação em curso não é "não salvo"
    await lento(p, 900); await clicar(p, '.acn-crm-nota-rodape button', 'Salvar Nota', 200); await clicar(p, TAB, 'Custos', 400); const emCurso = await texto(p, '.acn-dialogo'); confere('salvando: diz que ainda está sendo salvo', /Ainda está sendo salvo: Nota da Área Livre/.test(emCurso) && !/se perde:/.test(emCurso), emCurso); await clicar(p, '.acn-dialogo button', 'Cancelar', 3500); await lento(p, 0); await x(); await nada('nota gravada');
    // com outro estágio a janela fecha assim que grava, sem esperar a releitura
    await abrir(); const est = await p.$$eval('.acn-crm-ab-esq select', l => l.flatMap(s => [...s.options]).find(o => /Desist|Perdid/.test(o.text))?.value); confere('estágio: não há como ficar sem', !(await p.$$eval('.acn-crm-ab-esq select', (l, v) => [...l.find(s => [...s.options].some(o => o.value === v)).options].some(o => !o.value), est))); await p.evaluate(v => { const s = [...document.querySelectorAll('.acn-crm-ab-esq select')].find(q => [...q.options].some(o => o.value === v)); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, est); await espera(200);
    await lento(p, 2500, 'GET'); await clicar(p, AB + 'button', 'Salvar Alterações', 900); confere('estágio: a janela fecha antes da releitura', !(await aberta())); await lento(p, 0); semErro(t);
  } finally { await t.browser.close(); }
}
/** O card aberto por link ou F5: a nota chegava com a tela ainda em "Carregando CRM...", o editor nascia em branco e salvar apagava a que existia. */
async function sairLink() {
  const id = D.doEst('e3')[0].id, t = await abrirEm({ rota: 'crm/card/' + id, espera: '.acn-crm-ab-fundo', antes: b => b.T.licitacao_documentos.push({ id: 'dn', licitacao_id: id, categoria: 'nota__andamento', nome: '__nota_livre__', conteudo: '<div>Nota que já existia</div>', criado_em: '2026-12-01T12:00:00Z' }) }), { p, b } = t, { nada, pergunta, escrever, x } = ferramentasDeSair(p, b);
  try {
    await espera(800); confere('por link, a nota aparece', /Nota que já existia/.test(await p.$eval(NOTA, e => e.innerText)), await p.$eval(NOTA, e => e.innerText)); await escrever(NOTA, ' e mais'); await x(); await pergunta('nota, por link', ['Nota da Área Livre']); await clicar(p, '.acn-crm-nota-rodape button', 'Salvar Nota', 900); confere('por link, salvar mantém a nota', daTab(b, 'licitacao_documentos').some(g => /Nota que já existia.*e mais/.test(JSON.stringify(g.corpo))), b.gravacoes.map(g => g.corpo)); await x(); await nada('salva'); semErro(t);
  } finally { await t.browser.close(); }
}
const layout = Object.fromEntries(Object.entries(TAM).map(([n, o]) => [`layout-${n}`, async () => {
  const id = D.doEst('e3')[0].id, t = await abrirEm({ ...o, antes: b => b.naoVistas.push(id) }), { p } = t;
  const mede = async (parte, raiz) => { if (o.escuro) await p.evaluate(() => document.body.classList.add('dark')); await espera(250); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `j-${n}-${parte}.png`) }); const r = await medir(p, raiz); confere(`layout ${n} ${parte}`, !r.length, r); };
  const JV = '.acn-vn-janela', cel = !!(await p.$('.acn-set-bt')), etapa = async x => { if (cel) await clicar(p, '.acn-set-bt', x, 400); }, abreMenu = async (col, item) => { await etapa(col); await menuDo(p, col, item, 900); };
  try {
    await clicar(p, 'button', 'Nova venda direta', 700); await mede('nova', JV); await fecharJ(p);
    for (const [col, item, parte, fecha] of [['Enviado', 'Atualizar andamento', 'andamento', null], ['Enviado', 'Temperatura', 'temperatura', 'Cancelar'], ['Empenhado', 'Vincular a processo', 'vincular', 'Fechar'], ['Estimativa', 'Converter em', 'converter', 'Cancelar'], ['Empenhado', 'Nova venda', 'venda', 'Cancelar']]) { await abreMenu(col, item); await mede(parte, JV); if (fecha) await fecharJ(p, fecha); else await clicar(p, JV + ' button[aria-label="Fechar"]', ''); }
    if (!cel) for (const [de, para, parte, fecha] of [['Lead', 'Enviado', 'enviar', 'Cancelar'], ['Lead', 'Empenhado', 'ganha', 'Cancelar'], ['Lead', 'Perdido', 'perda', 'Cancelar'], ['Empenhado', 'Faturado', 'faturado', 'Entendido'], ['Enviado', 'Aguardando Empenho', 'checklist', 'Cancelar']]) { await arrastar(p, de, para); await mede(parte, JV); await fecharJ(p, fecha); }
    await clicar(p, 'button', 'Passar cards e OPs', 1300); await mede('carteira', JV); await fecharJ(p);
    await p.goto(BASE + '#/crm/contatos', { waitUntil: 'domcontentloaded' }); await espera(1800); await mede('contatos', '[data-teste=contatos]'); await clicar(p, '.acn-vn-item-abrir', 'Cap.'); await mede('contato', '[data-teste=contatos]'); await clicar(p, '[data-teste=ficha-contato] button', 'Registrar contato'); await mede('interacao', JV); await fecharJ(p); await clicar(p, '[data-teste=ficha-contato] button', 'Editar'); await mede('contato-editar', JV); await fecharJ(p);
    await p.goto(BASE + '#/crm/card/' + id, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.acn-crm-ab-fundo', { timeout: 30000 }); await espera(1500); await mede('card', '.acn-crm-ab-fundo'); const estreita = await p.$('.acn-msp.estreita'); if (estreita) { await clicar(p, '.acn-msp button', 'Abas', 700); await mede('card-abas', '.acn-crm-ab-fundo'); }
    await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Arquivos', 900); await mede('card-arquivos', '.acn-crm-ab-fundo'); await clicar(p, '.acn-crm-ab-abas [role=tab]', 'Análise', 900); await mede('card-analise', '.acn-crm-ab-fundo'); if (estreita) await clicar(p, '.acn-msp button', 'Dados', 500); await clicar(p, '.acn-anx-contagem', '', 1000); await mede('anexos', JV); semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partes = { cartao, funil, card, 'sair-card': sairCard, 'sair-nota': sairNota, 'sair-minimizada': sairMinimizada, 'sair-caminhos': sairCaminhos, 'sair-link': sairLink, contatos, ops, vendedor, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda(), roda(), roda()]);
  if (RETRATO) for (const k in retratos) console.log('RETRATO ' + k + ' ' + JSON.stringify(retratos[k]));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
