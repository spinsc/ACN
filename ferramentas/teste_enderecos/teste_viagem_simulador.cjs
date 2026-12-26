// Simulador de orçamento das Viagens (09/12/2026), no navegador, com dados INVENTADOS, a busca de endereço e o cálculo de rota SIMULADOS e toda gravação bloqueada.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_viagem_simulador.cjs [pasta das fotos]
// Cenas: S1 (Admin: a visão, a conta, os valores lembrados, criar a viagem), S2 (Comercial sem a aba Viagens: só o Simulador), S3 (quem não é do comercial: sem acesso), S4 (celular).
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, estado, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra) : ''); } };

const CIDADES = { itatiba: { display_name: 'Itatiba, São Paulo, Brasil', lat: '-23.0035', lon: '-46.8403' }, campinas: { display_name: 'Campinas, São Paulo, Brasil', lat: '-22.9099', lon: '-47.0626' }, sorocaba: { display_name: 'Sorocaba, São Paulo, Brasil', lat: '-23.5015', lon: '-47.4526' } };
const FROTA = [
  { id: 'f0000000-0000-4000-8000-000000000001', apelido: 'ZZTESTE Strada', modelo: 'Fiat Strada', placa: 'ABC1D23', ativo: true, km_atual: 1000 },
  { id: 'f0000000-0000-4000-8000-000000000002', apelido: 'ZZTESTE Velho', modelo: 'Gol', placa: 'XYZ9876', ativo: false, km_atual: 5 },
];
const vistos = [];   // as leituras (GET) que o sistema pediu, para provar o que NÃO foi lido
const simularDoUsuario = (usuario) => (url) => {
  vistos.push(url);
  if (url.includes('nominatim.openstreetmap.org')) {
    const q = decodeURIComponent((url.split('&q=')[1] || '')).toLowerCase();
    const achou = Object.keys(CIDADES).find(k => q.includes(k));
    return { body: achou ? [CIDADES[achou]] : [] };
  }
  if (url.includes('router.project-osrm.org')) {
    // ida e volta Itatiba → Campinas → Itatiba: duas pernas de 150 km e 2 h 30 min cada (300 km, 5 h)
    const n = (url.split('driving/')[1] || '').split('?')[0].split(';').length - 1;
    const legs = Array.from({ length: n }, () => ({ distance: 150000, duration: 9000 }));
    return { body: { code: 'Ok', routes: [{ legs }], trips: [{ legs }], waypoints: [] } };
  }
  if (url.includes('/rest/v1/frota_veiculos')) return { body: FROTA };
  if (url.includes('/rest/v1/auth_usuarios?') && url.includes('&id=eq.' + usuario.id)) return { body: { id: usuario.id, email: usuario.email, nome: usuario.nome, perfil: usuario.perfil, abas_permitidas: usuario.abas_permitidas } };
  return null;
};
const escritaSimulada = () => ({ status: 201, body: [] });
const gravouAlgo = (gravacoes) => gravacoes.filter(g => !g.url.includes('/rpc/ver_como_encerrar'));   // o sistema encerra o "Ver como" sozinho ao abrir: não é gravação de quem simula

const USUARIO_COMERCIAL = { id: 'a1111111-0000-4000-8000-000000000001', nome: 'ZZTESTE Comercial', email: 'zz.comercial@teste.local', perfil: 'Comercial', abas_permitidas: ['inicio', 'crm', 'cotacoes'] };
const USUARIO_COMPRAS = { id: 'a2222222-0000-4000-8000-000000000002', nome: 'ZZTESTE Compras', email: 'zz.compras@teste.local', perfil: 'Compras', abas_permitidas: ['inicio', 'compras', 'logistica'] };

