// Onda 4 do PLANO_COMERCIAL.md, na tela: a data prometida na lista, no card e na janela da OP; mudar com motivo; a pergunta da retomada; a chegada de vários carros do lote.
// Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda4.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dia = (mais) => new Date(Date.now() + mais * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const br = (iso) => iso.split('-').reverse().join('/');
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), GANHO = etapa(4, 'Empenhado', 'ganho', 4);
const CARD = { id: id(110), titulo: 'ZZTESTE Venda com prazo', estagio_id: GANHO.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato',
  contato: '(48) 99999-0000', participantes: [], faturamento_empresa: 'ACN', empresa_vencedora: 'ACN', numero_pv: '7040', responsavel_nome: 'Vendedor Inventado', posicao: 0,
  criado_em: '2026-12-01T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', sub_status: 'andamento', areas_livres: [] };
const OP = { id: id(401), opl: 'A7040.2612', status_geral: 'Em Producao', status_bom: 'BOM Liberado', crm_oportunidade_id: CARD.id, cliente_nome: 'ZZTESTE Cliente', tipo_projeto: 'Sinalização',
  fluxo_entrega: 'adaptacao_matriz', itens_vendidos: [{ nome: 'ZZTESTE Item', quantidade: 1 }], quantidade: 1, data_entrada: '2026-12-01', data_prevista_entrega: dia(15), data_prometida: dia(10), prometida_dias: null,
  data_chegada_veiculo: dia(-3), veiculo_chegou_em: null, modelo: 'ZZTESTE Carro', veiculo_id: id(700), data_chegada_pcp: '2026-12-02T12:00:00Z', envio_partes: null, excluida_em: null, numero_nf: null, data_emissao_nf: null,
  criado_por_nome: 'Vendedor Inventado', responsavel_comercial: 'Vendedor Inventado', pausa_comercial_em: null, cancel_pedido_em: null, faturamento_empresa: 'ACN' };
const PAUSADA = { ...OP, status_geral: 'Aguardando Almox', pausa_comercial_em: `${dia(-4)}T15:00:00Z`, pausa_comercial_motivo: 'ZZTESTE cliente pediu', pausa_comercial_por: 'Vendedor Inventado' };
const UNIDADES = [1, 2].map((n) => ({ ...OP, id: id(410 + n), opl: `A7040.2612/0${n}`, status_geral: 'Em Espera PCP', placa: `ZZ${n}A00${n}`, pausa_comercial_em: null }));
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
];
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };

function simulador(ops) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
    if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, GANHO] };
    if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp([CARD]);
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
    if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
    if (url.includes('/rest/v1/oples?')) {
      if (url.includes('cancel_pedido_em=not.is.null')) return { body: [] };
      if (url.includes('opl=like.') || url.includes('opl.like.')) return { body: ops };
      const um = ops.find((o) => url.includes(o.id));
      if (um) return resp([um]);
      return resp(ops);
    }
    return null;
  };
}
const escrita = (url, metodo, corpo, headers) => {
  if (url.includes('/rpc/op_prometida_gravar')) return { body: { data_prometida: dia(20), prometida_dias: null } };
  if (url.includes('/rpc/op_retomar')) return { body: 1 };
  if (url.includes('/rest/v1/rpc/')) return { body: [] };
  const obj = /pgrst\.object/.test(String((headers || {}).accept || ''));
  if (metodo === 'PATCH' && url.includes('/rest/v1/oples?') && String(corpo).includes('veiculo_chegou_em')) {
    const u = UNIDADES.find((o) => url.includes(o.id)) || OP;
    return { body: [{ ...u, veiculo_chegou_em: new Date().toISOString() }] };
  }
  const linhas = [].concat(corpo ? JSON.parse(corpo) : [{}]).map((l, i) => ({ id: id(900 + i), ...l }));
  if (metodo === 'PATCH') { const m = /id=eq\.([0-9a-f-]+)/.exec(url); return { body: obj ? { id: m && m[1] } : [{ id: m ? m[1] : id(999) }] }; }
  return { status: 201, body: obj ? linhas[0] : linhas };
};

const clicar = (page, t, dentro = 'body') => page.evaluate((tt, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button, [role="menuitem"]')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú+]+/, '') === tt.toLowerCase());
  if (!b) return false; b.click(); return true;
}, t, dentro);
const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const rpcs = (g, nome) => g.filter((x) => x.url.includes('/rpc/' + nome)).map((x) => (x.corpo ? JSON.parse(x.corpo) : {}));
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => (x.corpo ? JSON.parse(x.corpo) : null));
const preencher = (page, sel, valor) => page.evaluate((s, v) => {
  const el = [...document.querySelectorAll(s)].pop(); if (!el) return false;
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true;
}, sel, valor);

async function cena(nome, ops, usuario, fn) {
  const t = await abrir({ largura: 1500, altura: 950, usuario, simular: simulador(ops), escritaSimulada: escrita });
  try {
    await fn(t);
    confere(t.falhasDePagina.length === 0, nome + ': sem erro de página', t.falhasDePagina);
  } catch (e) {
    falhas++; console.log('FALHA', nome, 'quebrou:', e.message);
    await t.page.screenshot({ path: path.join(FOTOS, 'onda4-' + nome + '-quebrou.png') });
  } finally { await t.browser.close(); }
}

const irParaLista = async (page, op) => {
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, op); await espera(1500);
};
const clicarNaOp = async (page, opl) => {
  await page.evaluate((n) => { const el = [...document.querySelectorAll('a, button, [role="button"], .acn-link-opl')].find((x) => x.offsetParent !== null && x.innerText.trim() === n); if (el) el.click(); }, opl);
  await page.waitForSelector('[data-teste="bloco-prometida"]', { timeout: 30000 }); await espera(1200);
};
const abrirJanela = async (page, opl) => { await irParaLista(page, opl); await clicarNaOp(page, opl); };

