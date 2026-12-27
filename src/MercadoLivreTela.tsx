// A aba "Mercado Livre" (17/12/2026), no Financeiro e no Compras. O Compras registra a compra como sempre; aqui se vê o que falta de nota (a nota vem em nome do vendedor, então
// ninguém a liga sozinho), e o Financeiro junta o que foi pago numa cobrança só para bater com a fatura. Regras em MercadoLivreRegras.ts, banco em supabase/sql/mercado_livre.sql.
// 26/12/2026 (visual novo, etapa 20): Lista (cada cobrança é um grupo, com a compra ao lado) ou Tabela, como era.
import { useCallback, useEffect, useState } from 'react';
import { mdiRefresh, mdiLinkVariant, mdiUpload } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, hojeISO, diaBR } from './Interface';
import { confirmar, mostrarAviso, pedirTexto } from './Feedback';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { OPCOES_DO_FILTRO_DE_EMPRESA, CODIGOS_DE_EMPRESA, filtroDeEmpresaValido, passaNoFiltroDeEmpresa, separarPorEmpresa, type FiltroDeEmpresa } from './Empresas';
import { podeJuntarNoMercadoLivre, podeInformarPagamento, podeLancarEntradaDeNotas } from './utils/permissoes';
import { nomeDoMes, rotuloDaForma, type Cartao } from './CartoesRegras';
import { lerCartoes } from './CartoesDados';
import { dinheiroBR, JanelaDoCartao, JanelaDoPagamento } from './CartoesPecas';
import {
  FILTROS_DO_ML, situacaoDaNota, passaNoFiltroDoMl, combinaComABusca, resumoDoMl, totalDasCompras, motivoQueNaoMarca, erroDaJuncao, emBlocos, erroDoMotivoSemNota, avisoDoTitulo,
  type BlocoDoMl, type CompraML, type Candidata, type NotaDaCompra,
} from './MercadoLivreRegras';
import { lerMercadoLivre, juntarCompras, desfazerCobranca, gravarSemNota, ligarNotaDaCompra, desligarNotaDaCompra, lerCandidatasDaCompra } from './MercadoLivreDados';
import { nomeDoPedido } from './NomeDoPedido';
import { abrirPedidoNoCompras } from './FormacaoOrdensCompra';
import { lerArquivoFiscal } from './FiscalXml';
import { conferirEntrada, type NotaDeEntrada } from './FiscalEntrada';
import { guardarEntradas } from './FiscalEntradaDados';
import { lerEmitentes } from './FiscalDados';
import { lerPdf, anexarPdfs } from './FiscalPdfDados';
import type { PdfLido } from './FiscalPdf';
import { AcoesVn, BarraVn, BuscaVn, CartaoVn, DadosVn, LinhaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis } from './FiscalPecasVn';
import type { UsuarioLogado } from './UsuarioLogado';
import './contasapagar.css';
import './cartoes.css';
import './visual-novo-financeiro.css';
import './mercadolivre.css';

/** O material do pedido, sem as linhas dos itens que os pedidos antigos têm na descrição. */
const materialDe = (c: CompraML) => (c.descricao ? nomeDoPedido({ descricao_material: c.descricao }) : '');
const nomeDaCompra = (c: CompraML) => c.numero_pedido || c.descricao || c.fornecedor || 'compra';

