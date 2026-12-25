// A Onda 4a do Almoxarifado na tela (plano de 11/12/2026, itens 4.2, 4.3 e 4.4, 15/12/2026), com OPs INVENTADAS e toda gravação simulada (nada chega ao banco):
//   A. checklist de separação NEUTRO: item em zero não pinta nada; parcial e a mais ficam âmbar e pedem motivo; o vermelho dos itens em zero só acende depois de tentar confirmar o kit
//   B. repetir a embalagem da unidade anterior: aparece só em outra unidade da MESMA venda, preenche os volumes e pergunta antes de sobrescrever o que já foi digitado
//   C. teclado numérico nos volumes e no "separado" e o atalho "/" que leva à busca da fila (nunca digitando, com janela aberta ou com Ctrl)
//   D. layout em celular (toque de verdade) e tablet: caixinha de separar maior, botão de repetir sem vazar
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_onda4a.cjs [pasta das fotos]    (SO=A,B,C,D roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const ITEM_A = { item_id: uuid(821), nome: 'ZZ CABO 70MM', codigo: 'Z123', unidade: 'm', quantidade: 5 };
const ITEM_B = { item_id: uuid(822), nome: 'ZZ CONECTOR X', codigo: 'Z456', unidade: 'un', quantidade: 4 };
const ITEM_C = { item_id: uuid(823), nome: 'ZZ PARAFUSO M10', codigo: 'Z789', unidade: 'un', quantidade: 10 };
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null,
  kit_conferencia: null, pausa_comercial_em: null, veiculo_id: null, almox_motivo_espera: null, almox_motivo_obs: null };
const envio = { fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' };
const op = (n, opl, extra) => ({ ...base, id: uuid(970 + n), opl, opl_norm: opl.toLowerCase(), ...extra });
const OP_KIT = op(1, 'A9831.2612', { bom_itens: [ITEM_A, ITEM_B, ITEM_C] });
const OP_E1 = op(2, 'A9821.2612/01', { ...envio });
const OP_E2 = op(3, 'A9821.2612/02', { ...envio });
const OP_OUTRA = op(4, 'A9822.2612', { ...envio });
const TODAS = [OP_KIT, OP_E1, OP_E2, OP_OUTRA];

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
  if (/\/rest\/v1\/pcp_fretes/.test(url) && metodo === 'POST') return { status: 201, body: [{ id: uuid(777) }] };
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
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const patchesDaOp = (gravacoes) => gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(decodeURIComponent(g.url)));
const abrirAlmox = async (ops, opcoes = {}) => {
  estado.fila = ops;
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  return t;
};
// o checklist: o que cada linha mostra agora
const checklist = (page) => page.evaluate(() => {
  const q = document.querySelector('.acn-opit-quadro');
  const tit = q && q.querySelector('.acn-opit-tit');
  return {
    quadro: q ? [...q.classList].filter(c => /^tom-|pendente/.test(c)) : null,
    titulo: tit ? [...tit.classList].filter(c => c !== 'acn-opit-tit') : null,
    linhas: [...document.querySelectorAll('.acn-opit-tabela tbody tr')].map(tr => {
      const obs = tr.querySelector('.acn-opit-obs'), sep = tr.querySelector('.acn-opit-sep');
      return { nome: tr.innerText.replace(/\s+/g, ' ').slice(0, 24), difere: tr.classList.contains('difere'), sepDifere: !!sep && sep.classList.contains('difere'), obsFalta: !!obs && obs.classList.contains('falta'), dica: obs ? obs.placeholder : null };
    }),
  };
});
// apagar o campo inteiro e digitar (o clique triplo do Puppeteer não seleciona tudo quando há vírgula no valor)
const limparEDigitar = async (page, sel, valor) => {
  await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor !== '') await page.type(sel, valor);
};
const digitarNaLinha = async (page, rotulo, valor) => {
  await limparEDigitar(page, `.acn-opit-tabela input[aria-label="Separado de ${rotulo}"]`, valor); await espera(250);
};
const digitarVolume = async (page, i, v) => {
  for (const [id, valor] of [[`#alm-peso-${i}`, v.peso], [`#alm-alt-${i}`, v.altura], [`#alm-larg-${i}`, v.largura], [`#alm-comp-${i}`, v.comprimento]]) {
    await limparEDigitar(page, id, valor);
  }
};
const volumeAgora = (page, i = 0) => page.evaluate((n) => ({ peso: document.querySelector(`#alm-peso-${n}`)?.value, altura: document.querySelector(`#alm-alt-${n}`)?.value, largura: document.querySelector(`#alm-larg-${n}`)?.value, comprimento: document.querySelector(`#alm-comp-${n}`)?.value }), i);
const botaoRepetir = (page) => page.evaluate(() => { const b = document.querySelector('[data-teste="repetir-embalagem"]'); return b ? { texto: b.innerText.replace(/\s+/g, ' ').trim(), desligado: b.disabled } : null; });
// as unidades /01 e /02 são de um lote: a fila as agrupa e só mostra as linhas de cada uma depois de expandir
const expandirLote = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^Ver \d+ unidades/.test(x.innerText.trim())); if (!b) return false; b.click(); return true; });
const VOL = { peso: '5,5', altura: '40', largura: '30', comprimento: '20' };

