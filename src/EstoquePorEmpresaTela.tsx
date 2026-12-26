// Fiscal › Estoque por empresa (25/12/2026): quando uma empresa usou o material que a outra comprou, e o que cada uma comprou e usou. Só lê.
// Visual novo (etapa 21, 26/12/2026): Lista com o detalhe ao lado, ou Tabela; as duas listas viraram duas visões.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { bancoAlmoxarifado as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { baixarPlanilha } from './ExportarPlanilha';
import { Botao, Faixa, Selo } from './Interface';
import { BarraVn, BuscaVn, DadosVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis, VisoesFis } from './FiscalPecasVn';
import { contaDoEstoquePorEmpresa, resumoDosEmprestimos, type ContaDoItem, type Emprestimo, type Movimento } from './EstoquePorEmpresa';

const qtd = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const dataBR = (d: string) => d.split('-').reverse().join('/');
const LIMITE = 300;
type Uso = Emprestimo & { id: string };

/** O que cada empresa comprou e usou de um item. */
const ContaDoItemVn = ({ i }: { i: ContaDoItem }) => <DadosVn dados={[
  { rotulo: 'ACN comprou', valor: qtd(i.comprou.ACN) }, { rotulo: 'DETECH comprou', valor: qtd(i.comprou.DETECH) },
  { rotulo: 'ACN usou', valor: qtd(i.usou.ACN) }, { rotulo: 'DETECH usou', valor: qtd(i.usou.DETECH) }, { rotulo: 'Sem dono', valor: qtd(i.sem_dono) },
]} />;

