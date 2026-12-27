// Testa as JANELAS DO PCP no visual novo (etapa 3, fatia 2): Configurar OP e BOM (avulsa e lote), perguntas do carro, resumo do lote, devolver, devolver o lote, pedir desenvolvimento e liberar à Serralheria.
// Dados INVENTADOS (os da medição de layout, com duas perguntas a mais) e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_pcp_janelas.cjs      SO=config|bom|lote|perguntas|resumo|devolver|pedidos|fora|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('../auditoria_layout/pcp_dados_inventados.cjs');
const { uuid } = require('../teste_enderecos/saida_conjunta_dados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const digitar = (p, s, valor) => p.evaluate((x, t) => { const c = document.querySelector(x); const P = c.tagName === 'TEXTAREA' ? HTMLTextAreaElement : c.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement; c.focus(); Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(c, t); c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, valor).then(() => espera(400));
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
const dialogo = p => texto(p, '.acn-dialogo, [role=alertdialog]'), avisos = p => texto(p, '.acn-aviso');
const gravou = (t, metodo, tabela) => t.gravacoes.filter(g => g.metodo === metodo && new RegExp(`/${tabela}(\\?|$)`).test(g.url)).map(g => { try { return JSON.parse(g.corpo); } catch { return g.corpo; } });

// duas perguntas do item 900 (a sirene, uuid 5002): uma com resposta em árvore e uma de quantidade
const SIR = uuid(5002), P1 = uuid(5251), P2 = uuid(5252), SIM = uuid(5261), NAO = uuid(5262);
const PERGUNTAS = [{ id: P1, item_id: SIR, texto: 'Tem rack de teto?', ordem: 1, tipo: 'opcoes', opcao_pai_id: null, ativo: true, opcoes: [{ id: SIM, pergunta_id: P1, rotulo: 'Sim', ordem: 1 }, { id: NAO, pergunta_id: P1, rotulo: 'Não', ordem: 2 }] },
  { id: P2, item_id: SIR, texto: 'Qual a altura do rack?', ordem: 2, tipo: 'opcoes', opcao_pai_id: SIM, ativo: true, opcoes: [{ id: uuid(5263), pergunta_id: P2, rotulo: 'Alto', ordem: 1 }] }];
const simular = ({ perguntas, falha } = {}) => (url, r) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* endereço de arquivo com % */ }
  if (falha && falha.test(u)) return { status: 500, body: { message: 'falha de prova' } };
  if (perguntas && /\/rest\/v1\/item_perguntas\?/.test(u)) return { body: PERGUNTAS };
  if (perguntas && /\/rest\/v1\/item_pergunta_opcoes\?/.test(u)) return { body: PERGUNTAS.flatMap(x => x.opcoes) };
  return dados.simular(url, r);
};
async function abrirEm({ sim, ...o } = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoPcp: 'lista', simular: simular(sim), escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }] }), ...o }), p = t.page;
  await p.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('#pcp-bloco-triagem .acn-vn-item', { timeout: 40000 }); await espera(2000);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p };
}
const ABA = '.acn-pcp-aba:not([hidden]) ', DET = ABA + '.acn-vn-detalhe ', JAN = '.modal-overlay .acn-vn-janela ';
const naOp = async (p, cod) => { if (await p.$('.acn-vn-ld[data-estreito][data-mostra=detalhe]')) await clicar(p, '.acn-vn-voltar', '', 400); await clicar(p, ABA + '.acn-vn-item-abrir', cod, 700); };
const peloMenu = async (p, item, ms = 1500) => { await clicar(p, DET + '[aria-label^="Mais ações"]', '', 300); await clicar(p, '[role=menuitem]', item, ms); };
const CFG = '.acn-eng-bom ';
const configurar = async (p, cod, botao) => { await naOp(p, cod); await clicar(p, DET + '.acn-vn-acoes button', botao, 500); await p.waitForFunction(() => document.querySelector('.acn-eng-bom') && !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(2000); };
const semErro = (t, nome) => confere(nome + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const A2 = dados.T2.opl, LOTE = 'A9006.2612';

async function config() {
  const t = await abrirEm(), { p } = t;
  try {
    await configurar(p, A2, 'Rever BOM'); await foto(p, 'config');
    confere('config: título e nome da janela', (await textos(p, CFG + 'h1')).join() === 'Configurar OP ' + A2 && (await p.$eval('.acn-eng-bom', e => e.getAttribute('aria-label'))) === 'Configurar OP');
    const lado = await texto(p, CFG + '.acn-vn-janela-lado');
    confere('config: à direita a OP, a devolução e o vendido', /PREFEITURA.*CHEVROLET S10.*1 veíc\..*entrega .*Tipo: Adaptação · Chassi: .*Anexos \(\d+\).*Devolvida 1×.*VENDIDO 1× CONJUNTO ELETRICO 2× SIRENE/i.test(lado), lado);
    confere('config: "Sem estrutura" em cada vendido, menos no conjunto', (await textos(p, CFG + '.acn-vendido-semestr')).length === 2);
    await clicar(p, CFG + '.acn-vendido-semestr input', '', 900);
    confere('config: marcar grava só os itens vendidos', gravou(t, 'PATCH', 'oples').some(c => c.itens_vendidos && Object.keys(c).length === 1 && c.itens_vendidos[1].sem_estrutura === true), gravou(t, 'PATCH', 'oples'));
    await espera(1200);
    confere('config: o rodapé diz o que está em aberto', /Em aberto \(dá para salvar\)|Tudo certo/.test(await texto(p, '[data-teste=falta-bom]')), await texto(p, '[data-teste=falta-bom]'));
    confere('config: os três botões do rodapé', (await textos(p, CFG + '.acn-modal-rodape button')).join('|') === 'Salvar configuração|Solicitar desenvolvimento|Cancelar');
    // a OP e o vendido ficam no lugar enquanto a BOM rola
    const y = () => p.$eval('.acn-cfg-topo', e => Math.round(e.getBoundingClientRect().top)); const y1 = await y();
    const rolou = await p.evaluate(() => { const c = document.querySelector('.acn-eng-bom .acn-modal-corpo'); c.scrollTop = 9999; return c.scrollTop; }); await espera(300); confere('config: a OP não sai do lugar', rolou > 0 && y1 === await y(), [rolou, y1, await y()]);
    await clicar(p, '[data-teste=topo-anexos]', '', 1200); confere('config: anexos abrem por cima', await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('.acn-anx-ov')));
    await clicar(p, '.acn-anx-ov .acn-fechar', '', 500); confere('config: fecha só os anexos', !(await p.$('.acn-anx-ov')) && !!(await p.$('.acn-eng-bom')));
    // pedir desenvolvimento por cima
    await clicar(p, CFG + '.acn-modal-rodape button', 'Solicitar desenvolvimento', 900); confere('config: o pedido abre por cima', await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('[aria-label="Solicitar desenvolvimento à Engenharia"]')));
    await clicar(p, '[aria-label="Solicitar desenvolvimento à Engenharia"] .acn-modal-rodape button', 'Cancelar', 500); confere('config: volta à BOM', !!(await p.$('.acn-eng-bom')));
    semErro(t, 'config');
  } finally { await t.browser.close(); }
}

