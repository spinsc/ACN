// Devolução da OP com categoria (Onda 2 do Almoxarifado, item 2.5, 15/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada:
//   A. Almoxarifado devolve ao PCP (categoria, motivo, etapa conferida, data de chegada mantida, registro, aviso) e ao Almoxarifado (sem categoria)
//   B. a OP mista avisa o que será descartado
//   C. o Telecom devolve a OP que nasceu direto nele ao COMERCIAL (e só a ela)
//   D. o PCP vê "Devolvida N×" e o motivo, o lote conta, e a janela de configurar mostra o aviso; leitura recusada vira faixa vermelha
//   E. Relatórios › Devoluções: por veículo, com as de antes como "sem categoria"; leitura recusada vira faixa vermelha, nunca "nenhuma devolução"
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_devolucao.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, limparAlertas, lerAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const desc = (url) => { try { return decodeURIComponent(String(url).replace(/\+/g, ' ')); } catch (e) { return String(url); } };
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const CHEGADA = '2026-12-02T12:00:00.000Z';
const base = { faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null, responsavel_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [], bom_itens: [], kit_conferencia: null, saida_conjunta_id: null, saida_conjunta_pronta_em: null, pausa_comercial_em: null, almox_motivo_espera: null,
  almox_motivo_obs: null, veiculo_id: null, data_chegada_pcp: CHEGADA, partes_adaptacao: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(970 + n), opl, opl_norm: opl.toLowerCase(), cliente_nome: `ZZCLIENTE ${n}`, data_entrada: dia(-10), data_liberacao_pcp: null, data_liberacao_almox: null, data_prevista_entrega: dia(5), modelo: 'ZZ RANGER', ...extra });

const USUARIOS = [
  { id: uuid(901), nome: 'ZZ RESPONSAVEL PCP', email: 'zz.pcp@teste.invalid', ativo: true, perfil: 'Gerente PCP', abas_permitidas: ['pcp'] },
  { id: uuid(902), nome: 'ZZ COM ABA PCP', email: 'zz.aba@teste.invalid', ativo: true, perfil: 'Gerente', abas_permitidas: ['pcp', 'crm'] },
  { id: uuid(903), nome: 'ZZ VENDEDOR', email: 'zz.vend@teste.invalid', ativo: true, perfil: 'Comercial', abas_permitidas: ['crm'] },
];
const RESPONSAVEIS = [{ perfil: 'PCP', usuario_id: uuid(901) }];

const estado = { almox: [], pcp: [], devolucoes: [], devolucoesRecusadas: false, logsAntigos: [], recusarOpl: false, relatorioRecusado: false };

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/auth_usuarios\?/.test(url) && /abas_permitidas/.test(url) && /ativo=eq\.true/.test(url)) return { body: USUARIOS };
  if (/\/rest\/v1\/notificacoes_responsaveis\?/.test(url)) return { body: RESPONSAVEIS };
  if (/\/rest\/v1\/op_devolucoes\?/.test(url)) {
    if (estado.devolucoesRecusadas || estado.relatorioRecusado) return { status: 500, body: { message: 'falha simulada' } };
    return { body: estado.devolucoes };
  }
  if (/\/rest\/v1\/logs_movimentacao_opl\?/.test(url) && /Devolvida/.test(desc(url))) return { body: estado.logsAntigos };
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const u = desc(url);
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null|obs_almox=like\./.test(u)) return { body: [] };
    if (/select=id,veiculo_id,modelo/.test(u)) return { body: [{ id: uuid(979), veiculo_id: null, modelo: 'ZZ ANTIGA RANGER' }] };
    if (/status_almox=in\./.test(u) && !/select=\*/.test(u)) return { body: [] };
    if (/serralheria_status=in\./.test(u)) return { body: [] };
    if (/status_geral=in\.\(Em Espera PCP/.test(u) && /select=\*/.test(u)) return { body: estado.pcp };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: estado.almox };
    return { body: obj ? null : [] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') {
    if (estado.recusarOpl) return { body: [] };   // alguém mexeu na OP antes: a gravação conferida não pega nenhuma linha
    const id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1];
    return { body: [{ id }] };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};
