// ─────────────────────────────────────────────────────────────────────────────
// "RECEBIDOS HOJE" — o que a Logística registrou no dia (11/12/2026, melhorias de média prioridade da aba "Aguardando Recebimento", item 7)
//
// Para bater com o maço de notas no fim do dia: a linha da fila some ao receber, e quem recebe precisa ver o que registrou. Decisão do Matheus: a lista
// é SÓ para conferir; um engano se corrige como sempre (o Compras volta o pedido para "Comprado").
// A fonte é o comprovante (logistica_manifestos, tipo "Recebimento"): cada recebimento, cada lote parcial e cada "+ Novo Registro" grava um. O dia é o
// dia em que foi REGISTRADO (o horário de Brasília), não o dia da chegada digitado: é o que bate com as notas que passaram pela mão naquele dia.
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────

export type SituacaoDoRecebido = 'confere' | 'divergencia' | 'parcial' | 'avulso';

export type Recebido = {
  id: string;
  /** Quando foi registrado (HH:MM em Brasília). */
  hora: string;
  /** O dia da chegada que quem recebeu digitou (pode ser anterior ao do registro). */
  diaDaChegada: string;
  pedidoId: string | null; numeroPedido: string; oc: string;
  fornecedor: string; nf: string; descricao: string; quantidade: string;
  situacao: SituacaoDoRecebido;
  quem: string; fotos: string[]; observacoes: string;
};

export const ROTULO_DA_SITUACAO: Record<SituacaoDoRecebido, string> = {
  confere: 'Confere', divergencia: 'Divergência', parcial: 'Lote parcial', avulso: 'Registro sem pedido',
};

const texto = (v: unknown) => String(v ?? '').trim();

/** A situação de um comprovante: o lote parcial começa por "Lote parcial:" (é assim que a janela de receber o grava). */
export function situacaoDoManifesto(m: Record<string, unknown>): SituacaoDoRecebido {
  if (/^lote parcial:/i.test(texto(m.descricao))) return 'parcial';
  if (!texto(m.pedido_compra_id)) return 'avulso';
  return m.nf_conferida === false ? 'divergencia' : 'confere';
}

