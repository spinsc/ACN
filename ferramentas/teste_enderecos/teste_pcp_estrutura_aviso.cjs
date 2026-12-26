// PCP D12 (16/12/2026): "quando o PCP mudar a estrutura, a Engenharia é avisada". Tudo inventado (SEM_BANCO=1) e gravações barradas (o que SERIA gravado é lido do corpo do pedido).
//   A. o PCP muda a estrutura duas vezes (uma repetida) e fica na tela: nada sai na hora; 45 s depois sai UM aviso, para a Engenharia, sem o autor, com as mudanças juntas
//   B. quem NÃO é do PCP (Engenharia) muda a estrutura: nenhum aviso
//   C. o PCP muda e SAI da tela: o aviso que esperava sai na hora
//   D. o aviso falha: aviso vermelho dizendo que a mudança está gravada e o aviso não saiu; as mudanças voltam à fila e saem na próxima saída da tela
//   E. a Menção de estrutura abre Engenharia › Estruturas já no veículo
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_estrutura_aviso.cjs [pasta das fotos]    (SO=A,B,C,D,E)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ID_ZZTESTE = '00000000-0000-0000-0000-000000000000';
const VEIC = uuid(66);
const BIA = { id: uuid(101), nome: 'ZZ Bia Engenharia', ativo: true, perfil: 'Engenharia', abas_permitidas: ['engenharia'] };
const CAIO = { id: uuid(103), nome: 'ZZ Caio Engenharia', ativo: true, perfil: 'Engenharia', abas_permitidas: ['engenharia'] };
const DO_PCP = { id: ID_ZZTESTE, nome: 'ZZ Ana do PCP', email: 'zzteste@teste.local', ativo: true, perfil: 'PCP', abas_permitidas: ['pcp', 'engenharia'] };
const DA_ENG = { id: ID_ZZTESTE, nome: 'ZZ Eva da Engenharia', email: 'zzteste@teste.local', ativo: true, perfil: 'Engenharia', abas_permitidas: ['engenharia'] };

const estado = { falhaDoAviso: false, semPerfilEngenharia: false };
const GIL = { id: uuid(104), nome: 'ZZ Gil com a aba', ativo: true, perfil: 'Outro', abas_permitidas: ['engenharia'] };
const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /ativo=eq\.true/.test(u)) return { body: estado.semPerfilEngenharia ? [DO_PCP, GIL] : [BIA, CAIO, DO_PCP] };
  if (/\/rest\/v1\/veiculos\?/.test(u)) { const v = { id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }; return { body: obj ? v : [v] }; }
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(u)) return null;
  if (/\/rest\/v1\//.test(u)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/mencoes/.test(url) && metodo === 'POST') return estado.falhaDoAviso ? { status: 500, body: { message: 'falha simulada' } } : { status: 201, body: [] };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};
const avisosPostados = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/mencoes/.test(g.url) && g.metodo === 'POST').map((g) => JSON.parse(g.corpo || '[]'));

