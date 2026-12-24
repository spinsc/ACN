import { lerTudo } from './LerPaginado';
import { bancoMencoes as supabase, bancoPcp } from './banco';
import { intervaloVisivel } from './IntervaloVisivel';
import { carregarFeriadosDoRelogio, useFeriadosDoRelogio } from './FeriadosDoRelogio';
import { COLUNAS_DA_ESPERA, ETAPAS_DA_ESPERA, esperaDoPcp, textoDaEspera, type EsperaDoPcp, type OpEsperando } from './PcpEspera';
import { medianaDosKits, desdeDoIndicadorDoAlmox } from './AlmoxFila';
import { TRECHOS_DO_PCP } from './MedicaoDoPcp';   // 6.2 do PCP (16/12/2026)
import { lerIndicadorDoPcp } from './MedicaoDoPcpDados';
import { encerrarVerComo } from './VerComo';
import React, { useState, useEffect, useRef } from 'react';
import { tratarFalhaDeArquivoNovo } from './VersaoNova';
import InicioTab from './InicioTab';
import DemandaDoEndereco from './DemandaDoEndereco';   // 26/11/2026 (Fase 5 do plano de endereços): hospedeiro da janela da demanda pelo endereço (a janela só é baixada quando uma demanda abre)
import ViagemDoEndereco from './ViagemDoEndereco';   // 26/11/2026 (Fase 5 do plano de endereços): substitui o ViagemPorMencao (hospedeiro da janela da viagem pelo endereço; o editor dentro dele carrega só quando uma viagem abre)
import ChatWidget from './ChatWidget';
import AnaliseInboxPanel, { contarAnalisesDoUsuario } from './AnaliseInboxPanel';
import AvisosOpPanel, { contarAvisosOp, contarAvisosCalendario } from './AvisosOpPanel';
import { AlertasComprasPanel, JanelaParadasObrigatoria, carregarAlertasCompras, alertasDoUsuario, dispararMencoesEntrega, podeAprovarCompra } from './ComprasFluxo';
import { contarEsperandoAprovacao } from './AprovacaoCompras';
import Icone from './Icone';
import {
  mdiViewDashboardOutline, mdiCalendarMonthOutline, mdiHandshakeOutline, mdiGavel, mdiFileDocumentOutline,
  mdiAccountGroupOutline, mdiBullhornOutline, mdiRulerSquareCompass, mdiClipboardCheckOutline, mdiWarehouse,
  mdiCarWrench, mdiTelevision, mdiHammerWrench, mdiCableData, mdiFlaskOutline,
  mdiRadioTower, mdiTruckOutline, mdiCarSearchOutline, mdiClipboardTextOutline, mdiClipboardListOutline, mdiCartOutline, mdiCashMultiple,
  mdiPackageVariantClosed, mdiTagMultipleOutline, mdiAccountTieOutline, mdiCurrencyUsd, mdiReceiptTextOutline,
  mdiChartBoxOutline, mdiCalculatorVariantOutline, mdiHeadset, mdiNfcVariant, mdiShieldAccountOutline,
  mdiMagnify, mdiMenu, mdiClose, mdiAt, mdiBellOutline, mdiClipboardSearchOutline, mdiChevronRight,
  mdiChevronDown, mdiWeatherNight, mdiWhiteBalanceSunny, mdiKeyOutline, mdiLogout, mdiRefresh, mdiMapMarkerPath, mdiBookOpenPageVariantOutline, mdiClockCheckOutline, mdiAccountWrenchOutline,
} from '@mdi/js';
import { CabecalhoTela, Botao, Selo, Faixa } from './Interface';
import { explicarErroDoBanco } from './ErroDoBanco';
import { telaInicialDoUsuario } from './utils/telaInicial';
import { semAcessoAoSac, soSimuladorDeViagens } from './utils/permissoes';
import { gruposParaRecolher } from './utils/menuLateral';
import { useNavegacao } from './useNavegacao';
import AvisoDeEndereco from './AvisoDeEndereco';
import FaixaDeConexao from './FaixaDeConexao';
import { telaSobDemanda, TelaSobDemanda } from './CarregarTela';

// 26/11/2026 (lentidão do sistema): as telas não vêm mais todas no pacote de abertura (eram ~35 importadas de uma vez: 5,2 MB, 1,4 MB comprimido).
// Cada uma é baixada na primeira vez que a pessoa a abre. Tela nova de menu entra aqui com `telaSobDemanda`, nunca com `import` direto.
const EngenhariaTab = telaSobDemanda(() => import('./EngenhariaTab'));
// PCP 3.5 (23/12/2026): o cartão da BOM certa só é baixado quando o Dashboard o desenha (a peça não entra no pacote de abertura)
const CartaoBomCertaNoDashboard = telaSobDemanda(() => import('./BomCertaDePrimeiraTela'), (m) => m.CartaoBomCertaNoDashboard);
const AjustesProjetoTab = telaSobDemanda(() => import('./AjustesProjetoTab'));
const MinhasSolicitacoesTab = telaSobDemanda(() => import('./MinhasSolicitacoesTab'));
const ManuaisTab = telaSobDemanda(() => import('./ManuaisTab'));
const PCPTab = telaSobDemanda(() => import('./PCPTab'));
const AlmoxarifadoTab = telaSobDemanda(() => import('./AlmoxarifadoTab'));
const ProducaoTab = telaSobDemanda(() => import('./ProducaoTab'));
const PainelProducaoTV = telaSobDemanda(() => import('./PainelProducaoTV'));
const FiscalTab = telaSobDemanda(() => import('./FiscalTab'));
const LogisticaTab = telaSobDemanda(() => import('./LogisticaTab'));
const VistoriasPatio = telaSobDemanda(() => import('./VistoriasPatio'));
const MarketingTab = telaSobDemanda(() => import('./MarketingTab'));
const SetorDemandaTab = telaSobDemanda(() => import('./SetorDemandaTab'));
const TelecomTab = telaSobDemanda(() => import('./TelecomTab'));
const ComprasTab = telaSobDemanda(() => import('./ComprasTab'));
const CadastroItensTab = telaSobDemanda(() => import('./CadastroItensTab'));
const CadastroProdutosTab = telaSobDemanda(() => import('./CadastroProdutosTab'));
const CotacoesTab = telaSobDemanda(() => import('./CotacoesTab'));
const AdminTab = telaSobDemanda(() => import('./AdminTab'));
const RelatoriosTab = telaSobDemanda(() => import('./RelatoriosTab'));
const FormacaoPrecosTab = telaSobDemanda(() => import('./FormacaoPrecosTab'));
const ViagensTab = telaSobDemanda(() => import('./ViagensTab'));
const SacTab = telaSobDemanda(() => import('./SacTab'));
const VeiculosNfcTab = telaSobDemanda(() => import('./VeiculosNfcTab'));
const LicitacoesTab = telaSobDemanda(() => import('./LicitacoesTab'));
const CalendarioTab = telaSobDemanda(() => import('./CalendarioTab'));
const PontoTab = telaSobDemanda(() => import('./PontoTab'));
const TerceirosTab = telaSobDemanda(() => import('./TerceirosTab'));
const CrmTab = telaSobDemanda(() => import('./CrmTab'));
const ClientesTab = telaSobDemanda(() => import('./ClientesTab'));
const FinanceiroTab = telaSobDemanda(() => import('./FinanceiroTab'));
const RHTab = telaSobDemanda(() => import('./RHTab'));
const ComissoesTecnicosStandalone = telaSobDemanda(() => import('./RHTab'), m => m.ComissoesTecnicosStandalone);

// Ícone de cada aba do menu lateral
const ICONE_ABA: Record<string, string> = {
  dashboard: mdiViewDashboardOutline, calendario: mdiCalendarMonthOutline, ponto: mdiClockCheckOutline, terceiros: mdiAccountWrenchOutline,
  crm: mdiHandshakeOutline, licitacoes: mdiGavel, cotacoes: mdiFileDocumentOutline, clientes: mdiAccountGroupOutline, marketing: mdiBullhornOutline,
  engenharia: mdiRulerSquareCompass, pcp: mdiClipboardCheckOutline, almoxarifado: mdiWarehouse,
  producao: mdiCarWrench, painel_tv: mdiTelevision, serralheria: mdiHammerWrench, chicotes: mdiCableData,
  laboratorio: mdiFlaskOutline, telecom: mdiRadioTower,
  logistica: mdiTruckOutline, vistorias: mdiCarSearchOutline, ajustes: mdiClipboardTextOutline, minhas_solicitacoes: mdiClipboardListOutline, manuais: mdiBookOpenPageVariantOutline, compras: mdiCartOutline,
  financeiro: mdiCashMultiple, cadastro_itens: mdiPackageVariantClosed, cadastro_produtos: mdiTagMultipleOutline,
  rh: mdiAccountTieOutline, comissoes_tecnicos: mdiCurrencyUsd, fiscal: mdiReceiptTextOutline, relatorios: mdiChartBoxOutline,
  formacao_precos: mdiCalculatorVariantOutline, viagens: mdiMapMarkerPath, sac: mdiHeadset, nfc: mdiNfcVariant, admin: mdiShieldAccountOutline,
};
import { contarAnalisesPendentesPorSetor } from './AnaliseWidget';
import MencoesInboxPanel from './MencoesInboxPanel';
import AvisoSistemaWidget from './AvisoSistemaWidget';
import ContatoAlertWidget from './ContatoAlertWidget';
import ContatoComercialAlertWidget from './ContatoComercialAlertWidget';
// 25/11/2026 (plano de endereços e rotas, Fase 2): a janela da OP aberta pelo endereço, pela busca geral e pelas Menções vem do `OpDoEndereco` (a casca monta uma só)
import OpDoEndereco from './OpDoEndereco';
import { abrirOpPeloEndereco } from './OpNoEndereco';
import { normalizarBusca, palavrasDaBusca, combinaBusca, buscarPorPalavras } from './SearchUtils';
import { ligarColunaDeAcoesFixa } from './ColunaAcoesFixa';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';


interface Props { currentUser: UsuarioLogado; onLogout: () => void; }

const METRICAS_CONFIG = [
  { key: 'engenharia',   nome: 'Engenharia',   desc: 'Lead time liberação BOM',               meta: 8,  tol: 16,  campo: 'tempo_engenharia_horas',   diretriz: 'Parâmetros normais mantidos.' },
  // o PCP em dois trechos, medidos pelo banco (MedicaoDoPcp.ts)
  ...TRECHOS_DO_PCP.map(t => ({ key: t.chave, nome: t.nome, desc: t.desc, meta: t.meta, tol: t.tol, campo: t.campo, diretriz: 'Triagem e distribuição em fluxo.' })),
  { key: 'compras',      nome: 'Compras',       desc: 'Solicitação × efetivação do pedido',    meta: 24, tol: 72,  campo: 'tempo_compras_horas',       diretriz: 'Velocidade de compras.' },
  { key: 'almoxarifado', nome: 'Almoxarifado',  desc: 'Tempo do kit: mediana dos últimos 30 dias (horas úteis)', meta: 8,  tol: 24,  campo: 'tempo_almoxarifado_horas',  diretriz: 'Separação operacional.' },
  { key: 'chicotes',     nome: 'Chicotes',      desc: 'Tempo fabricação (pedido × entrega)',   meta: 48, tol: 96,  campo: 'tempo_chicotes_horas',      diretriz: 'Linha de chicotes.' },
  { key: 'laboratorio',  nome: 'Laboratório',   desc: 'Solicitação × devolução',               meta: 24, tol: 72,  campo: 'tempo_laboratorio_horas',   diretriz: 'Bancada de ensaios.' },
  { key: 'producao',     nome: 'Produção',      desc: 'Lead time execução (início × fim)',     meta: 16, tol: 48,  campo: 'tempo_producao_horas',      diretriz: 'Execução de linha.' },
  { key: 'logistica',    nome: 'Logística',     desc: 'Despacho × retorno',                    meta: 48, tol: 120, campo: 'tempo_logistica_horas',     diretriz: 'Manifestos em movimento.' },
  { key: 'serralheria',  nome: 'Serralheria',   desc: 'Mobilização + execução (total)',        meta: 24, tol: 72,  campo: 'tempo_serralheria_horas',   diretriz: 'Mobilização e execução.' },
  { key: 'fiscal',       nome: 'Fiscal',        desc: 'Liberação comercial × emissão NF',      meta: 2,  tol: 6,   campo: 'tempo_fiscal_horas',        diretriz: 'Faturamento síncrono.' },
];

const SIDEBAR_GROUPS = [
  // Etapa 14b (decidido com o usuário em 02/10/2026): nenhum grupo com mais de 7 itens. O "Administrativo" de 12 itens foi repartido em "Preços e cadastros", "Logística" e um "Administrativo" enxuto;
  // "Compras" foi para o Controle de produção e "Demandas gerais" para o grupo do início. Nenhuma tela mudou de permissão: só de lugar no menu.
  {
    section: 'Dashboard',
    items: [
      { id: 'inicio', label: 'Início' },   // 09/11/2026 (pedido do RH, decidido com o usuário): a tela em que o sistema abre — carrossel de imagens, tempo, aniversariantes; o Dashboard geral continua logo abaixo
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'calendario', label: 'Calendário' },
      { id: 'ponto',      label: 'Ponto' },   // 19/11/2026 (pedido do usuário): o ponto dos CLT da Detech vindo da Secullum; cada um vê o seu, RH/Admin/gerentes veem a equipe (ver PontoTab.tsx)
      { id: 'ajustes',    label: 'Demandas gerais' },
      { id: 'minhas_solicitacoes', label: 'Minhas solicitações' },
      { id: 'manuais', label: 'Manuais' },   // 30/10/2026 (pedido do usuário): um manual por setor, o primeiro é o do SAC (ver ManuaisTab.tsx)
    ],
  },
  {
    section: 'Comercial',
    items: [
      { id: 'crm',        label: 'Comercial / CRM' },
      { id: 'licitacoes', label: 'Licitações' },
      { id: 'cotacoes',   label: 'Cotações' },
      { id: 'clientes',  label: 'Clientes' },
      { id: 'marketing', label: 'Marketing' },
      { id: 'viagens',   label: 'Viagens' },   // 22/10/2026 (pedido do usuário): roteiro, km, tempo, hospedagem, pedágios e orçamento da viagem
    ],
  },
  {
    section: 'Preços e cadastros',
    items: [
      { id: 'formacao_precos',   label: 'Formação de preços' },
      { id: 'cadastro_itens',    label: 'Cadastro de itens' },
      { id: 'cadastro_produtos', label: 'Produtos e mercadorias' },
    ],
  },
  {
    section: 'Controle de produção',
    items: [
      { id: 'engenharia',   label: 'Engenharia' },
      { id: 'pcp',          label: 'PCP' },
      { id: 'almoxarifado', label: 'Almoxarifado' },
      { id: 'compras',      label: 'Compras' },
      { id: 'terceiros',    label: 'Serviços de terceiros' },   // 22/11/2026 (pedido do usuário): película, plotagem, pintura, lavagem e afins feitos por quem é de fora (ver TerceirosTab.tsx e PLANO_SERVICOS_TERCEIROS.md)
    ],
  },
  {
    section: 'Produção',
    items: [
      { id: 'producao',    label: 'Adaptação' },
      { id: 'painel_tv',   label: 'Painel TV' },
      { id: 'serralheria', label: 'Serralheria' },
      { id: 'chicotes',    label: 'Chicotes' },
      { id: 'laboratorio', label: 'Laboratório' },
      { id: 'telecom',     label: 'Telecom' },
    ],
  },
  {
    section: 'Logística',
    items: [
      { id: 'logistica',  label: 'Logística In/Out' },
      { id: 'vistorias',  label: 'Vistorias de pátio' },
    ],
  },
  {
    section: 'Administrativo',
    items: [
      { id: 'financeiro',         label: 'Financeiro' },
      { id: 'fiscal',             label: 'Fiscal' },
      { id: 'rh',                 label: 'RH' },
      { id: 'comissoes_tecnicos', label: 'Comissões' },
      { id: 'relatorios',         label: 'Relatórios' },
    ],
  },
  {
    section: 'SAC',
    items: [
      { id: 'sac', label: 'SAC' },
      { id: 'nfc', label: 'Dossiê NFC' },
    ],
  },
  {
    section: 'Admin',
    items: [
      { id: 'admin', label: 'Admin' },
    ],
  },
];

// Endereços (plano de endereços e rotas, Fase 1, 25/11/2026): as telas que existem no menu e o nome de cada uma para as mensagens; o nome de cada uma no endereço é do Rotas.ts
const IDS_DAS_TELAS = SIDEBAR_GROUPS.flatMap(g => g.items.map(i => i.id));
const ROTULO_DAS_TELAS: Record<string, string> = {};
SIDEBAR_GROUPS.forEach(g => g.items.forEach(i => { ROTULO_DAS_TELAS[i.id] = i.label; }));

// 23/12/2026 (identidade visual, etapa 1): a cor de cada setor; tela que não está aqui é "demais" (cinza-azulado). As cores ficam no CSS abaixo ([data-cor]).
const COR_DA_TELA: Record<string, string> = {
  crm: 'comercial', licitacoes: 'comercial', cotacoes: 'comercial', clientes: 'comercial', marketing: 'comercial', viagens: 'comercial',
  engenharia: 'engenharia', pcp: 'pcp', almoxarifado: 'almoxarifado', producao: 'adaptacao', painel_tv: 'adaptacao', telecom: 'telecom',
};
const corDaTela = (id: string): string => COR_DA_TELA[id] || 'demais';

