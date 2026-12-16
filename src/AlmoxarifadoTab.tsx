import { bancoAlmoxarifado as supabase } from './banco';
import type { Livre } from './LivreTipos';
import { barradaPorPausa } from './PausaDaOp';
import { intervaloVisivel } from './IntervaloVisivel';
import { idsQueMudaram, atualizarGuardadas, montarFila, type Guardadas } from './FilaLeve';   // 14/12/2026
import { confirmarRemocao } from './Feedback';
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { OplMovimentadas, DemandaFooter, DemandasSetorWidget, OplDetalheModal, LinkOpl, BuscaOplInput, filtrarOpls, VeiculoOuEnvio } from './AcnTabShared';
import { LinkLote } from './OpLote';
import { exigeEnderecoCompleto, enderecoQueFalta, enderecoEmLinha, CAMPOS_ENDERECO } from './EnderecoEntrega';
import { soEnvio, fluxoLabel, fluxoEfetivo, UFS, STATUS_EMBALAGEM, TIPO_VENDA_ENVIO, STATUS_AGUARDANDO_LIBERACAO_COMERCIAL, statusDeLiberacaoComercial } from './FluxoEntrega';
import { ehFluxoDeAdaptacao, partesDaAdaptacao, estaNaFilaDe, aguardaOutroSetor, ehVendaComposta, linhasDoSetor, outroSetor, parteConcluida, partesEmbaladas, SETORES_DE_SEPARACAO, SETOR_ALMOXARIFADO, STATUS_DE_SEPARACAO, setoresDaSeparacao, seriaisDasPartes } from './SeparacaoEnvio';
import { capacidadesDoSetor } from './CapacidadesDoSetor';
import { foiAvisado, foraDaFilaDoKit, etapaAoFecharOKit, MARCA_DO_PCP, PENDENCIAS_DO_KIT, ETAPAS_SEM_KIT } from './PendenciaSanadaPeloPcp';   // 14/12/2026
import { notificarEnvolvidosOp } from './NotificarEnvolvidos';
import { logChange, useUnreadMap } from './AuditSystem';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import { VinculoPicker } from './VinculoPicker';
import type { VinculoValue } from './VinculoPicker';
import { ModalDevolverOp } from './DevolverOp';
import { ModalKitingLoteEnvio } from './KitingLoteEnvio';
import { loteTemEnvioEProducao, ehUnidadeDeEnvio } from './FluxoMisto';
import { SeloFluxosDoLote } from './FluxoMistoTela';
import { ConferenciaKit, conferenciaInicial, validarConferencia, divergencias, resumoDivergencias, registroConferencia, textoDosSeriais, seriaisOutrosDaOp } from './OpItens';
import { JanelaDePedirItem } from './PedirItemDoKitTela';
import { lerPedidosDoKit, type PedidosDoKit } from './PedirItemDoKitDados';
import { pedidoAbertoDoItem, type LinhaDoKit } from './PedirItemDoKit';
import { indicePendencias, travaKit100, travaRecebimento, textoFaltando, ChecklistPendencias, frasePendenciasNaoLidas } from './OpPendencias';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { CampoTelefone } from './CampoTelefone';
import { pendenciasSanadas, lerVistos, chaveDoUsuario, resumoDaFalta } from './PendenciasSanadas';
import AvisoPendenciaSanada from './AvisoPendenciaSanada';
import { modeloDeSeriais, modelosDasOps, linhasDeSerial, jaSerializadoPorProduto, type ModeloSerial } from './SerialDosItens';
import { JanelaDeFalta, type DadosDaFalta } from './FaltaDeMaterialTela';
import { KitsFechados } from './ReabrirKitTela';
import { PainelSobrasDeOp } from './SobraDeOpTela';   // 16/12/2026
import { lerSinaisDeEstoque } from './SinalDeEstoqueDados';
import { resumoDoSinalDeEstoque, type FaltaNoEstoque } from './SinalDeEstoque';
import { lerAguardandoDasOps } from './PedidoDaFaltaDaOpDados';
import { textoDoAguardando, type Aguardando } from './PedidoDaFaltaDaOp';
import { avisarDaFalta } from './FaltaDeMaterialAviso';
import { avisarLogisticaDoFrete } from './FreteNovoAvisoDados';   // 4.5 (15/12/2026)
import { textoDaFalta, type TipoDaFalta } from './FaltaDeMaterial';   // Onda 2 (2.1 e 2.2), 15/12/2026
import { vaiDiretoAoTelecom, nasceuDiretoNoTelecom, terminaNoComercialSemFrete, statusDepoisDoKit } from './RadioSemVeiculo';   // 01/12/2026
import { ehOpDeGarantia } from './FluxoEntrega';   // 11/12/2026: OP de garantia (material sem cobrança, sem serial obrigatório)
// 11/12/2026: saída conjunta (OPs de envio que saem no mesmo dia): a OP do grupo embala inteira e, com frete do cliente, fica embalada esperando o grupo
import { erroDaEmbalagemNaSaida } from './SaidaConjunta';
import { marcarEmbaladaNaSaida, type ResultadoDaEmbalada } from './SaidaConjuntaDados';
import { lerRemessas, lerRemessasAtivasDe, saldoDeUnidades, unidadesDaOp, proximoNumeroDeRemessa, resumoDeRemessas, mesclarSeriais, tirarSeriais, statusDepoisDaUltimaRemessa, contarFretesQueNaoSairam, descricaoDaRemessa,
  itensEscolhiveisDaBom, montarFaltando, erroDoFaltando, faltandoDaRemessa, textoDoQueFalta, erroDaDataDeEnvio, dataDaRemessa, porKitDigitado,
  lerComplementos, lerComplementosAtivosDe, pendenteDaOp, textoDoPendente, diasComPendencia, PRAZO_PENDENCIA_ENVIO_DIAS } from './Remessas';
import ComplementoDeRemessa from './ComplementoDeRemessa';
import { CampoFotosDoEnvio, enviarFotosDoEnvio } from './FotosDoEnvio';
import { CamposDaRetiradaDoFob } from './RetiradasTela';   // 4.6 (15/12/2026): coleta combinada e carga retirada do FOB
import { abrirRetiradaDoFob } from './RetiradasDados';
import { erroDaCombinacao, fraseDaCombinacao } from './Retiradas';
import { formatarCep, soDigitosCep, cepComFormatoValido, consultarCep } from './Cep';
import { faltasDoEndereco, avisarComercialDoEndereco } from './EnderecoDoComercial';
import { caixaVazia, caixasDoForm, formComTotais, validarCaixas, descricaoDasCaixas } from './VolumesDaEmbalagem';
// Onda 4, item 4.1 (15/12/2026): a janela de embalar em passos e a linha "Falta: …" (a conta é uma só, a mesma do botão Finalizar)
import { faltasDaEmbalagem, passosDaEmbalagem, destinoRecolhido, type EntradaDaEmbalagem, type BlocoDaEmbalagem } from './FaltasDaEmbalagem';
import { PassosDaEmbalagem, CabecaDoPasso, LinhaDeFaltas, rolarAteOCampo } from './FaltasDaEmbalagemTela';
// Onda 4 (15/12/2026): repetir a embalagem da unidade anterior do lote (4.3) e o atalho "/" da busca (4.2)
import { lerGuardada, guardarDepoisDeEmbalar, serveParaARepeticao, caixasParaRepetir, embalagemJaMexida, textoDoBotao, type EmbalagemGuardada } from './UltimaEmbalagem';
import { deveFocarABusca } from './AtalhoDaBusca';
import { normalizarBusca } from './SearchUtils';
import { explicarErroDoBanco } from './ErroDoBanco';
// Onda 0 do plano do Almoxarifado (11/12/2026): proteger o trabalho e o estoque; as regras puras moram em AlmoxarifadoSeguro.ts
import { criarTrava, rodarUmaVez, FRASE_OP_MUDOU, deveConferirEtapa, comMarcaDaBaixa, baixaFalhou, avisoDaBaixa, baixaPendenteDaOp, semMarcaDaBaixa, textoDaBaixaPendente,
  retratoDaConferencia, restoDoLote, frasePararDoLote, textoDoFretePorAbrir, fretesQueSobram, type FretePorAbrir } from './AlmoxarifadoSeguro';
import { diaBR, hojeISO, Faixa, Botao, Chips, Selo, Abas, MenuAcoes, type Familia, type ItemMenu } from './Interface';
import FretesSemPedido from './FreteSemPedidoTela';   // 16/12/2026: OP esperando frete sem pedido aberto
import type { PedidoQueFaltava } from './FreteSemPedido';
import { FILTROS_DA_FILA, ORDENS_DA_FILA, ehFiltroDaFila, ehOrdemDaFila, ordenarFila, passaNoFiltro, situacaoDoPrazo, textoNaFila, seriaisRepetidos, estaRepetido, MOTIVOS_DE_ESPERA, textoDoMotivo, erroDoMotivo, medianaDosKits, desdeDoIndicadorDoAlmox, resumoDaFila, type SinaisDaOp } from './AlmoxFila';   // Onda 1, 14/12/2026
import { aoEnterNoCampo } from './LeitorDeSerial';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import './almoxfila.css';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 14/12/2026: a tela em abas
import Icone from './Icone';
import {
  mdiToolboxOutline, mdiPackageVariantClosed, mdiArrowULeftTop, mdiEyeOutline, mdiLinkVariant, mdiTrayArrowDown,
  mdiCloseCircleOutline, mdiAlertOutline, mdiChevronUp, mdiChevronDown, mdiTruckOutline, mdiClose, mdiNumeric,
  mdiContentSaveOutline, mdiCheckCircleOutline, mdiSendOutline, mdiPlus, mdiDeleteOutline, mdiAccountWrenchOutline,
  mdiBellOutline, mdiClipboardCheckOutline, mdiFormatListChecks, mdiWarehouse, mdiInboxArrowDownOutline, mdiHistory, mdiContentCopy, mdiPrinterOutline, mdiTagOutline,
} from '@mdi/js';
import { CaixaDaFila, BarraDasMarcadas } from './MarcarOpsTela';   // 5.10 (15/12/2026): imprimir a lista da onda e as etiquetas das caixas, direto da fila
import { alternarGrupo, estadoDoGrupo } from './ListaDaOnda';
import { imprimirEtiquetasDeCaixa, imprimirListaDaOnda, imprimirListaDaOp, type ResultadoDaImpressao } from './ImprimirDaFila';
import type { Opl } from './OpTipo';
// Serviços de terceiros (T2, 23/11/2026): a janela de pedir o serviço, aberta pelo botão do Almoxarifado (importação preguiçosa que não divide o pacote: ver o comentário do AcnTabShared)
const SolicitarServicoDeTerceiro = lazy(() => import('./TerceirosSolicitar').then(m => ({ default: m.SolicitarServicoDeTerceiro })));
import { PainelEstoque, PainelFabricacaoRecebimento, baixarKitDaOp, textoDaBaixa, faltaDeEstoqueNoKit, textoFaltaEstoque, reservaDeOutrasNoKit, textoReservaDeOutras, ModalContagem, podeGerirEstoque, saldosDoKit } from './Estoque';
import type { UsuarioLogado } from './UsuarioLogado';
import type { ItemE } from './EstruturaDominio';
import type { PendenciaSanada } from './PendenciasSanadas';

const semDado = (v: unknown) => !v || !String(v).trim();

