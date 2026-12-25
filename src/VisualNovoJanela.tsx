// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO — JANELA. Mantém `modal-overlay`, `acn-modal-cab` e `acn-modal-rodape`: é por essas classes que o clicar fora, a pergunta de salvar e
// a regra que esconde o 📌 e o 💬 conhecem uma janela (JanelaFecharFora.ts, responsivo.css).
// Fechar é o X (`onFechar`; sem ele, a janela só sai quando a pessoa responde o que ela pede); o salvar é o botão do rodapé que começa com Salvar, Gravar, Criar ou Cadastrar (ou leva data-acn-salvar).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useId } from 'react';
import { BotaoFechar } from './Interface';

export function JanelaVn({ titulo, selos, sub, acoes, onFechar, rodape, lado, ladoPrimeiro, tamanho = 'grande', className, classeFundo, papel = 'dialog', naoFechaFora, nome, teste, caixa, children }: {
  titulo: React.ReactNode; selos?: React.ReactNode; sub?: React.ReactNode;
  /** botões do cabeçalho, antes do X */
  acoes?: React.ReactNode;
  onFechar?: () => void;
  rodape?: React.ReactNode;
  /** a coluna estreita da direita; em espaço estreito vai para baixo */
  lado?: React.ReactNode;
  /** o Tab e o leitor de tela passam pela coluna da direita antes do meio (em espaço estreito ela também vem antes) */
  ladoPrimeiro?: boolean;
  tamanho?: 'grande' | 'media' | 'pequena';
  className?: string;
  /** a camada de fundo com altura (z-index) própria, ou de dentro do chat */
  classeFundo?: string;
  papel?: 'dialog' | 'alertdialog';
  /** janela que pede resposta ("Entendi", pendência obrigatória): o clique fora não a fecha */
  naoFechaFora?: boolean;
  /** o nome da janela para o leitor de tela e os testes (sem ele, vale o título) */
  nome?: string;
  /** data-teste da caixa */
  teste?: string;
  /** o que mais vai na caixa da janela: arrastar e soltar, data-acn-imediato… */
  caixa?: React.HTMLAttributes<HTMLDivElement> & { [dado: `data-${string}`]: string | undefined };
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={'modal-overlay acn-vn' + (classeFundo ? ' ' + classeFundo : '')} data-acn-nao-fecha={naoFechaFora ? '' : undefined}>
      <div {...caixa} className={`modal-box acn-vn-janela${className ? ' ' + className : ''}`} data-tamanho={tamanho} role={papel} aria-modal="true" aria-label={nome} aria-labelledby={nome ? undefined : id} data-teste={teste}>
        <div className="acn-modal-cab">
          <div className="acn-vn-janela-nome">
            <div className="acn-vn-titulo-linha"><h1 id={id}>{titulo}</h1>{selos}</div>
            {sub && <p>{sub}</p>}
          </div>
          <div className="acn-vn-janela-botoes">{acoes}{onFechar && <BotaoFechar onClick={onFechar} />}</div>
        </div>
        <div className="acn-modal-corpo acn-vn-janela-corpo" data-lado={lado ? '' : undefined}>
          {lado && ladoPrimeiro && <aside className="acn-vn-janela-lado">{lado}</aside>}
          <div className="acn-vn-janela-meio">{children}</div>
          {lado && !ladoPrimeiro && <aside className="acn-vn-janela-lado">{lado}</aside>}
        </div>
        {rodape && <div className="acn-modal-rodape">{rodape}</div>}
      </div>
    </div>
  );
}
