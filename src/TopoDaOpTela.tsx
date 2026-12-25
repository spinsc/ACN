// O cartão da OP, sempre à vista na janela Configurar OP (PLANO_PCP.md, item 2.3): fatos da OP, textos da venda e anexos. A conta mora em TopoDaOp.ts; os textos são os mesmos quatro que o
// resumo do lote e o dossiê já mostram (TextosDaOp.ts, 22/10/2026: o Comercial escreve em qualquer um deles).
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { mdiPaperclip } from '@mdi/js';
import { Botao, hojeISO } from './Interface';
import Linkify from './Linkify';
import { ModalAnexos, useContagemAnexos } from './OplAnexosWidget';
import { textosDasOps, legendaDasUnidades } from './TextosDaOp';
import { fatosDoTopo, textoLongo } from './TopoDaOp';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** `ops`: as unidades marcadas (as que vão receber a BOM). `referencia`: a OP de que a janela abre os anexos. */
export function TopoDaOpNaJanela({ ops, referencia, lote, currentUser, children }:
  { ops: Opl[]; referencia: Opl; lote: boolean; currentUser: UsuarioLogado; children?: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [vendoAnexos, setVendoAnexos] = useState(false);
  const [contagem, recontar] = useContagemAnexos(referencia.id);
  const fatos = fatosDoTopo(ops, hojeISO());
  const textos = textosDasOps(ops, (o) => String(o.opl).match(/\/\d+$/)?.[0] || String(o.opl));
  const longo = textoLongo(textos.flatMap((t) => t.grupos.map((g) => g.texto)));
  // o texto aparece em duas linhas: se a largura de agora corta algum, o botão de ver inteiro aparece, qualquer que seja o tamanho do texto
  const refTextos = useRef<HTMLDivElement>(null);
  const [cortado, setCortado] = useState(false);
  useEffect(() => {
    const caixa = refTextos.current;
    if (!caixa || aberto) return;
    const medir = () => setCortado([...caixa.children].some((e) => e.scrollHeight > e.clientHeight + 1));
    const olho = new ResizeObserver(medir);
    olho.observe(caixa); medir();
    return () => olho.disconnect();
  }, [aberto, textos.map((t) => t.grupos.map((g) => g.texto).join('|')).join('|')]);
  return (
    <>
      <section className="acn-vn-cartao acn-cfg-topo" data-teste="topo-da-op">
        <div className="acn-cfg-fatos">
          <strong data-teste="topo-cliente">{fatos.cliente}</strong>
          <span data-teste="topo-modelo">{fatos.modelo}</span>
          <span data-teste="topo-quantidade">{fatos.quantidade}</span>
          <span data-teste="topo-prazo" className={fatos.prazo.atrasado ? 'acn-txt-erro' : undefined}>{fatos.prazo.texto}</span>
        </div>
        <div className="acn-cfg-linha">
          <span className="acn-ajuda">{fatos.identificacao}</span>
          <Botao pequeno icone={mdiPaperclip} data-teste="topo-anexos" onClick={() => setVendoAnexos(true)}
            title="Ver e anexar arquivos da OP">
            Anexos{lote ? ` da ${referencia.opl}` : ''} ({contagem ?? '…'})
          </Botao>
        </div>
        {children}
        {textos.length > 0 && (
          <div ref={refTextos} className={'acn-cfg-textos' + (aberto ? ' aberto' : '')} data-teste="topo-textos">
            {textos.map((t) => t.grupos.map((g, i) => (
              <div key={`${t.campo}-${i}`} className={'acn-cfg-texto' + (t.atencao ? ' acn-txt-erro' : '')}>
                <b>{t.atencao ? '⚠ ' : ''}{t.rotulo}{legendaDasUnidades(g, ops.length) ? ` (${legendaDasUnidades(g, ops.length)})` : ''}:</b> <Linkify text={g.texto} />
              </div>
            )))}
          </div>
        )}
        {(longo || cortado) && (
          <Botao pequeno variante="discreto" className="acn-cfg-mais" data-teste="topo-ver-tudo" onClick={() => setAberto((v) => !v)}>
            {aberto ? 'Recolher os textos' : 'Ver os textos inteiros'}
          </Botao>
        )}
      </section>
      {vendoAnexos && createPortal(<ModalAnexos opl={referencia} setor="PCP" currentUser={currentUser} onClose={() => { setVendoAnexos(false); recontar(); }} />, document.body)}
    </>
  );
}
