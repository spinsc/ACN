// ─────────────────────────────────────────────────────────────────────────────
// O que deve chegar em cada linha do recebimento — as peças de tela (pedido do Matheus em 11/12/2026; as regras estão em RecebimentoItens.ts).
//  • ConferenciaDeItens: a lista de itens da entrega dentro da janela de receber, com a quantidade que chegou de cada um;
//  • ModalVerPedido: a janela só de leitura que a linha da fila abre ("Ver pedido"): o que deve chegar nesta entrega, os outros
//    fornecedores do pedido, para quem é, quem pediu, as observações e os anexos. Funciona para quem não tem a aba Compras.
// ─────────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { Botao, Faixa, Selo, BotaoFechar } from './Interface';
import Icone from './Icone';
import { mdiTrayArrowDown, mdiClipboardListOutline, mdiRestore } from '@mdi/js';
import { itensDaEntrega, quantidadeBr, resumoDosItens, posicoesParaPessoa, type Conferencia, type ItemParaReceber, type ListaDaEntrega, type LinhaConferida } from './RecebimentoItens';
import { lerPedidoInteiro, lerUnidades, idsDosItens } from './RecebimentoItensDados';
import { lerEntregas, entregasDoPedido, chaveDaEntrega, dataBr, type Entrega } from './ComprasEntregas';
import { nomeDoPedido } from './NomeDoPedido';
import { AnexosCompra } from './ComprasFluxo';
import { TIPO_LABEL } from './VinculoPicker';
import { avisoDaContagemDeSeries } from './RecebimentoSeriais';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { UsuarioLogado } from './UsuarioLogado';
import './recebimento.css';

/** O texto que vai no campo de quantidade: "12,5", sem ponto de milhar (o campo aceita os dois). */
export const quantidadeParaCampo = (n: number) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false });

/** A situação de um item na conferência, em selo: vermelho para o que não bateu (é divergência). */
function SituacaoDoItem({ l }: { l: LinhaConferida }) {
  if (l.invalido) return <span className="acn-txt-erro">Número inválido</span>;
  if (l.vazio) return <span className="acn-txt-erro">Informe (0 se não chegou)</span>;
  if (l.diferenca === 0) return <Selo familia="ok" ponto={false}>Confere</Selo>;
  if (!l.recebido) return <Selo familia="erro" ponto={false}>Não chegou</Selo>;
  if (l.diferenca < 0) return <Selo familia="erro" ponto={false}>Faltam {quantidadeBr(-l.diferenca)}</Selo>;
  return <Selo familia="erro" ponto={false}>{quantidadeBr(l.diferenca)} a mais</Selo>;
}

/** Os avisos da lista: posição que não existe mais e entrega que não diz os itens dela. */
export function AvisosDaLista({ lista }: { lista: ListaDaEntrega }) {
  return (
    <>
      {lista.perdidas.length > 0 && (
        <Faixa tom="erro">
          Esta entrega aponta {lista.perdidas.length === 1 ? 'um item que não está' : `${lista.perdidas.length} itens que não estão`} mais na lista do pedido
          (posição {posicoesParaPessoa(lista.perdidas)}): a lista mudou depois da compra e não dá para saber o que vem {lista.perdidas.length === 1 ? 'dele' : 'deles'}. Confira pela NF e avise o Compras.
        </Faixa>
      )}
      {lista.semDivisao && <Faixa tom="atencao">O pedido não diz quais itens são deste fornecedor: a lista abaixo é a do pedido inteiro. Confira pela NF.</Faixa>}
    </>
  );
}

