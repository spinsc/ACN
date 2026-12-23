// "Carga do PCP" (6.4 do PLANO_PCP.md, D15 do Matheus: só contar), com OPs INVENTADAS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
//   A. Relatórios › Carga do PCP (#/relatorios/cargapcp): as 12 semanas, os números de cada uma, a média das semanas fechadas e a semana em curso
//   B. o filtro por tipo de projeto refaz a conta
//   C. leitura que falha: faixa vermelha, nenhum número ("0 chegaram" pareceria folga) e "Tentar de novo"
//   D. o layout em celular e tablet
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_carga.cjs [pasta das fotos]    (SO=A,B,C,D)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// a segunda-feira da semana de hoje (dia local, como a tela) e um instante (15:00 UTC ≈ meio-dia em Brasília) em k semanas a partir dela + d dias
const hoje = new Date();
const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - ((hoje.getDay() + 6) % 7));
const quando = (k, d) => { const x = new Date(Date.UTC(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + 7 * k + d, 15, 0, 0)); return x.toISOString(); };
const op = (n, extra) => ({ id: uuid(n), opl: 'ZZ' + n, tipo_projeto: 'Adaptação', quantidade: 1, data_chegada_pcp: null, pcp_kiting_em: null, pcp_producao_em: null, ...extra });
const OPS = [
  op(71, { quantidade: 1, data_chegada_pcp: quando(-2, 1), pcp_kiting_em: quando(-1, 2), pcp_producao_em: quando(-1, 3) }),   // chegou há duas semanas, saiu na semana passada
  op(72, { quantidade: 3, data_chegada_pcp: quando(-1, 0), pcp_kiting_em: quando(-1, 4) }),                                   // lote de 3: chegou e saiu na semana passada
  op(73, { tipo_projeto: 'Rádio', quantidade: 2, data_chegada_pcp: quando(-1, 1) }),                                          // rádio: só chegou
  op(74, { data_chegada_pcp: quando(0, 0) }),                                                                                  // chegou nesta semana
  op(75, { tipo_projeto: null, quantidade: null, pcp_kiting_em: quando(0, 0) }),                                               // saiu nesta semana, sem tipo e sem quantidade
];

const estado = { falha: false };
const simular = (url) => {
  if (/\/rest\/v1\/oples\?/.test(url) && /pcp_kiting_em\.gte/.test(decodeURIComponent(url))) return estado.falha ? { status: 500, body: { message: 'falha simulada' } } : { body: OPS };
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};

