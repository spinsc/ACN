// Contas a pagar, P1 (10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia): as regras da tela, puras (sem banco e sem import em tempo de
// execução, para o teste rodar sem abrir o sistema). Quem cria, cancela e reabre título por causa da nota é o banco (supabase/sql/financeiro_titulos_p1.sql); aqui só se lê, conta, filtra
// e se confere o que a pessoa digita antes de mandar (o banco confere tudo de novo).
//  • A NOTA MANDA: cada parcela do XML vira um título; a nota sem parcela gera UM título com o vencimento provisório no dia da emissão ("a confirmar").
//  • O que vence antes de 01/12/2026 é "antes do início" (o Focco pagava): fica fora dos totais.
//  • Regra dos dois CNPJ: total de cada empresa e o somado; o somado não conta o que é entre as duas (nota emitida pela outra empresa do grupo).
//  • P2 (10/12/2026, decisões do Matheus): o título anda A pagar → Programado (o Financeiro escolhe o dia e a conta) → Aprovado → Pago. Quem programou não aprova o próprio;
//    a aprovação é por ALÇADA (até R$ 5.000 o Gerente administrativo; acima, só o Admin), em lote; o valor da nota fora da tolerância do pedido TRAVA até o Admin ou o gerente
//    liberar com motivo; a baixa exige a conta (da mesma empresa) e o comprovante. Tudo é conferido de novo pelo banco (supabase/sql/financeiro_titulos_p2.sql).
//  • P3b (11/12/2026, decisões do Matheus): a conta lançada à mão (origem 'avulso': aluguel, imposto, tarifa) e a de conta fixa (origem 'conta_fixa', o título do mês nasce
//    sozinho) entram nesta mesma lista, com o centro de custo (rateio opcional), o "referente a" e, na conta que muda de valor, a marca "valor a confirmar", que impede
//    programar. Regras do formulário em ContasAPagarAvulso.ts; o banco em supabase/sql/financeiro_titulos_p3b.sql.
//  • P4 (11/12/2026, decisões do Matheus): entram nesta lista o PEDIDO DE PAGAMENTO DE TERCEIRO aceito pelo Financeiro (origem 'terceiro'), o CONHECIMENTO DE FRETE pago por nós
//    (origens 'cte_parcela', 'cte_sem_parcela' e 'cte_dividida', como a nota) e a VERBA DE VIAGEM liberada (origem 'viagem_verba'). O de terceiro cancelado por uma pessoa devolve
//    o pedido e não se reabre; o da verba acompanha a viagem e não se cancela à mão. O banco em supabase/sql/financeiro_titulos_p4.sql.
//  • Cartões C2 (16/12/2026): a FATURA FECHADA vira título (origem 'cartao_fatura'); cancelar reabre a fatura e o título não volta. A nota de compra paga no cartão tem o
//    título cancelado pelo sistema (cancelado_origem 'cartao'). O banco em supabase/sql/cartoes_c2.sql.

export type OrigemDoTitulo = 'nota_parcela' | 'nota_sem_parcela' | 'nota_dividida' | 'avulso' | 'conta_fixa' | 'terceiro' | 'cte_parcela' | 'cte_sem_parcela' | 'cte_dividida' | 'viagem_verba' | 'cartao_fatura' | 'carga_focco' | 'nfse';
export type CanceladoPor = 'pessoa' | 'nota' | 'troca' | 'cte' | 'viagem' | 'cartao';
/** P4: a família da origem, para os textos, os filtros e o quadro de origem da janela do título. */
export type FamiliaDaOrigem = 'nota' | 'conta' | 'terceiro' | 'cte' | 'viagem' | 'cartao' | 'focco' | 'servico';
export type SituacaoDoTitulo = 'aberto' | 'cancelado' | 'pago';
export type EntradaDoHistorico = { em: string; por: string; acao: string; texto: string; comprovante: string | null; comprovante_nome: string | null };
export type NotaDoTitulo = { emitente_nome: string | null; natureza: string | null; emissao_dia: string | null; so_pdf: boolean; valor_nf: number | null };
export type PedidoDoTitulo = { id: string; numero: string | null };
export type LinhaDaTrava = { pedido_id: string; numero_pedido: string | null; fornecedor: string | null; diferenca_pct: number | null; tolerancia_pct: number | null };
/** Uma parte do rateio da conta avulsa ou da conta fixa, com o código e o nome do centro (a leitura do banco junta). */
export type ParteDoRateioLida = { centro_custo_id: string; percentual: number; codigo: string | null; nome: string | null };
export type TravaDoTitulo = { linhas: LinhaDaTrava[]; liberada: boolean; liberada_em: string | null; liberada_por: string | null; liberada_motivo: string | null };
/** P4: um serviço do pedido de pagamento de terceiro (o resumo que o pedido guarda). */
export type ServicoDoPedido = { numero: string; tipo: string | null; ligacao_tipo: string | null; ligacao_rotulo: string | null; valor: number | null };
/** P4: o pedido de pagamento de terceiro que gerou o título. "servicos" e "observacao" só vêm na leitura de um título (a janela). */
export type PedidoDeTerceiro = {
  id: string; numero: string; status: string | null; nota_fiscal: string | null; forma: string | null; tipo: string | null; dados_pagamento: string | null; solicitante: string | null;
  documento: string | null; servicos: ServicoDoPedido[] | null; observacao: string | null;
};
/** A nota de serviço que gerou o título (origem 'nfse') ou que o Financeiro ligou a ele. A descrição só vem na leitura de um título (a janela). */
export type NotaDeServicoDoTitulo = {
  chave: string; numero: number | null; emissao_dia: string | null; municipio: string | null; cancelada: boolean; so_pdf: boolean; valor_servico: number | null; desconto: number | null;
  total_retencoes: number | null; ret_iss: number | null; ret_irrf: number | null; ret_inss: number | null; ret_sociais: number | null; valor_liquido: number | null; descricao: string | null;
};
/** P4: o conhecimento de frete que gerou o título. */
export type CteDoTitulo = {
  chave: string; numero: number | null; origem: string | null; destino: string | null; remetente: string | null; destinatario: string | null; tomador: string | null;
  notas: string[]; so_pdf: boolean; valor_prestacao: number | null; valor_receber: number | null;
};
/** P4: a viagem da verba que gerou o título. */
export type ViagemDoTitulo = { id: string; titulo: string | null; data_saida: string | null; status: string | null; verba_total: number | null; verba_liberada_valor: number | null; verba_liberada_por: string | null };

export type Titulo = {
  id: string; numero: string; empresa: string; origem: OrigemDoTitulo; chave: string; parcela_n: number; parcela_numero: string | null; parcelas_total: number | null;
  fornecedor_id: string | null; credor_nome: string; credor_doc: string | null; entre_empresas: boolean; nota_numero: number | null; nota_serie: number | null;
  emissao_dia: string | null; vencimento: string; vencimento_original: string | null; vencimento_a_confirmar: boolean; valor: number;
  situacao: SituacaoDoTitulo; antes_do_inicio: boolean; ajustado_em: string | null; cancelado_em: string | null; cancelado_motivo: string | null;
  cancelado_origem: CanceladoPor | null; criado_em: string; atualizado_em: string; tipo_nota: string | null; pedidos: PedidoDoTitulo[];
  historico: EntradaDoHistorico[] | null; nota: NotaDoTitulo | null;
  // P2
  programado_para: string | null; programado_conta_id: string | null; programado_conta: string | null; programado_por_id: string | null; programado_por: string | null;
  aprovado_em: string | null; aprovado_por: string | null; aprovado_limite: number | null; travado: boolean; trava: TravaDoTitulo | null;
  pago_em: string | null; pago_conta_id: string | null; pago_conta: string | null; valor_pago: number | null; juros: number | null; multa: number | null; desconto: number | null;
  comprovante: string | null; comprovante_nome: string | null; baixa_em: string | null; baixa_por: string | null;
  /** O motivo, quando o título foi registrado como já pago fora do sistema (nulo = baixa normal ou não pago). */
  pago_fora: string | null;
  // 26/12/2026, conciliação: a baixa confirmada pelo extrato (sem comprovante) e a de título que não tinha aprovação
  pago_pelo_extrato?: boolean; pago_sem_aprovacao?: boolean;
  // P3b: a conta lançada à mão e a de conta fixa (no título de nota tudo vem nulo)
  descricao: string | null; categoria_id: string | null; categoria: string | null; competencia: string | null; rateio: ParteDoRateioLida[] | null;
  referente_tipo: string | null; referente_id: string | null; referente_descricao: string | null; conta_fixa_id: string | null; conta_fixa_numero: string | null;
  valor_a_confirmar: boolean; anexo: string | null; anexo_nome: string | null; criado_por: string | null;
  // P4: de onde veio o título que não é nota nem conta (nulo nos outros)
  pedido_terceiro: PedidoDeTerceiro | null; cte: CteDoTitulo | null; viagem: ViagemDoTitulo | null; servico: NotaDeServicoDoTitulo | null;
};
/** O poder de quem lê (o banco calcula): Admin aprova qualquer valor; o gerente da alçada aprova até `limite`; `eu_id` é a pessoa real (quem programou não aprova). */
export type PoderNasContas = { admin: boolean; gerente: boolean; limite: number | null; perfis: string[]; eu_id: string | null; pagos_fora_ate: string | null };
export type TitulosLidos = { titulos: Titulo[]; hoje: string | null; inicio: string | null; eu: PoderNasContas | null };

