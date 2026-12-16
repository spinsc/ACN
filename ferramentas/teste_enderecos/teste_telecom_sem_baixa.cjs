// "Salvar separação" em cada setor (16/12/2026), com OPs INVENTADAS e toda gravação simulada (nada chega ao banco).
// O Telecom ainda não tem estoque: salvar a separação não pode dar baixa, e o histórico tem de dizer Telecom. O Almoxarifado continua dando baixa, como sempre.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_telecom_sem_baixa.cjs
const { abrir, espera, esperarSistema, limparAlertas, lerAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ITEM = uuid(900);
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, veiculo_id: uuid(555),
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], kit_conferencia: null,
  bom_itens: [{ item_id: ITEM, nome: 'ZZ CABO', codigo: 'ZZ1', unidade: 'M', quantidade: 2 }],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'A99' + n + '.2612', opl_norm: 'a99' + n + '.2612', ...extra });
const OP_RADIO = op(41, { tipo_projeto: 'Radio' });
const OP_ADAPTACAO = op(42, { tipo_projeto: 'Adaptação' });

const estado = { fila: [] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null/.test(url)) return { body: [] };
    const alvo = [OP_RADIO, OP_ADAPTACAO].find(o => url.includes(`id=eq.${o.id}`));
    if (alvo) {
      if (/select=status_geral(&|$)/.test(url)) return { body: obj ? { status_geral: alvo.status_geral } : [{ status_geral: alvo.status_geral }] };
      return { body: obj ? alvo : [alvo] };
    }
    if (/status_geral=in\./.test(url)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/rpc\/estoque_baixar_kit/.test(url)) return { body: { ok: true, movimentados: [], negativos: [], nao_encontrados: [], ignorados: 1, sem_cadastro: 0, ja_estavam_certos: 0 } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const corpo = (g) => { try { const c = JSON.parse(g.corpo); return Array.isArray(c) ? c[0] : c; } catch (e) { return {}; } };

async function salvarSeparacao(endereco, opDoTeste) {
  estado.fila = [opDoTeste];
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + endereco, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    await page.evaluate((n) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(n)); [...tr.querySelectorAll('button')].find(b => /KITING 100%|SEPARAR/i.test(b.innerText)).click(); }, opDoTeste.opl);
    await page.waitForSelector('.acn-alm-kiting input.acn-opit-chk', { timeout: 20000 }); await espera(800);
    await page.click('.acn-alm-kiting input.acn-opit-chk'); await espera(400);
    const dica = await page.evaluate(() => [...document.querySelectorAll('.acn-alm-kiting button')].find(b => /SALVAR SEPARA/i.test(b.innerText))?.title || '');
    await limparAlertas(page);
    await page.evaluate(() => [...document.querySelectorAll('.acn-alm-kiting button')].find(b => /SALVAR SEPARA/i.test(b.innerText)).click());
    await espera(2500);
    return {
      dica,
      avisos: (await lerAlertas(page)).join(' | '),
      baixas: gravacoes.filter(g => /\/rpc\/estoque_baixar_kit/.test(g.url)),
      gravouOp: gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(decodeURIComponent(g.url))).map(corpo),
      historico: gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/logs_movimentacao_opl/.test(g.url)).map(corpo),
    };
  } finally { await browser.close(); }
}

(async () => {
  console.log('Telecom');
  const t = await salvarSeparacao('#/telecom/separacao', OP_RADIO);
  confere('o Telecom NÃO dá baixa no estoque', t.baixas.length === 0, t.baixas.length);
  confere('a separação é guardada na OP', t.gravouOp.length === 1 && !!t.gravouOp[0].kit_conferencia, t.gravouOp);
  confere('o histórico diz Telecom', t.historico.length === 1 && t.historico[0].setor === 'Telecom' && /^Separação salva: 1 de 1/.test(t.historico[0].evento), t.historico);
  confere('o aviso diz que a OP continua no Telecom', /continua no Telecom/.test(t.avisos) && !/Almoxarifado/.test(t.avisos), t.avisos);
  confere('a dica do botão não fala em baixa nem em Almoxarifado', !!t.dica && !/baixa|Almoxarifado/i.test(t.dica) && /Telecom/.test(t.dica), t.dica);

  console.log('Almoxarifado');
  const a = await salvarSeparacao('#/almoxarifado', OP_ADAPTACAO);
  confere('o Almoxarifado continua dando baixa, numa chamada só', a.baixas.length === 1, a.baixas.length);
  confere('o histórico diz Almoxarifado', a.historico.length === 1 && a.historico[0].setor === 'Almoxarifado', a.historico);
  confere('o aviso diz que a OP continua no Almoxarifado', /continua no Almoxarifado/.test(a.avisos), a.avisos);
  confere('a dica do botão fala em baixa', /baixa/i.test(a.dica) && /Almoxarifado/.test(a.dica), a.dica);

  console.log(`${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
