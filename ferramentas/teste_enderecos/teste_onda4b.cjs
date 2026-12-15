// A janela de embalar em passos na tela (Onda 4 do Almoxarifado, item 4.1, 15/12/2026), com OPs INVENTADAS e toda gravação simulada (nada chega ao banco):
//   A. a ordem Separar → Embalar → Fotos → Destino e frete, a faixa de passos, a linha "Falta: …" (neutra até tentar finalizar, vermelha depois) e a recusa que leva ao campo
//   B. clicar numa falta do rodapé (e num passo) rola até o campo; o destino completo fica recolhido e abre/recolhe; com frete sem resposta ou CEP faltando ele já vem aberto
//   C. com a separação do kit (checklist) e com a venda para envio (seriais por produto, quantas unidades)
//   D. layout em desktop, tablet e celular: a faixa de passos e a linha "Falta:" cabem, sem rolagem lateral
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_onda4b.cjs [pasta das fotos]    (SO=A,B,C,D roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const ITEM_A = { item_id: uuid(831), nome: 'ZZ CABO 70MM', codigo: 'Z123', unidade: 'm', quantidade: 5 };
const ITEM_B = { item_id: uuid(832), nome: 'ZZ CONECTOR X', codigo: 'Z456', unidade: 'un', quantidade: 4 };
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000',
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null,
  kit_conferencia: null, pausa_comercial_em: null, veiculo_id: null, almox_motivo_espera: null, almox_motivo_obs: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(980 + n), opl, opl_norm: opl.toLowerCase(), ...extra });
const OP_COMPLETA = op(1, 'A9841.2612');
const OP_SEM_FRETE = op(2, 'A9842.2612', { frete_responsavel: '' });
const OP_SEM_CEP = op(3, 'A9843.2612', { destino_cep: '', destino_cidade: '', destino_uf: '' });
const OP_COM_KIT = op(4, 'A9844.2612', { bom_itens: [ITEM_A, ITEM_B] });
const OP_VENDA = op(5, 'A9845.2612', { tipo_projeto: 'Venda para Envio', quantidade: 3, itens_vendidos: [{ nome: 'ZZ SIRENE', quantidade: 3 }] });
const TODAS = [OP_COMPLETA, OP_SEM_FRETE, OP_SEM_CEP, OP_COM_KIT, OP_VENDA];

