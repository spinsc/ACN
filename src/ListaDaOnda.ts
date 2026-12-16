// ─────────────────────────────────────────────────────────────────────────────
// LISTA DA ONDA — a lista de separação de VÁRIAS OPs juntas (plano do Almoxarifado, item 5.10; 15/12/2026)
//
// Decidido com o Matheus em 15/12/2026: uma linha por item, na ordem do endereço de prateleira, com o TOTAL A PEGAR e QUANTO VAI EM CADA OP, para pegar uma vez só e repartir na bancada.
// "A pegar" é o planejado (lista de material) menos o que já está salvo na separação de cada OP, o mesmo "separado" do kiting: o que já foi para a caixa não se busca de novo.
// Aqui só há regra pura e o desenho do papel; quem lê os endereços e abre a janela de impressão é o ImprimirDaFila.ts.
// ─────────────────────────────────────────────────────────────────────────────
import { conferenciaPorItem } from './ItensAgrupados';
import { compararLocais } from './LocalDeEstoque';
import type { Opl } from './OpTipo';

/** O que a conta usa de cada item já agrupado da conferência. */
type ItemSeparado = { chave: string; nome?: string | null; codigo?: string | null; unidade?: string | null; item_id?: string | null; planejado: number; separado: number };

export type ParteDaOp = { opl: string; quantidade: number };
export type LinhaDaOnda = { chave: string; itemId: string; codigo: string; nome: string; unidade: string; total: number; porOp: ParteDaOp[] };
export type Onda = {
  linhas: LinhaDaOnda[];
  /** Todas as OPs pedidas, na ordem em que vieram. */
  ops: string[];
  /** OPs sem nenhum item na lista de material: não entram na conta e o papel diz quais são. */
  semLista: string[];
  /** OPs em que tudo já está separado: nada a pegar. */
  completas: string[];
  /** OPs com alguma separação salva (o já separado foi descontado). */
  comSeparacaoSalva: string[];
};

const arred = (n: number) => Math.round(n * 10000) / 10000;

export function montarOnda(ops: readonly Opl[]): Onda {
  const linhas = new Map<string, LinhaDaOnda>();
  const onda: Onda = { linhas: [], ops: [], semLista: [], completas: [], comSeparacaoSalva: [] };
  for (const op of ops) {
    const numero = String(op.opl || '');
    onda.ops.push(numero);
    const itens = (conferenciaPorItem(op) as unknown as ItemSeparado[]).filter(i => String(i.nome || '').trim());
    if (!itens.length) { onda.semLista.push(numero); continue; }
    let falta = false;
    let salvo = false;
    for (const i of itens) {
      const separado = Number(i.separado) || 0;
      if (separado > 0) salvo = true;
      const aPegar = arred((Number(i.planejado) || 0) - separado);
      if (aPegar <= 0) continue;
      falta = true;
      const linha = linhas.get(i.chave) || { chave: i.chave, itemId: String(i.item_id || ''), codigo: String(i.codigo || ''), nome: String(i.nome || ''), unidade: String(i.unidade || ''), total: 0, porOp: [] };
      linha.total = arred(linha.total + aPegar);
      linha.porOp.push({ opl: numero, quantidade: aPegar });
      linhas.set(i.chave, linha);
    }
    if (!falta) onda.completas.push(numero);
    if (salvo) onda.comSeparacaoSalva.push(numero);
  }
  onda.linhas = [...linhas.values()];
  return onda;
}

/** Os itens do cadastro que a lista cita (para ler os endereços de prateleira). */
export const itensDaOnda = (onda: Onda): string[] => [...new Set(onda.linhas.map(l => l.itemId).filter(Boolean))];

/** Na ordem do caminho na prateleira (os sem endereço no fim) e, no mesmo lugar, pelo nome. */
export function ordenarDaOnda(linhas: readonly LinhaDaOnda[], locais: Readonly<Record<string, string>>): LinhaDaOnda[] {
  return [...linhas].sort((a, b) => compararLocais(locais[a.itemId], locais[b.itemId]) || a.nome.localeCompare(b.nome, 'pt-BR') || a.codigo.localeCompare(b.codigo, 'pt-BR'));
}

