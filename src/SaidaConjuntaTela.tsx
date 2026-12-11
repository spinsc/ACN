// As peças de tela da saída conjunta de OPs de envio (11/12/2026): o selo das filas, a janela do Comercial (pedir, incluir, tirar, desfazer),
// a faixa dentro da OP e o quadro dos grupos abertos na Logística (registrar a saída). Regras em SaidaConjunta.ts; quem grava é o banco.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiTruckFastOutline, mdiPlus, mdiCheck, mdiLinkVariantOff, mdiHistory } from '@mdi/js';
import Icone from './Icone';
import { Botao, BotaoFechar, Faixa, Selo } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { podePedirSaidaConjunta, podeRegistrarSaidaConjunta } from './utils/permissoes';
import {
  avisoDeMistura, candidataCombina, ehFob, erroDoMotivo, erroDoPedido, membrosDoGrupo, ordenarCandidatas, prontidaoDaSaida, textoDoDestino, textoDoEstado,
  type CandidataDaSaida, type SaidaConjunta,
} from './SaidaConjunta';
import {
  criarSaidaConjunta, desfazerSaidaConjunta, incluirNaSaidaConjunta, lerCandidatasDaSaida, lerSaidaDaOp, lerSaidaPorId, registrarSaidaDoGrupo, tirarDaSaidaConjunta,
} from './SaidaConjuntaDados';
import type { UsuarioLogado } from './UsuarioLogado';
import './saidaconjunta.css';

