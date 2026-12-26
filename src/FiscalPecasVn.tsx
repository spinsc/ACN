// VISUAL NOVO — as peças das abas do Fiscal (etapa 21 do PLANO_VISUAL_NOVO.md, 26/12/2026): a moldura com a barra e as faixas, a janela e as visões de dentro de uma aba.
import React from 'react';
import { Chips } from './Interface';
import { podeSairDoDetalhe } from './JanelaFecharFora';
import { TelaVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './fiscal.css';
import './visual-novo-pcp.css';
import './visual-novo-fiscal.css';

/** A janela das abas do Fiscal: o X e o botão do rodapé fazem o mesmo. */
export function JanelaFis({ titulo, sub, selos, pequena = false, onClose, children, rodape }: { titulo: string; sub?: React.ReactNode; selos?: React.ReactNode; pequena?: boolean; onClose: () => void; children?: React.ReactNode; rodape?: React.ReactNode }) {
  return (
    <JanelaVn titulo={titulo} sub={sub} selos={selos} nome={titulo} tamanho="media" className={pequena ? 'acn-fcad-box-p' : 'acn-fcad-box'} onFechar={onClose} rodape={rodape}>
      <div className="acn-fis-jan">{children}</div>
    </JanelaVn>
  );
}

/** A ajuda e os números da lista, recolhidos em cima dela: aparecem quando o meio da tela (que os mostra antes de escolher) está ocupado ou não cabe. */
export const SobreFis = ({ children }: { children: React.ReactNode }) => <details className="acn-fis-sobre"><summary>Números e explicação</summary><div>{children}</div></details>;

/** As visões de dentro de uma aba. Trocar com algo por salvar no registro ao lado pergunta antes (R15). */
export function VisoesFis({ onChange, ativo, ...resto }: React.ComponentProps<typeof Chips>) {
  const trocar = (id: string) => { if (id !== ativo) void podeSairDoDetalhe().then(pode => { if (pode) onChange(id); }); };
  return <Chips {...resto} ativo={ativo} onChange={trocar} />;
}

/**
 * Uma aba do Fiscal: as visões, a barra (busca, filtros, botões), as faixas de aviso e o conteúdo. Sem `rola`, o conteúdo é a lista com o registro ao lado e ocupa a altura toda.
 * `embutida`: dentro de uma tela que ainda não migrou (Financeiro › Veículos): só as peças novas, sem tomar a área da tela.
 */
export function AbaFis({ visoes, barra, faixas, rola, aberta, embutida, className = '', children }: {
  visoes?: React.ReactNode; barra?: React.ReactNode; faixas?: React.ReactNode; rola?: boolean;
  /** um registro aberto: em tela estreita a barra sai do caminho */
  aberta?: boolean;
  embutida?: boolean; className?: string; children: React.ReactNode;
}) {
  const topo = (<>
    <div className="acn-pcp-topo" data-aberta={aberta && !rola ? '' : undefined}>
      {visoes && <div className="acn-fis-visoes">{visoes}</div>}
      {barra}
    </div>
    <div className="acn-pcp-faixas">{faixas}</div>
  </>);
  if (embutida) return <div className={'acn-vn acn-pcp acn-fis acn-fis-embutida ' + className}>{topo}{children}</div>;
  return <TelaVn className={'acn-pcp acn-fis ' + className} rola={rola} barra={topo}>{children}</TelaVn>;
}
