// Fotos das telas do PCP para o manual (27/12/2026). Dados INVENTADOS (os mesmos dos testes do visual novo, com nomes de exemplo), toda gravação bloqueada e toda leitura
// não inventada volta vazia: nada é lido nem gravado no banco, para nenhum dado real entrar numa foto.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/pcp/fotos.cjs [parte]
//   partes: fila, lote, configurar, janelas, liberar, falta, reposicao, envio, relatorio (sem argumento, todas).
// Saída: public/manuais/pcp/img (o manual cita "img/NN-nome.jpg").
process.env.SEM_BANCO = '1';
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const { uuid } = require('../../ferramentas/teste_enderecos/saida_conjunta_dados.cjs');
const dados = require('../../ferramentas/auditoria_layout/pcp_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'pcp', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = p => PARTE === 'tudo' || PARTE === p;

// os nomes dos testes são compridos de propósito (para quebrar o layout); na foto vão nomes de exemplo curtos
const NOMES = [
  ['SIRENE ELETRONICA DIGITAL 100W COM CONTROLADOR M01 (NOME COMPRIDO DE PROPOSITO)', 'SIRENE ELETRONICA 100W'],
  ['CHICOTE PRINCIPAL DE INSTALACAO DO CONJUNTO ELETRICO DIANTEIRO E TRASEIRO', 'CHICOTE PRINCIPAL DE INSTALACAO'],
  ['SUPORTE METALICO DE FIXACAO DA BARRA SINALIZADORA NO TETO SEM RACK', 'SUPORTE DA BARRA SINALIZADORA'],
  ['PARAFUSO AUTOBROCANTE 4,8 x 19 MM CABECA SEXTAVADA FLANGEADA ZINCADO', 'PARAFUSO AUTOBROCANTE 4,8 x 19'],
  ['INTERLED2 SINALIZADOR 6 LEDS VERMELHO/BRANCO 12/24V', 'INTERLED2 VERMELHO/BRANCO'],
  ['SECRETARIA DE ESTADO DA SEGURANCA PUBLICA DE SANTA CATARINA - 12o BATALHAO DE POLICIA MILITAR', 'PREFEITURA DE EXEMPLO DO NORTE'],
  ['PREFEITURA MUNICIPAL DE SAO JOSE DOS CAMPOS NOVOS DO OESTE', 'PREFEITURA DE EXEMPLO DO OESTE'],
  ['CONSORCIO INTERMUNICIPAL DE DESENVOLVIMENTO SUSTENTAVEL DO VALE', 'CONSORCIO DE EXEMPLO DO VALE'],
  ['CORPO DE BOMBEIROS MILITAR', 'BOMBEIROS DE EXEMPLO'],
  ['Vendedora Exemplo Sobrenome Comprido', 'Vendedora Exemplo'],
  ['Almoxarife Exemplo Sobrenome Comprido', 'Almoxarife Exemplo'],
  ['FORNECEDOR COM NOME COMPRIDO LTDA', 'FORNECEDOR DE EXEMPLO'],
  ['"ZZ"', '"Ana Souza"'],
];
// quem apontou a falta (os dados de teste não dizem)
const comQuem = o => (o && o.opl === 'A9004.2612' ? { ...o, responsavel_almox: 'Almoxarife Exemplo' } : o);
const trocar = x => { if (!x || !x.body) return x; let s = JSON.stringify(x.body); for (const [de, para] of NOMES) s = s.split(de).join(para); const b = JSON.parse(s); return { ...x, body: Array.isArray(b) ? b.map(comQuem) : comQuem(b) }; };

// duas perguntas da sirene (a 2ª só aparece com "Sim" na 1ª), para a foto das perguntas do carro
const SIR = uuid(5002), P1 = uuid(5251), P2 = uuid(5252), SIM = uuid(5261), NAO = uuid(5262);
const PERGUNTAS = [
  { id: P1, item_id: SIR, cadastro_itens: { nome: 'SIRENE ELETRONICA 100W' }, texto: 'Tem rack de teto?', ordem: 1, tipo: 'opcoes', opcao_pai_id: null, ativo: true, opcoes: [{ id: SIM, pergunta_id: P1, rotulo: 'Sim', ordem: 1 }, { id: NAO, pergunta_id: P1, rotulo: 'Não', ordem: 2 }] },
  { id: P2, item_id: SIR, cadastro_itens: { nome: 'SIRENE ELETRONICA 100W' }, texto: 'Qual a altura do rack?', ordem: 2, tipo: 'opcoes', opcao_pai_id: SIM, ativo: true, opcoes: [{ id: uuid(5263), pergunta_id: P2, rotulo: 'Alto', ordem: 1 }, { id: uuid(5264), pergunta_id: P2, rotulo: 'Baixo', ordem: 2 }] },
];
const simular = perguntas => (url, r) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* endereço de arquivo com % */ }
  if (perguntas && /\/rest\/v1\/item_perguntas\?/.test(u)) return trocar({ body: PERGUNTAS });
  if (perguntas && /\/rest\/v1\/item_pergunta_opcoes\?/.test(u)) return { body: PERGUNTAS.flatMap(x => x.opcoes) };
  return trocar(dados.simular(url, r));
};

