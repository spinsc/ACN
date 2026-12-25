// Quais grupos do menu vêm recolhidos quando a pessoa o abre.
// Regra definida com o usuário em 02/10/2026 (Etapa 14b): ao abrir, só um grupo fica aberto, o da tela atual, porque a lista inteira
// (31 itens para o Admin) não cabia em tela baixa. No visual novo (24/12/2026) o grupo também pode ser o escolhido no trilho, e o do
// início passou a ter título, então recolhe como os outros. Dentro do menu a pessoa abre e fecha cada grupo normalmente.
type Grupo = { section: string; items: { id: string }[] };

export const grupoDaTela = (grupos: Grupo[], tela: string): string | undefined => grupos.find(g => g.items.some(i => i.id === tela))?.section;

export const recolherOutros = (grupos: Grupo[], aberto: string): Set<string> => new Set(grupos.map(g => g.section).filter(s => s !== aberto));
