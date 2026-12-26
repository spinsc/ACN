// PCP 4.3 (D8, 16/12/2026): devolver ao Comercial com categoria própria, o chip "Aguardando o Comercial" e o aviso ao PCP quando o Comercial reenvia. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_devolve_comercial.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const VENDEDOR = { id: uuid(91), nome: 'ZZ VENDEDOR', email: 'zzv@acn.invalid', ativo: true, perfil: 'Vendedor', abas_permitidas: ['crm'] };
const DO_PCP = { id: uuid(92), nome: 'ZZ DO PCP', email: 'zzp@acn.invalid', ativo: true, perfil: 'PCP', abas_permitidas: ['pcp'] };
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', almox_horas_na_fila: 0,
  status_bom: null, itens_vendidos: [{ item_id: uuid(93), nome: 'ZZ SIRENE', quantidade: 1 }], bom_itens: [], origem_venda: 'Venda direta', responsavel_comercial: 'ZZ VENDEDOR' };
const NA_FILA = { ...base, id: uuid(94), opl: 'ZZ94', opl_norm: 'zz94', cliente_nome: 'ZZ Cliente 94', status_geral: 'Em Espera PCP', veiculo_id: null };
const DEVOLVIDA = { ...base, id: uuid(95), opl: 'ZZ95', opl_norm: 'zz95', cliente_nome: 'ZZ Cliente 95', status_geral: 'Devolvida Comercial', veiculo_id: uuid(96), obs_devolucao: '[Falta o veículo] sem o carro no catálogo' };

