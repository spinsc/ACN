// Leitura e gravação das contas a pagar (P1 e P2, 10/12/2026; regras em ContasAPagar.ts, banco em supabase/sql/financeiro_titulos_p1.sql e _p2.sql).
// P2: programar, desprogramar, desaprovar, liberar a trava, dar baixa e estornar passam pela mesma função; aprovar é em lote (`financeiro_titulos_aprovar`, tudo ou nada);
// o comprovante sobe ANTES da baixa para a pasta privada contas-a-pagar/<título>/ (se a baixa for recusada, o arquivo fica solto no armazenamento, sem ligação).
// A ÚNICA porta de gravação das pessoas é a função `financeiro_titulo_gravar` (vencimento, dividir, cancelar, reabrir: tudo ou nada, confere o carimbo); os títulos nascem e se cancelam
// sozinhos pelas notas (gatilhos do banco). Leitura recusada devolve `erro`, nunca "nenhum título".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { erroDoComprovante, lerAlcada, lerTitulos, traduzirErroDoTitulo, type AlcadaLida, type ComprovanteDoCartao, type ContaParaPagar, type ParcelaDigitada, type Titulo, type TitulosLidos } from './ContasAPagar';
import { lerFila, traduzirErroDaNota, type FilaLida, type NotaNaFila } from './NotasDeServicoAPagar';
import { lerAnexosDosPagamentos } from './PagamentosTerceirosDados';
import { lerArquivoComoFile } from './ArquivoBaixar';
import type { AnexoDePagamento } from './PagamentosTerceiros';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { lerContasBancarias } from './ContasBancariasDados';
import { lerPrevisoes, traduzirErroDaPrevisao, type Previsao, type PrevisoesLidas } from './PrevisaoDePagamento';
import type { UsuarioLogado } from './UsuarioLogado';
import { lerComprasNoCartao } from './CartoesDados';
import { tirarAsDoCartao } from './CartoesRegras';

export type LeituraDosTitulos = { lidos: TitulosLidos | null; erro: string };

/** Todos os títulos (ou só os pedidos, com o histórico e a nota). Quem não é do Financeiro com "Ver valores" recebe a lista vazia do banco: a tela nem a pede. */
export async function lerTitulosDoBanco(ids?: string[]): Promise<LeituraDosTitulos> {
  const { data, error } = await supabase.rpc('financeiro_titulos_ler', ids?.length ? { p_ids: ids } : {});
  if (error) return { lidos: null, erro: explicarErroDoBanco(error) };
  const lidos = lerTitulos(data);
  return lidos ? { lidos, erro: '' } : { lidos: null, erro: 'O banco não respondeu o que era esperado.' };
}

/** Quantos títulos abertos, dentro do período, já venceram (o número da aba). Nulo = não deu para contar (a aba fica sem número, nunca com zero). */
export async function contarVencidos(hoje: string): Promise<number | null> {
  const { count, error } = await supabase.from('financeiro_titulos').select('id', { count: 'exact', head: true })
    .eq('situacao', 'aberto').eq('antes_do_inicio', false).lt('vencimento', hoje);
  return error ? null : count ?? null;
}

export type ResultadoDoTitulo = { ok: true; numeros: string[]; comprasPagas: string[] } | { ok: false; erro: string; reler: boolean };

export type PedidoDoTitulo =
  | { acao: 'vencimento'; vencimento: string; motivo: string }
  | { acao: 'dividir'; parcelas: ParcelaDigitada[]; motivo: string }
  | { acao: 'cancelar'; motivo: string }
  | { acao: 'reabrir'; motivo: string }
  | { acao: 'programar'; programado_para: string; conta_id: string }
  | { acao: 'desprogramar'; motivo: string }
  | { acao: 'desaprovar'; motivo: string }
  | { acao: 'liberar'; motivo: string }
  | { acao: 'pagar'; pago_em: string; conta_id: string; juros: string; multa: string; desconto: string; valor_pago: string; comprovante: string; comprovante_nome: string }
  | { acao: 'estornar'; motivo: string };
type Pedido = PedidoDoTitulo;

