// A ordem em que as perguntas sobre o carro aparecem (07/12/2026, com as perguntas da lateral dos sinalizadores): a pergunta que só abre depois de uma resposta
// fica logo ABAIXO da que a abriu, e não no fim da lista. Puro, sem imports: testável com `node` (ferramentas/teste_enderecos/teste_perguntas_em_arvore.mjs).

type Pergunta = { id: string; opcao_pai_id?: string | null; opcoes?: { id: string }[] };

/** Mesmas perguntas, cada uma seguida das filhas (na ordem das respostas da mãe; empate, a ordem em que vieram). Filha sem mãe na lista fica onde estava. */
export function perguntasEmOrdemDeArvore<T extends Pergunta>(perguntas: T[]): T[] {
  const lista = perguntas || [];
  const donaDaOpcao = new Map<string, { id: string; posicao: number }>();
  lista.forEach(p => (p.opcoes || []).forEach((o, posicao) => donaDaOpcao.set(String(o.id), { id: String(p.id), posicao })));
  const filhas = new Map<string, { p: T; posicao: number }[]>();
  const raizes: T[] = [];
  for (const p of lista) {
    const mae = p.opcao_pai_id ? donaDaOpcao.get(String(p.opcao_pai_id)) : undefined;
    if (!mae) { raizes.push(p); continue; }
    if (!filhas.has(mae.id)) filhas.set(mae.id, []);
    filhas.get(mae.id)!.push({ p, posicao: mae.posicao });
  }
  const saida: T[] = [];
  const vistas = new Set<string>();
  const visitar = (p: T) => {
    if (vistas.has(String(p.id))) return;
    vistas.add(String(p.id));
    saida.push(p);
    [...(filhas.get(String(p.id)) || [])].sort((a, b) => a.posicao - b.posicao).forEach(f => visitar(f.p));
  };
  raizes.forEach(visitar);
  lista.forEach(visitar);   // ciclo no cadastro não some com pergunta nenhuma
  return saida;
}
