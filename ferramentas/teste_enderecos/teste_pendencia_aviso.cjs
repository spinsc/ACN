// Teste no navegador: quando a COMPRA chega, o PCP é avisado de que a pendência da OP está pronta para liberar (item 4.5 do PLANO_PCP.md, 23/12/2026).
// Cenas: A1 a compra de uma OP viva chega e o PCP recebe a Menção (e o andamento da OP ganha a linha); A2 o PCP já liberou aquela pendência: nada a avisar;
// A3 a compra não é de OP: nem lê a OP; A4 o aviso falha: o recebimento fica gravado e a falha aparece em vermelho; A5 recebimento com divergência (o pedido não fecha): não avisa.
// SEM_BANCO=1: nenhuma leitura vai ao banco; TODA gravação é barrada (as respostas das gravações são de mentira); o pedido, a OP e as pessoas são INVENTADOS.
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pendencia_aviso.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid } = require('./saida_conjunta_dados.cjs');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const PID = 'cccccccc-0000-4000-8000-000000000274';
const OP = { id: uuid(71), opl: 'ZZ71', cliente_nome: 'ZZ Cliente 71', status_geral: 'Aguardando Almox', excluida_em: null, pendencias_kit: {} };
const PCP_PESSOA = { id: uuid(81), nome: 'ZZ Pessoa PCP', ativo: true, perfil: 'PCP', abas_permitidas: ['pcp'] };
const OUTRA_PESSOA = { id: uuid(82), nome: 'ZZ Pessoa Compras', ativo: true, perfil: 'Compras', abas_permitidas: ['compras'] };
const PEDIDO_BASE = {
  id: PID, numero_pedido: 'PC-ZZ274', numero_oc: 'OC-ZZ-0274', codigo_antigo: null, descricao_material: 'ZZ PEÇA INVENTADA', fornecedor: 'FORNECEDOR ZZ', quantidade: 6, quantidade_comprada: 6,
  valor_compra: null, status_compra: 'Comprado', status_execucao: 'Pendente', data_prevista_recebimento: '2026-12-05', vencedora_id: null, vencedoras: null, itens: [{ nome: 'ZZ PEÇA INVENTADA', quantidade: 6 }],
  forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_tipo: 'op', vinculo_id: OP.id,
  vinculo_descricao: null, opl: OP.opl, data_criacao: '2026-11-18T10:00:00Z', ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null,
  data_recebimento_real: null, quantidade_recebida: null, alerta_entrega_mencionado_em: null, centro_custo: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN',
};

const cena = { pedido: { ...PEDIDO_BASE }, op: { ...OP }, mencoesFalha: false };
const leituras = [];   // o que o teste leu da OP (para provar que a compra que não é de OP nem a lê)
const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));

const simular = (urlBruta, r) => {
  const url = decodeURIComponent(urlBruta.replace(/\+/g, ' '));
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/id=eq\./.test(url)) return /id=eq\.cccccccc/.test(url) ? { body: ehObjeto(r) ? cena.pedido : [cena.pedido] } : null;
    if (/id=in\./.test(url) && !/cccccccc/.test(url)) return null;
    return { body: [cena.pedido] };
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/oples\?/.test(url) && /[?&]id=eq\./.test(url) && /pendencias_kit/.test(url)) {   // a leitura que o aviso faz (qualquer id: a compra que não é de OP nem deve tentar)
    leituras.push(url);
    return new RegExp(`id=eq\\.${OP.id}`).test(url) ? { body: ehObjeto(r) ? cena.op : [cena.op] } : { body: ehObjeto(r) ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /abas_permitidas/.test(url) && /ativo=eq\.true/.test(url)) return { body: [PCP_PESSOA, OUTRA_PESSOA] };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ274', fornecedor: 'FORNECEDOR ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/mencoes/.test(url) && metodo === 'POST') return cena.mencoesFalha ? { status: 500, body: { message: 'falha simulada' } } : { status: 201, body: [] };
  if (/pcp_pedidos_compra\?/.test(url) && metodo === 'PATCH') return { body: [{ id: PID }] };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

const gravados = (gravacoes, rx, metodo = 'POST') => gravacoes.filter(g => rx.test(g.url) && g.metodo === metodo);
const corpos = (lista) => lista.map(g => [].concat(JSON.parse(g.corpo))).flat();
const esperarGravacao = (gravacoes, rx, metodo, ms) => new Promise((ok) => { const ini = Date.now(); const v = () => (gravados(gravacoes, rx, metodo).length || Date.now() - ini > ms) ? ok() : setTimeout(v, 150); v(); });
const clicarBotaoDaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
async function abrirJanelaDaLogistica(page) {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.acn-main tr')].some(tr => /PC-ZZ274/.test(tr.innerText) && [...tr.querySelectorAll('button')].some(b => b.innerText.trim() === 'Receber')), { timeout: 40000 });
  await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main tr')].find(t => /PC-ZZ274/.test(t.innerText)); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Receber').click(); });
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(600);
}
async function digitarNf(page, nf) { const campo = await page.$('.modal-box input[placeholder="Ex: 004821"]'); await campo.click({ clickCount: 3 }); await campo.type(nf); }
// o mostrarAviso desenha o aviso no canto da tela (não chama alert): lê-se o texto da tela, além dos alert() que ainda existirem
const avisosDaTela = async (page, alertas) => [...alertas, ...await page.evaluate(() => JSON.parse(sessionStorage.getItem('__alertas') || '[]')), await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))];

