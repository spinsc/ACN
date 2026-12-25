// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — PAINÉIS DA CASCA (etapa 1b do PLANO_VISUAL_NOVO.md, 24/12/2026): a gaveta da direita usada por Menções, Avisos, Análises e
// avisos de Compras. O visual do chat, dos recados (📌) e dos alertas de contato está no mesmo CSS.
//
// Mantém as classes `acn-gav`, `acn-gav-fundo` e `acn-gav-cab`: é por elas que o clicar fora, a pergunta de salvar e a regra que esconde o 📌 e o 💬
// conhecem a gaveta (JanelaFecharForaRegras.ts, responsivo.css).
// ─────────────────────────────────────────────────────────────────────────────
import React from 'react';
import Icone from './Icone';
import { BotaoFechar } from './Interface';
import './visual-novo-paineis.css';

export function GavetaVn({ titulo, icone, sub, acoes, filtros, rodape, className, onFechar, children }: {
  titulo: string; icone: string;
  /** a contagem ou o resumo embaixo do título */
  sub?: React.ReactNode;
  /** ações que valem para a lista inteira */
  acoes?: React.ReactNode;
  filtros?: React.ReactNode;
  rodape?: React.ReactNode;
  className?: string;
  onFechar: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className={'acn-vn acn-gav' + (className ? ' ' + className : '')} onClick={e => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="acn-gav-fundo" onClick={onFechar} />
      <div className="acn-gav-painel" role="dialog" aria-label={titulo}>
        <div className="acn-gav-cab">
          <div className="acn-gav-cab-linha">
            <div className="acn-gav-nome">
              <h2 className="acn-gav-tit"><Icone path={icone} size={21} />{titulo}</h2>
              {sub && <p className="acn-gav-sub">{sub}</p>}
            </div>
            <BotaoFechar onClick={onFechar} />
          </div>
          {acoes && <div className="acn-gav-massa">{acoes}</div>}
          {/* filtrar não é mudar nada: o clique fora não pergunta por causa do filtro */}
          {filtros && <div className="acn-gav-filtros" data-acn-nao-suja="">{filtros}</div>}
        </div>
        <div className="acn-gav-lista">{children}</div>
        {rodape && <div className="acn-gav-rodape">{rodape}</div>}
      </div>
    </div>
  );
}

/** O que se clica e não é botão (uma linha inteira, um cartão): o mesmo clique pelo Enter e pela barra de espaço. */
export function comoBotao(acionar: () => void) {
  return {
    role: 'button', tabIndex: 0, onClick: acionar,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); acionar(); } },
  } as const;
}
