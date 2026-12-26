// Teste de NAVEGADOR da aba Telecom › Locação (PLANO_LOCACAO_RADIOS.md, L1, 26/12/2026). Dados INVENTADOS; a leitura e toda gravação são respondidas pelo próprio teste
// (só se confere o que SERIA gravado). Rode com SEM_BANCO=1, BASE e NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos da tela.
const path = require('path');
const { abrir, espera, esperarSistema, BASE, ID_ZZTESTE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK     ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + String(extra).slice(0, 400) : '')); } };
const certo = body => ({ status: 200, body });
const HOJE = '2026-12-26';

const radio = (id, serie, extra = {}) => ({ id, serie, modelo: 'Radio Inventado 500', item_id: null, observacao: null, ativo: true, fora_motivo: null, atualizado_em: '2026-12-20T10:00:00+00:00',
  contrato_id: null, contrato_numero: null, cliente_nome: null, desde: null, ultima_volta: null, ...extra });
const contrato = (id, numero, cliente, extra = {}) => ({ id, numero, empresa: 'ACN', cliente_id: 'cli-' + id, cliente_nome: cliente, preco_modo: 'por_radio', tem_preco: true, valor: 100,
  dia_vencimento: 10, inicio: '2026-10-01', fim_previsto: null, cobrar_desde: '2026-12-01', observacao: null, encerrado_em: null, cancelado_em: null, cancelado_motivo: null,
  atualizado_em: '2026-12-20T10:00:00+00:00', radios_fora: 0, movimentos: 0, acessorios_fora: 0, ...extra });

const RADIOS = [
  radio('r1', 'ZZ-001', { contrato_id: 'c1', contrato_numero: 'LC-0001', cliente_nome: 'SHOPPING INVENTADO', desde: '2026-10-02' }),
  radio('r2', 'ZZ-002', { contrato_id: 'c1', contrato_numero: 'LC-0001', cliente_nome: 'SHOPPING INVENTADO', desde: '2026-10-02' }),
  radio('r3', 'ZZ-003'), radio('r4', 'ZZ-004', { ultima_volta: '2026-12-10' }), radio('r5', 'ZZ-005', { ativo: false, fora_motivo: 'tela quebrada' }),
];
const CONTRATOS = [
  contrato('c1', 'LC-0001', 'SHOPPING INVENTADO', { radios_fora: 2, movimentos: 3, acessorios_fora: 4 }),
  contrato('c2', 'LC-0002', 'CONDOMINIO INVENTADO', { fim_previsto: '2026-11-30', preco_modo: 'fixo', valor: 900 }),
  contrato('c3', 'LC-0003', 'EMPRESA SEM PRECO INVENTADA', { tem_preco: false, valor: null, empresa: 'DETECH' }),
  contrato('c4', 'LC-0004', 'CLIENTE ENCERRADO INVENTADO', { encerrado_em: '2026-11-15' }),
];
const DETALHE = {
  historico: [{ em: '2026-10-01T12:00:00+00:00', por: 'Pessoa Inventada', texto: 'Contrato criado' }, { em: '2026-10-02T12:00:00+00:00', por: 'Pessoa Inventada', texto: 'Saíram em 02/10/2026: ZZ-001, ZZ-002' }],
  movimentos: [
    { id: 'm1', radio_id: 'r1', serie: 'ZZ-001', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: null, cancelado_em: null, cancelado_motivo: null },
    { id: 'm2', radio_id: 'r2', serie: 'ZZ-002', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: null, cancelado_em: null, cancelado_motivo: null },
    { id: 'm3', radio_id: 'r4', serie: 'ZZ-004', modelo: 'Radio Inventado 500', saida_dia: '2026-10-02', volta_dia: '2026-12-10', cancelado_em: null, cancelado_motivo: null },
  ],
  acessorios: [{ id: 'a1', descricao: 'Bateria', tipo: 'saida', quantidade: 6, dia: '2026-10-02', cancelado_em: null, cancelado_motivo: null },
    { id: 'a2', descricao: 'Bateria', tipo: 'volta', quantidade: 2, dia: '2026-12-10', cancelado_em: null, cancelado_motivo: null }],
};

