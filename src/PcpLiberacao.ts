// O que o PCP grava e escreve no histórico ao LIBERAR uma OP (PLANO_PCP 7.3, 23/12/2026): para a produção, para a embalagem do envio e para o kiting do Almoxarifado, uma OP ou o lote.
// Eram seis cópias no PCPTab (três individuais e três em lote) com a mesma gravação e três frases cada; aqui mora UMA só, pura, com o teste.
// A tela continua decidindo QUANDO gravar (pausa do Comercial, conferência, pergunta) e o que fazer se não gravar (gravarSeAindaEstiver): este arquivo só diz O QUÊ.
import { STATUS_EMBALAGEM } from './FluxoEntrega';
import type { LinhaDoHistorico } from './PcpSeguroDados';

export type DestinoDaLiberacao = 'producao' | 'embalagem' | 'kiting';

/** A etapa em que a OP fica depois de liberada. */
export const ETAPA_DA_LIBERACAO: Record<DestinoDaLiberacao, string> = {
  producao: 'Aguardando Inicio Producao',
  embalagem: STATUS_EMBALAGEM,
  kiting: 'Aguardando Almox',
};

/** As colunas que a liberação grava na OP (a etapa, o dia e quem liberou: `liberado_producao_por` serve às três liberações, como sempre serviu). */
export function camposDaLiberacao(destino: DestinoDaLiberacao, agora: string, nomeDeQuem: string | null | undefined) {
  return { status_geral: ETAPA_DA_LIBERACAO[destino], data_liberacao_pcp: agora, liberado_producao_por: nomeDeQuem };
}

/** A linha que vai ao histórico de movimentação da OP. `lote` = { quantas, base } quando a liberação é do grupo inteiro. */
export function linhaDoHistoricoDaLiberacao(entrada: {
  destino: DestinoDaLiberacao; opl: { id: string; opl: string; status_geral?: string | null };
  nomeDeQuem: string; agora: string; lote?: { quantas: number; base: string };
}): LinhaDoHistorico {
  const { destino, opl, nomeDeQuem, agora, lote } = entrada;
  return {
    opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
    evento: eventoDaLiberacao(destino, nomeDeQuem, lote),
    status_anterior: opl.status_geral, status_novo: ETAPA_DA_LIBERACAO[destino],
    usuario_nome: nomeDeQuem, data_hora: agora,
  };
}

/** A frase do histórico (as do sistema desde sempre: o que está gravado nas OPs antigas continua igual). */
export function eventoDaLiberacao(destino: DestinoDaLiberacao, nomeDeQuem: string | null | undefined, lote?: { quantas: number; base: string }): string {
  if (destino === 'producao') return lote ? `OP liberada para Producao em lote (${lote.quantas} OPs do grupo ${lote.base}) por ${nomeDeQuem}.` : `OP liberada para Producao por ${nomeDeQuem}`;
  if (destino === 'embalagem') return lote ? `OP de envio liberada para embalagem em lote (${lote.quantas} OPs do grupo ${lote.base}) por ${nomeDeQuem}.` : `OP de envio liberada para embalagem no Almoxarifado por ${nomeDeQuem}`;
  return lote ? `Liberado para Kiting em lote (${lote.quantas} OPs do grupo ${lote.base}). PCP: ${nomeDeQuem}.` : `Liberado para Kiting — Almoxarifado. PCP: ${nomeDeQuem}`;
}

/** O que a frase de falha do histórico diz que foi feito: "A OP X foi liberada para o Kiting" (uma OP) ou "As unidades foram liberadas para o Kiting" (o lote). */
export function oQueFoiFeito(destino: DestinoDaLiberacao, opl?: unknown): string {
  if (opl === undefined) return { producao: 'As unidades foram liberadas para a Produção', embalagem: 'As unidades foram liberadas para a embalagem', kiting: 'As unidades foram liberadas para o Kiting' }[destino];
  return { producao: `A OP ${opl} foi liberada para a Produção`, embalagem: `A embalagem da OP ${opl} foi liberada`, kiting: `A OP ${opl} foi liberada para o Kiting` }[destino];
}

/** O que a tela escreve na faixa de erro quando a gravação de UMA OP não valeu: "liberar a OP X para a Produção". */
export function descricaoDaFalha(destino: DestinoDaLiberacao, opl: unknown): string {
  if (destino === 'producao') return `liberar a OP ${opl} para a Produção`;
  if (destino === 'embalagem') return `liberar a embalagem da OP ${opl}`;
  return `liberar a OP ${opl} para o Kiting`;
}

/** O fim da frase "… e as demais não foram gravadas" do lote: o que as unidades que gravaram são. */
export function oQueOLoteFez(destino: DestinoDaLiberacao): string {
  if (destino === 'producao') return 'foram liberadas para a Produção';
  if (destino === 'embalagem') return 'foram liberadas para a embalagem';
  return 'foram liberadas para o Kiting';
}
