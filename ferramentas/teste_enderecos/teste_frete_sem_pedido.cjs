// A faixa "OP esperando frete sem pedido aberto" (sobra do item 0.4, 16/12/2026) no Almoxarifado e no Telecom, com tudo INVENTADO e toda gravação bloqueada:
//   A. aparece a OP sem pedido e a de pedido cancelado; a que tem pedido vivo não; frete do cliente e remessa não ganham botão; o Rádio não aparece no Almoxarifado
//   B. a pergunta diz o que vai; desistir não grava; clique duplo abre um pedido só, com o endereço da OP, e a faixa some
//   C. o pedido que já existe e a OP que mudou de etapa não gravam nada
//   D. gravação recusada: avisa e a faixa fica
//   E. leitura recusada vira faixa vermelha, nunca "nenhuma"
//   F. o Telecom mostra o dele; celular
// SEM_BANCO=1 BASE=http://localhost:5177/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_frete_sem_pedido.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };

const op = (n, extra) => ({ id: uuid(n), opl: 'A99' + n + '.2612', cliente_nome: 'ZZ CLIENTE ' + n, status_geral: 'Aguardando Cotacao Frete', tipo_projeto: 'Veicular', fluxo_entrega: 'envio_material', itens_vendidos: [],
  veiculo_id: null, data_chegada_pcp: '2026-12-01T12:00:00Z', frete_responsavel: 'CIF', data_prevista_entrega: '2026-12-30', destino_cep: '88701402', destino_cidade: 'Tubarão', destino_uf: 'SC', destino_logradouro: 'Rua ZZ', destino_numero: '10',
  destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000', ...extra });
const SEM = op(41), CANCELADA = op(42), COM = op(43), FOB = op(44, { frete_responsavel: 'FOB' }), REMESSA = op(45), RADIO = op(46, { tipo_projeto: 'Radio' });
const TODAS = [SEM, CANCELADA, COM, FOB, REMESSA, RADIO];
const freteCancelado = { id: uuid(801), vinculo_id: CANCELADA.id, status: 'Cancelado', criado_em: '2026-12-10T10:00:00Z', quantidade_volumes: 2, peso_total: 30, medida_altura: 40, medida_largura: 30, medida_comprimento: 50, observacoes: 'Volume frágil · Cancelado: transportadora errada' };
const freteVivo = { id: uuid(802), vinculo_id: COM.id, status: 'Cotação', criado_em: '2026-12-10T10:00:00Z', observacoes: null };

const estado = { ops: TODAS, fretes: [freteCancelado, freteVivo], falhaLeitura: false, falhaGravar: false, jaTemNaHora: false, statusNaHora: '', pausada: false, postsFrete: [], logs: [] };
const reiniciar = () => Object.assign(estado, { ops: TODAS, fretes: [freteCancelado, freteVivo], falhaLeitura: false, falhaGravar: false, jaTemNaHora: false, statusNaHora: '', postsFrete: [], logs: [] });

const simular = (url, r) => {
  const u = desc(url);
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u)) return { body: estado.pausada ? [{ id: CANCELADA.id, opl: CANCELADA.opl, pausa_comercial_em: '2026-12-15T10:00:00Z', pausa_comercial_motivo: 'ZZ cliente pediu', pausa_comercial_por: 'ZZTESTE' }] : [] };
    if (/select=status_geral(&|$)/.test(u)) { const alvo = estado.ops.find((o) => u.includes(`id=eq.${o.id}`)); const s = alvo ? { status_geral: estado.statusNaHora || alvo.status_geral } : null; return { body: obj ? s : s ? [s] : [] }; }
    if (/status_geral=eq\.Aguardando Cotacao Frete/.test(u)) return estado.falhaLeitura ? { status: 500, body: { message: 'falha simulada' } } : { body: estado.ops };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/pcp_fretes\?/.test(u)) {
    if (/vinculo_id=eq\./.test(u)) return { body: estado.jaTemNaHora ? [{ id: uuid(803) }] : estado.fretes.filter((f) => u.includes(`vinculo_id=eq.${f.vinculo_id}`) && f.status !== 'Cancelado').map((f) => ({ id: f.id })) };
    return { body: estado.fretes };
  }
  if (/\/rest\/v1\/op_remessas\?/.test(u) && /select=opl_id/.test(u)) return { body: u.includes(REMESSA.id) ? [{ opl_id: REMESSA.id }] : [] };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/pcp_fretes/.test(url) && metodo === 'POST') {
    const linhas = JSON.parse(corpo || '[]'); estado.postsFrete.push(...linhas);
    if (estado.falhaGravar) return { status: 500, body: { message: 'falha simulada do frete' } };
    estado.fretes = [...estado.fretes, { id: uuid(810 + estado.postsFrete.length), vinculo_id: linhas[0].vinculo_id, status: 'Cotação', criado_em: '2026-12-16T10:00:00Z' }];
    return { status: 201, body: [{ id: uuid(810) }] };
  }
  if (/\/rest\/v1\/logs_movimentacao_opl/.test(url)) { estado.logs.push(...JSON.parse(corpo || '[]')); return { status: 201, body: [] }; }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

