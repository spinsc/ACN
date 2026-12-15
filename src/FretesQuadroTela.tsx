// As peças de tela do quadro de fretes (Logística > Fretes, 02/12/2026): os números do topo, o quadro em colunas com o cartão arrastável, a lista e a faixa de etapas da janela do frete.
// Só desenha e avisa o que foi feito (abrir, soltar numa coluna, menu): quem decide e quem grava é `FretesPanel.tsx`, e as regras (coluna, selos, filtros, ordem) são de `FretesQuadro.ts`.
// Soltar um cartão numa coluna NÃO grava: a tela de fora abre a janela do passo certo (cotações, aprovação ou canhoto), porque cada passo pede um dado.
import React, { useRef, useState } from 'react';
import { mdiArrowRight, mdiCalendarOutline, mdiLinkVariant, mdiPackageVariantClosed, mdiTrayArrowDown, mdiTrayArrowUp, mdiTruckOutline, mdiCheck } from '@mdi/js';
import Icone from './Icone';
import { Botao, MenuAcoes, Selo } from './Interface';
import type { ItemMenu } from './Interface';
import type { FreteLog } from './LogisticaTipos';
import {
  acaoPrincipalDoFrete, COLUNA_DOS_CANCELADOS, dataBR, ehDeSaida, FRASE_DA_SITUACAO, fraseDoMaisAntigo, idadeDoFrete, ordenarDaColuna, PRAZO_COTACAO_LONGA_DIAS, selosDoFrete, situacaoDoFrete, somaDoValor,
} from './FretesQuadro';
import type { ColunaDoFrete, ContextoDoFrete, FiltroDoQuadro, ResumoDoQuadro, SituacaoDoFrete } from './FretesQuadro';

const reais = (v: unknown): string => { const n = Number(v); return Number.isFinite(n) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n) : '—'; };
const sufixoPlural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

// ═══ O SENTIDO DO FRETE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** A etiqueta do sentido: saída (outbound, o que sai da ACN) em azul, entrada (inbound, o que chega) na cor da marca. */
export function TagDoSentido({ f }: { f: FreteLog }) {
  const saida = ehDeSaida(f);
  return (
    <Selo familia={saida ? 'info' : 'marca'} ponto={false} title={saida ? 'Saída (outbound): a carga sai da ACN.' : 'Entrada (inbound): a carga chega na ACN.'}>
      <span className="acn-fre-sentido"><Icone path={saida ? mdiTrayArrowUp : mdiTrayArrowDown} size={13} />{saida ? 'Saída' : 'Entrada'}</span>
    </Selo>
  );
}

// ═══ OS NÚMEROS DO TOPO ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
type Cartao = { id: string; rotulo: string; valor: number | string; sub?: string; subFamilia?: 'erro' | 'atencao' | 'ok'; sub2?: string; sub2Familia?: 'erro' | 'atencao' | 'ok'; filtro?: FiltroDoQuadro; familia: 'neutro' | 'info' | 'atencao' | 'erro' | 'ok' };

