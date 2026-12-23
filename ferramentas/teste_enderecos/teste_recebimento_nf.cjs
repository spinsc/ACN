// Teste no navegador: o número da NF no recebimento (pedido do Matheus em 14/12/2026): zeros são recusados; quem não tem o número marca "Chegou sem o número da
// nota" e o recebimento grava "SEM NF".
// Cenas: N1 zeros não gravam nada e a frase aponta a caixa; N2 a caixa trava o campo; N3 com a caixa o recebimento grava "SEM NF" no comprovante, no pedido e no
// histórico; N4 com número de verdade segue como antes; N5 o "+ Novo Registro" recusa zeros.
// Nada vai ao banco: TODA gravação é bloqueada (respostas de mentira), o pedido é inventado e, com SEM_BANCO=1 (ligado aqui), a leitura não inventada volta vazia.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_nf.cjs
process.env.SEM_BANCO = process.env.SEM_BANCO ?? '1';
const { responderEntradaNoEstoque, abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const PID = 'cccccccc-0000-4000-8000-000000000901';
const PEDIDO = {
  id: PID, numero_pedido: 'PC-ZZ901', numero_oc: 'OC-ZZ-0901', codigo_antigo: null, descricao_material: 'ZZ MATERIAL', fornecedor: 'ZZ FORNECEDOR N', quantidade: 4, quantidade_comprada: 4,
  valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, criado_por: 'pessoa.zz@teste.invalid',
  criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, vinculo_tipo: null, vinculo_descricao: null, opl: null, data_criacao: '2026-12-01T10:00:00Z',
  ultima_movimentacao_em: '2026-12-02T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, observacoes_compra: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO',
  prazo_entrega: '2026-12-20', data_prevista_recebimento: '2026-12-20', vencedora_id: null, vencedoras: null, itens: [{ nome: 'ZZ CABO', quantidade: 4, quantidade_comprada: 4, descricao: '' }],
};
const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/status_compra=eq\.Comprado/.test(url)) return { body: [PEDIDO] };
    if (url.includes(PID)) return { body: ehObjeto(r) ? PEDIDO : [PEDIDO] };
    return null;
  }
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ901', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: PID }] };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};
const deDado = (gravacoes) => gravacoes.filter(g => !/rpc\/ver_como_/.test(g.url));
const corpos = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '(\\?|$)').test(g.url) && g.metodo === metodo).map(g => [].concat(JSON.parse(g.corpo || 'null'))).flat();

const clicarPorTexto = (page, sel, texto) => page.evaluate((s, t) => { const b = [...document.querySelectorAll(s)].find(x => x.innerText.trim() === t); if (b) b.click(); return !!b; }, sel, texto);
async function abrirJanela(page) {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForSelector('.acn-main tr[data-recebimento-pedido="PC-ZZ901"]', { timeout: 40000 }); await espera(500);
  await clicarPorTexto(page, '.acn-main tr[data-recebimento-pedido="PC-ZZ901"] button', 'Receber');
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(700);
}
async function digitarNf(page, valor) {
  const campo = await page.$('.modal-box input[aria-label="Número da NF"]');
  await campo.focus();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor) await campo.type(valor); await espera(200);
}
const confirmarNaJanela = async (page) => { await limparAlertas(page); await responderEntradaNoEstoque(page); await clicarPorTexto(page, '.modal-box button', 'Confirmar Recebimento'); await espera(1500); return (await lerAlertas(page)).join(' | '); };
const estadoDoCampo = (page) => page.evaluate(() => { const c = document.querySelector('.modal-box input[aria-label="Número da NF"]'); return c ? { valor: c.value, travado: c.disabled, dica: c.placeholder } : null; });

