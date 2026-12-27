// O roteiro de montagem na OP (R2, 27/12/2026): a janela em que quem monta segue e marca as etapas, e o resumo no detalhe da Adaptação. Marcar não trava nada (D2).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiCheckCircleOutline, mdiFormatListChecks } from '@mdi/js';
import { Botao, Faixa } from './Interface';
import Icone from './Icone';
import { ParteVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { ImagemPrivada, LinkDeArquivo } from './ArquivoPrivadoTela';
import { mostrarAviso } from './Feedback';
import { podeMarcarRoteiro } from './utils/permissoes';
import { tempoTexto } from './RoteiroMontagem';
import { ETAPAS_QUE_MARCAM, montarRoteiroDaOp, type MarcaDoRoteiro } from './RoteiroDaOp';
import { lerBaseDoRoteiroDaOp, lerMarcasDoRoteiro, marcarEtapaDoRoteiro, type BaseDoRoteiroDaOp } from './RoteiroDaOpDados';
import type { Opl } from './OpTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import './roteiro.css';

/** O detalhe aberto ao lado relê a contagem quando a janela marca. */
export const EVENTO_ROTEIRO_MARCADO = 'acn:roteiro-marcado';

const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function useRoteiroDaOp(opl: Opl, setor: string) {
  const [base, setBase] = useState<BaseDoRoteiroDaOp | null>(null);
  const [marcas, setMarcas] = useState<MarcaDoRoteiro[]>([]);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const pedido = useRef(0);
  const oplRef = useRef(opl);
  oplRef.current = opl;
  // a lista da Adaptação se relê sozinha e troca o objeto da OP: só o que muda o roteiro faz ler de novo
  const chave = `${opl.id}|${opl.veiculo_id || ''}|${JSON.stringify(opl.itens_vendidos || [])}|${setor}`;

  const ler = useCallback(async () => {
    const meu = ++pedido.current;
    setLendo(true);
    const b = await lerBaseDoRoteiroDaOp(oplRef.current, setor);
    const m = b.base?.etapas.length ? await lerMarcasDoRoteiro(String(oplRef.current.id)) : { marcas: [], erro: '' };
    if (meu !== pedido.current) return;
    setLendo(false);
    if (b.erro || m.erro) { setErro(b.erro || m.erro); return; }
    setErro(''); setBase(b.base); setMarcas(m.marcas);
  }, [setor]);
  useEffect(() => { setBase(null); setMarcas([]); setErro(''); ler(); }, [chave, ler]);

  const relerMarcas = useCallback(async () => {
    const m = await lerMarcasDoRoteiro(String(oplRef.current.id));
    if (m.erro) { setErro(m.erro); return; }
    setMarcas(m.marcas);
  }, []);
  const roteiro = useMemo(() => (base ? montarRoteiroDaOp(base.linhas, base.etapas, marcas) : null), [base, marcas]);
  return { roteiro, erro, lendo, ler, relerMarcas };
}

export function JanelaDoRoteiro({ opl, setor, currentUser, onClose }: { opl: Opl; setor: string; currentUser: UsuarioLogado; onClose: () => void }) {
  const { roteiro, erro, lendo, ler, relerMarcas } = useRoteiroDaOp(opl, setor);
  const [gravando, setGravando] = useState('');
  const podeMarcar = podeMarcarRoteiro(currentUser);
  const emProducao = ETAPAS_QUE_MARCAM.includes(String(opl._statusReal ?? opl.status_geral));

  const marcar = async (etapaId: string, marcado: boolean) => {
    if (gravando) return;
    setGravando(etapaId);
    const r = await marcarEtapaDoRoteiro(String(opl.id), etapaId, marcado);
    if (r.erro) { mostrarAviso(r.erro, 'erro'); if (r.reler) await ler(); }
    else { await relerMarcas(); window.dispatchEvent(new CustomEvent(EVENTO_ROTEIRO_MARCADO, { detail: String(opl.id) })); }
    setGravando('');
  };

  return (
    <JanelaVn titulo={`Roteiro de montagem — OP ${opl.opl}`} sub={String(opl.modelo || opl.tipo_projeto || '')} tamanho="media" onFechar={onClose} teste="roteiro-da-op"
      rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <div className="acn-rot-op" data-acn-imediato>
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o roteiro desta OP ({erro}).</Faixa>}
        {!erro && lendo && !roteiro && <div className="acn-ajuda">Lendo o roteiro…</div>}
        {!erro && !lendo && !opl.veiculo_id && <div className="acn-ajuda">Esta OP não tem veículo do catálogo: não há roteiro.</div>}
        {!erro && roteiro && (
          <>
            {roteiro.total > 0 && (
              <div className="acn-rot-op-resumo" data-teste="roteiro-resumo">
                <b>{roteiro.marcadas} de {roteiro.total} etapa(s) marcada(s)</b>
                <span>previsto {tempoTexto(roteiro.minutos)}{roteiro.semTempo ? ` (+ ${roteiro.semTempo} sem tempo)` : ''}</span>
              </div>
            )}
            {!emProducao && roteiro.total > 0 && <Faixa tom="atencao">Para marcar as etapas, inicie a produção.</Faixa>}
            {roteiro.itens.map(i => (
              <ParteVn key={i.item_id} titulo={<>{i.nome}{i.quantidade > 1 && <span className="acn-rot-qtd"> ×{i.quantidade}</span>}</>} extra={<span className="acn-ajuda">{i.etapas.filter(e => e.marca).length}/{i.etapas.length}</span>}>
                <ol className="acn-rot-op-lista">
                  {i.etapas.map((e, n) => (
                    <li key={e.id} className={'acn-rot-op-etapa' + (e.marca ? ' feita' : '')} data-teste="roteiro-etapa-da-op">
                      <label className="acn-rot-check">
                        <input type="checkbox" checked={!!e.marca} disabled={!podeMarcar || !emProducao || !!gravando} onChange={ev => marcar(e.id, ev.target.checked)}
                          aria-label={`Etapa ${n + 1} de ${i.nome}`} />
                        <span className="acn-rot-num">{n + 1}</span>
                      </label>
                      <div className="acn-rot-texto">
                        <div>{e.texto}</div>
                        <div className="acn-rot-meta">
                          {e.materiais.map(m => <span key={m.item_id} className="acn-rot-mat">{m.codigo ? `${m.codigo} — ` : ''}{m.nome}</span>)}
                          {e.tempo_min != null && <span>{tempoTexto(e.tempo_min)}</span>}
                        </div>
                        {e.marca && <div className="acn-rot-marcada"><Icone path={mdiCheckCircleOutline} size={15} />{e.marca.por || 'alguém'} em {quando(e.marca.em)}</div>}
                        {e.foto && <LinkDeArquivo valor={e.foto} nome={`roteiro-${opl.opl}-etapa-${n + 1}.jpg`} foto><ImagemPrivada valor={e.foto} className="acn-rot-foto" alt={`Foto da etapa ${n + 1}`} /></LinkDeArquivo>}
                      </div>
                    </li>
                  ))}
                </ol>
              </ParteVn>
            ))}
            {!roteiro.total && <div className="acn-ajuda">A Engenharia ainda não escreveu o roteiro dos itens desta OP neste carro.</div>}
            {roteiro.semRoteiro.length > 0 && roteiro.total > 0 && <div className="acn-ajuda">Sem roteiro neste carro: {roteiro.semRoteiro.join(', ')}.</div>}
          </>
        )}
      </div>
    </JanelaVn>
  );
}