export function ResumoDosFretes({ resumo, carregando, filtro, aoFiltrar }: { resumo: ResumoDoQuadro; carregando: boolean; filtro: string; aoFiltrar: (f: FiltroDoQuadro) => void }) {
  const noPrazo = resumo.entreguesComPrevisao > 0 ? Math.round((resumo.entreguesNoPrazo / resumo.entreguesComPrevisao) * 100) : null;
  const cartoes: Cartao[] = [
    { id: 'cotacao', rotulo: 'Em cotação', valor: resumo.emCotacao, familia: 'neutro', filtro: resumo.semCotacao > 0 ? 'sem-cotacao' : undefined,
      sub: resumo.naoConferidas ? 'cotações não conferidas' : resumo.semCotacao > 0 ? `${resumo.semCotacao} sem nenhuma cotação` : undefined, subFamilia: resumo.naoConferidas ? 'atencao' : 'atencao',
      // 15/12/2026 (4.5): há quanto tempo o mais antigo espera cotação (vermelho a partir de PRAZO_COTACAO_LONGA_DIAS)
      sub2: resumo.maisAntigoEmCotacao != null ? fraseDoMaisAntigo(resumo.maisAntigoEmCotacao) : undefined, sub2Familia: resumo.maisAntigoEmCotacao != null && resumo.maisAntigoEmCotacao >= PRAZO_COTACAO_LONGA_DIAS ? 'erro' : undefined },
    { id: 'aprovacao', rotulo: 'Aguardando aprovação', valor: resumo.emAprovacao, familia: 'atencao', filtro: resumo.minhaVez > 0 ? 'para-mim' : undefined,
      sub: resumo.minhaVez > 0 ? `${resumo.minhaVez} esperando você` : undefined, subFamilia: 'erro' },
    { id: 'transito', rotulo: 'Em trânsito', valor: resumo.emTransito, familia: 'info', filtro: resumo.semEntrega > 0 ? 'sem-entrega' : undefined,
      sub: resumo.semEntrega > 0 ? `${resumo.semEntrega} sem entrega confirmada` : undefined, subFamilia: 'erro' },
    { id: 'acao', rotulo: 'Pedem ação', valor: resumo.pedemAcao, familia: resumo.pedemAcao > 0 ? 'erro' : 'ok', filtro: 'atencao',
      sub: resumo.pedemAcao > 0 ? 'prazo, entrega ou aprovação' : 'nada urgente' },
    { id: 'entregue', rotulo: 'Entregues (30 dias)', valor: resumo.entreguesNoMes, familia: 'ok',
      sub: noPrazo != null ? `${noPrazo}% no prazo (${resumo.entreguesNoPrazo} de ${resumo.entreguesComPrevisao})` : undefined },
  ];
  return (
    <div className="acn-fre-kpis" role="group" aria-label="Resumo dos fretes">
      {cartoes.map(c => {
        const ligado = !!c.filtro && filtro === c.filtro;
        const miolo = (
          <>
            <span className="rot"><i data-acn-familia={c.familia} />{c.rotulo}</span>
            <span className="val acn-num">{carregando ? '…' : c.valor}</span>
            {c.sub && !carregando && <span className={'sub' + (c.subFamilia ? ' ' + c.subFamilia : '')}>{c.sub}</span>}
            {c.sub2 && !carregando && <span className={'sub' + (c.sub2Familia ? ' ' + c.sub2Familia : '')} data-teste="mais-antigo">{c.sub2}</span>}
          </>
        );
        return c.filtro
          ? <button key={c.id} type="button" className={'acn-fre-kpi clicavel' + (ligado ? ' on' : '')} aria-pressed={ligado} title={ligado ? 'Mostrar todos de novo' : 'Mostrar só estes'} data-kpi={c.id}
              onClick={() => aoFiltrar(ligado ? 'todos' : c.filtro!)}>{miolo}</button>
          : <div key={c.id} className="acn-fre-kpi" data-kpi={c.id}>{miolo}</div>;
      })}
    </div>
  );
}

