// A aba "Notas fiscais" da página da ata ou do contrato (L4b, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): as notas fiscais lançadas à mão contra cada empenho, com o pagamento acompanhado
// (pagamento previsto até, pago em e valor recebido) e o PDF e o XML de cada uma. A situação do pagamento (A receber, Atrasada, Paga) é derivada das datas: aqui só aparece como selo e filtro,
// (o aviso de pagamento atrasado, UM por ata no painel Avisos e sem valores, nasceu na L5, em 01/12/2026: mora em ContratosAvisos.ts e na rotina do banco, não aqui). Dinheiro só com "Ver valores" (desde a L4c, em 01/12/2026, também o PDF e o XML da nota, que trazem o valor). As notas chegam lidas da página (uma leitura só para todas as abas) e a
// janela de cada uma (lançar, ver, corrigir, registrar o pagamento e cancelar) mora aqui. Nada se apaga: a nota errada se cancela, com motivo, e o número dela fica livre.
import React, { useMemo, useState } from 'react';
import { mdiCashCheck, mdiEyeOutline, mdiFileCodeOutline, mdiFilePdfBox, mdiPencilOutline, mdiPlus, mdiRefresh } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import Icone from './Icone';
import { CampoRotulado } from './CampoRotulado';
import { LinkDeArquivo, GrupoDeArquivos } from './ArquivoPrivadoTela';
import { ModalDaNota } from './ContratosNotasForm';
import { dataBR, fmtReais, type Instrumento } from './ContratosAtas';
import { valorDoEmpenho, type Empenho } from './ContratosItens';
import {
  FILTROS_DE_PAGAMENTO, motivoQueNaoLancaNota, nomeDaNota, notaCombinaComABusca, ordenarNotas, passaNoFiltroDeNotas, resumoDasNotas, textoDoPagamento,
  type AvisoDaNota, type FiltroDePagamento, type MostrarNotas, type Nota,
} from './ContratosNotas';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  empenhos: Empenho[];
  notas: Nota[];
  /** A leitura disse que a pessoa vê valores (o valor da nota e o recebido vêm junto). */
  verValores: boolean;
  podeEditar: boolean;
  carregando: boolean;
  erro: string;
  /** A página já leu os empenhos e as notas: sem isso não se lança nota (a janela precisa dos empenhos e das entregas). */
  pronto: boolean;
  /** O empenho escolhido no filtro (vazio = todos): o botão "Notas" de um empenho abre a aba já filtrada. */
  empenhoFiltro: string;
  aoMudarEmpenhoFiltro: (id: string) => void;
  /** Relê a página (itens, empenhos, aditivos, notas e o histórico do instrumento). */
  aoRecarregar: () => void;
};

