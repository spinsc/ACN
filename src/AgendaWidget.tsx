import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { bancoCalendario as supabase } from './banco';
import { confirmar } from './Feedback';
import { marcarBlocoGravado } from './JanelaFecharFora';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { mdiAccountOutline, mdiCalendarOutline, mdiCheck, mdiClockOutline, mdiEyeOffOutline, mdiEyeOutline, mdiPlus, mdiTrashCanOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao, Chips } from './Interface';
import { FaixaVn, SeloVn } from './VisualNovo';
import type { TomVn } from './VisualNovoRegras';
import './visual-novo-setor.css';
import { ParticipantesPicker, ListaParticipantes, participantesDe, ehDonoDoItem, filtroDonoOuParticipante, novosParticipantes, notificarParticipantes } from './Participantes';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.calendario';
import { CampoDeAnexos, AnexosDoCompromisso, enviarAnexosDaAgenda } from './AgendaAnexos';
import type { AnexoDaAgenda } from './AgendaAnexosRegras';
import type { Participante } from './Participantes';

type Compromisso = Database['public']['Tables']['agenda_compromissos']['Row'];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDH = (v: string) => {
  if (!v) return '—';
  return new Date(v).toLocaleString('pt-BR', {
    day:'2-digit', month:'2-digit', year:'2-digit',
    hour:'2-digit', minute:'2-digit',
  });
};

// Etapa 7.x (12/10/2026): o mínimo do campo de data e hora usava `toISOString()` (hora de Londres, 3 horas à frente de Brasília): às 10h só dava para escolher a partir das 13h.
// Agora é o horário local de quem está usando, no formato do campo (AAAA-MM-DDTHH:mm).
const agoraParaCampo = () => {
  const d = new Date(); const p = (n: number) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
};

const minutosRestantes = (v: string) => {
  if (!v) return null;
  return Math.round((new Date(v).getTime() - Date.now()) / 60000);
};

const alertLevel = (minutos: number | null) => {
  if (minutos === null || minutos < 0) return 'expirado';
  if (minutos <= 15) return 'urgente';
  if (minutos <= 1440) return '24h';
  return 'normal';
};

const NIVEL: Record<ReturnType<typeof alertLevel>, { rotulo: string; tom: TomVn; icone?: string }> = {
  urgente:  { rotulo: 'Em 15 min', tom: 'ruim' },
  '24h':    { rotulo: 'Em 24 h', tom: 'atencao' },
  normal:   { rotulo: '', tom: 'neutro' },
  expirado: { rotulo: 'Expirado', tom: 'neutro', icone: mdiClockOutline },
};

// Intervalo [início, fim] (ISO) para cada opção de período — semana e mês
// seguem o calendário local do usuário (semana começando na segunda-feira).
const intervaloPeriodo = (periodo: 'hoje'|'semana'|'mes'|'todos'): [string,string]|null => {
  if (periodo === 'todos') return null;
  const agora = new Date();
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const fim = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 23, 59, 59, 999);
  if (periodo === 'hoje') return [inicio.toISOString(), fim.toISOString()];
  if (periodo === 'semana') {
    const diaSemana = inicio.getDay(); // 0=domingo..6=sábado
    const deltaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
    inicio.setDate(inicio.getDate() + deltaSegunda);
    fim.setTime(inicio.getTime());
    fim.setDate(fim.getDate() + 6);
    fim.setHours(23,59,59,999);
    return [inicio.toISOString(), fim.toISOString()];
  }
  // mes
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const fimMes = new Date(agora.getFullYear(), agora.getMonth()+1, 0, 23, 59, 59, 999);
  return [inicioMes.toISOString(), fimMes.toISOString()];
};

