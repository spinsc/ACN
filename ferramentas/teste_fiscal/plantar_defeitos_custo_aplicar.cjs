// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras de "aplicar ao cadastro" (E6) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_custo_aplicar.cjs).
// Cada defeito diz o nome, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/FiscalCustoAplicar.ts';
const defeitos = [
  // ── a origem ──
  ['a origem 1 não vira 2 nem a 6 vira 7', "return o === '1' ? 2 : o === '6' ? 7 : Number(o);", 'return Number(o);'],
  ['a origem 6 não vira 7', "o === '1' ? 2 : o === '6' ? 7 : Number(o)", "o === '1' ? 2 : Number(o)"],
  ['a origem 1 vira 3', "o === '1' ? 2 :", "o === '1' ? 3 :"],
  ['origem 9 vale', 'if (!/^[0-8]$/.test(o)) return null;', 'if (!/^[0-9]$/.test(o)) return null;'],
  ['a origem com espaço não é lida', "const o = String(origemNota ?? '').trim();", "const o = String(origemNota ?? '');"],
  // ── o custo ──
  ['o custo de antes ignora IPI e ST', 'const totalAntes = numero(cad.custo_unit) * (1 + numero(cad.ipi_pct) / 100) * (1 + numero(cad.st_pct) / 100);', 'const totalAntes = numero(cad.custo_unit);'],
  ['o custo de antes ignora o ST', '* (1 + numero(cad.ipi_pct) / 100) * (1 + numero(cad.st_pct) / 100);', '* (1 + numero(cad.ipi_pct) / 100);'],
  ['a diferença usa o preço sem IPI da nota', '((entrada.totalUnit - totalAntes) / totalAntes) * 100', '((entrada.precoUnit - totalAntes) / totalAntes) * 100'],
  ['a diferença tem o sinal trocado', '((entrada.totalUnit - totalAntes) / totalAntes) * 100', '((totalAntes - entrada.totalUnit) / totalAntes) * 100'],
  ['a trava só olha o aumento', 'Math.abs(diferencaPct) - LIMITE_QUE_PEDE_MOTIVO_PCT > 1e-9', 'diferencaPct - LIMITE_QUE_PEDE_MOTIVO_PCT > 1e-9'],
  ['a trava perde a tolerância do ponto flutuante', 'Math.abs(diferencaPct) - LIMITE_QUE_PEDE_MOTIVO_PCT > 1e-9', 'Math.abs(diferencaPct) > LIMITE_QUE_PEDE_MOTIVO_PCT'],
  ['a trava trava em 30 também', 'Math.abs(diferencaPct) - LIMITE_QUE_PEDE_MOTIVO_PCT > 1e-9', 'Math.abs(diferencaPct) - LIMITE_QUE_PEDE_MOTIVO_PCT > -1e-9'],
  ['o limite é 20', 'export const LIMITE_QUE_PEDE_MOTIVO_PCT = 30;', 'export const LIMITE_QUE_PEDE_MOTIVO_PCT = 20;'],
  ['o limite é 50', 'export const LIMITE_QUE_PEDE_MOTIVO_PCT = 30;', 'export const LIMITE_QUE_PEDE_MOTIVO_PCT = 50;'],
  ['o motivo mínimo é de 3 letras', 'export const MOTIVO_MINIMO_DE_LETRAS = 5;', 'export const MOTIVO_MINIMO_DE_LETRAS = 3;'],
  ['o custo arredonda em 2 casas', 'const custoDepois = arredonda(entrada.precoUnit, 4)', 'const custoDepois = arredonda(entrada.precoUnit, 2)'],
  ['o IPI e o ST trocam de lugar', 'ipiDepois = arredonda(entrada.ipiPct, 4), stDepois = arredonda(entrada.stPct, 4);', 'ipiDepois = arredonda(entrada.stPct, 4), stDepois = arredonda(entrada.ipiPct, 4);'],
  ['embalagem não bloqueia', "if (numero(cad.compra_multiplo) > 1) { estadoCusto = 'bloqueado';", "if (false) { estadoCusto = 'bloqueado';"],
  ['embalagem de 1 unidade bloqueia', 'if (numero(cad.compra_multiplo) > 1) {', 'if (numero(cad.compra_multiplo) >= 1) {'],
  ['moeda diferente não bloqueia', "else if (moeda !== 'REAL' && moeda !== 'BRL') {", 'else if (false) {'],
  ['BRL bloqueia', "moeda !== 'REAL' && moeda !== 'BRL'", "moeda !== 'REAL'"],
  ['moeda vazia bloqueia', "String(cad.moeda || 'REAL')", 'String(cad.moeda)'],
  ['custo que arredonda a zero não bloqueia', 'else if (!(custoDepois > 0)) {', 'else if (false) {'],
  ['"igual" olha só o custo', ' && Math.abs(ipiDepois - numero(cad.ipi_pct)) < 0.00005 && Math.abs(stDepois - numero(cad.st_pct)) < 0.00005) estadoCusto = ', ') estadoCusto = '],
  ['"igual" nunca acontece', "estadoCusto = 'igual';", "estadoCusto = 'aplicavel';"],
  ['o bloqueado também pede motivo', "trava: estadoCusto === 'aplicavel' && trava", 'trava: trava'],
  ['o custo não pede permissão do Admin', "quem.admin, 'Só o Admin altera o custo, o IPI e o ST do item.'", "true, 'Só o Admin altera o custo, o IPI e o ST do item.'"],
  ['o custo pede a permissão do Fiscal', "quem.admin, 'Só o Admin altera o custo, o IPI e o ST do item.'", "quem.fiscal, 'Só o Admin altera o custo, o IPI e o ST do item.'"],
  // ── NCM, CEST, origem ──
  ['o NCM de 7 dígitos vale', 'ncmNota.length !== 8 ?', 'ncmNota.length < 7 ?'],
  ['o NCM de 9 dígitos vale', 'ncmNota.length !== 8 ?', 'ncmNota.length < 8 ?'],
  ['o NCM igual não é reconhecido', ": ncmNota === ncmCad ? { estado: 'igual' as const", ": false ? { estado: 'igual' as const"],
  ['o NCM pede a permissão do Fiscal', "}, quem.admin, 'Só o Admin altera o NCM do item.'", "}, quem.fiscal, 'Só o Admin altera o NCM do item.'"],
  ['o CEST de 6 dígitos vale', 'cestNota.length !== 7 ?', 'cestNota.length < 6 ?'],
  ['o CEST de 8 dígitos vale', 'cestNota.length !== 7 ?', 'cestNota.length < 7 ?'],
  ['o CEST "não se aplica" não bloqueia', ": cad.cest_nao_se_aplica ? { estado: 'bloqueado' as const", ": false ? { estado: 'bloqueado' as const"],
  ['o CEST igual não é reconhecido', ': cestNota === cestCad ? {', ': false ? {'],
  ['o CEST pede a permissão do Admin', "}, quem.fiscal, 'Só o Admin, os gerentes e o Fiscal alteram o CEST do item.'", "}, quem.admin, 'Só o Admin, os gerentes e o Fiscal alteram o CEST do item.'"],
  ['a origem pede a permissão do Admin', "}, quem.fiscal, 'Só o Admin, os gerentes e o Fiscal alteram a origem do item.'", "}, quem.admin, 'Só o Admin, os gerentes e o Fiscal alteram a origem do item.'"],
  ['a origem igual não é reconhecida', ': origemNota === cad.origem_fiscal ? {', ': false ? {'],
  ['a nota sem origem vira aplicável', "origemNota == null ? { estado: 'sem_dado' as const", "false ? { estado: 'sem_dado' as const"],
  ['a janela não avisa que a origem da nota foi trocada', "(origemNotaTexto && Number(origemNotaTexto) !== origemNota ? ` (a nota diz ${origemNotaTexto})` : '')", "''"],
  ['quem não pode ainda marca', "if (base.estado === 'aplicavel' && !permitido)", 'if (false)'],
  ['a pontuação atrapalha a comparação', "const so = (v: unknown): string => String(v ?? '').replace(/\\D/g, '');", "const so = (v: unknown): string => String(v ?? '').trim();"],
  ['o NCM sai sem os pontos', 'd.length === 8 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d', 'd'],
  ['o CEST sai sem os pontos', 'd.length === 7 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}` : d', 'd'],
  // ── o que se marca e se valida ──
  ['o "já igual" pode ser marcado', ".filter(p => p.estado === 'aplicavel')", ".filter(p => p.estado !== 'sem_dado')"],
  ['o motivo vale sem o custo marcado', "marcados.includes('custo') && !!planos.find(p => p.campo === 'custo')?.trava", "!!planos.find(p => p.campo === 'custo')?.trava"],
  ['o motivo vale sem a trava', "marcados.includes('custo') && !!planos.find(p => p.campo === 'custo')?.trava", "marcados.includes('custo')"],
  ['nada marcado passa', "if (!marcados.length) return 'Marque o que quer aplicar ao cadastro.';", ''],
  ['campo que não é aplicável passa', "if (!p || p.estado !== 'aplicavel') return", 'if (!p) return'],
  ['o motivo não é aparado', "String(motivo || '').trim().length < MOTIVO_MINIMO_DE_LETRAS", "String(motivo || '').length < MOTIVO_MINIMO_DE_LETRAS"],
  ['o motivo de 5 letras não vale', "String(motivo || '').trim().length < MOTIVO_MINIMO_DE_LETRAS", "String(motivo || '').trim().length <= MOTIVO_MINIMO_DE_LETRAS"],
  ['a mensagem da trava não diz a diferença', "return `O custo da nota difere ${dif > 0 ? '+' : ''}${dif.toLocaleString", "return `O custo da nota difere ${dif > 0 ? '' : ''}${(0).toLocaleString"],
  // ── o pedido ──
  ['o "antes" do custo perde o ST', ' antes.st_pct = numero(cad.st_pct); }', ' }'],
  ['o "antes" do custo perde o IPI', ' antes.ipi_pct = numero(cad.ipi_pct);', ''],
  ['o "antes" do NCM vai nulo', "antes.ncm = cad.ncm ?? '';", 'antes.ncm = cad.ncm;'],
  ['o "antes" do CEST vai vazio', 'antes.cest = cad.cest ?? null;', "antes.cest = cad.cest ?? '';"],
  ['o "antes" da origem vai zero', 'antes.origem_fiscal = cad.origem_fiscal ?? null;', 'antes.origem_fiscal = cad.origem_fiscal ?? 0;'],
  ['o "antes" leva tudo, marcado ou não', "if (marcados.includes('ncm')) antes.ncm", 'if (true) antes.ncm'],
  ['os campos vão na ordem dos cliques', 'const campos = CAMPOS_APLICAVEIS.filter(c => marcados.includes(c));', 'const campos = [...marcados];'],
  ['o pedido leva o motivo vazio', 'if (m) pedido.motivo = m;', 'pedido.motivo = m;'],
  ['o motivo vai sem aparar', "const m = String(motivo || '').trim();", "const m = String(motivo || '');"],
  ['o pedido perde a posição da linha', 'chave: entrada.chave, n: entrada.n,', 'chave: entrada.chave, n: 1,'],
  // ── os erros do banco ──
  ['"mudaram antes de você" não pede ler de novo', "['LC011', 'LC013', 'LC020']", "['LC011', 'LC020']"],
  ['a trava de 30% pede ler de novo', "['LC011', 'LC013', 'LC020']", "['LC011', 'LC013', 'LC020', 'LC030']"],
  ['a nota que não vale não pede ler de novo', "['LC011', 'LC013', 'LC020']", "['LC011', 'LC013']"],
  ['a frase do banco é trocada por uma genérica', "return { texto: msg || 'O banco recusou a aplicação.', reler: CODIGOS_QUE_PEDEM_RELER.includes(cod) };", "return { texto: 'O banco recusou a aplicação.', reler: CODIGOS_QUE_PEDEM_RELER.includes(cod) };"],
  ['o erro de permissão mostra o texto técnico', '/Sem permiss/i.test(msg)', 'true'],
  // ── o aviso das OPs ──
  ['o custo também avisa das OPs com nota', "if (!marcados.some(c => c === 'ncm' || c === 'cest' || c === 'origem')) return '';", "if (!marcados.length) return '';"],
  ['a leitura que falhou vira "nenhuma OP"', "if (opsComNota == null) return '", "if (opsComNota == null) return ''; const _x = '"],
  ['avisa mesmo sem OP', 'if (opsComNota <= 0) return', "if (opsComNota < 0) return"],
  ['uma OP vira plural', "opsComNota === 1 ? 'OP já tem' : 'OPs já têm'", "'OPs já têm'"],
  // ── o histórico ──
  ['o histórico mostra o custo novo nos dois lados', '${real4(numero(antes.custo_unit))} →', '${real4(numero(depois.custo_unit))} →'],
  ['o histórico mostra o NCM sem formato', "NCM ${antes.ncm ? formatarNcmDoPlano(antes.ncm) : '(vazio)'}", "NCM ${antes.ncm ?? '(vazio)'}"],
  ['o histórico mostra todos os campos', "if (campos.includes('ncm'))", 'if (true)'],
  ['o histórico perde o CEST', "if (campos.includes('cest')) linhas.push", "if (false) linhas.push"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); total++; continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_custo_aplicar.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
