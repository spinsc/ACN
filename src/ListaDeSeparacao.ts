// ─────────────────────────────────────────────────────────────────────────────
// LISTA DE SEPARAÇÃO — o papel que o Almoxarifado leva para a prateleira (pedido do usuário em 27/10/2026)
//
// Na hora de separar, o botão "Imprimir lista" do checklist da OP imprime o que é para separar: item, código e quantidade (a da BOM), com um quadradinho para marcar à mão
// o que já foi pego. Imprime o que está planejado, não o que já foi marcado na tela: o papel é o mesmo em qualquer momento da separação.
// ─────────────────────────────────────────────────────────────────────────────

import { linhasEmOrdemDeArvore } from './BomEmArvore';
import { ordenarPorLocal } from './LocalDeEstoque';   // 14/12/2026: a lista na ordem do caminho
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const fmtQtd = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n.toLocaleString('pt-BR', { maximumFractionDigits: 3 }) : esc(v); };

/** O HTML da lista (separado da janela para poder ser conferido sem abrir nada). */
export function htmlDaListaDeSeparacao(opl: Opl, linhas: Livre[], setor = 'Almoxarifado', agora: Date = new Date(), locais: Record<string, string> = {}): string {
  const validas = (linhas || []).filter(l => String(l?.nome || '').trim());
  const localDe = (l: Livre) => (l?.item_id ? locais[String(l.item_id)] || '' : '');
  const temLocal = validas.some(l => localDe(l));
  // com endereço anotado, a ordem é a do caminho na prateleira (os sem endereço no fim); a árvore de pai e filho, quando há, continua mandando
  const emArvore = validas.some(l => l.pai_item_id);
  const itens = temLocal && !emArvore ? ordenarPorLocal(validas, localDe) : validas;
  const veiculo = [opl?.modelo, opl?.placa].filter(Boolean).join(' · ');
  // BOM em pai e filho (29/10/2026): o item pai e, logo abaixo e recuado, o material que o instala; a numeração segue a ordem do papel
  const ordem = linhasEmOrdemDeArvore(itens);
  const linhasHtml = ordem.map(({ idx, filha, paiNome }, i) => { const l = itens[idx]; return `
        <tr${filha ? ' class="filha"' : ''}>
          <td class="c">${i + 1}</td>${temLocal ? `\n          <td class="loc">${esc(localDe(l)) || '—'}</td>` : ''}
          <td class="cod">${esc(l.codigo) || '—'}</td>
          <td class="nome">${filha ? '<span class="seta">↳</span> ' : ''}${esc(l.nome)}${l.descricao ? `<div class="desc">${esc(l.descricao)}</div>` : ''}${filha && paiNome && !l.descricao ? `<div class="desc">instala: ${esc(paiNome)}</div>` : ''}</td>
          <td class="q">${fmtQtd(l.planejado ?? l.quantidade)}${l.unidade ? ' ' + esc(l.unidade) : ''}</td>
          <td class="c"><span class="caixa"></span></td>
        </tr>`; }).join('');
  return `<html><head><meta charset="utf-8"><title>Lista de separação — OP ${esc(opl?.opl)}</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 24px; color: #000; }
      h2 { color: #1a3a52; border-bottom: 2px solid #1a3a52; padding-bottom: 6px; margin: 0 0 10px; }
      .cab { margin-bottom: 12px; line-height: 1.6; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1a3a52; color: #fff; padding: 7px 8px; text-align: left; font-size: 11px; }
      td { padding: 8px; border-bottom: 1px solid #cbd5e1; font-size: 12px; vertical-align: top; }
      .c { text-align: center; width: 40px; } .loc { width: 90px; font-weight: bold; white-space: nowrap; } .cod { width: 90px; font-family: monospace; } .q { width: 110px; text-align: right; font-weight: bold; white-space: nowrap; }
      .desc { color: #475569; font-size: 10px; margin-top: 2px; }
      tr.filha td { padding-top: 5px; padding-bottom: 5px; font-size: 11px; background: #f8fafc; } tr.filha td.nome { padding-left: 26px; } .seta { color: #64748b; }
      .caixa { display: inline-block; width: 16px; height: 16px; border: 1.5px solid #000; }
      .rodape { margin-top: 24px; font-size: 10px; color: #6b7280; }
      tr { page-break-inside: avoid; }
    </style></head>
    <body>
      <h2>Lista de separação — OP ${esc(opl?.opl)}</h2>
      <div class="cab">
        <div><b>Cliente:</b> ${esc(opl?.cliente_nome) || '—'}</div>
        ${veiculo ? `<div><b>Veículo:</b> ${esc(veiculo)}</div>` : ''}
        <div><b>Setor:</b> ${esc(setor)} · <b>Itens a separar:</b> ${itens.length}${temLocal && !emArvore ? ' · na ordem do endereço de prateleira' : ''}</div>
      </div>
      <table>
        <thead><tr><th class="c">#</th>${temLocal ? '<th>Local</th>' : ''}<th>Código</th><th>Item</th><th class="q">Quantidade</th><th class="c">Separado</th></tr></thead>
        <tbody>${linhasHtml || '<tr><td colspan="${temLocal ? 6 : 5}">Esta OP não tem itens na lista de material (BOM).</td></tr>'}</tbody>
      </table>
      <div class="rodape">Emitido em ${agora.toLocaleString('pt-BR')}</div>
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

/** Abre a janela de impressão. Devolve false quando o navegador bloqueou a janela (o chamador avisa). */
export function imprimirListaDeSeparacao(opl: Opl, linhas: Livre[], setor = 'Almoxarifado', locais: Record<string, string> = {}): boolean {
  const w = window.open('', '_blank', 'width=900,height=700');
  if (!w) return false;
  w.document.write(htmlDaListaDeSeparacao(opl, linhas, setor, new Date(), locais));
  w.document.close();
  return true;
}
