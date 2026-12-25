// A pergunta "o frete cotado soma ao valor cobrado do cliente?" (pedido do Matheus Spinelli em 09/12/2026; regras em FreteCobrado.ts).
// A mesma peça na Nova OP, na edição da OP do Comercial e no resumo do Liberar Fiscal: Sim ou Não, sem resposta de partida (nula = ninguém respondeu).
import React from 'react';
import './liberarfiscal.css';
import { Chips } from './Interface';
import { textoDoPercentual, type ComposicaoDoValor } from './FreteCobrado';

export function PerguntaSomarFrete({ valor, onChange, pct, desativado, obrigatoria = true }: {
  valor: boolean | null | undefined; onChange: (v: boolean) => void; pct: number; desativado?: boolean; obrigatoria?: boolean;
}) {
  const ativo = valor === true ? 'sim' : valor === false ? 'nao' : '';
  return (
    <div className="acn-frc-pergunta" data-teste="pergunta-somar-frete">
      <div className="acn-nop-rot"><span className="acn-frc-figura">💲 </span>O frete cotado soma ao valor cobrado do cliente?{obrigatoria ? ' *' : ''}</div>
      <Chips ativo={ativo} desativado={desativado} rotulo="O frete cotado soma ao valor cobrado do cliente?"
        onChange={(id) => onChange(id === 'sim')}
        itens={[
          { id: 'sim', rotulo: `Sim, somar (cotação + ${textoDoPercentual(pct)})` },
          { id: 'nao', rotulo: 'Não somar' },
        ]} />
      <div className="acn-frc-ajuda">
        {valor === true
          ? `Quando a Logística escolher a cotação, o frete + ${textoDoPercentual(pct)} entra sozinho no valor total da OP (e acompanha uma nova cotação até a nota ser emitida).`
          : valor === false
            ? 'O valor da OP fica só com o valor da venda; o frete não é cobrado do cliente por aqui.'
            : 'Responda Sim ou Não: a OP não segue sem esta resposta.'}
      </div>
    </div>
  );
}

const reais = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

/** Na fila do Fiscal: o que se fatura e do que ele se compõe (só para quem vê valores; o mapa vem vazio para os outros e nada aparece). */
export function ValorAFaturar({ c }: { c: ComposicaoDoValor | undefined }) {
  if (!c || c.total == null) return null;
  return (
    <div className="acn-frc-faturar" data-teste="valor-a-faturar">
      A faturar: <strong>{reais(c.total)}</strong>
      {c.freteCobrado > 0 && <span className="acn-fraco"> (venda {reais(c.venda)} + frete cobrado {reais(c.freteCobrado)})</span>}
    </div>
  );
}

/** O recado que o Comercial deixou ao liberar (oples.obs_fiscal). */
export function RecadoAoFiscal({ texto }: { texto: unknown }) {
  const t = String(texto ?? '').trim();
  if (!t) return null;
  return <div className="acn-nota-mono" data-teste="recado-ao-fiscal"><b>Recado do Comercial:</b>{'\n'}{t}</div>;
}
