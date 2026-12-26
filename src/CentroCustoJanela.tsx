// A janela dos Centros de custo no visual novo (etapa 20, 26/12/2026): enquanto grava, o X não fecha; com algo digitado, pergunta antes de jogar fora, como o clicar fora.
import React, { useRef } from 'react';
import { podeDescartarJanela } from './JanelaFecharFora';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-financeiro.css';

export function JanelaDoCentro({ ocupada, onFechar, children, ...resto }: Omit<React.ComponentProps<typeof JanelaVn>, 'onFechar'> & { ocupada?: boolean; onFechar: () => void }) {
  const corpo = useRef<HTMLDivElement>(null);
  const fechar = async () => { if (await podeDescartarJanela(corpo.current)) onFechar(); };
  return <JanelaVn {...resto} onFechar={ocupada ? undefined : () => { void fechar(); }}><div ref={corpo} className="acn-fin-corpo">{children}</div></JanelaVn>;
}