const menuDaLinha = async (page, texto, item) => {
  const abriu = await page.evaluate((t) => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes(t) && x.getClientRects().length); const b = tr && tr.querySelector('button[aria-label^="Mais ações"]'); if (!b) return false; b.click(); return true; }, texto);
  if (!abriu) return false;
  await espera(300);
  return page.evaluate((i) => { const b = [...document.querySelectorAll('.acn-menu-item')].find(x => x.innerText.trim() === i); if (!b) return false; b.click(); return true; }, item);
};
const janela = (page) => page.evaluate(() => { const j = document.querySelector('.acn-dvo-jan'); return j ? { texto: j.innerText, categoria: !!j.querySelector('#dvo-categoria'), opcoes: [...j.querySelectorAll('.acn-dvo-opcao strong')].map(x => x.innerText), faixa: !!j.querySelector('.acn-vn-faixa') } : null; });
const confirmar = (page) => page.evaluate(() => { const b = document.querySelector('.acn-dvo-confirma'); if (!b) return false; b.click(); return true; });
const gravadas = (t, re) => t.gravacoes.filter(g => re.test(g.url));
const corpo = (g) => { try { return JSON.parse(g.corpo || '{}'); } catch (e) { return {}; } };
const tudoDe = (t, re) => gravadas(t, re).map(corpo).flatMap(c => (Array.isArray(c) ? c : [c]));

