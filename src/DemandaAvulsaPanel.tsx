import React, { useState, useEffect, useRef, useCallback } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import { ColaboradorSelect } from './ColaboradorSelect';
import { departamentosDoSetor } from './RhDepartamentos';
import { bancoDemandas as supabase } from './banco';
import { anexarValoresDoPedido } from './PedidoValores';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';   // 26/11/2026 (plano do bucket privado, B2)
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import MencaoTextarea, { salvarMencoes, resolverMencoesDeTodos } from './MencaoTextarea';
import Linkify from './Linkify';
import { combinaBusca, normalizarBusca } from './SearchUtils';
import { ehEu } from './QuemFez';   // 24/11/2026 (plano pessoa por ID, U4): "é meu" olha o ID da pessoa, não o nome
import { CentroCustoSelect, fetchCentrosCusto } from './CentroCustoShared';
import { PinturaCampos, PinturaSelo, PinturaPedirAgora, abrirPedidoPintura, ehSerralheria, pinturaJaPedida } from './PinturaSerralheria';
import { CamposSolicitacaoCompra, solicitacaoCompraVazia, validarSolicitacaoCompra, enviarSolicitacaoCompra } from './SolicitacaoCompra';
import { useCentroObrigatorio } from './CentroCustoUso';
import { ParticipantesPicker, notificarParticipantes } from './Participantes';
import VeiculoDaDemanda from './VeiculoDaDemanda';
import VeiculoNaNovaDemanda, { veiculoVazio, erroDoVeiculoDaDemanda } from './VeiculoNaNovaDemanda';
import { gravarReserva } from './ViagemReservas';
import { MembrosResumo, MembrosDaDemanda, GrupoDaDemanda, DescricoesDosArquivos, DescricaoDoAnexo, chaveArquivo } from './DemandaExtras';
import { useEnderecoDaDemanda, copiarLinkDaDemandaComAviso } from './DemandaNoEndereco';   // 26/11/2026 (Fase 5 do plano de endereços): o endereço #/demanda/<código> e o "Copiar link"

// ─── Campos próprios de cada setor ───────────────────────────────────────────
// A demanda avulsa é a mesma para todo mundo, mas cada setor precisa de uma
// informação a mais. Compras abre o apontamento de centro de custo. Para
// acrescentar campo de outro setor, inclua aqui e trate no formulário/detalhe.
const CAMPOS_POR_SETOR: Record<string, { centroCusto?: boolean; valorItens?: boolean; pintura?: boolean; pagamento?: boolean }> = {
  Compras: { centroCusto: true, valorItens: true },
  // Financeiro (05/11/2026): a demanda é um pedido de pagamento a terceiro (favorecido, valor, vencimento), ligável a uma OS pelos vínculos — ver PagamentoDeTerceiro.tsx
  Financeiro: { pagamento: true },
  // Serralheria: a peça pode precisar de pintura, que é serviço de terceiro —
  // ver PinturaSerralheria.tsx (o pedido ao Compras nasce ao concluir a peça).
  Serralheria: { pintura: true },
};
// quem compra: completa valor dos itens e centro de custo que o solicitante deixou em branco
const ehComprador = (u: UsuarioLogado, d: Demanda) =>
  ['Admin', 'Compras'].includes(u?.perfil) || String(u?.perfil || '').startsWith('Gerente')
  || (!!u?.nome && u.nome === d?.responsavel_nome);
