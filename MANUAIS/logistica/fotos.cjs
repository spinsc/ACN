// Fotos das telas da Logística para o manual (27/12/2026). Dados INVENTADOS (os mesmos dos testes do visual novo, com nomes de exemplo), toda gravação bloqueada e toda leitura
// não inventada volta vazia: nada é lido nem gravado no banco, para nenhum dado real entrar numa foto.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/logistica/fotos.cjs [parte]
//   partes: recebimento, janelas, outras, historico, fretes, retiradas (sem argumento, todas).
// Saída: public/manuais/logistica/img (o manual cita "img/NN-nome.jpg").
process.env.SEM_BANCO = '1';
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const REC = require('../../ferramentas/visual_novo/recebimento_dados_inventados.cjs');
const FRE = require('../../ferramentas/visual_novo/logistica_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'logistica', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = p => PARTE === 'tudo' || PARTE === p;

// "Inventado/a" dos testes vira "Exemplo" na foto
const NOMES = [['Pessoa da Logística Inventada', 'Ana Souza'], ['Compradora Inventada', 'Compradora Exemplo'], ['CENTRO INVENTADO', 'Centro de exemplo'],
  ['Inventadas', 'Exemplo'], ['Inventados', 'Exemplo'], ['Inventada', 'Exemplo'], ['Inventado', 'Exemplo'], ['inventadas', 'de exemplo'], ['inventada', 'de exemplo'], ['inventado', 'de exemplo'], ['pessoa.zz@teste.invalid', 'compras@exemplo.invalid']];
const trocar = x => { if (!x || !x.body) return x; let s = JSON.stringify(x.body); for (const [de, para] of NOMES) s = s.split(de).join(para); return { ...x, body: JSON.parse(s) }; };
const USUARIO = { ...USUARIO_ADMIN, nome: 'Ana Souza', email: 'ana.souza@exemplo.invalid' };

// a reposição de estoque diz o item (os dados de teste deixam em branco)
const comItem = b => { b.P.atrasado.vinculo_descricao = 'Parafusos e arruelas'; };
// mais um pedido do mesmo fornecedor do atrasado, para a foto de "mesma nota"
const comMesmaNota = b => { comItem(b); const p = b.P.atrasado; b.T.pedidos.splice(1, 0, { ...p, id: p.id.replace(/e01$/, 'e06'), numero_pedido: 'PC-00906', numero_oc: 'OC-2026-0906', descricao_material: 'Porcas e parafusos', itens: [{ nome: 'Porca sextavada M8', quantidade: 200, quantidade_comprada: 200, descricao: '' }], quantidade: 200, quantidade_comprada: 200 }); };

async function abrirEm(rota, { banco = REC, antes, largura = 1440, altura = 900, espere = '.acn-log .acn-vn-item, .acn-log table', ...o } = {}) {
  const b = banco.criar(); if (antes) antes(b);
  const t = await abrir({ largura, altura, visaoDaLogistica: 'lista', visaoDasRetiradas: 'lista', simular: (u, r) => trocar(b.ler(u, r)), escritaSimulada: b.gravar, usuario: USUARIO, ...o }), p = t.page;
  await p.goto(BASE + '#/logistica/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(espere, { timeout: 90000 }); await espera(2500);
  return { ...t, p, b };
}

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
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
  for (let i = 0; i < 5; i++) {
    const aberto = await p.evaluate(() => !!document.querySelector('.modal-overlay, .acn-dialogo'));
    if (!aberto) return;
    await p.evaluate(() => {
      const d = document.querySelector('.acn-dialogo');
      if (d) { ([...d.querySelectorAll('.acn-dialogo-btn')].find(x => /fechar sem salvar|^cancelar$/i.test(x.innerText.trim())) || d.querySelector('.acn-dialogo-btn'))?.click(); return; }
      const ov = [...document.querySelectorAll('.modal-overlay')].pop();
      const b = [...ov.querySelectorAll('button')].find(x => /^(cancelar|fechar)$/i.test(x.innerText.trim())) || ov.querySelector('[aria-label="Fechar"]');
      b?.click();
    });
    await espera(500);
  }
};

const ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-do-recebimento] ', VISAO = '.acn-log .acn-vn-visao button', JANELA = '.modal-box';
const abrirItem = async (p, t) => { const ok = await p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (e) e.click(); return !!e; }, ITEM, t); if (!ok) console.log('NÃO ACHEI item', t); await espera(800); };

