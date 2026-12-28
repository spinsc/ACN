// O quadro do CRM, na tela (Onda 8.1 do PLANO_COMERCIAL.md, 26/12/2026). Saiu do CrmTab.tsx sem mudar o comportamento: não é um componente, é o mesmo bloco, chamado pelo CrmTab a cada desenho
// (por isso nada é remontado). O estado e as leituras continuam no CrmTab; aqui ficam as colunas, o cartão, o arrastar e o que só o quadro usa.
// Coisa nova do quadro entra aqui; o que ele precisar do CrmTab chega pelo ContextoDoQuadroDoCrm.
import { diasAteADataDoCard, fmtMoeda } from './CrmFormato';
import { hojeISO, MenuAcoes, Selo, Botao } from './Interface';
import { bancoCrm as supabase } from './banco';
import { mostrarAviso, confirmar } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { isGanho, isPerdido, isDesistencia, isFinalizada, isFaturado } from './PortasDoFunil';
import { gravarCardNoEstagio } from './GravarDoComercial';
import { podeExcluirCardComercial, bloqueiosDeExclusao } from './ExclusaoDeCard';
import { resumoDasOps } from './EtapasOp';
import React from 'react';
import { mostraSemOp, temOpNasChaves } from './VendaGanha';
import { dadosDaCopiaDoCard } from './CopiarCard';
import { mdiUpdate, mdiThermometer, mdiClipboardTextOutline, mdiWrenchOutline, mdiPlus, mdiPackageVariantClosed, mdiLinkVariant, mdiRestore, mdiGavel, mdiContentCopy, mdiTrashCanOutline, mdiCalendarOutline } from '@mdi/js';
import { CartaoDoQuadroVn, QuadroVn, ColunaVn } from './VisualNovoQuadro';
import Icone from './Icone';
import { AnaliseStatusBadge } from './AnaliseWidget';
import { chegadaDoPedido, dataCurta, frasePorFornecedor } from './ComprasEntregas';
import { abrirVinculo } from './VinculoPicker';
import { etapaInicial, SeletorEtapas } from './Celular';
import { MarkupBadge } from './MarkupTermometro';
import type { lerEntregasDosPedidos } from './ComprasEntregas';
import type { Dispatch, SetStateAction } from 'react';
import type { UsuarioLogado } from './UsuarioLogado';
import type { CardCrm, CardOuVazio, EstagioCrm, VendaCrm, FormDoCard, FormDaVenda, ItemDeConferencia, ProgressoDeConferencia, HistoricoCrm, Temperatura, OpDoCard } from './CrmTipos';
import type { LeituraDosPedidos } from './CancelamentoVendaDados';
import type { BandaMarkupConfig, MarkupProcesso } from './MarkupTermometro';
import type { PedidoCompra } from './PedidoCompraTipo';

const diasAte = (v: string | null) => diasAteADataDoCard(v, hojeISO());
// R$ 950 · R$ 120,5 mil · R$ 1,25 mi — cabe no cabeçalho da coluna; o valor exato vai no mouse-sobre
const fmtCompacto = (v: number) => v >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi'
  : v >= 1e3 ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil'
  : 'R$ ' + Math.round(v).toLocaleString('pt-BR');

type Estado<V> = Dispatch<SetStateAction<V>>;

