// Lista de contagem (Almoxarifado, 5.4 do PLANO_ALMOXARIFADO.md, 14/12/2026): o papel que se leva para a prateleira, CEGO (sem o saldo do sistema), na ordem dos endereços.
// Regras puras: quais itens entram, em que ordem, a folha impressa e a planilha no mesmo formato que a janela "Carregar planilha" lê.
import { normalizarLocal, ordenarPorLocal } from './LocalDeEstoque';
import { celulasDoTexto } from './CargaDeSaldo';
import type { ColunaPlanilha } from './ExportarPlanilha';

export type ItemDaContagem = {
  id?: string | null; codigo?: string | null; nome?: string | null; unidade?: string | null; local_estoque?: string | null; categoria_estoque_id?: string | null;
  ativo?: boolean | null; eh_conjunto_instalacao?: boolean | null;
};

/** '' = todos os grupos; 'sem' = sem grupo; senão o id do grupo (categoria do estoque). */
export type FiltroDaContagem = { grupo?: string; local?: string };

const celula = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Na ordem do caminho: pelo endereço e, no mesmo endereço (ou sem ele, no fim), pelo nome. */
export function emOrdemDeContagem<T extends ItemDaContagem>(itens: readonly T[]): T[] {
  const porNome = [...itens].sort((a, b) => celula(a.nome).localeCompare(celula(b.nome), 'pt-BR'));
  return ordenarPorLocal(porNome, (i) => i.local_estoque);
}

/** `local` é o começo do endereço: "A" traz a prateleira A inteira. */
export function escolherItens<T extends ItemDaContagem>(itens: readonly T[], { grupo = '', local = '' }: FiltroDaContagem = {}): T[] {
  const prefixo = normalizarLocal(local);
  return emOrdemDeContagem(itens.filter((i) => {
    if (grupo === 'sem' && i.categoria_estoque_id) return false;
    if (grupo && grupo !== 'sem' && i.categoria_estoque_id !== grupo) return false;
    if (prefixo && !(normalizarLocal(i.local_estoque) || '').startsWith(prefixo)) return false;
    return true;
  }));
}

/** Códigos colados: um por linha (vale a primeira coluna, como ao copiar da planilha), ou vários numa linha só separados por vírgula ou espaço. */
export function codigosColados(texto: string): string[] {
  const codigos: string[] = [];
  for (const linha of String(texto || '').split(/\r\n?|\n/)) {
    const so = linha.trim();
    if (!so) continue;
    const varios = /^[\d\s,;]+$/.test(so) ? so.split(/[\s,;]+/) : [celulasDoTexto(so)[0]?.[0] || ''];
    for (const bruto of varios) {
      const c = celula(bruto);
      if (c && !/^c.?d(igo)?\b|^c.digo/i.test(c)) codigos.push(c);
    }
  }
  return [...new Set(codigos)];
}

/** Dos itens lidos pelo código, os que dá para contar; o que não dá (não existe, desativado, Conjunto Elétrico) volta em `faltam`. */
export function itensDosCodigos<T extends ItemDaContagem>(codigos: string[], lidos: readonly T[]): { itens: T[]; faltam: string[] } {
  const porCodigo = new Map<string, T>();
  for (const i of lidos) {
    const c = celula(i.codigo);
    if (c && i.ativo !== false && !i.eh_conjunto_instalacao) porCodigo.set(c, i);
  }
  return {
    itens: emOrdemDeContagem(codigos.map((c) => porCodigo.get(c)).filter((i): i is T => !!i)),
    faltam: codigos.filter((c) => !porCodigo.has(c)),
  };
}

export const COLUNAS_DA_CONTAGEM: ColunaPlanilha[] = [
  { rotulo: 'Código', largura: 12 }, { rotulo: 'Item', largura: 60 }, { rotulo: 'Unidade', largura: 10 }, { rotulo: 'Local', largura: 14 }, { rotulo: 'Quantidade contada', largura: 20 },
];