const digitar = async (page, rotulo, texto) => {
  await page.evaluate((r) => { const el = document.querySelector(`input[aria-label="${r}"]`); if (!el) throw new Error('campo não achado: ' + r); el.focus(); el.select && el.select(); }, rotulo);
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.type(texto);
};
const clicarBotao = (page, texto, dentro = 'body') => page.evaluate((t, d) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim() === t || x.getAttribute('aria-label') === t);
  if (!b) throw new Error('botão não achado: ' + t);
  b.click();
}, texto, dentro);
const linhaDoOrcamento = (page, rotulo) => page.evaluate((r) => {
  const tr = [...document.querySelectorAll('.acn-vg-resumo tr')].find(x => x.cells[0] && x.cells[0].innerText.trim().startsWith(r));
  return tr ? tr.cells[1].innerText.replace(/\s+/g, ' ').trim() : null;
}, rotulo);
const buscarECadastrar = async (page, rotulo, consulta) => {
  await digitar(page, rotulo, consulta);
  await page.evaluate((r) => { const el = document.querySelector(`input[aria-label="${r}"]`); el.closest('.acn-vg-busca').querySelector('button').click(); }, rotulo);
  await page.waitForSelector('.acn-vg-cands [role="option"]', { timeout: 15000 });
  await page.evaluate(() => document.querySelector('.acn-vg-cands [role="option"]').click());
  await espera(400);
};
const brl = (s) => String(s).replace(/ /g, ' ');