// ═══ AS ETAPAS (na janela do frete) ══════════════════════════════════════════════════════════════════════════════════════════════════════════════
const ETAPAS: { id: SituacaoDoFrete; rotulo: string }[] = [
  { id: 'cotacao', rotulo: 'Cotação' }, { id: 'aprovacao', rotulo: 'Aprovação' }, { id: 'transito', rotulo: 'Em trânsito' }, { id: 'entregue', rotulo: 'Entregue' },
];
/** Onde o frete está no caminho. A aprovação só existe quando o valor passa da alçada, então fica "pulada" (traço) se o frete já saiu sem ter passado por ela. */
export function EtapasDoFrete({ situacao, passouPelaAprovacao }: { situacao: SituacaoDoFrete; passouPelaAprovacao: boolean }) {
  if (situacao === 'cancelado') return null;
  // 11/12/2026: o passo "Pronto para sair" (saída conjunta) só aparece no frete que está nele
  const etapas = situacao === 'pronto' ? [...ETAPAS.slice(0, 2), { id: 'pronto' as SituacaoDoFrete, rotulo: 'Pronto para sair' }, ...ETAPAS.slice(2)] : ETAPAS;
  const posicao = etapas.findIndex(e => e.id === situacao);
  return (
    <ol className="acn-fre-etapas" aria-label="Etapas do frete">
      {etapas.map((e, i) => {
        const pulada = e.id === 'aprovacao' && i < posicao && !passouPelaAprovacao;
        const estado = i === posicao ? 'atual' : i < posicao ? (pulada ? 'pulada' : 'feita') : 'falta';
        return (
          <li key={e.id} className={'acn-fre-etapa ' + estado} aria-current={estado === 'atual' ? 'step' : undefined} title={pulada ? 'Não precisou de aprovação (o valor ficou dentro da alçada).' : undefined}>
            <span className="acn-fre-bolinha">{estado === 'feita' ? <Icone path={mdiCheck} size={12} /> : i + 1}</span>
            <span className="acn-fre-etapa-nome">{e.rotulo}</span>
          </li>
        );
      })}
    </ol>
  );
}

// ═══ O CARTÃO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const carga = (f: FreteLog): string => {
  const v = Number(f.quantidade_volumes), p = Number(f.peso_total);
  const partes: string[] = [];
  if (v > 0) partes.push(`${v} vol`);
  if (p > 0) partes.push(`${String(p).replace('.', ',')} kg`);
  return partes.join(' · ');
};

function CartaoDoFrete({ f, ctx, verValor, novo, arrastavel, aoAbrir, aoComecar, aoTerminar, itensDoMenu }: {
  f: FreteLog; ctx: ContextoDoFrete; verValor: boolean; novo: boolean; arrastavel: boolean;
  aoAbrir: (f: FreteLog) => void; aoComecar: (f: FreteLog) => void; aoTerminar: () => void; itensDoMenu: (f: FreteLog) => ItemMenu[];
}) {
  const s = situacaoDoFrete(f);
  const selos = selosDoFrete(f, ctx);
  const idade = idadeDoFrete(f, ctx.hoje);
  const euAprovo = ctx.euAprovo(f);
  const acao = acaoPrincipalDoFrete(s, euAprovo);
  const critico = selos.some(x => x.familia === 'erro');
  const cg = carga(f);
  const prevista = f.data_prevista ? dataBR(f.data_prevista) : null;
  const temRastreio = !!(String(f.numero_cte ?? '').trim() || String(f.codigo_rastreio ?? '').trim());
  return (
    <div className={'acn-terc-card acn-fre-card ' + (ehDeSaida(f) ? 'saida' : 'entrada') + (arrastavel ? ' arrastavel' : '') + (critico ? ' critico' : '') + (novo ? ' novo' : '')}
      data-frete={f.id} data-situacao={s} tabIndex={0} role="group" aria-label={`Frete ${f.descricao || ''}, ${FRASE_DA_SITUACAO[s]}`}
      draggable={arrastavel}
      onDragStart={e => { e.dataTransfer.setData('text/plain', String(f.id)); e.dataTransfer.effectAllowed = 'move'; aoComecar(f); }}
      onDragEnd={aoTerminar}
      onClick={() => aoAbrir(f)}
      onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) aoAbrir(f); }}>
      <div className="acn-terc-card-cab">
        <div className="acn-terc-card-id"><TagDoSentido f={f} />{novo && <Selo familia="erro" ponto={false} title="Novo ou mexido desde a sua última visita.">Novo</Selo>}</div>
        <MenuAcoes itens={itensDoMenu(f)} rotulo="Mais ações do frete" />
      </div>
      <strong className="acn-fre-card-titulo" title={f.descricao || ''}>{f.descricao || '(sem descrição)'}</strong>
      {f.vinculo_desc && <div className="acn-terc-card-lig" title={f.vinculo_desc}><Icone path={mdiLinkVariant} size={13} />{f.vinculo_desc}</div>}
      {(f.origem || f.destino) && (
        <div className="acn-fre-rota" title={`${f.origem || '—'} → ${f.destino || '—'}`}>
          <span>{f.origem || '—'}</span><Icone path={mdiArrowRight} size={13} /><span>{f.destino || '—'}</span>
        </div>
      )}
      <div className="acn-terc-card-meta">
        <span title="Entrega prevista"><Icone path={mdiCalendarOutline} size={13} />{prevista ? `Prev. ${prevista}` : 'Sem data prevista'}</span>
        {cg && <span title="Volumes e peso"><Icone path={mdiPackageVariantClosed} size={13} />{cg}</span>}
      </div>
      {(f.transportadora || (verValor && f.valor_frete)) && (
        <div className="acn-fre-transp" title="Transportadora e valor do frete">
          <Icone path={mdiTruckOutline} size={13} />
          <span>{f.transportadora || '—'}</span>
          {verValor && f.valor_frete != null && Number(f.valor_frete) > 0 && <strong className="acn-fre-valor">{reais(f.valor_frete)}</strong>}
          {s === 'transito' && temRastreio && <span className="acn-fraco" title="Tem CT-e ou código de rastreio">· rastreável</span>}
        </div>
      )}
      {selos.length > 0 && <div className="acn-terc-card-selos">{selos.map(x => <Selo key={x.chave} familia={x.familia} ponto={false} title={x.dica}>{x.texto}</Selo>)}</div>}
      <div className="acn-terc-card-pe">
        <span title={f.criado_por_nome ? `Aberto por ${f.criado_por_nome}` : undefined}>{idade?.frase || ''}</span>
        <Botao pequeno variante={s === 'cotacao' || s === 'pronto' || (s === 'aprovacao' && euAprovo) ? 'primario' : 'secundario'} onClick={e => { e.stopPropagation(); aoAbrir(f); }}>{acao.rotulo}</Botao>
      </div>
    </div>
  );
}

