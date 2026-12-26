// A visão "Produtos" da aba Notas de entrada (09/12/2026, E4 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): a fila dos produtos que as notas trazem, por fornecedor, do que vale mais para o que vale
// menos. Cada produto é ligado a um item do nosso cadastro com o fator de conversão (1 cento = 100 unidades), ou marcado "não é item nosso". O sistema SUGERE (regras em FiscalProduto.ts) e a
// PESSOA liga: nada é ligado sozinho na primeira vez; nas notas seguintes a ligação vale sozinha. Nada aqui mexe no cadastro de itens, no estoque, no custo nem cria conta a pagar.
// Visual novo (etapa 21, 26/12/2026): Lista por fornecedor, com o produto ao lado, ou Tabela.
import React, { useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload, mdiLinkVariant, mdiLinkVariantOff, mdiCloseCircleOutline } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, SelectBusca, type Familia, type OpcaoBusca, type Tom } from './Interface';
import { AcoesVn, BarraVn, BuscaVn, DadosVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { TomVn } from './VisualNovoRegras';
import { AbaFis, JanelaFis, SobreFis, type MolduraFis } from './FiscalPecasVn';
import { baixarPlanilha } from './ExportarPlanilha';
import { lerValorDigitado } from './LerValor';
import { dinheiro } from './FiscalEntradaComum';
import { formatarDocumento } from './ComprasFornecedores';
import { podeLigarProdutoDaNota } from './utils/permissoes';
import {
  agruparPorFornecedor, chaveDoProduto, conflito, ehFixador, fatorSugerido, filtrarLinhas, fraseDoFator, indiceDoCadastro, itensDoPedidoDaNota, medidas, montarLinhas, resumoDosProdutos, sugerir,
  FILTRO_DE_PARTIDA, ROTULO_DA_SITUACAO_DO_PRODUTO, type Filtro, type Indice, type ItemDoCadastro, type Linha, type Situacao, type Sugestao,
} from './FiscalProduto';
import { lerCadastroParaLigar, lerProdutosDasNotas, responderProduto, type ProdutosLidos, type Resposta } from './FiscalProdutoDados';
import type { UsuarioLogado } from './UsuarioLogado';

const LIMITE_NA_TELA = 150;
const FAMILIA: Record<Situacao, Familia> = { a_ligar: 'atencao', conferir: 'erro', ligado: 'ok', nao_e_item: 'neutro' };
const TOM: Record<Situacao, TomVn> = { a_ligar: 'atencao', conferir: 'ruim', ligado: 'bom', nao_e_item: 'neutro' };
const quantidade = (v: number | null | undefined) => (v == null ? '—' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 }));
const notasDe = (l: Linha) => `${l.numeros.slice(0, 4).join(', ')}${l.notas > 4 ? ` e mais ${l.notas - 4}` : ''}`;

// ═══ A janela de ligar ════════════════════════════════════════════════════════════════════════
function OpcaoDeItem({ item, marcada, motivos, alerta, onEscolher }: { item: ItemDoCadastro; marcada: boolean; motivos: string[]; alerta: string | null; onEscolher: () => void }) {
  return (
    <li>
      <button type="button" className="acn-fent-sug" aria-pressed={marcada} onClick={onEscolher}>
        <span className="acn-fent-sug-nome">{item.codigo} — {item.nome}</span>
        <span className="acn-fent-sug-info">
          <span>{item.unidade || 'sem unidade'}{item.ncm ? ` · NCM ${item.ncm}` : ''}</span>
          {motivos.map(m => <Selo key={m} familia="info" ponto={false}>{m}</Selo>)}
          {alerta && <span className="acn-fcad-achado-b">Atenção: {alerta}.</span>}
        </span>
      </button>
    </li>
  );
}

