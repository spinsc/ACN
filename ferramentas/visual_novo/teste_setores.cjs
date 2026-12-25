// Testa Serralheria, Chicotes e Laboratório no visual novo (etapa 7), e a mesma peça dentro do Telecom e do Compras. Dados INVENTADOS e toda gravação bloqueada.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_setores.cjs      SO=lista|acoes|lab|ofi|relatorios|falha|dentro|compras|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('./setores_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '.acn-setor .acn-vn-item, .acn-set tbody tr td, .acn-setor .acn-empty, .acn-kpi, .acn-set-hdr-controles';
const ESCRITA = (u, m, corpo, cab) => { const x = { id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }; return { status: m === 'POST' ? 201 : 200, body: /object\+json/.test((cab || {}).accept || '') ? x : [x] }; };
async function abrirEm(rota, o = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoSetor: 'lista', simular: dados.simular, escritaSimulada: ESCRITA, ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 40000 }); await espera(1800);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(700); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 500) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase().startsWith(q.toLowerCase()) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(i.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'set-' + n + '.png') }) : null);
const DET = '.acn-setor .acn-vn-detalhe ', ITEM = '.acn-setor .acn-vn-item-abrir', MENU = '[role=menuitem]', VISAO = '.acn-setor .acn-vn-visao button', ABA = '.acn-setor .acn-vn-abas [role=tab]', J = n => `[role=dialog][aria-label="${n}"] `;
const hash = p => p.evaluate(() => location.hash);
const marcar = async (p, alvo, nome) => { await p.evaluate((s, q) => { document.querySelectorAll('[data-n=x]').forEach(e => { delete e.dataset.n; }); const e = [...document.querySelectorAll(s)].find(x => x.innerText.includes(q)); if (e) e.dataset.n = 'x'; }, alvo, nome); return '[data-n=x] '; };
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(200); return l; };
const item = async (p, raiz, r) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 250); await clicar(p, MENU, r, 900); };
const semErro = t => confere('sem erro de página', !t.falhasDePagina.filter(x => !/SecurityError.*localStorage/.test(x)).length, t.falhasDePagina);
const { SERRALHERIA: S, LABORATORIO: B, OFIS } = dados;
const gravou = (t, m, r) => t.gravacoes.filter(g => g.metodo === m && r.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo || 'null') }));