export async function gravarTitulo(t: Titulo, pedido: Pedido, usuario: UsuarioLogado): Promise<ResultadoDoTitulo> {
  const p = { ...pedido, id: t.id, atualizado_em: t.atualizado_em, ...(pedido.acao === 'dividir' ? { parcelas: pedido.parcelas.map(x => ({ vencimento: x.vencimento, valor: x.valor })) } : {}) };
  const { data, error } = await supabase.rpc('financeiro_titulo_gravar', { p: JSON.parse(JSON.stringify(p)) });
  if (error) { const tr = traduzirErroDoTitulo(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; numeros?: unknown; compras_pagas?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo para conferir.', reler: true };
  const numeros = Array.isArray(d.numeros) ? d.numeros.map(String) : [];
  const comprasPagas = Array.isArray((d as { compras_pagas?: unknown }).compras_pagas) ? ((d as { compras_pagas: unknown[] }).compras_pagas).map(String).filter(Boolean) : [];
  logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: t.id, changeType: 'UPDATE', user: usuario,
    oldRow: { numero: t.numero, vencimento: t.vencimento, situacao: t.situacao }, newRow: { numero: t.numero, ...pedido, ...(numeros.length ? { novos: numeros } : {}) } });
  return { ok: true, numeros, comprasPagas };
}

export type ResultadoDaConferencia = { ok: true; notas: number; ctes: number; viagens: number; servicos: number; criados: number; cancelados: number; reabertos: number } | { ok: false; erro: string };

/** Refaz o acerto de todas as notas guardadas (o botão "Conferir com as notas"): cria o que faltou, cancela o que a nota não justifica mais e reabre o que voltou a valer. */
export async function conferirComAsNotas(): Promise<ResultadoDaConferencia> {
  const { data, error } = await supabase.rpc('financeiro_titulos_refazer', {});
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const d = data as Record<string, unknown> | null;
  const n = (k: string) => Number(d?.[k] ?? NaN);
  if (!d || [n('notas'), n('criados'), n('cancelados'), n('reabertos')].some(x => !Number.isFinite(x))) return { ok: false, erro: 'O banco não respondeu o que era esperado.' };
  // P4: os conhecimentos de frete e as viagens com título também passam pelo acerto (o banco de antes da P4 não manda esses dois: vira zero)
  const ou0 = (k: string) => (Number.isFinite(n(k)) ? n(k) : 0);
  return { ok: true, notas: n('notas'), ctes: ou0('ctes'), viagens: ou0('viagens'), servicos: ou0('servicos'), criados: n('criados'), cancelados: n('cancelados'), reabertos: n('reabertos') };
}

// ═══ P2 ════════════════════════════════════════════════════════════════════════════════════
export type ResultadoDaAprovacao = { ok: true; aprovados: number; total: number } | { ok: false; erro: string; reler: boolean };

/** Aprova os títulos marcados, de uma vez (o banco aprova todos ou nenhum e diz qual barrou). */
export async function aprovarTitulos(ts: Titulo[], usuario: UsuarioLogado): Promise<ResultadoDaAprovacao> {
  const itens = ts.map(t => ({ id: t.id, atualizado_em: t.atualizado_em }));
  const { data, error } = await supabase.rpc('financeiro_titulos_aprovar', { p: JSON.parse(JSON.stringify({ itens })) });
  if (error) { const tr = traduzirErroDoTitulo(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; aprovados?: unknown; total?: unknown } | null;
  const n = Number(d?.aprovados), total = Number(d?.total);
  if (!d || d.ok !== true || !Number.isFinite(n)) return { ok: false, erro: 'O banco não confirmou a aprovação. Leia de novo para conferir.', reler: true };
  for (const t of ts) {
    logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: t.id, changeType: 'UPDATE', user: usuario,
      oldRow: { numero: t.numero, aprovado_em: null }, newRow: { numero: t.numero, acao: 'aprovar' } });
  }
  return { ok: true, aprovados: n, total: Number.isFinite(total) ? total : 0 };
}

