// A nota de remessa do carro dentro da janela da OP (16/12/2026, pedido do setor financeiro): quando a nota chega antes, o Comercial anexa aqui; a situação do retorno aparece para todos.
// Só informa: OP sem nota não trava nada. Nenhum valor em reais.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { mdiPaperclip } from '@mdi/js';
import { Botao, Faixa, Selo, diaBR } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { montarLinhas, normalizarChassi, ROTULO_DA_NATUREZA, ROTULO_DA_SITUACAO, URGENTES, type LinhaDeVeiculo } from './FiscalVeiculos';
import { lerVeiculos, lerNotaDeRemessa, avisosDaRemessa, anexarRemessaNaOp } from './FiscalVeiculosDados';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** Só o carro que vem para a fábrica tem nota de remessa (adaptação na matriz, ou OP antiga sem fluxo que já tem chassi). */
export const opTemRemessa = (opl: Opl) => opl.fluxo_entrega === 'adaptacao_matriz' || (!opl.fluxo_entrega && !!normalizarChassi(opl.chassi));

export default function QuadroRemessaDaOp({ opl, currentUser }: { opl: Opl; currentUser: UsuarioLogado }) {
  const [linhas, setLinhas] = useState<LinhaDeVeiculo[] | null>(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const mostra = opTemRemessa(opl);
  const chassiDaOp = normalizarChassi(opl.chassi);

  const ler = useCallback(async () => {
    const r = await lerVeiculos(opl.id);
    setErro(r.erro);
    if (r.dados) setLinhas(montarLinhas(r.dados).filter(l => l.situacao !== 'remessa_cancelada' && (l.op?.id === opl.id || (!!chassiDaOp && l.chassi === chassiDaOp))));
  }, [opl.id, chassiDaOp]);
  useEffect(() => { if (mostra) void ler(); }, [mostra, ler]);

  if (!mostra) return null;

  const anexar = async (arquivo: File) => {
    if (enviando) return;
    setEnviando(true);
    try {
      const lida = await lerNotaDeRemessa(arquivo);
      if (!lida.nota) { mostrarAviso(lida.erro, 'erro'); return; }
      const avisos = avisosDaRemessa(lida.nota, opl);
      if (avisos.length && !await confirmar(`${avisos.join('\n')}\n\nAnexar mesmo assim?`)) return;
      const r = await anexarRemessaNaOp(arquivo, lida.nota, opl, currentUser);
      if (!r.ok) mostrarAviso(r.erro, 'erro');
      else mostrarAviso(`Nota de remessa ${lida.nota.numero || ''} anexada (${r.carros} carro${r.carros > 1 ? 's' : ''}).`, 'ok');
      await ler();
    } finally {
      setEnviando(false);
      if (campo.current) campo.current.value = '';
    }
  };

  return (
    <div className="acn-opl-bloco">
      <span className="acn-opl-rot">Nota de remessa do carro</span>
      {erro && <Faixa tom="erro">Não consegui ler a nota de remessa: {erro}</Faixa>}
      {!erro && linhas === null && <div className="acn-ajuda">Lendo…</div>}
      {linhas?.length === 0 && <div className="acn-ajuda">Nenhuma nota de remessa no sistema para este carro.</div>}
      {linhas?.map(l => (
        <div key={l.id}>
          <Selo familia={l.situacao === 'retornado' ? 'ok' : URGENTES.includes(l.situacao) ? 'erro' : 'atencao'}>{ROTULO_DA_SITUACAO[l.situacao]}</Selo>{' '}
          Remessa nº {l.numero || '—'}{l.dia && ` de ${diaBR(l.dia)}`} · {ROTULO_DA_NATUREZA[l.natureza]}{l.emitente && ` · ${l.emitente}`}
          {l.retorno && <span> · retorno nº {l.retorno.numero} de {diaBR(l.retorno.dia)}</span>}
          {l.arquivo && <> <LinkDeArquivo valor={l.arquivo} nome={`remessa-${l.numero || l.chassi}`}>ver arquivo</LinkDeArquivo></>}
        </div>
      ))}
      <input ref={campo} type="file" accept=".xml,.pdf" className="acn-nop-oculto" aria-label="Arquivo da nota de remessa" onChange={e => { const f = e.target.files?.[0]; if (f) void anexar(f); }} />
      <Botao pequeno icone={mdiPaperclip} onClick={() => campo.current?.click()} disabled={enviando}>{enviando ? 'Anexando…' : 'Anexar nota de remessa (XML ou PDF)'}</Botao>
    </div>
  );
}
