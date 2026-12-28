// O texto escrito num painel e ainda não gravado (27/12/2026): Análises e Avisos de Compras. O ✕, os atalhos do painel e o clique fora desmontavam a tela e o texto sumia
// sem pergunta; e, gravado o texto, a caixa saía da tela e o clique fora dizia que ele "ainda não foi gravado". O que está por gravar é o que está AQUI, e não a caixa: por isso a caixa de texto
// fica dentro de `data-acn-nao-suja` e a `marca` conta por ela (JanelaFecharFora.ts).
import React, { useEffect, useRef, useState } from 'react';
import { confirmar } from './Feedback';
import { Botao, Faixa } from './Interface';
import { avisarAlteracao } from './JanelaFecharFora';

/** `antes` = o que já estava gravado (editar e voltar ao que era não é mudança); `indo` = a gravação está em curso. */
export type TextoPorGravar = { texto: string; antes?: string; indo?: boolean; rotulo?: string };

/** Os que mudaram de verdade: espaço no começo e no fim não conta. */
export const textosPorGravar = <T extends TextoPorGravar>(textos: T[]): T[] => textos.filter(t => t.texto.trim() !== (t.antes || '').trim());

/** A pergunta de quem vai sair, ou vazio quando não há o que perder. O que já está sendo gravado não é descartado, então não se fala em descartar. */
export function perguntaDeSaida(textos: TextoPorGravar[]): string {
  const abertos = textosPorGravar(textos), n = abertos.filter(t => !t.indo).length;
  if (n) return n === 1 ? 'Há um texto escrito e não gravado. Sair e descartar o texto?' : `Há ${n} textos escritos e não gravados. Sair e descartar os textos?`;
  return abertos.length ? 'O que você escreveu ainda está sendo gravado. Sair assim mesmo? A gravação continua, mas se ela falhar o texto se perde.' : '';
}

/** `marca` vai dentro da janela ou do painel; `podeSair` é chamado pelo ✕ e por todo atalho que feche o painel (`true` = pode fechar). */
export function useTextosPorGravar(textos: TextoPorGravar[]) {
  const ref = useRef<HTMLSpanElement>(null), abertos = textosPorGravar(textos);
  const conta = abertos.length ? JSON.stringify(abertos.map(t => t.texto)) : '';
  useEffect(() => { avisarAlteracao(ref.current, '', conta); }, [conta]);
  const podeSair = async () => { const pergunta = perguntaDeSaida(textos); return !pergunta || await confirmar(pergunta); };
  return { marca: <span ref={ref} hidden />, podeSair, ha: abertos.length > 0, indo: abertos.length > 0 && abertos.every(t => t.indo) };
}

/** O texto de UMA caixa guardado no painel, e não na caixa: recolher, filtrar ou reler a lista não o perde. `texto` nulo = ninguém escreveu nada; `outros` = há outra caixa por gravar. */
export type Rascunho = { texto: string | null; mudou: boolean; outros: boolean; mudar: (texto: string | null) => void; gravando: (indo: boolean) => void };
export type TextoSemCaixa = TextoPorGravar & { chave: string };

export function useRascunhos() {
  const [lista, setLista] = useState<Record<string, TextoPorGravar>>({});
  const outrosDe = (chave: string) => Object.entries(lista).filter(([c]) => c !== chave).map(([, t]) => t);
  /** `antes` = o que já está gravado; `rotulo` = de quem é a caixa, para quando ela sair da tela */
  const de = (chave: string, antes = '', rotulo = ''): Rascunho => ({
    texto: lista[chave]?.texto ?? null, mudou: !!lista[chave] && textosPorGravar([lista[chave]]).length > 0, outros: textosPorGravar(outrosDe(chave)).length > 0,
    mudar: texto => setLista(l => { const n = { ...l }; if (texto === null) delete n[chave]; else n[chave] = { ...l[chave], texto, antes: l[chave]?.antes ?? antes, rotulo: rotulo || l[chave]?.rotulo }; return n; }),
    gravando: indo => setLista(l => (l[chave] ? { ...l, [chave]: { ...l[chave], indo } } : l)),
  });
  /** O que foi escrito e não tem mais caixa na tela (outra pessoa respondeu, cancelou ou recebeu enquanto isso): some da vista, mas o ✕ perguntaria por ele. */
  const semCaixa = (temCaixa: (chave: string) => boolean): TextoSemCaixa[] =>
    Object.entries(lista).filter(([c, t]) => !t.indo && !temCaixa(c) && textosPorGravar([t]).length).map(([chave, t]) => ({ chave, ...t }));
  return { de, semCaixa, ...useTextosPorGravar(Object.values(lista)) };
}

/** Os textos que ficaram sem caixa, para copiar ou descartar. */
export function TextosSemCaixa({ textos, de }: { textos: TextoSemCaixa[]; de: (chave: string) => Rascunho }) {
  return <>{textos.map(t => (
    <Faixa key={t.chave} tom="erro" acao={<Botao pequeno onClick={async () => { if (await confirmar('Descartar este texto?')) de(t.chave).mudar(null); }}>Descartar</Botao>}>
      <strong>{t.rotulo || 'Um item'}</strong> saiu da lista antes de o seu texto ser gravado. Copie o que precisar:
      <div className="acn-prod-texto">{t.texto}</div>
    </Faixa>
  ))}</>;
}
