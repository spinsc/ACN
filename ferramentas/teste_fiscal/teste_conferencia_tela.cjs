// Teste de NAVEGADOR da visão "Pedidos" da aba Notas de entrada (09/12/2026, E7: nota de entrada × pedido de compra × recebimento). TODA gravação é abortada ou respondida pelo próprio teste
// (padrão do projeto): só se confere o que SERIA gravado. Pedidos, notas e fornecedores são INVENTADOS (a conferência vem de um servidor de mentira).
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const ALFA = '00000000000191';
const nota = (o = {}) => ({ chave: 'K' + (o.numero || 1), numero: 1, serie: 1, emissao_dia: '2026-11-20', emitente_nome: 'ALFA PECAS INVENTADA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-05T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1000, ...o });
const linha = (n, o = {}) => ({
  pedido_id: 'p' + n, numero_pedido: 'PC-00' + (100 + n), numero_oc: 'OC-2026-00' + (100 + n), status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA INVENTADA ' + n, cotacao_id: 'c' + n, fornecedor: 'ALFA PECAS INVENTADA',
  fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '1234', nf_numero: 1234, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2,
  valor_pedido: 1000, valor_nota: 1000, qtd_itens: 1, qtd_esperada: 10, qtd_nota: 10, qtd_situacao: 'igual', empresa_diferente: false, notas: [nota({ numero: 1000 + n })], ...o,
});
const LINHAS = [
  linha(1, { situacao: 'fora', diferenca_pct: -9.41, valor_pedido: 2764.07, valor_nota: 2503.97, qtd_situacao: 'nao_conferida', notas: [nota({ numero: 15311, serie: 1, origem: 'manual', ligada_por: 'PESSOA INVENTADA', valor_nf: 2503.97 })] }),
  linha(2, { situacao: 'atencao', qtd_situacao: 'diferente', qtd_nota: 99, qtd_esperada: 1, valor_pedido: 15, valor_nota: 15, notas: [nota({ numero: 88013, valor_nf: 15 })] }),
  linha(3, { situacao: 'nota_cancelada', fornecedor: 'BETA ELETRICA INVENTADA', notas: [nota({ numero: 7777, cancelada: true, emitente_nome: 'BETA ELETRICA INVENTADA' })] }),
  linha(4, { situacao: 'sem_nota', status_compra: 'Comprado', empresa: 'DETECH', fornecedor: 'BETA ELETRICA INVENTADA', nf_digitada: '88005 serie 1', nf_numero: 88005, data_recebimento: null, situacao_entrega: 'aguardando', diferenca_pct: null, valor_nota: null, notas: [] }),
  linha(5, { situacao: 'dentro', diferenca_pct: 0.5 }),
  linha(6, { situacao: 'nao_conferivel', diferenca_pct: null, notas: [nota({ numero: 5555, compartilhada: true })] }),
  linha(7, { situacao: 'sem_nota', status_compra: 'Comprado', empresa: 'DETECH', nf_digitada: null, nf_numero: null, data_recebimento: null, situacao_entrega: 'aguardando', diferenca_pct: null, valor_nota: null, notas: [] }),
];
const cand = (o = {}) => ({ chave: 'K88005', numero: 88005, serie: 1, emissao_dia: '2026-11-22', emitente_nome: 'BETA ELETRICA INVENTADA', empresa: 'ACN', valor_nf: 400, pelo_numero: true, prova_do_fornecedor: true, diferenca_pct: 0, situacao_se_ligar: 'dentro', ja_ligada_em: [], ...o });
const CANDIDATAS = [cand(), cand({ chave: 'K99001', numero: 99001, emitente_nome: 'OUTRA EMPRESA INVENTADA', pelo_numero: false, prova_do_fornecedor: false, diferenca_pct: 12, situacao_se_ligar: 'fora', ja_ligada_em: ['PC-00555'] })];
const TOLERANCIA = { atual: { pct: 2, motivo: 'Valor de partida (decidido em 09/12/2026)', em: '2026-12-09T14:00:00Z', por: 'MATHEUS SPINELLI' }, historico: [{ pct: 2, motivo: 'Valor de partida (decidido em 09/12/2026)', em: '2026-12-09T14:00:00Z', por: 'MATHEUS SPINELLI' }], pode_alterar: true };

let modoConferencia = 'ok';   // 'ok' | 'erro'
let modoGravacao = 'ok';      // 'ok' | 'erro' (a ligação)
const simular = (url, r) => {
  const certo = (body) => ({ status: 200, body });
  const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
  if (/rpc\/compras_conferencia(\?|$)/.test(url)) return modoConferencia === 'erro' ? boom : certo({ tolerancia_pct: 2, ver_valores: true, linhas: LINHAS });
  if (/rpc\/compras_notas_candidatas/.test(url)) return certo({ entrega: { numero_pedido: 'PC-00104', fornecedor: 'BETA ELETRICA INVENTADA', nf_digitada: '88005 serie 1', nf_numero: 88005, valor_pedido: 400 }, tolerancia_pct: 2, candidatas: CANDIDATAS });
  if (/rpc\/compras_tolerancia_ler/.test(url)) return certo(TOLERANCIA);
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return certo([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN', cnpj: '73628307000105', crt: 3, ativo: true, uf: 'SC' }]);
  if (/\/rest\/v1\/fiscal_(entradas[a-z_]*|ctes[a-z_]*|servicos[a-z_]*)\?/.test(url)) return certo([]);
  if (/rpc\/fiscal_entradas_cfops/.test(url)) return certo({});
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/compras_nota_ligar/.test(url)) {
    if (modoGravacao === 'erro') return { status: 400, body: { message: 'Esta nota já está ligada a este fornecedor do pedido.', code: 'CN021' } };
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, acao: p.acao, avisos: p.chave === 'K99001' ? ['fornecedor_nao_confere'] : [], situacao: p.chave === 'K99001' ? 'fora' : 'dentro', diferenca_pct: p.chave === 'K99001' ? 12 : 0, tolerancia_pct: 2 } };
  }
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { status: 200, body: { ligadas: 2, ambiguas: 1, avaliadas: 5 } };
  if (/rpc\/compras_tolerancia_gravar/.test(url)) return { status: 200, body: { ok: true, antes: 2, depois: JSON.parse(corpo).p_pct } };
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = (page) => page.evaluate(() => (document.querySelector('.acn-fcad-box, .acn-fcad-box-p')?.innerText || '').replace(/\s+/g, ' '));
const clicar = (page, rotulo, dentro = 'body') => page.evaluate((r, d) => { const b = [...document.querySelector(d).querySelectorAll('button')].find(x => (x.innerText || '').trim() === r || (x.innerText || '').trim().startsWith(r + ' ') || x.getAttribute('aria-label') === r); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo, dentro);
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-fpro-tabela tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ')));
const pedidosNaTela = async (page) => (await linhas(page)).map(t => (/PC-\d+/.exec(t) || [''])[0]).filter(Boolean);
const naLinha = (page, parte, rotulo) => page.evaluate((p, r) => { const tr = [...document.querySelectorAll('.acn-fpro-tabela tbody tr')].find(x => x.innerText.includes(p)); const b = tr && [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, parte, rotulo);
const botaoDaJanela = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-fcad-box button, .acn-fcad-box-p button')].find(x => (x.innerText || '').trim().startsWith(r)); return b ? { existe: true, desligado: b.disabled } : { existe: false }; }, rotulo);
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); };
const rpcGravadas = (gravacoes, desde, nome) => gravacoes.slice(desde).filter(g => new RegExp('rpc/' + nome).test(g.url)).map(g => JSON.parse(g.corpo || '{}'));
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };
const esperarPergunta = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(400); };
const chip = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main .acn-vn-barra .acn-chips button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);

