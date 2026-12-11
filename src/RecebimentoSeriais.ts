// ─────────────────────────────────────────────────────────────────────────────
// NÚMERO DE SÉRIE POR ITEM NO RECEBIMENTO (11/12/2026, melhorias de baixa prioridade da aba "Aguardando Recebimento", item 12, pedido do Matheus)
//
// Decisão do Matheus: o campo de série aparece só nos itens marcados "Tem número de série" no Cadastro de itens (a mesma marca do Almoxarifado), é OPCIONAL
// e não trava nada: só avisa quando a quantidade de séries não bate com a que chegou. O campo geral continua para o que não é do cadastro (item digitado à
// mão) e para os "outros seriais". O texto que vai no comprovante (`logistica_manifestos.seriais`) é o mesmo formato do Almoxarifado: uma linha por item
// ("ITEM: SN1, SN2") e, depois, os outros como foram digitados.
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────

/** "SN1, SN2" ou um por linha → lista sem vazios nem repetidos. */
export const listaDeSeriais = (t: unknown): string[] => [...new Set(String(t ?? '').split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean))];

/** Os itens da lista que levam campo de série: os cujo item do cadastro está marcado (item digitado à mão não tem cadastro, logo não tem a marca). */
export function itensComSerial<T extends { itemId: string | null }>(itens: T[], marcados: Set<string>): T[] {
  return (itens || []).filter((i) => !!i.itemId && marcados.has(String(i.itemId)));
}

/** O texto do comprovante: uma linha por item que teve série digitada, depois os "outros" (linhas como foram digitadas). */
export function textoDosSeriaisDoRecebimento(linhas: { nome: string; seriais: string }[], outros: unknown = ''): string {
  return [
    ...(linhas || []).map((l) => { const s = listaDeSeriais(l.seriais); return s.length ? `${l.nome}: ${s.join(', ')}` : ''; }).filter(Boolean),
    ...String(outros ?? '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
  ].join('\n');
}

/**
 * O aviso de um item: "2 de 5 séries" (amarelo) quando se digitou alguma série e a quantidade não bate com o que chegou. Nada digitado não avisa (é opcional);
 * quantidade que chegou vazia ou inválida também não (a conferência já cobra o número).
 */
export function avisoDaContagemDeSeries(seriais: string, recebido: number | null | undefined): string {
  const n = listaDeSeriais(seriais).length;
  if (!n || recebido == null || !Number.isFinite(recebido) || recebido < 0) return '';
  const esperado = Math.round(recebido * 1000) / 1000;
  if (!Number.isInteger(esperado)) return `${n} ${n === 1 ? 'série' : 'séries'} para ${String(esperado).replace('.', ',')} que chegaram`;   // quantidade fracionada (metro, quilo) não tem série por unidade: só diz o que se digitou
  if (n === esperado) return '';
  return `${n} de ${esperado} ${esperado === 1 ? 'série' : 'séries'}`;
}
