// VISUAL NOVO — BLOCO: um assunto da página, que se recolhe pelo título (o que o clique no `sec-hdr` fazia nas telas antigas). O visual está em visual-novo-pcp.css (`acn-pcp-bloco`),
// que nasceu no PCP. Para o bloco que a própria tela precisa abrir por fora, o PCP tem o dele (BlocoDoPcp).
import React, { useState } from 'react';
import { mdiChevronDown, mdiChevronUp } from '@mdi/js';
import Icone from './Icone';
import './visual-novo-pcp.css';

export function BlocoVn({ tom, titulo, icone, extra, teste, painel, fechado, children }: {
  tom?: 'ruim' | 'atencao'; titulo: React.ReactNode; icone?: string; extra?: React.ReactNode;
  /** data-teste e data-painel do bloco */
  teste?: string; painel?: string; /** começa recolhido */ fechado?: boolean; children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(!fechado);
  return (
    <section className="acn-pcp-bloco" data-tom={tom} data-teste={teste} data-painel={painel}>
      <h2>
        <button type="button" aria-expanded={aberto} onClick={() => setAberto(a => !a)}>
          {icone && <Icone path={icone} size={18} />}<span>{titulo}</span><Icone path={aberto ? mdiChevronUp : mdiChevronDown} size={20} />
        </button>
        {extra}
      </h2>
      <div className="acn-pcp-bloco-corpo" hidden={!aberto}>{children}</div>
    </section>
  );
}
