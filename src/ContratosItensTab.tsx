// A aba "Itens e saldo" da página da ata ou do contrato (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): o que a ata registrou (ou o contrato contratou), item a item, e quanto
// de cada um já foi empenhado e quanto ainda resta. O saldo é conta de leitura sobre os empenhos ATIVOS (o cancelado devolve o saldo); a adesão (carona) fica à parte, porque não gasta o saldo.
// Dinheiro só com "Ver valores" (decisão de 30/11/2026): sem a permissão ficam as quantidades. Os itens e os empenhos chegam lidos da página (uma leitura só para as duas abas).
// L3b (30/11/2026): a coluna "Entregue" diz quanto de cada item as entregas já levaram (de todos os empenhos ativos) e, embaixo, quanto do que foi empenhado ainda falta entregar.
// L4a (30/11/2026): o aditivo de quantidade MEXE na quantidade registrada, então a coluna "Registrada" já mostra a quantidade de agora e, embaixo, o que veio do edital e o que os aditivos mudaram.
import React, { useMemo, useRef, useState } from 'react';
import { mdiArrowDown, mdiPencilOutline, mdiPlaylistPlus, mdiPlus, mdiRefresh } from '@mdi/js';
import { Botao, Chips, Faixa, Selo } from './Interface';
import { CampoRotulado } from './CampoRotulado';
import { mostrarAviso } from './Feedback';
import { fmtReais, type Instrumento } from './ContratosAtas';
import { ModalColarItens, ModalDoItem, type ColagemInicial } from './ContratosItensForm';
import { lerItensDaFormacao } from './ContratosItensDados';
import { entregasPorItem } from './ContratosEntregas';
import { aditivosPorItem, textoDosAditivosDoItem, type Aditivo } from './ContratosAditivos';
import {
  contasDosItens, itemCombinaComABusca, ordenarItens, qtdBR, resumoDoSaldo, textoDoResumoDeSaldo, valorRegistrado,
  type Empenho, type ItemDoInstrumento,
} from './ContratosItens';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  itens: ItemDoInstrumento[];
  empenhos: Empenho[];
  /** Os aditivos da ata (ativos e cancelados): só os de quantidade ativos aparecem embaixo da quantidade registrada. */
  aditivos: Aditivo[];
  /** A leitura disse que a pessoa vê valores (o preço do item vem junto). */
  verValores: boolean;
  podeEditar: boolean;
  carregando: boolean;
  erro: string;
  /** Relê a página (itens, empenhos e o histórico do instrumento). */
  aoRecarregar: () => void;
};

