// ─────────────────────────────────────────────────────────────────────────────
// SERIAIS DA OP NAS ETAPAS SEGUINTES (pedido do usuário em 16/12/2026)
//
// O que o Almoxarifado (ou o Telecom) digitou nos seriais tem de aparecer em todas as etapas depois dele. Decidido com o usuário no mesmo dia: aparece quando
// se abre uma janela ou a informação completa (OP, frete, retirada, liberar ao Fiscal, Dossiê…), NÃO nas linhas das listas nem nos cartões do kanban.
// A fonte é uma só: `oples.seriais_equipamentos` (uma linha por item, "ITEM: SN1, SN2"; nas OPs antigas, um texto livre). O texto NÃO é interpretado: um serial
// pode ter dois-pontos (endereço MAC) e o texto antigo é digitado à mão, então mostrar é copiar, sem inventar.
// ─────────────────────────────────────────────────────────────────────────────

/** As linhas do texto de seriais, sem as vazias e sem espaço sobrando nas pontas. */
export function linhasDeSeriais(texto: unknown): string[] {
  return String(texto ?? '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
}

/** A linha da remessa parcial guarda os seriais DELA (`op_remessas.itens` = [{ produto, serial }]); sem serial escrito, devolve vazio. */
export function textoDosItensDaRemessa(itens: unknown): string {
  if (!Array.isArray(itens)) return '';
  return itens
    .map((x: { produto?: unknown; serial?: unknown } | null | undefined) => {
      const serial = String(x?.serial ?? '').trim();
      if (!serial) return '';
      const produto = String(x?.produto ?? '').trim();
      return produto ? `${produto}: ${serial}` : serial;
    })
    .filter(Boolean)
    .join('\n');
}

export type SeriaisDoFrete = { texto: string; daRemessa: boolean; remessaSemSerial?: boolean };

/**
 * O que o frete (ou a retirada) mostra: os seriais da remessa dele; senão os da OP inteira. Sem nenhum serial = nulo.
 * `daRemessa` = texto da remessa; `null`/`undefined` = não é de remessa; texto vazio = é de remessa, mas ela não anotou serial (aí os da OP saem ditos como da OP inteira).
 */
export function seriaisDoFrete(daRemessa: string | null | undefined, daOp: string | null | undefined): SeriaisDoFrete | null {
  const remessa = linhasDeSeriais(daRemessa).join('\n');
  if (remessa) return { texto: remessa, daRemessa: true };
  const op = linhasDeSeriais(daOp).join('\n');
  if (!op) return null;
  return daRemessa == null ? { texto: op, daRemessa: false } : { texto: op, daRemessa: false, remessaSemSerial: true };
}

/** O rótulo diz DE QUEM são os seriais mostrados. */
export function rotuloDosSeriais(s: SeriaisDoFrete): string {
  if (s.daRemessa) return 'Seriais desta remessa';
  if (s.remessaSemSerial) return 'Seriais da OP inteira (a remessa não anotou seriais)';
  return 'Seriais dos equipamentos';
}
