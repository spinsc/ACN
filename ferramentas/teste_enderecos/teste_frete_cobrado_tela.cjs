// O frete cobrado nas outras telas (09/12/2026): a pergunta na Nova OP, o percentual na Administração e o valor a faturar e o recado na fila do Fiscal.
// OPs INVENTADAS, toda gravação bloqueada; a configuração do percentual é lida do banco (só leitura).
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_frete_cobrado_tela.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const FIS = { id: 'cccccccc-3333-4000-8000-000000000003', opl: 'A9931.2612', status_geral: 'Aguarda Emissao NF', cliente_nome: 'ZZTESTE Cliente Fiscal', faturamento_empresa: 'ACN', quantidade: 1,
  tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', somar_frete: true, obs_fiscal: 'Nota com o pedido 4512 do cliente', data_liberacao_comercial: '2026-12-09T12:00:00Z', itens_vendidos: [] };
const simular = (url) => {
  if (url.includes('/rest/v1/oples_valores')) return { body: url.includes(FIS.id) ? [{ op_id: FIS.id, valor_total: 1260, frete_cotado: 200, frete_markup_pct: 30, frete_cobrado: 260, atualizado_em: 'x', valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null }] : [] };
  if (!url.includes('/rest/v1/oples')) return null;
  if (url.includes('status_geral=in.') && url.includes('Aguarda Emissao NF')) return { body: [FIS] };
  return { body: [] };
};

(async () => {
  const t = await abrir({ largura: 1400, altura: 950, simular });
  const { page, browser, gravacoes } = t;
  try {
    // 1. Administração: o percentual do frete, com o valor guardado
    await page.goto(BASE + '#/admin/markup-cfg', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="cfg-frete-cobrado"] input', { timeout: 60000 }); await espera(1500);
    const pct = await page.evaluate(() => document.querySelector('[data-teste="cfg-frete-cobrado"] input').value);
    confere(pct === '30', 'Administração mostra o percentual guardado (30)', pct);
    await page.screenshot({ path: path.join(FOTOS, 'frete-1-admin.png') });

    // 2. Fiscal: o valor a faturar com o frete e o recado do Comercial
    await page.goto(BASE + '#/fiscal', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9931.2612'), { timeout: 60000 }); await espera(2000);
    const valor = await page.evaluate(() => (document.querySelector('[data-teste="valor-a-faturar"]') || {}).innerText || '');
    confere(valor.replace(/\s/g, ' ').includes('1.260,00') && valor.replace(/\s/g, ' ').includes('frete cobrado R$ 260,00'), 'o Fiscal vê o valor a faturar e a composição', valor);
    const recado = await page.evaluate(() => (document.querySelector('[data-teste="recado-ao-fiscal"]') || {}).innerText || '');
    confere(recado.includes('pedido 4512'), 'o Fiscal vê o recado do Comercial', recado);
    await page.screenshot({ path: path.join(FOTOS, 'frete-2-fiscal.png') });

    // 3. Nova OP: a pergunta aparece com frete (Venda para Envio) e some sem frete
    await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1500);
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(x => /OP \/ OS$/.test(x.innerText.replace(/\s+/g, ' ').trim())), { timeout: 60000 }).catch(() => null);
    const botoes = await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(t => /OP/.test(t)).slice(0, 12));
    const achou = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /OP \/ OS$/.test(x.innerText.replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; });
    confere(achou, 'acha o botão Nova OP / OS', botoes);
    if (!achou) throw new Error('sem o botão da Nova OP');
    await page.waitForFunction(() => [...document.querySelectorAll('select')].some(s => [...s.options].some(o => o.value === 'Venda para Envio')), { timeout: 30000 }); await espera(800);
    const escolherTipo = (tipo) => page.evaluate((v) => {
      const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'Venda para Envio'));
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, v); s.dispatchEvent(new Event('change', { bubbles: true }));
    }, tipo);
    await escolherTipo('Venda para Envio'); await espera(800);
    confere(!!(await page.$('[data-teste="pergunta-somar-frete"]')), 'Venda para Envio pergunta se o frete soma');
    const ajuda0 = await page.evaluate(() => document.querySelector('[data-teste="pergunta-somar-frete"]').innerText);
    confere(ajuda0.includes('Responda Sim ou Não') && ajuda0.includes('30%'), 'sem resposta pede Sim ou Não e mostra o percentual', ajuda0);
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="pergunta-somar-frete"] button')].find(b => b.innerText.startsWith('Sim')).click()); await espera(400);
    const marcado = await page.evaluate(() => [...document.querySelectorAll('[data-teste="pergunta-somar-frete"] button')].map(b => [b.innerText.slice(0, 3), b.getAttribute('aria-pressed')]));
    confere(JSON.stringify(marcado) === JSON.stringify([['Sim', 'true'], ['Não', 'false']]), 'Sim fica marcado', marcado);
    await page.screenshot({ path: path.join(FOTOS, 'frete-3-nova-op.png') });
    const outro = await page.evaluate(() => { const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'Venda para Envio')); return [...s.options].map(o => o.value).find(v => v && v !== 'Venda para Envio'); });
    await escolherTipo(outro); await espera(800);
    // com outro tipo o fluxo fica sem escolha: sem fluxo de envio, sem frete, sem pergunta
    confere(!(await page.$('[data-teste="pergunta-somar-frete"]')), 'sem frete (tipo sem fluxo de envio) a pergunta some', outro);
    confere(!gravacoes.some(g => g.url.includes('/rest/v1/oples')), 'nada foi gravado em OP');
    confere(t.falhasDePagina.length === 0, 'sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
