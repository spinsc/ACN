// Na janela da OP devolvida ao Comercial (a que abre pelo aviso das Menções, pela busca ou por qualquer tela): o motivo e, para quem tem a aba Comercial,
// "Editar e reenviar" e "Reenviar" (PLANO_COMERCIAL 6.1; decisão do Matheus, 25/12/2026).
import { useEffect, useState } from 'react';
import { mdiPencilOutline, mdiUndoVariant } from '@mdi/js';
import { Botao } from './Interface';
import { FaixaVn } from './VisualNovo';
import { mostrarAviso } from './Feedback';
import { lerDevolucoes, reenviarDevolvida } from './ReenvioDaDevolvida';
import { destinoDaDevolucao, motivoDaDevolucao, podeCorrigirNoComercial } from './ReenvioRegras';
import type { DevolucaoDaOp } from './ReenvioRegras';
import { listaEmTexto } from './OpObrigatorios';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';

/** Leva ao Comercial com a janela "Editar a OP" desta OP (a janela da OP se fecha sozinha quando o endereço muda). */
export function abrirEdicaoNoComercial(opId: string) {
  window.__acnDeepLink = { contexto: 'crm_editar_op', contextoId: opId };
  window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'crm', depois: { nome: 'acn:abrir-registro' } } }));
}

export function DevolucaoNaOp({ op, currentUser, onMudou, onAoFiscal }: { op: Opl; currentUser: UsuarioLogado; onMudou: () => void; onAoFiscal: () => void }) {
  const [dev, setDev] = useState<DevolucaoDaOp | null | undefined>(undefined);   // undefined = ainda lendo ou não leu
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const devolvida = op.status_geral === 'Devolvida Comercial';

  useEffect(() => {
    if (!devolvida) return;
    let vale = true;
    void lerDevolucoes([op.id]).then((r) => { if (vale) { setErro(r.erro); setDev(r.porOp ? r.porOp[op.id] ?? null : undefined); } });
    return () => { vale = false; };
  }, [op.id, devolvida]);

  if (!devolvida) return null;
  const pode = podeCorrigirNoComercial(currentUser);
  const lido = dev !== undefined && !erro;
  const destino = lido ? destinoDaDevolucao(op, dev) : null;
  const titulo = dev ? `Devolvida ao Comercial pelo ${dev.setor || 'setor não registrado'}${dev.usuario_nome ? ` · ${dev.usuario_nome}` : ''}` : 'Devolvida ao Comercial';

  const reenviar = async () => {
    if (enviando || !destino) return;
    if (destino.setor === 'Fiscal') { onAoFiscal(); return; }
    setEnviando(true);
    try {
      const r = await reenviarDevolvida({ op, devolucao: dev, usuario: currentUser });
      if (r.tipo === 'faltando') mostrarAviso(`A OP ${op.opl} ainda não pode seguir para ${r.para}\nFaltam: ${listaEmTexto(r.faltam)}. Use "Editar e reenviar".`, 'atencao');
      else if (r.tipo === 'erro') mostrarAviso(r.frase, 'erro');
      else if (r.tipo === 'mudou') { mostrarAviso('Esta OP já mudou de situação.', 'atencao'); onMudou(); }
      else if (r.tipo === 'feito') {
        mostrarAviso(`OP ${op.opl} reenviada para ${r.para}.`, 'ok');
        if (r.avisos.length) mostrarAviso(`A OP foi reenviada, mas ${r.avisos.join(' e ')}.`, 'atencao');
        onMudou();
      }
    } finally { setEnviando(false); }
  };

  return (
    <div data-teste="devolvida-na-op">
      <FaixaVn tom="ruim" titulo={titulo}
        acao={pode && (
          <div className="acn-jop-devolvida-acoes">
            <Botao variante="primario" icone={mdiPencilOutline} onClick={() => abrirEdicaoNoComercial(op.id)}>Editar e reenviar</Botao>
            {destino && <Botao icone={mdiUndoVariant} disabled={enviando} onClick={() => void reenviar()}>{enviando ? 'Enviando...' : `Reenviar para ${destino.para}`}</Botao>}
          </div>
        )}>
        Motivo: {motivoDaDevolucao(op)}
        {erro && <div>Não foi possível ler quem devolveu ({erro}).</div>}
      </FaixaVn>
    </div>
  );
}