/** O que o quadro precisa do CrmTab. */
export type ContextoDoQuadroDoCrm = {
  abrirCard: (op: CardCrm) => void;
  abrirOpInteira: (o: { id: unknown }) => Promise<void>;
  analisePorOrigem: Record<string, { total: number; feitos: number }>;
  bandasMarkup: Record<string, BandaMarkupConfig>;
  cancelamentos: LeituraDosPedidos;
  cardsComOp: Set<string> | null;
  cardsFob: Record<string, boolean>;
  cardsNaoLidos: Set<unknown>;
  celular: boolean;
  currentUser: UsuarioLogado;
  devolverAoFunil: (card: { id?: unknown; licitacao_processo_id?: unknown }) => Promise<void>;
  dragging: string | null;
  dragOver: string | null;
  dragOverItem: string | null;
  entregasCompras: Awaited<ReturnType<typeof lerEntregasDosPedidos>>;
  erroCarga: string;
  estagiosFunil: EstagioCrm[];
  etapaCel: string | null;
  funil: 'venda_direta' | 'licitacao';
  getEst: (id: string | null | undefined) => EstagioCrm | undefined;
  getItensEst: (estagioId: string | null | undefined) => ItemDeConferencia[];
  getProgOp: (opId: string) => ProgressoDeConferencia[];
  hoje: string;
  inteiroOuNull: (v: unknown) => number | null;
  lancarOpDoCard: (card: CardCrm) => Promise<void>;
  lerAndamentoCrm: (opId: string) => Promise<void>;
  load: (silent?: boolean) => Promise<void>;
  markupPorOp: Record<string, MarkupProcesso>;
  oplsInfoPorCard: Record<string, OpDoCard[]>;
  oplsPorCard: Record<string, string[]>;
  ops: CardCrm[];
  opsDoQuadro: CardCrm[];
  passarPelasPortas: (op: CardCrm, estagioDestId: string, empresaEscolhida?: 'ACN' | 'DETECH') => Promise<void>;
  pedidosCompra: PedidoCompra[];
  podeVerTotais: boolean;
  prazoEmRisco: Set<string>;
  setAndamentoHistorico: Estado<HistoricoCrm[]>;
  setBuscaVincularLicit: Estado<string>;
  setDragging: Estado<string | null>;
  setDragOver: Estado<string | null>;
  setDragOverItem: Estado<string | null>;
  setErroAndamentoModal: Estado<string>;
  setEtapaCel: Estado<string | null>;
  setFormNova: Estado<FormDoCard>;
  setFormVenda: Estado<FormDaVenda>;
  setModalAndamento: Estado<CardCrm | null>;
  setModalCompras: Estado<CardOuVazio | null>;
  setModalConverter: Estado<CardCrm | null>;
  setModalConverterLicit: Estado<CardCrm | null>;
  setModalEditarTemp: Estado<CardCrm | null>;
  setModalOp: Estado<CardOuVazio | null>;
  setModalVenda: Estado<{ op: CardCrm | undefined; venda: VendaCrm | null } | null>;
  setModalVincularLicit: Estado<CardCrm | null>;
  setNovoAndamento: Estado<string>;
  setNumOp: Estado<string>;
  setOps: Estado<CardCrm[]>;
  setResultVincularLicit: Estado<{ id: string; numero: string; nome_projeto: string; orgao: string; status: string }[]>;
  setTempEditSel: Estado<Temperatura>;
  setTipoConverter: Estado<'op' | 'os'>;
  toque: boolean;
  umaVez: <A extends unknown[], R>(chave: string, fn: (...a: A) => Promise<R>) => (...args: A) => Promise<R | undefined>;
  vendas: VendaCrm[];
  formOpFromOp: (op: Partial<CardCrm> | null | undefined) => FormDoCard;
  VAZIO_VENDA: FormDaVenda;
  fmtData: (v: string | null) => string;
  VAZIO_OP: FormDoCard;
};

