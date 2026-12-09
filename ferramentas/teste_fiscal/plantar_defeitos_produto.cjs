// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras do de-para do produto (E4) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_produto.cjs).
// Cada defeito diz o nome, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/FiscalProduto.ts';
const defeitos = [
  // ── o que descarta ──
  ['cor diferente não descarta', 'if (semNadaEmComum(a.cores, b.cores)) return', 'if (false) return'],
  ['lado diferente não descarta', "if (semNadaEmComum(a.lados, b.lados)) return 'lado diferente';", ''],
  ['inox não descarta zincado', 'if (semNadaEmComum(a.material, b.material)) return', 'if (false) return'],
  ['arruela lisa e de pressão se confundem', 'if (semNadaEmComum(a.arruela, b.arruela)) return', 'if (false) return'],
  ['medida 8x30 não é comparada', 'if (!((quase(a0, b0) && quase(a1, b1)) || (quase(a0, b1) && quase(a1, b0)))) return', 'if (false) return'],
  ['milímetro solto não é comparado', 'if (vb && !va.some(x => vb.some(y => quase(x, y)))) return', 'if (false) return'],
  ['rosca diferente passa', 'if (a.rosca != null && b.rosca != null && a.rosca !== b.rosca) return', 'if (false) return'],
  ['o tamanho da chave vira medida', "replace(/\\bCHV\\s*\\d+(\\.\\d+)?/g, ' ')", "replace(/\\bNADA\\s*\\d+/g, ' ')"],
  ['"MA 6" não é lido como métrica', "(fixador ? /\\bMA\\s+(\\d{1,2})(?![\\d.X])/.exec(s) : null)", 'null'],
  ['"MM 8" não é lido', "const milimetroDepois = (s: string) => s.replace(/\\bMM\\s+(\\d+(\\.\\d+)?)\\b/g, '$1MM');", 'const milimetroDepois = (s: string) => s;'],
  ['fração de polegada não é guardada', 'if (polegadas.length) porUnidade.POL = polegadas;', ''],
  ['número de lote casa produto', 'const semLote = (tk: string[]) => tk.filter(t => !(t.length >= 10 && /[A-Z]/.test(t) && /\\d/.test(t)));', 'const semLote = (tk: string[]) => tk;'],
  ['cor abreviada não é entendida', "else t = DAS_CORES_ABREVIADAS[t] || t;", ''],
  ['sinônimos dos fixadores não valem', 'if (fixador) { t = DOS_FIXADORES[t] || t;', 'if (fixador) {'],
  ['a sugestão não confere o conflito', 'if (conflito(med, b.med)) continue;', ''],
  // ── de onde vem a sugestão ──
  ['compra de outro fornecedor conta', 'compras.filter(c => c.cnpj === p.cnpj).map(c => [c.item_id, c.pedido])', 'compras.map(c => [c.item_id, c.pedido])'],
  ['o que já se comprou não ajuda', '((comprado || pedido) && nome >= 0.25) ||', ''],
  ['o pedido da nota casa qualquer nota', 'c.cnpj === p.cnpj && (c.nfs || []).some(n => numeros.has(String(n)))', 'c.cnpj === p.cnpj'],
  ['outra empresa com o mesmo código conta como filial', 'l.codigo === p.codigo && l.cnpj.slice(0, 8) === p.cnpj.slice(0, 8)', 'l.codigo === p.codigo'],
  ['a própria resposta conta como outra filial', '|| chaveDoProduto(l) === chaveDoProduto(p)) continue;', ') continue;'],
  ['a mesma descrição não é lembrada', 'mesmaDescricao.add(l.item_id);', ''],
  ['tudo vem marcado como certo', 'certa: filial || nome >= 0.999 });', 'certa: true });'],
  ['o parecido nunca precisa ser parecido', 'nome >= (medidaBate ? 0.3 : 0.45)', 'nome >= 0'],
  // ── fator ──
  ['cento vira 1', 'const conhecidas: Record<string, number> = { CENTO: 100,', 'const conhecidas: Record<string, number> = { CENTO: 1,'],
  ['"PC" não é a mesma coisa que "UN"', "'PC', 'PCS', 'PCA', 'PECA', '1']", "'PCS', 'PCA', 'PECA', '1']"],
  ['unidades diferentes viram 1', "if (f === n) return { fator: 1, origem: 'mesma' };", "if (n) return { fator: 1, origem: 'mesma' };"],
  ['pacote na descrição é chutado quando a nota diz UN', "return f === n ? { fator: null, origem: 'duvida', pacote: Number(m[1]) } :", 'return false ? { fator: null, origem: null } :'],
  ['a quantidade do kit não é lida', "if (m) return f === n", "if (m && false) return f === n"],
  // ── a fila ──
  ['desligado continua valendo', "if (!l || l.situacao === 'desligado') return { situacao: 'a_ligar', motivo: '' };", "if (!l) return { situacao: 'a_ligar', motivo: '' };"],
  ['item desativado passa', 'if (l.item_ativo === false || !l.item_codigo)', 'if (!l.item_codigo)'],
  ['descrição que mudou passa', 'if (descricaoMudou(l.descricao, p.descricao)) return', 'if (false) return'],
  ['a remessa entra na fila', "produtos.filter(p => p.grupo !== 'remessa')", 'produtos'],
  ['a unidade não separa o produto', "`${p.cnpj}|${p.codigo}|${p.unidade}`", "`${p.cnpj}|${p.codigo}`"],
  ['o filtro de grupo não vale', "if (f.grupo !== 'todos' && l.grupo !== f.grupo) return false;", ''],
  ['o filtro de situação não vale', "if (f.situacao !== 'todos' && l.situacao !== f.situacao) return false;", ''],
  ['a busca por CNPJ some', '|| (digitos.length >= 8 && l.cnpj.includes(digitos))', ''],
  ['fornecedor barato vem antes', 'grupos.sort((a, b) => b.valor - a.valor ||', 'grupos.sort((a, b) => a.valor - b.valor ||'],
  ['produto barato vem antes', 'ls.slice().sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0) ||', 'ls.slice().sort((a, b) => (Number(a.valor) || 0) - (Number(b.valor) || 0) ||'],
  ['quem não vê valores recebe zero', 'const temValor = verValores && doGrupo.some(l => l.valor != null);', 'const temValor = true;'],
  ['"não é item" não conta como resolvido', "soma(doGrupo.filter(l => l.situacao === 'ligado' || l.situacao === 'nao_e_item'))", "soma(doGrupo.filter(l => l.situacao === 'ligado'))"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); total++; continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_produto.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
