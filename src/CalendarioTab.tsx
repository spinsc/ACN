import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { bancoCalendario as supabase } from './banco';
import { confirmar } from './Feedback';
import { abrirRegistroDoAviso } from './CalendarioAviso';
import { useFiltroNoEndereco } from './FiltroNoEndereco';   // 26/11/2026 (Fase 5, parte 3): o filtro tem endereço (#/<tela>?filtro=valor)
import { Faixa, Botao, BotaoFechar, Chips, Selo } from './Interface';
import Icone from './Icone';
import { mdiAccountGroupOutline, mdiAccountOutline, mdiAlertOutline, mdiCheck, mdiChevronLeft, mdiChevronRight, mdiOpenInNew, mdiPencilOutline, mdiTrashCanOutline } from '@mdi/js';
import { ehAdminOuGerente } from './utils/permissoes';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import { ParticipantesPicker, ListaParticipantes, participantesDe, ehDonoDoItem, filtroDonoOuParticipante, novosParticipantes, notificarParticipantes, type Participante } from './Participantes';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database } from './banco/tipos.calendario';
import { TelaVn, BarraVn } from './VisualNovo';
import { comoBotao } from './VisualNovoPaineis';
import { avisarAlteracao, podeSairDoDetalhe } from './JanelaFecharFora';
import { HORAS_GRID, cabeNaGrade, ladoALado } from './CalendarioRegras';
import './visual-novo-calendario.css';
import { CampoDeAnexos, AnexosDoCompromisso, enviarAnexosDaAgenda } from './AgendaAnexos';
import { lerAnexos, type AnexoDaAgenda } from './AgendaAnexosRegras';

// Etapa 25 do visual novo (27/12/2026): o mês ou a semana ocupa a tela e o dia escolhido abre ao lado (por cima, em tela estreita). As leituras, as gravações, os filtros e a conta de onde
// cada evento cai são os de antes. Visual: visual-novo-calendario.css.

type LinhaDoCalendario = Database['public']['Functions']['calendario_eventos']['Returns'][number];
/** O que a função do banco manda em `extra` quando a data é um compromisso digitado na agenda. */
type Compromisso = { titulo: string; descricao?: string | null; setor?: string | null; usuario_email?: string | null; usuario_nome?: string | null; participantes?: unknown; anexos?: unknown; concluido: boolean };
type Evento = {
  tipo: string; id: string; dia: string; titulo: string; hora: string | null; horaOrdem: number; familia: string; /** pede ação: vermelho, com o desenho de alerta */ alerta: boolean;
  feito: boolean; compromisso: Compromisso | null; detalhe: string; responsavel: string; situacao: ReturnType<typeof situacaoDoPrazo>; criador: string; dica: string;
};
type EventosPorDia = Record<string, Evento[]>;