/** Texto da venda curto (menos de 110 letras) que a coluna corta em duas linhas: o botão de ver inteiro tem de aparecer. */
async function textoCurto() {
  const curto = 'Cliente quer a sirene no para-choque dianteiro e o fio pela lateral, sem furar o painel do carro';
  const sim = (url, r) => { const x = dados.simular(url, r); return x && Array.isArray(x.body) ? { ...x, body: x.body.map(o => (o && o.id === dados.T2.id ? { ...o, observacoes_comercial: curto } : o)) } : x; };
  const t = await entrar({ largura: 1440, altura: 900, visaoDoPcp: 'lista', simular: sim }), p = t.page;
  try {
    await p.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('#pcp-bloco-triagem .acn-vn-item', { timeout: 40000 }); await espera(2000);
    await configurar(p, A2, 'Rever BOM'); confere('texto cortado: oferece ver inteiro', curto.length < 110 && (await textos(p, '[data-teste=topo-ver-tudo]')).join() === 'Ver os textos inteiros');
    await clicar(p, '[data-teste=topo-ver-tudo]', '', 400); confere('texto cortado: abre e oferece recolher', (await textos(p, '[data-teste=topo-ver-tudo]')).join() === 'Recolher os textos' && await p.evaluate(() => [...document.querySelectorAll('.acn-cfg-texto')].every(e => e.scrollHeight <= e.clientHeight + 1)));
    confere('a coluna da OP vem antes da BOM no Tab', await p.evaluate(() => !!(document.querySelector('[data-teste=topo-anexos]').compareDocumentPosition(document.querySelector('.acn-opit-linhas')) & 4)));
  } finally { await t.browser.close(); }
}

