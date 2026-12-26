// Onda 3 do PLANO_COMERCIAL.md, na tela: depois do kit fechado os campos travam ("Pedir mudança"), o gerente muda com motivo e o frete em cotação acompanha; perder o card com OP viva
// vira pedido de cancelamento, que o gerente confirma ou nega. Tudo INVENTADO, gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda3.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'U,V,W,X,Y,Z,N1,N2,N3,N4').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), GANHO = etapa(4, 'Empenhado', 'ganho', 4), FAT = etapa(5, 'Faturado', 'faturado', 5), PERDIDO = etapa(6, 'Perdido', 'perdido', 6);
const CARD = { id: id(110), titulo: 'ZZTESTE Venda com OP', estagio_id: GANHO.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato',
  contato: '(48) 99999-0000', participantes: [], faturamento_empresa: 'ACN', empresa_vencedora: 'ACN', numero_pv: '7010', responsavel_nome: 'Vendedor Inventado', posicao: 0,
  criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [] };
const OP = { id: id(401), opl: 'A7010.2612', status_geral: 'Kit OK - Aguardando PCP', status_bom: 'BOM Liberado', crm_oportunidade_id: CARD.id, cliente_nome: 'ZZTESTE Cliente', tipo_projeto: 'Sinalização',
  fluxo_entrega: 'envio_material', itens_vendidos: [{ nome: 'ZZTESTE Item', quantidade: 1 }], quantidade: 1, data_entrada: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', frete_responsavel: 'CIF',
  destino_cep: '88000000', destino_cidade: 'Florianópolis', destino_uf: 'SC', destino_logradouro: 'Rua ZZ', destino_numero: '10', destino_bairro: 'Centro', destino_destinatario: 'ZZTESTE', destino_telefone: '(48) 99999-0000',
  veiculo_id: null, data_chegada_pcp: '2026-12-02T12:00:00Z', envio_partes: null, excluida_em: null, numero_nf: null, numero_nf_servico: null, data_emissao_nf: null, criado_por_nome: 'Vendedor Inventado', responsavel_comercial: 'Vendedor Inventado',
  pausa_comercial_em: null, cancel_pedido_em: null };
const PEDIDA = { ...OP, cancel_pedido_em: '2026-12-24T10:00:00Z', cancel_pedido_motivo: 'Cliente desistiu', cancel_pedido_por_id: id(202), pausa_comercial_em: '2026-12-24T10:00:00Z', pausa_comercial_motivo: 'Cancelamento pedido: Cliente desistiu' };
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(203), nome: 'Gerente Inventado', email: 'gerente@zzteste.invalid', perfil: 'Gerente Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
];
// D7 (26/12/2026): a OP com nota emitida antes da produção (faturamento antecipado), com o kit ainda aberto
const COM_NOTA = { ...OP, status_geral: 'Aguardando Almox', numero_nf: '4521', data_emissao_nf: '2026-12-20T12:00:00Z' };
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };
const FRETE = { id: id(600), status: 'Cotação', vinculo_tipo: 'op_os', vinculo_id: OP.id };

function simulador(op) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, GANHO, FAT, PERDIDO] };
    if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp([CARD]);
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };   // a sessão não troca de pessoa
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
    if (url.includes('/rest/v1/pcp_fretes')) return resp([FRETE]);
    if (url.includes('/rest/v1/oples_valores')) return { body: [{ op_id: op.id, valor_total: 1000, frete_cobrado: 0, atualizado_em: '2026-12-09T10:00:00+00:00' }] };
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('cancel_pedido_em=not.is.null')) return { body: op.cancel_pedido_em ? [op] : [] };
      if (url.includes('crm_oportunidade_id=eq.') || /crm_oportunidade_id(=|\.)not\.is\.null/.test(url) || url.includes('not.in') || url.includes('crm_oportunidade_id=in.(')) return resp([op]);
      if (url.includes(op.id) || url.includes('opl=eq.') || url.includes('opl=in.')) return resp([op]);
      return resp([]);
    }
    return null;
  };
}
const escrita = (url, metodo, corpo, headers) => {
  if (url.includes('/rpc/op_pedir_cancelamento')) return { body: { pedidos: [OP.opl], sem_pausa: [] } };
  if (url.includes('/rpc/op_cancelar_conferir')) return { body: { opl: OP.opl, status: OP.status_geral, bloqueios: [], desligados: ['1 pedido(s) de frete cancelado(s)'], avisos: ['1 compra(s) em andamento (OC-ZZ): o Compras é avisado e decide se cancela'] } };
  if (url.includes('/rpc/op_cancelar_venda')) return { body: {} };
  if (url.includes('/rpc/op_negar_cancelamento')) return { status: 204, body: null };
  if (url.includes('/rest/v1/rpc/')) return { body: [] };
  const obj = /pgrst\.object/.test(String((headers || {}).accept || ''));
  const linhas = [].concat(corpo ? JSON.parse(corpo) : [{}]).map((l, i) => ({ id: id(900 + i), ...l }));
  if (metodo === 'PATCH') { const m = /id=eq\.([0-9a-f-]+)/.exec(url); return { body: obj ? { id: m && m[1] } : [{ id: m ? m[1] : id(999), opl: OP.opl }] }; }
  return { status: 201, body: obj ? linhas[0] : linhas };
};

