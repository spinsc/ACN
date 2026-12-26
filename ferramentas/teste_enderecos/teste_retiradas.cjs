// Coleta combinada e carga retirada, item 4.6 do plano do Almoxarifado (Onda 4, 15/12/2026), no navegador, com dados INVENTADOS e TODA gravação simulada (nada chega ao banco):
//  A) a visão "Retiradas" da aba Fretes: as linhas, os filtros, a faixa das coletas vencidas, registrar a carga retirada, combinar a coleta, cancelar o registro, a leitura que falha e o celular;
//  B) a janela do frete: o quadro "Retirada da carga" e os selos do cartão;
//  C) a janela de embalar do FOB: os dois campos opcionais, a conferência do dia, a linha que abre "aguardando retirada" e a falha que nunca desfaz a embalagem.
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_retiradas.cjs [pasta das fotos]    (SO=A,B,C roda só uma parte)
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('node:url');
const { register } = require('node:module');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { objeto } = require('./saida_conjunta_dados.cjs');

register('./resolver_ts.mjs', pathToFileURL(__filename));
const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const instante = (deltaDias, hora = 12) => { const d = new Date(); d.setDate(d.getDate() + deltaDias); d.setHours(hora, 0, 0, 0); return d.toISOString(); };
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ tom: [...a.classList].find(c => c.startsWith('tom-')), texto: a.innerText.replace(/\s+/g, ' ') })));
const escrever = (page, seletor, texto) => page.evaluate((s, tx) => { const i = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set; set.call(i, tx); i.dispatchEvent(new Event('input', { bubbles: true })); }, seletor, texto);
const clicarTexto = (page, escopo, texto) => page.evaluate((d, t) => { const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase())); if (!b || b.disabled) return false; b.click(); return true; }, escopo, texto);
const dois = n => String(n).padStart(2, '0');
// o texto de um campo datetime-local (horário de Brasília, como as regras o leem) para daqui a N dias
const campoEm = (deltaDias, hhmm = '09:30') => { const d = new Date(Date.now() + deltaDias * 86400000); const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); return `${f}T${hhmm}`; };

let R;   // as regras (src/Retiradas.ts), para conferir os textos com a mesma conta
const carregarRegras = async () => { R = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'Retiradas.ts')).href); };

// ═══ os dados inventados ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const op = (n, extra) => ({ id: uuid(n), opl: `A99${n}.2612`, cliente_nome: `Cliente Inventado ${n}`, numero_nf: null, frete_responsavel: 'FOB', status_geral: 'Aguardando Liberacao Comercial', destino_cidade: 'Joinville', destino_uf: 'SC', ...extra });
const OPS = [op(1), op(2, { frete_responsavel: 'CIF' }), op(3, { frete_responsavel: 'CIF' }), op(4, { frete_responsavel: 'CIF' }), op(5, { numero_nf: '12345' })];
const frete = (n, opN, extra) => ({
  id: uuid(500 + n), direcao: 'outbound', status: 'Em Trânsito', descricao: `OP A99${opN}.2612 — Cliente Inventado ${opN}`, origem: 'Palhoça/SC', destino: 'Joinville/SC', data_prevista: null, data_coleta: instante(-3), data_entrega: null,
  transportadora: `Transportadora ${n}`, valor_frete: null, valor_nota: null, vencedora_id: null, justificativa_vencedora: null, numero_cte: null, codigo_rastreio: null, url_rastreio: null, canhoto_url: null, canhoto_nome: null,
  observacoes: null, grupo_envio_id: null, grupo_envio_obs: null, vinculo_tipo: 'op_os', vinculo_id: uuid(opN), vinculo_desc: `OP A99${opN}.2612`, cep_origem: null, cep_destino: null, cnpj_cpf_pagador: null, cnpj_cpf_remetente: null,
  cnpj_cpf_destinatario: null, destino_endereco: null, destino_destinatario: null, destino_telefone: null, quantidade_volumes: 3, peso_total: 20, medida_altura: 30, medida_largura: 40, medida_comprimento: 50, pedido_compra_id: null,
  criado_em: instante(-4), criado_por: 'zzteste@teste.local', criado_por_nome: 'ZZTESTE', ...extra,
});
const FRETES = [
  frete(1, 2),   // CIF com coleta combinada que já passou
  frete(2, 3),   // CIF em trânsito de que ninguém registrou a retirada
  frete(3, 4),   // CIF com a carga já retirada (a OP não tem nota)
  frete(4, 1, { direcao: 'inbound', status: 'Em Trânsito' }),   // entrada: nunca entra
  frete(5, 1, { status: 'Cotação', transportadora: null, data_coleta: null }),   // ainda em cotação: nunca entra
];
const ret = (n, opN, extra) => ({
  id: uuid(800 + n), opl_id: uuid(opN), opl: `A99${opN}.2612`, frete_id: null, remessa_id: null, combinada_para: null, quem_retira: null, volumes_embalados: null, retirada_em: null, retirou_nome: null, volumes_conferidos: null,
  observacao: null, criado_em: instante(-2), criado_por: 'Fulano', atualizado_em: instante(-2), atualizado_por: 'Fulano', cancelada_em: null, cancelada_por: null, cancelada_motivo: null, historico: [], ...extra,
});
const RETIRADAS = [
  ret(1, 1, { combinada_para: instante(1, 9), quem_retira: 'Transportes Ágil', volumes_embalados: 2 }),   // FOB aguardando, combinada para amanhã
  ret(2, 2, { frete_id: uuid(501), combinada_para: instante(-1, 9), quem_retira: 'Transportadora 1', volumes_embalados: 3 }),   // CIF com a coleta vencida
  ret(3, 4, { frete_id: uuid(503), retirada_em: instante(0, 8), retirou_nome: 'Zé Motorista', volumes_embalados: 3, volumes_conferidos: 3 }),   // CIF retirada, OP sem nota
  ret(4, 5, { retirada_em: instante(-1, 10), retirou_nome: 'Cliente Retirou', volumes_embalados: 1, volumes_conferidos: 1 }),   // FOB retirada, OP com nota
];
const estado = { retiradasFalham: false, opsFalham: false, registrarResposta: null, falhaDoCombinar: false };

