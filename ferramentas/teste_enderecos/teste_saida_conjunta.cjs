// A saída conjunta na tela (11/12/2026), com OPs, fretes e grupos INVENTADOS e toda gravação bloqueada:
// 1) Logística › Fretes: os grupos abertos, a coluna "Pronto para sair", o selo do frete e o "Registrar a saída" (pergunta antes e pede ao banco);
//    leitura dos grupos recusada vira faixa vermelha e selo "não conferida", nunca "sem grupo";
// 2) janela da OP: "Sair no mesmo dia com outras OPs" (a OP vem marcada e travada, pede ao banco as OPs escolhidas) e a faixa da OP que já está num grupo;
// 3) Almoxarifado: a OP FOB do grupo embala e fica esperando o grupo (a etapa não muda, não abre frete e avisa o banco depois de gravar),
//    a já embalada não mostra EMBALAR e a que ficou sem o aviso mostra "CONCLUIR NA SAÍDA CONJUNTA".
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_saida_conjunta.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const objeto = (headers) => /vnd\.pgrst\.object/.test((headers || {}).accept || '');
const corpoDe = (r) => { try { return JSON.parse(r.postData() || '{}'); } catch (e) { return {}; } };
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);

// ── os dados inventados ──
const opBase = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox',
  status_almox: null, frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };
const OP_A = { ...opBase, id: uuid(11), opl: 'A9921.2612', opl_norm: 'a9921.2612', status_geral: 'Aguardando Cotacao Frete', status_almox: 'Kit OK', saida_conjunta_id: uuid(101) };
const OP_B = { ...opBase, id: uuid(12), opl: 'A9922.2612', opl_norm: 'a9922.2612', frete_responsavel: 'FOB', status_almox: 'Kit OK', saida_conjunta_id: uuid(101), saida_conjunta_pronta_em: '2026-12-11T12:00:00Z' };
const OP_C = { ...opBase, id: uuid(13), opl: 'A9923.2612', opl_norm: 'a9923.2612', status_geral: 'Aguardando Cotacao Frete', status_almox: 'Kit OK', saida_conjunta_id: uuid(102) };
const OP_D = { ...opBase, id: uuid(14), opl: 'A9924.2612', opl_norm: 'a9924.2612', frete_responsavel: 'FOB', saida_conjunta_id: uuid(102) };        // FOB, ainda não embalada
const OP_E = { ...opBase, id: uuid(15), opl: 'A9925.2612', opl_norm: 'a9925.2612', frete_responsavel: 'FOB', status_almox: 'Kit OK', saida_conjunta_id: uuid(102) };   // embalada, sem o aviso ao grupo
const OP_X = { ...opBase, id: uuid(16), opl: 'A9926.2612', opl_norm: 'a9926.2612' };                                                                        // sem grupo
const OP_Y = { ...opBase, id: uuid(17), opl: 'A9927.2612', opl_norm: 'a9927.2612', cliente_nome: 'ZZTESTE Outro', destino_cidade: 'Lages' };
const OPS = [OP_A, OP_B, OP_C, OP_D, OP_E, OP_X, OP_Y];

const frete = (n, extra) => ({ id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete ' + n, origem: 'Palhoça/SC', destino: 'Tubarão/SC', data_prevista: '2026-12-20', data_coleta: null,
  data_entrega: null, transportadora: null, valor_frete: null, vencedora_id: null, vinculo_tipo: 'op_os', vinculo_id: null, vinculo_desc: null, quantidade_volumes: 1, peso_total: 10,
  medida_altura: 30, medida_largura: 30, medida_comprimento: 30, criado_em: '2026-12-10T12:00:00Z', criado_por_nome: 'ZZTESTE', grupo_envio_id: null, ...extra });
const FRETE_A = frete(51, { descricao: 'OP A9921.2612 — ZZTESTE', status: 'Pronto para Sair', transportadora: 'ZZTESTE Transp', vinculo_id: OP_A.id });
const FRETE_C = frete(52, { descricao: 'OP A9923.2612 — ZZTESTE', status: 'Cotação', vinculo_id: OP_C.id });

const membro = (op, estado, fretes = []) => ({ id: op.id, opl: op.opl, cliente_nome: op.cliente_nome, status_geral: op.status_geral, frete_responsavel: op.frete_responsavel,
  destino_cidade: op.destino_cidade, destino_uf: op.destino_uf, pronta_em: op.saida_conjunta_pronta_em, no_grupo: true, pausa_motivo: null, excluida: false, estado, fretes });
