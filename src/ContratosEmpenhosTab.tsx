// A aba "Empenhos e entregas" da página da ata ou do contrato (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as notas de empenho (NE) que o órgão mandou, uma por linha,
// com o que pede de cada item, o prazo de entrega e a situação. A L3b (30/11/2026) acrescentou as ENTREGAS: cada empenho mostra se está entregue, parcial, nada entregue ou atrasado, e o botão
// "Entregas" abre a janela com o que falta de cada item e as entregas já feitas (o alerta de prazo é do banco e os dias antes e depois da data limite são ajustáveis desde a L5: 15 e 5 dias antes e 15 depois é só o ponto de partida; enquanto faltar entregar).
// O saldo de cada item mora na aba "Itens e saldo" e é conta de leitura sobre os empenhos ATIVOS: cancelar um empenho devolve o saldo, e a adesão (carona) tem conta própria
// (painel abaixo), contra os limites da ata, que só AVISAM. Dinheiro só com "Ver valores" (decisão de 30/11/2026). Os itens e os empenhos chegam lidos da página (uma leitura só para as duas abas).
// L4b (01/12/2026): o botão "Notas" de cada empenho leva à aba "Notas fiscais" já filtrada por ele (com a conta das notas ativas do empenho); as notas chegam lidas na mesma leitura da página.
import React, { useMemo, useState } from 'react';
import { mdiEyeOutline, mdiPencilOutline, mdiPlus, mdiReceiptTextOutline, mdiRefresh, mdiTruckDeliveryOutline } from '@mdi/js';
import { Botao, Chips, Faixa, Selo, hojeISO } from './Interface';
import { CampoRotulado } from './CampoRotulado';
import { ModalDoEmpenho } from './ContratosEmpenhoForm';
import { ModalDasEntregas } from './ContratosEntregasForm';
import { resumoDasEntregas, situacaoDaEntrega, textoDaSituacaoDeEntrega } from './ContratosEntregas';
import { dataBR, fmtReais, type Instrumento } from './ContratosAtas';
import { notasAtivasPorEmpenho, type Nota } from './ContratosNotas';
import {
  FORMAS_DO_EMPENHO, contaDaAdesao, contasDosItens, distanciaDoDia, empenhoCombinaComABusca, ordenarItens, origemDoEmpenho, proximoPrazoDosEmpenhos, qtdBR,
  resumoDasLinhasDoEmpenho, rotuloDoItem, valorDoEmpenho,
  type AvisoDoEmpenho, type Empenho, type FormaDoEmpenho, type ItemDoInstrumento,
} from './ContratosItens';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  itens: ItemDoInstrumento[];
  empenhos: Empenho[];
  /** As notas fiscais da ata (só para contar as de cada empenho no botão "Notas"). */
  notas: Nota[];
  /** A leitura disse que a pessoa vê valores (o preço do item e da linha vem junto). */
  verValores: boolean;
  podeEditar: boolean;
  carregando: boolean;
  erro: string;
  /** Relê a página (itens, empenhos e o histórico do instrumento). */
  aoRecarregar: () => void;
  /** Pula para a aba "Itens e saldo" (quando ainda não há item para empenhar). */
  aoIrParaItens: () => void;
  /** Abre a aba "Notas fiscais" já filtrada por este empenho. */
  aoVerNotas: (empenhoId: string) => void;
};

