// "Terceiro sem pedido" (item 5.5 do PLANO_PCP.md, 23/12/2026), com OPs INVENTADAS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
// 1) na triagem do PCP a OP marcada com "Necessita serviço de terceiro" e sem serviço ativo leva o selo; a que tem pedido, a que só tem serviço cancelado (leva), a não marcada e a marca nula (não levam);
// 2) no lote a linha diz quantas unidades levam o selo;
// 3) leitura que falha: faixa vermelha e NENHUM selo (nunca se afirma "sem pedido" sem ter lido);
// 4) no Dossiê da OP o quadro "Serviços de terceiros" avisa a OP marcada sem pedido (e não avisa a que tem pedido);
// 5) no celular e no tablet o selo cabe na tela. O selo nunca trava nada.
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_terceiro.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const carimbo = (k, h = 8) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null, status_bom: null, bom_itens: [],
  frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], almox_horas_na_fila: 0, modelo: 'ZZ MODELO', chassi: null, placa: null, pausa_comercial_em: null,
  data_chegada_veiculo: null, veiculo_chegou_em: null, data_entrada: carimbo(-12), data_liberacao_bom: null, data_liberacao_almox: null, data_recebimento_almox: null, data_kiting: null, obs_almox: null,
  almox_motivo_espera: null, almox_motivo_obs: null, servico_terceiro: false };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, data_chegada_pcp: carimbo(-12), data_prevista_entrega: dia(10 + (n % 9)), ...extra });

const OP_SEM = op(41, { servico_terceiro: true });                                              // marcada, nenhum serviço: LEVA
const OP_COM = op(42, { servico_terceiro: true });                                              // marcada, serviço a definir: não leva
const OP_CANCELADO = op(43, { servico_terceiro: true });                                        // marcada, só serviço cancelado: LEVA
const OP_NAO = op(44, { servico_terceiro: false });                                             // sem a marca: não leva
const OP_NULA = op(45, { servico_terceiro: null });                                             // marca nula: não leva
const OP_ALMOX = op(46, { servico_terceiro: true, status_geral: 'Aguardando Almox', status_bom: 'BOM Liberado' });   // marcada, no Almoxarifado, sem pedido: LEVA
const OP_LOTE_1 = op(47, { opl: 'ZZ47/01', opl_norm: 'zz47/01', servico_terceiro: true });      // lote: uma unidade sem pedido...
const OP_LOTE_2 = op(48, { opl: 'ZZ47/02', opl_norm: 'zz47/02', servico_terceiro: true });       // ...e outra com pedido
const TODAS = [OP_SEM, OP_COM, OP_CANCELADO, OP_NAO, OP_NULA, OP_ALMOX, OP_LOTE_1, OP_LOTE_2];
const LEVAM = [OP_SEM, OP_CANCELADO, OP_ALMOX].map((o) => o.opl).sort();

const SERVICOS = [
  { ligacao_id: OP_COM.id, status: 'a_definir' },
  { ligacao_id: OP_CANCELADO.id, status: 'cancelado' },
  { ligacao_id: OP_LOTE_2.id, status: 'agendado' },
];
// o que a lista completa do quadro do Dossiê lê (colunas inteiras)
const SERVICO_COMPLETO = (opId, status) => ({ id: uuid(300), numero: 'TS-ZZ300', tipo_id: uuid(301), descricao: 'ZZ serviço pedido', status, prestador_id: null, data_desejada: null, data_agendada: null, periodo: null,
  data_realizada: null, cancelado_em: status === 'cancelado' ? carimbo(-1) : null, valor_combinado: null, valor_final: null, ordem_id: null, criado_em: carimbo(-2), ligacao_id: opId });

