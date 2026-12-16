// Aba "A conferir" do Almoxarifado: o material de OP cancelada ou devolvida que ainda está baixado (5.11, decidido pelo Matheus em 16/12/2026). Quem vê a prateleira diz quanto voltou.
import { useEffect, useRef, useState } from 'react';
import { mdiKeyboardReturn } from '@mdi/js';
import Icone from './Icone';
import { Botao, BotaoFechar, BotaoLink, Faixa, Selo } from './Interface';
import { confirmar, mostrarAviso } from './Feedback';
import { intervaloVisivel } from './IntervaloVisivel';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { podeGerirEstoque } from './Estoque';
import {
  camposIniciais, fmtSobra, montarDevolucao, perguntaDaDevolucao, perguntaSemDevolver, podeFicarGuardado, resumoDaSobra, situacaoDaSobra,
  type Devolucao, type OpComSobra,
} from './SobraDeOp';
import { decidirSobra, lerSobrasDeOp } from './SobraDeOpDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './cargadesaldo.css';

const A_CADA = 5 * 60 * 1000;   // cancelar ou devolver é raro; a leitura é uma função só e roda só com a tela à vista

export function PainelSobrasDeOp({ currentUser, onContagem, onMudou }: { currentUser: UsuarioLogado; onContagem?: (n: number | 'erro' | null) => void; onMudou: () => void }) {
  const pode = podeGerirEstoque(currentUser);
  const [lido, setLido] = useState(false);
  const [ops, setOps] = useState<OpComSobra[]>([]);
  const [erro, setErro] = useState('');
  const [conferindo, setConferindo] = useState<OpComSobra | null>(null);

  const recarregar = async () => {
    const r = await lerSobrasDeOp();
    // leitura recusada mantém a última lista lida e mostra a falha: nunca vale como "nada a conferir"
    if (r.erro) setErro(r.erro); else { setErro(''); setOps(r.ops); }
    setLido(true);
  };
  useEffect(() => {
    if (!pode) return undefined;
    void recarregar();
    const t = intervaloVisivel(() => { void recarregar(); }, A_CADA);
    return () => clearInterval(t);
  }, [pode]);
  // quem não gere o estoque não vê o painel, então a aba também não conta para ele
  useEffect(() => { onContagem?.(!pode ? 0 : erro ? 'erro' : !lido ? null : ops.length); }, [pode, lido, erro, ops]);

  if (!pode) return null;
  return (
    <>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void recarregar(); }}>Tentar de novo</Botao>}>Não foi possível ler o material de OPs canceladas ou devolvidas: {erro}</Faixa>}
      {ops.length > 0 && (
        <div className="sec-card" data-painel="sobras">
          <div className="sec-hdr acn-eng-hdr-erro">
            <span className="acn-alm-titulo"><Icone path={mdiKeyboardReturn} size={16} /> Material de OP cancelada ou devolvida ({ops.length})</span>
          </div>
          <div className="sec-body">
            <div className="acn-ajuda acn-alm-espaco">
              O estoque já baixou este material para a OP. Diga o que voltou para a prateleira; o que não voltar continua fora do saldo.
            </div>
            {ops.map((o) => (
              <div key={o.opl_id} className="acn-alm-pend">
                <div className="acn-alm-pend-titulo">
                  {o.excluida ? <b>{o.opl}</b> : <BotaoLink onClick={() => abrirOpPeloEndereco(o.opl)}>{o.opl}</BotaoLink>}
                  <Selo familia={podeFicarGuardado(o) ? 'atencao' : 'erro'} ponto={false}>{situacaoDaSobra(o)}</Selo>
                  <span className="acn-ajuda">{o.cliente || '—'}</span>
                </div>
                <div className="acn-ajuda acn-alm-espaco">{resumoDaSobra(o)}</div>
                <Botao variante="primario" pequeno onClick={() => setConferindo(o)}>CONFERIR O QUE VOLTOU</Botao>
              </div>
            ))}
          </div>
        </div>
      )}
      {conferindo && (
        <JanelaDaSobra op={conferindo} usuario={currentUser} onFechar={() => setConferindo(null)}
          onFeito={(mexeuNoEstoque) => { setConferindo(null); void recarregar(); if (mexeuNoEstoque) onMudou(); }}
          onMudouDeEtapa={(motivo) => { setConferindo(null); mostrarAviso(motivo, 'erro'); void recarregar(); }} />
      )}
    </>
  );
}

