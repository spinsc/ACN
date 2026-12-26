// ─────────────────────────────────────────────────────────────────────────────
// VÍNCULO ÚNICO DA OP — um lugar só que responde "o que está ligado a esta OP"
//
// Antes desta função, cada tela procurava do seu jeito: uma pelo id da OP,
// outra pelo número em texto, outra não procurava nada. O resultado é que a
// pergunta mais básica do chão de fábrica — "o que essa OP tem em aberto?" —
// não tinha resposta confiável. Aqui a busca é feita UMA vez, com as duas
// chaves (id e número), e cada achado diz por qual delas veio: o que foi
// encontrado só pelo texto entra marcado como `porTexto`, para ninguém tomar
// decisão achando que é vínculo de verdade.
//
// Levantamento de 21/09/2026 que motivou isto:
//   • 122 demandas setoriais, 0 com o id da OP (a coluna era bigint e o id da
//     OP é uuid — ver migração demandas_setoriais_vinculo_op_uuid);
//   • 16 pedidos de compra, 3 com o número da OP em texto livre;
//   • 314 OPs, 0 ligadas ao empenho da licitação que as originou.
//
// Usado pelo Dossiê da OP (OpDossie.tsx). A intenção é que as travas de
// liberação também passem a consultar daqui — "tem demanda de fabricação em
// aberto?" é a mesma pergunta que esta função já responde.
// ─────────────────────────────────────────────────────────────────────────────
import { bancoOp as supabase } from './banco';
import { baseOplDe } from './BaseDoLote';
import { anexarValoresDosPedidos } from './PedidoValores';
import { anexarValoresDaOp } from './OpValores';
import { anexarValoresDosFretes } from './FreteValores';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';
import type { FichaDaFormacao } from './FormacaoTipos';

export type GrupoVinculo =
  | 'origem' | 'demanda' | 'compra' | 'frete' | 'engenharia'
  | 'qualidade' | 'ajuste' | 'anexo' | 'agendamento';

export type ItemVinculo = {
  grupo: GrupoVinculo;
  tipo: string;              // tabela/natureza, para a tela saber o que abrir
  id: string;
  numero?: string | null;
  titulo: string;
  descricao?: string | null;
  status?: string | null;
  setor?: string | null;
  responsavel?: string | null;
  data?: string | null;
  valor?: number | null;
  /** true = achado só pelo número em texto, sem vínculo real gravado */
  porTexto?: boolean;
  /** true = ainda não terminou (pendente/em andamento) */
  aberto?: boolean;
  /** de onde o pedido nasceu (hoje só o desenvolvimento usa: 'pcp' = pedido do PCP à Engenharia, que segura a OP — Etapa 18c) */
  origem?: string | null;
  /** só no Dossiê do lote: as unidades (sufixos /NN) a que o mesmo registro está ligado */
  unidades?: string[];
};

const txt = (v: unknown) => (v == null ? '' : String(v).trim());
const igual = (a: unknown, b: unknown) => txt(a).toUpperCase() === txt(b).toUpperCase();
/** status que significam "ainda não acabou" nas várias tabelas do sistema */
const ABERTOS = ['pendente', 'em andamento', 'em execucao', 'em execução', 'aberta', 'aberto',
  'cotacao', 'cotação', 'aguardando', 'em aberto', 'iniciada', 'pausada', 'em cotacao', 'em cotação'];
const estaAberto = (s: unknown) => {
  const v = txt(s).toLowerCase();
  if (!v) return true;                                   // sem status: trata como aberto
  if (/conclu|finaliz|entregue|cancelad|descartad|aprovad|reprovad|faturad/.test(v)) return false;
  return ABERTOS.some(a => v.includes(a));
};

/** Elemento de uma consulta supabase: extrai a linha tanto de quem devolve lista
 *  (`select` normal, `data: Row[]`) quanto de quem devolve um objeto só
 *  (`.maybeSingle()`, `data: Row`) — sem isso o TS inferia T como "a lista
 *  inteira" nas consultas em lista, e `tentar` devolvia lista de listas em vez
 *  de lista de linhas (pendência de 22/09/2026, só não estourava build porque
 *  quase todo uso é com `(d) =>`). */
