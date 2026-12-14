// Fila leve do Almoxarifado (6.1, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada. Espera os ciclos de 1 minuto (uns 4 minutos ao todo).
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_fila_leve.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [], kit_conferencia: null, data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };
const A = { ...base, id: uuid(61), opl: 'A9761.2612', opl_norm: 'a9761.2612', data_entrada: '2026-12-09T12:00:00Z' };
const B = { ...base, id: uuid(62), opl: 'A9762.2612', opl_norm: 'a9762.2612', data_entrada: '2026-12-01T12:00:00Z' };

const estado = { linhas: [A, B], marcas: { [A.id]: 'a1', [B.id]: 'b1' }, semFuncao: false };
let lidas = [];
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) {
    lidas.push('marcas');
    return estado.semFuncao ? { status: 404, body: { message: 'Could not find the function (simulado)' } } : { body: estado.linhas.map(l => ({ id: l.id, marca: estado.marcas[l.id] })) };
  }
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(url)) return { body: [] };
    const porId = url.match(/[?&]id=in\.\(([^)]*)\)/);
    if (porId && /select=\*/.test(url)) { const ids = porId[1].split(','); lidas.push('por id: ' + ids.map(i => i.slice(-2)).join(',')); return { body: estado.linhas.filter(l => ids.includes(l.id)) }; }
    if (/status_geral=in\./.test(url) && /select=\*/.test(url)) { lidas.push('inteira'); return { body: estado.linhas }; }
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => (/\/rest\/v1\//.test(url) ? { status: metodo === 'POST' ? 201 : 200, body: [] } : null);
const fila = (page) => page.evaluate(() => [...document.querySelectorAll('tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')).filter(t => /A976\d\.2612/.test(t)));
const ciclo = async () => { lidas = []; await espera(63000); return lidas.slice(); };

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    let f = await fila(page);
    confere('a fila abre com as duas OPs; com o mesmo prazo, a que espera há mais tempo primeiro (Onda 1)', f.length === 2 && f[0].includes('A9762') && f[1].includes('A9761'), f);
    confere('baixou pelas marcas, sem ler a fila inteira', lidas.includes('marcas') && lidas.some(x => x.startsWith('por id: ')) && !lidas.includes('inteira'), lidas);
    lidas = []; await espera(40000);
    confere('não relê antes de 1 minuto', !lidas.includes('marcas'), lidas);
    let c = await ciclo();
    confere('no ciclo sem mudança só pergunta as marcas', c.filter(x => x === 'marcas').length === 1 && !c.some(x => x.startsWith('por id') || x === 'inteira'), c);
    estado.linhas = [A, { ...B, obs_almox: 'ZZ NOVA OBSERVACAO' }]; estado.marcas[B.id] = 'b2';
    c = await ciclo();
    confere('mudou uma: baixa só ela', c.filter(x => x.startsWith('por id')).length === 1 && c.includes('por id: 62') && !c.includes('inteira'), c);
    f = await fila(page);
    confere('e a linha mostra o que mudou, sem perder a outra', f.length === 2 && f[0].includes('ZZ NOVA OBSERVACAO'), f);
    estado.linhas = [estado.linhas[1]];
    c = await ciclo(); f = await fila(page);
    confere('a que saiu da fila some, sem baixar nada', f.length === 1 && f[0].includes('A9762') && !c.some(x => x.startsWith('por id')), { f, c });
    estado.semFuncao = true; estado.linhas = [A, B]; lidas = [];
    c = await ciclo(); f = await fila(page);
    const faixa = await page.evaluate(() => /Chegou 1 OP nova na fila/.test(document.body.innerText));
    confere('se a função do banco não responde, lê a fila inteira como antes (a que voltou é avisada, sem mexer na lista)', c.includes('inteira') && faixa && f.length === 1, { c, f, faixa });
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Atualizar a lista/i.test(b.innerText)).click()); await espera(600); f = await fila(page);
    confere('e entra ao clicar', f.length === 2, f);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