const simularFretes = (url) => {
  let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch (e) { /* % solto: vale a crua */ }
  if (/\/rest\/v1\/pcp_fretes\?/.test(u)) return { body: FRETES };
  if (/\/rest\/v1\/op_retiradas\?/.test(u)) return estado.retiradasFalham ? { status: 500, body: { message: 'falha simulada das retiradas' } } : { body: RETIRADAS };
  if (/\/rest\/v1\/oples\?/.test(u) && /select=id,\s*opl,\s*cliente_nome/.test(u)) return estado.opsFalham ? { status: 500, body: { message: 'falha simulada das OPs' } } : { body: OPS };
  if (/\/rest\/v1\/(pcp_fretes_valores|pcp_cotacoes_fretes_valores|pcp_aprovacoes_fretes_valores|pcp_aprovacoes_fretes|pcp_cotacoes_fretes|pcp_pedidos_compra)\?/.test(u)) return { body: [] };
  if (/\/rest\/v1\/fretes_alcadas_aprovacao\?/.test(u)) return { body: [] };
  return null;
};
const escritaFretes = (url, metodo) => {
  if (/\/storage\/v1\/object\//.test(url)) return { body: { Key: 'acn-privado/teste', Id: 'x' } };
  if (/\/rest\/v1\/rpc\/op_retirada_registrar/.test(url)) return estado.registrarResposta || { body: { retirada: { ...RETIRADAS[0], retirada_em: instante(0, 8), retirou_nome: 'Motorista Zé' }, avisos: [] } };
  if (/\/rest\/v1\/rpc\/op_retirada_combinar/.test(url)) return { body: { ...RETIRADAS[0] } };
  if (/\/rest\/v1\/rpc\/op_retirada_cancelar/.test(url)) return { body: { ...RETIRADAS[0], cancelada_em: instante(0, 8) } };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const rpcs = (gravacoes, nome) => gravacoes.filter(g => g.metodo === 'POST' && new RegExp('/rest/v1/rpc/' + nome).test(g.url)).map(corpo);
const linhasDaVisao = (page) => page.evaluate(() => [...document.querySelectorAll('[data-teste="retiradas"] tbody tr')].map(tr => ({ chave: tr.getAttribute('data-retirada'), situacao: tr.getAttribute('data-situacao'), texto: tr.innerText.replace(/\s+/g, ' ').trim() })));
const clicarChip = (page, texto) => page.evaluate((t) => { const b = [...document.querySelectorAll('.acn-fre-filtros .acn-chips button')].find(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith(t)); if (!b) return false; b.click(); return true; }, texto);

// ═══ A) a visão "Retiradas" ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
async function visao() {
  console.log('A) A visão "Retiradas" da aba Fretes');
  Object.assign(estado, { retiradasFalham: false, opsFalham: false, registrarResposta: null });
  const t = await abrir({ largura: 1600, altura: 950, simular: simularFretes, escritaSimulada: escritaFretes });
  const { page, gravacoes } = t;
  try {
    await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 });
    await espera(1500);
    // A1. o chip da visão traz quantas cargas aguardam retirada
    const chip = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-filtros .acn-chips button')].find(x => /^Retiradas/.test(x.innerText.trim())); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
    confere('o chip "Retiradas" mostra quantas cargas aguardam retirada (2)', chip === 'Retiradas 2', chip);
    await clicarChip(page, 'Retiradas');
    await page.waitForSelector('[data-teste="retiradas"] tbody tr', { timeout: 15000 });
    await espera(500);
    confere('o endereço guarda a visão', /visao=retiradas/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
    // A2. o padrão é "Aguardando retirada", com a coleta vencida primeiro
    let linhas = await linhasDaVisao(page);
    confere('o padrão mostra só o que aguarda retirada (2 linhas), a coleta vencida primeiro', linhas.length === 2 && linhas[0].chave === 'r:' + uuid(802) && linhas[1].chave === 'r:' + uuid(801), linhas.map(l => l.chave));
    confere('a coleta vencida está marcada como atrasada', linhas[0].situacao === 'atrasada' && /já passou/.test(linhas[0].texto), linhas[0]);
    confere('a linha do FOB diz que o cliente retira, a combinada e quem retira', /FOB · o cliente retira/.test(linhas[1].texto) && /Transportes Ágil/.test(linhas[1].texto) && new RegExp(R.dataHoraBR(instante(1, 9)).replace('/', '\\/')).test(linhas[1].texto), linhas[1]);
    confere('o cliente e a cidade vêm da OP', /Cliente Inventado 1/.test(linhas[1].texto) && /Joinville\/SC/.test(linhas[1].texto), linhas[1].texto);
    const faixa = await page.evaluate(() => { const f = document.querySelector('[data-teste="retiradas-atrasadas"]'); return f ? f.innerText.replace(/\s+/g, ' ') : null; });
    confere('a faixa vermelha conta as coletas vencidas (1)', !!faixa && /1 carga com a coleta combinada já vencida/.test(faixa), faixa);
    confere('os números do topo e os filtros de frete saem de cena nesta visão', !(await page.$('.acn-fre-kpis')) && !(await page.$('[aria-label="Filtrar fretes"]')));
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-lista.png') });

    // A3. os outros filtros
    await clicarChip(page, 'Em trânsito, sem registro'); await espera(400);
    linhas = await linhasDaVisao(page);
    confere('"Em trânsito, sem registro": só o frete de saída que ninguém registrou (entrada, cotação e os já registrados ficam fora)', linhas.length === 1 && linhas[0].chave === 'f:' + uuid(502) && linhas[0].situacao === 'sem-registro', linhas);
    confere('e o endereço guarda o filtro', /retirada=sem-registro/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
    await clicarChip(page, 'Retiradas ('); await espera(400);
    linhas = await linhasDaVisao(page);
    confere('"Retiradas": as duas cargas já retiradas, a mais nova em cima', linhas.length === 2 && linhas[0].chave === 'r:' + uuid(803) && linhas[1].chave === 'r:' + uuid(804), linhas.map(l => l.chave));
    confere('a carga retirada mostra quem levou e os volumes conferidos', /Zé Motorista/.test(linhas[0].texto) && /Carga retirada/.test(linhas[0].texto), linhas[0].texto);
    confere('só a OP sem nota ganha o selo vermelho "Retirada sem NF"', /Retirada sem NF/.test(linhas[0].texto) && !/Retirada sem NF/.test(linhas[1].texto), linhas.map(l => l.texto));
    await clicarChip(page, 'Retirada sem NF'); await espera(400);
    linhas = await linhasDaVisao(page);
    confere('"Retirada sem NF": só a da OP sem nota', linhas.length === 1 && linhas[0].chave === 'r:' + uuid(803), linhas.map(l => l.chave));
    await clicarChip(page, 'Todas'); await espera(400);
    confere('"Todas": as cinco linhas', (await linhasDaVisao(page)).length === 5);
    // a busca é a da barra de cima
    await escrever(page, '.acn-fre-busca input', 'transportes agil'); await espera(400);
    linhas = await linhasDaVisao(page);
    confere('a busca da barra de cima vale aqui, sem acento (quem retira)', linhas.length === 1 && linhas[0].chave === 'r:' + uuid(801), linhas.map(l => l.chave));
    await escrever(page, '.acn-fre-busca input', ''); await espera(300);
    await clicarChip(page, 'Aguardando retirada'); await espera(400);

    // A4. registrar a carga retirada (a linha já existe: vai o id)
    estado.registrarResposta = { body: { retirada: { ...RETIRADAS[0], retirada_em: instante(0, 8), retirou_nome: 'Motorista Zé', volumes_conferidos: 1 }, avisos: ['sem_nf', 'volumes_diferentes'] } };
    gravacoes.length = 0;
    await page.evaluate(() => { const tr = document.querySelector('[data-retirada="r:00000000-0000-4000-8000-000000000801"]'); [...tr.querySelectorAll('button')].find(b => /Carga retirada/.test(b.innerText)).click(); });
    await page.waitForSelector('[data-teste="janela-registrar-retirada"]', { timeout: 8000 });
    const ini = await page.evaluate(() => ({ quando: document.querySelector('#ret-reg-quando').value, quem: document.querySelector('#ret-reg-quem').value, vol: document.querySelector('#ret-reg-vol').value }));
    confere('a janela abre com "agora", quem retira (o que foi combinado) e os volumes embalados', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(ini.quando) && ini.quem === 'Transportes Ágil' && ini.vol === '2', ini);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-registrar.png') });
    await escrever(page, '#ret-reg-quem', 'A'); await espera(200);
    await clicarTexto(page, '[data-teste="janela-registrar-retirada"] .acn-modal-rodape', 'Registrar a carga retirada');
    await espera(500);
    confere('nome de 1 letra: a janela recusa antes de gravar, em vermelho', rpcs(gravacoes, 'op_retirada_registrar').length === 0 && /pelo menos 2 letras/.test(await page.$eval('[data-teste="janela-registrar-retirada"] .acn-faixa', e => e.innerText)));
    await escrever(page, '#ret-reg-quem', 'Motorista Zé');
    await escrever(page, '#ret-reg-vol', '1');
    await escrever(page, '#ret-reg-quando', campoEm(1, '23:59')); await espera(200);
    await clicarTexto(page, '[data-teste="janela-registrar-retirada"] .acn-modal-rodape', 'Registrar a carga retirada');
    await espera(400);
    confere('dia no futuro: a janela recusa antes de gravar', rpcs(gravacoes, 'op_retirada_registrar').length === 0 && /no futuro/.test(await page.$eval('[data-teste="janela-registrar-retirada"] .acn-faixa', e => e.innerText)));
    await escrever(page, '#ret-reg-quando', campoEm(-1, '08:00'));
    await clicarTexto(page, '[data-teste="janela-registrar-retirada"] .acn-modal-rodape', 'Registrar a carga retirada');
    await espera(1500);
    const reg = rpcs(gravacoes, 'op_retirada_registrar');
    confere('grava UMA vez pela função do banco, com o id da linha e sem espaços no nome', reg.length === 1 && reg[0].p && reg[0].p.id === uuid(801) && reg[0].p.retirou_nome === 'Motorista Zé', reg);
    confere('o dia vai com o fuso de Brasília e os volumes conferidos como número', reg.length === 1 && /-03:00$/.test(reg[0].p.retirada_em) && reg[0].p.volumes_conferidos === 1 && reg[0].p.observacao === null, reg[0] && reg[0].p);
    const av = await avisos(page);
    confere('o aviso vermelho diz que a carga saiu sem NF e que os volumes não batem (3 embalados, 1 conferido)', av.some(a => a.tom === 'tom-erro' && /sem NF/.test(a.texto) && /volumes/.test(a.texto)), av);
    confere('a janela fechou depois de gravar', !(await page.$('[data-teste="janela-registrar-retirada"]')));

    // A5. o frete em trânsito sem registro: combinar a coleta e registrar criam a linha pelo alvo
    await clicarChip(page, 'Em trânsito, sem registro'); await espera(400);
    gravacoes.length = 0;
    await page.evaluate(() => { const tr = document.querySelector('[data-retirada="f:00000000-0000-4000-8000-000000000502"]'); const menu = tr.querySelector('button[aria-label="Mais ações da retirada"]'); menu.click(); });
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item, .acn-menu button')].find(x => /Combinar a coleta/.test(x.innerText)).click());
    await page.waitForSelector('[data-teste="janela-combinar-retirada"]', { timeout: 8000 });
    const iniC = await page.evaluate(() => ({ quem: document.querySelector('#ret-comb-quem').value, vol: document.querySelector('#ret-comb-vol').value }));
    confere('combinar abre com a transportadora do frete e os volumes do pedido de frete', iniC.quem === 'Transportadora 2' && iniC.vol === '3', iniC);
    await escrever(page, '#ret-comb-quando', campoEm(-30)); await espera(200);
    await clicarTexto(page, '[data-teste="janela-combinar-retirada"] .acn-modal-rodape', 'Combinar a coleta'); await espera(400);
    confere('dia de 30 dias atrás: recusa antes de gravar', rpcs(gravacoes, 'op_retirada_combinar').length === 0 && /últimos 7 dias/.test(await page.$eval('[data-teste="janela-combinar-retirada"] .acn-faixa', e => e.innerText)));
    await escrever(page, '#ret-comb-quando', campoEm(2, '14:00'));
    await clicarTexto(page, '[data-teste="janela-combinar-retirada"] .acn-modal-rodape', 'Combinar a coleta'); await espera(1200);
    const comb = rpcs(gravacoes, 'op_retirada_combinar');
    confere('combinar grava pela função, ligando a retirada ao frete e à OP dele', comb.length === 1 && comb[0].p.opl_id === uuid(3) && comb[0].p.frete_id === uuid(502) && comb[0].p.remessa_id === null, comb);
    confere('com o dia combinado em Brasília, quem retira e os volumes', comb.length === 1 && /T14:00:00-03:00$/.test(comb[0].p.combinada_para) && comb[0].p.quem_retira === 'Transportadora 2' && comb[0].p.volumes_embalados === 3, comb[0] && comb[0].p);

    gravacoes.length = 0;
    await page.evaluate(() => { const tr = document.querySelector('[data-retirada="f:00000000-0000-4000-8000-000000000502"]'); [...tr.querySelectorAll('button')].find(b => /Carga retirada/.test(b.innerText)).click(); });
    await page.waitForSelector('[data-teste="janela-registrar-retirada"]', { timeout: 8000 });
    await escrever(page, '#ret-reg-quem', 'Motorista Y');
    estado.registrarResposta = null;
    await clicarTexto(page, '[data-teste="janela-registrar-retirada"] .acn-modal-rodape', 'Registrar a carga retirada'); await espera(1200);
    const reg2 = rpcs(gravacoes, 'op_retirada_registrar');
    confere('registrar uma carga sem linha ainda cria pelo alvo (OP e frete), sem id', reg2.length === 1 && !('id' in reg2[0].p) && reg2[0].p.opl_id === uuid(3) && reg2[0].p.frete_id === uuid(502), reg2);
    const av2 = await avisos(page);
    confere('registro sem aviso do banco: aviso verde simples', av2.some(a => a.tom === 'tom-ok' && /Carga retirada registrada/.test(a.texto)), av2);

    // A6. cancelar o registro
    await clicarChip(page, 'Retiradas ('); await espera(400);
    gravacoes.length = 0;
    await page.evaluate(() => { const tr = document.querySelector('[data-retirada="r:00000000-0000-4000-8000-000000000804"]'); tr.querySelector('button[aria-label="Mais ações da retirada"]').click(); });
    await espera(300);
    await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"], .acn-menu-item, .acn-menu button')].find(x => /Cancelar o registro/.test(x.innerText)).click());
    await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 });
    await espera(400); await page.click('.acn-dialogo-campo');
    await page.type('.acn-dialogo-campo', 'registrei na OP errada');
    await page.click('.acn-dialogo-btn.primario'); await espera(1200);
    const canc = rpcs(gravacoes, 'op_retirada_cancelar');
    confere('cancelar grava pela função, com o id e o motivo', canc.length === 1 && canc[0].p_id === uuid(804) && canc[0].p_motivo === 'registrei na OP errada', canc);

    // A7. layout: sem rolagem lateral na página e a tabela dentro da moldura
    const larg = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth - document.documentElement.clientWidth, moldura: !!document.querySelector('[data-teste="retiradas"] .acn-rolagem') }));
    confere('a página não rola de lado e a tabela fica na moldura de rolagem', larg.pagina <= 1 && larg.moldura, larg);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }

  // A8. a leitura das retiradas falha: nunca vira "nenhuma retirada"
  estado.retiradasFalham = true;
  const t2 = await abrir({ largura: 1500, altura: 900, simular: simularFretes, escritaSimulada: escritaFretes });
  try {
    await t2.page.goto(BASE + '#/logistica/fretes?visao=retiradas', { waitUntil: 'domcontentloaded' });
    await esperarSistema(t2.page);
    await t2.page.waitForSelector('[data-teste="retiradas"]', { timeout: 40000 }); await espera(1500);
    const txt = await t2.page.evaluate(() => document.querySelector('[data-teste="retiradas"]').innerText.replace(/\s+/g, ' '));
    confere('leitura recusada: a faixa vermelha diz que não foi possível ler (e que isso não quer dizer "nada aguardando")', /Não foi possível ler as retiradas: falha simulada das retiradas/.test(txt) && /não quer dizer que nenhuma carga/.test(txt), txt);
    confere('e a tela NÃO diz "Nenhuma retirada registrada"', !/Nenhuma retirada registrada|Nenhuma carga com este filtro/.test(txt), txt);
    const chips = await t2.page.evaluate(() => [...document.querySelectorAll('[aria-label="Filtrar retiradas"] button')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
    const numeros = await t2.page.evaluate(() => document.querySelectorAll('[aria-label="Filtrar retiradas"] button em').length);
    confere('os chips ficam sem número (nada de "0")', chips.length === 5 && numeros === 0, { chips, numeros });
  } finally { await t2.browser.close(); }

  // A9. a leitura das OPs falha: a lista aparece, avisa e não afirma "sem NF"
  estado.retiradasFalham = false; estado.opsFalham = true;
  const t3 = await abrir({ largura: 1500, altura: 900, simular: simularFretes, escritaSimulada: escritaFretes });
  try {
    await t3.page.goto(BASE + '#/logistica/fretes?visao=retiradas&retirada=retiradas', { waitUntil: 'domcontentloaded' });
    await esperarSistema(t3.page);
    await t3.page.waitForSelector('[data-teste="retiradas"] tbody tr', { timeout: 40000 }); await espera(1000);
    const txt = await t3.page.evaluate(() => document.querySelector('[data-teste="retiradas"]').innerText.replace(/\s+/g, ' '));
    confere('OPs não lidas: a faixa âmbar avisa que o "Retirada sem NF" não foi conferido', /Não foi possível ler as OPs: falha simulada das OPs/.test(txt) && /não foi conferido/.test(txt), txt);
    const sel = await t3.page.evaluate(() => [...document.querySelectorAll('[data-teste="retiradas"] tbody .acn-selo, [data-teste="retiradas"] tbody [class*="selo"]')].map(x => x.innerText.trim()).filter(Boolean));
    confere('nenhum selo "Retirada sem NF" aparece sem a OP lida', !sel.some(s => /Retirada sem NF/.test(s)), sel);
  } finally { await t3.browser.close(); }
  estado.opsFalham = false;

  // A10. celular
  const t4 = await abrir({ largura: 390, altura: 850, toque: true, simular: simularFretes, escritaSimulada: escritaFretes });
  try {
    await t4.page.goto(BASE + '#/logistica/fretes?visao=retiradas', { waitUntil: 'domcontentloaded' });
    await esperarSistema(t4.page);
    await t4.page.waitForSelector('[data-teste="retiradas"] tbody tr', { timeout: 40000 }); await espera(1000);
    const m = await t4.page.evaluate(() => ({ pagina: document.documentElement.scrollWidth - document.documentElement.clientWidth, linhas: document.querySelectorAll('[data-teste="retiradas"] tbody tr').length }));
    confere('no celular a lista aparece (2 linhas) e a página não rola de lado', m.linhas === 2 && m.pagina <= 1, m);
    await t4.page.screenshot({ path: path.join(FOTOS, 'retiradas-celular.png') });
    await t4.page.evaluate(() => { const tr = document.querySelector('[data-teste="retiradas"] tbody tr'); [...tr.querySelectorAll('button')].find(b => /Carga retirada/.test(b.innerText)).click(); });
    await t4.page.waitForSelector('[data-teste="janela-registrar-retirada"]', { timeout: 8000 }); await espera(400);
    const j = await t4.page.evaluate(() => { const b = document.querySelector('[data-teste="janela-registrar-retirada"]').getBoundingClientRect(); return { largura: Math.round(b.width), cabe: b.right <= innerWidth + 1 && b.left >= -1 }; });
    confere('a janela de registrar cabe na tela do celular', j.cabe, j);
    await t4.page.screenshot({ path: path.join(FOTOS, 'retiradas-registrar-celular.png') });
  } finally { await t4.browser.close(); }
}

// ═══ B) a janela do frete e o cartão ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
async function janelaDoFrete() {
  console.log('B) A janela do frete: o quadro "Retirada da carga" e os selos do cartão');
  Object.assign(estado, { retiradasFalham: false, opsFalham: false, registrarResposta: null });
  const t = await abrir({ largura: 1600, altura: 950, simular: simularFretes, escritaSimulada: escritaFretes });
  const { page, gravacoes } = t;
  try {
    await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForSelector('.acn-fre-quadro', { timeout: 40000 }); await espera(1500);
    const cartao = (n) => page.evaluate((i) => { const c = document.querySelector(`.acn-fre-card[data-frete="${i}"]`); return c ? c.innerText.replace(/\s+/g, ' ') : null; }, uuid(n));
    const c1 = await cartao(501), c2 = await cartao(502), c3 = await cartao(503);
    confere('o cartão com a coleta vencida tem o selo vermelho "já passou"', !!c1 && /Coleta combinada para .* já passou/.test(c1), c1);
    confere('o frete sem registro de retirada não ganha selo nenhum de retirada', !!c2 && !/Coleta combinada|Carga retirada|Retirada sem NF/.test(c2), c2);
    confere('o cartão com a carga retirada mostra "Carga retirada dd/mm" e "Retirada sem NF" (a OP não tem nota)', !!c3 && /Carga retirada \d\d\/\d\d/.test(c3) && /Retirada sem NF/.test(c3), c3);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-quadro-selos.png') });

    // o quadro dentro da janela
    await page.evaluate((i) => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(502));
    await page.waitForSelector('.acn-fre-jan [data-teste="retirada-do-frete"]', { timeout: 15000 }); await espera(500);
    let q = await page.evaluate(() => document.querySelector('[data-teste="retirada-do-frete"]').innerText.replace(/\s+/g, ' '));
    confere('frete sem registro: o quadro explica que "em trânsito" é só a transportadora escolhida e oferece as duas ações', /Ninguém combinou nem registrou/.test(q) && /Carga retirada/.test(q) && /Combinar a coleta/.test(q), q);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-janela-frete.png') });
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="retirada-do-frete"] button')].find(b => /Carga retirada/.test(b.innerText)).click());
    await page.waitForSelector('[data-teste="janela-registrar-retirada"]', { timeout: 8000 });
    await escrever(page, '#ret-reg-quem', 'Motorista Y');
    await clicarTexto(page, '[data-teste="janela-registrar-retirada"] .acn-modal-rodape', 'Registrar a carga retirada'); await espera(1500);
    const reg = rpcs(gravacoes, 'op_retirada_registrar');
    confere('registrar pela janela do frete liga a retirada ao frete e à OP dele', reg.length === 1 && reg[0].p.frete_id === uuid(502) && reg[0].p.opl_id === uuid(3) && reg[0].p.retirou_nome === 'Motorista Y', reg);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /^(Fechar|Cancelar)$/.test(x.innerText.trim())); if (b) b.click(); });
    await espera(500);

    // frete com a coleta combinada: o quadro mostra os dados e muda o texto do botão
    await page.evaluate((i) => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(501));
    await page.waitForSelector('.acn-fre-jan [data-teste="retirada-do-frete"]', { timeout: 15000 }); await espera(500);
    q = await page.evaluate(() => document.querySelector('[data-teste="retirada-do-frete"]').innerText.replace(/\s+/g, ' '));
    confere('frete com coleta combinada: mostra o dia, quem retira e os volumes', /Combinada para/.test(q) && /Transportadora 1/.test(q) && /Volumes embalados 3/.test(q) && /Mudar a coleta combinada/.test(q), q);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fre-jan .acn-modal-rodape button')].find(x => /^(Fechar|Cancelar)$/.test(x.innerText.trim())); if (b) b.click(); });
    await espera(500);
    // frete com a carga retirada: os dados da retirada e o botão de cancelar o registro (nada de registrar de novo)
    await page.evaluate((i) => document.querySelector(`.acn-fre-card[data-frete="${i}"]`).click(), uuid(503));
    await page.waitForSelector('.acn-fre-jan [data-teste="retirada-do-frete"]', { timeout: 15000 }); await espera(500);
    q = await page.evaluate(() => document.querySelector('[data-teste="retirada-do-frete"]').innerText.replace(/\s+/g, ' '));
    confere('frete já retirado: mostra quem retirou e os volumes conferidos; sem botão de registrar de novo', /Retirou Zé Motorista/.test(q) && /Volumes conferidos 3/.test(q) && !/Carga retirada\s*Combinar|Combinar a coleta/.test(q) && /Cancelar o registro/.test(q), q);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-janela-frete-retirado.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }
}