const grupo = (n, numero, membros) => ({ id: uuid(n), numero, situacao: 'aberta', observacao: null, criado_em: '2026-12-11T10:00:00Z', criado_por: 'ZZTESTE Comercial', saiu_em: null, saiu_por: null,
  desfeita_em: null, desfeita_por: null, desfeita_motivo: null, historico: [], atualizado_em: '2026-12-11T10:00:00Z', membros });
const G1 = grupo(101, 'SC-00007', [membro(OP_A, 'pronta', [{ id: FRETE_A.id, status: 'Pronto para Sair', transportadora: 'ZZTESTE Transp' }]), membro(OP_B, 'pronta')]);
const G2 = grupo(102, 'SC-00008', [membro(OP_C, 'falta_frete', [{ id: FRETE_C.id, status: 'Cotação', transportadora: null }]), membro(OP_D, 'falta_embalar'), membro(OP_E, 'falta_embalar')]);
const GRUPOS = [G1, G2];

let recusarGrupos = false;
let opsDoAlmox = [];
const simular = (url, r) => {
  if (/\/rpc\/op_saidas_conjuntas_ler/.test(url)) {
    if (recusarGrupos) return { status: 500, body: { message: 'falha simulada' } };
    const c = corpoDe(r);
    if (c.p_ids) return { body: GRUPOS.filter(g => c.p_ids.includes(g.id)) };
    if (c.p_op) return { body: GRUPOS.filter(g => g.membros.some(m => m.id === c.p_op)) };
    return { body: GRUPOS };
  }
  if (/\/rpc\/op_saida_conjunta_candidatas/.test(url)) return { body: [OP_X, OP_Y].map(o => ({ id: o.id, opl: o.opl, cliente_nome: o.cliente_nome, status_geral: o.status_geral, frete_responsavel: o.frete_responsavel, destino_cidade: o.destino_cidade, destino_uf: o.destino_uf, tipo_projeto: o.tipo_projeto, fluxo_entrega: o.fluxo_entrega })) };
  if (/\/rest\/v1\/pcp_fretes\?/.test(url)) return { body: [FRETE_A, FRETE_C] };
  if (/\/rest\/v1\/(pcp_fretes_valores|pcp_cotacoes_fretes|pcp_cotacoes_fretes_valores|pcp_aprovacoes_fretes|pcp_aprovacoes_fretes_valores)\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /status_compra=eq\.Comprado/.test(url)) return { body: [] };
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const um = OPS.filter(o => url.includes(o.id) || url.includes(o.opl) || url.includes(o.opl_norm));
    if (um.length) return { body: objeto(r.headers()) ? um[0] : um };
    if (opsDoAlmox.length) return { body: objeto(r.headers()) ? opsDoAlmox[0] : opsDoAlmox };
    return { body: objeto(r.headers()) ? null : [] };
  }
  if (/\/rest\/v1\/(op_remessas|op_remessa_complementos|opl_anexos)\?/.test(url)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(url)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rpc\/op_saida_conjunta_registrar/.test(url)) return { body: { numero: 'SC-00007', saiu: true } };
  if (/\/rpc\/op_saida_conjunta_criar/.test(url)) return { body: { id: uuid(103), numero: 'SC-00009' } };
  if (/\/rpc\/op_saida_conjunta_embalada/.test(url)) return { body: { numero: 'SC-00008', saiu: false, pendentes: 'A9923.2612', liberadas: [] } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) { const linha = { id: OP_D.id }; return { status: metodo === 'POST' ? 201 : 200, body: objeto(headers) ? linha : [linha] }; }
  return null;
};

