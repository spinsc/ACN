// Retiradas de balcão por destino (sobra do Almoxarifado 5.7, 16/12/2026): a retirada já pede o centro de custo ou a OP desde 14/12, mas nenhuma tela somava.
// Aqui se junta por destino (o centro de custo do setor, "direto em OPs" e o que é de antes da regra, sem destino) e por item, só em QUANTIDADE (sem dinheiro). Regras puras.
import { diaExiste } from './ContratosAtas';
import type { FolhaPlanilha } from './ExportarPlanilha';

export type MovimentoDeRetirada = {
  id: string; item_id: string; item_codigo?: string | null; item_nome?: string | null; quantidade: number; criado_em: string;
  retirado_por_nome?: string | null; criado_por_nome?: string | null; vinculo_tipo?: string | null; vinculo_id?: string | null; vinculo_descricao?: string | null; observacoes?: string | null;
};

export type OpcaoDePeriodo = 'este_mes' | 'mes_passado' | '90_dias' | 'tudo' | 'datas';
export const OPCOES_DE_PERIODO: { id: OpcaoDePeriodo; rotulo: string }[] = [
  { id: 'este_mes', rotulo: 'Este mês' }, { id: 'mes_passado', rotulo: 'Mês passado' }, { id: '90_dias', rotulo: 'Últimos 90 dias' }, { id: 'tudo', rotulo: 'Tudo' }, { id: 'datas', rotulo: 'Escolher datas' },
];

/** `de` e `ate` nulos = sem limite ("Tudo"). `erro` preenchido = não há o que ler ainda. */
export type Periodo = { de: string | null; ate: string | null; erro: string };

const somarDias = (dia: string, n: number) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
};

export function periodoDe(opcao: OpcaoDePeriodo, hoje: string, de: string, ate: string): Periodo {
  const primeiro = hoje.slice(0, 8) + '01';
  if (opcao === 'este_mes') return { de: primeiro, ate: hoje, erro: '' };
  if (opcao === 'mes_passado') { const fim = somarDias(primeiro, -1); return { de: fim.slice(0, 8) + '01', ate: fim, erro: '' }; }
  if (opcao === '90_dias') return { de: somarDias(hoje, -89), ate: hoje, erro: '' };
  if (opcao === 'tudo') return { de: null, ate: null, erro: '' };
  if (!de || !ate) return { de: null, ate: null, erro: 'Escolha o primeiro e o último dia.' };
  if (!diaExiste(de) || !diaExiste(ate)) return { de: null, ate: null, erro: 'Há uma data que não existe.' };
  if (de > ate) return { de: null, ate: null, erro: 'O primeiro dia vem depois do último.' };
  return { de, ate, erro: '' };
}

/** Os instantes que o banco compara. O dia é o de Brasília (o último dia entra inteiro). */
export const limitesDoPeriodo = (p: Periodo) => ({
  desde: p.de ? `${p.de}T00:00:00-03:00` : null,
  antes: p.ate ? `${somarDias(p.ate, 1)}T00:00:00-03:00` : null,
});

export type TipoDeDestino = 'centro' | 'outro' | 'op' | 'sem';
export type ItemDoDestino = { itemId: string; codigo: string; nome: string; unidade: string; quantidade: number; lancamentos: number; para: string[] };
export type Destino = { chave: string; tipo: TipoDeDestino; rotulo: string; lancamentos: number; pessoas: string[]; ultima: string; itens: ItemDoDestino[] };

export const SEM_DESTINO = 'Sem destino informado';
export const DIRETO_EM_OPS = 'Direto em OPs';

function destinoDe(m: MovimentoDeRetirada): { chave: string; tipo: TipoDeDestino; rotulo: string } {
  if (m.vinculo_tipo === 'centro_custo' && m.vinculo_id) return { chave: `centro:${m.vinculo_id}`, tipo: 'centro', rotulo: m.vinculo_descricao || 'Centro de custo' };
  if (m.vinculo_tipo === 'op') return { chave: 'op', tipo: 'op', rotulo: DIRETO_EM_OPS };
  if (m.vinculo_tipo) return { chave: `outro:${m.vinculo_descricao || m.vinculo_tipo}`, tipo: 'outro', rotulo: m.vinculo_descricao || m.vinculo_tipo };
  return { chave: 'sem', tipo: 'sem', rotulo: SEM_DESTINO };
}

