// Teste de NAVEGADOR do Financeiro › Por empresa (25/12/2026). OPs, OS, contas e despesas INVENTADAS; a tela só lê.
// Rodar da raiz, com o servidor desta pasta de pé:  SEM_BANCO=1 BASE=http://localhost:5188/ACN/ NODE_PATH=<puppeteer-core> node ferramentas/teste_fiscal/teste_visao_por_empresa_tela.cjs
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

// o mês de hoje (m0) e o anterior (m1), para o teste valer em qualquer mês
const mes = (atras) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - atras); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const m0 = mes(0), m1 = mes(1);
const op = (id, o) => ({ id, opl: 'A' + id, status_geral: 'Faturado', tipo_projeto: 'Sinalização', fluxo_entrega: null, faturamento_empresa: 'ACN', data_emissao_nf: `${m0}-10T12:00:00Z`, cliente_documento: null, ...o });
const OPS = [
  op('1', {}), op('2', { faturamento_empresa: 'Detech' }),
  op('31', { opl: 'A3/01', data_emissao_nf: `${m1}-15T12:00:00Z` }), op('32', { opl: 'A3/02', data_emissao_nf: `${m1}-15T12:00:00Z` }),
  op('4', { data_emissao_nf: null, status_geral: 'Aguardando Almox' }), op('5', { tipo_projeto: 'Garantia' }),
];
const VALORES = { 1: 1000, 2: 500, 31: 800, 32: 800, 4: 9999, 5: 0 };
const tit = (n, o) => ({ id: 't' + n, numero: 'TP-9000' + n, origem: 'nota_parcela', empresa: 'ACN', situacao: 'aberto', emissao_dia: `${m0}-05`, vencimento: '2027-03-10', valor: 200, antes_do_inicio: false, entre_empresas: false, credor_nome: 'FORNECEDOR INVENTADO', chave: 'K' + n, pedidos: [], ...o });
const TITULOS = [tit(1, {}), tit(2, { origem: 'terceiro', empresa: 'DETECH', valor: 50 }), tit(3, { situacao: 'cancelado', valor: 999 }), tit(4, { emissao_dia: `${m1}-20`, valor: 70, antes_do_inicio: true })];
const DESPESAS = [
  { valor: 30, competencia: null, data: `${m0}-02`, empresa: null, titulo_id: null, parcelado: false },
  { valor: 500, competencia: null, data: `${m0}-02`, empresa: 'ACN', titulo_id: 't9', parcelado: false },
];
const OS = [{ status: 'Entregue', empresa: 'DETECH', valor_total: 100, data_faturamento: `${m0}-12`, cpf_cnpj: null, cnpj_faturamento: null }];