type OpBase = { id: string; opl?: string | null; cliente_nome?: string | null; destino_cidade?: string | null; destino_uf?: string | null; saida_conjunta_id?: unknown; saida_conjunta_pronta_em?: unknown };
const dataHora = (t: unknown): string => (t ? new Date(String(t)).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const SITUACAO: Record<string, string> = { aberta: 'aberta', saiu: 'saiu', desfeita: 'desfeita' };

/** O selo das filas e da lista de OPs: a OP sai no mesmo dia que outras. */
export function SeloSaidaConjunta({ op }: { op: { [campo: string]: unknown } | null | undefined }) {
  if (!op?.saida_conjunta_id) return null;
  const embalada = !!op.saida_conjunta_pronta_em;
  return (
    <span className="acn-sc-selo" data-teste="selo-saida-conjunta">
      <Selo familia="info" ponto={false} title={embalada
        ? 'Saída conjunta: a OP já foi embalada (frete do cliente) e segue junto com as outras OPs do grupo.'
        : 'Saída conjunta: esta OP sai no mesmo dia que outras OPs (cada uma com a sua embalagem e o seu frete). Abra a OP para ver o grupo.'}>
        <Icone path={mdiTruckFastOutline} size={13} /> {embalada ? 'EMBALADA · SAI COM O GRUPO' : 'SAI JUNTO'}
      </Selo>
    </span>
  );
}

/** Registrar a saída do grupo (a Logística): pergunta antes e diz o que aconteceu. Devolve se registrou. */
export async function registrarSaidaComPergunta(saida: SaidaConjunta): Promise<boolean> {
  const vivas = membrosDoGrupo(saida).filter(m => m.estado === 'pronta');
  const comFrete = vivas.filter(m => !ehFob(m)).length;
  if (!await confirmar(`Registrar a saída do grupo ${saida.numero}?\n\nSaem hoje, juntas: ${vivas.map(m => m.opl).join(', ')}.`
    + (comFrete ? `\nOs fretes de ${comFrete} OP(s) passam a "Em trânsito" agora.` : '')
    + '\nTodas seguem para a liberação comercial (ou para o Fiscal, se o faturamento foi antecipado).')) return false;
  const r = await registrarSaidaDoGrupo(saida.id);
  if (!r.ok) { mostrarAviso(`Não foi possível registrar a saída do grupo: ${r.erro}`, 'erro'); return false; }
  mostrarAviso(`Saída do grupo ${saida.numero} registrada: ${(r.dados?.liberadas || []).join(', ')} seguiram juntas${r.dados?.fretes ? ` (${r.dados.fretes} frete(s) em trânsito)` : ''}.`, 'ok');
  return true;
}

/** A lista das OPs que podem entrar, com busca e caixinhas. `fixas` = já marcadas e travadas (a OP de partida). */
function EscolhaDeOps({ candidatas, marcadas, fixas, aoMudar, base }: {
  candidatas: CandidataDaSaida[]; marcadas: Set<string>; fixas: Set<string>; aoMudar: (s: Set<string>) => void; base: OpBase | null;
}) {
  const [busca, setBusca] = useState('');
  const lista = useMemo(() => ordenarCandidatas(candidatas, base).filter(c => fixas.has(c.id) || marcadas.has(c.id) || candidataCombina(c, busca)), [candidatas, base, busca, marcadas, fixas]);
  const trocar = (id: string) => { if (fixas.has(id)) return; const n = new Set(marcadas); if (n.has(id)) n.delete(id); else n.add(id); aoMudar(n); };
  return (
    <div className="acn-sc-escolha">
      <input className="acn-input" type="search" placeholder="Buscar por OP, cliente ou destino…" aria-label="Buscar OPs" value={busca} onChange={e => setBusca(e.target.value)} />
      {lista.length === 0
        ? <div className="acn-empty">{candidatas.length ? 'Nenhuma OP com esta busca.' : 'Nenhuma outra OP de envio de material pode entrar agora.'}</div>
        : (
          <div className="acn-rolagem acn-sc-lista">
            <table className="acn-tabela acn-densa acn-tab-livre">
              <thead><tr><th aria-label="Escolher" /><th>OP</th><th>Cliente</th><th>Destino</th><th>Etapa</th><th>Frete</th></tr></thead>
              <tbody>
                {lista.map(c => (
                  <tr key={c.id} data-candidata={c.opl} className={marcadas.has(c.id) ? 'acn-sc-marcada' : undefined} onClick={() => trocar(c.id)}>
                    <td><input type="checkbox" checked={marcadas.has(c.id)} disabled={fixas.has(c.id)} onChange={() => trocar(c.id)} onClick={e => e.stopPropagation()} aria-label={`Escolher a OP ${c.opl}`} /></td>
                    <td><strong>{c.opl}</strong>{fixas.has(c.id) && <span className="acn-fraco"> (esta)</span>}</td>
                    <td className="acn-texto-medio">{c.cliente_nome || '—'}</td>
                    <td>{textoDoDestino(c) || '—'}</td>
                    <td><Selo status={c.status_geral} /></td>
                    <td>{c.frete_responsavel || <span className="acn-fraco">não respondido</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

/** A janela da saída conjunta: pedir (OP sem grupo), ver e mexer no grupo aberto, ou ver o histórico de um grupo que já saiu ou foi desfeito. */
export function JanelaDaSaidaConjunta({ op, grupoId, currentUser, onClose, onMudou }: {
  op?: OpBase | null; grupoId?: string | null; currentUser: UsuarioLogado; onClose: () => void; onMudou?: () => void;
}) {
  const [saida, setSaida] = useState<SaidaConjunta | null>(null);
  const [lida, setLida] = useState(false);
  const [erro, setErro] = useState('');
  const [candidatas, setCandidatas] = useState<CandidataDaSaida[] | null>(null);
  const [erroCand, setErroCand] = useState('');
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(op?.id ? [String(op.id)] : []));
  const [obs, setObs] = useState('');
  const [incluindo, setIncluindo] = useState(false);
  const [novoPedido, setNovoPedido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  const podePedir = podePedirSaidaConjunta(currentUser);
  const podeRegistrar = podeRegistrarSaidaConjunta(currentUser);

  const ler = useCallback(async () => {
    setErro('');
    const r = grupoId ? await lerSaidaPorId(grupoId) : op?.id ? await lerSaidaDaOp(String(op.id)) : { saida: null, erro: '' };
    setSaida(r.saida); setErro(r.erro); setLida(true);
  }, [grupoId, op?.id]);
  const lerCandidatas = useCallback(async () => {
    setErroCand('');
    const r = await lerCandidatasDaSaida();
    setCandidatas(r.candidatas); setErroCand(r.erro);
  }, []);
  useEffect(() => { void ler(); }, [ler]);

  const aberta = saida?.situacao === 'aberta';
  const pedindo = lida && !erro && (!saida || (!aberta && novoPedido));
  useEffect(() => { if ((pedindo || incluindo) && candidatas == null) void lerCandidatas(); }, [pedindo, incluindo, candidatas, lerCandidatas]);

  const fixas = useMemo(() => new Set(pedindo && op?.id ? [String(op.id)] : []), [pedindo, op?.id]);
  const estaEntre = !op?.id || !candidatas || candidatas.some(c => c.id === String(op.id));
  const escolhidas = (candidatas || []).filter(c => marcadas.has(c.id));
  const mistura = avisoDeMistura(pedindo || !saida ? escolhidas : [...membrosDoGrupo(saida), ...escolhidas]);

  const executar = async (acao: () => Promise<void>) => {
    if (trava.current) return;
    trava.current = true; setSalvando(true);
    try { await acao(); } finally { trava.current = false; setSalvando(false); }
  };

  const pedir = () => executar(async () => {
    const e = erroDoPedido(marcadas.size);
    if (e) { mostrarAviso(e, 'atencao'); return; }
    const r = await criarSaidaConjunta([...marcadas], obs);
    if (!r.ok) { mostrarAviso(`Não foi possível pedir a saída conjunta: ${r.erro}`, 'erro'); if (r.reler) void lerCandidatas(); return; }
    mostrarAviso(`Saída conjunta ${r.dados?.numero || ''} pedida: as ${marcadas.size} OPs saem no mesmo dia, cada uma com a sua embalagem e o seu frete.`, 'ok');
    setNovoPedido(false); setCandidatas(null); setMarcadas(new Set());
    await ler(); onMudou?.();
  });

  const incluir = () => executar(async () => {
    if (!saida || !marcadas.size) return;
    const r = await incluirNaSaidaConjunta(saida.id, [...marcadas]);
    if (!r.ok) { mostrarAviso(`Não foi possível incluir: ${r.erro}`, 'erro'); if (r.reler) { void lerCandidatas(); void ler(); } return; }
    mostrarAviso(`${marcadas.size} OP(s) incluída(s) na saída conjunta ${saida.numero}.`, 'ok');
    setIncluindo(false); setCandidatas(null); setMarcadas(new Set());
    await ler(); onMudou?.();
  });

  const tirar = (opId: string, opl: string) => executar(async () => {
    if (!saida) return;
    const vivas = membrosDoGrupo(saida).length;
    const motivo = await pedirTexto(`Tirar a OP ${opl} da saída conjunta ${saida.numero}? Diga o motivo (pelo menos 5 letras).`
      + (vivas <= 2 ? `\n\nO grupo fica só com uma OP e será desfeito.` : '')
      + '\n\nSe a OP já foi embalada com frete do cliente, ela segue para a liberação comercial na hora; se o frete dela já está pronto para sair, a Logística registra a saída dele.');
    if (motivo == null) return;
    const e = erroDoMotivo(motivo); if (e) { mostrarAviso(e, 'atencao'); return; }
    const r = await tirarDaSaidaConjunta(saida.id, opId, motivo);
    if (!r.ok) { mostrarAviso(`Não foi possível tirar a OP: ${r.erro}`, 'erro'); if (r.reler) void ler(); return; }
    const lib = r.dados?.liberadas || [];
    mostrarAviso(`OP ${opl} tirada do grupo.` + (r.dados?.desfeito ? ' O grupo ficou com uma OP só e foi desfeito.' : '') + (lib.length ? ` Seguiram para a liberação: ${lib.join(', ')}.` : ''), 'ok');
    await ler(); onMudou?.();
  });

  const desfazer = () => executar(async () => {
    if (!saida) return;
    const motivo = await pedirTexto(`Desfazer a saída conjunta ${saida.numero}? As OPs passam a sair cada uma no seu tempo. Diga o motivo (pelo menos 5 letras).`
      + '\n\nA OP já embalada com frete do cliente segue para a liberação comercial na hora; o frete que já está pronto para sair espera a Logística registrar a saída dele.');
    if (motivo == null) return;
    const e = erroDoMotivo(motivo); if (e) { mostrarAviso(e, 'atencao'); return; }
    const r = await desfazerSaidaConjunta(saida.id, motivo);
    if (!r.ok) { mostrarAviso(`Não foi possível desfazer: ${r.erro}`, 'erro'); if (r.reler) void ler(); return; }
    const lib = r.dados?.liberadas || [];
    mostrarAviso(`Saída conjunta ${saida.numero} desfeita.` + (lib.length ? ` Seguiram para a liberação: ${lib.join(', ')}.` : ''), 'ok');
    await ler(); onMudou?.();
  });

  const registrar = () => executar(async () => {
    if (!saida) return;
    if (await registrarSaidaComPergunta(saida)) { await ler(); onMudou?.(); }
  });

  const p = saida ? prontidaoDaSaida(saida) : null;
  const titulo = saida && !pedindo ? `Saída conjunta ${saida.numero}` : 'Sair no mesmo dia com outras OPs';

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget && !salvando) onClose(); }}>
      <div className="modal-box acn-modal-cadastro acn-sc-jan" role="dialog" aria-label={titulo} data-teste="janela-saida-conjunta">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiTruckFastOutline} size={16} /> {titulo}</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          {!lida && <div className="acn-empty">Lendo a saída conjunta…</div>}
          {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void ler(); }}>Tentar de novo</Botao>}>Não foi possível ler a saída conjunta: {erro}</Faixa>}

          {/* ── PEDIR ── */}
          {pedindo && (
            <>
              <div className="acn-ajuda">
                As OPs escolhidas saem <strong>no mesmo dia</strong>, cada uma com a sua embalagem e o seu frete (não é a mesma carga). O frete de cada uma fica
                "pronto para sair" quando a transportadora é escolhida, e a OP com frete do cliente (FOB) fica embalada esperando. Quando todas estiverem prontas,
                a Logística registra a saída do grupo e todas seguem juntas. A OP do grupo sai inteira, numa embalagem só (sem remessa parcial).
              </div>
              {!podePedir && <Faixa tom="atencao">Só o Comercial, os gerentes e o Admin pedem a saída conjunta.</Faixa>}
              {erroCand && <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void lerCandidatas(); }}>Tentar de novo</Botao>}>Não foi possível ler as OPs que podem entrar: {erroCand}</Faixa>}
              {candidatas == null && !erroCand && <div className="acn-empty">Lendo as OPs de envio que ainda não saíram…</div>}
              {candidatas && !estaEntre && (
                <Faixa tom="erro">Esta OP não pode entrar numa saída conjunta agora. Entram só OPs de envio de material que ainda não saíram, inteiras (sem remessa parcial) e fora de outro grupo.</Faixa>
              )}
              {candidatas && estaEntre && podePedir && (
                <>
                  <div className="acn-quadro-titulo">Escolha as OPs que saem junto {op?.opl ? `com a ${op.opl}` : ''} ({marcadas.size} marcada{marcadas.size === 1 ? '' : 's'})</div>
                  <EscolhaDeOps candidatas={candidatas} marcadas={marcadas} fixas={fixas} aoMudar={setMarcadas} base={op || null} />
                  {mistura && <Faixa tom="atencao">{mistura}</Faixa>}
                  <div className="form-group">
                    <label className="acn-label" htmlFor="sc-obs">Observação (opcional)</label>
                    <textarea id="sc-obs" className="acn-input" rows={2} value={obs} onChange={e => setObs(e.target.value)} placeholder="Ex.: o cliente vai receber tudo junto no mesmo dia" />
                  </div>
                </>
              )}
            </>
          )}

          {/* ── O GRUPO ── */}
          {saida && !pedindo && p && (
            <>
              <div className="acn-sc-cab">
                <Selo familia={saida.situacao === 'aberta' ? (p.podeSair ? 'ok' : 'info') : 'neutro'} ponto={false}>{SITUACAO[saida.situacao]}</Selo>
                <span className="acn-fraco">Pedida por {saida.criado_por || '—'} em {dataHora(saida.criado_em)}</span>
                {saida.situacao === 'saiu' && <span className="acn-fraco">· saiu em {dataHora(saida.saiu_em)}{saida.saiu_por ? ` (${saida.saiu_por})` : ''}</span>}
                {saida.situacao === 'desfeita' && <span className="acn-fraco">· desfeita em {dataHora(saida.desfeita_em)}{saida.desfeita_por ? ` (${saida.desfeita_por})` : ''}</span>}
              </div>
              {saida.situacao === 'aberta' && (
                <Faixa tom={p.podeSair ? 'ok' : 'info'}>
                  {p.podeSair
                    ? <>Todas as OPs estão prontas. {podeRegistrar ? 'Registre a saída do grupo: os fretes saem juntos.' : 'A Logística registra a saída do grupo.'}</>
                    : <>{p.frase}. O grupo sai quando todas estiverem prontas.</>}
                </Faixa>
              )}
              {saida.situacao === 'desfeita' && saida.desfeita_motivo && <Faixa tom="atencao">Desfeita: {saida.desfeita_motivo}</Faixa>}
              {saida.observacao && <div className="acn-ajuda"><strong>Observação:</strong> {saida.observacao}</div>}
              <div className="acn-rolagem">
                <table className="acn-tabela acn-densa acn-tab-livre acn-sc-membros">
                  <thead><tr><th>OP</th><th>Cliente</th><th>Destino</th><th>Frete</th><th>Situação no grupo</th>{aberta && podePedir && <th>Ações</th>}</tr></thead>
                  <tbody>
                    {membrosDoGrupo(saida).map(m => {
                      const t = textoDoEstado(m);
                      return (
                        <tr key={m.id} data-membro={m.opl} data-estado={m.estado}>
                          <td><strong>{m.opl}</strong>{String(op?.id || '') === m.id && <span className="acn-fraco"> (esta)</span>}</td>
                          <td className="acn-texto-medio">{m.cliente_nome || '—'}</td>
                          <td>{textoDoDestino(m) || '—'}</td>
                          <td>{m.frete_responsavel || '—'}{m.fretes.find(f => f.transportadora)?.transportadora ? <div className="acn-sub-info">{m.fretes.find(f => f.transportadora)?.transportadora}</div> : null}</td>
                          <td>{aberta ? <Selo familia={t.familia} ponto={false} title={t.dica}>{t.texto}</Selo> : <span className="acn-fraco">{saida.situacao === 'saiu' ? 'saiu com o grupo' : '—'}</span>}</td>
                          {aberta && podePedir && (
                            <td><Botao pequeno variante="perigo-sec" icone={mdiLinkVariantOff} disabled={salvando} onClick={() => { void tirar(m.id, m.opl); }} title="Tirar esta OP do grupo (com motivo)">Tirar</Botao></td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {aberta && incluindo && (
                <>
                  <div className="acn-quadro-titulo acn-titulo-solto">Incluir OPs no grupo ({marcadas.size} marcada{marcadas.size === 1 ? '' : 's'})</div>
                  {erroCand && <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void lerCandidatas(); }}>Tentar de novo</Botao>}>Não foi possível ler as OPs que podem entrar: {erroCand}</Faixa>}
                  {candidatas == null && !erroCand && <div className="acn-empty">Lendo as OPs de envio que ainda não saíram…</div>}
                  {candidatas && <EscolhaDeOps candidatas={candidatas} marcadas={marcadas} fixas={new Set()} aoMudar={setMarcadas} base={op || null} />}
                  {mistura && <Faixa tom="atencao">{mistura}</Faixa>}
                </>
              )}

              {saida.historico.length > 0 && (
                <details className="acn-sc-hist">
                  <summary><Icone path={mdiHistory} size={14} /> Histórico ({saida.historico.length})</summary>
                  <ul>{[...saida.historico].reverse().map((h, i) => <li key={i}><span className="acn-fraco">{dataHora(h.em)} · {h.por}</span> — {h.texto}</li>)}</ul>
                </details>
              )}
              {!aberta && op?.id && podePedir && (
                <div><Botao icone={mdiPlus} onClick={() => { setNovoPedido(true); setMarcadas(new Set([String(op.id)])); }}>Pedir uma nova saída conjunta</Botao></div>
              )}
            </>
          )}
        </div>

        <div className="acn-modal-rodape">
          {aberta && !pedindo && podePedir && !incluindo && <Botao variante="perigo-sec" className="acn-sc-rodape-esq" disabled={salvando} onClick={() => { void desfazer(); }}>Desfazer o grupo</Botao>}
          <Botao onClick={onClose} disabled={salvando}>Fechar</Botao>
          {pedindo && podePedir && estaEntre && candidatas && (
            <Botao variante="primario" icone={mdiTruckFastOutline} disabled={salvando || !!erroDoPedido(marcadas.size)} onClick={() => { void pedir(); }}
              title={erroDoPedido(marcadas.size) || undefined}>
              {salvando ? 'Pedindo…' : `Sair no mesmo dia (${marcadas.size} OPs)`}
            </Botao>
          )}
          {aberta && !pedindo && podePedir && !incluindo && <Botao icone={mdiPlus} disabled={salvando} onClick={() => { setIncluindo(true); setMarcadas(new Set()); }}>Incluir OPs</Botao>}
          {aberta && incluindo && (
            <>
              <Botao onClick={() => { setIncluindo(false); setMarcadas(new Set()); }} disabled={salvando}>Cancelar a inclusão</Botao>
              <Botao variante="primario" icone={mdiPlus} disabled={salvando || !marcadas.size} onClick={() => { void incluir(); }}>{salvando ? 'Incluindo…' : `Incluir ${marcadas.size} OP(s)`}</Botao>
            </>
          )}
          {aberta && !pedindo && podeRegistrar && !incluindo && p && (
            <Botao variante="primario" icone={mdiCheck} disabled={salvando || !p.podeSair} onClick={() => { void registrar(); }}
              title={p.podeSair ? 'Os fretes do grupo saem agora, juntos, e as OPs seguem para a liberação comercial.' : `Ainda não dá: ${p.frase}.`}>
              Registrar a saída do grupo
            </Botao>
          )}
        </div>
      </div>
    </div>
  );
}

/** Dentro da janela da OP: a faixa que diz que ela sai junto com outras, com o botão para ver o grupo. */
export function FaixaSaidaConjunta({ op, currentUser, onMudou }: { op: OpBase; currentUser: UsuarioLogado; onMudou?: () => void }) {
  const [saida, setSaida] = useState<SaidaConjunta | null>(null);
  const [erro, setErro] = useState('');
  const [aberta, setAberta] = useState(false);
  const grupo = op?.saida_conjunta_id ? String(op.saida_conjunta_id) : '';
  const ler = useCallback(async () => {
    if (!grupo) { setSaida(null); setErro(''); return; }
    const r = await lerSaidaPorId(grupo);
    setSaida(r.saida); setErro(r.erro);
  }, [grupo]);
  useEffect(() => { void ler(); }, [ler]);
  if (!grupo) return null;
  const p = saida ? prontidaoDaSaida(saida) : null;
  return (
    <>
      {erro
        ? <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void ler(); }}>Tentar de novo</Botao>}>Esta OP está numa saída conjunta, mas não foi possível ler o grupo: {erro}</Faixa>
        : (
          <div data-teste="faixa-saida-conjunta">
            <Faixa tom="info" icone={mdiTruckFastOutline} acao={<Botao pequeno onClick={() => setAberta(true)}>Ver a saída conjunta</Botao>}>
              <strong>Saída conjunta{saida ? ` ${saida.numero}` : ''}:</strong> esta OP sai no mesmo dia que {saida ? membrosDoGrupo(saida).filter(m => m.id !== String(op.id)).map(m => m.opl).join(', ') || 'outras OPs' : 'outras OPs'}
              {' '}(cada uma com a sua embalagem e o seu frete). {p ? `${p.frase}.` : ''}
            </Faixa>
          </div>
        )}
      {aberta && <JanelaDaSaidaConjunta op={op} currentUser={currentUser} onClose={() => setAberta(false)} onMudou={() => { void ler(); onMudou?.(); }} />}
    </>
  );
}