const PARTES = {
  async recebimento() {
    const t = await abrirEm('recebimento', { antes: comMesmaNota }), p = t.p;
    try {
      await abrirItem(p, 'PC-00901'); await foto(p, '01-fila');
      await abrirItem(p, 'PC-00905'); await foto(p, '03-lote-parcial');
      await abrirItem(p, 'PC-00901'); await p.evaluate(() => { const c = [...document.querySelectorAll('.acn-rec-caixa input')].slice(0, 2); c.forEach(x => x.click()); }); await espera(800); await foto(p, '05-mesma-nota');
      await p.evaluate(() => [...document.querySelectorAll('.acn-rec-caixa input:checked')].forEach(x => x.click())); await espera(400);
      await clicar(p, VISAO, 'Tabela', 900); await foto(p, '02-tabela');
    } finally { await t.browser.close(); }
  },
  async janelas() {
    const t = await abrirEm('recebimento', { altura: 1200, antes: comItem }), p = t.p;
    try {
      await abrirItem(p, 'PC-00901'); await clicar(p, DET + 'button', 'Receber', 1800); await foto(p, '04-receber', { el: JANELA }); await fechar(p);
      await clicar(p, DET + 'button', 'Ver pedido', 1200); await foto(p, '06-ver-pedido', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async outras() {
    const t = await abrirEm('recebimento'), p = t.p;
    try {
      await clicar(p, VISAO, 'Recebidos hoje', 1200); await foto(p, '07-recebidos-hoje');
      await clicar(p, VISAO, 'Volta do pátio', 1200); await foto(p, '08-volta-do-patio');
    } finally { await t.browser.close(); }
  },
  async historico() {
    // sem a foto do teste (o arquivo não existe e sairia quebrada)
    const t = await abrirEm('historico', { antes: b => b.T.manifestos.forEach(m => { m.fotos = []; }) }), p = t.p;
    try {
      await abrirItem(p, 'Tintas'); await foto(p, '09-historico');
      await clicar(p, '.acn-log button', 'Novo Registro', 900); await foto(p, '10-novo-registro', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
    const u = await abrirEm('relatorio', { espere: '.acn-log button' }), q = u.p;
    try { await clicar(q, '.acn-log button', 'Filtrar', 1500); await foto(q, '11-relatorio'); } finally { await u.browser.close(); }
  },
  async fretes() {
    const t = await abrirEm('fretes', { banco: FRE, altura: 1000, espere: '.acn-fre .acn-vn-kc' }), p = t.p;
    try {
      await foto(p, '12-quadro-de-fretes');
      await clicar(p, `.acn-fre-card[data-frete="${t.b.F.entrada.id}"] .acn-vn-kc-codigo`, '', 1500); await foto(p, '13-janela-do-frete', { el: JANELA }); await fechar(p);
      await clicar(p, `.acn-fre-card[data-frete="${t.b.F.parado.id}"]`, '', 1500); await foto(p, '14-em-transito', { el: JANELA }); await fechar(p);
      await clicar(p, '.acn-fre-barra button', 'Novo frete', 1000); await foto(p, '15-novo-frete', { el: JANELA }); await fechar(p);
      await clicar(p, '.acn-fre-barra .acn-vn-visao button', 'Lista', 1200); await abrirItem(p, 'Carretinha'); await foto(p, '16-lista-de-fretes');
    } finally { await t.browser.close(); }
  },
  async retiradas() {
    const t = await abrirEm('fretes?visao=retiradas', { banco: FRE, altura: 900, espere: '.acn-fre .acn-vn-item, .acn-fre table' }), p = t.p;
    try {
      await abrirItem(p, 'A9007'); await foto(p, '17-retiradas');
      await clicar(p, '.acn-fre button', 'Carga retirada', 1200); await foto(p, '18-registrar-retirada', { el: '.acn-ret-jan' }); await fechar(p);
    } finally { await t.browser.close(); }
  },
};

(async () => {
  for (const [nome, fn] of Object.entries(PARTES)) {
    if (!quer(nome)) continue;
    console.log('== parte', nome);
    try { await fn(); } catch (e) { console.log('ERRO na parte', nome, e.message.slice(0, 300)); }
  }
})();
