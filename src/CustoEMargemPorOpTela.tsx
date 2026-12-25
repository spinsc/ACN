// Financeiro › Custo por OP, com duas visões: as compras ligadas (a de sempre) e o custo e a margem das OPs faturadas (25/12/2026). Sem mão de obra: as horas vão ao lado.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiRefresh, mdiDownload } from '@mdi/js';
import CustoPorOpTab from './CentroCustoRelatorios';
import { Botao, Chips, Faixa, Selo } from './Interface';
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

function Margem() {
  const agora = new Date();
  const [ano, setAno] = useState(String(agora.getFullYear()));
  const [mes, setMes] = useState('');
  const [busca, setBusca] = useState('');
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

  return (
    <div className="sec-card">
      <div className="sec-hdr">
        <span className="acn-cab-titulo">Custo e margem por OP ({linhas.length})</span>
        <div className="acn-cab-filtros">
          <Botao pequeno icone={mdiDownload} onClick={exportar} disabled={!linhas.length}>Exportar para Excel</Botao>
          <Botao pequeno icone={mdiRefresh} onClick={ler} title="Ler de novo">Atualizar</Botao>
        </div>
      </div>
      <div className="sec-body">
        <div className="acn-ajuda">
          OPs com nota no período. Custo: compras ligadas à OP, material do kit que saiu do estoque, serviços de terceiros realizados, frete, viagem e contas sem nota da OP.
          <strong> A mão de obra não entra</strong>: as horas de produção vão ao lado. Item sem custo no cadastro é dito, e a margem fica maior do que a real.
        </div>
        <div className="acn-cc-op-filtros">
          <select className="acn-input acn-cc-filtro" value={ano} onChange={e => setAno(e.target.value)} aria-label="Ano da nota">
            <option value="">Todos os anos</option>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="acn-input acn-cc-filtro" value={mes} onChange={e => setMes(e.target.value)} aria-label="Mês da nota">
            <option value="">Todos os meses</option>
            {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
          </select>
          <input className="acn-input acn-cc-filtro" type="search" value={busca} onChange={e => setBusca(e.target.value)} aria-label="Buscar OP ou cliente" placeholder="OP ou cliente" />
        </div>
        {lida?.erro && <Faixa tom="erro" acao={<Botao pequeno onClick={ler}>Tentar de novo</Botao>}>Nada foi calculado: {lida.erro}.</Faixa>}
        {!lida && <div className="acn-empty">Somando as OPs…</div>}
        {lida?.lida && (<>
          <div className="acn-cc-op-kpis">
            <div className="acn-cc-kpi"><span>Faturamento</span><strong>{reais(s.receita)}</strong><em>{s.comReceita} OP(s) com valor</em></div>
            <div className="acn-cc-kpi"><span>Custo</span><strong>{reais(s.custo)}</strong><em>sem mão de obra</em></div>
            <div className="acn-cc-kpi"><span>Margem</span><strong>{reais(s.margem)}</strong><em>{s.pct == null ? '—' : `${String(s.pct).replace('.', ',')}% do faturamento`}</em></div>
            <div className="acn-cc-kpi"><span>Horas de produção</span><strong>{String(s.horas).replace('.', ',')}</strong><em>somadas das OPs</em></div>
          </div>
          {(s.incompletas > 0 || s.semReceita > 0) && (
            <Faixa tom="erro">
              {s.incompletas > 0 && <>{s.incompletas} OP(s) com custo incompleto (item sem custo no cadastro ou nenhum custo ligado). </>}
              {s.semReceita > 0 && <>{s.semReceita} OP(s) sem valor: ficam fora das somas.</>}
            </Faixa>
          )}
          {!linhas.length ? <div className="acn-empty">Nenhuma OP com nota neste período.</div> : (
            <div className="acn-rolagem">
              <table className="acn-tabela acn-compacta">
                <thead><tr><th>OP</th><th>Cliente</th><th>Nota em</th><th className="acn-dir">Faturamento</th><th className="acn-dir">Custo</th><th className="acn-dir">Margem</th><th className="acn-dir">Horas</th><th /></tr></thead>
                <tbody>
                  {linhas.slice(0, LIMITE).map(l => (
                    <tr key={l.id}>
                      <td><strong>{l.opl}</strong></td>
                      <td className="acn-texto-longo">{l.cliente_nome ?? '—'}</td>
                      <td className="acn-nowrap">{dataBR(l.dia_nf)}</td>
                      <td className="acn-dir acn-num acn-nowrap">{l.receita == null ? '—' : reais(l.receita)}</td>
                      <td className="acn-dir acn-num acn-nowrap">{reais(l.custo)}<div className="acn-fraco">{PARTES.filter(([k]) => l[k] > 0).map(([k, r]) => `${r} ${reais(l[k])}`).join(' · ')}</div></td>
                      <td className="acn-dir acn-num acn-nowrap">{l.margem == null ? '—' : <><strong>{reais(l.margem)}</strong><div className="acn-fraco">{String(l.pct).replace('.', ',')}%</div></>}</td>
                      <td className="acn-dir acn-num">{l.horas_producao == null ? '—' : String(Math.round(l.horas_producao * 10) / 10).replace('.', ',')}</td>
                      <td>{l.receita == null || l.receita <= 0 ? <Selo familia="erro" ponto={false}>Sem valor</Selo> : l.semCusto > 0 ? <Selo familia="erro" ponto={false}>{l.semCusto} item(ns) sem custo</Selo> : l.custo === 0 ? <Selo familia="atencao" ponto={false}>Nenhum custo ligado</Selo> : null}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {linhas.length > LIMITE && <Faixa tom="atencao">Mostrando {LIMITE} de {linhas.length}; a planilha leva todas.</Faixa>}
            </div>
          )}
        </>)}
      </div>
    </div>
  );
}

export default function CustoPorOp({ currentUser }: { currentUser: UsuarioLogado }) {
  const [ver, setVer] = useFiltroNoEndereco({ tela: 'financeiro', aba: 'custoop', chave: 'ver', padrao: 'compras', validar: v => v === 'compras' || v === 'margem' });
  const verMargem = podeVerValores(currentUser);
  const visao = ver === 'margem' && verMargem ? 'margem' : 'compras';
  return (
    <>
      {verMargem && <Chips ativo={visao} onChange={setVer} itens={[{ id: 'compras', rotulo: 'Compras ligadas' }, { id: 'margem', rotulo: 'Custo e margem' }]} />}
      {visao === 'margem' ? <Margem /> : <CustoPorOpTab currentUser={currentUser} />}
    </>
  );
}
