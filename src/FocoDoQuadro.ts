// Filtro "Acompanhar" do quadro do CRM (Onda 7 do PLANO_COMERCIAL.md, 7.1; decisão D37 do Matheus em 25/12/2026): retorno atrasado, sem próximo contato e parado.
// Parado = em aberto, 30 dias ou mais sem ninguém mexer e SEM retorno marcado de hoje em diante. O prazo da aba Vendas do Telecom é de 7 dias: com ele, 99% dos cards abertos
// do CRM apareceriam. "Mexer" é o `atualizado_em` do card (a anotação no andamento também o renova).
import { diaISO } from './Interface';

export const PRAZO_PARADO_CRM_DIAS = 30;

export type ChaveDoFoco = 'atrasados' | 'semcontato' | 'parados';

export const FOCOS_DO_QUADRO: readonly { id: ChaveDoFoco; rotulo: string }[] = [
  { id: 'atrasados', rotulo: 'Retorno atrasado' },
  { id: 'semcontato', rotulo: 'Sem próximo contato' },
  { id: 'parados', rotulo: `Parados há ${PRAZO_PARADO_CRM_DIAS}+ dias` },
];

export interface CardDoFoco {
  prox_contato?: string | null;
  atualizado_em?: string | null;
  criado_em?: string | null;
}

/** Card em aberto = nas etapas que não encerram a venda. Etapa sem tipo (coluna criada à mão) é aberta. */
export const emAberto = (tipoDaEtapa: string | null | undefined): boolean => !['ganho', 'faturado', 'perdido', 'desistencia'].includes(String(tipoDaEtapa || ''));

const emDias = (dia: string) => { const [a, m, d] = dia.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 86400000); };

/** Há quantos dias o card não é mexido. Null = sem data para contar (nunca vale como parado). */
export function diasSemMexer(card: CardDoFoco, hoje: string): number | null {
  const quando = card.atualizado_em || card.criado_em;
  if (!quando) return null;
  const d = new Date(quando);
  if (isNaN(d.getTime())) return null;
  return Math.max(0, emDias(hoje) - emDias(diaISO(d)));
}

export function passaNoFocoDoQuadro(foco: string, card: CardDoFoco, tipoDaEtapa: string | null | undefined, hoje: string): boolean {
  if (foco !== 'atrasados' && foco !== 'semcontato' && foco !== 'parados') return true;
  if (!emAberto(tipoDaEtapa)) return false;
  const proximo = String(card.prox_contato || '').slice(0, 10);
  if (foco === 'atrasados') return !!proximo && proximo < hoje;
  if (foco === 'semcontato') return !proximo;
  if (proximo && proximo >= hoje) return false;
  const dias = diasSemMexer(card, hoje);
  return dias != null && dias >= PRAZO_PARADO_CRM_DIAS;
}
