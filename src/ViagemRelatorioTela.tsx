// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — a tela do relatório de custo real × orçado (04/11/2026). A conta está em ViagemRelatorio.ts.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useState, useMemo } from 'react';
import { Chips, BotaoLink, Faixa, hojeISO } from './Interface';
import { fmtReais, fmtKm } from './ViagemCalculo';
import { resumoDosCustos, rotuloDoMes, type PeriodoDoRelatorio } from './ViagemRelatorio';
import { CartaoVn, DadosVn, SeloVn } from './VisualNovo';   // visual novo (etapa 14, 25/12/2026)
import type { Viagem } from './ViagemTipos';

const pct = (x: number | null) => (x === null ? '—' : `${x > 0 ? '+' : ''}${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`);
const dif = (d: number) => <span className={d > 0.004 ? 'acn-txt-erro' : undefined}>{d > 0.004 ? '+' : ''}{fmtReais(d)}</span>;
const diaBR = (d: string) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '—');

export default function RelatorioDeCustos({ viagens, aoAbrir }: { viagens: Viagem[]; aoAbrir: (v: Viagem) => void }) {
  const [periodo, setPeriodo] = useState<PeriodoDoRelatorio>('ano');
  const hoje = hojeISO();
  const r = useMemo(() => resumoDosCustos(viagens, periodo, hoje), [viagens, periodo, hoje]);
  const t = r.totais;
  return (
    <div className="acn-vg-relatorio">
      <div className="acn-vgn-linha-de-botoes">
        <Chips ativo={periodo} onChange={v => setPeriodo(v as PeriodoDoRelatorio)} rotulo="Período" itens={[{ id: 'ano', rotulo: 'Este ano' }, { id: '90', rotulo: 'Últimos 90 dias' }, { id: 'tudo', rotulo: 'Tudo' }]} />
        <span className="acn-ajuda">Pela data de saída. Só entram viagens com o custo real lançado pelo Financeiro; o desgaste do veículo fica de fora (não sai dinheiro).</span>
      </div>

      {r.semCusto.length > 0 && (
        <Faixa tom="erro">
          <strong>{r.semCusto.length} viagem(ns) finalizada(s) sem custo real lançado.</strong> A prestação de contas ainda não chegou ao Financeiro:{' '}
          {r.semCusto.slice(0, 6).map((v, i: number) => <React.Fragment key={v.id}>{i > 0 && ', '}<BotaoLink onClick={() => aoAbrir(v as Viagem)}>{v.titulo}</BotaoLink></React.Fragment>)}
          {r.semCusto.length > 6 && ` e mais ${r.semCusto.length - 6}`}.
        </Faixa>
      )}

      {t.viagens === 0 ? <div className="acn-ajuda">Nenhuma viagem com custo real lançado neste período.</div> : (
        <>
          <DadosVn dados={[
            { rotulo: 'Viagens com custo lançado', valor: t.viagens }, { rotulo: 'Orçado', valor: fmtReais(t.orcado) }, { rotulo: 'Gasto de fato', valor: fmtReais(t.real) },
            { rotulo: 'Diferença', valor: dif(t.diferenca), tom: t.diferenca > 0.004 ? 'ruim' : undefined }, { rotulo: 'Km rodado', valor: t.kmRodado > 0 ? fmtKm(t.kmRodado) : '—' },
          ]} />

          <CartaoVn titulo={<>Viagens que passaram do orçado ({r.estouraram.length})</>}>
            {!r.estouraram.length ? <div className="acn-ajuda">Nenhuma passou do orçado neste período.</div> : (
              <div className="acn-rolagem"><table className="acn-tabela">
                <thead><tr><th>Viagem</th><th>Saída</th><th className="dir">Orçado</th><th className="dir">Gasto</th><th className="dir">Diferença</th><th className="dir">%</th></tr></thead>
                <tbody>{r.estouraram.map((l) => (
                  <tr key={l.id} className="acn-vgn-linha" onClick={() => aoAbrir(viagens.find(v => v.id === l.id)!)}>
                    <td><BotaoLink onClick={e => { e.stopPropagation(); aoAbrir(viagens.find(v => v.id === l.id)!); }}>{l.titulo}</BotaoLink><small>{l.veiculo}</small></td><td>{diaBR(l.dia)}</td>
                    <td className="dir acn-num">{fmtReais(l.orcado)}</td><td className="dir acn-num">{fmtReais(l.real)}</td><td className="dir acn-num">{dif(l.diferenca)}</td>
                    <td className="dir acn-num"><SeloVn tom="ruim">{pct(l.pct)}</SeloVn></td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </CartaoVn>

          <div className="acn-vg-duas">
            <CartaoVn titulo="Por mês">
              <div className="acn-rolagem"><table className="acn-tabela">
                <thead><tr><th>Mês</th><th className="dir">Viagens</th><th className="dir">Orçado</th><th className="dir">Gasto</th><th className="dir">Diferença</th></tr></thead>
                <tbody>{r.porMes.map((g) => (
                  <tr key={g.chave}><td>{rotuloDoMes(g.chave)}</td><td className="dir acn-num">{g.viagens}</td><td className="dir acn-num">{fmtReais(g.orcado)}</td><td className="dir acn-num">{fmtReais(g.real)}</td><td className="dir acn-num">{dif(g.real - g.orcado)}</td></tr>
                ))}</tbody>
              </table></div>
            </CartaoVn>
            <CartaoVn titulo="Por veículo">
              <div className="acn-rolagem"><table className="acn-tabela">
                <thead><tr><th>Veículo</th><th className="dir">Viagens</th><th className="dir">Km rodado</th><th className="dir">Gasto</th><th className="dir">R$/km</th></tr></thead>
                <tbody>{r.porVeiculo.map((g) => (
                  <tr key={g.chave}><td>{g.chave}</td><td className="dir acn-num">{g.viagens}</td><td className="dir acn-num">{g.kmRodado > 0 ? fmtKm(g.kmRodado) : '—'}</td><td className="dir acn-num">{fmtReais(g.real)}</td>
                    <td className="dir acn-num">{g.kmRodado > 0 ? fmtReais(g.real / g.kmRodado) : '—'}</td></tr>
                ))}</tbody>
              </table></div>
            </CartaoVn>
          </div>
        </>
      )}
    </div>
  );
}