const clicar = (page, t, dentro = 'body') => page.evaluate((tt, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"]')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú+]+/, '') === tt.toLowerCase());
  if (!b) return false; b.click(); return true;
}, t, dentro);
const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => ({ ...x, dados: x.corpo ? JSON.parse(x.corpo) : null }));
const rpcs = (g, nome) => g.filter((x) => x.url.includes('/rpc/' + nome)).map((x) => (x.corpo ? JSON.parse(x.corpo) : {}));
const preencher = (page, sel, valor) => page.evaluate((s, v) => {
  const el = [...document.querySelectorAll(s)].pop(); if (!el) return false;
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, sel, valor);
// a caixa de perguntar texto do sistema
const responder = async (page, valor) => { await page.waitForSelector('.acn-dialogo-campo', { timeout: 10000 }); await preencher(page, '.acn-dialogo-campo', valor); await espera(200); await clicar(page, 'Confirmar', '.acn-dialogo'); await espera(1200); };

// o banco recusa o pedido (cena Z)
const escritaRecusa = (url, ...resto) => url.includes('/rpc/op_pedir_cancelamento') ? { status: 400, body: { message: 'Você não pode pedir o cancelamento', code: 'CA000' } } : escrita(url, ...resto);

async function cena(nome, op, usuario, fn, escritaDaCena = escrita, antes = null) {
  const base = simulador(op);
  const t = await abrir({ largura: 1500, altura: 950, usuario, simular: antes ? (url, req) => antes(url, req) || base(url, req) : base, escritaSimulada: escritaDaCena });
  try {
    await fn(t);
    confere(t.falhasDePagina.length === 0, nome + ': sem erro de página', t.falhasDePagina);
  } catch (e) {
    falhas++; console.log('FALHA', nome, 'quebrou:', e.message);
    await t.page.screenshot({ path: path.join(FOTOS, 'onda3-' + nome + '-quebrou.png') });
  } finally { await t.browser.close(); }
}

async function abrirEdicao(page) {
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, OP.opl); await espera(1500);
  await page.evaluate(() => document.querySelector('button[aria-label="Mais ações desta OP"]').click()); await espera(500);
  if (!(await clicar(page, 'Editar a OP', '.acn-menu'))) await clicar(page, 'Editar a OP');
  await page.waitForSelector('.acn-oe-trava', { timeout: 30000 }); await espera(1500);
}

const travaDoCampo = (page, rotulo) => page.evaluate((r) => {
  const f = [...document.querySelectorAll('.acn-oe-trava')].find((x) => (x.parentElement.querySelector('label')?.textContent || '').trim().startsWith(r));
  return f ? f.disabled : null;
}, rotulo);
const escreverCampo = (page, rotulo, valor) => page.evaluate((r, v) => {
  const f = [...document.querySelectorAll('.acn-oe-trava')].find((x) => (x.parentElement.querySelector('label')?.textContent || '').trim().startsWith(r));
  const c = f?.querySelector('input'); if (!c) return false;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, v); c.dispatchEvent(new Event('input', { bubbles: true })); return true;
}, rotulo, valor);
// a janela abre sem nota; a leitura feita na hora de salvar já mostra a nota
const notaSaiuDepois = (url, req) => /select=numero_nf(%2C|,)numero_nf_servico/.test(url) ? { body: /pgrst\.object/.test(String(req.headers().accept || '')) ? { numero_nf: '4521', numero_nf_servico: null, data_emissao_nf: null, status_geral: 'Aguardando Almox' } : [{ numero_nf: '4521' }] } : null;

