// Mede o layout da aba "Aguardando Recebimento" da Logística (e da janela de receber) nos 7 tamanhos, com dados inventados (11/12/2026, depois das melhorias de baixa prioridade:
// a coluna "Série(s)" na conferência, a faixa "nenhuma entrega" com o botão "Registrar sem pedido", o aviso de nota já recebida e a fila sem a coluna Valor).
// Nada vai ao banco: toda gravação é bloqueada pela lib_enderecos, os pedidos, o cadastro de fornecedores, os comprovantes, a marca de série e as saídas da vistoria são
// inventados aqui, e qualquer OUTRA leitura volta vazia (14/12/2026: as medições em horário de uso estavam somando milhares de pedidos ao banco da fábrica; só o crachá da
// conta de teste é pedido de verdade). COM_BANCO=1 deixa as leituras não inventadas passarem, como era antes.
//
// Uso:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node recebimento_medir.cjs [perfis…]
// Perfis: celular, celular-pequeno, tablet, tablet-paisagem, desktop-meia-tela, notebook, desktop (sem argumento: todos).
// Saída (fora do git): auditoria/recebimento/<SAIDA ou "agora">/<perfil>__<cena>__<parte>.jpg e <perfil>.json com os achados da auditoria
// e os extras de crm_medir.cjs (conteúdo fora do botão, texto cortado, linha desalinhada, rótulo em várias linhas), mais o que esta medição acrescenta
// (a janela de receber e a tabela de conferência passando da borda).
const fs = require('fs'), path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');

const PERFIS = {
  celular: { largura: 390, altura: 844, toque: true },
  'celular-pequeno': { largura: 360, altura: 740, toque: true },
  tablet: { largura: 820, altura: 1180, toque: true },
  'tablet-paisagem': { largura: 1180, altura: 820, toque: true },
  'desktop-meia-tela': { largura: 960, altura: 900, toque: false },
  notebook: { largura: 1366, altura: 768, toque: false },
  desktop: { largura: 1920, altura: 1080, toque: false },
};
// TEMA=escuro liga o modo escuro do sistema (localStorage 'acn-dark'); a pasta de saída ganha o sufixo -escuro
const ESCURO = process.env.TEMA === 'escuro';
const SAIDA = path.join(__dirname, 'auditoria', 'recebimento', (process.env.SAIDA || 'agora') + (ESCURO ? '-escuro' : ''));
fs.mkdirSync(SAIDA, { recursive: true });

// as medições extras moram em crm_medir.cjs (que roda sozinho ao ser carregado): pego o texto da função e a uso aqui
const fonteCrm = fs.readFileSync(path.join(__dirname, 'crm_medir.cjs'), 'utf8').replace(/\r\n/g, '\n');
const i0 = fonteCrm.indexOf('const EXTRAS = () => {');
const i1 = fonteCrm.indexOf('\n};\n', i0);
if (i0 < 0 || i1 < 0) { console.error('não achei a função EXTRAS em crm_medir.cjs'); process.exit(2); }
const EXTRAS = eval('(' + fonteCrm.slice(i0 + 'const EXTRAS = '.length, i1 + 2) + ')');
const DOM = fs.readFileSync(path.join(__dirname, 'auditoria_dom.js'), 'utf8');

