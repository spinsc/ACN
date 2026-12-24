// PCP 2.4 (17/12/2026): montar a BOM pelo teclado (setas e Enter na busca, Enter na quantidade, remover sem perguntar a linha em branco) e "Colar lista" código;quantidade.
// Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_bom_teclado.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const SIRENE = uuid(62), TERMINAL = uuid(63), CABO = uuid(64), PARAF = uuid(65), VEIC = uuid(66);
const item = (id, codigo, nome, extra) => ({ id, codigo, nome, unidade: 'UN', categoria: 'PECA', ativo: true, controla_estoque: false, estoque_atual: 0, local_estoque: null, tem_inacabado: false, eh_conjunto_instalacao: false, setor_separacao: null, ...extra });
// o CABO tem 1330 no código: digitar 33 não pode pegá-lo
const ITENS = [item(CABO, '1330', 'ZZ CABO 1330'), item(TERMINAL, '33', 'ZZ TERMINAL'), item(PARAF, '305', 'ZZ PARAFUSO'), item(SIRENE, '900', 'ZZ SIRENE')];
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC, modelo: 'ZZ CARRO T', chassi: 'ZZCHASSI1',
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, data_liberacao_bom: null, itens_vendidos: [], bom_itens: [] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const linha = (item_id, nome, codigo, quantidade) => ({ item_id, nome, codigo, unidade: 'UN', quantidade, nao_cadastrado: !item_id });
const OPA = op(71, { itens_vendidos: [{ item_id: SIRENE, nome: 'ZZ SIRENE', quantidade: 1 }], bom_itens: [linha(SIRENE, 'ZZ SIRENE', '900', 1)] });
const TODAS = [OPA];

let catalogoFalha = false;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)) };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    const codigos = (u.match(/codigo=in\.\(([^)]*)\)/) || [])[1];
    if (codigos !== undefined) {
      if (catalogoFalha) return { status: 500, body: { message: 'ZZ falha simulada', code: 'XX000' } };
      const lista = codigos.split(',').map((s) => s.replace(/"/g, ''));
      return { body: ITENS.filter((i) => lista.includes(i.codigo)) };
    }
    const exato = (u.match(/[?&]codigo=eq\.([^&]+)/) || [])[1];
    if (exato !== undefined) return { body: ITENS.filter((i) => i.codigo === exato) };
    if (/or=\(nome_norm\.ilike/.test(u)) {
      const termos = [...u.matchAll(/nome_norm\.ilike\.%([^%,)]*)%/g)].map((m) => m[1].toLowerCase());
      return { body: ITENS.filter((i) => termos.every((t) => i.nome.toLowerCase().includes(t) || i.codigo.includes(t))) };
    }
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_produtos\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/veiculos\?/.test(url)) return { body: obj ? { tipo: 'carros' } : [{ id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: [{ id }] }; }
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const existe = async (page, sel) => !!(await page.$(sel));
const clicarTexto = (page, texto, raiz = 'body') => page.evaluate((t, r) => { const b = [...document.querySelectorAll(`${r} button`)].find((x) => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto, raiz);
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const clicarNoDialogo = (page, secundario) => page.evaluate((sec) => { const b = document.querySelector('.acn-dialogo-btn' + (sec ? '.secundario' : ':not(.secundario)')); if (!b) return false; b.click(); return true; }, secundario);
// as linhas da BOM na tela: nome, código, quantidade e se a linha tem o foco (e em qual campo)
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-eng-bom .acn-opit-linha')].map((l) => ({
  i: l.getAttribute('data-bom-linha'), nome: l.querySelector('.acn-dmi-busca input')?.value, cod: l.querySelector('.acn-opit-cod')?.innerText || '', qtd: l.querySelector('input.acn-opit-qtd')?.value,
  foco: document.activeElement === l.querySelector('input.acn-opit-qtd') ? 'qtd' : document.activeElement === l.querySelector('.acn-dmi-busca input') ? 'busca' : '',
})));
const sugestoes = (page, raiz = '.acn-eng-bom') => page.evaluate((r) => [...document.querySelectorAll(`${r} .acn-dmi-sug`)].map((s) => ({ t: s.innerText.replace(/\s+/g, ' ').trim(), marcado: s.classList.contains('marcado') })), raiz);
const buscaDa = (i, raiz = '.acn-eng-bom') => `${raiz} .acn-opit-linha[data-bom-linha="${i}"] .acn-dmi-busca input`;
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH');

