// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras das contas a pagar (P1, 10/12/2026) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_a_pagar.cjs).
// Cada defeito diz o nome, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/ContasAPagar.ts';
const defeitos = [
  // ── ler a resposta ──
  ['resposta sem lista vale como "nenhum título"', "if (!ehObjeto(bruto) || !Array.isArray(bruto.titulos)) return null;", "if (!ehObjeto(bruto)) return null; if (!Array.isArray(bruto.titulos)) return { titulos: [], hoje: null, inicio: null };"],
  ['título ruim some calado', 'const t = lerTitulo(b); if (!t) return null; titulos.push(t);', 'const t = lerTitulo(b); if (t) titulos.push(t);'],
  ['título sem valor passa', ' || valor == null || ', ' || '],
  ['origem desconhecida passa', ' || !ORIGENS.includes(origem)) return null;', ') return null;'],
  ['vencimento com hora não vira dia', "const m = /^(\\d{4}-\\d{2}-\\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };", "return v == null ? null : String(v); };"],
  ['"antes do início" esquecido vira falso', ": venc < INICIO_DAS_CONTAS,", ": false,"],
  ['a data do início é outra', "export const INICIO_DAS_CONTAS = '2026-12-01';", "export const INICIO_DAS_CONTAS = '2026-11-01';"],
  ['pedido sem id fica na lista', '.filter(p => p.id) : [],', ' : [],'],
  ['valor em texto não vira número', 'const n = Number(v); return Number.isFinite(n) ? n : null;', 'return typeof v === \'number\' ? v : null;'],
  // ── prazo e selo ──
  ['vencido vira "hoje"', 'if (d < 0) return \'vencido\';', 'if (d < 0) return \'hoje\';'],
  ['a semana vai a 8 dias', 'if (d <= 7) return \'semana\';', 'if (d <= 8) return \'semana\';'],
  ['o mês vai a 31 dias', 'if (d <= 30) return \'mes\';', 'if (d <= 31) return \'mes\';'],
  ['antes do início entra no prazo', "  if (t.antes_do_inicio) return 'antes';\n", ''],
  ['cancelado entra no prazo', "  if (t.situacao === 'cancelado') return 'cancelado';\n  if (t.antes_do_inicio)", '  if (t.antes_do_inicio)'],
  ['a confirmar não é vermelho', "return { texto: 'Vencimento a confirmar', familia: 'erro' };", "return { texto: 'Vencimento a confirmar', familia: 'atencao' };"],
  ['vencido não é vermelho', "`Vencido há ${-d} dias`, familia: 'erro' }", "`Vencido há ${-d} dias`, familia: 'atencao' }"],
  ['vence hoje não é vermelho', "return { texto: 'Vence hoje', familia: 'erro' };", "return { texto: 'Vence hoje', familia: 'info' };"],
  ['antes do início com a confirmar fica vermelho', "if (p === 'antes') return { texto: t.vencimento_a_confirmar ? 'Antes do início · a confirmar' : 'Antes do início', familia: 'neutro' };", ''],
  ['os dias de atraso saem sem o sinal certo', "`Vencido há ${-d} dias`", "`Vencido há ${d} dias`"],
  // ── contas ──
  ['soma em reais, não em centavos', 's.centavos += centavos(t.valor);', 's.centavos += t.valor * 100;'],
  ['o somado conta o que é entre as empresas', 'if (t.entre_empresas) somar(r.entreEmpresas, t); else somar(r.somado, t);', 'somar(r.somado, t); if (t.entre_empresas) somar(r.entreEmpresas, t);'],
  ['com "Todas", o que é entre as empresas entra nos números', '    if (todasAsEmpresas && t.entre_empresas) continue;\n', ''],
  ['o mês não conta a semana', "if (p === 'semana') { somar(r.semana, t); somar(r.mes, t); }", "if (p === 'semana') { somar(r.semana, t); }"],
  ['antes do início entra no total', "    if (p === 'antes') { r.antes += 1; continue; }\n", "    if (p === 'antes') { r.antes += 1; }\n"],
  ['cancelado entra no total', "    if (p === 'cancelado') { r.cancelados += 1; continue; }\n", "    if (p === 'cancelado') { r.cancelados += 1; }\n"],
  ['a confirmar não é contado', '    if (t.vencimento_a_confirmar) r.confirmar += 1;\n', ''],
  // ── filtro e ordem ──
  ['"Em aberto" mostra o antes do início', "case 'abertos': return p !== 'cancelado' && p !== 'antes';", "case 'abertos': return p !== 'cancelado';"],
  ['"Próximos 30 dias" sem a semana', "case 'mes': return p === 'semana' || p === 'mes';", "case 'mes': return p === 'mes';"],
  ['"A confirmar" traz o antes do início', "case 'confirmar': return p !== 'cancelado' && p !== 'antes' && t.vencimento_a_confirmar;", "case 'confirmar': return t.vencimento_a_confirmar;"],
  ['a busca não tira o acento', ".normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')", ''],
  ['a busca não acha o CNPJ', "(t.credor_doc || '').includes(digitos) || ", ''],
  ['a busca não acha o pedido', ", ...t.pedidos.map(p => p.numero || '')", ''],
  ['o período não inclui a ponta', '(!f.de || t.vencimento >= f.de) && (!f.ate || t.vencimento <= f.ate)', '(!f.de || t.vencimento > f.de) && (!f.ate || t.vencimento < f.ate)'],
  ['a ordem é do vencimento mais novo', 'return a.vencimento.localeCompare(b.vencimento) || b.valor - a.valor', 'return b.vencimento.localeCompare(a.vencimento) || b.valor - a.valor'],
  ['no mesmo dia o menor valor vem primeiro', '|| b.valor - a.valor ||', '|| a.valor - b.valor ||'],
  ['os cancelados vêm primeiro', "return a.situacao === 'aberto' ? -1 : 1;", "return a.situacao === 'aberto' ? 1 : -1;"],
  // ── o que a pessoa pode fazer ──
  ['divide a parcela que veio da nota', "t.situacao === 'aberto' && t.origem === 'nota_sem_parcela'", "t.situacao === 'aberto'"],
  ['reabre o que o sistema cancelou', "t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa'", "t.situacao === 'cancelado'"],
  ['mudar o vencimento da nota sem motivo', 'export const vencimentoPedeMotivo = (t: Titulo): boolean => !t.vencimento_a_confirmar;', 'export const vencimentoPedeMotivo = (t: Titulo): boolean => false;'],
  ['o mesmo dia passa', "if (!t.vencimento_a_confirmar && novo === t.vencimento) return 'O vencimento já é este dia. Nada mudou.';", ''],
  ['o dia que não existe passa', 't.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3])', 'true'],
  ['o vencimento distante passa', "max: somarDias(hoje, 1830)", "max: somarDias(hoje, 99999)"],
  ['a última parcela não leva o resto', 'const c = i === n - 1 ? totalCentavos - base * (n - 1) : base;', 'const c = base;'],
  ['o intervalo é ignorado', 'somarDias(primeiro, i * Math.max(0, Math.round(intervalo)))', 'somarDias(primeiro, i * 30)'],
  ['dividir em 1 parcela passa', 'if (parcelas.length < 2 || parcelas.length > MAXIMO_DE_PARCELAS)', 'if (parcelas.length < 1 || parcelas.length > MAXIMO_DE_PARCELAS)'],
  ['o teto de 36 parcelas some', ' || parcelas.length > MAXIMO_DE_PARCELAS)', ')'],
  ['valor com três casas passa', "/^\\d+(\\.\\d{1,2})?$/", "/^\\d+(\\.\\d+)?$/"],
  ['valor zero passa', 'return c > 0 ? c : null;', 'return c;'],
  ['a soma diferente passa', '  if (soma !== totalCentavos) {', '  if (false) {'],
  ['"faltam" e "sobram" trocados', "dif > 0 ? 'faltam' : 'sobram'", "dif > 0 ? 'sobram' : 'faltam'"],
  ['espaços valem como motivo', 'motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue}', 'motivo.length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue}'],
  ['o motivo mínimo é 3 letras', 'export const MOTIVO_MINIMO_DE_LETRAS = 5;', 'export const MOTIVO_MINIMO_DE_LETRAS = 3;'],
  ['título que mudou não pede reler', "export const CODIGOS_QUE_PEDEM_RELER = ['CP003', 'CP004'];", "export const CODIGOS_QUE_PEDEM_RELER = ['CP003'];"],
  ['todo erro pede reler', "CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''))", 'true'],
  // ── textos ──
  ['a série some do nome da nota', "${t.nota_serie != null ? `/${t.nota_serie}` : ''}", ''],
  ['a parcela da divisão não diz "dividida"', 'parcela ${t.parcela_n}${de} (dividida)', 'parcela ${t.parcela_n}${de}'],
  ['o cancelamento do sistema diz "pessoa"', "t.cancelado_origem === 'pessoa' ? 'Cancelado por uma pessoa' : 'Cancelado pelo sistema, por causa da nota'", "'Cancelado por uma pessoa'"],
  ['tipo nulo some', "(tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : 'tipo ainda não confirmado')", "(tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : '')"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); total++; continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_contas_a_pagar.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
