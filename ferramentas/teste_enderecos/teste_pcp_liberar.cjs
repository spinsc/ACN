// Onda 5 do PCP, 5.1 (16/12/2026, D5): a conferência à vista ao liberar a produção (só avisa). Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_liberar.cjs [pasta das fotos]
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + JSON.stringify(extra)); } };

const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK',
  data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: 'BOM Liberado', bom_itens: [], itens_vendidos: [] };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'ZZ' + n, opl_norm: 'zz' + n, cliente_nome: 'ZZ Cliente ' + n, ...extra });
const CHEGOU = { veiculo_chegou_em: '2026-12-15T13:00:00Z' };
// a previsão do carro é sempre 10 dias à frente de hoje (data fixa envelhecia: em 23/12/2026 a previsão de 20/12 já era passada e o texto virava "previsto e não chegou")
const _p = new Date(Date.now() + 10 * 86400000); const PREV_ISO = _p.getFullYear() + '-' + String(_p.getMonth() + 1).padStart(2, '0') + '-' + String(_p.getDate()).padStart(2, '0'); const PREV_DDMM = PREV_ISO.slice(8, 10) + '/' + PREV_ISO.slice(5, 7);
const TODAS = [
  op(71, { data_chegada_veiculo: PREV_ISO }),                                                       // carro não registrado
  op(72, CHEGOU),                                                                                        // tudo certo
  op(73, { fluxo_entrega: 'adaptacao_externa' }),                                                       // viagem em aprovação
  op(74, { ...CHEGOU, servico_terceiro: true }),                                                        // terceiro marcado sem pedido
  op(75, { ...CHEGOU, servico_terceiro: true }),                                                        // terceiro com pedido
];
let quebrarViagem = false, naProducao = false;
const desc = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const ids = ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)) };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: naProducao ? TODAS.map((o) => ({ ...o, status_geral: 'Aguardando Inicio Producao' })) : TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/viagens\?/.test(url)) return quebrarViagem ? { status: 500, body: { message: 'falha de teste' } } : { body: [{ op_ids: [uuid(73)], status: 'em_aprovacao' }] };
  if (/\/rest\/v1\/terceiros_servicos\?/.test(url)) return { body: u.includes(uuid(75)) ? [{ ligacao_id: uuid(75), status: 'solicitado' }] : [{ ligacao_id: uuid(74), status: 'cancelado' }] };
  if (/\/rest\/v1\//.test(url)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: [{ id }] }; }
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};
const patches = (g) => g.filter((x) => /\/rest\/v1\/oples\?/.test(x.url) && x.metodo === 'PATCH');

(async () => {
  const pasta = process.argv[2] || '';
  const { browser, page, gravacoes, falhasDePagina } = await abrir({ simular, escritaSimulada, largura: 1500, altura: 950 });
  const abrirPcp = async () => {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(1200);
  };
  const linha = (o) => `[...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.querySelector('td')?.innerText.split('\\n')[0].trim() === '${o}')`;
  const liberar = (o) => page.evaluate(`(() => { const b = [...(${linha(o)}?.querySelectorAll('button') || [])].find((x) => x.innerText.trim().toUpperCase().startsWith('LIBERAR PRODUÇÃO')); if (!b) return false; b.click(); return true; })()`);
  const dialogo = () => page.evaluate(() => { const d = [...document.querySelectorAll('.modal-overlay, [role="dialog"], [role="alertdialog"]')].find((x) => /mesmo assim|Liberar produ/i.test(x.innerText)); return d ? d.innerText : ''; });
  const clicar = (texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('button')].reverse().find((x) => x.innerText.trim() === t && x.offsetParent); if (!b) return false; b.click(); return true; }, texto);
  const sair = async () => { await clicar('Cancelar'); await espera(600); };

  await abrirPcp();
  console.log('\n1) a linha (a coluna do veículo, da Onda 1, já diz a chegada)');
  confere('a coluna do veículo diz a previsão e a chegada', new RegExp('Carro chega em ' + PREV_DDMM).test(await page.evaluate(`${linha('ZZ71')}?.innerText || ''`)) && /Carro chegou em 15\/12/.test(await page.evaluate(`${linha('ZZ72')}?.innerText || ''`)));

  console.log('\n2) só avisa');
  let n = patches(gravacoes).length;
  confere('há o botão', await liberar('ZZ71'));
  await espera(1500);
  const d1 = await dialogo();
  confere('pergunta com o ponto do carro', /chegada do carro não registrada/.test(d1) && /ZZ71/.test(d1), d1);
  if (pasta) await page.screenshot({ path: path.join(pasta, 'liberar_2_aviso.png') });
  await sair();
  confere('cancelar não grava', patches(gravacoes).length === n);
  await liberar('ZZ71'); await espera(1500); await clicar('Confirmar'); await espera(2000);
  confere('confirmar libera uma vez', patches(gravacoes).length === n + 1 && JSON.parse(patches(gravacoes).slice(-1)[0].corpo).status_geral === 'Aguardando Inicio Producao', patches(gravacoes).slice(n).map((g) => g.corpo));

  console.log('\n3) tudo certo libera direto');
  await abrirPcp(); n = patches(gravacoes).length;
  await liberar('ZZ72'); await espera(2000);
  confere('sem pergunta, gravou', !(await dialogo()) && patches(gravacoes).length === n + 1, await dialogo());

  console.log('\n4) viagem, terceiro e pedido feito');
  await abrirPcp();
  await liberar('ZZ73'); await espera(1500);
  confere('externa: viagem aguardando aprovação', /viagem aguardando aprovação \(Em aprovação\)/.test(await dialogo()), await dialogo()); await sair();
  await liberar('ZZ74'); await espera(1500);
  confere('terceiro marcado sem pedido (o cancelado não conta)', /serviço de terceiro marcado e sem pedido/.test(await dialogo()), await dialogo()); await sair();
  n = patches(gravacoes).length;
  await liberar('ZZ75'); await espera(2000);
  confere('com o serviço pedido, libera direto', !(await dialogo()) && patches(gravacoes).length === n + 1, await dialogo());

  console.log('\n5) leitura que falha');
  quebrarViagem = true;
  await abrirPcp(); n = patches(gravacoes).length;
  await liberar('ZZ73'); await espera(2000);
  const d5 = await dialogo();
  confere('diz que não conseguiu conferir a viagem, em vez de calar', /não foi possível conferir: a viagem/.test(d5), d5);
  await sair();
  confere('e nada foi gravado', patches(gravacoes).length === n);

  console.log('\n6) a Produção vê a mesma frase de chegada');
  quebrarViagem = false; naProducao = true;
  await page.goto(BASE + '#/producao', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('table tbody tr')].some((x) => x.innerText.includes('ZZ71')), { timeout: 30000 }); await espera(1500);
  const textoProd = (o) => page.evaluate((x) => [...document.querySelectorAll('table tbody tr')].find((r) => r.innerText.includes(x))?.innerText || '', o);
  confere('carro previsto aparece na Produção', new RegExp('Carro chega em ' + PREV_DDMM + '|Carro previsto para ' + PREV_DDMM).test(await textoProd('ZZ71')), await textoProd('ZZ71'));
  confere('e o que já chegou', /Carro chegou em 15\/12/.test(await textoProd('ZZ72')), await textoProd('ZZ72'));
  if (pasta) await page.screenshot({ path: path.join(pasta, 'liberar_3_producao.png') });

  confere('sem falha de página', falhasDePagina.length === 0, falhasDePagina.slice(0, 3));
  await browser.close();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
