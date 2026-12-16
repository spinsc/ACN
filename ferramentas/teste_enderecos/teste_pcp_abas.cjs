// O PCP em abas (item 1.8 do PLANO_PCP, D14, 16/12/2026), com dados INVENTADOS (SEM_BANCO=1: nenhuma leitura vai ao banco; toda gravação barrada):
// 1) as cinco abas e o número de cada uma; 2) cada bloco na sua aba, com endereço, F5 e Voltar; 3) o bloco da Serralheria só com a liberação parcial;
// 4) a triagem sem o que não passa pelo PCP, e o filtro "Acompanhando" (lista só baixada ao abrir); 5) "Nova demanda para esta OP" leva à aba Demandas;
// 6) a leitura das demandas da Serralheria que falha avisa e não mistura.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_abas.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const dois = (n) => String(n).padStart(2, '0');
const dia = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const carimbo = (k) => { const d = new Date(); d.setDate(d.getDate() + k); d.setHours(8, 0, 0, 0); return d.toISOString(); };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null, status_bom: null, bom_itens: [],
  frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }], almox_horas_na_fila: 0, modelo: 'ZZ MODELO', chassi: null, placa: null, pausa_comercial_em: null, veiculo_id: 'v1',
  data_chegada_veiculo: null, veiculo_chegou_em: null, data_entrada: carimbo(-3), data_chegada_pcp: carimbo(-3), data_prevista_entrega: dia(10), serralheria_status: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });

const OP_CONF = op(31);
const OP_ENVIO = op(32, { tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', veiculo_id: null, status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', status_bom: 'BOM Liberado' });
const OP_RADIO = op(33, { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: null, status_geral: 'Aguardando Almox', data_chegada_pcp: null });
const OP_FALTA = op(34, { status_geral: 'Aguardando Almox', status_almox: 'Falta de Material', obs_almox: 'ZZ falta o conector' });
const OP_PARCIAL = op(35, { serralheria_status: 'Concluido' });
const OP_DA_PRODUCAO = op(36, { serralheria_status: 'Pendente', fluxo_entrega: 'fabricacao_serralheria_envio', status_geral: 'Em Produção' });
const LIBERADAS = [
  op(41, { opl: 'ZZ41/1', status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: carimbo(-6), data_prevista_entrega: dia(5), data_chegada_veiculo: dia(2) }),
  op(42, { opl: 'ZZ41/2', status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: carimbo(-5), veiculo_chegou_em: carimbo(-1) }),
  op(43, { status_geral: 'Aguardando Embalagem', fluxo_entrega: 'envio_material', data_liberacao_pcp: carimbo(-2) }),
];
const TRIAGEM = [OP_CONF, OP_ENVIO, OP_RADIO];

let demandaDaSerralheriaFalha = false;
const leituras = [];
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/status_geral=in\./.test(url) && /Aguardando Inicio Producao/.test(url)) {
      leituras.push({ metodo: r.method(), url });
      if (r.method() === 'HEAD') return { headers: { 'content-range': '0-2/3' } };
      return { body: LIBERADAS };
    }
    if (/serralheria_status=in\./.test(url)) return { body: [OP_PARCIAL, OP_DA_PRODUCAO] };
    if (/status_almox=in\./.test(url)) return { body: [OP_FALTA] };
    if (/status_geral=in\./.test(url) && /select=\*/.test(url)) return { body: TRIAGEM };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(url) && /liberacao_parcial_bom/.test(url)) {
    return demandaDaSerralheriaFalha ? { status: 400, body: { message: 'ZZ leitura recusada', code: '42501' } } : { body: [{ numero_opl: OP_PARCIAL.opl }] };
  }
  if (/\/rest\/v1\/almoxarifado_solicitacoes_reposicao\?/.test(url)) return { body: [{ id: uuid(901), item_id: uuid(902), item_nome: 'ZZ REPOSICAO', quantidade: 5, status: 'Aguardando Liberação PCP', criado_por_nome: 'ZZ', criado_em: carimbo(-1) }] };
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => (/\/rest\/v1\//.test(url) ? { status: metodo === 'POST' ? 201 : 200, body: [] } : null);

const abas = (page) => page.evaluate(() => [...document.querySelector('.acn-main [role="tablist"]').querySelectorAll('[role="tab"]')].map((b) => ({ rotulo: b.querySelector('span').innerText.trim(), n: b.querySelector('em')?.innerText.trim() ?? null, on: b.getAttribute('aria-selected') === 'true' })));
const clicarAba = (page, rotulo) => page.evaluate((r) => { [...document.querySelector('.acn-main [role="tablist"]').querySelectorAll('[role="tab"]')].find((b) => b.querySelector('span').innerText.trim() === r).click(); }, rotulo);
const visivel = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);
const texto = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText || '', sel);
const linhasDaTriagem = (page) => page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].map((tr) => (tr.querySelector('td')?.innerText || '').split('\n')[0].trim()));
const hash = (page) => page.evaluate(() => location.hash);

