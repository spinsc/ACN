// Fotos das telas do Almoxarifado para o manual (27/12/2026). Dados INVENTADOS (os mesmos dos testes do visual novo), toda gravação bloqueada e toda leitura não inventada volta vazia:
// nada é lido nem gravado no banco, para nenhum dado real entrar numa foto.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/almoxarifado/fotos.cjs [parte]
//   partes: fila, kit, janelas, lote, embalar, fechei, conferir, estoque, contagem, carga, retirada, comparado (sem argumento, todas).
// Saída: public/manuais/almoxarifado/img (o manual cita "img/NN-nome.jpg").
process.env.SEM_BANCO = '1';
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const almox = require('../../ferramentas/visual_novo/almoxarifado_dados_inventados.cjs');
const estoque = require('../../ferramentas/visual_novo/estoque_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'almoxarifado', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = p => PARTE === 'tudo' || PARTE === p;

// nomes de exemplo mais legíveis que os dos testes (o mesmo objeto é usado pelas leituras simuladas)
const NOMES = { 'Sirene de exemplo 100 W': 'Sirene eletrônica 100 W', 'Barra sinalizadora de exemplo': 'Barra sinalizadora de teto', 'Cabo de exemplo 2,5 mm': 'Cabo flexível 2,5 mm',
  'Suporte de exemplo com um nome bem comprido para ocupar mais de uma linha da tabela': 'Suporte de fixação da barra', 'Suporte de exemplo fabricado aqui': 'Suporte de fixação da barra' };
const daquiA = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const PESSOAS = [{ id: '00000000-0000-4000-9e00-000000000001', nome: 'Carlos Lima', cargo: 'Instalador', ativo: true }, { id: '00000000-0000-4000-9e00-000000000002', nome: 'João Matos', cargo: 'Auxiliar', ativo: true }];
const CENTROS = [{ id: '00000000-0000-4000-9f00-000000000005', codigo: 'PROD-008.05', nome: 'Uso geral', ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null }, { id: '00000000-0000-4000-9f00-000000000002', codigo: 'PROD-008.02', nome: 'Produção', ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null }];
for (const o of [...almox.OPS, ...almox.RADIO]) {
  for (const l of [...(o.bom_itens || []), ...(o.itens_vendidos || []), ...(o.kit_conferencia?.linhas || [])]) if (NOMES[l.nome]) l.nome = NOMES[l.nome];
}
const NOMES_EST = ['Sirene eletrônica 100 W', 'Barra sinalizadora de teto', 'Cabo flexível 2,5 mm', 'Parafuso M6 x 20', 'Suporte de fixação da barra', 'Conector de 2 vias'];
estoque.ITENS.forEach((i, n) => { i.nome = NOMES_EST[n] || i.nome; });
if (estoque.FORA[0]) estoque.FORA[0].nome = 'Relé 12 V';
estoque.MOVIMENTOS.forEach(m => { m.item_nome = NOMES_EST[0]; });

const CARGA_COLADA = 'Código\tQuantidade contada\tLocal\nE201\t12\tA-01\nE202\t3\tA-02\nE203\t118,5\tB-02\nE206\t\t\nE299\t4\tC-01';

const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/[?&]id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
// o mesmo nome trocado também nas respostas que o simulador monta por conta própria (o selo de estoque lê o cadastro)
const renomear = f => (url, r) => { const x = f(url, r); if (!x || !x.body) return x; let s = JSON.stringify(x.body); for (const [de, para] of Object.entries(NOMES)) s = s.split(de).join(para); return { ...x, body: JSON.parse(s) }; };
// a carga por planilha procura os itens pelo código; o resto das leituras do estoque fica com o simulador dos testes
const simularEstoque = (url, r) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* segue */ }
  if (/\/cadastro_itens\?/.test(u) && /[?&]codigo=in\./.test(u)) {
    return { body: [...estoque.ITENS, ...estoque.FORA].filter(i => new RegExp(`[(,"]${i.codigo}[),"]`).test(u)).map(i => ({ ...i, categoria: 'MATERIAL', tem_inacabado: !!i.tem_inacabado, eh_conjunto_instalacao: false })) };
  }
  if (/\/rh_funcionarios/.test(u) && !/departamentos|cargos/.test(u.split('?')[0])) return { body: PESSOAS };
  if (/\/centros_custo\?/.test(u)) return { body: CENTROS };
  if (/\/pcp_pedidos_compra\?/.test(u)) { const x = estoque.simular(url, r); if (x && Array.isArray(x.body)) return { ...x, body: x.body.map(p => (p.data_prevista_recebimento ? { ...p, data_prevista_recebimento: daquiA(6) } : p)) }; return x; }
  return estoque.simular(url, r);
};