export const INICIO_DAS_CONTAS = '2026-12-01';   // a mesma data da coluna `antes_do_inicio` do banco (decisão 3 do Matheus)
export const MOTIVO_MINIMO_DE_LETRAS = 5;
export const MAXIMO_DE_PARCELAS = 36;

// ── Ler a resposta do banco sem confiar nela ──────────────────────────────────────────────
type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };
const ORIGENS: OrigemDoTitulo[] = ['nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa', 'terceiro', 'cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba', 'cartao_fatura', 'carga_focco', 'nfse'];
const CANCELADO_POR: CanceladoPor[] = ['pessoa', 'nota', 'troca', 'cte', 'viagem', 'cartao'];
/** A conta lançada à mão ou gerada pela conta fixa (não vem de nota). */
export const ehContaAvulsa = (t: Pick<Titulo, 'origem'>): boolean => t.origem === 'avulso' || t.origem === 'conta_fixa';
/** P4: de que família é a origem do título. */
export function familiaDaOrigem(o: OrigemDoTitulo): FamiliaDaOrigem {
  if (o === 'avulso' || o === 'conta_fixa') return 'conta';
  if (o === 'terceiro') return 'terceiro';
  if (o === 'cte_parcela' || o === 'cte_sem_parcela' || o === 'cte_dividida') return 'cte';
  if (o === 'viagem_verba') return 'viagem';
  if (o === 'cartao_fatura') return 'cartao';
  if (o === 'carga_focco') return 'focco';
  if (o === 'nfse') return 'servico';
  return 'nota';
}
const lerPedidoDeTerceiro = (v: unknown): PedidoDeTerceiro | null => {
  if (!ehObjeto(v) || !texto(v.id)) return null;
  return {
    id: String(v.id), numero: String(v.numero ?? ''), status: texto(v.status), nota_fiscal: texto(v.nota_fiscal), forma: texto(v.forma), tipo: texto(v.tipo),
    dados_pagamento: texto(v.dados_pagamento), solicitante: texto(v.solicitante), documento: texto(v.documento), observacao: texto(v.observacao),
    servicos: Array.isArray(v.servicos) ? v.servicos.filter(ehObjeto).map(x => ({ numero: String(x.numero ?? ''), tipo: texto(x.tipo), ligacao_tipo: texto(x.ligacao_tipo),
      ligacao_rotulo: texto(x.ligacao_rotulo), valor: numero(x.valor) })) : null,
  };
};
const lerCteDoTitulo = (v: unknown): CteDoTitulo | null => {
  if (!ehObjeto(v) || !texto(v.chave)) return null;
  return {
    chave: String(v.chave), numero: numero(v.numero), origem: texto(v.origem), destino: texto(v.destino), remetente: texto(v.remetente), destinatario: texto(v.destinatario),
    tomador: texto(v.tomador), notas: Array.isArray(v.notas) ? v.notas.map(String) : [], so_pdf: v.so_pdf === true, valor_prestacao: numero(v.valor_prestacao), valor_receber: numero(v.valor_receber),
  };
};
const lerServicoDoTitulo = (v: unknown): NotaDeServicoDoTitulo | null => {
  if (!ehObjeto(v) || !texto(v.chave)) return null;
  return { chave: String(v.chave), numero: numero(v.numero), emissao_dia: dia(v.emissao_dia), municipio: texto(v.municipio), cancelada: v.cancelada === true, so_pdf: v.so_pdf === true,
    valor_servico: numero(v.valor_servico), desconto: numero(v.desconto), total_retencoes: numero(v.total_retencoes), ret_iss: numero(v.ret_iss), ret_irrf: numero(v.ret_irrf),
    ret_inss: numero(v.ret_inss), ret_sociais: numero(v.ret_sociais), valor_liquido: numero(v.valor_liquido), descricao: texto(v.descricao) };
};
const lerViagemDoTitulo = (v: unknown): ViagemDoTitulo | null => {
  if (!ehObjeto(v) || !texto(v.id)) return null;
  return { id: String(v.id), titulo: texto(v.titulo), data_saida: dia(v.data_saida), status: texto(v.status), verba_total: numero(v.verba_total),
    verba_liberada_valor: numero(v.verba_liberada_valor), verba_liberada_por: texto(v.verba_liberada_por) };
};

/** Um título como o banco o manda. Sem id, número, vencimento ou valor válido, devolve nulo (a leitura toda vale como "o banco não respondeu o que era esperado"). */
export function lerTitulo(b: unknown): Titulo | null {
  if (!ehObjeto(b)) return null;
  const id = texto(b.id), numeroT = texto(b.numero), venc = dia(b.vencimento), valor = numero(b.valor), origem = String(b.origem ?? '') as OrigemDoTitulo;
  if (!id || !numeroT || !venc || valor == null || !ORIGENS.includes(origem)) return null;
  const situacao: SituacaoDoTitulo = b.situacao === 'cancelado' ? 'cancelado' : b.situacao === 'pago' ? 'pago' : 'aberto';
  const canc = String(b.cancelado_origem ?? '');
  const tr = ehObjeto(b.trava) ? b.trava : null;
  return {
    id, numero: numeroT, empresa: String(b.empresa ?? ''), origem, chave: String(b.chave ?? ''), parcela_n: numero(b.parcela_n) ?? 0, parcela_numero: texto(b.parcela_numero),
    parcelas_total: numero(b.parcelas_total), fornecedor_id: texto(b.fornecedor_id), credor_nome: String(b.credor_nome ?? '') || 'Fornecedor sem nome', credor_doc: texto(b.credor_doc),
    entre_empresas: b.entre_empresas === true, nota_numero: numero(b.nota_numero), nota_serie: numero(b.nota_serie), emissao_dia: dia(b.emissao_dia), vencimento: venc,
    vencimento_original: dia(b.vencimento_original), vencimento_a_confirmar: b.vencimento_a_confirmar === true, valor, situacao,
    // o banco calcula; se não vier, a mesma conta (a pessoa nunca vê um título fora do lugar)
    antes_do_inicio: typeof b.antes_do_inicio === 'boolean' ? b.antes_do_inicio : venc < INICIO_DAS_CONTAS,
    ajustado_em: texto(b.ajustado_em), cancelado_em: texto(b.cancelado_em), cancelado_motivo: texto(b.cancelado_motivo),
    cancelado_origem: (CANCELADO_POR as string[]).includes(canc) ? canc as CanceladoPor : null,
    criado_em: String(b.criado_em ?? ''), atualizado_em: String(b.atualizado_em ?? ''), tipo_nota: texto(b.tipo_nota),
    pedidos: Array.isArray(b.pedidos) ? b.pedidos.filter(ehObjeto).map(p => ({ id: String(p.id ?? ''), numero: texto(p.numero) })).filter(p => p.id) : [],
    historico: Array.isArray(b.historico) ? b.historico.filter(ehObjeto).map(h => ({ em: String(h.em ?? ''), por: String(h.por ?? ''), acao: String(h.acao ?? ''), texto: String(h.texto ?? ''),
      comprovante: texto(h.comprovante), comprovante_nome: texto(h.comprovante_nome) })) : null,
    nota: ehObjeto(b.nota) ? { emitente_nome: texto(b.nota.emitente_nome), natureza: texto(b.nota.natureza), emissao_dia: dia(b.nota.emissao_dia), so_pdf: b.nota.so_pdf === true, valor_nf: numero(b.nota.valor_nf) } : null,
    programado_para: dia(b.programado_para), programado_conta_id: texto(b.programado_conta_id), programado_conta: texto(b.programado_conta),
    programado_por_id: texto(b.programado_por_id), programado_por: texto(b.programado_por),
    aprovado_em: texto(b.aprovado_em), aprovado_por: texto(b.aprovado_por), aprovado_limite: numero(b.aprovado_limite),
    // a trava só vale se o banco disser; resposta sem o campo = sem trava conhecida (a gravação confere de novo e recusa)
    travado: b.travado === true,
    trava: tr ? {
      linhas: Array.isArray(tr.linhas) ? tr.linhas.filter(ehObjeto).map(l => ({ pedido_id: String(l.pedido_id ?? ''), numero_pedido: texto(l.numero_pedido), fornecedor: texto(l.fornecedor),
        diferenca_pct: numero(l.diferenca_pct), tolerancia_pct: numero(l.tolerancia_pct) })) : [],
      liberada: tr.liberada === true, liberada_em: texto(tr.liberada_em), liberada_por: texto(tr.liberada_por), liberada_motivo: texto(tr.liberada_motivo),
    } : null,
    pago_em: dia(b.pago_em), pago_conta_id: texto(b.pago_conta_id), pago_conta: texto(b.pago_conta), valor_pago: numero(b.valor_pago), juros: numero(b.juros), multa: numero(b.multa),
    desconto: numero(b.desconto), comprovante: texto(b.comprovante), comprovante_nome: texto(b.comprovante_nome), baixa_em: texto(b.baixa_em), baixa_por: texto(b.baixa_por),
    pago_fora: texto(b.pago_fora),
    pago_pelo_extrato: b.pago_pelo_extrato === true, pago_sem_aprovacao: b.pago_sem_aprovacao === true,
    descricao: texto(b.descricao), categoria_id: texto(b.categoria_id), categoria: texto(b.categoria), competencia: dia(b.competencia),
    rateio: Array.isArray(b.rateio) ? b.rateio.filter(ehObjeto).map(r => ({ centro_custo_id: String(r.centro_custo_id ?? ''), percentual: numero(r.percentual) ?? 0,
      codigo: texto(r.codigo), nome: texto(r.nome) })).filter(r => r.centro_custo_id) : null,
    referente_tipo: texto(b.referente_tipo), referente_id: texto(b.referente_id), referente_descricao: texto(b.referente_descricao),
    conta_fixa_id: texto(b.conta_fixa_id), conta_fixa_numero: texto(b.conta_fixa_numero), valor_a_confirmar: b.valor_a_confirmar === true,
    anexo: texto(b.anexo), anexo_nome: texto(b.anexo_nome), criado_por: texto(b.criado_por),
    pedido_terceiro: lerPedidoDeTerceiro(b.pedido_terceiro), cte: lerCteDoTitulo(b.cte), viagem: lerViagemDoTitulo(b.viagem), servico: lerServicoDoTitulo(b.servico),
  };
}

