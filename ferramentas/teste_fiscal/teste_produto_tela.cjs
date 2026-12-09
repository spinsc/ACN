// Teste de NAVEGADOR da visão "Produtos" da aba Notas de entrada (09/12/2026, E4: o de-para do produto das notas). TODA gravação é abortada ou respondida pelo próprio teste
// (padrão do projeto): só se confere o que SERIA gravado. Notas, produtos, itens, fornecedores e pedidos são INVENTADOS.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const ALFA = '00000000000191', BETA = '05481897000136';
const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => { const b = '42' + '2611' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };

const item = (id, codigo, nome, unidade, extra = {}) => ({ id, codigo, nome, unidade, ncm: null, ativo: true, eh_conjunto_instalacao: false, ...extra });
const ITENS = [
  item('i-rack', '9001', 'RACK DE TETO INVENTADO PRETO', 'UN'),
  item('i-abr', '9002', 'ABRACADEIRA DE NYLON PRETA 280 X 4,8', 'UN'),
  item('i-valv', '9003', 'VALVULA INVENTADA AZUL', 'UN'),
  item('i-cabo', '9004', 'CABO FLEX 0,75 MM VERMELHO', 'MT'),
  item('i-pano', '9005', 'PANO DE LIMPEZA INVENTADO', 'UN'),
  item('i-conj', '1687', 'CONJUNTO ELETRICO', 'UN', { eh_conjunto_instalacao: true }),
];
const prod = (cnpj, fornecedor, codigo, unidade, descricao, valor, extra = {}) => ({ cnpj, codigo, unidade, fornecedor, descricao, ncm: '', ultima_quantidade: 3, notas: 1, numeros: [10], quantidade: 3, valor, ultima: '2026-11-20', grupo: 'material', ...extra });
const PRODUTOS = [
  prod(ALFA, 'ALFA PECAS INVENTADA', 'R1', 'UN', 'RACK DE TETO INVENTADO PRETO', 5000),
  prod(ALFA, 'ALFA PECAS INVENTADA', 'A1', 'CE', 'ABRACADEIRA NYLON PRETA 280X4,8', 900),
  prod(ALFA, 'ALFA PECAS INVENTADA', 'V1', 'UN', 'VALVULA INVENTADA AZUL (C) 100 UNIDADES', 400),
  prod(BETA, 'BETA ELETRICA INVENTADA', 'C1', 'MT', 'CABO FLEXIVEL 750V 0.75MM VM', 800),
  prod(BETA, 'BETA ELETRICA INVENTADA', 'C2', 'UN', 'PECA ANTIGA COM OUTRO NOME AGORA', 100),
  prod(BETA, 'BETA ELETRICA INVENTADA', 'U1', 'UN', 'PANO DE LIMPEZA INVENTADO', 50, { grupo: 'outros' }),
  prod(BETA, 'BETA ELETRICA INVENTADA', 'S1', 'UN', 'PRODUTO DE NOTA SEM TIPO', 20, { grupo: 'sem_tipo' }),
  prod(BETA, 'BETA ELETRICA INVENTADA', 'X1', 'UN', 'VEICULO EM REMESSA INVENTADO', 90000, { grupo: 'remessa' }),
];
const LIGADO_EM = '2026-12-08T15:00:00.123456+00:00';
const LIGACAO = { cnpj: BETA, codigo: 'C2', unidade: 'UN', situacao: 'ligado', item_id: 'i-pano', fator: '1.000000', descricao: 'CABO ESPIRAL 12 MM PRETO', ligado_em: LIGADO_EM, quem: 'PESSOA INVENTADA', item_codigo: '9005', item_nome: 'PANO DE LIMPEZA INVENTADO', item_unidade: 'UN', item_ativo: true };
const PEDIDOS = [{ cnpj: ALFA, item_id: 'i-valv', pedido: 'PC-00999', nfs: ['10'] }, { cnpj: ALFA, item_id: 'i-cabo', pedido: 'PC-00999', nfs: ['10'] }];

