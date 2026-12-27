// Fotos do manual de primeiros passos (27/12/2026): o que todo mundo usa. Dados INVENTADOS (os mesmos dos testes do visual novo, com nomes de exemplo),
// toda gravação bloqueada e toda leitura não inventada volta vazia: nada é lido nem gravado no banco, para nenhum dado real entrar numa foto.
//   NODE_PATH=<node_modules com puppeteer-core> BASE=http://localhost:5173/ACN/ node MANUAIS/primeiros-passos/fotos.cjs [parte]
//   partes: inicio, paineis, calendario, demandas, janelas, manuais (sem argumento, todas).
// Saída: public/manuais/primeiros-passos/img (o manual cita "img/NN-nome.jpg").
process.env.SEM_BANCO = '1';
const fs = require('fs');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../../ferramentas/teste_enderecos/lib_enderecos.cjs');
const INICIO = require('../../ferramentas/visual_novo/inicio_dados_inventados.cjs');
const PAINEIS = require('../../ferramentas/visual_novo/paineis_dados_inventados.cjs');
const SOL = require('../../ferramentas/visual_novo/solicitacoes_dados_inventados.cjs');
const SAIDA = process.env.SAIDA || path.join(__dirname, '..', '..', 'public', 'manuais', 'primeiros-passos', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = p => PARTE === 'tudo' || PARTE === p;

// a pessoa das fotos é alguém comum, com algumas telas (não o Admin): é o que a maioria vê
// o e-mail é o dos dados inventados, para as demandas dela aparecerem; ele não é mostrado em nenhuma tela das fotos
const PESSOA = { ...USUARIO_ADMIN, nome: 'Ana Souza', perfil: 'Engenharia', ativo: true, ver_valores: false,
  abas_permitidas: ['dashboard', 'calendario', 'minhas_solicitacoes', 'ajustes', 'manuais', 'engenharia', 'vistorias'] };
const NOMES = [['Demanda de outra pessoa', 'Desenho da base do rádio'], ['Texto comprido '.repeat(20), 'Consegue fazer o suporte até quinta? O cliente vem buscar na sexta.'], ['ZZTESTE', 'Ana Souza'],
  ['Outra no mesmo horário', 'Ligar para o cliente'], ['Fora da grade', 'Revisar o projeto'], ['Já feito', 'Enviar o orçamento'], ['Data sem tela de origem', 'Treinamento interno'], ['Vence o certificado inventado', 'Vence o certificado digital'],
  ['Aviso com tela', 'Os manuais estão na aba Manuais'], ['Aviso com link', 'Inscrições para o treinamento'], ['ANA INVENTADA DE SOUZA', 'ANA DE SOUZA'], ['BRUNO MODELO', 'BRUNO LIMA'], ['CARLA EXEMPLO DA SILVA', 'CARLA DA SILVA'], ['DAVI FICTÍCIO', 'DAVI PEREIRA'], ['ELISA IMAGINÁRIA', 'ELISA COSTA'],
  ['Aniversariantes inventados', 'Aniversariantes do mês'], ['Reunião inventada de resultados', 'Reunião de resultados'], ['Rita Inventada', 'Rita Exemplo'], ['Nina Inventada', 'Nina Exemplo'],
  ['INVENTADO', 'DE EXEMPLO'], ['inventados', 'de exemplo'], ['inventadas', 'de exemplo'], ['inventada', 'de exemplo'], ['inventado', 'de exemplo'], ['Inventada', 'de Exemplo'], ['Inventado', 'de Exemplo'], ['Setor de teste', 'Almoxarifado']];
const trocar = x => {
  if (x && typeof x.bruto === 'string') return { ...x, bruto: x.bruto.replace(/Imagem inventada \d/g, 'Comunicado da empresa') };
  if (!x || x.body === undefined || x.body === null || Buffer.isBuffer(x.body)) return x;
  let s = JSON.stringify(x.body); for (const [de, para] of NOMES) s = s.split(de).join(para);
  return { ...x, body: JSON.parse(s) };
};

// um banco só, juntando o do Início e do Calendário, o dos painéis do cabeçalho e o das demandas
function banco() {
  const i = INICIO.criar(), s = SOL.criar(), paineis = PAINEIS.banco({ usuario: PESSOA, com: ['mencoes', 'avisos', 'analises', 'chat'] });
  const OPS = [{ id: 'op1', opl: 'A1841.2612', cliente_nome: 'Prefeitura de Vale Azul', modelo: 'Creta', status_geral: 'Em Espera PCP', tipo_projeto: 'Viatura', fluxo_entrega: 'adaptacao_matriz', data_chegada_pcp: '2026-12-21T12:00:00Z' }];
  const simular = (url, r) => {
    if (/\/rest\/v1\/oples\?.*opl_norm/.test(url)) return { body: OPS };
    if (/\/rest\/v1\/(mencoes|analise_solicitacoes|analise_setores|chat_salas|chat_mensagens|auth_usuarios|rh_funcionarios_basico|licitacoes\?|crm_oportunidades)/.test(url)) return trocar(paineis(url, r));
    if (/\/rest\/v1\/(demandas_avulsas|demandas_setoriais|pcp_pedidos_compra|analise|frota|demandas_)/.test(url)) return trocar(s.ler(url, r));
    return trocar(i.ler(url, r));
  };
  const gravar = (url, metodo, corpo, cab) => i.escrever(url, metodo, corpo, cab) || s.gravar(url, metodo, corpo, cab);
  return { simular, gravar };
}

async function abrirEm(rota, { largura = 1440, altura = 900, espere, ...o } = {}) {
  const b = banco();
  const t = await abrir({ largura, altura, visaoDosCadastros: 'lista', visaoDoSetor: 'lista', simular: b.simular, escritaSimulada: b.gravar, usuario: PESSOA, ...o }), p = t.page;
  await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  if (espere) await p.waitForSelector(espere, { timeout: 90000 }); await espera(2500);
  return { ...t, p };
}

const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const clicar = async (p, s, t, ms = 700) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) console.log('NÃO ACHEI', s, t || ''); await espera(ms); return ok;
};
const limpar = p => p.evaluate(() => { document.querySelectorAll('.acn-toast, .acn-aviso-flutuante').forEach(e => { e.style.display = 'none'; }); });
const foto = async (p, nome, { el } = {}) => {
  await limpar(p);
  const arq = { path: path.join(SAIDA, nome + '.jpg'), type: 'jpeg', quality: 84 };
  if (el) {
    const todos = await p.$$(el), h = todos[todos.length - 1];
    if (!h) { console.log('SEM ELEMENTO para', nome, el); return; }
    await h.screenshot(arq);
  } else await p.screenshot(arq);
  console.log('foto', nome);
};

