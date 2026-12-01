// A aba "Histórico" da página da ata ou do contrato (L4a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): os ADITIVOS (a prorrogação e o acréscimo ou a supressão de itens), com o botão "Registrar aditivo",
// e, embaixo, o histórico de tudo o que mudou na ata ou no contrato (quem fez, quando e o quê). Os aditivos chegam lidos da página (uma leitura só para todas as abas) e a janela de cada um
// (registrar, ver, corrigir os textos e cancelar) é aberta pela página, porque a faixa de "vigência acabou" também a abre. Nada se apaga: o aditivo errado se cancela, com motivo, e o efeito dele se desfaz.
import React, { useMemo, useState } from 'react';
import { mdiEyeOutline, mdiPencilOutline, mdiPlus, mdiRefresh } from '@mdi/js';
import { Botao, Chips, Faixa, Selo } from './Interface';
import { dataBR, textoDaEntradaDoHistorico, type EntradaDoHistorico, type Instrumento } from './ContratosAtas';
import {
  aditivosPorItem, nomeDoAditivo, ordenarAditivos, resumoDoAditivo, resumoDosAditivos, rotuloCurtoDoTipoDeAditivo, textoDoResumoDeAditivos,
  type Aditivo, type TipoDeAditivo,
} from './ContratosAditivos';
import type { ItemDoInstrumento } from './ContratosItens';
import './contratos.css';

type Props = {
  instrumento: Instrumento;
  itens: ItemDoInstrumento[];
  aditivos: Aditivo[];
  carregando: boolean;
  erro: string;
  /** Quem pode registrar e corrigir aditivos (o banco confere de novo ao gravar). */
  podeEditar: boolean;
  /** A página já leu os itens, os empenhos e os aditivos: sem isso não se registra aditivo (a janela precisa do saldo de cada item). */
  pronto: boolean;
  /** Relê a página (itens, empenhos, aditivos e o histórico do instrumento). */
  aoRecarregar: () => void;
  aoRegistrar: () => void;
  aoAbrir: (aditivo: Aditivo) => void;
};

