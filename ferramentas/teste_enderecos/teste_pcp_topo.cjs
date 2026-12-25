// PCP 2.3 (17/12/2026): o topo fixo da janela Configurar OP, o material calculado recolhido, o aviso ao salvar com material fora da BOM e o "montando a lista".
// Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_topo.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const CONJ = uuid(61), SIRENE = uuid(62), PARAF = uuid(63), VEIC = uuid(65);
const LONGA = 'ZZ Cliente quer a sirene no para-choque dianteiro, com o fio passando pela lateral do motor e sem furar o painel. Conferir com o motorista antes de fechar.';
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC, modelo: 'ZZ CARRO T', chassi: 'ZZCHASSI1',
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, data_liberacao_bom: null, itens_vendidos: [], bom_itens: [] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const linha = (item_id, nome, quantidade) => ({ item_id, nome, codigo: '', unidade: 'UN', quantidade, nao_cadastrado: !item_id });
const VENDIDOS = [{ item_id: CONJ, nome: 'CONJUNTO ELETRICO', quantidade: 1 }, { item_id: SIRENE, nome: 'ZZ SIRENE', quantidade: 1 }];
const OPA = op(71, { itens_vendidos: VENDIDOS, data_prevista_entrega: '2026-12-01', observacoes_atencao: 'ZZ CUIDADO COM O PAINEL', observacoes_comercial: LONGA });
const OPB = op(72, { itens_vendidos: VENDIDOS, bom_itens: [linha(SIRENE, 'ZZ SIRENE', 1)] });
const L1 = op(73, { opl: 'ZZ73/01', opl_norm: 'zz73/01', observacoes_comercial: 'ZZ unidade um', bom_itens: [linha(SIRENE, 'ZZ SIRENE', 1)] });
const L2 = op(74, { opl: 'ZZ73/02', opl_norm: 'zz73/02', observacoes_comercial: 'ZZ unidade dois', bom_itens: [linha(SIRENE, 'ZZ SIRENE', 1)] });
const TODAS = [OPA, OPB, L1, L2];
const CADASTRO = { [CONJ]: { id: CONJ, codigo: '1687', nome: 'CONJUNTO ELETRICO', unidade: 'UN' }, [SIRENE]: { id: SIRENE, codigo: '900', nome: 'ZZ SIRENE', unidade: 'UN' } };
const ANEXOS = [{ id: uuid(80), opl_id: OPA.id, nome: 'ZZ proposta.pdf', tipo: 'documento', setor: 'Comercial', url: 'privado:opl-anexos/zz.pdf', criado_por: 'ZZ' },
  { id: uuid(81), opl_id: OPA.id, nome: 'ZZ desenho.pdf', tipo: 'documento', setor: 'Comercial', url: 'privado:opl-anexos/zz2.pdf', criado_por: 'ZZ' }];

