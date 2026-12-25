// Desmembrar uma OP em várias, uma por veículo (Onda 0 do PLANO_COMERCIAL.md, 0.2). Decisão do Matheus em 24/12/2026: só ANTES de o PCP liberar a lista de material.
// As unidades novas levam a mesma lista do "Copiar OP" (CopiarOpOs.ts), com o valor dividido, e ficam na situação da original (devolvida ao Comercial se faltar dado obrigatório).
// Antes elas nasciam sem itens, fluxo, frete, destino, cliente nem CPF/CNPJ, e o "Cancelar" da pergunta gravava. Puro, sem banco: src/__tests__/regras/desmembrar_op.test.ts.
import { dividirValorEmUnidades } from './DividirValor';

export const ETAPAS_QUE_DESMEMBRAM = ['Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial'];

/** Por que NÃO desmembrar (frase para a pessoa), ou '' quando pode. `envio` = envio direto ou só serviço de terceiro (não há veículo para acompanhar um a um). */
export function motivoQueNaoDesmembra({ numero, status, envio, veValores }: { numero: string; status: string | null | undefined; envio: boolean; veValores: boolean }): string {
  if (envio) return 'OP de envio direto ou só de serviço de terceiro não se desmembra: não há veículo para acompanhar um a um.';
  if (/\/\d+$/.test(String(numero || '').trim())) return 'Esta OP já é uma unidade de um lote: não se desmembra de novo.';
  if (!ETAPAS_QUE_DESMEMBRAM.includes(String(status || ''))) {
    return 'Só dá para desmembrar antes de o PCP liberar a lista de material. Depois disso a lista e o kit já são de uma unidade só.';
  }
  if (!veValores) return 'Desmembrar divide o valor da venda entre as unidades: peça a quem tem "Ver valores".';
  return '';
}

/** Os números das unidades 02 em diante (a original é a 01, sem renomear: o número dela é usado em várias tabelas). */
export function numerosDasUnidades(base: string, quantidade: number): string[] {
  return Array.from({ length: Math.max(0, quantidade - 1) }, (_, i) => `${base}/${String(i + 2).padStart(2, '0')}`);
}

export type ValoresDaOp = { valor_total?: number | null; valor_mao_de_obra?: number | null; valor_mao_de_obra_serralheria?: number | null };

/** O valor da venda dividido entre as `quantidade` unidades, em centavos (o resto fica na última): `[0]` é a original. */
export function valoresDasUnidades(valores: ValoresDaOp, quantidade: number): ValoresDaOp[] {
  const total = dividirValorEmUnidades(valores.valor_total, quantidade);
  const mo = dividirValorEmUnidades(valores.valor_mao_de_obra, quantidade);
  const serralheria = dividirValorEmUnidades(valores.valor_mao_de_obra_serralheria, quantidade);
  return total.map((t, i) => ({ valor_total: t, valor_mao_de_obra: mo[i], valor_mao_de_obra_serralheria: serralheria[i] }));
}

export type OriginalDoDesmembramento = {
  status_geral?: string | null; data_entrada?: string | null; data_chegada_veiculo?: string | null; data_chegada_pcp?: string | null;
  obs_devolucao?: string | null; obs_devolucao_pcp?: string | null; data_prometida?: string | null; prometida_dias?: number | null;
};

/** O que a unidade nova recebe por cima da cópia: quantidade 1, sem chassi e placa, o valor dela e a situação da original. `faltam` = os obrigatórios que faltam (vai ao Comercial). */
export function ajusteDaUnidade({ original, valores, faltam, motivoFaltam, agora }: {
  original: OriginalDoDesmembramento; valores: ValoresDaOp; faltam: readonly string[]; motivoFaltam: string; agora: string;
}) {
  const incompleta = faltam.length > 0;
  const status = incompleta ? 'Devolvida Comercial' : String(original.status_geral || 'Em Espera PCP');
  return {
    quantidade: 1,
    chassi: null as string | null,
    placa: null as string | null,
    ...valores,
    // a data prometida ao cliente é da venda: as unidades levam a da original (em dias, sem a data: cada carro tem a sua chegada). Sem ela, o banco decide como numa OP nova.
    ...(original.prometida_dias != null ? { prometida_dias: original.prometida_dias, data_prometida: null as string | null }
      : original.data_prometida ? { data_prometida: original.data_prometida } : {}),
    data_entrada: original.data_entrada ?? undefined,   // obrigatória no banco: sem ela vale a da cópia
    data_chegada_veiculo: original.data_chegada_veiculo ?? null,
    status_geral: status,
    data_chegada_pcp: status === 'Em Espera PCP' ? agora : incompleta ? null : original.data_chegada_pcp ?? null,
    obs_devolucao: status === 'Devolvida Comercial' ? (incompleta ? motivoFaltam : original.obs_devolucao ?? null) : null,
    obs_devolucao_pcp: status === 'Devolvida PCP' ? original.obs_devolucao_pcp ?? null : null,
  };
}