/** O poder de quem lê. Nulo = o banco não disse (a tela não oferece aprovar, liberar nem estornar; o banco recusaria de qualquer jeito). */
export function lerPoder(b: unknown): PoderNasContas | null {
  if (!ehObjeto(b)) return null;
  return { admin: b.admin === true, gerente: b.gerente === true, limite: numero(b.limite), perfis: Array.isArray(b.perfis) ? b.perfis.map(String) : [], eu_id: texto(b.eu_id), pagos_fora_ate: dia(b.pagos_fora_ate) };
}

/** A resposta inteira. Nulo = a resposta não tem o formato esperado (nunca vale como "nenhum título"). */
export function lerTitulos(bruto: unknown): TitulosLidos | null {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.titulos)) return null;
  const titulos: Titulo[] = [];
  for (const b of bruto.titulos) { const t = lerTitulo(b); if (!t) return null; titulos.push(t); }
  return { titulos, hoje: dia(bruto.hoje), inicio: dia(bruto.inicio), eu: lerPoder(bruto.eu) };
}

// ── Datas (texto AAAA-MM-DD, nunca o fuso do navegador) ───────────────────────────────────
const emUtc = (d: string) => { const [a, m, x] = d.split('-').map(Number); return Date.UTC(a, m - 1, x); };
export function diaExiste(d: string | null | undefined): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ''));
  if (!m) return false;
  const t = new Date(emUtc(String(d)));
  return t.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3]);
}
/** Dias de `de` até `ate` (negativo = `ate` já passou). */
export const diasEntre = (de: string, ate: string): number => Math.round((emUtc(ate) - emUtc(de)) / 86400000);
export function somarDias(d: string, n: number): string { const t = new Date(emUtc(d) + n * 86400000); return t.toISOString().slice(0, 10); }
export const dataBR = (d: string | null | undefined): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };

// ── Onde o título está ────────────────────────────────────────────────────────────────────
export type Prazo = 'cancelado' | 'pago' | 'antes' | 'vencido' | 'hoje' | 'semana' | 'mes' | 'depois';
export function prazoDoTitulo(t: Pick<Titulo, 'situacao' | 'antes_do_inicio' | 'vencimento'>, hoje: string): Prazo {
  if (t.situacao === 'cancelado') return 'cancelado';
  if (t.situacao === 'pago') return 'pago';
  if (t.antes_do_inicio) return 'antes';
  const d = diasEntre(hoje, t.vencimento);
  if (d < 0) return 'vencido';
  if (d === 0) return 'hoje';
  if (d <= 7) return 'semana';
  if (d <= 30) return 'mes';
  return 'depois';
}

export type FamiliaDoSelo = 'erro' | 'atencao' | 'ok' | 'neutro' | 'info';
/** O selo do vencimento: vermelho = pede ação (vencido, vence hoje, a confirmar). */
export function seloDoVencimento(t: Titulo, hoje: string): { texto: string; familia: FamiliaDoSelo } {
  const p = prazoDoTitulo(t, hoje);
  if (p === 'cancelado') return { texto: 'Cancelado', familia: 'neutro' };
  if (p === 'pago') return { texto: `Pago em ${dataBR(t.pago_em)}`, familia: 'ok' };
  if (p === 'antes') return { texto: t.vencimento_a_confirmar ? 'Antes do início · a confirmar' : 'Antes do início', familia: 'neutro' };
  if (t.vencimento_a_confirmar) return { texto: 'Vencimento a confirmar', familia: 'erro' };
  if (t.valor_a_confirmar) return { texto: 'Valor a confirmar', familia: 'erro' };   // P3b: a conta fixa que muda de valor nasceu com o do último mês
  const d = diasEntre(hoje, t.vencimento);
  if (p === 'vencido') return { texto: d === -1 ? 'Venceu ontem' : `Vencido há ${-d} dias`, familia: 'erro' };
  if (p === 'hoje') return { texto: 'Vence hoje', familia: 'erro' };
  if (p === 'semana') return { texto: d === 1 ? 'Vence amanhã' : `Vence em ${d} dias`, familia: 'atencao' };
  return { texto: `Vence em ${d} dias`, familia: 'info' };
}

// ── Contas (em centavos inteiros: somar reais com vírgula erra no último centavo) ──────────
export const centavos = (v: number): number => Math.round(v * 100);
export const reais = (c: number): number => c / 100;
export type Soma = { qtd: number; centavos: number };
const zero = (): Soma => ({ qtd: 0, centavos: 0 });
const somar = (s: Soma, t: Titulo) => { s.qtd += 1; s.centavos += centavos(t.valor); };

export type ResumoDosTitulos = {
  vencidos: Soma; hoje: Soma; semana: Soma; mes: Soma; aberto: Soma; confirmar: number; antes: number; cancelados: number;
  porEmpresa: Record<string, Soma>; somado: Soma; entreEmpresas: Soma;
  aAprovar: Soma; aprovados: Soma; travados: number; pagos: number;   // P2: o pago sai dos totais (já não é dívida)
};
/**
 * Os números do alto da tela, sobre os títulos já filtrados pela empresa. `semana` = vencem de amanhã a 7 dias; `mes` = de amanhã a 30 dias (inclui a semana); "a confirmar" só conta o que
 * está dentro do período. Com "Todas" as empresas, os números de dinheiro não contam o que é ENTRE as duas (regra dos dois CNPJ); escolhida uma empresa, contam.
 */
