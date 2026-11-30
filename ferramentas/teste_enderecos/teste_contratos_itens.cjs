// Teste de navegador da L3a das Licitações (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as abas "Itens e saldo" e "Empenhos e entregas" da página da ata ou do contrato, as janelas de
// item, de lista colada e de empenho, o saldo ao vivo, o empenho recusado por passar do saldo, a adesão (carona) com conta própria, o cancelamento com motivo, o "sem Ver valores" e
// a coluna de saldo da lista "Contratos e Atas".
// Mesmo padrão do teste_contratos.cjs: Chrome do Windows + puppeteer-core, conta ZZTESTE, TODA gravação externa abortada. As tabelas novas estão vazias no banco, então o que a página lê
// (`licitacao_instrumento_detalhe`, `licitacao_instrumentos_saldos`) e as três funções de gravação (`licitacao_itens_gravar`, `licitacao_empenho_gravar`, `licitacao_empenho_cancelar`)
// são SIMULADAS por um "servidor de mentira" na memória: ele guarda os itens e os empenhos do cenário e muda quando a tela grava, então a tela relê e mostra o resultado como mostraria
// no banco de verdade. O que o banco decide de verdade (saldo, trava, avisos) está nos testes do SQL (licitacoes_instrumentos_l3a_teste.sql); aqui se confere a TELA: o que ela mostra,
// o que ela envia e o que ela faz com cada resposta. Cenários em série (nunca em paralelo).
// Como rodar (com o servidor de desenvolvimento DESTA pasta de pé; o 5199 costuma ser de outra pasta de trabalho, confira):
//   $env:BASE = "http://localhost:5173/ACN/"; $env:NODE_PATH = "<pasta>\node_modules"; node teste_contratos_itens.cjs ["^S3"]
process.env.BASE = process.env.BASE || 'http://localhost:5173/ACN/';
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');
const { crachaDeTeste, URL_BASE, ANON } = require('../auditoria_layout/cracha_teste.cjs');
const fs = require('fs');
const FOTOS = __dirname + '/saida/fotos';
fs.mkdirSync(FOTOS, { recursive: true });
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;

const resultados = [];
const confere = (nome, ok, detalhe = '') => { resultados.push({ nome, ok: !!ok, detalhe }); console.log(`${ok ? 'OK     ' : 'FALHOU '}${nome}${ok ? '' : '  →  ' + detalhe}`); };

// ── as datas do cenário, no fuso do navegador (o mesmo `hojeISO` da tela) ──
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const br = (iso) => iso.split('-').reverse().join('/');
const uuid = (n) => `00000000-0000-4000-8000-0000000c${String(n).padStart(4, '0')}`;
const ATA = uuid(1), CONTRATO = uuid(2);
const iid = (n) => uuid(100 + n);        // os itens (da ata: 1 a 4; do contrato: 11)
const eid = (n) => uuid(200 + n);        // os empenhos
const lid = (n) => uuid(300 + n);        // as linhas dos empenhos
const STAMP0 = '2026-11-01T12:00:00.000001+00:00';

async function lerBanco(tabela, qs) {
  const s = await crachaDeTeste();
  const r = await fetch(`${URL_BASE}/rest/v1/${tabela}?${qs}`, { headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token } });
  const d = await r.json();
  if (!Array.isArray(d)) throw new Error(`a leitura de ${tabela} foi recusada: ` + JSON.stringify(d).slice(0, 200));
  return d;
}

let V = [];   // licitações Vencida reais (só leitura): o instrumento de mentira aponta para elas

