// Fretes da Logística, item 4.5 do plano do Almoxarifado (Onda 4, 15/12/2026), no navegador, com dados INVENTADOS e TODA gravação simulada (nada chega ao banco):
//  A) o quadro de fretes: o contador "o mais antigo há N dias" no número de Em cotação; ao escolher a transportadora, a janela mostra a data prevista que o prazo da cotação dá (e avisa quando passa
//     do dia da OP ou quando o prazo não dá para ler), pede o rastreio (opcional) e a gravação leva a data prevista e o rastreio; o pedido de cotação copiado traz o detalhe dos volumes;
//  B) o Almoxarifado: ao abrir o pedido de frete, a Logística é avisada na caixa de Menções (responsável cadastrado; sem responsável, quem cotou; ninguém; leitura recusada; "Tentar de novo").
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_frete_4_5.cjs [pasta das fotos]    (SO=A,B roda só uma parte)
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('node:url');
const { register } = require('node:module');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid: uuidDe, objeto } = require('./saida_conjunta_dados.cjs');

register('./resolver_ts.mjs', pathToFileURL(__filename));
const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const dois = n => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const dia = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); return iso(d); };
const instante = (delta) => { const d = new Date(); d.setDate(d.getDate() + delta); d.setHours(12, 0, 0, 0); return d.toISOString(); };
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ tom: [...a.classList].find(c => c.startsWith('tom-')), texto: a.innerText.replace(/\s+/g, ' ') })));

// ═══ A) o quadro de fretes ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const frete = (n, extra) => ({
  id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete ' + n, origem: 'Palhoça/SC', destino: 'Joinville/SC', data_prevista: dia(30), data_coleta: null, data_entrega: null,
  transportadora: null, valor_frete: null, valor_nota: null, vencedora_id: null, justificativa_vencedora: null, numero_cte: null, codigo_rastreio: null, url_rastreio: null,
  canhoto_url: null, canhoto_nome: null, observacoes: null, grupo_envio_id: null, grupo_envio_obs: null, vinculo_tipo: null, vinculo_id: null, vinculo_desc: null,
  cep_origem: null, cep_destino: null, cnpj_cpf_pagador: null, cnpj_cpf_remetente: null, cnpj_cpf_destinatario: null, destino_endereco: null, destino_destinatario: null, destino_telefone: null,
  quantidade_volumes: 1, peso_total: 12.5, medida_altura: 30, medida_largura: 40, medida_comprimento: 50, pedido_compra_id: null,
  criado_em: instante(-1), criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', ...extra,
});
const FRETES = [
  frete(1, { descricao: 'Kit sem cotação nenhuma', criado_em: instante(-12) }),
  frete(2, { descricao: 'Dois volumes com prazo curto na OP', data_prevista: dia(1), quantidade_volumes: 2, peso_total: 13.5, medida_altura: 50, medida_largura: 40, medida_comprimento: 30,
    observacoes: 'Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: 50 × 40 × 30 cm, 8,5 kg' }),
  frete(3, { descricao: 'Prazo que ninguém consegue ler' }),
  frete(4, { descricao: 'Link de rastreio errado' }),
  frete(5, { descricao: 'Valor acima da alçada' }),
  frete(6, { descricao: 'Prazo em dias corridos' }),
];
const cot = (n, freteN, nome, valor, prazo) => ({ id: uuid(n), frete_id: uuid(freteN), transportadora_nome: nome, valor: null, condicao_pagamento: null, prazo_entrega: prazo, anexo_url: null, anexo_nome: null, criado_em: instante(-1) });
const COTACOES = [
  cot(901, 2, 'Beta Log', 280, '2 DIAS ÚTEIS'), cot(902, 2, 'Alfa Cargas', 350, '3 A 5 DIAS ÚTEIS'), cot(903, 2, 'Gama Express', 300, 'a combinar'),
  cot(904, 3, 'Gama Express', 200, 'a combinar'),
  cot(905, 4, 'Delta Log', 100, '1 DIA ÚTIL'),
  cot(906, 5, 'Rápido XYZ', 6000, '1 DIA ÚTIL'),
  cot(907, 6, 'Eco Cargas', 150, '5 dias corridos'),
];
const VALORES_COT = [{ cotacao_id: uuid(901), valor: 280 }, { cotacao_id: uuid(902), valor: 350 }, { cotacao_id: uuid(903), valor: 300 }, { cotacao_id: uuid(904), valor: 200 }, { cotacao_id: uuid(905), valor: 100 }, { cotacao_id: uuid(906), valor: 6000 }, { cotacao_id: uuid(907), valor: 150 }];
const ALCADAS = [{ id: uuid(701), nivel: 1, nome: 'Diretoria', valor_minimo: 5000, perfis_aprovadores: ['Admin'], ativo: true }];

