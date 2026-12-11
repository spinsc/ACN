// "Copiar OP: copiar ou não os itens vendidos" (11/12/2026), no navegador, com TODA gravação bloqueada: a janela pergunta, só deixa criar depois da escolha e manda à gravação
// uma OP COM ou SEM os itens, a lista de material (BOM) e o kit. Lê uma OP de verdade (só leitura); o que "seria gravado" fica em `gravacoes` e nunca chega ao banco.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_copiar_op_itens.cjs [pasta das fotos]
// OPL_DE_TESTE=<número>: a OP de origem (precisa ter itens vendidos; a de partida é uma OP aberta de adaptação com 2 itens e lista de material).
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const OPL = process.env.OPL_DE_TESTE || 'A1849.2612';
const NUMERO_NOVO = '9991';   // vira A9991.2612: o banco não tem; nada é criado de verdade
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const escritaSimulada = (url, metodo, corpo) => {
  if (url.includes('/rest/v1/oples') && metodo === 'POST') {
    const n = [].concat(JSON.parse(corpo || '[]')).length;
    return { status: 201, body: Array.from({ length: n }, (_, i) => ({ id: `bbbbbbbb-0000-4000-8000-00000000000${i + 1}`, opl: `A${NUMERO_NOVO}.2612` })) };
  }
  return { status: 201, body: [] };
};

const MODAL = '[role="dialog"][aria-label="Copiar OP"]';
const lerJanela = (page) => page.evaluate((sel) => {
  const m = document.querySelector(sel);
  if (!m) return null;
  const bloco = m.querySelector('[data-teste="copiar-itens-vendidos"]');
  const criar = [...m.querySelectorAll('.acn-modal-rodape button')].find(b => /^Criar/.test(b.innerText.trim()));
  return {
    texto: m.innerText.replace(/\s+/g, ' '),
    temPergunta: !!bloco,
    rotuloDaPergunta: bloco ? bloco.querySelector('label').innerText.trim() : null,
    chips: bloco ? [...bloco.querySelectorAll('.acn-chips button')].map(b => ({ texto: b.innerText.trim(), ligado: b.getAttribute('aria-pressed') === 'true' })) : [],
    faltaEscolher: bloco ? bloco.innerText.includes('Falta escolher') : false,
    faixaSemItens: bloco ? bloco.innerText.includes('sem itens vendidos, sem lista de material') : false,
    botaoCriar: criar ? { texto: criar.innerText.trim(), desligado: criar.disabled } : null,
    leva: [...m.querySelectorAll('.acn-quadro')].map(q => q.innerText.replace(/\s+/g, ' ')),
  };
}, MODAL);

