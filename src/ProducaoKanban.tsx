// O QUADRO da Adaptação (visual novo, etapa 5, 25/12/2026): uma coluna por urgência de data (ProducaoLista.ts). Cada coluna rola por dentro.
// O cartão tem o próximo passo e o recado à vista; o resto está no menu ⋯, que é o mesmo da Tabela e do detalhe. Clicar no cartão abre a OP.
import React, { useState } from 'react';
import { mdiAccountOutline, mdiCalendarOutline, mdiChevronDown, mdiChevronUp, mdiMapMarkerOutline, mdiMessageTextOutline, mdiTrayArrowDown } from '@mdi/js';
import Icone from './Icone';
import { Botao, MenuAcoes, Tag, diaBR, hojeISO } from './Interface';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import { SeletorEtapas, etapaInicial, useCelular } from './Celular';
import { OrigemVendaBadge } from './OrigemVenda';
import { SeloPausa } from './PausaDaOpTela';
import { SeloSaidaConjunta } from './SaidaConjuntaTela';
import { SeloGarantia } from './SeloGarantia';
import { EtapaDaOp, MarcasDaOp, SeloDaEntrega, SelosDoLote, Trava, carroDaOp, useAcoesDaOp, type ContextoDaProducao } from './ProducaoDetalhe';
import { COLUNAS, colunaDe, contarLote, etapaDe, idDoItem, itensDaColuna, nomeDeQuemExecuta, tomDaOp, type ItemDaProducao } from './ProducaoLista';
import { boxesDaOp, textoDosBoxes } from './ProducaoBoxes';
import type { Opl } from './OpTipo';

function CartaoDaOp({ o, ctx, hoje, naoLida }: { o: Opl; ctx: ContextoDaProducao; hoje: string; naoLida: boolean }) {
  const { principal, menu, anexos } = useAcoesDaOp(o, ctx);
  const e = etapaDe(o), quem = nomeDeQuemExecuta(o), box = textoDosBoxes(boxesDaOp(o)), carro = carroDaOp(o);
  return (
    <>
      <CartaoDoQuadroVn codigo={o.opl} tom={tomDaOp(o, hoje)} onAbrir={() => ctx.onAction('ver', o)} data-teste="cartao-op" data-op={o.opl}
        canto={<Trava lendo={ctx.lendo}>{menu}</Trava>} titulo={o.cliente_nome || '—'} sub={o.modelo || '—'}
        selo={<>
          <SeloDaEntrega prazo={o.data_prevista_entrega} hoje={hoje} />
          {o.prioridade_dia != null && <Tag title="Prioridade no dia">{o.prioridade_dia}º</Tag>}
          <OrigemVendaBadge origem={o.origem_venda} /><SeloPausa op={o} /><SeloSaidaConjunta op={o} /><SeloGarantia op={o} />
        </>}>
        <div className="acn-adp-linhas">
          <div className="acn-adp-etapa"><EtapaDaOp o={o} /></div>
          {o.data_prevista_entrega && <span><Icone path={mdiCalendarOutline} size={14} /> Entrega {diaBR(o.data_prevista_entrega)}</span>}
          {/* "Ninguém pegou" é o sinal mais acionável do quadro: separa a decisão pendente do gerente do trabalho em andamento */}
          <span data-tom={quem ? undefined : 'atencao'}><Icone path={mdiAccountOutline} size={14} /> {quem || 'Sem responsável'}</span>
          {(e.emProd || e.emRetrab) && <span data-tom={box ? undefined : 'atencao'}><Icone path={mdiMapMarkerOutline} size={14} /> {box || 'Sem BOX informado'}</span>}
          {carro && <span data-tom={carro.atrasado ? 'ruim' : undefined} data-teste="carro">{carro.texto}</span>}
          {o.liberado_divulgacao && <span data-tom="info">Autorização de marketing</span>}
          {naoLida && <span data-tom="info">Alterada desde que você viu</span>}
          <MarcasDaOp o={o} onAction={ctx.onAction} />
        </div>
        <div className="acn-adp-pe">
          <Trava lendo={ctx.lendo}>{principal}</Trava>
          {/* o recado fica sempre visível: é por onde sai a informação que o vendedor precisa, e escondê-lo é o mesmo que não existir */}
          <Botao pequeno variante="discreto" icone={mdiMessageTextOutline} onClick={() => ctx.onAction('acomp', o)} title="Dar um recado sobre esta OP (1 clique)" aria-label="Dar um recado sobre esta OP" />
        </div>
      </CartaoDoQuadroVn>
      {anexos}
    </>
  );
}

