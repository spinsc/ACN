// A fila de recebimento da Logística em Lista (visual novo, etapa 12, 25/12/2026): os grupos pela previsão, a chave da linha que não muda enquanto a entrega é a mesma e a visão lembrada.
// Regras puras (fora o que se lembra no navegador). Teste: src/__tests__/regras/recebimento_lista.test.ts
import { estaAtrasada, somarDias, type DadosDaLinha } from './RecebimentoFila';
import type { GrupoVn } from './VisualNovoRegras';

export const GRUPOS_DO_RECEBIMENTO: GrupoVn[] = [
  { id: 'atrasada', rotulo: 'Atrasadas', tom: 'ruim' },
  { id: 'coletada', rotulo: 'Coletadas, a conferir', tom: 'atencao' },
  { id: 'hoje', rotulo: 'Previstas para hoje', tom: 'atencao' },
  { id: 'semana', rotulo: 'Próximos 7 dias' },
  { id: 'depois', rotulo: 'Depois' },
  { id: 'sem', rotulo: 'Sem previsão' },
];
/** Em que grupo a entrega cai. A coletada já está aqui, esperando a conferência: não tem mais previsão a cumprir. */
export function grupoDoRecebimento(d: DadosDaLinha, hoje: string): string {
  if (d.coletada) return 'coletada';
  if (estaAtrasada(d, hoje)) return 'atrasada';
  if (!d.previsao) return 'sem';
  if (d.previsao === hoje) return 'hoje';
  return d.previsao <= somarDias(hoje, 7) ? 'semana' : 'depois';
}

/** A entrega aberta ao lado: pela cotação (ou pelo fornecedor). O id da linha do banco nasce no primeiro recebimento do pedido e trocaria a chave com o detalhe aberto. */
export const chaveNaLista = (d: Pick<DadosDaLinha, 'pedidoId' | 'cotacaoId' | 'fornecedor'>): string => `${d.pedidoId}:${d.cotacaoId || d.fornecedor}`;

export type VisaoDoRecebimento = 'lista' | 'tabela' | 'dia' | 'patio';
const ler = (chave: string): string => { try { return localStorage.getItem(chave) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } };
const guardar = (chave: string, v: string): void => { if (v !== 'lista' && v !== 'tabela') return; try { localStorage.setItem(chave, v); } catch { /* sem armazenamento: abre na lista */ } };
/** Lista ou Tabela, lembrada neste navegador. O link de um dia (`?dia=`) abre nos recebidos daquele dia. */
export const visaoDoRecebimento = (endereco: string): VisaoDoRecebimento => {
  const guardada = ler('acn_recebimento_visao') as VisaoDoRecebimento;
  return guardada === 'lista' && /[?&]dia=/.test(endereco) ? 'dia' : guardada;
};
export const guardarVisaoDoRecebimento = (v: string) => guardar('acn_recebimento_visao', v);
export const visaoDoHistorico = () => ler('acn_logistica_historico');
export const guardarVisaoDoHistorico = (v: string) => guardar('acn_logistica_historico', v);
