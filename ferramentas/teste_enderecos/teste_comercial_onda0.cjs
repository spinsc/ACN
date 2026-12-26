// Onda 0 do PLANO_COMERCIAL.md, na tela: as travas do funil valem pela janela do card e pelo "+ Adicionar", ganhar abre a Nova OP com a empresa certa (Onda 1), desmembrar tem três
// caminhos, o Fiscal devolve com categoria e aviso, a Nova OP não vem com empresa marcada e o e-mail ao Fiscal sai pela lista. Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda0.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E,F,G').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 600) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const EST = etapa(1, 'Estimativa', 'estimativa', 1), LEAD = etapa(2, 'Lead', 'lead', 2), ENV = etapa(3, 'Enviado', 'enviado', 3), GANHO = etapa(4, 'Empenhado', 'ganho', 4), FAT = etapa(5, 'Faturado', 'faturado', 5), PERD = etapa(6, 'Perdido', 'perdido', 6);
const CARD = {
  id: id(100), funil: 'venda_direta', titulo: 'ZZTESTE Venda Onda 0', estagio_id: LEAD.id, tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão',
  valor_registrado: 1234.56, numero_pv: '9999', nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000', contato_email: 'c@zzteste.invalid', participantes: [],
  faturamento_empresa: 'ACN', responsavel_nome: 'Vendedor Inventado', empresa_vencedora: null, posicao: 0, criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [],
};
const USUARIOS = [
  { id: id(201), nome: 'Abriu Inventado', email: 'abriu@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(203), nome: 'Gerente Inventado', email: 'gerente@zzteste.invalid', perfil: 'Gerente Comercial', ativo: true, abas_permitidas: [] },
];
const base = { quantidade: 1, fluxo_entrega: 'adaptacao_matriz', faturamento_empresa: 'ACN', tipo_projeto: 'Transformacao Veicular Ostensiva', origem_venda: 'venda_direta', tipo_op: 'OPL',
  itens_vendidos: [{ item_id: id(301), nome: 'ZZTESTE Item', quantidade: 1 }], bom_itens: [], composicao_comercial: [], veiculo_id: id(302), modelo: 'ZZ Modelo', cliente_nome: 'ZZTESTE Cliente',
  cliente_documento: '11222333000181', frete_responsavel: 'cliente', somar_frete: false, data_entrada: '2026-12-01', data_prevista_entrega: '2027-01-20', criado_por: 'abriu@zzteste.invalid', criado_por_nome: 'Abriu Inventado',
  responsavel_comercial: 'Vendedor Inventado', criado_em: '2026-12-01T12:00:00Z', data_atualizacao: '2026-12-20T12:00:00Z' };
const OP_PCP = { ...base, id: id(401), opl: 'A9999.2612', status_geral: 'Em Espera PCP' };
const OP_FIS = { ...base, id: id(402), opl: 'A9998.2612', status_geral: 'Aguarda Emissao NF' };
const OP_LIB = { ...base, id: id(403), opl: 'A9997.2612', status_geral: 'Aguardando Liberacao Comercial' };

const falhar = { valores: false };   // liga a recusa da leitura do valor da OP
function simulador(ops, cards = [CARD]) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [EST, LEAD, ENV, GANHO, FAT, PERD] };
    if (url.includes('/rest/v1/crm_oportunidades?')) {
      if (url.includes('numero_pv=eq')) return { body: [] };
      const um = cards.find((c) => url.includes('id=eq.' + c.id));
      return um ? resp([um]) : resp(cards);
    }
    // a releitura do próprio usuário (quem entrou) não pode devolver um dos inventados
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/oples_valores') && falhar.valores) return { status: 500, body: { message: 'leitura recusada (teste)' } };
    if (url.includes('/rest/v1/oples_valores')) return { body: ops.filter((o) => url.includes(o.id)).map((o) => ({ op_id: o.id, valor_total: 300, valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null, frete_cobrado: null })) };
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('opl=in.') || url.includes('opl=eq.') || url.includes('crm_oportunidade_id=eq.')) return resp([]);
      const um = ops.find((o) => url.includes('id=eq.' + o.id) || url.includes('id=in.(' + o.id));
      return resp(um ? [um] : ops);
    }
    if (url.includes('/rest/v1/cadastro_itens?') && url.includes('inclui_item_id')) return { body: [] };
    if (url.includes('/rest/v1/cadastro_itens?')) return { body: [{ id: id(301), nome: 'ZZTESTE Item', codigo: '1', ativo: true, categoria: 'MATERIAL', tem_serial: false }] };
    return null;
  };
}
const escrita = (url, metodo, corpo, headers) => {
  if (url.includes('/rest/v1/rpc/')) return { body: url.includes('mencoes_ja_pendente') ? false : [] };
  const obj = /pgrst\.object/.test(String((headers || {}).accept || ''));
  const linhas = [].concat(corpo ? JSON.parse(corpo) : [{}]).map((l, i) => ({ id: id(900 + i), ...l }));
  if (metodo === 'PATCH') { const m = /id=eq\.([0-9a-f-]+)/.exec(url); return { body: obj ? { id: m && m[1] } : [{ id: m ? m[1] : id(999) }] }; }
  return { status: 201, body: obj ? linhas[0] : linhas };
};

