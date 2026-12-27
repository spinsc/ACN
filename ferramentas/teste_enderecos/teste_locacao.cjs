// Teste de NAVEGADOR da aba Telecom › Locação e da cobrança nas contas a receber (PLANO_LOCACAO_RADIOS.md, L1 a L4, 26 e 27/12/2026). Dados INVENTADOS; a leitura e toda gravação são respondidas pelo próprio teste
// (só se confere o que SERIA gravado). Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos da tela.
const path = require('path');
const { abrir, espera, esperarSistema, BASE, ID_ZZTESTE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 400) : '')); } };
const certo = body => ({ status: 200, body });
const HOJE = '2026-12-26';
const [C1, C2, C3, C4, C5, C9] = [1, 2, 3, 4, 5, 9].map(n => `00000000-0000-4000-8000-00000000000${n}`);

const radio = (id, serie, extra = {}) => ({ id, serie, modelo: 'Radio Inventado 500', item_id: null, observacao: null, ativo: true, fora_motivo: null, atualizado_em: '2026-12-20T10:00:00+00:00',
  contrato_id: null, contrato_numero: null, cliente_nome: null, desde: null, ultima_volta: null, ...extra });
const contrato = (id, numero, cliente, extra = {}) => ({ id, numero, empresa: 'ACN', cliente_id: 'cli-' + id, cliente_nome: cliente, preco_modo: 'por_radio', tem_preco: true, valor: 100,
  dia_vencimento: 10, inicio: '2026-10-01', fim_previsto: null, cobrar_desde: '2026-12-01', observacao: null, encerrado_em: null, cancelado_em: null, cancelado_motivo: null,
  atualizado_em: '2026-12-20T10:00:00+00:00', radios_fora: 0, movimentos: 0, acessorios_fora: 0, ...extra });

const RADIOS = [
  radio('r1', 'ZZ-001', { contrato_id: C1, contrato_numero: 'LC-0001', cliente_nome: 'SHOPPING INVENTADO', desde: '2026-10-02' }),
  radio('r2', 'ZZ-002', { contrato_id: C1, contrato_numero: 'LC-0001', cliente_nome: 'SHOPPING INVENTADO', desde: '2026-10-02' }),
  radio('r3', 'ZZ-003'), radio('r4', 'ZZ-004', { ultima_volta: '2026-12-10' }), radio('r5', 'ZZ-005', { ativo: false, fora_motivo: 'tela quebrada' }),
  radio('r6', 'ZZ-006', { conserto: { id: 'k6', os_numero: 'OS-0090/2026', os_status: 'Aprovado', desde: '2026-12-15', defeito: 'chiado' } }),
  radio('r7', 'ZZ-007', { conserto: { id: 'k7', os_numero: 'OS-0091/2026', os_status: 'Concluído', desde: '2026-12-15', defeito: 'nao liga' } }),
  radio('r8', 'ZZ-008', { perdido_em: '2026-12-01', perdido_motivo: 'cliente perdeu' }),
];
const CONTRATOS = [
  contrato(C1, 'LC-0001', 'SHOPPING INVENTADO', { radios_fora: 2, movimentos: 3, acessorios_fora: 4, proximo_preco: { valor: 120, preco_modo: 'por_radio', vale_desde: '2027-01-01' } }),
  contrato(C2, 'LC-0002', 'CONDOMINIO INVENTADO', { fim_previsto: '2026-11-30', preco_modo: 'fixo', valor: 900 }),
  contrato(C3, 'LC-0003', 'EMPRESA SEM PRECO INVENTADA', { tem_preco: false, valor: null, empresa: 'DETECH' }),
  contrato(C4, 'LC-0004', 'CLIENTE ENCERRADO INVENTADO', { encerrado_em: '2026-11-15' }),
  contrato(C5, 'LC-0005', 'HOTEL INVENTADO', { inicio: '2026-01-05', fim_previsto: '2027-01-10', reajuste_em: '2027-01-05', indice_reajuste: 'IPCA' }),
];
const DETALHE = {
  precos: [{ id: 'p1', preco_modo: 'por_radio', valor: 100, motivo: null, em: '2026-10-01T12:00:00+00:00', por: 'Pessoa Inventada', vale_desde: '2026-10-01' }],
  cobrancas: [{ id: 'k1', competencia: '2026-11-01', numero: 'TR-00001', situacao: 'aberto', valor: 200, conferir: true }],
  historico: [{ em: '2026-10-01T12:00:00+00:00', por: 'Pessoa Inventada', texto: 'Contrato criado' }, { em: '2026-10-02T12:00:00+00:00', por: 'Pessoa Inventada', texto: 'Saíram em 02/10/2026: ZZ-001, ZZ-002' }],
  movimentos: [
    { id: 'm1', radio_id: 'r1', serie: 'ZZ-001', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: null, cancelado_em: null, cancelado_motivo: null },
    { id: 'm2', radio_id: 'r2', serie: 'ZZ-002', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: null, cancelado_em: null, cancelado_motivo: null },
    { id: 'm3', radio_id: 'r4', serie: 'ZZ-004', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: '2026-12-10', cancelado_em: null, cancelado_motivo: null },
  ],
  acessorios: [{ id: 'a1', descricao: 'Bateria', tipo: 'saida', quantidade: 6, dia: '2026-10-02', cancelado_em: null, cancelado_motivo: null },
    { id: 'a2', descricao: 'Bateria', tipo: 'volta', quantidade: 2, dia: '2026-12-10', cancelado_em: null, cancelado_motivo: null }],
};

