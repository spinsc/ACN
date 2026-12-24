// Onda 1 do PLANO_COMERCIAL.md, na tela: ganhar a venda abre a Nova OP preenchida (PV obrigatório, itens da formação divididos por carro, cliente do cadastro), fechar sem salvar
// avisa o vendedor e o gerente, o card ganho sem OP fica em vermelho, a OP lançada entra no histórico do card e a da licitação se liga ao card. Tudo INVENTADO, gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda1.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'H,I,J,K,L,M').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), ENV = etapa(3, 'Enviado', 'enviado', 3), GANHO = etapa(4, 'Empenhado', 'ganho', 4), FAT = etapa(5, 'Faturado', 'faturado', 5);
const BASE_CARD = { funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000',
  participantes: [], faturamento_empresa: 'ACN', responsavel_nome: 'Vendedor Inventado', empresa_vencedora: null, posicao: 0, criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [] };
const NOVA_VENDA = { ...BASE_CARD, id: id(110), titulo: 'ZZTESTE Venda Nova', estagio_id: LEAD.id, numero_pv: null, quantidade: '2', cliente_id: id(130), fluxo_entrega: 'adaptacao_matriz' };
const GANHA_SEM_OP = { ...BASE_CARD, id: id(111), titulo: 'ZZTESTE Ganha sem OP', estagio_id: GANHO.id, numero_pv: '7001', empresa_vencedora: 'ACN', fluxo_entrega: 'adaptacao_matriz' };
const GANHA_COM_OP = { ...BASE_CARD, id: id(112), titulo: 'ZZTESTE Ganha com OP', estagio_id: GANHO.id, numero_pv: '7002', empresa_vencedora: 'ACN' };
const LIC_CARD = { id: id(113), titulo: 'ZZTESTE Card da licitação', numero_pv: '6006' };
const LIC_ID = id(140);
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(203), nome: 'Gerente Inventado', email: 'gerente@zzteste.invalid', perfil: 'Gerente Comercial', ativo: true, abas_permitidas: [] },
];
const FORMACAO = { id: id(500), nome: 'ZZ Proposta', versao: 2, status: 'finalizada', vencedora: true, criado_em: '2026-12-01T12:00:00Z',
  itens: [{ produto: 'ZZTESTE Item', qt: 4, item_id: id(301) }, { produto: 'ZZ Cabo avulso', qt: 3 }] };
const DOIS_CARROS = { ...BASE_CARD, id: id(114), titulo: 'ZZTESTE Dois carros', estagio_id: GANHO.id, numero_pv: '7003', empresa_vencedora: 'ACN', fluxo_entrega: 'adaptacao_matriz', quantidade: 2 };
const OP_EXISTENTE = { id: id(401), opl: 'A7002.2612', status_geral: 'Em Espera PCP', crm_oportunidade_id: GANHA_COM_OP.id, fluxo_entrega: 'adaptacao_matriz', itens_vendidos: [], quantidade: 1 };