/** As linhas da planilha, com a quantidade em branco (é o formato que "Carregar planilha" lê de volta). */
export const linhasDaPlanilhaDeContagem = (itens: readonly ItemDaContagem[]): unknown[][] =>
  itens.map((i) => [i.codigo || '', i.nome || '', i.unidade || 'UN', i.local_estoque || '', '']);

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const LINHAS_DE_ACHADOS = 8;

/** A folha impressa. NÃO leva saldo nenhum, de propósito: quem conta não sabe o que o sistema espera. */
export function htmlDaListaDeContagem(itens: readonly ItemDaContagem[], { descricao = '', agora = new Date() }: { descricao?: string; agora?: Date } = {}): string {
  const linhas = itens.map((i, n) => `
        <tr>
          <td class="c">${n + 1}</td>
          <td class="loc">${esc(i.local_estoque)}</td>
          <td class="cod">${esc(i.codigo) || '—'}</td>
          <td class="nome">${esc(i.nome)}</td>
          <td class="un">${esc(i.unidade || 'UN')}</td>
          <td class="branco"></td>
          <td class="obs"></td>
        </tr>`).join('');
  const achados = Array.from({ length: LINHAS_DE_ACHADOS }, () => `
        <tr><td class="loc"></td><td class="cod"></td><td class="nome"></td><td class="un"></td><td class="branco"></td></tr>`).join('');
  return `<html><head><meta charset="utf-8"><title>Lista de contagem</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 24px; color: #000; }
      h2 { color: #1a3a52; border-bottom: 2px solid #1a3a52; padding-bottom: 6px; margin: 0 0 10px; }
      h3 { margin: 22px 0 6px; font-size: 13px; }
      .cab { margin-bottom: 12px; line-height: 2; }
      .risco { display: inline-block; border-bottom: 1px solid #000; min-width: 190px; }
      table { width: 100%; border-collapse: collapse; }
      thead { display: table-header-group; }
      th { background: #1a3a52; color: #fff; padding: 6px 8px; text-align: left; font-size: 11px; }
      td { padding: 9px 8px; border: 1px solid #94a3b8; font-size: 12px; vertical-align: top; }
      .c { text-align: center; width: 28px; } .loc { width: 78px; font-weight: bold; } .cod { width: 62px; font-family: monospace; } .un { width: 34px; }
      .branco { width: 92px; } .obs { width: 110px; }
      .achados td { height: 26px; }
      .rodape { margin-top: 18px; font-size: 10px; color: #6b7280; }
      tr { page-break-inside: avoid; }
    </style></head>
    <body>
      <h2>Lista de contagem</h2>
      <div class="cab">
        <div>${descricao ? esc(descricao) + ' · ' : ''}<b>${itens.length === 1 ? '1 item' : itens.length + ' itens'}</b></div>
        <div>Contado por: <span class="risco"></span> &nbsp; Data e hora: <span class="risco"></span></div>
        <div>Conferido por: <span class="risco"></span></div>
      </div>
      <table>
        <thead><tr><th class="c">#</th><th>Local</th><th>Código</th><th>Item</th><th>Un.</th><th>Contado</th><th>Observação</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table>
      <h3>Achado na prateleira e fora da lista</h3>
      <table class="achados">
        <thead><tr><th>Local</th><th>Código</th><th>Item</th><th>Un.</th><th>Contado</th></tr></thead>
        <tbody>${achados}</tbody>
      </table>
      <div class="rodape">Emitida em ${agora.toLocaleString('pt-BR')}</div>
      <script>window.onload=()=>window.print();</script>
    </body></html>`;
}

/** Abre a janela de impressão. Devolve false quando o navegador bloqueou a janela (o chamador avisa). */
export function imprimirListaDeContagem(itens: readonly ItemDaContagem[], descricao = ''): boolean {
  const w = window.open('', '_blank', 'width=900,height=700');
  if (!w) return false;
  w.document.write(htmlDaListaDeContagem(itens, { descricao }));
  w.document.close();
  return true;
}
