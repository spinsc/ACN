// A lista "OPs em aberto" do CRM, na tela (Onda 8.1 do PLANO_COMERCIAL.md, 26/12/2026). Saiu do CrmTab.tsx sem mudar o comportamento: não é um componente nem um hook, é o mesmo bloco,
// chamado pelo CrmTab a cada desenho. O estado e as leituras continuam lá (por isso trocar de aba não perde a escolha, o filtro nem os lotes abertos).
// Coisa nova da lista entra aqui; o que ela precisar do CrmTab chega pelo ContextoDaListaDeOps.
import { type Familia, hojeISO, Selo, Botao, MenuAcoes, Faixa, Chips } from './Interface';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL, aguardaLiberacaoComercial, fluxoLabel } from './FluxoEntrega';
import type { Opl } from './CrmTipos';
import { destinoDaDevolucao } from './ReenvioRegras';
import { reenviarDevolvida as reenviarDevolvidaDaOp, reenviarDevolvidasDoLote as reenviarDevolvidasDoLoteDaOp } from './ReenvioDaDevolvida';
import { mostrarAviso, pedirTexto } from './Feedback';
import { listaEmTexto } from './OpObrigatorios';
import { podeFaturarAntes, liberarFaturamentoAntecipado } from './FaturamentoAntecipado';
import { gravarOPSeNaEtapa } from './GravarSeNaEtapa';
import { explicarErroDoBanco } from './ErroDoBanco';
import { bancoCrm as supabase } from './banco';
import { quemMostrar, type OpDaFila, contarFila, passaNaFila, ordenarPorUrgencia, ETAPAS_DO_ALMOX, resumoDoLote, FILA } from './FilaDeOps';
import { ehMinhaVenda, type OpDaVenda } from './VendasEsperando';
import { combinaBusca } from './SearchUtils';
import { mostraSemOp, temOpNasChaves } from './VendaGanha';
import { isGanho } from './PortasDoFunil';
import { ehEu } from './QuemFez';
import { baseOplDe } from './BaseDoLote';
import Icone from './Icone';
import { mdiTrafficLight, mdiDomain, mdiLinkVariant, mdiSendOutline, mdiUndoVariant, mdiCheckCircleOutline, mdiCar, mdiCommentTextOutline, mdiPencilOutline, mdiPackageVariantClosed, mdiAlertOutline, mdiClockOutline, mdiClipboardTextOutline, mdiRefresh, mdiChevronUp, mdiChevronDown, mdiSelectionOff } from '@mdi/js';
import { VeiculoOuEnvio, LinkOpl } from './AcnTabShared';
import { OndeEstaCelula } from './OndeEstaAgora';
import { SeloDaEstrutura, SeloDaEstruturaDoLote } from './SinaisDaEstruturaTela';
import { textoDoMotivo } from './AlmoxFila';
import { SeloPrometida } from './DataPrometidaTela';
import { textoDoCarroDaOp, emRisco } from './DataPrometida';
import OplAnexosWidget from './OplAnexosWidget';
import { loteTemEnvioEProducao, ehUnidadeDeEnvio } from './FluxoMisto';
import { SeloFluxosDoLote } from './FluxoMistoTela';
import { dataBr } from './ChegadaDoVeiculo';
import { textoDias, diasDesde } from './EtapasOp';
import { chaveDoLote, chaveDaOp, menorPrazo, passoDasOps, VISOES_DAS_OPS, GRUPOS_DAS_OPS, grupoDasOps } from './CrmLista';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { SeloDoPrazoVn } from './PcpDetalhe';
import { DetalheDoLoteDoCrm, DetalheDaOpDoCrm } from './CrmDetalhe';
import { QuadroOpsExcluidas } from './OpsExcluidas';
import { VisaoVn } from './VisualNovo';
import { frasePendenciasNaoLidas } from './OpPendencias';
import React from 'react';
import { LinkLote } from './OpLote';
import { podeEditarOplCompleta, ModalEditarOplLote } from './OplEdicao';
import ResumoLoteOpl from './ResumoLoteOpl';
import LiberarFiscalModal from './LiberarFiscalModal';
import { JanelaVn } from './VisualNovoJanela';
import type { Dispatch, SetStateAction } from 'react';
import type { UsuarioLogado } from './UsuarioLogado';
import type { CardCrm, EstagioCrm } from './CrmTipos';
import type { DevolucaoDaOp } from './ReenvioRegras';
import type { desdeQuandoDaLista } from './EtapasOp';
import type { lerOpsExcluidas } from './ExclusaoDeOp';
import type { PendenciaLida } from './OpPendenciasRegras';
import type { Sinal } from './SinaisDaEstrutura';

type LinhaDaOp = { tipo: 'lote'; base: string; irmaos: Opl[] } | { tipo: 'single'; row: Opl; unidadeDe?: string };
type Estado<T> = Dispatch<SetStateAction<T>>;
type Filtro = (novo: string | ((atual: string) => string)) => void;   // o que o useFiltroNoEndereco devolve

/** O que a lista precisa do CrmTab. */
export type ContextoDaListaDeOps = {
  currentUser: UsuarioLogado;
  abrirCard: (op: CardCrm) => void;
  abrirEdicaoOpl: (o: Opl) => Promise<void>;
  abrirEditarLoteOpls: () => Promise<void>;
  abrirModalLote: (todas: Opl[]) => void;
  abrirOpInteira: (o: { id: unknown }) => Promise<void>;
  abrirPerguntasDaOpl: (id: string, soSeHouver?: boolean) => Promise<void>;
  aplicandoLoteOpls: boolean;
  busca: string;
  cardsComOp: Set<string> | null;
  contarVendasEsperando: () => void;
  deQuemOpls: string;
  desdeOpls: Record<string, ReturnType<typeof desdeQuandoDaLista>>;
  devolucoesOpl: Record<string, DevolucaoDaOp>;
  editarLoteOpls: Opl[] | null;
  erroCardsComOp: string;
  erroCarga: string;
  erroExcluidas: string;
  erroOpls: string;
  erroSinais: string;
  escolhidaOps: string | null;
  excluidasLidas: boolean;
  fetchOplsEmAberto: () => Promise<void>;
  filaOpls: string;
  filtrarFila: (id: string) => void;
  filtResp: string;
  filtStatusOpl: string;
  getEst: (id: string | null | undefined) => EstagioCrm | undefined;
  lancarOpDoCard: (card: CardCrm) => Promise<void>;
  liberandoAoFiscal: string[] | null;
  load: (silent?: boolean) => Promise<void>;
  lotesExpandidosOpls: Record<string, boolean>;
  modalEntregaLote: Opl[] | null;
  nomeRecebeuLote: string;
  oplsEmAberto: Opl[];
  oplsExcluidas: Awaited<ReturnType<typeof lerOpsExcluidas>>['lista'];
  oplsFiltro: string;
  oplsLoading: boolean;
  oplsNaoLidas: Set<unknown>;
  oplsOrdem: string;
  oplsSelecionadas: Set<string>;
  ops: CardCrm[];
  pendenciasOpls: Record<string, PendenciaLida[]>;
  pendNaoLidasOpls: string[];
  reenvioAoFiscal: boolean;
  resumoLoteBase: string | null;
  resumoLoteCompleto: Opl[] | null;
  setAplicandoLoteOpls: Estado<boolean>;
  setDeQuemOpls: Filtro;
  setEditarLoteOpls: Estado<Opl[] | null>;
  setErroCardsComOp: Estado<string>;
  setEscolhidaOps: Estado<string | null>;
  setFilaOpls: Filtro;
  setFiltStatusOpl: Filtro;
  setLiberandoAoFiscal: Estado<string[] | null>;
  setLotesExpandidosOpls: Estado<Record<string, boolean>>;
  setModalCompras: Estado<Partial<CardCrm> | null>;
  setModalEntregaLote: Estado<Opl[] | null>;
  setNomeRecebeuLote: Estado<string>;
  setOplAcomp: Estado<Opl | null>;
  setOplDoCardAberta: Estado<Opl | null>;
  setOplsFiltro: Filtro;
  setOplsOrdem: Filtro;
  setOplsSelecionadas: Estado<Set<string>>;
  setReenvioAoFiscal: Estado<boolean>;
  setResumoLoteBase: Estado<string | null>;
  setVisaoOps: (v: string) => void;
  sinaisEstrutura: Map<string, Sinal>;
  toggleOplSelecionada: (id: string) => void;
  umaVez: <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => Promise<R | undefined>;
  visaoOps: string;
};