/** Sobe o comprovante para a pasta privada do título. Devolve o valor que vai ao banco ("privado:contas-a-pagar/<título>/…") ou o erro em português. */
export async function enviarComprovante(t: Titulo, arquivo: File): Promise<{ valor: string | null; erro: string }> {
  const caminho = `contas-a-pagar/${t.id}/${Date.now()}-${nomeSeguroDeArquivo(arquivo.name)}`;
  const r = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
  if (r.erro || !r.valor) return { valor: null, erro: `Não foi possível enviar o comprovante: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { valor: r.valor, erro: '' };
}

// ═══ Registrar como já pago fora do sistema (14/12/2026; supabase/sql/financeiro_titulos_pagos_fora.sql) ═══
/** Um comprovante para o lote inteiro (opcional). Sobe antes; se o registro for recusado, o arquivo fica solto no armazenamento, sem ligação. */
export async function enviarComprovanteDoLote(arquivo: File): Promise<{ valor: string | null; erro: string }> {
  const caminho = `contas-a-pagar/pagos-fora/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${nomeSeguroDeArquivo(arquivo.name)}`;
  const r = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
  if (r.erro || !r.valor) return { valor: null, erro: `Não foi possível enviar o comprovante: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { valor: r.valor, erro: '' };
}

export type ArquivoEnviado = { valor: string; nome: string };
export type ItemJaPago = { titulo: Titulo; conta_id: string; pago_em: string; juros: string; desconto: string; valor_pago: string; comprovante?: ArquivoEnviado | null };
export type ResultadoDoRegistro = { ok: true; registrados: number; comprasPagas: string[] } | { ok: false; erro: string; reler: boolean };

/** Registra os títulos como já pagos, de uma vez (o banco registra todos ou nenhum e diz qual barrou). */
export async function registrarJaPagos(itens: ItemJaPago[], motivo: string, comprovante: ArquivoEnviado | null, usuario: UsuarioLogado): Promise<ResultadoDoRegistro> {
  const p = {
    motivo, comprovante: comprovante?.valor ?? '', comprovante_nome: comprovante?.nome ?? '',
    // o comprovante da linha (o do cartão do pagamento de terceiro) vale sobre o do lote
    itens: itens.map(i => ({ id: i.titulo.id, atualizado_em: i.titulo.atualizado_em, conta_id: i.conta_id, pago_em: i.pago_em, juros: i.juros, desconto: i.desconto, valor_pago: i.valor_pago,
      ...(i.comprovante ? { comprovante: i.comprovante.valor, comprovante_nome: i.comprovante.nome } : {}) })),
  };
  const { data, error } = await supabase.rpc('financeiro_titulos_registrar_pagos', { p: JSON.parse(JSON.stringify(p)) });
  if (error) { const tr = traduzirErroDoTitulo(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; registrados?: unknown; compras_pagas?: unknown } | null;
  const n = Number(d?.registrados);
  if (!d || d.ok !== true || !Number.isFinite(n)) return { ok: false, erro: 'O banco não confirmou o registro. Leia de novo para conferir.', reler: true };
  for (const i of itens) {
    logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: i.titulo.id, changeType: 'UPDATE', user: usuario,
      oldRow: { numero: i.titulo.numero, situacao: i.titulo.situacao }, newRow: { numero: i.titulo.numero, acao: 'registrar como já pago', pago_em: i.pago_em, valor_pago: i.valor_pago, motivo } });
  }
  return { ok: true, registrados: n, comprasPagas: Array.isArray(d.compras_pagas) ? d.compras_pagas.map(String).filter(Boolean) : [] };
}

// ═══ O comprovante do cartão e a baixa em lote (15/12/2026; supabase/sql/financeiro_titulos_baixa_em_lote.sql) ═══
/** Os arquivos dos pedidos de terceiro dos títulos, por pedido. Leitura recusada devolve `erro`, nunca "sem arquivos". */
export async function lerArquivosDosPedidos(pagamentoIds: string[]): Promise<{ porPagamento: Record<string, AnexoDePagamento[]>; erro: string }> {
  const r = await lerAnexosDosPagamentos(pagamentoIds);
  const porPagamento: Record<string, AnexoDePagamento[]> = {};
  for (const a of r.anexos) (porPagamento[a.pagamento_id] ??= []).push(a);
  return { porPagamento, erro: r.erro || '' };
}

/** Copia o comprovante do cartão para a pasta da baixa (a do título) ou a do "já pago" (título nulo). A trava do banco só aceita arquivo dessas pastas. */
export async function copiarComprovanteDoCartao(c: ComprovanteDoCartao, titulo: Titulo | null): Promise<{ valor: string | null; erro: string }> {
  const arquivo = await lerArquivoComoFile(c.valor, c.nome);
  if (!arquivo) return { valor: null, erro: `Não foi possível ler "${c.nome}" do pagamento de terceiro. Escolha "Outro arquivo" e anexe à mão.` };
  const e = erroDoComprovante(arquivo);
  if (e) return { valor: null, erro: `"${c.nome}" do pagamento de terceiro não serve: ${e}` };
  return titulo ? enviarComprovante(titulo, arquivo) : enviarComprovanteDoLote(arquivo);
}

export type ItemDaBaixa = { titulo: Titulo; conta_id: string; pago_em: string; juros: string; multa: string; desconto: string; valor_pago: string; comprovante: ArquivoEnviado };
export type ResultadoDaBaixaEmLote = { ok: true; pagos: number; comprasPagas: string[] } | { ok: false; erro: string; reler: boolean };

