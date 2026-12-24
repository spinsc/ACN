// Teste de NAVEGADOR da janela "Carregar do Focco" (24/12/2026). TODA gravação é abortada ou respondida pelo próprio teste: só se confere o que SERIA gravado.
// Planilhas, nomes e valores são INVENTADOS. Rode com SEM_BANCO=1: servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos.
const fs = require('fs');
const os = require('os');
const path = require('path');
const XLSX = require(path.resolve(__dirname, '../../node_modules/xlsx'));
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const HOJE = '2026-12-24';

// ── As planilhas ──
const PASTA = fs.mkdtempSync(path.join(os.tmpdir(), 'zz-carga-'));
const arq = nome => path.join(PASTA, nome);
const livro = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet([
  ['Relatório de contas a pagar em aberto'],
  ['Fornecedor', 'CNPJ', 'Documento', 'Vencimento', 'Saldo'],
  ['ALUMINIO INVENTADO LTDA', '11.222.333/0001-81', '1234/1', 46376, 900],
  ['ALUMINIO INVENTADO LTDA', '11.222.333/0001-81', '1234/2', '20/01/2027', '900,00'],
  ['PARAFUSOS INVENTADOS', '', '55', '28/12/2026', '1.250,50'],
  ['CONTA VELHA INVENTADA', '', '', '30/11/2026', '10,00'],
  ['SEM DATA INVENTADA', '', '', 'a combinar', '10,00'],
  ['Total', '', '', '', '3.070,50'],
]), 'Plan1');
XLSX.writeFile(livro, arq('pagar.xlsx'));
fs.writeFileSync(arq('pagina.xls'), Buffer.from('<html><head><meta http-equiv=Content-Type content="text/html; charset=windows-1252"></head><body><table><tr><td>Cliente</td><td>Vencimento</td><td>Valor em aberto</td></tr><tr><td>JOÃO INVENTADO</td><td>05/01/2027</td><td>1.234,56</td></tr></table></body></html>', 'latin1'));
fs.writeFileSync(arq('capa.xls'), '<html><head><link rel=File-List href="lista_files/filelist.xml"></head><frameset rows="*,39"><frame src="lista_files/sheet001.htm"></frameset></html>');
fs.writeFileSync(arq('pagar.csv'), Buffer.from('Fornecedor;Vencimento;Valor\r\nAÇO & CIA INVENTADO;05/01/2027;1.000,00\r\n', 'latin1'));

// ── O servidor de mentira ──
const CARGA_ANTIGA = { id: '00000000-0000-4000-8000-00000000c001', numero: 'CG-0001', tipo: 'pagar', empresa: 'ACN', arquivo_nome: 'antigo.xlsx', linhas: 2, criadas: 2, repetidas: 0,
  criado_em: '2026-12-23T15:00:00+00:00', criado_por_nome: 'Pessoa do Financeiro', desfeita_em: null, desfeita_por_nome: null, desfeita_motivo: null, desfeitas: null };
let modo = 'ok';   // 'ok' | 'recusa'
const pedidos = [];
const simular = (url, r) => {
  const certo = body => ({ status: 200, body });
  if (/rpc\/financeiro_titulos_ler/.test(url)) return certo({ titulos: [], hoje: HOJE, inicio: '2026-12-01', eu: null });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] });
  if (/rpc\/financeiro_receber_ler/.test(url)) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: [], prazos: [], medias: [], sem_xml: { total: 0, linhas: [] } });
  if (/\/rest\/v1\/financeiro_cargas(\?|$)/.test(url)) return certo(/tipo=eq\.pagar/.test(url) ? [CARGA_ANTIGA] : []);
  if (/\/rest\/v1\/(financeiro_titulos|compras_pagamentos|contas_bancarias)(\?|$)/.test(url)) return certo([]);
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  const dados = corpo ? JSON.parse(corpo) : {};
  if (/rpc\/financeiro_carga_focco_desfazer/.test(url)) { pedidos.push({ desfazer: dados }); return { status: 200, body: { ok: true, desfeitas: 2, ficaram: 0 } }; }
  if (/rpc\/financeiro_carga_focco(\?|$)/.test(url)) {
    pedidos.push(dados.p);
    if (modo === 'recusa') return { status: 400, body: { code: 'FC001', message: 'Sem permissão: a carga é do Financeiro (com "Ver valores") e do Admin.' } };
    const itens = dados.p.itens;
    if (dados.p.simular) return { status: 200, body: { ok: true, simulado: true, criadas: itens.length - 1, repetidas: 1, linhas: itens.map((i, n) => (n === 0 ? { linha: i.linha, situacao: 'repetida', numero: 'TP-00123' } : { linha: i.linha, situacao: 'entra' })) } };
    return { status: 200, body: { ok: true, id: '00000000-0000-4000-8000-00000000c002', numero: 'CG-0002', criadas: itens.length - 1, repetidas: 1 } };
  }
  return null;
};

