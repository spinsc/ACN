// Leitura e gravação do recebimento parcial em lotes, das fotos do recebimento e da busca do fornecedor pelo CNPJ da chave da DANFE (11/12/2026).
// As regras puras estão em RecebimentoLotes.ts e RecebimentoFila.ts. Leitura recusada devolve `erro`, nunca "nenhum lote": sem ler os lotes,
// a janela de receber pediria de novo o que já chegou e o recebimento final apagaria a NF dos lotes.
import { bancoCompras as supabase } from './banco';
import { lerLote, type Lote, type ItemDoLote } from './RecebimentoLotes';
import { lerChegadasDe, marcarChegada, itensDaOC } from './EsperaDeMaterial';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { explicarErroDoBanco } from './ErroDoBanco';
import { formatarCnpj } from './Empresas';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** Os lotes AINDA ABERTOS dos pedidos (os encerrados já foram somados na entrega). */
export async function lerLotes(pedidoIds: string[]): Promise<{ lotes: Lote[]; erro: string }> {
  const ids = [...new Set((pedidoIds || []).filter(Boolean).map(String))];
  const lotes: Lote[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('compras_recebimentos_parciais').select('*').in('pedido_id', ids.slice(i, i + 100)).is('encerrado_em', null).order('dia');
    if (error) return { lotes: [], erro: explicarErroDoBanco(error) };
    for (const l of data || []) { const x = lerLote(l); if (x) lotes.push(x); }
  }
  return { lotes, erro: '' };
}

export type LoteNovo = { pedido_id: string; cotacao_id: string | null; fornecedor: string; numero_nf: string; dia: string; itens: ItemDoLote[]; quantidade: number; observacoes: string | null; fotos: string[] };

/** Grava UM lote parcial. A linha devolvida é conferida: sem ela o lote não foi gravado. */
export async function gravarLote(lote: LoteNovo, quem: UsuarioLogado | null | undefined): Promise<{ lote?: Lote; erro?: string }> {
  const { data, error } = await supabase.from('compras_recebimentos_parciais').insert({
    ...lote, criado_por: quem?.email || null, criado_por_nome: quem?.nome || null,
  }).select('*').maybeSingle();
  if (error) return { erro: explicarErroDoBanco(error) };
  const x = lerLote(data);
  return x ? { lote: x } : { erro: 'o banco não devolveu o lote gravado' };
}

/** Encerra os lotes somados no recebimento final (nunca contam de novo). Devolve o erro, ou '' quando todos foram encerrados. */
export async function encerrarLotes(ids: string[], quem: UsuarioLogado | null | undefined): Promise<string> {
  if (!ids.length) return '';
  const { data, error } = await supabase.from('compras_recebimentos_parciais')
    .update({ encerrado_em: new Date().toISOString(), encerrado_por: quem?.email || null }).in('id', ids).is('encerrado_em', null).select('id');
  if (error) return explicarErroDoBanco(error);
  return (data || []).length === ids.length ? '' : `só ${(data || []).length} de ${ids.length} lotes foram encerrados`;
}

/**
 * O lote conta como "chegou" para a Engenharia (decisão do Matheus em 11/12/2026): cada item do lote é marcado na mesma tabela da "Chegada de itens",
 * com a quantidade que já chegou ao todo (os lotes de antes + este), sem baixar uma marcação feita à mão que seja maior. O banco libera e avisa sozinho.
 * Devolve o erro, ou '' quando deu certo.
 */
export async function marcarChegadasDoLote(pedido: PedidoCompra, chegouAoTodo: Map<number, number>, quem: UsuarioLogado | null | undefined): Promise<string> {
  if (!chegouAoTodo.size) return '';
  const lidas = await lerChegadasDe([String(pedido.id)]);
  if (lidas.erro) return lidas.erro;
  const itens = itensDaOC(pedido);
  const falhas: string[] = [];
  for (const [posicao, total] of chegouAoTodo) {
    const item = itens[posicao];
    if (!item || !(total > 0)) continue;
    const ja = (lidas.chegadas as { chave: string; quantidade: number | null }[]).find((c) => c.chave === item.chave);
    const quantidade = Math.max(total, Number(ja?.quantidade) || 0);
    const r = await marcarChegada({ pedido_id: String(pedido.id), chave: item.chave, nome: item.nome, quantidade, por: quem?.nome || null });
    if (r.erro) falhas.push(`${item.nome}: ${r.erro}`);
  }
  return falhas.join('; ');
}

/** Os nomes dos fornecedores do cadastro do Compras com aquele CNPJ (o cadastro guarda com ou sem pontuação). */
export async function nomesDoCnpj(cnpj: string): Promise<{ nomes: string[]; erro: string }> {
  const digitos = String(cnpj || '').replace(/\D/g, '');
  const { data, error } = await supabase.from('compras_fornecedores').select('nome,cnpj_cpf').in('cnpj_cpf', [digitos, formatarCnpj(digitos)]);
  if (error) return { nomes: [], erro: explicarErroDoBanco(error) };
  return { nomes: (data || []).filter((f) => String(f.cnpj_cpf || '').replace(/\D/g, '') === digitos).map((f) => String(f.nome || '')), erro: '' };
}

export const FOTOS_DO_RECEBIMENTO = { maximo: 10, megas: 20 };
/** O que a tela diz antes de enviar ('' quando as fotos podem seguir). */
export function erroDasFotos(fotos: File[]): string {
  if (fotos.length > FOTOS_DO_RECEBIMENTO.maximo) return `No máximo ${FOTOS_DO_RECEBIMENTO.maximo} fotos por recebimento.`;
  const naoFoto = fotos.filter((f) => !String(f.type || '').startsWith('image/'));
  if (naoFoto.length) return `Só fotos (imagem): ${naoFoto.map((f) => f.name).join(', ')}.`;
  const grandes = fotos.filter((f) => f.size > FOTOS_DO_RECEBIMENTO.megas * 1024 * 1024);
  if (grandes.length) return `Foto acima de ${FOTOS_DO_RECEBIMENTO.megas} MB: ${grandes.map((f) => f.name).join(', ')}.`;
  return '';
}

/** Sobe as fotos para a pasta privada da Logística (a mesma do "+ Novo Registro"). Devolve os valores a gravar e as que falharam, com o motivo. */
export async function enviarFotosDoRecebimento(fotos: File[]): Promise<{ valores: string[]; falhas: string[] }> {
  const valores: string[] = [], falhas: string[] = [];
  for (const f of fotos) {
    const caminho = `logistica/recebimento/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${nomeSeguroDeArquivo(f.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, f, f.type || undefined);
    if (erro || !valor) falhas.push(`${f.name}: ${explicarErroDeEnvio(erro, f)}`); else valores.push(valor);
  }
  return { valores, falhas };
}
