// A mesma OP (ou OS) em duas comissões aprovadas (27/12/2026, pedido do Matheus). O fechamento aprovado não se recalcula, e a conta do mês olha a OP como ela está HOJE: se a equipe muda, ou a
// nota muda de mês, depois da aprovação, a mesma OP volta a entrar, para outra pessoa ou em outro mês. Aqui se acha isso; quem decide é quem aprova (a tela avisa em vermelho e pergunta).
// O caminho de todo dia é a data da nota corrigida pelo Fiscal (CorrecaoDataDaNota.ts); a equipe da OP trava na tela quando a nota sai (EquipeDaOp.tsx), então ali só muda por correção no banco.
// Dupla, equipe e apoio dividem a mesma OP: a comissão de cada um que ESTÁ nela hoje é certa, e não é repetição.
import { mesNome } from './RhComum';
import type { FechamentoComissao } from './RhTipos';
import type { TecnicoDaComissao } from './ComissaoCalculo';

export type Aprovada = Pick<FechamentoComissao, 'id' | 'mes' | 'ano' | 'tecnico_id' | 'tecnico_nome' | 'detalhes'>;
/** A OP ou OS que já está numa comissão aprovada: de quem, de que mês, e se é da própria pessoa (em outro mês) ou de quem ela substituiu (que saiu da equipe ou mudou de função). */
export type Repetida = { itemId: string; numero: string; de: string; mes: number; ano: number; quem: 'a própria' | 'saiu da equipe' | 'mudou de função' };
type Periodo = { mes: number; ano: number };
/** O item gravado no fechamento: a função da pessoa e a equipe inteira da OP no dia da aprovação. */
type ItemAprovado = { id?: string; papel?: string | null; equipe?: { id: string; papel: string }[] } | null;

const itensDe = (a: Pick<FechamentoComissao, 'detalhes'>) => (Array.isArray(a.detalhes) ? (a.detalhes as ItemAprovado[]) : []);
const naFuncao = (pessoa: string | null | undefined, papel: string | null | undefined) => (pessoa || '') + '|' + (papel || '');

/**
 * Por técnico, o que ele tem no cálculo de `periodo` e que já foi aprovado em outra comissão. `dados` = TODOS os técnicos do cálculo: é por eles que se sabe quem está na equipe hoje.
 * `doPeriodo` = os fechamentos do mês calculado: quem já foi aprovado nele só recebeu o que está gravado ali, então a OP que entrou depois (a nota mudou de mês) não foi paga duas vezes.
 * Pela comissão de OUTRA pessoa só é avisado quem ocupa hoje a função em que ela recebeu e não estava nela no dia da aprovação: quem sempre dividiu a OP com ela não recebe nada de novo.
 */