// ─────────────────────────────────────────────────────────────────────────────
// FORM NOVO COMPROMISSO
// ─────────────────────────────────────────────────────────────────────────────
function NovoCompromissoForm({ setor, currentUser, onSalvo, onCancel }: { setor: string; currentUser: UsuarioLogado; onSalvo: () => void; onCancel: () => void }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [dataHora, setDataHora] = useState('');
  const [participantes, setParticipantes] = useState<Participante[]>([]);   // pedido do usuário em 07/10/2026: quem mais participa
  const [salvando, setSalvando] = useState(false);
  const emAndamento = useRef(false);   // Etapa 7.x (12/10/2026): um clique duplo em Salvar gravava o compromisso e os avisos duas vezes
  // 07/12/2026: fotos e vídeos. `novos` sobem na hora de salvar; o que já subiu fica em `anexos` se a gravação precisar ser repetida.
  const [anexos, setAnexos] = useState<AnexoDaAgenda[]>([]);
  const [novos, setNovos] = useState<File[]>([]);
  // 27/12/2026: a agenda fica dentro do painel do SAC e das Licitações, que continua na tela depois que este formulário fecha (salvo ou cancelado).
  // Sem isto o painel seguia com "algo por salvar" e perguntava ao trocar de item. Tem de ser antes de o formulário sair da tela, por isso useLayoutEffect.
  const raiz = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const f = raiz.current; return () => marcarBlocoGravado(f); }, []);

  const salvar = async () => {
    if (!titulo.trim() || !dataHora || emAndamento.current) return;
    emAndamento.current = true;
    setSalvando(true);
    // Os arquivos sobem antes da gravação: se um falhar, o compromisso não é salvo e o formulário continua aberto com tudo.
    const envio = await enviarAnexosDaAgenda(novos);
    const lista = [...anexos, ...envio.enviados];
    setAnexos(lista); setNovos(envio.sobraram);
    if (envio.erro) { alert(envio.erro); setSalvando(false); emAndamento.current = false; return; }
    // 07/10/2026: o resultado da gravação não era conferido — com ela recusada, o formulário fechava como se tivesse salvo. Agora avisa e mantém o que foi digitado.
    const { data: novo, error } = await supabase.from('agenda_compromissos').insert([{
      setor,
      usuario_email: currentUser?.email,
      usuario_nome:  currentUser?.nome || currentUser?.email,
      titulo:        titulo.trim(),
      descricao:     descricao.trim() || null,
      data_hora:     new Date(dataHora).toISOString(),
      participantes,
      anexos:        lista.length ? lista : null,
    }]).select('id').single();
    if (error) { alert('Não foi possível salvar o compromisso: ' + error.message); setSalvando(false); emAndamento.current = false; return; }
    // @menção na descrição e aviso aos participantes: o compromisso já existe; se um aviso falhar, o compromisso fica salvo e o aviso diz quem não foi avisado
    await salvarMencoes({ texto: (titulo + ' ' + descricao), mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || currentUser?.email || 'Usuário',
      contexto: 'agenda', contextoId: String(novo?.id || ''), contextoDescricao: 'Agenda: ' + titulo.trim(), campo: 'descricao', abaDestino: 'calendario' });
    const falhas = await notificarParticipantes({ novos: novosParticipantes([], participantes), autor: currentUser, contexto: 'agenda', contextoId: String(novo?.id || ''),
      descricao: 'Agenda: ' + titulo.trim(), abaDestino: 'calendario', trecho: 'Você foi adicionado ao compromisso "' + titulo.trim() + '" em ' + new Date(dataHora).toLocaleString('pt-BR') });
    if (falhas.length) alert('O compromisso foi salvo, mas não foi possível avisar: ' + falhas.join('; '));
    setSalvando(false);
    emAndamento.current = false;
    onSalvo();
  };

  return (
    <div ref={raiz} className="acn-vag-form">
      <h3>Novo compromisso</h3>
      <div className="acn-vag-campos">
        <label className="acn-vag-campo"><span className="acn-label">Título *</span>
          <input className="acn-input" value={titulo} onChange={e => setTitulo(e.target.value)} /></label>
        <label className="acn-vag-campo"><span className="acn-label">Data e hora *</span>
          <input className="acn-input" type="datetime-local" value={dataHora} onChange={e => setDataHora(e.target.value)} min={agoraParaCampo()} /></label>
      </div>
      <div className="acn-vag-campo"><span className="acn-label">Descrição</span>
        <MencaoTextarea value={descricao} onChange={v => setDescricao(v)} placeholder="Opcional — @Nome para mencionar alguém" rows={2} /></div>
      <CampoDeAnexos vn anexos={anexos} novos={novos} onAnexos={setAnexos} onNovos={setNovos} desativado={salvando} />
      <ParticipantesPicker value={participantes} onChange={setParticipantes} donoEmail={currentUser?.email} />
      <div className="acn-vag-bts">
        <Botao variante="primario" onClick={salvar} disabled={salvando || !titulo.trim() || !dataHora}>
          {salvando ? (novos.length ? 'Enviando arquivos...' : 'Salvando...') : 'Salvar'}
        </Botao>
        <Botao onClick={onCancel} disabled={salvando}>Cancelar</Botao>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD DE COMPROMISSO
// ─────────────────────────────────────────────────────────────────────────────
function CompromissoCard({ item, onConcluir, onExcluir, podeEditar, usuario }: { item: Compromisso; onConcluir: (id: string) => Promise<void>; onExcluir: (id: string) => Promise<void>; podeEditar?: boolean; usuario?: UsuarioLogado }) {
  const nivel = NIVEL[alertLevel(minutosRestantes(item.data_hora))];

  return (
    <div className="acn-vag-card" data-tom={nivel.tom}>
      <div className="acn-vag-card-corpo">
        <div className="acn-vag-card-topo">
          <b data-concluido={item.concluido ? '' : undefined}>{item.titulo}</b>
          {nivel.rotulo && <SeloVn tom={nivel.tom} icone={nivel.icone}>{nivel.rotulo}</SeloVn>}
          {item.concluido && <SeloVn tom="bom">Concluído</SeloVn>}
        </div>
        {item.descricao && <p>{item.descricao}</p>}
        <AnexosDoCompromisso vn valor={item.anexos} />
        <div className="acn-vag-card-pe">
          <span><Icone path={mdiCalendarOutline} size={15} />{fmtDH(item.data_hora)}</span>
          {/* 10/11/2026 (pedido do usuário): quem recebe o compromisso precisa saber de quem veio */}
          {(item.usuario_nome || item.usuario_email) && (
            <span><Icone path={mdiAccountOutline} size={15} />Criado por {item.usuario_email && usuario?.email && item.usuario_email === usuario.email ? 'você' : (item.usuario_nome || item.usuario_email)}</span>
          )}
          {participantesDe(item).length > 0 && <ListaParticipantes item={item} usuario={usuario} />}
        </div>
      </div>
      {podeEditar && (
        <div className="acn-vag-card-bts">
          {!item.concluido && <Botao pequeno icone={mdiCheck} onClick={() => onConcluir(item.id)} title="Marcar como concluído" aria-label="Marcar como concluído" />}
          <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} onClick={() => onExcluir(item.id)} title="Excluir" aria-label="Excluir" />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AGENDA WIDGET PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
// `compactoSeVazio` (L1 das Licitações, 30/11/2026): sem nenhum compromisso no período a agenda vira só a barra do cabeçalho (com "Nada agendado"), em vez de um cartão inteiro com a frase "Nenhum compromisso…".
// Só quem pede muda: CRM, Engenharia e SAC seguem como estavam.
export default function AgendaWidget({ setor, currentUser, compactoSeVazio = false, aoContarAlertas }: { setor: string; currentUser: UsuarioLogado; compactoSeVazio?: boolean; /** quantos compromissos pedem atenção agora: para a tela que guarda a agenda atrás de um botão (SAC) */ aoContarAlertas?: (n: number) => void }) {
  const [compromissos, setCompromissos] = useState<Compromisso[]>([]);
  const [loading, setLoading]           = useState(true);
  const [erroLeitura, setErroLeitura]   = useState('');   // Etapa 7.x (12/10/2026): leitura que falha não pode parecer agenda vazia
  const [adicionando, setAdicionando]   = useState(false);
  const [mostrarConcluidos, setMostrarConcluidos] = useState(false);
  const [modoView, setModoView]         = useState<'meus'|'equipe'|'todos'>('meus');
  // Filtro de período — abre por padrão nos compromissos da semana corrente.
  const [periodo, setPeriodo]           = useState<'hoje'|'semana'|'mes'|'todos'>('semana');
  const [equipeEmails, setEquipeEmails] = useState<string[]|null>(null); // null = ainda não carregou
  // Perfil "gerente" cobre Admin e qualquer variação de Gerente (Gerente,
  // Gerente Comercial, Gerente de Licitações, etc) — antes só comparava
  // com a string exata 'gerente' minúscula, que nunca batia de verdade.
  // Agenda da equipe/todos: só gerentes; os demais veem só a própria
  const isGerente = /gerente|admin/i.test(currentUser?.perfil || '');
  // Agenda pública (todos do setor veem os compromissos de todos) foi desligada
  // em 17/09/2026, inclusive em Licitações: quem não é gerente vê só a própria.
  // Para reabrir num setor, volte a comparar o setor aqui.
  const agendaPublica = false;
  const timerRef = useRef<ReturnType<typeof setTimeout>>(null!);

  // Equipe = usuários que têm este usuário como gestor (auth_usuarios.gestor_id)
  useEffect(() => {
    if (!currentUser?.id) return;
    supabase.from('auth_usuarios').select('email').eq('gestor_id', currentUser.id)
      .then(({ data }) => setEquipeEmails((data || []).map((u) => u.email).filter(Boolean)));
  }, [currentUser?.id]);

  const carregar = useCallback(async () => {
    let q = supabase.from('agenda_compromissos')
      .select('*')
      .eq('setor', setor)
      .order('data_hora', { ascending: true });

    if (agendaPublica) {
      // pública: sem filtro de usuário, todo mundo vê tudo
    } else if (modoView === 'equipe' && isGerente) {
      q = q.in('usuario_email', (equipeEmails && equipeEmails.length) ? equipeEmails : ['__nenhum__']);
    } else if (!(modoView === 'todos' && isGerente)) {
      // meus = os que criei OU em que fui adicionado como participante (07/10/2026)
      q = q.or(filtroDonoOuParticipante('usuario_email', currentUser?.email));
    }
    if (!mostrarConcluidos) {
      q = q.eq('concluido', false);
    }
    const intervalo = intervaloPeriodo(periodo);
    if (intervalo) {
      q = q.gte('data_hora', intervalo[0]).lte('data_hora', intervalo[1]);
    }

    const { data, error } = await q.limit(50);
    if (error) { setErroLeitura(error.message || 'erro desconhecido'); setLoading(false); return; }   // mantém o que já estava na tela; a próxima leitura (30 s) ou o botão tenta de novo
    setErroLeitura('');
    setCompromissos(data || []);
    setLoading(false);
  }, [setor, currentUser?.email, isGerente, agendaPublica, modoView, equipeEmails, mostrarConcluidos, periodo]);

  useEffect(() => {
    carregar();
    // Polling a cada 30s para detectar novos alertas
    timerRef.current = intervaloVisivel(carregar, 30000);
    return () => clearInterval(timerRef.current);
  }, [carregar]);

  const concluir = async (id: string) => {
    if (!await confirmar('Marcar este compromisso como concluído?')) return;
    const { error } = await supabase.from('agenda_compromissos').update({
      concluido: true, concluido_em: new Date().toISOString(),
    }).eq('id', id);
    if (error) { alert('Não foi possível concluir o compromisso: ' + error.message); return; }   // Etapa 7.x (12/10/2026): antes a tela recarregava sem avisar
    carregar();
  };

  const excluir = async (id: string) => {
    if (!await confirmar('Excluir este compromisso?')) return;
    const { error } = await supabase.from('agenda_compromissos').delete().eq('id', id);
    if (error) { alert('Não foi possível excluir o compromisso: ' + error.message); return; }   // Etapa 7.x (12/10/2026): antes a tela recarregava sem avisar
    carregar();
  };

  // Contar alertas ativos (urgentes + 24h)
  const alertas = compromissos.filter(c => {
    const min = minutosRestantes(c.data_hora);
    return min !== null && min >= 0 && min <= 1440 && !c.concluido;
  });

  useEffect(() => { if (!loading) aoContarAlertas?.(alertas.length); }, [alertas.length, loading]);
  const vazioCompacto = compactoSeVazio && !loading && !erroLeitura && !adicionando && compromissos.length === 0;

  return (
    // sec-card, sec-hdr e sec-body: clicar no cabeçalho recolhe a agenda (ouvinte geral no DashboardTab)
    <div className="acn-vn sec-card acn-vag">
      <div className="sec-hdr acn-vag-cab">
        <div className="acn-vag-nome">
          <h2>Agenda</h2>
          {alertas.length > 0 && <SeloVn tom="ruim">{alertas.length} alerta{alertas.length > 1 ? 's' : ''}</SeloVn>}
          {compromissos.length > 0 && alertas.length === 0 && <SeloVn tom="info" icone={mdiCalendarOutline}>{compromissos.length} compromisso{compromissos.length !== 1 ? 's' : ''}</SeloVn>}
          {vazioCompacto && <span className="acn-ajuda">Nada agendado {periodo !== 'todos' ? 'neste período' : ''}</span>}
        </div>
        <div className="acn-vag-filtros" data-acn-nao-suja="">
          <Chips rotulo="Período" ativo={periodo} onChange={v => setPeriodo(v as typeof periodo)}
            itens={[{ id: 'hoje', rotulo: 'Hoje' }, { id: 'semana', rotulo: 'Semana' }, { id: 'mes', rotulo: 'Mês' }, { id: 'todos', rotulo: 'Todos' }]} />
          {!agendaPublica && isGerente && (
            <Chips rotulo="De quem" ativo={modoView} onChange={v => setModoView(v as typeof modoView)}
              itens={[{ id: 'meus', rotulo: 'Meus' }, ...(equipeEmails && equipeEmails.length > 0 ? [{ id: 'equipe', rotulo: 'Equipe' }] : []), { id: 'todos', rotulo: 'De todos' }]} />
          )}
          <Botao pequeno variante="discreto" icone={mostrarConcluidos ? mdiEyeOffOutline : mdiEyeOutline} onClick={() => setMostrarConcluidos(v => !v)}>
            {mostrarConcluidos ? 'Ocultar concluídos' : 'Ver concluídos'}
          </Botao>
          <Botao pequeno variante="primario" icone={mdiPlus} aria-expanded={adicionando} onClick={() => setAdicionando(v => !v)}>Novo</Botao>
        </div>
      </div>

      {!vazioCompacto && <div className="sec-body acn-vag-corpo">
        {agendaPublica && <p className="acn-ajuda">Agenda pública do setor — todos veem os compromissos de todos; cada um só conclui/exclui os próprios.</p>}

        {adicionando && (
          <NovoCompromissoForm
            setor={setor} currentUser={currentUser}
            onSalvo={() => { setAdicionando(false); carregar(); }}
            onCancel={() => setAdicionando(false)}
          />
        )}

        {erroLeitura && !loading && (
          <FaixaVn tom="ruim" titulo="Não foi possível carregar a agenda" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>A lista pode estar incompleta. ({erroLeitura})</FaixaVn>
        )}

        {loading ? <div className="acn-empty">Carregando agenda...</div>
          : compromissos.length === 0 ? (erroLeitura ? null : <div className="acn-empty">Nenhum compromisso agendado {periodo !== 'todos' ? 'neste período' : ''}</div>)
          : (
            // rola por dentro: com até 50 compromissos a agenda empurraria o resto da página para fora
            <div className="acn-vag-lista">
              {compromissos.map(c => (
                <CompromissoCard key={c.id} item={c} onConcluir={concluir} onExcluir={excluir} usuario={currentUser}
                  podeEditar={ehDonoDoItem(c, currentUser) || isGerente} />
              ))}
            </div>
          )}
      </div>}
    </div>
  );
}
