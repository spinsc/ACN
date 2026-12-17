// PCP 2.5 (17/12/2026): o "Recado do PCP" ao Almoxarifado (fila, janelas do kit, de embalar e do lote) e a Configurar OP que abre com o texto gravado. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_recado.cjs [pasta das fotos]    (SO=A,B,C,D roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ITEM = { item_id: uuid(821), nome: 'ZZ CABO 70MM', codigo: 'Z123', unidade: 'UN', quantidade: 2 };
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [], bom_itens: [ITEM], obs_liberacao_bom: null,
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', data_liberacao_bom: '2026-12-02T12:00:00Z',
  saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null, pausa_comercial_em: null, veiculo_id: null, almox_motivo_espera: null, almox_motivo_obs: null, obs_almox: null };
const envio = { fluxo_entrega: 'envio_material', destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' };
const op = (n, opl, extra) => ({ ...base, id: uuid(980 + n), opl, opl_norm: opl.toLowerCase(), ...extra });

const LONGO = 'ZZ trocar o chicote pelo da prateleira 14 e separar o suporte reforçado, o do carro anterior não serve; conferir a cor com o vendedor antes de embalar';
// Almoxarifado
const A1 = op(1, 'A9901.2612', { obs_liberacao_bom: LONGO });
const A2 = op(2, 'A9902.2612', {});
const AG = op(3, 'A9903.2612', { tipo_projeto: 'Garantia', ...envio, obs_liberacao_bom: 'Material da garantia ZZ: lista feita na ficha pelo SAC.' });
const AE = op(4, 'A9904.2612', { ...envio, obs_liberacao_bom: 'ZZ embalar com plástico bolha' });
const L1a = op(5, 'A9905.2612/01', { obs_liberacao_bom: 'ZZ igual nas duas' }), L1b = op(6, 'A9905.2612/02', { obs_liberacao_bom: 'ZZ igual nas duas' });
const L2a = op(7, 'A9906.2612/01', { obs_liberacao_bom: 'ZZ só a primeira' }), L2b = op(8, 'A9906.2612/02', {});
const DO_ALMOX = [A1, A2, AG, AE, L1a, L1b, L2a, L2b];
// PCP (triagem)
const pcpBase = { status_geral: 'Em Espera PCP', status_bom: 'BOM Liberado', almox_horas_na_fila: 0, chassi: 'ZZCHASSI1', modelo: 'ZZ CARRO T' };
const P1 = op(11, 'A9911.2612', { ...pcpBase, obs_liberacao_bom: 'ZZ recado antigo' });
const P2a = op(12, 'A9912.2612/01', { ...pcpBase, obs_liberacao_bom: 'ZZ um só' }), P2b = op(13, 'A9912.2612/02', { ...pcpBase, obs_liberacao_bom: null });
const DO_PCP = [P1, P2a, P2b];
// Engenharia
const E1 = op(21, 'A9921.2612', { status_geral: 'Em Analise Engenharia', status_bom: null, obs_liberacao_bom: 'ZZ recado que a engenharia já tinha' });

const estado = { fila: [], outros: {} };   // outros: o que o "banco de agora" diz sobre o recado (para simular outra pessoa mexendo)
const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };
const simular = (url, r) => {
  const obj = objeto(r.headers()), u = desc(url);
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    const todas = [...DO_ALMOX, ...DO_PCP, E1].map((o) => (o.id in estado.outros ? { ...o, obs_liberacao_bom: estado.outros[o.id] } : o));
    if (ids.length) return { body: todas.filter((o) => ids.includes(o.id)) };
    const um = todas.find((o) => u.includes(`id=eq.${o.id}`));
    if (um) return { body: obj ? um : [um] };
    if (/status_geral=in\./.test(u)) return { body: estado.fila };
    if (/status_geral=eq\./.test(u)) return { body: estado.fila.filter((o) => u.includes(o.status_geral)) };
    return { body: obj ? null : estado.fila };
  }
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos|estoque_movimentos|demandas_setoriais|demandas_avulsas|op_acompanhamentos)\?/.test(u)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: objeto(headers) ? { id } : [{ id }] }; }
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const abrirTela = async (rota, fila, opcoes = {}) => {
  estado.fila = fila; estado.outros = {};
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4000);
  return t;
};
const linhaDa = (page, opl) => page.evaluate((o) => {
  const tr = [...document.querySelectorAll('tbody tr')].find((x) => x.innerText.includes(o));
  if (!tr) return null;
  const r = tr.querySelector('[data-teste="recado-na-fila"]');
  return r ? r.innerText.replace(/\s+/g, ' ').trim() : '';
}, opl);
const recadoDaJanela = (page, janela) => page.evaluate((j) => { const r = document.querySelector(`${j} [data-teste="recado-na-janela"]`); return r ? r.innerText.replace(/\s+/g, ' ').trim() : null; }, janela);
const clicarNaLinha = (page, opl, re) => page.evaluate((o, fonte) => {
  const tr = [...document.querySelectorAll('tbody tr')].find((x) => x.innerText.includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find((x) => new RegExp(fonte, 'i').test(x.innerText.trim()));
  if (!b || b.disabled) return false; b.click(); return true;
}, opl, re);
const fechar = async (page) => { await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-modal-rodape button')].find((x) => /^cancelar|^fechar/i.test(x.innerText.trim())); if (b) b.click(); }); await espera(700); };
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH');
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch { return {}; } };
const recadosGravados = (gravacoes) => Object.fromEntries(patches(gravacoes).map((g) => [(desc(g.url).match(/id=eq\.([0-9a-f-]+)/) || [])[1], corpo(g).obs_liberacao_bom]));
const clicarSalvar = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-eng-bom .acn-modal-rodape button')].find((x) => /^salvar/i.test(x.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; });
const abrirConfigurar = async (page, texto) => {
  const achou = await page.evaluate((t) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes(t)); const b = tr && [...tr.querySelectorAll('button')].find((x) => /^(rever|configurar)/i.test(x.innerText.trim())); if (!b) return false; b.click(); return true; }, texto);
  if (!achou) return false;
  await page.waitForSelector('#pcp-obs-bom', { timeout: 30000 });
  await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(800);
  return true;
};
const semErros = (falhasDePagina) => confere('sem erro de página', !falhasDePagina.length, falhasDePagina);

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) a fila do Almoxarifado');
    const t = await abrirTela('#/almoxarifado', DO_ALMOX);
    const { page } = t;
    await page.waitForFunction(() => document.body.innerText.includes('A9901.2612'), { timeout: 30000 }); await espera(1500);
    let r = await linhaDa(page, A1.opl);
    confere('a OP com recado mostra "Recado do PCP" e o texto inteiro', r && /recado do pcp/i.test(r) && r.includes('suporte reforçado') && r.includes('antes de embalar'), r);
    confere('a OP sem recado não mostra nada', (await linhaDa(page, A2.opl)) === '');
    r = await linhaDa(page, AG.opl);
    confere('na garantia o rótulo é do SAC', r && /recado do sac/i.test(r) && !/recado do pcp/i.test(r), r);
    r = await linhaDa(page, 'A9905.2612');
    confere('lote com o mesmo recado mostra o texto na linha do lote', r && r.includes('ZZ igual nas duas'), r);
    r = await linhaDa(page, 'A9906.2612');
    confere('lote com recado só em parte diz quantas e manda abrir as unidades', r && /em 1 de 2 unidades/.test(r) && !r.includes('ZZ só a primeira'), r);
    await page.screenshot({ path: path.join(FOTOS, 'recado_1_fila.png') });

    console.log('\nB) as janelas');
    confere('abre o KITING 100%', await clicarNaLinha(page, A1.opl, '^kiting 100'));
    await page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(800);
    r = await recadoDaJanela(page, '.acn-alm-kiting');
    confere('a janela do kit leva o recado no alto', r && /recado do pcp:/i.test(r) && r.includes('suporte reforçado'), r);
    await page.screenshot({ path: path.join(FOTOS, 'recado_2_kit.png') });
    await fechar(page);
    confere('abre o EMBALAR', await clicarNaLinha(page, AE.opl, '^embalar'));
    await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
    r = await recadoDaJanela(page, '.acn-alm-emb');
    confere('a janela de embalar também', r && r.includes('plástico bolha'), r);
    await page.screenshot({ path: path.join(FOTOS, 'recado_3_embalar.png') });
    await fechar(page);
    confere('abre o lote de seriais', await clicarNaLinha(page, 'A9906.2612', '^importar seriais em lote'));
    await page.waitForSelector('.acn-alm-lote-jan, .acn-klt-jan', { timeout: 20000 }); await espera(800);
    r = await recadoDaJanela(page, '.acn-alm-lote-jan, .acn-klt-jan');
    confere('a janela do lote diz de qual unidade é o recado', r && r.includes('A9906.2612/01') && r.includes('ZZ só a primeira'), r);
    await fechar(page);
    confere('sem gravação de OP', !patches(t.gravacoes).length, patches(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) Configurar OP: abre com o texto gravado e não apaga');
    let t = await abrirTela('#/pcp', DO_PCP);
    await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
    confere('abre a OP avulsa', await abrirConfigurar(t.page, P1.opl));
    let v = await t.page.$eval('#pcp-obs-bom', (e) => e.value);
    confere('o campo vem com o recado gravado', v === 'ZZ recado antigo', v);
    confere('e diz para onde vai', await t.page.evaluate(() => document.querySelector('.acn-eng-bom').innerText.includes('O Almoxarifado lê este recado na fila e na janela do kit.')));
    await t.page.screenshot({ path: path.join(FOTOS, 'recado_4_configurar.png') });
    confere('salva sem mexer', await clicarSalvar(t.page)); await espera(2500);
    if (await dialogo(t.page)) { await t.page.evaluate(() => document.querySelector('.acn-dialogo-btn:not(.secundario)').click()); await espera(2500); }
    let g = recadosGravados(t.gravacoes);
    confere('o recado continua o mesmo no que seria gravado', g[P1.id] === 'ZZ recado antigo', g);
    await t.browser.close();

    console.log('\nD) lote com recados diferentes');
    t = await abrirTela('#/pcp', DO_PCP);
    await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
    confere('abre o lote', await abrirConfigurar(t.page, 'A9912.2612'));
    v = await t.page.$eval('#pcp-obs-bom', (e) => e.value);
    let aviso = await t.page.evaluate(() => document.querySelector('[data-teste="recados-diferentes"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('o campo abre em branco e lista o recado de cada uma', v === '' && aviso.includes('ZZ um só') && aviso.includes('A9912.2612/01'), { v, aviso });
    confere('salva em branco', await clicarSalvar(t.page)); await espera(3000);
    if (await dialogo(t.page)) { await t.page.evaluate(() => document.querySelector('.acn-dialogo-btn:not(.secundario)').click()); await espera(3000); }
    g = recadosGravados(t.gravacoes);
    confere('cada uma fica com o seu', g[P2a.id] === 'ZZ um só' && g[P2b.id] === '', g);
    await t.browser.close();

    t = await abrirTela('#/pcp', DO_PCP);
    await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
    await abrirConfigurar(t.page, 'A9912.2612');
    await t.page.type('#pcp-obs-bom', 'ZZ novo para as duas');
    await clicarSalvar(t.page); await espera(3000);
    if (await dialogo(t.page)) { await t.page.evaluate(() => document.querySelector('.acn-dialogo-btn:not(.secundario)').click()); await espera(3000); }
    g = recadosGravados(t.gravacoes);
    confere('escrito vai para todas as marcadas', g[P2a.id] === 'ZZ novo para as duas' && g[P2b.id] === 'ZZ novo para as duas', g);
    await t.browser.close();

    console.log('\nE) outra pessoa mudou o recado com a janela aberta');
    t = await abrirTela('#/pcp', DO_PCP);
    await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1000);
    await abrirConfigurar(t.page, P1.opl);
    estado.outros[P1.id] = 'ZZ outra pessoa escreveu';
    await clicarSalvar(t.page); await espera(2500);
    let d = await dialogo(t.page);
    // pode haver antes a pergunta dos avisos da BOM: passa por ela até a do recado
    for (let i = 0; i < 2 && d && !/recado para o Almoxarifado mudou/.test(d); i++) { await t.page.evaluate(() => document.querySelector('.acn-dialogo-btn:not(.secundario)').click()); await espera(2000); d = await dialogo(t.page); }
    confere('pergunta antes de trocar, mostrando o que está lá', d && /recado para o Almoxarifado mudou/.test(d) && d.includes('ZZ outra pessoa escreveu'), d);
    await t.page.evaluate(() => document.querySelector('.acn-dialogo-btn.secundario')?.click()); await espera(1500);
    confere('e, se desistir, nada é gravado', !patches(t.gravacoes).length, patches(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('F')) {
    console.log('\nF) a Engenharia, que escreve o mesmo campo');
    const t = await abrirTela('#/engenharia/analise', [E1]);
    await t.page.waitForFunction(() => document.body.innerText.includes('A9921.2612'), { timeout: 30000 }); await espera(1500);
    confere('abre o LIBERAR BOM', await clicarNaLinha(t.page, E1.opl, '^liberar bom$'));
    await t.page.waitForSelector('#eng-obs-bom', { timeout: 20000 }); await espera(1000);
    const v = await t.page.$eval('#eng-obs-bom', (e) => e.value);
    confere('o campo vem com o que estava gravado', v === 'ZZ recado que a engenharia já tinha', v);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('G')) {
    console.log('\nG) celular');
    const t = await abrirTela('#/almoxarifado', DO_ALMOX, { largura: 390, altura: 780, toque: true });
    await t.page.waitForFunction(() => document.body.innerText.includes('A9901.2612'), { timeout: 30000 }); await espera(1500);
    const medida = await t.page.evaluate(() => [...document.querySelectorAll('[data-teste="recado-na-fila"]')].map((e) => { const r = e.getBoundingClientRect(); const c = e.closest('tr').getBoundingClientRect(); return { fora: Math.round(r.right - c.right), larg: Math.round(r.width) }; }));
    confere('o recado não sai do cartão no celular', medida.length >= 3 && medida.every((m) => m.fora <= 1 && m.larg > 100), medida);
    await t.page.screenshot({ path: path.join(FOTOS, 'recado_5_celular.png') });
    confere('abre o KITING no celular', await clicarNaLinha(t.page, A1.opl, '^kiting 100'));
    await t.page.waitForSelector('.acn-alm-kiting .acn-opit-tabela', { timeout: 20000 }); await espera(800);
    const j = await t.page.evaluate(() => { const e = document.querySelector('.acn-alm-kiting [data-teste="recado-na-janela"]'); const m = document.querySelector('.acn-alm-kiting'); if (!e || !m) return null; const r = e.getBoundingClientRect(), mr = m.getBoundingClientRect(); return { fora: Math.round(r.right - mr.right), larg: Math.round(r.width), janela: Math.round(mr.width) }; });
    confere('a faixa da janela cabe no celular', j && j.fora <= 1 && j.larg > 200, j);
    await t.page.screenshot({ path: path.join(FOTOS, 'recado_6_celular_kit.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
