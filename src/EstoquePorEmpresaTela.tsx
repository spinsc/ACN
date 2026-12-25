// Fiscal › Estoque por empresa (25/12/2026): quando uma empresa usou o material que a outra comprou, e o que cada uma comprou e usou. Só lê.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import { bancoAlmoxarifado as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { baixarPlanilha } from './ExportarPlanilha';
import { Botao, Faixa, Selo } from './Interface';
import { contaDoEstoquePorEmpresa, resumoDosEmprestimos, type Movimento } from './EstoquePorEmpresa';

const qtd = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const dataBR = (d: string) => d.split('-').reverse().join('/');
const LIMITE = 300;

export default function EstoquePorEmpresaTela() {
  const [movs, setMovs] = useState<Movimento[] | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [verItens, setVerItens] = useState(false);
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
  const q = busca.trim().toLowerCase();
  const emprestimos = useMemo(() => (r ? r.emprestimos.filter(e => !q || `${e.nome} ${e.codigo} ${e.op ?? ''}`.toLowerCase().includes(q)) : []), [r, q]);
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

  return (
    <div>
      <div className="acn-ajuda">
        A prateleira é uma só. Aqui só se vê <strong>quando uma empresa usou o material que a outra comprou</strong> (a contabilidade decide a nota entre as duas). O dono é o da entrada: o que foi
        contado, fabricado ou entrou sem empresa não tem dono e é usado antes do da outra. Nada muda no estoque.
      </div>
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler os movimentos do estoque ({erro}).</Faixa>}
      {!movs && !erro && <div className="acn-empty">Lendo os movimentos…</div>}
      {r && resumo && (
        <>
          <div className="acn-kpis">
            <div className="acn-kpi"><span className="rot">Usos do material da outra</span><span className="val acn-num">{resumo.emprestimos}</span><span className="sub">{Object.entries(resumo.porDirecao).map(([k, v]) => `${k.replace('←', ' usou da ')}: ${v}`).join(' · ') || 'nenhum até agora'}</span></div>
            <div className="acn-kpi"><span className="rot">Itens com dono</span><span className="val acn-num">{r.itens.length}</span><span className="sub">têm compra ou uso com empresa</span></div>
            <div className="acn-kpi"><span className="rot">Movimentos sem empresa</span><span className="val acn-num">{semEmpresa}</span><span className="sub">de antes da regra: não têm dono</span></div>
          </div>
          <div className="acn-fcad-barra">
            <input className="acn-input" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar item ou OP" placeholder="Item, código ou OP" />
            <Botao pequeno icone={mdiRefresh} onClick={ler}>Atualizar</Botao>
            <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!emprestimos.length && !itens.length}>Baixar planilha</Botao>
          </div>
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa">
              <thead><tr><th>Dia</th><th>Item</th><th>Quem usou</th><th>De quem era</th><th className="acn-dir">Quantidade</th><th>OP</th></tr></thead>
              <tbody>
                {emprestimos.slice(0, LIMITE).map((e, i) => (
                  <tr key={`${e.item_id}-${e.dia}-${i}`}>
                    <td className="acn-nowrap">{dataBR(e.dia)}</td>
                    <td>{e.nome}<div className="acn-fraco">{e.codigo}</div></td>
                    <td><Selo familia="erro" ponto={false}>{e.usou}</Selo></td>
                    <td>{e.de}</td>
                    <td className="acn-dir acn-num">{qtd(e.quantidade)}</td>
                    <td>{e.op ?? '—'}</td>
                  </tr>
                ))}
                {!emprestimos.length && <tr><td colSpan={6} className="acn-centro acn-fraco">{q ? 'Nada com essa busca.' : 'Nenhuma empresa usou o material da outra.'}</td></tr>}
              </tbody>
            </table>
          </div>
          <Botao pequeno variante="discreto" onClick={() => setVerItens(v => !v)} aria-expanded={verItens}>{verItens ? 'Esconder o que cada uma comprou e usou' : `Ver o que cada uma comprou e usou (${itens.length} itens)`}</Botao>
          {verItens && (
            <div className="acn-rolagem">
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
                </tbody>
              </table>
              {itens.length > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {itens.length}; a planilha leva todos.</Faixa>}
            </div>
          )}
          {emprestimos.length > LIMITE && <Faixa tom="atencao">Mostrando os {LIMITE} primeiros de {emprestimos.length}; a planilha leva todos.</Faixa>}
        </>
      )}
    </div>
  );
}