async function quadro() {
  console.log('A) O quadro de fretes: contador, prazo da cotação, rastreio e pedido de cotação');
  const { prazo } = { prazo: await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'FretePrazoDaCotacao.ts')).href) };
  const hoje = iso(new Date());
  const esperado = (texto) => { const r = prazo.previsaoPelaCotacao(texto, hoje); if (!r.ok) throw new Error('prazo de teste ilegível: ' + texto); return r.previsao; };
  const t = await abrir({
    largura: 1600, altura: 950,
    simular: (url) => {
      if (/\/rest\/v1\/pcp_fretes\?/.test(url)) return { body: FRETES };
      if (/\/rest\/v1\/pcp_fretes_valores\?/.test(url)) return { body: [] };
      if (/\/rest\/v1\/pcp_cotacoes_fretes_valores\?/.test(url)) return { body: VALORES_COT };
      if (/\/rest\/v1\/pcp_cotacoes_fretes\?/.test(url)) return { body: COTACOES.filter(c => url.includes(c.frete_id)) };
      if (/\/rest\/v1\/pcp_aprovacoes_fretes_valores\?/.test(url)) return { body: [] };
      if (/\/rest\/v1\/pcp_aprovacoes_fretes\?/.test(url)) return { body: [] };
      if (/\/rest\/v1\/fretes_alcadas_aprovacao\?/.test(url)) return { body: ALCADAS };
      if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) return { body: [] };
      return null;
    },
    escritaSimulada: (url, metodo) => {
      const m = /[?&]id=eq\.([0-9a-f-]+)/.exec(url);
      if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/teste', Id: 'x' } };
      if (/\/functions\/v1\//.test(url)) return { body: { ok: true } };
      if (metodo === 'PATCH' && /\/rest\/v1\/pcp_fretes\?/.test(url)) return { body: [{ id: m ? m[1] : uuid(1) }] };
      if (metodo === 'POST' && /\/rest\/v1\/(pcp_fretes|pcp_cotacoes_fretes|pcp_aprovacoes_fretes)(\?|$)/.test(url)) return { status: 201, body: [{ id: uuid(999) }] };
      if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
      return null;
    },
  });
  const { page, gravacoes } = t;
  const escrever = (seletor, texto) => page.evaluate((s, tx) => { const i = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; set.call(i, tx); i.dispatchEvent(new Event('input', { bubbles: true })); }, seletor, texto);
  const abrirFrete = async (n) => { await page.evaluate(i => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(n)); await page.waitForSelector('.acn-fre-jan .acn-cotacao', { timeout: 15000 }); await espera(500); };
  const escolher = async (nome) => { await page.evaluate((nm) => [...document.querySelectorAll('.acn-cotacao')].find(c => c.querySelector('.acn-cotacao-nome').innerText.startsWith(nm)).querySelector('input').click(), nome); await espera(300); };
  const previa = () => page.evaluate(() => { const d = document.querySelector('[data-teste="previsao-da-cotacao"]'); return d ? d.innerText.replace(/\s+/g, ' ').trim() : null; });
  const fecharJanela = async () => { await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /^(Fechar|Cancelar)$/.test(x.innerText.trim())); if (b) b.click(); }); await espera(400); };
  const confirmar = async () => { await page.evaluate(() => [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /Confirmar transportadora/.test(x.innerText)).click()); await espera(1800); };
  const patches = () => gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/pcp_fretes\?/.test(g.url));
  try {
    await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1500);

    // A1. o contador
    const k = await page.evaluate(() => { const c = document.querySelector('.acn-fre-kpi[data-kpi="cotacao"]'); const s = c && c.querySelector('[data-teste="mais-antigo"]'); return { valor: c && c.querySelector('.val').innerText, mais: s && s.innerText, classe: s && s.className }; });
    confere('o número de Em cotação mostra quantos são (6)', k.valor === '6', k);
    confere('e diz há quantos dias está o mais antigo (12), em vermelho', k.mais === 'o mais antigo há 12 dias' && /\berro\b/.test(k.classe || ''), k);
    await page.screenshot({ path: path.join(FOTOS, 'frete-4-5-contador.png') });

    // A2. escolher a transportadora com prazo legível que passa do dia da OP
    await abrirFrete(2);
    confere('antes de escolher a vencedora não há data prevista nem rastreio na janela', (await previa()) === null && !(await page.$('#fre-rastreio-codigo')));
    await escolher('Beta Log');
    const e2 = esperado('2 DIAS ÚTEIS');
    const p2 = await previa();
    confere('a janela mostra a data que o prazo da cotação dá (2 dias úteis a partir de hoje)', !!p2 && p2.includes(`Entrega prevista pela cotação: ${e2.frase}`), p2);
    confere('e avisa que passa do dia que a OP pediu', !!p2 && /Passa do dia que a OP pediu/.test(p2) && /Ao confirmar, esta passa a ser a data prevista do frete/.test(p2), p2);
    confere('o aviso é âmbar (atenção), não verde', await page.evaluate(() => !!document.querySelector('[data-teste="previsao-da-cotacao"] .acn-faixa.tom-atencao')));
    confere('a janela pede o rastreio, opcional', !!(await page.$('#fre-rastreio-codigo')) && !!(await page.$('#fre-rastreio-link')) && /se a transportadora já passou/i.test(await page.$eval('[data-teste="rastreio-na-saida"]', e => e.innerText)));
    await page.evaluate(() => document.querySelector('[data-teste="rastreio-na-saida"]').scrollIntoView({ block: 'end' }));
    await espera(300);
    await page.screenshot({ path: path.join(FOTOS, 'frete-4-5-janela-prazo.png') });

    // A3. prazo que não dá para ler
    await escolher('Gama Express');
    const p3 = await previa();
    confere('prazo "a combinar": diz que não conseguiu ler e que a data da OP continua', !!p3 && /Não consegui ler o prazo "a combinar"/.test(p3) && /continua a da OP/.test(p3) && !/Ao confirmar, esta passa a ser/.test(p3), p3);
    // prazo em faixa vale pelo maior
    await escolher('Alfa Cargas');
    const e5 = esperado('3 A 5 DIAS ÚTEIS');
    const p3b = await previa();
    confere('prazo "3 A 5 DIAS ÚTEIS": vale pelo maior (5 dias úteis)', !!p3b && p3b.includes(e5.frase), p3b);

    // A4. confirmar com rastreio: a gravação leva a data prevista da cotação e o rastreio
    await escolher('Beta Log');
    await escrever('.acn-fre-jan textarea', 'Melhor prazo e menor valor');
    await escrever('#fre-rastreio-codigo', ' AB123456789BR ');
    await escrever('#fre-rastreio-link', 'https://rastro.exemplo/AB123456789BR');
    gravacoes.length = 0;
    await confirmar();
    const g4 = patches();
    const c4 = g4.length ? corpo(g4[g4.length - 1]) : null;
    confere('grava UMA vez, ainda só se o frete está em "Cotação"', g4.length === 1 && /status=eq\.Cota/.test(decodeURIComponent(g4[0].url)), g4.map(g => g.url));
    confere('a gravação leva a transportadora e o valor da cotação vencedora', !!c4 && c4.transportadora === 'Beta Log' && Number(c4.valor_frete) === 280 && c4.status === 'Em Trânsito', c4);
    confere('a data prevista passa a ser a da cotação (a da OP era outra)', !!c4 && c4.data_prevista === e2.data && c4.data_prevista !== dia(1), { c4, esperado: e2.data });
    confere('o rastreio entra na mesma gravação, sem os espaços', !!c4 && c4.codigo_rastreio === 'AB123456789BR' && c4.url_rastreio === 'https://rastro.exemplo/AB123456789BR', c4);

    // A5. prazo que não dá para ler: a gravação NÃO leva data prevista nem rastreio vazio
    await abrirFrete(3);
    await escolher('Gama Express');
    await escrever('.acn-fre-jan textarea', 'Única cotação');
    gravacoes.length = 0;
    await confirmar();
    const g5 = patches(); const c5 = g5.length ? corpo(g5[g5.length - 1]) : null;
    confere('prazo ilegível: grava a transportadora e NÃO mexe na data prevista', !!c5 && c5.transportadora === 'Gama Express' && !('data_prevista' in c5), c5);
    confere('e rastreio em branco não é gravado (não apaga o que o frete já tem)', !!c5 && !('codigo_rastreio' in c5) && !('url_rastreio' in c5), c5);

    // A6. link de rastreio que não é endereço de internet: não grava nada e diz por quê
    await abrirFrete(4);
    await escolher('Delta Log');
    await escrever('.acn-fre-jan textarea', 'Única cotação');
    await escrever('#fre-rastreio-link', 'rastro.exemplo/AB1');
    gravacoes.length = 0;
    await confirmar();
    const av6 = await avisos(page);
    confere('link inválido: nada é gravado', patches().length === 0, patches().map(g => g.corpo));
    confere('e o aviso diz que precisa começar com http:// ou https://', av6.some(a => /http:\/\/ ou https:\/\//.test(a.texto)), av6);
    confere('a janela continua aberta para corrigir', !!(await page.$('.acn-fre-jan #fre-rastreio-link')) && (await page.$eval('#fre-rastreio-link', e => e.value)) === 'rastro.exemplo/AB1');
    await escrever('#fre-rastreio-link', '');
    await fecharJanela();

    // A7. acima da alçada: vai para a aprovação e a data prevista já fica a da cotação
    await abrirFrete(5);
    await escolher('Rápido XYZ');
    await escrever('.acn-fre-jan textarea', 'Única que atende a região');
    gravacoes.length = 0;
    await confirmar();
    const g7 = patches(); const c7 = g7.length ? corpo(g7[g7.length - 1]) : null;
    const e7 = esperado('1 DIA ÚTIL');
    confere('acima da alçada: vai para "Aguardando Aprovação"', !!c7 && c7.status === 'Aguardando Aprovação', c7);
    confere('e a data prevista da cotação já vai junto', !!c7 && c7.data_prevista === e7.data, { c7, esperado: e7.data });
    confere('os níveis de aprovação nascem', gravacoes.some(g => g.metodo === 'POST' && /pcp_aprovacoes_fretes/.test(g.url)));

    // A8. dias corridos e prazo dentro do dia que a OP pediu
    await abrirFrete(6);
    await escolher('Eco Cargas');
    const e8 = esperado('5 dias corridos');
    const p8 = await previa();
    confere('dias corridos: conta os dias do calendário', !!p8 && p8.includes(e8.frase) && /5 dias corridos/.test(p8), p8);
    confere('dentro do dia que a OP pediu: diz "A OP pediu até" e o aviso é azul', !!p8 && new RegExp('A OP pediu até ' + dia(30).split('-').reverse().join('/')).test(p8) && await page.evaluate(() => !!document.querySelector('[data-teste="previsao-da-cotacao"] .acn-faixa.tom-info')), p8);
    await fecharJanela();

    // A9. o pedido de cotação copiado traz o detalhe dos volumes
    await page.evaluate(() => { window.__copiado = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (tx) => { window.__copiado = tx; } } }); });
    await abrirFrete(2);
    const copiou = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-jan button')].find(x => /Copiar pedido de cotação/.test(x.innerText)); if (!b) return false; b.click(); return true; });
    await espera(600);
    const texto = await page.evaluate(() => window.__copiado);
    confere('o botão "Copiar pedido de cotação" existe na janela', copiou);
    confere('o texto copiado traz o detalhe de cada volume', /Detalhe dos volumes:\n {2}Volume 1: 40 × 30 × 20 cm, 5 kg\n {2}Volume 2: 50 × 40 × 30 cm, 8,5 kg/.test(texto || ''), texto);
    confere('e diz que as medidas de cima são as do maior volume', /Medidas do maior volume \(A x L x C\): 50 x 40 x 30 cm/.test(texto || ''), texto);
    await fecharJanela();
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }

  // A10. com todos os fretes recentes o "mais antigo" não é vermelho; e no celular o cartão não vaza
  FRETES[0].criado_em = instante(-1);
  const t2 = await abrir({ largura: 390, altura: 850, toque: true, simular: (url) => /\/rest\/v1\/pcp_fretes\?/.test(url) ? { body: FRETES } : /\/rest\/v1\/pcp_(fretes_valores|cotacoes_fretes_valores|aprovacoes_fretes_valores|aprovacoes_fretes)\?/.test(url) ? { body: [] } : /\/rest\/v1\/pcp_cotacoes_fretes\?/.test(url) ? { body: COTACOES.filter(c => url.includes(c.frete_id)) } : /\/rest\/v1\/fretes_alcadas_aprovacao\?/.test(url) ? { body: ALCADAS } : /\/rest\/v1\/pcp_pedidos_compra\?/.test(url) ? { body: [] } : null, escritaSimulada: () => ({ status: 200, body: [] }) });
  try {
    await t2.page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(t2.page);
    await t2.page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1500);
    const k2 = await t2.page.evaluate(() => { const c = document.querySelector('.acn-fre-kpi[data-kpi="cotacao"]'); const s = c.querySelector('[data-teste="mais-antigo"]'); const r = c.getBoundingClientRect(); return { mais: s && s.innerText, classe: s && s.className, largura: Math.round(r.width), vaza: c.scrollWidth > c.clientWidth + 1 }; });
    confere('tudo recente: "o mais antigo há 1 dia" fica sem vermelho', k2.mais === 'o mais antigo há 1 dia' && !/\berro\b/.test(k2.classe || ''), k2);
    confere('no celular o cartão do contador não vaza', !k2.vaza, k2);
    await t2.page.screenshot({ path: path.join(FOTOS, 'frete-4-5-contador-celular.png') });
  } finally { await t2.browser.close(); }
}