const estado = { falhaDosServicos: false };
const lidos = [];   // as leituras dos serviços que o selo fez (a conta do que se pergunta ao banco)
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=in\./.test(url) && /select=\*/.test(url) && !/pausa_comercial_em=not/.test(url)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/terceiros_servicos\?/.test(url)) {
    if (estado.falhaDosServicos) return { status: 500, body: { message: 'falha simulada' } };
    if (/select=ligacao_id/.test(url)) { lidos.push(decodeURIComponent(url.replace(/\+/g, ' '))); return { body: SERVICOS }; }   // a leitura do selo (só id e situação)
    const alvo = TODAS.find((o) => url.includes(o.id));            // a leitura do quadro do Dossiê (de uma OP)
    if (alvo === OP_COM) return { body: [SERVICO_COMPLETO(OP_COM.id, 'a_definir')] };
    if (alvo === OP_CANCELADO) return { body: [SERVICO_COMPLETO(OP_CANCELADO.id, 'cancelado')] };
    return { body: [] };
  }
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].map(tr => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()));
const comSelo = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')]
  .filter(tr => tr.querySelector('[data-teste="terceiro-sem-pedido"]')).map(tr => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()).sort());

async function abrirNoPcp(largura = 1600) {
  const amb = await abrir({ simular, largura, toque: largura < 700 });
  await amb.page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
  await espera(1500);
  return amb;
}

