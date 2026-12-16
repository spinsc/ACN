// Quanto o pedido "falta para a OP" deve pedir de um item.
//
// Regra de 05/11/2026 (pedido do usuário, chicotes 64, 114 e 41 da OP A1749.2611): a falta que o estoque enxerga é a do item INTEIRO — as reservas de todas
// as OPs que ainda não baixaram o material, mais saldo atrasado — e a OP que acabava de ser liberada pedia 22, 32 e 36 chicotes para precisar de 1. O setor
// tinha de fabricar tudo isso para a OP andar. O pedido da OP é só o que ela leva: o resto da falta é das outras OPs (cada uma pede o seu ao ser liberada)
// e da reposição da prateleira, que sai à parte.

/** `faltaTotal`: o que falta no estoque todo; `jaPedido`: o que outras OPs já pediram e está em aberto; `necessidadeDaOp`: quanto ESTA OP leva do item
 *  (vazio ou zero = não se sabe, vale a conta de antes). Devolve 0 quando nada precisa ser pedido. */
export function quantidadeDoPedidoDaOp({ faltaTotal, jaPedido, necessidadeDaOp }: { faltaTotal: number; jaPedido: number; necessidadeDaOp?: number | null }): number {
  const falta = Math.max(0, Math.ceil(Number(faltaTotal) || 0) - (Number(jaPedido) || 0));
  if (falta <= 0) return 0;
  const daOp = Number(necessidadeDaOp) || 0;
  return daOp > 0 ? Math.min(falta, Math.ceil(daOp)) : falta;
}

/**
 * Quanto pedir de um item, olhando o DISPONÍVEL — não o que está na prateleira.
 *
 * A diferença é o coração da Etapa 4. Um item com 20 na prateleira e 20 já
 * prometidos a OPs tem disponível zero: está sem material, por mais que o saldo
 * diga 20. Antes disso a conta usava o saldo físico e o item aparecia "ok".
 *
 * A quantidade NÃO é limitada pelo ideal. Um lote de 90 carros precisa dos 90,
 * mesmo que o ideal de prateleira seja 30 — repor até o ideal é o piso, não o
 * teto (regra do usuário em 25/09/2026).
 */
export function necessidadeDeReposicao({ saldo, reservado, minimo, ideal }: { saldo?: number | string | null; reservado?: number | string | null; minimo?: number | string | null; ideal?: number | string | null }) {
  const num = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const disponivel = num(saldo) - num(reservado);
  const min = num(minimo);
  const alvo = num(ideal) > 0 ? num(ideal) : min;

  // O que falta AGORA para dar conta do que já foi prometido às OPs. Esta é a
  // parte urgente: tem carro esperando.
  const faltaOp = disponivel < 0 ? Math.ceil(-disponivel) : 0;

  // O que falta para a prateleira voltar ao ideal DEPOIS de atendidas as OPs.
  // Parte de zero quando o disponível está negativo, porque as OPs vão levar
  // tudo que existe.
  const sobraria = Math.max(0, disponivel);
  const reposicao = (min > 0 && sobraria <= min) ? Math.max(0, Math.ceil(alvo - sobraria)) : 0;

  return { disponivel, faltaOp, reposicao, precisa: faltaOp > 0 || reposicao > 0 };
}
