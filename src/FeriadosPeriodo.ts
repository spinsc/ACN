// ─────────────────────────────────────────────────────────────────────────────
// Feriados com PERÍODO (02/12/2026, pedido do usuário: férias coletivas, feriados prolongados e trocas
// de feriado durante o ano). Um feriado vale de `data` até `data_fim` (as duas contam); `data_fim` vazia
// é o feriado de um dia só, como sempre foi. Só regras, sem tela e sem banco, para ficarem testáveis.
// Datas são texto AAAA-MM-DD, nunca `new Date("AAAA-MM-DD")` (a conta de dias é feita em UTC).
// ─────────────────────────────────────────────────────────────────────────────
import { diasEntre, somarDias } from './InicioModelo';

/** Maior período aceito (o banco repete o limite): férias coletivas passam de 20 dias, nada passa de 4 meses. */
export const MAXIMO_DE_DIAS_DO_PERIODO = 120;

export const ABRANGENCIAS: Record<string, string> = {
  nacional: 'Nacional',
  estadual: 'Estadual',
  municipal: 'Municipal',
  ponte: 'Ponte (folga da empresa)',
  ferias: 'Férias coletivas',
};

export type FeriadoLinha = { id?: string; data: string; data_fim?: string | null; nome?: string; abrangencia?: string };

const ehData = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && somarDias(s, 0) === s;
const dia = (s: unknown) => String(s ?? '').slice(0, 10);

/** Último dia do feriado: a data final, ou o próprio dia quando é de um dia só (ou a final não faz sentido). */
export function fimDoFeriado(f: FeriadoLinha): string {
  const ini = dia(f.data), fim = dia(f.data_fim);
  return ehData(fim) && fim > ini ? fim : ini;
}

/** Quantos dias corridos o feriado cobre (um dia só = 1). */
export const diasDoFeriado = (f: FeriadoLinha): number => diasEntre(dia(f.data), fimDoFeriado(f)) + 1;

/** Todos os dias que o feriado cobre, em ordem, de AAAA-MM-DD. */
export function diasQueOFeriadoCobre(f: FeriadoLinha): string[] {
  const ini = dia(f.data);
  if (!ehData(ini)) return [];
  const n = Math.min(diasDoFeriado(f), MAXIMO_DE_DIAS_DO_PERIODO);   // trava de segurança: dado ruim nunca vira mil dias
  return Array.from({ length: n }, (_, i) => somarDias(ini, i));
}

/** O conjunto de dias que o relógio das tarefas trata como feriado (é o que `carregarContextoHorario` entrega). */
export function conjuntoDeDias(feriados: FeriadoLinha[]): Set<string> {
  const s = new Set<string>();
  for (const f of feriados) for (const d of diasQueOFeriadoCobre(f)) s.add(d);
  return s;
}

/** O feriado toca esse ano? (um período que vai de dezembro a janeiro aparece nos dois anos) */
export const tocaOAno = (f: FeriadoLinha, ano: string): boolean => dia(f.data).slice(0, 4) <= ano && fimDoFeriado(f).slice(0, 4) >= ano;

/** Anos que a lista toca, para os chips. */
export function anosDosFeriados(feriados: FeriadoLinha[], extras: string[] = []): string[] {
  const s = new Set<string>(extras);
  for (const f of feriados) {
    const a = +dia(f.data).slice(0, 4), b = +fimDoFeriado(f).slice(0, 4);
    if (a > 0) for (let x = a; x <= Math.max(a, b); x++) s.add(String(x));
  }
  return [...s].sort();
}

export type FormFeriado = { data: string; data_fim: string; nome: string; abrangencia: string };

/** O que impede de gravar (texto para a pessoa), ou '' se está bom. `outros` = os demais feriados, sem o que está sendo editado. */
export function erroDoFeriado(f: FormFeriado, outros: FeriadoLinha[]): string {
  if (!f.data) return 'Informe a data do feriado (a data inicial, se for um período).';
  if (!ehData(f.data)) return 'A data inicial não é uma data válida.';
  if (f.data_fim && !ehData(f.data_fim)) return 'A data final não é uma data válida.';
  if (f.data_fim && f.data_fim < f.data) return 'A data final não pode ser antes da data inicial.';
  if (f.data_fim && diasEntre(f.data, f.data_fim) + 1 > MAXIMO_DE_DIAS_DO_PERIODO) return `O período pode ter no máximo ${MAXIMO_DE_DIAS_DO_PERIODO} dias.`;
  if (!f.nome.trim()) return 'Informe o nome do feriado.';
  if (!ABRANGENCIAS[f.abrangencia]) return 'Escolha o tipo do feriado.';
  // Só a mesma data INICIAL é barrada (o banco também: dois feriados não começam no mesmo dia). Períodos que se cruzam são permitidos de propósito:
  // as férias coletivas de 21/12 a 02/01 passam pelo Natal e pelo Ano Novo já cadastrados, e o relógio das tarefas une os dias.
  const igual = outros.find(o => dia(o.data) === f.data);
  if (igual) return `Já existe um feriado começando nesse dia: ${igual.nome || 'sem nome'} (${textoDoPeriodo(igual)}). Para mudar os dias dele, use Editar.`;
  return '';
}

const br = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** "21/12/2026" ou "21/12/2026 a 02/01/2027 (13 dias)". */
export function textoDoPeriodo(f: FeriadoLinha): string {
  const ini = dia(f.data), fim = fimDoFeriado(f);
  return fim === ini ? br(ini) : `${br(ini)} a ${br(fim)} (${diasDoFeriado(f)} dias)`;
}

/** O que vai para o banco: `data_fim` só quando é mesmo um período (final depois da inicial). */
export function feriadoParaGravar(f: FormFeriado) {
  return { data: f.data, data_fim: f.data_fim && f.data_fim > f.data ? f.data_fim : null, nome: f.nome.trim(), abrangencia: f.abrangencia };
}

/** Os outros feriados que caem dentro dos dias do período (só para a tela avisar; não impede). */
export function feriadosDentroDoPeriodo(f: FormFeriado, outros: FeriadoLinha[]): FeriadoLinha[] {
  const fim = f.data_fim && f.data_fim > f.data ? f.data_fim : f.data;
  return outros.filter(o => dia(o.data) <= fim && fimDoFeriado(o) >= f.data);
}
