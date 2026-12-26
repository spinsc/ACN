// As peças de tela do quadro de fretes (Logística > Fretes, 02/12/2026): os números do topo, o quadro em colunas com o cartão arrastável, a lista e a faixa de etapas da janela do frete.
// Só desenha e avisa o que foi feito (abrir, soltar numa coluna, menu): quem decide e quem grava é `FretesPanel.tsx`, e as regras (coluna, selos, filtros, ordem) são de `FretesQuadro.ts`.
// Soltar um cartão numa coluna NÃO grava: a tela de fora abre a janela do passo certo (cotações, aprovação ou canhoto), porque cada passo pede um dado.
import React, { useMemo, useRef, useState } from 'react';
import { mdiArrowRight, mdiCalendarOutline, mdiLinkVariant, mdiPackageVariantClosed, mdiTrayArrowDown, mdiTrayArrowUp, mdiTruckOutline, mdiCheck } from '@mdi/js';
import Icone from './Icone';
import { Botao, MenuAcoes, Selo } from './Interface';
import { AcoesVn, DadosVn, FaixaVn, LinhaVn, ParteVn, SeloVn, TituloVn } from './VisualNovo';   // visual novo (etapa 12, 25/12/2026)
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { ItemVn, ListaDetalhe } from './VisualNovoLista';
import type { GrupoVn, TomVn } from './VisualNovoRegras';
import { SeletorEtapas, etapaInicial, useCelular } from './Celular';
import type { ItemMenu } from './Interface';
import type { FreteLog } from './LogisticaTipos';
import {
  acaoPrincipalDoFrete, colunasDoQuadro, COLUNA_DOS_CANCELADOS, dataBR, ehDeSaida, estaEmAberto, FRASE_DA_SITUACAO, fraseDoMaisAntigo, idadeDoFrete, ordenarDaColuna, PRAZO_COTACAO_LONGA_DIAS, selosDoFrete, situacaoDoFrete, somaDoValor,
} from './FretesQuadro';
import type { ColunaDoFrete, ContextoDoFrete, FiltroDoQuadro, ResumoDoQuadro, SeloDoFrete, SituacaoDoFrete } from './FretesQuadro';