type LinhaDe<D> = D extends (infer L)[] ? L : D;

/** Roda as consultas em paralelo e nunca deixa uma falha derrubar o dossiê.
 *  12e77 (25/11/2026): a falha ainda não derruba, mas deixou de passar calada: quem passa a lista `falhas` recebe o NOME do que não foi lido
 *  (`rotulo`), para a tela dizer "não foi possível ler as compras" em vez de mostrar "nenhuma compra". Sem a lista, o jeito de antes (devolve vazio). */
async function tentar<D>(p: PromiseLike<{ data: D | null; error: unknown }>, falhas?: string[], rotulo = 'dados da OP'): Promise<LinhaDe<D>[]> {
  try {
    const { data, error } = await p;
    if (error) { falhas?.push(rotulo); return []; }
    return (Array.isArray(data) ? data : data ? [data] : []) as LinhaDe<D>[];
  } catch {
    falhas?.push(rotulo);
    return [];
  }
}

// ── AS COLUNAS DE CADA LEITURA ───────────────────────────────────────────────
// As MESMAS para o dossiê de uma OP (aqui) e para o do lote (OpVinculosLote.ts, uma leitura por tabela para todas as unidades): os dois não podem se afastar.
export const COLUNAS_CRM = 'id,titulo,numero_pv,responsavel_nome,orgao,valor_registrado,estagio_id,licitacao_processo_id';
export const COLUNAS_PEDIDO_LICITACAO = 'id,licitacao_id,item_id,quantidade,data_pedido,prazo_entrega,documento,opl,opl_id';
// 04/11/2026: a visão básica (a tabela cheia fica vazia sem a aba Licitações/CRM, onda 3c) tem
// `numero` e `objeto_principal`; `numero_processo` e `objeto` não existem e a consulta falhava calada
export const COLUNAS_LICITACAO = 'id,numero,nome_projeto,orgao,objeto_principal,status,operador,analista_nome';

// ── ORIGEM DA VENDA ──────────────────────────────────────────────────────────
// De onde a OP veio: card do CRM, empenho de licitação, ou nenhum dos dois
// (OP digitada à mão). Junto vem a formação de preços do processo, que é onde
// o preço foi realmente fechado.
export async function origemDaOp(op: Opl, falhas?: string[]) {
  const [crm, pedidos] = await Promise.all([
    op?.crm_oportunidade_id
      ? tentar(supabase.from('crm_oportunidades_basico')
          .select(COLUNAS_CRM)
          .eq('id', op.crm_oportunidade_id).maybeSingle(), falhas, 'card do CRM')
      : Promise.resolve([] as Livre[]),
    tentar(supabase.from('licitacao_pedidos')
      .select(COLUNAS_PEDIDO_LICITACAO)
      .or(`opl_id.eq.${op.id},opl.eq.${txt(op.opl)}`), falhas, 'pedido da licitação'),
  ]);
  const oportunidade: Livre | null = crm[0] || null;
  const pedido = pedidos[0] || null;
  const licitacaoId = pedido?.licitacao_id || oportunidade?.licitacao_processo_id || null;

  const [licitacoes, vinculosFormacao] = await Promise.all([
    licitacaoId
      ? tentar(supabase.from('licitacoes_basico').select(COLUNAS_LICITACAO)
          .eq('id', licitacaoId).maybeSingle(), falhas, 'licitação')
      : Promise.resolve([] as Livre[]),
    // a formação de preços se liga ao PROCESSO (card do CRM ou licitação), não à OP
    (oportunidade?.id || licitacaoId)
      ? tentar(supabase.from('cotacoes_precos_vinculos').select('cotacao_id,tipo,processo_id')
          .in('processo_id', [oportunidade?.id, licitacaoId].filter(Boolean)), falhas, 'formação de preços')
      : Promise.resolve([] as Livre[]),
  ]);

  const idsFormacao = vinculosFormacao.map((v: Livre) => v.cotacao_id).filter(Boolean);
  const formacoes = idsFormacao.length
    ? await tentar<FichaDaFormacao[]>(supabase.rpc('formacao_fichas', { p_ids: idsFormacao }), falhas, 'formação de preços')   // onda 6e: a ficha sem preço, para quem não é do setor também
    : [];

  return montarOrigem(oportunidade, pedido, licitacoes[0] || null, formacoes);
}

