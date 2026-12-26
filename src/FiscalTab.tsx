import { bancoFiscal as supabase } from './banco';
import { baseOplDe } from './BaseDoLote';
import { intervaloVisivel } from './IntervaloVisivel';
import { confirmar, mostrarAviso } from './Feedback';
import { lerRemessasAtivasDe } from './Remessas';
import React, { useState, useEffect, useRef } from 'react';
import { OplMovimentadas, DemandaFooter, OplDetalheModal, LinkOpl, filtrarOpls, VeiculoOuEnvio } from './AcnTabShared';
import { AbasVn, AcoesVn, BarraVn, BuscaVn, DadosVn, FaixaVn, ParteVn, SeloVn, TelaVn, TituloVn } from './VisualNovo';   // visual novo (etapa 21, 26/12/2026)
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { BlocoVn } from './VisualNovoBloco';
import { useListaOuTabela } from './VisualNovoUso';
import { marcarDetalheGravado } from './JanelaFecharFora';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { combinaBusca } from './SearchUtils';
import './visual-novo-fiscal.css';
import Linkify from './Linkify';
import { horasUteis } from './utils/horasUteis';
import { logChange, useUnreadMap } from './AuditSystem';
import { Botao, Chips, Selo, Tag, MenuAcoes, Faixa } from './Interface';
import { SeriaisDaOp } from './SeriaisDaOp';
import { explicarErroDoBanco } from './ErroDoBanco';
import { devolverOp } from './DevolverOp';
import { CATEGORIAS_DO_FISCAL, erroDaDevolucao } from './Devolucao';
import { mdiReceiptTextCheckOutline, mdiTruckCheckOutline, mdiEyeOutline, mdiUndoVariant, mdiClose, mdiAccountMultipleOutline, mdiCalendarEditOutline, mdiChevronDown, mdiChevronRight, mdiPaperclip, mdiLinkVariant } from '@mdi/js';
import { EquipeDaOpModal, lerSituacaoDaEquipe, faltaApontar } from './EquipeDaOp';
import { podeEditarEquipeDaOp } from './utils/permissoes';
import { FiscalAntecipadas } from './FaturamentoAntecipado';
import CampoDataDaNota from './CampoDataDaNota';
import CorrigirDataDaNotaModal from './CorrigirDataDaNotaModal';
import { CampoPdfDaNota, ModalAnexarPdfDaNota, PdfsDaOpFaturada, usePdfsDasNotas } from './FiscalNotaPdfTela';
import { anexarPdfsDasNotas } from './FiscalNotaPdfDados';
import { faltaDePdf, notasInformadas } from './FiscalNotaPdf';
import { podeVerValores } from './utils/permissoes';
import { ValorAFaturar, RecadoAoFiscal } from './FreteCobradoTela';
import { lerComposicaoDosValores } from './FreteCobradoDados';
import type { ComposicaoDoValor } from './FreteCobrado';
import { equipamentoDaOsParaOFiscal, dataDeFaturamentoDaNota, STATUS_AGUARDANDO_NOTA, STATUS_OS_FATURADA } from './SacFluxo';
import { SeloFluxosDoLote } from './FluxoMistoTela';
import { resolverDataDaNota, avisoDaDataRetroativa, textoDaDataNoHistorico, instanteDaNota, lerFechamentosAprovadosDoMes } from './DataDaNota';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';
import { codigoDaEmpresa, mesmaEmpresa, rotuloDaEmpresa } from './Empresas';
import type { OrdemSac } from './SacTipos';
import type { Database as BancoFis } from './banco/tipos.fiscal';

const semDado = (v: unknown) => !v || !String(v).trim();
const STATUS_FATURADA = ['Faturado e Disponivel para Entrega', 'Faturado'];
// A nota informada pode ser a NF-e de material, a NFS-e de serviço ou as duas: às vezes vende-se só serviço,
// às vezes só material, às vezes os dois juntos (regra definida com o usuário em 05/10/2026). Pelo menos uma.
const descricaoNotas = (nf: unknown, nfServ: unknown) => [nf && `NF-e ${nf}`, nfServ && `NFS-e ${nfServ}`].filter(Boolean).join(' · ');
const AVISO_SEM_NOTA = 'Informe ao menos uma nota: a NF-e (material) ou a NFS-e (serviço).';
const sufixoNum = (opl: string | null | undefined) => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };

import { podeCorrigirDataDaNota } from './utils/permissoes';
import { useAbaNoEndereco } from './AbaNoEndereco';
import EstoquePorEmpresaTela from './EstoquePorEmpresaTela';
import FiscalCadastrosTela from './FiscalCadastrosTela';
import FiscalConferidorTela from './FiscalConferidorTela';
import FiscalArquivoTela from './FiscalArquivoTela';
import FiscalEntradaTela from './FiscalEntradaTela';
import FiscalVeiculosTela from './FiscalVeiculosTela';
import { useProntidaoDasOps, SeloDaProntidao, DetalheDaProntidao, SeloDoTipoDeNota } from './FiscalProntidaoTela';
import { resumoDasProntidoes } from './FiscalProntidao';
import type { UsuarioLogado } from './UsuarioLogado';

/** O que a Lista mostra: um lote (uma venda, uma nota), uma OP ou uma OS. */
type ItemDaFila = { tipo: 'lote'; base: string } | { tipo: 'op' | 'faturada'; o: Opl } | { tipo: 'os' | 'os-faturada'; o: OrdemSac };
const chaveDoItem = (i: ItemDaFila) => i.tipo === 'lote' ? 'lote:' + i.base : (i.tipo === 'op' || i.tipo === 'faturada' ? 'op:' : 'os:') + i.o.id;
const GRUPOS_DA_FILA = [
  { id: 'espera', rotulo: 'OPs aguardando nota' }, { id: 'os', rotulo: 'OS aguardando nota' },
  { id: 'faturada', rotulo: 'Faturadas, aguardando entrega' }, { id: 'os-faturada', rotulo: 'OS faturadas, aguardando entrega' },
];
const grupoDoItem = (i: ItemDaFila) => i.tipo === 'lote' || i.tipo === 'op' ? 'espera' : i.tipo;
const DICA_DA_DATA = 'Dia em que a nota foi emitida. Deixe em hoje para registrar agora; escolha um dia anterior para lançar uma nota de mês passado.';