export function ContratosHistoricoTab({ instrumento, itens, aditivos, carregando, erro, podeEditar, pronto, aoRecarregar, aoRegistrar, aoAbrir }: Props) {
  const [mostrar, setMostrar] = useState<'ativos' | 'cancelados' | 'todos'>('ativos');
  const [tipo, setTipo] = useState<'todos' | TipoDeAditivo>('todos');

  const resumo = useMemo(() => resumoDosAditivos(aditivos), [aditivos]);
  const porItem = useMemo(() => aditivosPorItem(aditivos), [aditivos]);
  const ordenados = useMemo(() => ordenarAditivos(aditivos), [aditivos]);
  const historico: EntradaDoHistorico[] = (Array.isArray(instrumento.historico) ? [...instrumento.historico] : []).reverse();

  const passaNaSituacao = (a: Aditivo) => mostrar === 'todos' || (mostrar === 'ativos' ? a.situacao === 'ativo' : a.situacao === 'cancelado');
  const visiveis = ordenados.filter(a => passaNaSituacao(a) && (tipo === 'todos' || a.tipo === tipo));
  const filtrando = mostrar !== 'ativos' || tipo !== 'todos';
  const contarTipo = (t: TipoDeAditivo) => aditivos.filter(a => passaNaSituacao(a) && a.tipo === t).length;
  const ehAta = instrumento.tipo === 'ata_srp';
  const lido = !carregando || aditivos.length > 0;
  const itensAditivados = Object.keys(porItem).length;

  return (
    <div className="acn-ct-aba-interna">
      {erro && <Faixa tom="erro" acao={<Botao pequeno onClick={aoRecarregar}>Tentar de novo</Botao>}>Não foi possível ler os aditivos ({erro}). Isso não quer dizer que não haja nenhum{aditivos.length ? '; o que aparece abaixo é da última leitura que deu certo' : ''}.</Faixa>}

      <div className="acn-kpis" role="group" aria-label="Resumo dos aditivos">
        <div className="acn-kpi"><span className="rot">Aditivos ativos</span><span className="val acn-num">{!lido ? '…' : resumo.ativos}</span>
          <span className="sub">{textoDoResumoDeAditivos(resumo)}{resumo.cancelados ? ` · ${resumo.cancelados} cancelado${resumo.cancelados === 1 ? '' : 's'}` : ''}</span></div>
        <div className="acn-kpi"><span className="rot">Fim da vigência</span><span className="val acn-num">{dataBR(instrumento.vigencia_fim)}</span>
          <span className="sub">{resumo.vigenciaOriginal ? `${resumo.prorrogacoes === 1 ? 'prorrogada uma vez' : `prorrogada ${resumo.prorrogacoes} vezes`}: ia até ${dataBR(resumo.vigenciaOriginal)}` : instrumento.prorrogavel ? 'nunca prorrogada · pode ser prorrogada' : 'nunca prorrogada · marcada como não prorrogável'}</span></div>
        <div className="acn-kpi"><span className="rot">Itens com aditivo</span><span className="val acn-num">{!lido ? '…' : itensAditivados}</span>
          <span className="sub">{resumo.deQuantidade ? `${resumo.deQuantidade} ${resumo.deQuantidade === 1 ? 'aditivo' : 'aditivos'} de quantidade em vigor` : 'nenhum aditivo de quantidade'}</span></div>
      </div>

      <div className="sec-card acn-ct-filtros">
        <div className="acn-filtros" role="group" aria-label="Filtros dos aditivos">
          <Chips rotulo="Mostrar" ativo={mostrar} onChange={id => setMostrar(id as 'ativos' | 'cancelados' | 'todos')}
            itens={[{ id: 'ativos', rotulo: 'Ativos', contagem: resumo.ativos }, { id: 'cancelados', rotulo: 'Cancelados', contagem: resumo.cancelados }, { id: 'todos', rotulo: 'Todos', contagem: aditivos.length }]} />
          <Chips rotulo="Tipo" ativo={tipo} onChange={id => setTipo(id as 'todos' | TipoDeAditivo)}
            itens={[
              { id: 'todos', rotulo: 'Todos' },
              { id: 'prazo', rotulo: 'Prazo', contagem: contarTipo('prazo'), titulo: 'Prorrogações: mudam o fim da vigência' },
              { id: 'quantidade', rotulo: 'Quantidade', contagem: contarTipo('quantidade'), titulo: 'Acréscimos e supressões de itens' },
            ]} />
          {filtrando && <Botao pequeno variante="discreto" onClick={() => { setMostrar('ativos'); setTipo('todos'); }}>Limpar filtros</Botao>}
          <div className="acn-ct-barra-acoes">
            <Botao pequeno variante="discreto" icone={mdiRefresh} onClick={aoRecarregar} title="Ler os aditivos de novo" aria-label="Ler os aditivos de novo" />
            {podeEditar && <Botao pequeno variante="primario" icone={mdiPlus} onClick={aoRegistrar} disabled={!pronto}
              title={pronto ? 'Registrar uma prorrogação ou um acréscimo ou supressão de itens' : 'Espere a leitura da página (ou use "Tentar de novo")'}>Registrar aditivo</Botao>}
          </div>
        </div>
      </div>

      <div className="sec-card acn-ct-cartao">
        <h3 className="acn-ct-subtitulo">Aditivos {ehAta ? 'da ata' : 'do contrato'}</h3>
        <p className="acn-ajuda acn-ct-contagem" role="status">{visiveis.length} {visiveis.length === 1 ? 'aditivo' : 'aditivos'}{filtrando ? ` de ${aditivos.length}` : ''}</p>
        {carregando && !aditivos.length ? <div className="acn-empty">Carregando...</div>
          : !visiveis.length ? (
            <div className="acn-empty">
              {erro ? 'Não foi possível ler os aditivos (veja o aviso acima).'
                : !aditivos.length ? `Nenhum aditivo registrado ainda. Quando ${ehAta ? 'a ata' : 'o contrato'} for prorrogada ou tiver itens acrescentados ou suprimidos, registre o aditivo aqui: o sistema aplica a mudança e guarda o antes e o depois.`
                : 'Nenhum aditivo com os filtros de agora.'}
            </div>
          ) : (
            <div className="acn-rolagem">
              <table className="acn-tabela">
                <thead><tr>
                  <th scope="col">Aditivo</th><th scope="col">Tipo</th><th scope="col" title="O que o aditivo mudou">Mudança</th><th scope="col">Assinado</th><th scope="col">Registrado</th><th scope="col">Situação</th><th scope="col">Ações</th>
                </tr></thead>
                <tbody>
                  {visiveis.map(a => {
                    const cancelado = a.situacao === 'cancelado';
                    return (
                      <tr key={a.id} className={cancelado ? 'acn-ct-retirado' : undefined}>
                        <td><strong>{nomeDoAditivo({ numero: a.numero, identificacao: null })}</strong>{a.identificacao ? <div className="acn-ajuda">{a.identificacao}</div> : null}</td>
                        <td><Selo familia="neutro" ponto={false}>{rotuloCurtoDoTipoDeAditivo(a.tipo)}</Selo></td>
                        <td className="acn-ct-desc" title={a.observacao || undefined}>{resumoDoAditivo(a, itens)}</td>
                        <td className="acn-num">{dataBR(a.data_assinatura)}</td>
                        <td>{a.criado_em ? new Date(a.criado_em).toLocaleDateString('pt-BR') : '—'}{a.criado_por_nome ? <div className="acn-ajuda">{a.criado_por_nome}</div> : null}</td>
                        <td>{cancelado ? <Selo familia="neutro" title={a.motivo_cancelamento || undefined}>Cancelado</Selo> : <Selo familia="ok">Ativo</Selo>}</td>
                        <td>
                          <div className="acn-ct-acoes-linha">
                            <Botao pequeno variante="discreto" icone={cancelado || !podeEditar ? mdiEyeOutline : mdiPencilOutline} onClick={() => aoAbrir(a)}
                              title={cancelado || !podeEditar ? `Ver o aditivo ${a.numero}` : `Abrir o aditivo ${a.numero}`}>{cancelado || !podeEditar ? 'Ver' : 'Abrir'}</Botao>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        <p className="acn-ajuda">O aditivo de prazo troca o fim da vigência e o aviso de vencimento acompanha. O de quantidade acrescenta ou suprime itens: o saldo, o limite dos empenhos e as entregas passam a valer sobre a quantidade nova.
          Para desfazer um aditivo, cancele-o (com motivo): o efeito dele volta e a linha continua guardada.</p>
      </div>

      <div className="sec-card acn-ct-cartao">
        <h3 className="acn-ct-subtitulo">Histórico {ehAta ? 'da ata' : 'do contrato'}</h3>
        {!historico.length ? <div className="acn-empty">Nenhuma alteração registrada.</div> : (
          <ol className="acn-ct-historico">
            {historico.map((h, n) => (
              <li key={n}>
                <span className="acn-ct-hist-quando">{h.em ? new Date(h.em).toLocaleString('pt-BR') : '—'}</span>
                <span><strong>{h.por || '—'}</strong> {textoDaEntradaDoHistorico(h)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