const fmtQtd = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** "4 em cada: A1, A2 · A3: 2": as OPs que levam a mesma quantidade aparecem juntas (um lote não vira uma parede de números). */
export function reparticao(porOp: readonly ParteDaOp[]): string {
  const grupos: { quantidade: number; ops: string[] }[] = [];
  for (const p of porOp) {
    const g = grupos.find(x => x.quantidade === p.quantidade);
    if (g) g.ops.push(p.opl); else grupos.push({ quantidade: p.quantidade, ops: [p.opl] });
  }
  return grupos.map(g => g.ops.length > 1 ? `${fmtQtd(g.quantidade)} em cada: ${g.ops.join(', ')}` : `${g.ops[0]}: ${fmtQtd(g.quantidade)}`).join(' · ');
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** O HTML do papel (separado da janela para poder ser conferido sem abrir nada). */
export function htmlDaListaDaOnda(onda: Onda, locais: Readonly<Record<string, string>>, opcoes: { agora?: Date; semEnderecos?: boolean } = {}): string {
  const agora = opcoes.agora || new Date();
  const linhas = ordenarDaOnda(onda.linhas, locais);
  const temLocal = linhas.some(l => locais[l.itemId]);
  const corpo = linhas.map((l, i) => `
        <tr>
          <td class="c">${i + 1}</td>${temLocal ? `\n          <td class="loc">${esc(locais[l.itemId]) || '—'}</td>` : ''}
          <td class="cod">${esc(l.codigo) || '—'}</td>
          <td class="nome">${esc(l.nome)}</td>
          <td class="q">${fmtQtd(l.total)}${l.unidade ? ' ' + esc(l.unidade) : ''}</td>
          <td class="rep">${esc(reparticao(l.porOp))}</td>
          <td class="c"><span class="caixa"></span></td>
        </tr>`).join('');
  const notas = [
    onda.semLista.length ? `<b>Sem lista de material, não entram nesta lista:</b> ${esc(onda.semLista.join(', '))}` : '',
    onda.completas.length ? `<b>Já separadas por completo:</b> ${esc(onda.completas.join(', '))}` : '',
    onda.comSeparacaoSalva.length ? `Já descontado o que está salvo na separação de: ${esc(onda.comSeparacaoSalva.join(', '))}` : '',
    opcoes.semEnderecos ? '<b>Os endereços de prateleira não foram lidos:</b> a lista está em ordem de nome.' : '',
  ].filter(Boolean);
  return `<html><head><meta charset="utf-8"><title>Lista de separação — ${onda.ops.length} OPs</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 24px; color: #000; }
      h2 { color: #1a3a52; border-bottom: 2px solid #1a3a52; padding-bottom: 6px; margin: 0 0 10px; }
      .cab { margin-bottom: 12px; line-height: 1.6; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #1a3a52; color: #fff; padding: 7px 8px; text-align: left; font-size: 11px; }
      td { padding: 8px; border-bottom: 1px solid #cbd5e1; font-size: 12px; vertical-align: top; }
      .c { text-align: center; width: 40px; } .loc { width: 80px; font-weight: bold; white-space: nowrap; } .cod { width: 70px; font-family: monospace; } .q { width: 80px; text-align: right; font-weight: bold; white-space: nowrap; }
      .rep { font-size: 10px; overflow-wrap: anywhere; }
      .caixa { display: inline-block; width: 16px; height: 16px; border: 1.5px solid #000; }
      .rodape { margin-top: 24px; font-size: 10px; color: #6b7280; }
      tr { page-break-inside: avoid; }
    </style></head>
    <body>
      <h2>Lista de separação — ${onda.ops.length} OP${onda.ops.length === 1 ? '' : 's'}</h2>
      <div class="cab">
        <div><b>OPs:</b> ${esc(onda.ops.join(', '))}</div>
        <div><b>Itens a pegar:</b> ${linhas.length}${temLocal ? ' · na ordem do endereço de prateleira' : ''}</div>
        ${notas.map(n => `<div>${n}</div>`).join('')}
      </div>
      <table>
        <thead><tr><th class="c">#</th>${temLocal ? '<th>Local</th>' : ''}<th>Código</th><th>Item</th><th class="q">A pegar</th><th>Quanto vai em cada OP</th><th class="c">Pego</th></tr></thead>
        <tbody>${corpo || `<tr><td colspan="${temLocal ? 7 : 6}">Não há nada a pegar para estas OPs.</td></tr>`}</tbody>
      </table>
      <div class="rodape">Emitido em ${agora.toLocaleString('pt-BR')}</div>
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

// ── as caixinhas da fila ──────────────────────────────────────────────────────

export type EstadoDoGrupo = 'todas' | 'algumas' | 'nenhuma';

export function estadoDoGrupo(ids: readonly string[], marcadas: ReadonlySet<string>): EstadoDoGrupo {
  const n = ids.filter(id => marcadas.has(id)).length;
  return n === 0 ? 'nenhuma' : n === ids.length ? 'todas' : 'algumas';
}

/** Marca ou desmarca um conjunto de OPs sem mexer nas outras. */
export function alternarGrupo(marcadas: ReadonlySet<string>, ids: readonly string[], marcar: boolean): Set<string> {
  const novo = new Set(marcadas);
  for (const id of ids) { if (marcar) novo.add(id); else novo.delete(id); }
  return novo;
}