async function logistica() {
  console.log('1) Logística › Fretes');
  const t = await abrir({ largura: 1600, altura: 950, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="saidas-conjuntas"]', { timeout: 40000 }); await espera(1500);
    const q = await page.evaluate(() => ({
      grupos: [...document.querySelectorAll('[data-teste="saidas-conjuntas"] [data-grupo]')].map(g => ({ n: g.getAttribute('data-grupo'), pronto: g.classList.contains('pronto'), texto: g.innerText.replace(/\s+/g, ' '),
        registrar: (() => { const b = [...g.querySelectorAll('button')].find(x => x.innerText.includes('Registrar')); return b ? !b.disabled : null; })() })),
      colunas: [...document.querySelectorAll('.acn-fre-col')].map(c => ({ id: c.getAttribute('data-coluna'), cards: [...c.querySelectorAll('.acn-fre-card')].map(k => k.innerText.replace(/\s+/g, ' ')) })),
    }));
    const g1 = q.grupos.find(g => g.n === 'SC-00007'), g2 = q.grupos.find(g => g.n === 'SC-00008');
    confere('os dois grupos abertos aparecem acima do quadro', !!g1 && !!g2, q.grupos);
    confere('o grupo pronto fica destacado e o botão de registrar liga', g1 && g1.pronto && g1.registrar === true, g1);
    confere('o grupo com OP faltando não registra e diz o que falta', g2 && !g2.pronto && g2.registrar === false && g2.texto.includes('A9923.2612') && g2.texto.includes('0 de 3'), g2);
    confere('a coluna "Pronto para sair" entra entre a aprovação e o trânsito', q.colunas.map(c => c.id).join(',') === 'cotacao,aprovacao,pronto,transito,entregue', q.colunas.map(c => c.id));
    const pronto = (q.colunas.find(c => c.id === 'pronto') || { cards: [] }).cards;
    confere('o frete da OP do grupo pronto está nela, com o selo vermelho de registrar', pronto.length === 1 && pronto[0].includes('Grupo SC-00007 pronto'), pronto);
    const cot = (q.colunas.find(c => c.id === 'cotacao') || { cards: [] }).cards.find(c => c.includes('A9923'));
    confere('o frete do grupo que espera mostra o grupo', !!cot && cot.includes('SC-00008'), cot);
    await page.screenshot({ path: path.join(FOTOS, 'saida-conjunta-1-logistica.png') });

    gravacoes.length = 0;
    await clicar(page, '[data-grupo="SC-00007"]', 'Registrar a saída');
    await page.waitForSelector('.acn-dialogo', { timeout: 15000 });
    const pergunta = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText);
    confere('pergunta antes, com as OPs que saem juntas', pergunta.includes('SC-00007') && pergunta.includes('A9921.2612') && pergunta.includes('A9922.2612'), pergunta);
    confere('nada é gravado antes de confirmar', gravacoes.length === 0, gravacoes.map(g => g.url));
    await page.click('.acn-dialogo-btn.primario'); await espera(2500);
    const reg = gravacoes.find(g => /\/rpc\/op_saida_conjunta_registrar/.test(g.url));
    confere('registra pelo banco, com o grupo', !!reg && JSON.stringify(JSON.parse(reg.corpo)) === JSON.stringify({ p_grupo: G1.id }), reg && reg.corpo);
    confere('a tela não muda frete nem OP por conta própria', !gravacoes.some(g => /\/rest\/v1\/(pcp_fretes|oples)\?/.test(g.url)), gravacoes.map(g => g.metodo + ' ' + g.url));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  console.log('1b) Logística com a leitura dos grupos recusada');
  recusarGrupos = true;
  const t2 = await abrir({ largura: 1600, altura: 950, simular, escritaSimulada });
  try {
    await t2.page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' }); await esperarSistema(t2.page);
    await t2.page.waitForSelector('[data-teste="saidas-conjuntas"]', { timeout: 40000 }); await espera(1500);
    const r = await t2.page.evaluate(() => ({ faixa: document.querySelector('[data-teste="saidas-conjuntas"]').innerText, cards: [...document.querySelectorAll('.acn-fre-card')].map(k => k.innerText.replace(/\s+/g, ' ')) }));
    confere('a faixa vermelha diz que não leu os grupos', r.faixa.includes('Não foi possível ler as saídas conjuntas'), r.faixa);
    // o frete pronto para sair é o que depende do grupo para sair: sem a leitura, ele avisa; o frete em cotação não precisa, porque confirmar a transportadora relê o grupo no banco
    const pronto = r.cards.find(c => c.includes('A9921')), cotando = r.cards.find(c => c.includes('A9923'));
    confere('o frete pronto para sair mostra "não conferida", nunca "sem grupo"', !!pronto && pronto.includes('Saída conjunta não conferida'), r.cards);
    confere('o frete em cotação não mostra grupo nenhum (nem inventa que não tem)', !!cotando && !cotando.includes('SC-0'), cotando);
  } finally { await t2.browser.close(); recusarGrupos = false; }
}

