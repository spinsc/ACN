// Faixa vermelha "a OP espera cotação e não há pedido de frete" (sobra do item 0.4 do Almoxarifado, 16/12/2026). Vale no Almoxarifado e no Telecom (mesma tela).
// Não tem relógio próprio: relê quando a fila relê (`ciclo`).
import React, { useEffect, useRef, useState } from 'react';
import { Faixa, Botao } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import { barradaPorPausa } from './PausaDaOp';
import { motivoQueNaoAbre, perguntaDoPedido, textoDoSemPedido, type SemPedido, type PedidoQueFaltava } from './FreteSemPedido';
import { lerSemPedido, abrirPedidoQueFaltava, type LeituraDoSemPedido } from './FreteSemPedidoDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

type Props = {
  setor: string;
  currentUser: UsuarioLogado;
  /** Sobe a cada leitura da fila. */
  ciclo: number;
  /** OPs que já estão na faixa "Tentar de novo" desta sessão. */
  naFaixa: readonly string[];
  /** Depois de o pedido abrir: histórico e aviso à Logística, pela tela dona. */
  aoAbrir: (op: Opl, pedido: PedidoQueFaltava) => Promise<void>;
};

const NADA: LeituraDoSemPedido = { lista: [], comRemessa: new Set(), erro: '' };

export default function FretesSemPedido({ setor, currentUser, ciclo, naFaixa, aoAbrir }: Props) {
  const [leitura, setLeitura] = useState<LeituraDoSemPedido>(NADA);
  const [abrindo, setAbrindo] = useState('');
  const pedido = useRef(0);
  const trava = useRef(false);
  const chaveNaFaixa = naFaixa.join(',');

  const ler = async () => {
    const vez = ++pedido.current;
    const r = await lerSemPedido(setor, new Set(chaveNaFaixa ? chaveNaFaixa.split(',') : []));
    if (vez === pedido.current) setLeitura(r);
  };

  useEffect(() => { if (ciclo) void ler(); }, [setor, ciclo, chaveNaFaixa]);   // eslint-disable-line react-hooks/exhaustive-deps

  const abrir = async (s: SemPedido) => {
    if (trava.current) return;
    trava.current = true;
    try {
      if (await barradaPorPausa([s.op])) return;
      if (!await confirmar(perguntaDoPedido(s))) return;
      setAbrindo(String(s.op.id));
      const r = await abrirPedidoQueFaltava(s, currentUser);
      if (r.situacao === 'erro') { mostrarAviso(`Não foi possível abrir o pedido de frete da OP ${s.op.opl}: ${r.erro}.`, 'erro'); return; }
      if (r.situacao === 'ja_tinha') mostrarAviso(`A OP ${s.op.opl} já tem pedido de frete aberto; nada foi criado.`, 'atencao');
      else if (r.situacao === 'mudou') mostrarAviso(`A OP ${s.op.opl} mudou de etapa; nada foi criado.`, 'atencao');
      else { await aoAbrir(s.op, r.pedido); mostrarAviso(`Pedido de frete da OP ${s.op.opl} aberto: a Logística já pode cotar.`, 'ok'); }
      await ler();
    } finally {
      trava.current = false;
      setAbrindo('');
    }
  };

  return (
    <>
      {leitura.erro && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void ler(); }}>Tentar de novo</Botao>}>
          Não foi possível conferir se há OP esperando frete sem pedido aberto ({leitura.erro}). Isso não quer dizer que não haja.
        </Faixa>
      )}
      {leitura.lista.map(s => {
        const id = String(s.op.id);
        const porque = motivoQueNaoAbre(s, leitura.comRemessa.has(id));
        return (
          <div key={id} className="acn-fsp" data-teste="frete-sem-pedido">
            <Faixa tom="erro" acao={porque ? undefined : <Botao pequeno disabled={abrindo === id} onClick={() => { void abrir(s); }}>{abrindo === id ? 'Abrindo...' : 'Abrir o pedido de frete'}</Botao>}>
              {textoDoSemPedido(s)}{porque ? ` ${porque}` : ''}
            </Faixa>
          </div>
        );
      })}
    </>
  );
}
