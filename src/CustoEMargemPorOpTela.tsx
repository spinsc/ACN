// Financeiro › Custo por OP, com duas visões: as compras ligadas (a de sempre) e o custo e a margem das OPs faturadas (25/12/2026). Sem mão de obra: as horas vão ao lado.
// 26/12/2026 (visual novo, etapa 20): cada visão abre em Lista (a OP com o custo aberto ao lado) ou em Tabela, como era.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import CustoPorOpTab, { type MolduraDoCusto } from './CentroCustoRelatorios';
import { Botao, Faixa, Selo } from './Interface';
import { BarraVn, BuscaVn, CartaoVn, DadosVn, LinhaVn, TituloVn } from './VisualNovo';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { useListaOuTabela } from './VisualNovoUso';
import { AbaFis, SobreFis, VisoesFis } from './FiscalPecasVn';
import { baixarPlanilha } from './ExportarPlanilha';
import { useFiltroNoEndereco } from './FiltroNoEndereco';
import { podeVerValores } from './utils/permissoes';
import { montarMargem, somarMargem, type LinhaDeMargem } from './CustoEMargemPorOp';
import { lerCustoEMargem, type MargemLida } from './CustoEMargemPorOpDados';
import type { UsuarioLogado } from './UsuarioLogado';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBR = (d: string | null) => (d ? d.split('-').reverse().join('/') : '—');
const LIMITE = 300;
const PARTES: [keyof Pick<LinhaDeMargem, 'compras' | 'material' | 'terceiros' | 'frete' | 'viagem' | 'contas'>, string][] = [
  ['compras', 'Compras'], ['material', 'Material do kit'], ['terceiros', 'Terceiros'], ['frete', 'Frete'], ['viagem', 'Viagem'], ['contas', 'Contas sem nota'],
];

const pctBR = (v: number | null) => `${String(v).replace('.', ',')}%`;
const horasBR = (h: number | null) => (h == null ? '—' : String(Math.round(h * 10) / 10).replace('.', ','));
const seloDaMargem = (l: LinhaDeMargem) => (l.receita == null || l.receita <= 0 ? <Selo familia="erro" ponto={false}>Sem valor</Selo> : l.semCusto > 0 ? <Selo familia="erro" ponto={false}>{l.semCusto} item(ns) sem custo</Selo> : l.custo === 0 ? <Selo familia="atencao" ponto={false}>Nenhum custo ligado</Selo> : null);

