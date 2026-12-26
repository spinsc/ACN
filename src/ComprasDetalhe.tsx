// O pedido de compra no quadro (cartão) e ao lado da lista (detalhe): etapa 10 do visual novo, 25/12/2026. Só mostra; o que cada botão faz está no ComprasTab.tsx, que passa o contexto.
import React from 'react';
import { mdiAccountOutline, mdiClipboardTextOutline, mdiFactory, mdiLinkVariant, mdiMagnify, mdiPackageVariantClosed, mdiPencilOutline, mdiPlus } from '@mdi/js';
import { PrevisaoDoPedido } from './ComprasEntregasView';
import { entregasDoPedido, temEntrega } from './ComprasEntregas';
import { aguardandoColeta, ehColeta } from './ComprasFluxo';
import { DEVOLVIDA, temMarcaDeCorrigido } from './ComprasDevolucao';
import { DESCARTADA, ETAPAS_COMPRA } from './ComprasEtapas';
import { seloDoPedido, tomDoPedido } from './ComprasLista';
import { DescricaoCompacta, FAMILIA_COMPRA, SeloOrigemCompra, VinculoLinkCompra } from './ComprasPecas';
import type { DepartamentoDeCompras, ItemDoPedido, LinhaDeEntrega } from './ComprasTipos';
import { SeloDaEmpresa } from './EscolhaDeEmpresa';
import Icone from './Icone';
import { Botao, MenuAcoes, Selo, type ItemMenu } from './Interface';
import Linkify from './Linkify';
import { nomeDoPedido } from './NomeDoPedido';
import type { PedidoCompra } from './PedidoCompraTipo';
import { observacoesSemPrioridade, prioridadeDoPedido } from './PedidoDaFaltaDaOp';
import { AcoesVn, DadosVn, FaixaVn, LinhaVn, ParteVn, PassosVn, SeloVn, TituloVn } from './VisualNovo';
import { ItemVn } from './VisualNovoLista';
import { CartaoDoQuadroVn } from './VisualNovoQuadro';

export type PassoDaCompra = { rotulo: string; curto?: string; icone: string; agir: () => void; titulo?: string };
export type ContextoDoCompras = {
  linhas: LinhaDeEntrega[]; hoje: string; canVerValor: boolean; gestor: boolean;
  /** relendo depois de uma ação: os botões esperam, para ninguém agir sobre a etapa antiga */
  lendo: boolean;
  departamentos: DepartamentoDeCompras[];
  passo: (p: PedidoCompra) => PassoDaCompra | null;
  menu: (p: PedidoCompra) => ItemMenu[];
  data: (d: string | null | undefined) => React.ReactNode;
  valor: (v: unknown) => string;
  abrirOp: (p: PedidoCompra) => void; abrirProposta: (p: PedidoCompra) => void;
  resumo: (p: PedidoCompra) => void; cotacoes: (p: PedidoCompra) => void;
  centro: (p: PedidoCompra) => void; departamento: (p: PedidoCompra) => void; prometido: (p: PedidoCompra) => void; prazoDeEntrega: (p: PedidoCompra) => void;
};

/** Enquanto relê, o que está dentro não se clica nem recebe o Tab. */
export const Espera = ({ lendo, children }: { lendo: boolean; children: React.ReactNode }) => <div className="acn-cpr-espera" inert={lendo || undefined}>{children}</div>;

/** onde o material está, quando o próximo passo não é um botão do Compras */
export const esperaDaLogistica = (p: PedidoCompra): string => p.status_compra !== 'Comprado' || aguardandoColeta(p) ? '' : ehColeta(p) ? 'Coletada, aguarda conferência na Logística' : 'Aguarda recebimento na Logística';

