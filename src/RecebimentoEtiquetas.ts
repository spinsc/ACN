// ─────────────────────────────────────────────────────────────────────────────
// ETIQUETAS "PARA ONDE LEVAR" DO RECEBIMENTO (11/12/2026, melhorias de média prioridade da aba "Aguardando Recebimento", item 9)
//
// Decisão do Matheus: folha A4 com até 8 etiquetas (2 colunas × 4 linhas, linha tracejada para recortar), para imprimir em qualquer impressora.
// Uma etiqueta por item da entrega (cada item pode ir numa caixa); o setor vai em letra grande. Sem valor em reais: o papel fica colado na caixa.
// A janela de impressão abre antes de qualquer espera (senão o navegador a bloqueia), o mesmo jeito da lista de conferência.
// ─────────────────────────────────────────────────────────────────────────────
import type { DestinoDaCompra } from './RecebimentoDestino';
import { CSS_DO_PAPEL } from './VisualNovoImpresso';
import { rotuloDaNf } from './RecebimentoNf';

export const ETIQUETAS_POR_FOLHA = 8;

export type Etiqueta = {
  levarPara: string; detalhe: string; confira: boolean;
  pedido: string; oc: string; item: string; quantidade: string; fornecedor: string;
  /** A NF e o dia, quando já se sabem (etiqueta de algo já recebido); vazios = linha para escrever à mão. */
  nf: string; dia: string;
  quemPediu: string;
};

export type ItemDaEtiqueta = { nome: string; quantidade: string; destino: DestinoDaCompra };

/** Uma etiqueta por item (pedido sem lista de itens: uma só, com o nome do pedido). */
export function etiquetasDaEntrega(a: {
  pedido: string; oc: string; fornecedor: string; nf?: string | null; dia?: string | null; quemPediu?: string | null;
  itens: ItemDaEtiqueta[]; nomeDoPedido: string; quantidadeSemItens: string; destino: DestinoDaCompra;
}): Etiqueta[] {
  const comum = { pedido: a.pedido, oc: a.oc, fornecedor: a.fornecedor, nf: String(a.nf || ''), dia: String(a.dia || ''), quemPediu: String(a.quemPediu || '') };
  if (!a.itens.length) {
    return [{ ...comum, levarPara: a.destino.setor, detalhe: a.destino.detalhe, confira: !a.destino.certo, item: a.nomeDoPedido || 'Material da compra', quantidade: a.quantidadeSemItens }];
  }
  return a.itens.map((i) => ({ ...comum, levarPara: i.destino.setor, detalhe: i.destino.detalhe, confira: !i.destino.certo, item: i.nome, quantidade: i.quantidade }));
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const diaBr = (d: string) => /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d;

function etiquetaHtml(e: Etiqueta): string {
  return `
      <div class="etq">
        <div class="rot">LEVAR PARA</div>
        <div class="setor">${esc(e.levarPara)}</div>
        <div class="det">${esc(e.detalhe)}${e.confira ? ' <b>(confira)</b>' : ''}</div>
        <div class="item"><b>${esc(e.quantidade)}</b> ${esc(e.item)}</div>
        <div class="lin"><b>${esc(e.pedido)}</b>${e.oc ? ` · ${esc(e.oc)}` : ''}</div>
        <div class="lin">${esc(e.fornecedor)}</div>
        <div class="lin">${e.nf ? esc(rotuloDaNf(e.nf)) : 'NF __________'} · Chegou ${e.dia ? esc(diaBr(e.dia)) : '___/___/______'}</div>
        ${e.quemPediu ? `<div class="lin">Pedido por: ${esc(e.quemPediu)}</div>` : ''}
      </div>`;
}

/** O HTML das folhas (separado da janela para o teste conferir sem abrir nada). */
export function htmlDasEtiquetas(etiquetas: Etiqueta[]): string {
  const folhas: Etiqueta[][] = [];
  for (let i = 0; i < etiquetas.length; i += ETIQUETAS_POR_FOLHA) folhas.push(etiquetas.slice(i, i + ETIQUETAS_POR_FOLHA));
  const titulo = etiquetas.length === 1 ? `Etiqueta — ${etiquetas[0].pedido}` : `${etiquetas.length} etiquetas do recebimento`;
  return `<html><head><meta charset="utf-8"><title>${esc(titulo)}</title>
    <style>${CSS_DO_PAPEL}
      @page { size: A4; margin: 8mm; }
      body { margin: 0; }
      .folha { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, 69mm); width: 194mm; }
      .folha.quebra { page-break-after: always; }
      .etq { border: 1px dashed #52606b; padding: 4mm 5mm; box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; gap: 1.2mm; }
      .rot { font-size: 10px; font-weight: bold; letter-spacing: 1px; color: #0b3f50; }
      .setor { font-size: 22px; font-weight: bold; line-height: 1.1; overflow-wrap: anywhere; }
      .det { font-size: 11px; overflow-wrap: anywhere; }
      .item { font-size: 13px; line-height: 1.15; margin-top: 1mm; overflow-wrap: anywhere; max-height: 16mm; overflow: hidden; }
      .lin { font-size: 11px; overflow-wrap: anywhere; }
    </style></head>
    <body>${folhas.map((f, i) => `<section class="folha${i < folhas.length - 1 ? ' quebra' : ''}">${f.map(etiquetaHtml).join('')}</section>`).join('')}
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

/** Abre a janela de impressão (antes de qualquer espera). Devolve false quando o navegador bloqueou a janela. */
export function imprimirEtiquetas(etiquetas: Etiqueta[]): boolean {
  const w = window.open('', '_blank', 'width=900,height=760');
  if (!w) return false;
  w.document.write(htmlDasEtiquetas(etiquetas));
  w.document.close();
  return true;
}