/** Dá baixa em vários títulos de uma vez (o banco paga todos ou nenhum e diz qual barrou). */
export async function pagarEmLote(itens: ItemDaBaixa[], usuario: UsuarioLogado): Promise<ResultadoDaBaixaEmLote> {
  const p = { itens: itens.map(i => ({ id: i.titulo.id, atualizado_em: i.titulo.atualizado_em, conta_id: i.conta_id, pago_em: i.pago_em, juros: i.juros, multa: i.multa, desconto: i.desconto,
    valor_pago: i.valor_pago, comprovante: i.comprovante.valor, comprovante_nome: i.comprovante.nome })) };
  const { data, error } = await supabase.rpc('financeiro_titulos_pagar_lote', { p: JSON.parse(JSON.stringify(p)) });
  if (error) { const tr = traduzirErroDoTitulo(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; pagos?: unknown; compras_pagas?: unknown } | null;
  const n = Number(d?.pagos);
  if (!d || d.ok !== true || !Number.isFinite(n)) return { ok: false, erro: 'O banco não confirmou a baixa. Leia de novo para conferir.', reler: true };
  for (const i of itens) {
    logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: i.titulo.id, changeType: 'UPDATE', user: usuario,
      oldRow: { numero: i.titulo.numero, situacao: i.titulo.situacao }, newRow: { numero: i.titulo.numero, acao: 'pagar (em lote)', pago_em: i.pago_em, valor_pago: i.valor_pago, comprovante_nome: i.comprovante.nome } });
  }
  return { ok: true, pagos: n, comprasPagas: Array.isArray(d.compras_pagas) ? [...new Set(d.compras_pagas.map(String).filter(Boolean))] : [] };
}

/** As contas bancárias para programar e pagar (as do cadastro da Conciliação). Leitura recusada devolve `erro`, nunca "nenhuma conta". */
export async function lerContasParaPagar(): Promise<{ contas: ContaParaPagar[]; erro: string }> {
  const r = await lerContasBancarias();
  if (r.erro) return { contas: [], erro: r.erro };
  return { contas: r.contas.map(c => ({ id: c.id, empresa: c.empresa, apelido: c.apelido, ativo: c.ativo })), erro: '' };
}

/** A alçada da aprovação e o histórico das mudanças. */
export async function lerAlcadaDoBanco(): Promise<{ alcada: AlcadaLida | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_alcada_ler', {});
  if (error) return { alcada: null, erro: explicarErroDoBanco(error) };
  const a = lerAlcada(data);
  return a ? { alcada: a, erro: '' } : { alcada: null, erro: 'O banco não respondeu o que era esperado.' };
}

/** Muda a alçada (só o Admin; com motivo; `ultimo_id` é a linha que a janela leu: se outra pessoa mudou antes, o banco recusa). */
export async function gravarAlcada(p: { valor_limite: string; perfis: string[]; motivo: string; ultimo_id: number | null }, usuario: UsuarioLogado): Promise<{ ok: boolean; erro: string; reler: boolean }> {
  const { data, error } = await supabase.rpc('financeiro_alcada_gravar', { p: JSON.parse(JSON.stringify(p)) });
  if (error) return { ok: false, erro: error.message || explicarErroDoBanco(error), reler: error.code === 'CA005' };
  if (!(data as { ok?: unknown } | null)?.ok) return { ok: false, erro: 'O banco não confirmou a mudança. Leia de novo para conferir.', reler: true };
  logChange({ module: 'financeiro', entityType: 'financeiro_alcadas_pagamento', entityId: String((data as { id?: unknown }).id ?? ''), changeType: 'INSERT', user: usuario,
    oldRow: null, newRow: { valor_limite: p.valor_limite, perfis: p.perfis, motivo: p.motivo } });
  return { ok: true, erro: '', reler: false };
}

// ═══ P3a: a previsão pelos pedidos de compra sem nota ═══════════════════════════════════════
export type LeituraDasPrevisoes = { lidas: PrevisoesLidas | null; erro: string; noCartao?: number; avisoDoCartao?: string };

