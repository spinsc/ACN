import { bancoSac as supabase } from './banco';
import { gravarOSSeNaEtapa } from './GravarSeNaEtapa';
import { registrarFalhaDeEnvio, motivoDoUltimoEnvio } from './ErroDeArquivo';
import { confirmarRemocao } from './Feedback';
import { EXT_PLANILHAS, nomeSeguroDeArquivo } from './FormatosArquivo';
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { ClienteAutocomplete, clienteToForm, salvarClienteAuto } from './ClienteUtils';
import MencaoTextarea, { salvarMencoes } from './MencaoTextarea';
import OplAcompModal from './OplAcompModal';
import { combinaBusca } from './SearchUtils';
import Linkify from './Linkify';
import { ColaboradorSelect } from './ColaboradorSelect';
import AgendaWidget from './AgendaWidget';
import GarantiaTab, { gravarGarantia } from './GarantiaTab';
import { registrarOsGerada } from './GarantiaModelo';
import EnviarOsAoFiscalModal from './EnviarOsAoFiscalModal';
import { podeConcluirPeloSac, estaComOLaboratorio, quemTemQueAgir, diasNaEtapa, osParada, podeCancelarOS, motivoQueNaoCancela, demandasAbertasDaOS, recadoDoCancelamento, camposDoCancelamento,
  resumoDoQueEstaComQuem, STATUS_OS_CANCELADA, PRAZO_OS_PARADA_DIAS, OPCOES_OS_PARADA_DIAS, QUEM_AGE, progressoDaOS, LEGENDAS_DE_FLUXO, COLUNAS_DO_QUADRO, colunaDoQuadro,
  movimentosDaOS, movimentosParaAColuna, porQueNaoVaiParaAColuna, movimentoPedeDados, patchDoMovimento, recadoDoMovimento, demandaDeExecucaoDaOsDoCrm, quemExecutaValido } from './SacFluxo';
import { EscolherMovimentoModal, DadosDoMovimentoModal } from './MoverOsModal';
import RegistrarAtendimentoModal from './RegistrarAtendimentoModal';
import PassagemEmLoteModal from './PassagemEmLoteModal';
import { passagensEmLote, patchDaPassagem, faltaNaNovaOS } from './SacFluxo';
import { podeRegistrarAtendimentoRealizado, motivoQueNaoRegistraAtendimento, patchDoRegistroDoAtendimento, recadoDoRegistro } from './SacFluxo';
import { PRAZO_CHAMADO_NFC_DIAS, diasDoChamado, chamadoEsquecido, formularioDoChamadoNfc, textoDoFechamentoDoChamado, osSemCobranca, STATUS_AGUARDANDO_NOTA, statusInicialDaOS, podeGerarOsDaGarantia, formularioDaOsDeGarantia, faltaFichaDaGarantia, rotuloDaFicha, cotacaoSemSentido, ROTULOS_COBRANCA, QUEM_EXECUTA_TERCEIRO } from './SacFluxo';
import { logChange, useUnreadMap } from './AuditSystem';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { erroDeTelefone, telefoneParaMostrar } from './Telefone';
import { gerarPdfDaOS } from './SacImpressaoOS';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { LinkDeArquivo, ImagemPrivada, GrupoDeArquivos } from './ArquivoPrivadoTela';   // 26/11/2026 (plano do bucket privado, B2)
import { formularioDaCopiaDaOs, MAX_COPIAS_OS, LEVA_DA_OS, NAO_LEVA_DA_OS } from './CopiarOpOs';
import { Abas, Botao, Selo, Chips, MenuAcoes, Faixa, hojeISO, type Familia } from './Interface';
import { mdiFormatListBulleted, mdiViewColumnOutline, mdiChevronUp, mdiChevronDown, mdiClipboardPlusOutline, mdiAccountWrenchOutline } from '@mdi/js';
import Icone from './Icone';
import SacResumoOS from './SacResumoOS';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { useRegistroNoEndereco, lerPorCodigo, consumirDicaDeAbertura } from './RegistroNoEndereco';   // 26/11/2026 (Fase 3 do plano de endereços): a OS aberta tem endereço próprio
import { aoMudarEndereco, enderecoAtual, irParaEndereco } from './EnderecoDoNavegador';   // 26/11/2026 (Fase 6): a ficha da Garantia tem endereço; a aba Garantia abre sozinha quando o endereço pede uma ficha
import { montarEnderecoDaAba, montarEnderecoDoRegistroDaTela, registroDaTelaNoEndereco } from './Rotas';
import { AbasVn, TelaVn } from './VisualNovo';
import { ModalComprasDaOS } from './ComprasLigadas';
import { semAcessoAoSac } from './utils/permissoes';
// Serviços de terceiros (T2, 23/11/2026): a janela de pedir o serviço, ligada a esta OS (importação preguiçosa que não divide o pacote: ver o comentário do AcnTabShared)
const SolicitarServicoDeTerceiro = lazy(() => import('./TerceirosSolicitar').then(m => ({ default: m.SolicitarServicoDeTerceiro })));
import { SelectVeiculo } from './VeiculoCadastro';
import { CampoMoeda } from './CampoMoeda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { DemandaSetorial, DemandaSetorialNova, ChamadoNfcUpdate, DadosDoPasso } from './SacTipos';
import type { OrdemSac, ChamadoNfc, EquipamentoSac, CategoriaSac, TipoServicoSac, FichaGarantia, OportunidadeBasica, EquipForm, ItemSac } from './SacTipos';
import type { Movimento, PassagemEmLote, ColunaDoQuadro } from './SacFluxo';
import { mdiContentCopy, mdiShieldCheckOutline, mdiClipboardTextOutline, mdiCellphoneNfc, mdiCogOutline, mdiRefresh, mdiPhoneOutline, mdiDomain, mdiPlay, mdiCheck, mdiNoteEditOutline, mdiClose, mdiContentSaveOutline, mdiPlus, mdiPencilOutline, mdiCarOutline, mdiRadioHandheld, mdiShapeOutline, mdiClipboardListOutline,
  mdiMessageTextOutline, mdiSendOutline, mdiEyeOutline, mdiTruckDeliveryOutline, mdiAccountEditOutline, mdiPaperclip, mdiClipboardCheckOutline, mdiAlertOutline, mdiAccessPoint, mdiMapMarkerOutline, mdiMenuUp, mdiMenuDown, mdiCurrencyUsd, mdiTimerOutline, mdiWrenchOutline, mdiArrowRight, mdiPrinterOutline, mdiBankOutline, mdiBriefcaseOutline, mdiLinkVariant, mdiUpload, mdiFileDocumentOutline, mdiCloseCircleOutline, mdiCheckCircleOutline, mdiCartOutline, mdiCalendarClock } from '@mdi/js';

// Fallback enquanto categorias não carregam do banco
const TIPOS_PROJETO_FALLBACK = [
  'Transformacao Veicular Ostensiva','Transformacao Veicular Administrativa',
  'Instalacao Equipamento','Manutencao Preventiva','Manutencao Corretiva',
  'Calibracao','Reforma','Projeto Especial','Servico Externo',
];

const STATUS_COR: Record<string, string> = {
  // Fluxo LAB (OS padrão)
  'Diagnóstico':                   '#0891b2',
  'Aberta':                        '#3b82f6',
  'Orçamento Pronto':              '#7c3aed',
  'Orç. Enviado':                  '#f59e0b',
  'Aprovado':                      '#0ea5e9',   // M5 (03/11/2026): era verde (#22c55e), como se a OS estivesse pronta; ainda falta a execução
  'Reprovado':                     '#ef4444',
  'Em Execução':                   '#8b5cf6',
  'Concluído':                     '#0d9488',
  'Entregue':                      '#166534',
  // Fluxo MANUTENÇÃO VEICULAR
  'Em Cotação':                    '#0891b2',
  'Aguardando Aprovação Cliente':  '#f59e0b',
  'Em Provisionamento':            '#7c3aed',
  'Aguardando Aceite SAC':         '#f59e0b',
  'Provisionada':                  '#0ea5e9',   // M5 (03/11/2026): idem; a data está marcada, mas o serviço não começou
  'Aguardando Início':             '#f59e0b',
  'Verificação e Orçamento':       '#8b5cf6',
  'Aguardando Envio Fiscal':       '#f59e0b',
  'Aguardando Emissão NF':         '#0891b2',
  'Faturada - Aguardando Entrega': '#166534',
  'Cancelada':                     '#6b7280',   // S4 (29/10/2026): cancelada pelo SAC, com motivo
};

// Etapa 12d3 (01/10/2026): na lista de OS a cor do status vem da FAMÍLIA do guia de interface (a mesma de todas as telas), não mais do hexadecimal acima — que segue valendo só para
// as opções do filtro e para o PDF da OS. Regra: pedindo ação ou resposta de alguém = atenção; em andamento no laboratório/produção = marca; já tratado = ok; recusado = erro.
const FAMILIA_STATUS_SAC: Record<string, Familia> = {
  'Diagnóstico': 'info', 'Aberta': 'info', 'Orçamento Pronto': 'marca', 'Orç. Enviado': 'atencao', 'Aprovado': 'info', 'Reprovado': 'erro',   // M5 (03/11/2026, escolha do usuário): Aprovado e Provisionada deixam de ser verdes (verde = terminou); viram azul de andamento
  'Em Execução': 'marca', 'Concluído': 'ok', 'Entregue': 'ok',
  'Em Cotação': 'info', 'Aguardando Aprovação Cliente': 'atencao', 'Em Provisionamento': 'marca', 'Aguardando Aceite SAC': 'atencao', 'Provisionada': 'info',
  'Aguardando Início': 'atencao', 'Verificação e Orçamento': 'marca',
  'Aguardando Envio Fiscal': 'atencao', 'Aguardando Emissão NF': 'info', 'Faturada - Aguardando Entrega': 'ok', 'Cancelada': 'neutro',
};

// Etapa 7.21 (01/10/2026, R16): prazo_orcamento e data_prevista_pos_aprovacao são do tipo DATE ("2026-09-30"). new Date("2026-09-30") é meia-noite de Londres, que no
// Brasil ainda é o dia anterior: a lista e o PDF mostravam essas datas um dia antes do real (9 das 19 OS reais têm prazo e todas apareciam um dia antes). Texto só com a data: o dia sai direto do texto.
// Data com hora (data_abertura, data_aprovacao, data_saida...) continua pelo fuso de quem usa. Mesmo erro já corrigido na Logística (7.10) e no RH (7.15).
const fmtDataSAC = (d: string | number | Date | null | undefined) => !d ? '—' : /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d).split('-').reverse().join('/') : new Date(d).toLocaleDateString('pt-BR');

// Detecta OS de manutenção veicular
const isVeicular = (tp: string) => {
  const t = (tp||'').toLowerCase().replace(/[çc]/g,'c').replace(/[ãa]/g,'a').replace(/[êe]/g,'e');
  return (t.includes('manutencao') || t.includes('garantia')) &&
         (t.includes('veicular') || t.includes('veiculo'));
};

// ─── Canvas de Assinatura ────────────────────────────────────────────────────
// um card do quadro: uma OS sozinha ou um lote de OS
type ItemDoQuadro = { tipo: 'os'; o: OrdemSac } | { tipo: 'lote'; id: string; oss: OrdemSac[] };
// o documento anexado à OS (a janela de anexar e a Nova OS guardam a mesma lista)
type ArquivoDaOS = { nome: string; url: string; tipo: string; enviado_em?: string; enviado_por?: string };
// o mesmo tratador serve ao mouse e ao toque (o toque traz `touches`, o mouse traz `clientX`)
type EventoDeDesenho = any; // any-ok: evento de mouse ou de toque
function SignCanvas({ onSave }: { onSave: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null!);
  const drawing = useRef(false);
  const [has, setHas] = useState(false);

  const xy = (e: EventoDeDesenho) => {
    const r = ref.current.getBoundingClientRect();
    // escala: no celular o canvas encolhe para caber na tela (no computador clientWidth = width, escala 1)
    const sx = ref.current.width / (ref.current.clientWidth || ref.current.width), sy = ref.current.height / (ref.current.clientHeight || ref.current.height);
    return e.touches
      ? { x: (e.touches[0].clientX - r.left) * sx, y: (e.touches[0].clientY - r.top) * sy }
      : { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  };
  const start = (e: EventoDeDesenho) => { e.preventDefault(); drawing.current = true; const {x,y}=xy(e); const c=ref.current.getContext('2d')!; c.beginPath(); c.moveTo(x,y); };
  const move  = (e: EventoDeDesenho) => { e.preventDefault(); if (!drawing.current) return; const {x,y}=xy(e); const c=ref.current.getContext('2d')!; c.lineTo(x,y); c.stroke(); setHas(true); };
  const end   = () => { drawing.current = false; };
  const clear = () => { ref.current.getContext('2d')!.clearRect(0,0,460,130); setHas(false); };

  useEffect(() => {
    const c = ref.current.getContext('2d')!;
    c.strokeStyle='#1e293b'; c.lineWidth=2; c.lineCap='round';
  }, []);

  return (
    <div className="acn-sac-assinar">
      <canvas ref={ref} width={460} height={120} className="acn-sac-canvas"
        onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
        onTouchStart={start} onTouchMove={move} onTouchEnd={end} />
      <div className="acn-sac-assinar-acoes">
        <Botao pequeno onClick={clear}>Limpar</Botao>
        <Botao pequeno variante="primario" onClick={()=>has&&onSave(ref.current.toDataURL())} disabled={!has}>Confirmar Assinatura</Botao>
      </div>
    </div>
  );
}

async function uploadFoto(file: File, pasta: string): Promise<string | null> {
  // 16/10/2026: só se trocava o espaço; nome com acento ou símbolo era recusado pelo armazenamento e a OS não abria sem dizer por quê
  const path = `sac/${pasta}/${Date.now()}_${nomeSeguroDeArquivo(file.name)}`;
  // bucket privado (plano do bucket privado, B2, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro: error } = await enviarArquivoPrivado(path, file, file.type || undefined);
  if (error || !valor) { registrarFalhaDeEnvio(error, file); return null; }
  return valor;
}

async function uploadAssinatura(dataUrl: string, pasta: string): Promise<string | null> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `sac/${pasta}/assinatura_${Date.now()}.png`;
  // 26/11/2026 (Etapa 17, onda 5b): a assinatura (nome e rubrica de quem aprovou ou recebeu) mora no bucket PRIVADO; as fotos seguem no público
  const { valor, erro } = await enviarArquivoPrivado(path, blob, 'image/png');
  if (erro || !valor) { registrarFalhaDeEnvio(erro); return null; }
  return valor;
}

async function gerarNumeroOS(): Promise<string> {
  // Usa função RPC atômica no Postgres — imune a race condition
  const { data: rpcData, error: rpcErr } = await supabase.rpc('proximo_numero_os');
  if (!rpcErr && rpcData) return rpcData as string;

  // Fallback (caso acn_fix_numero_os.sql ainda não tenha sido rodado)
  const ano = new Date().getFullYear();
  const { data } = await supabase
    .from('sac_ordens_servico')
    .select('numero_os')
    .like('numero_os', `OS-%-${ano}`);
  let max = 0;
  for (const row of (data || [])) {
    const match = row.numero_os?.match(/^OS-(\d+)\//);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > max) max = n;
    }
  }
  return `OS-${String(max + 1).padStart(4, '0')}/${ano}`;
}

// Empresa da OS (ACN ou DETECH), como o faturamento da OP. OS antigas não
// têm (null) e podem ser definidas clicando na etiqueta da lista.
const EMPRESAS_OS = ['ACN', 'DETECH'];
const COR_EMPRESA: Record<string, { bg: string; fg: string }> = {
  ACN:    { bg:'#0f766e', fg:'#fff' },
  DETECH: { bg:'#1d4ed8', fg:'#fff' },
};

const FORM_VAZIO = {
  empresa:'ACN',
  tipo_servico:'Orçamento', tipo_projeto:'', equipamento_nome:'',
  marca:'', modelo:'', numero_serie:'', quantidade:1,
  defeito_reclamado:'', observacoes:'',
  cliente_nome:'', empresa_orgao:'', endereco:'', cpf_cnpj:'', telefone:'', email:'',
  _cliente_id: null as string|null, _cliente_obj: null as Record<string, unknown> | null,
  prazo_orcamento:'', data_prevista_entrega:'', previsao_chegada_veiculo:'',
  acessorios: [] as {descricao:string; presente:boolean}[],
  despesa_deslocamento:'', despesa_hospedagem:'', despesa_alimentacao:'',
  // Manutenção Veicular
  is_veiculo: false,
  tipo_avaliacao: 'Presencial' as 'Presencial'|'Remota',
  acompanhamento_engenharia: false,
  itens_cotacao: [] as {codigo:string;descricao:string;quantidade:number;valor_unitario:number}[],
  // Faturamento
  cnpj_faturamento:'', razao_social_faturamento:'', endereco_faturamento:'',
  // Financeiro / Comissões
  valor_total: '' as string|number, valor_mao_de_obra: '' as string|number,
  // Vínculo CRM
  crm_oportunidade_id: null as string|null,
  _crm_titulo: '',
  // Garantia (S1 do PLANO_SAC_FLUXO.md, 27/10/2026): a ficha da aba Garantia que originou a OS e se a OS é cobrada ou sem cobrança
  garantia_id: null as string|null,
  cobranca: '' as ''|'garantia'|'cobrada',
  _garantia_numero: '',
  // 11/12/2026: a ficha diz que quem executa é um terceiro ('terceiro'; '' = não): a OS fica com o SAC, fora da fila da Adaptação, e não pede previsão de chegada do veículo
  quem_executa: '' as ''|'terceiro',
  _terceiro_nome: '',
  // Viagens (05/11/2026): a OS aberta a partir de uma viagem nasce ligada a ela (sac_ordens_servico.viagem_id) e não cria demanda no Laboratório: quem atende é o técnico, no cliente
  _viagem_id: null as string|null,
  _viagem_titulo: '',
  // Telecom (03/12/2026): o atendimento em campo desta OS é do Telecom? ('' = ninguém marcou); aparece na aba Campo do Telecom
  atendimento_setor: '' as ''|'Telecom',
};

// Etiqueta ACN/DETECH na lista. Clique define/troca (OS antigas não têm).
// S5 (29/10/2026): a barra de progresso serve aos dois caminhos (Laboratório e veículo, cobrada ou sem cobrança): um bloco por etapa do caminho da OS (SacFluxo.ts, `progressoDaOS`), as feitas em verde, a atual em azul.
// Sem barra para a OS cancelada, reprovada ou numa etapa que o caminho dela não conhece (melhor sem barra do que uma barra errada).
function BarraDaOS({ os }: { os: OrdemSac }) {
  const p = progressoDaOS(os);
  if (!p) return null;
  return (
    <div className="acn-sac-barra-wrap" title={`Etapa ${p.indice + 1} de ${p.total}: ${p.atual}`}>
      <div className="acn-sac-barra" role="progressbar" aria-label={`Progresso da OS ${os.numero_os}`} aria-valuemin={1} aria-valuemax={p.total} aria-valuenow={p.indice + 1}>
        {p.passos.map(x => <span key={x.nome} className={'passo ' + x.estado} />)}
      </div>
      <span className="acn-fraco">etapa {p.indice + 1} de {p.total}</span>
    </div>
  );
}

// S5 (29/10/2026): a OS de garantia aponta a ficha (a ficha já apontava a OS desde a S1); o clique abre a ficha na aba Garantia
function SeloFichaDaOS({ os, numero, onAbrir }: { os: OrdemSac; numero?: string; onAbrir: (os: OrdemSac) => void }) {
  if (!os?.garantia_id) return null;
  return <Selo familia="marca" ponto={false} title="Abrir a ficha de garantia desta OS" onClick={(e) => { e.stopPropagation(); onAbrir(os); }}>Ficha {numero || 'de garantia'}</Selo>;
}

// S4 (29/10/2026): quem tem que agir na OS e há quantos dias ela está na etapa; vermelho quando já está parada (7 dias ou mais na mesma etapa)
function QuemAgeDaOS({ os }: { os: OrdemSac }) {
  const a = quemTemQueAgir(os);
  if (!a) return null;
  const dias = diasNaEtapa(os);
  const parada = osParada(os);
  return (
    <div className="acn-selos acn-sac-agir">
      <Selo familia="neutro" ponto={false} title={a.oque}>Aguarda: {a.quem}</Selo>
      {dias != null && (parada
        ? <Selo familia="erro" ponto={false} title={`Há ${dias} dia(s) na mesma etapa. ${a.oque}.`}>parada há {dias} dias</Selo>
        : <span className="acn-fraco">{dias === 0 ? 'nesta etapa desde hoje' : `há ${dias} dia${dias === 1 ? '' : 's'} nesta etapa`}</span>)}
    </div>
  );
}

// S3 (29/10/2026): o pedido de venda do card do CRM de onde a OS foi lançada (a OS antiga e a aberta pelo SAC não têm)
// Telecom (03/12/2026): a OS cujo atendimento em campo é do Telecom
function SeloTelecomDaOS({ os }: { os: OrdemSac }) {
  return os?.atendimento_setor === 'Telecom' ? <Selo familia="info" ponto={false} title="O atendimento em campo desta OS é do Telecom (aparece na aba Campo do Telecom)">Telecom</Selo> : null;
}

function SeloPvDaOS({ os }: { os: OrdemSac }) {
  return os?.numero_pv ? <Selo familia="neutro" ponto={false} title="Pedido de venda do card do CRM de onde esta OS foi lançada">PV {os.numero_pv}</Selo> : null;
}

function EtiquetaEmpresaOS({ os, onTrocar }: { os: OrdemSac; onTrocar: (os: OrdemSac) => void }) {
  // Etapa 12d3: o mesmo botão de antes (clique troca a empresa), agora um Selo do guia — ACN verde-água da marca, DETECH azul, OS sem empresa cinza com "+ empresa"
  const familia = os.empresa === 'ACN' ? 'marca' : os.empresa === 'DETECH' ? 'info' : 'neutro';
  return (
    <Selo familia={familia} ponto={false} onClick={() => onTrocar(os)}
      title={COR_EMPRESA[os.empresa!] ? 'Clique para trocar a empresa desta OS' : 'OS sem empresa — clique para definir'}>
      {os.empresa || '+ empresa'}
    </Selo>
  );
}

const ABAS_DO_SAC = [
  { id: 'os',           rotulo: 'Ordens de Serviço', icone: mdiClipboardTextOutline },
  { id: 'chamados_nfc', rotulo: 'Chamados NFC',      icone: mdiCellphoneNfc },
  { id: 'garantia',     rotulo: 'Garantia',          icone: mdiShieldCheckOutline },   // G1 do PLANO_GARANTIA.md (19/10/2026)
  { id: 'cadastros',    rotulo: 'Cadastros',         icone: mdiCogOutline },
];

// G5 (20/10/2026): quem é copiado numa garantia recebe o aviso mesmo sem ter a aba SAC liberada. Para essa pessoa o link do aviso abre só a Garantia — as outras abas do SAC
// (ordens de serviço, chamados, cadastros) continuam fechadas, como estão para ela no menu. A regra (`semAcessoAoSac`) mora em `utils/permissoes.ts`, porque a casca também a usa (26/11/2026).
export default function SacTab({ currentUser }: { currentUser: UsuarioLogado }) {
  if (semAcessoAoSac(currentUser)) return <TelaVn className="acn-cad acn-garv"><GarantiaTab currentUser={currentUser} /></TelaVn>;
  return <SacTabCompleto currentUser={currentUser} />;
}

