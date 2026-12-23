// Onda 3, item 3.1 do PLANO_PCP.md (16/12/2026): o sinal da estrutura do carro na triagem (e, como informação, na lista de OPs do Comercial), antes de alguém abrir a janela.
// Regras puras: quem participa, a assinatura (carro + o que foi vendido: OPs iguais calculam uma vez só) e o que se diz. O cálculo é o MESMO da janela Configurar (CalculoDaEstrutura.ts).
import { ehTipoRadio } from './RadioSemVeiculo';
import { TIPO_VENDA_ENVIO } from './FluxoEntrega';

export type OpDoSinal = { id?: unknown; veiculo_id?: string | null; tipo_projeto?: string | null; itens_vendidos?: unknown; bom_itens?: unknown; bom_estrutura?: unknown };
/** `mudou` (3.4): o que a estrutura passou a pedir depois que a lista foi montada ("sai …; entra …"). */
export type Sinal = { semVeiculo: boolean; semEstrutura: boolean; nunca: number; perguntas: number; semRegra: number; mudou?: string };

type ItemVendido = { item_id?: string | null; nome?: string | null; quantidade?: unknown; sem_estrutura?: boolean | null };

/** OP que pode ter sinal: não é Venda para Envio (não tem carro) nem Rádio sem veículo (vai direto ao Telecom). */
export const participaDoSinal = (o: OpDoSinal): boolean => o.tipo_projeto !== TIPO_VENDA_ENVIO && !(ehTipoRadio(o.tipo_projeto) && !o.veiculo_id);

/** OPs com o mesmo carro e a mesma venda (itens, quantidades e "sem estrutura") têm a mesma base de cálculo. Vazio = sem itens: não há o que calcular. */
export function assinaturaDaEstrutura(o: OpDoSinal): string {
  const itens = Array.isArray(o.itens_vendidos) ? (o.itens_vendidos as ItemVendido[]) : [];
  if (!itens.length) return '';
  const lista = itens.map((i) => `${i.item_id || `txt:${i.nome}`}:${Number(i.quantidade) || 1}${i.sem_estrutura ? 's' : ''}`).sort();
  return `${o.veiculo_id || 'sem'}|${lista.join(',')}`;
}

/** O que a base calculada diz desta OP (já com as respostas dela). null = a estrutura não se aplica (venda sem Conjunto Elétrico). */
export function sinalDaBase(base: { aplicavel: boolean; temConjunto?: boolean; semVeiculo?: boolean; materiais?: unknown[]; regras?: unknown[] },
  calculado: { pendentes: number; nunca: number; semRegra: number } | null): Sinal | null {
  if (!base.aplicavel) return base.temConjunto && base.semVeiculo ? { semVeiculo: true, semEstrutura: false, nunca: 0, perguntas: 0, semRegra: 0 } : null;
  if (!calculado) return null;
  const semEstrutura = !base.materiais?.length && !base.regras?.length;
  return { semVeiculo: false, semEstrutura, nunca: semEstrutura ? 0 : calculado.nunca, perguntas: calculado.pendentes, semRegra: calculado.semRegra };
}

export type TextoDoSinal = { texto: string; grave: boolean; detalhe?: string };

/** O que a linha diz. Grave (vermelho) = o material não vai sair sozinho; o resto é atenção. */
export function textosDoSinal(s: Sinal | null | undefined): TextoDoSinal[] {
  if (!s) return [];
  const t: TextoDoSinal[] = [];
  if (s.mudou) t.push({ texto: 'BOM defasada', grave: true, detalhe: `A estrutura mudou depois que a lista foi montada: ${s.mudou}. Abra Configurar OP para ajustar.` });
  if (s.semVeiculo) t.push({ texto: 'sem veículo do catálogo', grave: true });
  if (s.semEstrutura) t.push({ texto: 'sem estrutura neste carro', grave: true });
  if (s.nunca) t.push({ texto: s.nunca === 1 ? '1 item nunca adaptado' : `${s.nunca} itens nunca adaptados`, grave: true });
  if (s.perguntas) t.push({ texto: s.perguntas === 1 ? '1 pergunta sem resposta' : `${s.perguntas} perguntas sem resposta`, grave: false });
  if (s.semRegra) t.push({ texto: 'chicote a definir', grave: false });
  return t;
}

/** No lote: quantas unidades têm algum ponto, e se algum é grave. */
export function resumoDoLote(sinais: readonly (Sinal | null | undefined)[]): { unidades: number; grave: boolean } {
  const comPonto = sinais.map(textosDoSinal).filter((t) => t.length);
  return { unidades: comPonto.length, grave: comPonto.some((t) => t.some((x) => x.grave)) };
}
