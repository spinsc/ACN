// Testa a AGENDA DO SETOR e as ANÁLISES (etapa 2b, fatia 2) com dados INVENTADOS e um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_quadros.cjs
//   SO=agenda|agendaOperador|agendaVazia|quadro|telecom|adaptacao|card|falhas|layout roda uma parte;  FOTOS=<pasta fora do repositório> guarda as fotos.
const fs = require('fs'), os = require('os'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const { banco, uuid, CARD } = require('./quadros_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 500) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
async function sistema(tela, pronto, { falha, falhaGravar, vazio, equipe, antes, ...o } = {}) {
  const b = banco({ falha, falhaGravar, vazio, equipe, usuario: o.usuario || USUARIO_ADMIN });
  const t = await entrar({ largura: 1440, altura: 900, simular: b.simular, escritaSimulada: b.escrita, ...o });
  if (antes) await t.page.evaluateOnNewDocument(antes);
  if (tela === 'sac') await t.page.evaluateOnNewDocument(() => localStorage.setItem('acn-sac-agenda', 'aberta'));   // 27/12/2026: no Quadro do SAC a agenda fica atrás de um botão
  await t.page.goto(BASE + '#/' + tela, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
  await t.page.waitForSelector(pronto, { timeout: 45000 }); await espera(900);
  return { ...t, b, p: t.page };
}
const VISIVEL = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, VISIVEL);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ver = async (p, s) => (await textos(p, s)).length > 0;
const clicar = async (p, s, t, ms = 400) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || b.getAttribute('aria-label') === q || b.title === q); if (e) e.click(); return !!e; }, s, t || '', VISIVEL);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 200)}`); await espera(ms);
};
const por = async (p, s, v) => { await p.evaluate((x, y) => { const e = document.querySelector(x); if (!e) throw new Error('não achei o campo ' + x); const proto = { SELECT: HTMLSelectElement, TEXTAREA: HTMLTextAreaElement, INPUT: HTMLInputElement }[e.tagName]; Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, y); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, s, v); await espera(250); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, n + '.png') }) : null);
const gravou = (t, re, corpo) => t.gravacoes.some(g => re.test(g.metodo + ' ' + g.url) && (!corpo || corpo.test(g.corpo || '')));
const DIALOGO = '.acn-dialogo, [role=alertdialog]';
const responder = async (p, sim = true) => { await espera(200); await p.evaluate((s, d) => { const b = [...document.querySelectorAll(d)].flatMap(x => [...x.querySelectorAll('button')]).filter(x => x.getClientRects().length); const e = s ? b[b.length - 1] : b[0]; if (!e) throw new Error('sem pergunta na tela'); e.click(); }, sim, DIALOGO); await espera(700); };
const semErro = (t, n) => confere(n + ': sem erro na página', !t.falhasDePagina.length, t.falhasDePagina);
const ligado = (p, g) => texto(p, `[aria-label="${g}"] .on`);
const Q = '.acn-van-quadro ', V = '.acn-vag ';

async function agenda() {
  const t = await sistema('sac', '.acn-vag-card'), { p, b } = t;
  try {
    await foto(p, 'agenda'); const cards = () => textos(p, '.acn-vag-card'); const c = await cards();
    confere('agenda: alertas no cabeçalho', /^Agenda 2 alertas/.test(await texto(p, '.acn-vag-nome')), await texto(p, '.acn-vag-nome'));
    confere('agenda: quatro abertos, em ordem', c.length === 4 && /^Retorno do orçamento Expirado/.test(c[0]) && /^Ligar para a Guarda de Serra Clara Em 15 min/.test(c[1]) && /^Reunião com o fornecedor de barras Em 24 h/.test(c[2]), c);
    confere('agenda: vermelho só no de 15 minutos', await p.evaluate(() => [...document.querySelectorAll('.acn-vag-card')].map(e => e.dataset.tom).join()) === 'neutro,ruim,atencao,neutro');
    confere('cartão: descrição, data e "você"', /Combinar a entrega/.test(c[1]) && /\d\d\/\d\d\/\d\d,? \d\d:\d\d/.test(c[1]) && /Criado por você/.test(c[1]), c[1]);
    confere('cartão: quem criou, participantes, sem nome usa o e-mail', /Criado por Lia Exemplo/.test(c[2]) && /Rui Exemplo \(você\)/.test(c[2]) && /Criado por lia@exemplo\.invalid/.test(c[0]), c);
    confere('cartão: foto, vídeo e Baixar todos', await ver(p, '.acn-vag-card .acn-agan-mini') && /passeio\.mp4/.test(c[2]) && /Baixar todos \(2\)/.test(c[2]), c[2]);
    confere('agenda: abre em Semana e Meus', await ligado(p, 'Período') === 'Semana' && await ligado(p, 'De quem') === 'Meus');
    const ult = () => b.lidas[b.lidas.length - 1];
    confere('leitura: meus ou em que participo, no período, só abertos', /setor=eq\.sac/.test(ult()) && /or=\(/.test(ult()) && /data_hora=gte/.test(ult()) && /concluido=eq\.false/.test(ult()) && /limit=50/.test(ult()), ult());
    for (const x of ['Hoje', 'Mês', 'Todos']) { await clicar(p, V + '[aria-label="Período"] button', x); confere('período ' + x, await ligado(p, 'Período') === x && (/data_hora=gte/.test(ult()) === (x !== 'Todos')), ult()); }
    await clicar(p, V + '[aria-label="De quem"] button', 'Equipe'); confere('Equipe lê só a equipe', /usuario_email=in\.\("?lia@exemplo\.invalid"?\)/.test(ult()), ult());
    await clicar(p, V + '[aria-label="De quem"] button', 'De todos'); confere('De todos não filtra pessoa', !/usuario_email=|or=\(/.test(ult()), ult());
    await clicar(p, V + 'button', 'Ver concluídos'); confere('Ver concluídos', (await cards()).length === 5 && /Concluído/.test((await cards())[0]) && await ver(p, '.acn-vag-card b[data-concluido]'), await cards());
    confere('concluído não tem o botão de concluir', await p.evaluate(() => document.querySelectorAll('.acn-vag-card')[0].querySelectorAll('.acn-vag-card-bts button').length) === 1);
    await clicar(p, V + 'button', 'Ocultar concluídos');
    await clicar(p, '.acn-vag-cab h2'); confere('clicar no cabeçalho recolhe', !await ver(p, '.acn-vag-corpo') && await ver(p, '.acn-vag-filtros')); await clicar(p, '.acn-vag-cab h2'); confere('e abre', await ver(p, '.acn-vag-corpo'));
    // concluir e excluir perguntam
    await clicar(p, '.acn-vag-card button', 'Marcar como concluído'); confere('concluir pergunta', /Marcar este compromisso como concluído/.test(await texto(p, DIALOGO))); await responder(p, false); confere('responder não: nada muda', !b.agenda[3].concluido);
    await clicar(p, '.acn-vag-card button', 'Marcar como concluído'); await responder(p); confere('concluir grava e o cartão sai', b.agenda.find(x => x.id === uuid(53)).concluido === true && (await cards()).length === 3);
    await clicar(p, '.acn-vag-card button', 'Excluir'); confere('excluir pergunta', /Excluir este compromisso/.test(await texto(p, DIALOGO))); await responder(p); confere('excluir apaga só ele', gravou(t, new RegExp('DELETE .*id=eq.' + uuid(50))) && (await cards()).length === 2);
    // novo
    await clicar(p, V + 'button', 'Novo'); const F = '.acn-vag-form '; confere('Salvar começa desligado', await p.evaluate(() => document.querySelector('.acn-vag-bts button').disabled)); await foto(p, 'agenda-novo');
    confere('data: mínimo é agora', await p.$eval(F + '[type=datetime-local]', e => Math.abs(new Date(e.min) - Date.now()) < 12e4));
    await por(p, F + 'input.acn-input', 'Buscar as peças'); await por(p, F + '[type=datetime-local]', '2030-01-07T09:00');
    await p.focus(F + 'textarea'); await p.type(F + 'textarea', 'Ir com @Li'); await espera(400); confere('menção na descrição', /@Lia Exemplo/.test(await texto(p, '.acn-sug.acn-vn')));
    await p.evaluate(() => document.querySelector('.acn-sug-item').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))); await espera(300);
    await por(p, F + '.acn-ptp-sel', uuid(61)); confere('participante entra', /Rui Exemplo/.test(await texto(p, F + '.acn-participante-chip')));
    const arq = path.join(os.tmpdir(), 'foto da peça.png'), doc = path.join(os.tmpdir(), 'orcamento.pdf'); fs.writeFileSync(arq, 'x'); fs.writeFileSync(doc, 'x'); await (await p.$(F + 'input[type=file]')).uploadFile(arq, doc); await espera(500);
    confere('foto entra, PDF é recusado', /foto da peça\.png/.test(await texto(p, '.acn-agan-escolhidos')) && /não é foto nem vídeo/.test(await texto(p, '.acn-agan-campo')), await texto(p, '.acn-agan-campo'));
    await clicar(p, F + 'button', 'Salvar', 1800); const n = b.agenda[b.agenda.length - 1];
    confere('salvar grava tudo e fecha', n.titulo === 'Buscar as peças' && n.setor === 'sac' && n.anexos.length === 1 && n.participantes[0].nome === 'Rui Exemplo' && n.data_hora.startsWith('2030-01-07') && !await ver(p, '.acn-vag-form'), n);
    confere('avisa a mencionada e o participante', gravou(t, /POST .*\/mencoes/, /Lia Exemplo/) && gravou(t, /POST .*\/mencoes/, /"campo":"participante"/));
    await clicar(p, V + 'button', 'Novo'); await clicar(p, '.acn-vag-form button', 'Cancelar'); confere('Cancelar fecha', !await ver(p, '.acn-vag-form'));
    semErro(t, 'agenda');
  } finally { await t.browser.close(); }
}
async function agendaOperador() {
  const usuario = { ...USUARIO_ADMIN, perfil: 'SAC', nome: 'Rui Exemplo', email: 'rui@exemplo.invalid', abas_permitidas: ['sac', 'engenharia'], ver_valores: false };
  const t = await sistema('sac', '.acn-vag-card', { usuario }), { p } = t;
  try { await foto(p, 'agenda-operador'); confere('operador: sem Meus, Equipe e Todos', !await ver(p, '[aria-label="De quem"]')); confere('operador: só mexe no que é seu', await p.evaluate(() => [...document.querySelectorAll('.acn-vag-card')].map(e => e.querySelectorAll('.acn-vag-card-bts button').length).join()) === '0,2,0,0'); semErro(t, 'operador'); } finally { await t.browser.close(); }
}
async function agendaVazia() {
  let t = await sistema('sac', '.acn-vag', { vazio: true, equipe: false }), { p } = t;
  try {
    await foto(p, 'agenda-vazia'); confere('vazia no SAC: só a barra', /Nada agendado neste período/.test(await texto(p, '.acn-vag')) && !await ver(p, '.acn-vag-corpo'), await texto(p, '.acn-vag'));
    confere('sem equipe não há o filtro Equipe', !/Equipe/.test(await texto(p, '[aria-label="De quem"]'))); await clicar(p, V + 'button', 'Novo'); confere('Novo abre o formulário mesmo vazia', await ver(p, '.acn-vag-form')); semErro(t, 'vazia');
  } finally { await t.browser.close(); }
  t = await sistema('engenharia/analise', '.acn-vag', { vazio: true }); p = t.p;
  try {
    confere('vazia na Engenharia: diz a frase', /Nenhum compromisso agendado neste período/.test(await texto(p, '.acn-vag')), await texto(p, '.acn-vag')); semErro(t, 'vazia');
  } finally { await t.browser.close(); }
}
async function quadro() {
  const t = await sistema('serralheria', '.acn-van-item', { antes: () => { window.__abriu = []; window.addEventListener('analise:abrir-origem', e => { e.stopImmediatePropagation(); window.__abriu.push(e.detail); }, true); } }), { p, b } = t;
  try {
    await foto(p, 'quadro'); const itens = await textos(p, '.acn-van-item');
    confere('quadro: título e pendentes', /^Análise de Licitações \/ CRM 2 pendentes/.test(await texto(p, '.acn-van-quadro-cab')), await texto(p, '.acn-van-quadro-cab'));
    confere('item: origem, número, título, dia', itens.some(x => /^CRM 9001 ?Prefeitura de Vale Azul.*\d\d\/\d\d\/\d{4}/.test(x)) && itens.some(x => /^Licitação PE 90\/2026/.test(x)), itens);
    confere('sem ordenar nem disputa fora do Telecom', !await ver(p, '#analise-ordem') && !/Disputa/.test(itens.join()));
    await clicar(p, '.acn-van-quadro-cab h2'); confere('recolhe e mantém a contagem', !await ver(p, '.acn-van-item') && /2 pendentes/.test(await texto(p, '.acn-van-quadro-cab'))); await clicar(p, '.acn-van-quadro-cab button'); confere('a seta abre', await ver(p, '.acn-van-item'));
    const i = itens.findIndex(x => /^CRM/.test(x)), I = `.acn-van-item:nth-child(${i + 1}) `;
    await clicar(p, I + 'button.acn-van-titulo'); await clicar(p, I + '.acn-van-titulo .acn-vn-selo'); await clicar(p, I + '.acn-van-item-dir button', 'Abrir'); const ab = await p.evaluate(() => window.__abriu);
    confere('etiqueta, título e Abrir levam ao processo', ab.length === 3 && ab.every(x => x.origem === 'crm' && x.origemId === CARD) && !await ver(p, '.acn-van-item-corpo'), ab);
    await clicar(p, I + '.acn-van-item-cab'); confere('clicar no item abre', await ver(p, '.acn-van-item-corpo')); await clicar(p, I + 'button', 'Recolher a análise'); confere('a seta fecha', !await ver(p, '.acn-van-item-corpo')); await clicar(p, I + 'button', 'Fazer a análise'); await foto(p, 'quadro-aberto');
    const corpo = await texto(p, '.acn-van-item-corpo'); confere('arquivos com quem anexou e Baixar todos', /termo de referencia\.pdf · Marina Exemplo/.test(corpo) && /Baixar todos \(2\)/.test(corpo), corpo);
    const arq = path.join(os.tmpdir(), 'croqui çom acento.txt'); fs.writeFileSync(arq, 'x'); await (await p.$('.acn-van-anexar input')).uploadFile(arq); await espera(1500);
    confere('adicionar arquivo grava com o nome original', gravou(t, /POST .*\/analise_anexos/, /croqui çom acento\.txt/) && /croqui çom acento/.test(await texto(p, '.acn-van-arqs')));
    await por(p, '.acn-van-item-corpo textarea', 'Dá para dobrar aqui'); await clicar(p, '.acn-van-item-corpo > button', 'Marcar como Analisado', 1500);
    const s = b.setores.find(x => x.id === uuid(11)); confere('marcar analisado grava a nota e sai da lista', s.status === 'analisado' && s.notas === 'Dá para dobrar aqui' && (await textos(p, '.acn-van-item')).length === 1 && gravou(t, /POST .*\/analise_logs/, /analise_finalizada/), s);
    confere('a solicitação só fecha com todos', b.sols[0].status === 'em_andamento'); semErro(t, 'quadro');
  } finally { await t.browser.close(); }
}
async function telecom() {
  const t = await sistema('telecom', '.acn-van-item'), { p } = t; const ordem = async () => (await textos(p, '.acn-van-item')).map(x => (/^CRM/.test(x) ? 'crm' : 'lic')).join();
  try {
    confere('telecom: disputa com hora (licitação) e do card', /Disputa 20\/01\/2027/.test(await texto(p, '.acn-van-item')) && /Disputa 02\/03\/2027 10:00/.test(await texto(p, '.acn-van-item')), await texto(p, '.acn-van-item'));
    await por(p, '#analise-ordem', 'disputa_recente'); confere('mais recente primeiro', await ordem() === 'crm,lic', await ordem()); await por(p, '#analise-ordem', 'disputa_antiga'); confere('menos recente primeiro', await ordem() === 'lic,crm', await ordem());
    confere('a ordem fica lembrada', await p.evaluate(() => localStorage.getItem('acn-analise-ordem')) === 'disputa_antiga'); semErro(t, 'telecom');
  } finally { await t.browser.close(); }
}
async function adaptacao() {
  const t = await sistema('producao', '.acn-van-item'), { p } = t;
  try { confere('adaptação: sem Abrir, título não é botão', !(await textos(p, '.acn-van-item-dir button')).includes('Abrir') && !await ver(p, 'button.acn-van-titulo') && await ver(p, 'b.acn-van-titulo')); await clicar(p, 'b.acn-van-titulo'); confere('e o clique abre a análise', await ver(p, '.acn-van-item-corpo')); semErro(t, 'adaptação'); } finally { await t.browser.close(); }
}
const abrirAnalise = async p => { await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /^Análise$/.test(x.innerText.trim()) && x.getClientRects().length); if (!e) throw new Error('sem a aba Análise: ' + [...document.querySelectorAll('button')].map(x => x.innerText.trim()).filter(Boolean).join(' | ').slice(0, 600)); e.click(); }); await p.waitForSelector('.acn-van-painel', { timeout: 15000 }); await espera(700); };
async function card() {
  const t = await sistema('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box'), { p, b } = t;
  try {
    await espera(1200); await abrirAnalise(p); await foto(p, 'painel'); const P = '.acn-van-painel ', x = await texto(p, P.trim());
    confere('painel: em andamento, com quem pediu e o progresso', /Solicitação em andamento por Marina Exemplo/.test(x) && /1\/6 setores/.test(x), x);
    confere('painel: situação, autor, editada e parecer do setor', /Téc\. Engenharia Analisado por .* · editada/.test(x) && /Dá para usar o suporte de linha/.test(x) && /Serralheria Pendente/.test(x), x);
    confere('painel: finalizadas abertas, com "sem escrever observação"', /1 análise finalizada/.test(x) && /Chicote de linha atende/.test(x) && /concluiu sem escrever observação/.test(x) && /Orçamento Analisado por Otávio Exemplo/.test(x), x);
    confere('painel: canceladas fechadas', /1 solicitação cancelada/.test(x) && !/o edital foi suspenso/.test(x)); await clicar(p, P + 'details:not([open]) summary'); confere('canceladas: quem, motivo e setores', /cancelada por Lia Exemplo/.test(await texto(p, P.trim())) && /Motivo: o edital foi suspenso/.test(await texto(p, P.trim())) && /Comercial\/ADM: analisado/.test(await texto(p, '.acn-van-selos')) && /Prazo \(Engenharia\): cancelado/.test(await texto(p, '.acn-van-selos')));
    // só o autor edita
    confere('editar parecer: só o autor', (await textos(p, P + 'button')).filter(y => /parecer|Adicionar observação/.test(y)).join() === 'Editar parecer', await textos(p, P + 'button'));
    await clicar(p, P + 'button', 'Editar parecer'); confere('Salvar desligado sem mudança', await p.evaluate(() => [...document.querySelectorAll('.acn-ana-edicao button')].find(y => y.innerText.trim() === 'Salvar').disabled)); await por(p, '.acn-ana-edicao textarea', 'Texto revisto'); await clicar(p, '.acn-ana-edicao button', 'Salvar', 900); confere('parecer editado grava com histórico', b.setores.find(s => s.id === uuid(30)).notas === 'Texto revisto' && gravou(t, /POST .*\/analise_logs/, /analise_editada/) && /Texto revisto/.test(await texto(p, P.trim())));
    // concluir um setor
    await por(p, P + '.acn-van-obs textarea', 'Tudo certo'); await clicar(p, P + '.acn-van-obs button', 'Análise Finalizada'); confere('concluir pergunta o setor', /Concluir a análise do setor Telecom/.test(await texto(p, DIALOGO)), await texto(p, DIALOGO)); await responder(p); confere('concluir grava', b.setores[0].status === 'analisado' && b.setores[0].notas === 'Tudo certo' && /2\/6 setores/.test(await texto(p, P.trim())));
    // pedir
    await clicar(p, P + 'button', 'Solicitar'); const J = '.acn-van-ov '; await p.waitForSelector(J); await espera(700); await foto(p, 'pedir');
    confere('pedir: título, grupos e o que já foi pedido', /^Solicitar Análise/.test(await texto(p, J + '.acn-modal-cab')) && (await textos(p, J + 'legend')).length === 4 && (await textos(p, J + '[data-ja]')).length === 4 && /Já solicitado/.test(await texto(p, J + '[data-ja]')), await textos(p, J + '[data-ja]'));
    confere('pedir: botão conta e começa desligado', await p.evaluate(j => { const y = document.querySelector(j + '.acn-modal-rodape button'); return y.disabled && /0 setores/.test(y.innerText); }, J)); await clicar(p, J + '.acn-van-op', 'Comercial / ADM'); await clicar(p, J + '.acn-van-op', 'Análise de Prazo');
    confere('pedir: 2 setores', /Solicitar Análise \(2 setores\)/.test(await texto(p, J + '.acn-modal-rodape')));
    await p.mouse.click(4, 450); await espera(500); confere('clicar fora com algo marcado pergunta', await ver(p, '.acn-dialogo-saida')); await clicar(p, '.acn-dialogo-saida button', 'Continuar na janela');
    await clicar(p, J + '.acn-modal-rodape button', 'Solicitar Análise', 1200); const nova = b.sols[b.sols.length - 1]; confere('pedir grava a solicitação e um registro por setor', nova.origem === 'crm' && nova.origem_id === CARD && nova.setores.join() === 'Comercial,Prazo' && b.setores.filter(s => s.solicitacao_id === nova.id).length === 2 && !await ver(p, J.trim()), nova);
    // cancelar
    await clicar(p, P + 'button', 'Cancelar'); confere('cancelar pede o motivo', /Motivo do cancelamento/.test(await texto(p, DIALOGO)), await texto(p, DIALOGO)); await p.type('.acn-dialogo input, .acn-dialogo textarea', 'desistiram'); await responder(p); confere('cancelar grava e cancela os pendentes', b.sols[0].status === 'cancelada' && b.sols[0].motivo_cancelamento === 'desistiram' && b.setores.filter(s => s.solicitacao_id === uuid(1)).every(s => s.status !== 'pendente'), b.sols[0]);
    semErro(t, 'card');
  } finally { await t.browser.close(); }
}
// 27/12/2026: na aba Análise do card (e no quadro do setor), a conclusão recusada passava calada, e no card o texto era apagado
async function recusada() {
  const P = '.acn-van-painel ', CX = P + '.acn-van-obs textarea';
  const caso = async (tela, sel, o, f) => { const t = await sistema(tela, sel, o); try { await f(t.p, t.b, t); semErro(t, 'recusada'); } finally { await t.browser.close(); } };
  await caso('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', { falhaGravar: /analise_setores/ }, async (p, b, t) => {
    await espera(1200); await abrirAnalise(p); await por(p, CX, 'Quase pronto'); await clicar(p, P + '.acn-van-obs button', 'Análise Finalizada'); await responder(p); await espera(900);
    confere('card: conclusão recusada avisa e o texto fica', (await lerAlertas(p)).some(x => /Não foi possível concluir a análise/.test(x)) && await p.evaluate(s => document.querySelector(s).value, CX) === 'Quase pronto' && b.setores[0].status === 'pendente' && !gravou(t, /POST .*\/analise_logs/), await lerAlertas(p));
  });
  await caso('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', {}, async (p, b) => {
    await espera(1200); await abrirAnalise(p); await por(p, CX, 'Texto que não entrou'); Object.assign(b.setores[0], { status: 'analisado', notas: 'da Lia' }); await clicar(p, P + '.acn-van-obs button', 'Análise Finalizada'); await responder(p); await espera(900);
    confere('card: outra pessoa concluiu antes: não passa por cima e devolve o texto no aviso', b.setores[0].notas === 'da Lia' && (await lerAlertas(p)).some(x => /já concluiu esta análise[^]*Texto que não entrou/.test(x)), await lerAlertas(p));
  });
  // o parecer em edição não se perde ao concluir outro setor, e o setor cancelado não tem caixa nem botão
  await caso('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', {}, async (p, b) => {
    await espera(1200); await abrirAnalise(p); const n = (await textos(p, CX)).length; await clicar(p, P + 'button', 'Editar parecer'); await por(p, '.acn-ana-edicao textarea', 'Em edição'); await por(p, CX, 'Tudo certo'); await clicar(p, P + '.acn-van-obs button', 'Análise Finalizada'); await responder(p); await espera(1200);
    confere('card: concluir outro setor não apaga o parecer em edição', b.setores[0].status === 'analisado' && await p.evaluate(() => document.querySelector('.acn-ana-edicao textarea')?.value) === 'Em edição');
    const s = b.setores.find(x => x.solicitacao_id === b.setores[0].solicitacao_id && x.status === 'pendente'); s.status = 'cancelado'; await por(p, '.acn-ana-edicao textarea', 'Revisto de novo'); await clicar(p, '.acn-ana-edicao button', 'Salvar', 1200);
    confere('card: setor cancelado diz isso, sem caixa', /Cancelado/.test(await texto(p, P.trim() + ' .acn-van-setor:has(.acn-van-setor-cab):not(:has(.acn-van-obs)):not(:has(.acn-van-parecer))')) && (await textos(p, CX)).length === n - 2, [n, (await textos(p, CX)).length, await texto(p, P.trim())]);
  });
  // outra pessoa reabriu com o parecer em edição aqui: o texto passa para a caixa e não volta por cima do parecer novo
  await caso('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', {}, async (p, b) => {
    await espera(1200); await abrirAnalise(p); const meu = b.setores.find(s => s.solicitacao_id === b.setores[0].solicitacao_id && s.status === 'analisado' && /Dá para usar o suporte/.test(s.notas || '')); await clicar(p, P + 'button', 'Editar parecer'); await por(p, '.acn-ana-edicao textarea', 'Em edição');
    Object.assign(meu, { status: 'pendente', notas: null }); await por(p, CX, 'Tudo certo'); await clicar(p, P + '.acn-van-obs button', 'Análise Finalizada'); await responder(p); await espera(1200); const caixas = () => p.evaluate(s => [...document.querySelectorAll(s)].map(x => x.value), CX), n = (await caixas()).indexOf('Em edição');
    confere('card: reaberta por outra pessoa, a edição vai para a caixa', !await ver(p, '.acn-ana-edicao') && n >= 0, await caixas());
    await p.evaluate(i => document.querySelectorAll('.acn-van-painel .acn-van-obs button')[i].click(), n); await espera(400); await responder(p); await espera(1200); confere('card: concluída, a edição velha não volta por cima', meu.status === 'analisado' && meu.notas === 'Em edição' && !await ver(p, '.acn-ana-edicao') && !(await caixas()).includes('Em edição'), [meu, await caixas()]);
  });
  // pedir: os setores não foram gravados
  await caso('crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', { falhaGravar: /analise_setores/ }, async (p, b) => {
    await espera(1200); await abrirAnalise(p); await clicar(p, P + 'button', 'Solicitar'); const J = '.acn-van-ov '; await p.waitForSelector(J); await espera(700); await clicar(p, J + '.acn-van-op', 'Comercial / ADM'); await clicar(p, J + '.acn-modal-rodape button', 'Solicitar Análise', 1200);
    confere('pedir recusado nos setores: avisa, desfaz o pedido e a janela fica', (await lerAlertas(p)).some(x => /Não foi possível pedir a análise/.test(x)) && await ver(p, J.trim()) && b.sols[b.sols.length - 1].status === 'cancelada', [await lerAlertas(p), b.sols[b.sols.length - 1]]);
  });
  await caso('serralheria', '.acn-van-item', { falhaGravar: /analise_setores/ }, async p => {
    await clicar(p, '.acn-van-item button', 'Fazer a análise'); await por(p, '.acn-van-item-corpo textarea', 'Dá para dobrar'); await clicar(p, '.acn-van-item-corpo > button', 'Marcar como Analisado', 1500);
    confere('quadro do setor: recusada avisa e o texto fica', (await lerAlertas(p)).some(x => /Não foi possível concluir a análise/.test(x)) && await p.evaluate(() => document.querySelector('.acn-van-item-corpo textarea').value) === 'Dá para dobrar', await lerAlertas(p));
  });
}
async function falhas() {
  const abre = async (n, tela, sel, o, f) => { const t = await sistema(tela, sel, o); try { await f(t.p, t); } catch (e) { erros.push(n + ' parou: ' + String(e.message).slice(0, 300)); } finally { await t.browser.close(); } };
  await Promise.all([
    abre('agenda não lida', 'sac', '.acn-vag .acn-vn-faixa', { falha: /agenda_compromissos/ }, async p => { const x = await texto(p, '.acn-vag'); confere('agenda não lida: faixa vermelha, nunca "nada agendado"', /Não foi possível carregar a agenda/.test(x) && !/Nada agendado|Nenhum compromisso/.test(x) && /Tentar de novo/.test(x), x); }),
    abre('quadro não lido', 'serralheria', '.acn-van-quadro .acn-vn-faixa', { falha: /analise_setores/ }, async p => { const x = await texto(p, '.acn-van-quadro'); confere('quadro não lido: faixa vermelha, nunca "nenhuma pendente"', /Não foi possível ler as análises/.test(x) && !/Nenhuma análise/.test(x), x); }),
    abre('gravação recusada', 'sac', '.acn-vag-card', { falhaGravar: /agenda_compromissos/ }, async p => { await clicar(p, '.acn-vag-card button', 'Marcar como concluído'); await responder(p); confere('concluir recusado avisa', (await lerAlertas(p)).some(x => /Não foi possível concluir/.test(x))); await limparAlertas(p); await clicar(p, V + 'button', 'Novo'); await por(p, '.acn-vag-form input.acn-input', 'Teste'); await por(p, '.acn-vag-form [type=datetime-local]', '2030-01-07T09:00'); await clicar(p, '.acn-vag-form button', 'Salvar', 900); confere('salvar recusado avisa e guarda o digitado', (await lerAlertas(p)).some(x => /Não foi possível salvar/.test(x)) && await p.$eval('.acn-vag-form input.acn-input', e => e.value) === 'Teste'); }),
    abre('painel não lido', 'crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box', { falha: /analise_solicitacoes/ }, async p => { await espera(1200); await abrirAnalise(p); const x = await texto(p, '.acn-van-painel'); confere('painel não lido: faixa vermelha, nunca "nenhuma análise"', /Não foi possível ler as análises/.test(x) && !/Nenhuma análise solicitada/.test(x), x); await clicar(p, '.acn-van-painel button', 'Solicitar', 800); confere('janela avisa que não conferiu', /Não foi possível conferir/.test(await texto(p, '.acn-van-ov'))); }),
  ]);
}

const PERFIS = { desktop: [1920, 1080, false], notebook: [1366, 650, false], 'meia-tela': [960, 900, false], 'tablet-deitado': [1180, 820, true], tablet: [820, 1180, true], celular: [390, 844, true], 'celular-pequeno': [360, 640, true] };
/** Cada tamanho em três navegadores (agenda, quadro, card), que não dependem um do outro. */
async function layout(nome, qual) {
  const [largura, altura, toque] = PERFIS[nome], [tela, pronto] = { agenda: ['sac', '.acn-vag-card'], quadro: ['telecom', '.acn-van-item'], card: ['crm/card/' + CARD, '[role=dialog], .acn-crm-ab-fundo, .modal-box'] }[qual];
  const t = await sistema(tela, pronto, { largura, altura, toque }), { p } = t;
  const cena = async (n, s) => { for (const escuro of [false, true]) { await p.evaluate(e => document.body.classList.toggle('dark', e), escuro); await espera(450); const r = await medir(p, s); confere(`layout ${nome}${escuro ? ' escuro' : ''}, ${n}`, !r.length, r.slice(0, 8)); await foto(p, `${nome}-${n}${escuro ? '-escuro' : ''}`); } await p.evaluate(() => document.body.classList.remove('dark')); };
  try {
    if (qual === 'agenda') { await clicar(p, V + 'button', 'Ver concluídos'); await cena('agenda', '.acn-vag'); await clicar(p, V + 'button', 'Novo'); await cena('agenda-novo', '.acn-vag'); return; }
    if (qual === 'quadro') { await clicar(p, '.acn-van-item button', 'Fazer a análise'); await p.evaluate(() => document.querySelector('.acn-van-quadro').scrollIntoView()); await cena('quadro', '.acn-van-quadro'); return; }
    await espera(1200);
    await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => x.innerText.trim() === 'Abas' && x.getClientRects().length); if (e) e.click(); }); await espera(400);
    await abrirAnalise(p); await p.evaluate(() => { document.querySelectorAll('.acn-van-painel details').forEach(d => { d.open = true; }); }); await cena('painel', '.acn-van-painel');
    await clicar(p, '.acn-van-painel button', 'Solicitar', 800); await clicar(p, '.acn-van-op', 'Comercial / ADM'); await cena('pedir', '.acn-van-ov');
  } finally { await t.browser.close(); }
}

(async () => {
  const partes = { card, recusada, agenda, quadro, telecom, adaptacao, agendaOperador, agendaVazia, falhas };
  for (const q of ['card', 'agenda', 'quadro']) for (const n of Object.keys(PERFIS)) partes[`layout-${n}-${q}`] = () => layout(n, q);
  const so = (process.env.SO || '').split(',').filter(Boolean);
  const fila = Object.keys(partes).filter(k => !so.length || so.includes(k) || so.includes(k.split('-')[0]));
  const trabalhar = async () => { for (let k; (k = fila.shift());) { try { await partes[k](); } catch (e) { erros.push(`${k} parou: ${String(e && e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([...Array(8)].map(trabalhar));   // oito navegadores por vez
  erros.forEach(e => console.log('FALHOU: ' + e));
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