async function abrirRelatorio(largura = 1500) {
  const amb = await abrir({ simular, largura, toque: largura < 700 });
  await amb.page.goto(BASE + '#/relatorios/cargapcp', { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForSelector('[data-teste="rel-carga-pcp"]', { timeout: 30000 });
  await espera(1500);
  return amb;
}
const texto = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || null, sel);
const linhaDaSemana = (page, rotulo) => page.evaluate((r) => { const tr = [...document.querySelectorAll('[data-teste="carga-linha"]')].find((x) => x.querySelector('td')?.innerText.includes(r)); return tr ? { celulas: [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()), emCurso: tr.classList.contains('acn-linha-marca') } : null; }, rotulo);
const dd = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
const rotuloDaSemana = (k) => { const i = new Date(Date.UTC(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + 7 * k)); const f = new Date(i.getTime() + 6 * 86400000); return `${dd(i)} a ${dd(f)}`; };
const semErros = (f) => confere('sem erro de página', !f.filter((e) => !/status of 5\d\d/.test(String(e))).length, f);

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) o relatório');
    estado.falha = false;
    const t = await abrirRelatorio(); const { page } = t;
    confere('o chip "Carga do PCP" está nos relatórios', await page.evaluate(() => [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Carga do PCP')));
    confere('o endereço é o do relatório', (await page.evaluate(() => location.hash)).startsWith('#/relatorios/cargapcp'));
    const linhas = await page.evaluate(() => document.querySelectorAll('[data-teste="carga-linha"]').length);
    confere('mostra as 12 semanas', linhas === 12, linhas);
    const primeira = await page.evaluate(() => document.querySelector('[data-teste="carga-linha"] td')?.innerText.replace(/\s+/g, ' ').trim());
    confere('a semana em curso vem em cima, marcada', /em curso/.test(primeira || '') && (await linhaDaSemana(page, rotuloDaSemana(0)))?.emCurso === true, primeira);
    const w1 = await linhaDaSemana(page, rotuloDaSemana(-1));
    confere('semana passada: chegaram 2 OPs · 5 unidades (o lote de 3 e o rádio de 2)', /^2 OPs · 5 unidades/.test(w1?.celulas[1] || ''), w1);
    confere('semana passada: liberadas ao kiting 2 OPs · 4 unidades', /^2 OPs · 4 unidades/.test(w1?.celulas[2] || ''), w1);
    confere('semana passada: foi à produção 1 OP · 1 unidade', /^1 OP · 1 unidade/.test(w1?.celulas[3] || ''), w1);
    confere('semana passada: entrou − saiu = 0', w1?.celulas[4] === '0', w1);
    confere('a quebra por tipo aparece na célula (Adaptação e Rádio)', /Adaptação: 1/.test(w1?.celulas[1] || '') && /Rádio: 1/.test(w1?.celulas[1] || ''), w1?.celulas[1]);
    const w2 = await linhaDaSemana(page, rotuloDaSemana(-2));
    confere('há duas semanas: chegou 1 OP · 1 unidade', /^1 OP · 1 unidade/.test(w2?.celulas[1] || ''), w2);
    confere('há duas semanas: nada saiu e o saldo é +1', w2?.celulas[2] === '0' && w2?.celulas[4] === '+1', w2);
    const w0 = await linhaDaSemana(page, rotuloDaSemana(0));
    confere('semana em curso: chegou 1 e foi liberada 1 (sem tipo e sem quantidade conta 1 unidade, "Sem tipo")', /^1 OP · 1 unidade/.test(w0?.celulas[1] || '') && /^1 OP · 1 unidade/.test(w0?.celulas[2] || '') && /Sem tipo: 1/.test(w0?.celulas[2] || ''), w0);
    confere('média das semanas fechadas: chegam 0,3 por semana (3 OPs em 11 semanas)', (await texto(page, '[data-teste="carga-media-chegam"]')) === '0,3', await texto(page, '[data-teste="carga-media-chegam"]'));
    confere('média de saídas ao kiting: 0,2', (await texto(page, '[data-teste="carga-media-kiting"]')) === '0,2', await texto(page, '[data-teste="carga-media-kiting"]'));
    confere('a semana em curso fica fora da média e aparece à parte (1 / 1)', (await texto(page, '[data-teste="carga-atual"]')) === '1 / 1', await texto(page, '[data-teste="carga-atual"]'));
    confere('o texto de ajuda diz que não diz o que cabe', /não diz o que cabe/.test((await texto(page, '[data-teste="rel-carga-pcp"] .acn-ajuda')) || ''));
    await page.screenshot({ path: path.join(FOTOS, 'carga_pcp_a.png') });
    semErros(t.falhasDePagina);
    confere('nada foi gravado', t.gravacoes.filter((g) => !/ver_como_encerrar/.test(g.url)).length === 0, t.gravacoes.map((g) => g.url));
    await t.browser.close();
  }

  if (rodar('B')) {
    console.log('\nB) o filtro por tipo');
    estado.falha = false;
    const t = await abrirRelatorio(); const { page } = t;
    confere('há chips de tipo (Todos, Adaptação, Rádio, Sem tipo)', await page.evaluate(() => ['Todos', 'Adaptação', 'Rádio', 'Sem tipo'].every((n) => [...document.querySelectorAll('[data-teste="rel-carga-pcp"] button')].some((b) => b.innerText.trim() === n))));
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="rel-carga-pcp"] button')].find((b) => b.innerText.trim() === 'Rádio')?.click()); await espera(800);
    const w1 = await linhaDaSemana(page, rotuloDaSemana(-1));
    confere('só Rádio: semana passada chegou 1 OP · 2 unidades e nada saiu', /^1 OP · 2 unidades/.test(w1?.celulas[1] || '') && w1?.celulas[2] === '0', w1);
    confere('com o tipo escolhido a célula não repete a quebra por tipo', !/Rádio: 1/.test(w1?.celulas[1] || ''), w1?.celulas[1]);
    confere('a média também refaz (1 OP em 11 semanas = 0,1)', (await texto(page, '[data-teste="carga-media-chegam"]')) === '0,1', await texto(page, '[data-teste="carga-media-chegam"]'));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) a leitura falha');
    estado.falha = true;
    const t = await abrirRelatorio(); const { page } = t;
    const faixa = await page.evaluate(() => document.querySelector('[data-teste="rel-carga-pcp"] .acn-faixa')?.innerText.replace(/\s+/g, ' ').trim() || null);
    confere('faixa vermelha: não foi possível ler, e isso não quer dizer que não chegou nenhuma', /Não foi possível ler as OPs do PCP/.test(faixa || '') && /NÃO quer dizer que não chegou nenhuma/.test(faixa || ''), faixa);
    confere('nenhum número é mostrado (zero pareceria folga)', await page.evaluate(() => !document.querySelector('[data-teste="carga-kpis"]') && !document.querySelector('[data-teste="carga-semanas"]')));
    confere('há "Tentar de novo"', await page.evaluate(() => [...document.querySelectorAll('[data-teste="rel-carga-pcp"] button')].some((b) => /Tentar de novo/.test(b.innerText))));
    estado.falha = false;
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="rel-carga-pcp"] button')].find((b) => /Tentar de novo/.test(b.innerText))?.click()); await espera(1500);
    confere('depois de "Tentar de novo" os números aparecem', await page.evaluate(() => !!document.querySelector('[data-teste="carga-semanas"]')));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('D')) {
    console.log('\nD) o layout');
    estado.falha = false;
    for (const [nome, largura] of [['celular', 390], ['tablet', 820]]) {
      const t = await abrirRelatorio(largura); const { page } = t;
      const medida = await page.evaluate(() => {
        const janela = window.innerWidth;
        const raiz = document.querySelector('[data-teste="rel-carga-pcp"]');
        const fora = [...raiz.querySelectorAll('.acn-kpi, .acn-ajuda, .acn-filtros, .acn-faixa')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > janela + 1 || r.left < -1); }).length;
        return { janela, fora, rolagemDaPagina: document.documentElement.scrollWidth - janela };
      });
      confere(`${nome} (${largura}px): os números e a ajuda cabem na largura`, medida.fora === 0 && medida.rolagemDaPagina <= 1, medida);
      await page.screenshot({ path: path.join(FOTOS, `carga_pcp_${nome}.png`) });
      await t.browser.close();
    }
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