function LigarProdutoModal({ linha, indice, cadastro, dados, usuario, onClose, onFeito, onReler }: {
  linha: Linha; indice: Indice; cadastro: ItemDoCadastro[]; dados: ProdutosLidos; usuario: UsuarioLogado; onClose: () => void; onFeito: (texto: string, tom: Tom) => void; onReler: () => void;
}) {
  const sugestoes = useMemo<Sugestao[]>(() => sugerir(linha, indice, dados.compras, dados.ligacoes), [linha, indice, dados]);
  const doPedido = useMemo(() => {
    const ja = new Set(sugestoes.map(s => s.item.id));
    const medida = medidas(linha.descricao, ehFixador(linha.ncm, linha.descricao));
    const vistos = new Set<string>();
    return itensDoPedidoDaNota(linha, dados.compras).flatMap(c => {
      const b = indice.porId.get(c.item_id);
      if (!b || ja.has(c.item_id) || vistos.has(c.item_id)) return [];
      vistos.add(c.item_id);
      return [{ item: b.item, pedido: c.pedido, alerta: conflito(medida, b.med) }];
    });
  }, [linha, indice, dados, sugestoes]);
  const atual = linha.ligacao?.situacao === 'ligado' ? linha.ligacao : null;
  const [itemId, setItemId] = useState<string>(() => (atual?.item_id && indice.porId.has(atual.item_id) ? atual.item_id : sugestoes[0]?.certa ? sugestoes[0].item.id : ''));
  const [digitado, setDigitado] = useState<string | null>(null);   // null = a pessoa ainda não mexeu: vale o que o sistema sabe
  const [erro, setErro] = useState('');
  const [reler, setReler] = useState(false);
  const [gravando, setGravando] = useState(false);

  const item = itemId ? indice.porId.get(itemId)?.item || null : null;
  const sugerido = item ? fatorSugerido(linha.unidade, item.unidade, linha.descricao) : null;
  const deAntes = atual && item && atual.item_id === item.id ? atual.fator : null;
  const partida = deAntes ?? sugerido?.fator ?? null;
  const texto = digitado ?? (partida == null ? '' : String(partida).replace('.', ','));
  const lido = lerValorDigitado(texto);
  const fator = lido.valor !== undefined && lido.valor > 0 ? lido.valor : null;
  const alerta = item ? conflito(medidas(linha.descricao, ehFixador(linha.ncm, linha.descricao)), indice.porId.get(item.id)!.med) : null;
  const opcoes = useMemo<OpcaoBusca[]>(() => cadastro.map(i => ({ valor: i.id, rotulo: `${i.codigo} — ${i.nome}`, detalhe: `${i.unidade || ''}${i.ncm ? ` · NCM ${i.ncm}` : ''}`, busca: [i.codigo, i.nome] })), [cadastro]);
  const escolher = (id: string) => { setItemId(id); setDigitado(null); setErro(''); };

  const responder = async (resposta: Resposta) => {
    if (gravando) return;
    setErro(''); setReler(false); setGravando(true);
    const r = await responderProduto(linha, resposta, linha.ligacao?.ligado_em || dados.ligacoes.find(l => chaveDoProduto(l) === chaveDoProduto(linha))?.ligado_em || '', usuario);
    setGravando(false);
    if (!r.ok) { setErro(r.erro); setReler(r.reler); return; }
    onFeito(resposta.situacao === 'ligado' ? `"${linha.descricao}" ligado ao item ${resposta.item.codigo} (${fraseDoFator(linha.unidade, resposta.fator, resposta.item.unidade)}).` : `"${linha.descricao}" marcado como não sendo item nosso.`, 'ok');
  };

  return (
    <JanelaFis titulo={`Ligar o produto ao nosso item`} onClose={onClose}
      rodape={<>
        <Botao variante="primario" icone={mdiLinkVariant} disabled={!item || !fator || gravando} onClick={() => item && fator && responder({ situacao: 'ligado', item, fator })}>{gravando ? 'Gravando…' : 'Ligar'}</Botao>
        <Botao icone={mdiCloseCircleOutline} disabled={gravando} onClick={() => responder({ situacao: 'nao_e_item' })}>Não é item nosso</Botao>
        <Botao onClick={onClose}>Cancelar</Botao>
      </>}>
      <dl className="acn-fcad-dados">
        <div><dt>Na nota</dt><dd><strong>{linha.descricao || '—'}</strong></dd></div>
        <div><dt>Fornecedor</dt><dd>{linha.fornecedor || '—'} ({formatarDocumento(linha.cnpj)})</dd></div>
        <div><dt>Código dele · NCM</dt><dd>{linha.codigo} · {linha.ncm || '—'}</dd></div>
        <div><dt>Quantidade</dt><dd>{quantidade(linha.quantidade)} {linha.unidade} · nota(s) {notasDe(linha)}</dd></div>
      </dl>
      {erro && <Faixa tom="erro" acao={reler ? <Botao pequeno onClick={onReler}>Fechar e ler de novo</Botao> : undefined}>{erro}</Faixa>}
      {linha.situacao === 'conferir' && <Faixa tom="erro">Este produto já estava ligado, mas {linha.motivo}. Confira e clique em "Ligar" de novo.</Faixa>}

      <h3 className="acn-fcad-secao-tit">{sugestoes.length ? 'Sugestões' : 'Sem sugestão'}</h3>
      {!sugestoes.length && <p className="acn-fcad-dica">Nada no cadastro se parece o bastante (medida, cor, lado ou material diferente fica de fora). Procure abaixo.</p>}
      <ul className="acn-fent-sugs">{sugestoes.map(s => <OpcaoDeItem key={s.item.id} item={s.item} marcada={itemId === s.item.id} motivos={s.motivos} alerta={null} onEscolher={() => escolher(s.item.id)} />)}</ul>

      {doPedido.length > 0 && <>
        <h3 className="acn-fcad-secao-tit">No pedido de compra desta nota</h3>
        <ul className="acn-fent-sugs">{doPedido.map(d => <OpcaoDeItem key={d.item.id} item={d.item} marcada={itemId === d.item.id} motivos={[d.pedido]} alerta={d.alerta} onEscolher={() => escolher(d.item.id)} />)}</ul>
      </>}

      <h3 className="acn-fcad-secao-tit">Outro item do cadastro</h3>
      <SelectBusca opcoes={opcoes} valor={itemId || null} placeholder="Procurar pelo código ou pelo nome…" vazio="— escolher —" onChange={v => { if (v) escolher(v); }} />

      {item && (
        <div className="acn-fent-novo">
          <div><span className="acn-fcad-dica">Item escolhido</span><div><strong>{item.codigo} — {item.nome}</strong> ({item.unidade || 'sem unidade'})</div></div>
          {alerta && <Faixa tom="erro">Atenção: {alerta}. Confira se é mesmo este item.</Faixa>}
          <label className="acn-fpro-fator">1 {linha.unidade || 'unidade'} da nota = quantas {item.unidade || 'unidades'} do nosso item?
            <input className="acn-input" inputMode="decimal" value={texto} onChange={e => setDigitado(e.target.value)} aria-label="Fator de conversão" />
          </label>
          {texto && !fator && <Faixa tom="erro">Escreva um número maior que zero (use vírgula para decimais).</Faixa>}
          {digitado === null && sugerido?.origem === 'descricao' && <p className="acn-fcad-dica">O número veio da descrição do fornecedor: confira.</p>}
          {sugerido?.origem === 'duvida' && <p className="acn-fcad-dica">A descrição fala em {sugerido.pacote} peças: diga se 1 {linha.unidade} da nota é uma peça (1) ou o pacote inteiro ({sugerido.pacote}).</p>}
          {digitado === null && !texto && sugerido?.origem !== 'duvida' && <p className="acn-fcad-dica">O sistema não sabe converter {linha.unidade || 'a unidade da nota'} em {item.unidade || 'a nossa'}: diga quanto vem em cada uma.</p>}
          {fator && linha.ultima_quantidade != null && <p className="acn-fent-confirma"><span>Na última nota: {quantidade(linha.ultima_quantidade)} {linha.unidade} = <strong>{quantidade(linha.ultima_quantidade * fator)} {item.unidade || 'unidades'}</strong>.</span></p>}
        </div>
      )}
    </JanelaFis>
  );
}