export function montarQuadroDoCrm(contexto: ContextoDoQuadroDoCrm) {
  const {
    abrirCard, abrirOpInteira, analisePorOrigem, bandasMarkup, cancelamentos, cardsComOp, cardsFob, cardsNaoLidos, celular, currentUser, devolverAoFunil, dragging,
    dragOver, dragOverItem, entregasCompras, erroCarga, estagiosFunil, etapaCel, funil, getEst, getItensEst, getProgOp, hoje, inteiroOuNull, lancarOpDoCard,
    lerAndamentoCrm, load, markupPorOp, oplsInfoPorCard, oplsPorCard, ops, opsDoQuadro, passarPelasPortas, pedidosCompra, podeVerTotais, prazoEmRisco,
    setAndamentoHistorico, setBuscaVincularLicit, setDragging, setDragOver, setDragOverItem, setErroAndamentoModal, setEtapaCel, setFormNova, setFormVenda, setModalAndamento,
    setModalCompras, setModalConverter, setModalConverterLicit, setModalEditarTemp, setModalOp, setModalVenda, setModalVincularLicit, setNovoAndamento, setNumOp, setOps,
    setResultVincularLicit, setTempEditSel, setTipoConverter, toque, umaVez, vendas, formOpFromOp, VAZIO_VENDA, fmtData, VAZIO_OP,
  } = contexto;
  const getVendasOp  = (opId: string) => vendas.filter(v => v.oportunidade_id === opId);
  const chkPct = (opId: string, estagioId: string | null | undefined) => {
    const its = getItensEst(estagioId);
    if (!its.length) return null;
    const prog = getProgOp(opId);
    const done = its.filter(i => prog.find(p => p.item_id === i.id && p.concluido)).length;
    return { done, total: its.length };
  };
  const totalVendidoOp = (opId: string) =>
    getVendasOp(opId).reduce((s, v) => s + (v.valor_total || 0), 0);
  const totalFaturadoOp = (opId: string) =>
    getVendasOp(opId).filter(v => v.status_faturamento === 'faturado').reduce((s, v) => s + (v.valor_total || 0), 0);
  // ─────────────────────────────────────────────────────────────────────────
  // DRAG & DROP
  // ─────────────────────────────────────────────────────────────────────────
  const handleDragStart = (id: string) => setDragging(id);
  const handleDragEnd   = () => { setDragging(null); setDragOver(null); setDragOverItem(null); };
  // Reordenar dentro da mesma SUPER_COL — targetId recebido diretamente do onDrop do card wrapper
  const handleReorderWithTarget = async (colMatch: (o: CardCrm) => boolean, targetId: string) => {
    const fromId = dragging;
    setDragging(null); setDragOver(null); setDragOverItem(null);
    if (!fromId || fromId === targetId) return;
    const draggingOp = ops.find(o => o.id === fromId);
    const targetOp   = ops.find(o => o.id === targetId);
    if (!draggingOp || !targetOp || !colMatch(draggingOp) || !colMatch(targetOp)) return;

    const colCards = ops
      .filter(colMatch)
      .sort((a, b) => (a.posicao ?? 0) - (b.posicao ?? 0) || new Date(b.criado_em ?? 0).getTime() - new Date(a.criado_em ?? 0).getTime());
    const fromIdx = colCards.findIndex(c => c.id === fromId);
    const toIdx   = colCards.findIndex(c => c.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reordered = [...colCards];
    const [moved]   = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    // a nova ordem numa chamada só, que mexe apenas nos cartões cuja posição mudou (antes: uma gravação por cartão da coluna, e um aviso em tempo real para cada uma)
    const { error: falhaOrdem } = await supabase.rpc('crm_reordenar_cards', { p_ids: reordered.map(c => c.id) });
    if (falhaOrdem) mostrarAviso(`Não foi possível gravar a nova ordem dos cards\n${explicarErroDoBanco(falhaOrdem)}`, 'erro');   // 7.62: o erro era ignorado
    await load(true);
  };
  // opId: no celular o card é movido pelo seletor "Mover para…", sem arrastar
  const handleDrop = async (estagioDestId: string, opId: string | null = dragging) => {
    setDragOver(null);
    if (!opId) return;
    const op = ops.find(o => o.id === opId);
    if (!op || op.estagio_id === estagioDestId) { setDragging(null); return; }

    setDragging(null);
    await passarPelasPortas(op, estagioDestId);
  };
  const abrirAndamento = async (op: CardCrm) => {
    setModalAndamento(op);
    setNovoAndamento('');
    setErroAndamentoModal('');
    setAndamentoHistorico([]);
    await lerAndamentoCrm(op.id);
  };
  // ─────────────────────────────────────────────────────────────────────────
  // CARROS PREVISTOS (coluna Aguardando empenho — pedido do usuário em 23/10/2026): quantos carros se espera empenhar. Edição direta no card, sem janela.
  // ─────────────────────────────────────────────────────────────────────────
  const salvarCarrosPrevistos = async (op: CardCrm, texto: string) => {
    const novo = inteiroOuNull(texto);
    if (novo === (op.carros_previstos ?? null)) return;
    setOps(prev => prev.map(o => o.id === op.id ? { ...o, carros_previstos: novo } : o)); // otimista
    const { error } = await supabase.from('crm_oportunidades').update({ carros_previstos: novo, atualizado_em: new Date().toISOString() }).eq('id', op.id);
    if (error) {
      setOps(prev => prev.map(o => o.id === op.id ? { ...o, carros_previstos: op.carros_previstos ?? null } : o));
      mostrarAviso(`Não foi possível salvar os carros previstos\n${explicarErroDoBanco(error)}`, 'erro');
      return;
    }
    const { error: errHist } = await supabase.from('crm_historico').insert({
      oportunidade_id: op.id, tipo: 'observacao',
      conteudo: `Carros previstos para o empenho: ${novo === null ? '(sem previsão)' : novo}`, usuario_nome: currentUser?.nome,
    });
    if (errHist) mostrarAviso(`Os carros previstos foram salvos, mas o registro no histórico não foi gravado\n${explicarErroDoBanco(errHist)}`, 'atencao');
  };
  const reativarOp = async (op: CardCrm) => {
    const first = estagiosFunil.find(e => !isGanho(e) && !isPerdido(e) && !isDesistencia(e));
    if (!first) return;
    await umaVez('reativar-' + op.id, async () => {
      const { erro } = await gravarCardNoEstagio(op, { estagio_id: first.id, motivo_desistencia: null, atualizado_em: new Date().toISOString() });
      if (erro) { mostrarAviso(`Não foi possível reativar\n${erro}`, 'erro'); await load(); return; }
      await devolverAoFunil(op);
      await load();
    })();
  };
  const excluirOp = async (op: CardCrm) => {
    // Regra de 07/10/2026 (pedido do usuário): só Admin e o Gerente Comercial excluem um card; e com OP/OS lançada, vendas registradas ou formação de preços vinculada o card NÃO é excluído (ver ExclusaoDeCard.ts).
    if (!podeExcluirCardComercial(currentUser)) { mostrarAviso('Só o Admin e o Gerente Comercial podem excluir um card.', 'atencao'); return; }
    const bloq = await bloqueiosDeExclusao('crm', op.id);
    if (bloq.erro) { mostrarAviso(`Não foi possível conferir o que está ligado a "${op.titulo}" (${bloq.erro}). Por segurança, nada foi excluído.`, 'erro'); return; }
    if (bloq.motivos.length) { mostrarAviso(`"${op.titulo}" não pode ser excluído porque tem:\n• ${bloq.motivos.join('\n• ')}\nDesfaça esses vínculos antes, ou use "Desistência" / "Perdido" para tirar o card do andamento.`, 'atencao'); return; }
    if (!await confirmar(`Excluir "${op.titulo}"? Esta ação não pode ser desfeita.`)) return;
    const { data: excluidos, error } = await supabase.from('crm_oportunidades').delete().eq('id', op.id).select('id');
    // 7.62: o erro era ignorado — o card seguia no quadro sem dizer por quê
    if (error || !excluidos?.length) { mostrarAviso(`Não foi possível excluir\n${error ? explicarErroDoBanco(error) : 'o card não foi excluído (sem permissão, ou já tinha saído)'}`, 'erro'); await load(); return; }
    await load();
  };
  const renderCard = (op: CardCrm, col?: (typeof SUPER_COLS)[number]) => {
    const est    = getEst(op.estagio_id);
    const ganho      = isGanho(est);
    const perdido    = isPerdido(est);
    const desistiu   = isDesistencia(est);
    const chk    = chkPct(op.id, op.estagio_id);
    const dias   = diasAte(op.data_sessao || op.data_prev_fechamento);
    const vds    = getVendasOp(op.id);
    const tvend  = totalVendidoOp(op.id);
    const tfat   = totalFaturadoOp(op.id);
    const naoLido = cardsNaoLidos.has(String(op.id));
    const isDetech = (op.faturamento_empresa || 'ACN') === 'Detech';
    const abrir = () => abrirCard(op);
    // Pedido do usuário em 07/10/2026: o card abre com um clique (no título ou em qualquer ponto fora dos botões) e mostra o essencial no próprio rosto — o "expandir" saiu. Card perdido/desistido segue sem abrir, como o menu já fazia.
    const podeAbrir = !perdido && !desistiu;
    // OPs que este card já gerou. Não some com o "Lançar OP" porque há card com
    // mais de uma OP de verdade (4 de 53 em 29/09/2026: lotes e vendas
    // desmembradas), mas deixa de oferecer como se fosse a primeira e pede
    // confirmação antes de abrir o formulário — risco de lançamento em duplicidade.
    const opsDoCard = oplsPorCard[String(op.id)] || [];
    // "Onde está" (Etapa 6.3): setor + dias da OP mais parada do card, e clicar abre o detalhe da
    // OP (a primeira unidade, se forem várias — no detalhe há o "Resumo do lote"). Lê a linha
    // inteira, porque o card só guarda as colunas do resumo.
    const resumoOps = resumoDasOps(oplsInfoPorCard[String(op.id)] || []);
    const abrirOpDoCard = async (e: React.MouseEvent) => {
      e.stopPropagation();
      const alvo = (oplsInfoPorCard[String(op.id)] || [])[0];
      if (!alvo) return;
      await abrirOpInteira(alvo);
    };
    const lancarOp = () => lancarOpDoCard(op);
    const semOp = mostraSemOp({ ganho, lidas: cardsComOp !== null, temOpOuOs: !!cardsComOp && temOpNasChaves(cardsComOp, op) });

    // 08/12/2026: abre o card novo já preenchido com os dados deste, na primeira coluna; nada é gravado até salvar
    const copiarCard = () => {
      const { janela, extras } = dadosDaCopiaDoCard(op);
      const primeira = estagiosFunil.find(e => !isGanho(e) && !isPerdido(e) && !isDesistencia(e) && !isFinalizada(e));
      setFormNova({ ...formOpFromOp(janela as Partial<CardCrm>), funil, estagio_id: primeira?.id || '', _copiaDe: op.titulo, _extras: extras });
      setModalOp({ cliente_id: op.cliente_id });   // sem id: é card novo; o cliente_id só faz o nome do cliente aparecer na janela
    };

    // Ações do cartão: "Atualizar" e as demais ficam no menu ⋯ (mesmas regras de antes)
    // 08/10/2026 (pedido do usuário): sem a entrada "Abrir" no menu ⋯ — o clique no card (ou no título) já abre, nas mesmas condições (podeAbrir).
    const acoes = [
      { rotulo: 'Atualizar andamento', icone: mdiUpdate, onClick: () => abrirAndamento(op) },
      { rotulo: 'Temperatura', icone: mdiThermometer, onClick: () => { setModalEditarTemp(op); setTempEditSel((op.temperatura || '') as Temperatura); }, oculto: funil !== 'venda_direta' || perdido || desistiu },
      { rotulo: opsDoCard.length ? 'Lançar outra OP' : 'Lançar OP', icone: mdiClipboardTextOutline, onClick: lancarOp, oculto: !ganho },
      { rotulo: 'Lançar OS', icone: mdiWrenchOutline, onClick: () => { setModalConverter(op); setTipoConverter('os'); setNumOp(''); }, oculto: !(ganho && funil === 'venda_direta') },
      { rotulo: 'Nova venda', icone: mdiPlus, onClick: () => { setModalVenda({ op, venda: null }); setFormVenda({ ...VAZIO_VENDA, operador_nome: op.responsavel_nome || '' }); }, oculto: !ganho },
      { rotulo: 'Compras', icone: mdiPackageVariantClosed, onClick: () => setModalCompras(op), oculto: !ganho },
      { rotulo: op.licitacao_processo_id ? 'Processo vinculado' : 'Vincular a processo licitatório', icone: mdiLinkVariant,
        onClick: () => { setModalVincularLicit(op); setBuscaVincularLicit(''); setResultVincularLicit([]); }, oculto: !ganho },
      { rotulo: 'Reativar', icone: mdiRestore, onClick: () => reativarOp(op), oculto: !desistiu },
      { rotulo: 'Converter em licitação/ATA', icone: mdiGavel, onClick: () => setModalConverterLicit(op), oculto: !(funil === 'venda_direta' && !desistiu && est?.tipo === 'estimativa') },
      { rotulo: 'Copiar card', icone: mdiContentCopy, onClick: copiarCard },
      { rotulo: 'Excluir', icone: mdiTrashCanOutline, onClick: () => excluirOp(op), perigo: true, oculto: !podeExcluirCardComercial(currentUser) },
    ];

    const cancelando = cancelamentos.lista.some(p => String(p.crm_oportunidade_id) === String(op.id));
    const risco = prazoEmRisco.has(String(op.id));
    const aberto = !ganho && !perdido && !desistiu && !isFaturado(est) && !isFinalizada(est);
    const contato = !op.prox_contato ? null : op.prox_contato === hoje ? 'hoje' : op.prox_contato < hoje ? 'atrasado' : 'marcado';
    const TEMPERATURA: Record<string, string> = { quente: 'Quente', morno: 'Morno', frio: 'Frio' };
    const pc = ganho ? pedidosCompra.filter(p => p.oportunidade_id === op.id) : [];
    const comprado = pc.find(p => p.status_compra === 'Comprado' && p.data_prevista_recebimento);
    const pendente = pc.find(p => ['Pendente','Em Andamento','Aguardando Aprovação','Aprovado'].includes(p.status_compra!));
    // a borda diz o que pede ação; perdido, desistido e ganho sem pendência ficam neutros
    const tom = semOp || cancelando || risco || (aberto && (contato === 'atrasado' || (dias !== null && dias < 0))) ? 'ruim'
      : aberto && (contato === 'hoje' || (dias !== null && dias <= 3)) ? 'atencao' : 'neutro';

    return (
      <CartaoDoQuadroVn
        key={op.id}
        draggable
        onDragStart={() => handleDragStart(op.id)}
        onDragEnd={handleDragEnd}
        className={'acn-crm-card' + (podeAbrir ? ' abrivel' : '') + (dragging === op.id ? ' arrastando' : '') + (dragOverItem === op.id && dragging !== op.id ? ' sobre' : '')}
        tom={tom} codigo={op.titulo || 'Sem título'} onAbrir={podeAbrir ? abrir : undefined}
        canto={<MenuAcoes itens={acoes} rotulo="Ações do cartão" />}
        sub={[op.numero_edital, op.orgao].filter(Boolean).join(' · ') || undefined}
        selo={<>
          {/* venda ganha sem OP nem OS fica em vermelho; o clique lança */}
          {semOp && <Selo familia="erro" title="Venda ganha sem OP: clique para lançar" onClick={e => { e.stopPropagation(); lancarOp(); }}>Sem OP</Selo>}
          {cancelando && <Selo familia="erro" title="O cancelamento das OPs espera a resposta de um gerente">OP a cancelar</Selo>}
          {risco && <Selo familia="erro" title="Alguma OP deste card passou da data prometida ao cliente, ou a previsão da fábrica passa dela">Prazo em risco</Selo>}
          {/* OP já lançada — quem olha o card vê que não precisa lançar de novo. Regra de 01/10/2026 (R2): em QUALQUER coluna em que o card tenha OP */}
          {opsDoCard.length > 0 && (
            <Selo familia="ok" title={`OP(s) lançada(s) a partir deste card: ${opsDoCard.join(', ')}`} onClick={resumoOps ? abrirOpDoCard : undefined}>
              {opsDoCard.length === 1 ? `OP ${opsDoCard[0]}` : `${opsDoCard.length} OPs`}
            </Selo>
          )}
          {opsDoCard.length > 0 && resumoOps && <Selo familia={resumoOps.familia} ponto={false} title={resumoOps.titulo} onClick={abrirOpDoCard}>{resumoOps.texto}</Selo>}
          {opsDoCard.length > 0 && cardsFob[String(op.id)] && (
            <Selo familia="atencao" ponto={false} title="Frete por conta do cliente (FOB): a OP não vai para cotação de frete; depois de embalada segue para a liberação comercial e o faturamento.">Frete FOB</Selo>
          )}
          {op.funil === 'venda_direta' && !perdido && !desistiu ? (
            <Selo familia={op.temperatura === 'quente' || op.temperatura === 'morno' ? 'atencao' : op.temperatura ? 'info' : 'neutro'} ponto={false}
              title={op.temperatura ? `Temperatura: ${op.temperatura}. Clique para mudar` : 'Definir a temperatura do lead'}
              onClick={e => { e.stopPropagation(); setModalEditarTemp(op); setTempEditSel((op.temperatura || '') as Temperatura); }}>
              <Icone path={mdiThermometer} size={13} />{TEMPERATURA[op.temperatura || ''] || 'Temperatura'}
            </Selo>
          ) : op.funil !== 'venda_direta' && op.temperatura ? <Selo familia="neutro" ponto={false} title="Temperatura do lead"><Icone path={mdiThermometer} size={13} />{TEMPERATURA[op.temperatura] || op.temperatura}</Selo> : null}
          <AnaliseStatusBadge origemId={op.id} info={analisePorOrigem[op.id]} />
          {markupPorOp[op.id] !== undefined && (
            <MarkupBadge pct={markupPorOp[op.id].pct} min={markupPorOp[op.id].min}
              max={markupPorOp[op.id].max} outroSetor={markupPorOp[op.id].outroSetor}
              bandaCfg={op.tipo_negocio ? bandasMarkup[op.tipo_negocio] : undefined} />
          )}
        </>}
      >
        <div className="acn-adp-linhas acn-crm-linhas">
          {naoLido && <span data-tom="info">Alterado desde que você viu</span>}
          <span className="acn-crm-valor-linha">
            <strong className="acn-num">{fmtMoeda(op.valor_registrado)}</strong>
            {op.data_sessao && <span className="acn-num" title="Data da sessão">{fmtData(op.data_sessao)}{op.hora_sessao ? ` · ${String(op.hora_sessao).slice(0,5)}` : ''}</span>}
            {dias !== null && !ganho && !perdido && (
              <span data-tom={dias < 0 ? 'ruim' : dias <= 3 ? 'atencao' : undefined} title={op.data_sessao ? 'Até a sessão' : 'Até a previsão de fechamento'}>
                {dias < 0 ? `${Math.abs(dias)} d de atraso` : dias === 0 ? 'Hoje' : `em ${dias} d`}
              </span>
            )}
          </span>
          {op.prox_contato && (
            <span className="acn-crm-prox-vn" data-tom={contato === 'atrasado' ? 'ruim' : contato === 'hoje' ? 'atencao' : undefined} title={`Próximo contato${op.nome_contato ? ' com ' + op.nome_contato : ''}`}>
              <Icone path={mdiCalendarOutline} size={13} /> {contato === 'hoje' ? 'Contato hoje' : contato === 'atrasado' ? 'Contato atrasado · ' + fmtData(op.prox_contato) : 'Contato ' + fmtData(op.prox_contato)}
              {op.hora_prox_contato && <> · {String(op.hora_prox_contato).slice(0, 5)}</>}
              {op.nome_contato && <span className="acn-crm-leve"> · {op.nome_contato}</span>}
            </span>
          )}
          {chk && !ganho && !perdido && (
            <span className="acn-crm-chk" title="Checklist da etapa">
              <span className="acn-crm-barra"><div className={chk.done===chk.total ? 'ok' : undefined} style={{ width:`${(chk.done/chk.total)*100}%` }} /></span>
              <span className="acn-num">{chk.done}/{chk.total}</span>
            </span>
          )}
          {desistiu && op.motivo_desistencia && <span title={op.motivo_desistencia}>Desistência: {op.motivo_desistencia}</span>}
          {perdido && op.motivo_perda && <span title={op.motivo_perda}>Motivo: {op.motivo_perda}</span>}
          {/* Empresa vencedora — coluna Empenhado (antes Vencido) */}
          {col?.tipo === 'ganho' && <span>Vencedora: {op.empresa_vencedora ? <strong>{op.empresa_vencedora}</strong> : 'sem empresa'}</span>}
          {ganho && op.tipo_licitacao === 'ata' && (
            <span className="acn-crm-ata">
              <span>Adesões: <strong>{vds.length}</strong></span>
              <span>Vendido: <strong>{fmtMoeda(tvend)}</strong></span>
              {podeVerTotais && <span>Faturado: <strong>{fmtMoeda(tfat)}</strong></span>}
              {op.data_validade_ata && <span data-tom={diasAte(op.data_validade_ata)! < 30 ? 'ruim' : undefined}>Validade: {fmtData(op.data_validade_ata)}</span>}
            </span>
          )}
          {col?.tipo !== 'aguardando_empenho' && op.carros_previstos !== null && op.carros_previstos !== undefined && <span>Carros previstos: <strong>{op.carros_previstos}</strong></span>}
          <span className="acn-crm-apoio" title={op.responsavel_nome ? `Responsável: ${op.responsavel_nome}` : undefined}>
            {[isDetech ? 'DETECH' : 'ACN', op.funil === 'licitacao' && 'Licitação', op.tipo_licitacao === 'ata' && 'Ata', op.tipo_negocio, op.responsavel_nome].filter(Boolean).join(' · ')}
          </span>
        </div>

        {/* Carros previstos — coluna Aguardando empenho (campo para preencher) */}
        {col?.tipo === 'aguardando_empenho' && (
          <div className="acn-crm-campo-linha" onClick={e => e.stopPropagation()}>
            <label htmlFor={`prev-${op.id}`}>Carros previstos</label>
            <input id={`prev-${op.id}`} key={`${op.id}-${op.carros_previstos ?? ''}`} className="acn-input acn-crm-prev-in" type="text" inputMode="numeric" data-acn-nao-suja=""
              placeholder="qtd" defaultValue={op.carros_previstos ?? ''}
              onClick={e => e.stopPropagation()}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
              onBlur={e => salvarCarrosPrevistos(op, e.target.value)} />
          </div>
        )}
        {/* Sub-etapa — colunas abertas: os mesmos três valores, numa lista (as três pílulas não cabiam na largura do cartão) */}
        {col && !col.terminal && (
          <div className="acn-crm-campo-linha" onClick={e => e.stopPropagation()}>
            <label htmlFor={`sub-${op.id}`}>Sub-etapa</label>
            <select id={`sub-${op.id}`} className="acn-input acn-crm-sub" data-acn-nao-suja="" value={op.sub_status || 'andamento'} onChange={e => atualizarSubStatus(op.id, e.target.value)}>
              {(['andamento','suspenso','aguardando'] as const).map(s => <option key={s} value={s}>{SUB_STATUS_LABEL[s]}</option>)}
            </select>
          </div>
        )}
        {/* Previsão de entrega de compra */}
        {(comprado || pendente) && <div className="acn-adp-pe">{(() => {
          if (comprado) {
            // E4: compra com mais de um fornecedor mostra o intervalo (a próxima e a última entrega que falta) e, na dica, a data de cada um; vermelho se algum está atrasado
            const ch = chegadaDoPedido(comprado, entregasCompras.linhas, hojeISO());
            const porFornecedor = ch.varias && !entregasCompras.erro;
            const rotuloData = porFornecedor
              ? (!ch.abertas.length ? 'tudo recebido' : ch.proxima && ch.distante && ch.proxima !== ch.distante ? `${dataCurta(ch.proxima)} a ${dataCurta(ch.distante)}` : dataCurta(ch.distante || ch.proxima))
              : (comprado.data_prevista_recebimento ? new Date(comprado.data_prevista_recebimento.slice(0,10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—');
            return (
              <Botao pequeno variante={porFornecedor && ch.atrasadas.length ? 'perigo-sec' : 'secundario'} icone={mdiPackageVariantClosed}
                title={porFornecedor ? frasePorFornecedor(ch.entregas, hojeISO()) : ch.varias && entregasCompras.erro ? `Não foi possível ler a data de cada fornecedor (${entregasCompras.erro}); a data mostrada é a mais distante.` : undefined}
                onClick={e => { e.stopPropagation(); abrirVinculo({ tipo:'compra', id: comprado.id, descricao: comprado.numero_pedido! }); }}>
                Entrega prev.: {rotuloData}
              </Botao>
            );
          }
          return (
            <Botao pequeno variante="secundario" icone={mdiPackageVariantClosed}
              onClick={e => { e.stopPropagation(); abrirVinculo({ tipo:'compra', id: pendente!.id, descricao: pendente!.numero_pedido! }); }}>
              Compra em andamento
            </Botao>
          );
        })()}</div>}
      </CartaoDoQuadroVn>
    );
  };
  // ─────────────────────────────────────────────────────────────────────────
  // KANBAN — 5 super-colunas
  // ─────────────────────────────────────────────────────────────────────────
  const SUB_STATUS_LABEL: Record<string,string> = {
    andamento: 'Técnica',
    suspenso:  'Documental',
    aguardando:'Orçamentária',
  };
  // 12e102 (7.x): clicar na sub-etapa que já está marcada gravava e relia o quadro INTEIRO à toa; clique repetido gravava duas vezes; e "ok, 0 linhas" (o card
  // que a pessoa deixou de poder alterar) passava por sucesso e o quadro voltava ao que era, sem aviso
  const atualizarSubStatus = async (opId: string, novoStatus: string) => {
    const atual = ops.find(o => o.id === opId);
    if (atual && (atual.sub_status || 'andamento') === novoStatus) return;
    await umaVez('sub-status-' + opId, async () => {
      const { data, error } = await supabase.from('crm_oportunidades').update({ sub_status: novoStatus }).eq('id', opId).select('id');
      if (error) { mostrarAviso(`Não foi possível trocar a sub-etapa\n${explicarErroDoBanco(error)}`, 'erro'); return; }   // 7.62: o erro era ignorado
      if (!data?.length) { mostrarAviso('Não foi possível trocar a sub-etapa\nO card não foi alterado: ele pode ter sido removido ou você não pode mais alterá-lo.', 'erro'); await load(); return; }
      await load();
    })();
  };
  // Uma coluna por estágio real (ordenado por `ordem`) — cada estágio já é
  // granular o suficiente, não precisa mais do agrupamento em super-colunas.
  const SUPER_COLS = [...estagiosFunil]
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
    .map(est => ({
      id:       est.id,
      label:    est.nome,
      tipo:     est.tipo,
      bg:       est.cor || '#1e3a5f',
      dropBg:   (est.cor || '#94a3b8') + '20',
      terminal: !!est.is_final,
      match:    (o: CardCrm) => o.estagio_id === est.id,
      estDrop:  () => est.id,
    }));
  // O quadro ocupa a altura que sobra e cada coluna rola por dentro (visual novo, etapa 15); no celular, uma etapa por vez e a página rola.
  const renderKanban = () => {
    if (celular) {
      const etapas = SUPER_COLS.map(c => ({ id: c.id, titulo: c.label, cor: c.bg, total: opsDoQuadro.filter(c.match).length }));
      const ativa = etapas.find(e => e.id === etapaCel) ? etapaCel : etapaInicial(etapas);
      const col = SUPER_COLS.find(c => c.id === ativa);
      return (
        <div className="acn-adp-celular">
          <SeletorEtapas etapas={etapas} ativa={ativa} onChange={setEtapaCel} />
          <QuadroVn rotulo="Oportunidades por etapa" className="acn-crm-rolax">{col && renderColunaKanban(col)}</QuadroVn>
        </div>
      );
    }
    return <QuadroVn rotulo="Oportunidades por etapa" className="acn-crm-rolax">{SUPER_COLS.map(renderColunaKanban)}</QuadroVn>;
  };
  const renderColunaKanban = (col: (typeof SUPER_COLS)[number]) => {
        const cards = opsDoQuadro.filter(col.match);
        const estId = col.estDrop();
        const adicionar = () => { setFormNova({ ...VAZIO_OP, funil, estagio_id: estId }); setModalOp({}); };
        const comFormacao = cards.filter(o => (markupPorOp[o.id]?.total || 0) > 0);
        const total = comFormacao.reduce((s, o) => s + (markupPorOp[o.id]?.total || 0), 0);
        const temApoio = total > 0 || col.tipo === 'ganho' || !col.terminal;

        return (
          <ColunaVn key={col.id} data-coluna={col.label} className="acn-crm-col" style={{ ['--acn-crm-cor' as string]: col.bg }} titulo={col.label} contagem={cards.length} alvo={dragOver === col.id && !!dragging}
            // soltar vindo de FORA da coluna muda de etapa; em cima de um cartão da mesma coluna, a ordem
            onDragOver={e => { e.preventDefault(); if (dragOver !== col.id) setDragOver(col.id); }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null); }}
            onDrop={() => { setDragOver(null); estId && handleDrop(estId); }}
            extra={<>
              {!col.terminal && estId && (
                <Botao pequeno variante="discreto" className="acn-crm-cab-mais" icone={mdiPlus} onClick={adicionar}
                  title="Adicionar nesta etapa" aria-label={`Adicionar em ${col.label}`} />
              )}
              {temApoio && <span className="acn-crm-col-apoio">
                {total > 0 && (
                  <strong className="acn-num" title={`Preços formados somados: ${fmtMoeda(total)} (${comFormacao.length} de ${cards.length} cards com formação de preços que você vê)`}>
                    {fmtCompacto(total)}
                  </strong>
                )}
                {col.tipo === 'ganho' && <span>ACN {cards.filter(o=>o.empresa_vencedora==='ACN').length} · DTC {cards.filter(o=>o.empresa_vencedora==='DETECH').length}</span>}
                {!col.terminal && (
                  <span className="acn-num" title="Quantos em cada sub-etapa: Técnica · Documental · Orçamentária">
                    Téc. {cards.filter(o=>(o.sub_status||'andamento')==='andamento').length} · Doc. {cards.filter(o=>o.sub_status==='suspenso').length} · Orç. {cards.filter(o=>o.sub_status==='aguardando').length}
                  </span>
                )}
              </span>}
            </>}
            pe={!col.terminal && estId ? <Botao variante="discreto" pequeno className="acn-kadd" onClick={adicionar}>+ Adicionar</Botao> : undefined}>
              {!cards.length && <p className="acn-adp-vazio">{erroCarga && !ops.length ? 'Não lida' : 'Nenhum card'}</p>}
              {cards.map(op => (
                <div key={op.id} className="acn-crm-lugar"
                  onDragEnter={e => { e.preventDefault(); if (dragging && dragging !== op.id) setDragOverItem(op.id); }}
                  onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
                  onDragLeave={e => { const rel = e.nativeEvent.relatedTarget as Node; if (!e.currentTarget.contains(rel)) setDragOverItem(p => p === op.id ? null : p); }}
                  onDrop={e => {
                    e.stopPropagation(); // impede a coluna de também processar
                    const draggingOp = ops.find(o => o.id === dragging);
                    if (draggingOp && col.match(draggingOp)) {
                      handleReorderWithTarget(col.match, op.id); // mesma etapa → nova ordem
                    } else {
                      setDragOverItem(null);
                      estId && handleDrop(estId); // outra etapa
                    }
                  }}
                >
                  {renderCard(op, col)}

                  {/* Celular/tablet: mudar de etapa sem arrastar */}
                  {toque && (
                    <select value="" className="acn-input acn-crm-mover" aria-label="Mover para outra etapa" data-acn-nao-suja="" onChange={e => { const destino = e.target.value; if (destino) handleDrop(destino, op.id); }}>
                      <option value="">Mover para…</option>
                      {SUPER_COLS.filter(c => c.id !== col.id).map(c => (
                        <option key={c.id} value={c.estDrop()}>{c.label}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
          </ColunaVn>
        );
  };

  return renderKanban();
}