const abrirPedidos = async (page) => {
  await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.acn-main button')].some(x => (x.innerText || '').trim() === 'Pedidos'), { timeout: 30000 });
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Pedidos'); if (b) b.click(); });
  await page.waitForFunction(() => /Para olhar/.test(document.querySelector('.acn-main')?.innerText || '') && !/Lendo os pedidos/.test(document.body.innerText) && !!document.querySelector('.acn-fpro-tabela'), { timeout: 20000 });
  await espera(500);
};

(async () => {
  const ctx = await abrir({ simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ S1: a visão abre no que pede olhar ═══
    await abrirPedidos(page);
    let t = await texto(page);
    confere('S1: abre em "Para olhar": os 3 que pedem atenção, o fora da tolerância primeiro', JSON.stringify(await pedidosNaTela(page)) === JSON.stringify(['PC-00101', 'PC-00102', 'PC-00103']), JSON.stringify(await pedidosNaTela(page)));
    const l1 = (await linhas(page))[0];
    confere('S1: o fora da tolerância mostra o selo curto com a diferença, a nota ligada e quem a ligou', /Fora −9,41%/.test(l1) && /15311\/1/.test(l1) && /à mão/.test(l1), l1);
    confere('S1: com "Ver valores" a coluna mostra o valor do pedido e o da nota', /pedido × nota/i.test(t) && /R\$\s*2\.764,07/.test(l1) && /R\$\s*2\.503,97/.test(l1), l1);
    confere('S1: a quantidade diferente é dita na linha', /a nota traz 99 e o pedido espera 1/.test((await linhas(page))[1]), (await linhas(page))[1]);
    confere('S1: os cartões contam por situação', /Para olhar\s*3/.test(t) && /1 fora da tolerância · 1 com quantidade diferente · 1 com nota cancelada/.test(t) && /Sem nota\s*2/.test(t) && /Dentro da tolerância\s*1/.test(t) && /Tolerância\s*2%/.test(t), t.slice(0, 600));
    const doSistema = (g) => /ver_como_encerrar|audit_log/.test(g.url);   // o próprio sistema encerra o "ver como" ao abrir: não é da conferência
    confere('S1: só olhar não grava nada da conferência', gravacoes.filter(g => !doSistema(g)).length === 0, JSON.stringify(gravacoes.filter(g => !doSistema(g)).map(g => g.url)));
    await foto(page, 's1-para-olhar');

    // ═══ S2: os filtros ═══
    await chip(page, 'Todos'); await espera(300);
    confere('S2: "Todos" mostra os 7', (await pedidosNaTela(page)).length === 7, JSON.stringify(await pedidosNaTela(page)));
    await chip(page, 'Sem nota'); await espera(300);
    confere('S2: "Sem nota" mostra os 2 sem nota', JSON.stringify(await pedidosNaTela(page)) === JSON.stringify(['PC-00107', 'PC-00104']), JSON.stringify(await pedidosNaTela(page)));
    await chip(page, 'DETECH'); await espera(300);
    confere('S2: a empresa DETECH mantém os 2 (ambos são da DETECH)', (await pedidosNaTela(page)).length === 2);
    await chip(page, 'ACN'); await espera(300);
    confere('S2: a empresa ACN não deixa nenhum sem nota', (await pedidosNaTela(page)).length === 0 && /Nenhum pedido com esse filtro/.test(await texto(page)));
    await chip(page, 'Todas'); await espera(200);
    await page.select('select[aria-label="Situação do pedido"]', 'Comprado'); await espera(300);
    confere('S2: "só comprados" mostra os que ainda não foram recebidos', (await pedidosNaTela(page)).length === 2);
    await page.select('select[aria-label="Situação do pedido"]', 'todos'); await chip(page, 'Todos'); await espera(200);
    await escrever(page, 'input[aria-label="Buscar pedido"]', 'beta'); await espera(300);
    confere('S2: a busca por "beta" acha os 2 do outro fornecedor (a nota cancelada e o sem nota)', JSON.stringify(await pedidosNaTela(page)) === JSON.stringify(['PC-00103', 'PC-00104']), JSON.stringify(await pedidosNaTela(page)));
    await escrever(page, 'input[aria-label="Buscar pedido"]', '15311'); await espera(300);
    confere('S2: a busca pelo número da nota acha o pedido', JSON.stringify(await pedidosNaTela(page)) === JSON.stringify(['PC-00101']), JSON.stringify(await pedidosNaTela(page)));
    await escrever(page, 'input[aria-label="Buscar pedido"]', ''); await chip(page, 'Para olhar'); await espera(300);

    // ═══ S3: ligar uma nota a um pedido sem nota ═══
    await chip(page, 'Sem nota'); await espera(300);
    await naLinha(page, 'PC-00104', 'Ligar…'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
    let j = await janela(page);
    confere('S3: a janela diz o que foi digitado e mostra o veredito "sem nota"', /Nenhuma nota ligada \(no recebimento foi digitado "88005 serie 1"\)/.test(j), j.slice(0, 500));
    confere('S3: a candidata do número digitado traz o selo, a diferença e o veredito de "se ligar"', /Nota 88005\/1/.test(j) && /é o número digitado no recebimento/.test(j) && /o valor da nota é igual ao do pedido/.test(j) && /se ligar: dentro da tolerância/.test(j), j.slice(0, 900));
    confere('S3: a candidata de outro fornecedor avisa "fornecedor diferente" e "já ligada a PC-00555"', /fornecedor diferente/.test(j) && /já ligada a PC-00555/.test(j) && /se ligar: fora da tolerância/.test(j), j.slice(0, 1200));
    await foto(page, 's3-janela');
    let antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box .acn-fent-sug')].find(x => x.innerText.includes('Nota 88005/1')); [...b.querySelectorAll('button')].find(x => /Ligar esta nota/.test(x.innerText)).click(); });
    await espera(900);
    let g = rpcGravadas(gravacoes, antes, 'compras_nota_ligar');
    confere('S3: ligar manda a ação, o pedido, o fornecedor do pedido e a chave da nota', g.length === 1 && g[0].p.acao === 'ligar' && g[0].p.pedido_id === 'p4' && g[0].p.cotacao_id === 'c4' && g[0].p.chave === 'K88005' && !('motivo' in g[0].p), JSON.stringify(g));
    confere('S3: a janela fecha e a tela diz o que ligou', !(await page.$('.acn-fcad-box')) && /Nota 88005\/1 ligada ao pedido PC-00104 \(BETA ELETRICA INVENTADA\)/.test(await texto(page)), (await texto(page)).slice(0, 400));

    // ═══ S3b: nota de outro fornecedor liga, mas avisa ═══
    await naLinha(page, 'PC-00107', 'Ligar…'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
    antes = gravacoes.length;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box .acn-fent-sug')].find(x => x.innerText.includes('Nota 99001/1')); [...b.querySelectorAll('button')].find(x => /Ligar esta nota/.test(x.innerText)).click(); });
    await espera(900);
    t = await texto(page);
    confere('S3b: a ligação à nota de outro fornecedor vai ao banco e a tela avisa em âmbar o que o banco avisou', rpcGravadas(gravacoes, antes, 'compras_nota_ligar').length === 1 && /Atenção: O fornecedor da nota não é o do pedido/.test(t), t.slice(0, 500));

    // ═══ S4: desligar com motivo ═══
    await chip(page, 'Todos'); await espera(300);
    await naLinha(page, 'PC-00101', 'Notas'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
    j = await janela(page);
    confere('S4: a janela da nota ligada mostra o veredito, a origem "à mão" e quem ligou', /Fora da tolerância de 2%: a nota está 9,41% abaixo do pedido/.test(j) && /ligada à mão por PESSOA INVENTADA/.test(j) && /valor sem frete: R\$\s*2\.503,97/.test(j), j.slice(0, 800));
    antes = gravacoes.length;
    await page.evaluate(() => { [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim() === 'Desligar').click(); });
    await esperarPergunta(page);
    await page.type('.acn-dialogo-campo', 'no'); await clicar(page, 'Confirmar', '.acn-dialogo'); await espera(500);
    confere('S4: motivo curto não grava e a janela diz o que falta', rpcGravadas(gravacoes, antes, 'compras_nota_ligar').length === 0 && /Diga o motivo \(5 letras ou mais\)\. Nada foi desligado/.test(await janela(page)), (await janela(page)).slice(0, 500));
    await page.evaluate(() => { [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim() === 'Desligar').click(); });
    await esperarPergunta(page);
    await page.type('.acn-dialogo-campo', 'nota era do outro pedido'); await clicar(page, 'Confirmar', '.acn-dialogo'); await espera(900);
    g = rpcGravadas(gravacoes, antes, 'compras_nota_ligar');
    confere('S4: desligar manda a ação, o pedido, a chave e o motivo', g.length === 1 && g[0].p.acao === 'desligar' && g[0].p.pedido_id === 'p1' && g[0].p.chave === 'K15311' && g[0].p.motivo === 'nota era do outro pedido', JSON.stringify(g));
    confere('S4: a janela fecha e a tela diz que desligou', !(await page.$('.acn-fcad-box')) && /Nota 15311\/1 desligada do pedido PC-00101/.test(await texto(page)));

    // ═══ S5: o banco recusa (alguém ligou antes) ═══
    modoGravacao = 'erro';
    await chip(page, 'Sem nota'); await espera(300);
    await naLinha(page, 'PC-00104', 'Ligar…'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box .acn-fent-sug')].find(x => x.innerText.includes('Nota 88005/1')); [...b.querySelectorAll('button')].find(x => /Ligar esta nota/.test(x.innerText)).click(); });
    await espera(900);
    j = await janela(page);
    confere('S5: a recusa do banco aparece na janela, que continua aberta, com o botão de ler de novo', /Esta nota já está ligada a este fornecedor do pedido/.test(j) && (await botaoDaJanela(page, 'Fechar e ler de novo')).existe, j.slice(0, 500));
    modoGravacao = 'ok';
    confere('S5: os blocos da janela têm espaço entre si', await page.evaluate(() => { const l = [...document.querySelector('.acn-fcad-box .acn-vn-janela-meio').children].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect()); return l.length > 2 && l.slice(1).every((r, i) => r.top - l[i].bottom >= 10); }));
    await clicar(page, 'Fechar', '.acn-fcad-box'); await espera(300);

    // ═══ S6: "Ligar as que batem" ═══
    await chip(page, 'Para olhar'); await espera(200);
    antes = gravacoes.length;
    await clicar(page, 'Ligar as que batem', '.acn-main'); await espera(1000);
    const s = rpcGravadas(gravacoes, antes, 'compras_notas_ligar_sozinhas');
    t = await texto(page);
    confere('S6: a busca automática vai ao banco sem lista de pedidos (todos os recentes)', s.length === 1 && !('p_pedido_ids' in s[0]), JSON.stringify(s));
    confere('S6: a tela diz quantas ligou e quantas ficaram ambíguas', /2 nota\(s\) ligada\(s\) sozinhas/.test(t) && /1 ficou\(aram\) sem ligar porque mais de uma nota tem o número/.test(t), t.slice(0, 500));

    // ═══ S7: a tolerância ═══
    await clicar(page, 'Tolerância', '.acn-main'); await page.waitForSelector('.acn-fcad-box-p'); await espera(500);
    j = await janela(page);
    confere('S7: a janela mostra a tolerância de agora, quem a definiu e o motivo', /2% \(para mais ou para menos\)/.test(j) && /MATHEUS SPINELLI/.test(j) && /Valor de partida/.test(j), j.slice(0, 600));
    confere('S7: de partida o botão está desligado (o valor é o de agora e falta o motivo)', (await botaoDaJanela(page, 'Mudar a tolerância')).desligado === true);
    await escrever(page, 'input[aria-label="Nova tolerância"]', '3'); await escrever(page, 'input[aria-label="Motivo da mudança"]', 'ok'); await espera(200);
    confere('S7: motivo curto mantém o botão desligado e a janela diz por quê', (await botaoDaJanela(page, 'Mudar a tolerância')).desligado === true && /Diga o motivo da mudança/.test(await janela(page)));
    await escrever(page, 'input[aria-label="Nova tolerância"]', '60'); await escrever(page, 'input[aria-label="Motivo da mudança"]', 'o Financeiro aceita'); await espera(200);
    confere('S7: acima de 50% desliga o botão', (await botaoDaJanela(page, 'Mudar a tolerância')).desligado === true && /entre 0 e 50/.test(await janela(page)));
    await escrever(page, 'input[aria-label="Nova tolerância"]', '3,5'); await espera(200);
    confere('S7: com valor e motivo bons o botão liga', (await botaoDaJanela(page, 'Mudar a tolerância')).desligado === false);
    antes = gravacoes.length;
    await clicar(page, 'Mudar a tolerância', '.acn-fcad-box-p'); await espera(900);
    const tg = rpcGravadas(gravacoes, antes, 'compras_tolerancia_gravar');
    confere('S7: grava o número (com ponto) e o motivo', tg.length === 1 && tg[0].p_pct === 3.5 && tg[0].p_motivo === 'o Financeiro aceita', JSON.stringify(tg));
    confere('S7: a janela fecha e a tela diz a nova tolerância', !(await page.$('.acn-fcad-box-p')) && /Tolerância mudada para 3,5%/.test(await texto(page)));

    // ═══ S8: a leitura falha ═══
    modoConferencia = 'erro';
    await clicar(page, 'Atualizar', '.acn-main'); await espera(1200);
    t = await texto(page);
    confere('S8: leitura recusada diz que falhou, com "Tentar de novo", e nunca "nenhum pedido"', /Não foi possível ler a conferência/.test(t) && /Tentar de novo/.test(t) && /Os pedidos não foram lidos/.test(t) && !/Nenhum pedido comprado ou recebido/.test(t), t.slice(0, 500));
    confere('S8: os cartões mostram "—" e não zero', /Para olhar\s*—/.test(t) && /Sem nota\s*—/.test(t), t.slice(0, 400));
    modoConferencia = 'ok';
    await clicar(page, 'Tentar de novo', '.acn-main'); await espera(1200);
    confere('S8: com a leitura de volta a lista volta', (await pedidosNaTela(page)).length > 0);

    // ═══ S9: telas estreitas ═══
    await chip(page, 'Todos');
    for (const [largura, altura] of [[1280, 900], [1024, 800], [820, 1100], [768, 1000], [390, 800], [360, 740]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirPedidos(page);
      await chip(page, 'Todos'); await espera(300);
      confere(`S9: ${largura} px: a lista não ganha rolagem lateral`, await semRolagemLateral(page));
      const sobra = await page.evaluate(() => { const r = document.querySelector('.acn-fpro-tabela').closest('.acn-rolagem'); return { sobra: r.scrollWidth - r.clientWidth, fora: [...r.querySelectorAll('td, button')].filter(e => e.getBoundingClientRect().right > r.getBoundingClientRect().right + 1).map(e => e.tagName).slice(0, 3) }; });
      confere(`S9: ${largura} px: a tabela cabe inteira, sem coluna escondida atrás de "Ações"`, sobra.sobra <= 1 && sobra.fora.length === 0, JSON.stringify(sobra));
      await page.evaluate(() => document.querySelector('.acn-fpro-tabela').scrollIntoView({ block: 'start' })); await espera(300);
      await foto(page, 's9-lista-' + largura);
      await naLinha(page, 'PC-00104', 'Ligar…'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
      const fora = await page.evaluate(() => { const c = document.querySelector('.acn-fcad-box').getBoundingClientRect(); return [...document.querySelectorAll('.acn-fcad-box button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.innerText).slice(0, 3); });
      confere(`S9: ${largura} px: nada da janela passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's9-janela-' + largura);
      await clicar(page, 'Fechar', '.acn-fcad-box'); await espera(200);
    }
    await page.setViewport({ width: 1500, height: 900 });

    const graves = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of [45]\d\d|Histórico de alterações NÃO gravado/.test(e));
    confere('sem erro de console nem exceção de página', graves.length === 0 && falhasDePagina.length === 0, JSON.stringify([graves.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
    await foto(page, 'excecao').catch(() => {});
  } finally {
    await ctx.browser.close();
  }

  // ═══ S10: quem não vê valores ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin', ver_valores: false }, simular: (url, r) => {
    const s = simular(url, r);
    if (s && /rpc\/compras_conferencia(\?|$)/.test(url) && s.body && s.body.linhas) return { status: 200, body: { tolerancia_pct: 2, ver_valores: false, linhas: LINHAS.map(l => ({ ...l, valor_pedido: null, valor_nota: null, notas: l.notas.map(n => ({ ...n, valor_nf: null })) })) } };
    return s;
  }, escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  try {
    await abrirPedidos(semValores.page);
    const t = await texto(semValores.page);
    const cabecalhos = await semValores.page.evaluate(() => [...document.querySelectorAll('.acn-fpro-tabela th')].map(x => x.innerText.trim().toLowerCase()));
    confere('S10: sem "Ver valores" não há coluna de valores nem número em reais; o veredito continua', !/R\$/.test(t) && !cabecalhos.includes('pedido × nota') && /Fora −9,41%/.test(t), JSON.stringify(cabecalhos) + ' ' + t.slice(0, 300));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S10): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
