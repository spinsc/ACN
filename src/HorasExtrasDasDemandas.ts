// Hora extra das demandas, por pessoa (24/12/2026, encerramento do plano de UX): o total que faltava. Desde 16/10/2026 quem trabalha numa demanda fora do expediente (antes das 8:00, depois das
// 17:48, fim de semana; até as 22:00) tem o trecho marcado como hora extra NA DEMANDA, mas nenhuma tela somava.
// A conta do tempo é a de sempre (HorarioDemanda.ts); aqui só se junta por pessoa e por período. Regra pura, sem banco; a leitura está em HorasExtrasDasDemandasDados.ts.
// NÃO é a hora extra pedida e aprovada (tabela `horas_extras`) nem o ponto: é só a marcação do tempo (decisão do usuário em 16/10/2026). Os três números não se somam.
import { tempoDoTrecho, trechosDe, type ItemComRelogio, type Trecho } from './HorarioDemanda';

/** Uma demanda, etapa ou item de desenvolvimento com relógio, como sai do banco. `responsavel` vale quando o trecho não diz quem o abriu (os primeiros não diziam). */
export type TrabalhoComRelogio = ItemComRelogio & { id: string; titulo: string; onde: string; responsavel: string | null };
export type ParteDaHoraExtra = { chave: string; titulo: string; onde: string; ms: number; dias: string[] };
export type HoraExtraDaPessoa = { nome: string; ms: number; partes: ParteDaHoraExtra[] };

export const SEM_NOME = '(não diz quem trabalhou)';

const dois = (n: number) => String(n).padStart(2, '0');
/** O dia (AAAA-MM-DD) em que o trecho começou, no relógio de quem olha a tela: a mesma referência do HorarioDemanda. */
export const diaDoTrecho = (t: Trecho): string => { const d = new Date(t.de); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };

/** A hora extra de cada pessoa no período (os dois dias valem), da que tem mais para a que tem menos. O trecho conta no dia em que começou; trecho ainda aberto conta até `agora`. */
/** `nomeAtual` troca o nome escrito no trecho pelo de hoje: o trecho não acompanha o renome da pessoa, e sem isto ela sairia em duas linhas, com o total partido. */
export function horaExtraPorPessoa(trabalhos: TrabalhoComRelogio[], de: string, ate: string, agora: Date, nomeAtual: ReadonlyMap<string, string> = new Map()): HoraExtraDaPessoa[] {
  const pessoas = new Map<string, HoraExtraDaPessoa>();
  for (const w of trabalhos) {
    for (const t of trechosDe(w)) {
      const dia = diaDoTrecho(t);
      if (dia < de || dia > ate) continue;
      const ms = tempoDoTrecho(t, agora).extrasMs;
      if (ms <= 0) continue;
      const escrito = String(t.por || w.responsavel || '').trim();
      const nome = nomeAtual.get(escrito) || escrito || SEM_NOME;
      const p = pessoas.get(nome) || { nome, ms: 0, partes: [] };
      const chave = `${w.onde}|${w.id}`;
      let parte = p.partes.find(x => x.chave === chave);
      if (!parte) { parte = { chave, titulo: w.titulo, onde: w.onde, ms: 0, dias: [] }; p.partes.push(parte); }
      parte.ms += ms; p.ms += ms;
      if (!parte.dias.includes(dia)) parte.dias.push(dia);
      pessoas.set(nome, p);
    }
  }
  const lista = [...pessoas.values()];
  lista.forEach(p => { p.partes.sort((a, b) => b.ms - a.ms || a.titulo.localeCompare(b.titulo, 'pt-BR')); p.partes.forEach(x => x.dias.sort()); });
  return lista.sort((a, b) => b.ms - a.ms || a.nome.localeCompare(b.nome, 'pt-BR'));
}