// ═══ A visão ═════════════════════════════════════════════════════════════════════════════════
export function ProdutosDasNotas({ moldura, currentUser, verValores }: { moldura: MolduraFis; currentUser: UsuarioLogado; verValores: boolean }) {
  const podeLigar = podeLigarProdutoDaNota(currentUser);
  const [dados, setDados] = useState<ProdutosLidos | null>(null);
  const [cadastro, setCadastro] = useState<{ itens: ItemDoCadastro[]; erro: string } | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>(FILTRO_DE_PARTIDA);
  const [aberta, setAberta] = useState<Linha | null>(null);
  const [resultado, setResultado] = useState<{ tom: Tom; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState('');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const set = (p: Partial<Filtro>) => setFiltro(f => ({ ...f, ...p }));

  const carregar = async () => {
    setCarregando(true);
    const [d, c] = await Promise.all([lerProdutosDasNotas(), cadastro && !cadastro.erro ? Promise.resolve(cadastro) : lerCadastroParaLigar()]);
    setDados(d); setCadastro(c); setCarregando(false);
  };
  useEffect(() => { carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const linhas = useMemo(() => (dados ? montarLinhas(dados.produtos, dados.ligacoes) : []), [dados]);
  const indice = useMemo(() => (cadastro?.itens.length ? indiceDoCadastro(cadastro.itens) : null), [cadastro]);
  const filtradas = useMemo(() => filtrarLinhas(linhas, filtro), [linhas, filtro]);
  const grupos = useMemo(() => {
    let sobra = LIMITE_NA_TELA;
    return agruparPorFornecedor(filtradas).flatMap(g => { if (sobra <= 0) return []; const ls = g.linhas.slice(0, sobra); sobra -= ls.length; return [{ ...g, mostradas: ls }]; });
  }, [filtradas]);
  const sugestaoDe = useMemo(() => {
    const m = new Map<string, Sugestao>();
    if (!indice || !dados) return m;
    for (const g of grupos) for (const l of g.mostradas) if (l.situacao === 'a_ligar') { const s = sugerir(l, indice, dados.compras, dados.ligacoes, 1)[0]; if (s) m.set(chaveDoProduto(l), s); }
    return m;
  }, [grupos, indice, dados]);
  const resumo = useMemo(() => resumoDosProdutos(linhas, filtro.grupo, verValores), [linhas, filtro.grupo, verValores]);
  const semLeitura = !dados || !!dados.erro;
  const colunas = verValores ? 6 : 5;

  const marcar = async (l: Linha, resposta: Resposta) => {
    const chave = chaveDoProduto(l);
    if (ocupado) return;
    setOcupado(chave); setResultado(null);
    const r = await responderProduto(l, resposta, dados?.ligacoes.find(x => chaveDoProduto(x) === chave)?.ligado_em || '', currentUser);
    setOcupado('');
    setResultado(r.ok ? { tom: 'ok', texto: resposta.situacao === 'nao_e_item' ? `"${l.descricao}" marcado como não sendo item nosso.` : `"${l.descricao}" voltou para a fila.` } : { tom: 'erro', texto: `Não foi possível gravar: ${r.erro}` });
    if (r.ok || r.reler) await carregar();
  };

  const exportar = async () => {
    await baixarPlanilha('Produtos_das_notas', [{
      nome: 'Produtos', colunas: [{ rotulo: 'Fornecedor', largura: 32 }, { rotulo: 'CNPJ', largura: 18 }, { rotulo: 'Código do fornecedor', largura: 18 }, { rotulo: 'Descrição na nota', largura: 50 }, { rotulo: 'NCM' }, { rotulo: 'Un. na nota' },
        { rotulo: 'Quantidade' }, ...(verValores ? [{ rotulo: 'Valor', formato: 'moeda' as const }] : []), { rotulo: 'Situação', largura: 18 }, { rotulo: 'Nosso código' }, { rotulo: 'Nosso item', largura: 50 }, { rotulo: 'Fator', largura: 22 }],
      linhas: filtradas.map(l => [l.fornecedor || '', formatarDocumento(l.cnpj), l.codigo, l.descricao || '', l.ncm || '', l.unidade, l.quantidade ?? '', ...(verValores ? [l.valor ?? ''] : []), ROTULO_DA_SITUACAO_DO_PRODUTO[l.situacao],
        l.ligacao?.item_codigo || '', l.ligacao?.item_nome || '', l.ligacao?.situacao === 'ligado' ? fraseDoFator(l.unidade, l.ligacao.fator, l.ligacao.item_unidade) : '']),
    }]);
  };

  const { ver, troca, visoes, embutida } = moldura;
  const naLista = ver === 'lista';
  const mostradas = useMemo(() => grupos.flatMap(g => g.mostradas), [grupos]);
  // o produto ao lado pode ter saído do filtro (acabou de voltar para a fila): a sugestão dele se procura na hora. Na Tabela vale só o mapa: procurar linha a linha a cada tecla pesaria
  const sugestaoDaLinha = (l: Linha) => sugestaoDe.get(chaveDoProduto(l)) ?? (naLista && l.situacao === 'a_ligar' && indice && dados ? sugerir(l, indice, dados.compras, dados.ligacoes, 1)[0] : undefined);
  const nossoItem = (l: Linha) => {
    const sug = sugestaoDaLinha(l);
    return l.ligacao?.situacao === 'ligado' ? (
      <>{l.ligacao.item_codigo || '?'} — {l.ligacao.item_nome || 'item que não existe mais'}<div className="acn-fraco">{fraseDoFator(l.unidade, l.ligacao.fator, l.ligacao.item_unidade)}{l.ligacao.quem ? ` · ${l.ligacao.quem}` : ''}</div>
        {l.motivo && <div className="acn-fcad-achado-b">{l.motivo}</div>}</>
    ) : l.situacao === 'nao_e_item' ? <span className="acn-fraco">{l.ligacao?.quem ? `marcado por ${l.ligacao.quem}` : '—'}</span>
      : sug ? <><span className="acn-fraco">Sugestão:</span> {sug.item.codigo} — {sug.item.nome}<div className="acn-fraco">{sug.motivos.join(' · ')}</div></>
        : <span className="acn-fraco">{indice ? 'sem sugestão' : '—'}</span>;
  };
  const acoesDe = (l: Linha, pequeno: boolean) => (<>
    {podeLigar && indice && <Botao pequeno={pequeno} variante={pequeno ? 'secundario' : 'primario'} icone={mdiLinkVariant} disabled={!!ocupado} onClick={() => { setResultado(null); setAberta(l); }}>{l.situacao === 'a_ligar' ? 'Ligar…' : l.situacao === 'conferir' ? 'Conferir…' : 'Mudar…'}</Botao>}
    {podeLigar && l.situacao === 'a_ligar' && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} disabled={!!ocupado} onClick={() => marcar(l, { situacao: 'nao_e_item' })}>Não é nosso</Botao>}
    {podeLigar && l.situacao !== 'a_ligar' && <Botao pequeno={pequeno} variante={pequeno ? 'discreto' : 'secundario'} icone={mdiLinkVariantOff} disabled={!!ocupado} onClick={() => marcar(l, { situacao: 'desligado' })}>Desfazer</Botao>}
  </>);
  const vazia = carregando ? 'Lendo os produtos…' : semLeitura ? 'Os produtos não foram lidos.' : !linhas.length ? 'Nenhum produto ainda: eles aparecem depois de guardar os XMLs das notas.' : filtro.situacao === 'a_ligar' && !filtro.busca ? 'Nada a ligar neste grupo.' : 'Nenhum produto com esse filtro.';
  const ajuda = <p className="acn-ajuda">Cada produto que as notas trazem, ligado a um <strong>item do nosso cadastro</strong>, com quantas unidades nossas vêm em cada unidade do fornecedor. {podeLigar
    ? <>O sistema <strong>só sugere</strong>: a primeira ligação é sua, e nas notas seguintes ela vale sozinha. Isto ainda não mexe em estoque, custo nem conta a pagar.</>
    : <>Você pode consultar. Quem liga é o Fiscal, o Financeiro ou o Compras.</>}</p>;
  const numeros = <DadosVn dados={[
    { rotulo: 'A ligar', tom: !semLeitura && resumo.aLigar ? 'atencao' : undefined, valor: <>{semLeitura ? '—' : resumo.aLigar}<small>{semLeitura ? 'sem leitura' : `de ${resumo.total} produto(s)`}</small></> },
    { rotulo: 'Conferir de novo', tom: !semLeitura && resumo.conferir ? 'ruim' : undefined, valor: <>{semLeitura ? '—' : resumo.conferir}<small>item desativado ou descrição que mudou</small></> },
    { rotulo: 'Ligados', valor: <>{semLeitura ? '—' : resumo.ligados}<small>{semLeitura ? 'sem leitura' : `${resumo.naoEItem} marcado(s) como "não é item nosso"`}</small></> },
    ...(verValores ? [{ rotulo: 'Valor já resolvido', valor: <>{semLeitura || !resumo.valorTotal ? '—' : `${Math.floor((resumo.valorResolvido || 0) / resumo.valorTotal * 100)}%`}<small>{semLeitura || resumo.valorTotal == null ? 'valores não lidos' : `${dinheiro(resumo.valorResolvido)} de ${dinheiro(resumo.valorTotal)}`}</small></> }] : []),
  ]} />;
  const limite = filtradas.length > LIMITE_NA_TELA && <Faixa tom="atencao">Mostrando os {LIMITE_NA_TELA} primeiros de {filtradas.length} produtos (os de maior valor). Use a busca; a planilha leva todos.</Faixa>;

  return (
    <AbaFis className="acn-fis-entrada" visoes={visoes} embutida={embutida} rola={!naLista} aberta={!!escolhido}
      barra={(
        <BarraVn direita={<>
          <Botao pequeno icone={mdiRefresh} onClick={carregar} disabled={carregando}>Atualizar</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={carregando || !filtradas.length}>Baixar planilha</Botao>
          {!embutida && troca}
        </>}>
          <BuscaVn valor={filtro.busca} onChange={v => set({ busca: v })} aria-label="Buscar produto" dica="Produto, fornecedor, código, nota…" />
          <select className="acn-input acn-select-mini" value={filtro.grupo} onChange={e => set({ grupo: e.target.value as Filtro['grupo'] })} aria-label="Grupo dos produtos">
            <option value="material">Material (indústria e revenda)</option><option value="outros">Uso, consumo e ativo</option><option value="todos">Todos</option>
          </select>
          <Chips rotulo="Situação do produto" ativo={filtro.situacao} onChange={v => set({ situacao: v as Filtro['situacao'] })} itens={[
            { id: 'a_ligar', rotulo: 'A ligar' }, { id: 'conferir', rotulo: 'Conferir' }, { id: 'ligado', rotulo: 'Ligados' }, { id: 'nao_e_item', rotulo: 'Não é item nosso' }, { id: 'todos', rotulo: 'Todos' },
          ]} />
          {naLista && !semLeitura && <p className="acn-fis-resumo">{resumo.aLigar} a ligar de {resumo.total} · {resumo.conferir} para conferir de novo · {resumo.ligados} ligados</p>}
        </BarraVn>
      )}
      faixas={<>
        {moldura.avisos}
        {dados?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler os produtos das notas ({dados.erro}).</Faixa>}
        {cadastro?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={carregar}>Tentar de novo</Botao>}>Não foi possível ler o cadastro de itens ({cadastro.erro}). Sem ele não há sugestão nem como ligar.</Faixa>}
        {resultado && <Faixa tom={resultado.tom}>{resultado.texto}</Faixa>}
        {!semLeitura && resumo.semTipo > 0 && <Faixa tom="atencao">{resumo.semTipo} produto(s) vêm de notas ainda sem tipo: classifique essas notas na visão "Notas" para eles entrarem na fila.</Faixa>}
      </>}>
      {naLista ? (
        <ListaDetalhe<Linha> itens={mostradas} chave={chaveDoProduto} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista de produtos"
          grupos={grupos.map(g => ({ id: g.cnpj, rotulo: `${g.nome}${verValores && g.valor ? ` · ${dinheiro(g.valor)}` : ''}${g.mostradas.length < g.linhas.length ? ` · ${g.linhas.length} produtos, nem todos na lista` : ''}` }))} avisoFora={semLeitura ? null : undefined} grupoDe={l => l.cnpj}
          linha={l => <ItemVn codigo={<>cód. {l.codigo}</>} selo={<SeloVn tom={TOM[l.situacao]}>{ROTULO_DA_SITUACAO_DO_PRODUTO[l.situacao]}</SeloVn>} titulo={l.descricao || '—'}
            sub={[`${quantidade(l.quantidade)} ${l.unidade}`, verValores ? dinheiro(l.valor) : '', `${l.notas} nota(s)`, l.ligacao?.situacao === 'ligado' ? `item ${l.ligacao.item_codigo || '?'}` : sugestaoDe.has(chaveDoProduto(l)) ? 'tem sugestão' : ''].filter(Boolean).join(' · ')} />}
          detalhe={visto => { const l = linhas.find(x => chaveDoProduto(x) === chaveDoProduto(visto)) ?? visto; return (<>
            <TituloVn selos={<SeloVn tom={TOM[l.situacao]}>{ROTULO_DA_SITUACAO_DO_PRODUTO[l.situacao]}</SeloVn>} sub={`${l.fornecedor || '—'} · ${formatarDocumento(l.cnpj)}`}>{l.descricao || '—'}</TituloVn>
            <DadosVn dados={[
              { rotulo: 'Quantidade', valor: <>{quantidade(l.quantidade)} {l.unidade}<small>em {l.notas} nota(s)</small></> },
              ...(verValores ? [{ rotulo: 'Valor', valor: dinheiro(l.valor) }] : []),
              { rotulo: 'Código do fornecedor', valor: l.codigo },
              { rotulo: 'NCM', valor: <>{l.ncm || '—'}{l.grupo === 'outros' && <small>uso, consumo ou ativo</small>}</> },
              { rotulo: 'Notas', valor: notasDe(l) },
            ]} />
            <ParteVn titulo="Nosso item"><div className="acn-pcp-caixa">{nossoItem(l)}</div></ParteVn>
            <AcoesVn>{acoesDe(l, false)}</AcoesVn>
          </>); }}
          aviso={!mostradas.length ? <div className="acn-empty">{vazia}</div> : limite}
          semEscolha={<div className="acn-pcp-inicio">{ajuda}{numeros}</div>}
          ferramentas={<SobreFis>{ajuda}{numeros}</SobreFis>} />
      ) : (<>
        {ajuda}{numeros}{limite}
        <div className="acn-rolagem">
          <table className="acn-tabela acn-densa acn-fpro-tabela">
            <thead><tr><th>Produto na nota</th><th>Quantidade</th>{verValores && <th>Valor</th>}<th>Nosso item</th><th>Situação</th><th>Ações</th></tr></thead>
            <tbody>
              {grupos.map(g => (
                <React.Fragment key={g.cnpj}>
                  <tr className="acn-fpro-forn"><td colSpan={colunas}><strong>{g.nome}</strong> <span className="acn-fraco">{formatarDocumento(g.cnpj)} · {g.linhas.length} produto(s){verValores && g.valor ? ` · ${dinheiro(g.valor)}` : ''}</span></td></tr>
                  {g.mostradas.map(l => (
                    <tr key={chaveDoProduto(l)}>
                      <td className="acn-fpro-desc">{l.descricao || '—'}<div className="acn-fraco">cód. {l.codigo} · NCM {l.ncm || '—'}{l.grupo === 'outros' ? ' · uso, consumo ou ativo' : ''}</div></td>
                      <td className="acn-fcad-num">{quantidade(l.quantidade)} {l.unidade}<div className="acn-fraco">{l.notas} nota(s)</div></td>
                      {verValores && <td className="acn-fcad-num">{dinheiro(l.valor)}</td>}
                      <td className="acn-fpro-desc">{nossoItem(l)}</td>
                      <td><Selo familia={FAMILIA[l.situacao]} ponto={false}>{ROTULO_DA_SITUACAO_DO_PRODUTO[l.situacao]}</Selo></td>
                      <td><div className="acn-fcad-acoes">{acoesDe(l, true)}</div></td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              {!grupos.length && <tr><td colSpan={colunas} className="acn-centro acn-fraco">{vazia}</td></tr>}
            </tbody>
          </table>
        </div>
      </>)}

      {aberta && indice && dados && cadastro && <LigarProdutoModal key={chaveDoProduto(aberta)} linha={aberta} indice={indice} cadastro={cadastro.itens} dados={dados} usuario={currentUser} onClose={() => setAberta(null)}
        onFeito={(texto, tom) => { setAberta(null); setResultado({ tom, texto }); void carregar(); }} onReler={() => { setAberta(null); void carregar(); }} />}
    </AbaFis>
  );
}