// O que era a tela inteira do Fiscal virou a aba "Faturamento" (26/11/2026, preparação do módulo fiscal).
type ErroAoFaturar = { id: string; opl: string; motivo: string };
function FaturamentoDoFiscal({ currentUser, aoIrAosCadastros }: { currentUser: UsuarioLogado; aoIrAosCadastros?: () => void }) {
  const [opls, setOpls] = useState<Opl[]>([]);
  const [ordensOS, setOrdensOS] = useState<OrdemSac[]>([]);
  const [loading, setLoading] = useState(false);
  const [nfs, setNfs] = useState<Record<string, string>>({});
  // Nota de serviço (NFS-e) ao lado da NF-e de material — só os faturamentos que saem com as duas preenchem (05/10/2026)
  const [nfsServico, setNfsServico] = useState<Record<string, string>>({});
  // Data da nota (26/10/2026): o Fiscal lança também notas de meses passados. Guarda só o que a pessoa escolheu (chave = a mesma das notas acima); vazio = hoje, o instante do clique, como sempre foi.
  const [datasNota, setDatasNota] = useState<Record<string, string>>({});
  const [dataNotaLote, setDataNotaLote] = useState('');
  // Remessas (fatia 5, entrega 2 — 14/10/2026): OP que saiu em partes pode ter UMA NF-e para todas as remessas ou UMA POR REMESSA. `remessasPorOp` = as remessas ativas de cada OP da tela;
  // `oplsNfPorRemessa` = as OPs em que o Fiscal ligou "uma NF para cada remessa"; `nfsRemessa` = o número digitado em cada remessa. A comissão e o "faturado" seguem contando só com a OP inteira faturada.
  const [remessasPorOp, setRemessasPorOp] = useState<Map<string, Livre[]>>(() => new Map());
  // 09/12/2026 (pedido do Matheus): o que compõe o valor a faturar (venda + frete cobrado), só para quem vê valores; leitura recusada não mostra nada
  const [composicoes, setComposicoes] = useState<Map<string, ComposicaoDoValor>>(() => new Map());
  const [oplsNfPorRemessa, setOplsNfPorRemessa] = useState<Set<string>>(() => new Set());
  const [nfsRemessa, setNfsRemessa] = useState<Record<string, string>>({});
  const [modalVer, setModalVer] = useState<Opl | null>(null);
  // Corrigir a data de uma nota já emitida (27/10/2026): `{}` abre a busca; `{ op }` abre já com a OP escolhida (atalho do menu da linha de "Faturados")
  const [corrigindoData, setCorrigindoData] = useState<{ op?: Opl } | null>(null);
  // 07/12/2026: o PDF da nota é obrigatório para faturar a OP. Cada campo de número tem o seu arquivo (`<campo>:nfe`, `<campo>:nfse`, `rem:<remessa>:nfe`)
  const [pdfs, setPdfs] = useState<Record<string, File | null>>({});
  const [anexandoPdf, setAnexandoPdf] = useState<{ op?: Opl } | null>(null);
  const definirPdf = (chave: string) => (a: File | null) => setPdfs(prev => ({ ...prev, [chave]: a }));
  const pdfsDoCampo = (campo: string) => (k: string) => pdfs[`${campo}:${k.startsWith('nfe:') ? 'nfe' : 'nfse'}`];
  const limparPdfs = (campo: string) => setPdfs(prev => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.startsWith(campo + ':'))));
  const barradoSemPdf = (nf: string, nfServ: string, arquivos: (k: string) => File | null | undefined): boolean => {
    if (!podeVerValores(currentUser)) { alert('Não foi possível faturar: o PDF da nota é obrigatório e só quem tem "Ver valores" o anexa. Peça ao Admin.'); return true; }
    const falta = faltaDePdf(notasInformadas(nf, nfServ), k => !!arquivos(k));
    if (falta) alert(falta);
    return !!falta;
  };
  // Quem trabalhou em cada OP (30/09/2026): a comissão dos técnicos sai do apontamento quando o Fiscal
  // fatura, e depois de faturar ele trava. Por isso o aviso e a correção aparecem AQUI, antes do clique.
  const [modalEquipe, setModalEquipe] = useState<Opl | null>(null);
  const [situacaoEquipe, setSituacaoEquipe] = useState<Livre | null>(null);   // null = ainda não carregou (sem falso alarme)
  const [busca, setBusca] = useState('');
  const [modalDevolver, setModalDevolver] = useState<Opl | null>(null);
  const [obsDevolver, setObsDevolver] = useState('');
  const [categoriaDevolver, setCategoriaDevolver] = useState('');
  const [modalEntregue, setModalEntregue] = useState<Opl | null>(null);
  const [nomeRecebeu, setNomeRecebeu] = useState('');
  // 7.x (24/11/2026): leitura que falha não vale como "fila vazia", nem como "lote completo", nem como "equipe toda apontada":
  // a tela guarda o que não deu para ler, mantém o que já estava e avisa em vermelho (antes a atualização de 30 s apagava a fila em silêncio).
  const [falhas, setFalhas] = useState({ ops: false, os: false, lotes: false });
  const [falhaEquipe, setFalhaEquipe] = useState(false);
  const [gravandoModal, setGravandoModal] = useState(false);   // trava o clique duplo dos botões das duas janelas (devolver e confirmar entrega)

  // ── Faturamento em grupo (OPs desmembradas — mesmo lote, 1 NF-e cobrindo todas) ─
  const [selecionados, setSelecionados] = useState(() => new Set());
  const [nfLote, setNfLote] = useState('');
  const [nfServicoLote, setNfServicoLote] = useState('');
  const [faturandoLote, setFaturandoLote] = useState(false);
  const [faturandoId, setFaturandoId] = useState<string | null>(null);
  // Todas as unidades de cada lote, em qualquer fase (base -> [{id, opl, status_geral, numero_nf}]).
  // null = ainda não carregou: o bloco do lote não acusa "faltam unidades" sem ter certeza.
  const [unidadesDoLote, setUnidadesDoLote] = useState<Record<string, Opl[]> | null>(null);
  const [lotesDesmarcados, setLotesDesmarcados] = useState(() => new Set());   // unidades que o Fiscal tirou da nota
  const [lotesAbertos, setLotesAbertos] = useState<Record<string, boolean>>({});

  // visual novo (26/12/2026): Lista com o registro ao lado, ou Tabela; na Lista, o antecipado e as movimentações são visões à parte
  const [ver, visao] = useListaOuTabela('fiscal', 'faturamento');
  const [mostrar, setMostrar] = useFiltroNoEndereco({ tela: 'fiscal', aba: 'faturamento', chave: 'mostrar', padrao: 'fila', validar: v => ['fila', 'antecipado', 'movimentos'].includes(v) });
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [antecipado, setAntecipado] = useState({ quantas: 0, erro: '', digitado: false });
  // O que se digita (nota, dia, PDF) fica guardado por registro: trocar de OP ou de visão não perde nada e não pergunta. Sair da aba ou da tela perde, então pergunta (R15):
  // este detalhe escondido, fora da lista, é o que a regra de saída enxerga.
  const digitado = antecipado.digitado || !!nfLote.trim() || !!nfServicoLote.trim() || [nfs, nfsServico, nfsRemessa].some(m => Object.values(m).some(v => v.trim())) || Object.values(pdfs).some(Boolean);
  const porSalvar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (digitado) porSalvar.current?.firstElementChild?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes: '', agora: 'nota' } }));
    else marcarDetalheGravado(porSalvar.current);
  }, [digitado]);

  useEffect(() => { fetchAll(); const t = intervaloVisivel(()=>fetchAll(true),30000); return ()=>clearInterval(t); }, []);

  const fetchAll = async (silent=false) => {
    if (!silent) setLoading(true);
    const [oplsRes, osRes, lotesRes] = await Promise.all([
      supabase.from('oples').select('*')
        .in('status_geral', ['Aguarda Emissao NF','Faturado e Disponivel para Entrega'])
        .order('data_liberacao_comercial', { ascending: true }),
      // S2 (27/10/2026): toda OS COBRADA enviada ao Fiscal aparece aqui — a veicular (depois do CQ) e a do Laboratório (depois de concluída); antes só a manutenção veicular chegava
      supabase.from('sac_ordens_servico').select('*')
        .in('status', [STATUS_AGUARDANDO_NOTA, STATUS_OS_FATURADA])
        .order('data_envio_fiscal', { ascending: true, nullsFirst: false }).order('data_cq', { ascending: true }),
      // todas as unidades com sufixo /NN, de qualquer fase, para o bloco do lote saber
      // quantas já chegaram, quantas já foram faturadas e quantas ainda faltam
      supabase.from('oples').select('id,opl,status_geral,numero_nf,numero_nf_servico,fluxo_entrega,tipo_projeto').like('opl', '%/%'),   // fluxo e tipo: para o selo "Fluxo misto" do bloco do lote (27/10/2026)
    ]);
    setFalhas({ ops: !!oplsRes.error, os: !!osRes.error, lotes: !!lotesRes.error });
    // as unidades dos lotes: se a leitura falhou, fica o que já estava (null = nunca leu) e o faturamento do lote se recusa até conseguir ler
    if (!lotesRes.error) {
      const porBase: Record<string, Opl[]> = {};
      (lotesRes.data || []).forEach(u => { if (/\/\d+$/.test(u.opl || '')) { const b = baseOplDe(u.opl); (porBase[b] = porBase[b] || []).push(u); } });
      setUnidadesDoLote(porBase);
    }
    if (!oplsRes.error) {
      setOpls(oplsRes.data || []);
      // remessas ativas das OPs da tela (leitura que falha deixa as que já estavam; a lista de OPs não depende disto)
      const rem = await lerRemessasAtivasDe((oplsRes.data || []).map(o => o.id));
      if (podeVerValores(currentUser)) {
        const comp = await lerComposicaoDosValores((oplsRes.data || []).filter(o => o.status_geral === 'Aguarda Emissao NF').map(o => o.id));
        if (!comp.erro) setComposicoes(comp.mapa);
      }
      if (!rem.erro) setRemessasPorOp(rem.porOp);
      lerSituacaoDaEquipe((oplsRes.data || []).filter(o => o.status_geral === 'Aguarda Emissao NF').map(o => o.id))
        .then(r => { setFalhaEquipe(!!r.erro); if (!r.erro) setSituacaoEquipe(r.mapa); });
    }
    if (!osRes.error) setOrdensOS(osRes.data || []);
    if (!silent) setLoading(false);
  };

  // ── Faturar em grupo — 1 NF-e cobrindo todas as OPs de uma lista ─────────────
  // Trava contra faturar 2x o mesmo chassi (cada linha oples = 1 veículo):
  // o .eq('status_geral','Aguarda Emissao NF') vai junto no UPDATE, então só
  // "pega" quem ainda estiver de fato aguardando NF-e naquele instante — se
  // outra aba/usuário já faturou entre o carregamento da lista e o clique
  // aqui, o update não afeta a linha (retorna vazio) e ela é pulada, em vez
  // de sobrescrever um numero_nf que já existe.
  //
  // Este é o miolo, usado pelas duas portas de entrada: a barra de OPs avulsas
  // marcadas (faturarSelecionados) e o bloco do lote (faturarLote). Quem chama
  // pergunta, valida e limpa a tela; aqui só se grava.
  // NF-e compartilhada: o mesmo número em todas as remessas ativas das OPs faturadas. A OP já foi faturada quando isto roda: se falhar, só avisa (a nota da OP não se perde).
  const gravarNfNasRemessas = async (oplIds: string[], nf: string) => {
    if (!nf || !oplIds.length) return;
    const { porOp, erro } = await lerRemessasAtivasDe(oplIds);
    if (erro) { mostrarAviso(`A NF-e foi gravada na OP, mas não consegui ler as remessas para gravar a nota nelas: ${erro}`, 'atencao'); return; }
    const ids = [...porOp.values()].flat().map(r => r.id);
    if (!ids.length) return;
    const { error } = await supabase.from('op_remessas').update({ nf_numero: nf }).in('id', ids);
    if (error) mostrarAviso(`A NF-e foi gravada na OP, mas não nas remessas dela: ${error.message}`, 'atencao');
  };

  // Confere a data da nota ANTES da pergunta de confirmação: recusa data inválida ou futura e devolve o aviso que segue junto da pergunta (em que mês a nota entra e se o mês
  // já tem comissão aprovada). Leitura recusada do fechamento não vira "nenhum": o aviso diz que não deu para conferir. null = parou (o motivo já foi mostrado).
  const conferirDataDaNota = async (entrada: unknown, tipo: 'op' | 'os' = 'op') => {
    const dataNota = resolverDataDaNota(entrada);
    if (dataNota.erro) { alert(dataNota.erro); return null; }
    // a comissão da OS também lê o dia da nota (S2 do SAC, 27/10/2026): a conferência do mês aprovado vale para as duas
    const fechamentos = dataNota.retroativa ? await lerFechamentosAprovadosDoMes(supabase, dataNota.dia!) : null;
    return { dataNota, aviso: avisoDaDataRetroativa(dataNota, { tipo, fechamentos }) };
  };
  const limparDataNota = (chave: string) => setDatasNota(prev => { const n = { ...prev }; delete n[chave]; return n; });

  // 7.x (24/11/2026): o histórico da OP é gravado DEPOIS da mudança de etapa; antes uma falha aqui passava calada e a OP ficava sem a linha de quem fez o quê.
  // A mudança já está feita e não se desfaz: a falha só avisa.
  const registrarHistorico = async (linha: Livre, oQueFoiFeito: string) => {
    const { error } = await supabase.from('logs_movimentacao_opl').insert([linha as BancoFis["public"]["Tables"]["logs_movimentacao_opl"]["Insert"]]);
    if (error) mostrarAviso(`${oQueFoiFeito}, mas o histórico da OP ${linha.numero_opl} não foi gravado (${explicarErroDoBanco(error)}).`, 'atencao');
  };

  const executarFaturamento = async ({ itens, nf, nfServ, notaNoHistorico = '', dataNota = { retroativa: false }, arquivos }: Livre & { itens: Opl[] }) => {
    // o PDF sobe e é ligado a todas as OPs ANTES de qualquer uma ser faturada: se falhar, nenhuma muda
    const anexo = await anexarPdfsDasNotas({ ops: itens, notas: notasInformadas(nf, nfServ), arquivos, usuario: currentUser });
    if (anexo.erro) {
      alert(`${anexo.erro}\n\nNenhuma OP foi faturada; as notas digitadas continuam na tela.`);
      return { faturadas: [] as Opl[], comErro: itens.map((o) => ({ id: o.id, opl: o.opl, motivo: anexo.erro })) as ErroAoFaturar[] };
    }
    const agora = new Date().toISOString();
    const obsCombinado = itens.length > 1
      ? itens.map((o) => {
          const partes = [];
          if (!semDado(o.chassi)) partes.push(`Chassi ${o.chassi}`);
          if (!semDado(o.placa)) partes.push(`Placa ${o.placa}`);
          if (!semDado(o.seriais_equipamentos)) partes.push(`Serial ${o.seriais_equipamentos}`);
          return `${o.opl}${partes.length ? ' — ' + partes.join(' | ') : ''}`;
        }).join('\n')
      : null;
    const faturadas = [];
    const jaFaturadasPorOutro = [];
    const comErro: ErroAoFaturar[] = [];   // o banco recusou (não é "outra sessão já faturou"): a nota digitada fica na tela para tentar de novo
    for (const o of itens) {
      const inicioFiscal = o.data_liberacao_comercial ? new Date(o.data_liberacao_comercial) : null;
      const tempoFiscal = inicioFiscal ? horasUteis(inicioFiscal, new Date()) : null;
      const novoRow = {
        status_geral: 'Faturado e Disponivel para Entrega',
        numero_nf: nf || null,
        numero_nf_servico: nfServ || null,
        data_emissao_nf: instanteDaNota(dataNota, agora),
        responsavel_fiscal: currentUser?.nome,
        observacoes_faturamento: obsCombinado,
        ...(tempoFiscal != null ? { tempo_fiscal_horas: tempoFiscal } : {}),
      };
      const { data: upd, error: erroUpd } = await supabase.from('oples').update(novoRow)
        .eq('id', o.id).eq('status_geral', 'Aguarda Emissao NF').select();
      if (erroUpd) { comErro.push({ id: o.id, opl: o.opl, motivo: explicarErroDoBanco(erroUpd) }); continue; }
      if (!upd || upd.length === 0) { jaFaturadasPorOutro.push(o.opl); continue; }
      faturadas.push(o);
      logChange({ module: 'fiscal', entityType: 'oples', entityId: o.id, changeType: 'UPDATE',
        oldRow: o, newRow: { ...o, ...novoRow }, user: currentUser });
      await registrarHistorico({
        opl_id: o.id, numero_opl: o.opl, setor: 'Fiscal',
        evento: (itens.length > 1
          ? `Faturado em lote: ${descricaoNotas(nf, nfServ)} (junto com ${itens.length - 1} outra(s) unidade(s): ${itens.map((x)=>x.opl).filter(n=>n!==o.opl).join(', ')}).`
          : `Faturado: ${descricaoNotas(nf, nfServ)}. Disponivel para entrega.`) + notaNoHistorico + textoDaDataNoHistorico(dataNota),
        status_anterior: 'Aguarda Emissao NF', status_novo: 'Faturado e Disponivel para Entrega',
        usuario_nome: currentUser?.nome, data_hora: agora,
      }, `A OP ${o.opl} foi faturada`);
    }
    if (faturadas.length > 0) {
      await gravarNfNasRemessas(faturadas.map(o => o.id), nf);   // OP com remessas: o mesmo número em cada remessa
    }
    if (jaFaturadasPorOutro.length > 0) {
      alert(`Atenção: ${jaFaturadasPorOutro.join(', ')} já ${jaFaturadasPorOutro.length>1?'foram faturadas':'foi faturada'} por outra sessão enquanto você selecionava — não foram faturadas de novo. Confira a lista atualizada.`);
    }
    if (comErro.length > 0) {
      alert(`Não foi possível faturar ${comErro.map(e => e.opl).join(', ')} (${[...new Set(comErro.map(e => e.motivo))].join('; ')}). ${comErro.length > 1 ? 'Essas OPs não foram alteradas' : 'Essa OP não foi alterada'}${faturadas.length ? `; as outras ${faturadas.length} foram faturadas` : ''}. As notas digitadas continuam na tela.`);
    }
    return { faturadas, comErro };
  };

  // Barra de baixo: OPs AVULSAS marcadas à mão (vendas diferentes na mesma nota).
  // As unidades de um lote não passam por aqui — têm o bloco próprio.
  const faturarSelecionados = async () => {
    const nf = nfLote.trim();
    const nfServ = nfServicoLote.trim();
    if (!nf && !nfServ) { alert(AVISO_SEM_NOTA); return; }
    const itens = opls.filter(o => selecionados.has(o.id) && o.status_geral === 'Aguarda Emissao NF');
    if (itens.length === 0) return;
    if (barradoSemPdf(nf, nfServ, pdfsDoCampo('barra'))) return;
    const conf = await conferirDataDaNota(dataNotaLote);
    if (!conf) return;
    if (!await confirmar(`Faturar ${itens.length} OP(s) com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}?${conf.aviso}`)) return;
    setFaturandoLote(true);
    const { comErro } = await executarFaturamento({ itens, nf, nfServ, dataNota: conf.dataNota, arquivos: pdfsDoCampo('barra') });
    if (comErro.length === 0) {
      limparPdfs('barra');
      setSelecionados(new Set());
      setNfLote('');
      setNfServicoLote('');
      setDataNotaLote('');
    } else {
      setSelecionados(new Set(comErro.map(e => e.id)));   // ficam marcadas só as que o banco recusou, com a nota digitada, para tentar de novo
    }
    setFaturandoLote(false);
    fetchAll();
  };

  // ── Faturar um LOTE como uma venda só (05/10/2026) ─────────────────────────
  // O lote existe para a produção; para a nota, a venda é uma só. Por isso o
  // padrão é a nota cobrir o lote inteiro. Mas há casos de nota 1 a 1, de
  // algumas unidades juntas e de cliente que só aceita tudo junto — então o
  // parcial é possível, só que DE PROPÓSITO: o botão muda de cara e a pergunta
  // de confirmação diz o que vai ficar de fora e que vai precisar de outra nota.
  const faturarLote = async ({ base, chegaram, faltam }: { base: string; chegaram: Opl[]; faltam: Opl[] }) => {
    // 7.x (24/11/2026): sem ter lido as unidades do lote não dá para saber se faltam unidades; antes a leitura que falhava deixava o lote parecer completo ("o lote inteiro, uma venda só")
    if (unidadesDoLote === null) { alert('Não foi possível faturar o lote agora: a lista das unidades dos lotes ainda não foi lida. Atualize a lista e tente de novo.'); return; }
    const chave = `lote:${base}`;
    const nf = (nfs[chave] || '').trim();
    const nfServ = (nfsServico[chave] || '').trim();
    const marcadas = chegaram.filter((u) => !lotesDesmarcados.has(u.id));
    const deFora = chegaram.filter((u) => lotesDesmarcados.has(u.id));
    if (!nf && !nfServ) { alert(AVISO_SEM_NOTA); return; }
    if (marcadas.length === 0) { alert('Marque ao menos uma unidade do lote para faturar.'); return; }
    const parcial = faltam.length > 0 || deFora.length > 0;
    const notas = descricaoNotas(nf, nfServ).replace(' · ', ' e ');
    const textoFalta = faltam.length ? `Ainda não chegaram ao Fiscal: ${faltam.map((u) => `${u.opl} (${u.status_geral})`).join(', ')}.` : '';
    const textoFora = deFora.length ? `Você deixou de fora: ${deFora.map((u) => u.opl).join(', ')}.` : '';
    if (barradoSemPdf(nf, nfServ, pdfsDoCampo(chave))) return;
    const conf = await conferirDataDaNota(datasNota[chave]);
    if (!conf) return;
    const pergunta = parcial
      ? [`FATURAMENTO PARCIAL do lote ${base}.`, textoFalta, textoFora,
         `Estas ${marcadas.length} unidade(s) saem na ${notas}; as demais vão precisar de OUTRA nota.`,
         `Se o cliente exige nota única, espere o lote completo.`, conf.aviso, '\nFaturar assim mesmo?'].filter(Boolean).join('\n')
      : `Faturar o lote ${base} inteiro — ${marcadas.length} unidade(s), uma venda só — com a ${notas}?${conf.aviso}`;
    if (!await confirmar(pergunta)) return;
    setFaturandoId(chave);
    const { comErro } = await executarFaturamento({
      itens: marcadas, nf, nfServ, dataNota: conf.dataNota, arquivos: pdfsDoCampo(chave),
      notaNoHistorico: parcial ? ` Faturamento PARCIAL do lote ${base}${faltam.length ? `; faltavam: ${faltam.map((u) => u.opl).join(', ')}` : ''}${deFora.length ? `; deixadas de fora: ${deFora.map((u) => u.opl).join(', ')}` : ''}.` : '',
    });
    if (comErro.length === 0) {
      setNfs(prev => { const n = {...prev}; delete n[chave]; return n; });
      setNfsServico(prev => { const n = {...prev}; delete n[chave]; return n; });
      limparDataNota(chave);
      limparPdfs(chave);
      setLotesDesmarcados(prev => { const n = new Set(prev); marcadas.forEach((u) => n.delete(u.id)); return n; });
    }   // com recusa do banco, a nota digitada e as marcas ficam como estavam, para tentar de novo
    setFaturandoId(null);
    fetchAll();
  };

  const faturar = async (opl: Opl) => {
    // OP que saiu em remessas (2 ou mais): uma NF-e para todas (o campo de sempre) ou, se o Fiscal ligou, uma NF-e por remessa; a OP guarda os números distintos juntos ("111 / 222")
    const rems = remessasPorOp.get(opl.id) || [];
    const porRemessa = rems.length >= 2 && oplsNfPorRemessa.has(opl.id);
    const numerosRemessa = porRemessa ? rems.map(r => (nfsRemessa[r.id] || '').trim()) : [];
    if (porRemessa && numerosRemessa.some(n => !n)) { alert('Informe a NF-e de cada remessa — ou desligue "uma NF-e para cada remessa" para usar uma nota só.'); return; }
    const nf = porRemessa ? [...new Set(numerosRemessa)].join(' / ') : (nfs[opl.id] || '').trim();
    const nfServ = (nfsServico[opl.id] || '').trim();
    if (!nf && !nfServ) { alert(AVISO_SEM_NOTA); return; }
    const detalheRemessas = porRemessa ? ' (' + rems.map((r, i) => `remessa ${r.numero}: ${numerosRemessa[i]}`).join('; ') + ')' : '';
    // uma NF-e por remessa: o PDF de cada número vem da linha da remessa que o cita
    const arquivosDaOp = (k: string) => porRemessa && k.startsWith('nfe:')
      ? rems.map((r, i) => numerosRemessa[i] === k.slice(4) ? pdfs[`rem:${r.id}:nfe`] : null).find(Boolean)
      : pdfsDoCampo(opl.id)(k);
    if (barradoSemPdf(nf, nfServ, arquivosDaOp)) return;
    const conf = await conferirDataDaNota(datasNota[opl.id]);
    if (!conf) return;
    if (!await confirmar(`Confirmar o faturamento da OP ${opl.opl} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}${detalheRemessas}?${conf.aviso}`)) return;
    setFaturandoId(opl.id);
    const anexo = await anexarPdfsDasNotas({ ops: [opl], notas: notasInformadas(nf, nfServ), arquivos: arquivosDaOp, usuario: currentUser });
    if (anexo.erro) {
      setFaturandoId(null);
      alert(`${anexo.erro}\n\nA OP ${opl.opl} não foi faturada; a nota digitada continua na tela.`);
      return;
    }
    const agora = new Date().toISOString();
    const inicioFiscal = opl.data_liberacao_comercial ? new Date(opl.data_liberacao_comercial) : null;
    const tempoFiscal = inicioFiscal ? horasUteis(inicioFiscal, new Date()) : null;
    const novoRow = {
      status_geral: 'Faturado e Disponivel para Entrega',
      numero_nf: nf || null,
      numero_nf_servico: nfServ || null,
      data_emissao_nf: instanteDaNota(conf.dataNota, agora),
      responsavel_fiscal: currentUser?.nome,
      ...(tempoFiscal != null ? { tempo_fiscal_horas: tempoFiscal } : {}),
    };
    const { data: upd, error: erroUpd } = await supabase.from('oples').update(novoRow)
      .eq('id', opl.id).eq('status_geral', 'Aguarda Emissao NF').select();
    // 7.x (24/11/2026): o erro do banco antes valia como "já foi faturada por outra sessão" e o Fiscal desistia sem saber que nada tinha sido gravado
    if (erroUpd) {
      setFaturandoId(null);
      alert(`Não foi possível faturar a OP ${opl.opl} (${explicarErroDoBanco(erroUpd)}). Nada foi alterado; a nota digitada continua na tela.`);
      return;
    }
    if (!upd || upd.length === 0) {
      setFaturandoId(null);
      alert(`Esta OP já foi faturada por outra sessão enquanto você digitava. Atualizando a lista.`);
      fetchAll();
      return;
    }
    logChange({ module: 'fiscal', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: opl, newRow: { ...opl, ...novoRow }, user: currentUser });
    await registrarHistorico({
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Fiscal',
      evento: `Faturado: ${descricaoNotas(nf, nfServ)}${detalheRemessas}. Disponivel para entrega.${textoDaDataNoHistorico(conf.dataNota)}`,
      status_anterior: 'Aguarda Emissao NF', status_novo: 'Faturado e Disponivel para Entrega',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }, `A OP ${opl.opl} foi faturada`);
    // remessas: cada uma recebe o seu número (uma NF-e por remessa) ou o mesmo número (NF-e compartilhada); a OP já está faturada, então uma falha aqui só avisa
    if (rems.length) {
      const erros = [];
      if (porRemessa) {
        for (let i = 0; i < rems.length; i++) {
          const { error } = await supabase.from('op_remessas').update({ nf_numero: numerosRemessa[i] }).eq('id', rems[i].id);
          if (error) erros.push(`remessa ${rems[i].numero}: ${error.message}`);
        }
      } else if (nf) {
        const { error } = await supabase.from('op_remessas').update({ nf_numero: nf }).in('id', rems.map(r => r.id));
        if (error) erros.push(error.message);
      }
      if (erros.length) mostrarAviso(`A OP foi faturada, mas a NF-e não ficou gravada nas remessas (${erros.join('; ')}).`, 'atencao');
    }
    setOplsNfPorRemessa(prev => { const n = new Set(prev); n.delete(opl.id); return n; });
    setNfsRemessa(prev => { const n = {...prev}; rems.forEach(r => delete n[r.id]); return n; });
    setNfs(prev => { const n={...prev}; delete n[opl.id]; return n; });
    setNfsServico(prev => { const n={...prev}; delete n[opl.id]; return n; });
    limparDataNota(opl.id);
    limparPdfs(opl.id);
    rems.forEach(r => limparPdfs(`rem:${r.id}`));
    setFaturandoId(null);
    fetchAll();
  };

  const faturarOS = async (os: OrdemSac) => {
    const nf = (nfs[os.id] || '').trim();
    const nfServ = (nfsServico[os.id] || '').trim();
    if (!nf && !nfServ) { alert(AVISO_SEM_NOTA); return; }
    const conf = await conferirDataDaNota(datasNota[os.id], 'os');
    if (!conf) return;
    if (!await confirmar(`Confirmar o faturamento da OS ${os.numero_os || ''} com ${descricaoNotas(nf, nfServ).replace(' · ', ' e ')}?${conf.aviso}`)) return;
    setFaturandoId(os.id);   // 7.x: o botão fica travado durante a gravação, como o da OP
    const agora = new Date().toISOString();
    // o Fiscal conta o tempo dele do dia em que o SAC enviou a OS (a do Laboratório não passa por CQ); OS antiga sem esse dia segue contando do CQ
    const inicioDoFiscal = os.data_envio_fiscal || os.data_cq;
    const inicioFiscal = inicioDoFiscal ? new Date(inicioDoFiscal) : null;
    const tempoFiscal = inicioFiscal ? horasUteis(inicioFiscal, new Date()) : null;
    const novoRow = {
      status: STATUS_OS_FATURADA,
      numero_nf: nf || null,
      numero_nf_servico: nfServ || null,
      data_emissao_nf: instanteDaNota(conf.dataNota, agora),
      // decidido com o usuário em 27/10/2026: o DIA da nota é a data de faturamento da OS (a da comissão); o SAC deixou de digitá-la
      data_faturamento: dataDeFaturamentoDaNota(conf.dataNota.dia),
      responsavel_fiscal: currentUser?.nome,
      ...(tempoFiscal != null ? { tempo_fiscal_horas: tempoFiscal } : {}),
      atualizado_em: agora,
    };
    // só pega se a OS ainda espera a nota (outra aba ou pessoa pode ter faturado); antes a gravação recusada seguia como se tivesse dado certo
    const { data: gravada, error: erroFatura } = await supabase.from('sac_ordens_servico').update(novoRow).eq('id', os.id).eq('status', STATUS_AGUARDANDO_NOTA).select('id');
    if (erroFatura) { setFaturandoId(null); alert(`Não foi possível faturar a OS ${os.numero_os || ''} (${explicarErroDoBanco(erroFatura)}). Nada foi alterado.`); return; }
    if (!gravada?.length) { setFaturandoId(null); alert(`A OS ${os.numero_os || ''} já não está aguardando a nota (outra pessoa pode ter faturado). A lista foi atualizada.`); fetchAll(); return; }
    logChange({ module: 'fiscal', entityType: 'sac_ordens_servico', entityId: os.id, changeType: 'UPDATE',
      oldRow: os, newRow: { ...os, ...novoRow }, user: currentUser });
    setNfs(prev => { const n={...prev}; delete n[os.id]; return n; });
    setNfsServico(prev => { const n={...prev}; delete n[os.id]; return n; });
    limparDataNota(os.id);
    setFaturandoId(null);
    fetchAll();
  };

  // ── Devolver ao Comercial (inconsistência na OP/OS) ──────────────────────
  // PLANO_COMERCIAL 0.5 (24/12/2026): a mesma porta dos outros setores (etapa conferida, categoria em op_devolucoes, histórico e aviso na caixa de Menções a quem abriu, responsável,
  // vendedor e gerente). Antes só ficava o texto e o histórico: o Comercial não era avisado desde que o aviso por WhatsApp saiu.
  const devolverComercial = async () => {
    if (gravandoModal) return;
    const erroDaTela = erroDaDevolucao({ setorOrigem: 'Fiscal', destino: 'comercial', categoria: categoriaDevolver, motivo: obsDevolver });
    if (erroDaTela) { alert(erroDaTela); return; }
    const opl = modalDevolver!;
    setGravandoModal(true);
    const r = await devolverOp({ opl, destino: 'comercial', motivo: obsDevolver.trim(), categoria: categoriaDevolver, setorOrigem: 'Fiscal', currentUser });
    setGravandoModal(false);
    if (r.erro) {
      alert(/^Não foi possível/.test(r.erro) ? r.erro : `Não foi possível devolver a OP ${opl.opl} ao Comercial (${r.erro}). Nada foi alterado; o texto continua na janela.`);
      fetchAll();
      return;
    }
    setModalDevolver(null); setObsDevolver(''); setCategoriaDevolver('');
    if (r.avisos.length) mostrarAviso(r.avisos.join('\n'), 'erro');
    fetchAll();
  };

  // ── Confirmar Entrega (fecha o ciclo: OP passa a status_geral='Faturado') ──
  const confirmarEntrega = async () => {
    if (gravandoModal) return;
    if (!nomeRecebeu.trim()) { alert('Informe o nome de quem recebeu!'); return; }
    const opl = modalEntregue!;
    const agora = new Date().toISOString();
    const novoRow = { status_geral: 'Faturado', cliente_recebeu_nome: nomeRecebeu.trim(), data_entrega: agora };
    setGravandoModal(true);
    // 7.x (24/11/2026): sem conferir a etapa, o clique duplo (ou duas pessoas) gravava a entrega duas vezes: duas linhas no histórico e dois avisos de "entregue" ao Comercial
    const { data: entregue, error } = await supabase.from('oples').update(novoRow)
      .eq('id', opl.id).eq('status_geral', 'Faturado e Disponivel para Entrega').select('id');
    if (error) { setGravandoModal(false); alert('Erro ao confirmar entrega: ' + explicarErroDoBanco(error) + '. Nada foi alterado.'); return; }
    if (!entregue?.length) {
      setGravandoModal(false); setModalEntregue(null); setNomeRecebeu('');
      alert(`A entrega da OP ${opl.opl} já foi confirmada (outra pessoa pode ter confirmado). A lista foi atualizada.`);
      fetchAll();
      return;
    }
    logChange({ module: 'fiscal', entityType: 'oples', entityId: opl.id, changeType: 'UPDATE',
      oldRow: opl, newRow: { ...opl, ...novoRow }, user: currentUser });
    await registrarHistorico({
      opl_id: opl.id, numero_opl: opl.opl, setor: 'Fiscal',
      evento: `Equipamento entregue. Recebeu: ${nomeRecebeu.trim()}`,
      status_anterior: opl.status_geral, status_novo: 'Faturado',
      usuario_nome: currentUser?.nome, data_hora: agora,
    }, `A entrega da OP ${opl.opl} foi confirmada`);
    setModalEntregue(null); setNomeRecebeu('');
    setGravandoModal(false);
    fetchAll();
  };

  const fmtDt = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString('pt-BR') : '—';

  const aguardando = opls.filter(o => o.status_geral === 'Aguarda Emissao NF');
  const faturados = opls.filter(o => o.status_geral === 'Faturado e Disponivel para Entrega');
  const pdfsDosFaturados = usePdfsDasNotas(faturados.map(o => String(o.id)));
  const osAguardando = ordensOS.filter(o => o.status === 'Aguardando Emissão NF');
  const osFaturadas  = ordensOS.filter(o => o.status === 'Faturada - Aguardando Entrega');
  const totalPendentes = aguardando.length + osAguardando.length;
  const totalEmitidas  = faturados.length + osFaturadas.length;

  const { naoLidoSet: oplsNaoLidas } = useUnreadMap('oples', [...aguardando, ...faturados].map(o => o.id), currentUser);
  const { naoLidoSet: osNaoLidas } = useUnreadMap('sac_ordens_servico', [...osAguardando, ...osFaturadas].map(o => o.id), currentUser);
  // Prontidão para a nota (26/11/2026, preparação do módulo fiscal): cada OP que espera a nota mostra se cliente, itens e empresa têm os dados fiscais completos. Só informa: não trava o Faturado.
  // Lê UMA vez quando o conjunto de OPs muda (não acompanha a atualização de 30 s); leitura recusada vira a faixa vermelha, nunca "pronta".
  const prontidao = useProntidaoDasOps(aguardando);
  const resumoProntidao = resumoDasProntidoes([...prontidao.mapa.values()]);
  const [verProntidao, setVerProntidao] = useState<Opl | null>(null);

  const toggleSelecionado = (id: string) => setSelecionados(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  // ── O LOTE NA FILA: uma venda, um bloco (05/10/2026) ────────────────────────
  // Antes o lote só era tratado como lote quando 2 ou mais unidades estavam na
  // fila AO MESMO TEMPO. Como o Comercial libera unidade por unidade, a primeira
  // a chegar parecia uma OP comum, com campo de NF próprio — e era faturada
  // sozinha, depois a /02 de novo. Agora toda unidade com sufixo /NN é de lote,
  // chegue sozinha ou junto, e o lote aparece num bloco só com a nota no cabeçalho.
  const ehDeLote = (o: Opl) => /\/\d+$/.test(o.opl || '');
  const visiveisAguardando = filtrarOpls(aguardando, busca);
  const unicasAguardando = visiveisAguardando.filter(o => !ehDeLote(o));
  const basesDeLote = [...new Set(visiveisAguardando.filter(ehDeLote).map(o => baseOplDe(o.opl)))];
  // a busca vale para tudo o que a tela mostra (visual novo, 26/12/2026); antes só filtrava as OPs que esperam a nota
  const osNaBusca = (lista: OrdemSac[]) => lista.filter(o => combinaBusca([o.numero_os, o.cliente_nome, o.razao_social_faturamento, o.numero_nf, o.numero_nf_servico, equipamentoDaOsParaOFiscal(o).titulo, equipamentoDaOsParaOFiscal(o).detalhe], busca));
  const faturadosNaBusca = busca ? faturados.filter(o => combinaBusca([o.opl, o.chassi, o.cliente_nome, o.tipo_projeto, o.numero_nf, o.numero_nf_servico], busca)) : faturados;
  const osAguardandoNaBusca = osNaBusca(osAguardando), osFaturadasNaBusca = osNaBusca(osFaturadas);

  // ── As peças de cada registro: as mesmas na Lista (ao lado) e na Tabela ─────
  const seloDaEquipe = (o: Opl) => situacaoEquipe && faltaApontar(o, situacaoEquipe[o.id]).algum && (
    <Selo familia="atencao" ponto={false}
      title="Tem mão de obra lançada e ninguém apontado para recebê-la: sem isso não sai comissão. Depois de faturar, a equipe trava. Use Equipe (quem trabalhou).">
      Equipe não apontada
    </Selo>
  );
  const selosDaOp = (o: Opl) => {
    const p = prontidao.mapa.get(o.id);
    return (<>
      {seloDaEquipe(o)}
      {p && <SeloDaProntidao p={p} onClick={() => setVerProntidao(o)} />}
      {p && <SeloDoTipoDeNota op={o} catalogo={prontidao.catalogo} />}
      {/* 04/12/2026 ("Uma operação, dois CNPJ"): a nota de serviço desta OP sai por outro CNPJ (escolha da venda, na edição da OP) */}
      {codigoDaEmpresa(o.faturamento_empresa_servico) && !mesmaEmpresa(o.faturamento_empresa_servico, o.faturamento_empresa) && (
        <Selo familia="atencao" ponto={false} title="A nota de serviço (NFS-e) desta OP é emitida por outra empresa, não pela que fatura o material">NFS-e pela {rotuloDaEmpresa(o.faturamento_empresa_servico)}</Selo>
      )}
    </>);
  };
  const daOpNaCelula = (o: Opl) => (
    <>
      <LinkOpl opl={o} currentUser={currentUser} />
      <div className="acn-fis-selos">{selosDaOp(o)}</div>
      <ValorAFaturar c={composicoes.get(o.id)} />
      <RecadoAoFiscal texto={o.obs_fiscal} />
    </>
  );
  const seriaisDaOp = (o: Opl) => o.seriais_equipamentos
    ? <div className="acn-nota-mono"><Linkify text={o.seriais_equipamentos} /></div>
    : <Selo familia="atencao" ponto={false} title="Não informado pelo Almoxarifado no kiting: os seriais / nº dos equipamentos não foram preenchidos">Sem serial</Selo>;
  const abrirDevolucao = (o: Opl) => { setModalDevolver(o); setObsDevolver(''); setCategoriaDevolver(''); };
  const abrirEntrega = (o: Opl) => { setModalEntregue(o); setNomeRecebeu(''); };
  const menuDaOp = (o: Opl) => (
    <MenuAcoes rotulo="Mais ações da OP" itens={[
      { rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) },
      { rotulo: 'Equipe (quem trabalhou)', icone: mdiAccountMultipleOutline, onClick: () => setModalEquipe(o), oculto: !podeEditarEquipeDaOp(currentUser) },
      { rotulo: 'Devolver ao Comercial', icone: mdiUndoVariant, perigo: true, onClick: () => abrirDevolucao(o) },
    ]} />
  );

  // Os campos da nota de um registro (OP, lote ou OS); a OS não leva PDF (07/12/2026)
  const campoNfe = (chave: string, faturarIsto: () => void, { semPdf = false, porRemessa = false } = {}) => (
    <>
      <input className={'acn-input ' + (semPdf ? 'acn-fis-nf-os' : 'acn-fis-nf')} placeholder="NF-e (material)" aria-label="NF-e (material)"
        value={porRemessa ? 'uma por remessa ↓' : (nfs[chave] || '')} disabled={porRemessa}
        onChange={e => setNfs(prev => ({ ...prev, [chave]: e.target.value }))}
        onKeyDown={e => e.key === 'Enter' && faturarIsto()} />
      {!semPdf && !porRemessa && <CampoPdfDaNota tipo="nfe" numero={nfs[chave]} arquivo={pdfs[`${chave}:nfe`]} onChange={definirPdf(`${chave}:nfe`)} desativado={faturandoId === chave} />}
    </>
  );
  const campoNfse = (chave: string, faturarIsto: () => void, { semPdf = false } = {}) => (
    <>
      <input className={'acn-input ' + (semPdf ? 'acn-fis-nf-os' : 'acn-fis-nf')} placeholder="NFS-e (serviço)" aria-label="NFS-e (serviço)"
        value={nfsServico[chave] || ''}
        onChange={e => setNfsServico(prev => ({ ...prev, [chave]: e.target.value }))}
        onKeyDown={e => e.key === 'Enter' && faturarIsto()} />
      {!semPdf && <CampoPdfDaNota tipo="nfse" numero={nfsServico[chave]} arquivo={pdfs[`${chave}:nfse`]} onChange={definirPdf(`${chave}:nfse`)} desativado={faturandoId === chave} />}
    </>
  );
  const campoData = (chave: string, faturarIsto: () => void) => (
    <CampoDataDaNota valor={datasNota[chave]} onChange={(v: string) => setDatasNota(prev => ({ ...prev, [chave]: v }))} onEnter={faturarIsto} />
  );
  /** Ao lado da Lista: os três campos com nome em cima. */
  const camposDaNota = (chave: string, faturarIsto: () => void, opcoes: { semPdf?: boolean; porRemessa?: boolean } = {}) => (
    <div className="acn-fis-campos">
      <div title="NF-e de venda de material: informe esta, a de serviço ou as duas"><span className="acn-label">NF-e (material)</span>{campoNfe(chave, faturarIsto, opcoes)}</div>
      <div title="NFS-e de serviço: informe esta, a de material ou as duas"><span className="acn-label">NFS-e (serviço)</span>{campoNfse(chave, faturarIsto, opcoes)}</div>
      <div title={DICA_DA_DATA}><span className="acn-label">Data da nota</span>{campoData(chave, faturarIsto)}</div>
    </div>
  );

  // Remessas (fatia 5, entrega 2): a OP saiu em partes — uma NF-e para todas (o campo acima) ou uma por remessa
  const remessasDaOp = (o: Opl) => {
    const rems = remessasPorOp.get(o.id) || [];
    if (rems.length < 2) return null;
    const porRem = oplsNfPorRemessa.has(o.id);
    return (
      <div className="acn-fis-remessas" data-teste="linha-remessas">
        <span className="acn-forte">Esta OP saiu em {rems.length} remessas</span>
        <label className="acn-fis-remessas-opcao">
          <input type="checkbox" checked={porRem}
            onChange={e => setOplsNfPorRemessa(prev => { const n = new Set(prev); e.target.checked ? n.add(o.id) : n.delete(o.id); return n; })} />
          {' '}Uma NF-e para cada remessa
        </label>
        {porRem ? rems.map(r => (
          <label key={r.id} className="acn-fis-remessa-nf">
            <span>Remessa {r.numero} ({r.unidades} un.)</span>
            <input className="acn-input acn-fis-nf" placeholder="NF-e da remessa" aria-label={`NF-e da remessa ${r.numero}`}
              value={nfsRemessa[r.id] || ''}
              onChange={e => setNfsRemessa(prev => ({...prev,[r.id]:e.target.value}))}
              onKeyDown={e => e.key === 'Enter' && faturar(o)} />
            <CampoPdfDaNota tipo="nfe" numero={nfsRemessa[r.id]} arquivo={pdfs[`rem:${r.id}:nfe`]} onChange={definirPdf(`rem:${r.id}:nfe`)} rotulo={`PDF da NF-e da remessa ${r.numero}`} />
          </label>
        )) : (
          <span className="acn-ajuda">Todas as remessas saem na NF-e informada acima.</span>
        )}
      </div>
    );
  };
  const emRemessasSeparadas = (o: Opl) => (remessasPorOp.get(o.id) || []).length >= 2 && oplsNfPorRemessa.has(o.id);

  const notasDaOp = (o: Opl) => (
    <>
      <div className="acn-fis-selos">
        {o.numero_nf && <Selo familia="ok" ponto={false} title="NF-e de venda de material">NF-e #{o.numero_nf}</Selo>}
        {o.numero_nf_servico && <Selo familia="ok" ponto={false} title="NFS-e de serviço">NFS-e #{o.numero_nf_servico}</Selo>}
      </div>
      {/* OP que saiu em remessas com NF-e diferentes: qual nota levou cada remessa */}
      {(() => { const rs = remessasPorOp.get(o.id) || [];
        return rs.length >= 2 && new Set(rs.map(r => r.nf_numero).filter(Boolean)).size > 1
          ? <div className="acn-nota-mono" data-teste="nf-por-remessa">{rs.map(r => `Remessa ${r.numero}: NF-e ${r.nf_numero || '—'}`).join('\n')}</div> : null; })()}
      {!pdfsDosFaturados.erro && <PdfsDaOpFaturada op={o} linhas={pdfsDosFaturados.linhas} currentUser={currentUser} onAnexar={() => setAnexandoPdf({ op: o })} />}
      {o.observacoes_faturamento && (
        <div className="acn-nota-mono"><b>NF em lote:</b>{'\n'}{o.observacoes_faturamento}</div>
      )}
    </>
  );
  const notasDaOs = (o: OrdemSac) => (
    <div className="acn-fis-selos">
      {o.numero_nf && <Selo familia="ok" ponto={false} title="NF-e de venda de material">NF-e #{o.numero_nf}</Selo>}
      {o.numero_nf_servico && <Selo familia="ok" ponto={false} title="NFS-e de serviço">NFS-e #{o.numero_nf_servico}</Selo>}
    </div>
  );
  const equipamentoDaOs = (o: OrdemSac) => { const e = equipamentoDaOsParaOFiscal(o); return (
    <div className="acn-duas">
      <span>{semDado(e.titulo) ? <Selo familia="atencao" ponto={false}>{o.is_manutencao_veicular ? 'sem modelo' : 'sem equipamento'}</Selo> : e.titulo}</span>
      <small>{semDado(e.detalhe) ? (o.is_manutencao_veicular ? <Selo familia="atencao" ponto={false}>sem chassi</Selo> : null) : e.detalhe}</small>
    </div>
  ); };
  const faturarPara = (o: OrdemSac) => (
    <div className="acn-duas" data-teste="faturar-para">
      <span>{o.razao_social_faturamento || o.cliente_nome || '—'}</span>
      <small>{semDado(o.cnpj_faturamento || o.cpf_cnpj) ? <Selo familia="atencao" ponto={false}>sem CPF/CNPJ</Selo> : (o.cnpj_faturamento || o.cpf_cnpj)}</small>
    </div>
  );
  const valorDaOs = (o: OrdemSac) => currentUser?.ver_valores === false ? '—' : (o.valor_total ?? o.valor_orcamento) == null ? '—' : Number(o.valor_total ?? o.valor_orcamento).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // ── O lote: a conta de quem chegou, quem falta e quem já saiu em nota ───────
  const contaDoLote = (base: string) => {
    const chave = `lote:${base}`;
    const chegaram = aguardando.filter(o => ehDeLote(o) && baseOplDe(o.opl) === base)
      .sort((a, b) => sufixoNum(a.opl) - sufixoNum(b.opl));
    // todas as unidades do lote, em qualquer fase — null = ainda não carregou (sem falso alarme)
    const todas = unidadesDoLote ? (unidadesDoLote[base] || []) : null;
    const idsChegaram = new Set(chegaram.map(o => o.id));
    const ativas = todas ? todas.filter((u) => u.status_geral !== 'Cancelado') : chegaram;
    const jaFaturadas = todas ? ativas.filter((u) => STATUS_FATURADA.includes(u.status_geral)) : [];
    const faltam = todas
      ? ativas.filter((u) => !idsChegaram.has(u.id) && !STATUS_FATURADA.includes(u.status_geral))
          .sort((a, b) => sufixoNum(a.opl) - sufixoNum(b.opl))
      : [];
    const marcadas = chegaram.filter(u => !lotesDesmarcados.has(u.id));
    return { base, chave, chegaram, todas, ativas, jaFaturadas, faltam, marcadas, parcial: faltam.length > 0 || marcadas.length < chegaram.length,
      faturando: faturandoId === chave, naoLida: chegaram.some(o => oplsNaoLidas.has(String(o.id))), faturarIsto: () => faturarLote({ base, chegaram, faltam }) };
  };
  type Lote = ReturnType<typeof contaDoLote>;
  const alternarUnidade = (id: string) => setLotesDesmarcados(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const resumoDoLote = ({ chegaram, jaFaturadas, faltam }: Lote) => {
    const nfsJaEmitidas = [...new Set(jaFaturadas.map((u) => descricaoNotas(u.numero_nf, u.numero_nf_servico)).filter(Boolean))];
    const r = resumoDasProntidoes(chegaram.map(u => prontidao.mapa.get(u.id)));
    return (
      <div className="acn-fraco acn-fis-lote-resumo">
        <span>{chegaram.length} aguardando nota{jaFaturadas.length > 0 && <> · {jaFaturadas.length} já faturada(s){nfsJaEmitidas.length ? ` (${nfsJaEmitidas.join('; ')})` : ''}</>}</span>
        {r.total > 0 && <Selo familia={r.faltam ? 'atencao' : 'ok'} ponto={false} title="Veja em cada unidade o que falta">{r.faltam ? `${r.faltam} de ${r.total} com dado fiscal faltando` : 'Dados fiscais completos'}</Selo>}
        {faltam.length > 0 && (
          <Selo familia="atencao" ponto={false} title={faltam.map((u) => `${u.opl} — ${u.status_geral}`).join('\n')}>
            Faltam {faltam.length} chegar ao Fiscal
          </Selo>
        )}
        {jaFaturadas.length > 0 && (
          <Selo familia="atencao" ponto={false} title="Parte deste lote já saiu em outra nota. Conferir se o cliente aceita notas separadas.">
            Lote já faturado em parte
          </Selo>
        )}
      </div>
    );
  };
  // fluxo misto (M2): as unidades de envio chegam ao Fiscal em outro ritmo que as adaptadas; faturar só parte do lote é a saída deliberada, já prevista abaixo
  const etiquetasDoLote = ({ todas, ativas, chegaram }: Lote) => (<>
    <Tag title="O lote é da produção; a nota é de uma venda só">Lote · {ativas.length || chegaram.length} unidades</Tag>
    <SeloFluxosDoLote unidades={todas ? ativas : chegaram} />
  </>);
  const botaoDoLote = ({ parcial, faturando, marcadas, ativas, chegaram, faturarIsto }: Lote, pequeno: boolean) => (
    <Botao pequeno={pequeno} variante={parcial ? 'secundario' : 'primario'} disabled={faturando || marcadas.length === 0}
      title={parcial
        ? 'Faturamento parcial: nem todas as unidades do lote entram nesta nota'
        : 'Fatura o lote inteiro, como uma venda só'}
      onClick={faturarIsto}>
      {faturando ? 'Faturando...' : parcial
        ? `Faturar ${marcadas.length} de ${ativas.length || chegaram.length}`
        : `Faturar lote inteiro (${marcadas.length})`}
    </Botao>
  );
  const caixaDaUnidade = (o: Opl) => (
    <input type="checkbox" checked={!lotesDesmarcados.has(o.id)} onChange={() => alternarUnidade(o.id)} aria-label={`Incluir a ${o.opl} nesta nota`}
      title="Desmarque para deixar esta unidade fora da nota (vira faturamento parcial)" />
  );
  const quantidade = (o: Opl) => <span className={'acn-num ' + ((o.quantidade||1)>1 ? 'acn-forte' : 'acn-fraco')}>{o.quantidade||1}</span>;

  const loteNaTabela = (base: string) => {
    const l = contaDoLote(base);
    const aberto = lotesAbertos[base] ?? (l.chegaram.length <= 6);
    return (
      <React.Fragment key={l.chave}>
        <tr className={l.naoLida ? 'acn-linha-nova' : 'acn-linha-marca'}>
          <td colSpan={8}>
            <div className="acn-fis-lote-topo">
              <Botao pequeno variante="discreto" icone={aberto ? mdiChevronDown : mdiChevronRight} aria-expanded={aberto}
                aria-label={aberto ? 'Esconder as unidades' : 'Ver as unidades'}
                title={aberto ? 'Esconder as unidades' : 'Ver as unidades'}
                onClick={() => setLotesAbertos(p => ({ ...p, [base]: !aberto }))} />
              <strong className="acn-forte">{base}</strong>
              {etiquetasDoLote(l)}
              <span className="acn-fraco">{l.chegaram[0]?.cliente_nome || ''}</span>
            </div>
            {resumoDoLote(l)}
          </td>
          <td>{campoNfe(l.chave, l.faturarIsto)}</td>
          <td>{campoNfse(l.chave, l.faturarIsto)}</td>
          <td>{campoData(l.chave, l.faturarIsto)}</td>
          <td><div className="acn-acoes-linha">{botaoDoLote(l, true)}</div></td>
        </tr>
        {aberto && l.chegaram.map(o => (
          <tr key={o.id} className={oplsNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
            <td>{caixaDaUnidade(o)}</td>
            <td className="acn-fis-unidade">{daOpNaCelula(o)}</td>
            <td><VeiculoOuEnvio o={o} /></td>
            <td>{quantidade(o)}</td>
            <td>{o.tipo_projeto}</td>
            <td>{o.cliente_nome || '—'}</td>
            <td className="acn-num">{fmtDt(o.data_liberacao_comercial)}</td>
            <td>{seriaisDaOp(o)}</td>
            <td colSpan={3} />
            <td><div className="acn-acoes-linha">{menuDaOp(o)}</div></td>
          </tr>
        ))}
      </React.Fragment>
    );
  };

  // ── LISTA: o registro ao lado ───────────────────────────────────────────────
  const detalheDoLote = (base: string) => {
    const l = contaDoLote(base);
    return (
      <>
        <TituloVn selos={etiquetasDoLote(l)} sub={l.chegaram[0]?.cliente_nome || undefined}>{base}</TituloVn>
        {resumoDoLote(l)}
        {l.chegaram.length === 0 ? <FaixaVn tom="info">Nenhuma unidade deste lote está aguardando nota agora.</FaixaVn> : (<>
          <ParteVn titulo="Nota da venda">
            <div className="acn-pcp-caixa">
              {camposDaNota(l.chave, l.faturarIsto)}
              <AcoesVn>{botaoDoLote(l, false)}</AcoesVn>
            </div>
          </ParteVn>
          <ParteVn titulo={`Unidades que saem nesta nota: ${l.marcadas.length} de ${l.chegaram.length}`}>
            <ul className="acn-fis-unidades">
              {l.chegaram.map(o => (
                <li key={o.id} data-nova={oplsNaoLidas.has(String(o.id)) || undefined}>
                  <div className="acn-fis-unidade-cab">{caixaDaUnidade(o)}<div>{daOpNaCelula(o)}</div>{menuDaOp(o)}</div>
                  <div className="acn-fis-unidade-dados">
                    <div><VeiculoOuEnvio o={o} /></div>
                    <div><small>Quantidade</small> {quantidade(o)}</div>
                    <div><small>Tipo de projeto</small> {o.tipo_projeto || '—'}</div>
                    <div><small>Lib. comercial</small> {fmtDt(o.data_liberacao_comercial)}</div>
                    <div><small>Seriais</small> {seriaisDaOp(o)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </ParteVn>
        </>)}
      </>
    );
  };
  const detalheDaOp = (o: Opl) => (
    <>
      <TituloVn sub={o.cliente_nome || 'Sem cliente'} selos={<SeloVn tom="atencao">Aguardando nota</SeloVn>}><LinkOpl opl={o} currentUser={currentUser} /></TituloVn>
      <div className="acn-fis-selos">{selosDaOp(o)}</div>
      <ValorAFaturar c={composicoes.get(o.id)} />
      <RecadoAoFiscal texto={o.obs_fiscal} />
      <DadosVn dados={[{ rotulo: 'Tipo de projeto', valor: o.tipo_projeto || '—' }, { rotulo: 'Quantidade', valor: o.quantidade || 1 }, { rotulo: 'Lib. comercial', valor: fmtDt(o.data_liberacao_comercial) }]} />
      <ParteVn titulo="Nota fiscal">
        <div className="acn-pcp-caixa">
          {camposDaNota(o.id, () => faturar(o), { porRemessa: emRemessasSeparadas(o) })}
          {remessasDaOp(o)}
          <AcoesVn fim={<>
            <Botao variante="secundario" icone={mdiEyeOutline} onClick={() => setModalVer(o)}>Ver detalhes</Botao>
            {podeEditarEquipeDaOp(currentUser) && <Botao variante="secundario" icone={mdiAccountMultipleOutline} onClick={() => setModalEquipe(o)}>Equipe (quem trabalhou)</Botao>}
            <Botao variante="perigo-sec" icone={mdiUndoVariant} onClick={() => abrirDevolucao(o)}>Devolver ao Comercial</Botao>
          </>}>
            <Botao variante="primario" icone={mdiReceiptTextCheckOutline} disabled={faturandoId === o.id} onClick={() => faturar(o)}>{faturandoId === o.id ? 'Faturando...' : 'Faturado'}</Botao>
          </AcoesVn>
        </div>
      </ParteVn>
      <div className="acn-pcp-duas">
        <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} /></div></ParteVn>
        <ParteVn titulo="Seriais"><div className="acn-pcp-caixa">{seriaisDaOp(o)}</div></ParteVn>
      </div>
    </>
  );
  const detalheDaFaturada = (o: Opl) => (
    <>
      <TituloVn sub={o.cliente_nome || 'Sem cliente'} selos={<SeloVn tom="bom">Faturada</SeloVn>}><LinkOpl opl={o} currentUser={currentUser} /></TituloVn>
      <DadosVn dados={[{ rotulo: 'Data de emissão', valor: fmtDt(o.data_emissao_nf) }, { rotulo: 'Resp. fiscal', valor: o.responsavel_fiscal || '—' }]} />
      <div className="acn-pcp-duas">
        <ParteVn titulo="Notas"><div className="acn-pcp-caixa">{notasDaOp(o)}</div></ParteVn>
        <ParteVn titulo="Veículo"><div className="acn-pcp-caixa acn-pcp-veiculo"><VeiculoOuEnvio o={o} /></div></ParteVn>
      </div>
      <AcoesVn fim={<>
        <Botao variante="secundario" icone={mdiEyeOutline} onClick={() => setModalVer(o)}>Ver detalhes</Botao>
        {podeCorrigirDataDaNota(currentUser) && <Botao variante="secundario" icone={mdiCalendarEditOutline} onClick={() => setCorrigindoData({ op: o })}>Corrigir a data da nota</Botao>}
        {podeVerValores(currentUser) && <Botao variante="secundario" icone={mdiPaperclip} onClick={() => setAnexandoPdf({ op: o })}>Anexar PDF da nota</Botao>}
      </>}>
        <Botao variante="primario" icone={mdiTruckCheckOutline} onClick={() => abrirEntrega(o)}>Confirmar entrega</Botao>
      </AcoesVn>
    </>
  );
  const detalheDaOs = (o: OrdemSac, faturada: boolean) => (
    <>
      <TituloVn sub={o.cliente_nome || 'Sem cliente'} selos={faturada ? <SeloVn tom="bom">Faturada</SeloVn> : <SeloVn tom="atencao">Aguardando nota</SeloVn>}>{o.numero_os}</TituloVn>
      {faturada ? (<>
        <DadosVn dados={[{ rotulo: 'Data de emissão', valor: fmtDt(o.data_emissao_nf) }, { rotulo: 'Resp. fiscal', valor: o.responsavel_fiscal || '—' }]} />
        <ParteVn titulo="Notas"><div className="acn-pcp-caixa">{notasDaOs(o)}</div></ParteVn>
      </>) : (<>
        <DadosVn dados={[{ rotulo: 'Valor', valor: <span data-teste="valor-da-os">{valorDaOs(o)}</span> }]} />
        <div className="acn-pcp-duas">
          <ParteVn titulo="Veículo / equipamento"><div className="acn-pcp-caixa">{equipamentoDaOs(o)}</div></ParteVn>
          <ParteVn titulo="Faturar para"><div className="acn-pcp-caixa">{faturarPara(o)}</div></ParteVn>
        </div>
        <ParteVn titulo="Nota fiscal">
          <div className="acn-pcp-caixa">
            {camposDaNota(o.id, () => faturarOS(o), { semPdf: true })}
            <AcoesVn><Botao variante="primario" icone={mdiReceiptTextCheckOutline} disabled={faturandoId === o.id} onClick={() => faturarOS(o)}>{faturandoId === o.id ? 'Faturando...' : 'Faturado'}</Botao></AcoesVn>
          </div>
        </ParteVn>
      </>)}
    </>
  );

  const itensDaFila: ItemDaFila[] = [
    ...basesDeLote.map(base => ({ tipo: 'lote' as const, base })), ...unicasAguardando.map(o => ({ tipo: 'op' as const, o })),
    ...osAguardandoNaBusca.map(o => ({ tipo: 'os' as const, o })), ...faturadosNaBusca.map(o => ({ tipo: 'faturada' as const, o })), ...osFaturadasNaBusca.map(o => ({ tipo: 'os-faturada' as const, o })),
  ];
  const linhaDoItem = (i: ItemDaFila) => {
    const nova = <em>Alterada, ainda não vista</em>;
    const temNota = (chave: string) => !!nfs[chave]?.trim() || !!nfsServico[chave]?.trim() || !!pdfs[chave + ':nfe'] || !!pdfs[chave + ':nfse'] || (remessasPorOp.get(chave) || []).some(r => !!nfsRemessa[r.id]?.trim() || !!pdfs['rem:' + r.id + ':nfe']);
    const digitada = (chave: string) => temNota(chave) && <em>Nota digitada, falta faturar</em>;
    if (i.tipo === 'lote') {
      const l = contaDoLote(i.base);
      return <ItemVn codigo={i.base} selo={<SeloVn icone={mdiLinkVariant}>Lote · {l.ativas.length || l.chegaram.length} un.</SeloVn>} titulo={l.chegaram[0]?.cliente_nome || '—'} sub={`${l.chegaram.length} aguardando nota`}
        extra={<span className="acn-pcp-avisos">{l.faltam.length > 0 && <em data-tom="atencao">Faltam {l.faltam.length} chegar</em>}{l.jaFaturadas.length > 0 && <em data-tom="atencao">{l.jaFaturadas.length} já em outra nota</em>}{digitada(l.chave)}{l.naoLida && nova}</span>} />;
    }
    const o = i.o;
    if (i.tipo === 'os' || i.tipo === 'os-faturada') return <ItemVn codigo={o.numero_os} titulo={o.cliente_nome || '—'}
      sub={i.tipo === 'os' ? equipamentoDaOsParaOFiscal(i.o).titulo || undefined : [descricaoNotas(o.numero_nf, o.numero_nf_servico), fmtDt(o.data_emissao_nf)].filter(Boolean).join(' · ')}
      extra={<span className="acn-pcp-avisos">{i.tipo === 'os' && semDado(o.cnpj_faturamento || o.cpf_cnpj) && <em data-tom="atencao">Sem CPF/CNPJ</em>}{i.tipo === 'os' && digitada(o.id)}{osNaoLidas.has(String(o.id)) && nova}</span>} />;
    if (i.tipo === 'faturada') return <ItemVn codigo={o.opl} titulo={o.cliente_nome || '—'} sub={[descricaoNotas(o.numero_nf, o.numero_nf_servico), fmtDt(o.data_emissao_nf)].filter(Boolean).join(' · ')}
      extra={oplsNaoLidas.has(String(o.id)) && <span className="acn-pcp-avisos">{nova}</span>} />;
    const p = prontidao.mapa.get(o.id);
    return <ItemVn codigo={o.opl} selo={p && (p.situacao === 'pronta' ? <SeloVn tom="bom">Pronta</SeloVn> : <SeloVn tom="atencao">Faltam dados ({p.totalDeFaltas})</SeloVn>)} titulo={o.cliente_nome || '—'}
      sub={[o.tipo_projeto, 'liberada em ' + fmtDt(o.data_liberacao_comercial)].filter(Boolean).join(' · ')}
      extra={<span className="acn-pcp-avisos">{situacaoEquipe && faltaApontar(o as Opl, situacaoEquipe[o.id]).algum && <em data-tom="atencao">Equipe não apontada</em>}{digitada(o.id)}{oplsNaoLidas.has(String(o.id)) && nova}</span>} />;
  };
  // o registro ao lado mostra sempre o que a última leitura trouxe (a OP recém-faturada passa a "Faturada" sem sair do lugar)
  const detalheDoItem = (i: ItemDaFila) => {
    if (i.tipo === 'lote') return detalheDoLote(i.base);
    if (i.tipo === 'os' || i.tipo === 'os-faturada') { const o = ordensOS.find(x => x.id === i.o.id); return o ? detalheDaOs(o, o.status === STATUS_OS_FATURADA) : <TituloVn sub="Já não está com o Fiscal.">{i.o.numero_os}</TituloVn>; }
    const o = opls.find(x => x.id === i.o.id);
    if (!o) return <TituloVn sub="Já não está com o Fiscal."><LinkOpl opl={i.o as Opl} currentUser={currentUser} /></TituloVn>;
    return o.status_geral === 'Aguarda Emissao NF' ? detalheDaOp(o) : detalheDaFaturada(o);
  };

  const naTabela = ver === 'tabela';
  const verAqui = naTabela ? 'fila' : mostrar;
  const semItens = falhas.ops ? 'Não foi possível ler as OPs agora.' : busca ? 'Nada encontrado com essa busca.' : 'Nenhuma OP aguardando emissão de nota fiscal.';
  const numeros = [
    { rotulo: 'Notas pendentes', valor: totalPendentes, sub: `${aguardando.length} OP${aguardando.length!==1?'s':''} · ${osAguardando.length} OS` },
    { rotulo: 'Notas emitidas', valor: totalEmitidas, sub: `${faturados.length} OP${faturados.length!==1?'s':''} · ${osFaturadas.length} OS, aguardando entrega` },
    ...(resumoProntidao.total > 0 ? [{ rotulo: 'Dados fiscais completos', valor: resumoProntidao.prontas, tom: resumoProntidao.faltam ? 'atencao' as const : undefined,
      sub: `de ${resumoProntidao.total} OP${resumoProntidao.total!==1?'s':''} aguardando nota${resumoProntidao.faltam ? ` · ${resumoProntidao.faltam} com dado faltando` : ''}` }] : []),
  ].map(({ sub, valor, ...d }) => ({ ...d, valor: <>{valor}<small>{sub}</small></> }));

  // Etapa 11 do plano de UX (30/09/2026) e visual novo (26/12/2026): só aparência; os cliques, as gravações e as regras de cima são as mesmas.
  // O botão "Faturado" é o próximo passo do registro (principal); a devolução é a saída de exceção, não o caminho normal.
  return (<>
    <div ref={porSalvar} hidden><div className="acn-vn-detalhe" data-teste="notas-por-salvar" /></div>
    <TelaVn className="acn-pcp acn-fis" rola={naTabela || verAqui !== 'fila'} barra={<>
      <div className="acn-pcp-topo" data-aberta={!naTabela && verAqui === 'fila' && escolhido ? '' : undefined}>
        <BarraVn direita={<>
          {podeVerValores(currentUser) && <Botao pequeno icone={mdiPaperclip} onClick={() => setAnexandoPdf({})} aria-label="Anexar PDF de nota emitida" title="Para notas já emitidas: anexar o PDF que o Comercial abre pela OP">PDF de nota emitida</Botao>}
          {podeCorrigirDataDaNota(currentUser) && <Botao pequeno icone={mdiCalendarEditOutline} onClick={() => setCorrigindoData({})} aria-label="Corrigir a data de uma nota emitida"
            title="Procura uma nota já emitida (também as de OP já entregue) e corrige o dia em que ela foi emitida">Corrigir data de nota</Botao>}
          {visao}
        </>}>
          {verAqui === 'fila' && <BuscaVn valor={busca} onChange={setBusca} data-busca-fila="" dica="Buscar por OP, OS, chassi, cliente ou nota" />}
          {!naTabela && (
            <Chips rotulo="O que mostrar" ativo={mostrar} onChange={setMostrar} itens={[
              { id: 'fila', rotulo: 'Notas', contagem: totalPendentes + totalEmitidas, titulo: 'O que espera a nota e o que já tem nota e espera a entrega' },
              { id: 'antecipado', rotulo: 'Antecipado', contagem: antecipado.erro && !antecipado.quantas ? null : antecipado.quantas, titulo: 'OPs liberadas para faturar antes de terminar a adaptação' },
              { id: 'movimentos', rotulo: 'Movimentações', titulo: 'O que o Fiscal movimentou' },
            ]} />
          )}
          {!naTabela && verAqui === 'fila' && <p className="acn-fis-resumo">{totalPendentes} pendentes · {totalEmitidas} emitidas{resumoProntidao.total > 0 && ` · ${resumoProntidao.prontas} de ${resumoProntidao.total} com os dados completos`}</p>}
        </BarraVn>
      </div>
      <div className="acn-pcp-faixas">
        {/* 7.x (24/11/2026): leitura que falha avisa em vermelho; a tela mantém o que já tinha e nunca mostra "nenhuma" no lugar de "não consegui ler" */}
        {(falhas.ops || falhas.os || falhas.lotes || falhaEquipe) && (
          <Faixa tom="erro" acao={<Botao pequeno variante="secundario" onClick={() => fetchAll()}>Tentar de novo</Botao>}>
            {(falhas.ops || falhas.os || falhas.lotes) && <>Não foi possível ler {[falhas.ops && 'as OPs', falhas.os && 'as OS do SAC', falhas.lotes && 'as unidades dos lotes'].filter(Boolean).join(', ')} agora; o que está na tela pode estar desatualizado{falhas.lotes && unidadesDoLote === null ? ' e o faturamento de lote fica barrado até a leitura voltar' : ''}.</>}
            {falhaEquipe && <>{(falhas.ops || falhas.os || falhas.lotes) ? ' ' : ''}Não foi possível conferir a equipe apontada em cada OP: o aviso "Equipe não apontada" pode não aparecer, e depois de faturar a equipe trava.</>}
          </Faixa>
        )}
        {antecipado.erro && !naTabela && verAqui !== 'antecipado' && <Faixa tom="erro">Não foi possível ler o faturamento antecipado agora ({antecipado.erro}). Abra Antecipado para tentar de novo.</Faixa>}
        {prontidao.erro && (
          <Faixa tom="erro" acao={<Botao pequeno variante="secundario" onClick={prontidao.recarregar}>Tentar de novo</Botao>}>
            Não foi possível conferir os dados fiscais das OPs agora ({prontidao.erro}); o selo "Pronta para a nota" fica de fora até a leitura voltar.
          </Faixa>
        )}
      </div>
    </>}>

      {/* Faturamento antecipado (08/10/2026): OPs que o Comercial liberou para faturar antes de terminar a adaptação. Fica montado: a contagem do filtro e a nota digitada não se perdem. */}
      <FiscalAntecipadas currentUser={currentUser} escondido={!naTabela && verAqui !== 'antecipado'} dizerVazio={!naTabela} aoMudar={setAntecipado} />

      {!naTabela && verAqui === 'fila' && (
        <ListaDetalhe<ItemDaFila> itens={itensDaFila} chave={chaveDoItem} escolhido={escolhido} onEscolher={setEscolhido} rotulo="fila" grupos={GRUPOS_DA_FILA} grupoDe={grupoDoItem}
          linha={linhaDoItem} detalhe={i => <div data-acn-nao-suja="">{detalheDoItem(i)}</div>}
          ladoDaLinha={i => i.tipo === 'op' && (
            <label className="acn-fis-marcar" title="Marque para faturar várias OPs numa nota só"><input type="checkbox" checked={selecionados.has(i.o.id)} onChange={() => toggleSelecionado(i.o.id)} aria-label={`Marcar a ${i.o.opl}`} /></label>
          )}
          aviso={loading && !opls.length ? <div className="acn-empty">Carregando...</div> : !itensDaFila.length && <div className="acn-empty">{semItens}</div>}
          semEscolha={
            <div className="acn-pcp-inicio">
              <p>Escolha uma OP, um lote ou uma OS da fila para informar a nota.</p>
              <DadosVn dados={numeros} />
            </div>
          } />
      )}
      {!naTabela && verAqui === 'movimentos' && <><OplMovimentadas setor="Fiscal" aberto /><DemandaFooter setor="Fiscal" /></>}

      {naTabela && (<>
        {/* RESUMO — notas pendentes / emitidas (OPs + OS veiculares, tudo que está na fila agora) */}
        <DadosVn dados={numeros} />

        {/* AGUARDANDO EMISSÃO */}
        <BlocoVn titulo={<>OPs aguardando emissão de nota fiscal ({visiveisAguardando.length})</>}>
          <div className="acn-rolagem">
            {loading ? <div className="acn-empty">Carregando...</div> : !visiveisAguardando.length ? (
              <div className="acn-empty">{semItens}</div>
            ) : (
              <table className="acn-tabela acn-densa acn-fis-tabela">
                <thead><tr>
                  <th aria-label="Marcar"></th><th>OP</th><th>Veículo</th><th>Qtd</th><th>Tipo de projeto</th><th>Cliente</th><th>Lib. comercial</th>
                  <th title="Seriais / nº de equipamentos, informados pelo Almoxarifado no kiting">Seriais</th><th title="NF-e de venda de material — informe esta, a de serviço ou as duas">NF-e (material)</th><th title="NFS-e de serviço — informe esta, a de material ou as duas">NFS-e (serviço)</th><th title={DICA_DA_DATA}>Data da nota</th><th>Ação</th>
                </tr></thead>
                <tbody>
                  {basesDeLote.map(loteNaTabela)}
                  {unicasAguardando.map(o => { const remessas = remessasDaOp(o); return (
                    <React.Fragment key={o.id}>
                      <tr className={oplsNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                        <td><input type="checkbox" checked={selecionados.has(o.id)} onChange={()=>toggleSelecionado(o.id)} aria-label={`Marcar a ${o.opl}`} /></td>
                        <td>{daOpNaCelula(o)}</td>
                        <td><VeiculoOuEnvio o={o} /></td>
                        <td>{quantidade(o)}</td>
                        <td>{o.tipo_projeto}</td>
                        <td>{o.cliente_nome || '—'}</td>
                        <td className="acn-num">{fmtDt(o.data_liberacao_comercial)}</td>
                        <td>{seriaisDaOp(o)}</td>
                        <td>{campoNfe(o.id, () => faturar(o), { porRemessa: emRemessasSeparadas(o) })}</td>
                        <td>{campoNfse(o.id, () => faturar(o))}</td>
                        <td>{campoData(o.id, () => faturar(o))}</td>
                        <td>
                          <div className="acn-acoes-linha">
                            <Botao pequeno variante="primario" disabled={faturandoId===o.id} onClick={()=>faturar(o)}>{faturandoId===o.id ? 'Faturando...' : 'Faturado'}</Botao>
                            {menuDaOp(o)}
                          </div>
                        </td>
                      </tr>
                      {remessas && <tr className="acn-linha-remessas"><td></td><td colSpan={11}>{remessas}</td></tr>}
                    </React.Fragment>
                  ); })}
                </tbody>
              </table>
            )}
          </div>
        </BlocoVn>

        {/* JÁ FATURADOS */}
        {faturados.length > 0 && (
          <BlocoVn titulo={<>Faturados, aguardando retirada/entrega ({faturadosNaBusca.length})</>}>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr>
                  <th>OP</th><th>Veículo</th><th>Cliente</th><th>Notas</th><th>Data de emissão</th><th>Resp. fiscal</th><th>Ação</th>
                </tr></thead>
                <tbody>
                  {!faturadosNaBusca.length && <tr><td colSpan={7} className="acn-centro acn-fraco">Nada encontrado com essa busca.</td></tr>}
                  {faturadosNaBusca.map(o => (
                    <tr key={o.id} className={oplsNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                      <td><LinkOpl opl={o} currentUser={currentUser} /></td>
                      <td><VeiculoOuEnvio o={o} /></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{notasDaOp(o)}</td>
                      <td className="acn-num">{fmtDt(o.data_emissao_nf)}</td>
                      <td>{o.responsavel_fiscal || '—'}</td>
                      <td>
                        <div className="acn-acoes-linha">
                          <Botao pequeno variante="primario" icone={mdiTruckCheckOutline} onClick={() => abrirEntrega(o)}>Confirmar entrega</Botao>
                          <MenuAcoes rotulo="Mais ações da OP" itens={[
                            { rotulo: 'Ver detalhes', icone: mdiEyeOutline, onClick: () => setModalVer(o) },
                            { rotulo: 'Corrigir a data da nota', icone: mdiCalendarEditOutline, onClick: () => setCorrigindoData({ op: o }), oculto: !podeCorrigirDataDaNota(currentUser) },
                            { rotulo: 'Anexar PDF da nota', icone: mdiPaperclip, onClick: () => setAnexandoPdf({ op: o }), oculto: !podeVerValores(currentUser) },
                          ]} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </BlocoVn>
        )}

        {/* OS DE MANUTENÇÃO VEICULAR — AGUARDANDO EMISSÃO */}
        {osAguardando.length > 0 && (
          <BlocoVn titulo={<>OS aguardando emissão de nota fiscal ({osAguardandoNaBusca.length})</>}>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Nº OS</th><th>Cliente</th><th>Veículo / equipamento</th><th>Faturar para</th><th>Valor</th><th>NF-e (material)</th><th>NFS-e (serviço)</th><th title={DICA_DA_DATA}>Data da nota</th><th>Ação</th></tr></thead>
                <tbody>
                  {!osAguardandoNaBusca.length && <tr><td colSpan={9} className="acn-centro acn-fraco">Nada encontrado com essa busca.</td></tr>}
                  {osAguardandoNaBusca.map(o => (
                    <tr key={o.id} className={osNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                      <td><strong className="acn-forte">{o.numero_os}</strong></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{equipamentoDaOs(o)}</td>
                      <td>{faturarPara(o)}</td>
                      <td className="acn-num" data-teste="valor-da-os">{valorDaOs(o)}</td>
                      <td>{campoNfe(o.id, () => faturarOS(o), { semPdf: true })}</td>
                      <td>{campoNfse(o.id, () => faturarOS(o), { semPdf: true })}</td>
                      <td>{campoData(o.id, () => faturarOS(o))}</td>
                      <td><div className="acn-acoes-linha"><Botao pequeno variante="primario" icone={mdiReceiptTextCheckOutline} disabled={faturandoId===o.id} onClick={()=>faturarOS(o)}>{faturandoId===o.id ? 'Faturando...' : 'Faturado'}</Botao></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </BlocoVn>
        )}

        {/* OS DE MANUTENÇÃO VEICULAR — JÁ FATURADAS */}
        {osFaturadas.length > 0 && (
          <BlocoVn titulo={<>OS faturadas, aguardando entrega ({osFaturadasNaBusca.length})</>}>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Nº OS</th><th>Cliente</th><th>Notas</th><th>Data de emissão</th><th>Resp. fiscal</th></tr></thead>
                <tbody>
                  {!osFaturadasNaBusca.length && <tr><td colSpan={5} className="acn-centro acn-fraco">Nada encontrado com essa busca.</td></tr>}
                  {osFaturadasNaBusca.map(o => (
                    <tr key={o.id} className={osNaoLidas.has(String(o.id)) ? 'acn-linha-nova' : undefined}>
                      <td><strong className="acn-forte">{o.numero_os}</strong></td>
                      <td>{o.cliente_nome || '—'}</td>
                      <td>{notasDaOs(o)}</td>
                      <td className="acn-num">{fmtDt(o.data_emissao_nf)}</td>
                      <td>{o.responsavel_fiscal || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </BlocoVn>
        )}

        <OplMovimentadas setor="Fiscal" />
        <DemandaFooter setor="Fiscal" />
      </>)}

      {/* BARRA DE OPs AVULSAS — uma NF-e para várias vendas marcadas à mão. O lote tem o bloco próprio, com a nota no cabeçalho. */}
      {selecionados.size > 0 && (
        <div className="acn-barra-selecao">
          <strong className="acn-num">{selecionados.size} selecionada{selecionados.size!==1?'s':''}</strong>
          <input className="acn-input acn-fis-nf-barra" placeholder="NF-e (material)" aria-label="NF-e (material) das marcadas"
            value={nfLote} onChange={e=>setNfLote(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && faturarSelecionados()} />
          <CampoPdfDaNota tipo="nfe" numero={nfLote} arquivo={pdfs['barra:nfe']} onChange={definirPdf('barra:nfe')} desativado={faturandoLote} />
          <input className="acn-input acn-fis-nf-barra" placeholder="NFS-e (serviço)" aria-label="NFS-e (serviço) das marcadas"
            title="Nota de serviço — informe uma das duas notas, ou as duas"
            value={nfServicoLote} onChange={e=>setNfServicoLote(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && faturarSelecionados()} />
          <CampoPdfDaNota tipo="nfse" numero={nfServicoLote} arquivo={pdfs['barra:nfse']} onChange={definirPdf('barra:nfse')} desativado={faturandoLote} />
          <CampoDataDaNota valor={dataNotaLote} onChange={setDataNotaLote} onEnter={faturarSelecionados} />
          <Botao pequeno variante="primario" icone={mdiReceiptTextCheckOutline} disabled={faturandoLote} onClick={faturarSelecionados}>
            {faturandoLote ? 'Faturando...' : `Faturar ${selecionados.size} selecionada${selecionados.size!==1?'s':''}`}
          </Botao>
          <Botao pequeno variante="discreto" icone={mdiClose} onClick={()=>setSelecionados(new Set())}>Limpar seleção</Botao>
        </div>
      )}

      {verProntidao && (
        <JanelaVn titulo={`Dados fiscais — ${verProntidao.opl}`} tamanho="pequena" onFechar={() => setVerProntidao(null)}
          rodape={<Botao onClick={() => setVerProntidao(null)}>Fechar</Botao>}>
          <DetalheDaProntidao p={prontidao.mapa.get(verProntidao.id)} aoIrAosCadastros={aoIrAosCadastros ? () => { setVerProntidao(null); aoIrAosCadastros(); } : undefined} />
        </JanelaVn>
      )}
      {modalVer && <OplDetalheModal opl={modalVer} onClose={()=>setModalVer(null)} currentUser={currentUser} />}
      {corrigindoData && <CorrigirDataDaNotaModal currentUser={currentUser} inicial={corrigindoData.op || null} onClose={() => setCorrigindoData(null)} onCorrigida={() => fetchAll(true)} />}
      {anexandoPdf && <ModalAnexarPdfDaNota currentUser={currentUser} inicial={anexandoPdf.op || null} onClose={() => setAnexandoPdf(null)} onAnexado={pdfsDosFaturados.recarregar} />}
      {modalEquipe && (
        <EquipeDaOpModal opl={modalEquipe} currentUser={currentUser}
          aoFechar={()=>{ setModalEquipe(null); fetchAll(true); }} />
      )}

      {modalDevolver && (
        <JanelaVn titulo={`Devolver ao Comercial — ${modalDevolver.opl}`} tamanho="pequena" onFechar={() => setModalDevolver(null)} rodape={<>
          <Botao variante="perigo" disabled={gravandoModal} onClick={devolverComercial}>{gravandoModal ? 'Devolvendo...' : 'Confirmar devolução'}</Botao>
          <Botao variante="secundario" onClick={()=>setModalDevolver(null)}>Cancelar</Botao>
        </>}>
          <div className="acn-pcp-campos">
            <div>
              <label className="acn-label" htmlFor="fis-dev-categoria">Categoria *</label>
              <select id="fis-dev-categoria" className="acn-input" value={categoriaDevolver} onChange={e => setCategoriaDevolver(e.target.value)}>
                <option value="">Escolha…</option>
                {CATEGORIAS_DO_FISCAL.map(c => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
              </select>
            </div>
            <div>
              <label className="acn-label" htmlFor="fis-dev-motivo">Inconsistência encontrada *</label>
              <textarea id="fis-dev-motivo" className="acn-input" rows={4}
                placeholder="Descreva o que precisa ser corrigido pelo Comercial..."
                value={obsDevolver} onChange={e=>setObsDevolver(e.target.value)} autoFocus />
            </div>
          </div>
        </JanelaVn>
      )}

      {modalEntregue && (
        <JanelaVn titulo={`Confirmar entrega — ${modalEntregue.opl}`} tamanho="pequena" onFechar={() => setModalEntregue(null)} rodape={<>
          <Botao variante="primario" disabled={gravandoModal} onClick={confirmarEntrega}>{gravandoModal ? 'Gravando...' : 'Confirmar entrega'}</Botao>
          <Botao variante="secundario" onClick={()=>setModalEntregue(null)}>Cancelar</Botao>
        </>}>
          <div className="acn-pcp-campos">
            <div className="acn-fraco">
              {modalEntregue.numero_nf && <>NF-e: <strong className="acn-forte">#{modalEntregue.numero_nf}</strong></>}
              {modalEntregue.numero_nf && modalEntregue.numero_nf_servico && ' · '}
              {modalEntregue.numero_nf_servico && <>NFS-e: <strong className="acn-forte">#{modalEntregue.numero_nf_servico}</strong></>}
            </div>
            <SeriaisDaOp texto={modalEntregue.seriais_equipamentos} />
            <div>
              <label className="acn-label" htmlFor="fis-recebeu">Nome completo de quem recebeu o equipamento</label>
              <input id="fis-recebeu" className="acn-input"
                autoFocus placeholder="Nome do receptor" value={nomeRecebeu} onChange={e=>setNomeRecebeu(e.target.value)} onKeyDown={e=>e.key==='Enter'&&confirmarEntrega()} />
            </div>
          </div>
        </JanelaVn>
      )}
    </TelaVn>
  </>);
}

// A casca do Fiscal (26/11/2026, preparação do módulo fiscal): quatro abas. O faturamento de sempre, o arquivo das notas emitidas, os cadastros que a nota vai exigir e o conferidor de XML.
// Cada aba tem endereço (#/fiscal, #/fiscal/arquivo, #/fiscal/cadastros, #/fiscal/conferidor); o arquivo se divide em três visões e os cadastros em quatro.
export default function FiscalTab({ currentUser }: { currentUser: UsuarioLogado }) {
  const [aba, setAba] = useAbaNoEndereco({ tela: 'fiscal' });
  return (
    <div className="acn-vn acn-vn-tela acn-fis-moldura">
      <AbasVn ativa={aba} onChange={setAba} itens={[
        { id: 'faturamento', rotulo: 'Faturamento', titulo: 'As OPs e OS que esperam a nota, a emissão e a entrega' },
        { id: 'arquivo', rotulo: 'Notas emitidas', titulo: 'As notas guardadas: busca, situação, ligação com a OP e vigia da numeração' },
        { id: 'entrada', rotulo: 'Notas de entrada', titulo: 'As notas que os fornecedores emitiram contra a ACN e a DETECH: solte os XMLs, confira e guarde' },
        { id: 'veiculos', rotulo: 'Veículos', titulo: 'Os carros que chegaram com nota de remessa: o que já teve nota de retorno e o que falta' },
        { id: 'cadastros', rotulo: 'Cadastros fiscais', titulo: 'Empresas emitentes, transportadoras e o que falta nos clientes e nos itens para a nota sair' },
        { id: 'conferidor', rotulo: 'Conferidor de XML', titulo: 'Solte XMLs de notas emitidas e veja o que está errado (só leitura)' },
        { id: 'estoque_empresa', rotulo: 'Estoque por empresa', titulo: 'Quando uma empresa usou o material que a outra comprou, e o que cada uma comprou e usou' },
      ]} />
      {aba === 'faturamento' && <FaturamentoDoFiscal currentUser={currentUser} aoIrAosCadastros={() => setAba('cadastros')} />}
      {/* as outras abas ainda têm o desenho de antes por dentro (próximas fatias da etapa 21) */}
      {aba !== 'faturamento' && (
        <TelaVn rola>
          {aba === 'cadastros' && <FiscalCadastrosTela currentUser={currentUser} />}
          {aba === 'arquivo' && <FiscalArquivoTela currentUser={currentUser} aoIrAoConferidor={() => setAba('conferidor')} />}
          {aba === 'entrada' && <FiscalEntradaTela currentUser={currentUser} />}
          {aba === 'veiculos' && <FiscalVeiculosTela currentUser={currentUser} tela="fiscal" />}
          {aba === 'conferidor' && <FiscalConferidorTela currentUser={currentUser} />}
          {aba === 'estoque_empresa' && <EstoquePorEmpresaTela />}
        </TelaVn>
      )}
    </div>
  );
}
