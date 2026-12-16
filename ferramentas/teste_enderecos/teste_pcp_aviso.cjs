// PCP 1.5 (15/12/2026): o número de OPs esperando o PCP no menu e no Início, e o aviso diário no painel Avisos. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_aviso.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const diasAtras = (n) => new Date(Date.now() - n * 86400000).toISOString();
const op = (n, extra) => ({ id: uuid(n), status_geral: 'Em Espera PCP', status_almox: null, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', pausa_comercial_em: null,
  data_chegada_pcp: diasAtras(30), data_liberacao_bom: null, data_liberacao_almox: null, data_recebimento_almox: null, almox_horas_na_fila: 0, ...extra });
// 2 esperando (uma parada há semanas, uma de agora há pouco); a pausada e a de envio com pendência ficam fora
const ESPERA = [op(31, {}), op(32, { data_chegada_pcp: diasAtras(0) }), op(33, { pausa_comercial_em: diasAtras(2) }),
  op(34, { status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia', fluxo_entrega: 'envio_material' })];
const hoje = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const AVISO = { id: uuid(41), mencionado_id: uuid(900), contexto: 'calendario', contexto_id: `pcp_espera:fila:${hoje}`, contexto_descricao: 'Calendário', campo: 'data',
  texto_trecho: 'Hoje: PCP: 46 OPs esperando, 5 paradas há mais de 48 h úteis (a mais antiga há 17 dias úteis)', aba_destino: 'pcp', lida: false, resolvida: false, mencionante_nome: 'Sistema', criado_em: new Date().toISOString() };

let recusar = false;
const leituras = [];
const simular = (url, r) => {
  if (/\/rest\/v1\/oples\?/.test(url) && /almox_horas_na_fila/.test(url) && !/select=\*/.test(url)) { leituras.push(url); return recusar ? { status: 500, body: { message: 'recusado no teste' } } : { body: ESPERA }; }
  if (/\/rest\/v1\/mencoes\?/.test(url) && /contexto=eq\.calendario/.test(url)) {
    return r.method() === 'HEAD' ? { body: [], headers: { 'content-range': '0-0/1', 'access-control-expose-headers': 'content-range' } } : { body: [AVISO] };
  }
  if (/\/rest\/v1\/oples\?/.test(url)) return { body: objeto(r.headers()) ? null : [] };
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, largura: 1366 });
  await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => /OPs esperando o PCP/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
  await espera(1500);

  console.log('\n1) o Início');
  const linha = await page.evaluate(() => [...document.querySelectorAll('.acn-ini-linha-botao')].map((b) => b.innerText.replace(/\s+/g, ' ')).find((t) => /PCP/.test(t)) || '');
  confere('a linha do PCP diz quantas e há quanto tempo', /OPs esperando o PCP, a mais antiga há \d+ dias úteis/.test(linha) && /\b2\b/.test(linha), linha);
  confere('a leitura é leve (só as etapas em que uma OP espera o PCP)', leituras.length >= 1 && leituras.every((u) => /status_geral=in\./.test(decodeURIComponent(u)) && !/select=\*/.test(u)), leituras);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'pcp_aviso_inicio.png') });

  console.log('\n2) o menu');
  const selo = await page.evaluate(() => { const b = [...document.querySelectorAll('.sidebar-item')].find((x) => x.querySelector('.sidebar-rotulo')?.textContent.trim() === 'PCP'); const s = b?.querySelector('.sidebar-contador'); return s ? { n: s.textContent, alerta: s.classList.contains('alerta'), titulo: s.title, cor: getComputedStyle(s).color } : null; });
  confere('o número no PCP é 2, em vermelho porque há OP parada', !!selo && selo.n === '2' && selo.alerta, selo);
  confere('a dica diz quantas e há quanto tempo', !!selo && /2 OPs esperando o PCP, a mais antiga há/.test(selo.titulo), selo?.titulo);

  console.log('\n3) o painel Avisos');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Avisos/.test(b.getAttribute('title') || b.innerText || ''))?.click());
  await espera(2500);
  const texto = await page.evaluate(() => document.body.innerText);
  confere('o aviso aparece com o nome da fonte e o selo vermelho', /OPs esperando o PCP/.test(texto) && /OPs paradas/.test(texto) && /46 OPs esperando/.test(texto), texto.slice(0, 400));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'pcp_aviso_painel.png') });
  const abriu = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Abrir'); if (b) b.click(); return !!b; });
  await espera(1500);
  confere('"Abrir" leva ao PCP', abriu && /#\/pcp/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));

  console.log('\n4) a leitura recusada não vira zero');
  recusar = true;
  await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(3500);
  const semNumero = await page.evaluate(() => ({ linha: [...document.querySelectorAll('.acn-ini-linha-botao')].some((b) => /PCP/.test(b.innerText)),
    selo: !![...document.querySelectorAll('.sidebar-item')].find((x) => x.querySelector('.sidebar-rotulo')?.textContent.trim() === 'PCP')?.querySelector('.sidebar-contador') }));
  confere('sem a leitura, não há linha nem número', !semNumero.linha && !semNumero.selo, semNumero);

  confere('nada gravado além da rotina do login', gravacoes.filter((g) => !/ver_como_encerrar|\/mencoes/.test(g.url)).length === 0, gravacoes.map((g) => g.url));
  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
