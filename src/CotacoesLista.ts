// Cotações no visual novo (etapa 17, 26/12/2026): as regras puras da lista. Teste: src/__tests__/regras/cadastros_lista.test.ts
import type { TomVn } from './VisualNovoRegras';

/** Vermelho só para alerta (R14): a cancelada já foi decidida e não pede ação de ninguém. */
const TOM: Record<string, TomVn> = { ativa: 'info', aprovada: 'bom', proposta_gerada: 'info', vinculada: 'bom' };
export const tomDaCotacao = (status?: string | null): TomVn => TOM[status ?? ''] ?? 'neutro';

/** Marcar ou desmarcar uma formação para combinar; a ordem em que se marca é a ordem da proposta. */
export const alternarMarcada = (marcadas: string[], id: string, marcar: boolean): string[] =>
  marcar ? (marcadas.includes(id) ? marcadas : [...marcadas, id]) : marcadas.filter(x => x !== id);