async function bom() {
  const t = await abrirEm(), { p } = t;
  try {
    await configurar(p, A2, 'Rever BOM');
    const L = CFG + '.acn-opit-linha', n = () => p.$$eval(L, l => l.length);
    confere('bom: seis linhas, dois títulos e as colunas', (await n()) === 6 && (await textos(p, CFG + '[data-teste=bom-grupo]')).length === 2 && (await texto(p, CFG + '.acn-opit-colunas')) === 'Item Código Quantidade Descrição', await texto(p, CFG + '.acn-opit-colunas'));
    confere('bom: as colunas estão alinhadas', await p.evaluate(() => { const x = s => new Set([...document.querySelectorAll('.acn-eng-bom ' + s)].filter(e => e.getClientRects().length).map(e => Math.round(e.getBoundingClientRect().left))).size; return x('.acn-opit-qtd') === 1 && x('.acn-opit-desc') === 1; }));
    confere('bom: serial, código, unidade e tirar em cada linha', (await textos(p, L + ' .acn-opit-serial')).length === 6 && (await textos(p, L + ' .acn-opit-cod')).length === 6 && (await p.$$(L + ' button[aria-label="Remover linha"]')).length === 6);
    await clicar(p, L + ' .acn-opit-serial input', '', 900); confere('bom: Serial grava no cadastro do item', gravou(t, 'PATCH', 'cadastro_itens').some(c => c.tem_serial === true), gravou(t, 'PATCH', 'cadastro_itens'));
    await clicar(p, CFG + 'button', '+1 item'); confere('bom: mais uma linha', (await n()) === 7);
    await digitar(p, L + '[data-bom-linha="6"] .acn-dmi-busca input', 'peça que não existe'); confere('bom: diz que não é do cadastro', /não cadastrado/.test(await texto(p, L + '[data-bom-linha="6"]')) && /1 item\(ns\) fora do cadastro/.test(await texto(p, CFG + '.acn-opit-rodape')));
    await foto(p, 'bom-fora-do-cadastro');
    // quantidade zero barra o salvar
    await digitar(p, L + '[data-bom-linha="0"] .acn-opit-qtd', '0'); confere('bom: quantidade zero aparece no rodapé', /^Falta: /.test(await texto(p, '[data-teste=falta-bom]')));
    const antes = gravou(t, 'PATCH', 'oples').length; await clicar(p, CFG + '.acn-modal-rodape button', 'Salvar', 1200); confere('bom: e não grava', gravou(t, 'PATCH', 'oples').length === antes && !!(await p.$('[data-teste=falta-bom].acn-txt-erro')));
    await digitar(p, L + '[data-bom-linha="0"] .acn-opit-qtd', '2');
    // clicar fora com a lista mexida pergunta
    await p.mouse.click(5, 450); await espera(600); confere('bom: clicar fora pergunta e oferece salvar', /Salvar e fechar/.test(await dialogo(p)) && /Fechar sem salvar/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await clicar(p, CFG + '.acn-modal-rodape button', 'Cancelar', 600); confere('bom: Cancelar com a lista mexida pergunta', /ainda não foram salvas/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button', 'Cancelar', 400); confere('bom: e fica', !!(await p.$('.acn-eng-bom')));
    // copiar de outra OP e colar
    await clicar(p, CFG + 'button', 'Copiar a lista de outra OP', 1500); confere('bom: copiar abre o quadro com a busca', /Copiar a lista de material de outra OP/i.test(await texto(p, CFG + '.acn-opit-copiar'))); await clicar(p, CFG + '.acn-opit-copiar button', 'Fechar', 400);
    await clicar(p, '[data-teste=colar-lista]', '', 400); await digitar(p, CFG + '.acn-colar-texto', '903;5\n777;1\n902;'); await clicar(p, '[data-teste=colar-conferir]', '', 1200); await foto(p, 'colar');
    const c = await texto(p, '[data-teste=colar-quadro]'); confere('bom: colar confere, separa o problema e oferece somar ou substituir', /código 777/.test(c) && /5 UN 903/.test(c) && /Somar à lista atual Substituir a lista/.test(c), c);
    await clicar(p, '[data-teste=colar-substituir]', '', 600); confere('bom: substituir pergunta', /Substituir a lista\?/.test(await dialogo(p))); await clicar(p, '.acn-dialogo button:last-child', '', 700); confere('bom: e troca a lista', (await n()) === 1, await n());
    await clicar(p, '[data-teste=bom-limpar]', '', 500); confere('bom: limpar pergunta', /Limpar a BOM\?/.test(await dialogo(p))); await clicar(p, '.acn-dialogo button', 'Cancelar', 400);
    await digitar(p, '#pcp-obs-bom', 'Recado de prova'); await clicar(p, CFG + '.acn-modal-rodape button', 'Salvar configuração', 1500);
    for (let i = 0; i < 3 && (await dialogo(p)); i++) await clicar(p, '.acn-dialogo button:last-child', '', 2500);
    const g = gravou(t, 'PATCH', 'oples').at(-1); confere('bom: salva a lista e o recado, sem mudar a etapa', g && g.status_bom === 'BOM Liberado' && g.obs_liberacao_bom === 'Recado de prova' && g.bom_itens.length === 1 && !('status_geral' in g), g);
    confere('bom: e fecha', !(await p.$('.acn-eng-bom')));
    semErro(t, 'bom');
  } finally { await t.browser.close(); }
}

async function lote() {
  const t = await abrirEm(), { p } = t;
  try {
    await configurar(p, LOTE, 'Configurar'); await foto(p, 'config-lote');
    confere('lote: título e quantas', /Configurar em lote: A9006\.2612 10 OPs/.test(await texto(p, CFG + '.acn-modal-cab')), await texto(p, CFG + '.acn-modal-cab'));
    confere('lote: as dez unidades marcadas', (await p.$$eval(CFG + '.acn-eng-selecao input', l => l.filter(e => e.checked).length)) === 10 && /10 de 10 marcadas/.test(await texto(p, CFG)));
    await clicar(p, CFG + 'button', 'Desmarcar todas'); confere('lote: desmarca', /0 de 10 marcadas/.test(await texto(p, CFG))); await clicar(p, CFG + '.acn-modal-rodape button', 'Salvar', 600); confere('lote: sem nenhuma avisa', /Selecione ao menos uma OP/.test(await avisos(p)));
    await clicar(p, CFG + 'button', 'Marcar todas'); confere('lote: o botão diz quantas', /Salvar configuração de 10 OPs/.test(await texto(p, CFG + '.acn-modal-rodape')));
    confere('lote: item nunca adaptado, com o pedido à Engenharia', /nunca foram adaptados neste carro/.test(await texto(p, CFG + '.acn-aep-caixa[data-tom=erro]')));
    await clicar(p, CFG + '.acn-aep button', 'Solicitar desenvolvimento', 900); const S = '[aria-label="Solicitar desenvolvimento à Engenharia"] ';
    confere('lote: o pedido já vem com os itens', (await p.$$eval(S + '.acn-sdv-desc', l => l.map(e => e.value))).length === 2 && /10 OPs do lote A9006\.2612/.test(await texto(p, S)) && /Um pedido só para as 10 unidades/.test(await texto(p, S)), await texto(p, S)); await foto(p, 'pedido-lote');
    semErro(t, 'lote');
  } finally { await t.browser.close(); }
}

async function perguntas() {
  const t = await abrirEm({ sim: { perguntas: true } }), { p } = t, R = '[aria-label="Responder as perguntas sobre o carro"] ';
  try {
    await configurar(p, A2, 'Rever BOM');
    confere('perguntas: o painel cobra a resposta', /pergunta\(s\) sobre o carro sem resposta/.test(await texto(p, CFG + '.acn-aep')), await texto(p, CFG + '.acn-aep'));
    await clicar(p, CFG + '.acn-aep button', 'Responder agora', 2000); await foto(p, 'perguntas');
    confere('perguntas: abre por cima, com a OP', await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('.acn-rpl-jan')) && /Perguntas sobre o carro A9002\.2612/.test(await texto(p, R + '.acn-modal-cab')), await texto(p, R + '.acn-modal-cab'));
    confere('perguntas: a filha só aparece com a resposta da mãe', /Tem rack de teto\?/.test(await texto(p, R)) && !/altura do rack/.test(await texto(p, R)));
    await clicar(p, R + '.acn-chips button', 'Sim', 500); confere('perguntas: e aparece', /Qual a altura do rack\?/.test(await texto(p, R)));
    await clicar(p, R + 'summary', 'Algum carro responde diferente', 400); confere('perguntas: a exceção por carro', /A9002\.2612 igual ao padrão responder diferente/.test(await texto(p, R + '.acn-rpl-lista'))); await clicar(p, R + 'button', 'responder diferente', 400); await foto(p, 'perguntas-excecao');
    await clicar(p, R + '.acn-rpl-exc .acn-chips button', 'Não', 400); confere('perguntas: diz que responde diferente e volta ao padrão', /responde diferente voltar ao padrão/.test(await texto(p, R + '.acn-rpl-lista')), await texto(p, R + '.acn-rpl-lista')); await clicar(p, R + 'button', 'voltar ao padrão', 400);
    await clicar(p, R + '.acn-modal-rodape button', 'Salvar as respostas em 1 OP(s)', 900); confere('perguntas: confirma antes', /Gravar as respostas em 1 OP\(s\)\?/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button:last-child', '', 2500);
    confere('perguntas: grava e volta à BOM', gravou(t, 'POST', 'op_configuracao_respostas').length === 1 && !(await p.$('.acn-rpl-jan')) && !!(await p.$('.acn-eng-bom')), gravou(t, 'POST', 'op_configuracao_respostas'));
    semErro(t, 'perguntas');
  } finally { await t.browser.close(); }
  const f = await abrirEm({ sim: { perguntas: true, falha: /op_configuracao_respostas/ } });
  try { await configurar(f.p, A2, 'Rever BOM'); confere('perguntas: leitura recusada é dita, não vira "sem perguntas"', /Não foi possível conferir a configuração do veículo/.test(await texto(f.p, CFG + '.acn-aep-caixa[data-tom=erro]')), await texto(f.p, CFG + '.acn-aep')); } finally { await f.browser.close(); }
}

async function resumo() {
  const R = '[aria-label="Resumo do lote A9006.2612"] ';
  const abrirResumo = async p => { await naOp(p, LOTE); await peloMenu(p, 'Resumo do lote', 1200).catch(async () => { await p.keyboard.press('Escape'); await clicar(p, DET + 'button', 'Resumo do lote', 1200); }); };
  const t = await abrirEm(), { p } = t;
  try {
    await abrirResumo(p); await foto(p, 'resumo-lote'); const s = await texto(p, R);
    confere('resumo: o lote, a etapa, os itens e as unidades', /O LOTE.*Cliente.*Modelo\(s\).*Previsão de entrega/i.test(s) && /10× Em Espera PCP/.test(s) && /5 sem chassi/.test(s) && /os mesmos em todas as 10 unidades/i.test(s), s.slice(0, 1500));
    confere('resumo: quantidade por veículo e no lote', /SIRENE.* 2 20/.test(s)); confere('resumo: as dez unidades', (await textos(p, R + '.acn-rlo-abrir')).length === 10);
    await clicar(p, R + '.acn-rlo-abrir', LOTE + '/03', 2000); confere('resumo: a unidade abre a OP', !!(await p.$('.acn-jop')) && !(await p.$('.acn-rlo-jan')));
    semErro(t, 'resumo');
  } finally { await t.browser.close(); }
  // no Comercial a mesma janela traz as ações do lote (a lista de OPs em aberto), e o valor só para quem vê valores
  for (const ve of [true, false]) {
    const LISTA = dados.LOTE.map((o, k) => ({ ...o, status_geral: k < 4 ? 'Aguardando Liberacao Comercial' : 'Em Producao', valor_total: 1000 }));
    const sim = (url, r) => { let u = url; try { u = decodeURIComponent(url); } catch { /* idem */ }
      if (/\/oples_valores\?/.test(u)) return { body: LISTA.map(o => ({ op_id: o.id, valor_total: 1000 })) };
      if (/\/oples\?/.test(u) && r.method() === 'GET') return { body: LISTA, headers: { 'Content-Range': '0-9/10' } };
      return dados.simular(url, r); };
    const c = await entrar({ largura: 1440, altura: 900, simular: sim, usuario: { ...USUARIO_ADMIN, perfil: ve ? 'Admin' : 'Vendedor', abas_permitidas: ve ? null : ['crm'], ver_valores: ve } }), q = c.page;
    try {
      await q.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(q); await espera(3500);
      await q.evaluate(() => { const b = [...document.querySelectorAll('button[aria-haspopup], button[aria-label*="ções"]')].filter(e => e.getClientRects().length && e.closest('tr')); b[0]?.click(); }); await espera(500);
      await clicar(q, '[role=menuitem]', 'Resumo do lote', 1500); await foto(q, 'resumo-crm-' + ve); const x = await texto(q, R);
      confere(`resumo no Comercial (${ve ? 'vê' : 'não vê'} valores): as ações do lote`, /Liberar 4 ao Fiscal/.test(x) && /Pedido de compra do lote/.test(x), x.slice(0, 600));
      confere(`resumo no Comercial: valor ${ve ? 'à vista' : 'escondido'}`, ve ? /Valor por veículo.*1\.000,00.*Valor do lote.*10\.000,00/.test(x) : !/Valor|R\$/.test(x), x.slice(-300));
      semErro(c, 'resumo no Comercial');
    } finally { await c.browser.close(); }
  }
}

async function devolver() {
  const t = await abrirEm(), { p } = t, D = '.acn-dvo-jan ';
  try {
    await naOp(p, A2); await peloMenu(p, 'Devolver ao Comercial'); await foto(p, 'devolver');
    confere('devolver: destino, categoria e motivo', /Devolver OP A9002\.2612.*Para onde\?.*Comercial — faltam dados.*Categoria \*.*Motivo/.test(await texto(p, D)), await texto(p, D));
    await clicar(p, D + 'button', 'Confirmar devolução', 500); confere('devolver: sem categoria não grava', !gravou(t, 'PATCH', 'oples').length && !!(await p.$('.acn-dvo-jan')) && (await dialogo(p) + await avisos(p)).length > 5); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', '', 400);
    const cat = await p.$$eval('#dvo-categoria option', l => l[1].value); await digitar(p, '#dvo-categoria', cat); await digitar(p, '#dvo-motivo', 'falta o carro');
    await p.mouse.click(5, 450); await espera(500); confere('devolver: clicar fora com motivo pergunta e não oferece salvar', /Fechar sem salvar/.test(await dialogo(p)) && !/Salvar e fechar/.test(await dialogo(p)), await dialogo(p)); await clicar(p, '.acn-dialogo button', 'Continuar', 400);
    await clicar(p, D + 'button', 'Confirmar devolução', 2500); const g = gravou(t, 'PATCH', 'oples')[0]; confere('devolver: grava a etapa e o motivo', g && g.status_geral === 'Devolvida Comercial' && /falta o carro/.test(g.obs_devolucao), g); confere('devolver: fecha', !(await p.$('.acn-dvo-jan')));
    // o lote
    await naOp(p, LOTE); await peloMenu(p, 'Devolver'); await foto(p, 'devolver-lote'); const s = await texto(p, D);
    confere('devolver lote: unidades, categoria e motivo', /Lote A9006\.2612.*10 de 10 marcadas.*Marcar todas Desmarcar todas.*Categoria.*Motivo/.test(s) && /Devolver 10 OP\(s\)/.test(s), s);
    await clicar(p, D + 'button', 'Desmarcar todas'); confere('devolver lote: sem nenhuma o botão desliga', await p.$eval('.acn-dvo-confirma', b => b.disabled));
    semErro(t, 'devolver');
  } finally { await t.browser.close(); }
}

async function pedidos() {
  const t = await abrirEm(), { p } = t, S = '[aria-label="Solicitar desenvolvimento à Engenharia"] ', F = '[aria-label="Liberação parcial para a Serralheria"] ';
  try {
    await naOp(p, A2); await peloMenu(p, 'Solicitar desenvolvimento'); await foto(p, 'pedido');
    confere('pedido: vendido, itens, prazo, responsável, OP parada e contexto', /Vendido.*O que precisa ser desenvolvido.*Mais um item.*Preciso para.*Responsável na Engenharia.*OP parada esperando isto.*Contexto/i.test(await texto(p, S)), await texto(p, S));
    await clicar(p, S + 'button', 'Mais um item'); confere('pedido: mais uma linha', (await p.$$(S + '.acn-sdv-linha')).length === 2); await clicar(p, S + 'button', 'Remover linha'); confere('pedido: tira a linha', (await p.$$(S + '.acn-sdv-linha')).length === 1);
    await clicar(p, S + '.acn-modal-rodape button', 'Enviar pedido', 500); confere('pedido: sem descrição não envia', !t.gravacoes.some(g => /pcp_pedir_desenvolvimento/.test(g.url))); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', '', 400);
    await digitar(p, S + '.acn-sdv-desc', 'suporte novo'); await clicar(p, S + '.acn-modal-rodape button', 'Enviar pedido', 1500); const g = t.gravacoes.find(x => /pcp_pedir_desenvolvimento/.test(x.url)); confere('pedido: envia numa função só', !!g && /suporte novo/.test(g.corpo), t.gravacoes.map(x => x.url));
  } finally { await t.browser.close(); }
  const u = await abrirEm(); const q = u.p;
  try {
    await naOp(q, A2); await peloMenu(q, 'Libera'); await foto(q, 'serralheria');
    confere('serralheria: a janela e a OP', /Liberação parcial para a Serralheria OP A9002\.2612/.test(await texto(q, F)), await texto(q, '.modal-overlay'));
    await clicar(q, F + 'button', 'Enviar para a Serralheria', 500); confere('serralheria: vazio não envia', !gravou(u, 'POST', 'demandas_setoriais').length);
    await digitar(q, '#pcp-serr', 'suporte de prova'); await clicar(q, F + 'button', 'Enviar para a Serralheria', 2500); const d = gravou(u, 'POST', 'demandas_setoriais')[0]; confere('serralheria: abre a demanda e marca a OP', d && d[0].setor_destino === 'Serralheria' && gravou(u, 'PATCH', 'oples').some(c => c.serralheria_status === 'Pendente'), d);
    semErro(u, 'serralheria');
  } finally { await u.browser.close(); }
}

/** Sem nada mexido, o clique fora e o X fecham cada janela. */
async function fora() {
  const t = await abrirEm(), { p } = t;
  try {
    for (const [nome, abre] of [['configurar', () => configurar(p, A2, 'Rever BOM')], ['devolver', () => naOp(p, A2).then(() => peloMenu(p, 'Devolver ao Comercial'))], ['pedido', () => naOp(p, A2).then(() => peloMenu(p, 'Solicitar desenvolvimento'))], ['serralheria', () => naOp(p, A2).then(() => peloMenu(p, 'Libera'))]]) {
      await abre(); await p.mouse.click(5, 450); await espera(700); confere('fora: ' + nome + ' fecha com o clique fora', !(await p.$('.modal-overlay')), await dialogo(p));
      await abre(); await clicar(p, JAN + '.acn-fechar', '', 600); confere('fora: ' + nome + ' fecha no X', !(await p.$('.modal-overlay')));
    }
    semErro(t, 'fora');
  } finally { await t.browser.close(); }
}

const TAMANHOS = { computador: { largura: 1440, altura: 900 }, 'computador-escuro': { largura: 1440, altura: 900, escuro: true }, 'meia-tela': { largura: 960, altura: 900 }, tablet: { largura: 768, altura: 1024, toque: true }, 'tablet-deitado': { largura: 1180, altura: 820, toque: true }, celular: { largura: 390, altura: 844, toque: true }, 'celular-escuro': { largura: 390, altura: 844, toque: true, escuro: true }, pequeno: { largura: 320, altura: 640, toque: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm({ sim: { perguntas: true }, ...o }), { p } = t;
  const cena = async (n, raiz = '.acn-vn-janela') => { await foto(p, `${nome}-${n}`); const r = await medir(p, raiz); confere(`${nome}: ${n} sem problema de layout`, !r.length, r);
    const corta = await p.evaluate(s => [...document.querySelectorAll(s + ' > .acn-modal-corpo')].map(c => c.scrollWidth - c.clientWidth).filter(x => x > 1), raiz); confere(`${nome}: ${n} não rola para o lado`, !corta.length, corta); };
  const rolar = async () => { const r = await p.evaluate(() => { const j = [...document.querySelectorAll('.acn-vn-janela')].pop(), c = j.querySelector('.acn-modal-corpo'), u = j.querySelector('.acn-vn-janela-meio').lastElementChild; c.scrollTop = c.scrollHeight; return { rolou: c.scrollTop, fim: u.getBoundingClientRect().bottom, pe: j.querySelector('.acn-modal-rodape').getBoundingClientRect().top }; }); await espera(300); confere(nome + ': dá para rolar até o fim da janela', r.rolou > 0 && r.fim <= r.pe + 1, r); };
  const fechar = async () => { while (await p.$('.modal-overlay')) { await p.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-fechar')].pop().click()); await espera(500); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button:last-child', '', 500); } };
  try {
    await configurar(p, A2, 'Rever BOM'); await clicar(p, '[data-teste=ver-linhas]', '', 300); await cena('config'); await clicar(p, '[data-teste=colar-lista]', '', 400); await digitar(p, CFG + '.acn-colar-texto', '903;5\n777;1'); await clicar(p, '[data-teste=colar-conferir]', '', 1000); await cena('config-colar'); await rolar(); await cena('config-fim');
    await clicar(p, CFG + '.acn-aep button', 'Responder agora', 1500); await clicar(p, '.acn-rpl-jan .acn-chips button', 'Sim', 400); await clicar(p, '.acn-rpl-jan summary', '', 300); await clicar(p, '.acn-rpl-jan button', 'responder diferente', 300); await cena('perguntas', '.acn-rpl-jan'); await fechar();
    await configurar(p, LOTE, 'Configurar'); await cena('config-lote'); await clicar(p, CFG + '.acn-modal-rodape button', 'Solicitar desenvolvimento', 900); await cena('pedido', '.acn-sdv-jan'); await fechar();
    await naOp(p, A2); await peloMenu(p, 'Devolver ao Comercial'); await cena('devolver'); await fechar(); await naOp(p, LOTE); await peloMenu(p, 'Devolver'); await cena('devolver-lote'); await fechar();
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { config, texto: textoCurto, bom, lote, perguntas, resumo, devolver, pedidos, fora, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${e.message.slice(0, 500)}`); } } };
  await Promise.all(Array.from({ length: 4 }, roda));
  console.log(erros.length ? 'FALHAS:\n- ' + erros.join('\n- ') : 'tudo certo'); console.log(`${certos} certas, ${erros.length} falhas`); process.exit(erros.length ? 1 : 0);
})();
