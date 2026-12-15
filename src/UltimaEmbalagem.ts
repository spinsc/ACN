// "Repetir a embalagem da unidade anterior" (Onda 4 do Almoxarifado, item 4.3, 15/12/2026). Regras puras, testadas em teste_ultima_embalagem_regras.mjs.
// Num lote de ~10 unidades iguais cada unidade é uma OP /NN com a sua embalagem, e quem embala digita peso e as três medidas de cada caixa dez vezes. Aqui guarda-se o que a última unidade
// da MESMA venda embalou (só os volumes: peso e medidas; nada de série, observação ou foto, que são de cada unidade), e a janela da próxima unidade oferece repetir.
// A memória é da sessão do navegador (some ao fechar a aba): é um atalho de quem está embalando o lote agora, não um dado da OP.
import { caixaVazia, validarCaixas, totaisDasCaixas, type Caixa } from './VolumesDaEmbalagem';

export type EmbalagemGuardada = { venda: string; opl: string; caixas: Caixa[]; guardadaEm: string };

const CHAVE = 'acn_almox_ultima_embalagem';
/** Passado esse tempo a embalagem guardada já não é "a anterior" do lote que se está embalando: some sozinha. */
export const VALIDADE_EM_HORAS = 12;

/** A venda de uma unidade de lote: o número da OP sem a parte "/NN" ("A1801.2610/03" e "A1801.2610/04" são a mesma venda). */
export const vendaDaOp = (opl: unknown): string => String(opl ?? '').trim().split('/')[0].trim().toUpperCase();

const soVolumesCompletos = (caixas: readonly Caixa[] | null | undefined): Caixa[] => (caixas || []).map((c) => ({ peso: String(c?.peso ?? '').trim(), altura: String(c?.altura ?? '').trim(), largura: String(c?.largura ?? '').trim(), comprimento: String(c?.comprimento ?? '').trim() }));

/** O que se guarda depois de embalar: só se a OP tem um número e todos os volumes estão completos (nunca se guarda embalagem com campo vazio). Devolve `null` quando não vale guardar. */
export function paraGuardar(opl: unknown, caixas: readonly Caixa[] | null | undefined, agora: Date = new Date()): EmbalagemGuardada | null {
  const venda = vendaDaOp(opl);
  const volumes = soVolumesCompletos(caixas);
  if (!venda || !volumes.length || validarCaixas(volumes)) return null;
  return { venda, opl: String(opl).trim(), caixas: volumes, guardadaEm: agora.toISOString() };
}

/** A embalagem guardada serve para esta OP? Mesma venda, OP DIFERENTE (a mesma OP não se repete) e ainda dentro da validade. */
export function serveParaARepeticao(guardada: EmbalagemGuardada | null | undefined, opl: unknown, agora: Date = new Date()): boolean {
  if (!guardada || !vendaDaOp(opl) || guardada.venda !== vendaDaOp(opl)) return false;
  if (String(guardada.opl).trim().toUpperCase() === String(opl ?? '').trim().toUpperCase()) return false;
  const t = Date.parse(guardada.guardadaEm);
  if (Number.isNaN(t)) return false;
  return agora.getTime() - t >= 0 && agora.getTime() - t < VALIDADE_EM_HORAS * 3600000;
}

/** Os volumes que a janela mostra se a pessoa aceitar repetir: cópias (mexer numa não mexe na guardada). */
export const caixasParaRepetir = (guardada: EmbalagemGuardada): Caixa[] => guardada.caixas.map((c) => ({ ...c }));

/** A janela já tem volume digitado? Então repetir pede confirmação (não se sobrescreve o que a pessoa começou). */
export const embalagemJaMexida = (caixas: readonly Caixa[] | null | undefined): boolean => {
  const vazia = caixaVazia();
  return (caixas || []).length > 1 || (caixas || []).some((c) => (Object.keys(vazia) as (keyof Caixa)[]).some((k) => String(c?.[k] ?? '').trim() !== ''));
};

/** A frase do botão: "Repetir a embalagem da OP X (2 volumes, 12,5 kg no total)". */
export function textoDoBotao(g: EmbalagemGuardada): string {
  const t = totaisDasCaixas(g.caixas);
  const v = Number(t.volumes);
  return `Repetir a embalagem da OP ${g.opl} (${v} volume${v > 1 ? 's' : ''}${t.peso_total ? `, ${t.peso_total.replace('.', ',')} kg no total` : ''})`;
}

// ── a memória da sessão (a única parte que toca o navegador; recebe o armazenamento para os testes) ──
export type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const doNavegador = (): Armazem | null => { try { return typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch { return null; } };

export function lerGuardada(armazem: Armazem | null = doNavegador()): EmbalagemGuardada | null {
  try {
    const bruto = armazem?.getItem(CHAVE);
    if (!bruto) return null;
    const o = JSON.parse(bruto) as Partial<EmbalagemGuardada>;
    if (!o || typeof o.venda !== 'string' || typeof o.opl !== 'string' || !Array.isArray(o.caixas) || typeof o.guardadaEm !== 'string') return null;
    return { venda: o.venda, opl: o.opl, caixas: soVolumesCompletos(o.caixas), guardadaEm: o.guardadaEm };
  } catch { return null; }
}

/** Guarda (se valer) a embalagem recém-confirmada. Nunca lança erro: a memória é um conforto, não pode atrapalhar a embalagem. */
export function guardarDepoisDeEmbalar(opl: unknown, caixas: readonly Caixa[] | null | undefined, armazem: Armazem | null = doNavegador(), agora: Date = new Date()): boolean {
  const g = paraGuardar(opl, caixas, agora);
  if (!g) return false;
  try { armazem?.setItem(CHAVE, JSON.stringify(g)); return !!armazem; } catch { return false; }
}