async function abrirEm(rota, { simular = renomear(almox.simular), largura = 1440, altura = 900, espere = '.acn-almx .acn-vn-item-abrir', ...o } = {}) {
  const t = await abrir({ largura, altura, visaoDoAlmox: 'lista', visaoDoEstoque: 'lista', simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.evaluateOnNewDocument(() => { try { const u = JSON.parse(localStorage.getItem('user')); u.nome = 'Ana Souza'; u.email = 'ana.souza@exemplo.invalid'; localStorage.setItem('user', JSON.stringify(u)); } catch (e) { /* sem usuário ainda */ } });
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(espere, { timeout: 90000 }); await espera(2200);
  return { ...t, p };
}

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().includes(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) console.log('NÃO ACHEI', s, t || ''); await espera(ms); return ok;
};
const limpar = p => p.evaluate(() => {
  document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetWidth > 0 && e.offsetWidth < 90 && e.offsetHeight < 90 && !e.closest('.modal-overlay')) e.style.display = 'none'; });
  document.querySelectorAll('.acn-toast, .acn-aviso-flutuante').forEach(e => { e.style.display = 'none'; });
});
const foto = async (p, nome, { el, ultimo = true, clip } = {}) => {
  await limpar(p);
  const arq = { path: path.join(SAIDA, nome + '.jpg'), type: 'jpeg', quality: 84 };
  if (el) {
    const todos = await p.$$(el), h = ultimo ? todos[todos.length - 1] : todos[0];
    if (!h) { console.log('SEM ELEMENTO para', nome, el); return; }
    await h.screenshot(arq);
  } else await p.screenshot(clip ? { ...arq, clip } : arq);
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
    await espera(400);
  }
};
const entendi = async p => { await p.evaluate(() => { const j = document.querySelector('[role=alertdialog]'); if (j) [...j.querySelectorAll('button')].pop().click(); }); await espera(500); };
const JANELA = '.modal-box';
const T = '.acn-almx ', ITEM = T + '.acn-vn-item-abrir', DET = T + '.acn-vn-detalhe ', VISAO = T + '.acn-vn-visao button';