// o aluguel de rádios (27/12/2026): o mês é o que o rádio esteve alugado (m1), mesmo lançado em m0; o cancelado fica de fora e o entre as duas fica fora da soma
const ALUGUEL = [
  { id: 'r1', empresa: 'ACN', valor: 150, situacao: 'aberto', entre_empresas: false, emissao_dia: `${m0}-01` },
  { id: 'r2', empresa: 'ACN', valor: 999, situacao: 'cancelado', entre_empresas: false, emissao_dia: `${m0}-01` },
  { id: 'r3', empresa: 'DETECH', valor: 40, situacao: 'recebido', entre_empresas: true, emissao_dia: `${m0}-01` },
];
const COBRANCAS = ALUGUEL.map(a => ({ id: 'k' + a.id, receber_id: a.id, contrato_id: 'c', contrato: 'LC-0001', competencia: `${m1}-01`, valor: a.valor, valor_de_hoje: a.valor, conferir: false, detalhe: { dias_no_mes: 30, radios: [], precos: [] } }));
let modo = 'ok';
const certo = (body) => ({ status: 200, body });
const simular = (url) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* segue com o endereço como veio */ }
  if (/rpc\/financeiro_titulos_ler/.test(u)) return certo({ titulos: TITULOS, hoje: `${m0}-25`, inicio: '2026-12-01', eu: {} });
  if (/\/rest\/v1\/oples\?.*faturamento_empresa/.test(u)) return certo(OPS);
  if (/\/rest\/v1\/oples_valores/.test(u)) { const ids = (/op_id=in\.\(([^)]*)\)/.exec(u)?.[1] || '').split(',').map(x => x.replace(/"/g, '')); return certo(ids.filter(i => i in VALORES).map(i => ({ op_id: i, valor_total: VALORES[i], valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null, frete_cobrado: null }))); }
  if (/\/rest\/v1\/sac_ordens_servico\?.*data_faturamento=not\.is\.null/.test(u)) return certo(OS);
  if (/\/rest\/v1\/centro_custo_despesas\?.*parcelado/.test(u)) return modo === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : certo(DESPESAS);
  if (/\/rest\/v1\/financeiro_receber\?.*origem=eq\.locacao/.test(u)) return certo(ALUGUEL);
  if (/rpc\/locacao_financeiro_ler/.test(u)) return certo({ cobrancas: COBRANCAS, pendencias: [] });
  if (/\/rest\/v1\/fiscal_emitentes/.test(u)) return certo([{ codigo: 'ACN', cnpj: '11111111000111' }, { codigo: 'DETECH', cnpj: '22222222000122' }]);
  return null;
};

const pronto = async (page) => { await page.waitForFunction(() => !!document.querySelector('[data-visao-por-empresa]') && !/Lendo o faturamento/.test(document.body.innerText), { timeout: 30000 }); await espera(900); };
const abrirEm = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await pronto(page); };
const limpo = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const celulas = async (page, m) => (await page.evaluate((mm) => [...(document.querySelector(`tr[data-mes-vpe="${mm}"]`)?.cells || [])].slice(1).map(c => c.innerText), m)).map(limpo);
const kpi = async (page, k) => limpo(await page.evaluate((c) => document.querySelector(`[data-kpi-vpe="${c}"] .val`)?.innerText, k));

