// PCP 0.6 (23/12/2026): marcar uma etapa de pendência ("Liberar pendência para a produção") pela função do banco `op_pendencia_marcar`, sem regravar a coluna inteira.
// Tudo inventado (SEM_BANCO=1) e gravações barradas; o corpo do que SERIA enviado é lido da requisição.
//   A. o clique chama a função com a OP, a pendência, a etapa e o nome; NÃO faz PATCH em `oples`; grava a linha no histórico da OP
//   B. a etapa que já estava marcada (outra pessoa chegou antes): aviso dizendo quem, nenhuma linha de histórico nova
//   C. o banco recusa: aviso vermelho com o motivo, nada no histórico
//   D. resposta que não é a do banco: nada vale como registrado
//   E. clique duplo: uma chamada só
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pendencia_marcar.cjs [pasta das fotos]    (SO=A,B,C,D,E)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const op = (n, extra) => ({ id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, modelo: 'ZZ MODELO', chassi: null, placa: null, status_geral: 'Aguardando Almox', status_almox: null,
  pendencias_kit: {}, quantidade: 1, fluxo_entrega: 'adaptacao_matriz', tipo_projeto: 'Adaptação', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], envio_partes: null, ...extra });

// uma OP com a compra já recebida: falta só o PCP liberar (o botão aparece)
const OP1 = op(51);
const PEDIDO = uuid(61);
const COMPRA = { id: PEDIDO, vinculo_id: OP1.id, vinculo_tipo: 'op', numero_pedido: 'PC-ZZ61', numero_oc: 'OC-ZZ-61', descricao_material: 'ZZ material 61', status_compra: 'Recebido',
  data_prevista_recebimento: null, data_recebimento_real: dia(-1), data_conclusao: dia(-1), fornecedor: 'FORNECEDOR ZZ', vencedoras: null, vencedora_id: null, tem_divergencia: false };
const MARCA = { por: 'ZZTESTE', em: '2026-12-23T16:00:00.000Z' };

const estado = { rpc: null };   // o que a função do banco responde em cada cena
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/[?&]id=in\./.test(url)) return { body: [OP1] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /vinculo_id=not\.is\.null/.test(url)) return { body: [COMPRA] };
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/rpc\/op_pendencia_marcar/.test(url)) {
    const r = estado.rpc();
    if (r.body && r.body.ok === true) OP1.pendencias_kit = r.body.pendencias_kit;   // o "banco" simulado guarda o que a função devolveu: a próxima leitura da lista já traz a marca
    return r;
  }
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};
const chamadas = (g) => g.filter((x) => /\/rest\/v1\/rpc\/op_pendencia_marcar/.test(x.url));
const historico = (g) => g.filter((x) => /\/rest\/v1\/logs_movimentacao_opl(\?|$)/.test(x.url) && x.metodo === 'POST');
const patchesNaOp = (g) => g.filter((x) => /\/rest\/v1\/oples\?/.test(x.url) && x.metodo === 'PATCH');
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')));
const botaoLiberar = (page) => page.evaluate(() => !![...document.querySelectorAll('#pcp-bloco-pendencias button')].find((b) => /^Liberar pendência para a produção$/.test(b.innerText.trim())));
const clicarLiberar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('#pcp-bloco-pendencias button')].find((x) => /^Liberar pendência para a produção$/.test(x.innerText.trim())); b?.click(); return !!b; });
const responder = async (page, sim) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await page.evaluate((s) => document.querySelector('.acn-dialogo-btn' + (s ? ':not(.secundario)' : '.secundario'))?.click(), sim); await espera(1500); };
const semErros = (f) => confere('sem erro de página', !f.filter((e) => !/status of 4\d\d|status of 5\d\d/.test(String(e))).length, f);

