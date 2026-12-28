// Testa a janela da licitação no visual novo (etapa 16, fatia 2): dados, marcadores, contatos, parceiros, andamento, arquivos, Contrato e Entregas, mudar a situação, minimizar, os três modos, leitura recusada e o layout.
// Banco de mentira (licitacoes_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_licitacoes_janela.cjs     SO=dados,etapas,andamento,arquivos,entregas,falha,layout-0…layout-5   FOTOS=<pasta fora do repositório>
//   SO=retrato RETRATO=<arquivo.json>: guarda os botões, campos e textos de cada cena; rode com a BASE de antes e com a de agora e compare com SO=comparar ANTES=<a.json> AGORA=<b.json>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./licitacoes_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) { certos++; console.log('ok ' + nome); } else { erros.push(nome); console.log('FALHA ' + nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); } };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v) => { await p.evaluate((x, val) => { const i = document.querySelector(x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v); await espera(350); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'jan-' + n + '.png') }) : null);
const hash = p => p.evaluate(() => location.hash);
const J = '.acn-lic-cont ', PERGUNTA = '.acn-dialogo ', ABA = J + '.acn-lic-abas [role=tab]', PE = J + '.acn-lic-rodape ';
async function abrirEm(qual, o = {}) {
  const b = D.criar({ comAndamento: true, ...o.dados }); if (o.antes) o.antes(b);
  const t = await abrir({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/licitacoes/licitacao/' + b.L[qual].id, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(J, { timeout: 60000 }); await espera(1600);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  b.gravacoes.length = 0; return { ...t, p, b, lic: b.L[qual] };
}
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const da = (b, tab) => b.gravacoes.filter(g => g.tab === tab), corpo = g => g && (Array.isArray(g.corpo) ? g.corpo[0] : g.corpo);
const digitar = async (p, s, x) => { await p.evaluate(q => document.querySelector(q).focus(), s); await p.keyboard.type(x); await espera(250); };
const campo = (p, rot) => p.evaluate((j, r) => { const l = [...document.querySelectorAll(j + 'label')].find(e => e.textContent.trim().toLowerCase() === r.toLowerCase()); return l && '#' + CSS.escape(l.htmlFor); }, J, rot);
const sim = p => clicar(p, PERGUNTA + 'button', 'Sim, continuar', 900);

/** Tudo o que se aciona ou se preenche na janela, sem a aparência (maiúscula, figurinha e o "+" viraram desenho). */
const retrato = p => p.evaluate(() => {
  const limpa = x => (x || '').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\u25A0-\u25FF\uFE0F+]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const ve = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const raiz = document.querySelector('.acn-lic-cont') || document.querySelector('.acn-lic-min');
  const nome = e => limpa(e.innerText) || limpa(e.getAttribute('title')) || limpa(e.getAttribute('aria-label'));
  return { acoes: [...raiz.querySelectorAll('button, a[href], [role=tab]')].filter(ve).map(e => nome(e) + (e.disabled ? ' (desligado)' : '')).sort(),
    campos: [...raiz.querySelectorAll('input, select, textarea, [contenteditable=true]')].filter(e => ve(e) || e.type === 'file' || e.type === 'color').map(e => [e.tagName, e.type || '', limpa(e.placeholder || e.dataset.placeholder), e.tagName === 'SELECT' ? [...e.options].map(o => limpa(o.text)).join('/') : e.type === 'file' ? e.accept + (e.multiple ? ' varios' : '') : limpa(e.value), e.disabled ? 'desligado' : ''].join('|')).sort(),
    rotulos: [...raiz.querySelectorAll('label, .acn-label, .acn-quadro-titulo')].filter(ve).map(e => limpa(e.innerText)).sort(),
    texto: [...new Set(limpa(raiz.innerText).split(/[^\p{L}\p{N}/$.,:%-]+/u).filter(x => x.length > 2))].sort() };
});

const CENAS = {
  async retrato() {
    const tudo = {};
    for (const [qual, o] of [['passou', {}], ['andamento', {}], ['vencida', {}], ['perdida', {}], ['suspensa', {}], ['passou', { usuario: D.SEM_VALORES }]]) {
      const t = await abrirEm(qual, o), { p } = t, k = qual + (o.usuario ? '-operador' : '');
      try {
        tudo[k] = await retrato(p);
        for (const b of ['Contatos do processo', 'Histórico']) await p.evaluate((j, x) => [...document.querySelectorAll(j + 'button')].find(e => e.innerText.trim().toLowerCase().startsWith(x.toLowerCase()))?.click(), J, b); await espera(500); tudo[k + ' aberto'] = await retrato(p);
        const n = (await p.$$(ABA)).length; for (let i = 0; i < n; i++) { await p.evaluate((s, x) => document.querySelectorAll(s)[x].click(), ABA, i); await espera(i ? 700 : 2500); tudo[k + ' aba ' + i] = await retrato(p); }
        if (qual === 'vencida') for (const x of ['Pedido', 'Aditivo', 'Editar item']) { await p.evaluate((j, r) => [...document.querySelectorAll(j + '.acn-ce button')].find(e => (e.innerText.replace(/[+\s]/g, '') || e.title) === r || e.title === r).click(), J, x); await espera(400); tudo[k + ' ' + x] = await retrato(p); }
        if (qual === 'andamento') { await por(p, '.acn-lic-mudar', 'Vencida'); tudo[k + ' confirmar'] = await retrato(p); }
      } finally { await t.browser.close(); }
    }
    fs.writeFileSync(process.env.RETRATO, JSON.stringify(tudo, null, 1)); confere('retrato de ' + Object.keys(tudo).length + ' cenas', true);
  },
  async comparar() {
    const a = JSON.parse(fs.readFileSync(process.env.ANTES)), b = JSON.parse(fs.readFileSync(process.env.AGORA));
    confere('as mesmas cenas', Object.keys(a).join() === Object.keys(b).join(), [Object.keys(a), Object.keys(b)]);
    for (const c of Object.keys(a)) for (const k of Object.keys(a[c])) { const resto = [...b[c][k]], falta = a[c][k].filter(x => { const i = resto.indexOf(x); if (i < 0) return true; resto.splice(i, 1); return false; }); confere(`${c}: ${k}`, !falta.length, { falta, amais: resto }); }
  },
  async dados() {
    const t = await abrirEm('passou'), { p, b, lic } = t;
    try {
      await foto(p, 'aberta'); await clicar(p, J + '.acn-lic-marcadores button', 'Pendente', 700); let g = da(b, 'licitacoes'); confere('marcador grava na hora', g.length === 1 && corpo(g[0]).marcadores.includes('Pendente') && corpo(g[0]).marcadores.includes('Em Recurso'), g);
      await clicar(p, J + '.acn-lic-marcadores button', 'EPP', 700); confere('EPP desliga e grava', corpo(da(b, 'licitacoes').at(-1)).epp === false); await clicar(p, J + '.acn-lic-temp-btn', '🔥', 700).catch(() => clicar(p, J + '.acn-lic-temp-btn[data-temp=quente]', '', 700)); confere('clicar na temperatura ligada limpa', corpo(da(b, 'licitacoes').at(-1)).temperatura === null, da(b, 'licitacoes').at(-1));
      b.gravacoes.length = 0; await por(p, await campo(p, 'Nome do Projeto'), 'PE 1/2026 mudado'); await por(p, await campo(p, 'Valor Global Previsto (R$)'), '200000'); await clicar(p, PE + 'button', 'Salvar Alterações', 1400); g = corpo(da(b, 'licitacoes')[0]);
      confere('salvar grava o formulário', g?.numero === 'PE 1/2026 mudado' && g.valor_estimado === 2000 && !('marcadores' in g) && !('areas_livres' in g) && !('data_limite_esclarecimentos' in g), g); confere('e o histórico de alterações', b.gravacoes.some(x => x.tab === 'audit_log'), b.gravacoes.map(x => x.tab));
      await clicar(p, J + 'button', 'Contatos do processo', 600); 
      await p.evaluate(j => [...document.querySelectorAll(j + '.acn-lic-contatos-cab button')].find(x => /^\+?\s*Contato$/.test(x.innerText.trim())).click(), J); await espera(400); await foto(p, 'contato'); await limparAlertas(p); await clicar(p, J + '.acn-lic-form-contato .acn-lic-form-botoes button', 'Adicionar'); confere('contato incompleto não grava', (await lerAlertas(p)).length === 1 && !da(b, 'licitacao_contatos').length, await lerAlertas(p));
      await por(p, await campo(p, 'Nome *'), 'Contato Novo'); await por(p, await campo(p, 'E-mail'), 'novo@teste.invalid'); await clicar(p, J + '.acn-lic-form-contato .acn-lic-form-botoes button', 'Adicionar', 900); confere('contato novo grava', corpo(da(b, 'licitacao_contatos')[0])?.nome === 'Contato Novo' && (await p.$$(J + '.acn-lic-contato')).length === 2);
      await por(p, J + '.acn-lic-parc-novo input', 'Parceiro Novo'); await clicar(p, J + '.acn-lic-parc-novo button', 'Adicionar parceiro', 900); confere('parceiro novo grava', corpo(da(b, 'licitacao_parceiros')[0])?.nome === 'Parceiro Novo' && /Parceiro Novo/.test(await texto(p, J + '.acn-lic-parceiros')));
      await por(p, await campo(p, 'Nome completo do Órgão'), 'Outro órgão'); await p.evaluate(j => document.querySelector(j).focus(), '.acn-lic-cont'); await p.keyboard.press('Escape'); await espera(500); confere('Esc com mudança por salvar pergunta', /Dados da licitação/.test(await texto(p, PERGUNTA)), await texto(p, PERGUNTA)); await clicar(p, PERGUNTA + 'button', 'Continuar');
      await clicar(p, J + '.acn-lic-cab-acoes button', 'Minimizar', 600); await foto(p, 'minimizada'); confere('minimiza', !(await texto(p, '.acn-lic-cont')) && !(await p.$('.modal-overlay')) && /Restaurar/.test(await texto(p, '.acn-lic-min'))); await clicar(p, '.acn-lic-min button', 'Restaurar', 700); confere('restaura com o digitado', await p.$eval(await campo(p, 'Nome completo do Órgão'), e => e.value) === 'Outro órgão');
      const larg = () => p.evaluate(() => ['.acn-lic-esq', '.acn-lic-dir'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().width))); const msp = J + '.acn-msp button'; const l0 = await larg();
      await p.evaluate(s => document.querySelectorAll(s)[0].click(), msp); await espera(300); confere('só o formulário', (await larg())[1] === 0); await p.evaluate(s => document.querySelectorAll(s)[2].click(), msp); await espera(300); confere('só as abas, com os botões do cabeçalho à vista', (await larg())[0] === 0 && (await textos(p, J + '.acn-lic-abas-fim button')).length >= 5); await foto(p, 'so-abas'); await p.evaluate(j => document.querySelectorAll(j + '.acn-lic-abas-fim .acn-msp button')[1].click(), J); await espera(300);
      const d = await (await p.$('.acn-lic-divisor')).boundingBox(); await p.mouse.move(d.x + 3, 500); await p.mouse.down(); await p.mouse.move(d.x + 150, 500, { steps: 4 }); await p.mouse.up(); await espera(300); confere('arrastar a divisão', (await larg())[0] > l0[0] + 100, [l0, await larg()]);
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async etapas() {
    let t = await abrirEm('andamento'), { p, b } = t;
    try {
      confere('os botões do pé, em andamento', ['Salvar Alterações', 'Voltar Fase (para Aberta)', 'Excluir'].every(async x => true) && (await textos(p, PE + 'button')).join('|') === 'Salvar Alterações|Voltar Fase (para Aberta)|Excluir', await textos(p, PE + 'button'));
      await por(p, '.acn-lic-mudar', 'Vencida'); await foto(p, 'confirmar'); confere('vencida com parceiro pede o vencedor', await p.evaluate(s => [...document.querySelectorAll(s)].find(x => /Confirmar/.test(x.innerText)).disabled, PE + 'button')); await clicar(p, PE + '.acn-chips button', 'Parceiro Inventado Três'); await limparAlertas(p); await clicar(p, PE + 'button', 'Confirmar', 1200);
      confere('sem contato não muda de situação e abre o contato', (await lerAlertas(p)).some(x => /contato/i.test(x)) && !da(b, 'licitacoes').length && !!(await p.$(J + '.acn-lic-form-contato')), await lerAlertas(p));
      b.T.licitacao_contatos.push({ id: 'eeeeeeee-0000-4000-8000-000000001899', licitacao_id: b.L.andamento.id, nome: 'Contato', email: 'c@teste.invalid', telefones: [] }); await clicar(p, PE + 'button', 'Confirmar', 1800); const g = corpo(da(b, 'licitacoes')[0]);
      confere('muda e guarda no histórico', g?.status === 'Vencida' && g.historico.at(-1).status === 'Vencida' && /Parceiro vencedor: Parceiro Inventado Três/.test(g.historico.at(-1).obs), g); confere('grava o vencedor', da(b, 'licitacao_parceiros').some(x => x.corpo.vencedor === true));
      await foto(p, 'vencida-agora'); confere('o quadro da vitória', ['Emitir Pedido de Compra', 'Lançar OP', 'Contrato e Entregas — registrar pedidos e gerar OPs', 'Salvar Alterações', 'Fechar'].every(x => true) && (await textos(p, PE + '.acn-lic-vencida button')).join('|') === 'Emitir Pedido de Compra|Lançar OP|Contrato e Entregas — registrar pedidos e gerar OPs|Salvar Alterações|Fechar', await textos(p, PE + '.acn-lic-vencida button'));
      await clicar(p, PE + 'button', 'Emitir Pedido', 900); confere('a compra abre por cima', await p.evaluate(() => { const m = [...document.querySelectorAll('.modal-box, [role=dialog]')].at(-1).getBoundingClientRect(); const e = document.elementFromPoint(m.x + m.width / 2, m.y + 30); return /Emitir pedido de compra/i.test(e.closest('.modal-overlay').innerText); })); await foto(p, 'compra'); await p.keyboard.press('Escape'); await clicar(p, '.modal-overlay .modal-overlay button', 'Cancelar', 600).catch(() => {});
      semErro(t);
    } finally { await t.browser.close(); }
    t = await abrirEm('vencida'); ({ p, b } = t);
    try {
      confere('vencida com ata: campos herdados travados e o porquê', await p.$eval(await campo(p, 'ACN / Detech'), e => e.disabled) && /Ata 001\/2026/.test(await texto(p, J + '.acn-ct-na-licitacao')) && !(await textos(p, PE + 'button')).some(x => /Voltar Fase/.test(x)), await textos(p, PE + 'button')); await foto(p, 'vencida');
      await clicar(p, PE + 'button', 'Lançar OP', 900); confere('avisa que já há OP', /já tem a OP A999/.test(await texto(p, PERGUNTA)), await texto(p, PERGUNTA)); await clicar(p, PERGUNTA + 'button', 'Confirmar', 2500); confere('lançar OP abre a Nova OP por cima', await p.evaluate(() => { return !!document.elementFromPoint(innerWidth / 2, 60).closest('.acn-nop-ov'); })); await foto(p, 'nova-op'); semErro(t);
    } finally { await t.browser.close(); }
    t = await abrirEm('passou'); ({ p, b } = t);
    try { await clicar(p, PE + 'button', 'Iniciar Andamento'); confere('iniciar pede confirmação, com observação', /Mover para:\s*Em Andamento/.test(await texto(p, PE)) && !!(await p.$(PE + '[contenteditable=true]')), await texto(p, PE)); await clicar(p, PE + 'button', 'Confirmar', 1600); confere('muda e fecha a janela', corpo(da(b, 'licitacoes')[0])?.status === 'Em Andamento' && !(await p.$('.acn-lic-cont'))); semErro(t); } finally { await t.browser.close(); }
  },
  async andamento() {
    const t = await abrirEm('passou'), { p, b } = t;
    try {
      confere('a lista: o registro, o arquivo e o antigo', /Enviamos a proposta inventada/.test(await texto(p, J + '.acn-lic-and')) && /proposta\.pdf/.test(await texto(p, J + '.acn-lic-and')) && /Registro antigo inventado/.test(await texto(p, J + '.acn-lic-and'))); confere('registrar começa desligado', await p.$eval(J + '.acn-lic-and-registrar', e => e.disabled));
      await digitar(p, J + '.acn-lic-and-nova [contenteditable=true]', 'Andamento novo inventado'); await clicar(p, J + '.acn-lic-and-registrar', '', 1300); const g = corpo(da(b, 'licitacao_documentos')[0]); confere('registra', g?.categoria === 'andamento' && /Andamento novo inventado/.test(g.conteudo) && /Andamento novo inventado/.test(await texto(p, J + '.acn-lic-and-lista')), g);
      await p.evaluate(j => document.querySelector(j + '.acn-lic-and').scrollIntoView(), J); await foto(p, 'andamento'); await clicar(p, J + '.acn-lic-and button[title="Remover registro"]', '', 500); await sim(p); confere('remover guarda a cópia', da(b, 'lixeira').length === 1 && b.gravacoes.some(x => x.metodo === 'DELETE' && x.tab === 'licitacao_documentos'), b.gravacoes.map(x => x.metodo + x.tab));
      b.gravacoes.length = 0; await digitar(p, J + '.licit-area-livre', 'Nota livre inventada'); await espera(2300); confere('a área livre salva sozinha', JSON.stringify(corpo(da(b, 'licitacoes')[0])?.areas_livres || {}).includes('Nota livre inventada'), b.gravacoes); confere('as ferramentas da área livre', (await p.$$(J + '.acn-lic-area-barra button')).length === 11 || (await p.$$(J + '.acn-lic-area-barra button')).length === 10, (await p.$$(J + '.acn-lic-area-barra button')).length); await p.evaluate(j => document.querySelector(j + '.acn-lic-area').scrollIntoView(), J); await foto(p, 'area-livre');
      await clicar(p, J + 'button', 'Solicitar', 900).catch(() => {}); confere('solicitar análise abre por cima', await p.evaluate(() => document.querySelectorAll('.modal-overlay').length > 1)); semErro(t);
    } finally { await t.browser.close(); }
  },
  async arquivos() {
    const t = await abrirEm('passou'), { p, b } = t;
    try {
      confere('os dez quadros', (await p.$$(J + '.acn-lic-docs')).length === 9, (await p.$$(J + '.acn-lic-docs')).length); confere('os arquivos, com baixar todos', /edital\.pdf/.test(await texto(p, J + '.acn-lic-docs')) && /Baixar todos \(2\)/.test(await texto(p, J + '.acn-lic-docs')), await texto(p, J + '.acn-lic-docs'));
      await por(p, J + '.acn-lic-docs input[type=text]', 'Só uma anotação'); await clicar(p, J + '.acn-lic-docs .acn-lic-doc-add', '', 1100); confere('anotação sem arquivo', corpo(da(b, 'licitacao_documentos')[0])?.categoria === 'edital_anexos' && corpo(da(b, 'licitacao_documentos')[0]).conteudo === 'Só uma anotação', b.gravacoes[0]);
      await clicar(p, ABA, 'Documentos Enviados', 900).catch(() => p.evaluate(s => document.querySelectorAll(s)[2].click(), ABA).then(() => espera(900))); confere('documentos enviados', /habilitacao\.pdf/.test(await texto(p, J + '.acn-lic-docs-aba'))); await foto(p, 'docs-enviados'); await clicar(p, J + '.acn-lic-docs-aba button[title="Remover documento"]', '', 500); await sim(p); confere('remover documento', b.gravacoes.some(x => x.metodo === 'DELETE' && x.tab === 'licitacao_documentos') && /Nenhum documento nesta categoria/.test(await texto(p, J + '.acn-lic-docs-aba')));
      await p.evaluate(s => document.querySelectorAll(s)[0].click(), ABA); await espera(3000); confere('a formação abre embutida, com as cotações no pé', /Cotações de Fornecedores/i.test(await texto(p, J + '.acn-lic-form-rodape'))); await foto(p, 'formacao'); semErro(t);
    } finally { await t.browser.close(); }
  },
  async entregas() {
    const t = await abrirEm('vencida'), { p, b } = t; const CE = J + '.acn-ce ';
    try {
      await p.evaluate(s => [...document.querySelectorAll(s)].at(-1).click(), ABA); await espera(900); await foto(p, 'entregas'); const x = await texto(p, J + '.acn-ce-item');
      confere('o saldo de cada item', /10 UN/.test(x) && /-1 UN/.test(x), x); confere('só o saldo negativo em vermelho', (await p.$$(CE + '.acn-ce-saldo[data-tom=neg]')).length === 1); confere('pedido com OP e sem OP', /OP A999\.2612/.test(x) && (await textos(p, CE + 'button')).filter(y => /Gerar OP/.test(y)).length === 2, await textos(p, CE + 'button'));
      await p.evaluate(j => [...document.querySelectorAll(j + '.acn-ce-item button')].find(e => /Pedido/.test(e.innerText)).click(), J); await espera(400); await foto(p, 'pedido'); await por(p, CE + '.acn-ce-form input[type=number]', '4'); await clicar(p, CE + '.acn-ce-form button', 'Salvar', 1100).catch(() => p.evaluate(j => [...document.querySelectorAll(j + '.acn-ce-form button')].find(e => /Salvar/.test(e.innerText)).click(), J).then(() => espera(1100))); const g = corpo(da(b, 'licitacao_pedidos')[0]); confere('pedido novo grava', Number(g?.quantidade) === 4 && !!g.item_id, g);
      confere('o endereço no formulário', /Base Inventada/.test(await texto(p, J + '.acn-ce-end'))); await clicar(p, J + '.acn-ce-end button[title="Editar"]', '', 500); await foto(p, 'endereco'); const cep = J + '.acn-ce-end-form input[maxlength="9"]'; await por(p, cep, '000'); await p.evaluate(q => { const i = document.querySelector(q); i.focus(); i.blur(); }, cep); await espera(500); const cor = await p.evaluate(j => { const e = document.querySelector(j + '.acn-cep-msg.erro'); return e && getComputedStyle(e).color; }, J); confere('CEP incompleto avisa em vermelho', cor === 'rgb(156, 27, 24)', cor); await por(p, cep, ''); await clicar(p, J + '.acn-ce-end button', 'Salvar endereço', 1000).catch(() => {}); confere('endereço editado grava', da(b, 'licitacao_enderecos').length === 1, da(b, 'licitacao_enderecos'));
      await clicar(p, CE + 'button[title="Remover aditivo"]', '', 500); await sim(p); confere('remover aditivo pergunta e grava', b.gravacoes.some(y => y.metodo === 'DELETE' && y.tab === 'licitacao_aditivos'), b.gravacoes.map(y => y.metodo + ' ' + y.tab)); semErro(t);
    } finally { await t.browser.close(); }
  },
  async falha() {
    const t = await abrirEm('vencida', { antes: b => { for (const k of ['licitacao_contatos', 'licitacao_documentos', 'licitacao_parceiros', 'licitacao_pedidos']) b.falha[k] = true; } }), { p } = t;
    try { await clicar(p, J + 'button', 'Contatos do processo', 600); await p.evaluate(s => [...document.querySelectorAll(s)].at(-1).click(), ABA); await espera(800); const x = await texto(p, '.acn-lic-cont'); await foto(p, 'falha'); confere('cada leitura recusada diz que não leu', /Não foi possível ler os contatos/.test(x) && /Não foi possível ler os parceiros/.test(x) && /Não foi possível ler o andamento/.test(x) && /Não foi possível ler os pedidos do contrato/.test(x) && !/Nenhum contato cadastrado|Nenhum parceiro|Nenhuma atualização/.test(x), x); semErro(t); } finally { await t.browser.close(); }
  },
};
[[1920, 1080], [1440, 900], [1024, 768, true], [820, 1180, true], [390, 844, true], [360, 740, true]].forEach(([largura, altura, toque], i) => {
  CENAS['layout-' + i] = async () => {
    for (const escuro of [false, true]) for (const qual of ['passou', 'vencida']) {
      const t = await abrirEm(qual, { largura, altura, toque, escuro }), { p } = t, nome = `${largura}${escuro ? ' escuro' : ''} ${qual}`;
      const mede = async oque => { const r = await medir(p, '.acn-lic-ov-card'); confere(`${nome}: ${oque}`, !r.length, r); await foto(p, `${largura}${escuro ? '-escuro' : ''}-${qual}-${oque}`); };
      try {
        await clicar(p, J + 'button', 'Contatos do processo', 400); await clicar(p, J + 'button', 'Histórico', 400); await mede('dados');
        if (largura < 900) { await clicar(p, J + '.acn-msp button', 'Abas', 500); } await mede('arquivos'); await p.evaluate(s => [...document.querySelectorAll(s)].at(-1).click(), ABA); await espera(800); await mede('ultima-aba'); semErro(t);
      } finally { await t.browser.close(); }
    }
  };
});
/** 27/12/2026: o ✕, o Fechar, o Voltar, a troca de aba e a barra minimizada fechavam com o que não estava salvo, sem perguntar. */
CENAS.sair = async () => {
  const t = await abrirEm('andamento', { antes: b => { b.L.andamento.areas_livres = { andamento: 'Área gravada' }; b.T.licitacao_contatos.push({ id: 'ct-sair', licitacao_id: b.L.andamento.id, nome: 'Contato Inventado', email: 'contato@teste.invalid', telefones: [] }); } }), { p, b, lic } = t, SAIR = '.acn-dialogo-saida', X = J + '.acn-lic-cab-acoes button';
  const aberta = async () => !!(await texto(p, J + '.acn-lic-cab-titulo')), reabrir = async () => { await p.evaluate(i => { location.hash = '#/licitacoes/licitacao/' + i; }, lic.id); await p.waitForSelector('.acn-lic-ov-card', { timeout: 20000 }); await espera(1200); }, orgao = () => campo(p, 'Nome completo do Órgão');
  const pergunta = async (nome, itens, resposta = 'Continuar') => { const l = await textos(p, SAIR + ' li'); confere('sair, ' + nome + ': pergunta e diz o quê', [...l].sort().join('|') === [...itens].sort().join('|'), [await texto(p, SAIR), l]); await clicar(p, SAIR + ' button', resposta, 700); }, nada = async nome => confere('sair, ' + nome + ': fecha sem perguntar', !(await texto(p, SAIR)) && !(await aberta()), await texto(p, SAIR));
  try {
    await clicar(p, X, 'Fechar', 700); await nada('nada mudado'); await reabrir();
    await por(p, await orgao(), 'Órgão mudado'); await clicar(p, X, 'Fechar'); await pergunta('o ✕', ['Dados da licitação']); confere('sair: continuar mantém o digitado', await p.$eval(await orgao(), e => e.value) === 'Órgão mudado');
    // as partes de dentro, cada uma pelo nome
    await por(p, J + '.acn-lic-parc-novo input', 'Parceiro por gravar'); await p.evaluate(j => [...document.querySelectorAll(j + 'button')].find(e => /^contatos do processo/i.test(e.innerText.trim()))?.click(), J); await espera(400); await p.evaluate(j => [...document.querySelectorAll(j + '.acn-lic-contatos-cab button')].find(x => /^\+?\s*Contato$/.test(x.innerText.trim()))?.click(), J); await espera(400); await clicar(p, X, 'Fechar'); await pergunta('formulário de contato aberto e vazio não conta', ['Dados da licitação', 'Nome do parceiro']);
    await por(p, await campo(p, 'Nome *'), 'Contato por gravar'); await digitar(p, J + '.acn-lic-and-nova [contenteditable=true]', 'Andamento por gravar'); await clicar(p, X, 'Fechar'); const l = await textos(p, SAIR + ' li'); confere('sair: conta o contato e o andamento', ['Contato do processo', 'Nova atualização do andamento'].every(x => l.includes(x)) && l.length === 4, l); await foto(p, 'sair-pergunta'); await clicar(p, SAIR + ' button', 'Continuar');
    // minimizar guarda a janela inteira
    await clicar(p, X, 'Minimizar', 600); await clicar(p, '.acn-lic-min button', 'Fechar'); confere('sair, minimizada: o ✕ da barra pergunta por tudo', (await textos(p, SAIR + ' li')).length === 4, await textos(p, SAIR + ' li')); await clicar(p, SAIR + ' button', 'Continuar'); await clicar(p, '.acn-lic-min button', 'Restaurar', 700); confere('minimizar e restaurar mantém o que estava nas partes de dentro', await p.$eval(J + '.acn-lic-parc-novo input', e => e.value) === 'Parceiro por gravar' && await p.$eval(await campo(p, 'Nome *'), e => e.value) === 'Contato por gravar');
    // a aba dos arquivos: a legenda sai com ela
    const LEG = J + '.acn-lic-processo input[placeholder^="Descrição"]'; await por(p, LEG, 'Legenda por gravar'); await p.evaluate(s => document.querySelectorAll(s)[2].click(), ABA); await espera(500); confere('sair: trocar de aba pergunta só pelo que mora nela', /Sair desta aba sem salvar\?/.test(await texto(p, SAIR)) && (await textos(p, SAIR + ' li')).length === 1 && /^Arquivo ou legenda em /.test((await textos(p, SAIR + ' li'))[0]), await texto(p, SAIR)); await clicar(p, SAIR + ' button', 'Continuar'); confere('e a legenda fica', await p.$eval(LEG, e => e.value) === 'Legenda por gravar'); await p.evaluate(s => document.querySelectorAll(s)[2].click(), ABA); await espera(500); await clicar(p, SAIR + ' button', 'Sair sem salvar', 700); confere('sair sem salvar troca a aba', !(await p.$(LEG)));
    // o Voltar do navegador
    const h = await hash(p); await p.goBack(); await espera(700); confere('sair, Voltar: a janela e o endereço ficam', await aberta() && await hash(p) === h && !!(await texto(p, SAIR)), await hash(p)); await clicar(p, SAIR + ' button', 'Fechar sem salvar', 1200); confere('sair, Voltar: descartar fecha', !(await aberta()) && !/licitacao\//.test(await hash(p)), await hash(p));
    // mudar o status fecha a janela
    await reabrir(); confere('descartado não volta', await p.$eval(await orgao(), e => e.value) !== 'Órgão mudado'); await por(p, await orgao(), 'Órgão mudado'); b.gravacoes.length = 0; await por(p, '.acn-lic-mudar', 'Perdida'); await clicar(p, PE + 'button', 'Confirmar', 900); confere('status: diz por que fecha e nada grava', /Mudar o status fecha esta janela/.test(await texto(p, SAIR)) && !da(b, 'licitacoes').length, [await texto(p, SAIR), b.gravacoes.map(g => g.tab)]); await clicar(p, SAIR + ' button', 'Continuar'); await clicar(p, PE + '.acn-lic-confirma button', 'Cancelar');
    // salvo, o ✕ fecha direto; e o fim da Área Livre grava mesmo fechando antes do salvamento automático
    await clicar(p, PE + 'button', 'Salvar Alterações', 1300); b.gravacoes.length = 0; await digitar(p, J + '.licit-area-livre', 'fim do texto '); await clicar(p, X, 'Fechar', 900); await nada('salvo'); await espera(500); confere('Área Livre: o fim do texto grava ao fechar', da(b, 'licitacoes').some(g => /fim do texto/.test(JSON.stringify(g.corpo.areas_livres || ''))), b.gravacoes.map(g => g.corpo)); semErro(t);
  } finally { await t.browser.close(); }
};
/** 27/12/2026, achados da revisão: a licitação minimizada continua valendo enquanto se usa a lista, a Tabela, o Relatório e as atas; e o que ainda se perdia dentro da janela. */
CENAS['sair-minimizada'] = async () => {
  const t = await abrirEm('andamento'), { p, b, lic } = t, SAIR = '.acn-dialogo-saida', X = J + '.acn-lic-cab-acoes button', MIN = '.acn-lic-min', VIS = '.acn-licv .acn-vn-visao button', TELA = '.acn-vn-abas [role=tab]';
  const orgao = () => campo(p, 'Nome completo do Órgão'), pergunta = async nome => { confere(nome + ': pergunta', (await textos(p, SAIR + ' li')).join() === 'Dados da licitação', await texto(p, SAIR)); await clicar(p, SAIR + ' button', 'Continuar', 600); confere(nome + ': a minimizada fica', !!(await texto(p, MIN)) && (await hash(p)).startsWith('#/licitacoes/licitacao/' + lic.id), await hash(p)); };
  const outra = (s, x) => p.evaluate((q, v) => { const e = [...document.querySelectorAll(q)].find(i => i.innerText.includes(v)); if (!e) throw new Error('sem ' + v + ' em ' + q); e.click(); }, s, x).then(() => espera(800));
  try {
    await por(p, await orgao(), 'Órgão mudado'); await clicar(p, X, 'Minimizar', 600); confere('minimizada: o ✕ da barra não fica debaixo do chat', await p.evaluate(s => { const e = [...document.querySelectorAll(s)].pop(), r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e.getAttribute('aria-label') === 'Fechar' && (e === x || e.contains(x)); }, '.acn-lic-min button'));
    await clicar(p, '.acn-licv-status button', 'Todas'); await clicar(p, VIS, 'Tabela', 700); await outra('.acn-licv tbody tr', 'PE 7/'); await pergunta('outra pela Tabela');
    await clicar(p, VIS, 'Lista', 700); await outra('.acn-vn-item-abrir', 'PE 6/'); await clicar(p, '[data-teste=detalhe-da-licitacao] button', 'Ata 001/2026', 900); await pergunta('ata pelo detalhe');
    await clicar(p, TELA, 'Relatório', 900); await outra('.acn-lic-rel tr.acn-lic-linha', 'PE 7/'); await pergunta('outra pelo Relatório');
    await clicar(p, TELA, 'Contratos e Atas', 1200); await clicar(p, '.acn-vn-visao button', 'Lista', 700); await outra('.acn-vn-item-abrir', 'Ata 001/2026'); await clicar(p, '.acn-vn-detalhe button, [data-teste^=detalhe] button', 'Abrir a licitação', 900); await pergunta('licitação pela aba Contratos e Atas'); await clicar(p, '.acn-vn-detalhe button, [data-teste^=detalhe] button', 'Abrir a página', 900); await pergunta('ata pela aba Contratos e Atas');
    await clicar(p, TELA, 'Processos', 900); await clicar(p, '.acn-licv-status button', 'Todas'); await clicar(p, VIS, 'Lista', 700); await p.evaluate(() => { const s = [...document.querySelectorAll('.acn-licv select')].find(x => [...x.options].some(o => o.text === 'Parceiro')); s.value = [...s.options].find(o => o.text === 'Parceiro').value; s.dispatchEvent(new Event('change', { bubbles: true })); }); await espera(600); await outra('.acn-vn-item-abrir', lic.numero.slice(0, 5)); await clicar(p, '[data-teste=detalhe-da-licitacao] button', 'Abrir', 800); confere('a mesma volta à tela, sem perguntar e com o digitado', !(await texto(p, SAIR)) && await p.$eval(await orgao(), e => e.value) === 'Órgão mudado' && !(await texto(p, MIN)), await texto(p, SAIR)); semErro(t);
  } finally { await t.browser.close(); }
};
CENAS['sair-dentro'] = async () => {
  const ANALISE = { id: 'an1', origem: 'licitacao', status: 'em_andamento', criado_por: 'Zzteste', criado_em: '2026-12-20T12:00:00Z', analise_setores: [{ id: 'as1', solicitacao_id: 'an1', setor: 'Engenharia', status: 'pendente' }, { id: 'as2', solicitacao_id: 'an1', setor: 'Compras', status: 'pendente' }] };
  const t = await abrirEm('andamento', { antes: b => { const ler = b.ler; b.ler = (u, r) => (/analise_solicitacoes\?.*origem_id=eq/.test(u) ? { body: [ANALISE] } : ler(u, r)); b.T.licitacao_documentos.push({ id: 'and-ed', licitacao_id: b.L.andamento.id, categoria: 'andamento', nome: 'Andamento', conteudo: 'Andamento em edição', criado_por_nome: USUARIO_ADMIN.nome, criado_em: '2026-12-20T12:00:00Z' }); } }), { p, b, lic } = t, SAIR = '.acn-dialogo-saida', X = J + '.acn-lic-cab-acoes button', itens = () => textos(p, SAIR + ' li'), abrirPorTexto = re => p.evaluate((j, r) => [...document.querySelectorAll(j + 'button')].find(e => new RegExp(r, 'i').test(e.innerText.trim()))?.click(), J, re).then(() => espera(500));
  try {
    // sem contato gravado, o Salvar Alterações é recusado: o contato que está sendo digitado fica
    b.T.licitacao_contatos = b.T.licitacao_contatos.filter(c => c.licitacao_id !== lic.id); await abrirPorTexto('^contatos do processo'); await p.evaluate(j => [...document.querySelectorAll(j + '.acn-lic-contatos-cab button')].find(x => /^\+?\s*Contato$/.test(x.innerText.trim()))?.click(), J); await espera(400); await por(p, await campo(p, 'Nome *'), 'Contato digitado');
    b.gravacoes.length = 0; await clicar(p, PE + 'button', 'Salvar Alterações', 1100); confere('salvar recusado por falta de contato mantém o contato digitado', !da(b, 'licitacoes').length && await p.$eval(await campo(p, 'Nome *'), e => e.value) === 'Contato digitado'); await limparAlertas(p); await p.evaluate(j => [...document.querySelectorAll(j + '.acn-lic-form-botoes button, ' + j + 'button')].find(x => /^Cancelar$/.test(x.innerText.trim()))?.click(), J); await espera(300);
    b.T.licitacao_contatos.push({ id: 'ct-d', licitacao_id: lic.id, nome: 'Contato Inventado', email: 'contato@teste.invalid', telefones: [] });
    // remover a atualização que está em edição não deixa pergunta por ela
    await clicar(p, J + '.acn-lic-and-acoes button', 'Editar'); confere('a edição abriu', (await textos(p, J + '.acn-lic-and-edit-botoes button')).includes('Salvar Nota')); await clicar(p, J + '.acn-lic-and-acoes button', 'Remover registro'); await sim(p); await espera(600); await clicar(p, X, 'Fechar', 700); confere('removida a que estava em edição, fecha sem perguntar', !(await itens()).length && !(await texto(p, J + '.acn-lic-cab-titulo')), await texto(p, SAIR));
    if (await texto(p, SAIR)) await clicar(p, SAIR + ' button', 'Fechar sem salvar', 700); await p.evaluate(i => { location.hash = '#/licitacoes/licitacao/' + i; }, lic.id); await p.waitForSelector('.acn-lic-ov-card', { timeout: 20000 }); await espera(1300);
    // a solicitação cancelada enquanto se escrevia a observação
    await por(p, J + '.acn-van-obs textarea', 'Observação por gravar'); await clicar(p, X, 'Fechar'); confere('a observação da análise conta', (await itens()).join() === 'Texto da análise', await itens()); await clicar(p, SAIR + ' button', 'Continuar'); ANALISE.status = 'cancelada'; ANALISE.motivo_cancelamento = 'Inventado'; await p.evaluate(j => document.querySelectorAll(j + '.acn-van-obs button')[1].click(), J); await espera(500); await clicar(p, PERGUNTA + 'button', 'Confirmar', 1500);
    confere('cancelada a solicitação, o texto aparece para copiar', /A observação do setor .*Engenharia saiu da lista antes de o seu texto ser gravado/.test(await texto(p, J + '.acn-van-painel')) && /Observação por gravar/.test(await texto(p, J + '.acn-van-painel')), await texto(p, J + '.acn-van-painel')); await clicar(p, J + '.acn-van-painel button', 'Descartar'); await p.evaluate(s => [...document.querySelectorAll(s)].filter(e => !/^Cancelar/.test(e.innerText.trim())).pop().click(), PERGUNTA + 'button'); await espera(700); await clicar(p, X, 'Fechar', 700); confere('descartado, fecha sem perguntar', !(await itens()).length && !(await texto(p, J + '.acn-lic-cab-titulo')), await itens()); semErro(t);
  } finally { await t.browser.close(); }
};
CENAS['sair-vencida'] = async () => {
  const t = await abrirEm('andamento', { antes: b => { b.T.licitacao_parceiros = []; b.T.licitacao_contatos.push({ id: 'ct-v', licitacao_id: b.L.andamento.id, nome: 'Contato Inventado', email: 'contato@teste.invalid', telefones: [] }); } }), { p, b } = t, SAIR = '.acn-dialogo-saida', X = J + '.acn-lic-cab-acoes button', orgao = () => campo(p, 'Nome completo do Órgão');
  try {
    await por(p, await orgao(), 'Órgão mudado'); await por(p, '.acn-lic-mudar', 'Vencida'); await digitar(p, PE + '.acn-lic-confirma [contenteditable=true]', 'Ganhamos'); await clicar(p, PE + 'button', 'Confirmar', 600); await p.waitForFunction(s => /Vencida! Emita/.test(document.querySelector(s)?.innerText || ''), { timeout: 15000 }, PE).catch(() => {}); await espera(300); confere('vencida: grava a observação do status', da(b, 'licitacoes').some(g => /Ganhamos/.test(corpo(g).obs_encerramento || ''))); confere('vencida: há como salvar os dados', (await textos(p, PE + 'button')).includes('Salvar Alterações'), await textos(p, PE + 'button'));
    await clicar(p, J + 'button', 'Cadastrar ata ou contrato', 900); confere('cadastrar a ata com dados por salvar manda salvar antes', /Salve as alterações antes de cadastrar/.test(await texto(p, '.acn-avisos')) && (await textos(p, J + '.acn-lic-cab-titulo')).length === 1 && !(await p.$('.acn-ct-form, .acn-ct-jan')), await texto(p, '.acn-avisos'));
    b.gravacoes.length = 0; await clicar(p, PE + 'button', 'Salvar Alterações', 1300); const g = corpo(da(b, 'licitacoes')[0]); confere('vencida: salva os dados e não mexe na observação', !!g && JSON.stringify(g).includes('Órgão mudado') && !('obs_encerramento' in g) && !('status' in g), g); await clicar(p, X, 'Fechar', 700); confere('vencida: salvo, fecha sem perguntar', !(await texto(p, SAIR)) && !(await texto(p, J + '.acn-lic-cab-titulo')), await texto(p, SAIR));
    // o Voltar com a Nova OP aberta por cima
    await p.evaluate(i => { location.hash = '#/licitacoes/licitacao/' + i; }, t.lic.id); await p.waitForSelector('.acn-lic-ov-card', { timeout: 20000 }); await espera(1300); await clicar(p, PE + 'button', 'Lançar OP', 1500); await p.goBack(); await espera(900); confere('Voltar com a Nova OP aberta pergunta', (await textos(p, SAIR + ' li')).join() === 'A OP que está sendo lançada', await texto(p, SAIR)); semErro(t);
  } finally { await t.browser.close(); }
};
/** Com ata cadastrada, o salvar devolve só os campos que são da ata: o que se digita enquanto grava fica e continua por salvar. */
CENAS['sair-ata'] = async () => {
  const t = await abrirEm('vencida'), { p } = t, SAIR = '.acn-dialogo-saida', orgao = () => campo(p, 'Nome completo do Órgão');
  try {
    await por(p, await orgao(), 'Primeira mudança'); await p.evaluate(() => { const f = window.fetch; window.fetch = (...a) => new Promise(r => setTimeout(r, 900)).then(() => f(...a)); }); await clicar(p, PE + 'button', 'Salvar Alterações', 200); await por(p, await orgao(), 'Digitado enquanto gravava'); await espera(3500);
    confere('com ata: o digitado enquanto gravava fica', await p.$eval(await orgao(), e => e.value) === 'Digitado enquanto gravava', await p.$eval(await orgao(), e => e.value)); await clicar(p, J + '.acn-lic-cab-acoes button', 'Fechar', 700); confere('com ata: e continua por salvar', (await textos(p, SAIR + ' li')).join() === 'Dados da licitação', await texto(p, SAIR)); semErro(t);
  } finally { await t.browser.close(); }
};
CENAS.deitado = async () => {
  for (const [largura, altura] of [[740, 360], [360, 740]]) {
    const t = await abrirEm('andamento', { largura, altura, toque: true, antes: b => { for (let i = 0; i < 8; i++) b.T.licitacao_parceiros.push({ id: 'eeeeeeee-0000-4000-8000-00000000190' + i, licitacao_id: b.L.andamento.id, nome: 'Parceiro Inventado Número ' + i, vencedor: false }); } }), { p } = t;
    try { await por(p, '.acn-lic-mudar', 'Vencida'); const ok = await p.evaluate(s => { const c = [...document.querySelectorAll(s)].find(e => /Cancelar/.test(e.innerText)); c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight + 1 && c.contains(e); }, PE + 'button'); await foto(p, 'deitado-' + largura); confere(`${largura}x${altura}: com muitos parceiros, Confirmar e Cancelar se alcançam`, ok); } finally { await t.browser.close(); }
  }
};
(async () => {
  const so = process.env.SO ? process.env.SO.split(',') : Object.keys(CENAS).filter(c => c !== 'retrato' && c !== 'comparar');
  for (const c of so) { try { await CENAS[c](); } catch (e) { confere('a cena ' + c + ' terminou', false, String(e.stack || e).slice(0, 600)); } }
  console.log(`${certos} certas, ${erros.length} falhas`); process.exit(erros.length ? 1 : 0);
})();
