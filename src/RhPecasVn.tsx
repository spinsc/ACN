// VISUAL NOVO — as peças que o RH e o Ponto dividem (etapa 22 do PLANO_VISUAL_NOVO.md, 26/12/2026).
import React from 'react';
import { DadosVn } from './VisualNovo';
import { SobreFis } from './FiscalPecasVn';
import { MESES, mesNome } from './RhComum';
import './visual-novo-rh.css';

export type Indicador = { l: string; v: React.ReactNode; tom?: string; dica?: string };
/** Os números do alto. Vermelho só no que pede ação (R14). */
export function Indicadores({ itens }: { itens: Indicador[] }) {
  return <DadosVn dados={itens.map(k => ({ rotulo: k.l, valor: k.v, titulo: k.dica, tom: k.tom === 'erro' ? 'ruim' as const : k.tom === 'atencao' ? 'atencao' as const : undefined }))} />;
}

/** A mesma coisa no meio da tela, antes de escolher alguém. Em cima da lista ela vem recolhida (SobreFis). */
export const InicioRh = ({ dica, children }: { dica: string; children: React.ReactNode }) => <div className="acn-pcp-inicio acn-rh-inicio"><p>{dica}</p>{children}</div>;
export const SobreRh = SobreFis;

export function SelectMesAno({ mes, ano, setMes, setAno, anos }: { mes: number; ano: number; setMes: (m: number) => void; setAno: (a: number) => void; anos: number[] }) {
  return (<>
    <select className="acn-input acn-select-mini" aria-label="Mês" value={mes} onChange={e => setMes(Number(e.target.value))}>
      {MESES.map(m => <option key={m} value={m}>{mesNome(m)}</option>)}
    </select>
    <select className="acn-input acn-select-mini" aria-label="Ano" value={ano} onChange={e => setAno(Number(e.target.value))}>
      {anos.map(y => <option key={y} value={y}>{y}</option>)}
    </select>
  </>);
}
