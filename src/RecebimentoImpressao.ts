// ─────────────────────────────────────────────────────────────────────────────
// LISTA DE CONFERÊNCIA DO RECEBIMENTO — o papel que quem recebe leva até a mercadoria (11/12/2026, pedido do Matheus: "uma aba de quem
// recebe material e notas impressas todos os dias")
//
// Uma folha por entrega: o pedido, o fornecedor, para quem é, a previsão e os itens que devem chegar, com o código, a quantidade (o que FALTA,
// quando um lote parcial já trouxe parte) e espaço para escrever o que chegou. No pé, a NF, o dia e quem conferiu. Sem valor em reais: o papel
// circula no galpão. Mesmo jeito da lista de separação do Almoxarifado (ListaDeSeparacao.ts): a janela abre antes de qualquer espera.
// ─────────────────────────────────────────────────────────────────────────────

export type ItemDaFolha = { codigo: string; nome: string; descricao: string; comprado: number; jaChegou: number; aConferir: number; unidade: string };
export type FolhaDeConferencia = {
  numeroPedido: string; numeroOc: string; fornecedor: string; para: string; previsao: string; nome: string; comprador: string;
  itens: ItemDaFolha[];
  /** Pedido sem lista de itens: só a quantidade a conferir. */
  quantidadeSemItens: number | null;
  /** "2 lotes já chegaram (NF 123 em 09/12…)" quando já chegou parte. */
  lotes: string;
  /** A entrega aponta itens que não estão mais na lista do pedido (a folha avisa para conferir com o Compras). */
  itensForaDaLista: boolean;
};

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const qtd = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 });

function folhaHtml(f: FolhaDeConferencia, n: number, total: number, agora: Date): string {
  const comLotes = f.itens.some((i) => i.jaChegou > 0);
  const linhas = f.itens.map((i, k) => `
        <tr>
          <td class="c"><span class="caixa"></span></td>
          <td class="c">${k + 1}</td>
          <td class="cod">${esc(i.codigo) || '—'}</td>
          <td>${esc(i.nome)}${i.descricao ? `<div class="desc">${esc(i.descricao)}</div>` : ''}</td>
          ${comLotes ? `<td class="q">${qtd(i.comprado)}</td><td class="q">${qtd(i.jaChegou)}</td>` : ''}
          <td class="q forte">${qtd(i.aConferir)}${i.unidade ? ' ' + esc(i.unidade) : ''}</td>
          <td class="escrever"></td>
          <td class="obs"></td>
        </tr>`).join('');
  const semItens = f.quantidadeSemItens != null ? `<tr><td class="c"><span class="caixa"></span></td><td class="c">1</td><td class="cod">—</td><td>${esc(f.nome) || 'Material da compra'}</td><td class="q forte">${qtd(f.quantidadeSemItens)}</td><td class="escrever"></td><td class="obs"></td></tr>` : '';
  const colunas = (comLotes ? 9 : 7);
  return `
    <section class="folha${n < total ? ' quebra' : ''}">
      <h2>Conferência do recebimento — ${esc(f.numeroPedido)}${f.numeroOc ? ` · ${esc(f.numeroOc)}` : ''}</h2>
      <div class="cab">
        <div><b>Fornecedor:</b> ${esc(f.fornecedor) || '—'}</div>
        <div><b>Material:</b> ${esc(f.nome) || '—'}</div>
        <div><b>Para:</b> ${esc(f.para) || '—'} · <b>Previsão:</b> ${esc(f.previsao) || '—'}${f.comprador ? ` · <b>Comprador:</b> ${esc(f.comprador)}` : ''}</div>
        ${f.lotes ? `<div class="aviso">Já chegou parte desta entrega: ${esc(f.lotes)}. A coluna "A conferir" é o que ainda falta.</div>` : ''}
        ${f.itensForaDaLista ? '<div class="aviso">Esta entrega aponta itens que não estão mais na lista do pedido: confira com o Compras.</div>' : ''}
      </div>
      <table>
        <thead><tr><th class="c">✓</th><th class="c">#</th><th>Código</th><th>Item</th>${comLotes ? '<th class="q">Comprado</th><th class="q">Já chegou</th>' : ''}<th class="q">A conferir</th><th>Chegou</th><th>Observação</th></tr></thead>
        <tbody>${linhas || semItens || `<tr><td colspan="${colunas}">Este pedido não tem lista de itens.</td></tr>`}</tbody>
      </table>
      <div class="pe">
        <div>NF nº ____________________</div><div>Data ____/____/________</div><div>Volumes ________</div>
        <div class="largo">Conferido por _________________________________ Assinatura _________________________________</div>
      </div>
      <div class="rodape">Emitido em ${agora.toLocaleString('pt-BR')}${total > 1 ? ` · folha ${n} de ${total}` : ''}</div>
    </section>`;
}

/** O HTML de todas as folhas (separado da janela para poder ser conferido sem abrir nada). */
export function htmlDasListasDeConferencia(folhas: FolhaDeConferencia[], agora: Date = new Date()): string {
  const titulo = folhas.length === 1 ? `Conferência — ${folhas[0].numeroPedido}` : `Conferência de ${folhas.length} recebimentos`;
  return `<html><head><meta charset="utf-8"><title>${esc(titulo)}</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; color: #000; }
      h2 { color: #1a3a52; border-bottom: 2px solid #1a3a52; padding-bottom: 6px; margin: 0 0 10px; font-size: 16px; }
      .cab { margin-bottom: 10px; line-height: 1.6; }
      .aviso { border: 1.5px solid #b91c1c; color: #b91c1c; padding: 4px 8px; margin-top: 4px; font-weight: bold; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1a3a52; color: #fff; padding: 6px 7px; text-align: left; font-size: 11px; }
      td { padding: 9px 7px; border-bottom: 1px solid #94a3b8; font-size: 12px; vertical-align: top; }
      .c { text-align: center; width: 28px; } .cod { width: 80px; font-family: monospace; }
      .q { width: 80px; text-align: right; white-space: nowrap; } .forte { font-weight: bold; }
      .escrever { width: 90px; border-left: 1px solid #94a3b8; } .obs { width: 150px; border-left: 1px solid #94a3b8; }
      .desc { color: #475569; font-size: 10px; margin-top: 2px; }
      .caixa { display: inline-block; width: 15px; height: 15px; border: 1.5px solid #000; }
      .pe { display: flex; flex-wrap: wrap; gap: 12px 28px; margin-top: 22px; font-size: 12px; } .pe .largo { flex-basis: 100%; margin-top: 8px; }
      .rodape { margin-top: 16px; font-size: 10px; color: #6b7280; }
      tr { page-break-inside: avoid; } .quebra { page-break-after: always; }
    </style></head>
    <body>${folhas.map((f, i) => folhaHtml(f, i + 1, folhas.length, agora)).join('')}
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

/** Abre a janela de impressão (antes de qualquer espera: senão o navegador a bloqueia). Devolve false quando o navegador bloqueou. */
export function imprimirListasDeConferencia(folhas: FolhaDeConferencia[]): boolean {
  const w = window.open('', '_blank', 'width=1000,height=760');
  if (!w) return false;
  w.document.write(htmlDasListasDeConferencia(folhas));
  w.document.close();
  return true;
}