// ═══ C) a janela de embalar do FOB ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'FOB', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null,
  destino_logradouro: 'Rua A', destino_numero: '10', destino_bairro: 'Centro', destino_complemento: 'Sala 1', destino_destinatario: 'ZZ Fulano', destino_telefone: '(48) 99999-0000' };
const OP_FOB = { ...base, id: uuid(44), opl: 'A9944.2612', opl_norm: 'a9944.2612' };
const estC = { combinarFalha: false };
const simularC = (url, r) => {
  const obj = objeto(r.headers());
  let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch (e) { /* URL com % solto: vale a crua */ }
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u)) return { body: [] };
    if (/baixa_pendente=not\.is\.null/.test(u)) return { body: [] };
    if (u.includes(`id=eq.${OP_FOB.id}`)) { if (/select=status_geral(&|$)/.test(u)) return { body: obj ? { status_geral: OP_FOB.status_geral } : [{ status_geral: OP_FOB.status_geral }] }; return { body: obj ? OP_FOB : [OP_FOB] }; }
    if (/status_geral=in\./.test(u)) return { body: [OP_FOB] };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/(pcp_fretes|op_remessas|op_remessa_complementos|opl_anexos|auth_usuarios|notificacoes_responsaveis)\?/.test(u)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(u)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaC = (url, metodo, c, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/rpc\/op_retirada_combinar/.test(url)) return estC.combinarFalha ? { status: 400, body: { code: 'RT002', message: 'A OP não existe mais ou foi excluída. Feche a janela e veja de novo.' } } : { body: { ...ret(9, 44), opl: OP_FOB.opl } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

async function abrirEmbalagemFob(t) {
  const { page } = t;
  await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
  const achou = await page.evaluate((o) => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o)); const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes('EMBALAR')); if (!b || b.disabled) return false; b.click(); return true; }, OP_FOB.opl);
  if (!achou) throw new Error('não achei o EMBALAR da OP inventada');
  await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(800);
  for (const c of await page.$$('.acn-alm-emb input:not([type=file]):not([readonly])')) {
    const rot = await c.evaluate(e => (e.getAttribute('aria-label') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText) || e.closest('.form-group, label, div')?.innerText || '').toLowerCase());
    if (/peso|altura|largura|comprimento/.test(rot) && !(await c.evaluate(e => e.value))) await c.type('10');
  }
  const serial = await page.$('#alm-seriais'); if (serial) await serial.type('ZZSERIAL1');
}
const finalizar = async (page) => { if (!await clicarTexto(page, '.acn-alm-emb .acn-modal-rodape', 'Finalizar')) throw new Error('não achei o Finalizar'); await espera(5500); };