async function janelaDaOp() {
  console.log('2) Janela da OP');
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/op/A9926.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-opl[role="dialog"] button[aria-label="Mais ações da OP"]', { timeout: 40000 }); await espera(1200);
    await page.evaluate(() => document.querySelector('.acn-opl[role="dialog"] button[aria-label="Mais ações da OP"]').click());
    await page.waitForSelector('.acn-menu [role="menuitem"]', { timeout: 8000 });
    const tem = await page.evaluate(() => { const i = [...document.querySelectorAll('.acn-menu [role="menuitem"]')].find(b => b.innerText.trim() === 'Sair no mesmo dia com outras OPs'); if (i) i.click(); return !!i; });
    confere('o menu da OP de envio tem "Sair no mesmo dia com outras OPs"', tem);
    await page.waitForSelector('[data-teste="janela-saida-conjunta"] [data-candidata]', { timeout: 15000 }); await espera(600);
    const linhas = await page.evaluate(() => [...document.querySelectorAll('[data-teste="janela-saida-conjunta"] [data-candidata]')].map(tr => { const c = tr.querySelector('input'); return { op: tr.getAttribute('data-candidata'), marcada: c.checked, travada: c.disabled }; }));
    const esta = linhas.find(l => l.op === 'A9926.2612');
    confere('a própria OP vem marcada e travada', esta && esta.marcada && esta.travada, linhas);
    const botao = () => page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="janela-saida-conjunta"] .acn-modal-rodape button')].find(x => x.innerText.includes('Sair no mesmo dia')); return b ? { texto: b.innerText.trim(), desligado: b.disabled } : null; });
    confere('com uma OP só o botão fica desligado', (await botao()).desligado, await botao());
    await page.evaluate(() => document.querySelector('[data-teste="janela-saida-conjunta"] [data-candidata="A9927.2612"] input').click()); await espera(400);
    const texto = await page.evaluate(() => document.querySelector('[data-teste="janela-saida-conjunta"]').innerText);
    confere('avisa que os clientes ou destinos são diferentes', /clientes diferentes|destinos diferentes/.test(texto), texto.slice(0, 400));
    confere('com duas o botão liga e diz quantas', !(await botao()).desligado && (await botao()).texto.includes('2 OPs'), await botao());
    await page.screenshot({ path: path.join(FOTOS, 'saida-conjunta-2-pedir.png') });
    gravacoes.length = 0;
    await clicar(page, '[data-teste="janela-saida-conjunta"] .acn-modal-rodape', 'Sair no mesmo dia'); await espera(2500);
    const criar = gravacoes.find(g => /\/rpc\/op_saida_conjunta_criar/.test(g.url));
    const corpo = criar ? JSON.parse(criar.corpo) : {};
    confere('pede ao banco as duas OPs', !!criar && JSON.stringify([...corpo.p_ops].sort()) === JSON.stringify([OP_X.id, OP_Y.id].sort()), criar && criar.corpo);
    confere('só o banco grava (nada direto na OP)', !gravacoes.some(g => /\/rest\/v1\/oples\?/.test(g.url)), gravacoes.map(g => g.url));
  } finally { await browser.close(); }

  console.log('2b) Janela da OP que já está num grupo');
  const t2 = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    await t2.page.goto(BASE + '#/op/A9924.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(t2.page);
    await t2.page.waitForSelector('[data-teste="faixa-saida-conjunta"]', { timeout: 40000 }); await espera(800);
    const faixa = await t2.page.evaluate(() => document.querySelector('[data-teste="faixa-saida-conjunta"]').innerText);
    confere('a faixa diz o grupo e com quem a OP sai', faixa.includes('SC-00008') && faixa.includes('A9923.2612'), faixa);
    await t2.page.screenshot({ path: path.join(FOTOS, 'saida-conjunta-3-faixa.png') });
    await t2.page.evaluate(() => [...document.querySelectorAll('[data-teste="faixa-saida-conjunta"] button')].find(b => b.innerText.includes('Ver a saída conjunta')).click());
    await t2.page.waitForSelector('[data-teste="janela-saida-conjunta"]', { timeout: 15000 }); await espera(800);
    const jan = await t2.page.evaluate(() => document.querySelector('[data-teste="janela-saida-conjunta"]').innerText);
    confere('a janela do grupo mostra as três OPs e o que falta', ['A9923.2612', 'A9924.2612', 'A9925.2612'].every(n => jan.includes(n)) && jan.includes('Desfazer o grupo'), jan.slice(0, 500));
    confere('sem erro de página', t2.falhasDePagina.length === 0, t2.falhasDePagina);
  } finally { await t2.browser.close(); }
}

