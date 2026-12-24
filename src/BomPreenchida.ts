// A lista de material que vai ser gravada na OP: a linha sem nome sai, os textos perdem os espaços das pontas e a quantidade é lida como número brasileiro
// ("2,5" é dois e meio; "1.234,5" é mil duzentos e trinta e quatro e meio). Saiu de `OpItens.tsx` em 23/12/2026 para poder ser testada (PLANO_PCP 7.1); o `OpItens` a reexporta.
// Quantidade vazia ou zero vira 1 AQUI: quem barra o zero é a porteira da BOM (`FaltasDaBom.ts`), que roda antes de salvar.

export const numeroDaBom = (v: unknown) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let t = String(v ?? '').trim();
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
};

export type LinhaParaGravar = { item_id?: unknown; nome?: unknown; descricao?: unknown; quantidade?: unknown };

export const bomPreenchida = <T extends LinhaParaGravar>(linhas: T[] | null | undefined) => (linhas || [])
  .filter((l) => String(l.nome || '').trim())
  .map((l) => ({ ...l, nome: String(l.nome).trim(), descricao: String(l.descricao || '').trim(), quantidade: numeroDaBom(l.quantidade) || 1, nao_cadastrado: !l.item_id }));
