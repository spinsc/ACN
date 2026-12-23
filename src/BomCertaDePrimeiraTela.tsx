// ─────────────────────────────────────────────────────────────────────────────
// "BOM certa de primeira" (PCP 3.5, 23/12/2026): o retorno ao dono da estrutura. O cartão diz, de cada 100 OPs que o PCP libera ao kiting, quantas NÃO voltam por erro da lista; o relatório
// quebra por categoria, mês a mês, por veículo e por item (os itens são o que a pessoa aponta ao devolver a OP). As regras da conta estão em BomCertaDePrimeira.ts. Só leitura: nada é
// gravado, e leitura recusada nunca vira "100% certas" nem "nenhuma OP".
// Duas peças: a aba Relatórios › BOM certa (`BomCertaDePrimeiraTela`) e o cartão do Dashboard (`CartaoBomCertaNoDashboard`, os últimos 30 dias).
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useState } from 'react';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { TODAS_AS_CATEGORIAS, rotuloDaCategoria } from './Devolucao';
import {
  diasEntre, fraseDoCartao, mesesDoRelatorio, porItem, porPeriodo, porVeiculo, primeiroDia, resumoDoPeriodo, textoDaTaxa, textoDoItem, ultimosDias, type Resumo,
} from './BomCertaDePrimeira';
import { lerBomCertaDePrimeira, type DadosDaBomCerta } from './BomCertaDePrimeiraDados';
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDaAba } from './Rotas';

type Estado = { dados: DadosDaBomCerta | null; erro: string; carregando: boolean };
const LINHAS_A_VISTA = 40;
const SEM_DADOS: Estado = { dados: null, erro: '', carregando: true };

/** Lê os dados; devolve o estado e a função de ler de novo. A resposta velha de uma leitura anterior não toma o lugar da nova. */
function useBomCerta(dias: number, versao = 0): [Estado, () => void] {
  const [estado, setEstado] = useState<Estado>(SEM_DADOS);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true }));
    lerBomCertaDePrimeira(dias)
      .then((dados) => { if (vivo) setEstado({ dados, erro: '', carregando: false }); })
      .catch((e: unknown) => { if (vivo) setEstado({ dados: null, erro: String((e as { message?: string })?.message || e), carregando: false }); });
    return () => { vivo = false; };
  }, [dias, tentativa, versao]);
  return [estado, () => setTentativa((n) => n + 1)];
}

function SelosDeCategoria({ resumo }: { resumo: Resumo }) {
  const com = TODAS_AS_CATEGORIAS.filter((c) => resumo.porCategoria[c.id]);
  if (!com.length && !resumo.semCategoria) return <span className="acn-fraco">Nenhuma devolução por erro da lista neste período.</span>;
  return (
    <div className="acn-selos">
      {com.map((c) => <Selo key={c.id} familia="neutro" ponto={false}>{c.rotulo}: {resumo.porCategoria[c.id]}</Selo>)}
      {resumo.semCategoria > 0 && <Selo familia="neutro" ponto={false}>Sem categoria: {resumo.semCategoria}</Selo>}
    </div>
  );
}

function ForaDaConta({ resumo }: { resumo: Resumo }) {
  if (!resumo.foraDaContaTotal) return null;
  return (
    <div className="acn-ajuda">
      Voltaram por outro motivo e <strong>não entram na conta</strong> (não são erro da lista):{' '}
      {Object.entries(resumo.foraDaConta).map(([cat, n]) => `${rotuloDaCategoria(cat)}: ${n}`).join(' · ')}.
    </div>
  );
}

function Kpis({ resumo }: { resumo: Resumo }) {
  return (
    <div className="acn-kpis">
      <div className="acn-kpi"><span className="rot">BOM certa de primeira</span><span className="val acn-num" data-teste="bom-certa-taxa">{textoDaTaxa(resumo.taxa)}</span><span className="sub">{fraseDoCartao(resumo)}</span></div>
      <div className="acn-kpi"><span className="rot">OPs liberadas</span><span className="val acn-num">{resumo.liberadas}</span><span className="sub">ao kiting, no período</span></div>
      <div className="acn-kpi"><span className="rot">Voltaram ao PCP</span><span className="val acn-num">{resumo.voltaram}</span><span className="sub">por erro da lista, uma vez cada OP</span></div>
      <div className="acn-kpi"><span className="rot">Devoluções</span><span className="val acn-num">{resumo.devolucoes}</span><span className="sub">que contam (uma OP pode voltar mais de uma vez)</span></div>
    </div>
  );
}