export function montarPainelDasOps(contexto: ContextoDaListaDeOps) {
  const {
    currentUser, abrirCard, abrirEdicaoOpl, abrirEditarLoteOpls, abrirModalLote, abrirOpInteira, abrirPerguntasDaOpl, aplicandoLoteOpls, busca, cardsComOp,
    contarVendasEsperando, deQuemOpls, desdeOpls, devolucoesOpl, editarLoteOpls, erroCardsComOp, erroCarga, erroExcluidas, erroOpls, erroSinais, escolhidaOps,
    excluidasLidas, fetchOplsEmAberto, filaOpls, filtrarFila, filtResp, filtStatusOpl, getEst, lancarOpDoCard, liberandoAoFiscal, load, lotesExpandidosOpls,
    modalEntregaLote, nomeRecebeuLote, oplsEmAberto, oplsExcluidas, oplsFiltro, oplsLoading, oplsNaoLidas, oplsOrdem, oplsSelecionadas, ops, pendenciasOpls,
    pendNaoLidasOpls, reenvioAoFiscal, resumoLoteBase, resumoLoteCompleto, setAplicandoLoteOpls, setDeQuemOpls, setEditarLoteOpls, setErroCardsComOp, setEscolhidaOps,
    setFilaOpls, setFiltStatusOpl, setLiberandoAoFiscal, setLotesExpandidosOpls, setModalCompras, setModalEntregaLote, setNomeRecebeuLote, setOplAcomp, setOplDoCardAberta,
    setOplsFiltro, setOplsOrdem, setOplsSelecionadas, setReenvioAoFiscal, setResumoLoteBase, setVisaoOps, sinaisEstrutura, toggleOplSelecionada, umaVez, visaoOps,
  } = contexto;
  // A família de cor de cada status da OP (Engenharia, PCP, produção, liberação, entrega...). O que não está aqui fica cinza.
  const FAMILIA_STATUS_OPL: Record<string, Familia> = {
    'Em Espera Engenharia':                        'marca',
    'Em Analise Engenharia':                       'marca',
    'Devolvida para Engenharia':                   'erro',
    'Devolvida Comercial':                         'erro',
    'Em Espera PCP':                               'info',
    'Em Analise PCP':                              'info',
    'Em Producao':                                 'atencao',
    [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL]:       'ok',
    'Aguarda Emissao NF':                          'info',
    'Faturado e Disponivel para Entrega':          'info',
    'Aguardando Agendamento Manutenção':           'atencao',
    'Manutenção Agendada':                         'atencao',
  };

  // 09/12/2026 (pedido do Matheus): o botão não libera direto: abre a conferência dos dados de faturamento, que corrige o que falta e libera (LiberarFiscalModal.tsx)
  const liberarFiscalCrm = (o: Opl) => { setReenvioAoFiscal(false); setLiberandoAoFiscal([o.id]); };

  // REENVIAR OP DEVOLVIDA AO COMERCIAL (Etapa 3.1 do PLANO_UX_FLUXO_TRABALHO.md)
  //
  // O botão "reenviar" só existia no antigo ComercialTab (fora do menu desde
  // 23/07/2026, na unificação Comercial+CRM; apagado em 29/09/2026). Desde
  // então nenhuma tela viva
  // devolvia a OP para quem a devolveu: em 29/09/2026 havia 10 paradas em
  // "Devolvida Comercial", 4 delas devolvidas pela Engenharia em 17 e 18/09.
  //
  // Regra definida com o usuário em 29/09/2026: a OP volta para QUEM
  // DEVOLVEU — Engenharia -> "Em Espera Engenharia"; Fiscal -> "Aguarda
  // Emissao NF". O botão antigo mandava sempre para a Engenharia, o que
  // faria uma OP pronta, devolvida pelo Fiscal, refazer a análise de
  // engenharia. Sem registro de quem devolveu (status mexido à mão em
  // OplEdicao), vai para a Engenharia, como o botão antigo.
  // Etapa 18e (13/10/2026): a Engenharia deixou de receber OP — quem não é o Fiscal (inclusive o que foi devolvido pela Engenharia, no histórico)
  // volta para o PCP, que agora configura a OP.
  // Onda 2 do Almoxarifado (15/12/2026, D5): a OP de Rádio que nasceu direto no Telecom e foi devolvida por ele ao Comercial VOLTA ao Telecom ("Aguardando Almox"), sem passar pelo
  // PCP; se o Comercial, ao corrigir, escolheu um veículo do catálogo, ela já não é direta e segue ao PCP como qualquer outra.
  // As regras e a gravação do reenvio moram em ReenvioDaDevolvida.ts (6.1): a janela "Editar a OP" e a janela da OP usam as mesmas.
  const destinoDe = (o: Opl) => destinoDaDevolucao(o, devolucoesOpl[o.id]);
  const reenviarDevolvida = async (o: Opl) => {
    const r = await reenviarDevolvidaDaOp({ op: o, devolucao: devolucoesOpl[o.id], usuario: currentUser });
    // 0.5: ao Fiscal a OP volta pela mesma conferência do "Liberar Fiscal" (que corrige, libera e avisa o Fiscal por e-mail)
    if (r.tipo === 'fiscal') { setReenvioAoFiscal(true); setLiberandoAoFiscal([o.id]); return; }
    if (r.tipo === 'faltando') { mostrarAviso(`A OP ${o.opl} ainda não pode seguir para ${r.para}\nFaltam: ${listaEmTexto(r.faltam)}. Complete em "Editar" (os itens vendidos ficam no detalhe da OP) e reenvie.`, 'atencao'); return; }
    if (r.tipo === 'desistiu') return;
    if (r.tipo === 'erro') { mostrarAviso(r.frase, 'erro'); return; }
    if (r.tipo === 'mudou') { mostrarAviso('Esta OP já mudou de situação. A lista foi atualizada.', 'atencao'); fetchOplsEmAberto(); return; }
    mostrarAviso(`OP ${o.opl} reenviada para ${r.para}.`, 'ok');
    if (r.avisos.length) mostrarAviso(`A OP foi reenviada, mas ${r.avisos.join(' e ')}.`, 'atencao');
    fetchOplsEmAberto();
  };

  // Onda 5 (5.2): reenviar as devolvidas de um lote de uma vez — uma confirmação, um aviso só ao PCP. As que o Fiscal devolveu seguem pela conferência do "Liberar Fiscal".
  const reenviarDevolvidasDoLote = umaVez('reenviar-lote', async (devolvidas: Opl[]) => {
    const r = await reenviarDevolvidasDoLoteDaOp({ ops: devolvidas, devolucoes: devolucoesOpl, usuario: currentUser });
    if (r.erro) { mostrarAviso(r.erro, 'erro'); return; }
    if (r.parou) return;
    if (!r.feitas && !r.aoFiscal.length && !r.falhas.length) { mostrarAviso(`Nenhuma OP foi reenviada\n${r.deFora.join('\n')}\nComplete em "Editar" e tente de novo.`, 'atencao'); return; }
    if (r.feitas) mostrarAviso(`${r.feitas} OP(s) reenviada(s).`, 'ok');
    else if (r.deFora.length) mostrarAviso(`Ficaram de fora do reenvio\n${r.deFora.join('\n')}`, 'atencao');
    if (r.falhas.length) mostrarAviso(`Atenção no reenvio\n${r.falhas.join('\n')}`, 'atencao');
    fetchOplsEmAberto();
    if (r.aoFiscal.length) { setReenvioAoFiscal(true); setLiberandoAoFiscal(r.aoFiscal.map(o => o.id)); }
  });

  // Libera para o Fiscal todas as selecionadas de uma vez — mesma
  // regra do botão individual (só as que aguardam a liberação comercial;
  // ignora as demais).
  const LIBERAVEIS_FISCAL = [STATUS_AGUARDANDO_LIBERACAO_COMERCIAL];
  // Pedido de compra do LOTE inteiro (08/10/2026): um pedido só, ligado à OP "mãe" (a primeira unidade) e com a base do lote em "opl"; a descrição diz quantas unidades e quais são.
  // Faturar ANTES de terminar a adaptação (08/10/2026, desenho aprovado pelo usuário): pede a justificativa e marca as OPs; o Fiscal as vê no quadro de faturamento antecipado.
  const faturarAntes = async (ops: Opl[]) => {
    const elegiveis = ops.filter(podeFaturarAntes);
    if (!elegiveis.length) { alert('Nenhuma destas OPs pode ser liberada antes: já passaram da etapa de liberação ou já foram liberadas.'); return; }
    const quem = elegiveis.length === 1 ? `a OP ${elegiveis[0].opl}` : `${elegiveis.length} OPs`;
    const motivo = await pedirTexto(`Liberar ${quem} para o Fiscal faturar ANTES de terminar a adaptação.\n\nA OP continua na produção; só a nota é antecipada. Justificativa (obrigatória):`);
    if (motivo == null) return;
    if (!motivo.trim()) { alert('Informe a justificativa.'); return; }
    const r = await liberarFaturamentoAntecipado(elegiveis, motivo.trim(), currentUser);
    fetchOplsEmAberto();
    if (r.falhas.length) mostrarAviso(`Algumas OPs não foram liberadas\n${r.falhas.join('\n')}`, 'erro');
    if (r.ok.length) alert(`${r.ok.length} OP(s) liberada(s) ao Fiscal para faturar antes. A adaptação continua.`);
  };
  const pedirCompraDoLote = (base: string, irmaos: Opl[]) => {
    const rep = irmaos[0];
    const nomes = irmaos.map((o) => o.opl).sort((a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true }));
    setModalCompras({ id: rep.crm_oportunidade_id || null,
      titulo: `Lote ${base} — ${irmaos.length} unidades — ${rep.cliente_nome || rep.modelo || ''}`.replace(/ — $/, ''),
      orgao: null, _oplText: base, _oplId: rep.id, _unidadesDoLote: irmaos.length, _opsDoVendido: irmaos.map((o) => String(o.id)),
      _oplDescricao: `Lote ${base} (${irmaos.length} unidades: ${nomes.length > 4 ? nomes.slice(0, 2).join(', ') + ' … ' + nomes[nomes.length - 1] : nomes.join(', ')}) — ${rep.cliente_nome || rep.modelo || ''}`.replace(/ — $/, '') });
  };
  // 08/10/2026: também serve ao botão do LOTE (idsDoLote = as unidades daquele lote, sem precisar marcar uma por uma); sem ele, vale a seleção por caixinha, como sempre
  // 09/12/2026: o lote (e as marcadas) também passa pela conferência, numa janela só com uma linha por OP (decisão do Matheus); quem libera é a janela
  const liberarFiscalEmLote = async (idsDoLote?: Set<string>) => {
    const escopo = idsDoLote || oplsSelecionadas;
    const alvos = oplsEmAberto.filter((o) => escopo.has(o.id) && LIBERAVEIS_FISCAL.includes(o.status_geral));
    if (alvos.length === 0) { alert(idsDoLote ? 'Nenhuma unidade deste lote está pronta para liberação ao Fiscal.' : 'Nenhuma das OPs selecionadas está pronta para liberação ao Fiscal.'); return; }
    setReenvioAoFiscal(false);
    setLiberandoAoFiscal(alvos.map((o) => o.id));
  };

  // Confirma a entrega ao cliente — usada tanto pelo botão individual
  // (1 OPL) quanto pela ação em lote (várias de uma vez, mesmo nome de
  // quem recebeu para todas — pensado para lote do mesmo cliente).
  const confirmarEntregaLote = umaVez('entrega-lote', async () => {
    if (!modalEntregaLote || modalEntregaLote.length === 0) return;
    if (!nomeRecebeuLote.trim()) { alert('Informe o nome de quem recebeu!'); return; }
    setAplicandoLoteOpls(true);
    const agora = new Date().toISOString();
    // 7.62: o erro de cada OP era ignorado — a janela fechava como se todas tivessem sido entregues, e o aviso de "entregue" saía mesmo com a gravação recusada
    const falhasEntrega: string[] = [];
    const semHistoricoEntrega: string[] = [];
    for (const o of modalEntregaLote) {
      const { error: errEntrega } = await gravarOPSeNaEtapa(o, {
        status_geral: 'Faturado', cliente_recebeu_nome: nomeRecebeuLote.trim(), data_entrega: agora,
      });
      if (errEntrega) { falhasEntrega.push(`${o.opl}: ${explicarErroDoBanco(errEntrega)}`); continue; }
      const { error: errLogEntrega } = await supabase.from('logs_movimentacao_opl').insert([{
        opl_id: o.id, numero_opl: o.opl, setor: 'Comercial',
        evento: `Equipamento entregue. Recebeu: ${nomeRecebeuLote.trim()}`,
        status_anterior: o.status_geral, status_novo: 'Faturado',
        usuario_nome: (currentUser?.nome || null) as string, data_hora: agora,
      }]);
      if (errLogEntrega) semHistoricoEntrega.push(`${o.opl}: ${explicarErroDoBanco(errLogEntrega)}`);
    }
    setAplicandoLoteOpls(false);
    setModalEntregaLote(null); setNomeRecebeuLote('');
    setOplsSelecionadas(new Set());
    fetchOplsEmAberto();
    if (falhasEntrega.length) mostrarAviso(`Algumas entregas não foram confirmadas\n${falhasEntrega.join('\n')}`, 'erro');
    if (semHistoricoEntrega.length) mostrarAviso(`As entregas foram confirmadas, mas o registro no histórico de algumas OPs não foi gravado\n${semHistoricoEntrega.join('\n')}`, 'atencao');
  });
  // Status distintos realmente presentes nas OPLs em aberto — opções do
  // filtro vêm dos dados, não de uma lista fixa (evita mostrar status
  // que hoje não tem nenhuma OPL, e cobre automaticamente algum status
  // novo que apareça no futuro).
  const statusOplDisponiveis = Array.from(new Set(oplsEmAberto.map(o => o.status_geral).filter(Boolean))).sort();

  // Onda 5: a fila. A base é o que os filtros deixam; cada chip conta e mostra o que há nela (o número bate com a lista).
  const hojeDaFila = hojeISO();
  const quemOpls = quemMostrar(deQuemOpls, currentUser, oplsEmAberto as unknown as OpDaFila[]);
  const baseDaFila = oplsEmAberto.filter(o => {
    if (oplsFiltro === 'crm' && !o.crm_oportunidade_id) return false;
    if (oplsFiltro === 'sem_crm' && o.crm_oportunidade_id) return false;
    if (filtResp && o.responsavel_comercial !== filtResp) return false;
    if (filtStatusOpl && o.status_geral !== filtStatusOpl) return false;
    if (quemOpls === 'minhas' && !ehMinhaVenda(currentUser, o as unknown as OpDaVenda)) return false;
    return combinaBusca([o.opl, o.cliente_nome, o.modelo, o.chassi, o.placa], busca);
  }) as unknown as (Opl & OpDaFila)[];
  const contagemDaFila = contarFila(baseDaFila, hojeDaFila);
  const naFila = baseDaFila.filter(o => passaNaFila(o, filaOpls, hojeDaFila));
  const oplsFiltradas = oplsOrdem === 'urgencia' ? ordenarPorUrgencia(naFila, hojeDaFila, o => desdeOpls[o.id]?.data)
    : oplsOrdem !== 'parada' ? naFila
    : [...naFila].sort((a, b) => {
        // "Parada há mais tempo": a data mais antiga primeiro; sem data vai para o fim.
        const ta = desdeOpls[a.id] ? new Date(desdeOpls[a.id]!.data).getTime() : NaN;
        const tb = desdeOpls[b.id] ? new Date(desdeOpls[b.id]!.data).getTime() : NaN;
        if (isNaN(ta) && isNaN(tb)) return 0;
        if (isNaN(ta)) return 1;
        if (isNaN(tb)) return -1;
        return ta - tb;
      });
  // Venda ganha sem OP é um card, não uma linha da tabela (D32). Sem a leitura das OPs dos cards não se afirma nada.
  const semOpDaFila = cardsComOp === null ? null : ops.filter(o =>
    mostraSemOp({ ganho: isGanho(getEst(o.estagio_id)), lidas: true, temOpOuOs: temOpNasChaves(cardsComOp, o) })
    && (quemOpls !== 'minhas' || ehEu(currentUser, o, 'responsavel_nome'))
    && (!filtResp || o.responsavel_nome === filtResp)
    && combinaBusca([o.titulo, o.orgao, o.numero_pv ? `PV ${o.numero_pv}` : ''], busca));
  // o lote (mesmo número base, /01../NN) vira uma linha só; vale para a Lista e para a Tabela
  const sufixoNum = (opl: string | null | undefined) => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };
  const semDado = (v: unknown) => !v || !String(v).trim();
  const linhasDasOps: LinhaDaOp[] = [];
  const porBase = new Map<string, Opl[]>();
  for (const o of oplsFiltradas) { const base = baseOplDe(o.opl); const l = porBase.get(base); if (l) l.push(o); else porBase.set(base, [o]); }
  for (const [base, irmaos] of porBase) {
    linhasDasOps.push(irmaos.length > 1 ? { tipo: 'lote', base, irmaos: [...irmaos].sort((a, b) => sufixoNum(a.opl) - sufixoNum(b.opl)) } : { tipo: 'single', row: irmaos[0] });
  }

  // O que se vê e o que se faz em cada OP: as mesmas partes na Tabela e no detalhe da Lista (uma condição só para as duas)
  const partesDaOp = (o: Opl) => {
    const atrasada = !!o.data_prevista_entrega && o.data_prevista_entrega < hojeDaFila;
    const crmCard = ops.find(op => op.id === o.crm_oportunidade_id);
    const liberar = aguardaLiberacaoComercial(o.status_geral);
    const devolvida = o.status_geral === 'Devolvida Comercial';
    const entregar = o.status_geral === 'Faturado e Disponivel para Entrega';
    // 08/12/2026 (PLANO_CRM_LAYOUT, decisão do usuário): à vista fica o próximo passo do Comercial (e "Responder perguntas" na devolvida); sem passo pendente, as Notas. O resto vai no menu ⋯.
    const semPasso = !liberar && !devolvida && !entregar;
    const notas = () => setOplAcomp(o);
    const comprar = () => {
      setModalCompras({ id: o.crm_oportunidade_id || null,
        titulo: `OP ${o.opl} — ${o.cliente_nome || o.modelo || ''}`,
        orgao: null, _oplText: o.opl, _oplId: o.id, _opsDoVendido: [String(o.id)],
        _oplDescricao: `${o.opl} — ${o.cliente_nome || o.modelo || ''}`.replace(/ — $/, '') });
    };
    const dev = devolucoesOpl[o.id];
    return {
      atrasada,
      status: <Selo familia={FAMILIA_STATUS_OPL[o.status_geral] || 'neutro'} ponto={false}>{o.status_geral||'—'}</Selo>,
      devolucao: devolvida ? {
        quem: [dev?.setor || 'Setor não registrado', dev?.usuario_nome, dev?.data_hora && new Date(dev.data_hora).toLocaleDateString('pt-BR')].filter(Boolean).join(' · '),
        motivo: String(o.obs_devolucao || '').trim(),
      } : null,
      tipo: <>
        <div className={'acn-crm-opl-fluxo' + (o.fluxo_entrega ? '' : ' sem')}><Icone path={mdiTrafficLight} size={13} />{fluxoLabel(o.fluxo_entrega)}</div>
        <div className="acn-ajuda">{o.tipo_projeto || '—'}</div>
        <VeiculoOuEnvio o={o} />
        {!semDado(o.cnpj_faturamento) && <div className="acn-crm-opl-cnpj"><Icone path={mdiDomain} size={13} />{o.cnpj_faturamento}</div>}
      </>,
      onde: <>
        <OndeEstaCelula op={o} desde={desdeOpls[o.id] || null} pendencias={pendenciasOpls[o.id] || []} pendenciasNaoLidas={pendNaoLidasOpls} />
        <SeloDaEstrutura sinal={sinaisEstrutura.get(String(o.id))} />
        {o.almox_motivo_espera && ETAPAS_DO_ALMOX.includes(String(o.status_geral)) && (
          <div><Selo familia={o.almox_motivo_espera === 'comercial' ? 'erro' : 'atencao'} ponto={false}>Espera: {textoDoMotivo(o.almox_motivo_espera, o.almox_motivo_obs)}</Selo></div>
        )}
      </>,
      prazo: <>
        {o.data_prevista_entrega ? new Date(o.data_prevista_entrega+'T12:00').toLocaleDateString('pt-BR') : '—'}
        {atrasada && <span className="acn-crm-opl-atrasada">atrasada</span>}
        <div><SeloPrometida op={o} /></div>
        {textoDoCarroDaOp(o) && <div className="acn-ajuda">{textoDoCarroDaOp(o)}</div>}
      </>,
      card: crmCard
        ? <Botao pequeno icone={mdiLinkVariant} title={crmCard.titulo || undefined} onClick={() => abrirCard(crmCard)}>{crmCard.titulo?.slice(0,20)||'CRM'}</Botao>
        : <span className="acn-fraco">—</span>,
      acoes: <>
        {/* Botão de liberação para Fiscal — aparece somente quando a OP aguarda a liberação comercial */}
        {liberar && <Botao pequeno variante="primario" icone={mdiSendOutline} onClick={() => liberarFiscalCrm(o)}>Liberar Fiscal</Botao>}
        {devolvida && (() => {
          const d = destinoDe(o);
          return (
            <Botao pequeno variante="primario" icone={mdiUndoVariant} onClick={() => reenviarDevolvida(o)} title={`Corrija o que foi apontado e reenvie para ${d.para}`}>
              Reenviar ao {d.setor === 'Fiscal' ? 'Fiscal' : d.setor === 'Telecom' ? 'Telecom' : 'PCP'}
            </Botao>
          );
        })()}
        {entregar && <Botao pequeno variante="primario" icone={mdiCheckCircleOutline} onClick={() => { setModalEntregaLote([o]); setNomeRecebeuLote(''); }}>Confirmar entrega</Botao>}
        {/* 03/12/2026: botão claro para a OP devolvida ao Comercial responder as perguntas sobre o carro; cheio quando a devolução cita as perguntas */}
        {devolvida && (
          <Botao pequeno icone={mdiCar} variante={/pergunta/i.test(String(o.obs_devolucao || '')) ? 'primario' : undefined}
            title="Responder as perguntas sobre o carro, de acordo com os itens vendidos" onClick={() => abrirPerguntasDaOpl(String(o.id))}>
            Responder perguntas
          </Botao>
        )}
        {semPasso && <Botao pequeno icone={mdiCommentTextOutline} title="Acompanhamentos / Notas" onClick={notas}>Notas</Botao>}
      </>,
      extras: <>
        {o.fat_antecipado_em && !liberar && o.status_geral !== 'Aguarda Emissao NF' && !entregar && (
          <Selo familia="atencao" ponto={false} title={`Faturamento antecipado liberado por ${o.fat_antecipado_por || '—'}: ${o.fat_antecipado_motivo || ''}`}>
            Faturamento antecipado{o.data_emissao_nf ? ' · nota emitida' : ' · aguarda nota'}
          </Selo>
        )}
        <OplAnexosWidget opl={o} setor="Comercial/CRM" currentUser={currentUser} compact={true} />
      </>,
      menu: (
        <MenuAcoes rotulo="Mais ações desta OP" itens={[
          { rotulo: 'Editar a OP', icone: mdiPencilOutline, titulo: 'Editar todos os dados desta OP', onClick: () => abrirEdicaoOpl(o) },
          { rotulo: 'Notas', icone: mdiCommentTextOutline, titulo: 'Acompanhamentos / Notas', onClick: notas, oculto: semPasso },
          { rotulo: 'Solicitar compra', icone: mdiPackageVariantClosed, onClick: comprar },
          { rotulo: 'Faturar antes', icone: mdiSendOutline, titulo: 'Libera o Fiscal para faturar antes de terminar a adaptação (pede justificativa)', onClick: () => faturarAntes([o]), oculto: !podeFaturarAntes(o) },
        ]} />
      ),
    };
  };
  const partesDoLote = (base: string, irmaos: Opl[]) => {
    // fluxo misto (M2): a unidade de envio não tem chassi nem placa, então não entra na conta do que falta
    const irmaosComVeiculo = loteTemEnvioEProducao(irmaos) ? irmaos.filter((o) => !ehUnidadeDeEnvio(o)) : irmaos;
    const qtdSemChassi = irmaosComVeiculo.filter((o) => semDado(o.chassi)).length;
    const qtdSemPlaca  = irmaosComVeiculo.filter((o) => semDado(o.placa)).length;
    const qtdSemModelo = irmaosComVeiculo.filter((o) => semDado(o.modelo)).length;
    const maisParada = irmaos.map((o) => desdeOpls[o.id]).filter(Boolean)
      .sort((a, b) => new Date(a!.data).getTime() - new Date(b!.data).getTime())[0];
    const r = resumoDoLote(irmaos as unknown as OpDaFila[], hojeDaFila);
    const devolvidas = irmaos.filter((o) => o.status_geral === 'Devolvida Comercial');
    return {
      selos: <><Selo familia="marca" ponto={false}>LOTE — {irmaos.length} unidades</Selo><SeloFluxosDoLote unidades={irmaos} /></>,
      faltas: (qtdSemModelo + qtdSemChassi + qtdSemPlaca) > 0 ? (
        <div className="acn-crm-opl-faltas-col">
          {qtdSemModelo > 0 && <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={12} />{qtdSemModelo} sem modelo</span>}
          {qtdSemChassi > 0 && <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={12} />{qtdSemChassi} sem chassi</span>}
          {qtdSemPlaca  > 0 && <span className="acn-txt-erro"><Icone path={mdiAlertOutline} size={12} />{qtdSemPlaca} sem placa</span>}
        </div>
      ) : <span className="acn-txt-ok">✓ dados completos</span>,
      resumo: <>
        <SeloDaEstruturaDoLote sinais={irmaos.map((o) => sinaisEstrutura.get(String(o.id)))} />
        {irmaos.some((o) => emRisco(o, hojeDaFila)) && <Selo familia="erro" ponto={false}>{irmaos.filter((o) => emRisco(o, hojeDaFila)).length} com prazo em risco</Selo>}
        <span data-teste="resumo-do-lote" className="acn-crm-lote-resumo">
          {FILA.filter(x => r.contagem[x.id] > 0).map(x => <Selo key={x.id} familia={x.id === 'devolvidas' || x.id === 'prometida' || x.id === 'almox' ? 'erro' : 'atencao'} ponto={false}>{x.rotulo}: {r.contagem[x.id]}</Selo>)}
          {r.menorPrazo && <span className="acn-ajuda" title="A data prometida ao cliente; sem ela, a previsão de entrega">menor prazo {dataBr(r.menorPrazo)}</span>}
        </span>
        {maisParada && (
          <div className="acn-crm-opl-parada" title="A unidade deste lote que está há mais tempo na etapa em que se encontra">
            <Icone path={mdiClockOutline} size={13} /> a mais parada: {maisParada.fonte === 'marco' ? '≈ ' : ''}{textoDias(diasDesde(maisParada.data))}
          </div>
        )}
      </>,
      acoes: <>
        {devolvidas.length > 0 && (
          <Botao pequeno variante="primario" icone={mdiUndoVariant} title="Reenvia as devolvidas deste lote, com uma confirmação e um aviso só" onClick={() => reenviarDevolvidasDoLote(devolvidas)}>
            {devolvidas.length === 1 ? 'Reenviar a devolvida' : `Reenviar as ${devolvidas.length} devolvidas`}
          </Botao>
        )}
        {irmaos.some((o) => LIBERAVEIS_FISCAL.includes(o.status_geral)) && (
          <Botao pequeno variante="primario" icone={mdiSendOutline} disabled={aplicandoLoteOpls} title="Libera para o Fiscal as unidades do lote que aguardam a liberação comercial"
            onClick={()=>liberarFiscalEmLote(new Set(irmaos.map((o) => o.id)))}>
            Fiscal
          </Botao>
        )}
      </>,
      menu: (
        <MenuAcoes rotulo="Mais ações deste lote" itens={[
          { rotulo: 'Chassi, placa e CNPJ do lote', icone: mdiCar, titulo: 'Lançar chassi/placa/CNPJ de todas as unidades de uma vez', onClick: () => abrirModalLote(irmaos) },
          { rotulo: 'Resumo do lote', icone: mdiClipboardTextOutline, titulo: 'Resumo do lote como uma coisa só: etapas, valores e itens vendidos', onClick: () => setResumoLoteBase(base) },
          { rotulo: 'Solicitar compra para o lote', icone: mdiPackageVariantClosed, titulo: 'Um pedido de compra para o lote inteiro', onClick: () => pedirCompraDoLote(base, irmaos) },
          { rotulo: 'Faturar antes', icone: mdiSendOutline, titulo: 'Libera o Fiscal para faturar o lote antes de terminar a adaptação (pede justificativa)', onClick: () => faturarAntes(irmaos), oculto: !irmaos.some(podeFaturarAntes) },
        ]} />
      ),
    };
  };

  // ── a Lista: a OP (ou o lote) ao lado; a unidade aberta de dentro do lote aparece logo abaixo dele
  const chaveDaLinha = (l: LinhaDaOp) => l.tipo === 'lote' ? chaveDoLote(l.base) : chaveDaOp(l.row.id);
  const opsDaLinha = (l: LinhaDaOp) => l.tipo === 'lote' ? l.irmaos : [l.row];
  const itensDaLista: LinhaDaOp[] = linhasDasOps.flatMap((l): LinhaDaOp[] => {
    if (l.tipo === 'single') return [l];
    const aberta = l.irmaos.find(o => chaveDaOp(o.id) === escolhidaOps);
    return aberta ? [l, { tipo: 'single', row: aberta, unidadeDe: l.base }] : [l];
  });
  const escolhidaSaiu = escolhidaOps !== null && !oplsEmAberto.some(o => chaveDaOp(o.id) === escolhidaOps || chaveDoLote(baseOplDe(o.opl)) === escolhidaOps);
  const emGrupos = oplsOrdem === 'urgencia' && !filaOpls;
  const linhaDaLista = (l: LinhaDaOp) => {
    const lista = opsDaLinha(l), o = lista[0], prazo = l.tipo === 'lote' ? menorPrazo(lista) : o.data_prevista_entrega;
    const passo = passoDasOps(lista as unknown as OpDaFila[], hojeDaFila), nova = lista.some(x => oplsNaoLidas.has(String(x.id)));
    return (
      <ItemVn codigo={l.tipo === 'lote' ? `${l.base} · lote de ${lista.length}` : l.unidadeDe ? <span className="acn-pcp-unidade">{o.opl}</span> : o.opl} titulo={o.cliente_nome || '—'}
        selo={<SeloDoPrazoVn prazo={prazo} hoje={hojeDaFila} />}
        sub={[l.tipo === 'lote' ? null : o.modelo || o.tipo_projeto, l.tipo === 'lote' && new Set(lista.map(x => x.status_geral)).size > 1 ? 'em etapas diferentes' : o.status_geral, o.responsavel_comercial].filter(Boolean).join(' · ')}
        extra={(nova || (passo && !emGrupos)) && <span className="acn-pcp-avisos">{passo && !emGrupos && <em data-tom="atencao">{passo}</em>}{nova && <em>Alterada desde que você viu</em>}</span>} />
    );
  };
  const detalheDaLista = (l: LinhaDaOp) => {
    // vale sempre a última leitura; a que saiu das OPs em aberto fica à vista, sem botões
    const agora = opsDaLinha(l).map(x => oplsEmAberto.find(o => String(o.id) === String(x.id)));
    const ativas = agora.filter((o): o is Opl => !!o);
    if (l.tipo === 'lote') {
      const irmaos = ativas.length ? ativas : l.irmaos, p = partesDoLote(l.base, irmaos);
      return <DetalheDoLoteDoCrm base={l.base} irmaos={irmaos} hoje={hojeDaFila} menorPrazo={menorPrazo(irmaos)} ativo={ativas.length > 0} relendo={oplsLoading} currentUser={currentUser}
        selos={p.selos} faltas={p.faltas} resumo={p.resumo} acoes={p.acoes} menu={p.menu} onUnidade={(o) => { if (linhasDasOps.some(x => x.tipo === 'lote' && x.irmaos.some(u => String(u.id) === String(o.id)))) setEscolhidaOps(chaveDaOp(o.id)); else void abrirOpInteira(o); }} />;
    }
    const o = ativas[0] || l.row, p = partesDaOp(o), loteDela = linhasDasOps.find(x => x.tipo === 'lote' && x.irmaos.some(u => String(u.id) === String(o.id)));
    return <DetalheDaOpDoCrm o={o} hoje={hojeDaFila} ativa={ativas.length > 0} relendo={oplsLoading} status={p.status} devolucao={p.devolucao} onde={p.onde} carro={p.tipo} prazo={p.prazo} card={p.card}
      acoes={p.acoes} menu={p.menu} extras={p.extras} onAbrir={() => { void abrirOpInteira(o); }} aoVoltarAoLote={loteDela ? () => setEscolhidaOps(chaveDaLinha(loteDela)) : undefined} />;
  };

  const excluidas = oplsExcluidas.filter((o) => (oplsFiltro === 'crm' ? !!o.crm_oportunidade_id : oplsFiltro === 'sem_crm' ? !o.crm_oportunidade_id : true)
    && (!filtResp || o.responsavel_comercial === filtResp) && combinaBusca([o.opl, o.cliente_nome, o.modelo], busca));
  const quadroDasExcluidas = <QuadroOpsExcluidas lista={excluidas} erro={erroExcluidas} onTentarDeNovo={fetchOplsEmAberto} />;
  const vazia = quemOpls === 'minhas'
    ? <div className="acn-empty acn-crm-vazio">Nenhuma OP nas suas vendas com estes filtros. <Botao pequeno onClick={() => setDeQuemOpls('todas')}>Ver de todos</Botao></div>
    : <div className="acn-empty acn-crm-vazio">{filaOpls ? 'Nenhuma OP nesta fila.' : 'Nenhuma OP em aberto.'}</div>;
  const carregandoOps = <div className="acn-empty acn-crm-vazio">Carregando...</div>;
  const semOpTela = (
        <div data-teste="fila-sem-op">
          {semOpDaFila === null ? (erroCardsComOp || erroCarga
              ? <Faixa tom="erro" acao={<Botao pequeno onClick={() => { setErroCardsComOp(''); load(true); }}>Tentar de novo</Botao>}>Não foi possível conferir quais vendas ganhas têm OP. Isso não quer dizer que todas tenham.</Faixa>
              : <div className="acn-empty acn-crm-vazio">Conferindo as vendas ganhas...</div>)
            : semOpDaFila.length === 0 ? <div className="acn-empty acn-crm-vazio">Nenhuma venda ganha sem OP.</div>
            : (
              <div className="acn-crm-rolax">
                <table className="acn-tabela acn-densa">
                  <thead><tr>{['Venda', 'PV', 'Responsável', 'Ações'].map(h => <th key={h} className="esq">{h}</th>)}</tr></thead>
                  <tbody>
                    {semOpDaFila.map(c => (
                      <tr key={c.id}>
                        <td>{c.titulo || c.orgao || '—'}</td>
                        <td className="acn-lic-nowrap">{c.numero_pv || '—'}</td>
                        <td>{c.responsavel_nome || '—'}</td>
                        <td className="acn-lic-nowrap">
                          <div className="acn-crm-opl-acoes">
                            <Botao pequeno variante="primario" onClick={() => lancarOpDoCard(c)}>Lançar OP</Botao>
                            <Botao pequeno onClick={() => abrirCard(c)}>Abrir o card</Botao>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
  );
  const naLista = visaoOps === 'lista' && filaOpls !== 'semop';
  return {
    naLista,
    visoes: <VisaoVn ativo={visaoOps} onChange={setVisaoOps} rotulo="Forma de ver as OPs"
      itens={[...VISOES_DAS_OPS.map(v => ({ id: v.id as string, rotulo: v.rotulo })), ...(excluidas.length || erroExcluidas || visaoOps === 'excluidas' ? [{ id: 'excluidas', rotulo: 'Excluídas', contagem: excluidas.length || undefined }] : [])]} />,
    filtros: (
      <div className="acn-crm-opl-filtros">
        <select className="acn-input" value={filtStatusOpl} onChange={e => setFiltStatusOpl(e.target.value)} aria-label="Status da OP">
          <option value="">Todos os status</option>
          {statusOplDisponiveis.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="acn-input" value={oplsFiltro} onChange={e => setOplsFiltro(e.target.value)} aria-label="Vínculo com o CRM">
          <option value="todos">Com e sem card</option>
          <option value="crm">Vinculadas ao CRM</option>
          <option value="sem_crm">Sem vínculo CRM</option>
        </select>
        <select className="acn-input" value={oplsOrdem} onChange={e => setOplsOrdem(e.target.value)} aria-label="Ordem"
          title="Parada há mais tempo: a OP que entrou na etapa de hoje há mais dias vem primeiro; o lote fica junto, na posição da unidade mais parada">
          <option value="urgencia">Ordem: urgência</option>
          <option value="entrada">Ordem: entrada (mais recentes)</option>
          <option value="parada">Ordem: parada há mais tempo</option>
        </select>
        <Botao icone={mdiRefresh} onClick={fetchOplsEmAberto} title="Atualizar a lista" aria-label="Atualizar a lista" />
      </div>
    ),
    fila: visaoOps !== 'excluidas' && (
      <div className="acn-crm-opl-fila" data-teste="fila-opls">
        {/* Onda 5: o que pede ação (o número de cada chip é o número de linhas que ele mostra) */}
        <Chips rotulo="O que pede ação" ativo={filaOpls} onChange={id => setFilaOpls(filaOpls === id ? '' : id)}
          itens={[{ id: '', rotulo: 'Tudo', contagem: baseDaFila.length }, ...FILA.map(x => ({ id: x.id, rotulo: x.rotulo, contagem: contagemDaFila[x.id] })), { id: 'semop', rotulo: 'Sem OP', contagem: semOpDaFila?.length }]} />
        <Chips rotulo="De quem" ativo={quemOpls} onChange={id => setDeQuemOpls(id)} itens={[{ id: 'minhas', rotulo: 'Minhas vendas' }, { id: 'todas', rotulo: 'De todos' }]} />
        <span className="acn-ajuda acn-crm-opl-conta">
          {filaOpls === 'semop' ? `${semOpDaFila?.length ?? '?'} venda(s) sem OP` : `${oplsFiltradas.length} OP${oplsFiltradas.length !== 1 ? 's' : ''}`}
        </span>
      </div>
    ),
    faixas: <>
      {/* R3 (13/10/2026): o contador no topo da lista — as devolvidas ao Comercial ficam à vista, com atalho para filtrar só elas */}
      {(() => {
        const nDev = contagemDaFila.devolvidas;
        if (!nDev) return null;
        return (
          <Faixa tom="atencao" icone={mdiUndoVariant}
            acao={filaOpls === 'devolvidas'
              ? <Botao pequeno onClick={() => filtrarFila('')}>Ver todas</Botao>
              : <Botao pequeno onClick={() => filtrarFila('devolvidas')}>Ver só as devolvidas</Botao>}>
            <b>{nDev} OP{nDev !== 1 ? 's' : ''} devolvida{nDev !== 1 ? 's' : ''} ao Comercial</b> — corrija o que foi apontado e reenvie.
          </Faixa>
        );
      })()}
      {erroOpls && <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOplsEmAberto}>Tentar de novo</Botao>}>Não foi possível ler as OPs em aberto ({erroOpls}). Isso não quer dizer que não haja OP{oplsEmAberto.length ? '; a lista abaixo é a da última leitura que deu certo' : ''}.</Faixa>}
      {erroExcluidas && visaoOps === 'lista' && <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOplsEmAberto}>Tentar de novo</Botao>}>Não foi possível ler as OPs excluídas ({erroExcluidas}).</Faixa>}
      {erroSinais && <Faixa tom="erro">Não foi possível conferir a estrutura do carro ({erroSinais}). Sem o aviso nas linhas isso não quer dizer que esteja tudo certo.</Faixa>}
      {pendNaoLidasOpls.length > 0 && !erroOpls && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={fetchOplsEmAberto}>Tentar de novo</Botao>}>
          {frasePendenciasNaoLidas(pendNaoLidasOpls)} Enquanto isso o "Onde está" de cada OP não mostra as pendências dela.
        </Faixa>
      )}
    </>,
    corpo: visaoOps === 'excluidas' ? (excluidas.length || erroExcluidas ? quadroDasExcluidas : <div className="acn-empty acn-crm-vazio">{excluidasLidas ? 'Nenhuma OP excluída com estes filtros.' : erroOpls ? 'Não foi possível ler as OPs excluídas: veja o aviso no alto.' : 'Carregando...'}</div>)
      : filaOpls === 'semop' ? (oplsLoading ? carregandoOps : semOpTela)
      : naLista ? (
        <ListaDetalhe<LinhaDaOp> itens={oplsLoading ? [] : itensDaLista} chave={chaveDaLinha} escolhido={escolhidaOps} onEscolher={setEscolhidaOps} rotulo="lista de OPs" linha={linhaDaLista} detalhe={detalheDaLista}
          grupos={emGrupos ? GRUPOS_DAS_OPS : undefined} grupoDe={emGrupos ? (l) => l.tipo === 'single' && l.unidadeDe ? grupoDasOps((porBase.get(l.unidadeDe) || [l.row]) as unknown as OpDaFila[], hojeDaFila) : grupoDasOps(opsDaLinha(l) as unknown as OpDaFila[], hojeDaFila) : undefined}
          avisoFora={oplsLoading || erroOpls || escolhidaSaiu ? null : undefined /* a que saiu das OPs em aberto já traz o aviso no detalhe */}
          aviso={oplsLoading ? carregandoOps : oplsFiltradas.length ? undefined : erroOpls ? <div className="acn-empty acn-crm-vazio">Não foi possível ler: veja o aviso no alto.</div> : vazia}
          semEscolha={oplsFiltradas.length ? 'Escolha uma OP para ver onde ela está e o próximo passo.' : ' '} />
      ) : (
        <div className="acn-crm-opls">
          {oplsLoading ? carregandoOps : oplsFiltradas.length === 0 ? (erroOpls ? null : vazia) : (
        <div className="acn-crm-rolax">
          <table className="acn-tabela acn-densa">
            <thead>
              <tr>
                <th></th>
                {['OP','Cliente','Tipo/Veículo','Empresa','Status','Onde está / desde','Entrada','Prazo','Responsável','CRM','Ações'].map(h => (
                  <th key={h} className="esq">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(() => {
                // A linha só mostra. Editar abre o modal com todos os campos
                // da OP (ver ModalOplComercial em OplEdicao.tsx) — antes a
                // própria linha virava formulário e abria uma faixa extra
                // embaixo, onde só cabia parte dos dados (24/09/2026).
                const renderLinhaOpl = (o: Opl) => {
                  const p = partesDaOp(o);
                  const oplNaoLida = oplsNaoLidas.has(String(o.id));
                  const linha = (
                    <tr key={o.id} className={'acn-crm-opl-linha' + (oplNaoLida ? ' nao-lida' : '')}
                      title={oplNaoLida ? 'Esta OP tem alteração(ões) que você ainda não visualizou' : undefined}>
                      <td className="centro">
                        <input type="checkbox" className="acn-crm-opl-check" checked={oplsSelecionadas.has(o.id)} onChange={()=>toggleOplSelecionada(o.id)} />
                      </td>
                      <td className="acn-forte acn-lic-nowrap">
                        <LinkOpl opl={o} currentUser={currentUser} />
                      </td>
                      <td className="acn-crm-opl-cli">
                        {o.cliente_nome||'—'}
                      </td>
                      <td className="acn-crm-opl-tipo">
                        {p.tipo}
                      </td>
                      <td className="acn-lic-nowrap">
                        <Selo familia={o.faturamento_empresa==='Detech' ? 'atencao' : 'marca'} ponto={false}>
                          {o.faturamento_empresa||'ACN'}
                        </Selo>
                      </td>
                      <td className="acn-lic-nowrap">
                        {p.status}
                        {p.devolucao && (
                          <div title={p.devolucao.motivo || undefined} className="acn-crm-opl-dev">
                            ↩ {p.devolucao.quem}
                            {p.devolucao.motivo && <div className="acn-crm-opl-dev-obs">{p.devolucao.motivo}</div>}
                          </div>
                        )}
                      </td>
                      <td className="acn-crm-opl-onde">
                        {p.onde}
                      </td>
                      <td className="acn-fraco acn-lic-nowrap">
                        {o.data_entrada ? new Date(o.data_entrada+'T12:00').toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className={'acn-lic-nowrap ' + (p.atrasada ? 'acn-txt-erro' : 'acn-fraco')}>
                        {p.prazo}
                      </td>
                      <td className="acn-crm-opl-resp">
                        {o.responsavel_comercial||'—'}
                      </td>
                      <td>
                        {p.card}
                      </td>
                      {/* 08/12/2026 (PLANO_CRM_LAYOUT, decisão do usuário): com até 7 botões por linha cabiam de 2 a 4 OPs na tela. À vista fica o próximo passo do Comercial
                          (e "Responder perguntas" na devolvida); sem passo pendente, as Notas. O resto vai no menu ⋯. */}
                      <td className="acn-lic-nowrap">
                        <div className="acn-crm-opl-acoes">{p.acoes}{p.extras}{p.menu}</div>
                      </td>
                    </tr>
                  );
                  return linha;
                };

                return linhasDasOps.map((item) => {
                  if (item.tipo === 'single') return renderLinhaOpl(item.row);
                  const { base, irmaos } = item;
                  const expandido = !!lotesExpandidosOpls[base];
                  const rep = irmaos[0], l = partesDoLote(base, irmaos);
                  const todasLoteSelecionadas = irmaos.every((o) => oplsSelecionadas.has(o.id));
                  return (
                    <React.Fragment key={base}>
                      <tr className="acn-crm-opl-lote">
                        <td className="centro">
                          <input type="checkbox" className="acn-crm-opl-check" checked={todasLoteSelecionadas} title="Selecionar todas as unidades deste lote"
                            onChange={()=>setOplsSelecionadas(prev => {
                              const novo = new Set(prev);
                              irmaos.forEach((o) => { if (todasLoteSelecionadas) novo.delete(o.id); else novo.add(o.id); });
                              return novo;
                            })} />
                        </td>
                        {/* 08/12/2026: esta célula não quebrava linha e o selo do fluxo misto esticava a coluna "OP" para ~600 px, empurrando o resto para fora da tela */}
                        <td>
                          <div className="acn-crm-opl-lote-cel">
                            <LinkLote base={base} currentUser={currentUser} className="acn-crm-opl-lote-base" tag="span" tamanho={13} />
                            <div>
                              {l.selos}
                            </div>
                          </div>
                        </td>
                        <td>{rep.cliente_nome||'—'}</td>
                        <td className="acn-crm-opl-faltas">
                          {l.faltas}
                        </td>
                        <td>
                          <Selo familia={rep.faturamento_empresa==='Detech' ? 'atencao' : 'marca'} ponto={false}>
                            {rep.faturamento_empresa||'ACN'}
                          </Selo>
                        </td>
                        <td colSpan={5} className="acn-ajuda">
                          Ver unidades para detalhes individuais
                          {l.resumo}
                        </td>
                        {/* a linha do lote usa colSpan, que a marcação automática da coluna "Ações" pula: sem a classe, os botões dela ficavam fora da vista */}
                        <td className="acn-col-fixa">
                          <div className="acn-crm-opl-acoes">
                            <Botao pequeno variante="discreto" icone={expandido ? mdiChevronUp : mdiChevronDown} onClick={()=>setLotesExpandidosOpls(s=>({...s,[base]:!expandido}))}>
                              {expandido ? 'Ocultar' : `Ver ${irmaos.length}`}
                            </Botao>
                            {l.acoes}{l.menu}
                          </div>
                        </td>
                      </tr>
                      {expandido && irmaos.map((o) => renderLinhaOpl(o))}
                    </React.Fragment>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
          )}
          {quadroDasExcluidas}
        </div>
      ),
    barraDeMarcadas: <>
      {/* ── Barra de ação em lote — seleção livre por checkbox, não precisa ser do mesmo lote/base ── */}
      {oplsSelecionadas.size > 0 && !liberandoAoFiscal && (
        <div className="acn-crm-lote-barra">
          <strong>{oplsSelecionadas.size} selecionada{oplsSelecionadas.size!==1?'s':''}</strong>
          <Botao pequeno variante="primario" icone={mdiSendOutline} disabled={aplicandoLoteOpls} onClick={() => liberarFiscalEmLote()}>
            {aplicandoLoteOpls ? 'Aplicando...' : 'Liberar Fiscal em Lote'}
          </Botao>
          <Botao pequeno variante="primario" icone={mdiCheckCircleOutline}
            onClick={() => {
              const alvos = oplsEmAberto.filter((o) => oplsSelecionadas.has(o.id) && o.status_geral === 'Faturado e Disponivel para Entrega');
              if (alvos.length === 0) { alert('Nenhuma das OPs selecionadas está "Faturado e Disponível para Entrega".'); return; }
              setModalEntregaLote(alvos); setNomeRecebeuLote('');
            }}>
            Confirmar Entrega em Lote
          </Botao>
          {podeEditarOplCompleta(currentUser) && (
            <Botao pequeno icone={mdiPencilOutline} onClick={abrirEditarLoteOpls}
              title="Alterar um campo em todas as OPs marcadas (Admin/Gerente)">
              Editar selecionadas
            </Botao>
          )}
          <Botao pequeno variante="discreto" icone={mdiSelectionOff} onClick={()=>setOplsSelecionadas(new Set())}>
            Limpar seleção
          </Botao>
        </div>
      )}
    </>,
    janelas: <>
      {resumoLoteBase && (() => {
        const irmaosDoLote = (resumoLoteCompleto && resumoLoteCompleto.length) ? resumoLoteCompleto : oplsEmAberto.filter((o) => baseOplDe(o.opl) === resumoLoteBase);
        if (irmaosDoLote.length === 0) return null;
        const maisParadaLote = irmaosDoLote.map((o) => desdeOpls[o.id]).filter(Boolean).sort((a, b) => new Date(a!.data).getTime() - new Date(b!.data).getTime())[0];
        return (
          <ResumoLoteOpl currentUser={currentUser} base={resumoLoteBase} irmaos={irmaosDoLote} desde={maisParadaLote ? textoDias(diasDesde(maisParadaLote.data)) : ''}
            onClose={() => setResumoLoteBase(null)}
            onCompra={() => { setResumoLoteBase(null); pedirCompraDoLote(resumoLoteBase, irmaosDoLote); }}
            onLiberarFiscal={async () => { await liberarFiscalEmLote(new Set(irmaosDoLote.map((o) => o.id))); setResumoLoteBase(null); }}
            onAbrirUnidade={(o: Opl) => { setResumoLoteBase(null); setOplDoCardAberta(o); }} />
        );
      })()}
      {editarLoteOpls && (
        <ModalEditarOplLote ops={editarLoteOpls} currentUser={currentUser} onClose={()=>setEditarLoteOpls(null)}
          onSalvo={()=>{ setEditarLoteOpls(null); setOplsSelecionadas(new Set()); fetchOplsEmAberto(); }} />
      )}

      {/* ── Modal Confirmar Entrega (individual e em lote — mesmo nome de quem recebeu para todas) ── */}
      {liberandoAoFiscal && (
        <LiberarFiscalModal ids={liberandoAoFiscal} currentUser={currentUser} reenvio={reenvioAoFiscal}
          onClose={() => setLiberandoAoFiscal(null)}
          onLiberadas={() => { setOplsSelecionadas(new Set()); fetchOplsEmAberto(); contarVendasEsperando(); }} />
      )}
      {modalEntregaLote && (
        <JanelaVn nome="Confirmar Entrega" tamanho="pequena" className="acn-jop-form acn-crm-entrega" classeFundo="acn-crm-fundo-vn acn-crm-ov-entrega" onFechar={aplicandoLoteOpls ? undefined : () => { setModalEntregaLote(null); setNomeRecebeuLote(''); }}
          titulo={<>Confirmar Entrega{modalEntregaLote.length>1?` — ${modalEntregaLote.length} unidades`:` — ${modalEntregaLote[0]?.opl}`}</>}
          rodape={<>
              <Botao variante="primario" disabled={aplicandoLoteOpls} onClick={confirmarEntregaLote}>
                {aplicandoLoteOpls ? 'Aplicando...' : 'Confirmar'}
              </Botao>
              <Botao disabled={aplicandoLoteOpls} onClick={()=>{setModalEntregaLote(null);setNomeRecebeuLote('');}}>Cancelar</Botao>
          </>}>
              <div className="acn-ajuda">
                {modalEntregaLote.length > 1
                  ? 'O nome informado será registrado como quem recebeu em todas as unidades selecionadas.'
                  : `Cliente: ${modalEntregaLote[0]?.cliente_nome || '—'}`}
              </div>
              <div>
                <label className="acn-label">Nome de quem recebeu *</label>
                <input className="acn-input" autoFocus
                  placeholder="Nome do receptor" value={nomeRecebeuLote} onChange={e=>setNomeRecebeuLote(e.target.value)}
                  onKeyDown={e=>e.key==='Enter' && confirmarEntregaLote()} />
              </div>
        </JanelaVn>
      )}
    </>,
  };
}