// ─────────────────────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────────────────────
// A cor de cada setor passou das cores soltas (cinza, azul, roxo, ciano, vermelho e âmbar do CRM) para as famílias do design system:
// seis cores que valem em todas as telas. O roxo e o ciano saíram (o sistema não os tem); Licitações ficou na cor da marca e
// Engenharia no verde. Cada setor continua com uma cor só dele, igual nos eventos, na lista do dia e no filtro.
const SETORES = [
  { id: 'geral',       label: 'Geral',       familia: 'neutro' },
  { id: 'comercial',   label: 'Comercial',   familia: 'info' },
  { id: 'licitacoes',  label: 'Licitações',  familia: 'marca' },
  { id: 'engenharia',  label: 'Engenharia',  familia: 'ok' },
  { id: 'sac',         label: 'SAC',         familia: 'erro' },
];
const SETOR_FAMILIA: Record<string, string> = SETORES.reduce((a, s) => ({ ...a, [s.id]: s.familia }), {});
// 07/10/2026: o calendário também mostra as tarefas (Financeiro, Engenharia) e os agendamentos de manutenção em que a pessoa é dona ou participante — leitura só (editam nas suas telas).
// 12/11/2026 (pedido do usuário, PLANOS CONCLUIDOS/PLANO_CALENDARIO.md): TODA data do sistema chega aqui pela função do banco `calendario_eventos` (prazos de demanda, retorno de cliente,
// limites de licitação, chegada de carro, entrega de compra e de OP...), a mesma que a rotina de alertas lê, para a tela e o aviso não discordarem.
// Cor por fonte (as já existentes mantêm a cor que tinham) e o setor do filtro em que cada fonte aparece; a data que vence hoje ou já passou fica vermelha.
const FAMILIA_POR_FONTE: Record<string, string> = {
  crm_retorno: 'atencao', telecom_retorno: 'atencao', crm_limite: 'atencao', tarefa_financeiro: 'neutro', tarefa_engenharia: 'ok', desenvolvimento_etapa: 'info', agendamento: 'atencao',
  licitacao: 'marca', demanda_avulsa: 'info', demanda_etapa: 'info', frete_previsto: 'neutro', viagem_saida: 'neutro', frota_reserva: 'neutro', sac_prazo: 'info', sac_chegada_veiculo: 'atencao', op_chegada_veiculo: 'atencao', op_entrega: 'neutro', vistoria_retorno: 'atencao', compra_entrega: 'atencao',
  terceiro_servico: 'info', terceiro_desejado: 'neutro',   // serviço de terceiro (T3, 23/11/2026): o agendado em azul, o pedido que só tem data desejada em neutro
  pcp_espera: 'atencao',   // OPs paradas no PCP (PCP 1.5, 15/12/2026): o aviso é um por dia, para o PCP
  ponto_dia: 'atencao',   // ponto a ajustar na Secullum (P3, 25/11/2026): um evento por dia que passou, para o RH
  contrato_vigencia: 'marca',   // fim da vigência de uma ata ou contrato das licitações (L2, 30/11/2026)
  contrato_entrega: 'atencao',   // data limite de entrega de um empenho da ata ou do contrato (L3b, 30/11/2026); o aviso de prazo mora no painel Avisos
  certificado_vencimento: 'erro',   // vencimento do certificado digital de uma empresa (Fiscal F2, 23/12/2026): sem ele não se recebe nem se emite nota; o aviso em etapas mora no painel Avisos
  locacao_reajuste: 'atencao', locacao_fim: 'atencao',   // aluguel de rádios (L4): aniversário do contrato e fim previsto; o aviso mora no painel Avisos
};
// 11/12/2026 (pedido da Engenharia: "o Calendário filtra as datas das etapas e dos processos da Engenharia"): a demanda geral e a etapa de demanda enviadas à Engenharia entram no filtro
// "Engenharia" (antes caíam em "Geral"). O setor da demanda vem no texto que o banco monta ("Demanda · Engenharia · Pendente", "Etapa de demanda · Engenharia"), então não foi preciso mudar a função do banco.
function setorDaDemanda(fonte: string, detalhe: unknown): string | null {
  if (fonte !== 'demanda_avulsa' && fonte !== 'demanda_etapa') return null;
  return /^(Demanda|Etapa de demanda) · Engenharia(\s|$|·)/.test(String(detalhe || '')) ? 'engenharia' : null;
}
const SETOR_POR_FONTE: Record<string, string> = {
  crm_retorno: 'comercial', telecom_retorno: 'comercial', crm_limite: 'comercial', op_entrega: 'comercial', licitacao: 'licitacoes', contrato_vigencia: 'licitacoes', contrato_entrega: 'licitacoes', tarefa_engenharia: 'engenharia', desenvolvimento_etapa: 'engenharia', sac_prazo: 'sac', sac_chegada_veiculo: 'sac', locacao_reajuste: 'comercial', locacao_fim: 'comercial',
};   // as demais (demanda, compra, chegada de carro, vistoria, financeiro, manutenção) entram em "Geral"
// aba do sistema para onde o botão "Abrir" leva (a mesma troca de aba das Menções; só troca se a pessoa tem a aba)
const ABA_POR_FONTE: Record<string, string> = {
  crm_retorno: 'crm', telecom_retorno: 'telecom', crm_limite: 'crm', op_entrega: 'crm', licitacao: 'licitacoes', demanda_avulsa: 'ajustes', demanda_etapa: 'ajustes', frete_previsto: 'logistica', viagem_saida: 'viagens', frota_reserva: 'viagens', sac_prazo: 'sac', sac_chegada_veiculo: 'sac',
  op_chegada_veiculo: 'almoxarifado', vistoria_retorno: 'vistorias', compra_entrega: 'compras', tarefa_financeiro: 'financeiro', tarefa_engenharia: 'engenharia', desenvolvimento_etapa: 'engenharia', agendamento: 'producao',
  terceiro_servico: 'terceiros', terceiro_desejado: 'terceiros', ponto_dia: 'rh', pcp_espera: 'pcp', contrato_vigencia: 'licitacoes', contrato_entrega: 'licitacoes', certificado_vencimento: 'fiscal', locacao_reajuste: 'telecom', locacao_fim: 'telecom',
};
const ROTULO_FONTE: Record<string, string> = {
  crm_retorno: 'Contato com cliente', telecom_retorno: 'Contato com cliente (Telecom)', crm_limite: 'Prazo do CRM', licitacao: 'Licitação', demanda_avulsa: 'Prazo de demanda', demanda_etapa: 'Prazo de etapa de demanda', frete_previsto: 'Entrega prevista do frete', viagem_saida: 'Saída de viagem', frota_reserva: 'Veículo reservado', sac_prazo: 'Prazo da OS', sac_chegada_veiculo: 'Chegada do veículo (OS)',
  op_chegada_veiculo: 'Chegada do veículo', op_entrega: 'Entrega ao cliente', vistoria_retorno: 'Retorno da vistoria', compra_entrega: 'Recebimento de material',
  tarefa_financeiro: 'Tarefa do Financeiro', tarefa_engenharia: 'Tarefa da Engenharia', desenvolvimento_etapa: 'Etapa do Desenvolvimento', agendamento: 'Manutenção agendada', compromisso: 'Compromisso',
  terceiro_servico: 'Serviço de terceiro', terceiro_desejado: 'Data desejada (serviço de terceiro)', ponto_dia: 'Ponto a ajustar (Secullum)', pcp_espera: 'OPs esperando o PCP', contrato_vigencia: 'Vigência de ata ou contrato', contrato_entrega: 'Entrega de empenho (ata ou contrato)', certificado_vencimento: 'Vencimento do certificado digital', locacao_reajuste: 'Reajuste de locação', locacao_fim: 'Fim previsto de locação',
};

