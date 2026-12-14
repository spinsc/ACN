// Retirada de balcão (Almoxarifado 5.7, decidido com o Matheus em 14/12/2026): quem levou vem da lista do RH (o nome digitado aparecia em cerca de 35 grafias) e o destino é
// obrigatório, já sugerido pelo setor de quem retira (nenhuma das 125 retiradas até então dizia para onde o material foi). Regras puras.
import { normalizarBusca } from './SearchUtils';

/** Setor sem centro próprio, pessoa sem setor no RH ou gente de fora. */
export const CODIGO_USO_GERAL = 'PROD-008.05';
/** Setor do RH (sem acento, em minúsculas) → centro de custo sugerido (grupo Material Produção; o Rádio usa o centro do Telecom). */
export const CENTRO_DO_SETOR: Readonly<Record<string, string>> = {
  serralheria: 'PROD-008.01',
  producao: 'PROD-008.02',
  chicotes: 'PROD-008.03',
  engenharia: 'PROD-008.04',
  radio: 'PROD-006',
};
/** Valor da lista para quem não está no cadastro do RH. */
export const OUTRA_PESSOA = '__outra__';

/** O centro sugerido para os setores da pessoa: o do primeiro setor que tem um; senão o de uso geral. Nulo se nenhum dos dois pode receber lançamento hoje. */
export function centroSugerido<T extends { codigo?: string | null }>(centros: readonly T[], setores: readonly (string | null | undefined)[]): T | null {
  const codigo = setores.map((s) => CENTRO_DO_SETOR[normalizarBusca(String(s || '').trim())]).find(Boolean) || CODIGO_USO_GERAL;
  return centros.find((c) => c.codigo === codigo) || centros.find((c) => c.codigo === CODIGO_USO_GERAL) || null;
}

/** O nome que vai no extrato: o da lista ou, para quem é de fora, o digitado. */
export const nomeDeQuemRetirou = (escolha: string, digitado: string) => (escolha === OUTRA_PESSOA ? digitado : escolha).trim();

/** O que falta para registrar; texto vazio = pode conferir. */
export function faltaNaRetirada(r: { quem: string; itens: number; destino: 'op' | 'centro'; oplId: string; centroId: string }): string {
  if (!r.quem.trim()) return 'Informe quem retirou o material.';
  if (!r.itens) return 'Informe ao menos um item e a quantidade.';
  if (r.destino === 'op' && !r.oplId) return 'Escolha a OP para onde o material foi.';
  if (r.destino === 'centro' && !r.centroId) return 'Escolha o centro de custo para onde o material foi.';
  return '';
}