/** A origem da venda a partir do que foi lido (pura: serve ao dossiê de uma OP e ao do lote). */
export function montarOrigem<O, P, L, F extends Livre>(oportunidade: O, pedido: P, licitacao: L, formacoes: F[]) {
  return {
    oportunidade,
    pedido,
    licitacao,
    // a oficial primeiro; é a que valeu na proposta
    formacoes: [...formacoes].sort((a: Livre, b: Livre) =>
      Number(!!b.vencedora) - Number(!!a.vencedora) || (b.versao || 1) - (a.versao || 1)),
  };
}

// ── TUDO QUE ESTÁ PENDURADO NA OP ────────────────────────────────────────────
// V3b (24/11/2026): o valor da compra mora em `pcp_pedidos_compra_valores`; leitura recusada deixa o pedido como veio
// 12e77: leitura do valor recusada = o pedido vem sem valor; com `falhas`, o nome "valor das compras" é registrado (o lote não pode mostrar total sem avisar)
const comValorDoPedido = async (lista: Promise<Livre[]>, falhas?: string[]) => {
  const r = await anexarValoresDosPedidos(await lista);
  if (r.erro) falhas?.push('valor das compras');
  return r.pedidos;
};
// V4b (26/11/2026): o valor do frete mora em `pcp_fretes_valores`; leitura recusada deixa o frete como veio e registra o nome "valor dos fretes"
const comValorDoFrete = async (lista: Promise<Livre[]>, falhas?: string[]) => {
  const r = await anexarValoresDosFretes(await lista);
  if (r.erro) falhas?.push('valor dos fretes');
  return r.fretes;
};
// consulta, filtro ou tabela nova aqui (e em `origemDaOp`, `linhaDoTempo`, `acompanhamentos`) se repete em OpVinculosLote.ts
export async function vinculosDaOp(op: Opl, falhas?: string[]): Promise<ItemVinculo[]> {
  const id = op?.id;
  const num = txt(op?.opl);
  if (!id) return [];

  const [
    setoriais, setoriaisTexto, avulsasDiretas, avulsasLista,
    compras, comprasTexto, fretes, cqs, devs, tarefas, ajustes, anexos, agendas,
  ] = await Promise.all([
    tentar(supabase.from('demandas_setoriais').select('*').eq('opl_id', id), falhas, 'demandas dos setores'),
    num ? tentar(supabase.from('demandas_setoriais').select('*').is('opl_id', null).eq('numero_opl', num), falhas, 'demandas dos setores') : Promise.resolve([]),
    tentar(supabase.from('demandas_avulsas').select('*').eq('vinculo_id', id), falhas, 'demandas gerais'),
    // jsonb "contém": .contains() com array de objetos vira literal de array do
    // PostgREST e o banco recusa (22P02) — o texto JSON é o que ele entende.
    tentar(supabase.from('demandas_avulsas').select('*')
      .filter('vinculos', 'cs', JSON.stringify([{ id: String(id) }])), falhas, 'demandas gerais'),
    comValorDoPedido(tentar(supabase.from('pcp_pedidos_compra').select('*').eq('vinculo_id', id), falhas, 'compras'), falhas),
    num ? comValorDoPedido(tentar(supabase.from('pcp_pedidos_compra').select('*').is('vinculo_id', null).eq('opl', num), falhas, 'compras'), falhas) : Promise.resolve([]),
    comValorDoFrete(tentar(supabase.from('pcp_fretes').select('*').eq('vinculo_id', id), falhas, 'fretes'), falhas),
    tentar(supabase.from('cq_auditorias').select('*').eq('opl_id', id), falhas, 'controle de qualidade'),
    // 18c (13/10/2026): o pedido do PCP vale para as várias OPs de um lote, então também se acha pela lista `opl_ids`
    tentar(supabase.from('engenharia_desenvolvimento').select('*').or(`opl_id.eq.${id},opl_ids.cs.{${id}}`), falhas, 'pedidos de desenvolvimento'),
    tentar(supabase.from('engenharia_horas_tarefas').select('*').eq('opl_id', id), falhas, 'tarefas da Engenharia'),
    num ? tentar(supabase.from('ajustes_trabalhos').select('*').eq('opl', num), falhas, 'ajustes') : Promise.resolve([]),
    tentar(supabase.from('opl_anexos').select('*').eq('opl_id', id), falhas, 'anexos'),
    tentar(supabase.from('agendamentos_manutencao').select('*').eq('opl_id', id), falhas, 'agendamentos'),
  ]);

  // tarefas de horas da Engenharia não têm campo de OP preenchido na prática —
  // o número costuma estar no título. Entra como achado por texto, nunca
  // misturado com o que tem vínculo de verdade.
  const tarefasPorMencao = num
    ? await tentar(supabase.from('engenharia_horas_tarefas').select('*').is('opl_id', null).ilike('titulo', `%${num}%`), falhas, 'tarefas da Engenharia')
    : [];

  return montarVinculos({
    setoriais, setoriaisTexto, avulsasDiretas, avulsasLista, compras, comprasTexto, fretes, cqs, devs, tarefas, tarefasPorMencao, ajustes, anexos, agendas,
  });
}

