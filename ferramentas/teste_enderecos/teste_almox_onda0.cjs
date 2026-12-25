// A Onda 0 do Almoxarifado na tela (plano de 11/12/2026), com OPs INVENTADAS e toda gravação simulada (nada chega ao banco):
// 1) FALTA MATERIAL: clique duplo grava UMA vez; sem descrição não grava; com a OP mudada (0 linhas) não diz que deu certo e a janela fica;
// 2) KITING 100%: clique duplo grava UMA vez; a etapa mudou (lida antes de baixar) não grava nada; com a baixa do estoque falhando o kit FECHA, a OP leva a marca e o aviso vermelho aparece;
// 3) a faixa vermelha das OPs com baixa pendente e o "Refazer a baixa" (deu certo: tira a marca; falhou de novo: mantém e avisa);
// 4) EMBALAR: clicar fora fecha a janela intacta e, com algo digitado, pergunta antes (14/12/2026), "Cancelar" só pergunta se a janela foi mexida; o pedido de frete que NÃO abriu vira faixa vermelha com "Tentar de novo" (e nunca abre dois).
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_almox_onda0.cjs [pasta das fotos]    (SO=1,2,3,4 roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const ITEM = uuid(900);
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'A99' + n + '.2612', opl_norm: 'a99' + n + '.2612', ...extra });
const OP_FALTA = op(31);                                                                          // adaptação simples: falta, pendência, kit sem BOM
const OP_BOM = op(32, { bom_itens: [{ item_id: ITEM, nome: 'ZZ CABO', codigo: 'ZZ1', unidade: 'UN', quantidade: 2 }] });   // kit com um item cadastrado (a baixa pode falhar)
const OP_ENVIO = op(33, { fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1',
  destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' });
const MARCA = (erros, extra) => ({ em: '2026-12-11T10:00:00Z', por: 'ZZTESTE', erros, ...extra });
const OP_M1 = op(34, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', kit_conferencia: { linhas: [], baixa_pendente: MARCA(['ZZ CABO: sem conexão']) } });                                    // refazer dá certo
const OP_M2 = op(35, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', kit_conferencia: { linhas: [{ item_id: ITEM, nome: 'ZZ CABO', planejado: 2, separado: 2, unidade: 'UN' }], baixa_pendente: MARCA(['ZZ CABO: sem conexão']) } });   // refazer falha de novo
const TODAS = [OP_FALTA, OP_BOM, OP_ENVIO, OP_M1, OP_M2];

const estado = { fila: [], comMarca: [], statusLido: '', patchVazio: false, recusarMovimentos: false, freteFalha: false, baixaNegativa: false };
const reset = () => Object.assign(estado, { fila: [], comMarca: [], statusLido: '', patchVazio: false, recusarMovimentos: false, freteFalha: false, baixaNegativa: false });

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null/.test(url)) return { body: [] };
    if (/baixa_pendente=not\.is\.null/.test(url)) return { body: estado.comMarca };
    const alvo = TODAS.find(o => url.includes(`id=eq.${o.id}`));
    if (alvo) {
      const lido = estado.statusLido ? { ...alvo, status_geral: estado.statusLido } : alvo;
      if (/select=status_geral(&|$)/.test(url)) return { body: obj ? { status_geral: lido.status_geral } : [{ status_geral: lido.status_geral }] };
      return { body: obj ? lido : [lido] };
    }
    if (/status_geral=in\./.test(url)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/estoque_movimentos\?/.test(url)) return estado.recusarMovimentos ? { status: 500, body: { message: 'falha simulada do estoque' } } : { body: [] };
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos)\?/.test(url)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(url)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return estado.patchVazio ? { body: [] } : { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/pcp_fretes/.test(url) && metodo === 'POST') return estado.freteFalha ? { status: 500, body: { message: 'falha simulada do frete' } } : { status: 201, body: [{ id: uuid(777) }] };
  if (/\/rest\/v1\/rpc\/estoque_baixar_kit/.test(url)) {
    if (estado.recusarMovimentos) return { status: 500, body: { message: 'falha simulada do estoque' } };
    const movimentados = estado.baixaNegativa ? [{ item_id: ITEM, nome: 'ZZ CABO', delta: 2, tipo: 'saida', saldo_anterior: 1, saldo_depois: -1, negativo: true, estoque_minimo: null, estoque_ideal: null, abaixo_do_minimo: false, tem_inacabado: false }] : [];
    return { body: { ok: true, movimentados, negativos: estado.baixaNegativa ? [{ nome: 'ZZ CABO', saldo: -1 }] : [], nao_encontrados: [], ignorados: 0, sem_cadastro: 0, ja_estavam_certos: 0 } };
  }
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

// ── ajudantes ──
const clicarNaLinha = (page, opl, texto) => page.evaluate((o, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, opl, texto);
// Onda 1 (14/12/2026): 'Falta material' e 'Liberar com pendência' moram no menu ⋯ da linha
const noMenuDaLinha = async (page, opl, texto) => {
  const abriu = await page.evaluate((o) => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o)); const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (!b) return false; b.click(); return true; }, opl);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-menu-item')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase())); if (!b || b.disabled) return false; b.click(); return true; }, texto);
};
const clicarEm = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const cliqueDuplo = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); b.click(); return true;   // os dois no mesmo instante, antes de a tela redesenhar: é o clique duplo de verdade
}, dentro, texto);
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ tom: [...a.classList].find(c => c.startsWith('tom-')), texto: a.innerText.replace(/\s+/g, ' ') })));
const patchesDaOp = (gravacoes) => gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(decodeURIComponent(g.url)));
const logs = (gravacoes) => gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/logs_movimentacao_opl/.test(g.url));
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const abrirAlmox = async (ops, largura = 1500) => {
  reset(); estado.fila = ops;
  const t = await abrir({ largura, altura: 950, simular, escritaSimulada });
  await t.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  return t;
};

