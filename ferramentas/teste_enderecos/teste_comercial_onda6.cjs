// Onda 6 do PLANO_COMERCIAL.md, na tela: a OP devolvida mostra por que voltou e o que falta ("Salvar e reenviar", também pela janela da OP), a Nova OP diz tudo o que falta e pergunta
// antes de jogar fora, e o item sem código pode ser pedido aos Admins. Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda6.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E,F,G').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), GANHO = etapa(4, 'Empenhado', 'ganho', 4);
// o endereço da consulta pode ter %% solto (busca por texto): decodificar não pode derrubar o teste
const decodificar = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const card = (n, titulo) => ({ id: id(n), titulo, estagio_id: GANHO.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000',
  participantes: [], faturamento_empresa: 'ACN', empresa_vencedora: 'ACN', numero_pv: String(7000 + n), responsavel_nome: 'Vendedor Inventado', posicao: 0, criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [] });
const CARDS = [card(111, 'ZZTESTE Venda sem OP')];

const BASE_OP = { status_bom: null, crm_oportunidade_id: null, cliente_nome: 'ZZTESTE Cliente', tipo_projeto: 'Sinalização', fluxo_entrega: 'envio_material', quantidade: 1,
  itens_vendidos: [{ item_id: id(800), nome: 'ZZTESTE Item', quantidade: 1 }], data_entrada: '2026-12-01', data_prevista_entrega: '2027-01-20', data_prometida: null, prometida_dias: null, data_chegada_veiculo: null, veiculo_chegou_em: null,
  modelo: null, veiculo_id: null, data_chegada_pcp: '2026-12-02T12:00:00Z', envio_partes: null, excluida_em: null, numero_nf: null, data_emissao_nf: null, criado_por_nome: 'Vendedor Inventado',
  responsavel_comercial: 'Vendedor Inventado', pausa_comercial_em: null, cancel_pedido_em: null, faturamento_empresa: 'ACN', chassi: null, placa: null, obs_devolucao: 'ZZTESTE falta a data do cliente',
  origem_venda: 'venda_direta', frete_responsavel: 'FOB', somar_frete: false, destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC' };
const op = (n, opl, status_geral, extra = {}) => ({ ...BASE_OP, id: id(n), opl, status_geral, ...extra });
const COMPLETA = op(401, 'A7001.2612', 'Devolvida Comercial');
const FALTANDO = op(402, 'A7002.2612', 'Devolvida Comercial', { origem_venda: null, frete_responsavel: null, somar_frete: null });
const OPS = [COMPLETA, FALTANDO, op(403, 'A7003.2612', 'Aguardando Liberacao Comercial'), op(404, 'A7004.2612', 'Em Producao'), op(405, 'A7005.2612', 'Em Producao')];
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
  { id: id(206), nome: 'Admin Inventado', email: 'adm@zzteste.invalid', perfil: 'Admin', ativo: true, abas_permitidas: [] },
];
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };

function simulador(ops) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, GANHO] };
    if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp(CARDS);
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/auth_usuarios') && /perfil=eq\.Admin/.test(url)) return { body: USUARIOS.filter((u) => u.perfil === 'Admin') };
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
    if (url.includes('/rest/v1/cadastro_itens')) return { body: url.includes('ilike') && /inexistente/i.test(decodificar(url)) ? [] : [{ id: id(800), nome: 'ZZTESTE Item', codigo: '123', ativo: true }] };
    if (url.includes('/rest/v1/logs_movimentacao_opl')) return { body: ops.filter((o) => o.status_geral === 'Devolvida Comercial').map((o) => ({ opl_id: o.id, setor: 'PCP', usuario_nome: 'PCP Inventado', data_hora: new Date().toISOString(), status_novo: 'Devolvida Comercial' })) };
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('cancel_pedido_em=not.is.null') || url.includes('pausa_comercial_em=not.is.null')) return { body: [] };
      if (/id=in\./.test(url)) return { body: ops.filter((o) => url.includes(o.id)) };
      const um = ops.find((o) => url.includes(o.id) || decodificar(url).toLowerCase().includes('eq.' + o.opl.toLowerCase()));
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
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).flatMap((x) => (x.corpo ? [].concat(JSON.parse(x.corpo)) : []));
const botao = (page, inicio, dentro = 'body') => page.evaluate((t, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"]')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú0-9]+/, '').startsWith(t.toLowerCase()));
  if (!b) return false; b.click(); return true;
}, inicio, dentro);
const hash = (page) => page.evaluate(() => location.hash);

