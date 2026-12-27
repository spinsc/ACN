import { bancoProducao as supabase } from './banco';
import { barradaPorPausa } from './PausaDaOp';
import { intervaloVisivel } from './IntervaloVisivel';
import { useColaboradores } from './ColaboradorSelect';
import { EquipeDaOpModal, inserirResponsaveisSemRepetir } from './EquipeDaOp';
import React, { useState, useEffect, useRef } from 'react';
import { OplMovimentadas, DemandaFooter, DemandasSetorWidget, OplDetalheModal, LinkOpl, VeiculoCompacto } from './AcnTabShared';
import AnaliseWidget from './AnaliseWidget';
import OplAcompModal from './OplAcompModal';
import { horasUteis } from './utils/horasUteis';
import { visaoDaParte, gravacaoDaParte, parteComPausa, parteSemPausa, tempoDaParte, tempoDaInstalacao } from './InstalacaoPorParte';
import { combinaBusca } from './SearchUtils';
import { ehOpDeGarantia, temSerralheria, motivoSerralheria, serralheriaSegueParaAdaptacao, filaDaOp, statusAposProducao, oQueVemDepoisDaProducao } from './FluxoEntrega';
import { estaNaInstalacaoDe, aguardaOutraInstalacao, ehInstalacaoDividida, instalacaoConcluida, outraInstalacao, setoresDaInstalacao, SETOR_ADAPTACAO, SETOR_TELECOM } from './SeparacaoEnvio';
import { notificarEnvolvidosOp } from './NotificarEnvolvidos';
import ProducaoKanban from './ProducaoKanban';
import { DetalheDaProducao, DetalheDoLoteDaProducao, EtapaDaOp, MarcasDaOp, SeloDaEntrega, SelosDoLote, carroDaOp, useAcoesDaOp, type ContextoDaProducao } from './ProducaoDetalhe';
import { COLUNAS, VISOES_DA_PRODUCAO, ehVisaoDaProducao, etapaDe, idDoItem, itensDaColuna, itensDaLista, itensDaTabela, lembrarVisao, quemExecuta, resumoDaOp, resumoDoLote, visaoLembrada, type ItemDaProducao } from './ProducaoLista';
import { AvisosDaLinha, MolduraDaProducao, QuemExecuta, type EquipeEscolhida } from './ProducaoPecas';
import { ModalImportarTecnicosEquipe } from './ProducaoImportar';
import { AbasVn, BarraVn, BuscaVn, VisaoVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { useCelular } from './Celular';
import { pausarOpl, retomarOpl } from './PausaWidget';
import { logChange, useUnreadMap } from './AuditSystem';
import { ModalBoxDaOp, SeletorDeBoxes } from './BoxesDaOp';
import { JanelaDoRoteiro } from './RoteiroDaOpTela';
import { situacaoDoRoteiro } from './RoteiroDaOpDados';
import { boxesDaOp, textoDosBoxes, erroDosBoxes, ocupacaoDosBoxes, planejarTrocaDeBox } from './ProducaoBoxes';
import { confirmar, pedirTexto } from './Feedback';
import { SeriaisDaOp } from './SeriaisDaOp';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { carregarPendencias, frasePendenciasNaoLidas } from './OpPendencias';
import { EditorDeViagem } from './ViagensTab';
import { viagemSeguraAOp } from './ViagemFluxo';
import { ModalDevolverOp } from './DevolverOp';
import { Chips, Botao, MenuAcoes, Faixa, Tag, diasAtraso, hojeISO } from './Interface';
import type { UsuarioLogado } from './UsuarioLogado';
import { mdiCameraOutline, mdiFilterVariant, mdiPlay, mdiTicketPercentOutline, mdiCarWrench, mdiCogOutline, mdiTagOutline, mdiCalendarMonthOutline, mdiChevronDown, mdiChevronUp, mdiTrayArrowDown, mdiClose, mdiCheckAll } from '@mdi/js';
import type { Opl } from './OpTipo';
import type { EquipeProducao, OplUpdate, LogMovimentacaoInsert } from './ProducaoTipos';
import { CalendarioManutencao } from './ProducaoAgenda';
import { PainelSacVeicular } from './ProducaoSacVeicular';
import { VoucherServicos } from './ProducaoVoucher';
import { EquipesSection } from './ProducaoEquipes';
import './visual-novo-pcp.css';
import './visual-novo-adaptacao.css';


// a equipe que a pessoa escolhe para a OP: só o que a tela grava na OP
// Recados prontos da produção. São as respostas que o vendedor precisa dar ao
// cliente — "e a minha adaptação?" — escritas de um jeito que possa ser
// repassado sem tradução. Um clique registra no histórico da OP e notifica
// quem abriu, a engenharia, quem vendeu e os administradores.
const RECADOS_PRODUCAO = [
  'Em execução, dentro do prazo.',
  'Aguardando peça/material para continuar.',
  'Em acabamento — entrando na reta final.',
  'Serralheria em execução.',
  'Aguardando o veículo chegar.',
  'Atrasado — vou detalhar o motivo em seguida.',
];


function OplRow({ o, ctx, selecionado, onToggleSelecionar, naoLido }: { o: Opl; ctx: ContextoDaProducao; selecionado?: boolean; onToggleSelecionar?: (id: string) => void; naoLido?: boolean }) {
  const { retrabalho, emRetrab, emProd } = etapaDe(o);
  const { principal, menu, anexos, qtdAnexos } = useAcoesDaOp(o, ctx);
  // Linha com filete: vermelho = retrabalho, roxo = autorização de marketing,
  // amarelo = alteração que este usuário ainda não viu (ver AuditSystem.tsx)
  const classeLinha = retrabalho || emRetrab ? 'acn-linha-alerta'
    : o.liberado_divulgacao ? 'acn-linha-marca'
    : naoLido ? 'acn-linha-nova' : '';
  const atraso = diasAtraso(o.data_prevista_entrega);
  const qtd = o.quantidade || 1;
  const quem = quemExecuta(o), carro = carroDaOp(o);

  return (
    <>
      <tr className={classeLinha}>
        {onToggleSelecionar && (
          <td className="acn-centro">
            <input type="checkbox" checked={!!selecionado} onChange={()=>onToggleSelecionar(o.id)} aria-label={`Selecionar ${o.opl}`} />
          </td>
        )}
        <td>
          <div className="acn-duas">
            <span className={(String(o.opl || '').length <= 14 ? 'acn-mono ' : '') + 'acn-forte acn-prod-opl'}>
              <LinkOpl opl={o} currentUser={ctx.currentUser} color="var(--acn-brand-ink)" />
            </span>
            {qtd > 1 && <small>{qtd} unidades</small>}
            {qtdAnexos! > 0 && <small>{qtdAnexos} anexo{qtdAnexos !== 1 ? 's' : ''}</small>}
            {o.liberado_divulgacao && !retrabalho && !emRetrab && <small data-acn-familia="marca" className="acn-prod-mkt">Autorização de marketing</small>}
            {/* Andamento da serralheria — visível em qualquer fila, porque numa
                adaptação ela é etapa e quem acompanha precisa ver ali mesmo. */}
            <MarcasDaOp o={o} onAction={ctx.onAction} />
            {o.prioridade_dia != null && <span className="acn-eng-selo-linha"><Tag title="Prioridade no dia">{o.prioridade_dia}º no dia</Tag></span>}
          </div>
        </td>
        <td className="acn-prod-veic">
          <VeiculoCompacto o={o}>
            <small title={[o.cliente_nome, o.tipo_projeto].filter(Boolean).join(' · ')} className="acn-prod-cli">
              {o.cliente_nome || 'Sem cliente'}{o.tipo_projeto ? ` · ${o.tipo_projeto}` : ''}
            </small>
            {/* 5.1 (16/12/2026): a mesma frase de chegada do carro que o PCP vê na triagem */}
            {carro && <small className={carro.atrasado ? 'acn-txt-erro' : 'acn-fraco'} data-teste="carro">{carro.texto}</small>}
          </VeiculoCompacto>
        </td>
        <td className="acn-num acn-prod-nowrap">
          {!o.data_prevista_entrega ? <span className="acn-fraco">Sem data</span>
            : isNaN(new Date(o.data_prevista_entrega+'T00:00:00').getTime()) ? <span className="acn-fraco" title={String(o.data_prevista_entrega)}>Data inválida</span>
            : <span className={atraso > 0 ? 'acn-txt-erro' : undefined} title={atraso > 0 ? `${atraso} dia(s) após a entrega prevista` : undefined}>
                {new Date(o.data_prevista_entrega+'T00:00:00').toLocaleDateString('pt-BR')}{atraso > 0 ? ` · ${atraso} d` : ''}
              </span>}
        </td>
        <td className="acn-prod-resp">
          {quem ? (quem.apoio ? <div className="acn-duas"><span>{quem.nome}</span><small>{quem.apoio}</small></div> : quem.nome) : <span className="acn-fraco">Sem responsável</span>}
          {/* BOX do carro (16/11/2026): informado ao iniciar; uma OP em produção sem BOX (início em lote ou antiga) aparece em âmbar para alguém informar */}
          {(emProd || emRetrab) && (boxesDaOp(o).length
            ? <div><small className="acn-forte" title="BOX em que o carro está">{textoDosBoxes(boxesDaOp(o))}</small></div>
            : <div><small className="acn-txt-atencao">Sem BOX informado</small></div>)}
        </td>
        <td>
          <div className="acn-duas acn-prod-duas-ini">
            <EtapaDaOp o={o} />
          </div>
        </td>
        <td>
          <div className="acn-acoes-linha">
            {principal}
            {menu}
          </div>
          {anexos}
        </td>
      </tr>
      {/* Linha extra: motivo da reprovação CQ */}
      {(retrabalho || emRetrab) && o.obs_reprovacao_cq && (
        <tr className="acn-linha-alerta">
          <td colSpan={onToggleSelecionar ? 7 : 6} className="acn-prod-faixa-cel">
            <Faixa tom="erro" acao={o.tempo_retrabalho_horas ? <span className="acn-num acn-prod-nowrap acn-prod-pequeno">Retrabalho anterior: {Number(o.tempo_retrabalho_horas).toFixed(1)} h</span> : null}>
              <b>Motivo da reprovação no CQ</b> · Auditor: {o.cq_auditor || '—'}
              <div className="acn-eng-selo-linha">{o.obs_reprovacao_cq}</div>
            </Faixa>
          </td>
        </tr>
      )}
    </>
  );
}
// 03/12/2026 (pedido do usuário): a mesma tela de produção serve à Adaptação e à aba Instalação do Telecom. O Rádio em adaptação é instalado pelo Telecom (`instalaNoTelecom`,
// SeparacaoEnvio.ts), então a Adaptação não o vê e a Instalação do Telecom só vê ele. `setor` vazio = a tela de Adaptação, como sempre foi.
export default function ProducaoTab({ currentUser, setor = '' }: { currentUser: UsuarioLogado; setor?: string }) {
  const doTelecom = setor === SETOR_TELECOM;
  const setorDaTela = doTelecom ? SETOR_TELECOM : SETOR_ADAPTACAO;
  const [esperandoOutroSetor, setEsperandoOutroSetor] = useState<Opl[]>([]);   // OP mista em que este setor já concluiu a parte dele e o outro ainda instala
  const [opls, setOpls] = useState<Opl[]>([]);
  const [loading, setLoading] = useState(false);
  const { list: colaboradoresList } = useColaboradores();

  // Filtros da lista de Produção
  const [filtroBusca, setFiltroBusca]     = useState('');
  // Fila padrão = Adaptação: quem trabalha aqui abre a tela e vê só o que de
  // fato é adaptado. Fabricação e Envio ficam em abas próprias.
  const [filaAtiva, setFilaAtiva]         = useState<string>('adaptacao');
  // Quadro, Lista, Tabela ou Demandas e histórico: vai ao endereço e a tela lembra a preferida neste navegador (visual novo, 25/12/2026)
  const [visao, setVisaoNoEndereco] = useFiltroNoEndereco({ tela: doTelecom ? 'telecom' : 'producao', aba: doTelecom ? 'instalacao' : 'producao', chave: 'ver', padrao: useRef(visaoLembrada(doTelecom)).current, validar: ehVisaoDaProducao });
  const setVisao = (v: string) => { lembrarVisao(v, doTelecom); setVisaoNoEndereco(v); };
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o que está aberto ao lado da lista
  const [jaLeu, setJaLeu] = useState(false);
  const [nDemandas, setNDemandas] = useState(0);
  const [nAnalises, setNAnalises] = useState(0);
  const celular = useCelular();

  // Prioridade e so desempate entre OPs do MESMO dia (definicao do usuario):
  // a data manda, porque e contratual por causa das licitacoes.
  const definirPrioridade = async (opl: Opl) => {
    const atual = opl.prioridade_dia == null ? '' : String(opl.prioridade_dia);
    const dia = opl.data_prevista_entrega
      ? opl.data_prevista_entrega.split('-').reverse().join('/')
      : 'sem prazo';
    const txt = await pedirTexto(
      'Prioridade de ' + opl.opl + ' no dia ' + dia + ':' + '\n\n'
      + 'Menor numero vem primeiro (1 = primeira). Deixe vazio para tirar a prioridade.' + '\n'
      + 'Isso so muda a ordem entre OPs que vencem no mesmo dia.', atual);
    if (txt === null) return;
    const limpo = txt.trim();
    let valor: number | null = null;
    if (limpo !== '') {
      valor = parseInt(limpo, 10);
      if (!Number.isFinite(valor) || valor < 1 || valor > 99) { alert('Informe um numero de 1 a 99, ou deixe vazio.'); return; }
    }
    const { error } = await supabase.from('oples').update({ prioridade_dia: valor }).eq('id', opl.id);
    if (error) { alert('Não foi possível gravar a prioridade: ' + error.message); return; }   // Etapa 7.54 (06/10/2026)
    fetchAll(true);
  };
  const [filtroStatus, setFiltroStatus]   = useState('Todos');
  const [filtroTecnico, setFiltroTecnico] = useState('Todos');
  const [filtroCliente, setFiltroCliente] = useState('');
  const [filtroEntregaDe, setFiltroEntregaDe]   = useState('');
  const [filtroEntregaAte, setFiltroEntregaAte] = useState('');
  const [lotesExpandidos, setLotesExpandidos] = useState<Record<string, boolean>>({});
  const [modalImportarLoteProducao, setModalImportarLoteProducao] = useState<{ base: string; irmaos: Opl[] } | null>(null);
  // Seleção livre por checkbox (não precisa ser do mesmo lote/base) — pra
  // ação em massa: iniciar produção e/ou atribuir técnicos/equipes de uma vez.
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const toggleSelecionar = (id: string) => setSelecionados(prev => {
    const novo = new Set(prev);
    if (novo.has(id)) novo.delete(id); else novo.add(id);
    return novo;
  });
  const [aplicandoIniciarLote, setAplicandoIniciarLote] = useState(false);
  const [modalDevolver, setModalDevolver] = useState<Opl | null>(null);
  const [modalVerOpl, setModalVerOpl]     = useState<Opl | null>(null);
  const [modalViagem, setModalViagem]     = useState<Opl | null>(null);   // a viagem da OP de Adaptação externa (fatia 2 das Viagens, 04/11/2026)
  const [modalRoteiro, setModalRoteiro]   = useState<Opl | null>(null);   // roteiro de montagem da OP (R2, 27/12/2026)
  const [esperandoViagem, setEsperandoViagem] = useState<Opl[]>([]);   // OPs que o PCP já liberou mas cuja viagem ainda não foi aprovada
  const [modalAcomp,  setModalAcomp]      = useState<Opl | null>(null);
  const [modalIniciar, setModalIniciar] = useState<Opl | null>(null);
  // 16/11/2026 (pedido do usuário): ao iniciar o trabalho informa-se a equipe E o BOX do carro; o BOX também se troca depois (modalBox)
  const [boxesIniciar, setBoxesIniciar] = useState<string[]>([]);
  const [modalBox, setModalBox] = useState<Opl | null>(null);
  const [respNome, setRespNome] = useState('');
  const [respId, setRespId] = useState<string|null>(null);
  // Dupla / Equipe
  const [modoExecucao, setModoExecucao] = useState<string>('individual');
  const [respNome2, setRespNome2] = useState('');
  const [respId2, setRespId2] = useState<string|null>(null);
  const [equipes, setEquipes] = useState<EquipeProducao[]>([]);
  const [equipeSel, setEquipeSel] = useState<EquipeEscolhida | null>(null);
  // Editar responsável
  const [modalEditResp, setModalEditResp] = useState<Opl | null>(null);
  const [editModo, setEditModo] = useState<string>('individual');
  const [editResp1Nome, setEditResp1Nome] = useState('');
  const [editResp1Id, setEditResp1Id] = useState<string|null>(null);
  const [editResp2Nome, setEditResp2Nome] = useState('');
  const [editResp2Id, setEditResp2Id] = useState<string|null>(null);
  const [editEquipeSel, setEditEquipeSel] = useState<EquipeEscolhida | null>(null);
  // Gerenciar equipe (responsáveis/apoios livres pós-início)
  const [modalGerenciarEquipe, setModalGerenciarEquipe] = useState<Opl | null>(null);

  // Deep-link vindo de um chip de vínculo (VinculoPicker.tsx) ou de qualquer
  // outro lugar que aponte pra uma OP — abre o OplDetalheModal direto, mesmo
  // padrão já usado em SacTab.tsx/ComprasTab.tsx pros contextos 'sac'/'compra'.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      if (!pend || pend.contexto !== 'op') return;
      window.__acnDeepLink = null;
      // 16/11/2026: a menção feita numa atualização da OP guarda o NÚMERO da OP (A1749.2611), não o id; por isso o campo de busca depende de qual dos dois chegou
      const ehId = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(pend.contextoId));
      supabase.from('oples').select('*').eq(ehId ? 'id' : 'opl', pend.contextoId).limit(1).maybeSingle()
        .then(({ data }) => { if (data) setModalVerOpl(data); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  useEffect(() => {
    fetchAll();
    fetchEquipes();
    const t = intervaloVisivel(()=>fetchAll(true), 30000);
    return () => clearInterval(t);
  }, []);

  // Etapa 7.54 (06/10/2026): leitura que falha não pode parecer "Nenhuma OP em produção" nem "Nenhuma equipe cadastrada" (e a de 30 s
  // que falhar não esvazia a fila); e um clique duplo em iniciar/concluir/devolver gravava duas vezes — uma ação por OP e tipo.
  const [erroLeitura, setErroLeitura] = useState('');
  const [erroEquipes, setErroEquipes] = useState('');
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  const fetchAll = async (silent=false) => {
    if (!silent) setLoading(true);
    const { data, error } = await supabase.from('oples').select('*')
      .in('status_geral', ['Aguardando Inicio Producao', 'Em Producao', 'Retrabalho', 'Em Retrabalho'])
      .order('data_entrada', { ascending: false });
    if (error) { setErroLeitura(error.message); if (!silent) setLoading(false); return; }
    setErroLeitura('');
    // quem instala (03/12/2026): o Rádio em adaptação é do Telecom, o resto da Adaptação, e a OP mista (adaptação + rádio) é dos dois, cada um com a sua parte. A OP em retrabalho aparece
    // para os dois lados da mista (a reprovação era da OP inteira); fora dele, a OP some da fila do setor que já concluiu a parte dele e entra no aviso "esperando o outro setor".
    const EM_RETRABALHO = ['Retrabalho', 'Em Retrabalho'];
    let lista: Opl[] = (data || []).filter((o) => (EM_RETRABALHO.includes(String(o.status_geral)) ? setoresDaInstalacao(o).includes(setorDaTela) : estaNaInstalacaoDe(o, setorDaTela)))
      .map((o) => (ehInstalacaoDividida(o) ? { ...o, _instalacaoDividida: { minha: setorDaTela, outra: outraInstalacao(setorDaTela), outraConcluiu: instalacaoConcluida(o, outraInstalacao(setorDaTela)) } } : o))
      // OP mista: o relógio, a pausa e o responsável que a tela mostra são os da PARTE do setor (InstalacaoPorParte.ts); a OP comum passa como veio
      .map((o) => visaoDaParte(o, setorDaTela, ehInstalacaoDividida(o)) as Opl);
    setEsperandoOutroSetor((data || []).filter((o) => !EM_RETRABALHO.includes(String(o.status_geral)) && aguardaOutraInstalacao(o, setorDaTela)));
    // Viagens, fatia 2 (decidido com o usuário em 04/11/2026): a OP de Adaptação externa tem uma viagem, gerada quando o Almoxarifado fecha o kit; o cartão só chega à
    // Adaptação depois que a viagem é aprovada (Provisionamento). OP sem viagem ligada, ou viagem que não deu para ler, segue como sempre foi: a leitura que falha
    // nunca esconde trabalho.
    const externas = lista.filter((o) => o.fluxo_entrega === 'adaptacao_externa');
    let espera: Opl[] = [];
    if (externas.length) {
      const { data: viagens, error: erroViagens } = await supabase.from('viagens').select('*').overlaps('op_ids', externas.map((o) => o.id));
      if (!erroViagens && viagens?.length) {
        lista = lista.map((o) => {
          const v = viagens.find((x) => (x.op_ids || []).includes(o.id));
          return v ? { ...o, _viagem: v } : o;
        });
        espera = lista.filter((o) => o.status_geral === 'Aguardando Inicio Producao' && o._viagem && viagemSeguraAOp(o._viagem));
        lista = lista.filter((o) => !espera.includes(o));
      }
    }
    setEsperandoViagem(espera);
    setOpls(lista); setJaLeu(true);
    if (!silent) setLoading(false);
  };

  const fetchEquipes = async () => {
    const { data, error } = await supabase.from('producao_equipes').select('*').eq('ativa', true).order('nome');
    if (error) { setErroEquipes(error.message); return; }
    setErroEquipes('');
    setEquipes(data || []);
  };

  // Grava o que muda no relógio e no responsável. Na OP comum é `oples.update`, como sempre; na OP MISTA (03/12/2026) o que é da parte do setor vai para `partes_adaptacao.instalacao[setor]` pela
  // função do banco (cada setor tem o seu relógio e o seu responsável) e a OP só recebe o resto e, no primeiro início, o status e o relógio de quem começou primeiro (InstalacaoPorParte.ts).
  const gravarNaOpOuParte = async (opl: Opl, upd: OplUpdate): Promise<{ error: { message: string } | null }> => {
    if (!opl._statusReal) return await supabase.from('oples').update(upd).eq('id', opl.id);
    const { parte, op } = gravacaoDaParte(opl, upd as Record<string, unknown>, currentUser?.nome || null);
    const { error: erroParte } = await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: opl.id, p_fase: 'instalacao', p_setor: setorDaTela, p_parte: parte as never });
    if (erroParte) return { error: erroParte };
    if (Object.keys(op).length) return await supabase.from('oples').update(op as OplUpdate).eq('id', opl.id);
    return { error: null };
  };
  // Pausar e retomar: na OP mista é da parte do setor; nas outras, a OP (PausaWidget)
  const pausarOuRetomar = async (opl: Opl, pausar: boolean) => {
    if (opl._statusReal) {
      const agora = new Date();
      const nova = pausar ? parteComPausa(opl._parte, agora) : parteSemPausa(opl._parte, agora, horasUteis);
      const { error } = await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: opl.id, p_fase: 'instalacao', p_setor: setorDaTela, p_parte: nova as never });
      if (error) alert(`Não foi possível ${pausar ? 'pausar' : 'retomar'} a parte do ${setorDaTela} da OP ${opl.opl}: ${error.message}`);
    } else {
      const recado = pausar ? await pausarOpl(supabase, opl) : await retomarOpl(supabase, opl);
      if (recado) alert(recado);
    }
    fetchAll();
  };

  const iniciarProducao = umaVez('iniciar-modal', async () => {
    const opl = modalIniciar!;
    if (await barradaPorPausa([opl])) return;
    const agora = new Date().toISOString();
    const erroBox = erroDosBoxes(boxesIniciar);
    if (erroBox) { alert(erroBox); return; }
    let upd: OplUpdate = { status_geral: 'Em Producao', data_inicio_producao: agora, modo_execucao: modoExecucao,
      pausado: false, data_pausa: null, tempo_pausado_horas: 0,
      ...(planejarTrocaDeBox(opl, boxesIniciar, currentUser?.nome || null, agora) || {}) };   // BOX informado ao iniciar (null = os mesmos BOX que a OP já tinha)
    let logResp = '';

    if (modoExecucao === 'individual') {
      const resp = respNome || currentUser?.nome;
      upd = { ...upd, responsavel_producao: resp, tecnico_producao_id: respId || null,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null, equipe_id: null, equipe_nome: null };
      logResp = resp;
    } else if (modoExecucao === 'dupla') {
      if (!respNome || !respNome2) { alert('Informe os dois técnicos.'); return; }
      upd = { ...upd, responsavel_producao: respNome, tecnico_producao_id: respId || null,
               tecnico_producao_2_nome: respNome2, tecnico_producao_2_id: respId2 || null,
               equipe_id: null, equipe_nome: null };
      logResp = `${respNome} + ${respNome2}`;
    } else if (modoExecucao === 'equipe') {
      if (!equipeSel) { alert('Selecione uma equipe.'); return; }
      upd = { ...upd, responsavel_producao: equipeSel.head_line_nome,
               tecnico_producao_id: equipeSel.head_line_id || null,
               equipe_id: equipeSel.id, equipe_nome: equipeSel.nome,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null };
      logResp = `Equipe ${equipeSel.nome} (Head: ${equipeSel.head_line_nome})`;
    }

    // 7.54: se a OP não gravar, a janela fica aberta com o que foi escolhido (antes fechava como se tivesse iniciado)
    if (!await aplicarInicio(opl, upd, logResp, agora, textoDosBoxes(boxesIniciar))) return;
    setModalIniciar(null); setRespNome(''); setRespId(null); setRespNome2(''); setRespId2(null);
    setModoExecucao('individual'); setEquipeSel(null); setBoxesIniciar([]);
  });

  // Grava o início da produção. Existe separado porque duas portas levam aqui:
  // o botão INICIAR (1 clique, individual) e o modal de dupla/equipe. Uma
  // função só evita que as duas portas gravem coisas diferentes.
  const aplicarInicio = async (opl: Opl, upd: OplUpdate, logResp: string, agora: string, textoBox = '') => {
    const sufixoBox = textoBox ? ` BOX: ${textoBox}.` : '';
    const { error: erroIni } = await gravarNaOpOuParte(opl, upd);
    // 7.54: gravação recusada seguia como se a produção tivesse começado (sem responsável semeado, sem recado e sem aviso)
    if (erroIni) { alert(`Não foi possível iniciar a produção da OP ${opl.opl}: ${erroIni.message}`); return false; }
    logChange({ module: 'producao', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { status_geral: opl.status_geral, responsavel_producao: opl.responsavel_producao },
      newRow: { status_geral: upd.status_geral, responsavel_producao: upd.responsavel_producao }, user: currentUser });
    // Semeia a lista livre de responsáveis (responsaveis_producao) com quem foi
    // definido ao iniciar — daqui pra frente essa lista é editável livremente
    // via "👥 Equipe", sem mexer mais nesses campos legados.
    const seedResponsaveis = [
      upd.tecnico_producao_id ? { tecnico_id: upd.tecnico_producao_id, tecnico_nome: upd.responsavel_producao } : null,
      upd.tecnico_producao_2_id ? { tecnico_id: upd.tecnico_producao_2_id, tecnico_nome: upd.tecnico_producao_2_nome } : null,
    ].filter(Boolean) as { tecnico_id: string; tecnico_nome: string | null | undefined }[];
    if (seedResponsaveis.length > 0) {
      const { error: erroSeed } = await inserirResponsaveisSemRepetir(seedResponsaveis.map((r) => ({
        tipo: 'op', referencia_id: opl.id, papel: 'responsavel',
        tecnico_id: r.tecnico_id, tecnico_nome: r.tecnico_nome,
        adicionado_por: currentUser?.email, adicionado_por_nome: currentUser?.nome,
      })));
      if (erroSeed) alert('A produção foi iniciada, mas a lista de responsáveis da OP não foi gravada (' + erroSeed.message + '). Use "Equipe" no menu da OP para incluí-los.');
    }
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: `Inicio da producao. Responsavel: ${logResp}.${sufixoBox}`,
      status_anterior: opl.status_geral, status_novo: 'Em Producao',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    if (erroLog) alert('A produção foi iniciada, mas o histórico de movimentação não foi gravado: ' + erroLog.message);
    await registrarAndamento(opl, `Produção iniciada. Responsável: ${logResp}.${sufixoBox}`);
    fetchAll();
    return true;
  };

  // INICIAR (16/11/2026, pedido do usuário): quem inicia o trabalho informa a equipe (ou o técnico) E o BOX em que o carro está; por isso o botão abre a janela de início.
  // Até 15/11/2026 ele iniciava em 1 clique com quem clicou como responsável (a janela inteira era pulada em 82 das 89 OPs); agora o BOX é obrigatório e o responsável já vem preenchido com quem clicou.

  // Inicia produção de todas as selecionadas de uma vez, sem definir
  // responsável ainda (fica "Em Producao" sem técnico) — o usuário atribui
  // depois via "📥 Importar Técnicos/Equipes" na mesma seleção. Só afeta as
  // que ainda estão "Aguardando Inicio Producao"; ignora as demais.
  const iniciarProducaoEmLote = async () => {
    const alvos = opls.filter((o) => selecionados.has(o.id) && o.status_geral === 'Aguardando Inicio Producao');
    if (alvos.length === 0) { alert('Nenhuma das OPs selecionadas está "Aguardando Início Produção".'); return; }
    if (await barradaPorPausa(alvos)) return;
    if (!await confirmar(`Iniciar produção de ${alvos.length} OP(s) selecionada(s)? Você atribui o técnico/equipe depois, na mesma seleção.`)) return;
    setAplicandoIniciarLote(true);
    const agora = new Date().toISOString();
    let iniciadas = 0;
    for (const opl of alvos) {
      const { error: erroLote } = await gravarNaOpOuParte(opl, { status_geral: 'Em Producao', data_inicio_producao: agora,
        pausado: false, data_pausa: null, tempo_pausado_horas: 0 });
      // 7.54: para na primeira que não grava e diz até onde foi (antes seguia, e gravava o histórico de uma OP que não mudou)
      if (erroLote) { alert(`Não foi possível iniciar a OP ${opl.opl}: ${erroLote.message}\n\nO lote parou aqui: ${iniciadas} OP(s) foram iniciadas e as demais continuam como estavam.`); break; }
      iniciadas++;
      await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
        evento: 'Início da produção em lote (ação em massa por seleção) — responsável a definir.',
        status_anterior: opl.status_geral, status_novo: 'Em Producao',
        usuario_nome: currentUser?.nome, data_hora: agora,
      }]);
    }
    setAplicandoIniciarLote(false);
    setSelecionados(new Set());
    fetchAll();
  };

  // Conclui todas as selecionadas que estão "Em Producao" de uma vez
  // — mesmo cálculo de tempo de produção do botão individual.
  const liberarChecklistEmLote = async () => {
    const alvos = opls.filter((o) => selecionados.has(o.id) && o.status_geral === 'Em Producao');
    if (alvos.length === 0) { alert('Nenhuma das OPs selecionadas está "Em Produção".'); return; }
    const comRoteiroAberto: string[] = [];
    for (const o of alvos) { const { aviso } = await situacaoDoRoteiro(o, setorDaTela); if (aviso) comRoteiroAberto.push(`OP ${o.opl}: ${aviso}`); }
    if (!await confirmar(`Concluir a produção de ${alvos.length} OP(s) selecionada(s)?${comRoteiroAberto.length ? `\n\n${comRoteiroAberto.slice(0, 8).join('\n')}${comRoteiroAberto.length > 8 ? `\n… e mais ${comRoteiroAberto.length - 8}` : ''}` : ''}`)) return;
    setAplicandoIniciarLote(true);
    let liberadas = 0;
    for (const opl of alvos) {
      // 7.54: para na primeira que não libera (o aviso do motivo já foi dado por liberarChecklist)
      if (!await liberarChecklist(opl)) { if (liberadas < alvos.length) alert(`O lote parou na OP ${opl.opl}: ${liberadas} OP(s) foram concluídas e as demais continuam como estavam.`); break; }
      liberadas++;
    }
    setAplicandoIniciarLote(false);
    setSelecionados(new Set());
  };

  const editarResponsavel = umaVez('editar-resp', async () => {
    const opl = modalEditResp!;
    if (!opl) return;
    const agora = new Date().toISOString();
    let upd: OplUpdate = { modo_execucao: editModo };
    let logResp = '';

    if (editModo === 'individual') {
      if (!editResp1Nome) { alert('Informe o técnico.'); return; }
      upd = { ...upd, responsavel_producao: editResp1Nome, tecnico_producao_id: editResp1Id || null,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null, equipe_id: null, equipe_nome: null };
      logResp = editResp1Nome;
    } else if (editModo === 'dupla') {
      if (!editResp1Nome || !editResp2Nome) { alert('Informe os dois técnicos.'); return; }
      upd = { ...upd, responsavel_producao: editResp1Nome, tecnico_producao_id: editResp1Id || null,
               tecnico_producao_2_nome: editResp2Nome, tecnico_producao_2_id: editResp2Id || null,
               equipe_id: null, equipe_nome: null };
      logResp = `${editResp1Nome} + ${editResp2Nome}`;
    } else if (editModo === 'equipe') {
      if (!editEquipeSel) { alert('Selecione uma equipe.'); return; }
      upd = { ...upd, responsavel_producao: editEquipeSel.head_line_nome,
               tecnico_producao_id: editEquipeSel.head_line_id || null,
               equipe_id: editEquipeSel.id, equipe_nome: editEquipeSel.nome,
               tecnico_producao_2_nome: null, tecnico_producao_2_id: null };
      logResp = `Equipe ${editEquipeSel.nome} (Head: ${editEquipeSel.head_line_nome})`;
    }

    const { error: erroResp } = await gravarNaOpOuParte(opl, upd);
    if (erroResp) { alert('Não foi possível alterar o responsável: ' + erroResp.message); return; }   // 7.54
    logChange({ module: 'producao', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { responsavel_producao: opl.responsavel_producao }, newRow: { responsavel_producao: upd.responsavel_producao }, user: currentUser });
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: `Responsavel alterado para: ${logResp}`,
      status_anterior: opl.status_geral, status_novo: opl.status_geral,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    setModalEditResp(null); fetchAll();
  });

  // Equipe da OP (responsáveis, apoios e serralheria): a janela mora em EquipeDaOp.tsx desde 30/09/2026,
  // para a Produção, o Fiscal e o detalhe da OP usarem a mesma e a correção valer até o Fiscal faturar.

  const liberarChecklist = (opl: Opl) => umaVez('chk-' + opl.id, liberarChecklistReal)(opl);
  const liberarChecklistReal = async (opl: Opl) => {
    // A adaptação não fecha a sua etapa com peça de fabricação/compra em aberto:
    // a demanda tem que estar concluída no setor, recebida pelo Almoxarifado e
    // liberada pelo PCP (as três etapas do checklist — ver OpPendencias.tsx).
    const { abertas, falhas } = await carregarPendencias(opl);
    // 12e80 (25/11/2026): leitura recusada não vale como "nenhuma pendência": antes a OP concluía a produção com compra e fabricação ainda em aberto
    if (falhas?.length) {
      alert(`Não dá para concluir esta OP agora.

${frasePendenciasNaoLidas(falhas)}`);
      return false;
    }
    if (abertas.length) {
      alert(`Não dá para concluir esta OP: ${abertas.length} pendência(s) de fabricação/compra ainda não fecharam.\n\n${abertas.map((v: { setor?: string | null; titulo?: string | null }) => `• ${v.setor || '—'}: ${v.titulo}`).join('\n')}\n\nCada uma precisa ser concluída no setor, recebida pelo Almoxarifado e liberada pelo PCP.`);
      return false;
    }
    const agora = new Date().toISOString();
    const { historico: roteiroNoHistorico } = await situacaoDoRoteiro(opl, setorDaTela);   // R2: quantas etapas ficaram marcadas entra no histórico
    const comRoteiro = (texto: string) => (roteiroNoHistorico ? `${texto} ${roteiroNoHistorico}` : texto);
    // OP mista (adaptação + rádio, 03/12/2026): cada setor conclui a SUA parte; só a última leva a OP adiante. A parte é gravada pela função do banco (a linha é travada: os dois podem concluir ao
    // mesmo tempo sem um apagar a parte do outro) e é a resposta dela que diz quem é o último.
    let tempoDasPartes: number | null = null;   // a OP mista fecha com a soma do tempo das duas partes
    if (ehInstalacaoDividida(opl) && opl.status_geral === 'Em Producao') {
      const outro = outraInstalacao(setorDaTela);
      const { data: partes, error: erroParte } = await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: opl.id, p_fase: 'instalacao', p_setor: setorDaTela, p_parte: { ...(opl._parte || {}), concluida_em: agora, por: currentUser?.nome || null, pausado: false, data_pausa: null, tempo_horas: tempoDaParte({ ...(opl._parte || {}), concluida_em: agora }, new Date(agora), horasUteis) } as never });
      if (erroParte || !partes) { alert(`Não foi possível registrar a parte do ${setorDaTela} da OP ${opl.opl}: ${erroParte?.message || 'sem resposta'}`); return false; }
      const instalacao = (partes as { instalacao?: Record<string, { concluida_em?: string }> }).instalacao || {};
      tempoDasPartes = tempoDaInstalacao(partes);
      if (!instalacao[outro]?.concluida_em) {
        await supabase.from('logs_movimentacao_opl').insert([{
          opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
          evento: comRoteiro(`Parte do ${setorDaTela} concluída (OP mista). A OP espera a parte do ${outro} para seguir.`),
          status_anterior: opl.status_geral, status_novo: opl.status_geral,
          usuario_nome: currentUser?.nome, data_hora: agora,
        }]);
        await registrarAndamento(opl, `Parte do ${setorDaTela} concluída. A OP espera a parte do ${outro} para seguir.`);
        alert(`Parte do ${setorDaTela} registrada. A OP ${opl.opl} sai da sua fila e espera a parte do ${outro}; ela segue quando as duas terminarem.`);
        fetchAll();
        return true;
      }
    }
    const inicio = opl.data_inicio_producao ? new Date(opl.data_inicio_producao) : null;
    const tempo = tempoDasPartes ?? (inicio ? Math.max(0, horasUteis(inicio, new Date()) - (Number(opl.tempo_pausado_horas) || 0)) : null);
    // 16/12/2026 (pedido do Matheus): sem Controle de Qualidade; concluir leva a OP direto à etapa seguinte (o checklist de saída vem depois)
    const statusNovo = statusAposProducao(opl);
    // sem o CQ não há mais quem pegue um engano depois: só conclui se a OP ainda está na etapa que a tela mostrava (na mista, a etapa real da OP)
    const { data: gravada, error: erroChk } = await supabase.from('oples').update({
      status_geral: statusNovo,
      data_conclusao_producao: agora,
      tempo_producao_horas: tempo,
      pausado: false, data_pausa: null, tempo_pausado_horas: 0,
      // faturamento antecipado: a liberação do Comercial já foi dada antes; a hora dela é o ponto de partida do tempo do Fiscal
      ...(opl.fat_antecipado_em ? { data_liberacao_comercial: opl.data_liberacao_comercial || opl.fat_antecipado_em } : {}),
    }).eq('id', opl.id).eq('status_geral', String(opl._statusReal ?? opl.status_geral)).select('id');
    // 7.54: gravação recusada seguia como "Produção concluída": avisava o vendedor com a OP ainda em produção
    if (erroChk) { alert(`Não foi possível concluir a OP ${opl.opl}: ${erroChk.message}`); return false; }
    if (!gravada?.length) { alert(`Não foi possível concluir a OP ${opl.opl}: ela mudou de etapa desde que a lista foi lida. Nada foi gravado.`); fetchAll(); return false; }
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: comRoteiro(`Producao concluida; ${oQueVemDepoisDaProducao(statusNovo)}. Tempo: ${tempo ? tempo.toFixed(1) + 'h' : '—'}.`),
      status_anterior: opl.status_geral, status_novo: statusNovo,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    await registrarAndamento(opl, `Produção concluída. A OP ${oQueVemDepoisDaProducao(statusNovo)}.`);
    fetchAll();
    return true;
  };

  const iniciarRetrabalho = (opl: Opl) => umaVez('retr-ini-' + opl.id, async () => {
    const agora = new Date().toISOString();
    const { error: erroRet } = await supabase.from('oples').update({
      status_geral: 'Em Retrabalho',
      data_inicio_retrabalho: agora,
      pausado: false, data_pausa: null, tempo_pausado_horas: 0,
    }).eq('id', opl.id);
    if (erroRet) { alert(`Não foi possível iniciar o retrabalho da OP ${opl.opl}: ${erroRet.message}`); return; }   // 7.54
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: `Retrabalho iniciado. Motivo CQ: ${opl.obs_reprovacao_cq || '—'}`,
      status_anterior: 'Retrabalho', status_novo: 'Em Retrabalho',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    await registrarAndamento(opl,
      `Retrabalho iniciado${opl.obs_reprovacao_cq ? '. Motivo apontado pelo CQ: ' + opl.obs_reprovacao_cq : ''}.`);
    fetchAll();
  })();

  const concluirRetrabalho = (opl: Opl) => umaVez('retr-fim-' + opl.id, async () => {
    const statusNovo = statusAposProducao(opl);
    if (!await confirmar(`Concluir o retrabalho da OP ${opl?.opl || ''}? Ela ${oQueVemDepoisDaProducao(statusNovo)}.`)) return;
    const agora = new Date().toISOString();
    const inicio = opl.data_inicio_retrabalho ? new Date(opl.data_inicio_retrabalho) : null;
    const tempo = inicio ? Math.max(0, horasUteis(inicio, new Date()) - (Number(opl.tempo_pausado_horas) || 0)) : null;
    const { error: erroRet } = await supabase.from('oples').update({
      status_geral: statusNovo,
      tempo_retrabalho_horas: tempo,
      obs_reprovacao_cq: null,
      pausado: false, data_pausa: null, tempo_pausado_horas: 0,
    }).eq('id', opl.id);
    if (erroRet) { alert(`Não foi possível concluir o retrabalho da OP ${opl.opl}: ${erroRet.message}`); return; }   // 7.54: apagava o motivo da reprovação só na tela
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Producao',
      evento: `Retrabalho concluido; ${oQueVemDepoisDaProducao(statusNovo)}. Tempo retrabalho: ${tempo ? tempo.toFixed(1) + 'h' : '—'}`,
      status_anterior: 'Em Retrabalho', status_novo: statusNovo,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    await registrarAndamento(opl, `Retrabalho concluído. A OP ${oQueVemDepoisDaProducao(statusNovo)}.`);
    fetchAll();
  })();

  const handleAction = (tipo: string, opl: Opl) => {
    if (tipo === 'box')                setModalBox(opl);
    if (tipo === 'iniciar') {
      setModalIniciar(opl); setRespNome(currentUser?.nome || '');
      setModoExecucao('individual'); setRespNome2(''); setRespId2(null); setEquipeSel(null); setBoxesIniciar(boxesDaOp(opl));
    }
    // 23/12/2026: concluir não tem volta pela Adaptação (sem CQ), então pergunta antes; o lote já perguntava
    // R2 (27/12/2026, D2): o roteiro com etapa sem marcar aparece na pergunta, mas não trava; a trava de clique duplo cobre a leitura antes da pergunta
    if (tipo === 'checklist')          void umaVez('chk-conf-' + opl.id, async () => {
      const { aviso } = await situacaoDoRoteiro(opl, setorDaTela);
      if (await confirmar(`Concluir a produção da OP ${opl.opl}? Ela segue para a próxima etapa e não volta por esta tela. Confira o carro antes.${aviso ? '\n\n' + aviso : ''}`)) await liberarChecklist(opl);
    })();
    if (tipo === 'roteiro')            setModalRoteiro(opl);
    if (tipo === 'pausar')             pausarOuRetomar(opl, true);
    if (tipo === 'retomar')            pausarOuRetomar(opl, false);
    if (tipo === 'prioridade')         void definirPrioridade(opl);
    if (tipo === 'devolver')           setModalDevolver(opl);
    if (tipo === 'ver')                setModalVerOpl(opl);
    if (tipo === 'viagem' && opl._viagem) setModalViagem(opl._viagem);
    if (tipo === 'acomp')              setModalAcomp(opl);
    if (tipo === 'iniciar_retrabalho') iniciarRetrabalho(opl);
    if (tipo === 'concluir_retrabalho') concluirRetrabalho(opl);
    if (tipo === 'editar_resp') {
      setModalEditResp(opl);
      setEditModo((opl.modo_execucao as string | null) || 'individual');
      setEditResp1Nome(opl.responsavel_producao || '');
      setEditResp1Id(opl.tecnico_producao_id || null);
      setEditResp2Nome(opl.tecnico_producao_2_nome || '');
      setEditResp2Id(opl.tecnico_producao_2_id || null);
      setEditEquipeSel(opl.equipe_id ? { id: opl.equipe_id, nome: opl.equipe_nome, head_line_nome: opl.responsavel_producao } : null);
    }
    if (tipo === 'gerenciar_equipe') setModalGerenciarEquipe(opl);
  };

  // 26/11/2026 (Fase 4 do plano de endereços): a aba tem endereço (#/producao/agenda…); Produção é a padrão e fica sem nome na barra
  const [abaDaTela, setAbaProducao] = useAbaNoEndereco({ tela: doTelecom ? '' : 'producao' });   // dentro do Telecom a Instalação é uma aba só (o endereço é o da aba do Telecom)
  const abaProducao = doTelecom ? 'producao' : abaDaTela;
  const [maisFiltros, setMaisFiltros] = useState(false);
  const emRetrabalho = opls.filter(o => o.status_geral === 'Retrabalho' || o.status_geral === 'Em Retrabalho');

  // Técnicos únicos presentes na lista atual, para popular o filtro
  const tecnicosDisponiveis = [...new Set(
    opls.map(o => o.modo_execucao === 'equipe' ? o.equipe_nome : o.responsavel_producao).filter(Boolean)
  )].sort();

  // Fila: separa o que é adaptação do que é fabricação para envio. Antes tudo
  // caía junto aqui, inclusive item que só seria separado e enviado.
  // Fluxo vazio conta como 'adaptacao' (OP anterior à regra) — ver FluxoEntrega.ts.
  const contaFila = (f: string) =>
    f === 'serralheria' ? opls.filter(temSerralheria).length
                        : opls.filter(o => filaDaOp(o) === f).length;

  // ── ANDAMENTO AUTOMÁTICO ────────────────────────────────────────────────
  // O gerente de produção precisa atualizar muita OP em pouco tempo, e o
  // vendedor precisa saber o que dizer ao cliente. Os dois só se resolvem
  // juntos se a informação sair da AÇÃO, não de um texto que alguém tem que
  // lembrar de escrever: quem inicia, conclui ou fecha a serralheria já disse
  // o que aconteceu — o sistema é que registra e avisa.
  //
  // O número que motivou isto: das 89 OPs na fila de produção, ZERO tinham
  // acompanhamento registrado; a produção escreveu 1 acompanhamento na
  // história inteira do sistema. Pedir mais digitação não ia mudar isso.
  const registrarAndamento = async (opl: Opl, texto: string) => {
    if (!opl?.opl) return;
    const { error } = await supabase.from('op_acompanhamentos').insert({
      referencia_id:   opl.opl,
      referencia_tipo: 'op',
      referencia_desc: `OP ${opl.opl}`,
      setor:           'Producao',
      texto,
      usuario_id:      String(currentUser?.id || ''),
      usuario_nome:    currentUser?.nome || 'Sistema',
      criado_em:       new Date().toISOString(),
    });
    // Falha em silêncio de propósito: a ação principal (iniciar, concluir)
    // já foi gravada, e travar por causa do recado seria pior.
    if (error) { console.warn('[registrarAndamento]', error.message); return; }
    await notificarEnvolvidosOp({
      ref: opl.opl, texto,
      autorId: currentUser?.id ? String(currentUser.id) : null,
      autorNome: currentUser?.nome || null,
    });
  };

  // Marca/avanca o andamento da serralheria naquela OP. Usa a coluna
  // serralheria_status, que ja existia e estava praticamente sem uso (1 linha).
  const setSerralheria = (opl: Opl, novoStatus: string) => umaVez('serr-' + opl.id, async () => {
    const agora = new Date().toISOString();
    // "Fabricação serralheria com envio": serralheria → ADAPTAÇÃO →
    // embalagem → frete (decidido com o usuário em 13/09). Concluída a
    // serralheria, a OP passa da fila de Fabricação para a de Adaptação,
    // aguardando INICIAR — e sem responsável, porque quem adapta não é quem
    // soldou (o nome anterior fica no histórico). Quando a serralheria é só
    // uma etapa dentro de uma adaptação, nada disso acontece.
    const vaiAdaptar = novoStatus === 'Concluido' && serralheriaSegueParaAdaptacao(opl);
    if (vaiAdaptar && !await confirmar(
      `Concluir a serralheria da OP ${opl.opl}?\n\n` +
      `Como esta venda é "fabricação serralheria com envio", a OP passa para a fila da ADAPTAÇÃO ` +
      `(aguardando iniciar). Depois da adaptação vai para embalagem e frete.`)) return;

    const upd: OplUpdate = { serralheria_status: novoStatus };
    if (vaiAdaptar) {
      Object.assign(upd, {
        status_geral: 'Aguardando Inicio Producao',
        responsavel_producao: null, tecnico_producao_id: null,
        tecnico_producao_2_id: null, tecnico_producao_2_nome: null,
        equipe_id: null, equipe_nome: null, modo_execucao: null,
        data_inicio_producao: null, pausado: false, data_pausa: null, tempo_pausado_horas: 0,
      });
    }
    const { error: erroSerr } = await supabase.from('oples').update(upd).eq('id', opl.id);
    // 7.54: gravação recusada seguia como serralheria concluída (e passava a OP para a fila da Adaptação só na tela)
    if (erroSerr) { alert(`Não foi possível atualizar a serralheria da OP ${opl.opl}: ${erroSerr.message}`); return; }

    const logs: LogMovimentacaoInsert[] = [{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Serralheria',
      evento: `Serralheria: ${novoStatus} (${motivoSerralheria(opl)})`,
      status_anterior: opl.serralheria_status || '—', status_novo: novoStatus,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }];
    if (vaiAdaptar) {
      const quem = (opl.modo_execucao === 'equipe' ? opl.equipe_nome : opl.responsavel_producao) || null;
      logs.push({
        opl_id: opl.id, numero_opl: opl.opl, setor: 'Serralheria',
        evento: `Serralheria concluída — OP passou para a fila da Adaptação (aguardando iniciar).${quem ? ' Responsável na serralheria: ' + quem + '.' : ''}`,
        status_anterior: opl.status_geral, status_novo: 'Aguardando Inicio Producao',
        usuario_nome: currentUser?.nome, data_hora: agora,
      });
    }
    await supabase.from('logs_movimentacao_opl').insert(logs);

    if (vaiAdaptar) {
      await registrarAndamento(opl,
        'Serralheria concluída. A OP seguiu para a adaptação; depois vai para embalagem e envio.');
    }
    fetchAll(true);
  })();

  const oplsFiltradas = opls.filter(o => {
    if (filaAtiva === 'serralheria') { if (!temSerralheria(o)) return false; }
    else if (filaAtiva !== 'todas' && filaDaOp(o) !== filaAtiva) return false;
    if (filtroStatus !== 'Todos' && o.status_geral !== filtroStatus) return false;
    if (filtroTecnico !== 'Todos') {
      const tec = o.modo_execucao === 'equipe' ? o.equipe_nome : o.responsavel_producao;
      if (tec !== filtroTecnico) return false;
    }
    if (filtroCliente.trim() && !combinaBusca(o.cliente_nome, filtroCliente)) return false;
    if (filtroEntregaDe && (!o.data_prevista_entrega || o.data_prevista_entrega < filtroEntregaDe)) return false;
    if (filtroEntregaAte && (!o.data_prevista_entrega || o.data_prevista_entrega > filtroEntregaAte)) return false;
    if (filtroBusca.trim() && !combinaBusca([o.opl, o.chassi, o.cliente_nome], filtroBusca)) return false;
    return true;
  });
  // Mesmo destaque usado em outras telas — linha fica com a lateral amarela
  // quando a OP tem alteração não vista por este usuário (ver AuditSystem.tsx).
  const { naoLidoSet: oplsNaoLidas } = useUnreadMap('oples', oplsFiltradas.map(o => o.id), currentUser);

  const filtrosAtivos = filtroBusca || filtroStatus !== 'Todos' || filtroTecnico !== 'Todos' || filtroCliente || filtroEntregaDe || filtroEntregaAte;
  const limparFiltros = () => {
    setFiltroBusca(''); setFiltroStatus('Todos'); setFiltroTecnico('Todos');
    setFiltroCliente(''); setFiltroEntregaDe(''); setFiltroEntregaAte('');
  };

  const qtdMkt = opls.filter(o => o.liberado_divulgacao && o.status_geral === 'Em Producao').length;

  // ── Visual novo (etapa 5, 25/12/2026): Quadro (a de partida), Lista, Tabela e Demandas e histórico olham a MESMA lista já filtrada ──
  const hoje = hojeISO();
  const ctx: ContextoDaProducao = { onAction: handleAction, onSerralheria: setSerralheria, currentUser, lendo: loading, setor: setorDaTela };
  const semOps = erroLeitura && !opls.length ? 'Não foi possível ler: veja o aviso no alto.' : opls.length === 0 ? 'Nenhuma OP em produção no momento.' : 'Nenhuma OP encontrada para os filtros aplicados.';
  const alternarLote = (id: string) => setLotesExpandidos(p => ({ ...p, [id]: !p[id] }));
  const marcarTodas = (irmaos: Opl[]) => setSelecionados(prev => {
    const novo = new Set(prev), todas = irmaos.every(o => prev.has(o.id));
    irmaos.forEach(o => { if (todas) novo.delete(o.id); else novo.add(o.id); });
    return novo;
  });
  const linhaDaLista = (i: ItemDaProducao) => i.tipo === 'op'
    ? <ItemVn codigo={<span className={i.doLote ? 'acn-pcp-unidade' : undefined}>{i.o.opl}</span>} selo={<SeloDaEntrega prazo={i.o.data_prevista_entrega} hoje={hoje} />} titulo={i.o.cliente_nome || '—'}
        sub={`${i.o.modelo || i.o.tipo_projeto || 'sem modelo'} · ${resumoDaOp(i.o, carroDaOp(i.o)?.texto)}`}
        extra={<AvisosDaLinha avisos={[
          !!i.o.pausa_comercial_em && { texto: 'pausada pelo Comercial', tom: 'ruim' },
          !!i.o.saida_conjunta_id && { texto: 'saída conjunta' },
          ehOpDeGarantia(i.o) && { texto: 'garantia', tom: 'ruim' },
          (i.o.status_geral === 'Retrabalho' || i.o.status_geral === 'Em Retrabalho') && { texto: 'reprovada no CQ', tom: 'ruim' },
          !quemExecuta(i.o) && { texto: 'sem responsável', tom: 'atencao' },
          i.o.prioridade_dia != null && { texto: `${i.o.prioridade_dia}º no dia` },
          !!i.o.liberado_divulgacao && { texto: 'autorização de marketing' },
          oplsNaoLidas.has(String(i.o.id)) && { texto: 'alterada desde que você viu' },
        ]} />} />
    : <ItemVn codigo={i.base} selo={<SeloDaEntrega prazo={i.irmaos.map(o => o.data_prevista_entrega).filter(Boolean).sort()[0]} hoje={hoje} />} titulo={i.irmaos[0].cliente_nome || '—'} sub={resumoDoLote(i.irmaos)}
        extra={<AvisosDaLinha avisos={[i.irmaos.some(o => oplsNaoLidas.has(String(o.id))) && { texto: 'alterada desde que você viu' }]} />} />;
  const detalheDaLista = (i: ItemDaProducao) => {
    if (i.tipo === 'lote') {
      const irmaos = i.irmaos.map(o => opls.find(x => x.id === o.id)).filter((o): o is Opl => !!o);
      const unidades = irmaos.length ? irmaos : i.irmaos;
      return <DetalheDoLoteDaProducao base={i.base} irmaos={unidades} hoje={hoje} naFila={irmaos.length > 0} lendo={loading} todasMarcadas={unidades.every(o => selecionados.has(o.id))} onMarcar={() => marcarTodas(unidades)}
        onImportar={() => setModalImportarLoteProducao({ base: i.base, irmaos: unidades })} onUnidade={o => { if (!irmaos.length) { handleAction('ver', o); return; }   // o lote já saiu da fila: a unidade só existe na janela da OP
          setLotesExpandidos(p => ({ ...p, [idDoItem(i)]: true })); setEscolhido('op:' + o.id); }} />;
    }
    // o filtro pode esconder a OP escolhida: vale a linha de AGORA da fila, e a que já saiu dela fica sem botão
    const agora = opls.find(x => x.id === i.o.id);
    const lote = itensDaColuna(oplsFiltradas, i.coluna, hoje).find(x => x.tipo === 'lote' && x.irmaos.some(o => o.id === i.o.id));
    return <DetalheDaProducao o={agora || i.o} ctx={ctx} hoje={hoje} naFila={!!agora} naoLida={oplsNaoLidas.has(String(i.o.id))} aoVoltarAoLote={lote ? () => setEscolhido(idDoItem(lote)) : undefined} />;
  };

  const temFaixa = !!erroLeitura || esperandoOutroSetor.length > 0 || esperandoViagem.length > 0 || emRetrabalho.length > 0 || qtdMkt > 0;
  const faixas = temFaixa && (
    <div className="acn-pcp-faixas">
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível ler as OPs da Produção ({erroLeitura}). Isso não quer dizer que não haja OP na fila{opls.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      {/* ALERTA RETRABALHO */}
      {emRetrabalho.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno variante="perigo-sec" onClick={() => handleAction('ver', emRetrabalho[0])}>Ver OP</Botao>}>
          <b>{emRetrabalho.length} OP(s) reprovada(s) pelo CQ</b> — aguardando ou em retrabalho. O motivo está na OP.
        </Faixa>
      )}
      {esperandoOutroSetor.length > 0 && (
        <Faixa tom="info">
          {esperandoOutroSetor.length === 1 ? '1 OP mista tem' : esperandoOutroSetor.length + ' OPs mistas têm'} a parte de {setorDaTela === SETOR_TELECOM ? 'rádio (Telecom)' : 'adaptação'} concluída e {esperandoOutroSetor.length === 1 ? 'espera' : 'esperam'} a outra parte para seguir adiante: {esperandoOutroSetor.map((o) => o.opl).join(', ')}.
        </Faixa>
      )}
      {esperandoViagem.length > 0 && (
        <Faixa tom="info">
          {esperandoViagem.length === 1 ? '1 OP de Adaptação externa espera' : esperandoViagem.length + ' OPs de Adaptação externa esperam'} a aprovação da viagem para chegar{esperandoViagem.length === 1 ? '' : 'em'} aqui: {esperandoViagem.map((o) => o.opl).join(', ')}.
        </Faixa>
      )}
      {/* ALERTA MKT */}
      {qtdMkt > 0 && (
        <Faixa tom="marca" icone={mdiCameraOutline}>
          <b>{qtdMkt} OP(s) em produção com autorização do Marketing</b> — momento ideal para registro. Avise o Marketing para agendar foto/vídeo.
        </Faixa>
      )}
    </div>
  );

  // no celular a etapa e o técnico ficam em "Mais filtros", senão a barra toma metade da tela
  const etapaETecnico = (
    <>
      <select className="acn-input acn-prod-f-status" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)} aria-label="Status">
        <option value="Todos">Status: Todos</option>
        <option value="Aguardando Inicio Producao">Aguardando Início Produção</option>
        <option value="Em Producao">Em Produção</option>
      </select>
      <select className="acn-input acn-prod-f-tecnico" value={filtroTecnico} onChange={e=>setFiltroTecnico(e.target.value)} aria-label="Técnico / Equipe">
        <option value="Todos">Técnico: Todos</option>
        {tecnicosDisponiveis.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
    </>
  );
  const filtroEscondido = filtroCliente || filtroEntregaDe || filtroEntregaAte || (celular && (filtroStatus !== 'Todos' || filtroTecnico !== 'Todos'));
  const comFiltros = visao !== 'demandas';
  const barra = (
    <div className="acn-pcp-topo acn-adp-topo" data-aberta={visao === 'lista' && escolhido ? '' : undefined}>
      <BarraVn direita={<VisaoVn ativo={visao} onChange={setVisao} itens={VISOES_DA_PRODUCAO.map(v => ({ id: v.id, rotulo: v.rotulo, contagem: v.id === 'demandas' ? (nDemandas + nAnalises) || undefined : undefined }))} />}>
        {comFiltros && <>
          <BuscaVn valor={filtroBusca} onChange={setFiltroBusca} dica="OP, chassi ou cliente" />
          {!celular && etapaETecnico}
          <Botao pequeno variante={maisFiltros || filtroEscondido ? 'secundario' : 'discreto'} icone={mdiFilterVariant}
            onClick={() => setMaisFiltros(v => !v)} aria-expanded={maisFiltros}>Mais filtros</Botao>
          {filtrosAtivos && <Botao pequeno variante="discreto" icone={mdiClose} onClick={limparFiltros}>Limpar filtros</Botao>}
          <span className="acn-ajuda acn-num" data-teste="resumo-da-fila">{oplsFiltradas.length !== opls.length ? `${oplsFiltradas.length} de ${opls.length}` : opls.length} OPs na fila{emRetrabalho.length > 0 ? ` · ${emRetrabalho.length} em retrabalho` : ''}{qtdMkt > 0 ? ` · ${qtdMkt} com autorização de marketing` : ''}</span>
          {/* Filas — separam adaptação de fabricação e de envio. Item que só
              será separado e enviado não polui mais a fila de quem adapta. */}
          {!doTelecom && <div className="acn-filtros"><Chips rotulo="Fila" ativo={filaAtiva} onChange={setFilaAtiva}
            itens={([
              ['adaptacao',  'Adaptação',  'Veículos adaptados aqui ou pela nossa equipe no local'],
              ['fabricacao', 'Fabricação', 'Serralheria fabricando o item inteiro; ao concluir, passa para a Adaptação, depois embalagem e frete'],
              ['envio',      'Envio',      'Não passa por produção — só separar, embalar e enviar'],
              ['serralheria','Serralheria','Tudo que passa pela serralheria: carretinhas inteiras e etapa dentro de adaptações'],
              ['todas',      'Todas',      'Mostra as três filas juntas'],
            ] as const).map(([v, rotulo, titulo]) => ({ id: v, rotulo, titulo, contagem: v === 'todas' ? opls.length : contaFila(v) }))} /></div>}
        </>}
      </BarraVn>
      {comFiltros && maisFiltros && (
        <div className="acn-adp-mais">
          {celular && etapaETecnico}
          <label>Cliente <input id="prod-f-cliente" className="acn-input" value={filtroCliente} onChange={e=>setFiltroCliente(e.target.value)} placeholder="Nome do cliente..." /></label>
          <label>Entrega prevista de <input id="prod-f-de" className="acn-input" type="date" value={filtroEntregaDe} onChange={e=>setFiltroEntregaDe(e.target.value)} /></label>
          <label>até <input id="prod-f-ate" className="acn-input" type="date" value={filtroEntregaAte} onChange={e=>setFiltroEntregaAte(e.target.value)} /></label>
        </div>
      )}
    </div>
  );

  const tabela = (
    <div className="acn-rolagem acn-prod-tabela">
      {loading ? <div className="acn-empty">Carregando...</div> : oplsFiltradas.length === 0 ? <div className="acn-empty">{semOps}</div> : (
        <table className="acn-tabela">
          <thead><tr>
            <th className="acn-prod-th-chk"></th><th>OP</th><th>Veículo e cliente</th><th>Entrega</th><th>Responsável</th><th>Status</th><th className="acn-dir">Ações</th>
          </tr></thead>
          <tbody>
            {itensDaTabela(oplsFiltradas).map(item => {
              const linha = (o: Opl) => <OplRow key={o.id} o={o} ctx={ctx} selecionado={selecionados.has(o.id)} onToggleSelecionar={toggleSelecionar} naoLido={oplsNaoLidas.has(String(o.id))} />;
              if (item.irmaos.length === 1) return linha(item.irmaos[0]);
              const expandido = !!lotesExpandidos[item.base];
              return (
                <React.Fragment key={item.base}>
                  <tr className={item.irmaos.some(o => oplsNaoLidas.has(String(o.id))) ? 'acn-linha-nova' : 'acn-linha-marca'}>
                    <td className="acn-centro">
                      <input type="checkbox" checked={item.irmaos.every(o => selecionados.has(o.id))} title="Selecionar todas as unidades deste lote" onChange={() => marcarTodas(item.irmaos)} />
                    </td>
                    <td>
                      <div className="acn-duas">
                        <span className="acn-mono acn-forte">{item.base}</span>
                        <small>Lote · {item.irmaos.length} unidades</small>
                      </div>
                    </td>
                    <td colSpan={4}><div className="acn-selos"><SelosDoLote irmaos={item.irmaos} /></div></td>
                    <td>
                      <div className="acn-acoes-linha">
                        <Botao pequeno variante="secundario" icone={expandido ? mdiChevronUp : mdiChevronDown} onClick={() => alternarLote(item.base)}>
                          {expandido ? 'Ocultar unidades' : 'Ver unidades'}
                        </Botao>
                        <MenuAcoes itens={[{ rotulo: 'Importar técnicos/equipes', icone: mdiTrayArrowDown,
                          onClick: () => setModalImportarLoteProducao({ base: item.base, irmaos: item.irmaos }) }]} />
                      </div>
                    </td>
                  </tr>
                  {expandido && item.irmaos.map(linha)}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );

  const quemInicia = { modo: modoExecucao, onModo: setModoExecucao, nome1: respNome, nome2: respNome2, equipe: equipeSel, onEquipe: setEquipeSel,
    onNome1: (nome: string, id: string | null) => { setRespNome(nome); setRespId(id); }, onNome2: (nome: string, id: string | null) => { setRespNome2(nome); setRespId2(id); } };
  const quemEdita = { modo: editModo, onModo: setEditModo, nome1: editResp1Nome, nome2: editResp2Nome, equipe: editEquipeSel, onEquipe: setEditEquipeSel,
    onNome1: (nome: string, id: string | null) => { setEditResp1Nome(nome); setEditResp1Id(id); }, onNome2: (nome: string, id: string | null) => { setEditResp2Nome(nome); setEditResp2Id(id); } };
  const fecharInicio = () => { setModalIniciar(null); setBoxesIniciar([]); };

  const naFila = abaProducao === 'producao';
  return (
    <>
    <MolduraDaProducao doTelecom={doTelecom} rola={naFila ? visao === 'tabela' || visao === 'demandas' || (celular && visao === 'quadro') : abaProducao !== 'veicular'}
      abas={!doTelecom && (
        <AbasVn ativa={abaProducao} onChange={setAbaProducao} itens={[
          { id:'producao', rotulo:'Produção', icone: mdiCogOutline, contagem: jaLeu ? opls.length : null },
          { id:'veicular', rotulo:'SAC veicular', icone: mdiCarWrench },
          { id:'agenda',   rotulo:'Agendamentos', icone: mdiCalendarMonthOutline },
          { id:'voucher',  rotulo:'Voucher', icone: mdiTicketPercentOutline },
          { id:'equipes',  rotulo:'Equipes', icone: mdiTagOutline },
        ]} />
      )}
      barra={naFila && <>{faixas}{barra}</>}>
      {abaProducao === 'veicular' && <PainelSacVeicular currentUser={currentUser} />}
      {abaProducao === 'agenda' && <CalendarioManutencao currentUser={currentUser} />}
      {abaProducao === 'voucher' && <VoucherServicos currentUser={currentUser} />}
      {abaProducao === 'equipes' && <EquipesSection currentUser={currentUser} />}
      {naFila && visao === 'quadro' && (!jaLeu && !erroLeitura ? <div className="acn-empty">Carregando...</div>
        : <ProducaoKanban opls={oplsFiltradas} ctx={ctx} naoLidas={oplsNaoLidas} vazio={erroLeitura && !opls.length ? 'Não lida' : 'Nenhuma OP'} abertos={lotesExpandidos} onAlternarLote={alternarLote} onImportarLote={setModalImportarLoteProducao} />)}
      {naFila && visao === 'lista' && (
        <ListaDetalhe<ItemDaProducao> itens={jaLeu ? itensDaLista(oplsFiltradas, lotesExpandidos, hoje) : []} chave={idDoItem} escolhido={escolhido} onEscolher={setEscolhido} rotulo="fila"
          grupos={COLUNAS} grupoDe={i => i.coluna} linha={linhaDaLista} detalhe={detalheDaLista}
          ladoDaLinha={i => i.tipo === 'lote' && (
            <Botao variante="discreto" pequeno icone={lotesExpandidos[idDoItem(i)] ? mdiChevronUp : mdiChevronDown} title={lotesExpandidos[idDoItem(i)] ? 'Ocultar unidades' : `Ver ${i.irmaos.length} unidades`}
              aria-label={lotesExpandidos[idDoItem(i)] ? `Ocultar as unidades do lote ${i.base}` : `Ver as ${i.irmaos.length} unidades do lote ${i.base}`} aria-expanded={!!lotesExpandidos[idDoItem(i)]} onClick={() => {
                // recolher o lote com uma unidade dele aberta ao lado leva ao lote: ela sairia da lista sem ter mudado de situação
                if (lotesExpandidos[idDoItem(i)] && i.irmaos.some(o => escolhido === 'op:' + o.id)) setEscolhido(idDoItem(i));
                alternarLote(idDoItem(i));
              }} />
          )}
          aviso={!jaLeu && !erroLeitura ? <div className="acn-empty">Carregando...</div> : !oplsFiltradas.length && <div className="acn-empty">{semOps}</div>}
          semEscolha={oplsFiltradas.length ? 'Escolha uma OP da fila para ver a situação dela e o próximo passo.' : ' '} />
      )}
      {naFila && visao === 'tabela' && tabela}
      {/* os quadros do setor ficam sempre lendo (é deles o número em "Demandas e histórico"); aparecem na visão deles e, como sempre foi, embaixo da Tabela */}
      {naFila && (
        <div className="acn-adp-apoio" hidden={visao !== 'demandas' && visao !== 'tabela'}>
          <AnaliseWidget setor="Producao" currentUser={currentUser} onContagem={setNAnalises} />
          <DemandasSetorWidget setor="Producao" cor="#7c3aed" currentUser={currentUser} onContagem={setNDemandas} aoAbrirPorRecado={() => setVisao('demandas')} />
          {visao === 'demandas' ? <OplMovimentadas key="aberto" setor="Producao" aberto /> : visao === 'tabela' && <OplMovimentadas key="fechado" setor="Producao" />}
          <DemandaFooter setor="Producao" />
        </div>
      )}
    </MolduraDaProducao>

    {naFila && <>
      {/* INICIAR: a equipe (ou o técnico) e o BOX em que o carro está */}
      {modalIniciar && (
        <JanelaVn nome="Iniciar produção" tamanho="pequena" titulo={`Iniciar produção — OP ${modalIniciar.opl}`} sub={`Tipo: ${modalIniciar.tipo_projeto || '—'} · Chassi: ${modalIniciar.chassi || '—'}`} onFechar={fecharInicio}
          rodape={<><Botao variante="primario" icone={mdiPlay} onClick={iniciarProducao}>Iniciar produção</Botao><Botao variante="secundario" onClick={fecharInicio}>Cancelar</Botao></>}>
          <div className="acn-pcp-campos">
            <SeriaisDaOp texto={modalIniciar.seriais_equipamentos} />
            {modalIniciar.liberado_divulgacao && (
              <Faixa tom="marca" icone={mdiCameraOutline}><strong>OP liberada para divulgação pelo Marketing.</strong> Avise o MKT.</Faixa>
            )}
            <QuemExecuta {...quemInicia} colaboradores={colaboradoresList} equipes={equipes} erroEquipes={erroEquipes} relerEquipes={fetchEquipes} focar />
            {/* BOX do carro (16/11/2026): obrigatório ao iniciar; mais de um se o veículo é grande */}
            <div>
              <label className="acn-label">BOX em que o carro está</label>
              <SeletorDeBoxes valores={boxesIniciar} onChange={setBoxesIniciar} ocupacao={ocupacaoDosBoxes(opls, modalIniciar.id)} />
            </div>
          </div>
        </JanelaVn>
      )}

      {/* BOX DO CARRO */}
      {modalBox && <ModalBoxDaOp opl={modalBox} opls={opls} currentUser={currentUser} onClose={()=>setModalBox(null)} onSaved={()=>fetchAll(true)} />}

      {/* EDITAR RESPONSÁVEL */}
      {modalEditResp && (
        <JanelaVn nome="Editar responsável" tamanho="pequena" titulo={`Editar responsável — OP ${modalEditResp.opl}`} onFechar={() => setModalEditResp(null)}
          sub={<>Atual: {modalEditResp.responsavel_producao || '—'}{modalEditResp.tecnico_producao_2_nome && ` + ${modalEditResp.tecnico_producao_2_nome}`}{modalEditResp.equipe_nome && ` · Equipe: ${modalEditResp.equipe_nome}`}</>}
          rodape={<><Botao variante="primario" onClick={editarResponsavel}>Salvar alteração</Botao><Botao variante="secundario" onClick={()=>setModalEditResp(null)}>Cancelar</Botao></>}>
          <div className="acn-pcp-campos"><QuemExecuta {...quemEdita} colaboradores={colaboradoresList} equipes={equipes} erroEquipes={erroEquipes} relerEquipes={fetchEquipes} /></div>
        </JanelaVn>
      )}

      {/* MODAL EQUIPE DA OP — adaptação e serralheria (EquipeDaOp.tsx) */}
      {modalGerenciarEquipe && (
        <EquipeDaOpModal opl={modalGerenciarEquipe} currentUser={currentUser}
          aoFechar={()=>setModalGerenciarEquipe(null)} />
      )}

      {/* A viagem da OP de Adaptação externa: a Adaptação preenche a equipe, o veículo e o km */}
      {modalViagem && <EditorDeViagem key={modalViagem.id} inicial={modalViagem} currentUser={currentUser} aoFechar={() => setModalViagem(null)} aoSalvar={() => { setModalViagem(null); fetchAll(true); }} />}

      {/* MODAL VER OPL */}
      {modalVerOpl && <OplDetalheModal opl={modalVerOpl} onClose={()=>setModalVerOpl(null)} currentUser={currentUser} />}
      {modalRoteiro && <JanelaDoRoteiro opl={modalRoteiro} setor={setorDaTela} currentUser={currentUser} onClose={() => setModalRoteiro(null)} />}

      {modalImportarLoteProducao && (
        <ModalImportarTecnicosEquipe
          base={modalImportarLoteProducao.base}
          irmaos={modalImportarLoteProducao.irmaos}
          equipes={equipes}
          colaboradoresList={colaboradoresList}
          currentUser={currentUser}
          gravar={gravarNaOpOuParte}
          onClose={()=>setModalImportarLoteProducao(null)}
          onImportado={()=>{fetchAll();setSelecionados(new Set());}}
        />
      )}

      {/* BARRA DE AÇÃO EM LOTE — seleção livre por checkbox, não precisa ser do mesmo lote/base */}
      {selecionados.size > 0 && (
        <div className="acn-vn acn-barra-selecao">
          <strong className="acn-num">{selecionados.size} selecionada{selecionados.size!==1?'s':''}</strong>
          <Botao pequeno variante="secundario" icone={mdiTrayArrowDown}
            onClick={()=>setModalImportarLoteProducao({base:'Seleção', irmaos: opls.filter((o)=>selecionados.has(o.id))})}>
            Atribuir técnicos/equipes
          </Botao>
          <Botao pequeno variante="secundario" icone={mdiCheckAll} disabled={aplicandoIniciarLote} onClick={liberarChecklistEmLote}>
            {aplicandoIniciarLote ? 'Aplicando...' : 'Concluir em lote'}
          </Botao>
          <Botao pequeno variante="primario" icone={mdiPlay} disabled={aplicandoIniciarLote} onClick={iniciarProducaoEmLote}>
            {aplicandoIniciarLote ? 'Aplicando...' : 'Iniciar produção em lote'}
          </Botao>
          <Botao pequeno variante="discreto" icone={mdiClose} onClick={()=>setSelecionados(new Set())}>Limpar seleção</Botao>
        </div>
      )}

      {/* Devolver ao PCP (4.2, D7): a mesma porta do Almoxarifado, com categoria, registro e aviso. Na OP mista a tela mostra a parte do setor: a gravação confere a etapa REAL da OP */}
      {modalDevolver && (
        <ModalDevolverOp opl={{ ...modalDevolver, status_geral: modalDevolver._statusReal ?? modalDevolver.status_geral }} setorOrigem={doTelecom ? 'Telecom' : 'Produção'} destinos={['pcp']}
          currentUser={currentUser} onClose={() => setModalDevolver(null)} onFeito={() => { setModalDevolver(null); fetchAll(); }} />
      )}

      {/* MODAL ACOMPANHAMENTO DA OP */}
      {modalAcomp && (
        <OplAcompModal
          referenciaId={modalAcomp.opl || String(modalAcomp.id)}
          referenciaDesc={`OP ${modalAcomp.opl || '—'}`}
          referenciaType="op"
          setor="Producao"
          currentUser={currentUser}
          sugestoes={RECADOS_PRODUCAO}
          onClose={() => setModalAcomp(null)}
        />
      )}
    </>}
    </>
  );
}