/** HH:MM de um instante, no horário de Brasília (vazio se não é um instante válido). */
export function horaDeBrasilia(iso: unknown): string {
  const d = new Date(String(iso ?? ''));
  if (!iso || Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Um comprovante lido do banco, com o número do pedido (achado pelo id). */
export function lerRecebido(m: Record<string, unknown>, pedidos: Map<string, { numero_pedido?: unknown; numero_oc?: unknown }>): Recebido {
  const pedidoId = texto(m.pedido_compra_id) || null;
  const p = pedidoId ? pedidos.get(pedidoId) : undefined;
  return {
    id: texto(m.id), hora: horaDeBrasilia(m.data_criacao), diaDaChegada: texto(m.data).slice(0, 10),
    pedidoId, numeroPedido: texto(p?.numero_pedido), oc: texto(p?.numero_oc),
    fornecedor: texto(m.remetente), nf: texto(m.nf_referencia), descricao: texto(m.descricao), quantidade: texto(m.quantidade),
    situacao: situacaoDoManifesto(m), quem: texto(m.criado_por_nome) || texto(m.criado_por),
    fotos: Array.isArray(m.fotos) ? (m.fotos as unknown[]).map(texto).filter(Boolean) : [],
    observacoes: texto(m.observacoes),
  };
}

const normal = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
/** O número da nota sem os zeros da frente (o "004821" e o "4821" do maço são a mesma nota). */
const numeroDaNota = (nf: string) => nf.replace(/\D/g, '').replace(/^0+/, '');

/** Os números do alto da lista: quantos registros, quantas notas diferentes (fornecedor + número), divergências, lotes parciais e registros sem pedido. */
export function resumoDoDia(lista: Recebido[]) {
  const notas = new Set(lista.filter((r) => numeroDaNota(r.nf)).map((r) => `${normal(r.fornecedor)}|${numeroDaNota(r.nf)}`));
  return {
    total: lista.length,
    notas: notas.size,
    divergencias: lista.filter((r) => r.situacao === 'divergencia').length,
    parciais: lista.filter((r) => r.situacao === 'parcial').length,
    avulsos: lista.filter((r) => r.situacao === 'avulso').length,
    semNf: lista.filter((r) => !numeroDaNota(r.nf)).length,
  };
}

/** Dia que existe no calendário (AAAA-MM-DD). */
export function diaExiste(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [a, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** O valor do filtro "dia" no endereço: "hoje" ou um dia que existe e não está no futuro. */
export const diaDoFiltroValido = (v: string, hoje: string) => v === 'hoje' || (diaExiste(v) && v <= hoje);
/** O dia que o filtro pede (o "hoje" muda à meia-noite; valor inválido vale como hoje). */
export const diaDoFiltro = (v: string, hoje: string) => (v !== 'hoje' && diaDoFiltroValido(v, hoje) ? v : hoje);

/** O dia anterior (AAAA-MM-DD), contado no calendário. */
export function diaAnterior(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** O começo e o fim do dia em Brasília, para filtrar o instante do registro (o Brasil não tem horário de verão desde 2019). */
export function intervaloDoDia(dia: string): { de: string; ate: string } {
  const [a, m, d] = dia.split('-').map(Number);
  const amanha = new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
  return { de: `${dia}T00:00:00-03:00`, ate: `${amanha}T00:00:00-03:00` };
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const diaBr = (d: string) => /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : d;

/** A folha impressa da lista do dia (para grampear com as notas). Sem valor em reais. */
export function htmlDosRecebidos(lista: Recebido[], dia: string, agora: Date = new Date()): string {
  const r = resumoDoDia(lista);
  const linhas = lista.map((x) => `
      <tr>
        <td>${esc(x.hora)}</td><td>${esc(x.numeroPedido) || '—'}${x.oc ? `<div class="f">${esc(x.oc)}</div>` : ''}</td>
        <td>${esc(x.fornecedor) || '—'}</td><td class="nf">${esc(x.nf) || '—'}</td>
        <td>${esc(x.descricao) || '—'}${x.diaDaChegada && x.diaDaChegada !== dia ? `<div class="f">chegou em ${esc(diaBr(x.diaDaChegada))}</div>` : ''}</td>
        <td>${esc(ROTULO_DA_SITUACAO[x.situacao])}</td><td>${esc(x.quem)}</td><td class="c"><span class="caixa"></span></td>
      </tr>`).join('');
  return `<html><head><meta charset="utf-8"><title>Recebidos em ${esc(diaBr(dia))}</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; color: #000; }
      h2 { color: #1a3a52; border-bottom: 2px solid #1a3a52; padding-bottom: 6px; margin: 0 0 8px; font-size: 16px; }
      .res { margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1a3a52; color: #fff; padding: 6px 7px; text-align: left; font-size: 11px; }
      td { padding: 7px; border-bottom: 1px solid #94a3b8; vertical-align: top; }
      .f { color: #475569; font-size: 10px; } .nf { font-family: monospace; white-space: nowrap; } .c { text-align: center; width: 40px; }
      .caixa { display: inline-block; width: 14px; height: 14px; border: 1.5px solid #000; }
      .rodape { margin-top: 14px; font-size: 10px; color: #6b7280; }
      tr { page-break-inside: avoid; }
    </style></head>
    <body>
      <h2>Recebidos em ${esc(diaBr(dia))}</h2>
      <div class="res">${r.total} registro(s) · ${r.notas} nota(s) diferente(s)${r.divergencias ? ` · ${r.divergencias} com divergência` : ''}${r.parciais ? ` · ${r.parciais} lote(s) parcial(is)` : ''}${r.semNf ? ` · ${r.semNf} sem número de NF` : ''}</div>
      <table>
        <thead><tr><th>Hora</th><th>Pedido</th><th>Fornecedor</th><th>NF</th><th>O que chegou</th><th>Situação</th><th>Quem registrou</th><th class="c">Nota</th></tr></thead>
        <tbody>${linhas || '<tr><td colspan="8">Nada foi registrado neste dia.</td></tr>'}</tbody>
      </table>
      <div class="rodape">Emitido em ${agora.toLocaleString('pt-BR')} · a coluna "Nota" é para marcar à mão a nota que está no maço.</div>
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

/** Abre a janela de impressão da lista do dia (antes de qualquer espera). Devolve false quando o navegador bloqueou a janela. */
export function imprimirRecebidos(lista: Recebido[], dia: string): boolean {
  const w = window.open('', '_blank', 'width=1000,height=760');
  if (!w) return false;
  w.document.write(htmlDosRecebidos(lista, dia));
  w.document.close();
  return true;
}