// Vence hoje / atrasado (só para o que é prazo e ainda não foi resolvido): o mesmo critério da rotina de alertas
const diasEntre = (de: string, ate: string) => Math.round((Date.UTC(+ate.slice(0, 4), +ate.slice(5, 7) - 1, +ate.slice(8, 10)) - Date.UTC(+de.slice(0, 4), +de.slice(5, 7) - 1, +de.slice(8, 10))) / 86400000);
function situacaoDoPrazo(dia: string, hoje: string, alerta: boolean, concluido: boolean): { tipo: 'hoje' | 'atrasado'; dias: number; rotulo: string } | null {
  if (!alerta || concluido) return null;
  if (dia === hoje) return { tipo: 'hoje', dias: 0, rotulo: 'Vence hoje' };
  if (dia < hoje) { const n = diasEntre(dia, hoje); return { tipo: 'atrasado', dias: n, rotulo: 'Atrasado há ' + n + (n === 1 ? ' dia' : ' dias') }; }
  return null;
}

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const pad2 = (n: number) => String(n).padStart(2, '0');
const isoDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hojeStr = () => isoDate(new Date());

function getMonthGrid(ref: Date) {
  const year = ref.getFullYear(), month = ref.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const start = new Date(year, month, 1 - firstWeekday);
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

function getWeekDays(ref: Date) {
  const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - ref.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

// 10/11/2026 (pedido do usuário): o calendário diz quem criou cada compromisso — quem recebe um compromisso criado por outra pessoa não tinha como saber de quem veio.
const nomeDoCriador = (c: Compromisso, usuario: UsuarioLogado) =>
  (c.usuario_email && usuario?.email && c.usuario_email === usuario.email) ? 'você' : (c.usuario_nome || c.usuario_email || '—');

const fmtDiaLongo = (d: Date) => d.toLocaleDateString('pt-BR', {
  weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
});

// ─────────────────────────────────────────────────────────────────────────────
// O DIA ESCOLHIDO, AO LADO: a lista, e o formulário de compromisso
// ─────────────────────────────────────────────────────────────────────────────
function PainelDoDia({ data, horaInicial, eventos, leituraFalhou, foraDoPeriodo, currentUser, onClose, onChanged }: {
  data: Date; horaInicial?: string; eventos: Evento[]; leituraFalhou: boolean; /** o dia aberto não está no mês ou na semana que se vê: os eventos dele não foram lidos */ foraDoPeriodo: boolean;
  currentUser: UsuarioLogado; onClose: () => void; onChanged: () => void;
}) {
  const painel = useRef<HTMLDivElement>(null);
  // na lateral, dia vazio mostra "Nenhum evento" e o botão de novo compromisso; o formulário só abre direto quando se clica numa hora da semana (08/10/2026)
  const [criando, setCriando] = useState(!!horaInicial && eventos.length === 0);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [setor, setSetor] = useState('geral');
  const [hora, setHora] = useState(horaInicial || '09:00');
  // 02/12/2026 (pedido do SAC): ao editar um compromisso dá para mudar também o DIA, sem excluir e criar de novo. Texto AAAA-MM-DD; só vale na edição (compromisso novo nasce no dia aberto).
  const [dia, setDia] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [participantes, setParticipantes] = useState<Participante[]>([]);          // pedido do usuário em 07/10/2026
  const [participantesAntes, setParticipantesAntes] = useState<Participante[]>([]); // para avisar só quem entrou agora
  // 07/12/2026: fotos e vídeos. `anexos` já estão guardados; `novos` sobem na hora de salvar.
  const [anexos, setAnexos] = useState<AnexoDaAgenda[]>([]);
  const [novos, setNovos] = useState<File[]>([]);
  const emAndamento = useRef(false);   // com o envio dos arquivos a gravação demora: um segundo clique não grava outra vez

  // o formulário abre embaixo da lista: num dia cheio, fora da vista
  const formulario = useRef<HTMLDivElement>(null);
  useEffect(() => { if (criando) formulario.current?.scrollIntoView({ block: 'nearest' }); }, [criando, editandoId]);

  const limparForm = () => { setTitulo(''); setDescricao(''); setSetor('geral'); setHora('09:00'); setDia(''); setEditandoId(null); setParticipantes([]); setParticipantesAntes([]); setAnexos([]); setNovos([]); };

  const salvar = async () => {
    if (!titulo.trim() || !hora || emAndamento.current) return;
    // na edição vale o dia do campo; dia vazio ou inexistente barra a gravação (nunca vira "hoje" nem data inválida)
    const diaGravar = editandoId ? dia : isoDate(data);
    const dataEscolhida = new Date(`${diaGravar}T${hora}:00`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(diaGravar) || isNaN(dataEscolhida.getTime())) { alert('Informe uma data válida para o compromisso.'); return; }
    emAndamento.current = true;
    setSalvando(true);
    // Os arquivos sobem antes da gravação: se um falhar, o compromisso não é salvo e o formulário continua aberto com tudo.
    const envio = await enviarAnexosDaAgenda(novos);
    const lista = [...anexos, ...envio.enviados];
    setAnexos(lista); setNovos(envio.sobraram);
    if (envio.erro) { alert(envio.erro); setSalvando(false); emAndamento.current = false; return; }
    const dataHoraISO = dataEscolhida.toISOString();
    // Etapa 7.39 (04/10/2026): o resultado da gravação não era conferido. Com ela recusada, o formulário fechava, o que foi
    // digitado se perdia e o calendário recarregava como se o compromisso tivesse sido salvo. Agora avisa o erro e o formulário
    // continua aberto com o texto.
    const { data: gravado, error } = editandoId
      ? await supabase.from('agenda_compromissos').update({
          titulo: titulo.trim(), descricao: descricao.trim() || null,
          setor, data_hora: dataHoraISO, participantes, anexos: lista.length ? lista : null,
        }).eq('id', editandoId).select('id').single()
      : await supabase.from('agenda_compromissos').insert([{
          setor,
          usuario_email: currentUser?.email,
          usuario_nome:  currentUser?.nome || currentUser?.email,
          titulo:        titulo.trim(),
          descricao:     descricao.trim() || null,
          data_hora:     dataHoraISO,
          participantes,
          anexos:        lista.length ? lista : null,
        }]).select('id').single();
    if (error) { alert('Não foi possível salvar o compromisso: ' + error.message); setSalvando(false); emAndamento.current = false; return; }
    // @menção na descrição e aviso aos participantes que entraram agora (o compromisso já está salvo: se o aviso falhar, diz quem não foi avisado)
    const idItem = String(gravado?.id || editandoId || '');
    await salvarMencoes({ texto: (titulo + ' ' + descricao), mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || currentUser?.email || 'Usuário',
      contexto: 'agenda', contextoId: idItem, contextoDescricao: 'Agenda: ' + titulo.trim(), campo: 'descricao', abaDestino: 'calendario' });
    const falhas = await notificarParticipantes({ novos: novosParticipantes(participantesAntes, participantes), autor: currentUser, contexto: 'agenda', contextoId: idItem,
      descricao: 'Agenda: ' + titulo.trim(), abaDestino: 'calendario', trecho: 'Você foi adicionado ao compromisso "' + titulo.trim() + '" em ' + dataEscolhida.toLocaleDateString('pt-BR') + ' às ' + hora });
    if (falhas.length) alert('O compromisso foi salvo, mas não foi possível avisar: ' + falhas.join('; '));
    setSalvando(false);
    emAndamento.current = false;
    limparForm();
    setCriando(false);
    onChanged();
  };

  const iniciarEdicao = async (ev: Evento) => {
    const c = ev.compromisso;
    if (!c || (criando && editandoId === ev.id) || !await podeSairDoDetalhe(painel.current)) return;   // havia outro compromisso digitado e não salvo
    setEditandoId(ev.id);
    setTitulo(c.titulo);
    setDescricao(c.descricao || '');
    setSetor(c.setor || 'geral');
    setHora(ev.hora || '09:00');
    setDia(ev.dia || isoDate(data));
    setParticipantes(participantesDe(c)); setParticipantesAntes(participantesDe(c));
    setAnexos(lerAnexos(c.anexos)); setNovos([]);
    setCriando(true);
  };

  const concluir = async (id: string) => {
    if (!await confirmar('Marcar este compromisso como concluído?')) return;
    const { error } = await supabase.from('agenda_compromissos').update({
      concluido: true, concluido_em: new Date().toISOString(),
    }).eq('id', id);
    if (error) { alert('Não foi possível concluir o compromisso: ' + error.message); return; }
    onChanged();
  };

  const excluir = async (id: string) => {
    if (!await confirmar('Excluir este compromisso?')) return;
    const { error } = await supabase.from('agenda_compromissos').delete().eq('id', id);
    if (error) { alert('Não foi possível excluir o compromisso: ' + error.message); return; }
    onChanged();
  };

  const vazio = foraDoPeriodo ? 'Este dia não está no período que o calendário mostra agora.' : leituraFalhou ? 'Não foi possível ler os eventos deste período (veja o aviso na tela).' : 'Nenhum evento neste dia.';
  return (
    // 08/10/2026 (pedido do usuário): clicar no dia mostra a lista dos compromissos NA LATERAL da tela, sem janela no meio e sem tampar o calendário — dá para clicar em outro dia com a lista aberta.
    <div ref={painel} className="acn-cal-lateral" role="complementary" aria-label={'Compromissos de ' + fmtDiaLongo(data)}>
      <div className="acn-cal-lateral-caixa">
        <div className="acn-cal-lateral-cab"><h2>{fmtDiaLongo(data)}</h2><BotaoFechar onClick={onClose} /></div>
        <div className="acn-cal-lateral-corpo">
          {eventos.length === 0 && !criando && <div className="acn-ajuda acn-centro">{vazio}</div>}

          {eventos.map(ev => { const c = ev.compromisso; return (
            <div key={ev.tipo + ev.id} className="acn-cal-item" data-acn-familia={ev.familia} data-alerta={ev.alerta || undefined}>
              <div className={'acn-cal-item-titulo' + (ev.feito ? ' feito' : '')}>{ev.hora && <><span className="acn-cal-item-hora">{ev.hora}</span>{' '}</>}{ev.titulo}</div>
              {ev.situacao && <div><Selo familia="erro" title={ev.situacao.rotulo}>{ev.situacao.rotulo}</Selo></div>}
              {ev.feito && <div><Selo familia="ok">Concluído</Selo></div>}
              {c?.descricao && <div className="acn-cal-item-texto">{c.descricao}</div>}
              {c && <AnexosDoCompromisso vn valor={c.anexos} />}
              <div className="acn-ajuda">
                {c
                  ? <>{SETORES.find(s => s.id === c.setor)?.label || c.setor} · <strong>Criado por {nomeDoCriador(c, currentUser)}</strong>{participantesDe(c).length > 0 && <> · <ListaParticipantes item={c} usuario={currentUser} /></>}</>
                  : <>{ROTULO_FONTE[ev.tipo] || ev.tipo}{ev.detalhe ? ' · ' + ev.detalhe : ''}{ev.responsavel ? ' · ' + ev.responsavel : ''}</>}
              </div>
              {!c && ABA_POR_FONTE[ev.tipo] && (
                <div className="acn-cal-item-bts">
                  <Botao pequeno icone={mdiOpenInNew} onClick={() => {
                    if (ev.tipo === 'ponto_dia') (window).__acnDeepLink = { rhAba: 'ponto', pontoVisao: 'tratar' };   // P3: leva à parte "A tratar" do Relógio Ponto
                    // Fase 5, parte 4 (26/11/2026): as fontes com registro (licitação, card do CRM, compra, demanda, OS e serviço de terceiro) abrem o REGISTRO, como o aviso do
                    // painel Avisos faz (mesma chave `fonte:ref:dia`); as outras só trocam de aba, como sempre foi
                    abrirRegistroDoAviso({ contexto_id: `${ev.tipo}:${ev.id}:${ev.dia}`, aba_destino: ABA_POR_FONTE[ev.tipo] },
                      (aba: string) => window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba } })));
                  }} title="Abrir a tela de origem desta data">Abrir</Botao>
                </div>
              )}
              {c && (ehDonoDoItem(c, currentUser) || ehAdminOuGerente(currentUser)) && (
                <div className="acn-cal-item-bts">
                  {!ev.feito && <Botao pequeno variante="primario" icone={mdiCheck} onClick={() => concluir(ev.id)}>Concluir</Botao>}
                  <Botao pequeno icone={mdiPencilOutline} onClick={() => iniciarEdicao(ev)}>Editar</Botao>
                  <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} onClick={() => excluir(ev.id)}>Excluir</Botao>
                </div>
              )}
            </div>
          ); })}

          {criando ? (
            // `acn-vn-detalhe`: com algo digitado e não salvo, trocar de dia, de visão ou de tela pergunta antes (R15)
            <div ref={formulario} className="acn-quadro acn-cal-form acn-vn-detalhe">
              <div className="acn-quadro-titulo">{editandoId ? 'Editar compromisso' : 'Novo compromisso'}</div>
              <label className="acn-cal-campo"><span className="acn-label">Título *</span>
                <input className="acn-input" value={titulo} onChange={e => setTitulo(e.target.value)} /></label>
              {editandoId && (
                <label className="acn-cal-campo"><span className="acn-label">Data do compromisso</span>
                  <input className="acn-input" type="date" value={dia} onChange={e => setDia(e.target.value)} aria-label="Data do compromisso" /></label>
              )}
              <div className="acn-cal-duas">
                <label className="acn-cal-campo"><span className="acn-label">Hora *</span>
                  <input className="acn-input" type="time" value={hora} onChange={e => setHora(e.target.value)} /></label>
                <label className="acn-cal-campo"><span className="acn-label">Setor</span>
                  <select className="acn-input" value={setor} onChange={e => setSetor(e.target.value)}>
                    {SETORES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select></label>
              </div>
              <div className="acn-cal-campo"><span className="acn-label">Descrição</span>
                <MencaoTextarea value={descricao} onChange={v => setDescricao(v)} placeholder="Opcional — @Nome para mencionar alguém" rows={2} /></div>
              <CampoDeAnexos vn anexos={anexos} novos={novos} onAnexos={setAnexos} onNovos={setNovos} desativado={salvando} />
              <ParticipantesPicker value={participantes} onChange={l => { avisarAlteracao(formulario.current?.lastElementChild ?? null, emails(participantes), emails(l)); setParticipantes(l); }} donoEmail={currentUser?.email} />
              <div className="acn-cal-item-bts">
                <Botao variante="primario" data-acn-salvar="" onClick={salvar} disabled={salvando || !titulo.trim() || !hora}>
                  {salvando ? (novos.length ? 'Enviando arquivos...' : 'Salvando...') : 'Salvar'}
                </Botao>
                <Botao onClick={() => { limparForm(); setCriando(false); }} disabled={salvando}>Cancelar</Botao>
              </div>
            </div>
          ) : (
            <Botao className="acn-cal-novo" onClick={() => setCriando(true)}>+ Novo compromisso</Botao>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CALENDÁRIO TAB
// ─────────────────────────────────────────────────────────────────────────────
export default function CalendarioTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [modo, setModo]           = useState<'mes' | 'semana'>('mes');
  const [cursor, setCursor]       = useState(new Date());
  const [setorFiltro, setSetorFiltro] = useFiltroNoEndereco({ tela: 'calendario', chave: 'setor', padrao: 'todos', validar: v => SETORES.some(s => s.id === v) });   // `#/calendario?setor=sac`
  const [verTodos, setVerTodos]   = useState(false);
  const [linhas, setLinhas] = useState<LinhaDoCalendario[]>([]);   // as datas do período, vindas da função do banco `calendario_eventos` (12/11/2026)
  const [loading, setLoading]     = useState(true);
  const [diaAberto, setDiaAberto] = useState<{ data: Date; hora?: string } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  // abrir outro dia (ou fechar) com um compromisso digitado e não salvo pergunta antes; antes perdia calado
  const chave = (d: { data: Date; hora?: string } | null) => d ? isoDate(d.data) + '|' + (d.hora || '') : '';
  const abrirDia = async (d: { data: Date; hora?: string } | null) => { if (chave(d) !== chave(diaAberto) && await podeSairDoDetalhe(area.current)) setDiaAberto(d); };

  // O que a tela não conseguiu ler (Etapa 7.39, 04/10/2026): mensagem do banco; vazio = leu.
  const [falha, setFalha] = useState('');

  // Compromissos de todos: só gerentes; os demais veem só os próprios.
  // Regra do usuário em 04/10/2026 (Etapa 7.39): Admin e qualquer perfil "Gerente …". A lista antiga tinha só 'Admin',
  // 'Gerente' (nome que nenhum cadastro tem) e 'Gerente Comercial': os gerentes de Administrativo (2), Produção e Licitações
  // ficavam sem o botão "Todos os usuários" (o setor de Licitações tem 17 dos 21 compromissos do banco).
  const isGerente = ehAdminOuGerente(currentUser);

  const dias = useMemo(() => (modo === 'mes' ? getMonthGrid(cursor) : getWeekDays(cursor)), [modo, cursor]);
  const rangeInicio = dias[0];
  const rangeFim = dias[dias.length - 1];

  const carregar = useCallback(async () => {
    setLoading(true);
    // 12/11/2026: uma leitura só. A função do banco devolve as datas de TODAS as fontes (compromissos, retorno de cliente, limites de licitação, prazos de demanda e de OS,
    // chegada de carro, entrega de compra e de OP, tarefas, manutenção) já limitadas ao que esta pessoa pode ver (responsável, participante ou do perfil que age);
    // Admin e gerentes veem tudo quando ligam "Todos os usuários". Leitura que falha nunca vira "calendário vazio": a faixa vermelha diz o motivo.
    // "Ver como" (12/11/2026): o admin que vê o sistema como outra pessoa segue com a sessão do banco dele, então o calendário vinha o do admin para todo mundo; o banco só obedece o e-mail da pessoa vista se quem chama é Admin de verdade
    // Desde a mesma data o banco sabe quem o Admin está vendo (VerComo.ts), então a tela não precisa mais dizer o e-mail da pessoa vista.
    const { data, error } = await supabase.rpc('calendario_eventos', { p_inicio: isoDate(rangeInicio), p_fim: isoDate(rangeFim), p_todos: !!(isGerente && verTodos) });
    setLinhas(error ? [] : (data || []));
    setFalha(error ? (error.message || 'erro desconhecido') : '');
    setLoading(false);
  }, [rangeInicio.getTime(), rangeFim.getTime(), verTodos, isGerente, currentUser?.email]);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Monta mapa dia → eventos unificados ──────────────────────────────────
  const eventosPorDia = useMemo(() => {
    const map: EventosPorDia = {};
    const hoje = hojeStr();
    linhas.forEach((r) => {
      const tipo = r.fonte, feito = !!r.concluido;
      const compromisso = tipo === 'compromisso' ? { ...(r.extra as unknown as Compromisso | null), concluido: feito } as Compromisso : null;
      const setorDoEvento = compromisso ? (compromisso.setor || 'geral') : (SETOR_POR_FONTE[tipo] || setorDaDemanda(tipo, r.detalhe) || 'geral');
      if (setorFiltro !== 'todos' && setorDoEvento !== setorFiltro) return;
      const hora = r.hora ? String(r.hora).slice(0, 5) : null;
      const sit = situacaoDoPrazo(r.dia, hoje, !!r.alerta, feito);
      const criador = compromisso ? nomeDoCriador(compromisso, currentUser) : '';
      const ev: Evento = {
        tipo, id: r.ref_id, dia: r.dia, titulo: r.titulo, hora,
        horaOrdem: hora ? parseInt(hora.slice(0, 2)) * 60 + parseInt(hora.slice(3, 5)) : -1,
        familia: sit ? 'erro' : (compromisso ? (SETOR_FAMILIA[compromisso.setor || ''] || SETOR_FAMILIA.geral) : (FAMILIA_POR_FONTE[tipo] || 'neutro')),
        alerta: !!sit || tipo === 'certificado_vencimento',   // o vermelho é só dele (R14): a cor do SAC, que também é a família 'erro', sai em roxo
        feito, compromisso, detalhe: r.detalhe, responsavel: r.responsavel, situacao: sit,
        // na grade, o compromisso de OUTRA pessoa leva o primeiro nome de quem criou (o seu próprio não precisa); o texto inteiro vai na dica
        criador: criador === 'você' ? '' : criador.split(' ')[0],
        dica: compromisso ? compromisso.titulo + ' — criado por ' + criador : r.titulo + (sit ? ' — ' + sit.rotulo : '') + (r.detalhe ? ' — ' + r.detalhe : ''),
      };
      (map[r.dia] ||= []).push(ev);
    });
    Object.values(map).forEach(list => list.sort((a, b) => a.horaOrdem - b.horaOrdem));
    return map;
  }, [linhas, setorFiltro, currentUser?.email]);

  const totalEventos = Object.values(eventosPorDia).reduce((n: number, l) => n + l.length, 0);

  // ── Navegação ─────────────────────────────────────────────────────────────
  const irHoje = () => setCursor(new Date());
  const irAnterior = () => setCursor(d => modo === 'mes'
    ? new Date(d.getFullYear(), d.getMonth() - 1, 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7));
  const irProximo = () => setCursor(d => modo === 'mes'
    ? new Date(d.getFullYear(), d.getMonth() + 1, 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));

  const tituloTopo = modo === 'mes'
    ? `${MESES[cursor.getMonth()]} de ${cursor.getFullYear()}`
    : `${dias[0].getDate()} ${MESES[dias[0].getMonth()].slice(0,3)} – ${dias[6].getDate()} ${MESES[dias[6].getMonth()].slice(0,3)} de ${dias[6].getFullYear()}`;

  const conta = loading ? 'carregando…' : totalEventos > 0 ? `${totalEventos} evento${totalEventos !== 1 ? 's' : ''}` : '';
  return (
    <TelaVn className="acn-calv" barra={
      <BarraVn direita={<>
        {isGerente && (
          <Botao icone={verTodos ? mdiAccountGroupOutline : mdiAccountOutline} aria-pressed={verTodos} title={verTodos ? 'Mostrando os compromissos de todos. Clique para ver só os seus.' : 'Mostrando só os seus. Clique para ver os de todos.'}
            onClick={() => setVerTodos(v => !v)}>
            {verTodos ? 'Todos os usuários' : 'Meus compromissos'}
          </Botao>
        )}
        {/* o dia aberto continua aberto na outra visão, com o que se digitou: não há o que perguntar */}
        <Chips className="acn-vn-visao" rotulo="Visão" ativo={modo} onChange={setModo as (v: string) => void}
          itens={[{ id: 'mes', rotulo: 'Mês' }, { id: 'semana', rotulo: 'Semana' }]} />
        <Botao variante="primario" onClick={() => abrirDia({ data: new Date() })}>+ Novo Compromisso</Botao>
      </>}>
        <div className="acn-cal-nav">
          <Botao icone={mdiChevronLeft} aria-label={modo === 'mes' ? 'Mês anterior' : 'Semana anterior'} title={modo === 'mes' ? 'Mês anterior' : 'Semana anterior'} onClick={irAnterior} />
          <Botao onClick={irHoje}>Hoje</Botao>
          <Botao icone={mdiChevronRight} aria-label={modo === 'mes' ? 'Próximo mês' : 'Próxima semana'} title={modo === 'mes' ? 'Próximo mês' : 'Próxima semana'} onClick={irProximo} />
        </div>
        <h1 className="acn-cal-titulo">{tituloTopo}</h1>
        <span className="acn-cal-conta" role="status">{conta}</span>
      </BarraVn>
    }>
      {falha && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>
          Não foi possível ler as datas do calendário ({falha}). O calendário abaixo está incompleto.
        </Faixa>
      )}
      {/* o ponto na cor de cada setor é a legenda das cores dos eventos */}
      <Chips className="acn-cal-setores" rotulo="Setor" ativo={setorFiltro} onChange={setSetorFiltro}
        itens={[{ id: 'todos', rotulo: 'Todos' }, ...SETORES.map(s => ({ id: s.id, rotulo: s.label, marca: <i className="acn-cal-ponto" data-acn-familia={s.familia} /> }))]} />
      <div className="acn-cal-corpo" ref={area}>
        {modo === 'mes' ? (
          <MesGrid dias={dias} cursor={cursor} eventosPorDia={eventosPorDia} aberto={diaAberto ? isoDate(diaAberto.data) : ''} onDiaClick={d => abrirDia({ data: d })} />
        ) : (
          <SemanaGrid dias={dias} eventosPorDia={eventosPorDia} onSlotClick={(d, h) => abrirDia({ data: d, hora: h })} />
        )}
        {diaAberto && (
          <PainelDoDia
            key={chave(diaAberto)}
            data={diaAberto.data}
            horaInicial={diaAberto.hora}
            eventos={eventosPorDia[isoDate(diaAberto.data)] || []}
            leituraFalhou={!!falha}
            foraDoPeriodo={!dias.some(d => isoDate(d) === isoDate(diaAberto.data))}
            currentUser={currentUser}
            onClose={() => abrirDia(null)}
            onChanged={() => { carregar(); }}
          />
        )}
      </div>
    </TelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AS GRADES
// ─────────────────────────────────────────────────────────────────────────────
const emails = (l: Participante[]) => l.map(p => p.email).sort().join();
const quantos = (n: number) => n === 0 ? 'nenhum evento' : n === 1 ? '1 evento' : n + ' eventos';

/** Um evento desenhado na grade: a cor do setor; o que venceu, em vermelho e com o desenho de alerta; o concluído, riscado e com o certo. No celular, no mês, só a cor (os textos estão no dia). */
function EventoNaGrade({ ev, comHora = true }: { ev: Evento; comHora?: boolean }) {
  return (
    <div className={'acn-cal-ev' + (ev.feito ? ' feito' : '')} data-acn-familia={ev.familia} data-alerta={ev.alerta || undefined} title={ev.dica || ev.titulo}>
      {(ev.alerta || ev.feito) && <Icone path={ev.alerta ? mdiAlertOutline : mdiCheck} size={13} />}
      <span>{comHora && ev.hora ? ev.hora + ' ' : ''}{ev.titulo}{ev.criador ? ` · ${ev.criador}` : ''}</span>
    </div>
  );
}

function MesGrid({ dias, cursor, eventosPorDia, aberto, onDiaClick }: { dias: Date[]; cursor: Date; eventosPorDia: EventosPorDia; aberto: string; onDiaClick: (d: Date) => void }) {
  const hoje = hojeStr();
  return (
    <div className="acn-cal-area acn-cal-mes">
      {DIAS_SEMANA.map(d => <div key={d} className="acn-cal-cab">{d}</div>)}
      {dias.map(d => {
        const key = isoDate(d), eventos = eventosPorDia[key] || [];
        return (
          <div key={key} {...comoBotao(() => onDiaClick(d))} aria-label={`${fmtDiaLongo(d)}, ${quantos(eventos.length)}`} aria-current={key === hoje ? 'date' : undefined} data-aberto={key === aberto ? '' : undefined}
            className={'acn-cal-dia' + (key === hoje ? ' hoje' : '') + (d.getMonth() !== cursor.getMonth() ? ' fora' : '')}>
            <div className="acn-cal-num">{d.getDate()}</div>
            {eventos.slice(0, 3).map(ev => <EventoNaGrade key={ev.tipo + ev.id} ev={ev} />)}
            {eventos.length > 3 && <div className="acn-cal-mais">+{eventos.length - 3}<span> mais</span></div>}
          </div>
        );
      })}
    </div>
  );
}

function SemanaGrid({ dias, eventosPorDia, onSlotClick }: { dias: Date[]; eventosPorDia: EventosPorDia; onSlotClick: (d: Date, hora: string) => void }) {
  const hoje = hojeStr();
  // A altura de cada hora tem de ser a mesma de .acn-cal-hora e .acn-cal-slot no visual-novo-calendario.css: é com ela que a posição do evento na coluna é calculada.
  const ROW_H = 36;
  return (
    <div className="acn-cal-area acn-cal-sem">
      <div className="acn-cal-sem-linha acn-cal-sem-cab">
        <div />
        {dias.map((d, i) => (
          <div key={i} className={'acn-cal-sem-dia' + (isoDate(d) === hoje ? ' hoje' : '')}><span>{DIAS_SEMANA[d.getDay()]}</span> <b>{d.getDate()}</b></div>
        ))}
      </div>

      {/* o que não tem hora, e o que é antes das 6h ou das 21h em diante */}
      <div className="acn-cal-sem-linha acn-cal-sem-diainteiro">
        <div className="acn-cal-sem-rotulo">dia</div>
        {dias.map((d, i) => {
          const doDia = eventosPorDia[isoDate(d)] || [];
          return (
            <div key={i} {...comoBotao(() => onSlotClick(d, '09:00'))} aria-label={`${fmtDiaLongo(d)}, ${quantos(doDia.length)}`} className="acn-cal-sem-celula">
              {doDia.filter(e => !e.hora || !cabeNaGrade(e.horaOrdem)).map(ev => <EventoNaGrade key={ev.tipo + ev.id} ev={ev} />)}
            </div>
          );
        })}
      </div>

      <div className="acn-cal-sem-linha acn-cal-sem-grade">
        <div className="acn-cal-sem-horas">{HORAS_GRID.map(h => <div key={h} className="acn-cal-hora">{pad2(h)}h</div>)}</div>
        {dias.map((d, i) => (
          <div key={i} className="acn-cal-col">
            {HORAS_GRID.map(h => <div key={h} onClick={() => onSlotClick(d, `${pad2(h)}:00`)} className="acn-cal-slot" />)}
            {ladoALado((eventosPorDia[isoDate(d)] || []).filter(e => e.hora && cabeNaGrade(e.horaOrdem))).map(({ ev, faixa, faixas }) => (
              <div key={ev.tipo + ev.id} className="acn-cal-evsem" onClick={e => { e.stopPropagation(); onSlotClick(d, ev.hora!); }}
                style={{ top: (ev.horaOrdem / 60 - HORAS_GRID[0]) * ROW_H, left: `${(faixa / faixas) * 100}%`, width: `${100 / faixas}%` }}>
                <EventoNaGrade ev={ev} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
