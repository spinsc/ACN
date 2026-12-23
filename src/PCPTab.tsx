import { bancoPcp as supabase, bancoDemandas } from './banco';
import { barradaPorPausa } from './PausaDaOp';
import { intervaloVisivel } from './IntervaloVisivel';
import ResumoLoteOpl, { lotePedidoIgual } from './ResumoLoteOpl';
import React, { useState, useEffect, useRef } from 'react';
import { OplMovimentadas, DemandaFooter, OplDetalheModal, LinkOpl, BuscaOplInput, filtrarOpls, VeiculoOuEnvio } from './AcnTabShared';
import { LinkLote } from './OpLote';
import { SeloFluxosDoLote } from './FluxoMistoTela';
import { soEnvio, fluxoLabel, fluxoEfetivo, STATUS_EMBALAGEM, SERRALHERIA_SANADO } from './FluxoEntrega';
import { nomeDeQuemSepara, statusComQuemSepara, setoresDaSeparacao, SETOR_ALMOXARIFADO } from './SeparacaoEnvio';
import { lerSinaisDeEstoque } from './SinalDeEstoqueDados';
import { resumoDoSinalDeEstoque, type FaltaNoEstoque } from './SinalDeEstoque';
import { opsParaConferir, semPedido, unidadesSemPedido, fraseDoLote, TEXTO_DO_SELO, TITULO_DO_SELO } from './TerceiroSemPedido';   // 5.5 (23/12/2026)
import { lerOpsComServicoPedido } from './TerceiroSemPedidoDados';
import { lerAguardandoDasOps } from './PedidoDaFaltaDaOpDados';
import { textoDoAguardando, type Aguardando } from './PedidoDaFaltaDaOp';
import { vaiDiretoAoTelecom } from './RadioSemVeiculo';
import { indicePendencias, ChecklistPendencias, travaConclusaoProducao, liberaveisPeloPcp, frasePendenciasNaoLidas } from './OpPendencias';
import { PinturaCampos } from './PinturaSerralheria';
import {   // Onda 1 do PCP (15/12/2026): a fila por prazo, o tempo no PCP, o carro na linha e os filtros
  FILTROS_DO_PCP, ORDENS_DO_PCP, ehFiltroDoPcp, ehOrdemDoPcp, passaNoFiltroDoPcp, ordenarTriagem, prazoMaisApertado, maiorTempoNoPcp,
  horasNoPcp, textoNoPcp, tomNoPcp, textoDoCarro, carroJaDeviaTerChegado, type SinaisDoPcp,
  MOTIVOS_DE_ESPERA_DO_PCP, textoDoMotivoDoPcp, erroDoMotivoDoPcp, podeMarcarMotivo, textoDaBom, separarNovas,
} from './PcpFila';
import { bomGravadaBarra } from './FaltasDaBomDados';   // Onda 2 (2.2): a porteira da BOM também no liberar kiting
import { useSinaisDaEstrutura, SeloDaEstrutura, SeloDaEstruturaDoLote } from './SinaisDaEstruturaTela';   // Onda 3 (3.1, 16/12/2026)
import { esquecerSinaisDaEstrutura } from './SinaisDaEstruturaDados';
import { pontosDaOp, fraseDaConferencia } from './ConferenciaDaProducao';   // Onda 5 (5.1, 16/12/2026): a conferência à vista ao liberar
import { lerFatosDaConferencia } from './ConferenciaDaProducaoDados';
import { podePuxarDeVolta, erroDoMotivo, perguntaDoPedido } from './PuxarDeVolta';   // Onda 4 (4.1, 16/12/2026): o PCP puxa a OP de volta do Almoxarifado
import { puxarDeVolta, avisarSetorDaSeparacao } from './PuxarDeVoltaDados';
import { idsQueMudaram, atualizarGuardadas, montarFila, type Guardadas } from './FilaLeve';   // 15/12/2026 (Onda 1.4): só baixa as OPs que mudaram
import { situacaoDoPrazo } from './AlmoxFila';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { deveFocarABusca } from './AtalhoDaBusca';
import { resumoPorOp, seloDaDevolucao, frasePcpVe, type LinhaDeDevolucao, type ResumoDaDevolucao } from './Devolucao';   // Onda 2 do Almoxarifado, 15/12/2026
import { oQueVoltou, idadeDoRetorno, type CoisaQueVoltou } from './PcpVoltou';   // 4.4 (23/12/2026): "O que voltou"
import { logChange, useUnreadMap } from './AuditSystem';
import DemandaAvulsaPanel from './DemandaAvulsaPanel';
import { FabricacaoInternaEditor, gerarDemandasFabricacao, fabricacaoVazia, temFabricacao, sugerirFabricacao, itemVazio, SETORES_FABRICACAO } from './DemandaItens';
import { ModalDevolverOp } from './DevolverOp';
import { ModalDevolverLote } from './DevolverLoteTela';   // PCP 2.6: o lote volta ao Comercial de uma vez
import { separarProntasDoKiting, perguntaSoAsProntas } from './LoteDoPcp';
import ModalConfigurarOp, { ModalLiberacaoParcialSerralheria } from './ConfigurarOp';
import ModalSolicitarDesenvolvimento from './SolicitarDesenvolvimento';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { foiAvisado, obsAoAvisar, PENDENCIAS_DO_KIT } from './PendenciaSanadaPeloPcp';   // 14/12/2026
import { criarTrava, rodarUmaVez } from './AlmoxarifadoSeguro';   // Onda 0 do PCP (15/12/2026): a mesma trava de "uma ação por vez" do Almoxarifado
import { ETAPAS_DA_TRIAGEM, podeLiberarProducao, prontoParaEmbalagem as prontaParaEmbalagemDe, precisaDoPcp, desfechoDoKiting, fraseDaFalhaDeGravacao, fraseDoLoteQueParou } from './PcpSeguro';
import { gravarSeAindaEstiver, gravarHistoricoDaOp, type RespostaDaGravacao, type LinhaDoHistorico } from './PcpSeguroDados';
import { explicarErroDoBanco } from './ErroDoBanco';
import { MenuAcoes, Botao, Faixa, Selo, Chips, Abas, diaBR, hojeISO, type Familia } from './Interface';
import { useAbaNoEndereco } from './AbaNoEndereco';   // 1.8 (16/12/2026): a tela em abas
import { naoPassaPeloPcp, soDaLiberacaoParcial, numeroDaAba } from './PcpAbas';
import { TabelaAcompanhando } from './PcpAcompanhando';
import { contarLiberadasSemInicio, lerLiberadasSemInicio } from './PcpAcompanhandoDados';
import Icone from './Icone';
import { PreviaDoKitingTela } from './PreviaDoKitingTela';
import { lerPreviaDoKiting } from './PreviaDoKitingDados';
import { lerPedidosDeDesenvolvimento } from './PedidoDevDados';
import { resumoDoDesenvolvimento, type PedidoDaTriagem, type ItemDaTriagem } from './PedidoDevRegras';
import { lerAguardandoComercial, TabelaAguardandoComercial, type OpNoComercial } from './AguardandoComercial';
import { demandaAbertaDoItem, vaiSerPedidoSozinho, type Previa } from './PreviaDoKiting';
import {
  mdiClipboardTextOutline, mdiAlertCircleOutline, mdiInboxArrowDownOutline, mdiCogOutline, mdiCancel, mdiPackageVariantClosed, mdiWrenchOutline, mdiToolboxOutline, mdiTrayArrowUp, mdiEyeOutline, mdiPlus, mdiArrowULeftTop, mdiLinkVariant, mdiFactory, mdiChevronUp, mdiChevronDown, mdiCheckCircleOutline, mdiCheckboxMarkedOutline, mdiCheckboxBlankOutline, mdiClockOutline,
} from '@mdi/js';
import { reservarParaOp, textoPedidosDaReserva, textoFalhasDosPedidos } from './Estoque';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';
import type { Livre, GrupoDeLote } from './PcpTipos';
import type { VinculoValue } from './VinculoPicker';


// setores que recebem demanda avulsa (cada um tem o seu painel)
const SETORES = ['Chicotes','Serralheria','Laboratorio','Telecom','Compras','Almoxarifado','Engenharia'];
const semDado = (v: unknown) => !v || !String(v).trim();

// ─── A TELA EM ABAS (1.8 do PLANO_PCP, D14, 16/12/2026) ─────────────────────
// Antes: a triagem e cinco blocos de alerta empilhados na mesma página, com uma faixa no topo que rolava até cada um. Agora cada assunto é uma aba, e o número dela é o que
// pede ação do PCP. O que só se acompanha saiu da triagem para o filtro "Acompanhando". Dentro da aba nada nasce recolhido (quem abriu a aba quer ver).

// aparece no cabeçalho do bloco, que continua visível quando ele está recolhido
function PilulaAcao({ acao, textoAcao, textoAcomp }: { acao: number; textoAcao: string; textoAcomp: string }) {
  const pede = acao > 0;
  return (
    <span className="acn-pcp-pilula">
      <Selo familia={pede ? 'atencao' : 'neutro'} ponto={false}>{pede ? `${acao} ${textoAcao}` : textoAcomp}</Selo>
    </span>
  );
}

type IdadeDoRetorno = ReturnType<typeof idadeDoRetorno>;
/** "voltou há 3 dias úteis", na cor da régua do "No PCP". */
function IdadeQueVoltou({ idade }: { idade: IdadeDoRetorno }) {
  if (!idade) return null;
  return <span className={'acn-pcp-voltou-idade ' + (idade.tom === 'erro' ? 'acn-txt-erro' : idade.tom === 'atencao' ? 'acn-txt-atencao' : 'acn-fraco')} data-teste="voltou-idade">{idade.texto}</span>;
}

/** "Devolvida N×" e o motivo mais recente, na coluna de pendência da triagem. O motivo só aparece com a OP de volta ao PCP; depois que ela segue, fica só o selo com a contagem. */
function DevolucaoDaOp({ resumo, mostrarMotivo, idade }: { resumo?: ResumoDaDevolucao; mostrarMotivo: boolean; idade?: IdadeDoRetorno }) {
  if (!resumo) return null;
  return (
    <div className="acn-pcp-devolucao" data-teste="devolucao-da-op">
      <Selo familia="erro" ponto={false} title={frasePcpVe(resumo)}>{seloDaDevolucao(resumo)}</Selo>
      {mostrarMotivo && <IdadeQueVoltou idade={idade ?? null} />}
      {mostrarMotivo && <div className="acn-txt-erro acn-pcp-devolucao-motivo">{frasePcpVe(resumo)}</div>}
    </div>
  );
}

/** O que o Almoxarifado mandou de volta (falta, pendência, kit reaberto, espera pelo PCP), com o motivo que ele escreveu e há quanto tempo voltou. */
function RetornoDoAlmoxarifado({ c }: { c: CoisaQueVoltou }) {
  return (
    <div className="acn-pcp-voltou" data-teste={`voltou-${c.tipo}`}>
      <Selo familia={c.familia} ponto={false}>{c.rotulo}</Selo>
      <IdadeQueVoltou idade={idadeDoRetorno(c)} />
      {c.motivo && <div className="acn-txt-erro acn-pcp-voltou-motivo">{c.motivo}</div>}
    </div>
  );
}

/**
 * Tudo o que voltou para o PCP nesta OP, na coluna Situação (item 4.4, 23/12/2026): a devolução com o motivo e as marcas do Almoxarifado, cada uma com há quanto tempo voltou.
 * A observação do Almoxarifado só aparece solta quando nenhuma das marcas já a diz (antes ela vinha sempre, em vermelho, sem dizer de quê).
 */
function QueVoltouNaLinha({ o, resumo }: { o: Opl; resumo?: ResumoDaDevolucao }) {
  const coisas = oQueVoltou(o, resumo);
  const devolvida = coisas.find((c) => c.tipo === 'devolvida');
  const doAlmoxarifado = coisas.filter((c) => c.tipo !== 'devolvida');
  const obsJaDita = doAlmoxarifado.some((c) => c.tipo === 'falta' || c.tipo === 'pendencia' || c.tipo === 'reaberto');
  return (
    <>
      {o.obs_almox && !obsJaDita && <div className="acn-txt-erro acn-pcp-obs">{o.obs_almox}</div>}
      <DevolucaoDaOp resumo={resumo} mostrarMotivo={!!devolvida} idade={devolvida ? idadeDoRetorno(devolvida) : null} />
      {doAlmoxarifado.map((c) => <RetornoDoAlmoxarifado key={c.tipo} c={c} />)}
    </>
  );
}

/** A janela de liberar o kiting: as unidades que ela atende (uma, ou as do lote que ainda estão na triagem) e o lote de onde vieram. */
type ModalDoKiting = { ops: Opl[]; grupo: GrupoDeLote | null };

