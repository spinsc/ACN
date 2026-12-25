// ─────────────────────────────────────────────────────────────────────────────
// VISUAL NOVO (modelo Q) — as regras puras das peças. Plano: PLANO_VISUAL_NOVO.md. As peças estão em VisualNovo.tsx, VisualNovoLista.tsx,
// VisualNovoQuadro.tsx e VisualNovoJanela.tsx; o visual, em visual-novo.css. Teste: src/__tests__/regras/visual_novo.test.ts
// ─────────────────────────────────────────────────────────────────────────────

/** O tom de uma situação. Vermelho (`ruim`) só para alerta (R14). `neutro` não leva desenho; `prazo` é o cinza com o certo (dentro do prazo). */
export type TomVn = 'ruim' | 'atencao' | 'bom' | 'prazo' | 'neutro' | 'info';

/** O tom do prazo pelos dias que faltam: passou é alerta, hoje é atenção, o resto está no prazo; sem data não afirma nada. */
export function tomDoPrazo(dias: number | null | undefined): TomVn {
  if (dias == null || Number.isNaN(dias)) return 'neutro';
  return dias < 0 ? 'ruim' : dias === 0 ? 'atencao' : 'prazo';
}

/** O texto do selo de prazo: "Atrasada 3 dias", "Vence hoje", "Em 4 dias". `genero`: "Atrasado" para pedido, "Atrasada" para OP. */
export function textoDoPrazo(dias: number | null | undefined, genero: 'a' | 'o' = 'a'): string {
  if (dias == null || Number.isNaN(dias)) return 'Sem prazo';
  if (dias === 0) return 'Vence hoje';
  const n = Math.abs(dias);
  const texto = `${n} ${n === 1 ? 'dia' : 'dias'}`;
  return dias < 0 ? `Atrasad${genero} ${texto}` : `Em ${texto}`;
}

/** Para onde vai o foco na lista com o teclado (a escolha é no Enter): índice novo, ou `null` se a tecla não é da lista. */
export function proximoFoco(tecla: string, atual: number, total: number): number | null {
  if (!total) return null;
  if (tecla === 'ArrowDown') return Math.min(total - 1, atual + 1);
  if (tecla === 'ArrowUp') return Math.max(0, atual - 1);
  if (tecla === 'Home') return 0;
  if (tecla === 'End') return total - 1;
  return null;
}

export type GrupoVn = { id: string; rotulo: string; tom?: TomVn; /** começa recolhido (o cabeçalho continua mostrando quantos tem) */ fechado?: boolean };

/** Separa os itens pelos grupos, na ordem dos grupos. Grupo vazio não aparece; item de grupo desconhecido vai para o fim, nunca some. */
export function agruparItens<T>(itens: T[], grupos: GrupoVn[], grupoDe: (item: T) => string): { grupo: GrupoVn; itens: T[] }[] {
  const porId = new Map<string, T[]>();
  for (const item of itens) {
    const id = grupoDe(item);
    const lista = porId.get(id);
    if (lista) lista.push(item); else porId.set(id, [item]);
  }
  const conhecidos = grupos.filter(g => porId.has(g.id)).map(grupo => ({ grupo, itens: porId.get(grupo.id)! }));
  const soltos = itens.filter(item => !grupos.some(g => g.id === grupoDe(item)));
  return soltos.length ? [...conhecidos, { grupo: { id: '_outros', rotulo: 'Outros' }, itens: soltos }] : conhecidos;
}

/**
 * Que registro o detalhe mostra (R15): a releitura da lista nunca troca nem limpa o detalhe aberto.
 *  - o item escolhido continua na lista: mostra o de agora, a não ser que haja algo digitado e não salvo (aí fica o que a pessoa abriu);
 *  - saiu da lista (mudou de etapa, filtro ou leitura que falhou): fica o último que se viu;
 *  - nunca esteve na lista: `null`.
 */
export function itemDoDetalhe<T>(o: { escolhido: string | null; itens: T[]; chave: (item: T) => string; guardado: { id: string; item: T } | null; sujo: boolean }): { item: T | null; naLista: boolean } {
  if (o.escolhido === null) return { item: null, naLista: false };
  const agora = o.itens.find(i => o.chave(i) === o.escolhido);
  const guardado = o.guardado?.id === o.escolhido ? o.guardado.item : null;
  if (agora === undefined) return { item: guardado, naLista: false };
  return { item: o.sujo && guardado !== null ? guardado : agora, naLista: true };
}
