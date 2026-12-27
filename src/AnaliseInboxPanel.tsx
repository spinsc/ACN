import React, { useState, useEffect, useCallback, useRef } from 'react';
import { bancoMencoes as supabase } from './banco';
import { confirmar } from './Feedback';
import { Botao, Chips, Faixa } from './Interface';
import { SeloVn } from './VisualNovo';
import { GavetaVn } from './VisualNovoPaineis';
import { TextosSemCaixa, useRascunhos } from './TextosPorGravar';
import { ehAutorDaAnalise } from './utils/permissoes';
import Icone from './Icone';
import { mdiClipboardTextSearchOutline, mdiRefresh, mdiCheckCircleOutline, mdiTimerSand, mdiCancel, mdiBriefcaseOutline, mdiGavel, mdiNoteTextOutline, mdiChevronUp, mdiChevronDown } from '@mdi/js';
import { SETOR_LABEL, concluirAnaliseSetor, reabrirAnaliseSetor, podeCancelarAnalise, cancelarSolicitacaoAnalise, MarcaEditada, ParecerEditavel, autoriaDoParecer, type SetorDaAnalise, type SolicitacaoComSetores } from './AnaliseWidget';
import type { UsuarioLogado } from './UsuarioLogado';

// ─────────────────────────────────────────────────────────────────────────────
// Painel Inbox de Análises Orçamentárias
// Abre via badge 🔔 no header — mostra todas as solicitações em_andamento
// Permite que o analista finalize setores individualmente
// ─────────────────────────────────────────────────────────────────────────────

// A cor de cada setor vem do design.css ([data-setor] define --acn-setor); a gaveta é a GavetaVn, a mesma das Menções e dos Avisos.

const fmtDT = (v: string | null) => {
  if (!v) return '—';
  try { return new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }); } catch { return v; }
};

// Setor de análise → aba correspondente em abas_permitidas (mesmas chaves
// usadas no switch de DashboardTab.tsx). 'Orcamento' não tem aba própria —
// quem abre este painel já passou pelo gate de recebe_alerta_analise, então
// fica sempre disponível pra quem o vê. 'Comercial' não tem tab própria
// (a antiga ComercialTab.tsx foi apagada em 29/09/2026) — mapeado pra 'crm', o
// time que mais lida com esse tipo de pedido na prática.
const SETOR_ABA: Record<string, string | null> = {
  Comercial:   'crm',
  Telecom:     'telecom',
  Engenharia:  'engenharia',
  Orcamento:   null,
  Prazo:       'engenharia',   // a análise de prazo cai na caixa da Engenharia (decidido com o usuário em 23/10/2026; a primeira versão, de 22/10, mandava para o PCP)
  Chicotes:    'chicotes',
  Serralheria: 'serralheria',
  Producao:    'producao',
  Laboratorio: 'laboratorio',
};

// Setores que a pessoa pode analisar: os das abas que ela acessa (Admin: todos).
// "Orçamento" não tem aba — fica com quem tem "recebe alerta de análise".
export function setoresQueAnalisa(currentUser: UsuarioLogado): string[] {
  const abas = currentUser?.abas_permitidas;
  const admin = currentUser?.perfil === 'Admin';
  const semRestricao = admin || !Array.isArray(abas) || abas.length === 0;
  return Object.keys(SETOR_ABA).filter(s => {
    const aba = SETOR_ABA[s];
    if (aba === null) return admin || !!currentUser?.recebe_alerta_analise;
    return semRestricao || abas.includes(aba);
  });
}

/** Solicitações em andamento com pelo menos um setor DESTA pessoa ainda pendente. */
export async function contarAnalisesDoUsuario(currentUser: UsuarioLogado): Promise<number> {
  const meus = setoresQueAnalisa(currentUser);
  if (!meus.length) return 0;
  const { data } = await supabase.from('analise_setores')
    .select('solicitacao_id, analise_solicitacoes!inner(status)')
    .eq('status', 'pendente').eq('analise_solicitacoes.status', 'em_andamento')
    .in('setor', meus);
  return new Set((data || []).map((r) => r.solicitacao_id)).size;
}

interface Props {
  currentUser: UsuarioLogado;
  onClose: () => void;
  onCountChange?: (n: number) => void;
  onNavigate?: (tab: string) => void;
}