const janela = page => page.evaluate(() => (document.querySelector('.acn-cfoc-jan')?.innerText || '').replace(/\s+/g, ' '));
const botao = (page, rotulo) => page.evaluate(r => { const onde = document.querySelector('.acn-cfoc-jan') ? '.acn-cfoc-jan button' : '.acn-main button'; const b = [...document.querySelectorAll(onde)].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const responder = async (page, rotulo, texto) => {
  await page.waitForSelector('.acn-dialogo', { timeout: 10000 });
  if (texto) { await espera(300); await page.type('.acn-dialogo-campo', texto); }
  const t = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText.replace(/\s+/g, ' '));
  await page.evaluate(r => { const bs = [...document.querySelectorAll('.acn-dialogo .acn-dialogo-rodape button')]; (bs.find(b => b.innerText.trim() === r) || bs[bs.length - 1]).click(); }, rotulo);
  await espera(900);
  return t;
};
const enviar = async (page, nome) => { const campo = await page.$('#cfoc-arquivo'); await campo.uploadFile(arq(nome)); await espera(1500); };
const colunas = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-cfoc-jan select[data-campo]')].map(s => [s.dataset.campo, Number(s.value)])));
const situacoes = page => page.evaluate(() => [...document.querySelectorAll('.acn-cfoc-jan tr[data-linha]')].map(t => [Number(t.dataset.linha), t.dataset.situacao]));
const foto = async (page, nome) => { if (!FOTOS) return; const j = await page.$('.acn-cfoc-jan'); if (j) await j.screenshot({ path: path.join(FOTOS, nome + (process.env.FOTOS_JPG ? '.jpg' : '.png')), ...(process.env.FOTOS_JPG ? { type: 'jpeg', quality: 82 } : {}) }); };
const semRolagemLateral = page => page.evaluate(() => { const c = document.querySelector('.acn-cfoc-jan .acn-modal-corpo'); return document.documentElement.scrollWidth <= window.innerWidth + 1 && (!c || c.scrollWidth <= c.clientWidth + 2); });
const abrirAba = async (page, aba) => {
  await page.goto(BASE + '#/financeiro/' + aba, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.acn-main button')].some(b => b.innerText.includes('Carregar do Focco') && !b.disabled), { timeout: 30000 });
  await botao(page, 'Carregar do Focco');
  await page.waitForSelector('.acn-cfoc-jan', { timeout: 10000 });
  await espera(800);
};

(async () => {
  const ctx = await abrir({ altura: 1100, simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, consoleErros, falhasDePagina } = ctx;
  try {
    // S1: a janela e as cargas anteriores
    await abrirAba(page, 'contas-a-pagar');
    let t = await janela(page);
    confere('S1: abre a janela das contas a pagar', /Carregar do Focco — contas a pagar/i.test(t), t.slice(0, 200));
    confere('S1: mostra a carga anterior com Desfazer', /CG-0001 · 23\/12\/2026 · ACN · 2 conta/.test(t) && /Desfazer/.test(t), t.slice(-300));

    // S2: ler a planilha e sugerir as colunas
    await enviar(page, 'pagar.xlsx');
    t = await janela(page);
    let c = await colunas(page);
    confere('S2: sugere as colunas pelos títulos', c.nome === 0 && c.doc === 1 && c.numero === 2 && c.vencimento === 3 && c.valor === 4 && c.parcela === -1, JSON.stringify(c));
    confere('S2: 3 a conferir (3.050,50), 1 antes de 01/12, 1 com problema, o total ignorado', /3 a conferir \(R\$ 3\.050,50\)/.test(t) && /1 vencem antes de 01\/12/.test(t) && /1 com problema/.test(t) && /1 linha\(s\) de título ou total/.test(t), t.slice(0, 900));
    confere('S2: a linha com problema vem primeiro, em vermelho, com o motivo', (await situacoes(page))[0][1] === 'problema' && /Não entendi o vencimento "a combinar"/.test(t));

    // S3: sem empresa não confere
    await botao(page, 'Conferir'); await espera(600);
    confere('S3: sem escolher a empresa, avisa e não chama o banco', /Escolha a empresa/.test(await janela(page)) && !pedidos.length);

    // S4: conferir
    await botao(page, 'ACN'); await espera(300); await botao(page, 'Conferir'); await espera(1200);
    t = await janela(page);
    const p = pedidos[0] || {};
    confere('S4: a conferência vai ao banco com simular, empresa e tipo', p.simular === true && p.empresa === 'ACN' && p.tipo === 'pagar' && p.arquivo === 'pagar.xlsx', JSON.stringify(p).slice(0, 200));
    confere('S4: só as 3 boas vão, com a data certa do número do Excel, a parcela separada e o milhar lido', p.itens?.length === 3 && p.itens[0].vencimento === '2026-12-20' && p.itens[0].numero === '1234' && p.itens[0].parcela === 1 && p.itens[2].valor === 1250.5 && p.itens[0].doc === '11222333000181', JSON.stringify(p.itens));
    confere('S4: mostra a que já está no sistema, com o número dela', /Já está no sistema TP-00123/.test(t), t.slice(0, 1200));
    confere('S4: oferece carregar 2', /Carregar 2 conta\(s\)/.test(t));
    await foto(page, 'carga-conferida');

    // S5: trocar uma coluna desfaz a conferência
    await page.select('.acn-cfoc-jan select[data-campo="doc"]', '-1'); await espera(400);
    confere('S5: mudou coluna, volta a pedir Conferir', /a conferir/.test(await janela(page)) && !/Carregar 2 conta/.test(await janela(page)));
    await page.select('.acn-cfoc-jan select[data-campo="doc"]', '1'); await espera(300);
    await botao(page, 'Conferir'); await espera(1200);

    // S6: carregar, com a pergunta antes
    const antes = pedidos.length;
    await botao(page, 'Carregar 2');
    const pergunta = await responder(page, 'Confirmar');
    confere('S6: pergunta antes, com a empresa e a soma do que entra', /Carregar 2 conta\(s\) como contas a pagar da ACN, somando R\$ 2\.150,50/.test(pergunta), pergunta);
    confere('S6: grava uma vez, sem simular', pedidos.length === antes + 1 && pedidos[antes].simular === false);
    t = await janela(page);
    confere('S6: diz o número da carga e quantas entraram', /Carga CG-0002: 2 conta\(s\) entraram e 1 já estavam no sistema/.test(t), t.slice(0, 600));
    confere('S6: depois de carregar não sobra botão para carregar de novo', !/Carregar 2 conta/.test(t));

    // S7: desfazer a carga anterior, com o motivo
    await botao(page, 'Desfazer');
    await responder(page, 'Confirmar', 'planilha errada');
    const d = pedidos.find(x => x.desfazer)?.desfazer;
    confere('S7: desfaz pelo número da carga, com o motivo', d?.p_id === CARGA_ANTIGA.id && d?.p_motivo === 'planilha errada', JSON.stringify(d));
    confere('S7: diz quantas foram canceladas', /Carga CG-0001: 2 conta\(s\) canceladas/.test(await janela(page)));

    // S8: CSV do Windows e a recusa do banco
    await enviar(page, 'pagar.csv');
    t = await janela(page);
    confere('S8: CSV com ponto e vírgula e acentos do Windows', /AÇO & CIA INVENTADO/.test(t) && /1 a conferir \(R\$ 1\.000,00\)/.test(t), t.slice(0, 900));
    modo = 'recusa'; await botao(page, 'Conferir'); await espera(1200);
    confere('S8: a recusa do banco aparece inteira, em vermelho', await page.evaluate(() => [...document.querySelectorAll('.acn-cfoc-jan .acn-faixa.tom-erro')].some(x => /Não foi possível conferir: Sem permissão/.test(x.innerText))));
    modo = 'ok';

    // S9: a capa do Excel
    await enviar(page, 'capa.xls');
    confere('S9: a capa sem dados diz o que fazer', /só a capa/.test(await janela(page)));

    // S10: a receber, com a página .xls
    await abrirAba(page, 'contas-a-receber');
    await enviar(page, 'pagina.xls');
    t = await janela(page);
    c = await colunas(page);
    confere('S10: nas contas a receber o nome é o cliente', /Carregar do Focco — contas a receber/i.test(t) && c.nome === 0 && c.vencimento === 1 && c.valor === 2 && /Cliente \*/i.test(t), JSON.stringify(c));
    confere('S10: a página do Excel lê dia e mês no lugar certo, com acento', /JOÃO INVENTADO/.test(t) && /05\/01\/2027/.test(t) && /R\$ 1\.234,56/.test(t), t.slice(0, 900));
    await foto(page, 'carga-receber');

    // S11: celular e tablet
    for (const [w, h, nome] of [[390, 844, 'celular'], [820, 1180, 'tablet']]) {
      await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 640 });
      await abrirAba(page, 'contas-a-pagar');
      await enviar(page, 'pagar.xlsx');
      confere(`S11: sem rolagem lateral no ${nome}`, await semRolagemLateral(page));
      await foto(page, 'carga-' + nome);
    }
    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
    const erros = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 400/.test(e));
    confere('sem erro no console', !erros.length, erros.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('FALHOU o teste parou: ' + (e && e.stack || e));
  } finally {
    await ctx.browser.close();
    fs.rmSync(PASTA, { recursive: true, force: true });
    console.log(`\n${ok} certas, ${falhas} falhas.`);
    process.exit(falhas ? 1 : 0);
  }
})();