// ───────────────────────────────────────────────────────────────────────────────────────────────
// O "servidor de mentira": os dois instrumentos, os itens e os empenhos de cada um, e as funções que a tela chama.
// ───────────────────────────────────────────────────────────────────────────────────────────────
function novoServidor({ veValores = true } = {}) {
  let seq = 0;
  const carimbo = () => `2026-11-30T15:00:${String(++seq % 60).padStart(2, '0')}.${String(100000 + seq)}+00:00`;
  const base = { esfera: 'municipal', prorrogavel: false, prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: null, fluxo_entrega: null, destino_cidade: null, destino_uf: null, destino_cep: null,
    responsavel_nome: null, observacao: null, criado_por_nome: 'Fulano', criado_em: STAMP0, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0, data_assinatura: null, vigencia_inicio: null };
  const S = {
    veValores, falharLeitura: false, falharSaldos: false,
    respostaDoProximoItem: null, respostaDoProximoEmpenho: null, respostaDoProximoCancelamento: null,
    /** o que roda quando uma resposta recusada é devolvida (para simular "outra pessoa empenhou antes") */
    aoRecusarEmpenho: null,
    avisosDoProximoEmpenho: [],
    instrumentos: [
      { ...base, id: ATA, licitacao_id: V[0].id, tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Órgão Alfa Teste', empresa: 'ACN', vigencia_fim: dia(200), situacao: 'em_vigor',
        aceita_adesao: true, limite_adesao_pct: 50, limite_adesoes_total_x: 2, historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado' }] },
      { ...base, id: CONTRATO, licitacao_id: V[1].id, tipo: 'contrato', numero: '45/2025', orgao_gerenciador: 'Órgão Beta Teste', empresa: 'Detech', vigencia_fim: dia(90), situacao: 'em_vigor',
        aceita_adesao: false, limite_adesao_pct: null, limite_adesoes_total_x: null, historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado' }] },
    ],
    itens: [], empenhos: [],
    chamadas: [],
  };
  const item = (instrumento, n, numero, descricao, unidade, qtd, valor, situacao = 'ativo') => ({
    id: iid(n), instrumento_id: instrumento, ordem: n > 10 ? 1 : n, numero, descricao, unidade, quantidade_registrada: qtd, valor_unitario: valor, situacao, observacao: null,
    criado_por_nome: 'Fulano', criado_em: STAMP0, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0,
  });
  S.itens = [
    item(ATA, 1, '1', 'Carreta reboque para UTV', 'un', 10, 12500),
    item(ATA, 2, '2', 'Kit de peças de reposição', 'cj', 5, 800),
    item(ATA, 3, '3', 'Cabo de aço 6 mm', 'm', 250.5, 12.5),
    item(ATA, 4, '4', 'Item retirado de teste', 'kg', 3, 90, 'retirado'),
    item(CONTRATO, 11, '1', 'Serviço de manutenção mensal', 'mês', 12, 3500),
  ];
  const precoDe = (itemId) => S.itens.find(i => i.id === itemId).valor_unitario;
  const emp = (n, instrumento, numero, forma, orgao, extra, linhas) => ({
    id: eid(n), instrumento_id: instrumento, numero_ne: numero, forma, orgao, data_emissao: null, recebida_em: dia(-5), prazo_dias: null, prazo_unidade: null, data_limite: null, local_entrega: null, observacao: null,
    situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado', itens: linhas.map(([i, q]) => `item ${i}: ${q}`) }],
    criado_por_nome: 'Fulano', criado_em: `2026-11-0${n}T12:00:00.000001+00:00`, atualizado_por_nome: 'Fulano', atualizado_em: STAMP0,
    linhas: linhas.map(([i, q], k) => ({ id: lid(n * 10 + k), empenho_id: eid(n), item_id: iid(i), quantidade: q, valor_unitario: precoDe(iid(i)) })),
    ...extra,
  });
  S.empenhos = [
    emp(3, ATA, '2026NE000103', 'adesao', 'Órgão Carona', { recebida_em: dia(-1), data_limite: dia(30) }, [[1, 6]]),
    emp(2, ATA, '2026NE000102', 'participante', 'Prefeitura de Teste', { recebida_em: dia(-8), data_limite: dia(-2) }, [[1, 3]]),
    emp(1, ATA, '2026NE000101', 'gerenciador', null, { data_emissao: dia(-6), recebida_em: dia(-5), prazo_dias: 15, prazo_unidade: 'corridos', data_limite: dia(10), local_entrega: 'Florianópolis/SC' }, [[1, 4], [3, 100.25]]),
    emp(4, ATA, '2026NE000104', 'gerenciador', null, { recebida_em: dia(-20), data_limite: dia(-5), situacao: 'cancelado', motivo_cancelamento: 'Empenho emitido em duplicidade pelo órgão', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP0, por: 'Fulano', acao: 'criado', itens: ['item 2: 5'] }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelado', motivo: 'Empenho emitido em duplicidade pelo órgão' }] }, [[2, 5]]),
    emp(5, CONTRATO, '2026NE000201', null, null, { recebida_em: dia(-10), data_limite: dia(20) }, [[11, 2]]),
  ];

  const semPreco = (x) => { if (S.veValores) return x; const { valor_unitario, ...resto } = x; return resto; };
  const anotar = (instrumentoId, texto, acao) => { const i = S.instrumentos.find(x => x.id === instrumentoId); i.historico = [...(i.historico || []), { em: carimbo(), por: 'ZZTESTE', acao, texto }]; };

  S.detalheDe = (id) => ({
    ve_valores: S.veValores,
    itens: S.itens.filter(i => i.instrumento_id === id).sort((a, b) => a.ordem - b.ordem).map(semPreco),
    empenhos: S.empenhos.filter(e => e.instrumento_id === id).map(e => ({ ...e, linhas: e.linhas.map(semPreco) })),
  });
  // a mesma conta da função `licitacao_instrumentos_saldos` (só os itens ativos)
  S.saldos = () => S.instrumentos.map(ins => {
    const its = S.itens.filter(i => i.instrumento_id === ins.id && i.situacao === 'ativo');
    if (!its.length) return null;
    const ativos = S.empenhos.filter(e => e.instrumento_id === ins.id && e.situacao === 'ativo');
    let registrada = 0, empenhada = 0, adesao = 0, esgotados = 0;
    for (const i of its) {
      let gasta = 0, ade = 0;
      for (const e of ativos) for (const l of e.linhas) if (l.item_id === i.id) { if (e.forma === 'adesao') ade += l.quantidade; else gasta += l.quantidade; }
      registrada += i.quantidade_registrada; empenhada += gasta; adesao += ade; if (gasta >= i.quantidade_registrada) esgotados++;
    }
    return { instrumento_id: ins.id, itens: its.length, esgotados, unidades: new Set(its.map(i => i.unidade.trim().toLowerCase())).size, registrada, empenhada, adesao, empenhos: ativos.length };
  }).filter(Boolean);

  const erro500 = { status: 500, body: { code: 'XX000', message: 'falha simulada da leitura', details: null, hint: null } };

  /** As leituras: os instrumentos (REST, como no teste_contratos.cjs) e as duas funções que só leem. */
  S.simular = (url, r) => {
    if (/\/rest\/v1\/rpc\/licitacao_instrumento_detalhe/.test(url)) {
      if (S.falharLeitura) return erro500;
      return { body: S.detalheDe((JSON.parse(r.postData() || '{}')).p_id) };
    }
    if (/\/rest\/v1\/rpc\/licitacao_instrumentos_saldos/.test(url)) return S.falharSaldos ? erro500 : { body: S.saldos() };
    const unico = /pgrst\.object/.test(r.headers().accept || '');
    if (/\/rest\/v1\/licitacao_instrumentos_valores\?/.test(url)) {
      const m = /[?&]instrumento_id=eq\.([0-9a-f-]{36})/i.exec(url);
      const v = { [ATA]: 1000000.5, [CONTRATO]: 42000 };
      if (m) return v[m[1]] !== undefined ? { body: { valor_global: v[m[1]] } } : { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } };
      return { body: Object.entries(v).map(([instrumento_id, valor_global]) => ({ instrumento_id, valor_global })) };
    }
    if (/\/rest\/v1\/licitacao_instrumentos\?/.test(url)) {
      const m = /[?&]id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (m) { const x = S.instrumentos.find(i => i.id === m[1]); return x ? { body: unico ? x : [x] } : unico ? { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } } : { body: [] }; }
      const l = /[?&]licitacao_id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (l) return { body: S.instrumentos.filter(i => i.licitacao_id === l[1]) };
      return { body: S.instrumentos };
    }
    return null;
  };

  /** As gravações: o que a tela manda é guardado em `S.chamadas` e muda o que o servidor de mentira devolve na próxima leitura. */
  S.escrita = (url, metodo, corpo) => {
    if (/\/rest\/v1\/rpc\/licitacao_itens_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'itens', corpo: c });
      if (S.respostaDoProximoItem) { const r = S.respostaDoProximoItem; S.respostaDoProximoItem = null; return { body: r }; }
      let novos = 0, alterados = 0, retirados = 0, reativados = 0; const textos = [];
      for (const p of c.p_itens) {
        if (p.id) {
          const x = S.itens.find(i => i.id === p.id);
          const antes = x.situacao;
          Object.assign(x, { numero: p.numero, descricao: p.descricao, unidade: p.unidade, quantidade_registrada: Number(p.quantidade_registrada), observacao: p.observacao || null, situacao: p.situacao, atualizado_em: carimbo() });
          if ('valor_unitario' in p) x.valor_unitario = p.valor_unitario === '' ? null : Number(p.valor_unitario);
          if (antes === 'ativo' && p.situacao === 'retirado') retirados++; else if (antes === 'retirado' && p.situacao === 'ativo') reativados++; else alterados++;
          textos.push(`item ${p.numero || x.ordem} alterado`);
        } else {
          const ordem = Math.max(0, ...S.itens.filter(i => i.instrumento_id === c.p_instrumento_id).map(i => i.ordem)) + 1;
          const n = 50 + S.itens.length;
          const novo = { id: iid(n), instrumento_id: c.p_instrumento_id, ordem, numero: p.numero || null, descricao: p.descricao, unidade: p.unidade, quantidade_registrada: Number(p.quantidade_registrada), situacao: p.situacao || 'ativo', observacao: p.observacao || null,
            criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo() };
          if ('valor_unitario' in p) novo.valor_unitario = p.valor_unitario === '' ? null : Number(p.valor_unitario);
          else novo.valor_unitario = null;
          S.itens.push(novo); novos++; textos.push(`item ${novo.numero || ordem} adicionado`);
        }
      }
      anotar(c.p_instrumento_id, `alterou os itens: ${textos.join('; ')}`, 'itens');
      return { body: { ok: true, novos, alterados, retirados, reativados } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_empenho_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'empenho', corpo: c });
      if (S.respostaDoProximoEmpenho) {
        const r = S.respostaDoProximoEmpenho; S.respostaDoProximoEmpenho = null;
        if (S.aoRecusarEmpenho) { const f = S.aoRecusarEmpenho; S.aoRecusarEmpenho = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const n = 90 + S.empenhos.length;
        const novo = {
          id: eid(n), instrumento_id: d.instrumento_id, numero_ne: d.numero_ne, forma: d.forma || null, orgao: d.orgao || null, data_emissao: d.data_emissao || null, recebida_em: d.recebida_em || null,
          prazo_dias: d.prazo_dias ? Number(d.prazo_dias) : null, prazo_unidade: d.prazo_dias ? d.prazo_unidade : null, data_limite: d.data_limite || null, local_entrega: d.local_entrega || null, observacao: d.observacao || null,
          situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [{ em: carimbo(), por: 'ZZTESTE', acao: 'criado', itens: d.itens.map(x => `item ${x.item_id.slice(-3)}: ${x.quantidade}`) }],
          criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo(),
          linhas: d.itens.map((x, k) => ({ id: lid(n * 10 + k), empenho_id: eid(n), item_id: x.item_id, quantidade: Number(x.quantidade), valor_unitario: precoDe(x.item_id) })),
        };
        S.empenhos.unshift(novo);
        anotar(d.instrumento_id, `registrou o empenho ${d.numero_ne} (${d.itens.length} ${d.itens.length === 1 ? 'item' : 'itens'})`, 'empenho_registrado');
        const avisos = S.avisosDoProximoEmpenho; S.avisosDoProximoEmpenho = [];
        return { body: { ok: true, id: novo.id, atualizado_em: novo.atualizado_em, avisos } };
      }
      const x = S.empenhos.find(e => e.id === c.p_id);
      Object.assign(x, { numero_ne: d.numero_ne, data_emissao: d.data_emissao || null, recebida_em: d.recebida_em || null, data_limite: d.data_limite || null, local_entrega: d.local_entrega || null, observacao: d.observacao || null, atualizado_em: carimbo() });
      anotar(x.instrumento_id, `alterou o empenho ${x.numero_ne}: dados`, 'empenho_alterado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em, avisos: [] } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_empenho_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar', corpo: c });
      if (S.respostaDoProximoCancelamento) { const r = S.respostaDoProximoCancelamento; S.respostaDoProximoCancelamento = null; return { body: r }; }
      const x = S.empenhos.find(e => e.id === c.p_id);
      Object.assign(x, { situacao: 'cancelado', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      x.historico = [...x.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelado', motivo: c.p_motivo }];
      anotar(x.instrumento_id, `cancelou o empenho ${x.numero_ne} (${c.p_motivo}); o saldo voltou para a ata`, 'empenho_cancelado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em } };
    }
    return null;
  };
  return S;
}

async function cenario(nome, opcoes, fn) {
  if (ONLY && !ONLY.test(nome)) return;
  console.log(`\n=== ${nome}`);
  let ctx;
  try { ctx = await abrir(opcoes); await fn(ctx); }
  catch (e) { confere(`${nome}: terminou sem erro inesperado`, false, (e && e.stack) || String(e)); }
  finally {
    if (ctx) {
      confere(`${nome}: sem exceção de JavaScript na página`, ctx.falhasDePagina.length === 0, ctx.falhasDePagina.join(' | '));
      await ctx.browser.close();
    }
  }
}

// o que o sistema grava sozinho ao abrir como Admin (encerrar o "Ver como") não conta: o que importa é o que o TESTE provocou
const gravadas = (gravacoes) => gravacoes.filter(g => !/\/rpc\/ver_como_/.test(g.url));
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const hash = (page) => page.evaluate(() => location.hash);
const abrirLink = async (page, h) => { await page.goto(BASE + h, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); };
const esperarPainel = async (page) => { await page.waitForFunction(() => { const p = document.querySelector('.acn-ct-painel'); return !!p && !p.innerText.includes('Carregando'); }, { timeout: 40000 }); await espera(500); };
const abrirPagina = async (page, id = ATA) => { await abrirLink(page, `#/licitacoes/contrato/${id}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page); };
const clicarAbaDeDentro = (page, rotulo) => page.evaluate((r) => { const l = document.querySelector('.acn-ct-pagina [role="tablist"]'); const b = [...l.querySelectorAll('[role="tab"]')].find(x => ((x.querySelector('span') || x).innerText || '').trim() === r); if (!b) throw new Error('aba de dentro não achada ' + r); b.click(); }, rotulo);
const abasDeDentro = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-ct-pagina [role="tab"]')].map(b => ({ r: ((b.querySelector('span') || b).innerText || '').trim(), c: b.querySelector('em') ? b.querySelector('em').innerText.trim() : null, ativa: b.getAttribute('aria-selected') === 'true' })));
const clicarBotao = (page, texto, dentro = 'body') => page.evaluate((t, d) => { const raiz = document.querySelector(d) || document.body; const b = [...raiz.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t && !x.disabled); if (!b) throw new Error('botão não achado: ' + t + ' em ' + d); b.click(); }, texto, dentro);
const botoes = (page, dentro) => page.evaluate((d) => [...(document.querySelector(d) || document.body).querySelectorAll('button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), off: b.disabled })), dentro);
// (o cabeçalho de tabela e o rótulo do KPI saem em MAIÚSCULA pelo estilo da página: o teste lê o texto escrito no código, com `textContent`, que não sofre o `text-transform`)
const kpis = (page) => page.evaluate(() => { const n = (t) => String(t || '').replace(/\s+/g, ' ').trim(); return [...document.querySelectorAll('.acn-ct-painel .acn-kpi')].map(k => ({ rot: n(k.querySelector('.rot').textContent), val: n(k.querySelector('.val').innerText), sub: n((k.querySelector('.sub') || {}).innerText || '') })); });
const linhasDaTabela = (page, primeiroCabecalho, dentro = '.acn-ct-painel') => page.evaluate((c, d) => {
  const raiz = document.querySelector(d); if (!raiz) return null;
  const t = [...raiz.querySelectorAll('table')].find(x => x.querySelector('th') && x.querySelector('th').textContent.trim() === c);
  if (!t) return null;
  return [...t.querySelectorAll('tbody tr')].map(tr => ({ cls: tr.className, celulas: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()) }));
}, primeiroCabecalho, dentro);
const cabecalhos = (page, primeiroCabecalho, dentro = '.acn-ct-painel') => page.evaluate((c, d) => { const raiz = document.querySelector(d); const t = [...raiz.querySelectorAll('table')].find(x => x.querySelector('th') && x.querySelector('th').textContent.trim() === c); return t ? [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()) : null; }, primeiroCabecalho, dentro);
const chips = (page, grupo, dentro = '.acn-ct-painel') => page.evaluate((g, d) => { const el = [...document.querySelector(d).querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === g); return el ? [...el.querySelectorAll('button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), on: b.getAttribute('aria-pressed') === 'true' })) : null; }, grupo, dentro);
const foto = (page, nome) => page.screenshot({ path: `${FOTOS}/l3a_${nome}.png` });
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-avisos .acn-aviso')].map(a => a.innerText.replace(/\s+/g, ' ').trim()));
const faixasVermelhas = (page, dentro = 'body') => page.evaluate((d) => [...document.querySelector(d).querySelectorAll('.acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), dentro);
const esperarSumir = (page, seletor, ms = 20000) => page.waitForFunction((s) => !document.querySelector(s), { timeout: ms }, seletor);
const esperarTexto = (page, seletor, texto, ms = 20000) => page.waitForFunction((s, t) => { const e = document.querySelector(s); return !!e && e.innerText.replace(/\s+/g, ' ').includes(t); }, { timeout: ms }, seletor, texto);

/** Marca o controle do campo (achado pelo rótulo exato) e devolve o seletor dele. */
let marcas = 0;
const campo = async (page, rotulo, dentro = '[role=dialog]') => {
  const nome = 'c' + (++marcas);
  const ok = await page.evaluate((r, n, d) => {
    const raiz = document.querySelector(d); if (!raiz) return false;
    const l = [...raiz.querySelectorAll('label')].find(x => x.textContent.replace(/\s+/g, ' ').trim() === r);
    const el = l && l.htmlFor && document.getElementById(l.htmlFor);
    if (!el) return false; el.setAttribute('data-t', n); return true;
  }, rotulo, nome, dentro);
  if (!ok) throw new Error(`campo não achado: ${rotulo} em ${dentro}`);
  return `[data-t="${nome}"]`;
};
// Limpa o campo como o React o vê (o gravador nativo + o evento `input`). O "triplo clique + Backspace" NÃO serve aqui: no Chrome sem tela ele só põe o cursor e o texto antigo fica (foi o que deu "24" no lugar de "2").
const limpar = (page, seletor) => page.$eval(seletor, (el) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, '');
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const digitar = async (page, rotulo, texto, dentro) => { const s = await campo(page, rotulo, dentro); await limpar(page, s); if (texto) await page.type(s, texto); return s; };
const escolher = async (page, rotulo, valor, dentro) => { const s = await campo(page, rotulo, dentro); await page.select(s, valor); return s; };
const valorDe = async (page, rotulo, dentro) => { const s = await campo(page, rotulo, dentro); return page.$eval(s, el => el.value); };
const colar = async (page, seletor, texto) => {
  await page.$eval(seletor, (el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, texto);
};
const quantidadeDoItem = async (page, n, texto, dentro = '[role=dialog]') => {
  const s = `${dentro} input[aria-label="Quantidade do item ${n}"]`;
  await limpar(page, s); if (texto) await page.type(s, texto);
};
// a pergunta (pedirTexto) põe o foco e seleciona o campo um instante DEPOIS de aparecer; digitar antes disso perdia as primeiras letras (a mão de gente não é tão rápida)
const esperarPergunta = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(400); };
const abrirEmpenho = (page) => clicarBotao(page, 'Registrar empenho', '.acn-ct-painel');
const DIALOGO_EMPENHO = '[role=dialog][aria-label="Registrar empenho"]';
const chamadas = (S, funcao) => S.chamadas.filter(c => c.funcao === funcao);

(async () => {
  V = await lerBanco('licitacoes', 'select=id,numero,nome_projeto,status&status=eq.Vencida&order=atualizado_em.desc&limit=5');
  if (V.length < 2) throw new Error('o teste precisa de pelo menos 2 licitações Vencida no banco (só para o instrumento de mentira apontar para elas)');
  console.log(`licitações Vencida lidas: ${V.length}`);

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S1 Itens e saldo: números, tabela, contas por item, filtros e busca', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const abas = await abasDeDentro(page);
      confere('as abas de dentro mostram as contagens (3 empenhos ativos e 3 itens na lista) e "Empenhos e entregas" abre ativa', abas[0].r === 'Empenhos e entregas' && abas[0].c === '3' && abas[0].ativa && abas[1].r === 'Itens e saldo' && abas[1].c === '3' && !abas[2].c, JSON.stringify(abas));
      const cabecalho = await page.evaluate(() => { const d = [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ')); return { saldo: d.find(t => t.startsWith('Saldo dos itens')), selo: [...document.querySelectorAll('.acn-ct-selos')].map(x => x.innerText.replace(/\s+/g, ' ')).join('|') }; });
      confere('o alto da página diz o saldo dos itens ("3 itens · 0 esgotados · 3 empenhos") e não marca "Saldo esgotado"', /3 itens · 0 esgotados · 3 empenhos/.test(cabecalho.saldo || '') && !/Saldo esgotado/.test(cabecalho.selo), JSON.stringify(cabecalho));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const k = await kpis(page);
      confere('KPIs: 3 itens (1 retirado), 0 esgotados, 3 empenhos ativos e o valor registrado (só quem vê valores)', k.length === 4 && k[0].val === '3' && /1 retirado da lista/.test(k[0].sub) && k[1].val === '0' && /de 3 itens/.test(k[1].sub) && k[2].rot === 'Empenhos ativos' && k[2].val === '3' && /132\.131,25/.test(k[3].val), JSON.stringify(k));
      const cab = await cabecalhos(page, 'Nº');
      confere('as colunas: registrada, empenhada, saldo, a conta da adesão e o valor unitário (a ata tem adesão)', JSON.stringify(cab) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Registrada', 'Empenhada', 'Saldo', 'Adesão', 'Valor unit.', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Nº');
      confere('a tabela padrão mostra os 3 itens da lista (o retirado fica de fora)', l.length === 3, JSON.stringify(l));
      const c = l.map(x => x.celulas);
      confere('item 1: registrada 10, empenhada 7 (a adesão de 6 NÃO entra), saldo 3 e a adesão à parte', c[0][3] === '10' && c[0][4] === '7' && c[0][5] === '3' && c[0][6] === '6' && /R\$ ?12\.500,00/.test(c[0][7]) && c[0][8] === 'Na lista', JSON.stringify(c[0]));
      confere('item 2: o empenho cancelado devolve o saldo (empenhada 0, saldo 5)', c[1][3] === '5' && c[1][4] === '0' && c[1][5] === '5' && c[1][6] === '—', JSON.stringify(c[1]));
      confere('item 3: quantidade com casas decimais ("250,5" − "100,25" = "150,25")', c[2][2] === 'm' && c[2][3] === '250,5' && c[2][4] === '100,25' && c[2][5] === '150,25', JSON.stringify(c[2]));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar" tem Na lista 3, Retirados 1 e Todos 4', m && /Na lista\s*3/.test(m[0].t) && m[0].on && /Retirados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Retirados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('"Retirados" mostra só o item 4, apagado, com o selo "Retirado" e sem selo de esgotado', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[8] === 'Retirado' && !/Esgotado/.test(l[0].celulas[5]), JSON.stringify(l));
      await foto(page, 'itens_retirados');
      await clicarBotao(page, 'Todos 4'); await espera(300);
      confere('"Todos" mostra os 4', (await linhasDaTabela(page, 'Nº')).length === 4);
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', 'CABO DE ACO'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('a busca ignora acento e maiúscula ("CABO DE ACO" acha "Cabo de aço 6 mm") e o contador diz "1 item de 4"', l.length === 1 && /Cabo de aço/.test(l[0].celulas[1]) && /1 item de 4/.test(await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText)), JSON.stringify(l));
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', ' zzz'); await espera(300);
      confere('busca sem resultado diz "Nenhum item com os filtros de agora."', /Nenhum item com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('"Limpar filtros" volta à lista com os 3 itens', l && l.length === 3);
      const bs = await botoes(page, '.acn-ct-painel');
      confere('quem pode editar vê "Colar lista de itens", "Adicionar item" e "Editar" em cada linha', bs.some(b => b.t === 'Colar lista de itens') && bs.some(b => b.t === 'Adicionar item') && bs.filter(b => b.t === 'Editar').length === 3, JSON.stringify(bs.map(b => b.t)));
      await foto(page, 'itens');
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S2 Empenhos: resumo, adesão com conta própria, lista, origem, filtros e busca', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const esperadoValor = 51253.13 + 37500 + 75000;   // E1: 4 × 12.500 + 100,25 × 12,50; E2: 3 × 12.500; E3: 6 × 12.500 (cancelado fora)
      confere('KPIs: 3 empenhos ativos (1 cancelado, 1 de adesão), o próximo prazo e o valor dos ativos', k.length === 3 && k[0].val === '3' && /1 cancelado · 1 de adesão/.test(k[0].sub) && k[1].val === br(dia(10)) && new RegExp(`2026NE000101 · em 10 dias`).test(k[1].sub) && /163\.753,13/.test(k[2].val), JSON.stringify({ k, esperadoValor }));
      const adesao = await page.evaluate(() => { const h = [...document.querySelectorAll('.acn-ct-painel h3')].find(x => /Adesões/.test(x.innerText)); const card = h && h.closest('.acn-ct-cartao'); return { achou: !!h, texto: card ? card.innerText.replace(/\s+/g, ' ') : '' }; });
      confere('o painel "Adesões (carona): conta própria" explica que a adesão não gasta o saldo e mostra os limites da ata (50% por órgão, 2 vezes no total)', adesao.achou && /não gasta o saldo da ata/.test(adesao.texto) && /50% do registrado/.test(adesao.texto) && /2 vezes o registrado/.test(adesao.texto) && /ninguém é barrado/.test(adesao.texto), adesao.texto);
      const la = await linhasDaTabela(page, 'Nº');
      confere('a adesão do item 1: 6 de 20 no total (dentro) e "Órgão Carona: 6 de 5" acima do limite por órgão, linha em alerta e selo "acima"', la && la.length === 1 && la[0].celulas[4].startsWith('6') && !/acima do limite/.test(la[0].celulas[4]) && la[0].celulas[5] === '20' && /Órgão Carona: 6 de 5/.test(la[0].celulas[6]) && /acima/.test(la[0].celulas[6]) && /alerta/.test(la[0].cls), JSON.stringify(la));
      confere('a ata aceita adesão: não há aviso vermelho de "NÃO aceita adesão"', !(await faixasVermelhas(page, '.acn-ct-painel')).some(t => /NÃO aceita adesão/.test(t)));
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('as colunas da lista (na ata: "Origem"; o valor só para quem vê valores)', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Origem', 'Itens', 'Recebido em', 'Data limite', 'Valor', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Empenho (NE)');
      const porNe = (ne) => (l || []).find(x => x.celulas[0].startsWith(ne));
      confere('a lista padrão tem os 3 empenhos ativos (o cancelado fica de fora)', l.length === 3 && !porNe('2026NE000104'), JSON.stringify(l));
      const e1 = porNe('2026NE000101'), e2 = porNe('2026NE000102'), e3 = porNe('2026NE000103');
      confere('NE 101 (gerenciador): emitido em, origem, itens, recebido, data limite com a distância, valor e "Abrir"', e1 && e1.celulas[0] === `2026NE000101 emitido em ${br(dia(-6))}` && e1.celulas[1] === 'Gerenciador' && e1.celulas[2] === '1: 4 un · 3: 100,25 m' && e1.celulas[3] === br(dia(-5)) && e1.celulas[4] === `${br(dia(10))} em 10 dias` && /R\$ ?51\.253,13/.test(e1.celulas[5]) && e1.celulas[6] === 'Ativo' && e1.celulas[7] === 'Abrir', JSON.stringify(e1));
      confere('NE 102 (participante): a origem diz o órgão e a data limite que já passou diz "há 2 dias"', e2 && e2.celulas[1] === 'Participante · Prefeitura de Teste' && e2.celulas[4] === `${br(dia(-2))} há 2 dias`, JSON.stringify(e2));
      confere('NE 103 (adesão): a origem diz "Adesão · Órgão Carona"', e3 && e3.celulas[1] === 'Adesão · Órgão Carona' && e3.celulas[2] === '1: 6 un', JSON.stringify(e3));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar": Ativos 3, Cancelados 1, Todos 4', m && /Ativos\s*3/.test(m[0].t) && m[0].on && /Cancelados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Cancelados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Cancelados" mostra só o 104, apagado, com o selo "Cancelado", o botão "Ver" e SEM a distância da data limite', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[6] === 'Cancelado' && l[0].celulas[7] === 'Ver' && l[0].celulas[4] === br(dia(-5)), JSON.stringify(l));
      await clicarBotao(page, 'Todos 4'); await espera(300);
      confere('"Todos" mostra os 4', (await linhasDaTabela(page, 'Empenho (NE)')).length === 4);
      const o = await chips(page, 'Origem');
      confere('os chips de origem existem só na ata e contam por forma (gerenciador 2, participante 1, adesão 1)', o && /Todas/.test(o[0].t) && /Do órgão gerenciador\s*2/.test(o[1].t) && /De órgão participante\s*1/.test(o[2].t) && /De adesão \(carona\)\s*1/.test(o[3].t), JSON.stringify(o));
      await clicarBotao(page, 'De adesão (carona) 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('filtrar a origem "adesão" deixa só o 103', l.length === 1 && l[0].celulas[0].startsWith('2026NE000103'), JSON.stringify(l));
      await clicarBotao(page, 'Todas'); await espera(200);
      await clicarBotao(page, 'Ativos 3'); await espera(300);
      await page.type('.acn-ct-painel .acn-ct-filtros .acn-ct-busca', 'prefeitura'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a busca acha pelo órgão ("prefeitura" → 102)', !!l && l.length === 1 && l[0].celulas[0].startsWith('2026NE000102'), JSON.stringify(l));
      const BUSCA = '.acn-ct-painel .acn-ct-filtros .acn-ct-busca';
      await page.$eval(BUSCA, (el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.type(BUSCA, 'cabo aco'); await espera(400);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a busca acha pelo ITEM que o empenho pede ("cabo aco" → 101)', !!l && l.length === 1 && l[0].celulas[0].startsWith('2026NE000101'), JSON.stringify({ busca: await page.$eval(BUSCA, e => e.value), l, painel: l ? '' : (await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' ').slice(0, 300))) }));
      await foto(page, 'empenhos');
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.avisosDoProximoEmpenho = [{ codigo: 'fora_da_vigencia', texto: 'A data de recebimento do empenho está fora da vigência da ata.' }];
    await cenario('S3 Registrar empenho: saldo ao vivo, o que a tela recusa, o que vai ao banco, os avisos e o saldo novo', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(400);
      const d0 = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]');
        const lab = [...d.querySelectorAll('label')].map(l => l.textContent.replace(/\s+/g, ' ').trim());
        const th = [...d.querySelectorAll('thead th')].map(t => t.textContent.trim());
        const linhas = [...d.querySelectorAll('tbody tr')].map(tr => [...tr.children].map((td, i) => i === 5 ? (td.querySelector('input') || {}).value : td.innerText.replace(/\s+/g, ' ').trim()));
        const semLabel = [...d.querySelectorAll('input:not([type=checkbox]),select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]'))).length;
        return { foco: document.activeElement === d, lab, th, linhas, semLabel };
      });
      confere('o diálogo abre com o foco nele, todo campo com rótulo e os campos da ata (inclui "Forma *")', d0.foco && d0.semLabel === 0 && d0.lab.includes('Número do empenho (NE) *') && d0.lab.includes('Forma *') && d0.lab.includes('Dia em que recebemos o empenho') && d0.lab.includes('Data limite de entrega'), JSON.stringify(d0.lab) + ' foco=' + d0.foco + ' semLabel=' + d0.semLabel);
      confere('o diálogo traz o dia de hoje como o dia em que recebemos o empenho', (await valorDe(page, 'Dia em que recebemos o empenho')) === dia(0));
      confere('a tabela do diálogo lista os 3 itens da lista (o retirado não) com o saldo de agora (3, 5 e 150,25)', d0.th[0] === 'Nº' && d0.linhas.length === 3 && d0.linhas[0][4] === '3' && d0.linhas[1][4] === '5' && d0.linhas[2][4] === '150,25', JSON.stringify(d0));
      await foto(page, 'empenho_novo');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      let f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem o número do empenho, a tela avisa e NÃO chama o banco', f.some(t => /O número do empenho \(NE\) é obrigatório\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      await digitar(page, 'Número do empenho (NE) *', '2026NE000105');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem a forma, a tela pede a forma', f.some(t => /Diga a forma do empenho/.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      await escolher(page, 'Forma *', 'gerenciador');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      f = await faixasVermelhas(page, '[role=dialog]');
      confere('sem nenhum item, a tela pede ao menos um item', f.some(t => /Escolha ao menos um item/.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      // o saldo ao vivo: 4 do item 1 passa do saldo (3)
      await quantidadeDoItem(page, 1, '4'); await espera(300);
      const vivo = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { cls: tr.className, sobra: tr.children[6].innerText.replace(/\s+/g, ' ').trim(), invalido: tr.querySelector('input').getAttribute('aria-invalid'), faixa: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) }; });
      confere('pedir 4 de um item com saldo 3: a linha fica em alerta, diz "faltam 1" e a faixa vermelha diz o saldo (a conta do banco)', /alerta/.test(vivo.cls) && vivo.sobra === 'faltam 1' && vivo.invalido === 'true' && vivo.faixa.some(t => /Passou do saldo da ata\. Item 1 \(Carreta reboque para UTV\): você pede 4 un e o saldo é 3 un\./.test(t)), JSON.stringify(vivo));
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(400);
      confere('gravar assim é recusado na tela (nada vai ao banco)', gravadas(gravacoes).length === 0 && chamadas(S, 'empenho').length === 0);
      // corrige: 2 do item 1 e 50,5 do item 3
      await quantidadeDoItem(page, 1, '2'); await quantidadeDoItem(page, 3, '50,5'); await espera(300);
      const ok = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const trs = [...d.querySelectorAll('tbody tr')]; return { sobra1: trs[0].children[6].innerText.trim(), sobra3: trs[2].children[6].innerText.trim(), marca: d.querySelector('.acn-ct-marca').innerText.trim(), valor: [...d.querySelectorAll('p.acn-ajuda')].map(p => p.innerText.replace(/\s+/g, ' ')).find(t => /Valor deste empenho/.test(t)), alertas: trs.filter(t => /alerta/.test(t.className)).length }; });
      confere('com 2 e 50,5 o saldo que sobra é 1 e 99,75; "Só os que estou empenhando (2)" e o valor do empenho (2 × 12.500 + 50,5 × 12,50)', ok.sobra1 === '1' && ok.sobra3 === '99,75' && /\(2\)/.test(ok.marca) && /25\.631,25/.test(ok.valor || '') && ok.alertas === 0, JSON.stringify(ok));
      // o prazo sugere a data limite, que só vale se a pessoa a aceitar
      await digitar(page, 'Prazo de entrega (dias)', '10'); await espera(300);
      const sug = await page.evaluate(() => { const b = [...document.querySelectorAll('[role=dialog] .acn-ct-sugestao button')].find(x => x.innerText.trim() === 'Usar essa data'); return { achou: !!b, texto: (document.querySelector('[role=dialog] .acn-ct-sugestao') || {}).innerText || '' }; });
      confere('com o prazo digitado a tela SUGERE a data limite (dia de hoje + 10) e não a preenche sozinha', sug.achou && sug.texto.includes(br(dia(10))) && (await valorDe(page, 'Data limite de entrega')) === '', JSON.stringify(sug));
      await clicarBotao(page, 'Usar essa data', '[role=dialog]'); await espera(200);
      confere('"Usar essa data" preenche a data limite', (await valorDe(page, 'Data limite de entrega')) === dia(10));
      await digitar(page, 'Observação', 'conferido no teste');
      await foto(page, 'empenho_preenchido');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, '[role=dialog][aria-label="Registrar empenho"]'); await espera(300);
      const ts = await toasts(page);
      confere('o aviso verde "Empenho registrado." aparece quando o banco confirma', ts.some(t => /Empenho registrado\./.test(t)), JSON.stringify(ts));
      const gr = gravadas(gravacoes).filter(g => /licitacao_empenho_gravar/.test(g.url));
      confere('UMA gravação, pela função do banco, e nenhuma outra', gr.length === 1 && gravadas(gravacoes).length === 1, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const c = JSON.parse(gr[0].corpo), p = c.p_dados;
      confere('o que vai ao banco: empenho novo (sem id e sem carimbo), a ata, o número, a forma, o dia, o prazo, a data limite e as quantidades com ponto decimal',
        c.p_id === null && c.p_atualizado_em === null && p.instrumento_id === ATA && p.numero_ne === '2026NE000105' && p.forma === 'gerenciador' && p.orgao === '' && p.recebida_em === dia(0) && p.prazo_dias === '10' && p.prazo_unidade === 'corridos'
          && p.data_limite === dia(10) && p.observacao === 'conferido no teste' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '2' }, { item_id: iid(3), quantidade: '50.5' }]), JSON.stringify(c));
      // o que a tela faz com a resposta: relê e mostra o empenho novo, o aviso em vermelho e o saldo novo
      await esperarTexto(page, '.acn-ct-painel', 'foi gravado, mas atenção');
      const aviso = await page.evaluate(() => { const f = [...document.querySelectorAll('.acn-ct-painel .acn-faixa.tom-erro')].find(x => /foi gravado, mas atenção/.test(x.innerText)); return f ? { texto: f.innerText.replace(/\s+/g, ' '), itens: [...f.querySelectorAll('li')].map(li => li.innerText.trim()), botao: [...f.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; });
      confere('o aviso do banco aparece em vermelho, com o número do empenho, e se dispensa com "Entendi"', aviso && /O empenho 2026NE000105 foi gravado, mas atenção/.test(aviso.texto) && aviso.itens.length === 1 && /fora da vigência da ata/.test(aviso.itens[0]) && aviso.botao.includes('Entendi'), JSON.stringify(aviso));
      await espera(500);
      const k = await kpis(page);
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('a lista releu: 4 empenhos ativos e o novo aparece (gerenciador, itens 1 e 3, data limite em 10 dias)', k[0].val === '4' && l.length === 4 && l.some(x => x.celulas[0].startsWith('2026NE000105') && x.celulas[2] === '1: 2 un · 3: 50,5 m' && x.celulas[4] === `${br(dia(10))} em 10 dias`), JSON.stringify({ k: k[0], l: l.map(x => x.celulas[0]) }));
      const abas = await abasDeDentro(page);
      confere('a contagem da aba "Empenhos e entregas" subiu para 4', abas[0].c === '4', JSON.stringify(abas));
      await clicarBotao(page, 'Entendi', '.acn-ct-painel'); await espera(300);
      confere('"Entendi" dispensa o aviso', !(await faixasVermelhas(page, '.acn-ct-painel')).some(t => /foi gravado, mas atenção/.test(t)));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('na aba "Itens e saldo" o saldo novo: item 1 empenhada 9 e saldo 1; item 3 empenhada 150,75 e saldo 99,75', itens[0][4] === '9' && itens[0][5] === '1' && itens[2][4] === '150,75' && itens[2][5] === '99,75', JSON.stringify(itens));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      const hist = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o Histórico da ata registra o empenho, sem números de dinheiro', /ZZTESTE registrou o empenho 2026NE000105 \(2 itens\)/.test(hist) && !/R\$/.test(hist), hist.slice(0, 300));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S4 Saldo velho: o banco recusa (LE030), diz o saldo de verdade e "Atualizar os saldos" relê sem perder o digitado', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000106');
      await escolher(page, 'Forma *', 'gerenciador');
      await quantidadeDoItem(page, 1, '3'); await espera(300);
      confere('com saldo 3 na tela, pedir 3 está liberado (sem alerta)', (await faixasVermelhas(page, '[role=dialog]')).length === 0);
      // enquanto a janela está aberta, "outra pessoa" empenhou 2 do item 1: o banco recusa e a tela velha não sabia
      S.respostaDoProximoEmpenho = { ok: false, codigo: 'LE030', erro: 'Passou do saldo da ata. Item 1 (Carreta reboque para UTV): você pede 3 un e o saldo é 1 un.', reler: false };
      S.aoRecusarEmpenho = () => { S.empenhos.unshift({ ...S.empenhos.find(e => e.id === eid(1)), id: eid(70), numero_ne: '2026NE000999', forma: 'gerenciador', orgao: null, situacao: 'ativo', linhas: [{ id: lid(700), empenho_id: eid(70), item_id: iid(1), quantidade: 2, valor_unitario: 12500 }] }); };
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(900);
      const r = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const f = [...d.querySelectorAll('.acn-faixa.tom-erro')][0]; return { aberto: !!d, texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('o banco recusou com o saldo de verdade: a mensagem dele aparece em vermelho, com "Atualizar os saldos" (e não "Fechar e ler de novo")', r.aberto && /você pede 3 un e o saldo é 1 un/.test(r.texto) && r.botoes.includes('Atualizar os saldos') && !r.botoes.includes('Fechar e ler de novo'), JSON.stringify(r));
      confere('a janela continua aberta com o que foi digitado', (await valorDe(page, 'Número do empenho (NE) *')) === '2026NE000106' && (await page.$eval(`${DIALOGO_EMPENHO} input[aria-label="Quantidade do item 1"]`, e => e.value)) === '3');
      await clicarBotao(page, 'Atualizar os saldos', '[role=dialog]'); await espera(1200);
      const depois = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { aberto: !!d, saldo: tr.children[4].innerText.trim(), qtd: tr.querySelector('input').value, sobra: tr.children[6].innerText.trim(), faixas: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
      confere('depois de "Atualizar os saldos": o saldo do item 1 virou 1, o "3" digitado continua e a tela já mostra "faltam 2"', depois.aberto && depois.saldo === '1' && depois.qtd === '3' && depois.sobra === 'faltam 2' && depois.faixas.some(t => /Passou do saldo da ata/.test(t)), JSON.stringify(depois));
      await foto(page, 'empenho_saldo_velho');
      await quantidadeDoItem(page, 1, '1'); await espera(300);
      confere('corrigindo para o saldo que sobra (1) a linha sai do alerta', (await page.evaluate(() => [...document.querySelectorAll('[role=dialog] tbody tr')].filter(t => /alerta/.test(t.className)).length)) === 0);
      confere('foi uma só tentativa de gravar (a segunda não aconteceu)', chamadas(S, 'empenho').length === 1);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    S.avisosDoProximoEmpenho = [
      { codigo: 'adesao_orgao', texto: 'Adesão acima do limite por órgão: o Item 1 passou de 5 un para "Órgão Carona".' },
      { codigo: 'adesao_total', texto: 'Adesões acima do limite total: o Item 1 passou de 20 un.' },
    ];
    await cenario('S5 Adesão (carona): não gasta o saldo, passar do limite só avisa e grava mesmo assim', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000107');
      await escolher(page, 'Forma *', 'adesao'); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('na adesão aparece o campo "Órgão que aderiu *" e o texto de que ela não gasta o saldo', lab.includes('Órgão que aderiu *') && /A adesão não gasta o saldo da ata/.test(await page.$eval('[role=dialog]', e => e.innerText)), JSON.stringify(lab));
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]'); await espera(300);
      confere('sem o órgão, a tela pede o órgão que aderiu', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Diga o órgão que aderiu à ata/.test(t)) && gravadas(gravacoes).length === 0);
      await digitar(page, 'Órgão que aderiu *', 'Órgão Carona');
      await quantidadeDoItem(page, 1, '50'); await espera(400);
      const v = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const tr = [...d.querySelectorAll('tbody tr')][0]; return { cabecalho: [...d.querySelectorAll('thead th')][6].textContent.trim(), celula: tr.children[6].innerText.trim(), cls: tr.className, faixas: [...d.querySelectorAll('.acn-faixa.tom-erro')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
      confere('pedir 50 numa adesão (o saldo é 3) NÃO é "passou do saldo": a coluna vira "Saldo", mostra 3 e a linha não fica em alerta', v.cabecalho === 'Saldo' && v.celula === '3' && !/alerta/.test(v.cls) && !v.faixas.some(t => /Passou do saldo/.test(t)), JSON.stringify(v));
      confere('a tela avisa em vermelho que passa do limite por órgão E do limite total, e que isto só avisa', v.faixas.some(t => /Adesão acima do limite por órgão: o Item 1 \(Carreta reboque para UTV\) soma 56 un para "Órgão Carona", e o limite é 50% de 10 = 5 un\./.test(t) && /Adesões acima do limite total: o Item 1 \(Carreta reboque para UTV\) soma 56 un, e o limite é 2 vezes 10 = 20 un\./.test(t) && /Isto só avisa: o empenho de adesão grava mesmo assim\./.test(t)), JSON.stringify(v.faixas));
      await foto(page, 'empenho_adesao');
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, DIALOGO_EMPENHO); await espera(300);
      const c = JSON.parse(chamadas(S, 'empenho')[0].corpo ? JSON.stringify(chamadas(S, 'empenho')[0].corpo) : '{}');
      confere('a adesão foi gravada mesmo passando dos limites: forma "adesao", o órgão e a quantidade', c.p_dados.forma === 'adesao' && c.p_dados.orgao === 'Órgão Carona' && JSON.stringify(c.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '50' }]), JSON.stringify(c));
      await esperarTexto(page, '.acn-ct-painel', 'foi gravado, mas atenção');
      const aviso = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-faixa.tom-erro li')].map(li => li.innerText.trim()));
      confere('os dois avisos do banco aparecem em vermelho', aviso.length === 2 && /limite por órgão/.test(aviso[0]) && /limite total/.test(aviso[1]), JSON.stringify(aviso));
      await espera(500);
      const la = await linhasDaTabela(page, 'Nº');
      confere('o painel da adesão relê: o item 1 soma 56 de 20 ("acima do limite")', la && la[0].celulas[4].startsWith('56') && /acima do limite/.test(la[0].celulas[4]), JSON.stringify(la));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('o saldo do item 1 NÃO mudou (continua 3): a adesão tem conta própria (adesões: 56)', itens[0][5] === '3' && itens[0][6] === '56', JSON.stringify(itens[0]));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S6 Cancelar o empenho (motivo de 5 letras ou mais), o saldo volta e o cancelado só se lê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // abre o empenho 101 (a linha com o botão "Abrir")
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000101')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101"]', { timeout: 20000 }); await espera(400);
      const d = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        return { qtds: [...dlg.querySelectorAll('tbody input')].map(i => i.value).filter(Boolean), rodape: [...dlg.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), historico: [...dlg.querySelectorAll('.acn-ct-historico li')].map(li => li.innerText.replace(/\s+/g, ' ')), legendas: [...dlg.querySelectorAll('legend')].map(l => l.innerText.trim()) };
      });
      confere('o empenho abre com o que está gravado (4 do item 1 e 100,25 do item 3), o histórico dele e os três botões do rodapé', JSON.stringify(d.qtds) === JSON.stringify(['4', '100,25']) && d.historico.length === 1 && JSON.stringify(d.rodape) === JSON.stringify(['Cancelar este empenho', 'Cancelar', 'Salvar alterações']), JSON.stringify(d));
      confere('os campos vêm preenchidos: número, forma, prazo e data limite', (await valorDe(page, 'Número do empenho (NE) *')) === '2026NE000101' && (await valorDe(page, 'Forma *')) === 'gerenciador' && (await valorDe(page, 'Prazo de entrega (dias)')) === '15' && (await valorDe(page, 'Data limite de entrega')) === dia(10));
      await foto(page, 'empenho_aberto');
      await clicarBotao(page, 'Cancelar este empenho', '[role=dialog]');
      await esperarPergunta(page);
      confere('a pergunta do cancelamento diz o número e que o saldo volta (e a linha continua guardada)', /Cancelar o empenho 2026NE000101\?/.test(await page.$eval('.acn-dialogo', e => e.getAttribute('aria-label'))) && /O saldo dele volta para a ata/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      const curto = await faixasVermelhas(page, '[role=dialog]');
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', curto.some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar').length === 0, JSON.stringify(curto));
      await clicarBotao(page, 'Cancelar este empenho', '[role=dialog]');
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Empenho emitido em duplicidade');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, '[role=dialog][aria-label="Empenho 2026NE000101"]'); await espera(300);
      const ch = chamadas(S, 'cancelar');
      confere('o que vai ao banco: o código do empenho, o motivo e o carimbo que a tela leu (a trava de quem mexeu antes)', ch.length === 1 && ch[0].corpo.p_id === eid(1) && ch[0].corpo.p_motivo === 'Empenho emitido em duplicidade' && ch[0].corpo.p_atualizado_em === STAMP0, JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_empenho_cancelar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o saldo voltou', (await toasts(page)).some(t => /Empenho 2026NE000101 cancelado: o saldo voltou para a ata\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(700);
      const k = await kpis(page);
      confere('a lista releu: 2 empenhos ativos e 2 cancelados', k[0].val === '2' && /2 cancelados/.test(k[0].sub), JSON.stringify(k[0]));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const itens = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('o saldo voltou: item 1 empenhada 3 e saldo 7; item 3 empenhada 0 e saldo 250,5', itens[0][4] === '3' && itens[0][5] === '7' && itens[2][4] === '0' && itens[2][5] === '250,5', JSON.stringify(itens));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await clicarBotao(page, 'Cancelados 2'); await espera(300);
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000101')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Ver').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101 · cancelado"]', { timeout: 20000 }); await espera(400);
      const ro = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        const controles = [...dlg.querySelectorAll('input,select,textarea')];
        return { todosTravados: controles.every(c => c.matches(':disabled')), n: controles.length, rodape: [...dlg.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), faixa: (dlg.querySelector('.acn-faixa.tom-erro') || {}).innerText || '', linhas: dlg.querySelectorAll('tbody tr').length };
      });
      confere('o empenho cancelado só se lê: todos os campos travados, só o botão "Fechar" e a faixa com o motivo e quem cancelou', ro.todosTravados && ro.n > 5 && JSON.stringify(ro.rodape) === JSON.stringify(['Fechar']) && /Empenho cancelado/.test(ro.faixa) && /por ZZTESTE/.test(ro.faixa) && /Motivo: Empenho emitido em duplicidade/.test(ro.faixa), JSON.stringify(ro));
      confere('e mostra só os itens que o empenho pedia (2), sem a lista da ata inteira', ro.linhas === 2, JSON.stringify(ro));
      await foto(page, 'empenho_cancelado');
      await clicarBotao(page, 'Fechar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('"Fechar" fecha sem perguntar e sem gravar', !(await page.$('[role=dialog]')) && gravadas(gravacoes).length === 1);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S7 Conflito: outra pessoa mexeu no empenho (LE003) → "Fechar e ler de novo"; o carimbo que vai é o da hora em que a janela abriu', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith('2026NE000102')); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000102"]', { timeout: 20000 }); await espera(300);
      await digitar(page, 'Observação', 'mudei isto');
      S.respostaDoProximoEmpenho = { ok: false, codigo: 'LE003', erro: 'Outra pessoa mexeu neste empenho depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(800);
      const c = chamadas(S, 'empenho')[0].corpo;
      confere('a correção envia o código do empenho e o carimbo que a tela leu, e o empenho não vai como novo', c.p_id === eid(2) && c.p_atualizado_em === STAMP0 && c.p_dados.numero_ne === '2026NE000102' && c.p_dados.observacao === 'mudei isto' && !('instrumento_id' in c.p_dados), JSON.stringify(c));
      const r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('a faixa vermelha traz a mensagem do banco e o botão "Fechar e ler de novo" (não o de atualizar saldos)', /Outra pessoa mexeu neste empenho/.test(r.texto) && r.botoes.includes('Fechar e ler de novo') && !r.botoes.includes('Atualizar os saldos'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', '[role=dialog]'); await espera(800);
      confere('"Fechar e ler de novo" fecha a janela e relê a página', !(await page.$('[role=dialog]')) && (await linhasDaTabela(page, 'Empenho (NE)')).length === 3);
      await foto(page, 'empenho_conflito');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S8 Colar a lista de itens da planilha: confere linha por linha antes de gravar', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(300);
      const ajuda = await page.$eval('[role=dialog]', e => e.innerText.replace(/\s+/g, ' '));
      confere('a janela explica a ordem das colunas (com o valor unitário opcional, para quem vê valores)', /Nº do item · Descrição · Unidade · Quantidade · Valor unitário \(opcional\)/.test(ajuda), ajuda.slice(0, 400));
      const texto = ['Item\tDescrição\tUn\tQtd\tValor unit.', '5\tMangueira hidráulica\tm\t12,5\t45,90', '6\tPneu aro 15\tun\t8\t', '7\tLinha sem quantidade\tun\t\t', '1\tCarreta reboque para UTV\tun\t10\t12.500,00', '8\tItem com letra\tun\tabc\t'].join('\n');
      await colar(page, '[role=dialog] textarea', texto); await espera(400);
      const prev = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); return { status: (d.querySelector('[role=status]') || {}).innerText || '', linhas: [...d.querySelectorAll('tbody tr')].map(tr => ({ cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()) })), botao: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.trim(), off: b.disabled })) }; });
      confere('a prévia diz "2 linhas prontas · 3 com problema (ficam de fora) · a linha de títulos foi pulada"', /2 linhas prontas · 3 com problema \(ficam de fora\) · a linha de títulos foi pulada/.test(prev.status), prev.status);
      confere('cada linha diz o que há de errado (sem quantidade, repetida da ata, quantidade que não é número) e as boas dizem "Pronta"', prev.linhas.length === 5 && prev.linhas[0].c[6] === 'Pronta' && prev.linhas[1].c[6] === 'Pronta' && /Falta a quantidade/.test(prev.linhas[2].c[6]) && /Já existe na ata um item com este número e esta descrição/.test(prev.linhas[3].c[6]) && /A quantidade "abc" não é um número válido/.test(prev.linhas[4].c[6]) && /alerta/.test(prev.linhas[2].cls), JSON.stringify(prev.linhas));
      confere('o botão diz "Adicionar 2 itens"', prev.botao.some(b => b.t === 'Adicionar 2 itens' && !b.off), JSON.stringify(prev.botao));
      await foto(page, 'colar');
      await clicarBotao(page, 'Adicionar 2 itens', '[role=dialog]');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const ch = chamadas(S, 'itens');
      confere('o que vai ao banco: a ata e SÓ as 2 linhas boas, com a quantidade e o valor com ponto decimal (a linha sem valor não leva o campo)',
        ch.length === 1 && ch[0].corpo.p_instrumento_id === ATA && JSON.stringify(ch[0].corpo.p_itens) === JSON.stringify([
          { numero: '5', descricao: 'Mangueira hidráulica', unidade: 'm', quantidade_registrada: '12.5', situacao: 'ativo', valor_unitario: '45.9' },
          { numero: '6', descricao: 'Pneu aro 15', unidade: 'un', quantidade_registrada: '8', situacao: 'ativo' },
        ]), JSON.stringify(ch));
      confere('o aviso verde diz "2 itens adicionados à lista."', (await toasts(page)).some(t => /2 itens adicionados à lista\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(800);
      const k = await kpis(page);
      const l = await linhasDaTabela(page, 'Nº');
      confere('a página releu: 5 itens na lista e os dois novos aparecem com saldo igual à quantidade registrada', k[0].val === '5' && l.length === 5 && l.some(x => x.celulas[1] === 'Mangueira hidráulica' && x.celulas[3] === '12,5' && x.celulas[5] === '12,5') && l.some(x => x.celulas[1] === 'Pneu aro 15' && x.celulas[5] === '8'), JSON.stringify({ k: k[0], l: l.map(x => x.celulas.slice(0, 6)) }));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      confere('o Histórico da ata diz que os itens mudaram', /ZZTESTE alterou os itens: item 5 adicionado; item 6 adicionado/.test(await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '))));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S9 Um item: cadastrar, corrigir sem baixar da quantidade já empenhada, a recusa do banco e o conflito', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do item tem número, unidade, quantidade, valor unitário (quem vê valores), descrição e observação — e nada de "Situação" no item novo', JSON.stringify(lab) === JSON.stringify(['Nº do item', 'Unidade', 'Quantidade registrada *', 'Valor unitário (R$)', 'Descrição *', 'Observação']), JSON.stringify(lab));
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('sem descrição a tela recusa', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Todo item precisa de descrição\./.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Descrição *', 'Cadeira de rodas');
      await digitar(page, 'Quantidade registrada *', 'abc');
      confere('letras digitadas na quantidade nem entram no campo (só número, ponto e vírgula)', (await valorDe(page, 'Quantidade registrada *')) === '');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('sem quantidade a tela pede a quantidade e não chama o banco', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Diga a quantidade registrada do item/.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Quantidade registrada *', '1,2,3');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape'); await espera(300);
      confere('quantidade com vírgula demais é recusada com a explicação', (await faixasVermelhas(page, '[role=dialog]')).some(t => /A quantidade "1,2,3" não é um número válido/.test(t)) && chamadas(S, 'itens').length === 0);
      await digitar(page, 'Quantidade registrada *', '2,5');
      await digitar(page, 'Valor unitário (R$)', '1250');
      await digitar(page, 'Nº do item', '5-A');
      await foto(page, 'item_novo');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p = chamadas(S, 'itens')[0].corpo.p_itens[0];
      confere('o que vai ao banco: número com letra, descrição, unidade, quantidade "2.5" e o valor em número (1250), sem id (item novo)', p.numero === '5-A' && p.descricao === 'Cadeira de rodas' && p.unidade === 'un' && p.quantidade_registrada === '2.5' && Number(p.valor_unitario) === 1250 && p.situacao === 'ativo' && !('id' in p), JSON.stringify(p));
      await espera(700);
      confere('o item novo aparece na lista (5 itens) e o aviso verde diz "Item adicionado à lista."', (await linhasDaTabela(page, 'Nº')).length === 4 && (await toasts(page)).some(t => /Item adicionado à lista\./.test(t)), JSON.stringify(await toasts(page)));
      // corrigir o item 1 (empenhado 7): a quantidade registrada não pode ficar abaixo
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim() === '1'); [...tr.querySelectorAll('button')].find(b => b.innerText.trim() === 'Editar').click(); });
      await page.waitForSelector('[role=dialog][aria-label="Item 1"]', { timeout: 20000 }); await espera(300);
      confere('o item abre com o que está gravado (e agora com o campo "Situação")', (await valorDe(page, 'Quantidade registrada *')) === '10' && (await valorDe(page, 'Descrição *')) === 'Carreta reboque para UTV' && (await valorDe(page, 'Situação')) === 'ativo');
      await digitar(page, 'Quantidade registrada *', '6');
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(300);
      confere('baixar a quantidade para menos do que já foi empenhado (7) é recusado na tela, com a explicação', (await faixasVermelhas(page, '[role=dialog]')).some(t => /O item já tem 7 un empenhadas, então a quantidade registrada não pode ficar abaixo disso\./.test(t)) && chamadas(S, 'itens').length === 1);
      await digitar(page, 'Quantidade registrada *', '10');
      await escolher(page, 'Situação', 'retirado');
      S.respostaDoProximoItem = { ok: false, codigo: 'LI106', erro: 'O item "Carreta reboque para UTV" está num empenho ativo (2026NE000101, 2026NE000102). Cancele o empenho antes de retirar o item.', reler: false };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(700);
      const q = chamadas(S, 'itens')[1].corpo.p_itens[0];
      confere('retirar o item envia o código e o carimbo que a tela leu', q.id === iid(1) && q.atualizado_em === STAMP0 && q.situacao === 'retirado', JSON.stringify(q));
      let r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [], aberto: !!document.querySelector('[role=dialog]') }; });
      confere('o banco recusou (item em uso): a mensagem dele aparece em vermelho, a janela continua aberta e não oferece reler', r.aberto && /está num empenho ativo/.test(r.texto) && /Cancele o empenho antes de retirar o item/.test(r.texto) && r.botoes.length === 0, JSON.stringify(r));
      S.respostaDoProximoItem = { ok: false, codigo: 'LI101', erro: 'Outra pessoa mexeu neste item depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(700);
      r = await page.evaluate(() => { const f = document.querySelector('[role=dialog] .acn-faixa.tom-erro'); return { texto: f ? f.innerText.replace(/\s+/g, ' ') : '', botoes: f ? [...f.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; });
      confere('quando outra pessoa mexeu no item a faixa oferece "Fechar e ler de novo"', /Outra pessoa mexeu neste item/.test(r.texto) && r.botoes.includes('Fechar e ler de novo'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', '[role=dialog]'); await espera(700);
      confere('e ele fecha a janela e relê', !(await page.$('[role=dialog]')) && (await linhasDaTabela(page, 'Nº')).length === 4);
      await foto(page, 'item_depois');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S10 Contrato (não é ata): sem forma nem adesão, "do contrato" nos textos', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, CONTRATO);
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('na lista a coluna se chama "Órgão" (e não "Origem") e não há chips de origem nem painel de adesão', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Órgão', 'Itens', 'Recebido em', 'Data limite', 'Valor', 'Situação', 'Ações']) && !(await chips(page, 'Origem')) && !(await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel h3')].some(h => /Adesões/.test(h.innerText)))), JSON.stringify(cab));
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('o empenho do contrato mostra o órgão do contrato, o item e o valor (2 × 3.500)', l.length === 1 && l[0].celulas[1] === 'Órgão Beta Teste' && l[0].celulas[2] === '1: 2 mês' && /R\$ ?7\.000,00/.test(l[0].celulas[5]), JSON.stringify(l));
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(x => x.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do contrato não tem o campo "Forma"', !lab.includes('Forma *') && lab.includes('Número do empenho (NE) *'), JSON.stringify(lab));
      await digitar(page, 'Número do empenho (NE) *', '2026NE000202');
      await quantidadeDoItem(page, 1, '11'); await espera(300);
      confere('passar do saldo diz "do contrato" (saldo 10: 12 − 2)', (await faixasVermelhas(page, '[role=dialog]')).some(t => /Passou do saldo do contrato\. Item 1 \(Serviço de manutenção mensal\): você pede 11 mês e o saldo é 10 mês\./.test(t)));
      await quantidadeDoItem(page, 1, '10'); await espera(300);
      await clicarBotao(page, 'Registrar empenho', '[role=dialog]');
      await esperarSumir(page, DIALOGO_EMPENHO); await espera(300);
      const p = chamadas(S, 'empenho')[0].corpo.p_dados;
      confere('o que vai ao banco: sem forma e sem órgão, com o contrato como instrumento', p.instrumento_id === CONTRATO && p.forma === '' && p.orgao === '' && p.numero_ne === '2026NE000202' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(11), quantidade: '10' }]), JSON.stringify(p));
      await espera(600);
      const k = await kpis(page);
      confere('depois de gravar o contrato mostra 2 empenhos ativos e "Saldo esgotado" no alto da página', k[0].val === '2' && /Saldo esgotado/.test(await page.$eval('.acn-ct-selos', e => e.innerText)), JSON.stringify(k));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor({ veValores: false });
    await cenario('S11 O banco diz que a pessoa NÃO vê valores: nada de dinheiro nas abas, nas janelas e no que se grava', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('Empenhos: sem o KPI de valor e sem a coluna "Valor"', k.length === 2 && !cab.includes('Valor') && !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify({ k, cab }));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const k2 = await kpis(page);
      const cab2 = await cabecalhos(page, 'Nº');
      confere('Itens: sem o KPI "Valor registrado" e sem a coluna "Valor unit." (as quantidades continuam)', k2.length === 3 && !cab2.includes('Valor unit.') && cab2.includes('Registrada') && !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify({ k2, cab2 }));
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(300);
      const lab = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] label')].map(l => l.textContent.replace(/\s+/g, ' ').trim()));
      confere('o formulário do item não tem o campo do valor unitário', !lab.includes('Valor unitário (R$)') && lab.includes('Quantidade registrada *'), JSON.stringify(lab));
      await digitar(page, 'Descrição *', 'Item sem preço'); await digitar(page, 'Quantidade registrada *', '3');
      await clicarBotao(page, 'Adicionar item', '[role=dialog] .acn-modal-rodape');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p = chamadas(S, 'itens')[0].corpo.p_itens[0];
      confere('o item gravado NÃO leva a chave do valor (quem não vê valores não mexe no dinheiro)', !('valor_unitario' in p) && p.descricao === 'Item sem preço', JSON.stringify(p));
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel');
      await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(300);
      const aj = await page.$eval('[role=dialog]', e => e.innerText.replace(/\s+/g, ' '));
      confere('a colagem diz as colunas sem o valor unitário', /Nº do item · Descrição · Unidade · Quantidade\./.test(aj) && !/Valor unitário/.test(aj), aj.slice(0, 300));
      await colar(page, '[role=dialog] textarea', '9\tParafuso\tun\t100\t99,00\n'); await espera(300);
      const cabColar = await page.evaluate(() => [...document.querySelectorAll('[role=dialog] thead th')].map(t => t.textContent.trim()));
      confere('a prévia da colagem não tem a coluna do valor', !cabColar.includes('Valor unit.'), JSON.stringify(cabColar));
      await clicarBotao(page, 'Adicionar 1 item', '[role=dialog]');
      await esperarSumir(page, '[role=dialog]'); await espera(300);
      const p2 = chamadas(S, 'itens')[1].corpo.p_itens[0];
      confere('e o valor que veio na linha colada é descartado (não vai ao banco)', !('valor_unitario' in p2) && p2.descricao === 'Parafuso', JSON.stringify(p2));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await abrirEmpenho(page);
      await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(300);
      await digitar(page, 'Número do empenho (NE) *', '2026NE000108'); await escolher(page, 'Forma *', 'gerenciador'); await quantidadeDoItem(page, 1, '1'); await espera(300);
      confere('a janela do empenho não mostra "Valor deste empenho"', !/Valor deste empenho/.test(await page.$eval('[role=dialog]', e => e.innerText)));
      await foto(page, 'sem_valores');
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S12 Leitura que falha não vira "nenhum empenho"; "Tentar de novo" relê', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      S.falharLeitura = true;
      await abrirLink(page, `#/licitacoes/contrato/${ATA}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 });
      await page.waitForFunction(() => /Não foi possível ler os itens e os empenhos/.test(document.querySelector('.acn-ct-painel').innerText), { timeout: 30000 }); await espera(400);
      const t = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      const abas = await abasDeDentro(page);
      confere('a faixa vermelha diz que não foi possível ler, que isso não quer dizer que não haja nenhum, e a tela NÃO diz "Nenhum empenho registrado"', /Não foi possível ler os itens e os empenhos \(.+\)\. Isso não quer dizer que não haja nenhum/.test(t) && !/Nenhum empenho registrado/.test(t) && /Tentar de novo/.test(t), t.slice(0, 400));
      confere('sem leitura as abas não mostram contagem (não inventa zero)', abas[0].c === null && abas[1].c === null, JSON.stringify(abas));
      const dado = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-dado')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => x.startsWith('Saldo dos itens')));
      confere('o alto da página não afirma saldo nenhum', !dado, dado);
      await foto(page, 'leitura_falhou');
      S.falharLeitura = false;
      await clicarBotao(page, 'Tentar de novo', '.acn-ct-painel'); await espera(1200);
      const k = await kpis(page);
      confere('"Tentar de novo" lê e mostra os 3 empenhos ativos', k[0] && k[0].val === '3' && !/Não foi possível ler/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify(k));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor();
    await cenario('S13 A lista de Contratos e Atas mostra o saldo de cada ata; leitura que falha avisa e não afirma "sem itens"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      await abrirLink(page, '#/licitacoes/contratos-atas');
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1200);
      const cab = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao thead th')].map(t => t.textContent.trim()));
      confere('a tabela ganhou a coluna "Saldo"', cab.includes('Saldo'), JSON.stringify(cab));
      const linhas = await page.evaluate((i) => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => ({ c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), saldo: (tr.querySelector('.acn-ct-saldo') || {}).innerText || null })), cab.indexOf('Saldo'));
      const ata = linhas.find(x => /001\/2026/.test(x.c.join(' '))), contrato = linhas.find(x => /45\/2025/.test(x.c.join(' ')));
      confere('a ata mostra "3 itens" e "0 esgotados · 3 empenhos" (com 3 unidades diferentes não se soma em porcentagem)', ata && /3 itens/.test(ata.saldo) && /0 esgotados · 3 empenhos/.test(ata.saldo), JSON.stringify(ata));
      confere('o contrato (1 item de 12 meses, 2 empenhados) mostra a porcentagem: "17% empenhado"', contrato && /17% empenhado/.test(contrato.saldo) && /2 de 12 · 1 empenho/.test(contrato.saldo), JSON.stringify(contrato));
      await foto(page, 'lista_saldo');
      // a leitura do saldo que falha
      S.falharSaldos = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1500);
      const f = await page.evaluate(() => ({ faixa: [...document.querySelectorAll('.acn-ct-aba .acn-faixa')].map(x => x.innerText.replace(/\s+/g, ' ')), celulas: [...document.querySelectorAll('.acn-ct-saldo')].map(td => td.innerText.trim()) }));
      confere('se o saldo não puder ser lido a lista avisa e mostra "—" (não diz "sem itens")', f.faixa.some(t => /saldo/i.test(t)) && f.celulas.length > 0 && f.celulas.every(c => c === '—'), JSON.stringify(f));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor();
    await cenario(`S14 Layout em ${nome}: sem rolagem para o lado nas duas abas e nas quatro janelas`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      await abrirPagina(page, ATA);
      confere(`${nome}: aba "Empenhos e entregas" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `layout_empenhos_${n}`);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      confere(`${nome}: aba "Itens e saldo" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `layout_itens_${n}`);
      const dentroDaTela = (dialogo) => page.evaluate((s) => {
        const d = document.querySelector(s); if (!d) return { achou: false };
        const r = d.getBoundingClientRect();
        const rod = d.querySelector('.acn-modal-rodape'); const rr = rod ? rod.getBoundingClientRect() : null;
        // um campo "fora" é o que passa da moldura SEM estar numa área que rola de propósito (tabela com barra)
        const fora = [...d.querySelectorAll('input,select,textarea')].filter(c => { const b = c.getBoundingClientRect(); if (!b.width) return false; if (c.closest('.acn-rolagem')) return false; return b.right > r.right + 1 || b.left < r.left - 1; }).length;
        const botoesFora = rod ? [...rod.querySelectorAll('button')].filter(b => { const x = b.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1 || x.bottom > innerHeight + 1; }).length : 0;
        return { achou: true, cabe: r.left >= -1 && r.right <= innerWidth + 1, semRolagemDaMoldura: d.scrollWidth <= d.clientWidth + 1, fora, botoesFora, rodapeNaTela: rr ? rr.bottom <= innerHeight + 1 : null };
      }, dialogo);
      // item
      await clicarBotao(page, 'Adicionar item', '.acn-ct-painel'); await page.waitForSelector('[role=dialog][aria-label="Adicionar item"]', { timeout: 20000 }); await espera(500);
      let j = await dentroDaTela('[role=dialog][aria-label="Adicionar item"]');
      confere(`${nome}: janela do item cabe na tela, sem campo fora da moldura e com o rodapé à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_item_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      // colar
      await clicarBotao(page, 'Colar lista de itens', '.acn-ct-painel'); await page.waitForSelector('[role=dialog][aria-label="Colar lista de itens"]', { timeout: 20000 }); await espera(400);
      await colar(page, '[role=dialog] textarea', 'Item\tDescrição\tUn\tQtd\tValor\n5\tMangueira hidráulica com um nome bem comprido para ver como quebra\tm\t12,5\t45,90\n6\tPneu\tun\t8\t\n'); await espera(400);
      j = await dentroDaTela('[role=dialog][aria-label="Colar lista de itens"]');
      confere(`${nome}: janela da lista colada (com a prévia) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_colar_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // empenho novo
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await abrirEmpenho(page); await page.waitForSelector(DIALOGO_EMPENHO, { timeout: 20000 }); await espera(500);
      await escolher(page, 'Forma *', 'adesao'); await digitar(page, 'Órgão que aderiu *', 'Órgão Carona'); await quantidadeDoItem(page, 1, '50'); await espera(400);
      j = await dentroDaTela(DIALOGO_EMPENHO);
      confere(`${nome}: janela do empenho (com os avisos da adesão) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      const qtdAlcancavel = await page.evaluate(() => { const i = document.querySelector('[role=dialog] input[aria-label="Quantidade do item 1"]'); const r = i.getBoundingClientRect(); const c = i.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { dentroDaTelaOuDaRolagem: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; });
      confere(`${nome}: o campo da quantidade do item aparece inteiro, sem precisar rolar a tabela para o lado`, qtdAlcancavel.dentroDaTelaOuDaRolagem, JSON.stringify(qtdAlcancavel));
      await foto(page, `layout_empenho_${n}`);
      await clicarBotao(page, 'Cancelar', '[role=dialog] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // empenho aberto
      await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.includes('2026NE000101')); [...tr.querySelectorAll('button')].find(b => /Abrir|Ver/.test(b.innerText)).click(); });
      await page.waitForSelector('[role=dialog][aria-label="Empenho 2026NE000101"]', { timeout: 20000 }); await espera(500);
      j = await dentroDaTela('[role=dialog][aria-label="Empenho 2026NE000101"]');
      confere(`${nome}: janela do empenho aberto (com o histórico) cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_empenho_aberto_${n}`);
    });
  }

  const falhas = resultados.filter(r => !r.ok);
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} conferências OK` + (falhas.length ? `; FALHARAM ${falhas.length}` : ''));
  fs.writeFileSync(__dirname + '/saida/resultado_contratos_itens.json', JSON.stringify(resultados, null, 1));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
