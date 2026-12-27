// ─────────────────────────────────────────────────────────────────────────────
// HorasTarefasTab — sub-aba "Horas/Tarefas" da Engenharia
// Controle de tarefas com início/fim; toda pausa exige motivo. Relatório de
// horas e tarefas por período.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef } from 'react';
import { CSS_DO_PAPEL } from './VisualNovoImpresso';
import { intervaloVisivel } from './IntervaloVisivel';
import { createPortal } from 'react-dom';
import { bancoDemandas as supabase } from './banco';
import { useRegistroNoEndereco, lerPorCodigo, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';   // 26/11/2026 (Fase 6 do plano de endereços): a tarefa aberta em janela tem endereço próprio
import { useAbaNoEndereco } from './AbaNoEndereco';   // 26/11/2026 (Fase 5, parte 2): a visão tem endereço (#/<tela>/<visão>)
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { confirmar, mostrarAviso } from './Feedback';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { ParticipantesPicker, ModalEditarParticipantes, ListaParticipantes, participantesDe, novosParticipantes, notificarParticipantes } from './Participantes';
import { Faixa, MenuAcoes, Botao, Chips, hojeISO as diaDeHoje, type ItemMenu } from './Interface';
import Icone from './Icone';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { BlocoVn } from './VisualNovoBloco';
import { JanelaVn } from './VisualNovoJanela';
import type { TomVn } from './VisualNovoRegras';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import './horastarefas.css';
import { erroDoPrazoDaTarefa, dataBR as diaBRCurto } from './EngenhariaQuadro';
import { gravarPrazoDaTarefa } from './EngenhariaQuadroDados';
import { mdiAccountMultipleOutline, mdiCalendarOutline, mdiCheck, mdiLink, mdiNoteTextOutline, mdiOpenInNew, mdiPaperclip, mdiPause, mdiPencilOutline, mdiPlay, mdiPlus, mdiTimerOutline } from '@mdi/js';
import { LinkOpl } from './AcnTabShared';
import { ModalAnexosTarefa, contarAnexosDasTarefas } from './TarefaAnexos';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Participante } from './Participantes';
import type { Opl } from './OpTipo';
import type { Database as BancoDem } from './banco/tipos.demandas';
import {
  ehGestorEngenharia, mesmaPessoa, normNome, nomesDoUsuario, nomesDoUsuarioComErro, carregarContextoHorario, extrasAprovadas, horasExtrasDaPessoa,
  textoPeriodo, CONTEXTO_VAZIO, PainelHorasExtras, ModalHoraExtra, type ContextoHorario,
} from './HorasExtras';
import {
  trechosDaTarefa, aplicarHorario, separarNormalExtra, segundosPorDia, unirIntervalos, intersecao, janelasPermitidas,
  janelaNoInstante, segundosContados, pausaAutomaticaPendente, somaMs, MOTIVO_PAUSA_AUTOMATICA, HORARIO_CONTAGEM_TEXTO,
} from './HorarioContagem';

/** Uma pausa da tarefa (coluna jsonb `pausas`). */
export type PausaDaTarefa = { motivo: string; pausado_em: string; retomado_em: string | null; automatica?: boolean };
/** A tarefa da Engenharia: a linha de `engenharia_horas_tarefas`, com quantos anexos ela tem. */
export type TarefaEng = Omit<BancoDem['public']['Tables']['engenharia_horas_tarefas']['Row'], 'pausas'> & { pausas: PausaDaTarefa[] | null; _anexos?: number };
type OpAchada = { id: string; opl: string | null; cliente_nome?: string | null };

const STATUS_LABEL: Record<string, string> = {
  nao_iniciada: 'Não Iniciada', em_andamento: 'Em Andamento', pausada: 'Pausada', concluida: 'Concluída',
};

const TOM_STATUS: Record<string, TomVn> = { nao_iniciada: 'neutro', em_andamento: 'info', pausada: 'atencao', concluida: 'bom' };
const DESENHO_STATUS: Record<string, string | undefined> = { em_andamento: mdiPlay, pausada: mdiPause };
const SeloStatus = ({ status }: { status: string }) => <SeloVn tom={TOM_STATUS[status] || 'neutro'} icone={DESENHO_STATUS[status]}>{STATUS_LABEL[status] || status}</SeloVn>;
const GRUPOS_DA_LISTA = ['em_andamento', 'pausada', 'nao_iniciada', 'concluida'];

function fmtDtHr(d: string | null) { return d ? new Date(d).toLocaleString('pt-BR') : '—'; }
function fmtDt(d: string | null) { return d ? new Date(d + (d.length <= 10 ? 'T00:00:00' : '')).toLocaleDateString('pt-BR') : '—'; }

