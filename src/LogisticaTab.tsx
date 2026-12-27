import { bancoLogistica as supabase } from './banco';
import { CABECA_DO_PDF, COR_DO_PDF } from './VisualNovoImpresso';
import type { ManifestoLog, Livre } from './LogisticaTipos';
import type { Entrega } from './ComprasEntregas';
import type { ResultadoDoRecebimentoNaTela } from './ComprasTipos';
import { anexarValoresDosPedidos } from './PedidoValores';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { enviarArquivoPrivado, urlDoArquivo } from './ArquivoPrivado';
import { confirmarRemocao } from './Feedback';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DemandaFooter } from './AcnTabShared';
import { confirmar } from './Feedback';
import { linhasDaEntrada, resolver, erroDaEntrada, textoDaEntrada, type Escolha } from './RecebimentoEstoque';
import { lerEstoqueDoRecebimento, lerItensDoEstoque, receberNoEstoque, SEM_ESTOQUE_LIDO } from './RecebimentoEstoqueDados';
import { EntradaNoEstoque } from './RecebimentoEstoqueTela';
import { nomeDoPedido } from './NomeDoPedido';
import { lerEntregas, entregasDoPedido, abertasDoPedido, chaveDaEntrega, itensComPosicao, esperadoDaEntrega, receberEntrega, atualizarPedidoAposRecebimento, dataBr, dataCurta, diaDe, lerEntregasDosPedidos, frasePorFornecedor } from './ComprasEntregas';
import { BlocoVn } from './VisualNovoBloco';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { JanelaVn } from './VisualNovoJanela';
import { BarraDoHistorico, HistoricoDaLogistica, JanelaDetalhes, JanelaFotos, SeloTipo, diaDoRegistro as fmtDt, type FiltroDoHistorico } from './LogisticaHistorico';
import { chaveNaLista, grupoDoRecebimento, GRUPOS_DO_RECEBIMENTO, guardarVisaoDoHistorico, guardarVisaoDoRecebimento, visaoDoHistorico, visaoDoRecebimento, type VisaoDoRecebimento } from './RecebimentoLista';
import './visual-novo-pcp.css';
import './visual-novo-fretes.css';
import './visual-novo-recebimento.css';
import { AbasVn, AcoesVn, DadosVn, LinhaVn, ParteVn, SeloVn, TelaVn, TituloVn, VisaoVn } from './VisualNovo';   // visual novo (etapa 12, 25/12/2026)
import { hojeISO, diaISO, Botao, Chips, Selo, Faixa, MenuAcoes } from './Interface';
import { mdiPackageDown, mdiClipboardTextClockOutline, mdiChartBar, mdiTruckOutline, mdiTrayArrowDown, mdiCheck, mdiAlertOutline, mdiPlus, mdiEyeOutline, mdiImagePlusOutline, mdiClose, mdiTruckDeliveryOutline, mdiPrinterOutline, mdiTagOutline } from '@mdi/js';
import QuadroRetornosDePatio from './RetornosDePatio';
import ModalChegadaDeItens from './ChegadaDeItens';
import FretesPanel from './FretesPanel';   // 02/12/2026: o painel de fretes (agora um quadro) saiu daqui para o próprio arquivo
import { lerDemandasQueEsperam } from './EsperaDeMaterial';
import { podeVerValores, podeConferirNotasDoPedido } from './utils/permissoes';
import { registrarHistorico } from './ComprasFluxo';
import { registroDoRecebimento } from './RecebimentoNoHistorico';
import { NotasDoRecebimento } from './ComprasConferenciaTela';
import { ligarNotaAoPedido, ligarNotasSozinho, lerConferenciaDosPedidos } from './ComprasConferenciaDados';
import { avisoDoRecebimento, type Candidata } from './ComprasConferencia';
import { CampoCep } from './CampoCep';
import { CampoMoeda } from './CampoMoeda';
import { useAbaNoEndereco } from './AbaNoEndereco';
import { aoMudarEndereco, enderecoAtual } from './EnderecoDoNavegador';
import { registroDaTelaNoEndereco } from './Rotas';
import { itensDaEntrega, conferir, descricaoDoRecebido, erroDaConferencia, quantidadeBr, textoDoItem, type ListaDaEntrega } from './RecebimentoItens';
import { lerLotes, gravarLote, encerrarLotes, marcarChegadasDoLote, enviarFotosDoRecebimento, erroDasFotos, nomesDoCnpj } from './RecebimentoLotesDados';
import { lotesDaEntrega, listaComFalta, totalDosLotes, totalComLotes, nfsJuntas, textoDosLotes, erroDoParcial, erroDoParcialSemItens, itensDoLote, recebidoPorPosicao,
  fraseDaLinhaComLotes, textoDaDivergenciaComLotes, divergenciaCompletaComLotes, itensParaOHistoricoComLotes, resumoDosLotes, type Lote, type ItemComFalta } from './RecebimentoLotes';
import { SEM_NF, ehSemNf, ehNumeroZerado, erroDoNumeroDaNf, numeroParaGravar, rotuloDaNf } from './RecebimentoNf';
import { CampoFotosDoRecebimento, AvisoDosLotes, BarraDaFila, FaixaDaChave, folhaDaLinha, BarraDasMarcadas, FaixaDaSequencia } from './RecebimentoFilaTela';
import { filtroDaFilaValido, ordemDaFilaValida, lerChaveDaNfe, pareceChaveErrada, linhasDaChave, passaNoFiltro, combinaComABusca, ordenarLinhas, contarFiltros, estaAtrasada, motivoQueNaoRecebeJuntos, type DadosDaLinha } from './RecebimentoFila';
import { destinoDaCompra, destinoDoItem, esperasDoItem, textoDoDestino, type DestinoDaCompra, type EsperaDoPedido } from './RecebimentoDestino';
import { lerSetoresDasOps, setoresDoPedido } from './RecebimentoDestinoDados';
import { etiquetasDaEntrega, imprimirEtiquetas } from './RecebimentoEtiquetas';
import { RecebidosDoDia } from './RecebidosDoDiaTela';
import { intervaloVisivel } from './IntervaloVisivel';
import { imprimirListasDeConferencia } from './RecebimentoImpressao';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { mostrarAviso } from './Feedback';
import { lerUnidades, idsDosItens, lerItensComSerial } from './RecebimentoItensDados';
import { lerComprovantesDaNota } from './RecebimentoNotaSemPedidoDados';
import { jaRecebidaComEssaNota, rascunhoDoNovoRegistro, motivoDaNotaSemPedido, type ComprovanteDaNota } from './RecebimentoNotaSemPedido';
import { itensComSerial, textoDosSeriaisDoRecebimento } from './RecebimentoSeriais';
import { formatarCnpj } from './Empresas';
import { ConferenciaDeItens, AvisosDaLista, ModalVerPedido, ResumoDosItensNaLinha, quantidadeParaCampo, paraQuemE } from './RecebimentoItensTela';
import type { UsuarioLogado } from './UsuarioLogado';
import type { PedidoCompra } from './PedidoCompraTipo';
import { avisarPcpQueACompraChegou } from './PendenciaProntaDados';

/** 4.5 do PLANO_PCP.md (23/12/2026): a compra chegou inteira, então a pendência da OP ligada fica pronta para o PCP liberar e ele é avisado. O aviso nunca desfaz nem trava o
 *  recebimento (já gravado): se não sair, a falha é dita em vermelho. Só avisa quando o pedido VIROU "Recebido"; o recebimento de um fornecedor só, com outros ainda por chegar, não avisa. */
async function avisarPcpDaCompra(pedido: PedidoCompra, usuario: UsuarioLogado) {
  try {
    const r = await avisarPcpQueACompraChegou(pedido, usuario);
    if (r.erro) mostrarAviso(`O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para liberar: ${r.erro}`, 'erro');
    else if (r.semHistorico) mostrarAviso(`O PCP foi avisado, mas a linha não entrou no andamento da OP (${r.semHistorico}).`, 'atencao');
  } catch (e) {
    mostrarAviso(`O recebimento foi registrado, mas não foi possível avisar o PCP de que a pendência da OP está pronta para liberar (${String((e as { message?: string })?.message || e)}).`, 'erro');
  }
}


const TIPOS_MANIFESTO = ['Recebimento','Envio','Transferencia'];
const TIPOS_MERCADORIA = ['Equipamento','Pecas','Materiais','Documentos','Outros'];

const FORM_VAZIO = {
  tipo: 'Recebimento', data: hojeISO(),
  remetente: '', destinatario: '', tipo_mercadoria: 'Equipamento',
  descricao: '', quantidade: '', peso: '', nf_referencia: '', veiculo_placa: '', observacoes: '',
  pedido_compra_id: '',
  seriais: '', volume: '', nf_conferida: false,
};

