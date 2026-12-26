// Testa Financeiro › Contas a receber e os Borderôs no visual novo (etapa 20, terceira fatia), em Lista e em Tabela, com um banco de mentira que guarda o que a tela grava.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_contas_a_receber_vn.cjs     SO=lista|gravar|…|layout-pc   FOTOS=<pasta fora do repositório>
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./contas_a_receber_dados_inventados.cjs'), { medir } = require('./medir.cjs');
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
const foto = (p, n) => (FOTOS ? p.screenshot({ path: path.join(FOTOS, 'crc-' + n + '.png') }) : null);
const ROTA = 'financeiro/contas-a-receber';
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
const responder = async (p, valor, ms = 900) => { await p.waitForSelector('.acn-dialogo', { timeout: 8000 }); await espera(150); if (valor != null) { await p.focus('.acn-dialogo-campo'); await p.type('.acn-dialogo-campo', valor); } await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario'))?.click()); await espera(ms); };
const hash = p => p.evaluate(() => location.hash), de = (b, nome) => b.gravacoes.filter(g => g.nome === nome).map(g => g.p);
const grupos = p => textos(p, '.acn-vn-grupo'), linhas = p => textos(p, ITEM);

const BOTOES = DET + '.acn-vn-acoes button';
const lista = () => cena('lista', '', {}, async (p, b) => {
  confere('lista: abre em Lista', (await textos(p, VISAO)).join('|') === 'Lista|Tabela' && !await p.$('.acn-cap-tabela'));
  confere('lista: os grupos', (await grupos(p)).join('|').toUpperCase() === 'SEM DATA · 1|VENCIDAS · 1|HOJE E PRÓXIMOS 7 DIAS · 1|DE 8 A 30 DIAS · 5|DEPOIS DE 30 DIAS · 2|ANTECIPADAS · 1', await grupos(p));
  const l = await linhas(p); confere('lista: a linha diz número, situação, cliente, nota, data, empresa e valor', l.some(x => /^TR-90001 Vencida há 4 dia\(s\) ALFA SEGURANCA INVENTADA NF 1601 · vence 20\/12\/2026 · ACN R\$ 1\.000,00$/.test(x)), l);
  confere('lista: parcial, órgão, borderô, antecipada, entre as empresas e XML guardado na linha', [/TR-90005.*R\$ 1\.282,70.*de R\$ 2\.000,00/, /TR-90010.*Sem aceite há 22 dias.*Aguardando aceite/, /TR-90011.*Aceite 15\/12/, /TR-90012.*No borderô BA-90001/, /TR-90004.*Antecipada.*Banco A ACN/, /TR-90007.*entre as empresas/, /TR-90013.*XML guardado/, /TR-90003.*sem data/, /TR-90014.*Nota cancelada: confira/].every(r => l.some(x => r.test(x))), l);
  confere('lista: quantas, quanto e o que não soma', /^11 conta\(s\) · em aberto · inclui 1 antecipada\(s\) · sem somar 1 entre ACN e DETECH · R\$ 10\.292,70$/.test(await texto(p, '[data-total-da-lista]')), await texto(p, '[data-total-da-lista]'));
  const m = await texto(p, '.acn-cap-inicio'); confere('lista: os números, por empresa e a explicação no meio', ['A receber', 'Vencidas', 'Próximos 7 dias', 'Antecipadas', 'A confirmar', 'A receber por empresa', 'fica fora do somado', 'Como funciona'].every(x => m.includes(x)), m);
  const f = await texto(p, FAIXAS); confere('lista: os avisos de aceite e de notas sem XML', /1 conta\(s\) de órgão público sem aceite/.test(f) && /2 nota\(s\) informada\(s\) nas OPs/.test(f), f); await foto(p, 'lista');
  await clicar(p, '.acn-cap-inicio [data-kpi="vencidas"]'); confere('lista: o número filtra e vai ao endereço', (await linhas(p)).length === 1 && /mostrar=vencidas/.test(await hash(p))); await clicar(p, '.acn-cap-inicio [data-kpi="vencidas"]'); confere('lista: clicar de novo desfaz', (await linhas(p)).length === 11);
  await clicar(p, FAIXAS + ' button', 'Ver as sem aceite'); confere('lista: a faixa filtra as sem aceite', (await linhas(p)).length === 1 && /mostrar=semaceite/.test(await hash(p)));
  for (const [s, v, n] of [['Mostrar', 'recebidas', 1], ['Mostrar', 'canceladas', 1], ['Mostrar', 'bordero', 1], ['Mostrar', 'antes', 1], ['Mostrar', 'todas', 14], ['Mostrar', 'abertas', 11], ['Quem recebe', 'DETECH', 1], ['Quem recebe', 'todas', 11]]) { await por(p, `select[aria-label="${s}"]`, v); confere(`lista: ${s} = ${v}`, (await linhas(p)).length === n, await linhas(p)); }
  await por(p, 'input[aria-label="Buscar conta"]', '1605'); confere('lista: a busca pela nota', (await linhas(p)).length === 1); await por(p, 'input[aria-label="Buscar conta"]', 'nada disso'); confere('lista: vazia avisa', /Nenhuma conta com esse filtro/.test(await texto(p, '.acn-vn-itens'))); await por(p, 'input[aria-label="Buscar conta"]', '');
  await item(p, 'ALFA SEGURANCA'); const d = await ate(async () => { const x = await texto(p, DET); return /Nasceu da nota/.test(x) && x; }) || ''; confere('ficha: o que é, quanto falta, onde está, recebimentos e histórico', /R\$ 1\.000,00/.test(d) && /20\/12\/2026/.test(d) && /Em carteira/.test(d) && /Nenhum recebimento/.test(d) && /10\.111\.222\/0001-33/.test(d), d);
  await por(p, 'select[aria-label="Mostrar"]', 'recebidas'); confere('ficha: o filtro que não traz a conta não a tira da vista', /ABERTA AGORA, FORA DO FILTRO · 1/i.test((await grupos(p))[0]) && /TR-90001/.test(await texto(p, DET + 'h1')), await grupos(p));
  await clicar(p, '.acn-fis-sobre summary', ''); confere('ficha: os números continuam a um clique', /Vencidas/.test(await texto(p, '.acn-fis-sobre'))); confere('lista: olhar não grava', !b.gravacoes.filter(g => /^financeiro/.test(g.nome)).length, b.gravacoes);
});
const fichas = () => cena('fichas', '?mostrar=todas', {}, async p => {
  const A = 'Registrar recebimento', V = 'Mudar o vencimento', CV = 'Confirmar o vencimento', O = 'Onde está…', P = 'Prazo do cliente…', C = 'Cancelar a conta';
  const casos = [
    ['ALFA SEGURANCA', [A, V, O, P, C], [], /Em carteira/], ['GAMA COMERCIO', [A, CV, O, P, C], [], /sem data/],
    ['DELTA VIATURAS', [A, V, O, P, C], [C], /caiu R\$ 2\.910,00, taxa R\$ 90,00.*BA-90002/], ['EPSILON', [A, V, O, P, C], [C], /retido R\$ 117,30.*Anexar comprovante.*Estornar.*Estornado: valor errado/],
    ['ETA RECEBIDA', [], [], /Recebida/], ['TETA CANCELADA', ['Reabrir'], [], /Cancelada: lançada em dobro/], ['TR-90010', [A, CV, O, P, C, 'Anotar o aceite'], [], /Nota emitida.*02\/12\/2026.*em média/],
    ['TR-90011', [A, V, O, P, C, 'Mudar o aceite', 'Anotar a liquidação', 'Desfazer o aceite'], [C], /10 dia\(s\) depois.*recibo-inventado\.pdf/], ['IOTA NO BORDERO', [A, V, O, P, C], [A, O, C], /ainda não creditado/],
    ['KAPA SERVICOS', [A, V, 'Confirmar o valor', O, P, C], [], /XML desta nota já está guardado.*Manutenção inventada/], ['LAMBDA', [A, V, O, P, C], [C], /foi cancelada na Fazenda/], ['ZETA ANTIGA', [A, V, O, P, C], [], /Antes do início/],
  ];
  for (const [quem, quer, parados, tem] of casos) {
    await item(p, quem, 500); const d = await ate(async () => { const x = await texto(p, DET); return tem.test(x) && !/Lendo/.test(x) && x; }) || await texto(p, DET);
    confere(`fichas: ${quem}: botões`, (await textos(p, BOTOES)).join('|') === quer.join('|'), await textos(p, BOTOES)); confere(`fichas: ${quem}: o que mostra`, tem.test(d), d.slice(0, 900));
    const des = await p.$$eval(BOTOES, l => l.filter(x => x.disabled).map(x => x.innerText.trim())); confere(`fichas: ${quem}: desligados`, des.join('|') === parados.join('|'), des);
  }
});
const gravar = () => cena('gravar', '', {}, async (p, b) => {
  const G = () => de(b, 'financeiro_receber_gravar');
  await item(p, 'ALFA SEGURANCA'); await clicar(p, DET + 'button', 'Registrar recebimento', 600); confere('receber: a janela com o principal primeiro', (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Registrar|Voltar'); await foto(p, 'receber');
  await por(p, '#crc-recebido', '400,00'); await por(p, '#crc-conta', 'C-ACN1'); await clicar(p, J + '.acn-modal-rodape button', 'Registrar', 1200);
  confere('receber: grava com o carimbo que a tela leu', G().length === 1 && G()[0].acao === 'receber' && G()[0].recebido === '400' && G()[0].conta_id === 'C-ACN1' && /\.1001\+/.test(G()[0].atualizado_em), G());
  confere('receber: a ficha fica aberta, relida, com o que falta', await ate(async () => { const d = await texto(p, DET); return /TR-90001/.test(d) && /R\$ 600,00/.test(d) && /entrou R\$ 400,00/.test(d); }) && /recebimento registrado, falta R\$ 600,00/.test(await texto(p, FAIXAS)), await texto(p, DET));
  await clicar(p, DET + 'button', 'Mudar o vencimento', 500); await por(p, '#crc-venc', '2027-01-30'); await clicar(p, J + '.acn-modal-rodape button', 'Mudar', 300); confere('vencimento: sem motivo não grava', /motivo/i.test(await texto(p, J)) && G().length === 1); await por(p, '#crc-motivo', 'cliente pediu'); await clicar(p, J + '.acn-modal-rodape button', 'Mudar', 1200);
  confere('vencimento: vai com o carimbo novo e a lista muda de grupo', /T12:00/.test(G()[1]?.atualizado_em) && await ate(async () => /30\/01\/2027/.test(await texto(p, DET + '.acn-vn-dados'))), G()[1]);
  await item(p, 'BETA'); await clicar(p, DET + 'button', 'Cancelar a conta', 300); await responder(p, 'abc'); confere('cancelar: motivo curto não grava', /Diga o motivo/.test(await texto(p, DET)) && G().length === 2);
  b.recusar.financeiro_receber_gravar = ['Alguém mexeu nesta conta. Leia de novo e confira.', 'CR004']; await clicar(p, DET + 'button', 'Cancelar a conta', 300); await responder(p, 'lançada em dobro'); confere('recusa: em vermelho com Ler de novo', /mexeu nesta conta/.test(await texto(p, DET)) && (await textos(p, DET + 'button')).includes('Ler de novo'));
  await clicar(p, DET + 'button', 'Ler de novo', 900); confere('recusa: ler de novo limpa o aviso e mantém a ficha', !/mexeu nesta conta/.test(await texto(p, DET)) && /TR-90002/.test(await texto(p, DET + 'h1')));
  await clicar(p, DET + 'button', 'Cancelar a conta', 300); await responder(p, 'lançada em dobro', 1200); confere('cancelar: a ficha segue à vista, com Reabrir', /FORA DO FILTRO/i.test((await grupos(p))[0]) && await ate(async () => (await textos(p, BOTOES)).join('|') === 'Reabrir'), await textos(p, BOTOES));
  await item(p, 'TR-90010'); await clicar(p, DET + 'button', 'Anotar o aceite', 500); confere('aceite: diz o vencimento novo', /O vencimento passa a ser/.test(await texto(p, J))); await clicar(p, J + '.acn-modal-rodape button', 'Gravar o aceite', 1200); confere('aceite: gravou e a etapa aparece', G().at(-1).acao === 'aceite' && await ate(async () => (await textos(p, BOTOES)).includes('Anotar a liquidação')));
  await item(p, 'EPSILON'); await ate(async () => /Estornar/.test(await texto(p, DET))); await clicar(p, DET + '[data-baixa] button', 'Estornar', 300); await responder(p, 'valor errado', 1000); confere('estornar: vai com a baixa', G().at(-1).acao === 'estornar' && G().at(-1).baixa_id === 'b1', G().at(-1));
  await clicar(p, TOPO + 'button', 'Conferir com as notas', 300); await responder(p, null, 1200); confere('conferir com as notas', de(b, 'financeiro_receber_refazer').length === 1 && /12 nota\(s\) conferida/.test(await texto(p, FAIXAS)) && /TR-90005/.test(await texto(p, DET + 'h1')));
  await clicar(p, TOPO + 'button', 'Lançar conta', 700); await foto(p, 'lancar'); await clicar(p, J + '.acn-modal-rodape button', 'Lançar', 300); confere('lançar: o que falta', !!await p.$(J + '.acn-faixa')); await clicar(p, J + '.acn-chips button', 'ACN'); await por(p, '#crc-m-cli', 'CLIENTE NOVO INVENTADO'); await por(p, '#crc-m-valor', '150,00'); await por(p, '#crc-m-venc', '2027-01-10'); await clicar(p, J + '.acn-modal-rodape button', 'Lançar', 1200);
  confere('lançar: gravou e avisou', G().at(-1).acao === 'manual' && G().at(-1).empresa === 'ACN' && /TR-99999 lançada/.test(await texto(p, FAIXAS)) && !await p.$('.acn-vn-janela'), G().at(-1));
});
const demora = () => cena('demora', '', {}, async (p, b) => {
  // a resposta do banco chega depois de a pessoa já ter ido para outro lugar
  await p.evaluate(() => { const f = window.fetch; window.fetch = async (...a) => { const u = String(a[0]?.url || a[0]); if (/financeiro_receber_gravar/.test(u)) await new Promise(r => setTimeout(r, 2500)); return f(...a); }; });
  b.recusar.financeiro_receber_gravar = ['Alguém mexeu nesta conta. Leia de novo e confira.', 'CR004'];
  await item(p, 'ALFA SEGURANCA'); await clicar(p, DET + 'button', 'Cancelar a conta', 300); await responder(p, 'lançada em dobro', 100); await item(p, 'BETA', 200);
  confere('demora: a recusa aparece mesmo depois de trocar de conta', await ate(async () => /TR-90001: .*mexeu nesta conta/.test(await texto(p, FAIXAS)), 8000), await texto(p, FAIXAS));
  await clicar(p, DET + 'button', 'Cancelar a conta', 300); await responder(p, 'lançada em dobro', 100); await clicar(p, TOPO + 'button', 'Lançar conta', 300); await por(p, '#crc-m-cli', 'DIGITADO INVENTADO');
  await ate(async () => /TR-90002 cancelada/.test(await texto(p, FAIXAS)), 8000); confere('demora: gravar na ficha não fecha a janela em que se digita', /TR-90002 cancelada/.test(await texto(p, FAIXAS)) && await p.$eval('#crc-m-cli', e => e.value).catch(() => '') === 'DIGITADO INVENTADO');
});
const borderos = () => cena('borderôs', '', {}, async (p, b) => {
  const G = () => de(b, 'financeiro_bordero_gravar');
  await item(p, 'IOTA NO BORDERO'); await clicar(p, DET + 'button', 'Abrir o BA-90001', 900); let t = await texto(p, J); confere('borderô: abre por cima da ficha, com a situação, os números e as contas', /BA-90001 — Banco A ACN/.test(t) && /R\$ 800,00/.test(t) && /TR-90012/.test(t) && /antecipação inventada/.test(t) && /Borderô montado\./.test(t), t);
  confere('borderô: os botões do montado', (await textos(p, J + '[data-acoes-do-bordero] button')).join('|') === 'Confirmar o crédito…|Baixar planilha para o banco|Incluir contas…|Cancelar o borderô'); await foto(p, 'bordero');
  await clicar(p, J + '[data-acoes-do-bordero] button', 'Confirmar o crédito', 500); await por(p, '#crb-liquido', '780,00'); confere('crédito: diz o custo', /R\$ 20,00 \(2,5/.test(await texto(p, '[data-custo-previsto]')), await texto(p, '[data-custo-previsto]')); await foto(p, 'credito'); await clicar(p, J + '.acn-modal-rodape button', 'Confirmar o crédito', 1200);
  confere('crédito: gravou e a janela mostra o custo', G()[0]?.acao === 'creditar' && G()[0].liquido === '780' && /R\$ 20,00/.test(await texto(p, J + '[data-custo]')) && (await textos(p, J + '[data-acoes-do-bordero] button')).join('|') === 'Baixar planilha para o banco|Desfazer o crédito', G());
  await clicar(p, J + '.acn-modal-rodape button', 'Todos os borderôs', 900); t = await texto(p, J); confere('borderôs: a lista', ['BA-90001', 'BA-90002', 'BA-90003'].every(x => t.includes(x)) && (await textos(p, J + '.acn-modal-rodape button')).join('|') === 'Novo borderô|Fechar', t); await foto(p, 'borderos');
  await clicar(p, J + '.acn-modal-rodape button', 'Novo borderô', 600); await clicar(p, J + '.acn-chips button', 'ACN', 500); await por(p, '#crb-conta', 'C-ACN2'); await clicar(p, 'input[aria-label="Incluir TR-90010"]', ''); confere('montar: avisa o órgão sem aceite e soma', /ainda sem aceite: o banco pode recusar/.test(await texto(p, J)) && /1 marcada\(s\): R\$ 1\.500,00/.test(await texto(p, '[data-total-do-bordero]')), await texto(p, J)); await foto(p, 'montar');
  await clicar(p, J + '.acn-modal-rodape button', 'Montar o borderô', 1500); confere('montar: gravou e abriu o novo', G().at(-1).acao === 'montar' && G().at(-1).conta_id === 'C-ACN2' && /BA-90009/.test(await texto(p, J + 'h1')), G().at(-1));
  await clicar(p, J + '.acn-rolagem button', 'Tirar', 300); await responder(p, null, 1200); confere('tirar: sai do borderô', G().at(-1).acao === 'tirar' && /Sem contas/.test(await texto(p, J)));
  await clicar(p, J + '.acn-modal-rodape button', 'Fechar', 600); confere('borderôs: fechar volta à ficha de antes', !await p.$('.acn-vn-janela') && /TR-90012/.test(await texto(p, DET + 'h1')));
  await clicar(p, TOPO + 'button', 'Borderôs', 900); await clicar(p, 'tr[data-bordero="BA-90003"] button', '', 900); confere('cancelado: diz o motivo e não oferece nada', /Cancelado: banco recusou/.test(await texto(p, J)) && (await textos(p, J + '[data-acoes-do-bordero] button')).join('|') === 'Baixar planilha para o banco'); await clicar(p, J + '.acn-fechar', '');
  b.falha.borderos = true; await clicar(p, TOPO + 'button', 'Borderôs', 900); confere('falha: não diz que não há borderô', /Não foi possível ler os borderôs/.test(await texto(p, J)) && !/Nenhum borderô/.test(await texto(p, J)));
});
const tabela = () => cena('tabela', '?ver=tabela', {}, async (p, b) => {
  confere('tabela: as colunas de sempre', (await textos(p, '.acn-cap-tabela th')).join('|').toUpperCase() === 'CONTA|CLIENTE|NOTA|EMPRESA|VENCIMENTO|SITUAÇÃO|FALTA RECEBER|AÇÕES', await textos(p, '.acn-cap-tabela th'));
  confere('tabela: 11 linhas e o total', (await p.$$('.acn-cap-tabela tr[data-conta]')).length === 11 && /11 conta\(s\) · em aberto.*R\$ 10\.292,70/.test(await texto(p, '.acn-cap-tabela tfoot')), await texto(p, '.acn-cap-tabela tfoot')); await foto(p, 'tabela');
  await clicar(p, 'tr[data-conta="TR-90001"] button', 'Abrir', 900); confere('tabela: a janela com a mesma ficha', /TR-90001 — ALFA/.test(await texto(p, J + 'h1')) && (await textos(p, J + '.acn-vn-acoes button')).join('|') === 'Registrar recebimento|Mudar o vencimento|Onde está…|Prazo do cliente…|Cancelar a conta'); await foto(p, 'janela');
  await clicar(p, J + 'button', 'Cancelar a conta', 200); await responder(p, 'lançada em dobro', 1200); confere('tabela: gravou, fechou a janela e avisou', de(b, 'financeiro_receber_gravar').length === 1 && !await p.$('.acn-vn-janela') && /TR-90001 cancelada/.test(await texto(p, FAIXAS)));
  await clicar(p, 'tr[data-conta="TR-90012"] button', 'Abrir', 900); await clicar(p, J + 'button', 'Abrir o BA-90001', 900); confere('tabela: o borderô toma o lugar da janela', (await p.$$('.acn-vn-janela')).length === 1 && /BA-90001/.test(await texto(p, J + 'h1'))); await clicar(p, J + '.acn-fechar', '');
  await clicar(p, VISAO, 'Lista', 500); confere('tabela: volta à Lista sem ficha aberta', (await linhas(p)).length === 10 && !await p.$(DET));
});
const janelas = () => cena('janelas', '', {}, async p => {
  const abre = async (onde, b, tem, n, rodape) => { await clicar(p, onde + 'button', b, 900); const t = await texto(p, J); confere(`janelas: ${b}`, tem.test(t), t.slice(0, 500)); confere(`janelas: ${b}: rodapé`, (await textos(p, J + '.acn-modal-rodape button')).join('|') === rodape, await textos(p, J + '.acn-modal-rodape button')); await foto(p, n); };
  const X = () => clicar(p, J + '.acn-fechar', '');
  await abre(TOPO, 'Prazos dos clientes', /ALFA SEGURANCA.*45 dias.*vale sobre a nota.*Órgão público/, 'prazos', 'Novo prazo|Fechar'); await clicar(p, J + '.acn-rolagem button', 'Mudar', 600); confere('janelas: o prazo de um cliente', /Gravar o prazo/.test(await texto(p, J)) && await p.$eval('#crc-prazo', e => e.value) === '45'); await X(); confere('janelas: fechar o prazo volta aos prazos', /Prazos dos clientes/.test(await texto(p, J))); await X();
  await abre(FAIXAS + ' ', 'Ver quais', /NF 4321.*NFS-e 77.*A9998\.2612/, 'semxml', 'Soltar XML no Conferidor (Fiscal)|Fechar'); await X(); await abre(TOPO, 'Carregar do Focco', /Exporte do Focco/, 'focco', (await textos(p, J + '.acn-modal-rodape button')).join('|') || 'Fechar').catch(() => {}); await X().catch(() => {});
  await item(p, 'ALFA SEGURANCA'); await abre(DET, 'Onde está', /Em carteira.*Antecipada/, 'onde', 'Gravar|Voltar'); await clicar(p, J + '.acn-chips button', 'Antecipada'); confere('janelas: antecipada pede o dia, o valor e a taxa', !!await p.$('#crc-ant-dia') && !!await p.$('#crc-ant-liq') && !!await p.$('#crc-ant-taxa'));
  await clicar(p, J + '.acn-modal-rodape button', 'Voltar'); await abre(DET, 'Prazo do cliente', /Órgão público \(paga depois do aceite\)/, 'prazo', 'Gravar o prazo|Voltar'); await X(); await item(p, 'KAPA'); await abre(DET, 'Confirmar o valor', /mistura venda com remessa/, 'valor', 'Gravar o valor|Voltar'); await X();
  await item(p, 'EPSILON'); await ate(async () => /Anexar/.test(await texto(p, DET))); await abre(DET, 'Anexar comprovante', /Depois de anexado não se troca/, 'anexar', 'Anexar|Voltar');
});
const falhas = () => cena('falhas', '', { antes: b => Object.assign(b.falha, { contas: true, fechamentos: true }) }, async (p, b) => {
  const f = await texto(p, FAIXAS); confere('falhas: diz que não leu, e nunca que não há conta', /Não foi possível ler as contas a receber/.test(f) && /meses fechados/.test(f) && /não foram lidas/.test(await texto(p, '.acn-vn-itens')) && !/Nenhuma conta/.test(await texto(p, '.acn-cap-aba')) && /sem leitura/.test(await texto(p, '.acn-cap-inicio')), f); confere('falhas: sem leitura não há total zerado', !await p.$('[data-total-da-lista]')); await foto(p, 'falha');
  Object.assign(b.falha, { contas: false, fechamentos: false }); await clicar(p, FAIXAS + ' button', 'Tentar de novo', 1200); confere('falhas: tentar de novo lê', (await linhas(p)).length === 11);
  b.falha.detalhe = true; await item(p, 'EPSILON'); confere('falhas: recebimentos e histórico não lidos', await ate(async () => { const d = await texto(p, DET); return /Não foi possível ler os recebimentos/.test(d) && /O histórico não foi lido/.test(d) && !/Nenhum recebimento|Sem registros/.test(d); }), await texto(p, DET)); b.falha.detalhe = false; await clicar(p, DET + 'button', 'Tentar de novo', 900); confere('falhas: tentar de novo lê a ficha', /entrou R\$ 600,00/.test(await texto(p, DET)));
  b.falha.contas = true; await clicar(p, TOPO + 'button', 'Atualizar', 1200); confere('falhas: a ficha aberta fica, com os botões parados', /TR-90005/.test(await texto(p, DET + 'h1')) && await p.$$eval(BOTOES + ', ' + DET + '[data-baixa] button', l => l.length > 0 && l.every(x => x.disabled)), await texto(p, DET + 'h1'));
});
const operador = () => cena('operador', '', { usuario: { perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: true } }, async p => { confere('operador: o Financeiro com Ver valores vê a aba inteira', (await linhas(p)).length === 11 && (await textos(p, TOPO + '.acn-cap-acoes button')).join('|') === 'Atualizar|Conferir com as notas|Baixar planilha|Prazos dos clientes|Borderôs|Carregar do Focco|Lançar conta a receber', await textos(p, TOPO + '.acn-cap-acoes button')); });
const semValores = async () => { const b = D.criar(), t = await entrar({ largura: 1440, altura: 900, simular: b.ler, escritaSimulada: b.gravar, usuario: { ...USUARIO_ADMIN, perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: false } }); try { await t.page.goto(BASE + '#/' + ROTA, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(1500); confere('sem valores: a aba não existe', !/Contas a receber/.test(await texto(t.page, '[role="tab"]')) && !await t.page.$('[data-contas-a-receber]')); } finally { await t.browser.close(); } };
const TAMANHOS = { pc: [1440, 900], pcescuro: [1440, 900, false, true], nota: [1180, 760], tabdeitado: [1180, 820, true], tab: [820, 1180, true], cel: [390, 844, true], celpequeno: [360, 640, true, true] };
const layout = Object.fromEntries(Object.entries(TAMANHOS).map(([n, [largura, altura, toque = false, escuro]]) => ['layout-' + n, () => cena('layout ' + n, '', { largura, altura, toque, escuro }, async p => {
  const ve = async (c, s = '.acn-cap-aba') => { await espera(300); const r = await medir(p, s); confere(`layout ${n}: ${c}`, !r.length, r.slice(0, 12)); await foto(p, `${n}-${c}`); };
  const volta = async () => { if (await p.$('.acn-vn-voltar')) await clicar(p, '.acn-vn-voltar', ''); }, X = () => clicar(p, J + '.acn-fechar', '');
  await ve('lista'); if (n.startsWith('cel')) confere(`layout ${n}: a lista aparece`, await p.$eval(ITEM, e => e.getBoundingClientRect().top < innerHeight * 1.05));
  for (const x of ['EPSILON', 'TR-90011', 'IOTA']) { await item(p, x, 900); await ve('ficha-' + x.split(' ')[0]); if (x === 'IOTA') { await clicar(p, DET + 'button', 'Abrir o BA', 900); await ve('bordero', '.acn-vn-janela'); await clicar(p, J + '[data-acoes-do-bordero] button', 'Confirmar', 500); await ve('credito', '.acn-vn-janela'); await clicar(p, '.modal-overlay:last-of-type .acn-modal-rodape button', 'Voltar').catch(() => {}); if (await p.$('#crb-dia')) await p.evaluate(() => [...document.querySelectorAll('.acn-modal-rodape button')].filter(x => x.innerText.trim() === 'Voltar').pop().click()); await espera(300); await X(); } await volta(); }
  await item(p, 'ALFA SEGURANCA'); for (const [b, c] of [['Registrar', 'receber'], ['Mudar o venc', 'vencimento'], ['Onde está', 'onde'], ['Prazo do', 'prazo']]) { await clicar(p, DET + 'button', b, 600); if (c === 'onde') await clicar(p, J + '.acn-chips button', 'Antecipada'); await ve(c, '.acn-vn-janela'); await X(); if (await p.$('.acn-dialogo')) await clicar(p, '.acn-dialogo button', 'Fechar sem'); } await volta();
  for (const [b, c] of [['Prazos', 'prazos'], ['Borderôs', 'borderos'], ['Lançar', 'lancar']]) { await clicar(p, TOPO + 'button', b, 900); await ve(c, '.acn-vn-janela'); if (c === 'borderos') { await clicar(p, J + '.acn-modal-rodape button', 'Novo', 500); await clicar(p, J + '.acn-chips button', 'ACN', 400); await ve('montar', '.acn-vn-janela'); } await X(); }
  await clicar(p, FAIXAS + ' button', 'Ver quais', 600); await ve('semxml', '.acn-vn-janela'); await X(); await clicar(p, VISAO, 'Tabela', 800); await ve('tabela');
})]));

(async () => {
  const cenas = { lista, fichas, gravar, demora, borderos, tabela, janelas, falhas, operador, semValores, ...layout };
  const fila = Object.entries(cenas).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || (s === 'layout' && n.startsWith('layout'))));
  const um = async () => { for (let x; (x = fila.shift());) { try { await x[1](); } catch (e) { erros.push(`${x[0]}: parou: ${String(e.message || e).slice(0, 400)}`); } } };
  await Promise.all(Array.from({ length: 6 }, um));
  for (const e of erros) console.log('ERRO ' + e);
  console.log(`${certos} certos, ${erros.length} erros`);
  process.exit(erros.length ? 1 : 0);
})();