// ═══ B) o Almoxarifado avisa a Logística ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null,
  destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' };
const OP_ENVIO = { ...base, id: uuid(33), opl: 'A9933.2612', opl_norm: 'a9933.2612' };
const USUARIOS = [{ id: 'u1', nome: 'Caio Reis', ativo: true }, { id: 'u2', nome: 'Duda Maia', ativo: true }, { id: 'u3', nome: 'Edu Prado', ativo: true }];
const est = { freteFalha: false, responsaveis: [], cotadores: [], respostaDosResponsaveis: null };
const simularB = (url, r) => {
  const obj = objeto(r.headers());
  let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch (e) { /* URL com % solto: vale a crua */ }
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u)) return { body: [] };
    if (/baixa_pendente=not\.is\.null/.test(u)) return { body: [] };
    if (u.includes(`id=eq.${OP_ENVIO.id}`)) { if (/select=status_geral(&|$)/.test(u)) return { body: obj ? { status_geral: OP_ENVIO.status_geral } : [{ status_geral: OP_ENVIO.status_geral }] }; return { body: obj ? OP_ENVIO : [OP_ENVIO] }; }
    if (/status_geral=in\./.test(u)) return { body: [OP_ENVIO] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?select=id,nome,ativo&ativo=eq\.true/.test(u)) return { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(u) && /perfil=eq\.Log/.test(u)) return est.respostaDosResponsaveis || { body: est.responsaveis };
  if (/\/rest\/v1\/pcp_cotacoes_fretes\?select=criado_por_nome/.test(u)) return { body: est.cotadores.map(n => ({ criado_por_nome: n })) };
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos)\?/.test(u)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaB = (url, metodo, c, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/pcp_fretes/.test(url) && metodo === 'POST') return est.freteFalha ? { status: 500, body: { message: 'falha simulada do frete' } } : { status: 201, body: [{ id: uuid(777) }] };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const clicarNaLinha = (page, opl, texto) => page.evaluate((o, t) => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o)); const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase())); if (!b || b.disabled) return false; b.click(); return true; }, opl, texto);
const clicarEm = (page, dentro, texto) => page.evaluate((d, t) => { const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase())); if (!b || b.disabled) return false; b.click(); return true; }, dentro, texto);
const menFrete = (gravacoes) => gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/mencoes/.test(g.url)).flatMap(g => [].concat(corpo(g))).filter(m => m.aba_destino === 'logistica');

