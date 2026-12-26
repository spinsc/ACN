// Testa as Viagens no visual novo (etapa 14): Quadro, Lista com a viagem ao lado, Tabela, Agenda, Custos, a janela da viagem, a frota, a reserva do carro, quem pode o quê, leitura e gravação recusadas e o layout.
// Banco de mentira (viagens_dados_inventados.cjs): guarda o que a tela grava e nada chega ao banco de verdade.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_viagens_vn.cjs     SO=quadro|lista|tabela|janela|partes|nova|agenda|custos|frota|quem|falha|layout-…   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, lerAlertas: alertas, limparAlertas: limpar, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./viagens_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const clicar = async (p, s, t, ms = 450) => {
  const ok = await p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q)); if (!e) return false; e.click(); return true; }, s, t, V);
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = (p, s, v) => p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v).then(() => espera(150));
// os avisos da tela: os que ainda estão à vista e os que passaram por window.alert
const lerAlertas = async p => [...await alertas(p), ...await p.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(e => e.innerText.replace(/\s+/g, ' ')))];
const limparAlertas = async p => { await limpar(p); await p.evaluate(() => document.querySelectorAll('.acn-aviso-fechar').forEach(b => b.click())); await espera(200); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'vgn-' + n + '.png') }) : null);
const TELA = '.acn-vgn ', J = '.acn-vn-janela ', ITEM = '.acn-vn-item-abrir', DET = '[data-teste=detalhe-da-viagem] ', VISAO = TELA + '[aria-label="Forma de ver"] button', FILTRO = TELA + '[aria-label="Data de saída"] button', PERGUNTA = '.acn-dialogo ', RODAPE = J + '.acn-modal-rodape button', MENU = '[role=menuitem]';
async function abrirEm(o = {}) {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1500, altura: 950, simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.evaluateOnNewDocument(() => { window.__folhas = []; window.open = () => ({ document: { write: h => window.__folhas.push(h), close() {} }, focus() {}, print() {} }); });
  await p.goto(BASE + '#/' + (o.rota || 'viagens'), { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(o.espera || '.acn-vgn .acn-vn-kc, .acn-vgn .acn-vn-item, .acn-vgn table, .acn-vgn .acn-faixa, .acn-vgn .acn-empty, .acn-vgn .acn-vn-cartao', { timeout: 60000 }); await espera(1000);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
  return { ...t, p, b };
}
const semErro = t => confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
const hash = p => p.evaluate(() => location.hash), gravadas = (b, tab = 'viagens') => b.gravacoes.filter(g => g.tab === tab);
const cartao = (p, t) => p.evaluate(x => { document.querySelectorAll('[data-alvo-teste]').forEach(e => e.removeAttribute('data-alvo-teste')); const c = [...document.querySelectorAll('.acn-vgn .acn-vn-kc')].find(k => k.innerText.includes(x)); if (!c) throw new Error('sem cartão ' + x); c.setAttribute('data-alvo-teste', ''); return c.innerText.replace(/\s+/g, ' '); }, t);
const C = '[data-alvo-teste] ';
const menuDe = async (p, botao) => { await clicar(p, botao + 'button[aria-label="Mais ações da viagem"]', '', 350); const l = await textos(p, MENU); await p.keyboard.press('Escape'); await espera(250); return l; };
const abrirItem = (p, t) => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); if (!e) throw new Error('sem ' + x); e.click(); }, ITEM, t).then(() => espera(500));
const responder = async (p, t) => { if (t !== null) await por(p, PERGUNTA + 'textarea, ' + PERGUNTA + 'input', t); await p.evaluate(() => { const l = [...document.querySelectorAll('.acn-dialogo button')]; (l.find(b => /prim|perigo/.test(b.className)) || l[l.length - 1]).click(); }); await espera(1300); };
const arrastar = (p, titulo, coluna) => p.evaluate((x, c) => { const k = [...document.querySelectorAll('.acn-vn-kc')].find(e => e.innerText.includes(x)), col = document.querySelector(`[data-coluna=${c}]`), dt = new DataTransfer(); for (const [e, n] of [[k, 'dragstart'], [col, 'dragover'], [col, 'drop']]) e.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt })); }, titulo, coluna).then(() => espera(1200));