const clicar = (page, texto, dentro = 'body') => page.evaluate((t, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"], .acn-menu-item')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú+]+/, '') === t.toLowerCase());
  if (!b) return false; b.click(); return true;
}, texto, dentro);
const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => ({ ...x, dados: x.corpo ? JSON.parse(x.corpo) : null }));
const preencher = (page, sel, valor) => page.evaluate((s, v) => {
  const el = [...document.querySelectorAll(s)].pop(); if (!el) return false;
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, sel, valor);

async function cena(nome, ops, cards, fn) {
  const t = await abrir({ largura: 1500, altura: 950, simular: simulador(ops, cards), escritaSimulada: escrita });
  try {
    await fn(t);
    confere(t.falhasDePagina.length === 0, nome + ': sem erro de página', t.falhasDePagina);
  } catch (e) {
    falhas++; console.log('FALHA', nome, 'quebrou:', e.message);
    await t.page.screenshot({ path: path.join(FOTOS, nome + '-quebrou.png') });
  } finally { await t.browser.close(); }
}

const abrirCard = async (page) => {
  await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => document.body.innerText.includes('ZZTESTE Venda Onda 0'), { timeout: 30000 }); await espera(800);
  await page.evaluate(() => [...document.querySelectorAll('.acn-crm-card')].find((c) => c.innerText.includes('ZZTESTE Venda Onda 0')).click());
  await page.waitForSelector('.acn-crm-ab-campo', { timeout: 20000 }); await espera(1200);
};
const escolherEstagio = (page, etapaId) => page.evaluate((v) => {
  const sel = [...document.querySelectorAll('.acn-crm-ab-campo')].find((c) => c.innerText.startsWith('Estágio') || /ESTÁGIO/i.test(c.querySelector('.acn-label')?.innerText || '')).querySelector('select');
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, v);
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}, etapaId);