/** O resumo no detalhe da OP (visão Lista): quantas etapas e o botão de abrir. OP sem veículo do catálogo não mostra nada. */
export function RoteiroNoDetalhe({ opl, setor, onAbrir }: { opl: Opl; setor: string; onAbrir: () => void }) {
  const { roteiro, erro, lendo, ler, relerMarcas } = useRoteiroDaOp(opl, setor);
  useEffect(() => {
    const ouvir = (ev: Event) => { if ((ev as CustomEvent).detail === String(opl.id)) relerMarcas(); };
    window.addEventListener(EVENTO_ROTEIRO_MARCADO, ouvir);
    return () => window.removeEventListener(EVENTO_ROTEIRO_MARCADO, ouvir);
  }, [opl.id, relerMarcas]);
  if (!opl.veiculo_id) return null;
  return (
    <ParteVn titulo="Roteiro de montagem">
      <div className="acn-pcp-caixa acn-rot-no-detalhe" data-teste="roteiro-no-detalhe">
        {erro ? <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o roteiro ({erro}).</Faixa>
          : lendo && !roteiro ? <span className="acn-ajuda">Lendo…</span>
          : !roteiro?.total ? <span className="acn-ajuda">Sem roteiro escrito para os itens desta OP neste carro.</span>
          : <span><b>{roteiro.marcadas} de {roteiro.total}</b> etapa(s) marcada(s) · previsto {tempoTexto(roteiro.minutos)}</span>}
        {!erro && !!roteiro?.total && <Botao pequeno icone={mdiFormatListChecks} onClick={onAbrir}>Abrir o roteiro</Botao>}
      </div>
    </ParteVn>
  );
}
