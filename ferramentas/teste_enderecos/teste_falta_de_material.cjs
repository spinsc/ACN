// "Falta material" e "Liberar com pendência" com os itens (Onda 2 do Almoxarifado, itens 2.1 e 2.2, 15/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. a lista traz só o que falta separar; exige item, quantidade e motivo; grava na OP e avisa o PCP e o Compras (Menções e andamento)
//   B. "Liberar com pendência" com os itens
//   C. OP sem lista de material: só o texto
//   D. o aviso que não sai fica em vermelho (a OP já foi gravada)
//   E. a falta em lote avisa uma vez só
//   F. layout em celular e tablet
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_falta_de_material.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, lerAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ITEM_A = { item_id: uuid(801), nome: 'CABO 70MM', codigo: '123', unidade: 'm', quantidade: 5 };
const ITEM_B = { item_id: uuid(802), nome: 'CONECTOR X', codigo: '456', unidade: 'un', quantidade: 4 };
const ITEM_C = { item_id: uuid(803), nome: 'PARAFUSO M10', codigo: '789', unidade: 'un', quantidade: 10 };
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, responsavel_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [], saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null, almox_motivo_espera: null, almox_motivo_obs: null, veiculo_id: null,
  data_chegada_pcp: '2026-12-02T12:00:00.000Z', partes_adaptacao: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(960 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-6), data_prevista_entrega: dia(7), modelo: 'ZZ RANGER', bom_itens: [], kit_conferencia: null, ...extra });
// o B está completo e o C separado pela metade (3,5 de 10): a lista oferece só o A (5 m) e o C (6,5 un)
const kitPelaMetade = { agrupado: true, linhas: [{ item_id: ITEM_B.item_id, unidade: 'un', nome: ITEM_B.nome, separado: 4 }, { item_id: ITEM_C.item_id, unidade: 'un', nome: ITEM_C.nome, separado: 3.5 }] };

const USUARIOS = [
  { id: uuid(901), nome: 'ZZ RESPONSAVEL PCP', ativo: true, perfil: 'Admin', abas_permitidas: [] },
  { id: uuid(902), nome: 'ZZ COM ABA PCP', ativo: true, perfil: 'Gerente', abas_permitidas: ['pcp'] },
  { id: uuid(903), nome: 'ZZ COMPRAS UM', ativo: true, perfil: 'Compras', abas_permitidas: ['compras'] },
  { id: uuid(904), nome: 'ZZ SO ABA COMPRAS', ativo: true, perfil: 'Gerente', abas_permitidas: ['compras'] },
];
const RESPONSAVEIS = [{ perfil: 'PCP', usuario_id: uuid(901) }];

