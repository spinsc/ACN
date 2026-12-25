// Peças pequenas do Compras: a descrição curta, o selo de onde veio o pedido e o vínculo (saíram do ComprasTab.tsx em 25/12/2026, etapa 10 do visual novo, sem mudar o que fazem).
import React, { useState } from 'react';
import { mdiClipboardTextOutline, mdiEarth, mdiLinkVariant, mdiPackageVariantClosed } from '@mdi/js';
import { origemDaRequisicao } from './ComprasFluxo';
import Icone from './Icone';
import { Botao, type Familia } from './Interface';
import type { PedidoCompra } from './PedidoCompraTipo';
import { abrirVinculo, TIPO_LABEL } from './VinculoPicker';

// Etapa 12e19 (06/10/2026): a cor de cada etapa na tela (selo, bolinha do total e borda do cartão) segue a família do sistema.
export const FAMILIA_COMPRA: Record<string, Familia> = {
  'Pendente': 'neutro', 'Em Andamento': 'info', 'Aguardando Aprovação': 'atencao', 'Aprovado': 'ok',
  'Comprado': 'marca', 'Recebido': 'neutro', 'Descartada': 'erro', 'Devolvida': 'atencao',
};

// ─── DESCRIÇÃO COMPACTA ───────────────────────────────────────────────────────
// A descrição da compra ocupava a linha inteira (e o card do kanban) quando o
// pedido vinha com especificação longa. Mostra 2 linhas e "ver mais"; o texto
// completo também está no Resumo.
export function DescricaoCompacta({ texto, linhas = 2 }: { texto: string; linhas?: number }) {
  const [aberta, setAberta] = useState(false);
  const t = String(texto || '').trim();
  if (!t) return <span className="acn-fraco">—</span>;
  const longa = t.length > 70 || t.includes('\n');
  return (
    <span className="acn-cmp-desc-compacta" title={longa && !aberta ? t : undefined}>
      <span className={aberta || !longa ? 'acn-cmp-desc-aberta' : 'acn-cmp-desc-cortada'} style={aberta || !longa ? undefined : { WebkitLineClamp: linhas }}>
        {t}
      </span>
      {longa && (
        <Botao pequeno variante="discreto" className="acn-cmp-vermais" onClick={e => { e.stopPropagation(); setAberta(a => !a); }}>
          {aberta ? 'ver menos' : 'ver mais'}
        </Botao>
      )}
    </span>
  );
}

// ─── ORIGEM: demanda de OP ou demanda geral ───────────────────────────────────
// Com a unificação (21/09/2026) o quadro recebe TODA demanda de compra. O que
// diferencia uma da outra é só isto — e é o que o comprador precisa ver de
// relance no card e no detalhe.
export function SeloOrigemCompra({ p, grande = false }: { p: PedidoCompra; grande?: boolean }) {
  const o = origemDaRequisicao(p);
  return (
    <span className={'acn-cmp-origem' + (grande ? ' grande' : '')} data-acn-familia={o.tipo === 'estoque' ? (o.opParada ? 'erro' : 'ok') : o.tipo === 'op' ? 'marca' : o.tipo === 'os' ? 'atencao' : 'neutro'}
      title={o.detalhe ? `${o.label}: ${o.detalhe}` : o.label}>
      <Icone path={o.tipo === 'op' || o.tipo === 'os' ? mdiLinkVariant : o.tipo === 'estoque' ? mdiPackageVariantClosed : mdiClipboardTextOutline} size={12} /> {o.label}{o.detalhe && grande ? ` · ${o.detalhe}` : ''}
    </span>
  );
}

// ─── VÍNCULO / LINK na requisição ──────────────────────────────────────────────
export function VinculoLinkCompra({ p, compacto = false }: { p: PedidoCompra; compacto?: boolean }) {
  if (!p?.vinculo_tipo && !p?.link_url) return null;
  return (
    <div className={'acn-cmp-vinculo' + (compacto ? ' compacto' : '')}>
      {p.vinculo_tipo && (
        <Botao pequeno variante="discreto" className="acn-cmp-link" icone={mdiLinkVariant}
          onClick={e => { e.stopPropagation(); abrirVinculo({ tipo: p.vinculo_tipo ?? '', id: p.vinculo_id ?? '', descricao: p.vinculo_descricao ?? '' }); }}
          title="Abrir registro vinculado">
          {TIPO_LABEL[p.vinculo_tipo] || p.vinculo_tipo}: {p.vinculo_descricao}
        </Botao>
      )}
      {p.link_url && (
        <a href={p.link_url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="acn-cmp-link-web acn-prod-ic">
          <Icone path={mdiEarth} size={12} /> link
        </a>
      )}
    </div>
  );
}