async function cena(nome, ops, usuario, fn) {
  const t = await abrir({ largura: 1500, altura: 950, usuario, simular: simulador(ops), escritaSimulada: escrita });
  try { await fn(t); }
  catch (e) { falhas++; console.log('FALHA na cena', nome, String(e && e.stack || e).slice(0, 600)); try { await t.page.screenshot({ path: path.join(FOTOS, `onda6-${nome}-erro.png`) }); } catch { /* sem foto */ } }
  finally { await t.browser.close(); }
}
const abrirLista = async (page) => {
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForSelector('[data-teste="fila-opls"]', { timeout: 40000 });
  await page.waitForFunction(() => document.querySelectorAll('.acn-crm-opls table tbody tr').length > 2, { timeout: 40000 }); await espera(800);
};
// menu ⋯ da linha da OP e o item "Editar a OP"
const editarPelaLista = async (page, opl) => {
  await page.evaluate((o) => { const tr = [...document.querySelectorAll('.acn-crm-opls table tbody tr')].find((x) => x.innerText.includes(o)); tr.querySelector('button[aria-haspopup]').click(); }, opl);
  await espera(400);
  await botao(page, 'Editar a OP');
  await page.waitForSelector('[data-teste="devolucao-na-edicao"]', { timeout: 30000 });
  await page.waitForFunction(() => !/Conferindo o que falta/.test(document.querySelector('[data-teste="devolucao-na-edicao"]').innerText), { timeout: 30000 });
  await espera(600);
};