function CartaoDoLote({ i, aberto, lendo, hoje, onAlternar, onImportar, children }: { i: Extract<ItemDaProducao, { tipo: 'lote' }>; aberto: boolean; lendo: boolean; hoje: string; onAlternar: () => void; onImportar: () => void; children: React.ReactNode }) {
  const primeiro = i.irmaos[0];
  const datas = i.irmaos.map(o => o.data_prevista_entrega).filter((d): d is string => !!d).sort();
  const tom = contarLote(i.irmaos).retrabalho || colunaDe(primeiro, hoje) === 'atrasadas' ? 'ruim' : i.coluna === 'hoje' ? 'atencao' : 'neutro';
  return (
    <>
      <CartaoDoQuadroVn codigo={i.base} tom={tom} data-teste="cartao-lote" data-lote={i.base} titulo={primeiro.cliente_nome || '—'} sub={primeiro.modelo || primeiro.tipo_projeto || '—'}
        canto={<Trava lendo={lendo}><MenuAcoes itens={[{ rotulo: 'Importar técnicos/equipes', icone: mdiTrayArrowDown, onClick: onImportar }]} /></Trava>}
        selo={<><SeloDaEntrega prazo={datas[0]} hoje={hoje} /><Tag>Lote · {i.irmaos.length} unidades</Tag><OrigemVendaBadge origem={primeiro.origem_venda} /></>}>
        <div className="acn-adp-linhas">
          <div className="acn-adp-etapa"><SelosDoLote irmaos={i.irmaos} comDono /></div>
          <span><Icone path={mdiCalendarOutline} size={14} /> {datas.length ? `Entrega ${diaBR(datas[0])}` : 'Sem prazo'}{datas.length > 1 && datas[0] !== datas[datas.length - 1] ? ` a ${diaBR(datas[datas.length - 1])}` : ''}</span>
        </div>
        <div className="acn-adp-pe">
          <Botao pequeno variante="secundario" icone={aberto ? mdiChevronUp : mdiChevronDown} aria-expanded={aberto} onClick={onAlternar}>{aberto ? 'Ocultar' : `Ver ${i.irmaos.length} unidades`}</Botao>
        </div>
      </CartaoDoQuadroVn>
      {aberto && <div className="acn-adp-filhos">{children}</div>}
    </>
  );
}

export default function ProducaoKanban({ opls, ctx, naoLidas, vazio, abertos, onAlternarLote, onImportarLote }: {
  opls: Opl[]; ctx: ContextoDaProducao; naoLidas: { has: (id: string) => boolean }; vazio: string; abertos: Record<string, boolean>; onAlternarLote: (id: string) => void; onImportarLote: (g: { base: string; irmaos: Opl[] }) => void;
}) {
  const hoje = hojeISO();
  const celular = useCelular();
  const [etapaCel, setEtapaCel] = useState<string | null>(null);
  const cartao = (o: Opl) => <CartaoDaOp key={o.id} o={o} ctx={ctx} hoje={hoje} naoLida={naoLidas.has(String(o.id))} />;
  const colunas = COLUNAS.map(c => ({ ...c, titulo: c.rotulo, itens: itensDaColuna(opls, c.id, hoje), total: opls.filter(o => colunaDe(o, hoje) === c.id).length }));
  const coluna = (c: typeof colunas[number]) => (
    <ColunaVn key={c.id} titulo={c.rotulo} contagem={c.total} data-coluna={c.id}>
      {!c.itens.length && <p className="acn-adp-vazio">{vazio}</p>}
      {c.itens.map(i => {
        if (i.tipo === 'op') return cartao(i.o);
        const id = idDoItem(i);
        return <CartaoDoLote key={id} i={i} hoje={hoje} lendo={ctx.lendo} aberto={!!abertos[id]} onAlternar={() => onAlternarLote(id)} onImportar={() => onImportarLote({ base: i.base, irmaos: i.irmaos })}>{i.irmaos.map(cartao)}</CartaoDoLote>;
      })}
    </ColunaVn>
  );
  // Celular: uma coluna por vez, escolhida na faixa de etapas
  if (celular) {
    const ativa = colunas.find(c => c.id === etapaCel) || colunas.find(c => c.id === etapaInicial(colunas))!;
    return (
      <div className="acn-adp-celular">
        <SeletorEtapas etapas={colunas} ativa={ativa.id} onChange={setEtapaCel} />
        <QuadroVn rotulo="Fila por data de entrega">{coluna(ativa)}</QuadroVn>
      </div>
    );
  }
  return <QuadroVn rotulo="Fila por data de entrega">{colunas.map(coluna)}</QuadroVn>;
}
