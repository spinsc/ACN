// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — QUADRO (kanban). Tela com kanban continua kanban (R3). Só o desenho: arrastar, soltar e as regras de cada passo continuam na tela,
// que passa os mesmos `draggable`, `onDragStart`, `onDrop`… de antes (os atributos vão direto para o elemento).
// ─────────────────────────────────────────────────────────────────────────────
import React from 'react';
import type { TomVn } from './VisualNovoRegras';

export function QuadroVn({ rotulo, className, children, ...resto }: { rotulo: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...resto} className={'acn-vn-quadro' + (className ? ' ' + className : '')} role="group" aria-label={rotulo}>{children}</div>;
}

/** Uma coluna. `alvo` = há um cartão sendo arrastado em cima dela. */
export function ColunaVn({ titulo, contagem, ajuda, extra, pe, alvo, className, children, ...resto }:
  { titulo: string; /** o que aparece ao parar o mouse no nome da coluna */ ajuda?: string; contagem: number | string; extra?: React.ReactNode; pe?: React.ReactNode; alvo?: boolean } & Omit<React.HTMLAttributes<HTMLElement>, 'title'>) {
  return (
    <section {...resto} className={'acn-vn-coluna' + (className ? ' ' + className : '')} aria-label={titulo} data-alvo={alvo || undefined}>
      <header title={ajuda}><h4>{titulo}</h4>{extra}<em>{contagem}</em></header>
      <div className="acn-vn-coluna-corpo">{children}</div>
      {pe}
    </section>
  );
}

/** O cartão. Clicar nele abre; clicar num botão, link ou caixinha de dentro dele, não. */
export function CartaoDoQuadroVn({ codigo, tom = 'neutro', selo, titulo, sub, canto, onAbrir, className, children, ...resto }:
  { codigo: React.ReactNode; tom?: TomVn; selo?: React.ReactNode; titulo?: React.ReactNode; sub?: React.ReactNode; /** menu ⋯ ou caixinha de marcar */ canto?: React.ReactNode; onAbrir?: () => void } & Omit<React.HTMLAttributes<HTMLElement>, 'onClick' | 'title'>) {
  const aoClicar = (e: React.MouseEvent) => {
    const alvo = e.target instanceof Element ? e.target.closest('button, a, input, select, textarea, label, [role="menuitem"]') : null;
    if (alvo && e.currentTarget.contains(alvo)) return;
    // o menu ⋯ é desenhado fora do cartão, mas o clique nele chega aqui pelo React
    if (e.target instanceof Node && !e.currentTarget.contains(e.target)) return;
    onAbrir?.();
  };
  return (
    <article {...resto} className={'acn-vn-kc' + (onAbrir ? ' clicavel' : '') + (className ? ' ' + className : '')} data-tom={tom} onClick={onAbrir ? aoClicar : undefined}>
      <div className="acn-vn-kc-topo">
        {onAbrir ? <button type="button" className="acn-vn-kc-codigo" onClick={onAbrir}>{codigo}</button> : <strong className="acn-vn-kc-codigo">{codigo}</strong>}
        {canto && <div className="acn-vn-kc-canto">{canto}</div>}
      </div>
      {selo && <div className="acn-vn-kc-selos">{selo}</div>}
      {titulo && <b>{titulo}</b>}
      {sub && <small>{sub}</small>}
      {children}
    </article>
  );
}
