// Serviços de terceiros: pedir o pagamento de VÁRIOS serviços de uma vez, marcando-os no Quadro ou na Lista (pedido do usuário em 01/12/2026).
// O prestador é pago por período (semanal, quinzenal, mensal) e emite UMA nota com todos os serviços do período, de várias OPs. Por isso o pedido de pagamento não é só "por visita ou ordem":
// a pessoa marca o que entra na nota e pede de uma vez, e a demanda do Financeiro nasce ligada a cada OP. Quem soma o valor e confere tudo é o banco (`terceiros_pagamento_pedir`,
// o mesmo de sempre, que já aceitava até 100 serviços de UM prestador); a OP NÃO precisa ter terminado nos outros setores: só o serviço precisa estar realizado.
// Aqui só mora a caixinha de marcar e a barra que diz o que está marcado e o que impede o pedido.
import React from 'react';
import { mdiCashMultiple, mdiClose } from '@mdi/js';
import { Botao } from './Interface';
import { reaisDoServico, estaAPagar } from './TerceirosFluxo';
import type { ServicoDeTerceiro } from './TerceirosFluxo';
import { resumoDoLoteDePagamento, somaDosValoresFinais } from './TerceirosPagamento';
import type { UsuarioLogado } from './UsuarioLogado';
import type { TipoDeServico } from './TerceirosModelo';

/** Os serviços que se podem marcar para pagamento: realizado, com valor final maior que zero e sem pedido (a mesma conta do contador "A pagar"). */
export const podeMarcarParaPagamento = (s: ServicoDeTerceiro): boolean => estaAPagar(s);

/** A caixinha de marcar; clicar nela nunca abre o cartão nem a linha. */
export function CaixaDeMarcar({ marcado, parcial = false, rotulo, aoMudar }: { marcado: boolean; parcial?: boolean; rotulo: string; aoMudar: (marcar: boolean) => void }) {
  return (
    <input type="checkbox" className="acn-terc-marcar" checked={marcado} aria-label={rotulo} title={rotulo}
      ref={el => { if (el) el.indeterminate = parcial && !marcado; }}
      onClick={e => e.stopPropagation()} onChange={e => aoMudar(e.target.checked)} draggable={false} />
  );
}

export function BarraDoPagamentoEmLote({ marcados, currentUser, tipoDe, verValor, nomeDoPrestador, aoPedir, aoLimpar }: {
  marcados: ServicoDeTerceiro[]; currentUser: UsuarioLogado; tipoDe: (s: ServicoDeTerceiro) => TipoDeServico | null | undefined; verValor: boolean;
  nomeDoPrestador: (id: string | null) => string; aoPedir: (servicos: ServicoDeTerceiro[]) => void; aoLimpar: () => void;
}) {
  if (!marcados.length) return null;
  const r = resumoDoLoteDePagamento(marcados, currentUser, tipoDe);
  const prestador = r.prestadores === 1 ? nomeDoPrestador(r.servicos[0]?.prestador_id || null) : '';
  return (
    <div className="acn-terc-barra-lote" role="region" aria-label="Pagamento dos serviços marcados">
      <div className="acn-terc-barra-lote-txt">
        <strong>{r.servicos.length} serviço{r.servicos.length === 1 ? '' : 's'} marcado{r.servicos.length === 1 ? '' : 's'}</strong>
        <span className="acn-fraco">
          {r.servicos.length > 0 ? ` · ${r.ops} OP${r.ops === 1 ? '' : 's'}/OS${prestador ? ` · ${prestador}` : ''}${verValor ? ` · ${reaisDoServico(somaDosValoresFinais(r.servicos))}` : ''}` : ''}
        </span>
        {r.motivo && r.servicos.length > 0 && <span className="acn-terc-barra-lote-motivo">{r.motivo}</span>}
      </div>
      <div className="acn-terc-barra-lote-botoes">
        <Botao variante="primario" icone={mdiCashMultiple} disabled={!!r.motivo} title={r.motivo || 'Abre o pedido de pagamento só com os serviços marcados'} onClick={() => aoPedir(r.servicos)}>
          Pedir pagamento dos marcados
        </Botao>
        <Botao variante="discreto" icone={mdiClose} onClick={aoLimpar}>Limpar</Botao>
      </div>
    </div>
  );
}