/** As previsões (uma por fornecedor de cada pedido sem nota ligada). Leitura recusada devolve `erro`, nunca "nenhuma previsão". */
export async function lerPrevisoesDoBanco(): Promise<LeituraDasPrevisoes> {
  const { data, error } = await supabase.rpc('financeiro_previsoes_ler', {});
  if (error) return { lidas: null, erro: explicarErroDoBanco(error) };
  const lidas = lerPrevisoes(data);
  if (!lidas) return { lidas: null, erro: 'O banco não respondeu o que era esperado.' };
  // cartões (16/12/2026): o pedido pago no cartão está na fatura, não se prevê de novo; leitura que falha avisa e não tira nada
  const c = await lerComprasNoCartao(lidas.previsoes.map(p => p.pedido_id));
  if (c.erro) return { lidas, erro: '', avisoDoCartao: c.erro };
  const r = tirarAsDoCartao(lidas.previsoes, c.pagos);
  return { lidas: { ...lidas, previsoes: r.ficam }, erro: '', noCartao: r.saem };
}

export type ResultadoDaDispensa = { ok: true } | { ok: false; erro: string; reler: boolean };

/** Dispensa a previsão de um fornecedor de um pedido (com motivo) ou desfaz a dispensa ("Voltar a prever"). Só pela função do banco. */
export async function dispensarPrevisao(p: Previsao, motivo: string, usuario: UsuarioLogado): Promise<ResultadoDaDispensa> {
  const voltar = !!p.dispensa;
  const corpo = voltar ? { acao: 'voltar', id: p.dispensa!.id, motivo } : { acao: 'dispensar', pedido_id: p.pedido_id, cotacao_id: p.cotacao_id, motivo };
  const { data, error } = await supabase.rpc('financeiro_previsao_dispensar', { p: corpo });
  if (error) { const tr = traduzirErroDaPrevisao(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  if (!(data as { ok?: unknown } | null)?.ok) return { ok: false, erro: 'O banco não confirmou. Leia a lista de novo para conferir.', reler: true };
  logChange({ module: 'financeiro', entityType: 'financeiro_previsoes_dispensas', entityId: String((data as { id?: unknown }).id ?? ''), changeType: voltar ? 'UPDATE' : 'INSERT', user: usuario,
    oldRow: voltar ? { pedido: p.numero_pedido, fornecedor: p.fornecedor, dispensa: p.dispensa!.motivo } : null,
    newRow: { pedido: p.numero_pedido, fornecedor: p.fornecedor, acao: voltar ? 'voltar a prever' : 'dispensar', motivo } });
  return { ok: true };
}

// ═══ P5: a fila das notas de serviço que esperam o Financeiro (24/12/2026) ═══════════════════════
export type LeituraDaFila = { lida: FilaLida | null; erro: string; ausente?: boolean };

/** A fila. `ausente` = o banco ainda não tem a novidade (a tela nem mostra a visão); leitura recusada devolve `erro`, nunca "fila vazia". */
export async function lerFilaDeServicos(): Promise<LeituraDaFila> {
  const { data, error } = await supabase.rpc('financeiro_notas_servico_ler', {});
  if (error) return error.code === 'PGRST202' || error.code === '42883' ? { lida: null, erro: '', ausente: true } : { lida: null, erro: explicarErroDoBanco(error) };
  const lida = lerFila(data);
  return lida ? { lida, erro: '' } : { lida: null, erro: 'O banco não respondeu o que era esperado.' };
}

export type PedidoDaNota = { acao: 'ligar'; titulo_id: string } | { acao: 'criar' } | { acao: 'dispensar'; motivo: string } | { acao: 'voltar'; motivo: string };
export type ResultadoDaNota = { ok: true; numero: string | null } | { ok: false; erro: string; reler: boolean };

/** Ligar a nota a uma conta, criar o título, dispensar ou desfazer. Só pela função do banco, que confere a situação que a tela viu. */
export async function gravarNotaDeServico(n: NotaNaFila, pedido: PedidoDaNota, usuario: UsuarioLogado): Promise<ResultadoDaNota> {
  const { data, error } = await supabase.rpc('financeiro_nota_servico_gravar', { p: { ...pedido, chave: n.chave, situacao: n.situacao } });
  if (error) { const tr = traduzirErroDaNota(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; numero?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou. Leia a fila de novo para conferir.', reler: true };
  const num = typeof d.numero === 'string' ? d.numero : null;
  logChange({ module: 'financeiro', entityType: 'financeiro_notas_servico', entityId: n.chave, changeType: 'UPDATE', user: usuario,
    oldRow: { nota: n.numero, prestador: n.prestador_nome, situacao: n.situacao }, newRow: { nota: n.numero, prestador: n.prestador_nome, acao: pedido.acao, conta: num } });
  return { ok: true, numero: num };
}