// ───── os dados inventados ─────
const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const comDv = (base43) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(base43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return base43 + (r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => comDv('42' + '2612' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678');
const CNPJ_X = '12345678000195', CNPJ_W = '22345678000195';
const CADASTRO = { [CNPJ_X]: 'ZZ FORNECEDOR X', [CNPJ_W]: 'ZZ FORNECEDOR W' };
const CHAVE_X = chaveDe(CNPJ_X, 4321), CHAVE_W = chaveDe(CNPJ_W, 555);
const PID_S = 'cccccccc-0000-4000-8000-000000000c01', PID_L = 'cccccccc-0000-4000-8000-000000000c02', PID_VELHO = 'cccccccc-0000-4000-8000-000000000c03';
const ID = (n) => `dddddddd-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const MARCADOS = [ID(1), ID(11), ID(12), ID(13)];
const BASE_PEDIDO = {
  codigo_antigo: null, valor_compra: 1500, status_compra: 'Comprado', status_execucao: 'Pendente', forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null,
  criado_por: 'pessoa.zz@teste.invalid', criado_por_nome: 'Pessoa ZZ', criado_por_setor: 'Teste', vinculo_id: null, data_criacao: '2026-11-18T10:00:00Z',
  ultima_movimentacao_em: '2026-11-19T10:00:00Z', reprocessos: 0, tem_divergencia: false, numero_nf: null, data_recebimento_real: null, quantidade_recebida: null,
  alerta_entrega_mencionado_em: null, observacoes: null, link_url: null, comprador_nome: 'Comprador ZZ', empresa: 'ACN', centro_custo: 'ZZ CENTRO', prazo_entrega: '2026-12-15',
  vinculo_tipo: null, vinculo_descricao: null, opl: null, observacoes_compra: null, vencedora_id: null, vencedoras: null,
};
const item = (nome, q, id) => ({ nome, quantidade: q, quantidade_comprada: q, descricao: '', ...(id ? { produto_codigo: id.slice(-2), item_id: id } : {}) });
const PEDIDO_S = { ...BASE_PEDIDO, id: PID_S, numero_pedido: 'PC-ZZB01', numero_oc: 'OC-ZZ-B01', descricao_material: 'ZZ REDE', fornecedor: 'ZZ FORNECEDOR X', quantidade: 9, quantidade_comprada: 9,
  data_prevista_recebimento: diaMais(1), itens: [item('ZZ ROTEADOR', 3, ID(1)), item('ZZ CABO', 4), item('ZZ ANTENA', 2, ID(2))] };
// o pedido comprido: nomes longos, muitos itens, três marcados com série
const PEDIDO_L = { ...BASE_PEDIDO, id: PID_L, numero_pedido: 'PC-ZZB02', numero_oc: 'OC-ZZ-B02', descricao_material: 'ZZ REDE GRANDE', fornecedor: 'ZZ FORNECEDOR COM UM NOME BEM COMPRIDO DE INDÚSTRIA E COMÉRCIO LTDA', quantidade: 40, quantidade_comprada: 40,
  data_prevista_recebimento: diaMais(2), itens: [
    item('ZZ ROTEADOR WIRELESS DUPLA BANDA COM ANTENAS EXTERNAS DE 5 DBI MODELO LONGO', 10, ID(11)), item('ZZ RÁDIO COMUNICADOR DIGITAL PORTÁTIL COM CARREGADOR DE BANCADA', 6, ID(12)),
    item('ZZ CENTRAL DE SIRENE E SINALIZAÇÃO COM CONTROLE REMOTO SEM FIO', 4, ID(13)), item('ZZ CABO DE REDE CAT6 BLINDADO AZUL 305 M', 3, ID(14)), item('ZZ PARAFUSO SEXTAVADO INOX M8 X 40', 100, ID(15)),
    item('ZZ ARRUELA LISA INOX M8', 100), item('ZZ TERMINAL OLHAL 6 MM', 50), item('ZZ FITA ISOLANTE', 20), item('ZZ ABRAÇADEIRA DE NYLON 200 MM', 200)] };
const PEDIDO_VELHO = { ...BASE_PEDIDO, id: PID_VELHO, numero_pedido: 'PC-ZZB00', status_compra: 'Recebido', fornecedor: 'ZZ FORNECEDOR X', itens: [] };
// 30 itens (o "pedido real grande" que faltava testar): nomes de tamanhos variados, um deles com número de série
const PID_T = 'cccccccc-0000-4000-8000-000000000c04';
const NOMES_30 = ['ZZ PARAFUSO SEXTAVADO INOX M6 X 20', 'ZZ PORCA AUTOTRAVANTE M6', 'ZZ ARRUELA LISA M6', 'ZZ CONECTOR SUPERSEAL 2 VIAS MACHO', 'ZZ CHICOTE DE ALIMENTAÇÃO COM PORTA-FUSÍVEL 5 M'];
const PEDIDO_30 = { ...BASE_PEDIDO, id: PID_T, numero_pedido: 'PC-ZZB30', numero_oc: 'OC-ZZ-B30', descricao_material: 'ZZ MATERIAL DE MONTAGEM', fornecedor: 'ZZ FORNECEDOR T', quantidade: 300, quantidade_comprada: 300,
  data_prevista_recebimento: diaMais(3), itens: Array.from({ length: 30 }, (_, i) => item(`${NOMES_30[i % NOMES_30.length]} (${String(i + 1).padStart(2, '0')})`, 10, ID(i === 0 ? 1 : 20 + i))) };
const TODOS = [PEDIDO_S, PEDIDO_L, PEDIDO_30, PEDIDO_VELHO];
// as saídas da vistoria de pátio ainda na rua (o quadro embaixo da fila): texto comprido, uma atrasada e uma sem previsão
const saida = (n, mais) => ({ id: `eeeeeeee-0000-4000-8000-0000000000${n}`, tipo_servico: 'Servico Externo (Terceiro)', tipo_documento: 'OP', numero_documento: 'A1801.2610', veiculo_placa: 'ABC1D23', veiculo_modelo: 'TOYOTA HILUX CD SRV 4X4',
  destino: 'ZZ OFICINA DE PINTURA E FUNILARIA SÃO JOSÉ', data_saida: new Date(Date.now() - 3 * 86400e3).toISOString(), previsao_retorno: diaMais(2), responsavel_envio: 'PESSOA ZZ DA SILVA', solicitante: 'PESSOA ZZ DA SILVA', ...mais });
const SAIDAS = [saida('01', { previsao_retorno: diaMais(-4) }), saida('02', { previsao_retorno: null, tipo_servico: 'Funilaria/Pintura' }), saida('03', { tipo_servico: 'Lavagem', tipo_documento: 'OS', numero_documento: 'OS-0075/2026', destino: 'Lavagem do Zé' })];
const COM_BANCO = !!process.env.COM_BANCO;
// lotes parciais já chegados (a cena 'receber-lote' liga e desliga): com eles a conferência ganha as colunas Comprado, Já chegou e Falta
let LOTES = [];
const LOTE_ZZ = { id: 'ffffffff-0000-4000-8000-000000000f01', pedido_id: PID_S, cotacao_id: null, fornecedor: 'ZZ FORNECEDOR X', numero_nf: '4000', dia: diaMais(-1), quantidade: 3, observacoes: null, fotos: [], encerrado_em: null,
  itens: [{ posicao: 0, nome: 'ZZ ROTEADOR', recebido: 1 }, { posicao: 1, nome: 'ZZ CABO', recebido: 2 }] };
const MANIFESTOS = [{ id: 'mb-1', tipo: 'Recebimento', data: diaMais(-2), data_criacao: new Date(Date.now() - 2 * 86400e3).toISOString(), remetente: 'ZZ FORNECEDOR X', nf_referencia: '0004321', pedido_compra_id: PID_VELHO }];

const idsDaUrl = (url, campo) => { const m = new RegExp(campo + '=in\\.\\(([^)]*)\\)').exec(url); if (m) return m[1].split(',').map(s => s.replace(/"/g, '')); const e = new RegExp(campo + '=eq\\.([^&]+)').exec(url); return e ? [e[1]] : null; };
const ehObjeto = (r) => /pgrst\.object/.test(String(r?.headers?.()?.accept || ''));
const simular = (url, r) => {
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url)) {
    if (/status_compra=eq\.Comprado/.test(url)) return { body: [PEDIDO_S, PEDIDO_L, PEDIDO_30] };
    const ids = idsDaUrl(url, 'id');
    if (ids) { const achados = TODOS.filter(p => ids.includes(p.id)); if (!achados.length && !/cccccccc/.test(url)) return null; return { body: ehObjeto(r) ? (achados[0] || null) : achados }; }
    return null;
  }
  if (/\/rest\/v1\/pcp_pedidos_compra_valores\?/.test(url)) return { body: [{ pedido_id: PID_S, valor_compra: 1500, vencedoras_valores: {}, itens_valores: {} }, { pedido_id: PID_L, valor_compra: 48250.5, vencedoras_valores: {}, itens_valores: {} }] };
  if (/\/rest\/v1\/compras_entregas\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/compras_recebimentos_parciais\?/.test(url)) return { body: LOTES };
  if (/\/rest\/v1\/oples\?select=id,/.test(url)) return { body: [] };
  if (/\/rest\/v1\/engenharia_desenvolvimento\?select=id,titulo/.test(url)) return { body: [] };
  if (/\/rest\/v1\/compras_fornecedores\?select=nome,cnpj_cpf/.test(url)) {
    const cnpjs = (idsDaUrl(url, 'cnpj_cpf') || []).map(c => c.replace(/\D/g, ''));
    return { body: [...new Set(cnpjs)].filter(c => CADASTRO[c]).map(c => ({ nome: CADASTRO[c], cnpj_cpf: c })) };
  }
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && /nf_referencia=ilike/.test(url)) {
    const n = (/nf_referencia=ilike\.%?(\d+)%?/.exec(url) || [])[1] || '';
    return { body: MANIFESTOS.filter(m => String(m.nf_referencia).includes(n)) };
  }
  if (/\/rest\/v1\/logistica_manifestos\?/.test(url) && /tipo=eq\.Recebimento/.test(url)) return { body: [] };
  if (/\/rest\/v1\/cadastro_itens\?select=id,unidade/.test(url)) return { body: (idsDaUrl(url, 'id') || []).filter(i => /^dddddddd/.test(i)).map(i => ({ id: i, unidade: 'un' })) };
  if (/\/rest\/v1\/cadastro_itens\?select=id&/.test(url) && /tem_serial=eq\.true/.test(url)) return { body: (idsDaUrl(url, 'id') || []).filter(i => MARCADOS.includes(i)).map(i => ({ id: i })) };
  if (/\/rest\/v1\/(pcp_pedidos_compra_anexos|compras_chegadas_itens)\?/.test(url) && /cccccccc/.test(url)) return { body: [] };
  if (/rpc\/compras_notas_candidatas/.test(url)) return { body: { entrega: { numero_pedido: 'PC-ZZ', fornecedor: 'ZZ', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [] } };
  if (/\/rest\/v1\/vistorias_patio\?/.test(url)) return { body: SAIDAS };
  // o resto: vazio, sem ir ao banco (o HEAD de contagem precisa do cabeçalho)
  if (!COM_BANCO && /\/(rest|storage)\/v1\//.test(url)) {
    if (r.method() === 'HEAD') return { headers: { 'content-range': '*/0' }, body: [] };
    return { body: ehObjeto(r) ? null : [] };
  }
  return null;
};
const escritaSimulada = () => ({ status: 201, body: [] });

const clicarReceber = (page, pedido) => page.evaluate((p) => { const b = [...document.querySelectorAll(`.acn-main tr[data-recebimento-pedido="${p}"] button`)].find(x => x.innerText.trim() === 'Receber'); b?.click(); return !!b; }, pedido);
async function digitar(page, seletor, valor) {
  const c = await page.$(seletor); if (!c) return false;
  await c.focus(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  if (valor) await c.type(valor); await espera(250); return true;
}
async function esperarJanela(page) {
  await page.waitForFunction(() => /Receber Pedido/.test(document.body.innerText) && !/Carregando as entregas do pedido/.test(document.body.innerText), { timeout: 30000 });
  await espera(1200);
}
// contraste do texto (WCAG: 4,5 para texto comum, 3 para texto grande) contra o fundo de verdade, somando as camadas translúcidas; botão desligado fica de fora (a norma o isenta)
const CONTRASTE = () => {
  const out = [];
  const raiz = (window.__janelasAbertas && window.__janelasAbertas().slice(-1)[0]) || document.querySelector('.acn-main') || document.body;
  const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const sobre = (cima, baixo) => ({ r: cima.r * cima.a + baixo.r * (1 - cima.a), g: cima.g * cima.a + baixo.g * (1 - cima.a), b: cima.b * cima.a + baixo.b * (1 - cima.a), a: 1 });
  const fundoDe = (el) => {
    const camadas = [];
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { camadas.push(c); if (c.a >= 0.99) break; } }
    let f = camadas.length && camadas[camadas.length - 1].a >= 0.99 ? camadas.pop() : { r: 255, g: 255, b: 255, a: 1 };
    while (camadas.length) f = sobre(camadas.pop(), f);
    return f;
  };
  const vistos = new Set();
  for (const e of raiz.querySelectorAll('*')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue;
    const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (e.closest('button:disabled, [disabled], script, style')) continue;
    const cor = rgba(st.color); if (!cor) continue;
    const fundo = fundoDe(e); const texto = sobre({ ...cor, a: cor.a * (+st.opacity || 1) }, fundo);
    const L1 = lum(texto), L2 = lum(fundo); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(st.fontSize), negrito = (+st.fontWeight || 400) >= 700; const grande = px >= 24 || (px >= 18.66 && negrito);
    if (ratio < (grande ? 3 : 4.5)) {
      const txt = (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      const chave = e.tagName + '|' + String(e.className).slice(0, 40) + '|' + txt; if (vistos.has(chave)) continue; vistos.add(chave);
      out.push({ t: 'contraste-baixo', ratio: +ratio.toFixed(2), min: grande ? 3 : 4.5, txt, onde: e.tagName.toLowerCase() + '.' + String(e.className).split(/\s+/).slice(0, 3).join('.'), cor: st.color, fundo: 'rgb(' + [fundo.r, fundo.g, fundo.b].map(Math.round).join(',') + ')' });
      if (out.length >= 30) break;
    }
  }
  return out;
};

// o que esta medição acrescenta: a janela e a tabela de conferência saindo da borda, e o campo de série pequeno demais para tocar
const MEDIDAS_DA_JANELA = () => {
  const out = [];
  const jan = [...document.querySelectorAll('.modal-box, [role=dialog]')].filter(e => e.getBoundingClientRect().width > 1).slice(-1)[0];
  if (!jan) return out;
  const jr = jan.getBoundingClientRect();
  if (jr.right > window.innerWidth + 1 || jr.left < -1) out.push({ t: 'janela-fora-da-tela', left: Math.round(jr.left), right: Math.round(jr.right), vw: window.innerWidth });
  const conf = jan.querySelector('[data-conferencia-itens]');
  if (conf) {
    const cr = conf.getBoundingClientRect();
    if (cr.right > jr.right + 1 || cr.left < jr.left - 1) out.push({ t: 'conferencia-passa-da-janela', conf: [Math.round(cr.left), Math.round(cr.right)], janela: [Math.round(jr.left), Math.round(jr.right)] });
    let r = conf; while (r && r !== jan) { if (r.scrollWidth > r.clientWidth + 2 && getComputedStyle(r).overflowX !== 'visible' && r.getBoundingClientRect().width > 1) { out.push({ t: 'conferencia-rola-para-o-lado', classe: String(r.className).slice(0, 40), sw: r.scrollWidth, cw: r.clientWidth }); break; } r = r.parentElement; }
    for (const i of conf.querySelectorAll('input')) { const b = i.getBoundingClientRect(); if (b.width > 1 && (b.height < 30 || b.width < 60)) out.push({ t: 'campo-pequeno', aria: i.getAttribute('aria-label') || i.placeholder, w: Math.round(b.width), h: Math.round(b.height) }); }
    for (const i of conf.querySelectorAll('input')) { const b = i.getBoundingClientRect(); if (b.width > 1 && (b.right > jr.right + 1 || b.left < jr.left - 1)) out.push({ t: 'campo-fora-da-janela', aria: i.getAttribute('aria-label') || i.placeholder, right: Math.round(b.right), janelaRight: Math.round(jr.right) }); }
  }
  for (const b of jan.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.width > 1 && (r.right > jr.right + 1 || r.left < jr.left - 1)) out.push({ t: 'botao-fora-da-janela', txt: b.innerText.trim().slice(0, 40), right: Math.round(r.right) }); }
  return out;
};

(async () => {
  const quais = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PERFIS);
  for (const perfil of quais) {
    const P = PERFIS[perfil]; if (!P) { console.error('perfil?', perfil); continue; }
    const achados = [];
    const erros = new Set();
    const cena = async (nome, conteudo, usuario) => {
      if (process.env.SO_CENA && !process.env.SO_CENA.split(',').includes(nome)) return;   // SO_CENA=<nome>[,<nome>]: roda só essas cenas (para investigar)
      LOTES = nome === 'receber-lote' ? [LOTE_ZZ] : [];
      const t = await abrir({ largura: P.largura, altura: P.altura, toque: P.toque, simular, escritaSimulada, ...(usuario ? { usuario } : {}) });
      const { page, browser } = t;
      page.on('pageerror', e => erros.add(String(e.message || e).slice(0, 200)));
      if (process.env.LOG_CONSOLE) page.on('console', m => console.log('  [console]', m.type(), m.text().slice(0, 200)));
      await page.evaluateOnNewDocument(DOM);
      if (ESCURO) await page.evaluateOnNewDocument(() => { try { localStorage.setItem('acn-dark', '1'); } catch (e) { /* sem armazenamento */ } });
      const medir = async (rotulo, cheia = false) => {
        await espera(600);
        const a = await page.evaluate((o) => window.__auditar(o), { toque: P.toque });
        const e = await page.evaluate(EXTRAS);
        const j = await page.evaluate(MEDIDAS_DA_JANELA);
        const c = await page.evaluate(CONTRASTE);
        await page.screenshot({ path: path.join(SAIDA, `${perfil}__${nome}__${rotulo}.jpg`), type: 'jpeg', quality: 72, fullPage: cheia });
        achados.push({ cena: nome, parte: rotulo, escuro: ESCURO, main: e.main, auditoria: a.issues, extras: e.out, janela: j, contraste: c });
      };
      try { await conteudo(page, medir, t); } catch (err) {
        achados.push({ cena: nome, erro: String(err.stack || err).slice(0, 500) });
        try { await page.screenshot({ path: path.join(SAIDA, `ERRO__${perfil}__${nome}.jpg`), type: 'jpeg', quality: 72 }); } catch (e2) { console.error('sem foto do erro:', String(e2.message || e2).slice(0, 120)); }
      }
      await browser.close();
    };
    const abrirFila = async (page) => {
      await page.goto(BASE + '#/logistica/recebimento', { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await esperarSistema(page);
      await page.waitForFunction(() => !!document.querySelector('[data-barra-fila]'), { timeout: 40000 }); await espera(1200);
    };
    const buscar = async (page, texto) => { const c = await page.$('[data-busca-fila]'); await c.focus(); await c.type(texto, { delay: 2 }); await espera(900); };

    // 1) a fila (com a coluna Valor) e a mesma fila de quem não vê valores
    await cena('fila', async (page, medir) => {
      await abrirFila(page); await medir('tela', true);
      // a tabela da fila cabe na largura? se sobra, a coluna fixa "Ação" cobre o que está antes dela (a Previsão)
      const larguras = await page.evaluate(() => {
        const t = document.querySelector('.acn-main tr[data-recebimento-pedido]')?.closest('table'); if (!t) return null;
        let c = t.parentElement; while (c && !/(auto|scroll)/.test(getComputedStyle(c).overflowX)) c = c.parentElement;
        if (!c || getComputedStyle(t.querySelector('tbody tr')).display !== 'table-row') return { cartoes: true };
        return { sobra: Math.max(0, c.scrollWidth - c.clientWidth), caixa: c.clientWidth, colunas: [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim() + ':' + Math.round(th.getBoundingClientRect().width)).join(' ') };
      });
      console.log('  largura da fila', perfil, JSON.stringify(larguras));
      // o quadro das saídas da vistoria, embaixo da fila: quanto passa da largura (em cartões, no celular, não há o que medir)
      console.log('  largura das saídas', perfil, JSON.stringify(await page.evaluate(() => {
        const t = [...document.querySelectorAll('.acn-main .acn-rec-patio')].find((c) => /Saídas da vistoria/.test(c.innerText))?.querySelector('table'); if (!t) return null;
        if (getComputedStyle(t.querySelector('tbody tr')).display !== 'table-row') return { cartoes: true };
        const caixa = t.parentElement; return { sobra: Math.max(0, caixa.scrollWidth - caixa.clientWidth), caixa: caixa.clientWidth, colunas: [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim() + ':' + Math.round(th.getBoundingClientRect().width)).join(' ') };
      })));
      await page.evaluate(() => [...document.querySelectorAll('.acn-main .acn-rec-patio')].find((c) => /Saídas da vistoria/.test(c.innerText))?.scrollIntoView({ block: 'start' }));
      await medir('saidas');
      await page.evaluate(() => document.querySelector('.acn-main')?.scrollTo(0, 0));
      // o menu ⋯ da linha (imprimir a lista e etiquetas): rola até ele antes de clicar, porque rolar fecha o menu
      await page.evaluate(() => document.querySelector('.acn-main tr[data-recebimento-pedido] button[aria-label^="Mais ações"]')?.scrollIntoView({ block: 'center', inline: 'center' }));
      await espera(500);
      await page.evaluate(() => document.querySelector('.acn-main tr[data-recebimento-pedido] button[aria-label^="Mais ações"]')?.click());
      await page.waitForSelector('.acn-menu [role="menuitem"]', { timeout: 10000 });
      await medir('menu');
    });
    await cena('fila-sem-valores', async (page, medir) => { await abrirFila(page); await medir('tela', true); }, { ...USUARIO_ADMIN, ver_valores: false });

    // 2) a nota lida: sem entrega aberta (faixa + "Registrar sem pedido" + o Novo Registro preenchido) e já recebida (aviso vermelho)
    await cena('chave-sem-pedido', async (page, medir) => {
      await abrirFila(page); await buscar(page, CHAVE_W);
      await page.waitForSelector('[data-faixa-chave="nenhuma"]', { timeout: 15000 }); await espera(900);
      await medir('faixa');
      await page.evaluate(() => document.querySelector('[data-registrar-sem-pedido]')?.click());
      await page.waitForFunction(() => [...document.querySelectorAll('.acn-main label')].some(x => /NF Referencia/i.test(x.innerText)), { timeout: 15000 });
      await medir('novo-registro', true);
    });
    await cena('chave-ja-recebida', async (page, medir) => {
      await abrirFila(page); await buscar(page, CHAVE_X);
      await page.waitForSelector('[data-faixa-chave="ja-recebida"]', { timeout: 15000 }); await espera(900);
      await medir('faixas');
    });

    // 3) a janela de receber com a coluna de série: o pedido pequeno (um item marcado) e o comprido (nomes longos, três marcados)
    await cena('receber-serie', async (page, medir) => {
      await abrirFila(page);
      if (!(await clicarReceber(page, 'PC-ZZB01'))) throw new Error('não achei o Receber do PC-ZZB01');
      await esperarJanela(page);
      await medir('janela');
      await digitar(page, '.modal-box input[aria-label="Números de série de ZZ ROTEADOR"]', 'A1, A2');
      await medir('com-aviso-da-contagem');
      await page.evaluate(() => { const c = document.querySelector('.modal-box .acn-modal-corpo') || document.querySelector('.modal-box'); if (c) c.scrollTop = c.scrollHeight; });
      await medir('rolada-ao-fim');
    });
    await cena('receber-longo', async (page, medir) => {
      await abrirFila(page);
      if (!(await clicarReceber(page, 'PC-ZZB02'))) throw new Error('não achei o Receber do PC-ZZB02');
      await esperarJanela(page);
      await medir('janela');
      await digitar(page, '.modal-box input[aria-label^="Números de série de ZZ ROTEADOR"]', 'R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11');
      await medir('serie-comprida');
      await page.evaluate(() => { const c = document.querySelector('.modal-box .acn-modal-corpo') || document.querySelector('.modal-box'); if (c) c.scrollTop = c.scrollHeight; });
      await medir('rolada-ao-fim');
    });

    // 5) com um lote parcial já chegado
    await cena('receber-lote', async (page, medir) => {
      await abrirFila(page);
      if (!(await clicarReceber(page, 'PC-ZZB01'))) throw new Error('não achei o Receber do PC-ZZB01');
      await esperarJanela(page);
      await medir('janela');
      await page.evaluate(() => document.querySelector('.modal-box [data-conferencia-itens]')?.scrollIntoView({ block: 'start' }));
      await medir('conferencia');
    });

    // 4) o pedido de 30 itens: quanto a conferência ocupa de altura (no celular cada item é um cartão)
    await cena('receber-30', async (page, medir) => {
      await abrirFila(page);
      if (!(await clicarReceber(page, 'PC-ZZB30'))) throw new Error('não achei o Receber do PC-ZZB30');
      await esperarJanela(page);
      console.log('  conferência de 30 itens', perfil, JSON.stringify(await page.evaluate(() => {
        const conf = document.querySelector('.modal-box [data-conferencia-itens]'); if (!conf) return null;
        const linhas = [...conf.querySelectorAll('tbody tr')].map((tr) => Math.round(tr.getBoundingClientRect().height));
        return { itens: linhas.length, alturaDaConferencia: Math.round(conf.getBoundingClientRect().height), alturaPorItem: Math.round(linhas.reduce((a, b) => a + b, 0) / Math.max(1, linhas.length)), janela: window.innerHeight };
      })));
      await medir('janela');
      // dois itens diferentes do comprado, para ver a linha em alerta
      await digitar(page, '.modal-box input[aria-label^="Quantidade que chegou de ZZ PARAFUSO"]', '7');
      await page.evaluate(() => document.querySelector('.modal-box [data-conferencia-itens] tbody tr')?.scrollIntoView({ block: 'start' }));
      await medir('com-diferenca');
    });

    fs.writeFileSync(path.join(SAIDA, `${perfil}.json`), JSON.stringify({ perfil, erros: [...erros], achados }, null, 1));
    const altas = achados.flatMap(a => (a.auditoria || []).filter(i => i.sev === 'alta'));
    const extras = achados.reduce((n, a) => n + (a.extras || []).length, 0);
    const janela = achados.reduce((n, a) => n + (a.janela || []).length, 0);
    const contraste = achados.reduce((n, a) => n + (a.contraste || []).length, 0);
    console.log(perfil, 'partes:', achados.length, '· "alta":', altas.length, '· extras:', extras, '· da janela:', janela, '· contraste baixo:', contraste, '· erros de página:', erros.size, '· erros de cena:', achados.filter(a => a.erro).length);
  }
})().catch(e => { console.error('ERRO GERAL', e); process.exit(2); });