let estado = { verValores: true, podeGravar: true, falhaLeitura: false, recusa: null };
const leituraPedida = [];
const simular = (url, r) => {
  if (/rpc\/locacao_ler/.test(url)) {
    if (estado.falhaLeitura) return { status: 500, body: { message: 'connection reset', code: 'XX000' } };
    const p = JSON.parse((r && r.postData()) || '{}');
    leituraPedida.push(p.p_contrato || null);
    return certo({ hoje: HOJE, pode_gravar: estado.podeGravar, ver_valores: estado.verValores, radios: RADIOS,
      contratos: CONTRATOS.map(c => ({ ...c, valor: estado.verValores ? c.valor : null })), detalhe: p.p_contrato ? (p.p_contrato === 'c1' ? DETALHE : { historico: [], movimentos: [], acessorios: [] }) : null });
  }
  if (/\/rest\/v1\/clientes\?/.test(url)) return certo([{ id: 'cli-novo', nome: 'CLIENTE NOVO INVENTADO', tipo: 'PJ', documento: null, empresa: null, empresa_id: null, telefones: [], emails: [], cidade: 'Cidade Inventada' }]);
  return null;
};
const gravar = (url) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/locacao_(radio|contrato|movimento)_gravar/.test(url)) {
    if (estado.recusa) { const r = estado.recusa; estado.recusa = null; return { status: 400, body: r }; }
    return certo({ ok: true, id: 'c9', numero: 'LC-0009', criados: 2 });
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
    confere('B3: pediu o detalhe só do contrato aberto', leituraPedida.includes('c1'));
    await foto(page, 'locacao_contrato');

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
    confere('C3: manda ao banco a saída dos dois rádios', sai && sai.p.acao === 'saida' && sai.p.contrato_id === 'c1' && [...sai.p.radio_ids].sort().join() === 'r3,r4' && sai.p.dia === HOJE, JSON.stringify(sai));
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
    await page.type('.modal-overlay .acn-loc-form input.acn-input:not([inputmode])', 'passou a valor fechado');
    await clicar(page, 'Salvar', '.modal-overlay'); await espera(1500);
    const preco = corpos(gravacoes, /contrato_gravar/)[0];
    confere('D4: a mudança de preço leva o jeito, o valor e o motivo', preco && preco.p.acao === 'preco' && preco.p.preco_modo === 'fixo' && Number(preco.p.valor) === 100 && preco.p.motivo === 'passou a valor fechado', JSON.stringify(preco));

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
    await preencher(page, '.modal-overlay input[type="date"]', '2026-03-01', 0); await espera(300);
    confere('E2: contrato antigo sugere cobrar a partir do mês atual', await page.evaluate(() => document.querySelector('.modal-overlay input[type="month"]').value === '2026-12'));
    await foto(page, 'locacao_novo_contrato');
    await clicar(page, 'Criar contrato', '.modal-overlay'); await espera(1500);
    const novo = corpos(gravacoes, /contrato_gravar/).pop();
    confere('E3: manda o contrato como foi preenchido', novo && novo.p.acao === 'criar' && novo.p.empresa === 'DETECH' && novo.p.cliente_id === 'cli-novo' && novo.p.preco_modo === 'por_radio'
      && novo.p.dia_vencimento === '15' && novo.p.inicio === '2026-03-01' && novo.p.cobrar_desde === '2026-12-01' && Number(novo.p.valor) === 120, JSON.stringify(novo));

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
  } catch (e) { falhas++; console.log('FALHOU com erro: ' + e.message); }
  await cel.browser.close();

  console.log(`\n${ok} OK, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
