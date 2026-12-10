// Teste de NAVEGADOR da aba "Contas a pagar" do Financeiro (P1, 10/12/2026). TODA gravação é abortada ou respondida pelo próprio teste (padrão do projeto): só se confere o que SERIA gravado.
// Os títulos, as notas e os fornecedores são INVENTADOS (a leitura vem de um servidor de mentira). Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE,
// NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const HOJE = '2026-12-10';
let seq = 0;
const tit = (o = {}) => ({
  id: 'id-' + (++seq), numero: 'TP-9000' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null,
  credor_nome: 'ALFA PECAS INVENTADA', credor_doc: '99999999000188', entre_empresas: false, nota_numero: 5000 + seq, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: '2026-12-20',
  vencimento_original: '2026-12-20', vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null,
  cancelado_origem: null, criado_em: '2026-12-10T10:00:00Z', atualizado_em: '2026-12-10T10:00:00.12345' + seq + '+00:00', tipo_nota: 'revenda', pedidos: [], historico: null, nota: null, ...o,
});
const TITULOS = [
  tit({ vencimento: '2026-12-05', vencimento_original: '2026-12-05', valor: 1000, pedidos: [{ id: 'p1', numero: 'PC-00101' }] }),   // TP-90001 vencido
  tit({ vencimento: HOJE, valor: 250.5, credor_nome: 'BETA ELÉTRICA INVENTADA', credor_doc: '88888888000177' }),                    // TP-90002 hoje
  tit({ vencimento: '2026-12-15', valor: 300, empresa: 'DETECH' }),                                                                   // TP-90003 semana, DETECH
  tit({ origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, vencimento: '2026-12-30', vencimento_original: '2026-12-30', vencimento_a_confirmar: true, valor: 500 }),   // TP-90004 a confirmar
  tit({ chave: 'KDUAS', parcela_n: 1, parcelas_total: 2, vencimento: '2027-02-10', vencimento_original: '2027-02-10', valor: 400, nota_numero: 7777 }),                      // TP-90005
  tit({ chave: 'KDUAS', parcela_n: 2, parcela_numero: '002', parcelas_total: 2, vencimento: '2027-03-10', vencimento_original: '2027-03-10', valor: 400, nota_numero: 7777 }), // TP-90006
  tit({ origem: 'nota_sem_parcela', parcela_n: 0, vencimento: '2026-11-20', vencimento_a_confirmar: true, antes_do_inicio: true, valor: 80 }),   // TP-90007 antes do início
  tit({ situacao: 'cancelado', vencimento: '2026-12-01', cancelado_em: '2026-12-09T12:00:00Z', cancelado_origem: 'nota', cancelado_motivo: 'A nota foi cancelada na Fazenda.', valor: 999 }),          // TP-90008
  tit({ vencimento: '2026-12-20', valor: 70, entre_empresas: true, credor_nome: 'DETECH (outra empresa do grupo)' }),                // TP-90009 entre as empresas
];
const HISTORICO = [{ em: '2026-12-10T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota 5001.' }];
const LINHA_CONF = { pedido_id: 'p1', numero_pedido: 'PC-00101', numero_oc: 'OC-2026-0101', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA', cotacao_id: 'c1', fornecedor: 'ALFA PECAS INVENTADA',
  fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '5001', nf_numero: 5001, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'fora', diferenca_pct: -3, tolerancia_pct: 2,
  valor_pedido: 1030.93, valor_nota: 1000, qtd_itens: 1, qtd_esperada: 1, qtd_nota: 1, qtd_situacao: 'igual', empresa_diferente: false,
  notas: [{ chave: 'K1', numero: 5001, serie: 1, emissao_dia: '2026-12-01', emitente_nome: 'ALFA PECAS INVENTADA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-05T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1000 }] };

let modoLeitura = 'ok';     // 'ok' | 'erro'
let modoGravacao = 'ok';    // 'ok' | 'mudou'
const simular = (url, r) => {
  const certo = (body) => ({ status: 200, body });
  if (/rpc\/financeiro_titulos_ler/.test(url)) {
    if (modoLeitura === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    const corpo = JSON.parse(r.postData() || '{}');
    if (corpo.p_ids && corpo.p_ids.length) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: TITULOS.filter(t => corpo.p_ids.includes(t.id)).map(t => ({ ...t, historico: HISTORICO, nota: { emitente_nome: t.credor_nome, natureza: 'VENDA DE MERCADORIA', emissao_dia: t.emissao_dia, so_pdf: false, valor_nf: t.valor } })) });
    return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: TITULOS });
  }
  if (/rpc\/compras_conferencia(\?|$)/.test(url)) return certo({ tolerancia_pct: 2, ver_valores: true, linhas: [LINHA_CONF] });
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/financeiro_titulo_gravar/.test(url)) {
    if (modoGravacao === 'mudou') return { status: 400, body: { message: 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.', code: 'CP004' } };
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, id: p.id, numero: 'TP-9000x', numeros: p.acao === 'dividir' ? p.parcelas.map((_, i) => 'TP-9010' + i) : [], atualizado_em: '2026-12-10T11:00:00Z' } };
  }
  if (/rpc\/financeiro_titulos_refazer/.test(url)) return { status: 200, body: { notas: 208, criados: 0, cancelados: 0, reabertos: 0 } };
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' || ').replace(/\s+/g, ' '));
const titulosNaTela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-cap-tabela tbody tr[data-titulo]')].map(x => x.getAttribute('data-titulo')));
const kpi = (page, nome) => page.evaluate((n) => (document.querySelector(`[data-kpi="${n}"]`)?.innerText || '').replace(/\s+/g, ' '), nome);
const chip = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main .acn-fcad-barra button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
const abrirTitulo = (page, numero) => page.evaluate((n) => { const tr = document.querySelector(`tr[data-titulo="${n}"]`); const b = tr && tr.querySelector('button'); if (b) b.click(); return !!b; }, numero);
const botaoNaJanela = (page, rotulo) => page.evaluate((r) => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && [...c.querySelectorAll('button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const existeBotao = (page, rotulo) => page.evaluate((r) => [...document.querySelectorAll('.acn-fcad-box button, .acn-fcad-box-p button')].some(x => (x.innerText || '').trim().startsWith(r)), rotulo);
const fecharJanelas = async (page) => { for (let i = 0; i < 3; i++) { const f = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && c.querySelector('button[aria-label="Fechar"]'); if (b) { b.click(); return true; } return false; }); if (!f) break; await espera(200); } };
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); };
const porData = (page, seletor, valor) => page.evaluate((s, v) => { const el = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, seletor, valor);
const responderPergunta = async (page, valor) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300); if (valor != null) { await page.focus('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', valor); } await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario')); b && b.click(); }); await espera(600); };
const gravadas = (gravacoes, desde, nome) => gravacoes.slice(desde).filter(g => new RegExp('rpc/' + nome).test(g.url)).map(g => JSON.parse(g.corpo || '{}'));
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const abrirAba = async (page, consulta = '') => {
  await page.goto(BASE + '#/financeiro/contas-a-pagar' + consulta, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-contas-a-pagar]') && !/Lendo as contas a pagar/.test(document.body.innerText) && !!document.querySelector('.acn-cap-tabela'), { timeout: 30000 });
  await espera(500);
};

