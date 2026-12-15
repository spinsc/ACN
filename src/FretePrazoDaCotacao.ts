// O prazo da cotação vira a data prevista do frete e o rastreio entra na hora de escolher a transportadora (Onda 4 do Almoxarifado, item 4.5, 15/12/2026). Regras puras, sem tela e sem banco;
// testadas em teste_frete_prazo_e_aviso_regras.mjs.
//
// Por quê: o frete nascia com a data prevista da OP (o dia em que o CLIENTE espera a entrega), e ela seguia valendo depois de a transportadora ser escolhida: o selo "Prazo vencido", o "entregue no prazo"
// e o aviso de "frete sem entrega" mediam o cliente, não a transportadora. A cotação vencedora já diz em quanto tempo a transportadora entrega (campo "Prazo de entrega"), mas em texto livre: em 15/12/2026,
// das 43 cotações, 17 textos diferentes ("2 DIAS ÚTEIS", "1", "3 A 5 DIAS ÚTEIS", "1/2", "0"). Aqui o texto é lido SÓ quando dá para ter certeza; o que não dá para ler NÃO vira data (a tela diz e a
// data da OP continua valendo). 18 dos 18 fretes em trânsito estavam sem código de rastreio: a hora de pedir é quando a transportadora é escolhida e a carga sai.
import { diaDaSemana, feriadosDoAno, somarDias } from './InicioModelo';

export type PrazoLido = { dias: number; uteis: boolean };
export type PrevisaoDoPrazo = { data: string; dias: number; uteis: boolean; frase: string };
export type ResultadoDaPrevisao = { ok: true; previsao: PrevisaoDoPrazo } | { ok: false; motivo: string };

/** Prazo maior que isto não é prazo de transportadora: é um número que não é de dias (um código, um valor). */
export const MAXIMO_DE_DIAS_DO_PRAZO = 90;

const semAcento = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const br = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const RE_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;
const diaValido = (iso: string): boolean => {
  const m = RE_DIA.exec(iso);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

/** O que o texto do prazo diz, em dias. Lê "2 DIAS ÚTEIS", "5 dias corridos", "3 A 5 DIAS" (vale o MAIOR: a transportadora promete até lá), "48 horas" (2 dias), "2 semanas" e o número sozinho ("1", "9": dias úteis,
 *  o que a imensa maioria das cotações diz). NÃO lê o que pode ser outra coisa e devolve `null`: vazio, "0", sem número, uma data ("15/12", "05/12/2026") e número acima de 90. A faixa "1/2" só vale
 *  quando o primeiro é menor que o segundo e o segundo até 10 ("5/12" é uma data, não 5 a 12 dias). */
export function lerPrazoDaCotacao(texto: unknown): PrazoLido | null {
  const t = semAcento(String(texto ?? ''));
  if (!t) return null;
  if (/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(t)) return null;
  const numeros = (t.match(/\d+/g) || []).map(Number);
  if (!numeros.length) return null;
  if (/^\d{1,2}\/\d{1,2}$/.test(t)) { const [a, b] = numeros; if (!(a < b && b <= 10)) return null; }
  const maior = Math.max(...numeros);
  const horas = /\d\s*(h|hs|hr|hrs|hora|horas)\b/.test(t);
  const semanas = /semana/.test(t);
  const dias = horas ? Math.ceil(maior / 24) : semanas ? maior * 7 : maior;
  if (!(dias >= 1 && dias <= MAXIMO_DE_DIAS_DO_PRAZO)) return null;
  return { dias, uteis: semanas ? false : !/corrid/.test(t) };
}

/** `n` dias úteis depois de `dia` (o próprio `dia` não conta): não conta sábado, domingo nem feriado nacional (a mesma conta do prazo das atas). Vazio se a data ou o número não valem. */
const feriadosPorAno = new Map<number, Set<string>>();
function ehFeriadoNacional(dia: string): boolean {
  const ano = +dia.slice(0, 4);
  let s = feriadosPorAno.get(ano);
  if (!s) { s = new Set(feriadosDoAno(ano).filter(f => f.tipo === 'feriado').map(f => f.data)); feriadosPorAno.set(ano, s); }
  return s.has(dia);
}
export function somarDiasUteis(dia: string, n: number): string {
  if (!diaValido(dia) || !Number.isInteger(n) || n < 0 || n > 3650) return '';
  let atual = dia, falta = n;
  while (falta > 0) {
    atual = somarDias(atual, 1);
    const semana = diaDaSemana(atual);
    if (semana !== 0 && semana !== 6 && !ehFeriadoNacional(atual)) falta--;
  }
  return atual;
}

/** A data prevista de entrega que a cotação vencedora dá, contando do dia em que a carga sai (`aPartirDe`, AAAA-MM-DD): o dia da saída NÃO conta. `ok: false` diz por quê não deu para ler (a tela mostra e a
 *  data da OP continua valendo). */
export function previsaoPelaCotacao(prazo: unknown, aPartirDe: string): ResultadoDaPrevisao {
  const texto = String(prazo ?? '').trim();
  if (!texto) return { ok: false, motivo: 'A cotação vencedora não tem prazo de entrega.' };
  if (!diaValido(aPartirDe)) return { ok: false, motivo: 'Não consegui saber o dia da saída para contar o prazo.' };
  const lido = lerPrazoDaCotacao(texto);
  if (!lido) return { ok: false, motivo: `Não consegui ler o prazo "${texto}" como um número de dias.` };
  const data = lido.uteis ? somarDiasUteis(aPartirDe, lido.dias) : somarDias(aPartirDe, lido.dias);
  if (!data) return { ok: false, motivo: 'Não consegui calcular a data prevista a partir do prazo.' };
  const unidade = lido.uteis ? (lido.dias === 1 ? 'dia útil' : 'dias úteis') : (lido.dias === 1 ? 'dia corrido' : 'dias corridos');
  return { ok: true, previsao: { data, dias: lido.dias, uteis: lido.uteis, frase: `${br(data)} (${lido.dias} ${unidade} a partir de ${br(aPartirDe)})` } };
}

// ── rastreio na hora da saída ──
/** O que se grava do rastreio quando a transportadora é escolhida: só o que a pessoa preencheu (campo vazio NUNCA apaga o que o frete já tem). O link precisa ser um endereço de internet. */
export function rastreioParaGravar(codigo: unknown, link: unknown): { erro: string; patch: { codigo_rastreio?: string; url_rastreio?: string } } {
  const c = String(codigo ?? '').trim();
  const l = String(link ?? '').trim();
  if (l && !/^https?:\/\/\S+$/i.test(l)) return { erro: 'O link de rastreio precisa começar com http:// ou https:// e não pode ter espaços.', patch: {} };
  return { erro: '', patch: { ...(c ? { codigo_rastreio: c } : {}), ...(l ? { url_rastreio: l } : {}) } };
}
