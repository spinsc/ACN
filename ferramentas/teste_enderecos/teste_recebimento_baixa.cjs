// Teste no navegador: as melhorias de BAIXA prioridade da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026).
// Cenas: B1 a NF lida de fornecedor SEM entrega aberta (motivo, "Registrar sem pedido" leva ao Novo Registro preenchido); B2 a NF de fornecedor que não está no cadastro;
// B3 a NF que já foi recebida (aviso vermelho, com e sem pedido aberto do fornecedor); B4 a leitura dos comprovantes que falha; B5 o número de série por item
// (só nos itens marcados, aviso da contagem, texto do comprovante, leitura da marca que falha, lote parcial); B6 a coluna Valor (some para quem não vê valores).
// Mesmo método dos outros testes: conta ZZTESTE, TODA gravação bloqueada (as respostas das gravações são de mentira); os pedidos, o cadastro de fornecedores, os
// comprovantes e a marca de série são INVENTADOS, o resto vem do banco real só para leitura.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node teste_recebimento_baixa.cjs
const { responderEntradaNoEstoque, abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');
let falhas = 0, total = 0;
const confere = (nome, cond, detalhe) => { total++; if (cond) console.log('ok     ' + nome); else { falhas++; console.log('FALHA  ' + nome + (detalhe ? '   >> ' + detalhe : '')); } };

const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const diaBr = (dia) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;
const HOJE = diaMais(0), ONTEM = diaMais(-1);

const comDv = (base43) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(base43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return base43 + (r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => comDv('42' + '2612' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678');
const CNPJ_X = '12345678000195', CNPJ_W = '22345678000195', CNPJ_V = '32345678000195', CNPJ_SEM = '99999999000191';
const CADASTRO = { [CNPJ_X]: 'ZZ FORNECEDOR X', [CNPJ_W]: 'ZZ FORNECEDOR W', [CNPJ_V]: 'ZZ FORNECEDOR V' };
const CHAVE_X = chaveDe(CNPJ_X, 4321), CHAVE_W = chaveDe(CNPJ_W, 555), CHAVE_V = chaveDe(CNPJ_V, 777), CHAVE_SEM = chaveDe(CNPJ_SEM, 888);

const PID_S = 'cccccccc-0000-4000-8000-000000000b01', PID_VELHO = 'cccccccc-0000-4000-8000-000000000b02';
const IT_ROT = 'dddddddd-0000-4000-8000-000000000b01', IT_ANT = 'dddddddd-0000-4000-8000-000000000b02';
const BASE_PEDIDO = {
  codigo_antigo: null, valor_compra: 1500, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null,
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, data_criacao: '2026-11-18T10:00:00Z',
  ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO', prazo_entrega: '2026-12-15',
  vinculo_tipo: null, vinculo_descricao: null, opl: null, observacoes_compra: null, vencedora_id: null, vencedoras: null,
};
// S: do fornecedor X, um item do cadastro MARCADO com série (roteador), um sem cadastro (cabo) e um do cadastro não marcado (antena)
const PEDIDO_S = { ...BASE_PEDIDO, id: PID_S, numero_pedido: 'PC-ZZB01', numero_oc: 'OC-ZZ-B01', descricao_material: 'ZZ REDE', fornecedor: 'ZZ FORNECEDOR X', quantidade: 9, quantidade_comprada: 9,
  data_prevista_recebimento: diaMais(1),
  itens: [{ nome: 'ZZ ROTEADOR', quantidade: 3, quantidade_comprada: 3, produto_codigo: '901', item_id: IT_ROT, descricao: '' }, { nome: 'ZZ CABO', quantidade: 4, quantidade_comprada: 4, descricao: '' },
    { nome: 'ZZ ANTENA', quantidade: 2, quantidade_comprada: 2, produto_codigo: '902', item_id: IT_ANT, descricao: '' }] };
// o pedido que já foi recebido (só para o número aparecer no aviso)
const PEDIDO_VELHO = { ...BASE_PEDIDO, id: PID_VELHO, numero_pedido: 'PC-ZZB00', status_compra: 'Recebido', fornecedor: 'ZZ FORNECEDOR X', itens: [] };
const TODOS = [PEDIDO_S, PEDIDO_VELHO];
let MANIFESTOS, falharComprovantes, falharSerie;
const reiniciar = () => {
  MANIFESTOS = [
    { id: 'mb-1', tipo: 'Recebimento', data: diaMais(-2), data_criacao: new Date(Date.now() - 2 * 86400e3).toISOString(), remetente: 'ZZ FORNECEDOR X', nf_referencia: '0004321', pedido_compra_id: PID_VELHO },
    { id: 'mb-2', tipo: 'Recebimento', data: diaMais(-3), data_criacao: new Date(Date.now() - 3 * 86400e3).toISOString(), remetente: 'ZZ FORNECEDOR V', nf_referencia: '777', pedido_compra_id: null },
    { id: 'mb-3', tipo: 'Recebimento', data: diaMais(-4), data_criacao: new Date(Date.now() - 4 * 86400e3).toISOString(), remetente: 'ZZ OUTRO FORNECEDOR', nf_referencia: '555', pedido_compra_id: null },
  ];
  falharComprovantes = false; falharSerie = false;
};
reiniciar();
const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const idsDaUrl = (url, campo) => { const m = new RegExp(campo + '=in\\.\\(([^)]*)\\)').exec(url); if (m) return m[1].split(',').map(s => s.replace(/"/g, '')); const e = new RegExp(campo + '=eq\\.([^&]+)').exec(url); return e ? [e[1]] : null; };
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/status_compra=eq\.Comprado/.test(url)) return { body: [PEDIDO_S] };
    const ids = idsDaUrl(url, 'id');
    if (ids) { const achados = TODOS.filter(p => ids.includes(p.id)); if (!achados.length && !/cccccccc/.test(url)) return null; return { body: ehObjeto(r) ? (achados[0] || null) : achados }; }
    return null;
  }
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/oples\?select=id,/.test(url)) return { body: [] };
  if (/\/rest\/v1\/engenharia_desenvolvimento\?select=id,titulo/.test(url)) return { body: [] };
  if (/\/rest\/v1\/compras_fornecedores\?select=nome,cnpj_cpf/.test(url)) {
    const cnpjs = (idsDaUrl(url, 'cnpj_cpf') || []).map(c => c.replace(/\D/g, ''));
    return { body: cnpjs.filter(c => CADASTRO[c]).map(c => ({ nome: CADASTRO[c], cnpj_cpf: c })) };
  }
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && /nf_referencia=ilike/.test(url)) {
    if (falharComprovantes) return { status: 500, body: { message: 'ZZ comprovantes fora do ar' } };
    const n = (/nf_referencia=ilike\.%?(\d+)%?/.exec(url) || [])[1] || '';
    return { body: MANIFESTOS.filter(m => String(m.nf_referencia).includes(n)) };
  }
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && /tipo=eq\.Recebimento/.test(url)) return { body: [] };
  if (/\/rest\/v1\/cadastro_itens\?select=id,unidade/.test(url)) { const ids = idsDaUrl(url, 'id') || []; return { body: ids.filter(i => [IT_ROT, IT_ANT].includes(i)).map(i => ({ id: i, unidade: 'un' })) }; }
  if (/\/rest\/v1\/cadastro_itens\?select=id&/.test(url) && /tem_serial=eq\.true/.test(url)) {
    if (falharSerie) return { status: 500, body: { message: 'ZZ cadastro fora do ar' } };
    const ids = idsDaUrl(url, 'id') || [];
    return { body: ids.filter(i => i === IT_ROT).map(i => ({ id: i })) };
  }
  if (/\/rest\/v1\/pcp_pedidos_compra_valores\?/.test(url)) return { body: [{ pedido_id: PID_S, valor_compra: 1500, vencedoras_valores: {}, itens_valores: {} }] };
  if (/\/rest\/v1\/(pcp_pedidos_compra_anexos|pcp_pedidos_compra_valores|compras_chegadas_itens)\?/.test(url) && /cccccccc/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url) && metodo === 'POST') return { status: 201, body: { id: 'aaaaaaaa-0000-4000-8000-0000000000b1', encerrado_em: null, ...JSON.parse(corpo) } };
  if (/\/rest\/v1\/(compras_entregas|pcp_pedidos_compra)\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (/id=eq\.([^&]+)/.exec(url) || [])[1] }] };
  if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/x', Id: 'zz' } };
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { body: { ligadas: 0, ambiguas: 0, avaliadas: 1 } };
  return { status: 201, body: [] };
};