function JanelaDaSobra({ op, usuario, onFechar, onFeito, onMudouDeEtapa }: {
  op: OpComSobra; usuario: UsuarioLogado; onFechar: () => void; onFeito: (mexeuNoEstoque: boolean) => void; onMudouDeEtapa: (motivo: string) => void;
}) {
  const [campos, setCampos] = useState<Record<string, string>>(() => camposIniciais(op));
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  const travado = useRef(false);   // clique duplo: o ref vale na hora, o estado só no próximo desenho

  const gravar = async (linhas: Devolucao['linhas'], pergunta: string) => {
    if (travado.current) return;
    travado.current = true;
    try {
      if (!(await confirmar(pergunta))) return;
      setGravando(true); setErro('');
      const r = await decidirSobra(op.opl_id, linhas, usuario);
      if (!r.ok) {
        if (r.reler) onMudouDeEtapa(r.erro || 'A OP mudou. A lista foi atualizada.');
        else setErro(`Não foi possível gravar: ${r.erro}`);
        return;
      }
      mostrarAviso(linhas.length ? `Devolvido ao estoque (OP ${op.opl}).` : `Anotado: o estoque não mudou (OP ${op.opl}).`, 'ok');
      onFeito(linhas.length > 0);
    } finally { travado.current = false; setGravando(false); }
  };

  const devolver = () => {
    const d = montarDevolucao(op, campos);
    if (d.erro) { setErro(d.erro); return; }
    setErro('');
    void gravar(d.linhas, perguntaDaDevolucao(op, d.linhas));
  };

  return (
    <div className="modal-overlay acn-est-sobre">
      <div className="modal-box acn-modal-cadastro acn-carga-jan acn-sobra-jan" role="dialog" aria-label={`O que voltou da OP ${op.opl}`}>
        <div className="acn-modal-cab">
          <span className="modal-title">O que voltou — OP {op.opl}</span>
          <BotaoFechar onClick={onFechar} />
        </div>
        <div className="acn-modal-corpo">
          <p className="acn-carga-texto">
            {situacaoDaSobra(op)}{op.cliente ? ` · ${op.cliente}` : ''}. A quantidade já vem com tudo o que foi baixado: ajuste para o que está mesmo de volta na prateleira.
          </p>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Item</th><th>Baixado</th><th>Voltou</th></tr></thead>
              <tbody>
                {op.itens.map((i) => (
                  <tr key={i.item_id}>
                    <td><b>{i.codigo || '—'}</b> {i.nome}</td>
                    <td>{fmtSobra(i.quantidade)} {i.unidade || 'un'}</td>
                    <td><input className="acn-input acn-sobra-qtd" inputMode="decimal" aria-label={`Quanto voltou de ${i.nome}`} value={campos[i.item_id] ?? ''}
                      onChange={(e) => { setCampos((c) => ({ ...c, [i.item_id]: e.target.value })); setErro(''); }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {erro && <Faixa tom="erro">{erro}</Faixa>}
        </div>
        <div className="acn-modal-rodape acn-carga-rodape">
          <Botao disabled={gravando} onClick={onFechar}>Cancelar</Botao>
          <Botao disabled={gravando} onClick={() => { setErro(''); void gravar([], perguntaSemDevolver(op)); }}>{podeFicarGuardado(op) ? 'Fica guardado com a OP' : 'Nada voltou'}</Botao>
          <Botao variante="primario" disabled={gravando} onClick={devolver}>{gravando ? 'Gravando...' : 'Devolver ao estoque'}</Botao>
        </div>
      </div>
    </div>
  );
}
