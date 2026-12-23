// ─────────────────────────────────────────────────────────────────────────────
// Relatório "Devoluções por veículo" (aba Relatórios) — Onda 2 do Almoxarifado, decisão D5 do Matheus (11/12/2026): para o PCP corrigir a estrutura do veículo UMA vez, em vez de a
// mesma OP voltar de novo. Lê as devoluções ao PCP com categoria (op_devolucoes) e, para o período em que a categoria ainda não existia, as linhas do histórico da OP
// ("Devolvida ao PCP para rever a BOM"), que entram como "sem categoria". Só leitura: nada é gravado, e leitura recusada nunca vira "nenhuma devolução".
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useState } from 'react';
import { Chips, Faixa, Selo, Botao } from './Interface';
import { TODAS_AS_CATEGORIAS, agruparPorVeiculo, rotuloDaCategoria, type LinhaDeDevolucao } from './Devolucao';
import { lerDevolucoesAoPcp } from './DevolucoesDados';
import { motivoComItens } from './DevolucaoItens';   // PCP 3.5 (23/12/2026): a leitura passou a ser compartilhada com o relatório "BOM certa"

const PERIODOS = [{ id: '30', rotulo: 'Últimos 30 dias', dias: 30 }, { id: '90', rotulo: 'Últimos 90 dias', dias: 90 }, { id: '180', rotulo: 'Últimos 180 dias', dias: 180 }];
const dataBR = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR'); };
type Estado = { linhas: LinhaDeDevolucao[]; erro: string; erroDoHistorico: string; carregando: boolean };

export default function DevolucoesPorVeiculoTela() {
  const [periodo, setPeriodo] = useState('90');
  const [estado, setEstado] = useState<Estado>({ linhas: [], erro: '', erroDoHistorico: '', carregando: true });
  const [aberto, setAberto] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true }));
    lerDevolucoesAoPcp(PERIODOS.find((p) => p.id === periodo)?.dias || 90).then((r) => { if (vivo) setEstado({ linhas: r.linhas, erro: r.erro, erroDoHistorico: r.aviso, carregando: false }); });
    return () => { vivo = false; };
  }, [periodo, tentativa]);

  const grupos = useMemo(() => agruparPorVeiculo(estado.linhas), [estado.linhas]);
  const ops = useMemo(() => new Set(estado.linhas.map((l) => l.opl_id)).size, [estado.linhas]);
  const porCategoria = useMemo(() => {
    const c: Record<string, number> = {};
    for (const l of estado.linhas) { const k = l.categoria || 'sem'; c[k] = (c[k] || 0) + 1; }
    return c;
  }, [estado.linhas]);
  const maisComum = Object.entries(porCategoria).filter(([k]) => k !== 'sem').sort((a, b) => b[1] - a[1])[0];
  const semCategoria = porCategoria.sem || 0;

  return (
    <div className="sec-card" data-teste="rel-devolucoes">
      <div className="sec-hdr"><span>Devoluções ao PCP, por veículo</span></div>
      <div className="sec-body">
        <div className="acn-ajuda">
          Mostra onde a OP volta ao PCP e por quê. Veículo que aparece muito, com a mesma categoria, é sinal de estrutura a corrigir uma vez só (regra do veículo, chicote, quantidade).
          As devoluções de antes da categoria entram como &quot;sem categoria&quot;.
        </div>
        <div className="acn-filtros"><Chips rotulo="Período" ativo={periodo} onChange={setPeriodo} itens={PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo }))} /></div>
        {estado.erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</Botao>}>
            Não foi possível ler as devoluções ({estado.erro}). Isto NÃO quer dizer que não houve devolução.
          </Faixa>
        )}
        {!estado.erro && estado.erroDoHistorico && <Faixa tom="atencao">Atenção: {estado.erroDoHistorico}.</Faixa>}
        {estado.carregando ? <div className="acn-empty">Carregando…</div> : estado.erro ? null : estado.linhas.length === 0 ? (
          <div className="acn-empty">Nenhuma OP voltou ao PCP neste período.</div>
        ) : (
          <>
            <div className="acn-kpis">
              <div className="acn-kpi"><span className="rot">Devoluções</span><span className="val acn-num">{estado.linhas.length}</span></div>
              <div className="acn-kpi"><span className="rot">OPs diferentes</span><span className="val acn-num">{ops}</span></div>
              <div className="acn-kpi"><span className="rot">Veículos</span><span className="val acn-num">{grupos.length}</span></div>
              <div className="acn-kpi"><span className="rot">Mais comum</span><span className="val acn-num">{maisComum ? `${rotuloDaCategoria(maisComum[0])} (${maisComum[1]})` : '—'}</span></div>
              <div className="acn-kpi"><span className="rot">Sem categoria</span><span className="val acn-num">{semCategoria}</span></div>
            </div>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa">
                <thead><tr><th>Veículo</th><th>Devoluções</th><th>OPs</th><th>Por categoria</th><th>Últimas</th></tr></thead>
                <tbody>
                  {grupos.map((g) => (
                    <React.Fragment key={g.chave}>
                      <tr>
                        <td><strong>{g.veiculo}</strong></td>
                        <td><span className={g.total > 1 ? 'acn-txt-erro' : undefined}>{g.total}</span></td>
                        <td>{g.ops}</td>
                        <td>
                          <div className="acn-selos">
                            {TODAS_AS_CATEGORIAS.filter((c) => g.porCategoria[c.id]).map((c) => <Selo key={c.id} familia="neutro" ponto={false}>{c.rotulo}: {g.porCategoria[c.id]}</Selo>)}
                            {g.semCategoria > 0 && <Selo familia="neutro" ponto={false}>Sem categoria: {g.semCategoria}</Selo>}
                          </div>
                        </td>
                        <td>
                          <Botao variante="discreto" pequeno onClick={() => setAberto(aberto === g.chave ? null : g.chave)}>{aberto === g.chave ? 'Ocultar' : `Ver ${g.ultimas.length}`}</Botao>
                        </td>
                      </tr>
                      {aberto === g.chave && g.ultimas.map((l, i) => (
                        <tr key={`${g.chave}-${i}`} className="acn-linha-marca">
                          <td>{l.opl || '—'}</td>
                          <td colSpan={2}>{dataBR(l.criado_em)}{l.origem ? ` · ${l.origem}` : ''}{l.criado_por_nome ? ` · ${l.criado_por_nome}` : ''}</td>
                          <td colSpan={2}><strong>{rotuloDaCategoria(l.categoria)}:</strong> {motivoComItens(l.motivo, l.itens)}</td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
