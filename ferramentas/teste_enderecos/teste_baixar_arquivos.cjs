// "Baixar" e "Baixar todos" (08/12/2026), com licitação e OP INVENTADAS, arquivos de mentira e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_baixar_arquivos.cjs [pasta das fotos]
const fs = require('fs');
const os = require('os');
const path = require('path');
const { unzipSync } = require('../../node_modules/fflate');
const { abrir, espera, esperarSistema, lerAlertas, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const BAIXADOS = fs.mkdtempSync(path.join(os.tmpdir(), 'acn-baixar-'));
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const LIC = { id: 'aaaaaaaa-2222-4000-8000-000000000001', numero: 'PE 99/2026', nome_projeto: 'ZZTESTE Licitação', status: 'Em andamento', empresa: 'ACN', criado_em: '2026-12-01T12:00:00Z' };
const doc = (n, nome) => ({ id: `bbbbbbbb-2222-4000-8000-00000000000${n}`, licitacao_id: LIC.id, categoria: 'documentos', nome, url: `privado:licitacoes/zz/${1700000000000 + n}_${n}.pdf`, criado_por_nome: 'ZZTESTE', criado_em: '2026-12-02T13:42:00Z' });
let docs = [doc(1, 'ETP.pdf'), doc(2, 'Orçamento estimado 26.pdf'), doc(3, 'TR.pdf')];

const OP = { id: 'cccccccc-2222-4000-8000-000000000003', opl: 'A9931.2612', cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', data_entrada: '2026-12-01T12:00:00Z' };
const anexo = (n, nome) => ({ id: 'dddddddd-2222-4000-8000-00000000000' + n, opl_id: OP.id, nome, tipo: 'documento', url: `privado:opl-anexos/zz/${n}.pdf`, criado_por: 'ZZTESTE', criado_em: '2026-12-02T13:42:00Z' });

const simular = (url) => {
  if (url.includes('/storage/v1/object/sign/acn-privado/')) { const arq = url.split('?')[0].split('/').pop(); return arq === '3.pdf' && url.includes('quebrado') ? { status: 404, body: {} } : { bruto: Buffer.from('conteudo de ' + arq), tipo: 'application/pdf' }; }
  if (url.includes('/rest/v1/licitacao_documentos?')) return { body: docs };
  if (url.includes('/rest/v1/licitacoes?') && url.includes(LIC.id)) return { body: url.includes('id=eq.') && !url.includes('limit=') ? LIC : [LIC] };
  if (url.includes('/rest/v1/opl_anexos?')) return { body: url.includes(OP.id) ? [anexo(1, 'Proposta.pdf'), anexo(2, 'Proposta.pdf')] : [] };
  if (url.includes('/rest/v1/oples?') && (url.includes(OP.opl) || url.includes(OP.opl.toLowerCase()) || url.includes(OP.id))) return { body: url.includes('limit=1') ? OP : [OP] };
  return null;
};
const escritaSimulada = (url) => {
  if (url.includes('/storage/v1/object/sign/acn-privado/')) { const caminho = url.split('/object/sign/')[1].split('?')[0]; return { body: { signedURL: `/object/sign/${caminho}?token=zz` } }; }
  return { status: 201, body: [] };
};

const baixados = () => fs.readdirSync(BAIXADOS).filter(f => !f.endsWith('.crdownload'));
const esperarArquivo = async (nome, ms = 15000) => { for (let t = 0; t < ms; t += 200) { if (baixados().includes(nome)) return true; await espera(200); } return false; };

(async () => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const { page, browser, gravacoes } = t;
  const cdp = await browser.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: BAIXADOS });
  let abas = 0;
  browser.on('targetcreated', () => abas++);
  try {
    // ── 1. documentos da licitação ──
    await page.goto(BASE + `#/licitacoes/licitacao/${LIC.id}`, { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Documentos Enviados ao Órgão'), { timeout: 60000 }); await espera(2000);
    await page.screenshot({ path: path.join(FOTOS, 'baixar-0-quadros.png') });
    await page.evaluate(() => [...document.querySelectorAll('[role="tab"], .acn-aba, button')].find(b => b.innerText.includes('Documentos Enviados ao Órgão')).click());
    await page.waitForSelector('.acn-lic-docs-aba .acn-lic-doc', { timeout: 30000 }); await espera(1500);
    const um = await page.evaluate(() => [...document.querySelectorAll('.acn-lic-doc [data-teste="baixar-arquivo"]')].map(b => b.getAttribute('aria-label')));
    confere(um.length === 3 && um[0] === 'Baixar ETP.pdf', 'cada documento tem o Baixar à direita', um);
    const todos = await page.evaluate(() => (document.querySelector('[data-teste="baixar-todos"]') || {}).innerText || '');
    confere(todos.trim() === 'Baixar todos (3)', 'a lista tem Baixar todos', todos);
    await page.screenshot({ path: path.join(FOTOS, 'baixar-1-licitacao.png') });

    abas = 0;
    await page.evaluate(() => document.querySelector('.acn-lic-doc [data-teste="baixar-arquivo"]').click());
    confere(await esperarArquivo('ETP.pdf'), 'baixa um arquivo com o nome da tela', baixados());
    confere(fs.existsSync(path.join(BAIXADOS, 'ETP.pdf')) && fs.readFileSync(path.join(BAIXADOS, 'ETP.pdf'), 'utf8') === 'conteudo de 1700000000001_1.pdf', 'com o conteúdo do arquivo certo');
    confere(abas === 0, 'sem abrir outra aba', abas);

    await page.evaluate(() => document.querySelector('[data-teste="baixar-todos"]').click());
    const zip = 'PE 99_2026 - Documentos Enviados ao Órgão.zip';
    const veio = await esperarArquivo(zip);
    confere(veio, 'Baixar todos entrega um ZIP com o nome do processo', baixados());
    const dentro = veio ? Object.keys(unzipSync(fs.readFileSync(path.join(BAIXADOS, zip)))) : [];
    confere(JSON.stringify(dentro.sort()) === JSON.stringify(['ETP.pdf', 'Orçamento estimado 26.pdf', 'TR.pdf']), 'com os três arquivos e os acentos certos', dentro);

    // ── 2. anexos na janela da OP, com dois de mesmo nome ──
    await page.goto(BASE + `#/op/${OP.opl}`, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-ats-anx [data-teste="baixar-arquivo"]', { timeout: 60000 }); await espera(1200);
    await page.evaluate(() => document.querySelector('[data-teste="baixar-todos"]').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: path.join(FOTOS, 'baixar-2-op.png') });
    await page.evaluate(() => document.querySelector('[data-teste="baixar-todos"]').click());
    const veio2 = await esperarArquivo('Anexos da OP.zip');
    const dentro2 = veio2 ? Object.keys(unzipSync(fs.readFileSync(path.join(BAIXADOS, 'Anexos da OP.zip')))) : [];
    confere(JSON.stringify(dentro2.sort()) === JSON.stringify(['Proposta (2).pdf', 'Proposta.pdf']), 'nomes repetidos não se atropelam no ZIP', dentro2);

    const escritas = gravacoes.filter(g => !g.url.includes('/object/sign/') && /licitac|opl_anexos|oples/.test(g.url) && !g.url.includes('/rpc/'));
    confere(escritas.length === 0, 'baixar não grava nada nos registros', escritas.map(g => [g.metodo, g.url.slice(0, 90)]));
    confere((await lerAlertas(page)).length === 0, 'sem aviso de erro', await lerAlertas(page));
    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); fs.rmSync(BAIXADOS, { recursive: true, force: true }); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
