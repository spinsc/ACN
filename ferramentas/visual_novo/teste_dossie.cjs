// Testa o DOSSIÊ DA OP, o DOSSIÊ DO LOTE, a JANELA DO LOTE e a busca de Relatórios no visual novo (etapa 2), com dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_dossie.cjs
//   SO=dossie|lote|painel|busca|permissoes|falhas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos. As partes rodam cinco ao mesmo tempo.
const fs = require('fs'), path = require('path'), os = require('os');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco } = require('./dossie_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 600) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const D = '#dossie-op ', L = '.acn-jlo ', PERG = '.acn-dialogo, [role=alertdialog]';
const visivel = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, visivel);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q); if (e) e.click(); return !!e; }, s, t, visivel);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
const pessoa = (perfil, x) => ({ ...USUARIO_ADMIN, perfil, abas_permitidas: null, ver_valores: true, ...x });
async function abrirOp(numero, { falha, semLigados, ...o } = {}) {
  const t = await entrar({ largura: 1440, altura: 900, simular: banco({ falha, semLigados }), ...o }); await ir(t.page, numero); return { ...t, p: t.page };
}
async function ir(p, numero) {
  await p.goto(BASE + '?n=' + Math.random().toString(36).slice(2) + '#/op/' + numero.replace('/', '%2F'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p);
  await p.waitForSelector('.acn-jop[role=dialog]', { timeout: 40000 }); await espera(1500);
}
const abrirDossie = async p => { await clicar(p, '.acn-jop button', 'Dossiê'); await p.waitForSelector('#dossie-op', { timeout: 30000 }); await espera(1200); };
const abrirLote = async p => { await clicar(p, '.acn-jop button', 'Mais ações da OP', 300); await clicar(p, '.acn-menu [role=menuitem]', 'Abrir o lote'); await p.waitForSelector('#dossie-lote', { timeout: 30000 }); await espera(900); };
/** Onde os PDFs baixados caem; devolve quem espera o próximo. */
async function baixados(p) { const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'vn-pdf-')); const c = await p.createCDPSession(); await c.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: pasta }); return async () => { for (let i = 0; i < 60; i++) { const f = fs.readdirSync(pasta).filter(x => x.endsWith('.pdf')); if (f.length) return { nomes: f, bytes: fs.statSync(path.join(pasta, f[0])).size }; await espera(250); } return { nomes: [] }; }; }