/** As linhas de cada tabela que pertencem a UMA OP (lidas uma a uma em `vinculosDaOp`, ou todas de uma vez pelo lote em OpVinculosLote.ts). */
export type LinhasDaOp = {
  setoriais: Livre[]; setoriaisTexto: Livre[]; avulsasDiretas: Livre[]; avulsasLista: Livre[]; compras: Livre[]; comprasTexto: Livre[];
  fretes: Livre[]; cqs: Livre[]; devs: Livre[]; tarefas: Livre[]; tarefasPorMencao: Livre[]; ajustes: Livre[]; anexos: Livre[]; agendas: Livre[];
};

/** A lista de vínculos a partir das linhas lidas (pura: não lê nada do banco). */
export function montarVinculos({
  setoriais, setoriaisTexto, avulsasDiretas, avulsasLista, compras, comprasTexto, fretes, cqs, devs, tarefas, tarefasPorMencao, ajustes, anexos, agendas,
}: LinhasDaOp): ItemVinculo[] {
  const out: ItemVinculo[] = [];
  const jaTem = new Set<string>();
  const push = (v: ItemVinculo) => {
    const chave = `${v.tipo}:${v.id}`;
    if (jaTem.has(chave)) return;
    jaTem.add(chave);
    out.push(v);
  };

  const demandaSetorial = (d: Livre, porTexto = false) => push({
    grupo: 'demanda', tipo: 'demandas_setoriais', id: d.id, numero: d.numero_demanda,
    titulo: txt(d.descricao) || `Demanda ${d.setor_destino || ''}`.trim(),
    status: d.status, setor: d.setor_destino, responsavel: d.responsavel_nome,
    data: d.data_abertura, valor: d.valor_compra ?? null,
    porTexto, aberto: estaAberto(d.status),
  });
  setoriais.forEach((d) => demandaSetorial(d));
  setoriaisTexto.forEach((d) => demandaSetorial(d, true));

  [...avulsasDiretas, ...avulsasLista].forEach((d: Livre) => push({
    grupo: 'demanda', tipo: 'demandas_avulsas', id: d.id, numero: null,
    titulo: txt(d.titulo) || `Demanda ${d.setor || ''}`.trim(), descricao: d.descricao,
    status: d.status, setor: d.setor, responsavel: d.responsavel_nome || d.designado_nome,
    data: d.criado_em, aberto: estaAberto(d.status),
  }));

  const compra = (c: Livre, porTexto = false) => push({
    grupo: 'compra', tipo: 'pcp_pedidos_compra', id: c.id,
    numero: c.numero_oc || c.numero_pedido,
    titulo: txt(c.descricao_material) || c.numero_pedido || 'Pedido de compra',
    status: c.status_compra, setor: 'Compras', responsavel: c.fornecedor,
    data: c.data_criacao, valor: c.valor_compra ?? null,
    porTexto, aberto: estaAberto(c.status_compra),
  });
  compras.forEach((c) => compra(c));
  comprasTexto.forEach((c) => compra(c, true));

  fretes.forEach((f) => push({
    grupo: 'frete', tipo: 'pcp_fretes', id: f.id, numero: f.numero_cte,
    titulo: txt(f.descricao) || `Frete para ${f.destino || '—'}`,
    status: f.status, setor: 'Logística', responsavel: f.transportadora,
    data: f.criado_em, valor: f.valor_frete ?? null, aberto: estaAberto(f.status),
  }));

  cqs.forEach((a) => push({
    grupo: 'qualidade', tipo: 'cq_auditorias', id: a.id, numero: a.numero_opl,
    titulo: `Auditoria CQ — ${a.resultado || '—'}`, descricao: a.observacoes,
    status: a.resultado, setor: 'CQ', responsavel: a.auditor_nome,
    data: a.data_auditoria, aberto: false,
  }));

  devs.forEach((d) => push({
    grupo: 'engenharia', tipo: 'engenharia_desenvolvimento', id: d.id, numero: d.numero_opl,
    titulo: txt(d.titulo) || 'Desenvolvimento', descricao: d.descricao,
    status: d.concluida ? 'Concluído' : 'Em desenvolvimento', setor: 'Engenharia',
    responsavel: d.criado_por_nome, data: d.criado_em, aberto: !d.concluida, origem: d.origem || null,
  }));

  const tarefa = (t: Livre, porTexto = false) => push({
    grupo: 'engenharia', tipo: 'engenharia_horas_tarefas', id: t.id, numero: null,
    titulo: txt(t.titulo) || 'Tarefa de engenharia',
    status: t.status, setor: 'Engenharia', responsavel: t.responsavel_nome,
    data: t.criado_em, porTexto, aberto: estaAberto(t.status),
  });
  tarefas.forEach((t) => tarefa(t));
  tarefasPorMencao.forEach((t) => tarefa(t, true));

  ajustes.forEach((a) => push({
    grupo: 'ajuste', tipo: 'ajustes_trabalhos', id: a.id, numero: a.numero_ajuste,
    titulo: txt(a.descricao_defeito) || txt(a.descricao) || 'Ajuste',
    status: a.status_ajuste || a.status, setor: a.setor_origem || a.setor,
    responsavel: a.responsavel_ajuste || a.responsavel, data: a.data_abertura,
    porTexto: true, aberto: estaAberto(a.status_ajuste || a.status),
  }));

  anexos.forEach((a) => push({
    grupo: 'anexo', tipo: 'opl_anexos', id: a.id, numero: null,
    titulo: txt(a.nome) || 'Anexo', descricao: String(a.url || '').startsWith('privado:') ? (a.tipo || '') : a.url,   // o valor privado não é um endereço que a pessoa leia (B2, 26/11/2026)
    setor: a.setor, responsavel: a.criado_por, data: a.criado_em, aberto: false,
  }));

  agendas.forEach((a) => push({
    grupo: 'agendamento', tipo: 'agendamentos_manutencao', id: a.id, numero: a.numero_opl,
    titulo: `Manutenção agendada${a.periodo ? ` (${a.periodo})` : ''}`, descricao: a.observacoes,
    setor: 'Produção', responsavel: a.agendado_por, data: a.data_agendamento,
    aberto: !!a.data_agendamento && new Date(a.data_agendamento) >= new Date(),
  }));

  return out;
}

