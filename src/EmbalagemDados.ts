// O que a embalagem grava FORA da OP (plano do Almoxarifado, 6.7, 17/12/2026): o recado no andamento e o aviso a quem acompanha, o pedido de frete para a Logística
// (com a ligação dele à remessa e o "Tentar de novo") e o registro do endereço ajustado. Antes eram trechos dentro de AlmoxarifadoTab.tsx, o pedido de frete repetido
// nos dois caminhos; as gravações, a ordem delas e as frases são as mesmas. Nada aqui mexe na tela: o que não deu certo volta como frase e a tela decide como mostrar.
import { bancoAlmoxarifado as supabase } from './banco';
import { registrarMovimentoDaOp } from './AlmoxarifadoHistorico';
import { explicarErroDoBanco } from './ErroDoBanco';
import { avisarLogisticaDoFrete } from './FreteNovoAvisoDados';
import { notificarEnvolvidosOp } from './NotificarEnvolvidos';
import { eventoDoEnderecoAjustado, type FormDaEmbalagem, type PedidoDeFreteMontado } from './PlanoDaEmbalagem';
import type { FretePorAbrir } from './AlmoxarifadoSeguro';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** Quem está gravando: a pessoa e a tela (Almoxarifado ou Telecom). */
export type QuemGrava = { setor: string; usuario: UsuarioLogado };

// ── O recado ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** O recado no andamento da OP (o vendedor lê aqui). Devolve '' ou o aviso a mostrar: o erro não pode ser engolido, senão a tela diz que o recado foi dado. */
export async function gravarRecadoDaOp(op: { opl: string }, texto: string, { setor, usuario }: QuemGrava): Promise<string> {
  const { error } = await supabase.from('op_acompanhamentos').insert({
    referencia_id: op.opl, referencia_tipo: 'op', referencia_desc: `OP ${op.opl}`, setor, texto,
    usuario_id: String(usuario?.id || ''), usuario_nome: usuario?.nome || 'Sistema', criado_em: new Date().toISOString(),
  });
  return error ? `O recado ao andamento da OP ${op.opl} não foi gravado (${explicarErroDoBanco(error)}); avise o vendedor por outro meio.` : '';
}

/** O recado e, junto, o aviso em Menções a quem acompanha a OP. Devolve o mesmo que `gravarRecadoDaOp`. */
export async function avisarDaEmbalagem(op: { opl: string }, texto: string, assunto: string, quem: QuemGrava): Promise<string> {
  const aviso = await gravarRecadoDaOp(op, texto, quem);
  await notificarEnvolvidosOp({ ref: op.opl, texto, assunto, autorId: quem.usuario?.id ? String(quem.usuario.id) : null, autorNome: quem.usuario?.nome || null });
  return aviso;
}

// ── O pedido de frete ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** O que o aviso à Logística lê do pedido. */
type CargaNoPedido = { quantidade_volumes?: unknown; peso_total?: unknown; destino?: unknown; data_prevista?: unknown };

/** O pedido abriu: a Logística é avisada em Menções. Devolve '' ou o aviso a mostrar (falha do aviso nunca desfaz o pedido). */
export async function avisarPedidoAberto(op: Opl, pedido: CargaNoPedido, remessa: number | null, { setor, usuario }: QuemGrava): Promise<string> {
  const r = await avisarLogisticaDoFrete({ op, usuario, setorOrigem: setor, carga: { volumes: pedido.quantidade_volumes, pesoKg: pedido.peso_total, destino: pedido.destino, dataPrevista: pedido.data_prevista, remessa } });
  return r.erro ? `O pedido de frete da OP ${op.opl} abriu, mas a Logística não foi avisada: ${r.erro}` : '';
}

/**
 * Abre o pedido de frete da embalagem, avisa a Logística e, com remessa, liga o pedido a ela.
 * Pedido que NÃO abre volta em `porAbrir`: é o que a faixa vermelha com "Tentar de novo" guarda (a OP já andou para a cotação).
 */