// escolhe na lista com busca: abre a caixa dentro de "dentro" e clica a opção que tem o texto
const escolher = async (p, dentro, alvo) => {
  await p.evaluate(d => { const c = document.querySelector(d); (c.querySelector('.acn-selbusca button') || c.querySelector('.acn-selbusca input') || c.querySelector('.acn-selbusca')).click(); }, dentro); await espera(600);
  const achou = await p.evaluate(a => { const o = [...document.querySelectorAll('.acn-selbusca-op')].find(x => x.innerText.includes(a)); if (!o) return false; o.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); return true; }, alvo);
  if (!achou) console.log('NÃO ACHEI na lista', alvo); await espera(600);
};
const PARTES = {
  async fila() {
    const t = await abrirEm('/almoxarifado'), p = t.p;
    try {
      await foto(p, '02-pendencia-sanada', { el: '[role=alertdialog]' }); await entendi(p);
      await clicar(p, ITEM, 'A901'); await foto(p, '01-tela-inicial');
      await foto(p, '03-painel-do-dia', { el: '[data-painel=hoje]' });
      await clicar(p, DET + '[aria-label^="Mais ações d"]', '', 300);
      await foto(p, '04-menu-da-op'); await p.keyboard.press('Escape'); await espera(200);
      await clicar(p, VISAO, 'Tabela', 900); await foto(p, '05-tabela');
    } finally { await t.browser.close(); }
  },
  async kit() {
    const t = await abrirEm('/almoxarifado', { altura: 1300 }), p = t.p;
    try {
      await entendi(p); await clicar(p, ITEM, 'A901'); await clicar(p, DET + '.acn-vn-acoes button', 'Kiting 100%', 2200);
      await foto(p, '06-janela-do-kit', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async janelas() {
    const t = await abrirEm('/almoxarifado', { altura: 1100 }), p = t.p;
    try {
      await entendi(p); await clicar(p, ITEM, 'A901'); await clicar(p, DET + '.acn-vn-acoes button', 'Falta material', 900); await foto(p, '07-falta-material', { el: JANELA }); await fechar(p);
      await clicar(p, ITEM, 'A903'); await clicar(p, DET + '[aria-label^="Mais ações d"]', '', 300); await clicar(p, '[role=menuitem]', 'Motivo da espera', 900); await foto(p, '08-motivo-da-espera', { el: JANELA }); await fechar(p);
      await clicar(p, ITEM, 'A905'); await clicar(p, DET + '[aria-label^="Mais ações d"]', '', 300); await clicar(p, '[role=menuitem]', 'Devolver', 900); await foto(p, '09-devolver', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async lote() {
    const t = await abrirEm('/almoxarifado'), p = t.p;
    try { await entendi(p); await clicar(p, ITEM, 'A907', 900); await foto(p, '10-lote'); } finally { await t.browser.close(); }
  },
  async embalar() {
    const t = await abrirEm('/almoxarifado', { altura: 1300 }), p = t.p;
    try { await entendi(p); await clicar(p, ITEM, 'A903'); await clicar(p, DET + '.acn-vn-acoes button', 'Embalar e enviar', 2500); await foto(p, '11-embalar', { el: JANELA }); await fechar(p); }
    finally { await t.browser.close(); }
  },
  async fechei() {
    const t = await abrirEm('/almoxarifado?visao=fechados', { espere: '[data-teste=kits-fechados]' }), p = t.p;
    try { await entendi(p); await foto(p, '12-ja-fechei'); } finally { await t.browser.close(); }
  },
  async conferir() {
    const t = await abrirEm('/almoxarifado/conferir', { altura: 1000, espere: '.acn-almx .acn-alm-conferir' }), p = t.p;
    try {
      await entendi(p); await espera(1500); await foto(p, '13-a-conferir');
      await clicar(p, T + '.acn-alm-conferir button', 'Conferir e dar entrada', 900); await foto(p, '14-dar-entrada', { el: JANELA }); await fechar(p);
      await clicar(p, T + '.acn-alm-conferir button', 'Conferir o que voltou', 900); await foto(p, '15-sobra', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async estoque() {
    const t = await abrirEm('/almoxarifado/estoque', { simular: renomear(simularEstoque), altura: 1000, espere: '.acn-almx .acn-estq-topo' }), p = t.p;
    try {
      await entendi(p); await clicar(p, ITEM, 'E201', 900); await foto(p, '16-estoque');
      await clicar(p, T + '.acn-estq-acoes button', 'Reservas', 1500); await foto(p, '22-reservas', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async contagem() {
    const t = await abrirEm('/almoxarifado/estoque', { simular: renomear(simularEstoque), altura: 1100, espere: '.acn-almx .acn-estq-topo' }), p = t.p;
    try {
      await entendi(p); await clicar(p, ITEM, 'E201', 900); await clicar(p, DET + 'button[data-acao=contar]', '', 900); await foto(p, '17-contar', { el: JANELA }); await fechar(p);
      await clicar(p, T + '.acn-estq-acoes button', 'Lista de contagem', 1200); await foto(p, '18-lista-de-contagem', { el: JANELA });
      // a folha impressa: guarda o que iria para a janela de impressão e fotografa numa página à parte
      await p.evaluate(() => { window.__folha = ''; window.open = () => ({ document: { write: h => { window.__folha += h; }, close() {} } }); });
      await clicar(p, JANELA + ' button', 'Imprimir', 900);
      const folha = await p.evaluate(() => window.__folha);
      if (folha) {
        const outra = await t.browser.newPage(); await outra.setViewport({ width: 900, height: 700 });
        await outra.setContent(folha.replace(/<script>[\s\S]*?<\/script>/g, ''), { waitUntil: 'domcontentloaded' });
        await outra.screenshot({ path: path.join(SAIDA, '19-folha-de-contagem.jpg'), type: 'jpeg', quality: 84, fullPage: true }); console.log('foto 19-folha-de-contagem'); await outra.close();
      } else console.log('SEM a folha impressa');
      await fechar(p);
    } finally { await t.browser.close(); }
  },
  async carga() {
    const t = await abrirEm('/almoxarifado/estoque', { simular: renomear(simularEstoque), altura: 1200, espere: '.acn-almx .acn-estq-topo' }), p = t.p;
    try {
      await entendi(p); await clicar(p, T + '.acn-estq-acoes button', 'Carregar planilha', 1200); await foto(p, '20-carregar-planilha', { el: JANELA });
      await p.evaluate(v => { const i = document.querySelector('#carga-texto'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); }, CARGA_COLADA);
      await clicar(p, JANELA + ' button', 'Conferir o que colei', 2500); await foto(p, '21-conferencia-da-planilha', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async retirada() {
    const t = await abrirEm('/almoxarifado/estoque', { simular: renomear(simularEstoque), altura: 1100, espere: '.acn-almx .acn-estq-topo' }), p = t.p;
    try {
      await entendi(p); await clicar(p, T + '.acn-estq-acoes button', 'Registrar retirada', 1800);
      await escolher(p, JANELA + ' [data-bloco=pessoa]', 'Carlos Lima');
      await escolher(p, JANELA + ' [data-linha-retirada]', 'Conector');
      await p.evaluate(() => { const i = document.querySelector('.acn-estq-qtd'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '2'); i.dispatchEvent(new Event('input', { bubbles: true })); });
      await espera(600); await foto(p, '23-retirada', { el: JANELA }); await fechar(p);
    }
    finally { await t.browser.close(); }
  },
  async comparado() {
    const t = await abrirEm('/almoxarifado/estoque?ver=comparado', { simular: renomear(simularEstoque), altura: 1000, espere: '.acn-almx .acn-estq-topo' }), p = t.p;
    try { await entendi(p); await espera(1500); await foto(p, '24-comparado'); } finally { await t.browser.close(); }
  },
};

(async () => {
  for (const [nome, fn] of Object.entries(PARTES)) {
    if (!quer(nome)) continue;
    console.log('== parte', nome);
    try { await fn(); } catch (e) { console.log('ERRO na parte', nome, e.message.slice(0, 300)); }
  }
})();
