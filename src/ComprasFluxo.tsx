// ─────────────────────────────────────────────────────────────────────────────
// FLUXO DE COMPRAS — etapas, reprocesso, descarte, edição da solicitação,
// anexos, histórico e alertas do setor.
//
// Etapas: Pendente → Em Andamento → (Aguardando Aprovação) → Aprovado → Comprado
//         → Recebido, e Descartada (fora do fluxo, pode ser reativada).
//
// • Avançar (arrastando no kanban ou pelos botões) abre a janela que pede o
//   que a etapa exige: comprador, cotação vencedora/aprovação (Mesa de
//   Cotações), prazo de entrega ou o recebimento.
// • Voltar uma etapa é um REPROCESSO: pede o motivo e o que será refeito, conta
//   em `reprocessos` e não apaga nada (cotações, aprovações e valores ficam no
//   histórico).
// • Tudo vai para pcp_pedidos_compra_historico. Qualquer registro lá (e qualquer
//   alteração na requisição, cotação ou anexo) zera o relógio dos alertas
//   (coluna ultima_movimentacao_em, mantida por trigger no banco).
// • Alertas (horas úteis, Seg–Sex 8h–17h45):
//     Pendente / Em Andamento parados 48h → Compras justifica (obrigatório);
//     Aprovado parado 24h → comprador justifica por que não comprou;
//     Comprado com prazo de entrega vencido e sem recebimento → Compras e
//     Almoxarifado dão a posição (e recebem uma menção).
// ─────────────────────────────────────────────────────────────────────────────
import { ETAPAS_COMPRA, DESCARTADA } from './ComprasEtapas';
import './visual-novo-compras.css';
import { CamposDoPagamento } from './CartoesPecas';   // 16/12/2026: cartões (C1)
import { ehMercadoLivre } from './MercadoLivreRegras';
import { formVazio, erroDoPagamento, type FormDoPagamento, type Cartao } from './CartoesRegras';
import { lerCartoes } from './CartoesDados';
import type { PagamentoNaCompra } from './CartoesDados';
import { nomeDoPedido } from './NomeDoPedido';
import type { Livre, ItemDoPedido, AprovadorDeCompra, AtualizacaoDoPedido } from './ComprasTipos';
import type { ItemDemanda } from './DemandaItens';
import type { DataDeFornecedor } from './ComprasEntregas';
import type { Familia } from './Interface';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { listaDeItensMudou, fraseDaListaTravada } from './CotacaoNaLista';
import { confirmarRemocao } from './Feedback';
import { bancoCompras as supabase } from './banco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { horasUteis } from './utils/horasUteis';
import { VinculoPicker, TIPO_LABEL } from './VinculoPicker';
import { Botao, Selo, Faixa, hojeISO } from './Interface';
import Icone from './Icone';
import { ParteVn, SeloVn } from './VisualNovo';
import { JanelaVn } from './VisualNovoJanela';
import { podeDescartarJanela } from './JanelaFecharFora';
import { GavetaVn } from './VisualNovoPaineis';
import { TextosSemCaixa, useRascunhos, type Rascunho } from './TextosPorGravar';
import { confirmar } from './Feedback';
import { ItensDemandaEditor, ItensDemandaView, itemVazio, itensPreenchidos, enderecoDoLink } from './DemandaItens';
import Linkify from './Linkify';
import { CentroCustoSelect, fetchCentrosCusto } from './CentroCustoShared';
import { AvisoSaldoCentro } from './CentroCustoUso';
import { FormacoesDoPedidoDeCompra } from './FormacaoOrdensCompra';
import { lerPagamentoDoPedido, oQueFazerComOPagamento, voltarPagamentoParaAguardar } from './PagamentoDaCompra';
import { entregasPlanejadas, erroDasDatas, reabrirEntregasDoPedido, fornecedoresJaRecebidos, entregasDoPedido, abertasDoPedido, lerEntregas, marcarAvisoDaEntrega, registrarPosicaoDaEntrega } from './ComprasEntregas';
import { mdiPaperclip, mdiTrashCanOutline, mdiUpload, mdiClose, mdiBellOutline, mdiCartOutline, mdiOpenInNew } from '@mdi/js';
import type { UsuarioLogado } from './UsuarioLogado';
import type { PedidoCompra } from './PedidoCompraTipo';
import { codigoDaEmpresa, empresaSugerida, erroDaEmpresaObrigatoria } from './Empresas';
import type { CodigoDeEmpresa } from './Empresas';
import { EscolhaDeEmpresa, SeloDaEmpresa } from './EscolhaDeEmpresa';
import { prioridadeDoPedido, observacoesSemPrioridade, ehPedidoDeFaltaDeOp } from './PedidoDaFaltaDaOp';
import { DEVOLVIDA, ETAPAS_ANTES_DA_COMPRA, itensDoPedido, solicitanteAindaCancela, devolverAoSolicitante, corrigirEDevolverAoCompras, cancelarItemDoPedido, frasePosCancelamentoDeItem } from './ComprasDevolucao';

// A última etapa se chama RECEBIDO (era "Concluído" até 22/09/2026): o que
// encerra a compra é o material chegar, e o nome antigo confundia com a
// conclusão da aprovação. O valor gravado no banco também é "Recebido" — os
// 15 pedidos antigos foram migrados, para não existirem dois nomes.
export { ETAPAS_COMPRA, DESCARTADA };
export const COR_ETAPA_COMPRA: Record<string, string> = {
  'Pendente': '#f59e0b', 'Em Andamento': '#3b82f6', 'Aguardando Aprovação': '#ea580c', 'Aprovado': '#0ea5e9',
  'Comprado': '#7c3aed', 'Recebido': '#22c55e', 'Descartada': '#64748b', 'Devolvida': '#b45309',
};

// Etapa para onde se volta num reprocesso
export const ETAPA_ANTERIOR: Record<string, string> = {
  'Em Andamento': 'Pendente',
  'Aguardando Aprovação': 'Em Andamento',
  'Aprovado': 'Em Andamento',
  'Comprado': 'Aprovado',
  'Recebido': 'Comprado',
};
// Próxima etapa ao avançar. De "Em Andamento" o caminho é a etapa de aprovação:
// é lá que a cotação vencedora é escolhida e aprovada (ajuste de 22/09/2026 —
// antes a vencedora tinha de ser escolhida ANTES, o que invertia o processo).
export const PROXIMA_ETAPA: Record<string, string> = {
  'Pendente': 'Em Andamento',
  'Em Andamento': 'Aguardando Aprovação',
  'Aguardando Aprovação': 'Aprovado',
  'Aprovado': 'Comprado',
  'Comprado': 'Recebido',
};

export const podeGerirCompras = (u: Livre | null | undefined) =>
  ['Admin', 'Compras'].includes(u?.perfil) || String(u?.perfil || '').startsWith('Gerente');
export const ehSolicitante = (p: Livre | null | undefined, u: Livre | null | undefined) =>
  !!p?.criado_por && !!u?.email && String(p.criado_por).toLowerCase() === String(u.email).toLowerCase();
// quem solicitou edita até a compra ser efetivada; Compras/Gerentes/Admin sempre
export const podeEditarSolicitacao = (p: Livre | null | undefined, u: Livre | null | undefined) =>
  podeGerirCompras(u) || (ehSolicitante(p, u) && [...ETAPAS_ANTES_DA_COMPRA, DEVOLVIDA].includes(p?.status_compra));