const estado = { fila: [] };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  let u; try { u = decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { u = String(url); }
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    const alvo = TODAS.find(o => u.includes(`id=eq.${o.id}`));
    if (alvo) {
      if (/select=status_geral(&|$)/.test(u)) return { body: obj ? { status_geral: alvo.status_geral } : [{ status_geral: alvo.status_geral }] };
      return { body: obj ? alvo : [alvo] };
    }
    if (/status_geral=in\./.test(u)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos|estoque_movimentos)\?/.test(u)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/pcp_fretes/.test(url) && metodo === 'POST') return { status: 201, body: [{ id: uuid(778) }] };
  if (/\/rest\/v1\/rpc\/estoque_baixar_kit/.test(url)) return { body: { ok: true, movimentados: [], negativos: [], nao_encontrados: [], ignorados: 0, sem_cadastro: 0, ja_estavam_certos: 0 } };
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
const clicarEm = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ tom: [...a.classList].find(c => c.startsWith('tom-')), texto: a.innerText.replace(/\s+/g, ' ') })));
const limparEDigitar = async (page, sel, valor) => {
  await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor !== '') await page.type(sel, valor);
};
const VOL = { peso: '5,5', altura: '40', largura: '30', comprimento: '20' };
const digitarVolume = async (page, i, v) => { for (const [id, valor] of [[`#alm-peso-${i}`, v.peso], [`#alm-alt-${i}`, v.altura], [`#alm-larg-${i}`, v.largura], [`#alm-comp-${i}`, v.comprimento]]) await limparEDigitar(page, id, valor); };
const abrirEmbalar = async (ops, opl, opcoes = {}) => {
  estado.fila = ops;
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  if (!await clicarNaLinha(t.page, opl, 'EMBALAR')) throw new Error('não achei o EMBALAR de ' + opl);
  await t.page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(900);
  return t;
};
// o que a janela mostra agora: passos, linha "Falta:", blocos na ordem do documento, destino recolhido?
const janela = (page) => page.evaluate(() => {
  const j = document.querySelector('.acn-alm-emb');
  const passos = [...j.querySelectorAll('.acn-alm-passo')].map(b => ({ id: b.dataset.passo, estado: b.dataset.estado, falta: b.dataset.falta || null, info: b.querySelector('.acn-alm-passo-info').innerText.trim() }));
  const linha = j.querySelector('[data-teste="falta-embalagem"]');
  return {
    passos,
    blocos: [...j.querySelectorAll('section.acn-alm-etapa')].map(s => s.id),
    linha: linha ? { texto: linha.innerText.replace(/\s+/g, ' ').trim(), total: Number(linha.dataset.total), vermelha: linha.classList.contains('acn-txt-erro'), itens: [...linha.querySelectorAll('.acn-alm-falta-item')].map(b => b.dataset.chave) } : null,
    resumoDoDestino: !!j.querySelector('[data-teste="destino-resumo"]'), grade: !!j.querySelector('.acn-alm-grade-cep'), alterna: !!j.querySelector('[data-teste="alternar-destino"]'),
  };
});
// onde um bloco ou campo está de fato em relação à área que rola: dentro da janela visível?
const naTela = (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s), corpo = document.querySelector('.acn-alm-emb .acn-modal-corpo'), nav = document.querySelector('.acn-alm-passos');
  if (!e || !corpo) return { achou: !!e };
  const r = e.getBoundingClientRect(), c = corpo.getBoundingClientRect(), n = nav.getBoundingClientRect();
  return { achou: true, visivel: r.top >= n.bottom - 2 && r.bottom <= c.bottom + 2, topo: Math.round(r.top - c.top), foco: document.activeElement === e };
}, sel);
const dentroDe = (page, bloco, sel) => page.evaluate((b, s) => !!document.querySelector(`#${b} ${s}`), bloco, sel);

