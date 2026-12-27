// Testa a Adaptação no visual novo (etapa 5): Quadro, Lista, Tabela, Demandas e histórico, e as janelas da fila. Dados INVENTADOS e toda gravação bloqueada.
// A conferência central: em cada OP o cartão, o detalhe e a linha da Tabela oferecem o MESMO próximo passo e o MESMO menu.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_adaptacao.cjs      SO=visoes|lote|acoes|lotes|filtros|demandas|falha|telecom|abas|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./adaptacao_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '.acn-adp .acn-vn-kc, .acn-adp .acn-vn-item, .acn-adp tbody tr td, .acn-adp .acn-mov, .acn-adp .acn-pcp-faixas, .acn-adp .acn-adp-vazio, .acn-adp .acn-prod-eq-card, .acn-adp .acn-prod-cal-dia, .acn-adp .acn-prod-v-grade';
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDaProducao: 'quadro', simular: dados.simular, escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }] }), ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 40000 }); await espera(2000);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const limpo = s => String(s || '').replace(/\s+/g, ' ').trim();
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'adp-' + n + '.png') }) : null);
const DET = '.acn-adp .acn-vn-detalhe ', ITEM = '.acn-adp .acn-vn-item-abrir', MENU = '[role=menuitem]', VISAO = '.acn-adp .acn-vn-visao button', CART = c => `[data-teste=cartao-op][data-op="${c}"] `;
const codigos = p => p.evaluate(s => [...document.querySelectorAll(s + ' strong')].map(e => e.innerText.trim()), ITEM);
const abrirItem = (p, c) => clicar(p, ITEM, c, 600);
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const item = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, r, 1000); };
const linhaDa = async (p, c) => { await p.evaluate(q => { [...document.querySelectorAll('.acn-adp tbody tr')].forEach(tr => { delete tr.dataset.n; }); const tr = [...document.querySelectorAll('.acn-adp tbody tr')].find(x => x.innerText.includes(q)); if (tr) tr.dataset.n = 'x'; }, c); return '.acn-adp tbody tr[data-n=x] '; };
const patches = t => t.gravacoes.filter(g => g.metodo === 'PATCH' && /\/oples\?/.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo) }));
const hash = p => p.evaluate(() => location.hash);
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const { O } = dados;