export function resumoDosTitulos(titulos: Titulo[], hoje: string, todasAsEmpresas: boolean): ResumoDosTitulos {
  const r: ResumoDosTitulos = { vencidos: zero(), hoje: zero(), semana: zero(), mes: zero(), aberto: zero(), confirmar: 0, antes: 0, cancelados: 0, porEmpresa: {}, somado: zero(), entreEmpresas: zero(),
    aAprovar: zero(), aprovados: zero(), travados: 0, pagos: 0 };
  for (const t of titulos) {
    const p = prazoDoTitulo(t, hoje);
    if (p === 'cancelado') { r.cancelados += 1; continue; }
    if (p === 'pago') { r.pagos += 1; continue; }
    if (p === 'antes') { r.antes += 1; continue; }
    const etapa = etapaDoTitulo(t);
    if (etapa === 'programado') somar(r.aAprovar, t);
    if (etapa === 'aprovado') somar(r.aprovados, t);
    if (t.travado) r.travados += 1;
    if (!r.porEmpresa[t.empresa]) r.porEmpresa[t.empresa] = zero();
    somar(r.porEmpresa[t.empresa], t);
    if (t.entre_empresas) somar(r.entreEmpresas, t); else somar(r.somado, t);
    if (t.vencimento_a_confirmar || t.valor_a_confirmar) r.confirmar += 1;
    if (todasAsEmpresas && t.entre_empresas) continue;
    somar(r.aberto, t);
    if (p === 'vencido') somar(r.vencidos, t);
    else if (p === 'hoje') somar(r.hoje, t);
    if (p === 'semana') { somar(r.semana, t); somar(r.mes, t); }
    else if (p === 'mes') somar(r.mes, t);
  }
  return r;
}

// ── Filtro e ordem ────────────────────────────────────────────────────────────────────────
export type Mostrar = 'abertos' | 'vencidos' | 'hoje' | 'semana' | 'mes' | 'confirmar' | 'a_aprovar' | 'aprovados' | 'travados' | 'pagos' | 'antes' | 'cancelados' | 'todos';
export const MOSTRAR: Mostrar[] = ['abertos', 'vencidos', 'hoje', 'semana', 'mes', 'confirmar', 'a_aprovar', 'aprovados', 'travados', 'pagos', 'antes', 'cancelados', 'todos'];
/** P4: de onde vem o título (o filtro "Origem" da tela; 'todas' não filtra). */
export type FiltroDaOrigem = 'todas' | FamiliaDaOrigem;
export const FILTROS_DA_ORIGEM: { id: FiltroDaOrigem; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' }, { id: 'nota', rotulo: 'Notas de entrada' }, { id: 'servico', rotulo: 'Notas de serviço' }, { id: 'conta', rotulo: 'Contas sem nota' },
  { id: 'terceiro', rotulo: 'Serviços de terceiros' }, { id: 'cte', rotulo: 'Fretes (CT-e)' }, { id: 'viagem', rotulo: 'Verbas de viagem' }, { id: 'cartao', rotulo: 'Faturas de cartão' }, { id: 'focco', rotulo: 'Carga do Focco' },
];
export const filtroDaOrigemValido = (v: string): boolean => FILTROS_DA_ORIGEM.some(o => o.id === v);
export type FiltroDosTitulos = { mostrar: Mostrar; busca: string; de: string; ate: string; origem?: FiltroDaOrigem };
export const FILTRO_DE_PARTIDA: FiltroDosTitulos = { mostrar: 'abertos', busca: '', de: '', ate: '', origem: 'todas' };

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const soDigitos = (s: string) => s.replace(/\D/g, '');

export function passaNoMostrar(t: Titulo, m: Mostrar, hoje: string): boolean {
  const p = prazoDoTitulo(t, hoje);
  const vivo = p !== 'cancelado' && p !== 'pago' && p !== 'antes';
  switch (m) {
    case 'abertos': return vivo;
    case 'vencidos': return p === 'vencido';
    case 'hoje': return p === 'hoje';
    case 'semana': return p === 'semana';
    case 'mes': return p === 'semana' || p === 'mes';
    case 'confirmar': return vivo && (t.vencimento_a_confirmar || t.valor_a_confirmar);
    case 'a_aprovar': return vivo && etapaDoTitulo(t) === 'programado';
    case 'aprovados': return vivo && etapaDoTitulo(t) === 'aprovado';
    case 'travados': return vivo && t.travado;
    case 'pagos': return p === 'pago';
    case 'antes': return p === 'antes';
    case 'cancelados': return p === 'cancelado';
    default: return true;
  }
}

export function tituloCombinaComABusca(t: Titulo, busca: string): boolean {
  const b = normalizar(busca);
  if (!b) return true;
  const digitos = soDigitos(busca);
  const textoDoTitulo = normalizar([t.numero, t.credor_nome, t.nota_numero != null ? `nf ${t.nota_numero}` : '', ...t.pedidos.map(p => p.numero || ''),
    t.descricao || '', t.categoria || '', t.conta_fixa_numero || '', t.referente_descricao || '', ...(t.rateio || []).map(r => `${r.codigo || ''} ${r.nome || ''}`),
    t.pedido_terceiro?.numero || '', t.pedido_terceiro?.nota_fiscal ? `nf ${t.pedido_terceiro.nota_fiscal}` : '', t.cte?.numero != null ? `cte ${t.cte.numero}` : '',
    t.viagem?.titulo || ''].join(' '));
  if (textoDoTitulo.includes(b)) return true;
  if (digitos.length >= 3 && ((t.credor_doc || '').includes(digitos) || String(t.nota_numero ?? '') === digitos.replace(/^0+/, ''))) return true;
  return false;
}

export function filtrarTitulos(titulos: Titulo[], f: FiltroDosTitulos, hoje: string): Titulo[] {
  return titulos.filter(t => passaNoMostrar(t, f.mostrar, hoje) && tituloCombinaComABusca(t, f.busca)
    && (!f.origem || f.origem === 'todas' || familiaDaOrigem(t.origem) === f.origem)
    && (!f.de || t.vencimento >= f.de) && (!f.ate || t.vencimento <= f.ate));
}

/** Do vencimento mais antigo para o mais novo; no mesmo dia, o maior valor primeiro. Depois os pagos (do pagamento mais recente) e os cancelados (do cancelamento mais recente). */
const ORDEM_DA_SITUACAO: Record<SituacaoDoTitulo, number> = { aberto: 0, pago: 1, cancelado: 2 };
export function ordenarTitulos(titulos: Titulo[]): Titulo[] {
  return [...titulos].sort((a, b) => {
    if (a.situacao !== b.situacao) return ORDEM_DA_SITUACAO[a.situacao] - ORDEM_DA_SITUACAO[b.situacao];
    if (a.situacao === 'cancelado') return String(b.cancelado_em).localeCompare(String(a.cancelado_em));
    if (a.situacao === 'pago') return String(b.pago_em).localeCompare(String(a.pago_em)) || a.numero.localeCompare(b.numero);
    return a.vencimento.localeCompare(b.vencimento) || b.valor - a.valor || a.numero.localeCompare(b.numero);
  });
}