/** os selos que se somam ao principal: iguais no cartão e no detalhe */
function SelosDoPedido({ p, ctx }: { p: PedidoCompra; ctx: ContextoDoCompras }) {
  const s = seloDoPedido(p, ctx.linhas, ctx.hoje);
  return (
    <>
      {s && <SeloVn tom={s.tom} title={s.titulo}>{s.texto}</SeloVn>}
      {p.reprocessos > 0 && <SeloVn tom="atencao" title="Voltou de etapa: o motivo está no Resumo">Reprocesso nº {p.reprocessos}</SeloVn>}
      {temMarcaDeCorrigido(p) && <SeloVn tom="bom" title="O solicitante corrigiu o pedido e o devolveu ao Compras">Corrigido pelo solicitante</SeloVn>}
      {ehColeta(p) && p.coletado_em && <SeloVn tom="bom" title="Mercadoria já coletada">Coletado</SeloVn>}
      <SeloOrigemCompra p={p} />
    </>
  );
}

const motivoDaParada = (p: PedidoCompra): string => p.status_compra === DEVOLVIDA ? String(p.motivo_devolucao || '') : p.status_compra === DESCARTADA ? String(p.motivo_descarte || '') : '';

export function CartaoDoPedido({ p, ctx, naoLida, children, ...arrastar }: { p: PedidoCompra; ctx: ContextoDoCompras; naoLida: boolean; children?: React.ReactNode } & Omit<React.HTMLAttributes<HTMLElement>, 'onClick' | 'title'>) {
  const passo = ctx.passo(p), motivo = motivoDaParada(p);
  return (
    <CartaoDoQuadroVn {...arrastar} className={'acn-cmp-card' + (arrastar.className ? ' ' + arrastar.className : '')} data-pedido={p.numero_pedido || p.id} codigo={p.numero_pedido || '—'} tom={tomDoPedido(p, ctx.linhas, ctx.hoje)}
      onAbrir={() => { if (!ctx.lendo) ctx.resumo(p); }} canto={<Espera lendo={ctx.lendo}><MenuAcoes itens={ctx.menu(p)} rotulo="Etapa, edição e descarte" /></Espera>} selo={<SelosDoPedido p={p} ctx={ctx} />}
      titulo={<DescricaoCompacta texto={nomeDoPedido(p)} />} sub={['Qtd ' + (p.quantidade || 1), p.fornecedor, p.opl && 'OP ' + p.opl, p.numero_oc].filter(Boolean).join(' · ')}>
      <div className="acn-adp-linhas">
        <VinculoLinkCompra p={p} compacto />
        {naoLida && <span data-tom="info">Alterada desde que você viu</span>}
        {motivo && <span title={motivo}>{motivo.slice(0, 70)}{motivo.length > 70 ? '…' : ''}</span>}
        {(temEntrega(p) || p.data_prevista_recebimento) && <span className="acn-cpr-data">{temEntrega(p) ? <>{entregasDoPedido(p, ctx.linhas).length === 1 && (ehColeta(p) ? 'Coleta ' : 'Entrega ')}<PrevisaoDoPedido pedido={p} linhas={ctx.linhas} comAno /></> : <>Previsão {ctx.data(p.data_prevista_recebimento)}</>}</span>}
        {ctx.canVerValor && p.valor_compra ? <strong className="acn-num acn-cpr-valor">{ctx.valor(p.valor_compra)}</strong> : null}
      </div>
      {passo && <div className="acn-adp-pe"><Espera lendo={ctx.lendo}><Botao pequeno variante="primario" icone={passo.icone} title={passo.titulo} onClick={passo.agir}>{passo.curto || passo.rotulo}</Botao></Espera></div>}
      {children}
    </CartaoDoQuadroVn>
  );
}

export function LinhaDoPedido({ p, ctx, naoLida }: { p: PedidoCompra; ctx: ContextoDoCompras; naoLida: boolean }) {
  const s = seloDoPedido(p, ctx.linhas, ctx.hoje);
  return (
    <ItemVn codigo={p.numero_pedido || '—'} titulo={<span className="acn-set-item-desc">{nomeDoPedido(p) || 'Sem descrição'}</span>}
      selo={s ? <SeloVn tom={s.tom} title={s.titulo}>{s.texto}</SeloVn> : temMarcaDeCorrigido(p) ? <SeloVn tom="bom">Corrigido</SeloVn> : p.reprocessos > 0 ? <SeloVn tom="atencao">Reprocesso</SeloVn> : undefined}
      sub={[p.opl && 'OP ' + p.opl, p.fornecedor, ctx.canVerValor && p.valor_compra ? ctx.valor(p.valor_compra) : `Qtd ${p.quantidade || 1}`, p.criado_por_nome && 'pedido por ' + p.criado_por_nome].filter(Boolean).join(' · ')}
      extra={naoLida && <span className="acn-pcp-avisos"><em>Alterada desde que você viu</em></span>} />
  );
}