async function visoes() {
  const t = await abrirEm('/producao'), { p } = t;
  try {
    await foto(p, 'quadro');
    confere('abre no quadro, com as seis colunas por data', (await textos(p, '.acn-adp .acn-vn-coluna h4')).join('|') === 'Atrasadas|Vencem hoje|Vencem amanhã|Esta semana|Depois|Sem prazo');
    confere('a contagem é de OPs, não de cartões', (await textos(p, '.acn-adp .acn-vn-coluna > header em')).join('|') === '1|1|1|6|2|1', await textos(p, '.acn-adp .acn-vn-coluna > header em'));
    confere('faixas: retrabalho, viagem e marketing', /2 OP\(s\) reprovada\(s\)/.test(await texto(p, '.acn-pcp-faixas')) && /A8009\.2612/.test(await texto(p, '.acn-pcp-faixas')) && /autorização do Marketing/.test(await texto(p, '.acn-pcp-faixas')));
    confere('o resumo da fila', /12 de 13 OPs na fila · 2 em retrabalho · 1 com autorização de marketing/.test(await texto(p, '[data-teste=resumo-da-fila]')), await texto(p, '[data-teste=resumo-da-fila]'));
    const doQuadro = {};
    const OPS = [O.atrasada, O.hoje, O.pausada, O.semDono, O.retrabalho, O.refazendo, O.semPrazo, O.externa].map(o => o.opl);
    const passo = async raiz => (await textos(p, raiz + '.acn-b')).filter(x => /^(Iniciar|Concluir|Retomar)/.test(x));
    for (const c of OPS) doQuadro[c] = { b: await passo(CART(c)), m: await menuDe(p, CART(c)), t: await texto(p, CART(c)) };
    const q = c => doQuadro[c].t;
    confere('cartão: atraso, prioridade, sem responsável e carro', /Atrasada 4 dias/.test(q('A8001.2612')) && /1º/.test(q('A8001.2612')) && /Sem responsável/.test(q('A8001.2612')) && /Carro chegou/.test(q('A8001.2612')), q('A8001.2612'));
    confere('cartão: em produção, cronômetro, BOX e marketing', /Vence hoje/.test(q('A8002.2612')) && /\d\d:\d\d:\d\d/.test(q('A8002.2612')) && /BOX 03/.test(q('A8002.2612')) && /Autorização de marketing/.test(q('A8002.2612')), q('A8002.2612'));
    confere('cartão: pausada, a dupla e sem BOX', /Pausado/.test(q('A8003.2612')) && /\+ Técnica Exemplo Dois/.test(q('A8003.2612')) && /Sem BOX informado/.test(q('A8003.2612')), q('A8003.2612'));
    confere('cartão: a viagem abre daqui', /Viagem · Provisionamento/.test(q('A8008.2612')));
    confere('cartão: o recado sempre à vista', (await p.$$('[data-teste=cartao-op] [aria-label="Dar um recado sobre esta OP"]')).length === (await p.$$('[data-teste=cartao-op]')).length);
    confere('próximo passo de cada situação', OPS.map(c => doQuadro[c].b.join()).join('|') === 'Iniciar|Concluir|Retomar|Concluir|Iniciar retrabalho|Concluir|Iniciar|Iniciar', OPS.map(c => doQuadro[c].b));
    confere('menu: em produção', doQuadro['A8002.2612'].m.join('|') === 'Ver detalhes|Acompanhamento|Roteiro de montagem|Anexos|Prioridade no dia|BOX do carro|Pausar|Editar responsável|Equipe|Devolver ao PCP', doQuadro['A8002.2612'].m);
    confere('menu: pausada deixa concluir', doQuadro['A8003.2612'].m.includes('Concluir') && !doQuadro['A8003.2612'].m.includes('Pausar'), doQuadro['A8003.2612'].m);
    confere('menu: aguardando não tem BOX, equipe nem pausa', doQuadro['A8001.2612'].m.join('|') === 'Ver detalhes|Acompanhamento|Roteiro de montagem|Anexos (1)|Prioridade no dia|Devolver ao PCP', doQuadro['A8001.2612'].m);
    confere('menu: a viagem só na OP que tem viagem', doQuadro['A8008.2612'].m.includes('Viagem desta OP') && !doQuadro['A8007.2612'].m.includes('Viagem desta OP'));
    await clicar(p, VISAO, 'Lista', 700); await foto(p, 'lista');
    confere('a Lista vai ao endereço', /ver=lista/.test(await hash(p)), await hash(p));
    confere('lista: os grupos são as colunas do quadro', (await textos(p, '.acn-adp .acn-vn-grupo')).map(x => limpo(x).toLowerCase()).join('|') === 'atrasadas · 1|vencem hoje · 1|vencem amanhã · 1|esta semana · 3|depois · 2|sem prazo · 1', await textos(p, '.acn-adp .acn-vn-grupo'));
    const linhas = await textos(p, ITEM);
    confere('lista: diz em que pé está', /carro chegou em .*sem responsável.*1º no dia/.test(linhas[0]) && /em produção · BOX 03/.test(linhas[1]) && /pausada · sem BOX/.test(linhas[2]) && /reprovada no CQ/.test(linhas.join()), linhas);
    for (const c of OPS) {
      await abrirItem(p, c);
      confere(c + ': o detalhe é o da OP', (await p.$eval('[data-teste=detalhe-op]', e => e.dataset.op)) === c);
      const b = await passo(DET + '.acn-vn-acoes '), m = await menuDe(p, DET);
      confere(c + ': o mesmo passo do quadro', b.join() === doQuadro[c].b.join(), b); confere(c + ': o mesmo menu do quadro', m.join('|') === doQuadro[c].m.join('|'), m);
    }
    await abrirItem(p, 'A8005.2612'); await foto(p, 'detalhe'); const d = await texto(p, DET);
    confere('detalhe: motivo da reprovação e auditor', /Motivo da reprovação no CQ · Auditor: Auditora Exemplo/.test(d) && /Fio da sirene solto/.test(d), d.slice(0, 400));
    confere('detalhe: dados, passos, veículo, material e vendidos', /Entrega/i.test(d) && /Responsável/i.test(d) && /BOX do carro/i.test(d) && /ONDE A OP ESTÁ/i.test(d) && /VEÍCULO/i.test(d) && /LISTA DE MATERIAL/i.test(d) && /ITENS VENDIDOS/i.test(d));
    await abrirItem(p, 'A8006.2612'); confere('detalhe: tempo do retrabalho anterior e a equipe', /Retrabalho anterior: 2\.5 h/.test(await texto(p, DET)) && /Equipe Exemplo Norte \(equipe\)/.test(await texto(p, DET)));
    await clicar(p, VISAO, 'Tabela', 900); await foto(p, 'tabela');
    confere('tabela: as sete colunas', (await p.$$eval('.acn-adp .acn-prod-tabela thead th', l => l.length)) === 7);
    for (const c of OPS) { const L = await linhaDa(p, c); confere(c + ': o mesmo passo na Tabela', (await passo(L)).join() === doQuadro[c].b.join(), await passo(L)); confere(c + ': o mesmo menu na Tabela', (await menuDe(p, L)).join('|') === doQuadro[c].m.join('|')); }
    confere('tabela: o motivo da reprovação embaixo da linha', /Motivo da reprovação no CQ · Auditor/.test(await texto(p, '.acn-adp .acn-prod-tabela')));
    confere('tabela: análises, demandas e histórico embaixo, como sempre', /Análise de Licitações/.test(await texto(p, '.acn-adp-apoio')) && /Histórico de Movimentações/.test(await texto(p, '.acn-adp-apoio')));
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(2500); confere('o F5 mantém a Tabela', !!(await p.$('.acn-adp .acn-prod-tabela table')));
    await p.evaluate(() => { location.hash = '#/calendario'; }); await espera(1200); await p.evaluate(() => { location.hash = '#/producao'; }); await espera(2500); confere('a tela lembra a última visão', !!(await p.$('.acn-adp .acn-prod-tabela table')));
    semErro(t); confere('nada gravado', !t.gravacoes.filter(g => /\/rest\/v1\/(?!rpc)/.test(g.url)).length, t.gravacoes.map(g => g.url));
  } finally { await t.browser.close(); }
}

