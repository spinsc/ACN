// A aba "Notas de entrada" do Fiscal (03/12/2026, E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): a pessoa solta os XMLs das notas que os fornecedores emitiram CONTRA a ACN e a DETECH
// e o sistema as guarda (cabeçalho, itens, parcelas e o XML). Os arquivos são lidos neste computador e NADA vai ao banco enquanto a pessoa não clicar em "Guardar". Esta fatia não cria
// fornecedor, não mexe em item nem em estoque e não gera título: é só o arquivo das notas recebidas, com a conferência (regras puras em FiscalEntrada.ts).
// Visual novo (etapa 21, 26/12/2026): no Fiscal e no Compras, Lista com o documento ao lado, ou Tabela; o primeiro item da Lista é "Receber documentos" (soltar, emissor e Guardar).
// No Financeiro, que ainda não migrou (etapa 20), só a Tabela.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiFileUploadOutline, mdiDeleteOutline, mdiArchiveArrowDownOutline, mdiCheck } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo, Chips, hojeISO, type Familia, type Tom } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, AchadosFis, ChaveDeAcesso, JanelaFis, RECEBER, SobreFis, VisoesFis, type MolduraFis, type Recebimento } from './FiscalPecasVn';
import { baixarPlanilha } from './ExportarPlanilha';
import { mostrarAviso } from './Feedback';
import { podeLancarEntradaDeNotas, podeVerValores, podeLerNotasDeServico, podeLancarNotasDeServico, podeClassificarEntrada, podeConferirNotasDoPedido } from './utils/permissoes';
import { ConferenciaDosPedidos } from './ComprasConferenciaTela';
import { ligarNotasSozinho } from './ComprasConferenciaDados';
import { formatarDocumento } from './ComprasFornecedores';
import { lerEmitentes } from './FiscalDados';
import { lerArquivoFiscal } from './FiscalXml';
import { canceladas as chavesCanceladas } from './FiscalArquivo';
import {
  conferirEntrada, empresaDoDestino, filtrarEntradas, resumoDasEntradas, situacaoDaEntrada, NOMES_DAS_REGRAS_DE_ENTRADA, ROTULO_DA_SITUACAO_DE_ENTRADA,
  FILTRO_VAZIO_DA_ENTRADA, type EmpresaNossa, type NotaDeEntrada, type SituacaoDaEntrada, type FiltroDaEntrada,
} from './FiscalEntrada';
import { guardarEntradas, lerEntradasGuardadas, lerDetalheDaEntrada, lerXmlDaEntrada } from './FiscalEntradaDados';
import { lerCadastrosParaLigar } from './FiscalEntradaFornecedorDados';
import { FornecedoresDasNotas } from './FiscalEntradaFornecedorTela';
import { agruparEmitentes, type NotaDoEmitente } from './FiscalEntradaFornecedor';
import { ConferenciaComOSat } from './FiscalEntradaSatTela';
import type { NotaGuardada } from './FiscalEntradaSat';
import type { FornecedorCompras } from './ComprasFornecedores';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Database } from './banco/tipos.fiscal';
import type { CteDoBanco } from './FiscalCteDados';
import { conferirCte, empresaDoCte, ehChaveDeCte, type CteLido } from './FiscalCte';
import { guardarFretes, lerFretesGuardados, type FretesGuardados } from './FiscalCteDados';
import { FretesLidos, ListaDeFretes, type FreteLido } from './FiscalCteTela';
import { dinheiro, dataCurta, baixarTexto, arquivosSoltos } from './FiscalEntradaComum';
import { planoDosPdfs, ligacoesDosPdfs, documentosSoEmPdf, type PdfLido, type DocumentoSoEmPdf } from './FiscalPdf';
import { lerPdf, lerPdfsGuardados, anexarPdfs, registrarSoPdf, type PdfGuardado, type FormSoPdf } from './FiscalPdfDados';
import { PdfsLidos, PdfsDoDocumento, RegistrarSoPdfModal } from './FiscalPdfTela';
import { LinkDeArquivo } from './ArquivoPrivadoTela';
import { juntarServicos, conferirServico, empresaDoServico, type NfseLida } from './FiscalNfse';
import { guardarServicos, anexarPdfsDeServico, lerServicosGuardados, type ServicosGuardados, type ArquivoDoServico } from './FiscalNfseDados';
import { ServicosLidos, ListaDeServicos, type ServicoLido } from './FiscalNfseTela';
import { TIPOS, montarHistorico, sugerirTipo, passaNoTipo, rotuloDaClassificacao, cfopsDaClassificacao, type Sugestao } from './FiscalTipo';
import { lerTiposDasNotas, type TiposGuardados } from './FiscalTipoDados';
import { SeloDoTipo, TipoDaNota, ConfirmarSugestoes, ImportarPlanilhaDeTipos } from './FiscalTipoTela';
import { ProdutosDasNotas } from './FiscalProdutoTela';
import { useEmissor } from './EmissorTela';
import { marcarTrazidas } from './EmissorDados';
import { lerLigacoesDoFornecedor, type NossoItemDaNota } from './FiscalProdutoDados';
import { fraseDoFator } from './FiscalProduto';

const LIMITE_NA_TELA = 200;
const BLOCO = 25;           // arquivos lidos por vez, para a tela não congelar com um mês inteiro de XMLs

const quantidade = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 }));
const FAMILIA_DA_SITUACAO: Record<SituacaoDaEntrada, Familia> = { valida: 'ok', cancelada: 'neutro', sem_protocolo: 'atencao', so_pdf: 'atencao' };
const TOM_DA_SITUACAO: Record<SituacaoDaEntrada, TomVn> = { valida: 'bom', cancelada: 'neutro', sem_protocolo: 'atencao', so_pdf: 'atencao' };
type Visao = 'notas' | 'ctes' | 'servicos' | 'fornecedores' | 'produtos' | 'pedidos' | 'sat';

type Lido = Livre & { tipo: string; xml: string };

// ═══ Uma nota guardada: a mesma ficha ao lado da lista e na janela da Tabela ═══════════════════
type NotaDoBanco = Database['public']['Tables']['fiscal_entradas']['Row'];
/** `leitura`: muda a cada releitura das notas guardadas, para a ficha aberta ler de novo os itens, as parcelas e os eventos */
type PropsDaNota = { leitura: unknown; nota: NotaDoBanco; situacao: SituacaoDaEntrada; valor: number | null | undefined; verValores: boolean; fretes: CteDoBanco[]; quadroDoPdf: React.ReactNode; quadroDoTipo: (itens: Livre[]) => React.ReactNode };