const ESCRITA = (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }] });
async function abrirEm(rota, { perguntas = false, largura = 1440, altura = 900, espere = '#pcp-bloco-triagem .acn-vn-item', ...o } = {}) {
  const t = await abrir({ largura, altura, visaoDoPcp: 'lista', simular: simular(perguntas), escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.evaluateOnNewDocument(() => { try { const u = JSON.parse(localStorage.getItem('user')); u.nome = 'Ana Souza'; u.email = 'ana.souza@exemplo.invalid'; localStorage.setItem('user', JSON.stringify(u)); } catch (e) { /* sem usuário ainda */ } });
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(espere, { timeout: 90000 }); await espera(2500);
  return { ...t, p };
}

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) console.log('NÃO ACHEI', s, t || ''); await espera(ms); return ok;
};
const digitar = (p, s, valor) => p.evaluate((x, t) => { const c = document.querySelector(x); const P = c.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; c.focus(); Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(c, t); c.dispatchEvent(new Event('input', { bubbles: true })); }, s, valor);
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

const ABA = '.acn-pcp-aba:not([hidden]) ', DET = ABA + '.acn-vn-detalhe ', ITEM = ABA + '.acn-vn-item-abrir', VISAO = ABA + '.acn-vn-visao button', JANELA = '.modal-box';
const FILTRO = '#pcp-bloco-triagem .acn-filtros button';
const item = (p, cod) => clicar(p, ITEM, cod, 900);
const acao = (p, rotulo, ms = 1500) => clicar(p, DET + '.acn-vn-acoes button', rotulo, ms);
const peloMenu = async (p, rotulo, ms = 1500) => { await clicar(p, DET + '[aria-label^="Mais ações"]', '', 300); await clicar(p, '[role=menuitem]', rotulo, ms); };
const configurar = async (p, cod, botao) => { await item(p, cod); await acao(p, botao, 600); await p.waitForFunction(() => document.querySelector('.acn-eng-bom') && !document.querySelector('[data-teste="montando-bom"]'), { timeout: 40000 }); await espera(2000); };

