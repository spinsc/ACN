// Teste de NAVEGADOR da aba "Contas a receber" do Financeiro (R1 e R2, 24/12/2026). TODA gravação é abortada ou respondida pelo próprio teste: só se confere o que SERIA gravado.
// Clientes, notas e contas são INVENTADOS (a leitura vem de um servidor de mentira). Rode com SEM_BANCO=1 (ver LEIA-ME.md): servidor de desenvolvimento DESTA pasta de pé, BASE,
// NODE_PATH com puppeteer-core. FOTOS=<pasta> guarda as fotos.
const path = require('path');
const fsx = require('fs'); const os = require('os');
const PDF = path.join(os.tmpdir(), 'zz-comprovante-inventado.pdf'); fsx.writeFileSync(PDF, '%PDF-1.4 comprovante inventado');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';
const HOJE = '2026-12-24';

let seq = 0;
const conta = (o = {}) => ({
  id: 'id-' + (++seq), numero: 'TR-9000' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null,
  cliente_nome: 'PREFEITURA INVENTADA', cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1600 + seq, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02',
  descricao: null, vencimento: '2027-01-15', vencimento_a_confirmar: false, valor: 1000, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira',
  conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null,
  recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: '2026-12-24T10:00:00.12345' + seq + '+00:00', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, ...o,
});
const CONTAS = [
  conta({ vencimento: '2026-12-20', valor: 1000 }),                                                                                           // TR-90001 vencida há 4 dias
  conta({ vencimento: '2026-12-28', valor: 500, empresa: 'DETECH', cliente_nome: 'TELECOM INVENTADA', cliente_doc: '99888777000166' }),     // TR-90002 7 dias
  conta({ vencimento: null, valor: 700, vencimento_a_confirmar: true, origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null }),    // TR-90003 sem data
  conta({ vencimento: '2027-02-10', valor: 3000, onde: 'antecipado', conta_id: 'C-ACN1', antecipado_em: '2026-12-10', antecipacao_taxa: 90, antecipacao_liquido: 2910 }),   // TR-90004
  conta({ vencimento: '2027-01-05', valor: 2000, recebido: 600, retido: 117.3 }),                                                              // TR-90005 parcial: falta 1282,70
  conta({ vencimento: '2026-11-20', valor: 80, antes_do_inicio: true }),                                                                        // TR-90006
  conta({ vencimento: '2027-01-20', valor: 70, entre_empresas: true, cliente_nome: 'DETECH (outra empresa do grupo)', cliente_doc: '22333444000155' }),   // TR-90007
  conta({ situacao: 'recebido', valor: 50, recebido: 50 }),                                                                                    // TR-90008
];
const BAIXAS = [{ id: 'b-1', dia: '2026-12-15', conta_id: 'C-ACN1', recebido: 600, retido: 117.3, desconto: 0, juros: 0, observacao: 'imposto na fonte', por: 'Pessoa do Financeiro', estornada_em: null, estorno_motivo: null, comprovante: null, comprovante_nome: null }];
const HISTORICO = [{ em: '2026-12-10T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota 1600.' }];
const PRAZOS = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA INVENTADA', prazo_dias: 45, sobrepoe_nota: true, orgao_publico: false }];
// R2: o órgão público (dados à parte, para não mudar as contas das cenas acima)
const ORGAOS = [
  conta({ id: 'or1', numero: 'TR-80001', orgao: true, emissao_dia: '2026-12-02', vencimento: '2027-01-01', vencimento_a_confirmar: true, origem: 'nota_sem_parcela' }),
  conta({ id: 'or2', numero: 'TR-80002', orgao: true, emissao_dia: '2026-12-05', aceite_dia: '2026-12-15', vencimento: '2027-01-14', valor: 900 }),
  conta({ id: 'or3', numero: 'TR-80003', cliente_nome: 'EMPRESA COMUM INVENTADA', cliente_doc: '44555666000177', valor: 100 }),
];
const PRAZOS_ORGAO = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA INVENTADA', prazo_dias: 30, sobrepoe_nota: true, orgao_publico: true }];
const MEDIAS = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA INVENTADA', contas: 2, dias_emissao: 41, dias_aceite: 28 }, { documento: '55666777000188', cliente_nome: 'CAMARA INVENTADA', contas: 1, dias_emissao: 19, dias_aceite: null }];
const baixaDe = (id, extra = {}) => ({ id, dia: '2026-12-20', conta_id: 'C-ACN1', recebido: 100, retido: 0, desconto: 0, juros: 0, observacao: null, por: 'Pessoa do Financeiro', estornada_em: null, estorno_motivo: null, comprovante: null, comprovante_nome: null, ...extra });
const BAIXAS_ORGAO = [baixaDe('b-sem'), baixaDe('b-com', { comprovante: 'privado:contas-a-receber/or2/recibo.pdf', comprovante_nome: 'recibo.pdf' })];
const SEM_XML = { total: 2, linhas: [{ empresa: 'ACN', numero: 4321, servico: false, dia: '2026-12-05', ops: 'A9999.2612/01' }, { empresa: 'ACN', numero: 77, servico: true, dia: '2026-12-09', ops: 'A9998.2612' }] };
const conta_banco = (id, empresa, apelido, ativo = true) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: '1', tipo: 'corrente', chave_pix: null, observacao: null, ativo });
const BANCOS = [conta_banco('C-ACN1', 'ACN', 'BB ACN'), conta_banco('C-ACN2', 'ACN', 'Sicredi ACN'), conta_banco('C-DET', 'DETECH', 'Sicredi DETECH'), conta_banco('C-OFF', 'ACN', 'Conta antiga', false)];