(async () => {
  const t = await abrir({ largura: 1366, altura: 768, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    // ── A. Almoxarifado devolve ao PCP e ao Almoxarifado ─────────────────────────────────────────
    estado.almox = [
      op(1, 'A9791.2612'),
      op(2, 'A9792.2612', { status_almox: 'Kit OK' }),
      op(3, 'A9793.2612', { partes_adaptacao: { kit: { Telecom: { concluida_em: '2026-12-10T10:00:00Z' } }, instalacao: {} } }),
    ];
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);

    confere('o menu da linha tem "Devolver"', await menuDaLinha(page, 'A9791.2612', 'Devolver'));
    await espera(500);
    let j = await janela(page);
    confere('a OP sem kit só pode voltar ao PCP, e a categoria é pedida', j && j.opcoes.length === 1 && /PCP/.test(j.opcoes[0]) && j.categoria, j);
    await limparAlertas(page);
    const g0 = t.gravacoes.length;
    await confirmar(page); await espera(400);
    confere('sem categoria não grava', /categoria/i.test((await lerAlertas(page)).join(' ')) && t.gravacoes.length === g0, await lerAlertas(page));
    await page.select('#dvo-categoria', 'item_faltando'); await limparAlertas(page);
    await confirmar(page); await espera(400);
    confere('sem motivo não grava', /motivo/i.test((await lerAlertas(page)).join(' ')) && t.gravacoes.length === g0, await lerAlertas(page));
    await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ falta o parafuso 305 na lista');
    await limparAlertas(page);
    await confirmar(page); await espera(2500);
    const patch = gravadas(t, /\/rest\/v1\/oples\?/).find(g => g.metodo === 'PATCH');
    const pc = patch ? corpo(patch) : {};
    const urlPatch = patch ? desc(patch.url) : '';
    confere('volta a OP ao PCP sem a BOM e com o motivo e a categoria', pc.status_geral === 'Em Espera PCP' && pc.status_bom === null && /^Almoxarifado: \[Item faltando na lista\] ZZ falta o parafuso 305/.test(pc.obs_devolucao_pcp || ''), pc);
    confere('NÃO recomeça a data de chegada ao PCP (a original fica)', !('data_chegada_pcp' in pc), pc);
    // Onda 0 do PCP (15/12/2026, 0.5): a marca do kit antigo sai (senão a OP volta à triagem ainda "Liberado com Pendencia"); a conferência salva do kit NÃO se apaga
    confere('limpa a marca do kit antigo (status_almox e o texto do Almoxarifado) e não apaga a conferência salva', pc.status_almox === null && pc.obs_almox === null && !('kit_conferencia' in pc), pc);
    confere('só vale se a OP ainda está na etapa que a tela mostrava', /status_geral=eq\.Aguardando Almox/.test(urlPatch) && /id=eq\./.test(urlPatch), urlPatch);
    const reg = tudoDe(t, /\/rest\/v1\/op_devolucoes/)[0] || {};
    confere('registra a devolução com categoria, origem e veículo', reg.categoria === 'item_faltando' && reg.destino === 'pcp' && reg.origem === 'Almoxarifado' && reg.opl === 'A9791.2612' && reg.veiculo === 'ZZ RANGER' && /parafuso/.test(reg.motivo), reg);
    const men = tudoDe(t, /\/rest\/v1\/mencoes/);
    confere('avisa o responsável do PCP e quem tem a aba PCP, não o vendedor', men.length === 2 && men.map(m => m.mencionado_nome).sort().join('|') === 'ZZ COM ABA PCP|ZZ RESPONSAVEL PCP' && men.every(m => m.contexto === 'op' && m.contexto_id === 'A9791.2612' && /\[Item faltando na lista\]/.test(m.texto_trecho)), men);
    const ac = tudoDe(t, /\/rest\/v1\/op_acompanhamentos/)[0] || {};
    confere('deixa no andamento da OP', /devolvida ao PCP pelo Almoxarifado: \[Item faltando na lista\]/.test(ac.texto || '') && ac.referencia_id === 'A9791.2612', ac);
    const hist = tudoDe(t, /logs_movimentacao_opl/)[0] || {};
    confere('e no histórico da OP, com a categoria', /^Devolvida ao PCP para rever a BOM\. Motivo: \[Item faltando na lista\]/.test(hist.evento || '') && hist.status_novo === 'Em Espera PCP', hist);
    confere('a janela fecha', !(await janela(page)));
    await page.screenshot({ path: path.join(FOTOS, 'devolucao_almox_depois.png') });

    // devolver ao Almoxarifado (refazer o kit): sem categoria, só o motivo, e nada de registro nem de aviso ao PCP
    const antes = t.gravacoes.length;
    await menuDaLinha(page, 'A9792.2612', 'Devolver'); await espera(500);
    j = await janela(page);
    confere('com kit feito, as duas saídas; a de partida é o Almoxarifado, sem categoria', j && j.opcoes.length === 2 && /Almoxarifado/.test(j.opcoes[0]) && !j.categoria, j);
    await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ serial trocado na unidade 2');
    await confirmar(page); await espera(2500);
    confere('devolve ao Almoxarifado só com o motivo', gravadas(t, /\/rest\/v1\/oples\?/).slice(-1).map(corpo)[0]?.status_geral === 'Aguardando Almox' && t.gravacoes.slice(antes).every(g => !/op_devolucoes|mencoes/.test(g.url)), t.gravacoes.slice(antes).map(g => g.url));

    // a etapa mudou enquanto a janela estava aberta: nada além da tentativa é gravado
    estado.recusarOpl = true;
    const antes2 = t.gravacoes.length;
    await menuDaLinha(page, 'A9791.2612', 'Devolver'); await espera(500);
    await page.select('#dvo-categoria', 'chicote'); await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ chicote 64 errado');
    await limparAlertas(page);
    await confirmar(page); await espera(2000);
    confere('OP que mudou de etapa: avisa e não grava histórico, registro nem aviso', /mudou|etapa/i.test((await lerAlertas(page)).join(' ')) && t.gravacoes.slice(antes2).every(g => /\/rest\/v1\/oples\?/.test(g.url)), { alertas: await lerAlertas(page), g: t.gravacoes.slice(antes2).map(g => g.url) });
    estado.recusarOpl = false;
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dvo-jan button')].find(x => /Cancelar/.test(x.innerText)); if (b) b.click(); });
    await espera(400);

    // ── B. a OP mista avisa o que se perde ──
    await menuDaLinha(page, 'A9793.2612', 'Devolver'); await espera(500);
    j = await janela(page);
    confere('a OP mista diz o que será descartado', j && j.faixa && /mista/.test(j.texto) && /separação do kit do Telecom/.test(j.texto), j && j.texto);
    await page.screenshot({ path: path.join(FOTOS, 'devolucao_op_mista.png') });
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dvo-jan button')].find(x => /Cancelar/.test(x.innerText)); if (b) b.click(); });

    // ── C. o Telecom devolve ao Comercial a OP que nasceu direto nele ──
    estado.almox = [
      op(4, 'A9794.2612', { vendedor: 'ZZ VENDEDOR', responsavel_comercial: 'ZZ VENDEDOR', tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: null, data_chegada_pcp: null, status_bom: null, itens_vendidos: [{ nome: 'ZZ RADIO', quantidade: 1, setor: 'Telecom' }] }),
      op(5, 'A9795.2612', { tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: uuid(990), data_chegada_pcp: CHEGADA, itens_vendidos: [{ nome: 'ZZ RADIO', quantidade: 1, setor: 'Telecom' }] }),
    ];
    await page.goto(BASE + '#/telecom/separacao', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const antes3 = t.gravacoes.length;
    confere('no Telecom, a OP direta tem "Devolver"', await menuDaLinha(page, 'A9794.2612', 'Devolver'));
    await espera(500);
    j = await janela(page);
    confere('a OP direta só pode ir ao Comercial, com categoria e o recado de que volta ao Telecom', j && j.opcoes.length === 1 && /Comercial/.test(j.opcoes[0]) && j.categoria && /volta direto para o Telecom/.test(j.texto), j);
    await page.select('#dvo-categoria', 'venda'); await page.type('textarea[aria-label="Motivo da devolução"]', 'ZZ faltou o cliente na venda');
    await confirmar(page); await espera(2500);
    const pt = gravadas(t, /\/rest\/v1\/oples\?/).slice(-1).map(corpo)[0] || {};
    confere('vai a "Devolvida Comercial" com o motivo em obs_devolucao e SEM mexer na data de chegada ao PCP', pt.status_geral === 'Devolvida Comercial' && /^\[Venda \(itens vendidos\)\] ZZ faltou o cliente/.test(pt.obs_devolucao || '') && !('data_chegada_pcp' in pt) && !('status_bom' in pt), pt);
    const regT = tudoDe(t, /\/rest\/v1\/op_devolucoes/).slice(-1)[0] || {};
    confere('registra para o Comercial', regT.destino === 'comercial' && regT.origem === 'Telecom' && regT.categoria === 'venda', regT);
    const menT = tudoDe(t, /\/rest\/v1\/mencoes/).slice(2);
    confere('avisa só o vendedor da OP, na aba do CRM', menT.length === 1 && menT[0].mencionado_nome === 'ZZ VENDEDOR' && menT[0].aba_destino === 'crm' && /devolvida ao Comercial pelo Telecom: \[Venda/.test(menT[0].texto_trecho), menT);
    const histT = tudoDe(t, /logs_movimentacao_opl/).slice(-1)[0] || {};
    confere('o histórico diz que foi ao Comercial por causa da venda, setor Telecom', /OP devolvida para Comercial\. Motivo: \[Venda/.test(histT.evento || '') && histT.setor === 'Telecom', histT);
    // a OP de Rádio que já passou pelo PCP volta ao PCP, como a do Almoxarifado
    await menuDaLinha(page, 'A9795.2612', 'Devolver'); await espera(500);
    j = await janela(page);
    confere('a OP de Rádio que já passou pelo PCP volta ao PCP', j && j.opcoes.length === 1 && /PCP/.test(j.opcoes[0]) && j.categoria, j);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dvo-jan button')].find(x => /Cancelar/.test(x.innerText)); if (b) b.click(); });
    void antes3;

    // ── D. o PCP vê "Devolvida N×" e o motivo ──
    estado.pcp = [
      op(6, 'A9796.2612', { status_geral: 'Em Espera PCP', status_bom: null }),
      op(7, 'A9797.2612/1', { status_geral: 'Em Espera PCP', status_bom: null }),
      op(8, 'A9797.2612/2', { status_geral: 'Em Espera PCP', status_bom: null }),
      op(9, 'A9798.2612', { status_geral: 'Em Espera PCP', status_bom: null }),
    ];
    estado.devolucoes = [
      { opl_id: estado.pcp[0].id, opl: 'A9796.2612', origem: 'Almoxarifado', destino: 'pcp', categoria: 'quantidade', motivo: 'ZZ pediu 4 e a venda tem 2', criado_em: '2026-12-12T10:00:00Z', criado_por_nome: 'ZZ ALMOX' },
      { opl_id: estado.pcp[0].id, opl: 'A9796.2612', origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'ZZ chicote 64 errado', criado_em: '2026-12-14T10:00:00Z', criado_por_nome: 'ZZ ALMOX' },
      { opl_id: estado.pcp[1].id, opl: 'A9797.2612/1', origem: 'Telecom', destino: 'pcp', categoria: 'regra_veiculo', motivo: 'ZZ regra do veículo', criado_em: '2026-12-13T10:00:00Z', criado_por_nome: 'ZZ TELECOM' },
    ];
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const linhaPcp = await page.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('A9796.2612') && x.getClientRects().length); const d = tr && tr.querySelector('[data-teste="devolucao-da-op"]'); return d ? d.innerText.replace(/\s+/g, ' ').trim() : null; });
    confere('a OP devolvida duas vezes mostra "Devolvida 2×" e o motivo mais recente com a categoria', /Devolvida 2×/.test(linhaPcp || '') && /Chicote: ZZ chicote 64 errado \(Almoxarifado\)/.test(linhaPcp || ''), linhaPcp);
    confere('a OP que nunca voltou não ganha nada', await page.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('A9798.2612') && x.getClientRects().length); return !!tr && !tr.querySelector('[data-teste="devolucao-da-op"]'); }));
    confere('no lote, a linha de cima conta quantas unidades já voltaram', await page.evaluate(() => /1 já devolvida\(s\)/.test(document.body.innerText)));
    await page.screenshot({ path: path.join(FOTOS, 'devolucao_pcp_triagem.png') });
    const abriu = await page.evaluate(() => { const tr = [...document.querySelectorAll('tbody tr')].find(x => x.innerText.includes('A9796.2612') && x.getClientRects().length); const b = tr && [...tr.querySelectorAll('button')].find(x => /Configurar|Rever BOM/.test(x.innerText)); if (!b) return false; b.click(); return true; });
    await espera(1500);
    const faixa = await page.evaluate(() => { const f = document.querySelector('[data-teste="faixa-devolvida"]'); return f ? f.innerText.replace(/\s+/g, ' ').trim() : null; });
    confere('a janela de configurar a OP mostra o que foi apontado, no topo', abriu && /A9796\.2612 — Devolvida 2×: Chicote: ZZ chicote 64 errado/.test(faixa || ''), faixa);
    await page.screenshot({ path: path.join(FOTOS, 'devolucao_pcp_configurar.png') });
    await page.keyboard.press('Escape');
    // leitura recusada: a triagem não esconde isso
    estado.devolucoesRecusadas = true;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    confere('devoluções que não carregam: a faixa vermelha avisa, e a triagem segue', await page.evaluate(() => /falha simulada/.test(document.body.innerText) && !!document.querySelector('tbody tr')));
    estado.devolucoesRecusadas = false;

    // ── E. Relatórios › Devoluções ──
    estado.devolucoes = [
      { opl_id: uuid(971), opl: 'A9801.2612', origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'ZZ chicote 64', veiculo_id: 'v-ranger', veiculo: 'RANGER', criado_em: new Date(Date.now() - 2 * 86400000).toISOString(), criado_por_nome: 'ZZ ALMOX' },
      { opl_id: uuid(972), opl: 'A9802.2612', origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'ZZ chicote 66', veiculo_id: 'v-ranger', veiculo: 'RANGER', criado_em: new Date(Date.now() - 3 * 86400000).toISOString(), criado_por_nome: 'ZZ ALMOX' },
      { opl_id: uuid(973), opl: 'A9803.2612', origem: 'Telecom', destino: 'pcp', categoria: 'quantidade', motivo: 'ZZ qtd', veiculo_id: null, veiculo: 'Strada', criado_em: new Date(Date.now() - 4 * 86400000).toISOString(), criado_por_nome: 'ZZ TELECOM' },
    ];
    estado.logsAntigos = [{ opl_id: uuid(979), numero_opl: 'A9700.2611', evento: 'Devolvida ao PCP para rever a BOM. Motivo: ZZ motivo de antes', data_hora: new Date(Date.now() - 30 * 86400000).toISOString(), usuario_nome: 'ZZ ANTIGO', setor: 'Almoxarifado' },
      { opl_id: uuid(971), numero_opl: 'A9801.2612', evento: 'Devolvida ao PCP para rever a BOM. Motivo: [Chicote] ZZ chicote 64', data_hora: new Date(Date.now() - 2 * 86400000 + 3000).toISOString(), usuario_nome: 'ZZ ALMOX', setor: 'Almoxarifado' }];
    await page.goto(BASE + '#/relatorios/devolucoes', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const rel = await page.evaluate(() => { const r = document.querySelector('[data-teste="rel-devolucoes"]'); return r ? { texto: r.innerText.replace(/\s+/g, ' ').trim(), linhas: [...r.querySelectorAll('tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) } : null; });
    confere('o relatório existe no endereço #/relatorios/devolucoes', !!rel, await page.evaluate(() => location.hash));
    confere('conta 4 devoluções em 4 OPs (a do histórico que já está registrada não vale duas vezes)', rel && /Devoluções 4/.test(rel.texto) && /OPs diferentes 4/.test(rel.texto), rel && rel.texto.slice(0, 400));
    confere('RANGER vem primeiro (2 devoluções, 2 OPs); a de antes entra com o veículo lido do cadastro da OP', rel && /^RANGER 2 2/.test(rel.linhas[0] || '') && rel.linhas.some(x => /^ZZ ANTIGA RANGER 1 1/.test(x)) && rel.linhas.some(x => /^Strada 1 1/.test(x)), rel && rel.linhas);
    confere('mostra "Chicote: 2", o mais comum e a de antes como sem categoria', rel && /Chicote: 2/.test(rel.texto) && /Mais comum Chicote \(2\)/.test(rel.texto) && /Sem categoria 1/.test(rel.texto), rel && rel.texto.slice(0, 600));
    await page.screenshot({ path: path.join(FOTOS, 'devolucao_relatorio.png') });
    estado.relatorioRecusado = true;
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
    confere('leitura recusada: faixa vermelha, nunca "nenhuma OP voltou"', await page.evaluate(() => { const r = document.querySelector('[data-teste="rel-devolucoes"]'); return !!r && /Não foi possível ler as devoluções/.test(r.innerText) && !/Nenhuma OP voltou/.test(r.innerText); }));

    // ── F. layout: celular e tablet (a janela, o relatório e a triagem não passam da largura da tela) ──
    estado.relatorioRecusado = false;
    estado.almox = [op(1, 'A9791.2612', { partes_adaptacao: { kit: { Telecom: { concluida_em: '2026-12-10T10:00:00Z' } }, instalacao: { Telecom: { concluida_em: '2026-12-11T10:00:00Z' } } } })];
    const cabe = (page) => page.evaluate(() => {
      const larg = window.innerWidth, doc = document.documentElement.scrollWidth;
      const j = document.querySelector('.acn-dvo-jan');
      const filhos = j ? [...j.querySelectorAll('*')].filter(x => x.getClientRects().length && x.getBoundingClientRect().right > j.getBoundingClientRect().right + 1).length : 0;
      return { larg, doc, janelaDireita: j ? Math.round(j.getBoundingClientRect().right) : null, filhosForaDaJanela: filhos };
    });
    for (const [nome, larg, alt, toque] of [['celular', 390, 844, true], ['tablet', 768, 1024, false]]) {
      await page.setViewport({ width: larg, height: alt, isMobile: toque, hasTouch: toque, deviceScaleFactor: 1 });
      await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
      let abriuMenu = await menuDaLinha(page, 'A9791.2612', 'Devolver'); await espera(600);
      let c = await cabe(page);
      confere('layout ' + nome + ': a janela de devolver abre e cabe (mista, com categoria e aviso)', abriuMenu && c.janelaDireita !== null && c.janelaDireita <= c.larg && c.filhosForaDaJanela === 0 && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'devolucao_janela_' + nome + '.png') });
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dvo-jan button')].find(x => /Cancelar/.test(x.innerText)); if (b) b.click(); });
      await page.goto(BASE + '#/relatorios/devolucoes', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
      c = await cabe(page);
      const temLinhas = await page.evaluate(() => !!document.querySelector('[data-teste="rel-devolucoes"] tbody tr'));
      confere('layout ' + nome + ': o relatório de devoluções cabe na largura', temLinhas && c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'devolucao_relatorio_' + nome + '.png') });
      await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
      c = await cabe(page);
      confere('layout ' + nome + ': a triagem do PCP com o selo e o motivo cabe na largura', c.doc <= c.larg + 1, c);
      await page.screenshot({ path: path.join(FOTOS, 'devolucao_pcp_' + nome + '.png') });
    }

    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
