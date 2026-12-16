// PCP 5.2: o quadro "o que o sistema vai pedir sozinho" da janela Liberar kiting (ver PreviaDoKiting.ts).
import React from 'react';
import { mdiCartOutline } from '@mdi/js';
import Icone from './Icone';
import { Faixa, Selo } from './Interface';
import { agruparPrevia, type LinhaDaPrevia, type Previa } from './PreviaDoKiting';

const qtd = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
const quais = (opls: string[]) => (opls.length > 3 ? `${opls.length} OPs` : opls.join(', '));

function comoVai(l: LinhaDaPrevia): string {
  if (l.para === 'servico') return 'peça guardada em dois estados: o sistema pede o serviço que faltar';
  const caminho = l.setor ? `fabricação (${l.setor})` : 'compra';
  return l.para === 'op' ? `${caminho} para ${quais(l.opls)}` : `${caminho} para repor a prateleira`;
}

export function PreviaDoKitingTela({ previa }: { previa: Previa | { erro: string } }) {
  if ('erro' in previa) {
    return <Faixa tom="erro">Não foi possível conferir o que o kiting vai pedir sozinho ({previa.erro}). Dá para liberar: o que faltar é pedido do mesmo jeito.</Faixa>;
  }
  if (!previa.pedidos.length && !previa.jaPedidos.length) return null;
  const paradas = previa.pedidos.filter(p => p.parada).length;
  return (
    <div className="acn-quadro" data-teste="previa-do-kiting">
      <div className="acn-quadro-titulo">
        <Icone path={mdiCartOutline} size={14} />{' '}
        {previa.pedidos.length
          ? `Ao liberar, o sistema abre ${previa.pedidos.length} pedido(s) sozinho${paradas ? ` — ${paradas} como "OP parada"` : ''}`
          : 'O que falta já está pedido: o sistema não abre nada novo'}
      </div>
      {agruparPrevia(previa.pedidos).map(l => (
        <div key={`${l.para}-${l.item_id}-${l.parada}`} className="acn-ajuda">
          {l.parada && <Selo familia="erro" ponto={false}>OP parada</Selo>} <strong>{qtd(l.quantidade)}</strong> × {l.item} — {comoVai(l)}
        </div>
      ))}
      {previa.jaPedidos.map((j, i) => (
        <div key={`ja-${j.item_id}-${i}`} className="acn-ajuda">Já pedido: {j.item}{j.opl ? ` (${j.opl})` : ''} — {j.referencia}</div>
      ))}
    </div>
  );
}