(async () => {
  // ── S1: o Admin ──────────────────────────────────────────────────────────────
  let t = await abrir({ largura: 1500, altura: 1000, simular: simularDoUsuario({ id: '0', nome: '', email: '', perfil: '' }), escritaSimulada });
  let { page, browser, gravacoes } = t;
  try {
    await page.goto(BASE + '#/viagens/simulador', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-vg-sim', { timeout: 60000 }); await espera(800);
    let e = await estado(page);
    confere(e.hash === '#/viagens/simulador', 'o endereço da visão é #/viagens/simulador', e.hash);
    const chips = await page.evaluate(() => { const g = [...document.querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === 'Forma de ver'); return g ? [...g.querySelectorAll('button')].map(b => [b.innerText.trim(), b.getAttribute('aria-pressed')]) : null; });
    confere(JSON.stringify(chips) === JSON.stringify([['Quadro', 'false'], ['Lista', 'false'], ['Tabela', 'false'], ['Agenda', 'false'], ['Custos', 'false'], ['Simulador', 'true']]), 'os chips: Simulador depois de Custos e marcado', chips);
    const barra = await page.evaluate(() => ({ datas: !!document.querySelector('[role="group"][aria-label="Data de saída"]'), busca: !!document.querySelector('input[aria-label="Buscar viagem"]'), nova: [...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Nova viagem') }));
    confere(!barra.datas && !barra.busca, 'o Simulador esconde o filtro de data e a busca de viagens', barra);
    confere(barra.nova, 'o Admin continua com o botão Nova viagem');
    const corpo0 = await page.evaluate(() => document.querySelector('.acn-vg-sim').innerText.replace(/\s+/g, ' '));
    confere(corpo0.includes('sem criar a viagem') && corpo0.includes('Nada que você preenche aqui é gravado'), 'a faixa diz que nada é gravado', corpo0.slice(0, 200));
    confere(corpo0.includes('falta: o ponto de saída, ao menos uma parada'), 'sem nada preenchido o orçamento diz o que falta', corpo0);
    confere(brl(await linhaDoOrcamento(page, 'Custo total')) === 'R$ 0,00', 'sem dados o custo total é R$ 0,00');
    const opcoes = await page.evaluate(() => [...document.querySelectorAll('#vg-sim-veiculo option')].map(o => o.innerText.trim()));
    confere(opcoes.length === 2 && opcoes[1].startsWith('ZZTESTE Strada') && !opcoes.some(o => o.includes('Velho')), 'a lista de veículos tem só os ativos da frota', opcoes);

    await buscarECadastrar(page, 'Buscar o ponto de saída', 'Itatiba');
    await buscarECadastrar(page, 'Buscar uma parada', 'Campinas');
    let txt = await page.evaluate(() => document.querySelector('.acn-vg-sim').innerText.replace(/\s+/g, ' '));
    confere(txt.includes('Itatiba') && txt.toLowerCase().includes('paradas (1)') && txt.includes('falta: calcular a rota'), 'com saída e parada falta só calcular a rota', txt.slice(0, 400));
    // dias no local: 2
    await page.evaluate(() => { const el = [...document.querySelectorAll('.acn-vg-parada-dias input')][0]; el.focus(); });
    await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.type('2');
    await page.evaluate(() => [...document.querySelectorAll('.acn-vgn button')].find(b => b.innerText.trim() === 'Calcular rota').click());
    await page.waitForFunction(() => document.querySelector('.acn-vg-pernas'), { timeout: 15000 }); await espera(500);
    txt = await page.evaluate(() => document.querySelector('.acn-vg-sim').innerText.replace(/\s+/g, ' '));
    confere(txt.includes('Total (ida e volta)') && txt.includes('300 km') && txt.includes('5 h'), 'a rota calculada mostra 300 km e 5 h', txt.slice(0, 500));
    confere(!txt.includes('falta:'), 'com a rota calculada o aviso de falta some');
    const percurso = brl(await linhaDoOrcamento(page, 'Percurso'));
    confere(/300 km · 5 h de direção · \d+ dia\(s\) · \d+ noite\(s\)/.test(percurso), 'o percurso mostra km, direção, dias e noites', percurso);
    const dias = Number((percurso.match(/(\d+) dia/) || [])[1]);
    confere(dias === 2 && /1 noite/.test(percurso), 'com 2 dias no local (o da chegada conta como o 1º) o roteiro tem 2 dias e 1 noite', percurso);

    // custos: combustível R$ 6/l, consumo 10 → R$ 180; desgaste R$ 0,50/km → R$ 150; diária R$ 200; alimentação R$ 80; margem 10%
    await digitar(page, 'Combustível', '6'); await digitar(page, 'Desgaste do veículo', '0,5'); await digitar(page, 'Diária do quarto', '200');
    await digitar(page, 'Alimentação', '80'); await digitar(page, 'Margem sobre o custo', '10');
    await espera(500);
    confere(brl(await linhaDoOrcamento(page, 'Combustível')) === 'R$ 180,00', 'combustível = 300 km ÷ 10 km/l × R$ 6 = R$ 180,00', await linhaDoOrcamento(page, 'Combustível'));
    confere(brl(await linhaDoOrcamento(page, 'Desgaste')) === 'R$ 150,00', 'desgaste = 300 km × R$ 0,50 = R$ 150,00', await linhaDoOrcamento(page, 'Desgaste'));
    const noites = Number((percurso.match(/(\d+) noite/) || [])[1]);
    confere(brl(await linhaDoOrcamento(page, 'Hospedagem')) === 'R$ ' + (noites * 200).toLocaleString('pt-BR', { minimumFractionDigits: 2 }), 'hospedagem = noites × 1 quarto × R$ 200', [noites, await linhaDoOrcamento(page, 'Hospedagem')]);
    const alim = brl(await linhaDoOrcamento(page, 'Alimentação'));
    confere(alim === 'R$ ' + (dias * 80).toLocaleString('pt-BR', { minimumFractionDigits: 2 }), 'alimentação = 1 pessoa × dias × R$ 80', [dias, alim]);
    const total = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-vg-resumo tr.total')]; return tr.map(x => x.innerText.replace(/\s+/g, ' ').replace(/ /g, ' ')); });
    const custo = 180 + 150 + noites * 200 + dias * 80;
    const fmt = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    confere(total[0] === 'Custo total ' + fmt(custo), 'o custo total é a soma', [total[0], fmt(custo)]);
    confere(total[1] === 'Valor do orçamento ' + fmt(Math.round(custo * 1.1 * 100) / 100), 'o valor do orçamento é o custo mais 10% de margem', [total[1], fmt(custo * 1.1)]);
    confere(brl(await linhaDoOrcamento(page, 'Km rodado')) === 'R$ 330,00', 'km rodado = custo real por km (R$ 1,10 = (combustível + desgaste) ÷ km) × 300 km = R$ 330,00', brl(await linhaDoOrcamento(page, 'Km rodado')));

    // veículo só consta
    await page.select('#vg-sim-veiculo', FROTA[0].id); await espera(300);
    await page.screenshot({ path: path.join(FOTOS, 'simulador-1-completo.png'), fullPage: false });

    // mexer no roteiro depois da rota: faixa vermelha
    await page.evaluate(() => [...document.querySelectorAll('.acn-vg-sim input[type="checkbox"]')].find(i => i.parentElement.innerText.includes('Ida e volta')).click()); await espera(400);
    const velha = await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-vg-sim .acn-faixa, .acn-vg-sim [class*="faixa"]')].find(x => x.innerText.includes('O roteiro mudou')); return f ? f.className : null; });
    confere(!!velha && /erro/.test(velha), 'trocar ida e volta depois da rota avisa em vermelho que o roteiro mudou', velha);
    await page.evaluate(() => [...document.querySelectorAll('.acn-vg-sim input[type="checkbox"]')].find(i => i.parentElement.innerText.includes('Ida e volta')).click()); await espera(400);
    confere(await page.evaluate(() => !document.querySelector('.acn-vg-sim').innerText.includes('O roteiro mudou')), 'voltar ao que era tira o aviso (a rota vale de novo)');

    // nada foi gravado, nem lida a lista de viagens
    confere(gravouAlgo(gravacoes).length === 0, 'simular não grava nada', gravouAlgo(gravacoes).map(g => g.metodo + ' ' + g.url));
    const guardado = await page.evaluate(() => localStorage.getItem('acn_viagem_simulador_valores'));
    const g = guardado ? JSON.parse(guardado) : {};
    confere(g.preco_combustivel === 6 && g.custo_km_desgaste === 0.5 && g.diaria_quarto === 200 && g.alimentacao_pessoa_dia === 80 && g.margem_pct === 10, 'os valores digitados ficaram lembrados no navegador', g);
    confere(!('pedagios' in g) && !('noites' in g) && !('origem' in g) && !('paradas' in g), 'só os valores de partida ficam lembrados (nada do roteiro)', Object.keys(g));

    // copiar texto: nada grava e o aviso aparece
    await clicarBotao(page, 'Copiar texto'); await espera(500);
    // Criar a viagem a partir da simulação: abre a Nova viagem preenchida, sem gravar
    await digitar(page, 'Título da simulação', 'ZZTESTE Treinamento Campinas');
    await clicarBotao(page, 'Criar a viagem a partir desta simulação'); await espera(1500);
    const janela = await page.evaluate(() => {
      const j = document.querySelector('.acn-vgn-jan');
      if (!j) return null;
      return { titulo: j.querySelector('[role="dialog"]') ? '' : '', cab: j.querySelector('h1').innerText.trim(), valores: [...j.querySelectorAll('input')].map(i => i.value), texto: j.innerText.replace(/\s+/g, ' ') };
    });
    confere(!!janela && janela.cab === 'Nova viagem', 'abre a janela Nova viagem', janela && janela.cab);
    confere(janela && janela.valores.includes('ZZTESTE Treinamento Campinas'), 'a Nova viagem já vem com o título da simulação', janela && janela.valores.slice(0, 6));
    confere(janela && janela.texto.includes('Itatiba') && janela.texto.includes('Campinas') && janela.texto.includes('Total (ida e volta)') && janela.texto.includes('300 km'), 'a Nova viagem já vem com o roteiro e a rota calculada', janela && janela.texto.slice(0, 300));
    confere(janela && janela.texto.includes('Custo total R$') && janela.texto.includes('Valor do orçamento'), 'a Nova viagem já mostra o orçamento da simulação');
    confere(gravouAlgo(gravacoes).length === 0, 'abrir a Nova viagem a partir da simulação não grava nada', gravouAlgo(gravacoes).map(x => x.metodo + ' ' + x.url));
    await page.screenshot({ path: path.join(FOTOS, 'simulador-2-nova-viagem.png') });
    await page.evaluate(() => document.querySelector('.acn-vgn-jan button[aria-label="Fechar"]').click()); await espera(500);
    confere(await page.evaluate(() => !document.querySelector('.acn-vgn-jan')), 'fechar a Nova viagem volta ao Simulador');
    confere(await page.evaluate(() => document.querySelector('input[aria-label="Título da simulação"]').value) === 'ZZTESTE Treinamento Campinas', 'e a simulação continua como estava');

    // limpar: pergunta, e os valores de partida ficam
    await clicarBotao(page, 'Limpar simulação'); await espera(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^(Sim|Confirmar|Limpar|OK)/i.test(x.innerText.trim()) && x.closest('[role="dialog"], .acn-confirmar, .modal-box')); if (b) b.click(); }); await espera(600);
    const apos = await page.evaluate(() => ({ titulo: document.querySelector('input[aria-label="Título da simulação"]').value, texto: document.querySelector('.acn-vg-sim').innerText.replace(/\s+/g, ' '), comb: document.querySelector('input[aria-label="Combustível"]').value }));
    confere(apos.titulo === '' && apos.texto.includes('falta: o ponto de saída'), 'limpar a simulação zera saída, paradas e título', apos.texto.slice(0, 200));
    confere(apos.comb.replace(',', '.').replace(/[^0-9.]/g, '') !== '' && Number(apos.comb.replace(/\./g, '').replace(',', '.')) === 6, 'e o combustível de partida continua lembrado (R$ 6)', apos.comb);

    // F5: a simulação nova parte dos valores lembrados e o Simulador continua aberto
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForSelector('.acn-vg-sim', { timeout: 60000 }); await espera(600);
    const depois = await page.evaluate(() => ({ comb: document.querySelector('input[aria-label="Combustível"]').value, diaria: document.querySelector('input[aria-label="Diária do quarto"]').value, hash: location.hash }));
    confere(Number(depois.comb.replace(/\./g, '').replace(',', '.')) === 6 && Number(depois.diaria.replace(/\./g, '').replace(',', '.')) === 200, 'depois do F5 a simulação parte dos valores lembrados', depois);
    confere(depois.hash === '#/viagens/simulador', 'e o F5 volta ao Simulador', depois.hash);

    // as outras visões continuam (Quadro lê as viagens)
    await clicarBotao(page, 'Quadro'); await espera(1200);
    e = await estado(page);
    confere(e.hash === '#/viagens' && await page.evaluate(() => !!document.querySelector('.acn-vgn .acn-vn-quadro')), 'o chip Quadro leva ao quadro (#/viagens)', e.hash);
    await page.evaluate(() => history.back()); await espera(900);
    confere((await estado(page)).hash === '#/viagens/simulador', 'o Voltar do navegador volta ao Simulador');
    confere(t.falhasDePagina.length === 0, 'S1: sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }

  // ── S2: Comercial sem a aba Viagens: só o Simulador ──────────────────────────
  vistos.length = 0;
  t = await abrir({ largura: 1500, altura: 1000, usuario: USUARIO_COMERCIAL, simular: simularDoUsuario(USUARIO_COMERCIAL), escritaSimulada });
  ({ page, browser, gravacoes } = t);
  try {
    await page.goto(BASE + '#/viagens', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-vg-sim', { timeout: 60000 }); await espera(1200);
    const e = await estado(page);
    confere(e.hash === '#/viagens/simulador', 'S2: o endereço #/viagens vira #/viagens/simulador (só existe o Simulador)', e.hash);
    const tela = await page.evaluate(() => ({
      cab: document.querySelector('.acn-vgn').innerText.replace(/\s+/g, ' ').slice(0, 200),
      chips: !!document.querySelector('[role="group"][aria-label="Forma de ver"]'),
      botoes: [...document.querySelectorAll('.acn-vgn button')].map(b => b.innerText.trim()).filter(Boolean),
      menu: [...document.querySelectorAll('.sidebar-rotulo')].map(x => x.textContent.trim()),
    }));
    confere(tela.cab.includes('Simulador: estime o orçamento de uma viagem sem criar a viagem'), 'S2: o subtítulo da tela explica o Simulador', tela.cab);
    confere(!tela.chips && !tela.botoes.includes('Frota') && !tela.botoes.includes('Nova viagem'), 'S2: sem chips das outras visões, sem Frota e sem Nova viagem', tela.botoes);
    confere(tela.menu.includes('Viagens') && tela.menu.includes('Comercial / CRM'), 'S2: o menu mostra Viagens para quem faz orçamento', tela.menu);
    confere(!vistos.some(u => /\/rest\/v1\/viagens(\?|$)/.test(u)) && !vistos.some(u => u.includes('/rest/v1/frota_reservas')), 'S2: a tela nem lê a lista de viagens nem as reservas do carro', vistos.filter(u => u.includes('viagens') || u.includes('reservas')));
    confere(await page.evaluate(() => [...document.querySelectorAll('.acn-vg-sim button')].some(b => b.innerText.trim() === 'Criar a viagem a partir desta simulação')), 'S2: o Comercial (direção do setor) pode criar a viagem da simulação');
    await buscarECadastrar(page, 'Buscar o ponto de saída', 'Itatiba');
    await buscarECadastrar(page, 'Buscar uma parada', 'Sorocaba');
    await page.evaluate(() => [...document.querySelectorAll('.acn-vgn button')].find(b => b.innerText.trim() === 'Calcular rota').click());
    await page.waitForFunction(() => document.querySelector('.acn-vg-pernas'), { timeout: 15000 });
    confere(await page.evaluate(() => document.querySelector('.acn-vg-sim').innerText.includes('Total (ida e volta)')), 'S2: o Comercial também calcula a rota');
    await page.screenshot({ path: path.join(FOTOS, 'simulador-3-comercial.png') });
    // tentar abrir outra visão pelo endereço volta ao Simulador
    await page.evaluate(() => { location.hash = '#/viagens/custos'; }); await espera(1200);
    confere((await estado(page)).hash === '#/viagens/simulador', 'S2: o link de outra visão (#/viagens/custos) cai no Simulador', (await estado(page)).hash);
    confere(gravouAlgo(gravacoes).length === 0, 'S2: nada gravado', gravouAlgo(gravacoes).map(x => x.metodo + ' ' + x.url));
    confere(t.falhasDePagina.length === 0, 'S2: sem erro de página', t.falhasDePagina);
  } finally { await browser.close(); }

  // ── S3: quem não é do comercial e não tem a aba Viagens ─────────────────────
  t = await abrir({ largura: 1500, altura: 900, usuario: USUARIO_COMPRAS, simular: simularDoUsuario(USUARIO_COMPRAS), escritaSimulada });
  ({ page, browser, gravacoes } = t);
  try {
    await page.goto(BASE + '#/viagens/simulador', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    const e = await estado(page);
    confere(!!e.aviso && e.aviso.includes('Você não tem acesso a esta tela'), 'S3: Compras sem a aba Viagens não abre o Simulador (sem acesso)', e.aviso || e.texto);
    confere(await page.evaluate(() => !document.querySelector('.acn-vg-sim')) && await page.evaluate(() => ![...document.querySelectorAll('.sidebar-rotulo')].some(x => x.textContent.trim() === 'Viagens')), 'S3: nem tela nem item de menu');
  } finally { await browser.close(); }

  // ── S4: celular ───────────────────────────────────────────────────────────
  t = await abrir({ largura: 390, altura: 844, toque: true, simular: simularDoUsuario({ id: '0', nome: '', email: '', perfil: '' }), escritaSimulada });
  ({ page, browser } = t);
  try {
    await page.goto(BASE + '#/viagens/simulador', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('.acn-vg-sim', { timeout: 60000 }); await espera(1000);
    const m = await page.evaluate(() => {
      const cols = document.querySelector('.acn-vg-sim-cols'); const saida = document.querySelector('.acn-vg-sim-saida'); const entrada = document.querySelector('.acn-vg-sim-entrada');
      const passou = [...document.querySelectorAll('.acn-vg-sim input, .acn-vg-sim select, .acn-vg-sim table, .acn-vg-sim .acn-vn-cartao')].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1).map(el => el.className || el.tagName);
      return { largura: document.documentElement.scrollWidth, janela: window.innerWidth, colunas: getComputedStyle(cols).gridTemplateColumns.split(' ').length, estatico: getComputedStyle(saida).position, ordem: entrada.getBoundingClientRect().top < saida.getBoundingClientRect().top, passou };
    });
    confere(m.largura <= m.janela + 1, 'S4: no celular a página não ganha rolagem lateral', m);
    confere(m.colunas === 1 && m.estatico === 'static' && m.ordem, 'S4: no celular entrada e orçamento empilham (orçamento embaixo, sem ficar preso)', m);
    confere(m.passou.length === 0, 'S4: nenhum campo nem quadro passa da borda', m.passou);
    await page.screenshot({ path: path.join(FOTOS, 'simulador-4-celular.png'), fullPage: true });
  } finally { await browser.close(); }

  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
