// Fotos das telas do Compras para o manual (27/12/2026). Dados INVENTADOS (os mesmos dos testes do visual novo, com nomes de exemplo), toda gravação bloqueada e toda leitura
// não inventada volta vazia: nada é lido nem gravado no banco, para nenhum dado real entrar numa foto.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/compras/fotos.cjs [parte]
//   partes: quadro, mesa, confirmar, fluxo, abas, pedir (sem argumento, todas).
// Saída: public/manuais/compras/img (o manual cita "img/NN-nome.jpg").
process.env.SEM_BANCO = '1';
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const dados = require('../../ferramentas/visual_novo/compras_dados_inventados.cjs');
const SOL = require('../../ferramentas/visual_novo/solicitacoes_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'compras', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = p => PARTE === 'tudo' || PARTE === p;

// nomes de exemplo mais curtos e sem "inventado" nas fotos
const NOMES = [['Fita dupla face de exemplo com uma descrição bem comprida, que passa das duas linhas do cartão e por isso ganha o botão de ver mais', 'Fita dupla face 19 mm'],
  ['ZZTESTE', 'Ana Souza'], ['INVENTADO', 'DE EXEMPLO'], ['inventados', 'de exemplo'], ['inventadas', 'de exemplo'], ['inventada', 'de exemplo'], ['inventado', 'de exemplo'], ['Inventado', 'de exemplo'], ['Inventada', 'de Exemplo'], ['Setor de teste', 'Almoxarifado']];
const trocar = x => { if (!x || !x.body) return x; let s = JSON.stringify(x.body); for (const [de, para] of NOMES) s = s.split(de).join(para); return { ...x, body: JSON.parse(s) }; };
const USUARIO = { ...USUARIO_ADMIN, nome: 'Ana Souza', pode_aprovar_compra: true };

// pedidos com o que as janelas precisam: dois itens, duas cotações, a compra de dois fornecedores aprovada e a comprada com histórico (como em teste_compras_janelas)
const ITENS_PEDIDO = [{ nome: 'PARAFUSO DE EXEMPLO', quantidade: 10, valor: 2, descricao: 'aço' }, { nome: 'PORCA DE EXEMPLO', quantidade: 20 }];
const PEDIDOS = dados.PEDIDOS.map((p, i) => [2, 3].includes(i) ? { ...p, itens: ITENS_PEDIDO } : i === 4 ? { ...p, itens: ITENS_PEDIDO, vencedora_id: 'v1', vencedoras: [{ cotacao_id: 'v1', fornecedor: 'Ferragens Exemplo', itens: [0], valor: 200 }, { cotacao_id: 'v2', fornecedor: 'Racks Exemplo', itens: [1], valor: 120.5 }] } : p);
const F = dados.FORNECEDORES;
const cot = (id, ped, f, a, b) => ({ id, pedido_id: PEDIDOS[ped].id, fornecedor_nome: f.nome, fornecedor_id: f.id, valor: a * 10 + b * 20, valor_unitario: null, quantidade: null, criado_em: '2026-12-20T10:00:00Z', servicos: null, frete_tipo: 'gratis', condicao_pagamento: '30 dias', prazo_entrega: '5 dias', observacoes: 'Proposta de exemplo', area_livre: '',
  itens: [{ indice: 0, nome: ITENS_PEDIDO[0].nome, quantidade: 10, valor_unitario: a }, { indice: 1, nome: ITENS_PEDIDO[1].nome, quantidade: 20, valor_unitario: b }] });
const COT = [2, 3].flatMap(i => [cot('00000000-0000-4000-c00' + i + '-000000000001', i, F[0], 3, 1), cot('00000000-0000-4000-c00' + i + '-000000000002', i, F[1], 2.5, 1.2)]);
// a compra já feita (PC-90006) com a cotação dela, para o Resumo não dizer que não houve cotação
COT.push({ ...cot('00000000-0000-4000-c005-000000000001', 5, F[1], 0, 0), valor: 1500, itens: [{ indice: 0, nome: 'ITEM DE EXEMPLO', quantidade: 1, valor_unitario: 1500 }] });
const HIST = [{ id: 'h1', pedido_id: PEDIDOS[5].id, tipo: 'avanco', status_de: 'Aprovado', status_para: 'Comprado', motivo: 'Compra de exemplo', usuario_nome: 'Comprador Exemplo', criado_em: '2026-12-20T10:00:00Z', dados: {} }];
const APROV = [{ id: 'a1', pedido_id: PEDIDOS[5].id, nivel: 1, nivel_nome: 'Diretoria', status: 'aprovado', respondido_por_nome: 'Aprovador Exemplo', tipo: 'valor' }];

// fornecedores completos, estoque comparado e demandas (como em teste_compras_abas)
const FORN = [
  { ...F[0], razao_social: 'Ferragens Exemplo Comércio Ltda', cnpj_cpf: '11222333000181', contato_nome: 'Contato Exemplo', telefone: '(48) 99999-0000', email: 'vendas@exemplo.invalid', cep: '88130-000', logradouro: 'Rua de Exemplo', numero: '10', bairro: 'Centro', cidade: 'Palhoça', uf: 'SC', condicao_pagamento: '28 dias', categorias: ['Ferragens e fixação', 'Outros'], observacoes: 'Entrega às terças', criado_em: '2026-11-01T10:00:00Z' },
  { ...F[1], categorias: [], cidade: 'São José', uf: 'SC' }, { ...F[2], categorias: [], cidade: 'Lages', uf: 'SC' }];
const idEst = n => `00000000-0000-4000-8000-0000000000${n}`;
const item = (n, o) => ({ id: idEst(n), ativo: true, controla_estoque: true, origem_producao: null, setor_fabricante: null, tem_inacabado: false, estoque_inacabado: null, unidade: 'un', estoque_minimo: null, estoque_ideal: null, ...o });
const ITENS = [item('a1', { codigo: '100', nome: 'CABO DE EXEMPLO', unidade: 'm', estoque_atual: 10, estoque_minimo: 20, estoque_ideal: 50 }), item('b1', { codigo: '200', nome: 'CONECTOR DE EXEMPLO', estoque_atual: 5, estoque_minimo: 10, estoque_ideal: 20 }), item('c1', { codigo: '300', nome: 'FUSIVEL DE EXEMPLO', estoque_atual: 100, estoque_minimo: 10, estoque_ideal: 20 })];
const DEMANDAS = [
  { ...dados.DEMANDAS[0], numero_opl: 'A901.2612' }, { ...dados.DEMANDAS[0], id: idEst('d2'), status: 'Em Andamento', descricao: 'Cotar chapa de exemplo', responsavel_nome: 'Comprador Exemplo', data_inicio: new Date(Date.now() - 36e5).toISOString() },
  { ...dados.DEMANDAS[0], id: idEst('d3'), status: 'Concluido', descricao: 'Compra antiga de exemplo', responsavel_nome: 'Comprador Exemplo', tempo_execucao_horas: 2 }];

const simular = (url, r) => {
  let u = url; try { u = decodeURIComponent(url).replace(/\+/g, ' '); } catch { /* um % solto */ }
  const eq = c => (u.match(new RegExp('[?&]' + c + '=eq\\.([^&]*)')) || [])[1], objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  if (r && r.method && r.method() === 'HEAD') return /pcp_cotacoes_fornecedores/.test(u) ? { body: '', headers: { 'content-range': '*/' + COT.filter(c => c.pedido_id === eq('pedido_id')).length } } : dados.simular(url, r);
  if (/\/rpc\/compras_conferencia(\?|$)/.test(u)) return { body: { tolerancia_pct: 2, ver_valores: true, linhas: [] } };
  if (/\/compras_fornecedores\?/.test(u)) return trocar({ body: FORN });
  if (/\/pcp_pedidos_compra\?/.test(u)) { let l = PEDIDOS; for (const c of ['id', 'status_compra', 'forma_recebimento']) if (eq(c)) l = l.filter(p => String(p[c]) === eq(c)); return trocar({ body: objeto ? l[0] || null : l }); }
  if (/\/pcp_pedidos_compra_valores\?/.test(u)) return { body: PEDIDOS.map(p => ({ pedido_id: p.id, valor_compra: p.valor_compra, vencedoras_valores: null, itens_valores: null })) };
  if (/\/pcp_cotacoes_fornecedores\?/.test(u)) return trocar({ body: COT.filter(c => !eq('pedido_id') || c.pedido_id === eq('pedido_id')) });
  if (/\/pcp_pedidos_compra_historico\?/.test(u)) return { body: HIST.filter(h => h.pedido_id === eq('pedido_id')) };
  if (/\/pcp_aprovacoes\?/.test(u)) return { body: APROV.filter(h => h.pedido_id === eq('pedido_id')) };
  if (/\/op_acompanhamentos\?/.test(u)) return { body: eq('referencia_id') === PEDIDOS[5].id ? [{ id: 'ac1', criado_em: '2026-12-21T10:00:00Z', usuario_nome: 'Pessoa Exemplo', texto: 'Fornecedor confirmou o envio' }] : [] };
  if (/\/auth_usuarios/.test(u) && /perfil/.test(u) && /Compras/.test(u)) return { body: [{ email: 'comprador@exemplo.invalid', nome: 'Comprador Exemplo', perfil: 'Compras' }] };
  if (/\/demandas_setoriais\?/.test(u) && /Compras/.test(u)) { const s = (u.match(/[?&]status=eq\.([^&]*)/) || [])[1]; return trocar({ body: DEMANDAS.filter(d => !s || d.status === s) }); }
  if (/\/cadastro_itens\?/.test(u) && /controla_estoque=eq\.true/.test(u)) return { body: ITENS };
  if (/\/estoque_reservas/.test(u)) return { body: [{ item_id: idEst('a1'), quantidade: 4, numero_opl: 'A999.2612' }] };
  return trocar(dados.simular(url, r));
};

const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /rpc\//.test(u) ? { ok: true } : /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, { largura = 1440, altura = 900, espere = '.acn-cpr .acn-cmp-card', sim = simular, gravar = ESCRITA, ...o } = {}) {
  const t = await abrir({ largura, altura, visaoDoCompras: 'quadro', visaoDasAbasDoCompras: 'lista', visaoDoSetor: 'lista', visaoDosCadastros: 'lista', simular: sim, escritaSimulada: gravar, usuario: USUARIO, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(espere, { timeout: 90000 }); await espera(2500);
  return { ...t, p };
}

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) console.log('NÃO ACHEI', s, t || ''); await espera(ms); return ok;
};
const limpar = p => p.evaluate(() => {
  document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetWidth > 0 && e.offsetWidth < 90 && e.offsetHeight < 90 && !e.closest('.modal-overlay')) e.style.display = 'none'; });
  document.querySelectorAll('.acn-toast, .acn-aviso-flutuante').forEach(e => { e.style.display = 'none'; });
});
const foto = async (p, nome, { el } = {}) => {
  await limpar(p);
  const arq = { path: path.join(SAIDA, nome + '.jpg'), type: 'jpeg', quality: 84 };
  if (el) {
    const todos = await p.$$(el), h = todos[todos.length - 1];
    if (!h) { console.log('SEM ELEMENTO para', nome, el); return; }
    await h.screenshot(arq);
  } else await p.screenshot(arq);
  console.log('foto', nome);
};
const fechar = async p => {
  for (let i = 0; i < 6; i++) {
    const aberto = await p.evaluate(() => !!document.querySelector('.modal-overlay, .acn-dialogo'));
    if (!aberto) return;
    await p.evaluate(() => {
      const d = document.querySelector('.acn-dialogo');
      if (d) { ([...d.querySelectorAll('.acn-dialogo-btn')].find(x => /fechar sem salvar|^cancelar$/i.test(x.innerText.trim())) || d.querySelector('.acn-dialogo-btn'))?.click(); return; }
      const ov = [...document.querySelectorAll('.modal-overlay')].pop();
      const b = [...ov.querySelectorAll('button')].find(x => /^(cancelar|fechar)$/i.test(x.innerText.trim())) || ov.querySelector('.acn-fechar, [aria-label="Fechar"]');
      b?.click();
    });
    await espera(500);
  }
};