const fmtDT = (v: unknown) => v ? new Date(v as string).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
const fmtData = (v: unknown) => v ? new Date(String(v).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
const horasTexto = (h: number) => h < 1 ? 'menos de 1 h' : h < 10 ? `${h.toFixed(1).replace('.', ',')} h` : `${Math.round(h)} h`;

// ── Histórico e avisos ───────────────────────────────────────────────────────
// Devolve false se o registro não foi gravado (Etapa 7.58, 06/10/2026: quem precisa do registro — a justificativa obrigatória — não sabia).
export async function registrarHistorico(pedidoId: string, reg: Livre, user: UsuarioLogado): Promise<boolean> {
  const { error } = await supabase.from('pcp_pedidos_compra_historico').insert([{
    pedido_id: pedidoId, tipo: reg.tipo, status_de: reg.de || null, status_para: reg.para || null,
    motivo: reg.motivo || null, dados: reg.dados || null,
    usuario_email: user?.email || null, usuario_nome: user?.nome || null,
  }]);
  if (error) console.warn('Falha ao registrar histórico da compra:', error.message);
  return !error;
}

// Etapa 7.58: um clique duplo em salvar/confirmar/descartar gravava duas vezes (dois históricos, dois avisos). Uma ação por vez em cada janela.
function useUmaVez() {
  const em = useRef(false);
  return <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => async (...args: A) => {
    if (em.current) return;
    em.current = true;
    try { return await fn(...args); } finally { em.current = false; }
  };
}

type AlvoDaMencao = { contexto: string; aba: string };
const ALVO_COMPRAS: AlvoDaMencao = { contexto: 'compra_aprovacao', aba: 'compras' };
async function inserirMencao(dest: { id: string | null; nome: string }, pedido: PedidoCompra, texto: string, user: UsuarioLogado, campo: string, alvo: AlvoDaMencao = ALVO_COMPRAS) {
  await supabase.from('mencoes').insert({
    mencionado_id: String(dest.id), mencionado_nome: dest.nome,
    mencionante_id: String(user?.id || ''), mencionante_nome: user?.nome || 'Sistema',
    contexto: alvo.contexto, contexto_id: String(pedido.id),
    contexto_descricao: `Pedido ${pedido.numero_pedido || ''}`,
    campo, texto_trecho: texto, aba_destino: alvo.aba, lida: false, criado_em: new Date().toISOString(),
  });
}

export async function mencionarSolicitante(pedido: PedidoCompra, texto: string, user: UsuarioLogado, campo = 'fluxo_compra', alvo: AlvoDaMencao = ALVO_COMPRAS) {
  try {
    if (!pedido?.criado_por) return;
    const { data: criador } = await supabase.from('auth_usuarios').select('id, nome').ilike('email', pedido.criado_por).maybeSingle();
    if (!criador || String(criador.id) === String(user?.id)) return;
    await inserirMencao(criador, pedido, texto, user, campo, alvo);
  } catch (e) { console.warn('Falha ao avisar quem solicitou:', e); }
}

/**
 * Quem aprova compra — pessoa, não perfil.
 *
 * Regra definida com o usuário em 24/09/2026: aprovar é de quatro pessoas e
 * mais ninguém, por qualquer caminho (alçada por valor ou departamento).
 * Antes valia o PERFIL, e isso errava nas duas pontas: liberava o perfil
 * 'Admin' para quem não deve aprovar e barrava a Bruna, que é 'Gerente
 * administrativo'. Quem liga e desliga é o Admin, no cadastro do usuário.
 */
export const podeAprovarCompra = (u: Livre | null | undefined) => u?.pode_aprovar_compra === true;

/** Os aprovadores ativos, para avisar todos e para dizer na tela quem falta. */
export async function carregarAprovadoresCompra() {
  return (await lerAprovadoresCompra()).data;
}

/** Igual a `carregarAprovadoresCompra`, mas diz se a leitura falhou — vazio por erro não é "ninguém aprova" (Etapa 7.57, 06/10/2026). */
export async function lerAprovadoresCompra(): Promise<{ data: AprovadorDeCompra[]; error: string | null }> {
  const { data, error } = await supabase.from('auth_usuarios')
    .select('id,nome,email').eq('ativo', true).eq('pode_aprovar_compra', true).order('nome');
  return { data: data || [], error: error ? error.message : null };
}

export async function mencionarPerfis(perfis: string[], pedido: PedidoCompra, texto: string, user: UsuarioLogado, campo: string) {
  try {
    const { data } = await supabase.from('auth_usuarios').select('id, nome').in('perfil', perfis).eq('ativo', true);
    for (const u of data || []) await inserirMencao(u, pedido, texto, user, campo);
  } catch (e) { console.warn('Falha ao avisar setores:', e); }
}

// ── Janela padrão ────────────────────────────────────────────────────────────
// 25/12/2026 (etapa 10 do visual novo): a janela é a JanelaVn. `acn-flx-overlay` fica: é a altura (z-index) que a põe por cima da Mesa e do Resumo.
function Janela({ titulo, subtitulo, children, onClose, tamanho = 'media', rodape, gravando }: { /** gravando: nem o X fecha, para a pessoa não achar que desistiu */ gravando: boolean; titulo: string; subtitulo?: React.ReactNode; children?: React.ReactNode; onClose?: () => void; tamanho?: 'grande' | 'media' | 'pequena'; rodape: React.ReactNode }) {
  const corpo = useRef<HTMLDivElement>(null);
  return (
    <JanelaVn titulo={titulo} nome={titulo} sub={subtitulo} onFechar={onClose && (async () => { if (!gravando && await podeDescartarJanela(corpo.current)) onClose(); })} tamanho={tamanho} classeFundo="acn-flx-overlay" className="acn-flx-vn" rodape={rodape}>
      <div ref={corpo} className="acn-flx-corpo">{children}</div>
    </JanelaVn>
  );
}

const Rotulo = ({ children }: { children?: React.ReactNode }) => <label className="acn-label acn-flx-rotulo">{children}</label>;
const Texto = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className="acn-input acn-flx-texto" rows={3} {...props} />;

function ResumoPedido({ p }: { p: PedidoCompra }) {
  return (
    <div className="acn-flx-resumo">
      <div className="acn-flx-resumo-topo">
        <strong className="acn-mono">{p.numero_pedido}</strong>
        <Selo familia="neutro">{p.status_compra}</Selo>
        {p.reprocessos > 0 && <Selo familia="atencao" ponto={false}>Reprocesso nº {p.reprocessos}</Selo>}
        <SeloDaEmpresa empresa={p.empresa} prefixo="Quem compra:" />
      </div>
      <div className="acn-flx-resumo-desc">{nomeDoPedido(p)}</div>
      <div className="acn-fraco">Qtd {p.quantidade || 1}{p.criado_por_nome ? ` · solicitado por ${p.criado_por_nome}` : ''}</div>
    </div>
  );
}

// ── Coleta (pedido do usuário em 20/10/2026) ─────────────────────────────────
// Ao efetivar a compra o Compras escolhe como a mercadoria chega: o fornecedor ENVIA (como sempre) ou o Compras COLETA (fornecedores da região em que vale mais a pena buscar; o setor separa um
// dia para buscar tudo). A data combinada fica em data_prevista_recebimento nos dois casos (na coleta é o dia da coleta), então alertas, card da OP e relatórios continuam funcionando.
// Coleta marcada e ainda não feita = "aguardando coleta": só depois de registrada a coleta (coletado_em) a compra entra no recebimento da Logística, que confere a quantidade e credita o estoque.
export const ehColeta = (p: Livre | null | undefined) => p?.forma_recebimento === 'coleta';
export const aguardandoColeta = (p: Livre | null | undefined) => ehColeta(p) && !p?.coletado_em && p?.status_compra === 'Comprado';

// ── O que foi pedido, por inteiro, para o comprador ───────────────────────────
// Pedido do usuário em 20/10/2026: tudo que a pessoa preenche na solicitação tem de aparecer para o comprador (o fornecedor sugerido, por exemplo, não aparecia onde ele trabalha).
const diaDoPedido = (d: unknown) => (d ? new Date(String(d).length <= 10 ? d + 'T12:00:00' : d as string).toLocaleDateString('pt-BR') : '');
export function QuadroDaSolicitacao({ p, canVerValor = false, currentUser, mostrarSolicitante = true, podeEditarAnexos = false }: { p: PedidoCompra; canVerValor?: boolean; currentUser: UsuarioLogado; mostrarSolicitante?: boolean; podeEditarAnexos?: boolean }) {
  const itens = Array.isArray(p?.itens) ? p.itens.filter((i: Livre) => String(i?.nome || '').trim()) : [];
  const obsCompra = String(p?.observacoes_compra || '');
  // 15/12/2026 (Almoxarifado, 2.3): a prioridade "OP parada" é a quarta (o pedido da falta de uma OP); as regras moram em PedidoDaFaltaDaOp.ts, que a tela do solicitante também usa
  const prioridade = prioridadeDoPedido(obsCompra);
  const observacoes = observacoesSemPrioridade(obsCompra);
  // a descrição guarda o título, o motivo e as linhas dos itens; as linhas dos itens já aparecem na lista abaixo
  const geradas = new Set(itens.map((i: Livre) => `${i.quantidade || 1}× ${i.nome}${i.descricao ? ` (${i.descricao})` : ''}`));
  const texto = String(p?.descricao_material || '').split('\n').filter(l => !geradas.has(l)).join('\n').trim();
  // depois da cotação escolhida, p.fornecedor passa a ser o vencedor; antes, é o que a pessoa sugeriu (solicitações antigas, com um fornecedor só para a lista toda)
  const sugerido = ['Pendente', 'Em Andamento'].includes(p?.status_compra!) ? String(p?.fornecedor || '').trim() : '';
  const Linha = ({ k, v }: { k: string; v?: React.ReactNode }) => (v ? <div className="acn-ficha-linha acn-cmp-ficha"><span>{k}</span><span>{v}</span></div> : null);
  return (
    <div className="acn-quadro" data-solicitacao>
      <div className="acn-quadro-titulo">O que foi pedido</div>
      {texto && <div className="acn-prod-texto">{texto}</div>}
      {itens.length > 0 && <ItensDemandaView itens={itens} mostrarValor={canVerValor} />}
      <div>
        <Linha k="Prioridade" v={prioridade} />
        <Linha k="Prazo desejado" v={diaDoPedido(p?.prazo_entrega)} />
        <Linha k="Centro de custo" v={p?.centro_custo} />
        <Linha k="Vínculo" v={p?.vinculo_tipo ? `${TIPO_LABEL[p.vinculo_tipo] || p.vinculo_tipo}: ${p.vinculo_descricao || ''}` : ''} />
        {/* 26/10/2026: a formação de preço que foi ligada à OC deste pedido (a ligação é feita na tela de Formação de Preços) */}
        {p?.numero_oc && <FormacoesDoPedidoDeCompra pedidoId={p.id} />}
        <Linha k="Comprador indicado" v={p?.comprador_nome} />
        {mostrarSolicitante && <Linha k="Solicitado por" v={[p?.criado_por_nome || p?.criado_por, p?.criado_por_setor].filter(Boolean).join(' · ')} />}
        <Linha k="Fornecedor sugerido" v={sugerido} />
        <Linha k="Link" v={p?.link_url ? (enderecoDoLink(p.link_url) ? <a href={enderecoDoLink(p.link_url)!} target="_blank" rel="noreferrer">{p.link_url}</a> : p.link_url) : ''} />
      </div>
      {observacoes && <div><div className="acn-quadro-titulo">Observações</div><div className="acn-prod-texto"><Linkify text={observacoes} /></div></div>}
      <div><div className="acn-quadro-titulo">Anexos</div><AnexosCompra pedido={p} currentUser={currentUser} podeEditar={podeEditarAnexos} /></div>
    </div>
  );
}

// ── Voltar uma etapa (reprocesso) ────────────────────────────────────────────
export function ModalVoltarEtapa({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const destino = ETAPA_ANTERIOR[pedido.status_compra!];
  const [motivo, setMotivo] = useState('');
  const [refazer, setRefazer] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();

  const salvar = umaVez(async () => {
    if (!motivo.trim()) { alert('Informe por que a requisição está voltando.'); return; }
    if (!refazer.trim()) { alert('Informe o que precisa ser refeito.'); return; }
    setSalvando(true);
    const de = pedido.status_compra;
    // 17/11/2026 (entrega por fornecedor, E2): voltar a compra de um pedido em que um fornecedor JÁ foi recebido desfaria o que já entrou no estoque e na Logística
    if (de === 'Comprado') {
      const j = await fornecedoresJaRecebidos(pedido.id);
      if (j.erro) { setSalvando(false); alert('Não foi possível conferir se algum fornecedor já foi recebido (' + j.erro + '). Nada foi alterado.'); return; }
      if (j.recebidos.length) { setSalvando(false); alert('Não dá para voltar esta compra: ' + j.recebidos.join(', ') + ' já foi recebido (o material entrou).\n\nReceba os demais fornecedores; se algo estiver errado, trate pelo Compras sem voltar a etapa.'); return; }
    }
    // 10/12/2026 (PC-00274 recebido por engano; PagamentoDaCompra.ts): o pedido recebido que volta a "Comprado" devolve o pagamento ao fornecedor
    // a "aguardando recebimento" no Financeiro (antes ficava liberado, e o Financeiro podia pagar o que voltou a esperar o material).
    // Lido ANTES de mudar a etapa: leitura recusada não muda nada, e o pagamento já pago pede confirmação (ele fica como está).
    let fazerComOPagamento: 'voltar' | 'ja_pago' | 'nada' = 'nada';
    if (destino === 'Comprado' && de === 'Recebido') {
      const lido = await lerPagamentoDoPedido(pedido.id);
      if (lido.erro) { setSalvando(false); alert('Não foi possível conferir o pagamento desta compra no Financeiro (' + lido.erro + '). Nada foi alterado.'); return; }
      fazerComOPagamento = oQueFazerComOPagamento(lido.pagamento);
      if (fazerComOPagamento === 'ja_pago' && !await confirmar('O Financeiro já marcou esta compra como PAGA. Voltar para "Comprado" mesmo assim?\n\nO pagamento continua como pago: avise o Financeiro.')) { setSalvando(false); return; }
    }
    const dados: Livre = {
      vencedora_id: pedido.vencedora_id, fornecedor: pedido.fornecedor, valor_compra: pedido.valor_compra,
      numero_oc: pedido.numero_oc, data_prevista_recebimento: pedido.data_prevista_recebimento,
      numero_nf: pedido.numero_nf, data_recebimento_real: pedido.data_recebimento_real,
    };
    const upd: AtualizacaoDoPedido = { status_compra: destino, reprocessos: (Number(pedido.reprocessos) || 0) + 1 };
    let idsCanceladas: string[] = [];
    if (destino === 'Em Andamento' && ['Aguardando Aprovação', 'Aprovado'].includes(de!)) {
      // a escolha da vencedora e as aprovações em aberto são refeitas; as cotações continuam lá
      upd.vencedora_id = null; upd.justificativa_vencedora = null; upd.valor_compra = null;
      // 7.58: o cancelamento das aprovações pendentes ignorava o erro e rodava ANTES de o pedido voltar; se o pedido não voltasse,
      // ficava "Aguardando Aprovação" sem nenhuma aprovação pendente. Agora confere e, se o pedido não voltar, as aprovações voltam a "pendente".
      const { data: canceladas, error: erroCanc } = await supabase.from('pcp_aprovacoes').update({ status: 'cancelado', resposta: `Reprocesso: ${motivo.trim()}` })
        .eq('pedido_id', pedido.id).eq('status', 'pendente').select('id');
      if (erroCanc) { setSalvando(false); alert('Não foi possível cancelar as aprovações pendentes: ' + erroCanc.message + '\n\nNada foi alterado.'); return; }
      idsCanceladas = (canceladas || []).map((a) => a.id);
    }
    if (destino === 'Comprado' && de === 'Recebido') upd.data_conclusao = null;
    const { error } = await supabase.from('pcp_pedidos_compra').update(upd).eq('id', pedido.id);
    if (error) {
      let restaurou = true;
      if (idsCanceladas.length) { const { error: erroRest } = await supabase.from('pcp_aprovacoes').update({ status: 'pendente', resposta: null }).in('id', idsCanceladas); restaurou = !erroRest; }
      setSalvando(false);
      alert('Não foi possível voltar a etapa: ' + error.message + (idsCanceladas.length ? (restaurou ? '\n\nAs aprovações pendentes foram mantidas.' : '\n\nATENÇÃO: as aprovações pendentes foram canceladas e não foi possível desfazer. Confira a mesa de cotações.') : ''));
      return;
    }
    // 17/11/2026 (entrega por fornecedor): o pedido recebido que volta a "Comprado" tem as entregas de cada fornecedor reabertas
    if (destino === 'Comprado' && de === 'Recebido') {
      const reaberta = await reabrirEntregasDoPedido(pedido.id);
      if (reaberta.erro) alert('O pedido voltou para "Comprado", mas a entrega de cada fornecedor NÃO foi reaberta (' + reaberta.erro + '). Avise quem cuida do sistema.');
    }
    let situacaoDoPagamento: string | undefined;
    if (fazerComOPagamento === 'voltar') {
      const v = await voltarPagamentoParaAguardar(pedido.id);
      if (v.erro || !v.voltou) {
        situacaoDoPagamento = 'nao_voltou';
        alert('Falha: o pedido voltou para "Comprado", mas o pagamento NÃO voltou a "aguardando recebimento" no Financeiro (' + (v.erro || 'o pagamento mudou enquanto isso') + '). Avise o Financeiro para não pagar esta compra.');
      } else situacaoDoPagamento = 'voltou_a_aguardar';
    } else if (fazerComOPagamento === 'ja_pago') situacaoDoPagamento = 'ja_pago';
    await registrarHistorico(pedido.id, { tipo: 'retorno', de, para: destino, motivo: motivo.trim(), dados: { ...dados, refazer: refazer.trim(), reprocesso: upd.reprocessos, pagamento: situacaoDoPagamento } }, currentUser);
    await mencionarSolicitante(pedido, `A requisição ${pedido.numero_pedido} voltou de "${de}" para "${destino}" (reprocesso nº ${upd.reprocessos}). Motivo: ${motivo.trim()}. Será refeito: ${refazer.trim()}`, currentUser, 'reprocesso');
    setSalvando(false);
    onFeito?.();
  });

  return (
    <Janela titulo={`Voltar para "${destino}"`} subtitulo="Isto conta como reprocesso. Nada é apagado: cotações, aprovações e valores ficam no histórico." onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : `Voltar para ${destino}`}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      {pedido.status_compra === 'Recebido' && <Faixa tom="atencao">A entrega volta para a fila de recebimento da Logística e o pagamento ao fornecedor volta a "aguardando recebimento" no Financeiro.</Faixa>}
      <Rotulo>Por que está voltando? *</Rotulo>
      <Texto value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ex.: fornecedor não tem mais o item no preço cotado" autoFocus />
      <div className="acn-flx-esp" />
      <Rotulo>O que precisa ser refeito? *</Rotulo>
      <Texto value={refazer} onChange={e => setRefazer(e.target.value)} placeholder="Ex.: cotar novamente com 2 fornecedores e reenviar para aprovação" />
    </Janela>
  );
}

// ── Descartar / reativar ─────────────────────────────────────────────────────
export function ModalDescartar({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  // 02/12/2026: para quem solicitou (e não é do Compras) isto é "Cancelar solicitação", e só até "Aprovado": depois de comprado a correção é feita pelo Compras
  const gestor = podeGerirCompras(currentUser);
  const salvar = umaVez(async () => {
    if (!motivo.trim()) { alert(gestor ? 'Informe o motivo do descarte.' : 'Informe o motivo do cancelamento.'); return; }
    if (!gestor && !solicitanteAindaCancela(pedido)) { alert('Esta solicitação já foi comprada: não dá mais para cancelar por aqui. Fale com o Compras.'); return; }
    setSalvando(true);
    const de = pedido.status_compra;
    // 17/11/2026 (entrega por fornecedor, E2): pedido em que um fornecedor JÁ foi recebido não se descarta: o material entrou
    if (de === 'Comprado') {
      const j = await fornecedoresJaRecebidos(pedido.id);
      if (j.erro) { setSalvando(false); alert('Não foi possível conferir se algum fornecedor já foi recebido (' + j.erro + '). Nada foi alterado.'); return; }
      if (j.recebidos.length) { setSalvando(false); alert('Não dá para descartar este pedido: ' + j.recebidos.join(', ') + ' já foi recebido (o material entrou).\n\nReceba os demais fornecedores; o que sobrar, trate pelo Compras.'); return; }
    }
    // 7.58: mesmo cuidado do "voltar etapa" — o cancelamento das aprovações era ignorado e vinha antes de o pedido ser descartado
    const { data: canceladas, error: erroCanc } = await supabase.from('pcp_aprovacoes').update({ status: 'cancelado', resposta: `Descartada: ${motivo.trim()}` })
      .eq('pedido_id', pedido.id).eq('status', 'pendente').select('id');
    if (erroCanc) { setSalvando(false); alert('Não foi possível cancelar as aprovações pendentes: ' + erroCanc.message + '\n\nNada foi alterado.'); return; }
    const idsCanceladas = (canceladas || []).map((a) => a.id);
    const { error } = await supabase.from('pcp_pedidos_compra').update({
      status_compra: DESCARTADA, status_antes_descarte: de, motivo_descarte: motivo.trim(),
      descartado_por_nome: currentUser?.nome || null, descartado_em: new Date().toISOString(),
    }).eq('id', pedido.id);
    if (error) {
      let restaurou = true;
      if (idsCanceladas.length) { const { error: erroRest } = await supabase.from('pcp_aprovacoes').update({ status: 'pendente', resposta: null }).in('id', idsCanceladas); restaurou = !erroRest; }
      setSalvando(false);
      alert('Não foi possível descartar: ' + error.message + (idsCanceladas.length ? (restaurou ? '\n\nAs aprovações pendentes foram mantidas.' : '\n\nATENÇÃO: as aprovações pendentes foram canceladas e não foi possível desfazer. Confira a mesa de cotações.') : ''));
      return;
    }
    await registrarHistorico(pedido.id, { tipo: 'descarte', de, para: DESCARTADA, motivo: motivo.trim() }, currentUser);
    if (!ehSolicitante(pedido, currentUser)) {
      await mencionarSolicitante(pedido, `A requisição ${pedido.numero_pedido} foi descartada por ${currentUser?.nome || '—'}. Motivo: ${motivo.trim()}`, currentUser, 'descarte');
    } else {
      await mencionarPerfis(['Compras'], pedido, `${currentUser?.nome || 'Quem solicitou'} ${gestor ? 'descartou' : 'cancelou'} a requisição ${pedido.numero_pedido}. Motivo: ${motivo.trim()}`, currentUser, 'descarte');
    }
    setSalvando(false);
    onFeito?.();
  });
  return (
    <Janela titulo={gestor ? 'Descartar requisição de compra' : 'Cancelar solicitação de compra'} subtitulo={gestor ? 'A requisição sai do fluxo mas não é apagada: fica em Descartadas e pode ser reativada.' : 'A solicitação inteira sai do fluxo do Compras (nada é apagado). Para tirar só um item da lista, use "Cancelar um item".'} onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="perigo" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : gestor ? 'Descartar' : 'Cancelar solicitação'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>{gestor ? 'Cancelar' : 'Voltar'}</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      <Rotulo>{gestor ? 'Motivo do descarte *' : 'Motivo do cancelamento *'}</Rotulo>
      <Texto value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ex.: compra não é mais necessária, item conseguido no estoque" autoFocus />
    </Janela>
  );
}

export function ModalReativar({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const destino = pedido.status_antes_descarte && ETAPAS_COMPRA.includes(pedido.status_antes_descarte) && pedido.status_antes_descarte !== 'Recebido'
    ? pedido.status_antes_descarte : 'Pendente';
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const salvar = umaVez(async () => {
    if (!motivo.trim()) { alert('Informe por que está reativando.'); return; }
    setSalvando(true);
    const { error } = await supabase.from('pcp_pedidos_compra').update({ status_compra: destino, motivo_descarte: null }).eq('id', pedido.id);
    if (error) { setSalvando(false); alert('Não foi possível reativar: ' + error.message); return; }
    await registrarHistorico(pedido.id, { tipo: 'reativacao', de: DESCARTADA, para: destino, motivo: motivo.trim(), dados: { motivo_descarte_anterior: pedido.motivo_descarte } }, currentUser);
    setSalvando(false);
    onFeito?.();
  });
  return (
    <Janela titulo={`Reativar requisição (volta para "${destino}")`} onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Reativar'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      {pedido.motivo_descarte && <Faixa tom="info">Descartada{pedido.descartado_por_nome ? ` por ${pedido.descartado_por_nome}` : ''}: {pedido.motivo_descarte}</Faixa>}
      <Rotulo>Por que está reativando? *</Rotulo>
      <Texto value={motivo} onChange={e => setMotivo(e.target.value)} autoFocus />
    </Janela>
  );
}

// ── Devolver ao solicitante, corrigir e cancelar um item (02/12/2026) ───────────
/** O Compras devolve o pedido a quem solicitou, com o motivo: o pedido vira "Devolvida" e sai da fila do Compras. */
export function ModalDevolver({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const desfaz = ['Aguardando Aprovação', 'Aprovado'].includes(String(pedido.status_compra));
  const salvar = umaVez(async () => {
    if (motivo.trim().length < 5) { alert('Diga o motivo da devolução: o que está errado ou falta no pedido (5 letras ou mais).'); return; }
    setSalvando(true);
    const r = await devolverAoSolicitante(pedido.id, motivo.trim());
    if (!r.ok) { setSalvando(false); alert('Não foi possível devolver: ' + r.erro + '\n\nNada foi alterado.'); return; }
    await mencionarSolicitante(pedido, `A requisição ${pedido.numero_pedido} foi devolvida pelo Compras para você corrigir. Motivo: ${motivo.trim()}`, currentUser, 'devolucao', { contexto: 'compra_devolvida', aba: 'minhas_solicitacoes' });
    setSalvando(false);
    onFeito?.();
  });
  return (
    <Janela titulo="Devolver ao solicitante" subtitulo={`O pedido vai para a aba "Devolvidas" de Minhas solicitações de ${pedido.criado_por_nome || 'quem pediu'}, que corrige e devolve ao Compras.`} onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Devolvendo…' : 'Devolver ao solicitante'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      <Rotulo>O que está errado ou falta? *</Rotulo>
      <Texto value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ex.: a quantidade do item 2 está errada; falta o código do fornecedor" autoFocus />
      <div className="acn-ajuda">As cotações já lançadas ficam. {desfaz ? 'A escolha da cotação e as aprovações pendentes são desfeitas (foram feitas sobre os dados que vão ser corrigidos). ' : ''}Quando o solicitante devolver, o pedido volta para {pedido.status_compra === 'Pendente' ? '"Pendente"' : '"Em Andamento"'} com a marca "Corrigido pelo solicitante".</div>
    </Janela>
  );
}

/** O solicitante corrige e devolve ao Compras (o Compras também pode retomar o pedido sem a correção). */
export function ModalCorrigirDevolucao({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const [resumo, setResumo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const doSolicitante = ehSolicitante(pedido, currentUser);
  const destino = pedido.status_antes_devolucao === 'Pendente' ? 'Pendente' : 'Em Andamento';
  const salvar = umaVez(async () => {
    if (resumo.trim().length < 5) { alert(doSolicitante ? 'Diga o que foi corrigido (5 letras ou mais).' : 'Diga por que está retomando o pedido (5 letras ou mais).'); return; }
    setSalvando(true);
    const r = await corrigirEDevolverAoCompras(pedido.id, resumo.trim());
    if (!r.ok) { setSalvando(false); alert('Não foi possível devolver ao Compras: ' + r.erro + '\n\nNada foi alterado.'); return; }
    if (doSolicitante) await mencionarPerfis(['Compras'], pedido, `${currentUser?.nome || 'Quem solicitou'} corrigiu a requisição ${pedido.numero_pedido} e devolveu ao Compras. Corrigido: ${resumo.trim()}`, currentUser, 'correcao');
    else await mencionarSolicitante(pedido, `O Compras retomou a requisição ${pedido.numero_pedido} sem a sua correção. Motivo: ${resumo.trim()}`, currentUser, 'correcao', { contexto: 'compra_devolvida', aba: 'minhas_solicitacoes' });
    setSalvando(false);
    onFeito?.();
  });
  return (
    <Janela titulo={doSolicitante ? 'Devolver ao Compras' : 'Retomar sem correção'} subtitulo={`O pedido volta para "${destino}", com as cotações que já existem.`} onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Devolvendo…' : doSolicitante ? 'Devolver ao Compras' : 'Retomar o pedido'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      {pedido.motivo_devolucao && <Faixa tom="erro">Devolvida pelo Compras: {pedido.motivo_devolucao}</Faixa>}
      <Rotulo>{doSolicitante ? 'O que você corrigiu? *' : 'Por que está retomando sem correção? *'}</Rotulo>
      <Texto value={resumo} onChange={e => setResumo(e.target.value)} placeholder={doSolicitante ? 'Ex.: corrigi a quantidade do item 2 para 10' : 'Ex.: o solicitante confirmou por telefone que está certo'} autoFocus />
      {doSolicitante && <div className="acn-ajuda">Corrija o pedido antes, em "Editar solicitação". O Compras vê o que você alterou no histórico do pedido.</div>}
    </Janela>
  );
}

/** Cancela UM item da lista (antes da compra): o item sai da lista e das cotações; se já havia cotação escolhida, ela é refeita pelo Compras. */
export function ModalCancelarItem({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: (resultado?: Livre) => unknown }) {
  const itens = itensDoPedido(pedido);
  const [indice, setIndice] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const desfaz = ['Aguardando Aprovação', 'Aprovado'].includes(String(pedido.status_compra));
  const salvar = umaVez(async () => {
    if (indice == null) { alert('Escolha o item que será cancelado.'); return; }
    if (motivo.trim().length < 5) { alert('Diga o motivo do cancelamento (5 letras ou mais).'); return; }
    setSalvando(true);
    const r = await cancelarItemDoPedido(pedido.id, indice, motivo.trim());
    if (!r.ok) { setSalvando(false); alert('Não foi possível cancelar o item: ' + r.erro + '\n\nNada foi alterado.'); return; }
    const nome = itens.find(i => i.indice === indice)?.nome || 'item';
    const texto = `${currentUser?.nome || 'Alguém'} cancelou o item "${nome}" da requisição ${pedido.numero_pedido}. Motivo: ${motivo.trim()}`;
    if (ehSolicitante(pedido, currentUser)) { if (pedido.status_compra !== 'Pendente') await mencionarPerfis(['Compras'], pedido, texto, currentUser, 'cancelamento_item'); }
    else await mencionarSolicitante(pedido, texto, currentUser, 'cancelamento_item', { contexto: 'compra_devolvida', aba: 'minhas_solicitacoes' });
    setSalvando(false);
    onFeito?.(r.dados);
  });
  return (
    <Janela titulo="Cancelar um item" subtitulo="O item sai da lista e das cotações. O pedido continua com os outros itens." onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="perigo" onClick={salvar} disabled={salvando}>{salvando ? 'Cancelando…' : 'Cancelar o item'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Voltar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      <Rotulo>Qual item? *</Rotulo>
      <div className="acn-flx-itens">
        {itens.map(i => (
          <label key={i.indice} className="acn-flx-item">
            <input type="radio" name="item-a-cancelar" checked={indice === i.indice} onChange={() => setIndice(i.indice)} />
            <span className="acn-flx-item-nome">{i.nome}{i.descricao ? ` (${i.descricao})` : ''}</span>
            <span className="acn-ajuda acn-flx-item-ped">qtd {i.quantidade}</span>
          </label>
        ))}
      </div>
      {desfaz && <Faixa tom="atencao">Este pedido já tem cotação escolhida. Ao tirar o item, a escolha e a aprovação são desfeitas e o pedido volta para "Em Andamento", para o Compras escolher e aprovar de novo.</Faixa>}
      <Rotulo>Motivo do cancelamento *</Rotulo>
      <Texto value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ex.: o item foi conseguido no estoque" />
    </Janela>
  );
}

// ── Pendente → Em Andamento: quem vai cotar ──────────────────────────────────
export function ModalIniciarCotacao({ pedido, currentUser, onClose, onFeito }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown }) {
  const [compradores, setCompradores] = useState<Livre[]>([]);
  const [comprador, setComprador] = useState(currentUser?.email || '');
  const [obs, setObs] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erroCompradores, setErroCompradores] = useState('');
  const umaVez = useUmaVez();
  useEffect(() => {
    supabase.from('auth_usuarios').select('email, nome, perfil').eq('ativo', true).in('perfil', ['Compras', 'Admin'])
      .order('nome').then(({ data, error }) => {
        if (error) setErroCompradores(error.message);   // 7.58: a lista de compradores vazia por falha parecia "não há comprador"
        const lista: Array<{ email: string; nome: string; perfil?: string | null }> = data || [];
        if (currentUser?.email && !lista.some((u) => u.email === currentUser.email)) lista.unshift({ email: currentUser.email, nome: currentUser.nome });
        setCompradores(lista);
        const doSetor = lista.find((u) => u.perfil === 'Compras');
        if (!['Compras'].includes(currentUser?.perfil) && doSetor) setComprador(doSetor.email);
      });
  }, []);
  const salvar = umaVez(async () => {
    const c = compradores.find(u => u.email === comprador);
    if (!c) { alert('Escolha o comprador responsável.'); return; }
    setSalvando(true);
    const { error } = await supabase.from('pcp_pedidos_compra').update({
      status_compra: 'Em Andamento', comprador_email: c.email, comprador_nome: c.nome, corrigida_em: null,
    }).eq('id', pedido.id);
    if (error) { setSalvando(false); alert('Não foi possível iniciar: ' + error.message); return; }
    await registrarHistorico(pedido.id, { tipo: 'avanco', de: 'Pendente', para: 'Em Andamento', motivo: obs.trim() || null, dados: { comprador: c.nome } }, currentUser);
    setSalvando(false);
    onFeito?.();
  });
  return (
    <Janela titulo="Iniciar cotação" subtitulo="A requisição vai para Em Andamento." onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Iniciar cotação'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      {erroCompradores && <Faixa tom="erro">Não foi possível ler a lista de compradores ({erroCompradores}). Feche e abra a janela de novo.</Faixa>}
      <Rotulo>Comprador responsável *</Rotulo>
      <select className="acn-input" value={comprador} onChange={e => setComprador(e.target.value)}>
        <option value="">Selecione…</option>
        {compradores.map(u => <option key={u.email} value={u.email}>{u.nome}</option>)}
      </select>
      <div className="acn-flx-esp" />
      <Rotulo>Observação (opcional)</Rotulo>
      <Texto value={obs} onChange={e => setObs(e.target.value)} rows={2} />
    </Janela>
  );
}

// ── Aprovado → Comprado: prazo de entrega obrigatório ────────────────────────
// Quantidade comprada: nem tudo se compra por unidade. A requisição pede 9 e o
// fornecedor só vende a caixa com 10 — não é divergência, é o normal. Até
// 25/09/2026 o 10 só aparecia no recebimento, e a Ordem de Compra que vai para
// o fornecedor continuava dizendo 9. Agora o comprador informa aqui o que de
// fato fechou, e é isso que sai na OC e chega pré-preenchido no recebimento.
//
// Por item quando o pedido tem a lista estruturada: um total só seria ambíguo
// numa compra de vários materiais, e a OC lista item a item.
export function ModalConfirmarCompra({ pedido, onClose, onConfirmar, verValores }: { pedido: PedidoCompra; onClose: () => void; verValores: boolean; onConfirmar: (pedido: PedidoCompra, prazo?: string, qtdComprada?: number, itensComprados?: ItemDoPedido[] | null, forma?: 'envio' | 'coleta', datasPorFornecedor?: DataDeFornecedor[], empresa?: CodigoDeEmpresa, pagamentos?: PagamentoNaCompra[]) => unknown }) {
  // 04/12/2026 ("Uma operação, dois CNPJ"): a compra é o ponto em que a pessoa escolhe QUEM COMPRA. Sem padrão calado: o pedido que já diz a empresa vem com ela;
  // o resto vem vazio, com a empresa da OP ligada só como dica, e a compra não fecha sem a escolha.
  const sugerida = empresaSugerida({ opl: pedido.opl });
  const [empresa, setEmpresa] = useState<CodigoDeEmpresa | null>(() => codigoDaEmpresa(pedido.empresa));
  // 17/11/2026 (entrega por fornecedor): uma data para CADA fornecedor vencedor (pedido de um fornecedor só = uma data, como sempre); a primeira data de cada um vem do pedido (compra refeita)
  const planejadas = React.useMemo(() => entregasPlanejadas(pedido), [pedido?.id, pedido?.vencedoras, pedido?.vencedora_id, pedido?.fornecedor]);
  const prazoDoPedido = pedido.data_prevista_recebimento ? String(pedido.data_prevista_recebimento).slice(0, 10) : '';
  const [datas, setDatas] = useState<string[]>(() => planejadas.map(() => prazoDoPedido));
  const varias = planejadas.length > 1;
  // 20/10/2026: o fornecedor envia (como sempre) ou o Compras coleta; a data é o prazo de entrega ou o dia da coleta
  const [forma, setForma] = useState<'envio' | 'coleta'>(pedido.forma_recebimento === 'coleta' ? 'coleta' : 'envio');
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  // 16/12/2026 (cartões, C1): como cada fornecedor será pago. O valor vem da cotação escolhida (quem não vê valores não informa: o banco usa o da cotação).
  const [pags, setPags] = useState<FormDoPagamento[]>(() => planejadas.map(e => {
    const v = (Array.isArray(pedido.vencedoras) ? pedido.vencedoras : []).find(x => String(x?.cotacao_id) === e.cotacao_id)?.valor ?? (planejadas.length === 1 ? pedido.valor_compra : null);
    return { ...formVazio(hojeISO(), v == null ? '' : String(v)), mercado_livre: ehMercadoLivre(e.fornecedor) };
  }));
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [erroCartoes, setErroCartoes] = useState('');
  const [cartoesLidos, setCartoesLidos] = useState(false);
  React.useEffect(() => { let vale = true; void lerCartoes().then(r => { if (vale) { setCartoes(r.cartoes); setErroCartoes(r.erro); setCartoesLidos(true); } }); return () => { vale = false; }; }, []);
  // sem nenhum cartão para escolher (ainda não cadastrado, ou a leitura falhou) a compra NÃO trava: o cartão se informa depois, no Resumo do pedido
  const semCartaoParaEscolher = cartoesLidos && !cartoes.some(c => c.ativo);
  const ficaParaDepois = (f: FormDoPagamento) => f.forma === 'credito' && semCartaoParaEscolher;

  const itensBase = Array.isArray(pedido?.itens) ? pedido.itens.filter((i: Livre) => String(i?.nome || '').trim()) : [];
  const num = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  // começa igual ao pedido: o caso comum é comprar exatamente o que se pediu
  const [qtds, setQtds] = useState<string[]>(() =>
    itensBase.map((i: Livre) => String(i.quantidade_comprada ?? i.quantidade ?? '')));
  const [qtdTotal, setQtdTotal] = useState(String(pedido.quantidade_comprada ?? pedido.quantidade ?? ''));

  const totalComprado = itensBase.length ? qtds.reduce((s, q) => s + num(q), 0) : num(qtdTotal);
  const totalPedido = itensBase.length
    ? itensBase.reduce((s: number, i: Livre) => s + num(i.quantidade), 0)
    : num(pedido.quantidade);
  const mudou = Math.abs(totalComprado - totalPedido) > 0.0001;

  const salvar = umaVez(async () => {
    const porFornecedor = planejadas.map((e, n) => ({ cotacao_id: e.cotacao_id, fornecedor: e.fornecedor, itens: e.itens, data_prevista: datas[n] || '' }));
    const faltaData = erroDasDatas(porFornecedor, forma === 'coleta');
    if (faltaData) { alert(faltaData); return; }
    // o pedido guarda a data mais distante (quando fica completo); cada fornecedor guarda a sua em compras_entregas
    const prazo = porFornecedor.map(d => d.data_prevista).sort().slice(-1)[0];
    if (totalComprado <= 0) { alert('Informe a quantidade comprada.'); return; }
    const faltaEmpresa = erroDaEmpresaObrigatoria(empresa, 'que compra');
    if (faltaEmpresa || !empresa) { alert(faltaEmpresa || 'Escolha a empresa que compra.'); return; }
    for (let n = 0; n < planejadas.length; n++) {
      if (ficaParaDepois(pags[n])) continue;
      const falta = erroDoPagamento(pags[n], hojeISO(), verValores);
      if (falta) { alert((varias ? planejadas[n].fornecedor + ': ' : '') + falta); return; }
    }
    setSalvando(true);
    // devolve a lista com o comprado por item, para a OC sair certa
    const itensComprados = itensBase.length
      ? itensBase.map((i: Livre, n: number) => ({ ...i, quantidade_comprada: num(qtds[n]) })) as ItemDoPedido[]
      : null;
    const ok = await onConfirmar(pedido, prazo, totalComprado, itensComprados, forma, porFornecedor, empresa,
      planejadas.map((e, n) => ({ cotacao_id: e.cotacao_id, fornecedor: e.fornecedor, form: pags[n] })).filter(p => !ficaParaDepois(p.form)));
    setSalvando(false);
    if (ok !== false) onClose?.();
  });

  return (
    <Janela titulo="Confirmar compra" subtitulo="Gera a Ordem de Compra e envia para o acompanhamento de recebimento." onClose={onClose} gravando={salvando}
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Confirmando…' : 'Confirmar compra'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      <ResumoPedido p={pedido} />
      {!varias && <div className="acn-flx-forn">Fornecedor: <strong>{pedido.fornecedor || '—'}</strong></div>}

      <Rotulo>Quantidade comprada *</Rotulo>
      <div className="acn-ajuda">
        O que você fechou com o fornecedor. Comprar a mais por caixa fechada ou lote mínimo é normal —
        é este número que sai na Ordem de Compra e que vai entrar no estoque quando chegar.
      </div>

      {itensBase.length ? (
        <div className="acn-flx-itens">
          {itensBase.map((i: Livre, n: number) => (
            <div key={n} className="acn-flx-item">
              <span className="acn-flx-item-nome">{i.nome}</span>
              <span className="acn-ajuda acn-flx-item-ped">
                pedido {num(i.quantidade) || '—'}
              </span>
              <input type="number" min={0} step="any" className="acn-input acn-flx-qtd" value={qtds[n] ?? ''}
                onChange={e => setQtds(v => v.map((x, j) => j === n ? e.target.value : x))} />
            </div>
          ))}
        </div>
      ) : (
        <input type="number" min={0} step="any" className="acn-input" value={qtdTotal}
          onChange={e => setQtdTotal(e.target.value)} />
      )}

      {mudou && (
        <div className="acn-txt-atencao acn-flx-dif">
          Diferente do pedido: {totalPedido} pedido{totalPedido === 1 ? '' : 's'} · {totalComprado} comprado{totalComprado === 1 ? '' : 's'}.
          Fica registrado no histórico do pedido.
        </div>
      )}

      <EscolhaDeEmpresa rotulo="Empresa que compra *" valor={empresa} onChange={setEmpresa} sugerida={sugerida} desabilitado={salvando}
        ajuda="É o CNPJ que sai na Ordem de Compra e para quem o fornecedor emite a nota." />

      <Rotulo>Como será pago *</Rotulo>
      {erroCartoes && <Faixa tom="erro">Não foi possível ler os cartões: {erroCartoes}</Faixa>}
      {pags.some(ficaParaDepois) && <Faixa tom="erro">A compra pode ser confirmada assim, mas o cartão NÃO fica registrado: informe depois, no Resumo do pedido.</Faixa>}
      {planejadas.map((e, n) => (
        <div key={e.cotacao_id || n} data-pagamento-fornecedor={e.fornecedor}>
          {varias && <div className="acn-cart-forn">{e.fornecedor}</div>}
          <CamposDoPagamento form={pags[n]} onChange={f => setPags(v => v.map((x, j) => (j === n ? f : x)))} cartoes={cartoes} empresaDaCompra={empresa} verValores={verValores} desabilitado={salvando} />
        </div>
      ))}

      <Rotulo>Como a mercadoria chega *</Rotulo>
      <div className="acn-sco-prio" data-forma>
        <Botao pequeno variante={forma === 'envio' ? 'primario' : 'secundario'} aria-pressed={forma === 'envio'} onClick={() => setForma('envio')}>O fornecedor envia</Botao>
        <Botao pequeno variante={forma === 'coleta' ? 'primario' : 'secundario'} aria-pressed={forma === 'coleta'} onClick={() => setForma('coleta')}>Coleta pelo Compras</Botao>
      </div>
      {!varias ? (
        <>
          <Rotulo>{forma === 'coleta' ? 'Dia da coleta *' : 'Prazo de entrega do pedido *'}</Rotulo>
          <input type="date" className="acn-input" aria-label={forma === 'coleta' ? 'Dia da coleta' : 'Prazo de entrega do pedido'} value={datas[0] || ''} onChange={e => setDatas([e.target.value])} />
        </>
      ) : (
        <>
          <Rotulo>{forma === 'coleta' ? 'Dia da coleta de cada fornecedor *' : 'Data de entrega de cada fornecedor *'}</Rotulo>
          {planejadas.map((e, n) => (
            <div key={e.cotacao_id || n} className="acn-flx-entrega" data-entrega-fornecedor={e.fornecedor}>
              <div className="acn-flx-entrega-forn"><strong>{e.fornecedor}</strong></div>
              {e.nomesDosItens.length > 0 && <div className="acn-ajuda acn-flx-entrega-itens">{e.nomesDosItens.join(' · ')}</div>}
              <input type="date" className="acn-input" aria-label={`${forma === 'coleta' ? 'Dia da coleta de' : 'Data de entrega de'} ${e.fornecedor}`}
                value={datas[n] || ''} onChange={ev => setDatas(v => v.map((x, j) => j === n ? ev.target.value : x))} />
            </div>
          ))}
        </>
      )}
      <div className="acn-ajuda">{forma === 'coleta'
        ? 'O Compras busca a mercadoria neste dia (a compra aparece na lista de Coletas). Se a coleta não for registrada até a data, Compras e Almoxarifado recebem um alerta. Depois de coletada, a compra segue para a conferência do recebimento na Logística.'
        : varias ? 'Se o recebimento de um fornecedor não for registrado até a data dele, Compras e Almoxarifado recebem um alerta.'
        : 'Se o recebimento não for registrado até esta data, Compras e Almoxarifado recebem um alerta.'}</div>
    </Janela>
  );
}

// ── Anexos da requisição ─────────────────────────────────────────────────────
export async function enviarAnexosCompra(pedidoId: string, arquivos: File[], user: UsuarioLogado) {
  const erros: string[] = [];
  const enviados: string[] = [];
  for (const f of arquivos) {
    if (f.size > 20 * 1024 * 1024) { erros.push(`${f.name}: maior que 20 MB`); continue; }
    const nomeLimpo = f.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const path = `compras-anexos/${pedidoId}/${Date.now()}_${nomeLimpo}`;
    // bucket privado (plano do bucket privado, B1, 26/11/2026): o banco guarda "privado:<caminho>"
    const { valor, erro: erroEnvio } = await enviarArquivoPrivado(path, f, f.type || undefined);
    if (erroEnvio || !valor) { erros.push(`${f.name}: ${explicarErroDeEnvio(erroEnvio, f)}`); continue; }
    const { error: erroReg } = await supabase.from('pcp_pedidos_compra_anexos').insert([{
      pedido_id: pedidoId, nome: f.name, url: valor, tipo: f.type || null, tamanho: f.size,
      criado_por: user?.email || null, criado_por_nome: user?.nome || null,
    }]);
    if (erroReg) { erros.push(`${f.name}: o arquivo subiu, mas não foi registrado na requisição (${erroReg.message})`); continue; }   // 7.58: aparecia como enviado
    enviados.push(f.name);
  }
  // o nome dos que foram de fato (o retorno de sempre segue sendo a lista de erros)
  (erros as Livre).enviados = enviados;  // any-ok: a lista de erros leva também o que já subiu
  return erros;
}

export function EscolherAnexos({ arquivos, onChange }: { arquivos: File[]; onChange: (f: File[]) => void }) {
  return (
    <div>
      <label className="acn-b acn-b-secundario acn-b-p acn-flx-anexar">
        <input type="file" multiple className="acn-cmp-oculto"
          onChange={e => { const novos = Array.from(e.target.files || []); if (novos.length) onChange([...arquivos, ...novos]); e.target.value = ''; }} />
        📎 Anexar arquivos
      </label>
      <span className="acn-ajuda acn-flx-anexar-dica">Foto, PDF, planilha ou qualquer arquivo (até 20 MB cada)</span>
      {arquivos.length > 0 && (
        <div className="acn-flx-arquivos">
          {arquivos.map((f, i) => (
            <div key={i} className="acn-flx-arquivo">
              <span className="acn-flx-arquivo-nome">📄 {f.name}</span>
              <span className="acn-ajuda">{(f.size / 1024).toFixed(0)} KB</span>
              <Botao pequeno variante="discreto" icone={mdiClose} onClick={async () => { if (!await confirmarRemocao('o arquivo "' + f.name + '"')) return; onChange(arquivos.filter((_, j) => j !== i)); }} aria-label={`Remover ${f.name}`} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnexosCompra({ pedido, currentUser, podeEditar }: { pedido: PedidoCompra; currentUser: UsuarioLogado; podeEditar?: boolean }) {
  const [anexos, setAnexos] = useState<Livre[] | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroLeitura, setErroLeitura] = useState('');
  const umaVez = useUmaVez();
  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('pcp_pedidos_compra_anexos').select('*').eq('pedido_id', pedido.id).order('criado_em');
    if (error) { setErroLeitura(error.message); setAnexos(prev => prev ?? []); return; }   // 7.58: leitura que falha não pode parecer "Nenhum anexo."
    setErroLeitura('');
    setAnexos(data || []);
  }, [pedido.id]);
  useEffect(() => { carregar(); }, [carregar]);
  const enviar = umaVez(async (files: FileList | null) => {
    if (!files?.length) return;
    const lista = Array.from(files);   // o input é limpo logo depois; guarda os arquivos antes
    setEnviando(true);
    const erros = await enviarAnexosCompra(pedido.id, lista, currentUser);
    const enviados: string[] = (erros as Livre).enviados || [];
    // 7.58: o histórico dizia "Anexou: <todos>" mesmo quando alguns não foram; agora só os que foram
    if (enviados.length) await registrarHistorico(pedido.id, { tipo: 'anexo', motivo: `Anexou: ${enviados.join(', ')}` }, currentUser);
    setEnviando(false);
    if (erros.length) alert('Alguns arquivos não foram enviados:\n' + erros.join('\n'));
    carregar();
  });
  const remover = (a: Livre) => umaVez(async () => {
    if (!await confirmar(`Remover o anexo "${a.nome}"?`)) return;
    const { error } = await supabase.from('pcp_pedidos_compra_anexos').delete().eq('id', a.id);
    if (error) { alert('Não foi possível remover o anexo: ' + error.message); return; }   // 7.58: seguia como se tivesse removido
    await registrarHistorico(pedido.id, { tipo: 'anexo', motivo: `Removeu o anexo: ${a.nome}` }, currentUser);
    carregar();
  })();
  return (
    <div>
      {erroLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler os anexos ({erroLeitura}). Isso não quer dizer que não haja anexo.</Faixa>}
      <GrupoDeArquivos zip={`${pedido.numero_pedido || 'Compra'} - anexos`}>
      {anexos === null ? <div className="acn-ajuda">Carregando…</div>
        : anexos.length === 0 ? <div className="acn-ajuda">Nenhum anexo.</div>
        : anexos.map(a => (
          <div key={a.id} className="acn-flx-anexo">
            <LinkDeArquivo nome={a.nome} cheio valor={a.url} className="acn-flx-anexo-nome">📎 {a.nome}</LinkDeArquivo>
            <span className="acn-ajuda">{a.criado_por_nome || ''} · {fmtDT(a.criado_em)}</span>
            {podeEditar && <Botao pequeno variante="discreto" icone={mdiTrashCanOutline} aria-label={`Remover ${a.nome}`} title="Remover" onClick={() => remover(a)} />}
          </div>
        ))}
      </GrupoDeArquivos>
      {podeEditar && (
        <label className={'acn-b acn-b-secundario acn-b-p acn-flx-anexar acn-flx-anexar-topo' + (enviando ? ' ocupado' : '')}>
          <input type="file" multiple className="acn-cmp-oculto" disabled={enviando} onChange={e => { enviar(e.target.files); e.target.value = ''; }} />
          {enviando ? 'Enviando…' : '📎 Adicionar anexos'}
        </label>
      )}
    </div>
  );
}

// ── Histórico ────────────────────────────────────────────────────────────────
const TIPO_HIST: Record<string, string> = {
  avanco: 'Avançou', retorno: 'Reprocesso', descarte: 'Descartada', reativacao: 'Reativada', devolucao: 'Devolvida ao solicitante', correcao: 'Corrigida e devolvida ao Compras', cancelamento_item: 'Item cancelado',
  parado: 'Justificativa (parada)', posicao_entrega: 'Posição da entrega', edicao: 'Solicitação editada', anexo: 'Anexos', coleta: 'Coleta', divisao: 'Itens separados', envio_fornecedor: 'Pedido ao fornecedor',
  // 10/12/2026: o recebimento de um fornecedor quando outros ainda faltam, e o recebimento com divergência (RecebimentoNoHistorico.ts); o que fecha o pedido segue como 'avanco'
  recebimento: 'Recebimento', recebimento_divergencia: 'Recebimento com divergência',
};
const FAMILIA_HIST: Record<string, string> = { retorno: 'atencao', descarte: 'erro', devolucao: 'atencao', correcao: 'ok', cancelamento_item: 'erro', parado: 'atencao', posicao_entrega: 'info', coleta: 'info', divisao: 'info', envio_fornecedor: 'info', avanco: 'ok', reativacao: 'ok', recebimento: 'ok', recebimento_divergencia: 'erro' };

export function HistoricoCompra({ pedidoId, recarregar = 0 }: { pedidoId: string; recarregar?: number }) {
  const [itens, setItens] = useState<Livre[] | null>(null);
  const [erroLeitura, setErroLeitura] = useState('');
  useEffect(() => {
    supabase.from('pcp_pedidos_compra_historico').select('*').eq('pedido_id', pedidoId).order('criado_em', { ascending: false })
      .then(({ data, error }) => {
        if (error) { setErroLeitura(error.message); setItens(prev => prev ?? []); return; }   // 7.58: leitura que falha não pode parecer "Nenhum registro ainda."
        setErroLeitura(''); setItens(data || []);
      });
  }, [pedidoId, recarregar]);
  if (itens === null) return <div className="acn-ajuda">Carregando…</div>;
  if (erroLeitura && !itens.length) return <Faixa tom="erro">Não foi possível ler o histórico ({erroLeitura}). Isso não quer dizer que não haja registro.</Faixa>;
  if (!itens.length) return <div className="acn-ajuda">Nenhum registro ainda.</div>;
  return (
    <div className="acn-flx-hist">
      {itens.map(h => (
        <div key={h.id} className="acn-flx-hist-item">
          <div className="acn-flx-hist-topo">
            <Selo familia={(FAMILIA_HIST[h.tipo] || 'neutro') as Familia} ponto={false}>{TIPO_HIST[h.tipo] || h.tipo}</Selo>
            {(h.status_de || h.status_para) && <span>{h.status_de || '—'} → {h.status_para || '—'}</span>}
            <span className="acn-ajuda acn-flx-hist-quem">{h.usuario_nome || '—'} · {fmtDT(h.criado_em)}</span>
          </div>
          {h.motivo && <div className="acn-flx-hist-motivo">{h.motivo}</div>}
          {h.dados?.refazer && <div className="acn-fraco acn-flx-hist-motivo">Será refeito: {h.dados.refazer}</div>}
          {h.tipo === 'edicao' && Array.isArray(h.dados?.campos) && (
            <div className="acn-fraco acn-flx-hist-motivo">
              {h.dados.campos.map((c: Livre, i: number) => <div key={i}>{c.campo}: "{String(c.de ?? '—').slice(0, 80)}" → "{String(c.para ?? '—').slice(0, 80)}"</div>)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Editar a solicitação ─────────────────────────────────────────────────────
export function ModalEditarSolicitacao({ pedido, currentUser, onClose, onFeito, semRemoverItens = false }: { pedido: PedidoCompra; currentUser: UsuarioLogado; onClose: () => void; onFeito: () => unknown; semRemoverItens?: boolean }) {
  const [form, setForm] = useState<Livre>({
    descricao_material: pedido.descricao_material || '',
    quantidade: pedido.quantidade ?? 1,
    fornecedor: pedido.fornecedor || '',
    link_url: pedido.link_url || '',
    observacoes: pedido.observacoes || '',
    vinculo: pedido.vinculo_tipo ? { tipo: pedido.vinculo_tipo, id: pedido.vinculo_id, descricao: pedido.vinculo_descricao } : null,
    centroId: pedido.centro_custo_id || null,
  });
  // A lista de material é a mesma de quando se abre a solicitação (05/10/2026): dá para completar a de uma requisição antiga que nasceu sem lista.
  const [itens, setItens] = useState<ItemDemanda[]>(() => (Array.isArray(pedido.itens) && pedido.itens.length ? pedido.itens : [itemVazio()]));
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  const temCotacaoOuCompra = ['Aprovado', 'Comprado', 'Recebido'].includes(pedido.status_compra!);
  // 11/12/2026 (decisão do Matheus, depois do PC-00300: a lista foi editada depois da cotação e dois fretes viraram "Pintura de rampas" na mesma posição):
  // cada cotação aponta para a POSIÇÃO do item, então depois da primeira cotação a lista (nome, quantidade e detalhe de cada item) não muda mais por aqui.
  // Valor, fornecedor sugerido e link seguem editáveis. Para mudar um item, o Compras remove as cotações (ou usa "Cancelar item", que acerta as cotações).
  const [cotacoesNoPedido, setCotacoesNoPedido] = useState<number | null>(null);   // null = ainda lendo, ou a leitura falhou
  const [erroCotacoes, setErroCotacoes] = useState('');
  useEffect(() => {
    let vivo = true;
    supabase.from('pcp_cotacoes_fornecedores').select('id', { count: 'exact', head: true }).eq('pedido_id', pedido.id)
      .then(({ count, error }) => { if (!vivo) return; if (error || count == null) setErroCotacoes(error?.message || 'o banco não disse quantas cotações há'); else setCotacoesNoPedido(count); });
    return () => { vivo = false; };
  }, [pedido.id]);

  const salvar = umaVez(async () => {
    if (!form.descricao_material.trim()) { alert('A descrição não pode ficar vazia.'); return; }
    const itensNovos = itensPreenchidos(itens);
    // com lista de itens a quantidade é a soma deles (como na criação); sem lista, vale o campo
    const qtd = itensNovos.length ? itensNovos.reduce((s: number, i) => s + (Number(i.quantidade) || 0), 0) : Number(String(form.quantidade).replace(',', '.'));
    if (!(qtd > 0)) { alert('Informe uma quantidade maior que zero.'); return; }
    const chave = (l: Livre[]) => JSON.stringify((l || []).filter((i) => String(i?.nome || '').trim()).map((i) => [String(i.nome).trim(), Number(i.quantidade) || 1, String(i.descricao || '').trim(), i.valor_unitario ?? null, String(i.fornecedor_sugerido || '').trim(), String(i.link_url || '').trim()]));
    const itensMudaram = chave(itensNovos) !== chave(pedido.itens);
    if (itensMudaram && listaDeItensMudou(pedido.itens, itensNovos)) {
      // conferido de novo na hora de salvar: alguém pode ter lançado a primeira cotação com esta janela aberta
      const { count, error } = await supabase.from('pcp_cotacoes_fornecedores').select('id', { count: 'exact', head: true }).eq('pedido_id', pedido.id);
      // a contagem que não veio vale como "não conferi", nunca como "nenhuma cotação"
      if (error || count == null) { alert('Não foi possível conferir se o pedido já tem cotação (' + (error?.message || 'o banco não disse quantas há') + '). Nada foi salvo.'); return; }
      if (count > 0) { alert(fraseDaListaTravada(count) + ' Nada foi salvo.'); return; }
    }
    // Etapa 15c (05/10/2026): o centro de custo também se corrige aqui (antes só no Financeiro); o texto antigo acompanha o código
    const centroMudou = (form.centroId || null) !== (pedido.centro_custo_id || null);
    let centroTexto = pedido.centro_custo ?? null;
    if (centroMudou) {
      if (form.centroId) { const cs = await fetchCentrosCusto(true); const cc = cs.find((x) => x.id === form.centroId); centroTexto = cc ? `${cc.codigo} — ${cc.nome}` : null; }
      else centroTexto = null;
    }
    const novo: AtualizacaoDoPedido = {
      descricao_material: form.descricao_material.trim(), quantidade: qtd,
      ...(itensMudaram ? { itens: itensNovos } : {}),
      fornecedor: form.fornecedor.trim() || null, link_url: form.link_url.trim() || null,
      observacoes: form.observacoes.trim() || null,
      vinculo_tipo: form.vinculo?.tipo || null, vinculo_id: form.vinculo?.id || null, vinculo_descricao: form.vinculo?.descricao || null,
      ...(centroMudou ? { centro_custo_id: form.centroId || null, centro_custo: centroTexto } : {}),
    };
    const NOMES: Record<string, string> = { descricao_material: 'Descrição', quantidade: 'Quantidade', fornecedor: 'Fornecedor sugerido', link_url: 'Link', observacoes: 'Observações', vinculo_descricao: 'Vínculo', ...(centroMudou ? { centro_custo: 'Centro de custo' } : {}) };
    const campos = Object.keys(NOMES).filter(k => String((pedido as Livre)[k] ?? '') !== String((novo as Livre)[k] ?? ''))
      .map(k => ({ campo: NOMES[k], de: (pedido as Livre)[k], para: (novo as Livre)[k] }));
    if (itensMudaram) campos.push({ campo: 'Itens a comprar', de: `${(pedido.itens || []).length} item(ns)`, para: `${itensNovos.length} item(ns)` });
    if (!campos.length && String(pedido.vinculo_tipo ?? '') === String(novo.vinculo_tipo ?? '')) { onClose?.(); return; }
    // V3c (24/11/2026): quem não vê valores recebe a lista sem os preços; regravá-la apagaria os preços que o comprador lançou
    if (itensMudaram && currentUser?.ver_valores === false && pedido._itens_com_preco) { alert('Este pedido já tem preços nos itens e a sua conta não os vê: a lista de itens não pode ser alterada por aqui. Peça ao Compras.'); return; }
    setSalvando(true);
    const { error } = await supabase.from('pcp_pedidos_compra').update(novo).eq('id', pedido.id);
    if (error) { setSalvando(false); alert('Não foi possível salvar: ' + error.message); return; }
    await registrarHistorico(pedido.id, { tipo: 'edicao', dados: { campos } }, currentUser);
    if (ehSolicitante(pedido, currentUser) && pedido.status_compra !== 'Pendente' && pedido.status_compra !== DEVOLVIDA) {   // devolvido: o aviso ao Compras sai ao devolver, com o resumo
      await mencionarPerfis(['Compras'], pedido, `${currentUser?.nome || 'Quem solicitou'} alterou a requisição ${pedido.numero_pedido} (${campos.map(c => c.campo).join(', ')}).`, currentUser, 'edicao_solicitacao');
    }
    setSalvando(false);
    onFeito?.();
  });

  return (
    <Janela titulo={`Editar solicitação — ${pedido.numero_pedido}`} subtitulo="As alterações ficam registradas no histórico da requisição." onClose={onClose} gravando={salvando} tamanho="grande"
      rodape={<>
        <Botao variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar alterações'}</Botao>
        <Botao variante="secundario" onClick={onClose} disabled={salvando}>Cancelar</Botao>
      </>}>
      {temCotacaoOuCompra && Number(form.quantidade) !== Number(pedido.quantidade) && (
        <Faixa tom="atencao">A compra já tem cotação escolhida: mudar a quantidade pode exigir voltar a etapa e cotar de novo.</Faixa>
      )}
      <Rotulo>Descrição do material / serviço *</Rotulo>
      <Texto value={form.descricao_material} onChange={e => set('descricao_material', e.target.value)} rows={3} />
      {!!cotacoesNoPedido && (
        <div data-lista-travada="">
          <Faixa tom="erro">{fraseDaListaTravada(cotacoesNoPedido)} Valor, fornecedor sugerido e link continuam editáveis.</Faixa>
        </div>
      )}
      {!!erroCotacoes && (
        <Faixa tom="erro">Não foi possível conferir se o pedido já tem cotação ({erroCotacoes}). A lista de itens só será salva depois dessa conferência, na hora de salvar.</Faixa>
      )}
      <div className="acn-flx-bloco">
        <ItensDemandaEditor itens={itens} onChange={setItens} titulo="Itens a comprar" comValor comFornecedor semRemover={semRemoverItens}
          dica="Valor, fornecedor sugerido e link são opcionais: se não souber, o comprador completa." />
      </div>
      <div className="acn-flx-bloco acn-flx-qtdforn">
        <div><Rotulo>Quantidade *</Rotulo>
          {itensPreenchidos(itens).length
            ? <div className="acn-ajuda">{itensPreenchidos(itens).reduce((s: number, i) => s + (Number(i.quantidade) || 0), 0)} (soma dos itens)</div>
            : <input className="acn-input" type="number" min={0} step="any" value={form.quantidade} onChange={e => set('quantidade', e.target.value)} />}</div>
      </div>
      <div className="acn-flx-bloco">
        <Rotulo>Centro de custo</Rotulo>
        <CentroCustoSelect value={form.centroId} onChange={v => set('centroId', v)} className="acn-input" semEstilo />
        {/* Etapa 15c: aviso (só aviso) quando o centro já usou 80% do orçamento do mês ou do ano */}
        <AvisoSaldoCentro centroId={form.centroId} />
      </div>
      <div className="acn-flx-bloco">
        <Rotulo>Vincular a um processo (opcional)</Rotulo>
        <VinculoPicker value={form.vinculo} onSelect={v => set('vinculo', v)} onClear={() => set('vinculo', null)} />
      </div>
      <div className="acn-flx-bloco">
        <Rotulo>Observações</Rotulo>
        <Texto value={form.observacoes} onChange={e => set('observacoes', e.target.value)} rows={2} />
      </div>
      <div className="acn-flx-bloco">
        <Rotulo>Anexos</Rotulo>
        <AnexosCompra pedido={pedido} currentUser={currentUser} podeEditar />
      </div>
    </Janela>
  );
}

// ── Alertas ──────────────────────────────────────────────────────────────────
export const LIMITE_HORAS: Record<string, number> = { 'Pendente': 48, 'Em Andamento': 48, 'Aprovado': 24 };

/**
 * 17/11/2026 (entrega por fornecedor, E3): cada entrega ainda aberta e atrasada é UM alerta, com o seu fornecedor e a sua data. `linhasEntregas` são as linhas de
 * `compras_entregas` dos pedidos "Comprado" (pedido sem linhas vale como entrega "virtual": ver `entregasDoPedido`).
 */
export function calcularAlertasCompras(pedidos: Livre[], agora = new Date(), linhasEntregas: Livre[] = []) {
  const alertas: Livre[] = [];
  const hojeISO = agora.toLocaleDateString('sv-SE'); // AAAA-MM-DD no fuso local
  for (const p of pedidos) {
    const st = p.status_compra;
    const ultima = p.ultima_movimentacao_em || p.data_atualizacao || p.data_criacao;
    if (LIMITE_HORAS[st] != null) {
      const h = horasUteis(ultima, agora);
      if (h >= LIMITE_HORAS[st]) alertas.push({ tipo: 'parado', chave: p.id + 'parado', pedido: p, horas: h, limite: LIMITE_HORAS[st] });
    } else if (st === 'Comprado' && !(ehColeta(p) && p.coletado_em)) {   // coleta já feita: a mercadoria está aqui, não há o que cobrar do fornecedor
      const todas = entregasDoPedido(p as PedidoCompra, linhasEntregas);
      const varias = todas.length > 1;
      // pedido de vários fornecedores que já usa a posição POR FORNECEDOR: vale a posição da própria entrega (nunca registrada = sem posição); senão, a movimentação do pedido, como sempre foi
      const porEntrega = varias && todas.some(e => e.posicao_em);
      for (const e of abertasDoPedido(todas)) {
        const prazo = e.data_prevista;
        if (!prazo || prazo >= hojeISO) continue;
        const fimPrazo = new Date(prazo + 'T17:45:00');
        const refDt = porEntrega ? (e.posicao_em ? new Date(e.posicao_em) : null) : new Date(ultima);
        // sem posição desde que o prazo venceu, ou última posição com mais de 24h úteis
        if (porEntrega && !refDt || refDt && (refDt < fimPrazo || horasUteis(refDt, agora) >= 24)) {
          const dias = Math.floor((new Date(hojeISO + 'T12:00:00').getTime() - new Date(prazo + 'T12:00:00').getTime()) / 86400000);
          // `chave` = a do cartão e a do texto escrito nele. Sem o id da linha da entrega: registrar a posição de UM fornecedor cria as linhas de todos, e a chave dos outros mudaria com o texto dentro
          alertas.push({ tipo: 'entrega', chave: `${p.id}entrega${e.cotacao_id || ''}|${e.fornecedor}`, pedido: p, entrega: e, todas, varias, dias, coleta: ehColeta(p) });
        }
      }
    }
  }
  return alertas;
}

// Para quem é cada alerta
export function alertasDoUsuario(alertas: Livre[], u: Livre | null | undefined) {
  const perfil = u?.perfil;
  return alertas.filter(a => {
    if (a.tipo === 'entrega') return ['Compras', 'Almoxarifado'].includes(perfil);
    if (perfil !== 'Compras') return false;
    // Aprovado parado: com comprador definido, é dele
    if (a.pedido.status_compra === 'Aprovado' && a.pedido.comprador_email)
      return String(a.pedido.comprador_email).toLowerCase() === String(u?.email || '').toLowerCase();
    return true;
  });
}

const CAMPOS_ALERTA = 'id, numero_pedido, descricao_material, quantidade, fornecedor, forma_recebimento, coletado_em, status_compra, ultima_movimentacao_em, data_atualizacao, data_criacao, data_prevista_recebimento, criado_por, criado_por_nome, comprador_email, comprador_nome, reprocessos, alerta_entrega_mencionado_em, numero_oc, vencedoras, vencedora_id, tem_divergencia';

// Etapa 7.58: se a leitura falhar, LANÇA o erro (antes devolvia "nenhum alerta" e a janela de justificativa obrigatória deixava de aparecer);
// quem chama mantém os alertas que já tinha na tela.
export async function carregarAlertasCompras() {
  const { data, error } = await supabase.from('pcp_pedidos_compra').select(CAMPOS_ALERTA)
    .in('status_compra', ['Pendente', 'Em Andamento', 'Aprovado', 'Comprado']);
  if (error) throw new Error(error.message);
  const pedidos = data || [];
  // 17/11/2026 (E3): sem as entregas o pedido de vários fornecedores cairia numa data só; leitura recusada lança (a tela mantém os alertas que já tinha)
  const entregas = await lerEntregas(pedidos.filter(p => p.status_compra === 'Comprado').map(p => p.id));
  if (entregas.erro) throw new Error(entregas.erro);
  return calcularAlertasCompras(pedidos, new Date(), entregas.linhas);
}

// Menção de entrega atrasada: uma por ocorrência (a marcação é feita antes, de forma atômica).
// 17/11/2026 (E3): a ocorrência é a ENTREGA de cada fornecedor (a marca fica na própria entrega). A entrega "virtual" de um pedido de vários fornecedores que ainda não tem
// linhas divide a marca do pedido, então os fornecedores atrasados dele saem juntos numa menção só (a regra de antes, para não repetir o aviso que o pedido já mandou).
export async function dispararMencoesEntrega(alertas: Livre[], user: UsuarioLogado) {
  const grupos = new Map<string, Livre[]>();
  for (const a of alertas.filter(x => x.tipo === 'entrega')) {
    const e = a.entrega;
    if (e ? e.alerta_mencionado_em : a.pedido.alerta_entrega_mencionado_em) continue;
    const chave = !e || e.virtual ? 'pedido:' + a.pedido.id : 'entrega:' + e.id;
    grupos.set(chave, [...(grupos.get(chave) || []), a]);
  }
  for (const lista of grupos.values()) {
    const a = lista[0];
    const marcou = a.entrega ? await marcarAvisoDaEntrega(a.pedido, a.entrega) : (await supabase.from('pcp_pedidos_compra').update({ alerta_entrega_mencionado_em: new Date().toISOString() })
      .eq('id', a.pedido.id).is('alerta_entrega_mencionado_em', null).select('id')).data?.length! > 0;
    if (!marcou) continue;
    const nomes = lista.map(x => x.entrega.fornecedor);
    const quem = lista.length > 1 ? `os fornecedores ${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]} tinham` : a.varias ? `o fornecedor ${a.entrega.fornecedor} tinha` : 'tinha';
    const dia = a.entrega?.data_prevista || a.pedido.data_prevista_recebimento;
    await mencionarPerfis(['Compras', 'Almoxarifado'], a.pedido,
      `${a.coleta ? 'Coleta atrasada' : 'Entrega atrasada'}: a requisição ${a.pedido.numero_pedido}${a.pedido.numero_oc ? ` (${a.pedido.numero_oc})` : ''} — ${nomeDoPedido(a.pedido)} — ${quem} ${a.coleta ? 'coleta marcada' : 'entrega prevista'} para ${fmtData(dia)} e ${a.coleta ? 'a coleta ainda não foi registrada' : 'ainda não foi recebida'}. Registre a posição em Avisos.`,
      { id: '', nome: 'Sistema' } as UsuarioLogado, 'entrega_atrasada');
  }
}

// Devolve false se o registro não foi gravado (7.58: a janela obrigatória fechava e a justificativa se perdia).
export async function registrarJustificativa(alerta: Livre, texto: string, user: UsuarioLogado): Promise<boolean> {
  const p = alerta.pedido;
  if (alerta.tipo === 'entrega') {
    const e = alerta.entrega;
    // 17/11/2026 (E3): a posição é de UM fornecedor: o histórico diz qual e só a entrega dele é silenciada (24 horas úteis)
    const ok = await registrarHistorico(p.id, { tipo: 'posicao_entrega', de: p.status_compra, para: p.status_compra,
      motivo: alerta.varias ? `${e.fornecedor}: ${texto}` : texto,
      dados: { prazo: e?.data_prevista || p.data_prevista_recebimento, dias_atraso: alerta.dias, ...(alerta.varias ? { fornecedor: e.fornecedor, cotacao_id: e.cotacao_id } : {}) } }, user);
    if (!ok) return false;
    // próxima ocorrência volta a avisar se continuar atrasado
    const r = e ? await registrarPosicaoDaEntrega(p, e, alerta.todas, user)
      : { erro: (await supabase.from('pcp_pedidos_compra').update({ alerta_entrega_mencionado_em: null }).eq('id', p.id)).error?.message || null };
    if (r.erro) alert(`A posição foi registrada no histórico, mas não foi possível silenciar o aviso desta entrega (${r.erro}). Ele pode aparecer de novo; confira se o aviso ficou na lista.`);
    return true;
  }
  return registrarHistorico(p.id, { tipo: 'parado', de: p.status_compra, para: p.status_compra, motivo: texto, dados: { horas_uteis_parado: Math.round(alerta.horas) } }, user);
}

/** `rascunho` = quem guarda o texto é o painel de Avisos, que pergunta antes de fechar; na janela obrigatória, que não fecha, ele fica no próprio cartão. */
function CartaoAlerta({ alerta, currentUser, onRespondido, compacto = false, rascunho }: { alerta: Livre; currentUser: UsuarioLogado; onRespondido: () => unknown; compacto?: boolean; rascunho?: Rascunho }) {
  const [local, setLocal] = useState('');
  const texto = rascunho ? rascunho.texto || '' : local, setTexto = rascunho ? rascunho.mudar : setLocal;
  const [salvando, setSalvando] = useState(false);
  const umaVez = useUmaVez();
  const p = alerta.pedido;
  const entrega = alerta.tipo === 'entrega';
  const salvar = umaVez(async () => {
    if (!texto.trim()) { alert(entrega ? (alerta.coleta ? 'Informe a posição da coleta.' : 'Informe a posição da entrega.') : 'Informe o motivo de estar parada.'); return; }
    setSalvando(true); rascunho?.gravando(true);
    const gravou = await registrarJustificativa(alerta, texto.trim(), currentUser);
    setSalvando(false); rascunho?.gravando(false);
    if (!gravou) { alert('Não foi possível registrar. Tente de novo.\n\nO que você escreveu não foi gravado:\n' + texto.trim()); return; }   // 7.58: limpava o texto e fechava como se tivesse registrado
    setTexto('');
    onRespondido?.();
  });
  return (
    <div className={'acn-flx-alerta ' + (entrega ? 'entrega' : 'parada')} data-acn-nao-suja={rascunho ? '' : undefined}>
      <div className="acn-flx-alerta-topo">
        <strong>{p.numero_pedido}</strong>
        <SeloVn tom={entrega ? 'ruim' : 'atencao'}>{entrega ? `${alerta.coleta ? 'Coleta atrasada' : 'Entrega atrasada'} · ${alerta.dias} d` : `${p.status_compra} · parada há ${horasTexto(alerta.horas)} úteis`}</SeloVn>
        {entrega && alerta.varias && <SeloVn>{alerta.entrega.fornecedor}</SeloVn>}
        {p.reprocessos > 0 && <SeloVn>Reprocesso nº {p.reprocessos}</SeloVn>}
      </div>
      <div className="acn-flx-alerta-desc">{nomeDoPedido(p).slice(0, 180)}</div>
      <small>
        {p.criado_por_nome ? `Solicitado por ${p.criado_por_nome}` : ''}{p.comprador_nome ? ` · Comprador: ${p.comprador_nome}` : ''}
        {entrega ? ` · ${alerta.coleta ? 'Coleta marcada para' : 'Prazo:'} ${fmtData(alerta.entrega?.data_prevista || p.data_prevista_recebimento)}${!alerta.varias && p.fornecedor ? ` · ${p.fornecedor}` : ''}` : ''}
      </small>
      <textarea className="acn-input acn-flx-alerta-texto" rows={compacto ? 2 : 2}
        placeholder={entrega ? (alerta.coleta ? 'Posição: o que aconteceu com a coleta e qual o novo dia *' : 'Posição: o que aconteceu com a entrega e qual a nova previsão *') : p.status_compra === 'Aprovado' ? 'Por que a compra ainda não foi efetivada? *' : 'Por que está parada? *'}
        value={texto} readOnly={salvando} onChange={e => setTexto(e.target.value)} aria-label="Justificativa" />
      <div className="acn-flx-alerta-acoes">
        <Botao pequeno variante="primario" onClick={salvar} disabled={salvando}>{salvando ? 'Salvando…' : entrega ? 'Registrar posição' : 'Registrar motivo'}</Botao>
      </div>
    </div>
  );
}

// Painel do botão "Avisos" para Compras (e entregas atrasadas para o Almoxarifado)
export function AlertasComprasPanel({ currentUser, onClose, onCountChange, onAbrirCompras, onAvisosOp, qtdAvisosOp = 0 }: { currentUser: UsuarioLogado; onClose: () => void; onCountChange?: (n: number) => void; onAbrirCompras?: () => void; onAvisosOp?: () => void; qtdAvisosOp?: number }) {
  const [alertas, setAlertas] = useState<Livre[] | null>(null);
  const [erroLeitura, setErroLeitura] = useState('');
  const { de, semCaixa, marca, podeSair } = useRascunhos();   // 27/12/2026: o ✕ e os dois atalhos perguntam antes de perder a posição ou o motivo escrito
  const saindo = (sair: () => void) => async () => { if (await podeSair()) sair(); };
  const carregar = useCallback(async () => {
    try {
      const todos = await carregarAlertasCompras();
      const meus = alertasDoUsuario(todos, currentUser);
      setErroLeitura('');
      setAlertas(meus);
      onCountChange?.(meus.length);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      setErroLeitura(String(e?.message || e)); setAlertas(prev => prev ?? []); }   // 7.58: lia como "Nada parado nem atrasado"
  }, [currentUser?.email, currentUser?.perfil]);
  useEffect(() => { carregar(); }, [carregar]);
  const parados = (alertas || []).filter(a => a.tipo === 'parado');
  const entregas = (alertas || []).filter(a => a.tipo === 'entrega');
  return (
    <GavetaVn titulo="Avisos de Compras" icone={mdiCartOutline} className="acn-gav-avisos" onFechar={saindo(onClose)}
      sub={alertas === null ? 'Carregando…' : alertas.length ? `${alertas.length} requisição(ões) precisam de resposta` : 'Nada parado nem atrasado'}
      acoes={(onAvisosOp || onAbrirCompras) && (
        <>
          {/* 17/11/2026: o painel Avisos agora também traz as datas do calendário (saíram de Menções); Compras passa a chegar a ele por aqui */}
          {onAvisosOp && <Botao pequeno icone={mdiBellOutline} onClick={saindo(onAvisosOp)}>Datas e avisos de OP{qtdAvisosOp ? ` (${qtdAvisosOp})` : ''}</Botao>}
          {onAbrirCompras && <Botao pequeno icone={mdiOpenInNew} onClick={saindo(onAbrirCompras)}>Abrir Compras</Botao>}
        </>
      )}>
          {marca}
          {!erroLeitura && alertas && <TextosSemCaixa textos={semCaixa(c => alertas.some(a => a.chave === c))} de={de} />}
          {erroLeitura && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler os avisos ({erroLeitura}). Isso não quer dizer que não haja requisição parada ou atrasada.</Faixa>}
          {alertas !== null && alertas.length === 0 && !erroLeitura && (
            <div className="acn-gav-vazio">
              <Icone path={mdiCartOutline} size={32} />
              Aqui aparecem as requisições paradas (Pendente e Em Andamento há 48h úteis, Aprovado há 24h úteis) e as compras com entrega atrasada.
            </div>
          )}
          {parados.length > 0 && <ParteVn titulo="Paradas — motivo obrigatório" />}
          {parados.map(a => <CartaoAlerta key={a.chave} alerta={a} currentUser={currentUser} onRespondido={carregar} rascunho={de(a.chave, '', a.pedido.numero_pedido)} />)}
          {entregas.length > 0 && <ParteVn titulo="Entregas atrasadas — posição" />}
          {entregas.map(a => <CartaoAlerta key={a.chave} alerta={a} currentUser={currentUser} onRespondido={carregar} rascunho={de(a.chave, '', a.pedido.numero_pedido + (a.varias ? ' · ' + a.entrega.fornecedor : ''))} />)}
    </GavetaVn>
  );
}

// Janela obrigatória para Compras: requisições paradas precisam de motivo antes de seguir
export function JanelaParadasObrigatoria({ alertas, currentUser, onRespondido }: { alertas: Livre[]; currentUser: UsuarioLogado; onRespondido: () => unknown }) {
  const parados = alertas.filter((a: Livre) => a.tipo === 'parado');
  if (!parados.length) return null;
  return (
    <JanelaVn titulo={`${parados.length} requisição(ões) de compra parada(s)`} tamanho="media" classeFundo="acn-paradas-ov" naoFechaFora
      sub="Pendente e Em Andamento podem ficar até 48h úteis sem atualização; Aprovado, até 24h úteis. Informe o motivo de cada uma — a contagem volta a correr a partir do registro.">
      <div className="acn-flx-lista">
        {parados.map((a: Livre) => <CartaoAlerta key={a.pedido.id} alerta={a} currentUser={currentUser} onRespondido={onRespondido} />)}
      </div>
    </JanelaVn>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TODA DEMANDA DE COMPRA NASCE AQUI
//
// Decidido com o usuário em 21/09/2026: o Compras olha UM lugar só. Não existe
// mais lista de "demandas avulsas" do setor ao lado do quadro — qualquer
// pedido de compra, venha de uma OP, de outro setor ou de um pedido geral,
// entra como requisição, na coluna Pendente, com cotação, aprovação e OC
// disponíveis desde o começo.
//
// O que diferencia uma da outra é só o vínculo: requisição com OP vinculada é
// "Demanda de OP"; sem vínculo é "Demanda geral" (ver origemDaRequisicao).
// ─────────────────────────────────────────────────────────────────────────────
/** O que `origemDaRequisicao` lê do pedido (15/12/2026: tipado no lugar de `Livre`, junto da mudança do selo "Falta para a OP"). */
export type PedidoParaOrigem = { vinculo_tipo?: string | null; vinculo_descricao?: string | null; opl?: string | null };
export function origemDaRequisicao(p: PedidoParaOrigem | null | undefined) {
  // Reposição nasce sozinha quando o saldo de um item controlado bate no
  // mínimo (ver Estoque.tsx). Ganha selo próprio porque o Compras precisa
  // saber que ninguém digitou aquilo — foi o estoque que pediu (24/09/2026).
  if (p?.vinculo_tipo === 'estoque') {
    // 15/12/2026 (Almoxarifado, 2.3): o pedido que nasce da FALTA de uma OP leva o número dela e é vermelho (é a OP que está esperando); a reposição da prateleira segue verde
    if (ehPedidoDeFaltaDeOp(p)) return { tipo: 'estoque' as const, label: 'Falta para a OP', cor: '#b91c1c', detalhe: [String(p?.opl || '').trim(), p?.vinculo_descricao].filter(Boolean).join(' · '), opParada: true };
    return { tipo: 'estoque' as const, label: 'Reposição de estoque', cor: '#0f766e',
      detalhe: p?.vinculo_descricao || '', opParada: false };
  }
  // 26/10/2026: compra pedida pelo SAC a partir de uma OS (vínculo 'os' = OS do SAC) ganha selo próprio, para o Compras saber que o pedido nasceu de um atendimento
  if (p?.vinculo_tipo === 'os') {
    return { tipo: 'os' as const, label: 'Demanda de OS (SAC)', cor: '#b45309', detalhe: p?.vinculo_descricao || '', opParada: false };
  }
  const temOp = p?.vinculo_tipo === 'op' || p?.vinculo_tipo === 'opl' || !!String(p?.opl || '').trim();
  return temOp
    ? { tipo: 'op' as const, label: 'Demanda de OP', cor: '#7c3aed',
        detalhe: p?.vinculo_descricao || p?.opl || '', opParada: false }
    : { tipo: 'geral' as const, label: 'Demanda geral', cor: '#64748b', detalhe: '', opParada: false };
}

/** Cria a requisição de compra. Devolve { id, numero_pedido } ou { erro }. */
export async function criarRequisicaoCompra({
  titulo, descricao = '', itens = [], prioridade = '', prazo = null, observacoes = '',
  centro_custo = null, centro_custo_id = null, vinculo = null, opl = null,
  responsavel_nome = null, origemSetor = 'Demanda geral', demandaAvulsaId = null, currentUser,
  // fornecedor sugerido, link e a oportunidade do CRM de onde veio (05/10/2026: a solicitação é a mesma em todo lugar — ver SolicitacaoCompra.tsx)
  fornecedor = null, linkUrl = '', oportunidadeId = null,
}: Livre) {
  const agora = new Date().toISOString();
  const lista = (itens || []).filter((i: Livre) => String(i?.nome || '').trim());
    const qtd = lista.reduce((s: number, i: Livre) => s + (Number(i.quantidade) || 0), 0);

  const { data, error } = await supabase.from('pcp_pedidos_compra').insert([{
    numero_pedido: `PC-${Date.now().toString(36).toUpperCase().slice(-6)}`,
    descricao_material: [String(titulo || '').trim(), String(descricao || '').trim()].filter(Boolean).join('\n'),
    quantidade: Math.max(1, Math.round(qtd) || 1),
    status_compra: 'Pendente',
    itens: lista,
    observacoes_compra: [prioridade ? `Prioridade: ${prioridade}` : '', observacoes].filter(Boolean).join('\n') || null,
    prazo_entrega: prazo ? String(prazo).slice(0, 10) : null,
    centro_custo, centro_custo_id,
    vinculo_tipo: vinculo?.tipo || null, vinculo_id: vinculo?.id || null, vinculo_descricao: vinculo?.descricao || null,
    opl: opl || (vinculo?.tipo === 'op' ? String(vinculo.descricao || '').split(' — ')[0] : null),
    comprador_nome: responsavel_nome || null,
    fornecedor: String(fornecedor || '').trim() || null,
    link_url: String(linkUrl || '').trim() || null,
    oportunidade_id: oportunidadeId || null,
    demanda_avulsa_id: demandaAvulsaId,
    // quem pediu recebe os avisos do andamento (aprovação, reprocesso, descarte)
    criado_por: currentUser?.email || null,
    criado_por_nome: currentUser?.nome || null,
    criado_por_setor: origemSetor,
    data_criacao: agora, data_solicitacao: agora,
  }]).select('id,numero_pedido').single();

  if (error) return { erro: error.message };
  return { id: data.id, numero_pedido: data.numero_pedido };
}
