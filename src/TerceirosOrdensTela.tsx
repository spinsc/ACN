// Serviços de terceiros: a aba "Ordens de pintura" (fatia T4 do PLANO_SERVICOS_TERCEIROS.md, 23/11/2026): as ordens de serviço em lote e, em cima delas, a fila dos serviços que esperam uma ordem.
// Montar a ordem é de quem pode mexer nela (Admin, gerentes e Adaptação); os outros veem as ordens, abrem e imprimem. A lógica está em TerceirosOrdens.ts; a janela da ordem, em TerceirosOrdemModal.tsx.
import React, { useMemo, useState } from 'react';
import { mdiOpenInNew, mdiPlus } from '@mdi/js';
import { Botao, Faixa, Selo, Chips, Tag, MenuAcoes } from './Interface';
import { BarraVn, BuscaVn, CartaoVn, SeloVn, TituloVn } from './VisualNovo';   // visual novo (etapa 11, 25/12/2026): a Lista põe a fila e cada ordem ao lado; a Tabela é a página de antes
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import { ModalDaOrdem } from './TerceirosOrdemModal';
import { rotuloDaLigacao, rotuloDaSituacao } from './TerceirosFluxo';
import { candidatosParaOrdem, familiaDaOrdem, ordemEstaAtiva, podeMexerNaOrdem, rotuloDaOrdem } from './TerceirosOrdens';
import { diaCompleto, textoDoDia } from './TerceirosPecas';
import { juntarPecas, textoDasPecas } from './TerceirosContrato';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { ServicoDeTerceiro } from './TerceirosFluxo';
import type { OrdemDeServico } from './TerceirosOrdens';
import type { TipoDeServico } from './TerceirosModelo';

const SITUACOES = [
  { id: 'andamento', rotulo: 'Em andamento', titulo: 'Aguardando assinatura e com as peças no prestador' },
  { id: 'fechadas', rotulo: 'Fechadas' },
  { id: 'canceladas', rotulo: 'Canceladas' },
  { id: 'todas', rotulo: 'Todas' },
];
const passaNaSituacao = (o: OrdemDeServico, f: string): boolean => (f === 'todas' ? true : f === 'andamento' ? ordemEstaAtiva(o) : f === 'fechadas' ? o.status === 'fechada' : o.status === 'cancelada');

/** o primeiro item da Lista não é uma ordem: é a fila dos serviços que esperam uma */
const FILA = 'fila';
type ItemDaLista = { id: string; ordem: OrdemDeServico | null };

const semAcento = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * `ordens` = a lista lida; `erro` = a falha da leitura das ordens (a lista de antes continua na tela). `aoMontar(servicosMarcados)` abre a janela de montar.
 * `aoAbrirOrdem(id)` e `aoAbrirServico(s)` abrem as janelas por cima desta aba.
 */
