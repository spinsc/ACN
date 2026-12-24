// A leitura da conferência ao liberar a produção (5.1): a viagem da OP externa e os serviços de terceiro da OP que tem a marca. Só lê; o que não se lê é dito.
import { bancoViagens } from './banco';
import { lerOpsComServicoPedido } from './TerceiroSemPedidoDados';
import { explicarErroDoBanco } from './ErroDoBanco';
import { fluxoEfetivo } from './FluxoEntrega';
import type { OpDaConferencia } from './ConferenciaDaProducao';

export type FatosLidos = {
  viagemDaOp: Map<string, { status: string | null }>;
  comServicoPedido: Set<string>;
  lerServicos: boolean;                // false = a leitura dos serviços falhou (não afirmar "sem pedido")
  naoConferido: string[];
};

export async function lerFatosDaConferencia(ops: readonly OpDaConferencia[]): Promise<FatosLidos> {
  const fatos: FatosLidos = { viagemDaOp: new Map(), comServicoPedido: new Set(), lerServicos: true, naoConferido: [] };
  const externas = ops.filter((o) => fluxoEfetivo(o.tipo_projeto as string, o.fluxo_entrega as string) === 'adaptacao_externa').map((o) => String(o.id));
  if (externas.length) {
    const { data, error } = await bancoViagens.from('viagens').select('op_ids,status').overlaps('op_ids', externas);
    if (error) fatos.naoConferido.push(`a viagem (${explicarErroDoBanco(error)})`);
    else (data || []).forEach((v) => (v.op_ids || []).forEach((id) => { if (externas.includes(String(id))) fatos.viagemDaOp.set(String(id), { status: v.status }); }));
  }
  const marcadas = ops.filter((o) => o.servico_terceiro).map((o) => String(o.id));
  if (marcadas.length) {
    // 5.5 (23/12/2026): a mesma leitura do selo "Terceiro sem pedido" da triagem (TerceiroSemPedidoDados.ts): uma fonte só para "esta OP já tem serviço pedido"
    const r = await lerOpsComServicoPedido(marcadas);
    if (r.erro || !r.comPedido) { fatos.lerServicos = false; fatos.naoConferido.push(`os serviços de terceiro (${r.erro || 'não li'})`); }
    else fatos.comServicoPedido = r.comPedido;
  }
  return fatos;
}
