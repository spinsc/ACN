// A peça que mostra os seriais da OP (16/12/2026). Decidido com o usuário: aparece quando a pessoa ABRE alguma coisa (a janela da OP, do frete, da retirada,
// a conferência de liberar ao Fiscal, o Dossiê, iniciar, configurar ou confirmar a entrega), NUNCA na linha de uma lista nem no cartão do quadro.
// Regras em `SeriaisDaOpRegras.ts`. Sem serial não desenha nada.
import React from 'react';
import { mdiBarcode } from '@mdi/js';
import Icone from './Icone';
import { BotaoLink } from './Interface';
import { mostrarAviso } from './Feedback';
import { copiarTexto } from './CopiarTexto';
import { linhasDeSeriais } from './SeriaisDaOpRegras';
import './seriais.css';

export function SeriaisDaOp({ texto, rotulo = 'Seriais dos equipamentos' }: { texto: unknown; rotulo?: string }) {
  const linhas = linhasDeSeriais(texto);
  if (!linhas.length) return null;
  const copiar = async () => {
    const ok = await copiarTexto(linhas.join('\n'));
    mostrarAviso(ok ? 'Seriais copiados.' : 'Não foi possível copiar os seriais. Selecione o texto e copie à mão.', ok ? 'ok' : 'erro');
  };
  return (
    <div className="acn-serial" data-teste="seriais-da-op">
      <span className="acn-serial-rot"><Icone path={mdiBarcode} size={14} />{rotulo}:</span>
      <span className="acn-serial-txt">{linhas.join('\n')}</span>
      <span className="acn-serial-acoes"><BotaoLink pequeno onClick={() => { void copiar(); }}>copiar</BotaoLink></span>
    </div>
  );
}