// ─── Relatório de Movimentação (IN/OUT) por Período e Tipo ───────────────────
function RelatorioLogistica() {
  const [de, setDe]     = useState(() => { const d = new Date(); d.setDate(d.getDate()-30); return diaISO(d); });
  const [ate, setAte]   = useState(() => hojeISO());
  const [tipo, setTipo] = useState('Todos');
  const [dados, setDados] = useState<Livre[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => { buscar(); }, []);

  const buscar = async () => {
    setCarregando(true);
    let q = supabase.from('logistica_manifestos').select('*')
      .gte('data', de).lte('data', ate).order('data', { ascending: false });
    if (tipo !== 'Todos') q = q.eq('tipo', tipo);
    const { data, error } = await q;
    setErro(error?.message || '');   // leitura recusada nunca vale como "nada no período"
    setDados(data || []);
    setCarregando(false);
  };

  const recebimentos   = dados.filter(m => m.tipo === 'Recebimento');
  const envios         = dados.filter(m => m.tipo === 'Envio');
  const transferencias = dados.filter(m => m.tipo === 'Transferencia');
  const somaQtd  = (lista: Livre[]) => lista.reduce((a: number,m)=>a+(Number(m.quantidade)||0),0);
  const somaPeso = (lista: Livre[]) => lista.reduce((a: number,m)=>a+(Number(m.peso)||0),0);
  const saldoQtd = somaQtd(recebimentos) - somaQtd(envios);

  // Agrupado por tipo de mercadoria
  const porMercadoria: Record<string, Livre> = dados.reduce((acc: Record<string, Livre>, m) => {
    const k = m.tipo_mercadoria || 'Outros';
    if (!acc[k]) acc[k] = { in:0, out:0, transf:0, qtdIn:0, qtdOut:0 };
    if (m.tipo === 'Recebimento')       { acc[k].in++;    acc[k].qtdIn  += Number(m.quantidade)||0; }
    else if (m.tipo === 'Envio')        { acc[k].out++;   acc[k].qtdOut += Number(m.quantidade)||0; }
    else if (m.tipo === 'Transferencia') acc[k].transf++;
    return acc;
  }, {});

  return (
    <div className="acn-log-relatorio">
          {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={buscar}>Tentar de novo</Botao>}>Não foi possível ler as movimentações ({erro}). Isso não quer dizer que não houve nenhuma.</Faixa>}
          <div className="acn-filtros acn-filtros-campos">
            <div className="form-group">
              <label className="acn-label">De</label>
              <input type="date" className="acn-input" value={de} onChange={e=>setDe(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label">Até</label>
              <input type="date" className="acn-input" value={ate} onChange={e=>setAte(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="acn-label">Tipo</label>
              <select className="acn-input" value={tipo} onChange={e=>setTipo(e.target.value)}>
                <option value="Todos">Todos</option>
                {TIPOS_MANIFESTO.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Botao variante="primario" onClick={buscar}>Filtrar</Botao>
          </div>

      <BlocoVn titulo="Totais do Período">
          <DadosVn dados={[
            { rotulo: 'Recebimentos (IN)', valor: <Total carregando={carregando} erro={!!erro} v={recebimentos.length} sub={`${somaQtd(recebimentos)} un. · ${somaPeso(recebimentos).toFixed(1)} kg`} /> },
            { rotulo: 'Envios (OUT)', valor: <Total carregando={carregando} erro={!!erro} v={envios.length} sub={`${somaQtd(envios)} un. · ${somaPeso(envios).toFixed(1)} kg`} /> },
            { rotulo: 'Transferências', valor: <Total carregando={carregando} erro={!!erro} v={transferencias.length} sub={`${somaQtd(transferencias)} un.`} /> },
            { rotulo: 'Saldo (IN − OUT)', valor: <Total carregando={carregando} erro={!!erro} v={`${saldoQtd >= 0 ? '+' : ''}${saldoQtd}`} sub="unidades" />, tom: !carregando && !erro && saldoQtd < 0 ? 'ruim' : undefined },
            { rotulo: 'Total de Movimentos', valor: <Total carregando={carregando} erro={!!erro} v={dados.length} sub={`${de.split('-').reverse().join('/')} a ${ate.split('-').reverse().join('/')}`} /> },
          ]} />
      </BlocoVn>

      <BlocoVn titulo="Por Tipo de Mercadoria">
        <div className="acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> : erro ? null : Object.keys(porMercadoria).length === 0 ? (
            <div className="acn-empty">Nenhuma movimentação no período.</div>
          ) : (
            <table className="acn-tabela">
              <thead><tr><th>Mercadoria</th><th>Recebimentos</th><th>Qtd. Recebida</th><th>Envios</th><th>Qtd. Enviada</th><th>Transferências</th></tr></thead>
              <tbody>
                {Object.entries(porMercadoria).map(([k,v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td className="acn-num acn-forte">{v.in}</td>
                    <td className="acn-num">{v.qtdIn} un.</td>
                    <td className="acn-num acn-forte">{v.out}</td>
                    <td className="acn-num">{v.qtdOut} un.</td>
                    <td className="acn-num acn-forte">{v.transf}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>

      <BlocoVn titulo={erro ? 'Movimentos do Período' : `Movimentos do Período (${dados.length})`}>
        <div className="acn-rolagem">
          {carregando ? <div className="acn-empty">Carregando...</div> : erro ? null : dados.length === 0 ? (
            <div className="acn-empty">Nenhuma movimentação no período.</div>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Data</th><th>Tipo</th><th>Remetente</th><th>Destinatário</th><th>Mercadoria</th><th>Qtd</th></tr></thead>
              <tbody>
                {dados.map(m => (
                  <tr key={m.id}>
                    <td className="acn-num">{fmtDt(m.data)}</td>
                    <td><SeloTipo tipo={m.tipo} /></td>
                    <td>{m.remetente}</td>
                    <td>{m.destinatario || '—'}</td>
                    <td className="acn-texto-longo acn-texto-medio">{m.tipo_mercadoria}: {m.descricao}</td>
                    <td className="acn-num">{m.quantidade || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </BlocoVn>
    </div>
  );
}
const Total = ({ v, sub, carregando, erro }: { v: number | string; sub: string; carregando: boolean; erro: boolean }) => <>{carregando ? '...' : erro ? '—' : v}<small className="acn-log-sub">{erro && !carregando ? 'não lido' : sub}</small></>;

// ─── Recebimento de Compras — pedidos com status_compra='Comprado' aguardando
// chegada física. O comprador já preencheu fornecedor/valor/prazo lá em
// ComprasTab; aqui a Logística preenche o que só se sabe ao receber (NF real,
// data de chegada, quantidade recebida, divergência) — usa os campos
// numero_nf/data_recebimento_real/quantidade_recebida/tem_divergencia que já
// existiam em pcp_pedidos_compra mas nunca eram gravados por nenhuma tela.
// 17/11/2026 (entrega por fornecedor, etapa E2; decidido com o usuário): o pedido com mais de um fornecedor vencedor é recebido
// UM FORNECEDOR POR VEZ — cada um com a sua NF, o seu dia e a sua quantidade — e só vira "Recebido" quando todos foram recebidos
// (ComprasEntregas.ts: receberEntrega / atualizarPedidoAposRecebimento). Pedido de um fornecedor só: igual a antes. ──
const VAZIO_RECEBIMENTO = {
  numero_nf: '', data_recebimento_real: hojeISO(),
  quantidade_recebida: '', confere: true, observacoes: '', seriais: '', volume: '',
};

// Janela de recebimento de um pedido de compra (NF, data, quantidade, seriais,
// volume e conferência). Usada no painel "Aguardando Recebimento" daqui e ao
// arrastar um card para "Recebido" no kanban de Compras — o mesmo registro
// (manifesto + fechamento + liberação do faturamento) nos dois caminhos.
// `entrega` (opcional): o fornecedor da linha clicada na Logística; sem ela, e com mais de um fornecedor a receber, a janela pergunta qual (arrastar do Compras).
// 11/12/2026 (melhorias de média prioridade, item 6): `diaInicial` e `sequencia` = recebimento em sequência de várias linhas com a mesma NF (a NF e o dia
// do pedido anterior já vêm preenchidos; cada pedido confere os seus itens como sempre).
export function ModalReceberPedido({ pedido: pedidoRecebido, entrega: entregaInicial, currentUser, onClose, onFeito, nfInicial, diaInicial, sequencia }: { pedido: PedidoCompra; entrega?: Entrega | null; currentUser: UsuarioLogado; onClose: () => void; onFeito?: (r: ResultadoDoRecebimentoNaTela) => void | Promise<void>; nfInicial?: string | null; diaInicial?: string | null; sequencia?: { posicao: number; total: number; feitos: string[] } | null }) {
  // O pedido que chega aqui pode ser uma linha PARCIAL de uma lista: a tela "Aguardando Recebimento" lia só
  // algumas colunas, sem o vínculo com o item de estoque e sem a quantidade comprada. Resultado (pedido PC-FU6DS9,
  // 29/09/2026): a janela abria com a quantidade PEDIDA (9) em vez da COMPRADA (10) e, ao confirmar, o crédito no
  // estoque saía em silêncio ("não se aplica") — o pedido ficava Recebido e o saldo, parado. Por isso a janela
  // lê o pedido inteiro ao abrir e de novo ao confirmar, qualquer que seja quem a chamou.
  const [pedido, setPedido] = useState(pedidoRecebido);
  const tocouQtd = useRef(false);
  const numOrNull = (v: unknown) => v === '' || v == null ? null : parseFloat(String(v).replace(',', '.'));
  // as entregas de cada fornecedor (compras_entregas): leitura recusada trava a confirmação, nunca vale como "sem entregas" (o pedido cairia como um fornecedor só)
  const [linhas, setLinhas] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [carregou, setCarregou] = useState(false);
  const [chave, setChave] = useState<string | null>(entregaInicial ? chaveDaEntrega(entregaInicial) : null);
  // vem preenchido com o que o Compras COMPROU (caixa fechada, lote mínimo),
  // não com o que a requisição pediu — é o que se espera ver chegar. Pedido
  // antigo, sem quantidade_comprada, cai no pedido como antes (25/09/2026).
  const esperadoDoPedido = pedido?.quantidade_comprada ?? pedido?.quantidade;
  // 11/12/2026: a chave da DANFE lida na fila já traz o número da NF
  // o dia vem de hoje (lido ao abrir a janela, não ao carregar o sistema) ou do pedido anterior da sequência
  const [form, setForm] = useState({ ...VAZIO_RECEBIMENTO, data_recebimento_real: diaInicial || hojeISO(), numero_nf: nfInicial && !ehSemNf(nfInicial) ? String(nfInicial) : '', quantidade_recebida: esperadoDoPedido != null ? String(esperadoDoPedido) : '' });
  const [salvando, setSalvando] = useState(false);
  // E7 (09/12/2026): a nota de entrada já guardada que quem recebe escolheu (opcional; sem escolha o número digitado é procurado sozinho depois)
  const [notaEscolhida, setNotaEscolhida] = useState<Candidata | null>(null);
  // 14/12/2026 (pedido do Matheus): zeros não são número de nota; quem não tem o número marca esta caixa e grava "SEM NF" (RecebimentoNf.ts)
  const [semNf, setSemNf] = useState(() => ehSemNf(nfInicial));
  const nfInformada = numeroParaGravar(form.numero_nf, semNf);
  // 11/12/2026 (pedido do Matheus: "poder dar um recebimento mais assertivo"): a conferência é ITEM A ITEM. A unidade de cada item vem do cadastro
  // (a lista do pedido não a guarda); `digitado` é o que chegou de cada item, pela posição na lista; a divergência é marcada sozinha quando um item não bate.
  const [unidades, setUnidades] = useState<Map<string, string>>(new Map());
  const [erroUnidades, setErroUnidades] = useState('');
  const [digitado, setDigitado] = useState<Record<number, string>>({});
  const marcouDivergenciaSozinha = useRef(false);
  // 11/12/2026 (decisões do Matheus): "Chegou parte, o resto vem depois" grava um LOTE (o que chegou entra no estoque e no comprovante, sem divergência)
  // e o próximo recebimento começa pelo que falta; as fotos são opcionais e obrigatórias na divergência por avaria ou item trocado.
  // Leitura recusada dos lotes trava a confirmação: sem eles o recebimento pediria de novo o que já chegou e apagaria a NF dos lotes.
  const [parcial, setParcial] = useState(false);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [erroLotes, setErroLotes] = useState('');
  const [fotos, setFotos] = useState<File[]>([]);
  // 11/12/2026 (melhorias de baixa prioridade, item 12; decisão do Matheus): o campo de série por item só aparece nos itens marcados "Tem número de série" no Cadastro de
  // itens, é opcional e só avisa quando a quantidade de séries não bate; o campo geral continua para o que não é do cadastro. Leitura recusada da marca é dita e o campo geral vale.
  const [comSerial, setComSerial] = useState<Set<string>>(new Set());
  const [erroSerial, setErroSerial] = useState('');
  const [seriaisPorItem, setSeriaisPorItem] = useState<Record<number, string>>({});
  const [estoque, setEstoque] = useState(SEM_ESTOQUE_LIDO);
  const [escolhas, setEscolhas] = useState<Record<number, Escolha>>({});

  useEffect(() => {
    if (!pedidoRecebido?.id) return;
    let vivo = true;
    (async () => {
      const [{ data }, ent, lt] = await Promise.all([
        supabase.from('pcp_pedidos_compra').select('*').eq('id', pedidoRecebido.id).maybeSingle(),
        lerEntregas([pedidoRecebido.id]),
        lerLotes([String(pedidoRecebido.id)]),
      ]);
      // a unidade só enfeita a lista: leitura recusada é dita na janela e não trava o recebimento
      const u = await lerUnidades(idsDosItens([data || pedidoRecebido]));
      const s = await lerItensComSerial(idsDosItens([data || pedidoRecebido]));
      const vinc = data && String(data.vinculo_tipo || '').startsWith('estoque') && data.vinculo_id ? [String(data.vinculo_id)] : [];
      const est = await lerEstoqueDoRecebimento(String(pedidoRecebido.id), [...idsDosItens([data || pedidoRecebido]), ...vinc]);
      if (!vivo) return;
      setEstoque(est);
      setComSerial(s.marcados); setErroSerial(s.erro || '');
      if (data) setPedido(data);
      if (ent.erro) setErroEntregas(ent.erro); else setLinhas(ent.linhas);
      if (lt.erro) setErroLotes(lt.erro); else setLotes(lt.lotes);
      setUnidades(u.unidades); setErroUnidades(u.erro || '');
      setCarregou(true);
    })();
    return () => { vivo = false; };
  }, [pedidoRecebido?.id]);

  const todas = entregasDoPedido(pedido, linhas);
  const abertas = abertasDoPedido(todas);
  const varias = carregou && todas.length > 1;
  const escolhida = (chave && abertas.find((e) => chaveDaEntrega(e) === chave)) || (abertas.length === 1 ? abertas[0] : null);
  const itensDela = varias && escolhida?.itens?.length ? itensComPosicao(pedido).filter((i) => escolhida.itens!.includes(i.indice)) : [];
  const jaRecebidas = varias ? todas.filter((e) => e.situacao === 'recebida') : [];
  const outrasAbertas = varias && escolhida ? abertas.filter((e) => chaveDaEntrega(e) !== chaveDaEntrega(escolhida)) : [];
  // com vários fornecedores, o esperado é o do fornecedor escolhido; com um só, o do pedido, como sempre foi
  const esperado = (varias ? (escolhida ? esperadoDaEntrega(pedido, escolhida) : null) : esperadoDoPedido) as number | string | null | undefined;

  // os itens que devem chegar nesta entrega (só os do fornecedor escolhido; pedido de um fornecedor só = o pedido inteiro). Pedido sem lista de itens: um número só, como sempre foi.
  const lista: ListaDaEntrega = carregou && (!varias || escolhida) ? itensDaEntrega(pedido, escolhida, varias, unidades) : { itens: [], perdidas: [], semDivisao: false };
  // 11/12/2026 (recebimento parcial): os lotes que já chegaram desta entrega; com eles, o esperado de cada item é o que FALTA
  const entregaDosLotes = escolhida || { cotacao_id: (pedido.vencedora_id as string | null | undefined) ?? null, fornecedor: String(pedido.fornecedor || '') };
  const lotesDela: Lote[] = carregou && (!varias || escolhida) ? lotesDaEntrega(lotes, String(pedido.id), entregaDosLotes, varias) : [];
  const listaAgora: ListaDaEntrega = { ...lista, itens: listaComFalta(lista.itens, lotesDela) };
  const usaItens = listaAgora.itens.length > 0;
  const conf = conferir(listaAgora.itens, digitado);
  const temDiferenca = usaItens && conf.diferentes.length > 0;
  // pedido sem lista de itens: um número só, também descontado do que os lotes trouxeram
  const esperadoAgora = esperado != null && esperado !== '' && lotesDela.length ? Math.max(0, (Math.round(Number(esperado) * 1000) - Math.round(totalDosLotes(lotesDela) * 1000)) / 1000) : esperado;
  // avaria ou item trocado: divergência sem diferença de quantidade (a foto é obrigatória). Pedido sem lista: a diferença é a do número único.
  const qtdUnica = numOrNull(form.quantidade_recebida);
  const diferencaSemItens = !usaItens && esperadoAgora != null && esperadoAgora !== '' && qtdUnica != null && Number.isFinite(qtdUnica)
    && Math.round(qtdUnica * 1000) !== Math.round(Number(esperadoAgora) * 1000);
  const avaria = !form.confere && !parcial && !temDiferenca && !diferencaSemItens;
  const erroDoLote = !parcial ? '' : usaItens ? erroDoParcial(conf)
    : erroDoParcialSemItens(numOrNull(form.quantidade_recebida), esperadoAgora == null || esperadoAgora === '' ? null : Number(esperadoAgora));
  // os itens da lista que levam série e o texto do comprovante (uma linha por item com série, depois o campo geral)
  const itensDeSerie = itensComSerial(listaAgora.itens, comSerial);
  const seriaisDoComprovante = () => textoDosSeriaisDoRecebimento(itensDeSerie.map((i) => ({ nome: i.nome, seriais: seriaisPorItem[i.indice] || '' })), form.seriais);
  // 5.13 (23/12/2026): o que este recebimento põe no estoque. Na avaria ou item trocado (divergência sem diferença de quantidade) nada entra.
  const parteDoEstoque = usaItens && !lista.semDivisao ? '' : String(entregaDosLotes.cotacao_id ?? '');
  const itemDaReposicao = String(pedido.vinculo_tipo || '').startsWith('estoque') && pedido.vinculo_id ? String(pedido.vinculo_id) : null;
  const linhasDoEstoque = !carregou || (varias && !escolhida) || avaria ? [] : resolver(linhasDaEntrada({
    itens: conf.linhas.map((l) => ({ indice: l.item.indice, nome: l.item.nome, itemId: l.item.itemId, recebido: l.recebido })),
    dosLotes: recebidoPorPosicao(lotesDela),
    semLista: usaItens ? null : { nome: String(pedido.descricao_material || 'Material'), total: totalDosLotes(lotesDela) + (Number(qtdUnica) || 0), agora: Number(qtdUnica) || 0 },
    itemDaReposicao,
  }), parteDoEstoque, estoque.anteriores, estoque.ultimoFator, escolhas, parcial);
  const escolherNoEstoque = async (indice: number, escolha: Escolha) => {
    setEscolhas((e) => ({ ...e, [indice]: { ...e[indice], ...escolha } }));
    if (escolha.itemId && !estoque.itens.has(escolha.itemId)) {
      const lido = await lerItensDoEstoque([escolha.itemId]);
      if (lido.erro) { alert('Não foi possível ler o item escolhido: ' + lido.erro); return; }
      setEstoque((a) => ({ ...a, itens: new Map([...a.itens, ...lido.itens.map((i) => [i.id, i] as const)]) }));
    }
  };
  const preencherComOComprado = () => setDigitado(Object.fromEntries(listaAgora.itens.map((i) => [i.indice, quantidadeParaCampo(i.esperado)])));
  // a lista muda quando o pedido termina de ser lido ou quando se escolhe outro fornecedor: volta ao comprado (a unidade chegar depois não apaga o que foi digitado)
  const chaveDaLista = `${pedido?.id}|${escolhida ? chaveDaEntrega(escolhida) : ''}|${listaAgora.itens.map((i) => `${i.indice}:${i.esperado}`).join(',')}`;
  useEffect(() => { preencherComOComprado(); }, [chaveDaLista]);
  // decidido com o Matheus em 11/12/2026: item que chega a menos, a mais ou não chega é divergência, como sempre foi; a janela a marca sozinha
  // (e desmarca, se tudo voltar a bater e ninguém tiver escolhido à mão). "Confere" continua possível, com pergunta antes de gravar.
  useEffect(() => {
    if (temDiferenca && form.confere) { marcouDivergenciaSozinha.current = true; setForm((f) => ({ ...f, confere: false })); }
    else if (!temDiferenca && !form.confere && marcouDivergenciaSozinha.current) { marcouDivergenciaSozinha.current = false; setForm((f) => ({ ...f, confere: true })); }
  }, [temDiferenca]);

  // só troca o número se a pessoa ainda não digitou nada
  useEffect(() => {
    if (!carregou || tocouQtd.current) return;
    setForm(f => ({ ...f, quantidade_recebida: esperadoAgora != null && esperadoAgora !== '' && !(varias && Number(esperadoAgora) <= 0) ? String(esperadoAgora) : '' }));
  }, [carregou, pedido?.id, esperadoAgora, varias, escolhida ? chaveDaEntrega(escolhida) : '']);

  // Mesmo padrão de notificarCriadorPedido (ComprasTab.tsx) / notificarCriadorFrete
  // (FretesPanel acima) — avisa quem fez a compra que a divergência precisa ser resolvida.
  const notificarComprador = async (pedido: PedidoCompra, mensagem: string) => {
    try {
      if (!pedido.criado_por) return;
      const { data: criador } = await supabase.from('auth_usuarios').select('id, nome').eq('email', pedido.criado_por).maybeSingle();
      if (!criador) return;
      await supabase.from('mencoes').insert({
        mencionado_id: String(criador.id), mencionado_nome: criador.nome,
        mencionante_id: String(currentUser?.id || ''), mencionante_nome: currentUser?.nome || '',
        contexto: 'compra_aprovacao', contexto_id: String(pedido.id),
        contexto_descricao: `Pedido ${pedido.numero_pedido}`,
        campo: 'recebimento', texto_trecho: mensagem,
        aba_destino: 'compras', lida: false, criado_em: new Date().toISOString(),
      });
    } catch (e) { console.warn('Falha ao notificar comprador:', e); }
  };

  // as fotos sobem ANTES de gravar: devolve os valores, ou null quando a pessoa desistiu (ou a foto obrigatória não subiu)
  const subirFotos = async (): Promise<string[] | null> => {
    if (!fotos.length) return [];
    const r = await enviarFotosDoRecebimento(fotos);
    if (r.falhas.length) {
      if (avaria && !r.valores.length) { alert('Nenhuma foto foi enviada:\n\n' + r.falhas.join('\n') + '\n\nNa divergência por avaria a foto é obrigatória. Nada foi salvo; tente de novo.'); return null; }
      if (!await confirmar('Estas fotos NÃO foram enviadas:\n\n' + r.falhas.join('\n') + '\n\nSalvar o recebimento mesmo assim, sem elas?')) return null;
    }
    return r.valores;
  };

  // 5.13: toda compra de item soma no saldo (o banco só põe o que ainda não tinha entrado). Devolve o texto para a pessoa, ou '' quando não há o que dizer.
  const creditarNoEstoque = async (): Promise<string> => {
    const r = await receberNoEstoque(String(pedido.id), parteDoEstoque, linhasDoEstoque, currentUser);
    if (r.erro) return 'Recebimento registrado, mas não foi possível dar entrada no estoque: ' + r.erro + ' Faça a entrada pela tela do Estoque.';
    return textoDaEntrada(linhasDoEstoque, r.retorno);
  };

  // E7: liga a nota escolhida a este fornecedor do pedido (nunca trava nem desfaz o recebimento; devolve o texto do aviso)
  const ligarNotaEscolhida = async (cotacao: string | null, nomeDoFornecedor: string): Promise<string> => {
    if (!notaEscolhida || !podeConferirNotasDoPedido(currentUser)) return '';
    try {
      const l = await ligarNotaAoPedido(pedido.id, cotacao, notaEscolhida.chave, currentUser, { numeroPedido: pedido.numero_pedido ?? null, fornecedor: nomeDoFornecedor, numeroNota: notaEscolhida.numero });
      return l.ok ? [avisoDoRecebimento({ situacao: l.situacao, diferenca_pct: l.diferencaPct, tolerancia_pct: l.toleranciaPct, numero: notaEscolhida.numero }), ...l.avisos].filter(Boolean).join(' ')
        : `Não foi possível ligar a nota ${notaEscolhida.numero ?? ''} ao pedido: ${l.erro} O recebimento foi registrado; ligue a nota depois, na visão "Pedidos" das Notas de entrada.`;
    } catch (e) { console.warn('Falha ao ligar a nota de entrada ao pedido:', e); return ''; }
  };

  // lê de novo as entregas e os lotes antes de gravar: outra pessoa pode ter recebido este fornecedor, ou registrado outro lote, desde que a janela abriu
  const conferirAntesDeGravar = async (nomeDoFornecedor: string): Promise<{ alvo: Entrega | null } | null> => {
    const [fresco, ltFresco] = await Promise.all([lerEntregas([pedido.id]), lerLotes([String(pedido.id)])]);
    if (fresco.erro || ltFresco.erro) { alert('Não foi possível conferir a entrega antes de gravar (' + (fresco.erro || ltFresco.erro) + '). Nada foi salvo.'); return null; }
    const abertasAgora = abertasDoPedido(entregasDoPedido(pedido, fresco.linhas));
    const alvo = varias ? abertasAgora.find((e) => escolhida && chaveDaEntrega(e) === chaveDaEntrega(escolhida)) : (abertasAgora[0] || null);
    if (varias && !alvo) { alert(`O recebimento de ${nomeDoFornecedor} já foi registrado por outra pessoa. Atualize a tela. Nada foi salvo.`); return null; }
    const idsAgora = lotesDaEntrega(ltFresco.lotes, String(pedido.id), alvo || entregaDosLotes, varias).map((l) => l.id).sort().join(',');
    if (idsAgora !== lotesDela.map((l) => l.id).sort().join(',')) { alert('Outro lote desta entrega foi registrado enquanto a janela estava aberta. Nada foi salvo: feche a janela e abra de novo.'); return null; }
    return { alvo: alvo || null };
  };

  // 11/12/2026: "Chegou parte, o resto vem depois" — grava o lote, o comprovante, o histórico, o estoque e a chegada para a Engenharia; a entrega e o pedido não mudam
  const gravarLoteParcial = async () => {
    if (erroDoLote) { alert(erroDoLote); return; }
    setSalvando(true);
    const nomeDoFornecedor = varias && escolhida ? escolhida.fornecedor : (pedido.fornecedor || 'Fornecedor');
    const quantidadeDoLote = Number(usaItens ? conf.total : numOrNull(form.quantidade_recebida));
    const nf = nfInformada;
    const conferido = await conferirAntesDeGravar(nomeDoFornecedor);
    if (!conferido) { setSalvando(false); return; }
    const fotosGravadas = await subirFotos();
    if (fotosGravadas === null) { setSalvando(false); return; }
    const cotacaoDoLote = String(conferido.alvo?.cotacao_id ?? escolhida?.cotacao_id ?? (!varias ? pedido.vencedora_id : null) ?? '') || null;
    const g = await gravarLote({
      pedido_id: String(pedido.id), cotacao_id: cotacaoDoLote, fornecedor: nomeDoFornecedor, numero_nf: nf, dia: form.data_recebimento_real,
      itens: usaItens ? itensDoLote(conf) : [], quantidade: quantidadeDoLote, observacoes: form.observacoes.trim() || null, fotos: fotosGravadas,
    }, currentUser);
    if (g.erro || !g.lote) { alert('O lote NÃO foi registrado: ' + (g.erro || 'sem resposta do banco') + '. Nada foi salvo.'); setSalvando(false); return; }
    const todos = [...lotesDela, g.lote];
    // o que ainda falta, para o comprovante, o histórico e o aviso
    const faltaTexto = usaItens
      ? listaComFalta(lista.itens, todos).filter((i) => i.esperado > 0).map((i) => textoDoItem(i, i.esperado)).join('; ')
      : esperado != null && esperado !== '' ? quantidadeBr(Math.max(0, (Math.round(Number(esperado) * 1000) - Math.round(totalDosLotes(todos) * 1000)) / 1000)) : '';
    const avisos: string[] = [];
    const { error: errManifesto } = await supabase.from('logistica_manifestos').insert([{
      tipo: 'Recebimento', data: form.data_recebimento_real, remetente: nomeDoFornecedor, destinatario: 'ACN Sinal Verde', tipo_mercadoria: 'Materiais',
      descricao: `Lote parcial: ${(usaItens ? itensDoLote(conf).map((i) => `${quantidadeBr(i.recebido)}× ${i.nome}`).join('; ') : pedido.descricao_material) || ''}`,
      quantidade: quantidadeDoLote, nf_referencia: nf,
      observacoes: [`Lote parcial: o resto ainda vem${faltaTexto ? ` (falta: ${faltaTexto})` : ''}.`, form.observacoes.trim()].filter(Boolean).join(' '),
      pedido_compra_id: pedido.id, seriais: seriaisDoComprovante() || null, volume: numOrNull(form.volume), nf_conferida: true, fotos: fotosGravadas,
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    }]);
    if (errManifesto) avisos.push('O lote foi registrado, mas o comprovante (manifesto) não foi salvo: ' + errManifesto.message + '. Registre-o pelo "+ Novo Registro".');
    const noHistorico = await registrarHistorico(pedido.id, registroDoRecebimento({
      confere: true, fechou: false, fornecedor: nomeDoFornecedor, varias, faltam: [], numeroNf: nf, dia: form.data_recebimento_real, quantidade: quantidadeDoLote,
      itens: usaItens ? itensParaOHistoricoComLotes(conf) : undefined, quemNome: currentUser?.nome || null, quemEmail: currentUser?.email || null, caminho: 'janela',
      parcial: { falta: faltaTexto, loteId: g.lote.id },
    }), currentUser);
    if (!noHistorico) avisos.push('O lote foi registrado, mas NÃO entrou no histórico da requisição no Compras. Avise o Compras.');
    // decisão do Matheus: o lote conta como "chegou" para a Engenharia (a mesma marcação da "Chegada de itens"; o banco libera e avisa)
    const temLista = Array.isArray(pedido.itens) && pedido.itens.length > 0;
    if (usaItens || !temLista) {
      const chegou = usaItens ? recebidoPorPosicao(todos) : new Map([[0, totalDosLotes(todos)]]);
      const { data: pedidoInteiro } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', pedido.id).maybeSingle();
      const erroCh = await marcarChegadasDoLote((pedidoInteiro || pedido) as PedidoCompra, chegou, currentUser);
      if (erroCh) avisos.push('A Engenharia não foi avisada da chegada destes itens (' + erroCh + '). Marque pela "Chegada de itens".');
    }
    const doEstoque = await creditarNoEstoque();
    if (doEstoque) avisos.push(doEstoque);
    const daNota = await ligarNotaEscolhida(cotacaoDoLote, nomeDoFornecedor);
    if (daNota) avisos.push(daNota);
    setSalvando(false);
    if (avisos.length) alert(avisos.join('\n\n'));
    mostrarAviso(`Lote parcial de ${nomeDoFornecedor} registrado (${rotuloDaNf(nf)}). A linha continua na fila com o que falta${faltaTexto ? `: ${faltaTexto}` : ''}.`, 'ok');
    onFeito?.({ confere: true, fechou: false, fornecedor: nomeDoFornecedor, varias, faltam: [], nf, dia: form.data_recebimento_real });
  };

  const confirmarRecebimento = async () => {
    const erroNf = erroDoNumeroDaNf(form.numero_nf, semNf); if (erroNf) { alert(erroNf); return; }
    if (erroEntregas) { alert('Não foi possível ler o fornecedor de cada entrega (' + erroEntregas + '). Feche a janela e tente de novo.'); return; }
    if (varias && !escolhida) { alert('Escolha o fornecedor que está sendo recebido.'); return; }
    if (erroLotes) { alert('Não foi possível ler os lotes que já chegaram desta entrega (' + erroLotes + '). Sem eles o recebimento somaria errado: feche a janela e tente de novo.'); return; }
    const erroF = erroDasFotos(fotos); if (erroF) { alert(erroF); return; }
    if (avaria && !fotos.length) { alert('Divergência por avaria ou item trocado: anexe pelo menos uma foto do que chegou.'); return; }
    const erroE = erroDaEntrada(linhasDoEstoque, estoque.erro); if (erroE) { alert(erroE); return; }
    if (parcial) { await gravarLoteParcial(); return; }
    if (usaItens) { const falta = erroDaConferencia(conf); if (falta) { alert(falta); return; } }
    // com item que não bateu, a divergência já está escrita item a item; sem, a pessoa diz o que houve (avaria, item trocado)
    if (!form.confere && !temDiferenca && !form.observacoes.trim()) { alert('Descreva a divergência.'); return; }
    if (form.confere && temDiferenca) {
      const estoque = String(pedido.vinculo_tipo || '').startsWith('estoque');
      const ok = await confirmar(`A quantidade não bate com o comprado:\n${conf.diferentes.map(fraseDaLinhaComLotes).join('\n')}\n\nConfirmar como CONFERIDO mesmo assim? `
        + (estoque ? 'O estoque recebe o que chegou e, se o saldo continuar baixo, o sistema pede o restante sozinho.' : 'A entrega fecha com essa quantidade e o Compras não recebe pendência de divergência.'));
      if (!ok) return;
    }
    setSalvando(true);
    const agora = new Date().toISOString();
    const nomeDoFornecedor = varias && escolhida ? escolhida.fornecedor : (pedido.fornecedor || 'Fornecedor');
    // com a lista de itens, o total é a soma do que chegou de cada um (antes era um número só para o pedido inteiro)
    const quantidade = usaItens ? conf.total : numOrNull(form.quantidade_recebida);
    // 11/12/2026 (recebimento parcial): com lotes antes, a entrega leva a SOMA (lotes + agora) e as NFs juntas; o estoque e o comprovante, só o de agora
    const quantidadeTotal = lotesDela.length ? totalComLotes(lotesDela, quantidade) : quantidade;
    const nfDaEntrega = lotesDela.length ? nfsJuntas(lotesDela, nfInformada) : nfInformada;
    // o que vai para a entrega, para a pendência do Compras e para o histórico: o que não bateu item a item e, depois, o que a pessoa escreveu
    const obs = temDiferenca ? divergenciaCompletaComLotes(conf, form.observacoes) : form.observacoes.trim();
    const obsDaEntrega = [obs, lotesDela.length ? `Lotes anteriores: ${textoDosLotes(lotesDela)}` : ''].filter(Boolean).join(' — ');

    // lê as entregas e os lotes de novo (nada é gravado antes desta conferência)
    const conferido = await conferirAntesDeGravar(nomeDoFornecedor);
    if (!conferido) { setSalvando(false); return; }
    const alvo = conferido.alvo;
    const fotosGravadas = await subirFotos();
    if (fotosGravadas === null) { setSalvando(false); return; }

    // Registra o recebimento como manifesto de Logística também — mesma tabela/
    // fluxo do "+ Novo Registro", garante que ele apareça no Histórico e possa
    // gerar o PDF de comprovante como qualquer outro manifesto.
    const { error: errManifesto } = await supabase.from('logistica_manifestos').insert([{
      tipo: 'Recebimento', data: form.data_recebimento_real,
      remetente: nomeDoFornecedor, destinatario: 'ACN Sinal Verde',
      tipo_mercadoria: 'Materiais', descricao: (usaItens ? descricaoDoRecebido(conf) : varias && itensDela.length ? itensDela.map((i) => i.nome).join(', ') : pedido.descricao_material) || '',
      quantidade,
      nf_referencia: nfInformada,
      observacoes: obs || null,
      pedido_compra_id: pedido.id,
      seriais: seriaisDoComprovante() || null,
      volume: numOrNull(form.volume),
      nf_conferida: form.confere, fotos: fotosGravadas,
      criado_por: currentUser?.email, criado_por_nome: currentUser?.nome,
    }]);
    if (errManifesto) { alert('Erro ao registrar manifesto: ' + errManifesto.message); setSalvando(false); return; }

    // 17/11/2026 (E2): marca o recebimento DESTE fornecedor; quem diz se o pedido está completo é o banco, relido logo depois
    const res = await receberEntrega(pedido, alvo || { id: null, cotacao_id: pedido.vencedora_id || null, fornecedor: nomeDoFornecedor },
      { confere: form.confere, numero_nf: nfDaEntrega, data_recebimento_real: form.data_recebimento_real, quantidade_recebida: quantidadeTotal, observacoes: obsDaEntrega || null, user: currentUser });
    if (res.erro) {
      alert(`O comprovante (manifesto) foi salvo, mas o recebimento de ${nomeDoFornecedor} NÃO foi registrado no pedido: ${res.erro}. Não repita o recebimento; avise o Compras.`);
      setSalvando(false); onFeito?.({ confere: false, fechou: false, erro: true }); return;
    }
    // 5.13: entra o que foi contado, com ou sem diferença de quantidade (na avaria a lista de entrada fica vazia)
    const doEstoque = await creditarNoEstoque();
    const atualizado = await atualizarPedidoAposRecebimento(pedido, res, obsDaEntrega || null);
    if (atualizado.erro) { alert('Recebimento registrado, mas houve erro ao atualizar o pedido de compra: ' + atualizado.erro + (doEstoque ? '\n\n' + doEstoque : '')); setSalvando(false); return; }
    // os lotes somados na entrega conferida nunca contam de novo; com divergência ficam abertos (a entrega também fica, e o próximo recebimento os soma de novo)
    if (form.confere && lotesDela.length) {
      const erroEnc = await encerrarLotes(lotesDela.map((l) => l.id), currentUser);
      if (erroEnc) alert('O recebimento foi registrado, mas os lotes parciais desta entrega não foram encerrados (' + erroEnc + '). Avise o suporte: eles podem aparecer de novo na fila.');
    }

    // 10/12/2026 (pedido do Matheus: quem recebeu tem de aparecer no histórico da requisição, para controle): a linha é escrita AQUI, e não por quem abriu a janela,
    // porque pela Logística (o caminho de todo dia) ninguém a escrevia; só o arrastar do Compras escrevia. Falha não desfaz o recebimento, mas é dita.
    const noHistorico = await registrarHistorico(pedido.id, registroDoRecebimento({
      confere: form.confere, fechou: res.fechouPedido, fornecedor: nomeDoFornecedor, varias, faltam: res.faltam,
      numeroNf: nfDaEntrega, dia: form.data_recebimento_real, quantidade: quantidadeTotal, divergencia: form.confere ? null : obs, itens: usaItens ? itensParaOHistoricoComLotes(conf) : undefined,
      lotesAnteriores: lotesDela.length ? textoDosLotes(lotesDela) : null,
      quemNome: currentUser?.nome || null, quemEmail: currentUser?.email || null, caminho: 'janela',
    }), currentUser);
    if (!noHistorico) alert('O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histórico). Avise o Compras de quem recebeu.');

    // E7 (09/12/2026): liga a nota de entrada a este fornecedor do pedido e confere o valor. NUNCA trava nem desfaz o recebimento: se algo falhar, só avisa no fim.
    let avisoDaNota = '';
    if (podeConferirNotasDoPedido(currentUser)) {
      const cotacao = alvo?.cotacao_id || (!varias ? pedido.vencedora_id : null) || null;
      try {
        if (notaEscolhida) {
          avisoDaNota = await ligarNotaEscolhida(cotacao, nomeDoFornecedor);
        } else {
          const v = await ligarNotasSozinho([pedido.id]);
          if (v.ok && v.ligadas > 0) {
            const c = await lerConferenciaDosPedidos([pedido.id]);
            const linha = c.conferencia?.linhas.find(x => (x.cotacao_id || null) === cotacao);
            const nota = linha?.notas[0];
            avisoDaNota = linha ? avisoDoRecebimento({ situacao: linha.situacao, diferenca_pct: linha.diferenca_pct, tolerancia_pct: linha.tolerancia_pct, numero: nota?.numero ?? null }) : '';
          }
        }
      } catch (e) { console.warn('Falha ao ligar a nota de entrada ao pedido:', e); }
    }

    const doFornecedor = varias ? ` — ${nomeDoFornecedor}` : '';
    if (res.fechouPedido) {
      // Mesmo gate de fechamento/liberação de pagamento já usado no fluxo antigo
      // de "+ Novo Registro" (Fase 3) — sem divergência, libera o faturamento (só quando TODOS os fornecedores foram recebidos).
      const { error: errFat } = await supabase.from('pcp_pedidos_faturamento').update({
        recebimento_confirmado: true, recebimento_confirmado_em: agora, status_faturamento: 'liberado',
      }).eq('pedido_id', pedido.id);
      if (errFat) console.warn('Falha ao atualizar faturamento:', errFat.message);
      await avisarPcpDaCompra(pedido, currentUser);
    } else if (form.confere) {
    } else {
      await supabase.from('demandas_setoriais').insert([{
        setor_destino: 'Compras', numero_opl: pedido.opl || null,
        descricao: `[DIVERGÊNCIA NO RECEBIMENTO] Pedido ${pedido.numero_pedido}${pedido.numero_oc ? ` (${pedido.numero_oc})` : ''} — ${pedido.descricao_material || ''} — Fornecedor: ${nomeDoFornecedor} — ${rotuloDaNf(nfInformada)}: ${obs}`,
        status: 'Pendente', tipo_solicitacao: 'divergencia_recebimento',
        criado_por: currentUser?.email, criado_por_nome: currentUser?.nome, data_abertura: agora,
        logs_demanda: [{ texto: `Divergência no recebimento${varias ? ` (${nomeDoFornecedor})` : ''}: ${obs}`, usuario: currentUser?.nome, hora: agora }],
      }]);
      await notificarComprador(pedido, `⚠️ Divergência no recebimento do pedido ${pedido.numero_pedido}${doFornecedor}: ${obs}`);
    }

    if (doEstoque) alert(doEstoque);

    if (avisoDaNota) alert(avisoDaNota);
    setSalvando(false);
    onFeito?.({ confere: form.confere, fechou: res.fechouPedido, fornecedor: nomeDoFornecedor, varias, faltam: res.faltam, nf: nfInformada, dia: form.data_recebimento_real });
  };


  return (
    <JanelaVn className="acn-rec-modal" tamanho="media" onFechar={() => { if (!salvando) onClose(); }}
      titulo={`Receber Pedido — ${pedido.numero_pedido || pedido.numero_oc || '—'}${varias && escolhida ? ` · ${escolhida.fornecedor}` : ''}`}
      sub={<span className="acn-modal-sub">
          {(varias || usaItens ? nomeDoPedido(pedido) : pedido.descricao_material) || '—'} · Fornecedor: {varias && escolhida ? escolhida.fornecedor : (pedido.fornecedor || '—')}
          {usaItens ? <> · {lista.itens.length} {lista.itens.length === 1 ? 'item' : 'itens'}</> : <> · Qtd pedida: {pedido.quantidade ?? '—'}</>}
          {!usaItens && pedido.quantidade_comprada != null && Number(pedido.quantidade_comprada) !== Number(pedido.quantidade) && (
            <> · <strong className="acn-forte">comprada: {pedido.quantidade_comprada}</strong></>
          )}
          {paraQuemE(pedido) && <> · Para: {paraQuemE(pedido)}</>}
        </span>}
      rodape={<>
          <Botao variante={form.confere || parcial ? 'primario' : 'perigo'} icone={parcial ? mdiTruckDeliveryOutline : form.confere ? mdiCheck : mdiAlertOutline}
            onClick={confirmarRecebimento} disabled={salvando || !carregou || !!erroEntregas || !!erroLotes || (varias && !escolhida)}>
            {salvando ? 'Salvando...' : parcial ? 'Registrar lote parcial' : form.confere ? 'Confirmar Recebimento' : 'Registrar Divergência'}
          </Botao>
          <Botao variante="secundario" onClick={() => onClose()} disabled={salvando}>Cancelar</Botao>
        </>}>
      <div className="acn-rec-corpo acn-form-cheio">
        {sequencia && <FaixaDaSequencia posicao={sequencia.posicao} total={sequencia.total} feitos={sequencia.feitos} />}
        {erroEntregas && (
          <Faixa tom="erro">Não foi possível ler o fornecedor de cada entrega ({erroEntregas}). Sem isso o recebimento não pode ser gravado: feche a janela e tente de novo.</Faixa>
        )}
        {erroLotes && (
          <Faixa tom="erro">Não foi possível ler os lotes que já chegaram desta entrega ({erroLotes}). Sem eles o recebimento pediria de novo o que já chegou: feche a janela e tente de novo.</Faixa>
        )}
        {!carregou && <div className="acn-ajuda">Carregando as entregas do pedido…</div>}
        {/* 17/11/2026 (E2): vários fornecedores — cada um é recebido separado, com a sua NF, o seu dia e a sua quantidade */}
        {varias && abertas.length > 1 && !entregaInicial && (
          <div className="form-group">
            <label className="acn-label">Qual fornecedor está sendo recebido? *</label>
            <select className="acn-input" value={escolhida ? chaveDaEntrega(escolhida) : ''}
              onChange={e => { tocouQtd.current = false; setEscolhas({}); setChave(e.target.value || null); }}>
              <option value="">Escolha o fornecedor…</option>
              {abertas.map((e) => <option key={chaveDaEntrega(e)} value={chaveDaEntrega(e)}>{e.fornecedor} — prevista {dataBr(e.data_prevista)}{e.situacao === 'divergencia' ? ' (com divergência)' : ''}</option>)}
            </select>
          </div>
        )}
        {varias && escolhida && (
          <div className="acn-quadro" data-recebimento-fornecedor={escolhida.fornecedor}>
            <div className="acn-quadro-titulo">Recebimento de um fornecedor do pedido</div>
            <div><strong>{escolhida.fornecedor}</strong> · entrega prevista em {dataBr(escolhida.data_prevista)}</div>
            {jaRecebidas.length > 0 && <div className="acn-ajuda">Já recebidos: {jaRecebidas.map((e) => `${e.fornecedor}${e.data_recebimento_real ? ` (${dataBr(e.data_recebimento_real)})` : ''}`).join(' · ')}</div>}
            {outrasAbertas.length > 0
              ? <div className="acn-ajuda">Depois deste ainda faltam: {outrasAbertas.map((e) => `${e.fornecedor} (${dataBr(e.data_prevista)})`).join(' · ')}. O pedido só vira "Recebido" quando todos forem recebidos.</div>
              : <div className="acn-ajuda">É o último fornecedor a receber: ao confirmar, o pedido vira "Recebido".</div>}
          </div>
        )}
        {/* reposição de estoque: a quantidade abaixo vira saldo na prateleira,
            então vale avisar antes de digitar (ver Estoque.tsx) */}
        {pedido.vinculo_tipo === 'estoque' && (
          <Faixa tom="ok">
            <strong>Reposição de estoque</strong> — {pedido.vinculo_descricao || ''}. A quantidade que chegou entra no saldo do item quando o recebimento
            é conferido. Se chegou menos do que foi comprado, informe o que realmente chegou: a janela marca divergência e nada entra no estoque;
            para dar entrada no que chegou e o sistema pedir o restante sozinho, volte para "Confere com o pedido".
          </Faixa>
        )}
        {/* E7 (09/12/2026): se a nota que chegou com a mercadoria já foi guardada (XML), dá para usar o número dela; senão digita-se como sempre e o sistema a liga quando ela for guardada */}
        {carregou && pedido.status_compra === 'Comprado' && podeConferirNotasDoPedido(currentUser) && (!varias || escolhida) && (
          <NotasDoRecebimento key={`${pedido.id}|${escolhida?.cotacao_id || ''}`} pedidoId={pedido.id} cotacaoId={(escolhida?.cotacao_id || (!varias ? pedido.vencedora_id : null) || null) as string | null} escolhida={notaEscolhida?.chave ?? null}
            onEscolher={n => { setNotaEscolhida(n); if (n?.numero != null) { setSemNf(false); setForm(f => ({ ...f, numero_nf: String(n.numero) })); } }} />
        )}
        <div className="form-row">
          <div className="form-group">
            <label className="acn-label">Número da NF *</label>
            <input className="acn-input" value={semNf ? '' : form.numero_nf} disabled={semNf} aria-label="Número da NF"
              onChange={e => { setNotaEscolhida(null); setForm(f => ({ ...f, numero_nf: e.target.value })); }} placeholder={semNf ? SEM_NF : 'Ex: 004821'} />
            <label className="acn-check acn-rec-semnf">
              <input type="checkbox" checked={semNf} onChange={e => { setSemNf(e.target.checked); if (e.target.checked) setNotaEscolhida(null); }} />
              Chegou sem o número da nota
            </label>
          </div>
          <div className="form-group">
            <label className="acn-label">Data de Recebimento</label>
            <input type="date" className="acn-input" value={form.data_recebimento_real}
              onChange={e => setForm(f => ({ ...f, data_recebimento_real: e.target.value }))} />
          </div>
        </div>
        <AvisoDosLotes lotes={lotesDela} />
        {usaItens && (
          <ConferenciaDeItens lista={listaAgora} conferencia={conf} digitado={digitado} desligado={salvando} erroUnidades={erroUnidades}
            onDigitar={(indice, texto) => setDigitado((d) => ({ ...d, [indice]: texto }))} onRestaurar={preencherComOComprado}
            comSerial={comSerial} seriais={seriaisPorItem} onSeriais={(indice, texto) => setSeriaisPorItem((s) => ({ ...s, [indice]: texto }))} />
        )}
        {!usaItens && carregou && (!varias || escolhida) && <AvisosDaLista lista={lista} />}
        {avaria && <div className="acn-ajuda">Divergência por avaria ou item trocado: nada entra no estoque agora. Entra quando a entrega for recebida como conferida.</div>}
        <EntradaNoEstoque linhas={linhasDoEstoque} itens={estoque.itens} erro={estoque.erro} desligado={salvando} onEscolher={escolherNoEstoque} />
        <div className="form-row">
          {!usaItens && (
            <div className="form-group">
              <label className="acn-label">Quantidade Recebida</label>
              <input type="number" className="acn-input" value={form.quantidade_recebida}
                onChange={e => { tocouQtd.current = true; setForm(f => ({ ...f, quantidade_recebida: e.target.value })); }} />
            </div>
          )}
          <div className="form-group">
            <label className="acn-label">Volume (embalagens)</label>
            <input type="number" className="acn-input" value={form.volume}
              onChange={e => setForm(f => ({ ...f, volume: e.target.value }))} />
          </div>
        </div>
        {erroSerial && <Faixa tom="erro">Não foi possível saber quais itens têm número de série ({erroSerial}): use o campo "Números de Série" abaixo, que vale para qualquer item.</Faixa>}
        <div className="form-group">
          <label className="acn-label">{itensDeSerie.length ? 'Outros números de série (opcional)' : 'Números de Série (opcional)'}</label>
          <input className="acn-input" value={form.seriais}
            placeholder="Ex: SN12345, SN12346..."
            onChange={e => setForm(f => ({ ...f, seriais: e.target.value }))} />
        </div>
        <CampoFotosDoRecebimento fotos={fotos} onMudar={setFotos} obrigatoria={avaria} desligado={salvando} />

        <Chips rotulo="Conferência do recebimento" ativo={parcial ? 'parcial' : form.confere ? 'confere' : 'diverge'}
          onChange={id => { marcouDivergenciaSozinha.current = false; setParcial(id === 'parcial'); setForm(f => ({ ...f, confere: id === 'confere' })); }}
          itens={[
            { id: 'confere', rotulo: 'Confere com o pedido', icone: mdiCheck },
            { id: 'parcial', rotulo: 'Chegou parte, o resto vem depois', icone: mdiTruckDeliveryOutline },
            { id: 'diverge', rotulo: 'Tem divergência', icone: mdiAlertOutline },
          ]} />
        {form.confere && temDiferenca && (
          <Faixa tom="erro">A quantidade não bate com o comprado em {conf.diferentes.length} {conf.diferentes.length === 1 ? 'item' : 'itens'}: {textoDaDivergenciaComLotes(conf)}. Com "Confere", a entrega fecha assim mesmo (a janela pergunta antes de gravar). Se o resto ainda vem, escolha "Chegou parte, o resto vem depois".</Faixa>
        )}
        {parcial && (
          <div className="acn-modal-campo" data-parcial>
            {erroDoLote && <Faixa tom="erro"><span data-erro-lote>{erroDoLote}</span></Faixa>}
            <textarea className="acn-input" rows={2} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
              placeholder="Observações do lote (opcional)" aria-label="Observações do lote" />
            <Faixa tom="atencao">O que chegou entra agora como um lote: no estoque (reposição), no comprovante e no histórico, sem pendência de divergência para o Compras. A linha continua na fila com o que falta, e {varias ? 'este fornecedor só é dado como recebido' : 'o pedido só vira "Recebido"'} quando o último lote chegar.</Faixa>
          </div>
        )}
        {!form.confere && !parcial && (
          <div className="acn-modal-campo">
            {temDiferenca && <Faixa tom="erro"><span data-divergencia-automatica>O que não bateu: {textoDaDivergenciaComLotes(conf)}</span>{conf.diferentes.some((d) => d.diferenca < 0) ? ' Se o resto ainda vem, escolha "Chegou parte, o resto vem depois" em vez da divergência.' : ''}</Faixa>}
            <textarea className="acn-input" rows={2}
              value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
              placeholder={temDiferenca ? 'Mais alguma coisa? (opcional: avaria, item trocado...)' : 'Descreva a divergência (qtd errada, item trocado, avaria...)'} />
            <Faixa tom="atencao">
              {varias
                ? 'Com divergência, a entrega deste fornecedor fica aberta, o pedido continua "Comprado" e uma pendência é aberta para o Comprador resolver.'
                : 'Com divergência, o pedido continua "Comprado" e uma pendência é aberta para o Comprador resolver.'}
            </Faixa>
          </div>
        )}

      </div>
    </JanelaVn>
  );
}

// `onRegistrarSemPedido`: leva ao "+ Novo Registro" do Histórico já preenchido (a nota lida que não é de nenhum pedido aberto; item 11, 11/12/2026)
function PainelRecebimento({ currentUser, onRegistrarSemPedido, rodape }: { /** o texto fixo do setor, embaixo da Tabela */ rodape: React.ReactNode; currentUser: UsuarioLogado; onRegistrarSemPedido: (rascunho: Record<string, string>) => void }) {
  const [pedidos, setPedidos] = useState<PedidoCompra[]>([]);
  // as entregas de cada fornecedor (compras_entregas): a lista tem UMA LINHA POR FORNECEDOR a receber (17/11/2026, E2)
  const [linhasEntregas, setLinhasEntregas] = useState<Livre[]>([]);
  const [erroEntregas, setErroEntregas] = useState('');
  const [loading, setLoading] = useState(false);
  // `nf`: o número lido da chave da DANFE, que a janela de receber já traz preenchido
  const [modalReceber, setModalReceber] = useState<{ pedido: PedidoCompra; entrega?: Entrega | null; nf?: string | null } | null>(null);
  const [modalChegada, setModalChegada] = useState<Livre | null>(null);   // chegada de UM item da OC: o desenvolvimento da Engenharia que espera o item é liberado e avisado (28/10/2026)
  const [esperas, setEsperas] = useState<Map<string, Livre[]>>(new Map());
  // 11/12/2026 (pedido do Matheus: "resumo insuficiente do que está chegando"): a linha mostra os itens daquela entrega, com a unidade do cadastro, e "Ver pedido" abre o pedido inteiro
  const [unidades, setUnidades] = useState<Map<string, string>>(new Map());
  // `soLeitura`: aberto pela lista "Recebidos hoje" (o pedido já foi recebido: a janela não oferece "Receber")
  const [modalVer, setModalVer] = useState<{ pedido: PedidoCompra; entrega: Entrega | null; soLeitura?: boolean } | null>(null);
  // 11/12/2026 (melhorias de alta prioridade da aba): os lotes parciais que já chegaram, a busca (que também lê a chave da DANFE), o filtro e a ordem.
  // O filtro e a ordem moram no endereço (#/logistica/recebimento?fila=atrasadas&ordem=fornecedor); a busca não, porque a chave lida é de uma nota só.
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [erroLotes, setErroLotes] = useState('');
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'fila', padrao: 'todas', validar: filtroDaFilaValido });
  const [ordem, setOrdem] = useFiltroNoEndereco({ tela: 'logistica', aba: 'recebimento', chave: 'ordem', padrao: 'previsao', validar: ordemDaFilaValida });
  const [doCnpj, setDoCnpj] = useState<{ cnpj: string; nomes: string[]; erro: string; lendo: boolean } | null>(null);
  // item 11: a nota lida já foi recebida antes? (os comprovantes dos últimos 180 dias, do mesmo fornecedor); `erro` = não consegui conferir
  const [recebida, setRecebida] = useState<{ numero: number; achou: ComprovanteDaNota | null; erro: string } | null>(null);
  // 11/12/2026 (melhorias de média prioridade da aba, decisões do Matheus): a fila se atualiza sozinha a cada minuto (item 8); as linhas marcadas do mesmo
  // fornecedor se recebem EM SEQUÊNCIA, com a NF e o dia já preenchidos a partir da segunda (item 6); cada linha diz para onde levar e imprime as etiquetas
  // em folha A4 (item 9); embaixo da fila, a lista do dia, só para conferir (item 7); a "Chegada de itens" só aparece onde a Engenharia espera item (item 10).
  const [erroPedidos, setErroPedidos] = useState('');
  const [atualizadaEm, setAtualizadaEm] = useState('');
  const [versaoDoDia, setVersaoDoDia] = useState(0);
  const leituraAtual = useRef(0);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [sequencia, setSequencia] = useState<{ fila: { p: PedidoCompra; e: Entrega | null; numero: string }[]; indice: number; nf: string; dia: string; feitos: string[] } | null>(null);
  const [setoresOps, setSetoresOps] = useState<{ mapa: Map<string, string[]>; erro: string }>({ mapa: new Map(), erro: '' });

  // visual novo (25/12/2026): Lista (com a entrega ao lado), Tabela (com os recebidos do dia e o pátio embaixo, como era), Recebidos do dia e Pátio
  const [visao, setVisao] = useState<VisaoDoRecebimento>(() => visaoDoRecebimento(enderecoAtual()));
  const [aberta, setAberta] = useState<string | null>(null);   // a entrega aberta ao lado, na Lista
  const [noDia, setNoDia] = useState<{ n: number | null; hoje: boolean; falhou: boolean }>({ n: null, hoje: true, falhou: false });
  const [noPatio, setNoPatio] = useState<{ total: number; atrasadas: number } | null>(null);
  const [patioFalhou, setPatioFalhou] = useState(false);
  const contarDia = useCallback((n: number | null, hoje: boolean, falhou: boolean) => setNoDia({ n, hoje, falhou }), []);
  const contarPatio = useCallback((n: { total: number; atrasadas: number } | null, falhou: boolean) => { setNoPatio(n); setPatioFalhou(falhou); }, []);

  // `silencioso`: a atualização de cada minuto e a de depois de receber não trocam a tabela por "Carregando…" (a pessoa não perde o lugar na lista).
  // Uma leitura que termina depois de outra mais nova é jogada fora (a resposta velha não apaga a nova).
  const fetchAll = async (silencioso = false) => {
    const minha = ++leituraAtual.current;
    if (!silencioso) setLoading(true);
    const { data, error } = await supabase.from('pcp_pedidos_compra')
      // vinculo_* e quantidade_comprada TÊM de vir: sem eles a janela de recebimento não sabe que é reposição de
      // estoque e não credita nada (pedido PC-FU6DS9, 29/09/2026). itens, vencedoras e as colunas do recebimento vêm para montar a entrega de cada fornecedor.
      // codigo_antigo, data_criacao e comprador_nome (11/12/2026): a busca, a ordem "mais recente" e a folha de conferência
      .select('id, numero_pedido, numero_oc, codigo_antigo, data_criacao, comprador_nome, descricao_material, fornecedor, quantidade, quantidade_comprada, valor_compra, data_prevista_recebimento, opl, criado_por, criado_por_nome, vinculo_tipo, vinculo_id, vinculo_descricao, forma_recebimento, coletado_em, coletado_por_nome, status_compra, itens, vencedoras, vencedora_id, tem_divergencia, numero_nf, data_recebimento_real, quantidade_recebida, alerta_entrega_mencionado_em')
      .eq('status_compra', 'Comprado')
      // coleta marcada e ainda não feita não é recebimento: o Compras busca a mercadoria e registra a coleta (20/10/2026)
      .or('forma_recebimento.is.null,forma_recebimento.eq.envio,coletado_em.not.is.null')
      .order('data_prevista_recebimento', { ascending: true, nullsFirst: false });
    // leitura recusada não esvazia a fila: a lista que estava na tela fica, com o aviso de que não foi atualizada
    if (error) { if (minha === leituraAtual.current) { setErroPedidos(error.message); setLoading(false); } return; }
    const comValor = await anexarValoresDosPedidos(data || []);   // V3b (24/11/2026): o valor da compra mora em `pcp_pedidos_compra_valores`; sem direito, vem nulo
    const ids = (data || []).map((p) => p.id);
    const [ent, lt, e, u] = await Promise.all([
      lerEntregas(ids),
      // leitura recusada dos lotes é dita em vermelho: a linha apareceria como se nada tivesse chegado (a janela de receber confere de novo antes de gravar)
      lerLotes(ids.map(String)),
      // leitura recusada aqui só tira o selo "Engenharia espera": a lista de recebimento segue igual
      lerDemandasQueEsperam(),
      // a unidade só enfeita o resumo da linha: leitura recusada deixa a quantidade sem unidade (a janela de receber diz que não leu)
      lerUnidades(idsDosItens(data || [])),
    ]);
    if (minha !== leituraAtual.current) return;
    setPedidos(comValor.pedidos as PedidoCompra[]); setErroPedidos('');
    setErroEntregas(ent.erro || ''); setLinhasEntregas(ent.linhas);
    setErroLotes(lt.erro); setLotes(lt.lotes);
    setEsperas(e.mapa);
    setUnidades(u.unidades);
    setLoading(false);
    setAtualizadaEm(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    // a lista "Recebidos hoje" relê junto na atualização de cada minuto e depois de receber (a primeira leitura ela faz sozinha, ao abrir)
    if (silencioso) setVersaoDoDia((v) => v + 1);
  };

  useEffect(() => {
    fetchAll();
    // Item 8: a fila se relê a cada minuto, só com a aba à vista (intervaloVisivel). São mais leituras que a regra de "uma consulta por minuto por tela",
    // DE PROPÓSITO: duas ou três pessoas recebem na doca ao mesmo tempo e uma não pode trabalhar com a lista que a outra já recebeu. Cada leitura é pequena
    // (os pedidos "Comprado", dezenas de linhas, e o que pertence só a eles) e a lista do dia é uma consulta de um dia de comprovantes.
    const t = intervaloVisivel(() => { fetchAll(true); }, 60000);
    return () => clearInterval(t);
  }, []);

  // quem separa cada OP ligada (Almoxarifado ou Telecom): lido só quando muda o conjunto de OPs da fila, não a cada minuto
  const opsDaFila = [...new Set(pedidos.filter((p) => p.vinculo_tipo === 'op' || p.opl).map((p) => `${p.vinculo_tipo === 'op' ? String(p.vinculo_id || '') : ''}|${String(p.opl || '')}`))].sort().join(',');
  useEffect(() => {
    if (!opsDaFila) { setSetoresOps({ mapa: new Map(), erro: '' }); return; }
    let vivo = true;
    lerSetoresDasOps(pedidos.filter((p) => p.vinculo_tipo === 'op').map((p) => String(p.vinculo_id || '')), pedidos.map((p) => String(p.opl || '')))
      .then((r) => { if (vivo) setSetoresOps({ mapa: r.setores, erro: r.erro }); });
    return () => { vivo = false; };
  }, [opsDaFila]);

  // a chave da DANFE no campo de busca: o fornecedor é achado pelo CNPJ no cadastro do Compras
  const chaveLida = lerChaveDaNfe(busca);
  const cnpjLido = chaveLida?.cnpj || '';
  useEffect(() => {
    if (!cnpjLido) { setDoCnpj(null); return; }
    let vivo = true;
    setDoCnpj({ cnpj: cnpjLido, nomes: [], erro: '', lendo: true });
    nomesDoCnpj(cnpjLido).then((r) => { if (vivo) setDoCnpj({ cnpj: cnpjLido, nomes: r.nomes, erro: r.erro, lendo: false }); });
    return () => { vivo = false; };
  }, [cnpjLido]);
  // com o fornecedor achado pelo CNPJ, procura a nota nos comprovantes (sem o fornecedor no cadastro não há como afirmar nada)
  const numeroLido = chaveLida?.numero ?? 0;
  const nomesLidos = doCnpj && !doCnpj.lendo && !doCnpj.erro ? doCnpj.nomes : null;
  useEffect(() => {
    if (!numeroLido || !nomesLidos || !nomesLidos.length) { setRecebida(null); return; }
    let vivo = true;
    lerComprovantesDaNota(numeroLido).then((r) => { if (vivo) setRecebida({ numero: numeroLido, achou: r.erro ? null : jaRecebidaComEssaNota(numeroLido, r.comprovantes, nomesLidos), erro: r.erro }); });
    return () => { vivo = false; };
  }, [numeroLido, (nomesLidos || []).join('|')]);
  const registrarSemPedido = () => {
    if (!chaveLida) return;
    onRegistrarSemPedido(rascunhoDoNovoRegistro({ numero: chaveLida.numero, serie: chaveLida.serie, cnpjFormatado: formatarCnpj(chaveLida.cnpj), nomesDoFornecedor: doCnpj?.nomes || [] }));
  };

  // R7 (13/10/2026): na tela, o valor respeita a marca "ver valores" (desligada = ***)
  const fmt = (v: number | null | undefined) => v != null ? (podeVerValores(currentUser) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v) : '***') : '—';
  const fmtDt = (d: string | null | undefined) => d ? new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
  const hoje = hojeISO();
  const verValores = podeVerValores(currentUser);   // item 13: quem não vê valores não tem a coluna Valor (antes mostrava "***")

  // uma linha por fornecedor a receber (pedido de um fornecedor só = uma linha, como sempre foi). Pedido "Comprado" sem entrega aberta (estado de antes da E2) volta como linha do pedido.
  type LinhaDaFila = {
    p: PedidoCompra; e: Entrega | null; chave: string; varias: boolean; recebidas: Entrega[]; lista: ListaDaEntrega; lotesDela: Lote[]; itensFalta: ItemComFalta[]; dados: DadosDaLinha;
    destino: DestinoDaCompra; esperasDoPedido: EsperaDoPedido[];
  };
  const linhasDaLista: LinhaDaFila[] = pedidos.flatMap((p) => {
    const todas = entregasDoPedido(p, linhasEntregas);
    const abertas = abertasDoPedido(todas);
    const recebidas = todas.filter((e) => e.situacao === 'recebida');
    const bases: { e: Entrega | null; chave: string; varias: boolean }[] = !abertas.length
      ? [{ e: null, chave: String(p.id), varias: false }]
      : abertas.map((e) => ({ e, chave: `${p.id}:${chaveDaEntrega(e)}`, varias: todas.length > 1 }));
    // para onde levar: pelo vínculo do pedido (a OP pelo setor que a separa); o item que a Engenharia espera vai para a Engenharia
    const destino = destinoDaCompra({
      vinculoTipo: (p.vinculo_tipo as string | null) ?? null, vinculoDescricao: (p.vinculo_descricao as string | null) ?? null, opl: (p.opl as string | null) ?? null,
      quemPediu: (p.criado_por_nome as string | null) ?? null, setoresDaOp: setoresDoPedido(p, setoresOps.mapa),
    });
    const esperasDoPedido = (esperas.get(String(p.id)) || []) as EsperaDoPedido[];
    return bases.map(({ e, chave, varias }) => {
      // só os itens do fornecedor desta linha (pedido de um fornecedor só = o pedido inteiro), com a quantidade comprada e a unidade
      const lista = itensDaEntrega(p, e, varias, unidades);
      const lotesDela = lotesDaEntrega(lotes, String(p.id), e || { cotacao_id: (p.vencedora_id as string | null | undefined) ?? null, fornecedor: String(p.fornecedor || '') }, varias);
      const itensFalta = listaComFalta(lista.itens, lotesDela);
      const dados: DadosDaLinha = {
        pedidoId: String(p.id), cotacaoId: e?.cotacao_id ? String(e.cotacao_id) : p.vencedora_id ? String(p.vencedora_id) : null,
        numeroPedido: String(p.numero_pedido || ''), numeroOc: String(p.numero_oc || ''), codigoAntigo: String(p.codigo_antigo || ''),
        fornecedor: varias && e ? e.fornecedor : String(p.fornecedor || ''), nome: nomeDoPedido(p) || '', itens: lista.itens.map((i) => i.nome), para: paraQuemE(p) || '',
        previsao: diaDe(e?.data_prevista ?? p.data_prevista_recebimento) || null, coletada: !!p.coletado_em,
        divergencia: e?.situacao === 'divergencia' || (!varias && !!p.tem_divergencia), parcial: lotesDela.length > 0, criadoEm: p.data_criacao ? String(p.data_criacao) : null,
      };
      return { p, e, chave, varias, recebidas, lista, lotesDela, itensFalta, dados, destino, esperasDoPedido };
    });
  });

  // com a chave lida, a fila mostra as entregas do fornecedor dela (filtro e texto ficam de lado); sem chave, o filtro e a busca de texto
  const chaveErrada = !chaveLida && pareceChaveErrada(busca);
  const porChave = chaveLida && doCnpj && !doCnpj.lendo && !doCnpj.erro ? linhasDaChave(linhasDaLista, (l) => l.dados, doCnpj.nomes) : null;
  const filtradas = chaveLida ? (porChave || [])
    : linhasDaLista.filter((l) => passaNoFiltro(l.dados, filtro, hoje) && (chaveErrada || combinaComABusca(l.dados, busca)));
  const visiveis = ordenarLinhas(filtradas, ordem, (l) => l.dados);
  const contagem = contarFiltros(linhasDaLista.map((l) => l.dados), hoje);
  const nfDaChave = chaveLida ? String(chaveLida.numero) : null;
  const abrirReceber = (p: PedidoCompra, entrega: Entrega | null) => setModalReceber({ pedido: p, entrega, nf: nfDaChave });
  // o leitor de código de barras termina com Enter: uma entrega só do fornecedor da nota = abre o recebimento com a NF preenchida
  const aoEnter = () => { if (chaveLida && porChave?.length === 1 && !erroEntregas) abrirReceber(porChave[0].p, porChave[0].e); };

  const valorDaEntrega = (p: PedidoCompra, e: Entrega | null) => (p.vencedoras || []).find((v: Livre) => String(v.cotacao_id) === String(e?.cotacao_id))?.valor;
  // pedido sem lista de itens: um número só (o do fornecedor, ou o do pedido), descontado do que os lotes trouxeram
  const quantidadeSemItens = (l: LinhaDaFila): number | null => {
    const esperado = Number(l.varias && l.e ? esperadoDaEntrega(l.p, l.e) : (l.p.quantidade_comprada ?? l.p.quantidade));
    return Number.isFinite(esperado) && esperado > 0 ? Math.max(0, (Math.round(esperado * 1000) - Math.round(totalDosLotes(l.lotesDela) * 1000)) / 1000) : null;
  };
  // com lote parcial, a linha (e a etiqueta) mostra o que FALTA chegar
  const itensAMostrar = (l: LinhaDaFila) => (l.lotesDela.length ? l.itensFalta.filter((i) => i.esperado > 0) : l.lista.itens);
  const imprimir = (ls: LinhaDaFila[]) => {
    const folhas = ls.map((l) => folhaDaLinha(l.p, l.dados.fornecedor, l.dados.previsao, l.dados.para, l.lista, l.itensFalta, l.lotesDela, quantidadeSemItens(l)));
    if (!imprimirListasDeConferencia(folhas)) alert('O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.');
  };
  const imprimirEtiquetasDa = (l: LinhaDaFila) => {
    const semItens = quantidadeSemItens(l);
    const etiquetas = etiquetasDaEntrega({
      pedido: String(l.p.numero_pedido || '—'), oc: String(l.p.numero_oc || ''), fornecedor: l.dados.fornecedor, quemPediu: String(l.p.criado_por_nome || ''),
      itens: itensAMostrar(l).map((i) => ({ nome: i.nome, quantidade: `${quantidadeBr(i.esperado)}${i.unidade ? ` ${i.unidade}` : ''}`, destino: destinoDoItem(l.destino, esperasDoItem(l.esperasDoPedido, i)) })),
      nomeDoPedido: nomeDoPedido(l.p) || '', quantidadeSemItens: semItens != null ? quantidadeBr(semItens) : '', destino: l.destino,
    });
    if (!imprimirEtiquetas(etiquetas)) alert('O navegador bloqueou a janela de impressão. Permita janelas deste site e tente de novo.');
  };

  // item 6: as linhas marcadas (de qualquer filtro) e o motivo que impede recebê-las juntas
  const marcadasLinhas = ordenarLinhas(linhasDaLista.filter((l) => marcadas.has(l.chave)), ordem, (l) => l.dados);
  const motivoDaSequencia = motivoQueNaoRecebeJuntos(marcadasLinhas.map((l) => l.dados));
  const marcar = (chave: string, sim: boolean) => setMarcadas((s) => { const n = new Set(s); if (sim) n.add(chave); else n.delete(chave); return n; });
  const iniciarSequencia = () => {
    if (motivoDaSequencia || erroEntregas) return;
    setSequencia({ fila: marcadasLinhas.map((l) => ({ p: l.p, e: l.e, numero: String(l.p.numero_pedido || l.p.numero_oc || '—') })), indice: 0, nf: nfDaChave || '', dia: '', feitos: [] });
  };
  const aoFeitoNaSequencia = (r: ResultadoDoRecebimentoNaTela) => {
    const s = sequencia;
    if (!s) return;
    if (r.erro) { setSequencia(null); fetchAll(true); return; }   // a janela já disse o erro; o que foi recebido antes fica
    const feitos = [...s.feitos, s.fila[s.indice].numero];
    const nf = r.nf || s.nf, dia = r.dia || s.dia;
    if (s.indice + 1 < s.fila.length) { setSequencia({ ...s, indice: s.indice + 1, nf, dia, feitos }); fetchAll(true); return; }
    setSequencia(null); setMarcadas(new Set()); setBusca(''); fetchAll(true);
    mostrarAviso(`Sequência concluída: ${feitos.length} pedidos recebidos ${ehSemNf(nf) ? 'sem número de NF' : `com a NF ${nf}`} (${feitos.join(', ')}).`, 'ok');
  };
  const aoFecharNaSequencia = () => {
    const s = sequencia;
    setSequencia(null);
    if (s && s.feitos.length) mostrarAviso(`Sequência interrompida: ${s.feitos.length} de ${s.fila.length} recebidos (${s.feitos.join(', ')}). Os outros continuam marcados na fila.`, 'info');
    fetchAll(true);
  };

  /** Os botões de uma entrega, iguais na Lista e na Tabela: à vista "Receber" e "Ver pedido"; imprimir fica no menu ⋯. */
  const botaoVer = (l: LinhaDaFila, pequeno: boolean) => <Botao pequeno={pequeno} icone={mdiEyeOutline} title="Ver o pedido: os itens que devem chegar nesta entrega, para quem é, observações e anexos" onClick={() => setModalVer({ pedido: l.p, entrega: l.e })}>Ver pedido</Botao>;
  const botaoReceber = (l: LinhaDaFila, pequeno: boolean) => <Botao pequeno={pequeno} variante="primario" icone={mdiTrayArrowDown} disabled={!!erroEntregas} title={l.varias ? `Receber a entrega de ${l.e!.fornecedor}` : undefined} onClick={() => abrirReceber(l.p, l.e)}>Receber</Botao>;
  const menuDaLinha = (l: LinhaDaFila) => (
    <MenuAcoes rotulo={`Mais ações do pedido ${l.p.numero_pedido || l.p.numero_oc || ''}`} itens={[
      { rotulo: 'Imprimir a lista', titulo: 'Imprimir a lista de conferência desta entrega', icone: mdiPrinterOutline, onClick: () => imprimir([l]) },
      { rotulo: 'Imprimir etiquetas', titulo: 'Imprime as etiquetas para colar nas caixas (para onde levar), em folha A4 para recortar', icone: mdiTagOutline, onClick: () => imprimirEtiquetasDa(l) },
    ]} />
  );
  const itensDaEngenhariaDe = (l: LinhaDaFila) => l.lista.itens.filter((i) => esperasDoItem(l.esperasDoPedido, i).length > 0).length;
  // item 10 (decisão do Matheus): a "Chegada de itens" só aparece na linha do fornecedor que traz o item que um desenvolvimento da Engenharia espera; no resto, o lote parcial já avisa
  const botaoEngenharia = (l: LinhaDaFila, pequeno: boolean) => l.esperasDoPedido.length > 0 && (itensDaEngenhariaDe(l) > 0 || !l.lista.itens.length)
    && <Botao pequeno={pequeno} icone={mdiPackageDown} title="Diz à Engenharia que chegaram unidades do item que ela espera, sem receber a compra (o lote parcial, em Receber, também avisa)" onClick={() => setModalChegada(l.p)} data-avisar-engenharia>Avisar a Engenharia</Botao>;
  // 14/12/2026 (pedido do Matheus): com quatro botões à vista a coluna fixa "Ação" cobria a "Previsão" no tablet
  const acoesDaLinha = (l: LinhaDaFila, pequeno: boolean) => <>{botaoVer(l, pequeno)}{botaoReceber(l, pequeno)}{menuDaLinha(l)}{botaoEngenharia(l, pequeno)}</>;
  const caixaDeMarcar = (l: LinhaDaFila) => <input type="checkbox" checked={marcadas.has(l.chave)} onChange={(ev) => marcar(l.chave, ev.target.checked)} data-marcar-linha
    aria-label={`Marcar ${l.p.numero_pedido || 'o pedido'} de ${l.dados.fornecedor || 'fornecedor sem nome'} para receber em sequência com a mesma NF`} />;
  const quantidadeDaLinha = (l: LinhaDaFila) => {
    const itens = itensAMostrar(l), semItens = quantidadeSemItens(l);
    return itens.length === 1 ? `${quantidadeBr(itens[0].esperado)}${itens[0].unidade ? ` ${itens[0].unidade}` : ''}` : itens.length > 1 ? `${itens.length} itens` : semItens != null ? quantidadeBr(semItens) : (l.p.quantidade ?? '—');
  };
  const jaRecebidosDe = (l: LinhaDaFila) => l.recebidas.map((r) => `${r.fornecedor}${r.data_recebimento_real ? ` (${dataCurta(r.data_recebimento_real)})` : ''}`).join(' · ');
  const engenhariaEspera = (l: LinhaDaFila) => l.esperasDoPedido.map((x) => `${String(x.demanda.titulo ?? '')} — espera: ${String(x.item.nome ?? '')}`).join(' | ');

  const linhaDaFila = (l: LinhaDaFila) => {
    const atr = estaAtrasada(l.dados, hoje);
    const selo = atr ? <SeloVn tom="ruim">Atrasada</SeloVn> : l.dados.divergencia ? <SeloVn tom="ruim">Divergência</SeloVn> : botaoEngenharia(l, false) ? <SeloVn tom="atencao" title={engenhariaEspera(l)}>Engenharia espera</SeloVn>
      : l.lotesDela.length ? <SeloVn tom="atencao" title={resumoDosLotes(l.lotesDela)}>Parcial</SeloVn> : l.p.coletado_em ? <SeloVn tom="info">Coletada</SeloVn> : undefined;
    return <ItemVn codigo={l.dados.numeroPedido || l.dados.numeroOc || '—'} selo={selo} titulo={l.dados.fornecedor || 'Sem fornecedor'}
      sub={[l.dados.nome, String(quantidadeDaLinha(l)), l.p.coletado_em ? `coletado em ${fmtDt(l.p.coletado_em)}` : `prev. ${fmtDt(l.dados.previsao)}`].filter(Boolean).join(' · ')} />;
  };
  const detalheDaFila = (daLista: LinhaDaFila) => {
    const agora = linhasDaLista.find((x) => chaveNaLista(x.dados) === chaveNaLista(daLista.dados));
    const l = agora || daLista;   // já recebida: mostra o que era, sem os botões que gravariam de novo
    const itens = itensAMostrar(l), atr = estaAtrasada(l.dados, hoje);
    return (
      <div data-teste="detalhe-do-recebimento" data-recebimento-pedido={l.p.numero_pedido}>
        <TituloVn sub={[l.dados.fornecedor || 'Sem fornecedor', l.dados.nome, l.p.numero_oc].filter(Boolean).join(' · ')}
          selos={<>{atr && <SeloVn tom="ruim">atrasado</SeloVn>}{l.dados.divergencia && <SeloVn tom="ruim">divergência</SeloVn>}{l.p.coletado_em && <SeloVn tom="info">coleta</SeloVn>}
            {l.lotesDela.length > 0 && <SeloVn tom="atencao">Parcial: {resumoDosLotes(l.lotesDela)}</SeloVn>}{l.lista.perdidas.length > 0 && <SeloVn tom="ruim" title="A entrega aponta itens que não estão mais na lista do pedido: abra o pedido">Itens fora da lista do pedido</SeloVn>}</>}>
          {l.p.numero_pedido || l.p.numero_oc || '—'}
        </TituloVn>
        <DadosVn dados={[
          l.p.coletado_em ? { rotulo: 'Coletado em', valor: <>{fmtDt(l.p.coletado_em)}{l.p.coletado_por_nome && <small className="acn-log-sub">por {l.p.coletado_por_nome}</small>}</> } : { rotulo: 'Previsão', valor: fmtDt(l.dados.previsao), tom: atr ? 'ruim' as const : undefined },
          { rotulo: l.lotesDela.length ? 'Falta chegar' : 'Deve chegar', valor: quantidadeDaLinha(l) },
          ...(verValores ? [{ rotulo: 'Valor', valor: fmt(l.varias ? valorDaEntrega(l.p, l.e) : l.p.valor_compra) }] : []),
          { rotulo: 'Levar para', valor: textoDoDestino(l.destino, itensDaEngenhariaDe(l)) },
        ]} />
        {agora ? <AcoesVn fim={<>{botaoVer(l, false)}{menuDaLinha(l)}</>}>{botaoReceber(l, false)}{botaoEngenharia(l, false)}</AcoesVn> : <Faixa tom="info">Esta entrega não está mais na fila: já foi recebida ou o Compras mudou o pedido.</Faixa>}
        {l.esperasDoPedido.length > 0 && <Faixa tom="atencao"><strong>Engenharia espera item desta compra.</strong> {engenhariaEspera(l)}</Faixa>}
        <ParteVn titulo={l.lotesDela.length ? 'Falta chegar' : 'O que deve chegar'}>
          {itens.length === 0 ? <p className="acn-pcp-caixa">{l.dados.nome || 'O pedido não tem lista de itens.'}</p> : (
            <div className="acn-rolagem"><table className="acn-tabela"><thead><tr><th>Código</th><th>Item</th><th>Quantidade</th></tr></thead><tbody>
              {itens.map((i) => <tr key={i.indice}><td>{i.codigo || '—'}</td><td>{i.nome}{i.descricao && <small>{i.descricao}</small>}</td><td className="acn-num">{quantidadeBr(i.esperado)}{i.unidade ? ` ${i.unidade}` : ''}</td></tr>)}
            </tbody></table></div>
          )}
        </ParteVn>
        <ParteVn titulo="Para onde vai"><div className="acn-pcp-caixa">
          <LinhaVn nome="Levar para">{textoDoDestino(l.destino, itensDaEngenhariaDe(l))}{!l.destino.certo && <> <Selo familia="atencao" ponto={false}>confira</Selo></>}</LinhaVn>
          {l.destino.detalhe && <LinhaVn nome="Por quê">{l.destino.detalhe}</LinhaVn>}
          {l.dados.para && <LinhaVn nome="Para">{l.dados.para}</LinhaVn>}
          {l.p.criado_por_nome && <LinhaVn nome="Solicitado por">{l.p.criado_por_nome}</LinhaVn>}
          {l.varias && l.recebidas.length > 0 && <LinhaVn nome="Já recebidos">{jaRecebidosDe(l)}</LinhaVn>}
        </div></ParteVn>
      </div>
    );
  };

  const daFila = visao === 'lista' || visao === 'tabela';
  const vazio = loading ? <div className="acn-empty">Carregando...</div> : pedidos.length === 0 ? (erroPedidos ? null : <div className="acn-empty">Nenhum pedido comprado aguardando recebimento.</div>)
    : !visiveis.length && !chaveLida ? <div className="acn-empty" data-fila-vazia>Nenhuma entrega {busca.trim() ? 'com esta busca' : 'neste filtro'}.</div> : null;
  const contagemDaFila = `Pedidos Aguardando Recebimento (${pedidos.length}${linhasDaLista.length > pedidos.length ? ` · ${linhasDaLista.length} entregas de fornecedores` : ''})`;
  const atualizada = atualizadaEm && <span className="acn-fraco acn-rec-atualizada" data-fila-atualizada>atualizada às {atualizadaEm}</span>;
  const trocaDeVisao = (
    <VisaoVn ativo={visao} onChange={(v) => { setVisao(v as VisaoDoRecebimento); guardarVisaoDoRecebimento(v); }} itens={[
      { id: 'lista', rotulo: 'Lista', titulo: 'Uma entrega por vez, com os itens e para onde levar ao lado' }, { id: 'tabela', rotulo: 'Tabela', titulo: 'Todas as colunas, com os recebidos do dia e as saídas do pátio embaixo' },
      { id: 'dia', rotulo: noDia.hoje ? 'Recebidos hoje' : 'Recebidos no dia', contagem: noDia.n ?? undefined, icone: noDia.falhou ? mdiAlertOutline : undefined, titulo: 'O que foi registrado no dia, para conferir o maço de notas' },
      { id: 'patio', rotulo: 'Volta do pátio', contagem: noPatio?.total, icone: noPatio?.atrasadas || patioFalhou ? mdiAlertOutline : undefined, titulo: noPatio?.atrasadas ? `${noPatio.atrasadas} atrasada(s): o que saiu da vistoria de pátio e ainda não voltou` : 'O que saiu da vistoria de pátio e ainda não voltou' },
    ]} />
  );
  const temFaixas = !!erroPedidos || !!erroEntregas || !!erroLotes || !!setoresOps.erro || (visao !== 'patio' && visao !== 'tabela' && (!!noPatio?.atrasadas || patioFalhou)) || (visao !== 'dia' && visao !== 'tabela' && noDia.falhou);
  const barra = (
    <>
      {temFaixas && <div className="acn-pcp-faixas">
        {erroPedidos && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
            Não foi possível {pedidos.length ? 'atualizar' : 'ler'} a fila ({erroPedidos}).{pedidos.length && atualizadaEm ? ` A lista abaixo é a das ${atualizadaEm}.` : ''}
          </Faixa>
        )}
        {erroEntregas && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
            Não foi possível ler o fornecedor de cada entrega ({erroEntregas}). Sem isso o recebimento fica desligado, para não gravar o fornecedor errado.
          </Faixa>
        )}
        {erroLotes && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => fetchAll()}>Tentar de novo</Botao>}>
            Não foi possível ler os lotes parciais que já chegaram ({erroLotes}). As linhas aparecem como se nada tivesse chegado; a janela de receber confere de novo antes de gravar.
          </Faixa>
        )}
        {setoresOps.erro && <Faixa tom="erro">Não foi possível ler as OPs dos pedidos ({setoresOps.erro}): "Levar para" das compras de OP diz "Quem separa a OP — confira".</Faixa>}
        {visao !== 'patio' && visao !== 'tabela' && patioFalhou && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setVisao('patio')}>Ver</Botao>}>Não foi possível ler as saídas do pátio: pode haver retorno atrasado.</Faixa>}
        {visao !== 'dia' && visao !== 'tabela' && noDia.falhou && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setVisao('dia')}>Ver</Botao>}>Não foi possível ler os recebidos do dia.</Faixa>}
        {visao !== 'patio' && visao !== 'tabela' && !!noPatio?.atrasadas && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setVisao('patio')}>Ver quais</Botao>}><strong>{noPatio.atrasadas} saída{noPatio.atrasadas === 1 ? '' : 's'} do pátio com o retorno atrasado.</strong></Faixa>}
      </div>}
      <div className="acn-pcp-topo" data-aberta={visao === 'lista' && aberta ? '' : undefined}>
        {daFila && !loading && pedidos.length > 0 ? (
          <BarraDaFila busca={busca} onBusca={setBusca} onEnter={aoEnter} filtro={filtro} onFiltro={setFiltro} contagem={contagem}
            ordem={ordem} onOrdem={setOrdem} visiveis={visiveis.length} onImprimir={() => imprimir(visiveis)} visao={trocaDeVisao} />
        ) : <div className="acn-vn-barra"><div className="acn-vn-barra-dir">{trocaDeVisao}</div></div>}
        {daFila && <div className="acn-rec-avisos">
        {marcadasLinhas.length > 0 && (
          <BarraDasMarcadas quantas={marcadasLinhas.length} fornecedor={motivoDaSequencia ? '' : marcadasLinhas[0].dados.fornecedor} motivo={motivoDaSequencia}
            desligado={!!erroEntregas} onReceber={iniciarSequencia} onDesmarcar={() => setMarcadas(new Set())} />
        )}
        {chaveLida && doCnpj && (
          <FaixaDaChave chave={chaveLida} lendo={doCnpj.lendo} erro={doCnpj.erro} achadas={porChave?.length || 0}
            onReceber={porChave?.length === 1 && !erroEntregas ? aoEnter : undefined}
            jaRecebida={recebida?.numero === chaveLida.numero ? recebida.achou : null} erroRecebida={recebida?.numero === chaveLida.numero ? recebida.erro : ''}
            semFornecedorNoCadastro={!doCnpj.nomes.length} onRegistrarSemPedido={registrarSemPedido} />
        )}
        {chaveErrada && (
          <div data-faixa-chave="errada">
            <Faixa tom="erro">Isto parece a chave da DANFE, mas ela não confere (são 44 números, e o último confere os outros). Leia o código de barras de novo ou digite a chave inteira.</Faixa>
          </div>
        )}
        </div>}
      </div>
    </>
  );

  return (
    <>
    <TelaVn className="acn-log acn-rec" rola={visao !== 'lista'} barra={barra}>
      {visao === 'lista' && (
        <ListaDetalhe<LinhaDaFila> itens={visiveis} chave={(l) => chaveNaLista(l.dados)} escolhido={aberta} onEscolher={setAberta} rotulo="fila" linha={linhaDaFila} detalhe={detalheDaFila}
          grupos={ordem === 'previsao' ? GRUPOS_DO_RECEBIMENTO : undefined} grupoDe={(l) => grupoDoRecebimento(l.dados, hoje)}
          ladoDaLinha={(l) => <label className="acn-rec-caixa" title="Marque as entregas do mesmo fornecedor que vieram na mesma NF">{caixaDeMarcar(l)}</label>}
          ferramentas={<span className="acn-rec-conta">{contagemDaFila} {atualizada}</span>} avisoFora={erroPedidos || loading || (aberta && !linhasDaLista.some((l) => chaveNaLista(l.dados) === aberta)) ? null : undefined /* o detalhe já diz que ela saiu da fila */} aviso={vazio ?? undefined}
          semEscolha="Escolha uma entrega para ver o que deve chegar, para onde levar e receber." />
      )}
      {visao === 'tabela' && (
        <div className="acn-rec-card"><BlocoVn titulo={contagemDaFila} extra={atualizada}>
          {vazio ?? (visiveis.length > 0 && <div className="acn-rolagem">
          <table className="acn-tabela">
            <thead><tr><th className="acn-rec-marca" title="Marque as linhas do mesmo fornecedor que vieram na mesma NF">Mesma NF</th><th>Pedido / OC</th><th>O que deve chegar</th><th>Fornecedor</th><th>Qtd</th>{verValores && <th>Valor</th>}<th>Previsão</th><th>Ação</th></tr></thead>
            <tbody>
              {visiveis.map((l) => {
                const { p, e, chave, varias, recebidas, lista, lotesDela, dados, destino, esperasDoPedido } = l;
                const atr = estaAtrasada(dados, hoje);
                const aMostrar = itensAMostrar(l);
                const semItens = quantidadeSemItens(l);
                const itensDaEngenharia = lista.itens.filter((i) => esperasDoItem(esperasDoPedido, i).length > 0).length;
                return (
                <tr key={chave} className={atr ? 'acn-linha-alerta' : undefined} data-recebimento-pedido={p.numero_pedido} data-recebimento-fornecedor={varias ? e!.fornecedor : undefined}>
                  <td className="acn-rec-marca"><input type="checkbox" checked={marcadas.has(chave)} onChange={(ev) => marcar(chave, ev.target.checked)} data-marcar-linha
                    aria-label={`Marcar ${p.numero_pedido || 'o pedido'} de ${dados.fornecedor || 'fornecedor sem nome'} para receber em sequência com a mesma NF`} /></td>
                  <td>{p.numero_pedido || '—'}{p.numero_oc ? <div className="acn-fraco">{p.numero_oc}</div> : null}
                    {dados.para && <div className="acn-fraco acn-rec-para" data-para-quem>Para: {dados.para}</div>}
                    <div className="acn-rec-levar" data-levar-para={destino.setor}>Levar para: <strong>{textoDoDestino(destino, itensDaEngenharia)}</strong>
                      {!destino.certo && <> <Selo familia="atencao" ponto={false} title={destino.detalhe}>confira</Selo></>}</div>
                    {varias && recebidas.length > 0 && <div className="acn-fraco">Já recebidos: {recebidas.map((r) => `${r.fornecedor}${r.data_recebimento_real ? ` (${dataCurta(r.data_recebimento_real)})` : ''}`).join(' · ')}</div>}
                  </td>
                  <td className="acn-texto-longo">{nomeDoPedido(p) || '—'}
                    {lotesDela.length > 0 && <div data-selo-parcial><Selo familia="atencao" ponto={false} title={resumoDosLotes(lotesDela)}>Parcial: {resumoDosLotes(lotesDela)}</Selo></div>}
                    {lotesDela.length > 0 && aMostrar.length > 0 && <div className="acn-fraco acn-rec-resumo">Falta:</div>}
                    <ResumoDosItensNaLinha itens={aMostrar} />
                    {lista.perdidas.length > 0 && <div><Selo familia="erro" ponto={false} title="A entrega aponta itens que não estão mais na lista do pedido: abra o pedido">Itens fora da lista do pedido</Selo></div>}{esperasDoPedido.length > 0 && <div><Selo familia="atencao" ponto={false} title={esperasDoPedido.map((x) => `${String(x.demanda.titulo ?? '')} — espera: ${String(x.item.nome ?? '')}`).join(' | ')}>Engenharia espera item desta compra</Selo></div>}</td>
                  <td>{dados.fornecedor || '—'}</td>
                  <td className="acn-num">{aMostrar.length === 1 ? `${quantidadeBr(aMostrar[0].esperado)}${aMostrar[0].unidade ? ` ${aMostrar[0].unidade}` : ''}` : aMostrar.length > 1 ? `${aMostrar.length} itens` : semItens != null ? quantidadeBr(semItens) : (p.quantidade ?? '—')}</td>
                  {verValores && <td className="acn-num">{fmt(varias ? valorDaEntrega(p, e) : p.valor_compra)}</td>}
                  <td>{p.coletado_em ? <>Coletado em {fmtDt(p.coletado_em)}{p.coletado_por_nome ? <div className="acn-fraco">por {p.coletado_por_nome}</div> : null}</> : fmtDt(e?.data_prevista ?? p.data_prevista_recebimento)}{p.coletado_em && <> <Selo familia="info" ponto={false}>coleta</Selo></>}{atr && <> <Selo familia="erro" ponto={false}>atrasado</Selo></>}{dados.divergencia && <> <Selo familia="erro" ponto={false}>divergência</Selo></>}</td>
                  <td><div className="acn-dev-acoes">
                    {acoesDaLinha(l, true)}
                  </div></td>
                </tr>
                );
              })}
            </tbody>
          </table>
          </div>)}
        </BlocoVn></div>
      )}
      {/* sempre montados, como antes: leem uma vez e dão o número dos botões das visões */}
      <div hidden={visao !== 'dia' && visao !== 'tabela'}>
        <RecebidosDoDia versao={versaoDoDia} esperas={esperas as Map<string, EsperaDoPedido[]>} aoContar={contarDia}
          onVerPedido={(id, numero) => setModalVer({ pedido: { id, numero_pedido: numero } as PedidoCompra, entrega: null, soLeitura: true })} />
      </div>
      <div hidden={visao !== 'patio' && visao !== 'tabela'}><QuadroRetornosDePatio aoContar={contarPatio} /></div>
      {visao !== 'lista' && rodape}
    </TelaVn>

      {modalVer && (
        <ModalVerPedido pedido={modalVer.pedido} entrega={modalVer.entrega} currentUser={currentUser} receberDesligado={!!erroEntregas}
          onClose={() => setModalVer(null)}
          onReceber={modalVer.soLeitura ? undefined : (pedidoInteiro, entrega) => { setModalVer(null); setModalReceber({ pedido: pedidoInteiro, entrega, nf: nfDaChave }); }} />
      )}
      {modalChegada && <ModalChegadaDeItens pedido={modalChegada} currentUser={currentUser} onClose={() => setModalChegada(null)} onSalvo={() => fetchAll(true)} />}
      {modalReceber && (
        <ModalReceberPedido pedido={modalReceber.pedido} entrega={modalReceber.entrega} currentUser={currentUser} nfInicial={modalReceber.nf}
          onClose={() => setModalReceber(null)}
          onFeito={() => { setModalReceber(null); setBusca(''); fetchAll(true); }} />
      )}
      {sequencia && (
        <ModalReceberPedido key={`seq-${sequencia.indice}`} pedido={sequencia.fila[sequencia.indice].p} entrega={sequencia.fila[sequencia.indice].e} currentUser={currentUser}
          nfInicial={sequencia.nf} diaInicial={sequencia.dia || null} sequencia={{ posicao: sequencia.indice + 1, total: sequencia.fila.length, feitos: sequencia.feitos }}
          onClose={aoFecharNaSequencia} onFeito={aoFeitoNaSequencia} />
      )}
    </>
  );
}

export default function LogisticaTab({ currentUser }: { currentUser: UsuarioLogado }) {
  // 26/11/2026 (plano de endereços, Fase 4): a aba aberta tem endereço na barra (`#/logistica/fretes`); a aba de sempre, o Histórico, é `#/logistica`.
  // 26/11/2026: o recado da Menção de frete (`frete_aprovacao`) só é atendido pelo painel de Fretes, que só existe com a aba Fretes aberta; a Logística abre no Histórico e o clique
  // na Menção não abria o frete (o recado ficava guardado, esperando). Quem chega com esse recado parte da aba Fretes (`inicial`: o endereço, se disser a aba, manda) e, com a tela
  // já aberta em outra aba, o efeito logo abaixo a troca. O recado NÃO é apagado aqui: quem o consome é o painel de Fretes, ao montar.
  const recadoDeFrete = () => (window as Livre).__acnDeepLink?.contexto === 'frete_aprovacao';
  const pedeUmFrete = () => registroDaTelaNoEndereco(enderecoAtual(), 'logistica')?.tipo === 'frete';
  const [abaLog, setAbaLog] = useAbaNoEndereco({ tela: 'logistica', inicial: () => (recadoDeFrete() || pedeUmFrete() ? 'fretes' : null) });
  // 24/12/2026: o pedido de frete tem endereço (`#/logistica/frete/<código>`) e mora na aba Fretes: com a tela já aberta noutra aba, o endereço de um frete (atalho da OP, link, Voltar) troca para ela
  useEffect(() => {
    const sincronizar = () => { if (pedeUmFrete()) setAbaLog('fretes'); };
    sincronizar();
    return aoMudarEndereco(sincronizar, { internas: true });
  }, []);
  useEffect(() => {
    const irParaFretes = () => { if (recadoDeFrete()) setAbaLog('fretes'); };
    window.addEventListener('acn:abrir-registro', irParaFretes);
    return () => window.removeEventListener('acn:abrir-registro', irParaFretes);
  }, []);
  const [manifestos, setManifestos] = useState<ManifestoLog[]>([]);
  const [pedidosCompra, setPedidosCompra] = useState<Livre[]>([]);
  const [entregasDosPedidos, setEntregasDosPedidos] = useState<{ linhas: Livre[]; erro: string | null }>({ linhas: [], erro: null });
  const [loading, setLoading] = useState(false);
  const [erroDoHistorico, setErroDoHistorico] = useState('');
  const [visaoDoHist, setVisaoDoHist] = useState(visaoDoHistorico);   // Lista ou Tabela, lembrada neste navegador
  const [filtroDoHist, setFiltroDoHist] = useState<FiltroDoHistorico>({ busca: '', tipo: '' });
  const [registroAberto, setRegistroAberto] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(FORM_VAZIO);
  const [fotos, setFotos] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [modalVer, setModalVer] = useState<ManifestoLog | null>(null);
  const [modalDetalhes, setModalDetalhes] = useState<ManifestoLog | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const carregarScript = (url: string) => new Promise<unknown>((res: (v?: unknown) => void, rej) => {
    if (document.querySelector(`script[src="${url}"]`)) { res(); return; }
    const s = document.createElement('script'); s.src = url;
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });

  const gerarPDF = async (m: ManifestoLog) => {
    try {
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      await carregarScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
    } catch(e) { alert('Erro ao carregar biblioteca PDF. Verifique sua conexao com a internet.'); return; }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const fmtDtHr = (d: string | null | undefined) => d ? new Date(d).toLocaleString('pt-BR') : '—';

    // Cabecalho principal
    doc.setFillColor(...COR_DO_PDF.faixa);
    doc.rect(0, 0, 210, 22, 'F');
    doc.setFillColor(...COR_DO_PDF.marca);   // o tipo está escrito na faixa: a cor por tipo saiu (letra branca não se lia no verde nem no amarelo)
    doc.rect(0, 22, 210, 8, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14); doc.setFont('helvetica', 'bold');
    doc.text('ACN SINAL VERDE — CONTROLE LOGISTICO', 14, 10);
    doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, 14, 17);

    doc.setFontSize(11); doc.setFont('helvetica', 'bold');
    doc.text(`COMPROVANTE DE ${(m.tipo||'MOVIMENTACAO').toUpperCase()}`, 14, 27);
    doc.setTextColor(0, 0, 0);

    // Numero do registro (canto superior direito)
    doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.setTextColor(216, 224, 229);
    doc.text(`ID: ${(m.id||'').toString().slice(0,8).toUpperCase()}`, 170, 10);
    doc.setTextColor(0, 0, 0);

    // Dados principais
    doc.autoTable({
      startY: 34,
      head: [['INFORMACOES DA MOVIMENTACAO', '', '', '']],
      body: [
        ['Tipo de Operacao', m.tipo || '—', 'Data', fmtDt(m.data)],
        ['Remetente', m.remetente || '—', 'Destinatario', m.destinatario || '—'],
        ['Tipo de Mercadoria', m.tipo_mercadoria || '—', 'Quantidade', m.quantidade ? `${m.quantidade} un.` : '—'],
        ['Descricao da Mercadoria', { content: m.descricao || '—', colSpan: 3 }, '', ''],
        ['NF de Referencia', m.nf_referencia || '—', 'Placa do Veiculo', m.veiculo_placa || '—'],
        ['Peso (kg)', m.peso ? `${m.peso} kg` : '—', 'Registrado por', m.criado_por_nome || m.criado_por || '—'],
        ['Observacoes', { content: m.observacoes || '—', colSpan: 3 }, '', ''],
      ],
      headStyles: { ...CABECA_DO_PDF, fontSize: 10 },
      bodyStyles: { fontSize: 9 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 42, fillColor: COR_DO_PDF.zebra },
        2: { fontStyle: 'bold', cellWidth: 42, fillColor: COR_DO_PDF.zebra },
      },
      theme: 'grid',
      styles: { lineColor: COR_DO_PDF.linha, lineWidth: 0.3 },
    });

    let y = doc.lastAutoTable.finalY + 8;

    // Fotos
    const fotos = Array.isArray(m.fotos) ? m.fotos : [];
    if (fotos.length > 0) {
      if (y > 200) { doc.addPage(); y = 14; }
      doc.setFillColor(...COR_DO_PDF.faixa); doc.rect(14, y, 182, 7, 'F');
      doc.setTextColor(255,255,255); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
      doc.text('REGISTRO FOTOGRAFICO', 16, y + 5);
      doc.setTextColor(0,0,0); doc.setFont('helvetica', 'normal');
      y += 10;

      const IMG_W = 55; const IMG_H = 40; const GAP = 5;
      let col = 0;
      for (const url of fotos) {
        try {
          const resp = await fetch((await urlDoArquivo(url)) || url);
          const blob = await resp.blob();
          const ext = blob.type.includes('png') ? 'PNG' : 'JPEG';
          const dataUrl = await new Promise(r => {
            const fr = new FileReader(); fr.onload = e => r(e.target!.result); fr.readAsDataURL(blob);
          });
          const x = 14 + col * (IMG_W + GAP);
          if (y + IMG_H > 272) { doc.addPage(); y = 14; col = 0; }
          doc.addImage(dataUrl, ext, x, y, IMG_W, IMG_H);
          col++;
          if (col >= 3) { col = 0; y += IMG_H + GAP; }
        } catch(e) {
          console.warn('Falha ao carregar foto:', e);
        }
      }
      if (col > 0) y += IMG_H + GAP;
      y += 4;
    }

    // Bloco de assinaturas
    if (y > 235) { doc.addPage(); y = 14; }

    doc.setFillColor(...COR_DO_PDF.faixa); doc.rect(14, y, 182, 7, 'F');
    doc.setTextColor(255,255,255); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    doc.text('ASSINATURAS', 16, y + 5);
    doc.setTextColor(0,0,0); doc.setFont('helvetica', 'normal');
    y += 10;

    // Caixa Remetente
    doc.setDrawColor(150,150,150); doc.setLineWidth(0.5);
    doc.rect(14, y, 85, 38);
    doc.setFontSize(8); doc.setFont('helvetica', 'bold');
    doc.text('REMETENTE / EXPEDIDOR', 16, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7); doc.setTextColor(...COR_DO_PDF.apagado);
    doc.text('Nome:', 16, y + 15);
    doc.line(26, y + 15, 96, y + 15);
    doc.text('Assinatura:', 16, y + 25);
    doc.line(34, y + 25, 96, y + 25);
    doc.text('Data: ____/____/________', 16, y + 34);
    doc.setTextColor(0,0,0);

    // Caixa Destinatario/Recebedor
    doc.rect(111, y, 85, 38);
    doc.setFontSize(8); doc.setFont('helvetica', 'bold');
    doc.text('DESTINATARIO / RECEBEDOR', 113, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7); doc.setTextColor(...COR_DO_PDF.apagado);
    doc.text('Nome:', 113, y + 15);
    doc.line(123, y + 15, 193, y + 15);
    doc.text('Assinatura:', 113, y + 25);
    doc.line(131, y + 25, 193, y + 25);
    doc.text('Data: ____/____/________', 113, y + 34);
    doc.setTextColor(0,0,0);

    y += 46;

    // Rodape
    doc.setFontSize(7); doc.setTextColor(150,150,150);
    doc.text('Documento emitido pelo sistema ACN Sinal Verde. Guarde este comprovante.', 14, y + 4);

    const nomeArq = `Comprovante_${m.tipo||'Log'}_${(m.remetente||'').replace(/\s/g,'_').slice(0,15)}_${(m.data||'').toString().slice(0,10)}.pdf`;
    doc.save(nomeArq);
  };

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    const [{ data: mData, error: erroM }, { data: pcData }] = await Promise.all([
      supabase.from('logistica_manifestos').select('*').order('data', { ascending: false }),
      supabase.from('pcp_pedidos_compra').select('id, numero_pedido, descricao_material, data_prevista_recebimento, status_compra, fornecedor, vencedoras, vencedora_id, tem_divergencia').eq('status_compra', 'Comprado').or('forma_recebimento.is.null,forma_recebimento.eq.envio,coletado_em.not.is.null').order('data_prevista_recebimento', { ascending: true }),
    ]);
    setErroDoHistorico(erroM?.message || '');   // leitura recusada nunca vale como "nenhum registro": a lista de antes fica
    if (!erroM) setManifestos(mData || []);
    setPedidosCompra(pcData || []);
    setEntregasDosPedidos(await lerEntregasDosPedidos(pcData || []));   // E4: pedido de vários fornecedores mostra a data de cada um
    setLoading(false);
  };

  const handleFotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFotos(prev => [...prev, ...files].slice(0, 6));
  };

  const removerFoto = async (i: number) => { if (!await confirmarRemocao('esta foto')) return; setFotos(prev => prev.filter((_,idx)=>idx!==i)); };

  const salvar = async () => {
    if (!form.descricao || !form.remetente) { alert('Preencha remetente e descricao!'); return; }
    // 14/12/2026: também por aqui zeros não valem como número de nota (o campo pode ficar em branco, como sempre)
    if (form.tipo === 'Recebimento' && ehNumeroZerado(form.nf_referencia)) { alert(`"${form.nf_referencia.trim()}" não é um número de nota. Digite o número, marque "Chegou sem o número da nota" ou deixe em branco.`); return; }
    setUploading(true);

    // 17/11/2026 (entrega por fornecedor, E2): recebimento ligado a um pedido de VÁRIOS fornecedores não se registra por aqui — cada fornecedor é recebido
    // por vez, na aba "Aguardando Recebimento". A conferência vem ANTES de subir foto ou gravar o manifesto: se não puder seguir, nada é salvo.
    let pedidoDoRecebimento: PedidoCompra | null = null, entregaDoRecebimento: Entrega | null = null;
    if (form.tipo === 'Recebimento' && form.pedido_compra_id && form.nf_conferida) {
      const [{ data: pd, error: erroPd }, ent] = await Promise.all([
        supabase.from('pcp_pedidos_compra').select('*').eq('id', form.pedido_compra_id).maybeSingle(),
        lerEntregas([form.pedido_compra_id]),
      ]);
      if (erroPd || !pd || ent.erro) { alert('Não foi possível conferir os fornecedores do pedido (' + (erroPd?.message || ent.erro || 'pedido não encontrado') + '). Nada foi salvo; tente de novo.'); setUploading(false); return; }
      const abertasDoRecebimento = abertasDoPedido(entregasDoPedido(pd, ent.linhas));
      if (abertasDoRecebimento.length > 1) {
        alert(`O pedido ${pd.numero_pedido} tem ${abertasDoRecebimento.length} fornecedores a receber (${abertasDoRecebimento.map((e) => e.fornecedor).join(', ')}). O recebimento é de um fornecedor por vez: faça-o na aba "Aguardando Recebimento", no botão Receber da linha de cada fornecedor.\n\nNada foi salvo.`);
        setUploading(false); return;
      }
      // 11/12/2026: pedido com lote parcial aberto só se recebe pela janela da fila, que soma os lotes (por aqui a entrega levaria só este registro e os lotes ficariam abertos)
      const lt = await lerLotes([String(pd.id)]);
      if (lt.erro) { alert('Não foi possível conferir os lotes parciais do pedido (' + lt.erro + '). Nada foi salvo; tente de novo.'); setUploading(false); return; }
      if (lt.lotes.length) {
        alert(`Parte do pedido ${pd.numero_pedido} já chegou em lote parcial (${resumoDosLotes(lt.lotes)}). O resto se recebe na aba "Aguardando Recebimento", no botão Receber da linha do pedido, para a entrega somar os lotes.\n\nNada foi salvo.`);
        setUploading(false); return;
      }
      pedidoDoRecebimento = pd; entregaDoRecebimento = abertasDoRecebimento[0] || null;
    }

    // Upload fotos
    const fotosUrls = [];
    const falhasFotos: string[] = [];   // 16/10/2026: a foto que não subia era descartada em silêncio e o registro era salvo sem ela
    for (const f of fotos) {
      const ext = f.name.split('.').pop();
      const path = `logistica/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { valor, erro: erroFoto } = await enviarArquivoPrivado(path, f, f.type || undefined);
      if (erroFoto || !valor) { falhasFotos.push(`${f.name}: ${explicarErroDeEnvio(erroFoto, f)}`); continue; }
      fotosUrls.push(valor);
    }
    if (falhasFotos.length && !await confirmar('Estas fotos NÃO foram enviadas:\n\n' + falhasFotos.join('\n') + '\n\nSalvar o registro mesmo assim, sem elas?')) { setUploading(false); return; }

    const payload = {
      ...form,
      volume: form.volume ? parseFloat(String(form.volume).replace(',','.')) : null,
      fotos: fotosUrls,
      pedido_compra_id: form.pedido_compra_id || null,
      criado_por: currentUser?.email,
      criado_por_nome: currentUser?.nome,
    };
    const { error } = await supabase.from('logistica_manifestos').insert([payload]);
    if (error) { alert('Erro ao salvar: ' + error.message); }
    else {
      // Recebimento vinculado a pedido de compra: só fecha a compra e libera o
      // faturamento se a NF do fornecedor foi conferida (gate real, Fase 3).
      // Sem conferência, o manifesto fica registrado mas a compra continua
      // 'Comprado' — divergência a resolver antes de fechar.
      if (pedidoDoRecebimento) {
        const agora = new Date().toISOString();
        const informada = parseFloat(String(form.quantidade).replace(',', '.'));
        // 17/11/2026 (E2): este caminho também passa pelo recebimento por fornecedor (a conferência acima garante que há UM fornecedor aberto, no máximo):
        // o pedido só vira 'Recebido' e o faturamento só é liberado quando nenhum fornecedor ficou aberto. 'Recebido' — ver a nota no modal de recebimento (24/09/2026)
        const res = await receberEntrega(pedidoDoRecebimento, entregaDoRecebimento || { id: null, cotacao_id: pedidoDoRecebimento.vencedora_id || null, fornecedor: pedidoDoRecebimento.fornecedor || 'Fornecedor' },
          { confere: true, numero_nf: String(form.nf_referencia || '').trim(), data_recebimento_real: form.data, quantidade_recebida: informada > 0 ? informada : null, observacoes: form.observacoes || null, user: currentUser });
        const atualizado = res.erro ? { erro: res.erro } : await atualizarPedidoAposRecebimento(pedidoDoRecebimento, res);
        let errFat: { message: string } | null = null;
        if (!atualizado.erro && res.fechouPedido) {
          const r = await supabase.from('pcp_pedidos_faturamento')
            .update({ recebimento_confirmado: true, recebimento_confirmado_em: agora, status_faturamento: 'liberado' })
            .eq('pedido_id', pedidoDoRecebimento.id);
          errFat = r.error;
        }
        if (atualizado.erro || errFat) {
          alert('Manifesto salvo, mas houve erro ao atualizar o pedido de compra/faturamento: ' + (atualizado.erro || errFat?.message) + '. Verifique manualmente.');
        }
        if (!atualizado.erro && res.fechouPedido) await avisarPcpDaCompra(pedidoDoRecebimento, currentUser);
        // 10/12/2026: o recebimento por este caminho também entra no histórico da requisição, com quem recebeu (ver o recebimento pela janela, acima)
        if (!atualizado.erro) {
          const noHistorico = await registrarHistorico(pedidoDoRecebimento.id, registroDoRecebimento({
            confere: true, fechou: res.fechouPedido, fornecedor: entregaDoRecebimento?.fornecedor || pedidoDoRecebimento.fornecedor || null, varias: res.total > 1, faltam: res.faltam,
            numeroNf: String(form.nf_referencia || '').trim(), dia: form.data, quantidade: informada > 0 ? informada : null,
            quemNome: currentUser?.nome || null, quemEmail: currentUser?.email || null, caminho: 'novo_registro',
          }), currentUser);
          if (!noHistorico) alert('O recebimento foi registrado, mas NÃO entrou no histórico da requisição no Compras (falha ao gravar o histórico). Avise o Compras de quem recebeu.');
        }
        // Reposição de estoque recebida por este caminho também tem de entrar no saldo. Antes só a janela "Receber"
        // creditava; aqui a compra fechava e o estoque ficava parado (achado com o pedido PC-FU6DS9, 29/09/2026).
        // Entra a quantidade informada no registro; sem ela, a quantidade comprada.
        if (!atualizado.erro) {
          const { data: pedidoInteiro, error: erroDoPedido } = await supabase.from('pcp_pedidos_compra').select('*').eq('id', pedidoDoRecebimento.id).maybeSingle();
          if (erroDoPedido || !pedidoInteiro) alert('Recebimento registrado, mas não foi possível dar entrada no estoque: o pedido não foi lido. Faça a entrada pela tela do Estoque.');
          else {
            const lista = itensDaEntrega(pedidoInteiro as PedidoCompra, entregaDoRecebimento, res.total > 1, new Map()).itens;
            const reposicao = String(pedidoInteiro.vinculo_tipo || '').startsWith('estoque') && pedidoInteiro.vinculo_id ? String(pedidoInteiro.vinculo_id) : null;
            // o registro tem um número só: com vários itens e um número diferente do comprado, não dá para saber o que chegou de cada um
            const incerto = lista.length > 1 && informada > 0 && Math.round(informada * 1000) !== Math.round(lista.reduce((s, it) => s + it.esperado, 0) * 1000);
            const totalInformado = informada > 0 ? informada : (Number(pedidoInteiro.quantidade_comprada ?? pedidoInteiro.quantidade) || 0);
            const linhas = incerto ? [] : linhasDaEntrada({
              itens: lista.map((it) => ({ indice: it.indice, nome: it.nome, itemId: it.itemId, recebido: lista.length === 1 && informada > 0 ? informada : it.esperado })), dosLotes: new Map(),
              semLista: lista.length ? null : { nome: String(pedidoInteiro.descricao_material || 'Material'), total: totalInformado, agora: totalInformado },
              itemDaReposicao: reposicao,
            });
            const semDivisao = itensDaEntrega(pedidoInteiro as PedidoCompra, entregaDoRecebimento, res.total > 1, new Map()).semDivisao;
            const parte = lista.length && !semDivisao ? '' : String(entregaDoRecebimento?.cotacao_id ?? pedidoInteiro.vencedora_id ?? '');
            const est = await lerEstoqueDoRecebimento(String(pedidoInteiro.id), linhas.map((l) => l.itemDoPedido || '').filter(Boolean));
            const resolvidas = resolver(linhas, parte, est.anteriores, est.ultimoFator, {});
            // item que vem em embalagem e nunca foi recebido: o fator ninguém disse, então não entra sozinho
            const semFator = resolvidas.filter((l) => l.itemId && !est.ultimoFator.has(l.itemId) && (est.itens.get(l.itemId)?.embalagem || 1) > 1);
            const comItem = est.erro ? [] : resolvidas.filter((l) => l.itemId && !semFator.includes(l));
            const r = await receberNoEstoque(String(pedidoInteiro.id), parte, comItem, currentUser);
            const semItem = resolvidas.filter((l) => !l.itemId && !l.fora).map((l) => l.nome);
            const recado = [
              r.erro ? 'Recebimento registrado, mas não foi possível dar entrada no estoque: ' + r.erro : textoDaEntrada(comItem, r.retorno),
              est.erro ? 'Não foi possível dar entrada no estoque (' + est.erro + '). Faça a entrada pela tela do Estoque.' : '',
              incerto ? 'Nada entrou no estoque: o pedido tem vários itens e a quantidade informada é diferente da comprada. Faça a entrada pela tela do Estoque.' : '',
              semFator.length ? `Vêm em embalagem e não entraram no estoque: ${semFator.map((l) => l.nome).join(', ')}. Faça a entrada pela tela do Estoque.` : '',
              semItem.length ? `Sem item do cadastro, não entraram no estoque: ${semItem.join(', ')}. Se forem de estoque, faça a entrada pela tela do Estoque.` : '',
            ].filter(Boolean).join('\n\n');
            if (recado) alert(recado);
          }
        }
      }
      setForm(FORM_VAZIO); setFotos([]); setShowForm(false); fetchAll();
    }
    setUploading(false);
  };

  const fecharForm = () => { setShowForm(false); setFotos([]); };
  const rodape = <DemandaFooter setor="Logistica" />;
  const abas = (
    <AbasVn ativa={abaLog} onChange={setAbaLog} itens={[
      { id: 'recebimento', rotulo: 'Aguardando Recebimento', icone: mdiPackageDown },
      { id: 'historico',   rotulo: 'Histórico / Novo Registro', icone: mdiClipboardTextClockOutline },
      { id: 'relatorio',   rotulo: 'Relatório IN/OUT', icone: mdiChartBar },
      { id: 'fretes',      rotulo: 'Fretes', icone: mdiTruckOutline },
    ]} />
  );
  return (
    <div className="acn-vn acn-vn-tela acn-log-moldura">
      {abas}
      {/* os Fretes têm barra e visões próprias */}
      {abaLog === 'fretes' ? <FretesPanel currentUser={currentUser} />
        /* 26/10/2026: o que saiu da vistoria de pátio também volta pela Logística (visão "Volta do pátio", e embaixo da Tabela) */
        : abaLog === 'recebimento' ? <PainelRecebimento currentUser={currentUser} rodape={rodape} onRegistrarSemPedido={(rascunho) => { setForm({ ...FORM_VAZIO, data: hojeISO(), ...rascunho }); setFotos([]); setShowForm(true); setAbaLog('historico'); }} />
          : abaLog === 'relatorio' ? <TelaVn className="acn-log" rola><RelatorioLogistica />{rodape}</TelaVn>
            : (
              <TelaVn className="acn-log" rola={visaoDoHist === 'tabela'} barra={
                <BarraDoHistorico filtro={filtroDoHist} mudar={setFiltroDoHist} registros={manifestos} visao={visaoDoHist} escondida={visaoDoHist === 'lista' && !!registroAberto}
                  aoTrocarVisao={v => { guardarVisaoDoHistorico(v); setVisaoDoHist(v); }}
                  novo={<Botao variante="primario" icone={mdiPlus} onClick={() => { setForm(FORM_VAZIO); setFotos([]); setShowForm(true); }}>Novo Registro</Botao>} />}>
                <HistoricoDaLogistica registros={manifestos} filtro={filtroDoHist} lendo={loading} erro={erroDoHistorico} visao={visaoDoHist} escolhido={registroAberto} aoEscolher={setRegistroAberto}
                  aoVer={setModalDetalhes} aoVerFotos={setModalVer} aoGerarPDF={gerarPDF} aoRecarregar={fetchAll} />
                {visaoDoHist === 'tabela' && rodape}
              </TelaVn>
            )}

        {abaLog === 'historico' && showForm && (
          <JanelaVn className="acn-log-novo" tamanho="media" naoFechaFora /* era formulário na página; o rascunho da nota lida não pode se perder num clique fora */ titulo="Novo registro" sub="Envio, recebimento ou transferência de mercadorias" onFechar={() => { if (!uploading) fecharForm(); }}
            rodape={<>
              <Botao variante="primario" onClick={salvar} disabled={uploading}>{uploading ? 'Salvando...' : 'Registrar'}</Botao>
              <Botao variante="secundario" onClick={fecharForm} disabled={uploading}>Cancelar</Botao>
            </>}>
          <div className="acn-rec-corpo acn-form-cheio">
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Tipo</label>
                <select className="acn-input" value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>
                  {TIPOS_MANIFESTO.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="acn-label">Data</label>
                <input type="date" className="acn-input" value={form.data} onChange={e=>setForm({...form,data:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Remetente *</label>
                <input className="acn-input" placeholder="Quem enviou" value={form.remetente} onChange={e=>setForm({...form,remetente:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Destinatario</label>
                <input className="acn-input" placeholder="Quem recebe" value={form.destinatario} onChange={e=>setForm({...form,destinatario:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">Tipo de Mercadoria</label>
                <select className="acn-input" value={form.tipo_mercadoria} onChange={e=>setForm({...form,tipo_mercadoria:e.target.value})}>
                  {TIPOS_MERCADORIA.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group acn-campo-largo">
                <label className="acn-label">Descricao da Mercadoria *</label>
                <input className="acn-input" value={form.descricao} onChange={e=>setForm({...form,descricao:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Quantidade</label>
                <input type="number" className="acn-input" value={form.quantidade} onChange={e=>setForm({...form,quantidade:e.target.value})} />
              </div>
              <div className="form-group">
                <label className="acn-label">Peso (kg)</label>
                <input type="number" step="0.1" className="acn-input" value={form.peso} onChange={e=>setForm({...form,peso:e.target.value})} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="acn-label">NF Referencia</label>
                <input className="acn-input" value={ehSemNf(form.nf_referencia) ? '' : form.nf_referencia} disabled={ehSemNf(form.nf_referencia)} placeholder={ehSemNf(form.nf_referencia) ? SEM_NF : ''} aria-label="NF de referência" onChange={e=>setForm({...form,nf_referencia:e.target.value})} />
                {form.tipo === 'Recebimento' && (
                  <label className="acn-check acn-rec-semnf">
                    <input type="checkbox" checked={ehSemNf(form.nf_referencia)} onChange={e=>setForm({...form,nf_referencia: e.target.checked ? SEM_NF : ''})} />
                    Chegou sem o número da nota
                  </label>
                )}
              </div>
              <div className="form-group">
                <label className="acn-label">Placa do Veiculo</label>
                <input className="acn-input" value={form.veiculo_placa} onChange={e=>setForm({...form,veiculo_placa:e.target.value})} />
              </div>
              <div className="form-group acn-campo-largo">
                <label className="acn-label">Observacoes</label>
                <textarea className="acn-input" rows={3} value={form.observacoes} onChange={e=>setForm({...form,observacoes:e.target.value})} />
              </div>
            </div>

            {/* VINCULAR PEDIDO DE COMPRA — só para Recebimento */}
            {form.tipo === 'Recebimento' && pedidosCompra.length > 0 && (
              <div className="form-row">
                <div className="form-group">
                  <label className="acn-label">Vincular Pedido de Compra (opcional)</label>
                  <select className="acn-input" value={form.pedido_compra_id}
                    onChange={e => setForm({...form, pedido_compra_id: e.target.value})}>
                    <option value="">— Não vincular —</option>
                    {pedidosCompra.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.numero_pedido ? `#${p.numero_pedido} — ` : ''}{p.descricao_material || '(sem descrição)'}
                        {(() => { const e = entregasDoPedido(p as PedidoCompra, entregasDosPedidos.linhas); return e.length > 1 && !entregasDosPedidos.erro ? ` · Prev: ${frasePorFornecedor(e, hojeISO())}` : p.data_prevista_recebimento ? ` · Prev: ${new Date(p.data_prevista_recebimento.slice(0,10) + 'T12:00:00').toLocaleDateString('pt-BR')}` : ''; })()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* CONFERÊNCIA TÉCNICA — só quando há pedido de compra vinculado (Fase 3) */}
            {form.tipo === 'Recebimento' && form.pedido_compra_id && (
              <div className="acn-quadro">
                <div className="acn-quadro-titulo">Conferência Técnica — necessária pra fechar a compra e liberar o pagamento da NF</div>
                <div className="form-row">
                  <div className="form-group acn-campo-largo">
                    <label className="acn-label">Números de Série Recebidos</label>
                    <input className="acn-input" value={form.seriais}
                      placeholder="Ex: SN12345, SN12346..."
                      onChange={e=>setForm({...form,seriais:e.target.value})} />
                  </div>
                  <div className="form-group">
                    <label className="acn-label">Volume (embalagens)</label>
                    <input className="acn-input" type="number" value={form.volume}
                      onChange={e=>setForm({...form,volume:e.target.value})} />
                  </div>
                </div>
                <label className="acn-check">
                  <input type="checkbox" checked={form.nf_conferida} onChange={e=>setForm({...form,nf_conferida:e.target.checked})} />
                  NF do fornecedor confere com o que chegou
                </label>
                {!form.nf_conferida && (
                  <Faixa tom="atencao">
                    Sem marcar isso, o registro fica salvo mas a compra continua "Comprado" — não fecha e não libera o pagamento.
                  </Faixa>
                )}
              </div>
            )}

            {/* FOTOS */}
            <div className="form-group">
              <label className="acn-label">Fotos (max 6)</label>
              <div className="acn-fotos">
                {fotos.map((f,i) => (
                  <div key={i} className="acn-foto-mini">
                    <img src={URL.createObjectURL(f)} alt="foto" />
                    <Botao pequeno variante="perigo" icone={mdiClose} aria-label="Remover foto" title="Remover foto" onClick={()=>removerFoto(i)} />
                  </div>
                ))}
                {fotos.length < 6 && (
                  <Botao variante="secundario" icone={mdiImagePlusOutline} onClick={()=>fileRef.current?.click()}>
                    Foto
                  </Botao>
                )}
                <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handleFotos} />
              </div>
            </div>

          </div>
          </JanelaVn>
        )}

      {modalDetalhes && <JanelaDetalhes m={modalDetalhes} onFechar={() => setModalDetalhes(null)} aoGerarPDF={() => { const m = modalDetalhes; setModalDetalhes(null); gerarPDF(m); }} />}
      {modalVer && <JanelaFotos m={modalVer} onFechar={() => setModalVer(null)} />}
    </div>
  );
}