const N = i => PEDIDOS[i].numero_pedido, CARTAO = i => `.acn-cmp-card[data-pedido="${N(i)}"] `, JANELA = '.modal-box';
const J = n => `[role=dialog][aria-label="${n}"] `;
const VISAO = '.acn-cpr .acn-vn-visao button', ITEM = '.acn-cpr .acn-vn-item-abrir';
const pelo = async (p, i, rotulo) => { await clicar(p, CARTAO(i) + '[aria-label="Etapa, edição e descarte"]', '', 400); await clicar(p, '[role=menuitem]', rotulo, 1200); };

const PARTES = {
  async quadro() {
    const t = await abrirEm('/compras'), p = t.p;
    try {
      await foto(p, '01-quadro');
      await clicar(p, VISAO, 'Lista', 1200); await p.evaluate(x => document.querySelector(`.acn-vn-item-abrir[data-id="${x}"]`)?.click(), PEDIDOS[5].id); await espera(800); await foto(p, '02-lista');
      await clicar(p, VISAO, 'Tabela', 1200); await foto(p, '03-tabela');
    } finally { await t.browser.close(); }
  },
  async mesa() {
    const t = await abrirEm('/compras', { altura: 1100 }), p = t.p;
    try {
      await clicar(p, CARTAO(2) + 'button', 'Cotações', 1800); await foto(p, '04-mesa-de-cotacoes', { el: JANELA });
      await clicar(p, J('Mesa de cotações') + 'button', 'Comparar preços item a item', 900); await foto(p, '05-comparativo', { el: JANELA }); await clicar(p, J('Comparativo de preços') + '.acn-fechar', '', 600);
      await clicar(p, J('Mesa de cotações') + 'button', 'Cadastrar fornecedor', 900); await foto(p, '06-cadastrar-fornecedor', { el: JANELA }); await fechar(p);
      await clicar(p, CARTAO(3) + 'button', 'Aprovação', 1800); await clicar(p, J('Mesa de cotações') + 'button', 'Aprovar esta cotação para os itens dela', 1200); await foto(p, '07-aprovar', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async confirmar() {
    const t = await abrirEm('/compras', { altura: 1200 }), p = t.p;
    try {
      await clicar(p, CARTAO(4) + 'button', 'Confirmar', 1500); await foto(p, '08-confirmar-compra', { el: JANELA }); await fechar(p);
      await clicar(p, CARTAO(5) + '.acn-vn-kc-codigo', '', 1800); await foto(p, '09-resumo', { el: JANELA });
      await clicar(p, J('Resumo da solicitação') + 'button', 'Alterar a data', 900); await foto(p, '10-prazo-de-entrega', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async fluxo() {
    const t = await abrirEm('/compras', { altura: 1100 }), p = t.p;
    try {
      await pelo(p, 2, 'Devolver ao solicitante'); await foto(p, '11-devolver', { el: JANELA }); await fechar(p);
      await pelo(p, 2, 'Cancelar um item'); await foto(p, '12-cancelar-item', { el: JANELA }); await fechar(p);
      await pelo(p, 0, 'Descartar'); await foto(p, '13-descartar', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async abas() {
    const t = await abrirEm('/compras/fornecedores', { espere: '.acn-cpr .acn-vn-item' }), p = t.p;
    try { await clicar(p, ITEM, 'Ferragens', 900); await foto(p, '14-fornecedores'); } finally { await t.browser.close(); }
    const u = await abrirEm('/compras/estoque', { espere: '.acn-cpr .acn-vn-item' }), q = u.p;
    try { await clicar(q, ITEM, '100', 900); await foto(q, '15-estoque-comparado'); } finally { await u.browser.close(); }
    const w = await abrirEm('/compras?ver=demandas', { espere: '.acn-setor .acn-vn-item' }), s = w.p;
    try { await clicar(s, '.acn-setor .acn-vn-item-abrir', '', 900); await foto(s, '16-demandas'); } finally { await w.browser.close(); }
  },
  async pedir() {
    const b = SOL.criar(), ler = (u, r) => trocar(b.ler(u, r));
    const t = await abrirEm('/minhas-solicitacoes', { sim: ler, gravar: b.gravar, espere: '.acn-sol' }), p = t.p;
    try { await clicar(p, '.acn-sol .acn-vn-item-abrir', 'PC-90022', 900); await foto(p, '17-minhas-solicitacoes'); } finally { await t.browser.close(); }
    const c = SOL.criar(), u = await abrirEm('/minhas-solicitacoes/devolvidas', { sim: (x, r) => trocar(c.ler(x, r)), gravar: c.gravar, espere: '.acn-sol' }), q = u.p;
    try { await clicar(q, '.acn-sol .acn-vn-item-abrir', '', 900); await foto(q, '18-devolvida'); } finally { await u.browser.close(); }
  },
};

(async () => {
  for (const [nome, fn] of Object.entries(PARTES)) {
    if (!quer(nome)) continue;
    console.log('== parte', nome);
    try { await fn(); } catch (e) { console.log('ERRO na parte', nome, e.message.slice(0, 300)); }
  }
})();