const PARTES = {
  async inicio() {
    const t = await abrirEm('inicio', { espere: '.acn-ini' }), p = t.p;
    try {
      await foto(p, '01-inicio');
      await clicar(p, '.acn-vn-trilho-grupo', 'Geral', 800); await foto(p, '02-menu'); await clicar(p, '.acn-vn-trilho-grupo', 'Geral', 600);
      await clicar(p, '.acn-user-btn', '', 700); await foto(p, '03-menu-da-pessoa'); await clicar(p, '.acn-user-btn', '', 500);
      await p.click('.acn-busca input'); await p.keyboard.type('a18'); await espera(2500); await foto(p, '04-busca');
    } finally { await t.browser.close(); }
  },
  async paineis() {
    const t = await abrirEm('inicio', { espere: '.acn-ini' }), p = t.p;
    try {
      await clicar(p, '.acn-ini-contador', '', 500);   // pausa o carrossel, para não sair no meio da passagem
      await clicar(p, '.acn-notif', 'Menções', 1800); await foto(p, '05-mencoes'); await clicar(p, '.acn-gav .acn-fechar', '', 700);
      await clicar(p, '.acn-notif', 'Avisos', 1800);
      if (await p.evaluate(() => [...document.querySelectorAll('.acn-gav button')].some(b => /Datas e avisos de OP/.test(b.innerText)))) await clicar(p, '.acn-gav button', 'Datas e avisos de OP', 1500);
      await foto(p, '06-avisos'); await clicar(p, '.acn-gav .acn-fechar', '', 700);
      await clicar(p, '.acn-notif', 'Análise', 1800); await foto(p, '07-analises'); await clicar(p, '.acn-gav .acn-fechar', '', 700);
      await clicar(p, '.acn-chat-fab', '', 1500); await foto(p, '08-conversas');
    } finally { await t.browser.close(); }
  },
  async calendario() {
    const t = await abrirEm('calendario', { espere: '.acn-calv' }), p = t.p;
    try {
      await foto(p, '09-calendario');
      await p.focus('.acn-cal-dia.hoje'); await p.keyboard.press('Enter'); await espera(1000); await foto(p, '10-calendario-dia');
    } finally { await t.browser.close(); }
  },
  async demandas() {
    const t = await abrirEm('ajustes', { espere: '.acn-sol' }), p = t.p;
    try {
      await clicar(p, '.acn-vn-item-abrir', 'Serralheria', 900); await foto(p, '11-demandas');
      await clicar(p, '.acn-pcp-topo button', 'Nova Demanda', 1500); await foto(p, '12-nova-demanda', { el: '.modal-box' });
    } finally { await t.browser.close(); }
    const u = await abrirEm('minhas-solicitacoes', { espere: '.acn-sol' }), q = u.p;
    try { await clicar(q, '.acn-sol .acn-vn-item-abrir', 'Demanda', 900); await foto(q, '13-minhas-solicitacoes'); } finally { await u.browser.close(); }
  },
  async janelas() {
    const t = await abrirEm('ajustes', { espere: '.acn-sol' }), p = t.p;
    try {
      await clicar(p, '.acn-pcp-topo button', 'Nova Demanda', 1500);
      const campo = await p.$('.modal-box input.acn-input, .modal-box input:not([type])');
      if (campo) { await campo.type('Suporte para a sirene'); } else console.log('SEM CAMPO na Nova Demanda');
      await p.mouse.click(8, 450); await espera(900); await foto(p, '14-sair-sem-salvar');
    } finally { await t.browser.close(); }
  },
  async manuais() {
    const t = await abrirEm('manuais', { espere: '.acn-sol' }), p = t.p;
    try { await foto(p, '15-manuais'); } finally { await t.browser.close(); }
  },
};

(async () => {
  for (const [nome, fn] of Object.entries(PARTES)) {
    if (!quer(nome)) continue;
    console.log('== parte', nome);
    try { await fn(); } catch (e) { console.log('ERRO na parte', nome, e.message.slice(0, 300)); }
  }
})();