async function embalagem() {
  console.log('C) A janela de embalar do FOB');
  estC.combinarFalha = false;
  // C1. os campos aparecem no FOB, somem no CIF, e dia fora do limite barra antes de gravar
  let t = await abrir({ largura: 1500, altura: 950, simular: simularC, escritaSimulada: escritaC });
  try {
    await abrirEmbalagemFob(t);
    const { page, gravacoes } = t;
    confere('o FOB mostra os dois campos opcionais (retirada combinada para e quem retira)', !!(await page.$('[data-teste="retirada-do-fob"] #ret-fob-quando')) && !!(await page.$('[data-teste="retirada-do-fob"] #ret-fob-quem')));
    confere('e diz que são opcionais', /opcional/i.test(await page.$eval('[data-teste="retirada-do-fob"]', e => e.innerText)));
    await page.evaluate(() => document.querySelector('[data-teste="retirada-do-fob"]').scrollIntoView({ block: 'center' })); await espera(300);
    await page.screenshot({ path: path.join(FOTOS, 'retiradas-embalar-fob.png') });
    // trocar para CIF esconde os campos
    await page.evaluate(() => [...document.querySelectorAll('#alm-frete button')].find(b => /^CIF/.test(b.innerText.trim())).click()); await espera(300);
    confere('trocando para CIF os campos somem', !(await page.$('[data-teste="retirada-do-fob"]')));
    await page.evaluate(() => [...document.querySelectorAll('#alm-frete button')].find(b => /^FOB/.test(b.innerText.trim())).click()); await espera(300);
    confere('voltando para FOB eles voltam', !!(await page.$('[data-teste="retirada-do-fob"]')));
    // dia de 30 dias atrás: recusa antes de baixar estoque ou gravar
    await escrever(page, '#ret-fob-quando', campoEm(-30)); await espera(300);
    confere('dia fora do limite: o aviso vermelho aparece sob o campo', /últimos 7 dias/.test(await page.$eval('[data-teste="retirada-do-fob-erro"]', e => e.innerText)));
    gravacoes.length = 0;
    await finalizar(page);
    const av = await avisos(page);
    confere('Finalizar não grava nada (nem a OP, nem a retirada) e o aviso diz o porquê', gravacoes.length === 0 && av.some(a => /últimos 7 dias/.test(a.texto)), { gravacoes: gravacoes.map(g => g.metodo + ' ' + g.url), av });
    await escrever(page, '#ret-fob-quando', '');
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await t.browser.close(); }

  // C2. com o dia e quem retira: a OP anda como sempre (sem pedido de frete), a linha de retirada abre e o recado do andamento diz
  t = await abrir({ largura: 1500, altura: 950, simular: simularC, escritaSimulada: escritaC });
  try {
    await abrirEmbalagemFob(t);
    const { page, gravacoes } = t;
    const quando = campoEm(2, '09:30');
    await escrever(page, '#ret-fob-quando', quando);
    await escrever(page, '#ret-fob-quem', ' Transportadora do Cliente ');
    await espera(300);
    gravacoes.length = 0;
    await finalizar(page);
    const oplPatch = gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url));
    confere('a OP anda como sempre: grava a embalagem e vai para a liberação comercial', oplPatch.some(g => /Aguardando Liberacao Comercial/.test(g.corpo || '')), oplPatch.map(g => g.corpo));
    confere('FOB não abre pedido de frete', !gravacoes.some(g => g.metodo === 'POST' && /\/rest\/v1\/pcp_fretes/.test(g.url)));
    const comb = rpcs(gravacoes, 'op_retirada_combinar');
    confere('abre a linha "aguardando retirada" UMA vez, pela função do banco, ligada só à OP', comb.length === 1 && comb[0].p.opl_id === OP_FOB.id && comb[0].p.frete_id === null && comb[0].p.remessa_id === null, comb);
    confere('com o dia combinado (fuso de Brasília), quem retira sem espaços e os volumes embalados', comb.length === 1 && comb[0].p.combinada_para === `${quando}:00-03:00` && comb[0].p.quem_retira === 'Transportadora do Cliente' && comb[0].p.volumes_embalados === 1, comb[0] && comb[0].p);
    const recado = gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/op_acompanhamentos/.test(g.url)).map(g => g.corpo).join(' ');
    confere('o recado do andamento da OP diz que a retirada foi combinada e por quem', /Retirada pelo cliente combinada para/.test(recado) && /Transportadora do Cliente/.test(recado), recado.slice(0, 400));
    confere('nenhum aviso de falha', !(await avisos(page)).some(a => /não consegui abrir o registro de retirada/.test(a.texto)), await avisos(page));
  } finally { await t.browser.close(); }

  // C3. sem digitar nada: a linha abre mesmo assim, sem dia nem nome (é o "aguardando retirada")
  t = await abrir({ largura: 1500, altura: 950, simular: simularC, escritaSimulada: escritaC });
  try {
    await abrirEmbalagemFob(t);
    t.gravacoes.length = 0;
    await finalizar(t.page);
    const comb = rpcs(t.gravacoes, 'op_retirada_combinar');
    confere('campos em branco: a linha abre, sem as chaves que não foram digitadas (nada é apagado)', comb.length === 1 && !('combinada_para' in comb[0].p) && !('quem_retira' in comb[0].p) && comb[0].p.volumes_embalados === 1, comb);
    const recado = t.gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/op_acompanhamentos/.test(g.url)).map(g => g.corpo).join(' ');
    confere('e o recado não cita retirada combinada', !/Retirada pelo cliente combinada/.test(recado), recado.slice(0, 300));
  } finally { await t.browser.close(); }

  // C4. o banco recusa a linha de retirada: a embalagem NUNCA é desfeita e o aviso é vermelho
  estC.combinarFalha = true;
  t = await abrir({ largura: 1500, altura: 950, simular: simularC, escritaSimulada: escritaC });
  try {
    await abrirEmbalagemFob(t);
    t.gravacoes.length = 0;
    await finalizar(t.page);
    const oplPatch = t.gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(g.url));
    const av = await avisos(t.page);
    confere('a embalagem foi gravada mesmo com a retirada recusada', oplPatch.some(g => /Aguardando Liberacao Comercial/.test(g.corpo || '')), oplPatch.map(g => g.corpo));
    confere('o aviso vermelho diz que a retirada não abriu, com o motivo do banco, e que a OP foi gravada', av.some(a => a.tom === 'tom-erro' && /foi gravada, mas não consegui abrir o registro de retirada/.test(a.texto) && /Motivo: A OP não existe mais/.test(a.texto) && !/avise a TI\)/.test(a.texto)), av);
  } finally { await t.browser.close(); estC.combinarFalha = false; }
}

(async () => {
  try {
    await carregarRegras();
    const so = process.env.SO || '';
    if (!so || so.includes('A')) await visao();
    if (!so || so.includes('B')) await janelaDoFrete();
    if (!so || so.includes('C')) await embalagem();
  } catch (e) { falhas++; console.log('ERRO', e.message); }
  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
