// Quadro comparativo da Mesa de Cotações: cada item × cada cotação (pedido do diretor em 08/12/2026: o total engana quando um fornecedor
// cota um item a mais). Só consulta: a escolha continua nos cartões das cotações.
import { Botao } from './Interface';
import { montarComparativo, type ItemDoComparativo } from './ComparativoDeCotacoes';
import type { CotacaoDoPedido, VencedoraDoPedido } from './ComprasTipos';
import { JanelaVn } from './VisualNovoJanela';
import './comparativo.css';

const moeda = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

type Props = {
  numero: string; itens: ItemDoComparativo[]; cotacoes: CotacaoDoPedido[]; vencedoras: VencedoraDoPedido[]; vencedoraId: string | null; onFechar: () => void;
};

export default function ComparativoDeCotacoesTela({ numero, itens, cotacoes, vencedoras, vencedoraId, onFechar }: Props) {
  const q = montarComparativo(itens, cotacoes, vencedoras, vencedoraId);
  const acima = q.escolha.total - q.escolha.menor;
  const linhaDeTotais = (rotulo: string, valor: (c: (typeof q.colunas)[number]) => React.ReactNode, classe = '') => (
    <tr className={classe}>
      <th scope="row">{rotulo}</th>
      {q.colunas.map((c) => <td key={c.id}>{valor(c)}</td>)}
    </tr>
  );
  return (
    <JanelaVn nome="Comparativo de preços" titulo={`Comparativo de preços — ${numero}`} onFechar={onFechar} rodape={<Botao onClick={onFechar}>Voltar à mesa</Botao>}>
      <div className="acn-cmpq-corpo">
          <div className="acn-cmpq-resumo">
            <div><span>Menor preço item a item</span><strong>{moeda(q.menorPreco.total)}</strong><em>{q.menorPreco.itens} de {itens.length} item(ns) com preço · sem frete e taxas</em></div>
            {q.escolha.itens > 0 && (
              <div className={acima > 0.004 ? 'acima' : ''}>
                <span>Escolha atual</span><strong>{moeda(q.escolha.total)}</strong>
                <em>{q.escolha.itens} item(ns) · {acima > 0.004 ? `${moeda(acima)} acima do menor preço nos mesmos itens` : 'no menor preço'}</em>
              </div>
            )}
          </div>

          <div className="acn-cmpq-rolagem">
            <table className="acn-cmpq acn-tab-livre">
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  {q.colunas.map((c) => (
                    <th key={c.id} scope="col" className={c.escolhida ? 'escolhida' : ''}>
                      {c.fornecedor}
                      {c.quando && <small>cotação de {c.quando}</small>}
                      {c.escolhida && <small className="marca">✓ escolhida</small>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {q.linhas.map((l) => (
                  <tr key={l.item.indice}>
                    <th scope="row">{l.item.nome}<small>qtd. {l.item.quantidade}</small></th>
                    {l.celulas.map((x, i) => (
                      <td key={q.colunas[i].id} className={x ? [x.menor ? 'menor' : '', x.escolhida ? 'escolhida' : ''].join(' ').trim() : 'vazia'}>
                        {!x ? (q.colunas[i].porItens ? '—' : 'só o total') : (
                          <>
                            <strong>{moeda(x.unitario)}</strong>
                            <small>{x.quantidade !== l.item.quantidade ? `qtd. ${x.quantidade} · ` : ''}total {moeda(x.total)}</small>
                            {x.menor && <small className="marca">menor preço</small>}
                            {x.escolhida && <small className="marca">✓ escolhida</small>}
                          </>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                {linhaDeTotais('Soma dos itens', (c) => (c.itens === null ? '—' : moeda(c.itens)))}
                {linhaDeTotais('Frete', (c) => (c.frete ? moeda(c.frete) : '—'))}
                {q.colunas.some((c) => c.extras) && linhaDeTotais('Serviços e taxas', (c) => (c.extras ? moeda(c.extras) : '—'))}
                {q.colunas.some((c) => c.desconto) && linhaDeTotais('Desconto', (c) => (c.desconto ? `− ${moeda(c.desconto)}` : '—'))}
                {linhaDeTotais('Total da cotação', (c) => <><strong>{c.total ? moeda(c.total) : '—'}</strong>{c.menorTotal && <small className="marca">menor total completo</small>}</>, 'total')}
                {itens.length > 1 && linhaDeTotais('Itens cotados', (c) => (c.porItens ? `${c.cobertos} de ${itens.length}` : '—'))}
                {linhaDeTotais('Pagamento', (c) => c.pagamento || '—')}
                {linhaDeTotais('Prazo de entrega', (c) => c.prazo || '—')}
              </tfoot>
            </table>
          </div>
          <div className="acn-ajuda">O destaque verde é o menor preço unitário de cada item. Frete, serviços, taxas e desconto valem para a cotação inteira e por isso aparecem só no rodapé.</div>
      </div>
    </JanelaVn>
  );
}