const NOTA = { id: 'id10', chave: chaveDe(ALFA, 10), emitente_cnpj: ALFA, emitente_nome: 'ALFA PECAS INVENTADA', emitente_uf: 'SP', modelo: '55', serie: 1, numero: 10, emissao_dia: '2026-11-20',
  destinatario_doc: '73628307000105', empresa: 'ACN', natureza: 'VENDA', fin_nfe: '1', autorizada: true, cstat: '100', qtd_itens: 3, qtd_parcelas: 0, bloqueios: 0, alertas: 0, regras: [], arquivo: 'n10.xml', inf_adicional: '' };

let modo = 'ok';            // 'ok' | 'erro' (a leitura dos produtos)
let modoGravacao = 'ok';    // 'ok' | 'erro'
let modoItens = 'ok';       // 'ok' | 'erro' (o cadastro de itens)
let modoLigacoes = 'ok';    // 'ok' | 'erro' (a coluna da janela da nota)
const simular = (url) => {
  const certo = (body) => ({ status: 200, body });
  const boom = { status: 500, body: { message: 'boom', code: 'XX000' } };
  if (/rpc\/fiscal_produtos_das_notas/.test(url)) return modo === 'erro' ? boom : certo({ produtos: PRODUTOS, ligacoes: [LIGACAO], pedidos: PEDIDOS });
  if (/\/rest\/v1\/cadastro_itens\?.*eh_conjunto_instalacao/.test(url)) return modoItens === 'erro' ? boom : certo(ITENS);
  if (/\/rest\/v1\/cadastro_itens\?select=id,codigo,nome,unidade&id=in/.test(url.replace(/ /g, ''))) return certo(ITENS.filter(i => url.includes(i.id)));
  if (/\/rest\/v1\/fiscal_produtos_fornecedor\?/.test(url)) return modoLigacoes === 'erro' ? boom : certo([{ codigo: 'R1', unidade: 'UN', situacao: 'ligado', fator: '1', item_id: 'i-rack' }, { codigo: 'A1', unidade: 'CE', situacao: 'ligado', fator: '100', item_id: 'i-abr' }, { codigo: 'V1', unidade: 'UN', situacao: 'nao_e_item', fator: null, item_id: null }]);
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return certo([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN', cnpj: '73628307000105', crt: 3, ativo: true, uf: 'SC' }]);
  if (/\/rest\/v1\/fiscal_entradas\?/.test(url)) return certo([NOTA]);
  if (/rpc\/fiscal_entradas_cfops/.test(url)) return certo({ [NOTA.chave]: ['5102'] });
  if (/\/rest\/v1\/fiscal_entradas_itens\?/.test(url)) return certo([
    { chave: NOTA.chave, n: 1, codigo: 'R1', descricao: 'RACK DE TETO INVENTADO PRETO', ncm: '', unidade: 'UN', quantidade: '3' },
    { chave: NOTA.chave, n: 2, codigo: 'A1', descricao: 'ABRACADEIRA NYLON PRETA 280X4,8', ncm: '', unidade: 'ce', quantidade: '3' },
    { chave: NOTA.chave, n: 3, codigo: 'V1', descricao: 'VALVULA INVENTADA AZUL', ncm: '', unidade: 'UN', quantidade: '3' },
    { chave: NOTA.chave, n: 4, codigo: 'Z9', descricao: 'PECA SEM RESPOSTA', ncm: '', unidade: 'UN', quantidade: '1' },
  ]);
  if (/\/rest\/v1\/fiscal_(entradas_[a-z_]+|ctes[a-z_]*|servicos[a-z_]*)\?/.test(url)) return certo([]);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (!/rpc\/fiscal_produto_ligar/.test(url)) return null;
  return modoGravacao === 'erro' ? { status: 400, body: { message: 'Outra pessoa mexeu neste produto enquanto a tela estava aberta. Leia de novo.', code: 'LP002' } } : { status: 200, body: { situacao: 'ok' } };
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = (page) => page.evaluate(() => (document.querySelector('.acn-fcad-box')?.innerText || '').replace(/\s+/g, ' '));
const clicar = (page, rotulo, dentro = 'body') => page.evaluate((r, d) => { const b = [...document.querySelector(d).querySelectorAll('button')].find(x => (x.innerText || '').trim() === r || x.getAttribute('aria-label') === r); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo, dentro);
const linha = (page, parte) => page.evaluate((p) => { const r = [...document.querySelectorAll('.acn-fpro-tabela tbody tr:not(.acn-fpro-forn)')].find(x => x.innerText.includes(p)); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }, parte);
const naLinha = (page, parte, rotulo) => page.evaluate((p, r) => { const tr = [...document.querySelectorAll('.acn-fpro-tabela tbody tr')].find(x => x.innerText.includes(p)); const b = tr && [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim() === r); if (b) { b.click(); return true; } return false; }, parte, rotulo);
const botao = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim() === r); return b ? { existe: true, desligado: b.disabled } : { existe: false }; }, rotulo);
// Seleciona tudo com Ctrl+A antes de apagar: o triplo clique do puppeteer apagava só a última letra.
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); await espera(250); };
const ligadas = (gravacoes, desde) => gravacoes.slice(desde).filter(g => /rpc\/fiscal_produto_ligar/.test(g.url)).map(g => JSON.parse(g.corpo).p);
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const abrirProdutos = async (page) => {
  await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 30000 });
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Produtos'); if (b) b.click(); });
  await page.waitForFunction(() => /A ligar/.test(document.querySelector('.acn-main')?.innerText || '') && !/Lendo os produtos/.test(document.body.innerText) && !!document.querySelector('.acn-fpro-tabela'), { timeout: 20000 });
  await espera(500);
};