// a cobrança de novembro nas contas a receber (L3)
const CONTA = { id: 'rec1', numero: 'TR-00001', empresa: 'ACN', origem: 'locacao', chave: null, parcela_n: 1, parcela_numero: null, parcelas_total: null, cliente_id: 'cli-x', cliente_nome: 'SHOPPING INVENTADO',
  cliente_doc: '11222333000181', entre_empresas: false, nota_numero: null, nota_serie: null, nota_de_servico: false, emissao_dia: '2026-12-01', descricao: 'Locação de rádios LC-0001 · 11/2026', vencimento: '2027-01-10',
  vencimento_a_confirmar: false, valor: 200, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null,
  nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: '2026-12-01T09:00:00+00:00', orgao: false, aceite_dia: null, liquidacao_dia: null,
  bordero_id: null, bordero: null, bordero_situacao: null };
const COBRANCA = { id: 'k1', receber_id: 'rec1', contrato_id: C1, contrato: 'LC-0001', competencia: '2026-11-01', valor: 200, valor_de_hoje: 193.33, conferir: true,
  detalhe: { dias_no_mes: 30, radios: [{ serie: 'ZZ-001', modelo: 'Radio Inventado 500', dias: 30, de: '2026-11-01', ate: '2026-11-30' }], precos: [{ valor: 100, modo: 'por_radio', de: '2026-11-01', ate: '2026-11-30', unidades: 60 }] } };
const PENDENCIAS = [
  { contrato_id: C3, contrato: 'LC-0003', cliente_nome: 'EMPRESA SEM PRECO INVENTADA', empresa: 'DETECH', preco_modo: 'por_radio', inicio: '2026-10-01', sem_preco: ['11/2026'], a_gerar: [] },
  { contrato_id: C2, contrato: 'LC-0002', cliente_nome: 'CONDOMINIO INVENTADO', empresa: 'ACN', preco_modo: 'fixo', inicio: '2026-10-01', sem_preco: [], a_gerar: ['11/2026'] },
];

let estado = { verValores: true, podeGravar: true, falhaLeitura: false, recusa: null };
const leituraPedida = [];
const simular = (url, r) => {
  if (/rpc\/calendario_eventos/.test(url)) { const d = new Date(); const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return certo([{ fonte: 'locacao_fim', ref_id: C5, dia, hora: null, titulo: 'Fim previsto da locação LC-0005 · HOTEL INVENTADO', detalhe: 'Renove o fim previsto', responsavel: null, emails: [], nomes: [], perfis: [], aba_destino: 'telecom', concluido: false, alerta: false, extra: {} }]); }
  if (/rpc\/locacao_financeiro_ler/.test(url)) return estado.falhaCobranca ? { status: 500, body: { message: 'boom', code: 'XX000' } } : certo({ cobrancas: [COBRANCA], pendencias: PENDENCIAS });
  if (/rpc\/financeiro_receber_ler/.test(url)) {
    const p = JSON.parse((r && r.postData()) || '{}');
    return certo({ hoje: HOJE, inicio: '2026-12-01', prazos: [], medias: [], sem_xml: { total: 0, linhas: [] }, titulos: [p.p_ids ? { ...CONTA, historico: [{ em: '2026-12-01T09:00:00Z', por: 'Sistema', texto: 'Cobrança da locação LC-0001, competência 11/2026.' }], baixas: [] } : CONTA] });
  }
  if (/rpc\/locacao_radio_historico/.test(url)) return certo([{ dia: '2026-12-15', texto: 'Foi para o conserto (OS-0090/2026): chiado', por: 'Pessoa Inventada' }, { dia: '2026-10-01', texto: 'Cadastrado', por: 'Pessoa Inventada' }]);
  if (/rpc\/locacao_ler/.test(url)) {
    if (estado.falhaLeitura) return { status: 500, body: { message: 'connection reset', code: 'XX000' } };
    const p = JSON.parse((r && r.postData()) || '{}');
    leituraPedida.push(p.p_contrato || null);
    return certo({ hoje: HOJE, pode_gravar: estado.podeGravar, ver_valores: estado.verValores, radios: RADIOS,
      contratos: CONTRATOS.map(c => ({ ...c, valor: estado.verValores ? c.valor : null, proximo_preco: estado.verValores ? c.proximo_preco || null : null })),
      detalhe: p.p_contrato ? (p.p_contrato === C1 ? { ...DETALHE, precos: estado.verValores ? DETALHE.precos : null, cobrancas: DETALHE.cobrancas.map(k => ({ ...k, valor: estado.verValores ? k.valor : null })) } : { historico: [], movimentos: [], acessorios: [], cobrancas: [] }) : null });
  }
  if (/\/rest\/v1\/clientes\?/.test(url)) return certo([{ id: 'cli-novo', nome: 'CLIENTE NOVO INVENTADO', tipo: 'PJ', documento: null, empresa: null, empresa_id: null, telefones: [], emails: [], cidade: 'Cidade Inventada' }]);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/locacao_cobranca_conferir/.test(url)) return certo({ ok: true });
  if (/rpc\/locacao_(radio|contrato|movimento|conserto)_gravar/.test(url)) {
    if (estado.recusa) { const r = estado.recusa; estado.recusa = null; return { status: 400, body: r }; }
    return certo({ ok: true, id: C9, numero: 'LC-0009', criados: 2, os: ['OS-0099/2026'] });
  }
  return null;
};

