// Testa as janelas do Compras no visual novo (etapa 10, fatia 2): Mesa de Cotações, comparativo, senha, Resumo, prazo de entrega, cadastro de fornecedor e as do fluxo. Dados INVENTADOS, toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_compras_janelas.cjs      SO=mesa|aprovar|resumo|fluxo|confirmar|editar|falha|operador|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./compras_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /rpc\//.test(u) ? { ok: true } : /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
const APROVADOR = { ...USUARIO_ADMIN, pode_aprovar_compra: true }, { FORNECEDORES } = dados;
// três pedidos com o que as janelas precisam: dois itens e duas cotações, a compra de dois fornecedores aprovada e a comprada com histórico
const ITENS = [{ nome: 'PARAFUSO DE EXEMPLO', quantidade: 10, valor: 2, descricao: 'aço' }, { nome: 'PORCA DE EXEMPLO', quantidade: 20 }];
const PEDIDOS = dados.PEDIDOS.map((p, i) => [2, 3].includes(i) ? { ...p, itens: ITENS } : i === 4 ? { ...p, itens: ITENS, vencedora_id: 'v1', vencedoras: [{ cotacao_id: 'v1', fornecedor: 'Ferragens Exemplo', itens: [0], valor: 200 }, { cotacao_id: 'v2', fornecedor: 'Racks Exemplo', itens: [1], valor: 120.5 }] } : p);
const cot = (id, ped, f, a, b, x) => ({ id, pedido_id: PEDIDOS[ped].id, fornecedor_nome: f.nome, fornecedor_id: f.id, valor: a * 10 + b * 20, valor_unitario: null, quantidade: null, criado_em: '2026-12-20T10:00:00Z', servicos: null, frete_tipo: 'gratis', condicao_pagamento: '30 dias', prazo_entrega: '5 dias', observacoes: 'Proposta de exemplo', area_livre: '',
  itens: [{ indice: 0, nome: ITENS[0].nome, quantidade: 10, valor_unitario: a }, { indice: 1, nome: ITENS[1].nome, quantidade: 20, valor_unitario: b }], ...x });
const COT = [2, 3].flatMap(i => [cot('00000000-0000-4000-c00' + i + '-000000000001', i, FORNECEDORES[0], 3, 1), cot('00000000-0000-4000-c00' + i + '-000000000002', i, FORNECEDORES[1], 2.5, 1.2)]);
const HIST = [{ id: 'h1', pedido_id: PEDIDOS[5].id, tipo: 'avanco', status_de: 'Aprovado', status_para: 'Comprado', motivo: 'Compra de exemplo', usuario_nome: 'Comprador Exemplo', criado_em: '2026-12-20T10:00:00Z', dados: {} }];
const APROV = [{ id: 'a1', pedido_id: PEDIDOS[5].id, nivel: 1, nivel_nome: 'Diretoria', status: 'aprovado', respondido_por_nome: 'Aprovador Exemplo', tipo: 'valor' }];
const simular = (url, r) => {
  const u = decodeURIComponent(url).replace(/\+/g, ' '), eq = c => (u.match(new RegExp('[?&]' + c + '=eq\\.([^&]*)')) || [])[1], objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  if (r && r.method && r.method() === 'HEAD') return /pcp_cotacoes_fornecedores/.test(u) ? { body: '', headers: { 'content-range': '*/' + COT.filter(c => c.pedido_id === eq('pedido_id')).length } } : dados.simular(url, r);
  if (/\/pcp_pedidos_compra\?/.test(u)) { let l = PEDIDOS; for (const c of ['id', 'status_compra', 'forma_recebimento']) if (eq(c)) l = l.filter(p => String(p[c]) === eq(c)); return { body: objeto ? l[0] || null : l }; }
  if (/\/pcp_pedidos_compra_valores\?/.test(u)) return { body: PEDIDOS.map(p => ({ pedido_id: p.id, valor_compra: p.valor_compra, vencedoras_valores: null, itens_valores: null })) };
  if (/\/pcp_cotacoes_fornecedores\?/.test(u)) return { body: COT.filter(c => !eq('pedido_id') || c.pedido_id === eq('pedido_id')) };
  if (/\/pcp_pedidos_compra_historico\?/.test(u)) return { body: HIST.filter(h => h.pedido_id === eq('pedido_id')) };
  if (/\/pcp_aprovacoes\?/.test(u)) return { body: APROV.filter(h => h.pedido_id === eq('pedido_id')) };
  if (/\/op_acompanhamentos\?/.test(u)) return { body: eq('referencia_id') === PEDIDOS[5].id ? [{ id: 'ac1', criado_em: '2026-12-21T10:00:00Z', usuario_nome: 'Pessoa Exemplo', texto: 'Fornecedor confirmou de exemplo' }] : [] };
  if (/\/auth_usuarios/.test(u) && /perfil/.test(u) && /Compras/.test(u)) return { body: [{ email: 'comprador@teste.invalid', nome: 'Comprador Exemplo', perfil: 'Compras' }] };
  return dados.simular(url, r);
};
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v, n = 0) => p.evaluate((x, val, k) => { const i = document.querySelectorAll(x)[k]; if (!i) throw new Error('sem campo ' + x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : i.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v, n);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'cpj-' + n + '.png') }) : null);
const N = i => PEDIDOS[i].numero_pedido, CARTAO = i => `.acn-cmp-card[data-pedido="${N(i)}"] `, J = n => `[role=dialog][aria-label="${n}"] `, MESA = J('Mesa de cotações'), RES = J('Resumo da solicitação');
async function abrirEm(o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoCompras: 'quadro', simular, escritaSimulada: ESCRITA, usuario: APROVADOR, ...o }), p = t.page;
  await p.goto(BASE + '#/compras', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-cmp-card', { timeout: 60000 }); await espera(1000);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p };
}
const mover = async (p, i, rotulo) => { await clicar(p, CARTAO(i) + '[aria-label="Etapa, edição e descarte"]', '', 250); await clicar(p, '[role=menuitem]', rotulo, 900); };
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const nova = p => p.evaluate(() => [...document.querySelectorAll('.modal-overlay')].every(x => x.classList.contains('acn-vn')));

