// ─────────────────────────────────────────────────────────────────────────────
// ESTOQUE POR EMPRESA (25/12/2026): o que cada CNPJ comprou, o que cada um usou e quando uma usou o material que a outra comprou (a contabilidade decide a nota entre as duas).
// A prateleira é uma só: a conta abaixo é sobre os MOVIMENTOS. O dono do material é o da entrada (compra com empresa); o que foi contado, fabricado ou entrou antes de 04/12/2026 NÃO tem dono.
// Cada saída tira primeiro o que é da própria empresa, depois o sem dono, e só então o da outra: isso é o que se avisa. Só lê; nada muda no estoque.
// ─────────────────────────────────────────────────────────────────────────────
import { codigoDaEmpresa } from './Empresas';

export type Empresa = 'ACN' | 'DETECH';
export type Movimento = {
  id: string; item_id: string | null; item_codigo: string | null; item_nome: string | null; tipo: string; motivo: string | null; quantidade: number | string;
  saldo_anterior: number | string | null; saldo_depois: number | string | null; empresa: string | null; vinculo_id: string | null; vinculo_descricao: string | null; criado_em: string;
};

export type Emprestimo = { item_id: string; codigo: string; nome: string; usou: Empresa; de: Empresa; quantidade: number; dia: string; op: string | null };
export type ContaDoItem = { item_id: string; codigo: string; nome: string; comprou: Record<Empresa, number>; usou: Record<Empresa, number>; sem_dono: number };
export type ResultadoDoEstoque = { emprestimos: Emprestimo[]; itens: ContaDoItem[] };

/** Contas em milésimos (inteiros), para não somar 0,1 + 0,2. */
const mil = (v: unknown) => Math.round((Number(v) || 0) * 1000);
const de = (m: number) => m / 1000;
const EMPRESAS: Empresa[] = ['ACN', 'DETECH'];
const outra = (e: Empresa): Empresa => (e === 'ACN' ? 'DETECH' : 'ACN');
const donoDe = (texto: string | null): Empresa | null => { const c = codigoDaEmpresa(texto); return c === 'ACN' || c === 'DETECH' ? c : null; };

type Pegou = { de: Empresa; q: number; op: string | null; idx: number };

export function contaDoEstoquePorEmpresa(movimentos: readonly Movimento[]): ResultadoDoEstoque {
  const porItem = new Map<string, Movimento[]>();
  for (const m of movimentos) {
    if (!m.item_id) continue;
    const l = porItem.get(m.item_id); if (l) l.push(m); else porItem.set(m.item_id, [m]);
  }
  const emprestimos: Emprestimo[] = [];
  const itens: ContaDoItem[] = [];
  for (const [itemId, lista] of porItem) {
    lista.sort((a, b) => a.criado_em.localeCompare(b.criado_em) || a.id.localeCompare(b.id));
    const ultimo = lista[lista.length - 1];
    const codigo = ultimo.item_codigo ?? '', nome = ultimo.item_nome ?? '';
    // o que já estava na prateleira antes do primeiro movimento não tem dono
    const pool: Record<Empresa | 'sem', number> = { ACN: 0, DETECH: 0, sem: Math.max(0, mil(lista[0].saldo_anterior)) };
    const comprou: Record<Empresa, number> = { ACN: 0, DETECH: 0 }, usou: Record<Empresa, number> = { ACN: 0, DETECH: 0 };
    const pegos: Pegou[] = [];
    const desteItem: (Emprestimo & { vivo: number })[] = [];

    const tirar = (q: number, ordem: (Empresa | 'sem')[]) => { let resto = q; for (const k of ordem) { const x = Math.min(resto, pool[k]); pool[k] -= x; resto -= x; if (!resto) break; } return resto; };

    for (const m of lista) {
      const q = mil(m.quantidade);
      const dono = donoDe(m.empresa);
      if (m.tipo === 'contagem') {
        const dif = mil(m.saldo_depois) - mil(m.saldo_anterior);
        if (dif > 0) pool.sem += dif; else tirar(-dif, ['sem', ...EMPRESAS.slice().sort((a, b) => pool[b] - pool[a])]);
        continue;
      }
      if (m.tipo === 'entrada') {
        if (m.motivo === 'kiting') {
          // sobra que voltou: devolve primeiro ao dono de quem se tomou emprestado nessa OP
          let resto = q;
          for (let i = pegos.length - 1; i >= 0 && resto > 0; i--) {
            const p = pegos[i];
            if (p.op !== m.vinculo_id || p.q <= 0) continue;
            const x = Math.min(resto, p.q); p.q -= x; resto -= x; pool[p.de] += x;
            const e = desteItem[p.idx]; e.vivo -= x;
            usou[e.usou] = Math.max(0, usou[e.usou] - x);
          }
          if (resto > 0) { pool[dono ?? 'sem'] += resto; if (dono) usou[dono] = Math.max(0, usou[dono] - resto); }
        } else {
          pool[dono ?? 'sem'] += q;
          if (dono && m.motivo === 'compra_recebida') comprou[dono] += q;
        }
        continue;
      }
      if (m.tipo !== 'saida') continue;
      if (!dono) { tirar(q, ['sem', 'ACN', 'DETECH']); continue; }
      usou[dono] += q;
      let resto = tirar(q, [dono, 'sem']);
      const emprestado = Math.min(resto, pool[outra(dono)]);
      if (emprestado > 0) {
        pool[outra(dono)] -= emprestado; resto -= emprestado;
        const op = m.vinculo_descricao || null;
        desteItem.push({ item_id: itemId, codigo, nome, usou: dono, de: outra(dono), quantidade: de(emprestado), vivo: emprestado, dia: m.criado_em.slice(0, 10), op });
        pegos.push({ de: outra(dono), q: emprestado, op: m.vinculo_id, idx: desteItem.length - 1 });
      }
    }
    for (const e of desteItem) if (e.vivo > 0) { const { vivo, ...resto } = e; emprestimos.push({ ...resto, quantidade: de(vivo) }); }
    if (comprou.ACN || comprou.DETECH || usou.ACN || usou.DETECH) {
      itens.push({ item_id: itemId, codigo, nome, comprou: { ACN: de(comprou.ACN), DETECH: de(comprou.DETECH) }, usou: { ACN: de(usou.ACN), DETECH: de(usou.DETECH) }, sem_dono: de(pool.sem) });
    }
  }
  emprestimos.sort((a, b) => b.dia.localeCompare(a.dia) || a.nome.localeCompare(b.nome));
  itens.sort((a, b) => a.nome.localeCompare(b.nome));
  return { emprestimos, itens };
}

export type ResumoDoEstoque = { emprestimos: number; porDirecao: Record<string, number> };
export function resumoDosEmprestimos(e: readonly Emprestimo[]): ResumoDoEstoque {
  const porDirecao: Record<string, number> = {};
  for (const x of e) { const k = `${x.usou}←${x.de}`; porDirecao[k] = (porDirecao[k] || 0) + 1; }
  return { emprestimos: e.length, porDirecao };
}