/** Demandas de fabricação/compra ainda em aberto — a pergunta que as travas de
 *  liberação vão precisar fazer ("pode liberar a produção?"). */
export function pendenciasEmAberto(vinculos: ItemVinculo[]): ItemVinculo[] {
  return vinculos.filter(v => v.aberto && ['demanda', 'compra', 'ajuste'].includes(v.grupo));
}

// ── LINHA DO TEMPO E TEMPOS POR SETOR ────────────────────────────────────────
export async function linhaDoTempo(op: Opl, falhas?: string[]) {
  // 14/12/2026: linhas gravadas no mesmo instante saíam em ordem qualquer (o banco não promete ordem no empate); `criado_em` e `id` desempatam, igual no dossiê do lote
  return tentar(supabase.from('logs_movimentacao_opl').select('*')
    .eq('opl_id', op.id).order('data_hora', { ascending: true }).order('criado_em', { ascending: true }).order('id', { ascending: true }), falhas, 'histórico');
}

export async function acompanhamentos(op: Opl, falhas?: string[]) {
  // 22/10/2026: as notas do PCP, Produção e Almoxarifado são do tipo "op" com o número da OP; as antigas do CRM, "opl" com o id. O dossiê lia só as do id.
  return tentar(supabase.from('op_acompanhamentos').select('*')
    .or(`and(referencia_tipo.eq.op,referencia_id.eq."${op.opl}"),and(referencia_tipo.eq.opl,referencia_id.eq."${op.id}")`)
    .order('criado_em', { ascending: true }), falhas, 'andamento da OP');
}