function useNotaDeEntrada({ leitura, nota, situacao, valor, verValores, fretes, quadroDoPdf, quadroDoTipo }: PropsDaNota) {
  const [d, setD] = useState<Awaited<ReturnType<typeof lerDetalheDaEntrada>> | null>(null);
  const [xml, setXml] = useState<{ texto: string; erro: string }>({ texto: '', erro: '' });
  // E4 (09/12/2026): a que item nosso cada produto desta nota está ligado
  const [nossos, setNossos] = useState<{ porProduto: Map<string, NossoItemDaNota>; erro: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;
    lerDetalheDaEntrada(nota.chave, verValores).then(r => { if (vivo) setD(r); });
    lerLigacoesDoFornecedor(nota.emitente_cnpj).then(r => { if (vivo) setNossos(r); });
    return () => { vivo = false; };
  }, [nota.chave, nota.emitente_cnpj, verValores, leitura, tentativa]);
  const nossoItem = (i: Livre) => {
    if (!nossos) return '…';
    if (nossos.erro) return 'não lido';
    const n = nossos.porProduto.get(`${String(i.codigo || '').trim()}|${String(i.unidade || '').trim().toUpperCase()}`);
    if (!n) return <span className="acn-fraco">sem ligação</span>;
    if (n.situacao === 'nao_e_item') return <span className="acn-fraco">não é item nosso</span>;
    return <>{n.codigo || '?'} — {n.nome || 'item que não existe mais'}<div className="acn-fraco">{fraseDoFator(String(i.unidade || '').trim().toUpperCase(), n.fator, n.unidade)}</div></>;
  };
  const baixarXml = async () => {
    const r = xml.texto ? { xml: xml.texto, erro: '' } : await lerXmlDaEntrada(nota.chave);
    if (r.erro) { setXml({ texto: '', erro: r.erro }); return; }
    setXml({ texto: r.xml, erro: '' });
    baixarTexto(`NFe${nota.chave}.xml`, r.xml);
  };
  const erros = d ? Object.values(d.erros) : [];
  const titulo = `Nota ${nota.numero} · série ${nota.serie ?? '—'} · ${nota.empresa}`;
  const selos = (<>
    <SeloVn tom={TOM_DA_SITUACAO[situacao]}>{ROTULO_DA_SITUACAO_DE_ENTRADA[situacao]}</SeloVn>
    {nota.bloqueios > 0 && <SeloVn tom="ruim">{nota.bloqueios} bloqueio(s) ao guardar</SeloVn>}
    {nota.alertas > 0 && <SeloVn tom="atencao">{nota.alertas} alerta(s) ao guardar</SeloVn>}
  </>);
  const baixar = verValores && !nota.so_pdf ? <Botao icone={mdiDownload} onClick={baixarXml}>Baixar o XML</Botao> : null;
  const corpo = (<>
    {xml.erro && <Faixa tom="erro">{xml.erro}</Faixa>}
    <DadosVn dados={[
      { rotulo: 'Emissão', valor: dataCurta(nota.emissao_dia) },
      ...(verValores ? [{ rotulo: 'Valor da nota', valor: dinheiro(valor) }] : []),
      { rotulo: 'Empresa que recebeu', valor: nota.empresa },
      { rotulo: 'Natureza da operação', valor: nota.natureza || '—' },
    ]} />
    <dl className="acn-fcad-dados acn-pcp-caixa">
      <div><dt>Fornecedor</dt><dd>{nota.emitente_nome || '—'} ({formatarDocumento(nota.emitente_cnpj)}{nota.emitente_uf ? ` · ${nota.emitente_uf}` : ''})</dd></div>
      <div><dt>Veio do arquivo</dt><dd>{nota.arquivo || '—'}</dd></div>
    </dl>
    {d && quadroDoTipo(d.itens)}
    {!d ? <p className="acn-fcad-dica">Lendo os itens e as parcelas…</p> : (<>
      {erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa(t => t + 1)}>Tentar de novo</Botao>}>Não foi possível ler parte desta nota ({erros.join('; ')}). O que aparece abaixo está incompleto.</Faixa>}
      <ParteVn titulo={`Itens (${d.itens.length})`}>
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa">
            <thead><tr><th>#</th><th>Código do fornecedor</th><th>Descrição</th><th>Nosso item</th><th>NCM</th><th>Un.</th><th>Qtd.</th>{verValores && <><th>Valor unit.</th><th>Total</th></>}</tr></thead>
            <tbody>
              {d.itens.map((i: Livre) => {
                const p = d.precos.get(i.n);
                return (
                  <tr key={i.n}>
                    <td className="acn-fcad-num">{i.n}</td><td className="acn-fcad-num">{i.codigo || '—'}</td><td>{i.descricao || '—'}</td><td>{nossoItem(i)}</td><td className="acn-fcad-num">{i.ncm || '—'}</td>
                    <td>{i.unidade || '—'}</td><td className="acn-fcad-num">{quantidade(i.quantidade)}</td>
                    {verValores && <><td className="acn-fcad-num">{p ? dinheiro(Number(p.valor_unitario)) : '—'}</td><td className="acn-fcad-num">{p ? dinheiro(p.valor_total == null ? null : Number(p.valor_total)) : '—'}</td></>}
                  </tr>
                );
              })}
              {!d.itens.length && !d.erros.itens && <tr><td colSpan={verValores ? 9 : 7} className="acn-centro acn-fraco">A nota não tem itens.</td></tr>}
            </tbody>
          </table>
        </div>
      </ParteVn>
      {verValores && (
        <ParteVn titulo={`Cobrança (${d.parcelas.length} parcela(s))`}>
          {d.parcelas.length ? (
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Parcela</th><th>Vencimento</th><th>Valor</th></tr></thead>
              <tbody>{d.parcelas.map((p: Livre) => <tr key={p.n}><td className="acn-fcad-num">{p.numero || p.n}</td><td className="acn-fcad-num">{dataCurta(p.vencimento)}</td><td className="acn-fcad-num">{dinheiro(p.valor == null ? null : Number(p.valor))}</td></tr>)}</tbody>
            </table>
          ) : (!d.erros.parcelas && <p className="acn-fcad-dica">A nota não traz duplicatas (pagamento à vista, por boleto à parte ou por outra forma).</p>)}
        </ParteVn>
      )}
    </>)}
    {quadroDoPdf}
    {fretes.length > 0 && <ParteVn titulo="Frete desta nota"><div className="acn-fcad-resultado">
      {fretes.map(f => <div key={f.chave} className="acn-fcad-achado"><Selo familia={f.pago_por_nos ? 'ok' : 'neutro'} ponto={false}>CT-e {f.numero}</Selo><span>{f.emitente_nome || 'transportadora'} · {dataCurta(f.emissao_dia)} · {f.pago_por_nos ? 'pago por nós' : 'pago pelo outro lado'}</span></div>)}
    </div></ParteVn>}
    {nota.inf_adicional && <ParteVn titulo="Informações adicionais da nota"><p className="acn-fcad-dica">{nota.inf_adicional}</p></ParteVn>}
    {Array.isArray(nota.regras) && nota.regras.length > 0 && (
      <ParteVn titulo="O que a conferência achou ao guardar"><div className="acn-fcad-resultado">
        {nota.regras.map((r: string) => <div key={r} className="acn-fcad-achado acn-fcad-achado-a"><Selo familia="atencao" ponto={false}>{r}</Selo><span>{NOMES_DAS_REGRAS_DE_ENTRADA[r] || r}</span></div>)}
      </div></ParteVn>
    )}
    {d && d.eventos.length > 0 && (
      <ParteVn titulo="Eventos"><div className="acn-fcad-resultado">
        {d.eventos.map((e: Livre, i: number) => <div key={i} className="acn-fcad-achado"><Selo familia="neutro" ponto={false}>{e.tp_evento === '110111' ? 'Cancelamento' : e.tp_evento === '110110' ? 'Carta de correção' : e.tp_evento}</Selo><span>{dataCurta(e.data_dia)}{e.texto ? ` — ${e.texto}` : ''}</span></div>)}
      </div></ParteVn>
    )}
    <ChaveDeAcesso chave={nota.chave} />
  </>);
  return { titulo, selos, baixar, corpo };
}

function NotaAoLado(props: PropsDaNota) {
  const { titulo, selos, baixar, corpo } = useNotaDeEntrada(props);
  return <><TituloVn selos={selos} sub={props.nota.emitente_nome || undefined}>{titulo}</TituloVn>{corpo}{baixar && <AcoesVn>{baixar}</AcoesVn>}</>;
}
function NotaDeEntradaModal({ onClose, ...props }: PropsDaNota & { onClose: () => void }) {
  const { titulo, selos, baixar, corpo } = useNotaDeEntrada(props);
  return <JanelaFis titulo={titulo} selos={selos} onClose={onClose} rodape={<>{baixar}<Botao onClick={onClose}>Fechar</Botao></>}>{corpo}</JanelaFis>;
}