// ── Textos ────────────────────────────────────────────────────────────────────────────────
export const nomeDaNota = (t: Pick<Titulo, 'nota_numero' | 'nota_serie'>): string => `NF ${t.nota_numero ?? '—'}${t.nota_serie != null ? `/${t.nota_serie}` : ''}`;
/** P3b: o que o título paga, para as listas e as janelas: a nota, ou a descrição da conta lançada à mão ou da conta fixa. P4: o pedido de terceiro, o CT-e e a verba de viagem. */
export function nomeDoDocumento(t: Pick<Titulo, 'origem' | 'nota_numero' | 'nota_serie' | 'descricao'>): string {
  const fam = familiaDaOrigem(t.origem);
  if (fam === 'conta') return t.descricao || 'conta sem nota';
  if (fam === 'terceiro') return t.descricao || 'pagamento de terceiro';
  if (fam === 'cte') return `CT-e ${t.nota_numero ?? '—'}${t.nota_serie != null ? `/${t.nota_serie}` : ''}`;
  if (fam === 'viagem') return t.descricao || 'verba de viagem';
  if (fam === 'cartao') return t.descricao || 'fatura do cartão';
  if (fam === 'focco') return t.nota_numero != null ? nomeDaNota(t) : 'conta sem número';
  if (fam === 'servico') return `NFS-e ${t.nota_numero ?? '—'}`;
  return nomeDaNota(t);
}
/** P3b: a segunda linha do documento: o tipo da nota, ou a categoria da conta. P4: o que é o pagamento de terceiro, o frete e a verba. */
export function tipoDoDocumento(t: Pick<Titulo, 'origem' | 'tipo_nota' | 'categoria'>): string {
  const fam = familiaDaOrigem(t.origem);
  if (fam === 'conta') return t.categoria || 'sem categoria';
  if (fam === 'terceiro') return 'serviço de terceiro';
  if (fam === 'cte') return 'frete (conhecimento de frete)';
  if (fam === 'viagem') return 'verba de viagem';
  if (fam === 'cartao') return 'cartão de crédito';
  if (fam === 'focco') return 'veio do Focco';
  if (fam === 'servico') return 'nota de serviço';
  return rotuloDoTipoDaNota(t.tipo_nota);
}
export function textoDaParcela(t: Pick<Titulo, 'origem' | 'parcela_n' | 'parcelas_total' | 'parcela_numero'> & Partial<Pick<Titulo, 'conta_fixa_numero' | 'competencia' | 'pedido_terceiro'>>): string {
  if (t.origem === 'nota_sem_parcela') return 'nota sem parcela no XML';
  if (t.origem === 'cte_sem_parcela') return 'CT-e sem parcela no XML';
  if (t.origem === 'nfse') return 'pelo valor líquido';
  if (t.origem === 'terceiro') return `pedido de pagamento ${t.pedido_terceiro?.numero || 'de terceiro'}`;
  if (t.origem === 'viagem_verba') return 'verba liberada';
  if (t.origem === 'cartao_fatura') return 'fatura fechada';
  if (t.origem === 'carga_focco') return t.parcela_numero ? `parcela ${t.parcela_numero} (Focco)` : 'conta do Focco';
  if (t.origem === 'conta_fixa') return `conta fixa ${t.conta_fixa_numero || ''}${t.competencia ? ` · ${t.competencia.slice(5, 7)}/${t.competencia.slice(0, 4)}` : ''}`.replace('  ', ' ');
  if (t.origem === 'avulso') return t.parcelas_total ? `conta lançada à mão · parcela ${t.parcela_n} de ${t.parcelas_total}` : 'conta lançada à mão';
  const de = t.parcelas_total ? ` de ${t.parcelas_total}` : '';
  if (t.origem === 'nota_dividida' || t.origem === 'cte_dividida') return `parcela ${t.parcela_n}${de} (dividida)`;
  return `parcela ${t.parcela_n}${de}${t.parcela_numero && t.parcela_numero !== String(t.parcela_n) ? ` · nº ${t.parcela_numero}` : ''}`;
}
export const ROTULO_DO_TIPO_DA_NOTA: Record<string, string> = {
  industrializacao: 'Industrialização', revenda: 'Revenda', uso_consumo: 'Uso e consumo', ativo: 'Ativo imobilizado', remessa_cliente: 'Remessa de cliente', outra: 'Outra',
};
export const rotuloDoTipoDaNota = (tipo: string | null): string => (tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : 'tipo ainda não confirmado');
export function textoDoCancelamento(t: Pick<Titulo, 'cancelado_origem' | 'cancelado_motivo'> & Partial<Pick<Titulo, 'origem'>>): string {
  const fam = t.origem ? familiaDaOrigem(t.origem) : 'nota';
  const doDocumento = t.cancelado_origem === 'viagem' || fam === 'viagem' ? 'da viagem' : t.cancelado_origem === 'cte' || fam === 'cte' ? 'do conhecimento de frete' : fam === 'servico' ? 'da nota de serviço' : 'da nota';
  if (t.cancelado_origem === 'cartao') return `Cancelado pelo sistema: a compra foi paga no cartão${t.cancelado_motivo ? ` (${t.cancelado_motivo})` : ''}`;
  const quem = t.cancelado_origem === 'pessoa'
    ? (fam === 'terceiro' ? 'Cancelado por uma pessoa (o pedido foi devolvido a quem pediu)' : fam === 'cartao' ? 'Cancelado por uma pessoa (a fatura voltou a ficar aberta)' : 'Cancelado por uma pessoa')
    : `Cancelado pelo sistema, por causa ${doDocumento}`;
  return `${quem}${t.cancelado_motivo ? `: ${t.cancelado_motivo}` : '.'}`;
}
export const formatarReais = (c: number): string => reais(c).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ── O que a pessoa pode fazer, e o que ela digitou ────────────────────────────────────────
export const podeMexerNoVencimento = (t: Titulo): boolean => t.situacao === 'aberto';
// P2: título programado não se divide nem se cancela sem tirar da programação antes (o banco recusa, CP024 e CP032)
export const podeDividir = (t: Titulo): boolean => t.situacao === 'aberto' && (t.origem === 'nota_sem_parcela' || t.origem === 'cte_sem_parcela') && !t.programado_para;
// P4: o título da verba de viagem acompanha a viagem (o banco recusa, CP033); o do terceiro cancelado devolveu o pedido e não se reabre (CP045)
export const podeCancelar = (t: Titulo): boolean => t.situacao === 'aberto' && !t.programado_para && t.origem !== 'viagem_verba';
export const podeReabrir = (t: Titulo): boolean => t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa' && t.origem !== 'terceiro' && t.origem !== 'cartao_fatura';
/** Cartões C2: título de nota que se pode dizer "está no cartão" (compra sem pedido, que o sistema não tira sozinho). */
export const podeDizerQueEstaNoCartao = (t: Titulo): boolean => familiaDaOrigem(t.origem) === 'nota' && t.situacao === 'aberto' && !t.programado_para;
/** P4: por que o título não se cancela à mão (vazio = pode, se estiver aberto e fora da programação). */
export const motivoQueNaoCancela = (t: Titulo): string =>
  (t.origem === 'viagem_verba' ? 'O título da verba de viagem acompanha a viagem: ele se cancela sozinho quando a verba muda ou a viagem sai do provisionamento.' : '');
/** P3b: a conta lançada à mão ou de conta fixa se edita (valor, vencimento, centro…) enquanto está em aberto e não programada (o banco recusa, CP141 e CP142). */
export const podeEditarConta = (t: Titulo): boolean => ehContaAvulsa(t) && t.situacao === 'aberto' && !t.programado_para;
/** Mudar um vencimento que já estava certo (veio do XML ou alguém já confirmou) pede motivo; confirmar o provisório, não. */
export const vencimentoPedeMotivo = (t: Titulo): boolean => !t.vencimento_a_confirmar;

const limitesDaData = (hoje: string) => ({ min: '2020-01-01', max: somarDias(hoje, 1830) });
const dataValida = (d: string, hoje: string) => { const l = limitesDaData(hoje); return diaExiste(d) && d >= l.min && d <= l.max; };

/** As mesmas recusas do banco (CP011, CP012 e CP013), ditas antes de mandar. Vazio = pode mandar. */
export function erroDoVencimento(t: Titulo, novo: string, motivo: string, hoje: string): string {
  if (!dataValida(novo, hoje)) return 'Informe um vencimento válido (de 2020 até 5 anos à frente).';
  if (!t.vencimento_a_confirmar && novo === t.vencimento) return 'O vencimento já é este dia. Nada mudou.';
  if (vencimentoPedeMotivo(t) && motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS) return `Diga o motivo de mudar um vencimento que já estava certo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).`;
  return '';
}

export type ParcelaDigitada = { vencimento: string; valor: string };   // `valor` é o texto canônico do CampoMoeda ("200.01")

/** Divide em `n` parcelas iguais (a última leva o resto dos centavos), a primeira em `primeiro` e as outras a cada `intervalo` dias. */
export function parcelasIguais(totalCentavos: number, n: number, primeiro: string, intervalo: number): ParcelaDigitada[] {
  if (!Number.isInteger(n) || n < 1 || !diaExiste(primeiro)) return [];
  const base = Math.floor(totalCentavos / n);
  return Array.from({ length: n }, (_, i) => {
    const c = i === n - 1 ? totalCentavos - base * (n - 1) : base;
    return { vencimento: somarDias(primeiro, i * Math.max(0, Math.round(intervalo))), valor: (c / 100).toFixed(2) };
  });
}