async function abrirNoPcp() {
  OP1.pendencias_kit = {};
  const amb = await abrir({ simular, escritaSimulada, largura: 1500 });
  await amb.page.goto(BASE + '#/pcp/pendencias', { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('#pcp-bloco-pendencias .acn-alm-pend'), { timeout: 30000 });
  await espera(800);
  return amb;
}

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) o clique chama a função do banco e deixa o histórico');
    estado.rpc = () => ({ body: { ok: true, ja_marcada: false, marca: MARCA, pendencias_kit: { [PEDIDO]: { liberado: MARCA } }, opl: OP1.opl } });
    const t = await abrirNoPcp(); const { page } = t;
    confere('o botão está lá', await botaoLiberar(page));
    await clicarLiberar(page); await responder(page, true);
    const c = chamadas(t.gravacoes);
    confere('chamou a função UMA vez', c.length === 1, c.length);
    const corpo = JSON.parse(c[0]?.corpo || '{}');
    confere('com a OP, a pendência, a etapa e o nome de quem clicou', corpo.p_op === OP1.id && corpo.p_pendencia === PEDIDO && corpo.p_etapa === 'liberado' && corpo.p_por === 'ZZTESTE', corpo);
    confere('NÃO regrava a coluna da OP por fora da função (nenhum PATCH em oples)', patchesNaOp(t.gravacoes).length === 0, patchesNaOp(t.gravacoes).map((g) => g.corpo));
    const h = historico(t.gravacoes);
    const linha = JSON.parse(h[0]?.corpo || '[]')[0] || {};
    confere('grava a linha no histórico da OP, no nome do PCP', h.length === 1 && linha.setor === 'PCP' && /PCP liberou a pendência "ZZ material 61 \(Compras\)|PCP liberou a pendência/.test(linha.evento || '') && linha.opl_id === OP1.id, linha);
    confere('sem aviso de falha', !(await avisos(page)).some((a) => /Não foi possível|já tinha sido/.test(a)), await avisos(page));
    confere('a tela passa a mostrar a etapa como feita (o botão some)', !(await botaoLiberar(page)));
    await page.screenshot({ path: path.join(FOTOS, 'pendencia_marcar_a.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('B')) {
    console.log('\nB) a etapa já estava marcada por outra pessoa');
    estado.rpc = () => ({ body: { ok: true, ja_marcada: true, marca: { por: 'ZZ Bia do PCP', em: '2026-12-23T15:00:00.000Z' }, pendencias_kit: { [PEDIDO]: { liberado: { por: 'ZZ Bia do PCP', em: '2026-12-23T15:00:00.000Z' } } }, opl: OP1.opl } });
    const t = await abrirNoPcp(); const { page } = t;
    await clicarLiberar(page); await responder(page, true);
    const a = await avisos(page);
    confere('o aviso diz quem registrou antes', a.some((x) => /Esta etapa já tinha sido registrada por ZZ Bia do PCP\. Nada mudou\./.test(x)), a);
    confere('NENHUMA linha nova no histórico (já tinha a da outra pessoa)', historico(t.gravacoes).length === 0, historico(t.gravacoes).length);
    confere('a tela passa a mostrar a etapa como feita (o botão some)', !(await botaoLiberar(page)));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) o banco recusa');
    estado.rpc = () => ({ status: 400, body: { code: 'PM003', message: 'A OP não foi encontrada: atualize a tela.', details: null, hint: null } });
    const t = await abrirNoPcp(); const { page } = t;
    await clicarLiberar(page); await responder(page, true);
    const a = await avisos(page);
    confere('aviso vermelho com o motivo do banco', a.some((x) => /Não foi possível registrar: .*A OP não foi encontrada: atualize a tela\./.test(x)), a);
    confere('nenhuma linha no histórico', historico(t.gravacoes).length === 0);
    confere('o botão continua lá (nada foi registrado)', await botaoLiberar(page));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('D')) {
    console.log('\nD) resposta que não é a do banco');
    estado.rpc = () => ({ body: [] });
    const t = await abrirNoPcp(); const { page } = t;
    await clicarLiberar(page); await responder(page, true);
    const a = await avisos(page);
    confere('nada vale como registrado: aviso "o banco não respondeu o que era esperado"', a.some((x) => /Não foi possível registrar: O banco não respondeu o que era esperado/.test(x)), a);
    confere('nenhuma linha no histórico', historico(t.gravacoes).length === 0);
    confere('o botão continua lá', await botaoLiberar(page));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('E')) {
    console.log('\nE) clique duplo: uma chamada só');
    estado.rpc = () => ({ body: { ok: true, ja_marcada: false, marca: MARCA, pendencias_kit: { [PEDIDO]: { liberado: MARCA } }, opl: OP1.opl } });
    const t = await abrirNoPcp(); const { page } = t;
    await page.evaluate(() => { const b = [...document.querySelectorAll('#pcp-bloco-pendencias button')].find((x) => /^Liberar pendência para a produção$/.test(x.innerText.trim())); b?.click(); b?.click(); });
    await responder(page, true); await espera(1500);
    confere('chamou a função uma vez só', chamadas(t.gravacoes).length === 1, chamadas(t.gravacoes).length);
    confere('e só uma pergunta foi aberta (a segunda não ficou esperando na tela)', await page.evaluate(() => document.querySelectorAll('.acn-dialogo').length === 0));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
