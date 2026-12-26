// Onda 5 do PLANO_COMERCIAL.md, na tela: "OPs em aberto" vira fila (chips que pedem ação, urgência, "Minhas", filtros no endereço, busca por chassi), reenviar o lote de uma vez
// com um aviso só ao PCP, "Sem OP" e o aviso ao Comercial quando o Almoxarifado marca a espera. Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda5.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E,F').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dia = (mais) => new Date(Date.now() + mais * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), GANHO = etapa(4, 'Empenhado', 'ganho', 4);
const card = (n, titulo, resp) => ({ id: id(n), titulo, estagio_id: GANHO.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000',
  participantes: [], faturamento_empresa: 'ACN', empresa_vencedora: 'ACN', numero_pv: String(7000 + n), responsavel_nome: resp, posicao: 0, criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [] });
const CARDS = [card(110, 'ZZTESTE Venda com OP', 'Vendedor Inventado'), card(111, 'ZZTESTE Venda sem OP minha', 'Vendedor Inventado'), card(112, 'ZZTESTE Venda sem OP de outro', 'Outra Pessoa')];

const BASE_OP = { status_bom: 'BOM Liberado', crm_oportunidade_id: CARDS[0].id, cliente_nome: 'ZZTESTE Cliente', tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', quantidade: 1,
  itens_vendidos: [{ item_id: id(800), nome: 'ZZTESTE Item', quantidade: 1 }], data_entrada: '2026-12-01', data_prevista_entrega: dia(20), data_prometida: null, prometida_dias: null, data_chegada_veiculo: null, veiculo_chegou_em: null,
  modelo: 'ZZTESTE Carro', veiculo_id: id(700), data_chegada_pcp: '2026-12-02T12:00:00Z', envio_partes: null, excluida_em: null, numero_nf: null, data_emissao_nf: null, criado_por_nome: 'Vendedor Inventado',
  responsavel_comercial: 'Vendedor Inventado', pausa_comercial_em: null, cancel_pedido_em: null, faturamento_empresa: 'ACN', almox_motivo_espera: null, almox_motivo_obs: null, chassi: null, placa: null, obs_devolucao: null };
const op = (n, opl, status_geral, extra = {}) => ({ ...BASE_OP, id: id(n), opl, status_geral, ...extra });
const DEV = { obs_devolucao: 'ZZTESTE falta o chassi' };
// o lote que volta ao PCP precisa estar completo: envio (sem carro), FOB, com a origem da venda
const LOTE = { ...DEV, fluxo_entrega: 'envio_material', veiculo_id: null, origem_venda: 'venda_direta', frete_responsavel: 'FOB', somar_frete: false, destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC' };
const OPS = [
  op(401, 'A7001.2612', 'Devolvida Comercial', DEV),
  op(402, 'A7002.2612', 'Devolvida Comercial', { ...DEV, responsavel_comercial: 'Outra Pessoa', criado_por_nome: 'Outra Pessoa' }),
  op(403, 'A7003.2612', 'Aguardando Liberacao Comercial'),
  op(404, 'A7004.2612', 'Faturado e Disponivel para Entrega', { data_emissao_nf: `${dia(-20)}T15:00:00Z` }),
  op(405, 'A7005.2612', 'Faturado e Disponivel para Entrega', { data_emissao_nf: `${dia(-2)}T15:00:00Z` }),
  op(406, 'A7006.2612', 'Aguardando Almox', { almox_motivo_espera: 'comercial', almox_motivo_obs: 'ZZTESTE confirmar a cor' }),
  op(407, 'A7007.2612', 'Aguardando Almox', { responsavel_comercial: 'Outra Pessoa', criado_por_nome: 'Outra Pessoa', pausa_comercial_em: `${dia(-4)}T15:00:00Z`, pausa_comercial_motivo: 'ZZTESTE cliente pediu' }),
  op(408, 'A7008.2612', 'Em Producao', { data_prometida: dia(-3) }),
  op(409, 'A7009.2612', 'Em Espera PCP', { chassi: 'ZZCHASSI999', data_entrada: '2026-12-22' }),
  op(410, 'A7060.2612/01', 'Devolvida Comercial', LOTE),
  op(411, 'A7060.2612/02', 'Devolvida Comercial', LOTE),
];
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
];
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };
const NA_FILA = { ...OPS[5], almox_motivo_espera: null, almox_motivo_obs: null };