const passos = async (p, raiz = DET + '.acn-vn-acoes ') => (await textos(p, raiz + '.acn-b')).filter(x => !/^Mais/.test(x));
const PASSOS = { 'A911': 'Iniciar', 'A912': 'Iniciar', 'A913': 'Observação|Concluir|Pausar', 'A914': 'Observação|Concluir|Retomar', 'A915': 'Iniciar', 'A916': 'Ver o histórico' };
async function lista() {
  const t = await abrirEm('/serralheria'), { p } = t;
  try {
    await foto(p, 'lista'); confere('duas abas, na moldura nova', (await textos(p, ABA)).join('|') === 'Demandas Ativas|Relatórios' && !!(await p.$('.acn-vn-tela')), await textos(p, ABA));
    confere('grupos pela situação, concluídas recolhidas', (await textos(p, '.acn-setor .acn-vn-grupo')).map(x => x.toLowerCase()).join('|') === 'em andamento · 1|pausadas · 1|pendentes · 3|concluídas · 1' && (await textos(p, ITEM)).length === 5, await textos(p, '.acn-setor .acn-vn-grupo'));
    confere('a lista diz tempo, pausa, ajuste e liberação parcial', /A913.*\d\d:\d\d:\d\d/.test(await texto(p, ITEM)) && /A914.*Pausada/.test(await texto(p, ITEM)) && /A912.*Refazer a furação.*AJUSTE/.test(await texto(p, ITEM)) && /LIB\. PARCIAL BOM/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await clicar(p, '.acn-setor .acn-vn-grupo', 'Concluídas'); for (const [c, b] of Object.entries(PASSOS)) { await clicar(p, ITEM, c, 500); const x = (await passos(p)).join('|'); confere('detalhe, próximos passos: ' + c, x === b, x); }
    await clicar(p, ITEM, 'A913'); await foto(p, 'detalhe'); const d = await texto(p, DET.trim()); confere('detalhe: descrição, anexo, observação, dados e histórico', /Suporte de exemplo 3/.test(d) && /desenho\.pdf/.test(d) && /medidas/.test(d) && /Falta pintar/.test(d) && /2 un/.test(d) && /PCP → Serralheria/.test(d) && /Iniciado\. Responsável/.test(d) && /Técnico Exemplo/.test(d), d);
    confere('detalhe: menu', (await menuDe(p, DET)).join('|') === 'Abrir a OP|Resumo da demanda|Imprimir demanda', await menuDe(p, DET)); await item(p, DET, 'Resumo da demanda'); confere('a janela Resumo tem as mesmas linhas', /Solicitado por Pessoa Exemplo/.test(await texto(p, J('Resumo da demanda'))) && /Prioridade Média/.test(await texto(p, J('Resumo da demanda'))) && /desenho\.pdf/.test(await texto(p, J('Resumo da demanda'))), await texto(p, J('Resumo da demanda'))); await foto(p, 'resumo'); await clicar(p, J('Resumo da demanda') + 'button', 'Fechar');
    await p.type('.acn-set-ld .acn-vn-busca input', 'furacao'); await espera(400); confere('a busca acha sem acento e o detalhe aberto fica', (await textos(p, ITEM)).length === 1 && /A913/.test(await texto(p, DET + 'h1'))); await clicar(p, '.acn-set-ld [aria-label="Limpar a busca"]');
    await clicar(p, VISAO, 'Tabela', 700); await foto(p, 'tabela'); confere('tabela: as colunas de sempre e o endereço', (await textos(p, '.acn-setor .acn-tabela.acn-densa')).length === 1 && (await p.evaluate(() => [...document.querySelector('.acn-setor .acn-tabela').querySelectorAll('th')].map(x => x.innerText.trim().toLowerCase()).join('|'))) === 'data|op ref.|descrição|status|responsável|timer (h úteis)|kpi|ações' && /ver=tabela/.test(await hash(p)), await hash(p));
    confere('tabela: concluídas atrás do botão', /Mostrar Concluídas \(1\)/.test(await texto(p, '.acn-set-concluidas'))); await clicar(p, '.acn-set-concluidas'); for (const [c, b] of Object.entries(PASSOS)) { const r = await marcar(p, '.acn-setor .acn-tabela tbody tr', c + '.2612'); const x = (await textos(p, r + '.acn-set-celula-acoes .acn-b')).filter(y => !/^Imprimir/.test(y)).join('|'); confere('tabela, os mesmos passos: ' + c, x === b, x); }
    confere('tabela: Resumo e Imprimir em cada linha', (await textos(p, '.acn-setor .acn-tabela [aria-label="Imprimir demanda"]')).length === 6 && (await textos(p, '.acn-setor .acn-set-desc-cel .acn-b')).filter(x => x === 'Resumo').length === 6);
    await clicar(p, '.acn-set-hdr-controles .acn-chips button', 'Pendente', 900); confere('o filtro lê só as pendentes', (await p.$$('.acn-setor .acn-tabela tbody tr')).length === 3); await clicar(p, '.acn-set-hdr-controles .acn-chips button', 'Todos', 900);
    confere('os quadros de baixo continuam', /Ordens de Fabricação Interna \(2\)/.test(await texto(p, '.acn-setor')) && !!(await p.$('.acn-setor .acn-dem')) && !!(await p.$('.acn-setor .acn-van-quadro, .acn-setor .acn-van-painel')) && /Histórico de Movimenta/.test(await texto(p, '.acn-setor')) && /Demandas Recebidas/.test(await texto(p, '.acn-setor')));
    await clicar(p, '.acn-setor button', 'Solicitar serviço de terceiro', 2500); confere('abre o pedido de serviço de terceiro', !!(await p.$('.modal-overlay'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function acoes() {
  const t = await abrirEm('/serralheria'), { p } = t; const g = () => gravou(t, 'PATCH', /demandas_setoriais/); const botao = async (c, b) => { await clicar(p, ITEM, c, 500); await clicar(p, DET + '.acn-vn-acoes button', b, 800); };
  try {
    await botao('A911', 'Iniciar'); await foto(p, 'iniciar'); confere('iniciar: diz a demanda', /descrição bem comprida/.test(await texto(p, J('Iniciar demanda')))); await clicar(p, J('Iniciar demanda') + '.acn-modal-rodape button', 'Iniciar', 1200); confere('iniciar grava', g()[0]?.corpo.status === 'Em Andamento' && !!g()[0].corpo.responsavel_nome && g()[0].corpo.logs_demanda.length === 1, g()[0]);
    await botao('A913', 'Observação'); await foto(p, 'observacao'); await por(p, '#set-obs', 'nota de prova'); await espera(200); await clicar(p, J('Observações e log') + 'button', 'Salvar', 1200); confere('observação grava com o histórico', g()[1]?.corpo.observacoes_execucao === 'nota de prova' && g()[1].corpo.logs_demanda.length === 2, g()[1]);
    await botao('A913', 'Pausar'); confere('pausar grava', g()[2]?.corpo.pausado === true, g()[2]); await botao('A914', 'Retomar'); confere('retomar grava', g()[3]?.corpo.pausado === false && g()[3].corpo.data_pausa === null, g()[3]);
    await botao('A913', 'Concluir'); confere('item do cadastro pergunta quanto foi produzido', /Quanto foi produzido/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button.primario, .acn-dialogo-btn.primario', '', 1200); confere('concluir grava a quantidade', g()[4]?.corpo.status === 'Concluido' && g()[4].corpo.quantidade_produzida === 2, g()[4]);
    await botao('A914', 'Concluir'); confere('sem item, só confirma', /Confirmar conclusão/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo button', 'Cancelar'); confere('cancelar não grava', g().length === 5);
    await clicar(p, '.acn-setor .acn-vn-grupo', 'Concluídas'); await botao('A916', 'Ver o histórico'); confere('histórico só para ler', /Iniciado/.test(await texto(p, J('Observações e log'))) && !(await p.$('#set-obs'))); semErro(t);
  } finally { await t.browser.close(); }
}
async function lab() {
  const t = await abrirEm('/laboratorio'), { p } = t; const os = () => gravou(t, 'PATCH', /sac_ordens_servico/), dem = () => gravou(t, 'PATCH', /demandas_setoriais/); const abrirD = async n => { await p.evaluate((s, q) => [...document.querySelectorAll(s)].find(b => b.innerText.includes(q))?.click(), ITEM, B[n].descricao.replace(/^\[.*?\] /, '')); await espera(500); };
  try {
    await foto(p, 'lab'); const E = ['Iniciar diagnóstico', 'Observação|Finalizar orçamento|Pausar', 'Iniciar reparo', 'Ver o histórico', 'Observação|Concluir reparo|Pausar'];
    for (let i = 0; i < 5; i++) { await abrirD(i); const x = (await passos(p)).join('|'); confere('laboratório, passos: ' + B[i].descricao, x === E[i], x); confere('e a OS aparece', /OS-950\d\/2026/.test(await texto(p, DET.trim())) && !/\[SAC-/.test(await texto(p, DET.trim()))); }
    await abrirD(3); confere('OS não é OP: o menu não oferece Abrir a OP', (await menuDe(p, DET)).join('|') === 'Resumo da demanda|Imprimir demanda', await menuDe(p, DET)); await foto(p, 'lab-reprovado'); confere('reprovada: alerta e nada a iniciar', /OS-9503\/2026 reprovada pelo cliente/.test(await texto(p, DET.trim())) && /REPROVADO/.test(await texto(p, DET.trim())));
    await abrirD(0); await clicar(p, DET + '.acn-vn-acoes button', 'Iniciar diagnóstico', 700); confere('a janela diz diagnóstico e a OS', /Iniciar diagnóstico SAC/.test(await texto(p, J('Iniciar demanda'))) && /OS-9501/.test(await texto(p, J('Iniciar demanda')))); await clicar(p, J('Iniciar demanda') + '.acn-modal-rodape button', 'Iniciar', 1200); confere('diagnóstico marca a OS', !!os()[0]?.corpo.data_inicio_diagnostico, os());
    await abrirD(1); await clicar(p, DET + '.acn-vn-acoes button', 'Finalizar orçamento', 700); await foto(p, 'orcamento'); await por(p, '#orc-laudo', 'troca'); await p.type('#orc-valor', '1500'); await clicar(p, J('Finalizar orçamento') + 'button', 'Finalizar e enviar', 1500); confere('orçamento grava na OS e conclui a demanda', os()[1]?.corpo.valor_orcamento === 1500 && os()[1].corpo.status === 'Orçamento Pronto' && dem().at(-1).corpo.status === 'Concluido', os()[1]);
    await abrirD(4); await clicar(p, DET + '.acn-vn-acoes button', 'Concluir reparo', 700); await clicar(p, '.acn-dialogo button.primario, .acn-dialogo-btn.primario', '', 1500); confere('reparo conclui a OS, conferindo a etapa', os()[2]?.corpo.status === 'Concluído' && /not\.in/.test(os()[2].url), os()[2]); semErro(t);
  } finally { await t.browser.close(); }
}
async function mudou() {   // com um filtro ligado a demanda muda de situação e sai da leitura: nenhum botão pode gravar de novo; e nada passa de um setor para o outro
  const d = JSON.parse(JSON.stringify(S)); const t = await abrirEm('/serralheria', { simular: (u, r) => { const e = (u.match(/setor_destino=eq\.(\w+)/) || [])[1], st = (u.match(/[?&]status=eq\.([^&]*)/) || [])[1]; return /\/demandas_setoriais\?/.test(u) && e === 'Serralheria' ? { body: d.filter(x => !st || x.status === st) } : dados.simular(u, r); }, escritaSimulada: (u, m, corpo, cab) => { if (m === 'PATCH' && /demandas_setoriais/.test(u)) { const x = d.find(y => u.includes(y.id)); if (x) Object.assign(x, JSON.parse(corpo)); } return ESCRITA(u, m, corpo, cab); } }), { p } = t;
  try {
    await clicar(p, '.acn-set-hdr-controles .acn-chips button', 'Pendente', 900); await clicar(p, ITEM, 'A911'); await clicar(p, DET + '.acn-vn-acoes button', 'Iniciar', 700); await clicar(p, J('Iniciar demanda') + '.acn-modal-rodape button', 'Iniciar', 1500); await foto(p, 'mudou');
    confere('mudou de situação: avisa e fica sem botão de gravar', /mudou de situação/.test(await texto(p, DET.trim())) && !(await passos(p)).length, await passos(p)); await clicar(p, DET + 'button', 'Ver todas', 1200); confere('Ver todas traz a demanda de agora', (await passos(p)).join('|') === 'Observação|Concluir|Pausar' && /Em Andamento/.test(await texto(p, DET.trim())), await passos(p));
    await p.type('.acn-set-ld .acn-vn-busca input', 'suporte'); await espera(300); await p.evaluate(() => { location.hash = '#/chicotes'; }); await espera(1800); confere('outro setor abre limpo', !(await p.$('.acn-setor .acn-vn-detalhe')) && (await p.$eval('.acn-setor .acn-vn-busca input', e => e.value)) === ''); await p.evaluate(() => { location.hash = '#/compras'; }); await p.waitForSelector('.acn-cpr .acn-setor .acn-vn-item', { timeout: 20000 }); await espera(800); confere('e o Compras não herda a busca', /Cotar chapa/.test(await texto(p, '.acn-setor .acn-vn-item')), await texto(p, '.acn-tabela.acn-densa'));
    await p.evaluate(() => { location.hash = '#/serralheria'; }); await espera(1800); await clicar(p, '.acn-setor .sec-hdr span', 'Serralheria — Demandas'); confere('recolher pelo título esconde a lista', !(await textos(p, '.acn-set-ld')).length); await clicar(p, '.acn-setor .sec-hdr span', 'Serralheria — Demandas'); confere('e abre de novo', !!(await textos(p, '.acn-set-ld')).length); semErro(t);
  } finally { await t.browser.close(); }
}
async function vazio() {   // setor sem demanda: o quadro encolhe e as demandas gerais aparecem sem rolar
  const t = await abrirEm('/chicotes'), { p } = t;
  try { await foto(p, 'vazio'); confere('sem demanda: diz e encolhe', /Nenhuma demanda/.test(await texto(p, '.acn-set-ld')) && await p.$eval('.acn-setor .acn-dem', e => e.getBoundingClientRect().top < innerHeight - 200)); semErro(t); } finally { await t.browser.close(); }
}
async function ofi() {
  const t = await abrirEm('/serralheria'), { p } = t;
  try {
    confere('OFI: os dois botões', (await textos(p, '.acn-alm-solic .acn-b')).join('|') === 'Iniciar|Concluir'); confere('OFI: vínculo e origem', /A911\.2612 — Cliente Exemplo/.test(await texto(p, '.acn-alm-solic')) && /reposição do Almoxarifado/.test(await texto(p, '.acn-alm-solic'))); await clicar(p, '.acn-alm-solic .acn-b', 'Concluir', 1000); confere('OFI: conclui', gravou(t, 'PATCH', /ofis/)[0]?.corpo.status === 'Concluida', gravou(t, 'PATCH', /ofis/));
    await p.evaluate(h => { location.hash = h; }, '#/serralheria/ofi/' + OFIS[0].id); await espera(1500); await foto(p, 'ofi'); confere('OFI: abre pelo endereço', /Chapa de reposição/.test(await texto(p, J('Ordem de fabricação interna'))) && !!(await p.$('[aria-label="Copiar o link desta OFI"]'))); await clicar(p, J('Ordem de fabricação interna') + 'button', 'Fechar', 800); confere('OFI: fechar volta à tela', /^#\/serralheria(\?.*)?$/.test(await hash(p)), await hash(p)); semErro(t);
  } finally { await t.browser.close(); }
}
async function relatorios() {
  const t = await abrirEm('/serralheria/relatorios'), { p } = t;
  try { await foto(p, 'relatorios'); confere('relatório: números', /TOTAL 6/i.test(await texto(p, '.acn-kpi')) && /CONCLUÍDAS 1/i.test(await texto(p, '.acn-kpi')), await textos(p, '.acn-kpi')); for (const [c, x] of [['Lista', /Tempo Útil/i], ['Atrasados', /Aberta há/i], ['Por OP', /OP: A911/], ['Por Responsável', /Técnico Exemplo/]]) { await clicar(p, '.acn-setor .acn-chips button', c); confere('relatório: ' + c, x.test(await texto(p, '.acn-setor')), (await texto(p, '.acn-setor')).slice(0, 300)); } await clicar(p, ABA, 'Demandas', 900); confere('volta às demandas', !!(await p.$('.acn-set-ld'))); semErro(t); } finally { await t.browser.close(); }
}
async function falha() {
  const t = await abrirEm('/serralheria', { simular: (u, r) => (/\/demandas_setoriais\?/.test(u) ? { status: 500, body: { message: 'leitura de prova recusada' } } : dados.simular(u, r)) });
  try { confere('diz que não leu, nunca que não há', /Não foi possível ler as demandas/.test(await texto(t.p, '.acn-setor .acn-faixa')) && !/Nenhuma demanda/.test(await texto(t.p, '.acn-set-ld')), await texto(t.p, '.acn-set-ld')); } finally { await t.browser.close(); }
}
async function dentro() {   // a mesma peça embaixo da Visão geral do Telecom
  const t = await abrirEm('/telecom'), { p } = t;
  try { await p.evaluate(() => document.querySelector('.acn-tel-titulo-demandas').scrollIntoView()); await foto(p, 'telecom'); confere('Telecom: em lista, com as abas dela', (await textos(p, ITEM)).length === 1 && /Demandas Ativas/.test(await texto(p, '.acn-setor .acn-set-abas'))); await clicar(p, ITEM, ''); confere('Telecom: os quadros ficam um embaixo do outro, na largura toda', await p.evaluate(() => { const q = [...document.querySelectorAll('.acn-setor > *')].filter(e => e.offsetHeight > 20); return q.length > 3 && q.every(e => e.getBoundingClientRect().width > innerWidth * .7); })); confere('Telecom: o detalhe abre', (await passos(p)).join() === 'Iniciar'); await clicar(p, VISAO, 'Tabela', 700); confere('Telecom: a tabela, sem mexer na lista de OPs', (await p.$$('.acn-setor .acn-tabela tbody tr')).length === 1 && !!(await p.$('.acn-tel-ld'))); await clicar(p, '.acn-setor .acn-set-abas [role=tab]', 'Relatórios', 900); confere('Telecom: relatórios', !!(await p.$('.acn-setor .acn-kpi')) && /#\/telecom/.test(await hash(p))); semErro(t); } finally { await t.browser.close(); }
}
async function compras() {   // dentro da tela do Compras (etapa 10), igual aos outros setores
  const t = await abrirEm('/compras', { visaoDoSetor: 'tabela' }), { p } = t; const L = '.acn-setor .acn-tabela.acn-densa tbody tr';
  try { await espera(1500); const r = await marcar(p, L, 'Cotar chapa'); confere('Compras: a tabela com os nomes dos outros setores', (await textos(p, r + '.acn-set-celula-acoes .acn-b')).filter(x => !/^Imprimir/.test(x)).join('|') === 'Observação|Concluir|Pausar' && !(await p.$('.acn-set-ld')) && !!(await p.$('.acn-cpr.acn-vn-tela .acn-setor')), await textos(p, r + '.acn-b')); await clicar(p, r + 'button', 'Concluir', 1200); await foto(p, 'compras-concluir'); confere('Compras: a janela tem todos os campos', !!(await p.$('#cc-valor')) && !!(await p.$('#cc-prazo')) && !!(await p.$('#cc-centro')) && !!(await p.$('#cc-op')) && /Anexar cotação/.test(await texto(p, J('Concluir compra')))); await clicar(p, J('Concluir compra') + 'button', 'Confirmar', 700); confere('Compras: sem a previsão não grava', !gravou(t, 'PATCH', /demandas_setoriais/).length); await por(p, '#cc-prazo', '2027-01-15'); await p.select('#cc-centro', 'c1'); await espera(200); await clicar(p, J('Concluir compra') + 'button', 'Confirmar', 1500); confere('Compras: grava', gravou(t, 'PATCH', /demandas_setoriais/)[0]?.corpo.centro_custo_id === 'c1', gravou(t, 'PATCH', /demandas_setoriais/)); semErro(t); } finally { await t.browser.close(); }
}
const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 340, altura: 660, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/serralheria', o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz = '.acn-setor') => { await foto(p, nome + '-' + parte); const r = await medir(p, raiz); confere(nome + ': ' + parte + ' sem problema de leitura ou corte', !r.length, r.slice(0, 8)); };
  try {
    await mede('lista'); await clicar(p, ITEM, 'A913'); await mede('detalhe'); await clicar(p, DET + '.acn-vn-acoes button', 'Observação'); await mede('observacao', '[aria-label="Observações e log"]'); await clicar(p, J('Observações e log') + '.acn-modal-rodape button', 'Fechar'); if (estreito) await clicar(p, '.acn-vn-voltar', ''); await clicar(p, VISAO, 'Tabela', 800); await mede('tabela');
    await p.evaluate(() => { location.hash = '#/serralheria/relatorios'; }); await espera(1200); await mede('relatorio'); await clicar(p, '.acn-setor .acn-chips button', 'Lista'); await mede('relatorio-lista'); await p.evaluate(() => { location.hash = '#/laboratorio'; }); await espera(2000); await clicar(p, VISAO, 'Lista', 700); await p.evaluate(s => [...document.querySelectorAll(s)].find(b => /Sirene fraca/.test(b.innerText)).click(), ITEM); await clicar(p, DET + '.acn-vn-acoes button', 'Finalizar orçamento'); await mede('orcamento', '[aria-label="Finalizar orçamento"]'); semErro(t);
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { lista, acoes, lab, mudou, vazio, ofi, relatorios, falha, dentro, compras, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