/** Na Logística, acima do quadro de fretes: os grupos abertos, o que falta e o botão de registrar a saída. Só aparece com grupo aberto (ou com a leitura recusada). */
export function SaidasConjuntasNaLogistica({ saidas, erro, currentUser, aoMudar }: { saidas: SaidaConjunta[]; erro: string; currentUser: UsuarioLogado; aoMudar: () => void }) {
  const [verGrupo, setVerGrupo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const podeRegistrar = podeRegistrarSaidaConjunta(currentUser);
  if (!erro && !saidas.length) return null;
  const registrar = async (s: SaidaConjunta) => {
    if (ocupado) return;
    setOcupado(s.id);
    try { if (await registrarSaidaComPergunta(s)) aoMudar(); } finally { setOcupado(null); }
  };
  return (
    <div className="sec-card acn-sc-logistica" data-teste="saidas-conjuntas">
      <div className="sec-hdr"><span className="acn-aprov-titulo-cab"><Icone path={mdiTruckFastOutline} size={16} /> Saídas conjuntas abertas{saidas.length ? ` — ${saidas.length}` : ''}</span></div>
      <div className="sec-body acn-sc-grupos">
        {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoMudar}>Tentar de novo</Botao>}>Não foi possível ler as saídas conjuntas ({erro}). Os fretes de OPs que saem juntas podem estar sem o selo: confira antes de liberar.</Faixa>}
        {saidas.map(s => {
          const p = prontidaoDaSaida(s);
          return (
            <div key={s.id} className={'acn-sc-grupo' + (p.podeSair ? ' pronto' : '')} data-grupo={s.numero}>
              <div className="acn-sc-grupo-cab">
                <strong>{s.numero}</strong>
                <span className="acn-fraco">{p.prontas} de {p.total} prontas · pedida por {s.criado_por || '—'}</span>
                <span className="acn-sc-grupo-acoes">
                  <Botao pequeno onClick={() => setVerGrupo(s.id)}>Ver</Botao>
                  {podeRegistrar && (
                    <Botao pequeno variante="primario" icone={mdiCheck} disabled={!p.podeSair || ocupado === s.id} onClick={() => { void registrar(s); }}
                      title={p.podeSair ? 'Os fretes do grupo saem agora, juntos.' : `Ainda não dá: ${p.frase}.`}>
                      {ocupado === s.id ? 'Registrando…' : 'Registrar a saída'}
                    </Botao>
                  )}
                </span>
              </div>
              <div className="acn-sc-membros-linha">
                {membrosDoGrupo(s).map(m => { const t = textoDoEstado(m); return <Selo key={m.id} familia={t.familia} ponto={false} title={`${m.cliente_nome || ''} — ${t.dica}`}>{m.opl}: {t.texto}</Selo>; })}
              </div>
            </div>
          );
        })}
      </div>
      {verGrupo && <JanelaDaSaidaConjunta grupoId={verGrupo} currentUser={currentUser} onClose={() => setVerGrupo(null)} onMudou={aoMudar} />}
    </div>
  );
}
