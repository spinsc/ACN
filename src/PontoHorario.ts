// ─────────────────────────────────────────────────────────────────────────────
// HORÁRIO DE TRABALHO POR PESSOA (30/11/2026, pedido do RH levado pelo usuário): quem entra e sai fora do expediente de todos (a estagiária da tarde, por exemplo)
// tem o seu horário cadastrado na ficha do RH (`rh_funcionarios.jornada_entrada` e `jornada_saida`). Sem horário cadastrado vale o padrão do sistema, 08:00 às 17:48
// (o mesmo expediente da demanda avulsa e do custo da mão de obra).
//
// Para que serve: o Relógio Ponto de hoje diz "Ainda não bateu" a quem já passou da hora de entrada dele — e só "Entra às HH:MM" a quem ainda não chegou na hora.
// Sem isso a estagiária da tarde aparecia, de manhã, como se tivesse faltado. O horário NÃO muda a conta da Secullum (atraso, falta e hora extra dos dias fechados são
// da Secullum): é só o relógio de quem ainda não chegou na hora.
// Funções puras (testáveis em Node), mais o gancho do "minuto de agora".
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { intervaloVisivel } from './IntervaloVisivel';
import type { Livre } from './LivreTipos';

export const HORARIO_PADRAO = { entrada: '08:00', saida: '17:48' } as const;

export type Horario = { entrada: string; saida: string; proprio: boolean };

/** "13:00:00" (como o banco devolve o campo de hora) ou "13:00" → "13:00". Qualquer outra coisa → "". */
export function horaCurta(t: unknown): string {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(t ?? '').trim());
  if (!m) return '';
  const h = Number(m[1]), mi = Number(m[2]);
  if (h > 23 || mi > 59) return '';
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/** Minutos desde a meia-noite de um "HH:MM"; -1 se o texto não é hora. */
export function minutosDoRelogio(t: unknown): number {
  const c = horaCurta(t);
  return c ? Number(c.slice(0, 2)) * 60 + Number(c.slice(3, 5)) : -1;
}

/** O minuto de agora (no relógio de quem usa o sistema, que é o de Brasília). */
export const agoraEmMinutos = (d: Date = new Date()): number => d.getHours() * 60 + d.getMinutes();

/**
 * O horário que vale para a pessoa: o cadastrado na ficha, se estiver inteiro (as duas horas, saída depois da entrada), senão o padrão.
 * Cadastro pela metade ou invertido nunca vira horário próprio: é tratado como "sem horário cadastrado".
 */
export function horarioDaPessoa(p: Livre | null | undefined): Horario {
  const e = horaCurta(p?.jornada_entrada), s = horaCurta(p?.jornada_saida);
  if (e && s && minutosDoRelogio(s) > minutosDoRelogio(e)) return { entrada: e, saida: s, proprio: true };
  return { entrada: HORARIO_PADRAO.entrada, saida: HORARIO_PADRAO.saida, proprio: false };
}

/** Diz o que está errado no horário digitado na ficha ("" quando está certo ou vazio): as duas horas juntas e a saída depois da entrada. */
export function erroDoHorario(entrada: unknown, saida: unknown): string {
  const e = String(entrada ?? '').trim(), s = String(saida ?? '').trim();
  if (!e && !s) return '';
  if (!e || !s) return 'Informe a entrada e a saída juntas (ou deixe as duas vazias para valer o horário padrão).';
  if (!horaCurta(e) || !horaCurta(s)) return 'O horário de entrada e de saída precisa ser uma hora válida (por exemplo 13:00).';
  if (minutosDoRelogio(s) <= minutosDoRelogio(e)) return 'A saída precisa ser depois da entrada.';
  return '';
}

/** Para gravar: as duas horas em "HH:MM" ou as duas nulas. */
export function horarioParaGravar(entrada: unknown, saida: unknown): { jornada_entrada: string | null; jornada_saida: string | null } {
  return erroDoHorario(entrada, saida) || !horaCurta(entrada)
    ? { jornada_entrada: null, jornada_saida: null }
    : { jornada_entrada: horaCurta(entrada), jornada_saida: horaCurta(saida) };
}

/** "08:00 às 17:48", com "(próprio)" quando é o cadastrado na ficha. */
export const textoDoHorario = (h: Horario): string => `${h.entrada} às ${h.saida}${h.proprio ? ' (próprio)' : ''}`;

/** O minuto de agora, renovado a cada minuto (só mexe na tela, não consulta o banco). */
export function useMinutoAgora(): number {
  const [m, setM] = useState(agoraEmMinutos());
  useEffect(() => {
    const t = intervaloVisivel(() => setM(agoraEmMinutos()), 60000);
    return () => clearInterval(t);
  }, []);
  return m;
}
