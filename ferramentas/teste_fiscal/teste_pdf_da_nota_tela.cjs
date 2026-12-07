// O PDF da nota na tela (07/12/2026), com OPs INVENTADAS e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_fiscal/teste_pdf_da_nota_tela.cjs [pasta das fotos]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const PDF = path.join(os.tmpdir(), 'zzteste-nota.pdf');
fs.writeFileSync(PDF, '%PDF-1.4\n% nota de teste\n%%EOF\n');

let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Sinalização', opl_norm: '', fluxo_entrega: 'adaptacao_matriz', data_liberacao_comercial: '2026-12-01T12:00:00Z' };
const OP_A = { ...base, id: 'aaaaaaaa-0000-4000-8000-000000000001', opl: 'A9901.2612', status_geral: 'Aguarda Emissao NF', numero_nf: null, numero_nf_servico: null, data_emissao_nf: null };
const OP_B = { ...base, id: 'bbbbbbbb-0000-4000-8000-000000000002', opl: 'A9902.2612', status_geral: 'Faturado e Disponivel para Entrega', numero_nf: '11217', numero_nf_servico: '1329', data_emissao_nf: '2026-12-02T15:00:00Z' };
const PDF_B = { id: 'p1', opl_id: OP_B.id, tipo: 'nfe', numero: '11217', arquivo: 'privado:notas-emitidas/ACN/nfe-11217/x.pdf', nome: 'nota-11217.pdf', anexado_em: '2026-12-02T15:00:00Z', anexado_por_nome: 'ZZTESTE' };

const L1 = { ...OP_A, id: 'cccccccc-0000-4000-8000-000000000003', opl: 'A9903.2612/01' };
const L2 = { ...OP_A, id: 'cccccccc-0000-4000-8000-000000000004', opl: 'A9903.2612/02', faturamento_empresa_servico: 'DETECH' };
const ANT = { ...OP_A, id: 'dddddddd-0000-4000-8000-000000000005', opl: 'A9904.2612', status_geral: 'Em Producao', fat_antecipado_em: '2026-12-01T12:00:00Z', fat_antecipado_por: 'ZZTESTE', fat_antecipado_motivo: 'teste' };

const simular = (url) => {
  if (url.includes('/rest/v1/fiscal_nota_pdfs')) return { body: url.includes(OP_B.id) ? [PDF_B] : [] };
  if (url.includes('/rest/v1/sac_ordens_servico')) return { body: [] };
  if (url.includes('/rest/v1/oples')) {
    if (url.includes('fat_antecipado_em')) return { body: [ANT] };
    if (url.includes('status_geral=in.')) return { body: [OP_A, OP_B, L1, L2] };
    if (url.includes('opl=like.')) return { body: [L1, L2] };
    if (url.includes('numero_nf=eq.11217') || url.includes('numero_nf_servico=eq.1329')) return { body: [OP_B] };
    if (url.includes(OP_B.id)) return { body: url.includes('limit=1') ? OP_B : [OP_B] };
    return { body: [] };
  }
  return null;
};

let falharEnvio = false;
const escritaSimulada = (url, metodo, corpo) => {
  if (url.includes('/storage/v1/object/acn-privado/notas-emitidas/')) return falharEnvio ? { status: 400, body: { statusCode: '400', error: 'x', message: 'falha de teste' } } : { body: { Key: 'acn-privado/x', Id: 'x' } };
  if (url.includes('/rest/v1/fiscal_nota_pdfs')) return { status: 201, body: [].concat(JSON.parse(corpo)).map((_, i) => ({ id: 'n' + i })) };   // o banco devolve uma linha por registro
  if (url.includes('/rest/v1/oples') && metodo === 'PATCH') return { body: [OP_A] };
  return { body: [] };
};

const doPdf = (g) => g.filter(x => /notas-emitidas|fiscal_nota_pdfs/.test(x.url) || (x.metodo === 'PATCH' && /\/oples/.test(x.url)));
const clicar = (page, texto, dentro) => page.evaluate((t, d) => {
  const raiz = d ? document.querySelector(d) : document;
  const b = raiz && [...raiz.querySelectorAll('button')].find(x => x.innerText.trim() === t && !x.disabled);
  if (!b) return false; b.click(); return true;
}, texto, dentro || null);
const linhaDe = (page, op) => page.evaluateHandle((n) => [...document.querySelectorAll('tr')].find(tr => tr.innerText.includes(n) && tr.querySelector('input.acn-fis-nf')), op);