async function lote() {
  const t = await abrirEm('/producao'), { p } = t; const L = '[data-teste=cartao-lote] ';
  try {
    confere('lote: um cartão com o resumo', /A8020\.2612/.test(await texto(p, L)) && /Lote · 4 unidades/.test(await texto(p, L)) && /2 aguardando início/.test(await texto(p, L)) && /2 em produção/.test(await texto(p, L)) && /2 sem responsável/.test(await texto(p, L)), await texto(p, L));
    await clicar(p, L + 'button', 'Ver 4 unidades'); confere('lote: abre os cartões das unidades', (await p.$$('.acn-adp-filhos [data-teste=cartao-op]')).length === 4); await clicar(p, L + 'button', 'Ocultar'); confere('lote: recolhe', !(await p.$('.acn-adp-filhos')));
    await item(p, L, 'Importar'); const J = '[aria-label="Importar técnicos e equipes"] '; await foto(p, 'importar');
    confere('importar: diz o lote', /Lote A8020\.2612 · 4 unidade/.test(await texto(p, J)));
    await p.type(J + 'textarea', '9BGEXEMPLO0000001\tTécnico Exemplo Um\nEXE0A02\tEquipe Exemplo Norte\n9BGEXEMPLO0000003\tTécnico Exemplo Um + Técnica Exemplo Dois\nXXX\tNinguem'); await espera(400);
    confere('importar: a prévia separa o que casa', /3 serão aplicadas, 1 sem correspondência/.test(await texto(p, J)) && /nenhuma OP do lote tem chassi\/placa/.test(await texto(p, J)), await texto(p, J));
    await clicar(p, J + 'button', 'Confirmar e aplicar (3)', 2500); const g = patches(t);
    confere('importar: grava as três e só inicia a que não tinha começado', g.length === 3 && g[0].corpo.status_geral === 'Em Producao' && g[1].corpo.equipe_nome === 'Equipe Exemplo Norte' && !('status_geral' in g[2].corpo) && g[2].corpo.modo_execucao === 'dupla', g);
    confere('importar: diz quantas', /3 unidade\(s\) atualizada\(s\)/.test(await texto(p, J))); await clicar(p, J + 'button', 'Fechar');
    await clicar(p, VISAO, 'Lista', 600); await clicar(p, '.acn-adp .acn-vn-item-lado button', 'Ver as 4 unidades'); confere('lista: as unidades abaixo do lote', (await codigos(p)).filter(c => /A8020\.2612\/0/.test(c)).length === 4, await codigos(p));
    await abrirItem(p, 'A8020.2612'); await foto(p, 'lote'); confere('lote ao lado: a tabela das unidades', (await p.$$('[data-teste=unidades-do-lote] tbody tr')).length === 4);
    await clicar(p, '[data-teste=unidades-do-lote] button', 'A8020.2612/03'); confere('a unidade abre ao lado', (await p.$eval('[data-teste=detalhe-op]', e => e.dataset.op)) === 'A8020.2612/03');
    await clicar(p, DET + 'button', 'Ver o lote'); await clicar(p, DET + 'button', 'Marcar as 4 unidades'); confere('marcar o lote abre a barra', /4 selecionadas/.test(await texto(p, '.acn-barra-selecao')) && /Desmarcar as unidades/.test(await texto(p, DET)));
    await clicar(p, VISAO, 'Tabela', 700); const T = await linhaDa(p, 'Lote · 4 unidades'); confere('tabela: a linha do lote já vem marcada', await p.$eval(T + 'input[type=checkbox]', e => e.checked)); confere('tabela: importar no menu do lote', (await menuDe(p, T)).join() === 'Importar técnicos/equipes');
    await clicar(p, T + 'button', 'Ver unidades'); confere('tabela: as unidades abrem', (await p.$$('.acn-adp .acn-prod-tabela tbody tr')).length >= 4 && /A8020\.2612\/04/.test(await texto(p, '.acn-adp .acn-prod-tabela')));
    semErro(t);
  } finally { await t.browser.close(); }
}