const ORDEM: Record<TipoDeDestino, number> = { centro: 0, outro: 1, op: 2, sem: 3 };
const emOrdem = (a: string, b: string) => a.localeCompare(b, 'pt-BR', { numeric: true });
const unidadeDe = (unidades: ReadonlyMap<string, string>, itemId: string) => unidades.get(itemId) || 'UN';

/** Junta por destino e, dentro dele, por item. As quantidades somam em milésimos (0,1 + 0,2 não vira 0,30000000000000004). */
export function agruparPorDestino(movs: readonly MovimentoDeRetirada[], unidades: ReadonlyMap<string, string>): Destino[] {
  type Parcial = Omit<Destino, 'itens' | 'pessoas'> & { pessoas: Set<string>; itens: Map<string, ItemDoDestino & { milesimos: number; ops: Set<string> }> };
  const grupos = new Map<string, Parcial>();
  for (const m of movs) {
    const d = destinoDe(m);
    let g = grupos.get(d.chave);
    if (!g) { g = { ...d, lancamentos: 0, ultima: '', pessoas: new Set(), itens: new Map() }; grupos.set(d.chave, g); }
    g.lancamentos += 1;
    // o centro pode ter mudado de nome: vale o nome do lançamento mais novo
    if (m.criado_em > g.ultima) { g.ultima = m.criado_em; g.rotulo = d.rotulo; }
    const pessoa = (m.retirado_por_nome || '').trim();
    if (pessoa) g.pessoas.add(pessoa);
    let item = g.itens.get(m.item_id);
    if (!item) { item = { itemId: m.item_id, codigo: m.item_codigo || '—', nome: m.item_nome || 'item sem nome', unidade: unidadeDe(unidades, m.item_id), quantidade: 0, lancamentos: 0, para: [], milesimos: 0, ops: new Set() }; g.itens.set(m.item_id, item); }
    item.milesimos += Math.round((Number(m.quantidade) || 0) * 1000);
    item.lancamentos += 1;
    if (d.tipo === 'op' && m.vinculo_descricao) item.ops.add(m.vinculo_descricao);
  }
  return [...grupos.values()].map((g) => ({
    chave: g.chave, tipo: g.tipo, rotulo: g.rotulo, lancamentos: g.lancamentos, ultima: g.ultima,
    pessoas: [...g.pessoas].sort(emOrdem),
    itens: [...g.itens.values()].map(({ milesimos, ops, ...item }) => ({ ...item, quantidade: milesimos / 1000, para: [...ops].sort(emOrdem) })).sort((a, b) => emOrdem(a.nome, b.nome)),
  })).sort((a, b) => ORDEM[a.tipo] - ORDEM[b.tipo] || emOrdem(a.rotulo, b.rotulo));
}

const FUSO = 'America/Sao_Paulo';
export const diaDoLancamento = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO });
const horaDoLancamento = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });

/** Duas folhas: o somado por destino e item, e cada lançamento (para quem quiser filtrar no Excel). As quantidades saem como número. */
export function folhasDasRetiradas(destinos: readonly Destino[], movs: readonly MovimentoDeRetirada[], unidades: ReadonlyMap<string, string>): FolhaPlanilha[] {
  return [
    {
      nome: 'Por destino',
      colunas: [{ rotulo: 'Destino', largura: 36 }, { rotulo: 'Código' }, { rotulo: 'Item', largura: 40 }, { rotulo: 'Quantidade' }, { rotulo: 'Unidade' }, { rotulo: 'Lançamentos' }],
      linhas: destinos.flatMap((d) => d.itens.map((i) => [d.rotulo, i.codigo, i.nome, i.quantidade, i.unidade, i.lancamentos])),
    },
    {
      nome: 'Retiradas',
      colunas: [{ rotulo: 'Data' }, { rotulo: 'Hora' }, { rotulo: 'Destino', largura: 36 }, { rotulo: 'Quem retirou', largura: 28 }, { rotulo: 'Código' }, { rotulo: 'Item', largura: 40 }, { rotulo: 'Quantidade' }, { rotulo: 'Unidade' }, { rotulo: 'Observações', largura: 40 }, { rotulo: 'Registrado por', largura: 24 }],
      linhas: [...movs].sort((a, b) => a.criado_em.localeCompare(b.criado_em)).map((m) => [
        diaDoLancamento(m.criado_em), horaDoLancamento(m.criado_em), m.vinculo_descricao || SEM_DESTINO, m.retirado_por_nome || '', m.item_codigo || '', m.item_nome || '',
        Number(m.quantidade) || 0, unidadeDe(unidades, m.item_id), m.observacoes || '', m.criado_por_nome || '',
      ]),
    },
  ];
}