(async () => {
  const ctx = await abrir({ simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  const doSistema = (g) => /ver_como_encerrar|audit_log/.test(g.url);
  try {
    // ═══ S1: a aba abre no que está em aberto ═══
    await abrirAba(page);
    let t = await texto(page);
    confere('S1: a aba "Contas a pagar" existe e abre pelo endereço', /Contas a pagar/.test(t) && await page.evaluate(() => location.hash) === '#/financeiro/contas-a-pagar');
    confere('S1: "Em aberto" mostra os 7 títulos do período, do vencimento mais antigo', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001', 'TP-90002', 'TP-90003', 'TP-90009', 'TP-90004', 'TP-90005', 'TP-90006']), JSON.stringify(await titulosNaTela(page)));
    confere('S1: vencidos R$ 1.000,00 (1)', /R\$\s*1\.000,00/.test(await kpi(page, 'vencidos')) && /1 título/.test(await kpi(page, 'vencidos')), await kpi(page, 'vencidos'));
    confere('S1: vencem hoje R$ 250,50', /R\$\s*250,50/.test(await kpi(page, 'hoje')), await kpi(page, 'hoje'));
    confere('S1: próximos 7 dias R$ 300,00', /R\$\s*300,00/.test(await kpi(page, 'semana')), await kpi(page, 'semana'));
    confere('S1: próximos 30 dias conta a semana e o a confirmar, SEM o que é entre as empresas (R$ 800,00)', /R\$\s*800,00/.test(await kpi(page, 'mes')) && /2 título/.test(await kpi(page, 'mes')), await kpi(page, 'mes'));
    confere('S1: a confirmar conta só o do período (1)', /A confirmar\s*1/.test(await kpi(page, 'confirmar')), await kpi(page, 'confirmar'));
    const linhaEmp = await page.evaluate(() => document.querySelector('[data-total-por-empresa]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: total por empresa, o somado sem o que é entre as empresas, e o aviso do antes do início', /ACN\s*6 · R\$\s*2\.620,50/.test(linhaEmp) && /DETECH\s*1 · R\$\s*300,00/.test(linhaEmp) && /Somado\s*6 · R\$\s*2\.850,50/.test(linhaEmp) && /1 título\(s\) entre as empresas/.test(linhaEmp) && /1 antes do início/.test(linhaEmp), linhaEmp);
    const l4 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90004"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: o título a confirmar diz isso na linha e tem o botão "Confirmar…"', /Vencimento a confirmar/.test(l4) && /nota sem parcela no XML/.test(l4) && /Confirmar…/.test(l4), l4);
    const l1 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90001"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: o vencido diz há quantos dias e mostra o pedido ligado', /Vencido há 5 dias/.test(l1) && /PC-00101/.test(l1), l1);
    confere('S1: só olhar não grava nada', gravacoes.filter(g => !doSistema(g)).length === 0, JSON.stringify(gravacoes.filter(g => !doSistema(g)).map(g => g.url)));
    await foto(page, 's1-em-aberto');

    // ═══ S2: filtros ═══
    await chip(page, 'Vencidos'); await espera(300);
    confere('S2: "Vencidos" mostra o vencido', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001']), JSON.stringify(await titulosNaTela(page)));
    confere('S2: o filtro vai ao endereço', /mostrar=vencidos/.test(await page.evaluate(() => location.hash)));
    await chip(page, 'A confirmar'); await espera(300);
    confere('S2: "A confirmar" mostra só o do período', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90004']), JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'Antes do início'); await espera(300);
    confere('S2: "Antes do início" mostra o de novembro, com o selo neutro', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90007']) && /Antes do início · a confirmar/.test(await texto(page)), JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'Cancelados'); await espera(300);
    confere('S2: "Cancelados" mostra o cancelado', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90008']));
    await chip(page, 'Todos'); await espera(300);
    confere('S2: "Todos" mostra os 9, o cancelado por último', (await titulosNaTela(page)).length === 9 && (await titulosNaTela(page))[8] === 'TP-90008', JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'DETECH'); await espera(300);
    confere('S2: a empresa DETECH deixa o da DETECH, e vai ao endereço', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90003']) && /empresa=DETECH/.test(await page.evaluate(() => location.hash)));
    await chip(page, 'Todas'); await espera(200);
    await escrever(page, 'input[aria-label="Buscar título"]', 'beta eletrica'); await espera(300);
    confere('S2: a busca sem acento acha o fornecedor', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90002']), JSON.stringify(await titulosNaTela(page)));
    await escrever(page, 'input[aria-label="Buscar título"]', 'PC-00101'); await espera(300);
    confere('S2: a busca pelo pedido acha o título', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001']));
    await escrever(page, 'input[aria-label="Buscar título"]', ''); await espera(200);
    await porData(page, 'input[aria-label="Vencimento a partir de"]', '2026-12-10'); await porData(page, 'input[aria-label="Vencimento até"]', '2026-12-20'); await espera(300);
    confere('S2: o período de vencimento inclui as duas pontas', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90002', 'TP-90003', 'TP-90009']), JSON.stringify(await titulosNaTela(page)));
    const rodape = await page.evaluate(() => document.querySelector('.acn-cap-tabela tfoot')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S2: o rodapé soma o que está na tela', /3 título\(s\)/.test(rodape) && /R\$\s*620,50/.test(rodape), rodape);

    // ═══ S3: confirmar o vencimento do título a confirmar ═══
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    let j = await janela(page);
    confere('S3: a janela mostra o fornecedor, a nota, o vencimento a confirmar e o histórico', /ALFA PECAS INVENTADA/.test(j) && /Vencimento a confirmar/.test(j) && /Nasceu da parcela 001/.test(j) && /Nenhum pedido ligado/.test(j), j.slice(0, 600));
    confere('S3: o título da nota sem parcela oferece confirmar, dividir e cancelar; não oferece reabrir', await existeBotao(page, 'Confirmar o vencimento') && await existeBotao(page, 'Dividir em parcelas') && await existeBotao(page, 'Cancelar o título') && !(await existeBotao(page, 'Reabrir')));
    await botaoNaJanela(page, 'Confirmar o vencimento'); await page.waitForSelector('#cap-venc'); await espera(300);
    j = await janela(page);
    confere('S3: confirmar o provisório não pede motivo', /Observação \(opcional\)/i.test(j), j.slice(-500));
    await porData(page, '#cap-venc', '2026-12-28');
    let antes = gravacoes.length;
    await botaoNaJanela(page, 'Confirmar o vencimento'); await espera(1200);
    let g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S3: grava pela função, com o carimbo que a tela leu e o dia novo', g.length === 1 && g[0].p.acao === 'vencimento' && g[0].p.vencimento === '2026-12-28' && g[0].p.atualizado_em === TITULOS[3].atualizado_em && g[0].p.id === TITULOS[3].id, JSON.stringify(g));
    t = await texto(page);
    confere('S3: diz o que fez e fecha as janelas', /TP-90004: vencimento confirmado para 28\/12\/2026/.test(t) && !(await page.$('.acn-fcad-box')), t.slice(0, 300));

    // ═══ S4: mudar um vencimento que veio da nota pede motivo ═══
    await abrirTitulo(page, 'TP-90001'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    j = await janela(page);
    confere('S4: o título ligado a um pedido mostra a conferência da nota com o pedido', /PC-00101/.test(j) && /Fora −3%/.test(j), j.slice(0, 900));
    confere('S4: o título da parcela não oferece dividir', !(await existeBotao(page, 'Dividir em parcelas')));
    await botaoNaJanela(page, 'Mudar o vencimento'); await page.waitForSelector('#cap-venc'); await espera(300);
    await porData(page, '#cap-venc', '2026-12-12');
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(500);
    j = await janela(page);
    confere('S4: sem motivo, diz o que falta e não grava', /Diga o motivo de mudar um vencimento/.test(j) && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0, j.slice(-400));
    await page.type('#cap-motivo', 'boleto veio com outro dia');
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S4: com motivo, grava o dia e o motivo', g.length === 1 && g[0].p.vencimento === '2026-12-12' && g[0].p.motivo === 'boleto veio com outro dia', JSON.stringify(g));

    // ═══ S5: dividir em parcelas ═══
    await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Dividir em parcelas'); await page.waitForSelector('#cap-qtd'); await espera(300);
    await escrever(page, '#cap-qtd', '3'); await porData(page, '#cap-prim', '2026-12-20'); await escrever(page, '#cap-int', '15');
    await botaoNaJanela(page, 'Montar parcelas iguais'); await espera(400);
    const valores = await page.evaluate(() => [...document.querySelectorAll('.acn-cap-parcelas tbody tr')].map(tr => [tr.querySelector('input[type=date]').value, tr.querySelector('.acn-cap-valor').value]));
    confere('S5: monta 3 parcelas iguais a cada 15 dias, a última com o resto dos centavos', JSON.stringify(valores) === JSON.stringify([['2026-12-20', '166,66'], ['2027-01-04', '166,66'], ['2027-01-19', '166,68']]), JSON.stringify(valores));
    confere('S5: a soma confere com o título', /R\$\s*500,00/.test(await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]')?.innerText || '')));
    await escrever(page, '.acn-cap-parcelas tbody tr:nth-child(3) .acn-cap-valor', '100'); await espera(300);
    confere('S5: a soma errada aparece em vermelho, com quanto falta', /faltam R\$\s*66,68/.test(await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]')?.innerText || '')) && await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]').classList.contains('acn-txt-erro')));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Dividir em 3 parcelas'); await espera(500);
    confere('S5: com a soma errada não grava', gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0 && /não é o valor do título/.test(await janela(page)));
    await escrever(page, '.acn-cap-parcelas tbody tr:nth-child(3) .acn-cap-valor', '166,68'); await espera(300);
    await botaoNaJanela(page, 'Dividir em 3 parcelas'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S5: grava as 3 parcelas com o dia e o valor de cada uma', g.length === 1 && g[0].p.acao === 'dividir' && JSON.stringify(g[0].p.parcelas) === JSON.stringify([{ vencimento: '2026-12-20', valor: '166.66' }, { vencimento: '2027-01-04', valor: '166.66' }, { vencimento: '2027-01-19', valor: '166.68' }]), JSON.stringify(g));
    confere('S5: diz os números novos', /dividido em 3 parcelas: TP-90100, TP-90101, TP-90102/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S6: cancelar pede motivo ═══
    await abrirTitulo(page, 'TP-90002'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'abc');
    confere('S6: motivo curto não grava e diz o porquê', gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0 && /5 letras ou mais\). Nada foi gravado/.test(await janela(page)), (await janela(page)).slice(0, 300));
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'pago no cartão da empresa');
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S6: com motivo, grava o cancelamento', g.length === 1 && g[0].p.acao === 'cancelar' && g[0].p.motivo === 'pago no cartão da empresa', JSON.stringify(g));

    // ═══ S7: o cancelado pelo sistema não se reabre à mão; os títulos da mesma nota aparecem juntos ═══
    await abrirAba(page, '?mostrar=todos');
    await abrirTitulo(page, 'TP-90008'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S7: o cancelado pela nota diz quem cancelou e não tem Reabrir nem ações', /Cancelado pelo sistema, por causa da nota: A nota foi cancelada na Fazenda/.test(j) && !(await existeBotao(page, 'Reabrir')) && !(await existeBotao(page, 'Cancelar o título')), j.slice(0, 400));
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90005'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S7: a janela mostra os outros títulos da mesma nota', /Os títulos desta nota/i.test(j) && /TP-90006/.test(j) && /parcela 2 de 2/.test(j), j.slice(0, 800));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-cap-link')].find(x => x.innerText === 'TP-90006'); b && b.click(); }); await espera(700);
    confere('S7: clicar no outro título abre a janela dele', /Título TP-90006/.test(await janela(page)));
    await fecharJanelas(page);

    // ═══ S8: o banco recusa porque o título mudou ═══
    modoGravacao = 'mudou';
    await abrirTitulo(page, 'TP-90003'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'duplicado no Focco');
    j = await janela(page);
    confere('S8: a recusa do banco aparece em vermelho, com "Fechar e ler de novo"', /Este título mudou depois que você o abriu/.test(j) && await existeBotao(page, 'Fechar e ler de novo'), j.slice(0, 400));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Fechar e ler de novo'); await espera(1200);
    confere('S8: "Fechar e ler de novo" fecha a janela e lê a lista de novo, sem gravar', !(await page.$('.acn-fcad-box')) && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0);
    modoGravacao = 'ok';

    // ═══ S9: conferir com as notas ═══
    antes = gravacoes.length;
    await chip(page, 'Conferir com as notas'); await responderPergunta(page, null); await espera(800);
    confere('S9: "Conferir com as notas" pergunta antes e diz o resultado', gravadas(gravacoes, antes, 'financeiro_titulos_refazer').length === 1 && /208 nota\(s\) conferida\(s\): os títulos já estavam de acordo com as notas/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S10: leitura que falha não vira "nenhum título" ═══
    modoLeitura = 'erro';
    await page.goto(BASE + '#/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => /Não foi possível ler as contas a pagar/.test(document.body.innerText), { timeout: 30000 }); await espera(300);
    t = await texto(page);
    confere('S10: a leitura que falha avisa em vermelho, os números ficam "—" e nada diz "nenhum título"', /Não foi possível ler as contas a pagar/.test(t) && /sem leitura/.test(t) && /As contas a pagar não foram lidas/.test(t) && !/Nenhum título/.test(t), t.slice(0, 400));
    modoLeitura = 'ok';

    // ═══ S11: telas estreitas ═══
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      confere(`S11: ${largura} px: a página não ganha rolagem lateral`, await semRolagemLateral(page));
      await foto(page, 's11-lista-' + largura);
      await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
      await botaoNaJanela(page, 'Dividir em parcelas'); await page.waitForSelector('#cap-qtd'); await espera(400);
      const fora = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; return caixas.flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.innerText || e.getAttribute('aria-label') || e.id); }).slice(0, 4); });
      confere(`S11: ${largura} px: nada das janelas passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's11-divisao-' + largura);
      await fecharJanelas(page);
    }
    await page.setViewport({ width: 1500, height: 900 });

    const graves = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of [45]\d\d|Histórico de alterações NÃO gravado/.test(e));
    confere('sem erro de console nem exceção de página', graves.length === 0 && falhasDePagina.length === 0, JSON.stringify([graves.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
    await foto(page, 'excecao').catch(() => {});
  } finally {
    await ctx.browser.close();
  }

  // ═══ S12: quem tem o Financeiro mas não vê valores não tem a aba ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: false },
    simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  try {
    const p = semValores.page;
    await p.goto(BASE + '#/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' }); await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p);
    await p.waitForFunction(() => /Centros de custo/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 30000 }); await espera(1500);
    const abas = await p.evaluate(() => [...document.querySelectorAll('.acn-main [role="tab"], .acn-main .acn-abas button')].map(x => x.innerText.trim()));
    const leu = semValores.gravacoes.filter(g => !/ver_como_encerrar|audit_log/.test(g.url)).length === 0 && !(await p.$('[data-contas-a-pagar]'));
    confere('S12: sem "Ver valores" a aba não aparece e o endereço não abre a lista', !abas.some(a => /Contas a pagar/.test(a)) && leu, JSON.stringify(abas));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S12): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