async function acoes() {
  const t = await abrirEm('/producao'), { p } = t; const I = '[aria-label="Iniciar produção"] ', E = '[aria-label="Editar responsável"] ';
  const alertas = () => p.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]'));
  try {
    await clicar(p, CART('A8001.2612') + 'button', 'Iniciar'); await foto(p, 'iniciar');
    confere('iniciar: seriais, tipo, chassi e quem clicou já escolhido', /SN-EXEMPLO-1/.test(await texto(p, I)) && /Tipo: Adaptação · Chassi: 9BG/.test(await texto(p, I)), await texto(p, I));
    await clicar(p, I + 'button', 'Iniciar produção', 700); confere('iniciar sem BOX não grava', !patches(t).length && /BOX/.test((await alertas()).join()), await alertas());
    await clicar(p, I + '.acn-chips button', 'Dupla'); confere('dupla: dois técnicos', /Técnico 1/.test(await texto(p, I)) && /Técnico 2/.test(await texto(p, I)));
    await clicar(p, I + '.acn-chips button', 'Equipe'); await clicar(p, I + '.acn-adp-equipes button', 'Equipe Exemplo Norte'); confere('equipe: fica marcada', (await p.$eval(I + '.acn-adp-equipes [aria-pressed=true]', e => e.innerText)).includes('Norte'));
    await clicar(p, I + '.acn-box-seletor button'); await clicar(p, '[role=option], .acn-sm-op, .acn-box-seletor label', 'BOX 03'); await espera(300); confere('BOX ocupado: avisa e não impede', /BOX 03 já tem a OP/.test(await texto(p, I)), await texto(p, I));
    await clicar(p, I + '.acn-modal-rodape button', 'Iniciar produção', 2500); const g = patches(t);
    confere('iniciar: grava etapa, equipe e BOX', g.length === 1 && g[0].corpo.status_geral === 'Em Producao' && g[0].corpo.equipe_nome === 'Equipe Exemplo Norte' && JSON.stringify(g[0].corpo.boxes) === '["BOX 03"]', g); confere('iniciar: a janela fecha', !(await p.$(I.trim())));
    t.gravacoes.length = 0; await clicar(p, CART('A8002.2612') + 'button', 'Concluir', 700); confere('concluir pergunta antes', /Concluir a produção da OP A8002\.2612/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo-btn.primario', '', 2500);
    confere('concluir: grava só se ainda está na etapa', patches(t).length === 1 && /status_geral=eq\.Em Producao/.test(patches(t)[0].url) && patches(t)[0].corpo.status_geral === 'Aguardando Liberacao Comercial', patches(t));
    t.gravacoes.length = 0; await item(p, CART('A8002.2612'), 'Pausar'); await espera(800); confere('pausar', patches(t).length === 1 && patches(t)[0].corpo.pausado === true, patches(t));
    t.gravacoes.length = 0; await clicar(p, CART('A8003.2612') + 'button', 'Retomar', 1500); confere('retomar', patches(t).length === 1 && patches(t)[0].corpo.pausado === false, patches(t));
    t.gravacoes.length = 0; await clicar(p, CART('A8005.2612') + 'button', 'Iniciar retrabalho', 1500); confere('iniciar retrabalho', patches(t)[0]?.corpo.status_geral === 'Em Retrabalho', patches(t));
    t.gravacoes.length = 0; await clicar(p, CART('A8006.2612') + 'button', 'Concluir', 700); await clicar(p, '.acn-dialogo-btn.primario', '', 2000); confere('concluir retrabalho', patches(t)[0]?.corpo.obs_reprovacao_cq === null, patches(t));
    t.gravacoes.length = 0; await item(p, CART('A8001.2612'), 'Prioridade'); confere('prioridade: pede o número com o de agora', /Prioridade de A8001\.2612 no dia/.test(await texto(p, '.acn-dialogo'))); await p.evaluate(() => { const i = document.querySelector('.acn-dialogo input, .acn-dialogo textarea'); const s = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; s.call(i, '3'); i.dispatchEvent(new Event('input', { bubbles: true })); }); await clicar(p, '.acn-dialogo-btn.primario', '', 1200); confere('prioridade: grava', patches(t)[0]?.corpo.prioridade_dia === 3, patches(t));
    t.gravacoes.length = 0; await item(p, CART('A8002.2612'), 'Editar responsável'); await foto(p, 'responsavel'); confere('editar responsável: mostra o atual', /Atual: Técnico Exemplo Um/.test(await texto(p, E))); await clicar(p, E + '.acn-chips button', 'Equipe'); await clicar(p, E + '.acn-adp-equipes button', 'Equipe Exemplo Sul'); await clicar(p, E + 'button', 'Salvar alteração', 1500); confere('editar responsável: grava', patches(t)[0]?.corpo.equipe_nome === 'Equipe Exemplo Sul' && !(await p.$(E.trim())), patches(t));
    await item(p, CART('A8002.2612'), 'BOX do carro'); await foto(p, 'box'); confere('BOX: a janela diz o de agora', /Agora:\s*BOX 03/.test(await texto(p, '[aria-label="BOX do carro"]')), await texto(p, '[aria-label="BOX do carro"]')); await clicar(p, '[aria-label="BOX do carro"] button', 'Cancelar');
    await item(p, CART('A8002.2612'), 'Equipe'); await espera(700); confere('equipe da OP abre', !!(await p.$('.modal-overlay'))); await p.evaluate(() => document.querySelector('.modal-overlay .acn-fechar')?.click()); await espera(600);
    await item(p, CART('A8001.2612'), 'Anexos (1)'); await espera(600); confere('anexos abre, e clicar dentro não abre a OP', /Desenho de exemplo/.test(await texto(p, '.modal-overlay')) && !/#\/op\//.test(await hash(p))); await p.evaluate(() => document.querySelector('.modal-overlay .acn-fechar')?.click()); await espera(600);
    await clicar(p, CART('A8001.2612') + '[aria-label="Dar um recado sobre esta OP"]', '', 1000); confere('recado: as frases prontas', /Em execução, dentro do prazo/.test(await texto(p, '.modal-overlay'))); await p.evaluate(() => document.querySelector('.modal-overlay .acn-fechar')?.click()); await espera(600);
    await item(p, CART('A8001.2612'), 'Devolver ao PCP'); confere('devolver abre a janela de sempre', !!(await p.$('#dvo-categoria'))); await clicar(p, '.modal-overlay button', 'Cancelar', 700);
    await clicar(p, CART('A8008.2612') + 'button', 'Viagem', 1500); confere('a viagem abre', /Viagem de exemplo/.test(await p.evaluate(() => document.querySelector('.modal-overlay')?.innerText + [...document.querySelectorAll('.modal-overlay input')].map(i => i.value).join()))); await p.keyboard.press('Escape'); await p.evaluate(() => { [...document.querySelectorAll('.modal-overlay button')].find(b => /^(Fechar|Cancelar)$/.test(b.innerText.trim() || b.getAttribute('aria-label') || ''))?.click(); }); await espera(700); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem salvar', 700);
    await clicar(p, CART('A8001.2612') + '.acn-vn-kc-codigo', '', 1500); confere('clicar no número abre a OP', /#\/op\//.test(await hash(p)), await hash(p)); await p.goBack(); await espera(900); confere('o Voltar traz o quadro', !!(await p.$('.acn-adp .acn-vn-quadro')) && /#\/producao/.test(await hash(p)));
    semErro(t);
  } finally { await t.browser.close(); }
}

async function lotes() {
  const t = await abrirEm('/producao?ver=tabela'), { p } = t; const B = '.acn-barra-selecao ';
  const marcar = async c => { const L = await linhaDa(p, c); await p.click(L + 'input[type=checkbox]'); await espera(200); };
  try {
    await marcar('A8001.2612'); await marcar('A8007.2612'); await marcar('A8002.2612'); await foto(p, 'selecao'); confere('barra: conta as marcadas', /3 selecionadas/.test(await texto(p, B)));
    await clicar(p, B + 'button', 'Atribuir'); confere('atribuir: a janela da seleção', /3 OP\(s\) selecionada\(s\)/.test(await texto(p, '[aria-label="Importar técnicos e equipes"]'))); await clicar(p, '[aria-label="Importar técnicos e equipes"] button', 'Cancelar');
    await clicar(p, B + 'button', 'Iniciar produção em lote', 700); confere('iniciar em lote pergunta só das que aguardam', /Iniciar produção de 2 OP/.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo')); await clicar(p, '.acn-dialogo-btn.primario', '', 2500); confere('iniciar em lote grava as duas e limpa a seleção', patches(t).length === 2 && !(await p.$(B.trim())), patches(t));
    t.gravacoes.length = 0; await marcar('A8002.2612'); await marcar('A8001.2612'); await clicar(p, B + 'button', 'Concluir em lote', 700); confere('concluir em lote pergunta', /Concluir a produção de 1 OP/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo-btn.primario', '', 2500); confere('concluir em lote grava', patches(t).length === 1, patches(t));
    await marcar('A8001.2612'); await clicar(p, B + 'button', 'Limpar seleção'); confere('limpar', !(await p.$(B.trim()))); semErro(t);
  } finally { await t.browser.close(); }
}

async function filtros() {
  const t = await abrirEm('/producao?ver=lista'), { p } = t; const chip = r => clicar(p, '.acn-adp-topo .acn-filtros button', r, 500), n = async () => (await codigos(p)).length;
  try {
    const todos = await n(); await chip('Envio'); confere('fila Envio', (await codigos(p)).join() === 'A8010.2612', await codigos(p)); await chip('Serralheria'); const s = await codigos(p); await chip('Todas'); confere('fila Todas soma o envio', (await n()) === todos + 1, { todos, agora: await n(), s });
    await chip('Adaptação'); await p.select('.acn-prod-f-status', 'Em Producao'); await espera(400); confere('status', (await codigos(p)).every(c => ['A8002.2612', 'A8003.2612', 'A8004.2612', 'A8020.2612'].includes(c)), await codigos(p));
    await p.select('.acn-prod-f-tecnico', 'Técnico Exemplo Um'); await espera(400); confere('técnico', !(await codigos(p)).includes('A8004.2612') && (await n()) === 3, await codigos(p)); await clicar(p, '.acn-adp-topo button', 'Limpar filtros'); confere('limpar filtros', (await n()) === todos);
    await clicar(p, '.acn-adp-topo button', 'Mais filtros'); await p.type('#prod-f-cliente', 'vale azul'); await espera(400); confere('cliente', (await codigos(p)).join() === 'A8002.2612', await codigos(p)); await clicar(p, '.acn-adp-topo button', 'Limpar filtros');
    await p.evaluate(d => { const i = document.querySelector('#prod-f-de'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, d); i.dispatchEvent(new Event('input', { bubbles: true })); }, dados.dia(10)); await espera(400); confere('entrega a partir de', (await codigos(p)).sort().join() === 'A8006.2612,A8008.2612', await codigos(p)); await clicar(p, '.acn-adp-topo button', 'Limpar filtros');
    await abrirItem(p, 'A8001.2612'); await p.type('.acn-adp-topo .acn-vn-busca input', '9BGEXEMPLO'); await espera(500); confere('a busca acha pelo chassi', (await codigos(p)).join() === 'A8020.2612', await codigos(p)); confere('filtrar não fecha o detalhe, e a OP continua com os botões', /não está mais na fila/.test(await texto(p, DET)) && (await textos(p, DET + '.acn-vn-acoes button')).includes('Iniciar'));
    await p.type('.acn-adp-topo .acn-vn-busca input', 'zzz'); await espera(400); confere('sem resultado diz isso', /Nenhuma OP encontrada para os filtros/.test(await texto(p, '.acn-adp .acn-vn-itens'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function demandas() {
  const t = await abrirEm('/producao'), { p } = t;
  try {
    confere('o número diz quanto espera o setor', /Demandas e histórico 2/.test(await texto(p, VISAO)), await textos(p, VISAO)); await clicar(p, VISAO, 'Demandas e histórico', 1200); await foto(p, 'demandas'); const x = await texto(p, '.acn-adp-apoio');
    confere('análises, demandas, histórico aberto e o rodapé', /Análise de Licitações/.test(x) && /Conferir o suporte/.test(x) && /Logs de Movimentação/.test(x) && /Demandas Recebidas/.test(x), x.slice(0, 400));
    await p.evaluate(() => { location.hash = '#/calendario'; }); await espera(1200); await p.evaluate(() => { location.hash = '#/producao'; }); await espera(2500); confere('esta visão não fica lembrada', !!(await p.$('.acn-adp .acn-vn-quadro'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function falha() {
  const t = await abrirEm('/producao', { simular: (u, r) => /\/oples\?|producao_equipes/.test(u) ? { status: 500, body: { message: 'falha de prova' } } : dados.simular(u, r) }), { p } = t;
  try {
    await foto(p, 'falha'); let x = await texto(p, '.acn-adp'); confere('leitura recusada: faixa com Tentar de novo, e nada diz que está vazio', /Não foi possível ler as OPs da Produção/.test(x) && /Tentar de novo/.test(x) && !/Nenhuma OP/.test(x), x.slice(0, 400));
    for (const v of ['Lista', 'Tabela']) { await clicar(p, VISAO, v, 700); x = await texto(p, '.acn-adp'); confere(v + ': idem', !/Nenhuma OP em produção/.test(x) && /veja o aviso no alto/.test(x), x.slice(0, 400)); } semErro(t);
  } finally { await t.browser.close(); }
}

async function telecom() {
  const radio = { ...O.atrasada, id: O.atrasada.id, opl: 'A8901.2612', tipo_projeto: 'Radio', itens_vendidos: [], status_geral: 'Aguardando Inicio Producao' };
  const mista = { ...O.semDono, opl: 'A8902.2612', status_geral: 'Aguardando Inicio Producao', itens_vendidos: [{ nome: 'RÁDIO', quantidade: 1, setor: 'Telecom' }, { nome: 'SIRENE', quantidade: 1, setor: 'Almoxarifado' }] };
  const t = await abrirEm('/telecom/instalacao', { simular: (u, r) => { const x = dados.simular(u, r); return /\/oples\?.*Em Retrabalho.*select=\*|\/oples\?.*select=\*.*Em Retrabalho/.test(u) ? { body: [radio, mista] } : x; } }), { p } = t;
  try {
    await foto(p, 'telecom'); confere('telecom: o quadro só com o rádio e a mista, sem a escolha da fila', (await textos(p, '[data-teste=cartao-op] .acn-vn-kc-codigo')).join() === 'A8901.2612,A8902.2612' && !/Fabricação/.test(await texto(p, '.acn-adp-topo')), await textos(p, '[data-teste=cartao-op]'));
    confere('telecom: a mista diz a parte de cada setor', /OP mista · sua parte: Telecom · Adaptação ainda instala/.test(await texto(p, CART('A8902.2612'))), await texto(p, CART('A8902.2612')));
    confere('telecom: continua com as abas dele', /Separação e envio/.test(await texto(p, '.acn-set-abas'))); const c = await p.$eval('.acn-adp-dentro', e => { const r = e.getBoundingClientRect(); return { b: r.bottom, h: innerHeight }; }); confere('telecom: o quadro cabe na altura da janela', c.b <= c.h, c);
    await clicar(p, VISAO, 'Lista', 700); confere('telecom: a visão vai ao endereço dele', /#\/telecom\/instalacao\?ver=lista/.test(await hash(p)), await hash(p)); await abrirItem(p, 'A8901.2612'); await foto(p, 'telecom-lista'); await item(p, DET, 'Devolver ao PCP'); confere('telecom: devolver', !!(await p.$('#dvo-categoria'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function abas() {
  const t = await abrirEm('/producao/veicular'), { p } = t;
  try {
    for (const [a, r] of [['veicular', /OS-9003\/2026/], ['agenda', /A8501\.2612/], ['voucher', /Vouchers? emitidos/i], ['equipes', /Equipe Exemplo Norte/]]) { await p.evaluate(x => { location.hash = '#/producao/' + x; }, a); await espera(1500); confere(a + ': mostra o que é dela', r.test(await texto(p, '.acn-adp .acn-vn-conteudo')), (await texto(p, '.acn-adp .acn-vn-conteudo')).slice(0, 300)); confere(a + ': sem a barra da fila', !(await p.$('[data-teste=resumo-da-fila]'))); }
    await clicar(p, '.acn-vn-abas .acn-aba', 'Produção', 1500); confere('a volta à Produção', !!(await p.$('.acn-adp .acn-vn-quadro'))); semErro(t);
  } finally { await t.browser.close(); }
}

async function saiu() {
  let foi = false;
  const t = await abrirEm('/producao?ver=lista', { simular: (u, r) => { const x = dados.simular(u, r); return foi && x && Array.isArray(x.body) && /\/oples\?/.test(u) ? { body: x.body.filter(o => !/A8020|A8002/.test(o.opl)) } : x; }, escritaSimulada: (u, m) => { if (m === 'PATCH') foi = true; return { status: m === 'POST' ? 201 : 200, body: [{ id: 'x' }] }; } }), { p } = t;
  try {
    await clicar(p, '.acn-adp .acn-vn-item-lado button', 'Ver as 4'); await abrirItem(p, 'A8020.2612/02'); await clicar(p, '.acn-adp .acn-vn-item-lado button', 'Ocultar'); confere('recolher o lote com a unidade aberta leva ao lote', !!(await p.$('[data-teste=detalhe-lote]')) && !/não está mais na fila/.test(await texto(p, DET)));
    const J = '[aria-label="Importar técnicos e equipes"] '; await clicar(p, DET + 'button', 'Importar'); await p.type(J + 'textarea', 'EXE0A01\tTécnico Exemplo Um'); await espera(300); await clicar(p, J + 'button', 'Confirmar', 3000); await clicar(p, J + 'button', 'Fechar');
    confere('o lote saiu da fila: fica sem os botões que gravam', /Este lote saiu da fila/.test(await texto(p, DET)) && !/Importar técnicos|Marcar as/.test(await texto(p, DET)), await texto(p, DET)); await clicar(p, '[data-teste=unidades-do-lote] button', 'A8020.2612/01', 1500); confere('e a unidade abre na janela da OP', /#\/op\//.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}

const OSD = '[data-teste=detalhe-os] ', PASSOS_OS = { 'OS-9001/2026': 'Definir data', 'OS-9002/2026': '', 'OS-9003/2026': 'Chegou|Remarcar', 'OS-9004/2026': 'Iniciar', 'OS-9005/2026': 'Inserir materiais', 'OS-9006/2026': '', 'OS-9007/2026': 'Concluir|Equipe', 'OS-9008/2026': 'Observação|Itens|Concluir|Equipe' };
const osGravadas = t => t.gravacoes.filter(g => g.metodo === 'PATCH' && /sac_ordens_servico/.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo) }));
async function veicular() {
  const t = await abrirEm('/producao/veicular'), { p } = t; const J = n => `[aria-label="${n}"] `;
  const passo = async (os, b) => { t.gravacoes.length = 0; await abrirItem(p, os); await clicar(p, OSD + '.acn-vn-acoes button', b, 700); };
  try {
    await foto(p, 'sac'); confere('sac: os grupos', (await textos(p, '.acn-adp .acn-vn-grupo')).map(x => x.toLowerCase()).join('|') === 'pedem ação da adaptação · 5|aguardando o sac · 3', await textos(p, '.acn-adp .acn-vn-grupo')); confere('sac: a faixa do veículo que não chegou', /1 OS\(s\) — veículo não chegou/.test(await texto(p, '.acn-pcp-faixas')));
    for (const [os, b] of Object.entries(PASSOS_OS)) { await abrirItem(p, os); const l = (await textos(p, OSD + '.acn-vn-acoes button')); confere(os + ': os botões da etapa', l.join('|') === ['Ver o relato', b].filter(Boolean).join('|'), l); }
    await foto(p, 'sac-detalhe'); const d = await texto(p, OSD); confere('sac: relato, observações, itens, quem executa e o que falta', /Sirene falha quando chove/.test(d) && /Cliente pede urgência/.test(d) && /Sirene de exemplo/.test(d) && /Equipe Exemplo Norte \(equipe\)/.test(d) && /sem modelo/.test(d) && /Revisão pendente/.test(d), d);
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'sac-tabela'); confere('sac: a Tabela vai ao endereço e tem as sete colunas', /veicular\?ver=tabela/.test(await hash(p)) && (await p.$$('.acn-adp thead th')).length === 7, await hash(p));
    for (const [os, b] of Object.entries(PASSOS_OS)) { const L = await linhaDa(p, os); confere(os + ': os mesmos botões na Tabela', (await textos(p, L + 'td:last-child button')).join('|') === ['Ver o relato', b].filter(Boolean).join('|')); }
    await clicar(p, VISAO, 'Lista', 700);
    await passo('OS-9001/2026', 'Ver o relato'); confere('ver: a janela de leitura', /Sirene falha/.test(await texto(p, J('Detalhes da OS')))); await clicar(p, J('Detalhes da OS') + '.acn-modal-rodape button', 'Fechar');
    await passo('OS-9003/2026', 'Remarcar'); await foto(p, 'sac-remarcar'); confere('remarcar: a data de antes', /Data anterior/.test(await texto(p, J('Definir data de recebimento')))); await clicar(p, J('Definir data de recebimento') + 'button', 'Confirmar', 1500); confere('remarcar grava', osGravadas(t)[0]?.corpo.status === 'Aguardando Aceite SAC' && !(await p.$(J('Definir data de recebimento').trim())), osGravadas(t));
    await passo('OS-9003/2026', 'Chegou'); confere('chegou: diz o próximo passo', /Próximo status:\s*Verificação e Orçamento/.test(await texto(p, J('Confirmar chegada')))); await clicar(p, J('Confirmar chegada') + 'button', 'Confirmar Chegada', 1500); confere('chegou grava conferindo a etapa', osGravadas(t)[0]?.corpo.status === 'Verificação e Orçamento' && /status=eq\.Provisionada/.test(osGravadas(t)[0].url), osGravadas(t));
    await passo('OS-9005/2026', 'Inserir materiais'); await foto(p, 'sac-materiais'); await clicar(p, J('Verificação e orçamento') + 'button', 'Adicionar Item'); confere('materiais: já vem com o orçado e acrescenta linha', (await p.$$(J('Verificação e orçamento') + 'tbody tr')).length === 2 && /350,00/.test(await texto(p, J('Verificação e orçamento') + 'tfoot'))); await clicar(p, J('Verificação e orçamento') + 'button', 'Enviar para', 1500); confere('materiais grava', osGravadas(t)[0]?.corpo.valor_orcamento === 350, osGravadas(t));
    await passo('OS-9004/2026', 'Iniciar'); await foto(p, 'sac-iniciar'); await clicar(p, J('Iniciar manutenção') + '.acn-chips button', 'Dupla'); confere('iniciar: head line e auxiliar', /Head Line \(Técnico 1\)/.test(await texto(p, J('Iniciar manutenção'))) && /Auxiliar/.test(await texto(p, J('Iniciar manutenção')))); await clicar(p, J('Iniciar manutenção') + '.acn-chips button', 'Equipe'); await clicar(p, '.acn-adp-equipes button', 'Equipe Exemplo Sul'); await clicar(p, J('Iniciar manutenção') + '.acn-modal-rodape button', 'Iniciar', 1500); confere('iniciar grava', osGravadas(t)[0]?.corpo.equipe_nome === 'Equipe Exemplo Sul' && osGravadas(t)[0].corpo.status === 'Em Execução', osGravadas(t));
    await passo('OS-9008/2026', 'Observação'); await p.type(J('Observação de produção') + 'textarea', 'nota de prova'); await clicar(p, J('Observação de produção') + 'button', 'Salvar', 1500); confere('observação grava', osGravadas(t)[0]?.corpo.observacoes_manutencao === 'nota de prova', osGravadas(t));
    await passo('OS-9008/2026', 'Itens'); await clicar(p, J('Conferência de itens') + 'button', 'Salvar Itens', 1500); confere('itens grava', osGravadas(t)[0]?.corpo.materiais_utilizados?.length === 1, osGravadas(t));
    await passo('OS-9008/2026', 'Equipe'); await foto(p, 'sac-equipe'); confere('equipe: responsáveis e apoios', /RESPONSÁVEIS/i.test(await texto(p, J('Equipe da OS'))) && /Técnica Exemplo Dois/.test(await texto(p, J('Equipe da OS')))); await clicar(p, J('Equipe da OS') + '.acn-modal-rodape button', 'Fechar');
    await passo('OS-9008/2026', 'Concluir'); await clicar(p, J('Concluir manutenção') + 'button', 'Concluir manutenção', 1500); confere('concluir grava quando bate com o orçado', !!osGravadas(t)[0]?.corpo.data_conclusao_manutencao && osGravadas(t)[0].corpo.revisao_pendente === false, osGravadas(t)); semErro(t);
  } finally { await t.browser.close(); }
}

async function outras() {
  const t = await abrirEm('/producao/agenda'), { p } = t; const feitas = (m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url));
  try {
    await foto(p, 'agenda'); await clicar(p, '.acn-prod-ag-item button', 'Agendar'); const A = '[aria-label="Agendar manutenção"] '; await foto(p, 'agendar'); confere('agendar: diz a OP', /A8501\.2612/.test(await texto(p, A)));
    await p.evaluate((s, d) => { const i = document.querySelector(s); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, d); i.dispatchEvent(new Event('input', { bubbles: true })); }, A + 'input[type=date]', dados.dia(4)); await clicar(p, A + 'button', 'Tarde'); await clicar(p, A + 'button', 'Confirmar', 2000); confere('agendar grava o dia e muda a OP', JSON.parse(feitas('POST', /agendamentos_manutencao/)[0]?.corpo || '[{}]')[0].periodo === 'Tarde' && patches(t)[0]?.corpo.status_geral === 'Manutenção Agendada', t.gravacoes.map(g => g.url));
    await p.focus('.acn-prod-cal-chip.clicavel'); await p.keyboard.press('Enter'); await espera(500); confere('cancelar agendamento, também pelo teclado, pergunta', /Cancelar agendamento de A8503\.2612/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo-btn.primario, .acn-dialogo-btn.perigo', '', 1500); confere('cancelar grava', feitas('DELETE', /agendamentos_manutencao/).length === 1);
    await clicar(p, '.acn-adp button', 'Lista'); await foto(p, 'agenda-lista'); confere('agenda em lista', (await p.$$('.acn-adp .acn-prod-tabela tbody tr')).length === 2 && /Trazer a chave/.test(await texto(p, '.acn-adp .acn-prod-tabela'))); confere('agenda imprime', (await textos(p, '.acn-adp button')).includes('Imprimir'));
    await p.evaluate(() => { location.hash = '#/producao/voucher'; }); await espera(1200); await p.select('.acn-adp select', 'Lavagem'); await p.type('.acn-adp input[placeholder^="Ex: PV"]', 'A8002.2612'); await clicar(p, '.acn-adp button', 'Adicionar Veículo'); confere('voucher: linha nova', (await p.$$('.acn-prod-itens tbody tr')).length === 2); await clicar(p, '.acn-adp button', 'Salvar Voucher', 1500); confere('voucher grava', JSON.parse(feitas('POST', /vouchers_servico/)[0]?.corpo || '[{}]')[0].numero_pvop === 'A8002.2612');
    await clicar(p, '.acn-adp [aria-label="Gerenciar tipos de serviço"]'); await foto(p, 'voucher'); confere('voucher: os tipos', /Guincho/.test(await texto(p, '.acn-prod-tipos'))); await clicar(p, '.acn-adp [aria-label="Excluir"]'); confere('voucher: excluir pergunta', /Excluir este voucher/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar');
    await p.evaluate(() => { location.hash = '#/producao/equipes'; }); await espera(1200); await clicar(p, '.acn-adp button', 'Editar'); const E = '[aria-label="Editar equipe"] '; await foto(p, 'equipe-editar'); confere('equipe: os membros', /Técnica Exemplo Dois/.test(await texto(p, E))); await clicar(p, E + '[aria-label="Remover membro"]'); await clicar(p, E + 'button', 'Salvar Alterações', 1500); confere('equipe grava sem o membro', JSON.parse(feitas('PATCH', /producao_equipes/)[0]?.corpo || '{"membros":[]}').membros.length === 1);
    await clicar(p, '.acn-adp button', 'Nova Equipe'); confere('equipe nova abre', !!(await p.$('[aria-label="Nova equipe"]'))); await clicar(p, '[aria-label="Nova equipe"] button', 'Cancelar'); await clicar(p, '.acn-adp [aria-label="Excluir"]'); confere('equipe: excluir pergunta', /Excluir equipe "Equipe Exemplo Norte"/.test(await texto(p, '.acn-dialogo'))); semErro(t);
  } finally { await t.browser.close(); }
}

const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/producao', o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz = '.acn-adp') => { await foto(p, `${nome}-${parte}`); const r = (await medir(p, raiz)).filter(x => !(parte === 'agenda' && o.largura < 640 && /^alvo \d+x40 «A8503/.test(x)));   /* sete dias em 340 px: o mesmo cancelar está, inteiro, na visão Lista */ confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try {
    await mede('quadro');
    if (o.largura < 640) { confere(nome + ': uma coluna por vez, na primeira que tem OP', (await textos(p, '.acn-adp .acn-vn-coluna h4')).join() === 'Atrasadas' && (await textos(p, '.acn-set-bt')).length === 6); await clicar(p, '.acn-set-bt', 'Esta semana', 500); await mede('quadro-semana'); }
    await clicar(p, VISAO, 'Lista', 700); await mede('lista'); await abrirItem(p, 'A8006.2612'); await mede('detalhe'); if (estreito) { confere(nome + ': um de cada vez, e a barra sai do caminho', !(await textos(p, ITEM)).length && !(await textos(p, '.acn-adp-topo .acn-vn-busca')).length); await clicar(p, '.acn-vn-voltar', ''); }
    await abrirItem(p, 'A8020.2612'); await mede('lote'); if (estreito) await clicar(p, '.acn-vn-voltar', '');
    await clicar(p, VISAO, 'Tabela', 900); await mede('tabela'); if (!estreito) confere(nome + ': o botão da linha aparece inteiro, sem rolar a tabela', await p.$eval('.acn-adp .acn-prod-tabela tbody .acn-b-primario', e => { const r = e.getBoundingClientRect(), t = e.closest('.acn-rolagem').getBoundingClientRect(); return r.left >= t.left && r.right <= t.right + 1; })); await clicar(p, VISAO, 'Quadro', 700); await clicar(p, CART('A8001.2612') + 'button', 'Iniciar', 700); await clicar(p, '[aria-label="Iniciar produção"] .acn-chips button', 'Equipe'); await mede('iniciar', '[aria-label="Iniciar produção"]'); await clicar(p, '[aria-label="Iniciar produção"] .acn-modal-rodape button', 'Cancelar'); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem salvar');
    for (const a of ['veicular', 'agenda', 'voucher', 'equipes']) { await p.evaluate(x => { location.hash = '#/producao/' + x; }, a); await espera(1200); await mede(a); if (a === 'veicular') { await abrirItem(p, 'OS-9008/2026'); await mede('os'); await clicar(p, OSD + '.acn-vn-acoes button', 'Itens'); await mede('os-itens', '[aria-label="Conferência de itens"]'); await clicar(p, '[aria-label="Conferência de itens"] button', 'Cancelar'); } }
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { visoes, lote, acoes, lotes, filtros, demandas, falha, saiu, veicular, outras, telecom, abas, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
