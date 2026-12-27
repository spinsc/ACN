// Testa a tela do PCP no visual novo (etapa 3): lista e detalhe das quatro abas, a Tabela, as Movimentações e as janelas do kiting e do motivo.
// Dados INVENTADOS (os mesmos da medição de layout) e toda gravação bloqueada. A conferência central: em cada OP e em cada lote o detalhe oferece os MESMOS botões e o MESMO menu da Tabela.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_pcp_vn.cjs      SO=lista|lote|acoes|abas|filtros|visao|saiu|falha|layout   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('../auditoria_layout/pcp_dados_inventados.cjs');
const { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const PRONTO = '#pcp-bloco-triagem .acn-vn-item, #pcp-bloco-triagem tbody tr td, .acn-pcp-aba:not([hidden]) .acn-vn-item, .acn-mov, .acn-pcp-faixas';
async function abrirEm(rota, { simular = dados.simular, ...o } = {}) {
  const t = await entrar({ largura: 1440, altura: 900, visaoDoPcp: 'lista', simular, escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [{ id: (u.match(/id=eq\.([0-9a-f-]+)/) || [])[1] || 'x' }] }), ...o }), p = t.page;
  await p.goto(BASE + '#' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(PRONTO, { timeout: 40000 }); await espera(2500);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(900); }
  return { ...t, p };
}
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const limpo = s => String(s || '').replace(/\s+/g, ' ').trim();
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 600) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(q) || (b.getAttribute('aria-label') || '').startsWith(q)); if (e) e.click(); return !!e; }, s, t || '', V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'pcp-' + n + '.png') }) : null);
const ABA = '.acn-pcp-aba:not([hidden]) ', DET = ABA + '.acn-vn-detalhe ', ITEM = ABA + '.acn-vn-item-abrir', MENU = '[role=menuitem]';
const codigos = p => p.evaluate(s => [...document.querySelectorAll(s + ' strong')].map(e => e.innerText.trim()), ITEM);
const abrirItem = (p, cod) => clicar(p, ITEM, cod, 700);
const menuDe = async (p, raiz) => { await clicar(p, raiz + '[aria-label^="Mais ações"]', '', 300); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(250); return l; };
const botoes = async (p, raiz) => (await textos(p, raiz + 'button:not([aria-label^="Mais ações"])')).filter(t => t !== 'Abrir a OP inteira');
const patches = t => t.gravacoes.filter(g => g.metodo === 'PATCH' && /\/oples\?/.test(g.url)).map(g => ({ url: decodeURIComponent(g.url), corpo: JSON.parse(g.corpo) }));
const hash = p => p.evaluate(() => location.hash);
const norma = t => limpo(t).toLowerCase().replace(/^rever \(/, 'rever bom (').replace(/^kiting \(/, 'liberar kiting (').replace(/^produção \(/, 'liberar produção (').replace(/^embalagem \(/, 'liberar embalagem (');

async function lista() {
  const t = await abrirEm('/pcp'), { p } = t;
  try {
    await foto(p, 'lista-vazia');
    const cods = await codigos(p); confere('abre em lista, sem tabela', cods.length === 8 && !(await p.$('#pcp-bloco-triagem table')), cods);
    confere('vencida primeiro e pausada por último', cods[0] === dados.T1.opl && cods.at(-1) === 'A9005.2612', cods);
    confere('sem escolha: os números da fila', /Na triagem \d+ Pedem ação sua \d+ Atrasadas 1 O que voltou \d+/.test(await texto(p, '.acn-pcp-inicio dl')), await texto(p, '.acn-pcp-inicio'));
    const linhas = await textos(p, ITEM);
    confere('a linha diz o prazo, o cliente e o que voltou', /A9001\.2612 Atrasada 5 dias .*SECRETARIA.*devolvida 2×/i.test(linhas[0]), linhas[0]);
    confere('a linha avisa terceiro sem pedido', /terceiro sem pedido/.test(linhas[0]), linhas[0]);
    confere('a cor do aviso na lista é a da coluna Situação: terceiro sem pedido em âmbar', (await p.$$eval(ITEM + ' em[data-tom=atencao]', l => l.map(e => e.innerText.trim()))).includes('terceiro sem pedido'));
    confere('a pausada diz que está pausada', /pausada pelo Comercial/.test(linhas.at(-1)), linhas.at(-1));
    // o detalhe de cada OP
    const doDetalhe = {};
    for (const c of cods.filter(x => x !== 'A9006.2612')) {
      await abrirItem(p, c);
      doDetalhe[c] = { b: await botoes(p, DET + '.acn-vn-acoes '), m: await menuDe(p, DET), s: await texto(p, DET + '[data-teste=situacao]'), selos: await textos(p, DET + '.acn-vn-acoes .acn-selo') };
      confere(c + ': o detalhe é o da OP', (await p.$eval('[data-teste=detalhe-op]', e => e.dataset.op)) === c);
    }
    await abrirItem(p, dados.T2.opl); await foto(p, 'detalhe-op');
    const d = await texto(p, DET);
    confere('detalhe: dados, passos, material e vendidos', /Entrega/i.test(d) && /No PCP/i.test(d) && /ONDE A OP ESTÁ/i.test(d) && /LISTA DE MATERIAL · 6 ITENS/i.test(d) && /ITENS VENDIDOS · 3 ITENS/i.test(d), d.slice(0, 900));
    confere('detalhe: o próximo passo primeiro e cheio', (await botoes(p, DET + '.acn-vn-acoes '))[0] === 'Liberar kiting' && !!(await p.$(DET + '.acn-vn-acoes .acn-b-primario')));
    confere('detalhe: carro, motivo da espera e quem fez a BOM', /Carro chega em/.test(d) && /Espera: /.test(d) && /BOM/.test(d));
    // a Tabela, com os mesmos botões e o mesmo menu
    await clicar(p, ABA + '.acn-vn-visao button', 'Tabela', 900); await foto(p, 'tabela');
    confere('a Tabela vai ao endereço', /ver=tabela/.test(await hash(p)), await hash(p));
    confere('as 8 colunas', (await p.$$eval('#pcp-bloco-triagem thead th', l => l.length)) === 8);
    const naTabela = await p.$$eval('#pcp-bloco-triagem tbody tr > td:first-child', l => l.map(e => e.innerText.trim().split('\n')[0].trim()));
    confere('a mesma ordem nas duas visões', JSON.stringify(naTabela) === JSON.stringify(cods), { naTabela, cods });
    for (const [c, x] of Object.entries(doDetalhe)) {
      const n = await p.evaluate(q => { const l = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')]; const i = l.findIndex(tr => tr.querySelector('td').innerText.trim().startsWith(q)); l.forEach((tr, k) => tr.dataset.n = k); return i; }, c);
      const L = `#pcp-bloco-triagem tbody tr[data-n="${n}"] `;
      const b = await botoes(p, L + 'td:last-child '), m = await menuDe(p, L);
      confere(c + ': os mesmos botões da Tabela', b.map(norma).sort().join('|') === x.b.map(norma).sort().join('|'), { tabela: b, detalhe: x.b });
      confere(c + ': o mesmo menu da Tabela', m.length > 2 && m.join('|') === x.m.join('|'), { tabela: m, detalhe: x.m });
      confere(c + ': a mesma situação da Tabela', limpo(await texto(p, L + '[data-teste=situacao]')) === limpo(x.s), { tabela: await texto(p, L + '[data-teste=situacao]'), detalhe: x.s });
      confere(c + ': os mesmos selos ao lado dos botões', (await textos(p, L + 'td:last-child .acn-selo')).join('|') === x.selos.join('|'));
    }
    confere('o bloco da Tabela se recolhe e volta', await p.evaluate(async () => { const b = document.querySelector('#pcp-bloco-triagem .acn-pcp-bloco > h2 > button'); b.click(); await new Promise(r => setTimeout(r, 200)); const f = document.querySelector('#pcp-bloco-triagem table').getClientRects().length === 0; return f; }) && await (async () => { await clicar(p, ABA + '.acn-vn-visao button', 'Lista', 500); await clicar(p, ABA + '.acn-vn-visao button', 'Tabela', 700); return p.evaluate(async () => { const b = document.querySelector('#pcp-bloco-triagem .acn-pcp-bloco > h2 > button'); const g = document.querySelector('#pcp-bloco-triagem table').getClientRects().length === 0; b.click(); await new Promise(r => setTimeout(r, 200)); return g && document.querySelector('#pcp-bloco-triagem table').getClientRects().length > 0; }); })());
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); confere('nada gravado', !t.gravacoes.filter(g => /\/rest\/v1\/(?!rpc)/.test(g.url)).length, t.gravacoes.map(g => g.url));
  } finally { await t.browser.close(); }
}

async function lote() {
  const t = await abrirEm('/pcp'), { p } = t;
  try {
    const linha = (await textos(p, ITEM)).find(x => x.startsWith('A9006.2612'));
    confere('lote: a linha resume as unidades', /Lote de 10 · 10 na triagem/.test(linha), linha);
    await clicar(p, ABA + '.acn-vn-item-lado button', 'Ver as 10 unidades'); confere('lote: abre as unidades na lista', (await codigos(p)).filter(c => /A9006\.2612\/\d\d/.test(c)).length === 10, await codigos(p));
    await clicar(p, ABA + '.acn-vn-item-lado button', 'Ocultar as unidades'); confere('lote: recolhe', (await codigos(p)).length === 8);
    await abrirItem(p, 'A9006.2612'); await foto(p, 'lote');
    const b = await botoes(p, DET + '.acn-vn-acoes '), m = await menuDe(p, DET), s = await texto(p, DET + '[data-teste=situacao]');
    confere('lote: botões por extenso', b.join('|') === 'Configurar (10)|Liberar kiting (10)', b);
    confere('lote: carros iguais ou diferentes à vista', /LOTE — 10 unidades/.test(await texto(p, '[data-teste=detalhe-lote]')) && /carros iguais|itens diferentes/.test(await texto(p, '[data-teste=detalhe-lote]')));
    confere('lote: a tabela das unidades', (await p.$$('[data-teste=unidades-do-lote] tbody tr')).length === 10);
    await clicar(p, '[data-teste=unidades-do-lote] button', 'A9006.2612/03'); confere('lote: a unidade abre ao lado e a lista mostra as irmãs', (await p.$eval('[data-teste=detalhe-op]', e => e.dataset.op)) === 'A9006.2612/03' && (await codigos(p)).length === 18);
    await clicar(p, DET + 'button', 'Ver o lote'); confere('lote: volta ao lote', !!(await p.$('[data-teste=detalhe-lote]')));
    await clicar(p, ABA + '.acn-vn-visao button', 'Tabela', 900);
    await p.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find(x => /LOTE/.test(x.innerText)); tr.dataset.n = 'lote'; });
    const L = '#pcp-bloco-triagem tbody tr[data-n=lote] ';
    confere('lote: os mesmos botões da Tabela', (await botoes(p, L + 'td:last-child ')).map(norma).sort().join('|') === b.map(norma).sort().join('|'), await botoes(p, L + 'td:last-child '));
    confere('lote: o mesmo menu da Tabela', (await menuDe(p, L)).join('|') === m.join('|') && m.length === 3, m);
    confere('lote: a mesma situação da Tabela', limpo(await texto(p, L + '[data-teste=situacao]')).startsWith(limpo(s)), { t: await texto(p, L + '[data-teste=situacao]'), s });
    confere('lote: "Ver 10 unidades" segue aberto na Tabela', (await p.$$('#pcp-bloco-triagem tbody tr')).length === 18);
    await clicar(p, L + 'button', 'Ocultar unidades'); confere('lote: recolhe na Tabela', (await p.$$('#pcp-bloco-triagem tbody tr')).length === 8);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function acoes() {
  const t = await abrirEm('/pcp'), { p } = t;
  const item = async r => { await clicar(p, DET + '[aria-label^="Mais ações"]', '', 300); await clicar(p, MENU, r, 1200); };
  try {
    await abrirItem(p, dados.T2.opl);
    await clicar(p, DET + '.acn-vn-acoes button', 'Liberar kiting', 3500); await foto(p, 'kiting');
    const K = '[aria-label="Liberar kiting"] '; const k = await texto(p, K);
    confere('kiting: janela com o título, a prévia e a fabricação', /Liberar kiting — A9002\.2612/.test(k) && /A OP vai para o Almoxarifado/.test(k) && /fabricados aqui dentro/i.test(k), k.slice(0, 500));
    await clicar(p, K + 'button', 'Marcar todos'); confere('kiting: marcar muda o botão', /Liberar kiting e abrir demandas/.test(await texto(p, K + '.acn-modal-rodape')), await texto(p, K + '.acn-modal-rodape'));
    await clicar(p, K + 'button', 'Desmarcar todos'); await clicar(p, K + '.acn-modal-rodape button', 'Cancelar'); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem salvar');
    confere('kiting: Cancelar fecha', !(await p.$(K.trim())));
    await clicar(p, DET + '.acn-vn-acoes button', 'Liberar kiting', 3000); await clicar(p, K + '.acn-modal-rodape button', 'Liberar kiting', 3500);
    const k1 = patches(t); confere('kiting: grava a etapa só se a OP ainda está nela, e a janela fecha', k1.length === 1 && k1[0].corpo.status_geral === 'Aguardando Almox' && /status_geral=eq\.Em Espera PCP/.test(k1[0].url) && !(await p.$(K.trim())), k1);
    t.gravacoes.length = 0;
    await item('Motivo da espera'); await foto(p, 'motivo'); const M = '[aria-label="Motivo da espera"] ';
    confere('motivo: já vem com o gravado e deixa tirar', (await p.$eval('#pcp-motivo', e => e.value)) === 'material' && /Tirar o motivo/.test(await texto(p, M)));
    await p.select('#pcp-motivo', 'comercial'); await clicar(p, M + 'button', 'Salvar motivo', 1500);
    const m1 = patches(t); confere('motivo: grava', m1.length === 1 && m1[0].corpo.pcp_motivo_espera === 'comercial', m1);
    await clicar(p, DET + '.acn-vn-acoes button', 'Rever BOM', 2500); confere('Configurar OP abre', !!(await p.$('.acn-eng-bom'))); await clicar(p, '.acn-eng-bom .acn-modal-rodape button', 'Cancelar', 900); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem salvar', 900);
    await clicar(p, DET + 'button', 'Abrir a OP inteira', 2000); confere('a OP inteira abre por cima', /#\/op\//.test(await hash(p)), await hash(p)); await p.goBack(); await espera(1200);
    confere('e o Voltar traz o PCP com o mesmo detalhe', (await p.$eval('[data-teste=detalhe-op]', e => e.dataset.op)) === dados.T2.opl, await hash(p));
    await item('Devolver ao Comercial'); confere('Devolver abre a janela de sempre', /Devolver/i.test(await texto(p, '.modal-overlay'))); await clicar(p, '.modal-overlay button', 'Cancelar', 900);
    await item('Solicitar desenvolvimento'); confere('Solicitar desenvolvimento abre', /desenvolvimento/i.test(await texto(p, '.modal-overlay'))); await clicar(p, '.modal-overlay button', 'Cancelar', 900); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem salvar', 900);
    await item('Nova demanda para esta OP'); await espera(1200); confere('Nova demanda: vai à aba com a janela aberta e a OP ligada', /#\/pcp\/demandas/.test(await hash(p)) && /A9002\.2612/.test(await texto(p, '.modal-overlay')), await hash(p));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

/** 27/12/2026: a conferência da pausa lia uma coluna que a solicitação não tem, e a OP pausada nunca barrava. */
async function reposicaoPausada() {
  const pausada = '12345678-0000-4000-8000-000000000002';
  const t = await abrirEm('/pcp/reposicao', { simular: (u, r) => /almoxarifado_solicitacoes_reposicao\?/.test(u) ? { body: dados.simular(u, r).body.map((s, i) => (i ? { ...s, item_nome: 'ITEM DO ESTOQUE' } : { ...s, item_nome: 'ITEM DA OP PAUSADA', vinculo_tipo: 'op', vinculo_id: pausada, vinculo_descricao: 'A9999.2612' })) }
    : /\/oples\?/.test(u) && u.includes('pausa_comercial_em.not.is.null') ? { body: u.includes(pausada) ? [{ id: pausada, opl: 'A9999.2612', status_geral: 'Aguardando Almox', pausa_comercial_em: new Date().toISOString(), pausa_comercial_por: 'Rui Exemplo', pausa_comercial_motivo: 'cliente vai trocar o carro', cancel_pedido_em: null }] : [] } : dados.simular(u, r) }), { p } = t;
  const criou = () => t.gravacoes.some(x => /pcp_pedidos_compra|ofis/.test(x.url) && x.metodo === 'POST');
  try {
    await clicar(p, ITEM, 'ITEM DA OP PAUSADA'); await clicar(p, DET + 'button', 'Liberar', 1500); const a = (await lerAlertas(p)).join(); confere('reposição de OP pausada: avisa e não abre o pedido', !criou() && /pausad/i.test(a) && /A9999\.2612/.test(a), [a, t.gravacoes.map(x => x.metodo + x.url.slice(-50))]);
    await clicar(p, ITEM, 'ITEM DO ESTOQUE'); await clicar(p, DET + 'button', 'Liberar', 1800); confere('reposição do estoque: libera como sempre', criou(), t.gravacoes.map(x => x.metodo + x.url.slice(-50)));
    confere('reposição pausada: sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}
async function abas() {
  const t = await abrirEm('/pcp/pendencias', { simular: (u, r) => /demandas_setoriais\?.*liberacao_parcial_bom/.test(u) ? { body: [{ numero_opl: 'A9051.2612' }, { numero_opl: 'A9052.2612' }] } : dados.simular(u, r) }), { p } = t; const g = () => patches(t);
  try {
    await foto(p, 'pendencias'); const l = await textos(p, ITEM), grupos = await textos(p, ABA + '.acn-vn-grupo');
    confere('pendências: os dois grupos', grupos.length === 2 && /falta/i.test(grupos[0]) && /fabricação/i.test(grupos[1]), grupos);
    await abrirItem(p, 'A9004.2612'); await foto(p, 'falta'); const d = await texto(p, '[data-teste=detalhe-falta]');
    confere('falta: o que falta, quando e o pedido que já existe', /Faltam 5 metros/.test(d) && /Apontada em/i.test(d) && /PC-00412/.test(d), d);
    await clicar(p, DET + 'button', 'Pendência sanada'); confere('falta: pergunta antes', /só fecha quando o Almoxarifado conferir/.test(await texto(p, '.acn-dialogo'))); await clicar(p, '.acn-dialogo-btn.primario', '', 1500);
    confere('falta: grava só a observação', g().length === 1 && Object.keys(g()[0].corpo).join() === 'obs_almox' && /status_almox=in\./.test(g()[0].url), g());
    await clicar(p, ITEM, l.find(x => /A906\d/.test(x)).split(' ')[0]); confere('fabricação: o checklist da OP', /três etapas.*PCP liberou.*esperando a compra chegar · previsão/i.test(await texto(p, '[data-teste=detalhe-pendencia]')), await texto(p, '[data-teste=detalhe-pendencia]')); await foto(p, 'pendencia');
    t.gravacoes.length = 0;
    await clicar(p, '.acn-vn-abas .acn-aba', 'Reposição e Serralheria', 900); await foto(p, 'reposicao'); await clicar(p, ITEM, 'SIRENE');
    confere('reposição: quem pediu e quanto', /Almoxarife Exemplo/.test(await texto(p, '[data-teste=detalhe-reposicao]')) && /25/.test(await texto(p, '[data-teste=detalhe-reposicao]')));
    await clicar(p, DET + 'button', 'Liberar', 1800); confere('reposição: abre o pedido de compra e marca a solicitação', t.gravacoes.some(x => /pcp_pedidos_compra|ofis/.test(x.url) && x.metodo === 'POST'), t.gravacoes.map(x => x.metodo + x.url.slice(-60)));
    await abrirItem(p, 'A9052.2612'); confere('serralheria em andamento: sem botão de sanar', /Aguardando Serralheria terminar/.test(await texto(p, '[data-teste=detalhe-serralheria]')) && !/Sanar/.test(await texto(p, '[data-teste=detalhe-serralheria]')));
    t.gravacoes.length = 0; await abrirItem(p, 'A9051.2612'); await clicar(p, DET + 'button', 'Sanar pendência', 1500); confere('serralheria concluída: sana', g().length === 1 && /serralheria_status=eq\.Concluido/.test(g()[0].url), g());
    await clicar(p, '.acn-vn-abas .acn-aba', 'Envio direto', 900); await foto(p, 'envio'); await abrirItem(p, 'A9017.2612'); confere('envio com o Telecom: diz quem separa', /Telecom separa e embala/.test(await texto(p, DET)), await texto(p, DET + '.acn-vn-acoes'));
    t.gravacoes.length = 0; await abrirItem(p, 'D9016.2612'); confere('envio: o menu tem ver e nova demanda', (await menuDe(p, DET)).join('|') === 'Ver detalhes|Nova demanda para esta OP');
    await clicar(p, DET + 'button', 'Liberar embalagem', 1500); confere('envio: libera a embalagem', g().length === 1 && g()[0].corpo.status_geral === 'Aguardando Embalagem', g());
    for (const [a, b] of [['pendencias', '#pcp-bloco-falta, #pcp-bloco-pendencias'], ['reposicao', '#pcp-bloco-reposicao, #pcp-bloco-serralheria'], ['envio', '#pcp-bloco-envio']]) {
      await p.evaluate(x => { location.hash = '#/pcp/' + x + '?ver=tabela'; }, a); await espera(1200);
      confere(a + ': a Tabela tem os blocos de sempre', (await textos(p, b)).length === b.split(',').length, await textos(p, b)); await foto(p, 'tabela-' + a);
    }
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function filtros() {
  const t = await abrirEm('/pcp'), { p } = t; const chip = r => clicar(p, '#pcp-bloco-triagem .acn-filtros button', r, 1200);
  try {
    await chip('Pausadas'); confere('filtro Pausadas', (await codigos(p)).join() === 'A9005.2612' && /fila=pausadas/.test(await hash(p)), await codigos(p));
    await abrirItem(p, 'A9005.2612'); await chip('O que voltou'); confere('filtrar não fecha o detalhe: avisa que a OP não está na fila', /não está mais na fila/.test(await texto(p, DET)) && (await botoes(p, DET + '.acn-vn-acoes ')).length > 0);
    await chip('Aguardando o Comercial'); confere('comercial: a devolvida com o motivo', (await codigos(p)).join() === 'A9019.2612' && /Faltou o veículo/.test(await texto(p, ITEM)), await textos(p, ITEM));
    await abrirItem(p, 'A9019.2612'); await foto(p, 'comercial'); const c = await texto(p, '[data-teste=detalhe-comercial]'); confere('comercial: quem devolveu e quando', /Analista do PCP Exemplo/.test(c) && /Devolvida em/i.test(c), c);
    await chip('Acompanhando'); await foto(p, 'acompanhando'); confere('acompanhando: os dois grupos e o aviso de que nada pede ação', (await textos(p, ABA + '.acn-vn-grupo')).length === 2 && /Nada aqui pede ação sua/.test(await texto(p, ABA + '.acn-vn-itens')), await codigos(p));
    confere('acompanhando: sem os botões de ordem', !/Mais antigas/.test(await texto(p, '#pcp-bloco-triagem .acn-filtros')));
    await abrirItem(p, 'A9041.2612'); const a = await texto(p, '[data-teste=detalhe-acompanhada]'); confere('acompanhada: carro, há quanto tempo e as unidades', /Liberada há/i.test(a) && /A9041\.2612\/02/.test(a), a);
    await abrirItem(p, 'A9017.2612'); confere('direta: onde está', /Onde está/i.test(await texto(p, '[data-teste=detalhe-direta]')));
    await chip('Todas'); await chip('Mais antigas'); confere('a ordem vai ao endereço', /ordem=antigas/.test(await hash(p)));
    await p.type('input[data-busca-fila]', 'amarok'); await espera(600); confere('a busca acha pelo carro', (await codigos(p)).join() === 'A9001.2612,A9006.2612', await codigos(p));
    await p.type('input[data-busca-fila]', 'zzz'); await espera(500); confere('busca sem resultado diz isso', /Nenhuma OP neste filtro com essa busca/.test(await texto(p, ABA + '.acn-vn-itens')));
    await clicar(p, '.acn-vn-busca-limpar', ''); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('/'); confere('a barra "/" leva à busca', await p.evaluate(() => document.activeElement.matches('input[data-busca-fila]')));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function visao() {
  const t = await abrirEm('/pcp'), { p } = t;
  try {
    await clicar(p, ABA + '.acn-vn-visao button', 'Movimentações', 1200); await foto(p, 'historico'); confere('Movimentações abre o histórico já aberto', /Buscar/.test(await texto(p, '.acn-mov')) && /ver=historico/.test(await hash(p)));
    await clicar(p, '.acn-vn-abas .acn-aba', 'Envio direto', 900); confere('na outra aba volta à lista', (await textos(p, ITEM)).length === 2);
    await clicar(p, '.acn-vn-abas .acn-aba', 'Triagem', 700); await clicar(p, ABA + '.acn-vn-visao button', 'Tabela', 900);
    confere('a Tabela ainda tem o histórico embaixo', /Histórico de Movimentações/.test(await texto(p, '#pcp-bloco-triagem .acn-mov')));
    await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(3000); confere('o F5 mantém a Tabela', !!(await p.$('#pcp-bloco-triagem table')));
    await p.evaluate(() => { location.hash = '#/calendario'; }); await espera(1500); await p.evaluate(() => { location.hash = '#/pcp'; }); await espera(3500); confere('a tela lembra a última visão', !!(await p.$('#pcp-bloco-triagem table')), await hash(p));
    await clicar(p, ABA + '.acn-vn-visao button', 'Lista', 900); confere('e volta à Lista', (await codigos(p)).length === 8);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function saiu() {
  let foi = false, atrasa = false;
  const t = await abrirEm('/pcp', { simular: (u, r) => { const x = dados.simular(u, r); const y = foi && x && Array.isArray(x.body) && /\/oples\?/.test(u) ? { body: x.body.filter(o => o.opl !== 'A9003.2612') } : x; return atrasa && /\/oples\?/.test(u) ? new Promise(ok => setTimeout(() => ok(y), 1500)) : y; },
    escritaSimulada: (u, m) => { if (m === 'PATCH' && /oples/.test(u)) foi = true; return { status: m === 'POST' ? 201 : 200, body: [{ id: 'x' }] }; } }), { p } = t;
  try {
    await abrirItem(p, 'A9003.2612'); confere('com pendência: o botão diz', (await botoes(p, DET + '.acn-vn-acoes ')).join() === 'Liberar com pendência', await botoes(p, DET + '.acn-vn-acoes '));
    await clicar(p, DET + 'button', 'Liberar com pendência', 1500); confere('a conferência avisa antes', /Liberar a produção da OP A9003\.2612 mesmo assim/.test(await texto(p, '.acn-dialogo')), await texto(p, '.acn-dialogo')); atrasa = true; await clicar(p, '.acn-dialogo-btn.primario', '', 300);
    await p.waitForFunction(() => document.querySelector('.acn-pcp-trava:disabled'), { timeout: 8000 }).catch(() => {});
    const pisca = await p.evaluate(() => ({ fila: document.querySelectorAll('#pcp-bloco-triagem .acn-vn-item').length, desligado: !!document.querySelector('.acn-pcp-trava:disabled'), texto: document.querySelector('[data-teste=detalhe-op]')?.parentElement.innerText.slice(0, 80) })); atrasa = false; await espera(4500);
    confere('enquanto relê, a fila não some nem diz que a OP saiu', pisca && pisca.fila > 0 && pisca.desligado, pisca);
    confere('a OP saiu da triagem: some da lista e o detalhe fica sem botão velho', !(await codigos(p)).includes('A9003.2612') && /saiu da triagem/.test(await texto(p, DET)) && !(await botoes(p, DET + '.acn-vn-acoes ')).length, await botoes(p, DET)); await foto(p, 'saiu');
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

async function falha() {
  const t = await abrirEm('/pcp', { simular: (u, r) => /\/oples\?|terceiros_servicos/.test(u) ? { status: 500, body: { message: 'falha de prova' } } : dados.simular(u, r) }), { p } = t;
  try {
    await foto(p, 'falha'); const x = await texto(p, '.acn-vn-tela');
    confere('leitura recusada: faixa com Tentar de novo, e a lista não diz que está vazia', /Não foi possível ler tudo do PCP/.test(x) && /Tentar de novo/.test(x) && !/Nenhuma OP em triagem/.test(x), x.slice(0, 500));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

const TAMANHOS = { computador: { largura: 1440, altura: 900 }, escuro: { largura: 1440, altura: 900, escuro: true }, notebook: { largura: 1180, altura: 720 }, deitado: { largura: 1024, altura: 768, toque: true }, tablet: { largura: 768, altura: 1024, toque: true, escuro: true }, celular: { largura: 390, altura: 780, toque: true }, pequeno: { largura: 320, altura: 640, toque: true } };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([nome, o]) => ['layout-' + nome, async () => {
  const t = await abrirEm('/pcp', o), { p } = t, estreito = o.largura < 900;
  const mede = async (parte, raiz = '.acn-vn-tela') => { await foto(p, `${nome}-${parte}`); const r = await medir(p, raiz); confere(`${nome}: ${parte} sem problema de leitura ou corte`, !r.length, r.slice(0, 8)); };
  try {
    if (o.escuro) confere(nome + ': está escuro', await p.evaluate(() => document.body.classList.contains('dark')));
    await mede('lista'); await abrirItem(p, dados.T1.opl); await mede('detalhe');
    if (estreito) { confere(nome + ': um de cada vez, com o voltar', !(await textos(p, ITEM)).length && /Voltar à fila/.test(await texto(p, '.acn-vn-voltar')) && !(await textos(p, '#pcp-bloco-triagem .acn-filtros')).length); await clicar(p, '.acn-vn-voltar', ''); }
    await abrirItem(p, 'A9006.2612'); await mede('lote'); if (estreito) await clicar(p, '.acn-vn-voltar', '');
    await clicar(p, ABA + '.acn-vn-visao button', 'Tabela', 1200); await mede('tabela'); await clicar(p, ABA + '.acn-vn-visao button', 'Lista', 700);
    await p.evaluate(() => { location.hash = '#/pcp/pendencias'; }); await espera(900); await abrirItem(p, 'A9004.2612'); await mede('falta'); if (estreito) await clicar(p, '.acn-vn-voltar', '');
    await p.evaluate(() => { location.hash = '#/pcp/reposicao'; }); await espera(900); await mede('reposicao');
    await p.evaluate(() => { location.hash = '#/pcp'; }); await espera(900); if (estreito && !(await textos(p, ITEM)).length) await clicar(p, '.acn-vn-voltar', ''); await abrirItem(p, dados.T2.opl);
    await clicar(p, DET + '.acn-vn-acoes button', 'Liberar kiting', 3000); await mede('kiting', '.acn-pcp-kiting');
  } finally { await t.browser.close(); }
}]));

(async () => {
  const partes = { lista, lote, acoes, abas, 'reposicao-pausada': reposicaoPausada, filtros, visao, saiu, falha, ...layout }; const fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const trabalhar = async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e && e.stack || e).slice(0, 500)}`); } };
  await Promise.all(Array.from({ length: 5 }, trabalhar));
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