export function itensJaPagos(dados: Pick<TecnicoDaComissao, 'tecnicoId' | 'ops' | 'oss'>[], aprovadas: Aprovada[], periodo: Periodo, doPeriodo: Pick<FechamentoComissao, 'tecnico_id' | 'status' | 'detalhes'>[] = []): Record<string, Repetida[]> {
  const hoje = new Map<string, Set<string>>(), pagas = new Map<string, { a: Aprovada; item: NonNullable<ItemAprovado> }[]>();
  dados.forEach(t => [...t.ops, ...t.oss].forEach(i => hoje.set(i.id, (hoje.get(i.id) || new Set<string>()).add(t.tecnicoId).add(naFuncao(t.tecnicoId, i.papel)))));
  aprovadas.forEach(a => itensDe(a).forEach(item => { if (item?.id) pagas.set(item.id, [...(pagas.get(item.id) || []), { a, item }]); }));
  const saida: Record<string, Repetida[]> = {};
  dados.forEach(t => {
    const proprio = doPeriodo.find(f => f.status === 'aprovado' && f.tecnico_id === t.tecnicoId);
    const pagoNoMes = proprio && Array.isArray(proprio.detalhes) ? new Set(itensDe(proprio).map(i => i?.id)) : null;
    const lista = new Map<string, Repetida>();   // uma vez por OP e comissão, mesmo com a pessoa em duas funções
    [...t.ops, ...t.oss].filter(i => !pagoNoMes || pagoNoMes.has(i.id)).forEach(i => (pagas.get(i.id) || []).forEach(({ a, item }) => {
      const equipe = hoje.get(i.id)!, papel = item.papel || i.papel;
      let quem: Repetida['quem'] = 'a própria';
      if (a.tecnico_id === t.tecnicoId) { if (a.mes === periodo.mes && a.ano === periodo.ano) return; }   // a aprovação deste mesmo mês
      else {
        if (equipe.has(item.papel ? naFuncao(a.tecnico_id, papel) : a.tecnico_id || '')) return;   // continua na função em que recebeu: os dois dividem a OP
        if (i.papel !== papel || item.equipe?.some(p => p.id === t.tecnicoId && p.papel === papel)) return;   // não está no lugar dela, ou já estava ali quando ela foi aprovada
        const funcoes = pagoNoMes && itensDe(proprio!).filter(x => x?.id === i.id && x.papel).map(x => x!.papel);
        if (funcoes?.length && !funcoes.includes(papel)) return;   // já aprovada neste mês em outra função (apoio): a de quem ela substituiu não foi paga de novo
        quem = equipe.has(a.tecnico_id || '') ? 'mudou de função' : 'saiu da equipe';
      }
      lista.set(i.id + '|' + a.id, { itemId: i.id, numero: i.numero || '—', de: a.tecnico_nome || 'outra pessoa', mes: Number(a.mes), ano: Number(a.ano), quem });
    }));
    if (lista.size) saida[t.tecnicoId] = [...lista.values()];
  });
  return saida;
}

/** Uma frase por comissão aprovada: "A1234.2611, A1235.2611 já entraram na comissão de Fulano aprovada em Nov/2026 (que saiu da equipe)". */
export function frasesDasRepetidas(lista: Repetida[]): string[] {
  const grupos = new Map<string, Repetida[]>();
  lista.forEach(r => { const k = [r.de, r.ano, r.mes, r.quem].join('|'); grupos.set(k, [...(grupos.get(k) || []), r]); });
  return [...grupos.values()].map(g => {
    const [r] = g, nomes = [...new Set(g.map(x => x.numero))], quais = nomes.length > 6 ? `${nomes.slice(0, 6).join(', ')} e mais ${nomes.length - 6}` : nomes.join(', ');
    return `${quais} ${nomes.length === 1 ? 'já entrou' : 'já entraram'} na comissão de ${r.de} aprovada em ${mesNome(r.mes)}/${r.ano}${r.quem === 'a própria' ? '' : ` (que ${r.quem})`}`;
  });
}

/** Quem foi aprovado neste mês e hoje não tem nenhuma OP nem OS no cálculo: some da lista, e o que era dele pode estar com outra pessoa. */
export const aprovadosSemItem = <T extends { tecnico_id: string | null; status?: string | null }>(dados: Pick<TecnicoDaComissao, 'tecnicoId'>[], fechamentos: T[]): T[] =>
  fechamentos.filter(f => f.status === 'aprovado' && !dados.some(t => t.tecnicoId === f.tecnico_id));
/** A mesma frase na tela do RH, no relatório e no documento. */
export const fraseDosSemItem = (lista: { tecnico_nome?: string | null; total_comissao?: number | null }[], periodo: Periodo, emReais: (v: number | null | undefined) => string) =>
  `aprovado em ${mesNome(periodo.mes)}/${periodo.ano} e hoje sem nenhuma OP ou OS no mês: ${lista.map(f => `${f.tecnico_nome || 'sem nome'} (${emReais(f.total_comissao)})`).join(', ')}. A equipe ou a data da nota mudou depois da aprovação, e o valor aprovado não muda sozinho`;