function SacTabCompleto({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (Fase 4 do plano de endereços): a aba da tela tem endereço (#/sac/garantia…); a aba das OS é a padrão e fica sem nome na barra. O link de um aviso da Garantia
  // (recado __acnDeepLink) só dá o valor de partida: se o endereço já traz uma aba, é ele que vale.
  // Fase 6 (26/11/2026): o endereço de uma ficha da Garantia (`#/sac/ficha/<código>`) também parte na aba Garantia, que é onde a janela da ficha mora.
  const [abaAtiva, setAbaAtiva]         = useAbaNoEndereco({ tela: 'sac', inicial: () => (registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'ficha' || window.__acnDeepLink?.contexto === 'garantia') ? 'garantia' : 'os' });
  const [chamadosNfc,  setChamadosNfc]  = useState<ChamadoNfc[]>([]);
  const [loadNfc,      setLoadNfc]      = useState(false);
  const [nfcStatus,    setNfcStatus]    = useState('');
  const [nfcAbertos,   setNfcAbertos]   = useState(0); // total REAL de chamados "Aberto" (R25): não depende do filtro nem do que está carregado
  const [modalNfc,     setModalNfc]     = useState<ChamadoNfc | null>(null);
  const [ordens, setOrdens]             = useState<OrdemSac[]>([]);
  // Linhas/cards com alteração não vista por este usuário — mesmo padrão
  // usado nas telas de OP (ver AuditSystem.tsx).
  const { naoLidoSet: ordensNaoLidas } = useUnreadMap('sac_ordens_servico', ordens.map((o) => o.id), currentUser);
  const [equipamentos, setEquipamentos] = useState<EquipamentoSac[]>([]); // só os ATIVOS: é a lista do campo "Tipo de Equipamento" da Nova OS
  const [equipamentosTodos, setEquipamentosTodos] = useState<EquipamentoSac[]>([]); // ativos e desativados: é a lista da aba Cadastros
  const [categorias, setCategorias]     = useState<CategoriaSac[]>([]);
  const [loading, setLoading]           = useState(false);
  const [filtroStatus, setFiltroStatus]       = useState('');
  // Visão da aba Ordens de Serviço: a lista de sempre ou o quadro Kanban de 3 colunas (pedido do usuário em 05/10/2026). A escolha fica lembrada neste computador.
  // Pedido do usuário em 07/10/2026: o Kanban passa a ser a visão de partida (antes era a lista). Chave nova ("-v2") de propósito: a antiga guardava "lista" para quem só tinha aberto a tela, e
  // seguiria forçando a lista; com a chave nova todo mundo começa no Kanban e a escolha de cada um volta a ser lembrada a partir daí.
  const [visaoOS, setVisaoOS] = useState<'lista' | 'kanban'>(() => { try { return localStorage.getItem('acn-sac-visao-v2') === 'lista' ? 'lista' : 'kanban'; } catch { return 'kanban'; } });
  const trocarVisaoOS = (v: string) => { setVisaoOS(v as typeof visaoOS); try { localStorage.setItem('acn-sac-visao-v2', v); } catch { /* sem armazenamento: vale só nesta sessão */ } };
  const [filtroTipo, setFiltroTipo]         = useState('');
  // A1 (03/11/2026): a legenda de etapas é consulta de vez em quando; começa fechada e a escolha de cada pessoa fica lembrada neste computador
  const [legendaAberta, setLegendaAberta] = useState(() => { try { return localStorage.getItem('acn-sac-legenda') === 'aberta'; } catch { return false; } });
  // M10 (03/11/2026): a lista tinha 12 colunas e rolava para o lado em tela menor; as duas de tempo (orçamento e execução) ficam atrás de "Mais colunas" (a escolha de cada pessoa fica lembrada neste computador)
  const [colunasDeTempo, setColunasDeTempo] = useState(() => { try { return localStorage.getItem('acn-sac-colunas-tempo') === 'abertas'; } catch { return false; } });
  const alternarColunasDeTempo = () => { const v = !colunasDeTempo; setColunasDeTempo(v); try { localStorage.setItem('acn-sac-colunas-tempo', v ? 'abertas' : 'fechadas'); } catch { /* sem armazenamento: vale só nesta sessão */ } };
  const alternarLegenda = () => { const v = !legendaAberta; setLegendaAberta(v); try { localStorage.setItem('acn-sac-legenda', v ? 'aberta' : 'fechada'); } catch { /* sem armazenamento: vale só nesta sessão */ } };
  // A7 (03/11/2026): a lista se atualiza sozinha a cada 60 s e há o botão Atualizar; a tela mostra a hora da última leitura
  const [ultimaLeitura, setUltimaLeitura] = useState<Date | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const [filtroAvaliacao, setFiltroAvaliacao] = useState('');
  const [filtroEmpresa, setFiltroEmpresa]     = useState('');
  // S4 (29/10/2026): quem tem que agir (SAC, Laboratório, Produção…) e "parada há N dias ou mais" (a OS na mesma etapa há N dias)
  const [filtroQuem, setFiltroQuem]           = useState('');
  const [filtroParada, setFiltroParada]       = useState('');
  // Mover a OS entre as etapas (29/10/2026): o cartão que está sendo arrastado e a coluna sobre a qual ele está; a janela para escolher o passo e a janela de dados do passo
  const [arrastandoId, setArrastandoId]       = useState<string | null>(null);
  const [colunaSobre, setColunaSobre]         = useState<string | null>(null);
  const [movEscolha, setMovEscolha]           = useState<{ os: OrdemSac; movs: Movimento[] } | null>(null);
  const [movDados, setMovDados]               = useState<{ os: OrdemSac; mov: Movimento } | null>(null);
  const [movSalvando, setMovSalvando]         = useState(false);
  // Registrar atendimento já realizado (30/10/2026): as OS que a janela oferece, quais vêm marcadas e quantas do lote ficaram de fora
  const [registroAtend, setRegistroAtend]     = useState<{ candidatas: OrdemSac[]; marcadas: string[]; naoEntram: number } | null>(null);
  const [registroSalvando, setRegistroSalvando] = useState(false);
  // M4 (03/11/2026): passagens em lote — as OS do lote e a passagem que já vem escolhida
  const [passagemLote, setPassagemLote]       = useState<{ oss: OrdemSac[]; inicial?: string } | null>(null);
  const [passagemSalvando, setPassagemSalvando] = useState(false);
  // M1 (03/11/2026): a Nova OS mostra o essencial; acessórios, fotos, faturamento, valores e vínculo com o CRM ficam em "Mais dados", recolhido para todo mundo (escolha do usuário). Abre sozinho quando a OS já vem com algum desses dados (cópia, CRM, garantia).
  const [maisDados, setMaisDados] = useState(false);
  const [busca, setBusca]               = useState('');
  const [modalAcomp, setModalAcomp]     = useState<OrdemSac | null>(null); // acompanhamento OS
  const [resumoOS, setResumoOS]         = useState<OrdemSac | null>(null); // resumo completo da OS (clique no card do Kanban, 08/10/2026)
  const [comprasOS, setComprasOS]       = useState<OrdemSac | null>(null); // janela "Compras da OS" (menu ⋯ da OS, 26/10/2026)
  const [terceiroOS, setTerceiroOS]     = useState<OrdemSac | null>(null); // janela "Solicitar serviço de terceiro" ligada à OS (menu ⋯ da OS, T2 de Serviços de terceiros, 23/11/2026)

  // Cadastros estados
  const [abaCad, setAbaCad]             = useState<'equipamentos'|'categorias'|'tipos_servico'>('equipamentos');
  const [novoEquipCad, setNovoEquipCad] = useState('');
  const [novaCat, setNovaCat]           = useState({ nome:'', tem_despesas: false });
  const [editCat, setEditCat]           = useState<CategoriaSac | null>(null);
  // Tipos de serviço dinâmicos
  const [tiposServico, setTiposServico]       = useState<TipoServicoSac[]>([]);
  const [novoTipoServico, setNovoTipoServico] = useState('');

  const [modalNova, setModalNova]       = useState(false);
  const [crmBusca, setCrmBusca]         = useState('');
  const [crmSugestoes, setCrmSugestoes] = useState<OportunidadeBasica[]>([]);
  const [crmBuscando, setCrmBuscando]   = useState(false);
  const [modalOrc, setModalOrc]         = useState<OrdemSac | null>(null);
  const [modalAprov, setModalAprov]     = useState<OrdemSac | null>(null);
  const [modalAprovCotacao, setModalAprovCotacao] = useState<OrdemSac | null>(null);
  const [aprovCotacaoNome, setAprovCotacaoNome]   = useState('');
  const [modalRepr, setModalRepr]       = useState<OrdemSac | null>(null);
  const [modalSaida, setModalSaida]     = useState<OrdemSac | null>(null);
  const [modalNovoEquip, setModalNovoEquip] = useState(false);

  const [form, setForm]                 = useState<typeof FORM_VAZIO>({ ...FORM_VAZIO });
  const [acessInput, setAcessInput]     = useState('');
  const [fotosEntradaFiles, setFotosEntradaFiles] = useState<File[]>([]);
  const [salvando, setSalvando]         = useState(false);

  const [orcForm, setOrcForm]           = useState({ valor:'', condicoes:'' });
  const [aprovForm, setAprovForm]       = useState({ nome:'', sig: null as string|null, data_entrega:'' });
  const [reprForm, setReprForm]         = useState({ motivo:'', data_retirada:'', nome_retirada:'' });
  const [saidaForm, setSaidaForm]       = useState({ nome:'', sig: null as string|null });
  const [fotosSaidaFiles, setFotosSaidaFiles] = useState<File[]>([]);
  const [novoEquip, setNovoEquip]       = useState('');

  // Manutenção Veicular — modais extras
  const [modalAceiteSAC, setModalAceiteSAC]       = useState<OrdemSac | null>(null);
  const [modalItens, setModalItens]               = useState<OrdemSac | null>(null); // ver/editar itens cotação (Em Cotação)
  const [localItens, setLocalItens]               = useState<ItemSac[]>([]); // itens editáveis do modal de cotação
  const [horasCobradas, setHorasCobradas]         = useState<string>(''); // horas cobradas na cotação remota
  const [modalEnviarFiscal, setModalEnviarFiscal] = useState<OrdemSac | null>(null); // Aguardando Envio Fiscal — captura nº de série
  const [modalFiscalOS, setModalFiscalOS] = useState<OrdemSac | null>(null);          // OS cobrada CONCLUÍDA do Laboratório → valor e documento da nota (S2, 27/10/2026)
  const [fiscalItens, setFiscalItens]             = useState<ItemSac[]>([]);
  const [modalOrcProd, setModalOrcProd]           = useState<OrdemSac | null>(null); // ver/editar orçamento vindo da Produção
  const [orcProdModo, setOrcProdModo]             = useState<'ver'|'editar'>('ver');
  const [orcProdItens, setOrcProdItens]           = useState<ItemSac[]>([]);
  const [anexosSendoUpload, setAnexosSendoUpload] = useState(false);
  const [modalAnexar, setModalAnexar] = useState<OrdemSac | null>(null);
  const [anexarFiles, setAnexarFiles]   = useState<File[]>([]);
  const [modalEntregaVeic, setModalEntregaVeic] = useState<OrdemSac | null>(null);
  const [modalFinanceiro, setModalFinanceiro] = useState<OrdemSac | null>(null);
  const [financeiroForm, setFinanceiroForm] = useState<{ valor_total: string | number; valor_mao_de_obra: string | number }>({ valor_total:'', valor_mao_de_obra:'' });
  // Editar responsável da OS
  const [modalEditRespOS, setModalEditRespOS] = useState<OrdemSac | null>(null);
  const [editRespOSNome, setEditRespOSNome]   = useState('');
  // 12/11/2026: previsão de chegada do veículo, mudada depois da OS aberta (o Calendário avisa o setor por ela)
  const [modalPrevisao, setModalPrevisao] = useState<OrdemSac | null>(null);
  const [previsaoNova, setPrevisaoNova] = useState('');
  const [arquivosEntradaFiles, setArquivosEntradaFiles] = useState<File[]>([]);

  // Lista de equipamentos por item (cresce/diminui conforme quantidade)
  const EQUIP_VAZIO: EquipForm = { marca:'', modelo:'', numero_serie:'', chassi:'', defeito:'', veiculo_id:'' };
  const [equipLista, setEquipLista]     = useState([{ ...EQUIP_VAZIO }]);
  // Lote de OS (pedido do usuário em 07/10/2026): com vários equipamentos, "uma OS para cada" — cada uma com o seu número, ligadas por lote_id; o quadro mostra o lote num card só.
  const [criarEmLote, setCriarEmLote]       = useState(false);
  // Fichas da Garantia que já podem gerar OS (avaliação feita e, fora da garantia, alinhamento e autorização); lidas quando a Nova OS é de tipo Garantia sem ficha escolhida
  const [fichas, setFichas] = useState<{ lista: FichaGarantia[]; erro: string; carregando: boolean; lida: boolean }>({ lista: [], erro: '', carregando: false, lida: false });
  const [lotesAbertos, setLotesAbertos]     = useState<Set<string>>(new Set());

  // Fase 6 (26/11/2026): a ficha da Garantia tem endereço (`#/sac/ficha/<código>`) e a janela dela mora na aba Garantia: com o SAC já aberto, um endereço de ficha (o Voltar, o Avançar, um link
  // colado ou o clique no selo de uma OS) troca para essa aba, que lê o endereço e abre a ficha. A troca de aba não escreve por cima do endereço da ficha (`AbaNoEndereco.ts`).
  useEffect(() => {
    const sincronizar = () => { if (registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'ficha') setAbaAtiva('garantia'); };
    sincronizar();
    return aoMudarEndereco(sincronizar, { internas: true });
  }, []);

  // Link de um aviso de garantia (G5, 20/10/2026) com o SAC já aberto: troca para a aba Garantia, que abre a ficha. O evento traz o mesmo dado do global; não se limpa o global aqui
  // porque quem o consome é a própria aba Garantia.
  useEffect(() => {
    const irParaGarantia = (e?: Event & { detail?: Record<string, unknown> | null }) => {
      const pend = window.__acnDeepLink || e?.detail;
      if (pend?.contexto === 'garantia') setAbaAtiva('garantia');
    };
    window.addEventListener('acn:abrir-registro', irParaGarantia);
    return () => window.removeEventListener('acn:abrir-registro', irParaGarantia);
  }, []);

  useEffect(() => {
    fetchOrdens(); fetchEquipamentos(); fetchCategorias(); fetchTiposServico();
    // Pré-preenchimento vindo do CRM (sessionStorage)
    const raw = sessionStorage.getItem('pendingOsFromCrm');
    if (raw) {
      try {
        const d = JSON.parse(raw);
        sessionStorage.removeItem('pendingOsFromCrm');
        // Se veio objeto bruto do cliente, usa clienteToForm para extrair campos completos
        const cli = d.cliente_obj ? clienteToForm(d.cliente_obj) : null;
        setForm(f => ({
          ...f,
          defeito_reclamado: d.defeito_reclamado || '',
          equipamento_nome:  d.equipamento_nome  || '',
          observacoes:       d.observacoes       || '',
          // dados do cliente — prioriza objeto completo, senão usa campos planos enviados
          cliente_nome:  cli?.cliente_nome  || d.cliente_nome  || '',
          empresa_orgao: cli?.empresa_orgao || d.empresa_orgao || '',
          cpf_cnpj:      cli?.cpf_cnpj      || d.cpf_cnpj      || '',
          telefone:      cli?.telefone      || d.telefone      || '',
          email:         cli?.email         || d.email         || '',
          endereco:      cli?.endereco      || d.endereco      || '',
          _cliente_id:   cli?._cliente_id   || d.cliente_id    || null,
          _cliente_obj:  cli?._cliente_obj  || d.cliente_obj   || null,
        }));
        setEquipLista([{ marca:'', modelo:'', numero_serie:'', defeito: d.defeito_reclamado || '' }]);
        setModalNova(true);
      } catch (_) {}
    }
    // Pré-preenchimento vindo da janela da viagem ("Gerar OS desta viagem", 05/11/2026): cliente, endereço, categoria de serviço externo e os veículos a atender (chassi em branco se a OP ainda não tem)
    const rawV = sessionStorage.getItem('pendingOsFromViagem');
    if (rawV) {
      try {
        const d = JSON.parse(rawV);
        sessionStorage.removeItem('pendingOsFromViagem');
        const lista = Array.isArray(d.equipLista) && d.equipLista.length ? d.equipLista : [{ marca:'', modelo:'', numero_serie:'', chassi:'', defeito:'', veiculo_id:'' }];
        setForm(f => ({
          ...f,
          tipo_projeto: d.tipo_projeto || '',
          equipamento_nome: d.equipamento_nome || '',
          cliente_nome: d.cliente_nome || '',
          endereco: d.endereco || '',
          observacoes: d.observacoes || '',
          _viagem_id: d.viagem_id || null,
          _viagem_titulo: d.viagem_titulo || '',
        }));
        setEquipLista(lista);
        setModalNova(true);
      } catch (_) {}
    }
  }, []);

  const fetchCategorias = async () => {
    const { data } = await supabase.from('sac_categorias').select('*').order('nome');
    setCategorias(data || []);
  };

  const fetchTiposServico = async () => {
    const { data } = await supabase.from('sac_tipos_servico').select('*').order('nome');
    setTiposServico(data || []);
    // fallback se tabela ainda não existe
    if (!data?.length) {
      setTiposServico([
        { id:'1', nome:'Orçamento', ativo:true },
        { id:'2', nome:'Conserto', ativo:true },
        { id:'3', nome:'Troca', ativo:true },
        { id:'4', nome:'Garantia', ativo:true },
      ] as TipoServicoSac[]);
    }
  };

  const salvarTipoServico = async () => {
    if (!novoTipoServico.trim()) return;
    // Etapa 7.20 (01/10/2026): as gravações desta aba ignoravam o resultado — com a gravação recusada, o nome digitado sumia sem aviso (tipo de serviço),
    // a edição da categoria fechava e perdia o que foi digitado, e desativar/ativar falhava em silêncio. Agora avisa o erro e mantém o que foi digitado
    // (o mesmo aviso "Erro: …" que adicionar equipamento e adicionar categoria já mostravam).
    const { error } = await supabase.from('sac_tipos_servico').insert([{ nome: novoTipoServico.trim() }]);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    setNovoTipoServico('');
    fetchTiposServico();
  };

  // A4 (03/11/2026, PLANO_SAC_MELHORIAS_UX.md): o sistema reconhece a OS de garantia pelo NOME "Garantia" (a Nova OS pede a ficha, a ficha abre a OS sem cobrança). Desativar esse tipo tira a garantia da Nova OS,
  // então ele é tipo do sistema: sem botão de desativar, e a função recusa mesmo que alguém chegue nela por outro caminho. Qualquer outro cadastro pede confirmação antes de sair de uso.
  const ehTipoDoSistema = (t: TipoServicoSac) => String(t?.nome || '').trim().toLowerCase() === 'garantia';
  const toggleTipoServico = async (t: TipoServicoSac) => {
    if (t.ativo && ehTipoDoSistema(t)) { mostrarAviso('"Garantia" é um tipo do sistema: sem ele a Nova OS deixa de abrir a OS de garantia. Ele não pode ser desativado.', 'atencao'); return; }
    if (t.ativo && !await confirmar(`Desativar o tipo de serviço "${t.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam.`)) return;
    const { error } = await supabase.from('sac_tipos_servico').update({ ativo: !t.ativo }).eq('id', t.id);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    fetchTiposServico();
  };

  // S1 (27/10/2026): a Nova OS de garantia sem ficha lista os atendimentos que já podem gerar OS; a lista é lida de novo cada vez que a janela abre
  useEffect(() => {
    if (!modalNova) { setFichas(f => (f.lida || f.lista.length || f.erro) ? { lista: [], erro: '', carregando: false, lida: false } : f); return; }
    if (form.tipo_servico !== 'Garantia' || form.garantia_id || fichas.lida || fichas.carregando) return;
    let vivo = true;
    setFichas(f => ({ ...f, carregando: true, erro: '' }));
    supabase.from('garantia_atendimentos').select('*').eq('situacao', 'aberto').order('criado_em', { ascending: false }).then(({ data, error }) => {
      if (!vivo) return;
      if (error) { setFichas({ lista: [], erro: explicarErroDoBanco(error), carregando: false, lida: true }); return; }
      setFichas({ lista: (data || []).filter((g) => podeGerarOsDaGarantia(g, currentUser).ok), erro: '', carregando: false, lida: true });
    });
    return () => { vivo = false; };
  }, [modalNova, form.tipo_servico, form.garantia_id, fichas.lida]);

  // S5 (29/10/2026): o número da ficha de cada OS de garantia ("GAR-0001/2026"), para o selo que abre a ficha. É só um rótulo: se a leitura falhar, o selo diz "Ficha de garantia" e abre do mesmo jeito.
  const [numerosFichas, setNumerosFichas] = useState<Record<string, string>>({});
  useEffect(() => {
    const ids = [...new Set(ordens.map((o) => o.garantia_id).filter(Boolean) as string[])].filter((id) => !numerosFichas[id]);
    if (!ids.length) return;
    let vivo = true;
    (async () => {
      const novos: Record<string, string> = {};
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await supabase.from('garantia_atendimentos').select('id,numero').in('id', ids.slice(i, i + 100));
        if (error) return;
        (data || []).forEach((g) => { if (g.numero) novos[g.id] = g.numero; });
      }
      if (vivo && Object.keys(novos).length) setNumerosFichas(p => ({ ...p, ...novos }));
    })();
    return () => { vivo = false; };
  }, [ordens]);
  // o clique no selo da ficha: abre a ficha pelo endereço dela (`#/sac/ficha/<código>`, um passo no histórico: o Voltar volta à OS de antes). A aba Garantia abre sozinha pelo efeito acima.
  const abrirFichaDaOS = (os: OrdemSac) => {
    irParaEndereco(montarEnderecoDoRegistroDaTela('sac', 'ficha', String(os.garantia_id)));
  };

  // A7: `silencioso` = a leitura automática ou o botão Atualizar: não pisca "Carregando..." no quadro e, se a leitura falhar, a tela mantém a lista que já tinha (antes uma falha esvaziava a lista sem avisar)
  const lerOrdens = async (silencioso: boolean) => {
    if (!silencioso) setLoading(true);
    setAtualizando(true);
    // B2 (03/11/2026): o banco corta em 1.000 linhas por leitura; sem ler em blocos, ao passar de mil as OS mais antigas sumiriam da lista sem aviso. O `id` é o desempate da ordem.
    let data: OrdemSac[] | null = null; let error: unknown = null;
    try { data = await lerPaginado(() => supabase.from('sac_ordens_servico').select('*').order('data_abertura', { ascending: false }).order('id')); } catch (e) { error = e; }
    if (error) mostrarAviso('Não foi possível atualizar a lista de OS agora' + (silencioso ? '; a tela mostra a última leitura' : '') + ': ' + explicarErroDoBanco(error), 'erro');
    else { setOrdens(data || []); setUltimaLeitura(new Date()); }
    setAtualizando(false);
    if (!silencioso) setLoading(false);
  };
  const fetchOrdens = () => lerOrdens(false);
  useEffect(() => {
    if (modalNova) setMaisDados(!!(form.crm_oportunidade_id || form.valor_total || form.valor_mao_de_obra || form.cnpj_faturamento || form.razao_social_faturamento || form.endereco_faturamento || form.acessorios?.length));
  }, [modalNova]);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden && abaAtiva === 'os') lerOrdens(true); }, 60000);
    return () => clearInterval(t);
  }, [abaAtiva]);

  // Deep-link vindo do painel de Menções ("OS X" clicável) — abre o
  // acompanhamento da OS em vez de só cair na aba SAC genérica. Cobre os
  // contextos 'sac' (SacTab) e 'sac_revisao_orcamento' (criado em
  // ProducaoTab.tsx, mas resolvido aqui via botão "🔁 Resolver Revisão").
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = window.__acnDeepLink;
      if (!pend || (pend.contexto !== 'sac' && pend.contexto !== 'sac_revisao_orcamento')) return;
      window.__acnDeepLink = null;
      supabase.from('sac_ordens_servico').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(({ data }) => { if (data) setModalAcomp(data); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  // 26/11/2026 (plano de endereços e rotas, Fase 3): a OS aberta tem endereço próprio, `#/sac/os/<código>` (F5, Voltar, Avançar e link colado abrem a mesma OS). A janela da OS é o
  // resumo (o clique no cartão ou na linha); o Acompanhamento, que as Menções abrem, é a outra janela da MESMA OS e usa o mesmo endereço, então passar de uma à outra não mexe nele.
  // Quem chega PELO endereço (link colado, busca geral, Voltar) abre o resumo, na aba "Ordens de serviço" (a aba Garantia, Cadastros e Chamados não têm endereço: Fase 4). A janela
  // só vale com a aba das OS à vista: com outra aba na tela o endereço da OS sai da barra.
  useRegistroNoEndereco({
    tela: 'sac', tipo: 'os', rotulo: 'a OS',
    aberto: abaAtiva === 'os' ? (String(resumoOS?.id || modalAcomp?.id || '') || null) : null,
    ler: (chave) => lerPorCodigo(supabase.from('sac_ordens_servico').select('*').eq('id', chave).maybeSingle()),
    mostrar: (os) => {
      setAbaAtiva('os');
      // quem chega por uma Menção, pelo chat ou por um vínculo ("OS X" clicável) quer o Acompanhamento, como sempre foi (dica de uso único, vinda do recado em `irParaTela`);
      // o link, o F5 e a busca geral abrem o resumo da OS
      if (consumirDicaDeAbertura('sac', 'os', os.id) === 'acompanhamento') { setResumoOS(null); setModalAcomp(os); }
      else { setModalAcomp(null); setResumoOS(os); }
    },
    fechar: () => { setResumoOS(null); setModalAcomp(null); },
  });

  // Resposta do usuário em 01/10/2026: a aba Cadastros mostra TAMBÉM os equipamentos desativados, esmaecidos e com o botão "Ativar" (antes a lista só trazia
  // os ativos e desativar era definitivo pela tela — o banco tinha 12 desativados que ninguém via). Uma só leitura traz todos; a Nova OS continua só com os ativos.
  const fetchEquipamentos = async () => {
    const { data } = await supabase.from('sac_equipamentos').select('*').order('nome');
    const todos = data || [];
    setEquipamentos(todos.filter((e) => e.ativo === true));
    // ativos primeiro, desativados depois (cada grupo em ordem de nome)
    setEquipamentosTodos([...todos].sort((a, b) => (b.ativo === true ? 1 : 0) - (a.ativo === true ? 1 : 0) || String(a.nome).localeCompare(String(b.nome), 'pt-BR')));
  };

  // ── Computados ────────────────────────────────────────────────────────────
  const categoriasAtivas = categorias.filter(c => c.ativo);
  const tiposProjeto = categoriasAtivas.length > 0 ? categoriasAtivas.map(c => c.nome) : TIPOS_PROJETO_FALLBACK;
  const catSelecionada = categorias.find(c => c.nome === form.tipo_projeto);
  const hasDespesas = catSelecionada?.tem_despesas || form.tipo_projeto?.toLowerCase().includes('externo');

  // Redimensiona equipLista conforme quantidade
  const handleQtdChange = (n: number) => {
    const newN = Math.max(1, n || 1);
    setForm(f => ({ ...f, quantidade: newN }));
    setEquipLista(prev => {
      const cur = [...prev];
      while (cur.length < newN) cur.push({ ...EQUIP_VAZIO });
      return cur.slice(0, newN);
    });
  };

  // ── CRIAR OS ──────────────────────────────────────────────────────────────
  const criarOS = async () => {
    // S1 (27/10/2026): garantia começa pela ficha da aba Garantia; sem a ficha a OS não abre (é a primeira coisa conferida: o resto vem preenchido pela ficha)
    const faltaFicha = faltaFichaDaGarantia({ tipo_servico: form.tipo_servico, garantia_id: form.garantia_id });
    if (faltaFicha) { alert(faltaFicha); return; }
    if (!form.cliente_nome.trim()) { alert('Nome do cliente obrigatório!'); return; }
    if (!form.equipamento_nome.trim()) { alert('Informe o equipamento!'); return; }
    // Etapa 7.23 (resposta do usuário em 01/10/2026): o asterisco de "Defeito Reclamado *" sempre esteve na tela, mas a OS abria sem — 3 das 19 OS reais estão sem defeito. Agora é obrigatório, em cada equipamento da OS.
    const semDefeito = equipLista.findIndex(e => !String(e.defeito || '').trim());
    if (semDefeito >= 0) { alert(equipLista.length > 1 ? `Informe o defeito reclamado do equipamento ${semDefeito + 1}!` : 'Informe o defeito reclamado!'); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const isGarantia = form.tipo_servico === 'Garantia';
    const ehVeicular = form.is_veiculo || isVeicular(form.tipo_projeto);
    // 12/11/2026: a previsão de chegada só vale para o veículo que vem à fábrica (não na avaliação remota) e não pode ser de um dia que já passou; quem já está com o veículo deixa em branco
    // 11/12/2026: a garantia feita por um terceiro no cliente não traz o carro à fábrica: sem previsão de chegada (senão o Calendário avisaria a Produção de um carro que não vem)
    const porTerceiro = isGarantia && form.quem_executa === QUEM_EXECUTA_TERCEIRO;
    const previsaoChegada = ehVeicular && form.tipo_avaliacao !== 'Remota' && !porTerceiro ? (form.previsao_chegada_veiculo || null) : null;
    if (previsaoChegada && previsaoChegada < hojeISO()) { setSalvando(false); alert('A previsão de chegada do veículo não pode ser de um dia que já passou. Corrija a data ou deixe em branco se o veículo já está aqui.'); return; }
    // cobrada ou sem cobrança: a OS de garantia diz na abertura (a ficha sugere); toda outra OS é cobrada
    const cobranca: 'garantia' | 'cobrada' = isGarantia ? (form.cobranca === 'cobrada' ? 'cobrada' : 'garantia') : 'cobrada';
    const semCobrar = cobranca === 'garantia';

    // Gera primeiro número e faz upload de fotos (uma única vez)
    let numero = await gerarNumeroOS();
    const urlsFotos: string[] = [];
    // Etapa 7.23: foto ou documento que não subiu era descartado em silêncio e a OS abria sem ele (a prova de como o equipamento chegou se perdia). Agora a OS NÃO abre: avisa qual arquivo falhou e
    // deixa o formulário e os arquivos escolhidos como estão, para tentar de novo ou tirar o arquivo da lista. (Suposição minha, registrada no plano.)
    for (const f of fotosEntradaFiles) {
      const url = await uploadFoto(f, `os_${numero.replace('/','_')}/entrada`);
      if (!url) { alert(`Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de novo, ou tire a foto da lista.`); setSalvando(false); return; }
      urlsFotos.push(url);
    }
    const urlsArquivos: ArquivoDaOS[] = [];
    for (const f of arquivosEntradaFiles) {
      const result = await uploadArquivo(f, `os_${numero.replace('/','_')}/arquivos`);
      if (!result) { alert(`Falha ao enviar o documento "${f.name}": ${motivoDoUltimoEnvio()}\n\nA OS NÃO foi aberta: corrija e tente de novo, ou tire o documento da lista.`); setSalvando(false); return; }
      urlsArquivos.push({ ...result, enviado_em: new Date().toISOString(), enviado_por: currentUser?.nome||'' });
    }

    // Lote: uma OS por equipamento, todas com o mesmo lote_id; sem lote, uma OS só com a lista inteira (como sempre foi). O número da 1ª já foi gerado acima (e usado na pasta das fotos).
    const emLote = criarEmLote && equipLista.length > 1;
    const unidades: EquipForm[][] = emLote ? equipLista.map(e => [e]) : [equipLista];
    const loteId = emLote ? crypto.randomUUID() : null;
    const loteDescricao = emLote ? `Lote de ${equipLista.length} equipamentos — ${form.cliente_nome}` : null;
    const criadas: string[] = [];
    const parcial = () => criadas.length ? `\n\nJá criadas neste lote: ${criadas.join(', ')}. Confira em Ordens de Serviço antes de tentar de novo (para não duplicar).` : '';
    for (let u = 0; u < unidades.length; u++) {
    const equipLista = unidades[u];   // a lista desta OS (no lote, só o equipamento dela); o resto do corpo usa esta
    if (u > 0) numero = await gerarNumeroOS();
    // Payload base sem numero_os (será preenchido em cada tentativa)
    const payloadBase = {
      empresa: form.empresa || 'ACN',
      tipo_servico: form.tipo_servico,
      tipo_projeto: form.tipo_projeto || null,
      equipamento_nome: form.equipamento_nome,
      marca: equipLista[0]?.marca || null,
      modelo: equipLista[0]?.modelo || null,
      numero_serie: equipLista[0]?.numero_serie || null,
      chassi: equipLista[0]?.chassi || null,
      quantidade: emLote ? 1 : (form.quantidade || 1),
      defeito_reclamado: equipLista[0]?.defeito || null,
      equipamentos_lista: equipLista,
      ...(emLote ? { lote_id: loteId, lote_descricao: loteDescricao } : {}),
      observacoes: form.observacoes || null,
      cliente_nome: form.cliente_nome,
      empresa_orgao: form.empresa_orgao || null,
      endereco: form.endereco || null,
      cpf_cnpj: form.cpf_cnpj || null,
      telefone: form.telefone || null,
      email: form.email || null,
      prazo_orcamento: !isGarantia ? (form.prazo_orcamento || null) : null,
      data_prevista_entrega: isGarantia ? (form.data_prevista_entrega || null) : null,
      previsao_chegada_veiculo: previsaoChegada,
      // S1 (27/10/2026): sem cobrança nunca nasce em cotação (a garantia veicular nasce em "Em Provisionamento"; a do Laboratório, "Aprovado")
      status: statusInicialDaOS({ ehVeicular, tipoAvaliacao: form.tipo_avaliacao, cobranca }),
      cobranca,
      garantia_id: isGarantia ? (form.garantia_id || null) : null,
      ...(porTerceiro ? { quem_executa: QUEM_EXECUTA_TERCEIRO } : {}),
      aprovado: semCobrar && !ehVeicular ? true : null,
      is_manutencao_veicular: ehVeicular,
      tipo_avaliacao: ehVeicular ? (semCobrar ? 'Presencial' : form.tipo_avaliacao) : null,
      acompanhamento_engenharia: form.acompanhamento_engenharia || false,
      itens_cotacao: form.itens_cotacao?.length > 0 ? form.itens_cotacao : null,
      cnpj_faturamento: form.cnpj_faturamento || null,
      razao_social_faturamento: form.razao_social_faturamento || null,
      endereco_faturamento: form.endereco_faturamento || null,
      acessorios: form.acessorios,
      fotos_entrada: urlsFotos,
      arquivos_os: urlsArquivos.length > 0 ? urlsArquivos : [],
      data_abertura: agora,
      criado_por_nome: currentUser?.nome,
      criado_por_email: currentUser?.email,
      atualizado_em: agora,
      despesa_deslocamento: hasDespesas && form.despesa_deslocamento ? parseFloat(form.despesa_deslocamento.replace(',','.')) : null,
      despesa_hospedagem:   hasDespesas && form.despesa_hospedagem   ? parseFloat(form.despesa_hospedagem.replace(',','.'))   : null,
      despesa_alimentacao:  hasDespesas && form.despesa_alimentacao  ? parseFloat(form.despesa_alimentacao.replace(',','.'))  : null,
      total_despesas: hasDespesas ? (
        (parseFloat(form.despesa_deslocamento.replace(',','.')) || 0) +
        (parseFloat(form.despesa_hospedagem.replace(',','.'))   || 0) +
        (parseFloat(form.despesa_alimentacao.replace(',','.'))  || 0)
      ) : null,
      valor_total: form.valor_total ? parseFloat(String(form.valor_total).replace(',','.')) : null,
      valor_mao_de_obra: form.valor_mao_de_obra ? parseFloat(String(form.valor_mao_de_obra).replace(',','.')) : null,
      crm_oportunidade_id: form.crm_oportunidade_id || null,
      atendimento_setor: form.atendimento_setor || null,   // 03/12/2026: marca de que o atendimento em campo é do Telecom
      viagem_id: form._viagem_id || null,   // 05/11/2026: a OS que nasce de uma viagem fica ligada a ela (o gatilho do banco acrescenta a OS nas ligações da viagem)
    };

    // INSERT com retry automático: se número já existe (23505), gera o próximo e tenta de novo
    let osData = null;
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      if (tentativa > 0) numero = await gerarNumeroOS();
      const { data, error } = await supabase
        .from('sac_ordens_servico')
        .insert([{ ...payloadBase, numero_os: numero }])
        .select('id').single();
      if (!error) { osData = data; break; }
      if (error.code !== '23505') { alert('Erro: ' + explicarErroDoBanco(error) + parcial()); setSalvando(false); fetchOrdens(); return; }
    }

    if (!osData) { alert('Não foi possível gerar número único. Tente novamente.' + parcial()); setSalvando(false); fetchOrdens(); return; }
    criadas.push(numero);

    if (form.observacoes) {
      await salvarMencoes({
        texto:             form.observacoes,
        mencionanteId:     String(currentUser?.id || ''),
        mencionanteNome:   currentUser?.nome || currentUser?.email || 'Usuário',
        contexto:          'sac',
        contextoId:        osData.id,
        contextoDescricao: `OS ${numero} — ${form.equipamento_nome || ''}`,
        campo:             'observacoes',
        abaDestino:        'sac',
      });
    }

    // Etapa 7.23: a OS já existe a partir daqui; se uma das demandas não for criada o aviso diz qual, em vez de a OS ficar parada sem ninguém saber (o Laboratório só enxerga a OS pela demanda).
    const falhasDemanda: string[] = [];
    // Auto-criar demanda para Laboratório (apenas OS não veiculares). Não vale para a OS que nasceu de uma viagem (05/11/2026): o atendimento é externo, feito pelo técnico no cliente
    // com a OS impressa; o SAC registra o atendimento depois ("Registrar atendimento já realizado"). Suposição minha, a confirmar com o usuário.
    if (!ehVeicular && !form._viagem_id) {
      const sac_fase = semCobrar ? 'execucao' : 'diagnostico';
      // Etapa 7.23 (resposta do usuário em 01/10/2026): a demanda dizia sempre "Ver OS" porque lia form.defeito_reclamado, que a tela nunca preenche (o defeito digitado fica em equipLista); só vale para OS novas
      const defeitoDemanda = String(equipLista[0]?.defeito || '').trim() || form.defeito_reclamado || 'Ver OS';
      const descDemanda = semCobrar
        ? `[SAC-EXEC] ${numero} — ${form.equipamento_nome} | ${defeitoDemanda}`
        : `[SAC-DIAG] ${numero} — ${form.equipamento_nome} | ${defeitoDemanda}`;
      const { error: errLab } = await supabase.from('demandas_setoriais').insert([{
        setor_destino: 'Laboratorio',
        descricao: descDemanda,
        numero_opl: numero,
        status: 'Pendente',
        criado_por: currentUser?.email,
        criado_por_nome: currentUser?.nome,
        data_abertura: agora,
        sac_os_id: osData?.id,
        sac_fase,
        logs_demanda: [{
          texto: semCobrar
            ? `OS Garantia (sem cobrança) — aprovada automaticamente. Encaminhada para execução.`
            : `OS aberta para diagnóstico e elaboração de orçamento.`,
          usuario: currentUser?.nome, hora: agora,
        }],
      }]);
      if (errLab) falhasDemanda.push(`a demanda para o Laboratório não foi criada (${explicarErroDoBanco(errLab)})`);
    }

    // Se acompanhamento_engenharia: criar demanda para Engenharia
    if (form.acompanhamento_engenharia) {
      const { error: errEng } = await supabase.from('demandas_setoriais').insert([{
        setor_destino: 'Engenharia',
        descricao: `[SAC-ENG] ${numero} — ${form.equipamento_nome} | Acompanhamento de Engenharia`,
        numero_opl: numero,
        status: 'Pendente',
        criado_por: currentUser?.email,
        criado_por_nome: currentUser?.nome,
        data_abertura: agora,
        sac_os_id: osData?.id,
        sac_fase: 'acompanhamento',
        logs_demanda: [{ texto: 'OS aberta com acompanhamento de engenharia solicitado.', usuario: currentUser?.nome, hora: agora }],
      }]);
      if (errEng) falhasDemanda.push(`a demanda para a Engenharia não foi criada (${explicarErroDoBanco(errEng)})`);
    }
    if (falhasDemanda.length) alert(`A OS ${numero} foi aberta, mas ${falhasDemanda.join(' e ')}. Avise o PCP ou a TI: a OS existe e precisa dessa demanda para seguir.`);

    }   // fim do laço por unidade

    // S1: a ficha da Garantia registra as OS que nasceram dela (a OS já existe; se o registro falhar, o aviso diz)
    if (isGarantia && form.garantia_id && criadas.length) {
      await gravarGarantia(form.garantia_id, (g, agoraFicha: string) => registrarOsGerada(g, currentUser, criadas, cobranca, agoraFicha), currentUser);
    }

    const _savedCliente = { formData: { ...form }, clienteId: form._cliente_id };
    setForm({ ...FORM_VAZIO }); setFotosEntradaFiles([]); setArquivosEntradaFiles([]); setAnexarFiles([]); setAcessInput('');
    setEquipLista([{ ...EQUIP_VAZIO }]); setCriarEmLote(false);
    setCrmBusca(''); setCrmSugestoes([]);
    setModalNova(false); setSalvando(false); fetchOrdens();
    if (_savedCliente.formData.cliente_nome?.trim()) salvarClienteAuto(_savedCliente.formData, _savedCliente.clienteId).catch(console.error);
  };

  // ── ENVIAR ORÇAMENTO ──────────────────────────────────────────────────────
  const enviarOrcamento = async () => {
    if (!orcForm.valor) { alert('Informe o valor do orçamento!'); return; }
    const agora = new Date().toISOString();
    // Etapa 7.27 (01/10/2026): a gravação recusada seguia como se tivesse dado certo — fechava a janela, perdia o valor digitado e ainda mandava o aviso de WhatsApp de um orçamento que não foi enviado. Agora avisa o erro e para.
    const { error } = await gravarOSSeNaEtapa(modalOrc!, {
      status: 'Orç. Enviado',
      valor_orcamento: parseFloat(orcForm.valor.replace(',','.')),
      condicoes_pagamento: orcForm.condicoes || null,
      data_envio_orcamento: agora,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao enviar o orçamento: ' + explicarErroDoBanco(error)); return; }
    setModalOrc(null); setOrcForm({ valor:'', condicoes:'' }); fetchOrdens();
  };

  // ── APROVAÇÃO ─────────────────────────────────────────────────────────────
  const salvarAprovacao = async () => {
    if (!aprovForm.nome.trim()) { alert('Informe o nome do aprovador!'); return; }
    if (!aprovForm.sig) { alert('Assinatura obrigatória!'); return; }
    const url = await uploadAssinatura(aprovForm.sig, `os_${modalAprov!.numero_os.replace('/','_')}`);
    // Etapa 7.27: a assinatura que não subia era trocada por vazio ("assinatura_aprovacao_url: ''") e a aprovação seguia sem ela, mesmo a assinatura sendo obrigatória; a gravação recusada também seguia como se
    // tivesse dado certo (e criava a demanda do Laboratório e mandava o WhatsApp de uma aprovação que não foi gravada). Agora avisa e para; o que foi digitado e a assinatura desenhada continuam na janela.
    if (!url) { alert('Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA aprovação NÃO foi registrada: tente de novo.'); return; }
    const agora = new Date().toISOString();

    const { error } = await gravarOSSeNaEtapa(modalAprov!, {
      status: 'Aprovado',
      aprovado: true,
      aprovador_nome: aprovForm.nome,
      data_aprovacao: agora,
      assinatura_aprovacao_url: url,
      data_prevista_pos_aprovacao: aprovForm.data_entrega || null,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a aprovação: ' + explicarErroDoBanco(error)); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: modalAprov!.id, changeType: 'UPDATE',
      oldRow: { status: modalAprov!.status }, newRow: { status: 'Aprovado' }, user: currentUser });

    // Auto-criar demanda de EXECUÇÃO para Laboratório (Etapa 7.27: a OS já está aprovada; se a demanda não nascer, o aviso diz — o Laboratório só enxerga a OS por ela)
    const { error: errDem } = await supabase.from('demandas_setoriais').insert([{
      setor_destino: 'Laboratorio',
      descricao: `[SAC-EXEC] ${modalAprov!.numero_os} — ${modalAprov!.equipamento_nome} | Aguarda execução do reparo`,
      numero_opl: modalAprov!.numero_os,
      status: 'Pendente',
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
      data_abertura: agora,
      sac_os_id: modalAprov!.id,
      sac_fase: 'execucao',
      logs_demanda: [{
        texto: `Cliente aprovou orçamento ${fmtVal(modalAprov!.valor_orcamento)}. Aprovador: ${aprovForm.nome}. Data prevista: ${aprovForm.data_entrega || 'não definida'}.`,
        usuario: currentUser?.nome, hora: agora,
      }],
    }]);
    if (errDem) alert(`A OS ${modalAprov!.numero_os} foi aprovada, mas a demanda de execução para o Laboratório não foi criada (${explicarErroDoBanco(errDem)}). Avise o PCP ou a TI: a OS existe e precisa dessa demanda para seguir.`);

    setModalAprov(null); setAprovForm({ nome:'', sig:null, data_entrega:'' }); fetchOrdens();
  };

  // ── REPROVAÇÃO ────────────────────────────────────────────────────────────
  const reprovar = async () => {
    if (!reprForm.motivo.trim()) { alert('Informe o motivo!'); return; }
    const agora = new Date().toISOString();
    // Etapa 7.27: a gravação recusada fechava a janela, perdia o motivo digitado e mandava o WhatsApp de uma reprovação que não foi gravada.
    const { error } = await gravarOSSeNaEtapa(modalRepr!, {
      status: 'Reprovado', aprovado: false,
      motivo_reprovacao: reprForm.motivo,
      data_retirada_reprovacao: reprForm.data_retirada || null,
      nome_retirada_reprovacao: reprForm.nome_retirada || null,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a reprovação: ' + explicarErroDoBanco(error)); return; }
    setModalRepr(null); setReprForm({ motivo:'', data_retirada:'', nome_retirada:'' }); fetchOrdens();
  };

  // ── SAÍDA / ENTREGA ───────────────────────────────────────────────────────
  // A prova da entrega (assinatura e fotos) sobe ANTES de a OS ser gravada, e as duas entregas (Laboratório e veículo) usam este passo: a do veículo passou a pedir a mesma prova (A5, decidido com o
  // usuário em 03/11/2026). Etapa 7.27: assinatura ou foto de saída que não subia era descartada em silêncio (a OS ficava "Entregue" sem a prova da retirada) e a gravação recusada seguia como se
  // tivesse dado certo, com o WhatsApp de "OS entregue". Agora avisa e para; o formulário, a assinatura desenhada e as fotos escolhidas continuam como estão para tentar de novo. Devolve null se algo falhou.
  const subirProvaDaEntrega = async (os: OrdemSac, sig: string | null, files: File[]): Promise<{ assinatura: string; fotos: string[] } | null> => {
    if (!sig) { alert('Assinatura obrigatória!'); return null; }
    const pasta = os.numero_os.replace('/','_');
    const assinatura = await uploadAssinatura(sig, `os_${pasta}_saida`);
    if (!assinatura) { alert('Falha ao enviar a assinatura: ' + motivoDoUltimoEnvio() + '\n\nA entrega NÃO foi registrada: tente de novo.'); return null; }
    const fotos: string[] = [];
    for (const f of files) {
      const u = await uploadFoto(f, `os_${pasta}/saida`);
      if (!u) { alert(`Falha ao enviar a foto "${f.name}": ${motivoDoUltimoEnvio()}\n\nA entrega NÃO foi registrada: corrija e tente de novo, ou tire a foto da lista.`); return null; }
      fotos.push(u);
    }
    return { assinatura, fotos };
  };

  const salvarSaida = async () => {
    if (!saidaForm.nome.trim()) { alert('Informe o nome de quem retirou!'); return; }
    const prova = await subirProvaDaEntrega(modalSaida!, saidaForm.sig, fotosSaidaFiles);
    if (!prova) return;
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(modalSaida!, {
      status: 'Entregue',
      nome_retirada_saida: saidaForm.nome,
      assinatura_saida_url: prova.assinatura,
      data_saida: agora,
      fotos_saida: prova.fotos,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a entrega: ' + explicarErroDoBanco(error)); return; }
    setModalSaida(null); setSaidaForm({ nome:'', sig:null }); setFotosSaidaFiles([]); fetchOrdens();
  };

  // ── FLUXO MANUTENÇÃO VEICULAR ─────────────────────────────────────────────

  // Etapa 7.28 (02/10/2026): as janelas do fluxo veicular ignoravam o resultado da gravação — com a gravação recusada elas fechavam, o que foi digitado se perdia e o aviso de WhatsApp / o histórico
  // saía de algo que não aconteceu. Agora a falha avisa o erro e NADA mais acontece (a janela fica aberta com o que a pessoa digitou). Devolve true se gravou.
  const salvarItensOS = async (osId: string, itens: ItemSac[], horasCobradasVal?: string): Promise<boolean> => {
    const agora = new Date().toISOString();
    const hc = horasCobradasVal !== undefined && horasCobradasVal !== '' ? Number(horasCobradasVal) : null;
    const { error } = await supabase.from('sac_ordens_servico').update({
      itens_cotacao: itens,
      horas_cobradas_cotacao: hc,
      atualizado_em: agora,
    }).eq('id', osId);
    if (error) { alert('Erro ao salvar os itens da cotação: ' + explicarErroDoBanco(error)); return false; }
    fetchOrdens();
    return true;
  };

  const enviarCotacaoCliente = async (os: OrdemSac) => {
    const agora = new Date().toISOString();
    const total = (os.itens_cotacao||[]).reduce((s: number,i: ItemSac)=>s+(i.quantidade||1)*(i.valor_unitario||0),0);
    // Etapa 7.22 (01/10/2026): as ações da lista que gravam direto ignoravam o resultado — com a gravação recusada elas seguiam como se tivesse dado certo e esta
    // ainda mandava o aviso de WhatsApp de uma cotação que não foi enviada. Agora a falha avisa o erro e NADA mais acontece (nem o aviso, nem a atualização da lista).
    const { error } = await gravarOSSeNaEtapa(os, {
      status: 'Aguardando Aprovação Cliente',
      valor_orcamento: total,
      data_envio_orcamento: agora,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao enviar a cotação: ' + explicarErroDoBanco(error)); return; }
    fetchOrdens();
  };

  const aprovarCotacao = (os: OrdemSac) => {
    setAprovCotacaoNome('');
    setModalAprovCotacao(os);
  };

  const confirmarAprovCotacao = async () => {
    if (!aprovCotacaoNome.trim()) { alert('Informe o nome de quem aprovou!'); return; }
    const os = modalAprovCotacao!;
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(os, {
      status: 'Em Provisionamento',
      aprovado: true,
      data_aprovacao: agora,
      aprovador_nome: aprovCotacaoNome.trim(),
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a aprovação: ' + explicarErroDoBanco(error)); return; }
    setModalAprovCotacao(null);
    fetchOrdens();
  }

  const recusarCotacao = async (os: OrdemSac) => {
    const motivo = await pedirTexto('Motivo da recusa (opcional):');
    if (motivo === null) return;
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(os, {
      status: 'Reprovado',
      aprovado: false,
      motivo_reprovacao: motivo,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a recusa: ' + explicarErroDoBanco(error)); return; }
    fetchOrdens();
  };

  // SAC recebe OS de volta depois que Produção definiu data → confirma com cliente
  const confirmarAceiteSAC = async (os: OrdemSac) => {
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(os, {
      status: os.tipo_avaliacao === 'Remota' ? 'Aguardando Início' : 'Provisionada',
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar o aceite: ' + explicarErroDoBanco(error)); return; }
    setModalAceiteSAC(null);
    fetchOrdens();
  };

  // SAC: cliente não confirmou a data → volta para Produção redefinir
  const rejeitarAceiteSAC = async (os: OrdemSac) => {
    if (!await confirmar('Confirmar: cliente não aceitou a data e OS voltará para Produção redefinir?')) return;
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(os, {
      status: 'Em Provisionamento',
      data_provisionamento: null,
      periodo_provisionamento: null,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao devolver a OS para a Produção: ' + explicarErroDoBanco(error)); return; }
    setModalAceiteSAC(null);
    fetchOrdens();
  };

  // SAC aprova orçamento de verificação presencial → Produção atribui técnico
  // (unificado com o caminho Remota: os dois passam por "Aguardando Início"
  // antes de iniciar o trabalho de fato, em vez de pular direto pra execução).
  const aprovarOrcamentoPresencial = async (os: OrdemSac) => {
    if (!await confirmar(`Confirmar aprovação do orçamento de manutenção pelo cliente — ${os.numero_os}?`)) return;
    const agora = new Date().toISOString();
    const { error } = await gravarOSSeNaEtapa(os, {
      status: 'Aguardando Início',
      aprovado: true,
      data_aprovacao: agora,
      atualizado_em: agora,
    });
    if (error) { alert('Erro ao registrar a aprovação: ' + explicarErroDoBanco(error)); return; }
    fetchOrdens();
  };

  // SAC edita orçamento que veio da Produção (Presencial — Aguardando Aprovação
  // Cliente, ou renegociação em Manutenção Concluída/revisão pendente). Ao
  // salvar, também resolve uma eventual revisão pendente (ver salvarConclusao
  // em ProducaoTab.tsx): a Adaptação fica livre pra concluir de novo.
  const salvarEdicaoOrcProd = async () => {
    if (!modalOrcProd) return;
    if (!orcProdItens.length) { alert('Adicione ao menos um item!'); return; }
    const total = orcProdItens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0), 0);
    const agora = new Date().toISOString();
    const { error } = await supabase.from('sac_ordens_servico').update({
      itens_cotacao: orcProdItens,
      valor_orcamento: total,
      revisao_pendente: false,
      valor_orcamento_revisado: null,
      itens_revisados: null,
      atualizado_em: agora,
    }).eq('id', modalOrcProd.id);
    if (error) { alert('Erro ao salvar o orçamento: ' + explicarErroDoBanco(error)); return; }
    setModalOrcProd(null); setOrcProdItens([]);
    fetchOrdens();
  };

  // SAC envia a OS concluída para o Fiscal, registrando o nº de série de
  // cada item instalado (mesma lista de materiais_utilizados, agora com o
  // campo numero_serie preenchido) → Fiscal passa a enxergar essa OS.
  const enviarParaFiscal = async () => {
    const os = modalEnviarFiscal!;
    if (!os) return;
    const agora = new Date().toISOString();
    // S2 (27/10/2026): grava o dia do envio (o Fiscal conta o tempo dele daqui) e só pega se a OS ainda espera o envio (outra pessoa pode ter enviado); a linha devolvida confirma
    const { data: gravadas, error } = await supabase.from('sac_ordens_servico').update({
      materiais_utilizados: fiscalItens,
      status: STATUS_AGUARDANDO_NOTA,
      data_envio_fiscal: agora,
      atualizado_em: agora,
    }).eq('id', os.id).eq('status', 'Aguardando Envio Fiscal').select('id');
    if (error) { alert('Erro ao enviar para o Fiscal: ' + explicarErroDoBanco(error)); return; }
    if (!gravadas?.length) { alert('A OS já não está esperando o envio ao Fiscal (outra pessoa pode ter enviado). A lista foi atualizada.'); setModalEnviarFiscal(null); setFiscalItens([]); fetchOrdens(); return; }
    setModalEnviarFiscal(null); setFiscalItens([]);
    fetchOrdens();
  };

  // A5 (03/11/2026, decidido com o usuário): a entrega do veículo colhe a mesma prova da do Laboratório — nome de quem recebeu, fotos (opcionais) e assinatura (obrigatória) — e usa o mesmo formulário
  // (`saidaForm`, `fotosSaidaFiles`): só uma janela de entrega fica aberta por vez. Antes pedia só o nome.
  const liberarEntregaVeicular = (os: OrdemSac) => {
    setSaidaForm({ nome: '', sig: null }); setFotosSaidaFiles([]);
    setModalEntregaVeic(os);
  };

  const confirmarEntregaVeicular = async () => {
    const nome = saidaForm.nome.trim();
    if (!nome) { alert('Informe o nome de quem recebeu o veículo!'); return; }
    const os = modalEntregaVeic!;
    const prova = await subirProvaDaEntrega(os, saidaForm.sig, fotosSaidaFiles);
    if (!prova) return;
    const agora = new Date().toISOString();
    // só pega se a OS ainda está na etapa que a janela viu (outra pessoa pode ter entregado); a linha devolvida confirma
    const { data: gravadas, error } = await supabase.from('sac_ordens_servico').update({
      status: 'Entregue',
      data_saida: agora,
      nome_retirada_saida: nome,
      assinatura_saida_url: prova.assinatura,
      fotos_saida: prova.fotos,
      atualizado_em: agora,
    }).eq('id', os.id).eq('status', os.status!).select('id');
    if (error) { alert('Erro ao registrar a entrega do veículo: ' + explicarErroDoBanco(error)); return; }
    if (!gravadas?.length) { alert('A OS já não está esperando a entrega (outra pessoa pode ter entregado). A lista foi atualizada.'); setModalEntregaVeic(null); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE',
      oldRow: { status: os.status }, newRow: { status: 'Entregue' }, user: currentUser });
    setModalEntregaVeic(null); setSaidaForm({ nome: '', sig: null }); setFotosSaidaFiles([]);
    fetchOrdens();
  };

  // Upload genérico de arquivo
  const uploadArquivo = async (file: File, pasta: string): Promise<{nome:string;url:string;tipo:string}|null> => {
    const path = `sac/${pasta}/${Date.now()}_${nomeSeguroDeArquivo(file.name)}`;
    const { valor, erro: error } = await enviarArquivoPrivado(path, file, 'application/octet-stream');   // bucket privado (B2, 26/11/2026)
    if (error || !valor) { registrarFalhaDeEnvio(error, file); return null; }
    return { nome: file.name, url: valor, tipo: file.type };
  };

  // Etapa 7.27 (01/10/2026): devolve true se anexou. Arquivo que não subia era descartado em silêncio e a gravação recusada seguia como se tivesse dado certo (a janela limpava a seleção e dizia que
  // tinha enviado). Agora, se um arquivo não sobe ou a gravação é recusada, avisa e NADA é anexado: a seleção fica como está para tentar de novo.
  const anexarArquivos = async (os: OrdemSac, files: File[]): Promise<boolean> => {
    if (!files.length) return false;
    setAnexosSendoUpload(true);
    const existentes: ArquivoDaOS[] = Array.isArray(os.arquivos_os) ? os.arquivos_os : [];
    const novos: ArquivoDaOS[] = [];
    for (const f of files) {
      const result = await uploadArquivo(f, `os_${os.numero_os.replace('/','_')}/arquivos`);
      if (!result) { alert(`Falha ao enviar o arquivo "${f.name}": ${motivoDoUltimoEnvio()}\n\nNenhum arquivo foi anexado: corrija e tente de novo, ou tire o arquivo da lista.`); setAnexosSendoUpload(false); return false; }
      novos.push(result);
    }
    const { error } = await supabase.from('sac_ordens_servico').update({
      arquivos_os: [...existentes, ...novos],
      atualizado_em: new Date().toISOString(),
    }).eq('id', os.id);
    setAnexosSendoUpload(false);
    if (error) { alert('Erro ao anexar os arquivos: ' + explicarErroDoBanco(error)); return false; }
    fetchOrdens();
    return true;
  };

  // ── NOVO EQUIPAMENTO ──────────────────────────────────────────────────────
  const salvarEquipamento = async () => {
    if (!novoEquip.trim()) return;
    const { error } = await supabase.from('sac_equipamentos').insert([{ nome: novoEquip.trim() }]);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    await fetchEquipamentos();
    setForm(f => ({ ...f, equipamento_nome: novoEquip.trim() }));
    setNovoEquip(''); setModalNovoEquip(false);
  };

  // Define/troca a empresa de uma OS já aberta (as antigas não têm).
  const trocarEmpresaOS = async (os: OrdemSac) => {
    const nova = os.empresa === 'ACN' ? 'DETECH' : 'ACN';
    const pergunta = os.empresa
      ? `Trocar a empresa da ${os.numero_os} de ${os.empresa} para ${nova}?`
      : `Definir a empresa da ${os.numero_os}.

OK = ACN   |   Cancelar = DETECH`;
    let escolhida = nova;
    if (os.empresa) { if (!await confirmar(pergunta)) return; }
    else escolhida = await confirmar(pergunta) ? 'ACN' : 'DETECH';
    const { error } = await supabase.from('sac_ordens_servico')
      .update({ empresa: escolhida, atualizado_em: new Date().toISOString() }).eq('id', os.id);
    if (error) { alert('Erro ao salvar a empresa: ' + explicarErroDoBanco(error)); return; }
    setOrdens(prev => prev.map((x) => x.id === os.id ? { ...x, empresa: escolhida } : x));
  };

  // ── FILTROS ───────────────────────────────────────────────────────────────
  const ordensFiltradas = ordens.filter(o => {
    if (filtroStatus && o.status !== filtroStatus) return false;
    if (filtroTipo && o.tipo_servico !== filtroTipo) return false;
    if (filtroAvaliacao === 'Remota' && o.tipo_avaliacao !== 'Remota') return false;
    if (filtroAvaliacao === 'Presencial' && o.tipo_avaliacao !== 'Presencial') return false;
    if (filtroAvaliacao === 'Veicular' && !o.is_manutencao_veicular) return false;
    if (filtroEmpresa === 'sem' && o.empresa) return false;
    if (filtroEmpresa && filtroEmpresa !== 'sem' && o.empresa !== filtroEmpresa) return false;
    // S4 (29/10/2026): a OS cancelada sai da lista e do quadro (era por isso que a lista só crescia); só aparece quando se filtra pelo status "Cancelada"
    if (o.status === STATUS_OS_CANCELADA && filtroStatus !== STATUS_OS_CANCELADA) return false;
    if (filtroQuem && quemTemQueAgir(o)?.quem !== filtroQuem) return false;
    if (filtroParada && !osParada(o, Number(filtroParada))) return false;
    if (busca) return combinaBusca([o.numero_os, o.cliente_nome, o.equipamento_nome], busca);
    return true;
  });
  const canceladasFora = ordens.filter((o) => o.status === STATUS_OS_CANCELADA).length;

  // KANBAN, "só pela etapa de trabalho" (escolha do usuário em pergunta clicável, 05/10/2026). S5 (29/10/2026): ganhou a coluna "No Fiscal / aguardando entrega", para a OS faturada não parecer terminada.
  // A regra de qual coluna é de cada etapa mora em SacFluxo.ts (`colunaDoQuadro`); Reprovado e Cancelada ficam FORA do quadro (vê-se na lista, no filtro de status).
  const colunaKanban = colunaDoQuadro;
  const COLUNAS_KANBAN = COLUNAS_DO_QUADRO;
  const reprovadasFiltradas = ordensFiltradas.filter(o => colunaKanban(o.status!) === null).length;
  // Lote no quadro (07/10/2026, decidido com o usuário): as OS de um mesmo lote viram UM card, que fica na etapa da OS mais atrasada (pendente antes de em andamento antes do Fiscal antes de concluído);
  // ao abrir o lote aparecem as OS, cada uma com o seu status e as suas ações. OS sem lote seguem como cards próprios.
  const ORDEM_COLUNA: Record<string, number> = { pendente: 0, andamento: 1, fiscal: 2, concluido: 3 };
  const itensDaColuna = (colId: string) => {
    const vistos = new Set<string>(); const itens: ItemDoQuadro[] = [];
    for (const o of ordensFiltradas) {
      const c = colunaKanban(o.status!); if (c === null) continue;
      if (!o.lote_id) { if (c === colId) itens.push({ tipo: 'os', o }); continue; }
      if (vistos.has(o.lote_id)) continue; vistos.add(o.lote_id);
      const oss = ordensFiltradas.filter(x => x.lote_id === o.lote_id && colunaKanban(x.status!) !== null);
      const atrasada = Object.keys(ORDEM_COLUNA).sort((a, b) => ORDEM_COLUNA[a] - ORDEM_COLUNA[b]).find(k => oss.some(x => colunaKanban(x.status!) === k));
      if (atrasada === colId) itens.push({ tipo: 'lote', id: o.lote_id, oss });
    }
    return itens;
  };
  const renderCardLote = (item: Extract<ItemDoQuadro, { tipo: 'lote' }>) => {
    const aberto = lotesAbertos.has(item.id);
    const primeira = item.oss[0];
    const porStatus = Object.entries(item.oss.reduce((a: Record<string, number>, x) => ({ ...a, [x.status!]: (a[x.status!] || 0) + 1 }), {}));
    const naoLida = item.oss.some((x) => ordensNaoLidas.has(String(x.id)));
    return (
      <div key={'lote-' + item.id} className={'acn-kb-card acn-kb-lote' + (naoLida ? ' nova' : '')}>
        <div className="acn-kb-topo"><strong className="acn-forte">Lote · {item.oss.length} OS</strong><Selo familia="marca" ponto={false}>Lote</Selo></div>
        {primeira.cliente_nome && <div className="acn-fraco">{primeira.cliente_nome}</div>}
        <div className="acn-kb-equip">{item.oss.map((x) => x.numero_os).join(' · ')}</div>
        <div className="acn-kb-meta">{porStatus.map(([st, n]) => <Selo key={st} familia={FAMILIA_STATUS_SAC[st] || 'neutro'}>{n}× {st}</Selo>)}</div>
        <Botao pequeno variante="discreto" icone={aberto ? mdiChevronUp : mdiChevronDown} aria-expanded={aberto}
          onClick={() => setLotesAbertos(s => { const n = new Set(s); if (n.has(item.id)) n.delete(item.id); else n.add(item.id); return n; })}>
          {aberto ? 'Fechar o lote' : 'Abrir o lote'}
        </Botao>
        {/* 30/10/2026: o lote atendido fora da fábrica se registra de uma vez (a janela traz todas as OS do lote que ainda podem ser registradas, já marcadas) */}
        {item.oss.some((x) => podeRegistrarAtendimentoRealizado(x)) && (
          <Botao pequeno icone={mdiCheckCircleOutline} title="O serviço deste lote já foi feito fora da fábrica: registra a data, quem fez e o que foi feito, e as OS vão para Concluído"
            onClick={() => abrirRegistroDeAtendimento(item.oss.find((x) => podeRegistrarAtendimentoRealizado(x))!, true)}>Registrar atendimento já realizado</Botao>
        )}
        {/* M4 (03/11/2026): a mesma passagem (seguir sem cotação, iniciar a execução, voltar, cancelar…) para as OS marcadas do lote, em vez de uma por uma */}
        {passagensEmLote(item.oss).length > 0 && (
          <Botao pequeno icone={mdiArrowRight} title="Aplica o mesmo passo a várias OS deste lote de uma vez (seguir sem cotação, iniciar a execução, voltar uma etapa, cancelar…)"
            onClick={() => abrirPassagemEmLote(item.oss[0])}>Passar as OS do lote…</Botao>
        )}
        {aberto && (
          <div className="acn-kb-lote-lista">
            {item.oss.map((o) => (
              <div key={o.id} className="acn-kb-lote-os">
                <div className="acn-kb-topo"><strong className="acn-forte">{o.numero_os}</strong><EtiquetaEmpresaOS os={o} onTrocar={trocarEmpresaOS} /><SeloPvDaOS os={o} /><SeloTelecomDaOS os={o} /><SeloFichaDaOS os={o} numero={numerosFichas[o.garantia_id!]} onAbrir={abrirFichaDaOS} /></div>
                <div className="acn-kb-equip">{o.equipamento_nome}{o.modelo ? ' · ' + o.modelo : ''}{o.numero_serie ? ' · SN ' + o.numero_serie : ''}</div>
                <div className="acn-kb-meta"><Selo familia={FAMILIA_STATUS_SAC[o.status!] || 'neutro'}>{o.status}</Selo></div>
                <QuemAgeDaOS os={o} /><BarraDaOS os={o} />
                <div className="acn-acoes-linha quebra">{renderAcoes(o)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };
  // o mesmo valor que a lista mostra: o do orçamento, ou a soma dos itens da cotação
  const valorDaOS = (o: OrdemSac) => {
    const v = Number(o.valor_orcamento) || 0;
    const itensTotal = Array.isArray(o.itens_cotacao) && o.itens_cotacao.length
      ? o.itens_cotacao.reduce((acc: number, i: ItemSac) => acc + (Number(i.quantidade) || 1) * (Number(i.valor_unitario) || 0), 0) : 0;
    return v > 0 ? v : (itensTotal > 0 ? itensTotal : null);
  };

  const fmtDt  = fmtDataSAC;
  const fmtVal = (v: unknown) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits:2 })}` : '—';

  // ── AÇÕES POR STATUS ──────────────────────────────────────────────────────
  // Etapa 12d3 (01/10/2026): só aparência. Os textos, a ordem e o que cada botão faz são os de antes; cada botão ganha ícone e a variante pela importância:
  // o passo que a OS espera do SAC naquele status é o botão cheio (primário) e recusar é vermelho vazado. Escolha do usuário em 01/10/2026 (com a lista real medida: tudo à vista deixava
  // a lista 60% mais alta, de 1.590 para 2.593 px): o que TODA OS tem — Resp., Financeiro, Anexar e PDF — vai para o menu ⋯ da linha, como no PCP, no Fiscal e na Produção; o Acomp. fica à vista.
  const renderAcoes = (os: OrdemSac) => {
    const btns = [
      // Botão de acompanhamento — sempre visível em qualquer status
      <Botao key="acomp" pequeno icone={mdiMessageTextOutline}
        onClick={()=>setModalAcomp(os)}>Acompanhamento</Botao>,
    ];
    const eh = os.is_manutencao_veicular;

    // ── FLUXO VEICULAR ──────────────────────────────────────────────────────
    if (eh) {
      // Orçamento revisado durante a execução (itens não bateram com o
      // aprovado) → SAC negocia com o cliente e resolve, independente do
      // status atual (a OS fica parada em Em Execução até isso ser resolvido).
      if (os.revisao_pendente) {
        const itensRevisao = Array.isArray(os.itens_revisados) && os.itens_revisados.length > 0
          ? os.itens_revisados.map((i) => ({...i}))
          : Array.isArray(os.itens_cotacao) && os.itens_cotacao.length > 0
            ? os.itens_cotacao.map((i) => ({...i}))
            : [{codigo:'',descricao:'',quantidade:1,valor_unitario:0}];
        btns.push(
          <Botao key="revisao" pequeno variante="perigo" icone={mdiRefresh}
            onClick={()=>{ setOrcProdItens(itensRevisao); setOrcProdModo('editar'); setModalOrcProd(os); }}>
            Resolver Revisão ({fmtVal(os.valor_orcamento_revisado)})
          </Botao>
        );
      }
      // Em Cotação de uma OS SEM cobrança (garantia que nasceu antes da regra): não há cotação; só seguir para o atendimento
      if (cotacaoSemSentido(os)) {
        btns.push(
          <Botao key="semcot" pequeno variante="primario" icone={mdiArrowRight} onClick={()=>seguirSemCotacao(os)}>Seguir sem cotação</Botao>
        );
      }
      // Remota: Em Cotação → SAC insere itens e envia cotação
      if (os.status === 'Em Cotação' && !cotacaoSemSentido(os)) {
        btns.push(
          <Botao key="itens" pequeno icone={mdiClipboardListOutline}
            onClick={()=>{ setLocalItens(Array.isArray(os.itens_cotacao)&&os.itens_cotacao.length>0?os.itens_cotacao.map((i)=>({...i})):[{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]); setHorasCobradas(os.horas_cobradas_cotacao!=null?String(os.horas_cobradas_cotacao):''); setModalItens(os); }}>
            Itens
          </Botao>,
          <Botao key="enviar" pequeno variante="primario" icone={mdiSendOutline}
            onClick={()=>{ if(!(os.itens_cotacao?.length>0)){alert('Adicione os itens antes de enviar!');return;} enviarCotacaoCliente(os); }}>
            Enviar Cotação
          </Botao>
        );
      }
      // Aguardando Aprovação Cliente → SAC registra resposta do cliente
      if (os.status === 'Aguardando Aprovação Cliente') {
        if (os.tipo_avaliacao === 'Remota' && !os.data_chegada_veiculo) {
          // Remota: cotação aguardando → aprovação envia para Produção provisionar
          btns.push(
            <Botao key="aprov" pequeno variante="primario" icone={mdiCheck} onClick={()=>aprovarCotacao(os)}>Aprovado</Botao>,
            <Botao key="repr" pequeno variante="perigo-sec" icone={mdiClose} onClick={()=>recusarCotacao(os)}>Recusado</Botao>
          );
        } else {
          // Presencial: orçamento de verificação aguardando → aprovação inicia manutenção
          btns.push(
            <Botao key="ver" pequeno icone={mdiEyeOutline}
              onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)?os.itens_cotacao.map((i)=>({...i})):[]); setOrcProdModo('ver'); setModalOrcProd(os); }}>
              Ver orçamento
            </Botao>,
            <Botao key="edit" pequeno icone={mdiPencilOutline}
              onClick={()=>{ setOrcProdItens(Array.isArray(os.itens_cotacao)&&os.itens_cotacao.length>0?os.itens_cotacao.map((i)=>({...i})):[{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]); setOrcProdModo('editar'); setModalOrcProd(os); }}>
              Editar
            </Botao>,
            <Botao key="aprov" pequeno variante="primario" icone={mdiCheck} onClick={()=>aprovarOrcamentoPresencial(os)}>Aprovado</Botao>,
            <Botao key="repr" pequeno variante="perigo-sec" icone={mdiClose} onClick={()=>recusarCotacao(os)}>Recusado</Botao>
          );
        }
      }
      // Aguardando Aceite SAC → SAC confirma ou rejeita data definida pela Produção
      if (os.status === 'Aguardando Aceite SAC') {
        btns.push(
          <Botao key="aceite" pequeno variante="primario" icone={mdiClipboardCheckOutline}
            onClick={()=>setModalAceiteSAC(os)}>
            Aceite SAC
          </Botao>
        );
      }
      // S5 (29/10/2026): saiu o atalho de "Manutenção Concluída" (Entrega e Renegociar): nada mais grava esse status (a Produção grava "Em Execução" e a OS segue pelo Fiscal),
      // e o atalho entregaria a OS sem passar por eles. Nenhuma OS estava nesse status.
      // Concluído (OS veicular): SEM cobrança → SAC entrega o veículo, não vai ao Fiscal; COBRADA → SAC envia ao Fiscal (S2)
      if (os.status === 'Concluído') {
        btns.push(osSemCobranca(os)
          ? <Botao key="entrega0" pequeno variante="primario" icone={mdiTruckDeliveryOutline} title="Pede o nome de quem recebeu o veículo, as fotos e a assinatura" onClick={()=>liberarEntregaVeicular(os)}>Entrega — assinatura e fotos</Botao>
          : <Botao key="fiscal0" pequeno variante="primario" icone={mdiSendOutline} title="Pede o valor e o CPF ou CNPJ da nota" onClick={()=>setModalFiscalOS(os)}>Enviar ao Fiscal — valor e CPF/CNPJ</Botao>);
      }
      // Aguardando Envio Fiscal → SAC informa nº de série dos itens e envia ao Fiscal
      if (os.status === 'Aguardando Envio Fiscal') {
        btns.push(
          <Botao key="envfiscal" pequeno variante="primario" icone={mdiSendOutline}
            onClick={()=>{
              const itens = Array.isArray(os.materiais_utilizados) && os.materiais_utilizados.length > 0
                ? os.materiais_utilizados.map((i) => ({...i}))
                : [{codigo:'',descricao:'',quantidade:1,valor_unitario:0,numero_serie:''}];
              setFiscalItens(itens); setModalEnviarFiscal(os);
            }}>
            Enviar ao Fiscal — informar seriais
          </Botao>
        );
      }
      // Aguardando Emissão NF → sem ação do SAC, Fiscal que emite
      if (os.status === 'Aguardando Emissão NF') {
        btns.push(<span key="nf" className="acn-fraco acn-sac-espera">Aguardando Fiscal</span>);
      }
      // Faturada - Aguardando Entrega → SAC entrega o veículo
      if (os.status === 'Faturada - Aguardando Entrega') {
        btns.push(
          <Botao key="entrega2" pequeno variante="primario" icone={mdiTruckDeliveryOutline} title="Pede o nome de quem recebeu o veículo, as fotos e a assinatura" onClick={()=>liberarEntregaVeicular(os)}>Entrega — assinatura e fotos</Botao>
        );
      }
      // Reprovado veicular → reavaliar
      if (os.status === 'Reprovado') {
        btns.push(
          <Botao key="reaval" pequeno icone={mdiRefresh}
            onClick={async ()=>{ if(await confirmar(`Reabrir ${os.numero_os}?`)) { const { error } = await gravarOSSeNaEtapa(os, {status:os.tipo_avaliacao==='Remota'?'Em Cotação':'Em Provisionamento',aprovado:null,motivo_reprovacao:null,atualizado_em:new Date().toISOString()}); if (error) { alert('Erro ao reabrir a OS: ' + explicarErroDoBanco(error)); return; } fetchOrdens(); } }}>
            Reavaliar
          </Botao>
        );
      }
    } else {
      // ── FLUXO LAB (padrão) ────────────────────────────────────────────────
      // Orçamento finalizado pelo Lab → SAC envia ao cliente
      if (os.status === 'Orçamento Pronto')
        btns.push(
          <Botao key="enviar" pequeno variante="primario" icone={mdiSendOutline}
            onClick={()=>{ setModalOrc(os); setOrcForm({ valor: os.valor_orcamento ? String(os.valor_orcamento) : '', condicoes: os.condicoes_pagamento || '' }); }}>
            Enviar
          </Botao>
        );

      // Cliente respondendo o orçamento enviado
      if (os.status === 'Orç. Enviado')
        btns.push(
          <Botao key="aprov" pequeno variante="primario" icone={mdiCheck} onClick={()=>{setModalAprov(os);setAprovForm({nome:'',sig:null,data_entrega:''});}}>Aprovar</Botao>,
          <Botao key="repr" pequeno variante="perigo-sec" icone={mdiClose} onClick={()=>{setModalRepr(os);setReprForm({motivo:'',data_retirada:'',nome_retirada:''});}}>Reprovar</Botao>
        );

      // Reprovado — reagendar / reavaliar
      if (os.status === 'Reprovado')
        btns.push(
          <Botao key="reaval" pequeno icone={mdiRefresh}
            onClick={async ()=>{ if(await confirmar(`Reabrir OS ${os.numero_os} para novo orçamento?`)) { const { error } = await gravarOSSeNaEtapa(os, {status:'Diagnóstico',aprovado:null,motivo_reprovacao:null,atualizado_em:new Date().toISOString()}); if (error) { alert('Erro ao reabrir a OS: ' + explicarErroDoBanco(error)); return; } fetchOrdens(); } }}>
            Reavaliar
          </Botao>
        );

      // S3 (29/10/2026): a OS lançada pelo card do CRM já vem vendida e vai direto para a execução. Com o Laboratório, o SAC só acompanha; quando é "o SAC conclui", o botão é dele
      if (podeConcluirPeloSac(os))
        btns.push(<Botao key="concluir" pequeno variante="primario" icone={mdiCheck} onClick={()=>concluirOsPeloSac(os)}>Concluir OS</Botao>);
      if (estaComOLaboratorio(os))
        btns.push(<span key="comlab" className="acn-fraco acn-sac-espera">{os.status === 'Aprovado' ? 'Aguardando o Laboratório iniciar' : 'Em execução no Laboratório'}</span>);

      // Lab concluiu o reparo → OS COBRADA vai ao Fiscal (S2, 27/10/2026); SEM cobrança → SAC faz a entrega
      if (os.status === 'Concluído')
        btns.push(osSemCobranca(os)
          ? <Botao key="saida" pequeno variante="primario" icone={mdiTruckDeliveryOutline} title="Pede o nome de quem recebeu, as fotos e a assinatura" onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});setFotosSaidaFiles([]);}}>Entrega — assinatura e fotos</Botao>
          : <Botao key="fiscal" pequeno variante="primario" icone={mdiSendOutline} title="Pede o valor e o CPF ou CNPJ da nota" onClick={()=>setModalFiscalOS(os)}>Enviar ao Fiscal — valor e CPF/CNPJ</Botao>
        );
      // no Fiscal: sem ação do SAC; a nota emitida devolve a OS para a entrega
      if (os.status === 'Aguardando Emissão NF')
        btns.push(<span key="nf" className="acn-fraco acn-sac-espera">Aguardando Fiscal</span>);
      if (os.status === 'Faturada - Aguardando Entrega')
        btns.push(
          <Botao key="saida2" pequeno variante="primario" icone={mdiTruckDeliveryOutline} title="Pede o nome de quem recebeu, as fotos e a assinatura" onClick={()=>{setModalSaida(os);setSaidaForm({nome:'',sig:null});setFotosSaidaFiles([]);}}>Entrega — assinatura e fotos</Botao>
        );
    }

    // Menu ⋯ com o que toda OS tem. Alterar responsável: disponível enquanto a OS não estiver encerrada
    // M2 (03/11/2026): o menu tinha até 12 itens misturados; agora três grupos (Dados da OS, Mover a OS, Encerrar a OS), o cancelamento por último e em vermelho. A ordem dentro de cada grupo é a de antes.
    const GRUPOS_DO_MENU = ['Dados da OS', 'Mover a OS', 'Encerrar a OS'];
    btns.push(<MenuAcoes key="mais" rotulo="Mais ações da OS" itens={[
      { grupo: 'Dados da OS', rotulo: 'Responsável', titulo: 'Alterar o responsável da OS', icone: mdiAccountEditOutline, oculto: ['Entregue','Cancelada'].includes(os.status!),
        onClick: ()=>{ setEditRespOSNome(os.responsavel_nome||''); setModalEditRespOS(os); } },
      { grupo: 'Dados da OS', rotulo: 'Previsão de chegada', titulo: 'Informar ou mudar o dia em que o veículo deve chegar à fábrica (aparece no Calendário)', icone: mdiCalendarClock,
        oculto: !(os.is_manutencao_veicular && os.tipo_avaliacao !== 'Remota' && !os.data_chegada_veiculo) || ['Entregue','Cancelada'].includes(os.status!),
        onClick: ()=>{ setPrevisaoNova(String(os.previsao_chegada_veiculo || '').slice(0,10)); setModalPrevisao(os); } },
      { grupo: 'Dados da OS', rotulo: 'Financeiro', titulo: 'Valor total, mão de obra e data de faturamento', icone: mdiCurrencyUsd,
        onClick: ()=>{setFinanceiroForm({valor_total:os.valor_total??'',valor_mao_de_obra:os.valor_mao_de_obra??''});setModalFinanceiro(os);} },
      { grupo: 'Dados da OS', rotulo: 'Compras', titulo: 'Compras desta OS: ver o andamento e solicitar uma nova ao Compras (fica ligada à OS)', icone: mdiCartOutline, onClick: ()=>setComprasOS(os) },
      // qualquer pessoa pede (decidido em 22/11/2026): película, plotagem, pintura, lavagem e afins feitos por quem é de fora; o pedido fica ligado a esta OS e o quadro está em Serviços de terceiros
      { grupo: 'Dados da OS', rotulo: 'Serviço de terceiro', titulo: 'Pedir um serviço feito por quem é de fora (película, pintura, lavagem…), ligado a esta OS', icone: mdiAccountWrenchOutline, oculto: os.status === 'Cancelada', onClick: ()=>setTerceiroOS(os) },
      { grupo: 'Dados da OS', rotulo: 'Anexar', titulo: 'Anexar arquivos à OS', icone: mdiPaperclip, onClick: ()=>{setAnexarFiles([]);setModalAnexar(os);} },
      { grupo: 'Dados da OS', rotulo: 'PDF', titulo: 'Gerar o PDF da OS', icone: mdiPrinterOutline, onClick: ()=>gerarPdfOS(os) },
      // S2: a OS cobrada concluída pode sair SEM nota só com um motivo (cortesia): vira "sem cobrança" e segue para a entrega. É a saída de exceção; o caminho normal é "Enviar ao Fiscal"
      { grupo: 'Encerrar a OS', rotulo: 'Entregar sem nota (cortesia)', titulo: 'A OS concluída não será faturada: pede o motivo, passa a valer como sem cobrança e segue para a entrega', icone: mdiCloseCircleOutline, oculto: !(os.status === 'Concluído' && !osSemCobranca(os)), onClick: ()=>entregarSemNota(os) },
      // Telecom (03/12/2026): marcar ou tirar a marca de que o atendimento em campo é do Telecom (sem mexer na etapa da OS)
      { grupo: 'Dados da OS', rotulo: os.atendimento_setor === 'Telecom' ? 'Tirar a marca do Telecom' : 'Atendimento é do Telecom', titulo: os.atendimento_setor === 'Telecom' ? 'Tira a OS da aba Campo do Telecom' : 'Marca que o atendimento em campo desta OS é do Telecom: ela passa a aparecer na aba Campo, junto das viagens', icone: mdiAccessPoint, oculto: ['Entregue','Cancelada'].includes(os.status!), onClick: ()=>marcarAtendimentoDoTelecom(os) },
      { grupo: 'Dados da OS', rotulo: 'Copiar OS', titulo: 'Abrir a Nova OS já preenchida com os dados desta OS, para criar várias iguais (cada uma com o seu número)', icone: mdiContentCopy, onClick: ()=>copiarOS(os) },
      // S4 (29/10/2026): o fim da OS desistida, duplicada ou criada errada; some do quadro e da lista, com o motivo guardado
      { grupo: 'Encerrar a OS', perigo: true, rotulo: 'Cancelar OS', titulo: 'Cancela a OS (pede o motivo, que fica no histórico); a demanda aberta do setor recebe um recado e o setor é avisado', icone: mdiCloseCircleOutline, oculto: !podeCancelarOS(os), onClick: ()=>cancelarOS(os) },
      // Mover a OS entre as etapas (29/10/2026): os passos que o SAC pode fazer agora (avançar onde é ele quem age, voltar uma etapa); o mesmo que arrastar o cartão no quadro, e serve no celular
      // M4 (03/11/2026): a OS que faz parte de um lote pode passar junto com as irmãs
      { grupo: 'Mover a OS', rotulo: 'Passar as OS do lote…', titulo: 'Aplica o mesmo passo a várias OS deste lote de uma vez (seguir sem cotação, iniciar a execução, voltar uma etapa, cancelar…)', icone: mdiArrowRight, oculto: !os.lote_id || ordens.filter((x) => x.lote_id === os.lote_id).length < 2 || !passagensEmLote(ordens.filter((x) => x.lote_id === os.lote_id)).length, onClick: () => abrirPassagemEmLote(os) },
      ...movimentosDaOS(os).filter((m) => m.tipo !== 'cancelar').map((m) => ({
        grupo: 'Mover a OS', rotulo: m.menu || (m.tipo === 'voltar' ? m.rotulo : `Mover para ${m.para}`), titulo: `${m.rotulo}. ${m.ajuda}`, icone: m.tipo === 'voltar' ? mdiRefresh : m.processo === 'registrar_realizado' ? mdiCheckCircleOutline : mdiArrowRight, onClick: () => executarMovimento(os, m),
      })),
    ].sort((a, b) => GRUPOS_DO_MENU.indexOf(a.grupo) - GRUPOS_DO_MENU.indexOf(b.grupo))} />);
    return btns;
  };

  // S3 (29/10/2026): o SAC conclui a OS que ele mesmo executa (lançada pelo card do CRM com "O SAC conclui"). A gravação só pega se a OS ainda está "Em Execução": duas pessoas não concluem a mesma OS.
  // Concluída, a OS cobrada ganha o botão "Enviar ao Fiscal" (S2), que confere o valor e o CPF/CNPJ da nota.
  const concluirOsPeloSac = async (os: OrdemSac) => {
    if (!await confirmar(`Concluir a ${os.numero_os}? O serviço foi executado; a OS segue para o Fiscal (botão "Enviar ao Fiscal").`)) return;
    const agora = new Date().toISOString();
    const { data, error } = await supabase.from('sac_ordens_servico')
      .update({ status: 'Concluído', data_finalizacao_execucao: agora, atualizado_em: agora })
      .eq('id', os.id).eq('status', 'Em Execução').select('id');
    if (error) { alert('Não foi possível concluir a OS: ' + explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { alert(`A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.`); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: 'Em Execução' }, newRow: { status: 'Concluído', data_finalizacao_execucao: agora }, user: currentUser });
    fetchOrdens();
  };

  // S4 (29/10/2026): cancelar a OS. Quem tem a aba SAC cancela, sempre com motivo (vai à OS, à auditoria e ao aviso). A OS que já está no Fiscal ou foi entregue não se cancela por aqui. A gravação só pega
  // se a OS ainda está na etapa que a pessoa viu. A demanda ABERTA do Laboratório/Engenharia não é fechada por mim (decisão do usuário): recebe um recado no histórico e o setor é avisado, e ele a encerra.
  // Se a leitura das demandas falhar, o cancelamento não é feito (não se finge que "não há demanda").
  // Telecom (03/12/2026): só a marca muda; a gravação confere a linha devolvida ("ok, 0 linhas" é falha) e deixa o histórico
  const marcarAtendimentoDoTelecom = async (os: OrdemSac) => {
    const novo = os.atendimento_setor === 'Telecom' ? null : 'Telecom';
    const { data, error } = await supabase.from('sac_ordens_servico').update({ atendimento_setor: novo, atualizado_em: new Date().toISOString() }).eq('id', os.id).select('id');
    if (error) { alert('Não foi possível mudar a marca do Telecom: ' + explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { alert(`Não foi possível mudar a marca da ${os.numero_os}: nenhuma linha foi alterada (a OS pode ter sido apagada ou você não tem permissão). Atualize a tela.`); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { atendimento_setor: os.atendimento_setor ?? null }, newRow: { atendimento_setor: novo }, user: currentUser });
    mostrarAviso(novo ? `A ${os.numero_os} agora aparece na aba Campo do Telecom.` : `A ${os.numero_os} saiu da aba Campo do Telecom.`, 'ok');
    fetchOrdens();
  };

  const cancelarOS = async (os: OrdemSac) => {
    const naoPode = motivoQueNaoCancela(os);
    if (naoPode) { alert(naoPode); return; }
    const { data: dem, error: erroDem } = await supabase.from('demandas_setoriais').select('id,setor_destino,status,logs_demanda').eq('sac_os_id', os.id);
    if (erroDem) { alert(`Não foi possível conferir as demandas da ${os.numero_os} (${explicarErroDoBanco(erroDem)}). A OS NÃO foi cancelada: tente de novo.`); return; }
    const abertas = demandasAbertasDaOS(dem || []);
    const motivo = await pedirTexto(`Por que a ${os.numero_os} será cancelada? (desistência do cliente, OS duplicada, aberta por engano...)\n\nO motivo fica na OS e no histórico.`);
    if (motivo === null) return;
    if (!String(motivo).trim()) { alert('Informe o motivo do cancelamento.'); return; }
    const setores = [...new Set(abertas.map((d) => d.setor_destino).filter(Boolean))];
    if (!await confirmar(`Cancelar a ${os.numero_os} (${os.status})?\n\nMotivo: ${String(motivo).trim()}` + (abertas.length ? `\n\nHá ${abertas.length} demanda(s) aberta(s) (${setores.join(', ')}): elas recebem um recado e o setor é avisado, mas quem encerra é o setor.` : ''))) return;
    const agora = new Date().toISOString();
    const campos = camposDoCancelamento(motivo, currentUser, agora);
    const { data, error } = await supabase.from('sac_ordens_servico').update(campos).eq('id', os.id).eq('status', os.status!).select('id');
    if (error) { alert('Não foi possível cancelar a OS: ' + explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { alert(`A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de novo.`); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: os.status }, newRow: campos, user: currentUser });
    const falhas: string[] = [];
    for (const d of abertas) {
      const { error: erroRecado } = await supabase.from('demandas_setoriais').update({ logs_demanda: [...(Array.isArray(d.logs_demanda) ? d.logs_demanda : []), recadoDoCancelamento(os, motivo, currentUser, agora)] }).eq('id', d.id);
      if (erroRecado) falhas.push(`${d.setor_destino}: ${explicarErroDoBanco(erroRecado)}`);
    }
    if (falhas.length) mostrarAviso(`A ${os.numero_os} foi cancelada, mas não foi possível deixar o recado em ${falhas.length} demanda(s): ${falhas.join('; ')}. Avise o setor para encerrar a demanda.`, 'erro');
    fetchOrdens();
  };

  // ── MOVER A OS ENTRE AS ETAPAS (pedido do usuário em 29/10/2026) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Arrastar o cartão para outra coluna do quadro, ou "Mover para…" no menu ⋯. As regras (quais passos o SAC faz: avançar onde é ele quem age e voltar UMA etapa com motivo) estão em SacFluxo.ts,
  // `movimentosDaOS`. O passo que já tinha janela (enviar orçamento, aprovar, reprovar, Fiscal, entrega, cotação, aceite, cancelar) abre a janela de sempre; os que não tinham pedem os dados em `DadosDoMovimentoModal`.
  const reavaliarOS = async (os: OrdemSac) => {
    if (!await confirmar(`Reabrir a ${os.numero_os} para uma nova avaliação?`)) return;
    const para = os.is_manutencao_veicular ? (os.tipo_avaliacao === 'Remota' ? 'Em Cotação' : 'Em Provisionamento') : 'Diagnóstico';
    const { data, error } = await supabase.from('sac_ordens_servico').update({ status: para, aprovado: null, motivo_reprovacao: null, atualizado_em: new Date().toISOString() }).eq('id', os.id).eq('status', 'Reprovado').select('id');
    if (error) { alert('Não foi possível reabrir a OS: ' + explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { alert(`A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada.`); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: 'Reprovado' }, newRow: { status: para }, user: currentUser });
    fetchOrdens();
  };
  const abrirProcessoExistente = (os: OrdemSac, processo: string) => {
    switch (processo) {
      case 'enviar_orcamento': setModalOrc(os); setOrcForm({ valor: os.valor_orcamento ? String(os.valor_orcamento) : '', condicoes: os.condicoes_pagamento || '' }); break;
      case 'aprovar': setModalAprov(os); setAprovForm({ nome: '', sig: null, data_entrega: '' }); break;
      case 'reprovar': setModalRepr(os); setReprForm({ motivo: '', data_retirada: '', nome_retirada: '' }); break;
      case 'enviar_fiscal_lab': setModalFiscalOS(os); break;
      case 'enviar_fiscal_veicular': {
        const itens = Array.isArray(os.materiais_utilizados) && os.materiais_utilizados.length > 0 ? os.materiais_utilizados.map((i) => ({ ...i })) : [{ codigo: '', descricao: '', quantidade: 1, valor_unitario: 0, numero_serie: '' }];
        setFiscalItens(itens); setModalEnviarFiscal(os); break;
      }
      case 'entregar_lab': setModalSaida(os); setSaidaForm({ nome: '', sig: null }); setFotosSaidaFiles([]); break;
      case 'entregar_veicular': liberarEntregaVeicular(os); break;
      case 'cancelar': cancelarOS(os); break;
      case 'concluir_sac': concluirOsPeloSac(os); break;
      case 'enviar_cotacao':
        if (!(os.itens_cotacao?.length > 0)) { alert('Adicione os itens da cotação antes de enviar (botão "Itens" da OS).'); break; }
        enviarCotacaoCliente(os); break;
      case 'aprovar_cotacao': aprovarCotacao(os); break;
      case 'aprovar_orcamento_presencial': aprovarOrcamentoPresencial(os); break;
      case 'recusar_cotacao': recusarCotacao(os); break;
      case 'aceite_sac': setModalAceiteSAC(os); break;
      case 'seguir_sem_cotacao': seguirSemCotacao(os); break;
      case 'reavaliar': reavaliarOS(os); break;
    }
  };
  const executarMovimento = (os: OrdemSac, mov: Movimento) => {
    if (mov.processo === 'registrar_realizado') { abrirRegistroDeAtendimento(os); return; }
    if (movimentoPedeDados(mov.processo)) { setMovDados({ os, mov }); return; }
    abrirProcessoExistente(os, mov.processo);
  };

  // ── REGISTRAR ATENDIMENTO JÁ REALIZADO (pedido do SAC em 30/10/2026; regras em SacFluxo.ts) ──────────────────────────────────────────────────────────────────────────────
  // A janela traz a OS da pessoa e as OS do mesmo lote que também podem ser registradas. Aberta pelo menu da OS, só a dela vem marcada (as outras ela marca se quiser); aberta pelo cartão do lote, todas vêm marcadas.
  // Cada OS é gravada sozinha e só pega se ainda está na etapa que a pessoa viu (duas pessoas não registram a mesma OS); o que falhar é dito pelo número, e as outras seguem. O registro não fecha a demanda aberta do
  // Laboratório (decisão de sempre do SAC): deixa um recado e o setor encerra.
  const abrirRegistroDeAtendimento = (os: OrdemSac, todasDoLote = false) => {
    const irmas = os.lote_id ? ordens.filter((x) => x.lote_id === os.lote_id) : [os];
    const candidatas = irmas.filter((x) => podeRegistrarAtendimentoRealizado(x)).sort((a, b) => String(a.numero_os).localeCompare(String(b.numero_os)));
    if (!candidatas.some((x) => x.id === os.id)) { mostrarAviso(motivoQueNaoRegistraAtendimento(os) || 'Esta OS não pode ser registrada agora.', 'atencao'); return; }
    setRegistroAtend({ candidatas, marcadas: todasDoLote ? candidatas.map((x) => x.id) : [os.id], naoEntram: irmas.length - candidatas.length });
  };
  const registrarAtendimentos = async (dados: DadosDoPasso, escolhidas: OrdemSac[]) => {
    if (registroSalvando) return;
    const n = escolhidas.length;
    if (!await confirmar(`Registrar o atendimento ${n > 1 ? `de ${n} OS` : `da ${escolhidas[0].numero_os}`} como JÁ REALIZADO?\n\nFeito em ${String(dados.data).split('-').reverse().join('/')} por ${String(dados.executor).trim()}. ${n > 1 ? 'As OS vão' : 'A OS vai'} direto para "Concluído", sem passar pela Produção nem pela Qualidade.`)) return;
    setRegistroSalvando(true);
    try {
      const agora = new Date().toISOString();
      const feitas: OrdemSac[] = []; const falhas: string[] = []; const semRecado: string[] = [];
      for (const os of escolhidas) {
        const patch = patchDoRegistroDoAtendimento(os, dados, currentUser, agora);
        const { data, error } = await supabase.from('sac_ordens_servico').update(patch as any).eq('id', os.id).eq('status', os.status!).select('id');   // any-ok: `patch` é montado campo a campo em tempo de execução
        if (error) { falhas.push(`${os.numero_os}: ${explicarErroDoBanco(error)}`); continue; }
        if (!data || data.length === 0) { falhas.push(`${os.numero_os}: já mudou de etapa (outra pessoa mexeu nela)`); continue; }
        feitas.push(os);
        logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: os.status }, newRow: { ...patch, motivo_da_mudanca: 'Atendimento já realizado fora da fábrica' }, user: currentUser });
        const { data: dem, error: erroDem } = await supabase.from('demandas_setoriais').select('id,setor_destino,status,logs_demanda').eq('sac_os_id', os.id);
        if (erroDem) { semRecado.push(`${os.numero_os} (não consegui ler as demandas)`); continue; }
        for (const d of demandasAbertasDaOS(dem || [])) {
          const { error: erroRecado } = await supabase.from('demandas_setoriais').update({ logs_demanda: [...(Array.isArray(d.logs_demanda) ? d.logs_demanda : []), recadoDoRegistro(os, dados, currentUser, agora)] }).eq('id', d.id);
          if (erroRecado) semRecado.push(`${os.numero_os} (demanda de ${d.setor_destino})`);
        }
      }
      if (feitas.length) {
        mostrarAviso(`${feitas.length} OS registrada${feitas.length > 1 ? 's' : ''} como atendimento já realizado e concluída${feitas.length > 1 ? 's' : ''}: ${feitas.map((o) => o.numero_os).join(', ')}.`, 'ok');
      }
      if (falhas.length) mostrarAviso(`Não foi possível registrar: ${falhas.join('; ')}. As outras foram registradas; confira a lista e tente de novo nas que faltam.`, 'erro');
      if (semRecado.length) mostrarAviso(`As OS foram concluídas, mas o recado na demanda do setor não ficou em: ${semRecado.join('; ')}. Avise o setor para encerrar a demanda.`, 'erro');
      setRegistroAtend(null);
      fetchOrdens();
    } finally { setRegistroSalvando(false); }
  };
  // O cartão foi solto numa coluna: sem passo possível, a frase diz por quê; com um, executa; com mais de um, a pessoa escolhe.
  const soltarNaColuna = (colId: string) => {
    const os = ordens.find((x) => x.id === arrastandoId);
    setArrastandoId(null); setColunaSobre(null);
    if (!os) return;
    // várias etapas do SAC ficam DENTRO da mesma coluna ("Em andamento"): soltar na própria coluna oferece os passos dela, sempre pela janela de escolha (um arrasto acidental não executa nada)
    const mesma = colunaDoQuadro(os.status!) === colId;
    const movs = movimentosParaAColuna(os, colId as ColunaDoQuadro);
    if (!movs.length) { if (!mesma) mostrarAviso(porQueNaoVaiParaAColuna(os, colId as ColunaDoQuadro), 'atencao'); return; }
    if (movs.length === 1 && !mesma) executarMovimento(os, movs[0]); else setMovEscolha({ os, movs });
  };
  // Grava os passos da janela de dados. A gravação só pega se a OS ainda está na etapa que a pessoa viu; a demanda aberta do setor recebe um recado (não é fechada por mim); abrir o diagnóstico e
  // seguir como vendida (Laboratório) criam a demanda que a OS precisa para andar. A leitura das demandas que falhar avisa em vermelho (a OS já foi movida).
  // O que acontece com as demandas do setor depois que a OS foi movida: abrir o diagnóstico e seguir como vendida (Laboratório) criam a demanda que a OS precisa para andar; nos outros passos a demanda
  // aberta recebe um recado. Devolve o que não deu certo (a OS já foi movida). Serve ao passo de uma OS e às passagens em lote (M4).
  const efeitosDoMovimento = async (os: OrdemSac, mov: Movimento, dados: DadosDoPasso, agora: string): Promise<string[]> => {
    const falhas: string[] = [];
    const defeito = os.defeito_reclamado || (Array.isArray(os.equipamentos_lista) ? os.equipamentos_lista[0]?.defeito : '') || '';
    let novaDemanda: DemandaSetorialNova | null = null;
    if (mov.processo === 'abrir_diagnostico') {
      novaDemanda = { setor_destino: 'Laboratorio', descricao: `[SAC-DIAG] ${os.numero_os} — ${os.equipamento_nome || '—'} | ${String(defeito).trim() || 'Ver OS'}`, numero_opl: os.numero_os, status: 'Pendente', criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, data_abertura: agora, sac_os_id: os.id, sac_fase: 'diagnostico',
        logs_demanda: [{ texto: 'OS aberta para diagnóstico e elaboração de orçamento (movida pelo SAC).', usuario: currentUser?.nome, hora: agora }] };
    } else if (mov.processo === 'seguir_vendida' && quemExecutaValido(dados?.quem_executa) === 'laboratorio') {
      novaDemanda = demandaDeExecucaoDaOsDoCrm({ numero: os.numero_os, equipamento: os.equipamento_nome!, defeito, usuario: currentUser, agora, osId: os.id });
    }
    if (novaDemanda) {
      const { error: erroNova } = await supabase.from('demandas_setoriais').insert([novaDemanda]);
      if (erroNova) falhas.push(`a demanda para o Laboratório não foi criada (${explicarErroDoBanco(erroNova)})`);
    } else {
      // a OS foi movida por fora da demanda aberta do setor: ela recebe o recado (e o setor decide se a encerra)
      const { data: dem, error: erroDem } = await supabase.from('demandas_setoriais').select('id,setor_destino,status,logs_demanda').eq('sac_os_id', os.id);
      if (erroDem) falhas.push(`não consegui ler as demandas da OS para deixar o recado (${explicarErroDoBanco(erroDem)})`);
      else for (const d of demandasAbertasDaOS(dem || [])) {
        const { error: erroRecado } = await supabase.from('demandas_setoriais').update({ logs_demanda: [...(Array.isArray(d.logs_demanda) ? d.logs_demanda : []), recadoDoMovimento(os, mov, dados, currentUser, agora)] }).eq('id', d.id);
        if (erroRecado) falhas.push(`o recado na demanda de ${d.setor_destino} (${explicarErroDoBanco(erroRecado)})`);
      }
    }
    return falhas;
  };
  const gravarMovimento = async (os: OrdemSac, mov: Movimento, dados: DadosDoPasso) => {
    if (movSalvando) return;
    setMovSalvando(true);
    try {
      const agora = new Date().toISOString();
      const patch = { ...patchDoMovimento(os, mov, dados, agora), atualizado_em: agora };
      const { data, error } = await supabase.from('sac_ordens_servico').update(patch as any).eq('id', os.id).eq('status', os.status!).select('id');   // any-ok: `patch` é montado campo a campo em tempo de execução
      if (error) { alert('Não foi possível mover a OS: ' + explicarErroDoBanco(error)); return; }
      if (!data || data.length === 0) { alert(`A ${os.numero_os} já mudou de etapa (outra pessoa mexeu nela). A lista foi atualizada: confira e tente de novo.`); setMovDados(null); fetchOrdens(); return; }
      logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: os.status }, newRow: { ...patch, motivo_da_mudanca: String(dados?.motivo || '').trim() || undefined }, user: currentUser });
      setMovDados(null);
      const falhas = await efeitosDoMovimento(os, mov, dados, agora);
      if (falhas.length) mostrarAviso(`A ${os.numero_os} foi movida para "${mov.para}", mas não foi possível concluir tudo: ${falhas.join('; ')}. Avise o setor.`, 'erro');
      fetchOrdens();
    } finally { setMovSalvando(false); }
  };

  // ── PASSAGENS EM LOTE (M4, pedido do usuário em 03/11/2026; regras em SacFluxo.ts, `passagensEmLote`) ──────────────────────────────────────────────────────────────────────
  // O SAC escolhe uma passagem, marca as OS do lote e informa os dados uma vez. Cada OS é gravada sozinha e só pega se ainda está na etapa que a pessoa viu (duas pessoas não passam a mesma OS); o que falhar é dito
  // pelo número e as outras seguem. As demandas abertas dos setores recebem o recado de sempre (não são fechadas por mim). No cancelamento a leitura das demandas vem ANTES: se falhar, aquela OS não é cancelada.
  const abrirPassagemEmLote = (os: OrdemSac, passagemInicial?: string) => {
    const irmas = os.lote_id ? ordens.filter((x) => x.lote_id === os.lote_id) : [os];
    if (!passagensEmLote(irmas).length) { mostrarAviso('Nenhuma OS deste lote pode fazer uma passagem em lote agora: o que está com a Produção, a Qualidade ou o Fiscal se move pelo setor.', 'atencao'); return; }
    setPassagemLote({ oss: irmas, inicial: passagemInicial });
  };
  const gravarPassagemEmLote = async (passagem: PassagemEmLote, dados: DadosDoPasso, escolhidas: PassagemEmLote['itens']) => {
    if (passagemSalvando) return;
    const n = escolhidas.length;
    const cancelando = passagem.processo === 'cancelar';
    if (!await confirmar(`${cancelando ? 'CANCELAR' : passagem.rotulo} ${n > 1 ? `em ${n} OS` : `na ${escolhidas[0].os.numero_os}`}?\n\n${escolhidas.map((i) => i.os.numero_os).join(', ')}` + (String(dados?.motivo || '').trim() ? `\n\nMotivo: ${String(dados.motivo).trim()}` : '') + (cancelando ? '\n\nElas saem do quadro e da lista; a demanda aberta de cada uma recebe um recado e o setor a encerra.' : ''))) return;
    setPassagemSalvando(true);
    try {
      const agora = new Date().toISOString();
      const feitas: OrdemSac[] = []; const falhas: string[] = []; const semEfeito: string[] = [];
      for (const { os, movimento } of escolhidas) {
        let abertas: Pick<DemandaSetorial, 'id' | 'setor_destino' | 'status' | 'logs_demanda'>[] = [];
        if (cancelando) {
          const { data: dem, error: erroDem } = await supabase.from('demandas_setoriais').select('id,setor_destino,status,logs_demanda').eq('sac_os_id', os.id);
          if (erroDem) { falhas.push(`${os.numero_os}: não consegui conferir as demandas (${explicarErroDoBanco(erroDem)}); NÃO foi cancelada`); continue; }
          abertas = demandasAbertasDaOS(dem || []);
        }
        const patch = patchDaPassagem(os, movimento, dados, currentUser, agora);
        const { data, error } = await supabase.from('sac_ordens_servico').update(patch as any).eq('id', os.id).eq('status', os.status!).select('id');   // any-ok: `patch` é montado campo a campo em tempo de execução
        if (error) { falhas.push(`${os.numero_os}: ${explicarErroDoBanco(error)}`); continue; }
        if (!data || data.length === 0) { falhas.push(`${os.numero_os}: já mudou de etapa (outra pessoa mexeu nela)`); continue; }
        feitas.push(os);
        logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: os.status }, newRow: { ...patch, motivo_da_mudanca: String(dados?.motivo || '').trim() || `Passagem em lote: ${passagem.rotulo}` }, user: currentUser });
        if (cancelando) {
          for (const d of abertas) {
            const { error: erroRecado } = await supabase.from('demandas_setoriais').update({ logs_demanda: [...(Array.isArray(d.logs_demanda) ? d.logs_demanda : []), recadoDoCancelamento(os, dados.motivo, currentUser, agora)] }).eq('id', d.id);
            if (erroRecado) semEfeito.push(`${os.numero_os} (demanda de ${d.setor_destino})`);
          }
        } else if (passagem.processo !== 'seguir_sem_cotacao') {
          const f = await efeitosDoMovimento(os, movimento, dados, agora);
          if (f.length) semEfeito.push(`${os.numero_os} (${f.join('; ')})`);
        }
      }
      if (feitas.length) {
        mostrarAviso(`${passagem.rotulo}: ${feitas.length} OS${''} feita${feitas.length > 1 ? 's' : ''} (${feitas.map((o) => o.numero_os).join(', ')}).`, 'ok');
      }
      if (falhas.length) mostrarAviso(`Não foi possível passar: ${falhas.join('; ')}. As outras foram feitas; confira a lista e tente de novo nas que faltam.`, 'erro');
      if (semEfeito.length) mostrarAviso(`As OS foram passadas, mas o recado ou a demanda do setor não ficou em: ${semEfeito.join('; ')}. Avise o setor.`, 'erro');
      setPassagemLote(null);
      fetchOrdens();
    } finally { setPassagemSalvando(false); }
  };

  // ── COPIAR OS (pedido do usuário em 23/10/2026): várias OS iguais, cada uma com o seu número ──────────────────────────────────────────────────────────────────────────────
  // A cópia NÃO grava direto: abre a Nova OS já preenchida com a OS de origem e com um equipamento por cópia (sem serial nem chassi), no modo lote — assim a OS nasce pelo caminho de sempre
  // (status inicial pelo tipo, demanda do Laboratório ou da Engenharia, aviso) e cada uma recebe o seu número. Quem copia confere, preenche o serial de cada equipamento e cria.
  const copiarOS = async (os: OrdemSac) => {
    const lista = Array.isArray(os.equipamentos_lista) ? os.equipamentos_lista.filter(Boolean) : [];
    let quantidade = 1;
    if (lista.length > 1) {
      if (!await confirmar(`A ${os.numero_os} tem ${lista.length} equipamentos. A cópia traz os ${lista.length} numa OS só, sem serial nem chassi, e abre a Nova OS para você conferir. Para fazer mais de uma, repita o Copiar.

Continuar?`)) return;
    } else {
      const t = await pedirTexto(`Quantas OS iguais à ${os.numero_os}? (de 1 a ${MAX_COPIAS_OS})

A Nova OS abre preenchida, uma OS para cada equipamento, cada uma com o seu número; você confere e preenche o serial de cada um.

Leva: ${LEVA_DA_OS.join('; ')}.
Não leva: ${NAO_LEVA_DA_OS.join('; ')}.`, '1');
      if (t === null) return;
      quantidade = Math.floor(Number(String(t).trim()));
      if (!(quantidade >= 1 && quantidade <= MAX_COPIAS_OS)) { mostrarAviso(`Informe um número de 1 a ${MAX_COPIAS_OS}.`, 'atencao'); return; }
    }
    const c = formularioDaCopiaDaOs(os, quantidade);
    setForm({ ...FORM_VAZIO, ...c.form, _crm_titulo: os.crm_oportunidade_id ? 'o mesmo card do CRM da ' + os.numero_os : '' });
    setEquipLista(c.equipLista); setCriarEmLote(c.emLote);
    setFotosEntradaFiles([]); setArquivosEntradaFiles([]); setAcessInput('');
    setModalNova(true);
  };

  // ── GARANTIA: a OS nasce da ficha (S1 do PLANO_SAC_FLUXO.md, 27/10/2026) ─────────────────────────────────────────────────────────────────────
  // "Gerar OS" na ficha (aba Garantia) abre a Nova OS já preenchida com o cliente, o contato, o veículo, o chassi e a falha; a mesma tela serve para campanha (vários equipamentos em lote).
  const preencherComFicha = (g: FichaGarantia) => {
    const c = formularioDaOsDeGarantia(g);
    setForm(f => ({ ...f, ...c.form }));
    setEquipLista(c.equipLista); setCriarEmLote(false);
  };
  const escolherFicha = (g: FichaGarantia) => preencherComFicha(g);
  const abrirNovaOsDaGarantia = (g: FichaGarantia) => {
    const c = formularioDaOsDeGarantia(g);
    setForm({ ...FORM_VAZIO, ...c.form });
    setEquipLista(c.equipLista); setCriarEmLote(false);
    setFotosEntradaFiles([]); setArquivosEntradaFiles([]); setAcessInput('');
    trocarDeAba('os'); setModalNova(true);
  };

  // Entregar sem nota (S2, 27/10/2026): uma OS cobrada concluída que, por decisão de quem atende, não será faturada (cortesia). Motivo obrigatório; só pega se ainda estiver "Concluído".
  const entregarSemNota = async (os: OrdemSac) => {
    const motivo = await pedirTexto(`Por que a ${os.numero_os} sai SEM nota fiscal (cortesia)? O motivo fica no histórico e a OS passa a valer como sem cobrança.`);
    if (motivo === null) return;
    if (!String(motivo).trim()) { mostrarAviso('Escreva o motivo: ele fica no histórico da OS.', 'atencao'); return; }
    const agora = new Date().toISOString();
    const { data, error } = await supabase.from('sac_ordens_servico').update({ cobranca: 'garantia', atualizado_em: agora }).eq('id', os.id).eq('status', 'Concluído').select('id');
    if (error) { alert('Erro ao liberar a OS sem nota: ' + explicarErroDoBanco(error)); return; }
    if (!data?.length) { alert('A OS já não está "Concluído". A lista foi atualizada.'); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { cobranca: os.cobranca ?? null }, newRow: { cobranca: 'garantia', motivo_sem_nota: String(motivo).trim() }, user: currentUser });
    fetchOrdens();
    setModalSaida({ ...os, cobranca: 'garantia' }); setSaidaForm({ nome: '', sig: null }); setFotosSaidaFiles([]);
  };

  // OS de garantia que nasceu em "Em Cotação" antes desta regra: não há cotação a fazer; segue para o atendimento (a Produção marca a data). Quem decide é o SAC, uma OS por vez.
  const seguirSemCotacao = async (os: OrdemSac) => {
    if (!await confirmar(`A ${os.numero_os} é garantia (sem cobrança): não tem cotação a enviar ao cliente.\n\nSeguir direto para o atendimento (Produção marca a data)?`)) return;
    const agora = new Date().toISOString();
    const { error } = await supabase.from('sac_ordens_servico').update({ status: 'Em Provisionamento', cobranca: 'garantia', tipo_avaliacao: 'Presencial', atualizado_em: agora }).eq('id', os.id).eq('status', 'Em Cotação');
    if (error) { alert('Erro ao seguir sem cotação: ' + explicarErroDoBanco(error)); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE', oldRow: { status: os.status, cobranca: os.cobranca ?? null, tipo_avaliacao: os.tipo_avaliacao ?? null }, newRow: { status: 'Em Provisionamento', cobranca: 'garantia', tipo_avaliacao: 'Presencial' }, user: currentUser });
    fetchOrdens();
  };

  // ── ALTERAR RESPONSÁVEL DA OS ────────────────────────────────────────────
  const salvarRespOS = async () => {
    if (!modalEditRespOS) return;
    if (!editRespOSNome.trim()) { alert('Informe o responsável.'); return; }
    const { error } = await supabase.from('sac_ordens_servico')
      .update({ responsavel_nome: editRespOSNome.trim() })
      .eq('id', modalEditRespOS.id);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: modalEditRespOS.id, changeType: 'UPDATE',
      oldRow: { responsavel_nome: modalEditRespOS.responsavel_nome }, newRow: { responsavel_nome: editRespOSNome.trim() }, user: currentUser });
    setModalEditRespOS(null);
    fetchOrdens();
  };

  // ── PREVISÃO DE CHEGADA DO VEÍCULO (12/11/2026) ───────────────────────────
  // Muda o dia previsto depois da OS aberta. Só vale enquanto o veículo não chegou (a chegada real é gravada pela Produção); em branco tira a previsão. A gravação confere a linha devolvida.
  const salvarPrevisaoChegada = async () => {
    if (!modalPrevisao) return;
    if (previsaoNova && previsaoNova < hojeISO()) { alert('A previsão de chegada não pode ser de um dia que já passou.'); return; }
    const { data, error } = await supabase.from('sac_ordens_servico')
      .update({ previsao_chegada_veiculo: previsaoNova || null, atualizado_em: new Date().toISOString() })
      .eq('id', modalPrevisao.id).is('data_chegada_veiculo', null).select('id');
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    if (!data || data.length === 0) { alert('Não foi possível salvar: o veículo desta OS já chegou ou a OS mudou. A lista será atualizada.'); setModalPrevisao(null); fetchOrdens(); return; }
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: modalPrevisao.id, changeType: 'UPDATE',
      oldRow: { previsao_chegada_veiculo: modalPrevisao.previsao_chegada_veiculo || null }, newRow: { previsao_chegada_veiculo: previsaoNova || null }, user: currentUser });
    setModalPrevisao(null);
    fetchOrdens();
  };

  // ── SALVAR FINANCEIRO DA OS ───────────────────────────────────────────────
  const salvarFinanceiroOS = async () => {
    if (!modalFinanceiro) return;
    // Etapa 7.29 (02/10/2026): só o campo em BRANCO vira vazio. Antes, um valor 0 que já estava gravado (o número 0 é "falso" no JavaScript) voltava como vazio ao abrir e salvar sem mexer em nada.
    const numeroOuVazio = (v: unknown) => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',','.')); return Number.isNaN(n) ? null : n; };
    const payload = {
      valor_total: numeroOuVazio(financeiroForm.valor_total),
      valor_mao_de_obra: numeroOuVazio(financeiroForm.valor_mao_de_obra),
    };
    const { error } = await supabase.from('sac_ordens_servico').update(payload).eq('id', modalFinanceiro.id);
    if (error) { alert('Erro ao salvar: ' + explicarErroDoBanco(error)); return; }
    // Etapa 7.29 (pedido do usuário em 02/10/2026): valor e data de faturamento também entram no histórico de alterações, como o responsável — antes mudavam sem deixar rastro.
    // O histórico só grava o que realmente mudou (e nada se nada mudou); a data do banco vem como DATA (o corte em 10 letras evita acusar mudança só por vir com hora).
    const dinheiro = (v: unknown) => v == null ? '—' : `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
    logChange({ module: 'sac', entityType: 'sac_ordens_servico', entityId: modalFinanceiro.id, changeType: 'UPDATE',
      oldRow: { valor_total: modalFinanceiro.valor_total ?? null, valor_mao_de_obra: modalFinanceiro.valor_mao_de_obra ?? null },
      newRow: payload, formatters: { valor_total: dinheiro, valor_mao_de_obra: dinheiro }, user: currentUser });
    setModalFinanceiro(null);
    fetchOrdens();
  };

  // ── GERAR PDF DA OS ───────────────────────────────────────────────────────
  const gerarPdfOS = (os: OrdemSac) => gerarPdfDaOS(os, STATUS_COR);   // a folha mora em SacImpressaoOS.ts (a Viagem também imprime a OS)

  // ── CADASTROS: salvar equipamento ─────────────────────────────────────────
  const salvarEquipamentoCad = async () => {
    if (!novoEquipCad.trim()) return;
    const { error } = await supabase.from('sac_equipamentos').insert([{ nome: novoEquipCad.trim() }]);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    setNovoEquipCad('');
    fetchEquipamentos();
  };

  const toggleEquipamento = async (e: EquipamentoSac) => {
    if (e.ativo && !await confirmar(`Desativar o equipamento "${e.nome}"?\n\nEle deixa de aparecer na Nova OS. As OS que já existem não mudam.`)) return;
    const { error } = await supabase.from('sac_equipamentos').update({ ativo: !e.ativo }).eq('id', e.id);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    fetchEquipamentos();
  };

  const salvarCategoria = async () => {
    if (!novaCat.nome.trim()) return;
    const { error } = await supabase.from('sac_categorias').insert([{ nome: novaCat.nome.trim(), tem_despesas: novaCat.tem_despesas }]);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    setNovaCat({ nome:'', tem_despesas:false });
    fetchCategorias();
  };

  const salvarEdicaoCategoria = async () => {
    if (!editCat?.nome?.trim()) return;
    const { error } = await supabase.from('sac_categorias').update({ nome: editCat.nome.trim(), tem_despesas: editCat.tem_despesas }).eq('id', editCat.id);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    setEditCat(null);
    fetchCategorias();
  };

  const toggleCategoria = async (c: CategoriaSac) => {
    if (c.ativo && !await confirmar(`Desativar a categoria "${c.nome}"?\n\nEla deixa de aparecer na Nova OS. As OS que já existem não mudam.` + (isVeicular(c.nome) ? '\n\nAtenção: o sistema reconhece a OS de veículo pelo nome desta categoria. Sem ela, a OS nova de veículo deixa de seguir o caminho do veículo.' : ''))) return;
    const { error } = await supabase.from('sac_categorias').update({ ativo: !c.ativo }).eq('id', c.id);
    if (error) { alert('Erro: ' + explicarErroDoBanco(error)); return; }
    fetchCategorias();
  };

  // ── Chamados NFC ──────────────────────────────────────────────────────────
  // R25 (01/10/2026, resposta do usuário): escolher o status no filtro JÁ recarrega a lista (antes só valia ao clicar em "Carregar") e o "N aberto(s)" do
  // cabeçalho é o total real de chamados abertos — antes contava só os carregados e, filtrando "Concluído", dizia "0 aberto(s)". O parâmetro tem padrão para
  // quem chama sem argumento (abrir a aba, depois de gravar); o botão "Carregar" chama sem argumento de propósito (o clique não pode virar o filtro).
  const carregarChamadosNfc = async (statusFiltro: string = nfcStatus) => {
    setLoadNfc(true);
    let q = supabase.from('chamados_suporte').select('*').order('created_at', { ascending: false });
    if (statusFiltro) q = q.eq('status', statusFiltro);
    const [{ data }, { data: abertos }] = await Promise.all([q, supabase.from('chamados_suporte').select('id').eq('status', 'Aberto')]);
    setChamadosNfc(data || []);
    setNfcAbertos((abertos || []).length);
    setLoadNfc(false);
  };

  // `fechamento` (A6, 03/11/2026): a nota obrigatória de quem conclui o chamado; vai para o fim das notas e, como no Atender, quem clicou passa a constar como atendente
  const atualizarStatusNfc = async (id: string, novoStatus: string, notas?: string | null, fechamento?: string) => {
    const payload: ChamadoNfcUpdate = { status: novoStatus, atualizado_em: new Date().toISOString() };
    // Regra definida com o usuário em 01/10/2026 (R24): consta como atendente SÓ quem clicou em Atender ou Concluir. Salvar apenas as notas
    // (notas !== undefined) não troca o atendente — antes, quem editava as notas de um chamado já atendido passava a constar como o atendente.
    if (notas === undefined && (novoStatus === 'Em Atendimento' || novoStatus === 'Concluído')) {
      payload.atendido_por = currentUser?.nome || currentUser?.email || 'Sistema';
    }
    if (notas !== undefined) payload.notas_atendimento = notas;
    if (fechamento) payload.notas_atendimento = textoDoFechamentoDoChamado((chamadosNfc.find((x) => x.id === id) || modalNfc)?.notas_atendimento, currentUser?.nome || currentUser?.email || '', new Date(), fechamento);
    // Etapa 7.18 (01/10/2026): antes o resultado da gravação era ignorado — "Salvar Notas" dizia "Notas salvas!" mesmo com a gravação recusada, e
    // "Atender" / "Concluir" falhavam em silêncio (a pessoa achava que tinha gravado). Agora o erro aparece e a função devolve se gravou.
    const { error } = await supabase.from('chamados_suporte').update(payload).eq('id', id);
    if (error) { alert('Erro ao gravar o chamado: ' + explicarErroDoBanco(error)); return false; }
    carregarChamadosNfc();
    if (modalNfc?.id === id) setModalNfc((prev) => ({ ...prev!, status: novoStatus, ...payload } as ChamadoNfc));
    return true;
  };

  // A6: concluir o chamado pede o que foi feito (ou a OS ou ficha que o resolveu); sem a nota não conclui
  const concluirChamadoNfc = async (c: ChamadoNfc) => {
    const nota = await pedirTexto(`O que foi feito no chamado de ${c.nome_solicitante || 'cliente'} (${c.chassi})? Escreva a solução ou o número da OS ou da ficha de garantia que o resolveu. A nota fica nas notas do chamado.`);
    if (nota === null) return;
    if (!String(nota).trim()) { mostrarAviso('Escreva o que foi feito: a nota é obrigatória para concluir o chamado.', 'atencao'); return; }
    await atualizarStatusNfc(c.id, 'Concluído', undefined, String(nota).trim());
  };
  // M8: a Nova OS abre preenchida com os dados do chamado
  const abrirNovaOsDoChamado = (c: ChamadoNfc) => {
    const f = formularioDoChamadoNfc(c);
    setForm({ ...FORM_VAZIO, ...f.form });
    setEquipLista(f.equipLista); setCriarEmLote(false);
    setFotosEntradaFiles([]); setArquivosEntradaFiles([]); setAcessInput('');
    setAbaAtiva('os'); setModalNova(true);
  };

  // com uma ficha da Garantia aberta, trocar de aba troca o endereço do passo; a aba muda ANTES de o endereço ser reescrito (o mesmo caso da Formação de Preços)
  const trocarDeAba = (id: string) => {
    const naFicha = registroDaTelaNoEndereco(enderecoAtual(), 'sac')?.tipo === 'ficha';
    setAbaAtiva(id as typeof abaAtiva);
    if (naFicha) irParaEndereco(montarEnderecoDaAba('sac', [id]), { substituir: true });
    if (id === 'chamados_nfc') carregarChamadosNfc();
  };

  // ════════════════════════════════════════════════════════════════════════════
  return (
    <div className={abaAtiva === 'garantia' ? 'acn-garv-moldura' : undefined}>
      {abaAtiva === 'garantia' ? (   // visual novo (etapa 23): a Garantia já é a tela inteira; as outras abas seguem como eram até a fatia delas
        <TelaVn className="acn-cad acn-garv" abas={<AbasVn ativa={abaAtiva} onChange={trocarDeAba} itens={ABAS_DO_SAC} />}>
          <GarantiaTab currentUser={currentUser} onGerarOS={abrirNovaOsDaGarantia} agenda={<AgendaWidget setor="sac" currentUser={currentUser} compactoSeVazio />} />
        </TelaVn>
      ) : <>
      {/* AGENDA */}
      <div className="acn-sac-agenda">
        <AgendaWidget setor="sac" currentUser={currentUser} compactoSeVazio />
      </div>
      {/* ── SELETOR DE ABA ── */}
      {/* Etapa 12d1 (01/10/2026): só aparência — as abas viram as do sistema; quem carrega os chamados continua sendo o clique em "Chamados NFC" */}
      <Abas className="acn-sac-abas" ativa={abaAtiva} onChange={trocarDeAba} itens={ABAS_DO_SAC} />
      </>}

      {/* ── ABA CHAMADOS NFC ── */}
      {abaAtiva === 'chamados_nfc' && (
        <div className="sec-card">
          {/* Header + filtro (não é .sec-hdr de propósito: o clique global do cabeçalho recolheria o quadro, e este nunca recolheu) */}
          <div className="acn-nfc-cab">
            <div>
              <div className="acn-quadro-titulo">Módulo NFC</div>
              <div className="acn-cab-titulo acn-forte"><Icone path={mdiCellphoneNfc} size={16} /> Chamados de Suporte (NFC)</div>
              <div className="acn-ajuda">
                {chamadosNfc.length} chamado(s) · {nfcAbertos} aberto(s)
              </div>
            </div>
            <div className="acn-cab-filtros">
              <select className="acn-input acn-select-mini" aria-label="Status do chamado" value={nfcStatus} onChange={e=>{setNfcStatus(e.target.value); carregarChamadosNfc(e.target.value);}}>
                <option value="">Todos os status</option>
                <option value="Aberto">Aberto</option>
                <option value="Em Atendimento">Em Atendimento</option>
                <option value="Concluído">Concluído</option>
                <option value="Cancelado">Cancelado</option>
              </select>
              <Botao pequeno icone={mdiRefresh} title="Ler os chamados de novo (a aba não se atualiza sozinha)" onClick={()=>carregarChamadosNfc()}>Atualizar</Botao>
            </div>
          </div>

          {/* Lista */}
          <div className="sec-body">
            {loadNfc ? (
              <div className="acn-empty">Carregando...</div>
            ) : chamadosNfc.length === 0 ? (
              <div className="acn-empty">
                Nenhum chamado encontrado. Clique em "Atualizar" para ler de novo.
              </div>
            ) : (
              <div className="acn-nfc-lista">
                {chamadosNfc.map(c => {
                  // a cor da lateral e do selo vem da família do status: Concluído verde, Em Atendimento âmbar, Cancelado cinza, o resto (Aberto) vermelho
                  const familia = c.status==='Concluído' ? 'ok' : c.status==='Em Atendimento' ? 'atencao' : c.status==='Cancelado' ? 'neutro' : 'erro';
                  return (
                    <div key={c.id} className="acn-nfc-card" data-acn-familia={familia}>
                      <div className="acn-nfc-info">
                        <div className="acn-nfc-linha1">
                          <span className="acn-forte">
                            {c.nome_solicitante || 'Anônimo'}
                          </span>
                          {c.contato_telefone && (
                            <a className="acn-nfc-tel" href={`tel:${c.contato_telefone}`}>
                              <Icone path={mdiPhoneOutline} size={13} /> {telefoneParaMostrar(c.contato_telefone)}
                            </a>
                          )}
                          <Selo familia={familia}>{c.status}</Selo>
                        </div>
                        <div>
                          <strong>{c.chassi}</strong>
                          {c.placa && ` · ${c.placa}`}
                          {c.modelo && <span className="acn-fraco"> · {c.modelo}</span>}
                        </div>
                        {c.orgao_cliente && (
                          <div className="acn-nfc-orgao">
                            <Icone path={mdiDomain} size={13} /> {c.orgao_cliente}
                          </div>
                        )}
                        {c.descricao_defeito && (
                          <div className="acn-nfc-desc">
                            {c.descricao_defeito.slice(0,180)}{c.descricao_defeito.length>180?'...':''}
                          </div>
                        )}
                        <div className="acn-fraco acn-nfc-data">
                          Aberto: {new Date(c.created_at!).toLocaleString('pt-BR')}
                          {(c.status === 'Aberto' || c.status === 'Em Atendimento') && (chamadoEsquecido(c)
                            ? <> · <Selo familia="erro" ponto={false} title={`Sem conclusão há ${PRAZO_CHAMADO_NFC_DIAS} dias ou mais`}>Aberto há {diasDoChamado(c)} dias</Selo></>
                            : ` · aberto há ${diasDoChamado(c) === 0 ? 'menos de 1 dia' : diasDoChamado(c) + (diasDoChamado(c) === 1 ? ' dia' : ' dias')}`)}
                          {c.atendido_por && ` · Atendente: ${c.atendido_por}`}
                        </div>
                      </div>
                      <div className="acn-nfc-acoes">
                        {c.status === 'Aberto' && (
                          <Botao pequeno variante="primario" icone={mdiPlay} onClick={()=>atualizarStatusNfc(c.id,'Em Atendimento')}>Atender</Botao>
                        )}
                        {c.status === 'Em Atendimento' && (
                          <Botao pequeno variante="primario" icone={mdiCheck} onClick={()=>concluirChamadoNfc(c)}>Concluir</Botao>
                        )}
                        {(c.status === 'Aberto' || c.status === 'Em Atendimento') && <Botao pequeno icone={mdiClipboardPlusOutline} title="Abre a Nova OS já preenchida com o cliente, o veículo e o defeito deste chamado" onClick={()=>abrirNovaOsDoChamado(c)}>Abrir OS</Botao>}
                        <Botao pequeno icone={mdiNoteEditOutline} onClick={()=>setModalNfc(c)}>Notas</Botao>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Modal de notas */}
          {modalNfc && (
            <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)setModalNfc(null)}}>
              <div className="modal-box acn-modal-cadastro menor">
                <div className="acn-modal-cab">
                  <span className="modal-title"><Icone path={mdiPhoneOutline} size={16} /> Chamado NFC — {modalNfc.chassi}</span>
                  <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={()=>setModalNfc(null)} />
                </div>
                <div className="acn-modal-corpo acn-form-cheio">
                  <div>
                    <strong>{modalNfc.nome_solicitante}</strong>
                    {modalNfc.contato_telefone && ` · ${telefoneParaMostrar(modalNfc.contato_telefone)}`}
                    {modalNfc.orgao_cliente && ` · ${modalNfc.orgao_cliente}`}
                  </div>
                  {modalNfc.descricao_defeito && (
                    <div className="acn-nfc-desc">
                      {modalNfc.descricao_defeito}
                    </div>
                  )}
                  <div>
                    <label className="acn-label" htmlFor="nfc-notas-input">
                      Notas de Atendimento
                    </label>
                    <textarea className="acn-input" defaultValue={modalNfc.notas_atendimento||''}
                      id="nfc-notas-input" rows={4}
                      placeholder="Registre aqui as ações tomadas..." />
                  </div>
                </div>
                <div className="acn-modal-rodape">
                  <Botao onClick={()=>setModalNfc(null)}>Fechar</Botao>
                  <Botao variante="primario" icone={mdiContentSaveOutline} onClick={async()=>{
                    const notas=(document.getElementById('nfc-notas-input') as HTMLTextAreaElement)?.value||'';
                    if (await atualizarStatusNfc(modalNfc.id, modalNfc.status!, notas)) alert('Notas salvas!');
                  }}>
                    Salvar Notas
                  </Botao>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── ABA CADASTROS ── */}
      {/* Etapa 12d2 (01/10/2026): só aparência — as sub-abas viram o seletor em pílulas, os campos e botões usam os do sistema e as tabelas a do guia. As
          gravações, as validações (nome vazio, Enter) e os textos são os de antes. Os cartões continuam .sec-card/.sec-hdr: o clique global do cabeçalho
          que recolhe o cartão já valia aqui. */}
      {abaAtiva === 'cadastros' && (
        <div>
          {/* Sub-abas */}
          <div className="acn-cad-sub">
            <Chips ativo={abaCad} onChange={id=>setAbaCad(id as typeof abaCad)} rotulo="Cadastro" itens={[
              { id:'equipamentos',  rotulo:'Equipamentos' },
              { id:'categorias',    rotulo:'Categorias (Tipo Projeto)' },
              { id:'tipos_servico', rotulo:'Tipos de Serviço' },
            ]} />
          </div>

          {/* ── Equipamentos ── */}
          {abaCad === 'equipamentos' && (
            <div className="sec-card">
              <div className="sec-hdr"><span className="acn-cab-titulo"><Icone path={mdiRadioHandheld} size={16} /> Tipos de Equipamento</span></div>
              <div className="sec-body acn-cad-barra">
                <input className="acn-input acn-cad-campo" placeholder="Nome do equipamento..."
                  value={novoEquipCad} onChange={e=>setNovoEquipCad(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&salvarEquipamentoCad()} />
                <Botao variante="primario" icone={mdiPlus} onClick={salvarEquipamentoCad}>Adicionar</Botao>
              </div>
              <div className="sec-body acn-rolagem acn-sem-recuo">
                <table className="acn-tabela">
                  <thead><tr><th>Nome</th><th>Status</th><th>Ação</th></tr></thead>
                  <tbody>
                    {equipamentosTodos.length === 0 && <tr><td colSpan={3}><div className="acn-empty">Nenhum equipamento cadastrado.</div></td></tr>}
                    {equipamentosTodos.map((e) => (
                      <tr key={e.id} className={e.ativo ? '' : 'acn-linha-inativa'}>
                        <td className="acn-forte">{e.nome}</td>
                        <td><Selo familia={e.ativo ? 'ok' : 'neutro'} ponto={false}>{e.ativo?'Ativo':'Inativo'}</Selo></td>
                        <td>
                          <Botao pequeno variante={e.ativo ? 'perigo-sec' : 'secundario'} onClick={()=>toggleEquipamento(e)}>{e.ativo?'Desativar':'Ativar'}</Botao>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Categorias ── */}
          {abaCad === 'categorias' && (
            <div className="sec-card">
              <div className="sec-hdr"><span className="acn-cab-titulo"><Icone path={mdiShapeOutline} size={16} /> Categorias (Tipos de Projeto)</span></div>
              <div className="sec-body acn-cad-barra">
                <div>
                  <label className="acn-label">Nome da Categoria</label>
                  <input className="acn-input acn-cad-campo-fixo" placeholder="Ex: Serviço de Emergência..."
                    value={novaCat.nome} onChange={e=>setNovaCat(f=>({...f,nome:e.target.value}))} />
                </div>
                <label className="acn-cad-check">
                  <input type="checkbox" checked={novaCat.tem_despesas}
                    onChange={e=>setNovaCat(f=>({...f,tem_despesas:e.target.checked}))} />
                  <span>Exibe despesas de campo (Serviço Externo)</span>
                </label>
                <Botao variante="primario" icone={mdiPlus} onClick={salvarCategoria}>Adicionar</Botao>
              </div>
              <div className="sec-body acn-rolagem acn-sem-recuo">
                <table className="acn-tabela">
                  <thead><tr><th>Nome</th><th>Despesas de Campo</th><th>Status</th><th>Ações</th></tr></thead>
                  <tbody>
                    {categorias.length === 0 && <tr><td colSpan={4}><div className="acn-empty">Nenhuma categoria.</div></td></tr>}
                    {categorias.map((c) => (
                      <tr key={c.id} className={c.ativo || editCat?.id === c.id ? '' : 'acn-linha-inativa'}>
                        <td className={editCat?.id === c.id ? '' : 'acn-forte'}>
                          {editCat?.id === c.id ? (
                            <input className="acn-input" value={editCat.nome} onChange={e=>setEditCat((f)=>({...f!,nome:e.target.value}))} />
                          ) : c.nome}
                        </td>
                        <td>
                          {editCat?.id === c.id ? (
                            <label className="acn-cad-check">
                              <input type="checkbox" checked={editCat.tem_despesas!} onChange={e=>setEditCat((f)=>({...f!,tem_despesas:e.target.checked}))} />
                              Sim
                            </label>
                          ) : (
                            c.tem_despesas
                              ? <Selo familia="atencao" ponto={false}><Icone path={mdiCarOutline} size={13} />SIM</Selo>
                              : <span className="acn-fraco">—</span>
                          )}
                        </td>
                        <td><Selo familia={c.ativo ? 'ok' : 'neutro'} ponto={false}>{c.ativo?'Ativa':'Inativa'}</Selo></td>
                        <td>
                          <div className="acn-acoes-linha">
                            {editCat?.id === c.id ? (
                              <>
                                <Botao pequeno variante="primario" onClick={salvarEdicaoCategoria}>Salvar</Botao>
                                <Botao pequeno onClick={()=>setEditCat(null)}>Cancel</Botao>
                              </>
                            ) : (
                              <Botao pequeno icone={mdiPencilOutline} onClick={()=>setEditCat({...c})}>Editar</Botao>
                            )}
                            <Botao pequeno variante={c.ativo ? 'perigo-sec' : 'secundario'} onClick={()=>toggleCategoria(c)}>{c.ativo?'Desativar':'Ativar'}</Botao>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Tipos de Serviço ── */}
          {abaCad === 'tipos_servico' && (
            <div className="sec-card">
              <div className="sec-hdr"><span className="acn-cab-titulo"><Icone path={mdiClipboardListOutline} size={16} /> Tipos de Serviço</span></div>
              <div className="sec-body acn-cad-barra">
                <input className="acn-input acn-cad-campo" placeholder="Nome do tipo de serviço..."
                  value={novoTipoServico} onChange={e=>setNovoTipoServico(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&salvarTipoServico()} />
                <Botao variante="primario" icone={mdiPlus} onClick={salvarTipoServico}>Adicionar</Botao>
              </div>
              <div className="sec-body acn-rolagem acn-sem-recuo">
                <table className="acn-tabela">
                  <thead><tr><th>Nome</th><th>Status</th><th>Ação</th></tr></thead>
                  <tbody>
                    {tiposServico.length === 0 && <tr><td colSpan={3}><div className="acn-empty">Nenhum tipo de serviço cadastrado. Avise a TI.</div></td></tr>}
                    {tiposServico.map((t) => (
                      <tr key={t.id} className={t.ativo ? '' : 'acn-linha-inativa'}>
                        <td className="acn-forte">{t.nome}</td>
                        <td><Selo familia={t.ativo ? 'ok' : 'neutro'} ponto={false}>{t.ativo?'Ativo':'Inativo'}</Selo></td>
                        <td>
                          {t.ativo && ehTipoDoSistema(t)
                            ? <Selo familia="info" ponto={false} title="O sistema reconhece a OS de garantia por este nome: não pode ser desativado">Tipo do sistema</Selo>
                            : <Botao pequeno variante={t.ativo ? 'perigo-sec' : 'secundario'} onClick={()=>toggleTipoServico(t)}>{t.ativo?'Desativar':'Ativar'}</Botao>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── ABA OS (condicional) ── */}
      {abaAtiva === 'os' && <div>

      {/* ── HEADER ── */}
      <div className="sec-card">
        <div className="sec-hdr">
          <span className="acn-cab-titulo"><Icone path={mdiClipboardTextOutline} size={16} /> SAC — Ordens de Serviço ({ordensFiltradas.length})</span>
          <div className="acn-cab-filtros">
          <Chips rotulo="Visão" ativo={visaoOS} onChange={trocarVisaoOS} itens={[
            { id: 'lista', rotulo: 'Lista', icone: mdiFormatListBulleted },
            { id: 'kanban', rotulo: 'Kanban', icone: mdiViewColumnOutline },
          ]} />
          {ultimaLeitura && <span className="acn-fraco" data-teste="ultima-leitura" title="A lista se atualiza sozinha a cada minuto">Atualizado às {ultimaLeitura.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>}
          {visaoOS === 'lista' && <Botao pequeno variante="discreto" icone={colunasDeTempo ? mdiChevronUp : mdiChevronDown} aria-expanded={colunasDeTempo} title="Mostra ou esconde as colunas Tempo do orçamento e Tempo da execução" onClick={alternarColunasDeTempo}>{colunasDeTempo ? 'Menos colunas' : 'Mais colunas'}</Botao>}
          <Botao pequeno variante="discreto" icone={mdiRefresh} disabled={atualizando} title="Ler as OS de novo agora" onClick={() => lerOrdens(true)}>Atualizar</Botao>
          <Botao variante="primario" icone={mdiPlus} // Etapa 7.24 (01/10/2026): só as fotos eram zeradas ao abrir; o documento escolhido numa abertura CANCELADA ficava na memória (o contador mostrava "1 arquivo(s)" com o campo vazio) e ia junto da OS seguinte
            onClick={()=>{setForm({...FORM_VAZIO});setFotosEntradaFiles([]);setArquivosEntradaFiles([]);setAcessInput('');setEquipLista([{...EQUIP_VAZIO}]);setCriarEmLote(false);setModalNova(true);}}>
            Nova OS
          </Botao>
          </div>
        </div>

        {/* Legenda de fluxo */}
        {/* S5 (29/10/2026): as legendas leem os mesmos caminhos da barra de cada OS (SacFluxo.ts, CAMINHOS_DA_OS): Laboratório e veículo; a OS sem cobrança pula o orçamento e o Fiscal */}
        <div className="sec-body acn-sac-legenda">
          <Botao pequeno variante="discreto" icone={legendaAberta ? mdiChevronUp : mdiChevronDown} aria-expanded={legendaAberta} onClick={alternarLegenda}>Como a OS caminha</Botao>
          {legendaAberta && <>
          {LEGENDAS_DE_FLUXO.map(l => (
            <div key={l.rotulo} className="acn-sac-legenda-linha" aria-label={'Fluxo ' + l.rotulo}>
              <span className="acn-fraco acn-sac-legenda-rotulo">{l.rotulo}:</span>
              {l.etapas.map((s, i, arr) => (
                <React.Fragment key={s}>
                  <Selo familia={FAMILIA_STATUS_SAC[s] || 'neutro'}>{s}</Selo>
                  {i < arr.length - 1 && <Icone path={mdiArrowRight} size={14} className="acn-fraco" />}
                </React.Fragment>
              ))}
            </div>
          ))}
          <span className="acn-fraco acn-sac-legenda-nota">A OS sem cobrança (garantia ou cortesia) pula o orçamento e o Fiscal.</span>
          </>}
        </div>

        {/* S4 (29/10/2026): o que está com cada setor hoje. O SAC vê o que é dele e há quantos dias está lá; clicar no setor filtra a lista e o quadro */}
        {(() => {
          const r = resumoDoQueEstaComQuem(ordens);
          const paradasDoSac = r.doSac.filter(x => osParada(x.os));
          return (
            <div className="sec-body acn-sac-painel">
              <div className="acn-quadro-titulo">O que está com cada setor hoje</div>
              <Chips rotulo="Quem tem que agir" ativo={filtroQuem || 'todos'} onChange={id => setFiltroQuem(id === 'todos' ? '' : id)}
                itens={[{ id: 'todos', rotulo: 'Todos' }, ...QUEM_AGE.map(q => ({ id: q, rotulo: `${q} (${r.porQuem[q].total}${r.porQuem[q].paradas ? ` · ${r.porQuem[q].paradas} paradas` : ''})` }))]} />
              {paradasDoSac.length > 0 && (
                <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setFiltroQuem('SAC'); setFiltroParada(String(PRAZO_OS_PARADA_DIAS)); trocarVisaoOS('lista'); }}>Ver na lista</Botao>}>
                  <strong>{paradasDoSac.length} OS esperam o SAC há {PRAZO_OS_PARADA_DIAS} dias ou mais.</strong> A mais parada é a {paradasDoSac[0].os.numero_os} ({paradasDoSac[0].oque.toLowerCase()}), há {paradasDoSac[0].dias} dias.
                </Faixa>
              )}
              {r.doSac.length > 0 && (
                <div className="acn-rolagem acn-sem-recuo">
                  <table className="acn-tabela acn-densa" aria-label="OS que estão com o SAC">
                    <thead><tr><th>OS</th><th>Cliente</th><th>Etapa</th><th>O que fazer</th><th className="acn-dir">Na etapa há</th></tr></thead>
                    <tbody>
                      {r.doSac.slice(0, 3).map(x => (
                        <tr key={x.os.id} className={'acn-linha-clicavel' + (osParada(x.os) ? ' acn-linha-alerta' : '')} tabIndex={0} title="Clique para ver o resumo completo da OS"
                          onClick={() => setResumoOS(x.os)} onKeyDown={e => { if (e.key === 'Enter') setResumoOS(x.os); }}>
                          <td className="acn-forte">{x.os.numero_os}</td>
                          <td>{x.os.cliente_nome || '—'}</td>
                          <td><Selo familia={FAMILIA_STATUS_SAC[x.os.status!] || 'neutro'}>{x.os.status}</Selo></td>
                          <td>{x.oque}</td>
                          <td className="acn-dir">{x.dias == null ? '—' : `${x.dias} dia${x.dias === 1 ? '' : 's'}`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {r.doSac.length > 3 && <div className="acn-fraco">Mostrando as 3 mais paradas de {r.doSac.length}. <Botao pequeno variante="discreto" onClick={() => { setFiltroQuem('SAC'); trocarVisaoOS('lista'); }}>Ver todas na lista</Botao></div>}
                </div>
              )}
            </div>
          );
        })()}

        {/* Filtros */}
        <div className="sec-body acn-sac-filtros">
          <input className="acn-input acn-sac-busca" aria-label="Buscar OS" placeholder="Buscar OS / cliente / equip."
            value={busca} onChange={e=>setBusca(e.target.value)} />
          <select className="acn-input" aria-label="Status da OS" value={filtroStatus} onChange={e=>setFiltroStatus(e.target.value)}>
            <option value="">Todos os status</option>
            {Object.keys(STATUS_COR).map(s=><option key={s}>{s}</option>)}
          </select>
          <select className="acn-input" aria-label="Tipo de serviço" value={filtroTipo} onChange={e=>setFiltroTipo(e.target.value)}>
            <option value="">Todos os tipos</option>
            {/* M9 (03/11/2026): os tipos vêm do cadastro (mais os que ainda existem em OS antigas), não de uma lista fixa de quatro nomes */}
            {[...new Set([...tiposServico.map((x) => x.nome), ...ordens.map((o) => o.tipo_servico)].filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'pt-BR')).map((x) => <option key={x}>{x}</option>)}
          </select>
          <select className="acn-input" aria-label="Presencial ou remota" value={filtroAvaliacao} onChange={e=>setFiltroAvaliacao(e.target.value)}>
            <option value="">Presencial / Remota</option>
            <option value="Veicular">Veiculares</option>
            <option value="Presencial">Presencial</option>
            <option value="Remota">Remota</option>
          </select>
          <select className="acn-input" aria-label="Empresa da OS" value={filtroEmpresa} onChange={e=>setFiltroEmpresa(e.target.value)}>
            <option value="">Todas as empresas</option>
            {EMPRESAS_OS.map(e=><option key={e} value={e}>{e}</option>)}
            <option value="sem">Sem empresa</option>
          </select>
          <select className="acn-input" aria-label="OS parada há mais de" value={filtroParada} onChange={e=>setFiltroParada(e.target.value)}>
            <option value="">Parada há…</option>
            {OPCOES_OS_PARADA_DIAS.map(n => <option key={n} value={n}>Paradas há {n} dias ou mais</option>)}
          </select>
          <Botao pequeno onClick={()=>{setFiltroStatus('');setFiltroTipo('');setFiltroAvaliacao('');setFiltroEmpresa('');setFiltroQuem('');setFiltroParada('');setBusca('');}}>Limpar</Botao>
        </div>

        {/* ── KANBAN (05/10/2026) ── */}
        {visaoOS === 'kanban' && (
          <div className="sec-body">
            {reprovadasFiltradas > 0 && (
              <Faixa tom="atencao" acao={<Botao pequeno onClick={() => { setFiltroStatus('Reprovado'); trocarVisaoOS('lista'); }}>Ver na lista</Botao>}>
                {reprovadasFiltradas} OS reprovada(s) ficam fora do quadro — estão na lista, no filtro de status.
              </Faixa>
            )}
            {canceladasFora > 0 && (
              <Faixa tom="info" acao={<Botao pequeno onClick={() => { setFiltroStatus(STATUS_OS_CANCELADA); trocarVisaoOS('lista'); }}>Ver na lista</Botao>}>
                {canceladasFora} OS cancelada(s) ficam fora do quadro e da lista — estão no filtro de status "Cancelada".
              </Faixa>
            )}
            <div className="acn-ajuda" data-teste="dica-mover">Para mover uma OS, arraste o cartão para outra coluna. No celular ou no tablet o arrastar não funciona: use o menu ⋯ do cartão &gt; Mover para…</div>
            {loading ? <div className="acn-empty">Carregando...</div> : (
              <div className="acn-kb com-fiscal">
                {COLUNAS_KANBAN.map(col => {
                  const cards = itensDaColuna(col.id);
                  return (
                    <div key={col.id} aria-label={col.rotulo}
                      className={'acn-kb-col ' + col.id + (arrastandoId ? (movimentosParaAColuna(ordens.find((x) => x.id === arrastandoId)!, col.id as ColunaDoQuadro).length ? ' alvo-ok' : ' alvo-nao') + (colunaSobre === col.id ? ' sobre' : '') : '')}
                      onDragOver={e => { if (arrastandoId) { e.preventDefault(); if (colunaSobre !== col.id) setColunaSobre(col.id); } }}
                      onDragLeave={e => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setColunaSobre(c => (c === col.id ? null : c)); }}
                      onDrop={e => { e.preventDefault(); soltarNaColuna(col.id); }}>
                      <div className="acn-kb-cab"><span>{col.rotulo}</span><Selo familia={col.familia} ponto={false}>{cards.length}</Selo></div>
                      <div className="acn-kb-corpo">
                        {cards.length === 0 && <div className="acn-empty">Nenhuma OS</div>}
                        {cards.map(item => {
                          if (item.tipo === 'lote') return renderCardLote(item);
                          const o = item.o;
                          const valor = valorDaOS(o);
                          return (
                            <div key={o.id} className={'acn-kb-card abrivel' + (ordensNaoLidas.has(String(o.id)) ? ' nova' : '') + (arrastandoId === o.id ? ' arrastando' : '')}
                              draggable={movimentosDaOS(o).some((m) => m.tipo !== 'cancelar')}
                              onDragStart={e => { setArrastandoId(o.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(o.id)); }}
                              onDragEnd={() => { setArrastandoId(null); setColunaSobre(null); }}
                              title="Clique para ver o resumo completo da OS"
                              onClick={e => { if ((e.target as HTMLElement).closest('button, a, select, input, textarea, [data-nao-abrir]')) return; setResumoOS(o); }}>
                              <div className="acn-kb-topo">
                                <strong className="acn-forte">{o.numero_os}</strong>
                                <EtiquetaEmpresaOS os={o} onTrocar={trocarEmpresaOS} />
                                <SeloPvDaOS os={o} /><SeloTelecomDaOS os={o} /><SeloFichaDaOS os={o} numero={numerosFichas[o.garantia_id!]} onAbrir={abrirFichaDaOS} />
                              </div>
                              <div className="acn-kb-equip">{o.equipamento_nome}{o.modelo ? ' · ' + o.modelo : ''}</div>
                              {o.cliente_nome && <div className="acn-fraco">{o.cliente_nome}</div>}
                              <div className="acn-kb-meta">
                                <Selo familia={FAMILIA_STATUS_SAC[o.status!] || 'neutro'}>{o.status}</Selo>
                                {o.tipo_servico && <span className="acn-fraco">{o.tipo_servico}</span>}
                              </div>
                              <QuemAgeDaOS os={o} /><BarraDaOS os={o} />
                              <div className="acn-kb-meta acn-fraco">
                                <span>Abertura {fmtDt(o.data_abertura)}</span>
                                {o.prazo_orcamento && <span>Prazo orç. {fmtDt(o.prazo_orcamento)}</span>}
                                {valor != null && <span>{fmtVal(valor)}</span>}
                              </div>
                              <div className="acn-acoes-linha quebra">{renderAcoes(o)}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TABELA ── */}
        {visaoOS === 'lista' && <div className="sec-body acn-rolagem acn-sem-recuo">
          {loading ? <div className="acn-empty">Carregando...</div> : ordensFiltradas.length === 0 ? (
            <div className="acn-empty">Nenhuma OS encontrada.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Nº OS</th><th>Tipo</th><th>Atendimento</th><th>Equipamento</th><th>Cliente</th>
                <th>Abertura</th><th>Prazo do orçamento</th><th className="acn-dir">Valor</th>
                {colunasDeTempo && <><th>Tempo do orçamento</th><th>Tempo da execução</th></>}<th>Status</th><th>Ações</th>
              </tr></thead>
              <tbody>
                {ordensFiltradas.map(o => {
                  // horas cobradas na cotação × horas reais da execução (só OS remota): ▲ cobrou mais do que levou, ▼ cobrou menos
                  const difHoras = o.tipo_avaliacao==='Remota' && o.horas_cobradas_cotacao!=null && o.kpi_execucao_horas!=null && Math.abs(Number(o.horas_cobradas_cotacao)-Number(o.kpi_execucao_horas))>0.01;
                  const cobrouMais = Number(o.horas_cobradas_cotacao)>Number(o.kpi_execucao_horas);
                  return (
                  <tr key={o.id} className={ordensNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : (o.status==='Reprovado' || osParada(o)) ? 'acn-linha-alerta' : ''}>
                    <td>
                      <div className="acn-duas acn-sac-id">
                        <strong className="acn-forte">{o.numero_os}</strong>
                        <EtiquetaEmpresaOS os={o} onTrocar={trocarEmpresaOS} />
                        <SeloPvDaOS os={o} /><SeloTelecomDaOS os={o} /><SeloFichaDaOS os={o} numero={numerosFichas[o.garantia_id!]} onAbrir={abrirFichaDaOS} />
                        {o.lote_id && <Selo familia="marca" ponto={false} title={o.lote_descricao || 'Faz parte de um lote de OS'}>Lote</Selo>}
                      </div>
                    </td>
                    <td className="acn-texto-curto">{o.tipo_servico}{osSemCobranca(o) && o.tipo_servico !== 'Garantia' && <> <Selo familia="ok" ponto={false}>sem cobrança</Selo></>}</td>
                    <td>{o.tipo_avaliacao==='Remota' ? <Selo familia="neutro" ponto={false}><Icone path={mdiAccessPoint} size={13} /> Remota</Selo> : o.tipo_avaliacao==='Presencial' ? <Selo familia="neutro" ponto={false}><Icone path={mdiMapMarkerOutline} size={13} /> Presencial</Selo> : <span className="acn-fraco">—</span>}</td>
                    <td className="acn-texto-longo acn-sac-equip">
                      <div className="acn-duas">
                        <span>{o.equipamento_nome}</span>
                        <small>{o.modelo ? o.modelo : <span className="acn-txt-erro acn-sac-icone-texto"><Icone path={mdiAlertOutline} size={12} /> sem modelo</span>}</small>
                        {o.is_manutencao_veicular ? (
                          <small>{o.chassi ? <span className="acn-sac-icone-texto"><Icone path={mdiWrenchOutline} size={12} /> {o.chassi}</span> : <span className="acn-txt-erro acn-sac-icone-texto"><Icone path={mdiAlertOutline} size={12} /> sem chassi</span>}</small>
                        ) : (
                          <small>{o.numero_serie ? `SN ${o.numero_serie}` : <span className="acn-txt-erro acn-sac-icone-texto"><Icone path={mdiAlertOutline} size={12} /> sem série</span>}</small>
                        )}
                      </div>
                    </td>
                    <td className="acn-texto-longo">{o.cliente_nome}</td>
                    <td className="acn-num">{fmtDt(o.data_abertura)}</td>
                    <td className="acn-num">
                      {/* a classe de cor vai no span: a regra das células da tabela vence a classe quando ela está no <td> */}
                      <span className={o.prazo_orcamento && String(o.prazo_orcamento).slice(0,10) < hojeISO() && ['Diagnóstico','Aberta'].includes(o.status!) ? 'acn-txt-erro' : ''}>{fmtDt(o.prazo_orcamento)}</span>
                    </td>
                    <td className="acn-num acn-dir acn-sac-valor">{(() => {
                      const v = Number(o.valor_orcamento) || 0;
                      const itensTotal = Array.isArray(o.itens_cotacao) && o.itens_cotacao.length
                        ? o.itens_cotacao.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0), 0)
                        : 0;
                      const total = v > 0 ? v : (itensTotal > 0 ? itensTotal : null);
                      return fmtVal(total);
                    })()}</td>
                    {colunasDeTempo && <td className="acn-num">
                      <span className={o.kpi_orcamento_horas ? 'acn-txt-info' : 'acn-fraco'}>{o.kpi_orcamento_horas ? `${Number(o.kpi_orcamento_horas).toFixed(1)}h` : '—'}</span>
                    </td>}
                    {colunasDeTempo && <td className="acn-num">
                      <span className={o.kpi_execucao_horas ? 'acn-forte' : 'acn-fraco'}>{o.kpi_execucao_horas ? `${Number(o.kpi_execucao_horas).toFixed(1)}h` : '—'}</span>
                      {difHoras && (
                        <span className={'acn-sac-horas ' + (cobrouMais ? 'acn-txt-ok' : 'acn-txt-erro')}
                          title={`Cobrado: ${Number(o.horas_cobradas_cotacao).toFixed(1)}h | Real: ${Number(o.kpi_execucao_horas).toFixed(1)}h`}>
                          <Icone path={mdiTimerOutline} size={12} /><Icone path={cobrouMais ? mdiMenuUp : mdiMenuDown} size={16} />
                        </span>
                      )}
                    </td>}
                    <td>
                      <Selo familia={FAMILIA_STATUS_SAC[o.status!] || 'neutro'}>{o.status}</Selo>
                      <QuemAgeDaOS os={o} /><BarraDaOS os={o} />
                      {o.revisao_pendente && (
                        <div><span className="acn-txt-erro acn-sac-icone-texto acn-sac-revisao"><Icone path={mdiAlertOutline} size={12} /> Revisão pendente</span></div>
                      )}
                    </td>
                    <td><div className="acn-acoes-linha quebra">{renderAcoes(o)}</div></td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>}
      </div>

      {passagemLote && <PassagemEmLoteModal oss={passagemLote.oss} passagemInicial={passagemLote.inicial} salvando={passagemSalvando} onConfirmar={gravarPassagemEmLote} onClose={() => setPassagemLote(null)} />}
      {registroAtend && <RegistrarAtendimentoModal candidatas={registroAtend.candidatas} marcadasInicio={registroAtend.marcadas} naoEntram={registroAtend.naoEntram} salvando={registroSalvando}
        onConfirmar={registrarAtendimentos} onClose={() => setRegistroAtend(null)} />}

      {/* ════════ MODAL NOVA OS ════════ */}
      {/* Etapa 12d4 (01/10/2026): só aparência — mesmos campos, textos, ordem e lógica; seções em quadros, no molde das janelas do RH (cabeçalho, corpo que rola, rodapé fixo). Fecha só pelo ✕ ou pelo Cancelar, como antes. */}
      {modalNova && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-sac-nova">

            {/* Header */}
            <div className="acn-modal-cab">
              <div>
                <span className="modal-title"><Icone path={mdiClipboardTextOutline} size={18} /> Nova Ordem de Serviço</span>
                <div className="acn-ajuda">Preencha os dados para abertura da OS</div>
              </div>
              <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Fechar" onClick={()=>setModalNova(false)} />
            </div>

            <div className="acn-modal-corpo acn-form-cheio">

            {/* CLASSIFICAÇÃO */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Classificação</div>

              {/* Toggle: OS de Veículo */}
              <label className={'acn-sac-opcao' + (form.is_veiculo ? ' on' : '')}>
                <input type="checkbox" checked={form.is_veiculo}
                  onChange={e=>setForm(f=>({...f,is_veiculo:e.target.checked}))} />
                <span className="acn-forte acn-sac-icone-texto"><Icone path={mdiCarOutline} size={16} /> OS de Veículo / Manutenção Veicular</span>
                <span className="acn-fraco">
                  {form.is_veiculo
                    ? '→ Fluxo de manutenção veicular habilitado'
                    : '(marque se for manutenção de veículo)'}
                </span>
              </label>

              {/* Telecom (03/12/2026): marca o atendimento em campo como do Telecom (junto da classificação, à vista: o resto da Nova OS fica em "Mais dados"); a aba Campo do Telecom lista essas OS ligadas às viagens */}
              <label className={'acn-sac-opcao' + (form.atendimento_setor === 'Telecom' ? ' on' : '')}>
                <input type="checkbox" checked={form.atendimento_setor === 'Telecom'}
                  onChange={e=>setForm(f=>({...f,atendimento_setor:e.target.checked ? 'Telecom' : ''}))} />
                <span className="acn-forte acn-sac-icone-texto"><Icone path={mdiAccessPoint} size={16} /> O atendimento em campo é do Telecom</span>
                <span className="acn-fraco">(a OS aparece na aba Campo do Telecom, junto das viagens)</span>
              </label>

              <div className="form-group">
                <label className="acn-label">Empresa *</label>
                <Chips ativo={form.empresa} rotulo="Empresa da OS" onChange={emp=>setForm(f=>({...f,empresa:emp}))}
                  itens={EMPRESAS_OS.map(emp => ({ id: emp, rotulo: emp }))} />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="acn-label">Tipo de Serviço *</label>
                  <select className="acn-input" value={form.tipo_servico} onChange={e=>{ const v = e.target.value; setForm(f=>({...f,tipo_servico:v, ...(v !== 'Garantia' ? { garantia_id:null, cobranca:'' as const, _garantia_numero:'' } : {})})); }}>
                    {tiposServico.filter(t=>t.ativo).map(t=>(
                      <option key={t.id} value={t.nome}>{t.nome}</option>
                    ))}
                    {tiposServico.length === 0 && (
                      <><option>Orçamento</option><option>Conserto</option><option>Troca</option><option>Garantia</option></>
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label className="acn-label">Categoria (Tipo Projeto)</label>
                  <select className="acn-input" value={form.tipo_projeto}
                    onChange={e=>setForm(f=>({...f,tipo_projeto:e.target.value}))}>
                    <option value="">Selecione...</option>
                    {tiposProjeto.map(t=><option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group acn-sac-equip-campo">
                  <label className="acn-label acn-sac-rotulo-acao">Tipo de Equipamento *{' '}
                    <Botao pequeno variante="discreto" icone={mdiPlus} onClick={()=>setModalNovoEquip(true)}>novo</Botao>
                  </label>
                  <select className="acn-input" value={form.equipamento_nome}
                    onChange={e=>setForm(f=>({...f,equipamento_nome:e.target.value}))}>
                    <option value="">Selecione...</option>
                    {equipamentos.map(e=><option key={e.id} value={e.nome}>{e.nome}</option>)}
                  </select>
                </div>
                <div className="form-group acn-sac-qtd">
                  <label className="acn-label">Quantidade</label>
                  <input type="number" min={1} max={20} className="acn-input" value={form.quantidade}
                    onChange={e=>handleQtdChange(Number(e.target.value))} />
                </div>
              </div>
            </div>

            {/* GARANTIA: a ficha da aba Garantia é a porta de entrada (S1 do PLANO_SAC_FLUXO.md, 27/10/2026) */}
            {form.tipo_servico === 'Garantia' && (
              <div className="acn-quadro tom-info" data-teste="ficha-da-garantia">
                <div className="acn-quadro-titulo"><span className="acn-sac-icone-texto"><Icone path={mdiShieldCheckOutline} size={14} /> Atendimento de garantia (ficha) *</span></div>
                {form.garantia_id ? (
                  <>
                    <div className="acn-sac-crm-escolhido">
                      <span className="acn-txt-ok acn-sac-icone-texto"><Icone path={mdiCheck} size={15} /> {form._garantia_numero || 'Ficha escolhida'}</span>
                      <Botao data-acn-altera pequeno variante="discreto" icone={mdiClose} onClick={()=>setForm(f=>({...f,garantia_id:null,cobranca:'' as const,_garantia_numero:'',quem_executa:'' as const,_terceiro_nome:''}))}>Trocar</Botao>
                    </div>
                    <div className="form-group">
                      <label className="acn-label">Esta OS será *</label>
                      <Chips ativo={form.cobranca || 'garantia'} rotulo="Cobrança da OS" onChange={v=>setForm(f=>({...f,cobranca:v as typeof form.cobranca}))}
                        itens={[{ id: 'garantia', rotulo: ROTULOS_COBRANCA.garantia }, { id: 'cobrada', rotulo: ROTULOS_COBRANCA.cobrada }]} />
                      <div className="acn-ajuda">
                        {(form.cobranca || 'garantia') === 'garantia'
                          ? 'Garantia dentro da cobertura ou cortesia: não passa por cotação nem aprovação do cliente e não vai ao Fiscal; termina em Entregue.'
                          : 'Fora da cobertura e cobrada do cliente: segue o fluxo pago (cotação ou orçamento, aprovação, execução e Fiscal).'}
                      </div>
                    </div>
                    {form.quem_executa === QUEM_EXECUTA_TERCEIRO && (
                      <Faixa tom="info">
                        A ficha diz que quem executa é um terceiro{form._terceiro_nome ? <> (<strong>{form._terceiro_nome}</strong>)</> : null}: esta OS fica com o SAC e não entra na fila da Adaptação (o veículo não vem à fábrica).
                        Quando o terceiro terminar, use <strong>Registrar atendimento já realizado</strong> no menu da OS. O material a enviar sai pela ficha, em <strong>Enviar material ao cliente</strong>.
                      </Faixa>
                    )}
                  </>
                ) : (
                  <>
                    <div className="acn-ajuda">A garantia começa pela ficha da aba Garantia (avaliação da cobertura, fornecedor, custos e autorização). Escolha o atendimento: o cliente, o veículo e a falha vêm preenchidos.</div>
                    {fichas.carregando && <div className="acn-ajuda">Lendo os atendimentos de garantia...</div>}
                    {fichas.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={()=>setFichas({ lista: [], erro: '', carregando: false, lida: false })}>Tentar de novo</Botao>}>Não foi possível ler os atendimentos de garantia ({fichas.erro}).</Faixa>}
                    {fichas.lida && !fichas.erro && fichas.lista.length === 0 && (
                      <Faixa tom="atencao" acao={<Botao pequeno onClick={()=>{ setModalNova(false); setAbaAtiva('garantia'); }}>Abrir a aba Garantia</Botao>}>
                        Nenhum atendimento de garantia liberado para gerar OS. Abra ou conduza a ficha na aba Garantia (a avaliação técnica precisa estar registrada).
                      </Faixa>
                    )}
                    {fichas.lista.length > 0 && (
                      <select className="acn-input" aria-label="Atendimento de garantia" value="" onChange={e=>{ const g = fichas.lista.find((x)=>x.id===e.target.value); if (g) escolherFicha(g); }}>
                        <option value="">Escolha o atendimento de garantia...</option>
                        {fichas.lista.map((g)=><option key={g.id} value={g.id}>{rotuloDaFicha(g)}</option>)}
                      </select>
                    )}
                  </>
                )}
              </div>
            )}

            {/* EQUIPAMENTOS — um card por unidade */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">
                Dados do{equipLista.length > 1 ? 's' : ''} Equipamento{equipLista.length > 1 ? 's' : ''} ({equipLista.length})
              </div>
              {equipLista.length > 1 && (
                <label className="acn-sac-lote-opcao">
                  <input type="checkbox" checked={criarEmLote} onChange={e => setCriarEmLote(e.target.checked)} />
                  Criar uma OS para cada equipamento (lote) — cada uma com o seu número; o quadro mostra o lote num card só
                </label>
              )}
              {equipLista.map((eq, idx) => (
                <div key={idx} className="acn-sac-unid">
                  {equipLista.length > 1 && (
                    <div className="acn-sac-unid-cab">
                      <Selo familia="marca" ponto={false}>#{idx+1}</Selo>
                      <span className="acn-ajuda">Equipamento {idx+1} de {equipLista.length}</span>
                    </div>
                  )}
                  <div className="form-row">
                    <div className="form-group">
                      <label className="acn-label">Marca</label>
                      <input className="acn-input" value={eq.marca}
                        onChange={e=>setEquipLista(l=>l.map((x,i)=>i===idx?{...x,marca:e.target.value}:x))} />
                    </div>
                    <div className="form-group">
                      <label className="acn-label">{(form.is_veiculo || isVeicular(form.tipo_projeto)) ? 'Veículo (catálogo)' : 'Modelo'}</label>
                      {(form.is_veiculo || isVeicular(form.tipo_projeto)) ? (
                        /* 08/10/2026 (pedido do usuário): na OS de veículo o modelo vem do MESMO cadastro de veículos da OP (marca, modelo e ano; dá para cadastrar um novo no "+ Novo"),
                           em vez de texto livre. O texto do modelo continua sendo gravado (relatórios e busca antigos seguem enxergando) e o id da ficha fica junto na lista de equipamentos da OS. */
                        <SelectVeiculo valor={eq.veiculo_id || ''} currentUser={currentUser}
                          placeholder="Procure o veículo (marca, modelo ou ano)"
                          onChange={(id: string | null, ficha?: { nome_exibicao?: string; marca?: string } | null) => setEquipLista(l => l.map((x, i) => i === idx ? { ...x, veiculo_id: id || '', modelo: ficha?.nome_exibicao || (id ? x.modelo : ''), marca: ficha?.marca || x.marca } : x))} />
                      ) : (
                        <input className="acn-input" value={eq.modelo}
                          onChange={e=>setEquipLista(l=>l.map((x,i)=>i===idx?{...x,modelo:e.target.value}:x))} />
                      )}
                    </div>
                    {(form.is_veiculo || isVeicular(form.tipo_projeto)) ? (
                      <div className="form-group">
                        <label className="acn-label">Chassi</label>
                        <input className="acn-input" value={eq.chassi}
                          onChange={e=>setEquipLista(l=>l.map((x,i)=>i===idx?{...x,chassi:e.target.value}:x))} />
                      </div>
                    ) : (
                      <div className="form-group">
                        <label className="acn-label">Nº de Série</label>
                        <input className="acn-input" value={eq.numero_serie}
                          onChange={e=>setEquipLista(l=>l.map((x,i)=>i===idx?{...x,numero_serie:e.target.value}:x))} />
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="acn-label">Defeito Reclamado *</label>
                    <textarea className="acn-input" rows={2} value={eq.defeito}
                      onChange={e=>setEquipLista(l=>l.map((x,i)=>i===idx?{...x,defeito:e.target.value}:x))} />
                  </div>
                </div>
              ))}
            </div>

            {/* OBSERVAÇÕES GERAIS */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Observações Gerais</div>
              <MencaoTextarea value={form.observacoes||''} rows={2}
                placeholder="Observações adicionais... @Nome para mencionar alguém"
                onChange={v=>setForm(f=>({...f,observacoes:v}))} />
            </div>

            {/* DADOS DO CLIENTE */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Dados do Cliente</div>
              <div className="form-row">
                <div className="form-group acn-sac-dobro"><label className="acn-label">Nome do Cliente *</label>
                  <ClienteAutocomplete
                    value={form.cliente_nome}
                    onChange={v=>setForm(f=>({...f,cliente_nome:v.toUpperCase(),_cliente_id:null,_cliente_obj:null}))}
                    onSelect={c=>{ const d=clienteToForm(c); setForm(f=>({...f,cliente_nome:d.cliente_nome,empresa_orgao:d.empresa_orgao,cpf_cnpj:d.cpf_cnpj,telefone:d.telefone,email:d.email,endereco:d.endereco,_cliente_id:d._cliente_id,_cliente_obj:d._cliente_obj})); }}
                  /></div>
                <div className="form-group"><label className="acn-label">Empresa / Órgão</label>
                  <input className="acn-input" value={form.empresa_orgao} onChange={e=>setForm(f=>({...f,empresa_orgao:e.target.value}))} /></div>
                <div className="form-group"><label className="acn-label">CPF / CNPJ</label>
                  <input className="acn-input" value={form.cpf_cnpj} onChange={e=>setForm(f=>({...f,cpf_cnpj:e.target.value}))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group acn-sac-dobro"><label className="acn-label">Endereço</label>
                  <input className="acn-input" value={form.endereco} onChange={e=>setForm(f=>({...f,endereco:e.target.value}))} /></div>
                <div className="form-group"><label className="acn-label">Telefone</label>
                  <CampoTelefone valor={form.telefone} onChange={v=>setForm(f=>({...f,telefone:v}))} /></div>
                <div className="form-group"><label className="acn-label">E-mail</label>
                  <input type="email" className="acn-input" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
              </div>
            </div>

            {/* PRAZOS */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Prazos</div>
              <div className="form-row">
                {form.tipo_servico !== 'Garantia' && (
                  <div className="form-group"><label className="acn-label">Prazo para Orçamento</label>
                    <input type="date" className="acn-input" value={form.prazo_orcamento}
                      onChange={e=>setForm(f=>({...f,prazo_orcamento:e.target.value}))} /></div>
                )}
                {form.tipo_servico === 'Garantia' && (
                  <div className="form-group"><label className="acn-label">Data Prevista de Entrega</label>
                    <input type="date" className="acn-input" value={form.data_prevista_entrega}
                      onChange={e=>setForm(f=>({...f,data_prevista_entrega:e.target.value}))} /></div>
                )}
                {(form.is_veiculo || isVeicular(form.tipo_projeto)) && form.tipo_avaliacao !== 'Remota' && !(form.tipo_servico === 'Garantia' && form.quem_executa === QUEM_EXECUTA_TERCEIRO) && (
                  <div className="form-group"><label className="acn-label">Previsão de chegada do veículo</label>
                    <input type="date" className="acn-input" min={hojeISO()} value={form.previsao_chegada_veiculo}
                      title="Dia em que o veículo deve chegar à fábrica: o Calendário avisa a Produção e o SAC por ela. Deixe em branco se o veículo já está aqui."
                      onChange={e=>setForm(f=>({...f,previsao_chegada_veiculo:e.target.value}))} /></div>
                )}
              </div>
            </div>

            {/* Despesas — Serviço Externo */}
            {hasDespesas && (
              <div className="acn-quadro tom-atencao">
                <div className="acn-quadro-titulo"><span className="acn-sac-icone-texto"><Icone path={mdiCarOutline} size={14} /> Despesas de Campo</span></div>
                <div className="form-row">
                  <div className="form-group"><label className="acn-label">Deslocamento (R$)</label>
                    <CampoMoeda className="acn-input" placeholder="0,00"
                      value={form.despesa_deslocamento} onChange={reais =>setForm(f=>({...f,despesa_deslocamento:reais}))} /></div>
                  <div className="form-group"><label className="acn-label">Hospedagem (R$)</label>
                    <CampoMoeda className="acn-input" placeholder="0,00"
                      value={form.despesa_hospedagem} onChange={reais =>setForm(f=>({...f,despesa_hospedagem:reais}))} /></div>
                  <div className="form-group"><label className="acn-label">Alimentação (R$)</label>
                    <CampoMoeda className="acn-input" placeholder="0,00"
                      value={form.despesa_alimentacao} onChange={reais =>setForm(f=>({...f,despesa_alimentacao:reais}))} /></div>
                  <div className="form-group acn-sac-total">
                    <Selo familia="atencao" ponto={false}>
                      Total: R$ {(
                        (parseFloat(form.despesa_deslocamento.replace(',','.')||'0')||0) +
                        (parseFloat(form.despesa_hospedagem.replace(',','.')||'0')||0) +
                        (parseFloat(form.despesa_alimentacao.replace(',','.')||'0')||0)
                      ).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                    </Selo>
                  </div>
                </div>
              </div>
            )}

            {/* Manutenção Veicular — campos específicos */}
            {form.is_veiculo && (
              <div className="acn-quadro tom-info">
                <div className="acn-quadro-titulo"><span className="acn-sac-icone-texto"><Icone path={mdiCarOutline} size={14} /> Manutenção Veicular</span></div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="acn-label">Tipo de Avaliação *</label>
                    {form.tipo_servico === 'Garantia' && (form.cobranca || 'garantia') === 'garantia' ? (
                      <div className="acn-ajuda" data-teste="sem-avaliacao-na-garantia">Garantia sem cobrança não tem cotação: a Produção marca a data de atendimento do veículo.</div>
                    ) : (<>
                    <div className="acn-sac-avaliacao">
                      {['Presencial','Remota'].map(v=>(
                        <label key={v} className={'acn-sac-opcao' + (form.tipo_avaliacao===v ? ' on' : '')}>
                          <input type="radio" name="tipo_avaliacao" value={v}
                            checked={form.tipo_avaliacao===v}
                            onChange={()=>setForm(f=>({...f,tipo_avaliacao:v as typeof form.tipo_avaliacao}))} />
                          <Icone path={v==='Presencial'?mdiWrenchOutline:mdiAccessPoint} size={15} /> {v}
                        </label>
                      ))}
                    </div>
                    <div className="acn-ajuda">
                      {form.tipo_avaliacao==='Presencial'
                        ? '→ A Produção marca a data do atendimento; o SAC confirma a data com o cliente (Aceite SAC)'
                        : '→ SAC insere itens e envia cotação ao cliente para aprovação'}
                    </div>
                    </>)}
                  </div>
                  <div className="form-group">
                    <label className="acn-check">
                      <input type="checkbox" checked={form.acompanhamento_engenharia}
                        onChange={e=>setForm(f=>({...f,acompanhamento_engenharia:e.target.checked}))} />
                      <span className="acn-sac-icone-texto"><Icone path={mdiCogOutline} size={15} /> Acompanhamento de Engenharia</span>
                    </label>
                    <div className="acn-ajuda">Cria demanda adicional para a Engenharia acompanhar.</div>
                  </div>
                </div>
              </div>
            )}

            {/* Info */}
            {!form.is_veiculo && form.tipo_servico !== 'Garantia' && !form._viagem_id && (
              <Faixa tom="info">A OS será encaminhada automaticamente para o <strong>Laboratório</strong> para diagnóstico e elaboração do orçamento.</Faixa>
            )}
            {!form.is_veiculo && form.tipo_servico === 'Garantia' && (
              <Faixa tom="ok">Garantia é <strong>aprovada automaticamente</strong>. O Laboratório receberá a OS para execução direta.</Faixa>
            )}

            {/* M1 (03/11/2026): o que quase toda OS não usa fica recolhido; o veículo e os avisos da OS seguem à vista */}
            <details className="acn-mais-dados" open={maisDados} onToggle={e => setMaisDados((e.currentTarget as HTMLDetailsElement).open)} data-teste="mais-dados">
              <summary className="acn-mais-dados-cab">
                <span>Mais dados (acessórios, fotos, faturamento, valores e vínculo com o CRM)</span>
                {(() => {
                  const p = [form.acessorios?.length ? 'acessórios' : '', (fotosEntradaFiles.length || arquivosEntradaFiles.length) ? 'arquivos' : '', (form.cnpj_faturamento || form.razao_social_faturamento || form.endereco_faturamento) ? 'faturamento' : '', (form.valor_total || form.valor_mao_de_obra) ? 'valores' : '', form.crm_oportunidade_id ? 'CRM' : ''].filter(Boolean);
                  return p.length ? <span className="acn-fraco" data-teste="mais-dados-resumo">Preenchido: {p.join(', ')}</span> : null;
                })()}
              </summary>
              <div className="acn-mais-dados-corpo">
            {/* Acessórios */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Checklist de Acessórios</div>
              <div className="acn-sac-add">
                <input className="acn-input" placeholder="Ex: Carregador, Manual, Cabo USB..."
                  value={acessInput} onChange={e=>setAcessInput(e.target.value)}
                  onKeyDown={e=>{ if(e.key==='Enter'&&acessInput.trim()){ setForm(f=>({...f,acessorios:[...f.acessorios,{descricao:acessInput.trim(),presente:true}]})); setAcessInput(''); }}} />
                <Botao variante="primario" icone={mdiPlus} onClick={()=>{ if(acessInput.trim()){ setForm(f=>({...f,acessorios:[...f.acessorios,{descricao:acessInput.trim(),presente:true}]})); setAcessInput(''); }}}>Add</Botao>
              </div>
              {form.acessorios.length === 0 ? (
                <div className="acn-ajuda">Nenhum acessório adicionado.</div>
              ) : (
                <div className="acn-selos">
                  {form.acessorios.map((a,i) => (
                    <label key={i} className="acn-sac-acess">
                      <input type="checkbox" checked={a.presente}
                        onChange={()=>setForm(f=>({...f,acessorios:f.acessorios.map((x,j)=>j===i?{...x,presente:!x.presente}:x)}))} />
                      {a.descricao}
                      <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover acessório"
                        onClick={async ()=>{ if (!await confirmarRemocao('o acessório "' + a.descricao + '"')) return; setForm(f=>({...f,acessorios:f.acessorios.filter((_,j)=>j!==i)})); }} />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Fotos / Arquivos entrada */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo">Fotos e Arquivos de Entrada</div>
              <div className="acn-sac-arquivos">
                <div>
                  <div className="acn-ajuda">Fotos (imagens)</div>
                  <input type="file" accept="image/*" multiple
                    onChange={e=>setFotosEntradaFiles(Array.from(e.target.files||[]))} />
                  {fotosEntradaFiles.length > 0 && <div className="acn-txt-ok acn-sac-contagem">{fotosEntradaFiles.length} foto(s)</div>}
                </div>
                <div>
                  <div className="acn-ajuda">Documentos (PDF, Word, etc.)</div>
                  <input type="file" multiple
                    onChange={e=>setArquivosEntradaFiles(Array.from(e.target.files||[]))} />
                  {arquivosEntradaFiles.length > 0 && <div className="acn-txt-ok acn-sac-contagem">{arquivosEntradaFiles.length} arquivo(s)</div>}
                </div>
              </div>
            </div>

            {/* Dados de Faturamento (OS sem cobrança não tem nota) */}
            {!(form.tipo_servico === 'Garantia' && (form.cobranca || 'garantia') === 'garantia') && <div className="acn-quadro">
              <div className="acn-quadro-titulo">Dados de Faturamento (Fiscal / NF)</div>
              <div className="form-row">
                <div className="form-group"><label className="acn-label">CNPJ / CPF Faturamento</label>
                  <input className="acn-input" placeholder="Pode ser diferente do cliente"
                    value={form.cnpj_faturamento} onChange={e=>setForm(f=>({...f,cnpj_faturamento:e.target.value}))} /></div>
                <div className="form-group acn-sac-dobro"><label className="acn-label">Razão Social / Nome Faturamento</label>
                  <input className="acn-input"
                    value={form.razao_social_faturamento} onChange={e=>setForm(f=>({...f,razao_social_faturamento:e.target.value}))} /></div>
              </div>
              <div className="form-group"><label className="acn-label">Endereço Faturamento</label>
                <input className="acn-input"
                  value={form.endereco_faturamento} onChange={e=>setForm(f=>({...f,endereco_faturamento:e.target.value}))} /></div>
            </div>}

            {/* Financeiro / Comissões */}
            <div className="acn-quadro tom-ok">
              <div className="acn-quadro-titulo"><span className="acn-sac-icone-texto"><Icone path={mdiCurrencyUsd} size={14} /> Valores Financeiros (Comissões)</span></div>
              <div className="form-row">
                <div className="form-group acn-sac-valor-campo"><label className="acn-label">Valor Total (R$)</label>
                  <CampoMoeda className="acn-input" placeholder="0,00"
                    value={form.valor_total||''} onChange={reais =>setForm(f=>({...f,valor_total:reais}))} /></div>
                <div className="form-group acn-sac-valor-campo"><label className="acn-label">Mão de Obra (R$)</label>
                  <CampoMoeda className="acn-input" placeholder="0,00"
                    value={form.valor_mao_de_obra||''} onChange={reais =>setForm(f=>({...f,valor_mao_de_obra:reais}))} /></div>
              </div>
            </div>

            {form._viagem_id && (
              <Faixa tom="info">Esta OS nasce ligada à viagem «{form._viagem_titulo || 'sem título'}». Ela não abre demanda no Laboratório: o técnico leva a OS impressa, atende no cliente e o cliente assina.</Faixa>
            )}

            {/* ── Vínculo CRM (opcional) ── */}
            <div className="acn-quadro">
              <div className="acn-quadro-titulo"><span className="acn-sac-icone-texto"><Icone path={mdiLinkVariant} size={14} /> Vínculo Comercial/CRM (opcional)</span></div>
              {form.crm_oportunidade_id ? (
                <div className="acn-sac-crm-escolhido">
                  <span className="acn-txt-ok acn-sac-icone-texto"><Icone path={mdiCheck} size={15} /> {form._crm_titulo}</span>
                  <Botao pequeno variante="discreto" icone={mdiClose}
                    onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:null,_crm_titulo:''}));setCrmBusca('');setCrmSugestoes([]);}}>
                    Remover
                  </Botao>
                </div>
              ) : (
                <div className="acn-sugestao">
                  <input className="acn-input" placeholder="Buscar oportunidade CRM para vincular..."
                    value={crmBusca}
                    onChange={async e => {
                      const q = e.target.value;
                      setCrmBusca(q);
                      if (q.length < 2) { setCrmSugestoes([]); return; }
                      setCrmBuscando(true);
                      const { data } = await supabase.from('crm_oportunidades_basico')
                        .select('id,titulo,orgao,funil')
                        .or(`titulo.ilike.%${q}%,orgao.ilike.%${q}%`)
                        .order('atualizado_em', { ascending: false })
                        .limit(8);
                      setCrmSugestoes(data || []);
                      setCrmBuscando(false);
                    }}
                  />
                  {crmBuscando && <span className="acn-fraco acn-sac-crm-buscando">...</span>}
                  {crmSugestoes.length > 0 && (
                    <div className="acn-sugestao-lista">
                      {crmSugestoes.map(c => (
                        <div key={c.id} className="acn-sugestao-item acn-sac-crm-item"
                          onClick={()=>{setForm(f=>({...f,crm_oportunidade_id:c.id,_crm_titulo:c.titulo||c.orgao||'—'}));setCrmBusca('');setCrmSugestoes([]);}}>
                          <Icone path={c.funil==='licitacao'?mdiBankOutline:mdiBriefcaseOutline} size={14} />
                          <span>{c.titulo||'—'}</span>
                          {c.orgao && <span className="acn-fraco">{c.orgao}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

              </div>
            </details>
            </div>

            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao data-acn-salvar variante="primario" onClick={criarOS} disabled={salvando}>{salvando?'Salvando...':'ABRIR OS'}</Botao>
              <Botao onClick={()=>setModalNova(false)}>Cancelar</Botao>
              {faltaNaNovaOS(form, equipLista).length > 0 && <span className="acn-txt-erro acn-sac-falta" data-teste="falta-nova-os">Falta: {faltaNaNovaOS(form, equipLista).join(' · ')}</span>}
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL ORÇAMENTO (confirmar/editar antes de enviar) ════════ */}
      {/* Etapa 12d5 (01/10/2026): só aparência das janelas de orçamento, aprovação, reprovação, entrega e anexar — campos, textos, ordem e lógica são os de antes, no molde das janelas do RH
          (cabeçalho, corpo que rola, rodapé fixo com o botão principal à direita). Continuam fechando só pelo Cancelar/Fechar, como antes. */}
      {modalOrc && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiSendOutline} size={18} /> Enviar Orçamento ao Cliente — {modalOrc.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">Cliente: {modalOrc.cliente_nome} | {modalOrc.equipamento_nome}</div>
              {modalOrc.observacoes_lab && (
                <Faixa tom="info"><strong>Diagnóstico do Lab:</strong> {modalOrc.observacoes_lab}</Faixa>
              )}
              <div className="form-group">
                <label className="acn-label">Valor do Orçamento (R$) *</label>
                <CampoMoeda className="acn-input" placeholder="Ex: 1.500,00"
                  value={orcForm.valor} onChange={reais =>setOrcForm(f=>({...f,valor:reais}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Condições de Pagamento</label>
                <textarea className="acn-input" rows={2}
                  placeholder="Ex: 50% entrada + 50% na retirada"
                  value={orcForm.condicoes} onChange={e=>setOrcForm(f=>({...f,condicoes:e.target.value}))} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" onClick={enviarOrcamento}>ENVIAR AO CLIENTE</Botao>
              <Botao onClick={()=>setModalOrc(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL APROVAÇÃO ════════ */}
      {modalAprov && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiCheckCircleOutline} size={18} /> Aprovação de Orçamento — {modalAprov.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <Faixa tom="ok">
                <strong>Valor:</strong> {fmtVal(modalAprov.valor_orcamento)} &nbsp;|&nbsp;
                <strong>Condições:</strong> {modalAprov.condicoes_pagamento || '—'}
              </Faixa>
              <div className="form-group">
                <label className="acn-label">Nome do Aprovador *</label>
                <input className="acn-input"
                  value={aprovForm.nome} onChange={e=>setAprovForm(f=>({...f,nome:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Data Prevista de Entrega</label>
                <input type="date" className="acn-input"
                  value={aprovForm.data_entrega} onChange={e=>setAprovForm(f=>({...f,data_entrega:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Assinatura do Aprovador *</label>
                {aprovForm.sig ? (
                  <div className="acn-sac-assinatura">
                    <img src={aprovForm.sig} alt="Assinatura" />
                    <Botao pequeno variante="discreto" onClick={()=>setAprovForm(f=>({...f,sig:null}))}>Limpar</Botao>
                  </div>
                ) : <SignCanvas onSave={(d)=>setAprovForm(f=>({...f,sig:d}))} />}
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" onClick={salvarAprovacao}>CONFIRMAR APROVAÇÃO</Botao>
              <Botao variante="perigo-sec" onClick={()=>{setModalRepr(modalAprov);setReprForm({motivo:'',data_retirada:'',nome_retirada:''});setModalAprov(null);}}>REPROVAR</Botao>
              <Botao onClick={()=>setModalAprov(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL REPROVAÇÃO ════════ */}
      {modalRepr && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiCloseCircleOutline} size={18} /> Reprovação — {modalRepr.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label">Motivo da Reprovação *</label>
                <textarea className="acn-input" rows={3}
                  value={reprForm.motivo} onChange={e=>setReprForm(f=>({...f,motivo:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Data de Retirada do Equipamento</label>
                <input type="date" className="acn-input"
                  value={reprForm.data_retirada} onChange={e=>setReprForm(f=>({...f,data_retirada:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Nome de Quem Retirou</label>
                <input className="acn-input"
                  value={reprForm.nome_retirada} onChange={e=>setReprForm(f=>({...f,nome_retirada:e.target.value}))} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="perigo" onClick={reprovar}>CONFIRMAR REPROVAÇÃO</Botao>
              <Botao onClick={()=>setModalRepr(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL SAÍDA / ENTREGA ════════ */}
      {/* ════════ MODAL ENTREGA VEICULAR ════════ */}
      {/* Etapa 12d6 (02/10/2026): só aparência das janelas do fluxo de manutenção veicular — campos, textos, ordem e lógica são os de antes, no molde das janelas do RH (cabeçalho, corpo que rola, rodapé fixo com o botão principal à direita). */}
      {modalEntregaVeic && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiTruckDeliveryOutline} size={18} /> Entrega de Veículo — {modalEntregaVeic.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <Faixa tom="ok">
                <div>
                  <strong>Cliente:</strong> {modalEntregaVeic.cliente_nome}<br/>
                  {modalEntregaVeic.veiculo_modelo && <><strong>Veículo:</strong> {modalEntregaVeic.veiculo_modelo} — {modalEntregaVeic.veiculo_placa}</>}
                </div>
              </Faixa>
              <div className="form-group">
                <label className="acn-label">Nome de quem recebeu o veículo *</label>
                <input className="acn-input" autoFocus
                  placeholder="Nome completo do receptor"
                  value={saidaForm.nome} onChange={e=>setSaidaForm(f=>({...f,nome:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Fotos do veículo na entrega</label>
                <input type="file" accept="image/*" multiple
                  onChange={e=>setFotosSaidaFiles(Array.from(e.target.files||[]))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Assinatura de quem recebeu *</label>
                {saidaForm.sig ? (
                  <div className="acn-sac-assinatura">
                    <img src={saidaForm.sig} alt="Assinatura" />
                    <Botao pequeno variante="discreto" onClick={()=>setSaidaForm(f=>({...f,sig:null}))}>Limpar</Botao>
                  </div>
                ) : <SignCanvas onSave={(d)=>setSaidaForm(f=>({...f,sig:d}))} />}
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiCheck} onClick={confirmarEntregaVeicular}>Confirmar Entrega</Botao>
              <Botao onClick={()=>setModalEntregaVeic(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL ANEXAR ════════ */}
      {modalAnexar && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiPaperclip} size={18} /> Anexar Arquivos — {modalAnexar.numero_os}</span>
            </div>
            <div className="acn-modal-corpo">
              <div className="acn-ajuda">Cliente: <strong>{modalAnexar.cliente_nome}</strong></div>

              {/* Anexos existentes */}
              <GrupoDeArquivos zip={`${modalAnexar.numero_os || 'OS'} - arquivos`}>
              {Array.isArray(modalAnexar.arquivos_os) && modalAnexar.arquivos_os.length > 0 && (
                <div className="acn-quadro">
                  <div className="acn-quadro-titulo">Arquivos já anexados</div>
                  <div className="acn-selos">
                    {modalAnexar.arquivos_os.map((a,i:number)=>{
                      const isImg = a.tipo&&a.tipo.startsWith('image/');
                      return isImg ? (
                        <LinkDeArquivo nome={a.nome} foto key={i} valor={a.url} title={a.nome}>
                          <ImagemPrivada className="acn-sac-miniatura" valor={a.url} alt={a.nome} />
                        </LinkDeArquivo>
                      ) : (
                        <LinkDeArquivo nome={a.nome} key={i} valor={a.url} className="acn-sac-anexo-doc">
                          <Icone path={mdiFileDocumentOutline} size={14} /> {a.nome}
                        </LinkDeArquivo>
                      );
                    })}
                  </div>
                </div>
              )}
              </GrupoDeArquivos>

              {/* Upload novos */}
              <div className="acn-sac-envio">
                <div className="acn-ajuda">Imagens, PDFs, Word, Excel…</div>
                <input type="file" multiple accept={`image/*,.pdf,.doc,.docx,${EXT_PLANILHAS},.txt,.zip`}
                  onChange={e=>setAnexarFiles(Array.from(e.target.files||[]))} />
                {anexarFiles.length > 0 && (
                  <div className="acn-txt-ok acn-sac-contagem">{anexarFiles.length} arquivo(s) selecionado(s)</div>
                )}
              </div>
            </div>

            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiUpload}
                disabled={!anexarFiles.length||anexosSendoUpload}
                onClick={async()=>{
                  if (!(await anexarArquivos(modalAnexar,anexarFiles))) return;
                  setAnexarFiles([]);
                  // Refresh modalAnexar with updated data
                  const {data} = await supabase.from('sac_ordens_servico').select('*').eq('id',modalAnexar.id).single();
                  if(data) setModalAnexar(data);
                }}>
                {anexosSendoUpload ? 'Enviando...' : 'Enviar Arquivos'}
              </Botao>
              <Botao onClick={()=>setModalAnexar(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}

      {modalAprovCotacao && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiCheckCircleOutline} size={18} /> Aprovação de Cotação — {modalAprovCotacao.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <Faixa tom="ok">
                <div>
                  <strong>Cliente:</strong> {modalAprovCotacao.cliente_nome}<br/>
                  <strong>Valor:</strong> {fmtVal(modalAprovCotacao.valor_orcamento || (modalAprovCotacao.itens_cotacao||[]).reduce((s:number,i:ItemSac)=>s+(i.quantidade||1)*(i.valor_unitario||0),0))}
                </div>
              </Faixa>
              <div className="form-group">
                <label className="acn-label">Nome de quem aprovou *</label>
                <input className="acn-input" autoFocus
                  placeholder="Nome completo do aprovador"
                  value={aprovCotacaoNome} onChange={e=>setAprovCotacaoNome(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&confirmarAprovCotacao()} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiCheck} onClick={confirmarAprovCotacao}>Confirmar Aprovação</Botao>
              <Botao onClick={()=>setModalAprovCotacao(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {modalSaida && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiTruckDeliveryOutline} size={18} /> Entrega — {modalSaida.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label">Nome de Quem Retirou *</label>
                <input className="acn-input"
                  value={saidaForm.nome} onChange={e=>setSaidaForm(f=>({...f,nome:e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Fotos de Saída</label>
                <input type="file" accept="image/*" multiple
                  onChange={e=>setFotosSaidaFiles(Array.from(e.target.files||[]))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Assinatura de Retirada *</label>
                {saidaForm.sig ? (
                  <div className="acn-sac-assinatura">
                    <img src={saidaForm.sig} alt="Assinatura" />
                    <Botao pequeno variante="discreto" onClick={()=>setSaidaForm(f=>({...f,sig:null}))}>Limpar</Botao>
                  </div>
                ) : <SignCanvas onSave={(d)=>setSaidaForm(f=>({...f,sig:d}))} />}
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" onClick={salvarSaida}>CONFIRMAR ENTREGA</Botao>
              <Botao onClick={()=>setModalSaida(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAIS FLUXO VEICULAR ════════ */}

      {/* Modal: Itens da Cotação */}
      {modalItens && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-sac-jan acn-sac-jan-larga">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiClipboardListOutline} size={18} /> Itens da Cotação — {modalItens.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">Cliente: {modalItens.cliente_nome}</div>
              {/* Tabela de itens */}
              <>
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa acn-sac-tab-itens">
                    <thead>
                      <tr>
                        <th className="acn-sac-col-cod">Código</th>
                        <th>Descrição</th>
                        <th className="acn-centro acn-sac-col-qtd">Qtd</th>
                        <th className="acn-dir acn-sac-col-valor">Vl. Unit. (R$)</th>
                        <th className="acn-dir acn-sac-col-valor">Total</th>
                        <th className="acn-sac-col-x"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {localItens.map((item, idx) => (
                        <tr key={idx}>
                          <td>
                            <input className="acn-input" value={item.codigo}
                              onChange={e=>setLocalItens(p=>p.map((x,i)=>i===idx?{...x,codigo:e.target.value}:x))} placeholder="Cód." />
                          </td>
                          <td>
                            <input className="acn-input" value={item.descricao}
                              onChange={e=>setLocalItens(p=>p.map((x,i)=>i===idx?{...x,descricao:e.target.value}:x))} placeholder="Descrição do item..." />
                          </td>
                          <td>
                            <input type="number" min={1} className="acn-input acn-sac-in-centro" value={item.quantidade}
                              onChange={e=>setLocalItens(p=>p.map((x,i)=>i===idx?{...x,quantidade:Number(e.target.value)||1}:x))} />
                          </td>
                          <td>
                            <CampoMoeda className="acn-input acn-sac-in-dir" value={item.valor_unitario}
                              onChange={reais =>setLocalItens(p=>p.map((x,i)=>i===idx?{...x,valor_unitario:Number(reais)||0}:x))} />
                          </td>
                          <td className="acn-dir acn-num acn-forte">
                            {((Number(item.quantidade)||1)*(Number(item.valor_unitario)||0)).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                          </td>
                          <td>
                            <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover item"
                              onClick={async ()=>{ if (!await confirmarRemocao('este item')) return; setLocalItens(p=>p.filter((_,i)=>i!==idx)); }} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="acn-linha-total">
                        <td colSpan={4} className="acn-dir">TOTAL:</td>
                        <td className="acn-dir acn-num">
                          R$ {localItens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0),0).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                <div>
                  <Botao pequeno icone={mdiPlus}
                    onClick={()=>setLocalItens(p=>[...p,{codigo:'',descricao:'',quantidade:1,valor_unitario:0}])}>Adicionar Linha</Botao>
                </div>
                {/* Horas cobradas na cotação remota */}
                <div className="acn-quadro tom-atencao">
                  <label className="acn-label"><Icone path={mdiTimerOutline} size={14} /> Horas Cobradas na Cotação (h)</label>
                  <input type="number" min={0} step="0.5" className="acn-input acn-sac-horas-campo"
                    placeholder="Ex: 2.5"
                    value={horasCobradas}
                    onChange={e=>setHorasCobradas(e.target.value)} />
                  <div className="acn-ajuda">
                    Será comparado com as horas reais apontadas na Produção (KPI).
                  </div>
                </div>
              </>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiCheck} onClick={async ()=>{ if (await salvarItensOS(modalItens.id, localItens, horasCobradas)) setModalItens(null); }}>Salvar Itens</Botao>
              <Botao onClick={()=>setModalItens(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Enviar para Fiscal — captura nº de série dos itens instalados */}
      {modalFiscalOS && <EnviarOsAoFiscalModal os={modalFiscalOS} currentUser={currentUser} onClose={()=>setModalFiscalOS(null)} onEnviada={fetchOrdens} />}
      {modalEnviarFiscal && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-sac-jan acn-sac-jan-larga">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiSendOutline} size={18} /> Enviar para Fiscal — {modalEnviarFiscal.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">Cliente: {modalEnviarFiscal.cliente_nome}</div>
              <Faixa tom="atencao">
                Informe o nº de série de cada item instalado antes de enviar — o Fiscal precisa dessa informação para emitir a NF-e.
              </Faixa>
              <div className="acn-rolagem">
                <table className="acn-tabela acn-densa">
                  <thead>
                    <tr>
                      <th>Descrição</th>
                      <th className="acn-centro acn-sac-col-qtd">Qtd</th>
                      <th className="acn-sac-col-serie">Nº de Série</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fiscalItens.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.descricao || '—'}</td>
                        <td className="acn-centro acn-num">{item.quantidade || 1}</td>
                        <td>
                          <input className="acn-input" value={item.numero_serie || ''}
                            placeholder="Nº de série..."
                            onChange={e=>setFiscalItens(p=>p.map((x,i)=>i===idx?{...x,numero_serie:e.target.value}:x))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiSendOutline} onClick={enviarParaFiscal}>Enviar para Fiscal</Botao>
              <Botao onClick={()=>{ setModalEnviarFiscal(null); setFiscalItens([]); }}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Ver / Editar Orçamento da Produção (Presencial) */}
      {modalOrcProd && (
        <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget){setModalOrcProd(null);setOrcProdItens([]);}}}>
          <div className="modal-box acn-modal-cadastro acn-sac-jan acn-sac-jan-larga">
            <div className="acn-modal-cab">
              <span className="modal-title">
                <Icone path={orcProdModo==='ver' ? mdiEyeOutline : mdiPencilOutline} size={18} /> {orcProdModo==='ver' ? 'Orçamento da Produção' : 'Editar Orçamento'} — {modalOrcProd.numero_os}
              </span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                Cliente: <strong>{modalOrcProd.cliente_nome}</strong>
                {modalOrcProd.valor_orcamento && (
                  <> <Selo familia="ok" ponto={false}>Total atual: R$ {Number(modalOrcProd.valor_orcamento).toLocaleString('pt-BR',{minimumFractionDigits:2})}</Selo></>
                )}
              </div>

              {/* Tabs Ver / Editar */}
              <Chips ativo={orcProdModo} rotulo="Modo do orçamento"
                onChange={id=>{ if (id==='ver') { setOrcProdModo('ver'); return; } if(orcProdModo==='ver') setOrcProdItens(Array.isArray(modalOrcProd.itens_cotacao)&&modalOrcProd.itens_cotacao.length>0?modalOrcProd.itens_cotacao.map((i)=>({...i})):[{codigo:'',descricao:'',quantidade:1,valor_unitario:0}]); setOrcProdModo('editar'); }}
                itens={[{ id:'ver', rotulo:'Visualizar', icone:mdiEyeOutline }, { id:'editar', rotulo:'Editar', icone:mdiPencilOutline }]} />

              {orcProdModo === 'ver' ? (
                /* MODO VER — somente leitura */
                (!orcProdItens || orcProdItens.length === 0) ? (
                  <div className="acn-empty">Nenhum item inserido pela Produção ainda.</div>
                ) : (
                  <div className="acn-rolagem">
                    <table className="acn-tabela acn-densa">
                      <thead><tr>
                        <th>Código</th>
                        <th>Descrição</th>
                        <th className="acn-centro acn-sac-col-qtd">Qtd</th>
                        <th className="acn-dir acn-sac-col-valor">Vl. Unit.</th>
                        <th className="acn-dir acn-sac-col-valor">Total</th>
                      </tr></thead>
                      <tbody>
                        {orcProdItens.map((item,i)=>(
                          <tr key={i}>
                            <td className="acn-fraco">{item.codigo||'—'}</td>
                            <td className="acn-forte">{item.descricao||'—'}</td>
                            <td className="acn-centro acn-num">{item.quantidade||1}</td>
                            <td className="acn-dir acn-num">R$ {Number(item.valor_unitario||0).toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                            <td className="acn-dir acn-num acn-forte">R$ {((Number(item.quantidade)||1)*(Number(item.valor_unitario)||0)).toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot><tr className="acn-linha-total">
                        <td colSpan={4} className="acn-dir">TOTAL:</td>
                        <td className="acn-dir acn-num">
                          R$ {orcProdItens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0),0).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                        </td>
                      </tr></tfoot>
                    </table>
                  </div>
                )
              ) : (
                /* MODO EDITAR */
                <>
                  <Faixa tom="atencao">
                    Editar o orçamento não altera a aprovação — use para corrigir valores antes de comunicar o cliente.
                  </Faixa>
                  <div className="acn-rolagem">
                    <table className="acn-tabela acn-densa acn-sac-tab-itens">
                      <thead><tr>
                        <th className="acn-sac-col-cod">Código</th>
                        <th>Descrição</th>
                        <th className="acn-centro acn-sac-col-qtd">Qtd</th>
                        <th className="acn-dir acn-sac-col-valor">Vl. Unit.</th>
                        <th className="acn-dir acn-sac-col-valor">Total</th>
                        <th className="acn-sac-col-x"></th>
                      </tr></thead>
                      <tbody>
                        {orcProdItens.map((item,idx)=>(
                          <tr key={idx}>
                            <td>
                              <input className="acn-input" value={item.codigo||''} onChange={e=>setOrcProdItens(p=>p.map((x,i)=>i===idx?{...x,codigo:e.target.value}:x))} />
                            </td>
                            <td>
                              <input className="acn-input" value={item.descricao||''} onChange={e=>setOrcProdItens(p=>p.map((x,i)=>i===idx?{...x,descricao:e.target.value}:x))} placeholder="Peça / serviço..." />
                            </td>
                            <td>
                              <input type="number" min={1} className="acn-input acn-sac-in-centro" value={item.quantidade||1} onChange={e=>setOrcProdItens(p=>p.map((x,i)=>i===idx?{...x,quantidade:Number(e.target.value)||1}:x))} />
                            </td>
                            <td>
                              <CampoMoeda className="acn-input acn-sac-in-dir" value={item.valor_unitario||0} onChange={reais =>setOrcProdItens(p=>p.map((x,i)=>i===idx?{...x,valor_unitario:Number(reais)||0}:x))} />
                            </td>
                            <td className="acn-dir acn-num acn-forte">
                              {((Number(item.quantidade)||1)*(Number(item.valor_unitario)||0)).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                            </td>
                            <td>
                              <Botao pequeno variante="discreto" icone={mdiClose} aria-label="Remover item" onClick={async ()=>{ if (!await confirmarRemocao('este item do orçamento')) return; setOrcProdItens(p=>p.filter((_,i)=>i!==idx)); }} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot><tr className="acn-linha-total">
                        <td colSpan={4} className="acn-dir">TOTAL:</td>
                        <td className="acn-dir acn-num">
                          R$ {orcProdItens.reduce((s,i)=>s+(Number(i.quantidade)||1)*(Number(i.valor_unitario)||0),0).toLocaleString('pt-BR',{minimumFractionDigits:2})}
                        </td>
                        <td></td>
                      </tr></tfoot>
                    </table>
                  </div>
                  <div>
                    <Botao pequeno icone={mdiPlus}
                      onClick={()=>setOrcProdItens(p=>[...p,{codigo:'',descricao:'',quantidade:1,valor_unitario:0}])}>
                      Adicionar Item
                    </Botao>
                  </div>
                </>
              )}
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              {orcProdModo === 'ver' ? (
                <Botao onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}>Fechar</Botao>
              ) : (<>
                <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarEdicaoOrcProd}>Salvar Alterações</Botao>
                <Botao onClick={()=>{setModalOrcProd(null);setOrcProdItens([])}}>Cancelar</Botao>
              </>)}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Aceite SAC — confirma data definida pela Produção com o cliente */}
      {modalAceiteSAC && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiClipboardCheckOutline} size={18} /> Aceite SAC — {modalAceiteSAC.numero_os}</span>
            </div>
            <div className="acn-modal-corpo">
              <div className="acn-ajuda">Cliente: {modalAceiteSAC.cliente_nome}</div>
              <div className="acn-quadro tom-info">
                <div className="acn-quadro-titulo">Data definida pela Produção:</div>
                <div className="acn-forte acn-sac-data-grande">
                  {modalAceiteSAC.data_provisionamento
                    ? new Date(modalAceiteSAC.data_provisionamento+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})
                    : '—'}
                  {modalAceiteSAC.periodo_provisionamento ? ` — ${modalAceiteSAC.periodo_provisionamento}` : ''}
                </div>
              </div>
              <Faixa tom="info">
                Confirme se o cliente aceitou esta data para entrega/chegada do veículo.
              </Faixa>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiCheck} onClick={()=>confirmarAceiteSAC(modalAceiteSAC)}>Cliente Confirmou</Botao>
              <Botao variante="perigo-sec" icone={mdiClose} onClick={()=>rejeitarAceiteSAC(modalAceiteSAC)}>Não Confirmou</Botao>
              <Botao onClick={()=>setModalAceiteSAC(null)}>Fechar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL NOVO EQUIPAMENTO ════════ */}
      {/* Etapa 12d7 (02/10/2026): só aparência das janelas de novo equipamento, responsável e valores financeiros — campos, textos, ordem e lógica são os de antes, no molde das janelas do RH. */}
      {modalNovoEquip && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiPlus} size={18} /> Novo Tipo de Equipamento</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label">Nome do Equipamento *</label>
                <input className="acn-input" value={novoEquip}
                  onChange={e=>setNovoEquip(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&salvarEquipamento()} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarEquipamento}>SALVAR</Botao>
              <Botao onClick={()=>setModalNovoEquip(false)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL EDITAR RESPONSÁVEL OS ════════ */}
      {modalEditRespOS && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiAccountEditOutline} size={18} /> Responsável — {modalEditRespOS.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                Atual: <strong>{modalEditRespOS.responsavel_nome || '—'}</strong>
              </div>
              <div className="form-group">
                <label className="acn-label">Novo Responsável</label>
                <ColaboradorSelect
                  value={editRespOSNome}
                  onChange={v => setEditRespOSNome(v)}
                  placeholder="Selecione o responsável..."
                  className="acn-input acn-sac-colab"
                />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarRespOS}>SALVAR</Botao>
              <Botao onClick={()=>setModalEditRespOS(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL PREVISÃO DE CHEGADA DO VEÍCULO ════════ */}
      {modalPrevisao && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiCalendarClock} size={18} /> Previsão de chegada — {modalPrevisao.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                Atual: <strong>{modalPrevisao.previsao_chegada_veiculo ? fmtDt(modalPrevisao.previsao_chegada_veiculo) : 'sem previsão'}</strong>. O Calendário avisa a Produção e o SAC no dia e, se o veículo não chegar, nos dias seguintes.
              </div>
              <div className="form-group">
                <label className="acn-label">Dia previsto para a chegada</label>
                <input type="date" className="acn-input" min={hojeISO()} value={previsaoNova} onChange={e=>setPrevisaoNova(e.target.value)} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarPrevisaoChegada}>SALVAR</Botao>
              <Botao onClick={()=>setModalPrevisao(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MODAL FINANCEIRO ════════ */}
      {modalFinanceiro && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro menor acn-sac-jan">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiCurrencyUsd} size={18} /> Valores Financeiros — {modalFinanceiro.numero_os}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label">Valor Total (R$)</label>
                <CampoMoeda className="acn-input" placeholder="0,00"
                  value={financeiroForm.valor_total} onChange={reais =>setFinanceiroForm(f=>({...f,valor_total:reais}))} />
              </div>
              <div className="form-group">
                <label className="acn-label">Mão de Obra (R$)</label>
                <CampoMoeda className="acn-input" placeholder="0,00"
                  value={financeiroForm.valor_mao_de_obra} onChange={reais =>setFinanceiroForm(f=>({...f,valor_mao_de_obra:reais}))} />
              </div>
              <div className="acn-ajuda" data-teste="data-de-faturamento-da-os">
                Data de faturamento: <strong>{modalFinanceiro?.data_faturamento ? fmtDataSAC(modalFinanceiro.data_faturamento) : '— (ainda sem nota)'}</strong>. É o dia da nota que o Fiscal emite (a que a comissão usa); não se digita aqui.
              </div>
            </div>
            {/* aqui o Cancelar vinha antes do Salvar no HTML: a ordem se mantém, então o rodapé é o comum (sem o "principal primeiro") */}
            <div className="acn-modal-rodape">
              <Botao onClick={()=>setModalFinanceiro(null)}>Cancelar</Botao>
              <Botao variante="primario" icone={mdiContentSaveOutline} onClick={salvarFinanceiroOS}>Salvar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ACOMPANHAMENTO DA OS */}
      {movEscolha && <EscolherMovimentoModal os={movEscolha.os} movimentos={movEscolha.movs} onClose={() => setMovEscolha(null)} onEscolher={(m: Movimento) => { const os = movEscolha.os; setMovEscolha(null); executarMovimento(os, m); }} />}
      {movDados && <DadosDoMovimentoModal os={movDados.os} movimento={movDados.mov} salvando={movSalvando} onClose={() => setMovDados(null)} onConfirmar={(d: DadosDoPasso) => gravarMovimento(movDados.os, movDados.mov, d)} />}
      {resumoOS && <SacResumoOS os={ordens.find((x) => x.id === resumoOS.id) || resumoOS} currentUser={currentUser} onClose={() => setResumoOS(null)} fichaNumero={numerosFichas[resumoOS.garantia_id!]} onAbrirFicha={() => { abrirFichaDaOS(resumoOS); setResumoOS(null); }} onAcompanhamento={() => { setModalAcomp(resumoOS); setResumoOS(null); }} />}
      {comprasOS && <ModalComprasDaOS os={ordens.find((x) => x.id === comprasOS.id) || comprasOS} currentUser={currentUser} onClose={() => setComprasOS(null)} />}
      {terceiroOS && (
        <Suspense fallback={null}>
          <SolicitarServicoDeTerceiro currentUser={currentUser} onClose={() => setTerceiroOS(null)} aoPedido={() => setTerceiroOS(null)}
            preset={{ ligacao: { tipo: 'os', id: String(terceiroOS.id), descricao: `${terceiroOS.numero_os || '—'}${terceiroOS.cliente_nome || terceiroOS.equipamento_nome ? ' — ' + (terceiroOS.cliente_nome || terceiroOS.equipamento_nome) : ''}` }, bloquearLigacao: true }} />
        </Suspense>
      )}
      {modalAcomp && (
        <OplAcompModal
          referenciaId={String(modalAcomp.id)}
          referenciaDesc={`OS ${modalAcomp.numero_os || '—'}`}
          referenciaType="os"
          setor="SAC"
          currentUser={currentUser}
          onClose={() => setModalAcomp(null)}
        />
      )}
    </div>}  {/* fim abaAtiva === 'os' */}
    </div>
  );
}