(async () => {
  // A — janela do card: "Enviado" abre a janela de PV; o estágio não é gravado direto
  if (SO.includes('A')) await cena('A', [], [CARD], async ({ page, gravacoes }) => {
    await abrirCard(page); await escolherEstagio(page, ENV.id); await espera(300);
    gravacoes.length = 0;
    confere(await clicar(page, 'Salvar Alterações'), 'A: tem o botão Salvar'); await espera(2500);
    const g = gravadas(gravacoes, 'crm_oportunidades');
    confere(g.every((x) => x.dados.estagio_id === undefined), 'A: a janela não grava o estágio direto', g.map((x) => x.dados));
    confere(/Enviar Proposta/i.test(await texto(page, '[role="dialog"]')), 'A: abre a janela "Enviar Proposta" (PV, temperatura e contato)');
    await page.screenshot({ path: path.join(FOTOS, 'onda0-A-enviar.png') });
  });

  // B — janela do card: "Empenhado" com a empresa DETECH: move conferindo o estágio e abre a Nova OP já como Detech (Onda 1: a OP não nasce mais sozinha)
  if (SO.includes('B')) await cena('B', [], [{ ...CARD, empresa_vencedora: 'DETECH' }], async ({ page, gravacoes }) => {
    await abrirCard(page); await escolherEstagio(page, GANHO.id); await espera(300);
    gravacoes.length = 0;
    await clicar(page, 'Salvar Alterações'); await espera(4000);
    const mover = gravadas(gravacoes, 'crm_oportunidades', 'PATCH').find((x) => x.dados.estagio_id === GANHO.id);
    confere(!!mover && mover.url.includes('estagio_id=eq.' + LEAD.id), 'B: move só se o card ainda está em Lead', mover && mover.url);
    confere(gravadas(gravacoes, 'oples', 'POST').length === 0, 'B: nenhuma OP nasce sozinha');
    const jan = await page.evaluate(() => {
      const raiz = document.querySelector('.acn-nop-vn');
      if (!raiz) return null;
      return { texto: raiz.innerText, empresa: [...raiz.querySelectorAll('input[name="empresa"]')].filter((r) => r.checked).map((r) => r.value),
        naFrente: raiz.contains(document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)) };
    });
    confere(!!jan && jan.empresa.join() === 'Detech' && /D9999\./.test(jan.texto), 'B: abre a Nova OP como Detech, com o número D9999', jan && [jan.empresa, jan.texto.slice(0, 200)]);
    confere(!!jan && jan.naFrente, 'B: a Nova OP fica na frente');
    await page.screenshot({ path: path.join(FOTOS, 'onda0-B-ganho.png') });
    gravacoes.length = 0;
    await page.evaluate(() => [...document.querySelectorAll('.acn-nop-vn .acn-modal-rodape button')].find((b) => /Cancelar/.test(b.innerText))?.click()); await espera(1500);
    if (await page.$('.acn-dialogo')) await clicar(page, 'Fechar sem salvar', '.acn-dialogo');
    await espera(2500);
    const menc = gravadas(gravacoes, 'mencoes', 'POST').flatMap((x) => [].concat(x.dados));
    confere(menc.map((m) => m.mencionado_nome).sort().join() === ['Gerente Inventado', 'Vendedor Inventado'].join(), 'B: fechar sem salvar avisa o vendedor e o gerente', menc.map((m) => m.mencionado_nome));
  });

  // C — "+ Adicionar" na coluna Enviado: nasce na primeira etapa e passa pela porta
  if (SO.includes('C')) await cena('C', [], [CARD], async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('ZZTESTE Venda Onda 0'), { timeout: 30000 }); await espera(800);
    const abriu = await page.evaluate(() => {
      const col = [...document.querySelectorAll('.acn-crm-col')].find((c) => /Enviado/i.test(c.querySelector('header')?.innerText || ''));
      const b = col && [...col.querySelectorAll('button')].find((x) => /Adicionar/.test(x.innerText));
      if (b) b.click(); return !!b;
    });
    confere(abriu, 'C: a coluna Enviado tem "+ Adicionar"'); await espera(800);
    await page.evaluate(() => {
      const d = document.querySelector('.acn-crm-op');
      const setar = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const campos = [...d.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])')];
      const achar = (re) => campos.find((i) => re.test((i.closest('div')?.innerText || '') + ' ' + (i.placeholder || '') + ' ' + (i.getAttribute('aria-label') || '')));
      setar(achar(/t[íi]tulo|nome do neg/i) || campos[0], 'ZZTESTE Card novo');
      const contato = achar(/nome do contato|contato/i); if (contato) setar(contato, 'ZZ Contato');
      const fone = achar(/telefone|\(\d{2}\)/i); if (fone) setar(fone, '48999990000');
      const email = achar(/e-?mail/i); if (email) setar(email, 'z@zzteste.invalid');
    });
    await espera(400); gravacoes.length = 0;
    confere(await clicar(page, 'Salvar', '.acn-crm-op'), 'C: salva o card novo'); await espera(3000);
    const novo = gravadas(gravacoes, 'crm_oportunidades', 'POST')[0];
    confere(!!novo && [].concat(novo.dados)[0].estagio_id === EST.id, 'C: o card nasce na primeira etapa', novo ? [].concat(novo.dados)[0].estagio_id : await texto(page, '.acn-aviso'));
    confere(/Enviar Proposta/i.test(await texto(page, '[role="dialog"]')), 'C: depois de criar abre a janela "Enviar Proposta"');
    await page.screenshot({ path: path.join(FOTOS, 'onda0-C-adicionar.png') });
  });

  // D — desmembrar: três caminhos
  if (SO.includes('D')) await cena('D', [OP_PCP], [CARD], async (t) => {
    const { page, gravacoes } = t;
    await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9999.2612'), { timeout: 30000 }); await espera(800);
    const editar = async () => {
      await page.evaluate(() => [...document.querySelectorAll('tbody button[aria-haspopup="menu"]')].pop()?.click());
      await espera(500);
      if (!(await clicar(page, 'Editar a OP'))) throw new Error('não achei "Editar a OP"');
      await page.waitForFunction(() => [...document.querySelectorAll('.acn-oe-campo')].length > 3, { timeout: 20000 }); await espera(600);
      await preencher(page, '.acn-oe-campo[aria-label="Quantidade"], input[aria-label="Quantidade"]', '3'); await espera(300);
    };
    await editar(); gravacoes.length = 0;
    confere(await clicar(page, 'Salvar alterações'), 'D: salva a edição'); await espera(1500);
    const dialogo = await texto(page, '.acn-dialogo');
    confere(/Voltar sem gravar/.test(dialogo) && /Só mudar a quantidade/.test(dialogo) && /Desmembrar em 3 OPs/.test(dialogo), 'D: três caminhos', dialogo);
    await page.screenshot({ path: path.join(FOTOS, 'onda0-D-pergunta.png') });
    await clicar(page, 'Voltar sem gravar', '.acn-dialogo'); await espera(1500);
    confere(gravadas(gravacoes, 'oples').length === 0, 'D: "voltar sem gravar" não grava nada', gravadas(gravacoes, 'oples'));
    // sem conseguir ler o valor, não desmembra nem grava nada
    falhar.valores = true; gravacoes.length = 0;
    await clicar(page, 'Salvar alterações'); await espera(1500);
    await clicar(page, 'Desmembrar em 3 OPs', '.acn-dialogo'); await espera(2500);
    confere(gravadas(gravacoes, 'oples').length === 0, 'D: sem ler o valor nada é gravado', gravadas(gravacoes, 'oples').map((x) => x.dados));
    confere(t.alertas.some((a) => /ler o valor da OP/.test(a)) || /ler o valor da OP/.test(await texto(page)), 'D: diz que não leu o valor', t.alertas);
    falhar.valores = false;
    await clicar(page, 'Salvar alterações'); await espera(1500);
    confere(await clicar(page, 'Desmembrar em 3 OPs', '.acn-dialogo'), 'D: desmembrar'); await espera(4000);
    const original = gravadas(gravacoes, 'oples', 'PATCH')[0];
    confere(!!original && original.dados.quantidade === 1 && original.dados.valor_total === 100 && original.url.includes('status_geral=eq.'), 'D: a original fica com 1 unidade e um terço do valor, conferindo a etapa', original && [original.url, original.dados]);
    const novas = gravadas(gravacoes, 'oples', 'POST')[0];
    const lista = novas ? [].concat(novas.dados) : [];
    confere(lista.length === 2 && lista.map((u) => u.opl).join() === 'A9999.2612/02,A9999.2612/03', 'D: nascem /02 e /03', lista.map((u) => u.opl));
    confere(lista.every((u) => u.itens_vendidos?.length === 1 && u.fluxo_entrega === 'adaptacao_matriz' && u.faturamento_empresa === 'ACN' && u.cliente_documento === '11222333000181'), 'D: as unidades levam itens, fluxo, empresa e CPF/CNPJ', lista.map((u) => [u.itens_vendidos?.length, u.fluxo_entrega, u.faturamento_empresa]));
    confere(lista.every((u) => u.valor_total === 100 && u.quantidade === 1 && u.chassi === null), 'D: valor dividido, sem chassi', lista.map((u) => [u.valor_total, u.chassi]));
    await page.screenshot({ path: path.join(FOTOS, 'onda0-D-desmembrado.png') });
  });

  // E — Fiscal devolve com categoria, registro e aviso
  if (SO.includes('E')) await cena('E', [OP_FIS], [CARD], async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/fiscal', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9998.2612'), { timeout: 30000 }); await espera(800);
    await page.evaluate(() => [...document.querySelectorAll('tbody button[aria-haspopup="menu"]')].pop()?.click());
    await espera(500);
    if (!(await clicar(page, 'Devolver ao Comercial'))) throw new Error('não achei "Devolver ao Comercial"');
    await espera(800); gravacoes.length = 0;
    await preencher(page, '.modal-box textarea', 'CNPJ errado no cadastro');
    await clicar(page, 'Confirmar devolução'); await espera(800);
    confere(gravacoes.filter((g) => g.url.includes('oples')).length === 0, 'E: sem categoria não devolve');
    await preencher(page, '#fis-dev-categoria', 'dados_cliente'); await espera(300);
    await page.screenshot({ path: path.join(FOTOS, 'onda0-E-devolver.png') });
    await clicar(page, 'Confirmar devolução'); await espera(3000);
    const upd = gravadas(gravacoes, 'oples', 'PATCH')[0];
    confere(!!upd && upd.dados.status_geral === 'Devolvida Comercial' && /\[Dados do cliente\]/.test(upd.dados.obs_devolucao) && upd.url.includes('status_geral=eq.'), 'E: a OP volta ao Comercial', upd && upd.dados);
    const reg = gravadas(gravacoes, 'op_devolucoes', 'POST').flatMap((x) => [].concat(x.dados))[0];
    confere(!!reg && reg.categoria === 'dados_cliente' && reg.origem === 'Fiscal' && reg.destino === 'comercial', 'E: fica registrada com a categoria', reg);
    const menc = gravadas(gravacoes, 'mencoes', 'POST').flatMap((x) => [].concat(x.dados)).map((m) => m.mencionado_nome).sort();
    confere(menc.join() === ['Abriu Inventado', 'Gerente Inventado', 'Vendedor Inventado'].join(), 'E: avisa quem abriu, o vendedor e o gerente', menc);
    if (menc.length < 3) console.log('DEBUG E', JSON.stringify(gravacoes.filter((g) => g.url.includes('mencoes')).map((g) => g.corpo)).slice(0, 900));
  });

  // F — a Nova OP não vem com empresa marcada
  if (SO.includes('F')) await cena('F', [], [CARD], async ({ page }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('ZZTESTE Venda Onda 0'), { timeout: 30000 }); await espera(800);
    confere(await clicar(page, 'Nova OP / OS'), 'F: abre a Nova OP'); await page.waitForSelector('input[name="empresa"]', { timeout: 20000 }); await espera(800);
    const marcadas = await page.evaluate(() => [...document.querySelectorAll('input[name="empresa"]')].filter((r) => r.checked).map((r) => r.value));
    confere(marcadas.length === 0, 'F: nenhuma empresa marcada', marcadas);
    await page.evaluate(() => [...document.querySelectorAll('.acn-nop-vn .acn-modal-rodape button.acn-b-primario')].pop()?.click()); await espera(1200);
    confere(/Escolha a empresa/.test(await texto(page)), 'F: criar sem empresa é recusado');
    await page.screenshot({ path: path.join(FOTOS, 'onda0-F-nova-op.png') });
  });

  // G — liberar ao Fiscal pela lista: um e-mail ao Fiscal
  if (SO.includes('G')) await cena('G', [OP_LIB], [CARD], async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9997.2612'), { timeout: 30000 }); await espera(800);
    const abriu = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /liberar fiscal/i.test(x.innerText)); if (b) b.click(); return !!b; });
    confere(abriu, 'G: a lista tem "Liberar Fiscal"');
    await page.waitForSelector('[data-teste="lfi-liberar"]', { timeout: 20000 }); await espera(1500);
    gravacoes.length = 0;
    await page.evaluate(() => document.querySelector('[data-teste="lfi-liberar"]').click()); await espera(800);
    await clicar(page, 'Confirmar', '.acn-dialogo'); await espera(3500);
    const libera = gravadas(gravacoes, 'oples', 'PATCH').find((x) => x.dados.status_geral === 'Aguarda Emissao NF');
    confere(!!libera, 'G: a OP é liberada', gravacoes.map((x) => x.url));
    const emails = gravacoes.filter((x) => x.url.includes('/functions/v1/send-email'));
    confere(emails.length === 1 && /A9997\.2612/.test(emails[0].corpo || ''), 'G: um e-mail ao Fiscal com a OP', emails.map((x) => x.corpo && x.corpo.slice(0, 200)));
    await page.screenshot({ path: path.join(FOTOS, 'onda0-G-liberar.png') });
  });

  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