const CSS = `
/* ── RESET ── */
*, *::before, *::after { box-sizing:border-box; }
html, body { margin:0; padding:0; height:100%; }
body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:11px; background:#f8fafc; color:#374151; overflow:hidden; }

/* ── CASCA: menu lateral + coluna (cabeçalho + conteúdo) ── */
.acn-app    { display:flex; height:100vh; width:100%; }
.acn-coluna { flex:1; min-width:0; display:flex; flex-direction:column; height:100%; } /* acompanha a altura real da tela (no celular .acn-app usa 100dvh) */

/* ── CABEÇALHO ── */
.acn-header { background:#16262e; color:#fff; padding:0 20px; display:flex; align-items:center; gap:14px; height:56px; flex-shrink:0; border-bottom:3px solid var(--acn-tela); position:relative; z-index:20; }
.acn-aba-selo { display:flex; align-items:center; gap:6px; min-width:0; font-size:13px; color:#a9bcc4; white-space:nowrap; }
.acn-trilha-sep { display:flex; color:#6f868f; }
.acn-trilha-aba { color:#fff; font-weight:600; overflow:hidden; text-overflow:ellipsis; }
.acn-busca { position:relative; flex:0 1 440px; min-width:180px; margin-left:auto; }
.acn-busca-campo { display:flex; align-items:center; gap:8px; height:36px; padding:0 10px; background:#ffffff14; border:1px solid #ffffff2b; border-radius:8px; color:#a9bcc4; transition:border-color .12s, box-shadow .12s, background .12s; }
.acn-busca-campo:focus-within { background:#ffffff1f; border-color:#5ec9bd; box-shadow:0 0 0 3px rgba(94,201,189,.25); }
html body .acn-header .acn-busca-campo input { flex:1; min-width:0; border:none; outline:none; background:transparent; font-size:13px; color:#fff; box-shadow:none !important; }
html body .acn-header .acn-busca-campo input::placeholder { color:#a9bcc4; }
.acn-busca-status { font-size:12px; color:#a9bcc4; }
.acn-busca-limpar { display:flex; border:none; background:none; color:#a9bcc4; cursor:pointer; padding:2px; border-radius:4px; }
.acn-busca-limpar:hover { color:#fff; background:#ffffff1f; }
.acn-kbd { font:500 11px 'IBM Plex Mono', ui-monospace, monospace; padding:1px 6px; border:1px solid #ffffff2b; border-radius:4px; color:#a9bcc4; background:transparent; white-space:nowrap; }
.acn-busca-resultados { background:#fff; border:1px solid #dee4ea; border-radius:10px; box-shadow:0 18px 48px rgba(23,33,43,.18), 0 4px 12px rgba(23,33,43,.08); }
/* 12e76 (24/11/2026): a caixa de resultados da busca, a marca do trecho achado e a janela de senha deixaram o estilo solto; as cores vêm dos tokens, que já têm o escuro */
.acn-busca-resultados { position:absolute; top:calc(100% + 6px); left:0; right:0; z-index:9999; max-height:460px; overflow-y:auto; }
.acn-busca-vazio { padding:16px 14px; color:var(--acn-muted); font-size:12px; text-align:center; }
.acn-busca-grupo { padding:6px 12px 4px; font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:.5px; border-bottom:1px solid var(--acn-line-soft); background:var(--acn-surface-2); position:sticky; top:0; }
.acn-busca-item { padding:9px 14px; cursor:pointer; border-bottom:1px solid var(--acn-line-soft); transition:background .1s; }
.acn-busca-item:hover { background:var(--acn-info-soft); }
.acn-busca-item-titulo { font-size:13px; font-weight:600; color:var(--acn-ink); line-height:1.4; }
.acn-busca-item-titulo.com-contexto { margin-bottom:3px; }
.acn-busca-item-contexto { font-size:11px; color:var(--acn-muted); display:flex; align-items:center; gap:4px; }
.acn-busca-item-contexto b { font-weight:600; }
.acn-busca-item-status { display:inline-block; margin-top:3px; font-size:10px; font-weight:700; border-radius:4px; padding:1px 6px; }
.acn-busca-rodape { padding:6px 12px; font-size:10px; color:var(--acn-muted); border-top:1px solid var(--acn-line-soft); text-align:center; }
.acn-busca-marca { background:#fef08a; color:#1e293b; padding:0; border-radius:2px; font-weight:700; }
.acn-menu-seta { transition:transform .15s; }
.acn-menu-seta.recolhida { transform:rotate(-90deg); }
.acn-kpi-titulo { display:flex; align-items:center; gap:8px; }
.acn-kpi-desc { min-width:180px; }
.acn-kpi-diretriz { min-width:160px; }
html body .modal-box.acn-modal-cadastro.acn-senha-jan { width:min(400px, 95vw); }
.acn-senha-jan .acn-modal-corpo > * { flex-shrink:0; }
.acn-senha-campo { display:grid; gap:4px; grid-template-columns:minmax(0, 1fr); }
.acn-senha-campo input { width:100%; min-width:0; box-sizing:border-box; }
.acn-senha-rodape { justify-content:space-between; flex-direction:row-reverse; }
.acn-right { display:flex; align-items:center; gap:2px; }
.acn-notif { position:relative; display:flex; align-items:center; gap:6px; height:36px; padding:0 10px; border-radius:8px; color:#dbe6ea; cursor:pointer; user-select:none; font-size:13px; font-weight:500; }
.acn-notif:hover { background:#ffffff1a; color:#fff; }
.acn-notif-icone { display:flex; align-items:center; gap:6px; }
.acn-notif-contador { min-width:18px; height:18px; padding:0 5px; border-radius:999px; font-size:11px; font-weight:700; line-height:18px; text-align:center; color:#fff; }
.acn-notif-contador.tom-info    { background:#245fb8; }
.acn-notif-contador.tom-marca   { background:#0e7068; }
.acn-notif-contador.tom-atencao { background:#c2700f; }
.acn-user-btn { display:flex; align-items:center; justify-content:center; width:34px; height:34px; margin-left:8px; border-radius:50%; border:none; background:#e3f2ef; color:#0a544e; font-weight:700; font-size:12px; cursor:pointer; flex-shrink:0; padding:0; }
.acn-user-btn:hover { background:#cfe9e4; }
.acn-user-menu { display:block; position:fixed; top:60px; right:16px; z-index:5000; min-width:240px; background:#fff; color:#17212b; border:1px solid #dee4ea; border-radius:10px; box-shadow:0 18px 48px rgba(23,33,43,.18); overflow:hidden; }
.acn-user-menu .acn-user-menu-topo { padding:12px 14px; border-bottom:1px solid #edf1f4; }
.acn-user-menu .acn-user-menu-topo strong { display:block; font-size:14px; font-weight:600; }
.acn-user-menu .acn-user-menu-topo span { font-size:12px; color:#6b7886; }
.acn-user-menu button { display:flex; align-items:center; gap:10px; width:100%; min-height:40px; padding:0 14px; border:none; background:none; font-size:13px; color:#3b4856; cursor:pointer; text-align:left; }
.acn-user-menu button:hover { background:#f3f5f7; color:#17212b; }
.acn-user-menu-fundo { position:fixed; inset:0; z-index:4999; }
.acn-faixa-vercomo { background:#7c2d12; color:#fff; font-size:12px; font-weight:600; padding:6px 16px; display:flex; align-items:center; justify-content:center; gap:10px; flex-shrink:0; }
.acn-faixa-vercomo button { background:#fff; color:#7c2d12; border:none; border-radius:6px; padding:3px 10px; font-weight:700; cursor:pointer; font-size:12px; }

/* ── COR DE CADA SETOR ── 23/12/2026 (identidade visual, etapa 1): a mesma cor na faixa sob a barra do topo, no menu e na aba escolhida; verde, âmbar e vermelho ficam só para a situação */
[data-cor] { --acn-cor:#475569; }
[data-cor=comercial] { --acn-cor:#3b5bdb; }
[data-cor=engenharia] { --acn-cor:#6d28d9; }
[data-cor=pcp] { --acn-cor:#0e7490; }
[data-cor=almoxarifado] { --acn-cor:#7a4a21; }
[data-cor=adaptacao] { --acn-cor:#9d174d; }
[data-cor=telecom] { --acn-cor:#4338ca; }
.acn-app { --acn-tela:#475569; }
.acn-app[data-cor] { --acn-tela:var(--acn-cor); }
/* no escuro as mesmas cores, mais claras para aparecerem */
body.dark [data-cor] { --acn-cor:#94a3b8; }
body.dark [data-cor=comercial] { --acn-cor:#8ea2f5; }
body.dark [data-cor=engenharia] { --acn-cor:#b794f6; }
body.dark [data-cor=pcp] { --acn-cor:#4fc3dc; }
body.dark [data-cor=almoxarifado] { --acn-cor:#d3a276; }
body.dark [data-cor=adaptacao] { --acn-cor:#f08bb4; }
body.dark [data-cor=telecom] { --acn-cor:#9d97f7; }

/* ── MENU LATERAL ── */
/* Etapa 14a (01/10/2026, pedido do usuário): o menu NÃO ocupa mais uma coluna da tela. Ele fica escondido e abre POR CIMA do conteúdo, abaixo do cabeçalho, pelo
   botão ao lado do logo; escolher uma tela fecha o menu. Era assim só no celular; agora vale para qualquer tela. Escondido, ele sai da ordem do Tab (visibility). */
.acn-sidebar { position:fixed; top:56px; bottom:0; left:-260px; z-index:300; width:240px; visibility:hidden; background:#fff; border-right:1px solid #dee4ea; display:flex; flex-direction:column; transition:left .2s ease, visibility 0s linear .2s; }
.acn-sidebar.mob-open { left:0; visibility:visible; box-shadow:6px 0 24px rgba(23,33,43,.22); transition:left .2s ease; }
.acn-mob-overlay { display:none; position:fixed; inset:0; top:56px; background:rgba(15,23,42,.38); z-index:299; }
.acn-mob-overlay.mob-open { display:block; }
/* o logo foi do menu para o cabeçalho, ao lado do botão */
.acn-logo-topo { height:32px; width:auto; margin:0 4px 0 2px; display:block; flex-shrink:0; }
/* o logo é um botão (leva à tela inicial): sem a cara de botão, só o cursor e o foco de teclado */
.acn-logo-botao { display:flex; align-items:center; padding:0; border:none; background:transparent; cursor:pointer; flex-shrink:0; border-radius:6px; }
.acn-logo-botao:focus-visible { outline:2px solid #5ec9bd; outline-offset:2px; }
/* Etapa 14b (02/10/2026): menu um pouco mais denso no computador (item de 32 para 30 px, título dos grupos 14/4 → 8/3 px, sem folga entre itens) para a lista, com o maior grupo aberto, caber sem rolar em notebook de tela 768; o celular tem os seus tamanhos no responsivo.css */
.acn-nav-lista { flex:1; overflow-y:auto; padding:8px 8px 8px; display:flex; flex-direction:column; gap:0; }
.sidebar-section { display:flex; align-items:center; justify-content:space-between; width:100%; padding:6px 10px 3px; border:none; background:none; font-size:11px; font-weight:600; letter-spacing:.05em; text-transform:uppercase; color:#8a96a3; cursor:pointer; text-align:left; }
.sidebar-section:hover { color:#3b4856; }
.sidebar-item { display:flex; align-items:center; gap:10px; width:100%; min-height:30px; padding:0 10px; border:none; background:none; border-radius:6px; font-size:13px; color:#3b4856; cursor:pointer; text-align:left; user-select:none; transition:background .1s, color .1s; white-space:nowrap; }
.sidebar-item .sidebar-icone { color:var(--acn-cor, #8a96a3); }
.sidebar-item:hover { background:#f3f5f7; color:#17212b; }
.sidebar-item.active { background:#eef1f4; color:#17212b; font-weight:600; box-shadow:inset 3px 0 0 var(--acn-cor); }
.sidebar-rotulo { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; }
.sidebar-contador { margin-left:auto; min-width:18px; height:18px; padding:0 6px; border-radius:999px; background:#fcf1df; color:#9a5708; font-size:11px; font-weight:700; line-height:18px; text-align:center; }
.sidebar-contador.alerta { background:var(--acn-bad-soft); color:var(--acn-bad); }
.acn-parceiro { padding:10px 16px 12px; border-top:1px solid #edf1f4; flex-shrink:0; }
.acn-parceiro img { height:30px; max-width:100%; object-fit:contain; opacity:.9; display:block; }

/* ── MAIN CONTENT ── */
.acn-main { flex:1; overflow-y:auto; padding:10px 14px; background:#f4f6f9; min-width:0; }

/* ── CARDS ── */
.sec-card { background:white; border:1px solid #e8ecf0; border-radius:6px; margin-bottom:8px; overflow:hidden; box-shadow:0 1px 2px rgba(0,0,0,.04); }
.sec-hdr  { padding:6px 10px; font-size:9px; font-weight:700; color:#374151; background:#fafbfc; border-bottom:1px solid #e8ecf0; display:flex; align-items:center; justify-content:space-between; gap:8px; letter-spacing:.4px; text-transform:uppercase; cursor:pointer; user-select:none; }
.sec-hdr::after { content:'▾'; font-size:11px; opacity:.45; margin-left:auto; flex-shrink:0; }
.sec-hdr.no-collapse::after { display:none; }
.sec-card.sec-collapsed .sec-hdr::after { content:'▸'; }
.sec-card.sec-collapsed .sec-body { display:none !important; }
.sec-card.sec-collapsed .sec-hdr { border-bottom:none; }
.sec-body { padding:8px 10px; }

/* ── TABELAS ── */
.acn-main table { font-size:9px !important; width:100%; border-collapse:collapse; table-layout:auto; }
.acn-main table thead tr { background:#1e293b !important; }
.acn-main table th { background:#1e293b !important; color:#cbd5e1 !important; padding:2px 7px !important; font-size:9px !important; font-weight:600 !important; text-align:left; border:none !important; white-space:nowrap; letter-spacing:.2px; }
.acn-main table td { padding:4px 7px !important; font-size:9px !important; border-bottom:1px solid #f1f5f9 !important; vertical-align:middle !important; color:#374151; }
.acn-main table tr:last-child td { border-bottom:none !important; }
.acn-main table tr:hover td { background:#f8fafc !important; }

/* ── TIPOGRAFIA ── */
.acn-main h2 { font-size:11px !important; font-weight:700; margin:0 0 6px !important; padding:0 !important; color:#0f172a; }
.acn-main h3 { font-size:10px !important; font-weight:700; margin:0 0 5px !important; padding:0 !important; border:none !important; color:#374151; }

/* ── BOTÕES ── */
.acn-btn { font-size:8px !important; font-weight:700; padding:2px 6px; border:none; border-radius:4px; cursor:pointer; color:white; white-space:nowrap; line-height:1; }
.acn-btn:disabled { opacity:.4; cursor:not-allowed; }
/* Tab-style navigation buttons (usados em AdminTab, DashboardTab, etc.) */
.acn-tab-btn         { background:#f1f5f9; color:#475569 !important; }
.acn-tab-btn.ativo   { background:#1e293b; color:#ffffff !important; }
body.dark .acn-tab-btn       { background:#334155 !important; color:#94a3b8 !important; }
body.dark .acn-tab-btn.ativo { background:#0f766e !important; color:#ffffff !important; }

/* ── BADGES ── */
.acn-badge { display:inline-block; padding:2px 6px; border-radius:3px; font-size:8px; font-weight:700; color:white; white-space:nowrap; letter-spacing:.2px; line-height:1; }

/* ── INPUTS ── */
.acn-input { font-size:9px; padding:3px 6px; border:1px solid #d1d5db; border-radius:4px; outline:none; box-sizing:border-box; color:#374151; background:#fff; }
.acn-input:focus { border-color:#0f766e; box-shadow:0 0 0 2px rgba(15,118,110,.10); }
.acn-label { display:block; font-size:8px; font-weight:700; color:#6b7280; margin-bottom:2px; text-transform:uppercase; letter-spacing:.4px; }
.acn-empty { text-align:center; padding:16px; color:#9ca3af; font-size:9px; font-style:italic; }

/* ── FOOTER / OPL MOVIMENTADAS ── */
.acn-footer-setor { background:var(--acn-surface); color:var(--acn-muted); border:1px solid var(--acn-line); font-size:9px; padding:5px 10px; border-radius:4px; margin-top:6px; display:flex; justify-content:space-between; align-items:center; cursor:pointer; }
.acn-footer-setor strong { color:var(--acn-brand-ink); }
body.dark .acn-footer-setor { background:#1e293b !important; border-color:#334155 !important; color:#94a3b8 !important; }
body.dark .acn-footer-setor strong { color:#7fd8cc !important; }
.opl-mov-hdr  { background:var(--acn-surface); border:1px solid var(--acn-line); border-radius:4px; padding:5px 10px; font-size:10px; font-weight:600; color:var(--acn-ink); cursor:pointer; display:flex; justify-content:space-between; align-items:center; margin-top:6px; user-select:none; }
.opl-mov-body { border:1px solid #fde68a; border-top:none; border-radius:0 0 4px 4px; overflow:hidden; }

/* ── MODAL ── */
.modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.45); display:flex; align-items:center; justify-content:center; z-index:1000; }
/* Largura padrão do modal: 760, não 500 (28/09/2026). Modal existe para não
   tirar a tela de trás do caminho, não para espremer o conteúdo — com 500 a
   tabela de dentro rolava na horizontal e a leitura virava sofrimento. Modal
   com tabela leva 980 na própria chamada. */
.modal-box { background:white; border-radius:8px; padding:20px; max-width:760px; width:94%; max-height:90vh; overflow-y:auto; box-shadow:0 8px 32px rgba(0,0,0,.25); }
.modal-title { font-size:13px; font-weight:700; color:#0f172a; margin:0 0 14px; }

/* ── FORMS ── */
.form-row   { display:flex; gap:8px; margin-bottom:8px; flex-wrap:wrap; }
.form-group { flex:1; min-width:100px; }

/* ── ALERTAS — cores fortes só aqui ── */
.crm-overdue td { background:#fef2f2 !important; }
.row-atraso td  { background:#fef2f2 !important; }
.row-alerta td  { background:#fffbeb !important; }

/* ── DASHBOARD MÉTRICAS ── */
.metrics-tbl { width:100%; border-collapse:collapse; font-size:10px; }
.metrics-tbl th { background:#f8fafc; padding:6px 8px; text-align:left; font-weight:700; color:#6b7280; border-bottom:1px solid #e2e8f0; font-size:9px; text-transform:uppercase; letter-spacing:.3px; }
.metrics-tbl td { padding:5px 8px; border-bottom:1px solid #f1f5f9; font-size:10px; }
.metrics-tbl tr:last-child td { border-bottom:none; }
.metrics-tbl tr:hover td { background:#f8fafc; }
.num-meta { color:#16a34a; font-weight:700; text-align:center; }
.num-tol  { color:#d97706; font-weight:700; text-align:center; }
.num-real { color:#3b82f6; font-weight:700; text-align:center; }
.st-sem-dados { display:inline-flex; align-items:center; gap:3px; color:#9ca3af; font-size:9px; }
.st-sem-dados::before { content:''; display:inline-block; width:6px; height:6px; border-radius:50%; background:#d1d5db; }
.st-ok   { display:inline-flex; align-items:center; gap:3px; color:#15803d; font-size:9px; font-weight:700; }
.st-ok::before   { content:''; display:inline-block; width:6px; height:6px; border-radius:50%; background:#22c55e; }
.st-warn { display:inline-flex; align-items:center; gap:3px; color:#b45309; font-size:9px; font-weight:700; }
.st-warn::before { content:''; display:inline-block; width:6px; height:6px; border-radius:50%; background:#f59e0b; }
.st-crit { display:inline-flex; align-items:center; gap:3px; color:#dc2626; font-size:9px; font-weight:700; }
.st-crit::before { content:''; display:inline-block; width:6px; height:6px; border-radius:50%; background:#ef4444; }
.chart-wrap { position:relative; width:100%; height:260px; }

@media print { .acn-sidebar, .acn-header { display:none; } .acn-main { padding:0; } }

/* ══════════════════════════════════════════════════════════════════
   MOBILE — tela estreita (< 700px)
   ══════════════════════════════════════════════════════════════════ */
.acn-hamburger { position:relative; display:flex; align-items:center; justify-content:center; width:36px; height:36px; background:transparent; border:none; border-radius:8px; color:#dbe6ea; cursor:pointer; flex-shrink:0; }
.acn-hamburger:hover { background:#ffffff1a; }
/* soma dos avisos que ficam nos itens do menu (análises de Engenharia/Produção e compras esperando aprovação): com o menu fechado eles não aparecem, então vêm no botão */
.acn-hamburger-aviso { position:absolute; top:-3px; right:-3px; min-width:16px; height:16px; padding:0 4px; border-radius:999px; background:#c2700f; color:#fff; font-size:10px; font-weight:700; line-height:16px; text-align:center; pointer-events:none; }

@media (max-width:700px) {
  /* cabeçalho enxuto (o menu em gaveta é o mesmo de todas as telas, definido acima) */
  .acn-logo-topo, .acn-logo-botao { display:none; }
  .acn-header { padding:0 8px; gap:8px; }
  .acn-trilha-secao, .acn-trilha-sep, .acn-rotulo, .acn-kbd { display:none; }
  .acn-busca { min-width:110px; }

  .acn-main  { padding:8px; }
  .sec-body  { overflow-x:auto; -webkit-overflow-scrolling:touch; }
  .acn-btn { font-size:10px !important; padding:5px 8px !important; min-height:28px; }

  .modal-overlay { align-items:flex-end; }
  .modal-box {
    max-width:100% !important; width:100% !important; max-height:88vh !important;
    border-radius:12px 12px 0 0 !important; margin:0 !important;
  }
  div[style*="width:min(700px"], div[style*="width:min(640px"], div[style*="width:min(500px"], div[style*="width:min(460px"] {
    width:100vw !important; max-width:100vw !important;
  }
}

@media (max-width:400px) {
  .acn-main { padding:6px; }
}

/* ══════════════════════════════════════════════════════════════════
   LIGHT MODE — força modo claro independente do tema do SO
   ══════════════════════════════════════════════════════════════════ */
.acn-app { color-scheme: light; background:#f4f6f9; color:#374151; }
.acn-main  { color:#374151; }
.sec-card  { color:#374151; }
.modal-box { color:#374151; }
/* Inputs sempre claros no modo light */
.acn-main input, .acn-main select, .acn-main textarea { color-scheme:light; color:#374151 !important; background:#fff !important; }

/* ══════════════════════════════════════════════════════════════════
   DARK MODE — estrutura
   ══════════════════════════════════════════════════════════════════ */
body.dark { background:#0f172a !important; color:#cbd5e1 !important; overflow:hidden; color-scheme:dark; }
body.dark .acn-app   { color-scheme:dark; background:#0f172a; color:#cbd5e1; }
body.dark .acn-sidebar { background:#161d2e !important; border-color:#263045 !important; }
body.dark .acn-header { background:#14202a !important; border-bottom-color:var(--acn-tela) !important; color:#cbd5e1 !important; }
body.dark .acn-trilha-aba { color:#e2e8f0 !important; }
body.dark .acn-busca-campo { background:#0f172a !important; border-color:#334155 !important; }
body.dark .acn-header .acn-busca-campo input::placeholder { color:#94a3b8; }
body.dark .acn-busca-campo input { color:#e2e8f0 !important; background:transparent !important; }
body.dark .acn-kbd { background:#1e293b !important; border-color:#334155 !important; color:#94a3b8 !important; }
body.dark .acn-busca-resultados { background:#1e293b !important; border-color:#334155 !important; }
body.dark .acn-notif { color:#cbd5e1 !important; }
body.dark .acn-notif:hover, body.dark .acn-hamburger:hover { background:#1e293b !important; }
body.dark .acn-hamburger { color:#cbd5e1 !important; }
body.dark .acn-user-btn { background:#133a36 !important; color:#86d9ce !important; }
body.dark .acn-user-menu { background:#1e293b !important; border-color:#334155 !important; color:#e2e8f0 !important; }
body.dark .acn-user-menu button { color:#cbd5e1 !important; }
body.dark .acn-user-menu button:hover { background:#0f172a !important; }
body.dark .acn-parceiro, body.dark .acn-user-menu .acn-user-menu-topo { border-color:#263045 !important; }
body.dark .sidebar-section { color:#7d8ea3 !important; }
body.dark .sidebar-item { color:#7c8fa0 !important; }
body.dark .sidebar-item:hover  { background:#1e293b !important; color:#f1f5f9 !important; }
body.dark .sidebar-item.active { background:#233044 !important; color:#f1f5f9 !important; }
body.dark .acn-main { background:#0c1121 !important; color:#cbd5e1 !important; }
body.dark .sec-card { background:#1e293b !important; border-color:#334155 !important; color:#cbd5e1 !important; }
body.dark .sec-hdr  { background:#0f172a !important; border-color:#334155 !important; color:#94a3b8 !important; }
body.dark .sec-body { background:#1e293b !important; color:#cbd5e1 !important; }
body.dark .acn-main table td   { background:#1e293b !important; color:#cbd5e1 !important; border-color:#334155 !important; }
body.dark .acn-main table th   { background:#0f172a !important; color:#94a3b8 !important; }
body.dark .acn-main table tr:hover td { background:#334155 !important; }
body.dark .acn-input  { background:#0f172a !important; border-color:#334155 !important; color:#cbd5e1 !important; }
body.dark .acn-input:focus { border-color:#0d9488 !important; box-shadow:0 0 0 2px rgba(13,148,136,.2) !important; }
body.dark .acn-label  { color:#94a3b8 !important; }
body.dark .acn-empty  { color:#94a3b8 !important; }
body.dark .modal-box  { background:#1e293b !important; color:#cbd5e1 !important; border:1px solid #334155 !important; }
body.dark .modal-title { color:#e2e8f0 !important; }
body.dark .opl-mov-hdr  { background:#1e293b !important; border-color:#334155 !important; color:#f1f5f9 !important; }
body.dark .opl-mov-body { border-color:#713f12 !important; }
body.dark .metrics-tbl th { background:#0f172a !important; color:#94a3b8 !important; border-color:#334155 !important; }
body.dark .metrics-tbl td { color:#cbd5e1 !important; border-color:#1e293b !important; }
body.dark .metrics-tbl tr:hover td { background:#334155 !important; }
body.dark h2, body.dark h3 { color:#e2e8f0 !important; }
body.dark .form-group label { color:#94a3b8 !important; }
body.dark .crm-overdue td { background:#2d0a0a !important; }
body.dark .row-atraso td  { background:#2d0a0a !important; }
body.dark .row-alerta td  { background:#1c1505 !important; }
body.dark ::-webkit-scrollbar { width:6px; height:6px; }
body.dark ::-webkit-scrollbar-track { background:#0f172a; }
body.dark ::-webkit-scrollbar-thumb { background:#334155; border-radius:3px; }
/* Inputs no dark */
body.dark input, body.dark select, body.dark textarea { background:#0f172a !important; color:#cbd5e1 !important; border-color:#334155 !important; color-scheme:dark; }

/* ──────────────────────────────────────────────────────────────────
   DARK MODE: inline style overrides — textos escuros → claros
   ────────────────────────────────────────────────────────────────── */
/* Textos quase-pretos que ficam invisíveis em dark */
body.dark [style*="color:#1f2937"], body.dark [style*="color:rgb(31, 41, 55)"], body.dark [style*="color: #1f2937"], body.dark [style*="color: rgb(31, 41, 55)"],
body.dark [style*="color:#374151"], body.dark [style*="color:rgb(55, 65, 81)"], body.dark [style*="color: #374151"], body.dark [style*="color: rgb(55, 65, 81)"],
body.dark [style*="color:#1e293b"], body.dark [style*="color:rgb(30, 41, 59)"], body.dark [style*="color: #1e293b"], body.dark [style*="color: rgb(30, 41, 59)"],
body.dark [style*="color:#0f172a"], body.dark [style*="color:rgb(15, 23, 42)"], body.dark [style*="color: #0f172a"], body.dark [style*="color: rgb(15, 23, 42)"],
body.dark [style*="color:#334155"], body.dark [style*="color:rgb(51, 65, 85)"], body.dark [style*="color: #334155"], body.dark [style*="color: rgb(51, 65, 85)"],
body.dark [style*="color:#111827"], body.dark [style*="color:rgb(17, 24, 39)"], body.dark [style*="color: #111827"], body.dark [style*="color: rgb(17, 24, 39)"],
body.dark [style*="color:#166534"], body.dark [style*="color:rgb(22, 101, 52)"], body.dark [style*="color: #166534"], body.dark [style*="color: rgb(22, 101, 52)"],
body.dark [style*="color:#5b21b6"], body.dark [style*="color:rgb(91, 33, 182)"], body.dark [style*="color: #5b21b6"], body.dark [style*="color: rgb(91, 33, 182)"],
body.dark [style*="color:#1a3a52"], body.dark [style*="color:rgb(26, 58, 82)"], body.dark [style*="color: #1a3a52"], body.dark [style*="color: rgb(26, 58, 82)"],
body.dark [style*="color:#991b1b"], body.dark [style*="color:rgb(153, 27, 27)"], body.dark [style*="color: #991b1b"], body.dark [style*="color: rgb(153, 27, 27)"],
body.dark [style*="color:#475569"], body.dark [style*="color:rgb(71, 85, 105)"], body.dark [style*="color: #475569"], body.dark [style*="color: rgb(71, 85, 105)"] { color:#94a3b8 !important; }

/* Cinzas médios — ajustar para não ficarem pesados */
body.dark [style*="color:#64748b"], body.dark [style*="color:rgb(100, 116, 139)"], body.dark [style*="color: #64748b"], body.dark [style*="color: rgb(100, 116, 139)"],
body.dark [style*="color:#6b7280"], body.dark [style*="color:rgb(107, 114, 128)"], body.dark [style*="color: #6b7280"], body.dark [style*="color: rgb(107, 114, 128)"],
body.dark [style*="color:#9ca3af"], body.dark [style*="color:rgb(156, 163, 175)"], body.dark [style*="color: #9ca3af"], body.dark [style*="color: rgb(156, 163, 175)"] { color:#94a3b8 !important; }

/* ──────────────────────────────────────────────────────────────────
   DARK MODE: cobertura ampla de cores de texto escuras/saturadas
   Levantado via grep de todo color:'#...' inline em src/*.tsx que
   ainda não tinha equivalente claro no dark — cada grupo mapeia pro
   tom claro da MESMA família de cor já usada nos badges acima (①-④),
   pra manter o significado semântico (verde=sucesso, vermelho=erro,
   âmbar=atenção, etc.) só invertendo escuro↔claro.
   ────────────────────────────────────────────────────────────────── */
/* cinza/neutro */
body.dark [style*="color:#333"], body.dark [style*="color:rgb(51, 51, 51)"], body.dark [style*="color: #333"], body.dark [style*="color: rgb(51, 51, 51)"],
body.dark [style*="color:#383d41"], body.dark [style*="color:rgb(56, 61, 65)"], body.dark [style*="color: #383d41"], body.dark [style*="color: rgb(56, 61, 65)"] { color:#94a3b8 !important; }
body.dark [style*="color:#666"], body.dark [style*="color:rgb(102, 102, 102)"], body.dark [style*="color: #666"], body.dark [style*="color: rgb(102, 102, 102)"],
body.dark [style*="color:#78716c"], body.dark [style*="color:rgb(120, 113, 108)"], body.dark [style*="color: #78716c"], body.dark [style*="color: rgb(120, 113, 108)"],
body.dark [style*="color:#4b5563"], body.dark [style*="color:rgb(75, 85, 99)"], body.dark [style*="color: #4b5563"], body.dark [style*="color: rgb(75, 85, 99)"] { color:#a3b1c2 !important; }
/* vermelho (erro/crítico) */
body.dark [style*="color:#dc2626"], body.dark [style*="color:rgb(220, 38, 38)"], body.dark [style*="color: #dc2626"], body.dark [style*="color: rgb(220, 38, 38)"],
body.dark [style*="color:#ef4444"], body.dark [style*="color:rgb(239, 68, 68)"], body.dark [style*="color: #ef4444"], body.dark [style*="color: rgb(239, 68, 68)"],
body.dark [style*="color:#7f1d1d"], body.dark [style*="color:rgb(127, 29, 29)"], body.dark [style*="color: #7f1d1d"], body.dark [style*="color: rgb(127, 29, 29)"],
body.dark [style*="color:#b91c1c"], body.dark [style*="color:rgb(185, 28, 28)"], body.dark [style*="color: #b91c1c"], body.dark [style*="color: rgb(185, 28, 28)"] { color:#fca5a5 !important; }
/* rosa/magenta */
body.dark [style*="color:#9d174d"], body.dark [style*="color:rgb(157, 23, 77)"], body.dark [style*="color: #9d174d"], body.dark [style*="color: rgb(157, 23, 77)"],
body.dark [style*="color:#831843"], body.dark [style*="color:rgb(131, 24, 67)"], body.dark [style*="color: #831843"], body.dark [style*="color: rgb(131, 24, 67)"] { color:#f9a8d4 !important; }
/* laranja/marrom (atenção) */
body.dark [style*="color:#92400e"], body.dark [style*="color:rgb(146, 64, 14)"], body.dark [style*="color: #92400e"], body.dark [style*="color: rgb(146, 64, 14)"],
body.dark [style*="color:#b45309"], body.dark [style*="color:rgb(180, 83, 9)"], body.dark [style*="color: #b45309"], body.dark [style*="color: rgb(180, 83, 9)"],
body.dark [style*="color:#78350f"], body.dark [style*="color:rgb(120, 53, 15)"], body.dark [style*="color: #78350f"], body.dark [style*="color: rgb(120, 53, 15)"],
body.dark [style*="color:#9a3412"], body.dark [style*="color:rgb(154, 52, 18)"], body.dark [style*="color: #9a3412"], body.dark [style*="color: rgb(154, 52, 18)"],
body.dark [style*="color:#d97706"], body.dark [style*="color:rgb(217, 119, 6)"], body.dark [style*="color: #d97706"], body.dark [style*="color: rgb(217, 119, 6)"],
body.dark [style*="color:#c2410c"], body.dark [style*="color:rgb(194, 65, 12)"], body.dark [style*="color: #c2410c"], body.dark [style*="color: rgb(194, 65, 12)"],
body.dark [style*="color:#713f12"], body.dark [style*="color:rgb(113, 63, 18)"], body.dark [style*="color: #713f12"], body.dark [style*="color: rgb(113, 63, 18)"],
body.dark [style*="color:#f97316"], body.dark [style*="color:rgb(249, 115, 22)"], body.dark [style*="color: #f97316"], body.dark [style*="color: rgb(249, 115, 22)"],
body.dark [style*="color:#854d0e"], body.dark [style*="color:rgb(133, 77, 14)"], body.dark [style*="color: #854d0e"], body.dark [style*="color: rgb(133, 77, 14)"],
body.dark [style*="color:#7c2d12"], body.dark [style*="color:rgb(124, 45, 18)"], body.dark [style*="color: #7c2d12"], body.dark [style*="color: rgb(124, 45, 18)"] { color:#fdba74 !important; }
/* âmbar/amarelo */
body.dark [style*="color:#856404"], body.dark [style*="color:rgb(133, 100, 4)"], body.dark [style*="color: #856404"], body.dark [style*="color: rgb(133, 100, 4)"] { color:#fde68a !important; }
/* verde (sucesso) */
body.dark [style*="color:#16a34a"], body.dark [style*="color:rgb(22, 163, 74)"], body.dark [style*="color: #16a34a"], body.dark [style*="color: rgb(22, 163, 74)"],
body.dark [style*="color:#15803d"], body.dark [style*="color:rgb(21, 128, 61)"], body.dark [style*="color: #15803d"], body.dark [style*="color: rgb(21, 128, 61)"],
body.dark [style*="color:#22c55e"], body.dark [style*="color:rgb(34, 197, 94)"], body.dark [style*="color: #22c55e"], body.dark [style*="color: rgb(34, 197, 94)"],
body.dark [style*="color:#059669"], body.dark [style*="color:rgb(5, 150, 105)"], body.dark [style*="color: #059669"], body.dark [style*="color: rgb(5, 150, 105)"],
body.dark [style*="color:#155724"], body.dark [style*="color:rgb(21, 87, 36)"], body.dark [style*="color: #155724"], body.dark [style*="color: rgb(21, 87, 36)"],
body.dark [style*="color:#14532d"], body.dark [style*="color:rgb(20, 83, 45)"], body.dark [style*="color: #14532d"], body.dark [style*="color: rgb(20, 83, 45)"],
body.dark [style*="color:#065f46"], body.dark [style*="color:rgb(6, 95, 70)"], body.dark [style*="color: #065f46"], body.dark [style*="color: rgb(6, 95, 70)"],
body.dark [style*="color:#064e3b"], body.dark [style*="color:rgb(6, 78, 59)"], body.dark [style*="color: #064e3b"], body.dark [style*="color: rgb(6, 78, 59)"] { color:#86efac !important; }
/* teal (marca ACN — 0f766e é usado ~80x como texto) */
body.dark [style*="color:#0f766e"], body.dark [style*="color:rgb(15, 118, 110)"], body.dark [style*="color: #0f766e"], body.dark [style*="color: rgb(15, 118, 110)"],
body.dark [style*="color:#0891b2"], body.dark [style*="color:rgb(8, 145, 178)"], body.dark [style*="color: #0891b2"], body.dark [style*="color: rgb(8, 145, 178)"],
body.dark [style*="color:#0e7490"], body.dark [style*="color:rgb(14, 116, 144)"], body.dark [style*="color: #0e7490"], body.dark [style*="color: rgb(14, 116, 144)"],
body.dark [style*="color:#0d9488"], body.dark [style*="color:rgb(13, 148, 136)"], body.dark [style*="color: #0d9488"], body.dark [style*="color: rgb(13, 148, 136)"] { color:#2dd4bf !important; }
/* azul */
body.dark [style*="color:#2563eb"], body.dark [style*="color:rgb(37, 99, 235)"], body.dark [style*="color: #2563eb"], body.dark [style*="color: rgb(37, 99, 235)"],
body.dark [style*="color:#0369a1"], body.dark [style*="color:rgb(3, 105, 161)"], body.dark [style*="color: #0369a1"], body.dark [style*="color: rgb(3, 105, 161)"],
body.dark [style*="color:#1d4ed8"], body.dark [style*="color:rgb(29, 78, 216)"], body.dark [style*="color: #1d4ed8"], body.dark [style*="color: rgb(29, 78, 216)"],
body.dark [style*="color:#3b82f6"], body.dark [style*="color:rgb(59, 130, 246)"], body.dark [style*="color: #3b82f6"], body.dark [style*="color: rgb(59, 130, 246)"],
body.dark [style*="color:#1e3a5f"], body.dark [style*="color:rgb(30, 58, 95)"], body.dark [style*="color: #1e3a5f"], body.dark [style*="color: rgb(30, 58, 95)"],
body.dark [style*="color:#1e3a8a"], body.dark [style*="color:rgb(30, 58, 138)"], body.dark [style*="color: #1e3a8a"], body.dark [style*="color: rgb(30, 58, 138)"],
body.dark [style*="color:#0ea5e9"], body.dark [style*="color:rgb(14, 165, 233)"], body.dark [style*="color: #0ea5e9"], body.dark [style*="color: rgb(14, 165, 233)"] { color:#93c5fd !important; }
/* índigo */
body.dark [style*="color:#6366f1"], body.dark [style*="color:rgb(99, 102, 241)"], body.dark [style*="color: #6366f1"], body.dark [style*="color: rgb(99, 102, 241)"],
body.dark [style*="color:#1e40af"], body.dark [style*="color:rgb(30, 64, 175)"], body.dark [style*="color: #1e40af"], body.dark [style*="color: rgb(30, 64, 175)"],
body.dark [style*="color:#4f46e5"], body.dark [style*="color:rgb(79, 70, 229)"], body.dark [style*="color: #4f46e5"], body.dark [style*="color: rgb(79, 70, 229)"],
body.dark [style*="color:#4338ca"], body.dark [style*="color:rgb(67, 56, 202)"], body.dark [style*="color: #4338ca"], body.dark [style*="color: rgb(67, 56, 202)"],
body.dark [style*="color:#3730a3"], body.dark [style*="color:rgb(55, 48, 163)"], body.dark [style*="color: #3730a3"], body.dark [style*="color: rgb(55, 48, 163)"] { color:#c7d2fe !important; }
/* roxo */
body.dark [style*="color:#7c3aed"], body.dark [style*="color:rgb(124, 58, 237)"], body.dark [style*="color: #7c3aed"], body.dark [style*="color: rgb(124, 58, 237)"],
body.dark [style*="color:#6d28d9"], body.dark [style*="color:rgb(109, 40, 217)"], body.dark [style*="color: #6d28d9"], body.dark [style*="color: rgb(109, 40, 217)"],
body.dark [style*="color:#7c6f9c"], body.dark [style*="color:rgb(124, 111, 156)"], body.dark [style*="color: #7c6f9c"], body.dark [style*="color: rgb(124, 111, 156)"],
body.dark [style*="color:#4c1d95"], body.dark [style*="color:rgb(76, 29, 149)"], body.dark [style*="color: #4c1d95"], body.dark [style*="color: rgb(76, 29, 149)"],
body.dark [style*="color:#a21caf"], body.dark [style*="color:rgb(162, 28, 175)"], body.dark [style*="color: #a21caf"], body.dark [style*="color: rgb(162, 28, 175)"],
body.dark [style*="color:#8b5cf6"], body.dark [style*="color:rgb(139, 92, 246)"], body.dark [style*="color: #8b5cf6"], body.dark [style*="color: rgb(139, 92, 246)"],
body.dark [style*="color:#6b21a8"], body.dark [style*="color:rgb(107, 33, 168)"], body.dark [style*="color: #6b21a8"], body.dark [style*="color: rgb(107, 33, 168)"] { color:#c4b5fd !important; }

/* ──────────────────────────────────────────────────────────────────
   DARK MODE: inline style overrides — fundos claros → escuros
   Cobertos: background (shorthand) e background-color (React camelCase)
   ────────────────────────────────────────────────────────────────── */

/* ① Brancos/quase-brancos → fundo escuro com texto claro */
body.dark [style*="background:#fff"], body.dark [style*="background:rgb(255, 255, 255)"],            body.dark [style*="background: #fff"], body.dark [style*="background: rgb(255, 255, 255)"],
body.dark [style*="background-color:#fff"], body.dark [style*="background-color:rgb(255, 255, 255)"],      body.dark [style*="background-color: #fff"], body.dark [style*="background-color: rgb(255, 255, 255)"],
body.dark [style*="background:white"],           body.dark [style*="background: white"],
body.dark [style*="background-color:white"],     body.dark [style*="background-color: white"],
body.dark [style*="background:#ffffff"],         body.dark [style*="background: #ffffff"],
body.dark [style*="background-color:#ffffff"],   body.dark [style*="background-color: #ffffff"],
body.dark [style*="background:#f8fafc"], body.dark [style*="background:rgb(248, 250, 252)"],         body.dark [style*="background: #f8fafc"], body.dark [style*="background: rgb(248, 250, 252)"],
body.dark [style*="background-color:#f8fafc"], body.dark [style*="background-color:rgb(248, 250, 252)"],   body.dark [style*="background-color: #f8fafc"], body.dark [style*="background-color: rgb(248, 250, 252)"],
body.dark [style*="background:#f9fafb"], body.dark [style*="background:rgb(249, 250, 251)"],         body.dark [style*="background: #f9fafb"], body.dark [style*="background: rgb(249, 250, 251)"],
body.dark [style*="background-color:#f9fafb"], body.dark [style*="background-color:rgb(249, 250, 251)"],   body.dark [style*="background-color: #f9fafb"], body.dark [style*="background-color: rgb(249, 250, 251)"] { background:#1e293b !important; color:#cbd5e1 !important; }

/* ② Cinzas claros → fundo escuro médio */
body.dark [style*="background:#f1f5f9"], body.dark [style*="background:rgb(241, 245, 249)"],         body.dark [style*="background: #f1f5f9"], body.dark [style*="background: rgb(241, 245, 249)"],
body.dark [style*="background-color:#f1f5f9"], body.dark [style*="background-color:rgb(241, 245, 249)"],   body.dark [style*="background-color: #f1f5f9"], body.dark [style*="background-color: rgb(241, 245, 249)"],
body.dark [style*="background:#f0f9ff"], body.dark [style*="background:rgb(240, 249, 255)"],         body.dark [style*="background: #f0f9ff"], body.dark [style*="background: rgb(240, 249, 255)"],
body.dark [style*="background:#fafbfc"], body.dark [style*="background:rgb(250, 251, 252)"],         body.dark [style*="background: #fafbfc"], body.dark [style*="background: rgb(250, 251, 252)"],
body.dark [style*="background:#f4f6f9"], body.dark [style*="background:rgb(244, 246, 249)"],         body.dark [style*="background: #f4f6f9"], body.dark [style*="background: rgb(244, 246, 249)"],
body.dark [style*="background-color:#f4f6f9"], body.dark [style*="background-color:rgb(244, 246, 249)"],   body.dark [style*="background-color: #f4f6f9"], body.dark [style*="background-color: rgb(244, 246, 249)"],
body.dark [style*="background:#f0fdfa"], body.dark [style*="background:rgb(240, 253, 250)"],         body.dark [style*="background: #f0fdfa"], body.dark [style*="background: rgb(240, 253, 250)"],
body.dark [style*="background-color:#f0fdfa"], body.dark [style*="background-color:rgb(240, 253, 250)"],   body.dark [style*="background-color: #f0fdfa"], body.dark [style*="background-color: rgb(240, 253, 250)"] { background:#162032 !important; color:#cbd5e1 !important; }

/* ③ Cinza-borda (#e2e8f0) — comum em botões desabilitados e cards → slate escuro */
body.dark [style*="background:#e2e8f0"], body.dark [style*="background:rgb(226, 232, 240)"],         body.dark [style*="background: #e2e8f0"], body.dark [style*="background: rgb(226, 232, 240)"],
body.dark [style*="background-color:#e2e8f0"], body.dark [style*="background-color:rgb(226, 232, 240)"],   body.dark [style*="background-color: #e2e8f0"], body.dark [style*="background-color: rgb(226, 232, 240)"],
body.dark [style*="background:#e8ecf0"], body.dark [style*="background:rgb(232, 236, 240)"],         body.dark [style*="background: #e8ecf0"], body.dark [style*="background: rgb(232, 236, 240)"],
body.dark [style*="background:#eef2f6"], body.dark [style*="background:rgb(238, 242, 246)"],         body.dark [style*="background: #eef2f6"], body.dark [style*="background: rgb(238, 242, 246)"] { background:#334155 !important; color:#94a3b8 !important; }

/* ④ Fundos coloridos claros */
body.dark [style*="background:#eff6ff"], body.dark [style*="background:rgb(239, 246, 255)"],  body.dark [style*="background: #eff6ff"], body.dark [style*="background: rgb(239, 246, 255)"],
body.dark [style*="background-color:#eff6ff"], body.dark [style*="background-color:rgb(239, 246, 255)"] { background:#1e3a5f !important; color:#93c5fd !important; }
body.dark [style*="background:#dbeafe"], body.dark [style*="background:rgb(219, 234, 254)"],  body.dark [style*="background: #dbeafe"], body.dark [style*="background: rgb(219, 234, 254)"],
body.dark [style*="background-color:#dbeafe"], body.dark [style*="background-color:rgb(219, 234, 254)"] { background:#1e3a5f !important; color:#93c5fd !important; }
body.dark [style*="background:#f5f3ff"], body.dark [style*="background:rgb(245, 243, 255)"],  body.dark [style*="background: #f5f3ff"], body.dark [style*="background: rgb(245, 243, 255)"],
body.dark [style*="background-color:#f5f3ff"], body.dark [style*="background-color:rgb(245, 243, 255)"] { background:#2d1b5c !important; color:#c4b5fd !important; }
body.dark [style*="background:#f0fdf4"], body.dark [style*="background:rgb(240, 253, 244)"],  body.dark [style*="background: #f0fdf4"], body.dark [style*="background: rgb(240, 253, 244)"],
body.dark [style*="background-color:#f0fdf4"], body.dark [style*="background-color:rgb(240, 253, 244)"] { background:#0d2818 !important; color:#86efac !important; }
body.dark [style*="background:#fffbeb"], body.dark [style*="background:rgb(255, 251, 235)"],  body.dark [style*="background: #fffbeb"], body.dark [style*="background: rgb(255, 251, 235)"],
body.dark [style*="background-color:#fffbeb"], body.dark [style*="background-color:rgb(255, 251, 235)"] { background:#1c1505 !important; color:#fde68a !important; }
body.dark [style*="background:#fef3c7"], body.dark [style*="background:rgb(254, 243, 199)"],  body.dark [style*="background: #fef3c7"], body.dark [style*="background: rgb(254, 243, 199)"],
body.dark [style*="background-color:#fef3c7"], body.dark [style*="background-color:rgb(254, 243, 199)"] { background:#1c1505 !important; color:#fde68a !important; }
body.dark [style*="background:#fef2f2"], body.dark [style*="background:rgb(254, 242, 242)"],  body.dark [style*="background: #fef2f2"], body.dark [style*="background: rgb(254, 242, 242)"],
body.dark [style*="background:#fff5f5"], body.dark [style*="background:rgb(255, 245, 245)"],  body.dark [style*="background: #fff5f5"], body.dark [style*="background: rgb(255, 245, 245)"],
body.dark [style*="background:#fee2e2"], body.dark [style*="background:rgb(254, 226, 226)"],  body.dark [style*="background: #fee2e2"], body.dark [style*="background: rgb(254, 226, 226)"],
body.dark [style*="background-color:#fee2e2"], body.dark [style*="background-color:rgb(254, 226, 226)"] { background:#2d0a0a !important; color:#fca5a5 !important; }
body.dark [style*="background:#fff7ed"], body.dark [style*="background:rgb(255, 247, 237)"],  body.dark [style*="background: #fff7ed"], body.dark [style*="background: rgb(255, 247, 237)"],
body.dark [style*="background-color:#fff7ed"], body.dark [style*="background-color:rgb(255, 247, 237)"] { background:#1c1505 !important; color:#fdba74 !important; }

/* ──────────────────────────────────────────────────────────────────
   DARK MODE: bordas claras → escuras
   ────────────────────────────────────────────────────────────────── */
body.dark [style*="border:1px solid #e2e8f0"], body.dark [style*="border:1px solid rgb(226, 232, 240)"], body.dark [style*="border: 1px solid #e2e8f0"], body.dark [style*="border: 1px solid rgb(226, 232, 240)"],
body.dark [style*="border:1px solid #d1d5db"], body.dark [style*="border:1px solid rgb(209, 213, 219)"], body.dark [style*="border: 1px solid #d1d5db"], body.dark [style*="border: 1px solid rgb(209, 213, 219)"],
body.dark [style*="border:1px solid #e8ecf0"], body.dark [style*="border:1px solid rgb(232, 236, 240)"], body.dark [style*="border: 1px solid #e8ecf0"], body.dark [style*="border: 1px solid rgb(232, 236, 240)"],
body.dark [style*="border:1px solid #e0e0e0"], body.dark [style*="border:1px solid rgb(224, 224, 224)"], body.dark [style*="border: 1px solid #e0e0e0"], body.dark [style*="border: 1px solid rgb(224, 224, 224)"],
body.dark [style*="border:1.5px solid #e2e8f0"], body.dark [style*="border:1.5px solid rgb(226, 232, 240)"], body.dark [style*="border: 1.5px solid #e2e8f0"], body.dark [style*="border: 1.5px solid rgb(226, 232, 240)"],
body.dark [style*="borderBottom:1px solid #e2e8f0"], body.dark [style*="borderBottom:1px solid rgb(226, 232, 240)"], body.dark [style*="border-bottom:1px solid #e2e8f0"], body.dark [style*="border-bottom:1px solid rgb(226, 232, 240)"],
body.dark [style*="borderTop:1px solid #e2e8f0"], body.dark [style*="borderTop:1px solid rgb(226, 232, 240)"], body.dark [style*="border-top:1px solid #e2e8f0"], body.dark [style*="border-top:1px solid rgb(226, 232, 240)"] { border-color:#334155 !important; }

/* ──────────────────────────────────────────────────────────────────
   DARK MODE: herança de cor em elementos filhos
   ────────────────────────────────────────────────────────────────── */
body.dark .acn-main table td strong,
body.dark .acn-main table td span:not(.acn-badge),
body.dark .acn-main table td p,
body.dark .acn-main table td div { color:inherit !important; }
body.dark .sec-body p,
body.dark .sec-body span:not(.acn-badge):not([class*="acn-"]),
body.dark .sec-body strong { color:inherit !important; }
body.dark .modal-box p,
body.dark .modal-box span:not(.acn-badge):not([class*="acn-"]),
body.dark .modal-box strong,
body.dark .modal-box label { color:inherit !important; }

/* Badges e botões coloridos: texto sempre branco (exceto acn-tab-btn que tem cor própria) */
body.dark .acn-badge { color:white !important; }
body.dark .acn-btn:not(.acn-tab-btn) { color:white !important; }
/* Links de anexo */
body.dark a[style*="color:#2563eb"], body.dark a[style*="color:rgb(37, 99, 235)"] { color:#60a5fa !important; }
`;