(async () => {
  const t = await abrir({ largura: 1500, altura: 1000, simular, escritaSimulada });
  const { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/fiscal', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9901.2612') && document.querySelector('input.acn-fis-nf'), { timeout: 60000 });
    await espera(1500);
    const linha = await linhaDe(page, 'A9901.2612');
    const [numNfe] = await linha.$$('input.acn-fis-nf');
    await numNfe.type('999');
    confere((await linha.$$('[data-teste="campo-pdf-da-nota"]')).length === 2, 'a linha tem os dois campos de PDF');

    // 1. sem PDF não fatura
    await limparAlertas(page);
    await page.evaluate((tr) => [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Faturado').click(), linha); await espera(700);
    let al = await lerAlertas(page);
    confere(al.some(a => a === 'Anexe o PDF da NF-e 999: sem o PDF a OP não é faturada.'), 'sem PDF avisa', al);
    confere(doPdf(gravacoes).length === 0, 'sem PDF nada é gravado', doPdf(gravacoes));
    await page.screenshot({ path: path.join(FOTOS, 'pdf-1-falta.png') });

    // 2. envio que falha: não fatura
    const campo = await linha.$('input[type=file]');
    await campo.uploadFile(PDF); await espera(500);
    falharEnvio = true;
    await limparAlertas(page);
    await page.evaluate((tr) => [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Faturado').click(), linha);
    await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
    await page.click('.acn-dialogo-btn.primario'); await espera(2000);
    al = await lerAlertas(page);
    confere(al.some(a => a.includes('Falha ao enviar o PDF da NF-e 999') && a.includes('não foi faturada')), 'envio que falha avisa', al);
    confere(!gravacoes.some(g => g.metodo === 'PATCH' && /\/oples/.test(g.url)), 'envio que falha não fatura a OP');

    // 3. com PDF: sobe, registra e só depois fatura
    falharEnvio = false; gravacoes.length = 0;
    await page.evaluate((tr) => [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Faturado').click(), linha);
    await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
    await page.click('.acn-dialogo-btn.primario'); await espera(2500);
    const passos = doPdf(gravacoes).map(g => /storage/.test(g.url) ? 'arquivo' : /fiscal_nota_pdfs/.test(g.url) ? 'registro' : 'fatura');
    confere(JSON.stringify(passos) === JSON.stringify(['arquivo', 'registro', 'fatura']), 'ordem: arquivo, registro, faturamento', passos);
    const reg = doPdf(gravacoes).find(g => /fiscal_nota_pdfs/.test(g.url));
    const linhas = reg ? [].concat(JSON.parse(reg.corpo)) : [];
    confere(linhas.length === 1 && linhas[0].opl_id === OP_A.id && linhas[0].numero === '999' && linhas[0].tipo === 'nfe' && linhas[0].empresa === 'ACN' && linhas[0].arquivo.startsWith('privado:notas-emitidas/ACN/'), 'o registro leva OP, número, empresa e arquivo privado', linhas);

    // 4. faturados: link do PDF que há e selo do que falta
    const lista = await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes('A9902.2612') && x.innerText.includes('NF-e #11217')); return tr ? tr.innerText.replace(/\s+/g, ' ') : ''; });
    confere(lista.includes('PDF NF-e 11217') && lista.includes('Sem PDF'), 'faturados mostram o link e o "Sem PDF"', lista);

    // 5. anexar depois
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('tr')].find(x => x.innerText.includes('NF-e #11217')).querySelector('.acn-pdfnf-lista [data-acn-familia], .acn-pdfnf-lista button, .acn-pdfnf-lista span:last-child').click());
    await page.waitForSelector('[data-teste="anexar-pdf-da-nota"] [data-teste="campo-pdf-da-nota"]', { timeout: 30000 }); await espera(800);
    const campos = await page.$$('[data-teste="anexar-pdf-da-nota"] input[type=file]');
    confere(campos.length === 2, 'a janela tem um campo por nota', campos.length);
    await campos[1].uploadFile(PDF); await espera(400);
    await page.screenshot({ path: path.join(FOTOS, 'pdf-2-janela.png') });
    confere(await clicar(page, 'Anexar PDF', '[data-teste="anexar-pdf-da-nota"] .acn-modal-rodape'), 'botão Anexar PDF');
    await espera(2000);
    const dep = doPdf(gravacoes);
    const r2 = dep.find(g => /fiscal_nota_pdfs/.test(g.url));
    const l2 = r2 ? [].concat(JSON.parse(r2.corpo)) : [];
    confere(l2.length === 1 && l2[0].tipo === 'nfse' && l2[0].numero === '1329' && l2[0].opl_id === OP_B.id, 'anexar depois grava a NFS-e 1329', l2);
    confere(!dep.some(g => g.metodo === 'PATCH'), 'anexar depois não mexe na OP');

    // 6. a OP: o número da nota abre o PDF
    await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes('NF-e #11217')); [...tr.cells[0].querySelectorAll('*')].find(x => x.innerText && x.innerText.trim() === 'A9902.2612' && !x.children.length).click(); });
    await page.waitForSelector('#onde-esta-agora [data-teste="abrir-pdf-da-nota"]', { timeout: 30000 });
    const naOp = await page.evaluate(() => [...document.querySelectorAll('#onde-esta-agora .acn-oea-chip')].map(c => c.innerText.replace(/\s+/g, ' ').trim() + (c.querySelector('a') ? ' [link]' : '')));
    confere(naOp.includes('NF 11217 [link]') && naOp.includes('NFS-e 1329'), 'na OP o número com PDF é link', naOp);
    await page.screenshot({ path: path.join(FOTOS, 'pdf-3-op.png') });
    // 7. lote: uma nota, um arquivo, todas as unidades
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9903.2612') && document.querySelector('input.acn-fta-nf'), { timeout: 60000 });
    await espera(1500);
    const lote = await page.evaluateHandle(() => [...document.querySelectorAll('tr')].find(tr => tr.innerText.includes('A9903.2612') && tr.innerText.includes('Faturar') && tr.querySelector('input.acn-fis-nf')));
    const [lNfe, lNfs] = await lote.$$('input.acn-fis-nf');
    await lNfe.type('500'); await lNfs.type('77');
    gravacoes.length = 0; await limparAlertas(page);
    const faturarLote = () => page.evaluate((tr) => [...tr.querySelectorAll('button')].find(b => /^Faturar/.test(b.innerText.trim())).click(), lote);
    await faturarLote(); await espera(700);
    al = await lerAlertas(page);
    confere(al.some(a => a === 'Anexe o PDF da NF-e 500 e da NFS-e 77: sem o PDF a OP não é faturada.'), 'lote sem PDF avisa', al);
    const [fNfe, fNfs] = await lote.$$('input[type=file]');
    await fNfe.uploadFile(PDF); await fNfs.uploadFile(PDF); await espera(500);
    await faturarLote();
    await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
    await page.click('.acn-dialogo-btn.primario'); await espera(3500);
    const gl = doPdf(gravacoes);
    confere(gl.filter(g => /storage/.test(g.url)).length === 2, 'lote: cada PDF sobe uma vez', gl.map(g => g.url.slice(-60)));
    const rl = gl.find(g => /fiscal_nota_pdfs/.test(g.url));
    const ll = rl ? [].concat(JSON.parse(rl.corpo)) : [];
    confere(ll.length === 4 && new Set(ll.map(x => x.arquivo)).size === 2, 'lote: 2 unidades × 2 notas, 2 arquivos', ll.map(x => [x.tipo, x.empresa]));
    confere(ll.filter(x => x.tipo === 'nfse').map(x => x.empresa).sort().join() === 'ACN,DETECH', 'a NFS-e leva a empresa de serviço da OP', ll.map(x => [x.tipo, x.empresa]));
    confere(gl.findIndex(g => g.metodo === 'PATCH') > gl.findIndex(g => /fiscal_nota_pdfs/.test(g.url)), 'lote: fatura depois do registro');

    // 8. antecipado
    gravacoes.length = 0; await limparAlertas(page);
    const ant = await page.$('.acn-fta-barra');
    const [aNfe] = await ant.$$('input.acn-fta-nf');
    await aNfe.type('600');
    await page.click('input[aria-label="Marcar A9904.2612"]');
    const registrar = () => page.evaluate(() => [...document.querySelectorAll('.acn-fta-barra button')].find(b => /^Registrar nota/.test(b.innerText.trim())).click());
    await registrar(); await espera(700);
    al = await lerAlertas(page);
    confere(al.some(a => a === 'Anexe o PDF da NF-e 600: sem o PDF a OP não é faturada.'), 'antecipado sem PDF avisa', al);
    confere(doPdf(gravacoes).length === 0, 'antecipado sem PDF não grava');
    await (await ant.$('input[type=file]')).uploadFile(PDF); await espera(500);
    await page.screenshot({ path: path.join(FOTOS, 'pdf-4-antecipado.png') });
    await registrar();
    await page.waitForSelector('.acn-dialogo', { timeout: 20000 });
    await page.click('.acn-dialogo-btn.primario'); await espera(2500);
    const pa = doPdf(gravacoes).map(g => /storage/.test(g.url) ? 'arquivo' : /fiscal_nota_pdfs/.test(g.url) ? 'registro' : 'fatura');
    confere(JSON.stringify(pa) === JSON.stringify(['arquivo', 'registro', 'fatura']), 'antecipado: arquivo, registro, nota', pa);

    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