async function dossie() {
  const t = await abrirOp('A9001.2612'), { p } = t;
  try {
    await abrirDossie(p); const s = await texto(p, '#dossie-op');
    confere('nome da janela', (await textos(p, '[role=dialog][aria-label="Dossiê da OP A9001.2612"] h1')).join() === 'Dossiê da OP A9001.2612');
    for (const [n, re] of [
      ['cliente, modelo e placa', /^Prefeitura de Vale Azul · Carro de teste · TST0A00/], ['onde está', /Onde está agora/i], ['progresso', /Progresso — Aguardando PCP 35%/],
      ['pendências', /3 pendência\(s\) em aberto nesta OP Chicotes: Chicote da sirene de teste Engenharia: Conferir a faixa Compras: Silicone/],
      ['identificação', /Situação Em Espera PCP Tipo de projeto Adaptação Fluxo de entrega Adaptação na matriz Quantidade 1 Empresa ACN Responsável comercial Rui Exemplo Entrada [\d/]+ Prazo de entrega [\d/]+ Destino Vale Azul\/SC Chassi 9BTESTE0000000001 NF-e — NFS-e \(serviço\) 78 Valor total R\$ 45\.210,50/],
      ['origem', /Oportunidade \(CRM\) Viaturas de Vale Azul Pedido de venda 9001 Vendedor Rui Exemplo Licitação PE 900\/2026 Órgão Município de Vale Azul Empenho \/ pedido NE 900\/2026 Qtd\. do empenho 4 Data do pedido [\d/]+ Formação de preços Formação de teste v2 \(oficial\)/],
      ['tempos', /Tempo por setor — 9,8 h no total PCP 6,5 h Almoxarifado 3,3 h/i], ['marcos', /Marcos OP criada [\d/, :]+ BOM liberada [\d/, :]+ Kit conferido \(Almox\)/i],
      ['nota fiscal', /Nota fiscal Faltam dados fiscais/i], ['seriais, com copiar', /Seriais dos equipamentos.*BARRA: SN-4471.*copiar/i],
      ['textos', /Atenção Não furar o teto\. Resumo dos serviços Instalar a barra.*Especificações Barra no teto.*Observações comerciais Cliente pediu foto/],
      ['vendido × BOM', /Vendido \(2\).*BOM × separado no kit.*com diferença/], ['pedir compra', /Pedir compra para esta OP Solicitar compra/i], ['terceiros', /Serviços de terceiros desta OP \(1\) Pedir serviço de terceiro.*TS-90001 Plotagem.*Agendado.*R\$ 700,00 Abrir/i],
      ['demandas, com a do texto e a descrição', /Demandas dos setores \(3\).*DS-90 · Chicote da sirene de teste Chicotes Em andamento Lia Exemplo.*Suporte achado pelo texto por menção Serralheria Concluída.*Conferir a faixa Medir as duas laterais/i],
      ['compras com valor', /Compras \(4\).*PC-90001 · Suporte de retrovisor de teste.*Aprovado.*R\$ 320,40/i], ['engenharia', /Engenharia \(1\).*Suporte novo de teste Peça da grade Engenharia Em desenvolvimento/i], ['ajustes', /Ajustes \(1\).*AJ-9 · Parafuso solto/i],
      ['qualidade', /Qualidade \(1\).*Auditoria CQ/i], ['frete', /Frete \(1\).*Frete de teste Logística Em Trânsito Transportes de Teste/i], ['agendamentos', /Agendamentos \(1\).*Manutenção agendada \(manhã\) Trazer a chave/i], ['anexos', /Anexos \(2\).*pedido do cliente\.pdf proposta Comercial/i],
      ['acompanhamento', /Acompanhamento \(1\).*Marina Exemplo · Comercial O cliente confirmou a faixa/i], ['linha do tempo, com de → para', /Linha do tempo \(7 evento\(s\)\).*Comercial · Otávio Exemplo OP aberta\. Aguardando Almox → Em Espera PCP/i]]) confere('dossiê: ' + n, re.test(s), s.slice(Math.max(0, s.search(/demandas dos setores/i)), 9999).slice(0, 560));
    confere('etapa igual não mostra de → para', (s.match(/→/g) || []).length === 1, (s.match(/→/g) || []).length);
    confere('passos no lugar da barra', (await textos(p, D + '.acn-vn-passos li')).length === 7 && !(await textos(p, D + '.acn-ats-prog-trilho')).length);
    const pdf = await baixados(p); await p.evaluate(() => { const b = [...document.querySelectorAll('#dossie-op button')].find(x => /Baixar PDF/.test(x.innerText)); b.click(); b.click(); });
    const r = await pdf(); await espera(800); confere('PDF: um só, com o nome da OP', r.nomes.join() === 'Dossie_A9001.2612.pdf' && r.bytes > 8000, r);
    await clicar(p, D + 'button', 'Solicitar compra', 1500); await foto(p, 'dossie-compra'); confere('Solicitar compra abre por cima', await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return /Solicitar compra/.test(e.closest('.modal-overlay, .acn-opl-overlay, [role=dialog]').innerText) && !e.closest('#dossie-op .acn-vn-cartao'); }));
    await ir(p, 'A9001.2612'); await abrirDossie(p); await clicar(p, D + 'button', 'Pedir serviço de terceiro', 1800); await foto(p, 'dossie-terceiro'); confere('Pedir serviço abre por cima', await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2), j = e.closest('.modal-box, [role=dialog]'); return !!j && !j.matches('.acn-doss-jan'); }));
    await ir(p, 'A9001.2612'); await abrirDossie(p); await p.mouse.click(8, 450); await espera(700); confere('clicar fora fecha só o Dossiê', !(await textos(p, '#dossie-op')).length && (await textos(p, '.acn-jop')).length === 1);
    await abrirDossie(p); await clicar(p, '.acn-doss-jan button', 'Fechar'); confere('o X fecha só o Dossiê', !(await textos(p, '#dossie-op')).length && (await textos(p, '.acn-jop')).length === 1);
    await abrirDossie(p); await clicar(p, D + 'button', 'Abrir o serviço TS-90001', 1500); confere('Abrir leva ao serviço de terceiro', /terceiros/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
    await ir(p, 'A9004.2612'); await abrirDossie(p); const c = await texto(p, '#dossie-op'); confere('cancelada: sem nota fiscal nem pedir serviço', !/Nota fiscal/i.test(c) && !/Pedir serviço de terceiro/.test(c) && /Cancelado/.test(c), c.slice(0, 300));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function vazio() {
  const t = await abrirOp('A9002.2612', { semLigados: true }), { p } = t;
  try {
    await abrirDossie(p); const s = await texto(p, '#dossie-op');
    for (const [n, re] of [['sem origem', /OP criada direto/], ['sem itens', /não tem itens vendidos nem BOM estruturada/], ['sem terceiros', /Nenhum serviço de terceiro pedido/], ['sem histórico', /Sem eventos registrados/]]) confere('vazio: ' + n, re.test(s), s.slice(0, 400));
    confere('vazio: sem botão do lote, sem pendência, sem grupos', !/Dossiê do lote|pendência\(s\)|Demandas dos setores|Marcos \(/i.test(s));
  } finally { await t.browser.close(); }
}

async function lote() {
  const t = await abrirOp('A9005.2612/01'), { p } = t;
  try {
    await abrirDossie(p); confere('unidade: lista as irmãs', /Lote: mais 2 unidade\(s\) — A9005\.2612\/02, A9005\.2612\/03/.test(await texto(p, '#dossie-op')));
    await clicar(p, D + 'button', 'Dossiê do lote (3 unidades)', 1800); confere('Dossiê do lote troca a página, com voltar', (await textos(p, '#dossie-lote h1')).join() === 'Lote A9005.2612' && !(await textos(p, '#dossie-op')).length);
    await clicar(p, '#dossie-lote button', 'voltar à OP'); confere('voltar à OP', (await textos(p, '#dossie-op')).length === 1);
    await ir(p, 'A9005.2612/01'); await abrirLote(p); const s = await texto(p, '#dossie-lote'); await foto(p, 'lote');
    confere('janela do lote: nome, título e botões', (await textos(p, '.acn-opl[role=dialog][aria-label="Lote A9005.2612"] .acn-modal-cab')).join() === 'Lote A9005.2612 Lote de OPs Editar itens do lote Editar dados do lote' || /Editar itens do lote.*Editar dados do lote/.test(await texto(p, L + '.acn-modal-cab')), await texto(p, L + '.acn-modal-cab'));
    for (const [n, re] of [['unidades', /^Prefeitura de Vale Azul · 3 unidade\(s\)/], ['situações', /2 em Em Espera PCP 1 em Aguardando Almox/], ['pendências', /1 pendência\(s\) em aberto no lote Serralheria: Gabarito do lote \(todas \(3\)\)/],
      ['resumo', /Tipo de projeto Adaptação Fluxo de entrega Misto — 2 Adaptação na matriz · 1 Envio de material Unidades 3 Empresa ACN Comercial — Destino Vale Azul\/SC \(\/01, \/03\) · Serra Clara\/PR \(\/02\) Entrada [\d/]+ Prazo [\d/]+ a [\d/]+ Valor total do lote R\$ 3\.000,00 Valor por carro \(médio\) R\$ 1\.000,00/],
      ['itens diferentes', /Unidades \/01, \/03 \(os itens diferem.*Unidades \/02 \(os itens diferem/], ['textos por unidade', /Atenção · \/01 Não furar.*Resumo dos serviços · \/01, \/03 Instalar.*Resumo dos serviços · \/02 Enviar/],
      ['carro a carro', /A9005\.2612\/01 Adaptação na matriz Carro de teste 9BTESTE0000000501 TST5A01 Em Espera PCP PCP.*A9005\.2612\/02 Envio de material Carro de teste envio: sem chassi nem placa Aguardando Almox/], ['demandas do lote', /Demandas dos setores \(1\).*todas \(3\) Gabarito do lote Serralheria Em andamento/i], ['histórico de cada OP', /A9005\.2612\/03 — 1 evento\(s\)/]]) confere('lote: ' + n, re.test(s), s.slice(0, 300));
    await clicar(p, '#dossie-lote summary', 'A9005.2612/01'); confere('o histórico abre', /Marina Exemplo Unidade 1 aberta/.test(await texto(p, '#dossie-lote details[open]')), await texto(p, '#dossie-lote details[open]'));
    const pdf = await baixados(p); await clicar(p, '#dossie-lote button', 'Baixar PDF para imprimir'); const r = await pdf(); confere('PDF do lote', r.nomes.join() === 'Dossie_Lote_A9005.2612.pdf' && r.bytes > 8000, r);
    await clicar(p, '#dossie-lote .acn-ats-link', 'A9005.2612/03', 1800); await foto(p, 'lote-unidade'); confere('a unidade abre por cima do lote', await p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e.closest('[role=dialog]').getAttribute('aria-label') === 'OP A9005.2612/03'; }));
    const jeito = sel => p.evaluate(s => { const j = document.querySelector(s); return ['.acn-opit-leitura th', '.acn-opit-leitura td', '.acn-opit-leitura td.qtd', '.acn-jop-hist', '.acn-jop-hist > li'].map(x => { const e = j.querySelector(x); if (!e) return x; const c = getComputedStyle(e); return [x, c.padding, c.fontSize, c.borderTopWidth, c.backgroundColor, x.endsWith('li') ? c.gridTemplateColumns.split(' ')[0] : ''].join(); }); }, sel);
    const [solta, deDentro] = [await jeito('.acn-jop'), await jeito('.acn-jlo .acn-jop')]; confere('a OP aberta do lote tem o mesmo desenho da aberta direto', solta.join() === deDentro.join(), { solta, deDentro });
    confere('a janela da unidade aberta do lote sai certa', !(await medir(p, '.acn-jlo .acn-jop')).length, await medir(p, '.acn-jlo .acn-jop'));
    await clicar(p, '[aria-label="OP A9005.2612/03"] > .acn-modal-cab button', 'Fechar', 700); confere('fecha só a unidade', (await textos(p, '#dossie-lote')).length === 1);
    await clicar(p, '#dossie-lote .acn-doss-historico input'); await p.mouse.click(8, 450); await espera(700); confere('clicar fora fecha o lote sem perguntar pela opção do PDF', !(await textos(p, '#dossie-lote')).length && !(await textos(p, PERG)).length);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function painel() {
  const t = await abrirOp('A9005.2612/01', { escritaSimulada: () => ({ status: 200, body: [{ id: 'x' }] }) }), { p } = t;
  const P = L + '[data-painel=dados] ', aplicar = () => clicar(p, P + 'button', 'Aplicar nas 3 unidades', 900);
  try {
    await abrirLote(p); await clicar(p, L + 'button', 'Editar itens do lote', 900); let s = await texto(p, L + '[data-painel=itens]'); await foto(p, 'painel-itens');
    confere('itens: título, aviso de que diferem e botões', /por carro, valem para as 3 unidades As unidades têm itens diferentes hoje.*Salvar nas 3 unidades Cancelar/i.test(s), s);
    await clicar(p, L + 'button', 'Salvar nas 3 unidades', 900); confere('itens: pergunta antes, com a lista', /Aplicar estes itens vendidos nas 3 unidades do lote A9005\.2612\?.*1× Sirene de teste/.test(await texto(p, PERG)), await texto(p, PERG));
    await clicar(p, PERG.split(', ').map(x => x + ' button').join(', '), 'Cancelar', 500); confere('itens: Cancelar na pergunta não grava', !t.gravacoes.some(g => /\/oples/.test(g.url)) && (await textos(p, L + '[data-painel=itens]')).length === 1);
    await clicar(p, L + 'button', 'Editar dados do lote', 900); s = await texto(p, P); confere('dados: um painel de cada vez', !(await textos(p, L + '[data-painel=itens]')).length);
    confere('dados: 18 campos, fluxo misto e o de hoje', (await textos(p, P + '.acn-jlo-campos .acn-label')).length === 18 && /fluxos diferentes \(2 Adaptação na matriz · 1 Envio de material\)/.test(s) && await p.evaluate(() => document.querySelector('#lote-destino_cidade').placeholder === 'hoje: varia entre as unidades' && document.querySelector('#lote-valor_total').placeholder === 'hoje: 1000'), s.slice(0, 300));
    await aplicar(); confere('dados: vazio não grava', /Preencha pelo menos um campo/.test(await p.evaluate(() => document.body.innerText)));
    await p.type('#lote-destino_cidade', 'Porto Teste'); await aplicar(); confere('dados: lote misto pede para quem vale', /Escolha em "Frete, destino e valores valem para"/.test(await p.evaluate(() => document.body.innerText)));
    await p.mouse.click(8, 450); await espera(500); confere('dados: clicar fora com algo digitado pergunta', /sem salvar/i.test(await texto(p, PERG)), await texto(p, PERG)); await clicar(p, PERG.split(', ').map(x => x + ' button').join(', '), 'Continuar', 400);
    await p.select('#lote-fluxo-alvo', await p.evaluate(() => [...document.querySelector('#lote-fluxo-alvo').options].find(o => /matriz/.test(o.text)).value)); await aplicar();
    s = await texto(p, PERG); confere('dados: pergunta diz o campo e as unidades', /Aplicar nas 3 unidades do lote.*Cidade de entrega: Porto Teste.*só nas 2 unidades de Adaptação na matriz/.test(s), s);
    await p.evaluate(q => { const b = [...document.querySelectorAll(q)].filter(x => x.getClientRects().length); b[b.length - 1].click(); }, PERG.split(', ').map(x => x + ' button').join(', ')); await espera(2500);
    const g = t.gravacoes.filter(x => x.metodo === 'PATCH' && /\/oples\?/.test(x.url)); confere('dados: grava só a cidade, só nas 2 unidades do fluxo', g.length === 2 && g.every(x => /"destino_cidade":"Porto Teste"/.test(x.corpo) && !/chassi|valor_total/.test(x.corpo)), g.map(x => x.url.slice(-90) + x.corpo));
    if ((await textos(p, P)).length) { await clicar(p, P + 'button', 'Cancelar', 500); } confere('Cancelar fecha o painel', !(await textos(p, P)).length);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function busca() {
  const t = await entrar({ largura: 1440, altura: 900, simular: banco() }), p = t.page, R = '.acn-doss-rel ';
  const procurar = async q => { await p.evaluate(() => { const i = document.querySelector('.acn-doss-busca input'); i.focus(); i.select(); }); await p.keyboard.type(q); await p.keyboard.press('Enter'); await espera(1800); };
  try {
    await p.goto(BASE + '#/relatorios/dossie'); await esperarSistema(p); await p.waitForSelector(R, { timeout: 30000 });
    await procurar('A9005'); await foto(p, 'busca'); const s = await texto(p, R);
    confere('busca: lote inteiro e as OPs', /Dossiê do lote inteiro: A9005\.2612 \(3 unidades\) 3 OPs encontradas — escolha uma: A9005\.2612\/01 — Prefeitura de Vale Azul · Em Espera PCP/.test(s), s);
    await clicar(p, R + 'button', 'Dossiê do lote inteiro', 1800); confere('busca: abre o lote, com título', (await textos(p, '#dossie-lote h1')).join() === 'Lote A9005.2612'); await clicar(p, '#dossie-lote button', 'voltar à OP');
    await clicar(p, R + 'button', 'A9005.2612/02', 1800); confere('busca: abre a OP, com o número', (await textos(p, '#dossie-op h1')).join() === 'A9005.2612/02'); await foto(p, 'busca-op'); await clicar(p, R + 'button', 'voltar à lista'); confere('busca: volta à lista', /escolha uma/.test(await texto(p, R)));
    await procurar('A9001'); confere('busca: uma OP só abre direto', (await textos(p, '#dossie-op h1')).join() === 'A9001.2612' && !/voltar à lista/.test(await texto(p, R)));
    await procurar('ZZZ'); confere('busca: nenhuma', /Nenhuma OP encontrada para "ZZZ"/.test(await texto(p, R)), await texto(p, R));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function permissoes() {
  const t = await abrirOp('A9005.2612/01', { usuario: pessoa('Produção', { ver_valores: false, nome: 'Operador Exemplo', abas_permitidas: ['producao'] }) }), { p } = t;
  try {
    await abrirDossie(p); const s = await texto(p, '#dossie-op'); confere('operador: sem pedir compra, com pedir serviço', !/Pedir compra para esta OP/i.test(s) && /Pedir serviço de terceiro/.test(s));
    await ir(p, 'A9005.2612/01'); await abrirLote(p); const l = await texto(p, L); await foto(p, 'lote-operador');
    confere('operador: não muda o lote nem vê valores', !/Editar itens do lote|Editar dados do lote|Valor total|R\$/.test(l) && !(await textos(p, '#dossie-lote th')).some(x => /valor/i.test(x)), l.slice(0, 300));
  } finally { await t.browser.close(); }
}

async function falhas() {
  let t = await abrirOp('A9001.2612', { falha: /\/(logs_movimentacao_opl|demandas_setoriais|oples_valores|crm_oportunidades_basico)\?/ });
  try {
    await abrirDossie(t.p); const s = await texto(t.p, '#dossie-op'); await foto(t.p, 'falhas');
    for (const [n, re] of [['diz o que não leu e que pode estar incompleto', /Não foi possível ler: .*valor da OP.*histórico.*pode estar incompleto.*Tentar de novo/], ['valor', /Valor total não lido/], ['histórico', /Não foi possível ler o histórico agora/]]) confere('falhas: ' + n, re.test(s), s.slice(0, 500));
  } finally { await t.browser.close(); }
  t = await abrirOp('A9005.2612/01', { falha: /\/(demandas_avulsas|oples_valores)\?/ });
  try {
    await abrirLote(t.p); const s = await texto(t.p, '#dossie-lote'); confere('falhas do lote: o que não leu, em quais, e o valor', /Não foi possível ler: .*demandas gerais \(todas \(3\)\).*Tentar de novo/.test(s) && /Valor total do lote não lido/.test(s), s.slice(0, 500));
  } finally { await t.browser.close(); }
}

const TAMANHOS = [['computador', 1440, 900, false], ['notebook', 1180, 720, false], ['tablet-deitado', 1180, 820, true], ['tablet', 820, 1180, true], ['celular', 390, 844, true], ['celular-pequeno', 360, 640, true]];
const layout = Object.fromEntries(TAMANHOS.map(([nome, largura, altura, toque]) => ['layout-' + nome, async () => {
  const t = await abrirOp('A9001.2612', { largura, altura, toque }), { p } = t;
  const temas = async (sel, rot) => { for (const tema of ['claro', 'escuro']) { await p.evaluate(e => document.body.classList.toggle('dark', e), tema === 'escuro'); await espera(700); const r = await medir(p, sel); confere(`${rot} ${nome} ${tema}`, !r.length, r); await foto(p, `${rot}-${nome}-${tema}`); } await p.evaluate(() => document.body.classList.remove('dark')); };
  try {
    await abrirDossie(p); await temas('.acn-doss-jan', 'dossie');
    if (FOTOS && /^(celular|tablet)$/.test(nome)) { const v = p.viewport(), h = await p.evaluate(() => document.querySelector('.acn-doss-jan > .acn-modal-corpo').scrollHeight + 200); await p.setViewport({ ...v, height: Math.min(7000, h) }); await espera(400); await foto(p, 'dossie-inteiro-' + nome); await p.setViewport(v); }
    await ir(p, 'A9005.2612/01'); await abrirLote(p); await clicar(p, L + 'button', 'Editar dados do lote', 700); await temas('.acn-jlo', 'lote');
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { dossie, vazio, lote, painel, busca, permissoes, falhas, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