function simulador(ops) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, GANHO] };
    if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp(CARDS);
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
    if (url.includes('/rest/v1/cadastro_itens')) return { body: [{ id: id(800), nome: 'ZZTESTE Item', codigo: '123', ativo: true }] };
    if (url.includes('/rest/v1/logs_movimentacao_opl')) return { body: ops.filter((o) => o.status_geral === 'Devolvida Comercial').map((o) => ({ opl_id: o.id, setor: o._setor || 'PCP', usuario_nome: 'PCP Inventado', data_hora: new Date().toISOString(), status_novo: 'Devolvida Comercial' })) };
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('cancel_pedido_em=not.is.null') || url.includes('pausa_comercial_em=not.is.null')) return { body: [] };
      if (/id=in\./.test(url)) return { body: ops.filter((o) => url.includes(o.id)) };
      const um = ops.find((o) => url.includes(o.id));
      if (um) return resp([um]);
      return resp(ops);
    }
    return null;
  };
}
const escrita = (url, metodo, corpo, headers) => {
  if (url.includes('/rest/v1/rpc/')) return { body: [] };
  const obj = /pgrst\.object/.test(String((headers || {}).accept || ''));
  const linhas = [].concat(corpo ? JSON.parse(corpo) : [{}]).map((l, i) => ({ id: id(900 + i), ...l }));
  if (metodo === 'PATCH') { const m = /id=eq\.([0-9a-f-]+)/.exec(url); return { body: obj ? { id: m && m[1] } : [{ id: m ? m[1] : id(999) }] }; }
  return { status: 201, body: obj ? linhas[0] : linhas };
};

const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => (x.corpo ? JSON.parse(x.corpo) : null));
// o chip pelo começo do texto (o número vem junto)
const chip = (page, inicio, grupo = '[data-teste="fila-opls"]') => page.evaluate((t, d) => {
  const b = [...document.querySelectorAll(d + ' button')].find((x) => x.innerText.trim().toLowerCase().startsWith(t.toLowerCase()));
  if (!b) return false; b.click(); return true;
}, inicio, grupo);
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('[data-teste="fila-opls"] [aria-label="O que pede ação"] button')].map((b) => ({ rotulo: b.childNodes[b.childNodes.length - 2]?.textContent?.trim() || b.innerText.replace(/\s*\d+$/, '').trim(), n: Number((b.querySelector('em') || {}).innerText), on: b.getAttribute('aria-pressed') === 'true' })));
const cabecalho = (page) => texto(page, '.acn-crm-opl-conta');
const botao = (page, inicio, dentro = 'body') => page.evaluate((t, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"]')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú0-9]+/, '').startsWith(t.toLowerCase()));
  if (!b) return false; b.click(); return true;
}, inicio, dentro);
const linhasDaTabela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-crm-opls table tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').slice(0, 300)));
const hash = (page) => page.evaluate(() => location.hash);

async function cena(nome, ops, usuario, fn) {
  const t = await abrir({ largura: 1500, altura: 950, usuario, simular: simulador(ops), escritaSimulada: escrita });
  try { await fn(t); }
  catch (e) { falhas++; console.log('FALHA na cena', nome, String(e && e.stack || e).slice(0, 600)); try { await t.page.screenshot({ path: path.join(FOTOS, `onda5-${nome}-erro.png`) }); } catch { /* sem foto */ } }
  finally { await t.browser.close(); }
}
const abrirLista = async (page) => {
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('[data-teste="fila-opls"]', { timeout: 40000 });
  await page.waitForFunction(() => document.querySelectorAll('.acn-crm-opls table tbody tr').length > 3, { timeout: 40000 }); await espera(800);
};

