// Fretes da Logística — o quadro (pedido do usuário em 02/12/2026).
// A aba Fretes (cotação de transportadoras e acompanhamento até a entrega) era uma tabela dentro de LogisticaTab.tsx; agora é um QUADRO em colunas (Em cotação → Aguardando aprovação →
// Em trânsito → Entregue), com a visão em lista ao lado, filtro de entrada e saída (inbound e outbound), busca, os números do topo e selos que dizem o que falta em cada frete.
// O painel saiu de LogisticaTab.tsx para este arquivo; a regra de cada passo (escolher a transportadora, aprovar por nível, confirmar o canhoto, liberar a OP quando o frete sai) é a de sempre,
// e o `status` gravado em `pcp_fretes` não mudou. O que mudou nas gravações: toda mudança de etapa só vale se o frete ainda está na etapa que a tela mostrava e a linha devolvida é conferida
// (duas pessoas olhando o mesmo quadro não passam o mesmo frete duas vezes, e "ok, 0 linhas" deixou de parecer que gravou).
// As regras do quadro (coluna, selos, filtros, ordem, números) estão em FretesQuadro.ts; as peças de tela, em FretesQuadroTela.tsx; a janela "Novo frete", em FretesNovo.tsx.
import { escHtml } from './EscaparHtml';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mdiAlertOutline, mdiCalendarOutline, mdiCheck, mdiClockOutline, mdiClose, mdiContentCopy, mdiContentSaveOutline, mdiChevronDown, mdiChevronUp, mdiLightbulbOnOutline, mdiLink, mdiLinkVariant, mdiMapMarkerOutline, mdiOpenInNew, mdiPaperclip, mdiPencilOutline, mdiPlus, mdiRefresh, mdiTrashCanOutline, mdiTrayArrowDown, mdiTrayArrowUp, mdiTruckFastOutline } from '@mdi/js';
import { bancoLogistica as supabase } from './banco';
import { SeriaisDaCarga } from './SeriaisDaCarga';
import type { Database } from './banco/tipos.logistica';
import type { FreteLog, CotacaoFrete, AlcadaFrete, AprovacaoFrete, Livre } from './LogisticaTipos';
import { anexarValoresDosFretes, anexarValoresDoFrete, anexarValoresDasCotacoesDeFrete, anexarValoresDasAprovacoesDeFrete, valorDaCotacaoOuNulo, AVISO_SEM_VALOR_DO_FRETE } from './FreteValores';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { explicarErroDoBanco } from './ErroDoBanco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { acharAproveitamentos } from './AproveitamentoFrete';
import { logChange, useUnreadMap, useMarkAsRead } from './AuditSystem';
import { resolverMencoesRespondidas } from './MencaoTextarea';
import { confirmar, pedirTexto, mostrarAviso } from './Feedback';
import { hojeISO, Botao, Chips, Selo, Faixa } from './Interface';
import { BarraVn, BuscaVn, LinhaVn, ParteVn, TelaVn, VisaoVn } from './VisualNovo';   // visual novo (etapa 12, 25/12/2026)
import { JanelaVn } from './VisualNovoJanela';
import { useCelular } from './Celular';
import { freteComOutroEndereco, destinoDoFrete } from './MudancaDeVenda';
import type { ItemMenu } from './Interface';
import Icone from './Icone';
import { liberarOpQuandoOFreteSai, freteSemEntrega, rotuloSemEntrega, explicacaoSemEntrega } from './FreteDaOp';
import { podeVerValores, ehAdminOuGerente } from './utils/permissoes';
import { CampoMoeda } from './CampoMoeda';
import { numeroOuNulo } from './LerValor';
import { anexarValoresDaOp } from './OpValores';
import { documentoDaOp, valorDaNfDaOp, formatarDocumento, erroDoDocumentoDoCliente, RODAPE_DA_ORIGEM } from './ClienteDocumentoOp';
import { lerClientesDasOps, gravarDocumentoDaOp, pedirDocumentoAoVendedor } from './ClienteDocumentoOpDados';   // 27/11/2026: CPF/CNPJ do cliente e valor da NF-e na janela do frete
import { intervaloVisivel } from './IntervaloVisivel';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { useRegistroNoEndereco, lerPorCodigo, copiarLinkDoRegistroComAviso } from './RegistroNoEndereco';
import { copiarTexto } from './CopiarTexto';
import { lerPaginado } from './LerPaginado';
import { colunasDoQuadro, COLUNA_DOS_CANCELADOS, DIRECOES, DIRECOES_VALIDAS, FILTROS_DO_QUADRO, FILTROS_VALIDOS, dataBR, diaDe, estaEmAberto, estaNaJanelaDoQuadro, freteCombinaComABusca, idDaCotacaoMaisBarata, passaNaDirecao, passaNoFiltro, passoAte, resumoDoQuadro, selosDoFrete, situacaoDoFrete, textoParaPedirCotacao, ehDeSaida } from './FretesQuadro';
import type { ContextoDoFrete, FiltroDoQuadro, NivelPendente, SituacaoDoFrete } from './FretesQuadro';
import { EtapasDoFrete, ListaDosFretes, QuadroDeFretes, ResumoDosFretes, TabelaDeFretes, TagDoSentido } from './FretesQuadroTela';
import { NovoFreteModal } from './FretesNovo';
import { lerRetiradasEOps } from './RetiradasDados';   // 4.6 (15/12/2026): coleta combinada e carga retirada
import type { RetiradasLidas } from './RetiradasDados';
import { montarLinhas, resumoDasRetiradas, selosDaRetirada } from './Retiradas';
import type { RetiradaLida } from './Retiradas';
import { paraFreteDaRetirada, RetiradaDoFrete, RetiradasDaLogistica, visaoDasRetiradas } from './RetiradasTela';
import { previsaoPelaCotacao, rastreioParaGravar } from './FretePrazoDaCotacao';   // 4.5 (15/12/2026)
// 11/12/2026: saída conjunta (OPs de envio que saem no mesmo dia): o frete da OP do grupo fica "Pronto para sair" e sai com o grupo
import { membrosDoGrupo, prontidaoDaSaida, seloDoFreteNaSaida, statusAoLiberarOFrete, STATUS_PRONTO_PARA_SAIR, type SaidaConjunta } from './SaidaConjunta';
import { grupoAbertoDaOp, lerSaidaPorId, lerSaidasAbertas } from './SaidaConjuntaDados';
import { registrarSaidaComPergunta, SaidasConjuntasNaLogistica } from './SaidaConjuntaTela';
import type { UsuarioLogado } from './UsuarioLogado';
import { codigoDaEmpresa, rotuloDaEmpresa } from './Empresas';
import type { Opl } from './OpTipo';
import './terceiros.css';
import './visual-novo-pcp.css';
import './visual-novo-adaptacao.css';
import './visual-novo-terceiros.css';
import './visual-novo-fretes.css';

type FreteAtualizacao = Database['public']['Tables']['pcp_fretes']['Update'];
const VAZIO_COTACAO_FRETE = { transportadora_nome: '', valor: '', condicao_pagamento: '', prazo_entrega: '' };
const VISOES_VALIDAS = ['quadro', 'lista', 'tabela', 'retiradas'];   // 25/12/2026: "lista" passou a ser a lista com o frete ao lado; a de antes, com todas as colunas, é "tabela"

async function uploadArquivoFrete(file: File, pasta: string): Promise<{ url: string; nome: string; error?: string }> {
  const nomeLimpo = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const path = `${pasta}/${Date.now()}_${nomeLimpo}`;
  // bucket privado (plano do bucket privado, B1, 26/11/2026): o banco guarda "privado:<caminho>"
  const { valor, erro } = await enviarArquivoPrivado(path, file, file.type || undefined);
  if (erro || !valor) return { url: '', nome: '', error: explicarErroDeEnvio(erro, file) };
  return { url: valor, nome: file.name };
}