async function almoxarifado() {
  console.log('3) Almoxarifado');
  opsDoAlmox = [OP_D, OP_E, OP_B];
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    const linhas = await page.evaluate(() => Object.fromEntries(['A9922.2612', 'A9924.2612', 'A9925.2612'].map(n => {
      const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(n));
      return [n, tr ? { texto: tr.innerText.replace(/\s+/g, ' '), botoes: [...tr.querySelectorAll('button')].map(b => b.innerText.trim()) } : null];
    })));
    confere('a OP do grupo leva o selo SAI JUNTO na fila', ['A9922.2612', 'A9924.2612'].every(n => linhas[n] && linhas[n].texto.includes('SAI JUNTO') || (linhas[n] && linhas[n].texto.includes('SAI COM O GRUPO'))), linhas);
    confere('a já embalada diz que espera o grupo e não mostra EMBALAR', linhas['A9922.2612'] && linhas['A9922.2612'].texto.includes('Embalada, espera o grupo') && !linhas['A9922.2612'].botoes.some(b => b.includes('EMBALAR')), linhas['A9922.2612']);
    confere('a embalada sem o aviso ao grupo mostra CONCLUIR NA SAÍDA CONJUNTA', linhas['A9925.2612'] && linhas['A9925.2612'].botoes.includes('CONCLUIR NA SAÍDA CONJUNTA'), linhas['A9925.2612']);
    gravacoes.length = 0;
    await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes('A9925.2612')); [...tr.querySelectorAll('button')].find(b => b.innerText.includes('CONCLUIR NA SAÍDA')).click(); });
    await espera(2000);
    const emb = gravacoes.find(g => /\/rpc\/op_saida_conjunta_embalada/.test(g.url));
    confere('o "Concluir" só avisa o banco, com a OP', !!emb && JSON.parse(emb.corpo).p_op === OP_E.id && gravacoes.length === 1, gravacoes.map(g => g.url));

    // embalar a OP FOB do grupo: a etapa não muda, não abre frete, o banco é avisado DEPOIS
    gravacoes.length = 0;
    const abriu = await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes('A9924.2612')); const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.includes('EMBALAR')); if (b) b.click(); return !!b; });
    confere('a OP do grupo que falta embalar tem EMBALAR', abriu);
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    const jan = await page.evaluate(() => ({ texto: document.querySelector('.acn-alm-emb').innerText, botoes: [...document.querySelectorAll('.acn-alm-emb .acn-modal-rodape button')].map(b => b.innerText.trim()) }));
    confere('a janela avisa a saída conjunta e que a FOB espera o grupo', jan.texto.includes('Saída conjunta:') && jan.texto.includes('fica embalada esperando o grupo') && !jan.texto.includes('vai direto para a liberação') && jan.texto.toUpperCase().includes('EMBALAGEM (ESPERA A SAÍDA CONJUNTA)'), jan.texto.slice(0, 600));
    confere('o botão diz que espera a saída conjunta', jan.botoes.some(b => b.includes('Finalizar (espera a saída conjunta)')), jan.botoes);
    await page.screenshot({ path: path.join(FOTOS, 'saida-conjunta-4-embalar.png') });
    const campos = await page.$$('.acn-alm-emb input:not([type=file]):not([readonly])');
    for (const c of campos) {
      const rot = await c.evaluate(e => (e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.closest('.form-group, label, div')?.innerText || '').toLowerCase());
      if (/peso|altura|largura|comprimento/.test(rot) && !(await c.evaluate(e => e.value))) await c.type('10');
    }
    const serial = await page.$('#alm-seriais');
    if (serial) await serial.type('ZZSERIAL1'); else { const area = await page.$('.acn-alm-emb textarea'); if (area) await area.type('ZZSERIAL1'); }
    await limparAlertas(page);
    await clicar(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(4000);
    const patch = gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url)).map(g => JSON.parse(g.corpo));
    const iPatch = gravacoes.findIndex(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url));
    const iEmb = gravacoes.findIndex(g => /\/rpc\/op_saida_conjunta_embalada/.test(g.url));
    confere('a OP fecha o kit e fica na etapa em que estava (quem a solta é o banco)', patch.length > 0 && patch.every(p => p.status_geral === undefined || p.status_geral === 'Aguardando Almox') && patch.some(p => p.status_almox === 'Kit OK'), patch);
    confere('não abre pedido de frete', !gravacoes.some(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url)), gravacoes.map(g => g.metodo + ' ' + g.url));
    confere('avisa o banco depois de gravar a embalagem', iEmb > iPatch && iPatch >= 0 && JSON.parse(gravacoes[iEmb].corpo).p_op === OP_D.id, `${iPatch}/${iEmb} ` + JSON.stringify(await lerAlertas(page)));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); opsDoAlmox = []; }
}

(async () => {
  try {
    const so = process.env.SO || '';
    if (!so || so.includes('1')) await logistica();
    if (!so || so.includes('2')) await janelaDaOp();
    if (!so || so.includes('3')) await almoxarifado();
  } catch (e) { falhas++; console.log('ERRO', e.message); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