// ═══ A aba ═════════════════════════════════════════════════════════════════════════════════
export default function FiscalEntradaTela({ currentUser, tela = 'financeiro' }: { currentUser: UsuarioLogado; tela?: 'fiscal' | 'compras' | 'financeiro' }) {
  const hoje = hojeISO();
  const verValores = podeVerValores(currentUser);
  const podeLancar = podeLancarEntradaDeNotas(currentUser);
  // nota de serviço é só do Fiscal e do Financeiro (08/12/2026)
  const verServicos = podeLerNotasDeServico(currentUser);
  const lancaServicos = podeLancarNotasDeServico(currentUser);
  const [servicos, setServicos] = useState<ServicosGuardados | null>(null);
  // 08/12/2026: o tipo da nota (industrialização, revenda, uso e consumo…)
  const classifica = podeClassificarEntrada(currentUser);
  const [tipos, setTipos] = useState<TiposGuardados | null>(null);
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [janelaDoTipo, setJanelaDoTipo] = useState<'' | 'sugestoes' | 'planilha'>('');
  const [avisoDoTipo, setAvisoDoTipo] = useState('');

  const [empresas, setEmpresas] = useState<EmpresaNossa[]>([]);
  const [erroEmpresas, setErroEmpresas] = useState('');
  const [guardadas, setGuardadas] = useState<Awaited<ReturnType<typeof lerEntradasGuardadas>> | null>(null);
  const [carregando, setCarregando] = useState(true);
  // Emissor (F1, 23/12/2026): as chaves das notas que o botão "Trazer do emissor" levou para a lista e ainda não foram guardadas, e um contador que faz o painel ler de novo
  const chavesDoEmissor = useRef(new Set<string>());
  const [versaoDoEmissor, setVersaoDoEmissor] = useState(0);

  const [lidos, setLidos] = useState<Lido[]>([]);
  // 08/12/2026: os PDFs soltos (o que se leu deles) e os arquivos em si, pela impressão digital
  const [pdfs, setPdfs] = useState<PdfLido[]>([]);
  const arquivosPdf = useRef(new Map<string, File>());
  const [pdfsGuardados, setPdfsGuardados] = useState<{ linhas: PdfGuardado[]; erro: string }>({ linhas: [], erro: '' });
  const [registrando, setRegistrando] = useState<DocumentoSoEmPdf | null>(null);
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(null);
  const [sobre, setSobre] = useState(false);
  const [guardando, setGuardando] = useState<{ feitas: number; total: number } | null>(null);
  const [resultado, setResultado] = useState<{ tom: Tom; texto: string } | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const cancelar = useRef(false);

  const [filtro, setFiltro] = useState<FiltroDaEntrada>(FILTRO_VAZIO_DA_ENTRADA);
  const [aberta, setAberta] = useState<NotaDoBanco | null>(null);
  // E2 (03/12/2026): a tela tem duas visões, as notas e os fornecedores delas (ligados ao cadastro do Compras)
  // 04/12/2026: a terceira visão cruza as notas guardadas com a planilha que o SAT gera (o que está na Fazenda e ainda não tem XML)
  // 08/12/2026: a quarta visão são os fretes (CT-e); os XMLs deles são soltos na mesma área das notas
  // 09/12/2026 (E4): "Produtos" liga o que as notas trazem ao nosso cadastro de itens
  // 09/12/2026 (E7): "Pedidos" cruza cada nota com o pedido de compra e o recebimento (valor dentro ou fora da tolerância)
  const [visao, setVisao] = useState<Visao>('notas');
  const embutida = tela === 'financeiro';
  const [escolhida, setEscolhida] = useState<string | null>(null);   // o que está ao lado da lista de notas
  const [verDaTela, troca] = useListaOuTabela(tela, 'entrada');
  const ver = embutida ? 'tabela' : verDaTela;
  const [fretes, setFretes] = useState<FretesGuardados | null>(null);
  const [cadastros, setCadastros] = useState<FornecedorCompras[]>([]);
  const [erroCadastros, setErroCadastros] = useState<string | null>(null);

  const carregar = async () => {
    setCarregando(true);
    const [n, f, p, tp] = await Promise.all([lerEntradasGuardadas(verValores), lerFretesGuardados(verValores), verValores ? lerPdfsGuardados() : Promise.resolve({ linhas: [], erro: '' }), lerTiposDasNotas()]);
    setGuardadas(n); setFretes(f); setPdfsGuardados(p); setTipos(tp);
    const s = verServicos ? await lerServicosGuardados(verValores) : null;
    if (s) setServicos(s);
    setCarregando(false);
    // tudo o que está guardado (nota, frete e nota de serviço): é o que pode sair da espera do emissor
    return { ...n, guardadasTodas: [...n.notas, ...f.ctes, ...(s?.notas || [])].map(x => x.chave as string) };
  };
  const carregarCadastros = async () => {
    const r = await lerCadastrosParaLigar();
    setCadastros(r.lista); setErroCadastros(r.erro);
  };
  useEffect(() => {
    lerEmitentes().then(r => {
      setEmpresas((r.lista || []).filter(e => e.ativo !== false && e.cnpj).map(e => ({ cnpj: e.cnpj as string, codigo: e.codigo as string })));
      setErroEmpresas(r.erro || '');
    });
    carregar();
    carregarCadastros();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const nomeDoCadastro = useMemo(() => new Map(cadastros.map(c => [c.id, c.nome])), [cadastros]);
  const fornecedoresSemLigacao = useMemo(() => agruparEmitentes((guardadas?.notas || []) as unknown as NotaDoEmitente[]).filter(g => g.situacao !== 'ligado').length, [guardadas]);

  // ── O que foi solto ──
  const ler = async (lista: File[]) => {
    const xmls = lista.filter(f => /\.xml$/i.test(f.name));
    const dosPdfs = lista.filter(f => /\.pdf$/i.test(f.name));
    if (!xmls.length && !dosPdfs.length) return;
    cancelar.current = false;
    const total = xmls.length + dosPdfs.length;
    setProgresso({ feitos: 0, total });
    const novos: Lido[] = [];
    for (let i = 0; i < xmls.length; i += BLOCO) {
      if (cancelar.current) break;
      const bloco = xmls.slice(i, i + BLOCO);
      const textos = await Promise.all(bloco.map(f => f.text().then(t => ({ f, t })).catch(() => ({ f, t: null as string | null }))));
      for (const { f, t } of textos) novos.push(t == null ? { tipo: 'outro', arquivo: f.name, motivo: 'não foi possível ler o arquivo', xml: '' } : ({ ...lerArquivoFiscal(f.name, t), xml: t } as Lido));
      setProgresso({ feitos: Math.min(i + BLOCO, xmls.length), total });
      await new Promise(r => setTimeout(r, 0));   // devolve a vez à tela entre um bloco e outro
    }
    const pdfsNovos: PdfLido[] = [];
    for (const f of dosPdfs) {
      if (cancelar.current) break;
      const p = await lerPdf(f);
      arquivosPdf.current.set(p.hash, f);
      pdfsNovos.push(p);
      setProgresso({ feitos: xmls.length + pdfsNovos.length, total });
    }
    setLidos(a => [...a, ...novos]);
    setPdfs(a => [...a, ...pdfsNovos]);
    setProgresso(null);
    setResultado(null);
  };
  const soltar = (e: React.DragEvent) => { e.preventDefault(); setSobre(false); arquivosSoltos(e.dataTransfer).then(ler); };
  const limpar = () => { cancelar.current = true; setLidos([]); setPdfs([]); arquivosPdf.current.clear(); setProgresso(null); setResultado(null); };

  const guardadasPorChave = useMemo(() => new Set((guardadas?.notas || []).map(n => n.chave as string)), [guardadas]);
  const lote = useMemo(() => {
    const vistas = new Set<string>();
    let repetidasNoLote = 0;
    const notas: (NotaDeEntrada & { xml: string })[] = [];
    for (const l of lidos) {
      if (l.tipo !== 'nota') continue;
      if (vistas.has(l.chave)) { repetidasNoLote++; continue; }
      vistas.add(l.chave);
      notas.push(l as unknown as NotaDeEntrada & { xml: string });
    }
    const ctes: (CteLido & { xml: string })[] = [];
    for (const l of lidos) {
      if (l.tipo !== 'cte') continue;
      if (vistas.has(l.chave)) { repetidasNoLote++; continue; }
      vistas.add(l.chave);
      ctes.push(l as unknown as CteLido & { xml: string });
    }
    return {
      notas, ctes, repetidasNoLote,
      servicosXml: lidos.filter(l => l.tipo === 'nfse') as unknown as (NfseLida & { xml: string })[],
      eventosDeServico: lidos.filter(l => l.tipo === 'nfse_evento') as unknown as { chave: string; arquivo: string; xml: string }[],
      eventos: lidos.filter(l => l.tipo === 'evento' && !ehChaveDeCte(l.chave)),
      eventosDeFrete: lidos.filter(l => l.tipo === 'evento' && ehChaveDeCte(l.chave)),
      outros: lidos.filter(l => l.tipo === 'outro' || l.tipo === 'inutilizacao'),
    };
  }, [lidos]);
  const fretesGuardadosPorChave = useMemo(() => new Set((fretes?.ctes || []).map(c => c.chave as string)), [fretes]);
  const fretesLidos = useMemo<FreteLido[]>(() => lote.ctes.map(c => {
    const achados = conferirCte(c, empresas, hoje);
    return { c, achados, barrado: achados.some(a => a.nivel === 'bloqueia'), jaGuardado: fretesGuardadosPorChave.has(c.chave), empresa: empresaDoCte(c, empresas)?.codigo || null };
  }), [lote, empresas, hoje, fretesGuardadosPorChave]);
  const fretesProntos = fretesLidos.filter(l => !l.barrado && !l.jaGuardado).length;
  const fretesBarrados = fretesLidos.filter(l => l.barrado).length;
  const fretesRepetidos = fretesLidos.filter(l => !l.barrado && l.jaGuardado).length;
  const temFreteNoLote = lote.ctes.length > 0 || lote.eventosDeFrete.length > 0;
  // ── notas de serviço: o XML e os PDFs da mesma chave viram uma nota só ──
  const pdfsComuns = useMemo(() => pdfs.filter(p => !p.nfse), [pdfs]);
  const doLoteDeServico = useMemo(() => juntarServicos(lote.servicosXml, pdfs.filter(p => p.nfse).map(p => ({ hash: p.hash, arquivo: p.arquivo, nfse: p.nfse! })), lote.eventosDeServico), [lote, pdfs]);
  const temServicoNoLote = doLoteDeServico.length > 0 || lote.eventosDeServico.length > 0;
  const arquivosDeServico = useMemo(() => new Set((servicos?.arquivos || []).map(x => `${x.chave}|${x.hash}`)), [servicos]);
  const servicosLidos = useMemo<ServicoLido[]>(() => {
    if (!lancaServicos) return [];
    const porChave = new Map((servicos?.notas || []).map(n => [n.chave as string, n]));
    const comXml = new Set((servicos?.arquivos || []).filter(x => x.tipo === 'xml').map(x => x.chave));
    return doLoteDeServico.map(s => {
      const achados = conferirServico(s, empresas, hoje);
      const g = porChave.get(s.chave);
      const novidade = g && ((s.xml && !comXml.has(s.chave)) || (s.cancelada && !g.cancelada) || s.hashes.some(h => !arquivosDeServico.has(`${s.chave}|${h}`)));
      const situacao = achados.some(x => x.nivel === 'bloqueia') ? 'barrada' : !g ? 'pronta' : novidade ? 'completa' : 'ja_guardada';
      return { s, achados, situacao, empresa: empresaDoServico(s.nota, empresas) };
    });
  }, [doLoteDeServico, servicos, arquivosDeServico, empresas, hoje, lancaServicos]);
  const servicosParaGuardar = useMemo(() => servicosLidos.filter(l => l.situacao === 'pronta' || l.situacao === 'completa').map(l => l.s), [servicosLidos]);
  const ligacoesDeServico = useMemo(() => servicosLidos.filter(l => l.situacao !== 'barrada').flatMap(l => l.s.hashes.filter(h => !arquivosDeServico.has(`${l.s.chave}|${h}`)).map(hash => ({ chave: l.s.chave, hash }))), [servicosLidos, arquivosDeServico]);
  const eventosDeServico = lancaServicos ? lote.eventosDeServico : [];
  const servicosNovos = servicosLidos.filter(l => l.situacao === 'pronta').length;
  const servicosBarrados = servicosLidos.filter(l => l.situacao === 'barrada').length;
  const temNotaNoLote = lote.notas.length > 0 || lote.eventos.length > 0 || (!temFreteNoLote && !temServicoNoLote && lidos.length > 0);
  const linhasLidas = useMemo(() => lote.notas.map(n => {
    const achados = conferirEntrada(n, empresas, hoje);
    return { n, achados, barrada: achados.some(a => a.nivel === 'bloqueia'), jaGuardada: guardadasPorChave.has(n.chave), empresa: empresaDoDestino(n.destDoc, empresas)?.codigo || null };
  }), [lote, empresas, hoje, guardadasPorChave]);
  const resumoLote = useMemo(() => ({
    notas: linhasLidas.length,
    aguardam: linhasLidas.filter(l => !l.barrada && !l.jaGuardada).length,
    jaGuardadas: linhasLidas.filter(l => !l.barrada && l.jaGuardada).length,
    barradas: linhasLidas.filter(l => l.barrada).length,
    comAlerta: linhasLidas.filter(l => !l.barrada && l.achados.length).length,
  }), [linhasLidas]);

  const chavesAnexadas = useMemo(() => new Set(pdfsGuardados.linhas.map(p => `${p.chave}|${p.hash}`)), [pdfsGuardados]);
  const planoPdf = useMemo(() => planoDosPdfs(pdfsComuns,
    new Set([...(guardadas?.notas || []), ...(fretes?.ctes || [])].map(d => d.chave as string)),
    new Set([...linhasLidas.filter(l => !l.barrada).map(l => l.n.chave), ...fretesLidos.filter(l => !l.barrado).map(l => l.c.chave)]),
    chavesAnexadas), [pdfsComuns, guardadas, fretes, linhasLidas, fretesLidos, chavesAnexadas]);
  const ligacoesPdf = useMemo(() => ligacoesDosPdfs(planoPdf), [planoPdf]);
  const soEmPdf = useMemo(() => documentosSoEmPdf(planoPdf), [planoPdf]);
  const pdfsPorChave = useMemo(() => { const m = new Map<string, PdfGuardado[]>(); for (const p of pdfsGuardados.linhas) { if (!m.has(p.chave)) m.set(p.chave, []); m.get(p.chave)!.push(p); } return m; }, [pdfsGuardados]);

  const servicosJa = servicosLidos.filter(l => l.situacao === 'ja_guardada').length;
  const soAnexar = !lidos.length && !servicosNovos;
  const soServicos = servicosLidos.length > 0 && !lote.notas.length && !lote.ctes.length && !lote.eventos.length && !lote.eventosDeFrete.length && !ligacoesPdf.length;
  const porTipo = (notas: number, fretesN: number, servicosN: number) => [temNotaNoLote && `${notas} nota(s)`, temFreteNoLote && `${fretesN} frete(s)`, servicosLidos.length > 0 && `${servicosN} de serviço`].filter(Boolean).join(' · ');

  const guardar = async () => {
    if (guardando || !podeLancar) return;
    setResultado(null); setGuardando({ feitas: 0, total: 1 });
    const r = await guardarEntradas(lote, empresas, hoje, currentUser, (feitas, total) => setGuardando({ feitas, total }));
    // os fretes só vão depois que as notas foram: se as notas falharem, a pessoa repete tudo (o que já está guardado não é regravado)
    const rf = r.ok && temFreteNoLote ? await guardarFretes({ ctes: lote.ctes, eventos: lote.eventosDeFrete }, empresas, hoje, currentUser) : null;
    // e os PDFs por último: o documento precisa existir para receber o anexo
    const rp = r.ok && (!rf || rf.ok) && ligacoesPdf.length ? await anexarPdfs(ligacoesPdf, arquivosPdf.current, currentUser, (feitas, total) => setGuardando({ feitas, total })) : null;
    // as notas de serviço, e depois os PDFs delas (a nota precisa existir para receber o anexo)
    const segue = r.ok && (!rf || rf.ok);
    const rs = segue && (servicosParaGuardar.length || eventosDeServico.length) ? await guardarServicos(servicosParaGuardar, eventosDeServico, empresas, hoje, currentUser) : null;
    const rps = segue && (!rs || rs.ok) && ligacoesDeServico.length ? await anexarPdfsDeServico(ligacoesDeServico, arquivosPdf.current, currentUser) : null;
    // E7 (09/12/2026): nota nova que bate com o número digitado no recebimento de um pedido do mesmo fornecedor é ligada ao pedido sozinha. Nunca derruba o "Guardar": se falhar, só avisa.
    const rl = r.ok && r.totais.novas > 0 && podeConferirNotasDoPedido(currentUser) ? await ligarNotasSozinho() : null;
    setGuardando(null);
    const t = r.totais;
    const ts = rs?.totais;
    const tf = rf?.totais;
    const partes = [t.novas && `${t.novas} nota(s) nova(s)`, rl?.ok && rl.ligadas && `${rl.ligadas} ligada(s) sozinha(s) a pedidos de compra`, rl && !rl.ok && `a ligação das notas aos pedidos de compra não foi feita (${rl.erro}); use "Ligar as que batem" na visão Pedidos`,t.ligadas_auto && `${t.ligadas_auto} já entrou/entraram ligada(s) a um fornecedor que você tinha confirmado`, t.atualizadas && `${t.atualizadas} atualizada(s) com o protocolo`, t.repetidas && `${t.repetidas} já estava(m) guardada(s)`,
      t.eventos_novos && `${t.eventos_novos} evento(s)`, t.eventos_sem_nota && `${t.eventos_sem_nota} evento(s) de nota que não está guardada (ignorado[s])`,
      t.barradas && `${t.barradas} nota(s) barrada(s) pela conferência`, t.recusadas.length && `${t.recusadas.length} recusada(s) pelo banco`,
      t.semDado && `${t.semDado} arquivo(s) sem chave ou número que não puderam ser guardados`,
      tf?.novos && `${tf.novos} frete(s) novo(s)`, tf?.atualizados && `${tf.atualizados} frete(s) atualizado(s) com o protocolo`, tf?.repetidos && `${tf.repetidos} frete(s) já guardado(s)`,
      tf?.eventos_novos && `${tf.eventos_novos} evento(s) de frete`, tf?.eventos_sem_cte && `${tf.eventos_sem_cte} evento(s) de frete que não está guardado (ignorado[s])`,
      tf?.barrados && `${tf.barrados} frete(s) barrado(s) pela conferência`, tf?.recusados.length && `${tf.recusados.length} frete(s) recusado(s) pelo banco`,
      tf?.semDado && `${tf.semDado} frete(s) sem chave ou número que não puderam ser guardados`,
      ts?.novas && `${ts.novas} nota(s) de serviço nova(s)`, ts?.completadas && `${ts.completadas} de serviço completada(s) com o XML`,
      ts && (ts.canceladas + ts.eventos_aplicados) && `${ts.canceladas + ts.eventos_aplicados} de serviço marcada(s) como cancelada(s)`,
      ts?.eventos_sem_nota && `${ts.eventos_sem_nota} cancelamento(s) de nota de serviço que não está guardada (ignorado[s])`,
      ts?.recusadas.length && `${ts.recusadas.length} de serviço recusada(s) pelo banco`, servicosBarrados && `${servicosBarrados} de serviço barrada(s) pela conferência`,
      rps?.anexados && `${rps.anexados} PDF(s) de serviço anexado(s)`,
      rp?.anexados && `${rp.anexados} PDF(s) anexado(s)`, rp?.repetidos && `${rp.repetidos} PDF(s) que já estavam`,
      rp?.semDocumento && `${rp.semDocumento} PDF(s) sem o documento no sistema (o XML foi barrado ou recusado)`].filter(Boolean);
    if (!r.ok) {
      setResultado({ tom: 'erro', texto: `${r.parcial ? 'A gravação parou no meio: ' : 'Falha ao guardar: '}${r.erro}${r.parcial ? ' O que já foi guardado fica; é só repetir (o que já está guardado não é regravado).' : ''} ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    } else if (rf && !rf.ok) {
      setResultado({ tom: 'erro', texto: `As notas foram, mas os fretes falharam: ${rf.erro} É só clicar em "Guardar" de novo (o que já está guardado não é regravado). ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    } else if (rs && !rs.ok) {
      setResultado({ tom: 'erro', texto: `Falha nas notas de serviço: ${rs.erro} É só clicar em "Guardar" de novo (o que já está guardado não é regravado). ${partes.length ? 'Até aqui: ' + partes.join(', ') + '.' : ''}` });
    } else if (rp?.erros.length || rps?.erros.length) {
      const falhas = [...(rp?.erros || []), ...(rps?.erros || [])];
      setResultado({ tom: 'erro', texto: `Falha em PDF: ${falhas.slice(0, 3).join('; ')}${falhas.length > 3 ? ` e mais ${falhas.length - 3}` : ''}. É só clicar em "Guardar" de novo. ${partes.length ? 'Guardado: ' + partes.join(', ') + '.' : ''}` });
      setLidos([]);
    } else {
      setResultado({ tom: t.recusadas.length || t.semDado || tf?.recusados.length || tf?.semDado || rp?.semDocumento || ts?.recusadas.length || rps?.semDocumento || servicosBarrados ? 'atencao' : 'ok', texto: partes.length ? 'Guardado: ' + partes.join(', ') + '.' : 'Nada novo para guardar.' });
      setLidos([]);
      // ficam na tela só os PDFs que ainda pedem alguma coisa da pessoa
      const resolvidos = new Set([...planoPdf.filter(l => l.situacao === 'vai' || l.situacao === 'ja_anexado').map(l => l.hash), ...servicosLidos.filter(l => l.situacao !== 'barrada').flatMap(l => l.s.hashes)]);
      setPdfs(a => a.filter(p => !resolvidos.has(p.hash)));
    }
    const recarregada = await carregar();
    // Emissor: a nota que veio do emissor e agora está guardada sai da espera; a que ficou de fora (barrada ou recusada) continua lá e volta a aparecer no botão
    if (r.ok && chavesDoEmissor.current.size && !recarregada?.erros.notas) {
      const guardadasAgora = new Set(recarregada?.guardadasTodas || []);
      const dessas = [...chavesDoEmissor.current].filter(c => guardadasAgora.has(c));
      if (dessas.length) {
        const m = await marcarTrazidas(dessas);
        if (m.ok) dessas.forEach(c => chavesDoEmissor.current.delete(c));
        else mostrarAviso(`Falha ao tirar da espera do emissor as notas que acabaram de ser guardadas: ${m.erro}. Elas continuam na espera; guardar de novo não duplica nada.`, 'erro');
      }
      setVersaoDoEmissor(v => v + 1);
    }
  };

  const nomeSugerido = (cnpj: string) => ([...(guardadas?.notas || []), ...(fretes?.ctes || [])].find(d => d.emitente_cnpj === cnpj)?.emitente_nome as string) || cadastros.find(c => (c.cnpj_cpf || '').replace(/\D/g, '') === cnpj)?.nome || '';
  const registrar = async (form: FormSoPdf): Promise<string> => {
    const r = await registrarSoPdf(form, currentUser);
    if (r.erro) return r.erro;
    const hashes = soEmPdf.find(d => d.chave === form.chave)?.hashes || [];
    const rp = await anexarPdfs(hashes.map(hash => ({ chave: form.chave, hash })), arquivosPdf.current, currentUser);
    setResultado(rp.erros.length ? { tom: 'erro', texto: `O documento foi registrado, mas o PDF não subiu: ${rp.erros.join('; ')}. Anexe pela janela do documento.` } : { tom: 'ok', texto: 'Guardado: documento registrado só pelo PDF.' });
    await carregar();
    return '';
  };
  const anexarNaJanela = (chave: string) => async (lista: File[]): Promise<string> => {
    const porHash = new Map<string, File>(); const avisos: string[] = [];
    for (const f of lista) {
      const p = await lerPdf(f);
      if (p.erro) { avisos.push(`${f.name}: ${p.erro}`); continue; }
      if (p.nfse) { avisos.push(`${f.name}: este PDF é de uma nota de SERVIÇO (${p.nfse.numero}): ela fica na visão "Serviços"`); continue; }
      // PDF que diz ser de OUTRO documento não entra aqui por engano; o que é só imagem entra, porque quem escolheu foi a pessoa
      if (p.chaves.length && !p.chaves.includes(chave)) { avisos.push(`${f.name}: este PDF é de outro documento (${p.chaves.map(c => Number(c.slice(25, 34))).join(', ')})`); continue; }
      porHash.set(p.hash, f);
    }
    if (porHash.size) {
      const r = await anexarPdfs([...porHash.keys()].map(hash => ({ chave, hash })), porHash, currentUser);
      avisos.push(...r.erros);
      setPdfsGuardados(await lerPdfsGuardados());
    }
    return avisos.join('; ');
  };
  const quadroDoPdf = (chave: string) => verValores ? <PdfsDoDocumento pdfs={pdfsPorChave.get(chave) || []} erro={pdfsGuardados.erro} podeAnexar={podeLancar} onAnexar={anexarNaJanela(chave)} /> : null;

  // ── a janela da nota de serviço ──
  const pdfsDeServico = useMemo(() => { const m = new Map<string, ArquivoDoServico[]>(); for (const x of servicos?.arquivos || []) { if (x.tipo !== 'pdf') continue; if (!m.has(x.chave)) m.set(x.chave, []); m.get(x.chave)!.push(x); } return m; }, [servicos]);
  const anexarNoServico = (chave: string) => async (lista: File[]): Promise<string> => {
    const porHash = new Map<string, File>(); const avisos: string[] = []; const canceladasNoPdf: { hash: string; arquivo: string; nfse: NfseLida }[] = [];
    for (const f of lista) {
      const p = await lerPdf(f);
      if (p.erro) { avisos.push(`${f.name}: ${p.erro}`); continue; }
      if (p.nfse && p.nfse.chave !== chave) { avisos.push(`${f.name}: este PDF é de outra nota de serviço (${p.nfse.numero})`); continue; }
      if (p.chaves.length) { avisos.push(`${f.name}: este PDF é de uma nota de produto ou de um frete`); continue; }
      porHash.set(p.hash, f);
      if (p.nfse?.cancelada) canceladasNoPdf.push({ hash: p.hash, arquivo: p.arquivo, nfse: p.nfse });
    }
    if (porHash.size) {
      // o PDF carimbado como CANCELADA cancela a nota guardada
      if (canceladasNoPdf.length) { const c = await guardarServicos(juntarServicos([], canceladasNoPdf, []), [], empresas, hoje, currentUser); if (!c.ok) avisos.push(c.erro); }
      const r = await anexarPdfsDeServico([...porHash.keys()].map(hash => ({ chave, hash })), porHash, currentUser);
      avisos.push(...r.erros);
      setServicos(await lerServicosGuardados(verValores));
    }
    return avisos.join('; ');
  };
  const quadroDoPdfDeServico = (chave: string) => verValores ? <PdfsDoDocumento erro={servicos?.erros.arquivos || ''} podeAnexar={lancaServicos} onAnexar={anexarNoServico(chave)}
    pdfs={(pdfsDeServico.get(chave) || []).map(x => ({ chave, tipo: 'servico', arquivo: x.arquivo || '', nome: x.nome || 'documento.pdf', hash: x.hash, anexado_em: x.anexado_em }))} /> : null;

  // ── A lista guardada ──
  const canceladas = useMemo(() => chavesCanceladas((guardadas?.eventos || []) as { chave: string; tp_evento: string; cstat?: string | null }[]), [guardadas]);
  const empresasDaLista = useMemo(() => [...new Set((guardadas?.notas || []).map(n => n.empresa as string).filter(Boolean))].sort(), [guardadas]);
  const todas = (guardadas?.notas || []) as NotaDoBanco[];
  // sem ter lido as classificações não se sugere nem se conta "a classificar"
  const tipoNaoLido = !tipos || !!tipos.erros.classificacoes;
  const sugestoes = useMemo(() => {
    const m = new Map<string, Sugestao>();
    if (!tipos || tipos.erros.classificacoes || tipos.erros.cfops) return m;
    const base = (guardadas?.notas || []) as unknown as { chave: string; emitente_cnpj: string; fin_nfe: string | null }[];
    const historico = montarHistorico(base, tipos.classificacoes, tipos.cfops);
    for (const n of base) {
      if (tipos.classificacoes.has(n.chave) || canceladas.has(n.chave)) continue;
      const s = sugerirTipo(n, tipos.cfops[n.chave] || [], historico);
      if (s) m.set(n.chave, s);
    }
    return m;
  }, [tipos, guardadas, canceladas]);
  const filtradas = useMemo(() => (filtrarEntradas(todas as never[], filtro, canceladas) as NotaDoBanco[]).filter(n => tipoNaoLido || passaNoTipo(n.chave, filtroTipo, tipos!.classificacoes, canceladas.has(n.chave))), [todas, filtro, canceladas, tipos, tipoNaoLido, filtroTipo]);
  const aClassificar = tipoNaoLido ? [] : todas.filter(n => passaNoTipo(n.chave, 'a_classificar', tipos!.classificacoes, canceladas.has(n.chave)));
  const paraConfirmar = filtradas.filter(n => sugestoes.has(n.chave)).map(n => ({ nota: n, sugestao: sugestoes.get(n.chave)! }));
  // o aviso só aparece com a lista já relida (e a janela fecha junto)
  const depoisDoTipo = async (texto: string) => { const lido = await lerTiposDasNotas(); setTipos(lido); setAvisoDoTipo(texto); };
  const tipoNaPlanilha = (n: NotaDoBanco) => { const c = tipos?.classificacoes.get(n.chave); return c ? [rotuloDaClassificacao(c, Number(n.qtd_itens) || 0), cfopsDaClassificacao(c, Number(n.qtd_itens) || 0, n.emitente_uf, tipos!.ufDaEmpresa[n.empresa]).join(', ')] : ['', '']; };
  const resumo = useMemo(() => resumoDasEntradas(filtradas as never[], canceladas, verValores && guardadas && !guardadas.erros.valores ? guardadas.valores : null), [filtradas, canceladas, verValores, guardadas]);
  const erros = guardadas ? Object.keys(guardadas.erros).map(k => ({ notas: 'as notas', eventos: 'os cancelamentos', valores: 'os valores' } as Record<string, string>)[k] || k) : [];
  const vazio = !carregando && guardadas && !guardadas.erros.notas && todas.length === 0;
  const set = (p: Partial<FiltroDaEntrada>) => setFiltro(f => ({ ...f, ...p }));

  const exportar = async () => {
    await baixarPlanilha('Notas_de_entrada', [{
      nome: 'Notas', colunas: [{ rotulo: 'Número' }, { rotulo: 'Série' }, { rotulo: 'Emissão', largura: 12 }, { rotulo: 'Empresa' }, { rotulo: 'Fornecedor', largura: 34 }, { rotulo: 'CNPJ do fornecedor', largura: 18 },
        ...(verValores ? [{ rotulo: 'Valor', formato: 'moeda' as const }, { rotulo: 'PDF' }] : []), { rotulo: 'Tipo', largura: 28 }, { rotulo: 'CFOP de entrada', largura: 14 }, { rotulo: 'Situação', largura: 14 }, { rotulo: 'Bloqueios', formato: 'inteiro' as const }, { rotulo: 'Alertas', formato: 'inteiro' as const }, { rotulo: 'Chave', largura: 46 }],
      linhas: filtradas.map(n => [n.numero, n.serie ?? '', dataCurta(n.emissao_dia), n.empresa, n.emitente_nome || '', formatarDocumento(n.emitente_cnpj),
        ...(verValores ? [guardadas?.valores.get(n.chave) ?? 0, pdfsPorChave.has(n.chave) ? 'sim' : 'não'] : []), ...tipoNaPlanilha(n), ROTULO_DA_SITUACAO_DE_ENTRADA[situacaoDaEntrada(n as { chave: string; autorizada: boolean | null }, canceladas)], n.bloqueios, n.alertas, n.chave]),
    }]);
  };

  // ── A área de receber documentos: a mesma nas visões Notas, Fretes e Serviços ──
  const recebe = visao === 'notas' || visao === 'ctes' || visao === 'servicos';
  const emLista = ver === 'lista';
  const temLidos = podeLancar && (lidos.length > 0 || pdfs.length > 0);
  const emissor = useEmissor({ currentUser, podeLancar, versao: versaoDoEmissor, ativo: recebe, avisosNoPainel: !emLista,
    aoTrazer: (arquivos, chaves) => { chaves.forEach(c => chavesDoEmissor.current.add(c)); ler(arquivos); } });
  const prontas = resumoLote.aguardam + fretesProntos + servicosParaGuardar.length;
  const barrados = resumoLote.barradas + fretesBarrados + servicosBarrados;

  const ajuda = <div className="acn-ajuda">Notas que os fornecedores emitiram <strong>contra a ACN e a DETECH</strong>{verServicos ? ',' : ' e'} os fretes (CT-e) das transportadoras{verServicos ? <> e as <strong>notas de serviço</strong> (NFS-e) que a empresa tomou</> : null}. {podeLancar
    ? <>Solte aqui os XMLs e os PDFs (um mês inteiro de uma vez serve): <strong>os arquivos são lidos neste computador e nada é gravado enquanto você não clicar em "Guardar".</strong> Esta tela só guarda e confere os documentos; ela não mexe em item nem em estoque e não gera conta a pagar. Na visão "Fornecedores" cada fornecedor é ligado ao cadastro do Compras, com a sua confirmação.</>
    : <>Você pode consultar as notas guardadas. Carregar XML é só de quem tem a aba Fiscal, Financeiro ou Compras e vê valores (o XML traz os valores).</>}</div>;
  const avisoDasEmpresas = erroEmpresas && <Faixa tom="erro">Não foi possível ler as empresas cadastradas ({erroEmpresas}). Sem elas a tela não sabe se a nota é nossa: não é possível guardar agora.</Faixa>;
  const avisoDoGuardar = resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>;

  const areaDeSoltar = podeLancar && (
    <div className="acn-fcad-soltar" data-sobre={sobre ? '1' : '0'} data-compacta={temLidos ? '' : undefined}
      onDragOver={e => { e.preventDefault(); setSobre(true); }} onDragLeave={() => setSobre(false)} onDrop={soltar}>
      <Icone path={mdiFileUploadOutline} size={temLidos ? 20 : 28} />
      <div><strong>Solte {temLidos ? 'mais' : 'os'} arquivos .xml e .pdf aqui</strong> (pode ser a pasta inteira) ou escolha no computador: notas, fretes CT-e{lancaServicos ? ', notas de serviço' : ''} e cancelamentos</div>
      <input ref={entrada} className="acn-fcad-arquivo" type="file" accept=".xml,.pdf,text/xml,application/xml,application/pdf" multiple aria-label="Escolher arquivos XML"
        onChange={e => { ler([...(e.target.files || [])]); e.target.value = ''; }} />
      <div className="acn-fcad-acoes">
        <Botao pequeno={temLidos} variante={temLidos ? 'secundario' : 'primario'} disabled={!!progresso || !empresas.length} onClick={() => entrada.current?.click()}>Escolher arquivos</Botao>
        {(lidos.length > 0 || pdfs.length > 0 || progresso) && <Botao pequeno={temLidos} icone={mdiDeleteOutline} onClick={limpar}>Limpar</Botao>}
      </div>
      {progresso && (
        <div role="status" className="acn-fcad-prog">
          <div className="acn-fcad-barra-prog"><i style={{ width: `${Math.round(progresso.feitos / progresso.total * 100)}%` }} /></div>
          <div className="acn-fcad-dica">Lendo {progresso.feitos} de {progresso.total}…</div>
        </div>
      )}
    </div>
  );

  const oQueFoiLido = temLidos && (<>
    <DadosVn dados={[
      { rotulo: 'Arquivos lidos', valor: <>{lidos.length + pdfs.length}<small>{pdfs.length ? `${pdfs.length} PDF(s) · ` : ''}{lote.eventos.length + lote.eventosDeFrete.length + lote.eventosDeServico.length} evento(s){lote.ctes.length ? ` · ${lote.ctes.length} frete(s)` : ''}{servicosLidos.length ? ` · ${servicosLidos.length} nota(s) de serviço` : ''} · {lote.outros.length} que não é nota{lote.ctes.length ? ' nem frete' : ''}</small></> },
      { rotulo: 'Prontas para guardar', valor: <>{prontas}<small>{lote.ctes.length || servicosLidos.length ? `${porTipo(resumoLote.aguardam, fretesProntos, servicosParaGuardar.length)} · ` : ''}{resumoLote.comAlerta + fretesLidos.filter(l => !l.barrado && l.achados.length).length + servicosLidos.filter(l => l.situacao !== 'barrada' && l.achados.length).length} com alerta</small></> },
      { rotulo: 'Já guardadas', valor: <>{resumoLote.jaGuardadas + fretesRepetidos + servicosJa}<small>{guardadas?.erros.notas || (lote.ctes.length > 0 && fretes?.erros.ctes) || (servicosLidos.length > 0 && servicos?.erros.notas) ? 'não foi possível conferir' : lote.ctes.length || servicosLidos.length ? porTipo(resumoLote.jaGuardadas, fretesRepetidos, servicosJa) : 'não serão regravadas'}</small></> },
      { rotulo: 'Barradas', tom: barrados ? 'ruim' : undefined, valor: <>{barrados}<small>{lote.ctes.length || servicosLidos.length ? porTipo(resumoLote.barradas, fretesBarrados, servicosBarrados) : 'não são guardadas'}</small></> },
    ]} />
    <div className="acn-fcad-guardar">
      <div>
        <strong>{soAnexar ? 'Anexar os PDFs' : soServicos ? 'Guardar as notas de serviço' : `Guardar ${['as notas', temFreteNoLote && 'os fretes', servicosLidos.length > 0 && 'os serviços'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' e $1')}`}</strong>
        {soAnexar ? <p className="acn-fcad-dica">Anexa {ligacoesPdf.length + ligacoesDeServico.length} PDF(s) aos documentos já guardados. O mesmo arquivo não entra duas vezes.</p>
          : soServicos ? <p className="acn-fcad-dica">Grava {servicosNovos} nota(s) de serviço nova(s){eventosDeServico.length ? ` e ${eventosDeServico.length} cancelamento(s)` : ''}{ligacoesDeServico.length ? `, e anexa ${ligacoesDeServico.length} PDF(s)` : ''}. A nota barrada (que não é para a ACN nem para a DETECH, ou que não se conseguiu ler) não é guardada. O que já estava guardado não é regravado.</p>
            : <p className="acn-fcad-dica">Grava {resumoLote.aguardam} nota(s) nova(s){temFreteNoLote ? `, ${fretesProntos} frete(s) novo(s)` : ''}{servicosLidos.length ? `, ${servicosNovos} nota(s) de serviço nova(s)` : ''} e {lote.eventos.length + lote.eventosDeFrete.length + eventosDeServico.length} evento(s){ligacoesPdf.length + ligacoesDeServico.length ? `, e anexa ${ligacoesPdf.length + ligacoesDeServico.length} PDF(s)` : ''}. A nota barrada (chave errada, que não é para a ACN nem para a DETECH, ou que a SEFAZ não autorizou) não é guardada. O que já estava guardado não é regravado.</p>}
      </div>
      <Botao variante="primario" icone={mdiArchiveArrowDownOutline} disabled={!!guardando || !!progresso || !empresas.length || (!resumoLote.aguardam && !lote.eventos.length && !fretesProntos && !lote.eventosDeFrete.length && !ligacoesPdf.length && !servicosParaGuardar.length && !eventosDeServico.length && !ligacoesDeServico.length)} onClick={guardar}>
        {guardando ? `Guardando… ${guardando.feitas} de ${guardando.total}` : 'Guardar'}
      </Botao>
    </div>
    {!lancaServicos && temServicoNoLote && <Faixa tom="atencao">{doLoteDeServico.length || lote.eventosDeServico.length} nota(s) de serviço ficaram de fora: quem as guarda é o Fiscal ou o Financeiro.</Faixa>}
    {lote.repetidasNoLote > 0 && <Faixa tom="info">{lote.repetidasNoLote} arquivo(s) repetido(s) neste lote (a mesma chave) foram contados uma vez só.</Faixa>}
    {lote.outros.length > 0 && <Faixa tom="atencao">{lote.outros.length} arquivo(s) não foram lidos como nota, frete ou evento: {lote.outros.slice(0, 5).map(o => `${o.arquivo} (${o.motivo || 'inutilização: não vale para notas recebidas'})`).join('; ')}{lote.outros.length > 5 ? '…' : ''}</Faixa>}
    {planoPdf.length > 0 && <PdfsLidos linhas={planoPdf} semXml={soEmPdf} podeRegistrar={podeLancar} onRegistrar={setRegistrando} />}
    {fretesLidos.length > 0 && <FretesLidos linhas={fretesLidos} verValores={verValores} />}
    {servicosLidos.length > 0 && <ServicosLidos linhas={servicosLidos} verValores={verValores} />}
    {temNotaNoLote && (temFreteNoLote || temServicoNoLote) && <h3 className="acn-fis-tit">Notas lidas ({linhasLidas.length})</h3>}
    {temNotaNoLote && <div className="acn-rolagem">
      <table className="acn-tabela acn-densa">
        <thead><tr><th>Nota</th><th>Emissão</th><th>Fornecedor</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Situação</th><th>Conferência</th></tr></thead>
        <tbody>
          {linhasLidas.slice(0, LIMITE_NA_TELA).map(l => (
            <tr key={l.n.chave || l.n.arquivo}>
              <td className="acn-fcad-num"><strong>{l.n.numero || '—'}</strong>{l.n.serie ? ` / série ${l.n.serie}` : ''}<div className="acn-fraco">{l.n.arquivo}</div></td>
              <td className="acn-fcad-num">{dataCurta(l.n.emissao)}</td>
              <td>{l.n.emitNome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(l.n.emitCnpj)}</div></td>
              <td>{l.empresa || '—'}</td>
              {verValores && <td className="acn-fcad-num">{dinheiro(l.n.valorNF)}</td>}
              <td>{l.barrada ? <Selo familia="erro" ponto={false}>Barrada</Selo> : l.jaGuardada ? <Selo familia="neutro" ponto={false}>Já guardada</Selo> : <Selo familia="ok" ponto={false}>Pronta</Selo>}</td>
              <td><AchadosFis lista={l.achados} nomes={NOMES_DAS_REGRAS_DE_ENTRADA} /></td>
            </tr>
          ))}
          {!linhasLidas.length && <tr><td colSpan={verValores ? 7 : 6} className="acn-centro acn-fraco">Nenhuma nota entre os arquivos lidos (só eventos ou arquivos que não são NF-e).</td></tr>}
        </tbody>
      </table>
    </div>}
    {linhasLidas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {linhasLidas.length} notas lidas; o botão Guardar leva todas.</Faixa>}
  </>);

  const quantosAvisos = emissor.quantosAvisos;
  const recebimento: Recebimento = {
    tem: podeLancar || emissor.ve,
    ajuda,
    // na Lista estes avisos ficam no alto, à vista também com um documento aberto ao lado
    avisos: <>{avisoDasEmpresas}{emissor.avisos}{avisoDoGuardar}</>,
    linha: (
      <ItemVn codigo="Receber documentos" selo={quantosAvisos > 0 ? <SeloVn tom="ruim">{quantosAvisos} aviso(s)</SeloVn> : temLidos && prontas > 0 ? <SeloVn tom="atencao">Falta guardar</SeloVn> : undefined}
        titulo={temLidos ? `${lidos.length + pdfs.length} arquivo(s) lido(s)` : podeLancar ? 'Soltar XML e PDF' : 'Notas do emissor'}
        sub={[temLidos && `${prontas} pronta(s) para guardar`, temLidos && barrados > 0 && `${barrados} barrada(s)`, progresso && 'lendo os arquivos…', emissor.prontas > 0 && `${emissor.prontas} no emissor para trazer`].filter(Boolean).join(' · ') || undefined} />
    ),
    corpo: <div className="acn-fis-receber" data-acn-nao-suja>{ajuda}{!emLista && avisoDasEmpresas}{emissor.painel}{areaDeSoltar}{!emLista && avisoDoGuardar}{oQueFoiLido}{emLista && emissor.empresas}</div>,
  };

  const moldura: MolduraFis = {
    ver, troca, embutida, avisos: !recebe && (avisoDasEmpresas || (visao === 'fornecedores' && guardadas?.erros.notas)) ? <>{avisoDasEmpresas}{visao === 'fornecedores' && guardadas?.erros.notas && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler as notas guardadas ({guardadas.erros.notas}): a lista de fornecedores está incompleta.</Faixa>}</> : null,
    visoes: (
      <VisoesFis rotulo="O que ver" ativo={visao} onChange={v => { setEscolhida(null); setVisao(v as Visao); }} itens={[
        { id: 'notas', rotulo: 'Notas' },
        { id: 'ctes', rotulo: 'Fretes (CT-e)', titulo: 'Conhecimentos de frete das transportadoras guardados' },
        ...(verServicos ? [{ id: 'servicos', rotulo: 'Serviços (NFS-e)', titulo: 'Notas de serviço que a empresa tomou. Só o Fiscal e o Financeiro veem' }] : []),
        { id: 'fornecedores', rotulo: 'Fornecedores', contagem: guardadas && !guardadas.erros.notas && fornecedoresSemLigacao > 0 ? fornecedoresSemLigacao : null, titulo: 'Fornecedores das notas e o cadastro do Compras a que cada um está ligado' },
        { id: 'produtos', rotulo: 'Produtos', titulo: 'Produtos das notas e o item do nosso cadastro a que cada um está ligado' },
        ...(podeConferirNotasDoPedido(currentUser) ? [{ id: 'pedidos', rotulo: 'Pedidos', titulo: 'Cada fornecedor dos pedidos de compra, a nota ligada a ele e se o valor está dentro da tolerância' }] : []),
        { id: 'sat', rotulo: 'Conferir com o SAT', titulo: 'Cruza a planilha de notas que o SAT gera com os XMLs guardados: mostra o que está na Fazenda e ainda não tem XML' },
      ]} />
    ),
  };

  // ── A visão Notas ──
  const naLista = emLista && !vazio;
  const propsDaNota = (n: NotaDoBanco): PropsDaNota => ({
    leitura: guardadas, nota: n, quadroDoPdf: quadroDoPdf(n.chave), fretes: (fretes?.ctes || []).filter(f => (f.nfe_chaves || []).includes(n.chave)), situacao: situacaoDaEntrada(n as never, canceladas), valor: guardadas?.valores.get(n.chave), verValores: verValores && !guardadas?.erros.valores,
    quadroDoTipo: itens => <TipoDaNota key={n.chave} nota={n} itens={itens} classificacao={tipos?.classificacoes.get(n.chave)} sugestao={sugestoes.get(n.chave) || null} chassis={tipos?.chassis.get(n.chave) || []} ops={tipos?.ops || []}
      ufNossa={tipos?.ufDaEmpresa[n.empresa] || ''} erro={tipos?.erros.classificacoes || ''} podeClassificar={classifica && !tipoNaoLido && !canceladas.has(n.chave)} currentUser={currentUser} onGravou={async () => { setTipos(await lerTiposDasNotas()); }} />,
  });
  const seloDoTipo = (n: NotaDoBanco) => <SeloDoTipo nota={n} classificacao={tipos?.classificacoes.get(n.chave)} sugestao={sugestoes.get(n.chave) || null} cancelada={canceladas.has(n.chave)} naoLido={tipoNaoLido} ufNossa={tipos?.ufDaEmpresa[n.empresa] || ''} />;
  const cadastroDaNota = (n: NotaDoBanco) => (n.fornecedor_id ? `Cadastro: ${nomeDoCadastro.get(n.fornecedor_id) || (erroCadastros ? '—' : 'não encontrado')}` : !erroCadastros ? 'Sem cadastro ligado' : '');
  const semNotas = carregando ? 'Carregando…' : guardadas?.erros.notas ? 'Não foi possível ler.' : 'Nenhuma nota com esse filtro.';
  const numeros = <DadosVn dados={[
    { rotulo: 'Notas na lista', valor: <>{carregando && !guardadas ? '…' : resumo.notas}<small>{resumo.canceladas} cancelada(s){verValores && !pdfsGuardados.erro ? ` · ${filtradas.filter(n => pdfsPorChave.has(n.chave)).length} com PDF` : ''}</small></> },
    { rotulo: 'A classificar', tom: aClassificar.length ? 'atencao' : undefined, valor: <>{tipoNaoLido ? '—' : aClassificar.length}<small>{tipoNaoLido ? 'tipos não lidos' : `${aClassificar.filter(n => sugestoes.has(n.chave)).length} com sugestão`}</small></> },
    { rotulo: 'Sem protocolo', tom: resumo.semProtocolo ? 'atencao' : undefined, valor: <>{resumo.semProtocolo}<small>o XML não trouxe a resposta da SEFAZ</small></> },
    { rotulo: 'Com bloqueio', tom: resumo.comBloqueio ? 'ruim' : undefined, valor: <>{resumo.comBloqueio}<small>quando foram guardadas</small></> },
    ...(verValores ? [{ rotulo: 'Valor da lista', valor: <>{resumo.total == null ? '—' : dinheiro(resumo.total)}<small>{resumo.total == null ? 'valores não lidos' : `sem as canceladas${resumo.semValor ? `; ${resumo.semValor} sem valor` : ''}`}</small></> }] : []),
  ]} />;
  const barra = vazio ? undefined : (
    <BarraVn direita={<>
      {classifica && !tipoNaoLido && <>
        <Botao pequeno variante="primario" icone={mdiCheck} disabled={carregando || !paraConfirmar.length} onClick={() => { setAvisoDoTipo(''); setJanelaDoTipo('sugestoes'); }}>Confirmar sugestões ({paraConfirmar.length})</Botao>
        <Botao pequeno icone={mdiFileUploadOutline} disabled={carregando || !todas.length} onClick={() => { setAvisoDoTipo(''); setJanelaDoTipo('planilha'); }}>Trazer da planilha</Botao>
      </>}
      <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
      <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
      {!embutida && troca}
    </>}>
      <BuscaVn valor={filtro.busca} onChange={v => set({ busca: v })} aria-label="Buscar nota" dica="Número, fornecedor, CNPJ, chave…" />
      <select className="acn-input acn-select-mini" value={filtro.empresa} onChange={e => set({ empresa: e.target.value })} aria-label="Empresa"><option value="todas">Todas as empresas</option>{empresasDaLista.map(x => <option key={x}>{x}</option>)}</select>
      <select className="acn-input acn-select-mini" value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} aria-label="Tipo da nota" disabled={tipoNaoLido}><option value="todos">Todos os tipos</option><option value="a_classificar">A classificar</option>{TIPOS.map(t => <option key={t.id} value={t.id}>{t.id === 'outra' ? 'Outra' : t.rotulo}</option>)}</select>
      <span className="acn-fis-datas">
        <label>De <input className="acn-input" type="date" value={filtro.de} onChange={e => set({ de: e.target.value })} aria-label="Emitidas a partir de" /></label>
        <label>até <input className="acn-input" type="date" value={filtro.ate} onChange={e => set({ ate: e.target.value })} aria-label="Emitidas até" /></label>
      </span>
      <Chips rotulo="Situação" ativo={filtro.situacao} onChange={v => set({ situacao: v })} itens={[
        { id: 'todas', rotulo: 'Todas' }, { id: 'valida', rotulo: 'Válidas' }, { id: 'cancelada', rotulo: 'Canceladas' }, { id: 'sem_protocolo', rotulo: 'Sem protocolo' }, { id: 'so_pdf', rotulo: 'Só PDF' },
      ]} />
      {naLista && guardadas && <p className="acn-fis-resumo">{resumo.notas} notas · {tipoNaoLido ? 'tipos não lidos' : `${aClassificar.length} a classificar`} · {resumo.semProtocolo} sem protocolo · {resumo.comBloqueio} com bloqueio{verValores && resumo.total != null && ` · ${dinheiro(resumo.total)}`}</p>}
    </BarraVn>
  );
  const recadosDaLista = (<>
    {erros.length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler {erros.join('; ')}. {guardadas?.erros.notas ? 'A lista está incompleta e os números abaixo estão errados.' : 'Os números que dependem disso aparecem como "—".'}</Faixa>}
    {!vazio && tipos && Object.keys(tipos.erros).length > 0 && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler tudo sobre o tipo das notas ({Object.values(tipos.erros)[0]}). {tipoNaoLido ? 'A coluna Tipo não vale agora.' : 'As sugestões ou a ligação com a OP podem estar incompletas.'}</Faixa>}
    {!vazio && avisoDoTipo && <Faixa tom="ok">{avisoDoTipo}</Faixa>}
  </>);
  const limite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando as primeiras {LIMITE_NA_TELA} de {filtradas.length} notas. Use a busca ou os filtros; a planilha leva todas.</Faixa>;

  const asNotas = (
    <AbaFis className="acn-fis-entrada" visoes={moldura.visoes} embutida={embutida} rola={!naLista} aberta={!!escolhida} barra={naLista ? barra : undefined} faixas={naLista ? <>{recebimento.avisos}{recadosDaLista}</> : emLista && recebimento.avisos}>
      {naLista ? (
        <ListaDetalhe<NotaDoBanco | typeof RECEBER> itens={[...(recebimento.tem ? [RECEBER] as const : []), ...filtradas.slice(0, LIMITE_NA_TELA)]} chave={n => (n === RECEBER ? n : n.chave)} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de notas"
          linha={x => { if (x === RECEBER) return recebimento.linha; const n = x, sit = situacaoDaEntrada(n as never, canceladas); return (
            <ItemVn codigo={<>{n.numero} / série {n.serie ?? '—'} · {n.empresa}</>} selo={<SeloVn tom={TOM_DA_SITUACAO[sit]}>{ROTULO_DA_SITUACAO_DE_ENTRADA[sit]}</SeloVn>} titulo={n.emitente_nome || '—'}
              sub={[dataCurta(n.emissao_dia), verValores ? (guardadas?.erros.valores ? '—' : dinheiro(guardadas?.valores.get(n.chave))) : '', cadastroDaNota(n)].filter(Boolean).join(' · ')}
              extra={<span className="acn-fis-selos">{seloDoTipo(n)}{n.bloqueios > 0 ? <Selo familia="erro" ponto={false}>{n.bloqueios} bloqueio(s)</Selo> : n.alertas > 0 && <Selo familia="atencao" ponto={false}>{n.alertas} alerta(s)</Selo>}</span>} />
          ); }}
          detalhe={visto => { if (visto === RECEBER) return recebimento.corpo; return <NotaAoLado {...propsDaNota(todas.find(n => n.chave === visto.chave) ?? visto)} />; }}
          aviso={!filtradas.length ? <div className="acn-empty">{semNotas}</div> : limite}
          semEscolha={<div className="acn-fis-conjunto">{recebimento.corpo}{numeros}</div>}
          ferramentas={<SobreFis>{ajuda}{numeros}</SobreFis>} avisoFora={guardadas?.erros.notas ? null : undefined} />
      ) : (<>
        {recebimento.corpo}
        <h3 className="acn-fis-tit">Notas guardadas</h3>
        {recadosDaLista}
        {vazio ? (
          <div className="acn-fcad-guardar"><div><strong>Nenhuma nota de entrada guardada ainda.</strong><p className="acn-fcad-dica">{podeLancar ? 'Solte os XMLs acima e clique em "Guardar": as notas aparecem aqui.' : 'Quem tem a aba Fiscal, Financeiro ou Compras carrega os XMLs.'}</p></div></div>
        ) : (<>
          {numeros}
          <div className="acn-fis-junto">{barra}</div>
          {limite}
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Nota</th><th>Emissão</th><th>Fornecedor</th><th>Empresa</th>{verValores && <th>Valor</th>}<th>Tipo</th><th>Situação</th><th>Conferência</th><th>Ações</th></tr></thead>
              <tbody>
                {filtradas.slice(0, LIMITE_NA_TELA).map(n => {
                  const sit = situacaoDaEntrada(n as never, canceladas), cadastro = cadastroDaNota(n);
                  return (
                    <tr key={n.chave}>
                      <td className="acn-fcad-num"><strong>{n.numero}</strong> / série {n.serie ?? '—'}<div className="acn-fraco">{n.natureza || ''}</div></td>
                      <td className="acn-fcad-num">{dataCurta(n.emissao_dia)}</td>
                      <td>{n.emitente_nome || '—'}<div className="acn-fraco acn-fcad-num">{formatarDocumento(n.emitente_cnpj)}</div>{cadastro && <div className="acn-fraco">{cadastro}</div>}</td>
                      <td>{n.empresa}</td>
                      {verValores && <td className="acn-fcad-num">{guardadas?.erros.valores ? '—' : dinheiro(guardadas?.valores.get(n.chave))}</td>}
                      <td>{seloDoTipo(n)}</td>
                      <td><Selo familia={FAMILIA_DA_SITUACAO[sit]} ponto={false}>{ROTULO_DA_SITUACAO_DE_ENTRADA[sit]}</Selo></td>
                      <td>{n.bloqueios > 0 ? <Selo familia="erro" ponto={false}>{n.bloqueios} bloqueio(s)</Selo> : n.alertas > 0 ? <Selo familia="atencao" ponto={false}>{n.alertas} alerta(s)</Selo> : <Selo familia="ok" ponto={false}>Nenhum achado</Selo>}</td>
                      <td><div className="acn-fcad-acoes"><Botao pequeno onClick={() => setAberta(n)}>Abrir</Botao>{pdfsPorChave.get(n.chave)?.[0] && <LinkDeArquivo valor={pdfsPorChave.get(n.chave)![0].arquivo} semBaixar>PDF</LinkDeArquivo>}</div></td>
                    </tr>
                  );
                })}
                {!filtradas.length && !carregando && <tr><td colSpan={verValores ? 9 : 8} className="acn-centro acn-fraco">{semNotas}</td></tr>}
              </tbody>
            </table>
          </div>
        </>)}
      </>)}
    </AbaFis>
  );

  return (<>
      {visao === 'sat' ? (
        <ConferenciaComOSat moldura={moldura} notasGuardadas={(guardadas?.notas || []).filter(n => !n.so_pdf) as unknown as NotaGuardada[]} erroDasGuardadas={!!guardadas?.erros.notas || !!guardadas?.erros.eventos} carregando={carregando || !guardadas}
          canceladas={canceladas} valores={verValores && guardadas && !guardadas.erros.valores ? guardadas.valores : null} empresas={empresas} verValores={verValores} onTentarDeNovo={carregar} />
      ) : visao === 'produtos' ? (
        <ProdutosDasNotas moldura={moldura} currentUser={currentUser} verValores={verValores} />
      ) : visao === 'pedidos' ? (
        <ConferenciaDosPedidos moldura={moldura} currentUser={currentUser} verValores={verValores} />
      ) : visao === 'fornecedores' ? (
        <FornecedoresDasNotas moldura={moldura} currentUser={currentUser} notas={guardadas?.notas || []} cadastros={cadastros} erroCadastros={erroCadastros} carregando={carregando}
          onMudou={async () => { await Promise.all([carregar(), carregarCadastros()]); }} />
      ) : visao === 'servicos' ? (
        <ListaDeServicos moldura={moldura} recebimento={recebimento} dados={servicos} carregando={carregando} empresasNossas={empresas} verValores={verValores} podeLancar={lancaServicos} onAtualizar={carregar} pdfsPorChave={pdfsDeServico} quadroDoPdf={quadroDoPdfDeServico} />
      ) : visao === 'ctes' ? (
        <ListaDeFretes moldura={moldura} recebimento={recebimento} dados={fretes} carregando={carregando} notasGuardadas={todas} verValores={verValores} podeLancar={podeLancar} onAtualizar={carregar} pdfsPorChave={pdfsPorChave} quadroDoPdf={quadroDoPdf} />
      ) : asNotas}
      {registrando && <RegistrarSoPdfModal doc={registrando} nomeSugerido={nomeSugerido(registrando.cnpj)} onClose={() => setRegistrando(null)} onRegistrar={registrar} />}
      {janelaDoTipo === 'sugestoes' && tipos && <ConfirmarSugestoes linhas={paraConfirmar} ufDaEmpresa={tipos.ufDaEmpresa} currentUser={currentUser} onClose={() => setJanelaDoTipo('')} onGravou={depoisDoTipo} />}
      {janelaDoTipo === 'planilha' && tipos && <ImportarPlanilhaDeTipos notas={todas} canceladas={canceladas} classificacoes={tipos.classificacoes} currentUser={currentUser} onClose={() => setJanelaDoTipo('')} onGravou={depoisDoTipo} />}
      {aberta && <NotaDeEntradaModal {...propsDaNota(aberta)} onClose={() => setAberta(null)} />}
  </>);
}