const texto = page => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const tudo = page => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const clicar = (page, rotulo, dentro) => page.evaluate((r, d) => {
  const raiz = d ? [...document.querySelectorAll(d)].pop() : document;
  if (!raiz) return false;
  const b = [...raiz.querySelectorAll('button')].reverse().find(x => x.offsetParent && (x.innerText || '').trim().startsWith(r));
  if (b && !b.disabled) { b.click(); return true; } return false;
}, rotulo, dentro || null);
/** valor num campo do React (o `type` de data e de mês não aceita digitação igual em toda máquina) */
const preencher = (page, seletor, valor, n = 0) => page.evaluate((s, v, i) => {
  const el = [...document.querySelectorAll(s)][i];
  if (!el) return false;
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, seletor, valor, n);
const ir = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1000); };
const esperarTexto = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.body.innerText), { timeout: 30000 }, re);
const corpos = (gravacoes, re) => gravacoes.filter(g => re.test(g.url)).map(g => { try { return JSON.parse(g.corpo); } catch (e) { return g.corpo; } });
const abrirContrato = async (page, numero) => { await page.evaluate(n => [...document.querySelectorAll('.acn-vn-ld button')].find(b => b.innerText.includes(n)).click(), numero); await espera(900); };
const menu = async (page, aria, item) => {
  await page.evaluate(a => [...document.querySelectorAll(`button[aria-label="${a}"]`)].find(b => b.offsetParent).click(), aria); await espera(300);
  const achou = await page.evaluate(i => { const el = [...document.querySelectorAll('[role="menuitem"], .acn-menu-item, .acn-menu button')].find(x => x.offsetParent !== null && x.innerText.trim().startsWith(i)); if (el) { el.click(); return true; } return false; }, item);
  await espera(700); return achou;
};
const opcoesDaJanela = page => page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao')].map(x => x.innerText.trim()));
const desligado = (page, rotulo) => page.evaluate(r => [...document.querySelectorAll('.modal-overlay button')].some(b => b.innerText.trim().startsWith(r) && b.disabled), rotulo);
const foto = async (page, nome) => { if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, nome + '.png') }); };