(async () => {
  // N1 e N2: zeros não gravam; a caixa trava o campo
  let t = await abrir({ simular, escritaSimulada });
  await abrirJanela(t.page);
  await digitarNf(t.page, '0000');
  let aviso = await confirmarNaJanela(t.page);
  confere('N1 zeros: a frase diz que não é número e aponta a caixa', /"0000" não é um número de nota/.test(aviso) && /Chegou sem o número da nota/.test(aviso), aviso);
  confere('N1 zeros: nada é gravado', deDado(t.gravacoes).length === 0, JSON.stringify(deDado(t.gravacoes).map(g => g.url)).slice(0, 200));
  await digitarNf(t.page, '');
  aviso = await confirmarNaJanela(t.page);
  confere('N1 vazio: pede o número ou a caixa', /Informe o número da NF/.test(aviso), aviso);
  await digitarNf(t.page, '0000');
  await t.page.click('.modal-box .acn-rec-semnf input');
  await espera(300);
  const campo = await estadoDoCampo(t.page);
  confere('N2 com a caixa o campo fica travado, vazio e diz SEM NF', !!campo && campo.travado && campo.valor === '' && campo.dica === 'SEM NF', JSON.stringify(campo));
  // N3: grava SEM NF
  aviso = await confirmarNaJanela(t.page);
  await espera(2000);
  const manifestos = corpos(t.gravacoes, 'logistica_manifestos', 'POST');
  confere('N3 o comprovante leva "SEM NF"', manifestos.length === 1 && manifestos[0].nf_referencia === 'SEM NF', JSON.stringify(manifestos.map(m => m.nf_referencia)) + ' ' + aviso);
  const patches = corpos(t.gravacoes, 'pcp_pedidos_compra', 'PATCH');
  confere('N3 o pedido leva "SEM NF"', patches.some(p => p.numero_nf === 'SEM NF'), JSON.stringify(patches).slice(0, 300));
  const hist = corpos(t.gravacoes, 'pcp_pedidos_compra_historico', 'POST');
  confere('N3 o histórico diz "sem número de NF", nunca "NF SEM NF"', hist.length >= 1 && /sem número de NF/.test(JSON.stringify(hist)) && !/NF SEM NF/.test(JSON.stringify(hist)), JSON.stringify(hist).slice(0, 300));
  confere('N3 sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina.join(' | ').slice(0, 300));
  await t.browser.close();

  // N4: com número de verdade
  t = await abrir({ simular, escritaSimulada });
  await abrirJanela(t.page);
  await digitarNf(t.page, '004821');
  aviso = await confirmarNaJanela(t.page);
  await espera(2000);
  const m4 = corpos(t.gravacoes, 'logistica_manifestos', 'POST');
  confere('N4 número de verdade segue como antes', m4.length === 1 && m4[0].nf_referencia === '004821', JSON.stringify(m4.map(m => m.nf_referencia)) + ' ' + aviso);
  await t.browser.close();

  // N5: "+ Novo Registro" recusa zeros
  t = await abrir({ simular, escritaSimulada });
  await t.page.goto(BASE + '#/logistica/historico', { waitUntil: 'domcontentloaded' });
  await t.page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(t.page);
  await t.page.waitForFunction(() => [...document.querySelectorAll('.acn-main button')].some(b => b.innerText.trim() === 'Novo Registro'), { timeout: 40000 });
  await clicarPorTexto(t.page, '.acn-main button', 'Novo Registro');
  await t.page.waitForSelector('input[aria-label="NF de referência"]', { timeout: 15000 });
  const porRotulo = async (rotulo, valor) => {
    const alvo = await t.page.evaluateHandle((r) => [...document.querySelectorAll('.acn-main .form-group')].find(g => g.querySelector('label')?.innerText.trim().toUpperCase().startsWith(r))?.querySelector('input, textarea'), rotulo);
    await alvo.asElement().type(valor);
  };
  await porRotulo('DESCRI', 'ZZ TESTE'); await porRotulo('REMETENTE', 'ZZ REMETENTE');
  await t.page.type('input[aria-label="NF de referência"]', '000');
  await limparAlertas(t.page);
  await t.page.evaluate(() => [...document.querySelectorAll('.acn-main button')].find(b => b.innerText.trim() === 'Registrar')?.click());
  await espera(1500);
  const a5 = (await lerAlertas(t.page)).join(' | ');
  confere('N5 o "+ Novo Registro" recusa zeros', /"000" não é um número de nota/.test(a5), a5);
  confere('N5 e não grava o comprovante', corpos(t.gravacoes, 'logistica_manifestos', 'POST').length === 0, JSON.stringify(deDado(t.gravacoes).map(g => g.url)).slice(0, 200));
  await t.browser.close();

  console.log(`\n${total - falhas} de ${total} conferências ok`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error('ERRO GERAL', e); process.exit(2); });