/** A conferência item a item dentro da janela de receber. */
export function ConferenciaDeItens({ lista, conferencia, digitado, onDigitar, onRestaurar, desligado, erroUnidades, comSerial, seriais, onSeriais }: {
  lista: ListaDaEntrega; conferencia: Conferencia; digitado: Record<number, string>;
  onDigitar: (indice: number, texto: string) => void; onRestaurar: () => void; desligado?: boolean; erroUnidades?: string;
  /** Os itens do cadastro marcados "Tem número de série" (item 12, 11/12/2026): só eles ganham o campo; `seriais` é o que se digitou, pela posição do item. */
  comSerial?: Set<string>; seriais?: Record<number, string>; onSeriais?: (indice: number, texto: string) => void;
}) {
  const esperadoTotal = lista.itens.reduce((s, i) => s + i.esperado, 0);
  // 11/12/2026 (recebimento parcial): com lote anterior, o esperado de cada item é o que FALTA; a tabela mostra também o comprado e o que já chegou
  const jaChegou = (i: ItemParaReceber) => Number((i as ItemParaReceber & { jaChegou?: number }).jaChegou) || 0;
  const comprado = (i: ItemParaReceber) => Number((i as ItemParaReceber & { comprado?: number }).comprado ?? i.esperado);
  const comLotes = lista.itens.some((i) => jaChegou(i) > 0);
  const mexido = lista.itens.some((i) => (digitado[i.indice] ?? '') !== quantidadeParaCampo(i.esperado));
  const levaSerie = (i: ItemParaReceber) => !!comSerial && !!onSeriais && !!i.itemId && comSerial.has(String(i.itemId));
  const algumComSerie = lista.itens.some(levaSerie);
  return (
    <div className="acn-quadro acn-rec-conf" data-conferencia-itens>
      <div className="acn-rec-conf-topo">
        <div className="acn-quadro-titulo">O que deve chegar — confira item a item</div>
        {mexido && <Botao pequeno variante="discreto" icone={mdiRestore} onClick={onRestaurar} disabled={desligado}>{comLotes ? 'Voltar ao que falta' : 'Voltar ao comprado'}</Botao>}
      </div>
      <div className="acn-ajuda">{comLotes
        ? 'Parte desta entrega já chegou em lote anterior: a coluna "Falta" é o que ainda devia chegar e já vem preenchida em "Chegou agora". Corrija só o que chegou diferente (0 se não chegou).'
        : 'A quantidade comprada já vem preenchida: corrija só o que chegou diferente (0 se não chegou). O que não bater vira divergência para o Compras.'}</div>
      <AvisosDaLista lista={lista} />
      <div className="acn-rolagem">
        <table className="acn-tabela acn-densa acn-rec-tab">
          <thead><tr><th>Código</th><th>Item</th><th>Comprado</th>{comLotes && <><th>Já chegou</th><th>Falta</th></>}<th>Un</th><th>{comLotes ? 'Chegou agora' : 'Chegou'}</th>{algumComSerie && <th>Série(s)</th>}<th>Situação</th></tr></thead>
          <tbody>
            {conferencia.linhas.map((l) => (
              <tr key={l.item.indice} className={l.diferenca !== 0 || l.invalido || l.vazio ? 'acn-linha-alerta' : undefined} data-item-conferido={l.item.nome}>
                {/* 14/12/2026: no celular o cartão do item é compacto (recebimento.css): nome, código e unidade numa linha e as quantidades lado a lado */}
                <td className="acn-fraco acn-rec-c-cod">{l.item.codigo || '—'}</td>
                <td className="acn-texto-longo acn-rec-c-item">{l.item.nome}{l.item.descricao && <div className="acn-fraco">{l.item.descricao}</div>}
                  {(l.item.codigo || l.item.unidade) && <div className="acn-fraco acn-rec-so-cel">{[l.item.codigo ? `Cód. ${l.item.codigo}` : '', l.item.unidade].filter(Boolean).join(' · ')}</div>}</td>
                <td className="acn-num">{quantidadeBr(comLotes ? comprado(l.item) : l.item.esperado)}</td>
                {comLotes && <><td className="acn-num">{quantidadeBr(jaChegou(l.item))}</td><td className="acn-num acn-forte">{quantidadeBr(l.item.esperado)}</td></>}
                <td className="acn-rec-c-un">{l.item.unidade || <span className="acn-fraco">—</span>}</td>
                <td className="acn-rec-c-chegou">
                  <input className="acn-input acn-num acn-rec-qtd" inputMode="decimal" aria-label={`Quantidade que chegou de ${l.item.nome}`}
                    value={digitado[l.item.indice] ?? ''} disabled={desligado} onChange={(e) => onDigitar(l.item.indice, e.target.value)} />
                </td>
                {algumComSerie && (
                  <td className={levaSerie(l.item) ? 'acn-rec-c-serie' : 'acn-rec-c-sem-serie'}>{levaSerie(l.item) ? (() => {
                    const aviso = avisoDaContagemDeSeries(seriais?.[l.item.indice] || '', l.vazio || l.invalido ? null : l.recebido);
                    return <>
                      <input className="acn-input acn-rec-serie" value={seriais?.[l.item.indice] || ''} disabled={desligado} placeholder="SN1, SN2…" aria-label={`Números de série de ${l.item.nome}`}
                        onChange={(e) => onSeriais!(l.item.indice, e.target.value)} />
                      {aviso && <div className="acn-ajuda acn-rec-serie-aviso" data-aviso-serie>{aviso}</div>}
                    </>;
                  })() : <span className="acn-fraco">—</span>}</td>
                )}
                <td className="acn-rec-c-sit"><SituacaoDoItem l={l} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="acn-rec-total" data-total-recebido>
        Total que chegou: <strong className="acn-num">{conferencia.total == null ? '—' : quantidadeBr(conferencia.total)}</strong>
        <span className="acn-fraco"> de {quantidadeBr(esperadoTotal)} {comLotes ? 'que faltavam' : 'comprados'}{lista.itens.length > 1 ? ` em ${lista.itens.length} itens` : ''}</span>
      </div>
      {erroUnidades && <div className="acn-ajuda">Não foi possível ler a unidade dos itens no cadastro ({erroUnidades}). As quantidades valem do mesmo jeito.</div>}
    </div>
  );
}

/** O resumo da linha da fila (o mesmo texto de `resumoDosItens`), com a quantidade e a unidade sempre juntas na quebra de linha ("2" numa linha e "pç" na outra confundia). */
export function ResumoDosItensNaLinha({ itens, maximo = 3 }: { itens: ItemParaReceber[]; maximo?: number }) {
  if (!itens.length) return null;
  const mostrados = itens.slice(0, maximo);
  const resto = itens.length - mostrados.length;
  return (
    <div className="acn-fraco acn-rec-resumo" data-resumo-itens>
      {mostrados.map((i, n) => (
        <React.Fragment key={i.indice}>
          {n > 0 && ' · '}
          <span className="acn-rec-qtdun">{quantidadeBr(i.esperado)}{i.unidade ? ` ${i.unidade}` : '×'}</span> {i.nome}
        </React.Fragment>
      ))}
      {resto > 0 && ` · e mais ${resto} ${resto === 1 ? 'item' : 'itens'}`}
    </div>
  );
}

/** "Para: OP A1749.2611" — o vínculo do pedido, do jeito que quem recebe precisa para saber onde levar o material. */
export function paraQuemE(p: PedidoCompra | null | undefined): string {
  if (!p) return '';
  const tipo = String(p.vinculo_tipo || '');
  if (tipo.startsWith('estoque')) return `Estoque${p.vinculo_descricao ? ` (${p.vinculo_descricao})` : ''}`;
  if (tipo) return `${TIPO_LABEL[tipo] || tipo}${p.vinculo_descricao ? ` ${p.vinculo_descricao}` : ''}`;
  return p.opl ? `OP ${p.opl}` : '';
}

const Linha = ({ k, v }: { k: string; v?: React.ReactNode }) => (v ? <div className="acn-ficha-linha"><span>{k}</span><span>{v}</span></div> : null);
const diaBrDoTexto = (d: unknown) => (String(d || '').slice(0, 10).match(/^\d{4}-\d{2}-\d{2}$/) ? dataBr(d) : '');

/**
 * A janela "Ver pedido" da linha da fila: só leitura. Lê o pedido inteiro, as entregas e a unidade dos itens ao abrir (a linha da lista traz só parte das colunas).
 * `entrega` é a da linha clicada; sem ela (pedido de um fornecedor só), a lista é a do pedido inteiro. Leitura que falha é dita e nunca vale como "pedido vazio".
 */
export function ModalVerPedido({ pedido: pedidoDaLinha, entrega, currentUser, onClose, onReceber, receberDesligado }: {
  pedido: PedidoCompra; entrega: Entrega | null; currentUser: UsuarioLogado; onClose: () => void;
  onReceber?: (pedido: PedidoCompra, entrega: Entrega | null) => void; receberDesligado?: boolean;
}) {
  const [lido, setLido] = useState<{ pedido: PedidoCompra; linhas: Record<string, unknown>[]; unidades: Map<string, string>; erro: string; erroUnidades: string } | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const [p, ent] = await Promise.all([lerPedidoInteiro(String(pedidoDaLinha.id)), lerEntregas([String(pedidoDaLinha.id)])]);
      const pedido = p.pedido || pedidoDaLinha;
      const u = await lerUnidades(idsDosItens([pedido]));
      if (!vivo) return;
      setLido({ pedido, linhas: ent.linhas, unidades: u.unidades, erro: p.erro || ent.erro || '', erroUnidades: u.erro || '' });
    })();
    return () => { vivo = false; };
  }, [pedidoDaLinha.id]);

  const p = lido?.pedido || pedidoDaLinha;
  const todas = lido && !lido.erro ? entregasDoPedido(p, lido.linhas) : [];
  const varias = todas.length > 1;
  // a entrega da linha, como está AGORA no banco (pode ter sido recebida por outra pessoa desde que a fila foi lida)
  const atual = entrega ? todas.find((e) => chaveDaEntrega(e) === chaveDaEntrega(entrega)) || null : (todas.length === 1 ? todas[0] : null);
  const lista = itensDaEntrega(p, atual || entrega, varias, lido?.unidades);
  const outras = varias ? todas.filter((e) => !atual || chaveDaEntrega(e) !== chaveDaEntrega(atual)) : [];
  const fornecedor = (varias ? (atual || entrega)?.fornecedor : p.fornecedor) || '—';
  const obsCompra = String(p.observacoes_compra || '').trim();
  const solicitante = [p.criado_por_nome || p.criado_por, p.criado_por_setor].filter(Boolean).join(' · ');
  const jaRecebida = atual?.situacao === 'recebida';

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box acn-modal-cadastro acn-rec-jan" role="dialog" aria-label={`Pedido ${p.numero_pedido || ''}: o que deve chegar`} data-teste="ver-pedido-recebimento">
        <div className="acn-modal-cab">
          <span className="modal-title"><Icone path={mdiClipboardListOutline} size={16} /> Pedido {p.numero_pedido || p.numero_oc || '—'}{varias ? ` · ${fornecedor}` : ''}</span>
          <BotaoFechar onClick={onClose} />
        </div>
        <div className="acn-modal-corpo">
          <div className="acn-modal-sub">
            {nomeDoPedido(p) || '—'}{p.numero_oc ? ` · ${p.numero_oc}` : ''} · Fornecedor: {fornecedor}
            {' · '}{p.coletado_em ? `coletado em ${dataBr(p.coletado_em)}` : `${p.forma_recebimento === 'coleta' ? 'coleta' : 'previsão'} ${dataBr((atual || entrega)?.data_prevista ?? p.data_prevista_recebimento)}`}
          </div>
          {!lido && <div className="acn-ajuda">Lendo o pedido…</div>}
          {lido?.erro && <Faixa tom="erro">Não foi possível ler o pedido inteiro ({lido.erro}). O que aparece abaixo é só o que a fila já tinha; feche e abra de novo.</Faixa>}
          {jaRecebida && <Faixa tom="info">Esta entrega já foi recebida{atual?.data_recebimento_real ? ` em ${dataBr(atual.data_recebimento_real)}` : ''}. Atualize a fila.</Faixa>}

          <div className="acn-quadro" data-itens-da-entrega>
            <div className="acn-quadro-titulo">{varias ? `O que deve chegar de ${fornecedor}` : 'O que deve chegar'}</div>
            <AvisosDaLista lista={lista} />
            {lista.itens.length === 0
              ? <div className="acn-ajuda">{lido ? 'O pedido não tem lista de itens: o que chega é o descrito no pedido.' : 'Lendo…'}</div>
              : (
                <div className="acn-rolagem">
                  <table className="acn-tabela acn-densa acn-rec-tab">
                    <thead><tr><th>Código</th><th>Item</th><th>Quantidade</th><th>Un</th></tr></thead>
                    <tbody>
                      {lista.itens.map((i) => (
                        <tr key={i.indice} data-item-previsto={i.nome}>
                          <td className="acn-fraco">{i.codigo || '—'}</td>
                          <td className="acn-texto-longo">{i.nome}{i.descricao && <div className="acn-fraco">{i.descricao}</div>}</td>
                          <td className="acn-num">{quantidadeBr(i.esperado)}</td>
                          <td>{i.unidade || <span className="acn-fraco">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            {lido?.erroUnidades && <div className="acn-ajuda">Não foi possível ler a unidade dos itens no cadastro ({lido.erroUnidades}).</div>}
          </div>

          {outras.length > 0 && (
            <div className="acn-quadro" data-outros-fornecedores>
              <div className="acn-quadro-titulo">Outros fornecedores deste pedido (chegam separados)</div>
              {outras.map((e) => {
                const dela = itensDaEntrega(p, e, true, lido?.unidades);
                return (
                  <div key={chaveDaEntrega(e)} className="acn-rec-outro">
                    <div className="acn-rec-outro-topo">
                      <strong>{e.fornecedor}</strong>
                      {e.situacao === 'recebida'
                        ? <Selo familia="ok" ponto={false}>Recebida{e.data_recebimento_real ? ` em ${dataBr(e.data_recebimento_real)}` : ''}</Selo>
                        : <span className="acn-fraco">previsão {dataBr(e.data_prevista)}{e.situacao === 'divergencia' ? ' · com divergência' : ''}</span>}
                    </div>
                    <div className="acn-fraco">{resumoDosItens(dela.itens, 6) || (dela.perdidas.length ? 'itens que não estão mais na lista do pedido' : '—')}</div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Para quem é</div>
            <div>
              <Linha k="Para" v={paraQuemE(p) || 'Uso geral (sem vínculo)'} />
              <Linha k="Solicitado por" v={solicitante} />
              <Linha k="Comprador" v={p.comprador_nome} />
              <Linha k="Centro de custo" v={p.centro_custo} />
              <Linha k="Prazo desejado" v={diaBrDoTexto(p.prazo_entrega)} />
            </div>
            {obsCompra && <div><div className="acn-quadro-titulo">Observações da compra</div><div className="acn-prod-texto">{obsCompra}</div></div>}
            {p.observacoes && <div><div className="acn-quadro-titulo">Observações</div><div className="acn-prod-texto">{String(p.observacoes)}</div></div>}
          </div>

          <div className="acn-quadro">
            <div className="acn-quadro-titulo">Anexos do pedido</div>
            <AnexosCompra pedido={p} currentUser={currentUser} podeEditar={false} />
          </div>
        </div>
        <div className="acn-modal-rodape">
          <Botao onClick={onClose}>Fechar</Botao>
          {onReceber && !jaRecebida && (
            <Botao variante="primario" icone={mdiTrayArrowDown} disabled={receberDesligado || !lido || !!lido.erro} onClick={() => onReceber(p, atual || entrega)}>
              Receber {varias ? 'esta entrega' : 'este pedido'}
            </Botao>
          )}
        </div>
      </div>
    </div>
  );
}
