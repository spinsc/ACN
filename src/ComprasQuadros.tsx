// Os quadros do setor (análises, demandas, relatório e movimentações) dentro da tela do Compras (etapa 10 do visual novo, 25/12/2026).
// Quem os monta é o SetorDemandaTab, que se redesenha a cada segundo (cronômetro das demandas); a tela do Compras só diz ONDE eles aparecem. Pelo contexto, o segundo que passa
// redesenha só os quadros, e não o quadro inteiro de requisições.
import React, { createContext, useContext } from 'react';

export const QuadrosDoCompras = createContext<React.ReactNode>(null);
/** quantas demandas esperam o Compras; `null` = ainda não lidas ou leitura recusada (nunca "zero" afirmado) */
export const DemandasDoCompras = createContext<number | null>(null);

export function QuadrosDoSetor({ hidden }: { hidden?: boolean }) {
  return <div className="acn-adp-apoio acn-setor" hidden={hidden}>{useContext(QuadrosDoCompras)}</div>;
}