export default function DashboardTab({ currentUser: currentUserProp, onLogout }: Props) {
  // currentUser pode não ter campos novos (localStorage antigo) — recarrega do banco
  const [currentUser, setCurrentUser] = useState<UsuarioLogado>(currentUserProp);

  // "Ver como" (AdminTab.tsx > Painel de Usuários): quando o admin está
  // visualizando o sistema com a sessão de outro usuário, admin_sessao_original
  // guarda a sessão real dele pra poder voltar.
  const [sessaoOriginalAdmin] = useState<string | null>(() => {
    try { return localStorage.getItem('admin_sessao_original'); } catch { return null; }
  });
  const voltarParaAdmin = async () => {
    // 12/11/2026: desliga o "Ver como" no banco ANTES de voltar (senão o banco seguiria tratando o Admin como a pessoa vista até o registro vencer, em 12 h).
    // Se não der para desligar, a tela de abertura tenta de novo (App.tsx) e o registro vence sozinho.
    await encerrarVerComo();
    try {
      const orig = localStorage.getItem('admin_sessao_original');
      if (!orig) return;
      localStorage.setItem('user', orig);
      localStorage.removeItem('admin_sessao_original');
    } catch (_) {}
    window.location.href = window.location.origin + import.meta.env.BASE_URL;
  };

  // 24/11/2026 (plano pessoa por ID, U4): a leitura abaixo roda na abertura E toda vez que a aba volta a ser vista (no máximo uma por 2 minutos): quem renomeia um
  // usuário no Admin leva o nome novo ao banco todo pelo ID, e a sessão que já estava aberta passa a usar o nome novo sem sair e entrar (o ID nunca muda).
  const ultimaLeituraDaSessao = useRef(0);
  useFeriadosDoRelogio(!!currentUserProp?.id);   // 15/12/2026 (PCP 6.1): feriados e férias coletivas não contam no relógio de horas úteis
  useEffect(() => {
    if (!currentUserProp?.id) return;
    const reler = () => {
      ultimaLeituraDaSessao.current = Date.now();
      lerSessaoDoBanco();
    };
    const aoVoltar = () => { if (document.visibilityState === 'visible' && Date.now() - ultimaLeituraDaSessao.current > 120000) reler(); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [currentUserProp?.id]);

  const lerSessaoDoBanco = () => {
    if (!currentUserProp?.id) return;
    supabase.from('auth_usuarios')
      // `pode_aprovar_compra` entra aqui (30/09/2026) para quem já estava logado: a sessão guardada antes não
      // tem a marca, e sem ela ninguém aprovava compra. A leitura corrige a sessão na próxima abertura.
      // R7 (13/10/2026): `ver_valores` e `pode_deletar_anexos` entram pelo mesmo motivo — a sessão guardada antes do login novo não os tem
      // Início (09/11/2026): `pode_postar_inicio` também — a tela Início mostra os botões de editar a quem tem a marca (o login não a traz; o banco confere de novo em toda gravação)
      .select('id,email,nome,perfil,abas_permitidas,pode_autorizar_rh,permissoes_crm,permissoes_rh,permissoes_terceiros,recebe_alerta_analise,pode_aprovar_compra,eh_dev,ver_valores,pode_deletar_anexos,pode_postar_inicio,pode_gerir_terceiros,pode_excluir_op,pode_alterar_numero_op,pode_excluir_formacao,pode_copiar_op,pode_excluir_registros,pode_corrigir_data_nota')
      .eq('id', currentUserProp.id)
      .single()
      .then(({ data }) => {
        setAcessoConferido(true);   // 25/11/2026 (plano de endereços): a releitura terminou (mesmo sem dado): o link de uma tela que as permissões guardadas não liberam só vira "sem acesso" agora
        if (!data) return;
        // parte do que está guardado agora (e não só do que a tela recebeu ao abrir): senão a releitura desfaria o que a sessão já mudou, como o fim do primeiro acesso depois de trocar a senha
        let guardado: Livre = {};
        try { guardado = JSON.parse(localStorage.getItem('user') || '{}') || {}; } catch (_) {}
        const merged = { ...currentUserProp, ...(guardado.id === currentUserProp.id ? guardado : {}), ...data };
        // só troca o estado quando algo mudou de fato (nome, perfil, abas…): evita refazer a tela toda a cada volta à aba
        setCurrentUser((prev: UsuarioLogado) => JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged as UsuarioLogado);
        // Atualiza localStorage para próximo login não precisar recarregar
        try { localStorage.setItem('user', JSON.stringify(merged)); } catch(_) {}
      });
  };
  useEffect(() => { ultimaLeituraDaSessao.current = Date.now(); lerSessaoDoBanco(); }, [currentUserProp?.id]);

  // 25/11/2026 (plano de endereços e rotas, Fase 1): a tela aberta passa a vir do hook `useNavegacao`, que também escreve o endereço na barra do navegador (F5, Voltar, Avançar e
  // link colado) e confere a permissão de todo atalho. `activeTab` é a tela aberta ('' enquanto o acesso é conferido, ou se o link é de uma tela sem acesso: `bloqueio`).
  // Era `useState('inicio')` (09/11/2026: o sistema abre na tela Início; o Dashboard geral segue no menu).
  const [acessoConferido, setAcessoConferido] = useState(false);   // as permissões já foram relidas do banco? (lerSessaoDoBanco, acima)
  const { tela: activeTab, bloqueio, irParaTela, irParaRegistro } = useNavegacao({
    ids: IDS_DAS_TELAS,
    // 26/11/2026: quem foi copiado numa garantia e não tem a aba SAC abre a tela SAC pelo endereço (o aviso e o link da ficha), e o SacTab mostra a ela só a Garantia; o menu continua sem o SAC para ela
    podeVer: (id: string) => isVisible(id) || (id === 'sac' && semAcessoAoSac(currentUser)),
    telaInicial: () => telaInicialDoUsuario(SIDEBAR_GROUPS, isVisible),
    acessoConferido,
    avisar: (texto: string) => alert(texto),
    chavePermissoes: [currentUser?.id, currentUser?.perfil, JSON.stringify(currentUser?.abas_permitidas || null), JSON.stringify(currentUser?.permissoes_rh || null)].join('|'),
  });
  // Título da aba do navegador por tela (25/11/2026): antes era sempre "ACN - Sinal Verde Flow", e a lista do botão Voltar (um passo por tela) ficaria toda igual.
  // O primeiro efeito guarda o título original ANTES de o segundo mexer (a ordem dos efeitos importa) e o devolve quando o sistema fecha (sair).
  useEffect(() => { const original = document.title; return () => { document.title = original; }; }, []);
  useEffect(() => {
    document.title = (bloqueio ? (bloqueio.tipo === 'conferindo' ? 'Conferindo o acesso' : 'Sem acesso') : (ROTULO_DAS_TELAS[activeTab] || 'Início')) + ' · ACN';
  }, [activeTab, bloqueio?.tipo]);
  // 26/11/2026 (plano de endereços e rotas, Fase 3): saíram o `pendingOpenLicitId` e o `pendingOpenCrmId` (o card e a licitação a abrir quando a tela montasse e a lista carregasse).
  // O registro agora abre pelo ENDEREÇO (`irParaRegistro`) e a própria tela o lê pelo código, sem esperar a lista.

  // ── Busca Global ──────────────────────────────────────────────────────────
  const [globalBusca, setGlobalBusca]           = useState('');
  const [globalResultados, setGlobalResultados] = useState<Livre[]>([]);
  const [globalBuscando, setGlobalBuscando]     = useState(false);
  const [showGlobalRes, setShowGlobalRes]       = useState(false);
  const globalDebounce = useRef<ReturnType<typeof setTimeout>>(null!);
  const globalBarRef   = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(() => localStorage.getItem('acn-dark') === '1');
  const [sidebarOpen, setSidebarOpen]   = useState(false);
  // Celular: busca abre numa faixa abaixo do cabeçalho; nome/senha/sair num menu (ver responsivo.css)
  const [buscaMobile, setBuscaMobile]   = useState(false);
  const [menuUsuario, setMenuUsuario]   = useState(false);
  const [sectionsCollapsed, setSectionsCollapsed] = useState<Set<string>>(new Set());
  // Pendências de análise técnica por setor — contador no menu das abas que
  // têm o quadro de análises (Engenharia, Produção). Tempo real + a cada 60s.
  // L4 do plano de layout (19/11/2026): a coluna "Ações" das tabelas largas fica presa à direita (ver ColunaAcoesFixa.ts)
  useEffect(() => ligarColunaDeAcoesFixa(), []);
  const [analisesPorSetor, setAnalisesPorSetor] = useState<Record<string, number>>({});
  useEffect(() => {
    const atualizar = () => contarAnalisesPendentesPorSetor().then(setAnalisesPorSetor).catch(() => {});
    atualizar();
    const iv = intervaloVisivel(atualizar, 180000); // 12/11/2026: era 60 s; o tempo real já atualiza na hora
    const ch = supabase.channel('menu-analises-pendentes')
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_setores' }, atualizar)
      .on('postgres_changes', { event:'*', schema:'public', table:'analise_solicitacoes' }, atualizar)
      .subscribe();
    return () => { clearInterval(iv); supabase.removeChannel(ch); };
  }, []);
  // R6 (13/10/2026): quantas compras esperam a decisão de quem aprova (a etapa "Aguardando Aprovação" e as alçadas por valor ou por departamento) — contador "Compras (N)" no menu,
  // só para quem tem a marca de aprovar compra. A marca chega DEPOIS da tela abrir (a sessão é atualizada do banco), por isso o efeito depende dela. Falha na leitura não zera o contador.
  const [comprasEsperando, setComprasEsperando] = useState(0);
  const aprovaCompra = podeAprovarCompra(currentUser);
  useEffect(() => {
    if (!aprovaCompra) { setComprasEsperando(0); return; }
    const atualizar = () => contarEsperandoAprovacao().then(n => { if (n != null) setComprasEsperando(n); }).catch(() => {});
    atualizar();
    const iv = intervaloVisivel(atualizar, 180000); // 12/11/2026: era 60 s
    // 26/11/2026 (alívio de CPU do Supabase, F0.4 do plano de migração): saiu a assinatura de tempo real desta tabela, que não está na publicação do banco (o aviso nunca chegava; só ocupava o tempo real). O contador segue pela batida de 3 min.
    return () => { clearInterval(iv); };
  }, [aprovaCompra]);
  // 15/12/2026 (PCP 1.5): quantas OPs esperam o PCP, para o número no menu e a linha do Início de quem tem o PCP. Leitura leve (poucas colunas, só as etapas em que uma OP
  // espera o PCP) a cada 5 minutos; os feriados são lidos antes da primeira conta, senão o tempo sairia inflado. Falha na leitura não mostra número nenhum (nunca zero).
  const [esperaPcp, setEsperaPcp] = useState<EsperaDoPcp | null>(null);
  const feriadosDoContador = useRef(false);
  const veOPcp = isVisible('pcp');
  useEffect(() => {
    if (!veOPcp) { setEsperaPcp(null); return; }
    let vivo = true;
    const atualizar = async () => {
      if (!feriadosDoContador.current) feriadosDoContador.current = (await carregarFeriadosDoRelogio()).ok;
      const { data, error } = await bancoPcp.from('oples').select(COLUNAS_DA_ESPERA).in('status_geral', [...ETAPAS_DA_ESPERA]);
      if (vivo) setEsperaPcp(error ? null : esperaDoPcp((data || []) as unknown as OpEsperando[], new Date()));
    };
    const tentar = () => { atualizar().catch(() => { if (vivo) setEsperaPcp(null); }); };
    tentar();
    const iv = intervaloVisivel(tentar, 300000);
    return () => { vivo = false; clearInterval(iv); };
  }, [veOPcp]);
  const [analiseAlertCount, setAnaliseAlertCount] = useState(0);
  const [showAnalisePanel, setShowAnalisePanel] = useState(false);
  const [mencoesCount, setMencoesCount]         = useState(0);
  const [showMencoesPanel, setShowMencoesPanel] = useState(false);
  const [avisosOpCount, setAvisosOpCount]       = useState(0);
  const [avisosCalCount, setAvisosCalCount]     = useState(0);   // 17/11/2026: datas do calendário a cuidar (saíram de Menções e vão para o painel Avisos)
  const [showAvisosOp, setShowAvisosOp]         = useState(false);
  // Compras (e Almoxarifado, nas entregas atrasadas): o botão Avisos mostra os alertas de compras
  const usaAlertasCompras = ['Compras', 'Almoxarifado'].includes(currentUser?.perfil);
  const [alertasCompras, setAlertasCompras]     = useState<Livre[]>([]);
  const [showAlertasCompras, setShowAlertasCompras] = useState(false);

  // Ctrl+K (ou ⌘K) leva direto para a busca geral
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        const campo = globalBarRef.current?.querySelector('input');
        if (campo) { setBuscaMobile(true); setTimeout(() => campo.focus(), 30); }
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // Esc fecha o menu em gaveta (Etapa 14a)
  useEffect(() => {
    if (!sidebarOpen) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [sidebarOpen]);

  // Fecha dropdown de busca ao clicar fora
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (globalBarRef.current && !globalBarRef.current.contains(e.target as Node)) {
        setShowGlobalRes(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Badge de análises — para todos; conta só o que é do(s) setor(es) da pessoa
  useEffect(() => {
    if (!currentUser?.id) return;
    const fetchAnalise = async () => {
      try { setAnaliseAlertCount(await contarAnalisesDoUsuario(currentUser)); } catch(_) {}
    };
    fetchAnalise();
    const iv = intervaloVisivel(fetchAnalise, 180000); // 12/11/2026: era 60 s
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, currentUser?.perfil, currentUser?.recebe_alerta_analise]);

  // Badge de menções — contagem de menções PENDENTES (não resolvidas, não só
  // não lidas — "lida" só significa "vista", "resolvida" é o que de fato tira
  // a pendência da frente do usuário).
  useEffect(() => {
    if (!currentUser?.id) return;
    const fetchMencoes = async () => {
      try {
        // 26/11/2026 (lentidão): só pelo ID da pessoa, o mesmo critério do MencoesInboxPanel (badge e painel têm de bater). Antes havia também `mencionado_nome ilike %nome%`, que não usa índice
        // (esta contagem rodava 6.800 vezes numa manhã, ~125 ms cada) e ainda errava: quem se chama "ISA" via as menções de ISABELLA. Hoje toda menção tem o ID e o resultado por ID é igual
        // ao antigo para as outras 31 pessoas (conferido no banco).
        const uid  = String(currentUser.id || '');
        const { count } = await supabase
          .from('mencoes')
          .select('id', { count: 'exact', head: true })
          .eq('mencionado_id', uid)
          .neq('contexto', 'op_adaptacao')   // avisos de OP têm botão próprio
          .neq('contexto', 'calendario')     // 17/11/2026: as datas do calendário também são do botão Avisos; Menções é só de menções
          .eq('resolvida', false);
        setMencoesCount(count || 0);
        const [nOp, nCal] = await Promise.all([contarAvisosOp(currentUser), contarAvisosCalendario(currentUser)]);
        setAvisosOpCount(nOp);
        setAvisosCalCount(nCal);
      } catch { /* mencoes table may not exist yet */ }
    };
    fetchMencoes();
    const iv = intervaloVisivel(fetchMencoes, 90000); // 12/11/2026: era 30 s (selo de Menções; 3 consultas por batida)
    return () => clearInterval(iv);
  }, [currentUser?.id]);

  // Alertas de Compras: parados (48h/24h úteis) e entregas atrasadas
  const recarregarAlertasCompras = React.useCallback(async () => {
    if (!usaAlertasCompras) return;
    try {
      const todos = await carregarAlertasCompras();
      setAlertasCompras(alertasDoUsuario(todos, currentUser));
      dispararMencoesEntrega(todos, currentUser);
    } catch (e) { console.warn('Falha ao carregar alertas de compras:', e); }
  }, [usaAlertasCompras, currentUser?.email, currentUser?.perfil]);
  useEffect(() => {
    if (!usaAlertasCompras) return;
    recarregarAlertasCompras();
    const iv = intervaloVisivel(recarregarAlertasCompras, 120000);
    const foco = () => recarregarAlertasCompras();
    window.addEventListener('focus', foco);
    return () => { clearInterval(iv); window.removeEventListener('focus', foco); };
  }, [recarregarAlertasCompras]);

  // ── Collapse global: clique em qualquer .sec-hdr colapsa/expande o .sec-card pai ──
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const hdr = (e.target as HTMLElement).closest('.sec-hdr');
      if (!hdr) return;
      // Não colapsa se o clique foi em botão ou input dentro do header
      if ((e.target as HTMLElement).closest('button,input,select,a')) return;
      const card = hdr.closest('.sec-card');
      if (card) card.classList.toggle('sec-collapsed');
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, []);

  // Navegação cross-tab vinda do CRM
  useEffect(() => {
    const handler = () => { irParaTela('sac'); };   // 25/11/2026: confere a permissão (irParaTela)
    window.addEventListener('crm:navegar-sac', handler);
    return () => window.removeEventListener('crm:navegar-sac', handler);
  }, []);

  // Navegação cross-tab genérica (22/10/2026, ligação Garantia ↔ Desenvolvimento): `acn:ir-para-aba` com { aba, depois? }. Só troca de aba se a pessoa tem a aba liberada (a mesma regra do menu);
  // `depois` é o evento que a aba de destino recebe assim que abre (as abas montam depois do clique, então ele sai com um pequeno atraso, como na busca global).
  useEffect(() => {
    const handler = (e: Livre) => {
      const aba = e?.detail?.aba;
      if (!aba) return;
      if (!irParaTela(aba)) return;   // 25/11/2026: irParaTela confere a permissão e avisa quando a pessoa não tem a aba
      const depois = e?.detail?.depois;
      if (depois?.nome) setTimeout(() => window.dispatchEvent(new CustomEvent(depois.nome, { detail: depois.detalhe })), 400);
    };
    window.addEventListener('acn:ir-para-aba', handler);
    return () => window.removeEventListener('acn:ir-para-aba', handler);
  }, []);

  // Navegação cross-tab: Telecom, Análises, Menções e avisos → card do CRM ou licitação específicos.
  // 26/11/2026 (Fase 3 do plano de endereços): o registro abre pelo endereço (`#/crm/card/<código>`, `#/licitacoes/licitacao/<código>`), num passo só e conferindo a permissão da tela;
  // quem lê o endereço e abre a janela é a própria tela. O card do CRM abre na aba "Análise", como sempre abriu por aqui (a dica é de uso único).
  useEffect(() => {
    const handler = (e: Livre) => {
      const { origem, origemId } = e.detail || {};
      if (!origemId) return;
      if (origem === 'crm') {
        // Processos novos ficam em crm_oportunidades (funil = 'licitacao' ou 'venda_direta')
        irParaRegistro('crm', 'card', String(origemId), { dica: 'analise' });
      } else if (origem === 'licitacao') {
        // Compatibilidade com processos antigos na tabela licitacoes
        irParaRegistro('licitacoes', 'licitacao', String(origemId));
      }
    };
    window.addEventListener('analise:abrir-origem', handler);
    return () => window.removeEventListener('analise:abrir-origem', handler);
  }, []);

  // Troca de aba genérica disparada por VinculoPicker.tsx's abrirVinculo() —
  // usado pelo vínculo opcional (OP/OS/PV/Compra/OFI) das Demandas Avulsas.
  // Só troca a aba; quem escuta 'acn:abrir-registro' na aba de destino (já
  // roteada aqui embaixo) cuida de abrir o registro específico.
  useEffect(() => {
    const handler = (e: Livre) => {
      const { aba } = e.detail || {};
      if (aba) irParaTela(aba);   // 25/11/2026: confere a permissão (antes trocava sem conferir)
    };
    window.addEventListener('acn:trocar-aba', handler);
    return () => window.removeEventListener('acn:trocar-aba', handler);
  }, []);

  // Trocar senha
  const [modalSenha, setModalSenha] = useState(!!currentUser?.primeiro_acesso);
  const [senhaForm, setSenhaForm]   = useState({ atual:'', nova:'', confirmar:'' });
  const [senhaMsg, setSenhaMsg]     = useState('');
  const [senhaLoading, setSenhaLoading] = useState(false);

  const salvarSenha = async () => {
    // 12e76 (24/11/2026), achado 7.x: sem esta trava o Enter (ou o botão) durante o "Salvando" e nos 1,5 s da mensagem de sucesso mandava a troca de novo;
    // o segundo envio levava a senha atual já trocada e a tela passava de "Senha alterada" para "Senha atual incorreta".
    if (senhaLoading || senhaMsg.startsWith('ok:')) return;
    setSenhaMsg('');
    if (!senhaForm.nova || senhaForm.nova.length < 4) { setSenhaMsg('error:Mínimo 4 caracteres.'); return; }
    if (senhaForm.nova !== senhaForm.confirmar) { setSenhaMsg('error:As senhas não coincidem.'); return; }
    setSenhaLoading(true);
    try {
      // Etapa 16c (10/10/2026): a senha atual e a nova são conferidas e gravadas NO SERVIDOR (função `auth_trocar_senha`), que guarda só o resumo.
      // Antes a tela lia a senha em texto puro do banco para comparar e gravava a nova em texto puro. O primeiro acesso, que dispensava a senha atual,
      // agora também pede (a senha com que a pessoa acabou de entrar, a temporária ou a que o Admin deu): sem sessão no servidor, não há como saber
      // que quem pede a troca é a própria pessoa, e dispensar a senha deixaria qualquer um trocar a senha de quem está em primeiro acesso.
      const { data: resp, error } = await supabase.rpc('auth_trocar_senha', { p_usuario_id: currentUser.id, p_atual: senhaForm.atual, p_nova: senhaForm.nova });
      if (error) throw error;
      if (!resp?.ok) {
        setSenhaMsg(resp?.erro === 'senha_curta' ? 'error:Mínimo 4 caracteres.' : 'error:Senha atual incorreta.');
        setSenhaLoading(false); return;
      }
      // Atualiza localStorage
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...stored, primeiro_acesso: false }));
      setSenhaMsg('ok:Senha alterada com sucesso!');
      setTimeout(() => { setModalSenha(false); setSenhaForm({ atual:'', nova:'', confirmar:'' }); setSenhaMsg(''); }, 1500);
    } catch (e: unknown) {
      setSenhaMsg('error:Não foi possível trocar a senha. ' + explicarErroDoBanco(e));
    } finally {
      setSenhaLoading(false);
    }
  };

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('acn-dark', dark ? '1' : '0');
  }, [dark]);

  const [realizados, setRealizados] = useState<Record<string, number | null>>({});
  // Pedido do usuário em 07/10/2026: o Telecom não aparecia no dashboard. Ele não tem tempo de execução como os outros setores (não recebe demanda de fabricação: recebe pedidos de análise técnica
  // das licitações e dos cards do CRM), então aqui vai CONTAGEM em vez de tempo, como o usuário escolheu: pendentes, com a disputa já vencida, com disputa nos próximos 7 dias e concluídas em 30 dias.
  const [telecom, setTelecom] = useState<{ pendentes: number; vencidas: number; proximas: number; concluidas30: number } | null>(null);
  const [erroTelecom, setErroTelecom] = useState('');
  const [versaoBomCerta, setVersaoBomCerta] = useState(0);   // 3.5: o botão Atualizar manda o cartão da BOM certa ler de novo
  const buscarTelecom = async () => {
    setErroTelecom('');
    const { data, error } = await supabase.from('analise_setores')
      .select('id, status, analisado_em, analise_solicitacoes(origem, origem_id, status)')
      .eq('setor', 'Telecom').in('status', ['pendente', 'analisado']);
    if (error) { setErroTelecom(error.message); return; }
    const agora = Date.now(), em7 = agora + 7 * 86400000, ha30 = agora - 30 * 86400000;
    const lista = data || [];
    const pend = lista.filter((i) => i.status === 'pendente' && i.analise_solicitacoes?.status === 'em_andamento');
    const concluidas30 = lista.filter((i) => i.status === 'analisado' && i.analisado_em && new Date(i.analisado_em).getTime() >= ha30).length;
    // data de disputa do processo de origem (mesma regra da lista do Telecom, em AnaliseWidget): licitação = data_disputa (com hora); card do CRM = data_sessao (só o dia)
    const idsDe = (o: string) => [...new Set(pend.map((i: Livre) => i.analise_solicitacoes).filter((x: Livre) => x?.origem === o && x?.origem_id).map((x: Livre) => x.origem_id))];
    const lic = idsDe('licitacao'), crm = idsDe('crm');
    const [rl, rc] = await Promise.all([
      lic.length ? supabase.from('licitacoes_basico').select('id,data_disputa').in('id', lic) : Promise.resolve({ data: [], error: null }),
      crm.length ? supabase.from('crm_oportunidades_basico').select('id,data_sessao').in('id', crm) : Promise.resolve({ data: [], error: null }),
    ]);
    if (rl.error || rc.error) { setErroTelecom((rl.error || rc.error)!.message); return; }
    const quando: Record<string, number> = {};
    (rl.data || []).forEach((l: Livre) => { if (l.data_disputa) quando[l.id] = new Date(l.data_disputa).getTime(); });
    (rc.data || []).forEach((c: Livre) => { if (c.data_sessao) quando[c.id] = new Date(String(c.data_sessao).slice(0, 10) + 'T23:59:59').getTime(); });
    let vencidas = 0, proximas = 0;
    pend.forEach((i: Livre) => { const q = quando[i.analise_solicitacoes?.origem_id]; if (q == null) return; if (q < agora) vencidas++; else if (q <= em7) proximas++; });
    setTelecom({ pendentes: pend.length, vencidas, proximas, concluidas30 });
  };
  // 26/11/2026 (lentidão): as médias e o resumo do Telecom só aparecem na tela Dashboard, mas eram lidos em TODA abertura do sistema, para todo mundo (as médias custavam ~190 ms de banco
  // cada vez: 2.884 chamadas numa manhã). Agora saem na primeira vez que a pessoa entra no Dashboard e de novo a cada volta a ele (o botão Atualizar continua valendo).
  const noDashboard = activeTab === 'dashboard';
  useEffect(() => { if (noDashboard) buscarTelecom(); }, [noDashboard]);
  const chartRef  = useRef<Livre>(null);   // 26/11/2026 (lentidão): a biblioteca de gráficos (~500 KB) só é baixada quando o Dashboard abre, não no pacote de abertura
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => { if (noDashboard) buscarRealizados(); }, [noDashboard]);

  const buscarRealizados = async () => {
    try {
      // Métricas baseadas em oples (fluxo OPL)
      const METRICAS_OPL = ['engenharia','producao','logistica','fiscal'];
      const camposOpl = METRICAS_CONFIG
        .filter(m => METRICAS_OPL.includes(m.key))
        .map(m => m.campo).join(', ');

      // Métricas baseadas em demandas_setoriais (setores de apoio)
      const SETOR_MAP: Record<string, string> = {
        chicotes:     'Chicotes',
        serralheria:  'Serralheria',
        laboratorio:  'Laboratorio',
        compras:      'Compras',
      };

      // o Almoxarifado não vem das demandas: é o tempo do kit, mediana dos últimos 30 dias (AlmoxFila.ts), o mesmo número do painel da tela dele
      const [oplsRes, demandasRes, kitsRes, pcp] = await Promise.all([
        lerTudo(() => supabase.from('oples').select(camposOpl).order('id')),
        lerTudo(() => supabase.from('demandas_setoriais')
          .select('setor_destino, tempo_execucao_horas')
          .eq('status', 'Concluido')
          .gt('tempo_execucao_horas', 0).order('id')),
        supabase.from('oples').select('tempo_almoxarifado_horas').gte('data_recebimento_almox', desdeDoIndicadorDoAlmox()).not('tempo_almoxarifado_horas', 'is', null).limit(1000),
        lerIndicadorDoPcp().catch(() => null),
      ]);

      const medias: Record<string, number | null> = {};
      medias.almoxarifado = medianaDosKits(kitsRes.data || []).mediana;
      for (const trecho of TRECHOS_DO_PCP) medias[trecho.chave] = pcp ? pcp[trecho.chave].mediana : null;

      // Calcula médias OPL
      if (oplsRes.data && oplsRes.data.length > 0) {
        METRICAS_CONFIG.filter(m => METRICAS_OPL.includes(m.key)).forEach(m => {
          const vals = (oplsRes.data as unknown as Record<string, number | null>[]).map(r => r[m.campo]).filter((v): v is number => v != null && v > 0);
          medias[m.key] = vals.length > 0 ? vals.reduce((a: number, b: number) => a + b, 0) / vals.length : null;
        });
      }

      // Calcula médias por setor (demandas_setoriais)
      const demandasData = demandasRes.data || [];
      Object.entries(SETOR_MAP).forEach(([key, setorNome]) => {
        const vals = demandasData
          .filter((d) => d.setor_destino === setorNome)
          .map((d) => Number(d.tempo_execucao_horas))
          .filter(v => v > 0);
        medias[key] = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
      });

      setRealizados(medias);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (activeTab !== 'dashboard' || !canvasRef.current) return;
    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    let cancelado = false;
    import('chart.js/auto').then(({ default: Chart }) => {
    if (cancelado || !canvasRef.current) return;
    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: METRICAS_CONFIG.map(m => m.nome),
        datasets: [
          { label: 'Meta',       data: METRICAS_CONFIG.map(m => m.meta),                       borderColor:'#1b7f43', borderDash:[5,5], fill:false, type:'line', pointRadius:0, tension:0 },
          { label: 'Tolerância', data: METRICAS_CONFIG.map(m => m.tol),                        borderColor:'#9a5708', borderDash:[5,5], fill:false, type:'line', pointRadius:0, tension:0 },
          { label: 'Realizado',  data: METRICAS_CONFIG.map(m => realizados[m.key] ?? 0),       backgroundColor:'#0e7068', borderColor:'#0a5c55', borderWidth:0, borderRadius:4, maxBarThickness:36 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top', align: 'end', labels: { font: { size: 12, family: "'IBM Plex Sans', sans-serif" }, boxWidth: 12, color: '#6b7886' } } },
        scales:  {
          x: { grid: { display: false }, ticks: { font: { size: 11, family: "'IBM Plex Sans', sans-serif" }, color: '#6b7886' } },
          y: { beginAtZero: true, grid: { color: '#edf1f4' }, border: { display: false },
               ticks: { font: { size: 11, family: "'IBM Plex Sans', sans-serif" }, color: '#6b7886' },
               title: { display: true, text: 'Horas', font: { size: 12, family: "'IBM Plex Sans', sans-serif" }, color: '#6b7886' } },
        },
      },
    });
    }).catch((e) => { if (!tratarFalhaDeArquivoNovo(e)) console.error('Falha ao abrir o gráfico:', e); });
    return () => { cancelado = true; if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [activeTab, realizados]);

  const getStatus = (real: number | null, meta: number, tol: number) => {
    if (real == null) return { label: 'Sem dados', cls: 'st-sem-dados' };
    if (real <= meta)  return { label: 'NO PRAZO',  cls: 'st-ok' };
    if (real <= tol)   return { label: 'ATENCAO',   cls: 'st-warn' };
    return { label: 'CRITICO', cls: 'st-crit' };
  };

  // função e não const: o hook useNavegacao, bem acima, já a usa na primeira leitura da tela (25/11/2026)
  function isVisible(id: string) {
    if (id === 'comissoes_tecnicos') {
      // Acesso restrito: só aparece pra quem NÃO tem a aba "RH" inteira (que
      // já mostra Comissões dentro, inclusive Admin) mas tem essa permissão
      // específica — checado ANTES do bypass geral de Admin, de propósito.
      const abas = currentUser?.abas_permitidas;
      const temAbaCompleta = currentUser?.perfil === 'Admin'
        || (Array.isArray(abas) && abas.length > 0 ? abas.includes('rh') : true);
      if (temAbaCompleta) return false;
      return Array.isArray(currentUser?.permissoes_rh) && currentUser.permissoes_rh.includes('comissoes_tecnicos');
    }
    if (currentUser?.perfil === 'Admin') return true;
    if (id === 'dashboard') return true;
    // Início (09/11/2026) é a tela de abertura de todos: só traz comunicados e atalhos, e cada atalho já confere a aba de destino
    if (id === 'inicio') return true;
    // Painel de TV e so leitura e serve a producao inteira (gerente e tecnicos),
    // entao fica visivel a todos, independente das abas liberadas.
    if (id === 'painel_tv') return true;
    // "Minhas solicitações" (pedido do usuário em 05/10/2026) é de todos: cada pessoa vê só o que ela mesma pediu, então não depende das abas liberadas.
    if (id === 'minhas_solicitacoes') return true;
    // Manuais (30/10/2026): o manual só explica a tela, não traz dado de ninguém; é de todos, como "Minhas solicitações".
    if (id === 'manuais') return true;
    // Calendário (pedido do usuário em 12/11/2026): é de todos, também de usuário novo, sem depender de marcar a aba no Admin.
    // As tabelas que ele lê (agenda e tarefas do Financeiro) passaram a valer para quem entrou, senão o calendário abriria vazio.
    if (id === 'calendario') return true;
    // Ponto (19/11/2026): é de todos, porque cada pessoa vê o próprio; quem vê a equipe é decidido pelo banco (RH, Admin e gerentes), não pela aba marcada no Admin.
    if (id === 'ponto') return true;
    // Serviços de terceiros (22/11/2026): na T1 só quem cadastra prestadores via o item; desde a T2 é de todos (todos pedem e todos veem todos os serviços; quem pode mexer em cada um é regra do módulo,
    // conferida de novo pelo banco: TerceirosFluxo.ts). Cadastrar prestador e tipo continua restrito dentro das abas (podeGerirPrestadoresDeTerceiros, podeEditarTiposDeTerceiros).
    if (id === 'terceiros') return true;
    // Viagens (09/12/2026): quem faz orçamento no Comercial, CRM ou Licitações abre a tela só com o Simulador, mesmo sem a aba Viagens (a tela esconde o resto: ViagensTab.tsx)
    if (id === 'viagens' && soSimuladorDeViagens(currentUser)) return true;
    const abas = currentUser?.abas_permitidas;
    if (!abas || !Array.isArray(abas) || abas.length === 0) return true;
    return abas.includes(id);
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'inicio': {
        // os números do cartão "Para você hoje" são os mesmos dos botões do cabeçalho (menções, avisos, análises); "avisos" repete a conta do botão Avisos
        const qtdAvisos = (currentUser?.perfil === 'Compras' ? alertasCompras.length : avisosOpCount + (usaAlertasCompras ? alertasCompras.length : 0)) + avisosCalCount;
        return <InicioTab currentUser={currentUser} podeAbrir={isVisible} irPara={(id: string) => { irParaTela(id); }}
          contagens={{ mencoes: mencoesCount, analises: analiseAlertCount, avisos: qtdAvisos, comprasEsperando: aprovaCompra ? comprasEsperando : null, pcp: esperaPcp ? esperaPcp.esperando : null, pcpTexto: esperaPcp ? textoDaEspera(esperaPcp) : '' }}
          abrir={{ mencoes: () => setShowMencoesPanel(true), analises: () => setShowAnalisePanel(true), avisos: () => (usaAlertasCompras ? setShowAlertasCompras(true) : setShowAvisosOp(true)) }}
          abasParaLink={SIDEBAR_GROUPS.flatMap(g => g.items).filter(i => i.id !== 'inicio' && isVisible(i.id))} />;
      }
      case 'calendario':   return <CalendarioTab currentUser={currentUser} />;
      case 'ponto':        return <PontoTab currentUser={currentUser} />;
      case 'terceiros':    return <TerceirosTab currentUser={currentUser} />;
      case 'engenharia':   return <EngenhariaTab currentUser={currentUser} />;
      case 'telecom':      return <TelecomTab currentUser={currentUser} />;
      case 'ajustes':      return <AjustesProjetoTab currentUser={currentUser} />;
      case 'minhas_solicitacoes': return <MinhasSolicitacoesTab currentUser={currentUser} />;
      case 'manuais':      return <ManuaisTab currentUser={currentUser} />;
      case 'pcp':          return <PCPTab currentUser={currentUser} />;
      case 'serralheria':  return <SetorDemandaTab currentUser={currentUser} setor="Serralheria" cor="#ea580c" telaEndereco="serralheria" />;
      case 'chicotes':     return <SetorDemandaTab currentUser={currentUser} setor="Chicotes" cor="#7c3aed" telaEndereco="chicotes" />;
      case 'laboratorio':  return <SetorDemandaTab currentUser={currentUser} setor="Laboratorio" cor="#0891b2" telaEndereco="laboratorio" />;
      // Compras: uma tela só, sem abas — relatório, requisições (onde toda
      // demanda de compra cai), análise, Compras—Demandas e histórico.
      case 'compras':         return <SetorDemandaTab currentUser={currentUser} setor="Compras" cor="#16a34a"
                                       layoutUnico slotRequisicoes={<ComprasTab currentUser={currentUser} />} />;
      case 'financeiro':      return <FinanceiroTab currentUser={currentUser} />;
      case 'cadastro_itens':    return <CadastroItensTab currentUser={currentUser} />;
      case 'cadastro_produtos': return <CadastroProdutosTab currentUser={currentUser} />;
      case 'almoxarifado': return <AlmoxarifadoTab currentUser={currentUser} />;
      case 'producao':     return <ProducaoTab currentUser={currentUser} />;
      case 'painel_tv':    return <PainelProducaoTV />;
      case 'logistica':    return <LogisticaTab currentUser={currentUser} />;
      case 'vistorias':    return <VistoriasPatio currentUser={currentUser} />;
      case 'marketing':    return <MarketingTab currentUser={currentUser} />;
      case 'sac':          return <SacTab currentUser={currentUser} />;
      case 'nfc':          return <VeiculosNfcTab currentUser={currentUser} />;
      case 'clientes':     return <ClientesTab currentUser={currentUser} />;
      case 'crm':          return <CrmTab currentUser={currentUser} />;
      case 'cotacoes':     return <CotacoesTab currentUser={currentUser} onAbrirCrmCard={(id: unknown) => { irParaRegistro('crm', 'card', String(id), { dica: 'analise' }); }} />;
      case 'licitacoes':   return <LicitacoesTab currentUser={currentUser} />;
      case 'rh':           return <RHTab currentUser={currentUser} />;
      case 'comissoes_tecnicos': return <ComissoesTecnicosStandalone currentUser={currentUser} />;
      case 'fiscal':       return <FiscalTab currentUser={currentUser} />;
      case 'relatorios':      return <RelatoriosTab currentUser={currentUser} />;
      case 'formacao_precos': return <FormacaoPrecosTab currentUser={currentUser} />;
      case 'viagens':         return <ViagensTab currentUser={currentUser} />;
      case 'admin':           return <AdminTab />;
      default: return null;
    }
  };

  // ── Helpers busca global ──────────────────────────────────────────────────
  const hilite = (text: string, termo: string) => {
    if (!text || !termo) return text || '—';
    const s = String(text);
    // normalizarBusca preserva o tamanho/posição da string original pra
    // caracteres acentuados comuns do português (confirmado: NFD decompõe 1
    // caractere acentuado em base+marca, e a marca removida é exatamente o
    // que o NFD acrescentou) — então o índice encontrado no texto
    // normalizado aponta certo pro texto original, com acento e tudo.
    // Cada palavra digitada é marcada onde aparecer, na ordem que estiver.
    const alvo = normalizarBusca(s);
    const faixas: number[][] = [];
    palavrasDaBusca(termo).forEach(palavra => {
      for (let i = alvo.indexOf(palavra); i !== -1; i = alvo.indexOf(palavra, i + palavra.length)) {
        faixas.push([i, i + palavra.length]);
      }
    });
    if (!faixas.length) return s;
    faixas.sort((a, b) => a[0] - b[0]);
    const partes: React.ReactNode[] = [];
    let cursor = 0;
    faixas.forEach(([ini, fim], i) => {
      if (fim <= cursor) return;
      const de = Math.max(ini, cursor);
      if (de > cursor) partes.push(s.slice(cursor, de));
      partes.push(<mark key={i} className="acn-busca-marca">{s.slice(de, fim)}</mark>);
      cursor = fim;
    });
    partes.push(s.slice(cursor));
    return <>{partes}</>;
  };

  const getContexto = (r: Livre, termo: string): { campo: string; valor: string } | null => {
    const chk = (v: string) => !!v && combinaBusca(v, termo);
    if (r._tipo === 'crm') {
      if (chk(r.opl_ligada))    return { campo: 'OP ligada', valor: r.opl_ligada };
      if (chk(r.numero_pv))     return { campo: 'PV', valor: r.numero_pv };
      if (chk(r.numero_edital)) return { campo: 'Edital', valor: r.numero_edital };
      if (chk(r.orgao))         return { campo: 'Órgão',  valor: r.orgao };
      if (chk(r.responsavel_nome)) return { campo: 'Responsável', valor: r.responsavel_nome };
    } else if (r._tipo === 'opl') {
      if (chk(r.cliente_nome)) return { campo: 'Cliente', valor: r.cliente_nome };
      if (chk(r.veiculo))      return { campo: 'Veículo', valor: r.veiculo };
      if (chk(r.modelo))       return { campo: 'Modelo',  valor: r.modelo };
    } else if (r._tipo === 'os') {
      if (chk(r.cliente_nome))     return { campo: 'Cliente',     valor: r.cliente_nome };
      if (chk(r.veiculo_modelo))   return { campo: 'Veículo',     valor: r.veiculo_modelo };
      if (chk(r.equipamento_nome)) return { campo: 'Equipamento', valor: r.equipamento_nome };
    } else if (r._tipo === 'licitacao') {
      if (chk(r.orgao))  return { campo: 'Órgão',  valor: r.orgao };
      if (chk(r.numero)) return { campo: 'Número', valor: r.numero };
    } else if (r._tipo === 'item') {
      if (chk(r.codigo))    return { campo: 'Código',     valor: r.codigo };
      if (chk(r.marca))     return { campo: 'Marca',      valor: r.marca };
      if (chk(r.fornecedor))return { campo: 'Fornecedor', valor: r.fornecedor };
    } else if (r._tipo === 'produto') {
      if (chk(r.codigo))    return { campo: 'Código',    valor: r.codigo };
      if (chk(r.categoria)) return { campo: 'Categoria', valor: r.categoria };
    } else if (r._tipo === 'engenharia') {
      if (chk(r.numero_opl))   return { campo: 'OP',      valor: r.numero_opl };
      if (chk(r.cliente_nome)) return { campo: 'Cliente',  valor: r.cliente_nome };
      if (chk(r.descricao))    return { campo: 'Descrição', valor: r.descricao };
    }
    return null;
  };

  const COLUNAS_DO_CARD_NA_BUSCA = 'id,titulo,numero_edital,orgao,responsavel_nome,funil,numero_pv';
  const buscarGlobal = async (termo: string) => {
    if (!termo.trim() || termo.length < 2) { setGlobalResultados([]); setGlobalBuscando(false); return; }
    setGlobalBuscando(true);
    // Busca pelas colunas *_norm (geradas no banco via normalizar_busca —
    // lower+unaccent) em vez das colunas cruas — ignora acento/maiúscula.
    // O termo digitado também precisa ir normalizado, senão "É"/"e" nunca
    // bateriam com o que foi salvo em minúsculo sem acento na coluna gerada.
    const [r1, r2, r3, r4, r5, r6, r7] = await Promise.all([
      buscarPorPalavras(supabase.from('crm_oportunidades_basico')
        .select(COLUNAS_DO_CARD_NA_BUSCA),
        ['titulo_norm', 'numero_edital_norm', 'orgao_norm', 'responsavel_nome_norm', 'numero_pv'], termo).limit(6),
      buscarPorPalavras(supabase.from('oples')
        .select('id,opl,cliente_nome,modelo,veiculo,status_geral,tipo_projeto,crm_oportunidade_id'),
        ['opl_norm', 'cliente_nome_norm', 'modelo_norm', 'veiculo_norm'], termo).limit(6),
      // colunas certas dessa tabela são veiculo_modelo/equipamento_nome (não
      // veiculo/modelo, que não existem aqui — corrigido de brinde)
      buscarPorPalavras(supabase.from('sac_ordens_servico')
        .select('id,numero_os,cliente_nome,veiculo_modelo,equipamento_nome,status'),
        ['numero_os_norm', 'cliente_nome_norm', 'veiculo_modelo_norm', 'equipamento_nome_norm'], termo).limit(6),
      buscarPorPalavras(supabase.from('licitacoes_basico')
        .select('id,numero,nome_projeto,orgao,status'),
        ['numero_norm', 'nome_projeto_norm', 'orgao_norm'], termo).limit(6),
      buscarPorPalavras(supabase.from('cadastro_itens')
        .select('id,codigo,nome,marca,fornecedor'),
        ['nome_norm', 'codigo_norm', 'marca_norm'], termo).limit(6),
      buscarPorPalavras(supabase.from('cadastro_produtos')
        .select('id,codigo,nome,categoria'),
        ['nome_norm', 'codigo_norm'], termo).limit(6),
      buscarPorPalavras(supabase.from('engenharia_desenvolvimento')
        .select('id,titulo,numero_opl,cliente_nome,descricao'),
        ['titulo_norm', 'numero_opl_norm', 'cliente_nome_norm', 'descricao_norm'], termo).limit(6),
    ]);
    // 08/12/2026 (relato do PV 1838): o número procurado pode ser o da OP — o card ligado a ela aparece também, mesmo sem o PV no card
    const opDoCard = new Map<string, string>();
    for (const o of (r2.data||[]) as Livre[]) {
      if (o.crm_oportunidade_id && combinaBusca([o.opl], termo) && !opDoCard.has(o.crm_oportunidade_id)) opDoCard.set(o.crm_oportunidade_id, o.opl);
    }
    const jaAchados = new Set(((r1.data||[]) as Livre[]).map(c => c.id));
    const faltam = [...opDoCard.keys()].filter(id => !jaAchados.has(id));
    const ligados = faltam.length ? (await supabase.from('crm_oportunidades_basico').select(COLUNAS_DO_CARD_NA_BUSCA).in('id', faltam)).data : [];
    const res = [
      ...[...(ligados||[]), ...(r1.data||[])].map((r: Livre) => ({ _tipo:'crm', ...r, opl_ligada: opDoCard.get(r.id) })),
      ...(r2.data||[]).map((r: Livre) => ({ _tipo:'opl', ...r })),
      ...(r3.data||[]).map((r: Livre) => ({ _tipo:'os',  ...r })),
      ...(r4.data||[]).map((r: Livre) => ({ _tipo:'licitacao', ...r })),
      ...(r5.data||[]).map((r: Livre) => ({ _tipo:'item',       ...r })),
      ...(r6.data||[]).map((r: Livre) => ({ _tipo:'produto',    ...r })),
      ...(r7.data||[]).map((r: Livre) => ({ _tipo:'engenharia', ...r })),
    ];
    setGlobalResultados(res);
    setGlobalBuscando(false);
    setShowGlobalRes(true);
  };

  const onGlobalInput = (v: string) => {
    setGlobalBusca(v);
    clearTimeout(globalDebounce.current);
    if (!v.trim()) { setGlobalResultados([]); setShowGlobalRes(false); return; }
    globalDebounce.current = setTimeout(() => buscarGlobal(v), 320);
  };

  const abrirResultado = async (r: Livre) => {
    const termoBusca = globalBusca;
    setShowGlobalRes(false);
    setBuscaMobile(false);
    setGlobalBusca('');
    setGlobalResultados([]);
    if (r._tipo === 'crm') {
      irParaRegistro('crm', 'card', String(r.id), { dica: 'analise' });   // 26/11/2026: pelo endereço; a aba "Análise" é a de sempre desta busca
    } else if (r._tipo === 'opl') {
      // 25/11/2026 (plano de endereços e rotas, Fase 2): a OP abre pelo endereço (`#/op/<número>`, um passo no histórico); o `OpDoEndereco` lê a OP e monta a janela
      abrirOpPeloEndereco(r.opl || r.id);
    } else if (r._tipo === 'os') {
      // 26/11/2026 (Fase 3): a OS abre pelo endereço (`#/sac/os/<código>`). Antes a busca trocava de aba e mandava o evento `os:abrir-global` 0,4 s depois, que NENHUMA tela escutava: o clique
      // levava ao SAC e não abria a OS (achado ao mapear a fase). Sai a espera de 0,4 s.
      irParaRegistro('sac', 'os', String(r.id));
    } else if (r._tipo === 'licitacao') {
      irParaRegistro('licitacoes', 'licitacao', String(r.id));
    } else if (r._tipo === 'item') {
      irParaTela('cadastro_itens');
    } else if (r._tipo === 'produto') {
      irParaTela('cadastro_produtos');
    } else if (r._tipo === 'engenharia') {
      // 26/11/2026 (Fase 6): a demanda do Desenvolvimento abre pelo endereço (`#/engenharia/projeto/<código>`), numa janela por cima da lista; sai a espera de 0,4 s e o termo digitado na busca da aba
      irParaRegistro('engenharia', 'projeto', String(r.id));
    }
  };

  const TIPO_META: Record<string, { icon: string; cor: string; label: string }> = {
    crm:        { icon:'🤝', cor:'#7c3aed', label:'Processo CRM' },
    opl:        { icon:'🏭', cor:'#0891b2', label:'OP' },
    os:         { icon:'🔧', cor:'#0f766e', label:'OS' },
    licitacao:  { icon:'🏛️', cor:'#1d4ed8', label:'Licitação' },
    item:       { icon:'📦', cor:'#b45309', label:'Item do Catálogo' },
    produto:    { icon:'🏷️', cor:'#be185d', label:'Produto Formado' },
    engenharia: { icon:'🔩', cor:'#0e7490', label:'Desenvolvimento (Engenharia)' },
  };

  // Etapa 14a: com o menu escondido, os avisos dos itens (análises técnicas de Engenharia/Produção e as compras esperando aprovação) vêm somados no botão do menu
  const totalAvisosMenu = SIDEBAR_GROUPS.flatMap(g => g.items).filter(i => isVisible(i.id)).reduce((soma, i) => {
    const setores = ({ engenharia: ['Engenharia', 'Prazo'], producao: ['Producao'] } as Record<string, string[]>)[i.id] || [];   // a análise de prazo pedida pelo Comercial é da Engenharia (23/10/2026)
    return soma + setores.reduce((n, s) => n + (analisesPorSetor[s] || 0), 0) + (i.id === 'compras' ? comprasEsperando : 0);
  }, 0);

  return (
    <>
      <style>{CSS}</style>
      <div className="acn-app" data-cor={corDaTela(activeTab)}>

        {/* Overlay escuro no celular/tablet quando o menu está aberto */}
        <div
          className={`acn-mob-overlay${sidebarOpen ? ' mob-open' : ''}`}
          onClick={() => setSidebarOpen(false)}
        />

        {/* ── MENU LATERAL ── */}
        <nav id="acn-menu-principal" className={`acn-sidebar${sidebarOpen ? ' mob-open' : ''}`} aria-label="Menu principal">
          <div className="acn-nav-lista">
            {SIDEBAR_GROUPS.map(group => {
              const collapsed = sectionsCollapsed.has(group.section);
              const visibleItems = group.items.filter(item => isVisible(item.id));
              if (visibleItems.length === 0) return null;
              const soUmItemSemTitulo = group.section === 'Dashboard';
              return (
                <React.Fragment key={group.section}>
                  {!soUmItemSemTitulo && (
                    <button type="button"
                      className="sidebar-section"
                      aria-expanded={!collapsed}
                      onClick={() => setSectionsCollapsed(prev => {
                        const next = new Set(prev);
                        next.has(group.section) ? next.delete(group.section) : next.add(group.section);
                        return next;
                      })}>
                      <span>{group.section}</span>
                      <Icone path={mdiChevronDown} size={14} className={'acn-menu-seta' + (collapsed ? ' recolhida' : '')} />
                    </button>
                  )}
                  {!collapsed && visibleItems.map(item => (
                    <button type="button"
                      key={item.id}
                      className={`sidebar-item${activeTab === item.id ? ' active' : ''}`} data-cor={corDaTela(item.id)}
                      aria-current={activeTab === item.id ? 'page' : undefined}
                      onClick={() => { irParaTela(item.id); setSidebarOpen(false); }}>
                      <Icone path={ICONE_ABA[item.id] || mdiViewDashboardOutline} size={18} className="sidebar-icone" />
                      <span className="sidebar-rotulo">{item.label}</span>
                      {(() => {
                        const setoresDaAba = ({ engenharia: ['Engenharia', 'Prazo'], producao: ['Producao'] } as Record<string, string[]>)[item.id] || [];
                        const n = setoresDaAba.reduce((soma, s) => soma + (analisesPorSetor[s] || 0), 0);
                        return n > 0 ? (
                          <span className="sidebar-contador" title={`${n} análise(s) técnica(s) aguardando este setor`}>{n}</span>
                        ) : null;
                      })()}
                      {item.id === 'pcp' && !!esperaPcp?.esperando && (
                        <span className={'sidebar-contador' + (esperaPcp.paradas > 0 ? ' alerta' : '')}
                          title={`${esperaPcp.esperando} ${esperaPcp.esperando === 1 ? 'OP esperando' : 'OPs esperando'} o PCP${textoDaEspera(esperaPcp) ? ', ' + textoDaEspera(esperaPcp) : ''}`}>{esperaPcp.esperando}</span>
                      )}
                      {item.id === 'compras' && comprasEsperando > 0 && (
                        <span className="sidebar-contador" title={`${comprasEsperando} compra${comprasEsperando === 1 ? '' : 's'} esperando a sua aprovação`}>{comprasEsperando}</span>
                      )}
                    </button>
                  ))}
                </React.Fragment>
              );
            })}
          </div>
          <div className="acn-parceiro">
            <img src={import.meta.env.BASE_URL + 'motorola.png'} alt="Motorola Solutions Gold Channel Partner" />
          </div>
        </nav>

        <div className="acn-coluna">
        {/* ── CABEÇALHO ── */}
        <header className={`acn-header${buscaMobile ? ' acn-busca-aberta' : ''}`}>
          {/* Botão do menu (todas as telas): abre/fecha a gaveta; com o menu fechado leva a soma dos avisos dos itens. Etapa 14b: ao ABRIR, só o grupo da tela atual vem aberto (a lista cabe em tela baixa) */}
          <button
            className="acn-hamburger"
            onClick={() => { if (!sidebarOpen) setSectionsCollapsed(gruposParaRecolher(SIDEBAR_GROUPS, activeTab)); setSidebarOpen(o => !o); }}
            aria-label="Menu" aria-expanded={sidebarOpen} aria-controls="acn-menu-principal"
            title={totalAvisosMenu > 0 ? `Menu — ${totalAvisosMenu} aviso(s) nos itens` : 'Menu'}>
            <Icone path={sidebarOpen ? mdiClose : mdiMenu} size={22} />
            {!sidebarOpen && totalAvisosMenu > 0 && <span className="acn-hamburger-aviso">{totalAvisosMenu > 9 ? '9+' : totalAvisosMenu}</span>}
          </button>
          {/* Pedido do usuário em 02/10/2026: clicar no logo leva à tela inicial (Dashboard; sem acesso a ele, a primeira tela liberada no menu da pessoa). Desde 09/11/2026 a tela inicial é o Início (utils/telaInicial.ts) */}
          <button type="button" className="acn-logo-botao" title="Ir para a tela inicial" aria-label="Ir para a tela inicial"
            onClick={() => { irParaTela(telaInicialDoUsuario(SIDEBAR_GROUPS, isVisible)); setSidebarOpen(false); }}>
            <img className="acn-logo-topo" src={import.meta.env.BASE_URL + 'logo.svg'} alt="ACN Sinal Verde" />
          </button>

          {/* Caminho da tela: seção › aba */}
          {(() => {
            for (const g of SIDEBAR_GROUPS) {
              const item = g.items.find(i => i.id === activeTab);
              if (item) return (
                <div className="acn-aba-selo">
                  {g.section !== 'Dashboard' && <span className="acn-trilha-secao">{g.section}</span>}
                  {g.section !== 'Dashboard' && <span className="acn-trilha-sep"><Icone path={mdiChevronRight} size={14} /></span>}
                  <span className="acn-trilha-aba">{item.label}</span>
                </div>
              );
            }
            return <div className="acn-aba-selo"><span className="acn-trilha-aba">{bloqueio ? (bloqueio.tipo === 'conferindo' ? 'Conferindo…' : 'Sem acesso') : 'Início'}</span></div>;
          })()}

          {/* ── BUSCA GLOBAL ── */}
          <div ref={globalBarRef} className="acn-busca">
            <div className="acn-busca-campo">
              <Icone path={mdiMagnify} size={18} className="acn-busca-lupa" />
              <input
                value={globalBusca}
                onChange={e => onGlobalInput(e.target.value)}
                onFocus={() => globalResultados.length > 0 && setShowGlobalRes(true)}
                placeholder="Buscar OP, OS, processo, cliente, órgão…"
                aria-label="Busca geral"
              />
              {globalBuscando && <span className="acn-busca-status">buscando…</span>}
              {globalBusca && !globalBuscando && (
                <button className="acn-busca-limpar" aria-label="Limpar busca"
                  onClick={() => { setGlobalBusca(''); setGlobalResultados([]); setShowGlobalRes(false); }}>
                  <Icone path={mdiClose} size={16} />
                </button>
              )}
              {!globalBusca && <kbd className="acn-kbd">Ctrl K</kbd>}
            </div>

            {/* Dropdown de resultados */}
            {showGlobalRes && (
              <div className="acn-busca-resultados">

                {globalResultados.length === 0 && !globalBuscando && (
                  <div className="acn-busca-vazio">
                    Nenhum resultado para "{globalBusca}"
                  </div>
                )}

                {/* Agrupar por tipo */}
                {(['crm','opl','os','licitacao','item','produto','engenharia'] as const).map(tipo => {
                  const grupo = globalResultados.filter(r => r._tipo === tipo);
                  if (!grupo.length) return null;
                  const meta = TIPO_META[tipo];
                  return (
                    <div key={tipo}>
                      {/* Header do grupo */}
                      <div className="acn-busca-grupo" style={{ color: meta.cor }}>
                        {meta.icon} {meta.label}
                      </div>
                      {grupo.map((r, i) => {
                        const titulo = r._tipo==='crm'       ? r.titulo
                                     : r._tipo==='opl'        ? `${r.opl || ''} — ${r.cliente_nome || ''}`
                                     : r._tipo==='os'         ? `OS ${r.numero_os || ''} — ${r.cliente_nome || ''}`
                                     : r._tipo==='licitacao'  ? `${r.numero || ''} — ${r.nome_projeto || ''}`
                                     : r._tipo==='item'       ? `${r.codigo ? r.codigo + ' — ' : ''}${r.nome || ''}`
                                     : r._tipo==='engenharia' ? `${r.titulo || ''}${r.numero_opl ? ' — ' + r.numero_opl : ''}`
                                     : `${r.codigo ? r.codigo + ' — ' : ''}${r.nome || ''}`;
                        const ctx = getContexto(r, globalBusca);
                        const status = r.status_geral || r.funil || r.status || '';
                        return (
                          <div key={r.id||i}
                            className="acn-busca-item"
                            onClick={() => abrirResultado(r)}>

                            {/* Título principal com highlight */}
                            <div className={'acn-busca-item-titulo' + (ctx ? ' com-contexto' : '')}>
                              {hilite(titulo, globalBusca)}
                            </div>

                            {/* Contexto: campo onde a busca bateu */}
                            {ctx && (
                              <div className="acn-busca-item-contexto">
                                <b style={{ color: meta.cor }}>{ctx.campo}:</b>
                                <span>{hilite(ctx.valor, globalBusca)}</span>
                              </div>
                            )}

                            {/* Badge de status */}
                            {status && (
                              <span className="acn-busca-item-status" style={{ background: meta.cor + '18', color: meta.cor }}>
                                {status}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                <div className="acn-busca-rodape">
                  {globalResultados.length} resultado(s) — clique para abrir
                </div>
              </div>
            )}
          </div>

          {/* Celular: lupa que abre a busca (escondida no computador) */}
          <button className="acn-busca-btn" title="Buscar" aria-label="Buscar"
            onClick={() => {
              setBuscaMobile(b => !b);
              setTimeout(() => globalBarRef.current?.querySelector('input')?.focus(), 50);
            }}>
            <Icone path={buscaMobile ? mdiClose : mdiMagnify} size={20} />
          </button>

          <div className="acn-right">
            {/* Menções */}
            <div className={`acn-notif${mencoesCount > 0 ? ' com-contador' : ''}`} role="button" tabIndex={0}
              title={mencoesCount > 0 ? `${mencoesCount} menção(ões) pendente(s)` : 'Menções'}
              onClick={() => setShowMencoesPanel(true)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setShowMencoesPanel(true); }}>
              <span className="acn-notif-icone"><Icone path={mdiAt} size={18} /><span className="acn-rotulo">Menções</span></span>
              {mencoesCount > 0 && <span className="acn-notif-contador tom-info">{mencoesCount}</span>}
            </div>
            {/* Avisos automáticos de andamento das OPs */}
            {(() => {
              // Compras vê só os alertas de compras; Almoxarifado vê avisos de OP + entregas atrasadas
              const qtd = (currentUser?.perfil === 'Compras' ? alertasCompras.length : avisosOpCount + (usaAlertasCompras ? alertasCompras.length : 0)) + avisosCalCount;
              const abrir = () => usaAlertasCompras ? setShowAlertasCompras(true) : setShowAvisosOp(true);
              const titulo = qtd ? `${qtd} aviso(s)` : 'Avisos';
              return (
                <div className={`acn-notif${qtd > 0 ? ' com-contador' : ''}`} role="button" tabIndex={0} title={titulo}
                  onClick={abrir} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') abrir(); }}>
                  <span className="acn-notif-icone"><Icone path={mdiBellOutline} size={18} /><span className="acn-rotulo">Avisos</span></span>
                  {qtd > 0 && <span className={`acn-notif-contador ${usaAlertasCompras && alertasCompras.length ? 'tom-atencao' : 'tom-marca'}`}>{qtd}</span>}
                </div>
              );
            })()}
            {currentUser?.id && (
              <div className={`acn-notif${analiseAlertCount > 0 ? ' com-contador' : ''}`} role="button" tabIndex={0}
                title={analiseAlertCount > 0 ? `${analiseAlertCount} análise(s) pendente(s) do seu setor` : 'Análises'}
                onClick={() => setShowAnalisePanel(true)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') setShowAnalisePanel(true); }}>
                <span className="acn-notif-icone"><Icone path={mdiClipboardSearchOutline} size={18} /><span className="acn-rotulo">Análise</span></span>
                {analiseAlertCount > 0 && <span className="acn-notif-contador tom-atencao">{analiseAlertCount}</span>}
              </div>
            )}
            {/* Iniciais do usuário abrem o menu (tema, senha, sair) */}
            <button className="acn-user-btn" aria-haspopup="menu" aria-expanded={menuUsuario}
              title={currentUser?.nome || 'Usuário'} onClick={() => setMenuUsuario(m => !m)}>
              {String(currentUser?.nome || 'U').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()}
            </button>
          </div>
          {menuUsuario && (
            <>
              <div className="acn-user-menu-fundo" onClick={() => setMenuUsuario(false)} />
              <div className="acn-user-menu" role="menu">
                <div className="acn-user-menu-topo">
                  <strong>{currentUser?.nome || 'Usuário'}</strong>
                  <span>{currentUser?.perfil || ''}</span>
                </div>
                {isVisible('admin') && (
                  <button role="menuitem" onClick={() => { setMenuUsuario(false); irParaTela('admin'); }}>
                    <Icone path={mdiShieldAccountOutline} size={18} />Administração
                  </button>
                )}
                <button role="menuitem" onClick={() => { setMenuUsuario(false); setDark(d => !d); }}>
                  <Icone path={dark ? mdiWhiteBalanceSunny : mdiWeatherNight} size={18} />{dark ? 'Modo claro' : 'Modo escuro'}
                </button>
                <button role="menuitem" onClick={() => { setMenuUsuario(false); setSenhaForm({atual:'',nova:'',confirmar:''}); setSenhaMsg(''); setModalSenha(true); }}>
                  <Icone path={mdiKeyOutline} size={18} />Trocar senha
                </button>
                <button role="menuitem" onClick={() => { setMenuUsuario(false); onLogout(); }}>
                  <Icone path={mdiLogout} size={18} />Sair
                </button>
              </div>
            </>
          )}
        </header>

        {/* ── FAIXA "VER COMO" ── visível só enquanto o admin está testando com a sessão de outro usuário */}
        {sessaoOriginalAdmin && (
          <div className="acn-faixa-vercomo">
            <span>👁️ Visualizando o sistema como <strong>{currentUser?.nome}</strong> ({currentUser?.perfil || '—'})</span>
            <button onClick={voltarParaAdmin}>← Voltar ao Admin</button>
          </div>
        )}

          {/* 26/11/2026 (B4 do plano de migração): "sem internet" / "o sistema não está respondendo", entre o cabeçalho e a tela */}
          <FaixaDeConexao />

          <main className={`acn-main${activeTab === 'painel_tv' ? ' acn-main-tv' : ''}`}>
            {bloqueio ? (
              <AvisoDeEndereco bloqueio={bloqueio} rotulo={ROTULO_DAS_TELAS[bloqueio.tela]} aoIrParaInicio={() => irParaTela(telaInicialDoUsuario(SIDEBAR_GROUPS, isVisible), { substituir: true })} />
            ) : activeTab === 'dashboard' ? (
              <div>
                <CabecalhoTela
                  titulo="Dashboard"
                  subtitulo="Lead time por setor · período atual"
                  acoes={<Botao variante="secundario" icone={mdiRefresh} onClick={() => { buscarRealizados(); buscarTelecom(); setVersaoBomCerta((v) => v + 1); }}>Atualizar</Botao>}
                />
                {/* Resumo de status dos setores — mesma regra de getStatus() usada na tabela abaixo */}
                {(() => {
                  const contagem = { ok: 0, warn: 0, crit: 0, sem: 0 };
                  METRICAS_CONFIG.forEach(m => {
                    const st = getStatus(realizados[m.key] ?? null, m.meta, m.tol);
                    if (st.cls === 'st-ok') contagem.ok++;
                    else if (st.cls === 'st-warn') contagem.warn++;
                    else if (st.cls === 'st-crit') contagem.crit++;
                    else contagem.sem++;
                  });
                  const cards = [
                    { label: 'No prazo',   valor: contagem.ok,   sub: 'indicadores dentro da meta',   cor: 'var(--acn-ok)' },
                    { label: 'Em atenção', valor: contagem.warn, sub: 'acima da meta',            cor: 'var(--acn-warn)' },
                    { label: 'Crítico',    valor: contagem.crit, sub: 'acima da tolerância',      cor: 'var(--acn-bad)' },
                    { label: 'Sem dados',  valor: contagem.sem,  sub: 'sem registro no período',  cor: 'var(--acn-neutral)' },
                  ];
                  return (
                    <div className="acn-kpis">
                      {cards.map(c => (
                        <div key={c.label} className="acn-kpi">
                          <span className="rot"><i style={{ background: c.cor }} />{c.label}</span>
                          <span className="val acn-num">{c.valor}</span>
                          <span className="sub">{c.sub}</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                <div className="sec-card">
                  <div className="sec-hdr">
                    <span className="acn-kpi-titulo">
                      KPIs por setor <Selo familia="neutro" ponto={false}>{METRICAS_CONFIG.length} indicadores</Selo>
                    </span>
                  </div>
                  <div className="sec-body acn-sem-recuo acn-rolagem">
                    <table className="acn-tabela">
                      <thead><tr>
                        <th>Setor</th>
                        <th>Indicador</th>
                        <th className="acn-dir">Meta</th>
                        <th className="acn-dir">Tolerância</th>
                        <th className="acn-dir">Realizado</th>
                        <th>Status</th>
                        <th>Diretriz</th>
                      </tr></thead>
                      <tbody>
                        {METRICAS_CONFIG.map(m => {
                          const real = realizados[m.key] ?? null;
                          const st = getStatus(real, m.meta, m.tol);
                          const fam = st.cls === 'st-ok' ? 'ok' : st.cls === 'st-warn' ? 'atencao' : st.cls === 'st-crit' ? 'erro' : 'neutro';
                          const cor = st.cls === 'st-ok' ? 'var(--acn-ok)' : st.cls === 'st-warn' ? 'var(--acn-warn)' : 'var(--acn-bad)';
                          const usoTol = real != null && m.tol ? Math.min(100, Math.round((real / m.tol) * 100)) : 0;
                          const h = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' h';
                          return (
                            <tr key={m.key} className={st.cls === 'st-crit' ? 'acn-linha-alerta' : ''}>
                              <td className="acn-forte acn-nowrap">{m.nome}</td>
                              <td className="acn-kpi-desc">{m.desc}</td>
                              <td className="acn-num acn-dir acn-nowrap">{h(m.meta)}</td>
                              <td className="acn-num acn-dir acn-nowrap">{h(m.tol)}</td>
                              <td className="acn-nowrap">
                                {real != null ? (
                                  <div className="acn-barra" title={`${usoTol}% da tolerância`}>
                                    <span><i style={{ width: `${Math.max(3, usoTol)}%`, background: cor }} /></span>
                                    <b className="acn-num acn-forte">{h(real)}</b>
                                  </div>
                                ) : <div className="acn-fraco acn-dir">—</div>}
                              </td>
                              <td><Selo familia={fam}>{st.cls === 'st-ok' ? 'No prazo' : st.cls === 'st-warn' ? 'Atenção' : st.cls === 'st-crit' ? 'Crítico' : 'Sem dados'}</Selo></td>
                              <td className="acn-fraco acn-kpi-diretriz">{m.diretriz}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PCP 3.5: de cada 100 OPs liberadas ao kiting, quantas não voltam ao PCP por erro da lista */}
                <TelaSobDemanda><CartaoBomCertaNoDashboard versao={versaoBomCerta} /></TelaSobDemanda>

                {/* Telecom: análises técnicas (contagem; ver o comentário em buscarTelecom) */}
                <div className="sec-card">
                  <div className="sec-hdr">
                    <span className="acn-kpi-titulo">Telecom — análises técnicas <Selo familia="neutro" ponto={false}>contagem</Selo></span>
                  </div>
                  <div className="sec-body">
                    {erroTelecom && <Faixa tom="erro" acao={<Botao pequeno onClick={buscarTelecom}>Tentar de novo</Botao>}>Não foi possível ler as análises do Telecom ({erroTelecom}).</Faixa>}
                    {!erroTelecom && !telecom && <div className="acn-fraco">Carregando…</div>}
                    {telecom && (
                      <div className="acn-kpis">
                        {[
                          { label: 'Pendentes',          valor: telecom.pendentes,    sub: 'aguardando parecer do Telecom', cor: 'var(--acn-info)' },
                          { label: 'Disputa vencida',    valor: telecom.vencidas,     sub: 'pendentes com a data já passada', cor: 'var(--acn-bad)' },
                          { label: 'Disputa em 7 dias',  valor: telecom.proximas,     sub: 'pendentes com data próxima',    cor: 'var(--acn-warn)' },
                          { label: 'Concluídas (30 d)',  valor: telecom.concluidas30, sub: 'pareceres dos últimos 30 dias', cor: 'var(--acn-ok)' },
                        ].map(c => (
                          <div key={c.label} className="acn-kpi">
                            <span className="rot"><i style={{ background: c.cor }} />{c.label}</span>
                            <span className="val acn-num">{c.valor}</span>
                            <span className="sub">{c.sub}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="sec-card">
                  <div className="sec-hdr"><span>Lead times por setor</span></div>
                  <div className="sec-body">
                    <div className="chart-wrap">
                      <canvas ref={canvasRef} />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Título da tela para as abas que ainda não têm cabeçalho próprio */}
                {!['producao', 'crm', 'painel_tv', 'licitacoes', 'nfc', 'viagens', 'inicio', 'terceiros'].includes(activeTab) && (() => {   // 'terceiros' (22/11/2026): a tela tem o cabeçalho dela, com subtítulo e abas   // 'inicio' (09/11/2026): o cabeçalho é o da própria tela (saudação e data)   // 'viagens' (04/11/2026): a tela já tem o cabeçalho dela, com subtítulo e botões; o título saía duas vezes
                  const item = SIDEBAR_GROUPS.flatMap(g => g.items).find(i => i.id === activeTab);
                  return item ? <CabecalhoTela titulo={item.label} /> : null;
                })()}
                <TelaSobDemanda chave={activeTab}>{renderContent()}</TelaSobDemanda>
              </>
            )}
          </main>
        </div>
      </div>

      {/* MODAL TROCAR SENHA (12e76, 24/11/2026: no molde das janelas do sistema; o primeiro acesso continua sem Cancelar, sem ✕ e sem fechar fora) */}
      {modalSenha && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-senha-jan">
            <div className="acn-modal-cab">
              <span className="modal-title">
                <Icone path={mdiKeyOutline} size={18} /> {currentUser?.primeiro_acesso ? 'Defina sua nova senha' : 'Alterar senha'}
              </span>
            </div>
            <div className="acn-modal-corpo">
              {currentUser?.primeiro_acesso && (
                <Faixa tom="atencao">Por segurança, defina uma senha pessoal antes de continuar.</Faixa>
              )}
              {senhaMsg && (
                /* 16c (10/10/2026): o texto de erro aparecia cortado ("or:Senha atual incorreta.") — o prefixo "error:" tem 6 letras e só 3 eram tiradas, o mesmo defeito do login (7.x) */
                <Faixa tom={senhaMsg.startsWith('ok:') ? 'ok' : 'erro'}>{senhaMsg.replace(/^(ok|error):/, '')}</Faixa>
              )}
              <div className="acn-senha-campo">
                <label className="acn-label">{currentUser?.primeiro_acesso ? 'Senha com que você entrou' : 'Senha atual'}</label>
                <input className="acn-input" type="password" autoComplete="current-password"
                  value={senhaForm.atual} onChange={e=>setSenhaForm(f=>({...f,atual:e.target.value}))} />
              </div>
              <div className="acn-senha-campo">
                <label className="acn-label">Nova senha (mín. 4 caracteres)</label>
                <input className="acn-input" type="password" autoComplete="new-password"
                  value={senhaForm.nova} onChange={e=>setSenhaForm(f=>({...f,nova:e.target.value}))} />
              </div>
              <div className="acn-senha-campo">
                <label className="acn-label">Confirmar nova senha</label>
                <input className="acn-input" type="password" autoComplete="new-password"
                  value={senhaForm.confirmar} onChange={e=>setSenhaForm(f=>({...f,confirmar:e.target.value}))}
                  onKeyDown={e=>e.key==='Enter'&&salvarSenha()} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-senha-rodape">
              <Botao variante="primario" onClick={salvarSenha} disabled={senhaLoading || senhaMsg.startsWith('ok:')}>
                {senhaLoading ? 'Salvando...' : 'Salvar senha'}
              </Botao>
              {!currentUser?.primeiro_acesso && (
                <Botao disabled={senhaLoading || senhaMsg.startsWith('ok:')} onClick={()=>{setModalSenha(false);setSenhaMsg('');}}>Cancelar</Botao>
              )}
            </div>
          </div>
        </div>
      )}

      <AvisoSistemaWidget currentUser={currentUser} />
      <ContatoAlertWidget currentUser={currentUser} />
      <ContatoComercialAlertWidget currentUser={currentUser} />
      <ChatWidget currentUser={currentUser} onNavigate={(tab: string) => { irParaTela(tab); }} />
      {/* 04/11/2026: a viagem aberta pela Menção para quem não tem a aba Viagens (Adaptação, Financeiro, Comercial preenchem a sua parte). 26/11/2026 (Fase 5): agora é a janela da viagem aberta pelo
          endereço (#/viagem/<código>), para qualquer pessoa, também depois de um F5 e em link colado */}
      <ViagemDoEndereco currentUser={currentUser} />
      <DemandaDoEndereco currentUser={currentUser} />

      {/* ── Janela da OP aberta pelo endereço (#/op/<número>), pela busca geral e pelas Menções (plano de endereços, Fase 2) ── */}
      <OpDoEndereco currentUser={currentUser} tela={activeTab || telaInicialDoUsuario(SIDEBAR_GROUPS, isVisible)} />

      {/* Painel lateral de Análises Orçamentárias */}
      {showAnalisePanel && (
        <AnaliseInboxPanel
          currentUser={currentUser}
          onClose={() => setShowAnalisePanel(false)}
          onCountChange={n => setAnaliseAlertCount(n)}
          onNavigate={(tab) => { setShowAnalisePanel(false); irParaTela(tab); }}
        />
      )}

      {/* Painel de Avisos de Compras (Compras e Almoxarifado) */}
      {showAlertasCompras && (
        <AlertasComprasPanel currentUser={currentUser}
          onClose={() => { setShowAlertasCompras(false); recarregarAlertasCompras(); }}
          onCountChange={() => recarregarAlertasCompras()}
          onAbrirCompras={isVisible('compras') ? () => { setShowAlertasCompras(false); irParaTela('compras'); } : undefined}
          onAvisosOp={() => { setShowAlertasCompras(false); setShowAvisosOp(true); }}
          qtdAvisosOp={(currentUser?.perfil !== 'Compras' ? avisosOpCount : 0) + avisosCalCount} />
      )}
      {/* Requisições paradas: Compras precisa informar o motivo antes de seguir */}
      {currentUser?.perfil === 'Compras' && !sessaoOriginalAdmin && (
        <JanelaParadasObrigatoria alertas={alertasCompras} currentUser={currentUser} onRespondido={recarregarAlertasCompras} />
      )}

      {/* Painel de Avisos: datas do calendário para cuidar + andamento das OPs */}
      {showAvisosOp && (
        <AvisosOpPanel currentUser={currentUser} onClose={() => setShowAvisosOp(false)}
          onCountChange={(n: number) => setAvisosOpCount(n)}
          onCountChangeCalendario={(n: number) => setAvisosCalCount(n)}
          onNavigate={(tab: string) => { setShowAvisosOp(false); irParaTela(tab); }} />
      )}

      {/* Painel lateral de Menções */}
      {showMencoesPanel && (
        <MencoesInboxPanel
          currentUser={currentUser}
          onClose={() => setShowMencoesPanel(false)}
          onCountChange={n => setMencoesCount(n)}
          onNavigate={(tab) => { setShowMencoesPanel(false); irParaTela(tab); }}
        />
      )}
    </>
  );
}
