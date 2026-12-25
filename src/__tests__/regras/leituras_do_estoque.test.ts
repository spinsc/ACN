import { describe, it, expect, vi, beforeEach } from 'vitest';

// Um banco de mentira com as duas travas do de verdade: no máximo 1.000 linhas por consulta e `.in` com no máximo 200 valores (além disso o endereço da consulta estoura).
// Com a contagem de 2027 cerca de 4.700 itens passam a ter controle: nenhuma leitura de estoque pode parar nos 1.000 primeiros.
const banco = vi.hoisted(() => {
  type L = Record<string, unknown>;
  const tabelas: Record<string, L[]> = {};
  const from = (tabela: string) => {
    const filtros: ((l: L) => boolean)[] = [];
    let de = 0, ate = Number.MAX_SAFE_INTEGER, longo = false;
    const q = {
      select: () => q, order: () => q, limit: () => q, not: () => q, is: () => q,
      eq: (c: string, v: unknown) => { filtros.push(l => !(c in l) || l[c] === v); return q; },
      in: (c: string, v: unknown[]) => { if (v.length > 200) longo = true; const s = new Set(v); filtros.push(l => !(c in l) || s.has(l[c])); return q; },
      range: (a: number, b: number) => { de = a; ate = b; return q; },
      maybeSingle: () => Promise.resolve({ data: (tabelas[tabela] || []).filter(l => filtros.every(f => f(l)))[0] || null, error: null }),
      then: (ok: (r: { data: L[] | null; error: { message: string } | null }) => unknown, nok?: (e: unknown) => unknown) => {
        const r = longo ? { data: null, error: { message: 'endereço longo demais' } }
          : { data: (tabelas[tabela] || []).filter(l => filtros.every(f => f(l))).slice(de, Math.min(ate + 1, de + 1000)), error: null };
        return Promise.resolve(r).then(ok, nok);
      },
    };
    return q;
  };
  return { tabelas, from };
});
vi.mock('../../supabaseClient', () => ({ supabase: { from: banco.from, rpc: () => Promise.resolve({ data: null, error: null }) } }));

import { lerPorIds } from '../../LerPaginado';
import { lerItensControlados, lerReservadoPorItem, varrerMinimos } from '../../Estoque';
import { lerPreviaDoKiting } from '../../PreviaDoKitingDados';
import { lerSinaisDeEstoque } from '../../SinalDeEstoqueDados';
import { situacaoParaTrocarResposta } from '../../CalculoDaEstrutura';

const N = 4700;
type Consulta = { range: (de: number, ate: number) => PromiseLike<{ data: unknown[] | null; error: unknown }> };
const consulta = (bloco: string[]) => banco.from('filhos').select().in('pai', bloco) as unknown as Consulta;
const id = (p: string, n: number) => `${p}-${String(n).padStart(5, '0')}`;

beforeEach(() => {
  for (const t of Object.keys(banco.tabelas)) delete banco.tabelas[t];
  banco.tabelas.cadastro_itens = Array.from({ length: N }, (_, i) => ({ id: id('item', i), nome: `ITEM ${i}`, controla_estoque: true, estoque_atual: 0, unidade: 'un' }));
});