/** Horas por setor já medidas pelo próprio sistema (colunas tempo_*_horas). */
export const TEMPOS_SETOR: { campo: string; setor: string }[] = [
  { campo: 'tempo_engenharia_horas',   setor: 'Engenharia' },
  { campo: 'tempo_pcp_horas',          setor: 'PCP' },
  { campo: 'tempo_almoxarifado_horas', setor: 'Almoxarifado' },
  { campo: 'tempo_almox_horas',        setor: 'Almoxarifado (kiting)' },
  { campo: 'tempo_chicotes_horas',     setor: 'Chicotes' },
  { campo: 'tempo_serralheria_horas',  setor: 'Serralheria' },
  { campo: 'tempo_compras_horas',      setor: 'Compras' },
  { campo: 'tempo_laboratorio_horas',  setor: 'Laboratório' },
  { campo: 'tempo_producao_horas',     setor: 'Produção' },
  { campo: 'tempo_retrabalho_horas',   setor: 'Retrabalho' },
  { campo: 'tempo_qualidade_horas',    setor: 'CQ' },
  { campo: 'tempo_fiscal_horas',       setor: 'Fiscal' },
  { campo: 'tempo_logistica_horas',    setor: 'Logística' },
];

export function temposDaOp(op: Opl) {
  return TEMPOS_SETOR
    .map(t => ({ setor: t.setor, horas: Number(op?.[t.campo]) || 0 }))
    // abaixo de 3 minutos não é tempo de setor, é o clique de quem passou a OP adiante
    .filter(t => t.horas >= 0.05);
}

/** Marcos do trilho, na ordem, com a data em que cada um aconteceu. */
export function marcosDaOp(op: Livre) {
  const m = [
    { etapa: 'OP criada',                  data: op?.data_criacao || op?.ts_entrada || op?.data_entrada },
    { etapa: 'Engenharia iniciou',         data: op?.data_inicio_engenharia },
    { etapa: 'BOM liberada',               data: op?.data_liberacao_bom },
    { etapa: 'PCP liberou',                data: op?.data_liberacao_pcp },
    { etapa: 'Kit conferido (Almox)',      data: op?.data_kiting },
    { etapa: 'Produção iniciada',          data: op?.data_inicio_producao || op?.ts_inicio_prod },
    { etapa: 'Produção concluída',         data: op?.data_conclusao_producao || op?.ts_fim_prod },
    { etapa: 'CQ',                         data: op?.data_cq },
    { etapa: 'Liberação comercial',        data: op?.data_liberacao_comercial },
    { etapa: 'NF-e emitida',               data: op?.data_emissao_nf || op?.ts_nf },
    { etapa: 'Entregue ao cliente',        data: op?.data_entrega },
  ];
  return m.filter(x => !!x.data);
}

// ── CARREGADOR COMPLETO ──────────────────────────────────────────────────────
export type Dossie = Awaited<ReturnType<typeof carregarDossie>>;