const reais = (v: unknown): string => { const n = Number(v); return Number.isFinite(n) ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n) : '—'; };
const dataHora = (t: unknown): string => (t ? new Date(String(t)).toLocaleString('pt-BR') : '—');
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
    <ol className="acn-vn-passos acn-fre-etapas" aria-label="Etapas do frete">
      {etapas.map((e, i) => {
        const pulada = e.id === 'aprovacao' && i < posicao && !passouPelaAprovacao;
        const estado = i === posicao ? 'atual' : i < posicao ? (pulada ? 'pulada' : 'feita') : 'falta';
        return (
          <li key={e.id} className={'acn-fre-etapa ' + estado} data-passo={estado === 'atual' ? 'agora' : estado === 'feita' ? 'feito' : undefined} aria-current={estado === 'atual' ? 'step' : undefined} title={pulada ? 'Não precisou de aprovação (o valor ficou dentro da alçada).' : undefined}>
            <i>{estado === 'feita' ? <Icone path={mdiCheck} size={16} title="feita" /> : pulada ? '–' : i + 1}</i>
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
    <CartaoDoQuadroVn className={'acn-fre-card ' + (ehDeSaida(f) ? 'saida' : 'entrada') + (arrastavel ? ' arrastavel' : '') + (critico ? ' critico' : '') + (novo ? ' novo' : '')} tom={critico ? 'ruim' : 'neutro'}
      data-frete={f.id} data-situacao={s} role="group" aria-label={`Frete ${f.descricao || ''}, ${FRASE_DA_SITUACAO[s]}`}
      draggable={arrastavel}
      onDragStart={e => { e.dataTransfer.setData('text/plain', String(f.id)); e.dataTransfer.effectAllowed = 'move'; aoComecar(f); }}
      onDragEnd={aoTerminar}
      onAbrir={() => aoAbrir(f)}
      codigo={<span className="acn-fre-card-titulo" title={f.descricao || ''}>{f.descricao || '(sem descrição)'}</span>}
      canto={<MenuAcoes itens={itensDoMenu(f)} rotulo="Mais ações do frete" />}
      selo={<>
        <TagDoSentido f={f} />{novo && <Selo familia="info" ponto={false} title="Novo ou mexido desde a sua última visita.">Novo</Selo>}
        {selos.map(x => <Selo key={x.chave} familia={x.familia} ponto={false} title={x.dica}>{x.texto}</Selo>)}
      </>}>
      <div className="acn-adp-linhas acn-fre-linhas">
        {f.vinculo_desc && <span title={f.vinculo_desc}><Icone path={mdiLinkVariant} size={13} /> {f.vinculo_desc}</span>}
        {(f.origem || f.destino) && <span title={`${f.origem || '—'} → ${f.destino || '—'}`}>{f.origem || '—'} <Icone path={mdiArrowRight} size={13} /> {f.destino || '—'}</span>}
        <span title="Entrega prevista"><Icone path={mdiCalendarOutline} size={13} /> {prevista ? `Prev. ${prevista}` : 'Sem data prevista'}</span>
        {cg && <span title="Volumes e peso"><Icone path={mdiPackageVariantClosed} size={13} /> {cg}</span>}
        {(f.transportadora || (verValor && f.valor_frete)) && (
          <span title="Transportadora e valor do frete"><Icone path={mdiTruckOutline} size={13} /> {f.transportadora || '—'}
            {verValor && f.valor_frete != null && Number(f.valor_frete) > 0 && <strong className="acn-fre-valor"> · {reais(f.valor_frete)}</strong>}
            {s === 'transito' && temRastreio && <span title="Tem CT-e ou código de rastreio"> · rastreável</span>}
          </span>
        )}
      </div>
      <div className="acn-adp-pe">
        <span className="acn-fre-idade" title={f.criado_por_nome ? `Aberto por ${f.criado_por_nome}` : undefined}>{idade?.frase || ''}</span>
        <Botao pequeno variante={s === 'cotacao' || s === 'pronto' || (s === 'aprovacao' && euAprovo) ? 'primario' : 'secundario'} onClick={() => aoAbrir(f)}>{acao.rotulo}</Botao>
      </div>
    </CartaoDoQuadroVn>
  );
}

// ═══ O QUADRO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function QuadroDeFretes({ colunas, fretes, ctx, verValor, naoLidos, aoAbrir, aoSoltar, itensDoMenu }: {
  colunas: ColunaDoFrete[]; fretes: FreteLog[]; ctx: ContextoDoFrete; verValor: boolean; naoLidos: Set<string>;
  aoAbrir: (f: FreteLog) => void; aoSoltar: (f: FreteLog, coluna: SituacaoDoFrete) => void; itensDoMenu: (f: FreteLog) => ItemMenu[];
}) {
  const arrastando = useRef<FreteLog | null>(null);
  const [soltarEm, setSoltarEm] = useState<string | null>(null);
  const celular = useCelular();
  const [etapaCel, setEtapaCel] = useState('');
  const soltar = (e: React.DragEvent, coluna: SituacaoDoFrete) => {
    e.preventDefault(); setSoltarEm(null);
    const f = arrastando.current; arrastando.current = null;
    if (f && situacaoDoFrete(f) !== coluna) aoSoltar(f, coluna);
  };
  const prontas = colunas.map(col => ({ col, cartoes: ordenarDaColuna(fretes.filter(f => situacaoDoFrete(f) === col.id), col.id, ctx) }));
  const coluna = ({ col, cartoes }: typeof prontas[number]) => {
    const soma = verValor ? somaDoValor(cartoes) : null;
    return (
      <ColunaVn key={col.id} titulo={col.rotulo} ajuda={col.ajuda} contagem={cartoes.length} className="acn-fre-col" data-coluna={col.id} alvo={soltarEm === col.id}
        extra={soma != null && cartoes.length > 0 ? <span className="acn-fre-soma" title="A soma do valor dos fretes desta coluna">{reais(soma)}</span> : undefined}
        onDragOver={e => { e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
        onDrop={e => soltar(e, col.id)}>
        {cartoes.map(f => (
          <CartaoDoFrete key={f.id} f={f} ctx={ctx} verValor={verValor} novo={naoLidos.has(String(f.id))}
            arrastavel={col.id === 'cotacao' || col.id === 'aprovacao' || col.id === 'pronto' || col.id === 'transito'}
            aoAbrir={aoAbrir} aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} itensDoMenu={itensDoMenu} />
        ))}
        {cartoes.length === 0 && <p className="acn-adp-vazio">{col.vazia}</p>}
      </ColunaVn>
    );
  };
  // no celular, uma etapa por vez (as outras ficam na faixa, com a contagem)
  if (celular && prontas.length > 1) {
    const etapas = prontas.map(x => ({ id: x.col.id, titulo: x.col.rotulo, total: x.cartoes.length }));
    const ativa = etapas.some(e => e.id === etapaCel) ? etapaCel : etapaInicial(etapas);
    return (
      <div className="acn-adp-celular">
        <SeletorEtapas etapas={etapas} ativa={ativa} onChange={setEtapaCel} />
        <QuadroVn rotulo="Fretes por etapa" className="acn-fre-quadro" data-colunas={colunas.length}>{prontas.filter(x => x.col.id === ativa).map(coluna)}</QuadroVn>
      </div>
    );
  }
  return <QuadroVn rotulo="Fretes por etapa" className="acn-fre-quadro" data-colunas={colunas.length}>{prontas.map(coluna)}</QuadroVn>;
}

// ═══ A LISTA, COM O FRETE AO LADO (visual novo, etapa 12, 25/12/2026) ════════════════════════════════════════════════════════════════════════════
const TOM_DO_SELO: Partial<Record<SeloDoFrete['familia'], TomVn>> = { erro: 'ruim', atencao: 'atencao', info: 'info', ok: 'bom' };
export const tomDoSelo = (s: Pick<SeloDoFrete, 'familia'>): TomVn => TOM_DO_SELO[s.familia] ?? 'neutro';
const TOM_DA_SITUACAO: Record<SituacaoDoFrete, TomVn> = { cotacao: 'neutro', aprovacao: 'atencao', pronto: 'info', transito: 'info', entregue: 'bom', cancelado: 'neutro' };
const ORDEM_DO_TOM: TomVn[] = ['ruim', 'atencao', 'info', 'bom', 'neutro', 'prazo'];
const ORDEM_DAS_ETAPAS: SituacaoDoFrete[] = ['cotacao', 'aprovacao', 'pronto', 'transito', 'entregue', 'cancelado'];
/** Os fretes na ordem do quadro, etapa por etapa: a Lista e a Tabela mostram a mesma sequência. */
const naOrdemDoQuadro = (fretes: FreteLog[], ctx: ContextoDoFrete): FreteLog[] => ORDEM_DAS_ETAPAS.flatMap(s => ordenarDaColuna(fretes.filter(f => situacaoDoFrete(f) === s), s, ctx));

export function ListaDosFretes({ fretes, todos, ctx, verValor, naoLidos, erro, buscando, escolhido, aoEscolher, aoAbrir, itensDoMenu, passouPelaAprovacao, retirada }: {
  /** os que passam nos filtros (a lista) e todos os lidos (o detalhe mostra sempre a última leitura, mesmo do que o filtro esconde) */
  fretes: FreteLog[]; todos: FreteLog[]; ctx: ContextoDoFrete; verValor: boolean; naoLidos: Set<string>; erro: boolean; buscando: boolean; escolhido: string | null; aoEscolher: (id: string | null) => void;
  aoAbrir: (f: FreteLog) => void; itensDoMenu: (f: FreteLog) => ItemMenu[]; passouPelaAprovacao: (f: FreteLog) => boolean;
  /** o quadro "Retirada da carga" do frete de saída */
  retirada: (f: FreteLog) => React.ReactNode;
}) {
  const linhas = useMemo(() => naOrdemDoQuadro(fretes, ctx), [fretes, ctx]);
  // o entregue não pede ação: começa recolhido, a não ser que a pessoa esteja buscando
  const grupos: GrupoVn[] = [...colunasDoQuadro(true), COLUNA_DOS_CANCELADOS].map(c => ({ id: c.id, rotulo: c.rotulo, fechado: c.id === 'entregue' && !buscando }));

  const linha = (f: FreteLog) => {
    const novo = naoLidos.has(String(f.id));
    const principal = [...selosDoFrete(f, ctx)].sort((a, b) => ORDEM_DO_TOM.indexOf(tomDoSelo(a)) - ORDEM_DO_TOM.indexOf(tomDoSelo(b)))[0];
    return (
      <ItemVn codigo={<>{f.descricao || '(sem descrição)'}{novo && <em className="acn-fre-novo" title="Novo ou mexido desde a sua última visita."> · novo</em>}</>}
        selo={principal && <SeloVn tom={tomDoSelo(principal)} title={principal.dica}>{principal.texto}</SeloVn>}
        titulo={f.vinculo_desc || undefined}
        sub={[ehDeSaida(f) ? 'Saída' : 'Entrada', f.destino && `para ${f.destino}`, f.data_prevista ? `prev. ${dataBR(f.data_prevista)}` : 'sem data prevista', f.transportadora].filter(Boolean).join(' · ')} />
    );
  };
  return (
    <ListaDetalhe<FreteLog> itens={linhas} chave={f => String(f.id)} escolhido={escolhido} onEscolher={aoEscolher} rotulo="lista de fretes" linha={linha}
      grupos={grupos} grupoDe={situacaoDoFrete}
      detalhe={f => {
        const atual = todos.find(x => x.id === f.id) ?? f;
        return <DetalheDoFrete f={atual} ctx={ctx} verValor={verValor} passouPelaAprovacao={passouPelaAprovacao(atual)} aoAbrir={aoAbrir} itensDoMenu={itensDoMenu} retirada={retirada(atual)} />;
      }}
      avisoFora={erro ? null : undefined}
      aviso={linhas.length ? undefined : <div className="acn-empty">{erro ? 'Não foi possível ler: veja o aviso no alto.' : 'Nenhum frete com este filtro.'}</div>}
      semEscolha="Escolha um frete da lista para ver a rota, a carga e o próximo passo." />
  );
}

/** O frete ao lado da lista: o que ele é, o que falta e o próximo passo. Só mostra o que o quadro já leu; cotações, aprovação, rastreio e canhoto se resolvem na janela do frete. */
function DetalheDoFrete({ f, ctx, verValor, passouPelaAprovacao, aoAbrir, itensDoMenu, retirada }: {
  f: FreteLog; ctx: ContextoDoFrete; verValor: boolean; passouPelaAprovacao: boolean; aoAbrir: (f: FreteLog) => void; itensDoMenu: (f: FreteLog) => ItemMenu[]; retirada: React.ReactNode;
}) {
  const s = situacaoDoFrete(f);
  const selos = selosDoFrete(f, ctx);
  const acao = acaoPrincipalDoFrete(s, ctx.euAprovo(f));
  const medidas = f.medida_altura || f.medida_largura || f.medida_comprimento ? `${f.medida_altura || '—'} × ${f.medida_largura || '—'} × ${f.medida_comprimento || '—'} cm` : 'não informadas';
  return (
    <div data-teste="detalhe-do-frete" data-frete={f.id}>
      <TituloVn selos={<><SeloVn tom={TOM_DA_SITUACAO[s]}>{FRASE_DA_SITUACAO[s]}</SeloVn><TagDoSentido f={f} /></>} sub={f.vinculo_desc || undefined}>{f.descricao || '(sem descrição)'}</TituloVn>
      <EtapasDoFrete situacao={s} passouPelaAprovacao={passouPelaAprovacao} />
      {s === 'cancelado' && <FaixaVn tom="info">{f.observacoes || 'Frete cancelado.'}</FaixaVn>}
      <DadosVn dados={[
        s === 'entregue' ? { rotulo: 'Entregue em', valor: dataHora(f.data_entrega) } : { rotulo: 'Entrega prevista', valor: f.data_prevista ? dataBR(f.data_prevista) : 'sem data' },
        { rotulo: 'Transportadora', valor: f.transportadora || '—' },
        ...(verValor ? [{ rotulo: 'Valor do frete', valor: f.valor_frete != null && Number(f.valor_frete) > 0 ? reais(f.valor_frete) : '—' }] : []),
        { rotulo: 'Volumes e peso', valor: carga(f) || '—' },
      ]} />
      <AcoesVn fim={<MenuAcoes itens={itensDoMenu(f)} rotulo="Mais ações do frete" />}>
        <Botao variante={estaEmAberto(f) ? 'primario' : 'secundario'} onClick={() => aoAbrir(f)}>{acao.rotulo}</Botao>
      </AcoesVn>
      {selos.length > 0 && (
        <ParteVn titulo="Situação">
          <ul className="acn-fre-situacao">{selos.map(x => <li key={x.chave}><SeloVn tom={tomDoSelo(x)}>{x.texto}</SeloVn>{x.dica && <span>{x.dica}</span>}</li>)}</ul>
        </ParteVn>
      )}
      {retirada}
      <ParteVn titulo="O transporte">
        <div className="acn-pcp-caixa">
          <LinhaVn nome="Rota">{f.origem || '—'} → {f.destino || '—'}</LinhaVn>
          {f.destino_endereco && <LinhaVn nome="Endereço de entrega">{f.destino_endereco}</LinhaVn>}
          {(f.destino_destinatario || f.destino_telefone) && <LinhaVn nome="Quem recebe">{[f.destino_destinatario, f.destino_telefone].filter(Boolean).join(' · ')}</LinhaVn>}
          <LinhaVn nome="Medidas (A × L × C)">{medidas}</LinhaVn>
          {f.numero_cte && <LinhaVn nome="CT-e">{f.numero_cte}</LinhaVn>}
          {f.codigo_rastreio && <LinhaVn nome="Rastreio">{f.codigo_rastreio}</LinhaVn>}
          {f.data_coleta && <LinhaVn nome="Coletado em">{dataHora(f.data_coleta)}</LinhaVn>}
          {f.justificativa_vencedora && <LinhaVn nome="Por que esta transportadora">{f.justificativa_vencedora}</LinhaVn>}
          <LinhaVn nome="Aberto por">{f.criado_por_nome || '—'} · {dataBR(f.criado_em)}</LinhaVn>
        </div>
      </ParteVn>
    </div>
  );
}

// ═══ A TABELA (todas as colunas; era a "Lista" até 25/12/2026) ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function TabelaDeFretes({ fretes, ctx, verValor, naoLidos, aoAbrir, itensDoMenu }: {
  fretes: FreteLog[]; ctx: ContextoDoFrete; verValor: boolean; naoLidos: Set<string>; aoAbrir: (f: FreteLog) => void; itensDoMenu: (f: FreteLog) => ItemMenu[];
}) {
  const linhas = naOrdemDoQuadro(fretes, ctx);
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