(async () => {
  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: (url) => gravar(url) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ P1: a fila ═══
    await abrirProdutos(page);
    let t = await texto(page);
    confere('P1: a visão abre na fila de material a ligar: 3 da ALFA e 1 da BETA, sem remessa, sem uso e consumo, sem os já ligados', /A ligar\s*4\s*de 5 produto/i.test(t), t.slice(0, 700));
    const fornecedores = await page.evaluate(() => [...document.querySelectorAll('.acn-fpro-tabela tr.acn-fpro-forn strong')].map(x => x.innerText));
    confere('P1: os fornecedores vêm do que vale mais (ALFA antes de BETA)', JSON.stringify(fornecedores) === JSON.stringify(['ALFA PECAS INVENTADA', 'BETA ELETRICA INVENTADA']), JSON.stringify(fornecedores));
    confere('P1: a remessa de veículo e o uso e consumo não entram na fila de partida', (await linha(page, 'VEICULO EM REMESSA')) === '' && (await linha(page, 'PANO DE LIMPEZA INVENTADO cód')) === '' && (await linha(page, 'NOTA SEM TIPO')) === '');
    confere('P1: cada linha traz a sugestão pelo nome', /Sugestão: 9001 — RACK DE TETO INVENTADO PRETO/.test(await linha(page, 'RACK DE TETO')) && /Sugestão: 9004 — CABO FLEX/.test(await linha(page, 'CABO FLEXIVEL')), await linha(page, 'CABO FLEXIVEL'));
    confere('P1: avisa que há produto de nota sem tipo', /1 produto\(s\) vêm de notas ainda sem tipo/.test(t));
    confere('P1: só olhar não grava nada', ligadas(gravacoes, 0).length === 0);
    await foto(page, 'p1-fila');

    // ═══ P2: a janela, com a sugestão certa já marcada ═══
    await naLinha(page, 'RACK DE TETO', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box'); await espera(400);
    let j = await janela(page);
    confere('P2: o nome igual já vem escolhido, com fator 1 e a conta da última nota', /Item escolhido 9001/i.test(j) && (await page.$eval('input[aria-label="Fator de conversão"]', e => e.value)) === '1' && /Na última nota: 3 UN = 3 UN/.test(j), j.slice(0, 900));
    let antes = gravacoes.length;
    await clicar(page, 'Ligar', '.acn-fcad-box'); await espera(900);
    let g = ligadas(gravacoes, antes);
    confere('P2: Ligar manda o fornecedor, o código, a unidade, o item, o fator 1 e nada de anterior', g.length === 1 && g[0].cnpj === ALFA && g[0].codigo === 'R1' && g[0].unidade === 'UN' && g[0].situacao === 'ligado' && g[0].item_id === 'i-rack' && g[0].fator === 1 && g[0].antes === null, JSON.stringify(g));
    confere('P2: a janela fecha e a tela diz o que ligou', !(await page.$('.acn-fcad-box')) && /ligado ao item 9001 \(1 UN = 1 UN\)/.test(await texto(page)));

    // ═══ P3: cento vira 100 ═══
    await naLinha(page, 'ABRACADEIRA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box'); await espera(400);
    if (!/Item escolhido/i.test(await janela(page))) { await page.click('.acn-fcad-box .acn-fent-sug'); await espera(300); }
    j = await janela(page);
    confere('P3: 1 CE da nota já vem como 100 unidades, e 3 CE = 300', (await page.$eval('input[aria-label="Fator de conversão"]', e => e.value)) === '100' && /Na última nota: 3 CE = 300 UN/.test(j), j.slice(0, 900));
    await clicar(page, 'Cancelar', '.acn-fcad-box'); await espera(300);

    // ═══ P4: dúvida de pacote: não chuta ═══
    await naLinha(page, 'VALVULA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box'); await espera(400);
    if (!/Item escolhido/i.test(await janela(page))) { await page.click('.acn-fcad-box .acn-fent-sug'); await espera(300); }
    j = await janela(page);
    confere('P4: com "100 unidades" na descrição e UN na nota o fator fica em branco, a tela pergunta e o Ligar fica desligado', (await page.$eval('input[aria-label="Fator de conversão"]', e => e.value)) === '' && /uma peça \(1\) ou o pacote inteiro \(100\)/.test(j) && (await botao(page, 'Ligar')).desligado === true, j.slice(0, 1200));
    confere('P4: o item do pedido de compra desta nota aparece à parte, com o aviso quando não bate', /No pedido de compra desta nota/i.test(j) && /PC-00999/.test(j) && /9004 — CABO FLEX/.test(j) && /Atenção: cor diferente/.test(j), j.slice(0, 1400));
    await escrever(page, 'input[aria-label="Fator de conversão"]', '0');
    confere('P4: zero não vale', /número maior que zero/.test(await janela(page)) && (await botao(page, 'Ligar')).desligado === true);
    await escrever(page, 'input[aria-label="Fator de conversão"]', '1,5');
    await foto(page, 'p4-janela');
    antes = gravacoes.length;
    await clicar(page, 'Ligar', '.acn-fcad-box'); await espera(900);
    g = ligadas(gravacoes, antes);
    confere('P4: "1,5" vai como 1.5', g.length === 1 && g[0].codigo === 'V1' && g[0].item_id === 'i-valv' && g[0].fator === 1.5, JSON.stringify(g));

    // ═══ P5: escolher outro item pela busca ═══
    await naLinha(page, 'RACK DE TETO', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box'); await espera(400);
    await page.click('.acn-fcad-box .acn-selbusca-btn'); await espera(200);
    await page.type('.acn-fcad-box .acn-selbusca-campo', 'conjunto'); await espera(300);
    confere('P5: o Conjunto Elétrico não é oferecido', /Nada encontrado/.test(await page.evaluate(() => document.querySelector('.acn-selbusca-lista')?.innerText || '')));
    await escrever(page, '.acn-fcad-box .acn-selbusca-campo', '9004');
    await page.evaluate(() => document.querySelector('.acn-selbusca-op')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))); await espera(400);
    j = await janela(page);
    confere('P5: metro por unidade não tem fator conhecido: fica em branco e a tela explica', /Item escolhido 9004/i.test(j) && (await page.$eval('input[aria-label="Fator de conversão"]', e => e.value)) === '' && /não sabe converter UN em MT/.test(j), j.slice(0, 1200));
    confere('P5: a cor diferente do que está na nota é avisada em vermelho', /Atenção: cor diferente/.test(j) && !!(await page.$('.acn-fcad-box .acn-faixa.tom-erro')));
    await clicar(page, 'Cancelar', '.acn-fcad-box'); await espera(300);

    // ═══ P6: "não é nosso", desfazer e conferir ═══
    antes = gravacoes.length;
    await naLinha(page, 'CABO FLEXIVEL', 'Não é nosso'); await espera(900);
    g = ligadas(gravacoes, antes);
    confere('P6: "Não é nosso" grava sem item e sem fator', g.length === 1 && g[0].codigo === 'C1' && g[0].unidade === 'MT' && g[0].situacao === 'nao_e_item' && g[0].item_id === null && g[0].fator === null, JSON.stringify(g));
    await clicar(page, 'Conferir'); await espera(500);
    const conferir = await linha(page, 'PECA ANTIGA');
    confere('P6: a descrição que mudou pede conferência e diz como era', /CABO ESPIRAL 12 MM PRETO/.test(conferir) && /Conferir/.test(conferir) && /Desfazer/.test(conferir), conferir);
    antes = gravacoes.length;
    await naLinha(page, 'PECA ANTIGA', 'Desfazer'); await espera(900);
    g = ligadas(gravacoes, antes);
    confere('P6: Desfazer manda o horário que a tela leu', g.length === 1 && g[0].situacao === 'desligado' && g[0].antes === LIGADO_EM && g[0].item_id === null, JSON.stringify(g));

    // ═══ P7: filtros ═══
    await clicar(page, 'A ligar'); await espera(300);
    await page.select('select[aria-label="Grupo dos produtos"]', 'outros'); await espera(400);
    confere('P7: o grupo "uso, consumo e ativo" mostra só o dele', /PANO DE LIMPEZA/.test(await linha(page, 'uso, consumo ou ativo')) && (await linha(page, 'RACK DE TETO')) === '');
    await page.select('select[aria-label="Grupo dos produtos"]', 'material'); await espera(300);
    await escrever(page, 'input[aria-label="Buscar produto"]', 'cabo');
    confere('P7: a busca filtra', (await linha(page, 'CABO FLEXIVEL')) !== '' && (await linha(page, 'RACK DE TETO')) === '');
    await escrever(page, 'input[aria-label="Buscar produto"]', '');

    // ═══ P8: o banco recusa ═══
    modoGravacao = 'erro';
    await naLinha(page, 'RACK DE TETO', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box'); await espera(400);
    await clicar(page, 'Ligar', '.acn-fcad-box'); await espera(900);
    j = await janela(page);
    confere('P8: a recusa aparece na janela, em vermelho, com "Fechar e ler de novo", e a janela não diz que ligou', /Outra pessoa mexeu neste produto/.test(j) && /Fechar e ler de novo/.test(j) && !/ligado ao item/.test(await texto(page)), j.slice(0, 700));
    await clicar(page, 'Fechar e ler de novo', '.acn-fcad-box'); await espera(900);
    confere('P8: o botão fecha a janela e relê', !(await page.$('.acn-fcad-box')) && (await linha(page, 'RACK DE TETO')) !== '');
    modoGravacao = 'ok';

    // ═══ P9: a coluna "Nosso item" na janela da nota ═══
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => /^Notas(\s*\d+)?$/.test((x.innerText || '').trim()) && x.closest('.acn-chips')); if (b) b.click(); });
    await espera(600);
    await clicar(page, 'Abrir'); await page.waitForSelector('.acn-fcad-box'); await espera(1200);
    j = await janela(page);
    confere('P9: a janela da nota mostra o nosso item de cada produto, o "não é item nosso" e não inventa o que não tem resposta', /Nosso item/i.test(j) && /9001/.test(j) && /9002/.test(j) && /não é item nosso/.test(j) && /PECA SEM RESPOSTA/.test(j), j.slice(0, 1500));
    await foto(page, 'p9-nota');
    await clicar(page, 'Fechar', '.acn-fcad-box'); await espera(300);
    modoLigacoes = 'erro';
    await clicar(page, 'Abrir'); await page.waitForSelector('.acn-fcad-box'); await espera(1200);
    confere('P9: ligações não lidas aparecem como "não lido", nunca como sem item', /não lido/.test(await janela(page)));
    await clicar(page, 'Fechar', '.acn-fcad-box'); modoLigacoes = 'ok';

    // ═══ P10: leitura que falha ═══
    modo = 'erro';
    await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 30000 });
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Produtos'); if (b) b.click(); });
    await page.waitForFunction(() => /Não foi possível ler os produtos/.test(document.body.innerText), { timeout: 20000 });
    t = await texto(page);
    confere('P10: leitura recusada fica em vermelho, os números mostram "sem leitura" e nunca "Nada a ligar"', /Os produtos não foram lidos/.test(t) && /sem leitura/i.test(t) && !/Nada a ligar/.test(t) && /Tentar de novo/.test(t), t.slice(0, 700));
    modo = 'ok'; modoItens = 'erro';
    await abrirProdutos(page);
    t = await texto(page);
    confere('P10: sem o cadastro de itens avisa e não oferece "Ligar…"', /Não foi possível ler o cadastro de itens/.test(t) && !/Ligar…/.test(t), t.slice(0, 700));
    modoItens = 'ok';

    // ═══ P11: telas estreitas ═══
    for (const [largura, altura] of [[1280, 900], [1024, 800], [820, 1100], [768, 1000], [390, 800], [360, 740]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirProdutos(page);
      confere(`P11: ${largura} px: a fila não ganha rolagem lateral`, await semRolagemLateral(page));
      const sobra = await page.evaluate(() => { const r = document.querySelector('.acn-fpro-tabela').closest('.acn-rolagem'); return { sobra: r.scrollWidth - r.clientWidth, fora: [...r.querySelectorAll('td, button')].filter(e => e.getBoundingClientRect().right > r.getBoundingClientRect().right + 1).map(e => (e.innerText || '').slice(0, 30)).slice(0, 5) }; });
      confere(`P11: ${largura} px: a tabela cabe inteira, sem coluna escondida atrás de "Ações"`, sobra.sobra <= 1 && sobra.fora.length === 0, JSON.stringify(sobra));
      await page.evaluate(() => document.querySelector('.acn-fpro-tabela').scrollIntoView({ block: 'start' })); await espera(300);
      await foto(page, 'p11-fila-' + largura);
      await naLinha(page, 'VALVULA', 'Ligar…');
      await page.waitForSelector('.acn-fcad-box'); await espera(500);
      const fora = await page.evaluate(() => { const c = document.querySelector('.acn-fcad-box').getBoundingClientRect(); return [...document.querySelectorAll('.acn-fcad-box button, .acn-fcad-box input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.innerText || e.getAttribute('aria-label')); });
      confere(`P11: ${largura} px: nada da janela passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 'p11-janela-' + largura);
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

  // ═══ quem não vê valores ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin', ver_valores: false }, simular: (url) => simular(url), escritaSimulada: (url) => gravar(url) });
  try {
    await abrirProdutos(semValores.page);
    const t = await texto(semValores.page);
    const cabecalhos = await semValores.page.evaluate(() => [...document.querySelectorAll('.acn-fpro-tabela th')].map(x => x.innerText.trim().toLowerCase()));
    confere('P12: sem "Ver valores" não há coluna, número nem total em reais', !/R\$/.test(t) && !cabecalhos.includes('valor') && !/Valor já resolvido/i.test(t), JSON.stringify(cabecalhos) + ' ' + t.slice(0, 300));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste P12): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