export default function MercadoLivreTela({ currentUser, tela }: { currentUser: UsuarioLogado; tela: 'financeiro' | 'compras' }) {
  const [compras, setCompras] = useState<CompraML[] | null>(null);
  const [verValores, setVerValores] = useState(false);
  const [erro, setErro] = useState('');
  const [lendo, setLendo] = useState(true);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [busca, setBusca] = useState('');
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [daNota, setDaNota] = useState('');
  const [doPagamento, setDoPagamento] = useState<CompraML | null>(null);
  const [erroCartoes, setErroCartoes] = useState('');
  const [empresa, setEmpresa] = useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'empresa', padrao: 'todas', validar: filtroDeEmpresaValido });
  const [filtro, setFiltro] = useFiltroNoEndereco({ tela, aba: 'mercado_livre', chave: 'mostrar', padrao: 'todas', validar: v => FILTROS_DO_ML.some(f => f.id === v) });
  const [visao, troca] = useListaOuTabela(tela, 'mercado_livre');
  const naLista = visao === 'lista';
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const financeiro = podeJuntarNoMercadoLivre(currentUser);
  const paga = podeInformarPagamento(currentUser);

  const ler = useCallback(async () => {
    setLendo(true);
    const [r, c] = await Promise.all([lerMercadoLivre(), lerCartoes()]);
    setLendo(false);
    setErro(r.erro);
    if (r.compras) { setCompras(r.compras); setVerValores(r.verValores); }
    setErroCartoes(c.erro);
    if (!c.erro) setCartoes(c.cartoes);
  }, []);
  useEffect(() => { void ler(); }, [ler]);

  const tudo = compras || [];
  const todas = tudo.filter(c => passaNoFiltroDeEmpresa(c.empresa, empresa as FiltroDeEmpresa));
  const separadas = separarPorEmpresa(tudo, c => c.empresa);
  const vistas = todas.filter(c => passaNoFiltroDoMl(c, filtro) && combinaComABusca(c, busca));
  const blocos = emBlocos(vistas, tudo);
  const resumo = resumoDoMl(todas);
  const marcadasAgora = tudo.filter(c => marcadas.includes(c.compra) && !motivoQueNaoMarca(c));
  const totalMarcado = totalDasCompras(marcadasAgora);

  // uma ação por vez: dois cliques não gravam duas vezes
  const agir = async (fn: () => Promise<string>) => {
    if (ocupado) return;
    setOcupado(true);
    const falha = await fn();
    setOcupado(false);
    if (falha) mostrarAviso(falha, 'erro');
    await ler();
  };

  const juntar = async () => {
    const recusa = erroDaJuncao(marcadasAgora);
    if (recusa) { mostrarAviso(recusa, 'erro'); return; }
    const nome = await pedirTexto(`Juntar ${marcadasAgora.length} compras numa cobrança só${verValores && totalMarcado != null ? ` (total ${dinheiroBR(totalMarcado)})` : ''}.\n\nNúmero da compra no Mercado Livre, ou como aparece na fatura (pode ficar em branco):`);
    if (nome === null) return;
    await agir(async () => {
      const r = await juntarCompras(marcadasAgora.map(c => c.compra), nome, currentUser);
      if (!r.erro) { setMarcadas([]); mostrarAviso('Compras juntadas.', 'ok'); }
      return r.erro;
    });
  };
  const desfazer = async (id: string) => {
    if (!await confirmar('Desfazer esta cobrança? As compras voltam a aparecer separadas; nada mais muda.')) return;
    await agir(async () => (await desfazerCobranca(id, currentUser)).erro);
  };
  const semNota = async (c: CompraML) => {
    const motivo = await pedirTexto(`Por que não há nota de ${nomeDaCompra(c)}?`);
    if (motivo === null) return;
    const recusa = erroDoMotivoSemNota(motivo);
    if (recusa) { mostrarAviso(recusa, 'erro'); return; }
    await agir(async () => (await gravarSemNota(c.compra, motivo.trim(), currentUser)).erro);
  };
  const tirarMotivo = async (c: CompraML) => {
    if (!await confirmar(`Tirar o motivo de "sem nota" de ${nomeDaCompra(c)}? Ela volta a aparecer em vermelho.`)) return;
    await agir(async () => (await gravarSemNota(c.compra, null, currentUser)).erro);
  };

  // ── as peças que a Lista e a Tabela dividem: as mesmas condições nas duas
  const caixaDe = (c: CompraML) => {
    const porque = motivoQueNaoMarca(c);
    return !c.cobranca && <input type="checkbox" aria-label={`Marcar ${nomeDaCompra(c)}`} title={porque} disabled={!!porque} checked={!porque && marcadas.includes(c.compra)}
      onChange={e => setMarcadas(v => (e.target.checked ? [...v, c.compra] : v.filter(x => x !== c.compra)))} />;
  };
  const naoInformada = <Selo familia="erro" ponto={false}>não informada</Selo>;
  const doCartao = (c: CompraML) => `${c.cartao} · ${c.parcelas}x${c.fatura_mes ? ` · fatura de ${nomeDoMes(c.fatura_mes)}` : ''}`;
  const daEmpresa = (c: CompraML) => `${c.empresa}${c.empresa_compra && c.empresa_compra !== c.empresa ? ` pagou pela ${c.empresa_compra}` : ''}`;
  const seloDaNota = (c: CompraML) => {
    const s = situacaoDaNota(c);
    return s === 'estorno' ? <Selo familia="ok" ponto={false}>Estorno</Selo> : s === 'sem_nota' ? <Selo familia="erro">Sem nota</Selo> : s === 'justificada' ? <Selo familia="neutro" ponto={false}>Sem nota, justificada</Selo> : null;
  };
  const justificativa = (c: CompraML) => (situacaoDaNota(c) === 'justificada' && c.sem_nota ? `${c.sem_nota.motivo}${c.sem_nota.por ? ` · ${c.sem_nota.por}` : ''}` : '');
  const botoesDe = (c: CompraML, pequeno: boolean) => {
    const situacao = situacaoDaNota(c);
    return (<>
      {!c.estorno && <Botao pequeno={pequeno} icone={mdiLinkVariant} variante={situacao === 'sem_nota' ? 'primario' : 'secundario'} onClick={() => setDaNota(c.compra)}>Nota</Botao>}
      {situacao === 'sem_nota' && <Botao pequeno={pequeno} onClick={() => void semNota(c)} disabled={ocupado}>Sem nota…</Botao>}
      {situacao === 'justificada' && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} onClick={() => void tirarMotivo(c)} disabled={ocupado}>Tirar o motivo</Botao>}
      {!c.forma && paga && <Botao pequeno={pequeno} onClick={() => setDoPagamento(c)}>Informar pagamento</Botao>}
    </>);
  };
  const desfazerDe = (id: string) => financeiro && <Botao pequeno variante="discreto" onClick={() => void desfazer(id)} disabled={ocupado}>Desfazer</Botao>;

  const linha = (c: CompraML) => (
      <tr key={c.compra} data-compra={c.compra}>
        {financeiro && <td>{caixaDe(c)}</td>}
        <td>{c.dia ? diaBR(c.dia) : '—'}</td>
        <td>
          {c.pedido_id ? <button type="button" className="acn-ml-link" onClick={() => abrirPedidoNoCompras(c.pedido_id)}>{c.numero_pedido || 'pedido'}</button> : <strong>à mão</strong>}
          <div>{c.tipo === 'gasto' ? c.descricao : c.fornecedor}</div>
          {c.comprador && <div className="acn-fraco">{c.comprador}</div>}
        </td>
        <td>
          {c.forma ? <>{rotuloDaForma(c.forma)}{c.forma === 'credito' && <div className="acn-fraco">{doCartao(c)}</div>}</> : naoInformada}
          {c.empresa && <div className="acn-fraco">{daEmpresa(c)}</div>}
        </td>
        {verValores && <td className="acn-fcad-num">{dinheiroBR(c.valor)}</td>}
        <td>
          {seloDaNota(c)}
          {justificativa(c) && <div className="acn-fraco">{justificativa(c)}</div>}
          {c.notas.map(n => <ResumoDaNota key={n.chave} c={c} n={n} verValores={verValores} />)}
        </td>
        <td><div className="acn-ml-acoes">{botoesDe(c, true)}</div></td>
      </tr>
  );
  const tabela = (itens: CompraML[]) => (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa">
        <thead><tr>{financeiro && <th>Juntar</th>}<th>Dia</th><th>Compra</th><th>Pagamento</th>{verValores && <th>Valor</th>}<th>Nota</th><th>Ações</th></tr></thead>
        <tbody>{itens.map(linha)}</tbody>
      </table>
    </div>
  );

  const juntadas = blocos.filter(b => b.cobranca);
  const soltas = blocos.filter(b => !b.cobranca).flatMap(b => b.compras);
  const daJanela = tudo.find(c => c.compra === daNota) || null;
  const nomeDaCobranca = (b: BlocoDoMl) => `Cobrança ${b.cobranca!.identificacao || 'sem identificação'}`;
  const comoFoiPaga = (b: BlocoDoMl) => `${b.compras.length} compras · ${rotuloDaForma(b.compras[0].forma)}${b.compras[0].cartao ? ` · ${b.compras[0].cartao} · ${b.compras[0].parcelas}x` : ''}`;

  const nada = (<>
    {compras === null && !erro && <p className="acn-fcad-dica">Lendo as compras…</p>}
    {compras && !vistas.length && <p className="acn-fcad-dica">{tudo.length ? 'Nada neste filtro.' : 'Nenhuma compra do Mercado Livre desde 01/12/2026.'}</p>}
  </>);
  const dica = <p className="acn-fcad-dica">A nota do Mercado Livre vem em nome do vendedor, então ela não se liga sozinha: ligue aqui. Compra no cartão com a nota ligada sai das Contas a pagar.</p>;
  const totais = verValores && empresa === 'todas' && tudo.length > 0 && (
    <p className="acn-cart-previa" data-teste="totais-por-empresa">
      Total comprado: <strong>{dinheiroBR(totalDasCompras(tudo))}</strong>
      {CODIGOS_DE_EMPRESA.map(e => ` · ${e} ${dinheiroBR(totalDasCompras(separadas.porEmpresa[e]))}`)}
      {separadas.semEmpresa.length > 0 && ` · sem empresa ${dinheiroBR(totalDasCompras(separadas.semEmpresa))}`}
    </p>
  );
  const barraDeJuntar = financeiro && marcadasAgora.length > 0 && (
    <div className="acn-cap-selecao" data-teste="barra-juntar">
      <span><strong>{marcadasAgora.length} marcada(s)</strong>{verValores && totalMarcado != null && ` · ${dinheiroBR(totalMarcado)}`}</span>
      <Botao pequeno variante="primario" onClick={() => void juntar()} disabled={ocupado || marcadasAgora.length < 2}>Juntar numa cobrança</Botao>
      <Botao pequeno variante="discreto" onClick={() => setMarcadas([])}>Desmarcar</Botao>
    </div>
  );

  // a compra que deixou de existir (outra pessoa a tirou) fecha a ficha, para não agir sobre o que ficou velho
  const some = !!escolhida && !!compras && !compras.some(c => c.compra === escolhida);
  useEffect(() => { if (some) setEscolhida(null); }, [some]);

  // ── a compra ao lado da Lista, sempre com o dado de agora
  const ficha = (vista: CompraML) => {
    const c = tudo.find(x => x.compra === vista.compra) || vista;
    const bloco = c.cobranca ? emBlocos([c], tudo)[0] : null;
    return (
      <div className="acn-cap-ficha acn-fin-corpo" data-compra-aberta={c.compra}>
        <TituloVn selos={<>{seloDaNota(c)}{!c.forma && <Selo familia="erro" ponto={false}>pagamento não informado</Selo>}</>} sub={c.tipo === 'gasto' ? 'gasto lançado à mão' : c.fornecedor}>
          {c.pedido_id ? c.numero_pedido || 'pedido' : c.descricao || 'à mão'}
        </TituloVn>
        <DadosVn dados={[...(verValores ? [{ rotulo: 'Valor', valor: dinheiroBR(c.valor) }] : []), { rotulo: 'Dia', valor: c.dia ? diaBR(c.dia) : '—' }, { rotulo: 'Pagamento', valor: c.forma ? rotuloDaForma(c.forma) : naoInformada }]} />
        <AcoesVn fim={c.pedido_id && <Botao onClick={() => abrirPedidoNoCompras(c.pedido_id)}>Abrir o pedido</Botao>}>{botoesDe(c, false)}</AcoesVn>
        <CartaoVn titulo="A compra">
          {c.forma === 'credito' && <LinhaVn nome="Cartão">{doCartao(c)}</LinhaVn>}
          {c.empresa && <LinhaVn nome="Empresa">{daEmpresa(c)}</LinhaVn>}
          {c.comprador && <LinhaVn nome="Quem comprou">{c.comprador}</LinhaVn>}
          {c.tipo !== 'gasto' && materialDe(c) && <LinhaVn nome="Material">{materialDe(c)}</LinhaVn>}
        </CartaoVn>
        {(c.notas.length > 0 || justificativa(c)) && (
          <CartaoVn titulo="A nota do vendedor">
            {justificativa(c) && <p className="acn-pgv-texto">{justificativa(c)}</p>}
            {c.notas.map(n => <ResumoDaNota key={n.chave} c={c} n={n} verValores={verValores} />)}
          </CartaoVn>
        )}
        {bloco && (
          <CartaoVn titulo={nomeDaCobranca(bloco)} extra={desfazerDe(bloco.cobranca!.id)}>
            <div data-cobranca={bloco.cobranca!.id}>
              <p className="acn-cart-previa">{comoFoiPaga(bloco)}</p>
              {bloco.compras.map(x => <LinhaVn key={x.compra} nome={nomeDaCompra(x)}>{verValores ? dinheiroBR(x.valor) : x.dia ? diaBR(x.dia) : '—'}</LinhaVn>)}
              {verValores && bloco.total != null && <LinhaVn nome={<strong>Total</strong>}><strong>{dinheiroBR(bloco.total)}</strong></LinhaVn>}
            </div>
          </CartaoVn>
        )}
      </div>
    );
  };
  const gruposDaLista = [...juntadas.map(b => ({ id: b.chave, rotulo: `${nomeDaCobranca(b)}${verValores && b.total != null ? ` (${dinheiroBR(b.total)})` : ''}` })), { id: 'soltas', rotulo: juntadas.length ? 'As outras compras' : 'Compras' }];

  return (
    <AbaFis className="acn-cap-aba acn-ml" rola={!naLista} aberta={!!escolhida} barra={(
      <BarraVn direita={<>
        <Botao pequeno icone={mdiRefresh} onClick={() => void ler()} disabled={lendo}>{lendo ? 'Lendo…' : 'Atualizar'}</Botao>
        {troca}
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar" dica="Pedido, vendedor, nota…" />
        <select className="acn-input" aria-label="Empresa" value={empresa} onChange={e => setEmpresa(e.target.value)}>
          {OPCOES_DO_FILTRO_DE_EMPRESA.map(o => <option key={o.id} value={o.id}>{o.id === 'todas' ? 'Todas as empresas' : o.rotulo}</option>)}
        </select>
        <Chips rotulo="Mostrar" ativo={filtro} onChange={setFiltro} itens={FILTROS_DO_ML.map(f => ({ id: f.id, rotulo: f.rotulo, contagem: todas.filter(c => passaNoFiltroDoMl(c, f.id)).length }))} />
      </BarraVn>
    )} faixas={<>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={() => void ler()}>Tentar de novo</Botao>}>Não foi possível ler as compras do Mercado Livre: {erro}</Faixa>}
      <div className="acn-cap-espera">{compras && resumo.semNota > 0 && (
        <Faixa tom="erro" acao={filtro !== 'sem_nota' ? <Botao pequeno onClick={() => setFiltro('sem_nota')}>Ver</Botao> : undefined}>
          {resumo.semNota} compra(s) sem nota{verValores && resumo.valorSemNota != null ? `, ${dinheiroBR(resumo.valorSemNota)}` : ''}.
        </Faixa>
      )}</div>
      {erroCartoes && <Faixa tom="erro">Não foi possível ler os cartões: {erroCartoes}</Faixa>}
    </>}>
      {naLista ? (<>
        <ListaDetalhe<CompraML> itens={[...juntadas.flatMap(b => b.compras), ...soltas]} chave={c => c.compra} escolhido={escolhida} onEscolher={setEscolhida} rotulo="lista de compras"
          ferramentas={<>{totais}<SobreFis>{dica}</SobreFis></>} grupos={gruposDaLista} grupoDe={c => (c.cobranca ? 'cob:' + c.cobranca.id : 'soltas')}
          ladoDaLinha={c => financeiro && !c.cobranca && <label className="acn-fis-marcar">{caixaDe(c)}</label>}
          linha={c => <ItemVn codigo={c.pedido_id ? c.numero_pedido || 'pedido' : 'à mão'} selo={seloDaNota(c) || (c.notas.length ? <Selo familia="ok" ponto={false}>Com nota</Selo> : null)} titulo={c.tipo === 'gasto' ? c.descricao : materialDe(c) || c.fornecedor}
            sub={`${c.dia ? diaBR(c.dia) : 'sem data'}${c.empresa ? ` · ${c.empresa}` : ''}`}
            extra={<span className="acn-cap-item">{verValores && <strong className="acn-num">{dinheiroBR(c.valor)}</strong>}{c.forma ? <span>{rotuloDaForma(c.forma)}</span> : naoInformada}</span>} />}
          aviso={nada} detalhe={ficha}
          semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha uma compra para ver a nota e o pagamento dela.</p>{dica}</div>} />
        {barraDeJuntar}
      </>) : (
        <div className="acn-cap">
          {dica}{totais}{barraDeJuntar}{nada}
          {juntadas.map(b => (
            <div className="acn-ml-cobranca" key={b.chave} data-cobranca={b.cobranca!.id}>
              <h3>
                {nomeDaCobranca(b)}
                <span className="acn-cart-previa">{comoFoiPaga(b)}</span>
                {verValores && b.total != null && <span>total {dinheiroBR(b.total)}</span>}
                {desfazerDe(b.cobranca!.id)}
              </h3>
              {tabela(b.compras)}
            </div>
          ))}
          {soltas.length > 0 && tabela(soltas)}
        </div>
      )}

      {daJanela && <JanelaDaNota c={daJanela} verValores={verValores} currentUser={currentUser} onClose={() => setDaNota('')} aoMudar={ler} />}
      {doPagamento && (
        <JanelaDoPagamento de={{ pedido_id: doPagamento.pedido_id, cotacao_id: doPagamento.cotacao_id || null, fornecedor: doPagamento.fornecedor }} anterior={null}
          empresaDaCompra={doPagamento.empresa_compra || null} valorSugerido={doPagamento.valor == null ? '' : String(doPagamento.valor)} cartoes={cartoes} currentUser={currentUser}
          onClose={() => setDoPagamento(null)} aoSalvar={() => { setDoPagamento(null); void ler(); }} />
      )}
    </AbaFis>
  );
}