// ── ajudantes ──
const faixas = (page) => page.evaluate(() => [...document.querySelectorAll('[data-teste="frete-sem-pedido"]')].map((d) => ({ texto: d.innerText.replace(/\s+/g, ' ').trim(), botao: !!d.querySelector('button') })));
const corpo = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const faixaDe = async (page, o) => (await faixas(page)).find((f) => f.texto.includes(o.opl));
const clicar = (page, o, vezes = 1) => page.evaluate((opl, n) => { const d = [...document.querySelectorAll('[data-teste="frete-sem-pedido"]')].find((x) => x.innerText.includes(opl)); const b = d && d.querySelector('button'); if (!b || b.disabled) return false; for (let i = 0; i < n; i++) b.click(); return true; }, o.opl, vezes);
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const esperarPergunta = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }).catch(() => {}); await espera(500); };
const confirmarDialogo = async (page) => { await page.evaluate(() => document.querySelector('.acn-dialogo .acn-dialogo-btn:not(.secundario)').click()); await espera(2500); };
const desistirDialogo = async (page) => { await page.evaluate(() => { const b = document.querySelector('.acn-dialogo .acn-dialogo-btn.secundario'); if (b) b.click(); }); await espera(600); };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')).join(' | '));
const abrirTela = async (page, rota = '#/almoxarifado') => { await page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000); };