async function faltaEPendencia() {
  console.log('1) Falta material e pendência');
  const t = await abrirAlmox([OP_FALTA]);
  const { page, gravacoes, browser } = t;
  try {
    confere('a OP inventada está na fila', await noMenuDaLinha(page, OP_FALTA.opl, 'Falta material'));
    await page.waitForSelector('#alm-falta', { timeout: 15000 });
    gravacoes.length = 0;
    await clicarEm(page, '.modal-box', 'CONFIRMAR FALTA'); await espera(800);
    confere('sem descrição não grava e avisa', patchesDaOp(gravacoes).length === 0 && (await avisos(page)).some(a => /Descreva/.test(a.texto)), (await avisos(page)));
    await page.type('#alm-falta', '  Cabo de 70mm2 — 5m  ');
    gravacoes.length = 0;
    confere('o clique duplo achou o botão', await cliqueDuplo(page, '.modal-box', 'CONFIRMAR FALTA'));
    await espera(2500);
    const p = patchesDaOp(gravacoes);
    confere('clique duplo em CONFIRMAR FALTA grava UMA vez só', p.length === 1, p.length);
    confere('grava a falta com a descrição aparada', p.length === 1 && corpo(p[0]).status_almox === 'Falta de Material' && corpo(p[0]).obs_almox === 'Cabo de 70mm2 — 5m', p.map(corpo));
    confere('e deixa UMA linha de histórico', logs(gravacoes).length === 1, logs(gravacoes).length);
    confere('a gravação só vale se a OP ainda está na etapa que a tela mostrava (conferência no próprio PATCH)', p.length === 1 && /status_geral=eq\.Aguardando Almox/.test(decodeURIComponent(p[0].url)), p.map(g => decodeURIComponent(g.url)));
    confere('a janela fecha depois de gravar', !(await page.$('#alm-falta')));

    // a OP mudou: o banco responde "ok, 0 linhas"
    estado.patchVazio = true; gravacoes.length = 0;
    await noMenuDaLinha(page, OP_FALTA.opl, 'Liberar com pendência');
    await page.waitForSelector('#alm-pend', { timeout: 15000 });
    await page.type('#alm-pend', 'Falta parafuso M10');
    await clicarEm(page, '.modal-box', 'Liberar com pendência'); await espera(2500);
    const av = await avisos(page);
    confere('OP mudada (0 linhas): avisa em vermelho que NADA foi gravado', av.some(a => a.tom === 'tom-erro' && /mudou de etapa/.test(a.texto) && /Nada foi gravado/.test(a.texto)), av);
    confere('a janela fica aberta e não grava histórico', !!(await page.$('#alm-pend')) && logs(gravacoes).length === 0, logs(gravacoes).length);
    await page.screenshot({ path: path.join(FOTOS, 'almox-onda0-1-op-mudou.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function kit() {
  console.log('2) Kiting 100%');
  const t = await abrirAlmox([OP_FALTA, OP_BOM]);
  const { page, gravacoes, browser } = t;
  try {
    confere('abre o kit da OP sem BOM', await clicarNaLinha(page, OP_FALTA.opl, 'KITING 100%'));
    await page.waitForSelector('#alm-seriais-kit', { timeout: 15000 });
    await page.type('#alm-seriais-kit', 'ZZSERIAL1');
    gravacoes.length = 0;
    confere('o clique duplo achou o botão', await cliqueDuplo(page, '.acn-alm-kiting', 'CONFIRMAR KITING'));
    await espera(3500);
    const p = patchesDaOp(gravacoes);
    confere('clique duplo em CONFIRMAR KITING 100% grava UMA vez só', p.length === 1 && corpo(p[0]).status_almox === 'Kit OK', p.map(corpo));
    confere('e deixa UMA linha de histórico', logs(gravacoes).length === 1, logs(gravacoes).length);
    confere('a janela fecha', !(await page.$('.acn-alm-kiting')));

    // a etapa mudou (cancelada, pausada, fluxo trocado): é lida ANTES de baixar o estoque e nada é gravado
    estado.statusLido = 'Cancelado'; gravacoes.length = 0; await limparAlertas(page);
    await clicarNaLinha(page, OP_FALTA.opl, 'KITING 100%');
    await page.waitForSelector('#alm-seriais-kit', { timeout: 15000 });
    await page.type('#alm-seriais-kit', 'ZZSERIAL2');
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(2500);
    const av = await avisos(page);
    confere('etapa mudada: não grava NADA (nem OP nem histórico nem estoque)', gravacoes.length === 0, gravacoes.map(g => g.metodo + ' ' + decodeURIComponent(g.url)));
    confere('e avisa em vermelho que a OP mudou', av.some(a => a.tom === 'tom-erro' && /mudou de etapa/.test(a.texto)), av);
    confere('a janela fica aberta com o que foi digitado', !!(await page.$('.acn-alm-kiting')) && (await page.$eval('#alm-seriais-kit', e => e.value)) === 'ZZSERIAL2');
    estado.statusLido = '';
    confere('Cancelar pergunta antes de perder o digitado', await clicarEm(page, '.acn-alm-kiting', 'Cancelar'));
    await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    const dlg = await page.$eval('.acn-dialogo', e => e.innerText);
    confere('a pergunta fala do que será perdido e do SALVAR SEPARAÇÃO', /Fechar sem gravar/.test(dlg) && /SALVAR SEPARAÇÃO/.test(dlg), dlg);
    await page.click('.acn-dialogo-btn.secundario'); await espera(500);
    confere('"Cancelar" da pergunta mantém a janela', !!(await page.$('.acn-alm-kiting')));
    await clicarEm(page, '.acn-alm-kiting', 'Cancelar'); await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    await page.click('.acn-dialogo-btn:not(.secundario)'); await espera(600);
    confere('confirmar fecha a janela', !(await page.$('.acn-alm-kiting')));

    // janela aberta e NÃO mexida: fecha sem perguntar
    await clicarNaLinha(page, OP_FALTA.opl, 'KITING 100%'); await page.waitForSelector('.acn-alm-kiting', { timeout: 15000 });
    await clicarEm(page, '.acn-alm-kiting', 'Cancelar'); await espera(700);
    confere('janela que ninguém mexeu fecha sem pergunta', !(await page.$('.acn-alm-kiting')) && !(await page.$('.acn-dialogo')));

    // a baixa do estoque falha: o kit FECHA (decisão D1) e a OP leva a marca
    estado.recusarMovimentos = true; gravacoes.length = 0;
    confere('abre o kit da OP com um item cadastrado', await clicarNaLinha(page, OP_BOM.opl, 'KITING 100%'));
    await page.waitForSelector('.acn-opit-chk', { timeout: 20000 });
    await page.click('.acn-opit-chk'); await espera(300);
    await page.type('#alm-seriais-kit', 'ZZSERIAL3');
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(4500);
    const pb = patchesDaOp(gravacoes);
    const reg = pb.length === 1 ? corpo(pb[0]).kit_conferencia : null;
    confere('com a baixa falhando o kit FECHA', pb.length === 1 && corpo(pb[0]).status_almox === 'Kit OK', pb.map(corpo));
    confere('a OP leva a marca da baixa pendente com o motivo', !!reg && Array.isArray(reg.baixa_pendente?.erros) && reg.baixa_pendente.erros.length > 0 && /a baixa do estoque não foi confirmada/.test(reg.baixa_pendente.erros.join(' ')), reg);
    const rpcsF = gravacoes.filter(g => /\/rpc\/estoque_baixar_kit/.test(g.url));
    confere('a baixa foi UMA chamada ao banco (estoque_baixar_kit), com a OP e a linha do item', rpcsF.length === 1 && corpo(rpcsF[0]).p_opl_id === OP_BOM.id && corpo(rpcsF[0]).p_opl_numero === OP_BOM.opl && corpo(rpcsF[0]).p_linhas?.length === 1 && corpo(rpcsF[0]).p_linhas[0].item_id === ITEM && corpo(rpcsF[0]).p_linhas[0].separado === 2, rpcsF.map(corpo));
    confere('e a conferência continua inteira (a marca não apaga as linhas)', !!reg && reg.linhas?.length === 1 && reg.linhas[0].separado === 2, reg);
    const avb = await avisos(page);
    confere('aparece o aviso vermelho e parado da falha na baixa', avb.some(a => a.tom === 'tom-erro' && /falha na baixa do estoque/.test(a.texto) && /Refazer a baixa/.test(a.texto)), avb);
    await page.screenshot({ path: path.join(FOTOS, 'almox-onda0-2-baixa-falhou.png') });

    // a baixa DÁ CERTO e o saldo fica negativo: o que o banco devolveu chega à tela, e o kit fecha sem marca de falha
    estado.recusarMovimentos = false; estado.baixaNegativa = true; gravacoes.length = 0; await limparAlertas(page);
    confere('abre o kit de novo', await clicarNaLinha(page, OP_BOM.opl, 'KITING 100%'));
    await page.waitForSelector('.acn-opit-chk', { timeout: 20000 });
    await page.click('.acn-opit-chk'); await espera(300);
    await page.type('#alm-seriais-kit', 'ZZSERIAL4');
    await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KITING'); await espera(4500);
    const pn = patchesDaOp(gravacoes);
    const regn = pn.length === 1 ? corpo(pn[0]).kit_conferencia : null;
    confere('baixa certa: o kit fecha SEM marca de falha', pn.length === 1 && corpo(pn[0]).status_almox === 'Kit OK' && !!regn && regn.baixa_pendente === undefined, pn.map(corpo));
    confere('e a tela avisa o saldo negativo que o banco devolveu', (await avisos(page)).some(a => /ficou negativo/.test(a.texto) && /ZZ CABO/.test(a.texto)), await avisos(page));
    estado.baixaNegativa = false;
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function refazerABaixa() {
  console.log('3) Refazer a baixa');
  reset(); estado.comMarca = [OP_M1, OP_M2];
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    const faixas = await page.evaluate(() => [...document.querySelectorAll('.acn-faixa')].map(f => ({ texto: f.innerText.replace(/\s+/g, ' '), botao: [...f.querySelectorAll('button')].map(b => b.innerText.trim()) })));
    const f1 = faixas.find(f => f.texto.includes(OP_M1.opl)), f2 = faixas.find(f => f.texto.includes(OP_M2.opl));
    confere('cada OP com baixa pendente tem a sua faixa com "Refazer a baixa"', !!f1 && !!f2 && f1.botao.includes('Refazer a baixa'), faixas);
    confere('a faixa diz o motivo e que o material NÃO baixou', !!f1 && /NÃO baixou por completo/.test(f1.texto) && /sem conexão/.test(f1.texto), f1);
    await page.screenshot({ path: path.join(FOTOS, 'almox-onda0-3-baixas-pendentes.png') });

    gravacoes.length = 0;
    const clicou = await page.evaluate((o) => { const f = [...document.querySelectorAll('.acn-faixa')].find(x => x.innerText.includes(o)); const b = f && [...f.querySelectorAll('button')].find(x => x.innerText.includes('Refazer')); if (!b) return false; b.click(); b.click(); return true; }, OP_M1.opl);
    confere('o clique duplo achou o botão', clicou); await espera(3500);
    const p1 = patchesDaOp(gravacoes);
    confere('refazer a baixa (deu certo) grava UMA vez, sem a marca e com o resto da conferência', p1.length === 1 && corpo(p1[0]).kit_conferencia && corpo(p1[0]).kit_conferencia.baixa_pendente === undefined && Array.isArray(corpo(p1[0]).kit_conferencia.linhas), p1.map(corpo));
    const rpcsR = gravacoes.filter(g => /\/rpc\/estoque_baixar_kit/.test(g.url));
    confere('conferência sem nenhum item cadastrado: não chama o banco à toa', rpcsR.length === 0, rpcsR.map(corpo));
    confere('e deixa o histórico dizendo que a baixa foi refeita', logs(gravacoes).length === 1 && /Baixa do estoque refeita com sucesso/.test([].concat(corpo(logs(gravacoes)[0]))[0]?.evento || ''), logs(gravacoes).map(corpo));
    confere('e avisa que deu certo', (await avisos(page)).some(a => a.tom === 'tom-ok' && /refeita com sucesso/.test(a.texto)), await avisos(page));

    // refazer e a baixa falha de novo: a marca fica, com o erro novo
    estado.recusarMovimentos = true; gravacoes.length = 0;
    await page.evaluate((o) => { const f = [...document.querySelectorAll('.acn-faixa')].find(x => x.innerText.includes(o)); [...f.querySelectorAll('button')].find(x => x.innerText.includes('Refazer')).click(); }, OP_M2.opl);
    await espera(3500);
    const p2 = patchesDaOp(gravacoes);
    const reg2 = p2.length === 1 ? corpo(p2[0]).kit_conferencia : null;
    const rpcsR2 = gravacoes.filter(g => /\/rpc\/estoque_baixar_kit/.test(g.url));
    confere('refazer a baixa é UMA chamada ao banco, com a linha da conferência', rpcsR2.length === 1 && corpo(rpcsR2[0]).p_opl_id === OP_M2.id && corpo(rpcsR2[0]).p_linhas?.length === 1 && corpo(rpcsR2[0]).p_linhas[0].separado === 2, rpcsR2.map(corpo));
    confere('falhou de novo: a marca FICA, com o erro novo', !!reg2 && Array.isArray(reg2.baixa_pendente?.erros) && /a baixa do estoque não foi confirmada/.test(reg2.baixa_pendente.erros.join(' ')), p2.map(corpo));
    const av2 = await avisos(page);
    confere('e avisa em vermelho', av2.some(a => a.tom === 'tom-erro' && /falha na baixa do estoque/.test(a.texto)), av2);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  console.log('3b) a leitura das baixas pendentes recusada não vira "nenhuma"');
  reset();
  const t2 = await abrir({ largura: 1366, altura: 900, simular: (url, r) => (/baixa_pendente=not\.is\.null/.test(url) ? { status: 500, body: { message: 'falha simulada' } } : simular(url, r)), escritaSimulada });
  try {
    await t2.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t2.page); await espera(4500);
    const txt = await t2.page.evaluate(() => [...document.querySelectorAll('.acn-faixa')].map(f => f.innerText.replace(/\s+/g, ' ')));
    confere('a faixa diz que não conseguiu conferir', txt.some(x => /Não foi possível conferir se há baixa de estoque a refazer/.test(x)), txt);
  } finally { await t2.browser.close(); }
}

async function embalar() {
  console.log('4) Embalar: a janela não se perde e o frete que não abriu');
  const t = await abrirAlmox([OP_ENVIO]);
  const { page, gravacoes, browser } = t;
  try {
    confere('abre EMBALAR', await clicarNaLinha(page, OP_ENVIO.opl, 'EMBALAR'));
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    // 14/12/2026: clicar fora fecha a janela que ninguém mexeu
    await page.mouse.click(5, 5); await espera(600);
    confere('clicar fora da janela intacta fecha sem pergunta', !(await page.$('.acn-alm-emb')) && !(await page.$('.acn-dialogo')));
    await clicarNaLinha(page, OP_ENVIO.opl, 'EMBALAR'); await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    // janela intacta: Cancelar fecha sem perguntar
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Cancelar'); await espera(600);
    confere('janela que ninguém mexeu fecha sem pergunta', !(await page.$('.acn-alm-emb')) && !(await page.$('.acn-dialogo')));
    // mexida: Cancelar pergunta
    await clicarNaLinha(page, OP_ENVIO.opl, 'EMBALAR'); await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    await page.type('#alm-obs', 'obs de teste');
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Cancelar'); await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    confere('janela mexida: Cancelar pergunta antes', /Fechar sem gravar/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
    await page.click('.acn-dialogo-btn.secundario'); await espera(500);
    confere('responder "Cancelar" mantém a janela e o digitado', !!(await page.$('.acn-alm-emb')) && (await page.$eval('#alm-obs', e => e.value)) === 'obs de teste');
    await page.mouse.click(5, 5); await page.waitForSelector('.acn-dialogo-saida', { timeout: 10000 });
    confere('janela mexida: clicar fora pergunta antes, sem "Salvar e fechar" (embalar é uma ação)', !(await page.$eval('.acn-dialogo-saida', e => e.innerText)).includes('Salvar e fechar'));
    await page.click('.acn-dialogo-btn.secundario'); await espera(500);
    confere('"Continuar na janela" mantém o digitado', (await page.$eval('#alm-obs', e => e.value)) === 'obs de teste');

    // preenche e finaliza com o pedido de frete falhando
    const campos = await page.$$('.acn-alm-emb input:not([type=file]):not([readonly])');
    for (const c of campos) {
      const rot = await c.evaluate(e => (e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.closest('.form-group, label, div')?.innerText || '').toLowerCase());
      if (/peso|altura|largura|comprimento/.test(rot) && !(await c.evaluate(e => e.value))) await c.type('10');
    }
    const serial = await page.$('#alm-seriais'); if (serial) await serial.type('ZZSERIAL1');
    estado.freteFalha = true; gravacoes.length = 0;
    confere('o clique duplo em Finalizar achou o botão', await cliqueDuplo(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'));
    await espera(6000);
    const po = patchesDaOp(gravacoes);
    const fretes = gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url));
    confere('clique duplo em Finalizar grava a OP UMA vez só', po.length === 1 && corpo(po[0]).status_geral === 'Aguardando Cotacao Frete', po.map(corpo));
    confere('e tenta abrir UM pedido de frete só', fretes.length === 1, fretes.length);
    const faixa = await page.evaluate(() => [...document.querySelectorAll('.acn-faixa')].map(f => ({ texto: f.innerText.replace(/\s+/g, ' '), botao: [...f.querySelectorAll('button')].map(b => b.innerText.trim()) })).find(f => /NÃO foi aberto/.test(f.texto)));
    confere('o pedido que NÃO abriu vira faixa vermelha fixa com "Tentar de novo"', !!faixa && faixa.botao.includes('Tentar de novo') && faixa.texto.includes(OP_ENVIO.opl), faixa);
    await page.screenshot({ path: path.join(FOTOS, 'almox-onda0-4-frete-por-abrir.png') });

    estado.freteFalha = false; gravacoes.length = 0;
    await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-faixa')].find(x => /NÃO foi aberto/.test(x.innerText)); const b = [...f.querySelectorAll('button')].find(x => x.innerText.includes('Tentar de novo')); b.click(); b.click(); });
    await espera(3500);
    const refrete = gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url));
    confere('"Tentar de novo" (duplo) abre o pedido UMA vez', refrete.length === 1 && corpo(refrete[0])[0]?.vinculo_id === OP_ENVIO.id, refrete.map(g => g.corpo));
    confere('e a faixa some', !(await page.evaluate(() => [...document.querySelectorAll('.acn-faixa')].some(x => /NÃO foi aberto/.test(x.innerText)))));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  try {
    const so = process.env.SO || '';
    if (!so || so.includes('1')) await faltaEPendencia();
    if (!so || so.includes('2')) await kit();
    if (!so || so.includes('3')) await refazerABaixa();
    if (!so || so.includes('4')) await embalar();
  } catch (e) { falhas++; console.log('ERRO', e.message); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
