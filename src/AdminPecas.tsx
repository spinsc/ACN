// VISUAL NOVO — ADMIN (etapa 27, 27/12/2026): o que se repete em cada painel do Admin. A lista dos painéis mora no AdminTab.tsx. Visual: visual-novo-admin.css.
import React from 'react';
import { Botao, Faixa, Selo } from './Interface';
import { TituloVn } from './VisualNovo';
import './visual-novo-relatorios.css';
import './visual-novo-admin.css';

/** Um painel numa página: o nome, para que serve e o conteúdo. `guarda`: tem campo que só vale depois de salvar; trocar de painel com algo digitado pergunta antes (R15). */
export function PainelDoAdmin({ titulo, contagem, sub, acoes, guarda, teste, className, children }: {
  titulo: React.ReactNode; contagem?: number | null; sub?: React.ReactNode; acoes?: React.ReactNode; guarda?: boolean; teste?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <section className={'acn-adm-pag' + (guarda ? ' acn-vn-detalhe' : '') + (className ? ' ' + className : '')} data-teste={teste}>
      <header className="acn-relv-cabeca"><TituloVn sub={sub} acoes={acoes} selos={contagem != null ? <Selo familia="neutro" ponto={false}>{contagem}</Selo> : undefined}>{titulo}</TituloVn></header>
      {children}
    </section>
  );
}

/** A leitura falhou: diz o motivo e oferece tentar de novo. Nunca vale como lista vazia. */
export function FaixaNaoLido({ onTentar, children }: { onTentar: () => void; children: React.ReactNode }) {
  return <Faixa tom="erro" acao={<Botao pequeno onClick={onTentar}>Tentar de novo</Botao>}>{children}</Faixa>;
}

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