describe('leituras do estoque além de 1.000 linhas', () => {
  it('o banco de mentira corta como o de verdade', async () => {
    const r = await banco.from('cadastro_itens').select();
    expect(r.data).toHaveLength(1000);
  });
  it('o painel e a retirada recebem todos os itens controlados', async () => {
    const r = await lerItensControlados();
    expect(r.erro).toBe('');
    expect(r.itens).toHaveLength(N);
  });
  it('o reservado soma todas as reservas, com ou sem a lista de itens', async () => {
    banco.tabelas.estoque_reservas = Array.from({ length: 2500 }, (_, i) => ({ id: id('r', i), item_id: id('item', i % 2), quantidade: 1, situacao: 'reservada' }));
    const tudo = await lerReservadoPorItem();
    expect([tudo.erro, tudo.mapa.get(id('item', 0)), tudo.mapa.get(id('item', 1))]).toEqual(['', 1250, 1250]);
    const porLista = await lerReservadoPorItem(Array.from({ length: N }, (_, i) => id('item', i)));
    expect([porLista.erro, porLista.mapa.get(id('item', 0))]).toEqual(['', 1250]);
  });
  it('lerPorIds divide os ids, lê cada bloco até o fim e não devolve nada pela metade', async () => {
    banco.tabelas.filhos = Array.from({ length: 3000 }, (_, i) => ({ pai: id('p', i % 2), n: i }));
    const r = await lerPorIds([id('p', 0), id('p', 1)], consulta);
    expect(r.data).toHaveLength(3000);
    const falha = await lerPorIds(Array.from({ length: 300 }, (_, i) => id('p', i)), consulta, 250);
    expect(falha).toEqual({ data: null, error: { message: 'endereço longo demais' } });
  });
  it('o sinal da fila desconta todas as baixas das OPs, mesmo passando de 1.000 movimentos', async () => {
    // 100 OPs com 20 itens cada, todos já baixados (kit reaberto) e saldo zero: nenhuma pode aparecer como "o estoque não cobre"
    const ops = Array.from({ length: 100 }, (_, o) => ({ id: id('op', o), opl: `A${o}`, status_geral: 'Aguardando Almox', bom_itens: Array.from({ length: 20 }, (_, i) => ({ item_id: id('item', i), nome: `ITEM ${i}`, quantidade: 1 })) }));
    banco.tabelas.estoque_movimentos = ops.flatMap(o => o.bom_itens.map((l, i) => ({ id: `${o.id}-${i}`, item_id: l.item_id, tipo: 'saida', quantidade: 1, vinculo_id: o.id, vinculo_tipo: 'op', motivo: 'kiting' })));
    const r = await lerSinaisDeEstoque(ops as unknown as Parameters<typeof lerSinaisDeEstoque>[0], false);
    expect(r.erro).toBe('');
    expect([...r.mapa.values()].flat()).toEqual([]);
  });
  it('a troca de resposta enxerga a reserva mesmo depois de 1.000 linhas', async () => {
    banco.tabelas.estoque_reservas = [
      ...Array.from({ length: 1500 }, (_, i) => ({ id: id('r', i), opl_id: 'op-a', item_id: id('item', i), situacao: 'consumida' })),
      { id: id('r', 9000), opl_id: 'op-b', item_id: id('item', 1), situacao: 'reservada' },
    ];
    const m = await situacaoParaTrocarResposta([{ id: 'op-a' }, { id: 'op-b' }, { id: 'op-c' }]);
    expect([m.get('op-a')?.pode, m.get('op-b')?.pode, m.get('op-c')?.pode]).toEqual([false, false, true]);
  });
  it('o "Conferir mínimos" confere todos os itens', async () => {
    banco.tabelas.vw_estoque_disponivel = Array.from({ length: N }, (_, i) => ({ item_id: id('item', i), nome: `ITEM ${i}`, estoque_atual: 5, reservado: 0, estoque_minimo: null, estoque_ideal: null }));
    const r = await varrerMinimos({ currentUser: null });
    expect(r).toMatchObject({ olhados: N, abaixo: 0 });
  });
  it('a prévia do kiting de um lote grande não estoura o endereço da consulta', async () => {
    const itens = Array.from({ length: 250 }, (_, i) => ({ item_id: id('item', i), quantidade: 1 }));
    const ids = Array.from({ length: 250 }, (_, o) => id('op', o));
    banco.tabelas.oples = ids.map((x, o) => ({ id: x, opl: `A${o}`, bom_itens: itens }));
    const r = await lerPreviaDoKiting(ids);
    expect(r && 'erro' in r ? r.erro : '').toBe('');
  });
});