async function cenaA() {
  console.log('A) A janela em passos, a linha "Falta:" e a recusa que leva ao campo');
  const t = await abrirEmbalar([OP_COMPLETA], OP_COMPLETA.opl);
  const { page, gravacoes, browser } = t;
  try {
    let j = await janela(page);
    confere('a ordem dos passos na janela: Separar, Embalar, Fotos, Destino e frete', JSON.stringify(j.blocos) === JSON.stringify(['alm-bloco-separar', 'alm-bloco-embalar', 'alm-bloco-fotos', 'alm-bloco-destino']), j.blocos);
    confere('a faixa de passos tem os quatro, na mesma ordem', JSON.stringify(j.passos.map(p => p.id)) === JSON.stringify(['separar', 'embalar', 'fotos', 'destino']), j.passos);
    confere('cada coisa mora no seu passo: série em Separar; volumes e observações em Embalar; fotos em Fotos; frete e destino em Destino',
      await dentroDe(page, 'alm-bloco-separar', '#alm-seriais') && await dentroDe(page, 'alm-bloco-embalar', '#alm-peso-0') && await dentroDe(page, 'alm-bloco-embalar', '#alm-obs')
      && await dentroDe(page, 'alm-bloco-fotos', '[data-teste="fotos-do-envio"]') && await dentroDe(page, 'alm-bloco-destino', '#alm-frete'));
    confere('o endereço completo vem recolhido em uma linha (a OP já tem tudo) e o frete fica à vista', j.resumoDoDestino && !j.grade && j.alterna && await dentroDe(page, 'alm-bloco-destino', '.acn-chips'), j);
    confere('recém-aberta: falta a série e o volume (2 coisas), nada no destino', j.linha.total === 2 && JSON.stringify(j.linha.itens) === JSON.stringify(['serial', 'volume']), j.linha);
    confere('a linha "Falta:" nasce neutra (sem vermelho)', j.linha.vermelha === false, j.linha);
    confere('os passos: Separar e Embalar pendentes, Fotos opcional, Destino pronto — sem vermelho ainda',
      j.passos[0].estado === 'pendente' && j.passos[1].estado === 'pendente' && j.passos[2].estado === 'opcional' && j.passos[3].estado === 'pronto' && j.passos.every(p => !p.falta), j.passos);
    confere('a linha diz o que falta com as palavras da tela', /^Falta: número de série · peso$/.test(j.linha.texto), j.linha.texto);
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-A1-recem-aberta.png') });

    // tentar finalizar: a primeira falta (a série) vira aviso e leva ao campo
    gravacoes.length = 0;
    confere('clica em Finalizar', await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'));
    await espera(900);
    j = await janela(page);
    confere('a recusa diz a frase de sempre (a série)', (await avisos(page)).some(a => /Informe os números de série dos equipamentos\./.test(a.texto)), await avisos(page));
    confere('a recusa leva o cursor à caixa da série', (await naTela(page, '#alm-seriais')).foco === true, await naTela(page, '#alm-seriais'));
    confere('depois da tentativa a linha e o passo pendente ficam vermelhos', j.linha.vermelha === true && j.passos[0].falta === 'sim' && j.passos[1].falta === 'sim', { linha: j.linha, passos: j.passos });
    confere('a tentativa NÃO gravou nada', gravacoes.filter(g => g.metodo !== 'GET').length === 0, gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 80)));
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-A2-depois-da-tentativa.png') });

    // com a série, a recusa passa a ser o volume e leva ao peso
    await page.type('#alm-seriais', 'ZZSERIAL1');
    j = await janela(page);
    confere('com a série digitada, a linha só pede o volume', j.linha.total === 1 && j.linha.itens[0] === 'volume' && j.passos[0].estado === 'pronto' && j.passos[0].falta === null, j);
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(900);
    confere('a recusa diz o peso e leva ao campo do peso', (await avisos(page)).some(a => /A embalagem: informe o peso \(kg\)\./.test(a.texto)) && (await naTela(page, '#alm-peso-0')).foco === true, { avisos: await avisos(page), campo: await naTela(page, '#alm-peso-0') });

    // preenchido: nada falta e finaliza como sempre (CIF: abre o frete e a OP vai para a cotação)
    await digitarVolume(page, 0, VOL); await espera(300);
    j = await janela(page);
    confere('tudo preenchido: a linha diz que está pronto e os passos ficam verdes', j.linha.total === 0 && /Tudo pronto para finalizar\./.test(j.linha.texto) && j.passos.map(p => p.estado).join() === 'pronto,pronto,opcional,pronto', j);
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-A3-tudo-pronto.png') });
    gravacoes.length = 0;
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(6000);
    const grav = gravacoes.filter(g => g.metodo !== 'GET');
    confere('finalizar grava a OP e abre o pedido de frete (o caminho de sempre)', grav.some(g => g.metodo === 'PATCH' && /oples/.test(g.url)) && grav.some(g => g.metodo === 'POST' && /pcp_fretes/.test(g.url)), grav.map(g => g.metodo + ' ' + g.url.slice(0, 70)));
    confere('a janela fecha depois de gravar', !(await page.$('.acn-alm-emb')), 'a janela ainda está aberta');
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function cenaB() {
  console.log('B) Rolar até o campo, o destino recolhido e aberto');
  // 1) a OP sem resposta de frete: o destino já vem aberto e a falta é o frete
  let t = await abrirEmbalar([OP_SEM_FRETE], OP_SEM_FRETE.opl);
  let { page, browser } = t;
  try {
    let j = await janela(page);
    confere('sem resposta de frete: o destino vem aberto (com a grade do CEP) e sem botão de recolher', !j.resumoDoDestino && j.grade && !j.alterna, j);
    confere('o passo do destino aparece pendente e a linha cita o frete', j.passos[3].estado === 'pendente' && j.linha.itens.includes('frete'), j);
    await page.evaluate(() => document.querySelector('.acn-alm-emb .acn-modal-corpo').scrollTo(0, 0)); await espera(300);
    confere('clicar na falta do frete rola até o quadro do frete', await page.evaluate(() => { const b = document.querySelector('.acn-alm-falta-item[data-chave="frete"]'); if (!b) return false; b.click(); return true; }));
    await espera(1100);
    const f = await naTela(page, '#alm-frete');
    confere('o quadro do frete fica à vista, abaixo da faixa de passos', f.achou && f.visivel, f);
    // responder o frete recolhe o destino (agora completo)
    await page.evaluate(() => [...document.querySelectorAll('#alm-frete .acn-chips button')].find(b => /^CIF/.test(b.innerText.trim())).click()); await espera(500);
    j = await janela(page);
    confere('responder o frete: o destino completo se recolhe sozinho e o passo fica pronto', j.resumoDoDestino && !j.grade && j.passos[3].estado === 'pronto' && !j.linha.itens.includes('frete'), j);
    // ver e recolher à mão
    await page.click('[data-teste="alternar-destino"]'); await espera(400);
    j = await janela(page);
    confere('"Ver o destino" abre o endereço inteiro (a grade do CEP e o botão passa a "Recolher")', !j.resumoDoDestino && j.grade, j);
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-B1-destino-aberto-a-mao.png') });
    await page.click('[data-teste="alternar-destino"]'); await espera(400);
    j = await janela(page);
    confere('"Recolher" volta ao resumo de uma linha', j.resumoDoDestino && !j.grade, j);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  // 2) o CEP faltando: destino aberto, sem botão de recolher e a falta leva ao bloco
  t = await abrirEmbalar([OP_SEM_CEP], OP_SEM_CEP.opl); ({ page, browser } = t);
  try {
    let j = await janela(page);
    confere('CEP faltando: o destino vem aberto, o aviso ao Comercial aparece e não dá para recolher', !j.resumoDoDestino && j.grade && !j.alterna && await page.evaluate(() => !!document.querySelector('.acn-alm-aviso-endereco')), j);
    confere('a linha cita o endereço e o passo do destino fica pendente', j.linha.itens.includes('endereco') && j.passos[3].estado === 'pendente', j);
    confere('a linha diz o que falta do endereço (CEP, cidade e UF)', /endereço de entrega: CEP de entrega, cidade de entrega, UF de entrega/.test(j.linha.texto), j.linha.texto);
    await page.type('#alm-seriais', 'ZZSERIAL1'); await digitarVolume(page, 0, VOL);
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(1000);
    confere('finalizar com o endereço incompleto avisa o Comercial e rola até o destino', (await avisos(page)).some(a => /O endereço de entrega é preenchido pelo Comercial/.test(a.texto)) && (await naTela(page, '#alm-bloco-destino')).visivel === true, { avisos: await avisos(page), destino: await naTela(page, '#alm-bloco-destino') });
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-B2-endereco-incompleto.png') });
  } finally { await browser.close(); }

  // 3) clicar no passo da faixa rola até o bloco; a faixa fica à vista
  t = await abrirEmbalar([OP_COMPLETA], OP_COMPLETA.opl); ({ page, browser } = t);
  try {
    await page.evaluate(() => document.querySelector('.acn-alm-passo[data-passo="destino"]').click()); await espera(1200);
    const d = await naTela(page, '#alm-bloco-destino');
    confere('clicar em "Destino e frete" na faixa abre o destino e rola até ele', d.achou && d.visivel && (await janela(page)).grade, d);
    const nav = await page.evaluate(() => { const n = document.querySelector('.acn-alm-passos').getBoundingClientRect(), c = document.querySelector('.acn-alm-emb .acn-modal-corpo').getBoundingClientRect(); return { topoNav: Math.round(n.top), topoCorpo: Math.round(c.top), dentroDoTopo: Math.abs(n.top - c.top) <= 2, rolou: document.querySelector('.acn-alm-emb .acn-modal-corpo').scrollTop > 50 }; });
    confere('rolando, a faixa de passos fica presa no topo da janela', nav.rolou && nav.dentroDoTopo, nav);
    await page.evaluate(() => document.querySelector('.acn-alm-passo[data-passo="separar"]').click()); await espera(1200);
    confere('clicar em "Separar" volta ao primeiro passo', (await naTela(page, '#alm-bloco-separar')).visivel === true, await naTela(page, '#alm-bloco-separar'));
    // fechar a janela depois de só clicar nos passos não pergunta nada (clicar não é digitar)
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Cancelar'); await espera(800);
    confere('só clicar nos passos não "suja" a janela: Cancelar fecha sem perguntar', !(await page.$('.acn-alm-emb')) && !(await page.$('.acn-dialogo')), await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo')].map(d => d.innerText.slice(0, 80))));
  } finally { await browser.close(); }
}

async function cenaC() {
  console.log('C) Com a separação do kit e com a venda para envio');
  let t = await abrirEmbalar([OP_COM_KIT], OP_COM_KIT.opl);
  let { page, browser } = t;
  try {
    let j = await janela(page);
    confere('com lista de separação: ela mora em Separar, antes dos volumes', await dentroDe(page, 'alm-bloco-separar', '#alm-bloco-separacao .acn-opit-tabela') && await dentroDe(page, 'alm-bloco-separar', '#alm-seriais'), j.blocos);
    confere('a série fica em "Outros números de série" depois da lista, ainda dentro de Separar', await page.evaluate(() => { const s = document.querySelector('#alm-bloco-separar'); const lista = s.querySelector('#alm-bloco-separacao'), outros = s.querySelector('#alm-seriais'); return !!(lista.compareDocumentPosition(outros) & Node.DOCUMENT_POSITION_FOLLOWING); }));
    // marcar tudo como separado para sobrar só o volume + a série por item
    await page.evaluate(() => document.querySelectorAll('.acn-opit-tabela input.acn-opit-chk').forEach(cx => { if (!cx.checked) cx.click(); })); await espera(400);
    await limparEDigitar(page, '.acn-opit-tabela input[aria-label="Serial de ZZ CABO 70MM"]', 'ZZSN1'); await espera(300);
    j = await janela(page);
    confere('separação completa e com série: Separar fica pronto, só falta o volume', j.passos[0].estado === 'pronto' && j.linha.itens.join() === 'volume', j);
    // desmarca um item (separação em zero, sem motivo) e tenta finalizar: a falta da separação rola até a lista
    await page.evaluate(() => { const cx = document.querySelector('.acn-opit-tabela input.acn-opit-chk'); if (cx.checked) cx.click(); }); await espera(400);
    await digitarVolume(page, 0, VOL); await espera(300);
    j = await janela(page);
    confere('um item em zero sem motivo vira falta "explicar a diferença na separação"', j.linha.itens.join() === 'separacao', j.linha);
    await page.evaluate(() => document.querySelector('.acn-alm-emb .acn-modal-corpo').scrollTo(0, 99999)); await espera(300);
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(1200);
    confere('a recusa diz que falta explicar a diferença e rola até a lista de separação', (await avisos(page)).some(a => /Explique a diferença em/.test(a.texto)) && (await naTela(page, '#alm-bloco-separacao')).visivel === true, { avisos: await avisos(page), lista: await naTela(page, '#alm-bloco-separacao') });
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-C1-separacao-com-falta.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  t = await abrirEmbalar([OP_VENDA], OP_VENDA.opl); ({ page, browser } = t);
  try {
    let j = await janela(page);
    confere('venda para envio de 3 unidades: a remessa e os seriais por produto moram em Separar', await dentroDe(page, 'alm-bloco-separar', '#alm-unidades') && await dentroDe(page, 'alm-bloco-separar', '#alm-serial-0') && await dentroDe(page, 'alm-bloco-separar', '#alm-produto-0'));
    confere('a linha pede "serial de cada produto (0 de 3)" e o volume', j.linha.itens.join() === 'serial,volume' && /serial de cada produto \(0 de 3\)/.test(j.linha.texto), j.linha);
    // quantas unidades fora do saldo
    await limparEDigitar(page, '#alm-unidades', '9'); await espera(300);
    j = await janela(page);
    confere('unidades acima do saldo viram falta "quantas unidades vão (de 1 a 3)"', j.linha.itens[0] === 'unidades' && /quantas unidades vão \(de 1 a 3\)/.test(j.linha.texto), j.linha);
    await page.evaluate(() => document.querySelector('.acn-alm-emb .acn-modal-corpo').scrollTo(0, 99999)); await espera(300);
    await page.evaluate(() => document.querySelector('.acn-alm-falta-item[data-chave="unidades"]').click()); await espera(1100);
    const u = await naTela(page, '#alm-unidades');
    confere('clicar na falta leva o cursor ao campo das unidades', u.achou && u.visivel && u.foco, u);
    await limparEDigitar(page, '#alm-unidades', '3'); await espera(300);
    await page.type('#alm-serial-0', 'S1'); await espera(200);
    j = await janela(page);
    confere('um serial digitado: a linha passa a "1 de 3" e o produto sem nome vira falta de produto', j.linha.itens.includes('produto') || /1 de 3/.test(j.linha.texto), j.linha);
    await page.screenshot({ path: path.join(FOTOS, 'onda4b-C2-venda-para-envio.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

// o que passa da borda da janela, e a rolagem lateral da página
const vazamentos = (page) => page.evaluate(() => {
  const j = document.querySelector('.acn-alm-emb .acn-modal-box, .acn-alm-emb') || document.querySelector('.acn-alm-emb'); const r = j.getBoundingClientRect();
  const sel = '.acn-alm-passos, .acn-alm-passo, .acn-alm-falta-linha, .acn-alm-destino-resumo, .acn-alm-passo-cab, .acn-modal-rodape button, #alm-peso-0';
  const fora = [...j.querySelectorAll(sel)].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => e.className || e.id);
  const corpo = j.querySelector('.acn-modal-corpo');
  return { fora, lateralNaPagina: document.documentElement.scrollWidth > window.innerWidth + 1, lateralNoCorpo: corpo.scrollWidth > corpo.clientWidth + 1 };
});

async function cenaD(nome, opcoes) {
  console.log(`D) Layout — ${nome}`);
  const t = await abrirEmbalar([OP_COMPLETA, OP_SEM_CEP], OP_COMPLETA.opl, opcoes);
  const { page, browser } = t;
  try {
    let v = await vazamentos(page);
    confere('recém-aberta: faixa de passos, linha "Falta:" e rodapé cabem, sem rolagem lateral', v.fora.length === 0 && !v.lateralNaPagina && !v.lateralNoCorpo, v);
    const linhaAcima = await page.evaluate(() => { const l = document.querySelector('.acn-alm-falta-linha').getBoundingClientRect(), b = [...document.querySelectorAll('.acn-alm-emb .acn-modal-rodape button')].pop().getBoundingClientRect(); return { linhaTop: Math.round(l.top), botaoTop: Math.round(b.top), larg: Math.round(l.width) }; });
    if (opcoes.largura < 640) confere('no celular a linha "Falta:" fica numa fileira própria, acima dos botões, com a largura toda', linhaAcima.linhaTop < linhaAcima.botaoTop && linhaAcima.larg > opcoes.largura * 0.6, linhaAcima);
    await page.screenshot({ path: path.join(FOTOS, `onda4b-D-${nome}-aberta.png`) });
    await page.type('#alm-seriais', 'ZZSERIAL1');
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(1000);
    await page.screenshot({ path: path.join(FOTOS, `onda4b-D-${nome}-depois-da-tentativa.png`) });
    v = await vazamentos(page);
    confere('depois da tentativa (tudo vermelho) continua cabendo', v.fora.length === 0 && !v.lateralNaPagina && !v.lateralNoCorpo, v);
    // o destino aberto
    await page.evaluate(() => document.querySelector('.acn-alm-passo[data-passo="destino"]').click()); await espera(1100);
    v = await vazamentos(page);
    confere('com o destino aberto também cabe', v.fora.length === 0 && !v.lateralNaPagina && !v.lateralNoCorpo, v);
    await page.screenshot({ path: path.join(FOTOS, `onda4b-D-${nome}-destino.png`) });
    const alvo = await page.evaluate(() => [...document.querySelectorAll('.acn-alm-passo')].map(b => Math.round(b.getBoundingClientRect().height)));
    if (opcoes.toque) confere('no toque cada passo da faixa tem pelo menos 40 px de altura', alvo.every(h => h >= 40), alvo);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  const roda = (k) => !SO || SO.includes(k);
  if (roda('A')) await cenaA();
  if (roda('B')) await cenaB();
  if (roda('C')) await cenaC();
  if (roda('D')) {
    await cenaD('desktop', { largura: 1500, altura: 950 });
    await cenaD('tablet', { largura: 820, altura: 1100, toque: true });
    await cenaD('celular', { largura: 390, altura: 844, toque: true });
  }
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('ERRO NO TESTE:', e); process.exit(2); });
