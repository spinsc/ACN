// "Retiradas por setor" no painel do estoque (16/12/2026), na tela, com tudo INVENTADO e nada gravado:
//   A. os destinos somam certo, o sem destino aparece em vermelho, o bloco abre com os itens e quem retirou, a planilha leva os mesmos números
//   B. o período muda o que se pede ao banco; datas incompletas ou invertidas não leem nada
//   C. leitura que falha avisa e oferece tentar de novo (nunca "nenhuma retirada"); período sem nada diz que não há
//   D. clicar fora fecha sem perguntar (período é filtro, não é coisa digitada)
//   E. celular
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_retiradas_por_setor.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const XLSX = require(path.join(__dirname, '../../node_modules/xlsx'));
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };

const CABO = uuid(801), LUVA = uuid(802);
const agora = new Date().toISOString();
const mov = (n, item, qtd, quem, destino) => ({ id: uuid(980 + n), item_id: item, item_codigo: item === CABO ? '123' : '456', item_nome: item === CABO ? 'ZZ CABO' : 'ZZ LUVA', quantidade: qtd, criado_em: agora,
  retirado_por_nome: quem, criado_por_nome: 'ZZ ALMOX', observacoes: null, vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, ...destino });
const SERR = { vinculo_tipo: 'centro_custo', vinculo_id: uuid(990), vinculo_descricao: 'PROD-008.01 · Serralheria' };
const PROD = { vinculo_tipo: 'centro_custo', vinculo_id: uuid(991), vinculo_descricao: 'PROD-008.02 · Produção' };
const MOVS = [
  mov(1, CABO, 2.5, 'ZZ ANA', SERR), mov(2, CABO, 1.25, 'ZZ BIA', SERR), mov(3, LUVA, 4, 'ZZ ANA', SERR),
  mov(4, CABO, 3, 'ZZ CARLOS', PROD), mov(5, LUVA, 1, 'ZZ DUDA', { vinculo_tipo: 'op', vinculo_id: uuid(995), vinculo_descricao: 'OP A9001.2612' }), mov(6, LUVA, 2, 'ZZ ANTIGO', {}),
];

const estado = { falha: false, vazio: false, pedidos: [] };
const simular = (url, r) => {
  const u = desc(url);
  if (/\/rest\/v1\/estoque_movimentos\?/.test(u) && /motivo=eq\.retirada/.test(u)) {
    estado.pedidos.push(u);
    if (estado.falha) return { status: 500, body: { message: 'falha simulada' } };
    return { body: estado.vazio ? [] : MOVS };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u) && /select=id,unidade/.test(u)) return { body: [{ id: CABO, unidade: 'M' }, { id: LUVA, unidade: 'PAR' }] };
  return null;
};
const escritaSimulada = () => null;

const JAN = '[aria-label="Retiradas por setor"]';
const texto = (page) => page.evaluate((j) => { const x = document.querySelector(j); return x ? x.innerText.replace(/\s+/g, ' ') : null; }, JAN);
const blocos = (page) => page.evaluate((j) => [...document.querySelectorAll(j + ' .acn-ret-destino')].map((s) => ({ texto: s.querySelector('.acn-ret-cab').innerText.replace(/\s+/g, ' '), sem: s.classList.contains('sem') })), JAN);
const clicar = (page, re) => page.evaluate((j, s) => { const b = [...document.querySelectorAll(j + ' button')].find((x) => new RegExp(s).test(x.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; }, JAN, re);
const abrirJanela = async (page) => {
  await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
  const abriu = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Retiradas por setor/.test(x.innerText) && x.getClientRects().length); if (!b) return false; b.click(); return true; });
  if (abriu) await page.waitForSelector(JAN, { timeout: 8000 });
  await espera(1500);
  return abriu;
};
const data = async (page, indice, valor) => page.evaluate((j, i, v) => {
  const campo = document.querySelectorAll(j + ' input[type=date]')[i];
  const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  set.call(campo, v); campo.dispatchEvent(new Event('input', { bubbles: true })); campo.dispatchEvent(new Event('change', { bubbles: true }));
}, JAN, indice, valor);
const filtros = (u) => ({ desde: (/criado_em=gte\.([^&]+)/.exec(u) || [])[1] || null, antes: (/criado_em=lt\.([^&]+)/.exec(u) || [])[1] || null });

