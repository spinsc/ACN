// Onda 2 do PCP (16/12/2026): "Jogar na BOM" sem dobrar (2.1) e a porteira da BOM (2.2), no navegador. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_porteira.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const CONJ = uuid(61), SIRENE = uuid(62), PARAF = uuid(63), VELHO = uuid(64), VEIC = uuid(65);
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC,
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, data_liberacao_bom: null, itens_vendidos: [] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const linha = (item_id, nome, quantidade) => ({ item_id, nome, codigo: '', unidade: 'UN', quantidade, nao_cadastrado: !item_id });
const OP1 = op(51, { itens_vendidos: [{ item_id: CONJ, nome: 'CONJUNTO ELETRICO', quantidade: 1 }, { item_id: SIRENE, nome: 'ZZ SIRENE', quantidade: 1 }], bom_itens: [linha(SIRENE, 'ZZ SIRENE', 1)] });
const OP2 = op(52, { bom_itens: [linha(VELHO, 'ZZ ITEM VELHO', 1)] });
const OP3 = op(53, { status_bom: 'BOM Liberado', data_liberacao_bom: '2026-12-15T12:00:00Z', bom_itens: [linha(SIRENE, 'ZZ SIRENE', 0)] });
const TODAS = [OP1, OP2, OP3];

const pedidosDeItem = [];
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };   // a busca manda % solto no endereço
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
    if (/eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [{ id: CONJ, codigo: '1687', nome: 'CONJUNTO ELETRICO' }] };
    if (/ativo=eq\.false/.test(u)) return { body: u.includes(VELHO) ? [{ id: VELHO }] : [] };
    if (/select=id,categoria/.test(u)) return { body: [{ id: CONJ, categoria: 'CONJUNTO' }, { id: SIRENE, categoria: 'SIRENE' }] };
    if (/nome_norm|codigo_norm/.test(u) && /select=id,codigo,nome,unidade,setor_separacao/.test(u)) { pedidosDeItem.push(u); return { body: [] }; }
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/veiculos\?/.test(url)) return { body: obj ? { tipo: 'carros' } : [{ id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }] };
  if (/\/rest\/v1\/veiculo_item_materiais\?/.test(url)) return { body: [{ id: uuid(66), veiculo_id: VEIC, item_id: SIRENE, material_item_id: PARAF, quantidade: 4, acao: 'adicionar', opcao_id: null, multiplicar_pergunta_id: null,
    material: { id: PARAF, codigo: 'ZZ1', nome: 'ZZ PARAFUSO', unidade: 'UN', controla_estoque: false } }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: [{ id }] }; }
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const clicarTexto = (page, texto, raiz = 'body') => page.evaluate((t, r) => { const b = [...document.querySelectorAll(`${r} button`)].find((x) => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto, raiz);
const textoDa = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText || '', sel);
const linhaDe = (nome) => `[...document.querySelectorAll('.acn-eng-bom .acn-opit-linha')].find((l) => (l.querySelector('input[aria-label="Nome do item"]')?.value || '') === '${nome}')`;
const porQtd = async (page, nome, v) => {
  const h = await page.evaluateHandle(`${linhaDe(nome)}?.querySelector('input[aria-label="Quantidade na BOM"]')`);
  await h.click({ clickCount: 3 }); await page.keyboard.press('Backspace'); if (v !== '') await h.type(v); await page.keyboard.press('Tab'); await espera(500);
};
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH');
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('[class*="acn-aviso"], [class*="acn-toast"], [role="alert"]')].map((x) => x.innerText).join(' | '));

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1200);
  };
  const acaoDa = (opl, rotulo) => page.evaluate((o, r) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.split('\n')[0].trim() === o);
    const b = [...(tr?.querySelectorAll('button') || [])].find((x) => x.innerText.trim().toUpperCase().startsWith(r)); if (!b) return false; b.click(); return true; }, opl, rotulo);
  const abrirConfig = async (opl) => { await acaoDa(opl, 'CONFIGURAR'); await page.waitForSelector('.acn-eng-bom', { timeout: 20000 }); await espera(3000); };

  console.log('\n1) "Jogar na BOM" sem dobrar');
  await abrirPcp();
  await abrirConfig('ZZ51');
  confere('a lista que veio pronta diz para conferir', /já veio preenchida/.test(await textoDa(page, '.acn-eng-bom')));
  confere('o botão é "Jogar na BOM" (falta todo o material)', (await textoDa(page, '[data-teste="jogar-na-bom"]')).trim() === 'Jogar na BOM', await textoDa(page, '.acn-aep'));
  await page.click('[data-teste="jogar-na-bom"]'); await espera(1500);
  const qtdParaf = () => page.evaluate(`${linhaDe('ZZ PARAFUSO')}?.querySelector('input[aria-label="Quantidade na BOM"]')?.value || ''`);
  confere('o material entrou uma vez', (await qtdParaf()) === '4', await qtdParaf());
  confere('agora diz que a BOM já tem, sem botão', (await textoDa(page, '[data-teste="bom-coberta"]')).includes('já tem') && !(await page.$('[data-teste="jogar-na-bom"]')));
  confere('linha de baixo: tudo certo', /Tudo certo/.test(await textoDa(page, '[data-teste="falta-bom"]')), await textoDa(page, '[data-teste="falta-bom"]'));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'porteira_1_coberta.png') });

  console.log('\n2) a porteira no Salvar');
  await porQtd(page, 'ZZ PARAFUSO', '0');
  confere('a linha de baixo diz o que falta', /Falta: quantidade em branco ou zero: ZZ PARAFUSO/.test(await textoDa(page, '[data-teste="falta-bom"]')), await textoDa(page, '[data-teste="falta-bom"]'));
  const n0 = patches(gravacoes).length;
  await clicarTexto(page, 'Salvar configuração', '.acn-eng-bom'); await espera(2000);
  confere('com quantidade zero não grava nada', patches(gravacoes).length === n0, patches(gravacoes).map((g) => g.url));
  confere('e diz por quê, em vermelho', /Falta acertar/.test(await textoDa(page, 'body')));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'porteira_2_zero.png') });
  await porQtd(page, 'ZZ PARAFUSO', '8');
  confere('mais que a estrutura pede: avisa', /Na BOM há mais do que a estrutura pede: ZZ PARAFUSO \(\+4\)/.test(await textoDa(page, '[data-teste="bom-a-mais"]')), await textoDa(page, '.acn-aep'));
  await clicarTexto(page, 'Salvar configuração', '.acn-eng-bom'); await espera(2500);
  const p = patches(gravacoes).slice(n0);
  confere('com a lista certa, grava', p.length === 1 && JSON.parse(p[0].corpo).status_bom === 'BOM Liberado' && JSON.parse(p[0].corpo).bom_itens.length === 2, p.map((g) => g.corpo?.slice(0, 200)));

  console.log('\n3) item desativado');
  await abrirPcp();
  await abrirConfig('ZZ52');
  confere('a linha acusa o desativado', /item desativado no cadastro: ZZ ITEM VELHO/.test(await textoDa(page, '[data-teste="falta-bom"]')), await textoDa(page, '[data-teste="falta-bom"]'));
  const n1 = patches(gravacoes).length;
  await clicarTexto(page, 'Salvar configuração', '.acn-eng-bom'); await espera(2000);
  confere('e não grava', patches(gravacoes).length === n1);
  await page.click('.acn-eng-bom input[aria-label="Nome do item"]', { clickCount: 3 }); await page.keyboard.type('ZZ CA'); await espera(1500);
  confere('a busca de item não oferece desativado', pedidosDeItem.some((u) => /ativo=neq\.false/.test(u)), pedidosDeItem.slice(-1));

  console.log('\n4) o liberar kiting relê a BOM gravada');
  await abrirPcp();
  const n2 = gravacoes.length;
  confere('a OP com BOM tem o botão de kiting', await acaoDa('ZZ53', 'LIBERAR KITING'));
  await espera(2500);
  confere('não abre a janela do kiting e diz por quê', /Não foi possível liberar o kiting/.test(await textoDa(page, 'body')) && /ZZ53: quantidade em branco ou zero/.test(await textoDa(page, 'body')));
  confere('nada gravado', gravacoes.slice(n2).filter((g) => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.slice(n2).map((g) => g.url));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'porteira_3_kiting.png') });

  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
