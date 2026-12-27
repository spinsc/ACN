// VISUAL NOVO — Garantia (etapa 23 do PLANO_VISUAL_NOVO.md, 27/12/2026): a seção da ficha, a mesma em GarantiaEtapas, GarantiaCustos e GarantiaPecas (cada um tinha a sua cópia).
import React, { useRef } from 'react';
import { marcarBlocoGravado } from './JanelaFecharFora';
import './visual-novo-garantia.css';

/** Um assunto da ficha. `recolhida` (M6, 03/11/2026): a etapa já cumprida fica fechada, só com o título e o selo; um clique abre. Sem a propriedade a seção é sempre aberta, sem seta. */
export function Secao({ id, titulo, selo, children, recolhida }: { id: string; titulo: React.ReactNode; selo?: React.ReactNode; children: React.ReactNode; recolhida?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  // Cancelar um registro joga fora o que foi digitado nele: os campos que saíram da tela deixam de contar como "por salvar" (R15)
  const aoClicar = (e: React.MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('button')?.textContent === 'Cancelar') setTimeout(() => marcarBlocoGravado(ref.current, false), 60);
  };
  const cabeca = <><h3>{titulo}</h3>{selo}</>;
  return (
    <section ref={ref} className="acn-garv-secao" data-secao={id} onClick={aoClicar}>
      {recolhida === undefined
        ? <><div className="acn-garv-cab">{cabeca}</div>{children}</>
        : <details open={!recolhida}><summary className="acn-garv-cab">{cabeca}</summary><div className="acn-garv-corpo">{children}</div></details>}
    </section>
  );
}