// ── a aba do relatório ──
export default function BomCertaDePrimeiraTela() {
  const hoje = hojeISO();
  const meses = useMemo(() => mesesDoRelatorio(hoje, 6), [hoje]);
  const trinta = useMemo(() => ultimosDias(hoje, 30), [hoje]);
  const periodos = useMemo(() => [trinta, ...meses], [trinta, meses]);
  const [periodoId, setPeriodoId] = useState(trinta.id);
  const periodo = periodos.find((p) => p.id === periodoId) || trinta;
  const [todosOsVeiculos, setTodosOsVeiculos] = useState(false);
  const [todosOsItens, setTodosOsItens] = useState(false);
  // uma leitura só cobre o mais antigo dos períodos; trocar de período é só outra conta sobre os mesmos dados
  const diasParaLer = diasEntre(primeiroDia(periodos), hoje) + 1;
  const [{ dados, erro, carregando }, lerDeNovo] = useBomCerta(diasParaLer);

  const resumo = useMemo(() => (dados ? resumoDoPeriodo(dados.liberadas, dados.devolucoes, periodo) : null), [dados, periodo]);
  const mesAMes = useMemo(() => (dados ? porPeriodo(dados.liberadas, dados.devolucoes, meses) : []), [dados, meses]);
  const veiculos = useMemo(() => (dados ? porVeiculo(dados.liberadas, dados.devolucoes, periodo) : []), [dados, periodo]);
  const itens = useMemo(() => (dados ? porItem(dados.devolucoes, periodo) : null), [dados, periodo]);
  const veiculosVistos = todosOsVeiculos ? veiculos : veiculos.slice(0, LINHAS_A_VISTA);
  const itensVistos = itens ? (todosOsItens ? itens.itens : itens.itens.slice(0, LINHAS_A_VISTA)) : [];

  return (
    <div className="sec-card" data-teste="rel-bom-certa">
      <div className="sec-hdr"><span>BOM certa de primeira</span></div>
      <div className="sec-body">
        <div className="acn-ajuda">
          De cada 100 OPs que o PCP libera ao kiting, quantas <strong>não voltam</strong> ao PCP por erro da lista. Conta só o que é erro da lista (quantidade, item faltando ou a mais, chicote, regra do veículo,
          peça que não instala e &quot;outro&quot;); venda, rádio do Telecom, carro que não chegou e &quot;O PCP corrigiu&quot; ficam de fora. A OP que volta duas vezes conta uma. As devoluções de antes da
          categoria entram como &quot;sem categoria&quot;; os itens só aparecem nas devoluções feitas a partir de 23/12/2026.
        </div>
        <div className="acn-filtros"><Chips rotulo="Período" ativo={periodoId} onChange={setPeriodoId} itens={periodos.map((p) => ({ id: p.id, rotulo: p.rotulo }))} /></div>
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={lerDeNovo}>Tentar de novo</Botao>}>
            Não foi possível ler as OPs liberadas e as devoluções ({erro}). Isto NÃO quer dizer que todas estejam certas.
          </Faixa>
        )}
        {!erro && dados?.aviso && <Faixa tom="atencao">Atenção: {dados.aviso}.</Faixa>}
        {carregando ? <div className="acn-empty">Carregando…</div> : erro || !resumo || !itens ? null : (
          <>
            <Kpis resumo={resumo} />
            <div className="acn-ajuda"><strong>Por categoria:</strong></div>
            <SelosDeCategoria resumo={resumo} />
            <ForaDaConta resumo={resumo} />

            <div className="acn-ajuda"><strong>Mês a mês</strong> (os seis últimos meses; a OP conta no mês em que o PCP a liberou ou em que ela voltou)</div>
            <div className="acn-rolagem">
              <table className="acn-tabela acn-densa" data-teste="bom-certa-meses">
                <thead><tr><th>Mês</th><th>OPs liberadas</th><th>Voltaram</th><th>BOM certa</th><th>Devoluções</th><th /></tr></thead>
                <tbody>
                  {mesAMes.map(({ periodo: p, resumo: r }) => (
                    <tr key={p.id} className={p.id === periodo.id ? 'acn-linha-marca' : undefined}>
                      <td><strong>{p.rotulo}</strong></td>
                      <td>{r.liberadas}</td>
                      <td><span className={r.voltaram > 0 ? 'acn-txt-erro' : undefined}>{r.voltaram}</span></td>
                      <td className="acn-num">{textoDaTaxa(r.taxa)}</td>
                      <td>{r.devolucoes}</td>
                      <td><Botao variante="discreto" pequeno onClick={() => setPeriodoId(p.id)} disabled={p.id === periodo.id}>{p.id === periodo.id ? 'Aberto abaixo' : 'Ver este mês'}</Botao></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="acn-ajuda"><strong>Por veículo</strong> — {periodo.rotulo}. Quem mais volta vem primeiro; é onde a estrutura precisa de ajuste.</div>
            {veiculos.length === 0 ? <div className="acn-empty">Nenhuma OP liberada nem devolvida neste período.</div> : (
              <div className="acn-rolagem">
                <table className="acn-tabela acn-densa" data-teste="bom-certa-veiculos">
                  <thead><tr><th>Veículo</th><th>OPs liberadas</th><th>Voltaram</th><th>BOM certa</th><th>Por categoria</th></tr></thead>
                  <tbody>
                    {veiculosVistos.map((v) => (
                      <tr key={v.chave}>
                        <td><strong>{v.veiculo}</strong></td>
                        <td>{v.liberadas}</td>
                        <td><span className={v.voltaram > 0 ? 'acn-txt-erro' : undefined}>{v.voltaram}</span></td>
                        <td className="acn-num">{textoDaTaxa(v.taxa)}</td>
                        <td>
                          <div className="acn-selos">
                            {TODAS_AS_CATEGORIAS.filter((c) => v.porCategoria[c.id]).map((c) => <Selo key={c.id} familia="neutro" ponto={false}>{c.rotulo}: {v.porCategoria[c.id]}</Selo>)}
                            {v.semCategoria > 0 && <Selo familia="neutro" ponto={false}>Sem categoria: {v.semCategoria}</Selo>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {veiculos.length > LINHAS_A_VISTA && !todosOsVeiculos && <Botao variante="discreto" pequeno onClick={() => setTodosOsVeiculos(true)}>Mostrar os {veiculos.length} veículos</Botao>}

            <div className="acn-ajuda"><strong>Por item</strong> — {periodo.rotulo}. Os itens que a pessoa apontou ao devolver a OP.</div>
            {itens.devolucoesSemItem > 0 && (
              <div className="acn-ajuda" data-teste="bom-certa-sem-item">{itens.devolucoesSemItem} devolução(ões) deste período não apontaram item (as de antes de 23/12/2026 e as em que ninguém marcou).</div>
            )}
            {itens.itens.length === 0 ? <div className="acn-empty">Nenhum item foi apontado nas devoluções deste período.</div> : (
              <div className="acn-rolagem">
                <table className="acn-tabela acn-densa" data-teste="bom-certa-itens">
                  <thead><tr><th>Item</th><th>Vezes</th><th>OPs</th><th>Veículos</th><th>Por categoria</th></tr></thead>
                  <tbody>
                    {itensVistos.map((i) => (
                      <tr key={i.chave}>
                        <td><strong>{textoDoItem(i)}</strong></td>
                        <td>{i.vezes}</td>
                        <td>{i.ops}</td>
                        <td>{i.veiculos.join(', ') || '—'}</td>
                        <td>
                          <div className="acn-selos">
                            {TODAS_AS_CATEGORIAS.filter((c) => i.porCategoria[c.id]).map((c) => <Selo key={c.id} familia="neutro" ponto={false}>{c.rotulo}: {i.porCategoria[c.id]}</Selo>)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {itens.itens.length > LINHAS_A_VISTA && !todosOsItens && <Botao variante="discreto" pequeno onClick={() => setTodosOsItens(true)}>Mostrar os {itens.itens.length} itens</Botao>}
          </>
        )}
      </div>
    </div>
  );
}

// ── o cartão do Dashboard ──
/** Os últimos 30 dias, no Dashboard. Lê sozinho (a falha daqui não derruba o resto da tela) e relê quando a pessoa clica em Atualizar (`versao` muda). */
export function CartaoBomCertaNoDashboard({ versao = 0 }: { versao?: number }) {
  const [{ dados, erro, carregando }, lerDeNovo] = useBomCerta(30 + 1, versao);
  const resumo = useMemo(() => (dados ? resumoDoPeriodo(dados.liberadas, dados.devolucoes, ultimosDias(hojeISO(), 30)) : null), [dados]);
  return (
    <div className="sec-card" data-teste="dash-bom-certa">
      <div className="sec-hdr">
        <span className="acn-kpi-titulo">PCP — BOM certa de primeira <Selo familia="neutro" ponto={false}>últimos 30 dias</Selo></span>
        <Botao variante="discreto" pequeno onClick={() => abrirComoLink(montarEnderecoDaAba('relatorios', ['bomcerta']))}>Ver o relatório</Botao>
      </div>
      <div className="sec-body">
        {erro && (
          <Faixa tom="erro" acao={<Botao pequeno onClick={lerDeNovo}>Tentar de novo</Botao>}>
            Não foi possível ler a BOM certa de primeira ({erro}).
          </Faixa>
        )}
        {carregando && !resumo && !erro && <div className="acn-fraco">Carregando…</div>}
        {resumo && !erro && (
          <>
            <Kpis resumo={resumo} />
            <SelosDeCategoria resumo={resumo} />
            <ForaDaConta resumo={resumo} />
          </>
        )}
      </div>
    </div>
  );
}