async function abrirNoPcp(sufixo) {
  const amb = await abrir({ simular, escritaSimulada, largura: 1500 });
  await amb.page.goto(BASE + '#/pcp' + (sufixo || ''), { waitUntil: 'domcontentloaded' });
  await esperarSistema(amb.page);
  await amb.page.waitForFunction(() => document.querySelector('.acn-main [role="tablist"] em'), { timeout: 30000 });
  await espera(1500);
  return amb;
}

(async () => {
  console.log('\n1) as abas, os números e a triagem');
  {
    const { browser, page, gravacoes, falhasDePagina } = await abrirNoPcp('');
    const a = await abas(page);
    confere('cinco abas, na ordem', JSON.stringify(a.map((x) => x.rotulo)) === JSON.stringify(['Triagem', 'Falta e pendências', 'Reposição e Serralheria', 'Envio direto', 'Demandas']), a);
    confere('a Triagem abre por padrão', a[0].on, a);
    confere('o número de cada aba é o que pede o PCP (Triagem 2, Falta 1, Reposição 1 + Serralheria 1, Envio 1, Demandas sem número)', JSON.stringify(a.map((x) => x.n)) === JSON.stringify(['2', '1', '2', '1', null]), a);
    const l = await linhasDaTriagem(page);
    confere('o Rádio que não passa pelo PCP saiu da triagem', !l.includes(OP_RADIO.opl) && l.includes(OP_CONF.opl) && l.includes(OP_ENVIO.opl), l);
    confere('os blocos das outras abas não aparecem na Triagem', !(await visivel(page, '#pcp-bloco-falta')) && !(await visivel(page, '#pcp-bloco-reposicao')) && !(await visivel(page, '#pcp-bloco-serralheria')) && !(await visivel(page, '#pcp-bloco-envio')));
    confere('a faixa "O que pede o PCP agora" saiu', !/O que pede o PCP agora/.test(await page.evaluate(() => document.body.innerText)));
    confere('a lista das liberadas NÃO é baixada sem abrir o filtro (só a contagem)', leituras.length > 0 && leituras.every((x) => x.metodo === 'HEAD'), leituras.map((x) => x.metodo));
    await page.screenshot({ path: path.join(FOTOS, 'pcp_abas_1.png') });

    console.log('\n2) cada bloco na sua aba, com endereço');
    await clicarAba(page, 'Falta e pendências'); await espera(400);
    confere('Falta e pendências: o bloco aparece e o endereço muda', (await visivel(page, '#pcp-bloco-falta')) && !(await visivel(page, '#pcp-bloco-triagem')) && (await hash(page)) === '#/pcp/pendencias', await hash(page));
    confere('o bloco abre aberto (não nasce recolhido)', !(await page.evaluate(() => document.querySelector('#pcp-bloco-falta').classList.contains('sec-collapsed'))));
    await clicarAba(page, 'Reposição e Serralheria'); await espera(400);
    confere('Reposição e Serralheria: os dois blocos', (await visivel(page, '#pcp-bloco-reposicao')) && (await visivel(page, '#pcp-bloco-serralheria')) && (await hash(page)) === '#/pcp/reposicao', await hash(page));
    const serr = await texto(page, '#pcp-bloco-serralheria');
    confere('3) a Serralheria só com a liberação parcial (a da fabricação da Produção fica de fora)', serr.includes(OP_PARCIAL.opl) && !serr.includes(OP_DA_PRODUCAO.opl), serr);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_abas_2.png') });
    await clicarAba(page, 'Envio direto'); await espera(400);
    const envio = await texto(page, '#pcp-bloco-envio');
    confere('Envio direto: a de embalar e a do Telecom', (await visivel(page, '#pcp-bloco-envio')) && envio.includes(OP_ENVIO.opl) && envio.includes(OP_RADIO.opl) && (await hash(page)) === '#/pcp/envio', envio);
    await page.goBack(); await espera(700);
    confere('o Voltar volta à aba de antes', (await hash(page)) === '#/pcp/reposicao' && (await visivel(page, '#pcp-bloco-serralheria')), await hash(page));
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-serralheria'), { timeout: 30000 }); await espera(1200);
    confere('o F5 fica na mesma aba', (await visivel(page, '#pcp-bloco-serralheria')) && (await abas(page))[2].on, await abas(page));

    console.log('\n4) Acompanhando');
    await clicarAba(page, 'Triagem'); await espera(500);
    leituras.length = 0;
    const chip = await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).find((t) => t.startsWith('Acompanhando')));
    confere('o filtro com a contagem (3 liberadas + 1 direto ao Telecom)', chip === 'Acompanhando 4', chip);
    await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button')].find((b) => b.innerText.trim().startsWith('Acompanhando')).click());
    await page.waitForFunction(() => document.querySelector('[data-teste="acompanhando-liberadas"]'), { timeout: 15000 }); await espera(500);
    confere('o endereço leva o filtro', /#\/pcp\?fila=acompanhando/.test(await hash(page)), await hash(page));
    confere('a lista foi baixada agora', leituras.some((x) => x.metodo === 'GET'), leituras.map((x) => x.metodo));
    const lib = await page.evaluate(() => [...document.querySelectorAll('[data-teste="acompanhando-liberadas"] tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ')));
    confere('o lote numa linha só, com 2 unidades, o que falta, o carro e há quanto tempo', lib.length === 2 && /ZZ41/.test(lib[0]) && /2 unidades/.test(lib[0]) && /2 sem iniciar na Adaptação/.test(lib[0]) && /1 de 2 carros aqui/.test(lib[0]) && /6 dias/.test(lib[0]), lib);
    confere('a de embalar', /ZZ43/.test(lib[1]) && /1 sem embalar/.test(lib[1]), lib);
    const dir = await texto(page, '[data-teste="acompanhando-diretas"]');
    confere('o Rádio direto, "sem passar pelo PCP"', dir.includes(OP_RADIO.opl) && /sem passar pelo PCP/.test(dir), dir);
    await page.screenshot({ path: path.join(FOTOS, 'pcp_abas_3.png'), fullPage: false });
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('[data-teste="acompanhando-liberadas"]'), { timeout: 30000 }); await espera(800);
    confere('o F5 fica no filtro', /#\/pcp\?fila=acompanhando/.test(await hash(page)), await hash(page));

    console.log('\n5) "Nova demanda para esta OP" leva à aba Demandas');
    await page.evaluate(() => [...document.querySelectorAll('#pcp-bloco-triagem .acn-filtros button')].find((b) => b.innerText.trim().startsWith('Todas')).click()); await espera(500);
    await page.evaluate((n) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.split('\n')[0].trim() === n); [...tr.querySelectorAll('button')].pop().click(); }, OP_CONF.opl);
    await espera(500);
    await page.evaluate(() => [...document.querySelectorAll('button, [role="menuitem"]')].find((b) => b.innerText.trim() === 'Nova demanda para esta OP').click());
    await espera(1500);
    const janela = await page.evaluate(() => { const e = document.querySelector('.acn-dav-nova-1'); return e && e.getClientRects().length ? e.innerText : ''; });
    confere('foi para a aba Demandas com a janela da Nova Demanda à vista, já ligada à OP', (await hash(page)) === '#/pcp/demandas' && janela.includes(OP_CONF.opl), { hash: await hash(page), janela: janela.slice(0, 200) });

    confere('nada gravado além da rotina do login', gravacoes.filter((g) => !/ver_como_encerrar/.test(g.url)).length === 0, gravacoes.map((g) => g.url));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }

  console.log('\n6) a leitura das demandas da Serralheria recusada');
  {
    demandaDaSerralheriaFalha = true;
    const { browser, page, falhasDePagina } = await abrirNoPcp('/reposicao');
    const corpo = await page.evaluate(() => document.body.innerText);
    confere('avisa em vermelho que não leu tudo', /Não foi possível ler tudo do PCP/.test(corpo), corpo.slice(0, 400));
    confere('não mostra a Serralheria sem saber qual é parcial', !corpo.includes(OP_DA_PRODUCAO.opl) && !corpo.includes(OP_PARCIAL.opl));
    confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina);
    await browser.close();
  }

  console.log(`\n${ok} ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