export function OrdensDeTerceiros({ ordens, erro, servicos, mapaTipos, mapaPrestadores, hoje, currentUser, aoAbrirOrdem, aoAbrirServico, aoMontar, aoRecarregar, visao, troca, daOrdem }: { visao: string; troca: React.ReactNode; /** o que a janela da ordem recebe, para o detalhe ao lado */ daOrdem: Pick<React.ComponentProps<typeof ModalDaOrdem>, 'prestadores' | 'verValor' | 'aoImprimir' | 'aoMudou' | 'aoPedirPagamento' | 'aoRegistrarSaida' | 'aoLigarSaida' | 'aoDesligarSaida'>; ordens: OrdemDeServico[]; erro?: string | null; servicos: ServicoDeTerceiro[]; mapaTipos: Map<string, TipoDeServico>; mapaPrestadores: Livre; hoje: string; currentUser: UsuarioLogado; aoAbrirOrdem: (id: string) => void; aoAbrirServico: (s: ServicoDeTerceiro) => void; aoMontar: (escolhidos: ServicoDeTerceiro[]) => void; aoRecarregar?: () => void }) {
  const podeMexer = podeMexerNaOrdem(currentUser);
  const [situacao, setSituacao] = useState('andamento');
  const [busca, setBusca] = useState('');
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [escolhido, setEscolhido] = useState<string | null>(() => (window.innerWidth >= 1024 ? FILA : null));   // a fila abre ao lado; em tela estreita a lista vem antes

  const candidatos = useMemo(() => candidatosParaOrdem(servicos, mapaTipos), [servicos, mapaTipos]);
  const algumTipoComOrdem = useMemo(() => [...mapaTipos.values()].some((t) => t.ativo && t.usa_ordem_em_lote), [mapaTipos]);
  // quem saiu da fila (entrou numa ordem, foi cancelado, mudou de coluna) sai também dos marcados
  const marcadosValidos = useMemo(() => new Set([...marcados].filter(id => candidatos.some((s) => s.id === id))), [marcados, candidatos]);
  const escolhidos = candidatos.filter((s) => marcadosValidos.has(s.id));
  const todosMarcados = candidatos.length > 0 && escolhidos.length === candidatos.length;

  const contagemPorOrdem = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of servicos) if (s.ordem_id) m.set(s.ordem_id, (m.get(s.ordem_id) || 0) + 1);
    return m;
  }, [servicos]);

  const q = semAcento(busca).trim();
  const lista = useMemo(() => {
    const atrasada = (o: OrdemDeServico) => o.status === 'enviada' && !!o.previsao_retorno && o.previsao_retorno < hoje;
    return ordens
      .filter((o: OrdemDeServico) => passaNaSituacao(o, situacao))
      .filter((o) => !q || semAcento(`${o.numero} ${mapaPrestadores.get(o.prestador_id)?.nome || ''} ${rotuloDaOrdem(o.status)} ${o.observacao || ''}`).includes(q))
      .sort((a, b) => {
        if (ordemEstaAtiva(a) && ordemEstaAtiva(b)) return Number(atrasada(b)) - Number(atrasada(a)) || String(a.previsao_retorno).localeCompare(String(b.previsao_retorno)) || a.numero.localeCompare(b.numero);
        return String(b.atualizado_em).localeCompare(String(a.atualizado_em));
      });
  }, [ordens, situacao, q, mapaPrestadores, hoje]);

  const alternar = (id: string) => setMarcados(m => { const n = new Set([...m].filter(x => candidatos.some((s) => s.id === x))); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const fila = (
    <div className="acn-tcv-corpo" data-acn-nao-suja="" data-teste="fila-da-ordem">
        {!algumTipoComOrdem
          ? <Faixa tom="info">Nenhum tipo de serviço está marcado para a ordem em lote. O Admin marca o tipo (por exemplo, "Pintura eletrostática") na aba "Tipos de serviço".</Faixa>
          : candidatos.length === 0
            ? <p className="acn-terc-dica">Nenhum serviço de pintura espera uma ordem agora. Os pedidos novos aparecem aqui; um serviço que já está numa ordem, ou que não é de um tipo com ordem em lote, não entra.</p>
            : (
              <>
                <p className="acn-terc-dica">
                  Marque os serviços que vão juntos ao prestador e use "Montar ordem". {podeMexer ? 'A ordem junta todos numa só ida: prestador e dia valem para todos.' : 'Só o Admin, os gerentes e a Adaptação montam a ordem; você vê a fila.'}
                </p>
                <div className="acn-terc-grupo-barra">
                  <label className="acn-terc-marca">
                    {podeMexer && <input type="checkbox" checked={todosMarcados} onChange={() => setMarcados(todosMarcados ? new Set() : new Set(candidatos.map((s) => s.id)))} aria-label="Marcar todos os serviços" />}
                    <span>{candidatos.length} serviço{candidatos.length === 1 ? '' : 's'} na fila{podeMexer && escolhidos.length ? ` · ${escolhidos.length} marcado${escolhidos.length === 1 ? '' : 's'}` : ''}</span>
                  </label>
                  {podeMexer && (
                    <Botao pequeno variante="primario" icone={mdiPlus} disabled={escolhidos.length === 0} onClick={() => aoMontar(escolhidos)}>
                      Montar ordem{escolhidos.length ? ` com ${escolhidos.length}` : ''}
                    </Botao>
                  )}
                </div>
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa">
                    <thead><tr>{podeMexer && <th aria-label="Marcar"></th>}<th>Nº</th><th>Ligação</th><th>Peças</th><th>Prestador</th><th>Dia</th><th>Situação</th></tr></thead>
                    <tbody>
                      {candidatos.map((s) => {
                        const p = s.prestador_id ? mapaPrestadores.get(s.prestador_id) : null;
                        return (
                          <tr key={s.id} className="acn-terc-linha" data-servico={s.id} onClick={() => aoAbrirServico(s)}>
                            {podeMexer && <td onClick={e => e.stopPropagation()}><input type="checkbox" checked={marcadosValidos.has(s.id)} onChange={() => alternar(s.id)} aria-label={`Marcar o serviço ${s.numero}`} /></td>}
                            <td className="acn-num"><strong>{s.numero}</strong></td>
                            <td>{rotuloDaLigacao(s)}</td>
                            <td>{textoDasPecas(juntarPecas([s])) || <span className="acn-fraco">—</span>}</td>
                            <td>{p ? p.nome : <span className="acn-terc-sem">Sem prestador</span>}</td>
                            <td>{textoDoDia(s)}</td>
                            <td><Tag>{rotuloDaSituacao(s.status)}</Tag></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
    </div>
  );
  const nenhuma = ordens.length === 0 ? 'Ainda não há ordem de serviço. Monte a primeira marcando serviços na fila.' : 'Nenhuma ordem nesta visão.';
  const estaAtrasada = (o: OrdemDeServico) => o.status === 'enviada' && !!o.previsao_retorno && o.previsao_retorno < hoje;
  const itens: ItemDaLista[] = [{ id: FILA, ordem: null }, ...lista.map(o => ({ id: o.id, ordem: o }))];
  const resumo = situacao === 'andamento' && lista.length > 0 && <p className="acn-terc-dica">{lista.length === 1 ? '1 ordem em andamento' : `${lista.length} ordens em andamento`}{n(lista, contagemPorOrdem)}.</p>;

  const linha = ({ ordem: o }: ItemDaLista) => {
    if (!o) return <ItemVn codigo="Serviços esperando uma ordem" selo={<SeloVn tom={candidatos.length ? 'atencao' : 'neutro'}>{candidatos.length}</SeloVn>} sub={podeMexer ? 'marque os que vão juntos e monte a ordem' : 'a fila de quem monta a ordem'} />;
    const quantos = contagemPorOrdem.get(o.id) || 0;
    return (
      <ItemVn codigo={o.numero} titulo={mapaPrestadores.get(o.prestador_id)?.nome || 'Prestador removido'}
        selo={estaAtrasada(o) ? <SeloVn tom="ruim" title={`A previsão de retorno era ${diaCompleto(o.previsao_retorno)}`}>Retorno atrasado</SeloVn> : <Selo familia={familiaDaOrdem(o.status)}>{rotuloDaOrdem(o.status)}</Selo>}
        sub={[quantos ? `${quantos} serviço${quantos === 1 ? '' : 's'}` : '', `envio ${diaCompleto(o.data_envio_real || o.data_envio_prevista)}${!o.data_envio_real && o.status === 'montada' ? ' (previsto)' : ''}`, `retorno ${diaCompleto(o.data_retorno_real || o.previsao_retorno)}${!o.data_retorno_real && o.previsao_retorno && o.status === 'enviada' ? ' (previsto)' : ''}`].filter(Boolean).join(' · ')} />
    );
  };

  return (
    <>
      <div className="acn-pcp-topo" data-aberta={visao === 'lista' && escolhido ? '' : undefined}>
        <BarraVn direita={troca}>
          <BuscaVn valor={busca} onChange={setBusca} dica="Número da ordem, prestador…" aria-label="Buscar ordem" />
          <Chips rotulo="Ver" ativo={situacao} onChange={setSituacao} itens={SITUACOES.map(x => ({ ...x, contagem: ordens.filter((o: OrdemDeServico) => passaNaSituacao(o, x.id)).length }))} />
        </BarraVn>
      </div>
      {erro && (
        <div className="acn-pcp-faixas acn-tcv-faixas-dentro">
          <Faixa tom="erro" acao={<Botao pequeno variante="secundario" onClick={aoRecarregar}>Tentar de novo</Botao>}>
            Não foi possível ler as ordens de serviço ({erro}). {ordens.length > 0 ? 'A lista abaixo é a da última leitura que deu certo.' : 'Nada foi carregado ainda.'}
          </Faixa>
        </div>
      )}
      {visao === 'lista' ? (
        <ListaDetalhe<ItemDaLista> itens={itens} chave={x => x.id} escolhido={escolhido} onEscolher={setEscolhido} rotulo="lista das ordens" linha={linha}
          avisoFora={erro ? null : undefined}
          aviso={<div className="acn-tcv-sem-ordem">{lista.length === 0 ? <p className="acn-terc-dica">{nenhuma}</p> : resumo}</div>}
          detalhe={({ id, ordem }) => (ordem
            ? <ModalDaOrdem {...daOrdem} modo="detalhe" ordemId={id} ordens={ordens} servicos={servicos} mapaTipos={mapaTipos} mapaPrestadores={mapaPrestadores} hoje={hoje} currentUser={currentUser}
                onClose={() => setEscolhido(null)} aoAbrirServico={aoAbrirServico} aoRecarregar={aoRecarregar} />
            : <><TituloVn>Serviços esperando uma ordem</TituloVn>{fila}</>)} />
      ) : (
        <div className="acn-tcv-pagina">
          <CartaoVn titulo="Serviços esperando uma ordem">
            {fila}
          </CartaoVn>
          <CartaoVn titulo="Ordens de serviço">
            {lista.length === 0
              ? <p className="acn-terc-dica">{nenhuma}</p>
              : (
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa">
                    <thead><tr><th>Ordem</th><th>Prestador</th><th>Situação</th><th>Serviços</th><th>Envio</th><th>Retorno</th><th>Ações</th></tr></thead>
                    <tbody>
                      {lista.map((o) => {
                        const p = mapaPrestadores.get(o.prestador_id);
                        const atrasada = o.status === 'enviada' && !!o.previsao_retorno && o.previsao_retorno < hoje;
                        const n = contagemPorOrdem.get(o.id) || 0;
                        return (
                          <tr key={o.id} className="acn-terc-linha" data-ordem={o.id} onClick={() => aoAbrirOrdem(o.id)}>
                            <td className="acn-num"><strong>{o.numero}</strong></td>
                            <td>{p ? p.nome : <span className="acn-fraco">Prestador removido</span>}</td>
                            <td>
                              <div className="acn-terc-celula-selos">
                                <Selo familia={familiaDaOrdem(o.status)}>{rotuloDaOrdem(o.status)}</Selo>
                                {atrasada && <Selo familia="erro" title={`A previsão de retorno era ${diaCompleto(o.previsao_retorno)}`}>Retorno atrasado</Selo>}
                              </div>
                            </td>
                            <td className="acn-num">{n || '—'}</td>
                            <td>{diaCompleto(o.data_envio_real || o.data_envio_prevista)}{!o.data_envio_real && o.status === 'montada' ? <span className="acn-fraco"> (previsto)</span> : null}</td>
                            <td>{diaCompleto(o.data_retorno_real || o.previsao_retorno)}{!o.data_retorno_real && o.previsao_retorno && o.status === 'enviada' ? <span className="acn-fraco"> (previsto)</span> : null}</td>
                            <td className="acn-dir" onClick={e => e.stopPropagation()}>
                              <MenuAcoes rotulo={`Ações da ordem ${o.numero}`} itens={[{ rotulo: 'Abrir a ordem', icone: mdiOpenInNew, onClick: () => aoAbrirOrdem(o.id) }]} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            {resumo}
          </CartaoVn>
        </div>
      )}
    </>
  );
}

/** ", com 41 serviços" na soma de todas as ordens da lista (só os serviços lidos). */
function n(lista: Livre[], contagem: Map<string, number>): string {
  const total = lista.reduce((t, o) => t + (contagem.get(o.id) || 0), 0);
  return total ? `, com ${total} serviço${total === 1 ? '' : 's'}` : '';
}