export default function PCPTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [opls, setOpls] = useState<Opl[]>([]);
  const [oplsFalta, setOplsFalta] = useState<Opl[]>([]);
  // 4.3: o que o PCP devolveu ao Comercial e ainda não voltou (lista à parte, só de leitura)
  const [noComercial, setNoComercial] = useState<{ linhas: OpNoComercial[]; erro: string }>({ linhas: [], erro: '' });
  // Onda 2 (D5): quantas vezes cada OP voltou ao PCP e por quê (tabela op_devolucoes); a OP devolvida deixa de parecer nova
  const [devolucoes, setDevolucoes] = useState<Map<string, ResumoDaDevolucao>>(new Map());
  // 1.4: começa carregando (antes a tela mostrava "Nenhuma OP" no instante antes da primeira leitura)
  const [loading, setLoading] = useState(true);
  const filaGuardada = useRef<Guardadas<Opl>>(new Map());   // as OPs da triagem já baixadas, com a impressão digital de cada uma
  const leituraAtual = useRef(0);                            // resposta que chega depois de uma leitura mais nova é jogada fora
  const idsNaTela = useRef<Set<string>>(new Set());
  const [opsNovas, setOpsNovas] = useState<Opl[]>([]);
  // Linhas com alteração não vista por este usuário ganham borda amarela —
  // mesmo padrão usado nas outras telas de OP (ver AuditSystem.tsx).
  const { naoLidoSet: oplsNaoLidas } = useUnreadMap('oples', opls.map((o) => o.id), currentUser);
  const [modalDevolver, setModalDevolver] = useState<Opl | null>(null);
  const [devolverLote, setDevolverLote] = useState<{ base: string; ops: Opl[] } | null>(null);   // 2.6
  // 15/12/2026 (Onda 1.7): por que a OP está parada no PCP (uma OP, ou as unidades do lote que estão com o PCP)
  const [modalMotivo, setModalMotivo] = useState<{ ops: Opl[]; titulo: string } | null>(null);
  const [motivoCod, setMotivoCod] = useState('');
  const [motivoObs, setMotivoObs] = useState('');
  const abrirMotivo = (ops: Opl[], titulo: string) => {
    const atual = ops.find(o => o.pcp_motivo_espera);
    setMotivoCod(atual?.pcp_motivo_espera || ''); setMotivoObs(atual?.pcp_motivo_obs || ''); setModalMotivo({ ops, titulo });
  };
  const [modalVer, setModalVer] = useState<Opl | null>(null);
  // Etapa 18b (13/10/2026): o PCP passa a configurar a OP (estrutura, perguntas do carro e BOM) e a pedir a liberação parcial da Serralheria —
  // antes eram janelas da Engenharia (decisão do usuário em 12/10/2026: a OP cai direto no PCP)
  const [modalConfig, setModalConfig] = useState<Livre | null>(null);   // { ops, base? }
  const [modalSerralheria, setModalSerralheria] = useState<Opl | null>(null);
  // Onda 3 (3.1): o sinal da estrutura do carro nas OPs que ainda esperam a BOM; a versão sobe quando a configuração muda
  const [versaoSinais, setVersaoSinais] = useState(0);
  const { sinais, erro: erroSinais } = useSinaisDaEstrutura(opls.filter(o => o.status_geral === 'Em Espera PCP' || o.status_geral === 'Devolvida PCP'), versaoSinais);
  // PCP 4.6 (16/12/2026): "posso kitar?" na triagem (estoque livre × lista de material) e "Aguardando PC-…" no bloco de falta. Só o que está sob controle de estoque; relê quando a lista muda ou a cada 5 minutos
  const [doEstoque, setDoEstoque] = useState<{ sinais: Map<string, FaltaNoEstoque[]>; aguardando: Map<string, Aguardando[]>; erro: string }>({ sinais: new Map(), aguardando: new Map(), erro: '' });
  // PCP 3.3: os pedidos de desenvolvimento abertos das OPs da triagem (itens e previsão), lidos junto
  const [desenv, setDesenv] = useState<{ pedidos: PedidoDaTriagem[]; itens: ItemDaTriagem[]; erro: string }>({ pedidos: [], itens: [], erro: '' });
  const leituraDoEstoque = useRef({ chave: '', em: 0 });
  useEffect(() => {
    const candidatas = opls.filter(o => o.status_geral === 'Em Espera PCP' && setoresDaSeparacao(o).includes(SETOR_ALMOXARIFADO));
    const chave = candidatas.map(o => `${o.id}:${JSON.stringify(o.bom_itens || []).length}`).join('|') + '#' + oplsFalta.map(o => o.opl).join('|') + '#' + opls.map(o => o.id).join('|');
    if (chave === leituraDoEstoque.current.chave && Date.now() - leituraDoEstoque.current.em < 300000) return;
    leituraDoEstoque.current = { chave, em: Date.now() };
    Promise.all([lerSinaisDeEstoque(candidatas, false, 'Em Espera PCP'), lerAguardandoDasOps(oplsFalta, hojeISO()), lerPedidosDeDesenvolvimento(opls.map(o => String(o.id)))])
      .then(([sinal, aguarda, dev]) => {
        if (leituraDoEstoque.current.chave !== chave) return;
        setDesenv(d => dev.erro ? { ...d, erro: explicarErroDoBanco({ message: dev.erro }) } : dev);
        if (dev.erro) leituraDoEstoque.current = { chave: '', em: 0 };
        const erro = sinal.erro || aguarda.erro;
        if (erro) leituraDoEstoque.current = { chave: '', em: 0 };   // tenta de novo na próxima atualização
        setDoEstoque({ sinais: sinal.mapa, aguardando: aguarda.mapa, erro: erro ? explicarErroDoBanco({ message: erro }) : '' });
      })
      .catch((e: unknown) => { leituraDoEstoque.current = { chave: '', em: 0 }; setDoEstoque(d => ({ ...d, erro: explicarErroDoBanco(e) })); });
  }, [opls, oplsFalta]);
  // PCP 5.5 (23/12/2026): "terceiro marcado e sem pedido" nas OPs da triagem (só um selo, não trava nada). Só as OPs com a marca são conferidas no banco; relê quando a lista muda ou a cada 5 minutos
  const [comTerceiro, setComTerceiro] = useState<{ ids: Set<string> | null; erro: string }>({ ids: null, erro: '' });
  const leituraDoTerceiro = useRef({ chave: '', em: 0 });
  useEffect(() => {
    const ids = opsParaConferir(opls);
    const chave = ids.join('|');
    if (!ids.length) { leituraDoTerceiro.current = { chave: '', em: 0 }; setComTerceiro(d => (d.ids === null && !d.erro) ? d : { ids: null, erro: '' }); return; }
    if (chave === leituraDoTerceiro.current.chave && Date.now() - leituraDoTerceiro.current.em < 300000) return;
    leituraDoTerceiro.current = { chave, em: Date.now() };
    lerOpsComServicoPedido(ids).then((r) => {
      if (leituraDoTerceiro.current.chave !== chave) return;
      if (r.erro) leituraDoTerceiro.current = { chave: '', em: 0 };   // tenta de novo na próxima atualização
      setComTerceiro({ ids: r.comPedido, erro: r.erro || '' });
    }).catch((e: unknown) => { leituraDoTerceiro.current = { chave: '', em: 0 }; setComTerceiro({ ids: null, erro: explicarErroDoBanco(e) }); });
  }, [opls]);
  const [modalDesenv, setModalDesenv] = useState<Livre | null>(null);   // pedido de desenvolvimento à Engenharia (Etapa 18c)
  const [resumoLote, setResumoLote] = useState<GrupoDeLote | null>(null);   // { base, irmaos }: cartão de resumo do lote como uma coisa só (08/10/2026)
  const [obsDevolver, setObsDevolver] = useState('');
  const [busca, setBusca] = useState('');
  // 1.8: a aba de dentro da tela, no endereço. Quem chega por um aviso de demanda cai na aba Demandas (o recado é lido antes de o quadro de demandas consumi-lo).
  const [aba, setAba] = useAbaNoEndereco({ tela: 'pcp', inicial: () => (window.__acnDeepLink?.contexto === 'demanda_avulsa' ? 'demandas' : null) });
  const [nDemandas, setNDemandas] = useState(0);
  const [pendenciasLidas, setPendenciasLidas] = useState(false);   // a aba de pendências só diz "nada" depois de ler
  const [nLiberadas, setNLiberadas] = useState<number | null>(null);   // o número do filtro Acompanhando (contagem leve)
  const [acompanhadas, setAcompanhadas] = useState<{ linhas: Opl[]; erro: string; lendo: boolean }>({ linhas: [], erro: '', lendo: true });
  const [ciclo, setCiclo] = useState(0);   // cada leitura da tela; a lista aberta do Acompanhando relê junto
  // Busca pelo carro (05/11/2026, pedido do usuário): além do que a OP tem escrito (modelo, equipamento/veículo), a busca acha o NOME do veículo do catálogo ligado a ela
  // ("Ford Ranger Limited"). Lê só os veículos das OPs que estão na tela; se a leitura falhar, a busca segue pelo que a OP tem escrito.
  const [catalogoDasOps, setCatalogoDasOps] = useState<Map<string, string>>(new Map());
  const catalogoLido = useRef<Set<string>>(new Set());
  const lerCatalogoDasOps = async (lista: Opl[]) => {
    const faltam = [...new Set((lista || []).map(o => o.veiculo_id).filter(Boolean))].filter(id => !catalogoLido.current.has(id));
    if (!faltam.length) return;
    faltam.forEach(id => catalogoLido.current.add(id));   // marca já: duas atualizações seguidas da tela não leem o mesmo veículo duas vezes
    const { data, error } = await supabase.from('veiculos').select('id,marca,modelo,nome_exibicao').in('id', faltam);
    if (error || !data) { faltam.forEach(id => catalogoLido.current.delete(id)); return; }   // fica para a próxima atualização; a busca não depende disto para funcionar
    setCatalogoDasOps(m => { const n = new Map(m); data.forEach((v) => n.set(v.id, [v.marca, v.nome_exibicao, v.modelo].filter(Boolean).join(' '))); return n; });
  };
  // Filtro da triagem (pedido do usuário em 21/10/2026): o que falta configurar, o que já foi liberado para o kiting e o que está pronto para ir à produção
  // 15/12/2026 (Onda 1.2): o filtro e a ordem da triagem moram no endereço (#/pcp?fila=…&ordem=…)
  const [filtroTriagem, setFiltroTriagem] = useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'fila', padrao: 'todas', validar: ehFiltroDoPcp });
  const [ordemTriagem, setOrdemTriagem] = useFiltroNoEndereco({ tela: 'pcp', aba: 'triagem', chave: 'ordem', padrao: 'prazo', validar: ehOrdemDoPcp });
  // 15/12/2026 (Onda 1.6): a barra "/" leva o cursor à busca (a mesma regra da fila do Almoxarifado)
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (!deveFocarABusca({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, defaultPrevented: e.defaultPrevented, alvoTag: alvo?.tagName, alvoEditavel: !!alvo?.isContentEditable, janelaAberta: !!document.querySelector('.modal-overlay, [role="dialog"]') })) return;
      const campo = document.querySelector<HTMLInputElement>('input[data-busca-fila]');
      if (!campo || campo.offsetParent === null) return;
      e.preventDefault(); campo.focus(); campo.select();
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, []);
  useEffect(() => {
    if (aba !== 'triagem' || filtroTriagem !== 'acompanhando') return;
    let vivo = true;
    lerLiberadasSemInicio().then((r) => { if (vivo) setAcompanhadas((d) => ({ linhas: r.erro ? d.linhas : r.linhas, erro: r.erro, lendo: false })); });
    return () => { vivo = false; };
  }, [aba, filtroTriagem, ciclo]);
  // Vínculo pronto pra abrir a Nova Demanda Avulsa já ligada àquela OP — ver
  // botão "+Demanda" por linha da tabela e o painel montado mais abaixo.
  const [pendingVinculoOP, setPendingVinculoOP] = useState<VinculoValue | null>(null);
  // OPs desmembradas (mesmo numero base, sufixo /01../NN) agrupadas numa
  // linha de lote — mesmo padrao da Engenharia (EngenhariaTab.tsx).
  const [lotesExpandidos, setLotesExpandidos] = useState<Record<string, boolean>>({});
  const [processandoLote, setProcessandoLote] = useState(false);
  // Liberar kiting abre esta janela: dá para pedir chicotes/serralheria junto
  const [modalKiting, setModalKiting] = useState<ModalDoKiting | null>(null);
  const [fabKiting, setFabKiting] = useState<Livre>(fabricacaoVazia());
  const [liberandoKiting, setLiberandoKiting] = useState(false);
  // Controle de liberação parcial p/ Serralheria — Engenharia pode antecipar
  // a parte metálica/estrutural sem esperar o resto do BOM, então essas OPs
  // aparecem aqui mesmo antes de "Em Espera PCP" (a trilha é independente do
  // status_geral normal). PCP acompanha e "sana" a pendência quando a
  // Serralheria termina.
  const [oplsSerralheria, setOplsSerralheria] = useState<Opl[]>([]);
  const [sanandoSerralheria, setSanandoSerralheria] = useState<string | null>(null);
  // (o abrir/recolher do painel de Serralheria era um estado próprio; foi para o recolhimento global do
  // cartão — dois controles para a mesma coisa brigariam com o estado inicial da Etapa 9)
  // Solicitações de reposição do Almoxarifado aguardando liberação do PCP —
  // ver AlmoxarifadoTab.tsx (onde são criadas) e a rota de liberarSolicitacaoAlmox
  // abaixo (roteia pra OFI se fabricação interna, senão pra Compras).
  const [solicitacoesAlmox, setSolicitacoesAlmox] = useState<Livre[]>([]);
  const [liberandoSolic, setLiberandoSolic] = useState(null);

  // 1.4 (15/12/2026): a cada 1 minuto (era 30 s: uma pessoa só opera o PCP e cada ação relê na hora) e só as OPs que mudaram; OP nova não empurra a lista (aparece o "N OPs novas")
  useEffect(() => { fetchAll(); const t = intervaloVisivel(()=>fetchAll(true, true),60000); return ()=>clearInterval(t); }, []);

  // Etapa 7.52 (06/10/2026): leitura que falha não pode parecer "nenhuma OP em triagem" nem "nada em falta" (e a atualização de
  // 30 s que falha não pode esvaziar a tela): cada bloco só troca o que já tinha quando a leitura dele deu certo.
  const [erroLeitura, setErroLeitura] = useState('');
  // 7.52: um clique duplo em "Liberar …" gravava duas vezes (duas linhas de histórico, dois avisos, duas reservas de estoque). Uma ação por vez, por OP e tipo.
  // Onda 0 do PCP (15/12/2026): é a mesma trava do Almoxarifado (AlmoxarifadoSeguro.ts), agora também nos três lotes e na reposição.
  const trava = useRef(criarTrava());
  const umaVez = <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => rodarUmaVez(trava.current, chave, () => fn(...args));

  // 0.4 (Onda 0 do PCP): o que a pessoa PRECISA ver não some sozinho em poucos segundos nem some atrás de outra janela. O erro vai como aviso vermelho; o que é longo ou pede conferência
  // (o resumo de "faltou material e N pedidos foram abertos", a reserva que falhou) fica numa faixa fixa até o "Entendi".
  const [avisosFixos, setAvisosFixos] = useState<{ id: number; tom: 'erro' | 'atencao'; texto: string }[]>([]);
  const proximoAvisoFixo = useRef(0);
  const avisarFixo = (tom: 'erro' | 'atencao', texto: string) => setAvisosFixos(l => [...l, { id: ++proximoAvisoFixo.current, tom, texto }]);
  // gravação que não valeu: o banco recusou, ou a OP já não estava na etapa que a tela mostrava (então a lista estava velha)
  const avisarFalhaDaGravacao = (r: RespostaDaGravacao, opl: { opl?: unknown }, descricao: string) => {
    mostrarAviso(fraseDaFalhaDeGravacao(r.resultado, String(opl.opl), descricao, r.erro), 'erro');
    if (r.resultado === 'mudou') fetchAll();
  };
  // o histórico não falha calado: a OP já mudou, então a falha não desfaz nada, mas a pessoa precisa saber
  const avisarHistorico = async (linhas: LinhaDoHistorico[], oQueFoiFeito: string) => {
    const motivo = await gravarHistoricoDaOp(linhas);
    if (motivo) mostrarAviso(`${oQueFoiFeito}, mas o histórico de movimentação da OP não recebeu a linha: ${motivo}. Avise a TI se isso se repetir.`, 'erro');
  };

  // 1.4: as OPs da triagem chegam pela impressão digital (a mesma função da fila do Almoxarifado): só as novas ou mudadas são baixadas inteiras. Sem a função, lê tudo como antes.
  const lerTriagem = async (): Promise<{ linhas: Opl[]; erro: unknown }> => {
    const { data: marcas, error: erroMarcas } = await supabase.rpc('almox_fila_marcas', { p_status: [...ETAPAS_DA_TRIAGEM] });
    if (erroMarcas || !marcas) {
      filaGuardada.current = new Map();
      const { data, error } = await supabase.from('oples').select('*').in('status_geral', [...ETAPAS_DA_TRIAGEM]).order('data_entrada', { ascending: false });
      return { linhas: (data || []) as Opl[], erro: error };
    }
    const ids = idsQueMudaram(marcas, filaGuardada.current);
    let baixadas: Opl[] = [];
    if (ids.length) {
      const { data, error } = await supabase.from('oples').select('*').in('id', ids);
      if (error) return { linhas: [], erro: error };
      baixadas = (data || []) as Opl[];
    }
    filaGuardada.current = atualizarGuardadas(marcas, filaGuardada.current, baixadas);
    return { linhas: montarFila(filaGuardada.current, ETAPAS_DA_TRIAGEM), erro: null };
  };

  // 1.4: os blocos de baixo só trazem OP viva (a entregue ou cancelada que ficou com a marca antiga não volta à tela)
  const OP_ENCERRADA = '("Faturado","Faturado e Disponivel para Entrega","Cancelado")';

  const fetchAll = async (silent=false, segurarNovas=false) => {
    const minha = ++leituraAtual.current;
    if (!silent) setLoading(true);
    const [triagem, faltaRes, serralheriaRes, solicRes, comercialRes, liberadas] = await Promise.all([
      lerTriagem(),
      supabase.from('oples').select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,status_almox,obs_almox,responsavel_almox,data_kiting,fluxo_entrega,quantidade')
        .in('status_almox', ['Falta de Material','Liberado com Pendencia']).not('status_geral', 'in', OP_ENCERRADA),
      supabase.from('oples').select('id,opl,chassi,modelo,cliente_nome,status_geral,serralheria_status,fluxo_entrega,quantidade,tipo_projeto,itens_vendidos,envio_partes')
        .in('serralheria_status', ['Pendente','Concluido']).not('status_geral', 'in', OP_ENCERRADA).order('data_entrada', { ascending: false }),
      supabase.from('almoxarifado_solicitacoes_reposicao').select('*')
        .eq('status', 'Aguardando Liberação PCP').order('criado_em', { ascending: false }),
      lerAguardandoComercial(),
      contarLiberadasSemInicio(),
    ]);
    // 1.8: a marca da Serralheria serve a duas trilhas; aqui só a da liberação parcial (a que tem demanda), senão o "Sanar" do PCP mexeria na trilha da Produção
    const comSerralheria = (serralheriaRes.data || []).map(o => String(o.opl));
    const parcialRes = comSerralheria.length
      ? await bancoDemandas.from('demandas_setoriais').select('numero_opl').eq('tipo_solicitacao', 'liberacao_parcial_bom').in('numero_opl', comSerralheria)
      : { data: [], error: null };
    // as devoluções só das OPs que estão na triagem (antes vinham todas, para sempre)
    const idsDaTriagem = triagem.linhas.map(o => String(o.id));
    const devolRes = idsDaTriagem.length
      ? await supabase.from('op_devolucoes').select('opl_id,opl,origem,destino,categoria,motivo,criado_em,criado_por_nome').eq('destino', 'pcp').in('opl_id', idsDaTriagem).order('criado_em', { ascending: false }).limit(2000)
      : { data: [], error: null };
    if (minha !== leituraAtual.current) return;   // outra leitura começou depois desta: a dela é a que vale
    const falhas = [{ error: triagem.erro }, faltaRes, serralheriaRes, solicRes, devolRes, parcialRes].map(r => r.error).filter(Boolean);
    setErroLeitura(falhas.length ? explicarErroDoBanco(falhas[0]) : '');
    if (!triagem.erro) {
      const { mostrar, novas } = segurarNovas ? separarNovas(triagem.linhas, idsNaTela.current) : { mostrar: triagem.linhas, novas: [] as Opl[] };
      idsNaTela.current = new Set(mostrar.map(o => String(o.id)));
      setOpls(mostrar); setOpsNovas(novas); lerCatalogoDasOps(mostrar);
    }
    setNoComercial(d => comercialRes.erro ? { linhas: d.linhas, erro: explicarErroDoBanco({ message: comercialRes.erro }) } : comercialRes);
    if (!faltaRes.error) setOplsFalta(faltaRes.data || []);
    carregarPendenciasAbertas();
    if (!serralheriaRes.error && !parcialRes.error) setOplsSerralheria(soDaLiberacaoParcial(serralheriaRes.data || [], parcialRes.data || []));
    if (liberadas !== null) setNLiberadas(liberadas);
    setCiclo(c => c + 1);
    if (!solicRes.error) setSolicitacoesAlmox(solicRes.data || []);
    if (!devolRes.error) setDevolucoes(resumoPorOp((devolRes.data || []) as LinhaDeDevolucao[]));
    setLoading(false);   // também na leitura silenciosa: ela pode ter passado na frente da primeira, que então saiu sem mexer na tela
  };

  // Libera a solicitação de reposição do Almoxarifado — roteia sozinho pra
  // uma OFI (se o item é fabricado internamente) ou pra Compras (senão),
  // reaproveitando o vínculo opcional que veio junto do pedido.
  const liberarSolicitacaoAlmox = async (sol: Livre) => {
    if (sol.opl_id && await barradaPorPausa([{ id: String(sol.opl_id) }])) return;
    setLiberandoSolic(sol.id);
    const agora = new Date().toISOString();
    const nome = currentUser?.nome || currentUser?.email || 'PCP';
    const { data: itemRow, error: erroItem } = await supabase.from('cadastro_itens')
      .select('origem_producao,setor_fabricante').eq('id', sol.item_id).maybeSingle();
    // 7.52: sem ler o cadastro do item a solicitação ia sempre para Compras, mesmo quando o item é fabricado aqui dentro (OFI)
    if (erroItem) { mostrarAviso('Não foi possível ler o cadastro do item (' + explicarErroDoBanco(erroItem) + '). A solicitação não foi liberada.', 'erro'); setLiberandoSolic(null); return; }

    if (itemRow?.origem_producao === 'interna' && itemRow?.setor_fabricante) {
      const { data: ofi, error } = await supabase.from('ofis').insert([{
        numero_ofi: `OFI-${Date.now()}`,
        setor_destino: itemRow.setor_fabricante,
        descricao: `${sol.item_nome}${sol.motivo ? ' — ' + sol.motivo : ''}`,
        quantidade: sol.quantidade, item_id: sol.item_id,
        origem: 'almoxarifado', origem_id: String(sol.id),
        vinculo_tipo: sol.vinculo_tipo, vinculo_id: sol.vinculo_id, vinculo_descricao: sol.vinculo_descricao,
        criado_por: sol.criado_por, criado_por_nome: sol.criado_por_nome,
      }]).select('id').single();
      if (error) { mostrarAviso('Não foi possível criar a OFI: ' + explicarErroDoBanco(error), 'erro'); setLiberandoSolic(null); return; }
      const { error: erroSol } = await supabase.from('almoxarifado_solicitacoes_reposicao').update({
        status: 'Roteado OFI', ofi_id: ofi.id, liberado_por_nome: nome, liberado_em: agora,
      }).eq('id', sol.id);
      // 7.52: a OFI já nasceu; se a solicitação não for marcada, ela continua na fila e liberar de novo abriria uma segunda OFI
      if (erroSol) avisarFixo('erro', 'A OFI foi aberta, mas a solicitação não foi marcada como liberada (' + explicarErroDoBanco(erroSol) + '). NÃO libere de novo: abriria uma segunda OFI.');
    } else {
      const { data: pedido, error } = await supabase.from('pcp_pedidos_compra').insert([{
        numero_pedido: `PC-ALX-${Date.now()}`,
        descricao_material: `${sol.item_nome}${sol.motivo ? ' — ' + sol.motivo : ''}`,
        quantidade: sol.quantidade, status_compra: 'Pendente',
        // a lista de material vai junto, como em toda solicitação de compra (05/10/2026)
        itens: [{ nome: sol.item_nome, quantidade: Number(sol.quantidade) || 1, descricao: sol.motivo || '', item_id: sol.item_id || null }],
        criado_por: sol.criado_por, criado_por_nome: sol.criado_por_nome, criado_por_setor: 'Almoxarifado',
        data_criacao: agora,
      }]).select('id').single();
      if (error) { mostrarAviso('Não foi possível criar o pedido de compra: ' + explicarErroDoBanco(error), 'erro'); setLiberandoSolic(null); return; }
      const { error: erroSol } = await supabase.from('almoxarifado_solicitacoes_reposicao').update({
        status: 'Roteado Compras', pedido_compra_id: pedido.id, liberado_por_nome: nome, liberado_em: agora,
      }).eq('id', sol.id);
      // 7.52: o pedido de compra já nasceu; liberar de novo abriria um segundo pedido
      if (erroSol) avisarFixo('erro', 'O pedido de compra foi aberto, mas a solicitação não foi marcada como liberada (' + explicarErroDoBanco(erroSol) + '). NÃO libere de novo: abriria um segundo pedido.');
    }
    setLiberandoSolic(null);
    fetchAll();
  };

  const sanarPendenciaSerralheria = async (opl: Opl) => {
    setSanandoSerralheria(opl.id);
    try {
      const agora = new Date().toISOString();
      // 'Sanado' é o passo final da liberação parcial de BOM (ver SERRALHERIA_SANADO em FluxoEntrega.ts).
      // 0.1 (Onda 0 do PCP): só vale se a Serralheria ainda está como a tela mostrava ("Concluido"); duas pessoas não sanam a mesma pendência
      const r = await gravarSeAindaEstiver(opl, 'serralheria_status', opl.serralheria_status, { serralheria_status: SERRALHERIA_SANADO });
      if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, opl, `sanar a pendência de Serralheria da OP ${opl.opl}`); return; }   // 7.52
      await avisarHistorico([{
        opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
        evento: `PCP sanou a pendência de Serralheria (serviço concluído e conferido).`,
        status_anterior: opl.status_geral, status_novo: opl.status_geral,
        usuario_nome: currentUser?.nome, data_hora: agora,
      }], `A pendência de Serralheria da OP ${opl.opl} foi sanada`);
      fetchAll();
    } finally {
      setSanandoSerralheria(null);
    }
  };

  // ── Pendências de fabricação/compra que o PCP precisa liberar ─────────────
  // Depois que o setor conclui e o Almoxarifado confirma o recebimento, é o PCP
  // que solta aquela peça para a produção. Sem isso a produção não fecha a OP.
  const [oplsPendencia, setOplsPendencia] = useState<Opl[]>([]);
  const [pendPorOp, setPendPorOp] = useState(new Map());
  const pendenciasNaoLidas = useRef(false);   // a conferência da liberação não afirma "sem pendência" se não as leu
  const carregarPendenciasAbertas = async () => {
    const mapa = await indicePendencias();
    // 12e80 (25/11/2026): leitura recusada não vale como "nenhuma pendência": fica o que já estava na tela e o aviso vermelho diz o que não foi lido
    pendenciasNaoLidas.current = !!mapa.falhas?.length;
    if (mapa.falhas?.length) { setErroLeitura(frasePendenciasNaoLidas(mapa.falhas)); return; }
    setPendPorOp(mapa);
    const ids = [...mapa.keys()];
    if (!ids.length) { setOplsPendencia([]); setPendenciasLidas(true); return; }
    const { data, error } = await supabase.from('oples')
      .select('id,opl,cliente_nome,modelo,chassi,placa,status_geral,status_almox,pendencias_kit,quantidade,fluxo_entrega,tipo_projeto,itens_vendidos,envio_partes')
      .in('id', ids)
      .not('status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")');
    if (error) { setErroLeitura(explicarErroDoBanco(error)); return; }   // 7.52: fica o bloco que já estava na tela
    // só as que realmente têm etapa faltando
    setOplsPendencia((data || []).filter(o => travaConclusaoProducao(mapa.get(String(o.id)) || [], o).length));
    setPendenciasLidas(true);
  };

  // Onda 0 do PCP (15/12/2026), item 0.1: toda liberação só vale se a OP AINDA está na etapa que a tela mostrava e a linha devolvida é conferida (PcpSeguroDados.ts). Antes a tela dizia
  // "liberada", reservava estoque e abria pedido mesmo quando outra pessoa já tinha movido, cancelado ou excluído a OP (o banco responde "ok, 0 linhas").
  // 1.7: o motivo vale para a etapa atual (o banco apaga quando a OP muda); a gravação só vale se a OP ainda está na etapa que a tela mostrava, e cada escolha fica no histórico
  const salvarMotivo = umaVez('motivo', async (codigo: string | null) => {
    const ops = modalMotivo?.ops || [];
    const obs = motivoObs.trim();
    if (codigo !== null) { const erro = erroDoMotivoDoPcp(codigo, obs); if (erro) { mostrarAviso(erro, 'erro'); return; } }
    const texto = textoDoMotivoDoPcp(codigo, obs);
    for (const o of ops) {
      const novo = { pcp_motivo_espera: codigo, pcp_motivo_obs: codigo === null ? null : obs || null };
      const r = await gravarSeAindaEstiver(o, 'status_geral', o.status_geral, novo);
      if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, o, `gravar o motivo da OP ${o.opl}`); setModalMotivo(null); return; }
      logChange({ module: 'pcp', entityType: 'oples', entityId: o.id, changeType: 'UPDATE',
        oldRow: { pcp_motivo_espera: o.pcp_motivo_espera, pcp_motivo_obs: o.pcp_motivo_obs }, newRow: novo, user: currentUser });
      await avisarHistorico([{
        opl_id: o.id, numero_opl: o.opl, setor: 'PCP',
        evento: codigo === null ? 'Motivo da espera no PCP retirado' : `Motivo da espera no PCP: ${texto}`,
        status_anterior: o.status_geral, status_novo: o.status_geral, usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
      }], `O motivo da OP ${o.opl} foi gravado`);
    }
    setModalMotivo(null);
    fetchAll(true);
  });

  // 5.1 (D5): só avisa; o clique continua do PCP. Devolve o aviso em texto ('' = nada a avisar)
  const conferirLiberacao = async (ops: Opl[]) => {
    const fatos = await lerFatosDaConferencia(ops);
    const itens = ops.map((o) => ({ opl: String(o.opl), pontos: pontosDaOp(o, {
      pendencias: ((pendPorOp.get(String(o.id)) || []) as { aberto?: boolean; setor?: string; titulo?: string }[]).filter((p) => p.aberto),
      viagem: fatos.viagemDaOp.get(String(o.id)) || null,
      temServicoPedido: fatos.lerServicos ? fatos.comServicoPedido.has(String(o.id)) : null }) }));
    return fraseDaConferencia(itens, [...fatos.naoConferido, ...(pendenciasNaoLidas.current ? ['as pendências'] : [])]);
  };
  const liberarProducao = async (opl: Opl) => {
    if (await barradaPorPausa([opl])) return;
    const aviso = await conferirLiberacao([opl]);
    if (aviso && !await confirmar(`${aviso}\n\nLiberar a produção da OP ${opl.opl} mesmo assim?`)) return;
    const agora = new Date().toISOString();
    const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
      status_geral: 'Aguardando Inicio Producao',
      data_liberacao_pcp: agora,
      liberado_producao_por: currentUser?.nome,
    });
    // 7.52: a gravação recusada seguia como se a OP tivesse ido para a Produção (linha sumindo só na tela)
    if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, opl, `liberar a OP ${opl.opl} para a Produção`); return; }
    logChange({ module: 'pcp', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { status_geral: opl.status_geral }, newRow: { status_geral: 'Aguardando Inicio Producao' }, user: currentUser });
    await avisarHistorico([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
      evento: `OP liberada para Producao por ${currentUser?.nome}`,
      status_anterior: opl.status_geral, status_novo: 'Aguardando Inicio Producao',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }], `A OP ${opl.opl} foi liberada para a Produção`);
    fetchAll();
  };
  const liberarProducaoUmaVez = (opl: Opl) => umaVez('producao-' + opl.id, liberarProducao)(opl);

  // 4.1 (D3): a função do banco decide se o kit já começou; se começou, pergunta se manda o pedido a quem está separando
  const puxarParaOPcp = async (ops: Opl[]) => {
    const quem = ops.length === 1 ? `a OP ${ops[0].opl}` : `${ops.length} unidades`;
    const motivo = await pedirTexto(`Puxar ${quem} de volta do Almoxarifado\n\nPor quê? O motivo fica no histórico e vai no aviso a quem separa.`);
    if (motivo === null) return;
    const erro = erroDoMotivo(motivo);
    if (erro) { mostrarAviso(erro, 'atencao'); return; }
    const r = await puxarDeVolta(ops, motivo);
    r.puxadas.forEach((op) => logChange({ module: 'pcp', entityType: 'oples', entityId: op.id, changeType: 'UPDATE',
      oldRow: { status_geral: 'Aguardando Almox' }, newRow: { status_geral: 'Em Espera PCP' }, user: currentUser }));
    const falhas = await avisarSetorDaSeparacao(r.puxadas.map((op) => ({ op })), motivo, currentUser);
    if (r.puxadas.length) mostrarAviso(`${r.puxadas.length === 1 ? `A OP ${r.puxadas[0].opl} voltou` : `${r.puxadas.length} OPs voltaram`} para o PCP. A BOM fica a rever.`, 'ok');
    if (r.comecaram.length && await confirmar(perguntaDoPedido(r.comecaram))) {
      const doPedido = await avisarSetorDaSeparacao(r.comecaram.map((c) => ({ op: c.op, porque: c.porque })), motivo, currentUser);
      falhas.push(...doPedido);
      if (!doPedido.length) mostrarAviso('Pedido de devolução enviado a quem está separando.', 'ok');
    }
    const problemas = [...r.erros, ...falhas];
    if (problemas.length) mostrarAviso(`Não foi possível fazer tudo:\n${problemas.join('\n')}`, 'erro');
    esquecerSinaisDaEstrutura(); setVersaoSinais((v) => v + 1);
    fetchAll();
  };
  const puxarUmaVez = (ops: Opl[]) => umaVez('puxar', puxarParaOPcp)(ops);

  // OP de envio não passa por produção: do PCP ela vai para a embalagem no
  // Almoxarifado, que pesa, mede e abre a cotação de frete (ver FluxoEntrega.ts).
  // Sem esta ação a OP ficava parada em "Kit OK - Aguardando PCP": o botão de
  // produção é barrado de propósito e a tela do Almoxarifado já não a lista.
  const liberarEmbalagem = async (opl: Opl) => {
    if (await barradaPorPausa([opl])) return;
    const agora = new Date().toISOString();
    const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
      status_geral: STATUS_EMBALAGEM,
      data_liberacao_pcp: agora,
      liberado_producao_por: currentUser?.nome,
    });
    if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, opl, `liberar a embalagem da OP ${opl.opl}`); return; }   // 7.52
    logChange({ module: 'pcp', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { status_geral: opl.status_geral }, newRow: { status_geral: STATUS_EMBALAGEM }, user: currentUser });
    await avisarHistorico([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
      evento: `OP de envio liberada para embalagem no Almoxarifado por ${currentUser?.nome}`,
      status_anterior: opl.status_geral, status_novo: STATUS_EMBALAGEM,
      usuario_nome: currentUser?.nome, data_hora: agora,
    }], `A embalagem da OP ${opl.opl} foi liberada`);
    fetchAll();
  };
  const liberarEmbalagemUmaVez = (opl: Opl) => umaVez('embalagem-' + opl.id, liberarEmbalagem)(opl);

  const liberarEmbalagemLote = async (grupo: GrupoDeLote) => {
    const pendentes = grupo.irmaos.filter((o: Opl) => prontoParaEmbalagem(o));
    if (pendentes.length === 0) { mostrarAviso('Nenhuma unidade de envio deste lote está pronta para embalagem.', 'atencao'); return; }
    if (await barradaPorPausa(pendentes)) return;
    if (!await confirmar(`Liberar embalagem de ${pendentes.length} unidade(s) de ${grupo.base}?`)) return;
    setProcessandoLote(true);
    const agora = new Date().toISOString();
    try {
      // 7.52: para na primeira que não grava; histórico vale só para as que gravaram
      const liberadas: Opl[] = [];
      for (const opl of pendentes) {
        const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
          status_geral: STATUS_EMBALAGEM, data_liberacao_pcp: agora, liberado_producao_por: currentUser?.nome,
        });
        if (r.resultado !== 'gravou') { mostrarAviso(fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, 'foram liberadas para a embalagem'), 'erro'); break; }
        liberadas.push(opl);
      }
      await avisarHistorico(liberadas.map(opl => ({
        opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
        evento: `OP de envio liberada para embalagem em lote (${liberadas.length} OPs do grupo ${grupo.base}) por ${currentUser?.nome}.`,
        status_anterior: opl.status_geral, status_novo: STATUS_EMBALAGEM,
        usuario_nome: currentUser?.nome, data_hora: agora,
      })), 'As unidades foram liberadas para a embalagem');
    } finally {
      setProcessandoLote(false);
      fetchAll();
    }
  };

  // Devolução (Almoxarifado ou Engenharia): ver DevolverOp.tsx


  // Data de entrada e previsão de entrega da OP são colunas do tipo date: o dia vem do texto (R16, 05/10/2026). Antes era `new Date(d)`, que mostrava o dia anterior (0 de 6 batiam com o banco).
  const fmtDt = (d: unknown) => diaBR(d);
  const fmtDtHr = (d: unknown) => d ? new Date(d as string).toLocaleString('pt-BR') : '—';

  const liberarAlmox = async (opl: Opl): Promise<boolean> => {
    if (await barradaPorPausa([opl])) return false;
    const agora = new Date().toISOString();
    const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
      status_geral: 'Aguardando Almox',
      data_liberacao_pcp: agora,
      liberado_producao_por: currentUser?.nome,
    });
    // 7.52: a gravação recusada seguia: o material era RESERVADO para uma OP que não saiu do PCP e o Almoxarifado era avisado.
    // 0.1 (Onda 0 do PCP): vale também para a OP que já não está na etapa da tela (outra pessoa a moveu): nada é reservado nem pedido
    if (r.resultado !== 'gravou') { avisarFalhaDaGravacao(r, opl, `liberar a OP ${opl.opl} para o Kiting`); return false; }
    logChange({ module: 'pcp', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: { status_geral: opl.status_geral }, newRow: { status_geral: 'Aguardando Almox' }, user: currentUser });
    await avisarHistorico([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
      evento: `Liberado para Kiting — Almoxarifado. PCP: ${currentUser?.nome}`,
      status_anterior: opl.status_geral, status_novo: 'Aguardando Almox',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }], `A OP ${opl.opl} foi liberada para o Kiting`);
    // A partir daqui o material daquela OP tem dono: reserva o que estiver sob
    // controle de estoque. Não mexe no saldo — mexe no disponível, para a
    // próxima OP não contar com a mesma peça (regra do usuário em 25/09/2026).
    // a OP já saiu do PCP: se a reserva LANÇAR uma exceção (e não só devolver `erro`), ela vira o aviso de reserva e a liberação continua valendo
    const res = await reservarParaOp({ oplId: opl.id, currentUser }).catch((e: unknown) => ({ erro: explicarErroDoBanco(e), pedidos: [], falhasPedidos: [] }));
    if (res?.erro) mostrarAviso('A OP foi liberada, mas a reserva de estoque falhou: ' + res.erro, 'erro');
    else if (res?.pedidos?.length) avisarFixo('atencao', textoPedidosDaReserva(res.pedidos));
    // 7.x do Estoque (15/10/2026): o pedido do que faltava que não pôde ser aberto era omitido, e a OP seguia achando que estava tudo pedido
    if (res?.falhasPedidos?.length) avisarFixo('erro', textoFalhasDosPedidos(res.falhasPedidos));
    fetchAll();
    return true;
  };

  // Numero base de uma OP desmembrada: "A1419.2607/02" -> "A1419.2607".
  const baseOplDe = (opl: string | null | undefined) => (opl || '').replace(/\/\d+$/, '');
  const sufixoNum = (opl: string | null | undefined) => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };

  // Ao abrir o kiting, o sistema mostra o que naquela OP é fabricado aqui
  // dentro (lendo a BOM e o cadastro de cada item: origem_producao/
  // setor_fabricante). É só SUGESTÃO: nem todo chicote precisa ser feito, boa
  // parte já está no estoque. Nada vem marcado — o PCP escolhe o que solicitar,
  // e OP sem nada marcado sai sem demanda nenhuma (regra de 21/09/2026).
  // Quando o estoque estiver controlado, com saldo e estoque mínimo, a marcação
  // passa a ser automática para o que faltar.
  const [sugestaoFab, setSugestaoFab] = useState<Livre | null>(null);
  const [fabPedidos, setFabPedidos] = useState(new Set());
  const [pinturaKiting, setPinturaKiting] = useState({ pintura: false, pintura_tipo: '' });
  const [procurandoFab, setProcurandoFab] = useState(false);   // 0.3 (Onda 0 do PCP): a sugestão do que se fabrica aqui chega depois de a janela abrir
  const [previaKiting, setPreviaKiting] = useState<Previa | { erro: string } | null>(null);
  const vezDaPrevia = useRef(0);
  const abrirKiting = async (ops: Opl[], grupo: GrupoDeLote | null = null) => {
    if (!ops.length) { mostrarAviso('Nenhuma unidade deste lote está aguardando a liberação do kiting.', 'atencao'); return; }
    // Etapa 18e (13/10/2026): a BOM agora é do PCP (a Engenharia não entrega mais a OP pronta): sem ela o kiting não tem o que reservar nem o que separar
    // 2.6 (17/12/2026): no lote, quem já tem BOM pode seguir sozinho; as outras continuam na triagem
    const { prontas, semBom } = separarProntasDoKiting(ops);
    if (semBom.length) {
      if (!grupo || !prontas.length) {
        mostrarAviso(ops.length === 1
          ? 'Configure a OP antes de liberar o kiting: feche a BOM (estrutura, perguntas do carro e lista de material) no botão CONFIGURAR.'
          : `Configure as OPs antes de liberar o kiting. Estas ainda não têm BOM:\n\n${semBom.slice(0, 10).map((o: Opl) => '• ' + o.opl).join('\n')}${semBom.length > 10 ? `\n… e mais ${semBom.length - 10}` : ''}\n\nUse CONFIGURAR EM LOTE.`, 'atencao');
        return;
      }
      if (!await confirmar(perguntaSoAsProntas(prontas, semBom))) return;
      ops = prontas;
      grupo = { ...grupo, irmaos: prontas };   // `liberarKitingLote` anda pelas unidades do grupo: sem isto levaria também as sem BOM
    }
    if (await barradaPorPausa(ops)) return;   // depois da separação: uma unidade pausada que ainda nem tem BOM não segura as prontas
    // 2.2 (16/12/2026): a mesma porteira do Salvar, relendo a BOM gravada (pode ter vindo de antes da regra ou de outra tela)
    const barra = await bomGravadaBarra(ops.map((o: Opl) => String(o.id)));
    if (barra) { mostrarAviso(barra, 'erro'); return; }
    setFabKiting(fabricacaoVazia());
    setSugestaoFab(null);
    setFabPedidos(new Set());
    setPinturaKiting({ pintura: false, pintura_tipo: '' });
    setModalKiting({ ops, grupo });
    setProcurandoFab(true);
    // 5.2: a prévia do que o sistema vai pedir sozinho; resposta de uma janela já fechada é jogada fora
    const vez = ++vezDaPrevia.current;
    setPreviaKiting(null);
    lerPreviaDoKiting(ops.map((o: Opl) => String(o.id)))
      .catch((e: unknown) => ({ erro: explicarErroDoBanco(e) }))
      .then(p => { if (vez === vezDaPrevia.current) setPreviaKiting(p); });
    try {
      const { achados, origem } = await sugerirFabricacao(ops);
      if (achados.length) setSugestaoFab({ achados, origem });
    } finally {
      setProcurandoFab(false);
    }
  };

  // Marcar/desmarcar sugestões: entram ou saem da lista de fabricação, sem mexer no que a pessoa
  // tenha digitado à mão nem na quantidade que ela tenha ajustado nas outras já marcadas.
  // Etapa 10 do plano de UX (30/09/2026): o clique numa sugestão só e os botões "marcar todos" /
  // "todos de <setor>" / "desmarcar todos" passam pelo MESMO caminho. Nada vem marcado sozinho
  // (regra de 21/09/2026): é sempre um clique da pessoa, agora podendo ser um clique para vários.
  // Se a mesma peça aparece em duas linhas da lista, marcar as duas SOMA a quantidade (antes a segunda
  // trocava a primeira e o pedido saía menor do que a BOM pede); desmarcar uma tira só a parte dela.
  const aplicarSugestoes = (indices: number[], marcar: boolean) => {
    const achados = sugestaoFab?.achados || [];
    const alvo = indices.filter(i => marcar ? !fabPedidos.has(i) : fabPedidos.has(i));
    if (!alvo.length) return;
    const depois = new Set(fabPedidos);
    alvo.forEach(i => { if (marcar) depois.add(i); else depois.delete(i); });
    const mesmaPeca = (x: Livre, a: Livre) => x.nome === a.nome && (x.item_id || null) === (a.item_id || null);
    setFabKiting((prev: Livre) => {
      const novo = { ...prev };
      const atual = new Set(fabPedidos);              // as marcas, uma a uma, na ordem em que são aplicadas
      for (const i of alvo) {
        const a = achados[i];
        const irmaMarcada = achados.some((b: Livre, j: number) => j !== i && atual.has(j) && b.setor === a.setor && mesmaPeca(b, a));
        const lista = (novo[a.setor] || []).filter((x: Livre) => String(x.nome || '').trim());
        let nova;
        const linhaExiste = lista.some((x: Livre) => mesmaPeca(x, a));      // a pessoa pode ter apagado a linha à mão
        if (marcar) {
          nova = irmaMarcada && linhaExiste
            ? lista.map((x: Livre) => mesmaPeca(x, a) ? { ...x, quantidade: Number(x.quantidade) + Number(a.quantidade) } : x)
            : [...lista.filter((x: Livre) => !mesmaPeca(x, a)), { nome: a.nome, quantidade: a.quantidade, descricao: a.descricao || '', item_id: a.item_id }];
          atual.add(i);
        } else {
          nova = irmaMarcada
            ? lista.map((x: Livre) => mesmaPeca(x, a) ? { ...x, quantidade: Number(x.quantidade) - Number(a.quantidade) } : x)
                .filter((x: Livre) => !mesmaPeca(x, a) || Number(x.quantidade) > 0)
            : lista.filter((x: Livre) => !mesmaPeca(x, a));
          atual.delete(i);
        }
        novo[a.setor] = [...nova, itemVazio()];
      }
      return novo;
    });
    setFabPedidos(depois);
  };
  const alternarSugestao = (a: Livre, i: number) => aplicarSugestoes([i], !fabPedidos.has(i));
  const confirmarKiting = umaVez('kiting', async () => {
    const { ops, grupo } = modalKiting!;
    if (liberandoKiting) return;   // 7.52: clique duplo
    setLiberandoKiting(true);
    // 0.3 (Onda 0 do PCP): a janela só fecha quando TODAS as unidades saíram; se a liberação falhou (ou o lote parou no meio) ela fica aberta com o que falta e o que foi marcado, para repetir.
    // A demanda de fabricação só nasce para as unidades que SAÍRAM (antes nascia para todas, e a janela fechava mesmo com a liberação recusada).
    let desfecho = { fechar: false, restantes: [] as Opl[] };
    try {
      let liberadas: Opl[] = [];
      let puladas: Opl[] = [];
      const barra = await bomGravadaBarra(ops.map((o: Opl) => String(o.id)));   // a BOM pode ter mudado com a janela aberta
      if (barra) { mostrarAviso(barra, 'erro'); return; }
      if (grupo) ({ liberadas, puladas } = await liberarKitingLote(grupo, true));
      else if (await liberarAlmox(ops[0])) liberadas = [ops[0]];
      desfecho = desfechoDoKiting(ops, liberadas, puladas);
      if (!liberadas.length) return;   // 7.52: se a liberação não gravou, não abre demanda de fabricação e a janela fica aberta para tentar de novo
      if (temFabricacao(fabKiting)) {
        const { criadas, falhas } = await gerarDemandasFabricacao({ valor: fabKiting, ops: liberadas, origem: 'pcp_kiting', currentUser, pintura: pinturaKiting });
        if (criadas.length) await avisarHistorico(liberadas.map((opl: Opl) => ({
          opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
          evento: `Demanda de fabricação aberta na liberação do kiting: ${criadas.join(', ')}.`,
          status_anterior: 'Aguardando Almox', status_novo: 'Aguardando Almox',
          usuario_nome: currentUser?.nome, data_hora: new Date().toISOString(),
        })), 'A demanda de fabricação foi aberta');
        if (falhas.length) avisarFixo('erro', 'Kiting liberado, mas não foi possível abrir a demanda de fabricação:\n' + falhas.join('\n'));
      }
    } catch (e) {
      mostrarAviso('Não foi possível concluir a liberação do kiting: ' + explicarErroDoBanco(e) + '\n\nConfira a lista: parte das unidades pode ter sido liberada.', 'erro');
    } finally {
      setLiberandoKiting(false);
      if (desfecho.fechar) setModalKiting(null);
      else if (desfecho.restantes.length && desfecho.restantes.length < ops.length) {
        // o lote parou no meio: a janela segue com as unidades que faltam (as que saíram não entram de novo nem recebem outra demanda)
        setModalKiting(m => m && { ...m, ops: desfecho.restantes, grupo: m.grupo ? { ...m.grupo, irmaos: desfecho.restantes } : m.grupo });
      }
      fetchAll();
    }
  });

  /** Libera o kiting das unidades do lote que ainda estão na triagem. Devolve as que SAÍRAM (a janela do kiting e a demanda de fabricação dependem disto) e as PULADAS (outra pessoa já as moveu). */
  const liberarKitingLote = async (grupo: GrupoDeLote, jaConfirmado = false): Promise<{ liberadas: Opl[]; puladas: Opl[] }> => {
    const pendentes = grupo.irmaos.filter((o: Opl) => o.status_geral === 'Em Espera PCP');
    if (pendentes.length === 0) { mostrarAviso('Nenhuma unidade deste lote está aguardando a liberação do kiting.', 'atencao'); return { liberadas: [], puladas: [] }; }
    if (await barradaPorPausa(pendentes)) return { liberadas: [], puladas: [] };
    if (!jaConfirmado && !await confirmar(`Liberar kiting (Almoxarifado) para ${pendentes.length} unidade(s) de ${grupo.base}?`)) return { liberadas: [], puladas: [] };
    setProcessandoLote(true);
    const agora = new Date().toISOString();
    const liberadas: Opl[] = [];
    const puladas: Opl[] = [];
    try {
      const falhasReserva: string[] = [], pedidosDoLote: string[] = [], falhasPedidosLote: string[] = [];
      // 7.52: para na primeira que o banco recusa; reserva e histórico valem só para as que gravaram.
      // A unidade que outra pessoa já moveu (a lista estava velha) é PULADA e as demais seguem: a janela do kiting guarda as unidades que ela abriu e pararia sempre na mesma.
      for (const opl of pendentes) {
        const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
          status_geral: 'Aguardando Almox',
          data_liberacao_pcp: agora,
          liberado_producao_por: currentUser?.nome,
        });
        if (r.resultado === 'mudou') { puladas.push(opl); continue; }
        if (r.resultado === 'erro') { mostrarAviso(fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, 'foram liberadas para o Kiting'), 'erro'); break; }
        liberadas.push(opl);
        // mesma reserva da liberação individual — o lote não pode ser um
        // caminho por onde o material escapa sem dono
        const res = await reservarParaOp({ oplId: opl.id, currentUser }).catch((e: unknown) => ({ erro: explicarErroDoBanco(e), pedidos: [], falhasPedidos: [] }));   // exceção na reserva não derruba o lote: a OP já saiu
        if (res?.erro) falhasReserva.push(`${opl.opl}: ${res.erro}`);
        (res?.pedidos || []).forEach(p => pedidosDoLote.push(`${opl.opl} — ${p.nome}: ${p.quantidade}`));
        (res?.falhasPedidos || []).forEach(f => falhasPedidosLote.push(`${opl.opl} — ${f}`));   // 7.x do Estoque: pedido que não abriu
      }
      if (puladas.length) mostrarAviso(`Não foi possível liberar ${puladas.length} unidade(s): mudaram de etapa desde que a lista foi atualizada, ou foram canceladas, pausadas ou excluídas (${puladas.slice(0, 8).map(o => o.opl).join(', ')}${puladas.length > 8 ? ', …' : ''}). Nada foi gravado nelas; as demais seguiram.`, 'erro');
      // num lote de 90 carros isso pode ser muita linha: resume em vez de despejar um aviso por OP; fica na faixa fixa até o "Entendi" (0.4)
      if (pedidosDoLote.length) {
        avisarFixo('atencao', `Faltou material e ${pedidosDoLote.length} pedido(s) foram abertos sozinhos:\n\n`
          + pedidosDoLote.slice(0, 15).join('\n')
          + (pedidosDoLote.length > 15 ? `\n… e mais ${pedidosDoLote.length - 15}.` : '')
          + `\n\nAcompanhe pelo Compras ou pelo setor que fabrica.`);
      }
      if (falhasReserva.length) {
        avisarFixo('erro', `As OPs foram liberadas, mas a reserva de estoque falhou em:\n${falhasReserva.join('\n')}`);
      }
      if (falhasPedidosLote.length) avisarFixo('erro', textoFalhasDosPedidos(falhasPedidosLote.slice(0, 15)) + (falhasPedidosLote.length > 15 ? `\n… e mais ${falhasPedidosLote.length - 15}.` : ''));
      await avisarHistorico(liberadas.map(opl => ({
        opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
        evento: `Liberado para Kiting em lote (${liberadas.length} OPs do grupo ${grupo.base}). PCP: ${currentUser?.nome}.`,
        status_anterior: opl.status_geral, status_novo: 'Aguardando Almox',
        usuario_nome: currentUser?.nome, data_hora: agora,
      })), 'As unidades foram liberadas para o Kiting');
    } finally {
      setProcessandoLote(false);
      fetchAll();
    }
    return { liberadas, puladas };
  };

  const liberarProducaoLote = async (grupo: GrupoDeLote) => {
    const pendentes = grupo.irmaos.filter((o: Opl) => podeLiberar(o));
    if (pendentes.length === 0) { mostrarAviso('Nenhuma unidade deste lote está pronta para liberar a produção (falta o kit).', 'atencao'); return; }
    if (await barradaPorPausa(pendentes)) return;
    const aviso = await conferirLiberacao(pendentes);
    if (!await confirmar(`${aviso ? `${aviso}\n\n` : ''}Liberar produção para ${pendentes.length} unidade(s) de ${grupo.base}?`)) return;
    setProcessandoLote(true);
    const agora = new Date().toISOString();
    try {
      // 7.52: para na primeira que não grava; histórico vale só para as que gravaram
      const liberadas: Opl[] = [];
      for (const opl of pendentes) {
        const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, {
          status_geral: 'Aguardando Inicio Producao',
          data_liberacao_pcp: agora,
          liberado_producao_por: currentUser?.nome,
        });
        if (r.resultado !== 'gravou') { mostrarAviso(fraseDoLoteQueParou(String(opl.opl), r.resultado, r.erro, liberadas.length, 'foram liberadas para a Produção'), 'erro'); break; }
        liberadas.push(opl);
      }
      await avisarHistorico(liberadas.map(opl => ({
        opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
        evento: `OP liberada para Producao em lote (${liberadas.length} OPs do grupo ${grupo.base}) por ${currentUser?.nome}.`,
        status_anterior: opl.status_geral, status_novo: 'Aguardando Inicio Producao',
        usuario_nome: currentUser?.nome, data_hora: agora,
      })), 'As unidades foram liberadas para a Produção');
    } finally {
      setProcessandoLote(false);
      fetchAll();
    }
  };

  // 14/12/2026 (decisão do Matheus, Almoxarifado 5.6): o PCP só AVISA. Quem fecha o kit é o Almoxarifado, conferindo (PendenciaSanadaPeloPcp.ts); a OP não muda de etapa aqui.
  const sanarPendenciaPCP = async (opl: Opl) => {
    if (await barradaPorPausa([opl])) return;
    if (!await confirmar(`Avisar o Almoxarifado que a pendência da OP ${opl.opl} foi sanada?\n\nO kit só fecha quando o Almoxarifado conferir: é aí que o material sai do estoque. A OP continua na etapa em que está.`)) return;
    const agora = new Date();
    const { data: gravadas, error: erroSanar } = await supabase.from('oples').update({ obs_almox: obsAoAvisar(opl.obs_almox, currentUser?.nome, agora) })
      .eq('id', opl.id).in('status_almox', PENDENCIAS_DO_KIT).select('id');
    if (erroSanar) { mostrarAviso(`Não foi possível avisar o Almoxarifado sobre a OP ${opl.opl}: ${explicarErroDoBanco(erroSanar)}`, 'erro'); return; }   // 7.52
    if (!gravadas?.length) { mostrarAviso(`A OP ${opl.opl} mudou enquanto a tela estava aberta: nada foi gravado. A lista foi atualizada.`, 'erro'); fetchAll(); return; }
    await avisarHistorico([{
      opl_id: opl.id, numero_opl: opl.opl, setor: 'PCP',
      evento: `Pendencia/falta de material sanada: Almoxarifado avisado para fechar o kit. PCP: ${currentUser?.nome}`,
      status_anterior: opl.status_geral, status_novo: opl.status_geral,
      usuario_nome: currentUser?.nome, data_hora: agora.toISOString(),
    }], `O Almoxarifado foi avisado sobre a OP ${opl.opl}`);
    fetchAll();
  };
  const sanarPendenciaPCPUmaVez = (opl: Opl) => umaVez('sanar-' + opl.id, sanarPendenciaPCP)(opl);


  // PCP só pode liberar quando Almox concluiu (100% OK ou com pendência aceita)
  // Falta de Material = PCP vê o alerta mas NÃO pode liberar — aguarda reposição
  // OP de fluxo de envio NUNCA vai pra linha de producao, nem pela porta dos
  // fundos do "Liberado com Pendencia": ela e separada, embalada e enviada.
  // Sem esta guarda, faltar material num envio permitia o PCP mandar pra
  // Adaptacao assim mesmo -- exatamente o que o fluxo_entrega existe pra evitar.
  // O tipo de projeto "Venda para Envio" já diz a rota: vale como envio mesmo se o
  // campo Fluxo de Entrega tiver ficado em branco. Sem isso, unidades do mesmo lote
  // se dividiam entre produção e envio conforme o campo estivesse preenchido ou não.
  const ehEnvio = (o: Opl) => soEnvio(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega));
  // Onda 0 do PCP (0.5): a regra mora em PcpSeguro.ts. Kit 100% = "Kit OK - Aguardando PCP"; com pendência = a OP segue na fila do Almoxarifado. A marca "Liberado com Pendencia" que sobrou
  // numa OP devolvida ao PCP (ou em retrabalho) não dá mais o botão de liberar a produção.
  const podeLiberar = (o: Opl) => podeLiberarProducao(o, ehEnvio(o));
  // OP de envio que o Almoxarifado devolveu como "Kit OK": segue para a embalagem
  const prontoParaEmbalagem = (o: Opl) => prontaParaEmbalagemDe(o, ehEnvio(o));

  // Criterio unico de "nao tem linha de producao": vale o fluxo_entrega quando
  // estiver preenchido. O casamento por texto do tipo_projeto (criterio antigo,
  // frágil) fica so como reserva pras OPs anteriores a esta regra, que estao
  // sem fluxo -- senao os dois criterios discordariam entre si.
  const TIPOS_ENVIO_DIRETO = ['Envio de Material para Terceiro','Envio de Produto Vendido','Demanda Direta para Engenharia'];
  const isEnvioDireto = (o: Opl) =>
    ehEnvio(o) || o.item_envio === true || TIPOS_ENVIO_DIRETO.some(t => (o.tipo_projeto||'').includes(t));

  // ── Etapa 9 (30/09/2026): em cada bloco, o que pede ação DO PCP e o que só acompanha ──
  // "Pede ação" segue o botão que o PCP tem na linha (sanar, liberar, kiting, embalar); o resto é
  // trabalho de outro setor que o PCP só precisa enxergar.
  const pendenciasDe = (o: Opl) => pendPorOp.get(String(o.id)) || [];
  const pcpLibera = (o: Opl) => liberaveisPeloPcp(pendenciasDe(o), o).length > 0;
  const serralheriaPedeSanar = (o: Opl) => o.serralheria_status === 'Concluido';
  const nSerralheriaSanar = oplsSerralheria.filter(serralheriaPedeSanar).length;
  const nPendenciasLiberar = oplsPendencia.filter(pcpLibera).length;
  const enviosDiretos = opls.filter(isEnvioDireto);
  const nEnvioEmbalar = enviosDiretos.filter(prontoParaEmbalagem).length;
  // 15/12/2026 (Onda 1.2): a OP pausada pelo Comercial sai de "pedem ação" (não há o que fazer nela) e conta no filtro "Pausadas"
  const nTriagemAgir = opls.filter(o => !o.pausa_comercial_em && !naoPassaPeloPcp(o) && precisaDoPcp(o, ehEnvio(o))).length;
  const nFaltaAvisar = oplsFalta.filter(o => !foiAvisado(o)).length;
  // 1.8: o que não passou pelo PCP (Rádio e garantia direto ao setor) sai da triagem e aparece em "Acompanhando"
  const naTriagem = opls.filter(o => !naoPassaPeloPcp(o));
  const diretas = opls.filter(naoPassaPeloPcp);
  const semNada = (lido: boolean, frase: string) => <div className="acn-empty">{erroLeitura ? 'Não foi possível ler tudo: veja o aviso no alto.' : !lido ? 'Carregando...' : frase}</div>;

  // Os quatro recortes da triagem. "Faltam configurar" = BOM ainda não liberada (o botão CONFIGURAR é o próximo passo); "Liberados no kiting" = o PCP já liberou e o Almoxarifado está separando o material
  // ('Aguardando Almox'); "Prontos para a produção" = o Almoxarifado concluiu (kit 100% ou com pendência aceita) e o botão "Liberar produção" já está aberto para o PCP (podeLiberar; envio não vai à produção).
  const nasceuNoTelecom = (o: Opl) => vaiDiretoAoTelecom(o) && o.data_chegada_pcp == null;
  const sinaisDaOp = (o: Opl): SinaisDoPcp => ({
    pausada: !!o.pausa_comercial_em,
    precisaDoPcp: precisaDoPcp(o, ehEnvio(o)),
    // 03/12/2026 (pedido do usuário): o Rádio sem veículo nasce direto na fila do Telecom, sem BOM: não há nada a configurar aqui, então ele não conta em "Faltam configurar" (conta só em "Liberadas no kiting")
    semBom: o.status_bom !== 'BOM Liberado' && !nasceuNoTelecom(o),
    statusGeral: o.status_geral,
    bomLiberada: o.status_bom === 'BOM Liberado',
    // Pedido do usuário em 16/11/2026: o recorte do meio do caminho (BOM liberada, kiting não) é "Configuradas"; "Prontas para a produção" é quando o botão de liberar já está aberto
    podeProducao: podeLiberar(o),
    voltou: oQueVoltou(o, devolucoes.get(String(o.id))).length > 0,   // 4.4: devolvida, falta, pendência, kit reaberto ou o Almoxarifado esperando o PCP
    envioDireto: isEnvioDireto(o),
  });
  const baseTriagem = filtrarOpls(naTriagem, busca, { catalogo: catalogoDasOps });
  const passaFiltroTriagem = (o: Opl) => passaNoFiltroDoPcp(filtroTriagem, sinaisDaOp(o));
  const listaTriagem = baseTriagem.filter(passaFiltroTriagem);
  const comercialNaBusca = filtrarOpls(noComercial.linhas, busca, { catalogo: catalogoDasOps });
  const vendoComercial = filtroTriagem === 'comercial';
  const vendoAcompanhando = filtroTriagem === 'acompanhando';
  const liberadasNaBusca = filtrarOpls(acompanhadas.linhas, busca, { catalogo: catalogoDasOps });
  const diretasNaBusca = filtrarOpls(diretas, busca, { catalogo: catalogoDasOps });
  const nAcompanhando = vendoAcompanhando && !acompanhadas.lendo && !acompanhadas.erro ? liberadasNaBusca.length + diretasNaBusca.length : nLiberadas === null ? null : nLiberadas + diretas.length;
  const nTriagem = (id: string) => id === 'comercial' ? comercialNaBusca.length : baseTriagem.filter(o => passaNoFiltroDoPcp(id, sinaisDaOp(o))).length;
  const hoje = hojeISO();

  /** A célula do prazo: a data e, se aperta, o aviso (vermelho vencida ou hoje; âmbar até 3 dias). */
  const CelulaDoPrazo = ({ prazo }: { prazo: string | null | undefined }) => {
    const s = situacaoDoPrazo(prazo, hoje);
    return (
      <td className="acn-pcp-prazo" data-teste="prazo">
        {s.dia ? <div>{fmtDt(prazo)}</div> : null}
        {s.tom !== 'neutro' ? <Selo familia={s.tom === 'erro' ? 'erro' : 'atencao'} ponto={false}>{s.aviso}</Selo> : !s.dia ? <span className="acn-fraco">sem prazo</span> : null}
      </td>
    );
  };
  /** "No PCP há N dias úteis": vermelho acima da tolerância (48 h úteis), âmbar acima da meta (24 h). */
  const CelulaNoPcp = ({ horas }: { horas: number | null }) => {
    const tom = tomNoPcp(horas);
    return (
      <td className="acn-pcp-tempo" data-teste="no-pcp">
        <span className={tom === 'erro' ? 'acn-txt-erro' : tom === 'atencao' ? 'acn-txt-atencao' : undefined}>{textoNoPcp(horas)}</span>
      </td>
    );
  };
  /** O carro da linha: modelo e identificação (sem "falta chassi/placa" antes de o carro dever ter chegado) e a data em que chega ou chegou. */
  const CelulaDoVeiculo = ({ o }: { o: Opl }) => {
    const carro = textoDoCarro(o, hoje);
    return (
      <td className="acn-eng-veic">
        <VeiculoOuEnvio o={o} semAlertaDeIdentificacao={!carroJaDeviaTerChegado(o, hoje)} />
        {carro && <div className={'acn-pcp-carro' + (carro.atrasado ? ' acn-txt-erro' : ' acn-fraco')} data-teste="carro">{carro.texto}</div>}
      </td>
    );
  };

  // Etapa 12e14 (06/10/2026): a tela inteira no molde do guia (faixa de prioridades, tabelas, selos, botões, janela do kiting). Nenhum
  // campo, texto, consulta, gravação ou regra foi mexido: só a aparência. A cor de cada situação vem da família do guia.
  const FAMILIA_STATUS_PCP: Record<string, Familia> = {
    'Em Espera PCP': 'atencao', 'Aguardando Almox': 'info', 'Kit OK - Aguardando PCP': 'ok', 'Devolvida PCP': 'erro', 'Retrabalho': 'atencao',
  };
  const FAMILIA_STATUS_KIT: Record<string, Familia> = { 'Kit OK': 'ok', 'Falta de Material': 'erro', 'Liberado com Pendencia': 'atencao' };
  const ROTULO_STATUS_KIT: Record<string, string> = { 'Kit OK': 'Kit 100%', 'Falta de Material': 'Falta Mat.', 'Liberado com Pendencia': 'Com Pendencia' };
  const SeloKit = ({ o }: { o: Opl }) => (<>
    {!o.status_almox && <Selo familia="neutro" ponto={false}>Pendente</Selo>}
    {FAMILIA_STATUS_KIT[o.status_almox] && <Selo familia={FAMILIA_STATUS_KIT[o.status_almox]} ponto={false}>{ROTULO_STATUS_KIT[o.status_almox]}</Selo>}
  </>);

  return (
    <div>
      {desenv.erro && (
        <div><Faixa tom="erro">Não foi possível ler os pedidos de desenvolvimento ({desenv.erro}). Sem a linha de itens e previsão isso não quer dizer que não haja pedido.</Faixa></div>
      )}
      {doEstoque.erro && (
        <div><Faixa tom="erro">Não foi possível conferir o estoque e as compras das OPs ({doEstoque.erro}). Sem o aviso nas linhas isso não quer dizer que o estoque cubra ou que não haja pedido.</Faixa></div>
      )}
      {comTerceiro.erro && (
        <div data-teste="erro-terceiro"><Faixa tom="erro">Não foi possível conferir se os serviços de terceiro foram pedidos ({comTerceiro.erro}). Sem o selo "{TEXTO_DO_SELO}" nas linhas isso não quer dizer que o serviço já tenha sido pedido.</Faixa></div>
      )}
      {erroSinais && (
        <div className="acn-pcp-espaco" data-teste="erro-estrutura">
          <Faixa tom="erro">Não foi possível conferir a estrutura do carro ({erroSinais}). Sem o aviso nas linhas isso não quer dizer que esteja tudo certo: confira ao configurar.</Faixa>
        </div>
      )}
      {erroLeitura && (
        <div className="acn-pcp-espaco">
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
            Não foi possível ler tudo do PCP ({erroLeitura}). Isso não quer dizer que não haja OP em triagem, material em falta ou solicitação; os blocos abaixo mostram a última leitura que deu certo.
          </Faixa>
        </div>
      )}
      {avisosFixos.map(a => (
        <div key={a.id} className="acn-pcp-espaco" data-teste="aviso-fixo">
          <Faixa tom={a.tom} acao={<Botao pequeno onClick={() => setAvisosFixos(l => l.filter(x => x.id !== a.id))}>Entendi</Botao>}>
            {a.texto.split('\n').map((linha, i) => <div key={i}>{linha || '\u00A0'}</div>)}
          </Faixa>
        </div>
      ))}
      <Abas className="acn-set-abas" ativa={aba} onChange={setAba} itens={[
        { id: 'triagem', rotulo: 'Triagem', icone: mdiClipboardTextOutline, classe: 'acn-aba-alerta', contagem: loading ? null : numeroDaAba(nTriagemAgir, !!erroLeitura),
          titulo: `${naTriagem.length} OP(s) na triagem; ${nTriagemAgir} pedem ação sua` },
        { id: 'pendencias', rotulo: 'Falta e pendências', icone: mdiAlertCircleOutline, classe: 'acn-aba-alerta', contagem: loading ? null : numeroDaAba(nFaltaAvisar + nPendenciasLiberar, !!erroLeitura),
          titulo: `${nFaltaAvisar} OP(s) para avisar o Almoxarifado e ${nPendenciasLiberar} para você liberar (${oplsFalta.length} com falta ou pendência de kit; ${oplsPendencia.length} com fabricação ou compra)` },
        { id: 'reposicao', rotulo: 'Reposição e Serralheria', icone: mdiWrenchOutline, classe: 'acn-aba-alerta', contagem: loading ? null : numeroDaAba(solicitacoesAlmox.length + nSerralheriaSanar, !!erroLeitura),
          titulo: `${solicitacoesAlmox.length} reposição(ões) para liberar e ${nSerralheriaSanar} Serralheria(s) para sanar (${oplsSerralheria.length} em liberação parcial)` },
        { id: 'envio', rotulo: 'Envio direto', icone: mdiTrayArrowUp, classe: 'acn-aba-alerta', contagem: loading ? null : numeroDaAba(nEnvioEmbalar, !!erroLeitura),
          titulo: `${nEnvioEmbalar} OP(s) de envio prontas para embalar (${enviosDiretos.length} no total)` },
        { id: 'demandas', rotulo: 'Demandas', icone: mdiInboxArrowDownOutline, contagem: nDemandas || null },
      ]} />

      <div hidden={aba !== 'triagem'}>
      {/* TRIAGEM OPLs — PRIMEIRA COISA DA TELA (28/09/2026)
          É o trabalho do PCP: a fila de OPs esperando decisão. Ficava em sexto
          lugar, depois de quatro blocos de alerta que só aparecem quando há
          problema — em dia cheio de pendência era preciso rolar a tela para
          chegar no que se faz o dia inteiro. Os alertas seguem logo abaixo. */}
      <div className="sec-card" id="pcp-bloco-triagem">
        <div className="sec-hdr"><span>Triagem de OPs — PCP ({vendoComercial ? comercialNaBusca.length : vendoAcompanhando ? (nAcompanhando ?? '…') : listaTriagem.length})
          {!loading && naTriagem.length > 0 && <PilulaAcao acao={nTriagemAgir} textoAcao="pedem ação" textoAcomp="nada a liberar agora" />}</span></div>
        <BuscaOplInput busca={busca} setBusca={setBusca} placeholder="Buscar por OP, chassi, cliente, projeto ou carro (nome ou modelo)..." />
        {!loading && (opls.length > 0 || noComercial.linhas.length > 0 || !!noComercial.erro || vendoComercial || vendoAcompanhando || !!nLiberadas) && (
          <div className="acn-filtros" data-filtros-triagem>
            <Chips rotulo="Filtrar a triagem" ativo={filtroTriagem} onChange={setFiltroTriagem}
              itens={FILTROS_DO_PCP.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.titulo || undefined, contagem: f.id === 'todas' ? baseTriagem.length : f.id === 'acompanhando' ? nAcompanhando : nTriagem(f.id) }))} />
            {!vendoComercial && !vendoAcompanhando && <Chips rotulo="Ordem da triagem" ativo={ordemTriagem} onChange={setOrdemTriagem} itens={ORDENS_DO_PCP.map(o => ({ id: o.id, rotulo: o.rotulo }))} />}
          </div>
        )}
        {opsNovas.length > 0 && (
          <div className="acn-pcp-espaco" data-teste="ops-novas">
            <Faixa tom="info" acao={<Botao pequeno onClick={() => fetchAll(true)}>Atualizar a lista</Botao>}>
              {opsNovas.length === 1 ? '1 OP nova na triagem' : `${opsNovas.length} OPs novas na triagem`} ({opsNovas.map(o => o.opl).slice(0, 4).join(', ')}{opsNovas.length > 4 ? '…' : ''}).
            </Faixa>
          </div>
        )}
        <div className="sec-body acn-rolagem">
          {loading ? <div className="acn-empty">Carregando...</div> : vendoAcompanhando ? (
            <TabelaAcompanhando liberadas={liberadasNaBusca} erro={acompanhadas.erro} lendo={acompanhadas.lendo} diretas={diretasNaBusca} hoje={hoje} currentUser={currentUser} />
          ) : vendoComercial ? (
            <TabelaAguardandoComercial linhas={comercialNaBusca} erro={noComercial.erro} currentUser={currentUser} />
          ) : naTriagem.length === 0 ? (
            <div className="acn-empty">Nenhuma OP em triagem PCP.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>OP / Cliente</th><th>Veículo</th><th>Qtd</th><th>Tipo Projeto</th><th>Situação</th><th>Prazo</th><th>No PCP</th><th>Acoes</th>
              </tr></thead>
              <tbody>
                {(() => {
                  // Agrupa OPs desmembradas (mesmo numero base) numa unica
                  // linha "LOTE" colapsavel — mesmo padrao de EngenhariaTab.tsx.
                  const listaFiltrada = listaTriagem;
                  const basesJaRenderizadas = new Set();
                  const itens = [];
                  for (const o of listaFiltrada) {
                    const base = baseOplDe(o.opl);
                    const irmaos = naTriagem.filter(x => baseOplDe(x.opl) === base);
                    if (irmaos.length > 1) {
                      if (basesJaRenderizadas.has(base)) continue;
                      basesJaRenderizadas.add(base);
                      itens.push({ tipo: 'lote', base, irmaos: [...irmaos].sort((a,b) => sufixoNum(a.opl) - sufixoNum(b.opl)) });
                    } else {
                      itens.push({ tipo: 'single', row: o });
                    }
                  }
                  if (!itens.length) return (<tr><td colSpan={8} className="acn-centro acn-fraco">Nenhuma OP neste filtro{busca.trim() ? ' com essa busca' : ''}.</td></tr>);
                  // 15/12/2026 (Onda 1.1): vencidas primeiro, depois por prazo (ou "mais antigas no PCP"); no lote vale a unidade mais apertada; a pausada vai para o fim
                  const ordenados = ordenarTriagem(itens, (i) => (i.tipo === 'lote' ? i.irmaos! : [i.row!]), ordemTriagem);

                  const renderLinhaOpl = (o: Opl) => (
                    <tr key={o.id} className={isEnvioDireto(o) ? 'acn-linha-envio' : oplsNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                      <td>
                        <LinkOpl opl={o} currentUser={currentUser} />
                        <div className="acn-pcp-cliente" data-teste="cliente">{o.cliente_nome || '—'}</div>
                      </td>
                      <CelulaDoVeiculo o={o} />
                      <td><span className={(o.quantidade||1)>1 ? 'acn-txt-info' : 'acn-ajuda'}>{o.quantidade||1}</span></td>
                      <td className="acn-eng-tipo">{o.tipo_projeto}</td>
                      <td className="acn-pcp-situacao" data-teste="situacao">
                        <div className="acn-selos">
                          <Selo familia={FAMILIA_STATUS_PCP[o.status_geral] || 'neutro'} ponto={false}>{statusComQuemSepara(o.status_geral, o)}</Selo>
                          {o.status_bom !== 'BOM Liberado' && (nasceuNoTelecom(o)
                            ? <Selo familia="neutro" ponto={false} title="Rádio sem veículo: foi direto ao Telecom, sem BOM e sem passar pelo PCP">Sem BOM (Telecom)</Selo>
                            : <Selo familia="atencao" ponto={false}>Aguard. BOM</Selo>)}
                          {o.status_almox && <SeloKit o={o} />}
                          {(() => {
                            const r = resumoDoDesenvolvimento(desenv.pedidos, desenv.itens, String(o.id), hojeISO());
                            if (r) return <span data-teste="desenv-pcp"><Selo familia={r.atrasado ? 'erro' : 'info'} ponto={false} title={r.title}>{r.texto}</Selo></span>;
                            return pendenciasDe(o).some((p: Livre) => p.tipo === 'engenharia_desenvolvimento' && p.aberto)
                              ? <Selo familia="info" ponto={false} title="Pedido de desenvolvimento aberto na Engenharia: a OP segue, o kit sai com pendência">Desenv. pedido</Selo> : null;
                          })()}
                        </div>
                        {textoDoMotivoDoPcp(o.pcp_motivo_espera, o.pcp_motivo_obs) && (
                          <div className="acn-pcp-motivo" data-teste="motivo"><Selo familia="atencao" ponto={false}>Espera: {textoDoMotivoDoPcp(o.pcp_motivo_espera, o.pcp_motivo_obs)}</Selo></div>
                        )}
                        {textoDaBom(o) && <div className="acn-pcp-bom acn-fraco" data-teste="bom-por">{textoDaBom(o)}</div>}
                        <SeloDaEstrutura sinal={sinais.get(String(o.id))} />
                        {semPedido(o, comTerceiro.ids) && <div data-teste="terceiro-sem-pedido"><Selo familia="atencao" ponto={false} title={TITULO_DO_SELO}>{TEXTO_DO_SELO}</Selo></div>}
                        {o.status_geral === 'Em Espera PCP' && doEstoque.sinais.get(String(o.id)) && (() => { const r = resumoDoSinalDeEstoque(doEstoque.sinais.get(String(o.id))!, 'Em Espera PCP'); return <div data-teste="sinal-estoque-pcp"><Selo familia="erro" ponto={false} title={r.title}>{r.texto}</Selo></div>; })()}
                        <QueVoltouNaLinha o={o} resumo={devolucoes.get(String(o.id))} />
                      </td>
                      <CelulaDoPrazo prazo={o.data_prevista_entrega} />
                      <CelulaNoPcp horas={horasNoPcp(o)} />
                      <td className="acn-eng-celula-acoes">
                        <div className="acn-acoes-linha quebra">
                          {o.status_geral === 'Em Espera PCP' && (
                            <Botao variante={o.status_bom === 'BOM Liberado' ? 'secundario' : 'primario'} pequeno
                              title="Estrutura do veículo, perguntas do carro e BOM desta OP"
                              onClick={()=>setModalConfig({ ops: [o] })}>
                              {o.status_bom === 'BOM Liberado' ? 'REVER BOM' : 'CONFIGURAR'}
                            </Botao>
                          )}
                          {o.status_geral === 'Em Espera PCP' && (
                            <Botao variante={o.status_bom === 'BOM Liberado' ? 'primario' : 'secundario'} pequeno
                              title={o.status_bom === 'BOM Liberado' ? undefined : 'Configure a OP (BOM) antes de liberar o kiting'} onClick={()=>abrirKiting([o])}>
                              LIBERAR KITING
                            </Botao>
                          )}
                          {podeLiberar(o) && (
                            <Botao variante={o.status_almox==='Kit OK' ? 'primario' : 'secundario'} pequeno
                              onClick={()=>liberarProducaoUmaVez(o)}>
                              {o.status_almox==='Kit OK' ? 'LIBERAR PRODUCAO' : 'LIBERAR C/ PENDENCIA'}
                            </Botao>
                          )}
                          {prontoParaEmbalagem(o) && (
                            <Botao variante="primario" pequeno icone={mdiPackageVariantClosed}
                              title="OP de envio não passa por produção: vai para a embalagem no Almoxarifado"
                              onClick={()=>liberarEmbalagemUmaVez(o)}>
                              LIBERAR EMBALAGEM
                            </Botao>
                          )}
                          {o.status_geral === 'Aguardando Almox' && !o.status_almox && (
                            <Selo familia="neutro" ponto={false}>AGUARD. KITING</Selo>
                          )}
                          {o.status_almox === 'Falta de Material' && (
                            <Selo familia="erro" ponto={false}><Icone path={mdiCancel} size={13} /> FALTA MATERIAL</Selo>
                          )}
                          <MenuAcoes rotulo="Mais ações da OP" itens={[
                            { rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) },
                            { rotulo: 'Motivo da espera', icone: mdiClockOutline, titulo: 'Por que a OP está parada no PCP (aparece na fila e no histórico)',
                              onClick: () => abrirMotivo([o], `OP ${o.opl}`), oculto: !podeMarcarMotivo(o) },
                            { rotulo: 'Nova demanda para esta OP', icone: mdiPlus, onClick: () => { setPendingVinculoOP({ tipo:'op', id:String(o.id), descricao:`${o.opl} — ${o.cliente_nome||o.modelo||''}`.replace(/ — $/, '') }); setAba('demandas'); } },
                            { rotulo: 'Solicitar desenvolvimento à Engenharia', icone: mdiCogOutline, titulo: 'Item que nunca foi adaptado e precisa de projeto: pede à Engenharia, com esta OP anexada',
                              onClick: () => setModalDesenv({ ops: [o] }) },
                            { rotulo: 'Liberação parcial p/ Serralheria', icone: mdiWrenchOutline, titulo: 'Antecipar a parte metálica/estrutural sem esperar o resto',
                              onClick: () => setModalSerralheria(o), oculto: o.status_geral !== 'Em Espera PCP' || !!o.serralheria_status },
                            { rotulo: 'Puxar de volta para o PCP', icone: mdiTrayArrowUp, titulo: 'Enquanto o kit não começou, a OP volta para rever a BOM; se já começou, vira um pedido a quem está separando',
                              onClick: () => puxarUmaVez([o]), oculto: !podePuxarDeVolta(o, nasceuNoTelecom(o)) },
                            { rotulo: o.status_geral === 'Em Espera PCP' ? 'Devolver ao Comercial' : `Devolver ao ${nomeDeQuemSepara(o)}`, icone: mdiArrowULeftTop, perigo: true, onClick: () => { setModalDevolver(o); setObsDevolver(''); } },
                          ]} />
                        </div>
                      </td>
                    </tr>
                  );

                  return ordenados.map(item => {
                    if (item.tipo === 'single') return renderLinhaOpl(item.row!);

                    const { base, irmaos } = item as GrupoDeLote;
                    const expandido = !!lotesExpandidos[base];
                    const rep = irmaos[0];
                    const qtdEspera = irmaos.filter(o => o.status_geral === 'Em Espera PCP').length;
                    const qtdAguardAlmox = irmaos.filter(o => o.status_geral === 'Aguardando Almox').length;
                    const qtdProntoProducao = irmaos.filter(o => podeLiberar(o)).length;
                    const qtdProntoEmbalagem = irmaos.filter(o => prontoParaEmbalagem(o)).length;
                    const qtdOutros = irmaos.length - qtdEspera - qtdAguardAlmox - qtdProntoProducao - qtdProntoEmbalagem;
                    const qtdDevolvidas = irmaos.filter(o => devolucoes.has(String(o.id))).length;
                    return (
                      <React.Fragment key={base}>
                        <tr className="acn-linha-marca">
                          <td>
                            <LinkLote base={base} currentUser={currentUser} />
                            <div className="acn-eng-selo-linha">
                              <Selo familia="marca" ponto={false}>
                                LOTE — {irmaos.length} unidades
                              </Selo>
                              {lotePedidoIgual(irmaos)
                                ? <Selo familia="ok" ponto={false} title="Todas as unidades têm os mesmos itens vendidos: dá para tratar o lote como uma coisa só">carros iguais</Selo>
                                : <Selo familia="atencao" ponto={false} title="As unidades NÃO têm todas os mesmos itens vendidos — confira unidade por unidade">itens diferentes</Selo>}
                              <SeloFluxosDoLote unidades={irmaos} />
                            </div>
                            <div className="acn-pcp-cliente" data-teste="cliente">{new Set(irmaos.map(o => o.cliente_nome || '')).size > 1 ? 'vários clientes' : rep.cliente_nome || '—'}</div>
                          </td>
                          <td>—</td>
                          <td><span className="acn-txt-info">{irmaos.length}</span></td>
                          <td className="acn-eng-tipo">{rep.tipo_projeto}</td>
                          <td className="acn-pcp-situacao" data-teste="situacao">
                            <div className="acn-selos">
                              {qtdEspera > 0 && <Selo familia="atencao" ponto={false}>{qtdEspera} aguard. BOM/kiting</Selo>}
                              {qtdAguardAlmox > 0 && <Selo familia="info" ponto={false}>{qtdAguardAlmox} no Almox</Selo>}
                              {qtdProntoProducao > 0 && <Selo familia="ok" ponto={false}>{qtdProntoProducao} prontas p/ Produção</Selo>}
                              {qtdProntoEmbalagem > 0 && <Selo familia="ok" ponto={false}>{qtdProntoEmbalagem} prontas p/ Embalagem</Selo>}
                              {qtdOutros > 0 && <Selo familia="erro" ponto={false}>{qtdOutros} devolvida/retrabalho</Selo>}
                              {qtdDevolvidas > 0 && <Selo familia="erro" ponto={false} title="Unidades que já voltaram ao PCP alguma vez: abra o lote para ver o motivo de cada uma">{qtdDevolvidas} já devolvida(s)</Selo>}
                              {irmaos.filter(o => o.pcp_motivo_espera).length > 0 && <Selo familia="atencao" ponto={false} title="Abra o lote para ver o motivo de cada uma">{irmaos.filter(o => o.pcp_motivo_espera).length} com motivo de espera</Selo>}
                            </div>
                            <SeloDaEstruturaDoLote sinais={irmaos.map(o => sinais.get(String(o.id)))} />
                            {unidadesSemPedido(irmaos, comTerceiro.ids) > 0 && <div className="acn-pcp-estrutura" data-teste="terceiro-lote"><span className="acn-txt-atencao" title={TITULO_DO_SELO}>{fraseDoLote(unidadesSemPedido(irmaos, comTerceiro.ids))} (abra o lote)</span></div>}
                            {/* 16/11/2026 (pedido do usuário): "Ver N unidades" sai da coluna das Ações, que fica só com os botões de decisão, e fica sob os selos, que tinham espaço de sobra */}
                            <div className="acn-pcp-lote-ver">
                              <Botao variante="discreto" pequeno icone={expandido ? mdiChevronUp : mdiChevronDown} onClick={()=>setLotesExpandidos(s=>({...s,[base]:!expandido}))}>
                                {expandido ? 'Ocultar unidades' : `Ver ${irmaos.length} unidades`}
                              </Botao>
                            </div>
                          </td>
                          <CelulaDoPrazo prazo={prazoMaisApertado(irmaos)} />
                          <CelulaNoPcp horas={maiorTempoNoPcp(irmaos)} />
                          <td className="acn-eng-celula-acoes">
                            <div className="acn-acoes-linha quebra">
                              {qtdEspera > 0 && (
                                <Botao variante="secundario" pequeno icone={mdiClipboardTextOutline} disabled={processandoLote}
                                  title="Em lote: estrutura do veículo, perguntas do carro e BOM das unidades que ainda estão na triagem"
                                  onClick={()=>setModalConfig({ ops: irmaos.filter(x => x.status_geral === 'Em Espera PCP'), base })}>
                                  {/* 16/11/2026: igual à linha avulsa (REVER BOM × CONFIGURAR): com a BOM de todas as unidades na triagem já liberada, o botão é "rever"; textos curtos a pedido do usuário, para ganhar espaço (o "em lote" fica no balão) */}
                                  {irmaos.filter(x => x.status_geral === 'Em Espera PCP').every(x => x.status_bom === 'BOM Liberado') ? 'REVER' : 'CONFIGURAR'} ({qtdEspera})
                                </Botao>
                              )}
                              {qtdEspera > 0 && (
                                <Botao variante="primario" pequeno icone={mdiPackageVariantClosed} disabled={processandoLote} title="Libera o kiting de todas as unidades que ainda estão na triagem" onClick={()=>abrirKiting(irmaos.filter(x => x.status_geral === 'Em Espera PCP'), item as GrupoDeLote)}>
                                  KITING ({qtdEspera})
                                </Botao>
                              )}
                              {qtdProntoProducao > 0 && (
                                <Botao variante="primario" pequeno icone={mdiFactory} disabled={processandoLote} title="Libera a produção de todas as unidades do lote que estão prontas" onClick={()=>umaVez('lote-producao-' + (item as GrupoDeLote).base, liberarProducaoLote)(item as GrupoDeLote)}>
                                  PRODUÇÃO ({qtdProntoProducao})
                                </Botao>
                              )}
                              {qtdProntoEmbalagem > 0 && (
                                <Botao variante="primario" pequeno icone={mdiPackageVariantClosed} disabled={processandoLote} title="Libera a embalagem de todas as unidades do lote que estão prontas" onClick={()=>umaVez('lote-embalagem-' + (item as GrupoDeLote).base, liberarEmbalagemLote)(item as GrupoDeLote)}>
                                  EMBALAGEM ({qtdProntoEmbalagem})
                                </Botao>
                              )}
                              <MenuAcoes rotulo="Mais ações do lote" itens={[
                                { rotulo: `Devolver ao Comercial (${qtdEspera})`, icone: mdiArrowULeftTop, perigo: true, titulo: 'As unidades que estão na triagem voltam ao Comercial com um motivo só',
                                  onClick: () => setDevolverLote({ base, ops: irmaos.filter(x => x.status_geral === 'Em Espera PCP') }), oculto: !qtdEspera },
                                { rotulo: 'Motivo da espera', icone: mdiClockOutline, titulo: 'Por que as unidades que estão com o PCP estão paradas',
                                  onClick: () => abrirMotivo(irmaos.filter(podeMarcarMotivo), `lote ${base}`), oculto: !irmaos.some(podeMarcarMotivo) },
                                { rotulo: 'Puxar de volta para o PCP', icone: mdiTrayArrowUp, titulo: 'As unidades que estão no Almoxarifado voltam para rever a BOM (as que já começaram viram um pedido)',
                                  onClick: () => puxarUmaVez(irmaos.filter(x => podePuxarDeVolta(x, nasceuNoTelecom(x)))), oculto: !irmaos.some(x => podePuxarDeVolta(x, nasceuNoTelecom(x))) },
                                { rotulo: 'Resumo do lote', icone: mdiClipboardTextOutline, titulo: 'Resumo do lote como uma coisa só: etapas, valores e itens vendidos', onClick: () => setResumoLote({ base, irmaos }) },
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

      <OplMovimentadas setor="PCP" />
      </div>

      <div hidden={aba !== 'pendencias'}>
      {!oplsFalta.length && !oplsPendencia.length && semNada(!loading && pendenciasLidas, 'Nenhum material em falta e nenhuma pendência de fabricação ou compra.')}
      {/* ALERTA: MATERIAIS EM FALTA / COM PENDENCIA */}
      {oplsFalta.length > 0 && (
        <div className="sec-card" id="pcp-bloco-falta">
          <div className="sec-hdr acn-eng-hdr-erro">
            <span className="acn-alm-titulo">Alertas Almoxarifado — Materiais em Falta / Com Pendencia ({oplsFalta.length})
              <PilulaAcao acao={oplsFalta.filter(o => !foiAvisado(o)).length} textoAcao="para avisar" textoAcomp="com o Almoxarifado" /></span>
          </div>
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>OP</th><th>Veículo</th><th>Tipo Projeto</th><th>Situacao</th>
                <th>Detalhamento da Pendencia / Falta</th><th>Resp. Almox</th><th>Data Apontamento</th><th>Acao</th>
              </tr></thead>
              <tbody>
                {oplsFalta.map(o => (
                  <tr key={o.id} className={o.status_almox==='Falta de Material' ? 'acn-linha-alerta' : 'acn-linha-envio'}>
                    <td><strong className="acn-txt-erro">{o.opl}</strong></td>
                    <td className="acn-eng-veic">
                      <VeiculoOuEnvio o={o} />
                    </td>
                    <td className="acn-eng-tipo">{o.tipo_projeto}</td>
                    <td>
                      <Selo familia={o.status_almox==='Falta de Material' ? 'erro' : 'atencao'} ponto={false}>
                        {o.status_almox}
                      </Selo>
                    </td>
                    <td className="acn-texto-medio"><span className="acn-txt-erro">{o.obs_almox || '—'}</span>
                      {(() => { const ag = textoDoAguardando(doEstoque.aguardando.get(String(o.opl)) || []); return ag ? <div data-teste="aguardando-pc-pcp"><Selo familia={ag.atrasado ? 'erro' : 'info'} ponto={false} title={ag.title}>{ag.texto}</Selo></div> : null; })()}
                    </td>
                    <td>{o.responsavel_almox || '—'}</td>
                    <td>{fmtDtHr(o.data_kiting)}</td>
                    <td>
                      <div className="acn-acoes-linha">
                        {foiAvisado(o) ? <Selo familia="atencao" ponto={false}>Almoxarifado avisado</Selo> : (
                          <Botao variante="primario" pequeno title="Avisa o Almoxarifado, que confere e fecha o kit"
                            onClick={()=>sanarPendenciaPCPUmaVez(o)}>
                            PENDÊNCIA SANADA
                          </Botao>
                        )}
                        <MenuAcoes rotulo="Mais ações da OP" itens={[{ rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) }]} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PENDÊNCIAS DE FABRICAÇÃO/COMPRA — checklist até 100%
          o ▾/▸ e o mostra/esconde do corpo são só do collapse global (clique em
          qualquer .sec-hdr, ver DashboardTab.tsx) — um estado próprio aqui
          brigava com ele e o painel nunca aparecia, mesmo com dado carregado
          (achado em 23/09/2026: o botão "Liberar" nunca esteve acessível). */}
      {oplsPendencia.length > 0 && (
        <div className="sec-card" id="pcp-bloco-pendencias">
          <div className="sec-hdr acn-alm-hdr-atencao">
            <span className="acn-alm-titulo"><Icone path={mdiToolboxOutline} size={16} /> Pendências de fabricação/compra ({oplsPendencia.length})
              <PilulaAcao acao={nPendenciasLiberar} textoAcao="OP(s) para você liberar" textoAcomp="só aguardando os setores" /></span>
          </div>
          <div className="sec-body">
            <div className="acn-ajuda acn-alm-espaco">
              Cada pendência fecha em três etapas: o setor conclui, o Almoxarifado confirma o recebimento
              e o PCP libera para a produção. O pedido de desenvolvimento fecha em duas: a Engenharia entrega e o PCP libera.
              A produção não conclui a OP enquanto faltar alguma.
            </div>
            {/* as OPs em que o PCP pode liberar algo agora vêm primeiro */}
            {[...oplsPendencia].sort((a, b) => Number(pcpLibera(b)) - Number(pcpLibera(a))).map(o => (
              <div key={o.id} className="acn-alm-pend">
                <div className="acn-alm-pend-titulo">
                  <LinkOpl opl={o} currentUser={currentUser} />
                  <span className="acn-ajuda">{o.cliente_nome || '—'} · {statusComQuemSepara(o.status_geral, o)}</span>
                </div>
                <ChecklistPendencias op={o} vinculos={(pendPorOp.get(String(o.id)) || []).map((p: Livre) => ({ ...p, grupo: 'demanda' }))}
                  modo="pcp" currentUser={currentUser} compacto
                  onMudou={() => carregarPendenciasAbertas()} />
              </div>
            ))}
          </div>
        </div>
      )}

      </div>

      <div hidden={aba !== 'reposicao'}>
      {!solicitacoesAlmox.length && !oplsSerralheria.length && semNada(!loading, 'Nenhuma reposição esperando a sua liberação e nenhuma liberação parcial de Serralheria em andamento.')}
      {/* LIBERAÇÃO DE REPOSIÇÃO DO ALMOXARIFADO — vira OFI (fabricação interna)
          ou pedido de Compras, conforme o item, assim que liberado aqui.
          Subiu para logo abaixo do "material em falta" na Etapa 9 (30/09/2026): os dois são sempre
          trabalho do PCP, e ficavam depois dos blocos que só acompanham. */}
      {solicitacoesAlmox.length > 0 && (
        <div className="sec-card" id="pcp-bloco-reposicao">
          <div className="sec-hdr acn-alm-hdr-atencao">
            <span className="acn-alm-titulo"><Icone path={mdiPackageVariantClosed} size={16} /> Reposição de Estoque — Aguardando Liberação PCP ({solicitacoesAlmox.length})
              <PilulaAcao acao={solicitacoesAlmox.length} textoAcao="para liberar" textoAcomp="" /></span>
          </div>
          <div className="sec-body acn-alm-solic-corpo">
            {solicitacoesAlmox.map((sol) => (
              <div key={sol.id} className="acn-alm-solic">
                <div className="acn-alm-solic-texto">
                  <strong>{sol.item_nome}</strong> — {sol.quantidade}
                  {sol.motivo && <div className="acn-ajuda">{sol.motivo}</div>}
                  {sol.vinculo_descricao && <div className="acn-sub-info"><Icone path={mdiLinkVariant} size={12} /> {sol.vinculo_descricao}</div>}
                  <div className="acn-ajuda">Solicitado por {sol.criado_por_nome || '—'}</div>
                </div>
                <Botao variante="primario" pequeno icone={liberandoSolic === sol.id ? undefined : mdiCheckCircleOutline}
                  onClick={() => umaVez('solicitacao-' + sol.id, liberarSolicitacaoAlmox)(sol)} disabled={liberandoSolic === sol.id}>
                  {liberandoSolic === sol.id ? '...' : 'Liberar'}
                </Botao>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTROLE DE LIBERAÇÃO PARCIAL — SERRALHERIA (Engenharia antecipa a
          parte metálica/estrutural sem esperar o resto do BOM; aparece aqui
          mesmo antes de "Em Espera PCP", trilha independente do status_geral) */}
      {oplsSerralheria.length > 0 && (
        <div className="sec-card" id="pcp-bloco-serralheria">
          <div className="sec-hdr acn-pcp-hdr-marca">
            <span className="acn-alm-titulo"><Icone path={mdiWrenchOutline} size={16} /> Controle de Serralheria — Liberação Parcial ({oplsSerralheria.length})
              <PilulaAcao acao={nSerralheriaSanar} textoAcao="para sanar" textoAcomp="só aguardando a Serralheria terminar" /></span>
          </div>
          <div className="sec-body acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr>
                  <th>OP</th><th>Veículo</th><th>Cliente</th><th>Status Geral</th><th>Serralheria</th><th>Ação</th>
                </tr></thead>
                <tbody>
                  {/* as que pedem "sanar" primeiro (a ordem de chegada se mantém dentro de cada grupo) */}
                  {[...oplsSerralheria].sort((a, b) => Number(serralheriaPedeSanar(b)) - Number(serralheriaPedeSanar(a))).map(o => (
                    <tr key={o.id} className={o.serralheria_status==='Concluido' ? undefined : 'acn-linha-marca'}>
                      <td><strong className="acn-alm-lote">{o.opl}</strong></td>
                      <td className="acn-eng-veic">
                        <VeiculoOuEnvio o={o} semPlaca />
                      </td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td><span className="acn-ajuda">{statusComQuemSepara(o.status_geral, o)}</span></td>
                      <td>
                        <Selo familia={o.serralheria_status==='Concluido' ? 'ok' : 'marca'} ponto={false}>
                          {o.serralheria_status==='Concluido'
                            ? <><Icone path={mdiCheckCircleOutline} size={13} /> Concluída</>
                            : <><Icone path={mdiWrenchOutline} size={13} /> Em Serralheria</>}
                        </Selo>
                      </td>
                      <td>
                        <div className="acn-acoes-linha">
                          {o.serralheria_status==='Concluido' ? (
                            <Botao variante="primario" pequeno icone={sanandoSerralheria===o.id ? undefined : mdiCheckCircleOutline} disabled={sanandoSerralheria===o.id}
                              onClick={()=>umaVez('serralheria-' + o.id, sanarPendenciaSerralheria)(o)}>
                              {sanandoSerralheria===o.id ? '...' : 'SANAR PENDÊNCIA'}
                            </Botao>
                          ) : (
                            <span className="acn-ajuda">Aguardando Serralheria terminar</span>
                          )}
                          <MenuAcoes rotulo="Mais ações da OP" itens={[{ rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) }]} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
          </div>
        </div>
      )}

      </div>

      <div hidden={aba !== 'envio'}>
      {!enviosDiretos.length && semNada(!loading, 'Nenhuma OP de envio direto na triagem.')}
      {/* ENVIO DIRETO ALERT */}
      {opls.filter(isEnvioDireto).length > 0 && (
        <div className="sec-card" id="pcp-bloco-envio">
          <div className="sec-hdr acn-alm-hdr-atencao">
            <span className="acn-alm-titulo"><Icone path={mdiTrayArrowUp} size={16} /> Itens de Envio Direto — Sem Linha de Producao ({opls.filter(isEnvioDireto).length})
              <PilulaAcao acao={nEnvioEmbalar} textoAcao="pronta(s) para embalar" textoAcomp="só aguardando o Almoxarifado" /></span>
            <Selo familia="atencao" ponto={false}>
              Apenas separacao Almox + Chicotes / Serralheria / Lab se necessario
            </Selo>
          </div>
          <div className="sec-body acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr>
                <th>Data</th><th>OP</th><th>Cliente</th><th>Tipo</th><th>Kit Almox</th><th>Pendencia</th><th>Prev. Entrega</th><th>Acoes</th>
              </tr></thead>
              <tbody>
                {opls.filter(isEnvioDireto).map(o => (
                  <tr key={o.id} className="acn-linha-envio">
                    <td>{fmtDt(o.data_entrada)}</td>
                    <td>
                      <strong>{o.opl}</strong>
                      <div><Selo familia="atencao" ponto={false}>ENVIO DIRETO</Selo></div>
                    </td>
                    <td>{o.cliente_nome || '—'}</td>
                    <td className="acn-eng-tipo">{o.tipo_projeto}</td>
                    <td><SeloKit o={o} /></td>
                    <td className="acn-texto-medio"><span className={o.obs_almox ? 'acn-txt-erro' : undefined}>{o.obs_almox || '—'}</span></td>
                    <td>{fmtDt(o.data_prevista_entrega)}</td>
                    <td>
                      <div className="acn-acoes-linha quebra">
                        {prontoParaEmbalagem(o) && (
                          <Botao variante="primario" pequeno icone={mdiPackageVariantClosed}
                            title="Kit conferido: segue para o Almoxarifado pesar, medir, embalar e abrir a cotação de frete"
                            onClick={()=>liberarEmbalagemUmaVez(o)}>
                            LIBERAR EMBALAGEM
                          </Botao>
                        )}
                        {o.status_geral === 'Aguardando Almox' && (
                          <span className="acn-ajuda">{nomeDeQuemSepara(o)} {nomeDeQuemSepara(o).includes(' e ') ? 'separam' : 'separa'} e embala{nomeDeQuemSepara(o).includes(' e ') ? 'm' : ''}</span>
                        )}
                        <MenuAcoes rotulo="Mais ações da OP" itens={[{ rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) }, { rotulo: 'Nova demanda para esta OP', icone: mdiPlus, onClick: () => { setPendingVinculoOP({ tipo:'op', id:String(o.id), descricao:`${o.opl} — ${o.cliente_nome||o.modelo||''}`.replace(/ — $/, '') }); setAba('demandas'); } }]} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      </div>

      <div hidden={aba !== 'demandas'}>
      <DemandaAvulsaPanel currentUser={currentUser} setor="PCP" setoresDestino={['PCP', ...SETORES]}
        abrirComVinculo={pendingVinculoOP} onAbrirComVinculoConsumido={() => setPendingVinculoOP(null)}
        onContagem={setNDemandas} aoAbrirPorRecado={() => setAba('demandas')} />
      <DemandaFooter setor="PCP" />
      </div>

      {modalKiting && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro acn-pcp-kiting" role="dialog" aria-label="Liberar kiting">
            <div className="acn-modal-cab">
              <span className="modal-title">
                Liberar kiting — {modalKiting.grupo ? `${modalKiting.grupo.base} (${modalKiting.ops.length} OPs)` : modalKiting.ops[0].opl}
              </span>
            </div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="acn-ajuda">
                {modalKiting.ops.length > 1 ? `${modalKiting.ops.length} unidades vão` : 'A OP vai'} para o Almoxarifado separar o kit.
              </div>
              {previaKiting && <PreviaDoKitingTela previa={previaKiting} />}
              {procurandoFab && !sugestaoFab && <div className="acn-ajuda" data-teste="procurando-fabricacao">Procurando o que desta OP é fabricado aqui dentro…</div>}
              {sugestaoFab && (
                <div className="acn-quadro">
                  <div className="acn-quadro-titulo">
                    <Icone path={mdiFactory} size={14} /> {sugestaoFab.achados.length} item(ns) desta OP são fabricados aqui dentro
                  </div>
                  <div className="acn-ajuda">
                    Encontrados na {sugestaoFab.origem}. <strong>Marque só o que precisa ser fabricado</strong> —
                    o que já tem no estoque não precisa de demanda. Sem marcar nada, nenhuma demanda é aberta.
                  </div>
                  {/* Etapa 10 (30/09/2026): marcar vários de uma vez. Continua sendo um clique da pessoa — nada vem marcado sozinho. */}
                  {(() => {
                    const achados = sugestaoFab.achados;
                    const todos = achados.map((_: unknown, i: number) => i);
                    const setoresDaLista = SETORES_FABRICACAO.filter(s => achados.some((a: Livre) => a.setor === s));
                    return (
                      <div data-kiting-acoes className="acn-acoes-linha quebra">
                        <span data-kiting-contagem className="acn-txt-info">
                          {fabPedidos.size} de {achados.length} marcados
                        </span>
                        {todos.some((i: number) => !fabPedidos.has(i)) && (
                          <Botao pequeno icone={mdiCheckboxMarkedOutline} onClick={() => aplicarSugestoes(todos, true)}>Marcar todos ({achados.length})</Botao>
                        )}
                        {setoresDaLista.length > 1 && setoresDaLista.map(s => {
                          const doSetor = todos.filter((i: number) => achados[i].setor === s);
                          if (doSetor.every((i: number) => fabPedidos.has(i))) return null;
                          return <Botao key={s} pequeno icone={mdiCheckboxMarkedOutline} onClick={() => aplicarSugestoes(doSetor, true)}>Todos de {s} ({doSetor.length})</Botao>;
                        })}
                        {fabPedidos.size > 0 && (
                          <Botao pequeno variante="discreto" icone={mdiCheckboxBlankOutline} onClick={() => aplicarSugestoes(todos, false)}>Desmarcar todos</Botao>
                        )}
                      </div>
                    );
                  })()}
                  {sugestaoFab.achados.map((a: Livre, i: number) => (
                    <label key={`${a.item_id}-${i}`} className="acn-pcp-sugestao">
                      <input type="checkbox" checked={fabPedidos.has(i)} onChange={() => alternarSugestao(a, i)} />
                      <span>
                        <span className="acn-pcp-setor">{a.setor}</span> · {a.nome}
                        <span className="acn-ajuda"> — {a.quantidade}{modalKiting.ops.length > 1 ? ' por OP' : ''}</span>
                        {(() => {
                          if (!previaKiting || 'erro' in previaKiting) return null;
                          const aberta = demandaAbertaDoItem(previaKiting, String(a.item_id), modalKiting.ops.map((o: Opl) => String(o.id)));
                          if (aberta) return <> <Selo familia="erro" ponto={false}>já tem demanda aberta: {aberta}</Selo></>;
                          return vaiSerPedidoSozinho(previaKiting, String(a.item_id)) ? <> <Selo familia="erro" ponto={false}>o sistema já vai pedir: não precisa marcar</Selo></> : null;
                        })()}
                      </span>
                    </label>
                  ))}
                  <div className="acn-ajuda">
                    Quando o estoque estiver controlado, o sistema vai marcar sozinho só o que faltar para esta OP.
                  </div>
                </div>
              )}
              <FabricacaoInternaEditor valor={fabKiting} onChange={setFabKiting} qtdOps={modalKiting.ops.length}
                pinturaSlot={<PinturaCampos valor={pinturaKiting} onChange={(v: Livre) => setPinturaKiting(p => ({ ...p, ...v }))} />} />
            </div>
            <div className="acn-modal-rodape acn-sac-rodape">
              <Botao variante="primario" disabled={liberandoKiting} onClick={confirmarKiting}>
                {liberandoKiting ? 'Liberando...' : temFabricacao(fabKiting) ? 'LIBERAR KITING E ABRIR DEMANDAS' : 'LIBERAR KITING'}
              </Botao>
              <Botao disabled={liberandoKiting} onClick={()=>setModalKiting(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}

      {modalVer && <OplDetalheModal opl={modalVer} onClose={()=>setModalVer(null)} currentUser={currentUser} />}
      {modalMotivo && (
        <div className="modal-overlay">
          <div className="modal-box acn-modal-cadastro" role="dialog" aria-label="Motivo da espera">
            <div className="acn-modal-cab"><span className="modal-title">Motivo da espera — {modalMotivo.titulo}</span></div>
            <div className="acn-modal-corpo acn-form-cheio">
              <div className="form-group">
                <label className="acn-label" htmlFor="pcp-motivo">Por que a OP está parada no PCP? *</label>
                <select id="pcp-motivo" className="acn-input" value={motivoCod} onChange={e => setMotivoCod(e.target.value)}>
                  <option value="">Escolha…</option>
                  {MOTIVOS_DE_ESPERA_DO_PCP.map(m => <option key={m.id} value={m.id}>{m.rotulo}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label" htmlFor="pcp-motivo-obs">{motivoCod === 'outro' ? 'O que está segurando a OP? *' : 'Detalhe (opcional)'}</label>
                <input id="pcp-motivo-obs" className="acn-input" maxLength={200} value={motivoObs} onChange={e => setMotivoObs(e.target.value)} />
              </div>
              <p className="acn-ajuda">O motivo vale enquanto a OP está nesta etapa: ao seguir, ele sai sozinho.</p>
            </div>
            <div className="acn-modal-rodape">
              <Botao variante="primario" onClick={() => { void salvarMotivo(motivoCod); }}>Salvar motivo</Botao>
              {modalMotivo.ops.some(o => o.pcp_motivo_espera) && <Botao onClick={() => { void salvarMotivo(null); }}>Tirar o motivo</Botao>}
              <Botao onClick={() => setModalMotivo(null)}>Cancelar</Botao>
            </div>
          </div>
        </div>
      )}
      {resumoLote && <ResumoLoteOpl currentUser={currentUser} base={resumoLote.base} irmaos={opls.filter(x => baseOplDe(x.opl) === resumoLote.base)} onClose={() => setResumoLote(null)} onAbrirUnidade={(u: Opl) => { setResumoLote(null); setModalVer(u); }} />}

      {/* MODAL DEVOLVER — OP ainda na triagem volta ao Comercial (faltam dados); OP que já passou pelo kiting volta ao Almoxarifado (refazer o kit).
          Desde a Etapa 18e (13/10/2026) não há mais "devolver à Engenharia": ela não recebe OP. */}
      {devolverLote && (
        <ModalDevolverLote base={devolverLote.base} ops={devolverLote.ops} currentUser={currentUser}
          onClose={() => setDevolverLote(null)} onFeito={() => { setDevolverLote(null); fetchAll(); }} />
      )}
      {modalDevolver && (
        <ModalDevolverOp opl={modalDevolver} setorOrigem="PCP" currentUser={currentUser}
          destinos={modalDevolver.status_geral === 'Em Espera PCP' ? ['comercial'] : ['almox']}
          onClose={() => setModalDevolver(null)} onFeito={() => { setModalDevolver(null); setObsDevolver(''); fetchAll(); }} />
      )}

      {/* CONFIGURAR A OP — estrutura, perguntas do carro e BOM (Etapa 18b); salvar não muda a etapa da OP */}
      {modalConfig && (
        <ModalConfigurarOp ops={modalConfig.ops} base={modalConfig.base} currentUser={currentUser} devolucoes={devolucoes}
          onClose={() => setModalConfig(null)}
          onPedido={() => fetchAll()}
          onSalvo={(salvas: unknown, completo: unknown) => { esquecerSinaisDaEstrutura(); setVersaoSinais(v => v + 1); fetchAll(); if (completo) setModalConfig(null); }} />
      )}
      {modalDesenv && (
        <ModalSolicitarDesenvolvimento ops={modalDesenv.ops} base={modalDesenv.base} currentUser={currentUser}
          onClose={() => setModalDesenv(null)} onEnviado={() => { setModalDesenv(null); fetchAll(); }} />
      )}
      {modalSerralheria && (
        <ModalLiberacaoParcialSerralheria opl={modalSerralheria} currentUser={currentUser}
          onClose={() => setModalSerralheria(null)}
          onFeito={() => { setModalSerralheria(null); fetchAll(); }} />
      )}
    </div>
  );
}
