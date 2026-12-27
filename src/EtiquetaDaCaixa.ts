// ─────────────────────────────────────────────────────────────────────────────
// ETIQUETA DA CAIXA DO KIT — uma por OP, folha A4 para recortar (plano do Almoxarifado, item 5.10; 15/12/2026)
//
// Decidido com o Matheus em 15/12/2026: número da OP em letra grande, cliente, veículo e placa, prazo de entrega e "Volume __ de __" para preencher à mão.
// Sem valor em reais e sem a lista de itens (kit grande não cabe numa etiqueta).
// ─────────────────────────────────────────────────────────────────────────────
import type { Opl } from './OpTipo';
import { CSS_DO_PAPEL } from './VisualNovoImpresso';

export const ETIQUETAS_DE_CAIXA_POR_FOLHA = 8;

export type EtiquetaDeCaixa = { opl: string; cliente: string; veiculo: string; prazo: string };

/** A data gravada é texto AAAA-MM-DD: vira dd/mm/aaaa sem passar por `new Date` (que devolveria o dia de Londres). */
const diaBr = (d: unknown): string => {
  const t = String(d || '');
  return /^\d{4}-\d{2}-\d{2}/.test(t) ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : '';
};

export function etiquetasDasOps(ops: readonly Opl[]): EtiquetaDeCaixa[] {
  return ops.map(o => ({
    opl: String(o.opl || ''),
    cliente: String(o.cliente_nome || ''),
    veiculo: [o.modelo, o.placa].filter(Boolean).map(String).join(' · '),
    prazo: diaBr(o.data_prevista_entrega),
  }));
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

function etiquetaHtml(e: EtiquetaDeCaixa): string {
  return `
      <div class="etq">
        <div class="rot">CAIXA DO KIT</div>
        <div class="op">${esc(e.opl)}</div>
        <div class="cli">${esc(e.cliente) || '&nbsp;'}</div>
        ${e.veiculo ? `<div class="lin">${esc(e.veiculo)}</div>` : ''}
        <div class="lin">Entrega: <b>${esc(e.prazo) || '___/___/______'}</b></div>
        <div class="vol">Volume ______ de ______</div>
      </div>`;
}

/** O HTML das folhas (separado da janela para o teste conferir sem abrir nada). */
export function htmlDasEtiquetasDeCaixa(etiquetas: readonly EtiquetaDeCaixa[]): string {
  const folhas: EtiquetaDeCaixa[][] = [];
  for (let i = 0; i < etiquetas.length; i += ETIQUETAS_DE_CAIXA_POR_FOLHA) folhas.push(etiquetas.slice(i, i + ETIQUETAS_DE_CAIXA_POR_FOLHA));
  const titulo = etiquetas.length === 1 ? `Etiqueta da caixa — OP ${etiquetas[0].opl}` : `${etiquetas.length} etiquetas de caixa`;
  return `<html><head><meta charset="utf-8"><title>${esc(titulo)}</title>
    <style>${CSS_DO_PAPEL}
      @page { size: A4; margin: 8mm; }
      body { margin: 0; line-height: normal; }
      .folha { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, 69mm); width: 194mm; }
      .folha.quebra { page-break-after: always; }
      .etq { border: 1px dashed #52606b; padding: 4mm 5mm; box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; gap: 1.2mm; }
      .rot { font-size: 10px; font-weight: bold; letter-spacing: 1px; color: #0b3f50; }
      .op { font-size: 34px; font-weight: bold; line-height: 1.05; overflow-wrap: anywhere; }
      .cli { font-size: 15px; font-weight: bold; line-height: 1.2; overflow-wrap: anywhere; max-height: 13mm; overflow: hidden; }
      .lin { font-size: 13px; overflow-wrap: anywhere; }
      .vol { font-size: 16px; margin-top: auto; }
    </style></head>
    <body>${folhas.map((f, i) => `<section class="folha${i < folhas.length - 1 ? ' quebra' : ''}">${f.map(etiquetaHtml).join('')}</section>`).join('')}
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}