let atrasarCadastro = 0;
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
  if (/\/rest\/v1\/opl_anexos\?/.test(url)) {
    const ids = ((u.match(/opl_id=(?:in\.\(|eq\.)([^)&]*)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, ''));
    return { body: ANEXOS.filter((a) => ids.includes(a.opl_id)) };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [CADASTRO[CONJ]] };
    if (/ativo=eq\.false/.test(u)) return { body: [] };
    if (/select=id,categoria/.test(u)) return { body: [{ id: CONJ, categoria: 'CONJUNTO' }, { id: SIRENE, categoria: 'SIRENE' }] };
    const um = (u.match(/select=id,codigo,nome,unidade&id=eq\.([0-9a-f-]+)/) || [])[1];
    if (um) { const corpo = { body: CADASTRO[um] || null }; return atrasarCadastro ? new Promise((ok_) => setTimeout(() => ok_(corpo), atrasarCadastro)) : corpo; }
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

const textoDa = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText || '', sel);
const existe = async (page, sel) => !!(await page.$(sel));
const clicarTexto = (page, texto, raiz = 'body') => page.evaluate((t, r) => { const b = [...document.querySelectorAll(`${r} button`)].find((x) => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto, raiz);
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const clicarNoDialogo = (page, secundario) => page.evaluate((sec) => { const b = document.querySelector('.acn-dialogo-btn' + (sec ? '.secundario' : ':not(.secundario)')); if (!b) return false; b.click(); return true; }, secundario);
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH');

(async () => {
  const pasta = process.argv[2] || '';
  const foto = async (page, nome) => { if (pasta) await page.screenshot({ path: path.join(pasta, nome + '.png') }); };
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1400, altura: 700 });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1200);
  };
  const acaoDa = (opl, rotulo) => page.evaluate((o, r) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.includes(o));
    const b = [...(tr?.querySelectorAll('button') || [])].find((x) => x.innerText.trim().toUpperCase().startsWith(r)); if (!b) return false; b.click(); return true; }, opl, rotulo);
  const fechar = async () => { await clicarTexto(page, 'Cancelar', '.acn-eng-bom'); await espera(600); if (await dialogo(page)) { await clicarNoDialogo(page, false); await espera(600); } };

  console.log('\n1) "Montando a lista…" enquanto o que foi vendido é lido');
  await abrirPcp();
  atrasarCadastro = 2500;
  confere('abre a janela', await acaoDa('ZZ71', 'CONFIGURAR'));
  await page.waitForSelector('.acn-eng-bom', { timeout: 20000 }); await espera(900);
  confere('diz que está montando a lista', await existe(page, '[data-teste="montando-bom"]'));
  const salvando = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-eng-bom button')].find((x) => /Montando a lista/.test(x.innerText)); return b ? b.disabled : null; });
  confere('e o botão de salvar espera', salvando === true, salvando);
  await foto(page, 'topo_1_montando');
  await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(2500);
  atrasarCadastro = 0;

  console.log('\n2) o topo');
  confere('cliente', (await textoDa(page, '[data-teste="topo-cliente"]')) === 'ZZ Cliente 71');
  confere('modelo', (await textoDa(page, '[data-teste="topo-modelo"]')) === 'ZZ CARRO T');
  confere('quantidade', (await textoDa(page, '[data-teste="topo-quantidade"]')) === '1 veíc.');
  confere('prazo vencido em vermelho', (await textoDa(page, '[data-teste="topo-prazo"]')) === 'entrega 01/12/2026 (atrasada)' && await existe(page, '[data-teste="topo-prazo"].acn-txt-erro'), await textoDa(page, '[data-teste="topo-prazo"]'));
  const topo = await textoDa(page, '.acn-cfg-topo');
  confere('chassi e tipo', topo.includes('Tipo: Adaptação · Chassi: ZZCHASSI1'), topo);
  confere('atenção e observação comercial, com a atenção em vermelho', /⚠ Atenção: ZZ CUIDADO COM O PAINEL/.test(topo) && /Observações comerciais: ZZ Cliente quer a sirene/.test(topo) && await existe(page, '.acn-cfg-texto.acn-txt-erro'), topo);
  confere('a contagem de anexos', /Anexos \(2\)/.test(topo), topo);
  confere('não repete o "Tipo | Chassi" no corpo', !(await textoDa(page, '.acn-eng-bom .acn-vn-janela-meio')).includes('Tipo:'));
  await foto(page, 'topo_2_topo');

  console.log('\n3) anexos e textos inteiros');
  await page.click('[data-teste="topo-anexos"]'); await espera(1500);
  const corpoDoc = await textoDa(page, 'body');
  confere('abre os anexos da OP', corpoDoc.includes('ZZ proposta.pdf') && corpoDoc.includes('ZZ desenho.pdf'));
  await page.keyboard.press('Escape'); await espera(600);
  if (await existe(page, '.acn-anx-ov')) { await page.evaluate(() => document.querySelector('.acn-anx-ov button[aria-label="Fechar"], .acn-anx-ov .acn-modal-cab button')?.click()); await espera(600); }
  confere('fecha só os anexos, a janela continua', !(await existe(page, '.acn-anx-ov')) && await existe(page, '.acn-eng-bom'));
  confere('oferece ver os textos inteiros', (await textoDa(page, '[data-teste="topo-ver-tudo"]')) === 'Ver os textos inteiros');
  await page.click('[data-teste="topo-ver-tudo"]'); await espera(400);
  confere('abre', await existe(page, '.acn-cfg-textos.aberto') && (await textoDa(page, '[data-teste="topo-ver-tudo"]')) === 'Recolher os textos');
  await page.click('[data-teste="topo-ver-tudo"]'); await espera(400);
  confere('e recolhe', !(await existe(page, '.acn-cfg-textos.aberto')));

  console.log('\n4) o material calculado em uma linha');
  confere('o título diz quantas linhas e não as mostra', /Material de instalação calculado \(1\)/.test(await textoDa(page, '.acn-aep')) && !(await existe(page, '[data-teste="linhas-calculadas"]')), await textoDa(page, '.acn-aep'));
  await page.click('[data-teste="ver-linhas"]'); await espera(400);
  confere('"ver as linhas" mostra', (await textoDa(page, '[data-teste="linhas-calculadas"]')).includes('ZZ PARAFUSO'), await textoDa(page, '.acn-aep'));
  await page.click('[data-teste="ver-linhas"]'); await espera(400);
  confere('e esconde', !(await existe(page, '[data-teste="linhas-calculadas"]')));

  console.log('\n5) o topo fica à vista quando a BOM rola');
  const antes = await page.$eval('.acn-cfg-topo', (e) => Math.round(e.getBoundingClientRect().top));
  const rolou = await page.evaluate(() => { const c = document.querySelector('.acn-eng-bom .acn-modal-corpo'); c.scrollTop = c.scrollHeight; return c.scrollTop; });
  await espera(400);
  const depois = await page.$eval('.acn-cfg-topo', (e) => Math.round(e.getBoundingClientRect().top));
  confere('o corpo rolou e o topo não saiu do lugar', rolou > 0 && antes === depois, { antes, depois, rolou });
  await foto(page, 'topo_3_rolado');
  await fechar();

  console.log('\n6) material calculado fora da BOM: avisa ao salvar, deixa salvar');
  await abrirPcp();
  await acaoDa('ZZ72', 'CONFIGURAR'); await page.waitForSelector('.acn-eng-bom', { timeout: 20000 }); await espera(3000);
  const linhaFalta = await textoDa(page, '[data-teste="falta-bom"]');
  confere('a linha de baixo diz o que ficou fora', /material calculado fora da BOM \(1\): ZZ PARAFUSO/.test(linhaFalta), linhaFalta);
  const n0 = patches(gravacoes).length;
  await clicarTexto(page, 'Salvar configuração', '.acn-eng-bom'); await espera(2000);
  const d = await dialogo(page);
  confere('pergunta antes', !!d && /material calculado fora da BOM/.test(d) && /Salvar mesmo assim\?/.test(d), d);
  await foto(page, 'topo_4_pergunta');
  await clicarNoDialogo(page, true); await espera(800);
  confere('"Cancelar" não grava', patches(gravacoes).length === n0);
  await clicarTexto(page, 'Salvar configuração', '.acn-eng-bom'); await espera(1500);
  await clicarNoDialogo(page, false); await espera(3000);
  confere('confirmando, grava', patches(gravacoes).length === n0 + 1, patches(gravacoes).map((g) => g.url));

  console.log('\n7) lote');
  await abrirPcp();
  confere('abre o lote', await acaoDa('ZZ73', 'CONFIGURAR (2)'));
  await page.waitForSelector('.acn-eng-bom', { timeout: 20000 }); await espera(2500);
  const lote = await textoDa(page, '.acn-cfg-topo');
  confere('quantidade das unidades', (await textoDa(page, '[data-teste="topo-quantidade"]')) === '2 OPs · 2 veíc.', lote);
  confere('clientes diferentes', (await textoDa(page, '[data-teste="topo-cliente"]')) === 'ZZ Cliente 73 e mais 1', lote);
  confere('textos diferentes vêm com a unidade', /Observações comerciais \(\/01\): ZZ unidade um/.test(lote) && /Observações comerciais \(\/02\): ZZ unidade dois/.test(lote), lote);
  confere('os anexos são os da primeira marcada', /Anexos da ZZ73\/01 \(0\)/.test(lote), lote);
  await fechar();

  console.log('\n8) celular');
  await page.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await abrirPcp();
  await acaoDa('ZZ71', 'CONFIGURAR'); await page.waitForSelector('.acn-eng-bom', { timeout: 20000 }); await espera(3500);
  const med = await page.evaluate(() => { const t = document.querySelector('.acn-cfg-topo'), j = document.querySelector('.acn-eng-bom');
    return { topo: Math.round(t.getBoundingClientRect().height), tela: innerHeight, sobra: t.scrollWidth - t.clientWidth, janela: j.scrollWidth - j.clientWidth, pagina: document.documentElement.scrollWidth - innerWidth }; });
  confere('o topo não passa de 40% da tela e nada vaza para o lado', med.topo <= med.tela * 0.4 && med.sobra <= 0 && med.janela <= 0 && med.pagina <= 0, med);
  await foto(page, 'topo_5_celular');

  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