let modoLeitura = 'ok';   // 'ok' | 'erro'
let modoGravar = 'ok';    // 'ok' | 'mudou'
let modoDados = 'geral';  // 'geral' | 'orgao'
const arquivos = [];      // o que subiria para o armazenamento
const simular = (url, r) => {
  const certo = (body) => ({ status: 200, body });
  if (/rpc\/financeiro_receber_ler/.test(url)) {
    if (modoLeitura === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    const corpo = JSON.parse(r.postData() || '{}');
    const lista = modoDados === 'orgao' ? ORGAOS : CONTAS;
    const prazos = modoDados === 'orgao' ? PRAZOS_ORGAO : PRAZOS;
    const medias = modoDados === 'orgao' ? MEDIAS : [];
    const baixasDe = id => (id === 'id-5' ? BAIXAS : id === 'or2' ? BAIXAS_ORGAO : []);
    if (corpo.p_ids && corpo.p_ids.length) return certo({ hoje: HOJE, inicio: '2026-12-01', prazos, medias: [], sem_xml: { total: 0, linhas: [] }, titulos: lista.filter(t => corpo.p_ids.includes(t.id)).map(t => ({ ...t, historico: HISTORICO, baixas: baixasDe(t.id) })) });
    return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: lista, prazos, medias, sem_xml: modoDados === 'orgao' ? { total: 0, linhas: [] } : SEM_XML });
  }
  if (/\/rest\/v1\/contas_bancarias/.test(url)) return certo(BANCOS);
  if (/\/rest\/v1\/financeiro_receber/.test(url)) return { status: 200, headers: { 'content-range': '0-0/1' }, body: [] };
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/\/storage\/v1\/object\/sign\//.test(url)) return { status: 200, body: { signedURL: '/object/sign/acn-privado/x?token=inventado' } };
  if (/\/storage\/v1\/object\/acn-privado\//.test(url)) { arquivos.push(decodeURIComponent(url)); return { status: 200, body: { Key: 'acn-privado/x', Id: 'arquivo-inventado' } }; }
  if (/rpc\/financeiro_receber_gravar/.test(url)) {
    if (modoGravar === 'mudou') return { status: 400, body: { message: 'Alguém mexeu nesta conta. Leia de novo e confira.', code: 'CR004' } };
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, id: p.id || 'novo', numero: p.acao === 'manual' ? 'TR-99999' : 'TR-9000x', recalculadas: p.acao === 'prazo' ? 3 : 0 } };
  }
  if (/rpc\/financeiro_receber_refazer/.test(url)) return { status: 200, body: { notas: 12, criados: 2, cancelados: 0, nao_lidas: 0 } };
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' || ').replace(/\s+/g, ' '));
const naTela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-cap-tabela tbody tr[data-conta]')].map(x => x.getAttribute('data-conta')));
const kpi = (page, nome) => page.evaluate((n) => (document.querySelector(`[data-kpi="${n}"]`)?.innerText || '').replace(/\s+/g, ' '), nome);
// os filtros são listas numa linha só (identidade visual): escolhe pelo texto da opção
const escolher = async (page, qual, valor) => { await page.select(`select[aria-label="${qual}"]`, valor); await espera(300); };
const abrirConta = (page, numero) => page.evaluate((n) => { const tr = document.querySelector(`tr[data-conta="${n}"]`); const b = tr && tr.querySelector('button'); if (b) b.click(); return !!b; }, numero);
const botaoNaJanela = (page, rotulo) => page.evaluate((r) => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && [...c.querySelectorAll('button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const botaoNaBarra = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const fecharJanelas = async (page) => { for (let i = 0; i < 4; i++) { const f = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && c.querySelector('button[aria-label="Fechar"]'); if (b) { b.click(); return true; } return false; }); if (!f) break; await espera(250); } };
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); };
const porData = (page, seletor, valor) => page.evaluate((s, v) => { const el = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, seletor, valor);
const responderPergunta = async (page, valor) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300); if (valor != null) { await page.focus('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', valor); } await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario')); b && b.click(); }); await espera(600); };
const pedidos = (gravacoes, desde) => gravacoes.slice(desde).filter(g => /rpc\/financeiro_receber_gravar/.test(g.url)).map(g => JSON.parse(g.corpo || '{}').p);
// espera o pedido sair (até 10 s) em vez de um tempo fixo: o servidor de desenvolvimento frio demora na primeira gravação
const esperarPedido = async (gravacoes, desde) => { for (let i = 0; i < 100 && !pedidos(gravacoes, desde).length; i++) await espera(100); await espera(500); };
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const abrirAba = async (page, consulta = '') => {
  await page.goto(BASE + '#/financeiro/contas-a-receber' + consulta, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-contas-a-receber]') && !/Lendo as contas a receber/.test(document.body.innerText) && !!document.querySelector('.acn-cap-tabela'), { timeout: 30000 });
  await espera(600);
};

(async () => {
  const ctx = await abrir({ simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // S1: a aba abre no que está em aberto
    await abrirAba(page);
    let t = await texto(page);
    confere('S1: a aba existe e abre pelo endereço', /Contas a receber/.test(t) && await page.evaluate(() => location.hash) === '#/financeiro/contas-a-receber');
    confere('S1: a aba mostra o número de vencidas em vermelho', await page.evaluate(() => { const b = [...document.querySelectorAll('[role="tab"]')].find(x => x.innerText.includes('Contas a receber')); return !!b && /1/.test(b.innerText) && b.className.includes('alerta'); }));
    confere('S1: "Em aberto" traz as 6 do período, a sem data primeiro', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90003', 'TR-90001', 'TR-90002', 'TR-90005', 'TR-90007', 'TR-90004']), JSON.stringify(await naTela(page)));
    // 1000 (vencida) + 500 (DETECH) + 700 (sem data) + 1282,70 (parcial) = 3482,70; a de 70 (entre as duas) e a antecipada ficam fora
    confere('S1: a receber R$ 3.482,70 em 4 contas, sem a antecipada e sem o entre as empresas', /R\$\s*3\.482,70/.test(await kpi(page, 'areceber')) && /4 conta/.test(await kpi(page, 'areceber')), await kpi(page, 'areceber'));
    confere('S1: vencidas R$ 1.000,00', /R\$\s*1\.000,00/.test(await kpi(page, 'vencidas')), await kpi(page, 'vencidas'));
    confere('S1: antecipadas R$ 3.000,00 à parte', /R\$\s*3\.000,00/.test(await kpi(page, 'antecipadas')), await kpi(page, 'antecipadas'));
    confere('S1: a confirmar 1', /A confirmar\s*1/.test(await kpi(page, 'confirmar')), await kpi(page, 'confirmar'));
    const l5 = await page.evaluate(() => document.querySelector('tr[data-conta="TR-90005"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: a parcial mostra o que falta e o valor cheio', /R\$\s*1\.282,70/.test(l5) && /de R\$\s*2\.000,00/.test(l5), l5);
    const l3 = await page.evaluate(() => document.querySelector('tr[data-conta="TR-90003"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: a sem data avisa para definir o prazo', /Sem data: defina o prazo/.test(l3), l3);
    confere('S1: a faixa conta as notas sem XML', /2 nota\(s\) informada\(s\) nas OPs ainda não têm o XML/.test(t), t.slice(0, 600));
    confere('S1: só olhar não grava nada', gravacoes.filter(g => !/audit_log|ver_como_encerrar/.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.url)));
    confere('S1: sem rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'r1-em-aberto');

    // S2: filtros
    await escolher(page, 'Mostrar', 'vencidas');
    confere('S2: "Vencidas" mostra a vencida', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90001']), JSON.stringify(await naTela(page)));
    confere('S2: o filtro vai ao endereço', /mostrar=vencidas/.test(await page.evaluate(() => location.hash)));
    await page.click('[data-kpi="vencidas"]'); await espera(300);
    confere('S2: clicar de novo no número volta ao que está em aberto', (await naTela(page)).length === 6);
    await page.click('[data-kpi="vencidas"]'); await espera(300);
    confere('S2: o número também é filtro', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90001']));
    await escolher(page, 'Mostrar', 'antes');
    confere('S2: "Antes do início" mostra a de novembro', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90006']));
    await escolher(page, 'Mostrar', 'recebidas');
    confere('S2: "Recebidas" mostra a recebida', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90008']));
    await escolher(page, 'Mostrar', 'abertas'); await escolher(page, 'Quem recebe', 'DETECH');
    confere('S2: a DETECH vê só a dela', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90002']), JSON.stringify(await naTela(page)));
    await escolher(page, 'Quem recebe', 'todas');
    confere('S2: "Todas" (empresa) volta a trazer as duas', (await naTela(page)).length === 6, JSON.stringify(await naTela(page)));
    await escrever(page, 'input[aria-label="Buscar conta"]', 'telecom'); await espera(300);
    confere('S2: a busca acha o cliente', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-90002']), JSON.stringify(await naTela(page)));
    await escrever(page, 'input[aria-label="Buscar conta"]', ''); await espera(300);

    // S3: a janela da conta com os recebimentos e o histórico
    await abrirConta(page, 'TR-90005'); await espera(900);
    let j = await janela(page);
    confere('S3: a janela mostra o que falta, o recebimento anterior e o histórico', /Falta receber\s*R\$\s*1\.282,70/i.test(j) && /entrou R\$\s*600,00/.test(j) && /retido R\$\s*117,30/.test(j) && /imposto na fonte/.test(j) && /Nasceu da parcela 001/.test(j), j.slice(0, 900));
    confere('S3: com dinheiro recebido não se cancela', await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box button')].find(x => x.innerText.trim().startsWith('Cancelar a conta')); return !!b && b.disabled; }));
    await foto(page, 'r1-conta-parcial');

    // S4: registrar recebimento com imposto retido
    let desde = gravacoes.length;
    await botaoNaJanela(page, 'Registrar recebimento'); await espera(500);
    j = await janela(page);
    confere('S4: a janela já vem com o que falta e a conta do banco única não se escolhe sozinha (há duas na ACN)', /1\.282,70/.test(await page.evaluate(() => document.querySelector('#crc-recebido').value)) && await page.evaluate(() => document.querySelector('#crc-conta').value) === '');
    confere('S4: só as contas ativas da ACN aparecem', await page.evaluate(() => [...document.querySelectorAll('#crc-conta option')].map(o => o.textContent).join('|')) === 'Escolha a conta|BB ACN|Sicredi ACN');
    await botaoNaJanela(page, 'Registrar'); await espera(400);
    confere('S4: sem escolher a conta não grava e diz por quê', pedidos(gravacoes, desde).length === 0 && /Escolha a conta bancária/.test(await janela(page)));
    await page.select('#crc-conta', 'C-ACN2');
    await escrever(page, '#crc-recebido', '1100'); await escrever(page, '#crc-retido', '100'); await espera(300);
    confere('S4: mostra o que ficaria faltando (R$ 82,70)', /Depois deste recebimento falta: R\$\s*82,70/.test(await janela(page)), (await janela(page)).slice(-300));
    await botaoNaJanela(page, 'Registrar'); await esperarPedido(gravacoes, desde);
    let p = pedidos(gravacoes, desde);
    confere('S4: grava o recebimento com os valores e o carimbo que leu', p.length === 1 && p[0].acao === 'receber' && p[0].id === 'id-5' && p[0].conta_id === 'C-ACN2' && Number(p[0].recebido) === 1100 && Number(p[0].retido) === 100 && p[0].dia === HOJE && p[0].atualizado_em === CONTAS[4].atualizado_em, JSON.stringify(p));
    confere('S4: a tela diz que ficou faltando', /recebimento registrado, falta R\$\s*82,70/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // S5: outra pessoa mexeu (CR004) = o banco recusa e a janela oferece ler de novo
    modoGravar = 'mudou'; desde = gravacoes.length;
    await abrirConta(page, 'TR-90001'); await espera(800);
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(400);
    await porData(page, '#crc-venc', '2027-01-08'); await espera(200);
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(400);
    confere('S5: mudar data já confirmada pede o motivo antes de gravar', pedidos(gravacoes, desde).length === 0 && /Diga o motivo/.test(await janela(page)));
    await escrever(page, '#crc-motivo', 'prefeitura adiou'); await botaoNaJanela(page, 'Mudar o vencimento'); await esperarPedido(gravacoes, desde);
    j = await janela(page);
    confere('S5: a recusa do banco aparece em vermelho com "Fechar e ler de novo"', /Alguém mexeu nesta conta/.test(j) && /Fechar e ler de novo/.test(j), j.slice(0, 500));
    confere('S5: o pedido levava o motivo e o carimbo', (() => { const q = pedidos(gravacoes, desde)[0] || {}; return q.acao === 'vencimento' && q.vencimento === '2027-01-08' && q.motivo === 'prefeitura adiou'; })());
    await foto(page, 'r1-recusa');
    await fecharJanelas(page); modoGravar = 'ok';

    // S6: estornar pede o motivo
    desde = gravacoes.length;
    await abrirConta(page, 'TR-90005'); await espera(800);
    await botaoNaJanela(page, 'Estornar'); await responderPergunta(page, 'lançado em dobro'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S6: estorna o recebimento com o motivo', p.length === 1 && p[0].acao === 'estornar' && p[0].baixa_id === 'b-1' && p[0].motivo === 'lançado em dobro', JSON.stringify(p));
    await fecharJanelas(page);

    // S7: onde está — antecipar pede conta, dia e líquido
    desde = gravacoes.length;
    await abrirConta(page, 'TR-90002'); await espera(800);
    await botaoNaJanela(page, 'Onde está'); await espera(500);
    await botaoNaJanela(page, 'Antecipada'); await espera(400);
    await botaoNaJanela(page, 'Gravar'); await espera(300);
    confere('S7: sem o valor que caiu não grava', pedidos(gravacoes, desde).length === 0);
    await escrever(page, '#crc-ant-liq', '480'); await espera(200);
    confere('S7: mostra a diferença (R$ 20,00) e a conta única da DETECH vem escolhida', /R\$\s*20,00/.test(await janela(page)) && await page.evaluate(() => document.querySelector('#crc-onde-conta').value) === 'C-DET');
    await botaoNaJanela(page, 'Gravar'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S7: grava a antecipação', p.length === 1 && p[0].acao === 'onde' && p[0].onde === 'antecipado' && p[0].conta_id === 'C-DET' && Number(p[0].liquido) === 480 && p[0].antecipado_em === HOJE, JSON.stringify(p));

    // S8: prazo do cliente
    desde = gravacoes.length;
    await botaoNaBarra(page, 'Prazos dos clientes'); await espera(500);
    confere('S8: os prazos aparecem', /PREFEITURA INVENTADA/.test(await janela(page)) && /45 dias/.test(await janela(page)));
    await botaoNaJanela(page, 'Novo prazo'); await espera(400);
    await escrever(page, '#crc-doc', '99888777000166'); await escrever(page, '#crc-nome', 'TELECOM INVENTADA'); await escrever(page, '#crc-prazo', '30');
    await botaoNaJanela(page, 'Gravar o prazo'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S8: grava o prazo por documento', p.length === 1 && p[0].acao === 'prazo' && p[0].documento === '99888777000166' && p[0].prazo_dias === '30' && p[0].sobrepoe_nota === false && p[0].orgao_publico === false, JSON.stringify(p));
    confere('S8: a tela conta as recalculadas', /3 conta\(s\) recalculada\(s\)/.test(await texto(page)));
    await fecharJanelas(page);

    // S9: lançar à mão
    desde = gravacoes.length;
    await botaoNaBarra(page, 'Lançar conta a receber'); await espera(500);
    await botaoNaJanela(page, 'Lançar'); await espera(300);
    confere('S9: sem a empresa não grava', pedidos(gravacoes, desde).length === 0 && /Escolha a empresa/.test(await janela(page)));
    await botaoNaJanela(page, 'DETECH'); await escrever(page, '#crc-m-cli', 'CLIENTE DE SERVIÇO INVENTADO'); await escrever(page, '#crc-m-valor', '250'); await porData(page, '#crc-m-venc', '2027-01-30'); await escrever(page, '#crc-m-nota', '88');
    await botaoNaJanela(page, 'Lançar'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S9: grava a conta lançada à mão', p.length === 1 && p[0].acao === 'manual' && p[0].empresa === 'DETECH' && Number(p[0].valor) === 250 && p[0].vencimento === '2027-01-30' && p[0].nota_numero === '88' && p[0].servico === true, JSON.stringify(p));
    confere('S9: a tela diz o número', /TR-99999 lançada/.test(await texto(page)));

    // S10: sem XML
    await botaoNaBarra(page, 'Ver quais'); await espera(500);
    j = await janela(page);
    confere('S10: mostra as notas sem XML com a OP', /NF 4321/.test(j) && /NFS-e 77/.test(j) && /A9999\.2612\/01/.test(j), j.slice(0, 500));
    await fecharJanelas(page);

    // S11: leitura recusada nunca vira "nenhuma conta"
    modoLeitura = 'erro';
    await abrirAba(page);
    t = await texto(page);
    confere('S11: leitura que falha é faixa vermelha e nunca zero', /Não foi possível ler as contas a receber/.test(t) && /As contas a receber não foram lidas/.test(t) && !/Nenhuma conta ainda/.test(t) && /—/.test(await kpi(page, 'areceber')), t.slice(0, 500));
    confere('S11: o botão de lançar fica desligado', await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => x.innerText.trim().startsWith('Lançar conta a receber')); return !!b && b.disabled; }));
    await foto(page, 'r1-leitura-falhou');
    modoLeitura = 'ok';

    // S12: celular
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await abrirAba(page);
    confere('S12: no celular não há rolagem lateral', await semRolagemLateral(page));
    await foto(page, 'r1-celular');


    // ═══ R2: o órgão público ═══
    await page.setViewport({ width: 1366, height: 800 });
    modoDados = 'orgao';
    await abrirAba(page);
    t = await texto(page);
    confere('S13: a faixa vermelha conta o órgão sem aceite há mais de 15 dias', /1 conta\(s\) de órgão público sem aceite há mais de 15 dias/.test(t), t.slice(0, 700));
    const o1 = await page.evaluate(() => document.querySelector('tr[data-conta="TR-80001"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S13: a linha diz "Sem aceite há 22 dias" e "Aguardando aceite"', /Sem aceite há 22 dias/.test(o1) && /Aguardando aceite/.test(o1), o1);
    confere('S13: a aceita mostra o dia do aceite', /Aceite 15\/12/.test(await page.evaluate(() => document.querySelector('tr[data-conta="TR-80002"]')?.innerText || '')));
    await botaoNaBarra(page, 'Ver as sem aceite'); await espera(400);
    confere('S13: "Ver as sem aceite" filtra e vai ao endereço', JSON.stringify(await naTela(page)) === JSON.stringify(['TR-80001']) && /mostrar=semaceite/.test(await page.evaluate(() => location.hash)), JSON.stringify(await naTela(page)));
    await escolher(page, 'Mostrar', 'orgaos');
    confere('S13: "Órgãos públicos" traz as duas do órgão', (await naTela(page)).length === 2, JSON.stringify(await naTela(page)));
    await escolher(page, 'Mostrar', 'abertas');
    await foto(page, 'r2-orgao-lista');

    // S14: anotar o aceite
    desde = gravacoes.length;
    await abrirConta(page, 'TR-80001'); await espera(900);
    j = await janela(page);
    confere('S14: a janela mostra as etapas, o selo de órgão e a média do cliente', /Órgão público/.test(j) && /No órgão/i.test(j) && /Nota emitida\s*02\/12\/2026/.test(j) && /41 dia\(s\) da emissão · 28 do aceite \(2 conta\(s\)\)/.test(j), j.slice(0, 900));
    await botaoNaJanela(page, 'Anotar o aceite'); await espera(500);
    confere('S14: diz o vencimento que vai ficar (hoje + 30)', /O vencimento passa a ser 23\/01\/2027 \(30 dias do aceite\)/.test(await janela(page)), (await janela(page)).slice(-500));
    await porData(page, '#crc-etapa-dia', '2026-12-01'); await espera(200);
    await botaoNaJanela(page, 'Gravar o aceite'); await espera(400);
    confere('S14: aceite antes da emissão não grava e diz por quê', pedidos(gravacoes, desde).length === 0 && /não antes da emissão/.test(await janela(page)));
    await porData(page, '#crc-etapa-dia', '2026-12-10'); await espera(200);
    confere('S14: mudar o dia muda o vencimento previsto', /09\/01\/2027/.test(await janela(page)));
    await foto(page, 'r2-aceite');
    await botaoNaJanela(page, 'Gravar o aceite'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S14: grava o aceite com o carimbo que leu', p.length === 1 && p[0].acao === 'aceite' && p[0].id === 'or1' && p[0].dia === '2026-12-10' && p[0].atualizado_em === ORGAOS[0].atualizado_em, JSON.stringify(p));
    confere('S14: a tela diz o dia e o vencimento', /aceite em 10\/12\/2026\. Vencimento 09\/01\/2027/.test(await texto(page)));

    // S15: liquidação e desfazer o aceite
    desde = gravacoes.length;
    await abrirConta(page, 'TR-80002'); await espera(900);
    confere('S15: o comprovante anexado vira link e o outro oferece anexar', /recibo\.pdf/.test(await janela(page)) && /Anexar comprovante/.test(await janela(page)));
    await botaoNaJanela(page, 'Anotar a liquidação'); await espera(500);
    await porData(page, '#crc-etapa-dia', '2026-12-14'); await botaoNaJanela(page, 'Gravar a liquidação'); await espera(400);
    confere('S15: liquidação antes do aceite não grava', pedidos(gravacoes, desde).length === 0 && /entre o dia do aceite e hoje/.test(await janela(page)));
    await porData(page, '#crc-etapa-dia', '2026-12-18'); await botaoNaJanela(page, 'Gravar a liquidação'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S15: grava a liquidação', p.length === 1 && p[0].acao === 'liquidacao' && p[0].dia === '2026-12-18' && p[0].id === 'or2', JSON.stringify(p));
    desde = gravacoes.length;
    await abrirConta(page, 'TR-80002'); await espera(900);
    await botaoNaJanela(page, 'Desfazer o aceite'); await responderPergunta(page, 'aceite errado'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S15: desfazer o aceite manda o dia vazio e o motivo', p.length === 1 && p[0].acao === 'aceite' && p[0].dia === '' && p[0].motivo === 'aceite errado', JSON.stringify(p));

    // S16: recebimento com comprovante
    desde = gravacoes.length; arquivos.length = 0;
    await abrirConta(page, 'TR-80002'); await espera(900);
    await botaoNaJanela(page, 'Registrar recebimento'); await espera(500);
    await page.select('#crc-conta', 'C-ACN1');
    await (await page.$('#crc-comp')).uploadFile(PDF); await espera(300);
    await botaoNaJanela(page, 'Registrar'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S16: o comprovante sobe na pasta privada desta conta antes de gravar', arquivos.length === 1 && /\/acn-privado\/contas-a-receber\/or2\/\d+-zz-comprovante-inventado\.pdf/.test(arquivos[0]), JSON.stringify(arquivos));
    confere('S16: o recebimento leva o comprovante e o nome', p.length === 1 && p[0].acao === 'receber' && /^privado:contas-a-receber\/or2\//.test(p[0].comprovante) && p[0].comprovante_nome === 'zz-comprovante-inventado.pdf', JSON.stringify(p));

    // S17: anexar depois
    desde = gravacoes.length; arquivos.length = 0;
    await abrirConta(page, 'TR-80002'); await espera(900);
    await botaoNaJanela(page, 'Anexar comprovante'); await espera(500);
    await botaoNaJanela(page, 'Anexar'); await espera(400);
    confere('S17: sem arquivo não grava', pedidos(gravacoes, desde).length === 0 && /Escolha o arquivo/.test(await janela(page)));
    await (await page.$('#crc-anexo')).uploadFile(PDF); await espera(300);
    await botaoNaJanela(page, 'Anexar'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S17: anexa no recebimento certo', arquivos.length === 1 && p.length === 1 && p[0].acao === 'anexar' && p[0].baixa_id === 'b-sem' && /^privado:contas-a-receber\/or2\//.test(p[0].comprovante), JSON.stringify(p));
    await fecharJanelas(page);

    // S18: prazos com a média paga e o órgão público
    desde = gravacoes.length;
    await botaoNaBarra(page, 'Prazos dos clientes'); await espera(500);
    j = await janela(page);
    confere('S18: a lista diz o órgão e a média de cada um, inclusive de quem não tem prazo', /PREFEITURA INVENTADA Órgão público/.test(j) && /30 dias do aceite/.test(j) && /41 dia\(s\) da emissão · 28 do aceite/.test(j) && /CAMARA INVENTADA/.test(j) && /Definir…/.test(j), j.slice(0, 700));
    await foto(page, 'r2-prazos');
    await botaoNaJanela(page, 'Mudar…'); await espera(500);
    confere('S18: órgão público vem marcado e a data da nota não vale', await page.evaluate(() => document.querySelector('#crc-orgao').checked && [...document.querySelectorAll('.acn-fcad-box-p input[type="checkbox"]')].pop().disabled && /a contar do aceite/.test(document.querySelector('label[for="crc-prazo"]').textContent)));
    await botaoNaJanela(page, 'Gravar o prazo'); await esperarPedido(gravacoes, desde);
    p = pedidos(gravacoes, desde);
    confere('S18: grava o prazo de órgão público', p.length === 1 && p[0].acao === 'prazo' && p[0].orgao_publico === true && p[0].sobrepoe_nota === true && p[0].prazo_dias === '30', JSON.stringify(p));
    await fecharJanelas(page);

    // S19: celular com as etapas
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await abrirAba(page);
    await abrirConta(page, 'TR-80002'); await espera(900);
    confere('S19: no celular a janela com as etapas não tem rolagem lateral', await semRolagemLateral(page) && await page.evaluate(() => { const c = document.querySelector('.acn-fcad-box'); return !!c && c.scrollWidth <= c.clientWidth + 1; }));
    await foto(page, 'r2-celular');
    await fecharJanelas(page);

    const erros = consoleErros.filter(e => !/favicon|ERR_BLOCKED|Failed to load resource/i.test(String(e)));
    confere('sem erro no console nem falha de página', erros.length === 0 && falhasDePagina.length === 0, JSON.stringify([...erros, ...falhasDePagina]).slice(0, 600));
  } catch (e) {
    falhas++; console.log('FALHOU o teste parou: ' + (e && e.stack || e));
    await foto(page, 'r1-erro');
  } finally { await ctx.fechar?.(); await ctx.browser?.close(); }
  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exit(falhas ? 1 : 0);
})();
