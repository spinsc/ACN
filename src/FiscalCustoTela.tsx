// O histórico de custo de UM item, dentro da janela do item (09/12/2026, E5 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). Peça autônoma, como a dos dados fiscais: lê sozinha o que as notas de
// entrada ligadas ao item cobraram (por unidade do NOSSO item, já com o fator da ligação) e compara com o que o cadastro tem. SÓ CONSULTA: o cadastro não é alterado por aqui
// (aplicar o custo da última nota é a E6, com confirmação). Quem não é do Fiscal, Financeiro ou Compras, ou não vê valores, não recebe a seção (a ficha segue como sempre foi).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { mdiHistory } from '@mdi/js';
import Icone from './Icone';
import { Botao, Faixa, Selo } from './Interface';
import { lerCustoDosItens, type CustoLido } from './FiscalCustoDados';
import { lerFiscalDosItens } from './FiscalDados';
import { CODIGOS_DE_EMPRESA, rotuloDaEmpresa } from './Empresas';
import { avisosFiscais, compararComOCadastro, custosDoItem, LIMITE_DA_DIFERENCA_PCT, resumoDasEntradas, situacaoDoAcesso, ultimaPorEmpresa, chaveDaLinha, type CustoDaEntrada } from './FiscalCusto';
import { dataCurta } from './FiscalEntradaComum';
import type { Livre } from './LivreTipos';
import './fiscal.css';

