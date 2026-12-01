// Teste de navegador da L3a das Licitações (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as abas "Itens e saldo" e "Empenhos e entregas" da página da ata ou do contrato, as janelas de
// item, de lista colada e de empenho, o saldo ao vivo, o empenho recusado por passar do saldo, a adesão (carona) com conta própria, o cancelamento com motivo, o "sem Ver valores" e
// a coluna de saldo da lista "Contratos e Atas".
// Mesmo padrão do teste_contratos.cjs: Chrome do Windows + puppeteer-core, conta ZZTESTE, TODA gravação externa abortada. As tabelas novas estão vazias no banco, então o que a página lê
// (`licitacao_instrumento_detalhe`, `licitacao_instrumentos_saldos`) e as três funções de gravação (`licitacao_itens_gravar`, `licitacao_empenho_gravar`, `licitacao_empenho_cancelar`)
// são SIMULADAS por um "servidor de mentira" na memória: ele guarda os itens e os empenhos do cenário e muda quando a tela grava, então a tela relê e mostra o resultado como mostraria
// no banco de verdade. O que o banco decide de verdade (saldo, trava, avisos) está nos testes do SQL (licitacoes_instrumentos_l3a_teste.sql); aqui se confere a TELA: o que ela mostra,
// o que ela envia e o que ela faz com cada resposta. Cenários em série (nunca em paralelo).
// L3b (30/11/2026): o mesmo servidor de mentira também guarda as ENTREGAS de cada empenho e responde às duas funções novas (`licitacao_entrega_gravar` e `licitacao_entrega_cancelar`), e o resumo de
// entregas da lista; os cenários E1 a E7 conferem a coluna e o filtro "Entrega", a janela das entregas, o formulário (o que falta ao vivo, avisos, o que vai ao banco, conflito e saldo velho), o
// empenho que não se cancela nem se baixa com entrega ativa (LE042 e LE043), o endereço das abas de dentro e dos filtros da lista, e o layout das janelas novas.
// L4a (30/11/2026): o mesmo servidor de mentira também guarda os ADITIVOS (prazo e quantidade) e responde às duas funções novas (`licitacao_aditivo_gravar` e `licitacao_aditivo_cancelar`), mexendo na vigência
// da ata e na quantidade registrada dos itens como o banco faz, e a leitura da página (`licitacao_instrumento_detalhe`) passou a trazer `aditivos`; os cenários A1 a A8 conferem a aba "Histórico" (números,
// filtros e tabela), a prorrogação, o aditivo de quantidade (a prévia ao vivo, o que a tela recusa, o que vai ao banco e o aviso do banco), ver, corrigir e cancelar (com a ordem dos aditivos de prazo e o saldo
// de empenho que trava o cancelamento), as recusas do banco e a trava do fim da vigência na janela de edição da ata; A9 é o layout.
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
const gid = (n) => uuid(400 + n);        // as entregas (L3b)
const glid = (n) => uuid(500 + n);       // as linhas das entregas
const aid = (n) => uuid(600 + n);        // os aditivos (L4a)
const alid = (n) => uuid(700 + n);       // as linhas dos aditivos de quantidade
const STAMP0 = '2026-11-01T12:00:00.000001+00:00';
const STAMP_G = '2026-11-20T12:00:00.000001+00:00';   // o carimbo das entregas semeadas
const STAMP_A = '2026-11-22T12:00:00.000001+00:00';   // o carimbo dos aditivos semeados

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
    /** L3b: as entregas de todos os empenhos (cada uma aponta para o seu empenho) e as respostas combinadas das duas funções novas */
    entregas: [],
    respostaDaProximaEntrega: null, respostaDoProximoCancelamentoDeEntrega: null, aoRecusarEntrega: null,
    /** L4a: os aditivos de todas as atas e contratos (cada um aponta para o seu instrumento) e as respostas combinadas das duas funções novas */
    aditivos: [],
    respostaDoProximoAditivo: null, respostaDoProximoCancelamentoDeAditivo: null, aoRecusarAditivo: null,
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

  // ── L3b: a conta do que falta entregar (pedido − o que as entregas ATIVAS já levaram), a mesma do banco ──
  const levouDoItem = (empenhoId, itemId, ignorar = null) => S.entregas
    .filter(g => g.empenho_id === empenhoId && g.situacao === 'ativa' && g.id !== ignorar)
    .reduce((s, g) => s + g.linhas.filter(l => l.item_id === itemId).reduce((t, l) => t + l.quantidade, 0), 0);
  S.faltaDoEmpenho = (e, ignorar = null) => e.linhas.map(l => { const entregue = levouDoItem(e.id, l.item_id, ignorar); return { item_id: l.item_id, pedido: l.quantidade, entregue, falta: Math.max(l.quantidade - entregue, 0) }; });
  const rotuloDoItemFake = (itemId) => { const i = S.itens.find(x => x.id === itemId); return i ? (i.numero || String(i.ordem)) : '?'; };
  const qtdTexto = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',');
  const ms = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const diasEntreIso = (a, b) => Math.round((ms(b) - ms(a)) / 86400000);
  /** os avisos que o banco devolve junto da gravação (só avisam): o dia da entrega antes de recebermos o empenho e depois da data limite */
  const avisosDoDia = (emp, diaEntrega) => {
    const a = [];
    if (emp.recebida_em && diaEntrega < emp.recebida_em) a.push({ codigo: 'antes_do_empenho', texto: `A data da entrega (${br(diaEntrega)}) é antes do dia em que recebemos o empenho (${br(emp.recebida_em)}). Confira as datas.` });
    if (emp.data_limite && diaEntrega > emp.data_limite) { const n = diasEntreIso(emp.data_limite, diaEntrega); a.push({ codigo: 'depois_do_prazo', texto: `A entrega foi depois da data limite do empenho (${br(emp.data_limite)}): ${n} ${n === 1 ? 'dia' : 'dias'} de atraso.` }); }
    return a;
  };

  S.detalheDe = (id) => ({
    ve_valores: S.veValores,
    itens: S.itens.filter(i => i.instrumento_id === id).sort((a, b) => a.ordem - b.ordem).map(semPreco),
    empenhos: S.empenhos.filter(e => e.instrumento_id === id).map(e => ({ ...e, linhas: e.linhas.map(semPreco), entregas: S.entregas.filter(g => g.empenho_id === e.id).sort((a, b) => a.numero - b.numero) })),
    // L4a: a leitura da página traz os aditivos (com as linhas dos de quantidade); sem eles a tela diz que o banco não respondeu o esperado
    aditivos: S.aditivos.filter(a => a.instrumento_id === id).sort((a, b) => a.numero - b.numero),
  });
  // a mesma conta da função `licitacao_instrumentos_saldos` (só os itens ativos); a L3b acrescentou o resumo das entregas (empenho ATIVO com item por entregar, atrasado, e o prazo mais antigo dos em aberto)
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
    let abertas = 0, atrasadas = 0, proxima = null;
    for (const e of ativos) {
      if (!S.faltaDoEmpenho(e).some(f => f.falta > 0)) continue;
      abertas++; if (e.data_limite && e.data_limite < dia(0)) atrasadas++;
      if (e.data_limite && (proxima === null || e.data_limite < proxima)) proxima = e.data_limite;
    }
    return { instrumento_id: ins.id, itens: its.length, esgotados, unidades: new Set(its.map(i => i.unidade.trim().toLowerCase())).size, registrada, empenhada, adesao, empenhos: ativos.length,
      entregas_abertas: abertas, entregas_atrasadas: atrasadas, proxima_entrega: proxima };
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
      // L3b (LE043): o empenho não pede menos do que as entregas ativas já levaram do item; a frase é a do banco
      if (Array.isArray(d.itens)) for (const it of d.itens) {
        const linha = x.linhas.find(l => l.item_id === it.item_id), levou = levouDoItem(x.id, it.item_id);
        if (linha && Number(it.quantidade) < levou) {
          const item = S.itens.find(i => i.id === it.item_id);
          return { body: { ok: false, codigo: 'LE043', erro: `O item ${rotuloDoItemFake(it.item_id)} (${item.descricao.slice(0, 50)}) já teve ${qtdTexto(levou)} ${item.unidade} entregues: o empenho não pode pedir menos que isso. Se a entrega foi lançada por engano, cancele a entrega.`, reler: false } };
        }
      }
      if (Array.isArray(d.itens)) for (const it of d.itens) { const linha = x.linhas.find(l => l.item_id === it.item_id); if (linha) linha.quantidade = Number(it.quantidade); }
      Object.assign(x, { numero_ne: d.numero_ne, data_emissao: d.data_emissao || null, recebida_em: d.recebida_em || null, data_limite: d.data_limite || null, local_entrega: d.local_entrega || null, observacao: d.observacao || null, atualizado_em: carimbo() });
      anotar(x.instrumento_id, `alterou o empenho ${x.numero_ne}: dados`, 'empenho_alterado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em, avisos: [] } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_empenho_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar', corpo: c });
      if (S.respostaDoProximoCancelamento) { const r = S.respostaDoProximoCancelamento; S.respostaDoProximoCancelamento = null; return { body: r }; }
      const x = S.empenhos.find(e => e.id === c.p_id);
      // L3b (LE042): o empenho com entrega ativa não se cancela; a frase é a do banco
      if (S.entregas.some(g => g.empenho_id === x.id && g.situacao === 'ativa')) {
        return { body: { ok: false, codigo: 'LE042', erro: `O empenho ${x.numero_ne} já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.`, reler: true } };
      }
      Object.assign(x, { situacao: 'cancelado', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      x.historico = [...x.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelado', motivo: c.p_motivo }];
      anotar(x.instrumento_id, `cancelou o empenho ${x.numero_ne} (${c.p_motivo}); o saldo voltou para a ata`, 'empenho_cancelado');
      return { body: { ok: true, id: x.id, atualizado_em: x.atualizado_em } };
    }
    // ── L3b: as entregas ──
    if (/\/rest\/v1\/rpc\/licitacao_entrega_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'entrega', corpo: c });
      if (S.respostaDaProximaEntrega) {
        const r = S.respostaDaProximaEntrega; S.respostaDaProximaEntrega = null;
        if (S.aoRecusarEntrega) { const f = S.aoRecusarEntrega; S.aoRecusarEntrega = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const emp = S.empenhos.find(e => e.id === d.empenho_id);
        const numero = 1 + Math.max(0, ...S.entregas.filter(g => g.empenho_id === emp.id).map(g => g.numero));
        const n = 90 + S.entregas.length;
        const novo = {
          id: gid(n), instrumento_id: emp.instrumento_id, empenho_id: emp.id, numero, data_entrega: d.data_entrega, quem_recebeu: d.quem_recebeu || null, observacao: d.observacao || null,
          situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
          historico: [{ em: carimbo(), por: 'ZZTESTE', acao: 'criada', itens: d.itens.map(x => `item ${rotuloDoItemFake(x.item_id)}: ${x.quantidade}`) }],
          criado_por_nome: 'ZZTESTE', criado_em: carimbo(), atualizado_por_nome: 'ZZTESTE', atualizado_em: carimbo(),
          linhas: d.itens.map((x, k) => ({ id: glid(n * 10 + k), entrega_id: gid(n), item_id: x.item_id, quantidade: Number(x.quantidade) })),
        };
        S.entregas.push(novo);
        anotar(emp.instrumento_id, `registrou a entrega ${numero} do empenho ${emp.numero_ne} (${d.itens.length} ${d.itens.length === 1 ? 'item' : 'itens'})`, 'entrega_registrada');
        return { body: { ok: true, id: novo.id, numero, atualizado_em: novo.atualizado_em, avisos: avisosDoDia(emp, d.data_entrega), completa: S.faltaDoEmpenho(emp).every(f => f.falta <= 0) } };
      }
      const g = S.entregas.find(e => e.id === c.p_id), emp = S.empenhos.find(e => e.id === g.empenho_id);
      const mudou = [];
      if ((d.data_entrega || null) !== (g.data_entrega || null)) mudou.push('data da entrega');
      if ((d.quem_recebeu || null) !== (g.quem_recebeu || null)) mudou.push('quem recebeu');
      if ((d.observacao || null) !== (g.observacao || null)) mudou.push('observação');
      const linhasMudadas = [];
      for (const it of d.itens || []) { const l = g.linhas.find(x => x.item_id === it.item_id); if (!l || l.quantidade !== Number(it.quantidade)) linhasMudadas.push(it); }
      if (!mudou.length && !linhasMudadas.length) return { body: { ok: true, id: g.id, numero: g.numero, atualizado_em: g.atualizado_em, sem_mudanca: true, avisos: [] } };
      Object.assign(g, { data_entrega: d.data_entrega, quem_recebeu: d.quem_recebeu || null, observacao: d.observacao || null, atualizado_em: carimbo() });
      for (const it of linhasMudadas) { const l = g.linhas.find(x => x.item_id === it.item_id); if (l) l.quantidade = Number(it.quantidade); else g.linhas.push({ id: glid(g.linhas.length + 60), entrega_id: g.id, item_id: it.item_id, quantidade: Number(it.quantidade) }); }
      g.historico = [...g.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'editada', campos: mudou, itens: linhasMudadas.map(it => `item ${rotuloDoItemFake(it.item_id)}: ${it.quantidade}`) }];
      anotar(g.instrumento_id, `alterou a entrega ${g.numero} do empenho ${emp.numero_ne}: ${[...mudou, ...linhasMudadas.map(it => `item ${rotuloDoItemFake(it.item_id)}`)].join('; ')}`, 'entrega_alterada');
      return { body: { ok: true, id: g.id, numero: g.numero, atualizado_em: g.atualizado_em, avisos: avisosDoDia(emp, d.data_entrega), completa: S.faltaDoEmpenho(emp).every(f => f.falta <= 0) } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_entrega_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_entrega', corpo: c });
      if (S.respostaDoProximoCancelamentoDeEntrega) { const r = S.respostaDoProximoCancelamentoDeEntrega; S.respostaDoProximoCancelamentoDeEntrega = null; return { body: r }; }
      const g = S.entregas.find(e => e.id === c.p_id), emp = S.empenhos.find(e => e.id === g.empenho_id);
      Object.assign(g, { situacao: 'cancelada', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      g.historico = [...g.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelada', motivo: c.p_motivo }];
      anotar(g.instrumento_id, `cancelou a entrega ${g.numero} do empenho ${emp.numero_ne} (${c.p_motivo}); o que ela tinha entregue voltou a faltar`, 'entrega_cancelada');
      return { body: { ok: true, id: g.id, atualizado_em: g.atualizado_em } };
    }
    // ── L4a: os aditivos (o que o banco faz: o de prazo troca o fim da vigência da ata, o de quantidade soma ou tira da quantidade registrada de cada item; os textos do histórico são os do SQL) ──
    if (/\/rest\/v1\/rpc\/licitacao_aditivo_gravar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'aditivo', corpo: c });
      if (S.respostaDoProximoAditivo) {
        const r = S.respostaDoProximoAditivo; S.respostaDoProximoAditivo = null;
        if (S.aoRecusarAditivo) { const f = S.aoRecusarAditivo; S.aoRecusarAditivo = null; f(); }
        return { body: r };
      }
      const d = c.p_dados;
      if (c.p_id === null) {
        const ins = S.instrumentos.find(i => i.id === d.instrumento_id);
        const numero = 1 + Math.max(0, ...S.aditivos.filter(a => a.instrumento_id === ins.id).map(a => a.numero));
        const n = 90 + S.aditivos.length, agora = carimbo();
        const rotulo = `aditivo ${numero}${d.identificacao ? ` "${d.identificacao}"` : ''}`;
        const novo = {
          id: aid(n), instrumento_id: ins.id, numero, tipo: d.tipo, identificacao: d.identificacao || null, data_assinatura: d.data_assinatura || null, observacao: d.observacao || null,
          vigencia_fim_anterior: null, vigencia_fim_nova: null, situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
          historico: [{ em: agora, por: 'ZZTESTE', acao: 'criado' }], criado_por_nome: 'ZZTESTE', criado_em: agora, atualizado_por_nome: 'ZZTESTE', atualizado_em: agora, linhas: [],
        };
        const avisos = [];
        if (d.tipo === 'prazo') {
          novo.vigencia_fim_anterior = ins.vigencia_fim; novo.vigencia_fim_nova = d.vigencia_fim_nova;
          if (!ins.prorrogavel) avisos.push({ codigo: 'nao_prorrogavel', texto: 'Esta ata ou contrato está marcado como NÃO prorrogável; o aditivo foi registrado mesmo assim.' });
          anotar(ins.id, `registrou o ${rotulo} (prazo): a vigência passou de ${br(ins.vigencia_fim)} para ${br(d.vigencia_fim_nova)}`, 'aditivo');
          ins.vigencia_fim = d.vigencia_fim_nova; ins.atualizado_em = carimbo();
        } else {
          let acrescimo = false; const textos = [];
          d.itens.forEach((it, k) => {
            const x = S.itens.find(i => i.id === it.item_id);
            const variacao = Number(it.variacao), antes = x.quantidade_registrada, depois = Math.round((antes + variacao) * 1000) / 1000;
            x.quantidade_registrada = depois; x.atualizado_em = carimbo();
            if (variacao > 0) acrescimo = true;
            novo.linhas.push({ id: alid(n * 10 + k), aditivo_id: novo.id, item_id: x.id, variacao, quantidade_antes: antes, quantidade_depois: depois, criado_em: agora });
            textos.push(`item ${x.numero || x.ordem}: ${variacao > 0 ? '+' : '-'}${qtdTexto(Math.abs(variacao))} ${x.unidade} (${qtdTexto(antes)} → ${qtdTexto(depois)})`);
          });
          if (acrescimo && ins.tipo === 'ata_srp') avisos.push({ codigo: 'acrescimo_em_ata', texto: 'Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado: confira se este aditivo é cabível. Ele foi registrado.' });
          anotar(ins.id, `registrou o ${rotulo} (quantidade): ${textos.slice(0, 6).join('; ')}${textos.length > 6 ? `; e mais ${textos.length - 6}` : ''}`, 'aditivo');
        }
        S.aditivos.push(novo);
        return { body: { ok: true, id: novo.id, numero, atualizado_em: agora, avisos } };
      }
      // a correção só mexe nos três textos (o que o aditivo FEZ não se edita)
      const a = S.aditivos.find(x => x.id === c.p_id), ins = S.instrumentos.find(i => i.id === a.instrumento_id);
      const mudou = [];
      if ((d.identificacao || null) !== (a.identificacao || null)) mudou.push('identificação');
      if ((d.data_assinatura || null) !== (a.data_assinatura || null)) mudou.push('data de assinatura');
      if ((d.observacao || null) !== (a.observacao || null)) mudou.push('observação');
      if (!mudou.length) return { body: { ok: true, id: a.id, numero: a.numero, atualizado_em: a.atualizado_em, sem_mudanca: true } };
      Object.assign(a, { identificacao: d.identificacao || null, data_assinatura: d.data_assinatura || null, observacao: d.observacao || null, atualizado_em: carimbo(), atualizado_por_nome: 'ZZTESTE' });
      a.historico = [...a.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'editado', campos: mudou }];
      anotar(ins.id, `editou o aditivo ${a.numero}: ${mudou.join(', ')}`, 'aditivo_editado');
      return { body: { ok: true, id: a.id, numero: a.numero, atualizado_em: a.atualizado_em, avisos: [] } };
    }
    if (/\/rest\/v1\/rpc\/licitacao_aditivo_cancelar/.test(url)) {
      const c = JSON.parse(corpo); S.chamadas.push({ funcao: 'cancelar_aditivo', corpo: c });
      if (S.respostaDoProximoCancelamentoDeAditivo) { const r = S.respostaDoProximoCancelamentoDeAditivo; S.respostaDoProximoCancelamentoDeAditivo = null; return { body: r }; }
      const a = S.aditivos.find(x => x.id === c.p_id), ins = S.instrumentos.find(i => i.id === a.instrumento_id);
      const rotulo = `aditivo ${a.numero}${a.identificacao ? ` "${a.identificacao}"` : ''}`;
      if (a.tipo === 'prazo') {
        anotar(ins.id, `cancelou o ${rotulo} (prazo; ${c.p_motivo}): a vigência voltou de ${br(ins.vigencia_fim)} para ${br(a.vigencia_fim_anterior)}`, 'aditivo_cancelado');
        ins.vigencia_fim = a.vigencia_fim_anterior; ins.atualizado_em = carimbo();
      } else {
        const textos = [];
        for (const l of a.linhas) {
          const x = S.itens.find(i => i.id === l.item_id), antes = x.quantidade_registrada, depois = Math.round((antes - l.variacao) * 1000) / 1000;
          x.quantidade_registrada = depois; x.atualizado_em = carimbo();
          textos.push(`item ${x.numero || x.ordem}: ${l.variacao > 0 ? '-' : '+'}${qtdTexto(Math.abs(l.variacao))} ${x.unidade} (${qtdTexto(antes)} → ${qtdTexto(depois)})`);
        }
        anotar(ins.id, `cancelou o ${rotulo} (quantidade; ${c.p_motivo}): ${textos.slice(0, 6).join('; ')}${textos.length > 6 ? `; e mais ${textos.length - 6}` : ''}`, 'aditivo_cancelado');
      }
      Object.assign(a, { situacao: 'cancelado', motivo_cancelamento: c.p_motivo, cancelado_em: '2026-11-30T15:30:00+00:00', cancelado_por_nome: 'ZZTESTE', atualizado_em: carimbo() });
      a.historico = [...a.historico, { em: carimbo(), por: 'ZZTESTE', acao: 'cancelado', motivo: c.p_motivo }];
      return { body: { ok: true, id: a.id, atualizado_em: a.atualizado_em } };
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

// ── L3b: o que os cenários das entregas usam ──
const historico = (page) => page.evaluate(() => history.length);
// põe o valor como o React o vê (o gravador nativo + o evento `input`): serve para o campo de data, que não se digita no Chrome sem tela
const definir = (page, seletor, valor) => page.$eval(seletor, (el, v) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, valor);
// a janela das entregas e o formulário de UMA entrega são duas janelas empilhadas: cada uma tem o seu nome (o `aria-label`), e o seletor genérico `[role=dialog]` acharia só a de baixo
const JANELA_ENTREGAS = (ne) => `[role=dialog][aria-label="Entregas do empenho ${ne}"]`;
const FORM_ENTREGA_NOVA = (ne) => `[role=dialog][aria-label="Registrar entrega do empenho ${ne}"]`;
const FORM_ENTREGA = (numero, ne, cancelada = false) => `[role=dialog][aria-label="Entrega ${numero} do empenho ${ne}${cancelada ? ' · cancelada' : ''}"]`;
const DIALOGO_DO_EMPENHO = (ne) => `[role=dialog][aria-label="Empenho ${ne}"]`;
const quantidadeEntregue = async (page, n, texto, dentro) => {
  const s = `${dentro} input[aria-label="Quantidade entregue do item ${n}"]`;
  await limpar(page, s); if (texto) await page.type(s, texto);
};
/** O botão "Entregas" da linha do empenho abre a janela das entregas dele. */
const abrirEntregas = async (page, ne) => {
  await page.evaluate((n) => {
    const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith(n)); if (!tr) throw new Error('linha não achada ' + n);
    const b = [...tr.querySelectorAll('button')].find(x => /^Entregas/.test(x.innerText.trim())); if (!b) throw new Error('botão Entregas não achado em ' + n);
    b.click();
  }, ne);
  await page.waitForSelector(JANELA_ENTREGAS(ne), { timeout: 20000 }); await espera(400);
};
const abrirEmpenhoDaLista = async (page, ne) => {
  await page.evaluate((n) => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.innerText.startsWith(n)); [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click(); }, ne);
  await page.waitForSelector(DIALOGO_DO_EMPENHO(ne), { timeout: 20000 }); await espera(400);
};
/** Na janela das entregas, o botão "Abrir" (ou "Ver") da linha da entrega `rotulo` ("Entrega 1") abre o formulário dela. */
const abrirEntregaDaLista = async (page, ne, rotulo, formulario) => {
  await page.evaluate((j, r) => {
    const d = document.querySelector(j); const tr = [...d.querySelectorAll('tbody tr')].find(x => x.children[0].innerText.trim() === r); if (!tr) throw new Error('entrega não achada ' + r);
    [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click();
  }, JANELA_ENTREGAS(ne), rotulo);
  await page.waitForSelector(formulario, { timeout: 20000 }); await espera(400);
};
/** O que o formulário de uma entrega mostra: foco, campos sem rótulo, rótulos, cabeçalhos e uma linha por item (a quantidade digitada e se o campo está travado à parte). */
const lerFormDeEntrega = (page, seletor) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const lab = [...d.querySelectorAll('label')].map(l => l.textContent.replace(/\s+/g, ' ').trim());
  const th = [...d.querySelectorAll('thead th')].map(t => t.textContent.trim());
  const linhas = [...d.querySelectorAll('tbody tr')].map(tr => { const i = tr.querySelector('input'); return { cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), qtd: i ? i.value : null, off: i ? i.disabled : null, invalido: i ? i.getAttribute('aria-invalid') : null }; });
  const semLabel = [...d.querySelectorAll('input,select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]'))).length;
  return { foco: document.activeElement === d, lab, th, linhas, semLabel, contador: ((d.querySelector('.acn-filtros .acn-ajuda') || {}).innerText || '').trim() };
}, seletor);
// L3b: as entregas do cenário. NE101 (itens 1 e 3): a entrega 1 levou os 4 do item 1 (o item 3 segue por entregar) e a entrega 2, CANCELADA, não conta;
// NE103 (adesão): uma entrega levou tudo; NE102 (atrasada) e o empenho do contrato ficam sem entrega.
const semearEntregas = (S) => {
  const g = (n, empN, numero, quando, quem, obs, linhas, extra = {}) => ({
    id: gid(n), instrumento_id: ATA, empenho_id: eid(empN), numero, data_entrega: quando, quem_recebeu: quem, observacao: obs,
    situacao: 'ativa', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_G, por: 'Fulano', acao: 'criada', itens: linhas.map(([i, q]) => `item ${i}: ${q}`) }],
    criado_por_nome: 'Fulano', criado_em: STAMP_G, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_G,
    linhas: linhas.map(([i, q], k) => ({ id: glid(n * 10 + k), entrega_id: gid(n), item_id: iid(i), quantidade: q })),
    ...extra,
  });
  S.entregas = [
    g(1, 1, 1, dia(-3), 'Maria (almoxarifado)', 'Primeira leva', [[1, 4]]),
    g(2, 1, 2, dia(-2), 'Carlos', null, [[3, 10]], { situacao: 'cancelada', motivo_cancelamento: 'Lançada no empenho errado', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_G, por: 'Fulano', acao: 'criada', itens: ['item 3: 10'] }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelada', motivo: 'Lançada no empenho errado' }] }),
    g(3, 3, 1, dia(-1), 'Equipe do Órgão Carona', null, [[1, 6]]),
  ];
  // o que o teste acrescenta "por outra pessoa" no meio do cenário (a janela aberta não sabe)
  S.entregaDeOutraPessoa = (empN, itemN, qtd, numero, n) => S.entregas.push(g(n, empN, numero, dia(-1), 'Outra pessoa', null, [[itemN, qtd]]));
};
// ── L4a: o que os cenários dos aditivos usam ──
// Os aditivos da ata (a quantidade registrada dos itens já é a de depois deles: o item 1 era 5 e o aditivo 2 somou 5; o item 2 era 6 e o 3 tirou 1; o item 3 era 200 e o 3 somou 50,5):
//   1 prazo ativo ("1º Termo Aditivo": ia até dia(-165) e foi a dia(35)) · 2 quantidade ativo (item 1 +5) · 3 quantidade ativo ("2º Termo Aditivo": item 2 −1 e item 3 +50,5)
//   4 quantidade CANCELADO (item 2 +2, "Lançado na ata errada") · 5 prazo ativo (de dia(35) a dia(200), o fim da vigência de hoje da ata).
// O contrato não tem aditivo nenhum.
const semearAditivos = (S) => {
  const l = (n, k, itemN, variacao, antes) => ({ id: alid(n * 10 + k), aditivo_id: aid(n), item_id: iid(itemN), variacao, quantidade_antes: antes, quantidade_depois: Math.round((antes + variacao) * 1000) / 1000, criado_em: STAMP_A });
  const a = (n, tipo, extra, linhas = []) => ({
    id: aid(n), instrumento_id: ATA, numero: n, tipo, identificacao: null, data_assinatura: null, observacao: null, vigencia_fim_anterior: null, vigencia_fim_nova: null,
    situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null,
    historico: [{ em: STAMP_A, por: 'Fulano', acao: 'criado' }], criado_por_nome: 'Fulano', criado_em: STAMP_A, atualizado_por_nome: 'Fulano', atualizado_em: STAMP_A,
    linhas, ...extra,
  });
  S.aditivos = [
    a(1, 'prazo', { identificacao: '1º Termo Aditivo', data_assinatura: dia(-170), observacao: 'Prorrogação por 12 meses', vigencia_fim_anterior: dia(-165), vigencia_fim_nova: dia(35) }),
    a(2, 'quantidade', { data_assinatura: dia(-60) }, [l(2, 0, 1, 5, 5)]),
    a(3, 'quantidade', { identificacao: '2º Termo Aditivo', observacao: 'Ajuste do kit e do cabo' }, [l(3, 0, 2, -1, 6), l(3, 1, 3, 50.5, 200)]),
    a(4, 'quantidade', { situacao: 'cancelado', motivo_cancelamento: 'Lançado na ata errada', cancelado_em: '2026-11-25T14:00:00+00:00', cancelado_por_nome: 'Beltrano',
      historico: [{ em: STAMP_A, por: 'Fulano', acao: 'criado' }, { em: '2026-11-25T14:00:00+00:00', por: 'Beltrano', acao: 'cancelado', motivo: 'Lançado na ata errada' }] }, [l(4, 0, 2, 2, 5)]),
    a(5, 'prazo', { vigencia_fim_anterior: dia(35), vigencia_fim_nova: dia(200) }),
  ];
};
// o oráculo da sugestão "mais 12 meses" (a conta do Postgres: `date + interval 'N months'`, o dia 31 que cai num mês curto vai para o último dia dele); a regra da tela tem teste próprio
const maisMeses = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number); const total = y * 12 + (m - 1) + n; const ano = Math.floor(total / 12), mes = total - ano * 12;
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return `${String(ano).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
};
const NOVO_ADITIVO = '[role=dialog][aria-label="Registrar aditivo"]';
/** A janela de um aditivo que já existe: o nome é o título (`Aditivo 3 "2º Termo Aditivo"`, com " · cancelado" no cancelado); as aspas do título vão dentro do seletor, por isso as aspas simples. */
const JANELA_DO_ADITIVO = (titulo) => `[role=dialog][aria-label='${titulo}']`;
/** O botão "Abrir" (ou "Ver", se está cancelado) da linha do aditivo `numero` na tabela da aba Histórico. */
const abrirAditivoDaLista = async (page, numero, janela) => {
  await page.evaluate((n) => {
    const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => new RegExp('^Aditivo ' + n + '(\\s|$)').test(x.children[0].innerText.trim())); if (!tr) throw new Error('aditivo não achado na lista: ' + n);
    [...tr.querySelectorAll('button')].find(b => /^(Abrir|Ver)$/.test(b.innerText.trim())).click();
  }, numero);
  await page.waitForSelector(janela, { timeout: 20000 }); await espera(400);
};
/** As linhas da tabela do aditivo de quantidade (a janela de registrar): o texto de cada célula, o sentido e a quantidade digitados e se a linha está marcada como problema. */
const linhasDoAditivoNovo = (page) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  return [...d.querySelectorAll('tbody tr')].map(tr => { const sel = tr.querySelector('select'), inp = tr.querySelector('input'); return { cls: tr.className, c: [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()), sentido: sel ? sel.value : null, qtd: inp ? inp.value : null, invalido: inp ? inp.getAttribute('aria-invalid') : null }; });
}, NOVO_ADITIVO);
// a mesma ideia do `lerFormDeEntrega`: foco, campos sem rótulo, rótulos, legendas e cabeçalhos da janela do aditivo
const lerJanelaDoAditivo = (page, seletor) => page.evaluate((s) => {
  const d = document.querySelector(s); if (!d) return null;
  const semLabel = [...d.querySelectorAll('input,select,textarea')].filter(c => !c.getAttribute('aria-label') && (!c.id || !d.querySelector('label[for="' + c.id + '"]')) && c.type !== 'checkbox').length;
  return {
    foco: document.activeElement === d, semLabel,
    lab: [...d.querySelectorAll('label')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
    legendas: [...d.querySelectorAll('legend')].map(x => x.innerText.trim()),
    th: [...d.querySelectorAll('thead th')].map(t => t.textContent.trim()),
    larga: d.classList.contains('acn-ct-form-larga'),
    rodape: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), off: b.disabled, title: b.getAttribute('title') || '' })),
    todosTravados: [...d.querySelectorAll('fieldset input, fieldset select, fieldset textarea')].every(c => c.matches(':disabled')),
  };
}, seletor);
// clica no chip `texto` do grupo `grupo` (os grupos "Mostrar", "Origem" e "Entrega" repetem o rótulo "Todas": o botão sozinho não diz qual)
const clicarChip = (page, grupo, texto, dentro = '.acn-ct-painel') => page.evaluate((g, t, d) => {
  const el = [...document.querySelector(d).querySelectorAll('[role="group"]')].find(x => x.getAttribute('aria-label') === g);
  if (!el) throw new Error('grupo de chips não achado: ' + g);
  const b = [...el.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t);
  if (!b) throw new Error('chip não achado: ' + t + ' em ' + g);
  b.click();
}, grupo, texto, dentro);
// os avisos (alert) do sistema, guardados pelo navegador do teste (valem também depois de um F5)
const lerAlertas = (page) => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__alertas') || '[]'); } catch (e) { return []; } });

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
      confere('as colunas: registrada, empenhada, saldo, a conta da adesão, o que já foi entregue e o valor unitário (a ata tem adesão)', JSON.stringify(cab) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Registrada', 'Empenhada', 'Saldo', 'Adesão', 'Entregue', 'Valor unit.', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Nº');
      confere('a tabela padrão mostra os 3 itens da lista (o retirado fica de fora)', l.length === 3, JSON.stringify(l));
      const c = l.map(x => x.celulas);
      confere('item 1: registrada 10, empenhada 7 (a adesão de 6 NÃO entra), saldo 3, a adesão à parte, nada entregue ainda ("0 faltam 13": a adesão também espera a entrega) e o preço', c[0][3] === '10' && c[0][4] === '7' && c[0][5] === '3' && c[0][6] === '6' && c[0][7] === '0 faltam 13' && /R\$ ?12\.500,00/.test(c[0][8]) && c[0][9] === 'Na lista', JSON.stringify(c[0]));
      confere('item 2: o empenho cancelado devolve o saldo (empenhada 0, saldo 5) e não deve entrega', c[1][3] === '5' && c[1][4] === '0' && c[1][5] === '5' && c[1][6] === '—' && c[1][7] === '—', JSON.stringify(c[1]));
      confere('item 3: quantidade com casas decimais ("250,5" − "100,25" = "150,25") e "0 faltam 100,25" de entrega', c[2][2] === 'm' && c[2][3] === '250,5' && c[2][4] === '100,25' && c[2][5] === '150,25' && c[2][7] === '0 faltam 100,25', JSON.stringify(c[2]));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar" tem Na lista 3, Retirados 1 e Todos 4', m && /Na lista\s*3/.test(m[0].t) && m[0].on && /Retirados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Retirados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Nº');
      confere('"Retirados" mostra só o item 4, apagado, com o selo "Retirado" e sem selo de esgotado', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[9] === 'Retirado' && !/Esgotado/.test(l[0].celulas[5]), JSON.stringify(l));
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
      confere('KPIs: 3 empenhos ativos (1 cancelado, 1 de adesão), 3 entregas em aberto (1 atrasada), o próximo prazo e o valor dos ativos', k.length === 4 && k[0].val === '3' && /1 cancelado · 1 de adesão/.test(k[0].sub) && k[1].rot === 'Entregas em aberto' && k[1].val === '3' && /1 atrasada: a data limite já passou/.test(k[1].sub)
        && k[2].val === br(dia(10)) && new RegExp(`2026NE000101 · em 10 dias`).test(k[2].sub) && /163\.753,13/.test(k[3].val), JSON.stringify({ k, esperadoValor }));
      const adesao = await page.evaluate(() => { const h = [...document.querySelectorAll('.acn-ct-painel h3')].find(x => /Adesões/.test(x.innerText)); const card = h && h.closest('.acn-ct-cartao'); return { achou: !!h, texto: card ? card.innerText.replace(/\s+/g, ' ') : '' }; });
      confere('o painel "Adesões (carona): conta própria" explica que a adesão não gasta o saldo e mostra os limites da ata (50% por órgão, 2 vezes no total)', adesao.achou && /não gasta o saldo da ata/.test(adesao.texto) && /50% do registrado/.test(adesao.texto) && /2 vezes o registrado/.test(adesao.texto) && /ninguém é barrado/.test(adesao.texto), adesao.texto);
      const la = await linhasDaTabela(page, 'Nº');
      confere('a adesão do item 1: 6 de 20 no total (dentro) e "Órgão Carona: 6 de 5" acima do limite por órgão, linha em alerta e selo "acima"', la && la.length === 1 && la[0].celulas[4].startsWith('6') && !/acima do limite/.test(la[0].celulas[4]) && la[0].celulas[5] === '20' && /Órgão Carona: 6 de 5/.test(la[0].celulas[6]) && /acima/.test(la[0].celulas[6]) && /alerta/.test(la[0].cls), JSON.stringify(la));
      confere('a ata aceita adesão: não há aviso vermelho de "NÃO aceita adesão"', !(await faixasVermelhas(page, '.acn-ct-painel')).some(t => /NÃO aceita adesão/.test(t)));
      const cab = await cabecalhos(page, 'Empenho (NE)');
      confere('as colunas da lista (na ata: "Origem"; a entrega logo depois da data limite; o valor só para quem vê valores)', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Origem', 'Itens', 'Recebido em', 'Data limite', 'Entrega', 'Valor', 'Situação', 'Ações']), JSON.stringify(cab));
      let l = await linhasDaTabela(page, 'Empenho (NE)');
      const porNe = (ne) => (l || []).find(x => x.celulas[0].startsWith(ne));
      confere('a lista padrão tem os 3 empenhos ativos (o cancelado fica de fora)', l.length === 3 && !porNe('2026NE000104'), JSON.stringify(l));
      const e1 = porNe('2026NE000101'), e2 = porNe('2026NE000102'), e3 = porNe('2026NE000103');
      confere('NE 101 (gerenciador): emitido em, origem, itens, recebido, data limite com a distância, "Nada entregue", valor e "Abrir" + "Entregas"', e1 && e1.celulas[0] === `2026NE000101 emitido em ${br(dia(-6))}` && e1.celulas[1] === 'Gerenciador' && e1.celulas[2] === '1: 4 un · 3: 100,25 m' && e1.celulas[3] === br(dia(-5)) && e1.celulas[4] === `${br(dia(10))} em 10 dias`
        && e1.celulas[5] === 'Nada entregue 0 de 2 itens entregues' && /R\$ ?51\.253,13/.test(e1.celulas[6]) && e1.celulas[7] === 'Ativo' && e1.celulas[8] === 'Abrir Entregas', JSON.stringify(e1));
      confere('NE 102 (participante): a origem diz o órgão, a data limite que já passou diz "há 2 dias" e a entrega diz "Atrasada" com o prazo', e2 && e2.celulas[1] === 'Participante · Prefeitura de Teste' && e2.celulas[4] === `${br(dia(-2))} há 2 dias` && e2.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias', JSON.stringify(e2));
      confere('NE 103 (adesão): a origem diz "Adesão · Órgão Carona" (a adesão também espera a entrega)', e3 && e3.celulas[1] === 'Adesão · Órgão Carona' && e3.celulas[2] === '1: 6 un' && e3.celulas[5] === 'Nada entregue 0 de 1 item entregue', JSON.stringify(e3));
      const m = await chips(page, 'Mostrar');
      confere('o filtro "Mostrar": Ativos 3, Cancelados 1, Todos 4', m && /Ativos\s*3/.test(m[0].t) && m[0].on && /Cancelados\s*1/.test(m[1].t) && /Todos\s*4/.test(m[2].t), JSON.stringify(m));
      await clicarBotao(page, 'Cancelados 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Cancelados" mostra só o 104, apagado, com o selo "Cancelado", o botão "Ver" e SEM a distância da data limite', l.length === 1 && /retirado/.test(l[0].cls) && l[0].celulas[7] === 'Cancelado' && l[0].celulas[8] === 'Ver' && l[0].celulas[4] === br(dia(-5)) && l[0].celulas[5] === '—', JSON.stringify(l));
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
      confere('o empenho abre com o que está gravado (4 do item 1 e 100,25 do item 3), o histórico dele e os quatro botões do rodapé (o das entregas fica ao lado do de cancelar)', JSON.stringify(d.qtds) === JSON.stringify(['4', '100,25']) && d.historico.length === 1 && JSON.stringify(d.rodape) === JSON.stringify(['Cancelar este empenho', 'Entregas', 'Cancelar', 'Salvar alterações']), JSON.stringify(d));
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
      confere('na lista a coluna se chama "Órgão" (e não "Origem") e não há chips de origem nem painel de adesão', JSON.stringify(cab) === JSON.stringify(['Empenho (NE)', 'Órgão', 'Itens', 'Recebido em', 'Data limite', 'Entrega', 'Valor', 'Situação', 'Ações']) && !(await chips(page, 'Origem')) && !(await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel h3')].some(h => /Adesões/.test(h.innerText)))), JSON.stringify(cab));
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('o empenho do contrato mostra o órgão do contrato, o item, a entrega ("Nada entregue") e o valor (2 × 3.500)', l.length === 1 && l[0].celulas[1] === 'Órgão Beta Teste' && l[0].celulas[2] === '1: 2 mês' && l[0].celulas[5] === 'Nada entregue 0 de 1 item entregue' && /R\$ ?7\.000,00/.test(l[0].celulas[6]), JSON.stringify(l));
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
      confere('Empenhos: sem o KPI de valor e sem a coluna "Valor" (as entregas continuam: são quantidades)', k.length === 3 && k[1].rot === 'Entregas em aberto' && cab.includes('Entrega') && !cab.includes('Valor') && !/R\$/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify({ k, cab }));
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
      // L3b: a coluna "Entregas" e o aviso do alto vêm da mesma leitura (o resumo de entregas de cada instrumento)
      const ent = await page.evaluate(() => ({
        cab: [...document.querySelectorAll('.acn-ct-cartao thead th')].map(t => t.textContent.trim()),
        celulas: [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => ({ linha: tr.innerText.replace(/\s+/g, ' '), entrega: (tr.querySelector('.acn-ct-entrega-celula') || {}).innerText || null })),
        kpi: [...document.querySelectorAll('.acn-ct-aba .acn-kpi')].map(k => ({ rot: k.querySelector('.rot').textContent.trim(), val: k.querySelector('.val').innerText.trim() })),
      }));
      const celAta = ent.celulas.find(x => /001\/2026/.test(x.linha)), celContrato = ent.celulas.find(x => /45\/2025/.test(x.linha));
      confere('a tabela tem a coluna "Entregas", logo depois da do saldo', ent.cab.includes('Entregas') && ent.cab.indexOf('Entregas') === ent.cab.indexOf('Saldo') + 1, JSON.stringify(ent.cab));
      confere('a ata mostra "1 atrasada" e "3 empenhos em aberto · prazo" do mais antigo (a data que já passou)', celAta && celAta.entrega.replace(/\s+/g, ' ') === `1 atrasada 3 empenhos em aberto · prazo ${br(dia(-2))}`, JSON.stringify(celAta));
      confere('o contrato mostra "1 empenho em aberto" e o próximo prazo, sem alerta', celContrato && celContrato.entrega.replace(/\s+/g, ' ') === `1 empenho em aberto próximo prazo ${br(dia(20))}`, JSON.stringify(celContrato));
      confere('o KPI "Com entrega atrasada" conta 1 (só a ata) e fica em vermelho', ent.kpi.some(k => k.rot === 'Com entrega atrasada' && k.val === '1') && await page.evaluate(() => { const k = [...document.querySelectorAll('.acn-ct-aba .acn-kpi')].find(x => x.querySelector('.rot').textContent.trim() === 'Com entrega atrasada'); return !!k && k.querySelector('.val').classList.contains('acn-txt-erro'); }), JSON.stringify(ent.kpi));
      await foto(page, 'lista_saldo');
      // a leitura do saldo que falha
      S.falharSaldos = true;
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.acn-ct-aba', { timeout: 40000 });
      await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1500);
      const f = await page.evaluate(() => ({ faixa: [...document.querySelectorAll('.acn-ct-aba .acn-faixa')].map(x => x.innerText.replace(/\s+/g, ' ')), celulas: [...document.querySelectorAll('.acn-ct-saldo')].map(td => td.innerText.trim()), entregas: [...document.querySelectorAll('.acn-ct-entrega-celula')].map(td => td.innerText.trim()) }));
      confere('se o saldo não puder ser lido a lista avisa e mostra "—" (não diz "sem itens")', f.faixa.some(t => /saldo/i.test(t)) && f.celulas.length > 0 && f.celulas.every(c => c === '—'), JSON.stringify(f));
      confere('e o mesmo vale para as entregas: a faixa diz que não deu para ler as entregas e a coluna mostra "—" (nunca "Tudo entregue")', f.faixa.some(t => /entregas/i.test(t) && /não quer dizer que não haja empenho nem entrega/.test(t)) && f.entregas.length > 0 && f.entregas.every(c => c === '—'), JSON.stringify(f));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // L3b — as ENTREGAS de cada empenho (E1 a E6)
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E1 Entregas, leitura: a coluna e o filtro "Entrega", os números do alto, "Entregue" nos itens e a janela das entregas', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const k = await kpis(page);
      const vermelho = await page.evaluate(() => document.querySelectorAll('.acn-ct-painel .acn-kpi')[1].querySelector('.val').classList.contains('acn-txt-erro'));
      confere('KPIs: 2 entregas em aberto (o 101, parcial, e o 102, atrasado), o número em vermelho, e o próximo prazo é o do 101 (o 103 já foi todo entregue)',
        k[1].rot === 'Entregas em aberto' && k[1].val === '2' && /1 atrasada: a data limite já passou/.test(k[1].sub) && vermelho && k[2].val === br(dia(10)) && k[2].sub === '2026NE000101 · em 10 dias', JSON.stringify({ k, vermelho }));
      let l = await linhasDaTabela(page, 'Empenho (NE)');
      const porNe = (ne) => (l || []).find(x => x.celulas[0].startsWith(ne));
      const e1 = porNe('2026NE000101'), e2 = porNe('2026NE000102'), e3 = porNe('2026NE000103');
      confere('NE 101: "Parcial" (1 de 2 itens entregues) e o botão diz quantas entregas valem ("Entregas (1)": a cancelada não conta)', e1 && e1.celulas[5] === 'Parcial 1 de 2 itens entregues' && e1.celulas[8] === 'Abrir Entregas (1)', JSON.stringify(e1));
      confere('NE 102: "Atrasada", 0 de 1 item entregue, com o prazo "há 2 dias"; sem entrega ainda o botão é só "Entregas"', e2 && e2.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias' && e2.celulas[8] === 'Abrir Entregas', JSON.stringify(e2));
      confere('NE 103 (adesão): "Entregue" com o dia da última entrega, e a data limite já não diz "em 30 dias" (empenho todo entregue não tem prazo a cuidar)', e3 && e3.celulas[5] === `Entregue última entrega em ${br(dia(-1))}` && e3.celulas[4] === br(dia(30)) && e3.celulas[8] === 'Abrir Entregas (1)', JSON.stringify(e3));
      const ce = await chips(page, 'Entrega');
      confere('o filtro "Entrega" conta Em aberto 2, Atrasadas 1 e Entregues 1', ce && ce.length === 4 && ce[0].t === 'Todas' && ce[0].on && ce[1].t === 'Em aberto 2' && ce[2].t === 'Atrasadas 1' && ce[3].t === 'Entregues 1', JSON.stringify(ce));
      await clicarChip(page, 'Entrega', 'Em aberto 2'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Em aberto" mostra o 101 e o 102 (e o contador diz "2 empenhos de 4")', l.length === 2 && !!porNe('2026NE000101') && !!porNe('2026NE000102') && /2 empenhos de 4/.test(await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText)), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Atrasadas 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Atrasadas" mostra só o 102', l.length === 1 && l[0].celulas[0].startsWith('2026NE000102'), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Entregues 1'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Entregues" mostra só o 103', l.length === 1 && l[0].celulas[0].startsWith('2026NE000103'), JSON.stringify(l));
      await clicarChip(page, 'Entrega', 'Todas'); await clicarChip(page, 'Mostrar', 'Cancelados 1'); await clicarChip(page, 'Entrega', 'Em aberto 2'); await espera(300);
      confere('o empenho cancelado não deve entrega: "Cancelados" com "Em aberto" não mostra nada', (await linhasDaTabela(page, 'Empenho (NE)')) === null && /Nenhum empenho com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      l = await linhasDaTabela(page, 'Empenho (NE)');
      confere('"Limpar filtros" volta aos 3 empenhos ativos', l && l.length === 3, JSON.stringify(l));
      // os itens: o que cada um já entregou, somando os empenhos ativos
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const it = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('"Itens e saldo", coluna "Entregue": item 1 "10 faltam 3" (o 102 ainda deve 3), item 2 "—" (só o cancelado o pedia) e item 3 "0 faltam 100,25" (a entrega cancelada não conta)', it[0][7] === '10 faltam 3' && it[1][7] === '—' && it[2][7] === '0 faltam 100,25', JSON.stringify(it));
      confere('as colunas do saldo não mudaram com as entregas (item 1: empenhada 7 e saldo 3)', it[0][4] === '7' && it[0][5] === '3', JSON.stringify(it[0]));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      // a janela das entregas do 101
      await abrirEntregas(page, '2026NE000101');
      const J = JANELA_ENTREGAS('2026NE000101');
      const resumo = await page.$eval(`${J} .acn-ct-entrega-resumo`, e => e.innerText.replace(/\s+/g, ' ').trim());
      confere('a janela do 101 diz "Parcial", a data limite com a distância, quando recebemos o empenho e o local', resumo === `Parcial Data limite ${br(dia(10))} (em 10 dias) · recebido em ${br(dia(-5))} · Florianópolis/SC`, resumo);
      const falta = (await linhasDaTabela(page, 'Nº', J)).map(x => x.celulas);
      confere('"O que falta entregar": o item 1 já foi todo entregue (selo "Entregue") e o item 3 ainda falta tudo (100,25)', JSON.stringify(falta) === JSON.stringify([['1', 'Carreta reboque para UTV', 'un', '4', '4', 'Entregue'], ['3', 'Cabo de aço 6 mm', 'm', '100,25', '0', '100,25']]), JSON.stringify(falta));
      const reg = await linhasDaTabela(page, 'Entrega', J);
      confere('"Entregas registradas": a 1 (ativa, com quem recebeu e a observação, "Abrir") e a 2 (cancelada, apagada, só "Ver")', reg && reg.length === 2 && JSON.stringify(reg[0].celulas) === JSON.stringify(['Entrega 1', br(dia(-3)), 'Maria (almoxarifado) Primeira leva', '1: 4 un', 'Ativa', 'Abrir'])
        && JSON.stringify(reg[1].celulas) === JSON.stringify(['Entrega 2', br(dia(-2)), 'Carlos', '3: 10 m', 'Cancelada', 'Ver']) && /retirado/.test(reg[1].cls), JSON.stringify(reg));
      const rod = await botoes(page, `${J} .acn-modal-rodape`);
      confere('o rodapé tem "Fechar" e "Registrar entrega" (liberado: o 101 ainda tem item por entregar)', JSON.stringify(rod) === JSON.stringify([{ t: 'Fechar', off: false }, { t: 'Registrar entrega', off: false }]), JSON.stringify(rod));
      await foto(page, 'entregas_lista');
      await clicarBotao(page, 'Fechar', `${J} .acn-modal-rodape`); await espera(300);
      confere('"Fechar" fecha a janela das entregas', !(await page.$(J)));
      // o 103, todo entregue: nada a registrar
      await abrirEntregas(page, '2026NE000103');
      const J3 = JANELA_ENTREGAS('2026NE000103');
      const r3 = await page.evaluate((j) => { const d = document.querySelector(j); return { selo: d.querySelector('.acn-ct-entrega-resumo').innerText.replace(/\s+/g, ' ').trim(), rodape: d.querySelector('.acn-modal-rodape').innerText.replace(/\s+/g, ' '), botao: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => ({ t: b.innerText.trim(), off: b.disabled })) }; }, J3);
      confere('o 103, todo entregue: o selo diz "Entregue", o rodapé explica que não há o que registrar e o botão "Registrar entrega" fica desligado', /^Entregue /.test(r3.selo) && /Tudo o que o empenho pediu já foi entregue\./.test(r3.rodape) && r3.botao.some(b => b.t === 'Registrar entrega' && b.off), JSON.stringify(r3));
      await clicarBotao(page, 'Fechar', `${J3} .acn-modal-rodape`); await espera(300);
      // o 102, sem nenhuma entrega
      await abrirEntregas(page, '2026NE000102');
      const t2 = await page.$eval(JANELA_ENTREGAS('2026NE000102'), e => e.innerText.replace(/\s+/g, ' '));
      confere('o 102, sem nenhuma entrega: o selo "Atrasada" com "há 2 dias" e o convite para registrar a primeira', /Atrasada Data limite .* \(há 2 dias\)/.test(t2) && /Nenhuma entrega registrada ainda\./.test(t2), t2.slice(0, 400));
      confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E2 Registrar entrega: o que falta ao vivo, o que a tela recusa, os avisos do dia, o que vai ao banco e o que a tela faz com a resposta', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // ── a entrega parcial do 101 ──
      const NE = '2026NE000101', LISTA = JANELA_ENTREGAS(NE), FORM = FORM_ENTREGA_NOVA(NE);
      await abrirEntregas(page, NE);
      await clicarBotao(page, 'Registrar entrega', LISTA);
      await page.waitForSelector(FORM, { timeout: 20000 }); await espera(400);
      const f0 = await lerFormDeEntrega(page, FORM);
      confere('o formulário abre com o foco nele e todo campo com rótulo; os campos são o dia, quem recebeu e a observação', f0.foco && f0.semLabel === 0 && JSON.stringify(f0.lab) === JSON.stringify(['Dia da entrega *', 'Quem recebeu no órgão', 'Observação']), JSON.stringify(f0));
      confere('o dia vem com hoje e a tabela tem Pedido, Entregue, Falta, Quantidade e Sobra', (await valorDe(page, 'Dia da entrega *', FORM)) === dia(0) && JSON.stringify(f0.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Pedido', 'Entregue', 'Falta', 'Quantidade', 'Sobra']), JSON.stringify(f0.th));
      confere('o item 1, que já foi todo entregue, vem apagado, com o selo "Entregue" e o campo travado; o item 3 mostra que falta 100,25', f0.linhas.length === 2 && /retirado/.test(f0.linhas[0].cls) && f0.linhas[0].off === true && /Entregue/.test(f0.linhas[0].c[1]) && f0.linhas[0].c[5] === '0'
        && f0.linhas[1].off === false && f0.linhas[1].c[3] === '100,25' && f0.linhas[1].c[4] === '0' && f0.linhas[1].c[5] === '100,25', JSON.stringify(f0.linhas));
      await foto(page, 'entrega_nova');
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      let f = await faixasVermelhas(page, FORM);
      confere('sem nenhuma quantidade a tela pede ao menos um item e NÃO chama o banco', f.some(t => /Escolha ao menos um item para a entrega e diga a quantidade\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(f));
      // o atalho e a limpeza
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM); await espera(300);
      let v = await lerFormDeEntrega(page, FORM);
      confere('"Entregou tudo o que faltava" preenche só o item que ainda falta (100,25), a sobra vai a 0 e o contador diz "1 item nesta entrega"', v.linhas[0].qtd === '' && v.linhas[1].qtd === '100,25' && v.linhas[1].c[7] === '0' && v.contador === '1 item nesta entrega', JSON.stringify(v));
      await clicarBotao(page, 'Limpar quantidades', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      confere('"Limpar quantidades" esvazia o campo e o contador volta a "0 itens nesta entrega"', v.linhas[1].qtd === '' && v.contador === '0 itens nesta entrega', JSON.stringify(v));
      // o que a tela recusa
      await quantidadeEntregue(page, 3, '1,2,3', FORM); await espera(300);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      f = await faixasVermelhas(page, FORM); v = await lerFormDeEntrega(page, FORM);
      confere('quantidade "1,2,3": a tela explica que não é um número, a sobra diz "número inválido" e nada vai ao banco', f.some(t => /A quantidade "1,2,3" do Item 3 \(Cabo de aço 6 mm\) não é um número válido\./.test(t)) && v.linhas[1].c[7] === 'número inválido' && v.linhas[1].invalido === 'true' && gravadas(gravacoes).length === 0, JSON.stringify({ f, linhas: v.linhas }));
      await quantidadeEntregue(page, 3, '0', FORM);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('quantidade 0 é recusada ("tem de ser maior que zero")', (await faixasVermelhas(page, FORM)).some(t => /A quantidade do Item 3 \(Cabo de aço 6 mm\) tem de ser maior que zero\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(await faixasVermelhas(page, FORM)));
      await quantidadeEntregue(page, 3, '120', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      const vivas = await faixasVermelhas(page, FORM);
      confere('entregar 120 de um item que falta 100,25: a linha fica em alerta, a sobra diz "passa 19,75" e a faixa diz quanto falta (a conta do banco)', /alerta/.test(v.linhas[1].cls) && v.linhas[1].c[7] === 'passa 19,75' && v.linhas[1].invalido === 'true'
        && vivas.some(t => /Passou do que falta entregar do empenho 2026NE000101\. Item 3 \(Cabo de aço 6 mm\): você entrega 120 m e faltam 100,25 m\./.test(t)), JSON.stringify({ linhas: v.linhas, vivas }));
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('gravar assim é recusado na tela (nada vai ao banco)', gravadas(gravacoes).length === 0 && chamadas(S, 'entrega').length === 0);
      await quantidadeEntregue(page, 3, '50,5', FORM); await espera(300);
      v = await lerFormDeEntrega(page, FORM);
      confere('com 50,5 a sobra é 49,75, sem alerta, e o contador diz "1 item nesta entrega"', v.linhas[1].c[7] === '49,75' && !/alerta/.test(v.linhas[1].cls) && v.contador === '1 item nesta entrega', JSON.stringify(v));
      // o dia: antes de recebermos o empenho só avisa; depois de hoje a tela recusa
      const dDia = await campo(page, 'Dia da entrega *', FORM);
      await definir(page, dDia, dia(-9)); await espera(300);
      f = await faixasVermelhas(page, FORM);
      confere('o dia antes de recebermos o empenho só AVISA, em vermelho: "antes do dia em que recebemos o empenho" e "só avisa: a entrega grava mesmo assim"',
        f.some(t => t.includes(`A data da entrega (${br(dia(-9))}) é antes do dia em que recebemos o empenho (${br(dia(-5))}). Confira as datas.`) && /Isto só avisa: a entrega grava mesmo assim\./.test(t)), JSON.stringify(f));
      await definir(page, dDia, dia(1)); await espera(200);
      await clicarBotao(page, 'Registrar entrega', FORM); await espera(300);
      confere('o dia de amanhã é recusado na tela ("é depois de hoje") e nada vai ao banco', (await faixasVermelhas(page, FORM)).some(t => /é depois de hoje\. Registre a entrega no dia em que ela acontecer\./.test(t)) && gravadas(gravacoes).length === 0, JSON.stringify(await faixasVermelhas(page, FORM)));
      await definir(page, dDia, dia(-1)); await espera(200);
      await digitar(page, 'Quem recebeu no órgão', 'João da Silva', FORM);
      await digitar(page, 'Observação', 'conferido no teste', FORM);
      await foto(page, 'entrega_preenchida');
      await clicarBotao(page, 'Registrar entrega', FORM);
      await esperarSumir(page, FORM); await espera(400);
      confere('o aviso verde "Entrega registrada." aparece quando o banco confirma', (await toasts(page)).some(t => /Entrega registrada\./.test(t)), JSON.stringify(await toasts(page)));
      const gr = gravadas(gravacoes).filter(g => /licitacao_entrega_gravar/.test(g.url));
      confere('UMA gravação, pela função do banco, e nenhuma outra', gr.length === 1 && gravadas(gravacoes).length === 1, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const c = JSON.parse(gr[0].corpo), p = c.p_dados;
      confere('o que vai ao banco: entrega nova (sem id e sem carimbo), o empenho, o dia, quem recebeu, a observação e o item com a quantidade em ponto decimal',
        c.p_id === null && c.p_atualizado_em === null && p.empenho_id === eid(1) && p.data_entrega === dia(-1) && p.quem_recebeu === 'João da Silva' && p.observacao === 'conferido no teste' && JSON.stringify(p.itens) === JSON.stringify([{ item_id: iid(3), quantidade: '50.5' }]), JSON.stringify(c));
      await espera(600);
      const reg = await linhasDaTabela(page, 'Entrega', LISTA);
      confere('a janela das entregas releu: a entrega 3 é a nova (a 2, cancelada, fica por último), com o item e a quantidade', reg && reg.length === 3 && JSON.stringify(reg.map(x => x.celulas[0])) === JSON.stringify(['Entrega 1', 'Entrega 3', 'Entrega 2'])
        && JSON.stringify(reg[1].celulas) === JSON.stringify(['Entrega 3', br(dia(-1)), 'João da Silva conferido no teste', '3: 50,5 m', 'Ativa', 'Abrir']), JSON.stringify(reg));
      const falta = (await linhasDaTabela(page, 'Nº', LISTA)).map(x => x.celulas);
      confere('e o que falta do item 3 caiu para 49,75', falta[1][4] === '50,5' && falta[1][5] === '49,75', JSON.stringify(falta));
      confere('sem aviso nenhum: o dia está dentro do prazo e o empenho ainda não ficou todo entregue', await page.evaluate((j) => !/foi gravada/.test(document.querySelector(j).innerText), LISTA));
      await clicarBotao(page, 'Fechar', `${LISTA} .acn-modal-rodape`); await espera(300);
      // ── a entrega que fecha o 102, depois do prazo ──
      const NE2 = '2026NE000102', LISTA2 = JANELA_ENTREGAS(NE2), FORM2 = FORM_ENTREGA_NOVA(NE2);
      await abrirEntregas(page, NE2);
      await clicarBotao(page, 'Registrar entrega', LISTA2);
      await page.waitForSelector(FORM2, { timeout: 20000 }); await espera(400);
      const aviso0 = await faixasVermelhas(page, FORM2);
      confere('o 102 venceu há 2 dias: ao abrir, a tela já avisa que hoje é "depois da data limite" (2 dias de atraso)', aviso0.some(t => t.includes(`A entrega foi depois da data limite do empenho (${br(dia(-2))}): 2 dias de atraso.`)), JSON.stringify(aviso0));
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM2); await espera(300);
      await digitar(page, 'Quem recebeu no órgão', 'Equipe da Prefeitura', FORM2);
      await clicarBotao(page, 'Registrar entrega', FORM2);
      await esperarSumir(page, FORM2); await espera(500);
      const av = await page.evaluate((j) => { const d = document.querySelector(j); const fx = [...d.querySelectorAll('.acn-faixa')].find(x => /foi gravada/.test(x.innerText)); return fx ? { tom: fx.className, texto: fx.innerText.replace(/\s+/g, ' '), itens: [...fx.querySelectorAll('li')].map(li => li.innerText.trim()), botao: [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; }, LISTA2);
      confere('o aviso do banco aparece em vermelho na janela: "A entrega 1 foi gravada, mas atenção", o atraso em dias e "o empenho ficou todo entregue", com "Entendi"',
        av && /tom-erro/.test(av.tom) && /A entrega 1 foi gravada, mas atenção\./.test(av.texto) && av.itens.length === 1 && /2 dias de atraso/.test(av.itens[0]) && /O empenho 2026NE000102 ficou todo entregue\./.test(av.texto) && av.botao.includes('Entendi'), JSON.stringify(av));
      await clicarBotao(page, 'Entendi', LISTA2); await espera(300);
      confere('"Entendi" dispensa o aviso', await page.evaluate((j) => !/foi gravada/.test(document.querySelector(j).innerText), LISTA2));
      const p2 = chamadas(S, 'entrega')[1].corpo;
      confere('o que foi ao banco: o empenho 102, o dia de hoje e o item 1 com 3 (tudo o que faltava)', p2.p_dados.empenho_id === eid(2) && p2.p_dados.data_entrega === dia(0) && JSON.stringify(p2.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '3' }]), JSON.stringify(p2));
      await clicarBotao(page, 'Fechar', `${LISTA2} .acn-modal-rodape`); await espera(400);
      // ── o que a página mostra depois ──
      const k = await kpis(page);
      confere('a página relida: 1 entrega em aberto (só o 101), "nenhuma atrasada" e o número já não fica vermelho', k[1].val === '1' && k[1].sub === 'nenhuma atrasada' && !(await page.evaluate(() => document.querySelectorAll('.acn-ct-painel .acn-kpi')[1].querySelector('.val').classList.contains('acn-txt-erro'))), JSON.stringify(k[1]));
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      const r2 = l.find(x => x.celulas[0].startsWith('2026NE000102')), r1 = l.find(x => x.celulas[0].startsWith('2026NE000101'));
      confere('o 102 agora é "Entregue" (última entrega hoje) e o 101 segue "Parcial", com 2 entregas valendo', r2.celulas[5] === `Entregue última entrega em ${br(dia(0))}` && r2.celulas[8] === 'Abrir Entregas (1)' && r1.celulas[5] === 'Parcial 1 de 2 itens entregues' && r1.celulas[8] === 'Abrir Entregas (2)', JSON.stringify({ r1, r2 }));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      const it = (await linhasDaTabela(page, 'Nº')).map(x => x.celulas);
      confere('nos itens: o item 1 já entregou tudo ("13", sem "faltam") e o item 3 mostra "50,5 faltam 49,75"', it[0][7] === '13' && it[2][7] === '50,5 faltam 49,75', JSON.stringify(it));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      const hist = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o Histórico da ata registra as duas entregas, sem dinheiro', /ZZTESTE registrou a entrega 3 do empenho 2026NE000101 \(1 item\)/.test(hist) && /ZZTESTE registrou a entrega 1 do empenho 2026NE000102 \(1 item\)/.test(hist) && !/R\$/.test(hist), hist.slice(0, 400));
      confere('só duas gravações no total, as duas pela função das entregas', gravadas(gravacoes).length === 2 && gravadas(gravacoes).every(g => /licitacao_entrega_gravar/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E3 Corrigir e cancelar uma entrega: o que abre, o que se recusa, o que vai ao banco, o conflito, o saldo velho (LG030) e o cancelamento com motivo', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const NE = '2026NE000101', LISTA = JANELA_ENTREGAS(NE), F1 = FORM_ENTREGA(1, NE);
      await abrirEntregas(page, NE);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      const f0 = await lerFormDeEntrega(page, F1);
      const dados = [await valorDe(page, 'Dia da entrega *', F1), await valorDe(page, 'Quem recebeu no órgão', F1), await valorDe(page, 'Observação', F1)];
      confere('a entrega 1 abre com o que está gravado: o dia, quem recebeu, a observação e os 4 do item 1 (sem ela, faltariam 4: a sobra é 0)', JSON.stringify(dados) === JSON.stringify([dia(-3), 'Maria (almoxarifado)', 'Primeira leva'])
        && f0.linhas[0].qtd === '4' && f0.linhas[0].c[4] === '0' && f0.linhas[0].c[5] === '4' && f0.linhas[0].c[7] === '0', JSON.stringify({ dados, linhas: f0.linhas }));
      const hist0 = await page.$$eval(`${F1} .acn-ct-historico li`, els => els.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
      const rod0 = (await botoes(page, `${F1} .acn-modal-rodape`)).map(b => b.t);
      confere('o histórico da entrega mostra o registro (quem e o quê) e o rodapé tem "Cancelar esta entrega", "Cancelar" e "Salvar alterações"', hist0.length === 1 && /Fulano registrou a entrega: item 1: 4/.test(hist0[0]) && JSON.stringify(rod0) === JSON.stringify(['Cancelar esta entrega', 'Cancelar', 'Salvar alterações']), JSON.stringify({ hist0, rod0 }));
      await foto(page, 'entrega_aberta');
      await quantidadeEntregue(page, 1, '5', F1); await espera(300);
      await clicarBotao(page, 'Salvar alterações', F1); await espera(300);
      confere('corrigir para 5 (faltam 4 sem esta entrega) é recusado na tela, com a conta do banco', (await faixasVermelhas(page, F1)).some(t => /Passou do que falta entregar do empenho 2026NE000101\. Item 1 \(Carreta reboque para UTV\): você entrega 5 un e faltam 4 un\./.test(t)) && chamadas(S, 'entrega').length === 0);
      await quantidadeEntregue(page, 1, '3', F1);
      await quantidadeEntregue(page, 3, '10', F1);
      await digitar(page, 'Quem recebeu no órgão', 'João', F1);
      await clicarBotao(page, 'Salvar alterações', F1);
      await esperarSumir(page, F1); await espera(500);
      const ch = chamadas(S, 'entrega');
      confere('o que vai ao banco: o código da entrega e o carimbo que a tela leu (a trava de quem mexeu antes), SEM o código do empenho, e as duas linhas',
        ch.length === 1 && ch[0].corpo.p_id === gid(1) && ch[0].corpo.p_atualizado_em === STAMP_G && !('empenho_id' in ch[0].corpo.p_dados) && ch[0].corpo.p_dados.data_entrega === dia(-3) && ch[0].corpo.p_dados.quem_recebeu === 'João'
        && JSON.stringify(ch[0].corpo.p_dados.itens) === JSON.stringify([{ item_id: iid(1), quantidade: '3' }, { item_id: iid(3), quantidade: '10' }]), JSON.stringify(ch));
      confere('o aviso verde diz "Entrega corrigida."', (await toasts(page)).some(t => /Entrega corrigida\./.test(t)), JSON.stringify(await toasts(page)));
      let reg = await linhasDaTabela(page, 'Entrega', LISTA);
      let falta = (await linhasDaTabela(page, 'Nº', LISTA)).map(x => x.celulas);
      confere('a janela das entregas releu: a entrega 1 agora leva "1: 3 un · 3: 10 m", quem recebeu "João", e falta 1 do item 1 e 90,25 do item 3', reg[0].celulas[3] === '1: 3 un · 3: 10 m' && /^João /.test(reg[0].celulas[2])
        && falta[0][4] === '3' && falta[0][5] === '1' && falta[1][4] === '10' && falta[1][5] === '90,25', JSON.stringify({ reg, falta }));
      // salvar sem mudar nada
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      await clicarBotao(page, 'Salvar alterações', F1);
      await esperarSumir(page, F1); await espera(500);
      confere('salvar sem mudar nada diz "Nada mudou nesta entrega."', (await toasts(page)).some(t => /Nada mudou nesta entrega\./.test(t)) && chamadas(S, 'entrega').length === 2, JSON.stringify(await toasts(page)));
      // outra pessoa mexeu (LG003)
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      await digitar(page, 'Observação', 'mudei isto', F1);
      S.respostaDaProximaEntrega = { ok: false, codigo: 'LG003', erro: 'Outra pessoa mexeu nesta entrega depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', F1); await espera(800);
      const r = await page.evaluate((s) => { const fx = document.querySelector(s + ' .acn-faixa.tom-erro'); return { texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, F1);
      confere('o banco diz que outra pessoa mexeu: a faixa traz a mensagem e o botão "Fechar e ler de novo" (não o de atualizar saldos)', /Outra pessoa mexeu nesta entrega/.test(r.texto) && r.botoes.includes('Fechar e ler de novo') && !r.botoes.includes('Atualizar os saldos'), JSON.stringify(r));
      await clicarBotao(page, 'Fechar e ler de novo', F1); await espera(900);
      confere('"Fechar e ler de novo" fecha o formulário e deixa a janela das entregas aberta, relida', !(await page.$(F1)) && !!(await page.$(LISTA)));
      // saldo velho (LG030): "outra pessoa" entregou no meio tempo
      await clicarBotao(page, 'Registrar entrega', LISTA);
      const FN = FORM_ENTREGA_NOVA(NE);
      await page.waitForSelector(FN, { timeout: 20000 }); await espera(400);
      await quantidadeEntregue(page, 3, '50', FN); await espera(300);
      confere('com a falta de 90,25 na tela, entregar 50 está liberado (sem alerta)', !(await page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].some(t => /alerta/.test(t.className)), FN)));
      S.respostaDaProximaEntrega = { ok: false, codigo: 'LG030', erro: 'Passou do que falta entregar do empenho 2026NE000101. Item 3 (Cabo de aço 6 mm): você entrega 50 m e faltam 20 m.', reler: false };
      S.aoRecusarEntrega = () => S.entregaDeOutraPessoa(1, 3, 70.25, 9, 80);
      await clicarBotao(page, 'Registrar entrega', FN); await espera(900);
      const r2 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, FN);
      confere('o banco recusou com a falta de verdade (LG030): a mensagem dele em vermelho, com "Atualizar os saldos" (e não "Fechar e ler de novo")', r2.aberto && /você entrega 50 m e faltam 20 m/.test(r2.texto) && r2.botoes.includes('Atualizar os saldos') && !r2.botoes.includes('Fechar e ler de novo'), JSON.stringify(r2));
      await clicarBotao(page, 'Atualizar os saldos', FN); await espera(1200);
      const d2 = await lerFormDeEntrega(page, FN);
      confere('depois de "Atualizar os saldos": a falta do item 3 virou 20, o "50" digitado continua e a linha mostra "passa 30"', d2 && d2.linhas[1].c[5] === '20' && d2.linhas[1].qtd === '50' && d2.linhas[1].c[7] === 'passa 30', JSON.stringify(d2 && d2.linhas));
      await foto(page, 'entrega_saldo_velho');
      await quantidadeEntregue(page, 3, '20', FN); await espera(300);
      confere('corrigindo para o que falta (20) a linha sai do alerta', !(await page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].some(t => /alerta/.test(t.className)), FN)));
      confere('foi uma só tentativa de gravar a entrega nova (a segunda não aconteceu)', chamadas(S, 'entrega').filter(c => c.corpo.p_id === null).length === 1);
      await clicarBotao(page, 'Cancelar', `${FN} .acn-modal-rodape`); await espera(300);
      // cancelar a entrega 1, com motivo
      await abrirEntregaDaLista(page, NE, 'Entrega 1', F1);
      const stamp = S.entregas.find(g => g.id === gid(1)).atualizado_em;
      await clicarBotao(page, 'Cancelar esta entrega', F1);
      await esperarPergunta(page);
      confere('a pergunta do cancelamento diz o número da entrega e do empenho e que o que ela entregou volta a faltar', /Cancelar a entrega 1 do empenho 2026NE000101\?/.test(await page.$eval('.acn-dialogo', e => e.getAttribute('aria-label'))) && /O que ela tinha entregue volta a faltar/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', (await faixasVermelhas(page, F1)).some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar_entrega').length === 0);
      await clicarBotao(page, 'Cancelar esta entrega', F1);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançada por engano');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, F1); await espera(500);
      const cc = chamadas(S, 'cancelar_entrega');
      confere('o que vai ao banco: o código da entrega, o motivo e o carimbo que a tela leu', cc.length === 1 && cc[0].corpo.p_id === gid(1) && cc[0].corpo.p_motivo === 'Lançada por engano' && cc[0].corpo.p_atualizado_em === stamp, JSON.stringify({ cc, stamp }));
      confere('o aviso verde diz que o que ela tinha entregue voltou a faltar', (await toasts(page)).some(t => /Entrega 1 cancelada: o que ela tinha entregue voltou a faltar\./.test(t)), JSON.stringify(await toasts(page)));
      reg = await linhasDaTabela(page, 'Entrega', LISTA);
      confere('na lista a entrega 1 agora é "Cancelada", com "Ver"', reg.some(x => x.celulas[0] === 'Entrega 1' && x.celulas[4] === 'Cancelada' && x.celulas[5] === 'Ver'), JSON.stringify(reg));
      const FC = FORM_ENTREGA(1, NE, true);
      await abrirEntregaDaLista(page, NE, 'Entrega 1', FC);
      const ro = await page.evaluate((s) => { const d = document.querySelector(s); const controles = [...d.querySelectorAll('input,select,textarea')]; return { todosTravados: controles.every(c => c.matches(':disabled')), n: controles.length, rodape: [...d.querySelectorAll('.acn-modal-rodape button')].map(b => b.innerText.trim()), faixa: (d.querySelector('.acn-faixa.tom-erro') || {}).innerText || '' }; }, FC);
      confere('a entrega cancelada só se lê: todos os campos travados, só o botão "Fechar" e a faixa com o motivo e quem cancelou', ro.todosTravados && ro.n > 3 && JSON.stringify(ro.rodape) === JSON.stringify(['Fechar']) && /Entrega cancelada/.test(ro.faixa) && /por ZZTESTE/.test(ro.faixa) && /Motivo: Lançada por engano\./.test(ro.faixa), JSON.stringify(ro));
      await foto(page, 'entrega_cancelada');
      await clicarBotao(page, 'Fechar', `${FC} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA} .acn-modal-rodape`); await espera(400);
      const l = await linhasDaTabela(page, 'Empenho (NE)');
      const e1 = l.find(x => x.celulas[0].startsWith(NE));
      confere('na lista de empenhos o 101 conta só as entregas que valem: a cancelada saiu do número e os dois itens voltaram a faltar', e1.celulas[5] === 'Parcial 0 de 2 itens entregues' && e1.celulas[8] === 'Abrir Entregas (1)', JSON.stringify(e1));
      confere('cinco gravações no total (a correção, a que não mudou nada, o conflito, o saldo velho e o cancelamento), todas pelas funções das entregas', gravadas(gravacoes).length === 5 && gravadas(gravacoes).every(g => /licitacao_entrega_(gravar|cancelar)/.test(g.url)), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E4 O empenho com entrega não se cancela nem pede menos do que já foi entregue (LE042 e LE043): a tela explica antes e o banco recusa se a janela estava velha', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      // ── A: a página já sabe das entregas do 101 ──
      const NE = '2026NE000101', D = DIALOGO_DO_EMPENHO(NE);
      await abrirEmpenhoDaLista(page, NE);
      const rod = (await botoes(page, `${D} .acn-modal-rodape`)).map(b => b.t);
      confere('o empenho com entrega ativa mostra "Entregas (1)" ao lado de "Cancelar este empenho"', JSON.stringify(rod) === JSON.stringify(['Cancelar este empenho', 'Entregas (1)', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod));
      await clicarBotao(page, 'Cancelar este empenho', D); await espera(500);
      const semPergunta = !(await page.$('.acn-dialogo'));
      const f1 = await page.evaluate((s) => { const fx = document.querySelector(s + ' .acn-faixa.tom-erro'); return { texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D);
      confere('"Cancelar este empenho" não chega a perguntar o motivo: a faixa vermelha explica (já tem entrega registrada, cancele as entregas primeiro) e oferece "Ver as entregas"; nada vai ao banco',
        semPergunta && /O empenho 2026NE000101 já tem entrega registrada\. Cancele as entregas dele primeiro \(cada uma com o motivo\) e depois cancele o empenho\./.test(f1.texto) && f1.botoes.includes('Ver as entregas') && chamadas(S, 'cancelar').length === 0, JSON.stringify(f1));
      await foto(page, 'empenho_com_entrega');
      await quantidadeDoItem(page, 1, '3', D); await espera(300);
      await clicarBotao(page, 'Salvar alterações', D); await espera(400);
      const f2 = await faixasVermelhas(page, D);
      confere('baixar o item 1 para 3 quando 4 já foram entregues é recusado na tela, com a explicação, e nada vai ao banco', f2.some(t => /O Item 1 \(Carreta reboque para UTV\) já teve 4 un entregues: o empenho não pode pedir menos que isso\. Se a entrega foi lançada por engano, cancele a entrega\./.test(t)) && chamadas(S, 'empenho').length === 0, JSON.stringify(f2));
      await clicarBotao(page, 'Entregas (1)', D); await espera(500);
      await page.waitForSelector('.acn-dialogo', { timeout: 5000 });
      confere('ver as entregas com o que foi digitado ainda não gravado pergunta antes ("se perde")', /O que foi digitado ainda não foi gravado e se perde/.test(await page.$eval('.acn-dialogo', e => e.innerText)));
      // a pergunta fala em "se perde": o sistema a pinta como perigo e o botão diz "Sim, continuar"
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(700);
      confere('confirmando, a janela do empenho fecha e abre a das entregas dele', !(await page.$(D)) && !!(await page.$(JANELA_ENTREGAS(NE))));
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS(NE)} .acn-modal-rodape`); await espera(300);
      await abrirEmpenhoDaLista(page, NE);
      await clicarBotao(page, 'Cancelar este empenho', D); await espera(400);
      await clicarBotao(page, 'Ver as entregas', D); await espera(700);
      confere('o botão "Ver as entregas" da faixa leva direto à janela das entregas (sem nada digitado, não pergunta)', !(await page.$(D)) && !!(await page.$(JANELA_ENTREGAS(NE))) && !(await page.$('.acn-dialogo')));
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS(NE)} .acn-modal-rodape`); await espera(300);
      // ── B: o 102 não tinha entrega quando a página foi lida; "outra pessoa" registrou uma depois ──
      const NE2 = '2026NE000102', D2 = DIALOGO_DO_EMPENHO(NE2);
      S.entregaDeOutraPessoa(2, 1, 1, 1, 81);   // 1 dos 3 do item 1 do 102
      await abrirEmpenhoDaLista(page, NE2);
      const rod2 = (await botoes(page, `${D2} .acn-modal-rodape`)).map(b => b.t);
      confere('a janela do 102 não sabe da entrega nova: o rodapé diz só "Entregas" (sem número)', JSON.stringify(rod2) === JSON.stringify(['Cancelar este empenho', 'Entregas', 'Cancelar', 'Salvar alterações']), JSON.stringify(rod2));
      await clicarBotao(page, 'Cancelar este empenho', D2);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Pedido repetido pelo órgão');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(900);
      const f3 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D2);
      confere('o banco recusou o cancelamento (LE042): a mensagem dele em vermelho e "Fechar e ler de novo" (a página não sabia da entrega)', f3.aberto && /O empenho 2026NE000102 já tem entrega registrada\./.test(f3.texto) && f3.botoes.includes('Fechar e ler de novo') && chamadas(S, 'cancelar').length === 1, JSON.stringify(f3));
      await clicarBotao(page, 'Fechar e ler de novo', D2); await espera(1000);
      const l2 = await linhasDaTabela(page, 'Empenho (NE)');
      const r102 = l2.find(x => x.celulas[0].startsWith(NE2));
      confere('"Fechar e ler de novo" fecha a janela e a página passa a mostrar a entrega do 102 ("Entregas (1)"; 1 dos 3 entregue, o item ainda falta)', !(await page.$(D2)) && r102.celulas[8] === 'Abrir Entregas (1)' && r102.celulas[5] === 'Atrasada 0 de 1 item entregue · prazo há 2 dias', JSON.stringify(r102));
      // ── C: de novo o 102 (agora com 1 entrega conhecida): "outra pessoa" entregou o resto e a página não sabe ──
      S.entregaDeOutraPessoa(2, 1, 2, 2, 82);   // os outros 2 do item 1: tudo entregue
      await abrirEmpenhoDaLista(page, NE2);
      await quantidadeDoItem(page, 1, '2', D2); await espera(300);
      await clicarBotao(page, 'Salvar alterações', D2); await espera(900);
      const f4 = await page.evaluate((s) => { const d = document.querySelector(s); const fx = d && d.querySelector('.acn-faixa.tom-erro'); return { aberto: !!d, texto: fx ? fx.innerText.replace(/\s+/g, ' ') : '', botoes: fx ? [...fx.querySelectorAll('button')].map(b => b.innerText.trim()) : [] }; }, D2);
      confere('baixar o item 1 do 102 para 2 passa na tela (ela sabia de 1 entregue) mas o banco recusa (LE043: já foram 3): a mensagem dele e "Fechar e ler de novo"', f4.aberto && /O item 1 \(Carreta reboque para UTV\) já teve 3 un entregues: o empenho não pode pedir menos que isso\./.test(f4.texto) && f4.botoes.includes('Fechar e ler de novo') && chamadas(S, 'empenho').length === 1, JSON.stringify(f4));
      await clicarBotao(page, 'Fechar e ler de novo', D2); await espera(1000);
      const l3 = await linhasDaTabela(page, 'Empenho (NE)');
      const r102b = l3.find(x => x.celulas[0].startsWith(NE2));
      confere('depois de reler o 102 aparece todo entregue, com 2 entregas valendo', !(await page.$(D2)) && /^Entregue /.test(r102b.celulas[5]) && r102b.celulas[8] === 'Abrir Entregas (2)', JSON.stringify(r102b));
      confere('o banco de mentira não mudou nada: o 102 segue ativo e pedindo 3; só as duas tentativas recusadas foram ao banco', S.empenhos.find(e => e.id === eid(2)).situacao === 'ativo' && S.empenhos.find(e => e.id === eid(2)).linhas[0].quantidade === 3 && gravadas(gravacoes).length === 2, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E5 As abas de dentro da página têm endereço (?aba=): trocar não cria passo, F5 e link colado abrem a mesma aba, aba que não existe volta ao padrão, "Copiar o link" leva a aba', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const ativa = async () => (await abasDeDentro(page)).find(a => a.ativa).r;
      const esperarLista = async () => { await page.waitForSelector('.acn-ct-aba', { timeout: 40000 }); await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(900); };
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      confere('a página abre na aba padrão e a barra NÃO leva "?aba"', (await hash(page)) === `#/licitacoes/contrato/${ATA}` && (await ativa()) === 'Empenhos e entregas', await hash(page));
      const h0 = await historico(page);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(400);
      confere('trocar para "Itens e saldo" põe "?aba=itens" na barra e NÃO cria passo no histórico', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=itens` && (await historico(page)) === h0, `${await hash(page)} h0=${h0} h=${await historico(page)}`);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      confere('a aba "Histórico" vira "?aba=historico"', (await hash(page)) === `#/licitacoes/contrato/${ATA}?aba=historico`, await hash(page));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      confere('voltar para a aba padrão tira o "?aba" da barra', (await hash(page)) === `#/licitacoes/contrato/${ATA}`, await hash(page));
      // abrir a janela das entregas não mexe no endereço nem no histórico
      const hAntes = await hash(page), nAntes = await historico(page);
      await abrirEntregas(page, '2026NE000101');
      confere('abrir a janela das entregas não muda o endereço nem cria passo', (await hash(page)) === hAntes && (await historico(page)) === nAntes, `${await hash(page)} ${await historico(page)}`);
      await clicarBotao(page, 'Fechar', `${JANELA_ENTREGAS('2026NE000101')} .acn-modal-rodape`); await espera(300);
      // F5
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      confere('F5 em "?aba=itens" reabre a mesma aba', (await ativa()) === 'Itens e saldo' && /\?aba=itens$/.test(await hash(page)), `${await ativa()} ${await hash(page)}`);
      // link colado
      await abrirLink(page, `#/licitacoes/contrato/${CONTRATO}?aba=historico`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page);
      confere('link colado com "?aba=historico" abre a página do contrato já nessa aba', (await ativa()) === 'Histórico' && /Contrato 45\/2025/.test(await page.$eval('.acn-ct-pagina h2', e => e.innerText)), `${await ativa()}`);
      await abrirLink(page, `#/licitacoes/contrato/${ATA}?aba=zzz`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await esperarPainel(page); await espera(700);
      confere('"?aba=zzz" (uma aba que não existe) cai na aba padrão e a barra é corrigida', (await ativa()) === 'Empenhos e entregas' && (await hash(page)) === `#/licitacoes/contrato/${ATA}`, `${await ativa()} ${await hash(page)}`);
      // o Voltar e o Avançar: a aba não é passo
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(300);
      await page.goBack(); await espera(1100);
      confere('Voltar depois de trocar de aba duas vezes volta para a LISTA (a troca de aba não é passo)', !(await page.$('.acn-ct-pagina')) && (await hash(page)) === '#/licitacoes/contratos-atas', await hash(page));
      await page.goForward(); await espera(1400);
      confere('Avançar reabre a página já na aba em que ela estava ("Histórico")', !!(await page.$('.acn-ct-pagina')) && (await ativa()) === 'Histórico' && /\?aba=historico$/.test(await hash(page)), `${await ativa()} ${await hash(page)}`);
      await clicarBotao(page, 'Voltar para Contratos e Atas'); await espera(1000);
      await clicarBotao(page, 'Contrato 45/2025'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await esperarPainel(page);
      confere('abrir OUTRA ata ou contrato começa na aba padrão (a aba é da página, não vaza para a seguinte)', (await ativa()) === 'Empenhos e entregas' && (await hash(page)) === `#/licitacoes/contrato/${CONTRATO}`, `${await ativa()} ${await hash(page)}`);
      // "Copiar o link" leva a aba
      await page.evaluate(() => { window.__copiado = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copiado.push(t); return Promise.resolve(); } } }); sessionStorage.removeItem('__alertas'); });
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(300);
      await page.click('.acn-ct-pagina [aria-label="Copiar o link desta ata ou contrato"]'); await espera(600);
      let copiado = await page.evaluate(() => window.__copiado.slice());
      confere('"Copiar o link" na aba "Itens e saldo" copia o endereço COM "?aba=itens" e avisa', copiado.length === 1 && copiado[0].endsWith(`#/licitacoes/contrato/${CONTRATO}?aba=itens`) && (await lerAlertas(page)).some(t => /Link da ata ou do contrato copiado\./.test(t)), JSON.stringify({ copiado, alertas: await lerAlertas(page) }));
      await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
      await page.click('.acn-ct-pagina [aria-label="Copiar o link desta ata ou contrato"]'); await espera(600);
      copiado = await page.evaluate(() => window.__copiado.slice());
      confere('na aba padrão o link copiado é o de sempre, sem "?aba"', copiado.length === 2 && copiado[1].endsWith(`#/licitacoes/contrato/${CONTRATO}`), JSON.stringify(copiado));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearEntregas(S);
    await cenario('E6 Os filtros da lista de Contratos e Atas têm endereço: filtrar não cria passo, F5 e link colado repõem, valor que não existe volta ao padrão e o Voltar da página devolve a lista com o filtro', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const esperarLista = async () => { await page.waitForSelector('.acn-ct-aba', { timeout: 40000 }); await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(1300); };
      const nomes = async () => (await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => tr.querySelector('button').innerText.trim()))).sort();
      const consulta = async () => Object.fromEntries(new URLSearchParams(((await hash(page)).split('?')[1]) || ''));
      const LISTA = '.acn-ct-aba';
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarLista();
      const h0 = await historico(page);
      confere('a lista abre sem filtro e sem "?" na barra, com a ata e o contrato', (await hash(page)) === '#/licitacoes/contratos-atas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026', 'Contrato 45/2025']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      const ce = await chips(page, 'Entrega', LISTA);
      confere('o filtro "Entrega" conta: Todas 2, Com entrega em aberto 2 e Entrega atrasada 1', ce && ce.length === 3 && ce[0].t === 'Todas 2' && ce[1].t === 'Com entrega em aberto 2' && ce[2].t === 'Entrega atrasada 1', JSON.stringify(ce));
      await clicarChip(page, 'Entrega', 'Entrega atrasada 1', LISTA); await espera(500);
      confere('"Entrega atrasada" deixa só a ata, põe "?entrega=atrasadas" na barra e NÃO cria passo no histórico', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && JSON.stringify(await consulta()) === JSON.stringify({ entrega: 'atrasadas' }) && (await historico(page)) === h0, `${await hash(page)} ${JSON.stringify(await nomes())} h0=${h0} h=${await historico(page)}`);
      await escolher(page, 'Empresa', 'Detech', LISTA); await espera(500);
      const c2 = await consulta();
      confere('um segundo filtro entra na mesma barra ("empresa=Detech") e a combinação não deixa nenhuma linha, com a mensagem de lista vazia', c2.entrega === 'atrasadas' && c2.empresa === 'Detech' && (await nomes()).length === 0 && /Nenhuma ata ou contrato com os filtros de agora\./.test(await page.$eval(LISTA, e => e.innerText)), `${await hash(page)}`);
      await escolher(page, 'Empresa', 'ACN', LISTA); await espera(500);
      confere('com "ACN" a ata volta (a barra diz "empresa=ACN")', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && (await consulta()).empresa === 'ACN', `${await hash(page)}`);
      await foto(page, 'lista_filtrada');
      // F5 repõe
      await page.reload({ waitUntil: 'domcontentloaded' }); await esperarLista();
      const ce2 = await chips(page, 'Entrega', LISTA);
      confere('F5 repõe os dois filtros: a ata sozinha, o chip "Entrega atrasada" marcado e o campo Empresa em ACN', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']) && ce2[2].on && (await valorDe(page, 'Empresa', LISTA)) === 'ACN', `${await hash(page)} ${JSON.stringify(ce2)}`);
      // limpar
      await clicarBotao(page, 'Limpar filtros', LISTA); await espera(500);
      confere('"Limpar filtros" esvazia a barra e mostra de novo a ata e o contrato', (await hash(page)) === '#/licitacoes/contratos-atas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026', 'Contrato 45/2025']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      // link colado, com valores bons e ruins
      await abrirLink(page, '#/licitacoes/contratos-atas?entrega=abertas&situacao=todas&ordem=zzz&vence=zzz'); await esperarLista(); await espera(500);
      const c3 = await consulta();
      const ce3 = await chips(page, 'Entrega', LISTA);
      confere('link colado: os valores bons ficam (entrega e situação) e os que não existem voltam ao padrão, com a barra corrigida', c3.entrega === 'abertas' && c3.situacao === 'todas' && !('ordem' in c3) && !('vence' in c3) && ce3[1].on && (await valorDe(page, 'Situação', LISTA)) === 'todas', `${await hash(page)} ${JSON.stringify(ce3)}`);
      // a visão
      await clicarChip(page, 'Visão', 'A cadastrar', LISTA).catch(() => null);
      const visao = await chips(page, 'Visão', LISTA);
      const rotuloACadastrar = visao && visao[1] && visao[1].t;
      await clicarChip(page, 'Visão', rotuloACadastrar, LISTA); await espera(600);
      confere('a visão "A cadastrar" entra na barra ("visao=a_cadastrar") e sai da lista de instrumentos', (await consulta()).visao === 'a_cadastrar' && !(await page.$(`${LISTA} .acn-ct-filtros`)), `${await hash(page)}`);
      const rotuloCadastrados = (await chips(page, 'Visão', LISTA))[0].t;
      await clicarChip(page, 'Visão', rotuloCadastrados, LISTA); await espera(600);
      confere('"Cadastrados" volta à lista e a barra guarda a escolha ("visao=cadastrados")', (await consulta()).visao === 'cadastrados' && !!(await page.$(`${LISTA} .acn-ct-filtros`)), `${await hash(page)}`);
      // o Voltar da página devolve a lista COM o filtro
      await abrirLink(page, '#/licitacoes/contratos-atas?entrega=atrasadas'); await esperarLista();
      confere('link colado "?entrega=atrasadas" mostra só a ata', JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(600);
      confere('abrir a página troca o endereço pelo dela (o filtro não vai junto)', (await hash(page)) === `#/licitacoes/contrato/${ATA}`, await hash(page));
      await page.goBack(); await esperarLista();
      confere('Voltar devolve a lista COM o filtro da barra ("?entrega=atrasadas") e só a ata', (await hash(page)) === '#/licitacoes/contratos-atas?entrega=atrasadas' && JSON.stringify(await nomes()) === JSON.stringify(['Ata 001/2026']), `${await hash(page)} ${JSON.stringify(await nomes())}`);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A1 Histórico, leitura: o alto da página, os números, os filtros, a tabela dos aditivos e a quantidade do edital em "Itens e saldo"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página diz que a ata foi prorrogada (e até quando ia) e resume os aditivos: 2 prorrogações · 2 de quantidade',
        new RegExp(`Vigência até ${br(dia(200))} · prorrogada \\(ia até ${br(dia(-165))}\\)`).test(dados) && /Aditivos 2 prorrogações · 2 de quantidade/.test(dados), dados);
      confere('ao abrir não há faixa de aviso de aditivo (só aparece depois de gravar) nem a de vigência vencida', !(await faixasVermelhas(page, '.acn-ct-pagina')).some(t => /gravado, mas atenção|A vigência acabou/.test(t)));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(500);
      const abas = await abasDeDentro(page);
      confere('a aba "Histórico" está ativa e as cinco abas de dentro continuam lá', abas.length === 5 && abas[4].r === 'Histórico' && abas[4].ativa, JSON.stringify(abas));
      const k = await kpis(page);
      confere('número 1: 4 aditivos ativos (2 prorrogações · 2 de quantidade · 1 cancelado)', k.length === 3 && k[0].rot === 'Aditivos ativos' && k[0].val === '4' && k[0].sub === '2 prorrogações · 2 de quantidade · 1 cancelado', JSON.stringify(k[0]));
      confere('número 2: o fim da vigência de hoje e "prorrogada 2 vezes: ia até …"', k[1].rot === 'Fim da vigência' && k[1].val === br(dia(200)) && k[1].sub === `prorrogada 2 vezes: ia até ${br(dia(-165))}`, JSON.stringify(k[1]));
      confere('número 3: 3 itens com aditivo (só os de quantidade ATIVOS contam: o cancelado já foi desfeito) e "2 aditivos de quantidade em vigor"', k[2].rot === 'Itens com aditivo' && k[2].val === '3' && k[2].sub === '2 aditivos de quantidade em vigor', JSON.stringify(k[2]));
      const cm = await chips(page, 'Mostrar'), ct = await chips(page, 'Tipo');
      confere('filtro "Mostrar": Ativos 4 (marcado), Cancelados 1 e Todos 5', !!cm && JSON.stringify(cm.map(x => x.t)) === JSON.stringify(['Ativos 4', 'Cancelados 1', 'Todos 5']) && cm[0].on && !cm[1].on && !cm[2].on, JSON.stringify(cm));
      confere('filtro "Tipo": Todos (marcado), Prazo 2 e Quantidade 2', !!ct && JSON.stringify(ct.map(x => x.t)) === JSON.stringify(['Todos', 'Prazo 2', 'Quantidade 2']) && ct[0].on, JSON.stringify(ct));
      const cab = await cabecalhos(page, 'Aditivo');
      confere('a tabela tem cabeçalhos de uma palavra (a de celular vira cartões): Aditivo · Tipo · Mudança · Assinado · Registrado · Situação · Ações', JSON.stringify(cab) === JSON.stringify(['Aditivo', 'Tipo', 'Mudança', 'Assinado', 'Registrado', 'Situação', 'Ações']), JSON.stringify(cab));
      const t0 = await linhasDaTabela(page, 'Aditivo');
      confere('os ativos vêm do mais novo para o mais antigo (5, 3, 2, 1): tipo, o que mudou, assinatura, quem registrou, situação e o botão "Abrir"',
        !!t0 && t0.length === 4 && JSON.stringify(t0.map(r => r.celulas[0])) === JSON.stringify(['Aditivo 5', 'Aditivo 3 2º Termo Aditivo', 'Aditivo 2', 'Aditivo 1 1º Termo Aditivo'])
        && t0[0].celulas[1] === 'Prazo' && t0[0].celulas[2] === `Vigência: ${br(dia(35))} → ${br(dia(200))}` && t0[0].celulas[3] === '—'
        && t0[1].celulas[1] === 'Quantidade' && t0[1].celulas[2] === '2 itens: item 2 -1, item 3 +50,5'
        && t0[2].celulas[2] === '1 item: item 1 +5' && t0[2].celulas[3] === br(dia(-60))
        && t0[3].celulas[2] === `Vigência: ${br(dia(-165))} → ${br(dia(35))}` && t0[3].celulas[3] === br(dia(-170))
        && t0.every(r => r.celulas[4] === '22/11/2026 Fulano' && r.celulas[5] === 'Ativo' && r.celulas[6] === 'Abrir'), JSON.stringify(t0));
      confere('a contagem diz "4 aditivos" e o quadro quebra a ata em uma lista e o histórico dela', (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '4 aditivos' && (await page.$$eval('.acn-ct-painel .acn-ct-subtitulo', es => es.map(e => e.innerText.trim()))).join('|') === 'Aditivos da ata|Histórico da ata');
      const bs = await botoes(page, '.acn-ct-painel');
      confere('quem pode editar vê o botão "Registrar aditivo" ligado e o de "Ler os aditivos de novo"', bs.some(b => b.t === 'Registrar aditivo' && !b.off) && (await page.$('.acn-ct-painel [aria-label="Ler os aditivos de novo"]')) !== null, JSON.stringify(bs));
      await foto(page, 'aditivos_historico');
      await clicarChip(page, 'Mostrar', 'Todos 5'); await espera(300);
      const t1 = await linhasDaTabela(page, 'Aditivo');
      const dica = await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-ct-painel tbody tr')].find(x => x.children[0].innerText.trim() === 'Aditivo 4'); const el = tr && tr.children[5].querySelector('[title]'); return el ? el.getAttribute('title') : null; });
      confere('"Todos 5" traz também o cancelado (aditivo 4): linha apagada, selo "Cancelado" com o motivo na dica e o botão "Ver" no lugar de "Abrir"',
        t1.length === 5 && t1[1].celulas[0] === 'Aditivo 4' && /acn-ct-retirado/.test(t1[1].cls) && t1[1].celulas[5] === 'Cancelado' && t1[1].celulas[6] === 'Ver' && dica === 'Lançado na ata errada', JSON.stringify({ t1: t1.map(r => r.celulas), dica }));
      await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const t2 = await linhasDaTabela(page, 'Aditivo');
      confere('"Cancelados 1" deixa só o aditivo 4, a contagem diz "1 aditivo de 5" e aparece o "Limpar filtros"', t2.length === 1 && t2[0].celulas[0] === 'Aditivo 4' && (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '1 aditivo de 5' && (await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros'), JSON.stringify(t2));
      await clicarChip(page, 'Mostrar', 'Ativos 4'); await clicarChip(page, 'Tipo', 'Prazo 2'); await espera(300);
      const t3 = await linhasDaTabela(page, 'Aditivo');
      confere('"Prazo" deixa as duas prorrogações (5 e 1) e a contagem diz "2 aditivos de 5"', t3.length === 2 && t3[0].celulas[0] === 'Aditivo 5' && t3[1].celulas[0] === 'Aditivo 1 1º Termo Aditivo' && (await page.$eval('.acn-ct-painel .acn-ct-contagem', e => e.innerText.trim())) === '2 aditivos de 5', JSON.stringify(t3));
      await clicarChip(page, 'Tipo', 'Quantidade 2'); await clicarChip(page, 'Mostrar', 'Cancelados 1'); await espera(300);
      const t4 = await linhasDaTabela(page, 'Aditivo');
      confere('"Quantidade" com "Cancelados" deixa o aditivo 4; trocar para "Prazo" nos cancelados não deixa nenhum e a tela diz "Nenhum aditivo com os filtros de agora."', t4.length === 1 && t4[0].celulas[0] === 'Aditivo 4', JSON.stringify(t4));
      await clicarChip(page, 'Tipo', 'Prazo 0'); await espera(300);
      confere('nenhum prazo cancelado: a tela diz "Nenhum aditivo com os filtros de agora." e não confunde com "nenhum aditivo registrado"', /Nenhum aditivo com os filtros de agora\./.test(await page.$eval('.acn-ct-painel', e => e.innerText)) && !/Nenhum aditivo registrado ainda/.test(await page.$eval('.acn-ct-painel', e => e.innerText)));
      await clicarBotao(page, 'Limpar filtros', '.acn-ct-painel'); await espera(300);
      confere('"Limpar filtros" volta aos 4 ativos e o botão some', (await linhasDaTabela(page, 'Aditivo')).length === 4 && !(await botoes(page, '.acn-ct-painel')).some(b => b.t === 'Limpar filtros'));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" a quantidade registrada traz embaixo o que veio do edital e o que os aditivos mudaram (item 1 "edital 5 · aditivos +5", item 2 "edital 6 · aditivos -1", item 3 "edital 200 · aditivos +50,5"); o cancelado não conta',
        !!de('1') && de('1')[3] === '10 edital 5 · aditivos +5' && de('2')[3] === '5 edital 6 · aditivos -1' && de('3')[3] === '250,5 edital 200 · aditivos +50,5' && (!de('4') || de('4')[3] === '3'), JSON.stringify(it));
      confere('o saldo segue a quantidade de agora: item 1 registrada 10, empenhada 7, saldo 3', de('1')[4] === '7' && de('1')[5] === '3', JSON.stringify(de('1')));
      confere('nada foi gravado só por ler', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A2 Registrar a prorrogação (aditivo de prazo): a sugestão de 12 meses, o que a tela recusa, o aviso de "não prorrogável", o que vai ao banco e a página relida', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      let j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('a janela abre com o foco nela, só o grupo "O que o aditivo muda" (os dados do aditivo esperam o tipo) e o botão "Registrar aditivo" desligado', !!j && j.foco && JSON.stringify(j.legendas) === JSON.stringify(['O que o aditivo muda']) && j.rodape.some(b => b.t === 'Registrar aditivo' && b.off) && j.rodape.some(b => b.t === 'Cancelar' && !b.off), JSON.stringify(j));
      const ch0 = await chips(page, 'Tipo do aditivo', NOVO_ADITIVO);
      confere('os dois tipos são chips e nenhum vem marcado: "Prazo (prorrogação)" e "Quantidade (acréscimo ou supressão)"', !!ch0 && JSON.stringify(ch0.map(x => x.t)) === JSON.stringify(['Prazo (prorrogação)', 'Quantidade (acréscimo ou supressão)']) && ch0.every(x => !x.on), JSON.stringify(ch0));
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(400);
      j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('escolhido o prazo aparecem "Nova vigência" e "Dados do aditivo"; a janela segue estreita e todo campo tem rótulo', JSON.stringify(j.legendas) === JSON.stringify(['O que o aditivo muda', 'Nova vigência', 'Dados do aditivo']) && !j.larga && j.semLabel === 0
        && ['Fim da vigência de hoje', 'Novo fim da vigência *', 'Identificação (opcional)', 'Data de assinatura', 'Observação'].every(r => j.lab.includes(r)) && j.rodape.some(b => b.t === 'Registrar aditivo' && !b.off), JSON.stringify(j));
      const sHoje = await campo(page, 'Fim da vigência de hoje', NOVO_ADITIVO);
      confere('o fim da vigência de hoje vem escrito e só para leitura', (await page.$eval(sHoje, e => ({ v: e.value, ro: e.readOnly }))).v === br(dia(200)) && (await page.$eval(sHoje, e => e.readOnly)) === true);
      confere('a ata é "não prorrogável": a tela avisa em vermelho e diz que grava mesmo assim', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /marcado como NÃO prorrogável/.test(t) && /Isto só avisa: o aditivo grava mesmo assim\./.test(t)), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      const sug = maisMeses(dia(200), 12);
      const texto0 = await page.$eval(NOVO_ADITIVO, e => e.innerText.replace(/\s+/g, ' '));
      confere('ao lado do campo a tela sugere "Mais 12 meses seria …" com o botão "Usar essa data"', texto0.includes(`Mais 12 meses seria ${br(sug)}.`) && (await botoes(page, NOVO_ADITIVO)).some(b => b.t === 'Usar essa data'), texto0.slice(0, 600));
      const salvar = () => clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      const nada = () => chamadas(S, 'aditivo').length === 0 && gravadas(gravacoes).length === 0;
      await salvar(); await espera(400);
      confere('sem a nova data a tela recusa ("Diga até quando vai a nova vigência.") e NADA vai ao banco', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /Diga até quando vai a nova vigência\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await clicarBotao(page, 'Usar essa data', NOVO_ADITIVO); await espera(300);
      const sNova = await campo(page, 'Novo fim da vigência *', NOVO_ADITIVO);
      confere('"Usar essa data" põe a sugestão no campo e a sugestão sai de cena', (await page.$eval(sNova, e => e.value)) === sug && !(await botoes(page, NOVO_ADITIVO)).some(b => b.t === 'Usar essa data'), await page.$eval(sNova, e => e.value));
      await definir(page, sNova, dia(200)); await salvar(); await espera(400);
      confere('uma data que não é depois da vigência de hoje é recusada na tela, dizendo as duas datas', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => t.includes(`A nova vigência (${br(dia(200))}) tem de ser depois da atual (${br(dia(200))}).`)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sNova, maisMeses(dia(200), 121)); await salvar(); await espera(400);
      confere('uma data a mais de 10 anos da atual é recusada ("confira o ano")', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /está a mais de 10 anos da atual: confira o ano\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sNova, sug);
      const sData = await campo(page, 'Data de assinatura', NOVO_ADITIVO);
      await definir(page, sData, dia(3)); await salvar(); await espera(400);
      confere('data de assinatura no futuro é recusada ("Confira o dia")', (await faixasVermelhas(page, NOVO_ADITIVO)).some(t => /A data de assinatura do aditivo é no futuro\. Confira o dia\./.test(t)) && nada(), JSON.stringify(await faixasVermelhas(page, NOVO_ADITIVO)));
      await definir(page, sData, dia(-1));
      await digitar(page, 'Identificação (opcional)', '3º Termo Aditivo', NOVO_ADITIVO);
      await digitar(page, 'Observação', 'Prorrogação de teste', NOVO_ADITIVO);
      await foto(page, 'aditivo_prazo');
      await salvar();
      await esperarSumir(page, NOVO_ADITIVO); await espera(300);
      const ch = chamadas(S, 'aditivo');
      confere('o que vai ao banco: aditivo novo (sem código e sem carimbo), a ata, o tipo, os textos e SÓ a vigência nova (nada de itens)', ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null
        && JSON.stringify(ch[0].corpo.p_dados) === JSON.stringify({ instrumento_id: ATA, tipo: 'prazo', identificacao: '3º Termo Aditivo', data_assinatura: dia(-1), observacao: 'Prorrogação de teste', vigencia_fim_nova: sug }), JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o aditivo 6 foi registrado', (await toasts(page)).some(t => /Aditivo 6 "3º Termo Aditivo" registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a página mostra o aviso do banco (ata não prorrogável) com o botão "Entendi"', fp.some(t => /Aditivo 6 "3º Termo Aditivo": gravado, mas atenção\./.test(t) && /marcado como NÃO prorrogável; o aditivo foi registrado mesmo assim/.test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Entendi'), JSON.stringify(fp));
      await espera(800);
      const k = await kpis(page);
      confere('a página releu: 5 aditivos ativos, 3 prorrogações e o fim da vigência novo (o "ia até" segue o do edital)', k[0].val === '5' && /^3 prorrogações · 2 de quantidade/.test(k[0].sub) && k[1].val === br(sug) && k[1].sub === `prorrogada 3 vezes: ia até ${br(dia(-165))}`, JSON.stringify(k));
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('o aditivo novo está no alto da lista com o que mudou', t.length === 5 && t[0].celulas[0] === 'Aditivo 6 3º Termo Aditivo' && t[0].celulas[1] === 'Prazo' && t[0].celulas[2] === `Vigência: ${br(dia(200))} → ${br(sug)}` && t[0].celulas[3] === br(dia(-1)), JSON.stringify(t[0]));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata registra a prorrogação, sem números de dinheiro', h.includes(`ZZTESTE registrou o aditivo 6 "3º Termo Aditivo" (prazo): a vigência passou de ${br(dia(200))} para ${br(sug)}`) && !/R\$/.test(h), h.slice(-500));
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página mostra o fim novo e "prorrogada"', dados.includes(`Vigência até ${br(sug)} · prorrogada`), dados.slice(0, 220));
      await clicarBotao(page, 'Entendi', '.acn-ct-pagina'); await espera(300);
      confere('"Entendi" tira o aviso da página', !(await faixasVermelhas(page, '.acn-ct-pagina')).some(x => /gravado, mas atenção/.test(x)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    S.instrumentos.find(i => i.id === CONTRATO).vigencia_fim = dia(-10);   // o contrato venceu há 10 dias e segue "em vigor"
    await cenario('A3 Vigência vencida: a faixa vermelha oferece "Registrar prorrogação", que abre a janela já no prazo; gravada, a faixa some', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, CONTRATO);
      const fx = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a faixa diz que a vigência acabou e o que fazer (prorrogar ou encerrar)', fx.some(t => t.includes(`A vigência acabou em ${br(dia(-10))} e o instrumento continua "em vigor". Registre a prorrogação (aditivo de prazo) ou encerre.`)), JSON.stringify(fx));
      confere('o selo do alto diz "venceu há 10 dias"', /venceu há 10 dias/.test(await page.$eval('.acn-ct-selos', e => e.innerText)));
      await clicarBotao(page, 'Registrar prorrogação', '.acn-ct-pagina');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      const ch = await chips(page, 'Tipo do aditivo', NOVO_ADITIVO);
      confere('a janela abre já com "Prazo (prorrogação)" escolhido, o campo da nova vigência à mostra e o fim de hoje escrito', !!ch && ch[0].on && !ch[1].on && (await valorDe(page, 'Fim da vigência de hoje', NOVO_ADITIVO)) === br(dia(-10)), JSON.stringify(ch));
      const sug = maisMeses(dia(-10), 12);
      await clicarBotao(page, 'Usar essa data', NOVO_ADITIVO); await espera(300);
      confere('"Usar essa data" põe a sugestão (mais 12 meses) no campo', (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug, await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO));
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      await esperarSumir(page, NOVO_ADITIVO); await espera(900);
      const c = chamadas(S, 'aditivo');
      confere('a gravação leva os textos que ficaram em branco como texto vazio e só a vigência nova', c.length === 1 && c[0].corpo.p_id === null && JSON.stringify(c[0].corpo.p_dados) === JSON.stringify({ instrumento_id: CONTRATO, tipo: 'prazo', identificacao: '', data_assinatura: '', observacao: '', vigencia_fim_nova: sug }), JSON.stringify(c));
      confere('o aviso verde fala do "Aditivo 1" (sem identificação: só o número)', (await toasts(page)).some(t => /Aditivo 1 registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a faixa de vigência vencida some e o selo deixa de dizer "venceu"', !fp.some(t => /A vigência acabou/.test(t)) && !/venceu/.test(await page.$eval('.acn-ct-selos', e => e.innerText)), JSON.stringify(fp));
      confere('o contrato também é "não prorrogável": o aviso do banco vem na página, com o nome do aditivo', fp.some(t => /Aditivo 1: gravado, mas atenção\./.test(t) && /NÃO prorrogável/.test(t)), JSON.stringify(fp));
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('o alto da página mostra o fim novo, o fim de antes e o resumo "1 prorrogação"', dados.includes(`Vigência até ${br(sug)} · prorrogada (ia até ${br(dia(-10))})`) && /Aditivos 1 prorrogação(?! ·)/.test(dados), dados.slice(0, 260));
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('a aba Histórico do contrato lista o aditivo 1 com "Vigência: antes → depois" e as frases dizem "do contrato"', t.length === 1 && t[0].celulas[0] === 'Aditivo 1' && t[0].celulas[2] === `Vigência: ${br(dia(-10))} → ${br(sug)}` && /Aditivos do contrato/.test(await page.$eval('.acn-ct-painel', e => e.innerText)), JSON.stringify(t));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A4 Registrar aditivo de quantidade: a prévia ao vivo, o que a tela recusa, o aviso de acréscimo em ata, o que vai ao banco e a quantidade nova em "Itens e saldo"', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      const j = await lerJanelaDoAditivo(page, NOVO_ADITIVO);
      confere('escolhida a quantidade a janela fica larga, com a tabela dos itens (cabeçalhos de uma palavra) e todo campo com rótulo', !!j && j.larga && JSON.stringify(j.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Registrada', 'Empenhada', 'Alteração', 'Quantidade', 'Depois']) && j.semLabel === 0 && j.legendas.includes('O que o aditivo faz com cada item'), JSON.stringify(j));
      let l = await linhasDoAditivoNovo(page);
      confere('3 linhas (o item 4, retirado, não recebe aditivo) com a quantidade registrada e a empenhada de agora; "Acrescentar" em todas, nada digitado e "—" na coluna do que sobra',
        !!l && l.length === 3 && l[0].c.slice(0, 5).join('|') === '1|Carreta reboque para UTV|un|10|7' && l[1].c.slice(0, 5).join('|') === '2|Kit de peças de reposição|cj|5|0' && l[2].c.slice(0, 5).join('|') === '3|Cabo de aço 6 mm|m|250,5|100,25'
        && l.every(x => x.sentido === 'acrescimo' && x.qtd === '' && x.c[7] === '—'), JSON.stringify(l));
      const salvar = () => clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      const nada = () => chamadas(S, 'aditivo').length === 0 && gravadas(gravacoes).length === 0;
      // a faixa de erro da gravação mora no alto do corpo da janela e fica lá até a próxima tentativa; os problemas e os avisos de ao vivo moram dentro do grupo dos itens: são coisas diferentes e o teste as separa
      const faixas = () => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-modal-corpo > .acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), NOVO_ADITIVO);
      const aoVivo = () => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('fieldset .acn-faixa.tom-erro')].map(f => f.innerText.replace(/\s+/g, ' ').trim()), NOVO_ADITIVO);
      await salvar(); await espera(400);
      confere('sem nenhuma quantidade a tela recusa ("Escolha ao menos um item…") e nada vai ao banco', (await faixas()).some(t => /Escolha ao menos um item e diga quanto acrescentar ou suprimir\./.test(t)) && nada(), JSON.stringify(await faixas()));
      await quantidadeDoItem(page, 1, '0', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('quantidade 0 deixa a linha em alerta ("número inválido", campo marcado como inválido)', l[0].invalido === 'true' && /acn-linha-alerta/.test(l[0].cls) && /número inválido/.test(l[0].c[7]), JSON.stringify(l[0]));
      await salvar(); await espera(400);
      confere('e a gravação é recusada com a frase do item ("não pode ser zero"), sem ir ao banco', (await faixas()).some(t => /Diga quanto acrescentar ou suprimir do Item 1 \(Carreta reboque para UTV\) \(não pode ser zero\)\./.test(t)) && nada(), JSON.stringify(await faixas()));
      // "Só os que estou alterando": a linha digitada (mesmo a inválida) conta
      const marca = `${NOVO_ADITIVO} .acn-ct-marca`;
      confere('a caixa "Só os que estou alterando" conta 1 (a linha com o 0 digitado)', /Só os que estou alterando \(1\)/.test(await page.$eval(marca, e => e.innerText)), await page.$eval(marca, e => e.innerText));
      await page.click(`${marca} input`); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('marcada, a tabela mostra só o item 1', l.length === 1 && l[0].c[0] === '1', JSON.stringify(l));
      await page.click(`${marca} input`); await espera(300);
      confere('desmarcada, voltam as 3 linhas', (await linhasDoAditivoNovo(page)).length === 3);
      // a supressão que deixa o item abaixo do que já foi empenhado (7)
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 1"]`, 'supressao');
      await quantidadeDoItem(page, 1, '4', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('suprimir 4 do item 1 (10 → 6, mas 7 já estão empenhados): a linha fica em alerta, "Depois" mostra 6 e a faixa explica ao vivo', l[0].sentido === 'supressao' && /acn-linha-alerta/.test(l[0].cls) && l[0].invalido === 'true' && l[0].c[7] === '6'
        && (await aoVivo()).some(t => t.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas: a supressão não pode deixar a quantidade registrada abaixo disso.')), JSON.stringify({ l0: l[0], f: await aoVivo() }));
      await salvar(); await espera(400);
      confere('gravar assim é recusado na tela, com a frase do banco (LA035) e sem ir ao banco', (await faixas()).some(t => t.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas, então a supressão não pode deixar a quantidade registrada abaixo disso.')) && nada(), JSON.stringify(await faixas()));
      // a busca
      await digitar(page, 'Procurar item', 'cabo', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('procurar "cabo" deixa só o item 3 (e o que foi digitado no item 1 continua guardado)', l.length === 1 && l[0].c[0] === '3', JSON.stringify(l));
      await digitar(page, 'Procurar item', '', NOVO_ADITIVO); await espera(300);
      confere('apagada a busca, voltam as 3 linhas com o item 1 ainda em "Suprimir 4"', (await linhasDoAditivoNovo(page)).length === 3 && (await linhasDoAditivoNovo(page))[0].qtd === '4');
      // acertando: item 1 suprime 3 (fica com 7, igual ao empenhado: vale); item 2 suprime tudo (zera); depois suprime 1; item 3 acrescenta 10
      await quantidadeDoItem(page, 1, '3', NOVO_ADITIVO);
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 2"]`, 'supressao');
      await quantidadeDoItem(page, 2, '5', NOVO_ADITIVO); await espera(300);
      confere('suprimir tudo do item 2 (5 → 0) é recusado ao vivo: "ficaria com quantidade zero ou negativa"; o item 1 em 7 (igual ao empenhado) já não é problema',
        (await aoVivo()).some(t => t.includes('O Item 2 (Kit de peças de reposição) ficaria com quantidade zero ou negativa.')) && !(await aoVivo()).some(t => /O Item 1 \(/.test(t)), JSON.stringify(await aoVivo()));
      await quantidadeDoItem(page, 2, '1', NOVO_ADITIVO);
      await quantidadeDoItem(page, 3, '10', NOVO_ADITIVO); await espera(300);
      l = await linhasDoAditivoNovo(page);
      confere('a prévia mostra o que sobra: item 1 → 7, item 2 → 4 e item 3 → 260,5; nenhuma linha em alerta', l.map(x => x.c[7]).join('|') === '7|4|260,5' && l.every(x => !/acn-linha-alerta/.test(x.cls) && !x.invalido), JSON.stringify(l));
      const fv = await aoVivo();
      confere('como é ata de registro de preços e há acréscimo, a tela avisa em vermelho que o acréscimo costuma ser vedado e que grava mesmo assim; sem problema de quantidade', fv.some(t => /Numa ata de registro de preços o acréscimo de quantidade costuma ser vedado/.test(t) && /Isto só avisa: o aditivo grava mesmo assim\./.test(t)) && !fv.some(t => /ficaria com quantidade zero|já tem .* empenhadas/.test(t)), JSON.stringify(fv));
      await digitar(page, 'Identificação (opcional)', 'Ajuste de quantidades', NOVO_ADITIVO);
      await definir(page, await campo(page, 'Data de assinatura', NOVO_ADITIVO), dia(-2));
      await foto(page, 'aditivo_quantidade');
      await salvar();
      await esperarSumir(page, NOVO_ADITIVO); await espera(300);
      const ch = chamadas(S, 'aditivo');
      confere('o que vai ao banco: o aditivo novo, a ata e SÓ as 3 linhas digitadas, com o sinal na variação ("-3", "-1", "10") e o carimbo que a tela leu de cada item',
        ch.length === 1 && ch[0].corpo.p_id === null && ch[0].corpo.p_atualizado_em === null && JSON.stringify(ch[0].corpo.p_dados) === JSON.stringify({
          instrumento_id: ATA, tipo: 'quantidade', identificacao: 'Ajuste de quantidades', data_assinatura: dia(-2), observacao: '',
          itens: [{ item_id: iid(1), variacao: '-3', item_atualizado_em: STAMP0 }, { item_id: iid(2), variacao: '-1', item_atualizado_em: STAMP0 }, { item_id: iid(3), variacao: '10', item_atualizado_em: STAMP0 }],
        }), JSON.stringify(ch));
      confere('uma só gravação, pela função do banco', gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      confere('o aviso verde diz que o aditivo 6 foi registrado', (await toasts(page)).some(t => /Aditivo 6 "Ajuste de quantidades" registrado\./.test(t)), JSON.stringify(await toasts(page)));
      const fp = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a página mostra o aviso que o banco devolveu (acréscimo em ata) com o botão "Entendi"', fp.some(t => /Aditivo 6 "Ajuste de quantidades": gravado, mas atenção\./.test(t) && /Ele foi registrado\./.test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Entendi'), JSON.stringify(fp));
      await espera(800);
      const t = await linhasDaTabela(page, 'Aditivo');
      confere('o aditivo novo está no alto da lista: "3 itens: item 1 -3, item 2 -1, item 3 +10"', t.length === 5 && t[0].celulas[0] === 'Aditivo 6 Ajuste de quantidades' && t[0].celulas[1] === 'Quantidade' && t[0].celulas[2] === '3 itens: item 1 -3, item 2 -1, item 3 +10' && t[0].celulas[3] === br(dia(-2)), JSON.stringify(t[0]));
      const k = await kpis(page);
      confere('os números: 5 ativos (2 prorrogações · 3 de quantidade · 1 cancelado) e 3 itens com aditivo (3 aditivos de quantidade em vigor)', k[0].val === '5' && k[0].sub === '2 prorrogações · 3 de quantidade · 1 cancelado' && k[2].val === '3' && k[2].sub === '3 aditivos de quantidade em vigor', JSON.stringify(k));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata diz o que mudou, com a quantidade de antes e a de depois, sem dinheiro', h.includes('ZZTESTE registrou o aditivo 6 "Ajuste de quantidades" (quantidade): item 1: -3 un (10 → 7); item 2: -1 cj (5 → 4); item 3: +10 m (250,5 → 260,5)') && !/R\$/.test(h), h.slice(-500));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" a quantidade é a nova e a frase soma todos os aditivos ativos: item 1 "7 · edital 5 · aditivos +2", item 2 "4 · edital 6 · aditivos -2", item 3 "260,5 · edital 200 · aditivos +60,5"',
        de('1')[3] === '7 edital 5 · aditivos +2' && de('2')[3] === '4 edital 6 · aditivos -2' && de('3')[3] === '260,5 edital 200 · aditivos +60,5', JSON.stringify(it));
      confere('o saldo novo: o item 1 (registrada 7, empenhada 7) fica esgotado; o item 3 tem saldo 160,25 (260,5 − 100,25)', /^0\b/.test(de('1')[5]) && de('1')[5].includes('Esgotado') && de('3')[5] === '160,25', JSON.stringify({ i1: de('1'), i3: de('3') }));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A5 Ver, corrigir os textos e cancelar um aditivo de quantidade: o que a janela mostra, a trava do empenho, o motivo, o que vai ao banco e o efeito desfeito', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const linhasDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim())), sel);
      const rodapeDe = (sel) => page.evaluate((s) => { const b = [...document.querySelector(s).querySelectorAll('.acn-modal-rodape button')].find(x => x.innerText.trim() === 'Cancelar este aditivo'); return b ? { off: b.disabled, title: b.getAttribute('title') || '' } : null; }, sel);
      const ajudaDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-ajuda')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '), sel);
      const historicoDe = (sel) => page.$$eval(`${sel} .acn-ct-historico li`, els => els.map(li => li.innerText.replace(/\s+/g, ' ').trim()));
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      // ── o aditivo 2 (item 1 +5): não se cancela, porque o item 1 ficaria com 5 e já tem 7 empenhadas ──
      const J2 = JANELA_DO_ADITIVO('Aditivo 2');
      await abrirAditivoDaLista(page, 2, J2);
      const j2 = await lerJanelaDoAditivo(page, J2);
      confere('abre com o foco nela, "O que o aditivo fez" (Antes · Variação · Depois), os dados e o histórico dele; a janela é larga (tem tabela) e não tem o grupo de escolher o tipo', !!j2 && j2.foco && j2.semLabel === 0 && JSON.stringify(j2.legendas) === JSON.stringify(['O que o aditivo fez', 'Dados do aditivo', 'Histórico do aditivo']) && JSON.stringify(j2.th) === JSON.stringify(['Nº', 'Descrição', 'Un', 'Antes', 'Variação', 'Depois']) && j2.larga, JSON.stringify(j2));
      confere('a tabela diz o que o aditivo fez: item 1 de 5 para 10 (+5)', JSON.stringify(await linhasDe(J2)) === JSON.stringify([['1', 'Carreta reboque para UTV', 'un', '5', '+5', '10']]), JSON.stringify(await linhasDe(J2)));
      const b2 = await rodapeDe(J2), a2 = await ajudaDe(J2);
      confere('"Cancelar este aditivo" fica desligado e diz por quê (o item 1 ficaria abaixo do que já foi empenhado), na dica do botão e no texto da janela',
        !!b2 && b2.off && b2.title.includes('O Item 1 (Carreta reboque para UTV) já tem 7 un empenhadas, então cancelar este acréscimo deixaria a quantidade registrada abaixo disso. Cancele antes o empenho que passa do que sobraria.') && a2.includes('Este aditivo não pode ser cancelado agora: O Item 1'), JSON.stringify({ b2, a2 }));
      confere('os textos vêm preenchidos (data de assinatura; identificação e observação vazias) e o histórico do aditivo diz quem o registrou', (await valorDe(page, 'Data de assinatura', J2)) === dia(-60) && (await valorDe(page, 'Identificação (opcional)', J2)) === '' && (await valorDe(page, 'Observação', J2)) === '' && (await historicoDe(J2)).length === 1 && /Fulano registrou o aditivo$/.test((await historicoDe(J2))[0]), JSON.stringify(await historicoDe(J2)));
      await clicarBotao(page, 'Cancelar', `${J2} .acn-modal-rodape`); await espera(300);
      confere('"Cancelar" (fechar) sem ter mudado nada fecha sem perguntar e sem gravar', !(await page.$(J2)) && !(await page.$('.acn-dialogo')) && gravadas(gravacoes).length === 0);
      // ── o aditivo 3: corrigir a observação ──
      const T3 = 'Aditivo 3 "2º Termo Aditivo"', J3 = JANELA_DO_ADITIVO(T3);
      await abrirAditivoDaLista(page, 3, J3);
      confere('o aditivo 3 mostra os dois itens (item 2 de 6 para 5; item 3 de 200 para 250,5) e o cancelar está LIGADO, com a dica de que nada se apaga',
        JSON.stringify(await linhasDe(J3)) === JSON.stringify([['2', 'Kit de peças de reposição', 'cj', '6', '-1', '5'], ['3', 'Cabo de aço 6 mm', 'm', '200', '+50,5', '250,5']]) && (await rodapeDe(J3)).off === false && (await ajudaDe(J3)).includes('Cancelar desfaz o efeito do aditivo e guarda o motivo; nada se apaga.'), JSON.stringify({ l: await linhasDe(J3), b: await rodapeDe(J3) }));
      confere('identificação e observação vêm preenchidas', (await valorDe(page, 'Identificação (opcional)', J3)) === '2º Termo Aditivo' && (await valorDe(page, 'Observação', J3)) === 'Ajuste do kit e do cabo');
      await digitar(page, 'Observação', 'Ajuste do kit e do cabo (corrigido)', J3);
      await foto(page, 'aditivo_aberto');
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`);
      await esperarSumir(page, J3); await espera(300);
      const e1 = chamadas(S, 'aditivo');
      confere('a correção vai pelo código do aditivo, com o carimbo que a tela leu, e SÓ os três textos (nada de itens nem de vigência)', e1.length === 1 && e1[0].corpo.p_id === aid(3) && e1[0].corpo.p_atualizado_em === STAMP_A
        && JSON.stringify(e1[0].corpo.p_dados) === JSON.stringify({ identificacao: '2º Termo Aditivo', data_assinatura: '', observacao: 'Ajuste do kit e do cabo (corrigido)' }), JSON.stringify(e1));
      confere('o aviso verde diz "corrigido" e foi uma só gravação, pela função do banco', (await toasts(page)).some(t => /Aditivo 3 "2º Termo Aditivo" corrigido\./.test(t)) && gravadas(gravacoes).length === 1 && /licitacao_aditivo_gravar/.test(gravadas(gravacoes)[0].url), JSON.stringify({ t: await toasts(page), g: gravadas(gravacoes).map(g => g.url) }));
      await espera(900);
      await abrirAditivoDaLista(page, 3, J3);
      const h3 = await historicoDe(J3);
      confere('reaberto: a observação nova está lá e o histórico do aditivo tem duas linhas, a nova primeiro ("alterou: observação")', (await valorDe(page, 'Observação', J3)) === 'Ajuste do kit e do cabo (corrigido)' && h3.length === 2 && /ZZTESTE alterou: observação$/.test(h3[0]) && /Fulano registrou o aditivo$/.test(h3[1]), JSON.stringify(h3));
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`);
      await esperarSumir(page, J3); await espera(300);
      confere('salvar sem mudar nada vai ao banco, que responde "sem mudança", e o aviso diz "Nada mudou neste aditivo."', chamadas(S, 'aditivo').length === 2 && (await toasts(page)).some(t => /Nada mudou neste aditivo\./.test(t)) && S.aditivos.find(a => a.id === aid(3)).historico.length === 2, JSON.stringify(await toasts(page)));
      // ── cancelar o aditivo 3 ──
      await espera(700);
      await abrirAditivoDaLista(page, 3, J3);
      await clicarBotao(page, 'Cancelar este aditivo', J3);
      await esperarPergunta(page);
      const pergunta = await page.$eval('.acn-dialogo', e => e.innerText.replace(/\s+/g, ' '));
      confere('a pergunta do cancelamento diz o nome do aditivo, que as quantidades voltam e que a linha fica guardada com o motivo', pergunta.includes('Cancelar o Aditivo 3 "2º Termo Aditivo"?') && pergunta.includes('As quantidades dos itens voltam ao que eram antes dele e a linha continua guardada, com o motivo.'), pergunta);
      await page.type('.acn-dialogo-campo', 'abc');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(500);
      confere('motivo com menos de 5 letras é recusado na tela e NADA vai ao banco', (await faixasVermelhas(page, J3)).some(t => /Diga o motivo do cancelamento \(5 letras ou mais\)\./.test(t)) && chamadas(S, 'cancelar_aditivo').length === 0, JSON.stringify(await faixasVermelhas(page, J3)));
      await clicarBotao(page, 'Cancelar este aditivo', J3);
      await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Lançado na ata errada');
      const carimboAntes = S.aditivos.find(a => a.id === aid(3)).atualizado_em;
      await clicarBotao(page, 'Confirmar', '.acn-dialogo');
      await esperarSumir(page, J3); await espera(300);
      const cc = chamadas(S, 'cancelar_aditivo');
      confere('o que vai ao banco: o código, o motivo e o carimbo que a tela leu (o da última correção, não o do começo)', cc.length === 1 && cc[0].corpo.p_id === aid(3) && cc[0].corpo.p_motivo === 'Lançado na ata errada' && cc[0].corpo.p_atualizado_em === carimboAntes && carimboAntes !== STAMP_A, JSON.stringify(cc));
      confere('o aviso verde diz que as quantidades voltaram', (await toasts(page)).some(t => /Aditivo 3 "2º Termo Aditivo" cancelado: as quantidades voltaram\./.test(t)), JSON.stringify(await toasts(page)));
      await espera(900);
      const k = await kpis(page);
      confere('a página releu: 3 ativos (2 prorrogações · 1 de quantidade · 2 cancelados) e só o item 1 com aditivo', k[0].val === '3' && k[0].sub === '2 prorrogações · 1 de quantidade · 2 cancelados' && k[2].val === '1' && k[2].sub === '1 aditivo de quantidade em vigor', JSON.stringify(k));
      confere('os ativos agora são 5, 2 e 1', JSON.stringify((await linhasDaTabela(page, 'Aditivo')).map(r => r.celulas[0].split(' ').slice(0, 2).join(' '))) === JSON.stringify(['Aditivo 5', 'Aditivo 2', 'Aditivo 1']));
      await clicarChip(page, 'Mostrar', 'Cancelados 2'); await espera(300);
      const JC = JANELA_DO_ADITIVO(T3 + ' · cancelado');
      await abrirAditivoDaLista(page, 3, JC);
      const jc = await lerJanelaDoAditivo(page, JC);
      const faixaC = (await faixasVermelhas(page, JC))[0] || '';
      confere('o cancelado só se lê: faixa vermelha com quem cancelou e o motivo, todos os campos travados e só o botão "Fechar"', !!jc && /Aditivo cancelado em .* por ZZTESTE\. Motivo: Lançado na ata errada\./.test(faixaC) && jc.todosTravados && JSON.stringify(jc.rodape.map(b => b.t)) === JSON.stringify(['Fechar']), JSON.stringify({ faixaC, jc }));
      confere('e a tabela dele segue mostrando o que o aditivo tinha feito', JSON.stringify(await linhasDe(JC)) === JSON.stringify([['2', 'Kit de peças de reposição', 'cj', '6', '-1', '5'], ['3', 'Cabo de aço 6 mm', 'm', '200', '+50,5', '250,5']]), JSON.stringify(await linhasDe(JC)));
      await foto(page, 'aditivo_cancelado');
      await clicarBotao(page, 'Fechar', `${JC} .acn-modal-rodape`); await espera(300);
      confere('"Fechar" fecha sem perguntar e sem gravar nada além do que já foi gravado (a correção, o "sem mudança" e o cancelamento: 3 gravações)', !(await page.$(JC)) && gravadas(gravacoes).length === 3, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata registra a correção e o cancelamento (com o que as quantidades fizeram na volta), sem dinheiro', h.includes('ZZTESTE editou o aditivo 3: observação') && h.includes('ZZTESTE cancelou o aditivo 3 "2º Termo Aditivo" (quantidade; Lançado na ata errada): item 2: +1 cj (5 → 6); item 3: -50,5 m (250,5 → 200)') && !/R\$/.test(h), h.slice(-600));
      await clicarAbaDeDentro(page, 'Itens e saldo'); await espera(500);
      const it = (await linhasDaTabela(page, 'Nº')).map(r => r.celulas);
      const de = (n) => it.find(c => c[0] === n);
      confere('em "Itens e saldo" as quantidades voltaram (item 2: 6; item 3: 200) e a frase dos aditivos saiu desses itens; o item 1 segue com a do aditivo 2', de('2')[3] === '6' && de('3')[3] === '200' && de('1')[3] === '10 edital 5 · aditivos +5', JSON.stringify(it));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A6 Cancelar a prorrogação: só a mais nova se cancela; a vigência volta e a mais antiga passa a poder ser cancelada; sem prorrogação volta a faixa de vigência vencida', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const rodapeDe = (sel) => page.evaluate((s) => { const b = [...document.querySelector(s).querySelectorAll('.acn-modal-rodape button')].find(x => x.innerText.trim() === 'Cancelar este aditivo'); return b ? { off: b.disabled, title: b.getAttribute('title') || '' } : null; }, sel);
      const ajudaDe = (sel) => page.evaluate((s) => [...document.querySelector(s).querySelectorAll('.acn-ajuda')].map(a => a.innerText.replace(/\s+/g, ' ')).join(' | '), sel);
      const cancelar = async (janela, motivo) => {
        await clicarBotao(page, 'Cancelar este aditivo', janela);
        await esperarPergunta(page);
        await page.type('.acn-dialogo-campo', motivo);
        await clicarBotao(page, 'Confirmar', '.acn-dialogo');
        await esperarSumir(page, janela); await espera(900);
      };
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      const J1 = JANELA_DO_ADITIVO('Aditivo 1 "1º Termo Aditivo"');
      await abrirAditivoDaLista(page, 1, J1);
      const corpo1 = await page.$eval(J1, e => e.innerText.replace(/\s+/g, ' '));
      confere('o aditivo 1 mostra "Fim da vigência: antes → depois" (sem tabela de itens) e os textos vêm preenchidos', corpo1.includes(`Fim da vigência: ${br(dia(-165))} → ${br(dia(35))}`) && (await valorDe(page, 'Observação', J1)) === 'Prorrogação por 12 meses' && (await valorDe(page, 'Data de assinatura', J1)) === dia(-170) && !(await page.$(`${J1} table`)), corpo1.slice(0, 300));
      const b1 = await rodapeDe(J1), a1 = await ajudaDe(J1);
      confere('o cancelar do aditivo 1 fica desligado: há um aditivo de prazo mais novo (o 5)', !!b1 && b1.off && b1.title === 'Há um aditivo de prazo mais novo (o aditivo 5) que parte da vigência deste. Cancele primeiro o mais novo.' && a1.includes('Este aditivo não pode ser cancelado agora: Há um aditivo de prazo mais novo (o aditivo 5)'), JSON.stringify({ b1, a1 }));
      await clicarBotao(page, 'Cancelar', `${J1} .acn-modal-rodape`); await espera(300);
      // ── o 5 (o mais novo) se cancela ──
      const J5 = JANELA_DO_ADITIVO('Aditivo 5');
      await abrirAditivoDaLista(page, 5, J5);
      confere('o aditivo 5 pode ser cancelado (o botão está ligado)', (await rodapeDe(J5)).off === false);
      await cancelar(J5, 'Prorrogação lançada por engano');
      const c5 = chamadas(S, 'cancelar_aditivo');
      confere('o que vai ao banco: o aditivo 5, o motivo e o carimbo que a tela leu', c5.length === 1 && c5[0].corpo.p_id === aid(5) && c5[0].corpo.p_motivo === 'Prorrogação lançada por engano' && c5[0].corpo.p_atualizado_em === STAMP_A, JSON.stringify(c5));
      confere('o aviso verde diz que a vigência voltou', (await toasts(page)).some(t => /Aditivo 5 cancelado: a vigência voltou\./.test(t)), JSON.stringify(await toasts(page)));
      let k = await kpis(page);
      const dados = await page.$eval('.acn-ct-dados', e => e.innerText.replace(/\s+/g, ' '));
      confere('a página releu: o fim da vigência voltou para o do aditivo 1 e agora a ata foi prorrogada uma vez ("ia até" o do edital)', k[0].val === '3' && k[1].val === br(dia(35)) && k[1].sub === `prorrogada uma vez: ia até ${br(dia(-165))}` && dados.includes(`Vigência até ${br(dia(35))} · prorrogada (ia até ${br(dia(-165))})`), JSON.stringify({ k: k.slice(0, 2), dados: dados.slice(0, 200) }));
      const h = await page.$eval('.acn-ct-painel', e => e.innerText.replace(/\s+/g, ' '));
      confere('o histórico da ata diz que a vigência voltou de um dia para o outro', h.includes(`ZZTESTE cancelou o aditivo 5 (prazo; Prorrogação lançada por engano): a vigência voltou de ${br(dia(200))} para ${br(dia(35))}`), h.slice(-400));
      // ── agora o 1 pode ser cancelado ──
      await abrirAditivoDaLista(page, 1, J1);
      confere('agora o aditivo 1 é o mais novo e o cancelar está ligado', (await rodapeDe(J1)).off === false);
      await cancelar(J1, 'Prorrogação sem base legal');
      confere('cancelar o aditivo 1 também vai pela função do banco, com o carimbo dele', chamadas(S, 'cancelar_aditivo').length === 2 && chamadas(S, 'cancelar_aditivo')[1].corpo.p_id === aid(1), JSON.stringify(chamadas(S, 'cancelar_aditivo')));
      k = await kpis(page);
      confere('sem nenhuma prorrogação ativa: "nunca prorrogada · marcada como não prorrogável" e o fim da vigência é o do edital', k[1].val === br(dia(-165)) && k[1].sub === 'nunca prorrogada · marcada como não prorrogável', JSON.stringify(k[1]));
      const fx = await faixasVermelhas(page, '.acn-ct-pagina');
      confere('a ata voltou a vencer há muito tempo: a faixa vermelha da vigência vencida volta e oferece "Registrar prorrogação"', fx.some(t => new RegExp(`A vigência acabou em ${br(dia(-165))}`).test(t)) && (await botoes(page, '.acn-ct-pagina')).some(b => b.t === 'Registrar prorrogação'), JSON.stringify(fx));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A7 O banco recusa: item mexido por outra pessoa (LA036), aditivo mexido (LA003), ordem dos aditivos de prazo (LA042) e uma recusa comum (LA020): o botão certo em cada caso e o digitado fica', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const FAIXA_TOPO = '.acn-modal-corpo > .acn-faixa.tom-erro';
      const topo = (sel) => page.evaluate((s, f) => [...document.querySelector(s).querySelectorAll(f)].map(x => ({ texto: x.innerText.replace(/\s+/g, ' ').trim(), botoes: [...x.querySelectorAll('button')].map(b => b.innerText.trim()) })), sel, FAIXA_TOPO);
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(400);
      // ── 1. item mexido por outra pessoa (LA036) → "Ler os dados de novo": relê SEM fechar e o digitado fica ──
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      await quantidadeDoItem(page, 1, '1', NOVO_ADITIVO); await espera(300);
      const NOVA_HORA = '2026-11-30T16:00:00.000001+00:00';
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA036', erro: 'Outra pessoa mexeu no item "Carreta reboque para UTV" depois que você abriu. Releia e faça de novo.', reler: true };
      S.aoRecusarAditivo = () => { const x = S.itens.find(i => i.id === iid(1)); x.quantidade_registrada = 11; x.atualizado_em = NOVA_HORA; };
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(700);
      let f = await topo(NOVO_ADITIVO);
      confere('a faixa vermelha traz a frase do banco e SÓ o botão "Ler os dados de novo"; a janela segue aberta', f.length === 1 && /Outra pessoa mexeu no item "Carreta reboque para UTV"/.test(f[0].texto) && f[0].botoes.join('|') === 'Ler os dados de novo' && !!(await page.$(NOVO_ADITIVO)), JSON.stringify(f));
      let l = await linhasDoAditivoNovo(page);
      confere('o que foi digitado continua lá (item 1 com 1) e o item ainda mostra a quantidade velha (10): a tela não adivinha', l[0].qtd === '1' && l[0].c[3] === '10', JSON.stringify(l[0]));
      await clicarBotao(page, 'Ler os dados de novo', `${NOVO_ADITIVO} ${FAIXA_TOPO}`); await espera(1000);
      l = await linhasDoAditivoNovo(page);
      confere('"Ler os dados de novo" relê a página SEM fechar a janela: o item 1 agora mostra 11, o 1 digitado continua e a prévia diz 12', !!(await page.$(NOVO_ADITIVO)) && l[0].c[3] === '11' && l[0].qtd === '1' && l[0].c[7] === '12', JSON.stringify(l[0]));
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`);
      await esperarSumir(page, NOVO_ADITIVO); await espera(500);
      const c = chamadas(S, 'aditivo');
      confere('a segunda tentativa leva o carimbo NOVO do item (o que a releitura trouxe) e grava: o item 1 vira 12', c.length === 2 && c[0].corpo.p_dados.itens[0].item_atualizado_em === STAMP0 && c[1].corpo.p_dados.itens[0].item_atualizado_em === NOVA_HORA
        && S.aditivos.length === 6 && S.itens.find(i => i.id === iid(1)).quantidade_registrada === 12, JSON.stringify(c.map(x => x.corpo.p_dados.itens)));
      // ── 2. aditivo mexido por outra pessoa (LA003) → "Fechar e ler de novo" ──
      await espera(700);
      const J3 = JANELA_DO_ADITIVO('Aditivo 3 "2º Termo Aditivo"');
      await abrirAditivoDaLista(page, 3, J3);
      await digitar(page, 'Observação', 'Mudei isto', J3);
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA003', erro: 'Outra pessoa mexeu neste aditivo depois que você abriu. Releia e faça de novo.', reler: true };
      await clicarBotao(page, 'Salvar alterações', `${J3} .acn-modal-rodape`); await espera(700);
      f = await topo(J3);
      const c3 = chamadas(S, 'aditivo')[2];
      confere('a correção leva o código do aditivo e o carimbo que a tela leu; a recusa mostra a frase do banco e SÓ o botão "Fechar e ler de novo"', !!c3 && c3.corpo.p_id === aid(3) && c3.corpo.p_atualizado_em === STAMP_A && c3.corpo.p_dados.observacao === 'Mudei isto'
        && f.length === 1 && /Outra pessoa mexeu neste aditivo/.test(f[0].texto) && f[0].botoes.join('|') === 'Fechar e ler de novo', JSON.stringify({ c3, f }));
      await clicarBotao(page, 'Fechar e ler de novo', `${J3} ${FAIXA_TOPO}`); await espera(1000);
      confere('"Fechar e ler de novo" fecha a janela e relê a página (a lista tem os 5 ativos: 6, 5, 3, 2 e 1)', !(await page.$(J3)) && (await linhasDaTabela(page, 'Aditivo')).length === 5, JSON.stringify((await linhasDaTabela(page, 'Aditivo') || []).map(r => r.celulas[0])));
      // ── 3. a ordem dos aditivos de prazo (LA042): "Ler os dados de novo" mesmo quando o banco não pede para reler ──
      const J5 = JANELA_DO_ADITIVO('Aditivo 5');
      await abrirAditivoDaLista(page, 5, J5);
      S.respostaDoProximoCancelamentoDeAditivo = { ok: false, codigo: 'LA042', erro: 'Há um aditivo de prazo mais novo (o aditivo 7) que parte da vigência deste. Cancele primeiro o mais novo.', reler: false };
      await clicarBotao(page, 'Cancelar este aditivo', J5); await esperarPergunta(page);
      await page.type('.acn-dialogo-campo', 'Teste da ordem');
      await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(700);
      f = await topo(J5);
      confere('a recusa da ordem (LA042) mostra a frase do banco e o botão "Ler os dados de novo": a tela estava velha, mesmo sem o banco pedir para reler', f.length === 1 && /Há um aditivo de prazo mais novo/.test(f[0].texto) && f[0].botoes.join('|') === 'Ler os dados de novo', JSON.stringify(f));
      await clicarBotao(page, 'Ler os dados de novo', `${J5} ${FAIXA_TOPO}`); await espera(900);
      confere('"Ler os dados de novo" relê e a janela do aditivo segue aberta', !!(await page.$(J5)));
      await clicarBotao(page, 'Cancelar', `${J5} .acn-modal-rodape`); await espera(300);
      // ── 4. uma recusa que é do que foi digitado (LA020): só a frase, sem botão, e o digitado fica ──
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel');
      await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(500);
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(300);
      const sug = maisMeses(dia(200), 12);
      await definir(page, await campo(page, 'Novo fim da vigência *', NOVO_ADITIVO), sug);
      S.respostaDoProximoAditivo = { ok: false, codigo: 'LA020', erro: `A nova vigência (${br(sug)}) tem de ser depois da atual (${br(sug)}).`, reler: false };
      await clicarBotao(page, 'Registrar aditivo', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(700);
      f = await topo(NOVO_ADITIVO);
      confere('uma recusa que é do que foi digitado (LA020) mostra só a frase, sem botão de reler, e a data digitada continua no campo', f.length === 1 && /tem de ser depois da atual/.test(f[0].texto) && f[0].botoes.length === 0 && (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug, JSON.stringify(f));
      confere('as quatro recusas foram 4 chamadas ao banco (3 do registrar/corrigir e 1 de cancelar) e nada mais foi gravado', chamadas(S, 'aditivo').length === 4 && chamadas(S, 'cancelar_aditivo').length === 1 && gravadas(gravacoes).length === 5, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
      // fechar com o digitado: o Esc pergunta antes
      await page.keyboard.press('Escape'); await espera(500);
      confere('o Esc com algo digitado pergunta antes ("O que foi digitado ainda não foi gravado e se perde") e a janela segue aberta', !!(await page.$('.acn-dialogo')) && /O que foi digitado ainda não foi gravado e se perde/.test(await page.$eval('.acn-dialogo', e => e.innerText)) && !!(await page.$(NOVO_ADITIVO)));
      await clicarBotao(page, 'Cancelar', '.acn-dialogo'); await espera(300);
      confere('"Cancelar" na pergunta mantém a janela e o que foi digitado', !(await page.$('.acn-dialogo')) && (await valorDe(page, 'Novo fim da vigência *', NOVO_ADITIVO)) === sug);
      await page.keyboard.press('Escape'); await espera(500);
      // a pergunta fala em "se perde": o sistema a pinta como perigo e o botão diz "Sim, continuar"
      await clicarBotao(page, 'Sim, continuar', '.acn-dialogo'); await espera(400);
      confere('"Sim, continuar" fecha a janela sem gravar', !(await page.$(NOVO_ADITIVO)) && !(await page.$('.acn-dialogo')) && chamadas(S, 'aditivo').length === 4 && gravadas(gravacoes).length === 5);
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const S = novoServidor(); semearAditivos(S);
    await cenario('A8 O fim da vigência vem dos aditivos de prazo: na janela de edição da ata o campo fica travado; no contrato (sem aditivo), ou com os aditivos cancelados, fica livre; se a leitura falha a tela diz', { simular: S.simular, escritaSimulada: S.escrita }, async ({ page, gravacoes }) => {
      const abrirEdicao = async (rotulo) => {
        await clicarBotao(page, 'Editar', '.acn-ct-cab');
        const E = `[role=dialog][aria-label="Editar ${rotulo}"]`;
        await page.waitForSelector(E, { timeout: 20000 }); await espera(1000);
        return E;
      };
      const lerFim = async (E) => {
        const s = await campo(page, 'Fim da vigência *', E);
        return { ...(await page.$eval(s, e => ({ off: e.disabled, v: e.value }))), texto: await page.$eval(E, d => d.innerText.replace(/\s+/g, ' ')) };
      };
      await abrirPagina(page, ATA);
      let E = await abrirEdicao('Ata 001/2026');
      let fim = await lerFim(E);
      confere('com aditivo de prazo ativo o campo "Fim da vigência" fica travado, com a data de hoje, e a dica diz que ela vem dos aditivos', fim.off && fim.v === dia(200) && fim.texto.includes(`O fim da vigência vem dos aditivos de prazo (hoje vai até ${br(dia(200))}). Para mudar, registre um novo aditivo ou cancele o último.`), JSON.stringify({ off: fim.off, v: fim.v, t: fim.texto.slice(0, 400) }));
      confere('o resto da janela segue livre (a observação aceita texto)', (await page.$eval(await campo(page, 'Observação', E), e => !e.disabled)) === true);
      await foto(page, 'ata_vigencia_travada');
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      confere('fechar não grava nada', !(await page.$(E)) && gravadas(gravacoes).length === 0);
      // ── o contrato não tem aditivo: o campo é livre e a dica é a de sempre ──
      await abrirPagina(page, CONTRATO);
      E = await abrirEdicao('Contrato 45/2025');
      fim = await lerFim(E);
      confere('no contrato (sem aditivo) o campo fica livre e a dica é a de sempre', !fim.off && fim.v === dia(90) && fim.texto.includes('É com ele que o sistema avisa o vencimento.') && !/vem dos aditivos/.test(fim.texto), JSON.stringify({ off: fim.off, v: fim.v }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      // ── os aditivos de prazo da ata cancelados: só o ATIVO trava ──
      S.aditivos.filter(a => a.tipo === 'prazo').forEach(a => { a.situacao = 'cancelado'; });
      await abrirPagina(page, ATA);
      E = await abrirEdicao('Ata 001/2026');
      fim = await lerFim(E);
      confere('com os aditivos de prazo todos cancelados o campo volta a ser livre (só o aditivo ativo trava)', !fim.off && !/vem dos aditivos/.test(fim.texto), JSON.stringify({ off: fim.off }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      // ── a leitura dos aditivos falha na hora de abrir a janela: a tela não afirma que está livre ──
      semearAditivos(S);
      await abrirPagina(page, ATA);
      S.falharLeitura = true;
      E = await abrirEdicao('Ata 001/2026');
      fim = await lerFim(E);
      confere('se a leitura falha o campo segue livre e a dica diz que não deu para conferir (o banco recusaria a mudança)', !fim.off && fim.texto.includes('Não deu para conferir se há aditivo de prazo: se houver, o banco recusa a mudança do fim da vigência.'), JSON.stringify({ off: fim.off, t: fim.texto.slice(0, 300) }));
      await clicarBotao(page, 'Cancelar', `${E} .acn-modal-rodape`); await espera(300);
      confere('nada foi gravado em nenhum momento', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes).map(g => g.url)));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 768', 768, 1024, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor(); semearAditivos(S);
    await cenario(`A9 Layout em ${nome}: a aba Histórico e as janelas do aditivo sem rolagem para o lado e com o rodapé à vista`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
      const n = largura;
      const dentroDaTela = (dialogo) => page.evaluate((s) => {
        const d = document.querySelector(s); if (!d) return { achou: false };
        const r = d.getBoundingClientRect();
        const rod = d.querySelector('.acn-modal-rodape'); const rr = rod ? rod.getBoundingClientRect() : null;
        // um campo "fora" é o que passa da moldura SEM estar numa área que rola de propósito (tabela com barra)
        const fora = [...d.querySelectorAll('input,select,textarea')].filter(c => { const b = c.getBoundingClientRect(); if (!b.width) return false; if (c.closest('.acn-rolagem')) return false; return b.right > r.right + 1 || b.left < r.left - 1; }).length;
        const botoesFora = rod ? [...rod.querySelectorAll('button')].filter(b => { const x = b.getBoundingClientRect(); return x.right > innerWidth + 1 || x.left < -1 || x.bottom > innerHeight + 1; }).length : 0;
        return { achou: true, cabe: r.left >= -1 && r.right <= innerWidth + 1, semRolagemDaMoldura: d.scrollWidth <= d.clientWidth + 1, fora, botoesFora, rodapeNaTela: rr ? rr.bottom <= innerHeight + 1 : null };
      }, dialogo);
      const bom = (j) => j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela;
      await abrirPagina(page, ATA);
      await clicarAbaDeDentro(page, 'Histórico'); await espera(500);
      confere(`${nome}: aba "Histórico" sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      const barra = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-painel .acn-ct-barra-acoes button')].map(b => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim() || b.getAttribute('aria-label'), dentro: r.left >= -1 && r.right <= innerWidth + 1 }; }));
      confere(`${nome}: os botões da barra da aba (ler de novo e "Registrar aditivo") ficam inteiros na tela`, barra.length === 2 && barra.every(b => b.dentro), JSON.stringify(barra));
      await foto(page, `layout_historico_${n}`);
      // a janela da prorrogação
      await clicarBotao(page, 'Registrar aditivo', '.acn-ct-painel'); await page.waitForSelector(NOVO_ADITIVO, { timeout: 20000 }); await espera(400);
      await clicarChip(page, 'Tipo do aditivo', 'Prazo (prorrogação)', NOVO_ADITIVO); await espera(400);
      let j = await dentroDaTela(NOVO_ADITIVO);
      confere(`${nome}: janela da prorrogação (com o aviso de "não prorrogável") cabe na tela, sem campo fora da moldura e com o rodapé à vista`, bom(j), JSON.stringify(j));
      await foto(page, `layout_aditivo_prazo_${n}`);
      // a janela do aditivo de quantidade, com o item 1 preenchido
      await clicarChip(page, 'Tipo do aditivo', 'Quantidade (acréscimo ou supressão)', NOVO_ADITIVO); await espera(500);
      await page.select(`${NOVO_ADITIVO} select[aria-label="Acrescentar ou suprimir o item 1"]`, 'supressao');
      await quantidadeDoItem(page, 1, '3', NOVO_ADITIVO); await quantidadeDoItem(page, 3, '10', NOVO_ADITIVO); await espera(400);
      j = await dentroDaTela(NOVO_ADITIVO);
      confere(`${nome}: janela do aditivo de quantidade (com a prévia e o aviso de acréscimo em ata) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      const alc = await page.evaluate((s) => {
        const caixa = (e) => { const r = e.getBoundingClientRect(); const c = e.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { inteiro: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; };
        const d = document.querySelector(s);
        return { sel: caixa(d.querySelector('select[aria-label="Acrescentar ou suprimir o item 1"]')), qtd: caixa(d.querySelector('input[aria-label="Quantidade do item 1"]')) };
      }, NOVO_ADITIVO);
      confere(`${nome}: o seletor "Acrescentar/Suprimir" e o campo da quantidade aparecem inteiros, sem precisar rolar a tabela para o lado`, alc.sel.inteiro && alc.qtd.inteiro, JSON.stringify(alc));
      // a coluna "Depois" é a prévia do que sobra de cada item (o retorno do que a pessoa digitou): se ela cai para fora da tabela, a pessoa digita sem ver o resultado (achado nas fotos de 820 px, 01/12/2026)
      const rol = await page.evaluate((s) => {
        const d = document.querySelector(s), c = d.querySelector('.acn-ct-rolagem-linhas');
        const th = [...d.querySelectorAll('thead th')].find(x => x.textContent.trim() === 'Depois');
        const t = th ? th.getBoundingClientRect() : null, cr = c.getBoundingClientRect();
        return { cartoes: getComputedStyle(d.querySelector('thead')).display === 'none', sobra: c.scrollWidth - c.clientWidth, larguraVisivel: Math.round(c.clientWidth), larguraDaTabela: Math.round(c.scrollWidth), depoisInteiro: !!t && t.left >= cr.left - 1 && t.right <= cr.right + 1 };
      }, NOVO_ADITIVO);
      confere(`${nome}: a tabela do aditivo de quantidade não precisa rolar para o lado: a coluna "Depois" (a prévia do que sobra) fica à vista`, rol.cartoes || (rol.sobra <= 1 && rol.depoisInteiro), JSON.stringify(rol));
      await foto(page, `layout_aditivo_quantidade_${n}`);
      await clicarBotao(page, 'Cancelar', `${NOVO_ADITIVO} .acn-modal-rodape`); await espera(300);
      // um aditivo aberto (quantidade, com a tabela Antes · Variação · Depois) e um cancelado
      const J3 = JANELA_DO_ADITIVO('Aditivo 3 "2º Termo Aditivo"');
      await abrirAditivoDaLista(page, 3, J3);
      j = await dentroDaTela(J3);
      confere(`${nome}: janela do aditivo aberto (com o histórico dele) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      await foto(page, `layout_aditivo_aberto_${n}`);
      await clicarBotao(page, 'Cancelar', `${J3} .acn-modal-rodape`); await espera(300);
      await clicarChip(page, 'Mostrar', 'Todos 5'); await espera(300);
      const J4 = JANELA_DO_ADITIVO('Aditivo 4 · cancelado');
      await abrirAditivoDaLista(page, 4, J4);
      j = await dentroDaTela(J4);
      confere(`${nome}: janela do aditivo cancelado (a faixa com o motivo) cabe na tela e o rodapé fica à vista`, bom(j), JSON.stringify(j));
      await clicarBotao(page, 'Fechar', `${J4} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: depois de fechar as janelas a página segue sem rolagem lateral`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
    });
  }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const [nome, largura, altura, toque] of [['celular 360', 360, 740, true], ['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true], ['meia tela 960', 960, 900, false], ['tablet paisagem 1180', 1180, 820, true]]) {
    const S = novoServidor(); semearEntregas(S);
    await cenario(`S14 Layout em ${nome}: sem rolagem para o lado nas duas abas e nas seis janelas (com as entregas)`, { largura, altura, toque, simular: S.simular, escritaSimulada: S.escrita }, async ({ page }) => {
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
      await clicarBotao(page, 'Cancelar', '[role=dialog][aria-label="Empenho 2026NE000101"] .acn-modal-rodape'); await espera(300);
      if (await page.$('.acn-dialogo')) { await clicarBotao(page, 'Confirmar', '.acn-dialogo'); await espera(300); }
      // L3b: a janela das entregas do empenho e o formulário de uma entrega nova
      await abrirEntregas(page, '2026NE000101');
      const LISTA_E = JANELA_ENTREGAS('2026NE000101'), FORM_E = FORM_ENTREGA_NOVA('2026NE000101');
      j = await dentroDaTela(LISTA_E);
      confere(`${nome}: janela das entregas do empenho cabe na tela, sem campo fora da moldura e com o rodapé à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      await foto(page, `layout_entregas_${n}`);
      await clicarBotao(page, 'Registrar entrega', `${LISTA_E} .acn-modal-rodape`);
      await page.waitForSelector(FORM_E, { timeout: 20000 }); await espera(500);
      await clicarBotao(page, 'Entregou tudo o que faltava', FORM_E); await espera(300);
      j = await dentroDaTela(FORM_E);
      confere(`${nome}: formulário da entrega nova cabe na tela e o rodapé fica à vista`, j.achou && j.cabe && j.semRolagemDaMoldura && j.fora === 0 && j.botoesFora === 0 && j.rodapeNaTela, JSON.stringify(j));
      const qtdEntrega = await page.evaluate((s) => { const i = document.querySelector(`${s} input[aria-label="Quantidade entregue do item 3"]`); const r = i.getBoundingClientRect(); const c = i.closest('.acn-rolagem'); const cr = c ? c.getBoundingClientRect() : null; return { dentroDaTelaOuDaRolagem: r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 && (!cr || (r.left >= cr.left - 1 && r.right <= cr.right + 1)), larg: Math.round(r.width) }; }, FORM_E);
      confere(`${nome}: o campo da quantidade entregue aparece inteiro, sem precisar rolar a tabela para o lado`, qtdEntrega.dentroDaTelaOuDaRolagem, JSON.stringify(qtdEntrega));
      await foto(page, `layout_entrega_${n}`);
      // fecha as duas janelas e confere que a página (agora com a coluna e o filtro "Entrega") segue inteira na tela
      await clicarBotao(page, 'Cancelar', `${FORM_E} .acn-modal-rodape`); await espera(300);
      await clicarBotao(page, 'Fechar', `${LISTA_E} .acn-modal-rodape`); await espera(300);
      confere(`${nome}: depois de fechar as janelas a página segue sem rolagem lateral`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
    });
  }

  const falhas = resultados.filter(r => !r.ok);
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} conferências OK` + (falhas.length ? `; FALHARAM ${falhas.length}` : ''));
  fs.writeFileSync(__dirname + '/saida/resultado_contratos_itens.json', JSON.stringify(resultados, null, 1));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