/** Acha a OP pelo número (exato) ou pelo PV, e devolve as candidatas. */
/** 12e80 (25/11/2026): quem passa a lista `falhas` fica sabendo quando a busca foi recusada pelo banco (antes valia como "nenhuma OP encontrada"). */
/** 14/12/2026: a busca pelo número para em 30; quem passa `achadas` recebe em `total` quantas OPs o número casa, para a tela avisar que a lista está cortada. */
export async function buscarOps(termo: string, falhas?: string[], achadas?: { total: number }) {
  const t = txt(termo);
  if (!t) return [];
  const porNumero = await tentar(supabase.from('oples')
    .select('id,opl,cliente_nome,modelo,status_geral,data_entrada', { count: 'exact' })
    .ilike('opl', `%${t}%`).order('opl').limit(30)
    .then((r) => { if (achadas) achadas.total = r.count ?? 0; return r; }), falhas, 'busca de OPs');
  if (porNumero.length) return porNumero;
  // não achou por número: tenta como Pedido de Venda (card do CRM)
  const cards = await tentar(supabase.from('crm_oportunidades_basico').select('id').eq('numero_pv', t.replace(/\D/g, '')), falhas, 'busca de OPs');
  if (!cards.length) return [];
  return tentar(supabase.from('oples')
    .select('id,opl,cliente_nome,modelo,status_geral,data_entrada')
    .in('crm_oportunidade_id', cards.map((c) => c.id)).order('opl'), falhas, 'busca de OPs');
}

/** Quando recebe o id (texto) e o banco recusa a leitura da OP, LANÇA o erro: "OP não encontrada" é só para OP que não existe (12e80, 25/11/2026). */
export async function carregarDossie(opOuId: unknown) {
  let opLida: Opl | null | undefined;
  if (typeof opOuId === 'string') {
    const falhaDaOp: string[] = [];
    opLida = (await tentar(supabase.from('oples').select('*').eq('id', opOuId).maybeSingle(), falhaDaOp, 'a OP'))[0];
    if (!opLida && falhaDaOp.length) throw new Error('O banco não respondeu à leitura da OP.');
  } else {
    opLida = opOuId as Opl;
  }
  if (!opLida) return null;
  // o valor da OP mora em `oples_valores` (V2b do "ver valores no banco", 24/11/2026); leitura recusada deixa a OP como veio
  // 12e77 (25/11/2026): e agora o dossiê diz o que NÃO conseguiu ler (`falhas`, nomes sem repetir): a tela e o PDF do lote avisam em vez de mostrar "nenhum" ou um total menor
  const falhas: string[] = [];
  const comValor = await anexarValoresDaOp(opLida);
  const op = comValor.op;
  if (comValor.erro) falhas.push('valor da OP');

  const [origem, vinculos, logs, acomps, irmas] = await Promise.all([
    origemDaOp(op, falhas),
    vinculosDaOp(op, falhas),
    linhaDoTempo(op, falhas),
    acompanhamentos(op, falhas),
    // demais unidades do mesmo lote (A1530.2608/01, /02, ...)
    tentar(supabase.from('oples').select('id,opl,status_geral,cliente_nome')
      .ilike('opl', `${baseOplDe(txt(op.opl))}/%`).order('opl'), falhas, 'demais unidades do lote'),
  ]);

  return montarDossie(op, { origem, vinculos, logs, acompanhamentos: acomps, irmas, falhas });
}

/** O dossiê a partir das partes já lidas (pura: serve ao dossiê de uma OP e ao do lote). */
export function montarDossie<Op extends Opl, O, G, A, I extends { opl?: unknown }>(op: Op, partes: {
  origem: O; vinculos: ItemVinculo[]; logs: G[]; acompanhamentos: A[]; irmas: I[]; falhas: string[];
}) {
  const { origem, vinculos, logs, acompanhamentos, irmas, falhas } = partes;
  return {
    op, origem, vinculos, logs, acompanhamentos,
    falhas: [...new Set(falhas)],
    irmas: irmas.filter((x) => !igual(x.opl, op.opl)),
    pendencias: pendenciasEmAberto(vinculos),
    tempos: temposDaOp(op),
    marcos: marcosDaOp(op),
  };
}
