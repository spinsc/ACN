// Leitura dos feriados para o relógio de horas úteis (item 6.1 do PLANO_PCP.md, 15/12/2026).
// utils/horasUteis.ts não lê o banco (continua puro); quem lê é este arquivo, UMA vez por sessão (e de novo a cada 30 minutos, para pegar um feriado cadastrado depois),
// e entrega os dias a ele. Os dias são os da tabela `feriados` (um período vira todos os seus dias: conjuntoDeDias, FeriadosPeriodo.ts).
// Leitura recusada NUNCA apaga o que já se sabia: o relógio segue com a última lista boa (ou, na primeira vez, sem feriado, como era antes) e a leitura se repete a cada minuto
// até dar certo; o erro vai para o console, porque o relógio é uma medida de apoio e não há onde pôr uma faixa sem poluir todas as telas.
import { useEffect } from 'react';
import { bancoPonto as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { conjuntoDeDias } from './FeriadosPeriodo';
import { intervaloVisivel } from './IntervaloVisivel';
import { definirFeriadosDoRelogio } from './utils/horasUteis';

export type LeituraDosFeriados = { ok: boolean; erro: string };

/** Lê a tabela e entrega os dias ao relógio. Só troca a lista quando a leitura deu certo. */
export async function carregarFeriadosDoRelogio(): Promise<LeituraDosFeriados> {
  const { data, error } = await supabase.from('feriados').select('data, data_fim');
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  definirFeriadosDoRelogio(conjuntoDeDias(data || []));
  return { ok: true, erro: '' };
}

const UM_MINUTO = 60 * 1000;
const MEIA_HORA = 30 * UM_MINUTO;

/** Liga a leitura dos feriados enquanto `ativo` (a pessoa entrou). Uma leitura por minuto no máximo: a regra de consulta periódica do projeto. */
export function useFeriadosDoRelogio(ativo: boolean): void {
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    let leituraBoaEm = 0;     // 0 = ainda não deu certo
    let lendo = false;
    const ler = async () => {
      if (lendo) return;
      lendo = true;
      const r = await carregarFeriadosDoRelogio();
      lendo = false;
      if (!vivo) return;
      if (r.ok) leituraBoaEm = Date.now();
      else console.warn('Não foi possível ler os feriados para o relógio de horas úteis: ' + r.erro);
    };
    ler();
    const t = intervaloVisivel(() => { if (leituraBoaEm === 0 || Date.now() - leituraBoaEm >= MEIA_HORA) ler(); }, UM_MINUTO);
    return () => { vivo = false; clearInterval(t); };
  }, [ativo]);
}