const abrirTela = async (usuario, rota = '#/engenharia/estruturas', opcoes = {}) => {
  const t = await abrir({ largura: 1400, altura: 900, usuario, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
  if (rota === '#/engenharia/estruturas') await t.page.waitForFunction(() => document.body.innerText.includes('Estrutura de instalação'), { timeout: 30000 });
  await espera(1500);
  return t;
};
// a mesma chamada que a tela faz a cada mudança (`registrarNaEstrutura`): dispara o evento e anota a mudança na fila de quem é do PCP
const mudar = (page, usuario, descricao) => page.evaluate(async (u, d) => {
  const m = await import('/ACN/src/ConfigEstrutura.ts');
  await m.registrarNaEstrutura(u, { entidade: 'material', id: 'zz-material', acao: 'CREATE', descricao: d });
}, usuario, descricao);
const sairDaTela = (page) => page.evaluate(() => { location.hash = '#/engenharia/desenvolvimento'; });
const voltarParaATela = async (page) => { await page.evaluate(() => { location.hash = '#/engenharia/estruturas'; }); await page.waitForFunction(() => document.body.innerText.includes('Estrutura de instalação'), { timeout: 30000 }); await espera(800); };
const avisosNaTela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')));
const semErros = (f) => confere('sem erro de página', !f.length, f);

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) o PCP muda e fica na tela: um aviso, 45 s depois da última mudança');
    const t = await abrirTela(DO_PCP); const { page } = t;
    await mudar(page, DO_PCP, 'Incluiu o material 123 no veículo ZZ');
    await espera(3000);
    confere('nada sai na hora (o PCP ainda pode estar mexendo)', avisosPostados(t.gravacoes).length === 0, avisosPostados(t.gravacoes));
    await espera(30000);
    // uma nova mudança 33 s depois da primeira recomeça a espera: o aviso espera 45 s depois da ÚLTIMA, não da primeira
    await mudar(page, DO_PCP, 'Incluiu o material 123 no veículo ZZ');
    await mudar(page, DO_PCP, 'Tirou a regra do chicote 64');
    await espera(14000);
    confere('45 s depois da primeira mudança ainda não saiu (a espera recomeçou com a última)', avisosPostados(t.gravacoes).length === 0, avisosPostados(t.gravacoes).length);
    await espera(34000);
    const avisos = avisosPostados(t.gravacoes);
    confere('sai UM envio de avisos', avisos.length === 1, avisos.length);
    const linhas = avisos[0] || [];
    confere('para as duas pessoas da Engenharia, nunca para o autor', linhas.length === 2 && linhas.every((l) => [BIA.id, CAIO.id].includes(l.mencionado_id)) && !linhas.some((l) => l.mencionado_id === ID_ZZTESTE), linhas.map((l) => l.mencionado_nome));
    const l = linhas[0] || {};
    confere('contexto "estrutura", aba Engenharia, sem resposta pendente', l.contexto === 'estrutura' && l.aba_destino === 'engenharia' && l.lida === false && l.mencionante_nome === DO_PCP.nome, l);
    confere('o texto diz quem mudou, que é do PCP e o que mudou (a repetida com ×2)', /ZZ Ana do PCP \(PCP\) mudou a estrutura de instalação/.test(l.texto_trecho || '') && /Incluiu o material 123 no veículo ZZ \(×2\)/.test(l.texto_trecho || '') && /Tirou a regra do chicote 64/.test(l.texto_trecho || ''), l.texto_trecho);
    await page.screenshot({ path: path.join(FOTOS, 'estrutura_aviso_a.png') });
    await sairDaTela(page); await espera(2500);
    confere('depois de enviado, sair da tela não envia de novo', avisosPostados(t.gravacoes).length === 1, avisosPostados(t.gravacoes).length);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('B')) {
    console.log('\nB) quem não é do PCP muda a estrutura: nenhum aviso');
    const t = await abrirTela(DA_ENG); const { page } = t;
    await mudar(page, DA_ENG, 'Incluiu o material 123 no veículo ZZ');
    await sairDaTela(page); await espera(3500);
    confere('nenhum aviso (a Engenharia mudando a própria estrutura não avisa a Engenharia)', avisosPostados(t.gravacoes).length === 0, avisosPostados(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) o PCP muda e sai da tela: o aviso sai na hora');
    const t = await abrirTela(DO_PCP); const { page } = t;
    await mudar(page, DO_PCP, 'Mudou a quantidade do material 55');
    await espera(1500);
    confere('antes de sair, nada', avisosPostados(t.gravacoes).length === 0);
    await sairDaTela(page); await espera(3500);
    const avisos = avisosPostados(t.gravacoes);
    confere('ao sair, sai o aviso', avisos.length === 1 && /Mudou a quantidade do material 55/.test(avisos[0][0]?.texto_trecho || ''), avisos);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('D')) {
    console.log('\nD) o aviso falha: o PCP é avisado e as mudanças voltam à fila');
    estado.falhaDoAviso = true;
    const t = await abrirTela(DO_PCP); const { page } = t;
    await mudar(page, DO_PCP, 'Tirou o material 77');
    await sairDaTela(page); await espera(3500);
    const a = await avisosNaTela(page);
    confere('aviso vermelho: a mudança está gravada e o aviso não saiu', a.some((x) => /Não foi possível avisar a Engenharia da mudança na estrutura/.test(x) && /A mudança está gravada; o aviso à Engenharia não saiu/.test(x)), a);
    confere('tentou uma vez', avisosPostados(t.gravacoes).length === 1, avisosPostados(t.gravacoes).length);
    estado.falhaDoAviso = false;
    await voltarParaATela(page); await sairDaTela(page); await espera(3500);
    const todos = avisosPostados(t.gravacoes);
    confere('na saída seguinte as mudanças que voltaram à fila saem', todos.length === 2 && /Tirou o material 77/.test(todos[1][0]?.texto_trecho || ''), todos.map((x) => x[0]?.texto_trecho));
    semErros(t.falhasDePagina.filter((e) => !/status of 500|falha simulada/.test(String(e))));
    await t.browser.close();
  }

  if (rodar('E')) {
    console.log('\nE) a Menção de estrutura abre Engenharia › Estruturas no veículo');
    const t = await abrirTela(DA_ENG, '#/pcp'); const { page } = t;
    await page.evaluate((v) => { window.__acnDeepLink = { contexto: 'estrutura', contextoId: v }; location.hash = '#/engenharia'; }, VEIC);
    await page.waitForFunction(() => document.body.innerText.includes('Estrutura de instalação'), { timeout: 30000 });
    await espera(1500);
    const hash = await page.evaluate(() => location.hash);
    confere('o endereço é o das Estruturas', hash.startsWith('#/engenharia/estruturas'), hash);
    const texto = await page.evaluate(() => document.body.innerText);
    confere('o veículo da Menção já vem escolhido (o campo Veículo mostra o nome lido, e a leitura foi do id da Menção)', /VEÍCULO\s+ZZ/i.test(texto), texto.slice(300, 700));
    confere('abre nas regras do veículo, que é o que mudou', await page.evaluate(() => !document.querySelector('[data-parte=regras]')?.hidden));
    confere('o recado de abertura foi consumido', await page.evaluate(() => !window.__acnDeepLink));
    await page.screenshot({ path: path.join(FOTOS, 'estrutura_aviso_e.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('F')) {
    console.log('\nF) sem ninguém no perfil Engenharia: avisa quem tem a aba, e nunca o autor');
    estado.semPerfilEngenharia = true;
    const t = await abrirTela(DO_PCP); const { page } = t;
    await mudar(page, DO_PCP, 'Incluiu o material 9');
    await sairDaTela(page); await espera(3500);
    const avisos = avisosPostados(t.gravacoes);
    const nomes = (avisos[0] || []).map((l) => l.mencionado_nome);
    confere('avisa só quem tem a aba Engenharia, e a própria autora (que também tem a aba) fica de fora', avisos.length === 1 && nomes.length === 1 && nomes[0] === GIL.nome, nomes);
    semErros(t.falhasDePagina);
    await t.browser.close();
    estado.semPerfilEngenharia = false;
  }

  if (rodar('G')) {
    console.log('\nG) UMA mudança sozinha também sai, 45 s depois, sem precisar sair da tela');
    const t = await abrirTela(DO_PCP); const { page } = t;
    await mudar(page, DO_PCP, 'Mudou o chicote 64 do veículo ZZ');
    await espera(3000);
    confere('na hora nada sai', avisosPostados(t.gravacoes).length === 0);
    await espera(46000);
    const avisos = avisosPostados(t.gravacoes);
    confere('45 s depois sai o aviso, com a tela ainda aberta', avisos.length === 1 && /Mudou o chicote 64/.test(avisos[0][0]?.texto_trecho || ''), avisos.length);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