async function principal() {
  console.log('A) Somado por destino');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    confere('o painel do estoque tem o botão e a janela abre', await abrirJanela(page));
    const b = await blocos(page);
    confere('quatro destinos na ordem: Serralheria, Produção, OPs e sem destino', b.map((x) => x.texto.split(' · ')[0]).join('|').includes('PROD-008.01') && b.length === 4 && /PROD-008\.01 · Serralheria/.test(b[0].texto) && /PROD-008\.02 · Produção/.test(b[1].texto) && /Direto em OPs/.test(b[2].texto) && /Sem destino informado/.test(b[3].texto), b);
    confere('o sem destino vem marcado em vermelho e os outros não', b.length === 4 && b[3].sem && !b[0].sem && !b[2].sem, b);
    confere('o resumo conta lançamentos, destinos e o que ficou sem destino', /6 lançamentos 3 destinos 1 sem destino informado/.test(await texto(page)), await texto(page));
    confere('a Serralheria diz 2 itens e 3 lançamentos', /2 itens · 3 lançamentos/.test(b[0]?.texto || ''), b[0]);
    confere('nenhum valor em reais', !/R\$/.test(await texto(page)));
    await clicar(page, 'PROD-008\\.01'); await espera(400);
    let txt = await texto(page);
    confere('aberto, soma os dois lançamentos do cabo e mostra a unidade do cadastro', /123 ZZ CABO 3,75 M 2/.test(txt) && /456 ZZ LUVA 4 PAR 1/.test(txt), txt);
    confere('e diz quem retirou', /Quem retirou: ZZ ANA, ZZ BIA/.test(txt), txt);
    await clicar(page, 'Direto em OPs'); await espera(400);
    txt = await texto(page);
    confere('o bloco das OPs diz para qual OP foi', /456 ZZ LUVA 1 PAR 1 OP A9001\.2612/.test(txt), txt);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-1.png') });

    await page.evaluate(() => { window.__baixado = null; const o = URL.createObjectURL; URL.createObjectURL = (x) => { window.__baixado = x; return o.call(URL, x); }; });
    await clicar(page, 'Baixar planilha');
    await page.waitForFunction(() => !!window.__baixado, { timeout: 15000 });
    const b64 = await page.evaluate(async () => { const u = new Uint8Array(await window.__baixado.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); });
    const livro = XLSX.read(Buffer.from(b64, 'base64'), { type: 'buffer' });
    const soma = XLSX.utils.sheet_to_json(livro.Sheets['Por destino'], { header: 1, defval: '' });
    const todos = XLSX.utils.sheet_to_json(livro.Sheets['Retiradas'], { header: 1, defval: '' });
    confere('a planilha tem o somado, com a quantidade como número', soma.length === 6 && soma[1][0] === 'PROD-008.01 · Serralheria' && soma[1][3] === 3.75 && soma[1][4] === 'M', soma);
    confere('e cada lançamento, com quem retirou', todos.length === 7 && todos.slice(1).every((l) => typeof l[6] === 'number') && todos.some((l) => l[2] === 'Sem destino informado' && l[3] === 'ZZ ANTIGO'), todos);
    // o sistema, ao abrir, encerra o "Ver como" (ver_como_encerrar): não é da janela
    const gravou = t.gravacoes.filter((g) => !/rpc\/ver_como_encerrar/.test(g.url));
    confere('nada foi gravado', gravou.length === 0, gravou);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);

    console.log('B) Período');
    const hoje = new Date();
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const este = filtros(estado.pedidos[estado.pedidos.length - 1]);
    confere('abre em "Este mês": do dia 1 até hoje', este.desde === `${iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1))}T00:00:00-03:00` && este.antes === `${iso(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1))}T00:00:00-03:00`, este);
    estado.pedidos.length = 0;
    await clicar(page, '^Mês passado$'); await espera(1500);
    const passado = filtros(estado.pedidos[0] || '');
    confere('"Mês passado" pede o mês inteiro', passado.desde === `${iso(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1))}T00:00:00-03:00` && passado.antes === `${iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1))}T00:00:00-03:00`, passado);
    estado.pedidos.length = 0;
    await clicar(page, '^Tudo$'); await espera(1500);
    const tudo = filtros(estado.pedidos[0] || '');
    confere('"Tudo" não limita a data', estado.pedidos.length === 1 && tudo.desde === null && tudo.antes === null, estado.pedidos);
    estado.pedidos.length = 0;
    await clicar(page, '^Escolher datas$'); await espera(800);
    confere('"Escolher datas" sem as datas não lê e diz o que falta', estado.pedidos.length === 0 && /Escolha o primeiro e o último dia/.test(await texto(page)) && (await blocos(page)).length === 0, await texto(page));
    await data(page, 0, '2026-12-10'); await data(page, 1, '2026-12-01'); await espera(800);
    confere('datas invertidas não leem', estado.pedidos.length === 0 && /primeiro dia vem depois do último/.test(await texto(page)), await texto(page));
    await data(page, 1, '2026-12-12'); await espera(1500);
    const escolhido = filtros(estado.pedidos[estado.pedidos.length - 1] || '');
    confere('datas na ordem leem o intervalo, com o último dia inteiro', escolhido.desde === '2026-12-10T00:00:00-03:00' && escolhido.antes === '2026-12-13T00:00:00-03:00' && (await blocos(page)).length === 4, escolhido);

    console.log('C) Leitura que falha e período sem nada');
    estado.falha = true;
    await clicar(page, '^Este mês$'); await espera(2500);
    let txtF = await texto(page);
    confere('a falha é dita e não vale como "nenhuma retirada"', /Não foi possível ler as retiradas: falha simulada/.test(txtF) && !/Nenhuma retirada/.test(txtF) && (await blocos(page)).length === 0, txtF);
    confere('e a planilha fica desligada', !(await clicar(page, 'Baixar planilha')));
    estado.falha = false;
    await clicar(page, 'Tentar de novo'); await espera(2000);
    confere('"Tentar de novo" lê e mostra', (await blocos(page)).length === 4 && !/falha simulada/.test(await texto(page)), await texto(page));
    estado.vazio = true;
    await clicar(page, '^Últimos 90 dias$'); await espera(2000);
    txtF = await texto(page);
    confere('período sem nada diz que não há retirada', /Nenhuma retirada registrada neste período/.test(txtF) && /0 lançamentos/.test(txtF), txtF);
    estado.vazio = false;

    console.log('D) Fechar clicando fora');
    await page.mouse.click(5, 450); await espera(900);
    const depois = await page.evaluate((j) => ({ janela: !!document.querySelector(j), pergunta: !!document.querySelector('.acn-dialogo') }), JAN);
    confere('fecha sem perguntar se quer salvar (o período é filtro)', !depois.janela && !depois.pergunta, depois);
  } finally { await browser.close(); }
}

async function celular() {
  console.log('E) Celular');
  const t = await abrir({ largura: 390, altura: 844, toque: true, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    confere('o botão aparece e a janela abre no celular', await abrirJanela(page));
    await clicar(page, 'PROD-008\\.01'); await espera(400);
    const c = await page.evaluate((s) => { const x = document.querySelector(s); if (!x) return null; const r = x.getBoundingClientRect(); return { larg: window.innerWidth, esq: Math.round(r.left), dir: Math.round(r.right), doc: document.documentElement.scrollWidth, fora: [...x.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1 && !e.closest('.acn-rolagem')).length }; }, JAN);
    confere('a janela cabe no celular', !!c && c.esq >= 0 && c.dir <= c.larg + 1 && c.fora === 0 && c.doc <= c.larg + 1, c);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-2-celular.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  await principal();
  await celular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
