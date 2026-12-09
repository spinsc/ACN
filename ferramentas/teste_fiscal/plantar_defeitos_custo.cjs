// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras do histórico de custo (E5) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_custo.cjs).
// Cada defeito diz o nome, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/FiscalCusto.ts';
const defeitos = [
  // ── a conta da linha ──
  ['o desconto não é abatido', 'const liquidoTotal = valor - desconto + frete;', 'const liquidoTotal = valor + frete;'],
  ['o desconto soma em vez de abater', 'const liquidoTotal = valor - desconto + frete;', 'const liquidoTotal = valor + desconto + frete;'],
  ['o frete não entra', 'const liquidoTotal = valor - desconto + frete;', 'const liquidoTotal = valor - desconto;'],
  ['as outras despesas somem', 'const frete = numeroOuZero(l.valor_frete) + numeroOuZero(l.valor_outras);', 'const frete = numeroOuZero(l.valor_frete);'],
  ['o fator não converte a quantidade', 'const quantidadeNossa = quantidade * fator;', 'const quantidadeNossa = quantidade;'],
  ['o fator divide em vez de multiplicar', 'const quantidadeNossa = quantidade * fator;', 'const quantidadeNossa = quantidade / fator;'],
  ['o IPI não entra no total', 'totalUnit: precoUnit + ipiUnit + stUnit,', 'totalUnit: precoUnit + stUnit,'],
  ['o ST não entra no total', 'totalUnit: precoUnit + ipiUnit + stUnit,', 'totalUnit: precoUnit + ipiUnit,'],
  ['o IPI por unidade ignora o fator', 'const ipiUnit = ipi / quantidadeNossa;', 'const ipiUnit = ipi / quantidade;'],
  ['o ST por unidade ignora o fator', 'const stUnit = st / quantidadeNossa;', 'const stUnit = st / quantidade;'],
  ['o bruto por unidade ignora o fator', 'brutoUnit: valor / quantidadeNossa,', 'brutoUnit: valor / quantidade,'],
  ['o desconto por unidade não é dividido', 'descontoUnit: desconto / quantidadeNossa,', 'descontoUnit: desconto,'],
  ['o IPI em % sai sobre o valor, não sobre o líquido', 'ipiPct: (ipi / liquidoTotal) * 100,', 'ipiPct: (ipi / valor) * 100,'],
  ['o ST em % esquece o IPI', 'stPct: (st / (liquidoTotal + ipi)) * 100,', 'stPct: (st / liquidoTotal) * 100,'],
  ['o texto do banco não vira número', "v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v)", "typeof v !== 'number' ? null : v"],
  // ── o que não se calcula ──
  ['fator e quantidade negativos passam (um guarda cobre o outro, então só os dois juntos)', 'fator == null || fator <= 0 || quantidade == null || quantidade <= 0 ||', 'fator == null || quantidade == null ||'],
  ['valor vazio passa', 'valor == null || valor < 0)', 'valor < 0)'],
  ['a bonificação vira custo zero', 'if (!(liquidoTotal > 0) || !(quantidadeNossa > 0)) return null;', 'if (!(quantidadeNossa > 0)) return null;'],
  // ── o histórico ──
  ['a ordem ignora o dia', "if (da !== db) return da < db ? 1 : -1;", ''],
  ['a ordem é da mais velha para a mais nova', 'return da < db ? 1 : -1;', 'return da < db ? -1 : 1;'],
  ['no mesmo dia vale o número menor', 'return nb - na;', 'return na - nb;'],
  ['no mesmo número vale a primeira posição', 'return b.n - a.n;', 'return a.n - b.n;'],
  ['o item de outro entra', 'linhas.filter(l => l.item_id === itemId)', 'linhas.filter(() => true)'],
  ['a variação não separa as empresas', "(o.empresa || '') === (c.empresa || '')", 'true'],
  ['a variação tem o sinal trocado', '((c.totalUnit - anterior.totalUnit) / anterior.totalUnit) * 100', '((anterior.totalUnit - c.totalUnit) / anterior.totalUnit) * 100'],
  ['a linha sem cálculo some sem ser contada', 'if (c) calculadas.push(c); else semCalculo.push(l);', 'if (c) calculadas.push(c);'],
  // ── a última de cada empresa ──
  ['a última de cada empresa é a mais velha', 'if (!vistas.has(k)) vistas.set(k, e);', 'vistas.set(k, e);'],
  ['a nota sem empresa vem primeiro', "k === '' ? 2e9 :", "k === '' ? -1 :"],
  ['a empresa desconhecida vem antes das conhecidas', ': 1e9);', ': -1);'],
  ['a ordem do sistema é ignorada', 'lugar(a[0]) - lugar(b[0]) ||', ''],
  // ── contra o cadastro ──
  ['cadastro sem custo é comparado', "if (!(custo > 0)) return { situacao: 'sem_custo'", "if (false) return { situacao: 'sem_custo'"],
  ['moeda estrangeira é comparada', "if (moeda && moeda !== 'REAL' && moeda !== 'BRL')", 'if (false)'],
  ['o cadastro não conta o IPI e o ST', 'const cadastroTotal = custo * (1 + numeroOuZero(cad.ipi_pct) / 100) * (1 + numeroOuZero(cad.st_pct) / 100);', 'const cadastroTotal = custo;'],
  ['o limite é outro', 'export const LIMITE_DA_DIFERENCA_PCT = 30;', 'export const LIMITE_DA_DIFERENCA_PCT = 50;'],
  ['só trava para cima', "Math.abs(diferencaPct) - LIMITE_DA_DIFERENCA_PCT > 1e-9 ? 'trava'", "diferencaPct - LIMITE_DA_DIFERENCA_PCT > 1e-9 ? 'trava'"],
  ['sem a tolerância, 30% exatos travam', "LIMITE_DA_DIFERENCA_PCT > 1e-9 ? 'trava'", "LIMITE_DA_DIFERENCA_PCT > 0 ? 'trava'"],
  ['a diferença sai sobre a nota, não sobre o cadastro', '((entrada.totalUnit - cadastroTotal) / cadastroTotal) * 100', '((entrada.totalUnit - cadastroTotal) / entrada.totalUnit) * 100'],
  ['igual nunca é igual', "if (Math.abs(entrada.totalUnit - cadastroTotal) < 0.00005) return { situacao: 'igual'", "if (false) return { situacao: 'igual'"],
  // ── NCM, CEST e origem ──
  ['NCM diferente não avisa', 'if (ncmNota && ncmCad && ncmNota !== ncmCad) avisos.push', 'if (false) avisos.push'],
  ['cadastro sem NCM não avisa', 'else if (ncmNota && !ncmCad)', 'else if (false)'],
  ['o NCM não é lido só em dígitos', 'const ncmCad = so(cad.ncm), ncmNota = so(entrada.ncm);', "const ncmCad = String(cad.ncm ?? ''), ncmNota = String(entrada.ncm ?? '');"],
  ['CEST diferente não avisa', 'if (cestNota && cestCad && cestNota !== cestCad) avisos.push', 'if (false) avisos.push'],
  ['"CEST não se aplica" pede o CEST da nota', 'else if (cestNota && !cestCad && !cad.cest_nao_se_aplica)', 'else if (cestNota && !cestCad)'],
  ['origem diferente não avisa', '&& ORIGENS_IRMAS[origemNota] !== origemCad)', '&& false)'],
  ['origens irmãs viram divergência', '&& ORIGENS_IRMAS[origemNota] !== origemCad)', ')'],
  ['cadastro sem origem avisa', "origemCad !== '' && origemNota !== '' &&", "origemNota !== '' &&"],
  ['6 e 7 não são irmãs', "'6': '7', '7': '6'", ''],
  // ── acesso, resumo e chave ──
  ['quem não tem a aba passa', "if (!resposta.pode_ler) return 'sem_aba';", ''],
  ['quem não vê valores passa', "if (!resposta.ver_valores) return 'sem_valores';", ''],
  ['o resumo conta o mesmo fornecedor duas vezes', 'new Set(entradas.map(e => e.cnpj)).size', 'entradas.length'],
  ['o menor custo é o maior', 'menor: Math.min(...totais)', 'menor: Math.max(...totais)'],
  ['a primeira data é a última', 'primeira: dias[0] ?? null', 'primeira: dias[dias.length - 1] ?? null'],
  ['a nota sem dia entra nas datas', '.filter((d): d is string => !!d)', '.map(d => d as string)'],
  ['a chave da linha não separa a posição', '`${l.chave}|${l.n}`', '`${l.chave}`'],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); total++; continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_custo.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
