// O quadro do Desenvolvimento (Engenharia > Desenvolvimento, 03/12/2026): uma coluna por etapa, o cartão de cada demanda e o aviso de quando um cartão é solto noutra coluna.
// Só desenha e avisa o que foi feito (abrir, soltar): quem lê o banco e quem grava é `DesenvolvimentoPecasTab.tsx`, e as regras (coluna, selos, ordem, colunas visíveis) são de `DesenvolvimentoQuadro.ts`.
// Soltar um cartão noutra coluna NÃO grava: a etapa tem porta de decisão e entregáveis, que se cumprem na janela da demanda; então abrimos a janela e a faixa de cima explica o porquê.
import React, { useRef, useState } from 'react';
import { mdiAccountOutline, mdiCalendarOutline, mdiInformationOutline } from '@mdi/js';
import Icone from './Icone';
import { Botao } from './Interface';
import { SeloVn } from './VisualNovo';
import { CartaoDoQuadroVn, ColunaVn, QuadroVn } from './VisualNovoQuadro';
import type { TomVn } from './VisualNovoRegras';
import { rotuloDoTipoDev } from './DesenvolvimentoModelo';
import type { DemandaDev } from './DesenvolvimentoDominio';
import {
  colunaDaDemanda, colunasVisiveis, concluidaNaJanela, dataBR, DIAS_DAS_CONCLUIDAS_NO_QUADRO, diasDesde, ehPedidoDoPcp, estaCancelada, ordenarDaColuna, pedeAcao, podeArrastar, progressoDaDemanda,
  responsavelDaEtapaAtiva, selosDoCartao,
} from './DesenvolvimentoQuadro';
import type { AlertasDev, ColunaDev, FiltroDeSituacao } from './DesenvolvimentoQuadro';
import './desenvolvimento.css';

const TOM: Record<string, TomVn> = { erro: 'ruim', atencao: 'atencao', info: 'info', ok: 'bom' };
export type ItemDoQuadro = { d: DemandaDev; al: AlertasDev };

// ═══ O CARTÃO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
function CartaoDaDemanda({ item, agoraMs, aoAbrir, aoComecar, aoTerminar }: {
  item: ItemDoQuadro; agoraMs: number; aoAbrir: (d: DemandaDev) => void; aoComecar: (d: DemandaDev) => void; aoTerminar: () => void;
}) {
  const { d, al } = item;
  const selos = selosDoCartao(d, al);
  const critico = pedeAcao(selos);
  const arrasta = podeArrastar(d);
  const prog = progressoDaDemanda(d);
  const resp = responsavelDaEtapaAtiva(d);
  const pcp = ehPedidoDoPcp(d);
  const cancelada = estaCancelada(d);
  const parado = diasDesde(d.atualizado_em || d.criado_em, agoraMs);
  const titulo = (d.numero_opl ? 'OP ' + d.numero_opl + ' — ' : '') + (d.titulo || '(sem título)');
  const guiada = !!d.tipo_desenvolvimento && d.tipo_desenvolvimento !== 'a_definir';
  return (
    <CartaoDoQuadroVn className={'acn-dq-card' + (arrasta ? ' arrastavel' : '') + (critico ? ' critico' : '') + (cancelada ? ' cancelada' : '')}
      tom={critico ? 'ruim' : selos.some(s => s.familia === 'atencao') ? 'atencao' : 'neutro'}
      data-demanda={d.id} data-coluna={colunaDaDemanda(d)} role="group" aria-label={`Demanda ${titulo}`}
      draggable={arrasta}
      onDragStart={e => { e.dataTransfer.setData('text/plain', String(d.id)); e.dataTransfer.effectAllowed = 'move'; aoComecar(d); }}
      onDragEnd={aoTerminar}
      onAbrir={() => aoAbrir(d)}
      codigo={<span className="acn-dq-titulo" title={titulo}>{titulo}</span>}
      selo={selos.length > 0 && selos.map(x => <SeloVn key={x.chave} tom={TOM[x.familia] || 'neutro'} title={x.dica}>{x.texto}</SeloVn>)}
      titulo={d.cliente_nome}>
      {(guiada || pcp || d.origem === 'automatico') && (
        <small>
          {pcp && <span title="Pedido que o PCP fez à Engenharia">Pedido do PCP</span>}
          {guiada && <span title="Tipo de desenvolvimento: decide o que é obrigatório em cada etapa">{rotuloDoTipoDev(d.tipo_desenvolvimento!)}</span>}
          {d.origem === 'automatico' && <span title="Criada sozinha quando a Engenharia marcou “Precisa de Desenvolvimento”">Automática</span>}
        </small>
      )}
      {prog && (
        <div className="acn-dq-prog" title={`${prog.feitas} de ${prog.total} etapas concluídas`}>
          <div role="progressbar" aria-valuenow={prog.pct} aria-valuemin={0} aria-valuemax={100}><i data-cheio={prog.pct === 100 || undefined} style={{ width: `${prog.pct}%` }} /></div>
          <span>{prog.feitas}/{prog.total}</span>
        </div>
      )}
      <div className="acn-dq-meta">
        {resp && <span title={resp.iniciada ? 'Responsável pela etapa que está em andamento' : 'Responsável escolhido para a etapa'}><Icone path={mdiAccountOutline} size={14} />{resp.nome || 'Sem responsável'}</span>}
        {resp?.previsao && <span title="Data prevista da etapa"><Icone path={mdiCalendarOutline} size={14} />Prev. {dataBR(resp.previsao)}</span>}
        {!resp && d.solicitante_nome && !pcp && <span title="Quem pediu e aprova as portas"><Icone path={mdiAccountOutline} size={14} />Pediu: {d.solicitante_nome}</span>}
      </div>
      <div className="acn-dq-pe">
        <span title={d.criado_por_nome ? `Aberta por ${d.criado_por_nome}` : undefined}>{parado === null ? '' : parado === 0 ? 'mexida hoje' : `mexida há ${parado} ${parado === 1 ? 'dia' : 'dias'}`}</span>
        <Botao pequeno variante={critico ? 'primario' : 'secundario'} onClick={() => aoAbrir(d)}>Abrir</Botao>
      </div>
    </CartaoDoQuadroVn>
  );
}