export default function AnaliseInboxPanel({ currentUser, onClose, onCountChange, onNavigate }: Props) {
  const [analises, setAnalises]     = useState<SolicitacaoComSetores[]>([]);
  const [loading, setLoading]       = useState(true);
  const [erro, setErro]             = useState('');   // leitura recusada nunca vale como "nenhuma análise pendente"
  const [salvando, setSalvando]     = useState<Record<string, boolean>>({});
  // 27/12/2026: as observações e os pareceres em edição ficam aqui, e o ✕ e o "Abrir no CRM" perguntam antes de perdê-los
  const { de, semCaixa, marca, podeSair } = useRascunhos();
  const nomeDo = (setor: SetorDaAnalise) => [SETOR_LABEL[setor.setor] || setor.setor, analises.find(a => a.id === setor.solicitacao_id)?.origem_titulo].filter(Boolean).join(' · ');
  const observacao = (setor: SetorDaAnalise) => de('observacao:' + setor.id, '', nomeDo(setor)), parecer = (setor: SetorDaAnalise) => de('parecer:' + setor.id, setor.notas || '', nomeDo(setor));
  const [expandido, setExpandido]   = useState<Record<string, boolean>>({});  // solicitacaoId → bool
  const [filtro, setFiltro]         = useState<'pendente' | 'concluidas' | 'tudo'>('pendente');
  const lido = useRef(''), filtroAgora = useRef(filtro), pedido = useRef(0);   // de que filtro é a lista na tela; o filtro escolhido; a última leitura pedida
  filtroAgora.current = filtro;
  const [setorFiltro, setSetorFiltro] = useState('todos'); // setor de analise_setores selecionado, ou 'todos'
  const [pendentesGlobal, setPendentesGlobal] = useState(0); // total real, independe do filtro selecionado

  // Opções do filtro de setor — só os setores cuja aba correspondente o
  // usuário tem permissão de ver (mesmo critério de isVisible() em
  // DashboardTab.tsx: Admin ou sem abas_permitidas configuradas vê tudo).
  const setorOpcoes = React.useMemo(() => setoresQueAnalisa(currentUser),
    [currentUser?.abas_permitidas, currentUser?.perfil, currentUser?.recebe_alerta_analise]);
  // Admin vê a solicitação inteira; os demais só a parte do próprio setor.
  const veTodosSetores = currentUser?.perfil === 'Admin';

  // Filtra por setor no cliente — um card (solicitação) pode ter vários
  // setores, então "filtrar por setor" mantém o card se PELO MENOS um dos
  // setores dele bater, sem esconder os outros setores do mesmo card.
  const analisesFiltradas = React.useMemo(() => {
    // só solicitações que pedem análise de algum setor desta pessoa
    // (em "Pendentes", quem não é Admin só vê o que o seu setor ainda não analisou)
    const minhas = analises.filter(sol => (sol.analise_setores || []).some(s =>
      setorOpcoes.includes(s.setor) && (veTodosSetores || filtro !== 'pendente' || s.status === 'pendente')));
    if (setorFiltro === 'todos') return minhas;
    return minhas.filter(sol => (sol.analise_setores || []).some(s => s.setor === setorFiltro));
  }, [analises, setorFiltro, setorOpcoes, filtro, veTodosSetores]);

  const load = useCallback(async () => {
    const vez = ++pedido.current, filtro = filtroAgora.current;   // quem gravou com um filtro e trocou no meio relê o de agora
    setLoading(true);
    const q = supabase
      .from('analise_solicitacoes')
      .select('*, analise_setores(*)')
      .order('criado_em', { ascending: false });
    if (filtro === 'pendente') q.eq('status', 'em_andamento');
    if (filtro === 'concluidas') q.eq('status', 'finalizada');

    const { data, error } = await q;
    if (vez !== pedido.current) return;   // resposta atrasada: já se pediu outra leitura
    setErro(error ? error.message || 'falha ao ler' : '');
    // a releitura que falha não apaga a lista, nem as caixas com texto; a de outro filtro, sim: não é a lista que se pediu
    if (!error || lido.current !== filtro) setAnalises(data || []);
    if (!error) lido.current = filtro;
    setLoading(false);
  }, []);

  // Contagem do badge do header é sempre "pendentes de verdade", independente
  // do filtro selecionado na tela — senão o badge some ao trocar de aba.
  const refreshCount = useCallback(async () => {
    const n = await contarAnalisesDoUsuario(currentUser);
    setPendentesGlobal(n);
    onCountChange?.(n);
  }, [onCountChange, currentUser]);

  useEffect(() => { load(); }, [load, filtro]);
  // o setor voltou a pendente com o parecer dele em edição (outra pessoa reabriu): o texto passa para a caixa da observação, senão ficaria escondido e voltaria depois por cima do parecer novo
  useEffect(() => {
    analises.flatMap(a => a.analise_setores || []).filter(s => s.status === 'pendente' && parecer(s).texto !== null).forEach(s => {
      if (parecer(s).mudou) observacao(s).mudar([observacao(s).texto, parecer(s).texto].map(t => (t || '').trim()).filter(Boolean).join('\n\n'));
      parecer(s).mudar(null);
    });
    // a observação já está gravada como o parecer do setor (a resposta do banco se perdeu): não há o que guardar
    analises.flatMap(a => a.analise_setores || []).filter(s => s.status === 'analisado' && observacao(s).mudou && observacao(s).texto?.trim() === s.notas).forEach(s => observacao(s).mudar(null));
  }, [analises]);
  // só se diz que um texto ficou sem caixa quando a lista lida mostraria a caixa dele: com o filtro em Concluídas, por exemplo, a pendente está apenas escondida
  const caixas = new Set(analises.flatMap(a => (a.analise_setores || []).map(s => (s.status === 'analisado' ? 'parecer:' : s.status === 'pendente' && a.status !== 'cancelada' ? 'observacao:' : '-') + s.id)));
  const perdidos = loading || erro || lido.current !== filtro || filtro === 'concluidas' ? [] : semCaixa(c => caixas.has(c) || (filtro === 'pendente' && c.startsWith('parecer:')));
  useEffect(() => { refreshCount(); }, [refreshCount]);

  const concluirSetor = async (solicitacao: SolicitacaoComSetores, setor: SetorDaAnalise) => {
    if (!await confirmar(`Concluir a análise do setor ${setor?.setor || ''}?`)) return;
    const key = setor.id, obs = observacao(setor);
    setSalvando(prev => ({ ...prev, [key]: true })); obs.gravando(true);
    try {
      await concluirAnaliseSetor(setor, solicitacao, { notas: obs.texto, usuario: currentUser?.nome || 'Sistema' });
      obs.mudar(null); parecer(setor).mudar(null);
      await load();
      await refreshCount();
    } catch (e) {
      alert((e as Error).message);
      obs.gravando(false);
      await load();   // se outra pessoa concluiu ou cancelou, a lista passa a dizer; o texto continua guardado
    }
    setSalvando(prev => ({ ...prev, [key]: false }));
  };

  const reabrirSetor = async (setor: SetorDaAnalise) => {
    // reabrir apaga o parecer. O próprio volta para a caixa, para corrigir; o de outra pessoa não se assina com outro nome, então pergunta antes de apagar
    const meu = ehAutorDaAnalise(currentUser, setor), obs = observacao(setor);
    if (setor.notas && !meu && !await confirmar(`Reabrir apaga o parecer de ${setor.analisado_por || 'outra pessoa'}, e o setor volta a ficar pendente. Reabrir?`)) return;
    setSalvando(p => ({ ...p, [setor.id]: true }));   // o segundo clique acharia o setor já reaberto e avisaria à toa
    try { await reabrirAnaliseSetor(setor); } catch (e) { alert((e as Error).message); await load(); return; } finally { setSalvando(p => ({ ...p, [setor.id]: false })); }
    const textos = [meu ? parecer(setor).texto ?? setor.notas : '', obs.texto].map(t => (t || '').trim()).filter(Boolean);
    obs.mudar([...new Set(textos)].join('\n\n') || null); parecer(setor).mudar(null);
    if (filtro === 'concluidas') setFiltro('pendente');   // ela saiu das concluídas: a lista vai para onde a caixa está
    else await load();
    await refreshCount();
  };


  return (
    <GavetaVn titulo="Análises" icone={mdiClipboardTextSearchOutline} className="acn-gav-analise" onFechar={async () => { if (await podeSair()) onClose(); }}
      sub={pendentesGlobal > 0 ? `${pendentesGlobal} solicitação(ões) aguardando análise` : 'Nenhuma pendência no momento'}
      filtros={(
        <>
          <Chips ativo={filtro} onChange={id => setFiltro(id as typeof filtro)} rotulo="Situação das análises"
            itens={[{ id: 'pendente', rotulo: 'Pendentes' }, { id: 'concluidas', rotulo: 'Concluídas' }, { id: 'tudo', rotulo: 'Todas' }]} />
          {setorOpcoes.length > 1 && (
            <select value={setorFiltro} onChange={e => setSetorFiltro(e.target.value)} className="acn-input acn-gav-sel" aria-label="Setor">
              <option value="todos">Todos os setores</option>
              {setorOpcoes.map(s => <option key={s} value={s}>{SETOR_LABEL[s] || s}</option>)}
            </select>
          )}
        </>
      )}
      rodape={(
        <>
          <span>{analisesFiltradas.length} registro(s) exibido(s)</span>
          <Botao pequeno icone={mdiRefresh} onClick={load}>Atualizar</Botao>
        </>
      )}>
          {marca}
          <TextosSemCaixa textos={perdidos} de={de} />
          {loading && <div className="acn-empty">Carregando...</div>}
          {!loading && erro && <Faixa tom="erro" acao={<Botao pequeno onClick={load}>Tentar de novo</Botao>}>Não foi possível ler as análises ({erro}). Isso não quer dizer que não haja nenhuma.</Faixa>}
          {!loading && !erro && analisesFiltradas.length === 0 && (
            <div className="acn-gav-vazio">
              <Icone path={mdiCheckCircleOutline} size={32} />
              <div>
                {setorFiltro !== 'todos' ? `Nenhuma análise de ${SETOR_LABEL[setorFiltro] || setorFiltro} aqui.`
                  : filtro === 'pendente' ? 'Nenhuma análise pendente!'
                  : filtro === 'concluidas' ? 'Nenhuma análise concluída ainda.'
                  : 'Nenhuma análise registrada.'}
              </div>
            </div>
          )}

          {analisesFiltradas.map(sol => {
            const setores = sol.analise_setores || [];
            const pendentes = setores.filter(s => s.status !== 'analisado').length;
            const exp = expandido[sol.id] !== false; // padrão expandido
            const origem = sol.origem === 'licitacao' ? 'Licitação' : sol.origem === 'crm' ? 'CRM' : sol.origem;
            const solConcluida = sol.status === 'finalizada';
            const solCancelada = sol.status === 'cancelada';

            return (
              <div key={sol.id} className={'acn-ain-sol ' + (solCancelada ? 'cancelada' : solConcluida ? 'concluida' : 'andamento')}>

                {/* Cabeçalho do card: o título abre e recolhe os setores */}
                <div className="acn-ain-sol-cab">
                  <div className="acn-ain-sol-corpo">
                    <div className="acn-ain-sol-tags">
                      <SeloVn icone={sol.origem === 'licitacao' ? mdiGavel : mdiBriefcaseOutline}>{origem}{sol.origem_numero ? ` #${sol.origem_numero}` : ''}</SeloVn>
                      <SeloVn tom={solCancelada ? 'neutro' : solConcluida ? 'bom' : 'atencao'} icone={solCancelada ? mdiCancel : undefined}>{solCancelada ? 'Cancelada' : solConcluida ? 'Concluída' : `${pendentes} pendente(s)`}</SeloVn>
                    </div>
                    <button type="button" className="acn-ain-sol-tit" aria-expanded={exp} title={exp ? 'Recolher os setores' : 'Mostrar os setores'}
                      onClick={() => setExpandido(prev => ({ ...prev, [sol.id]: !exp }))}>
                      <span>{sol.origem_titulo || '(sem título)'}</span>
                      <Icone path={exp ? mdiChevronUp : mdiChevronDown} size={20} />
                    </button>
                    <small>Solicitado em {fmtDT(sol.criado_em)} por {sol.criado_por || '—'}</small>
                    <div className="acn-ain-sol-acoes">
                      {onNavigate && (
                        <Botao pequeno icone={sol.origem === 'crm' ? mdiBriefcaseOutline : mdiGavel}
                          onClick={async () => {
                            if (!await podeSair()) return;
                            // Deep-link — mesmo mecanismo usado em Menções e no
                            // AnaliseWidget embutido: troca a aba E já abre o
                            // card específico (não só a aba genérica).
                            if (sol.origem_id) {
                              window.dispatchEvent(new CustomEvent('analise:abrir-origem', { detail: { origem: sol.origem, origemId: sol.origem_id } }));
                            }
                            onNavigate(sol.origem === 'crm' ? 'crm' : 'licitacoes');
                          }}>
                          {sol.origem === 'crm' ? 'Abrir no CRM' : 'Abrir Licitações'}
                        </Botao>
                      )}
                      {podeCancelarAnalise(sol, currentUser) && (
                        <Botao pequeno variante="perigo-sec" icone={mdiCancel}
                          onClick={async () => {
                            if (!await cancelarSolicitacaoAnalise(sol, currentUser)) return;
                            setores.forEach(s => observacao(s).mudar(null));   // cancelada por ela mesma: a observação não tem mais para onde ir
                            await load(); await refreshCount();
                          }}
                          title="Cancelar esta solicitação (pede o motivo)">
                          Cancelar
                        </Botao>
                      )}
                    </div>
                    {solCancelada && (
                      <div className="acn-ain-canc">
                        Cancelada por <strong>{sol.cancelada_por || '—'}</strong>{sol.cancelada_em ? ' em ' + fmtDT(sol.cancelada_em) : ''}
                        {sol.motivo_cancelamento ? ' — ' + sol.motivo_cancelamento : ''}
                      </div>
                    )}
                  </div>
                </div>

                {/* Setores */}
                {exp && (
                  <div className="acn-ain-setores">
                    {setores.length === 0 && (
                      <small>Nenhum setor cadastrado para esta análise.</small>
                    )}
                    {setores.filter(s => veTodosSetores || setorOpcoes.includes(s.setor)).map(setor => {
                      const concluido = setor.status === 'analisado';
                      const cancelado = setor.status === 'cancelado' || (solCancelada && !concluido);
                      const salvandoSetor = salvando[setor.id];
                      const label = SETOR_LABEL[setor.setor] || setor.setor;

                      return (
                        <div key={setor.id} data-setor={setor.setor} className={'acn-ain-setor' + (concluido ? ' feito' : '')}>
                          <div className="acn-ain-setor-cab">
                            <span className="acn-ain-setor-nome">
                              <Icone path={concluido ? mdiCheckCircleOutline : cancelado ? mdiCancel : mdiTimerSand} size={16} /> {label}{cancelado ? ' (cancelado)' : ''}
                            </span>
                            {concluido && setor.analisado_por && (
                              <span className="acn-ain-quem">
                                por {autoriaDoParecer(setor).quem} · {fmtDT(autoriaDoParecer(setor).quando)}
                              </span>
                            )}
                            {concluido && <MarcaEditada setor={setor} />}
                            {concluido && !solCancelada && (
                              <Botao variante="discreto" pequeno className="acn-ain-reabrir" disabled={salvandoSetor} onClick={() => reabrirSetor(setor)}>
                                Reabrir
                              </Botao>
                            )}
                          </div>

                          {/* Nota do setor concluído */}
                          {concluido && (
                            <ParecerEditavel setor={setor} solicitacao={sol} currentUser={currentUser} rascunho={parecer(setor)} onSaved={() => load()}>
                              {setor.notas && (
                                <div className="acn-ain-parecer">
                                  <Icone path={mdiNoteTextOutline} size={15} /> {setor.notas}
                                </div>
                              )}
                            </ParecerEditavel>
                          )}

                          {/* Campo nota + botão concluir (apenas pendentes) */}
                          {!concluido && !cancelado && (
                            <div className="acn-ain-obs" data-acn-nao-suja="">
                              <textarea className="acn-input"
                                value={observacao(setor).texto || ''} readOnly={salvandoSetor}
                                onChange={e => observacao(setor).mudar(e.target.value)}
                                placeholder="Observação / resultado da análise (opcional)..." aria-label={'Observação da análise de ' + label}
                                rows={4}
                              />
                              <Botao variante="primario" pequeno icone={salvandoSetor ? mdiTimerSand : mdiCheckCircleOutline}
                                onClick={() => concluirSetor(sol, setor)}
                                disabled={salvandoSetor}>
                                {salvandoSetor ? 'Salvando...' : 'Concluir este setor'}
                              </Botao>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
    </GavetaVn>
  );
}