(async () => {
  const ctx = await abrir({ simular, escritaSimulada: gravar });
  const { page, gravacoes, falhasDePagina } = ctx;
  try {
    // A) a aba e a lista
    await ir(page, '#/telecom/locacao');
    await esperarTexto(page, 'LC-0001');
    const lista = await page.evaluate(() => document.querySelector('.acn-vn-ld').innerText.replace(/\s+/g, ' '));
    confere('A1: a aba Locação abre pelo endereço, com os contratos', /LC-0001/.test(lista) && /SHOPPING INVENTADO/.test(lista));
    confere('A2: quem pede ação vem primeiro (vencido e sem preço)', lista.toUpperCase().indexOf('PEDE AÇÃO') >= 0 && lista.indexOf('LC-0002') < lista.indexOf('LC-0001') && lista.indexOf('LC-0003') < lista.indexOf('LC-0001'), lista);
    confere('A3: selos de prazo vencido e sem preço', /Prazo vencido/i.test(lista) && /Sem preço/i.test(lista), lista);
    confere('A5: o fim perto e o reajuste também pedem ação', /Vence em 15 dias/i.test(lista) && /Reajuste 05\/01/i.test(lista), lista);

    await clicar(page, 'DETECH', '[aria-label="Empresa do contrato"]'); await espera(500);
    const soDetech = await page.evaluate(() => document.querySelector('.acn-vn-ld').innerText);
    confere('A4: o filtro de empresa mostra só os contratos dela e vai ao endereço', /LC-0003/.test(soDetech) && !/LC-0001|LC-0002/.test(soDetech) && /empresa=DETECH/.test(page.url()), page.url());
    await clicar(page, 'Todas', '[aria-label="Empresa do contrato"]'); await espera(500);

    // B) o detalhe
    await abrirContrato(page, 'LC-0001');
    await esperarTexto(page, 'ZZ-002');
    let t = await texto(page);
    confere('B1: o detalhe mostra os rádios com o cliente, os que voltaram, os acessórios e o histórico',
      /Rádios com o cliente \(2\)/i.test(t) && /Já voltaram \(1\)/i.test(t) && /4 com o cliente/.test(t) && /Contrato criado/.test(t), t);
    confere('B2: quem vê valores vê o preço por rádio', /R\$ 100,00 por rádio\/mês/.test(t), t);
    confere('B3: pediu o detalhe só do contrato aberto', leituraPedida.includes(C1));
    confere('B4: o próximo preço marcado aparece', /A partir de 01\/01\/2027/i.test(t) && /R\$ 120,00 por rádio\/mês/.test(t), t);
    confere('B5: as cobranças do contrato aparecem, com a de "conferir" marcada', /11\/2026[\s\S]*TR-00001 · R\$ 200,00 · a receber/i.test(t) && /Conferir/i.test(t), t);
    confere('B6: o contrato aberto vai no endereço', page.url().includes('contrato=' + C1), page.url());
    await foto(page, 'locacao_contrato');

    // M) reajuste e fim do prazo perto (L4)
    await abrirContrato(page, 'LC-0005'); await espera(600);
    t = await texto(page);
    confere('M1: o reajuste diz o dia, o índice e o que fazer', /Reajuste: o contrato faz aniversário em 05\/01\/2027/.test(t) && /índice combinado: IPCA/.test(t) && /informe o mesmo valor, com o motivo/.test(t), t);
    confere('M2: o fim perto avisa e o índice aparece nos dados', /Vence em 15 dias o prazo do contrato \(10\/01\/2027\)/.test(t) && /Índice de reajuste/i.test(t), t);
    await foto(page, 'locacao_reajuste');
    await clicar(page, 'Informar o novo valor', '[data-teste="locacao-detalhe"]'); await espera(700);
    confere('M3: a data de partida é a do aniversário', await page.evaluate(() => document.querySelector('.modal-overlay input[type="date"]').value === '2027-01-05'));
    await clicar(page, 'Cancelar', '.modal-overlay'); await espera(500);
    await abrirContrato(page, 'LC-0001'); await esperarTexto(page, 'ZZ-002');

    // C) registrar saída: só os disponíveis
    await clicar(page, 'Registrar saída', '[data-teste="locacao-detalhe"]'); await espera(700);
    const naJanela = await page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao')].map(x => x.innerText.trim()));
    confere('C1: a saída oferece só os disponíveis (nem com cliente, nem fora de uso)', naJanela.some(x => x.includes('ZZ-003')) && naJanela.some(x => x.includes('ZZ-004')) && !naJanela.some(x => /ZZ-001|ZZ-005/.test(x)), JSON.stringify(naJanela));
    await preencher(page, '.modal-overlay input[type="date"]', '2026-12-05'); await espera(400);
    const antes = await page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao')].map(x => x.innerText.trim()));
    confere('C2: no dia 05/12 o ZZ-004 (voltou dia 10) não aparece', !antes.some(x => x.includes('ZZ-004')) && antes.some(x => x.includes('ZZ-003')), JSON.stringify(antes));
    await preencher(page, '.modal-overlay input[type="date"]', HOJE); await espera(400);
    await page.evaluate(() => { [...document.querySelectorAll('.modal-overlay .acn-loc-opcao input')].forEach(i => { if (/ZZ-00[34]/.test(i.parentElement.innerText)) i.click(); }); }); await espera(300);
    await clicar(page, 'Registrar saída de 2', '.modal-overlay'); await espera(1500);
    const sai = corpos(gravacoes, /movimento_gravar/)[0];
    confere('C3: manda ao banco a saída dos dois rádios', sai && sai.p.acao === 'saida' && sai.p.contrato_id === C1 && [...sai.p.radio_ids].sort().join() === 'r3,r4' && sai.p.dia === HOJE, JSON.stringify(sai));
    confere('C4: a janela fecha depois do sim do banco', await page.evaluate(() => !document.querySelector('.modal-overlay')));

    // D) volta e recusa do banco
    await clicar(page, 'Registrar volta', '[data-teste="locacao-detalhe"]'); await espera(700);
    await page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao input')].forEach(i => { if (/ZZ-002/.test(i.parentElement.innerText)) i.click(); })); await espera(300);
    estado.recusa = { code: 'LR004', message: 'Algum rádio já voltou ou não é deste contrato. Leia de novo.', details: null, hint: null };
    const lidas = leituraPedida.length;
    await clicar(page, 'Registrar volta de 1', '.modal-overlay'); await espera(1500);
    confere('D1: recusa do banco aparece em português, a janela fica e a tela lê de novo',
      /já voltou ou não é deste contrato/.test(await tudo(page)) && await page.evaluate(() => !!document.querySelector('.modal-overlay')) && leituraPedida.length > lidas);
    await clicar(page, 'Registrar volta de 1', '.modal-overlay'); await espera(1500);
    const volta = corpos(gravacoes, /movimento_gravar/).pop();
    confere('D2: manda a volta do movimento escolhido', volta && volta.p.acao === 'volta' && volta.p.movimento_ids.join() === 'm2', JSON.stringify(volta));

    // D3) o jeito do preço e o valor mudam juntos; na edição o jeito fica travado
    await clicar(page, 'Editar', '[data-teste="locacao-detalhe"]'); await espera(700);
    confere('D3: na edição de contrato com preço o jeito do preço fica travado', await page.evaluate(() => [...document.querySelectorAll('.modal-overlay [aria-label="Jeito do preço"] button')].every(b => b.disabled)));
    await clicar(page, 'Cancelar', '.modal-overlay'); await espera(500);
    await clicar(page, 'Mudar o preço', '[data-teste="locacao-detalhe"]'); await espera(700);
    await clicar(page, 'Valor fechado por mês', '.modal-overlay');
    confere('D4a: a mudança de preço pergunta a partir de quando vale, começando em hoje', await page.evaluate(h => document.querySelector('.modal-overlay input[type="date"]').value === h, HOJE));
    await page.type('.modal-overlay .acn-loc-form input.acn-input:not([inputmode]):not([type="date"])', 'passou a valor fechado');
    await preencher(page, '.modal-overlay input[type="date"]', '2026-09-30'); await espera(300);
    await clicar(page, 'Salvar', '.modal-overlay'); await espera(800);
    confere('D4b: data antes do início do contrato não grava', !corpos(gravacoes, /contrato_gravar/).length && /antes do início/.test(await tudo(page)));
    await preencher(page, '.modal-overlay input[type="date"]', '2027-01-01'); await espera(300);
    await foto(page, 'locacao_preco');
    await clicar(page, 'Salvar', '.modal-overlay'); await espera(1500);
    const preco = corpos(gravacoes, /contrato_gravar/)[0];
    confere('D4: a mudança de preço leva o jeito, o valor e o motivo', preco && preco.p.acao === 'preco' && preco.p.preco_modo === 'fixo' && Number(preco.p.valor) === 100 && preco.p.motivo === 'passou a valor fechado' && preco.p.vale_desde === '2027-01-01', JSON.stringify(preco));

    // E) novo contrato
    await clicar(page, 'Novo contrato'); await espera(700);
    await clicar(page, 'Criar contrato', '.modal-overlay'); await espera(500);
    confere('E1: nada vem escolhido; sem empresa não grava', /Escolha a empresa que aluga/.test(await tudo(page)) && !corpos(gravacoes, /contrato_gravar/).some(g => g.p.acao === 'criar'));
    await clicar(page, 'DETECH', '.modal-overlay');
    await page.type('.modal-overlay .acn-clu-campo', 'CLIENTE NOVO'); await espera(900);
    await page.evaluate(() => document.querySelector('.modal-overlay .acn-clu-sug').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(400);
    await clicar(page, 'Por rádio ao mês', '.modal-overlay');
    const moeda = await page.$('.modal-overlay input[inputmode="decimal"]'); await moeda.type('120');
    await page.type('.modal-overlay input[type="number"]', '15');
    await page.type('.modal-overlay input[placeholder="IPCA, IGP-M…"]', 'IGP-M');
    await preencher(page, '.modal-overlay input[type="date"]', '2026-03-01', 0); await espera(300);
    confere('E2: contrato antigo sugere cobrar a partir do mês atual', await page.evaluate(() => document.querySelector('.modal-overlay input[type="month"]').value === '2026-12'));
    await foto(page, 'locacao_novo_contrato');
    await clicar(page, 'Criar contrato', '.modal-overlay'); await espera(1500);
    const novo = corpos(gravacoes, /contrato_gravar/).pop();
    confere('E3: manda o contrato como foi preenchido', novo && novo.p.acao === 'criar' && novo.p.empresa === 'DETECH' && novo.p.cliente_id === 'cli-novo' && novo.p.preco_modo === 'por_radio'
      && novo.p.dia_vencimento === '15' && novo.p.inicio === '2026-03-01' && novo.p.cobrar_desde === '2026-12-01' && Number(novo.p.valor) === 120 && novo.p.indice_reajuste === 'IGP-M', JSON.stringify(novo));

    // F) rádios
    await clicar(page, 'Rádios'); await espera(900);
    t = await texto(page);
    confere('F1: a tabela diz onde está cada rádio', /ZZ-001.*SHOPPING INVENTADO/.test(t) && /Fora de uso/.test(t) && /tela quebrada/.test(t), t);
    confere('F2: os filtros contam por situação', /Disponíveis \(2\)/.test(t) && /Com cliente \(2\)/.test(t) && /Fora de uso \(1\)/.test(t), t);
    await foto(page, 'locacao_radios');
    await preencher(page, '.acn-vn-busca input', 'zz 002'); await espera(400);
    confere('F3: acha pelo número sem traço', await page.evaluate(() => [...document.querySelectorAll('[data-teste="locacao-radio"]')].map(x => x.innerText).join('|').includes('ZZ-002') && document.querySelectorAll('[data-teste="locacao-radio"]').length === 1));
    await preencher(page, '.acn-vn-busca input', ''); await espera(300);
    await clicar(page, 'Cadastrar rádios'); await espera(700);
    await page.type('.modal-overlay .acn-loc-form input', 'Radio Novo');
    await page.type('.modal-overlay textarea', 'ZZ-100\nZZ 101\nzz001'); await espera(500);
    confere('F4: série que já existe barra o cadastro e é dita em vermelho',
      /Já cadastrados: ZZ-001/.test(await tudo(page)) && await page.evaluate(() => [...document.querySelectorAll('.modal-overlay button')].some(b => /^Cadastrar/.test(b.innerText.trim()) && b.disabled)));
    await preencher(page, '.modal-overlay textarea', 'ZZ-100\nZZ 101'); await espera(400);
    await clicar(page, 'Cadastrar 2 rádios', '.modal-overlay'); await espera(1500);
    const cad = corpos(gravacoes, /radio_gravar/)[0];
    confere('F5: manda as duas séries com o modelo', cad && cad.p.acao === 'criar' && cad.p.series.join('|') === 'ZZ-100|ZZ 101' && cad.p.modelo === 'Radio Novo', JSON.stringify(cad));

    // G) sem "Ver valores"
    estado.verValores = false;
    await ir(page, '#/telecom/locacao'); await esperarTexto(page, 'LC-0001');
    await abrirContrato(page, 'LC-0001'); await esperarTexto(page, 'ZZ-002');
    t = await texto(page);
    confere('G1: sem "Ver valores" não aparece valor nem o botão de preço', !/R\$/.test(t) && /Informado/.test(t) && !/Mudar o preço/.test(t), t);
    await abrirContrato(page, 'LC-0003');
    confere('G2: contrato sem preço avisa em vermelho a quem pedir', /não será cobrado/.test(await texto(page)) && /Peça a quem tem "Ver valores"/.test(await texto(page)));
    estado.verValores = true;

    // J) troca, perda, conserto, achado e histórico (L2)
    await ir(page, '#/telecom/locacao'); await esperarTexto(page, 'LC-0001');
    await abrirContrato(page, 'LC-0001'); await esperarTexto(page, 'ZZ-002');
    await clicar(page, 'Trocar', '[data-teste="locacao-detalhe"]'); await espera(700);
    let ops = await opcoesDaJanela(page);
    confere('J1: a troca oferece só quem está disponível (nem conserto, nem perdido) e "sem substituto"', ops.some(x => /Sem substituto/.test(x)) && ops.some(x => x.includes('ZZ-003')) && !ops.some(x => /ZZ-00[125678]/.test(x)), JSON.stringify(ops));
    confere('J2: sem escolher o substituto a troca fica desligada', await desligado(page, 'Registrar troca'));
    await page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao input')].find(i => /ZZ-003/.test(i.parentElement.innerText)).click()); await espera(300);
    const movs = () => corpos(gravacoes, /movimento_gravar/).filter(g => g.p.acao === 'troca');
    await clicar(page, 'Registrar troca', '.modal-overlay'); await espera(800);
    confere('J3: sem defeito não grava e avisa', movs().length === 0 && /Descreva o defeito/.test(await tudo(page)));
    await page.type('.modal-overlay textarea', 'nao liga mais');
    await foto(page, 'locacao_troca');
    await clicar(page, 'Registrar troca', '.modal-overlay'); await espera(1500);
    const troca = movs()[0];
    confere('J4: manda o defeituoso, o substituto e o defeito', troca && troca.p.movimento_id === troca.p.movimento_id && troca.p.substituto_id === 'r3' && troca.p.defeito === 'nao liga mais' && troca.p.dia === HOJE && troca.p.contrato_id === C1, JSON.stringify(troca));
    confere('J5: o aviso diz o número da OS aberta', /OS-0099\/2026/.test(await tudo(page)));

    await clicar(page, 'Registrar volta', '[data-teste="locacao-detalhe"]'); await espera(700);
    confere('J6: antes de marcar não há pergunta de defeito', !(await page.evaluate(() => !!document.querySelector('[data-teste="locacao-defeitos"]'))));
    await page.evaluate(() => [...document.querySelectorAll('.modal-overlay .acn-loc-opcao input')].find(i => /ZZ-002/.test(i.parentElement.innerText)).click()); await espera(300);
    await page.type('.modal-overlay [data-teste="locacao-defeitos"] input', 'antena quebrada');
    await clicar(page, 'Registrar volta de 1', '.modal-overlay'); await espera(1500);
    const vd = corpos(gravacoes, /movimento_gravar/).filter(g => g.p.acao === 'volta').pop();
    confere('J7: a volta com defeito leva o defeito do movimento', vd && JSON.stringify(vd.p.defeitos) === JSON.stringify({ m2: 'antena quebrada' }), JSON.stringify(vd));

    confere('J8: o menu do rádio tem "Dar como perdido"', await menu(page, 'Mais ações do rádio ZZ-001', 'Dar como perdido'));
    await page.type('.modal-overlay input:not([type="date"])', 'cliente perdeu no evento');
    await clicar(page, 'Registrar perda', '.modal-overlay'); await espera(1500);
    const perda = corpos(gravacoes, /movimento_gravar/).filter(g => g.p.acao === 'perda')[0];
    confere('J9: a perda no contrato leva o movimento e o motivo', perda && perda.p.movimento_id === 'm1' && perda.p.motivo === 'cliente perdeu no evento' && perda.p.dia === HOJE, JSON.stringify(perda));

    await clicar(page, 'Rádios'); await espera(900);
    t = await texto(page);
    confere('J10: a situação mostra conserto, OS e perdido', /No conserto \(2\)/.test(t) && /Perdidos \(1\)/.test(t) && /OS-0090\/2026 · Aprovado/.test(t) && /cliente perdeu/.test(t), t);
    confere('J11: OS concluída pede "Confirmar a volta" em vermelho', await page.evaluate(() => [...document.querySelectorAll('[data-teste="locacao-radio"]')].find(x => /ZZ-007/.test(x.innerText)).innerText.toUpperCase().includes('CONFIRMAR A VOLTA')));
    await foto(page, 'locacao_radios_l2');
    const doRadio = (s, rotulo) => page.evaluate((serie, r) => { const tr = [...document.querySelectorAll('[data-teste="locacao-radio"]')].find(x => x.innerText.includes(serie)); const b = [...tr.querySelectorAll('button')].find(x => x.innerText.trim().startsWith(r)); if (b) b.click(); return !!b; }, s, rotulo);
    await doRadio('ZZ-006', 'Voltou do conserto'); await espera(700);
    confere('J12: com a OS ainda "Aprovado" não dá para confirmar a volta', await desligado(page, 'Confirmar a volta') && /ainda está em "Aprovado"/.test(await tudo(page)));
    await clicar(page, 'Cancelar', '.modal-overlay'); await espera(500);
    await doRadio('ZZ-007', 'Voltou do conserto'); await espera(700);
    confere('J13: com a OS concluída avisa que ela será encerrada', /encerrada como entregue/.test(await tudo(page)));
    await clicar(page, 'Confirmar a volta', '.modal-overlay'); await espera(1500);
    const vc = corpos(gravacoes, /conserto_gravar/)[0];
    confere('J14: manda a volta do conserto', vc && vc.p.acao === 'voltou' && vc.p.conserto_id === 'k7' && vc.p.dia === HOJE, JSON.stringify(vc));

    confere('J15: o rádio disponível pode ir ao conserto', await menu(page, 'Mais ações do rádio ZZ-004', 'Mandar para o conserto'));
    await page.type('.modal-overlay textarea', 'display apagado');
    await clicar(page, 'Abrir a OS', '.modal-overlay'); await espera(800);
    confere('J16: sem empresa escolhida não grava', corpos(gravacoes, /conserto_gravar/).filter(g => g.p.acao === 'enviar').length === 0 && /Escolha a empresa da OS/.test(await tudo(page)));
    await clicar(page, 'ACN', '.modal-overlay');
    await clicar(page, 'Abrir a OS', '.modal-overlay'); await espera(1500);
    const env = corpos(gravacoes, /conserto_gravar/).filter(g => g.p.acao === 'enviar')[0];
    confere('J17: manda o rádio, a empresa e o defeito', env && env.p.radio_id === 'r4' && env.p.empresa === 'ACN' && env.p.defeito === 'display apagado', JSON.stringify(env));

    await doRadio('ZZ-008', 'Achado'); await espera(700);
    await page.type('.acn-dialogo-campo', 'estava na gaveta');
    await page.evaluate(() => [...document.querySelectorAll('.acn-dialogo-rodape button')].pop().click()); await espera(1500);
    const ach = corpos(gravacoes, /radio_gravar/).filter(g => g.p.acao === 'achado')[0];
    confere('J18: achado leva o motivo', ach && ach.p.id === 'r8' && ach.p.motivo === 'estava na gaveta', JSON.stringify(ach));

    confere('J19: histórico abre pelo menu', await menu(page, 'Mais ações do rádio ZZ-006', 'Histórico'));
    await espera(500);
    const hist = await page.evaluate(() => (document.querySelector('[data-teste="locacao-historico"]') || {}).innerText || '');
    confere('J20: o histórico lista do mais novo ao mais antigo', /Foi para o conserto[\s\S]*Cadastrado/.test(hist), hist);
    await foto(page, 'locacao_historico');
    await clicar(page, 'Fechar', '.modal-overlay'); await espera(400);

    // K) a cobrança do lado do Financeiro (L3)
    await ir(page, '#/financeiro/contas-a-receber'); await esperarTexto(page, 'TR-00001');
    t = await texto(page);
    confere('K1: o que ficou sem preço é vermelho e o que falta gerar é dito', /Locação sem preço, não cobrada: LC-0003 EMPRESA SEM PRECO INVENTADA \(11\/2026\)/.test(t) && /próxima rodada do dia 1: LC-0002/.test(t), t);
    confere('K2: a conta diz o contrato e o mês, e pede conferir', /Locação de rádios LC-0001 · 11\/2026/.test(t) && /Conferir a locação/i.test(t) && await page.evaluate(() => !!document.querySelector('[data-teste="locacao-conferir"] button')), t);
    await page.evaluate(() => document.querySelector('[data-teste="locacao-conferir"] button').click()); await espera(1200);
    await page.waitForSelector('[data-teste="cobranca-da-locacao"]', { timeout: 20000 });
    const cob = await page.evaluate(() => document.querySelector('[data-teste="cobranca-da-locacao"]').innerText.replace(/\s+/g, ' '));
    confere('K3: a ficha mostra o contrato, a conta feita e os rádios', /LC-0001 · 11\/2026/.test(cob) && /R\$ 100,00 por rádio × 60 dia\(s\) de rádio ÷ 30/.test(cob) && /ZZ-001 · Radio Inventado 500 · 30 dia\(s\)/.test(cob) && /Abrir o contrato/.test(cob), cob);
    t = await texto(page);
    confere('K4: diz o que daria hoje e deixa corrigir o valor', /hoje daria R\$ 193,33/.test(t) && /Corrigir o valor/.test(t), t);
    await foto(page, 'locacao_financeiro');
    await clicar(page, 'Está certa, deixar assim'); await espera(1500);
    const conf = corpos(gravacoes, /cobranca_conferir/)[0];
    confere('K5: "está certa" manda a cobrança e o valor que foi visto', conf && conf.p.cobranca_id === 'k1' && conf.p.valor_de_hoje === 193.33, JSON.stringify(conf));
    // na Tabela a janela fecha depois de gravar; abre de novo pela faixa
    await espera(800);
    await page.evaluate(() => { const b = document.querySelector('[data-teste="locacao-conferir"] button'); if (b && !document.querySelector('[data-teste="cobranca-da-locacao"]')) b.click(); });
    await page.waitForSelector('[data-teste="cobranca-da-locacao"]', { timeout: 20000 });
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="cobranca-da-locacao"] button')].find(b => /Abrir o contrato/.test(b.innerText)).click());
    await esperarTexto(page, 'Rádios com o cliente'); await espera(800);
    confere('K6: abre o contrato na aba Locação do Telecom', /telecom\/locacao/.test(page.url()) && page.url().includes('contrato=' + C1) && /LC-0001/.test(await page.evaluate(() => (document.querySelector('[data-teste="locacao-detalhe"]') || {}).innerText || '')), page.url());
    estado.falhaCobranca = true;
    await ir(page, '#/financeiro/contas-a-receber'); await esperarTexto(page, 'TR-00001');
    t = await texto(page);
    confere('K7: se as cobranças não são lidas, a tela diz e não finge que está tudo certo', /Não foi possível ler as cobranças da locação/.test(t) && !/sem preço, não cobrada/.test(t), t);
    estado.falhaCobranca = false;

    // N) o aviso no Calendário abre o contrato
    await ir(page, '#/calendario'); await esperarTexto(page, 'Fim previsto da locação');
    await page.evaluate(() => { const hoje = document.querySelector('.acn-cal-dia.hoje'); hoje && hoje.click(); }); await espera(800);
    await page.evaluate(() => { const linha = [...document.querySelectorAll('button')].filter(b => b.innerText.trim() === 'Abrir' && b.offsetParent).find(b => /Fim previsto da locação/.test((b.closest('.acn-acoes-linha') || b).parentElement.innerText)); linha && linha.click(); });
    await espera(1500);
    confere('N1: o "Abrir" do Calendário leva ao contrato na aba Locação', /telecom\/locacao/.test(page.url()) && page.url().includes('contrato=' + C5), page.url());

    // H) leitura que falha
    estado.falhaLeitura = true;
    await ir(page, '#/telecom/locacao'); await espera(1500);
    t = await texto(page);
    confere('H1: leitura que falha é faixa vermelha e nunca "nenhum contrato"', /Não foi possível ler a locação/.test(t) && !/Nenhum contrato/.test(t), t);
    estado.falhaLeitura = false;
    confere('sem erro de página', !falhasDePagina.length, falhasDePagina.join(' | '));
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); await foto(page, 'locacao_erro'); }
  await ctx.browser.close();

  // ── celular ──
  const cel = await abrir({ simular, escritaSimulada: gravar, largura: 375, altura: 812, toque: true });
  try {
    await ir(cel.page, '#/telecom/locacao'); await esperarTexto(cel.page, 'LC-0001');
    const largo = () => cel.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    confere('I1: no celular a lista não estoura a largura', (await largo()) <= 1, await largo());
    await abrirContrato(cel.page, 'LC-0001'); await esperarTexto(cel.page, 'ZZ-002');
    confere('I2: no celular o contrato abre sem estourar a largura', (await largo()) <= 1, await largo());
    const fora = await cel.page.evaluate(() => [...document.querySelectorAll('[data-teste="locacao-detalhe"] button')].filter(b => b.offsetParent && b.getBoundingClientRect().right > window.innerWidth + 1).map(b => b.innerText));
    confere('I3: nenhum botão do contrato sai da tela', fora.length === 0, JSON.stringify(fora));
    await foto(cel.page, 'locacao_celular');
    await clicar(cel.page, 'Registrar saída', '[data-teste="locacao-detalhe"]'); await espera(700);
    const foraJ = await cel.page.evaluate(() => [...document.querySelectorAll('.modal-overlay button, .modal-overlay input')].filter(b => b.offsetParent && b.getBoundingClientRect().right > window.innerWidth + 1).length);
    confere('I4: a janela da saída cabe no celular', foraJ === 0, foraJ);
    await foto(cel.page, 'locacao_celular_saida');
    await clicar(cel.page, 'Cancelar', '.modal-overlay'); await espera(500);
    await ir(cel.page, '#/telecom/locacao?ver=radios'); await esperarTexto(cel.page, 'ZZ-007');
    confere('I5: no celular a lista de rádios não estoura a largura', (await largo()) <= 1, await largo());
    await foto(cel.page, 'locacao_celular_radios');
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); }
  await cel.browser.close();

  console.log(`\n${ok} OK, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