function simulador(cards) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, ENV, GANHO, FAT] };
    if (url.includes('/rest/v1/crm_oportunidades_basico')) return resp(url.includes('licitacao_processo_id=eq.' + LIC_ID) ? [LIC_CARD] : url.includes('numero_pv=eq.' + LIC_CARD.numero_pv) ? [LIC_CARD] : []);
    if (url.includes('/rest/v1/crm_oportunidades?')) {
      if (url.includes('numero_pv=eq')) return { body: [] };
      const um = cards.find((c) => url.includes('id=eq.' + c.id));
      return um ? resp([um]) : resp(cards);
    }
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/clientes?') && url.includes(NOVA_VENDA.cliente_id)) return resp([{ id: NOVA_VENDA.cliente_id, nome: 'ZZTESTE Cliente do Cadastro', documento: '11222333000181' }]);
    if (url.includes('/rest/v1/cotacoes_precos_vinculos') && url.includes(NOVA_VENDA.id)) return { body: [{ cotacao_id: FORMACAO.id }] };
    if (url.includes('/rest/v1/cotacoes_precos?') && url.includes(FORMACAO.id)) return resp([FORMACAO]);
    if (url.includes('/rest/v1/cotacoes_precos_vinculos') && url.includes(GANHA_SEM_OP.id)) return { body: [{ cotacao_id: id(501) }] };
    if (url.includes('/rest/v1/cotacoes_precos?') && url.includes(id(501))) return resp([{ ...FORMACAO, id: id(501), itens: [{ produto: 'ZZTESTE Item', qt: 1, item_id: id(301) }] }]);
    if (url.includes('/rest/v1/cotacoes_precos_vinculos') && url.includes(DOIS_CARROS.id)) return { body: [{ cotacao_id: id(502) }] };
    if (url.includes('/rest/v1/cotacoes_precos?') && url.includes(id(502))) return resp([{ ...FORMACAO, id: id(502), itens: [{ produto: 'ZZTESTE Item', qt: 4, item_id: id(301) }] }]);
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('opl=in.') || url.includes('opl=eq.')) return resp([]);
      if (url.includes('crm_oportunidade_id=eq.')) return resp(url.includes(GANHA_COM_OP.id) ? [OP_EXISTENTE] : []);
      if (/crm_oportunidade_id(=|\.)not\.is\.null/.test(url)) return { body: [OP_EXISTENTE] };
      return resp([]);
    }
    if (url.includes('/rest/v1/cadastro_itens?') && url.includes('inclui_item_id')) return { body: [] };
    if (url.includes('/rest/v1/cadastro_itens?')) return { body: [{ id: id(301), nome: 'ZZTESTE Item', codigo: '1', ativo: true, categoria: 'MATERIAL', tem_serial: false }] };
    return null;
  };
}
const escrita = (url, metodo, corpo, headers) => {
  if (url.includes('/rest/v1/rpc/')) return { body: url.includes('mencoes_ja_pendente') ? false : url.includes('mencoes_resolver_todos') ? 1 : [] };
  const obj = /pgrst\.object/.test(String((headers || {}).accept || ''));
  const linhas = [].concat(corpo ? JSON.parse(corpo) : [{}]).map((l, i) => ({ id: id(900 + i), ...l }));
  if (metodo === 'PATCH') { const m = /id=eq\.([0-9a-f-]+)/.exec(url); return { body: obj ? { id: m && m[1] } : [{ id: m ? m[1] : id(999) }] }; }
  return { status: 201, body: obj ? linhas[0] : linhas };
};

const clicar = (page, texto, dentro = 'body') => page.evaluate((t, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"], .acn-menu-item')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú+]+/, '') === t.toLowerCase());
  if (!b) return false; b.click(); return true;
}, texto, dentro);
const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela + (tabela === 'crm_oportunidades' ? '?' : '')) && (!metodo || x.metodo === metodo)).map((x) => ({ ...x, dados: x.corpo ? JSON.parse(x.corpo) : null }));
const preencher = (page, sel, valor) => page.evaluate((s, v) => {
  const el = [...document.querySelectorAll(s)].pop(); if (!el) return false;
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, sel, valor);
const novaOp = (page) => page.evaluate(() => {
  const d = document.querySelector('.acn-nop-rodape')?.closest('[class*="acn-nop"], .modal-box, div');
  const raiz = document.querySelector('.acn-nop-rodape')?.parentElement;
  if (!raiz) return null;
  return {
    texto: raiz.innerText.replace(/\s+/g, ' '),
    empresa: [...raiz.querySelectorAll('input[name="empresa"]')].filter((r) => r.checked).map((r) => r.value),
    valores: [...raiz.querySelectorAll('input, textarea')].map((i) => i.value),
  };
});

async function cena(nome, cards, fn, extra = {}) {
  const t = await abrir({ largura: 1500, altura: 950, simular: simulador(cards), escritaSimulada: escrita, ...extra });
  try {
    await fn(t);
    confere(t.falhasDePagina.length === 0, nome + ': sem erro de página', t.falhasDePagina);
  } catch (e) {
    falhas++; console.log('FALHA', nome, 'quebrou:', e.message);
    await t.page.screenshot({ path: path.join(FOTOS, 'onda1-' + nome + '-quebrou.png') });
  } finally { await t.browser.close(); }
}
const abrirQuadro = async (page, titulo) => {
  await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction((tt) => document.body.innerText.includes(tt), { timeout: 40000 }, titulo); await espera(1200);
};
// arrastar o card para a coluna da etapa (no computador não há "Mover para…")
const mover = async (page, titulo, nomeDaColuna) => {
  const achou = await page.evaluate((tt) => {
    const card = [...document.querySelectorAll('.acn-crm-card')].find((c) => c.innerText.includes(tt));
    if (!card) return false;
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })); return true;
  }, titulo);
  if (!achou) return false;
  await espera(300);
  return page.evaluate((nome) => {
    const col = [...document.querySelectorAll('.acn-crm-col')].find((c) => c.querySelector('.acn-crm-cab-l1')?.innerText.toLowerCase().includes(nome.toLowerCase()));
    if (!col) return false;
    const alvo = col.querySelector('.acn-crm-zona') || col;
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); return true;
  }, nomeDaColuna);
};

