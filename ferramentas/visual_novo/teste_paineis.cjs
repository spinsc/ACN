// Testa os PAINÉIS DA CASCA (etapa 1b: Menções, Avisos, Análises, avisos de Compras, chat, recados e alertas de contato) com dados INVENTADOS e gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_paineis.cjs
//   SO=mencoes|avisos|analises|compras|chat|recados|contatos|falhas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos.
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid, EU, SALAS } = require('./paineis_dados_inventados.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 400) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
async function sistema(o = {}, tela = 'marketing') {
  const t = await entrar({ largura: 1440, altura: 900, escritaSimulada: (url, metodo) => (metodo === 'PATCH' || metodo === 'DELETE' ? { body: [{ id: 'ok' }] } : null), ...o, simular: o.simular || banco(o.dados) });
  if (o.apressar) await t.page.evaluateOnNewDocument(() => { const real = window.setInterval; window.setInterval = (f, ms, ...a) => real(f, ms >= 30000 ? 1200 : ms, ...a); });
  if (o.lidoAte) await t.page.evaluateOnNewDocument((eu, salas) => { for (const [sala, quando] of Object.entries(salas)) if (!localStorage.getItem('acn_lr_' + eu + '_' + sala)) localStorage.setItem('acn_lr_' + eu + '_' + sala, quando); }, EU, o.lidoAte);
  await t.page.goto(BASE + '#/' + tela, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(2500);
  return t;
}
const VISIVEL = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => e.innerText.replace(/\s+/g, ' ').trim()), s, VISIVEL);
const ver = async (p, s) => (await textos(p, s)).length > 0;
const clicar = async (p, s, texto) => {
  const ok = await p.evaluate((x, t, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !t || (b.innerText.trim() || b.title || '').startsWith(t) || b.title === t); if (e) e.click(); return !!e; }, s, texto, VISIVEL);
  if (!ok) throw new Error(`não achei ${s} ${texto || ''}`); await espera(350);
};
const fora = async p => { await p.mouse.click(12, 500); await espera(400); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
const hash = p => p.evaluate(() => location.hash);
const avisou = async (p, re) => { for (let i = 0; i < 60; i++) { if ((await lerAlertas(p)).some(x => re.test(x))) return true; await espera(250); } return false; };   // a tela de destino só é baixada agora: espera, não chuta
const gravou = (t, parte, corpo) => t.gravacoes.some(g => g.url.includes(parte) && (!corpo || corpo.test(g.corpo || g.url)));
const cartao = (p, texto) => p.evaluate(t => { document.querySelectorAll('[data-prova]').forEach(e => e.removeAttribute('data-prova')); const c = [...document.querySelectorAll('.acn-men-card, .acn-avo-item, .acn-ain-sol, .acn-flx-alerta')].find(e => e.innerText.includes(t)); if (c) c.setAttribute('data-prova', ''); return !!c; }, texto);
const abrirPainel = (p, nome) => clicar(p, '.acn-notif', nome).then(() => espera(700));

/** o banco de mentira aceita a resposta gravada no histórico do card */
const ACEITA_RESPOSTA = { escritaSimulada: (url, metodo) => (metodo === 'POST' && /crm_historico/.test(url) ? { status: 201, body: [] } : ['PATCH', 'DELETE'].includes(metodo) ? { body: [{ id: 'ok' }] } : null) };
async function mencoes() {
  const t = await sistema(ACEITA_RESPOSTA), p = t.page, L = '.acn-gav-lista ';
  try {
    confere('Menções: o número no cabeçalho', (await textos(p, '.acn-notif'))[0] === 'Menções 4', await textos(p, '.acn-notif'));
    await abrirPainel(p, 'Menções'); await foto(p, 'mencoes');
    confere('Menções: título e total pendente', /4 pendente\(s\) — ainda não resolvida\(s\)/.test((await textos(p, '.acn-gav-cab')).join()), await textos(p, '.acn-gav-cab'));
    confere('Menções: quatro cartões, novas e lida', (await textos(p, '.acn-men-card')).length === 4 && (await textos(p, '.acn-men-card.nova')).length === 3 && (await textos(p, '.acn-men-card.lida')).length === 1);
    const setores = await p.evaluate(() => [...document.querySelectorAll('.acn-gav-sel option')].map(o => o.textContent));
    confere('Menções: filtro com os 17 setores', setores.length === 18 && setores[0] === 'Todos os setores', setores);
    await cartao(p, 'Vale Azul');
    const c1 = (await textos(p, '[data-prova]')).join();
    confere('Menções: quem, o quê, campo, trecho e ações', /por Marina Exemplo/.test(c1) && /CRM/.test(c1) && /campo: andamento/.test(c1) && /antecipar a entrega/.test(c1), c1);
    confere('Menções: os botões da menção nova', (await textos(p, '[data-prova] button')).join() === 'CRM,Marcar lida,Responder,Marcar como resolvida', await textos(p, '[data-prova] button'));
    await cartao(p, 'Suporte da sirene'); confere('Menções: trecho cortado em 200 letras', (await textos(p, '[data-prova] .acn-men-trecho'))[0].endsWith('…'));
    await cartao(p, 'Serra Clara'); confere('Menções: viagem não tem resposta; lida mostra o selo', !(await textos(p, '[data-prova] button')).includes('Responder') && /Lida/.test((await textos(p, '[data-prova]')).join()));
    await cartao(p, 'PC-90001'); confere('Menções: sem registro ligado, a descrição não é link', !await ver(p, '[data-prova] .link') && await ver(p, '[data-prova] .acn-men-desc'));
    // responder: o texto de cada uma fica guardado
    await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder');
    confere('Menções: Enviar começa desligado', await p.evaluate(() => document.querySelector('.acn-men-resposta button').disabled));
    await p.type('.acn-men-resposta textarea', 'Confirmo'); await foto(p, 'mencoes-resposta');
    await fora(p); confere('Menções: clicar fora com resposta escrita pergunta', await ver(p, '.acn-dialogo-saida'));
    await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    await cartao(p, 'Suporte'); await clicar(p, '[data-prova] button', 'Responder'); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder');
    confere('Menções: trocar de cartão não perde o que se escreveu', await p.evaluate(() => document.querySelector('.acn-men-resposta textarea').value) === 'Confirmo');
    await clicar(p, '.acn-men-resposta button', 'Enviar resposta'); await espera(500);
    confere('Menções: a resposta vai à tela de origem', gravou(t, '/crm_historico', /Confirmo/)); await p.evaluate(() => sessionStorage.removeItem('__alertas'));
    await clicar(p, '[data-prova] button', 'Marcar lida'); confere('Menções: marcar lida grava', gravou(t, '/mencoes', /"lida":true/));
    await cartao(p, 'Suporte'); await clicar(p, '[data-prova] button', 'Marcar como resolvida'); confere('Menções: resolver grava', gravou(t, '/mencoes?id=eq.' + uuid(2), /"resolvida":true/));
    await clicar(p, '.acn-gav-massa button', 'Marcar todas como resolvidas'); confere('Menções: resolver todas grava só as da pessoa', t.gravacoes.some(g => g.url.includes('mencionado_id=eq.' + EU) && /"resolvida":true/.test(g.corpo)));
    await clicar(p, '.acn-gav-massa button', 'Todas lidas'); confere('Menções: todas lidas grava', t.gravacoes.some(g => g.url.includes('lida=eq.false') && /"lida":true/.test(g.corpo)));
    await clicar(p, '.acn-gav-filtros button', 'Resolvidas'); await espera(400);
    confere('Menções: resolvidas, com quem resolveu e Reabrir', /Resolvida por ZZTESTE/.test((await textos(p, L)).join()) && (await textos(p, L + 'button')).includes('Reabrir'), await textos(p, L + 'button'));
    await clicar(p, L + 'button', 'Reabrir'); confere('Menções: reabrir grava', gravou(t, '/mencoes', /"resolvida":false/));
    await clicar(p, '.acn-gav-filtros button', 'Todas'); await espera(400); confere('Menções: todas', (await textos(p, '.acn-men-card')).length === 5 && /5 menção\(ões\) exibida/.test((await textos(p, '.acn-gav-rodape')).join()));
    await p.select('.acn-gav-sel', 'rh'); await espera(500); confere('Menções: setor sem menção diz a frase do filtro', /Nenhuma menção registrada/.test((await textos(p, L)).join()));
    await clicar(p, '.acn-gav .acn-fechar'); await abrirPainel(p, 'Menções'); await p.select('.acn-gav-sel', 'rh'); await espera(500);
    await fora(p); confere('Menções: clicar fora fecha; só ter filtrado não pergunta', !await ver(p, '.acn-gav') && !await ver(p, '.acn-dialogo-saida'));
    await abrirPainel(p, 'Menções'); await p.evaluate(() => [...document.querySelectorAll('.acn-men-desc.link')].find(e => e.innerText.includes('Suporte')).focus()); await p.keyboard.press('Enter'); await espera(900);
    confere('Menções: a descrição abre pelo teclado; a demanda abre por cima e o painel fecha', await avisou(p, /abrir a demanda: não a encontrei/) && !await ver(p, '.acn-gav-mencao'), await lerAlertas(p));
    await abrirPainel(p, 'Menções'); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'CRM'); await espera(900);
    confere('Menções: o botão da aba leva ao card no CRM', await avisou(p, /card.*não o encontrei/) && !await ver(p, '.acn-gav'), await lerAlertas(p));
    confere('Menções: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function avisos() {
  const t = await sistema(), p = t.page;
  try {
    await abrirPainel(p, 'Avisos'); await foto(p, 'avisos');
    confere('Avisos: contagem', /2 data\(s\) para cuidar · 2 aviso\(s\) de andamento das OPs/.test((await textos(p, '.acn-gav-sub')).join()), await textos(p, '.acn-gav-sub'));
    confere('Avisos: as duas partes', (await textos(p, '.acn-gav-lista h3')).map(x => x.toLowerCase()).join() === 'datas para cuidar,andamento das ops', await textos(p, '.acn-gav-lista h3'));
    confere('Avisos: a situação de cada data', (await textos(p, '.acn-avo-item .acn-selo')).join() === 'Data vencida,Vence hoje', await textos(p, '.acn-avo-item .acn-selo'));
    confere('Avisos: ações em massa', (await textos(p, '.acn-gav-massa button')).join() === 'Já cuidei de todas,Limpar avisos de OP');
    await cartao(p, 'PC-90002'); confere('Avisos: Já cuidei e Abrir', (await textos(p, '[data-prova] button')).join() === 'Já cuidei,Abrir');
    await clicar(p, '[data-prova] button', 'Já cuidei'); confere('Avisos: Já cuidei grava', gravou(t, '/mencoes', /"resolvida":true/));
    await cartao(p, 'A9001.2612'); confere('Avisos: por quem', /por Sistema/.test((await textos(p, '[data-prova]')).join())); await clicar(p, '[data-prova] button', 'Limpar este aviso'); confere('Avisos: limpar um apaga só ele', t.gravacoes.some(g => g.metodo === 'DELETE' && g.url.includes('id=eq.' + uuid(21))));
    await cartao(p, 'A9002.2612'); await clicar(p, '[data-prova] button', 'Abrir OP'); confere('Avisos: OP que não existe avisa', (await lerAlertas(p)).some(x => /não foi encontrada/.test(x)));
    await clicar(p, '.acn-gav-massa button', 'Limpar avisos de OP'); confere('Avisos: limpar todos pergunta', /Limpar os \d avisos de OP/.test(await p.evaluate(() => document.body.innerText)));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button, .acn-dialogo-fundo button')].find(b => /Cancelar|Não/.test(b.innerText)).click()); await espera(300);
    await clicar(p, '.acn-gav .acn-fechar'); confere('Avisos: o X fecha', !await ver(p, '.acn-gav'));
    await abrirPainel(p, 'Avisos'); await cartao(p, 'PC-90002'); await clicar(p, '[data-prova] .acn-avo-abrir'); await espera(900); confere('Avisos: Abrir leva à compra e fecha', await avisou(p, /abrir o pedido de compra: não o encontrei/) && !await ver(p, '.acn-gav'), await lerAlertas(p));
    confere('Avisos: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
  // a janela da OP abre por cima do painel, e fechar volta ao painel
  const OP = { id: uuid(521), opl: 'A9001.2612', cliente_nome: 'Prefeitura de Vale Azul', status_geral: 'Em Producao', tipo_projeto: 'Viatura', fluxo_entrega: 'adaptacao_matriz' }, base = banco();
  const u = await sistema({ simular: (url, r) => (/\/oples\?.*id=eq/.test(url) ? { body: /pgrst\.object/.test(String(r.headers().accept || '')) ? OP : [OP] } : base(url, r)) }), q = u.page;
  try {
    await abrirPainel(q, 'Avisos'); await cartao(q, 'A9001.2612'); await clicar(q, '[data-prova] button', 'Abrir OP'); await espera(2500); await foto(q, 'avisos-op');
    confere('Avisos: a janela da OP fica por cima do painel', await q.evaluate(() => { const j = document.querySelector('.acn-avo-sobre'), e = document.elementFromPoint(innerWidth / 2, 120); return !!j && !!e && j.contains(e); }));
  } finally { await u.browser.close(); }
}

async function analises() {
  const t = await sistema(), p = t.page;
  try {
    await abrirPainel(p, 'Análise'); await foto(p, 'analises');
    confere('Análises: total aguardando', /1 solicitação\(ões\) aguardando análise/.test((await textos(p, '.acn-gav-sub')).join()));
    const c = (await textos(p, '.acn-ain-sol')).join();
    confere('Análises: origem, número, situação, título e quem pediu', /CRM #9001/.test(c) && /1 pendente\(s\)/.test(c) && /4 viaturas/.test(c) && /por Marina Exemplo/.test(c), c);
    confere('Análises: o pendente com observação e Concluir; o concluído com Reabrir e parecer', (await textos(p, '.acn-ain-setor')).length === 2 && await ver(p, '.acn-ain-obs textarea') && (await textos(p, '.acn-ain-setor.feito')).join().includes('chicote de sempre') && (await textos(p, '.acn-ain-reabrir')).length === 1);
    confere('Análises: abrir no CRM e cancelar', (await textos(p, '.acn-ain-sol-acoes button')).join() === 'Abrir no CRM,Cancelar', await textos(p, '.acn-ain-sol-acoes button'));
    await clicar(p, '.acn-ain-sol-tit'); confere('Análises: recolher', !await ver(p, '.acn-ain-setor')); await clicar(p, '.acn-ain-sol-tit'); confere('Análises: abrir de novo', await ver(p, '.acn-ain-setor'));
    await p.type('.acn-ain-obs textarea', 'Viável'); await clicar(p, '.acn-ain-obs button', 'Concluir este setor'); confere('Análises: concluir pergunta', /Concluir a análise do setor Engenharia/.test(await p.evaluate(() => document.body.innerText)));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button, .acn-dialogo-fundo button')].find(b => !/Cancelar|Não/.test(b.innerText) && b.innerText.trim()).click()); await espera(700);
    confere('Análises: concluir grava a observação', gravou(t, '/analise_setores', /Viável/), t.gravacoes.map(g => g.url.slice(-60)));
    await clicar(p, '.acn-ain-reabrir'); confere('Análises: reabrir o parecer de outra pessoa pergunta', /Reabrir apaga o parecer de/.test((await textos(p, '.acn-dialogo')).join())); await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); await espera(700); confere('Análises: reabrir grava', t.gravacoes.some(g => g.url.includes('id=eq.' + uuid(43))));
    await clicar(p, '.acn-gav-filtros button', 'Todas'); await espera(500); confere('Análises: a cancelada diz quem, quando e por quê', /Cancelada por Marina Exemplo em .+ — o edital foi suspenso/.test((await textos(p, '.acn-ain-canc')).join()), await textos(p, '.acn-ain-canc'));
    await clicar(p, '.acn-gav-filtros button', 'Concluídas'); await espera(500); confere('Análises: concluídas vazias', /Nenhuma análise concluída ainda/.test((await textos(p, '.acn-gav-lista')).join()));
    await clicar(p, '.acn-gav-filtros button', 'Pendentes'); await espera(500); await p.select('.acn-gav-sel', 'Telecom'); await espera(300); confere('Análises: filtro de setor', /Nenhuma análise de Téc\. Telecom aqui/.test((await textos(p, '.acn-gav-lista')).join()), await textos(p, '.acn-gav-lista'));
    await p.select('.acn-gav-sel', 'todos'); await clicar(p, '.acn-ain-sol-acoes button', 'Abrir no CRM'); await espera(900); confere('Análises: abrir no CRM procura o card e fecha', await avisou(p, /não o encontrei/) && !await ver(p, '.acn-gav'), await lerAlertas(p));
    confere('Análises: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
  // operador da Engenharia: só o setor dele, sem cancelar a solicitação de outra pessoa
  const usuario = { ...USUARIO_ADMIN, perfil: 'Engenharia', abas_permitidas: ['engenharia', 'marketing'] };
  const u = await sistema({ usuario, dados: { usuario } }), q = u.page;
  try {
    await abrirPainel(q, 'Análise'); await foto(q, 'analises-operador');
    confere('Análises, operador: só o setor dele', (await textos(q, '.acn-ain-setor-nome')).join() === 'Téc. Engenharia', await textos(q, '.acn-ain-setor-nome'));
    confere('Análises, operador: sem Cancelar', !(await textos(q, '.acn-ain-sol-acoes button')).includes('Cancelar'));
    await clicar(q, '.acn-gav .acn-fechar'); await abrirPainel(q, 'Menções'); confere('Menções, operador: sem filtro de setor com uma aba só', !await ver(q, '.acn-gav-sel'));
  } finally { await u.browser.close(); }
}

async function compras() {
  const usuario = { ...USUARIO_ADMIN, perfil: 'Almoxarifado', abas_permitidas: ['almoxarifado', 'compras', 'marketing'] };
  const t = await sistema({ usuario, dados: { usuario }, escritaSimulada: (url, metodo) => (metodo === 'POST' && /pcp_pedidos_compra_historico/.test(url) ? { status: 201, body: [{ id: 'h1' }] } : ['PATCH', 'DELETE'].includes(metodo) ? { body: [{ id: 'ok' }] } : null) }), p = t.page;
  try {
    await abrirPainel(p, 'Avisos'); await foto(p, 'compras-avisos');
    confere('Compras: o Almoxarifado vê a entrega atrasada, não a parada', /1 requisição\(ões\) precisam de resposta/.test((await textos(p, '.acn-gav-sub')).join()) && (await textos(p, '.acn-flx-alerta.entrega')).length === 1 && !await ver(p, '.acn-flx-alerta.parada'), await textos(p, '.acn-gav-sub'));
    const c = (await textos(p, '.acn-flx-alerta')).join(); confere('Compras: número, atraso, material, quem pediu, prazo e fornecedor', /PC-90052/.test(c) && /Entrega atrasada · 6 d/.test(c) && /Sirene 100 W/.test(c) && /Solicitado por Marina Exemplo/.test(c) && /Prazo:.*Fornecedor Exemplo/.test(c), c);
    confere('Compras: os dois atalhos', (await textos(p, '.acn-gav-massa button')).join() === 'Datas e avisos de OP (4),Abrir Compras', await textos(p, '.acn-gav-massa button'));
    await clicar(p, '.acn-flx-alerta button', 'Registrar posição'); confere('Compras: posição vazia avisa', (await lerAlertas(p)).some(x => /Informe a posição da entrega/.test(x)));
    await p.type('.acn-flx-alerta textarea', 'Chega amanhã'); await clicar(p, '.acn-flx-alerta button', 'Registrar posição'); await espera(500); confere('Compras: a posição vai ao histórico', gravou(t, '/pcp_pedidos_compra_historico', /Chega amanhã/));
    await clicar(p, '.acn-gav-massa button', 'Datas e avisos de OP'); await espera(700); confere('Compras: o atalho troca para os Avisos', (await textos(p, '.acn-gav-tit')).join() === 'Avisos', await textos(p, '.acn-gav-tit'));
    await clicar(p, '.acn-gav .acn-fechar'); await abrirPainel(p, 'Avisos'); await clicar(p, '.acn-gav-massa button', 'Abrir Compras'); await espera(700); confere('Compras: Abrir Compras', (await hash(p)).startsWith('#/compras') && !await ver(p, '.acn-gav'), await hash(p));
  } finally { await t.browser.close(); }
  const comprador = { ...USUARIO_ADMIN, perfil: 'Compras', abas_permitidas: ['compras', 'marketing'] };
  const u = await sistema({ usuario: comprador, dados: { usuario: comprador } }), q = u.page;
  try {
    await foto(q, 'compras-paradas');
    confere('Compras: a janela das paradas aparece sozinha', /1 requisição\(ões\) de compra parada\(s\)/.test((await textos(q, '.acn-vn-janela')).join()), await textos(q, '.acn-vn-janela'));
    confere('Compras: sem X nem Cancelar', !await ver(q, '.acn-vn-janela .acn-fechar') && (await textos(q, '.acn-vn-janela button')).join() === 'Registrar motivo', await textos(q, '.acn-vn-janela button'));
    await fora(q); confere('Compras: o clique fora não fecha', await ver(q, '.acn-vn-janela'));
    await q.type('.acn-vn-janela textarea', 'Aguardando preço'); await fora(q); confere('Compras: nem com texto, e o texto fica', await q.evaluate(() => document.querySelector('.acn-vn-janela textarea')?.value) === 'Aguardando preço' && !await ver(q, '.acn-dialogo-saida'));
    await clicar(q, '.acn-vn-janela button', 'Registrar motivo'); await espera(400); confere('Compras: o motivo vai ao histórico', gravou(u, '/pcp_pedidos_compra_historico', /Aguardando preço/));
  } finally { await u.browser.close(); }
}

/** 27/12/2026: depois de enviar a resposta não há mais o que perder; com outra resposta ainda escrita, a pergunta continua. */
async function mencoesEnviada() {
  const t = await sistema(ACEITA_RESPOSTA), p = t.page, aberto = () => ver(p, '.acn-gav-lista');
  try {
    await abrirPainel(p, 'Menções'); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Confirmo');
    await cartao(p, 'Suporte'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Outra ainda por enviar');
    await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder'); await clicar(p, '.acn-men-resposta button', 'Enviar resposta'); await espera(700);
    await fora(p); confere('Menções: outra resposta por enviar ainda pergunta', await ver(p, '.acn-dialogo-saida')); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    await cartao(p, 'Suporte'); if (!await ver(p, '.acn-men-resposta')) await clicar(p, '[data-prova] button', 'Responder'); confere('Menções: a enviada foi gravada e a outra continua escrita', gravou(t, '/crm_historico', /Confirmo/) && await p.$eval('.acn-men-resposta textarea', e => e.value) === 'Outra ainda por enviar');
    await p.click('.acn-men-resposta textarea'); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); await espera(300); await fora(p); confere('Menções: com uma enviada e a outra apagada, clicar fora fecha sem perguntar', !await ver(p, '.acn-dialogo-saida') && !await aberto());
    confere('Menções enviada: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

/** Achado da revisão: resolver uma menção com resposta por enviar levava o cartão embora e o painel seguia perguntando sem nada à vista. */
async function mencoesResolvida() {
  const t = await sistema(), p = t.page, resolveu = () => t.gravacoes.filter(g => g.url.includes(uuid(2)) && /"resolvida":true/.test(g.corpo || '')).length;
  try {
    await abrirPainel(p, 'Menções'); await cartao(p, 'Suporte'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Ia responder'); await clicar(p, '[data-prova] button', 'Marcar como resolvida');
    confere('Menções: resolver com resposta escrita pergunta antes', /resposta escrita e não enviada/.test((await textos(p, '.acn-dialogo')).join()) && !resolveu(), await textos(p, '.acn-dialogo'));
    await clicar(p, '.acn-dialogo button', 'Cancelar'); confere('Menções: desistir mantém o texto', !resolveu() && await p.$eval('.acn-men-resposta textarea', e => e.value) === 'Ia responder');
    await clicar(p, '[data-prova] button', 'Marcar como resolvida'); await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); await espera(900); confere('Menções: confirmar resolve', resolveu() > 0);
    await fora(p); confere('Menções: resolvida, clicar fora fecha sem perguntar', !await ver(p, '.acn-dialogo-saida') && !await ver(p, '.acn-gav-lista'));
  } finally { await t.browser.close(); }
}

/** 27/12/2026: responder resolve todas as menções do mesmo registro; a resposta escrita em outra delas sumia sem aviso e o painel seguia perguntando. */
async function mencoesIrmas() {
  let escondida = false; const base = banco(), t = await sistema({ ...ACEITA_RESPOSTA, simular: (u, r) => { const x = base(u, r); return /\/mencoes\?/.test(u) && Array.isArray(x?.body) ? { ...x, body: [...x.body, { ...x.body.find(m => m.id === uuid(1)), id: uuid(95), contexto_descricao: 'Segunda do mesmo card', aba_destino: 'compras' }].filter(m => m.contexto && !(escondida && m.id === uuid(95))) } : x; } }), p = t.page;
  try {
    await abrirPainel(p, 'Menções'); await cartao(p, 'Segunda do mesmo'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Rascunho esquecido');
    escondida = true; await p.select('.acn-gav-sel select, select.acn-gav-sel', 'crm'); await espera(900); confere('Menções do mesmo registro: o filtro esconde a outra', !(await textos(p, '.acn-men-card')).some(x => /Segunda do mesmo/.test(x)), await textos(p, '.acn-men-card'));
    await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Resposta certa'); await clicar(p, '.acn-men-resposta button', 'Enviar resposta');
    confere('Menções do mesmo registro: pergunta antes de descartar a outra', /resolve também as outras menções deste mesmo registro, e uma delas tem resposta escrita/.test((await textos(p, '.acn-dialogo')).join()) && !gravou(t, '/crm_historico', /Resposta certa/), await textos(p, '.acn-dialogo'));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); await espera(1000); confere('Menções do mesmo registro: envia', gravou(t, '/crm_historico', /Resposta certa/) && !gravou(t, '/crm_historico', /Rascunho/));
    await fora(p); confere('Menções do mesmo registro: depois não há mais o que perder', !await ver(p, '.acn-dialogo-saida') && !await ver(p, '.acn-gav-lista'));
  } finally { await t.browser.close(); }
}

/** 27/12/2026: o ✕ e a ida ao registro fechavam o painel com a resposta escrita dentro. */
async function mencoesSair() {
  let segurar = false; const t = await sistema({ escritaSimulada: (url, metodo) => { const r = ACEITA_RESPOSTA.escritaSimulada(url, metodo); return segurar && metodo === 'POST' && /crm_historico/.test(url) ? new Promise(ok => setTimeout(() => ok(r), 2500)) : r; } }), p = t.page, dialogo = async () => (await textos(p, '.acn-dialogo')).join(), nao = () => clicar(p, '.acn-dialogo button.secundario');
  try {
    await abrirPainel(p, 'Menções'); await clicar(p, '.acn-gav .acn-fechar'); confere('Menções, sair: sem resposta escrita o ✕ fecha direto', !await ver(p, '.acn-gav') && !await dialogo());
    await abrirPainel(p, 'Menções'); await cartao(p, 'Suporte'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Quase pronta');
    await clicar(p, '.acn-gav .acn-fechar'); confere('Menções, sair: o ✕ pergunta', /uma resposta escrita e não enviada.*descartar/.test(await dialogo()), await dialogo()); await nao(); confere('Menções, sair: desistir mantém o painel e o texto', await ver(p, '.acn-gav-mencao') && await p.evaluate(() => document.querySelector('.acn-men-resposta textarea').value) === 'Quase pronta');
    const antes = await hash(p); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'CRM'); confere('Menções, sair: ir ao registro pergunta', /descartar/.test(await dialogo()) && await hash(p) === antes && !gravou(t, '/mencoes', /"lida":true/), [await dialogo(), await hash(p)]); await nao();
    await p.evaluate(() => [...document.querySelectorAll('.acn-men-desc.link')].find(e => e.innerText.includes('Suporte')).click()); await espera(400); confere('Menções, sair: abrir por cima também', /descartar/.test(await dialogo()), await dialogo()); await nao();
    await fora(p); const n = await p.evaluate(() => document.querySelectorAll('.acn-dialogo').length); confere('Menções, sair: clicar fora pergunta uma vez só', n === 1, n); await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(b => /sem salvar|descartar/i.test(b.innerText)).click()); await espera(700); confere('Menções, sair: e fecha', !await ver(p, '.acn-gav') && !await dialogo(), await dialogo());
    await abrirPainel(p, 'Menções'); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Indo');
    segurar = true; await clicar(p, '.acn-men-resposta button', 'Enviar resposta'); await clicar(p, '.acn-gav .acn-fechar'); confere('Menções, sair: com a resposta indo, diz isso em vez de falar em descartar', /ainda está sendo enviada/.test(await dialogo()) && !/descartar/.test(await dialogo()), await dialogo()); await nao(); confere('Menções, sair: e esperar mantém o painel', await ver(p, '.acn-gav-mencao') && !await dialogo()); await espera(3500); segurar = false; confere('Menções, sair: e ela foi', gravou(t, '/crm_historico', /Indo/)); await clicar(p, '.acn-gav .acn-fechar'); confere('Menções, sair: enviada, o ✕ fecha direto', !await ver(p, '.acn-gav') && !await dialogo(), await dialogo());
    await abrirPainel(p, 'Menções'); await cartao(p, 'Vale Azul'); await clicar(p, '[data-prova] button', 'Responder'); await p.type('.acn-men-resposta textarea', 'Outra'); await clicar(p, '[data-prova] button', 'CRM'); await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); confere('Menções, sair: confirmar leva ao registro', await avisou(p, /abrir o card: não o encontrei/) && !await ver(p, '.acn-gav-mencao'), [await dialogo(), await lerAlertas(p)]);
  } finally { await t.browser.close(); }
}

/** Análises e avisos de Compras que guardam o que a tela grava. v.recusar = o banco recusa; v.demora = ms até responder a uma gravação. */
function vivos(usuario) {
  const base = banco({ usuario }), ler = u => JSON.parse(JSON.stringify(base(u, null).body)), v = { sols: ler('/analise_solicitacoes?'), pedidos: ler('/pcp_pedidos_compra?status_compra=in.'), recusar: false, demora: 0 };
  Object.assign(v.sols[0].analise_setores[1], { analisado_por: 'ZZTESTE' });   // o parecer dos Chicotes é da própria pessoa: ela pode editar
  const adiar = (r, ms) => (ms ? new Promise(ok => setTimeout(() => ok(r), ms)) : r);
  const depois = r => (v.demora ? new Promise(ok => setTimeout(() => ok(r), v.demora)) : r);
  return { v, usuario, ...(usuario ? { usuario } : {}), simular: (u, r) => {
    if (/\/analise_solicitacoes\?/.test(u)) { const st = (u.match(/status=eq\.(\w+)/) || [])[1], so = (u.match(/[?&]id=eq\.([\w-]+)/) || [])[1]; return adiar({ body: v.sols.filter(s => (!st || s.status === st) && (!so || s.id === so)) }, st ? 0 : v.lenta); }
    if (/\/analise_setores\?/.test(u)) { const sol = (u.match(/solicitacao_id=eq\.([\w-]+)/) || [])[1], so = (u.match(/[?&]id=eq\.([\w-]+)/) || [])[1]; return { body: v.sols.filter(s => !sol || s.id === sol).flatMap(s => s.analise_setores).filter(s => !so || s.id === so) }; }
    if (/\/pcp_pedidos_compra\?/.test(u) && /status_compra=in\./.test(u)) return { body: v.pedidos };
    return base(u, r);
  }, escritaSimulada: (url, metodo, corpo) => {
    if (v.recusar) return { status: 500, body: { message: 'recusado de propósito' } };
    const filtros = [...new URL(url).searchParams].filter(([k]) => !['select', 'order', 'columns'].includes(k)), serve = x => filtros.every(([k, f]) => { const [, op, val] = f.match(/^(\w+)\.(.*)$/); return op === 'eq' ? String(x[k]) === val : op === 'neq' ? String(x[k]) !== val : op === 'is' ? x[k] == null : true; });
    if (metodo === 'PATCH' && /analise_(setores|solicitacoes)/.test(url)) { const l = (/analise_setores/.test(url) ? v.sols.flatMap(s => s.analise_setores) : v.sols).filter(serve); l.forEach(x => Object.assign(x, JSON.parse(corpo))); if (v.perderResposta) { v.perderResposta = false; return { status: 500, body: { message: 'a resposta se perdeu' } }; } return depois({ body: l }); }
    if (metodo === 'POST' && /pcp_pedidos_compra_historico/.test(url)) { v.pedidos = []; return depois({ status: 201, body: [{ id: 'h1' }] }); }   // respondida, a requisição sai dos avisos
    return metodo === 'POST' ? { status: 201, body: [] } : { body: [{ id: 'ok' }] };
  } };
}
/** 27/12/2026: o ✕ e o "Abrir no CRM" fechavam o painel Análises com a observação ou o parecer escrito dentro; e, gravada a observação, o clique fora dizia que ela não tinha sido gravada. */
async function analisesSair() {
  const o = vivos(), { v } = o, t = await sistema(o), p = t.page, OBS = '.acn-ain-obs textarea', ED = '.acn-ana-edicao textarea', X = '.acn-gav .acn-fechar';
  const dialogo = async () => (await textos(p, '.acn-dialogo')).join(), nao = () => clicar(p, '.acn-dialogo button.secundario'), sim = async (ms = 700) => { await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); await espera(ms); }, valor = s => p.evaluate(x => document.querySelector(x)?.value, s), digitar = async (s, x) => { await p.click(s); await p.keyboard.down('Control'); await p.keyboard.press('End'); await p.keyboard.up('Control'); await p.keyboard.type(x); };
  try {
    await abrirPainel(p, 'Análise'); await clicar(p, X); confere('Análises, sair: sem nada escrito o ✕ fecha direto', !await ver(p, '.acn-gav') && !await dialogo());
    await abrirPainel(p, 'Análise'); await p.type(OBS, 'Viável com ressalva'); await clicar(p, X); confere('Análises, sair: o ✕ pergunta', /Há um texto escrito e não gravado.*descartar/.test(await dialogo()), await dialogo()); await nao(); confere('Análises, sair: desistir mantém o texto', await valor(OBS) === 'Viável com ressalva');
    const antes = await hash(p); await clicar(p, '.acn-ain-sol-acoes button', 'Abrir no CRM'); confere('Análises, sair: abrir no CRM pergunta', /descartar/.test(await dialogo()) && await hash(p) === antes, await dialogo()); await nao();
    await clicar(p, '.acn-ain-sol-tit'); await clicar(p, X); confere('Análises, sair: recolhida, ainda pergunta', /descartar/.test(await dialogo()), await dialogo()); await nao(); await clicar(p, '.acn-ain-sol-tit'); confere('Análises, sair: recolher não perde o texto', await valor(OBS) === 'Viável com ressalva');
    // o parecer em edição
    await clicar(p, '.acn-ain-setor.feito button', 'Editar parecer'); await clicar(p, X); confere('Análises, sair: abrir a edição sem mudar nada não conta', /Há um texto escrito/.test(await dialogo()), await dialogo()); await nao();
    await digitar(ED, ' Revisto.'); await clicar(p, '.acn-gav-filtros button', 'Todas'); await espera(500); confere('Análises, sair: trocar o filtro não perde o parecer em edição', /Revisto\.$/.test(await valor(ED) || ''), await valor(ED)); await clicar(p, X); confere('Análises, sair: conta os dois textos', /Há 2 textos escritos/.test(await dialogo()), await dialogo()); await nao();
    await clicar(p, '.acn-ana-edicao button', 'Salvar'); await espera(500); confere('Análises, sair: o parecer grava', v.sols[0].analise_setores[1].notas.endsWith('Revisto.') && !await ver(p, ED)); await clicar(p, X); confere('Análises, sair: gravado o parecer, só a observação conta', /Há um texto escrito/.test(await dialogo()), await dialogo()); await nao();
    await fora(p); confere('Análises, sair: clicar fora pergunta uma vez só', await p.evaluate(() => document.querySelectorAll('.acn-dialogo').length) === 1); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    // recusada pelo banco: o texto fica
    v.recusar = true; await p.evaluate(() => sessionStorage.removeItem('__alertas')); await clicar(p, '.acn-ain-obs button', 'Concluir este setor'); await sim(900); confere('Análises: concluir recusado avisa e o texto fica', await avisou(p, /Não foi possível concluir a análise/) && await valor(OBS) === 'Viável com ressalva', [await lerAlertas(p), await valor(OBS)]); await clicar(p, X); confere('Análises: e o ✕ ainda pergunta', /descartar/.test(await dialogo()), await dialogo()); await nao(); v.recusar = false;
    // outra pessoa concluiu antes
    const eng = v.sols[0].analise_setores[0]; Object.assign(eng, { status: 'analisado', analisado_por: 'Lia Exemplo', notas: 'da Lia' }); await clicar(p, '.acn-ain-obs button', 'Concluir este setor'); await sim(900); confere('Análises: não passa por cima do parecer de outra pessoa, e devolve o texto no aviso', eng.notas === 'da Lia' && await avisou(p, /Lia Exemplo já concluiu esta análise[^]*Viável com ressalva/), [eng, await lerAlertas(p)]);
    // a caixa saiu da tela: o texto fica à vista. Reabrir o parecer de outra pessoa pergunta, e não o põe na boca de quem reabriu
    confere('Análises: sem a caixa, o texto fica numa faixa', /saiu da lista antes[^]*Viável com ressalva/.test((await textos(p, '.acn-gav .acn-faixa')).join()), await textos(p, '.acn-gav .acn-faixa'));
    await clicar(p, '.acn-ain-reabrir'); confere('Análises: reabrir o parecer de outra pessoa pergunta', /apaga o parecer de Lia Exemplo/.test(await dialogo()) && eng.status === 'analisado', await dialogo()); await sim(900); confere('Análises: reaberta, a caixa volta só com o que a pessoa escreveu', eng.status === 'pendente' && await valor(OBS) === 'Viável com ressalva' && !/saiu da lista/.test((await textos(p, '.acn-gav')).join()), [eng.status, await valor(OBS)]);
    // em andamento e, depois, gravado
    v.demora = 2500; await clicar(p, '.acn-ain-obs button', 'Concluir este setor'); await sim(300); await clicar(p, X); confere('Análises, sair: gravando, diz isso', /ainda está sendo gravado/.test(await dialogo()) && !/descartar/.test(await dialogo()), await dialogo()); await nao(); await espera(6500); v.demora = 0;
    confere('Análises: gravou', eng.status === 'analisado' && /Viável com ressalva/.test(eng.notas), eng); await fora(p); confere('Análises: gravada, o clique fora fecha sem perguntar', !await dialogo() && !await ver(p, '.acn-gav'), await dialogo());
    await abrirPainel(p, 'Análise'); await clicar(p, '.acn-gav-filtros button', 'Todas'); await espera(500); await clicar(p, '.acn-ain-setor.feito button', 'Editar parecer'); await digitar(ED, ' x'); await clicar(p, X); await sim(); confere('Análises, sair: confirmar fecha', !await ver(p, '.acn-gav') && !await dialogo(), await dialogo());
    confere('Análises, sair: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}
/** 27/12/2026 (revisão): outra pessoa mexe na análise enquanto o painel está aberto com texto escrito. O texto nunca fica escondido, nem volta por cima do que foi gravado depois. */
async function analisesMudou() {
  const o = vivos(), { v } = o, t = await sistema(o), p = t.page, ED = '.acn-ana-edicao textarea', X = '.acn-gav .acn-fechar', [eng, chi] = v.sols[0].analise_setores;
  const dialogo = async () => (await textos(p, '.acn-dialogo')).join(), nao = () => clicar(p, '.acn-dialogo button.secundario'), sim = async (ms = 900) => { await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].pop().click()); await espera(ms); };
  const caixas = () => p.evaluate(() => [...document.querySelectorAll('.acn-ain-obs textarea')].map(x => x.value)), atualizar = async () => { await clicar(p, '.acn-gav button', 'Atualizar'); await espera(600); }, faixas = async () => (await textos(p, '.acn-gav .acn-faixa')).join();
  const digitar = async (s, x) => { await p.click(s); await p.keyboard.down('Control'); await p.keyboard.press('End'); await p.keyboard.up('Control'); await p.keyboard.type(x); };
  try {
    // o parecer em edição e outra pessoa reabre: o texto passa para a caixa da observação
    await abrirPainel(p, 'Análise'); await clicar(p, '.acn-gav-filtros button', 'Todas'); await espera(500); await clicar(p, '.acn-ain-setor.feito button', 'Editar parecer'); await digitar(ED, ' Revisto.');
    await digitar('.acn-ain-obs textarea', 'Da Engenharia'); await fora(p); const s = (await textos(p, '.acn-dialogo-saida button')).join(); confere('Análises, mudou: dois textos, o clique fora não oferece "Salvar e fechar"', s.length > 0 && !/Salvar/.test(s), s); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    Object.assign(chi, { status: 'pendente', notas: null, analisado_por: null, analisado_em: null }); await atualizar(); confere('Análises, mudou: reaberta por outra pessoa, a edição vai para a caixa', !await ver(p, ED) && (await caixas()).some(x => /Revisto\.$/.test(x)) && (await caixas()).includes('Da Engenharia'), await caixas());
    await clicar(p, X); confere('Análises, mudou: e conta uma vez só cada texto', /Há 2 textos/.test(await dialogo()), await dialogo()); await nao();
    // a gravação valeu, mas a resposta se perdeu: tentar de novo reconhece o que é dela e fecha a solicitação
    await p.evaluate(() => [...document.querySelectorAll('.acn-ain-obs button')].pop().click()); await espera(300); await sim(); confere('Análises, mudou: concluído, a edição velha não volta', chi.status === 'analisado' && !await ver(p, ED) && (await caixas()).length === 1, [chi, await caixas()]);
    v.perderResposta = true; await clicar(p, '.acn-ain-obs button', 'Concluir este setor'); await sim(1200); confere('Análises, mudou: gravou e a resposta se perdeu: o banco confirma, sem aviso falso, e a solicitação fecha', eng.status === 'analisado' && v.sols[0].status === 'finalizada' && !await avisou(p, /Não foi possível/) && !await faixas(), [eng, v.sols[0].status, await lerAlertas(p)]);
    // reabrir pelas Concluídas: a lista vai para onde a caixa está
    await clicar(p, '.acn-gav-filtros button', 'Todas'); await clicar(p, '.acn-gav-filtros button', 'Concluídas'); await espera(600); v.demora = 500; const r = await p.evaluate(() => { const b = [...document.querySelectorAll('.acn-ain-setor.feito')].pop().querySelector('.acn-ain-reabrir'); b.scrollIntoView({ block: 'center' }); const c = b.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2]; }); await espera(300); await p.mouse.click(...r); await espera(60); await p.mouse.click(...r); await espera(3000); v.demora = 0;
    confere('Análises, mudou: dois cliques em Reabrir não avisam à toa', !await avisou(p, /Não foi possível/), await lerAlertas(p)); confere('Análises, mudou: reabrir pelas Concluídas mostra a caixa com o parecer', chi.status === 'pendente' && (await caixas()).some(x => /Revisto\.$/.test(x)), [chi.status, await caixas()]);
    // o parecer mudou depois de a tela ser lida: não reabre
    Object.assign(eng, { analisado_por: 'ZZTESTE', notas: 'versão nova', notas_editado_em: '2026-12-27T12:00:00+00:00' }); await clicar(p, '.acn-ain-reabrir'); await espera(900); if (await dialogo()) await sim(); confere('Análises, mudou: parecer que mudou não é apagado às cegas', eng.status === 'analisado' && eng.notas === 'versão nova' && await avisou(p, /o parecer mudou depois/), [eng, await lerAlertas(p)]);
    // a resposta atrasada de um filtro não cai sob o outro
    v.lenta = 1200; await clicar(p, '.acn-gav-filtros button', 'Todas'); await clicar(p, '.acn-gav-filtros button', 'Concluídas'); await espera(2200); v.lenta = 0; confere('Análises, mudou: a leitura atrasada de Todas não aparece em Concluídas', !(await textos(p, '.acn-ain-setor')).length, await textos(p, '.acn-ain-setor')); await clicar(p, '.acn-gav-filtros button', 'Pendentes'); await espera(500);
    // cancelada por outra pessoa: o texto fica à vista, e o ✕ pergunta por ele
    v.sols[0].status = 'cancelada'; chi.status = 'cancelado'; await atualizar(); confere('Análises, mudou: cancelada, o texto fica na faixa', !(await caixas()).length && /Revisto\./.test(await faixas()), [await caixas(), await faixas()]); await foto(p, 'analises-sem-caixa');
    await clicar(p, X); confere('Análises, mudou: o ✕ pergunta', /Há um texto escrito/.test(await dialogo()), await dialogo()); await nao();
    await clicar(p, '.acn-gav .acn-faixa button', 'Descartar'); await sim(); confere('Análises, mudou: descartar tira a faixa', !await faixas(), await faixas()); await clicar(p, X); confere('Análises, mudou: e o ✕ fecha sem perguntar', !await ver(p, '.acn-gav') && !await dialogo(), await dialogo());
    confere('Análises, mudou: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}
/** 27/12/2026: o mesmo nos Avisos de Compras: a posição da entrega sumia no ✕ e nos dois atalhos. */
async function comprasSair() {
  const usuario = { ...USUARIO_ADMIN, perfil: 'Almoxarifado', abas_permitidas: ['almoxarifado', 'compras', 'marketing'] }, o = vivos(usuario), { v } = o, t = await sistema(o), p = t.page, CX = '.acn-flx-alerta textarea', X = '.acn-gav .acn-fechar';
  const dialogo = async () => (await textos(p, '.acn-dialogo')).join(), nao = () => clicar(p, '.acn-dialogo button.secundario'), pergunta = async (nome, fazer) => { await fazer(); const d = await dialogo(); confere('Compras, sair: ' + nome, /Há um texto escrito e não gravado.*descartar/.test(d) && (await textos(p, '.acn-gav-tit')).join() === 'Avisos de Compras', d); await nao(); };
  try {
    await abrirPainel(p, 'Avisos'); await clicar(p, X); confere('Compras, sair: sem nada escrito o ✕ fecha direto', !await ver(p, '.acn-gav') && !await dialogo()); await abrirPainel(p, 'Avisos'); await p.type(CX, 'Chega amanhã');
    await pergunta('o ✕ pergunta', () => clicar(p, X)); await pergunta('Datas e avisos de OP pergunta', () => clicar(p, '.acn-gav-massa button', 'Datas e avisos de OP')); await pergunta('Abrir Compras pergunta', () => clicar(p, '.acn-gav-massa button', 'Abrir Compras'));
    confere('Compras, sair: desistir mantém o texto', await p.evaluate(s => document.querySelector(s).value, CX) === 'Chega amanhã'); await fora(p); confere('Compras, sair: clicar fora pergunta uma vez só', await p.evaluate(() => document.querySelectorAll('.acn-dialogo').length) === 1); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    v.recusar = true; await clicar(p, '.acn-flx-alerta button', 'Registrar posição'); await espera(600); confere('Compras: recusada, avisa e o texto fica', await avisou(p, /Não foi possível registrar/) && await p.evaluate(s => document.querySelector(s).value, CX) === 'Chega amanhã'); v.recusar = false;
    v.demora = 2000; await clicar(p, '.acn-flx-alerta button', 'Registrar posição'); await clicar(p, X); confere('Compras, sair: gravando, diz isso', /ainda está sendo gravado/.test(await dialogo()), await dialogo()); await nao(); await espera(3500); v.demora = 0;
    confere('Compras: registrada, a requisição sai da lista', !await ver(p, '.acn-flx-alerta') && gravou(t, '/pcp_pedidos_compra_historico', /Chega amanhã/), await textos(p, '.acn-flx-alerta')); await fora(p); confere('Compras: registrada, o clique fora fecha sem perguntar', !await dialogo() && !await ver(p, '.acn-gav'), await dialogo());
    confere('Compras, sair: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

/** 27/12/2026: a conversa que chegou com a pessoa fora conta como não lida; no primeiro uso do chat neste navegador, o histórico não. */
async function chatNovas() {
  const numero = p => p.$eval('.acn-chat-fab', e => e.getAttribute('aria-label'));
  let t = await sistema({ lidoAte: { [SALAS[0].id]: new Date().toISOString() } });
  try { confere('Chat: conversa nova conta ao entrar', /\(1 não lidas\)/.test(await numero(t.page)), await numero(t.page)); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(2500); confere('Chat: e continua contando depois de atualizar a página', /\(1 não lidas\)/.test(await numero(t.page)), await numero(t.page)); } finally { await t.browser.close(); }
  // lida e respondida em outro computador: a marca é de cada navegador, mas quem respondeu já leu
  const comResposta = banco(); t = await sistema({ lidoAte: { [SALAS[0].id]: new Date().toISOString() }, simular: (u, r) => { const x = comResposta(u, r); return /\/chat_mensagens\?/.test(u) && !/sala_id=eq/.test(u) ? { ...x, body: [{ ...x.body[0], id: uuid(96), sala_id: SALAS[1].id, remetente_id: EU, remetente_nome: 'ZZTESTE', texto: 'Respondi do outro', criado_em: new Date().toISOString() }, ...x.body] } : x; } });
  try { confere('Chat: conversa respondida em outro computador não conta', !/não lidas/.test(await numero(t.page)), await numero(t.page)); } finally { await t.browser.close(); }
  // primeiro uso do chat com a primeira leitura recusada: o histórico continua não virando "não lida"
  let fim = 0; const outro = banco(); t = await sistema({ apressar: true, simular: (u, r) => (/\/chat_salas\?/.test(u) && Date.now() < (fim ||= Date.now() + 1000) ? { status: 500, body: { message: 'falhou' } } : outro(u, r)) });
  try { await espera(3000); confere('Chat: primeiro uso com a primeira leitura recusada', !/não lidas/.test(await numero(t.page)), await numero(t.page)); } finally { await t.browser.close(); }
  t = await sistema(); try { confere('Chat: no primeiro uso o histórico não vira não lida', !/não lidas/.test(await numero(t.page)), await numero(t.page)); } finally { await t.browser.close(); }
  // a primeira leitura das conversas falha e volta depois: conta, sem o aviso de "mensagem nova"
  let ate = 0; const base = banco(); t = await sistema({ apressar: true, lidoAte: { [SALAS[0].id]: ONTEM, [SALAS[1].id]: ONTEM }, simular: (u, r) => (/\/chat_salas\?/.test(u) && Date.now() < (ate ||= Date.now() + 1000) ? { status: 500, body: { message: 'falhou' } } : base(u, r)) });
  try { await espera(4500); confere('Chat: volta da falha com o número certo e sem alarme', /\(\d+ não lidas\)/.test(await numero(t.page)) && !(await textos(t.page, '.acn-chat-toast, [class*="chat-toast"], [class*="chat-aviso"]')).length, [await numero(t.page), await textos(t.page, '[class*="chat"]')]); } finally { await t.browser.close(); }
}

/** 27/12/2026: o selo de não lidas e a prévia saem na primeira leitura, e não só na de 30 segundos depois. */
const ONTEM = new Date(Date.now() - 864e5).toISOString();
async function chatAoEntrar() {
  const t = await sistema({ lidoAte: { [SALAS[0].id]: ONTEM, [SALAS[1].id]: ONTEM } }), p = t.page;
  try {
    confere('Chat: o selo de não lidas logo ao entrar', /\(\d+ não lidas\)/.test(await p.$eval('.acn-chat-fab', e => e.getAttribute('aria-label'))), await p.$eval('.acn-chat-fab', e => e.getAttribute('aria-label')));
    confere('Chat: sem aviso de "mensagem nova" para o que já estava lá', !/o carro chegou|Segue o arquivo/.test((await textos(p, '.acn-aviso, .acn-toast')).join()), await textos(p, '.acn-aviso, .acn-toast'));
    await clicar(p, '.acn-chat-fab'); const l = await textos(p, '.acn-chat-linha'); confere('Chat: a prévia já está escrita', l.length === 2 && /Você: Anexo: foto\.pdf/.test(l.join()) && /o carro chegou\. 1$/.test(l.find(x => /Equipe/.test(x))), l);
    confere('Chat ao entrar: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function chat() {
  const t = await sistema({ escritaSimulada: (url, metodo, corpo) => (metodo === 'POST' && /chat_mensagens/.test(url) ? { body: { ...JSON.parse(corpo)[0], id: uuid(799), criado_em: new Date().toISOString() } } : metodo === 'POST' && /chat_salas/.test(url) ? { body: { ...JSON.parse(corpo)[0], id: uuid(699), criado_em: new Date().toISOString() } } : metodo === 'PATCH' && /chat_salas/.test(url) ? { body: { ...SALAS[1], ...JSON.parse(corpo) } } : ['PATCH', 'DELETE'].includes(metodo) ? { body: {} } : null) }), p = t.page;
  try {
    confere('Chat: o botão do canto', await ver(p, '.acn-chat-fab') && !await ver(p, '.acn-chat-painel'));
    await clicar(p, '.acn-chat-fab'); await clicar(p, '.acn-chat-linha-abrir'); await espera(600); await clicar(p, '.acn-chat-cab-voltar'); await foto(p, 'chat-lista');
    confere('Chat: conversas por atividade, com hora e prévia', (await textos(p, '.acn-chat-linha')).length === 2 && /Marina Exemplo.*Você: Anexo: foto\.pdf/.test((await textos(p, '.acn-chat-linha'))[0]) && /Equipe Produção.*o carro chegou/.test((await textos(p, '.acn-chat-linha'))[1]), await textos(p, '.acn-chat-linha'));
    confere('Chat: nova conversa sem quem já tem conversa nem quem está de férias', (await textos(p, '.acn-chat-pessoa')).join() === 'O Otávio Exemplo Compras,L Lia Exemplo PCP,R Rui Exemplo SAC', await textos(p, '.acn-chat-pessoa'));
    await p.type('.acn-chat-busca input', 'zzz'); await espera(200); confere('Chat: busca sem resultado', /Nenhum usuário encontrado/.test((await textos(p, '.acn-chat-rolagem')).join()));
    const limpar = async () => { await p.focus('.acn-chat-busca input'); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.press('Backspace'); };
    await limpar(); await p.type('.acn-chat-busca input', 'producao'); await espera(200); confere('Chat: busca sem acento', (await textos(p, '.acn-chat-linha')).length === 1);
    await clicar(p, '.acn-chat-busca .acn-vn-busca-limpar'); confere('Chat: limpar a busca', (await textos(p, '.acn-chat-linha')).length === 2 && !await ver(p, '.acn-vn-busca-limpar'));
    confere('Chat: aberto, não conta como janela (o "/" e o Esc das telas de baixo continuam valendo)', !await p.evaluate(() => !!document.querySelector('[role="dialog"], [role="alertdialog"]')));
    await clicar(p, '.acn-chat-cab .acn-chat-som'); confere('Chat: silenciar fica guardado', await p.evaluate(() => localStorage.getItem('acn_chat_muted')) === '1' && await ver(p, '.acn-chat-som[title="Ativar som"]'));
    await clicar(p, '.acn-chat-lixeira', 'Apagar conversa'); confere('Chat: apagar pergunta na linha', /Apagar esta conversa e todas as mensagens\? Sim Não/.test((await textos(p, '.acn-chat-confirma')).join()), await textos(p, '.acn-chat-confirma')); await foto(p, 'chat-confirma');
    await clicar(p, '.acn-chat-confirma button', 'Não'); await clicar(p, '.acn-chat-lixeira', 'Sair do grupo'); confere('Chat: no grupo, a pergunta é de sair', /Sair deste grupo\?/.test((await textos(p, '.acn-chat-confirma')).join())); await clicar(p, '.acn-chat-confirma button', 'Não');

    await clicar(p, '.acn-chat-linha-abrir', undefined); await espera(700); await foto(p, 'chat-conversa');
    const m = (await textos(p, '.acn-chat-msgs')).join();
    confere('Chat: mensagens, processo, anexo e apagada', /Recebi, obrigado/.test(m) && /Licitação 90\/2026 — Serra Clara Abrir/.test(m) && /lista de material\.pdf/.test(m) && /Esta mensagem foi apagada/.test(m), m);
    confere('Chat: as minhas à direita', (await textos(p, '.acn-chat-m[data-proprio]')).length === 3);
    confere('Chat: link no texto', await ver(p, '.acn-chat-balao a[href^="https://exemplo"]'));
    confere('Chat: Apagar só nas minhas, e Apagar só o anexo na que tem anexo e texto', (await textos(p, '.acn-chat-m:not([data-proprio]) .acn-chat-apagar')).length === 0 && (await textos(p, '.acn-chat-apagar')).join() === 'Apagar,Apagar,Apagar,Apagar só o anexo', await textos(p, '.acn-chat-apagar'));
    confere('Chat: Baixar nos arquivos', (await p.$$('.acn-chat-msgs .acn-arq-baixar')).length === 2);
    confere('Chat: Enviar desligado sem texto', await p.evaluate(() => document.querySelector('.acn-chat-enviar').disabled));
    await p.type('.acn-chat-msg-in', 'Tudo certo'); await p.keyboard.press('Enter'); await espera(500); confere('Chat: Enter envia e limpa a caixa', gravou(t, '/chat_mensagens', /Tudo certo/) && await p.evaluate(() => document.querySelector('.acn-chat-msg-in').value) === '' && /Tudo certo/.test((await textos(p, '.acn-chat-msgs')).join()));
    await clicar(p, '.acn-chat-apagar', 'Apagar'); confere('Chat: apagar pergunta', /Apagar esta mensagem para todos/.test(await p.evaluate(() => document.body.innerText)));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button, .acn-dialogo-fundo button')].find(b => /Cancelar|Não/.test(b.innerText)).click()); await espera(300);
    await clicar(p, '.acn-chat-entrada button', 'Compartilhar'); await p.type('.acn-vn-janela input', 'vi'); await espera(700); await foto(p, 'chat-compartilhar');
    confere('Chat: compartilhar acha licitação e card', (await textos(p, '.acn-vn-janela .acn-chat-pessoa')).join() === 'Licitação 90/2026 — Viaturas de Serra Clara,CRM Viaturas de Vale Azul', await textos(p, '.acn-vn-janela .acn-chat-pessoa'));
    await clicar(p, '.acn-vn-janela .acn-chat-pessoa', 'CRM'); await espera(500); confere('Chat: escolher envia o processo e fecha', gravou(t, '/chat_mensagens', /"ref_contexto":"crm"/) && !await ver(p, '.acn-vn-janela'));
    await clicar(p, '.acn-chat-cab-voltar'); confere('Chat: voltar à lista', await ver(p, '.acn-chat-lista'));

    await clicar(p, '.acn-chat-linha-abrir'); await espera(300); await clicar(p, '.acn-chat-cab-voltar'); await p.evaluate(() => [...document.querySelectorAll('.acn-chat-linha-abrir')].find(e => e.innerText.includes('Equipe')).click()); await espera(500);
    confere('Chat: quantos no grupo', /3 participantes/.test((await textos(p, '.acn-chat-cab')).join())); await clicar(p, '.acn-chat-cab-info'); await foto(p, 'chat-grupo');
    confere('Chat: o grupo, com quem criou e o admin', /Criado por ZZTESTE/.test((await textos(p, '.acn-vn-janela')).join()) && /ZZTESTE · admin/.test((await textos(p, '.acn-vn-janela')).join()));
    confere('Chat: remover só os outros', (await p.$$('.acn-vn-janela .acn-chat-membro button')).length === 2);
    await p.type('.acn-chat-info-add input', 'rui'); await espera(200); await clicar(p, '.acn-chat-info-add .acn-chat-pessoa'); await espera(400); confere('Chat: adicionar grava', gravou(t, '/chat_salas', /Rui Exemplo/));
    await clicar(p, '.acn-vn-janela button', 'Sair do grupo'); confere('Chat: sair do grupo pergunta', /Sair do grupo "/.test(await p.evaluate(() => document.body.innerText)));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button, .acn-dialogo-fundo button')].find(b => /Cancelar|Não/.test(b.innerText)).click()); await espera(300);
    if (await ver(p, '.acn-vn-janela')) await clicar(p, '.acn-vn-janela .acn-modal-rodape button', 'Fechar');
    if (await ver(p, '.acn-chat-cab-voltar')) await clicar(p, '.acn-chat-cab-voltar');

    await clicar(p, '.acn-chat-cab-novo'); confere('Chat: Criar Grupo começa desligado', await p.evaluate(() => document.querySelector('.acn-vn-janela .acn-modal-rodape button').disabled));
    await p.type('#acn-chat-grupo-nome', 'Grupo de prova'); await clicar(p, '.acn-vn-janela label.acn-chat-membro'); await foto(p, 'chat-novo-grupo');
    confere('Chat: conta os participantes', /participantes \(1 selecionado\)/i.test((await textos(p, '.acn-vn-janela h3')).join()), await textos(p, '.acn-vn-janela h3'));
    await fora(p); confere('Chat: clicar fora com o grupo começado pergunta', await ver(p, '.acn-dialogo-saida')); await clicar(p, '.acn-dialogo-saida button', 'Continuar');
    await clicar(p, '.acn-vn-janela button', 'Criar Grupo'); await espera(600); confere('Chat: criar o grupo grava e abre a conversa', gravou(t, '/chat_salas', /Grupo de prova/) && await ver(p, '.acn-chat-msg-in'));
    await clicar(p, '.acn-chat-cab-x'); confere('Chat: fechar', !await ver(p, '.acn-chat-painel') && await ver(p, '.acn-chat-fab'));
    confere('Chat: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function recados() {
  const t = await sistema(), p = t.page;
  try {
    confere('Recados: começa minimizado, com a conta e a cor do mais grave', (await textos(p, '.acn-avs-pino')).join() === '3' && await ver(p, '.acn-avs-pino[data-crit=alta].aviso-pulse'), await textos(p, '.acn-avs-pino'));
    await clicar(p, '.acn-avs-pino'); await espera(300); await foto(p, 'recados');
    const itens = await textos(p, '.acn-avs-item'); confere('Recados: o grave primeiro, com de quem, gravidade, autor e validade', itens.length === 3 && /Parada programada.*Diretoria.*Alta.*ZZTESTE.*Permanente/.test(itens[0]) && /Média.*Até \d/.test(itens[1]), itens);
    confere('Recados: Editar e Excluir só no que é da pessoa', (await textos(p, '.acn-avs-item button')).join() === 'Editar,Excluir,Editar,Excluir', await textos(p, '.acn-avs-item button'));
    const antes = await p.evaluate(() => { const r = document.querySelector('.acn-avs-cab').getBoundingClientRect(); return [r.x, r.y]; });
    await p.mouse.move(antes[0] + 60, antes[1] + 20); await p.mouse.down(); await p.mouse.move(antes[0] - 140, antes[1] - 40, { steps: 5 }); await p.mouse.up(); await espera(200);
    const depois = await p.evaluate(() => document.querySelector('.acn-avs-cab').getBoundingClientRect().x); confere('Recados: arrastar move o quadro', Math.abs(depois - (antes[0] - 200)) < 4, [antes, depois]);
    await clicar(p, '.acn-avs-mais'); confere('Recados: formulário novo, Publicar desligado', /Novo aviso/i.test((await textos(p, '.acn-avs-form')).join()) && await p.evaluate(() => document.querySelector('.acn-avs-publicar').disabled));
    await p.type('.acn-avs-campos input', 'Prova'); await p.type('.acn-avs-campos textarea', 'Texto'); await foto(p, 'recados-form');
    confere('Recados: permanente esconde a validade', await ver(p, '.acn-avs-campos input[type=datetime-local]')); await clicar(p, '.acn-avs-perm input'); confere('Recados: validade some', !await ver(p, '.acn-avs-campos input[type=datetime-local]'));
    await clicar(p, '.acn-avs-min'); confere('Recados: minimizar com texto pergunta', /Descartar o aviso que você começou a escrever/.test(await p.evaluate(() => document.body.innerText)));
    await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button, .acn-dialogo-fundo button')].find(b => /Cancelar|Não/.test(b.innerText)).click()); await espera(300);
    await clicar(p, '.acn-avs-publicar'); await espera(500); confere('Recados: publicar grava', gravou(t, '/avisos_sistema', /Prova/));
    confere('Recados: sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
  const usuario = { ...USUARIO_ADMIN, perfil: 'PCP', abas_permitidas: ['pcp', 'marketing'] };
  const u = await sistema({ usuario, dados: { usuario } }), q = u.page;
  try { await clicar(q, '.acn-avs-pino'); confere('Recados, operador: lê, mas sem publicar, editar nem excluir', (await textos(q, '.acn-avs-item')).length === 3 && !await ver(q, '.acn-avs-mais') && !await ver(q, '.acn-avs-item button')); } finally { await u.browser.close(); }
}

async function contatos() {
  const t = await sistema({ dados: { com: ['contatos', 'recados', 'chat'] } }), p = t.page;
  try {
    await foto(p, 'contatos');
    const j = (await textos(p, '.acn-cta-jan')).join(); confere('Contatos: a janela de 15 minutos', /Contato em 15 minutos! Você tem 1 contato agendado agora/.test(j) && /Ligar para Vale Azul/.test(j) && /Lia Exemplo · \(48\) 90000-0000/.test(j), j);
    await fora(p); confere('Contatos: o clique fora não fecha', await ver(p, '.acn-cta-jan'));
    confere('Contatos: a janela fica por cima do chat e dos recados', await p.evaluate(() => ['.acn-chat-fab', '.acn-avs-pino'].every(s => { const r = document.querySelector(s).getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.acn-cta-ov'); })));
    await clicar(p, '.acn-cta-jan button', 'Entendido'); confere('Contatos: Entendido fecha', !await ver(p, '.acn-cta-jan')); await foto(p, 'contatos-pilha');
    confere('Contatos: os três avisos do canto', (await textos(p, '.acn-cta-banner-tit')).join() === '1 contato em 2 dias,Contato comercial amanhã (1),Contato comercial HOJE (1)', await textos(p, '.acn-cta-banner-tit'));
    const caixas = await p.evaluate(() => [...document.querySelectorAll('.acn-cta-banner')].map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, r.right]; }));
    confere('Contatos: um não cobre o outro, nem os botões do canto', caixas.every((c, i) => c[0] >= 0 && c[2] <= 1440 - 78 && (!i || c[0] >= caixas[i - 1][1])), caixas);
    await p.evaluate(() => document.querySelector('.acn-cta-banner.erro .acn-cta-banner-link').focus()); await p.keyboard.press('Enter'); await espera(900);
    confere('Contatos: Enter abre o card no CRM e tira o contato do aviso', (await hash(p)).startsWith('#/crm') && !await ver(p, '.acn-cta-banner.erro'), await hash(p));
    await clicar(p, '.acn-cta-banner .acn-cta-banner-x'); confere('Contatos: fechar um aviso deixa o outro', (await textos(p, '.acn-cta-banner')).length === 1);
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(2500); confere('Contatos: o fechado não volta na mesma sessão', !(await textos(p, '.acn-cta-banner-tit')).includes('1 contato em 2 dias') && !await ver(p, '.acn-cta-jan'), await textos(p, '.acn-cta-banner-tit'));
  } finally { await t.browser.close(); }
}

async function falhas() {
  const t = await sistema({ dados: { falha: /\/(mencoes|analise_solicitacoes|chat_salas|avisos_sistema)\?/ } }), p = t.page;
  try {
    for (const [nome, frase, vazio] of [['Menções', /Não foi possível ler as menções/, /tudo resolvido/], ['Avisos', /Não foi possível ler as datas para cuidar.*Não foi possível ler o andamento das OPs/, /Aqui aparecem/], ['Análise', /Não foi possível ler as análises/, /Nenhuma análise pendente!/]]) {
      await abrirPainel(p, nome); const x = (await textos(p, '.acn-gav-lista')).join(); confere(`Leitura recusada em ${nome}: diz que não leu, com Tentar de novo, e não que está vazio`, frase.test(x) && !vazio.test(x) && /Tentar de novo/.test(x), x);
      await clicar(p, '.acn-gav .acn-fechar');
    }
    await clicar(p, '.acn-chat-fab'); confere('Leitura recusada no chat', /Não foi possível carregar as conversas/.test((await textos(p, '.acn-chat-rolagem')).join())); await clicar(p, '.acn-chat-cab-x');
    await clicar(p, '.acn-avs-pino'); confere('Leitura recusada nos recados', /Não foi possível ler os avisos/.test((await textos(p, '.acn-avs-caixa')).join())); await foto(p, 'falhas');
  } finally { await t.browser.close(); }
  const u = await sistema({ dados: { com: [] } }), q = u.page;
  try {
    for (const [nome, frase] of [['Menções', /Nenhuma menção pendente — tudo resolvido!/], ['Avisos', /Aqui aparecem as datas vencidas/], ['Análise', /Nenhuma análise pendente!/]]) { await abrirPainel(q, nome); if (nome === 'Menções') await foto(q, 'vazio'); confere(`Vazio em ${nome}`, frase.test((await textos(q, '.acn-gav-lista')).join())); await clicar(q, '.acn-gav .acn-fechar'); }
    await clicar(q, '.acn-avs-pino'); confere('Vazio nos recados', /Nenhum aviso ativo no momento/.test((await textos(q, '.acn-avs-caixa')).join()));
  } finally { await u.browser.close(); }
}

const PERFIS = { desktop: [1920, 1080, false], notebook: [1366, 650, false], 'meia-tela': [960, 900, false], 'tablet-deitado': [1180, 820, true], tablet: [820, 1180, true], celular: [390, 844, true], 'celular-pequeno': [360, 640, true] };
const medir = p => p.evaluate(() => {
  const lum = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const cor = s => { const m = s.match(/[\d.]+/g).map(Number), k = /^color\(srgb/.test(s) ? 255 : 1; return [m.slice(0, 3).map(x => x * k), m[3] === undefined ? 1 : m[3]]; };
  const fundo = e => { const camadas = []; for (let x = e; x; x = x.parentElement) { const [c, a] = cor(getComputedStyle(x).backgroundColor); if (a > 0) camadas.push([c, a]); if (a === 1) break; } let f = [255, 255, 255]; for (const [c, a] of camadas.reverse()) f = f.map((v, i) => v * (1 - a) + c[i] * a); return f; };
  const ruins = [], toque = matchMedia('(pointer: coarse)').matches;
  for (const raiz of document.querySelectorAll('.acn-gav, .acn-chat-raiz, .aviso-widget, .acn-cta-banner, .acn-cta-ov, .acn-paradas-ov')) for (const e of raiz.querySelectorAll('*')) {
    const r = e.getBoundingClientRect(), st = getComputedStyle(e), nome = (e.title || e.innerText || e.className || '').toString().trim().slice(0, 28);
    if (!r.width || !r.height || st.visibility === 'hidden' || e.closest('svg') || e.matches('option')) continue;
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || e.matches('input:not([type=checkbox]), textarea, select')) {
      const a = lum(cor(st.color)[0]), b = lum(fundo(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (k < 4.5 && !e.closest('button:disabled')) ruins.push(`contraste ${k.toFixed(1)} «${nome}»`);
      if (parseFloat(st.fontSize) < 12) ruins.push(`letra ${st.fontSize} «${nome}»`);
    }
    if (e.matches('button, select, [role=button]') && !e.matches('.acn-chat-apagar, .acn-arq-baixar') && (toque || !e.matches('.acn-men-desc')) && (r.height < (toque ? 39.5 : 31.5) || r.width < (toque ? 39.5 : 31.5))) ruins.push(`alvo ${Math.round(r.width)}x${Math.round(r.height)} «${nome}»`);
    if (r.right > innerWidth + 1 || r.left < -1) ruins.push(`fora da tela «${nome}»`);
    if (e.matches('button, .acn-vn-selo, .acn-selo') && !e.matches('.acn-avs-pino, .acn-chat-fab') && e.scrollWidth > e.clientWidth + 2) ruins.push(`texto cortado «${nome}»`);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) ruins.push('a página rola para o lado: ' + document.documentElement.scrollWidth);
  return [...new Set(ruins)];
});
async function layout(nome, parte) {
  const [largura, altura, toque] = PERFIS[nome];
  const usuario = { ...USUARIO_ADMIN }; if (parte === 'janelas') return janelas(nome, largura, altura, toque, usuario);
  const t = await sistema({ largura, altura, toque, dados: { com: ['mencoes', 'avisos', 'analises', 'chat', 'recados'] } }), p = t.page;
  const cena = async (n, escuro) => { const r = await medir(p); confere(`layout ${nome}${escuro ? ' escuro' : ''}, ${n}`, !r.length, r.slice(0, 8)); await foto(p, `${nome}-${n}${escuro ? '-escuro' : ''}`); };
  try {
    for (const escuro of [false, true]) {
      await p.evaluate(e => document.body.classList.toggle('dark', e), escuro); await espera(500);
      if (parte === 'gavetas') { for (const [n, b] of [['mencoes', 0], ['avisos', 1], ['analises', 2]]) {
        await p.evaluate(i => document.querySelectorAll('.acn-notif')[i].click(), b); await espera(900);
        if (n === 'mencoes') { await clicar(p, '.acn-men-acoes button', 'Responder'); }
        await cena(n, escuro); await clicar(p, '.acn-gav .acn-fechar');
      } continue; }
      await clicar(p, '.acn-avs-pino'); await clicar(p, '.acn-avs-mais'); await cena('recados', escuro); await clicar(p, '.acn-avs-mais'); await clicar(p, '.acn-avs-min');
      await clicar(p, '.acn-chat-fab'); await espera(400); await cena('chat', escuro);
      await clicar(p, '.acn-chat-cab-novo'); await cena('novo-grupo', escuro); await clicar(p, '.acn-vn-janela .acn-modal-rodape button', 'Cancelar');
      await clicar(p, '.acn-chat-linha-abrir'); await espera(700); await cena('conversa', escuro); await clicar(p, '.acn-chat-cab-voltar'); await clicar(p, '.acn-chat-cab-x');
    }
  } finally { await t.browser.close(); }
}
async function janelas(nome, largura, altura, toque, usuario) {
  const comprador = { ...usuario, perfil: 'Compras', abas_permitidas: ['compras', 'marketing'] };
  const u = await sistema({ largura, altura, toque, usuario: comprador, dados: { usuario: comprador, com: ['compras', 'contatos'] } }), q = u.page;
  try {
    for (const escuro of [false, true]) { await q.evaluate(e => document.body.classList.toggle('dark', e), escuro); await espera(500); const r = await medir(q); confere(`layout ${nome}${escuro ? ' escuro' : ''}, janelas de contato e de paradas`, !r.length, r.slice(0, 8)); await foto(q, `${nome}-janelas${escuro ? '-escuro' : ''}`); }
  } finally { await u.browser.close(); }
}

(async () => {
  const partes = { mencoes, 'mencoes-enviada': mencoesEnviada, 'mencoes-resolvida': mencoesResolvida, avisos, analises, compras, chat, 'chat-ao-entrar': chatAoEntrar, 'chat-novas': chatNovas, 'mencoes-irmas': mencoesIrmas, 'mencoes-sair': mencoesSair, 'analises-sair': analisesSair, 'analises-mudou': analisesMudou, 'compras-sair': comprasSair, recados, contatos, falhas };
  for (const n of Object.keys(PERFIS)) for (const x of ['gavetas', 'chat', 'janelas']) partes[`layout-${n}-${x}`] = () => layout(n, x);
  const so = (process.env.SO || '').split(',').filter(Boolean);
  const quais = Object.keys(partes).filter(k => !so.length || so.includes(k) || so.includes(k.split('-')[0]));
  // oito navegadores por vez
  const fila = [...quais]; const trabalhar = async () => { for (let k; (k = fila.shift());) { try { await partes[k](); } catch (e) { erros.push(`${k} parou: ${String(e && e.stack || e).slice(0, 300)}`); } } };
  await Promise.all([...Array(8)].map(trabalhar));
  erros.forEach(e => console.log('FALHOU: ' + e));
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