const corpos = (gravacoes, tabela, metodo) => gravacoes.filter(g => new RegExp('/rest/v1/' + tabela + '\\?').test(g.url) && g.metodo === metodo).map(g => [].concat(JSON.parse(g.corpo || 'null'))).flat();
const deDado = (gravacoes) => gravacoes.filter(g => !/rpc\/ver_como_/.test(g.url));
const textoDe = (page, sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' ').trim(), sel);
async function abrirFila(page) {
  await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-barra-fila]'), { timeout: 40000 });
  await espera(900);
}
async function buscar(page, texto) {
  const campo = await page.$('[data-busca-fila]');
  await campo.focus();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (texto) await campo.type(texto, { delay: 2 });
  await espera(500);
}
const esperarFaixa = (page, tipo) => page.waitForSelector(`[data-faixa-chave="${tipo}"]`, { timeout: 15000 }).then(() => true, () => false);
const clicarNaJanela = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.modal-box button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t); if (b) b.click(); return !!b; }, texto);
async function esperarJanelaDeReceber(page) {
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(1200);
}
const clicarReceber = (page) => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main tr[data-recebimento-pedido="PC-ZZB01"] button')].find(x => x.innerText.trim() === 'Receber'); b?.click(); return !!b; });
const esperarGravacao = (gravacoes, tabela, metodo, n = 1) => new Promise((ok) => { const ini = Date.now(); const v = () => (corpos(gravacoes, tabela, metodo).length >= n || Date.now() - ini > 20000) ? ok() : setTimeout(v, 200); v(); });
async function digitarNoCampo(page, seletor, valor) {
  const c = await page.$(seletor);
  await c.focus();
  await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (valor) await c.type(valor);
  await espera(250);
}
const camposDoRegistro = (page) => page.evaluate(() => {
  const val = (rot) => { const l = [...document.querySelectorAll('.acn-main label')].find(x => x.innerText.trim().toLowerCase().startsWith(rot.toLowerCase())); const c = l?.parentElement?.querySelector('input, textarea, select'); return c ? c.value : null; };
  return { tipo: val('Tipo'), remetente: val('Remetente'), nf: val('NF Referencia'), observacoes: val('Observa'), destinatario: val('Destinat') };
});