export function ContratosItensTab({ instrumento, itens, empenhos, aditivos, verValores, podeEditar, carregando, erro, aoRecarregar }: Props) {
  const [busca, setBusca] = useState('');
  const [mostrar, setMostrar] = useState<'ativos' | 'retirados' | 'todos'>('ativos');
  const [itemAberto, setItemAberto] = useState<ItemDoInstrumento | 'novo' | null>(null);
  const [colando, setColando] = useState(false);
  // 01/12/2026 (pedido do setor): "Puxar da formação de preço" lê a formação ligada à licitação e abre a janela da colagem já com os itens do edital (`daFormacao` = as linhas e de onde vieram)
  const [daFormacao, setDaFormacao] = useState<ColagemInicial | null>(null);
  const [lendoFormacao, setLendoFormacao] = useState(false);
  const emAcao = useRef(false);   // dois cliques seguidos no mesmo instante: o estado só muda depois do desenho

  const ordenados = useMemo(() => ordenarItens(itens), [itens]);
  const contas = useMemo(() => contasDosItens(ordenados, empenhos), [ordenados, empenhos]);
  const resumo = useMemo(() => resumoDoSaldo(contas, empenhos), [contas, empenhos]);
  const entregas = useMemo(() => entregasPorItem(empenhos), [empenhos]);
  const dosAditivos = useMemo(() => aditivosPorItem(aditivos), [aditivos]);
  const texto = textoDoResumoDeSaldo(resumo);
  const registrado = useMemo(() => valorRegistrado(itens), [itens]);
  const ativos = itens.filter(i => i.situacao === 'ativo').length;
  const retirados = itens.length - ativos;
  const ehAta = instrumento.tipo === 'ata_srp';
  const temAdesao = contas.some(c => c.adesao > 0);
  const visiveis = contas.filter(c => (mostrar === 'todos' || (mostrar === 'ativos' ? c.item.situacao === 'ativo' : c.item.situacao === 'retirado')) && itemCombinaComABusca(c.item, busca));
  const filtrando = !!busca.trim() || mostrar !== 'ativos';
  const empenhadaDe = (id: string) => contas.find(c => c.item.id === id)?.empenhada ?? 0;

  const depoisDeGravar = () => { setItemAberto(null); setColando(false); setDaFormacao(null); aoRecarregar(); };

  /** Lê a formação de preço da licitação e abre a janela da colagem já com os itens do edital; nada é gravado até a pessoa conferir e adicionar (a leitura que falha avisa em vermelho e não abre nada). */
  const puxarDaFormacao = async () => {
    if (emAcao.current) return;
    emAcao.current = true; setLendoFormacao(true);
    try {
      const r = await lerItensDaFormacao(instrumento.licitacao_id);
      if (!r.ok) { mostrarAviso(r.erro, r.tom); return; }
      setDaFormacao({
        titulo: 'Puxar da formação de preço',
        frase: `Itens lidos da ${r.origem}. A quantidade de cada item é a que a formação tem (1, quando ela não diz): confira com o edital.`,
        texto: r.texto,
        aviso: ativos ? `${ehAta ? 'Esta ata' : 'Este contrato'} já tem ${ativos} ${ativos === 1 ? 'item' : 'itens'} na lista: os da formação serão ACRESCENTADOS, sem trocar nem apagar nenhum. Se o edital já foi cadastrado, não precisa puxar.` : undefined,
      });
    } finally { emAcao.current = false; setLendoFormacao(false); }
  };

  return (
    <div className="acn-ct-aba-interna">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler os itens e os empenhos ({erro}). Isso não quer dizer que não haja nenhum{itens.length ? '; o que aparece abaixo é da última leitura que deu certo' : ''}.</Faixa>}

      <div className="acn-kpis" role="group" aria-label="Resumo dos itens">
        <div className="acn-kpi"><span className="rot">Itens na lista</span><span className="val acn-num">{carregando && !itens.length ? '…' : ativos}</span><span className="sub">{retirados ? `${retirados} retirado${retirados === 1 ? '' : 's'} da lista` : ehAta ? 'registrados na ata' : 'contratados'}</span></div>
        <div className="acn-kpi"><span className="rot">Saldo esgotado</span><span className="val acn-num">{carregando && !itens.length ? '…' : resumo.esgotados}</span><span className="sub">{resumo.itens ? `de ${resumo.itens} ${resumo.itens === 1 ? 'item' : 'itens'}` : 'sem itens'}</span></div>
        <div className="acn-kpi"><span className="rot">{texto.percentual === null ? 'Empenhos ativos' : 'Já empenhado'}</span>
          <span className="val acn-num">{carregando && !itens.length ? '…' : texto.percentual === null ? resumo.empenhos : `${texto.percentual}%`}</span>
          <span className="sub">{texto.vazio ? 'cadastre os itens para ver o saldo' : texto.detalhe}</span></div>
        {verValores && <div className="acn-kpi"><span className="rot">Valor registrado</span><span className="val acn-num">{fmtReais(registrado.total)}</span><span className="sub">{registrado.semPreco ? `${registrado.semPreco} ${registrado.semPreco === 1 ? 'item sem preço' : 'itens sem preço'}: o total é parcial` : 'quantidade × preço de cada item'}</span></div>}
      </div>

      <div className="sec-card acn-ct-filtros">
        <div className="acn-filtros" role="group" aria-label="Filtros dos itens">
          <CampoRotulado rotulo="Buscar" className="acn-ct-campo-busca">{id => <input id={id} type="search" className="acn-input acn-ct-busca" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Número ou descrição do item…" autoComplete="off" />}</CampoRotulado>
          <Chips rotulo="Mostrar" ativo={mostrar} onChange={id => setMostrar(id as 'ativos' | 'retirados' | 'todos')}
            itens={[{ id: 'ativos', rotulo: 'Na lista', contagem: ativos }, { id: 'retirados', rotulo: 'Retirados', contagem: retirados }, { id: 'todos', rotulo: 'Todos', contagem: itens.length }]} />
          {filtrando && <Botao pequeno variante="discreto" onClick={() => { setBusca(''); setMostrar('ativos'); }}>Limpar filtros</Botao>}
          <div className="acn-ct-barra-acoes">
            <Botao pequeno variante="discreto" icone={mdiRefresh} onClick={aoRecarregar} title="Ler os itens de novo" aria-label="Ler os itens de novo" />
            {podeEditar && <Botao pequeno icone={mdiArrowDown} onClick={puxarDaFormacao} disabled={lendoFormacao || carregando} title="Traz os itens do edital da formação de preço ligada a esta licitação, para você conferir antes de adicionar">{lendoFormacao ? 'Lendo a formação…' : 'Puxar da formação de preço'}</Botao>}
            {podeEditar && <Botao pequeno icone={mdiPlaylistPlus} onClick={() => setColando(true)}>Colar lista de itens</Botao>}
            {podeEditar && <Botao pequeno variante="primario" icone={mdiPlus} onClick={() => setItemAberto('novo')}>Adicionar item</Botao>}
          </div>
        </div>
      </div>

      <div className="sec-card acn-ct-cartao">
        <p className="acn-ajuda acn-ct-contagem" role="status">{visiveis.length} {visiveis.length === 1 ? 'item' : 'itens'}{filtrando ? ` de ${itens.length}` : ''}</p>
        {carregando && !itens.length ? <div className="acn-empty">Carregando...</div>
          : !visiveis.length ? (
            <div className="acn-empty">
              {erro ? 'Não foi possível ler os itens (veja o aviso acima).'
                : !itens.length ? `${ehAta ? 'Esta ata ainda não tem itens' : 'Este contrato ainda não tem itens'}. Cadastre os itens do edital para o sistema calcular o saldo e aceitar empenhos.`
                : 'Nenhum item com os filtros de agora.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr>
                  <th scope="col">Nº</th><th scope="col">Descrição</th><th scope="col">Un</th>
                  <th scope="col">{ehAta ? 'Registrada' : 'Contratada'}</th><th scope="col">Empenhada</th><th scope="col">Saldo</th>
                  {ehAta && temAdesao && <th scope="col" title="O que as adesões (carona) pediram: não gasta o saldo da ata">Adesão</th>}
                  <th scope="col" title="O que as entregas já levaram do item, somando os empenhos ativos; embaixo, o que ainda falta entregar do que foi empenhado">Entregue</th>
                  {verValores && <th scope="col">Valor unit.</th>}
                  <th scope="col">Situação</th>
                  {podeEditar && <th scope="col">Ações</th>}
                </tr></thead>
                <tbody>
                  {visiveis.map(c => {
                    const i = c.item;
                    const retirado = i.situacao === 'retirado';
                    return (
                      <tr key={i.id} className={retirado ? 'acn-ct-retirado' : undefined}>
                        <td className="acn-num">{i.numero || i.ordem}</td>
                        <td className="acn-ct-desc">{i.descricao}{i.observacao ? <div className="acn-ajuda">{i.observacao}</div> : null}</td>
                        <td>{i.unidade}</td>
                        <td className="acn-num">{qtdBR(c.registrada)}{(() => {
                          const dos = textoDosAditivosDoItem(c.registrada, dosAditivos[i.id]);
                          return dos ? <div className="acn-ajuda">{dos}</div> : null;
                        })()}</td>
                        <td className="acn-num">{qtdBR(c.empenhada)}</td>
                        <td className="acn-num">
                          <span className={c.saldo < 0 ? 'acn-txt-erro' : undefined}>{qtdBR(c.saldo)}</span>
                          {!retirado && c.saldo <= 0 && c.registrada > 0 ? <> <Selo familia="neutro" ponto={false}>Esgotado</Selo></> : null}
                        </td>
                        {ehAta && temAdesao && <td className="acn-num">{c.adesao > 0 ? qtdBR(c.adesao) : '—'}</td>}
                        <td className="acn-num">
                          {(() => {
                            const e = entregas.get(i.id);
                            if (!e) return '—';
                            return <>{qtdBR(e.entregue)}{e.aEntregar > 0 && <div className="acn-ajuda">faltam {qtdBR(e.aEntregar)}</div>}</>;
                          })()}
                        </td>
                        {verValores && <td className="acn-num">{i.valor_unitario === undefined || i.valor_unitario === null ? '—' : fmtReais(i.valor_unitario)}</td>}
                        <td>{retirado ? <Selo familia="neutro">Retirado</Selo> : <Selo familia="ok">Na lista</Selo>}</td>
                        {podeEditar && <td><Botao pequeno variante="discreto" icone={mdiPencilOutline} onClick={() => setItemAberto(i)} title={`Corrigir o item ${i.numero || i.ordem}`}>Editar</Botao></td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {itemAberto && (
        <ModalDoItem instrumento={instrumento} item={itemAberto === 'novo' ? null : itemAberto} empenhada={itemAberto === 'novo' ? 0 : empenhadaDe(itemAberto.id)} verValores={verValores}
          dosAditivos={itemAberto === 'novo' ? undefined : textoDosAditivosDoItem(itemAberto.quantidade_registrada, dosAditivos[itemAberto.id]) || undefined}
          aoSalvar={depoisDeGravar} aoReler={depoisDeGravar} aoFechar={() => setItemAberto(null)} />
      )}
      {colando && <ModalColarItens instrumento={instrumento} existentes={itens} verValores={verValores} aoSalvar={depoisDeGravar} aoFechar={() => setColando(false)} />}
      {daFormacao && <ModalColarItens instrumento={instrumento} existentes={itens} verValores={verValores} inicial={daFormacao} aoSalvar={depoisDeGravar} aoFechar={() => setDaFormacao(null)} />}
    </div>
  );
}
