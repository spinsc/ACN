// A pausa da OP na tela (07/12/2026), com OPs INVENTADAS e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pausa_op.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30' };
const LIVRE = { ...base, id: 'aaaaaaaa-1111-4000-8000-000000000001', opl: 'A9911.2612', pausa_comercial_em: null };
const PARADA = { ...base, id: 'bbbbbbbb-1111-4000-8000-000000000002', opl: 'A9912.2612', pausa_comercial_em: '2026-12-05T12:00:00Z', pausa_comercial_motivo: 'aguardando o cliente', pausa_comercial_por: 'ZZTESTE Comercial' };

const simular = (url) => {
  if (!url.includes('/rest/v1/oples')) return null;
  const uma = url.includes('limit=1') || url.includes('opl=eq.') || url.includes('id=eq.');
  const qual = [LIVRE, PARADA].filter(o => url.includes(o.id) || url.includes(o.opl) || url.includes(o.opl.toLowerCase()));
  if (url.includes('pausa_comercial_em=not.is.null')) return { body: qual.filter(o => o.pausa_comercial_em) };
  if (qual.length === 1 && uma) return { body: url.includes('limit=1') ? qual[0] : [qual[0]] };
  if (qual.length) return { body: qual };
  if (url.includes('status_geral=')) return { body: url.includes('Em%20Espera%20PCP') || url.includes('Em Espera PCP') ? [LIVRE, PARADA] : [] };
  return { body: [] };
};
const escritaSimulada = (url) => (url.includes('/rpc/op_pausar') || url.includes('/rpc/op_retomar') ? { body: 1 } : { status: 201, body: [] });

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9911.2612') && document.body.innerText.includes('A9912.2612'), { timeout: 60000 });
    await espera(1200);
    const selos = await page.evaluate(() => [...document.querySelectorAll('[data-teste="selo-pausada"]')].map(s => s.closest('tr, .acn-cartao, div').innerText.replace(/\s+/g, ' ').slice(0, 60)));
    confere(selos.length === 1 && selos[0].includes('A9912'), 'só a OP pausada leva o selo na fila', selos);
    await page.screenshot({ path: path.join(FOTOS, 'pausa-1-fila.png') });

    const abrirOp = async (numero) => {
      await page.evaluate((n) => [...document.querySelectorAll('.acn-ats-link')].find(x => x.innerText.trim() === n).click(), numero);
      await page.waitForSelector('.acn-jop > .acn-modal-cab', { timeout: 30000 }); await espera(1500);
    };
    const botoesDoCabecalho = () => page.evaluate(() => [...document.querySelectorAll('.acn-jop .acn-vn-janela-botoes button')].map(b => b.innerText.trim()));

    // 1. OP andando: botão Pausar, justificativa obrigatória
    await abrirOp('A9911.2612');
    confere((await botoesDoCabecalho()).includes('Pausar'), 'a OP andando tem o botão Pausar', await botoesDoCabecalho());
    await page.evaluate(() => [...document.querySelectorAll('.acn-jop .acn-vn-janela-botoes button')].find(b => b.innerText.trim() === 'Pausar').click());
    await page.waitForSelector('[data-teste="pausar-op"] textarea', { timeout: 20000 }); await espera(1000);
    const confirmarBtn = () => page.evaluate(() => { const b = [...document.querySelectorAll('[data-teste="pausar-op"] .acn-modal-rodape button')].find(b => /^Pausar/.test(b.innerText.trim())); return { texto: b.innerText.trim(), desligado: b.disabled }; });
    confere((await confirmarBtn()).desligado, 'sem justificativa o botão fica desligado');
    await page.type('[data-teste="pausar-op"] textarea', 'aguardando resposta do cliente');
    confere(!(await confirmarBtn()).desligado, 'com justificativa o botão liga', await confirmarBtn());
    await page.screenshot({ path: path.join(FOTOS, 'pausa-2-janela.png') });
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="pausar-op"] .acn-modal-rodape button')].find(b => /^Pausar/.test(b.innerText.trim())).click()); await espera(2500);
    const rpc = gravacoes.find(g => g.url.includes('/rpc/op_pausar'));
    const corpo = rpc ? JSON.parse(rpc.corpo) : {};
    confere(JSON.stringify(corpo) === JSON.stringify({ p_ids: [LIVRE.id], p_motivo: 'aguardando resposta do cliente' }), 'pede ao banco com a OP e a justificativa', corpo);
    const menc = gravacoes.find(g => g.url.includes('/rest/v1/mencoes'));
    const linhas = menc ? [].concat(JSON.parse(menc.corpo)) : [];
    confere(linhas.length > 0 && linhas.every(l => l.aba_destino === 'pcp' && l.texto_trecho.includes('aguardando resposta do cliente')), 'avisa o setor que está com a OP (PCP)', linhas.map(l => [l.mencionado_nome, l.aba_destino]));

    // 2. OP pausada: faixa com Retomar e sem o botão Pausar
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9912.2612'), { timeout: 60000 }); await espera(1200);
    await abrirOp('A9912.2612');
    const faixa = await page.evaluate(() => (document.querySelector('[data-teste="faixa-op-pausada"]') || {}).innerText || '');
    confere(faixa.includes('OP PAUSADA pelo Comercial') && faixa.includes('aguardando o cliente') && faixa.includes('Retomar OP'), 'a OP pausada mostra a faixa com a justificativa e o Retomar', faixa);
    confere(!(await botoesDoCabecalho()).includes('Pausar'), 'pausada não mostra Pausar de novo');
    await page.screenshot({ path: path.join(FOTOS, 'pausa-3-op.png') });
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="faixa-op-pausada"] button')].find(b => b.innerText.includes('Retomar')).click());
    await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
    await page.click('.acn-dialogo-btn.primario'); await espera(2500);
    const ret = gravacoes.find(g => g.url.includes('/rpc/op_retomar'));
    confere(!!ret && JSON.stringify(JSON.parse(ret.corpo)) === JSON.stringify({ p_ids: [PARADA.id] }), 'retomar pede ao banco', ret && ret.corpo);
    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