/** Centavos de um valor digitado (texto canônico). Nulo = não é número com até dois centavos maior que zero. */
export function centavosDigitados(v: string): number | null {
  const s = String(v ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return c > 0 ? c : null;
}

/** As mesmas recusas do banco (CP021, CP022 e CP023), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaDivisao(totalCentavos: number, parcelas: ParcelaDigitada[], hoje: string): string {
  if (parcelas.length < 2 || parcelas.length > MAXIMO_DE_PARCELAS) return `Divida em 2 a ${MAXIMO_DE_PARCELAS} parcelas.`;
  let soma = 0;
  for (let i = 0; i < parcelas.length; i++) {
    const c = centavosDigitados(parcelas[i].valor);
    if (c == null) return `Parcela ${i + 1}: informe um valor maior que zero, com até dois centavos.`;
    if (!dataValida(parcelas[i].vencimento, hoje)) return `Parcela ${i + 1}: informe um vencimento válido (de 2020 até 5 anos à frente).`;
    soma += c;
  }
  if (soma !== totalCentavos) {
    const dif = totalCentavos - soma;
    return `A soma das parcelas (${formatarReais(soma)}) não é o valor do título (${formatarReais(totalCentavos)}): ${dif > 0 ? 'faltam' : 'sobram'} ${formatarReais(Math.abs(dif))}.`;
  }
  return '';
}

export const erroDoMotivo = (motivo: string, oQue: string): string =>
  motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue} (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).` : '';

// Recusas que pedem reler: o título não existe mais (CP003) ou mudou depois de aberto (CP004); P2: a etapa já não é a que a tela mostrava (outra pessoa programou,
// aprovou, pagou, liberou ou cancelou antes): programado ao dividir ou cancelar (CP024, CP032), não aberto (CP050, CP060, CP073, CP080), já aprovado (CP052, CP065),
// não programado (CP057, CP064), não aprovado (CP061, CP081), travado (CP068, CP082), sem trava (CP071) e não pago (CP090); no registro do já pago: passou a data (CP161),
// já não está aberto (CP166), foi programado (CP167) ou travou (CP170).
export const CODIGOS_QUE_PEDEM_RELER = ['CP003', 'CP004', 'CP024', 'CP032', 'CP050', 'CP052', 'CP057', 'CP060', 'CP061', 'CP064', 'CP065', 'CP068', 'CP071', 'CP073', 'CP080', 'CP081', 'CP082', 'CP090', 'CP131', 'CP141', 'CP142', 'CP161', 'CP166', 'CP167', 'CP170'];
export function traduzirErroDoTitulo(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const reler = CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''));
  const m = String(message || '').trim();
  return { texto: m || 'Não foi possível gravar. Tente de novo.', reler };
}

// ═══ P2: programar, aprovar, travar e pagar (10/12/2026) ═════════════════════════════════
export type EtapaDoTitulo = 'cancelado' | 'pago' | 'a_pagar' | 'programado' | 'aprovado';
export function etapaDoTitulo(t: Pick<Titulo, 'situacao' | 'programado_para' | 'aprovado_em'>): EtapaDoTitulo {
  if (t.situacao === 'cancelado') return 'cancelado';
  if (t.situacao === 'pago') return 'pago';
  if (t.aprovado_em) return 'aprovado';
  if (t.programado_para) return 'programado';
  return 'a_pagar';
}

const MAXIMO_DE_DIAS_A_FRENTE = 1830;   // 5 anos, o mesmo limite do banco
const brPct = (v: number) => Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
/** "a nota está 10% acima do pedido PC-00101 (tolerância de 2%)", uma frase por entrega fora da tolerância. */
export function textoDaTrava(t: Pick<Titulo, 'trava'>): string {
  const linhas = t.trava?.linhas ?? [];
  if (!linhas.length) return '';
  return linhas.map(l => {
    const d = l.diferenca_pct;
    const lado = d == null ? 'diferente do' : d > 0 ? `${brPct(d)}% acima do` : `${brPct(d)}% abaixo do`;
    return `a nota está ${lado} pedido ${l.numero_pedido || '—'}${l.fornecedor ? ` (${l.fornecedor})` : ''}${l.tolerancia_pct != null ? `, tolerância de ${brPct(l.tolerancia_pct)}%` : ''}`;
  }).join('; ');
}

/** O selo da etapa (ao lado do vencimento). Vermelho = travado. */
export function seloDaEtapa(t: Titulo): { texto: string; familia: FamiliaDoSelo } | null {
  if (t.situacao === 'pago' && t.pago_sem_aprovacao) return { texto: 'Pago sem aprovação', familia: 'erro' };
  if (t.situacao === 'pago' && t.pago_pelo_extrato) return { texto: 'Baixa pelo extrato', familia: 'info' };
  if (t.situacao === 'pago' && t.pago_fora) return { texto: 'Pago fora do sistema', familia: 'info' };
  if (t.situacao !== 'aberto') return null;
  if (t.travado) return { texto: 'Travado: nota × pedido', familia: 'erro' };
  const e = etapaDoTitulo(t);
  if (e === 'aprovado') return { texto: `Aprovado · pagar em ${dataBR(t.programado_para)}`, familia: 'ok' };
  if (e === 'programado') return { texto: `A aprovar · programado ${dataBR(t.programado_para)}`, familia: 'atencao' };
  return null;
}

export const ehGerenteOuAdmin = (p: PoderNasContas | null | undefined): boolean => !!p && (p.admin || p.gerente);

/** A alçada em uma frase. */
export function textoDaAlcada(p: PoderNasContas | null | undefined): string {
  if (!p || p.limite == null) return 'A alçada da aprovação não foi lida.';
  const quem = p.perfis.length ? p.perfis.join(', ') : 'o gerente';
  return `Até ${formatarReais(centavos(p.limite))} por título aprova ${quem}; acima, só o Admin. Quem programou não aprova o próprio.`;
}

/** Por que a pessoa não aprova este título (vazio = aprova). As mesmas recusas do banco (CP060 a CP068). */
export function motivoQueNaoAprova(t: Titulo, p: PoderNasContas | null | undefined): string {
  if (t.situacao !== 'aberto') return 'O título não está aberto.';
  if (!t.programado_para) return 'Programe o dia e a conta antes de aprovar.';
  if (t.aprovado_em) return 'Já está aprovado.';
  if (t.travado) return 'Travado pela diferença da nota com o pedido: libere antes.';
  if (!ehGerenteOuAdmin(p)) return 'Você não aprova pagamentos.';
  if (p!.eu_id && t.programado_por_id === p!.eu_id) return 'Você programou este título: quem programou não aprova o próprio.';
  if (!p!.admin && (p!.limite == null || t.valor > p!.limite)) return `Passa da sua alçada (até ${p!.limite == null ? '—' : formatarReais(centavos(p!.limite))}): só o Admin aprova.`;
  return '';
}
export const podeAprovar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => !motivoQueNaoAprova(t, p);

/** Por que este título não se programa (vazio = programa). As mesmas recusas do banco (CP050 a CP055). */
export function motivoQueNaoPrograma(t: Titulo): string {
  if (t.situacao !== 'aberto') return 'Só se programa título aberto.';
  if (t.antes_do_inicio) return `Vence antes de ${dataBR(INICIO_DAS_CONTAS)} (quem pagava era o Focco): não se programa por aqui.`;
  if (t.vencimento_a_confirmar) return 'Confirme o vencimento antes de programar o pagamento.';
  if (t.valor_a_confirmar) return 'Confirme o valor da conta antes de programar o pagamento (ela nasceu com o valor do último mês).';
  if (t.aprovado_em) return 'Já está aprovado: para mudar o dia ou a conta, tire da programação antes (a aprovação é desfeita).';
  return '';
}
export const podeProgramar = (t: Titulo): boolean => !motivoQueNaoPrograma(t);
export const podeDesprogramar = (t: Titulo): boolean => t.situacao === 'aberto' && !!t.programado_para;
/** Tirar da programação um título já aprovado desfaz a aprovação: pede motivo (CP058). */
export const desprogramarPedeMotivo = (t: Titulo): boolean => !!t.aprovado_em;
export const podeDesaprovar = (t: Titulo, p: PoderNasContas | null | undefined): boolean =>
  t.situacao === 'aberto' && !!t.aprovado_em && !!p && (p.admin || (p.gerente && p.limite != null && t.valor <= p.limite));
export const podeLiberar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'aberto' && t.travado && ehGerenteOuAdmin(p);
export const podePagar = (t: Titulo): boolean => t.situacao === 'aberto' && !!t.aprovado_em && !t.travado;
export const podeEstornar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'pago' && ehGerenteOuAdmin(p);

export type ContaParaPagar = { id: string; empresa: string; apelido: string; ativo: boolean };
/** As contas ativas da empresa do título (a conta tem de ser do mesmo CNPJ: regra dos dois CNPJ). */
export const contasDaEmpresa = <C extends ContaParaPagar>(contas: readonly C[], empresa: string): C[] => contas.filter(c => c.ativo && c.empresa === empresa);
function erroDaConta(t: Titulo, contaId: string, contas: readonly ContaParaPagar[]): string {
  const c = contas.find(x => x.id === contaId);
  if (!c || !c.ativo) return 'Escolha uma conta bancária ativa.';
  if (c.empresa !== t.empresa) return `A conta ${c.apelido} é da ${c.empresa}; o título é da ${t.empresa}. Escolha uma conta da ${t.empresa}.`;
  return '';
}
/** O dia que a janela sugere: o vencimento, ou hoje se ele já passou. */
export const diaSugeridoParaProgramar = (t: Titulo, hoje: string): string => (t.vencimento >= hoje ? t.vencimento : hoje);

/** As mesmas recusas do banco ao programar (CP050 a CP056), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaProgramacao(t: Titulo, diaDoPagamento: string, contaId: string, contas: readonly ContaParaPagar[], hoje: string): string {
  const m = motivoQueNaoPrograma(t);
  if (m) return m;
  if (!diaExiste(diaDoPagamento) || diaDoPagamento < hoje || diaDoPagamento > somarDias(hoje, MAXIMO_DE_DIAS_A_FRENTE)) return 'Informe o dia do pagamento, de hoje em diante.';
  return erroDaConta(t, contaId, contas);
}

export type BaixaDigitada = { pago_em: string; conta_id: string; juros: string; multa: string; desconto: string };   // valores: o texto canônico do CampoMoeda ("12.5", "" = zero)
/** Centavos de um valor que pode ficar vazio (vazio = zero). Nulo = não é número de zero em diante com até dois centavos. */
export function centavosOuZero(v: string): number | null {
  const s = String(v ?? '').trim();
  if (!s) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}
/** O valor pago = valor do título + juros + multa − desconto (pagamento em parte não existe: divide-se o título antes). Nulo = algum campo inválido. */
export function valorPagoEmCentavos(t: Pick<Titulo, 'valor'>, b: Pick<BaixaDigitada, 'juros' | 'multa' | 'desconto'>): number | null {
  const j = centavosOuZero(b.juros), m = centavosOuZero(b.multa), d = centavosOuZero(b.desconto);
  if (j == null || m == null || d == null) return null;
  return centavos(t.valor) + j + m - d;
}
export const MAXIMO_DO_COMPROVANTE_MB = 20;
export function erroDoComprovante(arquivo: { name: string; size: number; type: string } | null): string {
  if (!arquivo) return 'Anexe o comprovante do pagamento.';
  if (arquivo.size > MAXIMO_DO_COMPROVANTE_MB * 1024 * 1024) return `O comprovante passa de ${MAXIMO_DO_COMPROVANTE_MB} MB.`;
  if (!/^(application\/pdf|image\/(png|jpe?g|webp))$/i.test(arquivo.type || '') && !/\.(pdf|png|jpe?g|webp)$/i.test(arquivo.name || '')) return 'O comprovante tem de ser PDF ou imagem (PNG, JPG, WEBP).';
  return '';
}
/** As mesmas recusas do banco ao dar baixa (CP080 a CP086), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaBaixa(t: Titulo, b: BaixaDigitada, contas: readonly ContaParaPagar[], arquivo: { name: string; size: number; type: string } | null, hoje: string, temDoCartao = false): string {
  if (t.situacao !== 'aberto') return 'Só se dá baixa em título aberto.';
  if (!t.aprovado_em) return 'Este título ainda não foi aprovado: só se paga título aprovado.';
  if (t.travado) return 'O pagamento está travado pela diferença da nota com o pedido: peça a liberação.';
  if (!diaExiste(b.pago_em) || b.pago_em < '2020-01-01' || b.pago_em > hoje) return 'Informe o dia em que o pagamento foi feito (até hoje).';
  const ec = erroDaConta(t, b.conta_id, contas);
  if (ec) return ec;
  const v = valorPagoEmCentavos(t, b);
  if (v == null) return 'Juros, multa e desconto: zero ou mais, com até dois centavos.';
  if (v <= 0) return 'O desconto não pode deixar o valor pago em zero ou menos.';
  return !arquivo && temDoCartao ? '' : erroDoComprovante(arquivo);
}

// ═══ O comprovante que já está no cartão do pagamento de terceiro (15/12/2026, pedido do Financeiro) ═══════
// Quem paga anexa o comprovante no cartão; a baixa e o "já pago" do título o trazem preenchido (a tela copia o arquivo para a pasta do título).
/** O pedido de pagamento de terceiro que gerou o título (nulo nas outras origens). */
export function idDoPagamentoDoTitulo(t: Pick<Titulo, 'origem' | 'chave' | 'pedido_terceiro'>): string | null {
  if (t.origem !== 'terceiro') return null;
  return t.pedido_terceiro?.id || (t.chave.startsWith('terceiro:') ? t.chave.slice('terceiro:'.length) : null) || null;
}
export type ComprovanteDoCartao = { id: string; nome: string; valor: string };
/** Os arquivos do cartão que servem de comprovante: os anexados como "comprovante", em PDF ou imagem, o mais novo primeiro. */
export function comprovantesDoCartao(anexos: readonly { id: string; tipo: string; nome: string; url: string; criado_em: string }[]): ComprovanteDoCartao[] {
  return anexos.filter(a => a.tipo === 'comprovante' && /\.(pdf|png|jpe?g|webp)$/i.test(a.nome))
    .slice().sort((a, b) => b.criado_em.localeCompare(a.criado_em))
    .map(a => ({ id: a.id, nome: a.nome, valor: a.url }));
}
/** A escolha da pessoa: não mexeu = o mais novo do cartão; '' = outro arquivo; senão o que ela apontou (se sumiu do cartão, volta ao mais novo). */
export function comprovanteEscolhido(opcoes: readonly ComprovanteDoCartao[], escolha: string | undefined): ComprovanteDoCartao | null {
  if (escolha === '') return null;
  return opcoes.find(o => o.id === escolha) ?? opcoes[0] ?? null;
}

// ═══ Dar baixa em vários títulos de uma vez (15/12/2026, pedido do Financeiro) ═══════════════
// Os mesmos títulos que se paga um a um (aprovados e não travados): um dia de pagamento, uma conta por empresa, e cada título com o comprovante do seu cartão ou o arquivo
// escolhido. O banco dá baixa em todos ou em nenhum (CP180, CP181 e as recusas da baixa individual).
export const MAXIMO_POR_BAIXA = 50;
export type LinhaDaBaixa = { juros: string; multa: string; desconto: string };   // valores: o texto canônico do CampoMoeda ("" = zero)
export const LINHA_DA_BAIXA_VAZIA: LinhaDaBaixa = { juros: '', multa: '', desconto: '' };
export type BaixaEmLoteDigitada = {
  titulos: Titulo[]; linhas: Record<string, LinhaDaBaixa>; pago_em: string; contaPorEmpresa: Record<string, string>;
  comCartao: Record<string, boolean>; arquivo: { name: string; size: number; type: string } | null;
};
/** A conta que a janela sugere: a programada, quando todos os títulos da empresa estão na mesma. */
export function contaDaBaixaEmLote(titulos: readonly Titulo[], empresa: string): string {
  const contas = [...new Set(titulos.filter(t => t.empresa === empresa).map(t => t.programado_conta_id || ''))];
  return contas.length === 1 ? contas[0] : '';
}
/** A primeira coisa que falta para dar baixa (vazio = pode mandar). */
export function erroDaBaixaEmLote(b: BaixaEmLoteDigitada, contas: readonly ContaParaPagar[], hoje: string): string {
  if (!b.titulos.length) return 'Nenhum título para dar baixa.';
  if (b.titulos.length > MAXIMO_POR_BAIXA) return `Dê baixa em até ${MAXIMO_POR_BAIXA} títulos de uma vez.`;
  for (const t of b.titulos) {
    const l = b.linhas[t.id] ?? LINHA_DA_BAIXA_VAZIA;
    const doCartao = !!b.comCartao[t.id];
    const e = erroDaBaixa(t, { pago_em: b.pago_em, conta_id: b.contaPorEmpresa[t.empresa] ?? '', ...l }, contas, doCartao ? null : b.arquivo, hoje, doCartao);
    if (e) return `${t.numero}: ${e}`;
  }
  return '';
}

// ═══ Registrar como já pago fora do sistema (14/12/2026) ═══════════════════════════════════
// Para o que foi pago enquanto o contas a pagar não estava em uso: vai direto a "Pago", sem programar nem aprovar. Usa quem aprova (o Admin e, até a alçada por título,
// o gerente), até a data que o banco diz (31/01/2027); o comprovante é opcional. As mesmas recusas do banco (CP160 a CP174), ditas antes de mandar.
export const MAXIMO_POR_REGISTRO = 200;
/** O atalho ainda vale para esta pessoa hoje? (Sem a data do banco, não se oferece.) */
export const atalhoDoJaPagoValendo = (p: PoderNasContas | null | undefined, hoje: string): boolean => ehGerenteOuAdmin(p) && !!p!.pagos_fora_ate && hoje <= p!.pagos_fora_ate;
/** Por que este título não se registra como já pago (vazio = registra). */
export function motivoQueNaoRegistraPago(t: Titulo, p: PoderNasContas | null | undefined, hoje: string): string {
  if (!ehGerenteOuAdmin(p)) return 'Registrar como já pago é de quem aprova.';
  if (!atalhoDoJaPagoValendo(p, hoje)) return 'O registro do que foi pago fora do sistema não vale mais: programe, aprove e dê a baixa.';
  if (t.situacao !== 'aberto') return 'O título não está aberto.';
  if (t.programado_para) return 'Está programado: dê a baixa normal ou tire da programação.';
  if (t.antes_do_inicio) return `Vence antes de ${dataBR(INICIO_DAS_CONTAS)} (quem pagava era o Focco): não se registra por aqui.`;
  if (t.valor_a_confirmar) return 'Confirme o valor da conta antes.';
  if (t.travado) return 'Travado pela diferença da nota com o pedido: libere antes de registrar.';
  const teto = p!.limite;
  if (!p!.admin && (teto == null || t.valor > teto)) return `Passa da sua alçada (até ${teto == null ? '—' : formatarReais(centavos(teto))}): só o Admin registra.`;
  return '';
}
export const podeRegistrarPago = (t: Titulo, p: PoderNasContas | null | undefined, hoje: string): boolean => !motivoQueNaoRegistraPago(t, p, hoje);
/** O dia que a janela sugere: o vencimento, se já passou ou é hoje. O que ainda não venceu vem VAZIO de propósito: quem pagou antes tem de dizer o dia. */
export const diaSugeridoDoJaPago = (t: Pick<Titulo, 'vencimento'>, hoje: string): string => (t.vencimento <= hoje ? t.vencimento : '');
/** O que o banco grava no "pago fora" sem observação (o campo preenchido é a própria marca): a tela não o mostra como observação. */
export const SEM_OBSERVACAO = 'Sem observação';
export const observacaoDoPagoFora = (t: Pick<Titulo, 'pago_fora'>): string => (t.pago_fora && t.pago_fora !== SEM_OBSERVACAO ? t.pago_fora : '');
export type LinhaJaPaga = { pago_em: string; juros: string; desconto: string };   // valores: o texto canônico do CampoMoeda ("" = zero)
/** O valor pago da linha = título + juros e multa − desconto. Nulo = algum campo inválido. */
export const valorDaLinhaJaPaga = (t: Pick<Titulo, 'valor'>, l: Pick<LinhaJaPaga, 'juros' | 'desconto'>): number | null => valorPagoEmCentavos(t, { juros: l.juros, multa: '', desconto: l.desconto });
export type RegistroDigitado = {
  titulos: Titulo[]; linhas: Record<string, LinhaJaPaga>; contaPorEmpresa: Record<string, string>; motivo: string; arquivo: { name: string; size: number; type: string } | null;
};
/** A primeira coisa que falta para registrar (vazio = pode mandar). */
export function erroDoRegistro(r: RegistroDigitado, contas: readonly ContaParaPagar[], p: PoderNasContas | null | undefined, hoje: string): string {
  if (!r.titulos.length) return 'Nenhum título para registrar.';
  if (r.titulos.length > MAXIMO_POR_REGISTRO) return `Registre até ${MAXIMO_POR_REGISTRO} títulos de uma vez.`;
  for (const t of r.titulos) {
    const m = motivoQueNaoRegistraPago(t, p, hoje);
    if (m) return `${t.numero}: ${m}`;
    const ec = erroDaConta(t, r.contaPorEmpresa[t.empresa] ?? '', contas);
    if (ec) return `${t.numero}: ${ec}`;
    const l = r.linhas[t.id];
    if (!l || !diaExiste(l.pago_em) || l.pago_em < '2020-01-01' || l.pago_em > hoje) return `${t.numero}: informe o dia em que o pagamento foi feito (até hoje).`;
    const v = valorDaLinhaJaPaga(t, l);
    if (v == null) return `${t.numero}: juros, multa e desconto são zero ou mais, com até dois centavos.`;
    if (v <= 0) return `${t.numero}: o desconto não pode deixar o valor pago em zero ou menos.`;
  }
  // 15/12/2026: a observação é opcional (pedido do Financeiro: só quando há ressalva); o banco grava o texto fixo quando ela vem vazia
  return r.arquivo ? erroDoComprovante(r.arquivo) : '';
}

/** O que foi marcado para aprovar ou programar: quantos e quanto. */
export const somaDosTitulos = (ts: readonly Titulo[]): Soma => ts.reduce((s, t) => ({ qtd: s.qtd + 1, centavos: s.centavos + centavos(t.valor) }), { qtd: 0, centavos: 0 });

// ── A alçada (só o Admin muda; o histórico é a própria tabela) ──
export type LinhaDaAlcada = { id: number; valor_limite: number; perfis: string[]; motivo: string; definida_em: string; definida_por: string | null };
export type AlcadaLida = { pode_mudar: boolean; historico: LinhaDaAlcada[] };
export function lerAlcada(b: unknown): AlcadaLida | null {
  if (!ehObjeto(b) || !Array.isArray(b.historico)) return null;
  const historico: LinhaDaAlcada[] = [];
  for (const h of b.historico) {
    if (!ehObjeto(h)) return null;
    const id = numero(h.id), v = numero(h.valor_limite);
    if (id == null || v == null) return null;
    historico.push({ id, valor_limite: v, perfis: Array.isArray(h.perfis) ? h.perfis.map(String) : [], motivo: String(h.motivo ?? ''), definida_em: String(h.definida_em ?? ''), definida_por: texto(h.definida_por) });
  }
  return { pode_mudar: b.pode_mudar === true, historico };
}
export const perfisDoTexto = (s: string): string[] => [...new Set(String(s ?? '').split(/[,;]/).map(x => x.trim()).filter(Boolean))];
/** As mesmas recusas do banco (CA002 a CA004). Vazio = pode mandar. */
export function erroDaAlcada(valorCanonico: string, perfisTexto: string, motivo: string): string {
  if (centavosOuZero(valorCanonico) == null || !String(valorCanonico ?? '').trim()) return 'Informe o valor da alçada (zero ou mais, com até dois centavos).';
  if (!perfisDoTexto(perfisTexto).length) return 'Escolha ao menos um perfil que aprova até esse valor.';
  return erroDoMotivo(motivo, 'mudar a alçada');
}

/** P5: outra conta viva do mesmo prestador, quando uma das duas é de nota de serviço (o mesmo serviço pode ter entrado por dois caminhos). Só aviso: quem decide é o Financeiro. */
export function outrasContasDoServico(t: Pick<Titulo, 'id' | 'origem' | 'credor_doc' | 'situacao' | 'vencimento' | 'pago_em'>, todos: Titulo[]): Titulo[] {
  const doc = (t.credor_doc || '').replace(/\D/g, '');
  if (!doc || t.situacao === 'cancelado') return [];
  const outroCaminho = (o: OrigemDoTitulo) => o === 'avulso' || o === 'conta_fixa' || o === 'terceiro' || o === 'carga_focco';
  if (t.origem !== 'nfse' && !outroCaminho(t.origem)) return [];
  const dia = t.pago_em || t.vencimento;
  return todos.filter(o => o.id !== t.id && o.situacao !== 'cancelado' && (o.credor_doc || '').replace(/\D/g, '') === doc
    && (t.origem === 'nfse' ? outroCaminho(o.origem) : o.origem === 'nfse') && Math.abs(diasEntre(dia, o.pago_em || o.vencimento)) <= 60);
}