const estado = { fila: [], semUsuarios: false };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  const u = desc(url);
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /abas_permitidas/.test(u) && /ativo=eq\.true/.test(u)) return estado.semUsuarios ? { status: 500, body: { message: 'falha simulada' } } : { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(u)) return { body: RESPONSAVEIS };
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (url.match(/[?&]id=eq\.([^&]+)/) || [])[1] }] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const menuDaLinha = async (page, texto, item) => {
  const abriu = await page.evaluate((t) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(t) && x.getClientRects().length); const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (!b) return false; b.click(); return true; }, texto);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate((i) => { const b = [...document.querySelectorAll('.acn-menu-item')].find(x => x.innerText.trim() === i); if (!b) return false; b.click(); return true; }, item);
};
const corpo = (g) => { try { return JSON.parse(g.corpo || '{}'); } catch (e) { return {}; } };
const tudoDe = (t, re) => t.gravacoes.filter(g => re.test(g.url)).map(corpo).flatMap(c => (Array.isArray(c) ? c : [c]));
const patches = (t) => t.gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url));
const janela = (page) => page.evaluate(() => { const j = document.querySelector('.acn-alm-falta'); return j ? { texto: j.innerText, linhas: [...j.querySelectorAll('[data-teste="lista-da-falta"] tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), semLista: !!j.querySelector('[data-teste="sem-lista-da-falta"]') } : null; });
const clicarBotao = (page, re) => page.evaluate((s) => { const b = [...document.querySelectorAll('.acn-alm-falta button')].find(x => new RegExp(s, 'i').test(x.innerText)); if (!b || b.disabled) return false; b.click(); return true; }, re);
const marcar = (page, nome) => page.evaluate((n) => { const c = document.querySelector(`.acn-alm-falta input[aria-label="Falta ${n}"]`); if (!c) return false; c.click(); return true; }, nome);
const digitarQtd = async (page, nome, valor) => {
  const sel = `.acn-alm-falta input[aria-label="Quantidade que falta de ${nome}"]`;
  await page.focus(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor !== '') await page.type(sel, valor);
};
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '));
// os avisos são nós do React: NÃO se removem à mão (derruba a tela). Cada conferência procura a frase própria da sua mensagem, então o aviso anterior que ainda está na tela não a confunde.
const limparAvisos = async () => {};
const fechar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-alm-falta button')].find(x => /Cancelar/.test(x.innerText)); if (b) b.click(); });

(async () => {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    // ── A. falta material com a lista ──
    estado.fila = [
      op(1, 'A9811.2612', { bom_itens: [ITEM_A, ITEM_B, ITEM_C], kit_conferencia: kitPelaMetade }),
      op(2, 'A9812.2612', { bom_itens: [] }),
    ];
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    confere('o menu da linha tem "Falta material"', await menuDaLinha(page, 'A9811.2612', 'Falta material'));
    await espera(600);
    let j = await janela(page);
    confere('a lista traz só o que falta separar: o cabo (5 m) e o parafuso (6,5 un); o conector completo não', j && j.linhas.length === 2 && /CABO 70MM\s*123 5 m/.test(j.linhas[0]) && /PARAFUSO M10\s*789 6,5 un/.test(j.linhas[1]) && !/CONECTOR/.test(j.texto), j);
    await page.screenshot({ path: path.join(FOTOS, 'falta_janela_desktop.png') });
    await limparAvisos(page);
    const g0 = t.gravacoes.length;
    await clicarBotao(page, 'Confirmar falta'); await espera(500);
    confere('sem marcar item não grava', /Marque o que está faltando/.test((await avisos(page))) && t.gravacoes.length === g0, await avisos(page));
    await marcar(page, 'CABO 70MM'); await espera(200);
    await digitarQtd(page, 'CABO 70MM', '');
    await limparAvisos(page);
    await clicarBotao(page, 'Confirmar falta'); await espera(500);
    confere('quantidade vazia não grava', /quantidade que falta de CABO 70MM/.test((await avisos(page))) && t.gravacoes.length === g0, await avisos(page));
    await digitarQtd(page, 'CABO 70MM', '3.5');
    await limparAvisos(page);
    await clicarBotao(page, 'Confirmar falta'); await espera(500);
    confere('sem motivo não grava', /motivo da falta/.test((await avisos(page))) && t.gravacoes.length === g0, await avisos(page));
    await marcar(page, 'PARAFUSO M10'); await espera(200);
    await page.type('#alm-falta', '  o fornecedor atrasou, chega na quinta  ');
    await clicarBotao(page, 'Confirmar falta'); await espera(3000);
    const p = patches(t).map(corpo);
    confere('grava na OP: etapa "Falta de Material" e o texto com as quantidades digitadas', p.length === 1 && p[0].status_almox === 'Falta de Material' && p[0].obs_almox === '3,5 m CABO 70MM (cód 123); 6,5 un PARAFUSO M10 (cód 789) — o fornecedor atrasou, chega na quinta', p);
    const men = tudoDe(t, /\/rest\/v1\/mencoes/);
    confere('avisa o PCP (responsável e quem tem a aba) e o Compras (o perfil, não quem só tem a aba)', men.length === 3 && men.map(m => m.mencionado_nome).sort().join('|') === 'ZZ COM ABA PCP|ZZ COMPRAS UM|ZZ RESPONSAVEL PCP', men.map(m => m.mencionado_nome));
    confere('cada aviso abre a aba do papel e leva o texto com a OP', men.every(m => m.contexto === 'op' && m.contexto_id === 'A9811.2612' && /OP A9811\.2612 — falta de material \(Almoxarifado\): 3,5 m CABO 70MM/.test(m.texto_trecho)) && men.find(m => m.mencionado_nome === 'ZZ COMPRAS UM').aba_destino === 'compras' && men.find(m => m.mencionado_nome === 'ZZ COM ABA PCP').aba_destino === 'pcp', men.map(m => [m.mencionado_nome, m.aba_destino]));
    const ac = tudoDe(t, /\/rest\/v1\/op_acompanhamentos/);
    confere('deixa no andamento da OP', ac.length === 1 && ac[0].referencia_id === 'A9811.2612' && /falta de material/.test(ac[0].texto), ac);
    confere('a janela fecha', !(await janela(page)));

    // ── B. liberar com pendência ──
    t.gravacoes.length = 0;
    confere('"Liberar com pendência" abre a janela com a lista', await menuDaLinha(page, 'A9811.2612', 'Liberar com pendência'));
    await espera(600);
    j = await janela(page);
    confere('a janela é a da pendência', j && /Liberar com Pendencia/.test(j.texto) && j.linhas.length === 2 && /Quantidade que fica pendente/i.test(j.texto), j && j.texto.slice(0, 200));
    await limparAvisos(page);
    await clicarBotao(page, 'Liberar com pendência'); await espera(500);
    confere('sem marcar item não libera', /Marque os itens que ficam pendentes/.test((await avisos(page))) && t.gravacoes.length === 0, await avisos(page));
    await page.evaluate(() => document.querySelector('.acn-alm-falta input[aria-label="Marcar todos os itens"]').click()); await espera(200);
    await page.type('#alm-pend', 'só falta o que está marcado');
    await clicarBotao(page, 'Liberar com pendência'); await espera(3000);
    const pp = patches(t).map(corpo);
    confere('grava "Liberado com Pendencia" com os dois itens na quantidade que falta', pp.length === 1 && pp[0].status_almox === 'Liberado com Pendencia' && pp[0].obs_almox === '5 m CABO 70MM (cód 123); 6,5 un PARAFUSO M10 (cód 789) — só falta o que está marcado', pp);
    confere('o aviso diz "liberada com pendência"', tudoDe(t, /\/rest\/v1\/mencoes/).length === 3 && tudoDe(t, /\/rest\/v1\/mencoes/).every(m => /liberada com pendência \(Almoxarifado\)/.test(m.texto_trecho)));

    // ── C. OP sem lista de material ──
    t.gravacoes.length = 0;
    await menuDaLinha(page, 'A9812.2612', 'Falta material'); await espera(600);
    j = await janela(page);
    confere('sem lista de material: só o texto, com o recado', j && j.semLista && j.linhas.length === 0 && /não tem lista de material/.test(j.texto), j && j.texto.slice(0, 200));
    await limparAvisos(page);
    await clicarBotao(page, 'Confirmar falta'); await espera(500);
    confere('sem texto não grava', /motivo da falta/.test((await avisos(page))) && t.gravacoes.length === 0, await avisos(page));
    await page.type('#alm-falta', 'faltou o cabo de 70mm — 5 m');
    await clicarBotao(page, 'Confirmar falta'); await espera(3000);
    confere('com o texto, grava e avisa', patches(t).length === 1 && corpo(patches(t)[0]).obs_almox === 'faltou o cabo de 70mm — 5 m' && tudoDe(t, /\/rest\/v1\/mencoes/).length === 3);

    // ── D. o aviso que não sai fica em vermelho ──
    estado.semUsuarios = true; t.gravacoes.length = 0;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    await menuDaLinha(page, 'A9812.2612', 'Falta material'); await espera(600);
    await page.type('#alm-falta', 'sem aviso'); await limparAvisos(page);
    await clicarBotao(page, 'Confirmar falta'); await espera(3000);
    const corpoTela = await page.evaluate(() => document.body.innerText);
    confere('a OP foi gravada e o aviso que não saiu aparece em vermelho, sem dizer que deu tudo certo', patches(t).length === 1 && /NÃO saiu/.test(corpoTela) && /falha simulada/.test(corpoTela) && tudoDe(t, /\/rest\/v1\/mencoes/).length === 0, corpoTela.slice(0, 300));
    estado.semUsuarios = false;

    // ── E. falta em lote ──
    estado.fila = [op(3, 'A9813.2612/1'), op(4, 'A9813.2612/2')];
    t.gravacoes.length = 0;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const abriuLote = await menuDaLinha(page, 'Lote —', 'Falta material em lote');
    await espera(600);
    confere('o menu do lote tem "Falta material em lote"', abriuLote);
    await page.evaluate(() => { const ta = document.querySelector('.modal-box textarea'); if (ta) { ta.focus(); } });
    await page.keyboard.type('ZZ lote sem o parafuso');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button')].find(x => /CONFIRMAR|APLICAR|GRAVAR/i.test(x.innerText) && !x.disabled); if (b) b.click(); });
    await espera(4000);
    const ml = tudoDe(t, /\/rest\/v1\/mencoes/);
    confere('as duas unidades são marcadas e o PCP e o Compras recebem UM aviso do lote', patches(t).length === 2 && ml.length === 3 && ml.every(m => /2 unidade\(s\) do lote A9813\.2612/.test(m.texto_trecho)), { patches: patches(t).length, ml: ml.map(m => m.texto_trecho) });

    // ── F. layout em celular e tablet ──
    estado.fila = [op(1, 'A9811.2612', { bom_itens: [ITEM_A, ITEM_B, ITEM_C], kit_conferencia: kitPelaMetade })];
    for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
      await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
      const abriu = await menuDaLinha(page, 'A9811.2612', 'Falta material'); await espera(700);
      await marcar(page, 'CABO 70MM'); await espera(200);
      const c = await page.evaluate(() => {
        const j = document.querySelector('.acn-alm-falta'); const larg = window.innerWidth;
        if (!j) return null;
        const jr = j.getBoundingClientRect();
        const fora = [...j.querySelectorAll('*')].filter(x => x.getClientRects().length && x.getBoundingClientRect().right > jr.right + 1 && !x.closest('.acn-rolagem')).length;
        return { larg, doc: document.documentElement.scrollWidth, janelaDireita: Math.round(jr.right), janelaEsquerda: Math.round(jr.left), fora };
      });
      confere('layout ' + nome + ': a janela de falta com a lista abre e cabe na tela', abriu && c && c.janelaDireita <= c.larg + 1 && c.janelaEsquerda >= -1 && c.fora === 0 && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'falta_janela_' + nome + '.png') });
      await fechar(page);
    }
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