export async function abrirPedidoDeFrete(d: { op: Opl; pedido: PedidoDeFreteMontado; remessaId: string | null; numeroRemessa: number | null; quem: QuemGrava }): Promise<{ porAbrir: FretePorAbrir | null; avisos: string[] }> {
  const { op, pedido, remessaId, numeroRemessa, quem } = d;
  const { data, error } = await supabase.from('pcp_fretes').insert([pedido]).select('id');
  if (error) return { porAbrir: { opId: String(op.id), numeroOp: op.opl, payload: pedido, remessaId, numeroRemessa, motivo: explicarErroDoBanco(error) }, avisos: [] };
  const freteId = data?.[0]?.id;
  if (!freteId) return { porAbrir: null, avisos: [] };
  const avisos = [await avisarPedidoAberto(op, pedido, numeroRemessa, quem)];
  if (remessaId) {
    const { error: erroLig } = await supabase.from('op_remessas').update({ frete_id: freteId }).eq('id', remessaId);
    if (erroLig) avisos.push(`O frete da remessa ${numeroRemessa} foi aberto, mas não consegui ligá-lo à remessa (${explicarErroDoBanco(erroLig)}); o cancelamento da remessa não conseguirá cancelar o frete sozinho.`);
  }
  return { porAbrir: null, avisos: avisos.filter(Boolean) };
}

/** "Tentar de novo". `motivo` nulo = nem deu para conferir, a faixa fica como estava. */
export type TentativaDeFrete = { aberto: true; avisos: string[] } | { aberto: false; erro: string; motivo: string | null };

/** Onda 0, item 0.4: antes de inserir, confere se o pedido não abriu mesmo (resposta perdida), para nunca abrir dois. */
export async function tentarAbrirOFrete(f: FretePorAbrir, quem: QuemGrava): Promise<TentativaDeFrete> {
  const { data: jaTem, error: erroConf } = await supabase.from('pcp_fretes').select('id').eq('vinculo_id', f.opId).eq('vinculo_desc', String(f.payload.vinculo_desc ?? '')).neq('status', 'Cancelado').limit(1);
  if (erroConf) return { aberto: false, motivo: null, erro: `Não foi possível conferir se o frete da OP ${f.numeroOp} já abriu: ${explicarErroDoBanco(erroConf)}. Tente de novo.` };
  const avisos: string[] = [];
  let freteId: string | null = jaTem?.[0]?.id ?? null;
  if (!freteId) {
    const { data, error } = await supabase.from('pcp_fretes').insert([f.payload]).select('id');
    if (error || !data?.[0]?.id) {
      const motivo = explicarErroDoBanco(error) || 'sem resposta do banco';
      return { aberto: false, motivo, erro: `Não foi possível abrir o pedido de frete da OP ${f.numeroOp}: ${motivo}.` };
    }
    freteId = data[0].id;
    avisos.push(await avisarPedidoAberto({ id: f.opId, opl: f.numeroOp }, f.payload, f.numeroRemessa, quem));
  }
  if (f.remessaId) {
    const { error: erroLig } = await supabase.from('op_remessas').update({ frete_id: freteId }).eq('id', f.remessaId);
    if (erroLig) avisos.push(`O frete foi aberto, mas não consegui ligá-lo à remessa (${explicarErroDoBanco(erroLig)}).`);
  }
  return { aberto: true, avisos: avisos.filter(Boolean) };
}

// ── O endereço ajustado ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** O ajuste do endereço de entrega conferido na embalagem fica no histórico da OP (quem informou foi o vendedor). Devolve '' ou o aviso a mostrar. */
export async function registrarEnderecoAjustado(op: Opl, f: FormDaEmbalagem, { setor, usuario }: QuemGrava): Promise<string> {
  const evento = eventoDoEnderecoAjustado(op, f, usuario?.nome);
  if (!evento) return '';
  const { error } = await registrarMovimentoDaOp({ op, setor, evento, usuario });
  return error ? `A embalagem foi gravada, mas o histórico do ajuste de endereço da OP ${op.opl} não: ${explicarErroDoBanco(error)}` : '';
}