export function ContratosEmpenhosTab({ instrumento, itens, empenhos, notas, verValores, podeEditar, carregando, erro, aoRecarregar, aoIrParaItens, aoVerNotas }: Props) {
  const hoje = hojeISO();
  const [busca, setBusca] = useState('');
  const [mostrar, setMostrar] = useState<'ativos' | 'cancelados' | 'todos'>('ativos');
  const [forma, setForma] = useState<'todas' | FormaDoEmpenho>('todas');
  const [entrega, setEntrega] = useState<'todas' | 'abertas' | 'atrasadas' | 'entregues'>('todas');
  // o empenho aberto é o retrato de quando a janela abriu: o carimbo dele é o que vai ao banco, e se outra pessoa mexeu depois o banco recusa em vez de apagar o trabalho dela
  const [aberto, setAberto] = useState<Empenho | 'novo' | null>(null);
  const [aviso, setAviso] = useState<{ numero: string; avisos: AvisoDoEmpenho[] } | null>(null);
  // as entregas: só o código do empenho (a janela acompanha a leitura da página, que chega nova depois de cada gravação)
  const [entregasDe, setEntregasDe] = useState<string | null>(null);

  const ehAta = instrumento.tipo === 'ata_srp';
  const ordenados = useMemo(() => ordenarItens(itens), [itens]);
  const contas = useMemo(() => contasDosItens(ordenados, empenhos), [ordenados, empenhos]);
  const ativos = useMemo(() => empenhos.filter(e => e.situacao === 'ativo'), [empenhos]);
  const cancelados = empenhos.length - ativos.length;
  const itensNaLista = itens.filter(i => i.situacao === 'ativo').length;
  // L3b: o prazo de um empenho já todo entregue não é mais um prazo a cuidar; só entram os que ainda têm o que entregar
  const proximo = useMemo(() => proximoPrazoDosEmpenhos(empenhos, hoje, e => situacaoDaEntrega(e, hoje).aberto), [empenhos, hoje]);
  const resumoEntregas = useMemo(() => resumoDasEntregas(empenhos, hoje), [empenhos, hoje]);
  const situacoes = useMemo(() => new Map(empenhos.map(e => [e.id, situacaoDaEntrega(e, hoje)])), [empenhos, hoje]);
  const notasPorEmpenho = useMemo(() => notasAtivasPorEmpenho(notas), [notas]);
  const empenhoDasEntregas = entregasDe ? empenhos.find(e => e.id === entregasDe) ?? null : null;
  const valorDosAtivos = useMemo(() => {
    let total = 0, semPreco = 0;
    for (const e of ativos) { const v = valorDoEmpenho(e); total += v.total; semPreco += v.semPreco; }
    return { total: Math.round(total * 100) / 100, semPreco };
  }, [ativos]);
  const linhasDeAdesao = useMemo(() => (ehAta ? contaDaAdesao(instrumento, contas) : []), [ehAta, instrumento, contas]);
  const adesoesAtivas = ativos.filter(e => e.forma === 'adesao').length;

  const passaNaSituacao = (e: Empenho) => mostrar === 'todos' || (mostrar === 'ativos' ? e.situacao === 'ativo' : e.situacao === 'cancelado');
  const passaNaEntrega = (e: Empenho) => {
    if (entrega === 'todas') return true;
    const s = situacoes.get(e.id);
    return !!s && (entrega === 'abertas' ? s.aberto : entrega === 'atrasadas' ? s.atrasado : s.completo);
  };
  const visiveis = empenhos.filter(e => passaNaSituacao(e) && passaNaEntrega(e) && (forma === 'todas' || e.forma === forma) && empenhoCombinaComABusca(e, busca, itens));
  const filtrando = !!busca.trim() || mostrar !== 'ativos' || forma !== 'todas' || entrega !== 'todas';
  const contarForma = (f: FormaDoEmpenho) => empenhos.filter(e => passaNaSituacao(e) && e.forma === f).length;

  const depoisDeGravar = (avisos: AvisoDoEmpenho[], numero: string) => {
    setAberto(null);
    setAviso(avisos.length ? { numero, avisos } : null);
    aoRecarregar();
  };

  return (
    <div className="acn-ct-aba-interna">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler os itens e os empenhos ({erro}). Isso não quer dizer que não haja nenhum{empenhos.length ? '; o que aparece abaixo é da última leitura que deu certo' : ''}.</Faixa>}
      {aviso && (
        <Faixa tom="erro" acao={<Botao pequeno onClick={() => setAviso(null)}>Entendi</Botao>}>
          <strong>O empenho {aviso.numero} foi gravado, mas atenção:</strong>
          <ul className="acn-ct-avisos">{aviso.avisos.map((a, n) => <li key={`${a.codigo}-${n}`}>{a.texto}</li>)}</ul>
        </Faixa>
      )}
      {!erro && !carregando && podeEditar && !itensNaLista && (
        <Faixa tom="info" acao={<Botao pequeno onClick={aoIrParaItens}>Ir para Itens e saldo</Botao>}>
          {ehAta ? 'Esta ata ainda não tem itens' : 'Este contrato ainda não tem itens'}: cadastre os itens do edital antes de registrar um empenho, porque cada empenho pede quantidades dos itens e o saldo sai daí.
        </Faixa>
      )}

      <div className="acn-kpis" role="group" aria-label="Resumo dos empenhos">
        <div className="acn-kpi"><span className="rot">Empenhos ativos</span><span className="val acn-num">{carregando && !empenhos.length ? '…' : ativos.length}</span>
          <span className="sub">{cancelados ? `${cancelados} cancelado${cancelados === 1 ? '' : 's'}` : 'nenhum cancelado'}{adesoesAtivas ? ` · ${adesoesAtivas} de adesão` : ''}</span></div>
        <div className="acn-kpi"><span className="rot">Entregas em aberto</span><span className={'val acn-num' + (resumoEntregas.atrasados ? ' acn-txt-erro' : '')}>{carregando && !empenhos.length ? '…' : resumoEntregas.abertos}</span>
          <span className="sub">{resumoEntregas.atrasados ? `${resumoEntregas.atrasados} ${resumoEntregas.atrasados === 1 ? 'atrasada' : 'atrasadas'}: a data limite já passou` : resumoEntregas.abertos ? 'nenhuma atrasada' : resumoEntregas.completos ? 'tudo o que foi empenhado já foi entregue' : 'nenhum empenho esperando entrega'}</span></div>
        <div className="acn-kpi"><span className="rot">Próximo prazo de entrega</span><span className="val acn-num">{proximo ? dataBR(proximo.dia) : '—'}</span>
          <span className="sub">{proximo ? `${proximo.empenho.numero_ne} · ${distanciaDoDia(proximo.dia, hoje)}` : 'nenhum empenho com entrega em aberto e prazo pela frente'}</span></div>
        {verValores && <div className="acn-kpi"><span className="rot">Valor dos empenhos ativos</span><span className="val acn-num">{fmtReais(valorDosAtivos.total)}</span>
          <span className="sub">{valorDosAtivos.semPreco ? `${valorDosAtivos.semPreco} ${valorDosAtivos.semPreco === 1 ? 'linha sem preço' : 'linhas sem preço'}: o total é parcial` : 'quantidade × preço de cada linha'}</span></div>}
      </div>

      {linhasDeAdesao.length > 0 && (
        <div className="sec-card acn-ct-cartao">
          <h3 className="acn-ct-subtitulo">Adesões (carona): conta própria</h3>
          <p className="acn-ajuda">
            A adesão não gasta o saldo da ata: ela tem limite por órgão{instrumento.limite_adesao_pct !== null ? ` (${qtdBR(instrumento.limite_adesao_pct)}% do registrado)` : ' (a ata não definiu)'} e no total
            {instrumento.limite_adesoes_total_x !== null ? ` (${qtdBR(instrumento.limite_adesoes_total_x)} vezes o registrado)` : ' (a ata não definiu)'}. Passar do limite só avisa, ninguém é barrado: confirme os números com o jurídico.
          </p>
          {!instrumento.aceita_adesao && <Faixa tom="erro">Esta ata está marcada como NÃO aceita adesão, e mesmo assim há empenho de adesão registrado. Confira com quem cuida da ata.</Faixa>}
          <div className="acn-rolagem">
            <table className="acn-tabela">
              <thead><tr>
                <th scope="col">Nº</th><th scope="col">Item</th><th scope="col">Un</th><th scope="col">Registrada</th><th scope="col">Adesões (total)</th><th scope="col">Limite total</th><th scope="col">Por órgão</th>
              </tr></thead>
              <tbody>
                {linhasDeAdesao.map(l => (
                  <tr key={l.item.id} className={l.acimaDoTotal || l.orgaos.some(o => o.acima) ? 'acn-linha-alerta' : undefined}>
                    <td className="acn-num">{rotuloDoItem(l.item)}</td>
                    <td className="acn-ct-desc">{l.item.descricao}</td>
                    <td>{l.item.unidade}</td>
                    <td className="acn-num">{qtdBR(l.registrada)}</td>
                    <td className="acn-num"><span className={l.acimaDoTotal ? 'acn-txt-erro' : undefined}>{qtdBR(l.total)}</span>{l.acimaDoTotal ? <> <Selo familia="erro" ponto={false}>acima do limite</Selo></> : null}</td>
                    <td className="acn-num">{l.limiteTotal === null ? '—' : qtdBR(l.limiteTotal)}</td>
                    <td>
                      {l.orgaos.map(o => (
                        <div key={o.chave}>
                          {o.orgao || '(órgão sem nome)'}: <span className={o.acima ? 'acn-txt-erro' : undefined}>{qtdBR(o.quantidade)}</span>{o.limite !== null ? ` de ${qtdBR(o.limite)}` : ''}
                          {o.acima ? <> <Selo familia="erro" ponto={false}>acima</Selo></> : null}
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="sec-card acn-ct-filtros">
        <div className="acn-filtros" role="group" aria-label="Filtros dos empenhos">
          <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Número do empenho, órgão, item, local…" autoComplete="off" />}</CampoRotulado>
          <Chips rotulo="Mostrar" ativo={mostrar} onChange={id => setMostrar(id as 'ativos' | 'cancelados' | 'todos')}
            itens={[{ id: 'ativos', rotulo: 'Ativos', contagem: ativos.length }, { id: 'cancelados', rotulo: 'Cancelados', contagem: cancelados }, { id: 'todos', rotulo: 'Todos', contagem: empenhos.length }]} />
          {ehAta && (
            <Chips rotulo="Origem" ativo={forma} onChange={id => setForma(id as 'todas' | FormaDoEmpenho)}
              itens={[{ id: 'todas', rotulo: 'Todas' }, ...FORMAS_DO_EMPENHO.map(f => ({ id: f.valor, rotulo: f.rotulo, contagem: contarForma(f.valor), titulo: f.ajuda }))]} />
          )}
          <Chips rotulo="Entrega" ativo={entrega} onChange={id => setEntrega(id as 'todas' | 'abertas' | 'atrasadas' | 'entregues')}
            itens={[
              { id: 'todas', rotulo: 'Todas' },
              { id: 'abertas', rotulo: 'Em aberto', contagem: resumoEntregas.abertos, titulo: 'Empenhos ativos com item ainda por entregar' },
              { id: 'atrasadas', rotulo: 'Atrasadas', contagem: resumoEntregas.atrasados, titulo: 'Em aberto e com a data limite já passada' },
              { id: 'entregues', rotulo: 'Entregues', contagem: resumoEntregas.completos, titulo: 'Empenhos ativos com tudo entregue' },
            ]} />
          {filtrando && <Botao pequeno variante="discreto" onClick={() => { setBusca(''); setMostrar('ativos'); setForma('todas'); setEntrega('todas'); }}>Limpar filtros</Botao>}
          <div className="acn-ct-barra-acoes">
            <Botao pequeno variante="discreto" icone={mdiRefresh} onClick={aoRecarregar} title="Ler os empenhos de novo" aria-label="Ler os empenhos de novo" />
            {podeEditar && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setAberto('novo')} disabled={!itensNaLista}
              title={itensNaLista ? 'Registrar uma nota de empenho' : 'Cadastre os itens antes de registrar um empenho'}>Registrar empenho</Botao>}
          </div>
        </div>
      </div>

      <div className="sec-card acn-ct-cartao">
        <p className="acn-ajuda acn-ct-contagem" role="status">{visiveis.length} {visiveis.length === 1 ? 'empenho' : 'empenhos'}{filtrando ? ` de ${empenhos.length}` : ''}</p>
        {carregando && !empenhos.length ? <div className="acn-empty">Carregando...</div>
          : !visiveis.length ? (
            <div className="acn-empty">
              {erro ? 'Não foi possível ler os empenhos (veja o aviso acima).'
                : !empenhos.length ? 'Nenhum empenho registrado ainda. Quando o órgão mandar a nota de empenho (NE), registre aqui para o sistema controlar o saldo de cada item.'
                : 'Nenhum empenho com os filtros de agora.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr>
                  <th scope="col">Empenho (NE)</th>
                  <th scope="col">{ehAta ? 'Origem' : 'Órgão'}</th>
                  <th scope="col" title="Número do item: quantidade pedida">Itens</th>
                  <th scope="col">Recebido em</th>
                  <th scope="col">Data limite</th>
                  <th scope="col" title="Se o que o empenho pediu já foi entregue">Entrega</th>
                  {verValores && <th scope="col">Valor</th>}
                  <th scope="col">Situação</th>
                  <th scope="col">Ações</th>
                </tr></thead>
                <tbody>
                  {visiveis.map(e => {
                    const cancelado = e.situacao === 'cancelado';
                    const v = verValores ? valorDoEmpenho(e) : null;
                    const s = situacoes.get(e.id);
                    const textoEntrega = s ? textoDaSituacaoDeEntrega(e, s) : null;
                    return (
                      <tr key={e.id} className={cancelado ? 'acn-ct-retirado' : undefined}>
                        <td><strong>{e.numero_ne}</strong>{e.data_emissao ? <div className="acn-ajuda">emitido em {dataBR(e.data_emissao)}</div> : null}</td>
                        <td>{ehAta ? origemDoEmpenho(e) : (e.orgao || instrumento.orgao_gerenciador || '—')}</td>
                        <td className="acn-ct-desc" title={e.linhas.map(l => { const i = itens.find(x => x.id === l.item_id); return i ? `${rotuloDoItem(i)} · ${i.descricao}: ${qtdBR(l.quantidade)} ${i.unidade}` : `?: ${qtdBR(l.quantidade)}`; }).join('\n')}>
                          {resumoDasLinhasDoEmpenho(e, itens)}
                        </td>
                        <td className="acn-num">{dataBR(e.recebida_em)}</td>
                        <td className="acn-num">{dataBR(e.data_limite)}{!cancelado && e.data_limite && s?.aberto ? <div className="acn-ajuda">{distanciaDoDia(e.data_limite, hoje)}</div> : null}</td>
                        <td className="acn-ct-entrega-celula">{textoEntrega ? <><Selo familia={textoEntrega.familia}>{textoEntrega.selo}</Selo><div className="acn-ajuda">{textoEntrega.detalhe}</div></> : '—'}</td>
                        {verValores && v && <td className="acn-num">{fmtReais(v.total)}{v.semPreco ? <div className="acn-ajuda">parcial</div> : null}</td>}
                        <td>{cancelado ? <Selo familia="neutro">Cancelado</Selo> : <Selo familia="ok">Ativo</Selo>}</td>
                        <td>
                          <div className="acn-ct-acoes-linha">
                            <Botao pequeno variante="discreto" icone={cancelado || !podeEditar ? mdiEyeOutline : mdiPencilOutline} onClick={() => setAberto(e)}
                              title={cancelado || !podeEditar ? `Ver o empenho ${e.numero_ne}` : `Abrir o empenho ${e.numero_ne}`}>{cancelado || !podeEditar ? 'Ver' : 'Abrir'}</Botao>
                            {!cancelado && <Botao pequeno variante="discreto" icone={mdiTruckDeliveryOutline} onClick={() => setEntregasDe(e.id)}
                              title={`Ver e registrar as entregas do empenho ${e.numero_ne}`}>Entregas{s && s.entregasAtivas ? ` (${s.entregasAtivas})` : ''}</Botao>}
                            {!cancelado && <Botao pequeno variante="discreto" icone={mdiReceiptTextOutline} onClick={() => aoVerNotas(e.id)}
                              title={`Ver e lançar as notas fiscais do empenho ${e.numero_ne}`}>Notas{notasPorEmpenho.get(e.id) ? ` (${notasPorEmpenho.get(e.id)})` : ''}</Botao>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        <p className="acn-ajuda">A data limite é a que o órgão deu para entregar. Registre cada entrega no botão "Entregas" da linha: enquanto faltar entregar algum item, o sistema avisa o perfil Licitações e o responsável pela ata antes da data limite e segue avisando por alguns dias depois dela, no painel Avisos e no Calendário. Quantos dias antes e depois: no cartão "Quando o sistema avisa", na lista de Contratos e Atas.</p>
      </div>

      {aberto && (
        <ModalDoEmpenho instrumento={instrumento} itens={itens} empenhos={empenhos} empenho={aberto === 'novo' ? null : aberto} verValores={verValores} podeEditar={podeEditar} notas={notas}
          aoConcluir={depoisDeGravar} aoAtualizarSaldos={aoRecarregar} aoReler={() => { setAberto(null); aoRecarregar(); }} aoFechar={() => setAberto(null)}
          aoVerEntregas={aberto === 'novo' ? undefined : () => { const id = aberto.id; setAberto(null); setEntregasDe(id); }}
          aoVerNotas={aberto === 'novo' ? undefined : () => { const id = aberto.id; setAberto(null); aoVerNotas(id); }} />
      )}
      {empenhoDasEntregas && (
        <ModalDasEntregas instrumento={instrumento} itens={itens} empenho={empenhoDasEntregas} podeEditar={podeEditar} notas={notas} aoRecarregar={aoRecarregar} aoFechar={() => setEntregasDe(null)} />
      )}
    </div>
  );
}