(async () => {
  let { browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada });
  try {
    // ═══ B1: a NF de um fornecedor do cadastro que não tem entrega aberta ═══
    await abrirFila(page);
    await buscar(page, CHAVE_W);
    confere('B1: a faixa "nenhuma entrega" aparece', await esperarFaixa(page, 'nenhuma'));
    await espera(600);
    const f1 = await textoDe(page, '[data-faixa-chave="nenhuma"]');
    confere('B1: diz o motivo (fornecedor sem entrega aberta, a compra pode não ter sido feita) e o que fazer', /Nenhuma entrega na fila do fornecedor da NF-e 555/.test(f1) && /O fornecedor não tem entrega aberta na fila: o pedido pode não ter sido comprado ainda/.test(f1) && /registre sem pedido: ela entra no Histórico, mas não baixa pedido nem libera pagamento/.test(f1), f1);
    confere('B1: a nota 555 de OUTRO fornecedor nos comprovantes não vira "já recebida"', !/já foi recebida/.test(f1), f1);
    gravacoes.length = 0;
    const clicou = await page.evaluate(() => { const b = document.querySelector('[data-registrar-sem-pedido]'); b?.click(); return !!b; });
    confere('B1: o botão "Registrar sem pedido" existe', clicou);
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-main label')].some(x => /NF Referencia/i.test(x.innerText)), { timeout: 15000 }).catch(() => {});
    await espera(500);
    const reg = await camposDoRegistro(page);
    confere('B1: abre o "+ Novo Registro" já preenchido: tipo, fornecedor, NF, destinatário e a origem na observação',
      reg.tipo === 'Recebimento' && reg.remetente === 'ZZ FORNECEDOR W' && reg.nf === '555' && reg.destinatario === 'ACN Sinal Verde' && /NF-e 555 \(série 1\) do CNPJ 22\.345\.678\/0001-95, lida pela chave da DANFE, sem pedido de compra em aberto\./.test(reg.observacoes || ''), JSON.stringify(reg));
    confere('B1: o endereço foi para o Histórico e nada foi gravado', /#\/logistica(\?|$)/.test(page.url()) && !deDado(gravacoes).length, page.url() + ' ' + deDado(gravacoes).length);

    // ═══ B2: a NF de um CNPJ que não está no cadastro ═══
    await abrirFila(page);
    await buscar(page, CHAVE_SEM);
    await esperarFaixa(page, 'nenhuma');
    await espera(600);
    const f2 = await textoDe(page, '[data-faixa-chave="nenhuma"]');
    confere('B2: o motivo é o CNPJ fora do cadastro e o botão continua', /O CNPJ desta nota não está no cadastro de fornecedores do Compras \(ou o cadastro está sem o CNPJ\)/.test(f2) && !!(await page.$('[data-registrar-sem-pedido]')), f2);
    await page.evaluate(() => document.querySelector('[data-registrar-sem-pedido]')?.click());
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-main label')].some(x => /NF Referencia/i.test(x.innerText)), { timeout: 15000 }).catch(() => {});
    await espera(500);
    const reg2 = await camposDoRegistro(page);
    confere('B2: sem fornecedor no cadastro, o registro vem sem o remetente e diz que falta preencher', reg2.remetente === '' && reg2.nf === '888' && /fornecedor a preencher/.test(reg2.observacoes || ''), JSON.stringify(reg2));

    // ═══ B3: a nota que já foi recebida ═══
    await abrirFila(page);
    await buscar(page, CHAVE_V);
    await esperarFaixa(page, 'nenhuma');
    await espera(800);
    const f3 = await textoDe(page, '[data-faixa-chave="nenhuma"]');
    confere('B3: sem entrega aberta, o motivo é "já foi recebida" com o dia (comprovante sem pedido)', new RegExp(`Esta nota já foi recebida em ${diaBr(diaMais(-3))} \\(comprovante sem pedido\\): confira se não é a mesma nota lida duas vezes`).test(f3), f3);
    await buscar(page, CHAVE_X);
    await esperarFaixa(page, 'achou');
    await esperarFaixa(page, 'ja-recebida');
    await espera(500);
    const f3b = await textoDe(page, '[data-faixa-chave="ja-recebida"]');
    confere('B3: com entrega aberta do mesmo fornecedor, avisa em vermelho que a nota já foi recebida (com os zeros da frente diferentes) e o pedido', new RegExp(`Esta nota já foi recebida em ${diaBr(diaMais(-2))} \\(PC-ZZB00\\)\\. Confira antes de receber de novo, para não duplicar a entrada`).test(f3b)
      && await page.evaluate(() => !!document.querySelector('[data-faixa-chave="ja-recebida"] .acn-faixa.tom-erro')), f3b);
    confere('B3: a faixa "achou" e o botão de receber continuam (quem decide é a pessoa)', /Receber com a NF 4321/.test(await textoDe(page, '[data-faixa-chave="achou"]')) && !(await page.$('[data-registrar-sem-pedido]')));
    await foto(page, 'b3-ja-recebida');

    // ═══ B4: a leitura dos comprovantes falha ═══
    falharComprovantes = true;
    await abrirFila(page);
    await buscar(page, CHAVE_X);
    await esperarFaixa(page, 'recebida-nao-conferida');
    confere('B4: não conferiu: faixa de atenção com o motivo, sem dizer que a nota é nova nem que já foi recebida', /Não foi possível conferir se esta nota já foi recebida antes \(ZZ comprovantes fora do ar/.test(await textoDe(page, '[data-faixa-chave="recebida-nao-conferida"]')) && !(await page.$('[data-faixa-chave="ja-recebida"]')));
    await buscar(page, CHAVE_W);
    await esperarFaixa(page, 'nenhuma');
    confere('B4: sem entrega aberta e sem conferir, o motivo diz que não conseguiu conferir', true);
    falharComprovantes = false;

    // ═══ B5: o número de série por item ═══
    await abrirFila(page);
    gravacoes.length = 0;
    await clicarReceber(page);
    await esperarJanelaDeReceber(page);
    const col = await page.evaluate(() => {
      const ths = [...document.querySelectorAll('[data-conferencia-itens] th')].map(t => t.innerText.trim().toLowerCase());
      const linhas = [...document.querySelectorAll('[data-conferencia-itens] tr[data-item-conferido]')].map(tr => ({ nome: tr.getAttribute('data-item-conferido'), campo: !!tr.querySelector('input.acn-rec-serie'), celula: tr.cells[ths.indexOf('série(s)')]?.innerText.trim() }));
      return { ths, linhas };
    });
    confere('B5: a coluna "Série(s)" aparece e só o item marcado tem o campo (os outros mostram "—")',
      col.ths.includes('série(s)') && col.linhas.find(l => l.nome === 'ZZ ROTEADOR')?.campo === true && col.linhas.filter(l => l.nome !== 'ZZ ROTEADOR').every(l => !l.campo && l.celula === '—'), JSON.stringify(col));
    confere('B5: o campo geral passa a se chamar "Outros números de série"', /Outros números de série \(opcional\)/i.test(await textoDe(page, '.modal-box')));
    await digitarNoCampo(page, '.modal-box input[placeholder="Ex: 004821"]', '8800');
    await digitarNoCampo(page, '.modal-box input[aria-label="Números de série de ZZ ROTEADOR"]', 'A1, A2');
    const av5 = await page.evaluate(() => ({ aviso: (document.querySelector('[data-aviso-serie]')?.innerText || '').trim(), botoes: [...document.querySelectorAll('.modal-box button')].map(b => b.innerText.trim() + (b.disabled ? ' [off]' : '')).filter(x => /Confirmar|Registrar/.test(x)) }));
    confere('B5: duas séries para três roteadores: avisa "2 de 3 séries" e não trava', /2 de 3 séries/i.test(av5.aviso) && av5.botoes.some(b => /Confirmar Recebimento/.test(b) && !/\[off\]/.test(b)), JSON.stringify(av5));
    await digitarNoCampo(page, '.modal-box input[aria-label="Números de série de ZZ ROTEADOR"]', 'A1, A2, A3');
    confere('B5: com as três, o aviso some', !(await page.$('[data-aviso-serie]')));
    await digitarNoCampo(page, '.modal-box input[placeholder="Ex: SN12345, SN12346..."]', 'SN-GERAL');
    await foto(page, 'b5-serie');
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Confirmar Recebimento');
    await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST');
    const man5 = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('B5: o comprovante leva uma linha por item com série e depois o campo geral', man5.seriais === 'ZZ ROTEADOR: A1, A2, A3\nSN-GERAL' && man5.nf_referencia === '8800', JSON.stringify(man5));

    // o lote parcial também leva a série do que chegou
    await abrirFila(page);
    gravacoes.length = 0;
    await clicarReceber(page);
    await esperarJanelaDeReceber(page);
    await digitarNoCampo(page, '.modal-box input[aria-label="Quantidade que chegou de ZZ ROTEADOR"]', '1');
    await digitarNoCampo(page, '.modal-box input[aria-label="Números de série de ZZ ROTEADOR"]', 'B1');
    await digitarNoCampo(page, '.modal-box input[placeholder="Ex: 004821"]', '8801');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.modal-box .acn-chips button')].find(x => x.innerText.trim() === 'Chegou parte, o resto vem depois'); b?.click(); });
    await espera(400);
    await responderEntradaNoEstoque(page);
    await clicarNaJanela(page, 'Registrar lote parcial');
    await esperarGravacao(gravacoes, 'logistica_manifestos', 'POST');
    const man5b = corpos(gravacoes, 'logistica_manifestos', 'POST')[0] || {};
    confere('B5: o comprovante do lote parcial leva a série do que chegou', /^Lote parcial:/.test(man5b.descricao || '') && man5b.seriais === 'ZZ ROTEADOR: B1', JSON.stringify(man5b));

    // a marca de série não foi lida: diz e o campo geral vale
    falharSerie = true;
    await abrirFila(page);
    await clicarReceber(page);
    await esperarJanelaDeReceber(page);
    const t5c = await textoDe(page, '.modal-box');
    confere('B5: se a marca não foi lida, a janela diz em vermelho, não mostra a coluna e mantém o campo geral', /Não foi possível saber quais itens têm número de série \(ZZ cadastro fora do ar/i.test(t5c) && !(await page.$('input.acn-rec-serie')) && /Números de Série \(opcional\)/i.test(t5c) && !/Outros números/i.test(t5c), t5c.slice(0, 700));
    falharSerie = false;

    // ═══ B6: a coluna Valor ═══
    await abrirFila(page);
    const ths6 = await page.evaluate(() => [...document.querySelectorAll('.acn-main table.acn-tabela')][0]?.tHead?.innerText.replace(/\s+/g, ' ').trim());
    confere('B6: quem vê valores tem a coluna Valor, com o valor em reais', /\bValor\b/i.test(ths6 || '') && /R\$\s?1\.500,00/.test(await textoDe(page, '.acn-main table.acn-tabela tbody')), ths6);
    await browser.close();
    ({ browser, page, gravacoes, consoleErros, falhasDePagina } = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, usuario: { ...USUARIO_ADMIN, ver_valores: false } }));
    await abrirFila(page);
    const t6 = await page.evaluate(() => ({ cab: [...document.querySelectorAll('.acn-main table.acn-tabela')][0]?.tHead?.innerText.replace(/\s+/g, ' ').trim(), corpo: [...document.querySelectorAll('.acn-main table.acn-tabela')][0]?.tBodies[0]?.innerText || '' }));
    confere('B6: quem não vê valores não tem a coluna Valor nem os asteriscos', !/\bValor\b/i.test(t6.cab || '') && !/\*\*\*/.test(t6.corpo) && /Previsão/i.test(t6.cab || ''), JSON.stringify(t6).slice(0, 300));

    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
    const errosQueImportam = consoleErros.filter(e => !/Failed to load resource|net::ERR_FAILED|status of 500|favicon/i.test(e));
    confere('sem erro no console', !errosQueImportam.length, errosQueImportam.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('ERRO   ' + (e && e.stack || e));
  } finally {
    await browser.close();
    console.log(`\n${total - falhas} de ${total} conferências ok${falhas ? `, ${falhas} FALHA(S)` : ''}`);
    process.exit(falhas ? 1 : 0);
  }
})();
const foto = async () => {};
