// Roteiro de montagem (PLANO_ROTEIRO_MONTAGEM.md, fatia R1, 27/12/2026): as etapas de montagem de cada item em cada carro. Regras puras (sem banco).
// Decisões do Matheus Spinelli: o roteiro é por carro e item; a Engenharia escreve; o tempo previsto é por etapa (o real continua sendo o total da OP).

export type MaterialDaEtapa = { item_id: string; codigo: string | null; nome: string; unidade: string | null };
export type EtapaDoRoteiro = {
  id: string; veiculo_id: string; item_id: string; ordem: number; texto: string; foto: string | null; materiais: MaterialDaEtapa[]; tempo_min: number | null; atualizado_em: string;
};

/** Os materiais vêm do banco como jsonb: o que não tiver o formato esperado fica de fora, sem derrubar a tela. */
export function lerMateriais(v: unknown): MaterialDaEtapa[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap(x => {
    const m = x as Partial<MaterialDaEtapa> | null;
    return m && typeof m.item_id === 'string' && typeof m.nome === 'string' ? [{ item_id: m.item_id, codigo: m.codigo ?? null, nome: m.nome, unidade: m.unidade ?? null }] : [];
  });
}

export const ordenarEtapas = (etapas: readonly EtapaDoRoteiro[]): EtapaDoRoteiro[] => [...etapas].sort((a, b) => a.ordem - b.ordem);
export const tempoTotal = (etapas: readonly Pick<EtapaDoRoteiro, 'tempo_min'>[]): number => Math.round(etapas.reduce((s, e) => s + (Number(e.tempo_min) || 0), 0) * 10) / 10;
export const semTempo = (etapas: readonly Pick<EtapaDoRoteiro, 'tempo_min'>[]): number => etapas.filter(e => !e.tempo_min).length;

/** "45 min", "1 h 05 min"; sem tempo, traço. */
export function tempoTexto(min: number): string {
  if (!min) return '—';
  const h = Math.floor(min / 60), m = Math.round((min - h * 60) * 10) / 10;
  const mm = String(m).replace('.', ',');
  return h ? `${h} h${m ? ` ${m < 10 ? '0' : ''}${mm} min` : ''}` : `${mm} min`;
}

export type ItemDoCarro = { item_id: string; codigo: string | null; nome: string; etapas: number; minutos: number; temEstrutura: boolean };
/**
 * Os itens do roteiro de um carro: os que têm material naquele carro (a estrutura) e os que já têm etapa, sem repetir.
 * Primeiro os que ainda não têm roteiro (é o que falta escrever), depois por nome.
 */
export function itensDoCarro(comEstrutura: readonly string[], etapas: readonly EtapaDoRoteiro[], nomes: ReadonlyMap<string, { codigo: string | null; nome: string }>): ItemDoCarro[] {
  const ids = new Set([...comEstrutura, ...etapas.map(e => e.item_id)]);
  const estrutura = new Set(comEstrutura);
  return [...ids].map(id => {
    const doItem = etapas.filter(e => e.item_id === id);
    const n = nomes.get(id);
    return { item_id: id, codigo: n?.codigo ?? null, nome: n?.nome ?? 'item desativado ou não lido', etapas: doItem.length, minutos: tempoTotal(doItem), temEstrutura: estrutura.has(id) };
  }).sort((a, b) => (a.etapas ? 1 : 0) - (b.etapas ? 1 : 0) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Uma etapa por linha; o número ou marcador do começo ("1.", "2)", "-", "•") sai; linha vazia não conta. */
export function linhasColadas(texto: string): string[] {
  return String(texto || '').split(/\r?\n/).map(l => l.replace(/^\s*(?:\d{1,3}\s*[.)\-:]|[-*•])\s*/, '').trim()).filter(Boolean);
}

export const LIMITE_DO_TEXTO = 600;
export function erroDoTextoDaEtapa(texto: string): string {
  const t = texto.trim();
  if (t.length < 2) return 'Escreva a etapa.';
  if (t.length > LIMITE_DO_TEXTO) return `A etapa pode ter até ${LIMITE_DO_TEXTO} letras.`;
  return '';
}

/** O tempo digitado ("15", "7,5"): vazio = sem tempo; o que não é número maior que zero é erro, nunca vira zero. */
export function lerTempo(digitado: string): { valor: number | null } | { erro: string } {
  const t = digitado.trim().replace(',', '.');
  if (!t) return { valor: null };
  const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > 10000) return { erro: 'O tempo é em minutos: um número maior que zero.' };
  return { valor: Math.round(n * 10) / 10 };
}

export const MAXIMO_DA_FOTO = 10 * 1024 * 1024;
export function erroDaFoto(f: { type: string; size: number }): string {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) return 'A foto precisa ser uma imagem (JPG, PNG ou WEBP).';
  if (f.size > MAXIMO_DA_FOTO) return 'A foto pode ter até 10 MB.';
  return '';
}
