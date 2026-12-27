// Testa Relatórios e o Dashboard geral no visual novo (etapa 24), com dados inventados (relatorios_dados_inventados.cjs). `relatorios_de_antes.json` é o retrato de cada relatório na versão anterior:
// colunas, linhas, números, botões e campos; o teste confere que nada disso se perdeu.
//   SEM_BANCO=1 BASE=http://localhost:5230/ACN/ NODE_PATH=<…> node ferramentas/visual_novo/teste_relatorios_vn.cjs     SO=retrato|navegar|…|layout-…   FOTOS=<pasta fora do repositório>   RETRATO=1 grava o de antes
const fs = require('fs'), path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1: este teste é só de dados inventados'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const D = require('./relatorios_dados_inventados.cjs'), { medir } = require('./medir.cjs');
const ARQ = path.join(__dirname, 'relatorios_de_antes.json'), RETRATO = process.env.RETRATO, FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
const IDS = ['servico', 'opls', 'finalizadas', 'porsetor', 'atrasadas', 'paradas', 'recebenv', 'avulsas', 'area', 'producao', 'centrocusto', 'comissoes', 'markup', 'devolucoes', 'cargapcp', 'bomcerta', 'custohora'];
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra).slice(0, 900) : '')); };
let vez = Promise.resolve(); const entrar = o => { const minha = vez.then(() => abrir(o)); vez = minha.catch(() => {}); return minha; };   // uma entrada da conta de teste por vez
const cena = async (rota, o, fazer) => {
  const b = D.criar(); if (o.antes) o.antes(b);
  const t = await entrar({ largura: 1440, altura: 900, simular: b.ler, ...o, usuario: { ...USUARIO_ADMIN, ...(o.usuario || {}) } }), p = t.page;
  try {
    await p.goto(BASE + '#/' + rota, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); await p.waitForSelector(RETRATO ? '.acn-main table, .acn-main .acn-kpi' : '.acn-relv', { timeout: 60000 }); await espera(1000);
    if (o.escuro) { await p.evaluate(() => document.body.classList.add('dark')); await espera(500); }
    await fazer(p, b, t); confere(rota + ': sem erro de página', !t.falhasDePagina.length, t.falhasDePagina); const g = t.gravacoes.filter(x => !/ver_como_encerrar/.test(x.url)); confere(rota + ': nada foi gravado', !g.length, g);
  } finally { await t.browser.close(); }
};
const ir = async (p, aba) => { await p.evaluate(a => { location.hash = '#/relatorios' + (a === 'opls' ? '' : '/' + a); }, aba); await espera(900); };
/** O que o relatório mostra: cada tabela (colunas e linhas, também das fechadas), cada número, botão, filtro e campo. */
const retratar = p => p.evaluate(() => {
  const t = e => (e.textContent || '').replace(/\s+/g, ' ').trim(), area = document.querySelector('[data-teste=relatorio]') || document.querySelector('.acn-main'), fora = e => e.closest('[aria-label="Relatório"]') || e.closest('.acn-tela-cab');
  return { tabelas: [...area.querySelectorAll('table')].map(x => ({ colunas: [...x.querySelectorAll('thead th')].map(t), linhas: [...x.querySelectorAll('tbody tr')].map(l => [...l.children].map(t).join(' | ')) })),
    numeros: [...area.querySelectorAll('.acn-kpi')].map(k => [...k.children].map(t).join(' = ')), botoes: [...area.querySelectorAll('button')].filter(e => !fora(e)).map(e => t(e) || e.getAttribute('aria-label')).filter(Boolean), campos: [...area.querySelectorAll('input, select')].filter(e => !fora(e)).map(e => e.type + ':' + (e.getAttribute('aria-label') || t(e.closest('.form-group')?.querySelector('label') || e)) + '=' + e.value) };
});
const retratos = async () => {
  const r = {};
  await cena('relatorios', {}, async p => {
    for (const a of IDS) { await ir(p, a); r[a] = await retratar(p); }
    await ir(p, 'comissoes'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Produção, Serralheria/.test(b.innerText.trim())).click()); await espera(1200); r['comissoes-producao'] = await retratar(p);
    await ir(p, 'recebenv'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Envios\/Entregas/.test(b.innerText.trim())).click()); await espera(400); r['recebenv-envios'] = await retratar(p);
    await ir(p, 'producao'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Agrupar/.test(b.innerText.trim())).click()); await espera(400); r['producao-junto'] = await retratar(p);
    await ir(p, 'custohora'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Mostrar$/.test(b.innerText.trim())).click()); await espera(400); r['custohora-pessoas'] = await retratar(p);
  });
  await cena('dashboard', {}, async p => { await espera(1500); r.dashboard = await retratar(p); });
  return r;
};
/* ── o que não pode ter mudado ── */
const semData = x => x.replace(/\d{2}\/\d{2}\/\d{4}(, \d{2}:\d{2}:\d{2})?/g, '#').replace(/OPs? ·/g, '·');
const retrato = async () => {
  const antes = JSON.parse(fs.readFileSync(ARQ, 'utf8')), agora = await retratos(), noDia = antes.dia === D.HOJE;   // noutro dia as contas por prazo mudam: comparam-se só as colunas, os números pelo nome, os botões e os campos
  for (const k of Object.keys(agora)) {
    const a = antes[k], n = agora[k], rot = x => x.split(' = ')[0], campo = x => x.split('=')[0];
    confere(k + ': as mesmas tabelas e colunas', JSON.stringify(a.tabelas.map(t => t.colunas)) === JSON.stringify(n.tabelas.map(t => t.colunas)), { a: a.tabelas.map(t => t.colunas), n: n.tabelas.map(t => t.colunas) });
    if (noDia) a.tabelas.forEach((t, j) => { const falta = t.linhas.map(semData).filter(l => !(n.tabelas[j]?.linhas || []).map(semData).includes(l)); confere(k + ': as mesmas linhas na tabela ' + (j + 1), !falta.length && t.linhas.length === n.tabelas[j].linhas.length, { falta, veio: n.tabelas[j]?.linhas.slice(0, 3) }); });
    const na = a.numeros.map(noDia ? x => x : rot), nn = n.numeros.map(noDia ? x => x : rot); confere(k + ': os mesmos números', na.every(x => nn.includes(x)), { falta: na.filter(x => !nn.includes(x)), veio: nn });
    const limpo = x => x.replace(/ \(\d+\)$/, ''), bn = n.botoes.map(limpo); confere(k + ': os mesmos botões', a.botoes.map(limpo).filter(x => noDia || !/^(...\/\d{4}|Ver \d)/.test(x)).every(x => bn.includes(x)), a.botoes.map(limpo).filter(x => !bn.includes(x)));
    const cn = n.campos.map(noDia ? x => x : campo); confere(k + ': os mesmos campos', a.campos.map(noDia ? x => x : campo).every(x => cn.includes(x)), { a: a.campos, n: n.campos });
  }
};
const clicar = async (p, s, t, ms = 500) => { const ok = await p.evaluate((x, q) => { const e = [...document.querySelectorAll(x)].find(b => b.getBoundingClientRect().height && (!q || (b.innerText.trim() || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').startsWith(q))); e?.click(); return !!e; }, s, t || ''); if (!ok) throw new Error('não achei ' + s + ' ' + (t || '')); await espera(ms); };
const texto = (p, s) => p.evaluate(x => [...document.querySelectorAll(x)].filter(e => e.getBoundingClientRect().height).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' ‖ '), s);
const LISTA = '[aria-label="Relatório"] button', PAINEL = '[data-teste=relatorio] ';
const navegar = () => cena('relatorios', {}, async p => {
  const nomes = () => p.evaluate(() => [...document.querySelectorAll('[aria-label="Relatório"] button')].map(b => b.innerText.trim()));
  confere('os 18 relatórios na lista', (await nomes()).length === 18, await nomes());
  confere('abre em OPs Geral', await texto(p, LISTA + '.on') === 'OPs Geral');
  await clicar(p, LISTA, 'Atrasadas', 900); confere('escolher troca o endereço', (await p.evaluate(() => location.hash)) === '#/relatorios/atrasadas'); confere('e o relatório', /OPs atrasadas/.test(await texto(p, PAINEL + 'h1')));
  await p.goBack(); await espera(900); confere('o Voltar volta ao relatório de antes', await texto(p, LISTA + '.on') === 'OPs Geral');
  await clicar(p, PAINEL + '.acn-chips button', 'Paradas'); confere('o filtro de grupo filtra', /1 OPs — Paradas/.test(await texto(p, PAINEL + '.acn-relv-conta')), await texto(p, PAINEL + '.acn-relv-conta'));
  await ir(p, 'porsetor'); await clicar(p, PAINEL + 'button.acn-kpi', 'Produção'); confere('clicar no número filtra o setor', /3 OPs — Produção/.test(await texto(p, PAINEL + '.acn-relv-conta')) && /setor=Produ/.test(await p.evaluate(() => location.hash)), await texto(p, PAINEL));
  await ir(p, 'centrocusto'); confere('os centros começam recolhidos', !(await texto(p, PAINEL + 'table'))); await clicar(p, PAINEL + 'h2 button', 'FAB-001 '); confere('abrir um centro mostra os lançamentos', /PC-09401.*Luz inventada.*TOTAL/.test(await texto(p, PAINEL + 'table')), await texto(p, PAINEL + 'table'));
  await ir(p, 'devolucoes'); await clicar(p, PAINEL + 'td button', 'Ver 2'); confere('as últimas devoluções do veículo', /motivo inventado 1/.test(await texto(p, PAINEL)), await texto(p, PAINEL));
  await ir(p, 'atrasadas'); await clicar(p, PAINEL + '.acn-relv-op', 'D0912', 2500); confere('o número abre a janela da OP', /op\/D0912\.2612/i.test(await p.evaluate(() => location.hash)) && /D0912/.test(await texto(p, '.acn-vn-janela h1, .acn-vn-janela')), await p.evaluate(() => location.hash));
});
/** 27/12/2026: sem as OPs para dividir o lote, a comissão do vendedor sairia pelo valor do lote inteiro; e a exceção deixava a tela em "Carregando". */
const comissoesLote = () => cena('relatorios/comissoes', { antes: b => { const ler = b.ler; b.ler = (u, ...r) => (/\/oples\?/.test(u) && /fluxo_entrega/.test(u) ? { status: 500, body: { message: 'falhou de propósito' } } : ler(u, ...r)); } }, async p => {
  const t = await texto(p, PAINEL); confere('vendedores sem o divisor do lote: avisa, sem valor e sem ficar carregando', /dividir o valor dos lotes.*falhou de propósito/.test(t) && !/Carregando|R\$/.test(t), t.slice(0, 400));
});
/** 27/12/2026: o tipo de negócio não lido usava o percentual geral sem avisar; e o mês que chegava atrasado aparecia com o nome do outro. */
const comissoesTipo = () => cena('relatorios/comissoes', { antes: b => { b.falha.crm_oportunidades_basico = true; b.T?.oples?.forEach(o => { o.crm_oportunidade_id ||= o.id; }); } }, async p => {
  const t = await texto(p, PAINEL); confere('vendedores sem o tipo de negócio: avisa e não mostra valor', /tipo de negócio dos cards/.test(t) && !/R\$/.test(t), t.slice(0, 400));
});
const comissoesMes = () => cena('relatorios/comissoes', { antes: b => { const ler = b.ler; b.ler = (u, ...r) => { const x = ler(u, ...r); return /\/oples\?/.test(u) && /data_emissao_nf=gte\.2026-01/.test(decodeURIComponent(u)) ? new Promise(ok => setTimeout(() => ok({ ...x, body: [{ id: 'velha', opl: 'A1111.2601', cliente_nome: 'CLIENTE DO MÊS ERRADO', data_emissao_nf: '2026-01-10T12:00:00Z' }] }), 2500)) : x; }; } }, async p => {
  const mes = v => p.evaluate(y => { const i = document.querySelector('[data-teste=relatorio] input[type=month]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, y); i.dispatchEvent(new Event('input', { bubbles: true })); }, v), atual = await p.$eval('[data-teste=relatorio] input[type=month]', i => i.value), certo = await texto(p, PAINEL);
  await mes('2026-01'); await espera(300); await mes(atual); await espera(4000); const t = await texto(p, PAINEL); confere('trocar de mês depressa: o mês atrasado não entra', !/MÊS ERRADO|A1111/.test(t) && t === certo, t.slice(0, 400));
});
const comissoes = () => cena('relatorios/comissoes', {}, async (p, b) => {
  await clicar(p, PAINEL + 'button', 'Produção, Serralheria', 1200); confere('a produção mostra quem aprovou', /Aprovado por Rita do RH/.test(await texto(p, PAINEL)));
  await clicar(p, PAINEL + 'button', 'A Faturar', 1200); confere('a faturar: só o que não tem nota', /ainda sem NF|valores estimados/.test(await texto(p, PAINEL))); await p.select(PAINEL + 'select', 'adaptacao'); await espera(900); confere('a origem filtra', /só OPs \(transformação/.test(await texto(p, PAINEL)));
  await p.evaluate(() => { const i = document.querySelector('[data-teste=relatorio] input[type=month]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); }); await espera(700); confere('apagar o mês não derruba a tela', /Comissões/.test(await texto(p, PAINEL + 'h1')));
  await ir(p, 'markup'); await clicar(p, PAINEL + 'button', 'Licitações', 900); confere('markup: o funil filtra', /Olga Operadora/.test(await texto(p, PAINEL)) && !/Vera/.test(await texto(p, PAINEL)), await texto(p, PAINEL)); await clicar(p, PAINEL + 'button', 'Todos', 900); confere('markup: Todos os meses', /mes=todos/.test(await p.evaluate(() => location.hash)));
});
// 27/12/2026: quem não vê as comissões do RH, quem não vê valores, e a OP que já está em outra comissão
const PRODUCAO = p => clicar(p, PAINEL + 'button', 'Produção, Serralheria', 1200), botaoPdf = p => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => /^Emitir documento/.test(x.innerText.trim())); return e && { travado: e.disabled, dica: e.title }; }, PAINEL + 'button');
const comissoesAcesso = async () => {
  await cena('relatorios/comissoes', { usuario: { perfil: 'Produção', abas_permitidas: ['relatorios'], permissoes_rh: [] }, antes: b => { b.T.rh_comissoes_fechamento = []; } }, async p => {
    await PRODUCAO(p); confere('sem acesso às aprovadas: diz que não mostra', /não mostra as comissões aprovadas no RH/.test(await texto(p, PAINEL)) && /R\$/.test(await texto(p, PAINEL)) && !(await botaoPdf(p)).travado, await texto(p, PAINEL));
    await clicar(p, PAINEL + 'button', 'A Faturar', 1200); confere('a faturar: ali ninguém é aprovado, sem aviso', !/não mostra as comissões/.test(await texto(p, PAINEL)));
  });
  await cena('relatorios/comissoes', { usuario: { ver_valores: false }, antes: b => { b.T.oples_valores = []; } }, async p => {
    const v = await texto(p, PAINEL); confere('sem ver valores: avisa, mostra *** e trava o documento', /não tem "Ver valores"/.test(v) && /\*\*\*/.test(v) && !/R\$ ?[\d]/.test(v) && /D0918/.test(v) && (await botaoPdf(p)).travado, [v, await botaoPdf(p)]);
    await PRODUCAO(p); const q = await texto(p, PAINEL); confere('sem ver valores, na produção: igual', /\*\*\*/.test(q) && !/R\$ ?[\d]/.test(q.replace(/sai R\$ 0,00/g, '')) && /D0917/.test(q) && (await botaoPdf(p)).travado && !/a conta de hoje dá outro/.test(q), q);
    const l = await p.evaluate(s => [...document.querySelectorAll(s)].filter(e => /D0917/.test(e.textContent)).map(e => [...e.children].slice(7).map(c => c.textContent.trim()).join()), PAINEL + '.acn-com-tec tbody tr'); confere('sem ver valores: as quatro colunas de dinheiro com ***', l.length > 0 && l.every(x => x === '***,***,***,***'), l);
  });
  await cena('relatorios/comissoes', { antes: b => { b.T.rh_comissoes_fechamento.push({ id: 'f2', tecnico_id: b.T.rh_funcionarios[4].id, tecnico_nome: 'Lia Sem Custo', status: 'aprovado', aprovado_por: 'Rita do RH', mes: 1, ano: 2020, detalhes: [{ id: b.T.oples.find(o => /D0918/.test(o.opl)).id }] }, { ...b.T.rh_comissoes_fechamento[0], id: 'f3', tecnico_id: b.T.rh_funcionarios[3].id, tecnico_nome: 'Otto Terceiro', total_comissao: 321 }); } }, async p => {
    await PRODUCAO(p); const c = await p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ')), PAINEL + '.acn-com-tec'); confere('o relatório avisa a comissão em dobro, só em quem repete', c.filter(x => /Comissão em dobro: D0918\.2612 já entrou na comissão de Lia Sem Custo aprovada em Jan\/2020/.test(x)).length === 1, c);
    const c0 = (await texto(p, PAINEL)).replace(/\u00a0/g, ' '); confere('o relatório diz quem foi aprovado e sumiu do mês', /sem nenhuma OP ou OS no mês: Otto Terceiro \(R\$ 321,00\)/.test(c0), c0.slice(0, 600));
    confere('com acesso e com valores: nada mudou', /Aprovado por Rita do RH/.test(c.join()) && !/não mostra as comissões|\*\*\*/.test(await texto(p, PAINEL)) && !(await botaoPdf(p)).travado);
  });
};
const permissao = () => cena('relatorios', { usuario: { perfil: 'Produção', abas_permitidas: ['relatorios'], pode_ver_valores: false, permissoes_rh: [] } }, async p => {
  const l = await texto(p, LISTA); confere('quem não pode não vê Markup nem Custo da mão de obra', !/Markup|Custo da mão/.test(l) && /Comissões/.test(l), l);
  await ir(p, 'custohora'); confere('nem pelo endereço', !/Custo da mão/.test(await texto(p, PAINEL + 'h1')), await texto(p, PAINEL + 'h1'));
});
const FALHAS = { opls: 'oples', servico: 'sac_ordens_servico', finalizadas: 'oples', porsetor: 'oples', atrasadas: 'oples', paradas: 'oples', producao: 'oples', area: 'demandas_setoriais', avulsas: 'demandas_setoriais', recebenv: 'pcp_pedidos_compra', centrocusto: 'centro_custo_despesas', markup: 'cotacoes_precos_vinculos', comissoes: 'oples', cargapcp: 'oples', bomcerta: 'oples', devolucoes: 'op_devolucoes', custohora: 'rh_funcionarios' };
const falhas = () => cena('relatorios/dossie', { usuario: {} }, async (p, b) => {
  for (const [aba, tab] of Object.entries(FALHAS)) {
    b.falha[tab] = true; await ir(p, aba); const t = await texto(p, PAINEL);
    confere(aba + ': a leitura recusada é dita', /Não (foi possível|consegui)/.test(t) && !/Nenhum[ao]? (OP|demanda|dado|envio|recebimento|cotação|compra)/.test(t), t.slice(0, 500));
    b.falha[tab] = false; const tentar = await p.$(PAINEL + '.acn-faixa button'); if (tentar) { await tentar.click(); await espera(900); confere(aba + ': tentar de novo lê', !/Não foi possível/.test(await texto(p, PAINEL)), await texto(p, PAINEL)); }
  }
});
const dashboard = () => cena('dashboard', {}, async (p, b) => {
  await espera(1200); confere('o gráfico foi desenhado', await p.evaluate(() => { const c = document.querySelector('canvas'); return c.height > 100 && [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data].some(Boolean); }));
  confere('Telecom conta a disputa vencida', /Disputa vencida 1/.test(await texto(p, '.acn-kpi')), await texto(p, '.acn-kpi'));
  const cor = () => p.evaluate(() => { const c = document.querySelector('canvas'); return c.toDataURL().length + c.toDataURL().slice(-200); }), claro = await cor(); await p.evaluate(() => document.body.classList.add('dark')); await espera(1500); confere('trocar para o escuro redesenha o gráfico', await cor() !== claro); await p.evaluate(() => document.body.classList.remove('dark')); await espera(500);
  const n = b.pedidos.length; await clicar(p, 'button', 'Atualizar', 1500); confere('Atualizar relê tudo', b.pedidos.length >= n + 8, b.pedidos.length - n);
  b.falha.demandas_setoriais = true; await clicar(p, 'button', 'Atualizar', 1500); confere('a leitura recusada é dita', /Não foi possível ler: Compras, Chicotes/.test(await texto(p, '.acn-faixa')), await texto(p, '.acn-faixa'));
  await clicar(p, 'button', 'Ver o relatório', 1500); confere('leva à BOM certa', (await p.evaluate(() => location.hash)) === '#/relatorios/bomcerta');
});
const TAM = { pc: { largura: 1440 }, note: { largura: 1280, altura: 720, escuro: true }, meia: { largura: 960 }, tabdeitado: { largura: 1180, altura: 820, toque: true, escuro: true }, tablet: { largura: 820, altura: 1180, toque: true }, celular: { largura: 390, altura: 844, toque: true, escuro: true }, pequeno: { largura: 360, altura: 640, toque: true } };
const layout = {};
for (const [n, o] of Object.entries(TAM)) layout['layout-' + n] = () => cena('relatorios', o, async p => {
  const m = async (parte, raiz = '.acn-relv') => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '-' + parte + '.png') }); const r = await medir(p, raiz); confere('layout ' + n + ' ' + parte, !r.length, r); };
  for (const a of IDS) { await ir(p, a); await p.evaluate(() => document.querySelectorAll('[data-teste=relatorio] h2 button[aria-expanded=false]').forEach(b => b.click())); await espera(250); await m(a); }
  await ir(p, 'comissoes'); await clicar(p, PAINEL + 'button', 'Produção, Serralheria', 900); await m('comissoes-producao'); await ir(p, 'dossie'); await m('dossie');
  if (o.largura < 900) { confere('a lista fica atrás do botão ' + n, !(await texto(p, LISTA))); await clicar(p, '.acn-relv-trocar'); await m('lista'); await clicar(p, LISTA, 'Paradas', 900); confere('escolher fecha a lista ' + n, !(await texto(p, LISTA)) && /paradas/.test(await texto(p, PAINEL + 'h1'))); }
  await p.evaluate(() => { location.hash = '#/dashboard'; }); await espera(1800); await m('dashboard');
});
(async () => {
  if (RETRATO) { fs.writeFileSync(ARQ, JSON.stringify({ dia: D.HOJE, ...(await retratos()) }, null, 1)); console.log('retrato gravado', erros); return; }
  const partes = { retrato, navegar, comissoes, 'comissoes-lote': comissoesLote, 'comissoes-tipo': comissoesTipo, 'comissoes-mes': comissoesMes, 'comissoes-acesso': comissoesAcesso, permissao, falhas, dashboard, ...layout }, fila = Object.entries(partes).filter(([n]) => !process.env.SO || process.env.SO.split(',').some(s => n === s || n.startsWith(s + '-')));
  await Promise.all(Array.from({ length: +process.env.JUNTOS || 4 }, async () => { for (let x; (x = fila.shift());) try { await x[1](); } catch (e) { erros.push(x[0] + ' parou: ' + e.message); } }));
  for (const e of erros) console.log('FALHA', e); console.log(certos + ' conferências certas, ' + erros.length + ' falha(s)'); process.exit(erros.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