// ═══ O QUADRO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export function QuadroDeDesenvolvimento({ itens, filtro, agoraMs, aoAbrir, aoSoltar }: {
  itens: ItemDoQuadro[]; filtro: FiltroDeSituacao; agoraMs: number; aoAbrir: (d: DemandaDev) => void; aoSoltar: (d: DemandaDev, coluna: ColunaDev) => void;
}) {
  const arrastando = useRef<DemandaDev | null>(null);
  const [soltarEm, setSoltarEm] = useState<string | null>(null);
  const [mostrarAntigas, setMostrarAntigas] = useState(false);

  // a concluída antiga só some do QUADRO (a Lista e a contagem das fichas seguem inteiras)
  const antigas = itens.filter(({ d }) => colunaDaDemanda(d) === 'concluida' && !concluidaNaJanela(d, agoraMs, false)).length;
  const noQuadro = itens.filter(({ d }) => colunaDaDemanda(d) !== 'concluida' || concluidaNaJanela(d, agoraMs, mostrarAntigas));
  const colunas = colunasVisiveis(filtro, itens.some(({ d }) => estaCancelada(d)), itens.some(({ d }) => ehPedidoDoPcp(d) && colunaDaDemanda(d) === 'pcp'));

  const soltar = (e: React.DragEvent, coluna: ColunaDev) => {
    e.preventDefault(); setSoltarEm(null);
    const d = arrastando.current; arrastando.current = null;
    if (d && colunaDaDemanda(d) !== coluna) aoSoltar(d, coluna);
  };

  return (
    <div className="acn-dq">
      {(antigas > 0 || mostrarAntigas) && colunas.some(c => c.id === 'concluida') && (
        <label className="acn-dq-tudo"><input type="checkbox" checked={mostrarAntigas} onChange={e => setMostrarAntigas(e.target.checked)} /> Mostrar concluídas há mais de {DIAS_DAS_CONCLUIDAS_NO_QUADRO} dias{antigas > 0 && !mostrarAntigas ? ` (${antigas})` : ''}</label>
      )}
      <QuadroVn rotulo="Quadro do Desenvolvimento" className="acn-dq-quadro" data-colunas={colunas.length}>
        {colunas.map(col => {
          const cartoes = ordenarDaColuna(noQuadro.filter(({ d }) => colunaDaDemanda(d) === col.id));
          return (
            <ColunaVn key={col.id} titulo={col.rotulo} contagem={cartoes.length} alvo={soltarEm === col.id} className="acn-dq-col" data-coluna={col.id}
              extra={<span className="acn-dq-ajuda" title={col.ajuda}><Icone path={mdiInformationOutline} size={16} title={col.ajuda} /></span>}
              onDragOver={e => { if (!arrastando.current) return; e.preventDefault(); if (soltarEm !== col.id) setSoltarEm(col.id); }}
              onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoltarEm(null); }}
              onDrop={e => soltar(e, col.id)}>
              {cartoes.map(it => (
                <CartaoDaDemanda key={it.d.id} item={it} agoraMs={agoraMs} aoAbrir={aoAbrir}
                  aoComecar={x => { arrastando.current = x; }} aoTerminar={() => { arrastando.current = null; setSoltarEm(null); }} />
              ))}
              {cartoes.length === 0 && <p className="acn-dq-vazia">{col.vazia}</p>}
            </ColunaVn>
          );
        })}
      </QuadroVn>
    </div>
  );
}
