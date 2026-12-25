// Testa a CASCA do visual novo (etapa 1: trilho, menu, cabeçalho, barra de baixo, busca, faixas, senha) com dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_casca.cjs
//   SO=larga|estreita|pessoa|faixas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const DOM = fs.readFileSync(path.join(__dirname, '../auditoria_layout/auditoria_dom.js'), 'utf8');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); };

const OPS = [1, 2, 3].map(i => ({ id: 'op' + i, opl: `A184${i}.2612`, cliente_nome: 'Prefeitura de Vale Azul', modelo: 'Creta', status_geral: 'Em Espera PCP', tipo_projeto: 'Viatura', fluxo_entrega: 'adaptacao_matriz', data_chegada_pcp: '2026-11-02T12:00:00Z' }));
const simular = url => {
  if (/\/analise_setores\?.*em_andamento/.test(url) && /setor,/.test(url)) return { body: ['Engenharia', 'Prazo', 'Producao'].map(setor => ({ setor, analise_solicitacoes: { status: 'em_andamento' } })) };
  if (/\/oples\?.*status_geral=in\./.test(url)) return { body: OPS };
  if (/\/oples\?.*opl_norm/.test(url)) return { body: OPS.slice(0, 1) };
  if (/\/cadastro_itens\?.*nome_norm/.test(url)) return { body: [{ id: 'i1', codigo: '225', nome: 'Sinalizador 1841 vermelho', marca: 'Teste' }] };
  return null;
};
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir({ simular, ...o })); vez = minha.catch(() => {}); return minha; };
async function sistema(o, tela = 'pcp') {
  const t = await entrar(o);
  await t.page.evaluateOnNewDocument(DOM);
  if (o.antes) await t.page.evaluateOnNewDocument(o.antes);
  await t.page.goto(BASE + '#/' + tela, { waitUntil: 'domcontentloaded' });
  await esperarSistema(t.page); await espera(1800);
  return t;
}
const ver = (p, s) => p.evaluate(x => { const e = document.querySelector(x); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, s);
const naVista = (p, s) => p.evaluate(x => [...document.querySelectorAll(x)].filter(e => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').map(e => e.textContent.trim()), s);
const clicar = async (p, s, texto) => { const ok = await p.evaluate((x, t) => { const e = [...document.querySelectorAll(x)].find(b => b.getBoundingClientRect().width > 0 && (!t || b.textContent.trim().startsWith(t))); if (e) e.click(); return !!e; }, s, texto); if (!ok) throw new Error(`não achei ${s} ${texto || ''}`); await espera(350); };
const hash = p => p.evaluate(() => location.hash);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);

async function larga() {
  const t = await sistema({ largura: 1440, altura: 900 }); const p = t.page;
  try {
    const grupos = await naVista(p, '.acn-vn-trilho-grupo > span');
    confere('trilho: os nove grupos', grupos.join() === 'Geral,Comercial,Preços,Controle,Produção,Logística,Adm.,SAC,Admin', grupos);
    confere('trilho: o grupo da tela aberta marcado', (await naVista(p, '.acn-vn-trilho-grupo[data-atual] > span')).join() === 'Controle');
    confere('tela larga: sem barra de baixo e com o menu fechado', !await ver(p, '.acn-vn-pe') && !await ver(p, '#acn-menu-principal'));
    const contas = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.acn-vn-trilho-grupo')].filter(b => b.querySelector('em')).map(b => [b.querySelector('span').textContent, [b.querySelector('em').textContent, b.querySelector('em').hasAttribute('data-alerta')]])));
    confere('trilho: soma dos avisos do grupo, vermelho com OP parada', JSON.stringify(contas) === JSON.stringify({ Controle: ['5', true], Produção: ['1', false] }), contas);
    await clicar(p, '.acn-vn-trilho-grupo', 'Comercial'); await foto(p, 'larga-menu');
    const itens = await naVista(p, '.sidebar-item .sidebar-rotulo');
    confere('clicar no grupo mostra só as telas dele', itens.join() === 'Comercial / CRM,Licitações,Cotações,Clientes,Marketing,Viagens', itens);
    await clicar(p, '.acn-vn-trilho-grupo', 'Comercial'); confere('clicar de novo fecha', !await ver(p, '#acn-menu-principal'));
    await clicar(p, '.acn-vn-trilho-grupo', 'Controle');
    const sel = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.sidebar-item')].filter(b => b.getBoundingClientRect().width && b.querySelector('.sidebar-contador')).map(b => [b.querySelector('.sidebar-rotulo').textContent, [b.querySelector('.sidebar-contador').textContent, b.querySelector('.sidebar-contador').classList.contains('alerta')]])));
    confere('os números de cada tela', JSON.stringify(sel) === JSON.stringify({ Engenharia: ['2', false], PCP: ['3', true] }), sel);
    confere('a tela aberta marcada', await p.evaluate(() => document.querySelector('.sidebar-item[aria-current=page]')?.textContent.includes('PCP')));
    confere('o parceiro continua no pé do menu', await ver(p, '.acn-parceiro img'));
    await p.keyboard.press('Escape'); await espera(300); confere('Esc fecha o menu', !await ver(p, '#acn-menu-principal'));
    await clicar(p, '.acn-vn-trilho-grupo', 'Preços'); await clicar(p, '.acn-mob-overlay'); confere('clicar fora fecha o menu', !await ver(p, '#acn-menu-principal'));
    await clicar(p, '.acn-vn-trilho-grupo', 'Logística'); await clicar(p, '.sidebar-item', 'Vistorias');
    confere('escolher a tela abre e fecha o menu', await hash(p) === '#/vistorias' && !await ver(p, '#acn-menu-principal'), await hash(p));
    confere('o caminho no cabeçalho', (await naVista(p, '.acn-aba-selo')).join().replace(/\s+/g, '') === 'LogísticaVistoriasdepátio', await naVista(p, '.acn-aba-selo'));
    await clicar(p, '.acn-vn-trilho-grupo', 'Admin'); confere('grupo de uma tela só abre a tela direto', await hash(p) === '#/admin' && !await ver(p, '#acn-menu-principal'), await hash(p));
    await clicar(p, '.acn-vn-trilho-logo'); confere('o logo leva à tela inicial', await hash(p) === '#/inicio', await hash(p));

    // busca
    await p.keyboard.down('Control'); await p.keyboard.press('k'); await p.keyboard.up('Control'); await espera(200);
    confere('Ctrl K leva à busca', await p.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Busca geral'));
    await p.keyboard.type('1841'); await espera(1500); await foto(p, 'larga-busca');
    const b = await p.evaluate(() => ({ grupos: [...document.querySelectorAll('.acn-busca-grupo')].map(x => x.textContent.trim()), marca: document.querySelector('.acn-busca-marca')?.textContent, situacao: document.querySelector('.acn-busca-item-status')?.textContent, pe: document.querySelector('.acn-busca-rodape')?.textContent.trim() }));
    confere('busca: grupos, trecho marcado, situação e contagem', b.grupos.includes('OP') && b.grupos.includes('Item do Catálogo') && b.marca === '1841' && b.situacao === 'Em Espera PCP' && /resultado\(s\)/.test(b.pe), b);
    await p.mouse.click(700, 700); await espera(200); confere('clicar fora fecha os resultados', !await ver(p, '.acn-busca-resultados'));
    await p.click('.acn-busca input'); await espera(200); confere('voltar ao campo reabre os resultados', await ver(p, '.acn-busca-resultados'));
    await clicar(p, '.acn-busca-limpar'); confere('limpar a busca', await p.evaluate(() => document.querySelector('.acn-busca input').value === '') && !await ver(p, '.acn-busca-resultados') && await ver(p, '.acn-kbd'));
    await p.click('.acn-busca input'); await p.keyboard.type('sinalizador'); await espera(1500);
    await p.evaluate(() => { const i = [...document.querySelectorAll('.acn-busca-item')].find(x => x.textContent.includes('225')); i.focus(); }); await p.keyboard.press('Enter'); await espera(500);
    confere('resultado abre pelo teclado', (await hash(p)).startsWith('#/cadastro-itens'), await hash(p));

    // R15: algo digitado e não salvo no detalhe ao lado da lista
    const sujar = () => p.evaluate(() => { document.querySelector('.vn-prova')?.remove(); const d = document.createElement('section'); d.className = 'acn-vn acn-vn-detalhe vn-prova'; d.innerHTML = '<input id="vn-prova" value="antes"><button>Outro</button>'; document.querySelector('.acn-main').prepend(d); });
    const pergunta = () => p.evaluate(() => !!document.querySelector('.acn-dialogo-saida'));
    const responder = async x => { await p.evaluate(y => [...document.querySelectorAll('.acn-dialogo-saida button')].find(z => z.textContent.trim() === y).click(), x); await espera(500); };
    const irPeloMenu = async (g, i) => { await clicar(p, '.acn-vn-trilho-grupo', g); await clicar(p, '.sidebar-item', i); };
    await sujar(); await irPeloMenu('Comercial', 'Clientes'); confere('nada digitado: troca sem perguntar', !await pergunta() && (await hash(p)).startsWith('#/clientes'), await hash(p));
    await sujar(); await p.click('#vn-prova'); await p.keyboard.type('x');
    await irPeloMenu('Comercial', 'Clientes'); confere('clicar na tela em que já se está não pergunta', !await pergunta());
    await irPeloMenu('Comercial', 'Marketing'); confere('com algo digitado, trocar de tela pergunta', await pergunta() && (await hash(p)).startsWith('#/clientes')); await foto(p, 'larga-pergunta');
    await responder('Continuar na janela'); confere('continuar: fica na tela, com o digitado', (await hash(p)).startsWith('#/clientes') && await p.evaluate(() => document.querySelector('#vn-prova').value.includes('x')));
    await p.evaluate(() => { window.__veio = 0; window.addEventListener('prova:depois', () => window.__veio++); window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'pcp', depois: { nome: 'prova:depois' } } })); }); await espera(700);
    confere('atalho interno também pergunta, e o recado espera', await pergunta() && await p.evaluate(() => window.__veio) === 0);
    await responder('Fechar sem salvar'); await espera(500); confere('sair sem salvar: abre a tela e manda o recado uma vez', (await hash(p)).startsWith('#/pcp') && await p.evaluate(() => window.__veio) === 1, [await hash(p), await p.evaluate(() => window.__veio)]);

    // o recado de uso único acompanha a navegação dele, mesmo que outra seja tentada com a pergunta na tela
    await sujar(); await p.click('#vn-prova'); await p.keyboard.type('x');
    await p.evaluate(() => { const ir = aba => window.dispatchEvent(new CustomEvent('acn:trocar-aba', { detail: { aba } })); window.__acnDeepLink = { prova: 1 }; ir('marketing'); window.__acnDeepLink = null; ir('clientes'); }); await espera(400);
    confere('duas navegações: uma pergunta, e o recado guardado', await pergunta() && await p.evaluate(() => window.__acnDeepLink) === null);
    await responder('Fechar sem salvar'); confere('segue a primeira', (await hash(p)).startsWith('#/marketing'), await hash(p)); await irPeloMenu('Controle', 'PCP');

    // botões do cabeçalho, menu da pessoa, senha, escuro
    const botoes = await p.evaluate(() => [...document.querySelectorAll('.acn-notif')].map(x => x.textContent.trim().replace(/\d+$/, '')));
    confere('Menções, Avisos e Análise', botoes.join() === 'Menções,Avisos,Análise', botoes);
    await clicar(p, '.acn-user-btn'); await foto(p, 'larga-pessoa');
    const menu = await naVista(p, '.acn-user-menu button');
    confere('menu da pessoa', menu.join() === 'Administração,Modo escuro,Trocar senha,Sair', menu);
    await clicar(p, '.acn-user-menu button', 'Modo escuro'); confere('modo escuro liga', await p.evaluate(() => document.body.classList.contains('dark')));
    await clicar(p, '.acn-user-btn'); await clicar(p, '.acn-vn-trilho-grupo', 'Comercial'); confere('abrir o menu fecha o da pessoa', !await ver(p, '.acn-user-menu') && await ver(p, '#acn-menu-principal')); await p.keyboard.press('Escape'); await espera(300);
    await clicar(p, '.acn-user-btn'); await clicar(p, '.acn-user-menu button', 'Modo claro'); confere('modo claro volta', await p.evaluate(() => !document.body.classList.contains('dark')));
    await clicar(p, '.acn-user-btn'); await clicar(p, '.acn-user-menu button', 'Trocar senha'); await foto(p, 'larga-senha');
    confere('senha: três campos e os dois botões', await p.evaluate(() => document.querySelectorAll('.acn-senha-jan input[type=password]').length === 3 && [...document.querySelectorAll('.acn-senha-jan .acn-modal-rodape button')].map(x => x.textContent.trim()).join() === 'Salvar senha,Cancelar'));
    const campos = await p.$$('.acn-senha-jan input'); await campos[1].type('abcd'); await campos[2].type('abce'); await p.keyboard.press('Enter'); await espera(300);
    confere('senha: Enter confere e avisa', await p.evaluate(() => document.querySelector('.acn-senha-jan').innerText.includes('As senhas não coincidem.')));
    await clicar(p, '.acn-senha-jan .acn-modal-rodape button', 'Cancelar'); confere('senha: Cancelar fecha', !await ver(p, '.acn-senha-jan'));
    await p.emulateMediaType('print'); confere('no papel não saem trilho, menu, cabeçalho nem barra', !await ver(p, '.acn-vn-trilho') && !await ver(p, '.acn-header') && !await ver(p, '.acn-vn-pe') && !await ver(p, '#acn-menu-principal')); await p.emulateMediaType('screen');
    confere('larga: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function estreita() {
  const t = await sistema({ largura: 390, altura: 844, toque: true }); const p = t.page;
  try {
    confere('estreita: sem trilho, com a barra de baixo', !await ver(p, '.acn-vn-trilho') && await ver(p, '.acn-vn-pe'));
    confere('barra: tela atual, Início, Buscar e Menu', (await naVista(p, '.acn-vn-pe button > span')).join() === 'PCP,Início,Buscar,Menu', await naVista(p, '.acn-vn-pe button > span'));
    confere('soma dos avisos no Menu', (await naVista(p, '.acn-hamburger-aviso')).join() === '3', await naVista(p, '.acn-hamburger-aviso'));
    await clicar(p, '.acn-hamburger'); await foto(p, 'celular-menu');
    const abertos = () => p.evaluate(() => [...document.querySelectorAll('.sidebar-section[aria-expanded=true]')].map(x => x.textContent.trim()));
    confere('com o menu aberto o 📌 e o 💬 saem da frente; grupo fechado mostra a soma', !await ver(p, '.acn-chat-raiz') && await p.evaluate(() => [...document.querySelectorAll('.sidebar-section')].find(x => x.textContent.includes('Produção') && !x.textContent.includes('Controle')).querySelector('.sidebar-contador')?.textContent) === '1');
    confere('menu: o grupo da tela atual vem primeiro e aberto', (await naVista(p, '.sidebar-section > span:not(.sidebar-contador)'))[0] === 'Controle de produção' && (await abertos()).join() === 'Controle de produção', await abertos());
    await clicar(p, '.sidebar-section', 'Comercial'); confere('menu: abrir outro grupo', (await abertos()).length === 2 && (await naVista(p, '.sidebar-item .sidebar-rotulo')).includes('Clientes'));
    await clicar(p, '.sidebar-section', 'Comercial'); confere('menu: recolher o grupo', (await abertos()).length === 1);
    await clicar(p, '.sidebar-item', 'Almoxarifado'); confere('menu: escolher a tela', (await hash(p)).startsWith('#/almoxarifado') && !await ver(p, '#acn-menu-principal'));
    await clicar(p, '.acn-vn-pe button', 'Buscar'); confere('Buscar abre o campo já com o cursor', await ver(p, '.acn-busca input') && await p.evaluate(() => document.activeElement?.closest('.acn-busca') !== null));
    await p.keyboard.type('1841'); await espera(1500); await foto(p, 'celular-busca'); confere('resultados no celular', await ver(p, '.acn-busca-item'));
    await clicar(p, '.acn-vn-pe button', 'Buscar'); confere('Buscar de novo fecha', !await ver(p, '.acn-busca input'));
    await clicar(p, '.acn-vn-pe button', 'Início'); confere('Início; a barra não repete a tela', await hash(p) === '#/inicio' && (await naVista(p, '.acn-vn-pe button > span')).join() === 'Início,Buscar,Menu');
    await clicar(p, '.acn-hamburger'); await clicar(p, '.sidebar-section', 'SAC'); await clicar(p, '.sidebar-item', 'SAC'); await clicar(p, '.acn-vn-topo-logo'); confere('o logo do celular leva à tela inicial', await hash(p) === '#/inicio');
    const folga = await p.evaluate(() => { const pe = document.querySelector('.acn-vn-pe').getBoundingClientRect().top; return ['.acn-chat-raiz', '.aviso-widget'].map(s => { const e = document.querySelector(s); return e ? Math.round(pe - e.getBoundingClientRect().bottom) : null; }); });
    confere('os botões flutuantes ficam acima da barra', folga.every(x => x === null || x >= 0), folga);
    confere('estreita: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function pessoa() {
  // operador de um setor: só as telas dele e as de todos; sem Administração
  const usuario = { ...USUARIO_ADMIN, perfil: 'Almoxarifado', abas_permitidas: ['almoxarifado'], ver_valores: false };
  const banco = url => (/\/auth_usuarios\?/.test(url) ? { body: { ...usuario } } : simular(url));
  const t = await sistema({ largura: 1366, altura: 700, usuario, simular: banco }, 'almoxarifado'); const p = t.page;
  try {
    const grupos = await naVista(p, '.acn-vn-trilho-grupo > span');
    confere('operador: só os grupos que têm tela liberada', grupos.join() === 'Geral,Controle,Produção', grupos);
    const telas = await p.evaluate(() => [...document.querySelectorAll('.sidebar-rotulo')].map(x => x.textContent.trim()));
    confere('operador: só as telas liberadas', telas.sort().join() === ['Almoxarifado', 'Calendário', 'Dashboard', 'Demandas gerais', 'Início', 'Manuais', 'Minhas solicitações', 'Painel TV', 'Ponto', 'Serviços de terceiros'].filter(x => x !== 'Demandas gerais').sort().join(), telas);
    await clicar(p, '.acn-user-btn'); confere('operador: sem Administração', !(await naVista(p, '.acn-user-menu button')).includes('Administração')); await clicar(p, '.acn-user-menu-fundo');
    await p.goto(BASE + '#/fiscal'); await espera(1500); await foto(p, 'sem-acesso');
    confere('link sem acesso: a frase, o botão e o cabeçalho', /Você não tem acesso a esta tela \(Fiscal\)/.test((await naVista(p, '.acn-endereco-aviso')).join()) && (await naVista(p, '.acn-aba-selo')).join() === 'Sem acesso', await naVista(p, '.acn-endereco-aviso'));
    await clicar(p, '.acn-endereco-aviso button', 'Ir para a tela inicial'); confere('o botão leva à tela inicial', await hash(p) === '#/inicio');
    await p.evaluate(() => window.dispatchEvent(new CustomEvent('acn:trocar-aba', { detail: { aba: 'fiscal' } }))); await espera(300);
    confere('atalho sem acesso avisa e não troca', (await lerAlertas(p)).some(x => /não tem acesso/.test(x)) && await hash(p) === '#/inicio');
  } finally { await t.browser.close(); }
}

async function faixas() {
  const t = await sistema({ largura: 1440, altura: 900, escritaSimulada: u => (/ver_como_iniciar/.test(u) ? { body: null } : null), antes: `localStorage.setItem('admin_sessao_original', localStorage.getItem('user'))` }); const p = t.page;
  try {
    confere('Ver como: a faixa com nome, perfil e a volta', /Visualizando o sistema como .+ \(Admin\)/.test((await naVista(p, '.acn-faixa-vercomo')).join()) && await ver(p, '.acn-faixa-vercomo button'), await naVista(p, '.acn-faixa-vercomo'));
    await p.setOfflineMode(true); await p.evaluate(() => window.dispatchEvent(new Event('offline'))); await espera(500); await foto(p, 'faixas');
    confere('sem internet: a faixa vermelha', (await naVista(p, '.acn-conexao-tela')).join().includes('Sem internet neste aparelho.'), await naVista(p, '.acn-conexao-tela'));
    await p.setOfflineMode(false); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await espera(500);
    await p.evaluate(() => { window.dispatchEvent(new ErrorEvent('error', { message: 'erro de prova', filename: location.origin + '/prova.js', error: new Error('erro de prova') })); }); await espera(400); await foto(p, 'erro-inesperado');
    confere('erro inesperado: os botões', (await naVista(p, '.acn-erro-js button')).join() === 'Atualizar,Copiar detalhes para a TI,×', await naVista(p, '.acn-erro-js button'));
    await clicar(p, '.acn-erro-js-fechar'); confere('erro inesperado: fecha', !await ver(p, '.acn-erro-js'));
  } finally { await t.browser.close(); }
  const u = await sistema({ largura: 390, altura: 844, toque: true, usuario: { ...USUARIO_ADMIN, primeiro_acesso: true } });
  try {
    await foto(u.page, 'primeiro-acesso');
    confere('primeiro acesso: aviso, sem Cancelar e sem fechar fora', (await naVista(u.page, '.acn-senha-jan .acn-modal-rodape button')).join() === 'Salvar senha' && (await naVista(u.page, '.acn-senha-jan')).join().includes('defina uma senha pessoal'));
    await u.page.evaluate(() => { const f = document.querySelector('.modal-overlay'); for (const n of ['pointerdown', 'mousedown', 'mouseup', 'click']) f.dispatchEvent(new MouseEvent(n, { bubbles: true })); }); await espera(300);
    confere('primeiro acesso: o clique fora não fecha', await ver(u.page, '.acn-senha-jan'));
  } finally { await u.browser.close(); }
}

const PERFIS = { desktop: [1920, 1080, false], notebook: [1366, 650, false], 'meia-tela': [960, 900, false], 'janela-estreita': [680, 900, false], 'tablet-deitado': [1180, 820, true], tablet: [820, 1180, true], celular: [390, 844, true], 'celular-pequeno': [360, 640, true] };
async function layout(nome) {
  const [largura, altura, toque] = PERFIS[nome]; const t = await sistema({ largura, altura, toque }); const p = t.page;
  // contraste e tamanho do que é da casca, com o menu fechado, aberto e com a busca; claro e escuro
  const medir = () => p.evaluate(() => {
    const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const cor = s => { const m = s.match(/[\d.]+/g).map(Number); return [m.slice(0, 3), m[3] === undefined ? 1 : m[3]]; };
    const fundo = e => { const camadas = []; for (let x = e; x; x = x.parentElement) { const [c, a] = cor(getComputedStyle(x).backgroundColor); if (a > 0) camadas.push([c, a]); if (a === 1) break; } let f = [255, 255, 255]; for (const [c, a] of camadas.reverse()) f = f.map((v, i) => v * (1 - a) + c[i] * a); return f; };
    const ruins = [];
    for (const raiz of document.querySelectorAll('.acn-vn-trilho, .acn-header, .acn-vn-pe, .acn-sidebar')) for (const e of raiz.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(), st = getComputedStyle(e);
      if (!r.width || !r.height || st.visibility === 'hidden') continue;
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) {
        const a = lum(cor(st.color)[0]), b = lum(fundo(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        if (k < 4.5) ruins.push(`contraste ${k.toFixed(1)} «${e.textContent.trim().slice(0, 24)}»`);
        if (parseFloat(st.fontSize) < 11) ruins.push(`letra ${st.fontSize} «${e.textContent.trim().slice(0, 24)}»`);
      }
      if (e.matches('button, .acn-notif') && !e.matches('.acn-busca-limpar') && (r.height < 36 || r.width < 36)) ruins.push(`alvo ${Math.round(r.width)}x${Math.round(r.height)} «${(e.title || e.textContent).trim().slice(0, 24)}»`);
      if (r.right > innerWidth + 1 || r.left < -1) ruins.push(`fora da tela «${(e.textContent || e.className).trim().slice(0, 24)}»`);
    }
    if (document.documentElement.scrollWidth > innerWidth + 1) ruins.push('a página rola para o lado: ' + document.documentElement.scrollWidth);
    return [...new Set(ruins)];
  });
  try {
    for (const escuro of [false, true]) {
      await p.evaluate(e => document.body.classList.toggle('dark', e), escuro); await espera(700);
      const cena = async n => { const r = await medir(); confere(`layout ${nome}${escuro ? ' escuro' : ''}, ${n}`, !r.length, r.slice(0, 6)); await foto(p, `${nome}-${n}${escuro ? '-escuro' : ''}`); };
      await cena('fechado');
      if (largura >= 1024) await clicar(p, '.acn-vn-trilho-grupo', 'Geral'); else await clicar(p, '.acn-hamburger');
      await cena('menu'); await p.keyboard.press('Escape'); await espera(300);
    }
  } finally { await t.browser.close(); }
}

(async () => {
  const partes = { larga, estreita, pessoa, faixas, layout: async () => { const n = Object.keys(PERFIS); for (let i = 0; i < n.length; i += 4) await Promise.all(n.slice(i, i + 4).map(layout)); } };
  const quais = Object.keys(partes).filter(k => !process.env.SO || process.env.SO.split(',').includes(k));
  const r = await Promise.allSettled(quais.map(k => partes[k]()));
  r.forEach((x, i) => { if (x.status === 'rejected') erros.push(`${quais[i]} parou: ${String(x.reason && x.reason.stack || x.reason).slice(0, 300)}`); });
  erros.forEach(e => console.log('FALHOU: ' + e));
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