(async () => {
  // A — devolvida completa: a faixa diz quem, o motivo e que nada falta; "Salvar e reenviar" manda ao PCP com o histórico e o aviso
  if (SO.includes('A')) await cena('A', OPS, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await abrirLista(page);
    await editarPelaLista(page, 'A7001.2612');
    const faixa = await texto(page, '[data-teste="devolucao-na-edicao"]');
    await page.screenshot({ path: path.join(FOTOS, 'onda6-A.png') });
    confere(faixa.includes('Devolvida pelo PCP') && faixa.includes('PCP Inventado'), 'A: diz quem devolveu', faixa);
    confere(faixa.includes('ZZTESTE falta a data do cliente'), 'A: diz o motivo', faixa);
    confere(faixa.includes('Nada mais falta'), 'A: diz que nada falta', faixa);
    confere(await botao(page, 'Salvar e reenviar'), 'A: tem o botão Salvar e reenviar');
    await page.waitForFunction(() => !document.querySelector('[data-teste="devolucao-na-edicao"]'), { timeout: 30000 }); await espera(1500);
    const st = gravadas(gravacoes, 'oples', 'PATCH').filter((c) => c.status_geral);
    confere(st.length === 1 && st[0].status_geral === 'Em Espera PCP' && !!st[0].data_chegada_pcp, 'A: volta ao PCP e o relógio recomeça', st);
    confere(gravadas(gravacoes, 'logs_movimentacao_opl', 'POST').some((l) => l.status_novo === 'Em Espera PCP'), 'A: histórico do reenvio');
    confere(gravadas(gravacoes, 'mencoes', 'POST').length >= 1, 'A: o PCP é avisado');
  });

  // B — faltando dado: a faixa lista o que falta, "Salvar e reenviar" não muda a etapa e a janela volta aberta
  if (SO.includes('B')) await cena('B', OPS, USUARIO_ADMIN, async ({ page, gravacoes, alertas }) => {
    await abrirLista(page);
    await editarPelaLista(page, 'A7002.2612');
    const falta = await texto(page, '[data-teste="o-que-falta"]');
    confere(falta.includes('origem da venda') && falta.includes('quem paga o frete'), 'B: a faixa lista o que falta', falta);
    await botao(page, 'Salvar e reenviar');
    await espera(3000);
    confere(!gravadas(gravacoes, 'oples', 'PATCH').some((c) => c.status_geral), 'B: a etapa não muda', gravadas(gravacoes, 'oples', 'PATCH'));
    const avisos = (await texto(page, '.acn-toasts, [role="status"], [role="alert"]')) + ' ' + (alertas || []).join(' ');
    confere(/continua devolvida/i.test(avisos), 'B: avisa que continua devolvida', avisos);
    await page.waitForSelector('[data-teste="devolucao-na-edicao"]', { timeout: 30000 });
    confere(true, 'B: a janela volta aberta');
  });

  // C — pela janela da OP (o endereço que o aviso das Menções usa): faixa, botões, "Editar e reenviar" leva ao Comercial com a janela aberta
  if (SO.includes('C')) await cena('C', OPS, VENDEDOR, async ({ page }) => {
    await page.goto(BASE + '#/op/A7001.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="devolvida-na-op"]', { timeout: 40000 }); await espera(1200);
    const faixa = await texto(page, '[data-teste="devolvida-na-op"]');
    confere(faixa.includes('ZZTESTE falta a data do cliente'), 'C: motivo na janela da OP', faixa);
    confere(faixa.includes('Editar e reenviar') && faixa.includes('Reenviar para o PCP'), 'C: os dois botões', faixa);
    await page.screenshot({ path: path.join(FOTOS, 'onda6-C.png') });
    await botao(page, 'Editar e reenviar');
    await page.waitForSelector('[data-teste="devolucao-na-edicao"]', { timeout: 40000 }); await espera(800);
    confere((await hash(page)).startsWith('#/crm'), 'C: foi ao Comercial', await hash(page));
    confere((await texto(page)).includes('Editar OP A7001.2612'), 'C: a janela de edição abriu');
  });
  // C2 — quem não tem a aba Comercial vê o motivo e nenhum botão
  if (SO.includes('C')) await cena('C2', OPS, { ...USUARIO_ADMIN, id: id(204), nome: 'PCP Inventado', perfil: 'PCP', abas_permitidas: ['pcp'] }, async ({ page }) => {
    await page.goto(BASE + '#/op/A7001.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="devolvida-na-op"]', { timeout: 40000 }); await espera(1200);
    const faixa = await texto(page, '[data-teste="devolvida-na-op"]');
    confere(!faixa.includes('Editar e reenviar') && !faixa.includes('Reenviar para'), 'C2: sem botões para quem não tem a aba', faixa);
  });

  // D — Nova OP de uma venda ganha: "Falta:" de uma vez, vermelho depois de tentar, ✕ e Cancelar perguntam quando há algo digitado
  if (SO.includes('D')) await cena('D', OPS, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await abrirLista(page);
    await page.evaluate(() => { [...document.querySelectorAll('[data-teste="fila-opls"] button')].find((b) => /^Sem OP/.test(b.innerText.trim())).click(); });
    await espera(600);
    await botao(page, 'Lançar OP');
    await espera(900); await botao(page, 'Confirmar', '.acn-dialogo');   // o card já tem OPs no simulador: a tela pergunta antes de lançar outra
    await page.waitForSelector('[data-teste="falta-nova-op"]', { timeout: 30000 }); await espera(1000);
    const linha = await texto(page, '[data-teste="falta-nova-op"]');
    confere(/^Falta: /.test(linha) && linha.includes('itens vendidos'), 'D: a linha diz o que falta', linha);
    confere(!(await page.evaluate(() => document.querySelector('[data-teste="falta-nova-op"]').classList.contains('acn-txt-erro'))), 'D: cinza antes de tentar');
    await botao(page, 'Criar OP'); await espera(800);
    confere(await page.evaluate(() => document.querySelector('[data-teste="falta-nova-op"]').classList.contains('acn-txt-erro')), 'D: vermelha depois de tentar');
    confere((await texto(page, '.acn-nop-erro')).length > 5, 'D: a primeira falta vem por extenso');
    await page.screenshot({ path: path.join(FOTOS, 'onda6-D.png') });
    const obs = await page.$('.acn-nop-ov textarea'); await obs.click(); await obs.type('ZZTESTE digitado');
    await botao(page, 'Cancelar', '.acn-nop-ov'); await espera(600);
    const pergunta = await texto(page, '.acn-dialogo');
    confere(pergunta.length > 5, 'D: Cancelar pergunta quando há algo digitado', pergunta);
    await botao(page, 'Continuar', '.acn-dialogo'); await espera(500);
    confere((await page.$('.acn-nop-ov')) !== null, 'D: "Continuar" mantém a janela');
    await page.click('.acn-nop-fechar'); await espera(600);
    confere((await texto(page, '.acn-dialogo')).length > 5, 'D: o ✕ também pergunta');
    await botao(page, 'Fechar sem salvar', '.acn-dialogo'); await espera(1200);
    confere((await page.$('.acn-nop-ov')) === null, 'D: fecha depois de confirmar');
    confere(!gravadas(gravacoes, 'oples', 'POST').length, 'D: nenhuma OP foi criada');
  });

  // E — item sem código: o vendedor pede o cadastro aos Admins; o Admin não vê o botão
  if (SO.includes('E')) for (const [nome, usuario, quer] of [['E', VENDEDOR, true], ['E2', USUARIO_ADMIN, false]]) await cena(nome, OPS, usuario, async ({ page, gravacoes }) => {
    await abrirLista(page);
    await page.evaluate(() => { [...document.querySelectorAll('[data-teste="fila-opls"] button')].find((b) => /^Sem OP/.test(b.innerText.trim())).click(); });
    await espera(600);
    await botao(page, 'Lançar OP');
    await espera(900); await botao(page, 'Confirmar', '.acn-dialogo');   // o card já tem OPs no simulador: a tela pergunta antes de lançar outra
    await page.waitForSelector('.acn-nop-ov input[placeholder^="Nome do item"]', { timeout: 30000 }); await espera(800);
    await page.click('.acn-nop-ov input[placeholder^="Nome do item"]');
    await page.type('.acn-nop-ov input[placeholder^="Nome do item"]', 'Peca Inexistente');
    await page.keyboard.press('Tab'); await espera(1200);
    const tem = (await page.$('[data-teste="pedir-cadastro"]')) !== null;
    confere(tem === quer, `${nome}: o botão ${quer ? 'aparece para o vendedor' : 'não aparece para o Admin'}`, tem);
    if (!quer) return;
    await page.click('[data-teste="pedir-cadastro"]'); await espera(1500);
    const m = gravadas(gravacoes, 'mencoes', 'POST').filter((x) => x.contexto === 'item_cadastro');
    confere(m.length === 1 && m[0].mencionado_nome === 'Admin Inventado' && /Peca Inexistente/.test(m[0].texto_trecho) && m[0].aba_destino === 'cadastro_itens', 'E: pede ao Admin com o nome do item', m);
  });

  // F — mexeu num campo e clicou fora: "Salvar e fechar" grava, mas NÃO reenvia (achado da revisão)
  if (SO.includes('F')) await cena('F', OPS, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await abrirLista(page);
    await editarPelaLista(page, 'A7001.2612');
    const campo = await page.$('.acn-oe-vn textarea'); await campo.click(); await campo.type('ZZTESTE mexido'); await espera(300);
    await page.mouse.click(8, 400); await espera(700);
    confere(await botao(page, 'Salvar e fechar', '.acn-dialogo'), 'F: o clique fora pergunta, com Salvar e fechar', await texto(page, '.acn-dialogo'));
    await espera(3000);
    const patches = gravadas(gravacoes, 'oples', 'PATCH');
    confere(patches.length >= 1 && !patches.some((c) => c.status_geral), 'F: grava sem mudar a etapa (não reenvia)', patches);
  });

  // G — reenvio do lote pela lista: a unidade com cancelamento pedido fica de fora
  const L1 = op(411, 'A7070.2612/01', 'Devolvida Comercial'), L2 = op(412, 'A7070.2612/02', 'Devolvida Comercial', { cancel_pedido_em: '2026-12-20T10:00:00Z' });
  if (SO.includes('G')) await cena('G', [L1, L2, ...OPS], USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await abrirLista(page);
    confere(await botao(page, 'Reenviar as 2 devolvidas'), 'G: botão do lote');
    await espera(1500);
    const pergunta = await texto(page, '.acn-dialogo');
    confere(pergunta.includes('Reenviar 1 OP(s)') && pergunta.includes('A7070.2612/02: cancelamento pedido'), 'G: diz a que fica de fora', pergunta);
    await botao(page, 'Sim', '.acn-dialogo'); await espera(2500);
    const st = gravadas(gravacoes, 'oples', 'PATCH').filter((c) => c.status_geral);
    confere(st.length === 1, 'G: só uma OP volta', st);
  });

  console.log(`Onda 6 (tela): ${ok} certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
