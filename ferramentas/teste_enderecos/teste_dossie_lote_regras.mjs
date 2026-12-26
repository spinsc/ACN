// Dossiê do lote (14/12/2026): o lote lido com UMA consulta por tabela (`carregarDossiesDoLote`) tem de dar o MESMO dossiê que cada OP lida sozinha (`carregarDossie`).
// Sem rede: o `./banco` vira um banco falso na memória, que entende os filtros que o sistema usa, corta em 1.000 linhas como o de verdade e conta os pedidos.
//   node ferramentas/teste_enderecos/teste_dossie_lote_regras.mjs
// Consulta, filtro ou tabela nova em OpVinculos.ts ou em OpVinculosLote.ts: acrescente o caso nos dados daqui (e o filtro no banco falso).
// ANTES=<pasta com um OpVinculos.ts antigo, com os imports apontando para src/> compara também o `carregarDossie` antigo com o de agora.
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) {
  if (s === './banco') return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent('const b = globalThis.__banco; export const bancoOp = b, bancoGeral = b, bancoDinamico = b;') };
  return n(s, c);
}`));

// ─── o banco falso ───────────────────────────────────────────────────────────
let TABELAS = {};
let RECUSADAS = new Set();
let pedidos = [];

/** Parte um filtro nas vírgulas de fora (respeita aspas, parênteses, chaves e colchetes). */
function partir(s) {
  const saida = []; let nivel = 0, aspas = false, atual = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (aspas) { atual += c; if (c === '\\') atual += s[++i]; else if (c === '"') aspas = false; continue; }
    if (c === '"') aspas = true;
    if ('([{'.includes(c)) nivel++;
    if (')]}'.includes(c)) nivel--;
    if (c === ',' && nivel === 0) { saida.push(atual); atual = ''; } else atual += c;
  }
  saida.push(atual);
  return saida;
}
const semAspas = (v) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/\\(.)/g, '$1') : v);
const comoLike = (padrao, semCaixa) => new RegExp('^' + padrao.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*/g, '.*').replace(/%/g, '.*').replace(/_/g, '.') + '$', semCaixa ? 'is' : 's');
const contido = (valor, parte) => (Array.isArray(parte) ? Array.isArray(valor) && parte.every((p) => valor.some((v) => contido(v, p)))
  : parte && typeof parte === 'object' ? !!valor && typeof valor === 'object' && Object.entries(parte).every(([k, v]) => contido(valor[k], v)) : valor === parte);

function condicao(termo) {
  const grupo = termo.match(/^(and|or)\((.*)\)$/s);
  if (grupo) { const cs = partir(grupo[2]).map(condicao); return grupo[1] === 'and' ? (l) => cs.every((f) => f(l)) : (l) => cs.some((f) => f(l)); }
  const m = termo.match(/^([a-z_0-9]+)\.([a-z]+)\.(.*)$/s);
  if (!m) throw new Error('filtro que o banco falso não entende: ' + termo);
  const [, col, op, bruto] = m;
  if (op === 'eq') { const v = semAspas(bruto); return (l) => l[col] != null && String(l[col]) === v; }
  if (op === 'like' || op === 'ilike') { const re = comoLike(semAspas(bruto), op === 'ilike'); return (l) => l[col] != null && re.test(String(l[col])); }
  if (op === 'in') { const vs = partir(bruto.slice(1, -1)).map(semAspas); return (l) => l[col] != null && vs.includes(String(l[col])); }
  if (op === 'cs' && bruto.startsWith('{')) { const vs = partir(bruto.slice(1, -1)).map(semAspas); return (l) => Array.isArray(l[col]) && vs.every((v) => l[col].includes(v)); }
  if (op === 'cs') { const parte = JSON.parse(bruto); return (l) => contido(l[col], parte); }
  if (op === 'ov') { const vs = partir(bruto.slice(1, -1)).map(semAspas); return (l) => Array.isArray(l[col]) && l[col].some((v) => vs.includes(v)); }
  throw new Error('operador que o banco falso não entende: ' + op);
}

function consulta(tabela) {
  const filtros = [], ordens = [];
  let colunas = '*', faixa = null, umSo = false, limite = null, contar = false;
  const q = {
    select(c, o) { colunas = c; contar = o?.count === 'exact'; return q; },
    eq(c, v) { filtros.push((l) => l[c] != null && String(l[c]) === String(v)); return q; },
    in(c, vs) { const s = vs.map(String); filtros.push((l) => l[c] != null && s.includes(String(l[c]))); return q; },
    is(c, v) { filtros.push((l) => (l[c] ?? null) === v); return q; },
    like(c, p) { const re = comoLike(p, false); filtros.push((l) => l[c] != null && re.test(String(l[c]))); return q; },
    ilike(c, p) { const re = comoLike(p, true); filtros.push((l) => l[c] != null && re.test(String(l[c]))); return q; },
    filter(c, op, v) { filtros.push(condicao(`${c}.${op}.${v}`)); return q; },
    or(s) { const cs = partir(s).map(condicao); filtros.push((l) => cs.some((f) => f(l))); return q; },
    order(c, o) { ordens.push([c, o?.ascending === false ? -1 : 1]); return q; },
    range(a, b) { faixa = [a, b]; return q; },
    limit(n) { limite = n; return q; },
    maybeSingle() { umSo = true; return q; },
    then(ok, falha) {
      return Promise.resolve().then(() => {
        pedidos.push(tabela);
        if (RECUSADAS.has(tabela)) return { data: null, error: { message: 'recusado de propósito' } };
        let linhas = (TABELAS[tabela] || []).filter((l) => filtros.every((f) => f(l)));
        if (ordens.length) linhas = [...linhas].sort((x, y) => { for (const [c, s] of ordens) { const a = x[c] ?? '￿', b = y[c] ?? '￿'; if (a !== b) return (a < b ? -1 : 1) * s; } return 0; });
        const casam = linhas.length;   // o que o banco conta antes de cortar
        const [de, ate] = faixa || [0, (limite ?? 1000) - 1];
        linhas = linhas.slice(de, Math.min(ate + 1, de + 1000));   // o banco nunca entrega mais de 1.000 por pedido
        const cols = colunas === '*' ? null : colunas.split(',');
        const data = linhas.map((l) => (cols ? Object.fromEntries(cols.map((c) => [c, l[c] ?? null])) : structuredClone(l)));
        return { data: umSo ? data[0] ?? null : data, error: null, count: contar ? casam : null };
      }).then(ok, falha);
    },
  };
  return q;
}
// onda 6e (25/12/2026): a ficha da formação vem por função; o banco falso responde o mesmo que `formacao_fichas` e conta como leitura de `cotacoes_precos`
const FICHA = 'id,nome,versao,versao_raiz_id,status,vencedora,criado_em,criado_por,numero_cotacao,orgao_cliente';
globalThis.__banco = { from: consulta, rpc: (nome, p) => { if (nome !== 'formacao_fichas') throw new Error('função que o banco falso não conhece: ' + nome); return consulta('cotacoes_precos').select(FICHA).in('id', p.p_ids); } };

const { carregarDossie, buscarOps } = await import('../../src/OpVinculos.ts');
const { carregarDossiesDoLote, lotesDaBusca } = await import(process.env.LOTE || '../../src/OpVinculosLote.ts');   // LOTE: cópia com defeito plantado
const antigo = process.env.ANTES ? (await import(pathToFileURL(process.env.ANTES + '/OpVinculos.ts').href)).carregarDossie : null;

// ─── os dados (inventados) ───────────────────────────────────────────────────
let serie = 0;
const id = () => `00000000-0000-4000-8000-${String(++serie).padStart(12, '0')}`;
const hora = (n) => new Date(Date.UTC(2026, 10, 1, 8, 0, 0) + n * 60000).toISOString();

function montarDados(base, unidades, { avulsa = false, logsPorOp = 3 } = {}) {
  serie = 0;
  const t = {};
  const por = (nome, linha) => { const l = { id: id(), ...linha }; (t[nome] ||= []).push(l); return l; };
  const card = por('crm_oportunidades_basico', { titulo: 'Venda teste', numero_pv: '1999', responsavel_nome: 'ZZTESTE', orgao: 'Órgão', valor_registrado: 100, estagio_id: null, licitacao_processo_id: null });
  const lic = por('licitacoes_basico', { numero: 'PE 1/2026', nome_projeto: 'x', orgao: 'Órgão', objeto_principal: 'y', status: 'Vencida', operador: null, analista_nome: null });
  const f1 = por('cotacoes_precos', { nome: 'Formação A', versao: 1, status: 'finalizada', vencedora: false, criado_em: hora(1), criado_por: 'ZZ' });
  const f2 = por('cotacoes_precos', { nome: 'Formação B', versao: 2, status: 'finalizada', vencedora: true, criado_em: hora(2), criado_por: 'ZZ' });
  por('cotacoes_precos_vinculos', { cotacao_id: f1.id, tipo: 'crm', processo_id: card.id });
  por('cotacoes_precos_vinculos', { cotacao_id: f2.id, tipo: 'licitacao', processo_id: lic.id });

  const numeros = [...(avulsa ? [base] : []), ...Array.from({ length: unidades }, (_, i) => `${base}/${String(i + 1).padStart(2, '0')}`)];
  const ops = numeros.map((n, i) => por('oples', {
    opl: n, cliente_nome: 'ZZTESTE Cliente', status_geral: 'Em Producao', modelo: 'Carro', data_entrada: '2026-11-01',
    crm_oportunidade_id: i % 3 === 0 ? null : card.id, data_criacao: hora(i), tempo_pcp_horas: 2,
  }));
  ops.forEach((o, i) => por('oples_valores', { op_id: o.id, valor_total: 1000 + i, valor_mao_de_obra: 10, valor_mao_de_obra_serralheria: null, frete_cobrado: null }));

  const [a, b, c] = ops;
  const d = ops[ops.length - 1];
  por('licitacao_pedidos', { licitacao_id: lic.id, item_id: null, quantidade: 3, data_pedido: '2026-10-01', prazo_entrega: null, documento: 'NE 1', opl: null, opl_id: a.id });
  por('licitacao_pedidos', { licitacao_id: lic.id, item_id: null, quantidade: 2, data_pedido: '2026-10-02', prazo_entrega: null, documento: 'NE 2', opl: b.opl, opl_id: null });
  ops.forEach((o, i) => {
    por('demandas_setoriais', { opl_id: o.id, numero_opl: o.opl, descricao: `Demanda ${i}`, setor_destino: 'Chicotes', status: i % 2 ? 'Concluido' : 'Pendente', data_abertura: hora(i) });
    for (let k = 0; k < logsPorOp; k++) por('logs_movimentacao_opl', { opl_id: o.id, data_hora: hora(k * 1000 + i), setor: 'PCP', usuario_nome: 'ZZ', evento: `evento ${k} de ${o.opl}` });
  });
  por('demandas_setoriais', { opl_id: null, numero_opl: c.opl, descricao: 'Só pelo número', setor_destino: 'Compras', status: 'Pendente' });
  por('demandas_avulsas', { vinculo_id: a.id, vinculos: null, titulo: 'Direta', setor: 'Engenharia', status: 'Pendente', criado_em: hora(3) });
  // a mesma demanda ligada a várias unidades (uma linha só no lote), também à última
  por('demandas_avulsas', { vinculo_id: null, vinculos: [{ id: b.id, tipo: 'op' }, { id: d.id, tipo: 'op' }], titulo: 'Por lista', setor: 'SAC', status: 'Pendente' });
  por('demandas_avulsas', { vinculo_id: a.id, vinculos: [{ id: a.id }], titulo: 'Direta e na lista', setor: 'SAC', status: 'Concluída' });
  const compra = por('pcp_pedidos_compra', { vinculo_id: a.id, opl: null, numero_pedido: 'PC-1', numero_oc: null, descricao_material: 'Parafuso', status_compra: 'Comprado', fornecedor: 'F', data_criacao: hora(5), valor_compra: null });
  const compraTexto = por('pcp_pedidos_compra', { vinculo_id: null, opl: b.opl, numero_pedido: 'PC-2', descricao_material: 'Só pelo número', status_compra: 'Pendente', valor_compra: null });
  por('pcp_pedidos_compra_valores', { pedido_id: compra.id, valor_compra: 55.5, vencedoras_valores: null, itens_valores: null });
  por('pcp_pedidos_compra_valores', { pedido_id: compraTexto.id, valor_compra: 7, vencedoras_valores: null, itens_valores: null });
  const frete = por('pcp_fretes', { vinculo_id: c.id, descricao: 'Frete', status: 'Em Trânsito', transportadora: 'T', criado_em: hora(6), valor_frete: null, valor_nota: null });
  por('pcp_fretes_valores', { frete_id: frete.id, valor_frete: 321, valor_nota: 999 });
  por('cq_auditorias', { opl_id: b.id, numero_opl: b.opl, resultado: 'Aprovado', observacoes: 'ok', auditor_nome: 'Q', data_auditoria: hora(7) });
  por('engenharia_desenvolvimento', { opl_id: null, opl_ids: [a.id, d.id], numero_opl: null, titulo: 'Suporte', concluida: false, origem: 'pcp', criado_em: hora(8) });
  por('engenharia_desenvolvimento', { opl_id: b.id, opl_ids: null, numero_opl: b.opl, titulo: 'Outro', concluida: true, origem: null });
  por('engenharia_horas_tarefas', { opl_id: a.id, titulo: 'Tarefa ligada', status: 'Em andamento', responsavel_nome: 'E' });
  por('engenharia_horas_tarefas', { opl_id: null, titulo: `Ajustar o suporte da ${b.opl.toLowerCase()} e da ${d.opl}`, status: 'Pendente' });
  por('engenharia_horas_tarefas', { opl_id: null, titulo: `Lote ${base} inteiro`, status: 'Pendente' });
  por('ajustes_trabalhos', { opl: c.opl, numero_ajuste: 'AJ-1', descricao_defeito: 'Defeito', status_ajuste: 'Pendente' });
  por('opl_anexos', { opl_id: a.id, nome: 'foto', url: 'privado:x/y', tipo: 'foto', criado_em: hora(9) });
  por('opl_anexos', { opl_id: d.id, nome: 'doc', url: 'https://exemplo/doc.pdf' });
  por('agendamentos_manutencao', { opl_id: b.id, numero_opl: b.opl, data_agendamento: '2099-01-01', periodo: 'manhã' });
  por('op_acompanhamentos', { referencia_tipo: 'op', referencia_id: a.opl, criado_em: hora(11), texto: 'nota pelo número' });
  por('op_acompanhamentos', { referencia_tipo: 'opl', referencia_id: a.id, criado_em: hora(10), texto: 'nota antiga pelo id' });
  return { tabelas: t, ops };
}

// ─── as conferências ─────────────────────────────────────────────────────────
let feitas = 0, falhou = 0;
const conferir = (nome, ok, detalhe = '') => { feitas++; if (!ok) { falhou++; console.log('✗ ' + nome + (detalhe ? ' — ' + detalhe : '')); } };
const texto = (x) => JSON.stringify(x);
function primeiraDiferenca(x, y) {
  for (const k of Object.keys({ ...x, ...y })) if (texto(x?.[k]) !== texto(y?.[k])) return `${k}: sozinha=${String(texto(x?.[k])).slice(0, 220)} | lote=${String(texto(y?.[k])).slice(0, 220)}`;
  return '';
}

async function comparar(nome, dados, base, recusadas = []) {
  TABELAS = dados.tabelas; RECUSADAS = new Set(recusadas);
  const ops = [...dados.ops].sort((x, y) => (x.opl < y.opl ? -1 : 1));
  pedidos = [];
  const sozinhas = [];
  for (const o of ops) sozinhas.push(await carregarDossie(structuredClone(o)));
  const pedidosSozinhas = pedidos.length;
  pedidos = [];
  const emLote = await carregarDossiesDoLote(base, structuredClone(ops), structuredClone(ops.filter((o) => o.opl.startsWith(base + '/'))));
  const pedidosLote = pedidos.length;
  conferir(`${nome}: um dossiê por OP`, emLote.length === ops.length, `${emLote.length} de ${ops.length}`);
  // a ordem dos nomes em `falhas` não importa: antes dependia de qual consulta voltava primeiro
  const normal = (d) => ({ ...d, falhas: [...(d?.falhas || [])].sort() });
  ops.forEach((o, i) => conferir(`${nome}: ${o.opl}`, texto(normal(sozinhas[i])) === texto(normal(emLote[i])), primeiraDiferenca(normal(sozinhas[i]), normal(emLote[i]))));
  if (antigo) for (let i = 0; i < ops.length; i++) {
    const velho = await antigo(structuredClone(ops[i]));
    conferir(`${nome}: ${ops[i].opl} igual ao carregarDossie de antes`, texto(normal(velho)) === texto(normal(sozinhas[i])), primeiraDiferenca(normal(velho), normal(sozinhas[i])));
  }
  return { sozinhas, emLote, pedidosSozinhas, pedidosLote };
}

// 1) lote pequeno, com a OP sem sufixo junto, todo tipo de vínculo
const pequeno = montarDados('ZZT.2611', 6, { avulsa: true });
const p = await comparar('lote de 7', pequeno, 'ZZT.2611');
const todos = p.emLote.flatMap((d) => d.vinculos);
for (const tipo of ['demandas_setoriais', 'demandas_avulsas', 'pcp_pedidos_compra', 'pcp_fretes', 'cq_auditorias', 'engenharia_desenvolvimento', 'engenharia_horas_tarefas', 'ajustes_trabalhos', 'opl_anexos', 'agendamentos_manutencao']) {
  conferir(`os dados de teste exercitam ${tipo}`, todos.some((v) => v.tipo === tipo));
}
conferir('valor da compra veio da tabela à parte', todos.some((v) => v.tipo === 'pcp_pedidos_compra' && v.valor === 55.5));
conferir('valor do frete veio da tabela à parte', todos.some((v) => v.tipo === 'pcp_fretes' && v.valor === 321));
conferir('formação oficial primeiro', p.emLote.some((d) => d.origem.formacoes.length === 2 && d.origem.formacoes[0].vencedora));
conferir('tarefa citada no título (sem diferença de maiúscula)', todos.filter((v) => v.porTexto && v.tipo === 'engenharia_horas_tarefas').length >= 2);
conferir('lote de 7: poucos pedidos', p.pedidosLote <= 30, `${p.pedidosLote} pedidos (sozinhas: ${p.pedidosSozinhas})`);
console.log(`lote de 7 unidades: ${p.pedidosSozinhas} pedidos uma a uma, ${p.pedidosLote} em lote`);

// 2) lote grande: mais de um bloco de ids e mais de 1.000 linhas de histórico
const grande = montarDados('ZZG.2611', 130, { logsPorOp: 12 });
const g = await comparar('lote de 130', grande, 'ZZG.2611');
conferir('o histórico passou de 1.000 linhas', grande.tabelas.logs_movimentacao_opl.length > 1000);
conferir('nenhuma linha de histórico ficou para trás', g.emLote.reduce((s, d) => s + d.logs.length, 0) === 130 * 12);
conferir('lote de 130: poucos pedidos', g.pedidosLote <= 60, `${g.pedidosLote} pedidos`);
console.log(`lote de 130 unidades: ${g.pedidosSozinhas} pedidos uma a uma, ${g.pedidosLote} em lote`);

// 3) cada tabela recusada, uma de cada vez: o mesmo nome em `falhas`, nas mesmas OPs
const tabelas = ['oples_valores', 'crm_oportunidades_basico', 'licitacao_pedidos', 'licitacoes_basico', 'cotacoes_precos_vinculos', 'cotacoes_precos', 'demandas_setoriais', 'demandas_avulsas',
  'pcp_pedidos_compra', 'pcp_pedidos_compra_valores', 'pcp_fretes', 'pcp_fretes_valores', 'cq_auditorias', 'engenharia_desenvolvimento', 'engenharia_horas_tarefas', 'ajustes_trabalhos',
  'opl_anexos', 'agendamentos_manutencao', 'logs_movimentacao_opl', 'op_acompanhamentos'];
for (const tabela of tabelas) {
  const r = await comparar(`recusa de ${tabela}`, pequeno, 'ZZT.2611', [tabela]);
  conferir(`recusa de ${tabela} aparece em falhas`, r.emLote.some((d) => d.falhas.length > 0));
}

// 4) o botão "Dossiê do lote inteiro" da busca: conta as unidades no banco, não as que a busca trouxe (que para em 30)
{
  const linhas = (base, n, extra = []) => [...extra, ...Array.from({ length: n }, (_, i) => ({ id: `${base}-${i}`, opl: `${base}/${String(i + 1).padStart(2, '0')}` }))];
  const grande = linhas('A1419.2607', 90);
  const esquisito = linhas('OP A1517.2607 - (TESTE), 2', 3, [{ id: 'semsufixo', opl: 'OP A1517.2607 - (TESTE), 2' }]);
  TABELAS = { oples: [...grande, ...esquisito, ...linhas('A1419.26070', 5), ...linhas('A2000.2611', 1)] }; RECUSADAS = new Set();
  pedidos = [];
  const daBusca = await lotesDaBusca(grande.slice(0, 30));
  conferir('busca: 30 na lista, 90 no lote', texto(daBusca) === texto([{ base: 'A1419.2607', unidades: 90 }]), texto(daBusca));
  conferir('busca: um pedido só', pedidos.length === 1, `${pedidos.length}`);
  const uma = await lotesDaBusca([...grande.slice(0, 29), esquisito[1]]);
  conferir('busca: lote com uma unidade só na lista também ganha botão, com o número sem sufixo contado',
    texto(uma) === texto([{ base: 'A1419.2607', unidades: 90 }, { base: 'OP A1517.2607 - (TESTE), 2', unidades: 4 }]), texto(uma));
  conferir('busca: lote de uma unidade não ganha botão', (await lotesDaBusca(linhas('A2000.2611', 1))).length === 0);
  pedidos = [];
  conferir('busca: OP sem sufixo não pergunta nada ao banco', (await lotesDaBusca([{ opl: 'D0800.2610' }])).length === 0 && pedidos.length === 0);
  RECUSADAS = new Set(['oples']);
  const recusada = await lotesDaBusca([...grande.slice(0, 30), esquisito[1]]);
  conferir('busca: contagem recusada não inventa número', texto(recusada) === texto([{ base: 'A1419.2607', unidades: null }]), texto(recusada));
  RECUSADAS = new Set();
}

// 5) histórico no mesmo instante: o banco não promete ordem no empate, então os dois dossiês desempatam por criado_em e depois por id
{
  const d = montarDados('ZZE.2611', 3);
  const op = d.ops[0];
  const linha = (idFixo, criado, evento) => d.tabelas.logs_movimentacao_opl.push({ id: idFixo, opl_id: op.id, data_hora: hora(5000), criado_em: criado, evento });
  // entram de propósito na ordem errada
  linha('ffff', hora(5002), 'terceira (criada depois)');
  linha('bbbb', hora(5001), 'segunda (mesmo criado_em, id maior)');
  linha('aaaa', hora(5001), 'primeira (mesmo criado_em, id menor)');
  const r = await comparar('histórico empatado', d, 'ZZE.2611');
  for (const [nome, dossies] of [['uma OP', r.sozinhas], ['lote', r.emLote]]) {
    const ordem = dossies.find((x) => x.op.id === op.id).logs.slice(-3).map((l) => l.evento.split(' ')[0]).join(', ');
    conferir(`histórico empatado (${nome}): ordem definida`, ordem === 'primeira, segunda, terceira', ordem);
  }
}

// 6) a busca para em 30 e diz quantas o número casa
{
  TABELAS = { oples: Array.from({ length: 90 }, (_, i) => ({ id: `b${i}`, opl: `A1419.2607/${String(i + 1).padStart(2, '0')}` })) }; RECUSADAS = new Set();
  pedidos = [];
  let achadas = { total: 0 };
  const lista = await buscarOps('A1419', [], achadas);
  conferir('busca cortada: 30 na lista', lista.length === 30, `${lista.length}`);
  conferir('busca cortada: diz que são 90', achadas.total === 90, `${achadas.total}`);
  conferir('busca cortada: um pedido só', pedidos.length === 1, `${pedidos.length}`);
  achadas = { total: 0 };
  conferir('busca inteira: total igual à lista', (await buscarOps('A1419.2607/0', [], achadas)).length === 9 && achadas.total === 9, `${achadas.total}`);
  RECUSADAS = new Set(['oples']);
  achadas = { total: 0 }; const falhas = [];
  conferir('busca recusada: nada na lista, sem total inventado e a falha dita', (await buscarOps('A1419', falhas, achadas)).length === 0 && achadas.total === 0 && falhas.length > 0);
  RECUSADAS = new Set();
}

console.log(falhou ? `FALHOU ${falhou} de ${feitas}` : `OK: ${feitas} conferências`);
process.exit(falhou ? 1 : 0);