(async () => {
  const ctx = await abrir({ simular });
  const { page, falhasDePagina } = ctx;
  try {
    await abrirEm(page, '#/financeiro/por-empresa');
    confere('S1: a aba aparece e abre pelo endereço', await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].some(x => x.innerText.includes('Por empresa') && x.getAttribute('aria-selected') === 'true')));
    const c0 = await celulas(page, m0);
    confere('S1: mês de hoje: faturamento ACN 1.000, DETECH 600 (OP + OS), total 1.600; gastos 200, 50, sem empresa 30, total 280',
      JSON.stringify(c0) === JSON.stringify(['R$ 1.000,00', 'R$ 600,00', 'R$ 1.600,00', 'R$ 200,00', 'R$ 50,00', 'R$ 30,00', 'R$ 280,00']), JSON.stringify(c0));
    const c1 = await celulas(page, m1);
    confere('S1: mês anterior: o lote conta uma vez (800), o aluguel soma (150) e o gasto é o título de antes do início (70)', c1[0] === 'R$ 950,00' && c1[2] === 'R$ 950,00' && c1[3] === 'R$ 70,00', JSON.stringify(c1));
    await page.evaluate((m) => document.querySelector(`tr[data-mes-vpe="${m}"] button.acn-vpe-abrir`).click(), m1); await espera(400);
    const loc = limpo(await page.evaluate(() => document.querySelector('tr[data-origem-vpe="locacao"]')?.innerText));
    confere('S1: a locação aparece em linha própria no mês alugado, sem a cancelada', /^Locação de rádios/.test(loc) && /150,00/.test(loc) && !/999/.test(loc), loc);
    confere('S1: o aluguel entre as duas fica fora da soma, com aviso', /entre a ACN e a DETECH: faturamento R\$\s?40,00/.test(limpo(await page.evaluate(() => document.body.innerText))));
    await page.evaluate((m) => document.querySelector(`tr[data-mes-vpe="${m}"] button.acn-vpe-abrir`).click(), m1); await espera(400);
    confere('S1: os números do alto', (await kpi(page, 'faturado')) === 'R$ 1.600,00' && (await kpi(page, 'gasto')) === 'R$ 280,00' && (await kpi(page, 'aberto')) === 'R$ 250,00', [await kpi(page, 'faturado'), await kpi(page, 'gasto'), await kpi(page, 'aberto')].join(' | '));

    await page.evaluate((m) => document.querySelector(`tr[data-mes-vpe="${m}"] button.acn-vpe-abrir`).click(), m0); await espera(400);
    const origens = await page.evaluate(() => [...document.querySelectorAll('tr[data-origem-vpe]')].map(x => x.getAttribute('data-origem-vpe') + ':' + x.innerText.replace(/\s+/g, ' ')));
    confere('S2: abre o mês por origem, sem a conta cancelada nem a despesa que já é conta', origens.map(x => x.split(':')[0]).join() === 'op,os,nota,terceiro,centro' && /30,00/.test(origens[4]) && !/999|500,00 R\$ 500/.test(origens.join()), origens.join(' || '));

    await page.evaluate(() => [...document.querySelectorAll('.acn-vpe button')].find(b => b.innerText.trim() === 'DETECH')?.click()); await espera(600);
    const d = await celulas(page, m0);
    confere('S3: só a DETECH: faturamento 600 e gastos 50, e o filtro vai para o endereço', JSON.stringify(d) === JSON.stringify(['R$ 600,00', 'R$ 50,00']) && /empresa=DETECH/.test(await page.evaluate(() => location.hash)), JSON.stringify(d));
    await abrirEm(page, '#/financeiro/por-empresa?empresa=ACN');
    const a = await celulas(page, m0);
    confere('S4: o link com a empresa abre filtrado', JSON.stringify(a) === JSON.stringify(['R$ 1.000,00', 'R$ 200,00']) && (await kpi(page, 'aberto')) === 'R$ 200,00', JSON.stringify(a));

    modo = 'erro';
    await abrirEm(page, '#/financeiro/por-empresa');
    const t = limpo(await page.evaluate(() => document.querySelector('[data-visao-por-empresa]').innerText));
    confere('S5: leitura que falha é vermelha e não mostra número nenhum', /Não foi possível montar a visão \(não foi possível ler as despesas/.test(t) && (await kpi(page, 'faturado')) === '—' && (await page.evaluate(() => document.querySelectorAll('tr[data-mes-vpe]').length)) === 0, t.slice(0, 200));
    modo = 'ok';

    for (const [largura, toque] of [[1366, false], [820, false], [390, true]]) {
      await page.setViewport({ width: largura, height: 850, isMobile: toque, hasTouch: toque });
      await abrirEm(page, '#/financeiro/por-empresa');
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      confere(`S6: a ${largura}px a página não rola para o lado`, sobra <= 1, String(sobra));
      if (process.env.FOTOS) {
        await page.evaluate((m) => document.querySelector(`tr[data-mes-vpe="${m}"] button.acn-vpe-abrir`)?.click(), m0); await espera(400);
        await page.screenshot({ path: `${process.env.FOTOS}/porempresa-${largura}.png` });
      }
    }
    confere('Sem erro de tela durante o teste', falhasDePagina.length === 0, falhasDePagina.join(' | ').slice(0, 300));
  } catch (e) {
    falhas++; console.log('FALHOU com erro: ' + e.stack);
  } finally {
    await ctx.browser.close();
  }

  // quem não vê valores não tem a aba, e o endereço não a abre
  const sem = await abrir({ simular, usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: false } });
  try {
    await sem.page.goto(BASE + '#/financeiro/por-empresa', { waitUntil: 'domcontentloaded' }); await sem.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(sem.page); await espera(2500);
    const r = await sem.page.evaluate(() => ({ aba: [...document.querySelectorAll('[role=tab]')].some(x => x.innerText.includes('Por empresa')), tela: !!document.querySelector('[data-visao-por-empresa]'), hash: location.hash }));
    confere('S7: sem "Ver valores" não há aba nem números, mesmo pelo endereço', !r.aba && !r.tela, JSON.stringify(r));
  } catch (e) {
    falhas++; console.log('FALHOU com erro: ' + e.stack);
  } finally {
    console.log(`\n${ok} conferências certas, ${falhas} falharam.`);
    await sem.browser.close();
    process.exit(falhas ? 1 : 0);
  }
})();