const PARTES = {
  async fila() {
    const t = await abrirEm('/pcp'), p = t.p;
    try {
      await item(p, 'A9002'); await foto(p, '01-tela-inicial');
      await clicar(p, DET + '[aria-label^="Mais ações"]', '', 400); await foto(p, '03-menu-da-op'); await p.keyboard.press('Escape'); await espera(300);
      await clicar(p, FILTRO, 'O que voltou', 1200); await item(p, 'A9001'); await foto(p, '02-o-que-voltou');
      await clicar(p, FILTRO, 'Aguardando o Comercial', 1200); await item(p, 'A9019'); await foto(p, '12-aguardando-comercial');
      await clicar(p, FILTRO, 'Acompanhando', 1800); await item(p, 'A9041'); await foto(p, '13-acompanhando');
      await clicar(p, FILTRO, 'Todas', 900); await clicar(p, VISAO, 'Tabela', 1200); await foto(p, '04-tabela');
    } finally { await t.browser.close(); }
  },
  async lote() {
    const t = await abrirEm('/pcp', { altura: 1000 }), p = t.p;
    try { await item(p, 'A9006'); await foto(p, '05-lote'); } finally { await t.browser.close(); }
  },
  async configurar() {
    const t = await abrirEm('/pcp', { altura: 1100 }), p = t.p;
    try {
      await configurar(p, 'A9002', 'Rever BOM'); await foto(p, '06-configurar-op', { el: '.acn-eng-bom' });
      await clicar(p, '[data-teste=colar-lista]', '', 500); await digitar(p, '.acn-eng-bom .acn-colar-texto', '903;5\n777;1\n902;'); await clicar(p, '[data-teste=colar-conferir]', '', 1500);
      await foto(p, '07-colar-lista', { el: '[data-teste=colar-quadro]' });
    } finally { await t.browser.close(); }
    const u = await abrirEm('/pcp', { altura: 1000, perguntas: true }), q = u.p;
    try {
      await configurar(q, 'A9002', 'Rever BOM'); await clicar(q, '.acn-eng-bom .acn-aep button', 'Responder agora', 2000);
      await clicar(q, '.acn-rpl-jan .acn-chips button', 'Sim', 600); await foto(q, '08-perguntas-do-carro', { el: '.acn-rpl-jan .acn-vn-janela, .acn-rpl-jan' });
    } finally { await u.browser.close(); }
  },
  async janelas() {
    const t = await abrirEm('/pcp', { altura: 1000 }), p = t.p;
    try {
      await item(p, 'A9002'); await acao(p, 'Liberar kiting', 3500); await foto(p, '09-liberar-kiting', { el: JANELA }); await fechar(p);
      await peloMenu(p, 'Motivo da espera'); await foto(p, '10-motivo-da-espera', { el: JANELA }); await fechar(p);
      await peloMenu(p, 'Devolver ao Comercial'); await foto(p, '11-devolver-ao-comercial', { el: JANELA }); await fechar(p);
      await peloMenu(p, 'Solicitar desenvolvimento'); await foto(p, '19-pedido-de-desenvolvimento', { el: JANELA }); await fechar(p);
      await peloMenu(p, 'Libera'); await foto(p, '20-serralheria', { el: JANELA }); await fechar(p);
    } finally { await t.browser.close(); }
  },
  async liberar() {
    const t = await abrirEm('/pcp', { altura: 1000 }), p = t.p;
    try { await item(p, 'A9003'); await acao(p, 'Liberar com pendência', 2500); await foto(p, '18-liberar-producao', { el: '.acn-dialogo' }); await fechar(p); }
    finally { await t.browser.close(); }
  },
  async falta() {
    const t = await abrirEm('/pcp/pendencias', { espere: ABA + '.acn-vn-item' }), p = t.p;
    try {
      await item(p, 'A9004'); await foto(p, '14-falta-de-material');
      const pend = await p.$$eval(ABA + '.acn-vn-item-abrir', l => l.map(e => e.innerText).find(x => /A906\d/.test(x)));
      await item(p, (pend || 'A906').match(/A906\d\.\d{4}|A906/)[0]); await foto(p, '15-pendencias');
    } finally { await t.browser.close(); }
  },
  async reposicao() {
    const t = await abrirEm('/pcp/reposicao', { espere: ABA + '.acn-vn-item' }), p = t.p;
    try { await item(p, 'SIRENE'); await foto(p, '16-reposicao'); } finally { await t.browser.close(); }
  },
  async envio() {
    const t = await abrirEm('/pcp/envio', { espere: ABA + '.acn-vn-item' }), p = t.p;
    try { await item(p, 'D9016'); await foto(p, '17-envio-direto'); } finally { await t.browser.close(); }
  },
  async relatorio() {
    const t = await abrirEm('/relatorios/bomcerta', { altura: 1100, espere: 'table' }), p = t.p;
    try { await foto(p, '21-bom-certa'); } finally { await t.browser.close(); }
  },
};

(async () => {
  for (const [nome, fn] of Object.entries(PARTES)) {
    if (!quer(nome)) continue;
    console.log('== parte', nome);
    try { await fn(); } catch (e) { console.log('ERRO na parte', nome, e.message.slice(0, 300)); }
  }
})();