const reais4 = (v: number): string => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const quantidade = (v: number): string => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const percentual = (v: number): string => `${v > 0 ? '+' : ''}${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const LINHAS_A_VISTA = 8;

/** `comparar` falso = quem hospeda a peça não sabe o custo do cadastro (a janela dos Cadastros fiscais só traz NCM e IPI): não se compara, em vez de dizer "cadastro sem custo". */
export default function CustoDasEntradasDoItem({ itemId, custoUnit, ipiPct, stPct, moeda, ncm, comparar = true }: { itemId: string | null; custoUnit?: unknown; ipiPct?: unknown; stPct?: unknown; moeda?: unknown; ncm?: unknown; comparar?: boolean }) {
  const [lido, setLido] = useState<CustoLido | null>(null);
  const [fiscal, setFiscal] = useState<Livre | null>(null);
  const [erroFiscal, setErroFiscal] = useState('');
  const [carregando, setCarregando] = useState(!!itemId);
  const [todas, setTodas] = useState(false);

  const ler = useCallback(async () => {
    if (!itemId) { setCarregando(false); return; }
    setCarregando(true);
    const [c, f] = await Promise.all([lerCustoDosItens([itemId]), lerFiscalDosItens([itemId])]);
    setLido(c); setFiscal(f.mapa.get(itemId) || null); setErroFiscal(f.erro); setCarregando(false);
  }, [itemId]);

  useEffect(() => {
    let vivo = true;
    if (!itemId) { setCarregando(false); return; }
    setCarregando(true); setTodas(false);
    Promise.all([lerCustoDosItens([itemId]), lerFiscalDosItens([itemId])]).then(([c, f]) => {
      if (!vivo) return;
      setLido(c); setFiscal(f.mapa.get(itemId) || null); setErroFiscal(f.erro); setCarregando(false);
    });
    return () => { vivo = false; };
  }, [itemId]);

  const custos = useMemo(() => (lido && itemId ? custosDoItem(lido.linhas, itemId) : { entradas: [], semCalculo: [] }), [lido, itemId]);
  const ultimas = useMemo(() => ultimaPorEmpresa(custos.entradas, CODIGOS_DE_EMPRESA), [custos]);
  const resumo = useMemo(() => resumoDasEntradas(custos.entradas), [custos]);

  if (!itemId) return null;
  if (carregando) return <div className="acn-fcad-secao" data-testid="custo-entradas"><p className="acn-fcad-dica">Carregando o histórico de custo…</p></div>;
  if (!lido) return null;
  if (lido.erro) {
    return (
      <div className="acn-fcad-secao" data-testid="custo-entradas">
        <Faixa tom="erro" acao={<Botao onClick={ler}>Tentar de novo</Botao>}>Não foi possível ler o histórico de custo deste item ({lido.erro}). Isso não quer dizer que não haja compras dele.</Faixa>
      </div>
    );
  }
  // quem não tem acesso não recebe a seção (a ficha do item é de muita gente; o histórico é preço de fornecedor)
  if (situacaoDoAcesso({ pode_ler: lido.podeLer, ver_valores: lido.verValores }) !== 'ok') return null;

  const maisNova = custos.entradas[0] || null;
  const avisos = maisNova && !erroFiscal ? avisosFiscais({ ncm, cest: fiscal?.cest, cest_nao_se_aplica: fiscal?.cest_nao_se_aplica, origem_fiscal: fiscal?.origem_fiscal }, maisNova) : [];
  const vistas = todas ? custos.entradas : custos.entradas.slice(0, LINHAS_A_VISTA);

  return (
    <div className="acn-fcad-secao" data-testid="custo-entradas">
      <h3 className="acn-fcad-secao-tit"><Icone path={mdiHistory} size={14} /> Custo pelas notas de entrada
        {resumo && <Selo familia="info" ponto={false}>{resumo.entradas} {resumo.entradas === 1 ? 'entrada' : 'entradas'}</Selo>}
      </h3>

      {!custos.entradas.length && !custos.semCalculo.length && (
        <p className="acn-fcad-dica" data-testid="custo-vazio">Nenhuma nota de entrada está ligada a este item ainda. O custo aparece aqui quando o produto do fornecedor for ligado a ele (Fiscal, Compras ou Financeiro › Notas de entrada › Produtos).</p>
      )}

      {ultimas.length > 0 && (
        <div className="acn-fcus-ultimas" aria-label="Última entrada de cada empresa">
          {ultimas.map(({ empresa, entrada }) => {
            const comp = comparar ? compararComOCadastro({ custo_unit: custoUnit, ipi_pct: ipiPct, st_pct: stPct, moeda }, entrada) : null;
            return (
              <div key={empresa || 'sem'} className="acn-fcus-card" data-testid={`custo-ultima-${empresa || 'sem'}`}>
                <div className="acn-fcus-emp">{empresa ? rotuloDaEmpresa(empresa) : 'Sem empresa na nota'} · última entrada</div>
                <div className="acn-fcus-valor">{reais4(entrada.totalUnit)} <span className="acn-fcus-un">por unidade</span></div>
                <div className="acn-fcus-sub">preço {reais4(entrada.precoUnit)} + IPI {reais4(entrada.ipiUnit)} + ST {reais4(entrada.stUnit)}</div>
                <div className="acn-fcus-sub">{dataCurta(entrada.emissao_dia)} · {entrada.fornecedor || 'fornecedor sem nome'} · nota {entrada.numero ?? '—'}</div>
                <div className="acn-fcus-selos">
                  {entrada.variacaoPct != null && <Selo familia={Math.abs(entrada.variacaoPct) > LIMITE_DA_DIFERENCA_PCT ? 'erro' : 'neutro'} ponto={false} title="Contra a entrada anterior da mesma empresa">{percentual(entrada.variacaoPct)} sobre a entrada anterior</Selo>}
                  {comp?.situacao === 'sem_custo' && <Selo familia="neutro" ponto={false}>Cadastro sem custo</Selo>}
                  {comp?.situacao === 'moeda_diferente' && <Selo familia="neutro" ponto={false}>Cadastro em outra moeda: não compara</Selo>}
                  {comp?.situacao === 'igual' && <Selo familia="ok" ponto={false}>Igual ao cadastro</Selo>}
                  {comp && (comp.situacao === 'diferente' || comp.situacao === 'trava') && comp.diferencaPct != null && comp.cadastroTotal != null && (
                    <Selo familia={comp.situacao === 'trava' ? 'erro' : 'atencao'} ponto={false} title="O cadastro conta o custo com IPI e ST, como a formação de preços">
                      {comp.situacao === 'trava' ? `Mais de ${LIMITE_DA_DIFERENCA_PCT}% de diferença do cadastro` : 'Difere do cadastro'}: {percentual(comp.diferencaPct)} (cadastro {reais4(comp.cadastroTotal)})
                    </Selo>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {erroFiscal && <Faixa tom="erro">Não foi possível ler os dados fiscais deste item ({erroFiscal}); por isso a conferência de NCM, CEST e origem não foi feita.</Faixa>}
      {avisos.length > 0 && (
        <div className="acn-fcus-avisos" data-testid="custo-avisos">
          {avisos.map(a => <Selo key={a.campo} familia="atencao" ponto={false}>{a.texto}</Selo>)}
          <p className="acn-fcad-dica">Só um aviso: o Fiscal decide. Nada foi alterado no cadastro.</p>
        </div>
      )}

      {custos.entradas.length > 0 && (
        <>
          <div className="acn-rolagem">
            <table className="acn-tabela acn-densa acn-fcus-tabela" data-testid="custo-tabela">
              <thead><tr><th>Dia e nota</th><th>Fornecedor e empresa</th><th title="Quantidade na nossa unidade (a da nota × o fator da ligação)">Qtd.</th><th title="Preço líquido por unidade nossa: valor − desconto + frete e outras despesas">Preço</th><th>IPI e ST</th><th>Custo total</th><th title="Contra a entrada anterior da mesma empresa">Var.</th></tr></thead>
              <tbody>
                {vistas.map((e: CustoDaEntrada) => (
                  <tr key={chaveDaLinha(e)}>
                    <td className="acn-fcad-num">{dataCurta(e.emissao_dia)}<span className="acn-fcus-2a">nota {e.numero ?? '—'}{e.serie != null ? `/${e.serie}` : ''}</span></td>
                    <td className="acn-fcus-forn">{e.fornecedor || '—'}<span className="acn-fcus-2a">{e.empresa ? rotuloDaEmpresa(e.empresa) : 'sem empresa'}</span></td>
                    <td className="acn-fcad-num" title={`${quantidade(Number(e.quantidade))} ${e.unidade || ''} na nota × fator ${quantidade(Number(e.fator))}`}>{quantidade(e.quantidadeNossa)}</td>
                    <td className="acn-fcad-num">{reais4(e.precoUnit)}</td>
                    <td className="acn-fcad-num">{e.ipiUnit || e.stUnit ? <>{e.ipiUnit ? <span>IPI {reais4(e.ipiUnit)}</span> : null}{e.stUnit ? <span className="acn-fcus-2a">ST {reais4(e.stUnit)}</span> : null}</> : '—'}</td>
                    <td className="acn-fcad-num"><strong>{reais4(e.totalUnit)}</strong></td>
                    <td className="acn-fcad-num">{e.variacaoPct != null ? percentual(e.variacaoPct) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {custos.entradas.length > LINHAS_A_VISTA && (
            <div className="acn-fcad-rodape">
              <Botao onClick={() => setTodas(v => !v)}>{todas ? 'Mostrar só as mais novas' : `Mostrar as ${custos.entradas.length} entradas`}</Botao>
            </div>
          )}
        </>
      )}

      {resumo && resumo.entradas > 1 && <p className="acn-fcad-dica" data-testid="custo-resumo">De {dataCurta(resumo.primeira)} a {dataCurta(resumo.ultima)}: o custo foi de {reais4(resumo.menor)} a {reais4(resumo.maior)} por unidade, em {resumo.fornecedores} {resumo.fornecedores === 1 ? 'fornecedor' : 'fornecedores'}.</p>}
      {custos.semCalculo.length > 0 && <p className="acn-fcad-dica" data-testid="custo-sem-calculo">{custos.semCalculo.length} {custos.semCalculo.length === 1 ? 'linha ligada não entra' : 'linhas ligadas não entram'} na conta (sem quantidade ou sem valor, como a bonificação).</p>}
      {custos.entradas.length > 0 && (
        <p className="acn-fcad-dica">
          Custo bruto por unidade do nosso item: preço da nota − desconto + frete e outras despesas da linha, mais IPI e ST, dividido pelo fator da ligação do produto. Não abate crédito de ICMS, PIS e COFINS
          (a confirmar com a contabilidade) e não inclui o frete do CT-e. Só consulta: o cadastro não é alterado por aqui.
        </p>
      )}
    </div>
  );
}