(async () => {
  // H — ganhar: PV obrigatório, uma gravação só, Nova OP preenchida; fechar sem salvar avisa vendedor e gerente
  if (SO.includes('H')) await cena('H', [NOVA_VENDA], async ({ page, gravacoes }) => {
    await abrirQuadro(page, 'ZZTESTE Venda Nova');
    confere(await mover(page, 'ZZTESTE Venda Nova', 'Empenhado'), 'H: arrasta para Empenhado'); await espera(800);
    confere(/Venda ganha/i.test(await texto(page, '.acn-crm-emp')), 'H: abre a janela "Venda ganha"', await texto(page, '.acn-crm-emp'));
    await page.screenshot({ path: path.join(FOTOS, 'onda1-H-ganha.png') });
    gravacoes.length = 0;
    await clicar(page, 'DETECH', '.acn-crm-emp'); await espera(1000);
    confere(gravadas(gravacoes, 'crm_oportunidades').length === 0, 'H: sem PV nada é gravado', gravadas(gravacoes, 'crm_oportunidades'));
    await preencher(page, '#crm-venda-pv', '1838'); await espera(300);
    await clicar(page, 'DETECH', '.acn-crm-emp'); await espera(5000);
    const mov = gravadas(gravacoes, 'crm_oportunidades', 'PATCH');
    confere(mov.length === 1 && mov[0].dados.estagio_id === GANHO.id && mov[0].dados.numero_pv === '1838' && mov[0].dados.empresa_vencedora === 'DETECH' && mov[0].url.includes('estagio_id=eq.' + LEAD.id), 'H: etapa, empresa e PV numa gravação só, conferindo a etapa', mov.map((m) => m.dados));
    confere(gravadas(gravacoes, 'oples', 'POST').length === 0, 'H: nenhuma OP nasce sozinha');
    const jan = await novaOp(page);
    confere(!!jan, 'H: abre a Nova OP');
    confere(jan && jan.empresa.join() === 'Detech', 'H: empresa escolhida vem marcada', jan && jan.empresa);
    confere(jan && jan.valores.includes('1838') && /D1838\.\d{4}/.test(jan.texto), 'H: PV e número da OP Detech', jan && [jan.valores, jan.texto.slice(0, 300)]);
    confere(jan && jan.valores.includes('ZZTESTE Cliente do Cadastro'), 'H: cliente do cadastro', jan && jan.valores);
    confere(jan && /dividi pelos 2 carros/.test(jan.texto) && /ZZ Cabo avulso \(3\)/.test(jan.texto), 'H: diz que dividiu e o que não dividiu', jan && jan.texto.slice(0, 600));
    confere(jan && jan.valores.includes('ZZTESTE Item') && jan.valores.includes('2') && jan.valores.includes('ZZ Cabo avulso') && jan.valores.includes('3'), 'H: itens da formação, 4 por 2 carros vira 2', jan && jan.valores);
    confere(jan && !/parece o total do lote/.test(jan.texto), 'H: o que foi dividido não é acusado de total do lote');
    await page.screenshot({ path: path.join(FOTOS, 'onda1-H-novaop.png') });
    gravacoes.length = 0;
    await clicar(page, 'Cancelar', '.acn-nop-rodape'); await espera(1500);
    if (await page.$('.acn-dialogo')) await clicar(page, 'Fechar sem salvar', '.acn-dialogo');
    await espera(2500);
    const menc = gravadas(gravacoes, 'mencoes', 'POST').flatMap((x) => [].concat(x.dados));
    confere(menc.map((m) => m.mencionado_nome).sort().join() === 'Gerente Inventado,Vendedor Inventado' && menc.every((m) => m.contexto === 'crm' && m.contexto_id === NOVA_VENDA.id && m.campo === 'sem_op'), 'H: fechar sem salvar avisa o vendedor e o gerente', menc.map((m) => [m.mencionado_nome, m.contexto, m.campo]));
    confere(/ficou em Empenhado sem OP/.test(await texto(page)), 'H: diz na tela');
    await page.screenshot({ path: path.join(FOTOS, 'onda1-H-aviso.png') });
  });

  // I — o selo "Sem OP" e o "Lançar"
  if (SO.includes('I')) await cena('I', [GANHA_SEM_OP, GANHA_COM_OP], async ({ page }) => {
    await abrirQuadro(page, 'ZZTESTE Ganha sem OP'); await espera(1500);
    const selos = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-crm-card')].map((c) => [c.innerText.split('\n')[0], /\bSem OP\b/.test(c.innerText)])));
    confere(selos['ZZTESTE Ganha sem OP'] === true && selos['ZZTESTE Ganha com OP'] === false, 'I: selo só no card sem OP', selos);
    await page.screenshot({ path: path.join(FOTOS, 'onda1-I-selo.png') });
    await page.evaluate(() => [...document.querySelectorAll('.acn-crm-card .acn-selo')].find((s) => s.innerText.trim() === 'Sem OP')?.click()); await espera(3000);
    const jan = await novaOp(page);
    confere(!!jan && jan.valores.includes('7001'), 'I: o selo abre a Nova OP com o PV', jan && jan.valores);
  });

  // J — criar a OP pela janela aberta do card: liga ao card, escreve no histórico e não avisa "sem OP"
  if (SO.includes('J')) await cena('J', [{ ...GANHA_SEM_OP, quantidade: null }], async ({ page, gravacoes }) => {
    await abrirQuadro(page, 'ZZTESTE Ganha sem OP'); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-crm-card .acn-selo')].find((s) => s.innerText.trim() === 'Sem OP')?.click()); await espera(3000);
    // o item vem da formação; falta só o prazo (dias depois da chegada do carro)
    await page.evaluate(() => { const i = [...document.querySelectorAll('input')].find((x) => /dias/i.test((x.closest('div')?.innerText || '')) && x.inputMode === 'numeric'); if (i) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '30'); i.dispatchEvent(new Event('input', { bubbles: true })); } });
    await espera(500); gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('.acn-nop-rodape button')].pop()?.click()); await espera(1500);
    if (await page.$('.acn-dialogo')) await clicar(page, 'Confirmar', '.acn-dialogo');
    await espera(4000);
    const ops = gravadas(gravacoes, 'oples', 'POST').flatMap((x) => [].concat(x.dados));
    const hist = gravadas(gravacoes, 'crm_historico', 'POST').flatMap((x) => [].concat(x.dados));
    confere(ops.length === 1 && ops[0].crm_oportunidade_id === GANHA_SEM_OP.id, 'J: a OP nasce ligada ao card', ops.map((o) => [o.opl, o.crm_oportunidade_id]));
    confere(hist.some((h) => h.tipo === 'conversao_op' && /A7001\.\d{4} lançada/.test(h.conteudo)), 'J: entra no histórico do card', hist.map((h) => h.conteudo));
    confere(gravadas(gravacoes, 'mencoes', 'POST').every((x) => !/sem_op/.test(x.corpo)), 'J: sem aviso de "sem OP"');
    if (!ops.length) console.log('DEBUG J', (await texto(page, '.acn-nop-erro, .acn-aviso')).slice(0, 400));
    await page.screenshot({ path: path.join(FOTOS, 'onda1-J-criada.png') });
  });

  // K — OP lançada pela licitação: liga ao card dela e traz o PV
  if (SO.includes('K')) await cena('K', [], async ({ page }) => {
    await page.evaluateOnNewDocument((l) => localStorage.setItem('acn_nova_op_prefill', JSON.stringify({ licitacao_id: l, cliente_nome: 'ZZTESTE Órgão', origem_venda: 'licitacao', empresa: 'ACN' })), LIC_ID);
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    confere(await clicar(page, 'Nova OP / OS'), 'K: abre a Nova OP'); await espera(4000);
    const jan = await novaOp(page);
    confere(!!jan && jan.valores.includes('6006') && /A6006\.\d{4}/.test(jan.texto), 'K: o PV do card da licitação vem preenchido', jan && jan.valores);
    confere(!!jan && /ZZTESTE Card da licitação/.test(jan.texto), 'K: diz a que card se liga', jan && jan.texto.slice(0, 500));
  });

  // L — enviar proposta sem PV não grava "0000"
  if (SO.includes('L')) await cena('L', [NOVA_VENDA], async (t) => {
    const { page, gravacoes } = t;
    await abrirQuadro(page, 'ZZTESTE Venda Nova');
    await mover(page, 'ZZTESTE Venda Nova', 'Enviado'); await espera(1000);
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('.acn-crm-enviado .acn-modal-rodape button')].pop()?.click()); await espera(1500);
    confere(gravadas(gravacoes, 'crm_oportunidades').length === 0, 'L: sem PV não grava', gravadas(gravacoes, 'crm_oportunidades').map((x) => x.dados));
    confere(t.alertas.some((a) => /Informe o número do PV/.test(a)) || /Informe o número do PV/.test(await texto(page)), 'L: diz o porquê', t.alertas);
  });

  // M — venda de 2 carros: a divisão vale ao salvar, ao mudar a quantidade e ao carregar a formação de novo
  if (SO.includes('M')) await cena('M', [DOIS_CARROS], async (t) => {
    const { page, gravacoes } = t;
    await abrirQuadro(page, 'ZZTESTE Dois carros'); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-crm-card .acn-selo')].find((s) => s.innerText.trim() === 'Sem OP')?.click()); await espera(3500);
    const linhas = () => page.evaluate(() => {
      const raiz = document.querySelector('.acn-nop-rodape')?.parentElement;
      return raiz ? [...raiz.querySelectorAll('.acn-opit-quadro input')].filter((i) => i.value).map((i) => i.value) : [];
    });
    const qtdCarros = (n) => page.evaluate((v) => {
      const rot = [...document.querySelectorAll('.acn-nop-rot')].find((e) => /Qtd\. Ve/i.test(e.innerText));
      const i = rot.parentElement.querySelector('input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true }));
    }, String(n));
    confere((await linhas()).join() === 'ZZTESTE Item,2', 'M: 4 por 2 carros entra como 2', await linhas());
    await clicar(page, 'Carregar da formação oficial', '.acn-opit-quadro'); await espera(1500);
    confere(/já estão na lista/.test(await texto(page, '.acn-dialogo')), 'M: carregar de novo pergunta se troca', await texto(page, '.acn-dialogo'));
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop()?.click()); await espera(1200);
    confere((await linhas()).join() === 'ZZTESTE Item,2', 'M: carregar de novo não repete o item', await linhas());
    await qtdCarros(4); await espera(1200);
    confere((await linhas()).join() === 'ZZTESTE Item,1', 'M: com 4 carros vira 1', await linhas());
    await qtdCarros(2); await espera(1200);
    confere((await linhas()).join() === 'ZZTESTE Item,2', 'M: de volta a 2 carros, 2', await linhas());
    await page.evaluate(() => { const i = [...document.querySelectorAll('input')].find((x) => /dias/i.test((x.closest('div')?.innerText || '')) && x.inputMode === 'numeric'); if (i) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '30'); i.dispatchEvent(new Event('input', { bubbles: true })); } });
    await espera(500); gravacoes.length = 0;
    const perguntas = [];
    await page.evaluate(() => [...document.querySelectorAll('.acn-nop-rodape button')].pop()?.click());
    for (let i = 0; i < 6; i++) {
      await espera(1500);
      if (!(await page.$('.acn-dialogo'))) continue;
      perguntas.push(await texto(page, '.acn-dialogo'));
      await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop()?.click());
    }
    confere(perguntas.every((p) => !/TOTAL/.test(p)), 'M: salvar não acusa o que a janela dividiu', perguntas);
    const ops = gravadas(gravacoes, 'oples', 'POST').flatMap((x) => [].concat(x.dados));
    confere(ops.length === 2 && ops.every((o) => o.crm_oportunidade_id === DOIS_CARROS.id && o.itens_vendidos.length === 1 && o.itens_vendidos[0].quantidade === 2), 'M: duas OPs, 2 unidades cada', ops.map((o) => [o.opl, o.itens_vendidos]));
    confere(ops.every((o) => !JSON.stringify(o.itens_vendidos).includes('da_formacao')), 'M: a marca da formação não vai ao banco', ops[0] && ops[0].itens_vendidos);
    confere(gravacoes.some((g) => g.url.includes('mencoes_resolver_todos') && /sem_op/.test(g.corpo || '')), 'M: encerra o aviso "sem OP"', gravacoes.map((g) => g.url.split('/v1/')[1]));
    if (!ops.length) console.log('DEBUG M', (await texto(page, '.acn-nop-erro, .acn-aviso')).slice(0, 400));
    await page.screenshot({ path: path.join(FOTOS, 'onda1-M-criadas.png') });
  });

  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