export default function FretesPanel({ currentUser, abas }: { currentUser: UsuarioLogado; /** as abas da Logística, desenhadas por quem a chama */ abas?: React.ReactNode }) {
  const celular = useCelular();
  const [escolhido, setEscolhido] = useState<string | null>(null);   // o frete aberto ao lado, na Lista
  const [verAproveitamento, setVerAproveitamento] = useState(false);
  const [, redesenhar] = useState(0);   // a visão das Retiradas (Lista ou Tabela) mora no navegador; trocar redesenha a moldura
  const [fretes, setFretes] = useState<FreteLog[]>([]);
  const { naoLidoSet: fretesNaoLidos } = useUnreadMap('pcp_fretes', fretes.map((f)=>f.id), currentUser);
  const [pedidosCompra, setPedidosCompra] = useState<Livre[]>([]);
  const [loading, setLoading] = useState(false);
  const [lido, setLido] = useState(false);                                  // a primeira leitura terminou (com ou sem erro)
  const [erroDeLeitura, setErroDeLeitura] = useState<string | null>(null);   // leitura recusada: o quadro mantém o que já tinha e diz (nunca "nenhum frete")
  const [cotacoesPorFrete, setCotacoesPorFrete] = useState<Map<string, number> | null>(new Map());   // null = leitura recusada
  const [aprovacoesPendentes, setAprovacoesPendentes] = useState<Map<string, NivelPendente> | null>(new Map());   // null = leitura recusada
  const [saidas, setSaidas] = useState<{ lista: SaidaConjunta[]; erro: string }>({ lista: [], erro: '' });   // saídas conjuntas abertas (11/12/2026)
  const [retiradasLidas, setRetiradasLidas] = useState<RetiradasLidas>({ retiradas: [], ops: new Map(), erro: '', erroOps: '' });   // coleta combinada e carga retirada (4.6, 15/12/2026)
  const [registrandoSaida, setRegistrandoSaida] = useState(false);
  const [novoAberto, setNovoAberto] = useState<false | 'inbound' | 'outbound'>(false);
  const [busca, setBusca] = useState('');
  const [mostrarAntigos, setMostrarAntigos] = useState(false);
  const [dicaDoPasso, setDicaDoPasso] = useState('');   // o que a janela diz quando foi aberta por um cartão solto numa coluna
  // O que fica no endereço (`#/logistica/fretes?direcao=outbound&visao=lista`): o F5, o Voltar e um link colado trazem a mesma visão
  const [visao, setVisao] = useFiltroNoEndereco({ tela: 'logistica', chave: 'visao', padrao: 'quadro', aba: 'fretes', validar: v => VISOES_VALIDAS.includes(v) });
  const [direcao, setDirecao] = useFiltroNoEndereco({ tela: 'logistica', chave: 'direcao', padrao: 'todas', aba: 'fretes', validar: v => DIRECOES_VALIDAS.includes(v) });
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'logistica', chave: 'filtro', padrao: 'todos', aba: 'fretes', validar: v => FILTROS_VALIDOS.includes(v) });
  const montada = useRef(true);
  useEffect(() => { montada.current = true; return () => { montada.current = false; }; }, []);   // o modo de desenvolvimento monta, desmonta e monta de novo: a marca precisa voltar a true
  const abrirModalFreteRef = useRef<(f: FreteLog, dica?: string) => Promise<void>>(async () => {});   // o efeito da Menção (monta uma vez) chama a versão de agora

  const [modalFrete, setModalFrete] = useState<FreteLog | null>(null);
  const marcarComoLidoFrete = useMarkAsRead('pcp_fretes', modalFrete?.id, currentUser);
  const fecharModalFrete = () => { marcarComoLidoFrete(); setModalFrete(null); setEditEmb(null); setDicaDoPasso(''); setNovaPrevista(null); };
  const [novaPrevista, setNovaPrevista] = useState<string | null>(null);   // a data nova no campo "Reprogramar entrega" (null = não está reprogramando)
  const [salvandoPrevista, setSalvandoPrevista] = useState(false);
  // Edição da embalagem do frete (pedido do usuário em 15/10/2026): o Almoxarifado grava volumes, peso e medidas ao embalar,
  // e quando uma medida ficava em branco não havia onde corrigir depois. null = não está editando.
  const [editEmb, setEditEmb] = useState<Livre | null>(null);
  const [opDoFrete, setOpDoFrete] = useState<Opl | null>(null);   // a OP ligada ao frete aberto (para avisar se ela é FOB)
  // 27/11/2026 (pedido do Financeiro): a cotação precisa do CPF/CNPJ do cliente e do valor da NF-e; saem da OP ligada ao frete (valor da NF-e = valor total da OP)
  const [clientesDaOp, setClientesDaOp] = useState<Livre[]>([]);
  const [erroDadosDaOp, setErroDadosDaOp] = useState('');
  const [docDigitado, setDocDigitado] = useState('');
  const [ocupadoDoc, setOcupadoDoc] = useState('');
  const docDaOp = opDoFrete ? documentoDaOp(opDoFrete, clientesDaOp) : null;
  const valorNfDaOp = opDoFrete ? valorDaNfDaOp(opDoFrete) : null;
  const [salvandoEmb, setSalvandoEmb] = useState(false);
  const [cotacoes, setCotacoes] = useState<CotacaoFrete[]>([]);
  const [loadingCotacoes, setLoadingCotacoes] = useState(false);
  const [novaCotacao, setNovaCotacao] = useState({ ...VAZIO_COTACAO_FRETE });
  const [novoAnexoCotacao, setNovoAnexoCotacao] = useState<File|null>(null);
  const [enviandoCotacao, setEnviandoCotacao] = useState(false);
  const [vencedoraId, setVencedoraId] = useState<string|null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [canhotoFile, setCanhotoFile] = useState<File|null>(null);
  const [enviandoCanhoto, setEnviandoCanhoto] = useState(false);
  // CT-e / rastreio — preenchidos depois que a transportadora coleta a carga
  const [numeroCte, setNumeroCte] = useState('');
  const [codigoRastreio, setCodigoRastreio] = useState('');
  const [urlRastreio, setUrlRastreio] = useState('');
  const [salvandoRastreio, setSalvandoRastreio] = useState(false);

  // ── Fluxo de aprovação por alçada (Fase 4 — espelha ComprasTab.tsx) ──────
  const [alcadasFrete, setAlcadasFrete]         = useState<AlcadaFrete[]>([]);
  const [aprovacoesFrete, setAprovacoesFrete]   = useState<AprovacaoFrete[]>([]);
  const [respondendoAprovacao, setRespondendoAprovacao] = useState(false);

  // ── Aproveitamento de frete ───────────────────────────────────────────────
  // Sugere juntar envios da mesma região com entrega no mesmo período (ex:
  // várias carretinhas pra mesma região na mesma semana cabem num caminhão só).
  // Só sugere — juntar é decisão do usuário.
  const [janelaDias, setJanelaDias] = useState(7);
  const [juntando, setJuntando] = useState<string|null>(null);
  const aproveitamentos = acharAproveitamentos(fretes, janelaDias);

  const juntarGrupo = async (g: Livre) => {
    if (!await confirmar(
      `Juntar ${g.fretes.length} envios para ${g.regiao} numa carga só?

` +
      `Entregas entre ${g.dataMin.split('-').reverse().join('/')} e ${g.dataMax.split('-').reverse().join('/')}.
` +
      `Peso somado: ${g.pesoTotal} kg · ${g.volumesTotal} volume(s).

` +
      `Eles continuam como solicitações separadas, mas ficam marcados como a mesma carga para cotar juntos.`
    )) return;
    setJuntando(g.chave);
    const grupoId = crypto.randomUUID();
    const obs = `Carga agrupada: ${g.fretes.length} envios para ${g.regiao}`;
    const { data, error } = await supabase.from('pcp_fretes')
      .update({ grupo_envio_id: grupoId, grupo_envio_obs: obs })
      .in('id', g.fretes.map((f: FreteLog) => f.id)).select('id');
    setJuntando(null);
    if (error) { mostrarAviso('Não foi possível agrupar os envios: ' + explicarErroDoBanco(error), 'erro'); return; }
    if ((data || []).length !== g.fretes.length) { mostrarAviso(`Só ${(data || []).length} de ${g.fretes.length} envios foram agrupados (alguém mexeu neles ou o banco recusou). O quadro foi atualizado: confira.`, 'erro'); fetchAll(); return; }
    mostrarAviso(`${g.fretes.length} envios agrupados. Cote uma vez só para a carga inteira.`, 'ok');
    fetchAll();
  };

  const desfazerGrupo = async (grupoId: string) => {
    if (!await confirmar('Desfazer este agrupamento? Os envios voltam a ser cotados separadamente.')) return;
    const { error } = await supabase.from('pcp_fretes')
      .update({ grupo_envio_id: null, grupo_envio_obs: null }).eq('grupo_envio_id', grupoId);
    if (error) { mostrarAviso('Não foi possível desfazer o agrupamento: ' + explicarErroDoBanco(error), 'erro'); return; }
    fetchAll();
  };

  /** Lê o quadro inteiro. Leitura recusada NUNCA vira "nenhum frete": o quadro mantém o que já tinha e a faixa vermelha diz o que houve. `silenciosa` = a releitura periódica (sem piscar "Carregando"). */
  const fetchAll = useCallback(async (silenciosa = false) => {
    if (!silenciosa) setLoading(true);
    try {
      const [lista, { data: pData }, { data: aData, error: erroAlcadas }, saidasLidas] = await Promise.all([
        lerPaginado(() => supabase.from('pcp_fretes').select('*').order('criado_em', { ascending: false }).order('id')),
        supabase.from('pcp_pedidos_compra').select('id, numero_pedido, descricao_material').eq('status_compra', 'Comprado'),
        supabase.from('fretes_alcadas_aprovacao').select('*').eq('ativo', true).order('nivel'),
        lerSaidasAbertas(),
      ]);
      if (!montada.current) return;
      // V4b do "ver valores no banco" (26/11/2026): o valor do frete e o da nota moram em `pcp_fretes_valores`; quem não pode ver recebe nulo
      const comValor = await anexarValoresDosFretes(lista as FreteLog[]);
      if (comValor.erro) mostrarAviso('Não foi possível ler os valores dos fretes (' + comValor.erro + '). Os valores podem aparecer vazios; atualize a tela.', 'erro');
      const freteList = comValor.fretes as FreteLog[];

      // quantas cotações cada frete em cotação tem, e que nível de aprovação cada frete aguardando espera: duas leituras pequenas, cada uma com o seu erro (null = não conferido)
      const idsDe = (s: string) => freteList.filter(f => f.status === s).map(f => f.id);
      let contagem: Map<string, number> | null = new Map();
      for (let i = 0, ids = idsDe('Cotação'); i < ids.length; i += 150) {
        const { data, error } = await supabase.from('pcp_cotacoes_fretes').select('frete_id').in('frete_id', ids.slice(i, i + 150));
        if (error) { contagem = null; break; }
        for (const r of data || []) contagem.set(String(r.frete_id), (contagem.get(String(r.frete_id)) ?? 0) + 1);
      }
      let pendentes: Map<string, NivelPendente> | null = new Map();
      for (let i = 0, ids = idsDe('Aguardando Aprovação'); i < ids.length; i += 150) {
        const { data, error } = await supabase.from('pcp_aprovacoes_fretes').select('frete_id, nivel, nivel_nome, status').in('frete_id', ids.slice(i, i + 150)).eq('status', 'pendente').order('nivel');
        if (error) { pendentes = null; break; }
        for (const r of data || []) {
          const id = String(r.frete_id);
          if (pendentes.has(id)) continue;   // vem em ordem de nível: vale o menor
          const perfis = ((aData || []) as AlcadaFrete[]).find(a => a.nivel === r.nivel)?.perfis_aprovadores || [];
          pendentes.set(id, { nivel: Number(r.nivel), nome: String(r.nivel_nome || `Nível ${r.nivel}`), perfis });
        }
      }
      // 4.6: as retiradas vivas e as OPs delas (cliente e número da nota); leitura recusada vira faixa na visão e no quadro da janela do frete, nunca "nenhuma retirada"
      const retiradas = await lerRetiradasEOps(freteList.map(paraFreteDaRetirada));
      if (!montada.current) return;
      setFretes(freteList);
      setRetiradasLidas(retiradas);
      setCotacoesPorFrete(contagem);
      setAprovacoesPendentes(pendentes);
      setPedidosCompra(pData || []);
      setSaidas({ lista: saidasLidas.saidas, erro: saidasLidas.erro });
      if (!erroAlcadas) setAlcadasFrete((aData || []) as AlcadaFrete[]);
      setErroDeLeitura(erroAlcadas ? 'não consegui ler as alçadas de aprovação' : null);
    } catch (e) {
      if (montada.current) setErroDeLeitura(explicarErroDoBanco(e));   // mantém o que já estava na tela
    }
    if (!montada.current) return;
    setLido(true);
    setLoading(false);
  }, []);

  useEffect(() => { void fetchAll(); const t = intervaloVisivel(() => { void fetchAll(true); }, 60000); return () => clearInterval(t); }, [fetchAll]);

  // Deep-link vindo do painel de Menções ("Frete X" clicável, contexto
  // 'frete_aprovacao') — abre o detalhe do frete em vez de só cair na
  // aba de Logística genérica. 02/12/2026: abre pelo `abrirModalFrete`, que lê também as cotações e os níveis de aprovação
  // (antes só punha o frete na janela, e o aprovador que vinha pela Menção via a aprovação sem os botões).
  useEffect(() => {
    const tentarAbrir = () => {
      const pend = (window as Livre).__acnDeepLink;
      if (!pend || pend.contexto !== 'frete_aprovacao') return;
      (window as Livre).__acnDeepLink = null;
      supabase.from('pcp_fretes').select('*').eq('id', pend.contextoId).maybeSingle()
        .then(async ({ data }) => { if (data) abrirModalFreteRef.current((await anexarValoresDoFrete(data)).frete); });
    };
    tentarAbrir();
    window.addEventListener('acn:abrir-registro', tentarAbrir);
    return () => window.removeEventListener('acn:abrir-registro', tentarAbrir);
  }, []);

  // Quem corrige a embalagem: Admin e Gerente (decidido com o usuário em 15/10/2026), até o frete ser entregue.
  // Cancelado também trava: não há mais o que cotar nem transportar.
  const podeEditarEmbalagem = (f: FreteLog) =>
    ehAdminOuGerente(currentUser) && !!f && f.status !== 'Entregue' && f.status !== 'Cancelado';

  const abrirEdicaoEmbalagem = () => {
    const txt = (v: unknown) => (v == null ? '' : String(v).replace('.', ','));
    setEditEmb({
      volumes: txt(modalFrete!.quantidade_volumes), peso: txt(modalFrete!.peso_total),
      altura: txt(modalFrete!.medida_altura), largura: txt(modalFrete!.medida_largura), comprimento: txt(modalFrete!.medida_comprimento),
    });
  };

  const salvarEmbalagem = async () => {
    if (!modalFrete || !editEmb) return;
    const n = (v: unknown) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
    const volumes = parseInt(String(editEmb.volumes), 10);
    // as três medidas e o peso são obrigatórios, como na embalagem do Almoxarifado: é por elas que a transportadora cota
    if (!(volumes >= 1)) { mostrarAviso('Informe a quantidade de volumes (pelo menos 1).', 'atencao'); return; }
    if (!(n(editEmb.peso) > 0)) { mostrarAviso('Informe o peso total (kg).', 'atencao'); return; }
    if (!(n(editEmb.altura) > 0 && n(editEmb.largura) > 0 && n(editEmb.comprimento) > 0)) {
      mostrarAviso('Informe as três medidas da embalagem (altura, largura e comprimento, em cm).', 'atencao'); return;
    }
    setSalvandoEmb(true);
    const novo = {
      quantidade_volumes: volumes, peso_total: n(editEmb.peso),
      medida_altura: n(editEmb.altura), medida_largura: n(editEmb.largura), medida_comprimento: n(editEmb.comprimento),
    };
    const { error } = await supabase.from('pcp_fretes').update(novo).eq('id', modalFrete.id);
    if (error) { setSalvandoEmb(false); mostrarAviso('Não foi possível salvar a embalagem: ' + error.message, 'erro'); return; }
    // a remessa parcial guarda uma cópia desses números (op_remessas): mantém as duas iguais
    const { error: erroRem } = await supabase.from('op_remessas').update({
      volumes: novo.quantidade_volumes, peso_total: novo.peso_total,
      medida_altura: novo.medida_altura, medida_largura: novo.medida_largura, medida_comprimento: novo.medida_comprimento,
    }).eq('frete_id', modalFrete.id);
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novo }, user: currentUser });
    setSalvandoEmb(false);
    setModalFrete((m) => m && ({ ...m, ...novo }));   // fechada enquanto gravava: não reabre (vale para as três)
    setEditEmb(null);
    fetchAll();
    if (erroRem) mostrarAviso('A embalagem do frete foi salva, mas a cópia na remessa da OP não: ' + erroRem.message, 'atencao');
    else mostrarAviso('Embalagem do frete atualizada.', 'ok');
  };

  // 27/11/2026: grava o CPF/CNPJ do cliente na OP (a Logística pode completar; o vendedor também corrige pela edição da OP)
  const gravarDocumentoNaOp = async (valor: unknown) => {
    if (!opDoFrete || ocupadoDoc) return;
    setOcupadoDoc('gravar');
    const r = await gravarDocumentoDaOp({ op: opDoFrete, valor, usuario: currentUser });
    setOcupadoDoc('');
    if (!r.ok) { mostrarAviso(r.erro || 'Não foi possível gravar o CPF/CNPJ.', 'erro'); return; }
    setOpDoFrete((o) => ({ ...o!, cliente_documento: String(valor).replace(/\D/g, '') }));
    setDocDigitado('');
    mostrarAviso(r.semHistorico ? 'CPF/CNPJ gravado na OP, mas o histórico da OP não foi atualizado: ' + r.semHistorico : 'CPF/CNPJ do cliente gravado na OP.', r.semHistorico ? 'atencao' : 'ok');
  };
  const pedirDocumentoAoComercial = async () => {
    if (!opDoFrete || ocupadoDoc) return;
    setOcupadoDoc('pedir');
    const r = await pedirDocumentoAoVendedor({ op: opDoFrete, usuario: currentUser, setor: 'Logística' });
    setOcupadoDoc('');
    if (!r.ok) { mostrarAviso(r.erro || 'Não foi possível avisar o vendedor.', 'erro'); return; }
    mostrarAviso(`Pedido enviado na caixa de Menções de ${(r.avisados || []).join(', ')}.` + (r.semHistorico ? ' (o andamento da OP não foi atualizado)' : ''), r.semHistorico ? 'atencao' : 'ok');
  };

  /** Lê de novo só as cotações (e, se espera aprovação, os níveis) do frete aberto, sem mexer no que a pessoa digitou na janela (a justificativa, a vencedora escolhida). */
  const carregarDetalhes = async (f: FreteLog) => {
    setLoadingCotacoes(true);
    const { data, error } = await supabase.from('pcp_cotacoes_fretes')
      .select('*').eq('frete_id', f.id).order('criado_em', { ascending: true });
    if (error) mostrarAviso('Não foi possível ler as cotações deste frete (' + explicarErroDoBanco(error) + '). Feche e abra o frete de novo.', 'erro');
    // V4b (26/11/2026): o valor de cada cotação e o da aprovação moram em tabelas à parte; quem não pode ver recebe nulo
    const cotComValor = await anexarValoresDasCotacoesDeFrete(data || []);
    if (cotComValor.erro) mostrarAviso('Não foi possível ler os valores das cotações (' + cotComValor.erro + ').', 'erro');
    if (!error) setCotacoes(cotComValor.cotacoes);
    if (f.status === 'Aguardando Aprovação') {
      const { data: aprov, error: erroAprov } = await supabase.from('pcp_aprovacoes_fretes')
        .select('*').eq('frete_id', f.id).order('nivel', { ascending: true });
      if (erroAprov) mostrarAviso('Não foi possível ler os níveis de aprovação (' + explicarErroDoBanco(erroAprov) + '). Feche e abra o frete de novo.', 'erro');
      const aprovComValor = await anexarValoresDasAprovacoesDeFrete(aprov || []);
      setAprovacoesFrete(erroAprov ? [] : aprovComValor.aprovacoes);
    } else {
      setAprovacoesFrete([]);
    }
    setLoadingCotacoes(false);
  };

  const abrirModalFrete = async (f: FreteLog, dica = '') => {
    setEditEmb(null);
    setOpDoFrete(null);
    setDicaDoPasso(dica);
    setNovaPrevista(null);
    if (f.vinculo_tipo === 'op_os' && f.vinculo_id) {
      setClientesDaOp([]); setErroDadosDaOp(''); setDocDigitado('');
      supabase.from('oples').select('id,opl,frete_responsavel,status_geral,cliente_id,cliente_nome,cliente_documento,cnpj_faturamento,faturamento_empresa,responsavel_comercial,vendedor,criado_por,criado_por_nome,destino_cep,destino_cidade,destino_uf,destino_logradouro,destino_numero,destino_bairro,destino_complemento').eq('id', f.vinculo_id).maybeSingle().then(async ({ data, error }) => {
        if (error) { setErroDadosDaOp(`Não foi possível ler os dados da OP (${error.message}).`); return; }
        if (!data) { setOpDoFrete(null); return; }
        // o valor total da OP mora em outra tabela (quem não vê valores recebe nulo)
        const comValor = await anexarValoresDaOp(data);
        const lidos = await lerClientesDasOps([comValor.op]);
        const falhas = [comValor.erro && `o valor da OP (${comValor.erro})`, lidos.erro && `o cadastro do cliente (${lidos.erro})`].filter(Boolean);
        setClientesDaOp(lidos.clientes);
        setErroDadosDaOp(falhas.length ? `Não foi possível ler ${falhas.join(' e ')}.` : '');
        setOpDoFrete(comValor.op);
      });
    }
    setModalFrete(f);
    setNovaCotacao({ ...VAZIO_COTACAO_FRETE });
    setNovoAnexoCotacao(null);
    setVencedoraId(f.vencedora_id || null);
    setJustificativa(f.justificativa_vencedora || '');
    setCanhotoFile(null);
    setNumeroCte(f.numero_cte || '');
    setCodigoRastreio(f.codigo_rastreio || '');
    setUrlRastreio(f.url_rastreio || '');
    await carregarDetalhes(f);
  };
  abrirModalFreteRef.current = abrirModalFrete;

  // 24/12/2026: o frete aberto tem endereço, `#/logistica/frete/<código>` (atalho da janela da OP, link, F5, Voltar e Avançar). Quem troca para a aba Fretes é a LogisticaTab.
  useRegistroNoEndereco({
    tela: 'logistica', tipo: 'frete', rotulo: 'o pedido de frete',
    aberto: modalFrete?.id ? String(modalFrete.id) : null,
    ler: async (chave) => {
      const r = await lerPorCodigo(supabase.from('pcp_fretes').select('*').eq('id', chave).maybeSingle());
      if (!r.registro) return r;
      const v = await anexarValoresDoFrete(r.registro);
      if (v.erro) mostrarAviso('Não foi possível ler o valor deste pedido de frete (' + v.erro + '). O resto está certo.', 'erro');
      return { registro: v.frete, erro: '' };
    },
    mostrar: (f) => { void abrirModalFrete(f); },
    fechar: fecharModalFrete,
  });

  const adicionarCotacao = async () => {
    if (!modalFrete) return;
    if (!novaCotacao.transportadora_nome.trim() || !novaCotacao.valor) {
      mostrarAviso('Informe ao menos o nome da transportadora e o valor.', 'atencao'); return;
    }
    if (novoAnexoCotacao && novoAnexoCotacao.size > 10 * 1024 * 1024) {
      mostrarAviso(`Anexo muito grande (${(novoAnexoCotacao.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.`, 'atencao');
      return;
    }
    setEnviandoCotacao(true);
    let anexo: { url:string; nome:string } | null = null;
    if (novoAnexoCotacao) {
      const res = await uploadArquivoFrete(novoAnexoCotacao, 'pcp-fretes-cotacoes');
      if (res.error) { mostrarAviso('Não foi possível enviar o anexo da cotação: ' + res.error, 'erro'); setEnviandoCotacao(false); return; }
      anexo = res;
    }
    const { error } = await supabase.from('pcp_cotacoes_fretes').insert([{
      frete_id: modalFrete.id,
      transportadora_nome: novaCotacao.transportadora_nome.trim(),
      valor: numeroOuNulo(novaCotacao.valor) || null,
      condicao_pagamento: novaCotacao.condicao_pagamento.trim() || null,
      prazo_entrega: novaCotacao.prazo_entrega.trim() || null,
      anexo_url: anexo?.url || null,
      anexo_nome: anexo?.nome || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    }]);
    setEnviandoCotacao(false);
    if (error) { mostrarAviso('Não foi possível salvar a cotação: ' + explicarErroDoBanco(error), 'erro'); return; }
    setNovaCotacao({ ...VAZIO_COTACAO_FRETE });
    setNovoAnexoCotacao(null);
    await carregarDetalhes(modalFrete);   // só a lista de cotações: a justificativa e a vencedora que a pessoa já escolheu ficam como estavam
    void fetchAll(true);                 // o cartão do quadro passa a dizer "N cotações"
  };

  const excluirCotacao = async (id: string) => {
    if (!await confirmar('Remover esta cotação?')) return;
    const { data, error } = await supabase.from('pcp_cotacoes_fretes').delete().eq('id', id).select('id');
    if (error || !data || data.length === 0) { mostrarAviso('Não foi possível remover a cotação' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não confirmou). Atualize a janela.'), 'erro'); return; }
    if (vencedoraId === id) setVencedoraId(null);
    await carregarDetalhes(modalFrete!);
    void fetchAll(true);
  };

  /** Grava a mudança de etapa só se o frete ainda está na etapa que a tela mostrava (duas pessoas olhando o mesmo quadro não passam o mesmo frete duas vezes) e confere a linha devolvida.
   *  Devolve a frase do erro, ou null quando gravou. */
  const gravarEtapa = async (f: FreteLog, de: string, novo: FreteAtualizacao): Promise<string | null> => {
    const { data, error } = await supabase.from('pcp_fretes').update(novo).eq('id', f.id).eq('status', de).select('id');
    if (error) return explicarErroDoBanco(error);
    if (!data || data.length === 0) { void fetchAll(true); return 'Alguém mexeu neste frete antes de você (ou o banco não aceitou a gravação). O quadro foi atualizado: confira em que etapa ele está.'; }
    return null;
  };

  // ── Notificações do fluxo de aprovação de Fretes (mesmo padrão de
  // notificarAprovadoresNivel/notificarCriadorPedido em ComprasTab.tsx) ──────
  const notificarAprovadoresNivelFrete = async (frete: FreteLog, nivelRow: Livre) => {
    try {
      const perfis = nivelRow.perfis_aprovadores || [];
      if (perfis.length === 0) return;
      const { data: aprovadores } = await supabase.from('auth_usuarios')
        .select('id, nome, email').in('perfil', perfis).eq('ativo', true);
      if (!aprovadores || aprovadores.length === 0) return;
      // V4c (26/11/2026): quem aprova o nível anterior pode não ver valores e então o frete chega aqui sem o valor (nulo): o aviso diz que o valor está no frete
      // em vez de mandar "—" ao próximo aprovador como se o frete fosse de graça.
      const temValor = frete.valor_frete != null;
      const valorFmt = temValor ? fmtReal(frete.valor_frete) : 'valor no frete (Logística › Fretes)';
      const texto = `Aprovação de frete necessária (Nível ${nivelRow.nivel} — ${nivelRow.nome}): ${frete.descricao} — ${valorFmt}`;
      for (const ap of aprovadores) {
        await supabase.from('mencoes').insert({
          mencionado_id: String(ap.id), mencionado_nome: ap.nome,
          mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
          contexto: 'frete_aprovacao', contexto_id: String(frete.id),
          contexto_descricao: frete.descricao,
          campo: 'aprovacao_nivel', texto_trecho: texto,
          aba_destino: 'logistica', lida: false, criado_em: new Date().toISOString(),
        });
      }
      const emails = aprovadores.map((a) => a.email).filter(Boolean);
      if (emails.length > 0) {
        const html = `<h3>Aprovação de frete necessária</h3>
          <p><strong>Nível ${nivelRow.nivel} — ${nivelRow.nome}</strong></p>
          <p>Frete: ${escHtml(frete.descricao)}<br>Transportadora: ${escHtml(frete.transportadora)}<br>Valor: ${valorFmt}</p>
          <p>Acesse o sistema (aba Logística → Fretes) para aprovar ou rejeitar.</p>`;
        await supabase.functions.invoke('send-email', {
          body: { to: emails, subject: `Aprovação necessária — Frete ${frete.descricao}`, html },
        });
      }
    } catch (e) { console.warn('Falha ao notificar aprovadores do frete:', e); }
  };

  const notificarCriadorFrete = async (frete: FreteLog, mensagem: string) => {
    try {
      if (!frete.criado_por) return;
      const { data: criador } = await supabase.from('auth_usuarios')
        .select('id, nome').eq('email', frete.criado_por).maybeSingle();
      if (!criador) return;
      await supabase.from('mencoes').insert({
        mencionado_id: String(criador.id), mencionado_nome: criador.nome,
        mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
        contexto: 'frete_aprovacao', contexto_id: String(frete.id),
        contexto_descricao: frete.descricao,
        campo: 'resultado_aprovacao', texto_trecho: mensagem,
        aba_destino: 'logistica', lida: false, criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao notificar criador do frete:', e); }
  };

  // O frete saiu ("Em Trânsito"): a OP não espera mais o canhoto, segue para a liberação comercial (pedido do usuário em 29/10/2026; regra e porquê em FreteDaOp.ts).
  // Quem está na tela vê o que aconteceu; o histórico da OP e o recado no acompanhamento ficam gravados. Frete de OS, de licitação ou de OP que não esperava o frete não muda nada.
  const liberarOpAoSairOFrete = async (frete: FreteLog) => {
    const r = await liberarOpQuandoOFreteSai({ frete, quando: 'saida', usuario: currentUser });
    if (r.erro) { mostrarAviso(`O frete saiu, mas não foi possível liberar a OP ${r.opl || ''} para o Comercial: ${r.erro}\nA OP continua em "Aguardando Cotação Frete".`, 'erro'); return; }
    if (!r.opl || (!r.avancou && r.motivo !== 'outros')) return;
    const texto = r.avancou
      ? `🚚 Frete em trânsito — ${frete.descricao}\nTransportadora: ${frete.transportadora || '—'}. A OP segue para a liberação comercial sem esperar a entrega.`
      : `🚚 Frete em trânsito — ${frete.descricao}\nAinda há ${r.abertos} frete(s) desta OP sem sair: ela segue para a liberação comercial quando todos saírem.`;
    try {
      await supabase.from('op_acompanhamentos').insert({
        referencia_id: r.opl, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc, setor: 'Logística', texto,
        usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema', criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao postar o recado de saída do frete:', e); }
    mostrarAviso(r.avancou ? `Frete em trânsito: a OP ${r.opl} seguiu para a liberação comercial.` : `Frete em trânsito. A OP ${r.opl} ainda tem ${r.abertos} frete(s) sem sair e segue quando todos saírem.`, r.avancou ? 'ok' : 'atencao');
  };

  /** O frete é de uma OP numa saída conjunta aberta? Lido NA HORA (o grupo pode ter nascido depois de o quadro ser lido). `erro` = não deu para saber: quem chama não grava. */
  const grupoDoFrete = async (f: FreteLog) => (f.vinculo_tipo === 'op_os' || f.vinculo_tipo === 'opl') && f.vinculo_id
    ? grupoAbertoDaOp(String(f.vinculo_id)) : { grupoId: null, numero: null, erro: '' };
  const avisoDoFreteNoGrupo = (numero: string | null) => mostrarAviso(`Transportadora confirmada. A OP sai no mesmo dia que outras (saída conjunta ${numero || ''}): o frete fica "Pronto para sair" e sai quando a Logística registrar a saída do grupo.`, 'ok');

  const confirmarFreteComVencedora = async () => {
    if (!modalFrete || confirmando) return;
    // 3 cotações é o recomendado, não mais obrigatório — nem sempre dá pra
    // conseguir 3 transportadoras pro mesmo frete.
    if (!vencedoraId) { mostrarAviso('Selecione a cotação vencedora.', 'atencao'); return; }
    if (!justificativa.trim()) { mostrarAviso('Informe a justificativa da cotação vencedora.', 'atencao'); return; }
    const vencedora = cotacoes.find(c => c.id === vencedoraId);
    if (!vencedora) { mostrarAviso('Cotação vencedora inválida.', 'erro'); return; }
    // V4b (26/11/2026): quem não vê valores recebe a cotação sem valor, e gravar daqui apagaria o valor do frete e escolheria a alçada errada (a conta sairia com zero).
    // Só para a ação, até as telas de gravação passarem pelas tabelas novas (V4c).
    // (quem vê valores e tem uma cotação antiga sem valor segue como sempre: o valor do frete fica vazio)
    if (valorDaCotacaoOuNulo(vencedora) == null && !podeVerValores(currentUser)) { mostrarAviso(AVISO_SEM_VALOR_DO_FRETE, 'atencao'); return; }
    // 4.5 (15/12/2026): o prazo da cotação vencedora vira a data prevista do frete (contado de hoje, o dia em que a transportadora é escolhida; a data da OP era a do CLIENTE) e o rastreio, se já houver, entra junto.
    // Prazo que não dá para ler em dias NÃO muda a data (a janela já avisou antes de confirmar); campo de rastreio vazio nunca apaga o que o frete já tem.
    const rastreio = rastreioParaGravar(codigoRastreio, urlRastreio);
    if (rastreio.erro) { mostrarAviso(rastreio.erro, 'atencao'); return; }
    const prazo = previsaoPelaCotacao(vencedora.prazo_entrega, hojeISO());
    const dadosDaCotacao = { ...rastreio.patch, ...(prazo.ok ? { data_prevista: prazo.previsao.data } : {}) };
    setConfirmando(true);

    const niveis = alcadasFrete
      .filter(a => Number(a.valor_minimo) <= Number(vencedora.valor || 0))
      .sort((a,b) => a.nivel - b.nivel);

    if (niveis.length === 0) {
      // Sem alçada aplicável — comportamento de sempre, vai direto pra Em Trânsito. Na saída conjunta (11/12/2026) fica "Pronto para Sair" e sai com o grupo.
      const grupo = await grupoDoFrete(modalFrete);
      if (grupo.erro) { setConfirmando(false); mostrarAviso(`Não foi possível conferir se a OP sai junto com outras (${grupo.erro}). Nada foi gravado: tente de novo.`, 'erro'); return; }
      const emGrupo = !!grupo.grupoId;
      const novoRow = {
        transportadora: vencedora.transportadora_nome,
        valor_frete: vencedora.valor,
        vencedora_id: vencedoraId,
        justificativa_vencedora: justificativa.trim(),
        status: statusAoLiberarOFrete(emGrupo),
        ...dadosDaCotacao,
        ...(emGrupo ? {} : { data_coleta: new Date().toISOString() }),
      };
      const falha = await gravarEtapa(modalFrete, 'Cotação', novoRow);
      setConfirmando(false);
      if (falha) { mostrarAviso(falha, 'erro'); return; }
      logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
        oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
      if (emGrupo) avisoDoFreteNoGrupo(grupo.numero);
      else await liberarOpAoSairOFrete({ ...modalFrete, ...novoRow });
      fecharModalFrete();
      fetchAll();
      return;
    }

    // Alçada aplicável — vai pra Aguardando Aprovação e cria as pendências,
    // uma por nível, todas com status 'pendente' (resolvidas em ordem).
    const novoRowAprov = {
      transportadora: vencedora.transportadora_nome,
      valor_frete: vencedora.valor,
      vencedora_id: vencedoraId,
      justificativa_vencedora: justificativa.trim(),
      status: 'Aguardando Aprovação',
      ...dadosDaCotacao,
    };
    const falha = await gravarEtapa(modalFrete, 'Cotação', novoRowAprov);
    if (falha) { setConfirmando(false); mostrarAviso(falha, 'erro'); return; }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRowAprov }, user: currentUser });
    const { error: erroNiveis } = await supabase.from('pcp_aprovacoes_fretes').insert(niveis.map(n => ({
      frete_id: modalFrete.id, nivel: n.nivel, nivel_nome: n.nome, valor_no_momento: vencedora.valor,
      status: 'pendente', solicitado_por: currentUser?.email, solicitado_por_nome: currentUser?.nome,
    })));
    if (erroNiveis) {
      // sem os níveis ninguém conseguiria aprovar: o frete volta para a cotação em vez de ficar parado em "Aguardando aprovação"
      const voltou = await gravarEtapa({ ...modalFrete, status: 'Aguardando Aprovação' }, 'Aguardando Aprovação', { status: 'Cotação', vencedora_id: null, justificativa_vencedora: null });
      setConfirmando(false);
      mostrarAviso('Não foi possível criar os níveis de aprovação (' + explicarErroDoBanco(erroNiveis) + ').' + (voltou ? ' O frete NÃO voltou para a cotação sozinho: ' + voltou : ' O frete voltou para a cotação: tente de novo.'), 'erro');
      fecharModalFrete(); fetchAll();
      return;
    }
    const freteAtualizado = { ...modalFrete, transportadora: vencedora.transportadora_nome, valor_frete: vencedora.valor };
    await notificarAprovadoresNivelFrete(freteAtualizado, niveis[0]);
    setConfirmando(false);
    mostrarAviso('Transportadora escolhida: o valor passou da alçada, então o frete foi para "Aguardando aprovação" e os aprovadores foram avisados.', 'ok');
    fecharModalFrete();
    fetchAll();
  };

  // Marca o nível pendente de menor número como aprovado e resolve em cascata —
  // notifica o próximo nível se sobrar alçada, ou libera pra "Em Trânsito" se
  // não sobrar nada (mesmo padrão de resolverPendenciaComoAprovada em ComprasTab.tsx).
  const souAprovadorParaFrete = (pendencia: { nivel?: number | null } | null | undefined) => {
    if (!pendencia) return true;
    const alcada = alcadasFrete.find(a => a.nivel === pendencia.nivel);
    return !!(alcada && (alcada.perfis_aprovadores||[]).includes(currentUser?.perfil)) || currentUser?.perfil === 'Admin';
  };

  const aprovarNivelFreteAtivo = async () => {
    if (!modalFrete || respondendoAprovacao) return;
    const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
    if (!nivelAtivo) return;
    if (!souAprovadorParaFrete(nivelAtivo)) {
      const quem = (alcadasFrete.find(a=>a.nivel===nivelAtivo.nivel)?.perfis_aprovadores||[]).join(', ');
      mostrarAviso('Você não tem autorização para aprovar este frete. Aguardando: ' + (quem || '—'), 'atencao');
      return;
    }
    setRespondendoAprovacao(true);
    // só vale se o nível ainda está pendente (outro aprovador pode ter respondido antes)
    const { data: respondeu, error: erroResp } = await supabase.from('pcp_aprovacoes_fretes').update({
      status: 'aprovado', respondido_por: currentUser?.email, respondido_por_nome: currentUser?.nome,
      respondido_em: new Date().toISOString(),
    }).eq('id', nivelAtivo.id).eq('status', 'pendente').select('id');
    if (erroResp || !respondeu || respondeu.length === 0) {
      setRespondendoAprovacao(false);
      mostrarAviso(erroResp ? 'Não foi possível registrar a aprovação: ' + explicarErroDoBanco(erroResp) : 'Este nível já foi respondido por outra pessoa. O quadro foi atualizado: confira.', 'erro');
      if (!erroResp) { fecharModalFrete(); fetchAll(); }
      return;
    }
    resolverMencoesRespondidas({ contexto: 'frete_aprovacao', contextoId: modalFrete.id, autorId: currentUser?.id, autorNome: currentUser?.nome });
    const { data: restantes } = await supabase.from('pcp_aprovacoes_fretes')
      .select('*').eq('frete_id', modalFrete.id).eq('status', 'pendente').order('nivel', { ascending: true });
    if (restantes && restantes.length > 0) {
      const proximaAlcada = alcadasFrete.find(a => a.nivel === restantes[0].nivel);
      if (proximaAlcada) await notificarAprovadoresNivelFrete(modalFrete, proximaAlcada);
      mostrarAviso(`Nível ${nivelAtivo.nivel} aprovado. O frete segue para o nível ${restantes[0].nivel}.`, 'ok');
    } else {
      // 11/12/2026: na saída conjunta o frete aprovado fica "Pronto para Sair" e sai com o grupo
      const grupo = await grupoDoFrete(modalFrete);
      if (grupo.erro) {
        setRespondendoAprovacao(false);
        mostrarAviso(`Todos os níveis aprovaram, mas não foi possível conferir se a OP sai junto com outras (${grupo.erro}). O frete continua em "Aguardando aprovação": abra e aprove de novo.`, 'erro');
        fecharModalFrete(); fetchAll();
        return;
      }
      const emGrupo = !!grupo.grupoId;
      const novoRow = emGrupo ? { status: STATUS_PRONTO_PARA_SAIR } : { status: 'Em Trânsito', data_coleta: new Date().toISOString() };
      const falha = await gravarEtapa(modalFrete, 'Aguardando Aprovação', novoRow);
      if (falha) {
        setRespondendoAprovacao(false);
        mostrarAviso('Todos os níveis aprovaram, mas o frete não passou para "' + (emGrupo ? 'Pronto para sair' : 'Em trânsito') + '": ' + falha, 'erro');
        fecharModalFrete();
        return;
      }
      logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
        oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
      await notificarCriadorFrete(modalFrete, `Frete aprovado e liberado — ${modalFrete.descricao}.`);
      if (emGrupo) avisoDoFreteNoGrupo(grupo.numero);
      else await liberarOpAoSairOFrete({ ...modalFrete, ...novoRow });
    }
    setRespondendoAprovacao(false);
    fecharModalFrete();
    fetchAll();
  };

  const rejeitarNivelFreteAtivo = async () => {
    if (!modalFrete || respondendoAprovacao) return;
    const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
    if (!nivelAtivo) return;
    if (!souAprovadorParaFrete(nivelAtivo)) {
      const quem = (alcadasFrete.find(a=>a.nivel===nivelAtivo.nivel)?.perfis_aprovadores||[]).join(', ');
      mostrarAviso('Você não tem autorização para rejeitar este frete. Aguardando: ' + (quem || '—'), 'atencao');
      return;
    }
    const motivo = await pedirTexto('Motivo da rejeição:');
    if (motivo === null) return;
    if (!motivo.trim()) { mostrarAviso('Informe o motivo da rejeição.', 'atencao'); return; }
    setRespondendoAprovacao(true);
    const { data: respondeu, error: erroResp } = await supabase.from('pcp_aprovacoes_fretes').update({
      status: 'rejeitado', respondido_por: currentUser?.email, respondido_por_nome: currentUser?.nome,
      respondido_em: new Date().toISOString(), resposta: motivo.trim(),
    }).eq('id', nivelAtivo.id).eq('status', 'pendente').select('id');
    if (erroResp || !respondeu || respondeu.length === 0) {
      setRespondendoAprovacao(false);
      mostrarAviso(erroResp ? 'Não foi possível registrar a rejeição: ' + explicarErroDoBanco(erroResp) : 'Este nível já foi respondido por outra pessoa. O quadro foi atualizado: confira.', 'erro');
      if (!erroResp) { fecharModalFrete(); fetchAll(); }
      return;
    }
    resolverMencoesRespondidas({ contexto: 'frete_aprovacao', contextoId: modalFrete.id, autorId: currentUser?.id, autorNome: currentUser?.nome });
    await supabase.from('pcp_aprovacoes_fretes').update({ status: 'cancelado' })
      .eq('frete_id', modalFrete.id).eq('status', 'pendente');
    const novoRowRej = { status: 'Cotação', vencedora_id: null as string | null, justificativa_vencedora: null as string | null };
    const falha = await gravarEtapa(modalFrete, 'Aguardando Aprovação', novoRowRej);
    if (falha) {
      setRespondendoAprovacao(false);
      mostrarAviso('A rejeição foi registrada, mas o frete não voltou para a cotação: ' + falha, 'erro');
      fecharModalFrete();
      return;
    }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRowRej }, user: currentUser,
      metadata: { motivo_rejeicao: motivo.trim() } });
    await notificarCriadorFrete(modalFrete, `Frete rejeitado (Nível ${nivelAtivo.nivel} — ${nivelAtivo.nivel_nome}). Motivo: ${motivo.trim()}`);
    setRespondendoAprovacao(false);
    setVencedoraId(null);
    mostrarAviso('Aprovação rejeitada: o frete voltou para "Em cotação".', 'ok');
    fecharModalFrete();
    fetchAll();
  };

  const salvarRastreio = async () => {
    if (!modalFrete) return;
    setSalvandoRastreio(true);
    const { data, error } = await supabase.from('pcp_fretes').update({
      numero_cte: numeroCte.trim() || null,
      codigo_rastreio: codigoRastreio.trim() || null,
      url_rastreio: urlRastreio.trim() || null,
    }).eq('id', modalFrete.id).select('id');
    setSalvandoRastreio(false);
    if (error || !data || data.length === 0) { mostrarAviso('Não foi possível salvar o CT-e e o rastreio' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não confirmou).'), 'erro'); return; }
    setModalFrete((f) => f && ({ ...f, numero_cte: numeroCte.trim() || null, codigo_rastreio: codigoRastreio.trim() || null, url_rastreio: urlRastreio.trim() || null }));
    mostrarAviso('CT-e e rastreio salvos.', 'ok');
    fetchAll();
  };

  // Ao finalizar o frete (Entregue), se ele estiver vinculado a um processo,
  // anexa automaticamente um registro no "andamento" daquele processo — mesmo
  // padrão que CRM (crm_historico) e Licitações (licitacao_documentos categoria
  // 'andamento') já usam pra timeline; pra OP/OS reaproveita op_acompanhamentos
  // (o mesmo que OplAcompModal.tsx grava).
  //
  // Achado na varredura de UX de 29/09/2026: a OP que sai por frete CIF
  // (embalagem → Aguardando Cotacao Frete, ver AlmoxarifadoTab.tsx) ficava
  // presa nesse status pra sempre — nada aqui avançava o status_geral dela
  // quando o frete chegava, então alguém precisava editar a OP na mão pra
  // destravar. Entregando um frete ligado a uma OP que ainda está
  // "Aguardando Cotacao Frete", ela segue sozinha pra liberação comercial —
  // o mesmo destino que o caminho FOB (sem frete a cotar) já usa. Desde 29/10/2026 ela segue
  // antes, quando o frete SAI (ver `liberarOpAoSairOFrete`); a entrega só alcança a OP que ainda esperava.
  const postarAndamentoVinculo = async (frete: FreteLog) => {
    if (!frete.vinculo_tipo || !frete.vinculo_id) return;
    // V4c (26/11/2026): o valor do frete saiu do texto do andamento. O andamento da OP é lido por qualquer pessoa da OP, e o valor agora é dado
    // protegido por "Ver valores" no banco; gravar o dinheiro aqui o devolveria, em texto solto, a quem não pode vê-lo. O andamento já gravado não foi mexido.
    const texto = `🚚 Frete entregue — ${frete.descricao}\nTransportadora: ${frete.transportadora || '—'}\nEntregue em: ${new Date().toLocaleString('pt-BR')}`;
    try {
      // Achado em 30/09/2026 (Etapa 7.11): os 5 fretes que já estavam em cotação foram criados ANTES da Etapa 1, quando o
      // Almoxarifado gravava 'opl' em vez de 'op_os'. Sem aceitar o valor antigo, a entrega deles seguiria sem avisar a OP
      // nem tirá-la de "Aguardando Cotacao Frete" — o mesmo travamento que a Etapa 1 corrigiu para os fretes novos.
      // Nenhum dado foi alterado: a leitura é que passou a reconhecer os dois nomes.
      if (frete.vinculo_tipo === 'op_os' || frete.vinculo_tipo === 'opl') {
        // 29/10/2026: a OP já segue para a liberação comercial quando o frete SAI (liberarOpAoSairOFrete). Este é o caminho de quem ainda estava esperando: o frete anterior a essa regra, ou o de uma
        // remessa que só pôde liberar a OP quando o último frete saísse. Fatia 5 das remessas (14/10/2026): OP com envio parcial tem um frete por remessa e só segue quando nenhum outro estiver sem sair.
        const lib = await liberarOpQuandoOFreteSai({ frete, quando: 'entrega', usuario: currentUser });
        if (lib.erro) console.warn('Falha ao liberar a OP pela entrega do frete:', lib.erro);
        // referencia_id do acompanhamento é o NÚMERO da OP (numero_opl), não o
        // UUID — é assim que OplAcompModal.tsx busca (AcnTabShared.tsx:1612,
        // `modalAcomp.numero_opl || String(modalAcomp.id)`). Bug irmão achado
        // na mesma varredura de 29/09/2026: com o UUID aqui, o recado nunca
        // aparecia na aba de Acompanhamento de ninguém, mesmo sendo gravado.
        await supabase.from('op_acompanhamentos').insert({
          referencia_id: lib.opl || frete.vinculo_id, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc,
          setor: 'Logística', texto,
          usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema',
          criado_em: new Date().toISOString(),
        });
        if (lib.motivo === 'outros') {
          await supabase.from('op_acompanhamentos').insert({
            referencia_id: lib.opl!, referencia_tipo: 'op', referencia_desc: frete.vinculo_desc, setor: 'Logística',
            texto: `Este frete foi entregue, mas ainda há ${lib.abertos} frete(s) de outras remessas sem sair: a OP segue para a liberação comercial quando todos saírem.`,
            usuario_id: String(currentUser?.id || ''), usuario_nome: currentUser?.nome || 'Sistema', criado_em: new Date().toISOString(),
          });
        }
      } else if (frete.vinculo_tipo === 'licitacao') {
        await supabase.from('licitacao_documentos').insert({
          licitacao_id: frete.vinculo_id, categoria: 'andamento', nome: 'Andamento', conteudo: texto,
          criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, criado_em: new Date().toISOString(),
        });
      }
    } catch (e) { console.warn('Falha ao postar andamento do frete:', e); }
  };

  const marcarEntregue = async () => {
    if (!modalFrete || !canhotoFile || enviandoCanhoto) return;
    if (canhotoFile.size > 10 * 1024 * 1024) {
      mostrarAviso(`Canhoto muito grande (${(canhotoFile.size/1024/1024).toFixed(1)} MB). O limite é 10 MB.`, 'atencao');
      return;
    }
    setEnviandoCanhoto(true);
    const res = await uploadArquivoFrete(canhotoFile, 'pcp-fretes-canhotos');
    if (res.error) { mostrarAviso('Não foi possível enviar o canhoto: ' + res.error, 'erro'); setEnviandoCanhoto(false); return; }
    const novoRow = {
      status: 'Entregue',
      data_entrega: new Date().toISOString(),
      canhoto_url: res.url,
      canhoto_nome: res.nome,
    };
    const falha = await gravarEtapa(modalFrete, 'Em Trânsito', novoRow);
    setEnviandoCanhoto(false);
    if (falha) { mostrarAviso(falha, 'erro'); return; }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
    await postarAndamentoVinculo(modalFrete);
    mostrarAviso('Frete entregue: o canhoto ficou guardado e o andamento do processo foi atualizado.', 'ok');
    fecharModalFrete();
    fetchAll();
  };

  /** O frete está "Pronto para Sair" (saída conjunta, 11/12/2026): com a OP ainda no grupo, registra a saída do GRUPO (todos os fretes juntos); se a OP saiu do grupo
   *  (tirada, ou o grupo foi desfeito), registra a saída só deste frete, que segue o caminho de sempre (a OP vai para a liberação comercial). */
  const registrarSaidaDoFrete = async () => {
    if (!modalFrete || registrandoSaida) return;
    setRegistrandoSaida(true);
    try {
      const grupo = await grupoDoFrete(modalFrete);
      if (grupo.erro) { mostrarAviso(`Não foi possível conferir a saída conjunta da OP (${grupo.erro}). Nada foi gravado: tente de novo.`, 'erro'); return; }
      if (grupo.grupoId) {
        const lida = await lerSaidaPorId(grupo.grupoId);
        if (lida.erro || !lida.saida) { mostrarAviso(`Não foi possível ler a saída conjunta ${grupo.numero || ''} (${lida.erro || 'não encontrada'}). Nada foi gravado.`, 'erro'); return; }
        const p = prontidaoDaSaida(lida.saida);
        if (!p.podeSair) { mostrarAviso(`O frete sai junto com o grupo ${lida.saida.numero}, e o grupo ainda não está pronto: ${p.frase}.`, 'atencao'); return; }
        if (await registrarSaidaComPergunta(lida.saida)) { fecharModalFrete(); fetchAll(); }
        return;
      }
      if (!await confirmar(`Registrar a saída do frete "${modalFrete.descricao}"? Ele passa a "Em trânsito" agora.\n\nA OP não está mais numa saída conjunta: o frete sai sozinho.`)) return;
      const novoRow = { status: 'Em Trânsito', data_coleta: new Date().toISOString() };
      const falha = await gravarEtapa(modalFrete, STATUS_PRONTO_PARA_SAIR, novoRow);
      if (falha) { mostrarAviso(falha, 'erro'); return; }
      logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
        oldRow: modalFrete, newRow: { ...modalFrete, ...novoRow }, user: currentUser });
      await liberarOpAoSairOFrete({ ...modalFrete, ...novoRow });
      fecharModalFrete(); fetchAll();
    } finally { setRegistrandoSaida(false); }
  };

  /** Cancela um frete que ainda não foi entregue, sempre com o motivo. Devolve se cancelou. */
  const cancelarFrete = async (f: FreteLog): Promise<boolean> => {
    if (!estaEmAberto(f)) { mostrarAviso('Este frete já está encerrado: não há o que cancelar.', 'atencao'); return false; }
    // a OP de envio espera o frete SAIR para seguir (FreteDaOp.ts): cancelar um frete que ainda não saiu deixa a OP esperando, e é bom a pessoa saber antes
    const esperaDaOp = (f.vinculo_tipo === 'op_os' || f.vinculo_tipo === 'opl') && f.status !== 'Em Trânsito'
      ? ' A OP ligada continua esperando o frete: abra outro frete para ela ou peça ao Comercial para ajustar a OP.' : '';
    const motivo = await pedirTexto(`Cancelar o frete "${f.descricao}"? Diga o motivo (pelo menos 5 letras).${esperaDaOp}`);
    if (motivo === null) return false;
    if (motivo.trim().length < 5) { mostrarAviso('Diga o motivo do cancelamento (pelo menos 5 letras).', 'atencao'); return false; }
    const novoRow = {
      status: 'Cancelado',
      observacoes: [f.observacoes, `Cancelado: ${motivo.trim()}`].filter(Boolean).join(' · '),
    };
    const falha = await gravarEtapa(f, String(f.status), novoRow);
    if (falha) { mostrarAviso(falha, 'erro'); return false; }
    // os níveis de aprovação que esperavam não valem mais (senão o aprovador ainda receberia o pedido)
    if (f.status === 'Aguardando Aprovação') await supabase.from('pcp_aprovacoes_fretes').update({ status: 'cancelado' }).eq('frete_id', f.id).eq('status', 'pendente');
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: f.id, changeType: 'UPDATE',
      oldRow: f, newRow: { ...f, ...novoRow }, user: currentUser, metadata: { motivo_cancelamento: motivo.trim() } });
    mostrarAviso('Frete cancelado.', 'ok');
    fetchAll();
    return true;
  };

  /** Muda a data prevista de entrega (a transportadora pediu mais prazo, o cliente adiou…). Vale enquanto o frete não foi entregue nem cancelado. */
  const reprogramarEntrega = async () => {
    if (!modalFrete || novaPrevista == null || salvandoPrevista) return;
    const nova = novaPrevista.trim();
    if (nova && !(/^\d{4}-\d{2}-\d{2}$/.test(nova) && !Number.isNaN(Date.parse(nova + 'T12:00:00')))) { mostrarAviso('A data prevista não é uma data válida.', 'atencao'); return; }
    if ((diaDe(modalFrete.data_prevista) || '') === nova) { setNovaPrevista(null); return; }
    setSalvandoPrevista(true);
    const { data, error } = await supabase.from('pcp_fretes').update({ data_prevista: nova || null }).eq('id', modalFrete.id).select('id');
    setSalvandoPrevista(false);
    if (error || !data || data.length === 0) { mostrarAviso('Não foi possível mudar a data prevista' + (error ? ': ' + explicarErroDoBanco(error) : ' (o banco não confirmou).'), 'erro'); return; }
    logChange({ module: 'logistica', entityType: 'pcp_fretes', entityId: modalFrete.id, changeType: 'UPDATE',
      oldRow: modalFrete, newRow: { ...modalFrete, data_prevista: nova || null }, user: currentUser, metadata: { campo: 'data_prevista' } });
    setModalFrete(m => m && ({ ...m, data_prevista: nova || null }));
    setNovaPrevista(null);
    mostrarAviso(nova ? `Entrega reprogramada para ${dataBR(nova)}.` : 'Data prevista removida.', 'ok');
    fetchAll(true);
  };

  /** O pedido de cotação pronto para colar no e-mail ou no WhatsApp da transportadora: só leva o que o frete tem. */
  const copiarPedidoDeCotacao = async (f: FreteLog, extras: { documentoDoCliente?: string | null; valorDaNota?: string | null } = {}) => {
    const valorDaNota = extras.valorDaNota ?? (podeVerValores(currentUser) && Number(f.valor_nota) > 0 ? fmtReal(Number(f.valor_nota)) : null);
    const ok = await copiarTexto(textoParaPedirCotacao({ frete: f, documentoDoCliente: extras.documentoDoCliente, valorDaNota }));
    mostrarAviso(ok ? 'Pedido de cotação copiado: cole no e-mail ou no WhatsApp da transportadora.' : 'Não foi possível copiar. Tente de novo ou anote os dados à mão.', ok ? 'ok' : 'erro');
  };

  // R7 (13/10/2026): `fmt` é o que aparece NA TELA e respeita a marca "ver valores" (desligada = ***); `fmtReal` é o valor de verdade, para os textos que vão para OUTRAS pessoas
  // (a menção de aprovação de frete precisa do valor mesmo quando quem pediu a aprovação não o vê)
  const fmtReal = (v: number | null | undefined) => v
    ? new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(v) : '—';
  const verValor = podeVerValores(currentUser);
  const fmt = (v: number | null | undefined) => (v && !verValor) ? '***' : fmtReal(v);
  const dataHora = (t: unknown) => (t ? new Date(String(t)).toLocaleString('pt-BR') : '—');

  // ── O que o quadro precisa para decidir selos, filtros e ordem ───────────────────────────────────────────────
  const hoje = hojeISO();
  const perfil = currentUser?.perfil;
  // qual saída conjunta aberta cada OP tem (o selo do cartão do frete)
  const saidaDaOp = useMemo(() => { const m = new Map<string, SaidaConjunta>(); for (const sc of saidas.lista) for (const mb of membrosDoGrupo(sc)) m.set(mb.id, sc); return m; }, [saidas.lista]);
  // 4.6: a retirada ativa de cada frete (a do FOB não tem frete e só aparece na visão "Retiradas")
  const retiradaPorFrete = useMemo(() => { const mp = new Map<string, RetiradaLida>(); for (const r of retiradasLidas.retiradas) if (r.frete_id) mp.set(r.frete_id, r); return mp; }, [retiradasLidas.retiradas]);
  const ctx = useMemo<ContextoDoFrete>(() => ({
    hoje,
    retirada: (f) => selosDaRetirada(retiradaPorFrete.get(String(f.id)) ?? null, retiradasLidas.ops.get(String(f.vinculo_id ?? '')) ?? null, Date.now()),
    cotacoes: cotacoesPorFrete,
    aprovacoes: aprovacoesPendentes,
    euAprovo: (f) => { const p = aprovacoesPendentes?.get(String(f.id)); return !!p && (p.perfis.includes(String(perfil)) || perfil === 'Admin'); },
    semEntrega: (f) => { const a = freteSemEntrega(f); return a ? { texto: rotuloSemEntrega(a), dica: explicacaoSemEntrega(a) } : null; },
    saidaConjunta: (f) => {
      const sc = f.vinculo_id && (f.vinculo_tipo === 'op_os' || f.vinculo_tipo === 'opl') ? saidaDaOp.get(String(f.vinculo_id)) : undefined;
      if (!sc) return situacaoDoFrete(f) === 'pronto' && saidas.erro ? { chave: 'saida', texto: 'Saída conjunta não conferida', familia: 'atencao', dica: 'Não foi possível ler as saídas conjuntas. Atualize o quadro.' } : null;
      const x = seloDoFreteNaSaida(sc);
      return { chave: 'saida', texto: x.texto, familia: x.familia, dica: x.dica };
    },
  }), [hoje, cotacoesPorFrete, aprovacoesPendentes, perfil, saidaDaOp, saidas.erro, retiradaPorFrete, retiradasLidas.ops]);
  const emRetiradas = visao === 'retiradas';
  // o número do chip "Retiradas": as cargas que aguardam retirada (a conta da própria visão)
  const aguardandoRetirada = useMemo(() => resumoDasRetiradas(montarLinhas({ retiradas: retiradasLidas.retiradas, ops: retiradasLidas.ops, fretes: fretes.map(paraFreteDaRetirada), agoraMs: Date.now() })).aguardando, [retiradasLidas, fretes]);

  const doSentido = useMemo(() => fretes.filter(f => passaNaDirecao(f, direcao)), [fretes, direcao]);
  const resumo = useMemo(() => resumoDoQuadro(doSentido, ctx), [doSentido, ctx]);
  const buscados = useMemo(() => doSentido.filter(f => estaNaJanelaDoQuadro(f, hoje, mostrarAntigos) && freteCombinaComABusca(f, busca)), [doSentido, hoje, mostrarAntigos, busca]);
  const visiveis = useMemo(() => buscados.filter(f => passaNoFiltro(f, filtro, ctx)), [buscados, filtro, ctx]);
  const contagemDoFiltro = useMemo(() => {
    const c: Record<string, number> = {};
    for (const x of FILTROS_DO_QUADRO) c[x.id] = buscados.filter(f => passaNoFiltro(f, x.id, ctx)).length;
    return c;
  }, [buscados, ctx]);
  const contagemDaDirecao = useMemo(() => {
    const c: Record<string, number> = {};
    for (const d of DIRECOES) c[d.id] = fretes.filter(f => passaNaDirecao(f, d.id) && situacaoDoFrete(f) !== 'cancelado' && estaNaJanelaDoQuadro(f, hoje, mostrarAntigos)).length;
    return c;
  }, [fretes, hoje, mostrarAntigos]);
  const semEntregaLista = useMemo(() => doSentido.filter(f => situacaoDoFrete(f) === 'transito').map(f => ({ f, a: freteSemEntrega(f) })).filter(x => x.a), [doSentido]);
  const colunas = filtro === 'cancelados' ? [COLUNA_DOS_CANCELADOS] : colunasDoQuadro(fretes.some(f => situacaoDoFrete(f) === 'pronto'));
  const transportadoras = useMemo(() => {
    const s = new Set<string>();
    for (const f of fretes) { const t = String(f.transportadora ?? '').trim(); if (t) s.add(t); }
    for (const c of cotacoes) { const t = String(c.transportadora_nome ?? '').trim(); if (t) s.add(t); }
    return [...s].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [fretes, cotacoes]);

  /** Soltar um cartão numa coluna (ou clicar no botão dele) abre a janela do passo: cada passo pede um dado e quem grava é a janela. */
  const levarPara = (f: FreteLog, para: SituacaoDoFrete) => {
    const via = passoAte(situacaoDoFrete(f), para);
    if (!via.pode) { mostrarAviso(via.porque, 'atencao'); return; }
    void abrirModalFrete(f, via.dica);
  };

  const itensDoMenu = (f: FreteLog): ItemMenu[] => {
    const s = situacaoDoFrete(f);
    const rastreio = /^https?:\/\//i.test(String(f.url_rastreio ?? '').trim()) ? String(f.url_rastreio).trim() : '';
    return [
      { rotulo: s === 'cotacao' ? 'Abrir e cotar' : 'Abrir', icone: mdiOpenInNew, onClick: () => { void abrirModalFrete(f); } },
      { rotulo: 'Copiar pedido de cotação', icone: mdiContentCopy, titulo: 'Copia os dados do frete prontos para colar no e-mail ou no WhatsApp da transportadora.', oculto: s !== 'cotacao', onClick: () => { void copiarPedidoDeCotacao(f); } },
      { rotulo: 'Abrir o rastreio', icone: mdiMapMarkerOutline, oculto: !rastreio, onClick: () => { window.open(rastreio, '_blank', 'noopener,noreferrer'); } },
      { rotulo: 'Desfazer o agrupamento da carga', icone: mdiLinkVariant, oculto: !f.grupo_envio_id || !estaEmAberto(f), onClick: () => { void desfazerGrupo(String(f.grupo_envio_id)); } },
      { rotulo: 'Cancelar frete', icone: mdiTrashCanOutline, perigo: true, oculto: !estaEmAberto(f), onClick: () => { void cancelarFrete(f); } },
    ];
  };

  // ── A janela do frete ───────────────────────────────────────────────────────────────────────────────────────────
  const m = modalFrete;
  const sitModal: SituacaoDoFrete | null = m ? situacaoDoFrete(m) : null;
  const selosModal = m ? selosDoFrete(m, ctx) : [];
  const nivelAtivo = aprovacoesFrete.find(a => a.status === 'pendente');
  const historicoAprov = aprovacoesFrete.filter(a => a.status !== 'pendente');
  const aprovadoresDoNivel = nivelAtivo ? (alcadasFrete.find(a => a.nivel === nivelAtivo.nivel)?.perfis_aprovadores || []) : [];
  const possoAprovar = !!nivelAtivo && souAprovadorParaFrete(nivelAtivo);
  const maisBarata = idDaCotacaoMaisBarata(cotacoes);
  // a aprovação só existe quando o valor passa da alçada; frete que já saiu sem passar por ela mostra a etapa pulada (sem o valor, vale que passou)
  const passouPelaAprovacaoDe = (f: FreteLog) => f.valor_frete == null || alcadasFrete.some(a => Number(a.valor_minimo) <= Number(f.valor_frete || 0));
  const cancelarEFechar = async () => { if (m && await cancelarFrete(m)) fecharModalFrete(); };
  const faltaParaConfirmar = [!vencedoraId && 'escolher a transportadora vencedora', !justificativa.trim() && 'escrever a justificativa'].filter(Boolean).join(' e ');
  // 04/12/2026 ("Uma operação, dois CNPJ"): o frete é de UM CNPJ, e ninguém o digita: o banco grava ao criar (pela OP, pela OS ou pela compra ligada). Frete anterior à regra
  // mostra a empresa da OP ligada, lida na hora; sem pista, não mostra nada (nunca vira ACN).
  const empresaDoFrete = m ? (codigoDaEmpresa(m.empresa) || codigoDaEmpresa(opDoFrete?.faturamento_empresa)) : null;
  const temDadosDoTransporte = !!m && !!(opDoFrete || empresaDoFrete || m.cnpj_cpf_pagador || m.cep_origem || m.cep_destino || m.cnpj_cpf_remetente || m.cnpj_cpf_destinatario || m.valor_nota ||
    m.quantidade_volumes || m.peso_total || m.medida_altura || m.medida_largura || m.medida_comprimento || m.destino_endereco);

  // ── A moldura (visual novo, etapa 12, 25/12/2026) ──
  const temFretes = lido && fretes.length > 0;
  const mostraLista = visao === 'lista' && temFretes;
  // Quadro e Lista ocupam a altura da tela e rolam por dentro; a Tabela rola com a página, e o Quadro também no celular
  const rola = !(mostraLista || (visao === 'quadro' && temFretes && !celular) || (emRetiradas && lido && visaoDasRetiradas() === 'lista'));
  const temFaixas = !!erroDeLeitura || (lido && !emRetiradas && ((semEntregaLista.length > 0 && filtro !== 'sem-entrega') || !!saidas.erro || saidas.lista.length > 0)) || (!emRetiradas && aproveitamentos.length > 0);
  const faixas = temFaixas && (
    <div className="acn-pcp-faixas acn-fre-faixas">
      {erroDeLeitura && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => { void fetchAll(); }}>Tentar de novo</Botao>}>
          Não foi possível ler os fretes: {erroDeLeitura}. {lido ? 'O quadro mostra o que foi lido da última vez.' : ''}
        </Faixa>
      )}

      {/* Frete que saiu e cuja entrega ninguém confirmou (pedido do usuário em 29/10/2026): 5 dias desde a coleta ou a data prevista já passada. A mesma conta avisa o vendedor da OP nas Menções (função do banco). */}
      {lido && !emRetiradas && semEntregaLista.length > 0 && filtro !== 'sem-entrega' && (() => {
        const maisAntigo = semEntregaLista.reduce((x, y) => ((y.a!.dias ?? 0) > (x.a!.dias ?? 0) ? y : x), semEntregaLista[0]);
        return (
          <Faixa tom="erro" icone={mdiAlertOutline} acao={<Botao pequeno onClick={() => setFiltro('sem-entrega')}>Ver quais</Botao>}>
            <strong>{semEntregaLista.length} frete{semEntregaLista.length === 1 ? '' : 's'} em trânsito sem entrega confirmada.</strong>{' '}
            O mais antigo é {maisAntigo.f.descricao}{maisAntigo.a!.dias != null ? `, que saiu há ${maisAntigo.a!.dias} dia${maisAntigo.a!.dias === 1 ? '' : 's'}` : ''}.
            Confirme a chegada e anexe o canhoto, ou cancele o frete se ele não saiu. O vendedor da OP também é avisado, pelas Menções.
          </Faixa>
        );
      })()}

      {/* Saídas conjuntas abertas (11/12/2026): OPs de envio que saem no mesmo dia; a Logística registra a saída do grupo quando todas estão prontas */}
      {lido && !emRetiradas && <SaidasConjuntasNaLogistica saidas={saidas.lista} erro={saidas.erro} currentUser={currentUser} aoMudar={() => { void fetchAll(true); }} />}

      {/* ── APROVEITAMENTO DE FRETE ──
          Aparece só quando existe oportunidade real. Envio sem data prevista fica
          de fora de propósito: sem data não dá pra afirmar que é o mesmo período,
          e sugerir junção errada sai mais caro que não sugerir. */}
      {!emRetiradas && aproveitamentos.length > 0 && (
        <section className="acn-vn-cartao acn-fre-aprov" data-teste="aproveitamento">
          <div className="acn-fre-aprov-cab">
            <button type="button" aria-expanded={verAproveitamento} onClick={() => setVerAproveitamento(v => !v)}>
              <Icone path={mdiLightbulbOnOutline} size={18} /><span>Aproveitamento de frete: {aproveitamentos.length} oportunidade(s) de juntar envios</span><Icone path={verAproveitamento ? mdiChevronUp : mdiChevronDown} size={20} />
            </button>
            {verAproveitamento && (
              <span className="acn-aprov-janela">
                Mesma região, entrega em até{' '}
                <select className="acn-input acn-select-mini" aria-label="Prazo entre as entregas" value={janelaDias} onChange={e => setJanelaDias(Number(e.target.value))}>
                  <option value={7}>7 dias (mesma semana)</option>
                  <option value={15}>15 dias</option>
                  <option value={30}>30 dias</option>
                </select>
              </span>
            )}
          </div>
          {verAproveitamento && <div className="acn-aprov-corpo">
            {aproveitamentos.map(g => (
              <div key={g.chave} className="acn-aprov-grupo">
                <div className="acn-aprov-topo">
                  <div>
                    <div className="acn-aprov-titulo">
                      <Icone path={mdiMapMarkerOutline} size={16} /> {g.regiao} — {g.fretes.length} envios
                    </div>
                    <div className="acn-aprov-sub">
                      Entregas entre {dataBR(g.dataMin)} e {dataBR(g.dataMax)} · {g.pesoTotal} kg · {g.volumesTotal} volume(s)
                    </div>
                  </div>
                  <Botao variante="primario" pequeno icone={mdiTruckFastOutline}
                    disabled={juntando === g.chave} onClick={() => { void juntarGrupo(g); }}>
                    {juntando === g.chave ? 'Agrupando...' : 'Juntar numa carga'}
                  </Botao>
                </div>
                <div className="acn-aprov-itens">
                  {g.fretes.map((f: FreteLog) => (
                    <div key={f.id} className="acn-aprov-item">
                      {f.descricao} · prev. {dataBR(f.data_prevista)}
                      {f.peso_total ? ` · ${f.peso_total} kg` : ''}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>}
        </section>
      )}

    </div>
  );
  const barra = (
    <div className="acn-pcp-topo acn-fre-barra acn-fre-filtros" data-aberta={mostraLista && escolhido ? '' : undefined}>
      <BarraVn direita={<>
        <VisaoVn ativo={visao} onChange={id => setVisao(id || 'quadro')}
          itens={[
            { id: 'quadro', rotulo: 'Quadro', titulo: 'Os fretes por etapa; soltar um cartão noutra etapa abre a janela do passo' },
            { id: 'lista', rotulo: 'Lista', titulo: 'Um frete por vez, com a rota, a carga e o próximo passo ao lado' },
            { id: 'tabela', rotulo: 'Tabela', titulo: 'Todas as colunas' },
            { id: 'retiradas', rotulo: 'Retiradas', titulo: 'Coleta combinada e carga retirada: o FOB esperando o cliente e a coleta dos fretes. "Em trânsito" quer dizer só que a transportadora foi escolhida.', contagem: retiradasLidas.erro ? undefined : aguardandoRetirada },
          ]} />
        <Botao variante="secundario" icone={mdiRefresh} disabled={loading} title={loading ? 'Atualizando…' : 'Atualizar'} aria-label="Atualizar" onClick={() => { void fetchAll(); }} />
        <Botao variante="primario" icone={mdiPlus} onClick={() => setNovoAberto(direcao === 'inbound' ? 'inbound' : 'outbound')}>Novo frete</Botao>
      </>}>
        <BuscaVn className="acn-fre-busca" valor={busca} onChange={setBusca} dica="Frete, OP, destino, transportadora, CT-e, rastreio…" aria-label="Buscar fretes" />
        {!emRetiradas && <Chips rotulo="Sentido do frete" ativo={direcao} onChange={id => setDirecao(id || 'todas')}
          itens={DIRECOES.map(d => ({ id: d.id, rotulo: d.rotulo, titulo: d.dica, contagem: contagemDaDirecao[d.id], icone: d.id === 'inbound' ? mdiTrayArrowDown : d.id === 'outbound' ? mdiTrayArrowUp : undefined }))} />}
        {!emRetiradas && (
          <div className="acn-fre-linha">
            <Chips rotulo="Filtrar fretes" ativo={filtro} onChange={id => setFiltro(id || 'todos')}
              itens={FILTROS_DO_QUADRO.map(x => ({ id: x.id, rotulo: x.rotulo, titulo: x.dica, contagem: x.id === 'todos' ? undefined : contagemDoFiltro[x.id] }))} />
            <label className="acn-fre-tudo"><input type="checkbox" checked={mostrarAntigos} onChange={e => setMostrarAntigos(e.target.checked)} /> Mostrar entregues há mais de 30 dias</label>
          </div>
        )}
      </BarraVn>
      {!emRetiradas && <ResumoDosFretes resumo={resumo} carregando={!lido} filtro={filtro} aoFiltrar={(x: FiltroDoQuadro) => setFiltro(x)} />}
    </div>
  );
  const retiradaDe = (f: FreteLog) => ehDeSaida(f) && (
    <RetiradaDoFrete frete={f} retirada={retiradaPorFrete.get(String(f.id)) ?? null} op={retiradasLidas.ops.get(String(f.vinculo_id ?? '')) ?? null} lidas={retiradasLidas} usuario={currentUser}
      aoMudar={() => { void fetchAll(true); }} />
  );

  return (
    <>
    <TelaVn className="acn-fre acn-tcv" abas={abas} rola={rola} barra={<>{faixas}{barra}</>}>
      {!lido && !erroDeLeitura && <div className="acn-vn-vazio">Lendo os fretes…</div>}
      {lido && !emRetiradas && fretes.length === 0 && !erroDeLeitura && (
        <div className="acn-vn-vazio">
          Nenhum frete registrado ainda.
          <div><Botao variante="primario" icone={mdiPlus} onClick={() => setNovoAberto('outbound')}>Registrar o primeiro frete</Botao></div>
        </div>
      )}
      {lido && emRetiradas && (
        <RetiradasDaLogistica fretes={fretes} lidas={retiradasLidas} carregando={false} busca={busca} usuario={currentUser}
          aoTrocarVisao={() => redesenhar(n => n + 1)} aoRecarregar={() => { void fetchAll(true); }} aoAbrirFrete={f => { void abrirModalFrete(f); }} />
      )}
      {temFretes && visao === 'quadro' && (
        <QuadroDeFretes colunas={colunas} fretes={visiveis} ctx={ctx} verValor={verValor} naoLidos={fretesNaoLidos as Set<string>}
          aoAbrir={f => { void abrirModalFrete(f); }} aoSoltar={levarPara} itensDoMenu={itensDoMenu} />
      )}
      {mostraLista && (
        <ListaDosFretes fretes={visiveis} todos={fretes} ctx={ctx} verValor={verValor} naoLidos={fretesNaoLidos as Set<string>} erro={!!erroDeLeitura} buscando={!!busca.trim()} escolhido={escolhido} aoEscolher={setEscolhido}
          aoAbrir={f => { void abrirModalFrete(f); }} itensDoMenu={itensDoMenu} passouPelaAprovacao={passouPelaAprovacaoDe} retirada={retiradaDe} />
      )}
      {temFretes && visao === 'tabela' && (
        visiveis.length === 0
          ? <div className="acn-empty">Nenhum frete com este filtro.</div>
          : <TabelaDeFretes fretes={visiveis} ctx={ctx} verValor={verValor} naoLidos={fretesNaoLidos as Set<string>} aoAbrir={f => { void abrirModalFrete(f); }} itensDoMenu={itensDoMenu} />
      )}
    </TelaVn>

      {novoAberto && (
        <NovoFreteModal pedidosCompra={pedidosCompra} currentUser={currentUser} direcaoInicial={novoAberto}
          onClose={() => setNovoAberto(false)} aoCriar={() => fetchAll()} />
      )}

      <datalist id="acn-fre-transportadoras">{transportadoras.map(t => <option key={t} value={t} />)}</datalist>

      {/* ── A JANELA DO FRETE: ao lado, a carga e a data; no meio, o passo em que o frete está ── */}
      {m && sitModal && (
        <JanelaVn className="acn-fre-jan" tamanho="media" nome={`Frete ${m.descricao}`} titulo={`Frete — ${m.descricao}`} onFechar={fecharModalFrete} ladoPrimeiro
          sub={<><Icone path={mdiMapMarkerOutline} size={15} /> {m.origem || '—'} → {m.destino || '—'}</>}
          selos={<div className="acn-fre-topo">
            <TagDoSentido f={m} />
            <Selo status={m.status} />
            {selosModal.map(x => <Selo key={x.chave} familia={x.familia} ponto={false} title={x.dica}>{x.texto}</Selo>)}
          </div>}
          acoes={<Botao variante="discreto" icone={mdiLink} title="Copiar o link deste pedido de frete para colar numa mensagem ou e-mail" aria-label="Copiar o link deste pedido de frete" onClick={() => copiarLinkDoRegistroComAviso('logistica', 'frete', String(m.id), 'do pedido de frete')} />}
          lado={<>
              {/* a data prevista muda: a transportadora pediu mais prazo, o cliente adiou… */}
              {estaEmAberto(m) && (
                <div className="acn-pcp-caixa acn-fre-prev">
                  <span><Icone path={mdiCalendarOutline} size={15} /> Entrega prevista: <strong>{m.data_prevista ? dataBR(m.data_prevista) : 'sem data'}</strong></span>
                  {novaPrevista == null
                    ? <Botao pequeno icone={mdiPencilOutline} onClick={() => setNovaPrevista(diaDe(m.data_prevista) || '')}>Reprogramar</Botao>
                    : (
                      <>
                        <input type="date" className="acn-input acn-fre-prev-campo" value={novaPrevista} aria-label="Nova data prevista de entrega" onChange={e => setNovaPrevista(e.target.value)} />
                        <Botao pequeno variante="primario" icone={mdiCheck} disabled={salvandoPrevista} onClick={() => { void reprogramarEntrega(); }}>{salvandoPrevista ? 'Salvando…' : 'Salvar data'}</Botao>
                        <Botao pequeno disabled={salvandoPrevista} onClick={() => setNovaPrevista(null)}>Cancelar</Botao>
                      </>
                    )}
                </div>
              )}

              {temDadosDoTransporte && (
                <ParteVn titulo="Dados do transporte">
                <div className="acn-pcp-caixa acn-fre-dados">
                  {empresaDoFrete && <div data-frete-empresa={empresaDoFrete}><LinhaVn nome="Empresa do frete">{rotuloDaEmpresa(empresaDoFrete)} <span className="acn-fraco">({codigoDaEmpresa(m.empresa) ? 'gravada no frete' : 'a da OP ligada'})</span></LinhaVn></div>}
                  {m.cnpj_cpf_pagador && <LinhaVn nome="Pagador">{m.cnpj_cpf_pagador}</LinhaVn>}
                  {(m.cep_origem || m.cep_destino) && <LinhaVn nome="CEP">{m.cep_origem || '—'} → {m.cep_destino || '—'}</LinhaVn>}
                  {/* endereço completo que o vendedor informou ao gerar a OP, copiado na embalagem (15/10/2026) */}
                  {m.destino_endereco
                    ? <LinhaVn nome="Endereço de entrega">{m.destino_endereco}{m.destino && ` — ${m.destino}`}</LinhaVn>
                    : m.vinculo_tipo === 'op_os' && <LinhaVn nome="Endereço de entrega"><span className="acn-fraco">completo não informado (só CEP, cidade e UF) — peça ao vendedor</span></LinhaVn>}
                  {(m.destino_destinatario || m.destino_telefone) && (
                    <LinhaVn nome="Quem recebe">{[m.destino_destinatario, m.destino_telefone].filter(Boolean).join(' · ')}</LinhaVn>
                  )}
                  {m.cnpj_cpf_remetente && <LinhaVn nome="Remetente">{m.cnpj_cpf_remetente}</LinhaVn>}
                  {m.cnpj_cpf_destinatario && <LinhaVn nome="Destinatário">{m.cnpj_cpf_destinatario}</LinhaVn>}
                  {/* 27/11/2026: frete sem o CPF/CNPJ digitado mostra o do cliente da OP ligada (digitado na OP, do cadastro ou, por último, o de faturamento, sempre dizendo de onde veio) */}
                  {!m.cnpj_cpf_destinatario && docDaOp && (
                    <LinhaVn nome="CPF/CNPJ do cliente">{formatarDocumento(docDaOp.documento)}{RODAPE_DA_ORIGEM[docDaOp.origem] && <span className="acn-fraco"> ({RODAPE_DA_ORIGEM[docDaOp.origem]})</span>}</LinhaVn>
                  )}
                  {m.valor_nota && <LinhaVn nome="Valor NF">{fmt(m.valor_nota)}</LinhaVn>}
                  {!m.valor_nota && opDoFrete && verValor && (
                    valorNfDaOp != null
                      ? <LinhaVn nome="Valor da NF-e">{fmt(valorNfDaOp)} <span className="acn-fraco">(valor total da OP)</span></LinhaVn>
                      : <LinhaVn nome="Valor da NF-e"><span className="acn-fraco">a OP não tem valor total lançado</span></LinhaVn>
                  )}
                  {m.quantidade_volumes && <LinhaVn nome="Volumes">{m.quantidade_volumes}</LinhaVn>}
                  {m.peso_total && <LinhaVn nome="Peso">{String(m.peso_total).replace('.', ',')} kg</LinhaVn>}
                  {/* em cm: é a unidade que a embalagem do Almoxarifado grava (os fretes reais têm de 10 a 100); aqui estava escrito "m" */}
                  {(m.medida_altura || m.medida_largura || m.medida_comprimento) ? (
                    <LinhaVn nome="Medidas (AxLxC)">{m.medida_altura || '—'} x {m.medida_largura || '—'} x {m.medida_comprimento || '—'} cm</LinhaVn>
                  ) : (
                    <LinhaVn nome="Medidas (AxLxC)"><span className="acn-fraco">não informadas</span></LinhaVn>
                  )}
                  <LinhaVn nome="Aberto por">{m.criado_por_nome || '—'} · {dataBR(m.criado_em)}</LinhaVn>
                </div>
                </ParteVn>
              )}

              {opDoFrete && !m.cnpj_cpf_destinatario && (!docDaOp || docDaOp.origem !== 'op') && !erroDadosDaOp && (
                <div className="acn-quadro acn-log-doc">
                  {docDaOp
                    ? <div><strong>Confirmar o CPF/CNPJ do cliente na OP {opDoFrete.opl}?</strong> <span className="acn-fraco">O número acima {RODAPE_DA_ORIGEM[docDaOp.origem]}.</span></div>
                    : <Faixa tom="erro" icone={mdiAlertOutline}>A OP {opDoFrete.opl} não tem o <strong>CPF/CNPJ do cliente</strong> (ele é pedido na abertura da OP de envio de material). Informe aqui ou peça ao vendedor da OP.</Faixa>}
                  <div className="acn-acoes-linha quebra">
                    {docDaOp
                      ? <Botao pequeno variante="primario" disabled={!!ocupadoDoc} onClick={() => { void gravarDocumentoNaOp(docDaOp.documento); }}>Gravar na OP</Botao>
                      : (
                        <>
                          <input className="acn-input acn-log-doc-campo" inputMode="numeric" placeholder="CPF ou CNPJ do cliente" value={docDigitado}
                            onChange={e => setDocDigitado(formatarDocumento(e.target.value))} aria-label="CPF ou CNPJ do cliente" />
                          <Botao pequeno variante="primario" disabled={!!ocupadoDoc || !docDigitado} onClick={() => {
                            const falha = erroDoDocumentoDoCliente(docDigitado, true);
                            if (falha) { mostrarAviso(falha, 'atencao'); return; }
                            void gravarDocumentoNaOp(docDigitado);
                          }}>Salvar na OP</Botao>
                        </>
                      )}
                    {!docDaOp && <Botao pequeno disabled={!!ocupadoDoc} onClick={() => { void pedirDocumentoAoComercial(); }}>Pedir ao vendedor</Botao>}
                  </div>
                </div>
              )}

              <div className="acn-acoes-linha quebra">
                {podeEditarEmbalagem(m) && !editEmb && <Botao pequeno icone={mdiPencilOutline} onClick={abrirEdicaoEmbalagem}>Editar embalagem</Botao>}
                {sitModal === 'cotacao' && (
                  <Botao pequeno icone={mdiContentCopy} title="Copia os dados do frete prontos para colar no e-mail ou no WhatsApp da transportadora."
                    onClick={() => { void copiarPedidoDeCotacao(m, { documentoDoCliente: docDaOp ? formatarDocumento(docDaOp.documento) : null, valorDaNota: opDoFrete && verValor && valorNfDaOp != null ? fmtReal(valorNfDaOp) : null }); }}>
                    Copiar pedido de cotação
                  </Botao>
                )}
              </div>

              {retiradaDe(m)}
          </>}
          rodape={<>
              {sitModal === 'cotacao' && (
                <>
                  <Botao variante="primario" icone={mdiCheck} onClick={() => { void confirmarFreteComVencedora(); }} disabled={confirmando || cotacoes.length === 0 || !vencedoraId || !justificativa.trim()}>
                    {confirmando ? 'Confirmando...' : 'Confirmar transportadora'}
                  </Botao>
                </>
              )}
              {sitModal === 'aprovacao' && nivelAtivo && (
                <>
                  <Botao variante="primario" icone={mdiCheck} onClick={() => { void aprovarNivelFreteAtivo(); }} disabled={respondendoAprovacao || !possoAprovar} title={possoAprovar ? undefined : `Só aprova: ${aprovadoresDoNivel.join(', ') || '—'}`}>
                    {respondendoAprovacao ? 'Processando...' : 'Aprovar'}
                  </Botao>
                  <Botao variante="perigo" icone={mdiClose} onClick={() => { void rejeitarNivelFreteAtivo(); }} disabled={respondendoAprovacao || !possoAprovar} title={possoAprovar ? undefined : `Só aprova: ${aprovadoresDoNivel.join(', ') || '—'}`}>Rejeitar</Botao>
                </>
              )}
              {sitModal === 'pronto' && (
                <Botao variante="primario" icone={mdiTruckFastOutline} disabled={registrandoSaida} onClick={() => { void registrarSaidaDoFrete(); }}>
                  {registrandoSaida ? 'Registrando…' : m.vinculo_id && saidaDaOp.get(String(m.vinculo_id)) ? 'Registrar a saída do grupo' : 'Registrar a saída'}
                </Botao>
              )}
              {sitModal === 'transito' && (
                <Botao variante="primario" icone={mdiCheck} onClick={() => { void marcarEntregue(); }} disabled={!canhotoFile || enviandoCanhoto}>
                  {enviandoCanhoto ? 'Enviando...' : !canhotoFile ? 'Marcar como entregue (anexe o canhoto)' : 'Marcar como entregue'}
                </Botao>
              )}
              <Botao onClick={fecharModalFrete}>Fechar</Botao>
              {sitModal === 'cotacao' && faltaParaConfirmar && cotacoes.length > 0 && <span className="acn-ajuda acn-fre-rodape-dica">Falta {faltaParaConfirmar}.</span>}
              {estaEmAberto(m) && <Botao variante="perigo-sec" icone={mdiTrashCanOutline} className="acn-fre-rodape-fim" onClick={() => { void cancelarEFechar(); }}>Cancelar frete</Botao>}
          </>}>
            <div className="acn-fre-corpo">
              <EtapasDoFrete situacao={sitModal} passouPelaAprovacao={passouPelaAprovacaoDe(m)} />
              {dicaDoPasso && estaEmAberto(m) && <Faixa tom="info" icone={mdiLightbulbOnOutline}>{dicaDoPasso}</Faixa>}
              {m.status === 'Cancelado' && <Faixa tom="info" icone={mdiAlertOutline}>{m.observacoes || 'Frete cancelado.'}</Faixa>}
              {/* Onda 3 do Comercial (3.3): o Comercial corrigiu o endereço da OP e o frete já não estava em cotação */}
              {opDoFrete && m.direcao !== 'inbound' && m.status !== 'Entregue' && m.status !== 'Cancelado' && freteComOutroEndereco(m, opDoFrete) && (
                <div data-teste="endereco-diferente">
                  <Faixa tom="erro" icone={mdiAlertOutline}>O endereço da OP {opDoFrete.opl} é diferente do deste frete: {destinoDoFrete(opDoFrete).destino_endereco || destinoDoFrete(opDoFrete).destino}, CEP {destinoDoFrete(opDoFrete).cep_destino}. Confira antes de despachar.</Faixa>
                </div>
              )}
              {erroDadosDaOp && <Faixa tom="atencao" icone={mdiAlertOutline}>{erroDadosDaOp} O CPF/CNPJ e o valor da NF-e podem estar incompletos aqui; feche e abra o frete de novo.</Faixa>}
              {/* OP FOB (o cliente paga o frete) não passa pela cotação: se um frete foi ligado a ela por outro caminho, a Logística precisa saber antes de cotar (15/10/2026) */}
              {opDoFrete?.frete_responsavel === 'FOB' && (
                <Faixa tom="atencao" icone={mdiAlertOutline}>
                  A OP {opDoFrete.opl} está marcada como <strong>FOB — frete por conta do cliente</strong>. Em geral ela não passa por cotação: confirme com o Comercial antes de cotar.
                </Faixa>
              )}

              {m.vinculo_desc && (
                <Faixa tom="info" icone={mdiLinkVariant}>
                  Vinculado a {m.vinculo_tipo === 'licitacao' ? 'Licitação' : 'OP/OS'}: {m.vinculo_desc}
                </Faixa>
              )}

              {/* 16/12/2026: os seriais da OP (ou desta remessa) à vista enquanto a Logística cota o frete; só lidos com a janela aberta */}
              {(m.vinculo_tipo === 'op_os' || m.vinculo_tipo === 'opl') && m.vinculo_id && <SeriaisDaCarga opl_id={String(m.vinculo_id)} frete_id={String(m.id)} />}

              {editEmb && (
                <div className="acn-quadro">
                  <div className="acn-label">Embalagem do frete — volumes, peso e medidas (todos obrigatórios)</div>
                  {cotacoes.length > 0 && (
                    <Faixa tom="atencao" icone={mdiAlertOutline}>
                      Já há {cotacoes.length} cotação(ões) neste frete: as transportadoras cotaram com as medidas antigas. Avise-as ou refaça a cotação.
                    </Faixa>
                  )}
                  <div className="form-row">
                    <div className="form-group">
                      <label className="acn-label" htmlFor="emb-vol">Volumes *</label>
                      <input id="emb-vol" type="number" min={1} className="acn-input" value={editEmb.volumes}
                        onChange={e => setEditEmb({ ...editEmb, volumes: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="acn-label" htmlFor="emb-peso">Peso total (kg) *</label>
                      <input id="emb-peso" className="acn-input" value={editEmb.peso} placeholder="Ex: 12,5"
                        onChange={e => setEditEmb({ ...editEmb, peso: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="acn-label" htmlFor="emb-alt">Altura (cm) *</label>
                      <input id="emb-alt" className="acn-input" value={editEmb.altura}
                        onChange={e => setEditEmb({ ...editEmb, altura: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="acn-label" htmlFor="emb-larg">Largura (cm) *</label>
                      <input id="emb-larg" className="acn-input" value={editEmb.largura}
                        onChange={e => setEditEmb({ ...editEmb, largura: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="acn-label" htmlFor="emb-comp">Comprimento (cm) *</label>
                      <input id="emb-comp" className="acn-input" value={editEmb.comprimento}
                        onChange={e => setEditEmb({ ...editEmb, comprimento: e.target.value })} />
                    </div>
                  </div>
                  <div className="acn-acoes-linha">
                    <Botao pequeno variante="primario" icone={mdiContentSaveOutline} onClick={() => { void salvarEmbalagem(); }} disabled={salvandoEmb}>
                      {salvandoEmb ? 'Salvando...' : 'Salvar embalagem'}
                    </Botao>
                    <Botao pequeno onClick={() => setEditEmb(null)} disabled={salvandoEmb}>Cancelar</Botao>
                  </div>
                </div>
              )}

              {/* ── COTAÇÃO ── */}
              {sitModal === 'cotacao' && (
                <>
                  <h3 className="acn-fre-parte">Cotações das transportadoras{!loadingCotacoes && cotacoes.length > 0 ? ` (${cotacoes.length})` : ''}</h3>
                  {loadingCotacoes ? (
                    <div className="acn-empty">Carregando...</div>
                  ) : (
                    <div className="acn-cotacoes">
                      {cotacoes.length === 0 && (
                        <div className="acn-empty">Nenhuma cotação registrada ainda. O ideal são 3, mas dá para confirmar com menos quando não houver 3 transportadoras disponíveis.</div>
                      )}
                      {cotacoes.map((c) => (
                        <label key={c.id} className={'acn-cotacao' + (vencedoraId === c.id ? ' on' : '')}>
                          <input type="radio" name="vencedoraFrete" checked={vencedoraId === c.id} onChange={() => setVencedoraId(c.id)} />
                          <div className="acn-cotacao-corpo">
                            <div className="acn-cotacao-nome">
                              {c.transportadora_nome}
                              {maisBarata === c.id && <Selo familia="info" ponto={false} title="O menor valor entre as cotações registradas.">Menor valor</Selo>}
                              {vencedoraId === c.id && <Selo familia="ok" ponto={false}>Vencedora</Selo>}
                            </div>
                            <div className="acn-cotacao-sub">
                              {c.valor ? fmt(c.valor) : '—'}
                              {c.condicao_pagamento ? ` · ${c.condicao_pagamento}` : ''}
                              {c.prazo_entrega ? ` · prazo: ${c.prazo_entrega}` : ''}
                            </div>
                            {c.anexo_url && (
                              <LinkDeArquivo nome={c.anexo_nome} valor={c.anexo_url} className="acn-link-icone"><Icone path={mdiPaperclip} size={13} /> {c.anexo_nome}</LinkDeArquivo>
                            )}
                          </div>
                          <Botao pequeno variante="perigo-sec" icone={mdiTrashCanOutline} title="Remover" aria-label="Remover cotação"
                            onClick={(e) => { e.preventDefault(); void excluirCotacao(c.id); }} />
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="acn-quadro">
                    <div className="acn-quadro-titulo">Nova cotação de transportadora</div>
                    <div className="acn-grade-2">
                      <div>
                        <label className="acn-label">Transportadora *</label>
                        <input className="acn-input" list="acn-fre-transportadoras" value={novaCotacao.transportadora_nome}
                          onChange={e => setNovaCotacao(f => ({ ...f, transportadora_nome: e.target.value }))} />
                      </div>
                      <div>
                        <label className="acn-label">Valor (R$) *</label>
                        <CampoMoeda className="acn-input" value={novaCotacao.valor}
                          placeholder="Ex: 350,00"
                          onChange={reais => setNovaCotacao(f => ({ ...f, valor: reais }))} />
                      </div>
                      <div>
                        <label className="acn-label">Condição de pagamento</label>
                        <input className="acn-input" value={novaCotacao.condicao_pagamento}
                          onChange={e => setNovaCotacao(f => ({ ...f, condicao_pagamento: e.target.value }))} />
                      </div>
                      <div>
                        <label className="acn-label">Prazo de entrega</label>
                        <input className="acn-input" value={novaCotacao.prazo_entrega}
                          placeholder="Ex: 3 dias úteis"
                          onChange={e => setNovaCotacao(f => ({ ...f, prazo_entrega: e.target.value }))} />
                      </div>
                    </div>
                    <div>
                      <label className="acn-label">Anexo (PDF ou imagem)</label>
                      <input type="file" accept=".pdf,.png,.jpg,.jpeg"
                        onChange={e => setNovoAnexoCotacao(e.target.files?.[0] || null)} />
                    </div>
                    <Botao variante="primario" icone={mdiPlus} className="acn-botao-cheio" onClick={() => { void adicionarCotacao(); }} disabled={enviandoCotacao}>
                      {enviandoCotacao ? 'Enviando...' : 'Adicionar cotação'}
                    </Botao>
                  </div>

                  {cotacoes.length >= 1 && (
                    <div className="acn-modal-campo">
                      <label className="acn-label">Justificativa da cotação vencedora *</label>
                      <textarea className="acn-input" rows={2}
                        value={justificativa} onChange={e => setJustificativa(e.target.value)}
                        placeholder="Ex: Melhor prazo, apesar de não ser o menor valor..." />
                    </div>
                  )}
                  {cotacoes.length >= 1 && vencedoraId && (() => {
                    // 4.5 (15/12/2026): a data prevista passa a ser a da cotação vencedora (o prazo que a transportadora prometeu, contado de hoje) e o rastreio, se já houver, entra junto
                    const escolhida = cotacoes.find(c => c.id === vencedoraId);
                    const prev = escolhida ? previsaoPelaCotacao(escolhida.prazo_entrega, hojeISO()) : null;
                    const daOp = diaDe(m.data_prevista);
                    return (
                      <>
                        {prev && (
                          <div data-teste="previsao-da-cotacao">
                            {prev.ok ? (
                              <Faixa tom={daOp && prev.previsao.data > daOp ? 'atencao' : 'info'} icone={mdiCalendarOutline}>
                                <strong>Entrega prevista pela cotação: {prev.previsao.frase}.</strong>{' '}
                                {daOp ? (prev.previsao.data > daOp ? `Passa do dia que a OP pediu (${dataBR(daOp)}). ` : `A OP pediu até ${dataBR(daOp)}. `) : ''}
                                Ao confirmar, esta passa a ser a data prevista do frete.
                              </Faixa>
                            ) : (
                              <Faixa tom="atencao" icone={mdiAlertOutline}>
                                {prev.motivo} A data prevista continua {daOp ? `a da OP (${dataBR(daOp)})` : 'sem data'}; use "Reprogramar" depois se precisar.
                              </Faixa>
                            )}
                          </div>
                        )}
                        <div className="acn-grade-2" data-teste="rastreio-na-saida">
                          <div>
                            <label className="acn-label" htmlFor="fre-rastreio-codigo">Código de rastreio (se a transportadora já passou)</label>
                            <input id="fre-rastreio-codigo" className="acn-input" value={codigoRastreio} onChange={e => setCodigoRastreio(e.target.value)} />
                          </div>
                          <div>
                            <label className="acn-label" htmlFor="fre-rastreio-link">Link de rastreio (se tiver)</label>
                            <input id="fre-rastreio-link" className="acn-input" value={urlRastreio} placeholder="https://" onChange={e => setUrlRastreio(e.target.value)} />
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </>
              )}

              {/* ── APROVAÇÃO ── */}
              {sitModal === 'aprovacao' && (
                <>
                  <div className="acn-quadro tom-atencao acn-resumo">
                    <div><strong>Transportadora:</strong> {m.transportadora}</div>
                    <div><strong>Valor:</strong> {fmt(m.valor_frete)}</div>
                    <div><strong>Justificativa:</strong> {m.justificativa_vencedora}</div>
                  </div>
                  <h3 className="acn-fre-parte">Níveis de aprovação</h3>
                  {loadingCotacoes && <div className="acn-empty">Carregando...</div>}
                  <div className="acn-lista-niveis">
                    {historicoAprov.map(a => (
                      <div key={a.id} className={'acn-nivel ' + (a.status === 'aprovado' ? 'tom-ok' : 'tom-erro')}>
                        <strong>Nível {a.nivel} — {a.nivel_nome}</strong>: {a.status === 'aprovado' ? <Selo familia="ok">Aprovado</Selo> : a.status === 'rejeitado' ? <Selo familia="erro">Rejeitado</Selo> : a.status}
                        {a.respondido_por_nome && <span className="acn-fraco"> por {a.respondido_por_nome}</span>}
                        {a.resposta && <div className="acn-fraco">Motivo: {a.resposta}</div>}
                      </div>
                    ))}
                    {nivelAtivo && (
                      <Faixa tom={possoAprovar ? 'erro' : 'atencao'} icone={mdiClockOutline}>
                        <strong>Nível {nivelAtivo.nivel} — {nivelAtivo.nivel_nome}</strong>: {possoAprovar ? 'esperando a sua resposta.' : <>aguardando aprovação de {aprovadoresDoNivel.join(', ') || '—'}.</>}
                      </Faixa>
                    )}
                    {!nivelAtivo && !loadingCotacoes && <Faixa tom="atencao" icone={mdiAlertOutline}>Não há nível de aprovação pendente para este frete. Atualize o quadro; se continuar assim, chame o suporte.</Faixa>}
                  </div>
                </>
              )}

              {/* ── PRONTO PARA SAIR (saída conjunta, 11/12/2026) ── */}
              {sitModal === 'pronto' && (() => {
                const sc = m.vinculo_id ? saidaDaOp.get(String(m.vinculo_id)) : undefined;
                const p = sc ? prontidaoDaSaida(sc) : null;
                return (
                  <>
                    <div className="acn-quadro tom-info acn-resumo">
                      <div><strong>Transportadora:</strong> {m.transportadora}</div>
                      <div><strong>Valor:</strong> {fmt(m.valor_frete)}</div>
                      {m.justificativa_vencedora && <div><strong>Justificativa:</strong> {m.justificativa_vencedora}</div>}
                    </div>
                    {sc && p
                      ? <Faixa tom={p.podeSair ? 'erro' : 'info'} icone={mdiTruckFastOutline}><strong>Saída conjunta {sc.numero}:</strong> este frete sai no mesmo dia que os das outras OPs do grupo. {p.frase}. {p.podeSair ? 'Registre a saída do grupo: todos os fretes saem juntos.' : 'O grupo sai quando todas estiverem prontas.'}</Faixa>
                      : <Faixa tom="atencao">A OP deste frete não está mais numa saída conjunta (foi tirada do grupo ou o grupo foi desfeito){saidas.erro ? ', ou não foi possível ler as saídas conjuntas' : ''}. Registre a saída quando o frete sair.</Faixa>}
                  </>
                );
              })()}

              {/* ── EM TRÂNSITO ── */}
              {sitModal === 'transito' && (
                <>
                  <div className="acn-quadro tom-info acn-resumo">
                    <div><strong>Transportadora:</strong> {m.transportadora}</div>
                    <div><strong>Valor:</strong> {fmt(m.valor_frete)}</div>
                    <div><strong>Coletado em:</strong> {dataHora(m.data_coleta)}</div>
                  </div>
                  <div className="acn-quadro">
                    <div className="acn-quadro-titulo">CT-e e rastreio</div>
                    <div className="acn-grade-2">
                      <div>
                        <label className="acn-label">Número do CT-e</label>
                        <input className="acn-input" value={numeroCte}
                          onChange={e => setNumeroCte(e.target.value)} placeholder="Ex: 35260812345678000199570010000012341234567890" />
                      </div>
                      <div>
                        <label className="acn-label">Código de rastreio</label>
                        <input className="acn-input" value={codigoRastreio}
                          onChange={e => setCodigoRastreio(e.target.value)} placeholder="Ex: BR123456789BR" />
                      </div>
                    </div>
                    <div>
                      <label className="acn-label">Link de rastreio</label>
                      <input className="acn-input" value={urlRastreio}
                        onChange={e => setUrlRastreio(e.target.value)} placeholder="https://..." />
                    </div>
                    <Botao icone={mdiContentSaveOutline} onClick={() => { void salvarRastreio(); }} disabled={salvandoRastreio}>
                      {salvandoRastreio ? 'Salvando...' : 'Salvar CT-e e rastreio'}
                    </Botao>
                  </div>
                  <div className="acn-quadro tom-atencao">
                    <div className="acn-quadro-titulo">Canhoto obrigatório para marcar como entregue</div>
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => setCanhotoFile(e.target.files?.[0] || null)} />
                    {canhotoFile && <span className="acn-ajuda">{canhotoFile.name} ({(canhotoFile.size / 1024 / 1024).toFixed(1)} MB)</span>}
                  </div>
                </>
              )}

              {/* ── ENTREGUE ── */}
              {sitModal === 'entregue' && (
                <div className="acn-quadro tom-ok acn-resumo">
                  <div><strong>Transportadora:</strong> {m.transportadora}</div>
                  <div><strong>Valor:</strong> {fmt(m.valor_frete)}</div>
                  <div><strong>Coletado em:</strong> {dataHora(m.data_coleta)}</div>
                  <div><strong>Entregue em:</strong> {dataHora(m.data_entrega)}</div>
                  {m.numero_cte && <div><strong>CT-e:</strong> {m.numero_cte}</div>}
                  {m.codigo_rastreio && <div><strong>Rastreio:</strong> {m.codigo_rastreio}</div>}
                  {/^https?:\/\//i.test(String(m.url_rastreio ?? '').trim()) && (
                    <div><a className="acn-link-icone" href={String(m.url_rastreio).trim()} target="_blank" rel="noreferrer"><Icone path={mdiLinkVariant} size={14} /> Ver rastreio</a></div>
                  )}
                  {m.canhoto_url && (
                    <div><LinkDeArquivo nome={m.canhoto_nome} valor={m.canhoto_url} className="acn-link-icone"><Icone path={mdiPaperclip} size={14} /> Ver canhoto ({m.canhoto_nome})</LinkDeArquivo></div>
                  )}
                </div>
              )}
            </div>
        </JanelaVn>
      )}
    </>
  );
}