(async () => {
  // A — o Admin: abre em todas, cada número bate com a lista, a urgência manda na ordem e a venda sem OP tem o chip dela
  if (SO.includes('A')) await cena('A', OPS, USUARIO_ADMIN, async ({ page }) => {
    await abrirLista(page);
    const quem = await page.evaluate(() => [...document.querySelectorAll('[aria-label="De quem"] button')].find((b) => b.getAttribute('aria-pressed') === 'true')?.innerText);
    confere(quem === 'De todos', 'A: o Admin abre em "De todos"', quem);
    const lista = await chips(page);
    const esperado = { Tudo: 11, Devolvidas: 4, 'Passou da prometida': 1, 'Almoxarifado esperando': 1, 'Liberar ao Fiscal': 1, 'Confirmar entrega': 1, Pausadas: 1, 'Sem OP': 2 };
    for (const [rotulo, n] of Object.entries(esperado)) confere(lista.some((c) => c.rotulo === rotulo && c.n === n), `A: chip ${rotulo} = ${n}`, lista);
    for (const [rotulo, n] of Object.entries(esperado)) {
      if (rotulo === 'Tudo' || rotulo === 'Sem OP') continue;
      await chip(page, rotulo); await espera(600);
      const cab = await cabecalho(page);
      confere(cab.startsWith(`${n} OP`), `A: ao clicar "${rotulo}" a lista mostra ${n}`, cab);
      await chip(page, rotulo); await espera(400);
    }
    const linhas = await linhasDaTabela(page);
    const pos = (t) => linhas.findIndex((l) => l.includes(t));
    confere(/Devolvida|LOTE/.test(linhas[0] || ''), 'A: a primeira linha é uma devolvida', linhas[0]);
    confere(pos('A7008.2612') < pos('A7006.2612') && pos('A7006.2612') < pos('A7003.2612') && pos('A7003.2612') < pos('A7004.2612') && pos('A7004.2612') < pos('A7007.2612') && pos('A7007.2612') < pos('A7009.2612'), 'A: ordem de urgência', linhas.map((l) => l.slice(0, 30)));
    confere(linhas.some((l) => l.includes('Espera: Aguardando Comercial ou cliente — ZZTESTE confirmar a cor')), 'A: o motivo do Almoxarifado aparece na linha', linhas);
    confere(linhas.some((l) => l.includes('LOTE') && l.includes('Devolvidas: 2') && l.includes('menor prazo')), 'A: a linha do lote diz o que ele pede', linhas.filter((l) => l.includes('LOTE')));
    await page.screenshot({ path: path.join(FOTOS, 'onda5-A-fila.png') });
    await chip(page, 'Sem OP'); await espera(600);
    const semOp = await texto(page, '[data-teste="fila-sem-op"]');
    confere(semOp.includes('ZZTESTE Venda sem OP minha') && semOp.includes('ZZTESTE Venda sem OP de outro') && !semOp.includes('ZZTESTE Venda com OP') && semOp.includes('Lançar OP'), 'A: o chip "Sem OP" lista os cards sem OP', semOp);
    confere((await hash(page)).includes('fila=semop'), 'A: o chip vai para o endereço', await hash(page));
    await page.screenshot({ path: path.join(FOTOS, 'onda5-A-semop.png') });
  });

  // B — o vendedor abre nas dele; "De todos" fica no endereço e sobrevive ao F5
  if (SO.includes('B')) await cena('B', OPS, VENDEDOR, async ({ page }) => {
    await abrirLista(page);
    const lista = await chips(page);
    const n = (r) => (lista.find((c) => c.rotulo === r) || {}).n;
    confere(n('Tudo') === 9 && n('Devolvidas') === 3 && n('Pausadas') === 0 && n('Sem OP') === 1, 'B: os números são só das vendas dele', lista);
    confere(!(await texto(page, '.acn-crm-opls table')).includes('A7002.2612'), 'B: a OP de outro vendedor não aparece');
    confere(!(await hash(page)).includes('de='), 'B: o padrão não suja o endereço', await hash(page));
    await page.type('.acn-crm-busca input', 'A7002'); await espera(900);
    confere((await texto(page, '.acn-crm-opls')).includes('Nenhuma OP nas suas vendas com estes filtros'), 'B: a busca de OP de outro vendedor diz que é nas suas', (await texto(page, '.acn-crm-opls')).slice(-200));
    await page.click('.acn-crm-busca input', { clickCount: 3 }); await page.keyboard.press('Backspace'); await espera(600);
    await chip(page, 'De todos'); await espera(600);
    confere((await texto(page, '.acn-crm-opls table')).includes('A7002.2612') && (await hash(page)).includes('de=todas'), 'B: "De todos" mostra as demais e vai ao endereço', await hash(page));
    await chip(page, 'Liberar ao Fiscal'); await espera(500);
    confere((await hash(page)).includes('fila=liberar'), 'B: o chip vai ao endereço', await hash(page));
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="fila-opls"]', { timeout: 40000 }); await espera(2000);
    const depois = await chips(page);
    confere(depois.some((c) => c.rotulo === 'Liberar ao Fiscal' && c.on) && (await cabecalho(page)).startsWith('1 OP'), 'B: o F5 volta ao mesmo filtro', { depois, cab: await cabecalho(page) });
  });

  // C — busca por chassi; na aba das OPs só o filtro de responsável vale
  if (SO.includes('C')) await cena('C', OPS, USUARIO_ADMIN, async ({ page }) => {
    await abrirLista(page);
    await page.type('.acn-crm-busca input', 'zzchassi999'); await espera(900);
    const linhas = await linhasDaTabela(page);
    confere(linhas.length === 1 && linhas[0].includes('A7009.2612'), 'C: a busca acha pelo chassi', linhas);
    const barra = await texto(page, '.acn-crm-filtros');
    const selects = await page.evaluate(() => [...document.querySelectorAll('.acn-crm-filtros select')].map((s) => s.getAttribute('aria-label')));
    confere(selects.join(',') === 'Responsável' && !barra.includes('Morno'), 'C: tipo, markup e temperatura saem da aba das OPs', { selects, barra });
  });

  // D — reenviar o lote de uma vez: uma pergunta, as duas voltam ao PCP, um aviso só
  if (SO.includes('D')) await cena('D', OPS, VENDEDOR, async ({ page, gravacoes: g, alertas }) => {
    await abrirLista(page);
    g.length = 0;
    confere(await botao(page, 'Reenviar as 2 devolvidas', '.acn-crm-opls'), 'D: o lote tem "Reenviar as 2 devolvidas"');
    await espera(2500);
    const pergunta = await texto(page, '[role="dialog"], .modal-box');
    confere(pergunta.includes('Reenviar 2 OP(s)') && pergunta.includes('A7060.2612/01') && pergunta.includes('A7060.2612/02'), 'D: uma pergunta com as duas', { pergunta, alertas });
    await page.screenshot({ path: path.join(FOTOS, 'onda5-D-pergunta.png') });
    confere(await botao(page, 'Confirmar', '[role="dialog"], .modal-box') || await botao(page, 'OK', '[role="dialog"], .modal-box') || await botao(page, 'Sim', '[role="dialog"], .modal-box'), 'D: confirma');
    await espera(3500);
    const patches = g.filter((x) => x.url.includes('/rest/v1/oples?') && x.metodo === 'PATCH');
    confere(patches.length === 2 && patches.every((p) => p.url.includes('status_geral=eq.Devolvida') && JSON.parse(p.corpo).status_geral === 'Em Espera PCP' && JSON.parse(p.corpo).data_chegada_pcp), 'D: as duas voltam ao PCP, só se ainda estavam devolvidas', patches.map((p) => [p.url.slice(-120), p.corpo]));
    const menc = gravadas(g, 'mencoes', 'POST').flatMap((x) => [].concat(x));
    confere(menc.length === 1 && menc[0].mencionado_nome === 'PCP Inventado' && menc[0].texto_trecho.includes('2 OPs reenviadas ao PCP') && menc[0].texto_trecho.includes('A7060.2612/01, A7060.2612/02'), 'D: um aviso só ao PCP', menc);
    const logs = gravadas(g, 'logs_movimentacao_opl', 'POST').flatMap((x) => [].concat(x));
    confere(logs.length === 2 && logs.every((l) => l.status_novo === 'Em Espera PCP'), 'D: o histórico de cada uma', logs);
  });

  // E — o Almoxarifado marca "Aguardando Comercial ou cliente" e o vendedor é avisado
  if (SO.includes('E')) await cena('E', [NA_FILA], USUARIO_ADMIN, async ({ page, gravacoes: g }) => {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A7006.2612'), { timeout: 60000 }); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('tr')].find((x) => x.innerText.includes('A7006.2612')).querySelector('button[aria-label^="Mais ações"]').click()); await espera(700);
    await page.evaluate(() => [...document.querySelectorAll('.acn-menu-item')].find((x) => x.innerText.trim() === 'Motivo da espera').click()); await espera(700);
    await page.select('#alm-motivo', 'comercial');
    await page.type('#alm-motivo-obs', 'ZZTESTE confirmar a cor');
    g.length = 0;
    await botao(page, 'Salvar motivo', '[aria-label="Motivo da espera"]'); await espera(3000);
    const menc = gravadas(g, 'mencoes', 'POST').flatMap((x) => [].concat(x));
    confere(menc.length === 1 && menc[0].mencionado_nome === 'Vendedor Inventado' && menc[0].aba_destino === 'crm' && menc[0].texto_trecho.includes('esperando o Comercial ou o cliente: ZZTESTE confirmar a cor'), 'E: o vendedor é avisado', menc);
  });

  // F — lote com uma devolvida pelo Fiscal e outra incompleta: a do Fiscal abre a conferência, a outra é dita
  const MISTO = [op(420, 'A7070.2612/01', 'Devolvida Comercial', { ...LOTE, _setor: 'Fiscal' }), op(421, 'A7070.2612/02', 'Devolvida Comercial', { ...LOTE, origem_venda: null }), ...OPS.slice(0, 4)];
  if (SO.includes('F')) await cena('F', MISTO, VENDEDOR, async ({ page, gravacoes: g }) => {
    await abrirLista(page);
    g.length = 0;
    await botao(page, 'Reenviar as 2 devolvidas', '.acn-crm-opls'); await espera(4000);
    const tela = await texto(page);
    confere(tela.includes('Ficaram de fora do reenvio') && tela.includes('A7070.2612/02: falta origem da venda'), 'F: diz a que ficou de fora', tela.slice(-600));
    confere(!!(await page.$('[data-teste="liberar-fiscal"]')), 'F: a do Fiscal abre a conferência do Liberar Fiscal');
    confere(g.filter((x) => x.url.includes('/rest/v1/oples?') && x.metodo === 'PATCH').length === 0, 'F: nada foi gravado ainda', g.map((x) => x.url.slice(-80)));
    await page.screenshot({ path: path.join(FOTOS, 'onda5-F-misto.png') });
  });

  console.log(`\nOnda 5 (tela): ${ok} certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