function fmtDuracao(segundos: number) {
  const s = Math.max(0, Math.floor(segundos || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Iniciar e retomar gravam atualizado_em: a pausa automática só é gravada se a
// tarefa não mudou desde que foi lida.
// 7.x (23/10/2026): iniciar, retomar, pausar e concluir ignoravam o erro do banco e a tela seguia como se tivesse gravado; agora devolvem o motivo da falha ('' = gravou)
// 11/12/2026: exportadas para o quadro da Engenharia (EngenhariaQuadroAcoes.ts), que muda a situação ao arrastar o cartão com as mesmas gravações daqui.
export async function iniciarTarefa(tarefa: TarefaEng): Promise<string> {
  const agora = new Date().toISOString();
  const { data, error } = await supabase.from('engenharia_horas_tarefas').update({
    status: 'em_andamento', data_inicio: agora, atualizado_em: agora,
  }).eq('id', tarefa.id).select('id');
  return error ? error.message : ((data || []).length ? '' : 'o banco não atualizou a tarefa (ela pode ter sido excluída)');
}

export async function retomarTarefa(tarefa: TarefaEng): Promise<string> {
  const pausas = [...(tarefa.pausas || [])];
  const ultima = pausas[pausas.length - 1];
  let acumulado = tarefa.tempo_pausado_segundos || 0;
  const agoraIso = new Date().toISOString();
  if (ultima && !ultima.retomado_em) {
    acumulado += (new Date(agoraIso).getTime() - new Date(ultima.pausado_em).getTime()) / 1000;
    pausas[pausas.length - 1] = { ...ultima, retomado_em: agoraIso };
  }
  const { data, error } = await supabase.from('engenharia_horas_tarefas').update({
    status: 'em_andamento', pausas, tempo_pausado_segundos: acumulado, atualizado_em: agoraIso,
  }).eq('id', tarefa.id).select('id');
  return error ? error.message : ((data || []).length ? '' : 'o banco não atualizou a tarefa (ela pode ter sido excluída)');
}

// ─── Busca de OP/OS para vincular à tarefa ────────────────────────────────────
// Se a pessoa digitar o número inteiro e não clicar na sugestão, a OP com esse
// número exato é vinculada assim mesmo (antes ficava sem vínculo).
function BuscaOplTarefa({ selecionada, onSelecionar }: { selecionada: OpAchada | null; onSelecionar: (o: OpAchada | null) => void }) {
  const [busca, setBusca] = useState(selecionada?.opl || '');
  const [resultados, setResultados] = useState<OpAchada[]>([]);
  const [erroBusca, setErroBusca] = useState('');
  const seq = useRef(0);   // 7.x: a resposta de uma busca antiga não sobrescreve a da mais nova
  const buscar = async (q: string) => {
    setBusca(q);
    const minha = ++seq.current;
    if (!q.trim()) { setResultados([]); setErroBusca(''); onSelecionar(null); return; }
    const { data, error } = await supabase.from('oples').select('id,opl,cliente_nome').ilike('opl', `%${q.trim()}%`).order('opl', { ascending: false }).limit(8);
    if (minha !== seq.current) return;
    // 7.x: leitura recusada valia como "nenhuma OP" e ainda soltava a OP que já estava escolhida
    if (error) { setErroBusca(error.message || 'falha na consulta'); setResultados([]); return; }
    setErroBusca('');
    const lista = data || [];
    setResultados(lista);
    const exata = lista.find((o) => String(o.opl).trim().toLowerCase() === q.trim().toLowerCase());
    onSelecionar(exata || null);
  };
  return (
    <>
      <input className="acn-input" aria-label="Buscar OP"
        placeholder="Buscar por número da OP..." value={busca} onChange={e => buscar(e.target.value)} />
      {resultados.length > 0 && !(selecionada && resultados.length === 1) && (
        <div className="acn-ht-achadas">
          {resultados.map(o => (
            <button type="button" key={o.id} aria-pressed={selecionada?.id === o.id} onClick={() => { onSelecionar(o); setBusca(o.opl!); setResultados([]); }}>
              <strong>{o.opl}</strong> — {o.cliente_nome || '—'}
            </button>
          ))}
        </div>
      )}
      {erroBusca && <div className="acn-ht-erro">Não foi possível buscar as OPs ({erroBusca}). Isso não quer dizer que a OP não exista.</div>}
      {selecionada && <div className="acn-ht-certo"><Icone path={mdiCheck} size={15} /> Vinculado a {selecionada.opl}</div>}
    </>
  );
}

// Vincular (ou trocar/tirar) a OP de uma tarefa já criada
function ModalVincularOpl({ tarefa, onClose, onSalvo }: { tarefa: TarefaEng; onClose: () => void; onSalvo: () => void }) {
  const [op, setOp] = useState<OpAchada | null>(tarefa.opl_id ? { id: tarefa.opl_id, opl: tarefa.numero_opl } : null);
  const [salvando, setSalvando] = useState(false);
  const salvar = async (alvo: OpAchada | null) => {
    setSalvando(true);
    const { error } = await supabase.from('engenharia_horas_tarefas')
      .update({ opl_id: alvo?.id || null, numero_opl: alvo?.opl || null }).eq('id', tarefa.id);
    setSalvando(false);
    if (error) { alert('Não foi possível salvar a OP: ' + error.message); return; }
    onSalvo();
  };
  return (
    <JanelaVn tamanho="pequena" nome="OP da tarefa" titulo="OP da tarefa" sub={tarefa.titulo} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" disabled={salvando || !op} onClick={() => salvar(op)}>{salvando ? 'Salvando...' : 'Vincular'}</Botao>
        {tarefa.opl_id && <Botao variante="perigo-sec" disabled={salvando} onClick={() => salvar(null)}>Tirar vínculo</Botao>}
        <Botao onClick={onClose}>Fechar</Botao>
      </>}>
      <div className="acn-ht-campos"><div><label className="acn-label">Número da OP</label><BuscaOplTarefa selecionada={op} onSelecionar={setOp} /></div></div>
    </JanelaVn>
  );
}

// ─── Modal Nova Tarefa ────────────────────────────────────────────────────────
function ModalNovaTarefa({ onClose, onCriado, currentUser }: { onClose: () => void; onCriado: () => void; currentUser: UsuarioLogado }) {
  const [titulo, setTitulo] = useState('');
  const [responsavel, setResponsavel] = useState(currentUser?.nome || '');
  const [opSelecionada, setOpSelecionada] = useState<OpAchada | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);   // pedido do usuário em 07/10/2026: quem mais participa
  const [prazo, setPrazo] = useState('');   // 11/12/2026: prazo opcional (quadro da Engenharia e Calendário)
  const [salvando, setSalvando] = useState(false);

  const criar = async () => {
    if (!titulo.trim()) { alert('Informe o título da tarefa.'); return; }
    const erroPrazo = erroDoPrazoDaTarefa(prazo);
    if (erroPrazo) { alert(erroPrazo); return; }
    setSalvando(true);
    const { data: criada, error } = await supabase.from('engenharia_horas_tarefas').insert([{
      participantes,
      prazo: prazo || null,
      opl_id: opSelecionada?.id || null,
      numero_opl: opSelecionada?.opl || null,
      titulo: titulo.trim(),
      responsavel_nome: responsavel.trim() || null,
      status: 'nao_iniciada',
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]).select('id').single();
    setSalvando(false);
    if (error) { alert('Não foi possível criar a tarefa: ' + error.message); return; }
    // @menção no título e aviso aos participantes (a tarefa já está salva: se um aviso falhar, diz quem não foi avisado)
    await salvarMencoes({ texto: titulo, mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || currentUser?.email || 'Usuário',
      contexto: 'tarefa_engenharia', contextoId: String(criada?.id || ''), contextoDescricao: 'Tarefa da Engenharia: ' + titulo.trim(), campo: 'titulo', abaDestino: 'engenharia' });
    const falhas = await notificarParticipantes({ novos: novosParticipantes([], participantes), autor: currentUser, contexto: 'tarefa_engenharia', contextoId: String(criada?.id || ''),
      descricao: 'Tarefa da Engenharia: ' + titulo.trim(), abaDestino: 'calendario', trecho: 'Você foi adicionado à tarefa "' + titulo.trim() + '"' });
    if (falhas.length) alert('A tarefa foi criada, mas não foi possível avisar: ' + falhas.join('; '));
    onCriado();
  };

  return (
    <JanelaVn tamanho="pequena" className="acn-ht-nova" nome="Nova Tarefa" titulo="Nova Tarefa" onFechar={onClose}
      rodape={<>
        <Botao data-acn-salvar variante="primario" disabled={salvando} onClick={criar}>{salvando ? 'Criando...' : 'Criar Tarefa'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-ht-campos">
        <div>
          <label className="acn-label">Título da Tarefa *</label>
          <MencaoTextarea value={titulo} onChange={v => setTitulo(v.replace(/\n/g, ' '))} rows={1} placeholder="Ex: Revisão de desenho técnico — @Nome para mencionar alguém" />
        </div>
        <div>
          <label className="acn-label">Responsável</label>
          <ColaboradorSelect departamentos={DEPTOS.engenharia} value={responsavel} onChange={setResponsavel} incluirUsuariosDaAba="engenharia" placeholder="Selecione o responsável" />
        </div>
        <div>
          <label className="acn-label" htmlFor="acn-ht-prazo-nova">Prazo (opcional)</label>
          <input id="acn-ht-prazo-nova" type="date" className="acn-input" value={prazo} onChange={e => setPrazo(e.target.value)} />
        </div>
        <div>
          <label className="acn-label">Vincular a uma OP/OS (opcional)</label>
          <BuscaOplTarefa selecionada={opSelecionada} onSelecionar={setOpSelecionada} />
        </div>
        <ParticipantesPicker value={participantes} onChange={setParticipantes} donoEmail={currentUser?.email} />
      </div>
    </JanelaVn>
  );
}

// ─── Modal do prazo (11/12/2026) ──────────────────────────────────────────────
// O prazo é opcional: só serve para o quadro da Engenharia e o Calendário mostrarem a tarefa no dia certo. A gravação confere a linha devolvida.
function ModalPrazo({ tarefa, onClose, onSalvo }: { tarefa: TarefaEng; onClose: () => void; onSalvo: () => void }) {
  const [prazo, setPrazo] = useState<string>(String(tarefa.prazo || '').slice(0, 10));
  const [salvando, setSalvando] = useState(false);
  const salvar = async (valor: string) => {
    const erro = erroDoPrazoDaTarefa(valor);
    if (erro) { alert(erro); return; }
    setSalvando(true);
    const falha = await gravarPrazoDaTarefa(String(tarefa.id), valor || null);
    setSalvando(false);
    if (falha) { alert('Não foi possível gravar o prazo: ' + falha + '.'); return; }
    onSalvo();
  };
  return (
    <JanelaVn tamanho="pequena" nome="Prazo da tarefa" titulo="Prazo da tarefa" sub={tarefa.titulo} onFechar={onClose}
      rodape={<>
        <Botao data-acn-salvar variante="primario" disabled={salvando || !prazo} onClick={() => salvar(prazo)}>{salvando ? 'Salvando...' : 'Salvar prazo'}</Botao>
        {tarefa.prazo && <Botao variante="perigo-sec" disabled={salvando} onClick={() => salvar('')}>Tirar o prazo</Botao>}
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-ht-campos"><div>
        <label className="acn-label" htmlFor="acn-ht-prazo-edit">Prazo</label>
        <input id="acn-ht-prazo-edit" type="date" className="acn-input" value={prazo} onChange={e => setPrazo(e.target.value)} autoFocus />
      </div></div>
    </JanelaVn>
  );
}

// ─── Modal Pausar (motivo obrigatório) ────────────────────────────────────────
function ModalPausar({ tarefa, onClose, onPausado }: { tarefa: TarefaEng; onClose: () => void; onPausado: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);

  const confirmar = async () => {
    if (!motivo.trim()) { alert('Informe o motivo da pausa.'); return; }
    setSalvando(true);
    const pausas = [...(tarefa.pausas || []), { motivo: motivo.trim(), pausado_em: new Date().toISOString(), retomado_em: null }];
    const { data, error } = await supabase.from('engenharia_horas_tarefas').update({
      status: 'pausada', pausas, atualizado_em: new Date().toISOString(),
    }).eq('id', tarefa.id).select('id');
    setSalvando(false);
    if (error || !(data || []).length) { alert('Não foi possível pausar a tarefa: ' + (error?.message || 'o banco não atualizou a tarefa') + '.'); return; }   // o motivo digitado fica na janela
    onPausado();
  };

  return (
    <JanelaVn tamanho="pequena" nome="Pausar Tarefa" titulo="Pausar Tarefa" sub={tarefa.titulo} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" icone={mdiPause} disabled={salvando} onClick={confirmar}>{salvando ? 'Salvando...' : 'Confirmar Pausa'}</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-ht-campos"><div>
        <label className="acn-label" htmlFor="acn-ht-motivo">Motivo da Pausa *</label>
        <textarea id="acn-ht-motivo" className="acn-input" rows={3}
          placeholder="Ex: Aguardando material, reunião, fim do expediente..."
          value={motivo} onChange={e => setMotivo(e.target.value)} autoFocus />
      </div></div>
    </JanelaVn>
  );
}

// ─── Observações da tarefa ─────────────────────────────────────────────────────
// Texto livre da tarefa. Abre já com o que foi escrito, pronto para completar ou
// corrigir. Não mexe em atualizado_em: a pausa automática usa esse campo para
// não gravar por cima de outra alteração, e uma observação não muda o tempo.
function ModalObs({ tarefa, onClose, onSalvo }: { tarefa: TarefaEng; onClose: () => void; onSalvo: () => void }) {
  const [texto, setTexto] = useState(tarefa.observacoes || '');
  const [salvando, setSalvando] = useState(false);
  const temAntes = !!String(tarefa.observacoes || '').trim();
  const salvar = async () => {
    setSalvando(true);
    const { error } = await supabase.from('engenharia_horas_tarefas')
      .update({ observacoes: texto.trim() || null }).eq('id', tarefa.id);
    setSalvando(false);
    if (error) { alert('Não foi possível salvar a observação: ' + error.message); return; }
    onSalvo();
  };
  return (
    <JanelaVn tamanho="pequena" nome="Observações da tarefa" titulo="Observações" sub={tarefa.titulo} onFechar={onClose}
      rodape={<>
        <Botao data-acn-salvar variante="primario" disabled={salvando || texto === (tarefa.observacoes || '')} onClick={salvar}>
          {salvando ? 'Salvando...' : temAntes ? 'Salvar alterações' : 'Salvar observação'}
        </Botao>
        <Botao onClick={onClose}>Fechar</Botao>
      </>}>
      <div className="acn-ht-campos">
        <textarea className="acn-input" rows={7}
          placeholder="Anote informações desta tarefa: medidas, pendências, contatos, decisões..."
          aria-label="Observações da tarefa" value={texto} onChange={e => setTexto(e.target.value)} autoFocus
          onFocus={e => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }} />
      </div>
    </JanelaVn>
  );
}

// ─── Editar a descrição ───────────────────────────────────────────────────────
function ModalDescricao({ tarefa, onClose, onSalvar }: { tarefa: TarefaEng; onClose: () => void; onSalvar: (novo: string) => Promise<void> }) {
  const [texto, setTexto] = useState<string>(tarefa.titulo || '');
  const [salvando, setSalvando] = useState(false);
  const trava = useRef(false);
  const salvar = async () => {
    if (trava.current) return;
    trava.current = true; setSalvando(true);
    try { await onSalvar(texto); } finally { trava.current = false; setSalvando(false); }
  };
  return (
    <JanelaVn tamanho="pequena" nome="Descrição da tarefa" titulo="Descrição da tarefa" onFechar={onClose}
      rodape={<><Botao variante="primario" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar'}</Botao><Botao onClick={onClose}>Cancelar</Botao></>}>
      <div className="acn-ht-campos">
        <input className="acn-input" autoFocus value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void salvar(); if (e.key === 'Escape') onClose(); }} aria-label="Descrição da tarefa" />
      </div>
    </JanelaVn>
  );
}

// ─── O que se faz com uma tarefa ──────────────────────────────────────────────
type PropsDaTarefa = {
  tarefa: TarefaEng; agora: number; onAtualizado: () => void; currentUser: UsuarioLogado; ctx: ContextoHorario;
  onForaDoHorario: (tarefa: TarefaEng, acao: 'iniciar' | 'retomar') => void; onAbrir: (tarefa: TarefaEng) => void;
};
// 25/12/2026 (etapa 9 do visual novo): a linha da Tabela e o detalhe da Lista saem daqui, então os botões, o menu e as regras são os mesmos nas duas visões.
function useTarefa({ tarefa, agora, onAtualizado, currentUser, ctx, onForaDoHorario, onAbrir }: PropsDaTarefa) {
  const [modalPausar, setModalPausar] = useState(false);
  const [verLog, setVerLog] = useState(false);
  const [editTitulo, setEditTitulo] = useState(false);
  const [modalObs, setModalObs] = useState(false);
  const [modalOpl, setModalOpl] = useState(false);
  const [modalAnexos, setModalAnexos] = useState(false);
  const [modalParticipantes, setModalParticipantes] = useState(false);
  const [modalPrazo, setModalPrazo] = useState(false);
  const ocupado = useRef(false);   // 7.x: clique duplo repetia a gravação
  const temObs = !!String(tarefa.observacoes || '').trim();
  // contagem vem da lista (uma consulta para todas as tarefas, não uma por linha)
  const qtdAnexos = tarefa._anexos || 0;
  const salvarTitulo = async (texto: string) => {
    const novo = texto.trim();
    if (!novo) { alert('A descrição da tarefa não pode ficar em branco.'); return; }
    if (novo !== tarefa.titulo) {
      const { error } = await supabase.from('engenharia_horas_tarefas')
        .update({ titulo: novo, atualizado_em: new Date().toISOString() }).eq('id', tarefa.id);
      if (error) { alert('Não foi possível salvar a descrição: ' + error.message); return; }
    }
    setEditTitulo(false);
    onAtualizado();
  };

  // o tempo só conta no horário de contagem ou em hora extra aprovada da pessoa
  const extras = extrasAprovadas(ctx, tarefa.responsavel_nome || '');
  const decorrido = segundosContados(tarefa, agora, ctx.feriados, extras);
  const liberadoAgora = () => !!janelaNoInstante(Date.now(), ctx.feriados, extras);
  const ultimaPausa = (tarefa.pausas || [])[(tarefa.pausas || []).length - 1];
  const pausaAutomatica = tarefa.status === 'pausada' && ultimaPausa?.automatica && !ultimaPausa?.retomado_em;
  const extraAgora = extras.find(([a, b]) => a <= agora && agora < b);
  const pedidoPendente = horasExtrasDaPessoa(ctx.extras, tarefa.responsavel_nome || '', 'pendente')
    .find((x) => new Date(x.fim).getTime() > agora);

  const iniciar = async () => {
    if (ocupado.current) return;
    if (!liberadoAgora()) { onForaDoHorario(tarefa, 'iniciar'); return; }
    ocupado.current = true;
    const erro = await iniciarTarefa(tarefa);
    ocupado.current = false;
    if (erro) { alert('Não foi possível iniciar a tarefa: ' + erro + '.'); return; }
    onAtualizado();
  };

  const retomar = async () => {
    if (ocupado.current) return;
    if (!liberadoAgora()) { onForaDoHorario(tarefa, 'retomar'); return; }
    ocupado.current = true;
    const erro = await retomarTarefa(tarefa);
    ocupado.current = false;
    if (erro) { alert('Não foi possível retomar a tarefa: ' + erro + '.'); return; }
    onAtualizado();
  };

  const concluir = async () => {
    if (ocupado.current) return;
    if (!await confirmar('Concluir esta tarefa?')) return;
    ocupado.current = true;
    const total = segundosContados(tarefa, Date.now(), ctx.feriados, extras);
    const { data, error } = await supabase.from('engenharia_horas_tarefas').update({
      status: 'concluida', data_conclusao: new Date().toISOString(), tempo_total_segundos: total,
    }).eq('id', tarefa.id).select('id');
    ocupado.current = false;
    if (error || !(data || []).length) { alert('Não foi possível concluir a tarefa: ' + (error?.message || 'o banco não atualizou a tarefa') + '.'); return; }
    onAtualizado();
  };

  const atrasada = !!tarefa.prazo && tarefa.status !== 'concluida' && String(tarefa.prazo).slice(0, 10) < diaDeHoje();
  const itensDoMenu = (naTabela: boolean): ItemMenu[] => [
    { rotulo: 'Abrir em janela (com link)', icone: mdiOpenInNew, onClick: () => onAbrir && onAbrir(tarefa), oculto: !onAbrir },
    { rotulo: temObs ? 'Ver observações' : 'Adicionar observação', icone: mdiNoteTextOutline, onClick: () => setModalObs(true) },
    // na Lista as pausas já estão à vista, embaixo do tempo
    { rotulo: `${verLog ? 'Ocultar' : 'Ver'} pausas (${(tarefa.pausas || []).length})`, icone: mdiPause, onClick: () => setVerLog(v => !v), oculto: !naTabela || !(tarefa.pausas || []).length },
    { rotulo: 'Editar descrição', icone: mdiPencilOutline, onClick: () => setEditTitulo(true), oculto: tarefa.status === 'concluida' },
    { rotulo: tarefa.prazo ? 'Mudar o prazo' : 'Definir prazo', icone: mdiCalendarOutline, onClick: () => setModalPrazo(true), oculto: tarefa.status === 'concluida' },
    { rotulo: tarefa.numero_opl ? 'Trocar OP vinculada' : 'Vincular a uma OP', icone: mdiLink, onClick: () => setModalOpl(true) },
    // tarefa concluída também anexa: desenho e foto do resultado
    // costumam aparecer depois que ela fecha (24/09/2026)
    { rotulo: qtdAnexos ? `Anexos (${qtdAnexos})` : 'Anexar arquivo', icone: mdiPaperclip, onClick: () => setModalAnexos(true) },
    { rotulo: participantesDe(tarefa).length ? `Participantes (${participantesDe(tarefa).length})` : 'Participantes', icone: mdiAccountMultipleOutline, onClick: () => setModalParticipantes(true) },
  ];
  const botoes = (pequeno: boolean) => (
    <>
      {tarefa.status === 'nao_iniciada' && <Botao variante="primario" pequeno={pequeno} icone={mdiPlay} onClick={iniciar}>Iniciar</Botao>}
      {tarefa.status === 'pausada' && <Botao variante="primario" pequeno={pequeno} icone={mdiPlay} onClick={retomar}>Retomar</Botao>}
      {tarefa.status === 'em_andamento' && <Botao pequeno={pequeno} icone={mdiPause} onClick={() => setModalPausar(true)}>Pausar</Botao>}
      {(tarefa.status === 'em_andamento' || tarefa.status === 'pausada') && <Botao variante={tarefa.status === 'em_andamento' ? 'primario' : undefined} pequeno={pequeno} icone={mdiCheck} onClick={concluir}>Concluir</Botao>}
    </>
  );
  /** automática, hora extra em curso, hora extra esperando: o que se lê junto da situação */
  const avisosDaSituacao = (
    <>
      {pausaAutomatica && <SeloVn>automática · fim do horário</SeloVn>}
      {tarefa.status !== 'concluida' && extraAgora && <SeloVn tom="info">hora extra até {new Date(extraAgora[1]).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</SeloVn>}
      {tarefa.status !== 'concluida' && !extraAgora && pedidoPendente && <SeloVn tom="atencao">hora extra aguardando aprovação</SeloVn>}
    </>
  );
  const prazo = tarefa.prazo && (
    <span className={'acn-ht-prazo-txt' + (atrasada ? ' acn-txt-erro' : '')} data-teste="prazo-tarefa">Prazo {diaBRCurto(tarefa.prazo)}{atrasada ? ' · atrasada' : ''}</span>
  );
  const janelas = (
    <>
      {editTitulo && createPortal(<ModalDescricao tarefa={tarefa} onClose={() => setEditTitulo(false)} onSalvar={salvarTitulo} />, document.body)}
      {modalPrazo && createPortal(
        <ModalPrazo tarefa={tarefa} onClose={() => setModalPrazo(false)}
          onSalvo={() => { setModalPrazo(false); onAtualizado(); }} />,
        document.body,
      )}
      {modalOpl && createPortal(
        <ModalVincularOpl tarefa={tarefa} onClose={() => setModalOpl(false)}
          onSalvo={() => { setModalOpl(false); onAtualizado(); }} />,
        document.body,
      )}
      {modalObs && createPortal(
        <ModalObs tarefa={tarefa} onClose={() => setModalObs(false)}
          onSalvo={() => { setModalObs(false); onAtualizado(); }} />,
        document.body,
      )}
      {modalAnexos && createPortal(
        <ModalAnexosTarefa tarefa={tarefa} currentUser={currentUser}
          onClose={() => setModalAnexos(false)} onMudou={onAtualizado} />,
        document.body,
      )}
      {modalParticipantes && createPortal(
        <ModalEditarParticipantes titulo={tarefa.titulo} inicial={participantesDe(tarefa)} donoEmail={tarefa.criado_por!}
          onClose={() => setModalParticipantes(false)}
          onSalvar={async (lista) => {
            const { error } = await supabase.from('engenharia_horas_tarefas').update({ participantes: lista, atualizado_em: new Date().toISOString() }).eq('id', tarefa.id);
            if (error) return 'Não foi possível salvar: ' + error.message;
            const falhas = await notificarParticipantes({ novos: novosParticipantes(participantesDe(tarefa), lista), autor: currentUser, contexto: 'tarefa_engenharia', contextoId: String(tarefa.id),
              descricao: 'Tarefa da Engenharia: ' + String(tarefa.titulo || '').trim(), abaDestino: 'calendario', trecho: 'Você foi adicionado à tarefa "' + String(tarefa.titulo || '').trim() + '"' });
            onAtualizado();
            if (falhas.length) mostrarAviso('Salvo, mas não foi possível avisar: ' + falhas.join('; '), 'erro');   // a lista está gravada: a janela fecha
          }} />,
        document.body,
      )}
      {modalPausar && createPortal(
        <ModalPausar tarefa={tarefa} onClose={() => setModalPausar(false)}
          onPausado={() => { setModalPausar(false); onAtualizado(); }} />,
        document.body,
      )}
    </>
  );
  return { tempo: tarefa.data_inicio ? fmtDuracao(decorrido) : '—', atrasada, temObs, verLog, itensDoMenu, botoes, avisosDaSituacao, prazo, janelas, abrirObs: () => setModalObs(true) };
}

function PausasDaTarefa({ pausas }: { pausas: PausaDaTarefa[] }) {
  return (
    <div className="acn-ht-pausas">
      {pausas.map((p, i) => (
        <div key={i}>
          <strong>{fmtDtHr(p.pausado_em)}</strong>{p.retomado_em ? ` → ${fmtDtHr(p.retomado_em)}` : ' (pausa ativa)'}
          <p>Motivo: {p.motivo}</p>
        </div>
      ))}
    </div>
  );
}

// ─── A linha da Tabela ────────────────────────────────────────────────────────
function LinhaTarefa(props: PropsDaTarefa) {
  const { tarefa, currentUser } = props;
  const x = useTarefa(props);
  return (
    <>
      <tr data-tarefa={tarefa.id}>
        <td>
          <span className="acn-ht-nome">{tarefa.titulo}</span>
          {x.temObs && <Botao variante="discreto" pequeno icone={mdiNoteTextOutline} onClick={x.abrirObs} title="Tem observações — clique para ver" aria-label="Ver observações" />}
          {participantesDe(tarefa).length > 0 && <div className="acn-ht-apoio"><ListaParticipantes item={tarefa} usuario={currentUser} /></div>}
          {x.prazo && <div className="acn-ht-apoio">{x.prazo}</div>}
          {tarefa.numero_opl && <div className="acn-ht-apoio">OP <LinkOpl opl={tarefa.numero_opl as unknown as Opl} currentUser={currentUser} discreto /></div>}
        </td>
        <td>{tarefa.responsavel_nome || '—'}</td>
        <td><div className="acn-ht-selos"><SeloStatus status={tarefa.status} />{x.avisosDaSituacao}</div></td>
        <td className="acn-ht-tempo" data-pausada={tarefa.status === 'pausada' || undefined}>{x.tempo}</td>
        <td>{fmtDtHr(tarefa.data_inicio)}</td>
        <td>
          {/* Só as ações rápidas ficam à vista; o resto vai para o ⋯ */}
          <div className="acn-ht-acoes">{x.botoes(true)}<MenuAcoes rotulo="Mais ações da tarefa" itens={x.itensDoMenu(true)} /></div>
        </td>
      </tr>
      {x.verLog && <tr><td colSpan={6}><PausasDaTarefa pausas={tarefa.pausas || []} /></td></tr>}
      {x.janelas}
    </>
  );
}

// ─── A tarefa ao lado da Lista ────────────────────────────────────────────────
function DetalheTarefa(props: PropsDaTarefa) {
  const { tarefa, currentUser } = props;
  const x = useTarefa(props);
  const pausas: PausaDaTarefa[] = tarefa.pausas || [];
  return (
    <div data-teste="detalhe-tarefa" data-tarefa={tarefa.id}>
      <TituloVn selos={<><SeloStatus status={tarefa.status} />{x.avisosDaSituacao}</>} sub={tarefa.numero_opl ? <>OP <LinkOpl opl={tarefa.numero_opl as unknown as Opl} currentUser={currentUser} discreto /></> : undefined}>{tarefa.titulo}</TituloVn>
      <DadosVn dados={[
        { rotulo: 'Tempo', valor: x.tempo },
        { rotulo: 'Responsável', valor: tarefa.responsavel_nome || '—' },
        { rotulo: 'Prazo', valor: tarefa.prazo ? <>{diaBRCurto(tarefa.prazo)}{x.atrasada ? ' · atrasada' : ''}</> : '—', tom: x.atrasada ? 'ruim' : undefined },
        { rotulo: 'Início', valor: fmtDtHr(tarefa.data_inicio) },
        ...(tarefa.data_conclusao ? [{ rotulo: 'Concluída em', valor: fmtDtHr(tarefa.data_conclusao) }] : []),
      ]} />
      <AcoesVn fim={<MenuAcoes rotulo="Mais ações da tarefa" itens={x.itensDoMenu(false)} />}>{x.botoes(false)}</AcoesVn>
      {participantesDe(tarefa).length > 0 && <ParteVn titulo="Participantes"><ListaParticipantes item={tarefa} usuario={currentUser} /></ParteVn>}
      {x.temObs && <ParteVn titulo="Observações"><p className="acn-ht-texto">{tarefa.observacoes}</p></ParteVn>}
      {pausas.length > 0 && <ParteVn titulo={`Pausas (${pausas.length})`}><PausasDaTarefa pausas={pausas} /></ParteVn>}
      {x.janelas}
    </div>
  );
}

// ─── Horas das tarefas nos relatórios ──────────────────────────────────────────
// Mesma regra do cronômetro (HorarioContagem.ts): conta de segunda a sexta, das 6:00 às
// 19:45, fora dos feriados, ou dentro de hora extra aprovada; sem as pausas. Tarefa
// esquecida rodando para de contar no fim do horário. Tarefas da mesma pessoa rodando ao
// mesmo tempo contam uma vez só nas horas dessa pessoa (união dos intervalos).
const somaDias = (porDia: Record<string, number>, de?: string, ate?: string) =>
  Object.entries(porDia).reduce((s, [d, v]) => (!de || (d >= de && d <= ate!)) ? s + v : s, 0);
const diaISO = (d: string | number | Date | null | undefined) => d ? new Date(d).toLocaleDateString('sv-SE') : '';
const fmtHoras = (seg: number) => {
  if (!seg || seg < 60) return '—';
  if (seg < 3600) return Math.round(seg / 60) + ' min';
  const h = seg / 3600;
  return (h < 10 ? h.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(h).toLocaleString('pt-BR')) + ' h';
};
const nomeResp = (t: TarefaEng) => t.responsavel_nome || 'Sem responsável';

// Tarefas criadas no período ou em execução em algum momento dele (mesma seleção nos dois relatórios)
async function buscarTarefasDoPeriodo(de: string, ate: string) {
  const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const ini = iso(new Date(de + 'T00:00:00')), fim = iso(new Date(ate + 'T23:59:59'));
  const { data, error } = await supabase.from('engenharia_horas_tarefas').select('*')
    .or(`and(criado_em.gte.${ini},criado_em.lte.${fim}),and(data_inicio.lte.${fim},data_conclusao.gte.${ini}),and(data_inicio.lte.${fim},data_conclusao.is.null)`)
    .order('criado_em', { ascending: false });
  return { tarefas: data || [], error };
}
type Periodo = { de: string; ate: string };
const noPeriodo = (d: string, periodo: Periodo) => !!d && d >= periodo.de && d <= periodo.ate;
// Cada tarefa com o tempo contado (normal e hora extra) e as pausas no horário
function horasDasTarefas(tarefas: TarefaEng[], periodo: Periodo, agora: number, ctx: ContextoHorario) {
  return tarefas.map(t => {
    const extras = extrasAprovadas(ctx, t.responsavel_nome || '');
    const { rodando: trechos, pausada: pausasRegistradas } = trechosDaTarefa(t, agora);
    const { contados, cortes } = aplicarHorario(trechos, ctx.feriados, extras);
    const { extra } = separarNormalExtra(contados, ctx.feriados);
    // parada = pausas registradas + tempo depois da pausa automática, só dentro do horário
    const paradas = unirIntervalos([...pausasRegistradas, ...cortes]);
    const pausada = paradas.length
      ? intersecao(paradas, janelasPermitidas(paradas[0][0], paradas[paradas.length - 1][1], ctx.feriados, extras))
      : [];
    const trabalho = segundosPorDia(contados);
    return {
      t, rodando: contados, pausada, extra, extras, trabalho,
      concluidaNoPeriodo: t.status === 'concluida' && noPeriodo(diaISO(t.data_conclusao), periodo),
      seg: somaDias(trabalho, periodo.de, periodo.ate),
      total: somaDias(trabalho),
      pausas: (t.pausas || []).filter((p: PausaDaTarefa) => noPeriodo(diaISO(p.pausado_em), periodo)),
      aberta: t.status === 'em_andamento' || t.status === 'pausada',
    };
  });
}
// Horas de um grupo de tarefas: por pessoa, a união dos intervalos (tarefas em paralelo
// não contam em dobro); entre pessoas diferentes, soma.
function porDiaDaPessoa(itens: Livre[], campo: 'rodando' | 'pausada' | 'extra' = 'rodando') {
  const grupos: Record<string, number[][]> = {};
  itens.forEach(x => { const k = nomeResp(x.t); grupos[k] = (grupos[k] || []).concat(x[campo]); });
  return Object.fromEntries(Object.entries(grupos).map(([k, ints]) => [k, segundosPorDia(unirIntervalos(ints))])) as Record<string, Record<string, number>>;
}
function horasDoGrupo(itens: Livre[], periodo: Periodo, campo: 'rodando' | 'pausada' | 'extra' = 'rodando') {
  return Object.values(porDiaDaPessoa(itens, campo)).reduce((s, dias) => s + somaDias(dias, periodo.de, periodo.ate), 0);
}

const SITUACAO_EXTRA: Record<string, string> = { pendente: 'Aguardando aprovação', aprovada: 'Aprovada', recusada: 'Recusada', cancelada: 'Cancelada' };

// ─── Relatório gerencial (Gerentes e Admin) ─────────────────────────────────────
function RelatorioGerencial() {
  const [de, setDe] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toLocaleDateString('sv-SE'); });
  const [ate, setAte] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [periodo, setPeriodo] = useState({ de: '', ate: '' });
  const [pessoa, setPessoa] = useState('');
  const [dados, setDados] = useState<TarefaEng[]>([]);
  const [clientes, setClientes] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());
  const [ctx, setCtx] = useState<ContextoHorario>(CONTEXTO_VAZIO);
  const [pedidos, setPedidos] = useState<Livre[]>([]);
  const [incompleto, setIncompleto] = useState('');   // 7.x: leitura que falhou deixava o relatório sem os clientes, os pedidos ou os feriados, sem avisar

  const buscar = async () => {
    if (!de || !ate || de > ate) { alert('Período inválido: a data inicial precisa ser igual ou anterior à final.'); return; }
    setCarregando(true);
    const { tarefas: lista, error } = await buscarTarefasDoPeriodo(de, ate);
    if (error) { setCarregando(false); alert('Não foi possível carregar as tarefas: ' + error.message); return; }
    const ids = [...new Set(lista.map(t => t.opl_id).filter(Boolean))];
    let mapa: Record<string, string> = {};
    const faltou: string[] = [];
    if (ids.length) {
      const { data: ops, error: erroOps } = await supabase.from('oples').select('id, cliente_nome').in('id', ids as string[]);
      if (erroOps) faltou.push('os nomes dos clientes (' + erroOps.message + ')');
      mapa = Object.fromEntries((ops || []).map(o => [o.id, o.cliente_nome || '—']));
    }
    const [contexto, { data: pedidosDoPeriodo, error: erroPedidos }] = await Promise.all([
      carregarContextoHorario(),
      supabase.from('horas_extras').select('*')
        .lt('inicio', new Date(ate + 'T23:59:59').toISOString()).gt('fim', new Date(de + 'T00:00:00').toISOString())
        .order('inicio', { ascending: false }),
    ]);
    if (erroPedidos) faltou.push('os pedidos de hora extra (' + erroPedidos.message + ')');
    if (contexto.erro) faltou.push('os feriados e as horas extras aprovadas (' + contexto.erro + ')');
    setIncompleto(faltou.join('; '));
    setDados(lista); setClientes(mapa); setCtx(contexto); setPedidos(pedidosDoPeriodo || []);
    setPeriodo({ de, ate }); setAgora(Date.now());
    setCarregando(false);
  };
  useEffect(() => { buscar(); }, []);

  const pessoas = [...new Set(dados.map(nomeResp))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const itens = horasDasTarefas(dados.filter(t => !pessoa || nomeResp(t) === pessoa), periodo, agora, ctx);
  const soma = (xs: Livre[], k: string) => xs.reduce((s, x) => s + x[k], 0);
  const media = (xs: Livre[]) => xs.length ? soma(xs, 'total') / xs.length : 0;

  const concluidas = itens.filter(x => x.concluidaNoPeriodo);
  const totalSeg = horasDoGrupo(itens, periodo);
  const totalPausado = horasDoGrupo(itens, periodo, 'pausada');
  const totalExtra = horasDoGrupo(itens, periodo, 'extra');
  const nPausas = itens.reduce((s, x) => s + x.pausas.length, 0);
  const diasPorPessoa = porDiaDaPessoa(itens);
  const extrasPorPessoa = porDiaDaPessoa(itens, 'extra');
  const pedidosVisiveis = pedidos.filter(x => !pessoa || mesmaPessoa(x.pessoa_nome, [normNome(pessoa)]));

  const porPessoa = [...new Set(itens.map(x => nomeResp(x.t)))].map(nome => {
    const xs = itens.filter(x => nomeResp(x.t) === nome);
    const conc = xs.filter(x => x.concluidaNoPeriodo);
    return {
      nome, tarefas: xs.length, concluidas: conc.length, abertas: xs.filter(x => x.aberta).length,
      naoIniciadas: xs.filter(x => x.t.status === 'nao_iniciada').length,
      seg: horasDoGrupo(xs, periodo), extra: horasDoGrupo(xs, periodo, 'extra'), media: media(conc),
      pausado: horasDoGrupo(xs, periodo, 'pausada'), pausas: xs.reduce((s, x) => s + x.pausas.length, 0),
    };
  }).sort((a, b) => b.seg - a.seg || a.nome.localeCompare(b.nome, 'pt-BR'));

  const dias = [...new Set(Object.values(diasPorPessoa).flatMap(d => Object.keys(d)))].filter(d => noPeriodo(d, periodo)).sort().reverse();
  const porDia = dias.map(dia => {
    const linha: Livre = { dia, total: 0, extra: 0 };
    porPessoa.forEach(p => {
      linha[p.nome] = diasPorPessoa[p.nome]?.[dia] || 0;
      linha.total += linha[p.nome];
      linha.extra += extrasPorPessoa[p.nome]?.[dia] || 0;
    });
    return linha;
  });

  const agrupar = (chave: (x: Livre) => string | null) => (Object.values(itens.reduce((acc: Record<string, Livre>, x) => {
    const k = chave(x);
    if (k == null) return acc;
    if (!acc[k]) acc[k] = { nome: k, cliente: x.t.opl_id ? (clientes[x.t.opl_id] || '—') : '—', itens: [], ops: new Set(), pessoas: new Set() };
    acc[k].itens.push(x); acc[k].pessoas.add(nomeResp(x.t));
    if (x.t.numero_opl) acc[k].ops.add(x.t.numero_opl);
    return acc;
  }, {})) as Livre[]).map((g): Livre => ({ ...g, tarefas: g.itens.length, seg: horasDoGrupo(g.itens, periodo) })).sort((a, b) => b.seg - a.seg);
  const porOp = agrupar(x => x.t.numero_opl || 'Sem OP');
  const opsComHoras = porOp.filter(o => o.nome !== 'Sem OP' && o.seg > 0);
  const mediaPorOp = opsComHoras.length ? soma(opsComHoras, 'seg') / opsComHoras.length : 0;
  const porCliente = agrupar(x => x.t.opl_id ? (clientes[x.t.opl_id] || '—') : null);

  const inicioPeriodo = periodo.de ? new Date(periodo.de + 'T00:00:00').getTime() : 0;
  const fimPeriodo = periodo.ate ? new Date(periodo.ate + 'T00:00:00').getTime() + 86400000 : 0;
  const motivos = Object.values(itens.reduce((acc: Record<string, Livre>, x) => {
    const fimTarefa = x.t.status === 'concluida' && x.t.data_conclusao ? new Date(x.t.data_conclusao).getTime() : agora;
    (x.t.pausas || []).forEach((p: PausaDaTarefa) => {
      if (!p.pausado_em) return;
      const k = String(p.motivo || '—').trim();
      if (!acc[k]) acc[k] = { motivo: k, vezes: 0, seg: 0 };
      if (x.pausas.includes(p)) acc[k].vezes++;
      const pi = Math.max(new Date(p.pausado_em).getTime(), inicioPeriodo);
      const pf = Math.min(p.retomado_em ? new Date(p.retomado_em).getTime() : fimTarefa, fimPeriodo);
      // só o tempo parado dentro do horário de contagem (ou de hora extra aprovada)
      if (pf > pi) acc[k].seg += Math.round(somaMs(intersecao([[pi, pf]], janelasPermitidas(pi, pf, ctx.feriados, x.extras))) / 1000);
    });
    return acc;
  }, {})).filter((m) => m.vezes > 0 || m.seg > 0).sort((a, b) => b.vezes - a.vezes || b.seg - a.seg) as Livre[];

  const dataBr = (d: string) => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '';
  const imprimir = () => {
    const w = window.open('', '_blank');
    if (!w) { alert('O navegador bloqueou a janela de impressão. Libere pop-ups para este site e tente de novo.'); return; }
    const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c]);
    const tabela = (cab: string[], linhas: unknown[][]) => `<table><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Relatório gerencial da Engenharia</title>
      <style>${CSS_DO_PAPEL}body{margin:24px}h1{font-size:18px}h2{font-size:13px;color:#0b3f50;margin:18px 0 6px;padding-bottom:3px;border-bottom:0}
      .sub{color:#52606b}th,td{padding:4px 6px}th{font-size:10px;text-transform:uppercase;letter-spacing:.04em}</style></head><body>
      <h1>Relatório gerencial da Engenharia</h1>
      <div class="sub">${dataBr(periodo.de)} a ${dataBr(periodo.ate)} · ${esc(pessoa || 'equipe inteira')} · o tempo conta ${HORARIO_CONTAGEM_TEXTO}, sem as pausas; fora disso, só hora extra aprovada</div>
      <p>Horas trabalhadas: <b>${fmtHoras(totalSeg)}</b> (${fmtHoras(totalExtra)} de hora extra) · Tarefas: ${itens.length} (${concluidas.length} concluídas no período) · Média por tarefa concluída: ${fmtHoras(media(concluidas))} · Média por OP: ${fmtHoras(mediaPorOp)} · Em pausa: ${fmtHoras(totalPausado)}</p>
      <h2>Por pessoa</h2>${tabela(['Pessoa', 'Tarefas', 'Concluídas', 'Em aberto', 'Horas', 'Hora extra', 'Média/tarefa', 'Em pausa'], porPessoa.map(p => [p.nome, p.tarefas, p.concluidas, p.abertas, fmtHoras(p.seg), fmtHoras(p.extra), fmtHoras(p.media), fmtHoras(p.pausado)]))}
      <h2>Horas por dia</h2>${tabela(['Dia', ...porPessoa.map(p => p.nome), 'Hora extra', 'Total'], porDia.map(l => [dataBr(l.dia), ...porPessoa.map(p => fmtHoras(l[p.nome])), fmtHoras(l.extra), fmtHoras(l.total)]))}
      <h2>Horas por OP</h2>${tabela(['OP', 'Cliente', 'Tarefas', 'Horas', 'Pessoas'], porOp.map(o => [o.nome, o.cliente, o.tarefas, fmtHoras(o.seg), [...o.pessoas].join(', ')]))}
      ${pedidosVisiveis.length ? `<h2>Pedidos de hora extra</h2>${tabela(['Pessoa', 'Quando', 'Motivo', 'Situação', 'Decidido por'], pedidosVisiveis.map(x => [x.pessoa_nome, textoPeriodo(x.inicio, x.fim), x.motivo, (SITUACAO_EXTRA[x.status] || x.status) + (x.registro_direto ? ' (direto)' : ''), x.decidido_por_nome || '—']))}` : ''}
      ${motivos.length ? `<h2>Motivos de pausa</h2>${tabela(['Motivo', 'Vezes', 'Horas em pausa'], motivos.map(m => [m.motivo, m.vezes, fmtHoras(m.seg)]))}` : ''}
      </body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  };

  const numero = (val: React.ReactNode, sub: string) => <>{carregando ? '…' : val}<small className="acn-ht-num-sub">{sub}</small></>;
  const vazio = <div className="acn-empty">Nenhuma tarefa com atividade no período.</div>;

  return (
    <div>
      <div className="acn-ht-filtros">
          <div><label className="acn-label">De</label><input type="date" className="acn-input" value={de} onChange={e => setDe(e.target.value)} /></div>
          <div><label className="acn-label">Até</label><input type="date" className="acn-input" value={ate} onChange={e => setAte(e.target.value)} /></div>
          <div><label className="acn-label">Pessoa</label>
            <select className="acn-input" value={pessoa} onChange={e => setPessoa(e.target.value)}>
              <option value="">Equipe inteira</option>
              {pessoas.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <Botao variante="primario" onClick={buscar} disabled={carregando}>{carregando ? 'Carregando…' : 'Atualizar'}</Botao>
          <Botao className="acn-ht-direita" onClick={imprimir} disabled={carregando || !itens.length}>Imprimir</Botao>
      </div>
      <p className="acn-ajuda acn-ht-regra">O tempo conta {HORARIO_CONTAGEM_TEXTO}, sem as pausas; fora disso, só com hora extra aprovada. Entram as tarefas criadas no período ou em execução em algum momento dele.</p>

      {incompleto && <div className="acn-ht-aviso"><Faixa tom="atencao">Não foi possível ler {incompleto}. O relatório está incompleto: as horas podem sair diferentes do real.</Faixa></div>}

      <DadosVn dados={[
        { rotulo: 'Horas trabalhadas', valor: numero(fmtHoras(totalSeg), totalExtra ? `${fmtHoras(totalExtra)} de hora extra` : 'no período, sem hora extra') },
        { rotulo: 'Tarefas', valor: numero(itens.length, `${concluidas.length} concluídas · ${itens.filter(x => x.aberta).length} em aberto`) },
        { rotulo: 'Média por tarefa', valor: numero(fmtHoras(media(concluidas)), 'das concluídas no período') },
        { rotulo: 'Tempo em pausa', valor: numero(fmtHoras(totalPausado), `${nPausas} pausa(s) no período`) },
      ]} />

      <BlocoVn titulo={<>Por pessoa</>}>
        <div className="acn-rolagem">
          {porPessoa.length === 0 ? vazio : (
            <table className="acn-tabela">
              <thead><tr><th>Pessoa</th><th className="acn-ht-n">Tarefas</th><th className="acn-ht-n">Concluídas</th><th className="acn-ht-n">Em aberto</th><th className="acn-ht-n">Não iniciadas</th><th className="acn-ht-n">Horas</th><th className="acn-ht-n">Hora extra</th><th className="acn-ht-n">Média/tarefa</th><th className="acn-ht-n">Em pausa</th></tr></thead>
              <tbody>
                {porPessoa.map(p => (
                  <tr key={p.nome}>
                    <td className="acn-forte">{p.nome}</td>
                    <td className="acn-num acn-ht-n">{p.tarefas}</td>
                    <td className="acn-num acn-ht-n">{p.concluidas}</td>
                    <td className="acn-num acn-ht-n">{p.abertas}</td>
                    <td className="acn-num acn-ht-n">{p.naoIniciadas}</td>
                    <td className="acn-num acn-forte acn-ht-n">{fmtHoras(p.seg)}</td>
                    <td className="acn-num acn-ht-n">{fmtHoras(p.extra)}</td>
                    <td className="acn-num acn-ht-n">{fmtHoras(p.media)}</td>
                    <td className="acn-num acn-ht-n">{fmtHoras(p.pausado)}{p.pausas ? ` (${p.pausas})` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>

      {porDia.length > 0 && (
        <BlocoVn titulo={<>Horas por dia</>}>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Dia</th>{porPessoa.map(p => <th key={p.nome} className="acn-ht-n">{p.nome}</th>)}<th className="acn-ht-n">Hora extra</th><th className="acn-ht-n">Total</th></tr></thead>
              <tbody>
                {porDia.map(l => (
                  <tr key={l.dia}>
                    <td className="acn-num">{new Date(l.dia + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td>
                    {porPessoa.map(p => <td key={p.nome} className="acn-num acn-ht-n">{fmtHoras(l[p.nome])}</td>)}
                    <td className="acn-num acn-ht-n">{fmtHoras(l.extra)}</td>
                    <td className="acn-num acn-forte acn-ht-n">{fmtHoras(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlocoVn>
      )}

      <BlocoVn titulo={<>Horas por OP{opsComHoras.length > 0 ? ` · média de ${fmtHoras(mediaPorOp)} por OP` : ''}</>}>
        <div className="acn-rolagem">
          {porOp.length === 0 ? vazio : (
            <table className="acn-tabela">
              <thead><tr><th>OP</th><th>Cliente</th><th className="acn-ht-n">Tarefas</th><th className="acn-ht-n">Horas</th><th>Pessoas</th></tr></thead>
              <tbody>
                {porOp.map(o => (
                  <tr key={o.nome}>
                    <td className="acn-mono acn-forte">{o.nome}</td>
                    <td>{o.cliente}</td>
                    <td className="acn-num acn-ht-n">{o.tarefas}</td>
                    <td className="acn-num acn-forte acn-ht-n">{fmtHoras(o.seg)}</td>
                    <td className="acn-fraco">{[...o.pessoas].join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>

      {porCliente.length > 0 && (
        <BlocoVn titulo={<>Horas por cliente</>}>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Cliente</th><th className="acn-ht-n">OPs</th><th className="acn-ht-n">Tarefas</th><th className="acn-ht-n">Horas</th></tr></thead>
              <tbody>
                {porCliente.map(c => (
                  <tr key={c.nome}>
                    <td className="acn-forte">{c.nome}</td>
                    <td className="acn-num acn-ht-n">{c.ops.size}</td>
                    <td className="acn-num acn-ht-n">{c.tarefas}</td>
                    <td className="acn-num acn-forte acn-ht-n">{fmtHoras(c.seg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlocoVn>
      )}

      {motivos.length > 0 && (
        <BlocoVn titulo={<>Motivos de pausa</>}>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Motivo</th><th className="acn-ht-n">Vezes</th><th className="acn-ht-n">Horas em pausa</th></tr></thead>
              <tbody>{motivos.map(m => <tr key={m.motivo}><td className="acn-ht-largo">{m.motivo}</td><td className="acn-num acn-ht-n">{m.vezes}</td><td className="acn-num acn-ht-n">{fmtHoras(m.seg)}</td></tr>)}</tbody>
            </table>
          </div>
        </BlocoVn>
      )}

      {pedidosVisiveis.length > 0 && (
        <BlocoVn titulo={<>Pedidos de hora extra ({pedidosVisiveis.length})</>}>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Pessoa</th><th>Quando</th><th>Motivo</th><th>Situação</th><th>Decidido por</th></tr></thead>
              <tbody>
                {pedidosVisiveis.map(x => (
                  <tr key={x.id}>
                    <td className="acn-forte">{x.pessoa_nome}</td>
                    <td className="acn-num">{textoPeriodo(x.inicio, x.fim)}</td>
                    <td className="acn-ht-largo">{x.motivo}</td>
                    <td>{SITUACAO_EXTRA[x.status] || x.status}{x.registro_direto ? ' (direto)' : ''}</td>
                    <td>
                      {x.decidido_por_nome || (x.status === 'pendente' ? `com ${x.aprovador_nome || '—'}` : '—')}
                      {x.resposta && <div className="acn-fraco">{x.resposta}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlocoVn>
      )}

      <BlocoVn titulo={<>Atividades do período ({itens.length})</>}>
        <div className="acn-rolagem">
          {itens.length === 0 ? vazio : (
            <table className="acn-tabela">
              <thead><tr><th>Tarefa</th><th>Pessoa</th><th>OP</th><th>Status</th><th>Início</th><th>Conclusão</th><th className="acn-ht-n">No período</th><th className="acn-ht-n">Total</th></tr></thead>
              <tbody>
                {itens.map(({ t, seg, total }) => (
                  <tr key={t.id}>
                    <td className="acn-ht-largo">{t.titulo}</td>
                    <td>{nomeResp(t)}</td>
                    <td className="acn-mono">{t.numero_opl || '—'}</td>
                    <td>{STATUS_LABEL[t.status] || t.status}</td>
                    <td className="acn-num">{fmtDtHr(t.data_inicio)}</td>
                    <td className="acn-num">{fmtDtHr(t.data_conclusao)}</td>
                    <td className="acn-num acn-forte acn-ht-n">{fmtHoras(seg)}</td>
                    <td className="acn-num acn-ht-n">{fmtHoras(total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>
    </div>
  );
}

// ─── Relatório por Período ─────────────────────────────────────────────────────
// Gerentes e Admin: equipe inteira (com filtro por pessoa). Demais: só as próprias horas.
function RelatorioHoras({ currentUser }: { currentUser: UsuarioLogado }) {
  const gestor = ehGestorEngenharia(currentUser);
  const [pessoa, setPessoa] = useState('');
  const [de, setDe] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toLocaleDateString('sv-SE'); });
  const [ate, setAte] = useState(() => new Date().toLocaleDateString('sv-SE'));
  const [periodo, setPeriodo] = useState({ de: '', ate: '' });
  const [doPeriodo, setDados] = useState<TarefaEng[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());
  const [ctx, setCtx] = useState<ContextoHorario>(CONTEXTO_VAZIO);
  const [incompleto, setIncompleto] = useState('');

  const buscar = async () => {
    if (!de || !ate || de > ate) { alert('Período inválido: a data inicial precisa ser igual ou anterior à final.'); return; }
    setCarregando(true);
    const { tarefas, error } = await buscarTarefasDoPeriodo(de, ate);
    if (error) { setCarregando(false); alert('Não foi possível carregar as tarefas: ' + error.message); return; }
    // quem não é gerente/admin vê só as tarefas em que é o responsável
    const [meusNomes, contexto] = await Promise.all([
      gestor ? Promise.resolve([] as string[]) : nomesDoUsuario(currentUser),
      carregarContextoHorario(),
    ]);
    setDados(tarefas.filter(t => gestor || mesmaPessoa(t.responsavel_nome, meusNomes)));
    setIncompleto(contexto.erro ? 'os feriados e as horas extras aprovadas (' + contexto.erro + ')' : '');   // 7.x: o relógio contaria feriado como dia útil sem avisar
    setCtx(contexto); setPeriodo({ de, ate }); setAgora(Date.now());
    setCarregando(false);
  };

  useEffect(() => { buscar(); }, []);

  const pessoasRel = [...new Set(doPeriodo.map(nomeResp))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  // mesma conta do relatório gerencial
  const itens = horasDasTarefas(doPeriodo.filter(t => !pessoa || nomeResp(t) === pessoa), periodo, agora, ctx);
  const concluidas = itens.filter(x => x.concluidaNoPeriodo);
  const tempoTotal = horasDoGrupo(itens, periodo);
  const tempoExtra = horasDoGrupo(itens, periodo, 'extra');
  const porResponsavel = [...new Set(itens.map(x => nomeResp(x.t)))].map(nome => {
    const xs = itens.filter(x => nomeResp(x.t) === nome);
    return { nome, total: xs.length, concluidas: xs.filter(x => x.concluidaNoPeriodo).length, seg: horasDoGrupo(xs, periodo), extra: horasDoGrupo(xs, periodo, 'extra') };
  }).sort((a, b) => b.seg - a.seg || a.nome.localeCompare(b.nome, 'pt-BR'));
  const motivosPausa: Record<string, number> = {};
  itens.forEach(x => x.pausas.forEach((p: PausaDaTarefa) => { motivosPausa[p.motivo] = (motivosPausa[p.motivo] || 0) + 1; }));

  return (
    <div>
      {!gestor && <h2 className="acn-ht-dono">Suas horas — {currentUser?.nome || ''}</h2>}
      <div className="acn-ht-filtros">
        <div><label className="acn-label">De</label><input type="date" className="acn-input" value={de} onChange={e => setDe(e.target.value)} /></div>
        <div><label className="acn-label">Até</label><input type="date" className="acn-input" value={ate} onChange={e => setAte(e.target.value)} /></div>
        {gestor && (
          <div><label className="acn-label">Pessoa</label>
            <select className="acn-input" value={pessoa} onChange={e => setPessoa(e.target.value)}>
              <option value="">Equipe inteira</option>
              {pessoasRel.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        )}
        <Botao variante="primario" onClick={buscar}>Filtrar</Botao>
      </div>
      <p className="acn-ajuda acn-ht-regra">O tempo conta {HORARIO_CONTAGEM_TEXTO}, sem as pausas; fora disso, só com hora extra aprovada. Entram as tarefas criadas no período ou em execução em algum momento dele.</p>

      {incompleto && <div className="acn-ht-aviso"><Faixa tom="atencao">Não foi possível ler {incompleto}. O relatório está incompleto: as horas podem sair diferentes do real.</Faixa></div>}

      <DadosVn dados={[
        { rotulo: 'Tarefas no Período', valor: carregando ? '...' : itens.length },
        { rotulo: 'Concluídas no Período', valor: carregando ? '...' : concluidas.length },
        { rotulo: 'Em Andamento/Pausadas', valor: carregando ? '...' : itens.filter(x => x.aberta).length },
        { rotulo: 'Horas Trabalhadas', valor: carregando ? '...' : fmtHoras(tempoTotal) },
        { rotulo: 'Horas Extras', valor: carregando ? '...' : fmtHoras(tempoExtra) },
      ]} />

      <BlocoVn titulo={<>Por Responsável</>}>
        <div className="acn-rolagem">
          {porResponsavel.length === 0 ? <div className="acn-empty">Nenhuma tarefa no período.</div> : (
            <table className="acn-tabela">
              <thead><tr><th>Responsável</th><th>Tarefas</th><th>Concluídas</th><th>Horas</th><th>Hora extra</th></tr></thead>
              <tbody>
                {porResponsavel.map(v => (
                  <tr key={v.nome}>
                    <td>{v.nome}</td><td>{v.total}</td><td>{v.concluidas}</td><td>{fmtHoras(v.seg)}</td><td>{fmtHoras(v.extra)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>

      {Object.keys(motivosPausa).length > 0 && (
        <BlocoVn titulo={<>Motivos de Pausa Mais Frequentes</>}>
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr><th>Motivo</th><th>Ocorrências</th></tr></thead>
              <tbody>
                {Object.entries(motivosPausa).sort((a, b) => b[1] - a[1]).map(([motivo, n]) => (
                  <tr key={motivo}><td>{motivo}</td><td>{n}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlocoVn>
      )}
    </div>
  );
}

// ─── Janela de leitura da tarefa (Fase 6 do plano de endereços, 26/11/2026) ───────
// Só mostra: o que muda a tarefa (iniciar, pausar, retomar, concluir, editar) continua na linha da lista. O tempo só aparece quando os feriados e as horas extras foram lidos
// (sem eles a conta sai errada, e a lista já avisa isso numa faixa).
function JanelaDaTarefa({ tarefa, agora, ctx, ctxPronto, currentUser, onFechar }: {
  tarefa: TarefaEng; agora: number; ctx: ContextoHorario; ctxPronto: boolean; currentUser: UsuarioLogado; onFechar: () => void;
}) {
  const extras = extrasAprovadas(ctx, tarefa.responsavel_nome || '');
  const decorrido = ctxPronto && tarefa.data_inicio ? fmtDuracao(segundosContados(tarefa, agora, ctx.feriados, extras)) : null;
  const pausas = tarefa.pausas || [];
  const obs = String(tarefa.observacoes || '').trim();
  return (
    <JanelaVn tamanho="media" className="acn-ht-jan" nome="Tarefa da Engenharia" titulo={tarefa.titulo} selos={<SeloStatus status={tarefa.status} />} onFechar={onFechar}
      acoes={<Botao variante="discreto" pequeno icone={mdiLink} aria-label="Copiar o link desta tarefa" title="Copiar o link desta tarefa para colar numa mensagem ou e-mail"
        onClick={() => copiarLinkDoRegistroComAviso('engenharia', 'tarefa', tarefa.id, 'da tarefa')} />}
      rodape={<Botao onClick={onFechar}>Fechar</Botao>}>
      <DadosVn dados={[
        { rotulo: 'Responsável', valor: tarefa.responsavel_nome || '—' },
        { rotulo: 'Tempo', valor: tarefa.data_inicio ? (decorrido ?? 'não foi possível calcular agora') : '—' },
        { rotulo: 'Início', valor: fmtDtHr(tarefa.data_inicio) },
        ...(tarefa.data_conclusao ? [{ rotulo: 'Concluída em', valor: fmtDtHr(tarefa.data_conclusao) }] : []),
        ...(tarefa.numero_opl ? [{ rotulo: 'OP', valor: <LinkOpl opl={tarefa.numero_opl as unknown as Opl} currentUser={currentUser} discreto /> }] : []),
        { rotulo: 'Anexos', valor: tarefa._anexos != null ? tarefa._anexos : '—' },
      ]} />
      {participantesDe(tarefa).length > 0 && <ParteVn titulo="Participantes"><ListaParticipantes item={tarefa} usuario={currentUser} /></ParteVn>}
      {obs && <ParteVn titulo="Observações"><p className="acn-ht-texto">{obs}</p></ParteVn>}
      {pausas.length > 0 && <ParteVn titulo={`Pausas (${pausas.length})`}><PausasDaTarefa pausas={pausas} /></ParteVn>}
      <p className="acn-ajuda">Para iniciar, pausar, retomar ou concluir a tarefa, use os botões dela na lista.</p>
    </JanelaVn>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function HorasTarefasTab({ currentUser, abaInicial }: { currentUser: UsuarioLogado; abaInicial?: string }) {
  // o Relatório gerencial só existe para o gestor da Engenharia (a mesma regra dos botões abaixo): link dele colado por quem não é gestor cai em Tarefas
  const [aba, setAba] = useAbaNoEndereco({ tela: 'engenharia', nivel: 1, pai: 'horas', inicial: () => abaInicial, permitida: a => a !== 'gerencial' || ehGestorEngenharia(currentUser) });   // Tarefas, Relatório por Período, Horas extras e gerencial: #/engenharia/horas/extras (a Menção de hora extra continua pedindo `extras` por `abaInicial`)
  const gestor = ehGestorEngenharia(currentUser);
  const [operador, setOperador] = useState('');
  const [tarefas, setTarefas] = useState<TarefaEng[]>([]);
  const [loading, setLoading] = useState(false);
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'engenharia', aba: 'horas', chave: 'ver', padrao: 'lista', validar: v => v === 'lista' || v === 'tabela' });
  const [escolhida, setEscolhida] = useState<string | null>(null);   // a tarefa ao lado, na Lista
  const [filtro, setFiltro] = useState<'todas' | 'nao_iniciada' | 'em_andamento' | 'pausada' | 'concluida'>('todas');
  const [busca, setBusca] = useState('');
  const [modalNova, setModalNova] = useState(false);
  const [tick, setTick] = useState(Date.now());

  const [ctx, setCtx] = useState<ContextoHorario>(CONTEXTO_VAZIO);
  const [ctxPronto, setCtxPronto] = useState(false);
  const [ctxErro, setCtxErro] = useState('');   // 7.x: sem os feriados e as horas extras aprovadas lidos, a pausa automática NÃO grava (parava tarefa que estava em hora extra aprovada)
  const [erroLista, setErroLista] = useState('');
  const [tarefasLidas, setTarefasLidas] = useState(false);   // 7.x: a leitura recusada apagava a lista e valia como "nenhuma tarefa cadastrada ainda"
  const [horaExtra, setHoraExtra] = useState<{ tarefa: TarefaEng; acao: 'iniciar' | 'retomar' } | null>(null);
  const tentativasPausa = useRef<Record<string, number>>({});
  // quem não é gerente/admin vê só as tarefas em que é o responsável
  const [meusNomes, setMeusNomes] = useState<string[] | null>(null);
  useEffect(() => { if (!gestor) nomesDoUsuario(currentUser).then(setMeusNomes); }, [gestor, currentUser?.id]);
  const minhas = gestor ? tarefas : meusNomes ? tarefas.filter(t => mesmaPessoa(t.responsavel_nome, meusNomes)) : [];

  // 26/11/2026 (plano de endereços e rotas, Fase 6): a tarefa abre numa JANELA DE LEITURA com endereço próprio, `#/engenharia/tarefa/<código>` (escolha do usuário: só leitura; iniciar, pausar, retomar e concluir
  // continuam só na linha da lista, onde mora a regra do relógio e das horas extras). Abre quem a lista já mostra (o gestor, ou o responsável pela tarefa): tarefa de outra pessoa responde como se não existisse
  // (uma só mensagem), a mesma escolha da tarefa do Financeiro. O botão "Abrir em janela" está no menu ⋯ da linha; a Menção e a data da tarefa no Calendário abrem a mesma janela.
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [lida, setLida] = useState<TarefaEng | null>(null);
  useRegistroNoEndereco({
    tela: 'engenharia', tipo: 'tarefa', rotulo: 'a tarefa da Engenharia',
    aberto: abertaId,
    ler: async (chave) => {
      const r = await lerPorCodigo(supabase.from('engenharia_horas_tarefas').select('*').eq('id', chave).maybeSingle());
      if (!r.registro || gestor) return r;
      const p = await nomesDoUsuarioComErro(currentUser);
      if (p.erro) return { registro: null, erro: p.erro };   // sem saber quem é a pessoa não se abre nem se recusa: a leitura falhou
      return mesmaPessoa(r.registro.responsavel_nome, p.nomes) ? r : { registro: null, erro: '' };
    },
    mostrar: (t) => { setLida(t); setAbertaId(String(t.id)); },
    fechar: () => setAbertaId(null),
  });
  const aberta = abertaId ? (tarefas.find((x) => String(x.id) === abertaId) || (lida && String(lida.id) === abertaId ? lida : null)) : null;

  // tarefas + feriados e horas extras; a cada minuto em silêncio
  const carregar = async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    const [{ data, error }, contexto] = await Promise.all([
      supabase.from('engenharia_horas_tarefas').select('*').order('criado_em', { ascending: false }),
      carregarContextoHorario(),
    ]);
    // 7.x: a atualização do minuto, em silêncio, deixava a tela vazia a cada falha de leitura; agora mantém a última lista lida e avisa
    if (error) { setErroLista(error.message || 'falha na consulta'); setCtxErro(contexto.erro || ''); if (!silencioso) setLoading(false); return; }
    setErroLista(''); setTarefasLidas(true);
    // quantos anexos cada tarefa tem, numa consulta só para a lista inteira —
    // uma por linha deixaria a tela lenta conforme as tarefas acumulam
    const lista = data || [];
    const contagem = await contarAnexosDasTarefas(lista.map((t) => t.id));
    setTarefas(lista.map((t) => ({ ...t, _anexos: contagem.get(t.id) || 0 })));
    setCtx(contexto); setCtxErro(contexto.erro || ''); setCtxPronto(true);
    if (!silencioso) setLoading(false);
  };

  useEffect(() => {
    carregar();
    const t = intervaloVisivel(() => carregar(true), 60000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const abrir = () => setAba('extras');
    window.addEventListener('engenharia:abrir-horas-extras', abrir);
    return () => window.removeEventListener('engenharia:abrir-horas-extras', abrir);
  }, []);

  // Pausa automática: a tarefa que segue rodando depois do fim do horário (ou da hora
  // extra) fica registrada como pausada no instante em que o horário acabou.
  const minuto = Math.floor(tick / 60000);
  useEffect(() => {
    if (!ctxPronto || ctxErro) return;
    const agoraMs = Date.now();
    const pendentes = tarefas
      .map(t => ({ t, corte: pausaAutomaticaPendente(t, agoraMs, ctx.feriados, extrasAprovadas(ctx, t.responsavel_nome || '')) }))
      .filter(x => x.corte != null && tentativasPausa.current[x.t.id] !== x.corte);
    if (!pendentes.length) return;
    (async () => {
      let gravou = false;
      for (const { t, corte } of pendentes) {
        tentativasPausa.current[t.id] = corte as number;
        const pausas = [...(t.pausas || []), { motivo: MOTIVO_PAUSA_AUTOMATICA, pausado_em: new Date(corte as number).toISOString(), retomado_em: null, automatica: true }];
        let q = supabase.from('engenharia_horas_tarefas').update({ status: 'pausada', pausas, atualizado_em: new Date().toISOString() })
          .eq('id', t.id).eq('status', 'em_andamento');
        q = t.atualizado_em ? q.eq('atualizado_em', t.atualizado_em) : q.is('atualizado_em', null);
        const { data } = await q.select('id');
        if (data?.length) gravou = true;
      }
      if (gravou) carregar(true);
    })();
  }, [tarefas, ctx, ctxPronto, ctxErro, minuto]);

  // Iniciar/retomar fora do horário: pede (ou registra) hora extra
  const foraDoHorario = (tarefa: TarefaEng, acao: 'iniciar' | 'retomar') => {
    const pendente = horasExtrasDaPessoa(ctx.extras, tarefa.responsavel_nome || '', 'pendente')
      .find((x) => new Date(x.fim).getTime() > Date.now());
    if (pendente && !gestor) {
      alert(`Fora do horário de contagem. O pedido de hora extra (${textoPeriodo(pendente.inicio, pendente.fim)}) ainda aguarda a aprovação de ${pendente.aprovador_nome || 'seu gestor'}.`);
      return;
    }
    setHoraExtra({ tarefa, acao });
  };
  const horaExtraRegistrada = async (registro: Livre) => {
    const alvo = horaExtra;
    setHoraExtra(null);
    const agoraMs = Date.now();
    // gerente/admin: a hora extra já vale, então a tarefa inicia ou retoma na hora
    if (alvo && registro?.status === 'aprovada' && new Date(registro.inicio).getTime() <= agoraMs && agoraMs < new Date(registro.fim).getTime()) {
      const erro = alvo.acao === 'iniciar' ? await iniciarTarefa(alvo.tarefa) : await retomarTarefa(alvo.tarefa);
      if (erro) alert('A hora extra foi registrada, mas não foi possível ' + (alvo.acao === 'iniciar' ? 'iniciar' : 'retomar') + ' a tarefa: ' + erro + '.');
    }
    carregar(true);
  };
  const admin = currentUser?.perfil === 'Admin';
  const aguardandoMinhaAprovacao = ctx.extras.filter(x => x.status === 'pendente'
    && (admin || (!!x.aprovador_id && String(x.aprovador_id) === String(currentUser?.id)))).length;
  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);

  const operadores = [...new Set(tarefas.map(t => t.responsavel_nome || 'Sem responsável'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const filtradas = minhas.filter(t => {
    if (filtro !== 'todas' && t.status !== filtro) return false;
    if (gestor && operador && (t.responsavel_nome || 'Sem responsável') !== operador) return false;
    if (busca.trim()) {
      const alvo = `${t.titulo||''} ${t.numero_opl||''} ${t.responsavel_nome||''}`.toLowerCase();
      if (!alvo.includes(busca.trim().toLowerCase())) return false;
    }
    return true;
  });

  const lendo = (loading && !tarefasLidas) || (!gestor && !meusNomes);   // reler não esvazia a lista: a tarefa aberta ao lado continuaria ali, com o aviso errado de que saiu dela
  const semTarefa = lendo ? 'Carregando...' : filtradas.length ? '' : !tarefasLidas ? '' : `Nenhuma tarefa ${filtro !== 'todas' ? 'nesse filtro' : 'cadastrada ainda'}.`;
  const props = (t: TarefaEng): PropsDaTarefa => ({ tarefa: t, agora: tick, onAtualizado: () => carregar(true), currentUser, ctx, onForaDoHorario: foraDoHorario, onAbrir: (x) => setAbertaId(String(x.id)) });
  const naTarefas = aba !== 'extras' && aba !== 'relatorio' && !(aba === 'gerencial' && gestor);

  return (
    <div className="acn-ht">
      <div className="acn-ht-topo" data-aberta={naTarefas && ver === 'lista' && escolhida !== null ? '' : undefined}>
        <BarraVn direita={naTarefas && <>
          <VisaoVn ativo={ver} onChange={setVer} itens={[{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }]} />
          <Botao variante="primario" icone={mdiPlus} onClick={() => setModalNova(true)}>Nova Tarefa</Botao>
        </>}>
          <VisaoVn rotulo="Parte" className="acn-ht-partes" ativo={naTarefas ? 'tarefas' : aba} onChange={setAba} itens={[
            { id: 'tarefas', rotulo: 'Tarefas' }, { id: 'relatorio', rotulo: 'Relatório por Período' },
            { id: 'extras', rotulo: 'Horas extras', contagem: aguardandoMinhaAprovacao || undefined },
            ...(gestor ? [{ id: 'gerencial', rotulo: 'Relatório gerencial' }] : []),
          ]} />
        </BarraVn>
        {naTarefas && (
          <BarraVn>
            <BuscaVn valor={busca} onChange={setBusca} dica="Buscar por título, OP ou responsável..." />
            {gestor && (
              <select className="acn-input" value={operador} onChange={e => setOperador(e.target.value)} aria-label="Operador">
                <option value="">Operador: todos</option>
                {operadores.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            )}
            <Chips rotulo="Situação" ativo={filtro} onChange={id => setFiltro(id as typeof filtro)}
              itens={(['todas', 'nao_iniciada', 'em_andamento', 'pausada', 'concluida'] as const).map(f => ({ id: f, rotulo: f === 'todas' ? 'Todas' : STATUS_LABEL[f] }))} />
            <span className="acn-ht-titulo">{gestor ? 'Controle de Horas/Tarefas' : 'Minhas tarefas'} ({filtradas.length})</span>
          </BarraVn>
        )}
      </div>

      {!naTarefas ? (
        <div className="acn-ht-rola">
          {aba === 'extras' ? <PainelHorasExtras currentUser={currentUser} onAtualizado={() => carregar(true)} />
            : aba === 'gerencial' ? <RelatorioGerencial /> : <RelatorioHoras currentUser={currentUser} />}
        </div>
      ) : (
        <>
          {(aguardandoMinhaAprovacao > 0 || erroLista || ctxErro) && (
            <div className="acn-ht-faixas">
              {erroLista && (
                <Faixa tom="erro" acao={<Botao pequeno onClick={() => carregar()}>Tentar de novo</Botao>}>
                  Não foi possível ler as tarefas ({erroLista}). {tarefasLidas ? 'A lista abaixo é a última que foi lida.' : 'Isso não quer dizer que não haja tarefas.'}
                </Faixa>
              )}
              {ctxErro && <Faixa tom="atencao">Não foi possível ler {ctxErro}. Enquanto isso o tempo pode aparecer diferente do real e a pausa automática fica suspensa.</Faixa>}
              {aguardandoMinhaAprovacao > 0 && (
                <Faixa tom="atencao" acao={<Botao pequeno onClick={() => setAba('extras')}>Ver pedidos</Botao>}>
                  {aguardandoMinhaAprovacao === 1 ? '1 pedido de hora extra aguarda' : `${aguardandoMinhaAprovacao} pedidos de hora extra aguardam`} sua aprovação.
                </Faixa>
              )}
            </div>
          )}
          <p className="acn-ajuda acn-ht-regra acn-ht-regra-topo">O tempo conta {HORARIO_CONTAGEM_TEXTO}. Às 19:45 a tarefa pausa sozinha; fora do horário, só com hora extra.</p>
          {ver === 'tabela' ? (
            <div className="acn-ht-rola">
              {semTarefa ? <div className="acn-empty">{semTarefa}</div> : filtradas.length > 0 && (
                <table className="acn-tabela acn-ht-tabela">
                  <thead><tr><th>Tarefa</th><th>Responsável</th><th>Status</th><th>Tempo</th><th>Início</th><th>Ações</th></tr></thead>
                  <tbody>{filtradas.map(t => <LinhaTarefa key={t.id} {...props(t)} />)}</tbody>
                </table>
              )}
            </div>
          ) : (
            <ListaDetalhe itens={lendo ? [] : filtradas} chave={t => String(t.id)} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista"
              grupos={GRUPOS_DA_LISTA.map(id => ({ id, rotulo: STATUS_LABEL[id], fechado: id === 'concluida' && filtro !== 'concluida' && !busca.trim() }))} grupoDe={t => t.status}
              aviso={semTarefa ? <p className="acn-vn-vazio">{semTarefa}</p> : undefined}
              semEscolha="Escolha uma tarefa da lista para ver o tempo, as pausas e as ações."
              linha={t => {
                const atrasada = !!t.prazo && t.status !== 'concluida' && String(t.prazo).slice(0, 10) < diaDeHoje();
                return <ItemVn codigo={t.titulo} selo={atrasada ? <SeloVn tom="ruim">Atrasada</SeloVn> : <SeloStatus status={t.status} />}
                  sub={<>{t.responsavel_nome || 'Sem responsável'}{t.prazo && <> · <span data-teste="prazo-tarefa">Prazo {diaBRCurto(t.prazo)}{atrasada ? ' · atrasada' : ''}</span></>}{t.numero_opl ? ` · OP ${t.numero_opl}` : ''}</>} />;
              }}
              // a tarefa que saiu do filtro ao ser gravada: o detalhe mostra a última leitura, nunca a cópia de antes
              detalhe={t => <DetalheTarefa {...props(tarefas.find(x => x.id === t.id) || t)} />} />
          )}
        </>
      )}

      {aberta && <JanelaDaTarefa tarefa={aberta} agora={tick} ctx={ctx} ctxPronto={ctxPronto && !ctxErro} currentUser={currentUser} onFechar={() => setAbertaId(null)} />}
      {horaExtra && (
        <ModalHoraExtra currentUser={currentUser} pessoaNome={horaExtra.tarefa.responsavel_nome || currentUser?.nome}
          tarefa={horaExtra.tarefa} acao={horaExtra.acao} onClose={() => setHoraExtra(null)} onFeito={horaExtraRegistrada} />
      )}
      {modalNova && (
        <ModalNovaTarefa currentUser={currentUser} onClose={() => setModalNova(false)}
          onCriado={() => { setModalNova(false); carregar(); }} />
      )}
    </div>
  );
}
