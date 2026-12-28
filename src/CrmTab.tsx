import { lerTudo } from './LerPaginado';
import { useState, useEffect, useRef, useCallback } from 'react';
import { baseOplDe } from './BaseDoLote';
import { gravarOPSeNaEtapa } from './GravarSeNaEtapa';
import { bancoCrm as supabase } from './banco';
import { anexarValoresDasOps, anexarValoresDaOp } from './OpValores';
import { hidratarImagens, limparParaGravar } from './ImagensDeTexto';   // 26/11/2026 (plano do bucket privado, B4b)
import { ColaboradorSelect } from './ColaboradorSelect';
import { DEPTOS } from './RhDepartamentos';
import { ClienteAutocomplete } from './ClienteUtils';
import ContactosSection from './ContactosSection';
import { conferirContatoDoCard, mensagemContatoDoCard, conferirContatoDeLicitacao } from './ContatoObrigatorio';
import Linkify from './Linkify';
import { ModalSolicitarAnalise, carregarAnalisePorOrigem } from './AnaliseWidget';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import RichTextInput, { pareceHtmlFormatado, htmlSeguro, limparHtml } from './RichTextInput';
import NovaOpOsModal from './NovaOpOsModal';
import OplAcompModal from './OplAcompModal';
import { OplDetalheModal, dividirValorEmUnidades } from './AcnTabShared';
import { podeEditarOplCompleta, ModalOplComercial, CAMPOS_OPL_COMERCIAL } from './OplEdicao';
import { aplicarNoLote, lerOutrasUnidadesDoLote, camposDoLote, textoDoResultadoLote, loteComProblema, STATUS_FECHADOS_PARA_LOTE } from './EdicaoDeLote';
import { loteTemEnvioEProducao, ehUnidadeDeEnvio } from './FluxoMisto';
import { documentoParaGravar, formatarDocumento, erroDoDocumentoDoCliente } from './ClienteDocumentoOp';   // 27/11/2026
import { logChange, useUnreadChanges, useUnreadMap, useMarkAsRead } from './AuditSystem';
import { calcItem } from './FormacaoPrecosTab';
import { estruturaFormacao } from './FormacaoCalculo';
import { useCelular, useToque, ehCelular } from './Celular';
import { AbasVn, BarraVn, BuscaVn, CartaoVn, SeloVn, TelaVn } from './VisualNovo';   // visual novo (etapa 15, 26/12/2026)
import { comoBotao } from './VisualNovoPaineis';
import { JanelaVn } from './VisualNovoJanela';
import { ehVisaoDasOps, lembrarVisao, visaoLembrada } from './CrmLista';
import './visual-novo-op.css';
import './visual-novo-pcp.css';
import './visual-novo-adaptacao.css';
import './visual-novo-comercial.css';
import { useModoSplit } from './ModoSplit';
import AgendaWidget from './AgendaWidget';
import { VinculoPicker } from './VinculoPicker';
import { ModalSolicitarCompra } from './SolicitacaoCompra';
import { useMarkupDaTela, FaixaDoMarkup, MarkupBarraDistribuicao, OPCOES_FAIXA_MARKUP, faixaDoProcesso, TIPOS_NEGOCIO_CRM, BANDA_MARKUP_PADRAO } from './MarkupTermometro';
import { Chips, Botao, Faixa, Selo, hojeISO } from './Interface';
import { lerEntregasDosPedidos } from './ComprasEntregas';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import Icone from './Icone';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { mdiWrenchOutline, mdiPlus, mdiGavel, mdiChevronUp, mdiChevronDown, mdiPencilOutline, mdiViewColumnOutline, mdiCalendarMonthOutline, mdiHistory, mdiChartBar, mdiCardAccountDetailsOutline, mdiClose, mdiCalendarClockOutline, mdiFilterVariant, mdiBankOutline, mdiAccountOutline, mdiCalendarOutline, mdiClockOutline, mdiTimerSand, mdiCheck, mdiBriefcaseOutline, mdiContentSaveOutline, mdiPhoneOutline, mdiDomain, mdiAlertOutline, mdiCar, mdiTrophyOutline, mdiLockOutline, mdiCloseCircleOutline, mdiCancel, mdiFileDocumentOutline, mdiArrowDown, mdiAccountSwitchOutline } from '@mdi/js';
import { normalizarBusca, combinaBusca } from './SearchUtils';
import { ehEu } from './QuemFez';   // 24/11/2026 (plano pessoa por ID, U4): "é meu" olha o ID da pessoa, não o nome
import { soEnvio, soTerceiros } from './FluxoEntrega';
import { motivoDaDevolucao } from './ReenvioRegras';
import type { DevolucaoDaOp } from './ReenvioRegras';
import { montarPainelDasOps } from './CrmListaDeOps';
import { montarJanelaDoCard } from './CrmJanelaDoCard';
import { montarQuadroDoCrm } from './CrmQuadro';
import { lerDevolucoes, reenviarDevolvida as reenviarDevolvidaDaOp, reenviarDevolvidasDoLote as reenviarDevolvidasDoLoteDaOp } from './ReenvioDaDevolvida';   // Onda 2 do Almoxarifado, 15/12/2026
import { podeAlterarNumeroOplPv, podeEditarAtualizacao, podePassarCarteira } from './utils/permissoes';
import { EdicaoDeAtualizacao, MarcaAtualizacaoEditada } from './AtualizacaoEditavel';
import { ParticipantesPicker, participantesDe, novosParticipantes, notificarParticipantes } from './Participantes';
import { lerOpsExcluidas } from './ExclusaoDeOp';
import { renomearOpl } from './RenomearOpl';
import { camposQueFaltam, listaEmTexto } from './OpObrigatorios';
import { RespostasEmLote } from './RespostasEmLote';
import { podeResponderSemVeiculo, EVENTO_RESPOSTAS_SALVAS } from './PerguntasDaOpComercial';
import { perguntasSemRespostaDaOp } from './CalculoDaEstrutura';
import { useSinaisDaEstrutura } from './SinaisDaEstruturaTela';   // Onda 3 (3.1, 16/12/2026): o mesmo sinal que o PCP vê, como informação
import { esquecerSinaisDaEstrutura } from './SinaisDaEstruturaDados';
import { conferirCepAntesDeSalvar, cepParaGravar, soDigitosCep } from './Cep';
import { GruposLoteMisto, grupoInicial, validarGrupos, unidadesDosGrupos, type GrupoLote } from './LoteMisto';
import { confirmar, mostrarAviso } from './Feedback';
import { motivoDaTrava, textoDaMudanca, motivoDaNota, camposDaNotaMudados } from './MudancaDeVenda';
import { motivoDoGerente } from './MudancaDeVendaTela';
import { depoisDaMudanca, motivoQueNaoTrocaOFluxo, registrarNoHistorico, type UnidadeMudada } from './MudancaDeVendaDados';
import { CampoTelefone } from './CampoTelefone';
import { cardsEmRisco } from './DataPrometida';
import { ehChaveDaFila, ehEscolhaDeQuem } from './FilaDeOps';   // Onda 5: a lista vira fila
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { podeSairSemGravar, porGravar, temTextoRico } from './PorGravar';
import { useRegistroNoEndereco, lerPorCodigo, consumirDicaDeAbertura } from './RegistroNoEndereco';   // 26/11/2026 (Fase 3 do plano de endereços): o card aberto tem endereço próprio
import { desdeQuandoEmLote, desdeQuandoDaLista, COLUNAS_MARCOS_OP } from './EtapasOp';
import { indicePendencias, travaConclusaoProducao } from './OpPendencias';
import { VeiculoDaOp } from './VeiculoCadastro';
import { centroDisponivel } from './CentroCustoShared';
import { diasParaGravar } from './ChegadaDoVeiculo';
import { CampoMoeda } from './CampoMoeda';
import { numeroOuNulo } from './LerValor';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { ItemDaFormacao, ParamsDaFormacao } from './FormacaoTipos';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { Database } from './banco/tipos.crm';
import { fmtMoeda } from './CrmFormato';
import { isGanho, isFaturado, isDesistencia, isPerdido, portaDaMudanca, portaDoCardNovo, temObrigatorioPendente } from './PortasDoFunil';
import { erroDoPv, temPvValido, pvParaGravar } from './VendaGanha';
import { cardTemOpOuOs, vivasDoCard, avisarVendaSemOp, lerCardsComOpOuOs } from './VendaGanhaDados';
import { lerVendasEsperando, type LeituraDasVendas } from './VendasEsperandoDados';
import { lerPedidosDeCancelamento, retirarPedidos, type LeituraDosPedidos } from './CancelamentoVendaDados';
import { CancelamentosEsperando, useCancelamentoDoCard } from './CancelamentoVendaTela';
import { fraseDasVendas } from './VendasEsperando';
import { PADROES_DA_OP_TELECOM, resumoDasPerdas, motivoDoEncerramento } from './VendasTelecom';
import { FOCOS_DO_QUADRO, passaNoFocoDoQuadro } from './FocoDoQuadro';
import PassarCarteiraTela from './PassarCarteiraTela';
import CamposDoMotivo from './CamposDoMotivo';
import IndicadoresDoComercialTela from './IndicadoresDoComercialTela';
import { erroDaSaida, arrumarMotivo, categoriaDoMotivo, MOTIVO_POR_ENGANO } from './MotivosDePerda';
import { motivoQueNaoDesmembra, numerosDasUnidades, valoresDasUnidades, ajusteDaUnidade, type ValoresDaOp } from './DesmembrarOp';
import { gravarCardNoEstagio, marcarCardMexido } from './GravarDoComercial';
import { copiarOp } from './CopiarOpOs';
import { escolher } from './Feedback';
import { podeDescartarJanela } from './JanelaFecharFora';
import type { CardCrm, Opl, EstagioCrm, VendaCrm, FormDoCard, FormDaVenda, CardOuVazio, PassagemDeCard, ItemDeConferencia, ProgressoDeConferencia, HistoricoCrm, DocumentoDeLicitacao, CampoDeTexto, Temperatura, OpDoCard } from './CrmTipos';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
// Valor cru do banco (número JS, ponto decimal) -> string editável no padrão
// brasileiro (vírgula decimal), pro <input> de valor nunca mostrar/receber um
// "1234.56" que o parser de salvar (que espera formato digitado por humano,
// "." = milhar / "," = decimal) interpretaria errado.
const fmtValorEdit = (v: number | string | null | undefined) =>
  v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtData = (v: string | null) =>
  v ? new Date(v + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
/** Quem devolveu a OP ao Comercial e quando (a linha mais recente do log). */
const VAZIO_OP: FormDoCard = {
  funil: 'venda_direta',
  tipo_licitacao: 'ordinaria',
  titulo: '',
  numero_edital: '',
  orgao: '',
  data_sessao: '',
  hora_sessao: '',
  data_validade_ata: '',
  sub_status: 'andamento',
  empresa_vencedora: '',
  carros_previstos: '',   // coluna Aguardando empenho (23/10/2026): quantos carros o cliente deve empenhar
  valor_registrado: '',
  valor_acn: '',
  numero_pv: '',
  faturamento_empresa: 'ACN',
  cliente_id: null,
  _cliente_nome: '',   // campo temporário — não vai para o banco
  estagio_id: '',
  responsavel_id: null,
  responsavel_nome: '',
  motivo_perda: '',
  // ── contato ──
  nome_contato:   '',
  contato:        '',  // telefone
  contato_email:  '',
  prox_contato:      '',
  hora_prox_contato: '',
  participantes:     [],   // quem mais acompanha o contato (07/10/2026): aparece na agenda/calendário deles
  // ── quadro Lead (Fase 2) ──
  data_aceite_cliente:     '',
  cliente_final:           '',
  numero_proposta:         '',
  veiculo_modelo:          '',
  quantidade:              '',
  local_instalacao:        '',
  data_chegada_veiculo:    '',
  prazo_entrega_producao:  '',
  prazo_entrega_comercial: '',
  ctrl_ordem_servico:        '',
  ctrl_relatorio_fotografico:'',
  ctrl_nao_conformidades:    '',
  ctrl_desenhos:              '',
  ctrl_melhorias:             '',
  ctrl_pop:                   '',
  ctrl_protocolo_viagem:      '',
  ctrl_controle:              '',
  ctrl_data_entrada:          '',
  ctrl_data_saida:            '',
  ctrl_prazo_garantia:        '12 MESES',
};

const VAZIO_VENDA: FormDaVenda = {
  orgao_aderente: '',
  cliente_id: null,
  descricao: '',
  quantidade: '',
  valor_unitario: '',
  valor_total: '',
  status_faturamento: 'pendente',
  numero_nf: '',
  data_faturamento: '',
  operador_id: null,
  operador_nome: '',
  opl_id: null,
  numero_op: '',   // formato XXXX.XXXX
  observacoes: '',
};

// Mesma lista usada na criacao de OP (NovaOpOsModal.tsx) - so os rotulos, que
// e o que fica gravado em oples.tipo_projeto.
const TIPOS_PROJETO_OPL = [
  'Transformacao Veicular Ostensiva',
  'Transformacao Veicular Discreta',
  'Radio',
  'Modulo Expansivel',
  'Venda para Envio',
  'Flutuante',
  'Manutencao',
  'Garantia',
  'Orcamento',
  'Demanda Direta para Engenharia',
  'Reboque',
];


// Monta o estado editável (formOp) a partir de uma linha crua do banco —
// usado em todo lugar que abre o modal de oportunidade, pra garantir que
// valor_registrado/valor_acn sempre entrem no <input> já formatados em
// pt-BR (ver fmtValorEdit acima).
const formOpFromOp = (op: Partial<CardCrm> | null | undefined): FormDoCard => ({
  ...VAZIO_OP, ...op,
  valor_registrado: fmtValorEdit(op?.valor_registrado),
  valor_acn:        fmtValorEdit(op?.valor_acn),
});

// Máscara de formato XXXX.XXXX para número de OP
function mascaraOp(valor: string): string {
  const num = valor.replace(/\D/g, '').slice(0, 8);
  if (num.length <= 4) return num;
  return num.slice(0, 4) + '.' + num.slice(4);
}

// MMAA do mês/ano atual (usado na numeração da OP gerada a partir do PV)
// Padrão do número da OP: A (ACN) ou D (Detech) + PV + "." + ano + mês (ex.: A1651.2609)
function mmaaAtual(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const aa = String(d.getFullYear()).slice(-2);
  return aa + mm;
}

// Mesma máscara XXXX.XXXX, mas preserva um prefixo A/D (OP gerada a partir de PV)
function mascaraOpComLetra(valor: string): string {
  const letraMatch = valor.match(/^[AD]/i);
  const letra = letraMatch ? letraMatch[0].toUpperCase() : '';
  return letra + mascaraOp(valor.slice(letra.length));
}


// ─────────────────────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────────────────────
// Pedido do usuário em 07/10/2026: no kanban, ao lado do nome de cada etapa, o total dos preços formados dos cards daquela coluna. Preço formado do card = total de vendas da formação-alvo dele
// (a vencedora; sem vencedora, a de maior versão — a mesma que o selo de markup usa). Card sem formação não soma.
const totalDaFormacao = (c: { itens?: unknown; parametros_globais?: unknown }): number | null => {
  try { return estruturaFormacao((c.itens || []) as Partial<ItemDaFormacao>[], (c.parametros_globais || {}) as Partial<ParamsDaFormacao>, calcItem).geral.totVendas; } catch { return null; }
};

/** Uma linha das "OPs em aberto": a OP, o lote ou a unidade aberta de dentro do lote. */

export default function CrmTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (Fase 3): saíram as propriedades `autoOpenOpId` e `onAutoOpenConsumed` (o card a abrir quando a lista carregasse): o card abre pelo endereço, `#/crm/card/<código>`, ver `useRegistroNoEndereco` abaixo.
  // ── permissões ──
  const pcrm = currentUser?.permissoes_crm || [];
  const podeVerTotais       = pcrm.includes('totais_vendas')        || currentUser?.perfil === 'Admin';
  const podeVerFaturamentos = pcrm.includes('painel_faturamentos')  || currentUser?.perfil === 'Admin';
  const podeVerRelatorio    = pcrm.includes('relatorio_vendedores') || currentUser?.perfil === 'Admin';
  const podeVer             = podeVerTotais && currentUser?.ver_valores !== false;

  // ── estado principal ──
  // 26/11/2026 (Fase 4 do plano de endereços): as oito abas do CRM (Kanban… Contatos) são UMA barra só e têm endereço (#/crm/agenda…); Kanban é a padrão. `secaoCrm` e `abaInterna`
  // continuam existindo, mas derivados dessa aba: Contatos é a seção própria e as outras sete são o funil. Faturamentos só abre para quem tem a permissão.
  const [abaCrm, setAbaCrm] = useAbaNoEndereco({ tela: 'crm', permitida: (a) => a !== 'faturamentos' || podeVerFaturamentos });
  const secaoCrm: 'funil'|'contatos' = abaCrm === 'contatos' ? 'contatos' : 'funil';
  const [funil, setFunil]           = useState<'licitacao'|'venda_direta'>('venda_direta');
  const [estagios, setEstagios]     = useState<EstagioCrm[]>([]);
  const [ops, setOps]               = useState<CardCrm[]>([]);
  const [itens, setItens]           = useState<ItemDeConferencia[]>([]);
  const [progresso, setProgresso]   = useState<ProgressoDeConferencia[]>([]);
  const [vendas, setVendas]         = useState<VendaCrm[]>([]);
  const [loading, setLoading]       = useState(true);
  const [busca, setBusca]           = useState('');
  const abaInterna = (abaCrm === 'contatos' ? 'kanban' : abaCrm) as 'kanban'|'faturamentos'|'opls'|'relatorio'|'agenda'|'recentes'|'demandas';
  // Celular: kanban mostra uma etapa por vez e o card muda de etapa por "Mover para…" (sem arrastar)
  const celular = useCelular();
  const toque = useToque(); // celular ou tablet: sem arrastar
  const [etapaCel, setEtapaCel] = useState<string | null>(null);
  // 08/12/2026: o quadro ficava abaixo de uma tela inteira de avisos, números e filtros. O aviso do dia abre recolhido; os números se recolhem (no celular já começam assim) e, no celular, os filtros ficam atrás de um botão
  const [verContatosHoje, setVerContatosHoje] = useState(false);
  const [verFiltrosCel, setVerFiltrosCel] = useState(false);
  const [verNumeros, setVerNumeros] = useState<boolean>(() => {
    try { const v = localStorage.getItem('acn:crm:numeros'); if (v) return v === '1'; } catch { /* sem storage: vale o padrão */ }
    return !ehCelular();
  });
  const alternarNumeros = () => setVerNumeros(v => { try { localStorage.setItem('acn:crm:numeros', v ? '0' : '1'); } catch { /* vale só nesta visita */ } return !v; });
  const [recentesCrm, setRecentesCrm] = useState<{ registro_id: string; visualizado_em: string | null }[]>([]);
  const [recentesCrmLoading, setRecentesCrmLoading] = useState(false);
  const [oplsEmAberto, setOplsEmAberto] = useState<Opl[]>([]);
  // Quem devolveu cada OP parada em "Devolvida Comercial", e quando (id da OP ->
  // linha do log). É daí que sai o destino do reenvio — ver reenviarDevolvida.
  const [devolucoesOpl, setDevolucoesOpl] = useState<Record<string, DevolucaoDaOp>>({});
  // R3 (13/10/2026): quantas OPs estão devolvidas ao Comercial — aparece na aba "OPs em aberto" mesmo com a lista fechada. null = ainda não leu (ou a leitura falhou:
  // nunca mostra "0" no lugar de uma leitura que não deu certo).
  const [devolvidasComercial, setDevolvidasComercial] = useState<number | null>(null);
  const [oplsLoading, setOplsLoading]   = useState(false);
  // Onda 5 (PLANO_COMERCIAL 5.1): os filtros da fila moram no endereço (#/crm/opls?fila=liberar&de=minhas), para o F5 e o link voltarem ao mesmo lugar
  const [oplsFiltro, setOplsFiltro]     = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'vinculo', padrao: 'todos', validar: v => ['todos', 'crm', 'sem_crm'].includes(v) });
  const [filtStatusOpl, setFiltStatusOpl] = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'situacao', padrao: '' });
  // visual novo (etapa 15): Lista (com a OP ao lado) ou Tabela; a escolha fica no endereço e neste navegador. As excluídas são uma consulta à parte
  const [visaoOps, setVisaoOpsNoEndereco] = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'ver', padrao: useRef(visaoLembrada()).current, validar: v => ehVisaoDasOps(v) || v === 'excluidas' });
  const setVisaoOps = (v: string) => { lembrarVisao(v); setVisaoOpsNoEndereco(v); };
  const [escolhidaOps, setEscolhidaOps] = useState<string | null>(null);
  /** a fila é das OPs em aberto: quem filtra por ela estando em "Excluídas" volta à visão de antes */
  const filtrarFila = (id: string) => { if (visaoOps === 'excluidas') setVisaoOpsNoEndereco(visaoLembrada()); setFilaOpls(id); };
  const [filaOpls, setFilaOpls]         = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'fila', padrao: '', validar: v => v === '' || v === 'semop' || ehChaveDaFila(v) });
  const [deQuemOpls, setDeQuemOpls]     = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'de', padrao: 'auto', validar: ehEscolhaDeQuem });
  // "Onde está / desde quando" de cada OP em aberto (Etapa 6.2 do PLANO_UX_FLUXO_TRABALHO.md,
  // 29/09/2026): id da OP -> desde quando; e as pendências de fabricação/compra que ainda
  // seguram cada uma. A ordem "parada há mais tempo" usa o primeiro.
  const [desdeOpls, setDesdeOpls] = useState<Record<string, ReturnType<typeof desdeQuandoDaLista>>>({});
  const [pendenciasOpls, setPendenciasOpls] = useState<Record<string, ReturnType<typeof travaConclusaoProducao>>>({});
  // 26/11/2026 (pendências não lidas): nomes do que o banco recusou ler nas pendências (`indicePendencias().falhas`). Leitura recusada nunca vale como "a OP não tem pendência":
  // a coluna "Onde está" avisa em vermelho em cada linha e a lista ganha a faixa com "Tentar de novo".
  const [pendNaoLidasOpls, setPendNaoLidasOpls] = useState<string[]>([]);
  // Onda 3 (3.1): só na aba "OPs em aberto", para quem ainda não passou pelo PCP; é informação, não trava nada
  const [versaoSinais, setVersaoSinais] = useState(0);
  const { sinais: sinaisEstrutura, erro: erroSinais } = useSinaisDaEstrutura(abaInterna === 'opls' ? oplsEmAberto.filter(o => o.status_geral === 'Em Espera PCP' || o.status_geral === 'Devolvida PCP' || o.status_geral === 'Devolvida Comercial') : [], versaoSinais);
  const [oplsOrdem, setOplsOrdem] = useFiltroNoEndereco({ tela: 'crm', aba: 'opls', chave: 'ordem', padrao: 'urgencia', validar: v => ['urgencia', 'entrada', 'parada'].includes(v) });
  // OPs desmembradas (mesmo numero base, sufixo /01../NN) agrupadas numa
  // linha de lote — mesmo padrao de EngenhariaTab.tsx / AlmoxarifadoTab.tsx.
  const [lotesExpandidosOpls, setLotesExpandidosOpls] = useState<Record<string,boolean>>({});
  const [resumoLoteBase, setResumoLoteBase] = useState<string | null>(null);   // lote cujo cartão de resumo está aberto (08/10/2026)
  const [resumoLoteCompleto, setResumoLoteCompleto] = useState<Opl[] | null>(null);   // as OPs do lote com TODAS as colunas (a lista traz só as da tabela: sem valores nem itens vendidos)
  useEffect(() => {
    if (!resumoLoteBase) { setResumoLoteCompleto(null); return; }
    let vivo = true;
    supabase.from('oples').select('*').or(`opl.eq.${resumoLoteBase},opl.like.${resumoLoteBase}/%`).not('status_geral', 'in', '("Faturado","Cancelado")')
      .then(({ data }) => { if (vivo) setResumoLoteCompleto(data || null); });
    return () => { vivo = false; };
  }, [resumoLoteBase]);
  const [oplEditando, setOplEditando]   = useState<Opl | null>(null);   // OPL sendo editada
  const [oplPerguntas, setOplPerguntas] = useState<Opl | null>(null);   // OP cujas perguntas sobre o carro o Comercial está respondendo (03/12/2026)
  const [oplAcomp, setOplAcomp]         = useState<Opl | null>(null);   // OPL com acompanhamento aberto
  const [oplFormEdit, setOplFormEdit]   = useState<FormDoCard>({});
  const [oplSalvando, setOplSalvando]   = useState(false);
  // Seleção livre por checkbox (não precisa ser do mesmo lote/base) — ação
  // em massa: Liberar Fiscal e Confirmar Entrega, mesmo padrão do
  // ProducaoTab.tsx (Iniciar Produção/Liberar CQ em lote).
  const [oplsSelecionadas, setOplsSelecionadas] = useState<Set<string>>(new Set());
  // Admin/Gerente: alterar um campo (qualquer um, inclusive status) nas OPs marcadas
  const [editarLoteOpls, setEditarLoteOpls] = useState<Opl[] | null>(null);
  const abrirEditarLoteOpls = async () => {
    const { data, error } = await supabase.from('oples').select('*').in('id', [...oplsSelecionadas]);
    if (error) { alert('Não foi possível carregar as OPs: ' + explicarErroDoBanco(error)); return; }
    setEditarLoteOpls([...(data || [])].sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true })));
  };
  const toggleOplSelecionada = (id: string) => setOplsSelecionadas(prev => {
    const novo = new Set(prev);
    if (novo.has(id)) novo.delete(id); else novo.add(id);
    return novo;
  });
  const [aplicandoLoteOpls, setAplicandoLoteOpls] = useState(false);
  // 09/12/2026 (pedido do Matheus): o "Liberar Fiscal" abre a conferência dos dados de faturamento (LiberarFiscalModal.tsx); as OPs que ela vai mostrar
  const [liberandoAoFiscal, setLiberandoAoFiscal] = useState<string[] | null>(null);
  const [reenvioAoFiscal, setReenvioAoFiscal] = useState(false);   // 0.5: a mesma janela, para devolver ao Fiscal a OP que ele tinha devolvido
  const [modalEntregaLote, setModalEntregaLote] = useState<Opl[] | null>(null); // OPLs selecionadas p/ confirmar entrega
  const [nomeRecebeuLote, setNomeRecebeuLote] = useState('');

  // Lançamento em lote de chassi/placa/CNPJ por unidade desmembrada
  const [modalLote, setModalLote]       = useState<Opl[] | null>(null); // irmaos do lote sendo editado
  const [modalLoteFora, setModalLoteFora] = useState(0);              // fluxo misto (M2): quantas unidades de ENVIO ficaram fora da janela (sem chassi nem placa)
  const [loteForm, setLoteForm]         = useState<Record<string, Record<string, string>>>({}); // id -> {chassi,placa,cnpj_faturamento,razao_social_faturamento}
  const [loteColar, setLoteColar]       = useState('');
  const [loteSalvando, setLoteSalvando] = useState(false);

  // ── drag & drop ──
  const [dragging, setDragging]     = useState<string|null>(null);
  const [dragOver, setDragOver]     = useState<string|null>(null);
  const [dragOverItem, setDragOverItem] = useState<string|null>(null); // card sob o cursor (reorder)

  // ── modais ──
  const [modalOp, setModalOp]               = useState<CardOuVazio | null>(null);
  const [modalGate, setModalGate]           = useState<{ op: CardCrm; estagioDestId: string; itens: ItemDeConferencia[]; prog: ProgressoDeConferencia[] } | null>(null);
  const [modalConverter, setModalConverter] = useState<CardCrm | null>(null);
  const [modalConverterLicit, setModalConverterLicit] = useState<CardCrm | null>(null); // converter venda direta → licitação/ATA
  const [modalMotivo, setModalMotivo]         = useState<PassagemDeCard | null>(null);
  const [modalDesist, setModalDesist]         = useState<PassagemDeCard | null>(null);
  const [modalEmpresaVenc, setModalEmpresaVenc] = useState<(PassagemDeCard & { empresaEscolhida?: 'ACN'|'DETECH' }) | null>(null);
  const [pvVenda, setPvVenda] = useState('');   // o PV pedido na janela "Venda ganha", quando o card ainda não tem
  const [desistTexto, setDesistTexto]         = useState('');
  // ── gate Enviado: PV + temperatura + contato obrigatório ──
  const [modalEnviado, setModalEnviado]       = useState<PassagemDeCard | null>(null); // {op, estagioDestId}
  const [pvTexto, setPvTexto]                 = useState('');
  const [temperaturaSel, setTemperaturaSel]   = useState<''|'frio'|'morno'|'quente'>('');
  const [enviadoContatoData, setEnviadoContatoData] = useState('');
  const [enviadoContatoHora, setEnviadoContatoHora] = useState('');
  const [salvandoEnviado, setSalvandoEnviado] = useState(false);
  // ── vincular PV/oportunidade a um processo licitatório (estágio Vencido) ──
  const [modalVincularLicit, setModalVincularLicit] = useState<CardCrm | null>(null); // op
  const [buscaVincularLicit, setBuscaVincularLicit] = useState('');
  const [resultVincularLicit, setResultVincularLicit] = useState<{ id: string; numero: string; nome_projeto: string; orgao: string; status: string }[]>([]);
  // ── gate Faturado: bloqueia até a OP vinculada estar status_geral='Faturado' ──
  const [avisoFaturadoBloq, setAvisoFaturadoBloq] = useState<{ op: CardCrm; semOpl: boolean; pendentes: { opl: string; status_geral: string | null }[] } | null>(null);
  // ── editar temperatura do lead a qualquer momento (não só no gate Enviado) ──
  const [modalEditarTemp, setModalEditarTemp] = useState<CardCrm | null>(null); // op
  const [tempEditSel, setTempEditSel]         = useState<''|'frio'|'morno'|'quente'>('');
  const [salvandoTempEdit, setSalvandoTempEdit] = useState(false);
  const [modalVenda, setModalVenda]         = useState<{ op: CardCrm | undefined; venda: VendaCrm | null } | null>(null);
  const [tipoConverter, setTipoConverter]   = useState<'op'|'os'>('op');
  const [numOp, setNumOp]                   = useState('');
  const [resumoConv, setResumoConv]         = useState('');
  const [loteMistoConv, setLoteMistoConv]   = useState(false);        // adaptações diferentes por veículo
  const [gruposConv, setGruposConv]         = useState<GrupoLote[]>(grupoInicial(1));
  const [qtdVeiculosConv, setQtdVeiculosConv] = useState(1);
  const [veiculosConv, setVeiculosConv]     = useState<{chassi:string,placa:string}[]>([]);
  // ── compras ──
  const [modalCompras, setModalCompras]     = useState<CardOuVazio | null>(null); // op para criar pedido compra
  const [centrosCusto, setCentrosCusto]     = useState<(Livre & { codigo: string; nome: string })[]>([]); // cadastrados em Admin > Centros de Custo
  const [pedidosCompra, setPedidosCompra]   = useState<PedidoCompra[]>([]);
  // E4 (17/11/2026): a data de cada fornecedor dos pedidos com mais de um (leitura que falha: o botão cai na data mais distante do pedido e avisa na dica)
  const [entregasCompras, setEntregasCompras] = useState<Awaited<ReturnType<typeof lerEntregasDosPedidos>>>({ linhas: [], erro: null });
  // { pct ponderado pelo custo, min, max } por processo e os cortes de markup por tipo de negócio (Revenda/Venda/Pós-vendas), configurados em Admin → Faixas de Markup.
  // 12e74 (09/11/2026): o gancho do termômetro guarda os dois, mantém a última leitura boa quando uma falha e diz o erro (faixa vermelha) — ver MarkupTermometro
  const { markup: markupPorOp, bandas: bandasMarkup, erro: erroMarkup, recarregar: recarregarMarkup } = useMarkupDaTela('crm', totalDaFormacao, true);
  // ── solicitar análise ──
  const [modalSolicitarAnalise, setModalSolicitarAnalise] = useState<CardCrm | null>(null); // op selecionada
  // ── andamento ──
  const [modalAndamento, setModalAndamento] = useState<CardCrm | null>(null); // op selecionada
  const [andamentoHistorico, setAndamentoHistorico] = useState<HistoricoCrm[]>([]);
  const [novoAndamento, setNovoAndamento]   = useState('');
  const [salvandoAndamento, setSalvandoAndamento] = useState(false);
  const [motivoTexto, setMotivoTexto]       = useState('');
  const [formOp, setFormOp]                 = useState({ ...VAZIO_OP });
  const [formNova, setFormNova]             = useState({ ...VAZIO_OP });   // a janela "Nova venda direta" tem o seu: com um card minimizado, ela escrevia por cima do dele
  const [formVenda, setFormVenda]           = useState({ ...VAZIO_VENDA });
  const [salvando, setSalvando]             = useState(false);
  const [filtFat, setFiltFat]               = useState<'todos'|'pendente'|'faturado'>('todos');
  const [filtFunil, setFiltFunil]           = useState<'todos'|'licitacao'|'venda_direta'>('todos');
  const [filtResp, setFiltResp]             = useState('');
  const [filtTemp, setFiltTemp]             = useState<''|'frio'|'morno'|'quente'>('');
  const [filtTipoNegocio, setFiltTipoNegocio] = useState('');
  const [filtFoco, setFiltFoco]             = useFiltroNoEndereco({ tela: 'crm', aba: 'kanban', chave: 'foco', padrao: '', validar: v => v === '' || FOCOS_DO_QUADRO.some(f => f.id === v) });   // Onda 7.1
  const [passandoCarteira, setPassandoCarteira] = useState(false);   // Onda 7.3: passar cards e OPs de uma pessoa para outra
  const [periodoRel, setPeriodoRel]   = useFiltroNoEndereco({ tela: 'crm', aba: 'relatorio', chave: 'periodo', padrao: '90', validar: v => ['90', '365', '0'].includes(v) });   // Onda 7.2 e 7.4: período do Relatório em dias; '0' = tudo
  const [filtMarkup, setFiltMarkup] = useState('');   // faixa de markup (07/10/2026)
  // Filtro de mês dos cartões de pipeline (Em Negociação/Perdidas/Ganhas/
  // Aguardando Faturamento) — formato 'YYYY-MM', vazio = todos os meses.
  const [mesFiltroPipeline, setMesFiltroPipeline] = useState('');
  // ── cards colapsados (Set de IDs) ──
  // ── modal Nova OP/OS ──
  const [modalNovaOpOs, setModalNovaOpOs]   = useState<{ crmCard?: CardCrm | null; aoGanhar?: boolean } | null>(null);   // aoGanhar: aberta porque a venda foi ganha (fechar sem OP avisa)
  // Números das OPs já ligadas a cada card (id do card -> ['A1234.0926', ...]).
  // Serve para o card mostrar que a OP já existe e o menu não oferecer "Lançar
  // OP" como se ainda não houvesse — achado A4 do PLANO_UX_FLUXO_TRABALHO.md.
  const [oplsPorCard, setOplsPorCard]       = useState<Record<string, string[]>>({});
  const [prazoEmRisco, setPrazoEmRisco]     = useState<Set<string>>(new Set());
  // O mesmo, com o que o selo do card precisa para dizer "onde está": id, status e desde
  // quando (id do card -> OPs). Chega depois do selo simples, porque o "desde quando" vem de
  // uma função do banco (Etapa 6.3 do PLANO_UX_FLUXO_TRABALHO.md, 29/09/2026).
  const [oplsInfoPorCard, setOplsInfoPorCard] = useState<Record<string, OpDoCard[]>>({});
  const [cardsFob, setCardsFob] = useState<Record<string, boolean>>({});
  // cards com OP ou OS viva; nulo = não foi lido (aí o selo "Sem OP" não aparece: leitura que falha nunca vira "Sem OP")
  const [cardsComOp, setCardsComOp] = useState<Set<string> | null>(null);
  const [erroCardsComOp, setErroCardsComOp] = useState('');
  // PLANO_COMERCIAL 2.2: quantas vendas esperam a liberação ao Fiscal (do vendedor; todas para gerente e Admin)
  const [vendasEsperando, setVendasEsperando] = useState<LeituraDasVendas | null>(null);
  const contarVendasEsperando = () => { lerVendasEsperando(currentUser).then(setVendasEsperando); };
  // Onda 3 (3.2): pedidos de cancelamento esperando o gerente, e as OPs vivas do card na janela de perda ou desistência (nulo = ainda conferindo)
  const [cancelamentos, setCancelamentos] = useState<LeituraDosPedidos>({ lista: [], erro: '' });
  const lerCancelamentos = () => { lerPedidosDeCancelamento().then(setCancelamentos); };
  const saidaDoCard = useCancelamentoDoCard(currentUser);   // as OPs vivas do card na janela de perda ou desistência
  // 5.5: a lista só diz "Carregando" na primeira leitura; depois troca sem sumir. A leitura mais velha que termina depois é jogada fora.
  const oplsJaLidas = useRef(false);
  const leituraDeOpls = useRef(0);

  // ── modal ABRIR (split-screen CRM) ──
  const [modalAbrir, setModalAbrir]         = useState<CardCrm | null>(null);
  const corpoCardNovoRef = useRef<HTMLSpanElement>(null);
  const [abrirTabDir, setAbrirTabDir]       = useState<string>('andamento');
  // Formação de Preços do card continua montada (escondida) depois de aberta —
  // trocar de aba desmontava e a edição ainda não salva (ex.: markup) sumia.
  const [formacaoMontadaId, setFormacaoMontadaId] = useState<string | null>(null);
  // OPs geradas a partir desta oportunidade (PV) — botão no card aberto leva até elas
  const [oplsDoCard, setOplsDoCard] = useState<Opl[]>([]);
  const [oplDoCardAberta, setOplDoCardAberta] = useState<Opl | null>(null);
  const [abrirDocs, setAbrirDocs]           = useState<DocumentoDeLicitacao[]>([]);
  const [abrirAndamentoHist, setAbrirAndamentoHist] = useState<HistoricoCrm[]>([]);
  const [abrirNovoText, setAbrirNovoText]   = useState('');
  const [abrirUploadFile, setAbrirUploadFile] = useState<File|null>(null);
  const [abrirUploadDesc, setAbrirUploadDesc] = useState('');
  const [abrirSalvandoDoc, setAbrirSalvandoDoc] = useState<'' | 'andamento' | 'doc'>('');   // qual das duas gravações está em curso
  const [salvandoCard, setSalvandoCard] = useState(false);   // a do formulário do card (`salvando` é o das outras janelas da tela)
  const abrirUploadRef = useRef<HTMLInputElement>(null);
  const abrirNotaRef  = useRef<HTMLDivElement>(null);
  const abrirNotaSalvaRef = useRef<string | null>(null), leituraDaNota = useRef(0);   // a nota como está gravada (nula = ainda não lida); a última leitura pedida
  const abrirNotaImgRef = useRef<HTMLInputElement>(null);
  const [abrirNotaSalvando, setAbrirNotaSalvando] = useState(false);
  // ── resize + minimize do modal Abrir ──
  const [abrirLeftWidth, setAbrirLeftWidth]   = useState(42);
  // dividido / só formulário / só abas — ver ModoSplit.tsx (esconde sem desmontar)
  // na janela estreita, quem chega pelo link de uma aba (Análise, Cotações…) cai nas abas; quem abre o card cai nos dados
  const [abrirModoSplit, setAbrirModoSplit, abrirEstreita] = useModoSplit('crm', modalAbrir?.id ?? null, abrirTabDir === 'andamento' ? 'esquerda' : 'direita');
  const [abrirIsDragging, setAbrirIsDragging] = useState(false);
  const [abrirMinimized, setAbrirMinimized]   = useState(false);
  const abrirContainerRef = useRef<HTMLDivElement>(null);
  const abrirDragStartX   = useRef(0);
  const abrirDragStartW   = useRef(0);

  // 7.62 (07/10/2026): leitura que falha não pode parecer "tela vazia" — cada uma guarda o motivo e a tela mostra uma faixa com "Tentar de novo"
  const [erroCarga, setErroCarga]           = useState('');   // o quadro (estágios, oportunidades, checklist, vendas)
  const [erroOpls, setErroOpls]             = useState('');   // a lista "OPs em aberto"
  // OPs excluídas por Admin/gerente (11/11/2026): só aparecem aqui, marcadas, em quadro à parte abaixo da lista (a função do banco confere a aba CRM/Comercial)
  const [oplsExcluidas, setOplsExcluidas]    = useState<Awaited<ReturnType<typeof lerOpsExcluidas>>['lista']>([]);
  const [erroExcluidas, setErroExcluidas]    = useState('');
  const [excluidasLidas, setExcluidasLidas]  = useState(false);   // sem a leitura não se diz "nenhuma excluída"
  const [erroAbrir, setErroAbrir]           = useState('');   // andamento/documentos do card aberto
  const [erroNota, setErroNota]             = useState('');   // a nota livre do card aberto — sem lê-la, salvar apagaria a que existe
  const [erroAndamentoModal, setErroAndamentoModal] = useState('');   // a janela "Atualizar andamento"
  const [erroRecentes, setErroRecentes]     = useState('');
  const [erroVincular, setErroVincular]     = useState('');
  // uma ação por vez nos botões que gravam: o estado "salvando" só muda no desenho seguinte e o clique duplo gravava duas vezes
  const emAcao = useRef(new Set<string>());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => async (...args: A): Promise<R | undefined> => {
    if (emAcao.current.has(chave)) return undefined;
    emAcao.current.add(chave);
    try { return await fn(...args); } finally { emAcao.current.delete(chave); }
  };

  // ── auditoria/colaboração (POC — infraestrutura global, ver AuditSystem.tsx) ──
  const { camposNaoLidos, naoLidos } = useUnreadChanges('crm_oportunidades', modalAbrir?.id, currentUser);
  const marcarComoLido = useMarkAsRead('crm_oportunidades', modalAbrir?.id, currentUser);
  const cardAbertoRef = useRef<CardCrm | null>(null);
  cardAbertoRef.current = modalAbrir;
  // 27/12/2026: o ✕ e o Cancelar do card novo perguntam antes de jogar fora o que foi digitado
  const fecharCardNovo = async () => { if (await podeDescartarJanela(corpoCardNovoRef.current)) setModalOp(null); };
  // o que foi digitado nas abas e não foi gravado não passa de um card para o outro
  const limparOEscrito = () => { setAbrirNovoText(''); setAbrirUploadDesc(''); setAbrirUploadFile(null); setEditandoAndId(null); setEditandoAndTexto(''); };
  const fecharModalAbrir = () => {
    marcarComoLido();
    if (modalAbrir?.id) marcarCardLidoLocal(modalAbrir.id); // some o destaque do card na hora, sem esperar reload
    setModalAbrir(null); setAbrirMinimized(false); limparOEscrito(); cardAbertoRef.current = null;
  };
  // 27/12/2026 (pedido do Matheus): o ✕ e o Fechar perguntam antes de perder o que não foi salvo (PorGravar.tsx)
  const pedirParaFechar = async () => { if (await podeSairSemGravar()) fecharModalAbrir(); };
  /** O card minimizado volta como estava; sem nada por salvar, com os dados de agora, lidos do banco (ele pode ter mudado de etapa, e a linha do quadro pode ser de horas atrás). */
  const restaurarCard = async (id: string) => {
    setAbrirMinimized(false);
    if (porGravar().length) return;
    const { data } = await supabase.from('crm_oportunidades').select('*').eq('id', id).maybeSingle();
    if (data && cardAbertoRef.current?.id === id && !porGravar().length) { setFormOp(formOpFromOp(data)); setModalAbrir(data); }
  };
  const mostrarCard = (op: CardCrm, aba = 'andamento') => { setFormOp(formOpFromOp(op)); setModalAbrir(op); setAbrirTabDir(aba); limparOEscrito(); setAbrirMinimized(false); };
  const abrirCard = async (op: CardCrm) => {
    const aberto = cardAbertoRef.current;
    if (aberto?.id === op.id) return restaurarCard(op.id);   // já está aberto, minimizado
    if (!aberto || await podeSairSemGravar()) mostrarCard(op);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // CARGA
  // ─────────────────────────────────────────────────────────────────────────
  const [analisePorOrigem, setAnalisePorOrigem] = useState<Record<string, { total: number; feitos: number }>>({});
  const jaCarregou = useRef(false);
  const load = useCallback(async (silent=false) => {
    // só na primeira carga: o "Carregando CRM..." tira a tela inteira, e com ela a janela do card (aberta ou minimizada) e o que se escreveu nela
    if (!silent && !jaCarregou.current && !cardAbertoRef.current) setLoading(true);
    const [r1, r2, r3, r4, r5] = await Promise.all([
      supabase.from('crm_estagios_funil').select('*').order('ordem'),
      supabase.from('crm_oportunidades').select('*').order('posicao', { ascending: true }).order('criado_em', { ascending: false }),
      supabase.from('crm_checklist_itens').select('*').order('ordem'),
      lerTudo(() => supabase.from('crm_checklist_progresso').select('*').order('id')),   // passava de 1.000 linhas cortada, e item marcado aparecia desmarcado
      supabase.from('crm_vendas').select('*').order('criado_em', { ascending: false }),
    ]);
    // 7.62: a leitura que falhava virava lista vazia — o quadro aparecia sem cartão nenhum, como se não houvesse oportunidade. Agora a lista que
    // já estava na tela fica, e a faixa diz o motivo.
    const falhou = [r1, r2, r3, r4, r5].find(r => r.error);
    if (falhou) { setErroCarga(explicarErroDoBanco(falhou.error)); if (!silent) setLoading(false); return; }
    setErroCarga(''); jaCarregou.current = true;
    setEstagios(r1.data || []);
    setOps(r2.data || []);
    // o selo "Análise x/y" dos cartões: uma consulta para o quadro inteiro (antes era uma por cartão e derrubou o banco em 28/10/2026); leitura que falha mantém o que já estava
    carregarAnalisePorOrigem((r2.data || []).map((o) => o.id)).then(setAnalisePorOrigem).catch(e => console.error('Selo "Análise" dos cards:', e));
    setItens(r3.data || []);
    setProgresso(r4.data || []);
    setVendas(r5.data || []);
    // Carrega pedidos de compra vinculados ao CRM
    const { data: pcData, error: errPc } = await supabase
      .from('pcp_pedidos_compra')
      .select('*')
      .not('oportunidade_id','is',null);
    if (!errPc) {
      setPedidosCompra(pcData || []);
      setEntregasCompras(await lerEntregasDosPedidos(pcData || []));
    }
    // OPs já lançadas a partir de cada card (uma consulta só para a tela inteira)
    const { data: oplsDosCards, error: errOplsCards } = await supabase
      .from('oples').select('id,opl,status_geral,tipo_projeto,fluxo_entrega,itens_vendidos,envio_partes,crm_oportunidade_id,frete_responsavel,veiculo_id,data_chegada_pcp,data_prometida,prometida_dias,data_prevista_entrega,data_chegada_veiculo,veiculo_chegou_em,' + COLUNAS_MARCOS_OP).not('crm_oportunidade_id', 'is', null).order('opl');
    if (errOplsCards) { setErroCardsComOp(explicarErroDoBanco(errOplsCards)); recarregarMarkup(); if (!silent) setLoading(false); return; }   // mantém o selo de OP que já estava nos cards
    const opsDosCards = (oplsDosCards || []) as unknown as Opl[];   // o select tem as colunas de `COLUNAS_MARCOS_OP` somadas em texto: o tipo do banco não o lê
    const porCard: Record<string, string[]> = {};
    opsDosCards.forEach((o) => {
      const k = String(o.crm_oportunidade_id);
      (porCard[k] = porCard[k] || []).push(o.opl);
    });
    setOplsPorCard(porCard);
    setPrazoEmRisco(cardsEmRisco(opsDosCards, hojeISO()));
    lerCardsComOpOuOs().then(r => { setCardsComOp(r.erro ? null : r.chaves); setErroCardsComOp(r.erro || ''); });
    contarVendasEsperando();
    lerCancelamentos();
    // card cuja OP tem frete por conta do cliente (FOB): o selo aparece junto do número da OP (pedido do usuário em 15/10/2026)
    const fobPorCard: Record<string, boolean> = {};
    opsDosCards.forEach((o) => { if (o.frete_responsavel === 'FOB') fobPorCard[String(o.crm_oportunidade_id)] = true; });
    setCardsFob(fobPorCard);
    // "Onde está" de cada OP dos cards: fora do caminho principal (não atrasa a tela; o selo
    // simples aparece antes e ganha o setor e os dias quando a função do banco responde).
    // Encerradas não precisam de "desde quando".
    const abertasDosCards = opsDosCards.filter((o) => !['Faturado', 'Cancelado'].includes(o.status_geral));
    desdeQuandoEmLote(abertasDosCards.map((o) => o.id)).then(eventos => {
      const info: Record<string, OpDoCard[]> = {};
      opsDosCards.forEach((o) => {
        const k = String(o.crm_oportunidade_id);
        (info[k] = info[k] || []).push({ id: o.id, opl: o.opl, status_geral: o.status_geral, tipo_projeto: o.tipo_projeto, fluxo_entrega: o.fluxo_entrega, itens_vendidos: o.itens_vendidos, envio_partes: o.envio_partes, desde: desdeQuandoDaLista(o, eventos.get(String(o.id))) });
      });
      setOplsInfoPorCard(info);
    }).catch(e => console.error('Selo "onde está" dos cards:', e));
    // Termômetro de markup — busca em lote (1x por tela), não bloqueia o load principal
    recarregarMarkup();
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    // Etapa 15a (05/10/2026): só os que recebem lançamento e estão na vigência (o código já gravado na OP continua aparecendo no campo)
    supabase.from('centros_custo').select('codigo,nome,ativo,recebe_lancamento,vigencia_inicio,vigencia_fim').eq('ativo', true).order('codigo')
      // 30/11/2026 (pedido do usuário): o filter(centroDisponivel) passava o índice como 2º argumento (`hoje`) e desligava a checagem de vigência; agora só a função recebe o centro e a data de hoje é a dela. Na correção nenhum dos 39 centros estava fora da vigência.
      .then(({ data }) => setCentrosCusto((data || []).filter((c) => centroDisponivel(c))));
  }, []);

  useEffect(() => {
    load();
    // Os avisos em tempo real chegam UM POR LINHA alterada (arrastar um cartão mexia na coluna toda: dezenas de avisos de uma vez) e cada aviso recarregava o quadro inteiro. Agora o primeiro aviso agenda
    // UM recarregamento para daqui a 1,5 s e os que chegam nesse intervalo entram nele (29/10/2026, queda do sistema de 28/10: ver `ColunaRolavel` e `carregarAnalisePorOrigem`).
    // 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): saiu a assinatura de tempo real desta tabela, que não está na publicação do banco (o aviso nunca chegava; só ocupava o tempo real).
  }, [load]);

  // (até 26/11/2026 havia aqui um efeito que voltava ao Kanban quando o funil mudava; o funil nunca muda, e no mount ele sobrescreveria a aba do endereço)

  // 26/11/2026 (plano de endereços e rotas, Fase 3): o card aberto tem endereço próprio, `#/crm/card/<código>` (F5, Voltar, Avançar e link colado abrem o mesmo card). Quem abre o card
  // por um clique na lista, uma Menção ou um aviso só faz o que sempre fez (`setModalAbrir`) e o gancho escreve o endereço; quem chega PELO endereço (link colado, busca geral, Análises,
  // Voltar) faz o gancho ler o card no banco, pelo código, sem esperar a lista carregar (antes o card esperava `autoOpenOpId` e a lista inteira). A aba "Análise" é a de quem abre o
  // card pelas Análises e pela busca (dica de uso único, `guardarDicaDeAbertura`); o link comum abre em "Andamento", como o clique na lista.
  useRegistroNoEndereco({
    tela: 'crm', tipo: 'card', rotulo: 'o card',
    aberto: modalAbrir?.id ? String(modalAbrir.id) : null,
    ler: (chave) => lerPorCodigo(supabase.from('crm_oportunidades').select('*').eq('id', chave).maybeSingle()),
    mostrar: (op) => mostrarCard(op, consumirDicaDeAbertura('crm', 'card', op.id) || 'andamento'),
    fechar: fecharModalAbrir,
  });

  // Deep-link genérico (Menções, Chat — "Oportunidade X" clicável, contexto
  // 'crm' -- mesmo contexto já gravado pelas @menções do Andamento CRM, ver
  // salvarMencoes acima) — mesmo padrão já usado em ComprasTab/SetorDemandaTab/
  // etc, que faltava aqui: abre o card direto (mesmo modal que abre ao clicar
  // no card do Kanban) em vez de só cair na aba.
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      // 03/11/2026: demanda avulsa que tem o Comercial como destino (Menções): só abre a aba Demandas; o painel dela lê o recado (não o apago aqui) ao montar e abre a demanda
      if (pend?.contexto === 'demanda_avulsa') { setAbaCrm('demandas'); return; }
      if (pend?.contexto === 'crm_liberacao') { window.__acnDeepLink = null; verLiberacoes(); return; }   // vindo do Início
      // 6.1: da janela da OP devolvida ("Editar e reenviar"): abre "OPs em aberto" já com a janela de edição desta OP
      if (pend?.contexto === 'crm_editar_op') { window.__acnDeepLink = null; setAbaCrm('opls'); void abrirEdicaoOpl({ id: pend.contextoId } as Opl); return; }
      if (!pend || pend.contexto !== 'crm') return;
      window.__acnDeepLink = null;
      supabase.from('crm_oportunidades').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(({ data: op }) => {
          if (op) void abrirCard(op);
        });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  // Carrega nome do cliente ao abrir modal de edição
  useEffect(() => {
    if (modalOp?.cliente_id) {
      supabase.from('clientes').select('id,nome').eq('id', modalOp.cliente_id).single()
        .then(({ data }) => {
          if (data) setFormNova((f) => ({ ...f, _cliente_nome: data.nome }));
        });
    }
  }, [modalOp]);

  // ─────────────────────────────────────────────────────────────────────────
  // DERIVADOS
  // ─────────────────────────────────────────────────────────────────────────
  const estagiosFunil  = estagios.filter(e => e.funil === 'venda_direta');
  const opsFunil       = ops.filter(o => o.funil === 'venda_direta');
  const respUnicos     = [...new Set(opsFunil.map(o => o.responsavel_nome).filter((r): r is string => !!r))].sort();
  const respDasOpls    = [...new Set(oplsEmAberto.map(o => o.responsavel_comercial).filter((r): r is string => !!r))].sort();   // 5.3: na aba das OPs, os responsáveis vêm das OPs
  // Contatos agendados para hoje (qualquer funil)
  const hoje           = hojeISO();
  const contatosHoje   = ops.filter(o =>
    o.prox_contato === hoje &&
    o.funil === 'venda_direta' &&
    ehEu(currentUser, o, 'responsavel_nome')
  );
  // faixa de markup do card (a mesma do selo: corte do tipo de negócio dele; sem preço formado = "neutro")
  const faixaDoCard = (o: CardCrm) => faixaDoProcesso(markupPorOp[o.id], o.tipo_negocio ? bandasMarkup[o.tipo_negocio] : undefined);
  const passaSemMarkup = (o: CardCrm) => {
    if (filtResp && o.responsavel_nome !== filtResp) return false;
    if (filtTemp && o.temperatura !== filtTemp) return false;
    if (filtTipoNegocio && o.tipo_negocio !== filtTipoNegocio) return false;
    // 08/12/2026 (relato do PV 1838): a busca olha também o número do PV e as OPs ligadas ao card — "1838" não achava o card que tinha a OP A1838.2612
    return combinaBusca([o.titulo, o.orgao, o.numero_edital, o.numero_pv ? `PV ${o.numero_pv}` : '', ...(oplsPorCard[String(o.id)] || [])], busca);
  };
  const passaNoFoco = (o: CardCrm, foco: string) => passaNoFocoDoQuadro(foco, o, estagios.find(e => e.id === o.estagio_id)?.tipo, hoje);
  const opsFiltradas   = opsFunil.filter(o => passaSemMarkup(o) && (!filtMarkup || faixaDoCard(o) === filtMarkup));
  // o filtro "Acompanhar" vale só no quadro: os números do funil e o Relatório continuam inteiros
  const focoAtivo      = abaInterna === 'kanban' ? filtFoco : '';
  const opsDoQuadro    = opsFiltradas.filter(o => passaNoFoco(o, focoAtivo));
  // o número de cada chip conta o que o quadro mostraria (os outros filtros aplicados e só as etapas deste funil: card preso em etapa de outro funil não aparece no quadro)
  const qtdPorFoco = (id: string) => opsFunil.filter(o => passaSemMarkup(o) && (!filtMarkup || faixaDoCard(o) === filtMarkup) && estagiosFunil.some(e => e.id === o.estagio_id) && passaNoFoco(o, id)).length;
  // 08/10/2026: o número de cada faixa de markup contava o funil inteiro, ignorando responsável, temperatura, tipo e busca — não batia com o quadro. Agora conta o que o quadro mostraria (todos os filtros, menos o próprio markup).
  const qtdPorFaixaMarkup = (id: string) => opsFunil.filter(o => passaSemMarkup(o) && passaNoFoco(o, focoAtivo) && faixaDoCard(o) === id).length;

  // Quais cards do quadro têm alteração ainda não vista por este usuário — 2
  // consultas em lote (não N), pra colorir a lateral do card (ver renderCard).
  const { naoLidoSet: cardsNaoLidos, marcarLidoLocal: marcarCardLidoLocal } = useUnreadMap('crm_oportunidades', opsFiltradas.map(o => o.id), currentUser);
  // Mesmo destaque, agora pra linhas de OPL (tabela "OPLs em Aberto") — ver uso em
  // oplsFiltradas mais abaixo. A mesma tabela "oples" é editada por praticamente
  // todos os módulos do sistema, não só aqui — este Set cobre a visão do CRM.
  const { naoLidoSet: oplsNaoLidas } = useUnreadMap('oples', oplsEmAberto.map((o) => o.id), currentUser);

  const getEst       = (id: string | null | undefined) => estagios.find(e => e.id === id);
  const getItensEst  = (estagioId: string | null | undefined) => itens.filter(i => i.estagio_id === estagioId);
  const getProgOp    = (opId: string) => progresso.filter(p => p.oportunidade_id === opId);






  // Todo caminho que muda um card de etapa passa por aqui (PLANO_COMERCIAL 0.4, 24/12/2026): arrastar, "Mover para…", o campo Estágio da janela do card e o "+ Adicionar".
  // As regras estão em PortasDoFunil.ts. `empresaEscolhida`: a janela do card já pediu a empresa vencedora, então não se pergunta de novo.
  const passarPelasPortas = async (op: CardCrm, estagioDestId: string, empresaEscolhida?: 'ACN'|'DETECH') => {
    const estDest = getEst(estagioDestId);
    // 26/10/2026 (pedido do usuário): o contato do cliente (nome e telefone ou e-mail) é obrigatório. Card antigo sem contato abre para preencher antes de mudar de etapa; perder ou desistir
    // não pede (ninguém deve preencher dado de cliente só para encerrar um card perdido).
    const contato = conferirContatoDoCard(op);
    const porta = portaDaMudanca({ destino: estDest, contatoOk: contato.ok, temObrigatorioPendente: temObrigatorioPendente(getItensEst(op.estagio_id), getProgOp(op.id)) });

    if (porta === 'contato') {
      mostrarAviso(mensagemContatoDoCard(contato, true) + '\nO card foi aberto para você preencher.', 'atencao');
      void abrirCard(op);
      return;
    }
    if (porta === 'enviado') {
      setModalEnviado({ op, estagioDestId });
      setPvTexto(op.numero_pv || '');
      setTemperaturaSel((op.temperatura || '') as Temperatura);
      setEnviadoContatoData(op.prox_contato || '');
      setEnviadoContatoHora(op.hora_prox_contato || '');
      return;
    }
    if (porta === 'faturado') {
      const { data: oplsVinc, error: errVinc } = await supabase.from('oples').select('opl,status_geral').eq('crm_oportunidade_id', op.id);
      if (errVinc) { mostrarAviso(`Não foi possível conferir as OPs deste card\n${explicarErroDoBanco(errVinc)}`, 'erro'); return; }   // 7.62: lia como "nenhuma OP vinculada" e mostrava o aviso errado
      const vivas = (oplsVinc || []).filter(o => o.status_geral !== 'Cancelado');   // Onda 3 (3.2): OP cancelada não segura nem conta
      const semOpl = !vivas.length;
      const pendentes = vivas.filter(o => o.status_geral !== 'Faturado');
      if (semOpl || pendentes.length > 0) {
        setAvisoFaturadoBloq({ op, semOpl, pendentes });
        return;
      }
      await moverCard(op, estagioDestId);
      return;
    }
    if (porta === 'empresa') {
      // Onda 1: o PV é obrigatório para ir a Empenhado; sem ele a janela pede (e a empresa, sem nada marcado)
      if (empresaEscolhida && temPvValido(op.numero_pv)) await ganharCard(op, estagioDestId, empresaEscolhida);
      else { setPvVenda(''); setModalEmpresaVenc({ op, estagioDestId, empresaEscolhida }); }
      return;
    }
    if (porta === 'desistencia') {
      saidaDoCard.conferir(op);
      setModalDesist({ op, estagioDestId });
      setDesistTexto(op.motivo_desistencia || '');
      return;
    }
    if (porta === 'perda') {
      saidaDoCard.conferir(op);
      setModalMotivo({ op, estagioDestId });
      setMotivoTexto(op.motivo_perda || '');
      return;
    }
    if (porta === 'checklist') {
      setModalGate({ op, estagioDestId, itens: getItensEst(op.estagio_id), prog: getProgOp(op.id) });
      return;
    }
    await moverCard(op, estagioDestId);
  };

  // Devolve true se o card foi movido. 7.62: o erro da gravação era ignorado e quem chamava seguia como se tivesse movido (ex.: a janela "Vencido"
  // criava a OP de um card que não saiu do lugar); o registro no histórico também. Uma troca por vez por card (o clique duplo gravava duas vezes).
  const moverCard = async (card: { id: string; estagio_id?: string | null }, estagioId: string, junto: { empresa_vencedora?: string; numero_pv?: string } = {}): Promise<boolean> => {
    const opId = card.id;
    const r = await umaVez('mover-' + opId, async () => {
      // 0.7: só move se o card ainda está onde a tela o mostrava; "ok, 0 linhas" é falha
      const { erro } = await gravarCardNoEstagio(card, { ...junto, estagio_id: estagioId, atualizado_em: new Date().toISOString() });
      if (erro) { mostrarAviso(`Não foi possível mover o card\n${erro}`, 'erro'); await load(true); return false; }
      const { error: errH } = await supabase.from('crm_historico').insert({
        oportunidade_id: opId,
        tipo: 'status_change',
        estagio_novo: getEst(estagioId)?.nome,
        usuario_nome: currentUser?.nome || 'Sistema',
      });
      if (errH) mostrarAviso(`O card foi movido, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errH)}`, 'atencao');
      if (voltouAoFunil(card.estagio_id, estagioId)) await devolverAoFunil(card);
      await load(true);   // 08/12/2026: sem o "Carregando CRM...", que desmontava o quadro e devolvia a tela e as colunas ao topo a cada card movido
      return true;
    })();
    return !!r;
  };

  // ─────────────────────────────────────────────────────────────────────────
  // ANDAMENTO
  // ─────────────────────────────────────────────────────────────────────────
  const lerAndamentoCrm = async (opId: string) => {
    const { data, error: errH } = await supabase
      .from('crm_historico')
      .select('*')
      .eq('oportunidade_id', opId)
      .eq('tipo', 'observacao')
      .order('criado_em', { ascending: false });
    if (errH) {
      // criado_em pode não existir ainda — rodar SQL: ALTER TABLE crm_historico ADD COLUMN IF NOT EXISTS criado_em timestamptz DEFAULT now()
      const { data: d2, error: e2 } = await supabase.from('crm_historico').select('*').eq('oportunidade_id', opId).eq('tipo', 'observacao');
      // 7.62: se a segunda leitura também falha, a janela dizia "Nenhuma atualização registrada ainda" — agora diz o motivo e mantém o que já estava
      if (e2) { setErroAndamentoModal(explicarErroDoBanco(e2)); return; }
      setErroAndamentoModal('');
      setAndamentoHistorico(d2 || []);
    } else {
      setErroAndamentoModal('');
      setAndamentoHistorico(data || []);
    }
  };


  // Editar uma atualização já registrada (pedido do usuário em 07/10/2026; só o autor e a marca DEV, ver podeEditarAtualizacao). Vale para as duas listas (janela de andamento e aba do card aberto):
  // grava o texto novo + editado_em/editado_por, sem mexer na data de criação, e confere o erro (a tela só volta ao normal se gravou).
  const [editandoAndId, setEditandoAndId] = useState<string | null>(null);
  const [editandoAndTexto, setEditandoAndTexto] = useState('');
  // a janela "Atualizar andamento" do quadro tem a edição dela: com um card minimizado, uma apagava a outra
  const [edicaoDoQuadro, setEdicaoDoQuadro] = useState<{ id: string; texto: string } | null>(null);
  const salvarEdicaoAndCrm = umaVez('edicao-andamento-crm', async () => {
    if (editandoAndId && modalAbrir && await gravarEdicaoAnd(modalAbrir, editandoAndId, editandoAndTexto.trim())) { setEditandoAndId(null); setEditandoAndTexto(''); }
  });
  const salvarEdicaoDoQuadro = umaVez('edicao-andamento-crm', async () => {
    if (edicaoDoQuadro && modalAndamento && await gravarEdicaoAnd(modalAndamento, edicaoDoQuadro.id, edicaoDoQuadro.texto.trim())) setEdicaoDoQuadro(null);
  });
  const gravarEdicaoAnd = async (card: CardCrm, id: string, texto: string): Promise<boolean> => {
    if (!texto) return false;
    const { error } = await supabase.from('crm_historico')
      .update({ texto, editado_em: new Date().toISOString(), editado_por: currentUser?.nome || currentUser?.email || 'Usuário' }).eq('id', id);
    if (error) { mostrarAviso(`Não foi possível salvar a edição\n${explicarErroDoBanco(error)}`, 'erro'); return false; }
    await salvarMencoes({
      texto, mencionanteId: String(currentUser?.id || ''), mencionanteNome: currentUser?.nome || 'Sistema',
      contexto: 'crm', contextoId: String(card.id), contextoDescricao: `CRM: ${card.titulo || '—'}`,
      campo: 'andamento_crm', abaDestino: 'crm',
    });
    if (modalAndamento) await lerAndamentoCrm(modalAndamento.id);
    if (modalAbrir) await fetchAbrirTabContent(modalAbrir, 'andamento');
    return true;
  };

  // Onda 7.1: quem anota no card mexeu nele (sai de "Parados"). Vale para o andamento pelas duas janelas e para a nota do pedido de compra
  const anotarMovimento = async (cardId: string) => {
    const agora = new Date().toISOString();
    const { erro, marcou } = await marcarCardMexido(cardId, agora);
    if (erro) mostrarAviso(`A anotação foi registrada, mas o card não ficou marcado como mexido\n${explicarErroDoBanco(erro)}`, 'atencao');
    else if (marcou) setOps(lista => lista.map(o => o.id === cardId ? { ...o, atualizado_em: agora } : o));
  };

  const salvarAndamentoCrm = umaVez('andamento-crm', async () => {
    if (!novoAndamento.trim() || !modalAndamento) return;
    setSalvandoAndamento(true);
    try {
      const { error } = await supabase.from('crm_historico').insert({
        oportunidade_id: modalAndamento.id,
        tipo: 'observacao',
        texto: novoAndamento.trim(),
        usuario_nome: currentUser?.nome || currentUser?.email || 'Usuário',
        criado_em: new Date().toISOString(),
      });
      if (error) { alert('Erro ao salvar: ' + explicarErroDoBanco(error)); }
      else {
        // Salva @menções do andamento
        await salvarMencoes({
          texto: novoAndamento.trim(),
          mencionanteId: String(currentUser?.id || ''),
          mencionanteNome: currentUser?.nome || 'Sistema',
          contexto: 'crm',
          contextoId: String(modalAndamento.id),
          contextoDescricao: `CRM: ${modalAndamento.titulo || '—'}`,
          campo: 'andamento_crm',
          abaDestino: 'crm',
        });
        setNovoAndamento('');
        await anotarMovimento(modalAndamento.id);
        await lerAndamentoCrm(modalAndamento.id);
      }
    } finally {
      setSalvandoAndamento(false);
    }
  });

  // ─────────────────────────────────────────────────────────────────────────
  // EMITIR PEDIDO DE COMPRA (vinculado ao card CRM)
  // ─────────────────────────────────────────────────────────────────────────
  // 05/10/2026: a janela e a gravação da solicitação de compra são as mesmas de todo o sistema (ver SolicitacaoCompra.tsx) — lista de itens,
  // prioridade, prazo, centro de custo, vínculo, fornecedor, link, anexos e observações com @menção. O que é só do CRM fica aqui: a nota no
  // histórico do card, que só faz sentido quando a compra saiu de um card com id real (a tela "OPLs em Aberto" pode não ter oportunidade).
  const aoCriarCompraCrm = async (r: { numero_pedido?: string | null; [campo: string]: any }) => {   // any-ok: o resto do pedido criado só é repassado
    if (modalCompras?.id) {
      const { error: errNota } = await supabase.from('crm_historico').insert({
        oportunidade_id: modalCompras.id,
        tipo: 'observacao',
        texto: `Pedido de Compra ${r.numero_pedido} emitido para o setor Compras.`,
        usuario_nome: currentUser?.nome || 'Sistema',
        criado_em: new Date().toISOString(),
      });
      if (errNota) mostrarAviso(`O pedido foi criado, mas a anotação no histórico do card não foi gravada\n${explicarErroDoBanco(errNota)}`, 'atencao');   // 7.62: o erro era ignorado
      else await marcarCardMexido(String(modalCompras.id));
    }
    alert(`Pedido ${r.numero_pedido} criado! Acompanhe na aba Compras.`);
    setModalCompras(null);
    load(true);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // SALVAR OP
  // ─────────────────────────────────────────────────────────────────────────
  // converte string vazia → null (evita 400 em colunas date/uuid no Postgres)
  const limpar = <T,>(v: T) => (v === '' || v === undefined) ? null : v;
  // inteiro >= 0 ou null (campo vazio = sem previsão); o banco recusa negativo
  const inteiroOuNull = (v: unknown) => { const d = String(v ?? '').replace(/\D/g, ''); return d === '' ? null : Number(d.slice(0, 5)); };

  const salvarOportunidade = umaVez('salvar-oportunidade', async () => {
    if (!formNova.titulo?.trim()) return;
    // 26/10/2026: contato do cliente obrigatório (nome e telefone ou e-mail), no card novo e na edição (card perdido ou desistido salva sem)
    const estDestinoNovo = getEst(formNova.estagio_id);
    if (!isPerdido(estDestinoNovo) && !isDesistencia(estDestinoNovo)) {
      const contato = conferirContatoDoCard(formNova);
      if (!contato.ok) { alert(mensagemContatoDoCard(contato)); return; }
    }
    setSalvando(true);
    const p: Database['public']['Tables']['crm_oportunidades']['Insert'] = {
      funil,
      carros_previstos:  inteiroOuNull(formNova.carros_previstos),
      titulo:            formNova.titulo?.trim() || null,
      tipo_licitacao:    formNova.tipo_licitacao  || 'ordinaria',
      numero_edital:     limpar(formNova.numero_edital),
      orgao:             limpar(formNova.orgao),
      data_sessao:       limpar(formNova.data_sessao),
      hora_sessao:       limpar(formNova.hora_sessao) || null,
      sub_status:        formNova.sub_status || 'andamento',
      empresa_vencedora: limpar(formNova.empresa_vencedora) || null,
      data_validade_ata: limpar(formNova.data_validade_ata),
      data_prev_fechamento: limpar(formNova.data_prev_fechamento),
      valor_registrado:  formNova.valor_registrado
        ? numeroOuNulo(formNova.valor_registrado)
        : null,
      valor_acn:         formNova.valor_acn
        ? numeroOuNulo(formNova.valor_acn)
        : null,
      faturamento_empresa: formNova.faturamento_empresa || 'ACN',
      cliente_id:        limpar(formNova.cliente_id),
      estagio_id:        limpar(formNova.estagio_id),
      responsavel_id:    limpar(formNova.responsavel_id),
      responsavel_nome:  limpar(formNova.responsavel_nome),
      motivo_perda:      limpar(arrumarMotivo(formNova.motivo_perda)),
      nome_contato:      limpar(formNova.nome_contato),
      contato:           limpar(formNova.contato),
      contato_email:     limpar(formNova.contato_email),
      prox_contato:      limpar(formNova.prox_contato) || null,
      hora_prox_contato: limpar(formNova.hora_prox_contato) || null,
      participantes:     Array.isArray(formNova.participantes) ? formNova.participantes : [],
    };
    if (!p.estagio_id) {
      const first = estagiosFunil.find(e => !isGanho(e) && !isPerdido(e));
      if (first) p.estagio_id = first.id;
    }
    // 0.4: card novo numa coluna com porta (ex.: "+ Adicionar" em Empenhado) nasce na primeira etapa e passa pela mesma porta do arrastar
    let portaDepois: string | null = null;
    if (!modalOp?.id && p.estagio_id && portaDoCardNovo(getEst(p.estagio_id)) !== 'livre') {
      const primeira = estagiosFunil.find(e => portaDoCardNovo(e) === 'livre');
      if (primeira) { portaDepois = p.estagio_id; p.estagio_id = primeira.id; }
    }
    // a cópia leva também o que esta janela não mostra (CopiarCard.ts); o que está nela vale por cima
    if (!modalOp?.id && formNova._extras) Object.assign(p, { ...formNova._extras, ...p });
    let saveError = null;
    let idSalvo: string | null = modalOp?.id || null;
    if (modalOp?.id) {
      const { error } = await supabase.from('crm_oportunidades').update({ ...p, atualizado_em: new Date().toISOString() }).eq('id', modalOp.id);
      saveError = error;
      if (!error) logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: modalOp.id, changeType: 'UPDATE', oldRow: modalOp, newRow: p, user: currentUser });
    } else {
      const { data: inserido, error } = await supabase.from('crm_oportunidades').insert(p).select('id').single();
      saveError = error;
      if (!error && inserido) { idSalvo = inserido.id; logChange({ module: 'crm', entityType: 'crm_oportunidades', entityId: inserido.id, changeType: 'CREATE', newRow: p, user: currentUser }); }
    }
    setSalvando(false);
    if (saveError) {
      console.error('[CRM] Erro ao salvar oportunidade:', saveError);
      alert('Erro ao salvar: ' + (explicarErroDoBanco(saveError)));
      return;
    }
    if (idSalvo) await avisarParticipantesDoCard(idSalvo, modalOp, formNova, p.titulo);
    setModalOp(null);
    await load();
    if (portaDepois && idSalvo) {
      const { data: novo, error: erroNovo } = await supabase.from('crm_oportunidades').select('*').eq('id', idSalvo).maybeSingle();
      if (erroNovo || !novo) { mostrarAviso(`O card foi criado, mas não deu para abrir a etapa escolhida\n${erroNovo ? explicarErroDoBanco(erroNovo) : 'card não encontrado'}. Arraste-o para lá.`, 'atencao'); return; }
      await passarPelasPortas(novo as unknown as CardCrm, portaDepois, (formNova.empresa_vencedora || undefined) as 'ACN'|'DETECH'|undefined);
    }
  });


  useEffect(() => {
    if (modalAbrir?.id && abrirTabDir === 'formacao_precos') setFormacaoMontadaId(modalAbrir.id);
  }, [modalAbrir?.id, abrirTabDir]);

  useEffect(() => {
    setOplsDoCard([]);
    if (!modalAbrir?.id) return;
    let vivo = true;
    supabase.from('oples').select('*').eq('crm_oportunidade_id', modalAbrir.id).order('opl')
      .then(({ data }) => { if (vivo) setOplsDoCard(data || []); });
    return () => { vivo = false; };
  }, [modalAbrir?.id]);

  useEffect(() => {
    if (!modalAbrir || loading) return;   // com o "Carregando CRM..." na tela (link, F5) a janela ainda não existe: a nota lida ali se perdia, o editor ficava em branco e salvar apagava a que existia
    fetchAbrirTabContent(modalAbrir, abrirTabDir);
    abrirNotaSalvaRef.current = null;
    // pequeno delay para o DOM do contenteditable estar montado
    setTimeout(() => carregarNotaLivre(modalAbrir, abrirTabDir), 100);
  }, [modalAbrir?.id, abrirTabDir, loading]);

  // Registra "últimas visualizadas" — upsert, dispara uma vez por abertura
  // (não por troca de aba dentro do mesmo processo já aberto).
  useEffect(() => {
    if (!modalAbrir?.id || !currentUser?.id) return;
    supabase.from('visualizacoes_recentes')
      .upsert(
        { usuario_id: currentUser.id, tipo: 'crm', registro_id: modalAbrir.id, visualizado_em: new Date().toISOString() },
        { onConflict: 'usuario_id,tipo,registro_id' }
      ).then(() => {});
  }, [modalAbrir?.id, currentUser?.id]);

  // Carrega a lista de "Últimas Visualizadas" (20 mais recentes do usuário)
  const carregarRecentesCrm = useCallback(async () => {
    if (!currentUser?.id) return;
    setRecentesCrmLoading(true);
    const { data, error } = await supabase.from('visualizacoes_recentes')
      .select('registro_id, visualizado_em')
      .eq('usuario_id', currentUser.id).eq('tipo', 'crm')
      .order('visualizado_em', { ascending: false }).limit(20);
    if (error) { setErroRecentes(explicarErroDoBanco(error)); setRecentesCrmLoading(false); return; }   // 7.62: lia como "nenhuma oportunidade visualizada"
    setErroRecentes('');
    setRecentesCrm(data || []);
    setRecentesCrmLoading(false);
  }, [currentUser?.id]);
  useEffect(() => { if (abaInterna === 'recentes') carregarRecentesCrm(); }, [abaInterna, carregarRecentesCrm]);

  // ── resize do modal Abrir (drag divider) ──
  useEffect(() => {
    if (!abrirIsDragging) return;
    const handleMove = (e: MouseEvent) => {
      const container = abrirContainerRef.current;
      if (!container) return;
      const containerW = container.getBoundingClientRect().width;
      const dx = e.clientX - abrirDragStartX.current;
      const newW = Math.min(70, Math.max(25, abrirDragStartW.current + (dx / containerW) * 100));
      setAbrirLeftWidth(newW);
    };
    const handleUp = () => setAbrirIsDragging(false);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
  }, [abrirIsDragging]);

  /** Abre o modal de edição da OP com o formulário já preenchido. As datas vêm
   *  do banco como timestamp e o <input type="date"> só aceita AAAA-MM-DD. */
  const abrirEdicaoOpl = async (o: Opl) => {
    // A lista só carrega ALGUMAS colunas da OP. Partir dela abria o formulário com o resto vazio —
    // resumo dos serviços, origem da venda, seriais, terceiro, veículo do catálogo... — e o "Salvar"
    // gravava tudo, inclusive esses vazios que a pessoa nunca viu (achado em 29/09/2026, na OP
    // 1482.1502: o banco tinha o resumo e a origem, a tela abria em branco). Por isso o formulário
    // parte da OP INTEIRA, lida do banco na hora de abrir.
// V2c do "ver valores no banco" (24/11/2026): o valor da OP mora em `oples_valores`; a leitura que alimenta formulário, cópia e conta de divisão o traz de lá (nulo se a pessoa não vê)
    const { data: lidaEdicao, error } = await supabase.from('oples').select('*').eq('id', o.id).maybeSingle();
    const completa = lidaEdicao ? (await anexarValoresDaOp(lidaEdicao)).op : lidaEdicao;
    if (error || !completa) {
      mostrarAviso(`Não foi possível abrir a edição\n${error ? explicarErroDoBanco(error) : 'A OP não foi encontrada — pode ter sido excluída. Atualize a tela.'}`, 'erro');
      return;
    }
    const soData = (v: unknown) => (v ? String(v).slice(0, 10) : '');
    setOplFormEdit({
      ...completa,
      data_entrada:             soData(completa.data_entrada),
      data_prevista_entrega:    soData(completa.data_prevista_entrega),
      data_chegada_veiculo:     soData(completa.data_chegada_veiculo),
      prazo_entrega_comercial:  soData(completa.prazo_entrega_comercial),
      prazo_entrega_producao:   soData(completa.prazo_entrega_producao),
      data_aceite_cliente:      soData(completa.data_aceite_cliente),
      prazo_dias_apos_chegada:  completa.prazo_dias_apos_chegada == null ? '' : String(completa.prazo_dias_apos_chegada),   // 24/11/2026: o campo de tela é texto (só dígitos)
      cliente_documento:        formatarDocumento(completa.cliente_documento),   // 27/11/2026: mostrado com a máscara; grava só os dígitos
    });
    setOplEditando(completa);
  };

  /** Abre a janela de perguntas sobre o carro de uma OP (03/12/2026, pedido do usuário). Lê a OP do banco na hora (a lista não traz os itens vendidos).
   *  `soSeHouver`: usado logo depois de a OP nascer em Empenhado, só abre se há pergunta sem resposta (nunca abre uma janela vazia); pelo botão da lista abre sempre, e a própria janela
   *  explica quando não há o que responder. Leitura recusada nunca vale como "sem perguntas": o botão avisa; no automático a faixa da "Editar OP" repete o aviso. */
  const abrirPerguntasDaOpl = async (id: string, soSeHouver = false) => {
    const { data: lida, error } = await supabase.from('oples')
      .select('id,opl,status_geral,tipo_projeto,itens_vendidos,veiculo_id,bom_itens').eq('id', id).maybeSingle();
    if (error || !lida) {
      if (!soSeHouver) mostrarAviso(`Não foi possível abrir as perguntas\n${error ? explicarErroDoBanco(error) : 'A OP não foi encontrada: atualize a tela.'}`, 'erro');
      return;
    }
    if (soSeHouver) {
      try {
        const faltam = await perguntasSemRespostaDaOp(lida, { aceitaSemVeiculo: podeResponderSemVeiculo(lida.tipo_projeto) });
        if (!(faltam > 0)) return;
      } catch { return; }
    }
    setOplPerguntas(lida as unknown as Opl);
  };

  // 6.1 (25/12/2026): "Salvar e reenviar". Já confirmado no botão; o que ainda falta reabre a janela, com o que falta no alto (decisão do Matheus: salva e não reenvia).
  const reenviarDepoisDeSalvar = async (o: Opl, noLote: boolean, naoAtualizadas: string[] = []) => {
    setOplSalvando(true);
    let faltouNesta = false;
    let abriuFiscal = false;
    try {
      if (noLote) {
        const outras = await lerOutrasUnidadesDoLote(o);
        if (outras.erro) { mostrarAviso(`As mudanças foram salvas, mas não li as outras unidades do lote: ${outras.erro}. Nada foi reenviado.`, 'erro'); return; }
        const todas = [o, ...(outras.lista as Opl[])].filter((x) => x.status_geral === 'Devolvida Comercial');
        const devolvidas = todas.filter((x) => !naoAtualizadas.includes(String(x.opl)));   // a que a edição do lote não alcançou não volta com o dado antigo
        const semEdicao = todas.filter((x) => naoAtualizadas.includes(String(x.opl))).map((x) => `${x.opl}: a edição do lote não a atualizou`);
        const dev = await lerDevolucoes(devolvidas.map((x) => x.id));
        if (!dev.porOp) { mostrarAviso(`As mudanças foram salvas, mas não li quem devolveu: ${dev.erro}. Nada foi reenviado.`, 'erro'); return; }
        // motivos diferentes entre as unidades: mostra um por um antes de reenviar (a edição pode ter resolvido só o desta)
        const perguntar = devolvidas.some((x) => motivoDaDevolucao(x) !== motivoDaDevolucao(o));
        const r = await reenviarDevolvidasDoLoteDaOp({ ops: devolvidas, devolucoes: dev.porOp, usuario: currentUser, perguntar });
        if (r.erro) { mostrarAviso(`As mudanças foram salvas, mas ${r.erro}`, 'erro'); return; }
        if (r.parou) { mostrarAviso('As mudanças foram salvas. Nada foi reenviado.', 'atencao'); return; }
        const ficam = [...semEdicao, ...r.deFora];
        const linhas = [r.feitas ? `${r.feitas} OP(s) reenviada(s).` : 'Nenhuma OP foi reenviada.', ...(ficam.length ? ['Ficam devolvidas:', ...ficam] : []), ...r.falhas];
        mostrarAviso(linhas.join('\n'), ficam.length || r.falhas.length || !r.feitas ? 'atencao' : 'ok');
        if (r.aoFiscal.length) { abriuFiscal = true; setReenvioAoFiscal(true); setLiberandoAoFiscal(r.aoFiscal.map((x) => x.id)); }
        faltouNesta = r.deFora.some((x) => x.startsWith(`${o.opl}:`));
        return;
      }
      const dev = await lerDevolucoes([o.id]);
      if (!dev.porOp) { mostrarAviso(`As mudanças foram salvas, mas não li quem devolveu: ${dev.erro}. A OP não foi reenviada.`, 'erro'); return; }
      const r = await reenviarDevolvidaDaOp({ op: o, devolucao: dev.porOp[o.id], usuario: currentUser, perguntar: false });
      if (r.tipo === 'fiscal') { setReenvioAoFiscal(true); setLiberandoAoFiscal([o.id]); }
      else if (r.tipo === 'faltando') { mostrarAviso(`Salvo. A OP ${o.opl} continua devolvida: falta ${listaEmTexto(r.faltam)}.`, 'atencao'); faltouNesta = true; }
      else if (r.tipo === 'erro') mostrarAviso(`Salvo, mas a OP não foi reenviada: ${r.frase}`, 'erro');
      else if (r.tipo === 'mudou') mostrarAviso('Salvo. A OP já tinha mudado de situação e não foi reenviada.', 'atencao');
      else if (r.tipo === 'feito') {
        mostrarAviso(`OP ${o.opl} salva e reenviada para ${r.para}.`, 'ok');
        if (r.avisos.length) mostrarAviso(`A OP foi reenviada, mas ${r.avisos.join(' e ')}.`, 'atencao');
      }
    } finally {
      setOplSalvando(false);
      setOplEditando(null);
      await fetchOplsEmAberto();
      if (faltouNesta && !abriuFiscal) {
        await abrirEdicaoOpl(o);
        if (noLote) setOplFormEdit((f) => ({ ...f, __escopo: 'lote' }));   // reabre no mesmo escopo em que a pessoa estava
      }
    }
  };

  const salvarOplEdit = umaVez('salvar-opl-edit', async (reenviar?: boolean) => {
    if (!oplEditando) return;
    // R17 (13/10/2026): o CEP de entrega que a pessoa mexeu precisa ser válido (a conferência da embalagem); o que já estava gravado e não mudou não trava a edição
    const recusaCep = await conferirCepAntesDeSalvar(oplFormEdit.destino_cep, 'CEP de entrega', oplEditando.destino_cep);
    if (recusaCep) { mostrarAviso(recusaCep, 'atencao'); return; }
    // 27/11/2026: o CPF/CNPJ do cliente (pedido do Financeiro para cotar frete) só é conferido se foi digitado; OP antiga sem ele não trava a edição
    const recusaDocumento = erroDoDocumentoDoCliente(oplFormEdit.cliente_documento, false);
    if (recusaDocumento) { mostrarAviso(recusaDocumento, 'atencao'); return; }
    // 25/11/2026: "Somente serviço de terceiro" é uma rota inteira (a OP pula o PCP e espera o prestador): a edição comercial não troca de ou para ele; o Admin faz pela edição completa da OP
    if ((oplFormEdit.fluxo_entrega || '') !== (oplEditando.fluxo_entrega || '') && (soTerceiros(oplFormEdit.fluxo_entrega) || soTerceiros(oplEditando.fluxo_entrega))) {
      mostrarAviso('O fluxo "Somente serviço de terceiro" não se troca por esta tela: ele muda a etapa da OP. Peça ao Admin para trocar pela edição completa da OP.', 'atencao'); return;
    }
    setOplSalvando(true);

    const qtdAnterior = Number(oplEditando.quantidade) || 1;
    const qtdNova = Number(oplFormEdit.quantidade) || 1;
    const baseOpl = (oplEditando.opl || '').trim();
    const jaEhSufixo = /\/\d+$/.test(baseOpl);

    // Aumentar a quantidade numa OP já cadastrada não desmembra sozinho —
    // pergunta se quer desmembrar de verdade agora, gerando OPs /02../NN a
    // partir desta (que vira a unidade /01 implícita, sem renomear — o
    // texto "opl" original é referenciado por número em várias outras
    // tabelas, então não é seguro renomear uma OP já em andamento). Mesmo
    // padrão de sufixo da criação (NovaOpOsModal.tsx). Só oferece a opção
    // se esta OP não for ela mesma já um sufixo /NN de outra.
    // Envio direto (kit, material) não desmembra: não passa pela produção,
    // então não há veículo para acompanhar um a um — só muda a quantidade.
    const ehEnvio = soEnvio(oplFormEdit.fluxo_entrega || oplEditando.fluxo_entrega) || soTerceiros(oplFormEdit.fluxo_entrega || oplEditando.fluxo_entrega);   // 25/11/2026: a OP só de terceiro também não desmembra por aqui (cada unidade precisa do seu serviço aberto)
    // 0.2 (PLANO_COMERCIAL, 24/12/2026): três caminhos (desmembrar, só mudar a quantidade, voltar sem gravar) e só antes de o PCP liberar a lista (decisão do Matheus)
    let desmembrar = false;
    if (qtdNova > qtdAnterior && qtdNova > 1 && !jaEhSufixo && !ehEnvio) {
      const motivo = motivoQueNaoDesmembra({ numero: baseOpl, status: oplEditando.status_geral, envio: ehEnvio, veValores: currentUser?.ver_valores !== false });
      const titulo = `A quantidade passou de ${qtdAnterior} para ${qtdNova}`;
      const escolha = await escolher(
        motivo ? `${titulo}\n\n${motivo}`
          : `${titulo}\n\nDesmembrar cria uma OP por veículo: ${baseOpl} fica como a 1ª unidade e nascem ${baseOpl}/02 a /${String(qtdNova).padStart(2, '0')}, com os mesmos itens e dados, na mesma situação. O valor é dividido entre elas.`,
        motivo ? [{ id: 'quantidade', rotulo: 'Só mudar a quantidade', principal: true }]
          : [{ id: 'quantidade', rotulo: 'Só mudar a quantidade' }, { id: 'desmembrar', rotulo: `Desmembrar em ${qtdNova} OPs`, principal: true }]);
      if (!escolha) { setOplSalvando(false); return; }
      desmembrar = escolha === 'desmembrar';
    }

    // Texto vazio vira null no banco; número vazio também (e não 0, que valeria
    // como "custa zero"). O modal entrega tudo como texto.
    const txt = (v: unknown) => (v == null || String(v).trim() === '' ? null : String(v).trim());
    const num = (v: unknown) => {
      const s = String(v ?? '').trim().replace(',', '.');
      if (!s) return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    };

    const oplPayload: Database['public']['Tables']['oples']['Update'] = {
      // identificação
      cliente_nome:          txt(oplFormEdit.cliente_nome),
      cliente_final:         txt(oplFormEdit.cliente_final),
      cliente_documento:     documentoParaGravar(oplFormEdit.cliente_documento),   // 27/11/2026: só dígitos; vale também para o lote inteiro
      tipo_projeto:          txt(oplFormEdit.tipo_projeto),
      // 0.3: sem resposta continua sem resposta; nunca vira ACN sozinho
      faturamento_empresa:   txt(oplFormEdit.faturamento_empresa),
      faturamento_empresa_servico: txt(oplFormEdit.faturamento_empresa_servico),   // 26/12/2026: como o da NFS-e, estava na janela e não era gravado; vazio = a mesma empresa da OP
      quantidade:            qtdNova,
      origem_venda:          txt(oplFormEdit.origem_venda),
      canal_venda:           txt(oplFormEdit.canal_venda),
      vendedor:              txt(oplFormEdit.vendedor),
      edital:                txt(oplFormEdit.edital),
      proposta:              txt(oplFormEdit.proposta),
      numero_nf:             txt(oplFormEdit.numero_nf),
      numero_nf_servico:     txt(oplFormEdit.numero_nf_servico),   // 26/12/2026: o campo estava na janela e nunca era gravado
      // veículo / envio
      fluxo_entrega:         txt(oplFormEdit.fluxo_entrega),
      veiculo_id:            txt(oplFormEdit.veiculo_id),
      modelo:                txt(oplFormEdit.modelo),
      veiculo:               txt(oplFormEdit.veiculo),
      chassi:                txt(oplFormEdit.chassi),
      placa:                 txt(oplFormEdit.placa),
      local_instalacao:      txt(oplFormEdit.local_instalacao),
      destino_cidade:        txt(oplFormEdit.destino_cidade),
      destino_uf:            txt(oplFormEdit.destino_uf),
      destino_cep:           soDigitosCep(oplFormEdit.destino_cep) === soDigitosCep(oplEditando.destino_cep) ? txt(oplFormEdit.destino_cep) : cepParaGravar(oplFormEdit.destino_cep),
      destino_logradouro:    txt(oplFormEdit.destino_logradouro),
      destino_numero:        txt(oplFormEdit.destino_numero),
      destino_bairro:        txt(oplFormEdit.destino_bairro),
      destino_complemento:   txt(oplFormEdit.destino_complemento),
      destino_destinatario:  txt(oplFormEdit.destino_destinatario),
      destino_telefone:      txt(oplFormEdit.destino_telefone),
      frete_responsavel:     txt(oplFormEdit.frete_responsavel),
      // 09/12/2026: a seleção guarda o texto 'true'/'false'; vazio = ninguém respondeu
      somar_frete:           String(oplFormEdit.somar_frete ?? '') === '' ? null : String(oplFormEdit.somar_frete) === 'true',
      envio_obs:             txt(oplFormEdit.envio_obs),
      // datas e prazos
      data_entrada:            txt(oplFormEdit.data_entrada) as string | undefined,   // a coluna é obrigatória: vazio é recusado pelo banco, como sempre foi
      data_chegada_veiculo:    txt(oplFormEdit.data_chegada_veiculo),
      data_prevista_entrega:   txt(oplFormEdit.data_prevista_entrega),
      prazo_entrega_comercial: txt(oplFormEdit.prazo_entrega_comercial),
      prazo_entrega_producao:  txt(oplFormEdit.prazo_entrega_producao),
      data_aceite_cliente:     txt(oplFormEdit.data_aceite_cliente),
      prazo_dias_apos_chegada: diasParaGravar(oplFormEdit.prazo_dias_apos_chegada),   // 24/11/2026: dias depois da chegada do veículo; o banco recalcula a entrega
      prazo_garantia:          txt(oplFormEdit.prazo_garantia),
      // faturamento
      cnpj_faturamento:         txt(oplFormEdit.cnpj_faturamento),
      razao_social_faturamento: txt(oplFormEdit.razao_social_faturamento),
      centro_custo:             txt(oplFormEdit.centro_custo),
      observacoes_faturamento:  txt(oplFormEdit.observacoes_faturamento),
      // responsáveis
      responsavel_comercial:  txt(oplFormEdit.responsavel_comercial),
      responsavel_engenharia: txt(oplFormEdit.responsavel_engenharia),
      responsavel_producao:   txt(oplFormEdit.responsavel_producao),
      responsavel_qualidade:  txt(oplFormEdit.responsavel_qualidade),
      responsavel_fiscal:     txt(oplFormEdit.responsavel_fiscal),
      responsavel_almox:      txt(oplFormEdit.responsavel_almox),
      // serviço de terceiro e textos
      servico_terceiro:       !!oplFormEdit.servico_terceiro,
      obs_servico_terceiro:   txt(oplFormEdit.obs_servico_terceiro),
      // a lista é o que manda (os selos na tela de detalhe leem dela); o campo
      // singular antigo continua espelhando o primeiro tipo, porque telas mais
      // velhas ainda leem dele. Desmarcar "precisa de terceiro" limpa os dois,
      // senão sobrava etiqueta de um serviço que já não existe (24/09/2026).
      tipos_servico_terceiro: oplFormEdit.servico_terceiro && Array.isArray(oplFormEdit.tipos_servico_terceiro)
        && oplFormEdit.tipos_servico_terceiro.length ? oplFormEdit.tipos_servico_terceiro : null,
      tipo_servico_terceiro:  oplFormEdit.servico_terceiro && Array.isArray(oplFormEdit.tipos_servico_terceiro)
        && oplFormEdit.tipos_servico_terceiro.length ? oplFormEdit.tipos_servico_terceiro[0] : null,
      resumo_servicos:        txt(oplFormEdit.resumo_servicos),
      especificacoes:         txt(oplFormEdit.especificacoes),
      observacoes_comercial:  txt(oplFormEdit.observacoes_comercial),
      observacoes_atencao:    txt(oplFormEdit.observacoes_atencao),
      seriais_equipamentos:   txt(oplFormEdit.seriais_equipamentos),
    };
    // Valor só é gravado por quem enxerga valor: para quem tem `ver_valores`
    // desligado o campo nem aparece no modal, e mandar o que ele não viu
    // apagaria o valor de venda sem ninguém perceber.
    if (currentUser?.ver_valores !== false) {
      oplPayload.valor_total                   = num(oplFormEdit.valor_total);
      oplPayload.valor_mao_de_obra             = num(oplFormEdit.valor_mao_de_obra);
      oplPayload.valor_mao_de_obra_serralheria = num(oplFormEdit.valor_mao_de_obra_serralheria);
    }
    // Só grava o que a pessoa MUDOU (29/09/2026). O "Salvar" mandava TODOS os campos do formulário;
    // campo que ninguém tocou não deve ser regravado — nem por engano de leitura, nem por cima do que
    // outro setor alterou enquanto a janela ficou aberta.
    const CAMPOS_DATA = new Set(['data_entrada', 'data_chegada_veiculo', 'data_prevista_entrega', 'prazo_entrega_comercial', 'prazo_entrega_producao', 'data_aceite_cliente']);
    const CAMPOS_NUM  = new Set(['quantidade', 'prazo_dias_apos_chegada', 'valor_total', 'valor_mao_de_obra', 'valor_mao_de_obra_serralheria']);
    const norm = (k: string, v: unknown) => {
      if (k === 'servico_terceiro') return v ? '1' : '0';
      if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) return '';
      if (Array.isArray(v)) return JSON.stringify(v);
      if (CAMPOS_DATA.has(k)) return String(v).slice(0, 10);
      if (CAMPOS_NUM.has(k)) return String(Number(v));
      return String(v).trim();
    };
    const mudados: Record<string, unknown> = Object.fromEntries(
      Object.entries(oplPayload).filter(([k, v]) => norm(k, v) !== norm(k, oplEditando[k])));
    // Desmembrando, a própria OP é a unidade 1: tudo o que foi digitado é gravado nela, com quantidade 1 e a parte dela do valor
    let valores: ValoresDaOp[] = [];
    let valorCheio: ValoresDaOp = {};
    if (desmembrar) {
      // o valor é dividido entre as unidades: sem conseguir ler o que está gravado não se desmembra (leitura recusada não pode virar unidade sem valor)
      const { op: atual, erro: erroValor } = await anexarValoresDaOp<{ id: string } & ValoresDaOp>({ id: String(oplEditando.id) });
      if (erroValor) { setOplSalvando(false); alert(`Não foi possível ler o valor da OP para dividir entre as unidades: ${erroValor}. Nada foi gravado.`); return; }
      valorCheio = {
        valor_total: (oplPayload.valor_total ?? atual.valor_total) as number | null,
        valor_mao_de_obra: (oplPayload.valor_mao_de_obra ?? atual.valor_mao_de_obra) as number | null,
        valor_mao_de_obra_serralheria: (oplPayload.valor_mao_de_obra_serralheria ?? atual.valor_mao_de_obra_serralheria) as number | null,
      };
      valores = valoresDasUnidades(valorCheio, qtdNova);
      Object.assign(mudados, { quantidade: 1, ...valores[0] });
    }
    if (!Object.keys(mudados).length) {
      if (reenviar) { await reenviarDepoisDeSalvar(oplEditando, oplFormEdit.__escopo === 'lote'); return; }
      setOplSalvando(false); setOplEditando(null); return;
    }
    // Onda 3 (D21/D22 do PLANO_COMERCIAL): depois do kit, o que refaz só muda por pedido; o gerente muda com motivo
    const gerente = podeEditarOplCompleta(currentUser);
    const trava = motivoDaTrava(oplEditando, mudados, gerente);
    if (trava) { setOplSalvando(false); mostrarAviso(trava, 'erro'); return; }
    // D7 (26/12/2026): com a nota emitida o valor e o número da nota só mudam com um gerente; a nota pode ter saído com a janela aberta, então confere o que está gravado agora
    if (!gerente && camposDaNotaMudados(mudados).length) {
      const { data: naOp, error: erroNota } = await supabase.from('oples').select('numero_nf,numero_nf_servico,data_emissao_nf,status_geral').eq('id', oplEditando.id).maybeSingle();
      if (erroNota || !naOp) { setOplSalvando(false); mostrarAviso(`Não foi possível conferir se a nota já saiu${erroNota ? `: ${explicarErroDoBanco(erroNota)}` : ''}\nNada foi gravado.`, 'erro'); return; }
      const motivoNota = motivoDaNota(naOp, mudados, gerente);
      if (motivoNota) { setOplSalvando(false); mostrarAviso(motivoNota, 'erro'); return; }
    }
    if ('fluxo_entrega' in mudados) {
      const recusa = await motivoQueNaoTrocaOFluxo(oplEditando);
      if (recusa) { setOplSalvando(false); mostrarAviso(recusa, 'erro'); return; }
    }
    // "Esta alteração vale para: o lote inteiro" (16/10/2026): confirma ANTES de gravar qualquer coisa, para cancelar não deixar a OP aberta alterada e as outras não
    const noLote = oplFormEdit.__escopo === 'lote';
    const camposLote = noLote ? camposDoLote(mudados) : [];
    let irmasDoLote: Opl[] = [];
    if (noLote && camposLote.length) {
      const outras = await lerOutrasUnidadesDoLote(oplEditando);
      irmasDoLote = (outras.lista as Opl[]).filter(o => !STATUS_FECHADOS_PARA_LOTE.includes(String(o.status_geral)));
      const rotulo = (k: string) => CAMPOS_OPL_COMERCIAL.find(c => c.campo === k)?.rotulo?.replace(/^[^\wÀ-ú]+/, '') || k;
      const ok = !outras.erro && await confirmar(
        `Aplicar também nas outras ${outras.lista.length} unidades do lote?\n\n${camposLote.map(k => `• ${rotulo(k)}`).join('\n')}\n\n` +
        `Só estes campos vão para as outras unidades; chassi, placa, veículo, status e NF não mudam, e unidade já faturada ou cancelada não é mexida.`);
      if (outras.erro) mostrarAviso(`Não consegui ler as outras unidades do lote (${outras.erro}). Nada foi salvo.`, 'erro');
      if (!ok) { setOplSalvando(false); return; }
    }
    const motivoMudanca = await motivoDoGerente([oplEditando, ...irmasDoLote], mudados, gerente);
    if (motivoMudanca == null) { setOplSalvando(false); return; }
    // 0.7: a edição só vale se a OP ainda está na etapa que a janela mostrou (senão passaria por cima de quem mexeu depois)
    const { error } = await gravarOPSeNaEtapa(oplEditando, { ...mudados, data_atualizacao: new Date().toISOString() } as Database['public']['Tables']['oples']['Update']);
    if (error) { setOplSalvando(false); alert('Erro ao salvar: ' + explicarErroDoBanco(error)); return; }
    logChange({ module: 'comercial', entityType: 'oples', entityId: oplEditando.id, changeType: 'UPDATE',
      oldRow: Object.fromEntries(Object.keys(mudados).map(k => [k, oplEditando[k]])), newRow: mudados, user: currentUser });
    if (desmembrar) {
      // a quantidade 1 vem do próprio desmembrar: não é mudança de venda para ninguém
      const recados = await depoisDaMudanca({ antes: oplEditando, mudados: Object.fromEntries(Object.entries(mudados).filter(([k]) => k !== 'quantidade')), usuario: currentUser, motivo: motivoMudanca });
      if (recados.length) mostrarAviso(recados.join(' '), 'atencao');
      await criarUnidades(oplEditando, mudados, baseOpl, qtdNova, valores, valorCheio);
      if (reenviar) mostrarAviso('A OP foi desmembrada. Reenvie as unidades pela lista, no botão "Reenviar as devolvidas".', 'atencao');
      return;
    }
    let outrasUnidades: UnidadeMudada[] = [];
    let naoAtualizadas: string[] = [];
    if (noLote) {
      if (!camposLote.length) {
        mostrarAviso('Salvo só nesta unidade: os campos alterados (chassi, placa, veículo, status ou NF) são de cada carro e não vão para o lote.', 'atencao');
      } else {
        const r = await aplicarNoLote({ op: oplEditando, mudados, usuario: currentUser, ehGerente: gerente, origem: 'Edição do Comercial (vale para o lote inteiro)', motivo: motivoMudanca, semAviso: true });
        outrasUnidades = r.unidades;
        naoAtualizadas = [...r.puladas.map((p) => p.opl), ...r.falhas.map((f) => f.split(':')[0]), ...(r.erroLeitura ? irmasDoLote.map((x) => String(x.opl)) : [])];
        const totalOutras = r.erroLeitura ? 0 : (r.atualizadas.length + r.iguais + r.puladas.length + r.falhas.length);
        mostrarAviso(textoDoResultadoLote(r, totalOutras), loteComProblema(r) ? 'erro' : (r.puladas.length || r.avisos.length ? 'atencao' : 'ok'));
      }
    }
    // avisa quem está com a OP, leva o endereço ao frete em cotação e responde a quem pediu a correção (3.1 e 3.3)
    const avisos = await depoisDaMudanca({ antes: oplEditando, mudados, outras: outrasUnidades, usuario: currentUser, motivo: motivoMudanca });
    setOplSalvando(false);
    if (avisos.length) mostrarAviso(avisos.join(' '), 'atencao');
    if (reenviar) { await reenviarDepoisDeSalvar({ ...oplEditando, ...mudados } as Opl, noLote, naoAtualizadas); return; }
    setOplEditando(null);
    fetchOplsEmAberto();
  });

  // Cria as unidades 02..N como cópias da OP já gravada (mesma lista do "Copiar OP": itens, lista de material, respostas sobre o carro e anexos de documento), sem chassi nem placa,
  // com a parte do valor e na situação da original; as que não têm os dados obrigatórios vão ao Comercial (PLANO_COMERCIAL 0.2)
  const criarUnidades = async (original: Opl, mudados: Record<string, unknown>, base: string, quantidade: number, valores: ValoresDaOp[], cheio: ValoresDaOp) => {
    const salva = { ...original, ...mudados, id: original.id } as Opl;
    const faltam = salva.status_geral === 'Em Espera PCP' ? await camposQueFaltam(salva) : [];
    const agora = new Date().toISOString();
    const motivoFaltam = `Faltam dados obrigatórios para seguir ao PCP: ${listaEmTexto(faltam)}. Complete em "Editar" e reenvie.`;
    const numeros = numerosDasUnidades(base, quantidade);
    const r = await copiarOp({
      origem: salva, numeros, usuario: currentUser, max: numeros.length,
      ajustar: (i) => ajusteDaUnidade({ original: salva, valores: valores[i + 1], faltam, motivoFaltam, agora }),
      frases: { nova: `Unidade criada ao desmembrar a OP ${base}`, origem: `OP desmembrada em ${quantidade} unidades (${numeros[0]} até ${numeros[numeros.length - 1]}).` },
    });
    setOplSalvando(false);
    if (r.erro) {
      // as unidades não nasceram: a original volta a valer por todas (quantidade nova e valor inteiro), para o valor não sumir
      const { data: voltou, error: erroVolta } = await supabase.from('oples').update({ quantidade, valor_total: cheio.valor_total, valor_mao_de_obra: cheio.valor_mao_de_obra, valor_mao_de_obra_serralheria: cheio.valor_mao_de_obra_serralheria }).eq('id', original.id).select('id');
      mostrarAviso(`As unidades não foram criadas\n${r.erro}` + (erroVolta || !voltou?.length
        ? `\nE a OP ${base} ficou com quantidade 1 e só a parte dela do valor: corrija a quantidade para ${quantidade} e o valor na edição.`
        : `\nA OP ${base} ficou com a quantidade ${quantidade} e o valor inteiro, sem desmembrar.`), 'erro');
    } else {
      mostrarAviso(`Desmembrado: ${base} (unidade 1) + ${r.criadas.length} OP(s) novas, de ${numeros[0]} até ${numeros[numeros.length - 1]}.`
        + (faltam.length ? `\nAs novas voltaram ao Comercial: faltam ${listaEmTexto(faltam)}.` : '')
        + (r.avisos.length ? `\n${r.avisos.join('\n')}` : ''), r.avisos.length || faltam.length ? 'atencao' : 'ok');
      if (faltam.length) contarDevolvidasComercial();
    }
    setOplEditando(null);
    fetchOplsEmAberto();
  };

  // ── Lançamento em lote: chassi/placa/CNPJ de todas as unidades de um lote ──
  // (irmaos já vem ordenado por sufixo /01../NN pelo chamador)
  const abrirModalLote = (todas: Opl[]) => {
    // Fluxo misto (M2, 27/10/2026): lote com unidades de produção e de envio — chassi, placa e CNPJ só para as de produção; a colagem de chassis do Excel distribui "em ordem entre as unidades
    // sem chassi", e sem este filtro ela entregaria chassi para unidade de envio. Lote de um fluxo só (inclusive o antigo só de envio) abre com todas, como sempre.
    const irmaos = loteTemEnvioEProducao(todas) ? todas.filter((o) => !ehUnidadeDeEnvio(o)) : todas;
    setModalLoteFora(todas.length - irmaos.length);
    const form: Record<string, Record<string, string>> = {};
    irmaos.forEach(o => {
      form[o.id] = {
        chassi: o.chassi || '', placa: o.placa || '',
        cnpj_faturamento: o.cnpj_faturamento || '', razao_social_faturamento: o.razao_social_faturamento || '',
        veiculo_id: o.veiculo_id || '', modelo: o.modelo || '',
      };
    });
    setLoteForm(form);
    setLoteColar('');
    setModalLote(irmaos);
  };

  const setLoteCampo = (id: string, campo: string, valor: string) =>
    setLoteForm(f => ({ ...f, [id]: { ...f[id], [campo]: valor } }));

  // Veículo do lote inteiro (pedido do usuário em 29/09/2026): o "🚗 Lote" só lançava chassi, placa e
  // CNPJ, mas o carro é o mesmo nas unidades — e é ele que permite guardar a configuração do Conjunto
  // Elétrico. Escolher aqui vale para todas; chassi e placa continuam por unidade (podem ficar vazios:
  // o carro chega zero km).
  const veiculoComumDoLote = () => {
    const ids = new Set((modalLote || []).map(o => loteForm[o.id]?.veiculo_id || ''));
    return ids.size === 1 ? [...ids][0] as string : '';
  };
  const aplicarVeiculoNoLote = (p: { veiculo_id: string; modelo?: string }) =>
    setLoteForm(f => {
      const novo = { ...f };
      (modalLote || []).forEach(o => {
        novo[o.id] = { ...novo[o.id], veiculo_id: p.veiculo_id, ...(p.modelo !== undefined ? { modelo: p.modelo } : {}) };
      });
      return novo;
    });

  // Cola uma lista vinda do Excel (Ctrl+C na planilha, Ctrl+V aqui) e aplica
  // às unidades do lote. Duas situações:
  //  - Veículo já emplacado: colando Placa + Chassi (2 colunas, em qualquer
  //    ordem — reconhece o formato da placa) cada linha é casada com a
  //    unidade que JÁ TEM aquela placa cadastrada, sem depender da ordem.
  //  - Veículo 0KM sem placa ainda: colando só uma coluna de chassis (ou
  //    linhas sem placa reconhecível), distribui em ordem entre as unidades
  //    do lote que ainda não têm chassi nem placa preenchidos.
  const REGEX_PLACA = /^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$/i;
  const aplicarColaChassis = () => {
    if (!modalLote) return;
    const linhasRaw = loteColar.split('\n').map(l => l.trim()).filter(Boolean);
    if (linhasRaw.length === 0) return;

    const linhas = linhasRaw.map(l => {
      const partes = l.split(/\t|;/).map(p => p.trim()).filter(Boolean);
      if (partes.length < 2) return { chassi: partes[0] || '', placa: '' };
      const idxPlaca = partes.findIndex(p => REGEX_PLACA.test(p.replace(/\s/g, '')));
      if (idxPlaca >= 0) {
        return { placa: partes[idxPlaca], chassi: partes.find((_, i) => i !== idxPlaca) || '' };
      }
      // Nenhuma coluna parece placa — assume ordem [chassi, placa]
      return { chassi: partes[0], placa: partes[1] || '' };
    });

    setLoteForm(f => {
      const novo = { ...f };
      const usados = new Set<string>();

      // 1) Casa por placa já cadastrada na unidade (mais confiável que ordem)
      const semCasamento: typeof linhas = [];
      for (const linha of linhas) {
        let casou = false;
        if (linha.placa) {
          const alvo = modalLote.find(o => !usados.has(o.id) &&
            (novo[o.id]?.placa || '').trim().toUpperCase() === linha.placa.toUpperCase());
          if (alvo) {
            usados.add(alvo.id);
            novo[alvo.id] = {
              ...novo[alvo.id],
              chassi: linha.chassi || novo[alvo.id].chassi,
              placa: linha.placa || novo[alvo.id].placa,
            };
            casou = true;
          }
        }
        if (!casou) semCasamento.push(linha);
      }

      // 2) O restante (sem placa reconhecida/casada) distribui em ordem
      // entre as unidades ainda sem chassi e sem placa (veículo 0KM sem
      // vínculo definido ainda).
      const livres = modalLote.filter(o => !usados.has(o.id) && !novo[o.id]?.chassi && !novo[o.id]?.placa);
      semCasamento.forEach((linha, i) => {
        const alvo = livres[i];
        if (!alvo) return;
        novo[alvo.id] = {
          ...novo[alvo.id],
          chassi: linha.chassi || novo[alvo.id].chassi,
          placa: linha.placa || novo[alvo.id].placa,
        };
      });

      return novo;
    });
  };

  const salvarLote = umaVez('salvar-lote', async () => {
    if (!modalLote) return;
    setLoteSalvando(true);
    // Onda 3 (D21/D22): trocar o veículo depois do kit só por pedido; o gerente, com motivo
    const trocas = modalLote.flatMap(o => {
      const d = loteForm[o.id] || {};
      return (d.veiculo_id || '') === (o.veiculo_id || '') ? [] : [{ id: String(o.id), mudados: { veiculo_id: d.veiculo_id || null, ...(d.veiculo_id && d.modelo ? { modelo: d.modelo } : {}) } as Record<string, unknown> }];
    });
    let unidadesTrocadas: { antes: Opl; mudados: Record<string, unknown> }[] = [];
    let motivoTroca = '';
    if (trocas.length) {
      const { data: atuais, error: erroAtuais } = await supabase.from('oples').select('id,opl,status_geral,status_bom,envio_partes,veiculo_id,modelo,tipo_projeto,fluxo_entrega,itens_vendidos,data_chegada_pcp,cliente_nome').in('id', trocas.map(t => t.id));
      if (erroAtuais) { setLoteSalvando(false); mostrarAviso(`Não foi possível conferir as unidades (${explicarErroDoBanco(erroAtuais)}). Nada foi salvo.`, 'erro'); return; }
      unidadesTrocadas = trocas.flatMap(t => { const antes = (atuais || []).find(a => String(a.id) === t.id); return antes ? [{ antes: antes as unknown as Opl, mudados: t.mudados }] : []; });
      const gerente = podeEditarOplCompleta(currentUser);
      const barradas = unidadesTrocadas.flatMap(u => { const m = motivoDaTrava(u.antes, u.mudados, gerente); return m ? [`${u.antes.opl}: ${m}`] : []; });
      if (barradas.length) { setLoteSalvando(false); mostrarAviso(barradas.slice(0, 3).join('\n'), 'erro'); return; }
      const m = await motivoDoGerente(unidadesTrocadas.map(u => u.antes), unidadesTrocadas[0]?.mudados || {}, gerente);
      if (m == null) { setLoteSalvando(false); return; }
      motivoTroca = m;
    }
    const agora = new Date().toISOString();
    const falhas: string[] = [];
    const trocadas: typeof unidadesTrocadas = [];
    for (const o of modalLote) {
      const dados = loteForm[o.id] || {};
      const upd: Database['public']['Tables']['oples']['Update'] = {
        chassi: dados.chassi?.trim() || null,
        placa: dados.placa?.trim() || null,
        cnpj_faturamento: dados.cnpj_faturamento?.trim() || null,
        razao_social_faturamento: dados.razao_social_faturamento?.trim() || null,
        data_atualizacao: agora,
      };
      // o veículo só é regravado nas unidades em que mudou; o texto do modelo acompanha a ficha
      const trocouVeiculo = (dados.veiculo_id || '') !== (o.veiculo_id || '');
      if (trocouVeiculo) {
        upd.veiculo_id = dados.veiculo_id || null;
        if (dados.veiculo_id && dados.modelo) upd.modelo = dados.modelo;
      }
      // 0.7: só grava se a OP ainda está na etapa que a janela mostrou
      const { error } = await gravarOPSeNaEtapa(o, upd);
      if (error) { falhas.push(`${o.opl}: ${explicarErroDoBanco(error)}`); continue; }
      if (trocouVeiculo) {
        logChange({ module: 'comercial', entityType: 'oples', entityId: o.id, changeType: 'UPDATE',
          oldRow: { veiculo_id: o.veiculo_id, modelo: o.modelo }, newRow: { veiculo_id: upd.veiculo_id, modelo: upd.modelo ?? o.modelo }, user: currentUser });
        const u = unidadesTrocadas.find(x => String(x.antes.id) === String(o.id));
        if (u) {
          trocadas.push(u);
          const h = await registrarNoHistorico([u.antes], `Veículo trocado no lote: ${textoDaMudanca(u.antes, u.mudados)}${motivoTroca ? `. Motivo: ${motivoTroca}` : ''}`, currentUser);
          if (h) falhas.push(`${o.opl}: ${h}`);
        }
      }
    }
    if (trocadas.length) {
      const avisos = await depoisDaMudanca({ antes: trocadas[0].antes, mudados: trocadas[0].mudados, outras: trocadas.slice(1), usuario: currentUser, motivo: motivoTroca, historicoJaGravado: true });
      if (avisos.length) mostrarAviso(avisos.join(' '), 'atencao');
    }
    setLoteSalvando(false);
    // antes o erro de uma unidade passava calado e a janela fechava como se tivesse salvo tudo
    if (falhas.length) { mostrarAviso(`Algumas unidades não foram salvas\n${falhas.join('\n')}`, 'erro'); fetchOplsEmAberto(); return; }
    setModalLote(null);
    fetchOplsEmAberto();
  });

  // "Ver" da faixa (e o atalho do Início): a lista "OPs em aberto" só com as que esperam a liberação
  const verLiberacoes = () => { setAbaCrm('opls'); setFiltStatusOpl(''); setOplsFiltro('todos'); setFiltResp(''); setBusca(''); setDeQuemOpls('auto'); filtrarFila('liberar'); };

  const fetchOplsEmAberto = async () => {
    const minha = ++leituraDeOpls.current;
    if (!oplsJaLidas.current) setOplsLoading(true);
    const { data, error: errLista } = await supabase
      .from('oples')
      .select('id,vendedor,vendedor_pessoa_id,responsavel_comercial_pessoa_id,criado_por,criado_por_nome,criado_por_nome_pessoa_id,pausa_comercial_em,pausa_comercial_motivo,pausa_comercial_por,saida_conjunta_id,saida_conjunta_pronta_em,opl,cliente_nome,modelo,chassi,placa,tipo_projeto,status_geral,data_entrada,data_prevista_entrega,data_prometida,prometida_dias,data_chegada_veiculo,veiculo_chegou_em,faturamento_empresa,responsavel_comercial,crm_oportunidade_id,quantidade,cnpj_faturamento,razao_social_faturamento,centro_custo,observacoes_comercial,veiculo,fluxo_entrega,frete_responsavel,destino_cidade,destino_uf,destino_cep,prazo_garantia,obs_devolucao,pendencias_kit,veiculo_id,fat_antecipado_em,fat_antecipado_por,fat_antecipado_motivo,data_emissao_nf,data_chegada_pcp,almox_motivo_espera,almox_motivo_obs,' + COLUNAS_MARCOS_OP)
      .not('status_geral', 'in', '("Faturado","Cancelado")')
      .order('data_entrada', { ascending: false });
    // 7.62: a leitura que falhava virava "Nenhuma OP em aberto" — e sumia com a lista que já estava na tela
    if (minha !== leituraDeOpls.current) return;
    if (errLista) { setErroOpls(explicarErroDoBanco(errLista)); setOplsLoading(false); return; }
    lerOpsExcluidas().then(r => { setOplsExcluidas(r.lista); setErroExcluidas(r.erro || ''); if (!r.erro) setExcluidasLidas(true); });   // a leitura das excluídas falhar não esconde a lista de abertas
    const lista = (data || []) as unknown as Opl[];   // o select é longo demais para o tipo do banco o ler: vira `GenericStringError`
    // Onde está / desde quando (Etapa 6.2). O histórico tem mais de 1.000 linhas e o servidor
    // corta em 1.000 por leitura, então a data do evento vem de uma função do banco; onde ela
    // não achou evento, vale o último marco da própria OP (marcado como aproximado).
    // A tela só aparece depois disto (oplsLoading), então a coluna nunca surge pela metade.
    const [desdeEvento, indice] = await Promise.all([
      desdeQuandoEmLote(lista.map((o) => o.id)),
      // 26/11/2026: o erro inteiro (rede, exceção) também vira "não li as pendências", nunca um mapa vazio calado
      indicePendencias().catch((e) => { console.error('Pendências da lista de OPs:', e); const vazio = Object.assign(new Map<string, never>(), { falhas: ['pendências'] }); return vazio; }),
    ]);
    const desdeDe: Record<string, ReturnType<typeof desdeQuandoDaLista>> = {};
    const pendDe: Record<string, ReturnType<typeof travaConclusaoProducao>> = {};
    lista.forEach((o) => {
      desdeDe[o.id] = desdeQuandoDaLista(o, desdeEvento.get(String(o.id)));
      const seguram = travaConclusaoProducao(indice.get(String(o.id)), o);
      if (seguram.length) pendDe[o.id] = seguram;
    });
    // Para as OPs devolvidas ao Comercial, busca no log quem devolveu e quando
    // (a coluna obs_devolucao guarda só o motivo). Uma consulta para todas.
    const devolvidas = lista.filter((o) => o.status_geral === 'Devolvida Comercial').map((o) => o.id);
    const devolucoes = (await lerDevolucoes(devolvidas)).porOp;   // nulo = o histórico não foi lido: mantém o que havia (sem ele, "reenviar" iria para o lugar errado) (7.62)
    if (minha !== leituraDeOpls.current) return;
    if (devolucoes) setDevolucoesOpl(devolucoes);
    setErroOpls('');
    setOplsEmAberto(lista);
    setVersaoSinais((v) => v + 1);   // a venda pode ter mudado na edição: o sinal da estrutura relê junto da lista
    setDevolvidasComercial(lista.filter((o) => o.status_geral === 'Devolvida Comercial').length);
    setPendNaoLidasOpls(indice.falhas || []);
    setDesdeOpls(desdeDe);
    setPendenciasOpls(pendDe);
    oplsJaLidas.current = true;
    setOplsLoading(false);
  };

  useEffect(() => {
    if (abaInterna === 'opls') fetchOplsEmAberto();
  }, [abaInterna]);
  // uma OP excluída pela janela da OP (Mais ações) some da lista na hora
  useEffect(() => {
    const aoExcluir = () => { if (abaInterna === 'opls') fetchOplsEmAberto(); };
    window.addEventListener('acn:op-excluida', aoExcluir);
    return () => window.removeEventListener('acn:op-excluida', aoExcluir);
  }, [abaInterna]);

  // R3: o contador de devolvidas precisa existir antes de abrir a aba "OPs em aberto"
  const contarDevolvidasComercial = async () => {
    const { count, error } = await supabase.from('oples').select('id', { count: 'exact', head: true }).eq('status_geral', 'Devolvida Comercial');
    setDevolvidasComercial(error || count == null ? null : count);
  };
  useEffect(() => { contarDevolvidasComercial(); }, []);

  const abaDoCardRef = useRef(abrirTabDir), leituraDaAba = useRef(0);
  abaDoCardRef.current = abrirTabDir;
  const fetchAbrirTabContent = async (op: CardCrm, tab: string) => {
    // pedida por algo que terminou depois (um arquivo que subia): se a tela já é outra aba ou outro card, a lista dela não muda
    if (cardAbertoRef.current?.id !== op.id || abaDoCardRef.current !== tab) return;
    const vez = ++leituraDaAba.current;
    setAbrirDocs([]);
    setAbrirAndamentoHist([]);
    // 7.62: a leitura que falhava virava "Nenhuma atualização/nenhum documento registrado" — agora a aba mostra o motivo
    if (tab === 'andamento') {
      const { data, error } = await supabase.from('crm_historico')
        .select('*').eq('oportunidade_id', op.id).eq('tipo', 'observacao')
        .order('criado_em', { ascending: false });
      if (vez !== leituraDaAba.current) return;
      if (error) { setErroAbrir(explicarErroDoBanco(error)); return; }
      setErroAbrir('');
      setAbrirAndamentoHist(data || []);
    } else {
      const { data, error } = await supabase.from('licitacao_documentos')
        .select('*').eq('licitacao_id', op.id).eq('categoria', tab)
        .order('criado_em', { ascending: false });
      if (vez !== leituraDaAba.current) return;
      if (error) { setErroAbrir(explicarErroDoBanco(error)); return; }
      setErroAbrir('');
      setAbrirDocs(data || []);
    }
  };




  // ── Nota Livre (editor rico) ──
  const carregarNotaLivre = async (op: CardCrm, tab: string) => {
    const vez = ++leituraDaNota.current;
    // a mais recente (se por qualquer motivo houver duas linhas, "maybeSingle" sozinho falhava e a nota aparecia vazia)
    const { data, error } = await supabase.from('licitacao_documentos')
      .select('conteudo').eq('licitacao_id', op.id).eq('categoria', 'nota__' + tab).eq('nome', '__nota_livre__')
      .order('criado_em', { ascending: false }).limit(1)
      .maybeSingle();
    if (vez !== leituraDaNota.current) return;   // resposta atrasada, de outra aba ou outro card
    const escrito = abrirNotaSalvaRef.current === null ? abrirNotaRef.current?.innerHTML || '' : '';   // o que se escreveu antes de a nota chegar (ou com a leitura falhando) fica, abaixo dela
    // 7.62: a leitura que falhava deixava o editor vazio — e salvar APAGAVA a nota que existia. Agora o editor avisa e o salvar fica travado.
    if (error) { setErroNota(explicarErroDoBanco(error)); return; }
    setErroNota('');
    const html = limparHtml(data?.conteudo || '');
    if (abrirNotaRef.current) { abrirNotaRef.current.innerHTML = html; abrirNotaSalvaRef.current = limparParaGravar(abrirNotaRef.current.innerHTML); if (temTextoRico(escrito)) abrirNotaRef.current.innerHTML += limparHtml(escrito); hidratarImagens(abrirNotaRef.current); }   // B4b: a nota guarda só a marca da imagem; o endereço assinado entra agora, só para mostrar
  };





  // ─────────────────────────────────────────────────────────────────────────
  // TOGGLE CHECKLIST
  // ─────────────────────────────────────────────────────────────────────────
  const toggleItem = async (opId: string, itemId: string, atual: boolean) => {
    await umaVez('item-' + opId + '-' + itemId, async () => {
      const ex = progresso.find(p => p.oportunidade_id === opId && p.item_id === itemId);
      // 7.62: o erro era ignorado — o item parecia marcado/desmarcado e a janela liberava (ou travava) o avanço de estágio por isso
      if (ex) {
        const { data: gravado, error } = await supabase.from('crm_checklist_progresso').update({
          concluido: !atual,
          concluido_por: currentUser?.nome,
          concluido_em: !atual ? new Date().toISOString() : null,
        }).eq('id', ex.id).select('id');
        if (error || !gravado?.length) { mostrarAviso(`Não foi possível gravar o item do checklist\n${error ? explicarErroDoBanco(error) : 'o item não foi alterado'}`, 'erro'); return; }
      } else {
        const { error } = await supabase.from('crm_checklist_progresso').insert({
          oportunidade_id: opId, item_id: itemId, concluido: true,
          concluido_por: currentUser?.nome, concluido_em: new Date().toISOString(),
        });
        if (error) { mostrarAviso(`Não foi possível gravar o item do checklist\n${explicarErroDoBanco(error)}`, 'erro'); return; }
      }
      const { data, error: errLer } = await supabase.from('crm_checklist_progresso').select('*').eq('oportunidade_id', opId);
      if (errLer) { mostrarAviso(`O item foi gravado, mas não deu para reler o checklist\n${explicarErroDoBanco(errLer)}`, 'atencao'); return; }
      setProgresso(prev => [...prev.filter(p => p.oportunidade_id !== opId), ...(data || [])]);
      if (modalGate?.op?.id === opId) {
        setModalGate((g) => g ? { ...g, prog: data || [] } : null);
      }
    })();
  };

  // ─────────────────────────────────────────────────────────────────────────
  // CONVERTER EM OP / OS
  // ─────────────────────────────────────────────────────────────────────────
  const converterGanho = async () => {
    if (!modalConverter) return;
    setSalvando(true);
    const op = modalConverter;
    const agora = new Date().toISOString();
    try {
        // OS: busca dados completos do cliente e redireciona para SAC
        let clienteObj = null;
        if (op.cliente_id) {
          const { data: cli } = await supabase.from('clientes').select('*').eq('id', op.cliente_id).single();
          clienteObj = cli || null;
        }
        // Monta dados para o formulário SAC
        const nomeCliente = clienteObj?.nome || op.orgao || op.titulo;
        const fones = Array.isArray(clienteObj?.telefones) && clienteObj.telefones.length
          ? (((clienteObj.telefones as { numero?: string }[])[0])?.numero || (clienteObj.telefones as unknown[])[0] || '')
          : '';
        const emails = Array.isArray(clienteObj?.emails) && clienteObj.emails.length
          ? (((clienteObj.emails as { email?: string }[])[0])?.email || (clienteObj.emails as unknown[])[0] || '')
          : '';
        const endereco = [clienteObj?.endereco, clienteObj?.numero, clienteObj?.complemento].filter(Boolean).join(', ');
        sessionStorage.setItem('pendingOsFromCrm', JSON.stringify({
          defeito_reclamado: op.titulo,
          equipamento_nome:  op.titulo,
          cliente_nome:      nomeCliente,
          empresa_orgao:     clienteObj?.empresa || op.orgao || '',
          cpf_cnpj:          clienteObj?.documento || '',
          telefone:          fones,
          email:             emails,
          endereco:          endereco,
          cliente_obj:       clienteObj,
          cliente_id:        op.cliente_id || null,
          responsavel_nome:  op.responsavel_nome || '',
          observacoes:       `[CRM] Vendedor: ${op.responsavel_nome || 'não atribuído'}\nOportunidade: ${op.titulo}${op.numero_edital ? '\nEdital: ' + op.numero_edital : ''}${op.orgao ? '\nÓrgão: ' + op.orgao : ''}`,
        }));
        setModalConverter(null);
        setNumOp('');
        window.dispatchEvent(new CustomEvent('crm:navegar-sac'));
        setSalvando(false);
        return;
    } catch (e) {
      alert('Erro ao criar: ' + (explicarErroDoBanco(e)));
    }
    setSalvando(false);
    await load();
  };

  // ─────────────────────────────────────────────────────────────────────────
  // GATE ENVIADO — PV + temperatura + contato obrigatório
  // ─────────────────────────────────────────────────────────────────────────
  const confirmarEnviado = umaVez('confirmar-enviado', async () => {
    if (!modalEnviado) return;
    const faltaPv = erroDoPv(pvTexto.replace(/\D/g, ''));
    if (faltaPv) { alert(faltaPv); return; }
    const pv = pvParaGravar(pvTexto.replace(/\D/g, ''));
    if (!temperaturaSel) { alert('Classifique a temperatura do lead (frio/morno/quente).'); return; }
    if (!enviadoContatoData) { alert('Informe a data do próximo contato.'); return; }

    setSalvandoEnviado(true);
    const op = modalEnviado.op;

    // PV já atribuído: só Admin e gerentes trocam (mesma regra do painel do card)
    if (!podeAlterarNumeroOplPv(currentUser)) {
      const { data: pvBanco, error: errPvBanco } = await supabase.from('crm_oportunidades').select('numero_pv').eq('id', op.id).maybeSingle();
      if (errPvBanco) { mostrarAviso(`Não foi possível conferir o PV gravado\n${explicarErroDoBanco(errPvBanco)}`, 'erro'); setSalvandoEnviado(false); return; }
      const salvo = String(pvBanco?.numero_pv || '').trim();
      if (salvo && salvo !== pv) {
        alert(`O PV ${salvo} já foi atribuído a esta oportunidade.\n\nSó administradores e gerentes podem alterar o número do PV.`);
        setSalvandoEnviado(false);
        return;
      }
    }

    const { data: dup, error: errDup } = await supabase.from('crm_oportunidades').select('id,titulo').eq('numero_pv', pv).neq('id', op.id).maybeSingle();
    if (errDup) { mostrarAviso(`Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDup)}`, 'erro'); setSalvandoEnviado(false); return; }
    if (dup) {
      alert(`PV ${pv} já está em uso em "${dup.titulo}". Informe outro número.`);
      setSalvandoEnviado(false);
      return;
    }

    // 7.62: o erro desta gravação era ignorado e a agenda e o histórico eram criados mesmo com o card parado no estágio de antes
    const { erro: errCard } = await gravarCardNoEstagio(op, {
      estagio_id:        modalEnviado.estagioDestId,
      numero_pv:         pv,
      temperatura:       temperaturaSel,
      prox_contato:      enviadoContatoData,
      hora_prox_contato: enviadoContatoHora || null,
      atualizado_em:      new Date().toISOString(),
    });
    if (errCard) { mostrarAviso(`Não foi possível enviar a proposta\n${errCard}`, 'erro'); setSalvandoEnviado(false); return; }
    if (voltouAoFunil(op.estagio_id, modalEnviado.estagioDestId)) await devolverAoFunil(op);

    let respEmail = currentUser?.email;
    if (op.responsavel_nome && !ehEu(currentUser, op, 'responsavel_nome')) {
      // o responsável é achado pelo ID quando o card o traz (renomear a pessoa não quebra); sem ID, pelo nome, como antes
      const { data: respUser } = await (op.responsavel_nome_pessoa_id ? supabase.from('auth_usuarios').select('email').eq('id', op.responsavel_nome_pessoa_id) : supabase.from('auth_usuarios').select('email').eq('nome', op.responsavel_nome)).maybeSingle();
      if (respUser?.email) respEmail = respUser.email;
    }
    const { error: errAgenda } = await supabase.from('agenda_compromissos').insert([{
      setor:         'comercial',
      usuario_email: respEmail,
      usuario_nome:  op.responsavel_nome || currentUser?.nome,
      titulo:        `Contato — ${op.titulo}`,
      descricao:     `PV ${pv} · Temperatura: ${temperaturaSel}`,
      data_hora:     new Date(`${enviadoContatoData}T${enviadoContatoHora || '09:00'}:00`).toISOString(),
    }]);

    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: op.id, tipo: 'status_change',
      estagio_novo: getEst(modalEnviado.estagioDestId)?.nome,
      conteudo: `PV ${pv} atribuído · Temperatura: ${temperaturaSel} · Próximo contato: ${enviadoContatoData}${enviadoContatoHora ? ' ' + enviadoContatoHora : ''}`,
      usuario_nome: currentUser?.nome,
    });

    setSalvandoEnviado(false);
    setModalEnviado(null);
    setPvTexto(''); setTemperaturaSel(''); setEnviadoContatoData(''); setEnviadoContatoHora('');
    await load();
    const faltou: string[] = [];
    if (errAgenda) faltou.push(`o compromisso na agenda não foi criado (${explicarErroDoBanco(errAgenda)})`);
    if (errHist) faltou.push(`o registro no histórico não foi gravado (${explicarErroDoBanco(errHist)})`);
    if (faltou.length) mostrarAviso(`A proposta foi enviada, mas ${faltou.join(' e ')}`, 'atencao');
  });

  // ─────────────────────────────────────────────────────────────────────────
  // EDITAR TEMPERATURA A QUALQUER MOMENTO (fora do gate Enviado)
  // ─────────────────────────────────────────────────────────────────────────
  // Janela "Venda ganha" (empresa e, se faltar, o PV). Onda 1 do PLANO_COMERCIAL.md (decisão D1, revisa a regra de 01/10): ganhar a venda ABRE a Nova OP já preenchida; o sistema
  // não cria mais a OP sozinho. Card que já tem OP ou OS só se move. Devolve false quando o card não saiu do lugar (nada mais é feito).
  const ganharCard = async (card: CardCrm, estagioDestId: string, emp: 'ACN'|'DETECH', pvNovo?: string): Promise<boolean> => {
    const junto = { empresa_vencedora: emp, ...(pvNovo ? { numero_pv: pvNovo } : {}) };
    const moveu = await moverCard(card, estagioDestId, junto);   // uma gravação só: etapa, empresa e PV
    if (!moveu) return false;   // o aviso já foi dado
    const { tem, erro } = await cardTemOpOuOs({ id: String(card.id), licitacao_processo_id: card.licitacao_processo_id });
    if (erro) { mostrarAviso(`O card foi para "Empenhado", mas não deu para conferir se ele já tem OP (${erro}). Se faltar, use "Lançar OP" no menu do card.`, 'atencao'); return true; }
    if (!tem) setModalNovaOpOs({ crmCard: { ...card, ...junto }, aoGanhar: true });
    return true;
  };

  const escolherEmpresaVencedora = umaVez('empresa-vencedora', async (emp: 'ACN'|'DETECH') => {
    if (!modalEmpresaVenc) return;
    const { op, estagioDestId } = modalEmpresaVenc;
    let pvNovo: string | undefined;
    if (!temPvValido(op.numero_pv)) {
      const falta = erroDoPv(pvVenda);
      if (falta) { mostrarAviso(falta, 'erro'); return; }
      pvNovo = pvParaGravar(pvVenda);
      const { data: agora, error: errAgora } = await supabase.from('crm_oportunidades').select('numero_pv').eq('id', op.id).maybeSingle();
      if (errAgora) { mostrarAviso(`Não foi possível conferir o PV deste card\n${explicarErroDoBanco(errAgora)}`, 'erro'); return; }
      if (temPvValido(agora?.numero_pv) && agora!.numero_pv !== pvNovo) { mostrarAviso(`Este card já tem o PV ${agora!.numero_pv} (preenchido agora há pouco). Feche e mova o card de novo.`, 'erro'); load(true); return; }
      const { data: dup, error: errDup } = await supabase.from('crm_oportunidades').select('titulo').eq('numero_pv', pvNovo).neq('id', op.id).limit(1);
      if (errDup) { mostrarAviso(`Não foi possível conferir se o PV já existe\n${explicarErroDoBanco(errDup)}`, 'erro'); return; }
      if (dup?.length) { mostrarAviso(`PV ${pvNovo} já está em uso em "${dup[0].titulo}". Informe outro número.`, 'erro'); return; }
    }
    const moveu = await ganharCard(op, estagioDestId, emp, pvNovo);
    if (moveu) setModalEmpresaVenc(null);   // se o card não saiu do lugar, a janela fica aberta para tentar de novo
  });

  // Fechou a Nova OP aberta ao ganhar: se o card ficou sem OP e sem OS, o vendedor e o gerente são avisados (decisão do Matheus, 24/12/2026)
  const avisarSeFicouSemOp = async (card: CardCrm) => {
    const { tem, erro } = await cardTemOpOuOs({ id: String(card.id), licitacao_processo_id: card.licitacao_processo_id });
    if (erro) { mostrarAviso(`Não deu para conferir se o card ficou sem OP (${erro}). Nenhum aviso foi enviado.`, 'atencao'); return; }
    if (tem) return;
    const r = await avisarVendaSemOp({ card: { id: String(card.id), titulo: card.titulo, numero_pv: card.numero_pv, responsavel_nome: card.responsavel_nome }, usuario: currentUser });
    if (r.erro) mostrarAviso(`O card ficou sem OP e o aviso não saiu\n${r.erro}`, 'erro');
    else mostrarAviso(`O card "${card.titulo}" ficou em Empenhado sem OP.${r.avisados.length ? ` Avisei ${r.avisados.join(', ')}.` : ''} Use "Lançar OP" no menu do card.`, 'erro');
  };

  // "Lançar OP" do menu, do selo "Sem OP" e da janela do card: avisa antes de lançar a segunda
  const lancarOpDoCard = async (card: CardCrm) => {
    const { opls: ops, erro } = await vivasDoCard({ id: String(card.id), licitacao_processo_id: card.licitacao_processo_id });   // lê na hora: inclui as da licitação do card
    if (erro) { if (!await confirmar(`Não deu para conferir se este card já tem OP (${erro}).\n\nLançar mesmo assim?`)) return; }
    else if (ops.length) {
      const ja = ops.length === 1 ? `a OP ${ops[0]}` : `as OPs ${ops.join(', ')}`;
      if (!await confirmar(`Este card já tem ${ja}.\n\nLançar mais uma OP para o mesmo card?`)) return;
    }
    setModalNovaOpOs({ crmCard: card });
  };

  // Converte o card (venda direta) em licitação ou em adesão a ATA. Era o mesmo código escrito duas vezes dentro dos dois botões; os textos, os
  // números ("VD-" / "ATA-") e a gravação são os de antes. 7.62: o erro de ligar a licitação criada ao card agora é avisado.
  const converterParaLicitacao = umaVez('converter-licitacao', async (tipo: 'licitacao' | 'ata') => {
    const ata = tipo === 'ata';
    if (!await confirmar(ata ? 'Converter em Adesão a ATA?' : 'Converter em Licitação (status: Aberta)?')) return;
    setSalvando(true);
    const agora = new Date().toISOString();
    const op = modalConverterLicit!;
    const historico = [{ status:'Aberta', usuario: currentUser?.nome, data: agora, obs: ata ? `Convertida de Venda Direta CRM (Adesão a ATA): ${op.titulo}` : `Convertida de Venda Direta CRM: ${op.titulo}` }];
    const { data: novaLic, error } = await supabase.from('licitacoes').insert([{
      numero: op.numero_edital || `${ata ? 'ATA' : 'VD'}-${op.id.slice(0,6).toUpperCase()}`,
      nome_projeto: op.titulo || '—',
      orgao: op.orgao || '',
      objeto_principal: op.descricao || '',
      classificacao: ata ? 'Adesão a ATA' : 'Direta',
      status: 'Aberta',
      prioridade: 'Média',
      analista_nome: op.responsavel_nome || currentUser?.nome || '',
      analista_email: currentUser?.email || '',
      historico,
      marcadores: [],
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
      criado_em: agora,
      atualizado_em: agora,
    }]).select().single();
    setSalvando(false);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    if (novaLic) {
      const { error: errLig } = await supabase.from('crm_oportunidades').update({ licitacao_processo_id: novaLic.id }).eq('id', op.id);
      if (errLig) mostrarAviso(`A licitação foi criada, mas não foi ligada a este card\n${explicarErroDoBanco(errLig)}`, 'atencao');   // 7.62: o erro era ignorado
      // 26/10/2026: o contato do cliente é obrigatório na licitação também; o card já o tem (nome e telefone ou e-mail), então vai junto para "Contatos do processo"
      const contatoDoCard = { nome: op.nome_contato, email: op.contato_email, telefones: op.contato ? [{ numero: op.contato, tipo: 'Celular' }] : [] };
      if (conferirContatoDeLicitacao(contatoDoCard).ok) {
        const { error: errContato } = await supabase.from('licitacao_contatos').insert([{
          licitacao_id: novaLic.id, nome: contatoDoCard.nome, tipo_contato: '', email: contatoDoCard.email || '', observacao: 'Contato do card do CRM', telefones: contatoDoCard.telefones, criado_em: agora,
        }]);
        if (errContato) mostrarAviso(`A licitação foi criada, mas o contato do card não foi copiado para ela\n${explicarErroDoBanco(errContato)}\nCadastre em "Contatos do processo".`, 'atencao');
      }
    }
    setModalConverterLicit(null);
    await load();
    alert(ata ? 'Adesão a ATA criada! Acesse a aba Licitações para acompanhar.' : 'Licitação criada com status "Aberta"! Acesse a aba Licitações para acompanhar.');
  });

  // Liga (ou desliga, com null) o card a um processo licitatório. 7.62: o erro era ignorado e a janela fechava como se tivesse ligado.
  const ligarProcesso = umaVez('ligar-processo', async (licitacaoId: string | null) => {
    if (!modalVincularLicit) return;
    const { error } = await supabase.from('crm_oportunidades').update({ licitacao_processo_id: licitacaoId }).eq('id', modalVincularLicit.id);
    if (error) { mostrarAviso(`Não foi possível ${licitacaoId ? 'vincular' : 'desvincular'} o processo\n${explicarErroDoBanco(error)}`, 'erro'); return; }
    setModalVincularLicit(null);
    await load();
  });

  const confirmarEdicaoTemp = umaVez('editar-temperatura', async () => {
    if (!modalEditarTemp || !tempEditSel) return;
    setSalvandoTempEdit(true);
    const { data: gravadas, error } = await supabase.from('crm_oportunidades').update({
      temperatura: tempEditSel, atualizado_em: new Date().toISOString(),
    }).eq('id', modalEditarTemp.id).select('id');
    // 7.62: o erro era ignorado — a janela fechava e o histórico dizia "Temperatura alterada" sem ter alterado
    if (error) { setSalvandoTempEdit(false); mostrarAviso(`Não foi possível salvar a temperatura\n${explicarErroDoBanco(error)}`, 'erro'); return; }
    // 12e102 (7.x): "ok, 0 linhas" (card removido ou sem permissão) fechava a janela e escrevia "Temperatura alterada" no histórico de um card que não mudou
    if (!gravadas?.length) { setSalvandoTempEdit(false); mostrarAviso('Não foi possível salvar a temperatura\nO card não foi alterado: ele pode ter sido removido ou você não pode mais alterá-lo.', 'erro'); return; }
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: modalEditarTemp.id, tipo: 'observacao',
      conteudo: `Temperatura alterada para: ${tempEditSel}`, usuario_nome: currentUser?.nome,
    });
    setSalvandoTempEdit(false);
    setModalEditarTemp(null);
    setTempEditSel('');
    await load();
    if (errHist) mostrarAviso(`A temperatura foi salva, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errHist)}`, 'atencao');
  });



  // ─────────────────────────────────────────────────────────────────────────
  // MOTIVO PERDA
  // ─────────────────────────────────────────────────────────────────────────
  const confirmarPerda = umaVez('confirmar-perda', async () => {
    if (!modalMotivo) return;
    const falta = erroDaSaida(motivoTexto);
    if (falta) { mostrarAviso(falta, 'atencao'); return; }
    if (!saidaDoCard.podeSair(motivoTexto)) return;
    if (!await saidaDoCard.pedir(modalMotivo.op, motivoTexto)) return;
    const { erro } = await gravarCardNoEstagio(modalMotivo.op, {
      estagio_id: modalMotivo.estagioDestId,
      motivo_perda: arrumarMotivo(motivoTexto),
      atualizado_em: new Date().toISOString(),
    });
    // 7.62: o erro era ignorado — a janela fechava como se o card tivesse ido para Perdido
    if (erro) { mostrarAviso(`Não foi possível registrar a perda\n${erro}`, 'erro'); return; }
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: modalMotivo.op.id, tipo: 'status_change',
      estagio_novo: getEst(modalMotivo.estagioDestId)?.nome,
      conteudo: motivoTexto, usuario_nome: currentUser?.nome,
    });
    lerCancelamentos();
    setModalMotivo(null);
    await load();
    if (errHist) mostrarAviso(`A perda foi registrada, mas o histórico não foi gravado\n${explicarErroDoBanco(errHist)}`, 'atencao');
  });

  const confirmarDesistencia = umaVez('confirmar-desistencia', async () => {
    if (!modalDesist) return;
    const falta = erroDaSaida(desistTexto);
    if (falta) { mostrarAviso(falta, 'atencao'); return; }
    if (!saidaDoCard.podeSair(desistTexto)) return;
    if (!await saidaDoCard.pedir(modalDesist.op, desistTexto)) return;
    const { erro } = await gravarCardNoEstagio(modalDesist.op, {
      estagio_id:          modalDesist.estagioDestId,
      motivo_desistencia:  arrumarMotivo(desistTexto),
      atualizado_em:       new Date().toISOString(),
    });
    if (erro) { mostrarAviso(`Não foi possível registrar a desistência\n${erro}`, 'erro'); return; }
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: modalDesist.op.id, tipo: 'status_change',
      estagio_novo: getEst(modalDesist.estagioDestId)?.nome,
      conteudo: `Desistência: ${desistTexto}`, usuario_nome: currentUser?.nome,
    });
    lerCancelamentos();
    setModalDesist(null);
    await load();
    if (errHist) mostrarAviso(`A desistência foi registrada, mas o histórico não foi gravado\n${explicarErroDoBanco(errHist)}`, 'atencao');
  });

  /** Onda 3: card que volta de Perdido ou Desistência leva junto o pedido de cancelamento que ele gerou. */
  const voltouAoFunil = (de: string | null | undefined, para: string) => {
    const a = getEst(de), b = getEst(para);
    return !!a && (isPerdido(a) || isDesistencia(a)) && !isPerdido(b!) && !isDesistencia(b!);
  };
  const devolverAoFunil = async (card: { id?: unknown; licitacao_processo_id?: unknown }) => {
    const aviso = await retirarPedidos(card, currentUser);
    if (aviso) mostrarAviso(aviso, 'atencao');
    lerCancelamentos();
  };


  // ─────────────────────────────────────────────────────────────────────────
  // SALVAR VENDA
  // ─────────────────────────────────────────────────────────────────────────
  const salvarVenda = umaVez('salvar-venda', async () => {
    if (!modalVenda || !formVenda.valor_total) return;
    setSalvando(true);
    const p: Database['public']['Tables']['crm_vendas']['Insert'] = {
      oportunidade_id:   modalVenda.op!.id,
      orgao_aderente:    limpar(formVenda.orgao_aderente),
      cliente_id:        limpar(formVenda.cliente_id),
      descricao:         limpar(formVenda.descricao),
      quantidade:        formVenda.quantidade || null,
      valor_unitario:    formVenda.valor_unitario
        ? numeroOuNulo(formVenda.valor_unitario)
        : null,
      valor_total:       numeroOuNulo(formVenda.valor_total) as number,   // a coluna é obrigatória: a janela só deixa gravar com o valor total preenchido
      status_faturamento: formVenda.status_faturamento || 'pendente',
      numero_nf:         limpar(formVenda.numero_nf),
      data_faturamento:  limpar(formVenda.data_faturamento),
      operador_id:       limpar(formVenda.operador_id),
      operador_nome:     limpar(formVenda.operador_nome),
      opl_id:            limpar(formVenda.opl_id),
      numero_op:         limpar(formVenda.numero_op),
      observacoes:       limpar(formVenda.observacoes),
    };
    // 7.62: o erro era ignorado — a janela fechava como se a venda tivesse sido gravada
    const { data: vendaGravada, error: errVenda } = modalVenda.venda?.id
      ? await supabase.from('crm_vendas').update(p).eq('id', modalVenda.venda.id).select('id')
      : await supabase.from('crm_vendas').insert(p).select('id');
    if (errVenda || !vendaGravada?.length) { setSalvando(false); mostrarAviso(`Não foi possível salvar a venda\n${errVenda ? explicarErroDoBanco(errVenda) : 'a venda não foi alterada: ela pode ter sido excluída'}`, 'erro'); return; }
    // Salva @menções das observações da venda
    if (formVenda.observacoes?.trim()) {
      await salvarMencoes({
        texto: formVenda.observacoes,
        mencionanteId: String(currentUser?.id || ''),
        mencionanteNome: currentUser?.nome || 'Sistema',
        contexto: 'crm',
        contextoId: String(modalVenda.op!.id),
        contextoDescricao: `Venda CRM: ${modalVenda.op!.titulo || '—'}`,
        campo: 'observacoes_venda',
        abaDestino: 'crm',
      });
    }
    setSalvando(false);
    setModalVenda(null);
    await load();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // EXCLUIR OP
  // ─────────────────────────────────────────────────────────────────────────
  // Avisa quem entrou agora como participante do contato do card (07/10/2026). O card já está salvo: se um aviso falhar, diz quem não foi avisado. Abre o próprio card ao clicar no aviso (contexto 'crm').
  const avisarParticipantesDoCard = async (idCard: string, anterior: FormDoCard | Partial<CardCrm> | null, atual: FormDoCard, titulo: string | null | undefined) => {
    const falhas = await notificarParticipantes({
      novos: novosParticipantes(participantesDe(anterior), participantesDe(atual)), autor: currentUser, contexto: 'crm', contextoId: String(idCard),
      descricao: 'CRM: ' + (titulo || '—'), abaDestino: 'crm',
      trecho: 'Você foi adicionado ao card "' + (titulo || '—') + '"' + (atual?.prox_contato ? ' (próximo contato em ' + atual.prox_contato + (atual.hora_prox_contato ? ' às ' + atual.hora_prox_contato : '') + ')' : ''),
    });
    if (falhas.length) mostrarAviso('O card foi salvo, mas não foi possível avisar: ' + falhas.join('; '), 'atencao');
  };


  // ─────────────────────────────────────────────────────────────────────────
  // TOTAIS
  // ─────────────────────────────────────────────────────────────────────────
  const totalGeral         = vendas.reduce((s, v) => s + (v.valor_total || 0), 0);
  const totalFaturadoGeral = vendas.filter(v => v.status_faturamento === 'faturado').reduce((s, v) => s + (v.valor_total || 0), 0);
  const totalPendenteGeral = vendas.filter(v => v.status_faturamento === 'pendente').reduce((s, v) => s + (v.valor_total || 0), 0);

  // ─────────────────────────────────────────────────────────────────────────
  // CARD
  // ─────────────────────────────────────────────────────────────────────────
  /** a OP inteira, lida do banco na hora (a lista traz só as colunas da tabela) */
  const abrirOpInteira = async (o: { id: unknown }) => {
    const { data, error } = await supabase.from('oples').select('*').eq('id', String(o.id)).maybeSingle();
    if (!data) { mostrarAviso(error ? `Não foi possível abrir a OP\n${explicarErroDoBanco(error)}` : 'Não foi possível abrir a OP\nEla não foi encontrada — pode ter sido excluída. Atualize a tela.', error ? 'erro' : 'atencao'); return; }
    setOplDoCardAberta(data);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // RELATÓRIO POR ESTÁGIO
  // ─────────────────────────────────────────────────────────────────────────
  // Receita efetiva ACN: usa valor_acn quando é parceiro/Detech, senão valor_registrado
  const receitaEfetiva = (o: CardCrm): number => {
    const comParceiro = o.faturamento_empresa === 'Detech' || o.classificacao === 'Parceiro';
    if (comParceiro && o.valor_acn != null) return o.valor_acn;
    return o.valor_registrado || 0;
  };

  const renderResumoCards = (recolhivel = false) => {
    // Filtro de mês dos cartões de pipeline — usa atualizado_em (data em que
    // o registro entrou no estágio atual; também é tocado por edições sem
    // troca de estágio, é a aproximação mais próxima disponível sem campo
    // novo). Vazio = todos os meses.
    const noMes = (o: CardCrm) => !mesFiltroPipeline || (o.atualizado_em || '').slice(0,7) === mesFiltroPipeline;

    // "Em Negociação" agora também exclui isFaturado explicitamente — antes
    // um negócio já faturado (estágio "Faturado", tipo 'faturado') não era
    // excluído daqui por engano, contando como se ainda estivesse em
    // negociação.
    const opsAtivas      = opsFiltradas.filter(o => !isPerdido(getEst(o.estagio_id)) && !isGanho(getEst(o.estagio_id)) && !isFaturado(getEst(o.estagio_id)) && !isDesistencia(getEst(o.estagio_id)) && noMes(o));
    // o "lançado por engano ou repetido" não é venda perdida (Onda 7.2, D43): fica fora destes números e é dito ao lado
    const porEngano = (o: CardCrm) => categoriaDoMotivo(motivoDoEncerramento(o, getEst(o.estagio_id)?.tipo)) === MOTIVO_POR_ENGANO;
    const encerradasDoMes = opsFiltradas.filter(o => (isPerdido(getEst(o.estagio_id)) || isDesistencia(getEst(o.estagio_id))) && noMes(o));
    const opsPerdidas    = encerradasDoMes.filter(o => isPerdido(getEst(o.estagio_id)) && !porEngano(o));
    const opsDesistencias = encerradasDoMes.filter(o => isDesistencia(getEst(o.estagio_id)) && !porEngano(o));
    const nPorEngano     = encerradasDoMes.filter(porEngano).length;
    // Ganhas = todo negócio já vencido, faturado ou não. Aguardando
    // Faturamento = só quem está em "Vencido" e ainda não passou pra
    // "Faturado" (é o que "Ganhas" sozinho representava antes desta mudança).
    const opsAguardandoFaturamento = opsFiltradas.filter(o => isGanho(getEst(o.estagio_id)) && noMes(o));
    const opsGanhas      = opsFiltradas.filter(o => (isGanho(getEst(o.estagio_id)) || isFaturado(getEst(o.estagio_id))) && noMes(o));
    const totalPipeline      = opsAtivas.reduce((s, o) => s + (o.valor_registrado || 0), 0);
    const totalPipelineACN   = opsAtivas.reduce((s, o) => s + receitaEfetiva(o), 0);
    const totalPerdido       = opsPerdidas.reduce((s, o) => s + (o.valor_registrado || 0), 0);
    const totalGanho         = opsGanhas.reduce((s, o) => s + (o.valor_registrado || 0), 0);
    const totalAguardandoFaturamento = opsAguardandoFaturamento.reduce((s, o) => s + (o.valor_registrado || 0), 0);
    // "Total e por Vendedor" reaproveita o filtro Responsável já existente na
    // barra de ferramentas (filtResp) — opsFiltradas já vem filtrado por ele.
    const recorteLabel = filtResp || 'Total (todos os vendedores)';

    const totalMes = opsFiltradas.filter(noMes).length - nPorEngano;
    const dist = [
      { rot: 'Negociação', n: opsAtivas.length, fam: 'info' },
      { rot: 'Ganhas', n: opsGanhas.length, fam: 'ok' },
      { rot: 'Perdidas', n: opsPerdidas.length, fam: 'erro' },
      { rot: 'Desistência', n: opsDesistencias.length, fam: 'neutro' },
    ];

    if (recolhivel && !verNumeros) {
      return (
        <div className="acn-crm-resumo recolhido">
          <Botao pequeno variante="discreto" icone={mdiChevronDown} aria-expanded={false} onClick={alternarNumeros}>Mostrar os números do funil</Botao>
        </div>
      );
    }
    return (
      <div className="acn-crm-resumo">
        {/* 08/12/2026: o mês muda só estes números (não o quadro), por isso fica junto deles */}
        <div className="acn-kmeta acn-crm-mes">
          <label htmlFor="crm-mes-pipeline">Mês do pipeline</label>
          <input id="crm-mes-pipeline" type="month" className="acn-input acn-crm-mes-in" value={mesFiltroPipeline} onChange={e => setMesFiltroPipeline(e.target.value)} />
          {mesFiltroPipeline && <Botao pequeno variante="discreto" icone={mdiClose} onClick={() => setMesFiltroPipeline('')}>Limpar</Botao>}
          {podeVer && <span>· Recorte: <strong className="acn-crm-recorte">{recorteLabel}</strong></span>}
          {recolhivel && <Botao pequeno variante="discreto" icone={mdiChevronUp} className="acn-crm-recolher" aria-expanded onClick={alternarNumeros}>Recolher</Botao>}
        </div>
        {/* Números do funil numa faixa só: valor, quantidade e distribuição */}
        <div className="sec-card acn-pipe">
          <div>
            <span className="rot">Em negociação</span>
            <span className="val acn-num">{podeVer ? fmtMoeda(totalPipeline) : opsAtivas.length}</span>
            <span className="sub">
              <span className="acn-num">{opsAtivas.length}</span> oportunidades
              {podeVer && totalPipelineACN !== totalPipeline && <> · Receita ACN: {fmtMoeda(totalPipelineACN)}</>}
            </span>
          </div>
          <div>
            <span className="rot">Ganhas</span>
            <span className="val acn-num acn-txt-ok">{podeVer ? fmtMoeda(totalGanho) : opsGanhas.length}</span>
            <span className="sub">
              <span className="acn-num">{opsGanhas.length}</span> · {opsAguardandoFaturamento.length} aguardando faturamento
              {podeVer && totalAguardandoFaturamento > 0 && <> ({fmtMoeda(totalAguardandoFaturamento)})</>}
            </span>
          </div>
          <div>
            <span className="rot">Perdidas</span>
            <span className="val acn-num acn-txt-erro">{podeVer ? fmtMoeda(totalPerdido) : opsPerdidas.length}</span>
            <span className="sub"><span className="acn-num">{opsPerdidas.length}</span> perdidas · {opsDesistencias.length} desistência{opsDesistencias.length !== 1 ? 's' : ''}{nPorEngano > 0 && <> · {nPorEngano} por engano fora</>}</span>
          </div>
          <div>
            <span className="rot">Distribuição · <span className="acn-num">{totalMes}</span> registros</span>
            <div className="dist" aria-hidden="true">
              {dist.filter(d => d.n > 0).map(d => <i key={d.rot} title={`${d.rot}: ${d.n}`} data-acn-familia={d.fam} style={{ flex: d.n }} />)}
            </div>
            <span className="sub">{dist.map(d => `${d.rot} ${d.n}`).join(' · ')}</span>
            {podeVer && <MarkupBarraDistribuicao valores={opsAtivas.map(o => markupPorOp[o.id]?.pct)} />}
          </div>
        </div>
      </div>
    );
  };

  // Onda 7.2: os cards perdidos e desistidos agrupados pelo motivo da lista (os filtros de responsável, tipo e temperatura valem; "lançado por engano" fica fora)
  const renderPerdas = () => {
    const r = resumoDasPerdas(opsFiltradas, c => getEst(c.estagio_id)?.tipo, hoje, Number(periodoRel));
    return (
      <div className="sec-card acn-crm-rel-bloco" data-teste="crm-perdas">
        <div className="acn-kcab acn-crm-rel-cab">
          <i data-acn-familia="erro" />
          <span>Por que perdemos</span>
          <em>{r.total}</em>
          {podeVer && r.valor > 0 && <span className="acn-crm-rel-tot"><span className="acn-num acn-crm-rel-valor">{fmtMoeda(r.valor)}</span></span>}
        </div>
        <div className="acn-crm-perdas-corpo">
          {!r.porMotivo.length ? <div className="acn-ajuda">Nenhuma perda ou desistência neste período.</div> : (
            <div className="acn-rolagem">
              <table className="acn-crm-perdas">
                <thead><tr><th>Motivo</th><th>Perdidas</th><th>Desistências</th>{podeVer && <th>Valor</th>}</tr></thead>
                <tbody>
                  {r.porMotivo.map(m => (
                    <tr key={m.motivo}><td>{m.motivo}</td><td className="acn-num">{m.perdidas}</td><td className="acn-num">{m.desistencias}</td>{podeVer && <td className="acn-num">{fmtMoeda(m.valor)}</td>}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {r.porEngano > 0 && <div className="acn-ajuda">{r.porEngano} card(s) "{MOTIVO_POR_ENGANO}" fora desta conta.</div>}
          <div className="acn-ajuda">O período conta pelo dia em que o card foi mexido pela última vez.</div>
        </div>
      </div>
    );
  };

  const renderRelatorio = () => {
    return (
      <div className="acn-crm-rel">
        {renderResumoCards()}
        {/* Onda 7.4: um período só para os indicadores e as perdas */}
        <Chips ativo={periodoRel} onChange={setPeriodoRel} rotulo="Período do relatório" className="acn-crm-periodo"
          itens={[{ id: '90', rotulo: 'Últimos 90 dias' }, { id: '365', rotulo: 'Últimos 12 meses' }, { id: '0', rotulo: 'Tudo' }]} />
        <IndicadoresDoComercialTela cards={opsFiltradas} etapas={estagiosFunil} periodo={Number(periodoRel)} responsavel={filtResp} />
        {renderPerdas()}

        {/* ── Por estágio ── */}
        {estagiosFunil.map(est => {
          const items   = opsFiltradas.filter(o => o.estagio_id === est.id);
          if (items.length === 0) return null;
          const ganho    = isGanho(est);
          const perdido  = isPerdido(est);
          const desistiu = isDesistencia(est);
          const famEst   = perdido ? 'erro' : ganho ? 'ok' : desistiu ? 'atencao' : undefined;   // a cor do ponto: pela família; a das demais etapas é a que o Admin escolheu
          const totalEst    = items.reduce((s, o) => s + (o.valor_registrado || 0), 0);
          const totalEstACN = items.reduce((s, o) => s + receitaEfetiva(o), 0);
          const hoje2    = hojeISO();

          return (
            <div key={est.id} className="sec-card acn-crm-rel-bloco">
              {/* Header do estágio — cor só no ponto */}
              <div className="acn-kcab acn-crm-rel-cab">
                <i data-acn-familia={famEst} style={famEst ? undefined : { background: est.cor || 'var(--acn-ink)' }} />
                <span>{est.nome}</span>
                <em>{items.length}</em>
                {podeVer && totalEst > 0 && (
                  <span className="acn-crm-rel-tot">
                    <span className="acn-num acn-crm-rel-valor">{fmtMoeda(totalEst)}</span>
                    {totalEstACN !== totalEst && (
                      <span className="acn-num acn-crm-rel-acn">ACN: {fmtMoeda(totalEstACN)}</span>
                    )}
                  </span>
                )}
              </div>

              {/* Linhas de ops */}
              {items.map((op) => (
                <div key={op.id} {...comoBotao(() => abrirCard(op))} className="acn-crm-rel-linha">
                  {/* Cor funil */}
                  <span className={'acn-crm-rel-funil ' + (op.funil === 'licitacao' ? 'lic' : 'vd')} />

                  {/* Info principal */}
                  <div className="acn-crm-rel-info">
                    <div className="acn-crm-rel-tit">
                      {op.titulo}
                    </div>
                    <div className="acn-crm-rel-sub">
                      {op.orgao && <span><Icone path={mdiBankOutline} size={12} />{op.orgao}</span>}
                      {op.responsavel_nome && <span><Icone path={mdiAccountOutline} size={12} />{op.responsavel_nome}</span>}
                      {op.tipo_licitacao === 'ata' && <span className="acn-crm-rel-ata">ATA</span>}
                    </div>
                  </div>

                  {/* Coluna direita */}
                  <div className="acn-crm-rel-dir">
                    {podeVer && (op.valor_registrado || 0) > 0 && (
                      <>
                        <div className="acn-crm-rel-v">{fmtMoeda(op.valor_registrado)}</div>
                        {(op.faturamento_empresa==='Detech' || op.classificacao==='Parceiro') && op.valor_acn != null && (
                          <div className="acn-crm-rel-acn2">ACN: {fmtMoeda(op.valor_acn)}</div>
                        )}
                      </>
                    )}
                    {op.prox_contato && (
                      <div className={'acn-crm-rel-prox' + (op.prox_contato <= hoje2 ? ' atrasado' : '')}>
                        <Icone path={mdiCalendarOutline} size={12} />{fmtData(op.prox_contato)}
                        {op.hora_prox_contato && <span><Icone path={mdiClockOutline} size={12} />{String(op.hora_prox_contato).slice(0,5)}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    );
  };





  // ─────────────────────────────────────────────────────────────────────────
  // PAINEL FATURAMENTOS
  // ─────────────────────────────────────────────────────────────────────────
  const vendasFiltradas = vendas.filter(v => {
    const op = ops.find(o => o.id === v.oportunidade_id);
    if (filtFunil !== 'todos' && op?.funil !== filtFunil) return false;
    if (filtFat   !== 'todos' && v.status_faturamento !== filtFat) return false;
    return true;
  });

  const renderFaturamentos = () => (
    <div>
      {podeVerTotais && (
        <div className="sec-card acn-pipe acn-crm-fat-kpis">
          {[
            { label:'Total vendido', val: totalGeral,         cor:'' },
            { label:'Faturado',      val: totalFaturadoGeral, cor:'acn-txt-ok' },
            { label:'A faturar',     val: totalPendenteGeral, cor:'acn-txt-atencao' },
          ].map(({ label, val, cor }) => (
            <div key={label}>
              <span className="rot">{label}</span>
              <span className={'val acn-num ' + cor}>{fmtMoeda(val)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="acn-crm-fat-filtros">
        <Chips rotulo="Situação do faturamento" ativo={filtFat} onChange={id => setFiltFat(id as typeof filtFat)}
          itens={[{ id:'todos', rotulo:'Todos' }, { id:'pendente', rotulo:'Pendentes', icone: mdiTimerSand }, { id:'faturado', rotulo:'Faturados', icone: mdiCheck }]} />
        <span className="acn-crm-fat-sep" aria-hidden="true" />
        <Chips rotulo="Funil" ativo={filtFunil} onChange={id => setFiltFunil(id as typeof filtFunil)}
          itens={[{ id:'todos', rotulo:'Todos' }, { id:'licitacao', rotulo:'Licitações', icone: mdiBankOutline }, { id:'venda_direta', rotulo:'V. Diretas', icone: mdiBriefcaseOutline }]} />
      </div>

      <div className="sec-card acn-crm-fat-tabela">
        <table className="acn-tabela acn-densa">
          <thead>
            <tr>
              {['Funil','Oportunidade','Órgão/Aderente','Operador','Qtd','Valor Total','NF','Data Fat.','Status',''].map(h => (
                <th key={h} className={h === 'Qtd' ? 'centro' : 'esq'}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vendasFiltradas.length === 0 ? (
              <tr><td colSpan={10} className="acn-crm-fat-vazio">Nenhum registro encontrado</td></tr>
            ) : vendasFiltradas.map(v => {
              const opv = ops.find(o => o.id === v.oportunidade_id);
              return (
                <tr key={v.id}>
                  <td>
                    <Selo familia={opv?.funil==='licitacao' ? 'marca' : 'info'} ponto={false}>
                      {opv?.funil==='licitacao' ? 'Lic.' : 'VD'}
                    </Selo>
                  </td>
                  <td className="acn-crm-fat-op">
                    <strong title={opv?.titulo}>{opv?.titulo || '—'}</strong>
                  </td>
                  <td>{v.orgao_aderente || opv?.orgao || '—'}</td>
                  <td>{v.operador_nome || '—'}</td>
                  <td className="centro">{v.quantidade || '—'}</td>
                  <td className="acn-txt-ok">{currentUser?.ver_valores === false ? '***' : fmtMoeda(v.valor_total)}</td>
                  <td>{v.numero_nf || <span className="acn-txt-atencao">Pendente</span>}</td>
                  <td>{fmtData(v.data_faturamento)}</td>
                  <td>
                    <Selo familia={v.status_faturamento==='faturado' ? 'ok' : v.status_faturamento==='cancelado' ? 'erro' : 'atencao'} ponto={false}>
                      {v.status_faturamento==='faturado' ? 'Faturado' : v.status_faturamento==='cancelado' ? 'Cancelado' : 'Pendente'}
                    </Selo>
                  </td>
                  <td>
                    <Botao pequeno variante="discreto" icone={mdiPencilOutline} title="Editar venda" aria-label="Editar venda"
                      onClick={() => {
                        setModalVenda({ op: opv, venda: v });
                        // os valores entram no campo já no formato brasileiro (1.234,56): o "salvar" trata todo ponto
                        // como separador de milhar, e o número cru do banco (1234.56) virava 123456 ao salvar sem mexer
                        // no valor — 100 vezes maior (achado na revisão dos formulários de edição, 29/09/2026)
                        setFormVenda({ ...VAZIO_VENDA, ...v, valor_unitario: fmtValorEdit(v.valor_unitario), valor_total: fmtValorEdit(v.valor_total) });
                      }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {vendasFiltradas.length > 0 && (
          <div className="acn-crm-fat-rodape">
            <span>{vendasFiltradas.length} registros</span>
            {podeVerTotais && currentUser?.ver_valores !== false && (
              <span>Total: <strong className="acn-txt-ok">
                {fmtMoeda(vendasFiltradas.reduce((s,v)=>s+(v.valor_total||0),0))}
              </strong></span>
            )}
          </div>
        )}
      </div>
    </div>
  );


  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  const abas = (
    <AbasVn
      ativa={abaCrm}
      onChange={id => setAbaCrm(id)}
      itens={[
        { id:'kanban',    rotulo:'Kanban' },
        { id:'agenda',    rotulo:'Agenda' },
        { id:'recentes',  rotulo:'Últimas visualizadas' },
        { id:'relatorio', rotulo:'Relatório' },
        { id:'opls',      rotulo:'OPs em aberto',
          contagem: devolvidasComercial ? devolvidasComercial : null,
          classe: devolvidasComercial ? 'acn-aba-alerta' : undefined,
          titulo: devolvidasComercial ? `${devolvidasComercial} OP${devolvidasComercial !== 1 ? 's' : ''} devolvida${devolvidasComercial !== 1 ? 's' : ''} ao Comercial: corrija o que foi apontado e reenvie` : undefined },
        ...(podeVerFaturamentos ? [{ id:'faturamentos', rotulo:'Faturamentos' }] : []),
        { id:'demandas',  rotulo:'Demandas' },
        { id:'contatos',  rotulo:'Contatos' },
      ]}
    />
  );
  if (loading) return <TelaVn rola className="acn-crm-vn" abas={abas}><div className="acn-crm-carregando">Carregando CRM...</div></TelaVn>;

  // Onda 8.1: a lista "OPs em aberto" mora em CrmListaDeOps.tsx (o estado dela continua aqui)
  const painelDasOps = abaInterna === 'opls' ? montarPainelDasOps({
    currentUser, abrirCard, abrirEdicaoOpl, abrirEditarLoteOpls, abrirModalLote, abrirOpInteira, abrirPerguntasDaOpl, aplicandoLoteOpls, busca, cardsComOp,
    contarVendasEsperando, deQuemOpls, desdeOpls, devolucoesOpl, editarLoteOpls, erroCardsComOp, erroCarga, erroExcluidas, erroOpls, erroSinais, escolhidaOps,
    excluidasLidas, fetchOplsEmAberto, filaOpls, filtrarFila, filtResp, filtStatusOpl, getEst, lancarOpDoCard, liberandoAoFiscal, load, lotesExpandidosOpls,
    modalEntregaLote, nomeRecebeuLote, oplsEmAberto, oplsExcluidas, oplsFiltro, oplsLoading, oplsNaoLidas, oplsOrdem, oplsSelecionadas, ops, pendenciasOpls,
    pendNaoLidasOpls, reenvioAoFiscal, resumoLoteBase, resumoLoteCompleto, setAplicandoLoteOpls, setDeQuemOpls, setEditarLoteOpls, setErroCardsComOp, setEscolhidaOps,
    setFilaOpls, setFiltStatusOpl, setLiberandoAoFiscal, setLotesExpandidosOpls, setModalCompras, setModalEntregaLote, setNomeRecebeuLote, setOplAcomp, setOplDoCardAberta,
    setOplsFiltro, setOplsOrdem, setOplsSelecionadas, setReenvioAoFiscal, setResumoLoteBase, setVisaoOps, sinaisEstrutura, toggleOplSelecionada, umaVez, visaoOps,
  }) : null;

  const temFiltros = ['kanban', 'relatorio', 'opls'].includes(abaInterna);
  const filtrosDoQuadro = abaInterna === 'kanban' || abaInterna === 'relatorio';
  const ligados = (abaInterna === 'opls' ? [filtResp, filtStatusOpl, oplsFiltro !== 'todos' && oplsFiltro] : [filtResp, filtTipoNegocio, filtMarkup, filtTemp, focoAtivo]).filter(Boolean).length;
  const barra = secaoCrm === 'funil' && (
    <div className="acn-pcp-topo acn-crm-topo" data-aberta={painelDasOps?.naLista && escolhidaOps ? '' : undefined}>
      <BarraVn direita={<>
        {painelDasOps?.visoes}
        {podePassarCarteira(currentUser) && <Botao variante="discreto" icone={mdiAccountSwitchOutline} onClick={() => setPassandoCarteira(true)}>Passar cards e OPs</Botao>}
        <Botao variante="secundario" icone={mdiPlus} onClick={() => setModalNovaOpOs({})}>Nova OP / OS</Botao>
        <Botao variante="primario" icone={mdiPlus} onClick={() => { setFormNova({ ...VAZIO_OP, funil }); setModalOp({}); }}>Nova venda direta</Botao>
      </>}>
        {/* os filtros valem no quadro, no Relatório e nas OPs em aberto */}
        {temFiltros && <div className={'acn-crm-filtros' + (celular && !verFiltrosCel ? ' recolhidos' : '')}>
          <BuscaVn className="acn-crm-busca" valor={busca} onChange={setBusca} dica={abaInterna === 'opls' ? 'OP, cliente, modelo, chassi ou placa' : 'Título, órgão, edital, PV ou OP'} aria-label={abaInterna === 'opls' ? 'Buscar por OP, cliente, modelo, chassi ou placa' : 'Buscar por título, órgão, edital, PV ou OP'} />
          {celular && (
            <Botao icone={mdiFilterVariant} className="acn-crm-filtros-bt" variante={ligados ? 'primario' : 'secundario'} aria-expanded={verFiltrosCel} onClick={() => setVerFiltrosCel(v => !v)}>
              Filtros{ligados ? ` (${ligados})` : ''}
            </Botao>
          )}
          <select className="acn-input" value={filtResp} onChange={e => setFiltResp(e.target.value)} aria-label="Responsável">
            <option value="">Todos os responsáveis</option>
            {[...new Set([...(abaInterna === 'opls' ? respDasOpls : respUnicos), ...(filtResp ? [filtResp] : [])])].map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          {filtrosDoQuadro && <>
            <select className="acn-input" value={filtTipoNegocio} onChange={e => setFiltTipoNegocio(e.target.value)} aria-label="Tipo de negócio">
              <option value="">Todos os tipos</option>
              {TIPOS_NEGOCIO_CRM.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            {/* as mesmas faixas do selo do card; o número entre parênteses é quantos cards o quadro mostraria em cada uma, com os outros filtros aplicados */}
            <select className="acn-input" value={filtMarkup} onChange={e => setFiltMarkup(e.target.value)} aria-label="Faixa de markup">
              <option value="">Todas as faixas de markup</option>
              {OPCOES_FAIXA_MARKUP.map(f => {
                const n = qtdPorFaixaMarkup(f.id);
                return (n > 0 || filtMarkup === f.id) ? <option key={f.id} value={f.id}>{f.label} ({n})</option> : null;
              })}
            </select>
            {/* temperatura do lead: clicar no botão ligado desliga */}
            {(() => {
              const contTemp: Record<string, number> = { frio:0, morno:0, quente:0 };
              opsFunil.forEach(o => { if (o.temperatura && contTemp[o.temperatura] !== undefined) contTemp[o.temperatura]++; });
              return (
                <Chips rotulo="Temperatura dos leads" className="acn-crm-temp-chips" ativo={filtTemp}
                  onChange={id => setFiltTemp(filtTemp === id ? '' : id as 'frio'|'morno'|'quente')}
                  itens={[
                    { id: 'frio', rotulo: 'Frio', contagem: contTemp.frio },
                    { id: 'morno', rotulo: 'Morno', contagem: contTemp.morno },
                    { id: 'quente', rotulo: 'Quente', contagem: contTemp.quente },
                  ]} />
              );
            })()}
            {/* Onda 7.1: o que está esquecido entre os cards em aberto. Clicar no botão ligado desliga */}
            {abaInterna === 'kanban' && <Chips rotulo="Acompanhar os cards em aberto" className="acn-crm-temp-chips" ativo={filtFoco}
              onChange={id => setFiltFoco(filtFoco === id ? '' : id)}
              itens={FOCOS_DO_QUADRO.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: qtdPorFoco(f.id) }))} />}
          </>}
          {ligados > 0 && <Botao variante="discreto" icone={mdiClose} title="Tira o responsável e os outros filtros ligados" onClick={() => { setFiltResp(''); if (abaInterna === 'opls') { setFiltStatusOpl(''); setOplsFiltro('todos'); } if (filtrosDoQuadro) { setFiltTipoNegocio(''); setFiltMarkup(''); setFiltTemp(''); if (focoAtivo) setFiltFoco(''); } }}>Limpar filtros</Botao>}
        </div>}
        {painelDasOps?.filtros}
        {filtrosDoQuadro && (
          <span className="acn-ajuda acn-crm-conta">
            <span className="acn-num">{opsDoQuadro.length}</span> cards
            {podeVerTotais && <> · Pipeline: <span className="acn-num">{fmtMoeda(opsDoQuadro.filter(o=>!isPerdido(getEst(o.estagio_id))&&!isGanho(getEst(o.estagio_id))).reduce((s,o)=>s+(o.valor_registrado||0),0))}</span></>}
          </span>
        )}
        {painelDasOps?.fila}
      </BarraVn>
    </div>
  );
  const faixas = (
    <div className="acn-pcp-faixas acn-crm-faixas">
      {erroCarga && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => load()}>Tentar de novo</Botao>}>Não foi possível ler o quadro do CRM ({erroCarga}). Isso não quer dizer que não haja oportunidade{ops.length ? '; o que aparece é da última leitura que deu certo' : ''}.</Faixa>
      )}
      <FaixaDoMarkup erro={erroMarkup} temSelos={Object.keys(markupPorOp).length > 0} onTentar={recarregarMarkup} />
      {vendasEsperando?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={contarVendasEsperando}>Tentar de novo</Botao>}>Não foi possível contar as vendas esperando a liberação ao Fiscal ({vendasEsperando.erro}).</Faixa>}
      {vendasEsperando && !!vendasEsperando.resumo.vendas && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={verLiberacoes}>Ver</Botao>}><span data-teste="vendas-esperando">{fraseDasVendas(vendasEsperando.resumo, vendasEsperando.todas)}</span></Faixa>
      )}
      <CancelamentosEsperando pedidos={cancelamentos} currentUser={currentUser} onRespondido={() => { lerCancelamentos(); void load(true); fetchOplsEmAberto(); }} />
      {/* ── Contatos do Dia ── */}
      {abaInterna === 'kanban' && secaoCrm === 'funil' && contatosHoje.length > 0 && (
        <Faixa tom="atencao" icone={mdiCalendarClockOutline}
          acao={<Botao pequeno variante="discreto" icone={verContatosHoje ? mdiChevronUp : mdiChevronDown} aria-expanded={verContatosHoje} onClick={() => setVerContatosHoje(v => !v)}>{verContatosHoje ? 'Ocultar' : 'Ver'}</Botao>}>
          <b>Contatos agendados para hoje ({contatosHoje.length})</b>
          {verContatosHoje && <div className="acn-crm-hoje">
            {contatosHoje.map(o => (
              <div key={o.id} className="acn-contato-hoje">
                <div className="acn-forte">{o.titulo}</div>
                {o.nome_contato && <div>{o.nome_contato}</div>}
                {o.contato      && <div className="acn-num">{o.contato}</div>}
                <div className="acn-fraco">
                  {o.funil === 'licitacao' ? 'Licitação' : 'Venda direta'}{o.responsavel_nome ? ` · por ${o.responsavel_nome}` : ''}
                </div>
              </div>
            ))}
          </div>}
        </Faixa>
      )}
      {painelDasOps?.faixas}
    </div>
  );
  const semRolar = secaoCrm === 'contatos' || ((abaInterna === 'kanban' && !celular) || !!painelDasOps?.naLista);

  return (
    <>
    <TelaVn className="acn-crm-vn" abas={abas} rola={!semRolar} barra={<>{faixas}{barra}</>}>
      {/* ── Seção Contatos ── */}
      {secaoCrm === 'contatos' && (
        <ContactosSection currentUser={currentUser} />
      )}

      {secaoCrm === 'funil' && <>
      {abaInterna === 'kanban' && <>
        {renderResumoCards(true)}
        {/* Onda 8.1: o quadro mora em CrmQuadro.tsx (o estado dele continua aqui) */}
        {montarQuadroDoCrm({
          abrirCard, abrirOpInteira, analisePorOrigem, bandasMarkup, cancelamentos, cardsComOp, cardsFob, cardsNaoLidos, celular, currentUser, devolverAoFunil, dragging,
          dragOver, dragOverItem, entregasCompras, erroCarga, estagiosFunil, etapaCel, funil, getEst, getItensEst, getProgOp, hoje, inteiroOuNull, lancarOpDoCard,
          lerAndamentoCrm, load, markupPorOp, oplsInfoPorCard, oplsPorCard, ops, opsDoQuadro, passarPelasPortas, pedidosCompra, podeVerTotais, prazoEmRisco,
          setAndamentoHistorico, setBuscaVincularLicit, setDragging, setDragOver, setDragOverItem, setErroAndamentoModal, setEtapaCel, setFormNova, setFormVenda,
          setModalAndamento, setModalCompras, setModalConverter, setModalConverterLicit, setModalEditarTemp, setModalOp, setModalVenda, setModalVincularLicit,
          setNovoAndamento, setNumOp, setOps, setResultVincularLicit, setTempEditSel, setTipoConverter, toque, umaVez, vendas, formOpFromOp, VAZIO_VENDA, fmtData, VAZIO_OP,
        })}
      </>}
      {abaInterna === 'agenda' && (
        <div className="acn-crm-agenda">
          <AgendaWidget setor="comercial" currentUser={currentUser} />
        </div>
      )}
      {abaInterna === 'recentes' && (
        <div className="acn-crm-recentes">
          {erroRecentes && <Faixa tom="erro" acao={<Botao pequeno onClick={carregarRecentesCrm}>Tentar de novo</Botao>}>Não foi possível ler as últimas visualizadas ({erroRecentes}). Isso não quer dizer que você não tenha aberto nenhuma.</Faixa>}
          {recentesCrmLoading ? (
            <div className="acn-empty acn-crm-vazio">Carregando...</div>
          ) : recentesCrm.length === 0 ? (
            erroRecentes ? null : <div className="acn-empty acn-crm-vazio">Nenhuma oportunidade visualizada ainda.</div>
          ) : (
            <div className="acn-crm-rec-lista">
              {recentesCrm.map((r) => {
                const op = ops.find(o => o.id === r.registro_id);
                if (!op) return null;
                return (
                  <div key={r.registro_id} {...comoBotao(() => abrirCard(op))} className="acn-crm-rec-linha">
                    <div className="acn-crm-rec-info">
                      <div className="acn-forte acn-crm-rec-tit">{op.titulo}</div>
                      <div className="acn-ajuda">{op.orgao || '—'} · {getEst(op.estagio_id)?.nome || '—'}</div>
                    </div>
                    <div className="acn-ajuda acn-crm-rec-quando">
                      {new Date(r.visualizado_em ?? 0).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {abaInterna === 'relatorio' && (
        <div className="acn-crm-rel-pane">{renderRelatorio()}</div>
      )}
      {abaInterna === 'faturamentos' && renderFaturamentos()}
      {/* 03/11/2026: o Comercial recebia demandas de outros setores mas não tinha onde vê-las (a menção levava a uma aba que não existe) */}
      {abaInterna === 'demandas' && <DemandaAvulsaPanel currentUser={currentUser} setor="Comercial" />}
      {painelDasOps?.corpo}
      {painelDasOps?.barraDeMarcadas}
      </>}
    </TelaVn>

      {passandoCarteira && <PassarCarteiraTela currentUser={currentUser} onFechar={() => setPassandoCarteira(false)} onFeito={() => { void load(true); fetchOplsEmAberto(); }} />}
      {painelDasOps?.janelas}

      {/* ══════ MODAL CRIAR/EDITAR OP ══════ */}
      {modalOp !== null && (
        <JanelaVn nome="Venda Direta" tamanho="media" className="acn-jop-form acn-crm-op" classeFundo="acn-crm-fundo-vn acn-crm-ov-op" onFechar={fecharCardNovo}
          titulo={<>{modalOp?.id ? 'Editar Venda Direta' : formNova._copiaDe ? 'Copiar card' : 'Nova Venda Direta'}</>}
          rodape={<>
              <Botao variante="primario" onClick={salvarOportunidade} disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </Botao>
              <Botao onClick={fecharCardNovo}>Cancelar</Botao>
          </>}>
              <span ref={corpoCardNovoRef} hidden />
              {!modalOp?.id && formNova._copiaDe && (
                <Faixa tom="info">Cópia de <strong>{formNova._copiaDe}</strong>. Nada é gravado até salvar. Número do PV, datas, arquivos, formação de preços, histórico, OPs e vendas não vêm junto.</Faixa>
              )}
              {/* Campos texto */}
              {([
                { label:'Título *', key:'titulo', placeholder:'Ex: Projeto Rádios SESP 2025' },
                { label:'Valor Estimado (R$)', key:'valor_registrado', placeholder:'Ex: 280000' },
              ] as CampoDeTexto[]).map(({ label, key, placeholder, type }) => (
                <div key={key}>
                  <label className="acn-label">{label}</label>
                  {key === 'valor_registrado'
                    ? <CampoMoeda className="acn-input" value={formNova[key]||''} placeholder={placeholder} onChange={reais => setFormNova((f) => ({...f, [key]: reais}))} />
                    : <input className="acn-input" type={type||'text'} value={formNova[key]||''} placeholder={placeholder}
                        onChange={e => setFormNova((f) => ({...f, [key]: e.target.value}))} />}
                </div>
              ))}

              <div>
                <label className="acn-label">Cliente (opcional)</label>
                <ClienteAutocomplete
                  value={formNova._cliente_nome || ''}
                  onChange={v => setFormNova((f) => ({ ...f, _cliente_nome: v, cliente_id: null }))}
                  onSelect={c => setFormNova((f) => ({ ...f, _cliente_nome: c.nome, cliente_id: c.id }))}
                  placeholder="Vincular cliente do cadastro..."
                />
                {formNova.cliente_id && (
                  <div className="acn-ajuda acn-txt-ok">
                    <Icone path={mdiCheck} size={12} /> Cliente vinculado — dados serão puxados automaticamente ao lançar OS
                  </div>
                )}
              </div>

              <div>
                <label className="acn-label">Responsável / Operador</label>
                <ColaboradorSelect departamentos={DEPTOS.comercial}
                  value={formNova.responsavel_nome||''}
                  onChange={v => setFormNova((f) => ({...f, responsavel_nome: v}))}
                  placeholder="Selecione o operador"
                />
              </div>

              {/* ── Campos de contato ── */}
              <div className="acn-quadro tom-info">
                <div className="acn-quadro-titulo acn-crm-tit-ic"><Icone path={mdiPhoneOutline} size={14} />Contato do cliente *</div>
                <div className="acn-ajuda">Obrigatório: o nome e o telefone ou o e-mail.</div>
                <div>
                  <label className="acn-label">Nome *</label>
                  <input className="acn-input" placeholder="Nome do contato"
                    value={formNova.nome_contato||''} onChange={e => setFormNova((f) => ({...f, nome_contato: e.target.value}))} />
                </div>
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label">Telefone</label>
                    <CampoTelefone valor={formNova.contato||''} placeholder="(99) 99999-9999"
                      onChange={v => setFormNova((f) => ({...f, contato: v}))} />
                  </div>
                  <div>
                    <label className="acn-label">E-mail</label>
                    <input className="acn-input" placeholder="email@exemplo.com"
                      value={formNova.contato_email||''} onChange={e => setFormNova((f) => ({...f, contato_email: e.target.value}))} />
                  </div>
                </div>
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label">Próximo Contato</label>
                    <input type="date" className="acn-input"
                      value={formNova.prox_contato||''} onChange={e => setFormNova((f) => ({...f, prox_contato: e.target.value}))} />
                  </div>
                  <div>
                    <label className="acn-label">Hora do Contato</label>
                    <input type="time" className="acn-input"
                      value={formNova.hora_prox_contato||''} onChange={e => setFormNova((f) => ({...f, hora_prox_contato: e.target.value}))} />
                  </div>
                </div>
                <ParticipantesPicker value={participantesDe(formNova)} onChange={v => setFormNova((f) => ({...f, participantes: v}))} donoEmail={currentUser?.email} rotulo="Quem mais acompanha este contato (aparece na agenda deles)" />
              </div>

              {/* ── Empresa / Faturamento ── */}
              <div className="acn-quadro tom-atencao">
                <div className="acn-quadro-titulo acn-crm-tit-ic"><Icone path={mdiDomain} size={14} />Empresa e faturamento</div>
                <div className="acn-grade-2">
                  <div>
                    <label className="acn-label">Empresa Faturante</label>
                    <select className="acn-input"
                      value={formNova.faturamento_empresa||'ACN'}
                      onChange={e => setFormNova((f) => ({ ...f, faturamento_empresa: e.target.value }))}>
                      <option value="ACN">ACN</option>
                      <option value="Detech">Detech</option>
                    </select>
                  </div>
                  <div>
                    <label className="acn-label">
                      Valor ACN/Detech (R$)
                      <span className="acn-fraco"> parceiro</span>
                    </label>
                    <CampoMoeda className="acn-input"
                      placeholder="Valor que entra como receita"
                      value={formNova.valor_acn||''}
                      onChange={reais => setFormNova((f) => ({ ...f, valor_acn: reais }))} />
                  </div>
                </div>
                {(formNova.faturamento_empresa==='Detech' || formNova.classificacao==='Parceiro') && !formNova.valor_acn && (
                  <div className="acn-ajuda atencao acn-crm-aviso-ic">
                    <Icone path={mdiAlertOutline} size={12} />Preencha o Valor ACN/Detech para que o relatório contabilize corretamente a receita real.
                  </div>
                )}
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL CHECKLIST GATE ══════ */}
      {modalGate && (
        <JanelaVn nome="Checklist obrigatório" tamanho="pequena" className="acn-jop-form acn-crm-gate" classeFundo="acn-crm-fundo-vn acn-crm-ov-gate" onFechar={() => setModalGate(null)}
          titulo="Gate Lean — Checklist Obrigatório"
          rodape={(() => {
              const ok = modalGate.itens.filter((i)=>i.obrigatorio).every((i)=>modalGate.prog?.find((p)=>p.item_id===i.id&&p.concluido));
              return (
                <>
                  <Botao variante={ok ? 'primario' : 'secundario'} icone={ok ? mdiCheck : mdiLockOutline} className={ok ? undefined : 'pendente'}
                    onClick={() => { if (ok) { const alvo = modalGate; setModalGate(null); moverCard(alvo.op, alvo.estagioDestId); } }}>
                    {ok ? 'Avançar Estágio' : 'Itens pendentes'}
                  </Botao>
                  <Botao onClick={() => setModalGate(null)}>Cancelar</Botao>
                </>
              );
            })()}>
              <Faixa tom="atencao">
                Para avançar para <strong>"{getEst(modalGate.estagioDestId)?.nome}"</strong>, conclua os itens obrigatórios:
              </Faixa>

              <div data-acn-nao-suja>
                {modalGate.itens.map((it) => {
                  const done = !!modalGate.prog?.find((p) => p.item_id === it.id && p.concluido);
                  return (
                    <div key={it.id} {...comoBotao(() => toggleItem(modalGate.op.id, it.id, done))} role="checkbox" aria-checked={done} className="acn-crm-gate-item">
                      <span className={'acn-crm-gate-cx' + (done ? ' ok' : '')}>{done && <Icone path={mdiCheck} size={12} />}</span>
                      <span className="acn-crm-gate-txt">{it.item_texto}</span>
                      {it.obrigatorio && <span className="acn-crm-gate-obrig">Obrigatório</span>}
                    </div>
                  );
                })}
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL EMPRESA VENCEDORA ══════ */}
      {modalEmpresaVenc && (
        <JanelaVn nome="Venda ganha" tamanho="pequena" className="acn-jop-form acn-crm-emp" classeFundo="acn-crm-fundo-vn acn-crm-ov-emp" onFechar={() => setModalEmpresaVenc(null)}
          titulo="Venda ganha"
          rodape={<>
 
              <Botao onClick={() => setModalEmpresaVenc(null)}>Cancelar</Botao>
         </>}>
              <div>
                <strong>{modalEmpresaVenc.op.titulo}</strong>
              </div>
              {!temPvValido(modalEmpresaVenc.op.numero_pv) && (
                <div className="acn-crm-emp-pv">
                  <label className="acn-label" htmlFor="crm-venda-pv">Nº do PV * (sem ele a venda não vai a Empenhado)</label>
                  <input id="crm-venda-pv" className="acn-input" inputMode="numeric" maxLength={4} autoFocus value={pvVenda}
                    onChange={e => setPvVenda(e.target.value.replace(/\D/g, ''))} placeholder="Ex: 1838" />
                </div>
              )}
              <div>Qual empresa fatura esta venda?</div>
              <div className="acn-crm-emp-botoes">
                {(['ACN','DETECH'] as const).map(emp => (
                  <Botao key={emp} aria-pressed={modalEmpresaVenc.empresaEscolhida === emp} className={'acn-crm-emp-btn ' + (emp === 'ACN' ? 'acn' : 'dtc') + (modalEmpresaVenc.empresaEscolhida === emp ? ' escolhida' : '')} onClick={() => escolherEmpresaVencedora(emp)}>
                    {emp}
                  </Botao>
                ))}
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL GATE ENVIADO — PV + TEMPERATURA + CONTATO ══════ */}
      {modalEnviado && (
        <JanelaVn nome="Enviar Proposta" tamanho="pequena" className="acn-jop-form acn-crm-enviado" classeFundo="acn-crm-fundo-vn acn-crm-ov-enviado" onFechar={salvandoEnviado ? undefined : () => setModalEnviado(null)}
          titulo="Enviar Proposta"
          rodape={<>
              <Botao variante="primario" icone={mdiCheck} onClick={confirmarEnviado} disabled={salvandoEnviado}>
                {salvandoEnviado ? 'Salvando...' : 'Confirmar Envio'}
              </Botao>
              <Botao onClick={() => setModalEnviado(null)} disabled={salvandoEnviado}>Cancelar</Botao>
          </>}>
              <div><strong>{modalEnviado.op.titulo}</strong></div>

              <div>
                <label className="acn-label">Número do PV (4 dígitos) *</label>
                {(() => {
                  // PV já atribuído: só Admin e gerentes trocam (confirmarEnviado confere no banco)
                  const pvTravado = !!String(modalEnviado?.op?.numero_pv || '').trim() && !podeAlterarNumeroOplPv(currentUser);
                  return (
                    <input className={'acn-input acn-crm-pv' + (pvTravado ? ' travado' : '')}
                      value={pvTexto} placeholder="0000" maxLength={4} disabled={pvTravado}
                      title={pvTravado ? 'PV já atribuído. Só administradores e gerentes podem alterar o número.' : undefined}
                      onChange={e => setPvTexto(e.target.value.replace(/\D/g, '').slice(0, 4))} autoFocus={!pvTravado} />
                  );
                })()}
              </div>

              <div>
                <label className="acn-label">Temperatura do Lead *</label>
                <div className="acn-crm-termo">
                  {temperaturaSel && (
                    <div className="acn-crm-termo-ponto" data-temp={temperaturaSel} />
                  )}
                </div>
                <div className="acn-crm-temp-opcoes" role="group" aria-label="Temperatura do lead">
                  {([
                    { v:'frio',   label:'Frio' },
                    { v:'morno',  label:'Morno' },
                    { v:'quente', label:'Quente' },
                  ] as const).map(t => (
                    <Botao key={t.v} onClick={() => setTemperaturaSel(t.v)} data-temp={t.v} aria-pressed={temperaturaSel===t.v}
                      className={'acn-crm-temp-opc' + (temperaturaSel===t.v ? ' on' : '')}>
                      {t.label}
                    </Botao>
                  ))}
                </div>
              </div>

              <div>
                <label className="acn-label">Próximo Contato *</label>
                <div className="acn-crm-data-hora">
                  <input type="date" className="acn-input"
                    value={enviadoContatoData} onChange={e => setEnviadoContatoData(e.target.value)} />
                  <input type="time" className="acn-input"
                    value={enviadoContatoHora} onChange={e => setEnviadoContatoHora(e.target.value)} />
                </div>
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL EDITAR TEMPERATURA (a qualquer momento) ══════ */}
      {modalEditarTemp && (
        <JanelaVn nome="Temperatura do Lead" tamanho="pequena" className="acn-jop-form acn-crm-temp" classeFundo="acn-crm-fundo-vn acn-crm-ov-temp" onFechar={salvandoTempEdit ? undefined : () => setModalEditarTemp(null)}
          titulo="Temperatura do Lead"
          rodape={<>
              <Botao variante="primario" icone={mdiCheck} onClick={confirmarEdicaoTemp} disabled={salvandoTempEdit || !tempEditSel}>
                {salvandoTempEdit ? 'Salvando...' : 'Salvar'}
              </Botao>
              <Botao onClick={() => setModalEditarTemp(null)} disabled={salvandoTempEdit}>Cancelar</Botao>
          </>}>
              <div><strong>{modalEditarTemp.titulo}</strong></div>
              <div>
                <div className="acn-crm-termo">
                  {tempEditSel && (
                    <div className="acn-crm-termo-ponto" data-temp={tempEditSel} />
                  )}
                </div>
                <div className="acn-crm-temp-opcoes" role="group" aria-label="Temperatura do lead">
                  {([
                    { v:'frio',   label:'Frio' },
                    { v:'morno',  label:'Morno' },
                    { v:'quente', label:'Quente' },
                  ] as const).map(t => (
                    <Botao key={t.v} onClick={() => setTempEditSel(t.v)} data-temp={t.v} aria-pressed={tempEditSel===t.v}
                      className={'acn-crm-temp-opc' + (tempEditSel===t.v ? ' on' : '')}>
                      {t.label}
                    </Botao>
                  ))}
                </div>
              </div>
        </JanelaVn>
      )}

      {/* ══════ AVISO — BLOQUEIO DO ESTÁGIO FATURADO ══════ */}
      {avisoFaturadoBloq && (
        <JanelaVn nome="Ainda não pode ir para Faturado" tamanho="pequena" className="acn-jop-form acn-crm-fatbloq" classeFundo="acn-crm-fundo-vn acn-crm-ov-fat" onFechar={() => setAvisoFaturadoBloq(null)}
          titulo="Ainda não pode ir para Faturado"
          rodape={<>
              <Botao onClick={() => setAvisoFaturadoBloq(null)}>Entendido</Botao>
          </>}>
              <div><strong>{avisoFaturadoBloq.op.titulo}</strong></div>
              {avisoFaturadoBloq.semOpl ? (
                <div className="acn-ajuda">
                  Nenhuma OP está vinculada a esta oportunidade ainda. Lance a OP (botão "Lançar OP") antes de faturar e entregar.
                </div>
              ) : (
                <div className="acn-ajuda">
                  Esta ainda tem OP(s) sem confirmação de faturamento/entrega:
                  <ul className="acn-crm-fatbloq-lista">
                    {avisoFaturadoBloq.pendentes.map((o) => (
                      <li key={o.opl}>{o.opl} — <em>{o.status_geral || 'sem status'}</em></li>
                    ))}
                  </ul>
                  <div className="acn-crm-fatbloq-nota">Confirme a entrega na aba Fiscal (tabela "Já Faturados") antes de mover para Faturado.</div>
                </div>
              )}
        </JanelaVn>
      )}

      {/* ══════ MODAL MOTIVO PERDA ══════ */}
      {modalMotivo && (
        <JanelaVn nome="Registrar como Não Vencida/Perdida" tamanho="pequena" className="acn-jop-form acn-crm-motivo" classeFundo="acn-crm-fundo-vn acn-crm-ov-motivo" onFechar={() => setModalMotivo(null)}
          titulo="Registrar como Não Vencida/Perdida"
          rodape={<>
              <Botao variante="perigo" onClick={confirmarPerda}>Confirmar Perda</Botao>
              <Botao onClick={() => setModalMotivo(null)}>Cancelar</Botao>
          </>}>
              <div>
                Por que perdemos <strong>"{modalMotivo.op.titulo}"</strong>?
              </div>
              <CamposDoMotivo id="crm-motivo-perda" valor={motivoTexto} onChange={setMotivoTexto} autoFocus />
              {saidaDoCard.aviso}
        </JanelaVn>
      )}

      {/* ══════ MODAL DESISTÊNCIA ══════ */}
      {modalDesist && (
        <JanelaVn nome="Registrar Desistência" tamanho="pequena" className="acn-jop-form acn-crm-motivo" classeFundo="acn-crm-fundo-vn acn-crm-ov-motivo" onFechar={() => setModalDesist(null)}
          titulo="Registrar Desistência"
          rodape={<>
              <Botao variante="perigo" onClick={confirmarDesistencia}>Confirmar Desistência</Botao>
              <Botao onClick={() => setModalDesist(null)}>Cancelar</Botao>
          </>}>
              <div>
                Motivo da desistência em <strong>"{modalDesist.op.titulo}"</strong>:
              </div>
              <CamposDoMotivo id="crm-motivo-desist" valor={desistTexto} onChange={setDesistTexto} autoFocus />
              {saidaDoCard.aviso}
        </JanelaVn>
      )}

      {/* ══════ MODAL SOLICITAR ANÁLISE ══════ */}
      {modalSolicitarAnalise && (
        <ModalSolicitarAnalise
          origem="crm"
          origemId={modalSolicitarAnalise.id}
          origemTitulo={modalSolicitarAnalise.titulo}
          origemNumero={modalSolicitarAnalise.numero_edital || null}
          currentUser={currentUser}
          onClose={() => setModalSolicitarAnalise(null)}
          onSaved={() => setModalSolicitarAnalise(null)}
        />
      )}

      {/* ══════ MODAL ANDAMENTO ══════ */}
      {modalAndamento && (
        <JanelaVn nome="Andamento da Negociação" tamanho="media" className="acn-jop-form acn-crm-and" classeFundo="acn-crm-fundo-vn acn-crm-ov-and" onFechar={() => { setModalAndamento(null); setEdicaoDoQuadro(null); }}
          titulo="Andamento da Negociação" sub={modalAndamento.titulo}>
              {/* Nova observação */}
              <div className="acn-quadro acn-crm-and-nova">
                <div className="acn-quadro-titulo acn-crm-tit-ic"><Icone path={mdiPencilOutline} size={14} />Nova atualização</div>
                <RichTextInput
                  mencoes
                  value={novoAndamento}
                  onChange={(v: string) => setNovoAndamento(v)}
                  placeholder="Descreva o andamento da negociação... @Nome pra mencionar, selecione um trecho pra formatar"
                  minHeight={54}
                  className="acn-crm-andamento-rti" />
                <Botao variante="primario" pequeno icone={mdiPlus} onClick={salvarAndamentoCrm} disabled={salvandoAndamento||!novoAndamento.trim()}>
                  {salvandoAndamento ? 'Salvando...' : 'Registrar'}
                </Botao>
              </div>
              {/* Histórico */}
              {erroAndamentoModal && <Faixa tom="erro" acao={<Botao pequeno onClick={() => lerAndamentoCrm(modalAndamento.id)}>Tentar de novo</Botao>}>Não foi possível ler o andamento ({erroAndamentoModal}). Isso não quer dizer que não haja atualização.</Faixa>}
              <div className="acn-crm-and-lista">
                {andamentoHistorico.length === 0 && !erroAndamentoModal && (
                  <div className="acn-empty acn-crm-vazio">Nenhuma atualização registrada ainda.</div>
                )}
                {andamentoHistorico.map((h,i)=>(
                  <div key={h.id||i} className="acn-crm-and-item">
                    {edicaoDoQuadro?.id === h.id ? (
                      <EdicaoDeAtualizacao rico texto={edicaoDoQuadro.texto} onChange={(texto: string) => setEdicaoDoQuadro({ id: h.id, texto })}
                        onSalvar={salvarEdicaoDoQuadro} onCancelar={() => setEdicaoDoQuadro(null)} />
                    ) : (<>
                      {pareceHtmlFormatado(h.texto!)
                        ? <div className="acn-crm-and-txt" dangerouslySetInnerHTML={{ __html: htmlSeguro(h.texto!) }} />   /* 26/11/2026 (pacote de segurança S5): o andamento era mostrado sem limpeza */
                        : <div className="acn-crm-and-txt"><Linkify text={h.texto!} /></div>}
                      <div className="acn-ajuda acn-crm-and-meta">
                        <span><Icone path={mdiAccountOutline} size={12} />{h.usuario_nome||'—'}</span>
                        <span><Icone path={mdiClockOutline} size={12} />{h.criado_em ? new Date(h.criado_em).toLocaleString('pt-BR') : '—'}</span>
                        <MarcaAtualizacaoEditada editadoEm={h.editado_em} editadoPor={h.editado_por} />
                        {podeEditarAtualizacao(currentUser, h.usuario_nome) && (
                          <Botao variante="discreto" pequeno icone={mdiPencilOutline} title="Editar esta atualização" aria-label="Editar esta atualização"
                            onClick={() => setEdicaoDoQuadro({ id: h.id, texto: h.texto || '' })} />
                        )}
                      </div>
                    </>)}
                  </div>
                ))}
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL CONVERTER VENDA DIRETA → LICITAÇÃO/ATA ══════ */}
      {modalConverterLicit && (
        <JanelaVn nome="Converter para Licitação / Adesão a ATA" tamanho="pequena" className="acn-jop-form acn-crm-conv" classeFundo="acn-crm-fundo-vn acn-crm-ov-conv" onFechar={() => setModalConverterLicit(null)}
          titulo="Converter para Licitação / Adesão a ATA"
          rodape={<>
 
              <Botao onClick={() => setModalConverterLicit(null)}>Cancelar</Botao>
         </>}>
              <div className="acn-quadro tom-info">
                <strong>{modalConverterLicit.titulo}</strong>
                {modalConverterLicit.orgao && <div className="acn-ajuda">{modalConverterLicit.orgao}</div>}
              </div>
              <div>
                Escolha o tipo de processo licitatório:
              </div>
              <div className="acn-crm-conv-opcoes">
                <Botao variante="primario" icone={mdiBankOutline} className="acn-crm-conv-btn" disabled={salvando} onClick={() => converterParaLicitacao('licitacao')}>
                  <span className="acn-crm-conv-txt">
                    Processo Licitatório<br/>
                    <span className="acn-crm-conv-sub">Cria nova licitação com status "Aberta"</span>
                  </span>
                </Botao>
                <Botao icone={mdiFileDocumentOutline} className="acn-crm-conv-btn" disabled={salvando} onClick={() => converterParaLicitacao('ata')}>
                  <span className="acn-crm-conv-txt">
                    Adesão a ATA<br/>
                    <span className="acn-crm-conv-sub">Cria registro de Adesão a Ata de Registro de Preços</span>
                  </span>
                </Botao>
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL VINCULAR A PROCESSO LICITATÓRIO ══════ */}
      {modalVincularLicit && (
        <JanelaVn nome="Vincular a Processo Licitatório" tamanho="pequena" className="acn-jop-form acn-crm-vinc" classeFundo="acn-crm-fundo-vn acn-crm-ov-vinc" onFechar={() => setModalVincularLicit(null)}
          titulo="Vincular a Processo Licitatório"
          rodape={<>
              <Botao onClick={() => setModalVincularLicit(null)}>Fechar</Botao>
          </>}>
              <div className="acn-quadro tom-info">
                <div><strong>{modalVincularLicit.titulo}</strong> {modalVincularLicit.numero_pv && <span className="acn-txt-info">· PV {modalVincularLicit.numero_pv}</span>}</div>
              </div>

              {modalVincularLicit.licitacao_processo_id && (
                <div className="acn-quadro tom-ok acn-crm-vinc-ja">
                  <span className="acn-txt-ok"><Icone path={mdiCheck} size={14} /> Já vinculado a um processo</span>
                  <Botao pequeno variante="perigo" onClick={() => ligarProcesso(null)}>
                    Desvincular
                  </Botao>
                </div>
              )}

              <input className="acn-input"
                placeholder="Buscar por número, nome do projeto ou órgão..." aria-label="Buscar o processo por número, nome do projeto ou órgão"
                value={buscaVincularLicit}
                onChange={async e => {
                  const v = e.target.value;
                  setBuscaVincularLicit(v);
                  if (v.trim().length < 2) { setResultVincularLicit([]); return; }
                  const { data, error } = await supabase.from('licitacoes')
                    .select('id,numero,nome_projeto,orgao,status')
                    .or(`numero.ilike.%${v}%,nome_projeto.ilike.%${v}%,orgao.ilike.%${v}%`)
                    .limit(20);
                  if (error) { setErroVincular(explicarErroDoBanco(error)); setResultVincularLicit([]); return; }   // 7.62: lia como "Nenhum processo encontrado"
                  setErroVincular('');
                  setResultVincularLicit(data || []);
                }}
                autoFocus
              />

              <div className="acn-crm-vinc-lista">
                {resultVincularLicit.map(lic => (
                  <div key={lic.id} {...comoBotao(() => ligarProcesso(lic.id))} className="acn-crm-vinc-item">
                    <div className="acn-forte">{lic.numero} — {lic.nome_projeto}</div>
                    <div className="acn-ajuda">{lic.orgao} · {lic.status}</div>
                  </div>
                ))}
                {erroVincular && <Faixa tom="erro">Não foi possível buscar os processos ({erroVincular}). Isso não quer dizer que não exista nenhum.</Faixa>}
                {buscaVincularLicit.trim().length >= 2 && resultVincularLicit.length === 0 && !erroVincular && (
                  <div className="acn-empty acn-crm-vazio">Nenhum processo encontrado</div>
                )}
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL CONVERTER OP/OS ══════ */}
      {modalConverter && (
        <JanelaVn nome="Negócio Ganho — Lançar no Sistema" tamanho="pequena" className="acn-jop-form acn-crm-os" classeFundo="acn-crm-fundo-vn acn-crm-ov-os" onFechar={() => setModalConverter(null)}
          titulo="Negócio Ganho — Lançar no Sistema"
          rodape={<>
              <Botao variante="primario" icone={mdiWrenchOutline} onClick={converterGanho} disabled={salvando}>
                {salvando ? 'Criando...' : 'Criar OS'}
              </Botao>
              <Botao onClick={() => setModalConverter(null)}>Cancelar</Botao>
          </>}>
              <div className="acn-quadro tom-ok">
                <div className="acn-quadro-titulo">Oportunidade</div>
                <div className="acn-forte">{modalConverter.titulo}</div>
                {modalConverter.orgao && <div className="acn-ajuda">{modalConverter.orgao}</div>}
                <div className="acn-txt-ok">{fmtMoeda(modalConverter.valor_registrado)}</div>
              </div>

              <div className="acn-ajuda">
                Número da OS será gerado automaticamente.
              </div>
        </JanelaVn>
      )}

      {/* ══════ MODAL VENDA / ADESÃO ══════ */}
      {modalVenda && (
        <JanelaVn nome="Venda / Adesão" tamanho="media" className="acn-jop-form acn-crm-venda" classeFundo="acn-crm-fundo-vn acn-crm-ov-venda" onFechar={() => setModalVenda(null)}
          titulo={<>{modalVenda.venda ? 'Editar Venda' : 'Registrar Venda / Adesão'}</>}
          rodape={<>
              <Botao variante="primario" onClick={salvarVenda} disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar Venda Filha'}
              </Botao>
              <Botao onClick={() => setModalVenda(null)}>Cancelar</Botao>
          </>}>
              {modalVenda.op && (
                <div className="acn-quadro tom-ok acn-crm-venda-op">
                  <strong>{modalVenda.op.titulo}</strong>
                  {modalVenda.op.tipo_licitacao === 'ata' && <Selo familia="marca" ponto={false}>Ata</Selo>}
                </div>
              )}

              {/* Número da OP vinculada — formato XXXX.XXXX */}
              <div>
                <label className="acn-label">Nº da OP Vinculada (formato XXXX.XXXX)</label>
                <input className="acn-input" value={formVenda.numero_op||''} placeholder="Ex: 2024.0001"
                  maxLength={9}
                  onChange={e => setFormVenda((f) => ({...f, numero_op: mascaraOp(e.target.value)}))}
                />
                <div className="acn-ajuda">Formato XXXX.XXXX — identifica a OP de produção desta venda filha</div>
              </div>

              {([
                { label:'Órgão Aderente / Comprador *', key:'orgao_aderente', placeholder:'Ex: Corpo de Bombeiros / João Silva LTDA' },
                { label:'Descrição do Item / Serviço', key:'descricao', placeholder:'Ex: 50x Rádio DMR Motorola DP4801e' },
                { label:'Quantidade', key:'quantidade', placeholder:'50' },
                { label:'Valor Unitário (R$)', key:'valor_unitario', placeholder:'6400' },
                { label:'Valor Total (R$) *', key:'valor_total', placeholder:'320000' },
              ] as CampoDeTexto[]).map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="acn-label">{label}</label>
                  {key.startsWith('valor_')
                    ? <CampoMoeda className="acn-input" value={formVenda[key]||''} placeholder={placeholder} onChange={reais => setFormVenda((f) => ({...f,[key]:reais}))} />
                    : <input className="acn-input" value={formVenda[key]||''} placeholder={placeholder}
                        onChange={e => setFormVenda((f) => ({...f,[key]:e.target.value}))} />}
                </div>
              ))}

              <div>
                <label className="acn-label">Status Faturamento</label>
                <select className="acn-input" value={formVenda.status_faturamento} onChange={e => setFormVenda((f) => ({...f, status_faturamento: e.target.value}))}>
                  <option value="pendente">Pendente</option>
                  <option value="faturado">Faturado</option>
                  <option value="cancelado">Cancelado</option>
                </select>
              </div>

              {formVenda.status_faturamento === 'faturado' && (
                <>
                  <div>
                    <label className="acn-label">Número da NF</label>
                    <input className="acn-input" value={formVenda.numero_nf||''} placeholder="Ex: 004821"
                      onChange={e => setFormVenda((f) => ({...f, numero_nf:e.target.value}))}
                    />
                  </div>
                  <div>
                    <label className="acn-label">Data do Faturamento</label>
                    <input className="acn-input" type="date" value={formVenda.data_faturamento||''}
                      onChange={e => setFormVenda((f) => ({...f, data_faturamento:e.target.value}))}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="acn-label">Operador Responsável (Vendedor)</label>
                <ColaboradorSelect departamentos={DEPTOS.comercial}
                  value={formVenda.operador_nome||''}
                  onChange={v => setFormVenda((f) => ({...f, operador_nome:v}))}
                  placeholder="Selecione o operador"
                />
              </div>

              <div>
                <label className="acn-label">Observações</label>
                <MencaoTextarea value={formVenda.observacoes||''} rows={2}
                  placeholder="Notas adicionais sobre esta venda / adesão... @Nome para mencionar"
                  onChange={v => setFormVenda((f) => ({...f, observacoes:v}))} />
              </div>
        </JanelaVn>
      )}

      {/* ── Modal Compras ─────────────────────────────────────────── */}
      {modalCompras && (
        <ModalSolicitarCompra currentUser={currentUser}
          titulo={`Solicitar compra — ${modalCompras.titulo || '(sem título)'}`}
          valorInicial={{
            titulo: modalCompras._oplText ? `Compra para a OP ${modalCompras._oplText}` : (modalCompras.titulo || ''),
            // saindo de uma OP da lista, a compra já nasce ligada a ela (aparece como "Demanda de OP")
            vinculo: modalCompras._oplId ? { tipo: 'op', id: String(modalCompras._oplId), descricao: modalCompras._oplDescricao } : null,
          }}
          origemSetor={currentUser?.perfil || 'Comercial'}
          oportunidadeId={modalCompras.id || null}
          // número da OP (lista de OPs em aberto) ou do edital (card de licitação): o que o pedido sempre guardou em "opl"
          opl={modalCompras._oplText || modalCompras.numero_edital || null}
          unidadesDoLote={modalCompras._unidadesDoLote || 0}
          // 10/12/2026: a lista de OPs não traz os itens vendidos; a janela os lê pelos ids quando a pessoa pede "Sugerir pelo que foi vendido"
          opsDoVendido={modalCompras._opsDoVendido || []}
          contexto={[`Pedido de Compra — CRM: ${modalCompras.titulo || '—'}`, modalCompras.orgao ? `Órgão: ${modalCompras.orgao}` : ''].filter(Boolean).join('\n')}
          onClose={() => setModalCompras(null)} onCriada={aoCriarCompraCrm} />
      )}
      {/* ══════ MODAL ABRIR — split-screen ══════ */}
      {modalAbrir && abrirMinimized && (
        // 12e42 (09/10/2026): só a aparência — a barra no molde da das Licitações; restaurar e fechar fazem o mesmo de antes
        <div className="acn-crm-ab-min acn-vn">
          <div className="acn-crm-ab-min-txt">
            <Icone path={modalAbrir.funil === 'licitacao' ? mdiGavel : mdiBriefcaseOutline} size={16} />
            <span>{modalAbrir.titulo}</span>
          </div>
          <div className="acn-crm-ab-min-acoes">
            <Botao pequeno variante="primario" icone={mdiChevronUp} onClick={() => restaurarCard(modalAbrir.id)}>Restaurar</Botao>
            <Botao pequeno variante="discreto" icone={mdiClose} title="Fechar" aria-label="Fechar" onClick={pedirParaFechar} />
          </div>
        </div>
      )}
      {oplDoCardAberta && (
        // acima do card aberto (zIndex 1100) — o modal da OP sozinho fica em 1000
        <div className="acn-crm-opl-sobre">
          <OplDetalheModal opl={oplDoCardAberta} onClose={() => { setOplDoCardAberta(null); if (abaInterna === 'opls' && !modalAbrir) fetchOplsEmAberto(); else load(true); }} currentUser={currentUser} />
        </div>
      )}
      {/* Onda 8.1: a janela do card mora em CrmJanelaDoCard.tsx (o estado dela continua aqui) */}
      {modalAbrir && montarJanelaDoCard({
        currentUser, formOpFromOp, abrirAndamentoHist, abrirContainerRef, abrirDocs, abrirDragStartW, abrirDragStartX, abrirEstreita, abrirIsDragging, abrirLeftWidth,
        abrirModoSplit, abrirMinimized, abrirNotaImgRef, abrirNotaRef, abrirNotaSalvaRef, abrirNotaSalvando, abrirNovoText, abrirSalvandoDoc, abrirTabDir, abrirUploadDesc, abrirUploadFile, abrirUploadRef,
        anotarMovimento, avisarParticipantesDoCard, camposNaoLidos, carregarNotaLivre, editandoAndId, editandoAndTexto, erroAbrir, erroNota, estagiosFunil,
        fecharModalAbrir, fetchAbrirTabContent, formacaoMontadaId, formOp, getEst, inteiroOuNull, lancarOpDoCard, limpar, load, modalAbrir, naoLidos, oplsDoCard, ops,
        passarPelasPortas, pedirParaFechar, salvando: salvandoCard, salvarEdicaoAndCrm, setAbrirIsDragging, setAbrirMinimized, setAbrirModoSplit, setAbrirNotaSalvando, setAbrirNovoText,
        setAbrirSalvandoDoc, setAbrirTabDir, setAbrirUploadDesc, setAbrirUploadFile, setEditandoAndId, setEditandoAndTexto, setFormOp, setModalAbrir, setModalEditarTemp,
        setModalSolicitarAnalise, setOplDoCardAberta, setOps, setSalvando: setSalvandoCard, setTempEditSel, umaVez,
      })}

    {/* ── Modal Editar OPL (aba OPLs em Aberto) ── */}

    {/* ── Modal Lançamento em Lote (chassi/placa/CNPJ por unidade desmembrada) ── */}
    {/* 12e42 (09/10/2026): só a aparência — janela no molde do guia (acn-modal-cadastro). Os campos, o "colar do Excel", o veículo do lote e a gravação são os de antes. */}
    {modalLote && (
      <JanelaVn nome="Lançar chassi, placa e CNPJ do lote" tamanho="media" className="acn-jop-form acn-crm-lote" classeFundo="acn-crm-fundo-vn acn-crm-ov-lote" onFechar={() => setModalLote(null)}
        titulo={<>Lançar Chassi/Placa/CNPJ — Lote {baseOplDe(modalLote[0]?.opl)}</>}
        rodape={<>
            <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarLote} disabled={loteSalvando}>
              {loteSalvando ? 'Salvando...' : `Salvar ${modalLote.length} Unidades`}
            </Botao>
            <Botao onClick={() => setModalLote(null)}>Cancelar</Botao>
        </>}>
            <div className="acn-ajuda">
              {modalLote.length} unidades. Cada veículo pode ter seu próprio CNPJ de faturamento, diferente do cliente.
              {modalLoteFora > 0 && <> As {modalLoteFora} unidade(s) de envio deste lote ficam de fora: não têm chassi nem placa.</>}
            </div>

            <div className="acn-quadro tom-info acn-crm-lote-quadro">
              <div className="acn-quadro-titulo acn-crm-lote-tit"><Icone path={mdiCar} size={14} />Veículo de todas as unidades</div>
              <VeiculoDaOp veiculoId={veiculoComumDoLote()} currentUser={currentUser} onChange={aplicarVeiculoNoLote} />
              <div className="acn-ajuda">
                {veiculoComumDoLote()
                  ? `Vale para as ${modalLote.length} unidades e preenche o Modelo. Chassi e placa abaixo são por unidade e podem ficar vazios (carro 0 km).`
                  : 'As unidades estão com veículos diferentes (ou sem veículo): escolher aqui aplica o mesmo a todas.'}
              </div>
            </div>

            <div className="acn-quadro acn-crm-lote-quadro">
              <div className="acn-quadro-titulo">Colar do Excel (Ctrl+C na planilha, Ctrl+V aqui)</div>
              <div className="acn-ajuda">
                Só chassi (uma coluna) → distribui em ordem entre as unidades ainda sem chassi e sem placa (0KM sem vínculo).
                Placa + Chassi (duas colunas, em qualquer ordem) → casa cada linha com a unidade que já tem aquela placa cadastrada,
                não importa a ordem.
              </div>
              <textarea className="acn-input acn-crm-lote-cola" rows={3} placeholder={'Ex. só chassi:\n9BW...\n9BW...\n\nEx. placa + chassi:\nABC1D23\t9BW...\nDEF4G56\t9BW...'}
                value={loteColar} onChange={e=>setLoteColar(e.target.value)} />
              <Botao pequeno icone={mdiArrowDown} onClick={aplicarColaChassis}>Aplicar às unidades abaixo</Botao>
            </div>

            <div className="acn-crm-lote-lista">
              {modalLote.map(o => (
                <div key={o.id} className="acn-quadro acn-crm-lote-unidade">
                  <div className="acn-crm-lote-uni-tit">
                    {o.opl}
                    <span className="acn-fraco"> · {loteForm[o.id]?.modelo || 'sem modelo'}</span>
                  </div>
                  <div className="acn-crm-lote-grade">
                    <div>
                      <div className="acn-label">Chassi</div>
                      <input className="acn-input" value={loteForm[o.id]?.chassi||''} onChange={e=>setLoteCampo(o.id,'chassi',e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-label">Placa</div>
                      <input className="acn-input" value={loteForm[o.id]?.placa||''} onChange={e=>setLoteCampo(o.id,'placa',e.target.value)} />
                    </div>
                  </div>
                  <div className="acn-crm-lote-grade faturamento">
                    <div>
                      <div className="acn-label">CNPJ Faturamento</div>
                      <input className="acn-input" placeholder="Pode ser diferente do cliente"
                        value={loteForm[o.id]?.cnpj_faturamento||''} onChange={e=>setLoteCampo(o.id,'cnpj_faturamento',e.target.value)} />
                    </div>
                    <div>
                      <div className="acn-label">Razão Social Faturamento</div>
                      <input className="acn-input"
                        value={loteForm[o.id]?.razao_social_faturamento||''} onChange={e=>setLoteCampo(o.id,'razao_social_faturamento',e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
      </JanelaVn>
    )}

    {/* ── Modal de edição da OP (substituiu a edição dentro da linha) ── */}
    {oplEditando && (
      <ModalOplComercial
        opl={oplEditando}
        form={oplFormEdit}
        onCampo={(campo: string, valor: unknown) => setOplFormEdit((f) => ({ ...f, [campo]: valor }))}
        currentUser={currentUser}
        centrosCusto={centrosCusto}
        tiposProjeto={TIPOS_PROJETO_OPL}
        salvando={oplSalvando}
        onSalvar={() => salvarOplEdit(false)}
        onSalvarEReenviar={() => salvarOplEdit(true)}
        onCancelar={() => setOplEditando(null)}
        onAlterarNumero={podeAlterarNumeroOplPv(currentUser) ? async () => {
          const novo = await renomearOpl(oplEditando, currentUser);
          if (!novo) return;
          setOplEditando((ed) => ed ? { ...ed, opl: novo } : ed);
          fetchOplsEmAberto();
        } : null}
      />
    )}

    {/* Perguntas sobre o carro da OP (03/12/2026): aberta pelo botão "RESPONDER PERGUNTAS" da lista */}
    {oplPerguntas && (
      <RespostasEmLote ops={[oplPerguntas]} currentUser={currentUser} aceitaSemVeiculo={podeResponderSemVeiculo(oplPerguntas.tipo_projeto)}
        onClose={() => setOplPerguntas(null)} onSalvo={() => { esquecerSinaisDaEstrutura(); setVersaoSinais(v => v + 1); fetchOplsEmAberto(); window.dispatchEvent(new Event(EVENTO_RESPOSTAS_SALVAS)); }} />
    )}

    {/* ── Modal Acompanhamentos/Notas OPL ── */}
    {oplAcomp && (
      <OplAcompModal
        // 22/10/2026: a nota do CRM passa a ser guardada como as do PCP, Produção e Almoxarifado (tipo "op" + número da OP); as antigas (tipo "opl" + id) continuam sendo lidas
        referenciaId={oplAcomp.opl}
        outrasChaves={[{ tipo: 'opl', id: String(oplAcomp.id) }]}
        referenciaDesc={`OP ${oplAcomp.opl} — ${oplAcomp.cliente_nome||''}`}
        referenciaType="op"
        setor="Comercial/CRM"
        currentUser={currentUser}
        onClose={() => setOplAcomp(null)}
      />
    )}

    {/* ── Modal Nova OP / OS ── */}
    {modalNovaOpOs && (
      <NovaOpOsModal
        isOpen={true}
        onClose={() => { const m = modalNovaOpOs; setModalNovaOpOs(null); if (m.aoGanhar && m.crmCard) avisarSeFicouSemOp(m.crmCard); }}
        currentUser={currentUser}
        crmCard={modalNovaOpOs.crmCard}
        padroes={modalNovaOpOs.crmCard?.setor_venda === 'telecom' ? PADROES_DA_OP_TELECOM : undefined}
        onSaved={() => { setModalNovaOpOs(null); load(true); if (abaInterna === 'opls') fetchOplsEmAberto(); }}
      />
    )}

    </>
  );
}