const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=eq\.Devolvida Comercial/.test(u)) return { body: [DEVOLVIDA] };
    if (/status_geral=not\.in/.test(u)) return { body: [DEVOLVIDA] };            // "OPs em aberto" do Comercial
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: [NA_FILA] };
    if (u.includes('id=eq.' + DEVOLVIDA.id)) return { body: obj ? DEVOLVIDA : [DEVOLVIDA] };
    if (u.includes('id=in.')) return { body: [NA_FILA, DEVOLVIDA].filter((o) => u.includes(o.id)) };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/logs_movimentacao_opl\?/.test(url) && /status_novo=eq\.Devolvida Comercial/.test(u)) return { body: [{ opl_id: DEVOLVIDA.id, setor: 'PCP', usuario_nome: 'ZZ DO PCP', data_hora: '2026-12-15T12:30:00Z' }] };
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /ativo=eq\.true/.test(u)) return { body: [VENDEDOR, DO_PCP] };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(url)) return { body: [{ perfil: 'PCP', usuario_id: DO_PCP.id }] };
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) return { body: obj ? null : [] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: [{ id }] }; }
  if (/\/rest\/v1\/rpc\//.test(url)) return null;
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const clicar = (page, texto, raiz = 'body') => page.evaluate((t, r) => { const b = [...document.querySelectorAll(`${r} button, ${r} [role="menuitem"]`)].find((x) => x.innerText.trim() === t); if (!b) return false; b.click(); return true; }, texto, raiz);
const corpos = (gravacoes, re) => gravacoes.filter((g) => re.test(g.url) && g.metodo !== 'GET').map((g) => String(g.corpo || ''));

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const dialogos = [];
  page.on('dialog', (d) => { dialogos.push(d.message()); d.accept(); });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(2000);
  };

  console.log('\n1) devolver ao Comercial: categoria própria, registro e menção ao vendedor');
  await abrirPcp();
  await page.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes('ZZ94')); [...tr.querySelectorAll('button')].pop().click(); }); await espera(800);
  confere('o menu tem "Devolver ao Comercial"', await clicar(page, 'Devolver ao Comercial')); await espera(1200);
  const opcoes = await page.evaluate(() => [...document.querySelectorAll('#dvo-categoria option')].map((o) => o.textContent));
  confere('a lista é a do Comercial', JSON.stringify(opcoes) === JSON.stringify(['Escolha…', 'Dado errado na venda', 'Falta o veículo', 'Falta prazo ou previsão do carro', 'Outro']), opcoes);
  await page.type('.acn-dvo-motivo', 'sem o carro no catalogo');
  await clicar(page, 'Confirmar devolução', '.acn-dvo-jan'); await espera(1500);
  confere('sem categoria não grava', corpos(gravacoes, /\/rest\/v1\/(oples|op_devolucoes)/).length === 0 && (dialogos.join(' ') + await page.evaluate(() => document.body.innerText)).includes('categoria'));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'comercial_1_lista.png') });
  await page.select('#dvo-categoria', 'falta_veiculo');
  await clicar(page, 'Confirmar devolução', '.acn-dvo-jan'); await espera(4000);
  const reg = corpos(gravacoes, /\/rest\/v1\/op_devolucoes/)[0] || '';
  confere('registra a devolução com a categoria e o destino Comercial', /"categoria":"falta_veiculo"/.test(reg) && /"destino":"comercial"/.test(reg) && /"origem":"PCP"/.test(reg), reg);
  confere('a OP vai a "Devolvida Comercial" com o motivo e a categoria', /Devolvida Comercial/.test(corpos(gravacoes, /\/rest\/v1\/oples\?/)[0] || '') && /\[Falta o veículo\]/.test(corpos(gravacoes, /\/rest\/v1\/oples\?/)[0] || ''), corpos(gravacoes, /\/rest\/v1\/oples\?/));
  const mencao = corpos(gravacoes, /\/rest\/v1\/mencoes/).join(' ');
  confere('o vendedor é mencionado', mencao.includes(VENDEDOR.id) && /devolvida ao Comercial pelo PCP/.test(mencao), mencao);

  console.log('\n2) o chip "Aguardando o Comercial"');
  await abrirPcp();
  const chip = await page.evaluate(() => [...document.querySelectorAll('[data-filtros-triagem] button')].find((b) => b.innerText.includes('Aguardando o Comercial'))?.innerText || '');
  confere('o chip conta 1', /Aguardando o Comercial\s*1/.test(chip), chip);
  await page.evaluate(() => [...document.querySelectorAll('[data-filtros-triagem] button')].find((b) => b.innerText.includes('Aguardando o Comercial')).click()); await espera(1500);
  const tabela = await page.evaluate(() => document.querySelector('[data-teste="aguardando-comercial"]')?.innerText || '');
  confere('a tabela diz a OP, o motivo, quando e quem', /ZZ95/.test(tabela) && /\[Falta o veículo\] sem o carro no catálogo/.test(tabela) && /15\/12/.test(tabela) && /por ZZ DO PCP/.test(tabela), tabela);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'comercial_2_chip.png') });

  console.log('\n3) o Comercial reenvia: o PCP é avisado');
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /Reenviar ao PCP/.test(b.innerText)), { timeout: 30000 }); await espera(1500);
  const antes = gravacoes.length;
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Reenviar ao PCP/.test(b.innerText)).click()); await espera(1500);
  await page.evaluate(() => [...document.querySelectorAll('.modal-overlay button, [role="dialog"] button, [role="alertdialog"] button')].find((b) => /^(confirmar|sim|ok|reenviar)/i.test(b.innerText.trim()))?.click()); await espera(5000);
  const feitas = gravacoes.slice(antes);
  confere('a OP voltou a "Em Espera PCP"', corpos(feitas, /\/rest\/v1\/oples\?/).some((c) => /Em Espera PCP/.test(c)), feitas.map((g) => g.metodo + ' ' + g.url.split('/rest/v1/')[1]));
  const aviso = corpos(feitas, /\/rest\/v1\/mencoes/).join(' ');
  confere('o PCP é mencionado com o que tinha apontado', aviso.includes(DO_PCP.id) && /reenviada ao PCP pelo Comercial/.test(aviso) && /Falta o veículo/.test(aviso), aviso);

  confere('sem erro de tela', falhasDePagina.length === 0, falhasDePagina);
  await browser.close();
  console.log(`\n${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