export default function EstoquePorEmpresaTela() {
  const [movs, setMovs] = useState<Movimento[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [visao, setVisao] = useState('usos');
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ver, troca] = useListaOuTabela('fiscal', 'estoque_empresa');
  const ler = useCallback(async () => {
    setErro(''); setMovs(null);
    try {
      setMovs(await lerPaginado<Movimento>(() => supabase.from('estoque_movimentos')
        .select('id,item_id,item_codigo,item_nome,tipo,motivo,quantidade,saldo_anterior,saldo_depois,empresa,vinculo_id,vinculo_descricao,criado_em').order('criado_em').order('id')));
    } catch (e: unknown) { setErro(explicarErroDoBanco(e as Error)); }
  }, []);
  useEffect(() => { void ler(); }, [ler]);
  const r = useMemo(() => (movs ? contaDoEstoquePorEmpresa(movs) : null), [movs]);
  const resumo = useMemo(() => (r ? resumoDosEmprestimos(r.emprestimos) : null), [r]);
  const usos = useMemo((): Uso[] => {
    const vezes = new Map<string, number>();   // o mesmo item pode ser usado mais de uma vez no dia, na mesma OP
    return (r?.emprestimos ?? []).map(e => { const base = `${e.item_id}|${e.dia}|${e.op ?? ''}|${e.usou}`, n = vezes.get(base) ?? 0; vezes.set(base, n + 1); return { ...e, id: `${base}|${n}` }; });
  }, [r]);
  const q = busca.trim().toLowerCase();
  const emprestimos = useMemo(() => usos.filter(e => !q || `${e.nome} ${e.codigo} ${e.op ?? ''}`.toLowerCase().includes(q)), [usos, q]);
  const itens = useMemo(() => (r ? r.itens.filter(i => !q || `${i.nome} ${i.codigo}`.toLowerCase().includes(q)) : []), [r, q]);
  const semEmpresa = useMemo(() => (movs ? movs.filter(m => !m.empresa && m.tipo !== 'contagem').length : 0), [movs]);

  const exportar = async () => {
    await baixarPlanilha('Estoque_por_empresa', [
      { nome: 'Usou da outra', colunas: [{ rotulo: 'Dia', largura: 12 }, { rotulo: 'Item', largura: 40 }, { rotulo: 'Código' }, { rotulo: 'Quem usou' }, { rotulo: 'De quem era' }, { rotulo: 'Quantidade' }, { rotulo: 'OP', largura: 24 }],
        linhas: emprestimos.map(e => [dataBR(e.dia), e.nome, e.codigo, e.usou, e.de, e.quantidade, e.op ?? '']) },
      { nome: 'Por item', colunas: [{ rotulo: 'Item', largura: 40 }, { rotulo: 'Código' }, { rotulo: 'ACN comprou' }, { rotulo: 'DETECH comprou' }, { rotulo: 'ACN usou' }, { rotulo: 'DETECH usou' }, { rotulo: 'Sem dono' }],
        linhas: itens.map(i => [i.nome, i.codigo, i.comprou.ACN, i.comprou.DETECH, i.usou.ACN, i.usou.DETECH, i.sem_dono]) },
    ]);
  };

  const naLista = ver === 'lista', dosUsos = visao === 'usos';
  const total = dosUsos ? emprestimos.length : itens.length;
  const vazio = !movs ? (erro ? 'Sem leitura.' : 'Lendo os movimentos…') : dosUsos ? (q ? 'Nada com essa busca.' : 'Nenhuma empresa usou o material da outra.') : q ? 'Nada com essa busca.' : 'Nenhum item com compra ou uso de empresa.';
  const ajuda = (
    <p className="acn-ajuda">
      A prateleira é uma só. Aqui só se vê <strong>quando uma empresa usou o material que a outra comprou</strong> (a contabilidade decide a nota entre as duas). O dono é o da entrada: o que foi
      contado, fabricado ou entrou sem empresa não tem dono e é usado antes do da outra. Nada muda no estoque.
    </p>
  );
  const direcoes = resumo && (Object.entries(resumo.porDirecao).map(([k, v]) => `${k.replace('←', ' usou da ')}: ${v}`).join(' · ') || 'nenhum até agora');
  const numeros = r && resumo && <DadosVn dados={[
    { rotulo: 'Usos do material da outra', valor: <>{resumo.emprestimos}<small>{direcoes}</small></> },
    { rotulo: 'Itens com dono', valor: <>{r.itens.length}<small>têm compra ou uso com empresa</small></> },
    { rotulo: 'Movimentos sem empresa', valor: <>{semEmpresa}<small>de antes da regra: não têm dono</small></> },
  ]} />;
  const limite = total > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {total}; a planilha leva todos.</Faixa>;
  const trocarVisao = (v: string) => { setVisao(v); setEscolhido(null); };

  return (
    <AbaFis rola={!naLista} aberta={!!escolhido}
      visoes={<VisoesFis rotulo="O que mostrar" ativo={visao} onChange={trocarVisao} itens={[
        { id: 'usos', rotulo: 'Usou da outra', contagem: r ? emprestimos.length : null, titulo: 'Quando uma empresa usou o material que a outra comprou' },
        { id: 'itens', rotulo: 'O que cada uma comprou e usou', contagem: r ? itens.length : null },
      ]} />}
      barra={<BarraVn direita={<>
        <Botao pequeno icone={mdiRefresh} onClick={ler} disabled={!movs && !erro}>Atualizar</Botao>
        <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!emprestimos.length && !itens.length}>Baixar planilha</Botao>
        {troca}
      </>}>
        <BuscaVn valor={busca} onChange={setBusca} dica="Item, código ou OP" aria-label="Buscar item ou OP" />
        {naLista && resumo && <p className="acn-fis-resumo">{resumo.emprestimos} usos do material da outra · {direcoes} · {semEmpresa} movimentos sem empresa</p>}
      </BarraVn>}
      faixas={erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os movimentos do estoque ({erro}).</Faixa>}>
      {naLista ? (dosUsos ? (
        <ListaDetalhe<Uso> itens={emprestimos.slice(0, LIMITE)} chave={e => e.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista"
          linha={e => <ItemVn codigo={e.codigo || 'sem código'} selo={<SeloVn tom="ruim">{e.usou} usou da {e.de}</SeloVn>} titulo={e.nome} sub={[dataBR(e.dia), qtd(e.quantidade), e.op].filter(Boolean).join(' · ')} />}
          detalhe={e => { const conta = r?.itens.find(i => i.item_id === e.item_id); return (<>
            <TituloVn selos={<SeloVn tom="ruim">{e.usou} usou da {e.de}</SeloVn>} sub={e.codigo ? `código ${e.codigo}` : 'sem código'}>{e.nome}</TituloVn>
            <DadosVn dados={[{ rotulo: 'Dia', valor: dataBR(e.dia) }, { rotulo: 'Quantidade', valor: qtd(e.quantidade) }, { rotulo: 'Quem usou', valor: e.usou }, { rotulo: 'De quem era', valor: e.de }, { rotulo: 'OP', valor: e.op ?? '—' }]} />
            {conta && <ParteVn titulo="Este item, no total"><ContaDoItemVn i={conta} /></ParteVn>}
          </>); }}
          aviso={!emprestimos.length ? <div className="acn-empty">{vazio}</div> : limite}
          semEscolha={<div className="acn-pcp-inicio"><p>Escolha um uso da lista para ver o item.</p>{numeros}{ajuda}</div>}
          ferramentas={<SobreFis>{numeros}{ajuda}</SobreFis>} />
      ) : (
        <ListaDetalhe<ContaDoItem> itens={itens.slice(0, LIMITE)} chave={i => i.item_id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista"
          linha={i => <ItemVn codigo={i.codigo || 'sem código'} titulo={i.nome} sub={`ACN: comprou ${qtd(i.comprou.ACN)}, usou ${qtd(i.usou.ACN)} · DETECH: comprou ${qtd(i.comprou.DETECH)}, usou ${qtd(i.usou.DETECH)}`} />}
          detalhe={i => { const dele = usos.filter(e => e.item_id === i.item_id); return (<>
            <TituloVn sub={i.codigo ? `código ${i.codigo}` : 'sem código'}>{i.nome}</TituloVn>
            <ContaDoItemVn i={i} />
            <ParteVn titulo="Usos do material da outra">
              <div className="acn-pcp-caixa">{dele.length ? dele.map(e => <LinhaVn key={e.id} nome={<>{dataBR(e.dia)}{e.op ? ` · ${e.op}` : ''}</>}>{e.usou} usou {qtd(e.quantidade)} da {e.de}</LinhaVn>) : <p className="acn-pcp-vazio">Nenhum até agora.</p>}</div>
            </ParteVn>
          </>); }}
          aviso={!itens.length ? <div className="acn-empty">{vazio}</div> : limite}
          semEscolha={<div className="acn-pcp-inicio"><p>Escolha um item da lista para ver as contas dele.</p>{numeros}{ajuda}</div>}
          ferramentas={<SobreFis>{numeros}{ajuda}</SobreFis>} />
      )) : (<>
        {ajuda}
        {numeros}
        {limite}
        <div className="acn-rolagem">
          {dosUsos ? (
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Dia</th><th>Item</th><th>Quem usou</th><th>De quem era</th><th className="acn-dir">Quantidade</th><th>OP</th></tr></thead>
              <tbody>
                {emprestimos.slice(0, LIMITE).map(e => (
                  <tr key={e.id}>
                    <td className="acn-nowrap">{dataBR(e.dia)}</td>
                    <td>{e.nome}<div className="acn-fraco">{e.codigo}</div></td>
                    <td><Selo familia="erro" ponto={false}>{e.usou}</Selo></td>
                    <td>{e.de}</td>
                    <td className="acn-dir acn-num">{qtd(e.quantidade)}</td>
                    <td>{e.op ?? '—'}</td>
                  </tr>
                ))}
                {!emprestimos.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{vazio}</td></tr>}
              </tbody>
            </table>
          ) : (
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Item</th><th className="acn-dir">ACN comprou</th><th className="acn-dir">DETECH comprou</th><th className="acn-dir">ACN usou</th><th className="acn-dir">DETECH usou</th><th className="acn-dir">Sem dono</th></tr></thead>
              <tbody>
                {itens.slice(0, LIMITE).map(i => (
                  <tr key={i.item_id}>
                    <td>{i.nome}<div className="acn-fraco">{i.codigo}</div></td>
                    <td className="acn-dir acn-num">{qtd(i.comprou.ACN)}</td><td className="acn-dir acn-num">{qtd(i.comprou.DETECH)}</td>
                    <td className="acn-dir acn-num">{qtd(i.usou.ACN)}</td><td className="acn-dir acn-num">{qtd(i.usou.DETECH)}</td>
                    <td className="acn-dir acn-num">{qtd(i.sem_dono)}</td>
                  </tr>
                ))}
                {!itens.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{vazio}</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </>)}
    </AbaFis>
  );
}