// `setor` (pedido do usuário em 22/10/2026): a mesma tela serve ao Telecom. OP de RÁDIO em envio é separada, serializada e embalada pelo Telecom, com o MESMO processo do
// Almoxarifado, só que SEM ESTOQUE por enquanto (nada dá baixa, nada é reservado, sem painel de estoque nem reposição). Quem decide de quem é cada OP é `estaNaFilaDe` (as linhas vendidas e a venda composta, T2 e T3)
// (SeparacaoEnvio.ts); cada fila mostra só as suas. O padrão é o Almoxarifado: sem a propriedade, a tela se comporta exatamente como sempre.
export default function AlmoxarifadoTab({ currentUser, setor = SETOR_ALMOXARIFADO }: { currentUser: UsuarioLogado; setor?: string }) {
  const cap = capacidadesDoSetor(setor);   // o que a tela faz neste setor (CapacidadesDoSetor.ts)
  const modulo = cap.modulo;   // módulo do histórico de alterações (AuditSystem)
  // Abas (14/12/2026, pedido do Matheus: nove assuntos empilhados obrigavam a rolar muito). Só o Almoxarifado: o Telecom usa esta tela só com a fila, dentro da aba dele.
  // Quem chega por um aviso de demanda cai direto na aba Demandas (o recado é lido aqui ANTES de os quadros o consumirem).
  const [abaDoEndereco, setAba] = useAbaNoEndereco({
    tela: cap.telaNoEndereco,
    inicial: () => (window.__acnDeepLink?.contexto === 'demanda' || window.__acnDeepLink?.contexto === 'demanda_avulsa' ? 'demandas' : null),
  });
  const aba = !cap.temAbas ? 'fila' : (abaDoEndereco || 'fila');
  const irParaDemandas = () => setAba('demandas');
  const [nDemandasSetor, setNDemandasSetor] = useState(0);
  const [nDemandasGerais, setNDemandasGerais] = useState(0);
  const [nFabricacao, setNFabricacao] = useState<number | 'erro' | null>(null);   // peças prontas esperando a conferência; nulo = ainda não lido
  const [nSobras, setNSobras] = useState<number | 'erro' | null>(null);   // OPs canceladas ou devolvidas com material baixado (5.11)
  // O painel de estoque só é montado na primeira visita à aba (menos leituras ao abrir a tela) e depois fica, para não perder a busca e o filtro
  const [viuEstoque, setViuEstoque] = useState(false);
  if (aba === 'estoque' && !viuEstoque) setViuEstoque(true);
  const [pedindoTerceiro, setPedindoTerceiro] = useState(false);   // janela "Solicitar serviço de terceiro" (só no Almoxarifado, T2 de Serviços de terceiros, 23/11/2026)
  // Onda 0 (11/12/2026), item 0.1: uma ação por vez. Um clique duplo em "CONFIRMAR KITING 100%" gravava duas vezes (duas linhas de histórico, dois recados, duas baixas), porque o botão
  // não desligava no 1º clique e a ação tem várias esperas antes de mudar a OP. A trava é por ação; `emCurso` só serve para desligar o botão e mudar o texto dele.
  const trava = useRef(criarTrava()).current;
  const [emCurso, setEmCurso] = useState<string[]>([]);
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => rodarUmaVez(trava, chave, () => fn(...args), setEmCurso);
  const ocupado = (chave: string) => emCurso.includes(chave);
  // 0.6 (decisão D1): OPs cujo kit fechou com a baixa do estoque falhando (a marca mora em kit_conferencia.baixa_pendente); ficam em vermelho no topo até alguém "refazer a baixa"
  const [baixasAFazer, setBaixasAFazer] = useState<Opl[]>([]);
  const [erroBaixas, setErroBaixas] = useState('');
  // Onda 2, 2.4 (15/12/2026): OP → o que o estoque não cobre da lista de material (lido junto da atualização da fila, uma vez por ciclo)
  const [sinaisEstoque, setSinaisEstoque] = useState<Map<string, FaltaNoEstoque[]>>(new Map());
  const [erroSinalEstoque, setErroSinalEstoque] = useState('');
  // Onda 2, 2.3 (15/12/2026): número da OP → o que ela espera do Compras (pedido da falta de material, com a previsão de chegada)
  const [aguardandoPorOp, setAguardandoPorOp] = useState<Map<string, Aguardando[]>>(new Map());
  const [erroAguardando, setErroAguardando] = useState('');
  // 0.4: pedido de frete que NÃO abriu depois de a OP andar para a cotação (faixa vermelha fixa com "Tentar de novo", e não um aviso que some)
  const [fretesPorAbrir, setFretesPorAbrir] = useState<FretePorAbrir[]>([]);
  const [cicloDaFila, setCicloDaFila] = useState(0);   // sobe a cada leitura da fila: a faixa do frete sem pedido relê junto
  // 0.3: retratos do que a janela mostrava ao abrir; se mudaram, fechar a janela pergunta antes de perder o digitado
  const retratoKit = useRef('');
  const retratoEmb = useRef('');
  const retratoDaEmbalagem = (linhas: ItemE[], form: ItemE, nFotos: number) => retratoDaConferencia(linhas, form?.seriais) + '|' + JSON.stringify(form) + '|' + nFotos;
  const [opls, setOpls] = useState<Opl[]>([]);
  // vendas compostas em que este setor já embalou a sua parte e o outro ainda não (Telecom, T3, 22/10/2026)
  const [aguardandoOutro, setAguardandoOutro] = useState<Opl[]>([]);
  const [loading, setLoading] = useState(false);
  // Linhas com alteração não vista por este usuário ganham borda amarela —
  // mesmo padrão usado nas outras telas de OP (ver AuditSystem.tsx).
  const { naoLidoSet: oplsNaoLidas } = useUnreadMap('oples', opls.map((o) => o.id), currentUser);
  const [modalPend, setModalPend] = useState<Opl | null>(null);
  const [modalFalta, setModalFalta] = useState<Opl | null>(null);
  const [modalVer, setModalVer] = useState<Opl | null>(null);
  // Onda 3 (14/12/2026): por que o kit está parado (uma OP ou as unidades de um lote) e o tempo do kit para o painel do dia
  const [modalMotivo, setModalMotivo] = useState<{ ops: Opl[]; titulo: string } | null>(null);
  const [motivoCod, setMotivoCod] = useState('');
  const [motivoObs, setMotivoObs] = useState('');
  const [kitEmHoras, setKitEmHoras] = useState<{ mediana: number | null; n: number } | null>(null);
  const [busca, setBusca] = useState('');
  // Onda 1 (14/12/2026): filtro e ordem da fila no endereço (no Telecom a tela não tem endereço próprio e eles valem só na tela)
  const [filtroFila, setFiltroFila] = useFiltroNoEndereco({ tela: cap.telaNoEndereco, aba: 'fila', chave: 'fila', padrao: 'todas', validar: ehFiltroDaFila });
  const [ordemFila, setOrdemFila] = useFiltroNoEndereco({ tela: cap.telaNoEndereco, aba: 'fila', chave: 'ordem', padrao: 'prazo', validar: ehOrdemDaFila });
  // item 1.6: a atualização de 1 minuto não mexe na lista debaixo do mouse; a OP que chegou é avisada e entra quando a pessoa clica
  const idsNaTela = useRef<Set<string>>(new Set());
  const [opsNovas, setOpsNovas] = useState<Opl[]>([]);
  // OPs desmembradas (mesmo numero base, sufixo /01../NN) agrupadas numa
  // linha de lote — mesmo padrao de EngenhariaTab.tsx / PCPTab.tsx.
  const [lotesExpandidos, setLotesExpandidos] = useState<Record<string, boolean>>({});
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());   // 5.10: OPs marcadas para imprimir
  const [processandoLote, setProcessandoLote] = useState(false);
  const [modalLoteAcao, setModalLoteAcao] = useState<ItemE | null>(null); // { tipo:'falta'|'pendencia', base, irmaos }
  const [obsLoteAcao, setObsLoteAcao] = useState('');
  // Numeros de serie agora sao informados aqui, no kiting, antes de liberar
  // para o PCP mandar para producao (antes eram no Comercial, na liberacao
  // para o Fiscal — mudou porque o produto ja deve sair do Almoxarifado
  // com o serial aplicado).
  const [modalSeriais, setModalSeriais] = useState<Opl | null>(null); // opl aguardando confirmacao de kiting
  const [seriaisKitForm, setSeriaisKitForm] = useState('');
  // Importação em lote dos seriais — uma linha colada por unidade, na
  // ordem /01../NN (cada unidade tem equipamentos/seriais diferentes, não
  // dá para repetir o mesmo valor para todas de uma vez).
  const [modalSeriaisLote, setModalSeriaisLote] = useState<ItemE | null>(null); // { base, irmaos }
  const [seriaisLoteTexto, setSeriaisLoteTexto] = useState('');
  const [aplicandoSeriaisLote, setAplicandoSeriaisLote] = useState(false);
  // Venda para Envio: kiting 100% do lote com os seriais de todos os produtos
  const [modalKitEnvioLote, setModalKitEnvioLote] = useState<ItemE | null>(null); // { base, ops }
  // Remessas (envio parcial de Venda para Envio — fatia 5 do PLANO_RH_DEPARTAMENTOS_ENVIOS.md, 14/10/2026): as remessas ativas de cada OP da fila (a linha mostra "enviadas 2 de 5")
  // e, com a janela de embalagem aberta, as da OP dela (todas, inclusive canceladas: o número da próxima depende delas)
  const [remessasPorOp, setRemessasPorOp] = useState<Map<string, ItemE[]>>(new Map());
  // E2/E3 do envio parcial (03/11/2026): os complementos (envio, em separado, dos itens que faltaram numa remessa) das OPs da fila — com eles se sabe o que ainda falta enviar
  const [complementosPorOp, setComplementosPorOp] = useState<Map<string, ItemE[]>>(new Map());
  const [modalComplemento, setModalComplemento] = useState<{ opl: Opl; remessas: ItemE[] } | null>(null);
  const [complementosDaOp, setComplementosDaOp] = useState<ItemE[]>([]);
  const [remessasDaOp, setRemessasDaOp] = useState<ItemE[]>([]);
  const [erroRemessas, setErroRemessas] = useState('');
  // Conferência do kit contra a BOM da Engenharia (quando a OP tem BOM)
  const [conferencia, setConferencia] = useState<ItemE[]>([]);
  // em lote não há conferência linha a linha: registra a BOM como separada inteira
  // (`completo`, porque desde 28/09/2026 o checklist unitário começa vazio)
  const conferenciaLote = (o: Opl) => (o?.bom_itens || []).length
    ? { kit_conferencia: registroConferencia(conferenciaInicial({ bom_itens: o.bom_itens }, { completo: true }), currentUser, true) } : {};

  /**
   * O kiting em lote também dá baixa no estoque (28/09/2026).
   *
   * Até aqui o lote registrava a conferência como separada inteira mas NUNCA
   * movimentava estoque: OP fechada em lote saía com o material na mão e o
   * saldo intacto. O unitário sempre baixou; o lote não.
   *
   * Vale só para OP que ainda NÃO passou pelo Almoxarifado, como o usuário
   * pediu: o que já foi fechado antes fica como está, sem correção retroativa.
   * O `status_almox` já preenchido é a marca de quem já passou. E mesmo que
   * uma OP volte para refazer o kit, `baixarKitDaOp` trabalha por diferença e
   * não conta o material duas vezes.
   */
  const baixarNoLote = async (o: Opl) => {
    if (!cap.temEstoque) return null;                             // Telecom: ainda não há estoque (22/10/2026)
    if (o?.status_almox) return null;                       // já passou pelo almox: ignora
    const linhas = conferenciaInicial({ bom_itens: o?.bom_itens || [] }, { completo: true });
    if (!linhas.length) return null;
    return await baixarKitDaOp({ opl: o, linhas, currentUser });
  };
  // saldo de cada item da lista, para o checklist saber o que dá para marcar
  const [saldosKit, setSaldosKit] = useState({});
  // 5.5 (14/12/2026): "Contar agora" na linha sem saldo do kit (mantém a trava do Kit 100% sem parar o chão); o Telecom não tem estoque
  const [contandoNoKit, setContandoNoKit] = useState<{ linha: ItemE; opl: Opl } | null>(null);
  const podeContar = cap.temEstoque && podeGerirEstoque(currentUser);
  // 16/12/2026 (plano 2.1): "Pedir este item" na separação. O que já foi pedido desta OP é lido ao abrir o kit (o botão vira "já pedido"); a gravação confere de novo
  const [pedindoNoKit, setPedindoNoKit] = useState<{ linha: LinhaDoKit; opl: Opl } | null>(null);
  const [pedidosDoKit, setPedidosDoKit] = useState<(PedidosDoKit & { opId: string }) | null>(null);
  const carregarPedidosDoKit = async (op: Opl) => { const r = await lerPedidosDoKit(op); setPedidosDoKit({ ...r, opId: String(op.id) }); };
  const [salvandoSeparacao, setSalvandoSeparacao] = useState(false);
  const [modalDevolver, setModalDevolver] = useState<Opl | null>(null);
  // Solicitação de reposição de estoque (nova) — pedido de compra/fabricação
  // interna que precisa de liberação do PCP antes de cair no setor certo.
  const [modalReposicao, setModalReposicao] = useState(false);
  const [minhasSolicitacoes, setMinhasSolicitacoes] = useState<ItemE[]>([]);

  // 6.1 (14/12/2026, escolha do Matheus): a cada 1 minuto (era 30 s; há uma pessoa só no Almoxarifado, e cada ação relê na hora) e só as OPs que mudaram (FilaLeve.ts)
  useEffect(() => { fetchAll(); const t = intervaloVisivel(()=>fetchAll(true, true),60000); return ()=>clearInterval(t); }, []);
  useEffect(() => { if (cap.temEstoque) fetchSolicitacoes(); }, []);
  // 4.2 (15/12/2026): a barra "/" leva o cursor à busca da fila (nunca digitando num campo, com janela aberta ou com Ctrl/Alt/Cmd: ver AtalhoDaBusca.ts)
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (!deveFocarABusca({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, defaultPrevented: e.defaultPrevented, alvoTag: alvo?.tagName, alvoEditavel: !!alvo?.isContentEditable, janelaAberta: !!document.querySelector('.modal-overlay, [role="dialog"]') })) return;
      const campo = document.querySelector<HTMLInputElement>('input[data-busca-fila]');
      if (!campo || campo.offsetParent === null) return;   // a busca não está à vista (outra aba da tela): a barra segue como sempre
      e.preventDefault(); campo.focus(); campo.select();
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, []);   // reposição de estoque é do Almoxarifado

  // Etapa 7.50: leitura que falha não pode parecer "nenhuma OP aguardando" nem "nenhuma solicitação ainda"
  const [erroLeitura, setErroLeitura] = useState('');
  const [erroSolicitacoes, setErroSolicitacoes] = useState('');
  const fetchSolicitacoes = async () => {
    const { data, error } = await supabase.from('almoxarifado_solicitacoes_reposicao')
      .select('*').order('criado_em', { ascending: false }).limit(20);
    if (error) { setErroSolicitacoes(error.message); return; }
    setErroSolicitacoes('');
    setMinhasSolicitacoes(data || []);
  };

  // Quais OPs têm demanda de Serralheria/Chicotes/Compras pendurada — o kit
  // 100% fica barrado enquanto o material de Chicotes/Compras não estiver aqui dentro
  // (a Serralheria não trava o kit desde 17/11/2026: ver travaKit100 em OpPendencias.tsx).
  const [pendPorOp, setPendPorOp] = useState(new Map());
  // 12e80 (25/11/2026): o que o banco recusou ler das pendências. Leitura recusada não vale como "sem pendência": enquanto houver falha o Kit 100% e o envio ficam travados
  const [pendNaoLidas, setPendNaoLidas] = useState<string[]>([]);
  const pendenciasDe = (o: Opl) => pendPorOp.get(String(o?.id)) || [];
  const faltandoPara = (o: Opl) => pendNaoLidas.length
    ? [{ setor: 'Sistema', titulo: 'não foi possível conferir as pendências agora (tente de novo)', aberto: true }]
    : travaKit100(pendenciasDe(o), o);
  // Embalar e enviar também espera a pendência (pedido do usuário em 27/10/2026, OP D0797): enquanto houver fabricação, compra ou desenvolvimento que não chegou (ou chegou e aguarda o "Recebi"), o botão fica desligado, como o KITING 100%
  const tituloEmbalar = (o: Opl, padrao: string) => {
    const falta = faltandoPara(o);
    return falta.length ? `Esperando material de fabricação/compra:\n${textoFaltando(falta)}\n\nO envio só libera quando a pendência for sanada.` : padrao;
  };

  // Pendências que fecharam no setor DEPOIS que a OP já saiu do Almoxarifado
  // (kit liberado com pendência, produção começou, e só então a Serralheria/
  // Chicotes concluiu). Sem esta lista à parte, essas OPs somem da tela do
  // Almoxarifado (que só mostra "Aguardando Almox"/"Aguardando Embalagem") e
  // ninguém consegue mais confirmar o recebimento — a pendência trava a
  // Produção para sempre. Achado em 23/09/2026 com as OPs 1653.2609/01 e /02.
  const [oplsPendenciaAlmox, setOplsPendenciaAlmox] = useState<Opl[]>([]);
  const [oplsSanadas, setOplsSanadas] = useState<Opl[]>([]);   // o PCP avisou e a OP já saiu da fila (14/12/2026)
  const [erroSanadas, setErroSanadas] = useState('');
  // O aviso grande de pendência sanada (27/10/2026): compra recebida ou fabricação concluída de OP que está com este setor; cada pessoa vê até clicar "Entendi" (PendenciasSanadas.ts)
  const [avisosSanados, setAvisosSanados] = useState<PendenciaSanada[]>([]);

  // as OPs da fila já baixadas, com a impressão digital de cada uma; se a função do banco não responder, lê a fila inteira como antes
  const filaGuardada = useRef<Guardadas<Opl>>(new Map());
  const lerFila = async (): Promise<{ linhas: Opl[]; erro: string }> => {
    const { data: marcas, error: erroMarcas } = await supabase.rpc('almox_fila_marcas', { p_status: [...STATUS_DE_SEPARACAO] });
    if (erroMarcas || !marcas) {
      filaGuardada.current = new Map();
      // 'Aguardando Embalagem' = OP que já foi produzida e voltou só para ser pesada, medida e embalada (ver FluxoEntrega.ts)
      const { data, error } = await supabase.from('oples').select('*').in('status_geral', STATUS_DE_SEPARACAO).order('data_entrada', { ascending: false });
      return { linhas: (data || []) as Opl[], erro: error ? error.message : '' };
    }
    const ids = idsQueMudaram(marcas, filaGuardada.current);
    let baixadas: Opl[] = [];
    if (ids.length) {
      const { data, error } = await supabase.from('oples').select('*').in('id', ids);
      if (error) return { linhas: [], erro: error.message };
      baixadas = (data || []) as Opl[];
    }
    filaGuardada.current = atualizarGuardadas(marcas, filaGuardada.current, baixadas);
    return { linhas: montarFila(filaGuardada.current, STATUS_DE_SEPARACAO), erro: '' };
  };

  // item 3.4: metade dos kits dos últimos 30 dias fechou em até tantas horas úteis (o banco anota o tempo de cada um). Leitura que falha deixa o painel com "—"
  const lerTempoDoKit = async () => {
    const { data, error } = await supabase.from('oples').select('tempo_almoxarifado_horas').gte('data_recebimento_almox', desdeDoIndicadorDoAlmox()).not('tempo_almoxarifado_horas', 'is', null).limit(1000);
    if (error) { setKitEmHoras(null); return; }
    setKitEmHoras(medianaDosKits(data || []));
  };

  const fetchAll = async (silent=false, segurarNovas=false) => {
    if (!silent) filaGuardada.current = new Map();   // "Tentar de novo" e a primeira leitura trazem tudo
    if (!silent && cap.temPainelDoDia) void lerTempoDoKit();
    if (!silent) setLoading(true);
    const mapa = await indicePendencias();
    setPendPorOp(mapa);
    setPendNaoLidas(mapa.falhas || []);
    const { linhas: data, erro: erroOpls } = await lerFila();
    // se a leitura falhou, fica a lista que já estava na tela (em vez de esvaziar e dizer "nenhuma OP aguardando")
    if (erroOpls) { setErroLeitura(erroOpls); if (!silent) setLoading(false); return; }
    setErroLeitura('');
    setCicloDaFila(n => n + 1);
    // cada setor vê só as OPs que são dele (22/10/2026): rádio em envio é do Telecom, o resto do Almoxarifado (SeparacaoEnvio.ts)
    // (venda composta, T3, 22/10/2026: a OP entra na fila dos dois setores até cada um embalar a sua parte; quem já embalou a dele vê a OP no painel "aguardando o outro setor")
    const daFila = (data || []).filter(o => estaNaFilaDe(o, setor));
    const novas = segurarNovas ? daFila.filter(o => !idsNaTela.current.has(String(o.id))) : [];
    // sem nenhuma linha antiga para proteger, mostra tudo de uma vez
    const segura = novas.length > 0 && novas.length < daFila.length;
    const mostrar = segura ? daFila.filter(o => idsNaTela.current.has(String(o.id))) : daFila;
    idsNaTela.current = new Set(mostrar.map(o => String(o.id)));
    setOpls(mostrar);
    setOpsNovas(segura ? novas : []);
    // sinal de estoque: leitura recusada deixa o que já estava na tela e avisa que não conferiu (nunca vale como "o estoque cobre")
    if (cap.temEstoque) { const sinal = await lerSinaisDeEstoque(mostrar, !cap.temEstoque); if (sinal.erro) setErroSinalEstoque(explicarErroDoBanco({ message: sinal.erro })); else { setErroSinalEstoque(''); setSinaisEstoque(sinal.mapa); } }
    // 2.3: o pedido de compra que já saiu pela falta de cada OP (uma leitura para a tela toda); leitura recusada deixa o que estava e a faixa diz que não conferiu
    if (cap.temEstoque) { const ag = await lerAguardandoDasOps(mostrar, hojeISO()); if (ag.erro) setErroAguardando(explicarErroDoBanco({ message: ag.erro })); else { setErroAguardando(''); setAguardandoPorOp(ag.mapa); } }
    setAguardandoOutro((data || []).filter(o => aguardaOutroSetor(o, setor)));
    // remessas ativas das Vendas para Envio da fila; leitura que falha deixa a que já estava na tela (a lista de OPs não depende disto)
    const rem = await lerRemessasAtivasDe(daFila.filter(o => o.tipo_projeto === TIPO_VENDA_ENVIO).map(o => o.id));
    if (!rem.erro) setRemessasPorOp(rem.porOp);
    // leitura de complementos que falha deixa o que já estava na tela (sem eles o "falta enviar" ficaria maior do que é)
    const comp = await lerComplementosAtivosDe(daFila.filter(o => o.tipo_projeto === TIPO_VENDA_ENVIO).map(o => o.id));
    if (!comp.erro) setComplementosPorOp(comp.porOp);

    // O painel de recebimento lista TODA OP com material esperando conferência,
    // inclusive as que ainda estão na fila de kiting aqui em cima.
    //
    // Antes ele excluía quem estava na lista de kiting, para não repetir a OP
    // na tela. Só que isso criava um beco sem saída (caso da A1656.2609, em
    // 24/09/2026): a OP em "Aguardando Almox" ficava de fora do painel, e o
    // único lugar de confirmar o recebimento era o checklist dentro do modal
    // de kiting — que não abre, porque o botão KITING 100% fica desabilitado
    // exatamente enquanto o material não é recebido. O chicote ficava pronto,
    // e ninguém tinha onde dizer que ele chegou.
    //
    // Aparecer nos dois lugares é de propósito: em cima é a fila de separar,
    // aqui embaixo é o que dá para resolver agora.
    // 14/12/2026: o PCP avisou que a pendência foi sanada, mas a OP já saiu da fila (está na produção ou adiante): o kit ainda precisa ser conferido para o estoque baixar
    const { data: sanadas, error: erroAviso } = await supabase.from('oples').select('*')
      .in('status_almox', PENDENCIAS_DO_KIT).like('obs_almox', MARCA_DO_PCP + '%')
      .not('status_geral', 'in', '(' + [...STATUS_DE_SEPARACAO, ...ETAPAS_SEM_KIT].map(s => '"' + s + '"').join(',') + ')');
    // leitura recusada não vale como "nenhum aviso": fica a lista de antes e a faixa vermelha diz que não conferiu
    if (erroAviso) setErroSanadas(explicarErroDoBanco(erroAviso));
    else { setErroSanadas(''); setOplsSanadas((sanadas || []).filter(o => foiAvisado(o) && (setoresDaSeparacao(o) as string[]).includes(setor))); }

    let pendAlmox: Opl[] = [];
    const ids = !cap.cuidaDoMaterial ? [] : [...mapa.keys()];   // o painel de recebimento de pendência (fabricação/compra) é do Almoxarifado
    if (ids.length) {
      const { data: pend, error: erroPend } = await supabase.from('oples')
        .select('id,opl,cliente_nome,modelo,status_geral,pendencias_kit')
        .in('id', ids)
        .not('status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")');
      if (erroPend) { setErroLeitura(erroPend.message); if (!silent) setLoading(false); return; }
      pendAlmox = (pend || []).filter(o => travaRecebimento(mapa.get(String(o.id)) || [], o).length);
      setOplsPendenciaAlmox(pendAlmox);
    } else {
      setOplsPendenciaAlmox([]);
    }
    // Onda 0, item 0.6 (11/12/2026): OPs cujo kit fechou com a baixa do estoque falhando (a marca fica em kit_conferencia.baixa_pendente): vermelho no topo até alguém refazer a baixa.
    // Leitura recusada NÃO vale como "nenhuma": a faixa diz que não conseguiu conferir. O Telecom não tem estoque. (A tabela é pequena; a consulta roda junto da atualização da fila.)
    if (cap.temEstoque) {
      const { data: comBaixa, error: erroBx } = await supabase.from('oples').select('id,opl,cliente_nome,status_geral,kit_conferencia')
        .not('kit_conferencia->baixa_pendente', 'is', null)
        .not('status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")');
      if (erroBx) setErroBaixas(explicarErroDoBanco(erroBx));
      else { setErroBaixas(''); setBaixasAFazer(((comBaixa || []) as unknown as Opl[]).filter(o => baixaPendenteDaOp(o))); }
    }
    // o aviso vale para as OPs que estão com este setor (a fila, as que esperam o outro setor e as que já saíram mas ainda pedem o "Recebi"); leitura que falha não mostra nada
    // (melhor calar que repetir o mesmo aviso a cada abertura), e a pessoa continua vendo a pendência na própria linha da OP
    try {
      const doSetor = [...daFila, ...(data || []).filter(o => aguardaOutroSetor(o, setor)), ...(!cap.cuidaDoMaterial ? [] : pendAlmox)];
      const unicas = [...new Map(doSetor.map(o => [String(o.id), o])).values()];
      const vistos = await lerVistos(chaveDoUsuario(currentUser));
      if (vistos.erro) console.error('Avisos de pendência sanada (leitura dos já vistos):', vistos.erro);
      else if (!document.querySelector('.modal-overlay')) setAvisosSanados(pendenciasSanadas(mapa, unicas, vistos.ids));   // com janela aberta, espera a próxima atualização (item 1.6)
    } catch (e) { console.error('Avisos de pendência sanada:', e); }
    if (!silent) setLoading(false);
  };

  const setAlmox = async (opl: Opl, statusAlmox: string, statusGeral: string, obs='', extra={}) => {
    if (await barradaPorPausa([opl])) return false;
    const agora = new Date().toISOString();
    let alterar = supabase.from('oples').update({
      status_almox: statusAlmox,
      status_geral: statusGeral,
      obs_almox: obs,
      data_kiting: agora,
      responsavel_almox: currentUser?.nome,
      ...extra,
    }).eq('id', opl.id);
    // Onda 0, item 0.2 (11/12/2026): só grava se a OP ainda está na etapa que a tela mostrava, e confere a linha devolvida (o banco responde "ok, 0 linhas" a uma gravação que não pegou).
    // Sem isso, uma OP cancelada, pausada ou de fluxo trocado com a janela aberta era sobrescrita e a tela dizia que deu certo.
    if (deveConferirEtapa(opl.status_geral)) alterar = alterar.eq('status_geral', opl.status_geral);
    const { data: gravadas, error: erroOp } = await alterar.select('id');
    // Etapa 7.50 (06/10/2026): a gravação recusada seguia como se tivesse dado certo (aviso no WhatsApp, janela fechada, "Kit 100%"
    // dito na tela com a OP parada no banco). Agora devolve false e quem chamou para; o estoque já baixado não duplica ao repetir
    // (a baixa trabalha por diferença).
    if (erroOp) { alert(`Não foi possível atualizar a OP ${opl.opl}: ${explicarErroDoBanco(erroOp)}`); return false; }
    if (!gravadas?.length) { mostrarAviso(FRASE_OP_MUDOU(opl.opl), 'erro'); fetchAll(true); return false; }
    logChange({ module: modulo, entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { status_almox: opl.status_almox, status_geral: opl.status_geral, obs_almox: opl.obs_almox },
      newRow: { status_almox: statusAlmox, status_geral: statusGeral, obs_almox: obs }, user: currentUser });
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor,
      evento: `${cap.nomeDaSeparacao}: ${statusAlmox}${obs ? ' — '+obs : ''}`,
      status_anterior: opl.status_geral, status_novo: statusGeral,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }]);
    if (erroLog) mostrarAviso(`A OP ${opl.opl} foi atualizada, mas o histórico de movimentação não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
    return true;
  };

  /** Onda 0, item 0.2: antes de mexer no estoque ou gravar qualquer coisa, relê a etapa da OP. Se mudou (cancelada, pausada, fluxo trocado, excluída), nada é feito. */
  const etapaConfere = async (o: Opl): Promise<boolean> => {
    if (!deveConferirEtapa(o.status_geral)) return true;
    const { data, error } = await supabase.from('oples').select('status_geral').eq('id', o.id).maybeSingle();
    if (error) { mostrarAviso(`Não foi possível conferir a etapa da OP ${o.opl} agora: ${explicarErroDoBanco(error)}. Nada foi gravado; tente de novo.`, 'erro'); return false; }
    if (!data || data.status_geral !== o.status_geral) { mostrarAviso(FRASE_OP_MUDOU(o.opl), 'erro'); fetchAll(true); return false; }
    return true;
  };

  /** O recado ao andamento da OP (o vendedor lê aqui): antes o erro era engolido e a tela dizia que o recado foi dado. */
  const gravarRecado = async (o: { opl: string }, texto: string) => {
    const { error } = await supabase.from('op_acompanhamentos').insert({
      referencia_id: o.opl, referencia_tipo: 'op', referencia_desc: `OP ${o.opl}`, setor, texto,
      usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema', criado_em: new Date().toISOString(),
    });
    if (error) mostrarAviso(`O recado ao andamento da OP ${o.opl} não foi gravado (${explicarErroDoBanco(error)}); avise o vendedor por outro meio.`, 'atencao');
  };

  /** 4.5 (15/12/2026): o pedido de frete abriu, então a Logística é avisada na caixa de Menções (quem recebe e o texto: FreteNovoAviso.ts). Falha do aviso nunca desfaz o pedido: vira aviso na tela. */
  const avisarLogisticaDoFreteNovo = async (op: Opl, payload: Record<string, unknown>, remessa: number | null) => {
    const r = await avisarLogisticaDoFrete({ op, usuario: currentUser, setorOrigem: setor, carga: { volumes: payload.quantidade_volumes, pesoKg: payload.peso_total, destino: payload.destino, dataPrevista: payload.data_prevista, remessa } });
    if (r.erro) mostrarAviso(`O pedido de frete da OP ${op.opl} abriu, mas a Logística não foi avisada: ${r.erro}`, 'atencao');
  };

  /** O pedido que faltava foi aberto pela faixa permanente (FreteSemPedidoTela.tsx): fica no histórico da OP e a Logística é avisada. */
  const aoAbrirPedidoQueFaltava = async (op: Opl, pedido: PedidoQueFaltava) => {
    const { error } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: op.id, numero_opl: op.opl, setor,
      evento: 'Pedido de frete aberto: a OP esperava cotação sem nenhum pedido na Logística',
      status_anterior: op.status_geral, status_novo: op.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
    }]);
    if (error) mostrarAviso(`O pedido de frete da OP ${op.opl} abriu, mas o histórico de movimentação não foi gravado: ${explicarErroDoBanco(error)}`, 'atencao');
    await avisarLogisticaDoFreteNovo(op, pedido, null);
  };

  /** Onda 0, item 0.4: tenta de novo abrir o pedido de frete que não abriu. Antes de inserir, confere se ele não abriu mesmo (resposta perdida): nunca abre dois. */
  const abrirFreteDeNovo = (f: FretePorAbrir) => rodarUmaVez(trava, 'frete-' + f.opId, async () => {
    const { data: jaTem, error: erroConf } = await supabase.from('pcp_fretes').select('id').eq('vinculo_id', f.opId).eq('vinculo_desc', String(f.payload.vinculo_desc ?? '')).neq('status', 'Cancelado').limit(1);
    if (erroConf) { mostrarAviso(`Não foi possível conferir se o frete da OP ${f.numeroOp} já abriu: ${explicarErroDoBanco(erroConf)}. Tente de novo.`, 'erro'); return; }
    let freteId: string | null = jaTem?.[0]?.id ?? null;
    if (!freteId) {
      const { data, error } = await supabase.from('pcp_fretes').insert([f.payload as never]).select('id');
      if (error || !data?.[0]?.id) {
        const motivo = explicarErroDoBanco(error) || 'sem resposta do banco';
        setFretesPorAbrir(l => fretesQueSobram(l, f.opId, false, motivo));
        mostrarAviso(`Não foi possível abrir o pedido de frete da OP ${f.numeroOp}: ${motivo}.`, 'erro');
        return;
      }
      freteId = data[0].id;
      await avisarLogisticaDoFreteNovo({ id: f.opId, opl: f.numeroOp }, f.payload, f.numeroRemessa);
    }
    if (f.remessaId) {
      const { error: erroLig } = await supabase.from('op_remessas').update({ frete_id: freteId }).eq('id', f.remessaId);
      if (erroLig) mostrarAviso(`O frete foi aberto, mas não consegui ligá-lo à remessa (${explicarErroDoBanco(erroLig)}).`, 'atencao');
    }
    setFretesPorAbrir(l => fretesQueSobram(l, f.opId, true));
    mostrarAviso(`Pedido de frete da OP ${f.numeroOp} aberto: a Logística já pode cotar.`, 'ok');
  }, setEmCurso);

  /** Onda 0, item 0.6 (decisão D1): refaz a baixa do estoque de uma OP cujo kit fechou com a baixa falhando. É seguro repetir: a baixa trabalha por diferença (o que já baixou não baixa de novo). */
  const refazerABaixa = (o: Opl) => rodarUmaVez(trava, 'baixa-' + o.id, async () => {
    if (await barradaPorPausa([o])) return;
    const { data, error } = await supabase.from('oples').select('id,opl,status_geral,kit_conferencia').eq('id', o.id).maybeSingle();
    if (error || !data) { mostrarAviso(`Não foi possível reler a OP ${o.opl} para refazer a baixa: ${error ? explicarErroDoBanco(error) : 'a OP não foi encontrada'}.`, 'erro'); return; }
    const reg = data.kit_conferencia as { linhas?: unknown[] } | null;
    if (!baixaPendenteDaOp(data)) { mostrarAviso(`A OP ${o.opl} já não tem baixa de estoque pendente. A lista foi atualizada.`, 'ok'); fetchAll(true); return; }
    const linhas = (reg?.linhas || []) as Parameters<typeof baixarKitDaOp>[0]['linhas'];
    const baixa = await baixarKitDaOp({ opl: data as unknown as Opl, linhas, currentUser });
    const agoraISO = new Date().toISOString();
    const novoRegistro = baixaFalhou(baixa)
      ? comMarcaDaBaixa({ kit_conferencia: semMarcaDaBaixa(reg) }, baixa, agoraISO, currentUser?.nome).kit_conferencia
      : semMarcaDaBaixa(reg);
    const { data: gravadas, error: erroGrava } = await supabase.from('oples').update({ kit_conferencia: novoRegistro }).eq('id', o.id).select('id');
    if (erroGrava || !gravadas?.length) {
      mostrarAviso(`A baixa foi tentada, mas não foi possível atualizar a marca da OP ${o.opl}: ${erroGrava ? explicarErroDoBanco(erroGrava) : 'a OP não foi encontrada'}. Clique em "Refazer a baixa" de novo (o estoque não baixa duas vezes).`, 'erro');
      return;
    }
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: o.id, numero_opl: o.opl, setor,
      evento: baixaFalhou(baixa) ? `Baixa do estoque refeita, mas ainda com falha: ${baixa.erros.join(' · ')}` : 'Baixa do estoque refeita com sucesso (o kit já estava fechado)',
      status_anterior: data.status_geral, status_novo: data.status_geral, usuario_nome: currentUser?.nome, data_hora: agoraISO,
    }]);
    if (erroLog) mostrarAviso(`A baixa foi refeita, mas o histórico de movimentação da OP ${o.opl} não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
    if (baixaFalhou(baixa)) mostrarAviso(avisoDaBaixa(baixa, o.opl), 'erro');
    else mostrarAviso(`Baixa do estoque da OP ${o.opl} refeita com sucesso. ${textoDaBaixa(baixa)}`, 'ok');
    fetchAll(true);
  }, setEmCurso);

  // ── Embalagem (Fase 2) ─────────────────────────────────────────────────────
  // Só para OP de fluxo "envio": não vai pra Produção, vai ser embalada e
  // enviada. Aqui o Almoxarifado fecha a caixa (peso/medidas/volumes) e isso
  // CRIA a solicitação de frete em pcp_fretes — que é o que faltava pro módulo
  // de Fretes (existe desde ago/2026 e estava com 0 linhas) ser alimentado.
  const [modalEmbalagem, setModalEmbalagem] = useState<Opl | null>(null);
  const [embForm, setEmbForm] = useState<ItemE>({});
  const [salvandoEmb, setSalvandoEmb] = useState(false);
  const gravandoEmb = salvandoEmb || ocupado('embalar');
  // 07/12/2026: fotos da mercadoria (opcionais). Sobem só depois de o envio estar registrado: foto que falha nunca trava a embalagem.
  const [fotosEnvio, setFotosEnvio] = useState<File[]>([]);
  // 4.4 (15/12/2026): o vermelho nos itens que ficaram em zero só acende DEPOIS de uma tentativa de confirmar o kit (SeparacaoNeutra.ts)
  const [tentouConfirmar, setTentouConfirmar] = useState(false);
  // 4.1: o destino fica recolhido quando está completo (null = automático; true/false = a pessoa abriu ou recolheu)
  const [destinoEscolhido, setDestinoEscolhido] = useState<boolean | null>(null);
  // 4.3 (15/12/2026): a última embalagem confirmada de uma unidade do mesmo lote, oferecida na próxima (UltimaEmbalagem.ts)
  const [ultimaEmb, setUltimaEmb] = useState<EmbalagemGuardada | null>(null);
  const subirFotosDoEnvio = async (o: Opl, rotulo?: string) => {
    if (!fotosEnvio.length) return;
    const falha = await enviarFotosDoEnvio({ id: o.id, opl: o.opl }, fotosEnvio, { setor, usuario: currentUser, rotulo });
    setFotosEnvio([]);
    if (falha) alert(falha);
  };
  // Endereço de entrega (pedido do usuário em 26/11/2026): quem preenche e corrige é o COMERCIAL; o Almoxarifado e o Telecom só consultam.
  // Aqui fica o estado do botão "Avisar o Comercial" (enviando / o que já foi avisado) — zerado a cada vez que a janela abre.
  const [avisoComercial, setAvisoComercial] = useState<{ enviando: boolean; feito: string; erro: string }>({ enviando: false, feito: '', erro: '' });

  // Venda para Envio: seriais ACN produto a produto, linha a linha (decidido
  // com o usuário em 13/09). Não conclui sem pelo menos um serial por unidade
  // vendida. Guardado em oples.seriais_itens e repetido em texto em
  // seriais_equipamentos (e-mail ao Fiscal e telas antigas leem esse).
  const ehVendaEnvioOp = (o: Opl) => o?.tipo_projeto === TIPO_VENDA_ENVIO;
  // "Venda para Envio" vale como envio mesmo sem o campo Fluxo de Entrega preenchido
  const ehEnvio = (o: Opl) => soEnvio(fluxoEfetivo(o?.tipo_projeto, o?.fluxo_entrega));
  // a OP já teve remessa? então o botão é o da próxima (fatia 5, 14/10/2026)
  // O que ainda falta enviar da OP (itens que faltaram nas remessas, menos os complementos) e se só resta isso (todas as unidades já saíram): nesse caso a ação da fila é o complemento, não uma nova embalagem
  const pendenteDe = (o: Opl) => pendenteDaOp(remessasPorOp.get(String(o?.id)) || [], complementosPorOp.get(String(o?.id)) || []);
  const soComplemento = (o: Opl) => o?.tipo_projeto === TIPO_VENDA_ENVIO && (remessasPorOp.get(String(o?.id)) || []).length > 0 && saldoDeUnidades(o, remessasPorOp.get(String(o?.id)) || []) === 0 && pendenteDe(o).length > 0;
  const rotuloEmbalar = (o: Opl) => soComplemento(o) ? 'REGISTRAR COMPLEMENTO' : (remessasPorOp.get(String(o?.id)) || []).length ? 'EMBALAR PRÓXIMA REMESSA' : 'EMBALAR E ENVIAR';
  const abrirComplemento = async (o: Opl) => {
    const r = await lerRemessas(o.id);
    if (r.erro) { mostrarAviso(`Não consegui ler as remessas desta OP (${r.erro}). Tente de novo.`, 'atencao'); return; }
    setModalComplemento({ opl: o, remessas: r.remessas });
  };
  const acaoEmbalar = (o: Opl) => soComplemento(o) ? abrirComplemento(o) : abrirModalEmbalagem(o);
  const linhasSeriaisIniciais = (o: Opl) => {
    if (Array.isArray(o?.seriais_itens) && o.seriais_itens.length) return o.seriais_itens.map((x) => ({ produto: x.produto || '', serial: x.serial || '' }));
    return Array.from({ length: Math.max(1, Number(o?.quantidade) || 1) }, () => ({ produto: '', serial: '' }));
  };
  const setLinhaSerial = (i: number, k: string, v: string) => setEmbForm((f) => ({ ...f, itens: f.itens.map((x: ItemE, j: number) => j === i ? { ...x, [k]: v } : x) }));
  // Colar do Excel: cada linha "produto<TAB>serial" (ou só o serial) preenche a partir da linha clicada
  const colarSeriais = (i: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const txt = e.clipboardData?.getData('text') || '';
    if (!txt.includes('\n') && !txt.includes('\t')) return;   // colagem simples: deixa o input tratar
    e.preventDefault();
    const linhas = txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const c = l.split('\t');
      return c.length > 1 ? { produto: c[0].trim(), serial: c.slice(1).join(' ').trim() } : { produto: '', serial: c[0].trim() };
    });
    setEmbForm((f) => {
      const itens = [...f.itens];
      linhas.forEach((l, k) => {
        const alvo = i + k;
        // lista pronta (27/10/2026): só se cola o serial nas linhas que existem; o produto é o da lista e não muda
        if (f.auto && !itens[alvo]) return;
        const atual = itens[alvo] || { produto: '', serial: '' };
        itens[alvo] = { ...atual, produto: f.auto ? atual.produto : (l.produto || atual.produto), serial: l.serial };
      });
      return { ...f, itens };
    });
  };

  // O CEP, a cidade e a UF da embalagem NÃO são mais preenchidos nem corrigidos aqui (pedido do usuário em 26/11/2026: "endereço de envio de material é o
  // Comercial que preenche e não Almoxarifado e Telecom"). Antes (01/10/2026, Etapa 7.13) o CEP digitado trocava a cidade e a UF e o ajuste ia só para o histórico, sem o
  // vendedor saber. Agora a janela só mostra o que a OP tem; o que falta trava a embalagem e o botão "Avisar o Comercial" leva o recado ao vendedor da OP.
  const avisarOComercial = async (faltas: string[]) => {
    if (avisoComercial.enviando || !modalEmbalagem) return;
    setAvisoComercial({ enviando: true, feito: '', erro: '' });
    const r = await avisarComercialDoEndereco({ op: modalEmbalagem, usuario: currentUser, faltas, setor });
    if (!r.ok) { setAvisoComercial({ enviando: false, feito: '', erro: r.erro || 'Não foi possível avisar o Comercial.' }); return; }
    setAvisoComercial({ enviando: false, erro: '', feito: `Aviso enviado para ${(r.avisados || []).join(', ')}.` + (r.semHistorico ? ` O recado não ficou no andamento da OP (${r.semHistorico}).` : '') });
  };

  // Seriais da embalagem de envio que NÃO é "Venda para Envio" (23/10/2026): com a lista de separação na tela, cada item tem o seu serial e a caixa de texto vira "outros seriais";
  // sem lista (kit já conferido antes), a caixa de texto continua sendo a única — como sempre foi.
  const seriaisDaEmbalagem = (f: ItemE) => (conferencia.length ? textoDosSeriais(conferencia, f.seriais) : String(f.seriais || '').trim());

  const abrirModalEmbalagem = async (opl: Opl) => {
    if (await barradaPorPausa([opl])) return;
    // venda composta (Telecom, T3, 22/10/2026): a BOM é do material de adaptação, então o checklist de separação é da parte do Almoxarifado; a do Telecom não tem checklist
    const composta = ehVendaComposta(opl);
    // se o kit já foi conferido (kiting em lote), não pede de novo
    const linhas = (opl.kit_conferencia || (composta && !cap.cuidaDoMaterial)) ? [] : conferenciaInicial(opl);
    setConferencia(linhas);
    setSaldosKit({});
    // Telecom (22/10/2026): o checklist de separação é o mesmo, mas sem estoque — não consulta saldo (sem saldo nenhuma linha fica travada) e, ao concluir, nada dá baixa
    if (linhas.length && cap.temEstoque) saldosDoKit({ opl, linhas }).then(setSaldosKit);
    // fatia 5 (14/10/2026): Venda para Envio pode sair em remessas. Lê as da OP; com remessas anteriores, a janela começa pelo SALDO (os seriais já enviados não voltam para a tela)
    // Venda composta não sai em remessas: cada setor embala a parte dele e o frete é um só (T3)
    let remessas: ItemE[] = []; let erroRem = '';
    if (ehVendaEnvioOp(opl) && !composta) { const r = await lerRemessas(opl.id); remessas = r.remessas; erroRem = r.erro || ''; }
    // E3: o que ainda falta enviar das remessas anteriores entra na conta de "a OP só sai com tudo completo"; leitura recusada trava a embalagem (não dá para fingir que nada falta)
    let comps: ItemE[] = [];
    if (ehVendaEnvioOp(opl) && !composta && remessas.length) { const c = await lerComplementos(opl.id); comps = c.complementos.filter(x => !x.cancelado); if (c.erro) erroRem = erroRem || `complementos: ${c.erro}`; }
    setComplementosDaOp(comps);
    setRemessasDaOp(remessas); setErroRemessas(erroRem);
    const saldo = ehVendaEnvioOp(opl) ? (composta ? unidadesDaOp(opl) : Math.max(1, saldoDeUnidades(opl, remessas))) : 0;
    const jaTemRemessa = remessas.some(r => !r.cancelada);
    // Lista de seriais pronta (pedido do usuário em 27/10/2026): entram sozinhos os itens vendidos com a marca "Tem serial" do Cadastro de itens (o Conjunto Elétrico não),
    // uma linha por unidade, e o Almoxarifado só digita o serial. Sem nenhum item marcado, ou com serial já gravado antes (kiting em lote), segue como sempre foi.
    let modeloSerial: ModeloSerial[] = [];
    if (ehVendaEnvioOp(opl)) {
      const m = await modeloDeSeriais(composta ? linhasDoSetor(opl, setor) : opl.itens_vendidos);
      if (m.erro) mostrarAviso(`Não consegui conferir quais itens têm número de série (${m.erro}). Informe produto e serial à mão.`, 'atencao');
      else modeloSerial = m.modelo;
    }
    const jaGuardados = Array.isArray(opl.seriais_itens) && opl.seriais_itens.length > 0;
    const listaPronta = modeloSerial.length > 0 && (jaTemRemessa || !jaGuardados);
    const jaSerial = jaTemRemessa ? jaSerializadoPorProduto(opl.seriais_itens) : {};
    const formInicial: ItemE = {
      auto: listaPronta, modeloSerial, jaSerial, totalSerial: unidadesDaOp(opl),
      itens: listaPronta ? linhasDeSerial(modeloSerial, saldo, unidadesDaOp(opl), jaSerial, [])
        : ehVendaEnvioOp(opl) && jaTemRemessa ? Array.from({ length: saldo }, () => ({ produto: '', serial: '' })) : linhasSeriaisIniciais(opl),
      unidades: ehVendaEnvioOp(opl) ? String(saldo) : '',   // o padrão é mandar tudo o que falta: quem envia de uma vez só não muda nada
      // E1 do envio parcial (03/11/2026): o dia real do envio (hoje; pode ser passado), o rastreio e os itens que ficaram faltando em cada kit
      data_envio: hojeISO(), rastreio: '', faltando: [],
      seriais: opl.seriais_equipamentos || '',
      caixas: [caixaVazia()],   // 03/11/2026: um volume por linha (peso e medidas de cada um); o total, a contagem e as medidas do maior saem daqui (VolumesDaEmbalagem.ts)
      peso_total: '', volumes: '1',
      altura: '', largura: '', comprimento: '',
      destino_cidade: opl.destino_cidade || '',
      destino_uf: opl.destino_uf || '',
      destino_cep: formatarCep(opl.destino_cep),
      // endereço completo que o vendedor informou ao gerar a OP (15/10/2026); o Almoxarifado confere e, se preciso, ajusta — e o ajuste fica no histórico
      destino_logradouro: opl.destino_logradouro || '', destino_numero: opl.destino_numero || '', destino_bairro: opl.destino_bairro || '',
      destino_complemento: opl.destino_complemento || '', destino_destinatario: opl.destino_destinatario || '', destino_telefone: opl.destino_telefone || '',
      // CIF/FOB decide se esta OP abre cotação de frete ou vai direto para o
      // Comercial. Quando a OP chega aqui sem resposta, é aqui que ela é dada
      // — antes seguia calada como CIF (regra do usuário em 24/09/2026).
      frete_responsavel: opl.frete_responsavel || '',
      // 4.6: no FOB, o dia combinado para o cliente retirar e quem retira (os dois opcionais)
      retirada_combinada_para: '', retirada_quem_retira: '',
      observacoes: '',
    };
    setEmbForm(formInicial);
    retratoEmb.current = retratoDaEmbalagem(linhas, formInicial, 0);
    setAvisoComercial({ enviando: false, feito: '', erro: '' });
    setFotosEnvio([]);
    setTentouConfirmar(false);
    setDestinoEscolhido(null);
    setUltimaEmb(lerGuardada());
    setModalEmbalagem(opl);
  };

  // Onda 0, item 0.3: a janela de embalar tem peso, medidas, seriais e fotos; clicar fora dela fechava tudo sem perguntar. Agora só o "Cancelar" fecha, e pergunta se a janela foi mexida.
  const fecharEmbalagem = async () => {
    if (retratoDaEmbalagem(conferencia, embForm, fotosEnvio.length) !== retratoEmb.current
      && !await confirmar('Fechar sem gravar?\n\nO que foi digitado nesta janela (volumes, peso, medidas, seriais, observações, fotos) será perdido.')) return;
    setModalEmbalagem(null);
  };

  /** 4.3: põe na janela o peso e as medidas da embalagem anterior do lote. Se a pessoa já digitou algo, pergunta antes (não se sobrescreve o que ela começou). Só os volumes: série, observação e fotos são de cada unidade. */
  const repetirEmbalagem = async () => {
    if (!ultimaEmb) return;
    if (embalagemJaMexida(caixasDoForm(embForm)) && !await confirmar('Já há volumes digitados nesta janela.\n\nSubstituir pelos da embalagem da OP ' + ultimaEmb.opl + '?')) return;
    setEmbForm((f) => ({ ...f, caixas: caixasParaRepetir(ultimaEmb) }));
  };

  /** 4.6 (15/12/2026): a embalagem do FOB acabou de ser gravada: abre a linha "aguardando retirada" (com o dia e quem retira, se digitados). Nunca desfaz a embalagem: a falha vira aviso vermelho. */
  const abrirRetiradaDoFobNaEmbalagem = async (o: Opl, f: ItemE, remessaId: string | null, volumes: number | null) => {
    const falha = await abrirRetiradaDoFob(
      { opl_id: String(o.id), remessa_id: remessaId },
      { combinada_para: String(f.retirada_combinada_para || ''), quem_retira: String(f.retirada_quem_retira || ''), volumes_embalados: volumes && volumes >= 1 ? String(volumes) : '' },
    );
    if (falha) mostrarAviso(`A embalagem da OP ${o.opl} foi gravada, mas não consegui abrir o registro de retirada pelo cliente. Motivo: ${falha.replace(/\.$/, '')}. Avise a TI: a retirada não vai aparecer em Fretes › Retiradas.`, 'erro');
  };
  const fraseDaRetiradaDoFob = (f: ItemE): string => fraseDaCombinacao({ combinada_para: String(f.retirada_combinada_para || ''), quem_retira: String(f.retirada_quem_retira || '') });

  /** A OP FOB da saída conjunta acabou de ser embalada (a embalagem já está gravada): avisa o banco, que a deixa esperando o grupo, ou solta o grupo inteiro se era a última.
   *  Devolve a frase para quem embalou. Se o banco recusar, a OP fica com o kit fechado e o botão "CONCLUIR NA SAÍDA CONJUNTA" da fila tenta de novo. */
  const avisarEmbaladaNoGrupo = async (o: Opl): Promise<string> => {
    const r = await marcarEmbaladaNaSaida(String(o.id));
    if (!r.ok) return `A embalagem da OP ${o.opl} foi gravada, mas não consegui avisar a saída conjunta (${r.erro}). Use "CONCLUIR NA SAÍDA CONJUNTA" na fila para tentar de novo.`;
    const d = r.dados as ResultadoDaEmbalada;
    return d.saiu
      ? `Embalagem registrada. Era a última OP da saída conjunta ${d.numero}: ${(d.liberadas || []).join(', ')} seguiram juntas para a liberação comercial.`
      : `Embalagem registrada. A OP ${o.opl} sai no mesmo dia que as outras OPs da saída conjunta ${d.numero}: ela fica embalada esperando o grupo${d.pendentes ? ` (faltam: ${d.pendentes})` : ''}.`;
  };
  const concluirNaSaidaConjunta = async (o: Opl) => {
    const frase = await avisarEmbaladaNoGrupo(o);
    mostrarAviso(frase, frase.startsWith('A embalagem') ? 'erro' : 'ok');
    fetchAll();
  };

  // ── Venda composta, fatia T3 (22/10/2026): uma OP, duas separações, um só frete ─────────────────────────────────────────────────────────────────────────────────
  // Cada setor embala a parte dele (as linhas vendidas dele). A parte é gravada em oples.envio_partes pela função do banco `oples_gravar_parte_envio` (uma gravação só, com a linha travada:
  // os dois podem embalar ao mesmo tempo sem um apagar a parte do outro); a resposta traz as partes de agora e é ela que diz quem é o ÚLTIMO. Quem não é o último deixa a OP "aguardando o
  // outro setor" (ela some da fila dele); o último abre o frete único — peso e volumes somados, as medidas de cada caixa descritas (decidido com o usuário em 22/10/2026) — e a OP segue como hoje.
  const concluirParteDaVendaComposta = async (f: ItemE, itensSeriais: ItemE[]) => {
    const opl = modalEmbalagem!; const outro = outroSetor(setor); const agora = new Date().toISOString();
    const vendaEnvio = ehVendaEnvioOp(opl!);
    const num = (v: unknown) => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
    const freteComCliente = f.frete_responsavel === 'FOB';
    setSalvandoEmb(true);
    // 1) o material do checklist (só a parte do Almoxarifado tem) dá baixa no estoque; a baixa trabalha por diferença, então repetir não conta duas vezes
    const difEmb = divergencias(conferencia).length ? 'Diferença com a BOM — ' + resumoDivergencias(conferencia) : '';
    const baixaEmb = conferencia.length && cap.temEstoque ? await baixarKitDaOp({ opl, linhas: conferencia, currentUser }) : null;
    const obsEmb = [f.observacoes, difEmb, textoDaBaixa(baixaEmb)].filter(Boolean).join(' · ');
    // 2) grava a parte deste setor
    const parte = {
      concluida_em: agora, por: currentUser?.nome || null,
      seriais: vendaEnvio ? itensSeriais.map((x) => `${x.produto}: ${x.serial}`).join('\n') : seriaisDaEmbalagem(f),
      ...(vendaEnvio ? { seriais_itens: itensSeriais } : {}),
      peso_total: num(f.peso_total), volumes: f.volumes === '' ? null : parseInt(f.volumes, 10),
      altura: num(f.altura), largura: num(f.largura), comprimento: num(f.comprimento),
      caixas: caixasDoForm(f),   // cada volume com o seu peso e as suas medidas (o total e as medidas do maior seguem nas colunas de cima)
      observacoes: f.observacoes || null,
    };
    const { data: partes, error: erroParte } = await supabase.rpc('oples_gravar_parte_envio', { p_id: opl!.id, p_setor: setor, p_parte: parte });
    if (erroParte || !partes) {
      setSalvandoEmb(false);
      alert(`Não foi possível gravar a parte do ${setor} da OP ${opl!.opl}: ${erroParte ? explicarErroDoBanco(erroParte) : 'sem resposta'}\n\nNada foi enviado; tente de novo (o estoque já baixado não baixa duas vezes).`);
      return;
    }
    const ultima = !!partes[outro]?.concluida_em;
    // 3) dados da OP comuns aos dois casos: destino, quem paga o frete, conferência do kit e os seriais das duas partes juntos
    const serialTexto = SETORES_DE_SEPARACAO.map(s => partes[s]?.seriais).filter(Boolean).join('\n');
    const serialItens = SETORES_DE_SEPARACAO.reduce((acc, s) => mesclarSeriais(acc, partes[s]?.seriais_itens || []), [] as Livre[]);
    const extraOp = comMarcaDaBaixa({
      ...(conferencia.length ? { kit_conferencia: registroConferencia(conferencia, currentUser, false, vendaEnvio ? '' : f.seriais) } : {}),
      seriais_equipamentos: serialTexto,
      ...(vendaEnvio ? { seriais_itens: serialItens } : {}),
      destino_cidade: f.destino_cidade.trim(), destino_uf: f.destino_uf, destino_cep: formatarCep(f.destino_cep),
      destino_logradouro: f.destino_logradouro?.trim() || null, destino_numero: f.destino_numero?.trim() || null, destino_bairro: f.destino_bairro?.trim() || null,
      destino_complemento: f.destino_complemento?.trim() || null, destino_destinatario: f.destino_destinatario?.trim() || null, destino_telefone: f.destino_telefone?.trim() || null,
      frete_responsavel: f.frete_responsavel,
    }, baixaEmb, new Date().toISOString(), currentUser?.nome);
    const destinoTxt = [f.destino_cidade, f.destino_uf].filter(Boolean).join('/');
    const registrarRecado = async (texto: string, assunto: string) => {
      await gravarRecado(opl!, texto);
      await notificarEnvolvidosOp({ ref: opl!.opl, texto, assunto, autorId: currentUser?.id ? String(currentUser.id) : null, autorNome: currentUser?.nome || null });
    };

    if (!ultima) {
      // 4a) primeira parte a ficar pronta: a OP não anda; só recebe a parte, o destino e os seriais, e fica "aguardando o outro setor"
      const { error: erroOp } = await supabase.from('oples').update({ obs_almox: obsEmb, responsavel_almox: currentUser?.nome, ...extraOp }).eq('id', opl!.id);
      if (erroOp) {
        setSalvandoEmb(false); fetchAll();
        alert(`A parte do ${setor} foi gravada, mas os dados da OP ${opl!.opl} não foram atualizados: ${explicarErroDoBanco(erroOp)}\n\nA OP está em "aguardando o ${outro}"; use "Refazer a parte" se quiser embalar de novo.`);
        return;
      }
      logChange({ module: modulo, entityType: 'oples', entityId: opl!.id, changeType: 'UPDATE', oldRow: { envio_partes: opl!.envio_partes }, newRow: { envio_partes: partes }, user: currentUser });
      const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: opl!.id, numero_opl: opl!.opl, setor,
        evento: `Parte do ${setor} embalada (${f.volumes || 1} volume(s), ${f.peso_total} kg) — a OP espera o ${outro}; o frete único abre quando ele terminar`,
        status_anterior: opl!.status_geral, status_novo: opl!.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
      }]);
      if (erroLog) mostrarAviso(`A parte foi registrada, mas o histórico de movimentação da OP ${opl!.opl} não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
      await registrarRecado(`Parte do ${setor} embalada: ${f.volumes || 1} volume(s), ${f.peso_total} kg. A OP espera o ${outro} para abrir o frete único.`, 'Parte da venda embalada');
      await subirFotosDoEnvio(opl, `Parte do ${setor}`);
      setSalvandoEmb(false);
      if (baixaFalhou(baixaEmb)) mostrarAviso(avisoDaBaixa(baixaEmb, opl!.opl), 'erro');
      alert(`Parte do ${setor} registrada. A OP ${opl!.opl} sai da sua fila e espera o ${outro}; o frete único abre quando ele terminar.`);
      guardarDepoisDeEmbalar(opl!.opl, caixasDoForm(embForm));   // 4.3
      setModalEmbalagem(null); fetchAll();
      return;
    }

    // 4b) a última parte: as caixas de cada setor viram UM pedido de frete (peso e volumes somados; as medidas de cada caixa descritas; nas três colunas vão as da caixa maior)
    const caixas = SETORES_DE_SEPARACAO.map(s => ({ s, p: partes[s] })).filter(c => c.p);
    const soma = (k: string) => caixas.reduce((t, c) => t + (Number(c.p[k]) || 0), 0);
    const pesoTotal = soma('peso_total'); const volumesTotal = soma('volumes') || null;
    const volumeCm3 = (p: ItemE) => (Number(p.altura) || 0) * (Number(p.largura) || 0) * (Number(p.comprimento) || 0);
    const maior = [...caixas].sort((a, b) => volumeCm3(b.p) - volumeCm3(a.p))[0].p;
    const fmtN = (v: unknown) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    const descCaixas = caixas.map(c => (Array.isArray(c.p.caixas) && c.p.caixas.length > 1
      ? `Caixas ${c.s} (${c.p.caixas.length} volumes): ${descricaoDasCaixas(c.p.caixas)}`   // 03/11/2026: cada volume com as suas medidas
      : `Caixa ${c.s}: ${fmtN(c.p.altura)} × ${fmtN(c.p.largura)} × ${fmtN(c.p.comprimento)} cm, ${fmtN(c.p.peso_total)} kg, ${c.p.volumes || 1} volume(s)`)).join(' · ');
    const obsFrete = [descCaixas, ...caixas.map(c => c.p.observacoes && `${c.s}: ${c.p.observacoes}`)].filter(Boolean).join(' · ');
    // saída conjunta (11/12/2026): com frete do cliente, a OP do grupo não segue sozinha: fica embalada esperando o grupo
    const seguraNoGrupo = !!opl!.saida_conjunta_id && freteComCliente;
    const statusDepois = seguraNoGrupo ? String(opl!.status_geral) : freteComCliente ? statusDeLiberacaoComercial(opl) : 'Aguardando Cotacao Frete';
    const gravouOp = await setAlmox(opl!, 'Kit OK', statusDepois, obsEmb, extraOp);
    if (!gravouOp) {
      setSalvandoEmb(false); fetchAll();
      alert(`As duas partes estão embaladas, mas a OP ${opl!.opl} não andou. Abra "EMBALAR" de novo no ${setor} para concluir (a parte do ${outro} já está guardada).`);
      return;
    }
    const payloadFrete = {
      direcao: 'outbound',
      descricao: `OP ${opl!.opl} — ${opl!.cliente_nome || ''} (${fluxoLabel(opl!.fluxo_entrega)}) — venda composta: ${SETORES_DE_SEPARACAO.join(' + ')}`.trim(),
      destino: [f.destino_cidade.trim(), f.destino_uf].filter(Boolean).join(' / '),
      cep_destino: formatarCep(f.destino_cep),
      destino_endereco: enderecoEmLinha(f) || null,
      destino_destinatario: f.destino_destinatario?.trim() || null,
      destino_telefone: f.destino_telefone?.trim() || null,
      data_prevista: opl!.data_prevista_entrega || null,
      quantidade_volumes: volumesTotal, peso_total: pesoTotal,
      medida_altura: num(maior.altura), medida_largura: num(maior.largura), medida_comprimento: num(maior.comprimento),
      vinculo_tipo: 'op_os', vinculo_id: opl!.id, vinculo_desc: `OP ${opl!.opl}`,
      observacoes: obsFrete || null,
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    };
    const { data: freteCriado, error } = freteComCliente ? { data: null, error: null } : await supabase.from('pcp_fretes').insert([payloadFrete]).select('id');
    // 0.4: a OP já andou para a cotação; se o pedido não abriu, fica a faixa vermelha com "Tentar de novo"
    if (error) setFretesPorAbrir(l => [...l.filter(x => x.opId !== String(opl!.id)), { opId: String(opl!.id), numeroOp: opl!.opl, payload: payloadFrete, remessaId: null, numeroRemessa: null, motivo: explicarErroDoBanco(error) }]);
    else if (freteCriado?.[0]?.id) await avisarLogisticaDoFreteNovo(opl!, payloadFrete, null);
    if (freteComCliente) await abrirRetiradaDoFobNaEmbalagem(opl!, f, null, volumesTotal);   // 4.6
    {
      const CHAVES = ['destino_cep', 'destino_cidade', 'destino_uf', ...CAMPOS_ENDERECO.map(c => c.campo)];
      const norm = (k: string, v: unknown) => (k === 'destino_cep' ? String(v ?? '').replace(/\D/g, '') : String(v ?? '').trim());
      const mudou = CHAVES.filter(k => norm(k, opl![k]) !== norm(k, f[k]));
      if (mudou.length) {
        const rot = (k: string) => k === 'destino_cep' ? 'CEP' : k === 'destino_cidade' ? 'cidade' : k === 'destino_uf' ? 'UF' : (CAMPOS_ENDERECO.find(c => c.campo === k)?.rotulo.split(' (')[0] || k);
        const texto = mudou.map(k => `${rot(k)}: ${String(opl![k] ?? '').trim() || '—'} → ${String(f[k] ?? '').trim() || '—'}`).join('; ');
        const { error: erroEnd } = await supabase.from('logs_movimentacao_opl').insert([{
          opl_id: opl!.id, numero_opl: opl!.opl, setor,
          evento: `Endereço de entrega conferido/ajustado na embalagem por ${currentUser?.nome || '—'} — ${texto}`,
          status_anterior: opl!.status_geral, status_novo: opl!.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
        }]);
        if (erroEnd) mostrarAviso(`A embalagem foi gravada, mas o histórico do ajuste de endereço da OP ${opl!.opl} não: ${explicarErroDoBanco(erroEnd)}`, 'atencao');
      }
    }
    logChange({ module: modulo, entityType: 'oples', entityId: opl!.id, changeType: 'UPDATE', oldRow: { envio_partes: opl!.envio_partes }, newRow: { envio_partes: partes }, user: currentUser });
    await registrarRecado(`Última parte embalada (${setor}): ${volumesTotal || 1} volume(s) no total, ${fmtN(pesoTotal)} kg, destino ${destinoTxt}. ${descCaixas}. `
      + (freteComCliente ? 'Frete por conta do cliente (FOB) — liberado direto para o Comercial.' + (fraseDaRetiradaDoFob(f) ? ' ' + fraseDaRetiradaDoFob(f) : '') : 'Solicitação de frete único aberta para a Logística cotar.'), 'Embalagem e frete único');
    await subirFotosDoEnvio(opl, `Parte do ${setor}`);
    const fraseDoGrupo = seguraNoGrupo ? await avisarEmbaladaNoGrupo(opl!) : '';
    setSalvandoEmb(false);
    if (baixaFalhou(baixaEmb)) mostrarAviso(avisoDaBaixa(baixaEmb, opl!.opl), 'erro');
    if (error) alert(`As duas partes estão embaladas, mas houve erro ao abrir a solicitação de frete: ${explicarErroDoBanco(error)}`);
    else if (seguraNoGrupo) mostrarAviso(fraseDoGrupo, fraseDoGrupo.startsWith('A embalagem') ? 'erro' : 'ok');
    else if (freteComCliente) alert(`Última parte registrada. Frete por conta do cliente — OP ${opl!.opl} liberada direto para o Comercial.`);
    else alert(`Última parte registrada. Solicitação de frete único aberta para a Logística cotar (OP ${opl!.opl}): ${volumesTotal || 1} volume(s), ${fmtN(pesoTotal)} kg.`);
    guardarDepoisDeEmbalar(opl!.opl, caixasDoForm(embForm));   // 4.3
    setModalEmbalagem(null); fetchAll();
  };

  // O setor que já embalou a parte dele pode desfazê-la enquanto o outro não terminou (a OP volta para a fila dele). O estoque que já deu baixa não volta sozinho: acerta-se por contagem.
  // OP mista em adaptação: a separação é dividida em duas partes (a do Almoxarifado e a do Telecom) e o kit só fecha quando as duas terminam (03/12/2026)
  const ehKitDividido = (o: Opl) => ehFluxoDeAdaptacao(o) && ehVendaComposta(o);
  const refazerMinhaParte = (o: Opl) => rodarUmaVez(trava, 'parte-' + o.id, async () => {
    if (!await confirmar(`Refazer a parte do ${setor} da OP ${o.opl}?\n\nA parte que foi embalada é descartada e a OP volta para a sua fila. O estoque que já deu baixa não volta sozinho: se precisar, acerte por contagem.`)) return;
    // OP mista em adaptação (03/12/2026): a parte da separação é a do kit (partes_adaptacao); no envio é a embalada (envio_partes)
    const { error } = ehKitDividido(o)
      ? await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: o.id, p_fase: 'kit', p_setor: setor, p_parte: null })
      : await supabase.rpc('oples_gravar_parte_envio', { p_id: o.id, p_setor: setor, p_parte: null });
    if (error) { alert(`Não foi possível reabrir a parte do ${setor} da OP ${o.opl}: ${explicarErroDoBanco(error)}`); return; }
    logChange({ module: modulo, entityType: 'oples', entityId: o.id, changeType: 'UPDATE', oldRow: { envio_partes: o.envio_partes, partes_adaptacao: o.partes_adaptacao }, newRow: { envio_partes: 'parte do ' + setor + ' reaberta' }, user: currentUser });
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: o.id, numero_opl: o.opl, setor, evento: `Parte do ${setor} reaberta para refazer — a OP volta para a fila do ${setor}`,
      status_anterior: o.status_geral, status_novo: o.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
    }]);
    if (erroLog) mostrarAviso(`A parte foi reaberta, mas o histórico de movimentação da OP ${o.opl} não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
    fetchAll();
  }, setEmCurso);

  // ── 4.1 (15/12/2026): a janela de embalar em passos (Separar, Embalar, Fotos, Destino e frete) e a linha "Falta: …" ────────────────────────────────────────────────────────
  // O botão Finalizar e a linha do rodapé leem a MESMA conta (FaltasDaEmbalagem.ts): o que a linha diz que falta é exatamente o que o botão vai recusar. Aqui só se junta o que a janela sabe
  // (com as funções de sempre, as que leem o banco ficam de fora da regra pura e chegam já calculadas).
  /** Tudo o que se deduz do que está na janela de embalar (a remessa, os seriais, o que vira remessa e o que fica na fila). */
  const leituraDaEmbalagem = () => {
    const op = modalEmbalagem!;
    const f = formComTotais(embForm);   // peso total, volumes e as medidas do maior volume saem das linhas de volume
    const vendaEnvio = ehVendaEnvioOp(op);
    const itensSeriais = vendaEnvio
      ? (f.itens || []).map((x: ItemE) => ({ produto: String(x.produto || '').trim(), serial: String(x.serial || '').trim() })).filter((x: ItemE) => x.serial)
      : [];
    // venda composta (Telecom, T3, 22/10/2026): cada setor embala a parte dele, sem remessas; o serial é de quem serializa (o Telecom) e a parte do Almoxarifado pode seguir sem ele
    const composta = ehVendaComposta(op);
    // 11/12/2026: a OP de garantia leva material avulso (terminal, borracha, peça de reposição) que não tem número de série: o serial não é exigido
    const serialObrig = !(composta && cap.cuidaDoMaterial) && !ehOpDeGarantia(op);
    const saldoOp = vendaEnvio ? (composta ? unidadesDaOp(op) : Math.max(1, saldoDeUnidades(op, remessasDaOp))) : 0;
    // fatia 5 (14/10/2026): remessa. `unidadesRemessa` = quantas unidades saem agora (o padrão da janela é o saldo inteiro: envio de uma vez só = o caminho de sempre, sem registro de remessa).
    const unidadesRemessa = vendaEnvio ? (composta ? saldoOp : Math.floor(Number(f.unidades))) : 0;
    const remessasAtivas = composta ? [] : remessasDaOp.filter(r => !r.cancelada);
    const parcial = vendaEnvio && !composta && unidadesRemessa < saldoOp;
    // E1 do envio parcial (03/11/2026): data real do envio, rastreio e itens faltando. Qualquer um deles faz a venda virar REMESSA (é ela que guarda esses dados), mesmo enviando o saldo inteiro.
    const remessaDaOp = vendaEnvio && !composta;
    const erroData = remessaDaOp ? erroDaDataDeEnvio(f.data_envio, hojeISO()) : '';
    const erroFalt = remessaDaOp ? erroDoFaltando(f.faltando) : '';
    const faltandoItens = remessaDaOp ? montarFaltando(f.faltando, unidadesRemessa) : [];
    const dataEnvio = remessaDaOp ? (String(f.data_envio || '').trim() || hojeISO()) : null;
    const rastreio = remessaDaOp ? String(f.rastreio || '').trim() : '';
    // remessa que JÁ SAIU (data anterior a hoje): a Logística não tem o que cotar, então não nasce pedido de frete (o rastreio fica na remessa)
    const jaSaiu = !!dataEnvio && dataEnvio < hojeISO();
    // E3 (03/11/2026): a OP só sai da fila com kits E itens completos. Com item faltando nesta remessa, ou ainda por complementar de uma anterior, ela fica no ${setor} mesmo enviando todas as unidades.
    const pendenteAntes = remessaDaOp ? pendenteDaOp(remessasAtivas, complementosDaOp) : [];
    const temPendencia = faltandoItens.length > 0 || pendenteAntes.length > 0;
    const segura = !!parcial || (remessaDaOp && temPendencia);
    const comRemessa = vendaEnvio && !composta && (parcial || remessasAtivas.length > 0 || faltandoItens.length > 0 || jaSaiu || !!rastreio);
    const naSaidaConjunta = !!op.saida_conjunta_id;
    return { f, vendaEnvio, itensSeriais, composta, serialObrig, saldoOp, unidadesRemessa, remessasAtivas, parcial, erroData, erroFalt, faltandoItens, dataEnvio, rastreio, jaSaiu, pendenteAntes, segura, comRemessa, naSaidaConjunta };
  };
  const entradaDaEmbalagem = (l: ReturnType<typeof leituraDaEmbalagem>): EntradaDaEmbalagem => {
    const op = modalEmbalagem!; const f = l.f;
    const exige = exigeEnderecoCompleto(op.tipo_projeto, op.fluxo_entrega, f.frete_responsavel);
    const faltaEnvio = faltandoPara(op);   // 27/10/2026: a pendência de fabricação/compra BARRA o envio, como o Kit 100%
    return {
      vendaEnvio: l.vendaEnvio, composta: l.composta, serialObrigatorio: l.serialObrig, erroRemessas,
      saldo: l.saldoOp, unidades: l.unidadesRemessa, erroData: l.erroData, erroFaltando: l.erroFalt,
      auto: !!f.auto, linhasSerial: f.itens || [], comRemessa: l.comRemessa,
      seriaisTexto: l.vendaEnvio ? '' : seriaisDaEmbalagem(f), temConferencia: conferencia.length > 0,
      caixas: caixasDoForm(embForm), erroConferencia: validarConferencia(conferencia),
      // Endereço de entrega (26/11/2026): é do Comercial. Falta CEP, cidade ou UF (ou o CEP não vale) = a embalagem trava e o Almoxarifado/Telecom avisa o vendedor pelo botão da janela.
      faltasCep: faltasDoEndereco({ destino_cep: f.destino_cep, destino_cidade: f.destino_cidade, destino_uf: f.destino_uf, frete_responsavel: 'FOB' }),
      // Pedido do usuário em 15/10/2026: Venda para Envio com frete por conta da empresa exige o endereço completo — é o que a Logística vê na cotação.
      faltasEndereco: exige ? faltasDoEndereco(f, op.tipo_projeto, op.fluxo_entrega) : [], exigeEndereco: exige,
      freteResponsavel: String(f.frete_responsavel || ''),
      mensagemPendencia: faltaEnvio.length ? `Não é possível embalar e enviar a OP ${op.opl}: ${faltaEnvio.length} item(ns) de fabricação/compra ainda não foram sanados.\n\n${textoFaltando(faltaEnvio)}` : '',
      // saída conjunta (11/12/2026): a OP do grupo sai inteira, numa embalagem só, no mesmo dia que as outras (sem remessa parcial, sem item faltando, sem envio de data passada)
      erroSaidaConjunta: l.naSaidaConjunta ? erroDaEmbalagemNaSaida({ parcial: !!l.parcial, comFaltando: l.faltandoItens.length > 0, jaSaiu: l.jaSaiu, comRastreio: !!l.rastreio }) : '',
    };
  };
  /** Leva a pessoa ao campo (ou ao passo). O destino fica recolhido quando está completo: abre antes de rolar. */
  const irParaPasso = (bloco: BlocoDaEmbalagem, alvo?: string) => {
    if (bloco === 'destino' && destinoFechado) setDestinoEscolhido(true);   // só abre se estava recolhido (com falta no destino ele já está aberto: não vira "escolha da pessoa")
    window.setTimeout(() => rolarAteOCampo(alvo || 'alm-bloco-' + bloco, bloco), 40);   // espera o passo abrir
  };

  const confirmarEmbalagem = umaVez('embalar', async () => {
    if (await barradaPorPausa([modalEmbalagem!])) return;
    const leit = leituraDaEmbalagem();
    const { f, vendaEnvio, itensSeriais, composta, saldoOp, unidadesRemessa, remessasAtivas, parcial, faltandoItens, dataEnvio, rastreio, jaSaiu, pendenteAntes, segura, comRemessa, naSaidaConjunta } = leit;
    // 4.1 (15/12/2026): tudo o que dá para conferir só com o que está na janela (remessa, seriais, volumes, separação, endereço, frete, pendência, saída conjunta) é uma conta só, a mesma da linha
    // "Falta: …" do rodapé (FaltasDaEmbalagem.ts). A recusa mostra a primeira falta na ordem da tela, com a frase de sempre, e leva a janela até o campo. A conferência do CEP (precisa de rede),
    // a da OP pausada e a da etapa da OP (na hora de gravar) seguem aqui, depois.
    const faltas = faltasDaEmbalagem(entradaDaEmbalagem(leit));
    if (faltas.length) {
      const primeira = faltas[0];
      setTentouConfirmar(true);   // a linha "Falta: …" e a separação passam ao vermelho
      if (primeira.via === 'alert') alert(primeira.mensagem); else mostrarAviso(primeira.mensagem, primeira.via);
      irParaPasso(primeira.bloco, primeira.alvo);
      return;
    }
    // 4.6: os dois campos do FOB são opcionais, mas um dia fora do que o banco aceita não pode ser descoberto depois de a embalagem estar gravada
    if (f.frete_responsavel === 'FOB' && !jaSaiu) {
      const eRet = erroDaCombinacao({ combinada_para: String(f.retirada_combinada_para || ''), quem_retira: String(f.retirada_quem_retira || '') }, Date.now());
      if (eRet) { mostrarAviso(eRet, 'atencao'); irParaPasso('destino', 'ret-fob-quando'); return; }
    }
    setSalvandoEmb(true);
    const cepConferido = await consultarCep(f.destino_cep);
    setSalvandoEmb(false);
    if (cepConferido.status === 'inexistente') {
      mostrarAviso('O CEP de entrega não existe. O endereço é preenchido pelo Comercial: use "Avisar o Comercial" na janela e embale depois que corrigirem.', 'atencao');
      irParaPasso('destino', 'alm-bloco-destino');
      return;
    }
    // serviço de terceiro fora do ar não pode parar a embalagem: segue com o CEP de formato válido e deixa dito
    if (cepConferido.status === 'indisponivel') {
      mostrarAviso('Não consegui conferir o CEP agora; segui com o CEP que o Comercial informou na OP.', 'atencao');
    }
    // 0.2 (11/12/2026): a OP pode ter mudado de etapa enquanto a janela estava aberta; confere antes de baixar o estoque e de gravar a remessa
    if (!await etapaConfere(modalEmbalagem!)) return;
    // venda composta: a parte deste setor é gravada à parte e o frete único só nasce quando o último setor terminar (T3, 22/10/2026)
    if (composta) { await concluirParteDaVendaComposta(f, itensSeriais); return; }
    if (jaSaiu && !await confirmar(`Esta remessa já saiu em ${diaBR(dataEnvio)}.\n\nVou registrá-la com essa data e SEM abrir pedido de frete para a Logística (não há o que cotar). Confirma?`)) return;
    setSalvandoEmb(true);
    const opl = modalEmbalagem!;
    const num = (v: unknown) => (v === '' || v == null ? null : Number(String(v).replace(',', '.')));
    // FOB = o cliente paga o frete: não há o que a Logística cotar, então a OP
    // pula direto pra liberação comercial (regra pedida pelo usuário em
    // 24/09/2026 — ver a pergunta CIF/FOB na criação da OP, NovaOpOsModal.tsx).
    // Vale o que está na tela: a OP pode ter chegado aqui sem resposta, ou o
    // Almoxarifado pode estar corrigindo o que o Comercial respondeu.
    const freteComCliente = f.frete_responsavel === 'FOB';
    const semPedidoDeFrete = freteComCliente || jaSaiu;   // 03/11/2026: remessa que já saiu não abre cotação

    // fatia 5 (14/10/2026): na ÚLTIMA remessa, a OP só vai direto para o Comercial (FOB) se nenhum frete de remessa anterior ainda estiver aberto — lido ANTES de gravar qualquer coisa,
    // para uma leitura que falha não deixar a OP no meio do caminho
    let fretesAbertosAntes = 0;
    if (comRemessa && !segura) {
      const ab = await contarFretesQueNaoSairam(opl!.id);   // 29/10/2026: frete em trânsito não segura mais a OP, só o que ainda não saiu
      if (ab.erro) { setSalvandoEmb(false); mostrarAviso(`Não consegui conferir os fretes das remessas anteriores (${ab.erro}). Tente de novo.`, 'atencao'); return; }
      fretesAbertosAntes = ab.abertos;
    }
    // para onde a OP vai depois desta embalagem: pra cotação de frete (CIF) ou já pra liberação comercial (FOB, sem cotação); a remessa parcial NÃO muda a etapa da OP
    // saída conjunta (11/12/2026): com frete do cliente, a OP do grupo fica embalada esperando o grupo (a etapa não muda; quem a solta é o banco)
    const seguraNoGrupo = naSaidaConjunta && freteComCliente;
    const statusDepois = seguraNoGrupo ? String(opl!.status_geral) : comRemessa && !segura
      ? statusDepoisDaUltimaRemessa({ freteComCliente: semPedidoDeFrete, fretesAbertos: fretesAbertosAntes, statusLiberacao: statusDeLiberacaoComercial(opl) })
      : (semPedidoDeFrete ? statusDeLiberacaoComercial(opl) : 'Aguardando Cotacao Frete');

    // 1) a OP sai do caminho da produção
    const difEmb = divergencias(conferencia).length ? 'Diferença com a BOM — ' + resumoDivergencias(conferencia) : '';
    // OP de envio direto não passa pelo kiting: a conferência dela acontece
    // aqui, então é aqui que o material dá baixa. Quem já foi conferido no
    // kiting chega com `conferencia` vazia e não movimenta nada de novo.
    // (Com remessas, a conferência e a baixa são do kit INTEIRO e acontecem uma vez só, na primeira remessa: depois dela `kit_conferencia` já está gravado.)
    const baixaEmb = conferencia.length && cap.temEstoque   // Telecom: ainda não há estoque, nada dá baixa (22/10/2026)
      ? await baixarKitDaOp({ opl, linhas: conferencia, currentUser })
      : null;
    const obsEmb = [f.observacoes, difEmb, textoDaBaixa(baixaEmb)].filter(Boolean).join(' · ');
    // seriais da OP: com remessa, o que já estava + os das remessas ativas + os desta, sem repetir serial (gravar de novo não duplica linha)
    const seriaisDaOp = comRemessa ? mesclarSeriais(mesclarSeriais(opl!.seriais_itens, remessasAtivas.flatMap(r => r.itens || [])), itensSeriais) : itensSeriais;
    const extraOp = comMarcaDaBaixa({
      ...(conferencia.length ? { kit_conferencia: registroConferencia(conferencia, currentUser, false, vendaEnvio ? '' : f.seriais) } : {}),
      seriais_equipamentos: vendaEnvio ? seriaisDaOp.map((x: ItemE) => `${x.produto}: ${x.serial}`).join('\n') : seriaisDaEmbalagem(f),
      ...(vendaEnvio ? { seriais_itens: seriaisDaOp } : {}),
      destino_cidade: f.destino_cidade.trim(),
      destino_uf: f.destino_uf,
      destino_cep: formatarCep(f.destino_cep),
      destino_logradouro: f.destino_logradouro?.trim() || null, destino_numero: f.destino_numero?.trim() || null, destino_bairro: f.destino_bairro?.trim() || null,
      destino_complemento: f.destino_complemento?.trim() || null, destino_destinatario: f.destino_destinatario?.trim() || null, destino_telefone: f.destino_telefone?.trim() || null,
      // a resposta dada (ou corrigida) aqui fica na OP: da próxima vez que
      // alguém abrir esta OP, o selo mostra quem paga o frete
      frete_responsavel: f.frete_responsavel,
    }, baixaEmb, new Date().toISOString(), currentUser?.nome);

    // 1a) a remessa é gravada ANTES de a OP andar: é ela que diz quantas unidades já saíram. Se esta gravação falhar, nada mais é mexido
    // (o estoque já baixado não duplica ao repetir: a baixa trabalha por diferença). O número é único por OP: janela desatualizada não grava a mesma remessa duas vezes.
    const numeroRemessa = proximoNumeroDeRemessa(remessasDaOp);
    let remessaId: string | null = null;
    if (comRemessa) {
      const { data: remNova, error: erroRem } = await supabase.from('op_remessas').insert([{
        opl_id: opl!.id, numero: numeroRemessa, unidades: unidadesRemessa, itens: itensSeriais,
        peso_total: num(f.peso_total), volumes: f.volumes === '' ? null : parseInt(f.volumes, 10),
        medida_altura: num(f.altura), medida_largura: num(f.largura), medida_comprimento: num(f.comprimento),
        destino_cep: formatarCep(f.destino_cep), destino_cidade: f.destino_cidade.trim(), destino_uf: f.destino_uf,
        frete_responsavel: f.frete_responsavel, observacoes: [f.observacoes, descricaoDasCaixas(caixasDoForm(f))].filter(Boolean).join(' · ') || null,
        data_envio: dataEnvio, rastreio: rastreio || null, faltando: faltandoItens,
        criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
      }]).select('id');
      if (erroRem || !remNova?.[0]?.id) {
        setSalvandoEmb(false);
        alert(erroRem?.code === '23505'
          ? `A remessa ${numeroRemessa} desta OP já foi gravada (outra pessoa embalou ao mesmo tempo, ou esta janela ficou aberta). Feche a janela e abra "EMBALAR" de novo.`
          : 'Não foi possível gravar a remessa: ' + (erroRem ? explicarErroDoBanco(erroRem) : 'sem resposta') + '\n\nNada foi enviado; tente de novo.');
        return;
      }
      remessaId = remNova[0].id;
    }

    // 1b) a OP: parcial não muda de etapa (continua na fila do Almoxarifado com o saldo; só recebe seriais, a conferência do kit, o destino e o recado); as demais andam como sempre andaram
    if (segura) {
      const { error: erroOp } = await supabase.from('oples').update({ obs_almox: obsEmb, responsavel_almox: currentUser?.nome, ...extraOp }).eq('id', opl!.id);
      if (erroOp) {
        setSalvandoEmb(false); fetchAll();
        alert(`A remessa ${numeroRemessa} foi gravada, mas a OP ${opl!.opl} não foi atualizada: ${explicarErroDoBanco(erroOp)}\n\nAbra "EMBALAR" de novo e use "Cancelar remessa ${numeroRemessa}" para refazer.`);
        return;
      }
      logChange({ module: modulo, entityType: 'oples', entityId: opl!.id, changeType: 'UPDATE',
        oldRow: { seriais_itens: opl!.seriais_itens, obs_almox: opl!.obs_almox }, newRow: { seriais_itens: seriaisDaOp, obs_almox: obsEmb }, user: currentUser });
      const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: opl!.id, numero_opl: opl!.opl, setor,
        evento: `Remessa ${numeroRemessa} embalada (${unidadesRemessa} de ${unidadesDaOp(opl!)} un.) — a OP continua no ${setor}`,
        status_anterior: opl!.status_geral, status_novo: opl!.status_geral,
        usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
      }]);
      if (erroLog) mostrarAviso(`A remessa foi registrada, mas o histórico de movimentação da OP ${opl!.opl} não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
    } else {
      const gravouOp = await setAlmox(opl!, 'Kit OK', statusDepois, obsEmb, extraOp);
      // 7.50: sem a OP atualizada não abre frete, não avisa ninguém e a janela fica aberta para tentar de novo
      if (!gravouOp) {
        setSalvandoEmb(false);
        if (remessaId) { fetchAll(); alert(`A remessa ${numeroRemessa} foi gravada, mas a OP ${opl!.opl} não andou. Abra "EMBALAR" de novo e use "Cancelar remessa ${numeroRemessa}" para refazer.`); }
        return;
      }
    }

    // 2) nasce a solicitação de frete (status default 'Cotação') pra Logística
    //    — só quando é a empresa quem paga (CIF); com remessa, um pedido de frete por remessa
    const payloadFrete = {
      direcao: 'outbound',
      // 11/12/2026: o frete da OP de garantia já nasce dizendo isso, para a Logística ver no quadro que não é venda
      descricao: (ehOpDeGarantia(opl) ? 'GARANTIA — ' : '') + `OP ${opl!.opl} — ${opl!.cliente_nome || ''} (${fluxoLabel(opl!.fluxo_entrega)})`.trim() + (comRemessa ? ` — ${descricaoDaRemessa(opl!, numeroRemessa, unidadesRemessa)}` : ''),
      destino: [f.destino_cidade.trim(), f.destino_uf].filter(Boolean).join(' / '),
      cep_destino: formatarCep(f.destino_cep),
      // endereço completo, tirado da OP no momento da embalagem: é o que a Logística lê na cotação
      destino_endereco: enderecoEmLinha(f) || null,
      destino_destinatario: f.destino_destinatario?.trim() || null,
      destino_telefone: f.destino_telefone?.trim() || null,
      data_prevista: opl!.data_prevista_entrega || null,
      quantidade_volumes: f.volumes === '' ? null : parseInt(f.volumes, 10),
      peso_total:         num(f.peso_total),
      medida_altura:      num(f.altura),
      medida_largura:     num(f.largura),
      medida_comprimento: num(f.comprimento),
      // 'op_os' (não 'opl') é o valor que o resto do sistema espera pra "isto
      // pertence a uma OP" — é o que o formulário manual de frete usa
      // (LogisticaTab.tsx) e o único que postarAndamentoVinculo reconhece pra
      // avisar a OP quando o frete é entregue. Bug achado em 29/09/2026 na
      // varredura de UX: com 'opl' aqui, a entrega do frete não acontecia
      // pra ninguém — nem o recado no acompanhamento, nem o avanço de status.
      vinculo_tipo: 'op_os', vinculo_id: opl!.id, vinculo_desc: `OP ${opl!.opl}` + (comRemessa ? ` · remessa ${numeroRemessa}` : ''),
      observacoes: [f.observacoes, descricaoDasCaixas(caixasDoForm(f))].filter(Boolean).join(' · ') || null,   // com mais de um volume, cada um vai descrito para a transportadora cotar
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    };
    const { data: freteCriado, error } = semPedidoDeFrete ? { data: null, error: null } : await supabase.from('pcp_fretes').insert([payloadFrete]).select('id');
    // 0.4: a OP já andou para a cotação; se o pedido não abriu, fica a faixa vermelha com "Tentar de novo" (e não só um aviso que some)
    if (error) setFretesPorAbrir(l => [...l.filter(x => x.opId !== String(opl!.id)), { opId: String(opl!.id), numeroOp: opl!.opl, payload: payloadFrete, remessaId, numeroRemessa: comRemessa ? numeroRemessa : null, motivo: explicarErroDoBanco(error) }]);
    else if (freteCriado?.[0]?.id) await avisarLogisticaDoFreteNovo(opl!, payloadFrete, comRemessa ? numeroRemessa : null);
    if (freteComCliente && !jaSaiu) await abrirRetiradaDoFobNaEmbalagem(opl!, f, remessaId, f.volumes === '' ? null : parseInt(f.volumes, 10));   // 4.6: a remessa que já saiu não fica "aguardando retirada"
    if (remessaId && freteCriado?.[0]?.id) {
      const { error: erroLig } = await supabase.from('op_remessas').update({ frete_id: freteCriado[0].id }).eq('id', remessaId);
      if (erroLig) mostrarAviso(`O frete da remessa ${numeroRemessa} foi aberto, mas não consegui ligá-lo à remessa (${explicarErroDoBanco(erroLig)}); o cancelamento da remessa não conseguirá cancelar o frete sozinho.`, 'atencao');
    }
    // o ajuste do endereço de entrega pelo Almoxarifado fica no histórico da OP (quem informou foi o vendedor; aqui só se confere e corrige)
    {
      const CHAVES = ['destino_cep', 'destino_cidade', 'destino_uf', ...CAMPOS_ENDERECO.map(c => c.campo)];
      const norm = (k: string, v: unknown) => (k === 'destino_cep' ? String(v ?? '').replace(/\D/g, '') : String(v ?? '').trim());
      const mudou = CHAVES.filter(k => norm(k, opl![k]) !== norm(k, f[k]));
      if (mudou.length) {
        const rot = (k: string) => k === 'destino_cep' ? 'CEP' : k === 'destino_cidade' ? 'cidade' : k === 'destino_uf' ? 'UF' : (CAMPOS_ENDERECO.find(c => c.campo === k)?.rotulo.split(' (')[0] || k);
        const texto = mudou.map(k => `${rot(k)}: ${String(opl![k] ?? '').trim() || '—'} → ${String(f[k] ?? '').trim() || '—'}`).join('; ');
        const { error: erroEnd } = await supabase.from('logs_movimentacao_opl').insert([{
          opl_id: opl!.id, numero_opl: opl!.opl, setor,
          evento: `Endereço de entrega conferido/ajustado na embalagem por ${currentUser?.nome || '—'} — ${texto}`,
          status_anterior: opl!.status_geral, status_novo: opl!.status_geral,
          usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
        }]);
        if (erroEnd) mostrarAviso(`A embalagem foi gravada, mas o histórico do ajuste de endereço da OP ${opl!.opl} não: ${explicarErroDoBanco(erroEnd)}`, 'atencao');
      }
    }

    // 3) quem vendeu precisa poder responder ao cliente sem perguntar a
    //    ninguém: "embalado, foi para cotação de frete" é exatamente o
    //    recado que falta hoje. Registra no acompanhamento e notifica.
    const destinoTxt = [f.destino_cidade, f.destino_uf].filter(Boolean).join('/');
    const irDireto = !seguraNoGrupo && semPedidoDeFrete && statusDepois !== 'Aguardando Cotacao Frete';
    const textoDoFrete = jaSaiu ? `Remessa que já saiu em ${diaBR(dataEnvio)}: sem pedido de frete à Logística.` : freteComCliente ? 'Frete por conta do cliente (FOB).' : 'Solicitação de frete aberta para a Logística cotar.';
    const recado = comRemessa
      ? `Remessa ${numeroRemessa} embalada (${unidadesRemessa} de ${unidadesDaOp(opl!)} unidade(s)): ${f.volumes || 1} volume(s), ${f.peso_total} kg, destino ${destinoTxt}. `
        + (parcial ? `Faltam ${saldoOp - unidadesRemessa} unidade(s): a OP continua no ${setor}. ` : segura ? `Todas as unidades saíram, mas faltam itens (${textoDoPendente([...pendenteAntes, ...faltandoItens.map(i => ({ ...i, remessa_id: '', remessa_numero: numeroRemessa }))])}): a OP continua no ${setor} até o complemento. ` : 'Foi a última remessa: a OP segue. ')
        + textoDoFrete
        + (rastreio ? ` Rastreio: ${rastreio}.` : '')
        + (faltandoItens.length ? ` Faltam em cada kit: ${textoDoQueFalta(faltandoItens)}.` : '')
      : seguraNoGrupo
      ? `Embalado: ${f.volumes || 1} volume(s), ${f.peso_total} kg, destino ${destinoTxt}. Frete por conta do cliente (FOB). Saída conjunta: a OP espera as outras OPs do grupo e segue junto com elas.`
      : freteComCliente
      ? `Embalado: ${f.volumes || 1} volume(s), ${f.peso_total} kg, destino ${destinoTxt}. Frete por conta do cliente (FOB) — liberado direto para o Comercial.`
      : `Embalado: ${f.volumes || 1} volume(s), ${f.peso_total} kg, destino ${destinoTxt}. Solicitação de frete aberta para a Logística cotar.`;
    const recadoFinal = recado + (freteComCliente && !jaSaiu && fraseDaRetiradaDoFob(f) ? ' ' + fraseDaRetiradaDoFob(f) : '');   // 4.6: o Comercial lê no andamento que a retirada foi combinada
    await gravarRecado(opl!, recadoFinal);
    await notificarEnvolvidosOp({
      ref: opl!.opl, texto: recadoFinal, assunto: segura ? 'Remessa parcial e frete' : 'Embalagem e frete',
      autorId: currentUser?.id ? String(currentUser.id) : null,
      autorNome: currentUser?.nome || null,
    });
    await subirFotosDoEnvio(opl, comRemessa ? `Remessa ${numeroRemessa}` : undefined);
    const fraseDoGrupo = seguraNoGrupo ? await avisarEmbaladaNoGrupo(opl!) : '';

    setSalvandoEmb(false);
    if (baixaFalhou(baixaEmb)) mostrarAviso(avisoDaBaixa(baixaEmb, opl!.opl), 'erro');
    if (segura) {
      alert(`Remessa ${numeroRemessa} registrada (${unidadesRemessa} de ${unidadesDaOp(opl!)} unidades). `
        + (error ? `Houve erro ao abrir a solicitação de frete: ${explicarErroDoBanco(error)}. ` : textoDoFrete + ' ')
        + (parcial ? `A OP ${opl!.opl} continua no ${setor} com ${saldoOp - unidadesRemessa} unidade(s) por enviar.` : `Todas as unidades saíram, mas ainda falta enviar item: a OP ${opl!.opl} continua no ${setor} até o complemento (botão REGISTRAR COMPLEMENTO).`));
    }
    else if (seguraNoGrupo) { mostrarAviso(fraseDoGrupo, fraseDoGrupo.startsWith('A embalagem') ? 'erro' : 'ok'); }
    else if (error) { alert('OP finalizada, mas houve erro ao abrir a solicitação de frete: ' + explicarErroDoBanco(error)); }
    else if (irDireto) { alert(`Embalagem registrada. Frete por conta do cliente — OP ${opl!.opl} liberada direto para o Comercial.`); }
    else if (semPedidoDeFrete) { alert(`Última remessa registrada, mas ainda há frete de remessa anterior em aberto — a OP ${opl!.opl} espera ele sair para seguir para o Comercial.`); }
    else { alert(`Embalagem registrada. Solicitação de frete aberta para a Logística cotar (OP ${opl!.opl}).`); }
    guardarDepoisDeEmbalar(opl!.opl, caixasDoForm(embForm));   // 4.3: a próxima unidade da mesma venda oferece repetir esta embalagem
    setModalEmbalagem(null);
    fetchAll();
  });

  // E3: o último complemento fecha a OP. Não nasce frete novo (cada remessa já tem o seu): se algum frete ainda não saiu a OP espera por ele, senão vai para a liberação comercial.
  const concluirDepoisDoComplemento = async (opl: Opl) => {
    const ab = await contarFretesQueNaoSairam(opl.id);
    if (ab.erro) { mostrarAviso(`O complemento foi registrado, mas não consegui conferir os fretes (${ab.erro}); a OP ${opl.opl} continua na fila. Abra o complemento de novo para concluir.`, 'atencao'); return; }
    const statusDepois = ab.abertos > 0 ? 'Aguardando Cotacao Frete' : statusDeLiberacaoComercial(opl);
    const gravou = await setAlmox(opl, 'Kit OK', statusDepois, opl.obs_almox || '', {});
    if (!gravou) return;
    setModalComplemento(null);
    mostrarAviso(`Não falta mais nada da OP ${opl.opl}: ` + (ab.abertos > 0 ? 'ela espera os fretes das remessas saírem para seguir para o Comercial.' : 'ela segue para a liberação comercial.'), 'ok');
  };

  // Cancelar uma remessa (fatia 5, 14/10/2026): marca como cancelada (nada é apagado), cancela o frete dela se ainda não foi entregue e devolve as unidades — e os seriais — ao saldo da OP.
  // Só existe aqui, na janela de embalagem, ou seja, enquanto a OP ainda está na fila do Almoxarifado.
  const cancelarRemessa = async (r: ItemE) => {
    const opl = modalEmbalagem; if (!opl) return;
    const compsDaRemessa = await lerComplementos(opl.id);
    if (compsDaRemessa.erro) { mostrarAviso(`Não consegui conferir os complementos desta remessa (${compsDaRemessa.erro}). Nada foi cancelado.`, 'atencao'); return; }
    if (compsDaRemessa.complementos.some(c => !c.cancelado && c.remessa_id === r.id)) { mostrarAviso(`A remessa ${r.numero} tem complemento registrado: cancele o complemento antes (botão REGISTRAR COMPLEMENTO na fila).`, 'atencao'); return; }
    const motivo = await pedirTexto(`Motivo do cancelamento da remessa ${r.numero} (${r.unidades} unidade(s)):`);
    if (motivo === null) return;
    if (!String(motivo).trim()) { mostrarAviso('Escreva o motivo do cancelamento.', 'atencao'); return; }
    if (r.frete_id) {
      const { data: fr, error: erroFr } = await supabase.from('pcp_fretes').select('id,status,observacoes').eq('id', r.frete_id).maybeSingle();
      if (erroFr) { alert('Não consegui conferir o frete desta remessa: ' + explicarErroDoBanco(erroFr)); return; }
      if (fr?.status === 'Entregue') { alert(`O frete da remessa ${r.numero} já foi entregue — não dá para cancelar a remessa.`); return; }
      if (fr && fr.status !== 'Cancelado') {
        const { error: erroCf } = await supabase.from('pcp_fretes').update({ status: 'Cancelado', observacoes: [fr.observacoes, `Cancelado: remessa ${r.numero} cancelada no ${setor} — ${String(motivo).trim()}`].filter(Boolean).join(' · ') }).eq('id', fr.id);
        if (erroCf) { alert('Não consegui cancelar o frete desta remessa: ' + explicarErroDoBanco(erroCf) + '\n\nNada foi cancelado.'); return; }
      }
    }
    const { error: erroRm } = await supabase.from('op_remessas').update({ cancelada: true, cancelada_em: new Date().toISOString(), cancelada_por_nome: currentUser?.nome || null, motivo_cancelamento: String(motivo).trim() }).eq('id', r.id);
    if (erroRm) { alert('Não foi possível cancelar a remessa: ' + explicarErroDoBanco(erroRm)); return; }
    // os seriais da remessa voltam ao saldo (a OP deixa de listá-los como enviados)
    const sobraram = tirarSeriais(opl.seriais_itens, r.itens);
    const { error: erroOp } = await supabase.from('oples').update({ seriais_itens: sobraram, seriais_equipamentos: sobraram.map(x => `${x.produto}: ${x.serial}`).join('\n') }).eq('id', opl.id);
    if (erroOp) mostrarAviso(`A remessa foi cancelada, mas não consegui tirar os seriais dela da OP: ${explicarErroDoBanco(erroOp)}`, 'atencao');
    logChange({ module: modulo, entityType: 'op_remessas', entityId: r.id, changeType: 'UPDATE', oldRow: { cancelada: false }, newRow: { cancelada: true, motivo_cancelamento: String(motivo).trim() }, user: currentUser });
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: opl.id, numero_opl: opl.opl, setor, evento: `Remessa ${r.numero} cancelada (${r.unidades} unidade(s) voltam ao saldo) — ${String(motivo).trim()}`,
      status_anterior: opl.status_geral, status_novo: opl.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
    }]);
    await gravarRecado(opl, `Remessa ${r.numero} cancelada (${r.unidades} unidade(s) voltam ao saldo): ${String(motivo).trim()}.`);
    // a janela passa a mostrar o saldo novo
    const novas = await lerRemessas(opl.id); setRemessasDaOp(novas.remessas); setErroRemessas(novas.erro || '');
    const saldo = Math.max(1, saldoDeUnidades(opl, novas.remessas));
    setModalEmbalagem((o) => o && ({ ...o, seriais_itens: sobraram }));
    const temRemessa = novas.remessas.some(x => !x.cancelada);
    setEmbForm((fm) => fm.auto
      ? { ...fm, unidades: String(saldo), jaSerial: temRemessa ? jaSerializadoPorProduto(sobraram) : {}, itens: linhasDeSerial(fm.modeloSerial, saldo, fm.totalSerial, temRemessa ? jaSerializadoPorProduto(sobraram) : {}, []) }
      : { ...fm, unidades: String(saldo), itens: temRemessa ? Array.from({ length: saldo }, () => ({ produto: '', serial: '' })) : linhasSeriaisIniciais({ ...opl, seriais_itens: sobraram }) });
    fetchAll(true);
  };

  const abrirModalSeriais = async (opl: Opl, pendenciaSanada=false) => {
    if (await barradaPorPausa([opl])) return;
    // OP mista em adaptação (03/12/2026): a BOM é do material de adaptação, então o checklist é da parte do Almoxarifado; a do Telecom (rádio) tem só os seriais
    const linhas = ehKitDividido(opl) && !cap.cuidaDoMaterial ? [] : conferenciaInicial(opl);
    setConferencia(linhas);
    setSaldosKit({});
    setTentouConfirmar(false);
    setSeriaisKitForm(seriaisOutrosDaOp(opl));   // o serial de cada item volta na própria linha da conferência; aqui só os "outros" (e o texto antigo das OPs de uma caixa só)
    retratoKit.current = retratoDaConferencia(linhas, seriaisOutrosDaOp(opl));
    setModalSeriais({ ...opl, _pendenciaSanada: pendenciaSanada });
    setPedidosDoKit(null);
    if (cap.temEstoque && linhas.length) void carregarPedidosDoKit(opl);
    if (linhas.length) setSaldosKit(await saldosDoKit({ opl, linhas }));
  };

  // Onda 0, item 0.3 (11/12/2026): "Cancelar" do kit perdia a separação e os seriais digitados sem avisar; agora pergunta se a janela foi mexida (SALVAR SEPARAÇÃO guarda o que foi marcado).
  const fecharKit = async () => {
    if (retratoDaConferencia(conferencia, seriaisKitForm) !== retratoKit.current
      && !await confirmar('Fechar sem gravar?\n\nO que foi marcado e digitado nesta janela (itens separados, seriais, observações) será perdido. Para guardar o que já separou, use SALVAR SEPARAÇÃO.')) return;
    setModalSeriais(null); setSeriaisKitForm('');
  };

  // ── OP mista em adaptação (adaptação + rádio), a separação em duas partes — 03/12/2026 ───────────────────────────────────────────────────────────────────────────
  // Cada setor fecha a parte dele (as linhas vendidas dele) e a guarda em oples.partes_adaptacao.kit pela função do banco (a linha é travada: os dois podem fechar ao mesmo tempo sem um apagar
  // a parte do outro). Quem não é o último deixa a OP "aguardando o outro setor" (ela sai da fila dele); o último fecha o kit de verdade e a OP segue para o PCP liberar a produção.
  // `emLote` (03/12/2026): o kiting em lote fecha a parte de cada OP mista do lote pelo mesmo caminho; aí não há aviso nem janela por OP (quem avisa é o lote) e a função devolve se gravou.
  const concluirParteDoKit = async (extra: ItemE, obs: string, textoSeriais: string, opDoLote?: Opl): Promise<boolean> => {
    const emLote = !!opDoLote;
    const opl = (opDoLote || modalSeriais)!; const outro = outroSetor(setor); const agora = new Date().toISOString();
    const { data: partes, error: erroParte } = await supabase.rpc('oples_gravar_parte_adaptacao',
      { p_id: opl.id, p_fase: 'kit', p_setor: setor, p_parte: { concluida_em: agora, por: currentUser?.nome || null, seriais: textoSeriais || null } });
    if (erroParte || !partes) { if (!emLote) alert(`Não foi possível gravar a parte do ${setor} da OP ${opl.opl}: ${erroParte ? explicarErroDoBanco(erroParte) : 'sem resposta'}\n\nO kit não foi fechado; tente de novo (o estoque já baixado não baixa duas vezes).`); return false; }
    const kit: Record<string, { concluida_em?: string; seriais?: string }> = (partes as { kit?: Record<string, { concluida_em?: string; seriais?: string }> }).kit || {};
    const seriaisJuntos = SETORES_DE_SEPARACAO.map(s => kit[s]?.seriais).filter(Boolean).join('\n');
    const extraOp: ItemE = { ...extra, ...(seriaisJuntos ? { seriais_equipamentos: seriaisJuntos } : {}) };
    if (!kit[outro]?.concluida_em) {
      // primeira parte: a OP não anda; só recebe a conferência e os seriais, e fica "aguardando o outro setor"
      const { error: erroOp } = await supabase.from('oples').update({ obs_almox: obs, responsavel_almox: currentUser?.nome, ...extraOp }).eq('id', opl.id);
      if (erroOp) {
        if (!emLote) { alert(`A parte do ${setor} foi gravada, mas os dados da OP ${opl.opl} não foram atualizados: ${explicarErroDoBanco(erroOp)}

Use "Refazer a parte" se quiser separar de novo.`); setModalSeriais(null); setSeriaisKitForm(''); fetchAll(); }
        return false;
      }
      logChange({ module: modulo, entityType: 'oples', entityId: opl.id, changeType: 'UPDATE', oldRow: { partes_adaptacao: opl.partes_adaptacao }, newRow: { partes_adaptacao: partes }, user: currentUser });
      const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: opl.id, numero_opl: opl.opl, setor,
        evento: `Parte do ${setor} separada (OP mista) — a OP espera o ${outro}; o kit fecha quando ele terminar`,
        status_anterior: opl.status_geral, status_novo: opl.status_geral, usuario_nome: currentUser?.nome, data_hora: agora,
      }]);
      if (erroLog) mostrarAviso(`A parte foi registrada, mas o histórico de movimentação da OP ${opl.opl} não foi gravado: ${explicarErroDoBanco(erroLog)}`, 'atencao');
      if (!emLote) {
        alert(`Parte do ${setor} registrada. A OP ${opl.opl} sai da sua fila e espera o ${outro}; o kit fecha quando ele terminar.`);
        setModalSeriais(null); setSeriaisKitForm(''); fetchAll();
      }
      return true;
    }
    // a última parte: fecha o kit e a OP segue ao PCP (liberar a produção), como em qualquer adaptação
    if (!await setAlmox(opl, 'Kit OK', statusDepoisDoKit(opl), obs, extraOp)) { if (!emLote) fetchAll(); return false; }
    if (!emLote) { setModalSeriais(null); setSeriaisKitForm(''); fetchAll(); }
    return true;
  };

  const confirmarKitOkComSeriais = umaVez('kit', async () => {
    if (await barradaPorPausa([modalSeriais!])) return;
    const textoSeriais = textoDosSeriais(conferencia, seriaisKitForm);
    const kitDividido = ehKitDividido(modalSeriais!);
    // na OP mista o serial é de quem serializa o rádio (o Telecom); a parte do Almoxarifado pode seguir sem ele
    if (!textoSeriais && !(kitDividido && cap.cuidaDoMaterial)) { alert(conferencia.length ? 'Informe o número de série de pelo menos um item do kit (coluna Serial) ou em "Outros números de série".' : 'Informe os números de série dos equipamentos deste kit.'); return; }
    // Kit 100% quer dizer "está tudo aqui". Com peça de Serralheria/Chicotes ou
    // compra ainda em aberto (ou já pronta mas não recebida), o caminho é
    // LIBERAR C/ PENDÊNCIA — que continua do lado, funcionando como sempre.
    const falta = kitDividido && !cap.cuidaDoMaterial ? [] : faltandoPara(modalSeriais!);   // fabricação/compra pendente é do material de adaptação (Almoxarifado), não da parte do Telecom
    if (falta.length) {
      alert(`Não dá para fechar o Kit 100%: ${falta.length} item(ns) de fabricação/compra ainda não chegaram.\n\n${textoFaltando(falta)}\n\nUse LIBERAR C/ PENDÊNCIA e confirme o recebimento no checklist quando o material chegar.`);
      return;
    }
    const erroConf = validarConferencia(conferencia);
    if (erroConf) { setTentouConfirmar(true); mostrarAviso(erroConf, 'atencao'); return; }

    // Item sob controle sem saldo não fecha Kit 100% — mesma regra que já vale
    // para peça de fabricação/compra que não chegou. A saída continua sendo
    // LIBERAR C/ PENDÊNCIA, que a fábrica já conhece (decidido em 24/09/2026).
    // Item sem controle não entra nesta conta.
    // Telecom: ainda não há estoque (22/10/2026), então nada se confere nem se baixa aqui (a separação do Rádio sem veículo em adaptação, 01/12/2026, também passa por este caminho)
    const semSaldo = !cap.temEstoque ? [] : await faltaDeEstoqueNoKit({ opl: modalSeriais!, linhas: conferencia });
    if (semSaldo.length) {
      alert(`Não dá para fechar o Kit 100%: ${semSaldo.length} item(ns) sob controle sem saldo no estoque.\n\n${textoFaltaEstoque(semSaldo)}\n\nConfira a prateleira ${podeContar ? 'e, se o material estiver lá, use "Contar agora" na linha do item' : '— se o material estiver lá, faça uma contagem no painel de estoque'}. Se não estiver, use LIBERAR C/ PENDÊNCIA.`);
      return;
    }

    // Tem saldo para esta OP, mas levar o material deixa outra OP já liberada a
    // descoberto. Não trava — quem chega primeiro leva —, só conta a verdade
    // para o Almoxarifado decidir com a informação na mão.
    const roubandoDeOutra = !cap.temEstoque ? [] : await reservaDeOutrasNoKit({ opl: modalSeriais!, linhas: conferencia });
    if (roubandoDeOutra.length) {
      const segue = await confirmar(
        `Atenção: este kit usa material que outra OP já tinha reservado.\n\n${textoReservaDeOutras(roubandoDeOutra)}\n\n`
        + `Pode seguir — a outra OP vira falta e entra na fila de compra ou fabricação. Fechar o kit assim mesmo?`);
      if (!segue) return;
    }

    // 0.2 (11/12/2026): a OP pode ter mudado de etapa enquanto o kit estava aberto; confere ANTES de baixar o estoque
    if (!await etapaConfere(modalSeriais!)) return;
    // OP mista: o kit também fecha fora da fila (pendência sanada) e sai com diferença, sem passar pela junção das partes: o serial que o outro setor gravou não pode ser apagado
    const seriaisDaOp = kitDividido ? seriaisDasPartes(modalSeriais!, setor, textoSeriais) : textoSeriais;
    const extraBase: ItemE = seriaisDaOp ? { seriais_equipamentos: seriaisDaOp } : {};
    if (conferencia.length) extraBase.kit_conferencia = registroConferencia(conferencia, currentUser, false, seriaisKitForm);

    // O material sai da prateleira aqui, tanto no Kit OK quanto no liberado com
    // pendência — nos dois casos o que foi separado já saiu. Só item com
    // controle de estoque movimenta; o resto passa batido (ver Estoque.tsx).
    // A baixa é da diferença, então conferir de novo (pendência sanada) não
    // conta o material duas vezes.
    const baixa = !cap.temEstoque ? null : await baixarKitDaOp({ opl: modalSeriais!, linhas: conferencia, currentUser });
    const recado = textoDaBaixa(baixa);
    // 0.6 (decisão D1, 11/12/2026): se a baixa falhou o kit FECHA mesmo assim (não se trava o chão de fábrica), mas a OP leva a marca e fica em vermelho no topo até alguém "refazer a baixa"
    const extra: ItemE = comMarcaDaBaixa(extraBase, baixa, new Date().toISOString(), currentUser?.nome);

    if (divergencias(conferencia).length) {
      // separado diferente da BOM: o kit segue, mas com pendência visível para PCP e Engenharia
      const texto = 'Diferença com a BOM — ' + resumoDivergencias(conferencia);
      if (!await setAlmox(modalSeriais!, 'Liberado com Pendencia', etapaAoFecharOKit(modalSeriais!, 'Aguardando Almox'),
        [texto, recado].filter(Boolean).join(' · '), extra)) return;
      if (baixaFalhou(baixa)) mostrarAviso(avisoDaBaixa(baixa, modalSeriais!.opl), 'erro');
      if (baixa?.negativos.length) {
        alert(`Kit liberado com pendência, mas o estoque ficou negativo em:\n${baixa.negativos.map(n => `• ${n.nome} (saldo ${n.saldo})`).join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`);
      }
      setModalSeriais(null); setSeriaisKitForm('');
      fetchAll();
      return;
    }
    const obs = [modalSeriais!._pendenciaSanada ? 'Pendencia sanada' : '', recado].filter(Boolean).join(' · ');
    // 01/12/2026: o Rádio sem veículo em adaptação não passa pelo PCP nem pela Adaptação: do Telecom vai para a liberação do Comercial, sem frete (RadioSemVeiculo.ts); o resto segue ao PCP como sempre
    // OP que já saiu da fila (pendência sanada com o carro na produção): fecha o kit sem mudar a etapa
    if (kitDividido && !foraDaFilaDoKit(modalSeriais)) { await concluirParteDoKit(extra, obs, textoSeriais); if (baixaFalhou(baixa)) mostrarAviso(avisoDaBaixa(baixa, modalSeriais!.opl), 'erro'); return; }
    if (!await setAlmox(modalSeriais!, 'Kit OK', etapaAoFecharOKit(modalSeriais!, statusDepoisDoKit(modalSeriais)), obs, extra)) return;
    if (baixaFalhou(baixa)) mostrarAviso(avisoDaBaixa(baixa, modalSeriais!.opl), 'erro');
    if (baixa?.negativos.length) {
      alert(`Kit confirmado, mas o estoque ficou negativo em:\n${baixa.negativos.map(n => `• ${n.nome} (saldo ${n.saldo})`).join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`);
    }
    setModalSeriais(null); setSeriaisKitForm('');
    fetchAll();
  });

  /**
   * Salva a separação pela metade (Etapa 8 — 28/09/2026).
   *
   * O Almoxarifado separa o que tem hoje, salva, e continua amanhã de onde
   * parou. O que foi marcado sai da prateleira agora — e a reserva é consumida
   * só na medida do que saiu, senão o disponível mentiria para mais.
   *
   * A OP não muda de status: continua esperando o kit fechar. Por isso aqui
   * não se cobra observação de diferença — item ainda não separado não é
   * divergência, é trabalho pela metade. A cobrança fica no fechamento.
   */
  const salvarSeparacaoParcial = umaVez('separacao', async () => {
    const opl = modalSeriais!;
    if (!conferencia.some(l => Number(l.separado) > 0)) {
      alert('Marque ao menos um item para salvar a separação.'); return;
    }
    setSalvandoSeparacao(true);
    try {
      if (!await etapaConfere(opl)) return;   // 0.2
      const baixa = cap.temEstoque ? await baixarKitDaOp({ opl, linhas: conferencia, currentUser }) : null;   // o Telecom não tem estoque: salvar a separação não baixa nada (16/12/2026)
      const recado = textoDaBaixa(baixa);
      const prontas = conferencia.filter(l => Number(l.separado) >= Number(l.planejado)).length;
      const gravarSep = comMarcaDaBaixa({ kit_conferencia: registroConferencia(conferencia, currentUser, false, seriaisKitForm) }, baixa, new Date().toISOString(), currentUser?.nome);   // guarda também o serial já digitado em cada item
      const { data: gravouSep, error: erroSep } = await supabase.from('oples').update({
        ...gravarSep,
        responsavel_almox: currentUser?.nome,
      }).eq('id', opl!.id).select('id');
      if (!erroSep && !gravouSep?.length) { mostrarAviso(`${cap.temEstoque ? 'O material já deu baixa no estoque, mas não' : 'Não'} foi possível gravar a separação: a OP ${opl.opl} não foi encontrada (foi excluída ou mudou). A lista foi atualizada.`, 'erro'); fetchAll(true); return; }
      // 7.50: o estoque já baixou; se a conferência não gravou, a pessoa precisa saber para salvar de novo (não baixa duas vezes)
      if (erroSep) { alert(cap.temEstoque ? `O material já deu baixa no estoque, mas a separação não foi gravada na OP: ${explicarErroDoBanco(erroSep)}\n\nClique em SALVAR SEPARAÇÃO de novo (o estoque não baixa duas vezes).` : `Não foi possível gravar a separação na OP: ${explicarErroDoBanco(erroSep)}\n\nClique em SALVAR SEPARAÇÃO de novo.`); return; }
      const { error: erroLogSep } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: opl!.id, numero_opl: opl!.opl, setor,
        evento: `Separação salva: ${prontas} de ${conferencia.length} item(ns)${recado ? ' — ' + recado : ''}`,
        status_anterior: opl!.status_geral, status_novo: opl!.status_geral,
        usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
      }]);
      if (erroLogSep) mostrarAviso(`Separação salva, mas o histórico de movimentação não foi gravado: ${explicarErroDoBanco(erroLogSep)}`, 'atencao');
      if (baixaFalhou(baixa)) mostrarAviso(avisoDaBaixa(baixa, opl.opl), 'erro');
      if (baixa?.negativos.length) {
        alert(`Separação salva, mas o estoque ficou negativo em:\n${baixa.negativos.map(n => `• ${n.nome} (saldo ${n.saldo})`).join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`);
      } else {
        alert(`Separação salva: ${prontas} de ${conferencia.length} item(ns).${recado ? '\n\n' + recado : ''}\n\nA OP continua no ${setor}, esperando o resto.`);
      }
      setModalSeriais(null); setSeriaisKitForm('');
      fetchAll();
    } finally { setSalvandoSeparacao(false); }
  });

  // 11/12/2026 (Onda 0): uma vez só por clique, e o que a janela pede é conferido antes de gravar.
  // 15/12/2026 (Onda 2, itens 2.1 e 2.2, decisão D4): a janela traz os ITENS (o que falta e quanto) e, depois de gravar a OP, o PCP e o Compras são avisados na caixa de Menções; o aviso que não sai
  // fica na tela em vermelho (a OP já foi gravada e isso não se desfaz).
  const registrarFalta = async (tipo: TipoDaFalta, op: Opl, dados: DadosDaFalta) => {
    const texto = textoDaFalta({ escolhidos: dados.escolhidos, texto: dados.texto });
    if (!await setAlmox(op, tipo === 'falta' ? 'Falta de Material' : 'Liberado com Pendencia', 'Aguardando Almox', texto)) return;
    if (tipo === 'falta') setModalFalta(null); else setModalPend(null);
    const aviso = await avisarDaFalta({ op, tipo, texto, setorOrigem: setor, usuario: currentUser });
    if (aviso.erro) mostrarAviso(`A OP ${op.opl} foi gravada, mas o aviso ao PCP e ao Compras NÃO saiu: ${aviso.erro}`, 'erro');
    else if (aviso.semHistorico) mostrarAviso(`O aviso saiu, mas o andamento da OP ${op.opl} não foi gravado (${aviso.semHistorico}).`, 'erro');
    fetchAll();
  };
  const faltaMaterial = umaVez('falta', async (dados: DadosDaFalta) => registrarFalta('falta', modalFalta!, dados));
  const liberarPendencia = umaVez('pend', async (dados: DadosDaFalta) => registrarFalta('pendencia', modalPend!, dados));

  // Pendencia sanada tambem libera o kit — passa pelo mesmo modal de seriais.
  const sanarPendencia = (opl: Opl) => abrirModalSeriais(opl, true);

  // Numero base de uma OP desmembrada: "A1419.2607/02" -> "A1419.2607".
  const baseOplDe = (opl: string | null | undefined) => (opl || '').replace(/\/\d+$/, '');
  const sufixoNum = (opl: string | null | undefined) => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };

  const kitOkLote = async (grupo: ItemE) => {
    if (await barradaPorPausa(grupo.irmaos)) return;
    const comFalta = grupo.irmaos.filter((o: Opl) => !(ehKitDividido(o) && !cap.cuidaDoMaterial) && faltandoPara(o).length);   // fabricação/compra pendente é do material de adaptação, não da parte do Telecom (03/12/2026)
    if (comFalta.length) {
      alert(`Não dá para fechar o Kit 100% em lote: ${comFalta.length} unidade(s) ainda esperam material de fabricação/compra (${comFalta.map((o: Opl) => o.opl).join(', ')}).\n\nUse C/ PENDÊNCIA EM LOTE.`);
      return;
    }
    // OP mista (03/12/2026): a parte do meu setor já concluída não conta como pendente (a OP espera o outro setor); o kit em lote fecha a parte de cada OP mista pelo mesmo caminho da janela unitária
    const pendentes = grupo.irmaos.filter((o: Opl) => o.status_almox !== 'Kit OK' && !(ehKitDividido(o) && parteConcluida(o, setor)));
    if (pendentes.length === 0) { alert('Todas as unidades deste lote ja estao com kit 100%.'); return; }
    setSeriaisLoteTexto('');
    setModalSeriaisLote({ base: grupo.base, irmaos: pendentes });
  };

  // Cada linha colada (Ctrl+C na planilha, Ctrl+V aqui) = uma unidade, na
  // ordem /01../NN das que ainda não têm kit — como cada unidade leva
  // equipamento(s)/serial(is) diferentes, não dá pra casar por chassi/placa
  // como no import de técnicos; a ordem da lista é o identificador.
  const aplicarSeriaisLote = umaVez('lote-seriais', async () => {
    const linhas = seriaisLoteTexto.split('\n').map(l => l.trim()).filter(Boolean);
    const { irmaos } = modalSeriaisLote!;
    // OP mista no Almoxarifado (03/12/2026): o serial é do rádio, que é do Telecom; a parte do Almoxarifado fecha sem ele, então o lote só dele pode seguir sem nenhuma linha
    const lotesSoDeMistaDoAlmox = cap.cuidaDoMaterial && irmaos.every((o: Opl) => ehKitDividido(o));
    if (linhas.length === 0 && !lotesSoDeMistaDoAlmox) return;
    setAplicandoSeriaisLote(true);
    // Onda 0, item 0.3: o lote que para no meio NÃO esvazia a janela: ficam as OPs que faltam e as linhas coladas que ainda não foram usadas (na mesma ordem)
    let sobra = null as { irmaos: Opl[]; texto: string } | null;
    try {
      const avisos: string[] = [];
      const falhasDaBaixa: string[] = [];
      // 7.50: se uma OP não grava, o lote PARA ali (as seguintes não são tentadas) e o aviso diz até onde foi
      let aplicadas = 0, parouEm: string | null = null;
      const quantas = lotesSoDeMistaDoAlmox ? irmaos.length : Math.min(linhas.length, irmaos.length);
      for (let i = 0; i < quantas; i++) {
        if (!await etapaConfere(irmaos[i])) { parouEm = irmaos[i].opl; break; }   // 0.2: antes de baixar o estoque
        const baixa = await baixarNoLote(irmaos[i]);
        if (baixa?.negativos?.length) avisos.push(`${irmaos[i].opl}: ${baixa.negativos.map(n => n.nome).join(', ')}`);
        if (baixaFalhou(baixa)) falhasDaBaixa.push(avisoDaBaixa(baixa, irmaos[i].opl));
        const mista = ehKitDividido(irmaos[i]);
        const marcar = (x: ItemE) => comMarcaDaBaixa(x, baixa, new Date().toISOString(), currentUser?.nome);
        // OP mista: o serial é de quem serializa o rádio (o Telecom), e o Telecom não confere a BOM (o Almoxarifado, sim); cada setor fecha só a sua parte
        const gravou = mista
          ? await concluirParteDoKit(marcar({ ...(!cap.cuidaDoMaterial ? {} : conferenciaLote(irmaos[i])), ...(!cap.cuidaDoMaterial ? { seriais_equipamentos: linhas[i] ?? '' } : {}) }), textoDaBaixa(baixa), !cap.cuidaDoMaterial ? (linhas[i] ?? '') : '', irmaos[i])
          : await setAlmox(irmaos[i], 'Kit OK', statusDepoisDoKit(irmaos[i]), textoDaBaixa(baixa),
            marcar({ seriais_equipamentos: linhas[i], ...conferenciaLote(irmaos[i]) }));
        if (!gravou) { parouEm = irmaos[i].opl; break; }
        aplicadas++;
      }
      if (avisos.length) {
        alert(`Kit fechado em lote, mas o estoque ficou negativo em:\n${avisos.join('\n')}\n\nVale conferir a prateleira e fazer uma contagem.`);
      }
      if (falhasDaBaixa.length) mostrarAviso(falhasDaBaixa.join('\n\n'), 'erro');
      if (parouEm) { sobra = restoDoLote(linhas, irmaos as Opl[], aplicadas); mostrarAviso(frasePararDoLote(parouEm, aplicadas, 'fecharam o kit'), 'erro'); }
    } finally {
      setAplicandoSeriaisLote(false);
      if (sobra) { setModalSeriaisLote({ ...modalSeriaisLote!, irmaos: sobra.irmaos }); setSeriaisLoteTexto(sobra.texto); }
      else { setModalSeriaisLote(null); setSeriaisLoteTexto(''); }
      fetchAll();
    }
  });

  // O kiting em lote também traz a lista de seriais pronta (27/10/2026): lê quais itens de cada unidade têm número de série antes de abrir a janela
  const abrirKitEnvioLote = async (base: string, ops: Opl[]) => {
    if (await barradaPorPausa(ops)) return;
    const r = await modelosDasOps(ops);
    if (r.erro) mostrarAviso(`Não consegui conferir quais itens têm número de série (${r.erro}). Informe produto e serial à mão.`, 'atencao');
    setModalKitEnvioLote({ base, ops, modelos: r.erro ? {} : r.modelos });
  };

  // Kit 100% do lote de Venda para Envio: seriais produto a produto (mesmo formato da
  // embalagem) e a OP segue direto para a embalagem, como no EMBALAR E ENVIAR unitário.
  const aplicarKitEnvioLote = umaVez('lote-envio', async (porOp: ItemE) => {
    const { base, ops } = modalKitEnvioLote!;
    setProcessandoLote(true);
    // Onda 0, item 0.3: o lote que para no meio mantém a janela aberta, com o que foi digitado, só com as unidades que faltam
    let sobraOps = null as Opl[] | null;
    try {
      let aplicadas = 0, parouEm: string | null = null;
      const falhasDaBaixa: string[] = [];
      for (const o of ops) {
        const itens = porOp[String(o.id)] || [];
        if (!await etapaConfere(o)) { parouEm = o.opl; break; }   // 0.2: antes de baixar o estoque
        const baixa = await baixarNoLote(o);
        if (baixaFalhou(baixa)) falhasDaBaixa.push(avisoDaBaixa(baixa, o.opl));
        const gravou = await setAlmox(o, 'Kit OK', STATUS_EMBALAGEM,
          [`Kit 100% em lote (${ops.length} unidades de ${base})`, textoDaBaixa(baixa)].filter(Boolean).join(' · '), comMarcaDaBaixa({
          seriais_itens: itens,
          seriais_equipamentos: itens.map((x: ItemE) => `${x.produto}: ${x.serial}`).join('\n'),
          ...conferenciaLote(o),
        }, baixa, new Date().toISOString(), currentUser?.nome));
        if (!gravou) { parouEm = o.opl; break; }   // 7.50: para na primeira que não grava
        aplicadas++;
      }
      if (falhasDaBaixa.length) mostrarAviso(falhasDaBaixa.join('\n\n'), 'erro');
      if (parouEm) { sobraOps = (ops as Opl[]).slice(aplicadas); mostrarAviso(frasePararDoLote(parouEm, aplicadas, 'fecharam o kit'), 'erro'); }
    } finally {
      setProcessandoLote(false);
      if (sobraOps) setModalKitEnvioLote({ ...modalKitEnvioLote!, ops: sobraOps });
      else setModalKitEnvioLote(null);
      fetchAll();
    }
  });

  const abrirLoteAcao = (tipo: string, grupo: ItemE) => {
    setObsLoteAcao('');
    setModalLoteAcao({ tipo, base: grupo.base, irmaos: grupo.irmaos });
  };

  const confirmarLoteAcao = umaVez('lote-acao', async () => {
    if (!obsLoteAcao.trim()) { alert('Descreva o material/pendencia.'); return; }
    const { tipo, irmaos } = modalLoteAcao!;
    const alvo = irmaos.filter((o: Opl) => tipo === 'falta' ? o.status_almox !== 'Falta de Material' : o.status_almox !== 'Liberado com Pendencia');
    if (alvo.length === 0) { alert('Nenhuma unidade deste lote se aplica.'); return; }
    if (await barradaPorPausa(alvo)) return;
    setProcessandoLote(true);
    try {
      let aplicadas = 0, parouEm = null;
      for (const opl of alvo) {
        const gravou = await setAlmox(opl, tipo === 'falta' ? 'Falta de Material' : 'Liberado com Pendencia', 'Aguardando Almox', obsLoteAcao);
        if (!gravou) { parouEm = opl.opl; break; }   // 7.50
        aplicadas++;
      }
      if (parouEm) alert(`O lote parou na OP ${parouEm}: ${aplicadas} unidade(s) foram marcadas e as demais continuam como estavam. Confira a lista e repita para as que faltam.`);
      // Onda 2 (15/12/2026): UM aviso ao PCP e ao Compras para o lote inteiro (texto livre: a lista de itens vale só na janela de uma OP)
      if (aplicadas > 0) {
        const aviso = await avisarDaFalta({ op: alvo[0], tipo: tipo === 'falta' ? 'falta' : 'pendencia', texto: `${obsLoteAcao.trim()} (${aplicadas} unidade(s) do lote ${baseOplDe(alvo[0].opl)})`, setorOrigem: setor, usuario: currentUser });
        if (aviso.erro) mostrarAviso(`As unidades foram gravadas, mas o aviso ao PCP e ao Compras NÃO saiu: ${aviso.erro}`, 'erro');
      }
    } finally {
      setProcessandoLote(false);
      setModalLoteAcao(null); setObsLoteAcao('');
      fetchAll();
    }
  });

  // Data de entrada da OP é coluna do tipo date: o dia vem do texto (R16, 05/10/2026). Antes era `new Date(d)`, que mostrava o dia anterior (0 de 4 batiam com o banco).
  const fmtDt = (d: string | null | undefined) => diaBR(d);
  // ── Onda 1: a fila por prazo ──
  /** O que ainda falta chegar para ESTA linha (no Telecom a OP mista não trava o kit pela pendência da outra parte, como sempre foi). */
  const faltandoNaLinha = (o: Opl) => (ehKitDividido(o) && !cap.cuidaDoMaterial ? [] : soComplemento(o) ? [] : faltandoPara(o));
  const sinaisDa = (o: Opl): SinaisDaOp => ({
    pausada: !!o.pausa_comercial_em,
    esperandoMaterial: faltandoNaLinha(o).length > 0,
    statusAlmox: o.status_almox,
    envio: o.status_geral === STATUS_EMBALAGEM || ehEnvio(o),
    semBom: o.status_bom !== 'BOM Liberado' && !vaiDiretoAoTelecom(o),
    feita: !!o.saida_conjunta_pronta_em || (o.status_almox === 'Kit OK' && o.status_geral !== STATUS_EMBALAGEM),
    semEstoque: sinaisEstoque.has(String(o.id)),
  });
  const hoje = hojeISO();
  // 5.10: as OPs marcadas que continuam na fila (a que saiu deixa de contar sozinha). Só o Almoxarifado marca e imprime: o Telecom não tem lista de material nem endereço de prateleira.
  const marcadasNaFila = opls.filter(o => marcadas.has(String(o.id)));
  const avisarImpressao = (r: ResultadoDaImpressao) => {
    if (r.bloqueada) mostrarAviso('Não foi possível abrir a janela de impressão: o navegador bloqueou. Libere as janelas deste site e tente de novo.', 'atencao');
    else if (r.semEnderecos) mostrarAviso('O papel saiu, mas não foi possível ler os endereços de prateleira.', 'atencao');
  };

  const celulaDoPrazo = (prazo: string | null | undefined) => {
    const p = situacaoDoPrazo(prazo, hoje);
    return (
      <td className="acn-alm-prazo">
        {p.dia && <div>{fmtDt(p.dia)}</div>}
        {p.aviso && (p.tom === 'neutro' ? <span className="acn-ajuda">{p.aviso}</span> : <Selo familia={p.tom} ponto={false}>{p.aviso}</Selo>)}
      </td>
    );
  };
  // item 3.2: o motivo vale para a passagem atual pela fila (o banco limpa quando a OP volta); cada escolha fica no histórico
  const abrirMotivo = (ops: Opl[], titulo: string) => {
    const atual = ops.find(o => o.almox_motivo_espera);
    setMotivoCod(atual?.almox_motivo_espera || ''); setMotivoObs(atual?.almox_motivo_obs || ''); setModalMotivo({ ops, titulo });
  };
  const salvarMotivo = umaVez('motivo', async (codigo: string | null) => {
    const ops = modalMotivo?.ops || [];
    const obs = motivoObs.trim();
    if (codigo !== null) { const erro = erroDoMotivo(codigo, obs); if (erro) { alert(erro); return; } }
    const texto = textoDoMotivo(codigo, obs);
    for (const o of ops) {
      const novo = { almox_motivo_espera: codigo, almox_motivo_obs: codigo === null ? null : obs || null };
      const { data, error } = await supabase.from('oples').update(novo).eq('id', o.id).eq('status_geral', o.status_geral).select('id');
      if (error) { alert(`Não foi possível gravar o motivo da OP ${o.opl}: ${explicarErroDoBanco(error)}`); return; }
      if (!data?.length) { mostrarAviso(FRASE_OP_MUDOU(o.opl), 'erro'); setModalMotivo(null); fetchAll(true); return; }
      logChange({ module: modulo, entityType: 'oples', entityId: o.id, changeType: 'UPDATE',
        oldRow: { almox_motivo_espera: o.almox_motivo_espera, almox_motivo_obs: o.almox_motivo_obs }, newRow: novo, user: currentUser });
      const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: o.id, numero_opl: o.opl, setor,
        evento: codigo === null ? 'Motivo da espera do kit retirado' : `Motivo da espera do kit: ${texto}`,
        status_anterior: o.status_geral, status_novo: o.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
      }]);
      if (erroLog) mostrarAviso(`O motivo da OP ${o.opl} foi gravado, mas o histórico não: ${explicarErroDoBanco(erroLog)}`, 'atencao');
    }
    setModalMotivo(null);
    fetchAll(true);
  });

  const mostrarOpsNovas = () => {
    opsNovas.forEach(o => idsNaTela.current.add(String(o.id)));
    setOpls(atual => [...atual, ...opsNovas]);
    setOpsNovas([]);
  };

  // Etapa 12e12 (06/10/2026): a tela inteira no molde do guia (tabela, selos, botões, janelas). Nenhum campo, texto, consulta,
  // gravação ou regra foi mexido: só a aparência. A cor de cada situação vem da família do guia, não de hex escrito à mão.
  const FAMILIA_STATUS_KIT: Record<string, Familia> = { 'Kit OK': 'ok', 'Falta de Material': 'erro', 'Liberado com Pendencia': 'atencao' };
  const ROTULO_STATUS_KIT: Record<string, string> = { 'Kit OK': 'Kit 100%', 'Falta de Material': 'Falta Mat.', 'Liberado com Pendencia': 'Com Pendencia' };

  // 4.1 (15/12/2026): a janela de embalar lê o que falta a cada desenho; é a mesma conta do botão Finalizar
  const leitEmb = modalEmbalagem ? leituraDaEmbalagem() : null;
  const faltasEmb = leitEmb ? faltasDaEmbalagem(entradaDaEmbalagem(leitEmb)) : [];
  const passosEmb = passosDaEmbalagem(faltasEmb, fotosEnvio.length);
  const destinoFechado = destinoRecolhido(faltasEmb, destinoEscolhido);

  return (
    <div>
      {pedindoTerceiro && (
        <Suspense fallback={null}>
          <SolicitarServicoDeTerceiro currentUser={currentUser} onClose={() => setPedindoTerceiro(false)} aoPedido={() => setPedindoTerceiro(false)} />
        </Suspense>
      )}
      {pendNaoLidas.length > 0 && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          {frasePendenciasNaoLidas(pendNaoLidas)} Enquanto isso o Kit 100% e o envio ficam travados.
        </Faixa>
      )}
      {erroLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível ler as OPs {cap.doSetor} ({erroLeitura}). Isso não quer dizer que não haja OP aguardando{opls.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.
        </Faixa>
      )}
      {/* Onda 0 (11/12/2026): o que NÃO pode passar calado fica fixo e vermelho, com a ação ao lado */}
      <FretesSemPedido setor={setor} currentUser={currentUser} ciclo={cicloDaFila} naFaixa={fretesPorAbrir.map(f => f.opId)} aoAbrir={aoAbrirPedidoQueFaltava} />
      {fretesPorAbrir.map(f => (
        <Faixa key={f.opId} tom="erro" acao={<Botao pequeno disabled={ocupado('frete-' + f.opId)} onClick={() => { void abrirFreteDeNovo(f); }}>{ocupado('frete-' + f.opId) ? 'Abrindo...' : 'Tentar de novo'}</Botao>}>
          {textoDoFretePorAbrir(f)}
        </Faixa>
      ))}
      {erroSanadas && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível conferir se o PCP avisou pendência sanada em OPs que já saíram da fila ({erroSanadas}). Isso não quer dizer que não haja.
        </Faixa>
      )}
      {cap.temEstoque && erroBaixas && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível conferir se há baixa de estoque a refazer ({erroBaixas}). Isso não quer dizer que não haja.
        </Faixa>
      )}
      {cap.temEstoque && erroAguardando && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível conferir se já há pedido de compra para a falta das OPs ({erroAguardando}). Isto NÃO quer dizer que não haja: confira no Compras antes de pedir de novo.
        </Faixa>
      )}
      {cap.temEstoque && erroSinalEstoque && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
          Não foi possível conferir se o estoque cobre as listas de material ({erroSinalEstoque}). A falta que aparecer na separação continua valendo.
        </Faixa>
      )}
      {cap.temEstoque && baixasAFazer.map(o => {
        const m = baixaPendenteDaOp(o)!;
        return (
          <Faixa key={o.id} tom="erro" acao={<Botao pequeno disabled={ocupado('baixa-' + o.id)} onClick={() => { void refazerABaixa(o); }}>{ocupado('baixa-' + o.id) ? 'Refazendo...' : 'Refazer a baixa'}</Botao>}>
            <LinkOpl opl={o} currentUser={currentUser} /> — o kit fechou, mas o material NÃO baixou por completo do estoque (falha{m.por ? ` registrada por ${m.por}` : ''}): {textoDaBaixaPendente(m)}
          </Faixa>
        );
      })}
      {cap.temPainelDoDia && (
        <Abas className="acn-set-abas" ativa={aba} onChange={setAba} itens={[
          { id: 'fila', rotulo: 'Fila', icone: mdiFormatListChecks, contagem: loading || (erroLeitura && !opls.length) ? null : opls.length },
          { id: 'conferir', rotulo: 'A conferir', icone: mdiClipboardCheckOutline,   // "!" = não deu para ler a fabricação pronta (a aba mostra o erro)
            contagem: nFabricacao === 'erro' || nSobras === 'erro' ? '!' : oplsPendenciaAlmox.length + oplsSanadas.length + (nFabricacao || 0) + (nSobras || 0) || null },
          { id: 'estoque', rotulo: 'Estoque', icone: mdiWarehouse },
          { id: 'demandas', rotulo: 'Demandas', icone: mdiInboxArrowDownOutline, contagem: nDemandasSetor + nDemandasGerais || null },
          { id: 'historico', rotulo: 'Histórico', icone: mdiHistory },
        ]} />
      )}

      {/* ── Aba A conferir (14/12/2026): o que chegou e espera a conferência do Almoxarifado. No Telecom, que não tem abas, a pendência segue no alto da fila, como sempre ── */}
      <div hidden={cap.temAbas && aba !== 'conferir'}>
      {oplsSanadas.length > 0 && (
        <div className="sec-card">
          <div className="sec-hdr acn-eng-hdr-erro">
            <span className="acn-alm-titulo"><Icone path={mdiToolboxOutline} size={16} /> Pendência sanada pelo PCP: fechar o kit ({oplsSanadas.length})</span>
          </div>
          <div className="sec-body">
            <div className="acn-ajuda acn-alm-espaco">
              Estas OPs já saíram da fila (estão na produção ou adiante). Confira o material que faltava para o estoque baixar; a OP continua na etapa em que está.
            </div>
            {oplsSanadas.map(o => (
              <div key={o.id} className="acn-alm-pend">
                <div className="acn-alm-pend-titulo">
                  <LinkOpl opl={o} currentUser={currentUser} />
                  <span className="acn-ajuda">{o.cliente_nome || '—'} · {o.status_geral}</span>
                </div>
                <div className="acn-ajuda acn-alm-espaco">{o.obs_almox}</div>
                <Botao variante="primario" pequeno onClick={() => sanarPendencia(o)}>CONFERIR O KIT</Botao>
              </div>
            ))}
          </div>
        </div>
      )}
      {oplsPendenciaAlmox.length > 0 && (
        <div className="sec-card">
          {/* o ▾/▸ e o mostra/esconde do corpo são só do collapse global (clique em
              qualquer .sec-hdr, ver DashboardTab.tsx) — um estado próprio aqui
              brigava com ele e o painel nunca aparecia, mesmo com dado carregado
              (achado em 23/09/2026, o mesmo bug do painel de pendências do PCP). */}
          <div className="sec-hdr acn-alm-hdr-atencao">
            <span className="acn-alm-titulo"><Icone path={mdiToolboxOutline} size={16} /> Material de pendência aguardando recebimento ({oplsPendenciaAlmox.length})</span>
          </div>
          <div className="sec-body">
              <div className="acn-ajuda acn-alm-espaco">
                O setor concluiu o item — falta só confirmar aqui que o material chegou.
                Vale para OP que já está em produção (liberada com pendência) e também para a que
                ainda está na fila de kiting: sem esta confirmação, o Kit 100% não fecha.
              </div>
              {oplsPendenciaAlmox.map(o => (
                <div key={o.id} className="acn-alm-pend">
                  <div className="acn-alm-pend-titulo">
                    <LinkOpl opl={o} currentUser={currentUser} />
                    <span className="acn-ajuda">{o.cliente_nome || '—'} · {o.status_geral}</span>
                  </div>
                  <ChecklistPendencias op={o} vinculos={(pendPorOp.get(String(o.id)) || []).map((p: ItemE) => ({ ...p, grupo: 'demanda' }))}
                    modo="almox" currentUser={currentUser} compacto
                    onMudou={() => fetchAll(true)} />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* FABRICAÇÃO PRONTA — peça feita aqui dentro esperando a conferência que faz o saldo subir. É fila de balcão, tem gente esperando do outro lado. */}
      {cap.cuidaDoMaterial && <PainelFabricacaoRecebimento currentUser={currentUser} onCreditou={() => fetchAll(true)} onContagem={setNFabricacao} />}
      {/* 5.11 (16/12/2026): o material baixado de OP cancelada ou devolvida */}
      {cap.temEstoque && <PainelSobrasDeOp currentUser={currentUser} onMudou={() => fetchAll(true)} onContagem={setNSobras} />}
      {cap.cuidaDoMaterial && !loading && !oplsPendenciaAlmox.length && !oplsSanadas.length && nFabricacao === 0 && nSobras === 0 && <div className="acn-empty">Nada esperando conferência agora.</div>}
      </div>

      {/* ── Aba Fila: os kits ── */}
      <div hidden={aba !== 'fila'}>
      {cap.temPainelDoDia && !loading && opls.length > 0 && (() => {
        const r = resumoDaFila(opls, hojeISO());
        const num = (n: number | null) => (n === null ? '—' : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }));
        return (
          <div className="acn-kpis acn-alm-hoje" data-painel="hoje">
            <div className="acn-kpi"><span className="rot">Na fila</span><span className="val acn-num">{r.total}</span><span className="sub">OPs aguardando</span></div>
            <div className="acn-kpi"><span className="rot">{r.atrasadas > 0 && <i data-acn-familia="erro" />}Atrasadas</span><span className={'val acn-num' + (r.atrasadas > 0 ? ' acn-txt-erro' : '')}>{r.atrasadas}</span><span className="sub">passaram do prazo</span></div>
            <div className="acn-kpi"><span className="rot">Espera do meio</span><span className="val acn-num">{num(r.esperaMediana)}</span><span className="sub">dias: metade espera até isso</span></div>
            <div className="acn-kpi"><span className="rot">A mais antiga</span><span className="val acn-num">{r.maisAntiga ? r.maisAntiga.dias : '—'}</span><span className="sub">{r.maisAntiga ? `dias · ${r.maisAntiga.opl}` : ''}</span></div>
            <div className="acn-kpi"><span className="rot">Kit fecha em</span><span className="val acn-num">{kitEmHoras?.mediana == null ? '—' : `${num(kitEmHoras.mediana)} h`}</span><span className="sub">{kitEmHoras?.n ? `úteis: metade de ${kitEmHoras.n} kits (30 dias)` : 'últimos 30 dias'}</span></div>
          </div>
        );
      })()}
      <div className="sec-card">
        <div className="sec-hdr">
          <span>{cap.tituloDaFila} ({filtrarOpls(opls, busca).filter(o => passaNoFiltro(filtroFila, sinaisDa(o))).length})</span>
          {/* qualquer pessoa pede (decidido em 22/11/2026): película, pintura, lavagem… feitos por quem é de fora; o quadro está em Serviços de terceiros */}
          {cap.pedeServicoDeTerceiro && <Botao pequeno variante="secundario" icone={mdiAccountWrenchOutline} onClick={() => setPedindoTerceiro(true)}>Solicitar serviço de terceiro</Botao>}
        </div>
        <BuscaOplInput busca={busca} setBusca={setBusca} />
        <div className="acn-alm-filtros">
          <Chips rotulo="Mostrar" ativo={filtroFila} onChange={setFiltroFila}
            itens={FILTROS_DA_FILA.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: loading ? null : filtrarOpls(opls, busca).filter(o => passaNoFiltro(f.id, sinaisDa(o))).length }))} />
          <Chips rotulo="Ordem" ativo={ordemFila} onChange={setOrdemFila} itens={ORDENS_DA_FILA.map(o => ({ id: o.id, rotulo: o.rotulo }))} />
        </div>
        {opsNovas.length > 0 && (
          <Faixa tom="info" acao={<Botao pequeno variante="primario" onClick={mostrarOpsNovas}>Atualizar a lista</Botao>}>
            {opsNovas.length === 1 ? `Chegou 1 OP nova na fila (${opsNovas[0].opl}).` : `Chegaram ${opsNovas.length} OPs novas na fila.`}
          </Faixa>
        )}
        <div className="sec-body acn-rolagem">
          {loading ? <div className="acn-empty">Carregando...</div> : opls.length === 0 ? (
            <div className="acn-empty">Nenhuma OP aguardando {cap.aFila}.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                {cap.imprimeDaFila && (() => {
                  const ids = filtrarOpls(opls, busca).filter(o => passaNoFiltro(filtroFila, sinaisDa(o))).map(o => String(o.id));
                  return <th className="acn-alm-col-marcar"><CaixaDaFila estado={estadoDoGrupo(ids, marcadas)} rotulo="Marcar todas as OPs desta lista" aoMudar={m => setMarcadas(s => alternarGrupo(s, ids, m))} /></th>;
                })()}
                <th title="Prazo de entrega">Prazo</th><th>Na fila há</th><th>OP e cliente</th><th>Veículo</th><th>Qtd</th><th>Tipo Projeto</th><th>BOM</th><th>Ações</th>
              </tr></thead>
              <tbody>
                {(() => {
                  const listaFiltrada = filtrarOpls(opls, busca).filter(o => passaNoFiltro(filtroFila, sinaisDa(o)));
                  const basesJaRenderizadas = new Set();
                  const itens = [];
                  for (const o of listaFiltrada) {
                    const base = baseOplDe(o.opl);
                    const irmaos = opls.filter(x => baseOplDe(x.opl) === base);
                    if (irmaos.length > 1) {
                      if (basesJaRenderizadas.has(base)) continue;
                      basesJaRenderizadas.add(base);
                      itens.push({ tipo: 'lote', base, irmaos: [...irmaos].sort((a,b) => sufixoNum(a.opl) - sufixoNum(b.opl)) });
                    } else {
                      itens.push({ tipo: 'single', row: o });
                    }
                  }

                  if (!itens.length) return (
                    <tr><td colSpan={cap.imprimeDaFila ? 9 : 8}>
                      <div className="acn-empty">Nenhuma OP neste filtro{busca.trim() ? ' e nesta busca' : ''}.</div>
                      {filtroFila !== 'todas' && <Botao pequeno onClick={() => setFiltroFila('todas')}>Mostrar todas</Botao>}
                    </td></tr>
                  );
                  const ordenados = ordenarFila(itens, item => (item.tipo === 'lote' ? item.irmaos! : [item.row!]), ordemFila);

                  const renderLinhaOpl = (o: Opl) => {
                    const falta = faltandoNaLinha(o);
                    const porque = falta.length ? resumoDaFalta(falta) : null;
                    const embalar = o.status_geral === STATUS_EMBALAGEM;
                    const semKit = embalar || !!o.saida_conjunta_pronta_em;   // só embalar, ou já embalada esperando a saída conjunta: não há falta nem pendência a apontar
                    const menu: ItemMenu[] = [
                      { rotulo: 'Falta material', oculto: semKit, onClick: () => setModalFalta(o) },
                      { rotulo: 'Liberar com pendência', oculto: semKit, onClick: () => setModalPend(o) },
                      { rotulo: 'Sanar pendência', oculto: semKit || o.status_almox !== 'Liberado com Pendencia', onClick: () => sanarPendencia(o) },
                      { rotulo: 'Motivo da espera', onClick: () => abrirMotivo([o], `OP ${o.opl}`) },
                      { rotulo: 'Devolver', icone: mdiArrowULeftTop, titulo: 'Devolver para refazer o kit ou para o PCP rever a BOM', onClick: () => setModalDevolver(o) },
                      { rotulo: 'Imprimir lista', icone: mdiPrinterOutline, oculto: !cap.imprimeDaFila || !o.bom_itens?.length, titulo: 'A lista de separação desta OP, sem abrir o kiting', onClick: () => { void imprimirListaDaOp(o, setor).then(avisarImpressao); } },
                      { rotulo: 'Imprimir etiqueta da caixa', icone: mdiTagOutline, oculto: !cap.imprimeDaFila, onClick: () => { void imprimirEtiquetasDeCaixa([o]).then(avisarImpressao); } },
                      { rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) },
                    ];
                    return (
                    <tr key={o.id} className={oplsNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                      {cap.imprimeDaFila && <td className="acn-alm-col-marcar"><CaixaDaFila estado={marcadas.has(String(o.id)) ? 'todas' : 'nenhuma'} rotulo={`Marcar a OP ${o.opl}`} aoMudar={m => setMarcadas(s => alternarGrupo(s, [String(o.id)], m))} /></td>}
                      {celulaDoPrazo(o.data_prevista_entrega)}
                      <td className="acn-alm-prazo">{textoNaFila(o, hoje)}</td>
                      <td>
                        <LinkOpl opl={o} currentUser={currentUser} />
                        {o.cliente_nome && <div className="acn-alm-cliente">{o.cliente_nome}</div>}
                        {/* 1.4: situação, observação e responsável só aparecem quando preenchidos */}
                        {o.status_almox && FAMILIA_STATUS_KIT[o.status_almox] && <div className="acn-alm-embalar"><Selo familia={FAMILIA_STATUS_KIT[o.status_almox]} ponto={false}>{ROTULO_STATUS_KIT[o.status_almox]}</Selo></div>}
                        {(foiAvisado(o) || o.obs_almox) && <div className="acn-alm-obs acn-texto-medio">{foiAvisado(o) && <><Selo familia="erro" ponto={false}>PCP: feche o kit</Selo>{' '}</>}{o.obs_almox}</div>}
                        {o.responsavel_almox && <div className="acn-ajuda">Responsável: {o.responsavel_almox}</div>}
                        {sinaisEstoque.get(String(o.id)) && (() => { const r = resumoDoSinalDeEstoque(sinaisEstoque.get(String(o.id))!); return <div className="acn-alm-embalar" data-teste="sinal-estoque"><Selo familia="erro" ponto={false} title={r.title}><Icone path={mdiAlertOutline} size={13} /> {r.texto}</Selo></div>; })()}
                        {(() => { const ag = textoDoAguardando(aguardandoPorOp.get(String(o.opl)) || []); return ag ? <div className="acn-alm-embalar" data-teste="aguardando-pc"><Selo familia={ag.atrasado ? 'erro' : 'info'} ponto={false} title={ag.title}><Icone path={mdiTruckOutline} size={13} /> {ag.texto}</Selo></div> : null; })()}
                        {textoDoMotivo(o.almox_motivo_espera, o.almox_motivo_obs) && <div className="acn-alm-embalar"><Selo familia="atencao" ponto={false}>Espera: {textoDoMotivo(o.almox_motivo_espera, o.almox_motivo_obs)}</Selo></div>}
                        {/* Sem isto a linha fica idêntica a uma de kiting — e
                            o "Status Kit" dela já é Kit 100% da primeira
                            passagem, o que faria parecer que não há o que fazer. */}
                        {o.status_geral === STATUS_EMBALAGEM && (
                          <div className="acn-alm-embalar"><Selo familia="info" ponto={false}>
                            <Icone path={mdiPackageVariantClosed} size={13} /> {ehEnvio(o) ? 'EMBALAR — NÃO PASSA POR PRODUÇÃO' : 'EMBALAR — PRODUÇÃO CONCLUÍDA'}
                          </Selo></div>
                        )}
                        {/* Telecom, T3 (22/10/2026): venda com linhas dos dois setores. Cada um separa e embala só as linhas dele; o frete é um só, aberto quando o último terminar */}
                        {ehVendaComposta(o) && (
                          <div className="acn-alm-embalar"><Selo familia="atencao" ponto={false}
                            title={`Suas linhas nesta venda: ${linhasDoSetor(o, setor).map(l => `${l.quantidade}× ${l.nome}`).join('; ')}\n\nLinhas do ${outroSetor(setor)}: ${linhasDoSetor(o, outroSetor(setor)).map(l => `${l.quantidade}× ${l.nome}`).join('; ')}`}>
                            VENDA COMPOSTA — você separa {linhasDoSetor(o, setor).length} linha(s){parteConcluida(o, outroSetor(setor)) ? `; o ${outroSetor(setor)} já embalou a dele` : `; o ${outroSetor(setor)} separa as outras`}
                          </Selo></div>
                        )}
                        {(remessasPorOp.get(String(o.id)) || []).length > 0 && (
                          <div className="acn-alm-embalar"><Selo familia="atencao" ponto={false} title="Envio parcial: cada remessa tem o seu frete; a OP só segue quando tudo tiver saído">
                            <Icone path={mdiTruckOutline} size={13} /> ENVIO PARCIAL — {resumoDeRemessas(o, remessasPorOp.get(String(o.id))!)}
                          </Selo></div>
                        )}
                        {/* E3 (03/11/2026): a OP só sai da fila com kits E itens completos. Vermelho porque é pendência que alguém precisa resolver; passou do prazo, o selo diz. */}
                        {pendenteDe(o).length > 0 && (() => {
                          const pend = pendenteDe(o);
                          const dias = diasComPendencia(remessasPorOp.get(String(o.id)) || [], pend, hojeISO());
                          return (
                            <div className="acn-alm-embalar"><Selo familia="erro" ponto={false} title="Itens que saíram faltando nas remessas e ainda não foram enviados. Clique para registrar o complemento." onClick={() => abrirComplemento(o)}>
                              <Icone path={mdiAlertOutline} size={13} /> Falta enviar: {textoDoPendente(pend)}{dias > 0 ? ` · há ${dias} dia(s)` : ''}{dias >= PRAZO_PENDENCIA_ENVIO_DIAS ? ' — ATRASADO' : ''}
                            </Selo></div>
                          );
                        })()}
                      </td>
                      <td className="acn-alm-veic">
                        <VeiculoOuEnvio o={o} />
                      </td>
                      <td><span className={(o.quantidade||1)>1 ? 'acn-txt-info' : 'acn-ajuda'}>{o.quantidade||1}</span></td>
                      <td className="acn-texto-medio">{o.tipo_projeto}</td>
                      <td>
                        {o.status_bom === 'BOM Liberado'
                          ? <Selo familia="ok" ponto={false}>BOM OK</Selo>
                          : vaiDiretoAoTelecom(o)
                            // 01/12/2026: Rádio sem veículo não passa pelo PCP, então não tem BOM e nada fica esperando por ela
                            ? <Selo familia="neutro" ponto={false} title="Rádio sem veículo: vai direto para o Telecom, sem passar pelo PCP. Não tem BOM e não precisa de uma.">Sem BOM</Selo>
                            : <Selo familia="atencao" ponto={false}>Aguard. BOM</Selo>}
                      </td>
                      <td className="acn-alm-celula-acoes">
                        <div className="acn-alm-acao">
                          {/* saída conjunta (11/12/2026): a embalagem FOB foi gravada mas o aviso ao grupo falhou: tenta de novo */}
                          {o.saida_conjunta_id && !o.saida_conjunta_pronta_em && o.status_almox === 'Kit OK' && o.frete_responsavel === 'FOB' && (o.status_geral === 'Aguardando Almox' || o.status_geral === STATUS_EMBALAGEM) && (
                            <Botao variante="primario" pequeno icone={mdiPackageVariantClosed} onClick={() => { void concluirNaSaidaConjunta(o); }}
                              title="A embalagem já foi gravada; falta avisar a saída conjunta para a OP ficar esperando o grupo.">CONCLUIR NA SAÍDA CONJUNTA</Botao>
                          )}
                          {/* OP que voltou da produção só para embalar não tem
                              kiting nem falta de material: o material já virou
                              produto. A única ação é fechar a caixa — e o
                              status_almox dela já é 'Kit OK' desde a primeira
                              passagem, então essa checagem não serve aqui. */}
                          {/* saída conjunta (11/12/2026): a OP FOB já embalada espera o grupo; não se embala de novo */}
                          {o.saida_conjunta_pronta_em ? (
                            <span className="acn-ajuda" title="Frete do cliente: embalada, segue junto com as outras OPs da saída conjunta.">Embalada, espera o grupo</span>
                          ) : o.status_geral === STATUS_EMBALAGEM ? (
                            <Botao variante="primario" pequeno icone={mdiPackageVariantClosed}
                              disabled={!!faltandoPara(o).length && !soComplemento(o)}
                              title={tituloEmbalar(o, 'Produção concluída: pesar, medir e abrir a cotação de frete')}
                              onClick={()=>acaoEmbalar(o)}>
                              {rotuloEmbalar(o)}{faltandoPara(o).length ? ` (${faltandoPara(o).length} p/ chegar)` : ''}
                            </Botao>
                          ) : (<>
                          {o.status_almox !== 'Kit OK' && (
                            ehEnvio(o) ? (
                              <Botao variante="primario" pequeno icone={mdiPackageVariantClosed}
                                disabled={!!faltandoPara(o).length && !soComplemento(o)}
                                title={tituloEmbalar(o, 'Esta OP não passa por produção: separar, embalar e enviar')}
                                onClick={()=>acaoEmbalar(o)}>
                                {rotuloEmbalar(o)}{faltandoPara(o).length ? ` (${faltandoPara(o).length} p/ chegar)` : ''}
                              </Botao>
                            ) : (
                              (() => {
                                const falta = ehKitDividido(o) && !cap.cuidaDoMaterial ? [] : faltandoPara(o);
                                return (
                                  <Botao variante="primario" pequeno
                                    disabled={!!falta.length}
                                    title={falta.length
                                      ? `Esperando material de fabricação/compra:\n${textoFaltando(falta)}\n\nUse o menu ⋯ › Liberar com pendência.`
                                      : terminaNoComercialSemFrete(o) ? 'Separar, informar os seriais e liberar a OP para o Comercial (não passa pelo PCP e não abre frete)' : 'Fechar o kit: tudo separado e conferido'}
                                    onClick={()=>abrirModalSeriais(o)}>
                                    {terminaNoComercialSemFrete(o) ? 'SEPARAR E LIBERAR' : 'KITING 100%'}{falta.length ? ` (${falta.length} p/ chegar)` : ''}
                                  </Botao>
                                );
                              })()
                            )
                          )}
                          </>)}
                          <MenuAcoes itens={menu} rotulo={`Mais ações da OP ${o.opl}`} />
                        </div>
                        {/* 1.5: o motivo do botão desligado aparece na própria linha, sem precisar passar o mouse */}
                        {porque && <div className="acn-alm-porque"><strong>{porque.texto}</strong> {porque.title.split('\n').slice(1, 3).map(l => <div key={l}>{l}</div>)}</div>}
                      </td>
                    </tr>
                    );
                  };

                  return ordenados.map(item => {
                    if (item.tipo === 'single') return renderLinhaOpl(item.row!);

                    const { base, irmaos } = item as { base: string; irmaos: Opl[] };
                    const expandido = !!lotesExpandidos[base];
                    const rep = irmaos[0];
                    // Fluxo misto (M2, 27/10/2026): num lote com unidades de produção E de envio, o kit em lote, o "falta material" e o "com pendência" valem só para as de PRODUÇÃO (as de envio são
                    // separadas, embaladas e enviadas uma a uma, cada uma com o seu destino); os números e os botões do lote falam só delas
                    const mistoNoLote = loteTemEnvioEProducao(irmaos);
                    const alvoLote = mistoNoLote ? irmaos.filter(o => !ehUnidadeDeEnvio(o)) : irmaos;
                    const itemAlvo = mistoNoLote ? { ...item, irmaos: alvoLote } : item;
                    const qtdPendente = alvoLote.filter(o => !o.status_almox).length;
                    const qtdKitOk = alvoLote.filter(o => o.status_almox === 'Kit OK').length;
                    const qtdFalta = alvoLote.filter(o => o.status_almox === 'Falta de Material').length;
                    const qtdComPendencia = alvoLote.filter(o => o.status_almox === 'Liberado com Pendencia').length;
                    return (
                      <React.Fragment key={base}>
                        <tr className="acn-linha-marca">
                          {cap.imprimeDaFila && <td className="acn-alm-col-marcar"><CaixaDaFila estado={estadoDoGrupo(irmaos.map(o => String(o.id)), marcadas)} rotulo={`Marcar as ${irmaos.length} unidades do lote ${base}`} aoMudar={m => setMarcadas(s => alternarGrupo(s, irmaos.map(o => String(o.id)), m))} /></td>}
                          {celulaDoPrazo(irmaos.map(o => o.data_prevista_entrega).filter(Boolean).sort()[0])}
                          <td className="acn-alm-prazo">{textoNaFila(ordenarFila(irmaos, o => [o], 'antigas')[0], hoje)}</td>
                          <td>
                            <LinkLote base={base} currentUser={currentUser} />
                            {rep.cliente_nome && <div className="acn-alm-cliente">{rep.cliente_nome}</div>}
                            <div className="acn-alm-lote-selo">
                              <Selo familia="marca" ponto={false}>
                                LOTE — {irmaos.length} unidades
                              </Selo>
                              <SeloFluxosDoLote unidades={irmaos} />
                            </div>
                          </td>
                          <td>—</td>
                          <td><span className="acn-txt-info">{irmaos.length}</span></td>
                          <td className="acn-texto-medio">{rep.tipo_projeto}</td>
                          <td>
                            <div className="acn-selos">
                              {mistoNoLote && <Selo familia="info" ponto={false} title="As unidades de envio deste lote são separadas e embaladas uma a uma; as ações em lote abaixo valem só para as de produção">{irmaos.length - alvoLote.length} de envio (uma a uma)</Selo>}
                              {qtdPendente > 0 && <Selo familia="neutro" ponto={false}>{qtdPendente} pendente</Selo>}
                              {qtdKitOk > 0 && <Selo familia="ok" ponto={false}>{qtdKitOk} kit 100%</Selo>}
                              {qtdFalta > 0 && <Selo familia="erro" ponto={false}>{qtdFalta} falta mat.</Selo>}
                              {qtdComPendencia > 0 && <Selo familia="atencao" ponto={false}>{qtdComPendencia} c/ pendência</Selo>}
                            </div>
                          </td>
                          <td className="acn-alm-celula-acoes">
                            <div className="acn-acoes-linha quebra">
                              {(qtdPendente + qtdFalta + qtdComPendencia) > 0 && (irmaos.every(ehVendaEnvioOp) ? (
                                <Botao variante="primario" pequeno icone={mdiPackageVariantClosed}
                                  disabled={processandoLote || irmaos.some(o => o.status_geral === 'Aguardando Almox' && o.status_almox !== 'Kit OK' && faltandoPara(o).length > 0)}
                                  title={(() => {
                                    const comFalta = irmaos.filter(o => o.status_geral === 'Aguardando Almox' && o.status_almox !== 'Kit OK' && faltandoPara(o).length);
                                    return comFalta.length ? `${comFalta.length} unidade(s) ainda esperam material de fabricação/compra (${comFalta.map(o => o.opl).join(', ')}): o envio só libera quando a pendência for sanada.` : 'Venda para Envio: seriais de todos os produtos de todas as unidades numa tela só';
                                  })()}
                                  onClick={()=>{
                                    const ops = irmaos.filter(o => o.status_geral === 'Aguardando Almox' && o.status_almox !== 'Kit OK');
                                    if (!ops.length) { alert('Nenhuma unidade do lote está aguardando kit.'); return; }
                                    const comFalta = ops.filter(o => faltandoPara(o).length);
                                    if (comFalta.length) { mostrarAviso(`Não é possível fechar o Kit 100% em lote: ${comFalta.length} unidade(s) ainda esperam material de fabricação/compra (${comFalta.map(o => o.opl).join(', ')}).`, 'erro'); return; }
                                    abrirKitEnvioLote(base, ops);
                                  }}>
                                  KITING 100% EM LOTE ({qtdPendente + qtdFalta + qtdComPendencia})
                                </Botao>
                              ) : (
                                <Botao variante="primario" pequeno icone={mdiTrayArrowDown} disabled={processandoLote} onClick={()=>kitOkLote(itemAlvo)}>
                                  IMPORTAR SERIAIS EM LOTE ({qtdPendente + qtdFalta + qtdComPendencia})
                                </Botao>
                              ))}
                              <Botao variante="discreto" pequeno icone={expandido ? mdiChevronUp : mdiChevronDown} onClick={()=>setLotesExpandidos(s=>({...s,[base]:!expandido}))}>
                                {expandido ? 'Ocultar unidades' : `Ver ${irmaos.length} unidades`}
                              </Botao>
                              <MenuAcoes rotulo={`Mais ações do lote ${base}`} itens={[
                                { rotulo: 'Falta material em lote', icone: mdiCloseCircleOutline, desativado: processandoLote, onClick: () => abrirLoteAcao('falta', itemAlvo) },
                                { rotulo: 'Com pendência em lote', icone: mdiAlertOutline, desativado: processandoLote, onClick: () => abrirLoteAcao('pendencia', itemAlvo) },
                                { rotulo: 'Motivo da espera do lote', onClick: () => abrirMotivo(irmaos, `lote ${base}`) },
                              ]} />
                            </div>
                          </td>
                        </tr>
                        {expandido && irmaos.map(o => renderLinhaOpl(o))}
                      </React.Fragment>
                    );
                  });
                })()}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 5.10: fora do cartão para poder ficar presa no rodapé enquanto se rola a fila (o cartão corta o que passa dele) */}
      {cap.imprimeDaFila && <BarraDasMarcadas quantas={marcadasNaFila.length}
        aoImprimirLista={() => { void imprimirListaDaOnda(marcadasNaFila).then(avisarImpressao); }}
        aoImprimirEtiquetas={() => { void imprimirEtiquetasDeCaixa(marcadasNaFila).then(avisarImpressao); }}
        aoLimpar={() => setMarcadas(new Set())} />}

      {/* Venda composta (T3, 22/10/2026): a parte deste setor já está embalada e a OP espera o outro; enquanto ele não terminar dá para refazer a parte */}
      {aguardandoOutro.length > 0 && (
        <div className="sec-card" data-teste="aguardando-outro-setor">
          <div className="sec-hdr"><span>Minha parte já {aguardandoOutro.some(ehKitDividido) ? 'separada' : 'embalada'} — aguardando o {outroSetor(setor)} ({aguardandoOutro.length})</span></div>
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>OP</th><th>Cliente</th><th>Parte concluída</th><th>Aguardando</th><th>Acoes</th></tr></thead>
              <tbody>
                {aguardandoOutro.map(o => {
                  const dividido = ehKitDividido(o);   // OP mista em adaptação: a parte é a separação do kit, sem volumes nem peso (03/12/2026)
                  const p = (dividido ? partesDaAdaptacao(o).kit[setor] : partesEmbaladas(o)[setor]) || {};
                  return (
                    <tr key={o.id}>
                      <td><LinkOpl opl={o} currentUser={currentUser} /></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td className="acn-texto-medio">{diaBR(p.concluida_em)} · {p.por || '—'}{dividido ? '' : ` · ${p.volumes || 1} volume(s), ${p.peso_total} kg`}</td>
                      <td><Selo familia="atencao" ponto={false}>{outroSetor(setor)} separa {linhasDoSetor(o, outroSetor(setor)).length} linha(s)</Selo></td>
                      <td><Botao pequeno variante="perigo-sec" icone={mdiArrowULeftTop} title="Desfazer a parte embalada: a OP volta para a sua fila" onClick={() => refazerMinhaParte(o)}>Refazer a parte</Botao></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Onda 2, item 2.6 (15/12/2026): o kit que o setor fechou e que o PCP e a Produção ainda não pegaram se reabre aqui, com o motivo */}
      <KitsFechados setor={setor} currentUser={currentUser} onMudou={() => fetchAll()} />
      </div>

      {/* Telecom (22/10/2026): só a fila de separar e embalar. Estoque, reposição, fabricação pronta e as demandas do setor não existem para o Telecom por enquanto
          (as demandas e as análises dele vivem na outra aba da tela do Telecom). */}
      {cap.temAbas && (<>
      {/* ── Aba Estoque: a lista dos itens que já têm saldo contado (Estoque.tsx) e a reposição ── */}
      {viuEstoque && (
      <div hidden={aba !== 'estoque'}>
      <PainelEstoque currentUser={currentUser} />

      {/* SOLICITAÇÃO DE REPOSIÇÃO DE ESTOQUE — pede fabricação interna (OFI) ao
          setor que fabrica aquele item, ou Compras quando não é fabricação
          interna. Passa por liberação do PCP antes de cair na fila certa. */}
      <div className="sec-card acn-alm-reposicao">
        <div className="sec-hdr">
          <span className="acn-alm-titulo"><Icone path={mdiPackageVariantClosed} size={16} /> Solicitar Reposição de Estoque</span>
          <Botao pequeno onClick={() => setModalReposicao(true)}>
            + Nova Solicitação
          </Botao>
        </div>
        <div className="sec-body acn-alm-solic-corpo">
          {erroSolicitacoes && (
            <Faixa tom="erro" acao={<Botao pequeno onClick={fetchSolicitacoes}>Tentar de novo</Botao>}>
              Não foi possível ler as solicitações ({erroSolicitacoes}).
            </Faixa>
          )}
          {minhasSolicitacoes.length === 0 && !erroSolicitacoes ? (
            <div className="acn-empty">Nenhuma solicitação de reposição ainda.</div>
          ) : (
            minhasSolicitacoes.map((s) => (
              <div key={s.id} className="acn-alm-solic">
                <span className="acn-alm-solic-texto">
                  <strong>{s.item_nome}</strong> — {s.quantidade}
                  {s.vinculo_descricao && <span className="acn-sub-info"> · <Icone path={mdiLinkVariant} size={12} /> {s.vinculo_descricao}</span>}
                </span>
                <Selo ponto={false} familia={s.status === 'Aguardando Liberação PCP' ? 'atencao' : s.status.startsWith('Roteado') ? 'ok' : 'erro'}>
                  {s.status}
                </Selo>
              </div>
            ))
          )}
        </div>
      </div>
      {modalReposicao && (
        <ModalSolicitarReposicao currentUser={currentUser}
          onClose={() => setModalReposicao(false)}
          onSaved={() => { setModalReposicao(false); fetchSolicitacoes(); }} />
      )}
      </div>
      )}

      {/* ── Aba Demandas: os dois quadros ficam sempre montados (o número da aba e os avisos que abrem uma demanda dependem deles) ── */}
      <div hidden={aba !== 'demandas'}>
      <DemandasSetorWidget setor="Almoxarifado" cor="#78716c" currentUser={currentUser} onContagem={setNDemandasSetor} aoAbrirPorRecado={irParaDemandas} />
      <DemandaAvulsaPanel currentUser={currentUser} setor="Almoxarifado" onContagem={setNDemandasGerais} aoAbrirPorRecado={irParaDemandas} />
      <DemandaFooter setor="Almoxarifado" />
      </div>

      {/* ── Aba Histórico: só monta (e lê) quando a pessoa abre ── */}
      {aba === 'historico' && <OplMovimentadas setor="Almoxarifado" aberto />}
      </>)}

      {modalVer && <OplDetalheModal opl={modalVer} onClose={()=>setModalVer(null)} currentUser={currentUser} />}

      <AvisoPendenciaSanada avisos={avisosSanados} currentUser={currentUser}
        onEntendi={(vistos: ItemE) => setAvisosSanados(atual => atual.filter(a => !vistos.some((v: ItemE) => v.pendenciaId === a.pendenciaId && v.opId === a.opId)))} />

      {modalMotivo && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-alm-jan" role="dialog" aria-label="Motivo da espera">
            <div className="acn-modal-cab"><span className="modal-title">Motivo da espera — {modalMotivo.titulo}</span></div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label" htmlFor="alm-motivo">Por que o kit está parado? *</label>
                <select id="alm-motivo" className="acn-input" value={motivoCod} onChange={e => setMotivoCod(e.target.value)}>
                  <option value="">Escolha…</option>
                  {MOTIVOS_DE_ESPERA.map(m => <option key={m.id} value={m.id}>{m.rotulo}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="alm-motivo-obs">{motivoCod === 'outro' ? 'O que está segurando o kit? *' : 'Detalhe (opcional)'}</label>
                <input id="alm-motivo-obs" className="acn-input" maxLength={200} value={motivoObs} onChange={e => setMotivoObs(e.target.value)} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" disabled={ocupado('motivo')} onClick={() => { void salvarMotivo(motivoCod); }}>{ocupado('motivo') ? 'Gravando...' : 'Salvar motivo'}</Botao>
              {modalMotivo.ops.some(o => o.almox_motivo_espera) && <Botao disabled={ocupado('motivo')} onClick={() => { void salvarMotivo(null); }}>Tirar o motivo</Botao>}
              <Botao onClick={() => setModalMotivo(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FALTA */}
      {/* Falta material e Liberar com pendência (Onda 2, 15/12/2026): a janela traz os itens da OP; quem grava e avisa o PCP e o Compras é registrarFalta */}
      {modalFalta && <JanelaDeFalta tipo="falta" opl={modalFalta} ocupado={ocupado('falta')} onConfirmar={faltaMaterial} onClose={() => setModalFalta(null)} />}
      {modalPend && <JanelaDeFalta tipo="pendencia" opl={modalPend} ocupado={ocupado('pend')} onConfirmar={liberarPendencia} onClose={() => setModalPend(null)} />}

      {/* MODAL SERIAIS — obrigatorio para confirmar Kiting 100% (ou sanar pendencia) */}
      {/* Modal de embalagem — para OP de fluxo "envio" (que nem passa por
          produção) e para OP que voltou da produção só para ser embalada. */}
      {modalEmbalagem && (
        <div className="modal-overlay">{/* clicar fora: fecha se intacta e, com peso, medidas ou seriais digitados, pergunta antes (JanelaFecharFora.ts, 14/12/2026) */}
          <div className="modal-box acn-modal-cadastro acn-alm-emb" role="dialog" aria-label="Embalar e enviar">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiPackageVariantClosed} size={16} /> Embalar e enviar — OP {modalEmbalagem.opl}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                {modalEmbalagem.cliente_nome} · {fluxoLabel(modalEmbalagem.fluxo_entrega)} ·{' '}
                {modalEmbalagem.status_geral === STATUS_EMBALAGEM ? 'produção concluída' : 'não passa por produção'}
              </div>

              {/* Saída conjunta (11/12/2026): a OP sai no mesmo dia que outras; embala inteira */}
              {modalEmbalagem.saida_conjunta_id && (
                <Faixa tom="info">
                  <strong>Saída conjunta:</strong> esta OP sai no mesmo dia que outras OPs (cada uma com a sua embalagem e o seu frete). Embale tudo de uma vez, sem remessa parcial.{' '}
                  {embForm.frete_responsavel === 'FOB'
                    ? 'Com o frete do cliente, ela fica embalada esperando o grupo e segue junto com as outras.'
                    : 'O pedido de frete abre como sempre; quando a Logística escolher a transportadora, o frete fica "pronto para sair" e sai junto com os das outras OPs.'}
                </Faixa>
              )}
              {/* Venda composta (T3, 22/10/2026): cada setor embala só as linhas dele; o frete é um só */}
              {ehVendaComposta(modalEmbalagem) && (
                <Faixa tom="info">
                  <strong>Venda composta.</strong> Aqui o {setor} separa e embala: {linhasDoSetor(modalEmbalagem, setor).map(l => `${l.quantidade}× ${l.nome}`).join('; ')}.{' '}
                  {parteConcluida(modalEmbalagem, outroSetor(setor))
                    ? `O ${outroSetor(setor)} já embalou a parte dele: ao concluir, nasce o pedido de frete único (peso e volumes somados, as medidas de cada caixa descritas).`
                    : `O ${outroSetor(setor)} ainda não embalou a parte dele: ao concluir, esta OP sai da sua fila e espera; o frete único abre quando ele terminar.`}
                </Faixa>
              )}

              <PassosDaEmbalagem passos={passosEmb} tentou={tentouConfirmar} onIr={id => irParaPasso(id)} />

              {/* 1 — Separar: a remessa (venda para envio), os seriais e a separação do kit */}
              <section className="acn-alm-etapa" id="alm-bloco-separar" aria-label="Separar">
                <CabecaDoPasso passo={passosEmb[0]} />
                {/* Remessa (fatia 5, 14/10/2026): Venda para Envio com mais de uma unidade pode sair em partes. O padrão é o saldo inteiro: enviar tudo de uma vez não muda nada. */}
                {ehVendaEnvioOp(modalEmbalagem) && !ehVendaComposta(modalEmbalagem) && (unidadesDaOp(modalEmbalagem) > 1 || remessasDaOp.length > 0) && (() => {
                  const saldo = Math.max(1, saldoDeUnidades(modalEmbalagem, remessasDaOp));
                  const n = Math.floor(Number(embForm.unidades));
                  const parcial = n >= 1 && n < saldo;
                  const ativas = remessasDaOp.filter(r => !r.cancelada);
                  return (
                    <div id="alm-quadro-remessa" className={'acn-quadro' + (parcial ? ' tom-atencao' : '')} data-teste="quadro-remessa">
                      <div className="acn-quadro-titulo"><Icone path={mdiTruckOutline} size={14} /> Remessa {proximoNumeroDeRemessa(remessasDaOp)}</div>
                      {erroRemessas && <Faixa tom="erro">Não consegui ler as remessas desta OP ({erroRemessas}). Sem isso não dá para saber o que já foi enviado: feche a janela e tente de novo.</Faixa>}
                      <div className="acn-ajuda">
                        {ativas.length ? resumoDeRemessas(modalEmbalagem, remessasDaOp) + '.' : `Esta OP tem ${unidadesDaOp(modalEmbalagem)} unidades.`}
                      </div>
                      {ativas.map(r => (
                        <div key={r.id} className="acn-alm-remessa-linha" data-teste="remessa-anterior">
                          <span><strong>Remessa {r.numero}</strong> — {r.unidades} un. · {diaBR(dataDaRemessa(r))} · {r.frete_responsavel === 'FOB' ? 'frete do cliente (FOB)' : r.frete_id ? 'frete aberto' : 'sem frete ligado'}{r.rastreio ? ` · rastreio ${r.rastreio}` : ''}{faltandoDaRemessa(r).length ? <> · <strong className="acn-alm-faltam" data-teste="remessa-faltam">faltam: {textoDoQueFalta(faltandoDaRemessa(r))}</strong></> : null}</span>
                          <Botao variante="perigo-sec" pequeno icone={mdiClose} title={`Cancelar a remessa ${r.numero}: as ${r.unidades} unidade(s) voltam ao saldo`} onClick={() => cancelarRemessa(r)}>Cancelar remessa {r.numero}</Botao>
                        </div>
                      ))}
                      <div className="form-group">
                        <label className="acn-label" htmlFor="alm-unidades">Quantas unidades vão nesta remessa? *</label>
                        <input id="alm-unidades" className="acn-input" type="number" min={1} max={saldo} value={embForm.unidades || ''} disabled={!!erroRemessas}
                          onChange={e => setEmbForm((f) => ({ ...f, unidades: e.target.value, ...(f.auto ? { itens: linhasDeSerial(f.modeloSerial, Number(e.target.value), f.totalSerial, f.jaSerial, f.itens) } : {}) }))} />
                        <div className="acn-ajuda">
                          {parcial
                            ? `Remessa parcial: sobram ${saldo - n} unidade(s) e a OP continua aqui no ${setor} para a próxima remessa.`
                            : `Saldo: ${saldo} unidade(s). Enviando todas, a OP segue para o próximo passo.`}
                        </div>
                      </div>
                      <div className="acn-alm-remessa-datas">
                        <div className="form-group">
                          <label className="acn-label" htmlFor="alm-data-envio">Dia em que a remessa saiu</label>
                          <input id="alm-data-envio" className="acn-input" type="date" max={hojeISO()} value={embForm.data_envio || ''} onChange={e => setEmbForm((fm) => ({ ...fm, data_envio: e.target.value }))} />
                        </div>
                        <div className="form-group acn-alm-rastreio">
                          <label className="acn-label" htmlFor="alm-rastreio">Rastreio (opcional)</label>
                          <input id="alm-rastreio" className="acn-input" placeholder="Código do correio ou da transportadora" value={embForm.rastreio || ''} onChange={e => setEmbForm((fm) => ({ ...fm, rastreio: e.target.value }))} />
                        </div>
                      </div>
                      {embForm.data_envio && embForm.data_envio < hojeISO() && (
                        <div className="acn-ajuda" data-teste="aviso-ja-saiu">Data passada: a remessa é registrada como <strong>já enviada</strong> em {diaBR(embForm.data_envio)} e não abre pedido de frete para a Logística.</div>
                      )}
                      <div id="alm-quadro-faltando" className="form-group" data-teste="quadro-faltando">
                        <div className="acn-label">Algum item ficou faltando nos kits desta remessa?</div>
                        <div className="acn-ajuda">Diga quanto falta em <strong>cada kit</strong>; o total é calculado pelas {Math.max(0, n) || 0} unidade(s) desta remessa. Depois o complemento é registrado na própria remessa.</div>
                        {(embForm.faltando || []).map((l: ItemE, i: number) => {
                          const por = porKitDigitado(l.por_kit);
                          return (
                            <div key={i} className="acn-alm-faltando-linha" data-teste="linha-faltando">
                              <input className={'acn-input' + (l.livre ? '' : ' acn-alm-produto-fixo')} placeholder="Item que falta" value={l.nome} readOnly={!l.livre} tabIndex={l.livre ? undefined : -1}
                                aria-label={`Item faltando ${i + 1}`} onChange={e => setEmbForm((fm) => ({ ...fm, faltando: fm.faltando.map((x: ItemE, j: number) => j === i ? { ...x, nome: e.target.value } : x) }))} />
                              <input className="acn-input" type="number" min={0} step={1} placeholder="Falta em cada kit" value={l.por_kit} aria-label={`Quanto falta em cada kit de ${l.nome || 'item ' + (i + 1)}`}
                                onChange={e => setEmbForm((fm) => ({ ...fm, faltando: fm.faltando.map((x: ItemE, j: number) => j === i ? { ...x, por_kit: e.target.value } : x) }))} />
                              <span className="acn-ajuda">{por > 0 ? `= ${por * (Math.max(0, n) || 0)} un.` : ''}</span>
                              <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Tirar este item" aria-label="Tirar este item"
                                onClick={() => setEmbForm((fm) => ({ ...fm, faltando: fm.faltando.filter((_: ItemE, j: number) => j !== i) }))} />
                            </div>
                          );
                        })}
                        {(() => {
                          const daBom = itensEscolhiveisDaBom(modalEmbalagem).filter(b => !(embForm.faltando || []).some((l: ItemE) => l.chave === b.chave));
                          return (
                            <select className="acn-input" data-teste="faltando-escolha" aria-label="Adicionar item que está faltando" value="" disabled={!!erroRemessas}
                              onChange={e => {
                                const v = e.target.value; if (!v) return;
                                const novo = v === '__livre__' ? { chave: 'livre-' + Date.now(), item_id: null, nome: '', codigo: null, por_kit: '1', livre: true } : (() => { const b = daBom.find(x => x.chave === v); return b ? { ...b, por_kit: '1', livre: false } : null; })();
                                if (novo) setEmbForm((fm) => ({ ...fm, faltando: [...(fm.faltando || []), novo] }));
                              }}>
                              <option value="">+ Adicionar item que ficou faltando…</option>
                              {daBom.map(b => <option key={b.chave} value={b.chave}>{b.nome}{b.codigo ? ` (${b.codigo})` : ''}</option>)}
                              <option value="__livre__">Outro item (digitar o nome)</option>
                            </select>
                          );
                        })()}
                        {!itensEscolhiveisDaBom(modalEmbalagem).length && <div className="acn-ajuda">Esta OP ainda não tem BOM liberada pelo PCP: use "Outro item" e digite o nome.</div>}
                        {(embForm.faltando || []).some((l: ItemE) => porKitDigitado(l.por_kit) > 0) && <Faixa tom="erro">Com item faltando, a OP <strong>continua no {setor}</strong> até o complemento ser registrado, mesmo saindo todas as unidades.</Faixa>}
                      </div>
                    </div>
                  );
                })()}

                {ehVendaEnvioOp(modalEmbalagem) ? (
                  <div className="acn-alm-bloco">
                    <div className="acn-label">
                      Seriais ACN por produto{ehVendaComposta(modalEmbalagem) && cap.cuidaDoMaterial ? '' : ' *'} <span className="acn-ajuda">
                        {embForm.auto
                          ? (ehVendaComposta(modalEmbalagem) && cap.cuidaDoMaterial
                            ? '— opcional nesta parte (quem serializa a venda composta é o Telecom). A lista vem pronta do que foi vendido: digite só o serial.'
                            : '— a lista vem pronta do que foi vendido (só os itens com número de série): digite o serial de cada linha. Dá para colar do Excel só a coluna do serial.')
                          : ehVendaComposta(modalEmbalagem) && cap.cuidaDoMaterial
                          ? '— opcional nesta parte (quem serializa a venda composta é o Telecom). Dá para colar do Excel: produto ⇥ serial.'
                          : `— pelo menos ${Math.max(1, Math.floor(Number(embForm.unidades)) || 1)} (uma por unidade ${(unidadesDaOp(modalEmbalagem) > 1 || remessasDaOp.length > 0) ? 'desta remessa' : 'vendida'}). Dá para colar do Excel: produto ⇥ serial.`}
                      </span>
                    </div>
                    <div className="acn-alm-seriais">
                      {(embForm.itens || []).map((x: ItemE, i: number) => (
                        <div key={i} className="acn-alm-serial-linha">
                          <span className="acn-ajuda">{i + 1}</span>
                          <input className={'acn-input' + (embForm.auto ? ' acn-alm-produto-fixo' : '')} placeholder="Produto" value={x.produto} readOnly={!!embForm.auto} tabIndex={embForm.auto ? -1 : undefined}
                            id={`alm-produto-${i}`} aria-label={`Produto da linha ${i + 1}`}
                            onPaste={e => colarSeriais(i, e)} onChange={e => setLinhaSerial(i, 'produto', e.target.value)} />
                          <input className="acn-input" placeholder="Serial ACN" value={x.serial} data-enter="serial" onKeyDown={aoEnterNoCampo} id={`alm-serial-${i}`} aria-label={`Serial da linha ${i + 1}`}
                            onPaste={e => colarSeriais(i, e)} onChange={e => setLinhaSerial(i, 'serial', e.target.value)} />
                          {estaRepetido(x.serial, seriaisRepetidos((embForm.itens || []).map((y: ItemE) => String(y.serial || '')))) && <span className="acn-serial-repetido">serial repetido</span>}
                          {!embForm.auto && (
                          <Botao variante="perigo-sec" pequeno icone={mdiClose} title="Remover linha" aria-label="Remover linha"
                            onClick={async () => { if (!await confirmarRemocao('esta linha do volume', !(x.produto || x.serial))) return; setEmbForm((f) => ({ ...f, itens: f.itens.length > 1 ? f.itens.filter((_: ItemE, j: number) => j !== i) : [{ produto:'', serial:'' }] })); }} />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="acn-kb-linha">
                      {!embForm.auto && (
                      <Botao pequeno onClick={() => setEmbForm((f) => ({ ...f, itens: [...(f.itens || []), { produto:'', serial:'' }] }))}>
                        + Linha
                      </Botao>
                      )}
                      {(() => {
                        const n = (embForm.itens || []).filter((x: ItemE) => String(x.serial || '').trim()).length;
                        const q = embForm.auto ? (embForm.itens || []).length : Math.max(1, Math.floor(Number(embForm.unidades)) || 1);
                        return <span className={n >= q ? 'acn-txt-ok' : 'acn-txt-atencao'}>{n} de {q} serial(is)</span>;
                      })()}
                    </div>
                  </div>
                ) : (<>
                {!conferencia.length && (
                <div className="form-group">
                  <label className="acn-label" htmlFor="alm-seriais">Números de série{ehVendaComposta(modalEmbalagem) && cap.cuidaDoMaterial ? ' (opcional nesta parte)' : ' *'}</label>
                  <textarea id="alm-seriais" className="acn-input" rows={2}
                    value={embForm.seriais||''} onChange={e=>setEmbForm((f: ItemE)=>({...f, seriais:e.target.value}))}
                    placeholder="Um por linha" />
                </div>
                )}
                </>)}

                {conferencia.length > 0 && (
                  <div id="alm-bloco-separacao">
                    <ConferenciaKit linhas={conferencia} onChange={setConferencia} saldos={saldosKit} semEstoque={!cap.temEstoque} comSerial={!ehVendaEnvioOp(modalEmbalagem)} opl={modalEmbalagem} setor={setor} mostrarFaltas={tentouConfirmar}
                      onContar={podeContar ? linha => setContandoNoKit({ linha, opl: modalEmbalagem! }) : undefined} />
                  </div>
                )}
                {/* o serial de cada item vai na linha dele (coluna Serial da separação, logo acima); esta caixa é só para serial de algo que NÃO está na lista (e guarda o texto de OPs antigas) */}
                {conferencia.length > 0 && !ehVendaEnvioOp(modalEmbalagem) && (
                  <div className="form-group">
                    <label className="acn-label" htmlFor="alm-seriais">Outros números de série (de algo que não está na lista de separação){ehVendaComposta(modalEmbalagem) && cap.cuidaDoMaterial ? ' — opcional' : ' — opcional se já informou nos itens'}</label>
                    <textarea id="alm-seriais" className="acn-input" rows={2}
                      value={embForm.seriais||''} onChange={e=>setEmbForm((f: ItemE)=>({...f, seriais:e.target.value}))}
                      placeholder="Um por linha" />
                  </div>
                )}
              </section>

              {/* 2 — Embalar: os volumes (peso e medidas) e as observações */}
              <section className="acn-alm-etapa" id="alm-bloco-embalar" aria-label="Embalar">
                <CabecaDoPasso passo={passosEmb[1]} complemento={embForm.frete_responsavel === 'FOB' && modalEmbalagem.saida_conjunta_id ? '(espera a saída conjunta)' : embForm.frete_responsavel === 'FOB' ? '(segue direto para a liberação comercial)' : embForm.frete_responsavel === 'CIF' ? '(vai para a cotação de frete)' : undefined} />
                {/* 4.3 (15/12/2026): numa venda com várias unidades iguais (OP /NN), a próxima unidade oferece repetir peso e medidas da que acabou de ser embalada */}
                {ultimaEmb && serveParaARepeticao(ultimaEmb, modalEmbalagem.opl) && (
                  <div className="acn-alm-repetir">
                    <Botao pequeno icone={mdiContentCopy} data-teste="repetir-embalagem" disabled={gravandoEmb} onClick={repetirEmbalagem}>{textoDoBotao(ultimaEmb)}</Botao>
                  </div>
                )}
                {/* 03/11/2026: uma linha por volume. O total, a contagem e as medidas do maior volume saem daqui (VolumesDaEmbalagem.ts) */}
                {caixasDoForm(embForm).map((c, i, lista) => {
                  const muda = (k: string, v: unknown) => setEmbForm((f) => ({ ...f, caixas: caixasDoForm(f).map((x, j) => j === i ? { ...x, [k]: v } : x) }));
                  const rot = lista.length > 1 ? ` do volume ${i + 1}` : '';
                  return (
                    <div key={i} className="acn-alm-grade5">
                      <div className="form-group">
                        <label className="acn-label" htmlFor={`alm-peso-${i}`}>{`Peso${rot} (kg) *`}</label>
                        <input id={`alm-peso-${i}`} className="acn-input" data-enter="volume" inputMode="decimal" onKeyDown={aoEnterNoCampo} value={c.peso || ''} onChange={e => muda('peso', e.target.value)} placeholder="Ex: 12,5" />
                      </div>
                      <div className="form-group">
                        <label className="acn-label" htmlFor={`alm-alt-${i}`}>Altura (cm) *</label>
                        <input id={`alm-alt-${i}`} className="acn-input" data-enter="volume" inputMode="decimal" onKeyDown={aoEnterNoCampo} value={c.altura || ''} onChange={e => muda('altura', e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="acn-label" htmlFor={`alm-larg-${i}`}>Largura (cm) *</label>
                        <input id={`alm-larg-${i}`} className="acn-input" data-enter="volume" inputMode="decimal" onKeyDown={aoEnterNoCampo} value={c.largura || ''} onChange={e => muda('largura', e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="acn-label" htmlFor={`alm-comp-${i}`}>Comprimento (cm) *</label>
                        <input id={`alm-comp-${i}`} className="acn-input" data-enter="volume" inputMode="decimal" onKeyDown={aoEnterNoCampo} value={c.comprimento || ''} onChange={e => muda('comprimento', e.target.value)} />
                      </div>
                      <div className="form-group">
                        {lista.length > 1 && <Botao variante="discreto" pequeno icone={mdiDeleteOutline} aria-label={`Tirar o volume ${i + 1}`} title={`Tirar o volume ${i + 1}`}
                          onClick={() => setEmbForm((f) => ({ ...f, caixas: caixasDoForm(f).filter((_, j) => j !== i) }))} />}
                      </div>
                    </div>
                  );
                })}
                <div className="acn-alm-volumes-rodape">
                  <Botao pequeno icone={mdiPlus} onClick={() => setEmbForm((f) => ({ ...f, caixas: [...caixasDoForm(f), caixaVazia()] }))}>Adicionar volume</Botao>
                  <span className="acn-ajuda">
                    {(() => { const t = formComTotais(embForm); return `${t.volumes} volume(s)${t.peso_total ? ' · ' + t.peso_total.replace('.', ',') + ' kg no total' : ''}`; })()}
                  </span>
                </div>

                <div className="form-group">
                  <label className="acn-label" htmlFor="alm-obs">Observações</label>
                  <textarea id="alm-obs" className="acn-input" rows={2}
                    value={embForm.observacoes||''} onChange={e=>setEmbForm((f: ItemE)=>({...f, observacoes:e.target.value}))} />
                </div>
              </section>

              {/* 3 — Fotos (opcionais) */}
              <section className="acn-alm-etapa" id="alm-bloco-fotos" aria-label="Fotos">
                <CabecaDoPasso passo={passosEmb[2]} complemento="(opcional)" />
                <CampoFotosDoEnvio fotos={fotosEnvio} onChange={setFotosEnvio} desativado={salvandoEmb} semTitulo />
              </section>

              {/* 4 — Destino e frete: quem paga o frete e o endereço (recolhido quando está completo) */}
              <section className="acn-alm-etapa" id="alm-bloco-destino" aria-label="Destino e frete">
                <CabecaDoPasso passo={passosEmb[3]} complemento="(o endereço é do Comercial)" recolhido={destinoFechado} onAlternar={faltasEmb.some(f => f.bloco === 'destino') ? undefined : () => setDestinoEscolhido(destinoFechado)} />
                {/* Quem paga o frete decide para onde esta OP vai daqui. Vinha
                    respondido do Comercial, mas nem todo fluxo era perguntado —
                    quando chega em branco, é aqui que se responde (24/09/2026). */}
                <div id="alm-frete" className={'acn-quadro' + (embForm.frete_responsavel ? '' : ' tom-erro')}>
                  <div className="acn-quadro-titulo">
                    <Icone path={mdiTruckOutline} size={14} /> Frete * {!modalEmbalagem.frete_responsavel && (
                      <span className="acn-txt-erro">— esta OP chegou sem resposta, informe agora</span>
                    )}
                  </div>
                  <Chips ativo={embForm.frete_responsavel || ''} onChange={v => setEmbForm((f) => ({ ...f, frete_responsavel: v }))}
                    itens={[
                      { id: 'CIF', rotulo: 'CIF — a empresa paga' },
                      { id: 'FOB', rotulo: 'FOB — o cliente paga' },
                    ]} />
                  <div className="acn-ajuda">
                    {embForm.frete_responsavel === 'FOB' && modalEmbalagem.saida_conjunta_id
                      ? 'Ao concluir, esta OP fica embalada esperando as outras OPs da saída conjunta e segue junto com elas para a liberação comercial — a Logística não coteia nada.'
                      : embForm.frete_responsavel === 'FOB'
                      ? 'Ao concluir, esta OP vai direto para a liberação comercial — a Logística não coteia nada.'
                      : embForm.frete_responsavel === 'CIF'
                      ? 'Ao concluir, nasce o pedido de frete para a Logística cotar.'
                      : 'Sem essa resposta não dá para saber se a Logística precisa cotar o frete.'}
                  </div>
                </div>

                {/* 4.6 (15/12/2026): FOB, o cliente retira. Opcional; nunca trava a embalagem. Escondido quando a parte vai ser registrada por outro setor ou quando a remessa já saiu. */}
                {embForm.frete_responsavel === 'FOB' && leitEmb && !leitEmb.jaSaiu && !(leitEmb.composta && !parteConcluida(modalEmbalagem, outroSetor(setor))) && (
                  <CamposDaRetiradaDoFob desativado={salvandoEmb} valor={{ combinada_para: String(embForm.retirada_combinada_para || ''), quem_retira: String(embForm.retirada_quem_retira || '') }}
                    onChange={v => setEmbForm((x) => ({ ...x, retirada_combinada_para: v.combinada_para, retirada_quem_retira: v.quem_retira }))} />
                )}

                {/* Endereço de entrega SÓ PARA CONSULTA (26/11/2026): quem preenche é o Comercial. Faltando algo, a embalagem trava e o botão avisa o vendedor da OP. */}
                <div className="acn-ajuda">O endereço de entrega é preenchido pelo Comercial: aqui só se consulta.</div>
                {(() => {
                  const exige = exigeEnderecoCompleto(modalEmbalagem?.tipo_projeto, modalEmbalagem?.fluxo_entrega, embForm.frete_responsavel);
                  const faltas = faltasDoEndereco(embForm, modalEmbalagem?.tipo_projeto, modalEmbalagem?.fluxo_entrega);
                  const valorDe = (chave: string) => String(embForm[chave] || '').trim();
                  const dado = (rotulo: string, chave: string, obrigatorio: boolean) => {
                    const v = valorDe(chave);
                    return (
                      <div className="acn-alm-dado">
                        <span className="acn-label">{rotulo}</span>
                        <span className={'acn-alm-dado-valor' + (v ? '' : obrigatorio ? ' acn-alm-dado-falta' : ' acn-alm-dado-vazio')}>
                          {v || (obrigatorio ? 'não informado' : '—')}
                        </span>
                      </div>
                    );
                  };
                  // 4.1: com tudo certo o endereço fica recolhido (uma linha); falta algo = aberto, com o aviso ao Comercial
                  if (destinoFechado) {
                    const rua = [valorDe('destino_logradouro'), valorDe('destino_numero')].filter(Boolean).join(', ');
                    const local = [valorDe('destino_cidade'), valorDe('destino_uf')].filter(Boolean).join(' / ');
                    return (
                      <div className="acn-alm-destino-resumo" data-teste="destino-resumo">
                        <Icone path={mdiCheckCircleOutline} size={15} />
                        <span><strong>{local || '—'}</strong> · CEP {valorDe('destino_cep') || '—'}{embForm.frete_responsavel === 'CIF' && rua ? ` · ${rua}` : ''}{embForm.frete_responsavel === 'CIF' && valorDe('destino_destinatario') ? ` · recebe: ${valorDe('destino_destinatario')}` : ''}</span>
                      </div>
                    );
                  }
                  return (
                    <>
                      <div className="acn-alm-grade-cep">
                        {dado('CEP', 'destino_cep', true)}
                        {dado('Cidade', 'destino_cidade', true)}
                        {dado('UF', 'destino_uf', true)}
                      </div>
                      {embForm.frete_responsavel === 'CIF' && (
                        <>
                          <div className="acn-quadro-titulo acn-alm-secao">Endereço de entrega (a Logística cota o frete com ele)</div>
                          <div className="acn-alm-grade-end">
                            {dado('Rua', 'destino_logradouro', exige)}
                            {dado('Número', 'destino_numero', exige)}
                            {dado('Bairro', 'destino_bairro', exige)}
                            {dado('Complemento', 'destino_complemento', exige)}
                            {dado('Quem recebe', 'destino_destinatario', exige)}
                            {dado('Telefone de quem recebe', 'destino_telefone', exige)}
                          </div>
                        </>
                      )}
                      {faltas.length > 0 ? (
                        <div className="acn-alm-aviso-endereco" role="alert">
                          <div>
                            <strong>O endereço de entrega está incompleto ou com erro.</strong> Quem corrige é o Comercial (na edição da OP). Falta: {faltas.join('; ')}.
                            {' '}Depois que corrigirem, feche e abra esta janela de novo para ler o endereço atualizado.
                          </div>
                          <div className="acn-alm-aviso-endereco-acao">
                            <Botao pequeno variante="primario" icone={mdiBellOutline} disabled={avisoComercial.enviando || !!avisoComercial.feito} onClick={() => avisarOComercial(faltas)}>
                              {avisoComercial.enviando ? 'Avisando…' : avisoComercial.feito ? 'Comercial avisado' : 'Avisar o Comercial'}
                            </Botao>
                            {avisoComercial.feito && <span className="acn-txt-ok">{avisoComercial.feito}</span>}
                            {avisoComercial.erro && <span className="acn-txt-erro">{avisoComercial.erro}</span>}
                          </div>
                        </div>
                      ) : (
                        <p className="acn-ajuda acn-alm-aviso-leitura">Para corrigir qualquer dado do endereço, peça ao Comercial: ele altera na edição da OP.</p>
                      )}
                    </>
                  );
                })()}

              </section>
            </div>

            <div className="acn-modal-rodape">
              <LinhaDeFaltas faltas={faltasEmb} tentou={tentouConfirmar} onIr={f => irParaPasso(f.bloco, f.alvo)} />
              <Botao onClick={fecharEmbalagem} disabled={gravandoEmb}>Cancelar</Botao>
              <Botao variante="primario" icone={mdiPackageVariantClosed} disabled={gravandoEmb} onClick={confirmarEmbalagem}>
                {/* o botão dizia sempre "solicitar frete", inclusive em OP FOB,
                    onde nenhum frete é solicitado (24/09/2026) */}
                {(() => {
                  // venda composta (T3): o primeiro setor só registra a parte dele; o frete único abre quando o último terminar
                  if (ehVendaComposta(modalEmbalagem) && !parteConcluida(modalEmbalagem, outroSetor(setor))) {
                    return gravandoEmb ? 'Salvando...' : `Registrar a minha parte (o frete único abre quando o ${outroSetor(setor)} terminar)`;
                  }
                  // remessa parcial (fatia 5): a OP não anda; só nasce a remessa (e o frete dela, se CIF)
                  const n = Math.floor(Number(embForm.unidades));
                  const parcialBtn = ehVendaEnvioOp(modalEmbalagem) && ((n >= 1 && n < Math.max(1, saldoDeUnidades(modalEmbalagem, remessasDaOp))) || (embForm.faltando || []).some((l: ItemE) => porKitDigitado(l.por_kit) > 0));
                  return gravandoEmb ? 'Salvando...'
                    : parcialBtn ? (embForm.frete_responsavel === 'FOB' ? 'Registrar remessa (frete do cliente)' : 'Registrar remessa e solicitar frete')
                    : embForm.frete_responsavel === 'FOB' && modalEmbalagem.saida_conjunta_id ? 'Finalizar (espera a saída conjunta)'
                    : embForm.frete_responsavel === 'FOB' ? 'Finalizar e liberar para o Comercial'
                    : 'Finalizar e solicitar frete';
                })()}
              </Botao>
            </div>
          </div>
        </div>
      )}

      {modalComplemento && (
        <ComplementoDeRemessa opl={modalComplemento.opl} remessas={modalComplemento.remessas} setor={setor} currentUser={currentUser} modulo={modulo}
          onFechar={() => setModalComplemento(null)}
          onGravado={({ completa }: { completa?: boolean }) => { fetchAll(true); if (completa) concluirDepoisDoComplemento(modalComplemento.opl); }} />
      )}

      {modalSeriais && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-alm-kiting" role="dialog" aria-label="Kiting">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiNumeric} size={16} /> {cap.nomeDaSeparacao} — OP {modalSeriais.opl}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              {terminaNoComercialSemFrete(modalSeriais) ? (
                // 01/12/2026: Rádio sem veículo em adaptação: o Telecom separa e a OP segue para o Comercial liberar (não passa pelo PCP nem pela Adaptação, e não abre frete)
                <div className="acn-ajuda" data-teste="telecom-segue-ao-comercial">
                  Informe o número de série de cada equipamento. Ao confirmar, a OP segue para a <strong>liberação do Comercial</strong>: Rádio sem veículo não passa pelo PCP nem pela Adaptação, e não abre pedido de frete.
                </div>
              ) : (
                <div className="acn-ajuda">
                  Informe o número de série de cada equipamento na linha do próprio item (coluna Serial) antes de liberar para o PCP. O produto já sai do Almoxarifado com o serial aplicado.
                </div>
              )}
              <ConferenciaKit linhas={conferencia} onChange={setConferencia} saldos={saldosKit} semEstoque={!cap.temEstoque} comSerial opl={modalSeriais} setor={setor} mostrarFaltas={tentouConfirmar}
                onContar={podeContar ? linha => setContandoNoKit({ linha, opl: modalSeriais! }) : undefined}
                onPedir={!cap.temEstoque ? undefined : (linha) => setPedindoNoKit({ linha, opl: modalSeriais! })}
                pedidoDaLinha={pedidosDoKit && pedidosDoKit.opId === String(modalSeriais.id) ? (l) => pedidoAbertoDoItem(l, { pedidos: pedidosDoKit.pedidos, demandas: pedidosDoKit.demandas, opId: pedidosDoKit.opId, opl: String(modalSeriais!.opl || '') }) : undefined} />
              {cap.temEstoque && pedidosDoKit?.opId === String(modalSeriais.id) && pedidosDoKit.erro && (
                <div className="acn-ajuda">Não foi possível conferir o que já foi pedido desta OP ({pedidosDoKit.erro}). Ao pedir, o sistema confere de novo.</div>
              )}
              <ChecklistPendencias op={modalSeriais} vinculos={pendenciasDe(modalSeriais).map((p: ItemE) => ({ ...p, grupo: 'demanda' }))}
                modo="almox" currentUser={currentUser}
                onMudou={(novo: ItemE) => setModalSeriais((m) => ({ ...m!, pendencias_kit: novo }))} />
              {/* o serial de cada item vai na linha dele (coluna Serial); esta caixa é só para serial de algo que NÃO está na lista (e guarda o texto de OPs antigas) */}
              <div className="form-group">
                <label className="acn-label" htmlFor="alm-seriais-kit">{conferencia.length ? 'Outros números de série (de algo que não está na lista acima) — opcional' : 'Números de série dos equipamentos instalados *'}</label>
                <textarea id="alm-seriais-kit" autoFocus={!conferencia.length} className="acn-input acn-alm-mono" rows={conferencia.length ? 2 : 3}
                  placeholder="Um por linha ou separados por vírgula. Ex: SN-00123, SN-00124..."
                  value={seriaisKitForm} onChange={e=>setSeriaisKitForm(e.target.value)} />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" disabled={ocupado('kit')} onClick={confirmarKitOkComSeriais}>
                {ocupado('kit') ? 'Confirmando...' : divergencias(conferencia).length ? 'CONFIRMAR KIT COM PENDÊNCIA' : terminaNoComercialSemFrete(modalSeriais) ? 'CONFIRMAR E LIBERAR AO COMERCIAL' : 'CONFIRMAR KITING 100%'}
              </Botao>
              {/* separar o que tem hoje e continuar amanhã: a OP fica onde está */}
              {conferencia.length > 0 && (
                <Botao icone={mdiContentSaveOutline} disabled={salvandoSeparacao || ocupado('separacao')}
                  title={cap.dicaDeSalvarSeparacao}
                  onClick={salvarSeparacaoParcial}>
                  {salvandoSeparacao || ocupado('separacao') ? 'Salvando...' : 'SALVAR SEPARAÇÃO'}
                </Botao>
              )}
              <Botao onClick={fecharKit} disabled={ocupado('kit') || ocupado('separacao')}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {pedindoNoKit && (
        <JanelaDePedirItem op={pedindoNoKit.opl} linha={pedindoNoKit.linha} usuario={currentUser}
          onFechar={() => setPedindoNoKit(null)}
          onPedido={(r) => {
            const { opl } = pedindoNoKit;
            setPedindoNoKit(null);
            mostrarAviso(r.setor ? `Demanda ${r.referencia} aberta para o setor ${r.setor}; a OP ${opl.opl} passa a esperar o material.` : `Pedido ${r.referencia} aberto no Compras; a OP ${opl.opl} passa a esperar o material.`, 'ok');
            if (r.avisoFalhou) mostrarAviso(`O pedido saiu, mas o PCP e o Compras NÃO foram avisados: ${r.avisoFalhou}`, 'erro');
            else if (r.semAndamento) mostrarAviso(`O aviso saiu, mas o andamento da OP ${opl.opl} não foi gravado (${r.semAndamento}).`, 'erro');
            void carregarPedidosDoKit(opl);
            fetchAll(true);
          }} />
      )}

      {contandoNoKit && (
        <ModalContagem
          item={{ id: String(contandoNoKit.linha.item_id), nome: contandoNoKit.linha.nome, unidade: (saldosKit as Record<string, { unidade?: string }>)[String(contandoNoKit.linha.item_id)]?.unidade || contandoNoKit.linha.unidade }}
          currentUser={currentUser}
          dica="Conte a prateleira e some o que você já separou para este kit e ainda não salvou."
          marca={`Contado na separação da OP ${contandoNoKit.opl.opl}`}
          vinculo={{ tipo: 'op', id: contandoNoKit.opl.id, descricao: `OP ${contandoNoKit.opl.opl}` }}
          onClose={() => setContandoNoKit(null)}
          onGravado={async () => { const { opl } = contandoNoKit; setContandoNoKit(null); setSaldosKit(await saldosDoKit({ opl, linhas: conferencia })); }}
        />
      )}

      {/* MODAL IMPORTAR SERIAIS EM LOTE — cada linha colada = uma unidade, na ordem /01..NN */}
      {modalKitEnvioLote && (
        <ModalKitingLoteEnvio base={modalKitEnvioLote.base} ops={modalKitEnvioLote.ops} modelos={modalKitEnvioLote.modelos}
          onClose={() => setModalKitEnvioLote(null)} onConfirmar={aplicarKitEnvioLote} />
      )}
      {modalDevolver && (
        <ModalDevolverOp opl={modalDevolver} setorOrigem={setor} currentUser={currentUser}
          // refazer o kit só faz sentido se já houve kit; senão, só o PCP (18e, 13/10/2026: a BOM agora é dele, a Engenharia não recebe mais OP).
          // Telecom (22/10/2026): não há "kit" a refazer (sem estoque nem conferência), então a devolução é sempre para o PCP rever.
          // Onda 2 (15/12/2026, D5): a OP que nasceu direto no Telecom nunca passou pelo PCP, então ele a devolve ao COMERCIAL (venda errada), e ela volta ao Telecom quando reenviada.
          destinos={cap.telecom && nasceuDiretoNoTelecom(modalDevolver) ? ['comercial'] : cap.cuidaDoMaterial && (modalDevolver.status_almox === 'Kit OK' || modalDevolver.status_geral === STATUS_EMBALAGEM || modalDevolver.status_almox) ? ['almox', 'pcp'] : ['pcp']}
          onClose={() => setModalDevolver(null)} onFeito={() => { setModalDevolver(null); fetchAll(); }} />
      )}

      {modalSeriaisLote && (
        <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget && !aplicandoSeriaisLote && !seriaisLoteTexto.trim()) setModalSeriaisLote(null);}}>
          <div className="modal-box acn-modal-cadastro acn-alm-lote-jan" role="dialog" aria-label="Importar seriais em lote">
            <div className="acn-modal-cab">
              <span className="modal-title"><Icone path={mdiTrayArrowDown} size={16} /> Importar Seriais em Lote — <Icone path={mdiLinkVariant} size={16} /> {modalSeriaisLote.base}</span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                {modalSeriaisLote.irmaos.length} unidade(s) sem kit ainda. Cole do Excel (Ctrl+C na planilha, Ctrl+V aqui) —
                cada linha vira o(s) serial(is) de uma unidade, <strong>na ordem abaixo</strong> (não há chassi/placa para
                casar aqui, então a ordem da lista importa). Uma célula pode ter mais de um serial (separados por vírgula).
              </div>
              <div className="acn-alm-lote-tabela">
                <table className="acn-tabela acn-densa">
                  <thead><tr>
                    <th>#</th>
                    <th>OP</th>
                    <th>Serial(is) a aplicar</th>
                  </tr></thead>
                  <tbody>
                    {modalSeriaisLote.irmaos.map((o: Opl, i: number) => {
                      const linha = seriaisLoteTexto.split('\n').map(l=>l.trim()).filter(Boolean)[i];
                      return (
                        <tr key={o.id}>
                          <td className="acn-ajuda">{i+1}</td>
                          <td><strong>{o.opl}</strong></td>
                          <td className={linha ? 'acn-txt-ok' : 'acn-ajuda'}>{linha || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <textarea autoFocus className="acn-input acn-alm-mono" rows={Math.min(8, modalSeriaisLote.irmaos.length)} aria-label="Seriais colados"
                placeholder={'Ex:\nSN-00123\nSN-00124, SN-00125\nSN-00126'}
                value={seriaisLoteTexto} onChange={e=>setSeriaisLoteTexto(e.target.value)} />
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" icone={mdiCheckCircleOutline}
                onClick={aplicarSeriaisLote} disabled={aplicandoSeriaisLote || (!seriaisLoteTexto.trim() && !(cap.cuidaDoMaterial && modalSeriaisLote.irmaos.every((o: Opl) => ehKitDividido(o))))}>
                {aplicandoSeriaisLote ? 'Aplicando...' : `Confirmar Kiting 100% (${Math.min(seriaisLoteTexto.split('\n').map(l=>l.trim()).filter(Boolean).length, modalSeriaisLote.irmaos.length)})`}
              </Botao>
              <Botao disabled={aplicandoSeriaisLote} onClick={()=>{setModalSeriaisLote(null);setSeriaisLoteTexto('');}}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {/* MODAL FALTA/PENDENCIA EM LOTE — OPs desmembradas (mesmo numero base) */}
      {modalLoteAcao && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-alm-jan" role="dialog" aria-label="Ação em lote">
            <div className="acn-modal-cab">
              <span className="modal-title">
                <Icone path={modalLoteAcao.tipo === 'falta' ? mdiCloseCircleOutline : mdiAlertOutline} size={16} /> {modalLoteAcao.tipo === 'falta' ? 'Falta de Material em Lote' : 'Liberar com Pendência em Lote'} — {modalLoteAcao.base}
              </span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                Aplica a mesma descrição a todas as {modalLoteAcao.irmaos.length} unidades deste lote que ainda não estão nesta situação.
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="alm-lote-obs">
                  {modalLoteAcao.tipo === 'falta' ? 'Descreva o(s) material(is) em falta *' : 'Descreva a pendência existente *'}
                </label>
                <textarea id="alm-lote-obs" className="acn-input" rows={3}
                  placeholder={modalLoteAcao.tipo === 'falta' ? 'ex: Cabo de 70mm2 — 5m; Conector X — 2 unidades' : 'ex: Aguardando apenas parafuso M10, demais itens completos'}
                  value={obsLoteAcao} onChange={e=>setObsLoteAcao(e.target.value)} autoFocus />
              </div>
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante={modalLoteAcao.tipo === 'falta' ? 'perigo' : 'primario'} onClick={confirmarLoteAcao} disabled={processandoLote}>
                {processandoLote ? 'Aplicando...' : 'CONFIRMAR EM LOTE'}
              </Botao>
              <Botao onClick={()=>setModalLoteAcao(null)} disabled={processandoLote}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MODAL SOLICITAR REPOSIÇÃO — item + quantidade + motivo + vínculo opcional.
// Fica "Aguardando Liberação PCP" até alguém do PCP liberar (ver PCPTab.tsx),
// que então roteia pra uma OFI (fabricação interna) ou pra Compras, conforme
// cadastro_itens.origem_producao/setor_fabricante daquele item.
// ─────────────────────────────────────────────────────────────────────────────
function ModalSolicitarReposicao({ currentUser, onClose, onSaved }: { currentUser: UsuarioLogado; onClose: () => void; onSaved?: () => void }) {
  const [q, setQ] = useState('');
  const [sugestoes, setSugestoes] = useState<ItemE[]>([]);
  const [item, setItem] = useState<ItemE | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState('');
  const [vinculo, setVinculo] = useState<VinculoValue | null>(null);
  const [salvando, setSalvando] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buscarItem = async (texto: string) => {
    if (!texto || texto.length < 2) { setSugestoes([]); return; }
    setBuscando(true);
    const { data, error } = await supabase.from('cadastro_itens')
      .select('id,codigo,nome,origem_producao,setor_fabricante')
      .or(`codigo.ilike.%${texto}%,nome.ilike.%${texto}%`).eq('ativo', true).order('nome').limit(8);
    // 7.50: busca que falha não pode dizer "Nada encontrado."
    setErroBusca(error ? error.message : '');
    setSugestoes(error ? [] : (data || []));
    setBuscando(false);
  };

  const handleChangeQ = (v: string) => {
    setQ(v); setItem(null);
    clearTimeout(timerRef.current!);
    timerRef.current = setTimeout(() => buscarItem(v), 300);
  };

  const salvar = async () => {
    if (!item) { alert('Selecione um item do cadastro!'); return; }
    if (!quantidade || Number(quantidade) <= 0) { alert('Informe a quantidade!'); return; }
    setSalvando(true);
    const { error } = await supabase.from('almoxarifado_solicitacoes_reposicao').insert([{
      item_id: item.id, item_codigo: item.codigo, item_nome: item.nome,
      quantidade: Number(quantidade), motivo: motivo || null,
      status: 'Aguardando Liberação PCP',
      vinculo_tipo: vinculo?.tipo || null, vinculo_id: vinculo?.id || null, vinculo_descricao: vinculo?.descricao || null,
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    }]);
    setSalvando(false);
    if (error) { alert('Erro ao salvar: ' + explicarErroDoBanco(error)); return; }
    onSaved!();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-box acn-modal-cadastro acn-alm-jan" role="dialog" aria-label="Solicitar reposição de estoque">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiPackageVariantClosed} size={16} /> Solicitar Reposição de Estoque</span>
        </div>
        <div className="acn-modal-corpo acn-form-cheio">
          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-item">Item *</label>
            {item ? (
              <div className="acn-quadro tom-ok acn-alm-item-escolhido">
                <span className="acn-kb-cresce"><strong>{item.codigo}</strong> — {item.nome}</span>
                <Botao variante="discreto" pequeno icone={mdiClose} title="Trocar o item" aria-label="Trocar o item" onClick={() => setItem(null)} />
              </div>
            ) : (
              <div className="acn-sugestao">
                <input id="alm-rep-item" className="acn-input" value={q} onChange={e=>handleChangeQ(e.target.value)}
                  placeholder="Buscar por código ou nome..." autoFocus />
                {q.length >= 2 && (
                  <div className="acn-sugestao-lista">
                    {sugestoes.map((it) => (
                      <div key={it.id} className="acn-sugestao-item" onMouseDown={() => { setItem(it); setQ(''); setSugestoes([]); }}>
                        <strong>{it.codigo}</strong> — {it.nome}
                        {it.origem_producao === 'interna' && (
                          <span className="acn-sub-info"> · fabricação interna ({it.setor_fabricante})</span>
                        )}
                      </div>
                    ))}
                    {buscando && <div className="acn-sugestao-vazio">Buscando...</div>}
                    {!buscando && erroBusca && <div className="acn-sugestao-vazio acn-txt-erro">Não foi possível buscar ({erroBusca}).</div>}
                    {!buscando && !erroBusca && sugestoes.length===0 && <div className="acn-sugestao-vazio">Nada encontrado.</div>}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-qtd">Quantidade *</label>
            <input id="alm-rep-qtd" className="acn-input" type="number" min="0"
              value={quantidade} onChange={e=>setQuantidade(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="acn-label" htmlFor="alm-rep-motivo">Motivo</label>
            <textarea id="alm-rep-motivo" className="acn-input" rows={2}
              placeholder="ex: estoque mínimo atingido" value={motivo} onChange={e=>setMotivo(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="acn-label">Vincular a um processo (opcional)</label>
            <VinculoPicker value={vinculo} onSelect={setVinculo} onClear={() => setVinculo(null)} />
          </div>
        </div>
        <div className="acn-modal-rodape acn-sac-rodape">
          <Botao variante="primario" icone={mdiSendOutline} onClick={salvar} disabled={salvando}>
            {salvando ? 'Enviando...' : 'Solicitar'}
          </Botao>
          <Botao onClick={onClose} disabled={salvando}>Cancelar</Botao>
        </div>
      </div>
    </div>
  );
}