async function abrirJanelaDeCopia(page) {
  await page.evaluate(() => document.querySelector('[aria-label="Mais ações da OP"]').click()); await espera(500);
  const achou = await page.evaluate(() => { const i = [...document.querySelectorAll('[role="menuitem"], .acn-menu-item')].find(b => b.innerText.trim() === 'Copiar OP'); if (i) i.click(); return !!i; });
  await espera(1200);
  return achou;
}
const escolher = (page, rotuloInicial) => page.evaluate((r) => {
  const b = [...document.querySelectorAll('[data-teste="copiar-itens-vendidos"] .acn-chips button')].find(x => x.innerText.trim().startsWith(r));
  if (b) b.click(); return !!b;
}, rotuloInicial);
// os avisos do sistema são caixinhas no canto da tela (Feedback.tsx), não alert(): lê o texto delas e as fecha para a próxima conferência não ver as de antes
const avisosNaTela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ')));
const fecharAvisos = (page) => page.evaluate(() => document.querySelectorAll('.acn-aviso-fechar').forEach(b => b.click()));
const criar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"][aria-label="Copiar OP"] .acn-modal-rodape button')].find(x => /^Criar/.test(x.innerText.trim())); if (b && !b.disabled) { b.click(); return true; } return false; });
const corpoDaOp = (gravacoes) => {
  const g = gravacoes.find(x => x.metodo === 'POST' && /\/rest\/v1\/oples(\?|$)/.test(x.url));
  return g ? [].concat(JSON.parse(g.corpo))[0] : null;
};

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, escritaSimulada });
  const { page, browser, gravacoes } = t;
  const lidas = [];   // o que a tela LEU (o teste confere que as respostas sobre o carro só são lidas quando vão junto)
  page.on('request', r => { if (r.method() === 'GET') lidas.push(decodeURIComponent(r.url())); });
  try {
    await page.goto(BASE + '#/op/' + encodeURIComponent(OPL), { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((o) => document.body.innerText.includes('OP ' + o), { timeout: 60000 }, OPL); await espera(2500);

    // ── 1) a janela pergunta, sem resposta de partida ──
    confere(await abrirJanelaDeCopia(page), 'o menu da OP tem "Copiar OP"');
    let j = await lerJanela(page);
    confere(!!j, 'a janela "Copiar OP" abre');
    confere(j.temPergunta && /^itens vendidos desta op \(\d+\)/i.test(j.rotuloDaPergunta), 'a janela pergunta pelos itens vendidos, com a conta', j.rotuloDaPergunta);
    const itensDaOrigem = Number((j.rotuloDaPergunta.match(/\((\d+)\)/) || [])[1]);
    confere(itensDaOrigem > 0, 'a OP de origem tem itens vendidos', itensDaOrigem);
    confere(j.chips.length === 2 && j.chips[0].texto === `Copiar os ${itensDaOrigem} itens vendidos` && j.chips[1].texto === 'Não copiar os itens', 'as duas respostas são "Copiar os N itens vendidos" e "Não copiar os itens"', j.chips);
    confere(j.chips.every(c => !c.ligado), 'nenhuma resposta vem escolhida', j.chips);
    confere(j.faltaEscolher, 'a janela avisa que falta escolher');
    confere(j.leva[0].includes('itens vendidos (com quem separa cada linha)') && j.leva[0].includes('lista de material (BOM)'), 'sem escolha o quadro "leva" é o de sempre', j.leva[0]);
    await page.type('#cop-numeros', NUMERO_NOVO); await espera(900);
    j = await lerJanela(page);
    confere(j.botaoCriar && j.botaoCriar.desligado, 'com o número digitado e sem escolha, o botão de criar fica DESLIGADO', j.botaoCriar);
    confere(!(await criar(page)) && !corpoDaOp(gravacoes), 'clicar em criar sem escolha não grava nada', gravacoes.length);
    await page.screenshot({ path: path.join(FOTOS, 'copiar-itens-1-pergunta.png') });

    // ── 2) NÃO copiar os itens ──
    confere(await escolher(page, 'Não copiar'), 'clica em "Não copiar os itens"'); await espera(700);
    j = await lerJanela(page);
    confere(j.chips[1].ligado && !j.chips[0].ligado, 'só "Não copiar" fica ligada', j.chips);
    confere(!j.faltaEscolher && j.faixaSemItens, 'aparece a faixa dizendo que a OP nasce sem itens, sem lista de material e sem respostas', j.texto.slice(0, 400));
    confere(!j.leva[0].includes('itens vendidos') && !j.leva[0].includes('BOM') && !j.leva[0].includes('respostas') && j.leva[0].includes('quantidade, valores'), 'o quadro "leva" deixa de falar dos itens, da BOM e das respostas', j.leva[0]);
    confere(j.leva[1].includes('Editar OP') && j.leva[1].includes('os itens vendidos'), 'o quadro "não leva" diz que os itens saem e onde lançá-los', j.leva[1]);
    confere(j.botaoCriar && !j.botaoCriar.desligado, 'o botão de criar liga depois da escolha', j.botaoCriar);
    await page.screenshot({ path: path.join(FOTOS, 'copiar-itens-2-sem-itens.png') });
    await fecharAvisos(page); lidas.length = 0; gravacoes.length = 0;
    confere(await criar(page), 'clica em criar'); await espera(3500);
    const semItens = corpoDaOp(gravacoes);
    confere(!!semItens, 'grava a OP nova (simulada)', gravacoes.map(g => g.metodo + ' ' + g.url.slice(-60)));
    confere(semItens && semItens.opl === `A${NUMERO_NOVO}.2612`, 'o número é o digitado', semItens && semItens.opl);
    confere(semItens && Array.isArray(semItens.itens_vendidos) && semItens.itens_vendidos.length === 0, 'itens_vendidos vai VAZIO', semItens && semItens.itens_vendidos);
    confere(semItens && Array.isArray(semItens.bom_itens) && semItens.bom_itens.length === 0, 'a lista de material (bom_itens) vai VAZIA', semItens && semItens.bom_itens);
    confere(semItens && Array.isArray(semItens.composicao_comercial) && semItens.composicao_comercial.length === 0 && semItens.kit_produto_id === null && semItens.kit_nome === null && semItens.kit_itens === null, 'composição e kit vão vazios', semItens && [semItens.composicao_comercial, semItens.kit_produto_id, semItens.kit_nome, semItens.kit_itens]);
    confere(semItens && semItens.cliente_nome && semItens.status_geral === 'Em Espera PCP' && 'valor_total' in semItens && semItens.quantidade != null, 'o resto da venda vai: cliente, etapa, valor e quantidade', semItens && [semItens.cliente_nome, semItens.status_geral, semItens.valor_total, semItens.quantidade]);
    confere(!gravacoes.some(g => g.url.includes('op_configuracao_respostas')), 'as respostas sobre o carro NÃO são gravadas');
    confere(!lidas.some(u => u.includes('op_configuracao_respostas')), 'as respostas sobre o carro nem são lidas');
    const log = gravacoes.find(g => g.url.includes('logs_movimentacao_opl'));
    const eventos = log ? [].concat(JSON.parse(log.corpo)).map(x => x.evento) : [];
    confere(eventos.some(e => e.startsWith(`OP criada como cópia da OP ${OPL} (sem os itens vendidos`)), 'o histórico da OP nova diz que os itens ficaram para trás', eventos);
    const avisos = (await avisosNaTela(page)).join(' | ');
    confere(avisos.includes('SEM os itens vendidos') && avisos.includes('Editar OP'), 'o sistema avisa que falta lançar os itens', avisos);
    confere(!(await lerJanela(page)), 'a janela fecha depois de criar');
    const valorSem = semItens && semItens.valor_total, qtdSem = semItens && semItens.quantidade;

    // ── 3) COPIAR os itens ──
    await espera(800);
    confere(await abrirJanelaDeCopia(page), 'abre a janela de novo');
    await page.type('#cop-numeros', NUMERO_NOVO); await espera(500);
    confere(await escolher(page, 'Copiar os'), 'clica em "Copiar os N itens vendidos"'); await espera(700);
    j = await lerJanela(page);
    confere(j.chips[0].ligado && !j.chips[1].ligado && !j.faixaSemItens && !j.faltaEscolher, 'só "Copiar" fica ligada, sem faixa de aviso', j.chips);
    confere(j.leva[0].includes('itens vendidos (com quem separa cada linha)') && j.leva[0].includes('lista de material (BOM) e as respostas sobre o carro'), 'o quadro "leva" volta a falar dos itens, da BOM e das respostas', j.leva[0]);
    confere(!j.leva[1].includes('Editar OP'), 'o quadro "não leva" não fala dos itens', j.leva[1]);
    await page.screenshot({ path: path.join(FOTOS, 'copiar-itens-3-com-itens.png') });
    await fecharAvisos(page); lidas.length = 0; gravacoes.length = 0;
    confere(await criar(page), 'clica em criar'); await espera(3500);
    const comItens = corpoDaOp(gravacoes);
    confere(!!comItens && Array.isArray(comItens.itens_vendidos) && comItens.itens_vendidos.length === itensDaOrigem, 'copiando, os itens vendidos vão todos', comItens && comItens.itens_vendidos && comItens.itens_vendidos.length);
    confere(!!comItens && Array.isArray(comItens.bom_itens) && comItens.bom_itens.length > 0, 'copiando, a lista de material vai', comItens && comItens.bom_itens);
    confere(!!comItens && comItens.valor_total === valorSem && comItens.quantidade === qtdSem, 'o valor e a quantidade são os mesmos nas duas cópias', [valorSem, comItens && comItens.valor_total, qtdSem, comItens && comItens.quantidade]);
    confere(lidas.some(u => u.includes('op_configuracao_respostas')), 'copiando, as respostas sobre o carro são lidas');
    const log2 = gravacoes.find(g => g.url.includes('logs_movimentacao_opl'));
    const eventos2 = log2 ? [].concat(JSON.parse(log2.corpo)).map(x => x.evento) : [];
    confere(eventos2.some(e => e === `OP criada como cópia da OP ${OPL}`), 'o histórico é o de sempre, sem a frase dos itens', eventos2);
    const avisos2 = (await avisosNaTela(page)).join(' | ');
    confere(avisos2.includes('OP criada') && !avisos2.includes('SEM os itens vendidos'), 'copiando, só o aviso de OP criada aparece (sem o de itens que faltam)', avisos2);

    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