async function embalarEFinalizar(ajustes = {}) {
  Object.assign(est, { freteFalha: false, responsaveis: [], cotadores: [], respostaDosResponsaveis: null }, ajustes);
  const t = await abrir({ largura: 1500, altura: 950, simular: simularB, escritaSimulada: escritaB });
  const { page } = t;
  await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
  if (!await clicarNaLinha(page, OP_ENVIO.opl, 'EMBALAR')) throw new Error('não achei o EMBALAR da OP inventada');
  await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
  for (const c of await page.$$('.acn-alm-emb input:not([type=file]):not([readonly])')) {
    const rot = await c.evaluate(e => (e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.closest('.form-group, label, div')?.innerText || '').toLowerCase());
    if (/peso|altura|largura|comprimento/.test(rot) && !(await c.evaluate(e => e.value))) await c.type('10');
  }
  const serial = await page.$('#alm-seriais'); if (serial) await serial.type('ZZSERIAL1');
  t.gravacoes.length = 0;
  if (!await clicarEm(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar')) throw new Error('não achei o Finalizar');
  await espera(6000);
  return t;
}

async function aviso() {
  console.log('B) O Almoxarifado avisa a Logística quando o pedido de frete abre');
  // B1. responsável cadastrado para a Logística: só ele recebe
  let t = await embalarEFinalizar({ responsaveis: [{ perfil: 'Logística', usuario_id: 'u1' }], cotadores: ['Duda Maia'] });
  try {
    const fretes = t.gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url));
    const m = menFrete(t.gravacoes);
    confere('o pedido de frete abriu (um)', fretes.length === 1, fretes.length);
    confere('só o responsável cadastrado (Caio Reis) é avisado, na aba Logística', m.length === 1 && m[0].mencionado_nome === 'Caio Reis' && m[0].mencionado_id === 'u1' && m[0].aba_destino === 'logistica', m);
    confere('o aviso abre a OP e diz o que foi aberto', m.length === 1 && m[0].contexto === 'op' && m[0].contexto_id === OP_ENVIO.opl && /pedido de frete aberto para cotar/.test(m[0].texto_trecho) && /destino Tubarão \/ SC/.test(m[0].texto_trecho) && /1 volume/.test(m[0].texto_trecho) && /entrega desejada até 30\/12\/2026/.test(m[0].texto_trecho), m);
    confere('o aviso não repete a linha no andamento da OP (o Almoxarifado já grava o recado)', !t.gravacoes.some(g => g.metodo === 'POST' && /op_acompanhamentos/.test(g.url) && /pedido de frete aberto para cotar/.test(g.corpo || '')));
    confere('nenhum aviso de falha apareceu', !(await avisos(t.page)).some(a => /não foi avisada|Não achei ninguém/.test(a.texto)), await avisos(t.page));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }

  // B2. sem responsável: quem cotou frete nos últimos 90 dias
  t = await embalarEFinalizar({ responsaveis: [], cotadores: ['duda maia', 'Fulano Que Saiu'] });
  try {
    const m = menFrete(t.gravacoes);
    confere('sem responsável cadastrado, avisa quem cotou frete (Duda Maia), sem acento nem maiúscula', m.length === 1 && m[0].mencionado_nome === 'Duda Maia', m);
  } finally { await t.browser.close(); }

  // B3. ninguém para avisar: o pedido abre, ninguém é avisado e a tela diz
  t = await embalarEFinalizar({ responsaveis: [], cotadores: [] });
  try {
    const fretes = t.gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url));
    const av = await avisos(t.page);
    confere('ninguém para avisar: o pedido de frete abre mesmo assim', fretes.length === 1, fretes.length);
    confere('e a tela diz que a Logística não foi avisada e como resolver (Responsáveis por perfil)', av.some(a => /abriu, mas a Logística não foi avisada/.test(a.texto) && /Responsáveis por perfil/.test(a.texto)), av);
    confere('nenhuma menção saiu', menFrete(t.gravacoes).length === 0);
  } finally { await t.browser.close(); }

  // B4. a leitura dos responsáveis recusada: não vale como "ninguém"
  t = await embalarEFinalizar({ respostaDosResponsaveis: { status: 500, body: { message: 'falha simulada' } } });
  try {
    const av = await avisos(t.page);
    confere('leitura recusada: o aviso diz que não conseguiu ler os responsáveis (não "ninguém")', av.some(a => /Não consegui ler os responsáveis da Logística/.test(a.texto)) && !av.some(a => /Não achei ninguém/.test(a.texto)), av);
    confere('e nenhuma menção saiu', menFrete(t.gravacoes).length === 0);
  } finally { await t.browser.close(); }

  // B5. o pedido que não abriu: o aviso só sai quando o "Tentar de novo" abre o pedido
  t = await embalarEFinalizar({ freteFalha: true, responsaveis: [{ perfil: 'Logística', usuario_id: 'u2' }] });
  try {
    confere('com o pedido de frete falhando, a Logística NÃO é avisada de um pedido que não existe', menFrete(t.gravacoes).length === 0);
    est.freteFalha = false; t.gravacoes.length = 0;
    await t.page.evaluate(() => { const f = [...document.querySelectorAll('.acn-faixa')].find(x => /NÃO foi aberto/.test(x.innerText)); const b = [...f.querySelectorAll('button')].find(x => x.innerText.includes('Tentar de novo')); b.click(); });
    await espera(3500);
    const m = menFrete(t.gravacoes);
    confere('"Tentar de novo" abriu o pedido e avisa a Logística (Duda Maia)', t.gravacoes.some(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url)) && m.length === 1 && m[0].mencionado_nome === 'Duda Maia', m);
  } finally { await t.browser.close(); }
}

(async () => {
  try {
    const so = process.env.SO || '';
    if (!so || so.includes('A')) await quadro();
    if (!so || so.includes('B')) await aviso();
  } catch (e) { falhas++; console.log('ERRO', e.message); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
