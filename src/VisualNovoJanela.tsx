// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — JANELA. Mantém `modal-overlay`, `acn-modal-cab` e `acn-modal-rodape`: é por essas classes que o clicar fora, a pergunta de salvar e
// a regra que esconde o 📌 e o 💬 conhecem uma janela (JanelaFecharFora.ts, responsivo.css).
// Fechar é o X (`onFechar`); o salvar é o botão do rodapé que começa com Salvar, Gravar, Criar ou Cadastrar (ou leva data-acn-salvar).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useId } from 'react';
import { BotaoFechar } from './Interface';

export function JanelaVn({ titulo, selos, sub, acoes, onFechar, rodape, lado, tamanho = 'grande', className, naoFechaFora, children }: {
  titulo: React.ReactNode; selos?: React.ReactNode; sub?: React.ReactNode;
  /** botões do cabeçalho, antes do X */
  acoes?: React.ReactNode;
  onFechar: () => void;
  rodape?: React.ReactNode;
  /** a coluna estreita da direita; em espaço estreito vai para baixo */
  lado?: React.ReactNode;
  tamanho?: 'grande' | 'media' | 'pequena';
  className?: string;
  /** janela que pede resposta ("Entendi", pendência obrigatória): o clique fora não a fecha */
  naoFechaFora?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="modal-overlay acn-vn" data-acn-nao-fecha={naoFechaFora ? '' : undefined}>
      <div className={`modal-box acn-vn-janela${className ? ' ' + className : ''}`} data-tamanho={tamanho} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="acn-modal-cab">
          <div className="acn-vn-janela-nome">
            <div className="acn-vn-titulo-linha"><h1 id={id}>{titulo}</h1>{selos}</div>
            {sub && <p>{sub}</p>}
          </div>
          <div className="acn-vn-janela-botoes">{acoes}<BotaoFechar onClick={onFechar} /></div>
        </div>
        <div className="acn-modal-corpo acn-vn-janela-corpo" data-lado={lado ? '' : undefined}>
          <div className="acn-vn-janela-meio">{children}</div>
          {lado && <aside className="acn-vn-janela-lado">{lado}</aside>}
        </div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}
