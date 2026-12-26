// "Contar agora" na linha do kit sem saldo (Almoxarifado 5.5, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_contar_no_kit.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ITEM = uuid(800);
const OP = { id: uuid(850), opl: 'A9751.2612', opl_norm: 'a9751.2612', cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz',
  status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, status_bom: 'BOM Liberado', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }],
  bom_itens: [{ item_id: ITEM, nome: 'ZZ CABO', codigo: 'ZZ8', unidade: 'UN', quantidade: 3 }], kit_conferencia: null, criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z',
  data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };

const estado = { saldo: 1 };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(url)) return { body: [] };
    if (url.includes(`id=eq.${OP.id}`)) return { body: obj ? OP : [OP] };
    if (/status_geral=in\./.test(url)) return { body: [OP] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url) && url.includes(ITEM)) {
    const item = { id: ITEM, codigo: 'ZZ8', nome: 'ZZ CABO', unidade: 'UN', estoque_atual: estado.saldo, controla_estoque: true, estoque_minimo: null, estoque_ideal: null, local_estoque: null };
    return { body: obj ? item : [item] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/rpc\/estoque_movimentar/.test(url)) { estado.saldo = JSON.parse(corpo || '{}').p_quantidade; return { body: { ok: true, saldo_depois: estado.saldo, negativo: false } }; }
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const KIT = '.acn-alm-kiting', CONTAR = '[role=dialog][aria-label=Contagem]';
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const linha = (page) => page.evaluate((k) => {
  const tr = [...document.querySelectorAll(k + ' tbody tr')].find(x => x.innerText.includes('ZZ CABO'));
  return tr ? { texto: tr.innerText.replace(/\s+/g, ' '), travada: tr.querySelector('.acn-opit-chk').disabled } : null;
}, KIT);
const movimentos = (g) => g.filter(x => /rpc\/estoque_movimentar/.test(x.url)).map(x => JSON.parse(x.corpo));
const abrirKit = async (t) => {
  await t.page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  await t.page.evaluate((o) => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o)); [...tr.querySelectorAll('button')].find(b => /KITING 100%/i.test(b.innerText)).click(); }, OP.opl);
  await t.page.waitForSelector(KIT + ' .acn-opit-chk', { timeout: 20000 }); await espera(1500);
};

async function principal(largura, altura, toque) {
  console.log(toque ? '2) No celular' : '1) No computador');
  estado.saldo = 1;
  const t = await abrir({ largura, altura, toque, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await abrirKit(t);
    let l = await linha(page);
    confere('a linha sem saldo fica travada e oferece "Contar agora"', !!l && l.travada && /sem saldo: precisa de 3 e tem 1/i.test(l.texto) && /Contar agora/i.test(l.texto), l);
    if (!toque) {
      await page.type('#alm-seriais-kit', 'ZZSERIAL9');
      // a trava olha o que a pessoa diz ter separado: digitando os 3 da lista, com 1 no saldo, o kit não fecha
      const digitarSeparado = async (v) => { const i = await page.$(KIT + ' .acn-opit-sep'); await i.focus(); await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control'); await i.type(v); await espera(300); };
      await digitarSeparado('3');
      await limparAlertas(page);
      await clicar(page, KIT + ' .acn-modal-rodape', 'CONFIRMAR'); await espera(1500);
      const al = await page.evaluate(() => sessionStorage.getItem('__alertas') || '');
      confere('a trava continua: sem saldo o Kit 100% não fecha, e o aviso fala no botão', /Não dá para fechar/.test(al) && /Contar agora/.test(al) && !gravacoes.some(g => /\/rest\/v1\/oples/.test(g.url)), al.slice(0, 300));
      await digitarSeparado('0');
    }
    gravacoes.length = 0;
    await clicar(page, KIT, 'Contar agora'); await page.waitForSelector(CONTAR, { timeout: 8000 }); await espera(400);
    const janela = await page.evaluate((c) => document.querySelector(c).innerText, CONTAR);
    confere('a janela é cega (não mostra o saldo) e diz para somar o que já está na caixa', !/tem 1\b|saldo de hoje/i.test(janela) && /some o que você já separou/.test(janela), janela);
    const emCima = await page.evaluate((c) => { const r = document.querySelector(c + ' input[type=number]').getBoundingClientRect(); return !!document.elementFromPoint(r.left + 5, r.top + 5)?.closest(c); }, CONTAR);
    confere('a contagem abre por cima do kit', emCima);
    const cabe = await page.evaluate((c) => { const r = document.querySelector(c).getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1; }, CONTAR);
    confere('e cabe na tela', cabe);
    await page.screenshot({ path: path.join(FOTOS, toque ? 'contar-2-celular.png' : 'contar-1.png') });
    await clicar(page, CONTAR, 'Cancelar'); await espera(500);
    confere('cancelar não grava e deixa o kit aberto', movimentos(gravacoes).length === 0 && !!(await page.$(KIT)) && !(await page.$(CONTAR)));

    await clicar(page, KIT, 'Contar agora'); await page.waitForSelector(CONTAR, { timeout: 8000 }); await espera(400);
    await page.type(CONTAR + ' input[type=number]', '5');
    await clicar(page, CONTAR, 'Gravar contagem'); await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    const pergunta = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText.replace(/\s+/g, ' '));
    confere('contagem diferente: mostra os dois números e pede para conferir', /tinha 1 UN e você contou 5/.test(pergunta), pergunta);
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click()); await espera(2500);
    const m = movimentos(gravacoes);
    confere('grava a contagem com a marca e a ligação à OP', m.length === 1 && m[0].p_tipo === 'contagem' && m[0].p_quantidade === 5 && m[0].p_motivo === 'contagem' && m[0].p_vinculo_tipo === 'op' && m[0].p_vinculo_id === OP.id && /Contado na separação da OP A9751/.test(m[0].p_observacoes), m);
    l = await linha(page);
    confere('a linha destrava na hora, sem sair do kit', !!l && !l.travada && !/sem saldo/i.test(l.texto) && !(await page.$(CONTAR)), l);
    if (!toque) {
      confere('o que estava digitado no kit continua', await page.evaluate(() => document.querySelector('#alm-seriais-kit').value) === 'ZZSERIAL9');
      await page.click(KIT + ' .acn-opit-chk'); await espera(400);
      confere('e o item pode ser marcado', await page.evaluate((k) => document.querySelector(k + ' .acn-opit-chk').checked, KIT));
    }
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function semPermissao() {
  console.log('3) Quem não conta estoque');
  estado.saldo = 1;
  const t = await abrir({ simular, escritaSimulada, usuario: { id: uuid(9), nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Produção', abas_permitidas: ['almoxarifado'] } });
  try {
    await abrirKit(t);
    const l = await linha(t.page);
    confere('vê a falta, mas não o botão de contar', !!l && /sem saldo/i.test(l.texto) && !/Contar agora/i.test(l.texto), l);
  } finally { await t.browser.close(); }
}

(async () => {
  await principal(1366, 900, false);
  await principal(375, 740, true);
  await semPermissao();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