export function ContratosNotasTab({ instrumento, empenhos, notas, verValores, podeEditar, carregando, erro, pronto, empenhoFiltro, aoMudarEmpenhoFiltro, aoRecarregar }: Props) {
  const hoje = hojeISO();
  const [busca, setBusca] = useState('');
  const [mostrar, setMostrar] = useState<MostrarNotas>('ativas');
  const [pagamento, setPagamento] = useState<FiltroDePagamento>('todos');
  // a nota aberta é o retrato de quando a janela abriu: o carimbo dela é o que vai ao banco, e se outra pessoa mexeu depois o banco recusa em vez de apagar o trabalho dela
  const [aberto, setAberto] = useState<{ nota: Nota | null; foco: '' | 'pagamento'; empenho: string } | null>(null);
  const [aviso, setAviso] = useState<{ nome: string; avisos: AvisoDaNota[] } | null>(null);

  const ehAta = instrumento.tipo === 'ata_srp';
  const resumo = useMemo(() => resumoDasNotas(notas, hoje), [notas, hoje]);
  const ordenadas = useMemo(() => ordenarNotas(notas), [notas]);
  const empenhoPorId = useMemo(() => new Map(empenhos.map(e => [e.id, e])), [empenhos]);
  // o filtro guarda só o código: se o empenho sumiu da leitura, vale como "todos" (a lista nunca fica vazia por causa de um filtro que ninguém vê)
  const filtroDeEmpenho = empenhoFiltro && empenhoPorId.has(empenhoFiltro) ? empenhoFiltro : '';
  const valorEmpenhado = useMemo(() => {
    let total = 0;
    for (const e of empenhos) if (e.situacao === 'ativo') total += valorDoEmpenho(e).total;
    return Math.round(total * 100) / 100;
  }, [empenhos]);
  const semEmpenho = motivoQueNaoLancaNota(empenhos);
  // sem leitura os números não afirmam zero nem "nenhuma": "…" enquanto lê e "—" quando a leitura falhou e não há nada da última que deu certo (leitura recusada nunca vale como "vazio")
  const semLeitura = !!erro && !notas.length;
  const lido = (!carregando && !semLeitura) || notas.length > 0;
  const marca = semLeitura ? '—' : '…';
  const subSemLeitura = semLeitura ? 'sem leitura' : 'lendo…';

  const passaNoEmpenho = (n: Nota) => !filtroDeEmpenho || n.empenho_id === filtroDeEmpenho;
  const visiveis = ordenadas.filter(n => passaNoEmpenho(n) && passaNoFiltroDeNotas(n, mostrar, pagamento, hoje) && notaCombinaComABusca(n, busca, empenhos));
  const filtrando = !!busca.trim() || !!filtroDeEmpenho || mostrar !== 'ativas' || pagamento !== 'todos';
  const contar = (f: FiltroDePagamento) => notas.filter(n => passaNoEmpenho(n) && passaNoFiltroDeNotas(n, mostrar, f, hoje)).length;
  const contarMostrar = (m: MostrarNotas) => notas.filter(n => passaNoEmpenho(n) && passaNoFiltroDeNotas(n, m, 'todos', hoje)).length;

  const depoisDeGravar = (avisos: AvisoDaNota[], nome: string) => {
    setAberto(null);
    setAviso(avisos.length ? { nome, avisos } : null);
    aoRecarregar();
  };
  const porcento = valorEmpenhado > 0 ? Math.round((resumo.faturado / valorEmpenhado) * 100) : null;

  return (
    <div className="acn-ct-aba-interna">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler as notas fiscais ({erro}). Isso não quer dizer que não haja nenhuma{notas.length ? '; o que aparece abaixo é da última leitura que deu certo' : ''}.</Faixa>}
      {aviso && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAviso(null)}>Entendi</Botao>}>
          <strong>{aviso.nome} foi gravada, mas atenção:</strong>
          <ul className="acn-ct-avisos">{aviso.avisos.map((a, n) => <li key={`${a.codigo}-${n}`}>{a.texto}</li>)}</ul>
        </Faixa>
      )}
      {!erro && !carregando && pronto && podeEditar && semEmpenho && <Faixa tom="info">{semEmpenho}</Faixa>}

      <div className="acn-kpis" role="group" aria-label="Resumo das notas fiscais">
        <div className="acn-kpi"><span className="rot">Notas ativas</span><span className="val acn-num">{!lido ? marca : resumo.ativas}</span>
          <span className="sub">{!lido ? subSemLeitura : resumo.canceladas ? `${resumo.canceladas} cancelada${resumo.canceladas === 1 ? '' : 's'}` : 'nenhuma cancelada'}</span></div>
        <div className="acn-kpi"><span className="rot">A receber</span><span className={'val acn-num' + (lido && resumo.atrasadas ? ' acn-txt-erro' : '')}>{!lido ? marca : resumo.aReceber}</span>
          <span className="sub">
            {!lido ? subSemLeitura
              : resumo.atrasadas ? `${resumo.atrasadas} ${resumo.atrasadas === 1 ? 'atrasada' : 'atrasadas'}: o pagamento previsto já passou`
              : resumo.aReceber ? (resumo.proxima ? `nenhuma atrasada · a próxima vence em ${dataBR(resumo.proxima.dia)}` : 'nenhuma atrasada')
              : resumo.pagas ? 'tudo o que foi faturado já foi pago' : 'nenhuma nota esperando pagamento'}
            {lido && verValores && resumo.aReceber > 0 ? ` · ${fmtReais(resumo.faltaReceber)}${resumo.atrasadas ? ` (${fmtReais(resumo.atrasado)} atrasados)` : ''}` : ''}
          </span></div>
        <div className="acn-kpi"><span className="rot">Pagas</span><span className="val acn-num">{!lido ? marca : resumo.pagas}</span>
          <span className="sub">{!lido ? subSemLeitura : verValores ? (resumo.pagas ? `recebido ${fmtReais(resumo.recebido)}` : 'nenhum pagamento registrado ainda') : 'com o dia do pagamento registrado'}</span></div>
        {verValores && <div className="acn-kpi"><span className="rot">Faturado</span><span className="val acn-num">{!lido ? marca : fmtReais(resumo.faturado)}</span>
          <span className="sub">{!lido ? subSemLeitura : <>{valorEmpenhado > 0 ? `de ${fmtReais(valorEmpenhado)} empenhados${porcento !== null ? ` (${porcento}%)` : ''}` : 'empenhos sem preço: sem base para comparar'}{resumo.semValor ? ` · ${resumo.semValor} ${resumo.semValor === 1 ? 'nota sem valor' : 'notas sem valor'}: o total é parcial` : ''}</>}</span></div>}
      </div>

      <div className="sec-card acn-ct-filtros">
        <div className="acn-filtros" role="group" aria-label="Filtros das notas fiscais">
          <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder={verValores ? 'Número, série, empenho, observação, arquivo…' : 'Número, série, empenho, observação…'} autoComplete="off" />}</CampoRotulado>
          <CampoRotulado rotulo="Empenho">{id => (
            <select id={id} className="acn-input" value={filtroDeEmpenho} onChange={e => aoMudarEmpenhoFiltro(e.target.value)}>
              <option value="">Todos os empenhos</option>
              {empenhos.map(e => <option key={e.id} value={e.id}>{e.numero_ne}{e.situacao === 'cancelado' ? ' (cancelado)' : ''}</option>)}
            </select>
          )}</CampoRotulado>
          <Chips rotulo="Mostrar" ativo={mostrar} onChange={id => setMostrar(id as MostrarNotas)}
            itens={[{ id: 'ativas', rotulo: 'Ativas', contagem: contarMostrar('ativas') }, { id: 'canceladas', rotulo: 'Canceladas', contagem: contarMostrar('canceladas') }, { id: 'todas', rotulo: 'Todas', contagem: contarMostrar('todas') }]} />
          <Chips rotulo="Pagamento" ativo={pagamento} onChange={id => setPagamento(id as FiltroDePagamento)}
            itens={FILTROS_DE_PAGAMENTO.map(f => ({ id: f.id, rotulo: f.rotulo, titulo: f.ajuda, ...(f.id === 'todos' ? {} : { contagem: contar(f.id) }) }))} />
          {filtrando && <Botao pequeno variante="discreto" onClick={() => { setBusca(''); setMostrar('ativas'); setPagamento('todos'); aoMudarEmpenhoFiltro(''); }}>Limpar filtros</Botao>}
          <div className="acn-ct-barra-acoes">
            <Botao pequeno variante="discreto" icone={mdiRefresh} onClick={aoRecarregar} title="Ler as notas de novo" aria-label="Ler as notas de novo" />
            {podeEditar && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setAberto({ nota: null, foco: '', empenho: filtroDeEmpenho })} disabled={!pronto || !!semEmpenho}
              title={!pronto ? 'Espere a leitura da página (ou use "Tentar de novo")' : semEmpenho || 'Lançar uma nota fiscal contra um empenho'}>Lançar nota</Botao>}
          </div>
        </div>
      </div>

      <div className="sec-card acn-ct-cartao">
        <p className="acn-ajuda acn-ct-contagem" role="status">{visiveis.length} {visiveis.length === 1 ? 'nota' : 'notas'}{filtrando ? ` de ${notas.length}` : ''}</p>
        {carregando && !notas.length ? <div className="acn-empty">Carregando...</div>
          : !visiveis.length ? (
            <div className="acn-empty">
              {erro ? 'Não foi possível ler as notas (veja o aviso acima).'
                : !notas.length ? `Nenhuma nota fiscal lançada ainda. Quando ${ehAta ? 'a ata' : 'o contrato'} gerar uma nota fiscal, lance aqui contra o empenho dela para acompanhar o pagamento.`
                : 'Nenhuma nota com os filtros de agora.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <GrupoDeArquivos zip="Notas do contrato">
              <table className="acn-tabela">
                <thead><tr>
                  <th scope="col">Nota</th>
                  <th scope="col">Empenho</th>
                  <th scope="col">Emissão</th>
                  {verValores && <th scope="col">Valor</th>}
                  <th scope="col" title="Se o órgão já pagou: a situação vem das datas de pagamento previsto e de pagamento">Pagamento</th>
                  {verValores && <th scope="col" title="O PDF e o XML da nota trazem o valor: só quem tem a caixa &quot;Ver valores&quot; os vê">Arquivos</th>}
                  <th scope="col">Ações</th>
                </tr></thead>
                <tbody>
                  {visiveis.map(n => {
                    const cancelada = n.situacao === 'cancelada';
                    const e = empenhoPorId.get(n.empenho_id);
                    const g = n.entrega_id && e ? e.entregas.find(x => x.id === n.entrega_id) : undefined;
                    const p = textoDoPagamento(n, hoje);
                    const recebidoDiferente = !cancelada && n.pago_em && n.valor_pago !== null && n.valor_pago !== undefined && n.valor_total !== null && n.valor_total !== undefined && n.valor_pago !== n.valor_total;
                    return (
                      <tr key={n.id} className={cancelada ? 'acn-ct-retirado' : undefined}>
                        <td><strong>{n.numero}</strong>{n.serie ? <span className="acn-ajuda"> · série {n.serie}</span> : null}<div className="acn-ajuda">{n.empresa}</div></td>
                        <td>{e ? e.numero_ne : '?'}{g ? <div className="acn-ajuda">Entrega {g.numero}</div> : null}</td>
                        <td className="acn-num">{dataBR(n.data_emissao)}</td>
                        {verValores && <td className="acn-num">{n.valor_total === null || n.valor_total === undefined ? '—' : fmtReais(n.valor_total)}
                          {recebidoDiferente ? <div className="acn-ajuda">recebido {fmtReais(n.valor_pago)}</div> : null}</td>}
                        <td className="acn-ct-entrega-celula"><Selo familia={p.familia} title={cancelada ? n.motivo_cancelamento || undefined : undefined}>{p.selo}</Selo>{p.detalhe ? <div className="acn-ajuda">{p.detalhe}</div> : null}</td>
                        {verValores && (
                          <td>
                            <div className="acn-ct-nota-arquivos">
                              {n.pdf_arquivo ? <LinkDeArquivo nome={n.pdf_nome || `NF ${n.numero}`} valor={n.pdf_arquivo} className="acn-lic-link-info" title={n.pdf_nome || 'PDF da nota'}><Icone path={mdiFilePdfBox} size={14} />PDF</LinkDeArquivo> : null}
                              {n.xml_arquivo ? <LinkDeArquivo nome={n.xml_nome || `NF ${n.numero}`} valor={n.xml_arquivo} className="acn-lic-link-info" title={n.xml_nome || 'XML da nota'}><Icone path={mdiFileCodeOutline} size={14} />XML</LinkDeArquivo> : null}
                              {!n.pdf_arquivo && !n.xml_arquivo ? '—' : null}
                            </div>
                          </td>
                        )}
                        <td>
                          <div className="acn-ct-acoes-linha">
                            <Botao pequeno variante="discreto" icone={cancelada || !podeEditar ? mdiEyeOutline : mdiPencilOutline} onClick={() => setAberto({ nota: n, foco: '', empenho: '' })}
                              title={cancelada || !podeEditar ? `Ver a ${nomeDaNota(n).toLowerCase()}` : `Abrir a ${nomeDaNota(n).toLowerCase()}`}>{cancelada || !podeEditar ? 'Ver' : 'Abrir'}</Botao>
                            {podeEditar && !cancelada && !n.pago_em && <Botao pequeno variante="discreto" icone={mdiCashCheck} onClick={() => setAberto({ nota: n, foco: 'pagamento', empenho: '' })}
                              title={`Registrar o pagamento da ${nomeDaNota(n).toLowerCase()}`}>Pagamento</Botao>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </GrupoDeArquivos>
            </div>
          )}
        <p className="acn-ajuda">A situação do pagamento vem das datas: a nota com o dia do pagamento registrado está paga; sem ele, fica a receber, e atrasada quando o "pagamento previsto até" já passou.
          Quando há nota atrasada, o sistema manda UM aviso por ata ou contrato, no painel Avisos (de segunda a sexta, às 8h), com a lista das notas e sem valores: ele some quando o pagamento é registrado. Para desfazer uma nota lançada por engano, cancele-a (com motivo): o número dela fica livre e a linha continua guardada.
          {!verValores ? ' O valor da nota, o valor recebido e o PDF e o XML dela mostram dinheiro: só quem tem a caixa "Ver valores" os vê.' : ''}</p>
      </div>

      {aberto && (
        <ModalDaNota instrumento={instrumento} empenhos={empenhos} notas={notas} nota={aberto.nota} empenhoInicial={aberto.empenho} foco={aberto.foco} verValores={verValores} podeEditar={podeEditar}
          aoConcluir={depoisDeGravar} aoAtualizar={aoRecarregar} aoReler={() => { setAberto(null); aoRecarregar(); }} aoFechar={() => setAberto(null)} />
      )}
    </div>
  );
}