async function principal() {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    console.log('A) O que aparece');
    await abrirTela(page);
    const f = await faixas(page);
    confere('quatro faixas, na ordem do número', f.length === 4 && ['A9941', 'A9942', 'A9944', 'A9945'].every((n, i) => f[i].texto.includes(n)), f.map((x) => x.texto.slice(0, 20)));
    confere('a sem pedido diz o porquê e tem botão', /não há nenhum pedido de frete: a Logística não vai ver/.test((await faixaDe(page, SEM))?.texto || '') && (await faixaDe(page, SEM)).botao, await faixaDe(page, SEM));
    confere('a cancelada mostra o motivo', /foi cancelado \(transportadora errada\) e não há outro/.test((await faixaDe(page, CANCELADA))?.texto || ''), await faixaDe(page, CANCELADA));
    confere('a que tem pedido vivo não aparece', !(await faixaDe(page, COM)));
    confere('frete do cliente: explica e não tem botão', /por conta do cliente/.test((await faixaDe(page, FOB))?.texto || '') && !(await faixaDe(page, FOB)).botao, await faixaDe(page, FOB));
    confere('remessa: manda à Logística e não tem botão', /remessas/.test((await faixaDe(page, REMESSA))?.texto || '') && !(await faixaDe(page, REMESSA)).botao, await faixaDe(page, REMESSA));
    confere('o Rádio não aparece no Almoxarifado', !(await faixaDe(page, RADIO)));
    await page.screenshot({ path: path.join(FOTOS, 'sem-pedido-1.png') });

    console.log('B) Abrir o pedido');
    await clicar(page, SEM); await esperarPergunta(page);
    const q = await dialogo(page);
    confere('pergunta antes, com o destino e o que falta', /Abrir o pedido de frete da OP A9941\.2612\?/.test(q || '') && /destino Tubarão\/SC/.test(q) && /SEM peso nem medidas/.test(q), q);
    await desistirDialogo(page);
    confere('desistir não grava', estado.postsFrete.length === 0);
    await clicar(page, SEM, 2); await esperarPergunta(page);
    const n = await page.evaluate(() => document.querySelectorAll('.acn-dialogo').length);
    await confirmarDialogo(page);
    const p = estado.postsFrete[0] || {};
    confere('clique duplo: uma pergunta só e um pedido só', n === 1 && estado.postsFrete.length === 1, { n, posts: estado.postsFrete.length });
    confere('o pedido vai ligado à OP, com o endereço e o prazo dela', p.vinculo_tipo === 'op_os' && p.vinculo_id === SEM.id && p.direcao === 'outbound' && p.destino === 'Tubarão / SC' && p.cep_destino === '88701-402'
      && p.destino_endereco === 'Rua ZZ, 10 — Centro — Sala 1' && p.data_prevista === '2026-12-30' && p.peso_total === null && /não ficaram guardados/.test(p.observacoes || ''), p);
    confere('fica no histórico da OP, com quem abriu', estado.logs.length === 1 && /Pedido de frete aberto: a OP esperava cotação sem nenhum pedido/.test(estado.logs[0].evento) && !!estado.logs[0].usuario_nome && estado.logs[0].setor === 'Almoxarifado', estado.logs);
    confere('avisa que abriu e a faixa dela some', /Pedido de frete da OP A9941\.2612 aberto/.test(await avisos(page)) && !(await faixaDe(page, SEM)), await avisos(page));

    console.log('C) Já existe ou mudou de etapa');
    estado.jaTemNaHora = true; const antes = estado.postsFrete.length;
    await clicar(page, CANCELADA); await esperarPergunta(page);
    confere('a cancelada promete o peso do pedido cancelado', /com o peso e as medidas do pedido cancelado/.test((await dialogo(page)) || ''), await dialogo(page));
    await confirmarDialogo(page);
    confere('pedido que já existe: não grava e avisa', estado.postsFrete.length === antes && /já tem pedido de frete aberto/.test(await avisos(page)), await avisos(page));
    estado.jaTemNaHora = false; estado.statusNaHora = 'Faturado';
    await clicar(page, CANCELADA); await esperarPergunta(page); await confirmarDialogo(page);
    confere('OP que mudou de etapa: não grava e avisa', estado.postsFrete.length === antes && /mudou de etapa/.test(await avisos(page)), await avisos(page));

    estado.statusNaHora = ''; estado.pausada = true; const nPausa = estado.postsFrete.length;
    await clicar(page, CANCELADA); await espera(1200);
    const al = await page.evaluate(() => sessionStorage.getItem('__alertas') || '');
    confere('OP pausada pelo Comercial: não pergunta nem grava', !(await dialogo(page)) && estado.postsFrete.length === nPausa && /pausad/i.test(al + (await corpo(page))), al);
    estado.pausada = false;

    console.log('D) Gravação recusada');
    estado.statusNaHora = ''; estado.falhaGravar = true;
    await clicar(page, CANCELADA); await esperarPergunta(page); await confirmarDialogo(page);
    const ult = estado.postsFrete[estado.postsFrete.length - 1] || {};
    confere('tentou com o peso, as medidas e sem o recado de cancelamento', ult.peso_total === 30 && ult.quantidade_volumes === 2 && ult.medida_comprimento === 50 && ult.observacoes === 'Volume frágil', ult);
    confere('avisa a falha, a faixa fica e nada vai ao histórico', /Não foi possível abrir o pedido de frete da OP A9942/.test(await avisos(page)) && !!(await faixaDe(page, CANCELADA)) && estado.logs.length === 1, await avisos(page));

    console.log('E) Leitura recusada');
    reiniciar(); estado.falhaLeitura = true;
    await abrirTela(page);
    confere('faixa vermelha dizendo que não conferiu', /Não foi possível conferir se há OP esperando frete sem pedido aberto/.test(await corpo(page)) && (await faixas(page)).length === 0, (await faixas(page)));

    console.log('F) Telecom e celular');
    reiniciar();
    await abrirTela(page, '#/telecom/separacao');
    await page.waitForSelector('[data-teste="frete-sem-pedido"]', { timeout: 20000 }).catch(() => {});   // a primeira visita ainda baixa a tela
    const tf = await faixas(page);
    confere('no Telecom aparece só o Rádio', tf.length === 1 && tf[0].texto.includes(RADIO.opl), tf.map((x) => x.texto.slice(0, 20)));
    await page.setViewport({ width: 390, height: 800 });
    await abrirTela(page);
    const larg = await page.evaluate(() => [...document.querySelectorAll('[data-teste="frete-sem-pedido"] button, [data-teste="frete-sem-pedido"]')].every((e) => { const r = e.getBoundingClientRect(); return r.right <= window.innerWidth + 1 && r.left >= -1; }));
    confere('no celular a faixa e o botão cabem na largura', larg && (await faixas(page)).length === 4);
    await page.screenshot({ path: path.join(FOTOS, 'sem-pedido-celular.png') });
  } finally {
    await browser.close();
  }
  console.log(`\n${ok} conferências ok, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(2); });