function Margem({ visoes, naLista, troca }: MolduraDoCusto) {
  const agora = new Date();
  const [ano, setAno] = useState(String(agora.getFullYear()));
  const [mes, setMes] = useState('');
  const [busca, setBusca] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);   // a OP ao lado da Lista
  const [lida, setLida] = useState<{ lida?: MargemLida; erro?: string } | null>(null);
  const ler = useCallback(async () => { setLida(null); setLida(await lerCustoEMargem()); }, []);
  useEffect(() => { void ler(); }, [ler]);
  const todas = useMemo(() => (lida?.lida ? montarMargem(lida.lida.ops, lida.lida.custos, ano, mes) : []), [lida, ano, mes]);
  const q = busca.trim().toLowerCase();
  const linhas = useMemo(() => todas.filter(l => !q || `${l.opl} ${l.cliente_nome ?? ''}`.toLowerCase().includes(q)), [todas, q]);
  const s = useMemo(() => somarMargem(linhas), [linhas]);
  const anos = Array.from({ length: 4 }, (_, i) => String(agora.getFullYear() - i));

  const exportar = async () => {
    await baixarPlanilha(`Custo_e_margem_por_OP_${ano || 'todos'}${mes ? '-' + mes.padStart(2, '0') : ''}`, [{
      nome: 'Margem por OP',
      colunas: [{ rotulo: 'OP', largura: 16 }, { rotulo: 'Cliente', largura: 34 }, { rotulo: 'Nota em', largura: 12 }, { rotulo: 'Faturamento', formato: 'moeda' as const },
        ...PARTES.map(([, r]) => ({ rotulo: r, formato: 'moeda' as const })), { rotulo: 'Custo', formato: 'moeda' as const }, { rotulo: 'Margem sem mão de obra', formato: 'moeda' as const },
        { rotulo: 'Margem %' }, { rotulo: 'Horas de produção' }, { rotulo: 'Itens sem custo' }],
      linhas: linhas.map(l => [l.opl, l.cliente_nome ?? '', dataBR(l.dia_nf), l.receita ?? '', ...PARTES.map(([k]) => l[k]), l.custo, l.margem ?? '', l.pct ?? '', l.horas_producao ?? '', l.semCusto]),
    }]);
  };

  useEffect(() => { if (lida?.erro) setAberta(null); }, [lida]);   // sem leitura não há número nenhum na tela
  const numeros = (<>
          <div className="acn-cc-op-kpis">
            <div className="acn-cc-kpi"><span>Faturamento</span><strong>{reais(s.receita)}</strong><em>{s.comReceita} OP(s) com valor</em></div>
            <div className="acn-cc-kpi"><span>Custo</span><strong>{reais(s.custo)}</strong><em>sem mão de obra</em></div>
            <div className="acn-cc-kpi"><span>Margem</span><strong>{reais(s.margem)}</strong><em>{s.pct == null ? '—' : `${String(s.pct).replace('.', ',')}% do faturamento`}</em></div>
            <div className="acn-cc-kpi"><span>Horas de produção</span><strong>{String(s.horas).replace('.', ',')}</strong><em>somadas das OPs</em></div>
          </div>
        <div className="acn-ajuda">
          OPs com nota no período. Custo: compras ligadas à OP, material do kit que saiu do estoque, serviços de terceiros realizados, frete, viagem e contas sem nota da OP.
          <strong> A mão de obra não entra</strong>: as horas de produção vão ao lado. Item sem custo no cadastro é dito, e a margem fica maior do que a real.
        </div>
  </>);
  const vazio = <div className="acn-empty">Nenhuma OP com nota neste período.</div>;
  const naTela = linhas.slice(0, LIMITE);
  const totalDaLista = <div className="acn-cap-total"><span data-total-da-lista="1">{linhas.length} OP(s) com nota · margem <strong className="acn-num">{reais(s.margem)}</strong></span></div>;

  return (
    <AbaFis className="acn-cap-aba acn-cop" rola={!naLista} aberta={!!aberta} visoes={(
      <div className="acn-cap-visoes">
        {visoes}
        <div className="acn-cap-acoes acn-crc-acoes">
          <Botao pequeno icone={mdiRefresh} onClick={ler} title="Ler de novo">Atualizar</Botao>
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!linhas.length}>Exportar para Excel</Botao>
        </div>
      </div>
    )} barra={(
      <BarraVn direita={troca}>
        <BuscaVn valor={busca} onChange={setBusca} aria-label="Buscar OP ou cliente" dica="OP ou cliente" />
          <select className="acn-input" value={ano} onChange={e => setAno(e.target.value)} aria-label="Ano da nota">
            <option value="">Todos os anos</option>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="acn-input" value={mes} onChange={e => setMes(e.target.value)} aria-label="Mês da nota">
            <option value="">Todos os meses</option>
            {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </select>
      </BarraVn>
    )} faixas={<>
        {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Nada foi calculado: {lida.erro}.</Faixa>}
      {lida?.lida && <div className="acn-cap-espera">{(s.incompletas > 0 || s.semReceita > 0) && (
            <Faixa tom="erro">
              {s.incompletas > 0 && <>{s.incompletas} OP(s) com custo incompleto (item sem custo no cadastro ou nenhum custo ligado). </>}
              {s.semReceita > 0 && <>{s.semReceita} OP(s) sem valor: ficam fora das somas.</>}
            </Faixa>
          )}</div>}
      {lida?.lida && linhas.length > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {linhas.length}; a planilha leva todas.</Faixa>}
    </>}>
      {naLista ? (
        <ListaDetalhe<LinhaDeMargem> itens={naTela} chave={l => l.id} escolhido={aberta} onEscolher={setAberta} rotulo="lista de OPs" avisoFora={lida ? undefined : null}
          ferramentas={lida?.lida && <>
            {totalDaLista}
            <SobreFis><div className="acn-cap">{numeros}</div></SobreFis>
          </>}
          linha={l => <ItemVn codigo={l.opl} selo={seloDaMargem(l)} titulo={l.cliente_nome ?? '—'} sub={`nota em ${dataBR(l.dia_nf)} · ${l.receita == null ? 'sem valor' : `faturou ${reais(l.receita)}`}`}
            extra={<span className="acn-cap-item"><strong className="acn-num">{l.margem == null ? '—' : reais(l.margem)}</strong><span>{l.margem == null ? 'sem margem' : `de margem (${pctBR(l.pct)})`}</span></span>} />}
          aviso={!lida ? <div className="acn-empty">Somando as OPs…</div> : lida.lida && !linhas.length && vazio}
          detalhe={l => (
            <div className="acn-cap-ficha acn-fin-corpo">
              <TituloVn selos={seloDaMargem(l)} sub={`${l.cliente_nome ?? '—'} · nota em ${dataBR(l.dia_nf)}`}>{l.opl}</TituloVn>
              <DadosVn dados={[{ rotulo: 'Faturamento', valor: l.receita == null ? '—' : reais(l.receita) }, { rotulo: 'Custo, sem mão de obra', valor: reais(l.custo) },
                { rotulo: 'Margem', valor: l.margem == null ? '—' : <>{reais(l.margem)}<small>{pctBR(l.pct)} do faturamento</small></>, tom: l.margem != null && l.margem < 0 ? 'ruim' : undefined }, { rotulo: 'Horas de produção', valor: horasBR(l.horas_producao) }]} />
              <CartaoVn titulo="De que é feito o custo">{PARTES.map(([k, r]) => <LinhaVn key={k} nome={r}>{reais(l[k])}</LinhaVn>)}</CartaoVn>
            </div>
          )}
          semEscolha={<div className="acn-pcp-inicio acn-cap-inicio"><p>Escolha uma OP para ver de que é feito o custo dela.</p>{lida?.lida && <div className="acn-cap">{numeros}</div>}</div>} />
      ) : (
        <div className="acn-cap">
          {!lida && <div className="acn-empty">Somando as OPs…</div>}
          {lida?.lida && numeros}
          {lida?.lida && totalDaLista}
          {lida?.lida && (!linhas.length ? vazio : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-compacta">
                <thead><tr><th>OP</th><th>Cliente</th><th>Nota em</th><th className="acn-dir">Faturamento</th><th className="acn-dir">Custo</th><th className="acn-dir">Margem</th><th className="acn-dir">Horas</th><th /></tr></thead>
                <tbody>
                  {naTela.map(l => (
                    <tr key={l.id}>
                      <td><strong>{l.opl}</strong></td>
                      <td className="acn-texto-longo">{l.cliente_nome ?? '—'}</td>
                      <td className="acn-nowrap">{dataBR(l.dia_nf)}</td>
                      <td className="acn-dir acn-num acn-nowrap">{l.receita == null ? '—' : reais(l.receita)}</td>
                      <td className="acn-dir acn-num acn-nowrap">{reais(l.custo)}<div className="acn-fraco">{PARTES.filter(([k]) => l[k] > 0).map(([k, r]) => `${r} ${reais(l[k])}`).join(' · ')}</div></td>
                      <td className="acn-dir acn-num acn-nowrap">{l.margem == null ? '—' : <><strong>{reais(l.margem)}</strong><div className="acn-fraco">{pctBR(l.pct)}</div></>}</td>
                      <td className="acn-dir acn-num">{horasBR(l.horas_producao)}</td>
                      <td>{seloDaMargem(l)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </AbaFis>
  );
}

export default function CustoPorOp({ currentUser }: { currentUser: UsuarioLogado }) {
  const [modo, troca] = useListaOuTabela('financeiro', 'custoop', 'modo');   // `ver` já é compras ou margem
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'custoop', chave: 'ver', padrao: 'compras', validar: v => v === 'compras' || v === 'margem' });
  const verMargem = podeVerValores(currentUser);
  const visao = ver === 'margem' && verMargem ? 'margem' : 'compras';
  const moldura = { naLista: modo === 'lista', troca, visoes: verMargem && <VisoesFis rotulo="O que mostrar" ativo={visao} onChange={setVer} itens={[{ id: 'compras', rotulo: 'Compras ligadas' }, { id: 'margem', rotulo: 'Custo e margem' }]} /> };
  return visao === 'margem' ? <Margem {...moldura} /> : <CustoPorOpTab {...moldura} />;
}
