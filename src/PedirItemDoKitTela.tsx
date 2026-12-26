// A janela do "Pedir este item" (Almoxarifado, plano 2.1, 16/12/2026): quantidade (já vem o que falta), motivo obrigatório e para onde o pedido vai. Grava por PedirItemDoKitDados.ts.
import { useEffect, useRef, useState } from 'react';
import { Botao } from './Interface';
import { FaixaVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import './visual-novo-kit.css';
import { erroDoPedidoDoItem, faltaDaLinha, fmtQtdDoPedido, type LinhaDoKit } from './PedirItemDoKit';
import { lerItemDoPedido, pedirItemDoKit, type ResultadoDoPedido } from './PedirItemDoKitDados';
import { ehFabricacaoInterna } from './Estoque';
import { lerValorDigitado } from './LerValor';
import { diaDoPrazo } from './PedidoDaFaltaDaOp';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export function JanelaDePedirItem({ op, linha, usuario, onFechar, onPedido }: { op: Opl; linha: LinhaDoKit; usuario: UsuarioLogado; onFechar: () => void; onPedido: (r: ResultadoDoPedido) => void }) {
  const [quantidade, setQuantidade] = useState(() => String(faltaDaLinha(linha) || '').replace('.', ','));
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const travado = useRef(false);   // clique duplo: o ref vale na hora, o estado só no próximo desenho
  const [destino, setDestino] = useState<{ lido: boolean; setor: string; erro: string }>({ lido: false, setor: '', erro: '' });

  useEffect(() => {
    let vivo = true;
    void lerItemDoPedido(linha.item_id).then(({ item, erro: e }) => {
      if (vivo) setDestino({ lido: true, setor: item && ehFabricacaoInterna(item) ? String(item.setor_fabricante || '') : '', erro: e });
    });
    return () => { vivo = false; };
  }, [String(linha.item_id ?? '')]);

  const pedir = async () => {
    if (travado.current) return;
    const falta = erroDoPedidoDoItem({ quantidade, motivo });
    if (falta) { setErro(falta); return; }
    travado.current = true;
    setEnviando(true); setErro('');
    const r = await pedirItemDoKit({ op, linha, quantidade: lerValorDigitado(quantidade).valor as number, motivo, usuario });
    travado.current = false;
    setEnviando(false);
    if (!r.ok) { setErro(r.jaPedido ? `Este item já foi pedido para esta OP (${r.jaPedido}). Nada novo foi pedido.` : r.erro || 'Não foi possível pedir.'); return; }
    onPedido(r);
  };

  const prazo = diaDoPrazo(op.data_prevista_entrega);
  const unidade = String(linha.unidade ?? '');
  return (
    <JanelaVn nome="Pedir este item" teste="pedir-item" className="acn-alm-pedir" classeFundo="acn-est-sobre" tamanho="pequena" titulo={`Pedir este item — ${String(linha.nome ?? '')}`} sub={`OP ${String(op.opl ?? '')}`} onFechar={enviando ? undefined : onFechar}
      rodape={<>
        <Botao variante="primario" disabled={enviando} onClick={pedir}>{enviando ? 'Pedindo...' : 'Pedir'}</Botao>
        <Botao disabled={enviando} onClick={onFechar}>Cancelar</Botao>
      </>}>
      <div className="acn-alm-corpo">
        <div>
          OP {String(op.opl ?? '')}. Faltam {fmtQtdDoPedido(faltaDaLinha(linha))} {unidade} para fechar o kit.
          O PCP e o Compras são avisados, e a OP passa a esperar este material.
        </div>
        {destino.lido && !destino.erro && (
          <div data-teste="pedir-destino">
            <b>{destino.setor ? `Vai ao setor ${destino.setor}, que fabrica este item.` : 'Vai ao Compras, com a prioridade "OP parada".'}</b>
            {!destino.setor && (prazo ? ` Prazo: ${prazo.split('-').reverse().join('/')} (entrega da OP).` : ' Sem prazo: a OP ainda não tem data de entrega.')}
          </div>
        )}
        <div className="acn-alm-campo">
        <label className="acn-label" htmlFor="alm-pedir-qtd">Quantidade a pedir{unidade ? ` (${unidade})` : ''} *</label>
        <input id="alm-pedir-qtd" className="acn-input" inputMode="decimal" value={quantidade} onChange={(e) => { setQuantidade(e.target.value); setErro(''); }} />
        </div>
        <div className="acn-alm-campo">
        <label className="acn-label" htmlFor="alm-pedir-motivo">Motivo *</label>
        <textarea id="alm-pedir-motivo" className="acn-input" rows={2} autoFocus value={motivo} onChange={(e) => { setMotivo(e.target.value); setErro(''); }}
          placeholder="Ex.: acabou na prateleira; a caixa veio com menos" />
        </div>
        {erro && <FaixaVn tom="ruim">{erro}</FaixaVn>}
      </div>
    </JanelaVn>
  );
}
