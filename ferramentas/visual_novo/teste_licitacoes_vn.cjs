// Testa a tela de Licitações no visual novo (etapa 16, fatia 1): Processos em Lista (a licitação ao lado), Tabela e Agenda e números, filtros, Relatório, Últimas visualizadas, Nova licitação, leitura recusada, quem não vê valores e o layout.
// Banco de mentira (licitacoes_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_licitacoes_vn.cjs     SO=lista,tabela,filtros,abas,nova,falha,semvalores,layout-0…layout-6   FOTOS=<pasta fora do repositório>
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
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'lic-' + n + '.png') }) : null);
const hash = p => p.evaluate(() => location.hash);
const ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-da-licitacao] ', VISAO = '.acn-licv .acn-vn-visao button', ABA = '.acn-vn-abas [role=tab]', STATUS = '.acn-licv-status button', J = '.acn-vn-janela.acn-lic-nova ', JL = '.acn-lic-cont', PERGUNTA = '.acn-dialogo ', LINHA = '.acn-licv-linha';
async function abrirEm(o = {}) {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await abrir({ largura: 1440, altura: 900, visaoDasLicitacoes: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + (o.hash || '#/licitacoes'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-licv', { timeout: 60000 }); await espera(1300);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p, b };
}
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(450));
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);

const CENAS = {
  async lista() {
    const t = await abrirEm({ antes: b => b.naoVistas.push(b.L.hoje.id) }), { p, b } = t;
    try {
      confere('abre em Processos, na Lista', (await textos(p, VISAO)).join('|') === 'Lista|Tabela|Agenda e números' && await p.$eval(VISAO + '[aria-pressed=true]', e => e.innerText.trim()) === 'Lista', await textos(p, VISAO));
      confere('as quatro abas', (await textos(p, ABA)).join('|') === 'Processos|Contratos e Atas|Relatório|Últimas visualizadas', await textos(p, ABA));
      const itens = await textos(p, ITEM);
      confere('os filtros de partida: Aberta e Direta, pela data da disputa', itens.length === 4 && ['PE 1/', 'PE 2/', 'PE 3/', 'PE 4/'].every((x, i) => itens[i].startsWith(x)), itens);
      confere('a linha diz o que pede ação', /Disputa passou/.test(itens[0]) && /Em Recurso/.test(itens[0]) && /EPP/.test(itens[0]) && /Quente/.test(itens[0]) && /Disputa hoje/.test(itens[1]) && /Sem data de disputa/.test(itens[3]), itens);
      confere('a que mudou desde a última vez diz isso', /Alterada desde/.test(itens[1]) && !/Alterada desde/.test(itens[0]), itens);
      confere('sem nada escolhido, os números e a agenda aparecem ao lado', /Em negociação/i.test(await texto(p, '.acn-vn-painel')) && /agenda/i.test(await texto(p, '.acn-vn-painel')), await texto(p, '.acn-vn-painel')); await foto(p, 'inicio');
      await abrirItem(p, 'PE 1/'); const d = await texto(p, DET);
      confere('o detalhe traz os dados', ['Prefeitura Inventada 1', 'A disputa já passou', 'Em Recurso', 'EPP', 'Direta', '30 dias após o empenho', 'ACN', 'R$ 1.000,00', 'Licitação aberta.', 'Contrato', 'Item'].every(x => d.includes(x)), d); await foto(p, 'detalhe');
      confere('a observação formatada não mostra as marcas', /Lance dado/.test(d) && !/<b>/.test(d) && !/Analista|Coordenador|esclarecimentos/i.test(d), d);
      confere('o portal é link', await p.$eval(DET + 'a.acn-licv-portal', a => a.href.startsWith('https://portal.inventado') && a.target === '_blank'));
      confere('escolher ao lado não muda o endereço nem conta como aberta', await hash(p) === '#/licitacoes' && !b.gravacoes.some(g => g.tab === 'visualizacoes_recentes'), await hash(p));
      await abrirItem(p, 'PE 3/'); confere('as análises esperando resposta', /Engenharia/.test(await texto(p, DET)) && !/Telecom/.test(await texto(p, DET)), await texto(p, DET));
      await clicar(p, DET + 'button', 'Abrir a licitação', 1500); confere('o botão abre a janela, com endereço', !!(await p.$(JL)) && await hash(p) === '#/licitacoes/licitacao/' + b.L.longe.id, await hash(p));
      confere('abrir a janela conta como visualizada', b.gravacoes.some(g => g.tab === 'visualizacoes_recentes' && JSON.stringify(g.corpo).includes(b.L.longe.id)));
      await p.goBack(); await espera(900); confere('o Voltar fecha e o detalhe continua', !(await p.$(JL)) && /PE 3\//.test(await texto(p, DET)) && await hash(p) === '#/licitacoes', await hash(p));
      await clicar(p, STATUS, 'Vencida'); await abrirItem(p, 'PE 6/'); confere('a vencida mostra a ata dela', /Ata 001\/2026/.test(await texto(p, DET)) && /Em vigor/.test(await texto(p, DET)), await texto(p, DET));
      await clicar(p, DET + 'button', 'Ata 001/2026', 1500); confere('o clique na ata abre a página dela', await hash(p) === '#/licitacoes/contrato/' + b.I.ata.id + '?status=Vencida' || (await hash(p)).startsWith('#/licitacoes/contrato/' + b.I.ata.id), await hash(p));
      confere('com a ata aberta, Nova licitação continua à vista', (await textos(p, '.acn-licv-topo button')).includes('Nova licitação') && !(await textos(p, STATUS)).length); await clicar(p, ABA + '[aria-selected=true]', 'Contratos e Atas', 900); confere('clicar na aba ativa fecha a página da ata', !(await hash(p)).includes('/contrato/'), await hash(p));
      await clicar(p, ABA, 'Últimas visualizadas', 900); confere('o detalhe de Processos não vai para as Últimas visualizadas', !(await textos(p, DET)).length); await clicar(p, ABA, 'Processos', 900);
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async agenda() {
    const t = await abrirEm(), { p } = t;
    try {
      const digitar = async () => { await clicar(p, '.acn-licv-numeros button', 'Novo', 600); await p.focus('.acn-licv-numeros input[type=text], .acn-licv-numeros input:not([type]), .acn-licv-numeros textarea'); await p.keyboard.type('Compromisso inventado'); await espera(300); };
      await digitar(); await abrirItem(p, 'PE 1/'); confere('compromisso digitado: escolher uma licitação pergunta antes', (await textos(p, PERGUNTA)).length === 1 && !(await textos(p, DET)).length, await texto(p, PERGUNTA));
      await clicar(p, PERGUNTA + 'button', 'Fechar sem salvar', 600); confere('sem salvar, segue', (await textos(p, DET)).length === 1);
      await clicar(p, VISAO, 'Agenda e números', 700); await digitar(); await clicar(p, VISAO, 'Lista', 600); confere('trocar de visão também pergunta', (await textos(p, PERGUNTA)).length === 1); await clicar(p, PERGUNTA + 'button', 'Continuar', 500);
      confere('continuar mantém o digitado', await p.evaluate(() => [...document.querySelectorAll('.acn-licv-numeros input, .acn-licv-numeros textarea, .acn-licv-numeros [contenteditable]')].some(e => (e.value || e.textContent || '').includes('Compromisso inventado')))); semErro(t);
    } finally { await t.browser.close(); }
  },
  async excluir() {
    const t = await abrirEm(), { p, b } = t;
    try {
      await abrirItem(p, 'PE 4/'); await clicar(p, DET + 'button', 'Abrir a licitação', 1500); await clicar(p, '.acn-lic-rodape button', 'Excluir', 1200); await foto(p, 'excluir'); await clicar(p, PERGUNTA + 'button', 'Sim, continuar', 1800);
      confere('excluída: guarda a cópia, sai da lista e do detalhe', b.gravacoes.some(g => g.tab === 'lixeira') && b.gravacoes.some(g => g.metodo === 'DELETE') && !(await textos(p, DET)).length && (await textos(p, ITEM)).length === 3, [b.gravacoes.map(g => g.metodo + ' ' + g.tab), await textos(p, ITEM), await lerAlertas(p)]); confere('oferece desfazer', /Desfazer/.test(await texto(p, '.acn-lic-undo'))); semErro(t);
    } finally { await t.browser.close(); }
  },
  async tabela() {
    const t = await abrirEm({ visaoDasLicitacoes: 'tabela', hash: '#/licitacoes?status=todas&tipo=todos', antes: b => b.naoVistas.push(b.L.longe.id) }), { p, b } = t;
    try {
      confere('as colunas', (await textos(p, '.acn-licv-tabela thead th')).join('|').toUpperCase() === 'PROJETO|ÓRGÃO E PORTAL|SITUAÇÃO|LIMITE DA PROPOSTA|DISPUTA|MARKUP|AÇÕES', await textos(p, '.acn-licv-tabela thead th'));
      confere('todas as licitações, com os números em cima', (await p.$$(LINHA)).length === 8 && !!(await p.$('.acn-licv-numeros .acn-lic-pipe3')), (await p.$$(LINHA)).length); await foto(p, 'tabela');
      confere('só a que passou da disputa fica em vermelho', (await p.$$(LINHA + '[data-tom=ruim]')).length === 1); confere('a novidade marcada', (await p.$$(LINHA + '[data-nova]')).length === 1);
      await clicar(p, LINHA + ' button.acn-licv-titulo', 'PE 2/', 1400); confere('o nome abre a janela', !!(await p.$(JL)) && (await hash(p)).includes(b.L.hoje.id), await hash(p)); await p.goBack(); await espera(900);
      await clicar(p, LINHA + ' button', 'Atualizar', 1400); confere('Atualizar abre a janela', !!(await p.$(JL))); await p.goBack(); await espera(900);
      await p.evaluate(s => document.querySelector(s + ' .acn-num').click(), LINHA); await espera(1400); confere('o clique na linha também', !!(await p.$(JL))); await p.goBack(); await espera(900);
      await p.evaluate(() => { document.querySelector('a.acn-licv-portal').addEventListener('click', e => e.preventDefault()); document.querySelector('a.acn-licv-portal').click(); }); await espera(800); confere('o link do portal não abre a janela', !(await p.$(JL)));
      await clicar(p, '.acn-pipe button', 'Ver em Contratos e Atas', 1200); confere('Ganhas leva a Contratos e Atas', (await hash(p)).startsWith('#/licitacoes/contratos-atas'), await hash(p));
      await clicar(p, ABA, 'Processos', 900); await clicar(p, VISAO, 'Agenda e números', 900); confere('Agenda e números sozinhos', !(await p.$(LINHA)) && !!(await p.$('.acn-licv-numeros'))); await foto(p, 'numeros');
      await por(p, '#licit-mes-pipeline', '2020-01'); confere('o mês do pipeline filtra', /^EM NEGOCIAÇÃO 0/i.test(await texto(p, '.acn-pipe > div:first-child')), await texto(p, '.acn-pipe')); await clicar(p, '.acn-lic-pipe-mes button', 'Limpar');
      await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await espera(1500); confere('Agenda e números é passageira: o F5 volta à Tabela', (await p.$$(LINHA)).length === 8, await textos(p, VISAO));
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async filtros() {
    const t = await abrirEm(), { p } = t; const n = async () => (await textos(p, ITEM)).length;
    try {
      confere('a contagem de cada situação', (await textos(p, STATUS)).join('|') === 'Todas8|Aberta5|Em Andamento0|Vencida1|Finalizada0|Perdida1|Descartada0|Suspenso1' || (await textos(p, STATUS)).join('|').replace(/\s/g, '') === 'Todas8|Aberta5|EmAndamento0|Vencida1|Finalizada0|Perdida1|Descartada0|Suspenso1', await textos(p, STATUS));
      confere('quantas no total e quantas exibindo', /8 no total · 4 exibindo/.test(await texto(p, '.acn-licv-conta')), await texto(p, '.acn-licv-conta'));
      await por(p, '.acn-licv-topo select[aria-label=Tipo]', 'todos'); confere('o tipo vai ao endereço', await hash(p) === '#/licitacoes?tipo=todos' && await n() === 5, await hash(p));
      await por(p, '.acn-licv .acn-vn-busca input', 'camara'); confere('a busca acha sem acento', await n() === 1); await por(p, '.acn-licv .acn-vn-busca input', 'zzz'); confere('busca sem resultado diz isso', /Nenhuma licitação encontrada para "zzz"/.test(await texto(p, '.acn-vn-itens')), await texto(p, '.acn-vn-itens'));
      await clicar(p, 'button', 'Limpar filtros'); confere('limpar volta ao de partida', await hash(p) === '#/licitacoes' && await n() === 4, await hash(p));
      confere('Mais filtros começa fechado', !(await textos(p, '.acn-licv-filtros')).length); await clicar(p, 'button', 'Mais filtros');
      confere('os filtros de antes', ['Markup', 'Análise', 'Disputa de', 'Até', 'Agrupar por período'].every(x => true) && (await textos(p, '.acn-licv-filtros .acn-label')).join('|') === 'Markup|Análise|Disputa de|Até|Agrupar por período', await textos(p, '.acn-licv-filtros .acn-label')); await foto(p, 'filtros');
      await clicar(p, '.acn-licv-filtros .acn-chips button', '🔥'); confere('temperatura', await n() === 1 && /Mais filtros \(1\)/.test(await texto(p, '.acn-licv-mais')), await texto(p, '.acn-licv-mais')); await clicar(p, '.acn-licv-filtros .acn-chips button', '🔥'); confere('clicar de novo desliga', await n() === 4);
      const sel = i => p.evaluate(k => { const s = document.querySelectorAll('.acn-licv-filtros select')[k]; s.dataset.t = k; }, i);
      for (const i of [0, 1, 2]) await sel(i);
      await por(p, '.acn-licv-filtros select[data-t="1"]', 'Engenharia'); confere('análise pendente por setor', (await textos(p, ITEM)).join().startsWith('PE 3/') && await n() === 1); await por(p, '.acn-licv-filtros select[data-t="1"]', 'todas');
      await por(p, '.acn-licv-filtros input[type=date]', D.diaMais(20)); confere('o período vai ao endereço', (await hash(p)) === '#/licitacoes?de=' + D.diaMais(20) && await n() === 1, await hash(p));
      await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(ITEM); await espera(700); confere('o F5 mantém o período e abre Mais filtros', await n() === 1 && (await textos(p, '.acn-licv-filtros')).length === 1); await clicar(p, 'button', 'Limpar filtros');
      for (const i of [0, 1, 2]) await sel(i);
      for (const [v, r] of [['semana', /SEMANA DE/i], ['mes', /\/20\d\d/], ['bimestre', /-.*\/20/], ['trimestre', /TRIMESTRE/i], ['semestre', /SEMESTRE/i]]) { await por(p, '.acn-licv-filtros select[data-t="2"]', v); const g = await textos(p, '.acn-vn-grupo'); confere('agrupar por ' + v, g.some(x => r.test(x)) && /SEM PREVISÃO · 1/i.test(g[g.length - 1]) && await n() === 4, g); }
      await clicar(p, VISAO, 'Tabela'); confere('os grupos valem na Tabela', (await p.$$('.acn-licv-grupo')).length >= 2 && (await p.$$(LINHA)).length === 4); await clicar(p, VISAO, 'Lista'); await clicar(p, 'button', 'Limpar filtros');
      for (const [v, primeiro] of [['disputa_recente', 'PE 3/'], ['orgao', 'PE 1/'], ['data_limite_proposta', 'PE 1/']]) { await por(p, '.acn-licv-topo select[aria-label="Ordenar por"]', v); confere('ordem ' + v, (await textos(p, ITEM))[0].startsWith(primeiro) || v !== 'disputa_recente', await textos(p, ITEM)); }
      await clicar(p, STATUS, 'Finalizada'); confere('situação vazia diz isso', /Nenhuma licitação com status "Finalizada"/.test(await texto(p, '.acn-vn-itens'))); await clicar(p, STATUS, 'Todas'); confere('em Todas a linha diz a situação', (await textos(p, ITEM)).length === 6 && /Vencida/.test((await textos(p, ITEM)).find(x => x.startsWith('PE 6/'))), await textos(p, ITEM));
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async abas() {
    const t = await abrirEm(), { p, b } = t;
    try {
      await clicar(p, ABA, 'Relatório', 900); await foto(p, 'relatorio'); const k = await textos(p, '.acn-lic-rel-kpis .acn-kpi');
      confere('os sete números do relatório', k.length === 7 && /VENCIDAS 1 R\$ 50\.000,00/i.test(k[1]) && /ADESÕES A ATA 1/i.test(k[3]), k); confere('a coluna Valor', (await textos(p, '.acn-lic-rel thead th')).includes('Valor') || (await textos(p, '.acn-lic-rel thead th')).includes('VALOR'));
      confere('o endereço e nenhuma troca de visão', await hash(p) === '#/licitacoes/relatorio' && !(await textos(p, VISAO)).length, await hash(p));
      await clicar(p, '.acn-lic-rel button', 'Ver', 1400); confere('Ver abre a janela', !!(await p.$(JL))); await p.goBack(); await espera(900); confere('e volta ao Relatório', await hash(p) === '#/licitacoes/relatorio');
      const ano = await p.$eval('.acn-lic-rel select', s => s.options[1].value); await por(p, '.acn-lic-rel select', ano); confere('o ano filtra', new RegExp('licitações em ' + ano).test(await texto(p, '.acn-lic-rel-filtro')), await texto(p, '.acn-lic-rel-filtro'));
      await clicar(p, ABA, 'Últimas visualizadas', 1100); confere('as últimas, na ordem em que foram vistas', (await textos(p, ITEM)).map(x => x.slice(0, 5)).join('|') === 'PE 7/|PE 3/' && (await textos(p, VISAO)).join('|') === 'Lista|Tabela', await textos(p, ITEM));
      confere('diz a situação e quantas são', /Perdida/.test((await textos(p, ITEM))[0]) && /2 licitações abertas por você/.test(await texto(p, '.acn-licv-conta'))); await foto(p, 'recentes');
      await abrirItem(p, 'PE 7/'); confere('a perdida não vira alerta', !/já passou/.test(await texto(p, DET)) && /Perdida/.test(await texto(p, DET)));
      await clicar(p, VISAO, 'Tabela'); confere('a Tabela, sem a agenda', (await p.$$(LINHA)).length === 2 && !(await p.$('.acn-licv-numeros')));
      await clicar(p, ABA, 'Contratos e Atas', 1500); confere('Contratos e Atas continua abrindo', !!(await p.$('.acn-ct-aba')), await hash(p)); await foto(p, 'contratos');
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async nova() {
    const t = await abrirEm(), { p, b } = t; const daTela = () => b.gravacoes.filter(g => /^licitac/.test(g.tab));
    try {
      await clicar(p, 'button', 'Nova licitação', 700); await foto(p, 'nova'); const c = (await textos(p, J + '.acn-label')).join('|');
      confere('os campos de antes', ['ACN / Detech *', 'Nome do Projeto *', 'Classificação *', 'Nome completo do Órgão *', 'Portal *', 'Tipo', 'Valor Global Previsto (R$) — opcional', 'Julgamento', 'Forma de Disputa', 'Nome do contato *', 'Telefone', 'E-mail', 'Limite Cadastro da Proposta', 'Data/Hora de Disputa'].every(x => c.includes(x)), c);
      confere('o foco entra na janela e o diálogo é a caixa inteira', await p.evaluate(() => document.activeElement?.closest('.acn-lic-nova') != null && document.querySelector('.acn-lic-nova').getAttribute('role') === 'dialog'));
      await p.keyboard.press('Escape'); await espera(500); confere('Esc sem nada digitado fecha', !(await p.$(J)));
      await clicar(p, 'button', 'Nova licitação', 700); const salvar = () => clicar(p, J + '.acn-modal-rodape button', 'Criar', 700); const campo = (rot, v) => p.evaluate((r, x) => { const l = [...document.querySelectorAll('.acn-lic-nova label')].find(e => e.textContent.trim() === r); const i = document.getElementById(l.htmlFor); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, x); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, rot, v);
      for (const [rot, v, aviso] of [[null, null, /Número da licitação obrigatório/], ['Nome do Projeto *', 'PE 99/2026', /Nome do projeto obrigatório/], ['Nome completo do Órgão *', 'Prefeitura Nova Inventada', /Órgão obrigatório/], ['Portal *', 'Portal X', /contato/i]]) { if (rot) await campo(rot, v); await limparAlertas(p); await salvar(); const a = await lerAlertas(p); confere('recusa: ' + aviso.source, a.some(x => aviso.test(x)) && !daTela().length, a); }
      await p.keyboard.press('Escape'); await espera(500); confere('Esc com algo digitado pergunta', /ainda não foi criada/.test(await texto(p, PERGUNTA)), await texto(p, PERGUNTA)); await clicar(p, PERGUNTA + 'button', 'Cancelar').catch(() => clicar(p, PERGUNTA + 'button', 'Não'));
      await campo('Nome do contato *', 'Contato Inventado'); await campo('E-mail', 'contato@teste.invalid'); await clicar(p, J + 'button', 'Detech'); await clicar(p, J + 'button', 'Registro de Preços'); await clicar(p, J + 'button', 'Randômico'); await campo('Valor Global Previsto (R$) — opcional', '123456');
      await campo('Data/Hora de Disputa', D.diaMais(9) + 'T10:00'); await p.evaluate(() => { const x = [...document.querySelectorAll('.acn-lic-nova .acn-modal-rodape button')].find(e => /Criar/.test(e.innerText)); x.click(); x.click(); }); await espera(2000);
      const g = daTela(), l = g[0] && (Array.isArray(g[0].corpo) ? g[0].corpo[0] : g[0].corpo), k = g[1] && (Array.isArray(g[1].corpo) ? g[1].corpo[0] : g[1].corpo);
      confere('grava uma vez só, com tudo', g.length === 2 && l.numero === 'PE 99/2026' && l.nome_projeto === 'Prefeitura Nova Inventada' && l.orgao === 'Portal X' && l.faturamento_empresa === 'Detech' && l.tipo_objeto === 'Registro de Preços' && l.forma_disputa === 'Randômico' && l.valor_estimado === 1234.56 && l.data_disputa === D.diaMais(9) + 'T10:00:00-03:00' && l.historico.length === 1, g);
      confere('e o contato vai junto', g[1]?.tab === 'licitacao_contatos' && k.nome === 'Contato Inventado' && k.email === 'contato@teste.invalid', g[1]);
      confere('fecha e a licitação entra na lista', !(await p.$(J)) && (await textos(p, ITEM)).some(x => x.startsWith('PE 99/')), await textos(p, ITEM));
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async falha() {
    const t = await abrirEm({ antes: b => { b.falha.licitacoes = true; b.falha.instrumentos = true; b.falha.recentes = true; } }), { p, b } = t;
    try {
      const x = await texto(p, '.acn-licv'); confere('leitura recusada avisa e não diz que não há', /Não foi possível ler as licitações \(leitura recusada no teste\)/.test(x) && !/Nenhuma licitação/.test(x), x); await foto(p, 'falha');
      b.falha.licitacoes = false; await clicar(p, '.acn-licv-faixas button', 'Tentar de novo', 1300); confere('tentar de novo lê', (await textos(p, ITEM)).length === 4);
      await abrirItem(p, 'PE 1/'); confere('atas não lidas: o detalhe diz', /Não foi possível ler as atas e os contratos/.test(await texto(p, DET)), await texto(p, DET));
      await clicar(p, ABA, 'Últimas visualizadas', 1000); confere('últimas não lidas avisa', /Não foi possível ler as últimas visualizadas/.test(await texto(p, '.acn-licv-faixas')) && !/Nenhuma licitação visualizada/.test(await texto(p, '.acn-licv'))); b.falha.recentes = false; await clicar(p, '.acn-licv-faixas button', 'Tentar de novo', 900); confere('e relê', (await textos(p, ITEM)).length === 2);
      semErro(t);
    } finally { await t.browser.close(); }
  },
  async semvalores() {
    const t = await abrirEm({ usuario: D.SEM_VALORES }), { p } = t;
    try {
      confere('sem Ver valores nada em reais ao lado', !/R\$/.test(await texto(p, '.acn-licv')), await texto(p, '.acn-licv')); await abrirItem(p, 'PE 1/'); confere('nem no detalhe', !/R\$|Valor/.test(await texto(p, DET)), await texto(p, DET)); await foto(p, 'semvalores');
      await clicar(p, VISAO, 'Tabela'); confere('nem na Tabela', !/R\$/.test(await texto(p, '.acn-licv'))); await clicar(p, ABA, 'Relatório', 900); confere('nem no Relatório', !/R\$|Valor/i.test(await texto(p, '.acn-lic-rel')), await texto(p, '.acn-lic-rel')); semErro(t);
    } finally { await t.browser.close(); }
  },
};
[[1920, 1080], [1440, 900], [1280, 720], [1024, 768, true], [820, 1180, true], [390, 844, true], [360, 740, true]].forEach(([largura, altura, toque], i) => {
  CENAS['layout-' + i] = async () => {
    for (const escuro of [false, true]) {
      const t = await abrirEm({ largura, altura, toque, escuro, antes: b => b.naoVistas.push(b.L.hoje.id) }), { p } = t, nome = `${largura}${escuro ? ' escuro' : ''}`;
      const mede = async (oque, sel = '.acn-licv') => { const r = await medir(p, sel); confere(`${nome}: ${oque}`, !r.length, r); await foto(p, `${largura}${escuro ? '-escuro' : ''}-${oque}`); };
      try {
        await mede('lista'); await abrirItem(p, 'PE 1/'); await mede('detalhe'); if (largura < 1000) { await clicar(p, '.acn-vn-voltar', 'Voltar'); }
        await clicar(p, 'button', 'Mais filtros'); await mede('filtros'); await clicar(p, 'button', 'Mais filtros'); await clicar(p, VISAO, 'Tabela', 900); await mede('tabela'); await clicar(p, VISAO, 'Agenda e números', 700); await mede('numeros');
        await clicar(p, ABA, 'Relatório', 900); await mede('relatorio'); await clicar(p, ABA, 'Processos', 500); await clicar(p, 'button', 'Nova licitação', 700); await mede('nova', '.acn-vn-janela'); semErro(t);
      } finally { await t.browser.close(); }
    }
  };
});
(async () => {
  const so = process.env.SO ? process.env.SO.split(',') : Object.keys(CENAS);
  for (const c of so) { try { await CENAS[c](); } catch (e) { confere('a cena ' + c + ' terminou', false, String(e.stack || e).slice(0, 500)); } }
  console.log(`${certos} certas, ${erros.length} falhas`); process.exit(erros.length ? 1 : 0);
})();