const arrastarParaPerdido = async (page) => {
  const pegou = await page.evaluate((tt) => {
    const card = [...document.querySelectorAll('.acn-crm-card')].find((c) => c.innerText.includes(tt));
    if (!card) return false;
    card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })); return true;
  }, CARD.titulo);
  if (!pegou) return false;
  await espera(300);   // a tela precisa registrar qual card está no arrasto
  return page.evaluate(() => {
    const col = [...document.querySelectorAll('.acn-crm-col')].find((c) => c.querySelector('header')?.innerText.toLowerCase().includes('perdido'));
    if (!col) return false;
    const alvo = col;
    alvo.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }));
    alvo.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); return true;
  });
};

(async () => {
  // U — o vendedor, com o kit fechado: campos travados, faixa vermelha e "Pedir mudança"
  if (SO.includes('U')) await cena('U', OP, VENDEDOR, async ({ page, gravacoes }) => {
    await abrirEdicao(page);
    confere(/O kit desta OP já foi fechado/.test(await texto(page, '[data-teste="kit-fechado"]')), 'U: faixa vermelha', await texto(page, '[data-teste="kit-fechado"]'));
    const travas = await page.evaluate(() => [...document.querySelectorAll('.acn-oe-trava')].map((f) => ({ d: f.disabled, t: f.innerText.split('\n')[0] })));
    confere(travas.some((t) => t.d), 'U: há campos travados', travas);
    confere(travas.some((t) => !t.d), 'U: chassi e datas continuam livres', travas);
    await page.screenshot({ path: path.join(FOTOS, 'onda3-U-trava.png') });
    gravacoes.length = 0;
    await page.evaluate(() => document.querySelector('[data-teste="kit-fechado"] [data-teste="pedir-mudanca"]').click()); await espera(500);
    await responder(page, 'Trocar o carro para outro modelo'); await espera(2500);
    const hist = gravadas(gravacoes, 'logs_movimentacao_opl', 'POST').map((g) => g.corpo).join(' ');
    confere(/Trocar o carro para outro modelo/.test(hist), 'U: o pedido entra no histórico', hist.slice(0, 400));
    const mencoes = gravadas(gravacoes, 'mencoes', 'POST').map((g) => g.corpo).join(' ');
    confere(/PCP Inventado/.test(mencoes) && /Trocar o carro/.test(mencoes), 'U: o PCP recebe o pedido', mencoes.slice(0, 400));
    confere(gravadas(gravacoes, 'oples', 'PATCH').length === 0, 'U: a OP não muda', gravadas(gravacoes, 'oples', 'PATCH'));
  });

  // V — o gerente muda o destino: o frete em cotação acompanha
  if (SO.includes('V')) await cena('V', OP, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await abrirEdicao(page);
    confere(!(await page.$('[data-teste="kit-fechado"]')), 'V: o gerente não vê a faixa');
    const trocou = await page.evaluate(() => {
      const c = [...document.querySelectorAll('input')].find((i) => i.value === 'Rua ZZ');
      if (!c) return false;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, 'Rua Nova');
      c.dispatchEvent(new Event('input', { bubbles: true })); return true;
    });
    confere(trocou, 'V: o campo da rua existe'); await espera(500);
    gravacoes.length = 0;
    await clicar(page, 'Salvar alterações', '.acn-oe-rodape'); await espera(1500);
    if (await page.$('.acn-dialogo-campo')) await responder(page, 'O cliente mudou de endereço');
    await espera(3500);
    const frete = gravadas(gravacoes, 'pcp_fretes', 'PATCH')[0];
    confere(frete && JSON.stringify(frete.dados).includes('Rua Nova') && frete.url.includes('status=eq.Cota'), 'V: o frete em cotação recebe o endereço novo', frete && [frete.url.slice(-80), frete.dados]);
  });

  // W — perder o card com OP viva: a janela avisa e o cancelamento é pedido
  if (SO.includes('W')) await cena('W', OP, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((tt) => document.body.innerText.includes(tt), { timeout: 40000 }, CARD.titulo); await espera(1500);
    const moveu = await arrastarParaPerdido(page);
    confere(moveu, 'W: arrasta para Perdido'); await espera(3000);
    confere(/A OP A7010\.2612 deste card está em andamento/.test(await texto(page, '[data-teste="ops-no-modal"]')), 'W: a janela avisa da OP', await texto(page, '.acn-crm-motivo'));
    await page.screenshot({ path: path.join(FOTOS, 'onda3-W-perda.png') });
    gravacoes.length = 0;
    await preencher(page, '.acn-crm-motivo-txt', 'ab'); await espera(300);
    await clicar(page, 'Confirmar Perda'); await espera(1200);
    confere(gravadas(gravacoes, 'crm_oportunidades', 'PATCH').length === 0, 'W: motivo curto não grava nada', gravadas(gravacoes, 'crm_oportunidades', 'PATCH'));
    await preencher(page, '#crm-motivo-perda', 'Cliente desistiu ou sem verba'); await preencher(page, '.acn-crm-motivo-txt', ''); await espera(300);
    await clicar(page, 'Confirmar Perda'); await espera(5000);
    const pedido = rpcs(gravacoes, 'op_pedir_cancelamento')[0];
    confere(pedido && pedido.p_ids.join() === OP.id && pedido.p_motivo === 'Cliente desistiu ou sem verba', 'W: pede o cancelamento da OP', pedido);
    const iPedido = gravacoes.findIndex((x) => x.url.includes('/rpc/op_pedir_cancelamento')), iCard = gravacoes.findIndex((x) => x.metodo === 'PATCH' && x.url.includes('crm_oportunidades?'));
    confere(iPedido >= 0 && iCard > iPedido, 'W: o pedido vai ao banco antes de o card sair', [iPedido, iCard]);
    const mencoes = gravadas(gravacoes, 'mencoes', 'POST').map((g) => g.corpo).join(' ');
    confere(/Gerente Inventado/.test(mencoes) && /Cancelamento esperando a sua resposta/.test(mencoes), 'W: o gerente é avisado', mencoes.slice(0, 500));
  });

  // X — o gerente confirma o cancelamento
  if (SO.includes('X')) await cena('X', PEDIDA, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="cancelamentos"]', { timeout: 40000 }); await espera(1000);
    confere(/1 OP com cancelamento pedido/.test(await texto(page, '[data-teste="cancelamentos"]')), 'X: faixa do gerente', await texto(page, '[data-teste="cancelamentos"]'));
    confere(/OP a cancelar/i.test(await texto(page, '.acn-crm-card')), 'X: selo no card');
    await clicar(page, 'Responder', '[data-teste="cancelamentos"]'); await espera(800);
    confere(/Cliente desistiu/.test(await texto(page, '[data-teste="janela-cancelamentos"]')), 'X: a janela mostra o motivo');
    await page.screenshot({ path: path.join(FOTOS, 'onda3-X-gerente.png') });
    gravacoes.length = 0;
    await clicar(page, 'Cancelar a OP', '[data-teste="janela-cancelamentos"]'); await espera(1500);
    confere(/Sai sozinho/.test(await texto(page, '.acn-dialogo')), 'X: mostra o que sai', await texto(page, '.acn-dialogo'));
    await clicar(page, 'Confirmar', '.acn-dialogo') || await clicar(page, 'Sim, continuar', '.acn-dialogo'); await espera(800);
    await responder(page, 'Desistência confirmada pelo cliente'); await espera(3000);
    const r = rpcs(gravacoes, 'op_cancelar_venda')[0];
    confere(r && r.p_id === OP.id && r.p_status_esperado === OP.status_geral && r.p_motivo === 'Desistência confirmada pelo cliente', 'X: cancela conferindo a etapa', r);
    const mencoes = gravadas(gravacoes, 'mencoes', 'POST').map((g) => g.corpo).join(' ');
    confere(/CANCELADA/.test(mencoes) && /PCP Inventado/.test(mencoes), 'X: quem está com a OP é avisado', mencoes.slice(0, 500));
  });

  // Y — quem não é gerente vê o selo, não a faixa; o gerente pode negar
  if (SO.includes('Y')) await cena('Y', PEDIDA, VENDEDOR, async ({ page }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((tt) => document.body.innerText.includes(tt), { timeout: 40000 }, CARD.titulo); await espera(2000);
    confere(/OP a cancelar/i.test(await texto(page, '.acn-crm-card')), 'Y: o vendedor vê o selo');
    confere(!(await page.$('[data-teste="cancelamentos"]')), 'Y: sem a faixa de responder');
  });

  // Z — o banco recusa o pedido: o card não sai do funil
  if (SO.includes('Z')) await cena('Z', OP, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((tt) => document.body.innerText.includes(tt), { timeout: 40000 }, CARD.titulo); await espera(1500);
    confere(await arrastarParaPerdido(page), 'Z: arrasta para Perdido'); await espera(3000);
    gravacoes.length = 0;
    await preencher(page, '#crm-motivo-perda', 'Cliente desistiu ou sem verba'); await preencher(page, '.acn-crm-motivo-txt', ''); await espera(300);
    await clicar(page, 'Confirmar Perda'); await espera(3000);
    confere(gravadas(gravacoes, 'crm_oportunidades', 'PATCH').length === 0, 'Z: o card não muda de etapa', gravadas(gravacoes, 'crm_oportunidades', 'PATCH'));
    confere(!!(await page.$('.acn-crm-motivo')), 'Z: a janela fica aberta');
  }, escritaRecusa);

  // N1 — o vendedor, com a nota emitida: valor e número travados, o resto livre
  if (SO.includes('N1')) await cena('N1', COM_NOTA, VENDEDOR, async ({ page }) => {
    await abrirEdicao(page);
    confere(/A nota desta OP já saiu/.test(await texto(page, '[data-teste="nota-emitida"]')), 'N1: faixa da nota', await texto(page, '[data-teste="nota-emitida"]'));
    confere(await travaDoCampo(page, 'NF-e') === true, 'N1: NF-e travada');
    confere(await travaDoCampo(page, 'NFS-e') === true, 'N1: NFS-e travada');
    confere(await travaDoCampo(page, 'Valor total') === true, 'N1: valor travado');
    confere(await travaDoCampo(page, 'Cliente') === false, 'N1: cliente livre');
    confere(!(await page.$('[data-teste="kit-fechado"]')), 'N1: o kit ainda está aberto, só a nota trava');
    await page.screenshot({ path: path.join(FOTOS, 'onda3-N1-nota.png') });
  });

  // N2 — o Admin, na mesma OP: nada travado
  if (SO.includes('N2')) await cena('N2', COM_NOTA, USUARIO_ADMIN, async ({ page }) => {
    await abrirEdicao(page);
    confere(!(await page.$('[data-teste="nota-emitida"]')), 'N2: o Admin não vê a faixa');
    confere(await travaDoCampo(page, 'NF-e') === false, 'N2: NF-e livre');
    confere(await travaDoCampo(page, 'Valor total') === false, 'N2: valor livre');
  });

  // N3 — a nota sai com a janela aberta: o salvar recusa e nada é gravado
  if (SO.includes('N3')) await cena('N3', { ...OP, status_geral: 'Aguardando Almox' }, VENDEDOR, async ({ page, gravacoes }) => {
    await abrirEdicao(page);
    confere(await travaDoCampo(page, 'NF-e') === false, 'N3: sem nota, a NF-e está livre');
    confere(await escreverCampo(page, 'NF-e', '999'), 'N3: digita a NF-e');
    await espera(500); gravacoes.length = 0;
    await clicar(page, 'Salvar alterações', '.acn-oe-rodape'); await espera(3000);
    confere(/A nota desta OP já saiu/.test(await texto(page)), 'N3: o aviso diz o motivo');
    confere(gravadas(gravacoes, 'oples', 'PATCH').length === 0, 'N3: nada é gravado', gravadas(gravacoes, 'oples', 'PATCH'));
  }, escrita, notaSaiuDepois);

  // N4 — a NFS-e e a empresa da nota de serviço são gravadas (até 26/12/2026 a janela mostrava os dois e não gravava)
  if (SO.includes('N4')) await cena('N4', { ...OP, status_geral: 'Aguardando Almox' }, VENDEDOR, async ({ page, gravacoes }) => {
    await abrirEdicao(page);
    confere(await escreverCampo(page, 'NFS-e', '77'), 'N4: digita a NFS-e');
    confere(await page.evaluate(() => {
      const f = [...document.querySelectorAll('.acn-oe-trava')].find((x) => (x.parentElement.querySelector('label')?.textContent || '').trim().startsWith('Empresa da nota de serviço'));
      const s = f?.querySelector('select'); if (!s) return false;
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, 'DETECH'); s.dispatchEvent(new Event('change', { bubbles: true })); return true;
    }), 'N4: escolhe a empresa da nota de serviço');
    await espera(500); gravacoes.length = 0;
    await clicar(page, 'Salvar alterações', '.acn-oe-rodape'); await espera(3500);
    const gravou = gravadas(gravacoes, 'oples', 'PATCH')[0];
    confere(gravou && gravou.dados.numero_nf_servico === '77' && gravou.dados.faturamento_empresa_servico === 'DETECH', 'N4: a NFS-e e a empresa vão para o banco', gravou && gravou.dados);
  });

  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