(async () => {
  console.log('\n1) o selo na triagem');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp();
    const l = await linhas(page);
    confere('a triagem mostra as OPs (a do lote vem agrupada)', l.length >= 6, l);
    const selos = await comSelo(page);
    confere('levam o selo só a marcada sem serviço, a que só tem serviço cancelado e a marcada no Almoxarifado', JSON.stringify(selos) === JSON.stringify(LEVAM), selos);
    const texto = await page.evaluate(() => document.querySelector('[data-teste="terceiro-sem-pedido"]')?.innerText.trim());
    confere('o selo diz "Terceiro sem pedido"', texto === 'Terceiro sem pedido', texto);
    const dica = await page.evaluate(() => document.querySelector('[data-teste="terceiro-sem-pedido"] [title]')?.getAttribute('title') || '');
    confere('a dica explica e diz que não trava nada', /Necessita serviço de terceiro/.test(dica) && /Não trava nada/.test(dica), dica);
    const cor = await page.evaluate(() => document.querySelector('[data-teste="terceiro-sem-pedido"] .acn-selo')?.getAttribute('data-acn-familia') || null);
    confere('o selo é âmbar (atenção leve: não trava nada)', cor === 'atencao', cor);
    confere('nenhuma faixa de erro de leitura', await page.evaluate(() => !document.querySelector('[data-teste="erro-terceiro"]')));
    // o que se pergunta ao banco: só os serviços ligados a OP, só das OPs marcadas e vivas
    confere('o selo leu os serviços do banco', lidos.length > 0, lidos);
    confere('a leitura é só de serviço ligado a OP (ligacao_tipo = op)', lidos.length > 0 && lidos.every((u) => /ligacao_tipo=eq\.op/.test(u)), lidos);
    const pedidas = lidos.join(' ');
    confere('a leitura pergunta pelas OPs marcadas', [OP_SEM, OP_COM, OP_CANCELADO, OP_ALMOX, OP_LOTE_1, OP_LOTE_2].every((o) => pedidas.includes(o.id)), pedidas);
    confere('e não pergunta pelas que não têm a marca', !pedidas.includes(OP_NAO.id) && !pedidas.includes(OP_NULA.id), pedidas);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_terceiro_1.png'), fullPage: false });

    console.log('\n2) o lote diz quantas unidades levam o selo');
    const lote = await page.evaluate(() => document.querySelector('[data-teste="terceiro-lote"]')?.innerText.replace(/\s+/g, ' ').trim() || null);
    confere('o lote com uma unidade sem pedido e outra com pedido diz "1 unidade com terceiro sem pedido (abra o lote)"', lote === '1 unidade com terceiro sem pedido (abra o lote)', lote);

    console.log('\n3) o selo não trava nada');
    const botoes = await page.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(t => (t.querySelector('td')?.innerText || '').startsWith('ZZ41')); return [...(tr?.querySelectorAll('button') || [])].map(b => ({ t: b.innerText.trim(), off: b.disabled })); });
    confere('a OP com o selo segue com os botões de sempre ligados (CONFIGURAR e Liberar kiting)', botoes.some(b => b.t === 'Configurar' && !b.off) && botoes.some(b => b.t === 'Liberar kiting' && !b.off), botoes);

    console.log('\n4) nada foi gravado');
    confere('nenhuma gravação além da rotina do login', gravacoes.filter(g => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map(g => g.url));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }

  console.log('\n5) a leitura dos serviços falha');
  {
    estado.falhaDosServicos = true;
    const { browser, page } = await abrirNoPcp();
    const faixa = await page.evaluate(() => document.querySelector('[data-teste="erro-terceiro"]')?.innerText.replace(/\s+/g, ' ').trim() || null);
    confere('a faixa vermelha diz que não foi possível conferir e que isso não quer dizer que foi pedido', /Não foi possível conferir se os serviços de terceiro foram pedidos/.test(faixa || '') && /não quer dizer que o serviço já tenha sido pedido/.test(faixa || ''), faixa);
    const selos = await comSelo(page);
    confere('e NENHUM selo "sem pedido" aparece (leitura recusada nunca vale como "sem pedido")', selos.length === 0, selos);
    await browser.close();
    estado.falhaDosServicos = false;
  }

  console.log('\n6) o Dossiê da OP');
  for (const [numero, esperaFaixa, rotuloCena] of [['ZZ41', true, 'a OP marcada sem nenhum serviço'], ['ZZ43', true, 'a OP marcada só com serviço cancelado'], ['ZZ42', false, 'a OP marcada com serviço pedido'], ['ZZ44', false, 'a OP sem a marca']]) {
    const { browser, page } = await abrirNoPcp();
    await page.evaluate((n) => { const a = [...document.querySelectorAll('#pcp-bloco-triagem .acn-ats-link')].find(x => x.innerText.trim() === n); a?.click(); }, numero);
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Dossiê'), { timeout: 20000 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === 'Dossiê')?.click());
    await page.waitForFunction(() => /Serviços de terceiros desta OP/.test(document.body.innerText) && !/Carregando/.test(document.querySelector('.acn-quadro-titulo')?.innerText || ''), { timeout: 30000 }).catch(() => {});
    await espera(1500);
    const faixa = await page.evaluate(() => document.querySelector('[data-teste="terceiro-sem-pedido-dossie"]')?.innerText.replace(/\s+/g, ' ').trim() || null);
    confere(`Dossiê, ${rotuloCena}: ${esperaFaixa ? 'avisa que falta pedir e que não trava' : 'não avisa'}`,
      esperaFaixa ? /marcada com "Necessita serviço de terceiro" e nenhum serviço foi pedido ainda.*Não trava a OP/.test(faixa || '') : faixa === null, faixa);
    if (numero === 'ZZ41') {
      const tom = await page.evaluate(() => document.querySelector('[data-teste="terceiro-sem-pedido-dossie"] .acn-faixa')?.className || '');
      confere('Dossiê: a faixa é âmbar (atenção leve), não vermelha', /tom-atencao/.test(tom), tom);
      const vazio = await page.evaluate(() => /Nenhum serviço de terceiro pedido para esta OP ainda/.test(document.body.innerText));
      confere('Dossiê: a OP marcada não repete a frase "Nenhum serviço…" ao lado da faixa', !vazio);
      await page.screenshot({ path: path.join(FOTOS, 'pcp_terceiro_dossie.png'), fullPage: false });
    }
    if (numero === 'ZZ44') {
      const vazio = await page.evaluate(() => /Nenhum serviço de terceiro pedido para esta OP ainda/.test(document.body.innerText));
      confere('Dossiê: a OP sem a marca segue com a frase de sempre', vazio);
    }
    await browser.close();
  }

  console.log('\n7) o layout: nada passa da borda da tela');
  for (const [nome, largura] of [['celular', 390], ['tablet', 820]]) {
    const { browser, page } = await abrirNoPcp(largura);
    const medida = await page.evaluate(() => {
      const janela = window.innerWidth;
      const fora = [...document.querySelectorAll('#pcp-bloco-triagem [data-teste="terceiro-sem-pedido"], #pcp-bloco-triagem [data-teste="terceiro-lote"]')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > janela + 1 || r.left < -1); }).map(e => e.getAttribute('data-teste'));
      return { janela, fora, rolagemDaPagina: document.documentElement.scrollWidth - janela };
    });
    confere(`${nome} (${largura}px): o selo cabe na largura`, medida.fora.length === 0, medida);
    await page.screenshot({ path: path.join(FOTOS, `pcp_terceiro_${nome}.png`), fullPage: false });
    await browser.close();
  }

  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