async function mesa() {
  const t = await abrirEm(), { p } = t;
  try {
    await clicar(p, CARTAO(2) + 'button', 'Cotações', 1300); await foto(p, 'mesa'); const x = await texto(p, MESA);
    confere('Mesa: o pedido ao lado, os itens e as cotações', /Mesa de Cotações — PC-90003/.test(x) && /O que foi pedido/i.test(x) && /quem fornece cada um/i.test(x) && /Ferragens Exemplo/.test(x) && /Racks Exemplo/.test(x) && /menor preço/.test(x) && /Nova Cotação de Fornecedor/i.test(x) && /Proposta de exemplo/.test(x), x);
    const larg = s => p.$eval(s, e => e.getBoundingClientRect().width); confere('Mesa: as cotações na parte larga e o pedido ao lado', await larg(MESA + '.acn-vn-janela-meio') > 2 * await larg(MESA + '.acn-vn-janela-lado')); confere('Mesa: os botões de cada cotação', (await textos(p, MESA + '.acn-cmp-cot button')).filter(b => b === 'Aprovar esta cotação para os itens dela').length === 2 && (await p.$$(MESA + '[aria-label="Corrigir valores desta cotação"]')).length === 2 && (await p.$$(MESA + '[aria-label="Remover"]')).length === 2, await textos(p, MESA + '.acn-cmp-cot button')); confere('visual novo', await nova(p));
    await clicar(p, MESA + 'button', 'Comparar preços item a item', 600); await foto(p, 'comparativo'); const c = await texto(p, J('Comparativo de preços')); confere('Comparativo por cima da Mesa', /PC-90003/.test(c) && /menor preço/i.test(c) && /R\$ 45,00/.test(c), c); await clicar(p, J('Comparativo de preços') + 'button', 'Voltar à mesa'); confere('volta à Mesa', !!(await p.$(MESA.trim())) && !(await p.$(J('Comparativo de preços').trim())));
    await clicar(p, MESA + '[aria-label="Corrigir valores desta cotação"]', '', 600); confere('corrigir abre os campos', !!(await p.$(MESA + '.acn-cmp-cot-edicao'))); await clicar(p, MESA + '.acn-cmp-cot-edicao button', 'Salvar Correção', 1500); confere('a correção grava', gravou(t, 'PATCH', /pcp_cotacoes_fornecedores/).length > 0, t.gravacoes.map(g => g.metodo + g.url.slice(-60)));
    await clicar(p, MESA + 'button', 'Adicionar Cotação', 600); confere('cotação vazia é recusada', (await lerAlertas(p)).some(a => /Escolha o fornecedor cadastrado/.test(a)));
    await clicar(p, MESA + 'button', 'Cadastrar fornecedor', 600); await foto(p, 'fornecedor'); confere('cadastrar fornecedor por cima da Mesa', /CNPJ ou CPF/i.test(await texto(p, J('Cadastrar fornecedor'))) && await nova(p)); await clicar(p, J('Cadastrar fornecedor') + 'button', 'Cancelar'); await clicar(p, MESA + '.acn-fechar', '', 700); confere('a Mesa fecha no X', !(await p.$(MESA.trim())), await texto(p, '.modal-overlay')); semErro(t);
  } finally { await t.browser.close(); }
}
async function aprovar() {
  const t = await abrirEm(), { p } = t;
  try {
    await clicar(p, CARTAO(3) + 'button', 'Aprovação', 1300); await clicar(p, MESA + 'button', 'Aprovar esta cotação para os itens dela', 900); await foto(p, 'senha'); const x = await texto(p, J('Confirmar aprovação')); confere('a senha, com os itens marcados', /Sua senha/i.test(x) && /PARAFUSO DE EXEMPLO/.test(x) && (await p.$$(J('Confirmar aprovação') + 'input[type=checkbox]:checked')).length === 2 && await nova(p), x);
    await clicar(p, J('Confirmar aprovação') + '.acn-modal-rodape button', 'Confirmar', 700); confere('sem senha não aprova', /senha/i.test(await texto(p, J('Confirmar aprovação') + '.acn-txt-erro')) && !gravou(t, 'PATCH', /pcp_pedidos_compra\?/).length); await clicar(p, J('Confirmar aprovação') + 'button', 'Cancelar'); confere('Cancelar volta à Mesa', !!(await p.$(MESA.trim()))); semErro(t);
  } finally { await t.browser.close(); }
}
async function resumo() {
  const t = await abrirEm(), { p } = t;
  try {
    await clicar(p, CARTAO(5) + '.acn-vn-kc-codigo', '', 1500); await foto(p, 'resumo'); const x = await texto(p, RES);
    confere('Resumo: dados, compra, aprovação, histórico e andamento', [/Resumo — PC-90006/, /OC-2026-9001/, /Empresa que compra/i, /R\$ 1\.500,00/, /Diretoria/, /Compra de exemplo/, /Fornecedor confirmou de exemplo/, /Prazo prometido/i, /Solicitado por/i, /Cotações de fornecedores/i].every(r => r.test(x)), x); confere('Resumo: botões', ['Alterar a data', 'Imprimir', 'Fechar'].reduce((ok, b) => ok && x.includes(b), true), x);
    await clicar(p, RES + 'button', 'Alterar a data', 600); await foto(p, 'prazo'); confere('prazo por cima do Resumo', /Nova data de entrega/i.test(await texto(p, J('Prazo de entrega'))) && await nova(p)); await por(p, J('Prazo de entrega') + 'input[type=date]', dados.dia(9)); await clicar(p, J('Prazo de entrega') + 'button', 'Salvar prazo', 1600); confere('grava o prazo', t.gravacoes.some(g => new RegExp(dados.dia(9)).test(g.corpo || '')), t.gravacoes.map(g => g.url.slice(-70)));
    await clicar(p, RES + '.acn-fechar'); confere('fecha no X', !(await p.$(RES.trim()))); semErro(t);
  } finally { await t.browser.close(); }
}
async function fluxo() {
  const t = await abrirEm(), { p } = t, pat = () => gravou(t, 'PATCH', /pcp_pedidos_compra\?/).pop();
  try {
    await clicar(p, CARTAO(0) + 'button', 'Iniciar', 900); await foto(p, 'iniciar'); confere('Iniciar: o comprador do setor', /Comprador responsável/i.test(await texto(p, J('Iniciar cotação'))) && await nova(p) && (await textos(p, J('Iniciar cotação') + '.acn-modal-rodape button')).join('|') === 'Iniciar cotação|Cancelar', await textos(p, J('Iniciar cotação') + 'button')); await por(p, J('Iniciar cotação') + 'select', 'comprador@teste.invalid'); await clicar(p, J('Iniciar cotação') + '.acn-modal-rodape button', 'Iniciar', 1300); confere('Iniciar grava a etapa e o comprador', pat()?.corpo.status_compra === 'Em Andamento' && pat().corpo.comprador_nome === 'Comprador Exemplo', pat());
    await mover(p, 5, 'Voltar para Aprovado'); const v = J('Voltar para "Aprovado"').replace('"Voltar para "Aprovado""', "'Voltar para \"Aprovado\"'"); await foto(p, 'voltar'); await clicar(p, v + '.acn-modal-rodape button', 'Voltar'); confere('Voltar pede os dois motivos', (await lerAlertas(p)).some(a => /por que a requisição está voltando/.test(a))); await por(p, v + 'textarea', 'Motivo de exemplo', 0); await por(p, v + 'textarea', 'Refazer de exemplo', 1); await clicar(p, v + '.acn-modal-rodape button', 'Voltar', 1500); confere('Voltar grava a etapa e o reprocesso', pat()?.corpo.status_compra === 'Aprovado' && pat().corpo.reprocessos === 1, pat());
    await mover(p, 0, 'Descartar'); await foto(p, 'descartar'); confere('Descartar é vermelho', !!(await p.$(J('Descartar requisição de compra') + '.acn-modal-rodape .acn-b-perigo'))); await por(p, J('Descartar requisição de compra') + 'textarea', 'Não precisa mais'); await clicar(p, J('Descartar requisição de compra') + '.acn-modal-rodape button', 'Descartar', 1500); confere('Descartar grava o motivo', pat()?.corpo.status_compra === 'Descartada' && pat().corpo.motivo_descarte === 'Não precisa mais', pat());
    await mover(p, 10, 'Reativar'); const r = "[role=dialog][aria-label^='Reativar'] "; confere('Reativar mostra o motivo do descarte', /Já havia no estoque/.test(await texto(p, r))); await por(p, r + 'textarea', 'Voltou a precisar'); await clicar(p, r + '.acn-modal-rodape button', 'Reativar', 1300); confere('Reativar grava', pat()?.corpo.status_compra === 'Pendente' && pat().corpo.motivo_descarte === null, pat());
    await mover(p, 2, 'Devolver ao solicitante'); await foto(p, 'devolver'); await por(p, J('Devolver ao solicitante') + 'textarea', 'Falta a medida'); await clicar(p, J('Devolver ao solicitante') + '.acn-modal-rodape button', 'Devolver', 1300); confere('Devolver chama a função', gravou(t, 'POST', /rpc\/compras_devolver/).length === 1, t.gravacoes.map(g => g.url.slice(-40)));
    await mover(p, 8, 'Retomar sem correção'); confere('Retomar mostra o motivo da devolução', /Falta dizer a medida/.test(await texto(p, J('Retomar sem correção')))); await por(p, J('Retomar sem correção') + 'textarea', 'Confirmado por telefone'); await clicar(p, J('Retomar sem correção') + '.acn-modal-rodape button', 'Retomar', 1300); confere('Retomar chama a função', gravou(t, 'POST', /rpc\/compras_corrigir_devolucao/).length === 1);
    await mover(p, 2, 'Cancelar um item'); await foto(p, 'cancelar-item'); await clicar(p, J('Cancelar um item') + '.acn-flx-item'); await por(p, J('Cancelar um item') + 'textarea', 'Achado no estoque'); await clicar(p, J('Cancelar um item') + '.acn-modal-rodape button', 'Cancelar o item', 1300); confere('Cancelar um item chama a função', gravou(t, 'POST', /rpc\/compras_cancelar_item/).length === 1); semErro(t);
  } finally { await t.browser.close(); }
}
async function confirmar() {
  const t = await abrirEm(), { p } = t, C = J('Confirmar compra');
  try {
    await clicar(p, CARTAO(4) + 'button', 'Confirmar', 1000); await foto(p, 'confirmar'); const x = await texto(p, C); confere('Confirmar: uma data e um pagamento por fornecedor', (await p.$$(C + '[data-entrega-fornecedor]')).length === 2 && (await p.$$(C + '[data-pagamento-fornecedor]')).length === 2 && /Empresa que compra/i.test(x) && /Como a mercadoria chega/i.test(x) && await nova(p), x);
    await clicar(p, C + '.acn-modal-rodape button', 'Confirmar', 700); const a = await lerAlertas(p); confere('sem data nem empresa não confirma', a.length > 0 && !gravou(t, 'PATCH', /pcp_pedidos_compra\?/).length, a); await clicar(p, C + '[data-forma] button', 'Coleta'); confere('coleta troca o rótulo da data', /Dia da coleta de cada fornecedor/i.test(await texto(p, C))); await p.evaluate(s => { document.querySelector(s).scrollTop = 9999; }, C + '.acn-modal-corpo'); await foto(p, 'confirmar-fim'); semErro(t);
  } finally { await t.browser.close(); }
}
async function gravando() {
  const t = await abrirEm({ escritaSimulada: (u, m, c, h) => new Promise(ok => setTimeout(() => ok(ESCRITA(u, m, c, h)), 1800)) }), { p } = t, D = J('Descartar requisição de compra');
  try {
    await mover(p, 0, 'Descartar'); await por(p, D + 'textarea', 'Motivo de exemplo'); await clicar(p, D + '.acn-modal-rodape button', 'Descartar', 300); await clicar(p, D + '.acn-fechar', '', 300); confere('gravando, o X não fecha', !!(await p.$(D.trim())) && /Salvando/.test(await texto(p, D))); await p.waitForFunction(s => !document.querySelector(s), { timeout: 15000 }, D.trim()); confere('gravou e fechou sozinha', gravou(t, 'PATCH', /pcp_pedidos_compra\?/).some(g => g.corpo.status_compra === 'Descartada'));
    await clicar(p, CARTAO(2) + 'button', 'Cotações', 1300); await clicar(p, MESA + 'button', 'Cadastrar fornecedor', 500); const F = J('Cadastrar fornecedor'); await p.focus(F + 'input[type=tel]'); await p.keyboard.type('4899'); await p.keyboard.press('Tab'); await espera(500);
    const cor = await p.evaluate(s => { const e = [...document.querySelectorAll(s + '*')].find(x => !x.children.length && /incompleto/i.test(x.textContent)); return e ? getComputedStyle(e).color : 'sem aviso'; }, F); confere('o aviso de telefone incompleto é vermelho', /^rgb\(1[3-9]\d, \d{1,2}, \d{1,2}\)/.test(cor), cor); semErro(t);
  } finally { await t.browser.close(); }
}
async function editar() {
  const t = await abrirEm(), { p } = t, E = `[role=dialog][aria-label^="Editar solicitação"] `;
  try {
    await mover(p, 1, 'Editar solicitação'); await foto(p, 'editar'); const x = await texto(p, E); confere('Editar: todos os campos', [/Descrição do material/i, /Itens a comprar/i, /Quantidade/i, /Centro de custo/i, /Vincular a um processo/i, /Observações/i, /Anexos/i].every(r => r.test(x)) && await nova(p), x); await por(p, E + 'textarea', 'Descrição nova de exemplo'); await clicar(p, E + '.acn-modal-rodape button', 'Salvar', 1500); confere('Editar grava só o que mudou no histórico', gravou(t, 'PATCH', /pcp_pedidos_compra\?/).some(g => /Descrição nova de exemplo/.test(g.corpo.descricao_material || '')), gravou(t, 'PATCH', /pcp_pedidos/));
    await mover(p, 1, 'Editar solicitação'); await por(p, E + 'textarea', 'Outra'); await espera(300); await p.mouse.click(8, 8); await espera(700); confere('clicar fora pergunta uma vez só', (await p.$$eval('button', l => l.filter(b => /^Fechar sem salvar/.test(b.innerText.trim())).length)) === 1); confere('clicar fora com algo digitado pergunta', /salvar/i.test(await texto(p, 'body')) && !!(await p.$(E.trim())) && /Fechar sem salvar/.test(await texto(p, 'body'))); await clicar(p, 'button', 'Fechar sem salvar', 700); confere('fechar sem salvar fecha, sem perguntar de novo', !(await p.$(E.trim())) && !/Fechar sem salvar/.test(await texto(p, 'body')));
    await mover(p, 1, 'Editar solicitação'); await por(p, E + 'textarea', 'Mais uma'); await espera(200); await clicar(p, E + '.acn-fechar', '', 600); confere('o X também pergunta antes de jogar fora', !!(await p.$(E.trim())) && /Fechar sem salvar/.test(await texto(p, 'body'))); await clicar(p, 'button', 'Continuar na janela', 500); confere('e continuar mantém o digitado', await p.$eval(E + 'textarea', e => e.value) === 'Mais uma'); semErro(t);
  } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm({ simular: (u, r) => /pcp_aprovacoes|pcp_pedidos_compra_historico|pcp_cotacoes_fornecedores\?select=\*/.test(u) && r.method() === 'GET' ? { status: 500, body: { message: 'ZZ fora' } } : simular(u, r) }), { p } = t;
  try {
    await clicar(p, CARTAO(2) + 'button', 'Cotações', 1500); await foto(p, 'falha'); const x = await texto(p, MESA); confere('Mesa: leitura recusada avisa e trava', /Não foi possível ler as cotações/.test(x) && !/Nenhuma cotação registrada/.test(x), x); await clicar(p, MESA + '.acn-fechar', '', 600); await clicar(p, CARTAO(5) + '.acn-vn-kc-codigo', '', 1500); confere('Resumo: diz o que não leu', /Não foi possível ler .*as cotações \(ZZ fora\)/.test(await texto(p, RES)) && /Isso não quer dizer que não haja/.test(await texto(p, RES)), await texto(p, RES)); semErro(t);
  } finally { await t.browser.close(); }
}
async function operador() {
  const t = await abrirEm({ usuario: { id: '00000000-0000-4000-8000-0000000000aa', nome: 'Operador Exemplo', email: 'operador@exemplo.invalid', perfil: 'Almoxarifado', ativo: true, abas_permitidas: ['compras'], ver_valores: false } }), { p } = t;
  try { await clicar(p, CARTAO(5) + '.acn-vn-kc-codigo', '', 1500); const x = await texto(p, RES); confere('sem ver valores, o Resumo não tem valor nem Alterar a data', !/R\$/.test(x) && !/Valor da compra/i.test(x) && !/Alterar a data/.test(x), x); await foto(p, 'operador'); semErro(t); } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm(o), { p } = t;
  const mede = async (parte, raiz) => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz.trim()), s = await p.$eval(raiz + '.acn-modal-corpo', e => e.scrollWidth - e.clientWidth); if (s > 1) r.push('o corpo rola para o lado: ' + s); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  const etapa = async s => { if (o.largura < 640) await clicar(p, '.acn-set-bt', s, 500); };
  try {
    await etapa('Em Andamento'); await clicar(p, CARTAO(2) + 'button', 'Cotações', 1300); await mede('mesa', MESA); await clicar(p, MESA + 'button', 'Comparar', 600); await mede('comparativo', J('Comparativo de preços')); await clicar(p, J('Comparativo de preços') + '.acn-fechar'); await clicar(p, MESA + 'button', 'Cadastrar fornecedor', 500); await mede('fornecedor', J('Cadastrar fornecedor')); await clicar(p, J('Cadastrar fornecedor') + '.acn-fechar'); await clicar(p, MESA + 'button', 'Aprovar esta', 800); await mede('senha', J('Confirmar aprovação')); await clicar(p, J('Confirmar aprovação') + '.acn-fechar'); await clicar(p, MESA + '.acn-fechar', '', 700);
    await mover(p, 2, 'Cancelar um item'); await mede('cancelar-item', J('Cancelar um item')); await clicar(p, J('Cancelar um item') + '.acn-fechar'); await mover(p, 2, 'Editar solicitação'); await mede('editar', '[role=dialog][aria-label^="Editar solicitação"] '); await clicar(p, '[role=dialog][aria-label^="Editar solicitação"] .acn-fechar');
    await etapa('Aprovado'); await clicar(p, CARTAO(4) + 'button', 'Confirmar', 900); await mede('confirmar', J('Confirmar compra')); await clicar(p, J('Confirmar compra') + '.acn-fechar'); await etapa('Comprado'); await clicar(p, CARTAO(5) + '.acn-vn-kc-codigo', '', 1300); await mede('resumo', RES); await clicar(p, RES + 'button', 'Alterar a data', 500); await mede('prazo', J('Prazo de entrega')); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { mesa, aprovar, resumo, fluxo, confirmar, gravando, editar, falha, operador, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 400)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