async function cenaA() {
  console.log('A) Checklist de separação neutro');
  const t = await abrirAlmox([OP_KIT]);
  const { page, gravacoes, browser } = t;
  try {
    confere('abre o KITING 100% da OP inventada', await clicarNaLinha(page, OP_KIT.opl, 'KITING 100%'));
    await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(800);
    let c = await checklist(page);
    confere('recém-aberto: as 3 linhas existem', c.linhas.length === 3, c.linhas);
    confere('recém-aberto: nenhuma linha âmbar e nenhuma observação vermelha (tudo em zero é "ainda não separado")', c.linhas.every(l => !l.difere && !l.sepDifere && !l.obsFalta), c.linhas);
    confere('recém-aberto: as observações não gritam "Obrigatório"', c.linhas.every(l => l.dica === ''), c.linhas.map(l => l.dica));
    confere('recém-aberto: o quadro não está âmbar nem verde e o título é neutro', c.quadro.length === 0 && c.titulo.includes('neutro') && !c.titulo.includes('atencao'), c);
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-A1-kit-recem-aberto.png') });

    // separação parcial: 3 de 10
    await digitarNaLinha(page, 'ZZ PARAFUSO M10', '3');
    c = await checklist(page);
    const par = c.linhas.find(l => /PARAFUSO/.test(l.nome));
    confere('separou só 3 de 10: a linha fica âmbar e a observação pede o motivo na hora', par && par.difere && par.sepDifere && par.obsFalta && par.dica === 'Obrigatório: por que mudou?', par);
    confere('os itens que continuam em zero seguem neutros', c.linhas.filter(l => !/PARAFUSO/.test(l.nome)).every(l => !l.difere && !l.obsFalta && l.dica === ''), c.linhas);
    confere('com um item parcial o quadro e o título ficam âmbar', c.quadro.includes('pendente') && c.titulo.includes('atencao'), c);
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-A2-kit-parcial.png') });

    // a explicação escrita apaga o vermelho
    await page.type('.acn-opit-tabela input[aria-label="Observação de ZZ PARAFUSO M10"]', 'faltou na prateleira'); await espera(250);
    c = await checklist(page);
    confere('com a explicação escrita a observação deixa de ser vermelha', !c.linhas.find(l => /PARAFUSO/.test(l.nome)).obsFalta, c.linhas);

    // o serial vem antes da conferência na ordem das travas do kit: com ele preenchido, a tentativa chega na falta de motivo (que é o que acende o vermelho dos itens em zero)
    await limparEDigitar(page, '.acn-opit-tabela input[aria-label="Serial de ZZ CABO 70MM"]', 'ZZSN1'); await espera(250);
    // tenta confirmar com A e B em zero e sem motivo: o vermelho dos zeros acende e nada é gravado
    gravacoes.length = 0;
    confere('achou o CONFIRMAR KIT COM PENDÊNCIA (a separação está parcial)', await clicarEm(page, '.acn-alm-kiting', 'CONFIRMAR KIT'));
    await espera(1200);
    c = await checklist(page);
    const zeros = c.linhas.filter(l => !/PARAFUSO/.test(l.nome));
    confere('depois da tentativa, os itens em zero sem motivo ficam vermelhos e dizem "por que não foi separado"', zeros.length === 2 && zeros.every(l => l.obsFalta && l.dica === 'Obrigatório: por que não foi separado?'), zeros);
    confere('a tentativa NÃO gravou nada (a trava do Kit 100% segue valendo)', patchesDaOp(gravacoes).length === 0, patchesDaOp(gravacoes).map(corpo));
    confere('o aviso diz que falta motivo', (await avisos(page)).some(a => /Explique a diferença em: ZZ CABO 70MM, ZZ CONECTOR X/.test(a.texto)), await avisos(page));
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-A3-kit-depois-da-tentativa.png') });

    // marcar as caixinhas dos três: separado igual ao planejado => quadro verde
    await page.evaluate(() => document.querySelectorAll('.acn-opit-tabela input.acn-opit-chk').forEach(cx => { if (!cx.checked) cx.click(); }));
    await espera(400);
    // o parafuso estava parcial: a caixinha marca tudo (10 de 10)
    c = await checklist(page);
    confere('com os três separados por inteiro o quadro fica verde e nenhuma linha âmbar', c.quadro.includes('tom-ok') && c.linhas.every(l => !l.difere && !l.obsFalta), c);
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-A4-kit-completo.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function cenaB() {
  console.log('B) Repetir a embalagem da unidade anterior');
  const t = await abrirAlmox([OP_E1, OP_E2, OP_OUTRA]);
  const { page, gravacoes, browser } = t;
  try {
    // 1ª unidade: nada para repetir ainda
    confere('expande o lote das unidades /01 e /02', await expandirLote(page)); await espera(500);
    confere('abre EMBALAR da unidade /01', await clicarNaLinha(page, OP_E1.opl, 'EMBALAR'));
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    confere('na primeira unidade não há botão de repetir', (await botaoRepetir(page)) === null);
    await digitarVolume(page, 0, VOL);
    await page.type('#alm-seriais', 'ZZSERIAL1');
    gravacoes.length = 0;
    confere('finaliza a embalagem da /01', await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'));
    await espera(6000);
    confere('a embalagem da /01 foi gravada (simulada)', patchesDaOp(gravacoes).length >= 1, patchesDaOp(gravacoes).length);
    const guardada = await page.evaluate(() => sessionStorage.getItem('acn_almox_ultima_embalagem'));
    confere('a memória da sessão guardou só os volumes da /01', !!guardada && JSON.parse(guardada).opl === 'A9821.2612/01' && JSON.parse(guardada).caixas.length === 1 && JSON.parse(guardada).caixas[0].peso === '5,5', guardada);

    // 2ª unidade da mesma venda: oferece repetir
    confere('abre EMBALAR da unidade /02', await clicarNaLinha(page, OP_E2.opl, 'EMBALAR'));
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    const b = await botaoRepetir(page);
    confere('a /02 oferece "Repetir a embalagem da OP A9821.2612/01 (1 volume, 5,5 kg no total)"', !!b && b.texto === 'Repetir a embalagem da OP A9821.2612/01 (1 volume, 5,5 kg no total)', b);
    confere('antes de repetir, os volumes estão vazios', (await volumeAgora(page)).peso === '', await volumeAgora(page));
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-B1-oferece-repetir.png') });
    await page.click('[data-teste="repetir-embalagem"]'); await espera(500);
    const v = await volumeAgora(page);
    confere('ao repetir, peso e as três medidas vêm preenchidos', v.peso === '5,5' && v.altura === '40' && v.largura === '30' && v.comprimento === '20', v);
    confere('repetir não mexe em série nem em observação (são de cada unidade)', (await page.$eval('#alm-seriais', e => e.value)) === '' && (await page.$eval('#alm-obs', e => e.value)) === '');
    await page.screenshot({ path: path.join(FOTOS, 'onda4a-B2-repetiu.png') });

    // já mexida: pergunta antes de sobrescrever
    await digitarVolume(page, 0, { peso: '9', altura: '11', largura: '12', comprimento: '13' });
    await page.click('[data-teste="repetir-embalagem"]'); await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    confere('com volume já digitado, repetir PERGUNTA antes', /Já há volumes digitados/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
    await page.click('.acn-dialogo-btn.secundario'); await espera(500);
    confere('responder "Cancelar" mantém o que a pessoa digitou', (await volumeAgora(page)).peso === '9', { vol: await volumeAgora(page), dialogos: await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo, .acn-dialogo-saida')].map(d => d.innerText.slice(0, 80))) });
    await page.click('[data-teste="repetir-embalagem"]'); await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    await page.click('.acn-dialogo-rodape button:last-child'); await espera(500);
    confere('responder que sim substitui pelos volumes da embalagem anterior', (await volumeAgora(page)).peso === '5,5', await volumeAgora(page));
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Cancelar'); await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
    await page.click('.acn-dialogo-rodape button:last-child'); await espera(700);

    // outra venda: nada para repetir
    confere('abre EMBALAR de OUTRA venda', await clicarNaLinha(page, OP_OUTRA.opl, 'EMBALAR'));
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    confere('em outra venda não oferece repetir', (await botaoRepetir(page)) === null);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function cenaC() {
  console.log('C) Teclado numérico e o atalho "/"');
  const t = await abrirAlmox([OP_KIT, OP_E1]);
  const { page, browser } = t;
  try {
    // o atalho na fila
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('/'); await espera(300);
    const foco = () => page.evaluate(() => ({ campo: document.activeElement && document.activeElement.hasAttribute('data-busca-fila'), valor: document.activeElement && document.activeElement.value }));
    confere('a barra "/" leva o cursor à busca da fila', (await foco()).campo === true, await foco());
    await page.keyboard.type('abc'); await espera(200);
    confere('a barra que levou à busca NÃO entra no texto', (await foco()).valor === 'abc', await foco());
    await page.keyboard.press('/'); await espera(200);
    confere('digitando na busca, a barra é texto como qualquer outro', (await foco()).valor === 'abc/', await foco());
    await page.click('[aria-label="Limpar a busca"]'); await espera(300);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    // com Ctrl não faz nada
    await page.keyboard.down('Control'); await page.keyboard.press('/'); await page.keyboard.up('Control'); await espera(200);
    confere('com Ctrl a barra não leva à busca', (await foco()).campo !== true, await foco());
    // janela aberta: não
    await clicarNaLinha(page, OP_KIT.opl, 'KITING 100%'); await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(800);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('/'); await espera(300);
    confere('com janela aberta a barra não leva à busca que está atrás dela', (await foco()).campo !== true, await foco());
    // o teclado do "separado"
    const modo = await page.$eval('.acn-opit-tabela input.acn-opit-sep', e => e.getAttribute('inputmode'));
    confere('o campo "separado" pede o teclado decimal', modo === 'decimal', modo);
    await clicarEm(page, '.acn-alm-kiting .acn-modal-rodape', 'Cancelar'); await espera(600);
    // o teclado dos volumes
    await expandirLote(page); await espera(400);
    await clicarNaLinha(page, OP_E1.opl, 'EMBALAR'); await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    const modos = await page.evaluate(() => ['#alm-peso-0', '#alm-alt-0', '#alm-larg-0', '#alm-comp-0'].map(s => document.querySelector(s)?.getAttribute('inputmode')));
    confere('peso e as três medidas pedem o teclado decimal', modos.every(m => m === 'decimal'), modos);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

// o que passa da borda da janela: o botão de repetir e a tabela do checklist não podem vazar
const vazamentos = (page, seletorJanela) => page.evaluate((s) => {
  const j = document.querySelector(s); if (!j) return { achou: false };
  const r = j.getBoundingClientRect();
  const fora = [...j.querySelectorAll('button, input, .acn-opit-tabela')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => (e.getAttribute('aria-label') || e.innerText || e.className || e.tagName).toString().slice(0, 40));
  return { achou: true, fora, rolagemDaPagina: document.documentElement.scrollWidth > window.innerWidth + 1 };
}, seletorJanela);

async function cenaD(nome, opcoes) {
  console.log(`D) Layout — ${nome}`);
  const t = await abrirAlmox([OP_KIT, OP_E1, OP_E2], opcoes);
  const { page, gravacoes, browser } = t;
  try {
    // o checklist
    await clicarNaLinha(page, OP_KIT.opl, 'KITING 100%'); await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(800);
    const tam = await page.evaluate(() => { const c = document.querySelector('.acn-opit-chk'); const b = c.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), celula: Math.round(c.closest('td').getBoundingClientRect().width) }; });
    if (opcoes.toque) confere('no toque a caixinha de separar tem pelo menos 24 px (e, na tabela, a célula 40 px; no celular a linha vira cartão e a célula é um item do cartão)', tam.w >= 24 && tam.h >= 24 && (opcoes.largura < 640 || tam.celula >= 40), tam);
    else confere('com mouse a caixinha segue com 16 px', tam.w === 16, tam);
    let v = await vazamentos(page, '.acn-alm-kiting');
    confere('o checklist cabe na janela', v.achou && v.fora.length === 0 && !v.rolagemDaPagina, v);
    await page.screenshot({ path: path.join(FOTOS, `onda4a-D-${nome}-checklist.png`) });
    await clicarEm(page, '.acn-alm-kiting .acn-modal-rodape', 'Cancelar'); await espera(600);
    // o botão de repetir
    await expandirLote(page); await espera(500);
    await clicarNaLinha(page, OP_E1.opl, 'EMBALAR'); await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    await digitarVolume(page, 0, VOL); await page.type('#alm-seriais', 'ZZSERIAL1');
    gravacoes.length = 0;
    await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar'); await espera(6000);
    await clicarNaLinha(page, OP_E2.opl, 'EMBALAR'); await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    confere('a /02 oferece repetir', (await botaoRepetir(page)) !== null, await botaoRepetir(page));
    v = await vazamentos(page, '.acn-alm-emb');
    confere('o botão de repetir e a janela de embalar cabem, sem rolagem lateral na página', v.achou && v.fora.length === 0 && !v.rolagemDaPagina, v);
    await page.screenshot({ path: path.join(FOTOS, `onda4a-D-${nome}-embalar.png`) });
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
