// Testa Financeiro › Contas a pagar no visual novo (etapa 20, segunda fatia): Títulos, Previsão dos pedidos e Notas de serviço, em Lista e em Tabela, com um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_contas_a_pagar_vn.cjs     SO=lista|gravar|…|layout-pc   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./contas_a_pagar_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 700) : '')); };
let vez = Promise.resolve();   // uma entrada da conta de teste por vez
const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };
const V = `(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })`;
const textos = (p, s) => p.evaluate((x, v) => [...document.querySelectorAll(x)].filter(eval(v)).map(e => (e.innerText.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ')), s, V);
const texto = async (p, s) => (await textos(p, s)).join(' ‖ ');
const ate = async (f, ms = 6000) => { const fim = Date.now() + ms; for (;;) { const x = await f(); if (x || Date.now() > fim) return x; await espera(100); } };
const clicar = async (p, s, t, ms = 350) => {
  const ok = await ate(() => p.evaluate((x, q, v) => { const e = [...document.querySelectorAll(x)].filter(eval(v)).find(b => !b.disabled && (!q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q))); if (!e) return false; e.click(); return true; }, s, t, V));
  if (!ok) throw new Error(`não achei ${s} ${t || ''}: ${(await textos(p, s)).join(' | ').slice(0, 300)}`); await espera(ms);
};
const por = async (p, s, v, ms = 250) => { await p.evaluate((x, val) => { const i = document.querySelector(x); if (!i) throw new Error('sem campo ' + x); const proto = Object.getPrototypeOf(i); Object.getOwnPropertyDescriptor(proto, 'value').set.call(i, val); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, s, v); await espera(ms); };
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'cap-' + n + '.png') }) : null);
const ROTA = 'financeiro/contas-a-pagar';
async function abrirEm(q = '', o = {}) {
  const b = D.criar(o.dados); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, visaoDosCadastros: 'lista', simular: b.ler, escritaSimulada: b.gravar, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  await p.goto(BASE + '#/' + ROTA + q, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector('.acn-cap-aba', { timeout: 60000 }); await ate(async () => !/Lendo (as|a) /.test(await texto(p, '.acn-cap-aba .acn-empty, .acn-cap-tabela')), 20000); await espera(500);
  if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(400); }
  return { ...t, p, b };
}
const cena = async (nome, q, o, fazer) => { const t = await abrirEm(q, o); try { await fazer(t.p, t.b, t); confere(nome + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); } finally { await t.browser.close(); } };
const ITEM = '.acn-vn-item-abrir', DET = '.acn-vn-detalhe ', TOPO = '.acn-pcp-topo ', J = '.acn-vn-janela ', VISAO = '.acn-cap-aba .acn-vn-visao button', FAIXAS = '.acn-pcp-faixas';
const item = async (p, t, ms = 700) => { if (!await ate(() => p.evaluate((s, x) => { const e = [...document.querySelectorAll(s)].find(i => i.innerText.includes(x)); e?.click(); return !!e; }, ITEM, t))) throw new Error('sem ' + t); await espera(ms); };
const marcar = async (p, n) => { const ok = await p.evaluate(x => { const c = document.querySelector(`input[aria-label^="Marcar ${x} "]`); c?.click(); return !!c; }, n); if (!ok) throw new Error('sem caixa ' + n); await espera(200); };
const responder = async (p, valor, ms = 900) => { await p.waitForSelector('.acn-dialogo', { timeout: 8000 }); await espera(150); if (valor != null) { await p.focus('.acn-dialogo-campo'); await p.type('.acn-dialogo-campo', valor); } await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario'))?.click()); await espera(ms); };
const hash = p => p.evaluate(() => location.hash), de = (b, nome) => b.gravacoes.filter(g => g.nome === nome).map(g => g.p);
const grupos = p => textos(p, '.acn-vn-grupo'), linhas = p => textos(p, ITEM);
const pergunta = async p => { await espera(300); return texto(p, '.acn-dialogo'); };

const lista = () => cena('lista', '', {}, async (p, b) => {
  confere('lista: abre em Lista', (await textos(p, VISAO)).join('|') === 'Lista|Tabela' && !await p.$('.acn-cap-tabela'));
  confere('lista: os grupos por vencimento', (await grupos(p)).join('|').toUpperCase() === 'VENCIDOS · 1|VENCEM HOJE · 1|PRÓXIMOS 7 DIAS · 3|DE 8 A 30 DIAS · 7|DEPOIS DE 30 DIAS · 2', await grupos(p));
  let l = await linhas(p); confere('lista: a linha diz número, prazo, credor, documento, empresa, pedido e valor', /^TP-90001 Vencido há 5 dias ALFA PECAS INVENTADA NF 5001\/1 · vence 05\/12\/2026 · ACN · PC-90101 R\$ 1\.000,00$/.test(l[0]), l[0]);
  confere('lista: a etapa e a origem na linha', l.some(x => /TP-90008.*Aprovado/.test(x)) && l.some(x => /TP-90010.*Travad/i.test(x)) && l.some(x => /TP-90013.*Sem nota/.test(x)) && ['Terceiro', 'Frete', 'Viagem'].every(o => l.some(x => x.endsWith(o))), l);
  confere('lista: quantos e quanto', /^14 título\(s\) em aberto · R\$ 10\.596,11$/.test(await texto(p, '[data-total-da-lista]')), await texto(p, '[data-total-da-lista]'));
  let m = await texto(p, '.acn-cap-inicio'); confere('lista: os números, por empresa, a alçada e a explicação no meio', ['Vencidos', 'Vencem hoje', 'Próximos 7 dias', 'A aprovar', 'Travados', 'Próximos 30 dias', 'A confirmar', 'Aprovados', 'Previsto', 'Somado', 'Até R$ 5.000,00', 'Como funciona'].every(x => m.includes(x)), m);
  await clicar(p, '.acn-cap-inicio [data-kpi="vencidos"]'); confere('lista: o número filtra e vai ao endereço', (await linhas(p)).length === 1 && /mostrar=vencidos/.test(await hash(p))); await clicar(p, '.acn-cap-inicio [data-kpi="vencidos"]'); confere('lista: clicar de novo desfaz', (await linhas(p)).length === 14);
  await por(p, 'input[aria-label="Buscar título"]', 'eletrica'); confere('lista: a busca', (await linhas(p)).length === 1); await por(p, 'input[aria-label="Buscar título"]', '');
  for (const [s, v, n] of [['Mostrar', 'pagos', 1], ['Mostrar', 'cancelados', 1], ['Mostrar', 'todos', 16], ['Mostrar', 'abertos', 14], ['Origem', 'terceiro', 1], ['Origem', 'todas', 14], ['Quem deve', 'DETECH', 1]]) { await por(p, `select[aria-label="${s}"]`, v); confere(`lista: ${s} = ${v}`, (await linhas(p)).length === n, await linhas(p)); }
  await clicar(p, TOPO + 'button', 'Mais filtros'); confere('lista: o período em Mais filtros', !!await p.$('input[aria-label="Vencimento a partir de"]'));
  await por(p, 'input[aria-label="Vencimento até"]', '2026-12-05'); confere('lista: o período filtra, e vazio avisa', /Nenhum título com esse filtro/.test(await texto(p, '.acn-vn-itens'))); await por(p, 'input[aria-label="Vencimento até"]', ''); await por(p, 'select[aria-label="Quem deve"]', 'todas');
  await foto(p, 'lista');
  await item(p, 'ALFA PECAS'); let d = await ate(async () => { const x = await texto(p, DET); return /Nasceu da parcela/.test(x) && /PC-90101/.test(x) && x; }) || await texto(p, DET);
  confere('ficha: o caminho, o valor e o vencimento', /A pagar 2? ?Programado|A pagar/.test(d) && (await textos(p, DET + '.acn-vn-passos li')).length === 4 && /R\$ 1\.000,00/.test(d) && /05\/12\/2026/.test(d), d.slice(0, 400));
  confere('ficha: documento, centro do fornecedor, pedido conferido e histórico', /VENDA INVENTADA/.test(d) && /centro de custo deste fornecedor/i.test(d) && /PC-90101/.test(d) && /Nasceu da parcela/.test(d), d);
  confere('ficha: os botões do título a pagar', (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Programar o pagamento|Registrar como já pago|Mudar o vencimento|Cancelar o título', await textos(p, DET + '.acn-vn-acoes button'));
  await por(p, 'select[aria-label="Mostrar"]', 'pagos'); confere('ficha: o filtro que não traz o título não o tira da vista', /ABERTO AGORA, FORA DO FILTRO · 1/i.test((await grupos(p))[0]) && /TP-90001/.test(await texto(p, DET + 'h1')), await grupos(p)); await por(p, 'select[aria-label="Mostrar"]', 'abertos');
  await clicar(p, '.acn-fis-sobre summary', ''); confere('ficha: os números continuam a um clique', /Vencidos/.test(await texto(p, '.acn-fis-sobre')));
  confere('lista: olhar não grava', !b.gravacoes.filter(g => /^financeiro/.test(g.nome)).length, b.gravacoes);
});
const fichas = () => cena('fichas', '?mostrar=todos', {}, async p => {
  const botoes = () => textos(p, DET + '.acn-vn-acoes button');
  const casos = [
    ['DELTA ACO', ['Confirmar o vencimento', 'Dividir em parcelas', 'Cancelar o título'], /nota sem parcela no XML/],
    ['ZETA PARAFUSOS', ['Mudar a programação', 'Aprovar o pagamento', 'Tirar da programação', 'Mudar o vencimento'], /falta aprovar/],
    ['ETA CABOS', ['Dar baixa (pago)', 'Desfazer a aprovação', 'Tirar da programação', 'Mudar o vencimento'], /Gerente Inventado/],
    ['IOTA CHICOTES', ['Mudar a programação', 'Liberar a trava', 'Tirar da programação', 'Mudar o vencimento'], /Pagamento travado/],
    ['KAPA GRAFICA', ['Estornar a baixa'], /comprovante\.pdf/],
    ['LAMBDA LIMPEZA', ['Reabrir'], /Cancelado por uma pessoa.*Cobrado em dobro/],
    ['IMOBILIARIA', ['Programar o pagamento', 'Registrar como já pago', 'Editar a conta', 'Cancelar o título'], /ADM-001 — ADMINISTRATIVO INVENTADO · 60%.*boleto\.pdf/],
    ['PLOTAGEM', ['Programar o pagamento', 'Registrar como já pago', 'Mudar o vencimento', 'Cancelar o título'], /PT-90012.*chave inventada.*TS-90901.*nota-inventada\.pdf.*Abrir o quadro/],
    ['TRANSPORTADORA', ['Confirmar o vencimento', 'Dividir em parcelas', 'Cancelar o título'], /CIDADE A\/SC → CIDADE B\/SC/],
    ['EQUIPE INVENTADA', ['Programar o pagamento', 'Registrar como já pago', 'Mudar o vencimento'], /Instalação inventada.*Abrir a viagem/],
  ];
  for (const [quem, quer, tem] of casos) {
    await item(p, quem, 500); const d = await ate(async () => { const x = await texto(p, DET); return tem.test(x) && !/Lendo o histórico/.test(x) && x; }) || await texto(p, DET), l = await botoes();
    confere(`fichas: ${quem}: botões`, quer.every(x => l.includes(x)) && l.filter(x => !quer.includes(x)).every(x => /Registrar como já pago/.test(x)), l); confere(`fichas: ${quem}: o que mostra`, tem.test(d), d.slice(0, 900));
  }
  await item(p, 'KAPA GRAFICA'); confere('fichas: pago com aprovação mostra os quatro passos feitos', (await p.$$(DET + '.acn-vn-passos [data-passo=feito]')).length === 4);
  await item(p, 'EPSILON'); await clicar(p, DET + '[data-irmaos-do-titulo] .acn-cap-link', 'TP-90006'); confere('fichas: a outra parcela abre no lugar', /TP-90006/.test(await texto(p, DET + 'h1')));
  await p.evaluate(b => { location.hash = '#/financeiro/contas-a-pagar?titulo=TP-90011'; }); confere('fichas: o endereço ?titulo= abre a ficha, mesmo fora do filtro', await ate(async () => /TP-90011/.test(await texto(p, DET + 'h1'))));
  await clicar(p, TOPO + 'button', 'Previsão', 700); confere('fichas: trocar de visão não abre o título do endereço numa janela', !await p.$('.acn-vn-janela') && !/titulo=/.test(await hash(p)) && /visao=previsao/.test(await hash(p)), await hash(p)); await clicar(p, TOPO + 'button', 'Títulos', 700);
  await p.evaluate(() => { location.hash = '#/financeiro/contas-a-pagar?mostrar=todos&titulo=TP-90011'; }); await ate(async () => /TP-90011/.test(await texto(p, DET + 'h1'))); await item(p, 'ALFA PECAS'); confere('fichas: escolher outro limpa o endereço', !/titulo=/.test(await hash(p)), await hash(p));
});
const gravar = () => cena('gravar', '', {}, async (p, b) => {
  await item(p, 'ALFA PECAS'); await clicar(p, DET + 'button', 'Programar o pagamento', 600); await foto(p, 'programar'); confere('programar: a janela com o principal primeiro', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Programar|Voltar');
  await por(p, '#cap-prog-conta', 'C-ACN1'); await clicar(p, J + '.acn-modal-rodape button', 'Programar', 1200); let g = de(b, 'financeiro_titulo_gravar');
  confere('programar: grava com o carimbo que a tela leu', g.length === 1 && g[0].acao === 'programar' && g[0].conta_id === 'C-ACN1' && /^2026-12-09T10:00:00\.0001/.test(g[0].atualizado_em), g);
  let d = await ate(async () => { const x = await texto(p, DET); return /Mudar a programação/.test(x) && x; }) || ''; confere('programar: a ficha fica aberta, relida, na etapa nova, e o recado aparece', /TP-90001/.test(d) && /Aprovar o pagamento/.test(d) && /Ação programar inventada/.test(d) && /pagamento programado para/.test(await texto(p, FAIXAS)), [d.slice(0, 300), await texto(p, FAIXAS)]);
  await clicar(p, DET + 'button', 'Aprovar o pagamento', 300); await responder(p); g = de(b, 'financeiro_titulos_aprovar'); confere('aprovar: vai com o carimbo novo', g.length === 1 && /^2026-12-10T12/.test(g[0].itens[0].atualizado_em), g);
  confere('aprovar: a ficha oferece a baixa', await ate(async () => /Dar baixa \(pago\)/.test(await texto(p, DET))));
  await clicar(p, DET + 'button', 'Tirar da programação', 300); await responder(p, 'abc'); confere('motivo curto não grava', /Nada foi gravado/.test(await texto(p, DET)) && de(b, 'financeiro_titulo_gravar').length === 1);
  b.recusar.financeiro_titulo_gravar = ['Este título mudou depois que você o abriu. Leia de novo e confira.', 'CP004']; await clicar(p, DET + 'button', 'Tirar da programação', 300); await responder(p, 'programado por engano'); confere('recusa: em vermelho com Ler de novo', /mudou depois/.test(await texto(p, DET)) && (await textos(p, DET + 'button')).includes('Ler de novo'));
  await clicar(p, DET + 'button', 'Ler de novo', 900); confere('recusa: ler de novo limpa o aviso e mantém a ficha', !/mudou depois/.test(await texto(p, DET)) && /TP-90001/.test(await texto(p, DET + 'h1')));
  await item(p, 'ETA CABOS'); Object.assign(b.titulos[7], { travado: true, trava: { linhas: [], liberada: false } }); await clicar(p, TOPO + 'button', 'Atualizar', 1200); confere('atualizar: a trava nova chega à ficha aberta, mesmo sem mudar o carimbo', await ate(async () => /Pagamento travado/.test(await texto(p, DET)) && !(await textos(p, DET + 'button')).includes('Dar baixa (pago)')));
  await item(p, 'DELTA ACO'); await clicar(p, DET + 'button', 'Confirmar o vencimento', 500); await clicar(p, J + '.acn-modal-rodape button', 'Confirmar', 1000); confere('vencimento: confirmado', de(b, 'financeiro_titulo_gravar').some(x => x.acao === 'vencimento') && !/a confirmar/i.test((await texto(p, DET + '.acn-vn-titulo'))));
  await item(p, 'GAMA TINTAS'); await clicar(p, DET + 'button', 'Cancelar o título', 300); await responder(p, 'cobrado em dobro'); confere('cancelar: a ficha continua à vista, cancelada, no grupo à parte', /FORA DO FILTRO/i.test((await grupos(p))[0]) && await ate(async () => /Reabrir/.test(await texto(p, DET))), await grupos(p));
});
const marcados = () => cena('marcados', '', {}, async (p, b) => {
  await marcar(p, 'TP-90007'); const BARRA = '[data-barra-de-aprovacao] '; confere('marcados: a barra no pé soma e oferece aprovar', /1 título\(s\) marcado\(s\) · R\$ 1\.200,00/.test(await texto(p, BARRA)) && (await textos(p, BARRA + 'button')).includes('Aprovar 1 título(s)'), await texto(p, BARRA)); await foto(p, 'marcados');
  await clicar(p, BARRA + 'button', 'Aprovar 1', 300); await responder(p, null, 1200); confere('marcados: aprovou e a barra saiu', de(b, 'financeiro_titulos_aprovar').length === 1 && !await p.$(BARRA) && /1 título\(s\) aprovado/.test(await texto(p, FAIXAS)));
  await marcar(p, 'TP-90008'); await marcar(p, 'TP-90009'); await item(p, 'ETA CABOS'); confere('marcados: a ficha leva todos', (await textos(p, DET + 'button')).some(x => x === 'Dar baixa nos 2 marcados') && (await textos(p, DET + 'button')).includes('Dar baixa só neste'));
  await clicar(p, DET + 'button', 'Dar baixa nos 2', 700); confere('marcados: a janela de vários', (await p.$$('[data-lista-da-baixa] > li')).length === 2 && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Dar baixa em 2 título(s)|Voltar'); await foto(p, 'baixa-varios'); await clicar(p, J + '.acn-modal-rodape button', 'Voltar');
  await clicar(p, BARRA + 'button', 'Desmarcar'); await clicar(p, 'input[aria-label="Marcar todos desta lista"]'); const s = await textos(p, BARRA + 'button'); confere('marcados: marcar todos separa por ação', s.some(x => /^Dar baixa em 3/.test(x)) && s.some(x => /^Registrar \d+ como já pago/.test(x)), s);
  await clicar(p, BARRA + 'button', 'Registrar', 700); confere('marcados: já pagos', /já foi pago fora do sistema/.test(await texto(p, J))); await foto(p, 'ja-pagos');
});
const naoSalvo = () => cena('não salvo', '', {}, async (p, b) => {
  await item(p, 'ALFA PECAS'); await ate(() => p.$('.acn-cdf-centro')); await p.select('.acn-cdf-centro', 'cc-adm'); await espera(300);
  await item(p, 'BETA', 200); confere('não salvo: trocar de título pergunta', /salvar/i.test(await pergunta(p)) && /TP-90001/.test(await texto(p, DET + 'h1')), await pergunta(p)); await clicar(p, '.acn-dialogo button', 'Continuar');
  await clicar(p, TOPO + '.acn-fis-visoes button', 'Previsão', 200).catch(() => clicar(p, TOPO + 'button', 'Previsão', 200)); confere('não salvo: trocar de visão pergunta', /salvar/i.test(await pergunta(p)) && !/visao=/.test(await hash(p))); await clicar(p, '.acn-dialogo button', 'Continuar');
  await clicar(p, VISAO, 'Tabela', 200); confere('não salvo: Tabela pergunta', /salvar/i.test(await pergunta(p))); await clicar(p, '.acn-dialogo button', 'Continuar');
  await clicar(p, TOPO + 'button', 'Atualizar', 1200); confere('não salvo: reler não apaga o que foi escolhido', await p.$eval('.acn-cdf-centro', e => e.value) === 'cc-adm' && /TP-90001/.test(await texto(p, DET + 'h1')));
  await clicar(p, DET + '.acn-cdf-linha button', 'Gravar', 1200); confere('não salvo: gravou o centro', de(b, 'financeiro_centro_do_fornecedor_gravar').length === 1); await item(p, 'BETA'); confere('não salvo: depois de gravar não pergunta', /TP-90002/.test(await texto(p, DET + 'h1')) && !await p.$('.acn-dialogo'));
  await item(p, 'GAMA TINTAS'); await item(p, 'ALFA PECAS'); await ate(() => p.$('.acn-cdf-centro')); await p.select('.acn-cdf-centro', 'cc-prod'); await clicar(p, DET + 'button', 'Programar o pagamento', 600); await por(p, '#cap-prog-conta', 'C-ACN1'); await clicar(p, J + '.acn-modal-rodape button', 'Programar', 1500);
  confere('não salvo: gravar outra coisa atualiza a ficha e mantém o que foi escolhido', await ate(async () => (await textos(p, DET + 'button')).includes('Mudar a programação')) && await p.$eval('.acn-cdf-centro', e => e.value) === 'cc-prod', await textos(p, DET + 'button')); await clicar(p, DET + '.acn-cdf-linha button', 'Gravar', 1200);
  await item(p, 'ZETA'); confere('não salvo: só olhar não pergunta', /TP-90007/.test(await texto(p, DET + 'h1')));
});
const previsao = () => cena('previsão', '?visao=previsao', {}, async (p, b) => {
  confere('previsão: os grupos', (await grupos(p)).join('|').toUpperCase() === 'A DATA PASSOU · 1|PRÓXIMOS 7 DIAS · 1|DE 8 A 30 DIAS · 1', await grupos(p)); const l = await linhas(p);
  confere('previsão: a linha', l.some(x => /^PC-90301 GAMA PARAFUSOS INVENTADA 2 parcelas, a primeira em 02\/01\/2027 · ACN · PECAS INVENTADAS R\$ 900,00$/.test(x)) && l.some(x => /PC-90302 Sem empresa/.test(x)), l);
  const m = await texto(p, '.acn-cap-inicio'); confere('previsão: os números e por empresa', /Previsto ?R\$ 1\.900,00/.test(m) && /Data passou ?R\$ 700,00/.test(m) && /1 linha\(s\) sem empresa/.test(m) && /1 dispensada/.test(m), m); await foto(p, 'previsao');
  await item(p, 'GAMA PARAFUSOS'); let d = await texto(p, DET); confere('previsão: a ficha', /1\/2 · 02\/01\/2027 · R\$ 450,00/.test(d) && /OC-9999-0001/.test(d) && /PRODUCAO/.test(d) && (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Ligar a nota…|Dispensar…', d);
  await clicar(p, DET + 'button', 'Dispensar', 200); await responder(p, 'pago no cartão', 1200); confere('previsão: dispensou e a ficha segue à vista', de(b, 'financeiro_previsao_dispensar')[0]?.motivo === 'pago no cartão' && /Dispensada por Pessoa Um: pago no cartão/.test(await texto(p, DET)) && /previsão dispensada/.test(await texto(p, FAIXAS)));
  await clicar(p, DET + 'button', 'Voltar a prever', 200); await responder(p, 'dispensei errado', 1200); confere('previsão: voltou', de(b, 'financeiro_previsao_dispensar')[1]?.acao === 'voltar' && (await textos(p, DET + 'button')).includes('Dispensar…'));
  b.previsoes.splice(0, 1); await clicar(p, TOPO + 'button', 'Atualizar', 1200); confere('previsão: pedido que saiu da lista não oferece mais nada', /não espera mais nota/.test(await texto(p, DET)) && await p.$$eval(DET + '.acn-vn-acoes button', l => l.every(x => x.disabled)));
  await clicar(p, TOPO + '.acn-chips button', 'Dispensadas'); confere('previsão: o filtro vai ao endereço', /prever=dispensadas/.test(await hash(p)) && (await linhas(p)).some(x => /PC-90304/.test(x))); await clicar(p, VISAO, 'Tabela', 500); confere('previsão: a Tabela com as colunas de sempre', (await textos(p, '.acn-prev-tabela th')).join('|').toUpperCase() === 'PEDIDO|FORNECEDOR|RECEBIMENTO|CONDIÇÃO E PARCELAS|VALOR|AÇÕES'); await foto(p, 'previsao-tabela');
});
const servicos = () => cena('serviços', '', {}, async (p, b) => {
  await clicar(p, FAIXAS + ' button', 'Ver', 600); confere('serviços: a faixa leva à visão', /visao=servicos/.test(await hash(p)) && (await linhas(p)).length === 2);
  await item(p, 'PRESTADOR INVENTADO'); confere('serviços: a conta de valor igual já vem escolhida', await p.$eval(DET + 'select', e => e.value) === 'id-14' && (await textos(p, DET + '.acn-vn-acoes button')).join('|') === 'Ligar|É outra: criar título|Não vira conta…');
  await p.select(DET + 'select', 'id-13'); await espera(200); confere('serviços: valor diferente avisa', /é diferente do líquido/.test(await texto(p, DET))); await item(p, 'CONTADOR'); confere('serviços: a escolha não pergunta ao sair e o pedido pendente aparece', /PT-90020/.test(await texto(p, DET)) && /retido R\$ 60,00/.test(await texto(p, DET)) && !await p.$('.acn-dialogo'));
  await item(p, 'PRESTADOR INVENTADO'); await p.select(DET + 'select', 'id-14'); await clicar(p, DET + 'button', 'Ligar', 1200); confere('serviços: ligou', de(b, 'financeiro_nota_servico_gravar')[0]?.titulo_id === 'id-14' && /Ligada à conta/.test(await texto(p, DET)));
  await clicar(p, DET + '.acn-cap-link', 'TP-90014', 900); confere('serviços: o número da conta abre a janela do título', /Título TP-90014/.test(await texto(p, J)) && /PLOTAGEM INVENTADA/.test(await texto(p, J))); await foto(p, 'janela-titulo'); await clicar(p, J + '.acn-modal-rodape button', 'Fechar'); confere('serviços: fechou', !await p.$('.acn-vn-janela'));
  await clicar(p, DET + 'button', 'Desfazer', 200); await responder(p, null, 1000); confere('serviços: desfez', de(b, 'financeiro_nota_servico_gravar')[1]?.acao === 'voltar'); await clicar(p, TOPO + '.acn-chips button', 'Não viraram'); await clicar(p, VISAO, 'Tabela', 500); confere('serviços: a Tabela', /CHAVEIRO.*paga em dinheiro na hora/.test(await texto(p, '.acn-prev-tabela')));
});
const tabela = () => cena('tabela', '?ver=tabela', {}, async (p, b) => {
  confere('tabela: as colunas de sempre', (await textos(p, '.acn-cap-tabela th')).join('|').toUpperCase() === '|TÍTULO|FORNECEDOR|DOCUMENTO|EMPRESA|VENCIMENTO|SITUAÇÃO|VALOR|AÇÕES', await textos(p, '.acn-cap-tabela th'));
  confere('tabela: 14 linhas e o total', (await p.$$('.acn-cap-tabela tr[data-titulo]')).length === 14 && /14 título\(s\) em aberto R\$ 10\.596,11/.test(await texto(p, '.acn-cap-tabela tfoot'))); await foto(p, 'tabela');
  await clicar(p, 'tr[data-titulo="TP-90001"] button', 'Abrir', 900); confere('tabela: a janela com a mesma ficha', /Título TP-90001/.test(await texto(p, J)) && (await textos(p, J + '.acn-vn-acoes button')).join('|') === 'Programar o pagamento|Registrar como já pago|Mudar o vencimento|Cancelar o título'); await foto(p, 'tabela-janela');
  await clicar(p, J + 'button', 'Cancelar o título', 200); await responder(p, 'cobrado em dobro', 1200); confere('tabela: gravou, fechou a janela e avisou', de(b, 'financeiro_titulo_gravar').length === 1 && !await p.$('.acn-vn-janela') && /TP-90001 cancelado/.test(await texto(p, FAIXAS)));
  await clicar(p, VISAO, 'Lista', 500); confere('tabela: volta à Lista sem ficha aberta', (await linhas(p)).length === 13 && !await p.$(DET));
});
const janelas = () => cena('janelas', '', {}, async p => {
  const abre = async (b, tem, n, rodape) => { await clicar(p, TOPO + 'button', b, 900); const t = await texto(p, J); confere(`janelas: ${b}`, tem.test(t), t.slice(0, 400)); confere(`janelas: ${b}: rodapé`, (await textos(p, J + '.acn-modal-rodape button')).join('|') === rodape, await textos(p, J + '.acn-modal-rodape button')); await foto(p, n); await clicar(p, J + '.acn-fechar', ''); };
  await abre('Lançar conta a pagar', /sem nota de entrada/, 'conta', 'Lançar a conta|Voltar'); await abre('Contas fixas', /CF-901.*Energia inventada/, 'fixas', 'Fechar'); await abre('Centros por fornecedor', /ALFA PECAS INVENTADA.*Sem marca/i, 'centros', 'Fechar'); await abre('Carregar do Focco', /Exporte do Focco/, 'focco', 'Fechar');
  await clicar(p, '.acn-cap-inicio button', 'Ver ou mudar a alçada', 700); confere('janelas: a alçada', /Hoje: até R\$ 5\.000,00/.test(await texto(p, J)) && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Mudar a alçada|Fechar'); await clicar(p, J + '.acn-fechar', '');
  await clicar(p, TOPO + 'button', 'Contas fixas', 900); await clicar(p, J + 'button', 'Nova conta fixa', 700); confere('janelas: a conta fixa nova', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Criar a conta fixa|Voltar à lista'); await foto(p, 'fixa-nova');
});
const operador = () => cena('operador', '', { dados: { poder: 'FINANCEIRO' }, usuario: { perfil: 'Financeiro', abas_permitidas: ['financeiro'], pode_ver_valores: true } }, async p => {
  await item(p, 'ZETA'); const l = await textos(p, DET + '.acn-vn-acoes button'); confere('operador: não aprova, e a ficha diz por quê', !l.includes('Aprovar o pagamento') && /A aprovação é do Admin ou do gerente/.test(await texto(p, DET)), l);
  await item(p, 'IOTA'); confere('operador: não libera a trava', !(await textos(p, DET + 'button')).includes('Liberar a trava')); confere('operador: só marca o que pode dar baixa', (await p.$$('.acn-vn-item-lado input')).length === 2);
  await item(p, 'ETA CABOS'); const e = await textos(p, DET + '.acn-vn-acoes button'); confere('operador: dá baixa e não desfaz a aprovação', e.includes('Dar baixa (pago)') && !e.includes('Desfazer a aprovação'), e);
});
const falhas = async () => {
  await cena('falhas', '', { antes: b => Object.assign(b.falha, { titulos: true, fechamentos: true }) }, async (p, b) => {
    confere('falhas: diz que não leu, e nunca que não há título', /Não foi possível ler as contas a pagar/.test(await texto(p, FAIXAS)) && /não foram lidas/.test(await texto(p, '.acn-vn-itens')) && !/Nenhum título/.test(await texto(p, '.acn-cap-aba')) && /sem leitura/.test(await texto(p, '.acn-cap-inicio')), await texto(p, FAIXAS)); confere('falhas: a dos meses fechados também', /meses fechados/.test(await texto(p, FAIXAS)));
    await foto(p, 'falha'); Object.assign(b.falha, { titulos: false, fechamentos: false }); await clicar(p, FAIXAS + ' button', 'Tentar de novo', 1200); confere('falhas: tentar de novo lê', (await linhas(p)).length === 14);
    await item(p, 'ALFA PECAS'); b.falha.titulos = true; await clicar(p, TOPO + 'button', 'Atualizar', 1200); confere('falhas: a ficha aberta fica, com os botões parados', /TP-90001/.test(await texto(p, DET + 'h1')) && await p.$$eval(DET + '.acn-vn-acoes button', l => l.length > 0 && l.every(x => x.disabled)), await texto(p, DET + 'h1'));
  });
  await cena('falhas das visões', '?visao=previsao', { antes: b => Object.assign(b.falha, { previsoes: true, notas: true }) }, async p => { confere('falhas: a previsão', /Não foi possível ler a previsão/.test(await texto(p, FAIXAS)) && /não foi lida/.test(await texto(p, '.acn-vn-itens'))); await clicar(p, TOPO + 'button', 'Notas de serviço', 600); confere('falhas: as notas de serviço', /Não foi possível ler as notas de serviço/.test(await texto(p, FAIXAS)) && /não foram lidas/.test(await texto(p, '.acn-vn-itens'))); });
};
const TAMANHOS = { pc: [1440, 900], pcescuro: [1440, 900, false, true], nota: [1180, 760], tabdeitado: [1180, 820, true], tab: [820, 1180, true], cel: [390, 844, true], celpequeno: [360, 640, true, true] };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([n, [largura, altura, toque = false, escuro]]) => ['layout-' + n, () => cena('layout ' + n, '', { largura, altura, toque, escuro }, async p => {
  const ve = async (c, s = '.acn-cap-aba') => { await espera(300); const r = await medir(p, s); confere(`layout ${n}: ${c}`, !r.length, r.slice(0, 12)); await foto(p, `${n}-${c}`); };
  const ir = async v => { await clicar(p, TOPO + '.acn-cap-visoes button', v, 600); }, volta = async () => { if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', ''); };
  await ve('lista'); if (n.startsWith('cel')) confere(`layout ${n}: a lista aparece`, await p.$eval(ITEM, e => e.getBoundingClientRect().top < innerHeight * 1.05)); await marcar(p, 'TP-90007'); await ve('marcados'); await clicar(p, '[data-barra-de-aprovacao] button', 'Desmarcar');
  for (const x of ['ALFA PECAS', 'IOTA', 'PLOTAGEM']) { await item(p, x); await ve('ficha-' + x.split(' ')[0]); await volta(); }
  await item(p, 'DELTA ACO'); await clicar(p, DET + 'button', 'Dividir', 600); await ve('dividir', '.acn-vn-janela'); await clicar(p, J + '.acn-modal-rodape button', 'Voltar'); await volta();
  await item(p, 'ETA CABOS'); await clicar(p, DET + 'button', 'Dar baixa', 700); await ve('baixa', '.acn-vn-janela'); await clicar(p, J + '.acn-modal-rodape button', 'Voltar'); await volta();
  for (const [b, c] of [['Lançar conta a pagar', 'conta'], ['Contas fixas', 'fixas'], ['Centros por fornecedor', 'centros'], ['Carregar do Focco', 'focco']]) { await clicar(p, TOPO + 'button', b, 900); await ve(c, '.acn-vn-janela'); await clicar(p, J + '.acn-fechar', ''); }
  await ir('Previsão'); await ve('previsao'); await item(p, 'DELTA CHAPAS'); await ve('previsao-ficha'); await volta(); await ir('Notas de serviço'); await ve('servicos'); await item(p, 'PRESTADOR INVENTADO'); await ve('servicos-ficha'); await volta();
  await ir('Títulos'); await clicar(p, VISAO, 'Tabela', 800); await ve('tabela'); await ir('Previsão'); await ve('previsao-tabela'); await ir('Notas de serviço'); await ve('servicos-tabela');
})]));

(async () => {
  const cenas = { lista, fichas, gravar, marcados, naoSalvo, previsao, servicos, tabela, janelas, operador, falhas, ...layout };
  const fila = Object.entries(cenas).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || (s === 'layout' && n.startsWith('layout'))));
  const um = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]}: parou: ${String(e.message || e).slice(0, 400)}`); } } };
  await Promise.all(Array.from({ length: 6 }, um));
  for (const e of erros) console.log('ERRO ' + e);
  console.log(`${certos} certos, ${erros.length} erros`);
  process.exit(erros.length ? 1 : 0);
})();