type CentroDeCusto = Awaited<ReturnType<typeof fetchCentrosCusto>>[number];
type PedidoDaDemanda = { id: string; numero_pedido: string | null; numero_oc: string | null; status_compra: string | null; valor_compra?: number | null; fornecedor: string | null };
const FILTROS = [{ id: 'ativas', rotulo: 'Ativas' }, { id: 'concluidas', rotulo: 'Encerradas' }, { id: 'vencidas', rotulo: 'Vencidas' }, { id: 'todas', rotulo: 'Todas' }];
const camposDoSetor = (setor: string) => CAMPOS_POR_SETOR[String(setor || '').trim()] || {};
// chave da aba do setor ("Laboratório" → "laboratorio"), para listar também os usuários com acesso a ela
const abaDoSetor = (setor: string) => normalizarBusca(String(setor || '').trim()) || undefined;
import { VinculoPicker, abrirVinculo, TIPO_LABEL, TIPOS_PADRAO } from './VinculoPicker';
import { FormacaoDaDemanda } from './FormacaoDaDemanda';
import { PagamentoNaNovaDemanda, PagamentoDaDemanda, pagamentoVazio, erroDoPagamento, pagamentoParaGravar, resumoDoPagamento } from './PagamentoDeTerceiro';
import { EscolherAnexos } from './ComprasFluxo';
import type { VinculoValue } from './VinculoPicker';
import { confirmar } from './Feedback';
import { hojeISO, Botao, Chips } from './Interface';
import Icone from './Icone';
import { CartaoVn, FaixaVn, LinhaVn, ParteVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { comoBotao } from './VisualNovoPaineis';
import type { TomVn } from './VisualNovoRegras';
import './visual-novo-demandas.css';
import { mdiAccountOutline, mdiCalendarEdit, mdiCalendarOutline, mdiCancel, mdiCartOutline, mdiCheck, mdiClockOutline, mdiClose, mdiCurrencyUsd, mdiFileDocumentOutline, mdiFlagOutline, mdiFormatListChecks, mdiImageOutline, mdiLinkVariant, mdiMessageTextOutline, mdiMinus, mdiPackageVariantClosed, mdiPaperclip, mdiPause, mdiPencilOutline, mdiPlay, mdiPlus, mdiProgressClock, mdiPuzzleOutline, mdiRestore } from '@mdi/js';
// pausa e horas úteis (16/10/2026): a conta fica em HorarioDemanda.ts, o relógio e as perguntas da tela em PausaDaDemanda.tsx
import { abrirTrecho, fecharTrecho, situacaoDoRelogio, fmtTempo, dentroDoExpediente } from './HorarioDemanda';
import { useAgora, confirmarAbertura, entradaDoRelogio, FaixaDoRelogio, tempoEmTexto, tempoDasEtapas, tempoDaDemandaComEtapas } from './PausaDaDemanda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ItemDemanda } from './DemandaItens';
import type { Participante } from './Participantes';
import type { AnexoDaDemanda, Demanda, EtapaDaDemanda, InformacaoDaDemanda } from './DemandaTipos';
import type { Database as BancoDem } from './banco/tipos.demandas';

type DemandaAvulsaIns = BancoDem['public']['Tables']['demandas_avulsas']['Insert'];
type DemandaAvulsaUpd = BancoDem['public']['Tables']['demandas_avulsas']['Update'];
import {
  ItensDemandaEditor, ItensDemandaView, VinculosEditor, VinculosView, CATEGORIA_DO_SETOR,
  itemVazio, itensPreenchidos, vinculosDaDemanda, camposDosVinculos,
} from './DemandaItens';

// e-mail dos responsáveis sai do cadastro de usuários (não precisa digitar)
async function emailsDosResponsaveis(nomes: string[]) {
  const unicos = [...new Set(nomes.filter(Boolean))];
  if (!unicos.length) return {};
  const { data } = await supabase.from('auth_usuarios').select('nome,email').in('nome', unicos);
  return Object.fromEntries((data || []).map(u => [u.nome, u.email]));
}
// quem abriu a demanda (ou Admin) pode cancelá-la enquanto não foi concluída
const podeCancelar = (d: Demanda, u: UsuarioLogado) =>
  !['Concluída', 'Cancelada'].includes(d.status)
  && (u?.perfil === 'Admin' || (!!u?.email && u.email === d.criado_por) || (!!u?.nome && u.nome === d.criado_por_nome));
const ENCERRADA = (st: string) => st === 'Concluída' || st === 'Cancelada';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
// ── peças de desenho do painel e das janelas ─────────────────────────────────
type Alerta = 'vencida' | 'urgente' | null;
const ENTREGA: Record<string, { tom: TomVn; icone: string }> = {
  'Pendente': { tom: 'neutro', icone: mdiClockOutline }, 'Em Andamento': { tom: 'info', icone: mdiProgressClock },
  'Concluída': { tom: 'bom', icone: mdiCheck }, 'Cancelada': { tom: 'neutro', icone: mdiCancel },
};
/** O atraso manda na cor; sem atraso vale a da situação. */
const tomDaDemanda = (status: string, al: Alerta): TomVn => (al === 'vencida' ? 'ruim' : al === 'urgente' ? 'atencao' : ENTREGA[status]?.tom || 'neutro');
/** O prazo perto em palavras, pelo dia do calendário (quem decide a cor é `alertClass`). */
const textoDosDias = (prazo: string | null) => {
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const n = prazo ? Math.round((dia(new Date(prazo)) - dia(new Date())) / 86400000) : 0;
  return n < 0 ? 'Venceu ontem' : n === 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Vence em ${n} dias`;
};

function SeloDaSituacao({ status }: { status: string }) {
  return <SeloVn tom={ENTREGA[status]?.tom} icone={ENTREGA[status]?.icone}>{status}</SeloVn>;
}
function SeloPausada({ sozinha }: { sozinha: boolean }) {
  return <SeloVn tom="atencao" icone={mdiPause} title={sozinha ? 'Pausou sozinha ao fim do expediente: retome para voltar a contar' : 'O tempo não está contando'}>Pausada</SeloVn>;
}
function SeloDaPrioridade({ prioridade }: { prioridade: string }) {
  return <SeloVn tom={prioridade === 'Alta' ? 'atencao' : 'neutro'} icone={prioridade === 'Alta' ? mdiFlagOutline : undefined}>Prioridade {String(prioridade || '—').toLowerCase()}</SeloVn>;
}
/** Um campo com o nome em cima; clicar no nome leva ao campo. */
function Campo({ nome, children }: { nome: React.ReactNode; children: React.ReactNode }) {
  return <label className="acn-dem-campo"><span className="acn-label">{nome}</span>{children}</label>;
}
/** O nome em cima de algo que tem mais de um controle (botões, busca, lista). */
function Bloco({ nome, children }: { nome: React.ReactNode; children: React.ReactNode }) {
  return <div className="acn-dem-campo"><span className="acn-label">{nome}</span>{children}</div>;
}
/** Quanto das etapas já terminou. */
function Progresso({ pct }: { pct: number }) {
  return <div className="acn-dem-prog" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Etapas concluídas"><i data-cheio={pct === 100 || undefined} style={{ width: `${pct}%` }} /></div>;
}
const PRIORIDADES = ['Alta', 'Média', 'Baixa'].map(p => ({ id: p, rotulo: p }));

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const fmtDT = (v: string | null) => {
  if (!v) return '—';
  return new Date(v).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' });
};
// Formata apenas a data (sem hora) — para prazos
const fmtDate = (v: string | null) => {
  if (!v) return '—';
  // Se vier YYYY-MM-DD, usa T12:00 para evitar shift de fuso
  const d = v.length === 10 ? new Date(v + 'T12:00') : new Date(v);
  return d.toLocaleDateString('pt-BR');
};
// Converte string "YYYY-MM-DD" para ISO evitando UTC shift
const dateToISO = (v: string | null) => v ? new Date(v + 'T12:00:00').toISOString() : null;
// Converte ISO/timestamp para "YYYY-MM-DD" (para popular input date)
const isoToDate = (v: string) => {
  if (!v) return '';
  const d = new Date(v);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const diasParaVencer = (prazo: string | null): number | null => {
  if (!prazo) return null;
  return Math.ceil((new Date(prazo).getTime() - Date.now()) / 86400000);
};
const alertClass = (prazo: string | null, status: string): 'vencida' | 'urgente' | null => {
  if (!prazo || status === 'Concluída' || status === 'Cancelada') return null;
  const d = diasParaVencer(prazo);
  if (d === null) return null;
  if (d < 0) return 'vencida';
  if (d <= 2) return 'urgente';
  return null;
};

// Pedido do usuário em 16/10/2026: a demanda avulsa da Engenharia aceita QUALQUER arquivo (desenho, compactado, modelo 3D...), não só foto e documento.
// Dois motivos faziam o arquivo não entrar: o seletor só mostrava alguns tipos e o envio falhava SEM AVISO — o armazenamento recusa nome com acento ou símbolo
// ("Especificação (v2).pdf") e aqui só se trocava o espaço. Agora o nome guardado no armazenamento é limpo (o original continua na lista) e cada falha volta com o motivo.
const LIMITE_ANEXO_MB = 50;   // é o limite do próprio armazenamento (bucket acn-media)
async function uploadAnexo(file: File, demandaId: string): Promise<{ url: string | null; erro?: string }> {
  if (file.size > LIMITE_ANEXO_MB * 1024 * 1024) return { url: null, erro: explicarErroDeEnvio({ statusCode: 413 }, file) };
  const path = `demandas-avulsas/${demandaId}/${Date.now()}_${nomeSeguroDeArquivo(file.name)}`;
  // sem tipo informado pelo navegador (.dwg, .step, .rar...), sobe como arquivo genérico
  // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro: error } = await enviarArquivoPrivado(path, file, file.type || 'application/octet-stream');
  if (error || !valor) return { url: null, erro: explicarErroDeEnvio(error, file) };
  return { url: valor };
}

// Status geral calculado pelas etapas
function calcStatusEtapas(etapas: EtapaDaDemanda[]): string {
  if (!etapas || etapas.length === 0) return 'Pendente';
  if (etapas.every(e => e.status === 'Concluída')) return 'Concluída';
  if (etapas.some(e => e.status === 'Em Andamento')) return 'Em Andamento';
  return 'Pendente';
}

function etapaVencida(e: EtapaDaDemanda) {
  return alertClass(e.prazo, e.status);
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD DE ETAPA (dentro do ModalDetalhe)
// ─────────────────────────────────────────────────────────────────────────────
type MudancaDaEtapa = Partial<EtapaDaDemanda> | ((e: EtapaDaDemanda) => Partial<EtapaDaDemanda>);
function EtapaCard({ etapa, idx, total, onUpdate, currentUser, demandaId, agora }: { etapa: EtapaDaDemanda; idx: number; total: number; onUpdate: (idx: number, patch: MudancaDaEtapa, opcoes?: { informacao?: unknown }) => Promise<boolean>; currentUser: UsuarioLogado; demandaId?: string; agora: Date }) {
  const [obsExec, setObsExec] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [mostrarReprog, setMostrarReprog] = useState(false);
  const [reprogData, setReprogData] = useState('');
  const [reprogMotivo, setReprogMotivo] = useState('');
  const [editandoVinculo, setEditandoVinculo] = useState(false);
  const etapaVinculo: VinculoValue | null = etapa.vinculo_tipo
    ? { tipo: etapa.vinculo_tipo, id: etapa.vinculo_id || '', descricao: etapa.vinculo_descricao || '' }
    : null;
  const salvarVinculoEtapa = async (v: VinculoValue | null) => {
    const gravou = await onUpdate(idx, { vinculo_tipo: v?.tipo || null, vinculo_id: v?.id || null, vinculo_descricao: v?.descricao || null });
    if (gravou) setEditandoVinculo(false);   // 7.x (16/10/2026): gravação recusada não fecha a edição
  };
  const al = etapaVencida(etapa);

  const nomeDeQuemMexe = currentUser?.nome || '';
  const iniciar = async () => {
    const ag = new Date();
    if (!await confirmarAbertura(`Iniciar Etapa ${idx + 1}?`, `iniciar a etapa ${idx + 1}`, ag)) return;
    setSalvando(true);
    // pausa e horas úteis (16/10/2026): iniciar abre o primeiro trecho de trabalho da etapa; fora do expediente conta como hora extra e fica no histórico
    await onUpdate(idx, { status: 'Em Andamento', data_inicio: ag.toISOString(), trechos: abrirTrecho({ trechos: [] }, ag, nomeDeQuemMexe) },
      dentroDoExpediente(ag) ? undefined : { informacao: entradaDoRelogio('inicio', nomeDeQuemMexe, ag, `a etapa ${idx + 1}`) });
    setSalvando(false);
  };
  // pausar e retomar a etapa: a etapa é lida de novo antes de gravar (updateEtapa) e a conta de trechos é a mesma da demanda simples
  const pausar = async () => {
    const ag = new Date();
    setSalvando(true);
    await onUpdate(idx, e => ({ trechos: fecharTrecho(e, ag) }), { informacao: entradaDoRelogio('pausa', nomeDeQuemMexe, ag, `a etapa ${idx + 1}`) });
    setSalvando(false);
  };
  const retomar = async () => {
    const ag = new Date();
    if (!await confirmarAbertura(`Retomar a Etapa ${idx + 1} agora?`, `retomar a etapa ${idx + 1}`, ag)) return;
    setSalvando(true);
    await onUpdate(idx, e => (situacaoDoRelogio(e, ag) === 'rodando' ? {} : { trechos: abrirTrecho(e, ag, nomeDeQuemMexe), data_inicio: e.data_inicio || ag.toISOString() }),
      { informacao: entradaDoRelogio('retomada', nomeDeQuemMexe, ag, `a etapa ${idx + 1}`) });
    setSalvando(false);
  };
  const reprogramar = async () => {
    if (!reprogData) { alert('Informe a nova data!'); return; }
    if (!reprogMotivo.trim()) { alert('Informe o motivo da reprogramação!'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const entrada = {
      prazo_anterior: etapa.prazo || null,
      novo_prazo: dateToISO(reprogData),
      motivo: reprogMotivo.trim(),
      usuario: currentUser?.nome || '',
      data: agora,
    };
    // 7.x (16/10/2026): a lista de reprogramações vem da etapa lida AGORA (duas pessoas reprogramando apagavam o registro uma da outra) e, se o banco recusar, o formulário continua preenchido
    const gravou = await onUpdate(idx, e => ({ prazo: dateToISO(reprogData), reprogramacoes: [...(e.reprogramacoes || []), entrada] }));
    if (gravou) { setReprogData(''); setReprogMotivo(''); setMostrarReprog(false); }
    setSalvando(false);
  };
  const concluir = async () => {
    if (!await confirmar(`Concluir Etapa ${idx + 1}?`)) return;
    setSalvando(true);
    const ag = new Date();
    await onUpdate(idx, e => ({ status: 'Concluída', data_fim: ag.toISOString(), trechos: fecharTrecho(e, ag) }));
    setSalvando(false);
  };
  const addObs = async () => {
    if (!obsExec.trim()) return;
    setSalvando(true);
    // 7.x (16/10/2026): a observação entra na lista lida AGORA e, se o banco recusar, o texto fica na caixa e ninguém é avisado (@menção) de uma observação que não foi gravada
    const nova = { texto: obsExec, usuario: currentUser?.nome, data: new Date().toISOString() };
    const gravou = await onUpdate(idx, e => ({ obs_execucao: [...(e.obs_execucao || []), nova] }));
    if (!gravou) { setSalvando(false); return; }
    await salvarMencoes({
      texto:               obsExec,
      mencionanteId:       String(currentUser?.id || currentUser?.email || ''),
      mencionanteNome:     currentUser?.nome || '',
      contexto:            'demanda_avulsa',
      contextoId:          String(demandaId || ''),
      contextoDescricao:   `Demanda Avulsa — Etapa ${idx + 1}`,
      campo:               'obs_execucao',
      abaDestino:          'engenharia',
    });
    setObsExec('');
    setSalvando(false);
  };

  // pausa e horas úteis (16/10/2026): o tempo da etapa é a soma dos trechos de trabalho em horas úteis; a hora extra vai à parte
  const sitRelogio = situacaoDoRelogio(etapa, agora);
  const tempo = tempoEmTexto(etapa, agora);

  return (
    <section className="acn-vn-cartao acn-dem-etapa" data-tom={tomDaDemanda(etapa.status, al)} aria-label={`Etapa ${idx + 1}`}>
      <div className="acn-dem-etapa-cab">
        <h4>Etapa {idx + 1} de {total}</h4>
        <SeloDaSituacao status={etapa.status} />
        {(sitRelogio === 'pausada' || sitRelogio === 'pausada-auto') && <SeloPausada sozinha={sitRelogio === 'pausada-auto'} />}
        {al && <SeloVn tom={al === 'vencida' ? 'ruim' : 'atencao'}>{al === 'vencida' ? 'Vencida' : textoDosDias(etapa.prazo)}</SeloVn>}
        <div className="acn-dem-etapa-bts">
          {etapa.status === 'Pendente' && <Botao pequeno variante="primario" icone={mdiPlay} onClick={iniciar} disabled={salvando}>Iniciar</Botao>}
          {etapa.status === 'Em Andamento' && <Botao pequeno variante="primario" icone={mdiCheck} onClick={concluir} disabled={salvando}>Concluir</Botao>}
          {etapa.status === 'Em Andamento' && (sitRelogio === 'rodando'
            ? <Botao pequeno icone={mdiPause} onClick={pausar} disabled={salvando}>Pausar</Botao>
            : <Botao pequeno icone={mdiPlay} onClick={retomar} disabled={salvando}>Retomar</Botao>)}
          {etapa.status !== 'Concluída' && <Botao pequeno icone={mdiCalendarEdit} aria-expanded={mostrarReprog} onClick={() => setMostrarReprog(v => !v)} disabled={salvando}>Reprogramar</Botao>}
        </div>
      </div>

      {mostrarReprog && (
        <div className="acn-dem-form">
          <div className="acn-dem-campos">
            <Campo nome="Novo prazo *"><input className="acn-input" type="date" value={reprogData} onChange={e => setReprogData(e.target.value)} /></Campo>
            <Campo nome="Motivo da reprogramação *"><input className="acn-input" value={reprogMotivo} onChange={e => setReprogMotivo(e.target.value)} placeholder="Por que o prazo mudou?" /></Campo>
          </div>
          <div className="acn-dem-bts">
            <Botao variante="primario" onClick={reprogramar} disabled={salvando}>Confirmar</Botao>
            <Botao onClick={() => setMostrarReprog(false)}>Cancelar</Botao>
          </div>
        </div>
      )}

      <dl className="acn-dem-fatos">
        <div><dt>Responsável</dt><dd>{etapa.responsavel_nome || '—'}</dd></div>
        <div data-tom={al === 'vencida' ? 'ruim' : undefined}><dt>Prazo</dt><dd>{fmtDate(etapa.prazo)}</dd></div>
        <div>
          <dt>{etapa.data_fim ? 'Tempo trabalhado' : etapa.data_inicio ? 'Trabalhado até agora' : 'Tempo'}</dt>
          <dd>{etapa.data_inicio ? tempo.uteis : '—'}{tempo.extras && <small title="Hora extra: tempo trabalhado fora do expediente (segunda a sexta, 8:00 às 17:48)"> + {tempo.extras} extra</small>}</dd>
        </div>
      </dl>

      {/* Vínculo da etapa a um processo (opcional, independente do vínculo da demanda) */}
      {editandoVinculo ? (
        <div className="acn-dem-form">
          <VinculoPicker value={etapaVinculo} onSelect={salvarVinculoEtapa} onClear={() => salvarVinculoEtapa(null)} />
          <Botao pequeno onClick={() => setEditandoVinculo(false)}>Cancelar</Botao>
        </div>
      ) : etapaVinculo ? (
        <div className="acn-dem-liga">
          <div className="acn-dem-liga-abrir" {...comoBotao(() => { void abrirVinculo(etapaVinculo); })}>
            <Icone path={mdiLinkVariant} size={16} /><span><b>{TIPO_LABEL[etapaVinculo.tipo] || etapaVinculo.tipo}</b> {etapaVinculo.descricao}</span>
          </div>
          <Botao pequeno variante="discreto" onClick={() => setEditandoVinculo(true)}>Editar</Botao>
        </div>
      ) : (
        <Botao pequeno variante="discreto" icone={mdiLinkVariant} className="acn-dem-vincular" onClick={() => setEditandoVinculo(true)}>Vincular a um processo (opcional)</Botao>
      )}

      {etapa.obs_criacao && <p className="acn-dem-texto">{etapa.obs_criacao}</p>}

      {(etapa.reprogramacoes || []).length > 0 && (
        <ul className="acn-dem-hist">
          {[...(etapa.reprogramacoes || [])].reverse().map((r, i) => (
            <li key={i} data-tipo="reprogramacao"><Icone path={mdiCalendarEdit} size={16} /><div><small>{r.usuario} · {fmtDT(r.data)}</small><p>{fmtDate(r.prazo_anterior)} → {fmtDate(r.novo_prazo)} — {r.motivo}</p></div></li>
          ))}
        </ul>
      )}
      {(etapa.obs_execucao || []).length > 0 && (
        <ul className="acn-dem-hist">
          {[...(etapa.obs_execucao || [])].reverse().map((o, i) => (
            <li key={i}><Icone path={mdiMessageTextOutline} size={16} /><div><small>{o.usuario} · {fmtDT(o.data)}</small><p>{o.texto}</p></div></li>
          ))}
        </ul>
      )}

      {etapa.status !== 'Concluída' && (
        <div className="acn-dem-anotar">
          <MencaoTextarea value={obsExec} onChange={setObsExec} rows={2} ariaLabel={`Observação da etapa ${idx + 1}`} placeholder="Observação durante execução... use @Nome para mencionar" />
          <Botao onClick={addObs} disabled={salvando || !obsExec.trim()}>Adicionar</Botao>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL DE DETALHE / EDIÇÃO
// ─────────────────────────────────────────────────────────────────────────────
// 26/11/2026 (Fase 5 do plano de endereços): exportada para o `DemandaDoEndereco` abri-la por cima de qualquer tela, quando o endereço #/demanda/<código> a pede
export function ModalDetalhe({ demanda: initial, currentUser, onClose, onRefresh }: { demanda: Demanda; currentUser: UsuarioLogado; onClose: () => void; onRefresh: () => void }) {
  const [d, setD] = useState(initial);
  useEnderecoDaDemanda(d, onClose);   // a janela da demanda tem endereço próprio (#/demanda/<código>), seja qual for o painel que a abriu
  const agora = useAgora();   // o relógio da tela: a pausa das 17:48 aparece sem ninguém recarregar
  const [anexos, setAnexos] = useState<AnexoDaDemanda[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [novaInfo, setNovaInfo] = useState('');
  const [editando, setEditando] = useState(false);
  const [editForm, setEditForm] = useState({ titulo: initial.titulo, descricao: initial.descricao || '', observacoes: initial.observacoes || '', prioridade: initial.prioridade });
  const [vinculos, setVinculos] = useState<VinculoValue[]>(vinculosDaDemanda(initial));
  const [itensEdit, setItensEdit] = useState<ItemDemanda[]>((initial.itens || []).length ? initial.itens : [itemVazio()]);
  const [mostrarCancelar, setMostrarCancelar] = useState(false);
  const [motivoCancelar, setMotivoCancelar] = useState('');
  const [designarForm, setDesignarForm] = useState({ responsavel_nome: initial.responsavel_nome || '', responsavel_email: initial.responsavel_email || '', prazo: initial.prazo ? isoToDate(initial.prazo) : '' });
  const camposSetor = camposDoSetor(initial.setor);
  const [centrosDet, setCentrosDet] = useState<CentroDeCusto[]>([]);
  useEffect(() => { if (camposSetor.centroCusto) fetchCentrosCusto().then(setCentrosDet); }, [camposSetor.centroCusto]);
  // 7.x (16/10/2026): toda gravação da demanda confere a resposta do banco; se recusou, avisa o motivo e quem chamou NÃO segue como se tivesse dado certo
  // 23/12/2026: o histórico é uma lista só; junta-se o que é novo à lista DE AGORA, senão o comentário de outra pessoa sumia
  const juntarInformacoes = async (lista: unknown[]): Promise<unknown[] | null> => {
    const { data, error } = await supabase.from('demandas_avulsas').select('informacoes').eq('id', d.id).single();
    if (error) { alert('Não foi possível ler o histórico da demanda: ' + error.message); return null; }
    const agora: unknown[] = Array.isArray(data.informacoes) ? data.informacoes : [];
    const tinha = new Set([...(d.informacoes || []), ...agora].map((i: unknown) => JSON.stringify(i)));
    return [...agora, ...lista.filter((i) => !tinha.has(JSON.stringify(i)))];
  };
  const gravarDemanda = async (campos: DemandaAvulsaUpd, oQue: string): Promise<boolean> => {
    if (campos.informacoes) {
      const juntas = await juntarInformacoes(campos.informacoes);
      if (!juntas) return false;
      campos = { ...campos, informacoes: juntas };
    }
    const { error } = await supabase.from('demandas_avulsas').update(campos).eq('id', d.id);
    if (error) { alert(`Não foi possível ${oQue}: ${error.message}`); return false; }
    return true;
  };
  // Demanda finalizada = assunto encerrado para TODOS os mencionados (pedido do usuário em 22/10/2026): a menção sai da caixa de cada um, como nas aprovações de compra
  // (regra de 24/09/2026). Não apaga nada — só marca como resolvida, e dá para reabrir pela caixa. Se o banco recusar, a demanda já está concluída e a pessoa é avisada.
  const resolverMencoesDaDemanda = () => resolverMencoesDeTodos({
    contexto: 'demanda_avulsa', contextoId: String(d.id), porNome: currentUser?.nome || currentUser?.email || '',
    aoFalhar: (msg) => alert(`A demanda foi concluída, mas as menções dela não foram marcadas como resolvidas (${msg}). Elas continuam na caixa de quem foi mencionado.`),
  });
  const gravarCentroCusto = async (id: string | null) => {
    const c = centrosDet.find((x) => x.id === id);
    if (!await gravarDemanda({ centro_custo_id: id, centro_custo: c ? `${c.codigo} — ${c.nome}` : null, atualizado_em: new Date().toISOString() }, 'gravar o centro de custo')) return;
    await reload();
    onRefresh();
  };
  const [reprogramarForm, setReprogramarForm] = useState({ nova_data: '', motivo: '' });
  const [mostrarReprogramar, setMostrarReprogramar] = useState(false);
  const [mostrarDesignar, setMostrarDesignar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const temEtapas = (d.etapas || []).length > 0;

  // 7.x (16/10/2026): leitura recusada não pode parecer "nenhum arquivo" nem deixar a tela velha como se estivesse em dia: a faixa vermelha avisa e o que já estava na tela fica
  const [erroLeitura, setErroLeitura] = useState('');
  const reload = useCallback(async () => {
    const [{ data: dem, error: e1 }, { data: anx, error: e2 }] = await Promise.all([
      supabase.from('demandas_avulsas').select('*').eq('id', d.id).single(),
      supabase.from('demanda_avulsa_anexos').select('*').eq('demanda_id', d.id).order('criado_em', { ascending: false }),
    ]);
    setErroLeitura(e1 || e2 ? ((e1 || e2) as { message: string }).message : '');
    if (dem) setD(dem);
    if (!e2) setAnexos(anx || []);
  }, [d.id]);

  useEffect(() => { reload(); }, [reload]);

  // Mantém o vínculo local em sincronia sempre que `d` for recarregado
  // (ex.: após salvarEdicao/reload), sem depender de o usuário reabrir o modal.
  useEffect(() => {
    setVinculos(vinculosDaDemanda(d));
  }, [d.vinculo_tipo, d.vinculo_id, d.vinculo_descricao, JSON.stringify(d.vinculos || [])]);
  useEffect(() => { if (!editando) setItensEdit((d.itens || []).length ? d.itens : [itemVazio()]); }, [editando, JSON.stringify(d.itens || [])]);

  // ── Cancelar (quem abriu a demanda) ───────────────────────────────────────
  // ── Compras: vira pedido de compra (Mesa de Cotações, aprovação, OC, valor gasto) ──
  const [pedidoCompra, setPedidoCompra] = useState<PedidoDaDemanda | null>(null);
  useEffect(() => {
    if (!d.pedido_compra_id) { setPedidoCompra(null); return; }
    supabase.from('pcp_pedidos_compra').select('id,numero_pedido,numero_oc,status_compra,valor_compra,fornecedor,data_prevista_recebimento')
      .eq('id', d.pedido_compra_id).maybeSingle().then(async ({ data }) => setPedidoCompra(data ? (await anexarValoresDoPedido(data)).pedido : data));   // V3b: valor da compra vem de `pcp_pedidos_compra_valores`
  }, [d.pedido_compra_id]);
  const gerarPedidoCompra = async () => {
    const itens = d.itens || [];
    if (!itens.length && !String(d.descricao || '').trim()) { alert('Informe os itens (ou a descrição) antes de gerar o pedido de compra.'); return; }
    if (!await confirmar('Gerar o pedido de compra desta demanda? Cotações, aprovação e o valor gasto passam a ser feitos no pedido, em Compras.')) return;
    setSalvando(true);
    const agora = new Date().toISOString();
    const v0 = vinculosDaDemanda(d)[0];
    const { data: novo, error } = await supabase.from('pcp_pedidos_compra').insert([{
      numero_pedido: `PC-DA-${Date.now().toString().slice(-7)}`,
      opl: v0?.tipo === 'op' ? String(v0.descricao || '').split(' — ')[0] : null,
      descricao_material: [d.titulo].filter(Boolean).join('\n'),   // 16/11/2026: o nome do pedido não leva os itens (ver NomeDoPedido.ts); a lista segue em `itens`
      quantidade: itens.length === 1 ? Number(itens[0].quantidade) || 1 : 1,
      itens: itensPreenchidos(itens),   // a lista de material vai junto, como em toda solicitação de compra (05/10/2026)
      status_compra: 'Pendente',
      observacoes_compra: [d.descricao && `Motivo: ${d.descricao}`, `Demanda avulsa de Compras: ${d.titulo}`].filter(Boolean).join('\n'),
      centro_custo_id: d.centro_custo_id || null, centro_custo: d.centro_custo || null,
      vinculo_tipo: v0?.tipo || null, vinculo_id: v0?.id || null, vinculo_descricao: v0?.descricao || null,
      data_criacao: agora,
      // quem pediu recebe os avisos do andamento (aprovação, reprocesso, descarte)
      criado_por: d.criado_por || currentUser?.email || null, criado_por_nome: d.criado_por_nome || currentUser?.nome || null,
      criado_por_setor: 'Demanda avulsa',
    }]).select('id,numero_pedido').single();
    if (error) { setSalvando(false); alert('Não foi possível gerar o pedido: ' + error.message); return; }
    const info = [...(d.informacoes || []), { texto: `Pedido de compra ${novo.numero_pedido} gerado — cotações e valor seguem em Compras.`, usuario: currentUser?.nome || '', data: agora }];
    const ligou = await gravarDemanda({
      pedido_compra_id: novo.id, informacoes: info, atualizado_em: agora,
      // pausa e horas úteis (16/10/2026): gerar o pedido marca o início, mas só abre o relógio dentro do expediente (a hora extra não nasce sem a pessoa decidir)
      ...(d.status === 'Pendente' ? { status: 'Em Andamento', data_inicio: agora, trechos: dentroDoExpediente(new Date(agora)) ? abrirTrecho({ trechos: Array.isArray(d.trechos) ? d.trechos : [] }, new Date(agora), currentUser?.nome || '') : (Array.isArray(d.trechos) ? d.trechos : []) } : {}),   // 22/10/2026: reaberta como Pendente mantém o tempo de antes
    }, `ligar a demanda ao pedido ${novo.numero_pedido} (o pedido foi criado em Compras, mas a demanda NÃO ficou ligada a ele; não gere outro pedido)`);
    setSalvando(false);
    if (!ligou) return;
    await reload(); onRefresh();
  };

  // ── Admin: reabrir demanda concluída/cancelada por engano ──
  const ehAdmin = currentUser?.perfil === 'Admin';
  // quem pode mexer nos envolvidos e nas descrições dos anexos: Admin, quem criou a demanda, o responsável ou um envolvido
  const meuEmail = String(currentUser?.email || '').trim().toLowerCase();
  const podeMexerNaDemanda = ehAdmin || (!!meuEmail && String(d.criado_por || '').trim().toLowerCase() === meuEmail)
    || ehEu(currentUser, d, 'criado_por_nome') || ehEu(currentUser, d, 'responsavel_nome')
    || (Array.isArray(d.membros) && (d.membros as Participante[]).some(m => String(m?.email || '').trim().toLowerCase() === meuEmail));
  const [mostrarReabrir, setMostrarReabrir] = useState(false);
  const [reabrirForm, setReabrirForm] = useState({ status: 'Pendente', motivo: '' });
  const reabrirDemanda = async () => {
    if (!reabrirForm.motivo.trim()) { alert('Informe o motivo da reabertura.'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const info = [...(d.informacoes || []), { tipo: 'reabertura', usuario: currentUser?.nome || '', data: agora,
      texto: `Reaberta (${d.status} → ${reabrirForm.status}) — Motivo: ${reabrirForm.motivo.trim()}` }];
    const juntas = await juntarInformacoes(info);
    if (!juntas) { setSalvando(false); return; }
    const { error } = await supabase.from('demandas_avulsas').update({
      status: reabrirForm.status, data_fim: null,
      // pausa e horas úteis: reaberta guarda o que foi trabalhado (decidido com o usuário em 22/10/2026; antes, como Pendente, o tempo zerava) e fica PAUSADA até alguém retomar; como Pendente o início volta a ficar em branco,
      // mas o tempo de antes segue na lista de trechos e soma com o da próxima vez que for iniciada
      trechos: fecharTrecho(d, new Date(d.data_fim || d.cancelada_em || agora)),
      ...(reabrirForm.status === 'Pendente' ? { data_inicio: null } : {}),
      cancelada_em: null, cancelada_por: null, motivo_cancelamento: null,
      informacoes: (juntas as never), atualizado_em: agora,
    }).eq('id', d.id);
    setSalvando(false);
    if (error) { alert('Não foi possível reabrir: ' + error.message); return; }
    setMostrarReabrir(false); setReabrirForm({ status: 'Pendente', motivo: '' });
    await reload(); onRefresh();
  };

  const cancelarDemanda = async () => {
    if (!motivoCancelar.trim()) { alert('Informe o motivo do cancelamento.'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const infoAtual = [...(d.informacoes || []), {
      tipo: 'cancelamento', usuario: currentUser?.nome || '', data: agora,
      texto: `Demanda cancelada — Motivo: ${motivoCancelar.trim()}`,
    }];
    const juntas = await juntarInformacoes(infoAtual);
    if (!juntas) { setSalvando(false); return; }
    const { error } = await supabase.from('demandas_avulsas').update({
      status: 'Cancelada', cancelada_em: agora, cancelada_por: currentUser?.nome || currentUser?.email || null,
      motivo_cancelamento: motivoCancelar.trim(), informacoes: (juntas as never), atualizado_em: agora,
      ...(d.data_inicio && !temEtapas ? { trechos: fecharTrecho(d, new Date(agora)) } : {}),   // pausa e horas úteis (16/10/2026): cancelar para o relógio
    }).eq('id', d.id);
    setSalvando(false);
    if (error) { alert('Não foi possível cancelar: ' + error.message); return; }
    if (d.responsavel_nome && !ehEu(currentUser, d, 'responsavel_nome')) {
    }
    setMostrarCancelar(false); setMotivoCancelar('');
    await reload(); onRefresh();
  };

  // ── Salvar edição básica ─────────────────────────────────────────────────
  const salvarEdicao = async () => {
    // 7.x (16/10/2026): título vazio era gravado (a demanda ficava sem nome na lista) e a gravação recusada fechava a edição como se tivesse salvo (e ainda avisava as @menções)
    if (!String(editForm.titulo || '').trim()) { alert('Informe o título!'); return; }
    setSalvando(true);
    const salvou = await gravarDemanda({
      ...editForm,
      ...camposDosVinculos(vinculos),
      itens: itensPreenchidos(itensEdit),
      atualizado_em: new Date().toISOString(),
    }, 'salvar as alterações');
    if (!salvou) { setSalvando(false); return; }
    for (const [campo, texto] of [['descricao', editForm.descricao], ['observacoes', editForm.observacoes]]) {
      if (texto?.trim()) {
        await salvarMencoes({
          texto,
          mencionanteId:     String(currentUser?.id || currentUser?.email || ''),
          mencionanteNome:   currentUser?.nome || '',
          contexto:          'demanda_avulsa',
          contextoId:        String(d.id),
          contextoDescricao: d.titulo || 'Demanda Avulsa',
          campo,
          abaDestino:        (d.setor || 'engenharia').toLowerCase(),
        });
      }
    }
    setEditando(false);
    await reload();
    setSalvando(false);
    onRefresh();
  };

  // ── Designar responsável (somente demandas simples) ──────────────────────
  const salvarDesignar = async () => {
    if (!designarForm.responsavel_nome.trim()) { alert('Informe o responsável!'); return; }
    if (!designarForm.prazo) { alert('Informe o prazo!'); return; }
    setSalvando(true);
    const designou = await gravarDemanda({
      responsavel_nome: designarForm.responsavel_nome,
      responsavel_email: designarForm.responsavel_email,
      prazo: dateToISO(designarForm.prazo),
      atualizado_em: new Date().toISOString(),
    }, 'designar o responsável');
    if (!designou) { setSalvando(false); return; }
    setMostrarDesignar(false);
    await reload();
    setSalvando(false);
    onRefresh();
  };

  // ── Reprogramar prazo ────────────────────────────────────────────────────
  const salvarReprogramar = async () => {
    if (!reprogramarForm.nova_data) { alert('Informe a nova data!'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const entrada = {
      tipo: 'reprogramacao',
      prazo_anterior: d.prazo,
      novo_prazo: dateToISO(reprogramarForm.nova_data),
      motivo: reprogramarForm.motivo || '',
      usuario: currentUser?.nome || '',
      data: agora,
      texto: `Prazo reprogramado de ${fmtDate(d.prazo)} → ${fmtDate(reprogramarForm.nova_data)}${reprogramarForm.motivo ? ` — Motivo: ${reprogramarForm.motivo}` : ''}`,
    };
    const infoAtual = [...(d.informacoes || []), entrada];
    const reprogramou = await gravarDemanda({
      prazo: dateToISO(reprogramarForm.nova_data),
      informacoes: infoAtual,
      atualizado_em: agora,
    }, 'reprogramar o prazo');
    if (!reprogramou) { setSalvando(false); return; }
    setReprogramarForm({ nova_data: '', motivo: '' });
    setMostrarReprogramar(false);
    await reload();
    setSalvando(false);
    onRefresh();
  };

  // ── Ações da demanda simples ─────────────────────────────────────────────
  const iniciar = async () => {
    const ag = new Date();
    if (!await confirmarAbertura('Marcar início da execução agora?', 'iniciar a execução', ag)) return;
    const agora = ag.toISOString();
    // pausa e horas úteis (16/10/2026): iniciar abre o primeiro trecho; fora do expediente conta como hora extra e fica no histórico
    if (!await gravarDemanda({
      status: 'Em Andamento', data_inicio: agora, atualizado_em: agora, trechos: abrirTrecho({ trechos: Array.isArray(d.trechos) ? d.trechos : [] }, ag, currentUser?.nome || ''),   // 22/10/2026: reaberta como Pendente mantém o tempo de antes
      ...(dentroDoExpediente(ag) ? {} : { informacoes: [...(d.informacoes || []), entradaDoRelogio('inicio', currentUser?.nome || '', ag)] }),
    }, 'marcar o início da execução')) return;
    await reload(); onRefresh();
  };
  // Pausar e retomar a demanda simples (16/10/2026): lê a demanda AGORA antes de gravar (duas pessoas não apagam o registro uma da outra) e só grava se o estado ainda for o que a tela mostrava
  const mudarRelogio = async (tipo: 'pausa' | 'retomada') => {
    const ag = new Date();
    const verbo = tipo === 'pausa' ? 'pausar' : 'retomar';
    if (tipo === 'retomada' && !await confirmarAbertura('Retomar a execução agora?', 'retomar a execução', ag)) return;
    setSalvando(true);
    const { data: fresca, error: erroLer } = await supabase.from('demandas_avulsas').select('trechos,data_inicio,data_fim,status,informacoes').eq('id', d.id).maybeSingle();
    if (erroLer || !fresca) { setSalvando(false); alert(`Não foi possível ${verbo} a execução: ${erroLer?.message || 'a demanda não foi encontrada'}. Nada foi alterado.`); return; }
    if (fresca.status !== 'Em Andamento') { setSalvando(false); alert(`Não foi possível ${verbo} a execução: a demanda não está mais em andamento. Atualize a tela.`); await reload(); return; }
    const rodando = situacaoDoRelogio(fresca, ag) === 'rodando';
    if ((tipo === 'pausa') === rodando) {
      const gravou = await gravarDemanda({
        trechos: tipo === 'pausa' ? fecharTrecho(fresca, ag) : abrirTrecho(fresca, ag, currentUser?.nome || ''),
        ...(tipo === 'retomada' && !fresca.data_inicio ? { data_inicio: ag.toISOString() } : {}),
        informacoes: [...(fresca.informacoes || []), entradaDoRelogio(tipo, currentUser?.nome || '', ag)], atualizado_em: ag.toISOString(),
      }, `${verbo} a execução`);
      if (!gravou) { setSalvando(false); return; }
    }   // se outra pessoa já tinha pausado (ou retomado), a tela só se atualiza
    setSalvando(false);
    await reload(); onRefresh();
  };
  const concluir = async () => {
    const vaiPintar = ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d);
    // T5 (23/11/2026): a pintura deixou de ir para o Compras e vira um serviço de terceiros, avisando a Adaptação
    if (!await confirmar(`Concluir a demanda "${d.titulo}"? Ela sai da lista de ativas.${
      vaiPintar ? '\n\nComo esta peça tem pintura, será aberto o pedido de pintura em Serviços de terceiros (a Adaptação é avisada).' : ''}`)) return;
    const agora = new Date().toISOString();
    // 7.x (16/10/2026): conclusão recusada não abre o pedido de pintura (a peça ainda não estava concluída) nem diz "demanda concluída"
    // pausa e horas úteis (16/10/2026): concluir fecha o trecho aberto (se estava pausada, o tempo já estava fechado)
    const { data: fresca, error: erroLer } = await supabase.from('demandas_avulsas').select('trechos,data_inicio,data_fim').eq('id', d.id).maybeSingle();
    if (erroLer || !fresca) { alert(`Não foi possível ler a demanda antes de concluir: ${erroLer?.message || 'demanda não encontrada'}. Nada foi alterado.`); return; }
    if (!await gravarDemanda({ status: 'Concluída', data_fim: agora, atualizado_em: agora, ...(fresca.data_inicio ? { trechos: fecharTrecho(fresca, new Date(agora)) } : {}) }, 'concluir a demanda')) return;
    await resolverMencoesDaDemanda();
    if (vaiPintar) {
      const r = await abrirPedidoPintura(d, currentUser);
      if (r?.erro) alert('Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') + '. Abra a demanda e use "Pedir a pintura agora".');
      else if (r?.aviso) alert(r.aviso);
    }
    await reload(); onRefresh();
  };

  // ── Atualizar etapa individual ───────────────────────────────────────────
  // 7.x (16/10/2026): a demanda é lida de novo ANTES de gravar (duas pessoas agindo em etapas diferentes apagavam o trabalho uma da outra: cada uma regravava a lista inteira a partir do
  // que tinha na tela) e a gravação recusada avisa e devolve false — nada depois dela (pedido de pintura, limpar o formulário) acontece. `patch` pode ser uma função da etapa já lida.
  const updateEtapa = async (idx: number, patch: MudancaDaEtapa, opcoes?: { informacao?: unknown }): Promise<boolean> => {
    const { data: fresca, error: erroLer } = await supabase.from('demandas_avulsas').select('etapas,status,data_inicio,informacoes').eq('id', d.id).maybeSingle();
    if (erroLer || !fresca) { alert('Não foi possível ler a demanda antes de gravar a etapa: ' + (erroLer?.message || 'demanda não encontrada') + '. Nada foi alterado.'); return false; }
    const etapas = [...(fresca.etapas || [])];
    if (!etapas[idx]) { alert('Não foi possível gravar: esta etapa não existe mais. Atualize a tela e confira.'); return false; }
    etapas[idx] = { ...etapas[idx], ...(typeof patch === 'function' ? patch(etapas[idx]) : patch) };
    // Recalcula status geral
    const novoStatus = calcStatusEtapas(etapas);
    const agora = new Date().toISOString();
    const upd: DemandaAvulsaUpd = { etapas, atualizado_em: agora };
    // pausa e horas úteis (16/10/2026): pausar, retomar e iniciar fora do expediente ficam no histórico geral da demanda, com quem fez e quando
    if (opcoes?.informacao) upd.informacoes = [...(fresca.informacoes || []), opcoes.informacao];
    if (novoStatus !== fresca.status) {
      upd.status = novoStatus;
      if (novoStatus === 'Em Andamento' && !fresca.data_inicio) upd.data_inicio = agora;
      if (novoStatus === 'Concluída') upd.data_fim = agora;
    }
    if (!await gravarDemanda(upd, 'gravar a etapa')) return false;
    if (upd.status === 'Concluída') await resolverMencoesDaDemanda();   // a última etapa concluída conclui a demanda
    if (upd.status === 'Concluída' && ehSerralheria(d.setor) && d.pintura && !pinturaJaPedida(d)) {
      const r = await abrirPedidoPintura(d, currentUser);
      if (r?.erro) alert('Demanda concluída, mas não foi possível abrir o pedido de pintura: ' + String(r.erro).replace(/[.s]+$/, '') + '. Abra a demanda e use "Pedir a pintura agora".');
      else if (r?.aviso) alert(r.aviso);
    }
    await reload(); onRefresh();
    return true;
  };

  // ── Nova informação ──────────────────────────────────────────────────────
  const adicionarInfo = async () => {
    if (!novaInfo.trim()) return;
    setSalvando(true);
    const lista = [...(d.informacoes || []), { texto: novaInfo, usuario: currentUser?.nome, data: new Date().toISOString() }];
    // 7.x (16/10/2026): informação recusada fica na caixa e as @menções NÃO saem (avisavam alguém de uma informação que não foi gravada)
    if (!await gravarDemanda({ informacoes: lista, atualizado_em: new Date().toISOString() }, 'registrar a informação')) { setSalvando(false); return; }
    await salvarMencoes({
      texto:             novaInfo,
      mencionanteId:     String(currentUser?.id || currentUser?.email || ''),
      mencionanteNome:   currentUser?.nome || '',
      contexto:          'demanda_avulsa',
      contextoId:        String(d.id),
      contextoDescricao: d.titulo || 'Demanda Avulsa',
      campo:             'informacao_geral',
      abaDestino:        (d.setor || 'engenharia').toLowerCase(),
    });
    setNovaInfo('');
    await reload();
    setSalvando(false);
  };

  // ── Upload de arquivo ────────────────────────────────────────────────────
  const uploadFiles = async (files: FileList) => {
    setSalvando(true);
    const falhas: string[] = [];
    // a lista de arquivos some quando o campo é limpo: copia antes
    const lista = Array.from(files);
    for (const f of lista) {
      const r = await uploadAnexo(f, d.id);
      if (!r.url) { falhas.push(f.name + ' (' + r.erro + ')'); continue; }
      const { error: erroIns } = await supabase.from('demanda_avulsa_anexos').insert([{
        demanda_id: d.id, nome: f.name, url: r.url,
        tipo: f.type.startsWith('image/') ? 'foto' : 'documento',
        criado_por: currentUser?.nome,
      }]);
      if (erroIns) falhas.push(f.name + ' (enviado, mas não registrado na demanda: ' + erroIns.message + ')');
    }
    if (fileRef.current) fileRef.current.value = '';
    await reload();
    setSalvando(false);
    if (falhas.length) alert('Não foi possível anexar estes arquivos:\n\n' + falhas.join('\n'));   // "não foi possível" deixa o aviso vermelho, que só fecha quando a pessoa fecha (Feedback.tsx)
  };

  const excluirAnexo = async (id: string) => {
    if (!await confirmar('Remover este arquivo?')) return;
    const { error } = await supabase.from('demanda_avulsa_anexos').delete().eq('id', id);
    if (error) { alert('Não foi possível remover o arquivo: ' + error.message); return; }   // 7.x (16/10/2026): antes seguia como se tivesse removido
    await reload();
  };

  const alerta = alertClass(d.prazo, d.status);

  // Progresso de etapas
  const etapas: EtapaDaDemanda[] = d.etapas || [];
  const informacoes: InformacaoDaDemanda[] = d.informacoes || [];
  const etapasConcluidas = etapas.filter(e => e.status === 'Concluída').length;
  const pct = etapas.length > 0 ? Math.round((etapasConcluidas / etapas.length) * 100) : 0;

  // pausa e horas úteis (16/10/2026): em que pé está o relógio da demanda simples e quanto já se trabalhou (a composta soma o tempo das etapas)
  const sitRelogio = !temEtapas && d.status === 'Em Andamento' ? situacaoDoRelogio(d, agora) : 'parada';   // demanda cancelada ou concluída não tem relógio
  const tempoDemanda = temEtapas ? tempoDaDemandaComEtapas(d, etapas, agora) : tempoEmTexto(d, agora);   // com etapas: do início ao fim em horas úteis (decidido em 22/10/2026)
  const tempoSomaEtapas = temEtapas ? tempoDasEtapas(etapas, agora) : null;

  // quem abre um formulário pelo rodapé o vê, mesmo com a janela rolada
  const formularios = [mostrarReabrir && 'reabrir', mostrarCancelar && 'cancelar', mostrarDesignar && !temEtapas && 'designar', mostrarReprogramar && 'reprogramar', editando && 'editar'].filter(Boolean).join();
  const caixaDosFormularios = useRef<HTMLDivElement>(null);
  const formulariosAntes = useRef('');
  useEffect(() => {
    const antes = formulariosAntes.current.split(','), agora = formularios.split(',');
    formulariosAntes.current = formularios;
    const aberto = agora.findIndex(f => f && !antes.includes(f));   // fechar um com outro aberto não rola nada
    if (aberto >= 0) caixaDosFormularios.current?.children[aberto]?.scrollIntoView({ block: 'start' });
  }, [formularios]);

  const comprador = ehComprador(currentUser, d);
  const podeGerarPedido = camposSetor.valorItens && !d.pedido_compra_id && comprador && !ENCERRADA(d.status);
  const acoes = (
    <>
      {!temEtapas && d.status === 'Pendente' && <Botao variante="primario" icone={mdiPlay} onClick={iniciar}>Iniciar Execução</Botao>}
      {!temEtapas && d.status === 'Em Andamento' && (sitRelogio === 'rodando'
        ? <Botao icone={mdiPause} onClick={() => mudarRelogio('pausa')} disabled={salvando}>Pausar</Botao>
        : <Botao variante="primario" icone={mdiPlay} onClick={() => mudarRelogio('retomada')} disabled={salvando}>Retomar</Botao>)}
      {!temEtapas && d.status === 'Em Andamento' && <Botao variante={sitRelogio === 'rodando' ? 'primario' : 'secundario'} icone={mdiCheck} onClick={concluir}>Concluir</Botao>}
      {podeGerarPedido && (
        <Botao icone={mdiCartOutline} onClick={gerarPedidoCompra} disabled={salvando}
          title="Leva esta demanda para o fluxo de compra: Mesa de Cotações (com desconto), aprovação, OC e valor gasto">Gerar pedido de compra</Botao>
      )}
      {!temEtapas && d.status !== 'Cancelada' && (
        <Botao icone={mdiAccountOutline} aria-expanded={mostrarDesignar} onClick={() => setMostrarDesignar(v => !v)}>{d.responsavel_nome ? 'Reatribuir' : 'Designar'}</Botao>
      )}
      {!ENCERRADA(d.status) && (
        <Botao icone={mdiCalendarEdit} aria-expanded={mostrarReprogramar} onClick={() => { setMostrarReprogramar(v => !v); setMostrarDesignar(false); setEditando(false); }}>Reprogramar</Botao>
      )}
      {d.status !== 'Cancelada' && (
        <Botao icone={mdiPencilOutline} aria-expanded={editando} onClick={() => { setEditando(v => !v); setMostrarDesignar(false); setMostrarReprogramar(false); }}>Editar</Botao>
      )}
      {ehAdmin && ENCERRADA(d.status) && (
        <Botao icone={mdiRestore} aria-expanded={mostrarReabrir} title="Admin: volta a demanda concluída ou cancelada por engano" onClick={() => setMostrarReabrir(v => !v)}>Reabrir</Botao>
      )}
      {podeCancelar(d, currentUser) && (
        <Botao variante="perigo-sec" icone={mdiCancel} className="acn-dem-cancelar" aria-expanded={mostrarCancelar}
          onClick={() => { setMostrarCancelar(v => !v); setEditando(false); setMostrarDesignar(false); setMostrarReprogramar(false); }}>Cancelar demanda</Botao>
      )}
    </>
  );
  const temAcoes = d.status !== 'Cancelada' || ehAdmin;   // da cancelada só o Admin faz algo (reabrir)

  const lado = (
    <>
      {!editando && (
        <CartaoVn titulo="Dados">
          {(!temEtapas || d.prazo) && <LinhaVn nome="Prazo" tom={alerta === 'vencida' ? 'ruim' : undefined}>{fmtDate(d.prazo)}</LinhaVn>}
          <LinhaVn nome="Prioridade">{d.prioridade}</LinhaVn>
          <LinhaVn nome="Início da execução">{fmtDT(d.data_inicio)}</LinhaVn>
          <LinhaVn nome="Conclusão">{fmtDT(d.data_fim)}</LinhaVn>
          {d.data_inicio && <LinhaVn nome={temEtapas ? 'Do início ao fim (horas úteis)' : d.data_fim ? 'Tempo trabalhado (horas úteis)' : 'Trabalhado até agora (horas úteis)'}>{tempoDemanda.uteis}</LinhaVn>}
          {d.data_inicio && tempoDemanda.extras && <LinhaVn nome="Hora extra">{tempoDemanda.extras}</LinhaVn>}
          <LinhaVn nome="Criado por">{d.criado_por_nome} · {fmtDT(d.criado_em)}</LinhaVn>
        </CartaoVn>
      )}
      {camposSetor.centroCusto && (
        <CartaoVn titulo="Centro de custo">
          {editando || (!d.centro_custo && comprador && !ENCERRADA(d.status))
            ? <CentroCustoSelect value={d.centro_custo_id} onChange={gravarCentroCusto} semEstilo className="acn-input acn-dem-cheio" />
            : <span>{d.centro_custo || 'não informado'}</span>}
          {!d.centro_custo && !editando && !comprador && <p className="acn-ajuda">O comprador pode completar.</p>}
        </CartaoVn>
      )}
      <GrupoDaDemanda demanda={d} />
      <MembrosDaDemanda demanda={d} currentUser={currentUser} podeEditar={!ENCERRADA(d.status) && podeMexerNaDemanda} onSaved={() => { reload(); onRefresh(); }} />
      {/* Vínculos (várias OPs, lote, outros processos): a formação de preço tem o cartão próprio */}
      {!editando && vinculos.some(v => v.tipo !== 'formacao') && <CartaoVn titulo="Vínculos"><VinculosView vinculos={vinculos.filter(v => v.tipo !== 'formacao')} /></CartaoVn>}
      {/* Formação de preço: vincula e tira direto no detalhe, sem o Editar (pedido do usuário em 16/10/2026) */}
      {!editando && <FormacaoDaDemanda demanda={d} currentUser={currentUser} podeMexer={d.status !== 'Cancelada'} onMudou={async () => { await reload(); onRefresh(); }} />}
      {/* Veículo da frota (04/11/2026): a demanda que prende o carro reserva ele aqui; aparece na Agenda das Viagens */}
      {!editando && <VeiculoDaDemanda demanda={d} currentUser={currentUser} podeMexer={!ENCERRADA(d.status)} />}
      {anexos.length > 0 && (
        <CartaoVn titulo={`Arquivos (${anexos.length})`}>
          <GrupoDeArquivos zip="Arquivos da demanda">
            <div className="acn-dem-arqs">
              {anexos.map(a => (
                <div className="acn-dem-arq" key={a.id}>
                  <Icone path={a.tipo === 'foto' ? mdiImageOutline : mdiFileDocumentOutline} size={18} />
                  <LinkDeArquivo nome={a.nome || undefined} cheio valor={a.url}>{a.nome}</LinkDeArquivo>
                  <Botao pequeno variante="discreto" icone={mdiClose} aria-label={`Excluir o arquivo ${a.nome || ''}`} title="Excluir o arquivo" onClick={() => excluirAnexo(a.id)} />
                  <small>{a.criado_por}</small>
                  <DescricaoDoAnexo anexo={a} pode={podeMexerNaDemanda || a.criado_por === currentUser?.nome} onSaved={reload} />
                </div>
              ))}
            </div>
          </GrupoDeArquivos>
        </CartaoVn>
      )}
    </>
  );

  return (
    <JanelaVn classeFundo="acn-dem-ov" className="acn-dem-jan" titulo={d.titulo} onFechar={onClose} lado={lado} rodape={temAcoes ? acoes : undefined}
      selos={<>
        <SeloDaSituacao status={d.status} />
        {(sitRelogio === 'pausada' || sitRelogio === 'pausada-auto') && <SeloPausada sozinha={sitRelogio === 'pausada-auto'} />}
        <SeloDaPrioridade prioridade={d.prioridade} />
      </>}
      sub={<>{d.setor}{temEtapas ? ` · ${etapasConcluidas}/${etapas.length} etapas concluídas` : d.responsavel_nome ? ` · ${d.responsavel_nome}` : ' · sem responsável'}</>}
      acoes={<Botao icone={mdiLinkVariant} aria-label="Copiar o link desta demanda" title="Copiar o link desta demanda para colar numa mensagem ou e-mail" onClick={() => copiarLinkDaDemandaComAviso(d.id)} />}>

      {erroLeitura && <FaixaVn tom="ruim" titulo="Não foi possível atualizar esta demanda">O que aparece pode estar desatualizado: feche e abra de novo. ({erroLeitura})</FaixaVn>}
      {d.status === 'Cancelada' && <FaixaVn tom="info" icone={mdiCancel} titulo={`Cancelada por ${d.cancelada_por || '—'} em ${fmtDT(d.cancelada_em)}`}>{d.motivo_cancelamento}</FaixaVn>}
      {alerta && <FaixaVn tom={alerta === 'vencida' ? 'ruim' : 'atencao'} titulo={alerta === 'vencida' ? 'Demanda vencida' : textoDosDias(d.prazo)}>Prazo: {fmtDate(d.prazo)}</FaixaVn>}
      {!temEtapas && d.status === 'Em Andamento' && <FaixaDoRelogio item={d} agora={agora} />}

      {formularios && (
        <div ref={caixaDosFormularios} className="acn-dem-forms">
          {mostrarReabrir && (
            <CartaoVn titulo={`Reabrir a demanda (${d.status})`} className="acn-dem-form">
              <div className="acn-dem-campos">
                <Campo nome="Voltar para">
                  <select className="acn-input" value={reabrirForm.status} onChange={e => setReabrirForm(f => ({ ...f, status: e.target.value }))}>
                    <option value="Pendente">Voltar para Pendente</option>
                    <option value="Em Andamento">Voltar para Em Andamento</option>
                  </select>
                </Campo>
                <Campo nome="Motivo da reabertura *"><input className="acn-input" value={reabrirForm.motivo} onChange={e => setReabrirForm(f => ({ ...f, motivo: e.target.value }))} placeholder="Motivo (ex.: concluída sem querer)" /></Campo>
              </div>
              <div className="acn-dem-bts">
                <Botao variante="primario" onClick={reabrirDemanda} disabled={salvando}>{salvando ? 'Reabrindo…' : 'Confirmar reabertura'}</Botao>
                <Botao onClick={() => setMostrarReabrir(false)}>Voltar</Botao>
              </div>
            </CartaoVn>
          )}
          {mostrarCancelar && (
            <CartaoVn titulo="Cancelar a demanda" className="acn-dem-form">
              <Campo nome="Motivo do cancelamento *"><input className="acn-input" value={motivoCancelar} onChange={e => setMotivoCancelar(e.target.value)} autoFocus placeholder="Ex.: não é mais necessária, aberta em duplicidade..." /></Campo>
              <div className="acn-dem-bts">
                <Botao variante="perigo" onClick={cancelarDemanda} disabled={salvando}>{salvando ? 'Cancelando…' : 'Confirmar cancelamento'}</Botao>
                <Botao onClick={() => setMostrarCancelar(false)}>Voltar</Botao>
              </div>
            </CartaoVn>
          )}
          {mostrarDesignar && !temEtapas && (
            <CartaoVn titulo="Designar o responsável" className="acn-dem-form">
              <div className="acn-dem-campos">
                <Campo nome="Nome *">
                  <ColaboradorSelect value={designarForm.responsavel_nome} onChange={v => setDesignarForm(f => ({ ...f, responsavel_nome: v }))}
                    incluirUsuariosDaAba={abaDoSetor(initial.setor)} departamentos={departamentosDoSetor(initial.setor)} placeholder="Selecione" />
                </Campo>
                <Campo nome="E-mail"><input className="acn-input" type="email" value={designarForm.responsavel_email} onChange={e => setDesignarForm(f => ({ ...f, responsavel_email: e.target.value }))} /></Campo>
                <Campo nome="Prazo *"><input className="acn-input" type="date" value={designarForm.prazo} onChange={e => setDesignarForm(f => ({ ...f, prazo: e.target.value }))} /></Campo>
              </div>
              <div className="acn-dem-bts">
                <Botao variante="primario" onClick={salvarDesignar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Botao>
                <Botao onClick={() => setMostrarDesignar(false)}>Cancelar</Botao>
              </div>
            </CartaoVn>
          )}
          {mostrarReprogramar && (
            <CartaoVn titulo="Reprogramar o prazo" extra={<span>Prazo atual: {fmtDate(d.prazo)}</span>} className="acn-dem-form">
              <div className="acn-dem-campos">
                <Campo nome="Nova data *"><input className="acn-input" type="date" value={reprogramarForm.nova_data} min={hojeISO()} onChange={e => setReprogramarForm(f => ({ ...f, nova_data: e.target.value }))} /></Campo>
                <Campo nome="Motivo"><input className="acn-input" value={reprogramarForm.motivo} onChange={e => setReprogramarForm(f => ({ ...f, motivo: e.target.value }))} placeholder="Ex: cliente solicitou, aguardando peça..." /></Campo>
              </div>
              <div className="acn-dem-bts">
                <Botao variante="primario" onClick={salvarReprogramar} disabled={salvando}>{salvando ? 'Gravando…' : 'Confirmar'}</Botao>
                <Botao onClick={() => setMostrarReprogramar(false)}>Cancelar</Botao>
              </div>
            </CartaoVn>
          )}
          {editando && (
            <CartaoVn titulo="Editar a demanda" className="acn-dem-form">
              <Campo nome="Título"><input className="acn-input" value={editForm.titulo} onChange={e => setEditForm(f => ({ ...f, titulo: e.target.value }))} /></Campo>
              <Campo nome="Descrição"><MencaoTextarea value={editForm.descricao} onChange={v => setEditForm(f => ({ ...f, descricao: v }))} rows={3} /></Campo>
              <Bloco nome="Prioridade"><Chips rotulo="Prioridade" itens={PRIORIDADES} ativo={editForm.prioridade} onChange={p => setEditForm(f => ({ ...f, prioridade: p }))} /></Bloco>
              <ItensDemandaEditor itens={itensEdit} onChange={setItensEdit} comValor={!!camposSetor.valorItens} comFornecedor={!!camposSetor.valorItens} categoriaPreferida={CATEGORIA_DO_SETOR[d.setor] || ''} />
              <Bloco nome="Vínculos (opcional)"><VinculosEditor vinculos={vinculos} onChange={setVinculos} tipos={TIPOS_PADRAO} /></Bloco>
              <Campo nome="Observações"><MencaoTextarea value={editForm.observacoes} onChange={v => setEditForm(f => ({ ...f, observacoes: v }))} rows={3} /></Campo>
              <div className="acn-dem-bts">
                <Botao variante="primario" onClick={salvarEdicao} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Botao>
                <Botao onClick={() => setEditando(false)}>Cancelar</Botao>
              </div>
            </CartaoVn>
          )}
        </div>
      )}

      {!editando && (d.descricao || d.observacoes) && (
        <CartaoVn>
          {d.descricao && <ParteVn titulo="Descrição"><p className="acn-dem-texto"><Linkify text={d.descricao} /></p></ParteVn>}
          {d.observacoes && <ParteVn titulo="Observações"><p className="acn-dem-texto"><Linkify text={d.observacoes} /></p></ParteVn>}
        </CartaoVn>
      )}

      {/* Pedido de compra gerado desta demanda */}
      {pedidoCompra && (
        <div className="acn-vn-cartao acn-dem-pedido" {...comoBotao(() => { void abrirVinculo({ tipo: 'compra', id: pedidoCompra.id, descricao: pedidoCompra.numero_pedido || '' }); })}>
          <Icone path={mdiCartOutline} size={20} />
          <span><b>{pedidoCompra.numero_pedido}</b>{pedidoCompra.numero_oc && <> · {pedidoCompra.numero_oc}</>}{pedidoCompra.fornecedor && <> · {pedidoCompra.fornecedor}</>}
            {pedidoCompra.valor_compra != null && <> · <b>{Number(pedidoCompra.valor_compra).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</b></>}</span>
          <SeloVn>{pedidoCompra.status_compra}</SeloVn>
          <em>Abrir em Compras</em>
        </div>
      )}

      {/* Pagamento a terceiro (05/11/2026): só a demanda antiga do Financeiro; corrige na hora, com o rastro no Histórico */}
      {!editando && camposSetor.pagamento && (
        <PagamentoDaDemanda demanda={d} currentUser={currentUser} podeMexer={!ENCERRADA(d.status)} onMudou={async () => { await reload(); onRefresh(); }} />
      )}
      {/* Pintura pedida (Serralheria): quem abriu definiu, aqui é leitura */}
      {!editando && camposSetor.pintura && d.pintura && (
        <>
          <PinturaCampos valor={d} onChange={() => {}} somenteLeitura />
          <PinturaPedirAgora d={d} currentUser={currentUser} aoFeito={async () => { await reload(); onRefresh(); }} />
        </>
      )}
      {!editando && (
        <ItensDemandaView itens={d.itens || []} mostrarValor={!!camposSetor.valorItens}
          onSalvarValores={camposSetor.valorItens && comprador && !ENCERRADA(d.status) ? async (novos) => {
            const { error } = await supabase.from('demandas_avulsas')
              .update({ itens: novos, atualizado_em: new Date().toISOString() }).eq('id', d.id);
            if (error) { alert('Não foi possível salvar os valores: ' + error.message); return; }
            await reload(); onRefresh();
          } : undefined} />
      )}

      {temEtapas && !editando && (
        <ParteVn titulo={`Etapas · ${etapasConcluidas} de ${etapas.length} concluídas`}
          extra={<span>{tempoSomaEtapas && tempoSomaEtapas.totalMs > 0 ? `${tempoSomaEtapas.uteis} trabalhadas nas etapas${tempoSomaEtapas.extras ? ` + ${tempoSomaEtapas.extras} de hora extra` : ''} · ` : ''}{pct}%</span>}>
          <Progresso pct={pct} />
          {etapas.map((e, i) => <EtapaCard key={i} etapa={e} idx={i} total={etapas.length} onUpdate={updateEtapa} currentUser={currentUser} demandaId={d.id} agora={agora} />)}
        </ParteVn>
      )}

      <CartaoVn titulo="Nova informação" className="acn-dem-nota">
        <MencaoTextarea value={novaInfo} onChange={setNovaInfo} rows={3} ariaLabel="Nova informação" placeholder="Atualização geral, ocorrência, decisão... use @Nome para mencionar" />
        <div className="acn-dem-bts">
          <Botao variante="primario" onClick={adicionarInfo} disabled={salvando || !novaInfo.trim()}>{salvando ? 'Gravando…' : 'Adicionar'}</Botao>
          <label className="acn-b acn-b-secundario acn-dem-anexar">
            <Icone path={mdiPaperclip} size={16} />Anexar arquivo
            <input type="file" multiple ref={fileRef} onChange={e => { if (e.target.files?.length) uploadFiles(e.target.files); }} />
          </label>
        </div>
      </CartaoVn>

      {informacoes.length > 0 && (
        <ParteVn titulo={`Histórico (${informacoes.length})`}>
          <ul className="acn-dem-hist">
            {[...informacoes].reverse().map((info, i) => (
              <li key={i} data-tipo={info.tipo}>
                <Icone path={info.tipo === 'reprogramacao' ? mdiCalendarEdit : mdiMessageTextOutline} size={16} />
                <div><small>{info.tipo === 'reprogramacao' && <b>Reprogramação · </b>}{info.usuario} · {fmtDT(info.data)}</small><p>{info.texto}</p></div>
              </li>
            ))}
          </ul>
        </ParteVn>
      )}
    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL NOVA DEMANDA (com suporte a múltiplas etapas)
// ─────────────────────────────────────────────────────────────────────────────
const etapaVazia = (num: number): EtapaDaDemanda => ({
  num,
  responsavel_nome: '',
  responsavel_email: '',
  prazo: '',
  obs_criacao: '',
  obs_execucao: [],
  status: 'Pendente',
  data_inicio: null,
  data_fim: null,
  // Vínculo opcional dessa etapa específica a um processo (OP/OS/PV/Compra/OFI)
  // — independente do vínculo (também opcional) da demanda como um todo.
  vinculo_tipo: null,
  vinculo_id: null,
  vinculo_descricao: null,
});

export function NovaDemandaModal({ currentUser, setor, setoresDestino, vinculoInicial, origem, onClose, onSaved }: {
  currentUser: UsuarioLogado;
  setor?: string;
  // Quando presente com mais de 1 opção, mostra um seletor "Setor de Destino"
  // no topo do form — substitui o antigo "Enviar Demanda para Setor" (botões
  // de setor + modal separado) por uma escolha dentro do mesmo formulário rico.
  setoresDestino?: string[];
  // Pré-preenche o vínculo ao abrir — usado pelo botão "+Demanda" por OPL
  // (PCPTab.tsx), que já sabe a qual OP a demanda deve ficar vinculada.
  vinculoInicial?: VinculoValue | null;
  // de onde foi aberta (ex.: 'engenharia'), gravado na demanda
  origem?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({ titulo:'', descricao:'', prioridade:'Média', observacoes:'' });
  const [pintura, setPintura] = useState({ pintura: false, pintura_tipo: '' });
  const [pagamento, setPagamento] = useState(() => pagamentoVazio());   // 05/11/2026: pedido de pagamento a terceiro, só para a demanda do Financeiro
  const [veiculo, setVeiculo] = useState(() => veiculoVazio(currentUser));   // 04/11/2026: a demanda que prende o carro da frota reserva o veículo já na criação
  const [setorAlvo, setSetorAlvo] = useState(setor || setoresDestino?.[0] || '');
  // 08/10/2026 (pedidos do usuário): (1) vários setores = demanda composta, com uma PARTE por setor; (2) colaboradores envolvidos, como no Trello; (3) descrição de cada anexo.
  const [setoresAlvo, setSetoresAlvo] = useState<string[]>([setor || setoresDestino?.[0] || '']);
  const [membros, setMembros] = useState<Participante[]>([]);
  const [descAnexos, setDescAnexos] = useState<Record<string, string>>({});
  const composta = setoresAlvo.length > 1;
  // Compras é uma solicitação de compra com formulário próprio: não se mistura com outros setores
  const alternarSetor = (s: string) => {
    if (s === 'Compras') { setSetoresAlvo(['Compras']); setSetorAlvo('Compras'); return; }
    const base = setoresAlvo.filter(x => x !== 'Compras');
    const novo = base.includes(s) ? base.filter(x => x !== s) : [...base, s];
    if (!novo.length) return;
    setSetoresAlvo(novo); setSetorAlvo(novo[0]);
    if (novo.length > 1) { setQtdEtapas(1); setEtapas(prev => prev.slice(0, 1)); }   // demanda composta: cada setor define o seu responsável; sem etapas internas
  };
  const [qtdEtapas, setQtdEtapas] = useState(1);
  const [etapas, setEtapas] = useState<EtapaDaDemanda[]>([etapaVazia(1)]);
  const [vinculos, setVinculos] = useState<VinculoValue[]>(vinculoInicial ? [vinculoInicial] : []);
  const vinculo = vinculos[0] || null;
  const [itens, setItens] = useState<ItemDemanda[]>([itemVazio()]);
  // Compras: a solicitação é a mesma de todo o sistema (SolicitacaoCompra.tsx) — mesmo formulário e mesma gravação (05/10/2026)
  const [sc, setSc] = useState(() => solicitacaoCompraVazia({ vinculo: vinculoInicial || null }));
  const centroObrigatorio = useCentroObrigatorio(); // regra "exigir o centro de custo" (Etapa 15c)
  const [anexos, setAnexos] = useState<File[]>([]);   // foto, planilha, PDF... enviados junto com a demanda
  const [salvando, setSalvando] = useState(false);
  const [centroCustoId, setCentroCustoId] = useState<string | null>(null);
  const [centros, setCentros] = useState<CentroDeCusto[]>([]);
  const campos = camposDoSetor(setorAlvo);
  // 05/11/2026: na demanda para vários setores o formulário olhava só o primeiro marcado (`setorAlvo`); com Comercial + Financeiro o quadro do pagamento não aparecia e a parte do Financeiro
  // seria gravada com o pedido vazio. O pagamento vale para QUALQUER setor marcado que o peça, e é validado uma vez só.
  // 02/12/2026: o pedido de pagamento a terceiro saiu da Nova Demanda (decidido com o usuário): nasce só em Serviços de terceiros e vive no quadro "Pagamentos de terceiros" do Financeiro.
  // A demanda antiga que já tem o quadro de pagamento continua mostrando-o no detalhe (`camposSetor.pagamento`); a nova nunca o leva.
  const pedePagamento = false;
  useEffect(() => { if (campos.centroCusto && !centros.length) fetchCentrosCusto().then(setCentros); }, [campos.centroCusto]);
  const nomeCentro = (id: string | null) => {
    const c = centros.find((x) => x.id === id);
    return c ? `${c.codigo} — ${c.nome}` : null;
  };
  const set = (k:string, v:string) => setForm(f=>({...f,[k]:v}));

  // Ajusta array de etapas quando qtd muda
  const mudarQtd = (n: number) => {
    const q = Math.max(1, Math.min(10, n));
    setQtdEtapas(q);
    setEtapas(prev => {
      const novo = [...prev];
      while (novo.length < q) novo.push(etapaVazia(novo.length + 1));
      return novo.slice(0, q);
    });
  };

  const setEtapa = (idx: number, k: string, v: string) => {
    setEtapas(prev => prev.map((e, i) => i === idx ? { ...e, [k]: v } : e));
  };

  const setEtapaVinculo = (idx: number, v: VinculoValue | null) => {
    setEtapas(prev => prev.map((e, i) => i === idx
      ? { ...e, vinculo_tipo: v?.tipo || null, vinculo_id: v?.id || null, vinculo_descricao: v?.descricao || null }
      : e));
  };

  const salvar = async () => {
    if (!setorAlvo) { alert('Selecione o setor de destino!'); return; }
    // Compras não tem mais lista própria de demanda: o pedido entra direto no quadro de Requisições, com cotação e aprovação
    // (decidido em 21/09/2026) — e, desde 05/10/2026, pelo MESMO formulário e pela MESMA gravação de toda solicitação de compra.
    if (setorAlvo === 'Compras') {
      const falta = validarSolicitacaoCompra(sc, centroObrigatorio);
      if (falta) { alert(falta); return; }
      setSalvando(true);
      const r = await enviarSolicitacaoCompra({ valor: sc, currentUser, origemSetor: origem || 'Demanda geral' });
      setSalvando(false);
      if (r.erro) { alert('Não foi possível abrir a requisição de compra: ' + r.erro); return; }
      if (r.errosAnexos?.length) alert('A requisição foi criada, mas houve falha ao enviar alguns anexos:\n\n' + r.errosAnexos.join('\n'));
      alert(`Requisição ${r.numero_pedido} aberta no quadro do Compras.`);
      onSaved(); onClose();
      return;
    }
    if (!form.titulo.trim()) { alert('Informe o título!'); return; }
    { const erroVeiculo = erroDoVeiculoDaDemanda(veiculo); if (erroVeiculo) { alert('Veículo da frota: ' + erroVeiculo); return; } }
    if (pedePagamento) { const erroPagamento = erroDoPagamento(pagamento); if (erroPagamento) { alert('Pagamento a terceiro: ' + erroPagamento + '.'); return; } }
    if (qtdEtapas > 1) {
      for (let i = 0; i < etapas.length; i++) {
        if (!etapas[i].responsavel_nome.trim()) { alert(`Informe o responsável da Etapa ${i+1}!`); return; }
        if (!etapas[i].prazo) { alert(`Informe o prazo da Etapa ${i+1}!`); return; }
      }
    }
    setSalvando(true);
    const agora = new Date().toISOString();
    const emails = await emailsDosResponsaveis(etapas.map(e => e.responsavel_nome));
    const payload: DemandaAvulsaIns = {
      ...form,
      setor: setorAlvo,
      status: 'Pendente',
      informacoes: [],
      itens: itensPreenchidos(itens),
      origem: origem || null,
      etapas: qtdEtapas > 1 ? etapas.map(e => ({
        ...e,
        responsavel_email: e.responsavel_email || emails[e.responsavel_nome] || '',
        prazo: e.prazo ? dateToISO(e.prazo) : null,
      })) : [],
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
      criado_em: agora,
      atualizado_em: agora,
      // Vínculos são opcionais: várias OPs, o lote inteiro ou outros processos
      ...camposDosVinculos(vinculos),
      // campo do setor: Compras aponta o centro de custo
      centro_custo_id: campos.centroCusto ? centroCustoId : null,
      centro_custo: campos.centroCusto ? nomeCentro(centroCustoId) : null,
      // campo do setor: Serralheria diz se a peça vai pintura (e qual)
      pintura: campos.pintura ? !!pintura.pintura : false,
      pintura_tipo: campos.pintura && pintura.pintura ? (pintura.pintura_tipo || '').trim() || null : null,
    };
    // Para demanda simples, deixa campos no nível raiz vazios
    if (qtdEtapas === 1) {
      payload.responsavel_nome = etapas[0].responsavel_nome || null;
      payload.responsavel_email = etapas[0].responsavel_email || emails[etapas[0].responsavel_nome] || null;
      payload.prazo = etapas[0].prazo ? dateToISO(etapas[0].prazo) : null;
    }
    // 08/10/2026: demanda para vários setores = uma PARTE por setor (linha própria em demandas_avulsas), ligadas pelo mesmo grupo_id; uma só = como sempre
    const alvos = composta ? setoresAlvo : [setorAlvo];
    const grupoId = composta ? crypto.randomUUID() : null;
    const criadas: { id: string; setor: string }[] = []; const falhasSetor: string[] = [];
    for (const s of alvos) {
      const cs = camposDoSetor(s);
      const parte: DemandaAvulsaIns = {
        ...payload, setor: s, grupo_id: grupoId, membros,
        centro_custo_id: cs.centroCusto ? centroCustoId : null, centro_custo: cs.centroCusto ? nomeCentro(centroCustoId) : null,
        pintura: cs.pintura ? !!pintura.pintura : false,
        pintura_tipo: cs.pintura && pintura.pintura ? (pintura.pintura_tipo || '').trim() || null : null,
        ...(cs.pagamento && pedePagamento ? { pagamento_terceiro: pagamentoParaGravar(pagamento) } : {}),   // desde 02/12/2026 nenhuma demanda nova leva o pagamento (ver `pedePagamento`)
      };
      if (composta) { parte.etapas = []; parte.responsavel_nome = null; parte.responsavel_email = null; parte.prazo = etapas[0].prazo ? dateToISO(etapas[0].prazo) : null; }
      const { data: n, error: erroParte } = await supabase.from('demandas_avulsas').insert([parte]).select('id,setor').single();
      if (erroParte || !n) falhasSetor.push(s + (erroParte ? ': ' + erroParte.message : '')); else criadas.push(n);
    }
    if (!criadas.length) { setSalvando(false); alert('Não foi possível criar a demanda: ' + falhasSetor.join('; ')); return; }
    if (falhasSetor.length) alert('Estas partes NÃO foram criadas: ' + falhasSetor.join('; ') + '. As demais foram criadas.');
    const nova = criadas[0];
    // a reserva do veículo nasce ligada à demanda criada (na composta, à primeira parte); se não gravar, a demanda fica criada e a pessoa é avisada para reservar pelo quadro da demanda
    if (veiculo.usar) {
      const rv = await gravarReserva({ ...veiculo, demanda_id: nova.id, demanda_titulo: form.titulo.trim() }, currentUser);
      if (rv.erro) alert('A demanda foi criada, mas a reserva do veículo NÃO foi gravada: ' + rv.erro + '\nAbra a demanda e reserve pelo quadro "Veículo da frota".');
    }
    if (anexos.length) {
      const falhas: string[] = [];
      for (const f of anexos) {
        const r = await uploadAnexo(f, nova.id);   // sobe uma vez; cada parte aponta para o mesmo arquivo
        if (!r.url) { falhas.push(f.name + ' (' + r.erro + ')'); continue; }
        for (const c of criadas) {
          const { error: erroIns } = await supabase.from('demanda_avulsa_anexos').insert([{
            demanda_id: c.id, nome: f.name, url: r.url, tipo: f.type.startsWith('image/') ? 'foto' : 'documento', criado_por: currentUser?.nome,
            descricao: (descAnexos[chaveArquivo(f)] || '').trim() || null,
          }]);
          if (erroIns) falhas.push(f.name + ' (não registrado em uma das partes: ' + erroIns.message + ')');
        }
      }
      if (falhas.length) alert('A demanda foi criada, mas houve falha ao enviar estes anexos:\n\n' + falhas.join('\n'));
    }
    if (form.descricao?.trim() && nova?.id) {
      await salvarMencoes({
        texto:             form.descricao,
        mencionanteId:     String(currentUser?.id || currentUser?.email || ''),
        mencionanteNome:   currentUser?.nome || '',
        contexto:          'demanda_avulsa',
        contextoId:        String(nova.id),
        contextoDescricao: form.titulo || 'Demanda Avulsa',
        campo:             'descricao',
        abaDestino:        String(nova.setor || setorAlvo).toLowerCase(),
      });
    }
    // envolvidos: avisa cada um uma vez (a demanda composta tem várias partes, mas o aviso é um só, na primeira)
    if (membros.length) {
      const falhasAviso = await notificarParticipantes({
        novos: membros, autor: currentUser, contexto: 'demanda_avulsa', contextoId: String(nova.id), descricao: form.titulo || 'Demanda',
        abaDestino: String(nova.setor || setorAlvo).toLowerCase(), trecho: `Você foi adicionado como envolvido na demanda "${form.titulo}"`,
      });
      if (falhasAviso.length) alert('A demanda foi criada, mas não consegui avisar: ' + falhasAviso.join('; '));
    }
    // Painel "de despacho" (tem setoresDestino) — avisa o setor destino, mesmo
    // aviso que o sistema antigo ("Enviar Demanda para Setor") já mandava.
    setSalvando(false);
    onSaved();
    onClose();
  };

  const compras = setorAlvo === 'Compras';
  const variasEtapas = qtdEtapas > 1;
  return (
    <JanelaVn classeFundo="acn-dem-nova-ov" className="acn-dem-nova" tamanho="media" titulo={compras ? 'Nova solicitação de compra' : 'Nova Demanda Avulsa'} onFechar={onClose}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>
          {salvando ? 'Salvando...' : compras ? 'Enviar para Compras' : composta ? `Criar para ${setoresAlvo.length} setores` : `Criar${variasEtapas ? ` (${qtdEtapas} etapas)` : ''}`}
        </Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <div className="acn-dem-form">
        {/* Setor de destino: só aparece quando o painel permite despachar para outros setores */}
        {setoresDestino && setoresDestino.length > 1 && (
          <Bloco nome="Setor(es) de destino * — escolha um ou vários">
            <div className="acn-chips" role="group" aria-label="Setores de destino">
              {setoresDestino.map(s => <button key={s} type="button" className={setoresAlvo.includes(s) ? 'on' : ''} aria-pressed={setoresAlvo.includes(s)} onClick={() => alternarSetor(s)}>{s}</button>)}
            </div>
          </Bloco>
        )}
        {composta && (
          <FaixaVn icone={mdiPuzzleOutline} titulo={`Demanda composta para ${setoresAlvo.length} setores (${setoresAlvo.join(', ')})`}>
            Cada setor recebe a SUA parte, com responsável e andamento próprios; quem criou acompanha todas as partes e a demanda só fecha quando todas concluem. O responsável de cada parte é definido por cada setor.
          </FaixaVn>
        )}

        {/* Compras: a solicitação inteira (itens, prioridade, prazo, centro de custo, vínculo, anexos e observações) é o formulário compartilhado */}
        {compras ? <CamposSolicitacaoCompra valor={sc} onChange={setSc} /> : (<>
          <Campo nome="Título *"><input className={'acn-input' + (form.titulo ? '' : ' falta')} value={form.titulo} onChange={e => set('titulo', e.target.value)} autoFocus placeholder="Ex: Revisar BOM do projeto X" /></Campo>
          <Campo nome="Descrição"><MencaoTextarea value={form.descricao} onChange={v => set('descricao', v)} rows={3} /></Campo>
          {campos.pintura && <PinturaCampos valor={pintura} onChange={v => setPintura(p => ({ ...p, ...v }))} />}
          <ItensDemandaEditor itens={itens} onChange={setItens} categoriaPreferida={CATEGORIA_DO_SETOR[setorAlvo] || ''}
            comValor={!!campos.valorItens} comFornecedor={!!campos.valorItens} dica={campos.valorItens ? 'Valor é opcional: se não souber, o comprador completa.' : ''}
            titulo={CATEGORIA_DO_SETOR[setorAlvo] ? 'Modelos e quantidades' : 'Itens (opcional)'} />
          <Bloco nome="Prioridade"><Chips rotulo="Prioridade" itens={PRIORIDADES} ativo={form.prioridade} onChange={p => set('prioridade', p)} /></Bloco>

          {/* Colaboradores envolvidos (como os membros de um card do Trello): aparecem na demanda, são avisados e a veem em "Minhas solicitações" */}
          <ParticipantesPicker value={membros} onChange={setMembros} donoEmail={currentUser?.email} rotulo="Colaboradores envolvidos (opcional — são avisados e veem a demanda)" />
          {pedePagamento && <PagamentoNaNovaDemanda valor={pagamento} onChange={setPagamento} />}
          {/* Veículo da frota (04/11/2026): a demanda que prende o carro reserva ele aqui */}
          <VeiculoNaNovaDemanda valor={veiculo} onChange={setVeiculo} />
          <Bloco nome="Vincular a processos (opcional — várias OPs ou o lote inteiro)"><VinculosEditor vinculos={vinculos} onChange={setVinculos} /></Bloco>
          <Bloco nome="Anexos (opcional)">
            <EscolherAnexos arquivos={anexos} onChange={setAnexos} />
            <DescricoesDosArquivos arquivos={anexos} descricoes={descAnexos} onChange={setDescAnexos} />
          </Bloco>

          {!composta && (
            <Bloco nome="Quantidade de etapas">
              <div className="acn-dem-qtd">
                <Botao icone={mdiMinus} aria-label="Uma etapa a menos" onClick={() => mudarQtd(qtdEtapas - 1)} disabled={qtdEtapas <= 1} />
                <strong>{qtdEtapas}</strong>
                <Botao icone={mdiPlus} aria-label="Uma etapa a mais" onClick={() => mudarQtd(qtdEtapas + 1)} disabled={qtdEtapas >= 10} />
                <span>{variasEtapas ? `${qtdEtapas} etapas independentes` : 'Demanda simples'}</span>
              </div>
            </Bloco>
          )}

          {etapas.map((e, i) => (
            <div key={i} className={variasEtapas ? 'acn-vn-cartao acn-dem-form' : 'acn-dem-form'}>
              {variasEtapas && <h4>Etapa {i + 1} de {qtdEtapas}</h4>}
              <div className="acn-dem-campos">
                {!composta && (
                  <Campo nome={`Responsável${variasEtapas ? ' *' : ''}`}>
                    <ColaboradorSelect value={e.responsavel_nome} onChange={v => setEtapa(i, 'responsavel_nome', v)} incluirUsuariosDaAba={abaDoSetor(e.setor || setorAlvo)}
                      departamentos={departamentosDoSetor(e.setor || setorAlvo)} placeholder="Selecione o responsável" className={variasEtapas && !e.responsavel_nome ? 'falta' : undefined} />
                  </Campo>
                )}
                <Campo nome={`Prazo${variasEtapas ? ' *' : ''}`}><input type="date" value={e.prazo || ''} onChange={ev => setEtapa(i, 'prazo', ev.target.value)} className={'acn-input' + (variasEtapas && !e.prazo ? ' falta' : '')} /></Campo>
              </div>
              {/* o vínculo próprio só faz sentido com mais de uma etapa: na demanda simples vale o geral, lá de cima */}
              {variasEtapas && (
                <Bloco nome="Processo desta etapa, se for outro (opcional)">
                  <VinculoPicker value={e.vinculo_tipo && e.vinculo_id ? { tipo: e.vinculo_tipo, id: e.vinculo_id, descricao: e.vinculo_descricao || '' } : null}
                    onSelect={v => setEtapaVinculo(i, v)} onClear={() => setEtapaVinculo(i, null)} />
                </Bloco>
              )}
              <Campo nome="Observações"><textarea className="acn-input" value={e.obs_criacao} onChange={ev => setEtapa(i, 'obs_criacao', ev.target.value)} rows={2} /></Campo>
            </div>
          ))}
        </>)}
      </div>
    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD DA LISTA
// ─────────────────────────────────────────────────────────────────────────────
function DemandaCard({ d, onClick, grupo, agora }: { d: Demanda; onClick: () => void; grupo?: { total: number; concluidas: number }; agora: Date }) {
  const alerta = alertClass(d.prazo, d.status);
  const etapas: EtapaDaDemanda[] = d.etapas || [];
  const temEtapas = etapas.length > 0;
  const etapasConcluidas = etapas.filter(e => e.status === 'Concluída').length;
  const etapasVencidas = etapas.filter(e => etapaVencida(e) === 'vencida').length;
  const etapasUrgentes = etapas.filter(e => etapaVencida(e) === 'urgente').length;
  const vinculos = vinculosDaDemanda(d);
  const pausada = !temEtapas && d.status === 'Em Andamento' && !!d.data_inicio && !d.data_fim && situacaoDoRelogio(d, agora) !== 'rodando';

  return (
    <div className="acn-dem-card" data-tom={tomDaDemanda(d.status, alerta || (etapasVencidas ? 'vencida' : etapasUrgentes ? 'urgente' : null))} {...comoBotao(onClick)}>
      <div className="acn-dem-card-topo">
        <b>{d.titulo}</b>
        <div className="acn-dem-selos">
          {!temEtapas && alerta && <SeloVn tom={alerta === 'vencida' ? 'ruim' : 'atencao'}>{alerta === 'vencida' ? 'Vencida' : textoDosDias(d.prazo)}</SeloVn>}
          {etapasVencidas > 0 && <SeloVn tom="ruim">{etapasVencidas} etapa(s) vencida(s)</SeloVn>}
          {etapasUrgentes > 0 && etapasVencidas === 0 && <SeloVn tom="atencao">{etapasUrgentes} etapa(s) urgente(s)</SeloVn>}
          <SeloDaSituacao status={d.status} />
          <SeloDaPrioridade prioridade={d.prioridade} />
        </div>
      </div>
      {d.descricao && <p>{d.descricao}</p>}
      {d.pagamento_terceiro && <p data-teste="cartao-pagamento"><Icone path={mdiCurrencyUsd} size={15} /> {resumoDoPagamento(d.pagamento_terceiro)}</p>}
      {temEtapas && <Progresso pct={Math.round((etapasConcluidas / etapas.length) * 100)} />}
      <div className="acn-dem-card-pe">
        {!temEtapas && d.responsavel_nome && <span><Icone path={mdiAccountOutline} size={15} />{d.responsavel_nome}</span>}
        {!temEtapas && d.prazo && <span data-tom={alerta === 'vencida' ? 'ruim' : undefined}><Icone path={mdiCalendarOutline} size={15} />{fmtDate(d.prazo)}</span>}
        {!temEtapas && d.data_inicio && !d.data_fim && d.status === 'Em Andamento' && (
          <span title={pausada ? 'Tempo trabalhado em horas úteis (pausada)' : 'Tempo trabalhado em horas úteis'}><Icone path={pausada ? mdiPause : mdiPlay} size={15} />{fmtTempo(tempoEmTexto(d, agora).totalMs)}{pausada ? ' · pausada' : ''}</span>
        )}
        {temEtapas && <span><Icone path={mdiFormatListChecks} size={15} />{etapasConcluidas}/{etapas.length} etapas</span>}
        {grupo && grupo.total > 1 && <span title="Demanda composta: uma parte por setor"><Icone path={mdiPuzzleOutline} size={15} />{grupo.concluidas}/{grupo.total} setores</span>}
        {d.vinculo_tipo && <span><Icone path={mdiLinkVariant} size={15} />{TIPO_LABEL[d.vinculo_tipo] || d.vinculo_tipo}: {d.vinculo_descricao}{vinculos.length > 1 && ` +${vinculos.length - 1}`}</span>}
        <MembrosResumo d={d} />
        {(d.itens || []).length > 0 && <span><Icone path={mdiPackageVariantClosed} size={15} />{d.itens.length} {d.itens.length > 1 ? 'itens' : 'item'}</span>}
        {d.informacoes?.length > 0 && <span title="Informações no histórico"><Icone path={mdiMessageTextOutline} size={15} />{d.informacoes.length}</span>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAINEL PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
export default function DemandaAvulsaPanel({ currentUser, setor, setoresDestino, abrirComVinculo, onAbrirComVinculoConsumido, onContagem, aoAbrirPorRecado }: {
  currentUser: UsuarioLogado;
  setor: string;
  // Quando presente, o "+ Nova Demanda" ganha um seletor de setor de destino
  // (substitui o antigo "Enviar Demanda para Setor" que existia em algumas telas).
  setoresDestino?: string[];
  // Gatilho externo: outro lugar da tela (ex.: botão "+Demanda" numa linha de
  // OPL em PCPTab.tsx) pode abrir a Nova Demanda já com um vínculo pronto.
  abrirComVinculo?: VinculoValue | null;
  onAbrirComVinculoConsumido?: () => void;
  onContagem?: (n: number) => void;      // quantas demandas em aberto há (o número da aba)
  aoAbrirPorRecado?: () => void;         // um aviso abriu uma demanda: a tela que usa abas vai para a aba certa
}) {
  const agoraDaLista = useAgora(60000);   // pausa e horas úteis (16/10/2026): o cartão troca ▶ por ⏸ às 17:48 sem recarregar
  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState<string>('ativas');
  const [filtroResp, setFiltroResp] = useState<string>('');
  const [filtroStatusSpec, setFiltroStatusSpec] = useState<string>('');
  const [modalNova, setModalNova] = useState(false);
  const [vinculoParaNova, setVinculoParaNova] = useState<VinculoValue | null>(null);
  const [selected, setSelected] = useState<Demanda | null>(null);
  const [grupos, setGrupos] = useState<Record<string, { total: number; concluidas: number }>>({});   // demanda composta: quantas partes já concluíram
  useEffect(() => { onContagem?.(demandas.filter(d => !ENCERRADA(d.status)).length); }, [demandas]);
  const [erroLista, setErroLista] = useState('');   // 7.x (16/10/2026): leitura recusada não pode parecer "nenhuma demanda"

  // Abre "Nova Demanda" já com um vínculo pronto quando disparado de fora.
  useEffect(() => {
    if (abrirComVinculo) {
      setVinculoParaNova(abrirComVinculo);
      setModalNova(true);
      onAbrirComVinculoConsumido?.();
    }
  }, [abrirComVinculo]);

  const fetch = useCallback(async (silent=false) => {
    if (!silent) setLoading(true);
    const { data, error: erroLer } = await supabase.from('demandas_avulsas')
      .select('*').eq('setor', setor)
      .order('criado_em', { ascending: false });
    // 7.x (16/10/2026): com a leitura recusada a lista que já estava na tela fica (antes virava "Nenhuma demanda ativa") e a faixa vermelha avisa
    if (erroLer) { setErroLista(erroLer.message); if (!silent) setLoading(false); return; }
    setErroLista('');
    setDemandas(data || []);
    const gids = [...new Set((data || []).map((x) => x.grupo_id).filter(Boolean))];
    if (gids.length) {
      const { data: partes } = await supabase.from('demandas_avulsas').select('grupo_id,status').in('grupo_id', gids);
      const m: Record<string, { total: number; concluidas: number }> = {};
      (partes || []).filter(x => x.status !== 'Cancelada').forEach(x => { const g = (m[x.grupo_id!] ||= { total: 0, concluidas: 0 }); g.total++; if (x.status === 'Concluída') g.concluidas++; });
      setGrupos(m);
    } else setGrupos({});
    if (!silent) setLoading(false);
  }, [setor]);

  useEffect(() => { fetch(); const t = intervaloVisivel(()=>fetch(true), 30000); return () => clearInterval(t); }, [fetch]);

  // Deep-link vindo do painel de Menções ("Demanda Avulsa X" clicável): abre o
  // detalhe da demanda direto, em vez de só cair na aba Engenharia genérica.
  // Usa um global (window.__acnDeepLink) além do evento porque, se este painel
  // ainda não estava montado quando o link foi clicado, o listener abaixo só
  // existe DEPOIS do mount — o global cobre esse caso lendo no próprio efeito.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      if (!pend || pend.contexto !== 'demanda_avulsa') return;
      window.__acnDeepLink = null;
      aoAbrirPorRecado?.();
      supabase.from('demandas_avulsas').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(({ data }) => { if (data) setSelected(data); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  const isVencida = (d: Demanda) => {
    if (ENCERRADA(d.status)) return false;
    const etapas: EtapaDaDemanda[] = d.etapas || [];
    if (etapas.length > 0) return etapas.some(e => alertClass(e.prazo, e.status) === 'vencida');
    return alertClass(d.prazo, d.status) === 'vencida';
  };

  const lista = demandas.filter(d => {
    // Filtro principal de aba
    if (filtroStatus === 'ativas' && ENCERRADA(d.status)) return false;
    if (filtroStatus === 'concluidas' && !ENCERRADA(d.status)) return false;
    if (filtroStatus === 'vencidas' && !isVencida(d)) return false;
    // Filtro por status específico
    if (filtroStatusSpec && d.status !== filtroStatusSpec) return false;
    // Filtro por responsável
    if (filtroResp) {
      if (!combinaBusca(d.responsavel_nome, filtroResp)) return false;
    }
    return true;
  });

  // Lista de responsáveis únicos para o dropdown
  const responsaveis = Array.from(new Set(
    demandas.map(d => d.responsavel_nome).filter(Boolean)
  )).sort() as string[];

  const vencidas = demandas.filter(isVencida).length;
  const urgentes = demandas.filter(d => {
    if (ENCERRADA(d.status)) return false;
    const etapas: EtapaDaDemanda[] = d.etapas || [];
    if (etapas.length > 0) return etapas.some(e => alertClass(e.prazo, e.status) === 'urgente') && !etapas.some(e => alertClass(e.prazo, e.status) === 'vencida');
    return alertClass(d.prazo, d.status) === 'urgente';
  }).length;

  return (
    // sec-card, sec-hdr e sec-body: clicar no cabeçalho recolhe o painel (ouvinte geral no DashboardTab)
    <div className="acn-vn sec-card acn-dem">
      <div className="sec-hdr acn-dem-cab">
        <div className="acn-dem-cab-nome">
          <h2>Demandas Avulsas — {setor}</h2>
          {vencidas > 0 && (
            <button type="button" className="acn-dem-vencidas" aria-pressed={filtroStatus === 'vencidas'} title={filtroStatus === 'vencidas' ? 'Voltar às ativas' : 'Mostrar só as vencidas'}
              onClick={() => setFiltroStatus(filtroStatus === 'vencidas' ? 'ativas' : 'vencidas')}><SeloVn tom="ruim">{vencidas} vencida{vencidas > 1 ? 's' : ''}</SeloVn></button>
          )}
          {urgentes > 0 && filtroStatus !== 'vencidas' && <SeloVn tom="atencao">{urgentes} urgente{urgentes > 1 ? 's' : ''}</SeloVn>}
        </div>
        <Botao variante="primario" icone={mdiPlus} onClick={() => { setVinculoParaNova(null); setModalNova(true); }}>Nova Demanda</Botao>
      </div>

      <div className="acn-dem-filtros">
        <Chips rotulo="Quais demandas mostrar" itens={FILTROS} ativo={filtroStatus} onChange={setFiltroStatus} />
        <div className="acn-dem-filtros-dir">
          <select className="acn-input" aria-label="Filtrar por status" value={filtroStatusSpec} onChange={e => { const v = e.target.value; setFiltroStatusSpec(v); if (ENCERRADA(v)) setFiltroStatus('concluidas'); else if (v && filtroStatus === 'concluidas') setFiltroStatus('ativas'); }}>
            <option value="">Status: Todos</option>
            <option value="Pendente">Pendente</option>
            <option value="Em Andamento">Em Andamento</option>
            <option value="Concluída">Concluída</option>
            <option value="Cancelada">Cancelada</option>
          </select>
          {responsaveis.length > 0 && (
            <select className="acn-input" aria-label="Filtrar por responsável" value={filtroResp} onChange={e => setFiltroResp(e.target.value)}>
              <option value="">Responsável: Todos</option>
              {responsaveis.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
          {(filtroResp || filtroStatusSpec) && <Botao pequeno variante="discreto" icone={mdiClose} onClick={() => { setFiltroResp(''); setFiltroStatusSpec(''); }}>Limpar filtros</Botao>}
          <span className="acn-dem-quantas">{lista.length} demanda{lista.length === 1 ? '' : 's'}</span>
        </div>
      </div>

      <div className="sec-body acn-dem-lista">
        {erroLista && <FaixaVn tom="ruim" titulo="Não foi possível ler as demandas">A lista abaixo pode estar incompleta ou desatualizada. ({erroLista})</FaixaVn>}
        {loading ? <div className="acn-empty">Carregando...</div>
          : lista.length === 0 ? (erroLista ? null : (   // com a leitura recusada a faixa vermelha já explica; "nenhuma demanda" seria mentira
            <div className="acn-empty">{filtroStatus === 'ativas' ? 'Nenhuma demanda ativa. Clique em "Nova Demanda" para criar.' : 'Nenhuma demanda encontrada.'}</div>
          )) : lista.map(d => <DemandaCard key={d.id} d={d} onClick={() => setSelected(d)} grupo={d.grupo_id ? grupos[d.grupo_id] : undefined} agora={agoraDaLista} />)}
      </div>

      {modalNova && (
        <NovaDemandaModal currentUser={currentUser} setor={setor} setoresDestino={setoresDestino}
          vinculoInicial={vinculoParaNova}
          onClose={() => { setModalNova(false); setVinculoParaNova(null); }} onSaved={fetch} />
      )}
      {selected && (
        <ModalDetalhe
          demanda={selected}
          currentUser={currentUser}
          onClose={() => setSelected(null)}
          onRefresh={() => {
            fetch();
            supabase.from('demandas_avulsas').select('*').eq('id', selected.id).single()
              .then(({ data }) => { if (data) setSelected(data); });
          }}
        />
      )}
    </div>
  );
}