function ResumoDaNota({ c, n, verValores }: { c: CompraML; n: NotaDaCompra; verValores: boolean }) {
  const aviso = avisoDoTitulo(c, n);
  return (
    <div className="acn-ml-nota">
      <div>NF {n.numero ?? '—'} · {n.emitente_nome}{verValores && n.valor != null && ` · ${dinheiroBR(n.valor)}`}</div>
      {n.cancelada && <Selo familia="erro" ponto={false}>Nota cancelada</Selo>}
      {aviso && <div className={aviso.alerta ? 'acn-ml-alerta' : 'acn-fraco'}>{aviso.texto}</div>}
    </div>
  );
}

/** A janela da nota de uma compra: o que está ligado, as notas guardadas que podem ser dela e, para quem lança nota, trazer o XML ou o PDF. */
function JanelaDaNota({ c, verValores, currentUser, onClose, aoMudar }: { c: CompraML; verValores: boolean; currentUser: UsuarioLogado; onClose: () => void; aoMudar: () => Promise<void> }) {
  const [busca, setBusca] = useState('');
  const [candidatas, setCandidatas] = useState<Candidata[] | null>(null);
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState('');
  const lanca = podeLancarEntradaDeNotas(currentUser);
  const ligadas = c.notas.map(n => n.chave).join();

  const procurar = useCallback(async (texto: string) => {
    setCandidatas(null);
    const r = await lerCandidatasDaCompra(c.compra, texto);
    setErro(r.erro);
    setCandidatas(r.candidatas);
  }, [c.compra]);
  useEffect(() => { void procurar(''); }, [procurar, ligadas]);

  const ligar = async (chave: string) => {
    if (ocupado) return;
    setOcupado('Ligando…'); setErro(''); setRecado([]);
    const r = await ligarNotaDaCompra(c.compra, chave, currentUser);
    setOcupado('');
    if (r.erro) { setErro(r.erro); return; }
    if (r.emOutra) setRecado(['Esta nota também está ligada a outra compra: confira se é isso mesmo.']);
    await aoMudar();
  };
  const desligar = async (n: NotaDaCompra) => {
    const motivo = await pedirTexto(`Desligar a NF ${n.numero ?? ''} desta compra?\n\nEscreva o motivo:`);
    if (motivo === null || ocupado) return;
    if (motivo.trim().length < 5) { setErro('Escreva o motivo (5 letras ou mais).'); return; }
    setOcupado('Desligando…'); setErro(''); setRecado([]);
    const r = await desligarNotaDaCompra(c.compra, n.chave, motivo.trim(), currentUser);
    setOcupado('');
    if (r.erro) { setErro(r.erro); return; }
    await aoMudar();
  };

  // O XML entra no mesmo lugar de sempre (Notas de entrada) e é ligado a esta compra; o PDF é anexado à nota pela chave escrita nele.
  const trazer = async (arquivos: File[]) => {
    if (!arquivos.length || ocupado) return;
    setOcupado('Lendo os arquivos…'); setErro(''); setRecado([]);
    const avisos: string[] = [];
    const notas: (NotaDeEntrada & { xml: string })[] = [];
    const pdfs: PdfLido[] = [];
    const porHash = new Map<string, File>();
    for (const f of arquivos) {
      if (/\.xml$/i.test(f.name)) {
        const xml = await f.text().catch(() => null);
        const lido = xml == null ? null : lerArquivoFiscal(f.name, xml);
        if (lido?.tipo === 'nota') notas.push({ ...(lido as unknown as NotaDeEntrada), xml: xml! });
        else avisos.push(`${f.name}: não é o XML de uma nota de produto (cancelamento, frete ou serviço vão em Notas de entrada).`);
      } else if (/\.pdf$/i.test(f.name)) {
        const p = await lerPdf(f);
        if (p.erro) avisos.push(`${f.name}: ${p.erro}`);
        else { pdfs.push(p); porHash.set(p.hash, f); }
      } else avisos.push(`${f.name}: só XML ou PDF.`);
    }
    let chaves: string[] = [];
    if (notas.length) {
      const e = await lerEmitentes();
      if (e.erro) { setOcupado(''); setErro('Não foi possível ler as empresas: ' + e.erro); return; }
      const empresas = e.lista.filter(x => x.ativo !== false && x.cnpj).map(x => ({ cnpj: x.cnpj as string, codigo: x.codigo as string }));
      const hoje = hojeISO();
      const boas = notas.filter(n => {
        const barra = conferirEntrada(n, empresas, hoje).find(a => a.nivel === 'bloqueia');
        if (barra) avisos.push(`NF ${n.numero ?? ''}: ${barra.texto}`);
        return !barra;
      });
      if (boas.length) {
        setOcupado('Guardando a nota…');
        const g = await guardarEntradas({ notas: boas, eventos: [] }, empresas, hoje, currentUser);
        if (!g.ok) { setOcupado(''); setErro('Falha ao guardar: ' + g.erro); return; }
        const recusadas = new Set(g.totais.recusadas.map(x => x.chave));
        for (const x of g.totais.recusadas) avisos.push(`Recusada pelo banco: ${x.motivo}`);
        chaves = boas.map(n => n.chave).filter(k => !recusadas.has(k));
      }
    }
    // PDF sem XML nesta leva: vale a nota que já está guardada com a chave escrita nele
    const doPdf = pdfs.flatMap(p => p.chaves.slice(0, 1)).filter(k => !chaves.includes(k));
    let ligou = 0;
    setOcupado('Ligando à compra…');
    for (const k of [...chaves, ...new Set(doPdf)]) {
      if (c.notas.some(n => n.chave === k)) continue;
      const r = await ligarNotaDaCompra(c.compra, k, currentUser);
      if (r.erro) avisos.push(chaves.includes(k) ? `A nota foi guardada, mas não foi ligada: ${r.erro}` : `PDF sem o XML no sistema (registre em Notas de entrada): ${r.erro}`);
      else { ligou++; if (r.emOutra) avisos.push('A nota também está ligada a outra compra: confira.'); }
    }
    const anexos = pdfs.filter(p => p.chaves.length).map(p => ({ chave: p.chaves[0], hash: p.hash }));
    for (const p of pdfs.filter(x => !x.chaves.length)) avisos.push(`${porHash.get(p.hash)?.name}: não achei a chave da nota dentro do PDF (anexe pela janela da nota, em Notas de entrada).`);
    if (anexos.length) {
      setOcupado('Anexando o PDF…');
      const a = await anexarPdfs(anexos, porHash, currentUser);
      avisos.push(...a.erros);
      if (a.semDocumento) avisos.push(`${a.semDocumento} PDF(s) sem a nota no sistema.`);
    }
    setOcupado('');
    if (ligou) mostrarAviso(`${ligou} nota(s) ligada(s) a ${nomeDaCompra(c)}.`, 'ok');
    setRecado(avisos);
    await aoMudar();
    if (!ligou) await procurar('');   // ligou alguma: a lista se refaz sozinha
  };

  return (
    <JanelaDoCartao titulo={`Nota · ${nomeDaCompra(c)}`} onClose={onClose} rodape={<Botao onClick={onClose}>Fechar</Botao>}>
      <p className="acn-fcad-dica">{c.tipo === 'gasto' ? c.descricao : c.fornecedor} · {c.dia ? diaBR(c.dia) : 'sem data'}{verValores && c.valor != null && ` · ${dinheiroBR(c.valor)}`}</p>
      {erro && <Faixa tom="erro">{erro}</Faixa>}
      {recado.length > 0 && <Faixa tom="erro">{recado.map((t, i) => <div key={i}>{t}</div>)}</Faixa>}
      {ocupado && <p className="acn-fcad-dica">{ocupado}</p>}

      {c.notas.length > 0 && <div className="acn-cart-forn">Ligadas a esta compra</div>}
      {c.notas.map(n => (
        <div className="acn-cart-linha" key={n.chave}>
          <span>NF {n.numero ?? '—'} · {n.emitente_nome} · {diaBR(n.emissao_dia)}{verValores && n.valor != null && ` · ${dinheiroBR(n.valor)}`}</span>
          <Botao pequeno onClick={() => void desligar(n)} disabled={!!ocupado}>Desligar</Botao>
        </div>
      ))}

      {lanca && (
        <>
          <div className="acn-cart-forn">Trazer a nota do vendedor</div>
          <label className="acn-ml-arquivo">
            <Botao pequeno icone={mdiUpload} disabled={!!ocupado} onClick={e => (e.currentTarget.nextElementSibling as HTMLInputElement | null)?.click()}>Escolher XML ou PDF</Botao>
            <input type="file" accept=".xml,.pdf" multiple hidden onChange={e => { const a = [...(e.target.files || [])]; e.target.value = ''; void trazer(a); }} />
            <span className="acn-fraco">ou arraste para cá</span>
          </label>
        </>
      )}

      <div className="acn-cart-forn">Notas guardadas que podem ser desta compra</div>
      <div className="acn-cart-barra">
        <input className="acn-input acn-ml-busca" type="search" placeholder="Vendedor ou número da nota" aria-label="Procurar nota" value={busca} onChange={e => setBusca(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void procurar(busca); } }} />
        <Botao pequeno onClick={() => void procurar(busca)}>Procurar</Botao>
      </div>
      {candidatas === null && !erro && <p className="acn-fcad-dica">Procurando…</p>}
      {candidatas && !candidatas.length && <p className="acn-fcad-dica">{busca.trim() ? 'Nenhuma nota guardada com isso.' : 'Nenhuma nota guardada perto da data da compra. Procure pelo vendedor ou traga o XML.'}</p>}
      {candidatas?.map(n => (
        <div className="acn-cart-linha" key={n.chave} data-candidata={n.numero ?? ''}>
          <span>NF {n.numero ?? '—'} · {n.emitente_nome} · {diaBR(n.emissao_dia)}{n.empresa && ` · ${n.empresa}`}{verValores && n.valor != null && ` · ${dinheiroBR(n.valor)}`}</span>
          {n.pelo_numero && <Selo familia="info" ponto={false}>número do recebimento</Selo>}
          {n.ja_ligada && <Selo familia="atencao" ponto={false}>já ligada a outra compra</Selo>}
          <Botao pequeno variante="primario" onClick={() => void ligar(n.chave)} disabled={!!ocupado}>Ligar</Botao>
        </div>
      ))}
    </JanelaDoCartao>
  );
}