/** `ativo` = o pedido ainda está na leitura de agora; a cópia antiga fica sem botões, e a faixa diz por quê (mudou de situação, ou a leitura falhou). */
export function DetalheDoPedido({ p, ctx, ativo, relendo, falhou, naoLida, verTodas }: { p: PedidoCompra; ctx: ContextoDoCompras; ativo: boolean; relendo: boolean; falhou: boolean; naoLida: boolean; verTodas?: () => void }) {
  const status = p.status_compra ?? '', etapa = ETAPAS_COMPRA.indexOf(status), passo = ctx.passo(p), motivo = motivoDaParada(p), espera = esperaDaLogistica(p);
  const itens: ItemDoPedido[] = Array.isArray(p.itens) ? p.itens.filter((i: ItemDoPedido) => String(i?.nome || '').trim()) : [];
  const dep = ctx.departamentos.find(d => d.id === p.departamento_id), obs = observacoesSemPrioridade(p.observacoes_compra), prioridade = prioridadeDoPedido(p.observacoes_compra);
  const mudar = (oQue: string, tem: boolean, acao: () => void) => ativo && <Botao pequeno variante="discreto" icone={tem ? mdiPencilOutline : mdiPlus} disabled={ctx.lendo} title={`${tem ? 'Alterar' : 'Definir'} ${oQue}`} aria-label={tem ? `Alterar ${oQue}` : undefined} onClick={acao}>{tem ? undefined : 'Definir'}</Botao>;
  return (
    <div data-teste="cmp-detalhe" data-pedido={p.numero_pedido || p.id}>
      <TituloVn selos={<><Selo familia={FAMILIA_COMPRA[status] || 'neutro'}>{status || '—'}</Selo>{naoLida && <SeloVn tom="info">Alterada desde que você viu</SeloVn>}</>}
        sub={[p.numero_oc, 'Qtd ' + (p.quantidade || 1), p.criado_por_nome && `pedido por ${p.criado_por_nome}`].filter(Boolean).join(' · ')}>{p.numero_pedido || '—'}</TituloVn>
      <div className="acn-selos acn-set-det-selos"><SelosDoPedido p={p} ctx={ctx} />{prioridade && prioridade !== 'OP parada' && <SeloVn>Prioridade {prioridade}</SeloVn>}<SeloDaEmpresa empresa={p.empresa} prefixo="Quem compra:" /></div>
      {!ativo && !relendo && <FaixaVn tom={falhou ? 'ruim' : 'info'} titulo={falhou ? 'Não foi possível reler este pedido.' : 'Este pedido mudou de situação.'} acao={!falhou && verTodas && <Botao pequeno onClick={verTodas}>Ver todas</Botao>}>O que aparece aqui é a leitura de antes.</FaixaVn>}
      {motivo && <FaixaVn tom="atencao" titulo={status === DEVOLVIDA ? 'Devolvida ao solicitante para corrigir.' : 'Solicitação descartada.'}>{motivo}</FaixaVn>}
      {etapa >= 0 && <PassosVn etapas={ETAPAS_COMPRA} atual={etapa} />}
      {espera && <FaixaVn tom="info" icone={mdiPackageVariantClosed} titulo={espera}>O recebimento, com a nota e a conferência, é registrado na aba Logística.</FaixaVn>}
      {ativo && <Espera lendo={ctx.lendo}><AcoesVn fim={<MenuAcoes itens={ctx.menu(p)} rotulo="Etapa, edição e descarte" />}>
        {passo && <Botao variante="primario" icone={passo.icone} title={passo.titulo} onClick={passo.agir}>{passo.rotulo}</Botao>}
        {['Aprovado', 'Comprado'].includes(status) && <Botao icone={mdiMagnify} title="Ver cotações e corrigir valores se necessário" onClick={() => ctx.cotacoes(p)}>Ver/Corrigir Cotações</Botao>}
        <Botao icone={mdiClipboardTextOutline} title="Resumo da solicitação" onClick={() => ctx.resumo(p)}>Resumo</Botao>
      </AcoesVn></Espera>}
      <DadosVn dados={[
        { rotulo: 'Fornecedor', valor: p.fornecedor || '—' },
        ...(ctx.canVerValor ? [{ rotulo: 'Valor da compra', valor: ctx.valor(p.valor_compra) }] : []),
        { rotulo: ehColeta(p) ? 'Coleta marcada' : 'Prev. recebimento', valor: <span className="acn-cpr-campo">{temEntrega(p) ? <PrevisaoDoPedido pedido={p} linhas={ctx.linhas} comAno /> : ctx.data(p.data_prevista_recebimento)}{ctx.gestor && status === 'Comprado' && mudar('o prazo de entrega', true, () => ctx.prazoDeEntrega(p))}</span> },
        { rotulo: 'Prazo prometido', titulo: p.prazo_prometido_entrega ? (p.prazo_prometido_destino === 'cliente' ? 'Prometido ao cliente' : 'Prometido à Produção') : undefined,
          valor: <span className="acn-cpr-campo">{p.prazo_prometido_entrega && <><Icone path={p.prazo_prometido_destino === 'cliente' ? mdiAccountOutline : mdiFactory} size={15} /><span>{ctx.data(p.prazo_prometido_entrega)}</span></>}{mudar('prazo prometido', !!p.prazo_prometido_entrega, () => ctx.prometido(p))}</span> },
      ]} />
      <ParteVn titulo="O que comprar">
        <div className="acn-pcp-caixa">
          <DescricaoCompacta texto={nomeDoPedido(p)} linhas={3} />
          {itens.length > 0 && <div className="acn-cpr-itens">{itens.map((i, n) => <LinhaVn key={n} nome={<>{i.nome}{i.descricao && <small>{i.descricao}</small>}</>}><strong className="acn-num">{i.quantidade ?? 1}</strong></LinhaVn>)}</div>}
        </div>
      </ParteVn>
      <ParteVn titulo="Para onde vai">
        <div className="acn-pcp-caixa">
          <LinhaVn nome="OP">{p.opl ? <Botao pequeno variante="discreto" className="acn-cmp-link" onClick={() => ctx.abrirOp(p)}>{p.opl}</Botao> : '—'}</LinhaVn>
          {p.oportunidade_id && <LinhaVn nome="Venda"><Botao pequeno variante="discreto" className="acn-cmp-link" icone={mdiLinkVariant} onClick={() => ctx.abrirProposta(p)}>Proposta</Botao></LinhaVn>}
          {(p.vinculo_tipo || p.link_url) && <LinhaVn nome="Vínculo"><VinculoLinkCompra p={p} /></LinhaVn>}
          <LinhaVn nome="Centro de custo"><span className="acn-cpr-campo">{p.centro_custo && <span>{p.centro_custo}</span>}{mudar('centro de custo', !!p.centro_custo, () => ctx.centro(p))}</span></LinhaVn>
          <LinhaVn nome="Departamento"><span className="acn-cpr-campo">{dep && <span>{dep.nome}</span>}{mudar('departamento', !!dep, () => ctx.departamento(p))}</span></LinhaVn>
          {p.comprador_nome && <LinhaVn nome="Comprador">{p.comprador_nome}</LinhaVn>}
        </div>
      </ParteVn>
      {obs && <ParteVn titulo="Observações"><div className="acn-set-texto"><Linkify text={obs} /></div></ParteVn>}
    </div>
  );
}