(async () => {
  const pasta = process.argv[2] || '';
  const foto = async (page, nome) => { if (pasta) await page.screenshot({ path: path.join(pasta, nome + '.png') }); };
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1400, altura: 900 });
  await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
  confere('abre a janela', await page.evaluate(() => { const b = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr button')].find((x) => x.innerText.trim().toUpperCase().startsWith('CONFIGURAR')); if (!b) return false; b.click(); return true; }));
  await page.waitForSelector('.acn-eng-bom .acn-opit-linha', { timeout: 30000 }); await espera(1500);
  await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(500);

  console.log('\n1) código exato: Enter pega e vai à quantidade');
  await clicarTexto(page, '+1 item', '.acn-eng-bom'); await espera(400);
  await page.click(buscaDa(1)); await page.type(buscaDa(1), '33'); await espera(1200);
  let s = await sugestoes(page);
  confere('o código exato vem primeiro e já marcado', s.length >= 2 && s[0].t.includes('ZZ TERMINAL') && s[0].marcado && s.filter((x) => x.marcado).length === 1, s);
  await foto(page, 'bom_1_sugestao_marcada');
  await page.keyboard.press('Enter'); await espera(600);
  let l = await linhas(page);
  confere('a linha virou o terminal (e não o cabo 1330)', l[1]?.nome === 'ZZ TERMINAL' && l[1]?.cod === '33', l);
  confere('e o cursor foi para a quantidade', l[1]?.foco === 'qtd', l);

  console.log('\n2) Enter na quantidade abre a próxima linha');
  await page.keyboard.type('4'); await espera(200);
  await page.keyboard.press('Enter'); await espera(600);
  l = await linhas(page);
  confere('digitou 4 por cima (a quantidade vem selecionada)', l[1]?.qtd === '4', l);
  confere('abriu a linha 3 com o cursor na busca', l.length === 3 && l[2]?.foco === 'busca' && l[2]?.nome === '', l);

  console.log('\n3) setas, Esc e Enter no nome');
  await page.keyboard.type('zz'); await espera(1200);
  s = await sugestoes(page);
  confere('nome não marca nada sozinho', s.length === 4 && s.every((x) => !x.marcado), s);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await espera(300);
  s = await sugestoes(page);
  confere('as setas andam', s[0].marcado, s);
  await page.keyboard.press('ArrowUp'); await espera(300);
  s = await sugestoes(page);
  confere('e dão a volta', s[3].marcado, s);
  await page.keyboard.press('Escape'); await espera(300);
  confere('Esc fecha só a lista', (await sugestoes(page)).length === 0 && await existe(page, '.acn-eng-bom') && (await dialogo(page)) === null);
  await page.keyboard.press('ArrowDown'); await espera(300);
  confere('seta para baixo reabre', (await sugestoes(page)).length === 4);
  await page.keyboard.press('Enter'); await espera(500);
  l = await linhas(page);
  confere('Enter pega a marcada', l[2]?.nome === 'ZZ SIRENE' && l[2]?.foco === 'qtd', l);

  console.log('\n4) Enter antes de a busca voltar, e Enter em nome sem marca');
  await page.keyboard.press('Enter'); await espera(500);   // abre a 4ª linha
  await page.keyboard.type('305'); await page.keyboard.press('Enter'); await espera(1500);
  l = await linhas(page);
  confere('código digitado depressa + Enter pega o item', l[3]?.nome === 'ZZ PARAFUSO' && l[3]?.foco === 'qtd', l);
  await page.keyboard.type('8'); await page.keyboard.press('Enter'); await espera(500);
  await page.keyboard.type('zz cabo'); await espera(1200);
  await page.keyboard.press('Enter'); await espera(400);
  s = await sugestoes(page); l = await linhas(page);
  confere('primeiro Enter só marca, não troca o que foi escrito', s[0]?.marcado && l[4]?.nome === 'zz cabo', { s, l });
  await page.keyboard.press('Enter'); await espera(500);
  l = await linhas(page);
  confere('o segundo Enter pega', l[4]?.nome === 'ZZ CABO 1330', l);

  console.log('\n5) remover');
  await clicarTexto(page, '+1 item', '.acn-eng-bom'); await espera(400);
  const remover = (i) => page.evaluate((n) => document.querySelector(`.acn-eng-bom .acn-opit-linha[data-bom-linha="${n}"] button[aria-label="Remover linha"]`).click(), i);
  const antes = (await linhas(page)).length;
  await remover(antes - 1); await espera(500);
  confere('linha em branco sai sem perguntar', (await dialogo(page)) === null && (await linhas(page)).length === antes - 1);
  await remover(4); await espera(500);
  confere('linha preenchida pergunta', /Remover esta linha/.test((await dialogo(page)) || ''), await dialogo(page));
  await clicarNoDialogo(page, true); await espera(400);
  confere('e "não" mantém', (await linhas(page)).length === antes - 1);

  console.log('\n6) colar lista');
  await page.click('[data-teste="colar-lista"]'); await espera(400);
  await page.type('[data-teste="colar-quadro"] textarea', '33;2\n305;\n999;1\n305;3'); await espera(200);
  await page.click('[data-teste="colar-conferir"]'); await espera(1200);
  const res = await page.evaluate(() => document.querySelector('[data-teste="colar-resultado"]')?.innerText.replace(/\s+/g, ' ') || '');
  confere('resumo: 2 prontos, 1 problema, 1 sem quantidade', res.includes('2 itens prontos · 1 linha com problema · 1 linha sem quantidade'), res);
  confere('o problema em vermelho diz a linha e o código', /Linha 3 \(código 999\): Código não encontrado/.test(res) && await existe(page, '[data-teste="colar-problemas"].acn-txt-erro'), res);
  confere('avisa o que a BOM já tem', /a BOM já tem 4 deste item/.test(res) && /a BOM já tem 8 deste item/.test(res), res);
  await foto(page, 'bom_2_colar');
  await page.click('[data-teste="colar-somar"]'); await espera(500);
  confere('somar item repetido pergunta', !!(await dialogo(page)), await dialogo(page));
  await clicarNoDialogo(page, true); await espera(400);
  confere('"não" mantém o quadro e a lista', await existe(page, '[data-teste="colar-quadro"]') && (await linhas(page)).find((x) => x.cod === '33')?.qtd === '4');
  await page.click('[data-teste="colar-somar"]'); await espera(500); await clicarNoDialogo(page, false); await espera(600);
  l = await linhas(page);
  confere('somou: terminal 4+2 e parafuso 8+3', l.find((x) => x.cod === '33')?.qtd === '6' && l.find((x) => x.cod === '305')?.qtd === '11', l);
  confere('e o quadro fechou', !(await existe(page, '[data-teste="colar-quadro"]')));

  console.log('\n7) substituir e falha de leitura');
  await page.click('[data-teste="colar-lista"]'); await espera(400);
  await page.type('[data-teste="colar-quadro"] textarea', '900;2');
  catalogoFalha = true;
  await page.click('[data-teste="colar-conferir"]'); await espera(1500);
  confere('leitura recusada: diz e não confere nada', /Não foi possível ler o cadastro/.test(await page.evaluate(() => document.querySelector('[data-teste="colar-erro"]')?.innerText || '')) && !(await existe(page, '[data-teste="colar-resultado"]')));
  catalogoFalha = false;
  await page.click('[data-teste="colar-conferir"]'); await espera(1200);
  await page.click('[data-teste="colar-substituir"]'); await espera(500);
  confere('substituir pergunta', /Substituir a lista/.test((await dialogo(page)) || ''), await dialogo(page));
  await clicarNoDialogo(page, false); await espera(600);
  l = await linhas(page);
  confere('a lista virou a colada', l.length === 1 && l[0].cod === '900' && l[0].qtd === '2', l);

  console.log('\n8) o que se grava');
  confere('clica em salvar', await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-eng-bom button')].find((x) => /^salvar/i.test(x.innerText.trim())); if (!b) return false; b.click(); return true; })); await espera(1500);
  if (await dialogo(page)) { await clicarNoDialogo(page, false); await espera(1500); }
  const p = patches(gravacoes);
  const corpo = p.length ? JSON.parse(p[p.length - 1].corpo || '{}') : {};
  confere('grava a BOM colada', JSON.stringify((corpo.bom_itens || []).map((x) => [x.item_id, x.quantidade, x.nao_cadastrado])) === JSON.stringify([[SIRENE, 2, false]]), corpo.bom_itens);

  console.log('\n9) o outro lugar da busca: Nova demanda (itens)');
  await page.goto(BASE + '#/pcp/demandas', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2000);
  const abriu = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /nova demanda/i.test(x.innerText)); if (!b) return false; b.click(); return true; });
  confere('abre a Nova demanda', abriu); await espera(1500);
  const temItens = await existe(page, '.acn-dmi-linha .acn-dmi-busca input');
  confere('com a lista de itens', temItens);
  if (temItens) {
    await page.click('.acn-dmi-linha .acn-dmi-busca input'); await page.keyboard.type('305'); await espera(1200);
    await page.keyboard.press('Enter'); await espera(800);
    const v = await page.evaluate(() => ({ nome: document.querySelector('.acn-dmi-linha .acn-dmi-busca input')?.value, meta: document.querySelector('.acn-dmi-meta')?.innerText || '', aberta: !!document.querySelector('.acn-dmi-sugestoes'), janela: !!document.querySelector('.acn-dmi-linha') }));
    confere('Enter escolhe o item e a janela continua aberta', v.nome === 'ZZ PARAFUSO' && v.meta.includes('305') && !v.aberta && v.janela, v);
  }

  confere('nenhuma falha de página', !falhasDePagina.length, falhasDePagina);
  await browser.close();

  console.log('\n10) no celular (toque, 390 px)');
  const cel = await abrir({ simular, escritaSimulada, largura: 390, altura: 844, toque: true });
  await cel.page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await cel.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(cel.page);
  await cel.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
  await cel.page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr button')].find((x) => x.innerText.trim().toUpperCase().startsWith('CONFIGURAR'))?.click());
  await cel.page.waitForSelector('[data-teste="colar-lista"]', { timeout: 30000 }); await espera(1500);
  await cel.page.click('[data-teste="colar-lista"]'); await espera(400);
  await cel.page.type('[data-teste="colar-quadro"] textarea', '33;2\n305;\n999;1\n305;3');
  await cel.page.$eval('[data-teste="colar-conferir"]', (e) => e.scrollIntoView({ block: 'center' })); await espera(300);
  await cel.page.click('[data-teste="colar-conferir"]'); await espera(1500);
  const m = await cel.page.evaluate(() => { const q = document.querySelector('[data-teste="colar-quadro"]'), j = document.querySelector('.acn-eng-bom'); return { q: q.scrollWidth - q.clientWidth, j: j.scrollWidth - j.clientWidth, direita: Math.round(q.getBoundingClientRect().right), res: !!q.querySelector('[data-teste="colar-resultado"]') }; });
  confere('o quadro e o resultado cabem na tela', m.res && m.q <= 1 && m.j <= 1 && m.direita <= 390, m);
  await cel.page.evaluate(() => document.querySelector('[data-teste="colar-resultado"]').scrollIntoView()); await foto(cel.page, 'bom_3_colar_celular');
  confere('nenhuma falha de página no celular', !cel.falhasDePagina.length, cel.falhasDePagina);
  console.log(`\n${ok} ok, ${falhas} falha(s)`);
  await cel.browser.close();
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
