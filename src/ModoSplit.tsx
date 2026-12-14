// ─────────────────────────────────────────────────────────────────────────────
// MODO DE EXIBIÇÃO DO CARD ABERTO (Licitações e Comercial/CRM)
// O card abre dividido: formulário à esquerda, abas (formação de preço,
// arquivos...) à direita. Aqui a pessoa escolhe trabalhar dividido, só com o
// formulário ou só com as abas — e volta ao dividido quando quiser.
//
// ESCONDER É SÓ VISUAL (display:none), NUNCA DESMONTAR. O lado direito tem a
// Formação de Preços, que guarda trabalho não salvo em memória; se o painel
// fosse removido da tela ao trocar de modo, esse trabalho sumiria — o mesmo tipo
// de perda que já aconteceu em 08/09. Com display:none tudo continua vivo.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useCallback } from 'react';
import { Botao } from './Interface';
import { useJanelaEstreita } from './Celular';

export type ModoSplit = 'dividido' | 'esquerda' | 'direita';

/**
 * Modo lembrado por tela (preferência de quem usa, não dado do card).
 * Na janela estreita (08/12/2026) não há dois lados: um por vez, "Dados" ou "Abas". Essa escolha não é guardada — cada registro aberto começa no lado `abreEm` — e não apaga a preferência do computador.
 * Devolve também `estreita`, para o seletor mostrar os dois nomes no lugar dos três ícones.
 */
export function useModoSplit(tela: string, registro: string | number | null = null, abreEm: 'esquerda' | 'direita' = 'esquerda'): [ModoSplit, (m: ModoSplit) => void, boolean] {
  const chave = `acn:modo-split:${tela}`;
  const [modo, setModoState] = useState<ModoSplit>(() => {
    try {
      const v = localStorage.getItem(chave);
      return v === 'esquerda' || v === 'direita' ? v : 'dividido';
    } catch { return 'dividido'; }
  });
  const estreita = useJanelaEstreita();
  const [lado, setLado] = useState<{ registro: string | number | null; modo: 'esquerda' | 'direita' }>({ registro, modo: abreEm });
  if (lado.registro !== registro) setLado({ registro, modo: abreEm });   // outro registro: volta ao lado de partida dele
  const setModo = useCallback((m: ModoSplit) => {
    if (estreita) { if (m !== 'dividido') setLado(l => ({ ...l, modo: m })); return; }
    setModoState(m);
    try { localStorage.setItem(chave, m); } catch { /* sem storage: vale só nesta sessão */ }
  }, [chave, estreita]);
  return [estreita ? lado.modo : modo, setModo, estreita];
}

/** Estilos dos três pedaços do split para cada modo. */
export function estilosSplit(modo: ModoSplit, larguraEsqPct: number, minEsq: number) {
  return {
    esquerda: modo === 'direita'
      ? { display: 'none' }
      : modo === 'esquerda'
        ? { width: '100%', flex: 1 }
        : { width: `${larguraEsqPct}%`, minWidth: minEsq },
    divisor: modo === 'dividido' ? {} : { display: 'none' },
    direita: modo === 'esquerda' ? { display: 'none' } : {},
  };
}

const OPCOES: { valor: ModoSplit; icone: string; titulo: string }[] = [
  { valor: 'esquerda', icone: '◧', titulo: 'Só o formulário' },
  { valor: 'dividido', icone: '◫', titulo: 'Dividido (formulário + abas)' },
  { valor: 'direita',  icone: '◨', titulo: 'Só as abas (formação de preço, arquivos...)' },
];

/** Seletor de 3 botões. `escuro` = para cabeçalho colorido (texto branco). */
// 12e58 (09/10/2026): só aparência — a moldura e as cores dos três botões (claro, ativo, e a versão `escuro` para cabeçalho colorido) foram para o design.css (`acn-msp-*`).
const OPCOES_ESTREITA: { valor: ModoSplit; icone: string; titulo: string }[] = [
  { valor: 'esquerda', icone: 'Dados', titulo: 'Ver os dados' },
  { valor: 'direita',  icone: 'Abas', titulo: 'Ver as abas (andamento, formação de preço, arquivos...)' },
];

export function SeletorModoSplit({ modo, onModo, escuro = false, estreita = false }: { modo: ModoSplit; onModo: (m: ModoSplit) => void; escuro?: boolean; estreita?: boolean }) {
  return (
    <div role="group" aria-label="Modo de exibição" data-acn-nao-suja className={'acn-msp' + (escuro ? ' escuro' : '') + (estreita ? ' estreita' : '')}>
      {(estreita ? OPCOES_ESTREITA : OPCOES).map(o => {
        const ativo = modo === o.valor;
        return (
          <Botao key={o.valor} variante="discreto" pequeno onClick={() => onModo(o.valor)} title={o.titulo} aria-pressed={ativo} className="acn-msp-bt">
            {o.icone}
          </Botao>
        );
      })}
    </div>
  );
}