// ═══ O QUADRO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function QuadroDeFretes({ colunas, fretes, ctx, verValor, naoLidos, aoAbrir, aoSoltar, itensDoMenu }: {
  colunas: ColunaDoFrete[]; fretes: FreteLog[]; ctx: ContextoDoFrete; verValor: boolean; naoLidos: Set<string>;
  aoAbrir: (f: FreteLog) => void; aoSoltar: (f: FreteLog, coluna: SituacaoDoFrete) => void; itensDoMenu: (f: FreteLog) => ItemMenu[];
}) {
  const arrastando = useRef<FreteLog | null>(null);
  const [soltarEm, setSoltarEm] = useState<string | null>(null);
  const soltar = (e: React.DragEvent, coluna: SituacaoDoFrete) => {
    e.preventDefault(); setSoltarEm(null);
    const f = arrastando.current; arrastando.current = null;
    if (f && situacaoDoFrete(f) !== coluna) aoSoltar(f, coluna);
  };
  return (
    <div className={'acn-terc-quadro acn-fre-quadro' + (colunas.length === 5 ? ' c5' : colunas.length === 4 ? ' c4' : colunas.length === 1 ? ' c1' : '')} data-colunas={colunas.length}>
      {colunas.map(col => {
        const cartoes = ordenarDaColuna(fretes.filter(f => situacaoDoFrete(f) === col.id), col.id, ctx);
        const soma = verValor ? somaDoValor(cartoes) : null;
        return (
          <section key={col.id} className={'acn-terc-col acn-fre-col' + (soltarEm === col.id ? ' alvo' : '')} data-coluna={col.id} aria-label={col.rotulo}
            onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
            onDrop={e => soltar(e, col.id)}>
            <header className="acn-terc-col-cab" title={col.ajuda}>
              <span>{col.rotulo}</span>
              <em data-contagem>{cartoes.length}{soma != null && cartoes.length > 0 ? ` · ${reais(soma)}` : ''}</em>
            </header>
            <div className="acn-terc-col-corpo">
              {cartoes.map(f => (
                <CartaoDoFrete key={f.id} f={f} ctx={ctx} verValor={verValor} novo={naoLidos.has(String(f.id))}
                  arrastavel={col.id === 'cotacao' || col.id === 'aprovacao' || col.id === 'pronto' || col.id === 'transito'}
                  aoAbrir={aoAbrir} aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} itensDoMenu={itensDoMenu} />
              ))}
              {cartoes.length === 0 && <div className="acn-terc-col-vazia">{col.vazia}</div>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ═══ A LISTA ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function ListaDeFretes({ fretes, ctx, verValor, naoLidos, aoAbrir, itensDoMenu }: {
  fretes: FreteLog[]; ctx: ContextoDoFrete; verValor: boolean; naoLidos: Set<string>; aoAbrir: (f: FreteLog) => void; itensDoMenu: (f: FreteLog) => ItemMenu[];
}) {
  const ordem: SituacaoDoFrete[] = ['cotacao', 'aprovacao', 'pronto', 'transito', 'entregue', 'cancelado'];
  const linhas = ordem.flatMap(s => ordenarDaColuna(fretes.filter(f => situacaoDoFrete(f) === s), s, ctx));
  if (!linhas.length) return null;
  return (
    <div className="acn-rolagem">
      <table className="acn-tabela acn-densa acn-fre-lista">
        <thead>
          <tr><th>Sentido</th><th>Frete</th><th>Transportadora</th>{verValor && <th>Valor</th>}<th>Situação</th><th>Datas</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {linhas.map(f => {
            const s = situacaoDoFrete(f);
            const selos = selosDoFrete(f, ctx);
            const critico = selos.some(x => x.familia === 'erro');
            const acao = acaoPrincipalDoFrete(s, ctx.euAprovo(f));
            return (
              <tr key={f.id} data-frete={f.id} data-situacao={s} className={naoLidos.has(String(f.id)) ? 'acn-linha-nova' : critico ? 'acn-linha-alerta' : undefined}>
                <td><TagDoSentido f={f} /></td>
                <td className="acn-texto-longo acn-texto-medio">
                  <strong>{f.descricao}</strong>
                  {f.vinculo_desc && <div className="acn-sub-info">{f.vinculo_desc}</div>}
                  {(f.origem || f.destino) && <div className="acn-sub-info">{f.origem || '—'} → {f.destino || '—'}</div>}
                </td>
                <td>{f.transportadora || '—'}{f.transportadora && (f.numero_cte || f.codigo_rastreio) && <div className="acn-sub-info">{f.numero_cte && 'CT-e'}{f.numero_cte && f.codigo_rastreio && ' · '}{f.codigo_rastreio && 'rastreio'}</div>}</td>
                {verValor && <td className="acn-num">{f.valor_frete != null && Number(f.valor_frete) > 0 ? reais(f.valor_frete) : '—'}</td>}
                <td>
                  <Selo status={f.status} />
                  {selos.length > 0 && <div className="acn-selos">{selos.map(x => <Selo key={x.chave} familia={x.familia} ponto={false} title={x.dica}>{x.texto}</Selo>)}</div>}
                </td>
                <td className="acn-fraco">
                  {f.data_prevista && <div>Prev: {dataBR(f.data_prevista)}</div>}
                  {f.data_coleta && <div>Coleta: {new Date(f.data_coleta).toLocaleString('pt-BR')}</div>}
                  {f.data_entrega && <div>Entrega: {new Date(f.data_entrega).toLocaleString('pt-BR')}</div>}
                </td>
                <td>
                  <div className="acn-acoes-linha quebra">
                    <Botao pequeno variante={s === 'cotacao' ? 'primario' : 'secundario'} onClick={() => aoAbrir(f)}>{acao.rotulo}</Botao>
                    <MenuAcoes itens={itensDoMenu(f)} rotulo="Mais ações do frete" />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export { COLUNA_DOS_CANCELADOS, sufixoPlural };