async function quadro() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await foto(p, 'quadro');
    confere('as seis formas de ver', (await textos(p, VISAO)).join('|') === 'Quadro|Lista|Tabela|Agenda|Custos|Simulador', await textos(p, VISAO));
    confere('os filtros com as contagens', (await textos(p, FILTRO)).join('|') === 'Todas as datas 12|Saída atrasada 0|Saem em 7 dias 3|Sem data 0', await textos(p, FILTRO));
    confere('as seis colunas, com a contagem', (await textos(p, '.acn-vn-coluna > header')).join('|') === 'Aberta 1|Em aprovação 1|Provisionamento 5|Andamento 1|Finalizada 3|Não aprovada 1', await textos(p, '.acn-vn-coluna > header'));
    const a = await cartao(p, 'Adaptação de viaturas');
    confere('o cartão da saída próxima', ['Sai amanhã', 'Falta para sair: a equipe, o veículo da frota, o km de saída, a verba', 'Fábrica ACN', 'Curitiba', 'volta', 'dia(s)', '820 km', 'A equipe saiu (iniciar a viagem)', 'R$'].every(x => a.includes(x)), a);
    confere('em vermelho na borda', await p.$eval('[data-alvo-teste]', e => e.dataset.tom) === 'ruim');
    const c = await cartao(p, 'Manutenção de barras'); confere('veículo, placa e equipe no cartão', /Van branca · XYZ9K88/.test(c) && /2 na equipe/.test(c), c);
    confere('o menu do cartão', (await menuDe(p, C)).join('|') === 'Abrir a viagem|Duplicar a viagem|Ficha da equipe (imprimir)|A equipe saiu (iniciar a viagem)|Voltar para Em aprovação', await menuDe(p, C));
    const n = await cartao(p, 'Visita técnica'); confere('a não aprovada diz desde quando está na etapa só se ainda anda', !/dias nesta etapa/.test(n), n);
    await arrastar(p, 'Treinamento — Guarda Municipal', 'finalizada'); confere('arrastar para onde não vai: explica e não grava', (await lerAlertas(p)).some(x => /não vai direto para "Finalizada"/.test(x)) && !gravadas(b).length, await lerAlertas(p));
    await arrastar(p, 'Treinamento — Guarda Municipal', 'em_aprovacao'); const g = gravadas(b)[0];
    confere('arrastar grava a passagem, só se ainda está na etapa', g?.corpo.status === 'em_aprovacao' && /status=eq\.aberta/.test(g.url) && g.corpo.historico.at(-1).para === 'em_aprovacao', g);
    confere('e o cartão muda de coluna', (await textos(p, '[data-coluna=em_aprovacao] .acn-vn-kc')).length === 2);
    b.gravacoes.length = 0; await cartao(p, 'Instalação de câmeras'); await clicar(p, C + '.acn-vgn-passo', '', 1000);
    confere('o botão do próximo passo confere o que falta e a reserva do carro', (await lerAlertas(p)).some(x => /Não foi possível mandar "Instalação de câmeras.*falta .*equipe.*reserv/i.test(x)) && !gravadas(b).length, await lerAlertas(p));
    await cartao(p, 'Instalação de 12 viaturas'); await clicar(p, C + 'button[aria-label="Mais ações da viagem"]', '', 350); await clicar(p, MENU, 'Não aprovar', 600); confere('recusar pede o motivo', (await textos(p, PERGUNTA)).length === 1, await textos(p, PERGUNTA)); await responder(p, 'Sem verba inventada');
    confere('e grava o motivo', gravadas(b).at(-1)?.corpo.status === 'nao_aprovada' && gravadas(b).at(-1).corpo.historico.at(-1).motivo === 'Sem verba inventada', gravadas(b)); confere('o cartão recusado mostra o motivo', /Motivo: Sem verba inventada/.test(await cartao(p, 'Instalação de 12 viaturas')));
    await cartao(p, 'Manutenção de barras'); await clicar(p, C + 'button[aria-label="Mais ações da viagem"]', '', 350); await clicar(p, MENU, 'Ficha da equipe', 900); confere('a ficha da equipe sai para imprimir', (await p.evaluate(() => window.__folhas.join(''))).includes('Manutenção de barras'));
    await por(p, TELA + '.acn-vn-busca input', 'curitiba'); await espera(400); confere('a busca acha a cidade do roteiro e recalcula os filtros', (await textos(p, '.acn-vn-kc')).every(x => /Curitiba/.test(x)) && /Todas as datas 3/.test(await texto(p, FILTRO)), await textos(p, FILTRO));
    await por(p, TELA + '.acn-vn-busca input', 'zzz'); await espera(400); confere('busca sem resultado: diz isso e as seis colunas ficam', /Nenhuma viagem com essa busca ou filtro/.test(await texto(p, '.acn-empty')) && (await p.$$('.acn-vn-coluna')).length === 6); await por(p, TELA + '.acn-vn-busca input', ''); await espera(400);
    await cartao(p, 'Treinamento de operadores'); await p.evaluate(() => document.querySelector('[data-alvo-teste]').click()); await espera(900); confere('clicar no cartão abre a janela, com endereço', await hash(p) === '#/viagem/' + b.V.prov4.id && (await textos(p, J)).length === 1, await hash(p));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function lista() {
  const t = await abrirEm({ rota: 'viagens/lista' }), { p, b } = t;
  try {
    confere('os grupos são as etapas; as terminadas recolhidas', (await textos(p, '.acn-vn-grupo')).join('|').toLowerCase() === 'aberta · 1|em aprovação · 1|provisionamento · 5|andamento · 1|finalizada · 3|não aprovada · 1' && (await textos(p, ITEM)).length === 8, [await textos(p, '.acn-vn-grupo'), (await textos(p, ITEM)).length]);
    await abrirItem(p, 'Manutenção de barras'); await foto(p, 'lista'); const d = await texto(p, DET);
    confere('o detalhe', ['Provisionamento', 'Sai em 9 dias', 'Fábrica ACN', 'Porto Alegre', '3 dia(s) no local', 'Carlos Lima, Pedro Alves', 'Van branca', 'XYZ-9K88', 'liberada', 'Aprovada pela direção.', 'Fábio Reis'].every(x => d.includes(x)), d);
    confere('as etapas, na de agora', /Provisionamento/.test(await texto(p, DET + '[aria-current=step]')));
    confere('os botões: o próximo passo primeiro', (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'A equipe saiu (iniciar a viagem)|Abrir a viagem|Voltar para Em aprovação|Mais ações da viagem', await textos(p, DET + '.acn-vn-acoes button'));
    confere('o menu do detalhe', (await menuDe(p, DET)).join('|') === 'Duplicar a viagem|Ficha da equipe (imprimir)|Copiar o link', await menuDe(p, DET));
    confere('escolher ao lado não muda o endereço', await hash(p) === '#/viagens/lista', await hash(p));
    await clicar(p, DET + 'button', 'A equipe saiu', 1500); confere('passar de etapa grava e o detalhe acompanha', gravadas(b).at(-1)?.corpo.status === 'andamento' && /Andamento/.test(await texto(p, DET + '[aria-current=step]')), [gravadas(b), await lerAlertas(p)]);
    await clicar(p, DET + 'button', 'Voltar para Provisionamento', 500); await responder(p, 'Voltou por engano inventado'); confere('voltar pede motivo e grava', gravadas(b).at(-1)?.corpo.status === 'provisionamento' && gravadas(b).at(-1).corpo.historico.at(-1).motivo === 'Voltou por engano inventado');
    await abrirItem(p, 'Adaptação de viaturas'); confere('o que falta para sair vem em faixa vermelha', /Falta para a equipe sair.*a equipe \(Adaptação\).*verba/i.test(await texto(p, DET + '.acn-vn-faixa[data-tom=ruim]')), await texto(p, DET + '.acn-vn-faixa'));
    await clicar(p, '.acn-vn-grupo', (await textos(p, '.acn-vn-grupo')).find(x => /não aprovada/i.test(x))); await abrirItem(p, 'Visita técnica'); confere('a recusada: faixa e só reabrir', /não aprovou esta viagem/.test(await texto(p, DET + '.acn-vn-faixa')) && (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Abrir a viagem|Reabrir (volta para Aberta)|Mais ações da viagem', await textos(p, DET + '.acn-vn-acoes button'));
    await clicar(p, FILTRO, 'Saem em 7 dias'); confere('o filtro vai ao endereço', await hash(p) === '#/viagens/lista?saida=semana' && (await textos(p, ITEM)).length === 3, [await hash(p), await textos(p, ITEM)]); confere('o que o filtro esconde continua aberto, com aviso', /não está mais na/.test(await texto(p, '.acn-vn-detalhe')));
    await clicar(p, FILTRO, 'Todas'); await por(p, TELA + '.acn-vn-busca input', 'Câmara'); await espera(400); confere('procurando, as terminadas aparecem abertas', (await textos(p, ITEM)).length === 1, await textos(p, ITEM)); await por(p, TELA + '.acn-vn-busca input', 'zzz'); await espera(400); confere('sem resultado a viagem aberta fica', /Nenhuma viagem com essa busca/.test(await texto(p, '.acn-vn-itens')) && !!(await p.$(DET)));
    await por(p, TELA + '.acn-vn-busca input', ''); await espera(300); await abrirItem(p, 'Treinamento de operadores'); await clicar(p, DET + 'button', 'Abrir a viagem', 1000); await clicar(p, RODAPE, 'Apagar', 500); await responder(p, null); confere('a viagem apagada não oferece mais nada', /não existe mais/.test(await texto(p, '.acn-vn-detalhe')) && !(await p.$(DET)), await texto(p, '.acn-vn-detalhe'));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function tabela() {
  const t = await abrirEm({ rota: 'viagens/tabela' }), { p, b } = t;
  try {
    await foto(p, 'tabela'); const T = '[data-teste=tabela-de-viagens] ';
    confere('as colunas de antes', (await textos(p, T + 'th')).join('|').toUpperCase() === 'VIAGEM|ETAPA|SAÍDA|ROTEIRO|VEÍCULO|DIAS|DISTÂNCIA|ORÇAMENTO|LIGADA A|AÇÕES', await textos(p, T + 'th'));
    confere('uma linha por viagem', (await textos(p, T + 'tbody tr')).length === 12);
    await p.evaluate(() => { const l = [...document.querySelectorAll('[data-teste=tabela-de-viagens] tbody tr')].find(x => /Instalação de 12 viaturas/.test(x.innerText)); l.setAttribute('data-alvo-teste', ''); });
    confere('a linha', /Em aprovação.*Sai em 12 dias.*Fábrica ACN.*Curitiba.*Florianópolis.*1\.410 km.*R\$.*D1012\.2611/.test(await texto(p, '[data-alvo-teste]')), await texto(p, '[data-alvo-teste]'));
    confere('o menu da linha', (await menuDe(p, C)).join('|') === 'Abrir a viagem|Duplicar a viagem|Aprovar (vai para Provisionamento)|Não aprovar|Devolver para Aberta', await menuDe(p, C));
    await clicar(p, C + 'td:nth-child(4)', '', 900); confere('clicar na linha abre uma janela só', (await textos(p, J)).length === 1 && await hash(p) === '#/viagem/' + b.V.aprov.id, await hash(p)); await clicar(p, RODAPE, 'Fechar', 700);
    await clicar(p, C + 'td button', 'Instalação de 12', 900); confere('o nome abre também', (await textos(p, J)).length === 1); await clicar(p, J + 'button[aria-label=Fechar]', '', 700); confere('o X volta à Tabela', await hash(p) === '#/viagens/tabela', await hash(p));
    semErro(t);
  } finally { await t.browser.close(); }
}
const PARTES = ['Dados da viagem', 'OS de atendimento', 'EQUIPE E VEÍCULO', 'SERVIÇO E CONTRATO', 'VERBA, PEDÁGIO E HOTEL', 'Roteiro', 'Roteiro dia a dia', 'Custos', 'Orçamento', 'Histórico da viagem'];
const temPartes = async (p, l) => { const x = (await texto(p, J + '.acn-vn-cartao > h3')).toUpperCase(); return l.every(k => x.includes(k.toUpperCase())); };
async function janela() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await cartao(p, 'Manutenção de barras'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1200); await foto(p, 'janela');
    confere('todas as partes', await temPartes(p, PARTES), await textos(p, J + '.acn-vn-cartao > h3'));
    confere('o título e a etapa', /Manutenção de barras/.test(await texto(p, J + 'h1')) && /Provisionamento/.test(await texto(p, J + '.acn-modal-cab .acn-vn-selo')) && /use os botões no rodapé/.test(await texto(p, J)));
    confere('o rodapé', (await textos(p, RODAPE)).join('|') === 'Salvar viagem|A equipe saiu (iniciar a viagem)|Voltar para Em aprovação|Fechar|Apagar', await textos(p, RODAPE));
    confere('os botões do orçamento', ['Copiar texto', 'Imprimir', 'Ficha da equipe'].every(x => x) && (await textos(p, J + '.acn-vg-resumo button')).join('|') === 'Copiar texto|Imprimir|Ficha da equipe', await textos(p, J + '.acn-vg-resumo button'));
    const o = await texto(p, J + '.acn-vg-resumo'); confere('o orçamento inteiro', ['Percurso', 'Combustível', 'Desgaste do veículo', 'Hospedagem', 'Alimentação', 'Pedágios', 'Outros', 'Custo total', 'Margem (10%)', 'Valor do orçamento', 'Km rodado'].every(x => o.includes(x)), o);
    confere('o título da verba nas Contas a pagar', /TP-00087/.test(await texto(p, '[data-titulo-da-verba]')) && (await textos(p, '[data-titulo-da-verba] button')).join() === 'Abrir nas Contas a pagar');
    confere('o contrato com baixar e tirar', /contrato-0482\.pdf/.test(await texto(p, J + '.acn-vg-anexos')) && (await p.$$(J + '.acn-vg-anexos button[aria-label^="Tirar"]')).length === 1);
    await clicar(p, J + '.acn-vg-resumo button', 'Imprimir', 500); confere('imprimir o orçamento', (await p.evaluate(() => window.__folhas.join(''))).includes('Orçamento de viagem'));
    // corrigir o que o Financeiro já tinha preenchido pede o motivo
    await por(p, J + 'input[aria-label^="Verba total"]', '5000'); await clicar(p, RODAPE, 'Salvar viagem', 700); confere('corrigir a verba pede o motivo', /motivo/i.test(await texto(p, PERGUNTA)) && !gravadas(b).length, await texto(p, PERGUNTA)); await responder(p, 'Hotel mais caro inventado');
    const g = gravadas(b).at(-1)?.corpo; confere('grava com o motivo no histórico e a janela fecha', g?.verba_total === 5000 && JSON.stringify(g.historico).includes('Hotel mais caro inventado') && !(await textos(p, J)).length, g);
    // a janela com algo por salvar pergunta no clique fora
    await cartao(p, 'Treinamento — Guarda Municipal'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1000); confere('na Aberta não há as partes dos setores nem a ficha', !(await temPartes(p, ['VERBA'])) && !(await textos(p, J + 'button')).includes('Ficha da equipe'));
    await por(p, 'input[aria-label="Título da viagem"]', 'Outro título inventado'); await p.mouse.click(5, 500); await espera(500); confere('clicar fora com algo digitado pergunta', (await textos(p, PERGUNTA)).length === 1); await clicar(p, PERGUNTA + 'button', 'Continuar');
    await clicar(p, J + 'button[aria-label="Descer a parada 1"]', '').catch(() => {}); await clicar(p, J + 'button', 'trocar'); confere('trocar a saída abre a busca', !!(await p.$('input[aria-label="Buscar o ponto de saída"]')));
    await por(p, 'input[aria-label="Buscar o ponto de saída"]', 'Curitiba'); await p.evaluate(() => document.querySelector('input[aria-label="Buscar o ponto de saída"]').closest('.acn-vg-busca').querySelector('button').click()); await p.waitForSelector('.acn-vg-cands [role=option]', { timeout: 8000 }); await clicar(p, '.acn-vg-cands [role=option]', ''); confere('com o roteiro mudado avisa que a rota é antiga', /recalcule a rota/.test(await texto(p, J + '.acn-faixa')), await texto(p, J + '.acn-faixa'));
    b.gravacoes.length = 0; await clicar(p, RODAPE, 'Salvar viagem', 700); confere('salvar com a rota antiga pergunta', /rota ANTIGA/.test(await texto(p, PERGUNTA))); await clicar(p, PERGUNTA + 'button', 'Cancelar').catch(() => clicar(p, PERGUNTA + 'button', 'Não')); confere('e cancelar não grava', !gravadas(b).length);
    await clicar(p, J + 'button', 'Calcular rota', 1500); confere('calcular a rota tira o aviso', !/recalcule/.test(await texto(p, J + '.acn-faixa')), await texto(p, J + '.acn-faixa')); await clicar(p, RODAPE, 'Salvar viagem', 1300); confere('salva', gravadas(b).at(-1)?.corpo.titulo === 'Outro título inventado' && gravadas(b).at(-1).corpo.km_total > 0, gravadas(b));
    await cartao(p, 'Outro título'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1000); await clicar(p, RODAPE, 'Apagar', 500); await responder(p, null); confere('apagar pergunta e apaga', gravadas(b).at(-1)?.metodo === 'DELETE' && !(await textos(p, '.acn-vn-kc')).some(x => /Outro título/.test(x)), gravadas(b).at(-1));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function partes() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await cartao(p, 'Instalação de câmeras'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1200);
    confere('o conflito com a reserva em vermelho', /Conflito de datas/.test(await texto(p, J + '.acn-faixa')), await texto(p, J + '.acn-faixa'));
    confere('a verba por liberar', /Verba ainda não liberada/.test(await texto(p, '.acn-vg-verba-estado')) && (await textos(p, '.acn-vg-verba-estado button')).join() === 'Liberar verba');
    await clicar(p, '.acn-vg-verba-estado button', 'Liberar verba', 500); confere('liberar pergunta com o valor e a empresa', /3\.800,00.*ACN/.test(await texto(p, PERGUNTA)), await texto(p, PERGUNTA)); await responder(p, null); confere('grava a liberação', gravadas(b).at(-1)?.corpo.verba_liberada_valor === 3800, gravadas(b));
    await cartao(p, 'Instalação de rádios'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1200); confere('em andamento: a volta e o custo real', await temPartes(p, ['VOLTA DA EQUIPE', 'CUSTO REAL × ORÇADO']), await textos(p, J + '.acn-vn-cartao > h3'));
    b.gravacoes.length = 0; await clicar(p, RODAPE, 'A equipe voltou', 900); confere('finalizar sem o km de volta: diz o que falta', (await lerAlertas(p)).some(x => /falta o km de volta/.test(x)) && !gravadas(b).length, await lerAlertas(p));
    await por(p, J + 'input[aria-label^="Km do carro na volta"]', '46100'); confere('o km rodado na hora', /1\.100 km/.test(await texto(p, '.acn-vg-valor'))); await clicar(p, RODAPE, 'A equipe voltou', 1300); confere('finaliza com o km', gravadas(b).at(-1)?.corpo.status === 'finalizada' && gravadas(b).at(-1).corpo.km_volta === 46100, gravadas(b));
    await cartao(p, 'Câmara Municipal'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1200); await foto(p, 'finalizada'); const c = await texto(p, '.acn-vg-comparacao'); confere('orçado × real, com os comprovantes', /nota-hotel\.pdf/.test(c) && /cupons-posto\.jpg/.test(c) && (await textos(p, '.acn-vg-comparacao tbody tr')).length === 6 && /Falta comprovante de: Pedágios, Alimentação, Outros custos/.test(await texto(p, J + '.acn-faixa')), [c, await texto(p, J + '.acn-faixa')]);
    confere('anexar em cada item', (await p.$$('.acn-vg-comparacao input[type=file]')).length === 5);
    semErro(t);
  } finally { await t.browser.close(); }
}
async function nova() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, TELA + 'button', 'Nova viagem', 900); await foto(p, 'nova'); confere('Nova viagem, sem copiar o link nem apagar', (await texto(p, J + 'h1')) === 'Nova viagem' && !(await p.$(J + 'button[aria-label^="Copiar o link"]')) && (await textos(p, RODAPE)).join('|') === 'Salvar viagem|Enviar para aprovação|Fechar', await textos(p, RODAPE));
    await clicar(p, RODAPE, 'Salvar viagem'); confere('sem título não grava', (await lerAlertas(p)).some(x => /Dê um título/.test(x)) && !gravadas(b).length);
    await por(p, 'input[aria-label="Título da viagem"]', 'Viagem nova inventada'); await clicar(p, RODAPE, 'Enviar para aprovação', 700); confere('enviar sem roteiro diz o que falta', (await lerAlertas(p)).some(x => /falta a data de saída, o ponto de saída, ao menos uma parada/.test(x)) && !gravadas(b).length, await lerAlertas(p));
    await clicar(p, J + 'button', 'Colar vários endereços'); await por(p, '#vg-colar-texto', 'Curitiba\nLugar que não existe'); await clicar(p, '.acn-vg-colar button', 'Buscar 2', 3500); confere('colar: acha uma e devolve a outra', /ACHADOS \(1\)/i.test(await texto(p, '.acn-vg-colar')) && /Lugar que não existe/.test(await texto(p, '.acn-vg-colar-falhas')), await texto(p, '.acn-vg-colar')); await clicar(p, '.acn-vg-colar button', 'Adicionar 1'); confere('entra como parada', (await textos(p, '.acn-vg-parada')).length === 1);
    await clicar(p, RODAPE, 'Salvar viagem', 1200); const g = gravadas(b)[0]; confere('cria a viagem em Aberta', g?.metodo === 'POST' && (Array.isArray(g.corpo) ? g.corpo[0] : g.corpo).status === 'aberta', g); confere('e ela aparece no quadro', (await textos(p, '[data-coluna=aberta] .acn-vn-kc')).some(x => /Viagem nova inventada/.test(x)));
    await cartao(p, 'Manutenção de barras'); await clicar(p, C + 'button[aria-label="Mais ações da viagem"]', '', 350); await clicar(p, MENU, 'Duplicar', 900); confere('duplicar abre a cópia, sem gravar', /\(cópia\)/.test(await p.$eval('input[aria-label="Título da viagem"]', e => e.value)) && gravadas(b).length === 1); await clicar(p, RODAPE, 'Fechar'); await clicar(p, PERGUNTA + 'button', 'Fechar').catch(() => {});
    semErro(t);
  } finally { await t.browser.close(); }
}
async function agenda() {
  const t = await abrirEm({ rota: 'viagens/agenda' }), { p, b } = t;
  try {
    await foto(p, 'agenda'); confere('por veículo e por pessoa', /POR VEÍCULO/i.test(await texto(p, '.acn-vn-cartao > h3')) && /POR PESSOA/i.test(await texto(p, '.acn-vn-cartao > h3')) && !(await p.$(FILTRO)));
    confere('a legenda diz o nome de cada cor', /Aberta.*Em aprovação.*Provisionamento.*Andamento.*Uso interno/.test(await texto(p, '.acn-vgn-legenda')), await texto(p, '.acn-vgn-legenda')); confere('o conflito avisa', /Conflito neste período/.test(await texto(p, TELA + '.acn-faixa')), await texto(p, TELA + '.acn-faixa'));
    const antes = await texto(p, '.acn-vg-ag-periodo'); await clicar(p, TELA + 'button', 'Próxima semana'); confere('anda uma semana', antes !== await texto(p, '.acn-vg-ag-periodo')); await clicar(p, TELA + 'button', 'Esta semana'); confere('e volta', antes === await texto(p, '.acn-vg-ag-periodo'));
    await clicar(p, 'button.acn-vg-barra-ag:not(.reserva)', '', 1000); confere('a barra abre a viagem', /#\/viagem\//.test(await hash(p)), await hash(p)); await clicar(p, RODAPE, 'Fechar', 700);
    await clicar(p, TELA + 'button', 'Reservar veículo', 900); await foto(p, 'reserva'); await por(p, '[aria-label="Veículo da reserva"]', 'f1'); await por(p, '[aria-label="Primeiro dia de uso"]', D.emDias(1)); await espera(400); confere('reservar em cima de viagem avisa em vermelho', /Conflito de datas/.test(await texto(p, J + '.acn-faixa')), await texto(p, J));
    await clicar(p, RODAPE, 'Reservar veículo', 600); confere('sem motivo não grava', !gravadas(b, 'frota_reservas').length); await por(p, '[aria-label="Motivo do uso"]', 'Levar material'); await por(p, '[aria-label="Responsável pelo veículo"]', 'Alguém Inventado'); await clicar(p, RODAPE, 'Reservar veículo', 600); confere('com conflito pergunta', /Reservar mesmo assim/.test(await texto(p, PERGUNTA)), await texto(p, PERGUNTA)); await responder(p, null); confere('grava a reserva', gravadas(b, 'frota_reservas').length === 1 && !(await textos(p, J)).length, gravadas(b, 'frota_reservas'));
    await clicar(p, 'button.acn-vg-barra-ag.reserva', '', 900); confere('a reserva que existe abre com cancelar', (await textos(p, RODAPE)).join('|') === 'Salvar reserva|Cancelar a reserva|Fechar', await textos(p, RODAPE)); await clicar(p, RODAPE, 'Cancelar a reserva', 500); await responder(p, 'Desistiu inventado'); confere('cancelar grava o motivo', gravadas(b, 'frota_reservas').at(-1)?.corpo.motivo_cancelamento === 'Desistiu inventado', gravadas(b, 'frota_reservas').at(-1));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function custos() {
  const t = await abrirEm({ rota: 'viagens/custos' }), { p } = t;
  try {
    await clicar(p, TELA + '[aria-label="Período"] button', 'Tudo'); await foto(p, 'custos'); const x = await texto(p, TELA + '.acn-vn-conteudo');
    confere('os cinco números', ['Viagens com custo lançado', 'Orçado', 'Gasto de fato', 'Diferença', 'Km rodado'].every(k => x.includes(k)), x); confere('passaram do orçado, por mês e por veículo', /PASSARAM DO ORÇADO \(\d/i.test(x) && /POR MÊS/i.test(x) && /POR VEÍCULO/i.test(x)); confere('a finalizada sem custo é cobrada', /1 viagem\(ns\) finalizada\(s\) sem custo real/.test(x) && /Retirada de equipamentos/.test(x), x.slice(0, 400));
    await clicar(p, TELA + '.acn-faixa button', 'Retirada', 900); confere('e abre a viagem', (await textos(p, J)).length === 1); await clicar(p, RODAPE, 'Fechar', 600); semErro(t);
  } finally { await t.browser.close(); }
}
async function frota() {
  const t = await abrirEm(), { p, b } = t;
  try {
    await clicar(p, TELA + 'button', 'Frota', 1200); await foto(p, 'frota'); const x = await texto(p, J); confere('os três veículos, com a revisão', /Strada branca/.test(x) && /Saveiro cinza/.test(x) && /Inativo/.test(x) && /Revisão perto/.test(x), x);
    await por(p, J + 'input[aria-label="Nome do veículo"]', 'Carro novo'); await por(p, J + 'input[aria-label="Placa do veículo"]', 'abc'); await clicar(p, J + 'button', 'Cadastrar veículo'); confere('placa errada não grava', (await lerAlertas(p)).some(a => /placa no formato/.test(a)) && !gravadas(b, 'frota_veiculos').length);
    await por(p, J + 'input[aria-label="Placa do veículo"]', 'qqq1a11'); await clicar(p, J + 'button', 'Cadastrar veículo', 1200); confere('cadastra', gravadas(b, 'frota_veiculos').length === 1 && /Carro novo/.test(await texto(p, J)), gravadas(b, 'frota_veiculos'));
    await clicar(p, J + 'button[aria-label="Editar Van branca"]', ''); confere('editar preenche o formulário', await p.$eval(J + 'input[aria-label="Nome do veículo"]', e => e.value) === 'Van branca' && (await textos(p, J + 'button')).includes('Cancelar a edição')); await clicar(p, J + 'button', 'Cancelar a edição');
    await clicar(p, J + 'button[aria-label="Histórico de Strada branca"]', '', 700); const h = await texto(p, '[data-historico-veiculo]'); await foto(p, 'historico'); confere('o histórico: km e manutenções', /1\.020 km/.test(h) && /Quatro pneus novos/.test(h) && /Registrar manutenção/i.test(h), h);
    await por(p, '[data-historico-veiculo] input[aria-label="O que foi feito na manutenção"]', 'Lavagem inventada'); await clicar(p, '[data-historico-veiculo] button', 'Registrar manutenção', 1200); confere('registra a manutenção', gravadas(b, 'frota_manutencoes').length === 1 && /Lavagem inventada/.test(await texto(p, '[data-historico-veiculo]')), gravadas(b, 'frota_manutencoes'));
    semErro(t);
  } finally { await t.browser.close(); }
}
async function quem() {
  const t = await abrirEm({ usuario: D.OPERADOR }), { p } = t;
  try {
    await cartao(p, 'Instalação de 12 viaturas'); confere('quem não é da direção não aprova', (await menuDe(p, C)).join('|') === 'Abrir a viagem|Duplicar a viagem|Devolver para Aberta' && !(await p.$(C + '.acn-vgn-passo')), await menuDe(p, C));
    await cartao(p, 'Manutenção de barras'); await clicar(p, C + '.acn-vn-kc-codigo', '', 1200); await foto(p, 'operador'); const s = await textos(p, J + '.acn-vg-quem'); confere('edita a parte da Adaptação; Comercial e Financeiro só leem', s.join('|') === 'Adaptação|Comercial · só leitura para você|Financeiro · só leitura para você', s);
    confere('os campos dos outros ficam travados', await p.$eval(J + 'input[aria-label^="Verba total"]', e => e.matches(':disabled')) && !(await p.$eval(J + 'input[aria-label^="Km do carro"]', e => e.matches(':disabled')))); confere('não apaga a viagem de outra pessoa', !(await textos(p, RODAPE)).includes('Apagar')); semErro(t);
  } finally { await t.browser.close(); }
  const u = await abrirEm({ usuario: D.SO_ADAPTACAO, rota: 'viagem/' + D.ID(4), espera: '.acn-vn-janela' });
  try { confere('sem a aba Viagens: a janela abre por cima e diz o que pode', /Você não tem a aba Viagens/.test(await texto(u.p, J + '.acn-faixa')) && await u.p.$eval(J + 'input[aria-label="Título da viagem"]', e => e.matches(':disabled')), await texto(u.p, J + '.acn-faixa')); semErro(u); } finally { await u.browser.close(); }
  const c = await abrirEm({ usuario: D.COMERCIAL });
  try { confere('o Comercial sem a aba vê só o Simulador', await hash(c.p) === '#/viagens/simulador' && !(await c.p.$(VISAO)) && !(await textos(c.p, TELA + 'button')).some(x => /Nova viagem|Frota/.test(x)) && /Simulador de orçamento/.test(await texto(c.p, TELA)), await hash(c.p)); await foto(c.p, 'simulador'); semErro(c); } finally { await c.browser.close(); }
}
async function falha() {
  const t = await abrirEm({ antes: b => { b.falha.viagens = true; } }), { p, b } = t;
  try {
    const x = await texto(p, TELA); confere('leitura recusada: avisa e não diz que não há', /Não foi possível ler as viagens \(recusado no teste\)/.test(x) && !/Nenhuma viagem/.test(x), x); await foto(p, 'falha'); b.falha.viagens = false; await clicar(p, '.acn-faixa button', 'Tentar de novo', 1200); confere('tentar de novo lê', (await textos(p, '.acn-vn-kc')).length === 12 && !(await textos(p, TELA + '.acn-faixa')).length);
    b.falha.gravar = true; await limparAlertas(p); await arrastar(p, 'Treinamento — Guarda Municipal', 'em_aprovacao'); confere('gravação recusada: avisa e o cartão fica', (await lerAlertas(p)).some(a => /Não foi possível passar a viagem: recusado/.test(a)) && (await textos(p, '[data-coluna=aberta] .acn-vn-kc')).length === 1, await lerAlertas(p));
    await cartao(p, 'Treinamento — Guarda Municipal'); await clicar(p, C + '.acn-vn-kc-codigo', '', 900); await clicar(p, RODAPE, 'Salvar viagem', 1200); confere('salvar recusado: a janela fica', (await textos(p, J)).length === 1 && (await lerAlertas(p)).some(a => /Não foi possível salvar a viagem/.test(a))); await clicar(p, RODAPE, 'Fechar', 600);
    b.falha.gravar = false; b.V.aberta.status = 'em_aprovacao'; await limparAlertas(p); await arrastar(p, 'Treinamento — Guarda Municipal', 'em_aprovacao'); confere('outra pessoa já passou: avisa', (await lerAlertas(p)).some(a => /ela já mudou de coluna/.test(a)), await lerAlertas(p));
    b.falha.frota_reservas = true; await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-vn-kc'); await espera(900); confere('reservas não lidas: avisa', /Não foi possível ler as reservas de veículo/.test(await texto(p, TELA + '.acn-faixa'))); await limparAlertas(p); await cartao(p, 'Manutenção de barras'); await clicar(p, C + '.acn-vgn-passo', '', 900); confere('e a equipe não sai sem conferir', (await lerAlertas(p)).some(a => /Não foi possível conferir as reservas/.test(a)), await lerAlertas(p));
    semErro(t);
  } finally { await t.browser.close(); }
  for (const visao of ['custos', 'agenda']) {
    const x = await abrirEm({ rota: 'viagens/' + visao, antes: b => { b.falha.viagens = true; } });
    try { const tudo = await texto(x.p, TELA); confere(visao + ' com a leitura recusada', /Não foi possível ler as viagens/.test(tudo) && !/custo real lançado neste período/.test(tudo) && (visao === 'custos' || (await textos(x.p, TELA + 'button')).includes('Reservar veículo')), tudo); } finally { await x.browser.close(); }
  }
  const v = await abrirEm({ antes: b => { b.T.viagens.length = 0; } }); try { confere('sem nenhuma: diz isso', /Nenhuma viagem ainda/.test(await texto(v.p, '.acn-empty'))); semErro(v); } finally { await v.browser.close(); }
}
const TAM = { pc: { largura: 1440, altura: 900 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960, altura: 900 }, tabdeitado: { largura: 1180, altura: 820, toque: true }, tablet: { largura: 820, altura: 1180, toque: true, escuro: true }, celular: { largura: 390, altura: 844, toque: true }, pequeno: { largura: 340, altura: 700, toque: true, escuro: true } };
const layout = Object.fromEntries(Object.entries(TAM).map(([n, o]) => [`layout-${n}`, async () => {
  const t = await abrirEm(o), { p } = t;
  const mede = async (parte, raiz) => { await foto(p, `${n}-${parte}`); const r = (await medir(p, raiz)).filter(x => !(parte === 'agenda' && /^texto cortado/.test(x))), /* a barra tem a largura dos dias da viagem: o nome inteiro está na dica */ sobra = await p.$eval('.acn-main', e => e.scrollWidth - e.clientWidth); if (sobra > 1) r.push('a área rola para o lado: ' + sobra); confere(`layout ${n} ${parte}`, !r.length, r); };
  try {
    await mede('quadro', '.acn-vgn'); await clicar(p, VISAO, 'Lista', 700); await mede('lista', '.acn-vgn'); await abrirItem(p, 'Adaptação de viaturas'); await mede('detalhe', '.acn-vgn'); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '');
    await abrirItem(p, 'Manutenção de barras'); await clicar(p, DET + 'button', 'Abrir a viagem', 1200); await mede('janela', '.acn-vgn-jan'); for (const [i, alvo] of ['.acn-vg-verba-estado', '.acn-vg-pernas', '.acn-vg-linhas', '.acn-vgn-hist'].entries()) { await p.evaluate(s => document.querySelector('.acn-vgn-jan ' + s)?.scrollIntoView({ block: 'center' }), alvo); await espera(200); await mede('janela' + (i + 2), '.acn-vgn-jan'); } await clicar(p, RODAPE, 'Fechar', 700); if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', '');
    for (const v of ['Tabela', 'Agenda', 'Custos', 'Simulador']) { await clicar(p, VISAO, v, 1000); await mede(v.toLowerCase(), '.acn-vgn'); }
    await clicar(p, VISAO, 'Agenda', 700); await clicar(p, TELA + 'button', 'Reservar veículo', 900); await mede('reserva', J.trim()); await clicar(p, RODAPE, 'Fechar'); await clicar(p, TELA + 'button', 'Frota', 1000); await clicar(p, J + 'button[aria-label="Histórico de Strada branca"]', '', 600); await mede('frota', J.trim()); semErro(t);
  } finally { await t.browser.close(); }
}]));
(async () => {
  const partesDoTeste = { quadro, lista, tabela, janela, partes, nova, agenda, custos, frota, quem, falha, ...layout }, fila = Object.entries(partesDoTeste).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  const roda = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]} parou: ${String(e.stack || e).slice(0, 500)}`); } } };
  await Promise.all([roda(), roda(), roda(), roda(), roda()]);
  for (const e of erros) console.log('FALHA ' + e);
  console.log(`${certos} conferências certas, ${erros.length} falha(s)`); process.exit(erros.length ? 1 : 0);
})();
