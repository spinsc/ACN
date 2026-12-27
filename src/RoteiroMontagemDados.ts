// Leitura e gravação do roteiro de montagem. Gravar é só pela função roteiro_gravar (tudo ou nada); leitura recusada vira erro, nunca "sem roteiro".
import { bancoEngenharia as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPaginado } from './LerPaginado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { lerMateriais, type EtapaDoRoteiro } from './RoteiroMontagem';

const COLUNAS = 'id,veiculo_id,item_id,ordem,texto,foto,materiais,tempo_min,atualizado_em';
type Linha = Omit<EtapaDoRoteiro, 'materiais'> & { materiais: unknown };
const comoEtapa = (l: Linha): EtapaDoRoteiro => ({ ...l, materiais: lerMateriais(l.materiais), tempo_min: l.tempo_min == null ? null : Number(l.tempo_min) });
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function lerRoteiroDoVeiculo(veiculoId: string): Promise<{ etapas: EtapaDoRoteiro[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('roteiro_etapas').select(COLUNAS).eq('veiculo_id', veiculoId).is('removida_em', null).order('id'));
    return { etapas: (linhas as unknown as Linha[]).map(comoEtapa), erro: '' };
  } catch (e: unknown) { return { etapas: [], erro: mensagem(e) }; }
}

/** De onde dá para copiar: os pares carro + item que já têm etapa, com a quantidade. */
export type ParComRoteiro = { veiculo_id: string; item_id: string; etapas: number };
export async function lerParesComRoteiro(): Promise<{ pares: ParComRoteiro[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('roteiro_etapas').select('veiculo_id,item_id').is('removida_em', null).order('id'));
    const m = new Map<string, ParComRoteiro>();
    for (const l of linhas as unknown as { veiculo_id: string; item_id: string }[]) {
      const k = `${l.veiculo_id}|${l.item_id}`;
      const atual = m.get(k) || { veiculo_id: l.veiculo_id, item_id: l.item_id, etapas: 0 };
      atual.etapas += 1; m.set(k, atual);
    }
    return { pares: [...m.values()], erro: '' };
  } catch (e: unknown) { return { pares: [], erro: mensagem(e) }; }
}

export type ResultadoDaGravacao = { erro: string; reler?: boolean; incluidas?: number };
export async function gravarRoteiro(pedido: Record<string, unknown>): Promise<ResultadoDaGravacao> {
  const { data, error } = await supabase.rpc('roteiro_gravar', { p: JSON.parse(JSON.stringify(pedido)) });
  if (error) {
    const nosso = /^RM\d{3}$/.test(String(error.code || ''));   // as recusas da função já vêm em português
    return { erro: nosso ? error.message : explicarErroDoBanco(error), reler: ['RM003', 'RM004'].includes(String(error.code)) };
  }
  const d = data as { ok?: unknown; incluidas?: unknown } | null;
  if (d?.ok !== true) return { erro: 'O banco não confirmou a gravação. Leia de novo antes de repetir.', reler: true };
  return { erro: '', incluidas: Number(d.incluidas) || undefined };
}

/** A foto sobe antes de a etapa ser gravada; o valor devolvido (privado:…) é o que a etapa guarda. */
export async function enviarFotoDaEtapa(arquivo: File, veiculoId: string, itemId: string): Promise<{ valor: string; erro: string }> {
  const nome = nomeSeguroDeArquivo(arquivo.name || 'foto.jpg');
  const r = await enviarArquivoPrivado(`roteiros/${veiculoId}/${itemId}/${Date.now()}-${nome}`, arquivo, arquivo.type);
  if (r.erro || !r.valor) return { valor: '', erro: `Não foi possível enviar a foto: ${mensagem(r.erro)}` };
  return { valor: r.valor, erro: '' };
}