(async () => {
  const { browser, page, gravacoes, alertas, consoleErros } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  const zerar = async () => { gravacoes.length = 0; leituras.length = 0; alertas.length = 0; await page.evaluate(() => sessionStorage.removeItem('__alertas')).catch(() => {}); };
  try {
    // ═══ A1: a compra de uma OP viva chega ═══
    await abrirJanelaDaLogistica(page);
    await zerar();
    await digitarNf(page, '229 serie 1');
    await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, /\/rest\/v1\/mencoes/, 'POST', 20000);
    await espera(1200);
    const m = corpos(gravados(gravacoes, /\/rest\/v1\/mencoes/));
    confere('A1: UMA Menção saiu, para a pessoa do PCP (e não para quem não é do PCP)', m.length === 1 && m[0].mencionado_id === PCP_PESSOA.id && m[0].mencionado_nome === PCP_PESSOA.nome, JSON.stringify(m));
    confere('A1: a Menção é da OP, abre a OP e diz qual compra chegou e o que fazer', m[0]?.contexto === 'op' && m[0]?.contexto_id === OP.opl && m[0]?.campo === 'acompanhamento'
      && m[0]?.texto_trecho === 'Pendência pronta para liberar: a compra OC-ZZ-0274 (ZZ PEÇA INVENTADA) chegou. Falta o PCP liberar a pendência para a produção.', JSON.stringify(m[0]));
    confere('A1: quem manda é quem recebeu (ZZTESTE) e a aba de destino é o PCP', m[0]?.mencionante_nome === 'ZZTESTE' && m[0]?.aba_destino === 'pcp', JSON.stringify(m[0]));
    const and = corpos(gravados(gravacoes, /\/rest\/v1\/op_acompanhamentos/));
    confere('A1: o andamento da OP ganha a mesma linha, vinda da Logística', and.length === 1 && and[0].referencia_id === OP.opl && and[0].setor === 'Logística' && and[0].texto === m[0]?.texto_trecho, JSON.stringify(and));
    const ordem = gravacoes.filter(g => g.metodo !== 'GET').map(g => (/rest\/v1\/([a-z_]+)/.exec(g.url) || [])[1] + ':' + g.metodo);
    confere('A1: o aviso só sai DEPOIS de o pedido virar Recebido', ordem.indexOf('pcp_pedidos_compra:PATCH') >= 0 && ordem.indexOf('mencoes:POST') > ordem.indexOf('pcp_pedidos_compra:PATCH'), ordem.join(' > '));
    confere('A1: nenhum aviso de falha apareceu', !(await avisosDaTela(page, alertas)).some(a => /não foi possível avisar/.test(a)), JSON.stringify(await avisosDaTela(page, alertas)));

    // ═══ A2: o PCP já liberou aquela pendência ═══
    cena.op = { ...OP, pendencias_kit: { [PID]: { liberado: { por: 'ZZ PCP', em: '2026-12-20T10:00:00Z' } } } };
    await abrirJanelaDaLogistica(page);
    await zerar();
    await digitarNf(page, '230');
    await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, /pcp_pedidos_compra_historico/, 'POST', 20000);
    await espera(2500);
    confere('A2: a OP foi lida e, como o PCP já liberou, NENHUMA Menção saiu', leituras.length >= 1 && gravados(gravacoes, /\/rest\/v1\/mencoes/).length === 0, `leituras=${leituras.length} mencoes=${gravados(gravacoes, /\/rest\/v1\/mencoes/).length}`);

    // ═══ A3: a compra não é de OP ═══
    cena.op = { ...OP }; cena.pedido = { ...PEDIDO_BASE, vinculo_tipo: null, vinculo_id: null, opl: null };
    await abrirJanelaDaLogistica(page);
    await zerar();
    await digitarNf(page, '231');
    await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, /pcp_pedidos_compra_historico/, 'POST', 20000);
    await espera(2500);
    confere('A3: compra sem OP: o recebimento foi gravado, nem leu a OP e nenhuma Menção saiu', gravados(gravacoes, /pcp_pedidos_compra_historico/).length === 1 && leituras.length === 0 && gravados(gravacoes, /\/rest\/v1\/mencoes/).length === 0, `leituras=${leituras.length}`);

    // ═══ A4: o aviso falha ═══
    cena.pedido = { ...PEDIDO_BASE }; cena.mencoesFalha = true;
    await abrirJanelaDaLogistica(page);
    await zerar();
    await digitarNf(page, '232');
    await clicarBotaoDaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, /\/rest\/v1\/mencoes/, 'POST', 20000);
    await espera(2000);
    const avisos = await avisosDaTela(page, alertas);
    confere('A4: a falha do aviso é dita em vermelho, com o recebimento já registrado', avisos.some(a => /O recebimento foi registrado, mas não foi possível avisar o PCP/.test(a)), JSON.stringify(avisos));
    confere('A4: o recebimento NÃO foi desfeito (pedido e histórico gravados)', gravados(gravacoes, /pcp_pedidos_compra\?/, 'PATCH').length >= 1 && gravados(gravacoes, /pcp_pedidos_compra_historico/).length === 1, gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 80)).join(' | '));
    cena.mencoesFalha = false;

    // ═══ A5: recebimento com divergência (o pedido não fecha) ═══
    await abrirJanelaDaLogistica(page);
    await zerar();
    await digitarNf(page, '233');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box button, .modal-box [role="radio"], .modal-box [role="tab"]')].find(x => x.innerText.trim() === 'Tem divergência'); b?.click(); });
    await espera(300);
    const campo = await page.$('.modal-box input[aria-label="Quantidade que chegou de ZZ PEÇA INVENTADA"]');
    await campo.focus(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await campo.type('5'); await espera(300);
    await page.type('.modal-box textarea', 'Vieram 5 unidades, não 6');
    await clicarBotaoDaJanela(page, 'Registrar Divergência');
    await esperarGravacao(gravacoes, /pcp_pedidos_compra_historico/, 'POST', 20000);
    await espera(2500);
    confere('A5: com divergência o pedido não fecha e a Menção não sai (a compra ainda não chegou inteira)', gravados(gravacoes, /pcp_pedidos_compra_historico/).length === 1 && gravados(gravacoes, /\/rest\/v1\/mencoes/).length === 0, `mencoes=${gravados(gravacoes, /\/rest\/v1\/mencoes/).length}`);

    // ═══ A6: o outro caminho de recebimento, o "+ Novo Registro" do Histórico (NF conferida, com o pedido vinculado) ═══
    cena.pedido = { ...PEDIDO_BASE }; cena.op = { ...OP }; cena.mencoesFalha = false;
    await page.goto(BASE + '#/logistica/historico', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-main button')].some(b => b.innerText.trim() === 'Novo Registro'), { timeout: 40000 });
    await zerar();
    await page.evaluate(() => [...document.querySelectorAll('.acn-main button')].find(b => b.innerText.trim() === 'Novo Registro')?.click());
    await page.waitForSelector('input[aria-label="NF de referência"]', { timeout: 15000 });
    const porRotulo = async (rotulo, valor) => {
      const alvo = await page.evaluateHandle((r) => [...document.querySelectorAll('.acn-main .form-group')].find(g => g.querySelector('label')?.innerText.trim().toUpperCase().startsWith(r))?.querySelector('input, textarea'), rotulo);
      await alvo.asElement().type(valor);
    };
    await porRotulo('DESCRI', 'ZZ PEÇA INVENTADA'); await porRotulo('REMETENTE', 'FORNECEDOR ZZ');
    await page.type('input[aria-label="NF de referência"]', '300');
    await page.evaluate((id) => { const s = [...document.querySelectorAll('.acn-main select')].find(x => [...x.options].some(o => o.value === id)); s?.setAttribute('data-teste', 'pedido-do-registro'); }, PID);
    await page.select('select[data-teste="pedido-do-registro"]', PID);
    await espera(500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-main label.acn-check')].find(l => /NF do fornecedor confere/.test(l.innerText))?.querySelector('input')?.click());
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('.acn-main button')].find(b => b.innerText.trim() === 'Registrar')?.click());
    await esperarGravacao(gravacoes, /\/rest\/v1\/mencoes/, 'POST', 20000);
    await espera(1500);
    const m6 = corpos(gravados(gravacoes, /\/rest\/v1\/mencoes/));
    confere('A6: pelo "+ Novo Registro" o pedido também fecha e a Menção também sai, uma só, para o PCP', gravados(gravacoes, /pcp_pedidos_compra\?/, 'PATCH').length >= 1 && m6.length === 1 && m6[0].mencionado_id === PCP_PESSOA.id
      && /^Pendência pronta para liberar: a compra OC-ZZ-0274 /.test(m6[0].texto_trecho || ''), JSON.stringify(m6) + ' | ' + gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 70)).join(' | '));

    confere('nenhum erro de página no console', !consoleErros.some(e => /TypeError|ReferenceError|is not a function/.test(e)), consoleErros.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
  } finally {
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? ` — ${falhas} FALHA(S)` : ''}`);
    await browser.close();
    process.exitCode = falhas ? 1 : 0;
  }
})();