(async () => {
  if (SO.includes('A')) await cena('A', [OP], USUARIO_ADMIN, async ({ page }) => {
    await irParaLista(page, OP.opl);
    const t = await texto(page, 'table');
    confere(t.includes(`Prometida ${br(dia(10))} · previsão ${br(dia(15))}`), 'A: a lista mostra a prometida e a previsão depois dela', t);
    confere(/carro previsto \d\d\/\d\d/.test(t), 'A: a lista diz quando o carro é previsto', t);
    const vermelho = await page.evaluate(() => { const s = [...document.querySelectorAll('.acn-selo')].find((x) => x.innerText.includes('Prometida')); return s ? s.getAttribute('data-acn-familia') : ''; });
    confere(vermelho === 'erro', 'A: o selo com risco é vermelho', vermelho);
    await page.screenshot({ path: path.join(FOTOS, 'onda4-A-lista.png') });
  });

  if (SO.includes('B')) await cena('B', [OP], VENDEDOR, async ({ page, gravacoes: g }) => {
    await abrirJanela(page, OP.opl);
    const bloco = await texto(page, '[data-teste="bloco-prometida"]');
    confere(bloco.includes(br(dia(10))) && bloco.includes('passou da data prometida'), 'B: o bloco mostra a data e o risco', bloco);
    confere(await clicar(page, 'Mudar a data prometida', '[data-teste="bloco-prometida"]'), 'B: o vendedor da OP tem o botão');
    await page.waitForSelector('[data-teste="modal-prometida"]');
    await preencher(page, '#prometida-data', dia(20)); await preencher(page, '#prometida-motivo', 'oi');
    await clicar(page, 'Gravar', '[data-teste="modal-prometida"]'); await espera(500);
    confere(rpcs(g, 'op_prometida_gravar').length === 0 && (await texto(page, '[data-teste="modal-prometida"]')).includes('pelo menos 5 letras'), 'B: motivo curto não grava');
    await preencher(page, '#prometida-motivo', 'cliente pediu mais prazo'); await clicar(page, 'Gravar', '[data-teste="modal-prometida"]'); await espera(1500);
    const c = rpcs(g, 'op_prometida_gravar')[0] || {};
    confere(c.p_id === OP.id && c.p_data === dia(20) && c.p_dias === null && c.p_data_vista === dia(10) && c.p_motivo === 'cliente pediu mais prazo', 'B: grava pela função, com o que a tela viu', c);
    await page.screenshot({ path: path.join(FOTOS, 'onda4-B-janela.png') });
  });

  for (const [escolha, somar] of [['Somar à data prometida', true], ['Manter a data prometida', false]]) {
    if (SO.includes('C')) await cena('C-' + (somar ? 'somar' : 'manter'), [PAUSADA], USUARIO_ADMIN, async ({ page, gravacoes: g }) => {
      await abrirJanela(page, PAUSADA.opl);
      confere(await clicar(page, 'Retomar OP'), 'C: a faixa de pausa tem o botão de retomar');
      await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(600);
      await clicar(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      const pergunta = await texto(page, '.acn-dialogo');
      confere(pergunta.includes('A data prometida também ganha?') && pergunta.includes('(4)'), 'C: pergunta se soma à prometida', pergunta);
      confere(await clicar(page, escolha, '.acn-dialogo'), 'C: escolhe ' + escolha);
      await espera(2000);
      const c = rpcs(g, 'op_retomar')[0] || {};
      confere(somar ? c.p_somar_prometida === true : c.p_somar_prometida === undefined, 'C: ' + escolha + ' manda o parâmetro certo', c);
    });
  }

  if (SO.includes('D')) await cena('D', [OP], USUARIO_ADMIN, async ({ page }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction((n) => document.body.innerText.includes(n), { timeout: 60000 }, CARD.titulo); await espera(2000);
    const card = await texto(page, '.acn-crm-card');
    confere(card.includes('Prazo em risco'), 'D: o card mostra o prazo em risco', card);
    await page.screenshot({ path: path.join(FOTOS, 'onda4-D-card.png') });
  });

  if (SO.includes('E')) await cena('E', UNIDADES, USUARIO_ADMIN, async ({ page, gravacoes: g }) => {
    await irParaLista(page, 'A7040.2612');
    confere(await clicar(page, 'Ver 2'), 'E: abre o lote'); await espera(1500);
    await clicarNaOp(page, UNIDADES[0].opl);
    confere(await clicar(page, 'Chegaram outros carros do lote…'), 'E: a janela tem o botão do lote');
    await page.waitForSelector('[data-teste="modal-chegada-lote"]'); await espera(800);
    await clicar(page, 'Marcar todas', '[data-teste="modal-chegada-lote"]'); await espera(300);
    await clicar(page, 'Registrar a chegada de 2', '[data-teste="modal-chegada-lote"]'); await espera(3000);
    const patches = gravadas(g, 'oples', 'PATCH').filter((d) => d && d.veiculo_chegou_em);
    confere(patches.length === 2, 'E: grava a chegada das duas', patches);
    const menc = gravadas(g, 'mencoes', 'POST').flat();
    confere(menc.length === 2 && menc.every((m) => m.texto_trecho.startsWith('2 veículos chegaram') && m.texto_trecho.includes('/01') && m.texto_trecho.includes('/02')), 'E: um aviso por pessoa, com as duas OPs', menc.map((m) => m.texto_trecho));
    await page.screenshot({ path: path.join(FOTOS, 'onda4-E-lote.png') });
  });

  console.log(`\nOnda 4 (tela): ${ok} certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
