// Checklist de separação NEUTRO (Onda 4 do Almoxarifado, item 4.4, 15/12/2026). Regras puras, testadas em teste_separacao_neutra_regras.mjs.
// O problema: o checklist nasce com todo item em zero ("ainda não separei"), e a tela o pintava como erro: a linha âmbar, o quadro com borda âmbar e a observação "Obrigatório: por que mudou?" com borda
// vermelha, tudo ANTES de qualquer ação. Quem separa via vermelho no que ainda nem começou, e o vermelho deixou de dizer alguma coisa.
// A regra agora: item em zero é "ainda não separado" (neutro). Âmbar e observação obrigatória só quando a separação é PARCIAL ou A MAIS do que a BOM pede. A guarda do Kit 100% não muda
// (`validarConferencia`, OpItens.tsx): ao confirmar, toda diferença, inclusive o item em zero, ainda pede o motivo; a tela só acende o vermelho nos que faltam DEPOIS dessa tentativa.

export type EstadoDaSeparacao = 'nao_separado' | 'completo' | 'parcial' | 'a_mais';
type Linha = { planejado?: unknown; separado?: unknown; obs?: unknown };

// a mesma leitura de número do checklist (OpItens.tsx): "1.000,5" é mil e meio, "12,5" é doze e meio
const num = (v: unknown): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let t = String(v ?? '').trim();
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
};

/** Em que pé está a linha: igual à BOM, em zero (ainda não separou), menos que a BOM (parcial) ou mais que a BOM (a mais). */
export function estadoDaSeparacao(l: Linha): EstadoDaSeparacao {
  const p = num(l?.planejado), s = num(l?.separado);
  if (s === p) return 'completo';
  if (s === 0) return 'nao_separado';
  return s < p ? 'parcial' : 'a_mais';
}

/** Só a separação parcial ou a mais é diferença "de verdade", que pinta a linha e pede explicação logo. */
export const pedeExplicacaoJa = (estado: EstadoDaSeparacao): boolean => estado === 'parcial' || estado === 'a_mais';

/** A observação fica vermelha quando a linha difere da BOM e está sem texto: sempre na parcial e na a mais; no item em zero só depois de tentar confirmar o kit. */
export function observacaoEmFalta(l: Linha, { tentouConfirmar = false }: { tentouConfirmar?: boolean } = {}): boolean {
  const e = estadoDaSeparacao(l);
  if (e === 'completo') return false;
  if (String(l?.obs ?? '').trim()) return false;
  return pedeExplicacaoJa(e) || tentouConfirmar;
}

/** O texto de fundo da observação: neutro (vazio) enquanto o item está em zero e ninguém tentou confirmar. */
export function dicaDaObservacao(l: Linha, { tentouConfirmar = false }: { tentouConfirmar?: boolean } = {}): string {
  const e = estadoDaSeparacao(l);
  if (pedeExplicacaoJa(e)) return 'Obrigatório: por que mudou?';
  if (e === 'nao_separado' && tentouConfirmar) return 'Obrigatório: por que não foi separado?';
  return '';
}

/** O quadro todo: quantas linhas estão prontas (separado igual ou maior que a BOM, como sempre foi) e como se pinta: âmbar havendo parcial ou a mais (mesmo que todos contem como prontos), verde se tudo separado sem diferença, neutro no resto. */
export function resumoDaSeparacao(linhas: readonly Linha[]): { prontas: number; total: number; parciais: number; aMais: number; naoSeparados: number; tudo: boolean; titulo: 'ok' | 'atencao' | 'neutro'; quadro: 'tom-ok' | 'pendente' | '' } {
  const lista = linhas || [];
  const prontas = lista.filter((l) => num(l.separado) >= num(l.planejado) && num(l.planejado) > 0).length;
  const estados = lista.map(estadoDaSeparacao);
  const parciais = estados.filter((e) => e === 'parcial').length;
  const aMais = estados.filter((e) => e === 'a_mais').length;
  const naoSeparados = estados.filter((e) => e === 'nao_separado').length;
  const tudo = prontas === lista.length;
  const comDiferenca = parciais + aMais > 0;
  return { prontas, total: lista.length, parciais, aMais, naoSeparados, tudo, titulo: comDiferenca ? 'atencao' : tudo ? 'ok' : 'neutro', quadro: comDiferenca ? 'pendente' : tudo ? 'tom-ok' : '' };
}
