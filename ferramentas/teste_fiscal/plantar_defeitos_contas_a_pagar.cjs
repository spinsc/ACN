// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras das contas a pagar (P1 e P2, 10/12/2026; P4, 11/12/2026) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_a_pagar.cjs).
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
  ['cancelado entra no prazo', "  if (t.situacao === 'cancelado') return 'cancelado';\n  if (t.situacao === 'pago') return 'pago';\n  if (t.antes_do_inicio)", "  if (t.situacao === 'pago') return 'pago';\n  if (t.antes_do_inicio)"],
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
  ['a confirmar não é contado', '    if (t.vencimento_a_confirmar || t.valor_a_confirmar) r.confirmar += 1;\n', ''],
  // ── filtro e ordem ──
  ['"Em aberto" mostra o antes do início', "const vivo = p !== 'cancelado' && p !== 'pago' && p !== 'antes';", "const vivo = p !== 'cancelado' && p !== 'pago';"],
  ['"Próximos 30 dias" sem a semana', "case 'mes': return p === 'semana' || p === 'mes';", "case 'mes': return p === 'mes';"],
  ['"A confirmar" traz o antes do início', "case 'confirmar': return vivo && (t.vencimento_a_confirmar || t.valor_a_confirmar);", "case 'confirmar': return t.vencimento_a_confirmar || t.valor_a_confirmar;"],
  ['a busca não tira o acento', ".normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')", ''],
  ['a busca não acha o CNPJ', "(t.credor_doc || '').includes(digitos) || ", ''],
  ['a busca não acha o pedido', ", ...t.pedidos.map(p => p.numero || '')", ''],
  ['o período não inclui a ponta', '(!f.de || t.vencimento >= f.de) && (!f.ate || t.vencimento <= f.ate)', '(!f.de || t.vencimento > f.de) && (!f.ate || t.vencimento < f.ate)'],
  ['a ordem é do vencimento mais novo', 'return a.vencimento.localeCompare(b.vencimento) || b.valor - a.valor', 'return b.vencimento.localeCompare(a.vencimento) || b.valor - a.valor'],
  ['no mesmo dia o menor valor vem primeiro', '|| b.valor - a.valor ||', '|| a.valor - b.valor ||'],
  ['os cancelados vêm primeiro', "if (a.situacao !== b.situacao) return ORDEM_DA_SITUACAO[a.situacao] - ORDEM_DA_SITUACAO[b.situacao];", "if (a.situacao !== b.situacao) return ORDEM_DA_SITUACAO[b.situacao] - ORDEM_DA_SITUACAO[a.situacao];"],
  // ── o que a pessoa pode fazer ──
  ['divide a parcela que veio da nota', "t.situacao === 'aberto' && (t.origem === 'nota_sem_parcela' || t.origem === 'cte_sem_parcela')", "t.situacao === 'aberto'"],
  ['reabre o que o sistema cancelou', "t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa'", "t.situacao === 'cancelado'"],
  ['mudar o vencimento da nota sem motivo', 'export const vencimentoPedeMotivo = (t: Titulo): boolean => !t.vencimento_a_confirmar;', 'export const vencimentoPedeMotivo = (t: Titulo): boolean => false;'],
  ['o mesmo dia passa', "if (!t.vencimento_a_confirmar && novo === t.vencimento) return 'O vencimento já é este dia. Nada mudou.';", ''],
  ['o dia que não existe passa', 't.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3])', 'true'],
  ['o vencimento distante passa', "max: somarDias(hoje, 1830)", "max: somarDias(hoje, 99999)"],
  ['a última parcela não leva o resto', 'const c = i === n - 1 ? totalCentavos - base * (n - 1) : base;', 'const c = base;'],
  ['o intervalo é ignorado', 'somarDias(primeiro, i * Math.max(0, Math.round(intervalo)))', 'somarDias(primeiro, i * 30)'],
  ['dividir em 1 parcela passa', 'if (parcelas.length < 2 || parcelas.length > MAXIMO_DE_PARCELAS)', 'if (parcelas.length < 1 || parcelas.length > MAXIMO_DE_PARCELAS)'],
  ['o teto de 36 parcelas some', ' || parcelas.length > MAXIMO_DE_PARCELAS)', ')'],
  ['valor com três casas passa', "if (!/^\\d+(\\.\\d{1,2})?$/.test(s)) return null;\n  const c = Math.round", "if (!/^\\d+(\\.\\d+)?$/.test(s)) return null;\n  const c = Math.round"],
  ['valor zero passa', 'return c > 0 ? c : null;', 'return c;'],
  ['a soma diferente passa', '  if (soma !== totalCentavos) {', '  if (false) {'],
  ['"faltam" e "sobram" trocados', "dif > 0 ? 'faltam' : 'sobram'", "dif > 0 ? 'sobram' : 'faltam'"],
  ['espaços valem como motivo', 'motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue}', 'motivo.length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue}'],
  ['o motivo mínimo é 3 letras', 'export const MOTIVO_MINIMO_DE_LETRAS = 5;', 'export const MOTIVO_MINIMO_DE_LETRAS = 3;'],
  ['título que mudou não pede reler', "export const CODIGOS_QUE_PEDEM_RELER = ['CP003', 'CP004', ", "export const CODIGOS_QUE_PEDEM_RELER = ['CP003', "],
  ['todo erro pede reler', "CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''))", 'true'],
  // ── textos ──
  ['a série some do nome da nota', "string => `NF ${t.nota_numero ?? '—'}${t.nota_serie != null ? `/${t.nota_serie}` : ''}`;", "string => `NF ${t.nota_numero ?? '—'}`;"],
  ['a parcela da divisão não diz "dividida"', 'parcela ${t.parcela_n}${de} (dividida)', 'parcela ${t.parcela_n}${de}'],
  ['o cancelamento do sistema diz "pessoa"', "  const quem = t.cancelado_origem === 'pessoa'\n", "  const quem = true\n"],
  ['tipo nulo some', "(tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : 'tipo ainda não confirmado')", "(tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : '')"],
  // ═══ P2 ═══
  ['o pago fica como aberto na leitura', "b.situacao === 'pago' ? 'pago' : 'aberto'", "'aberto'"],
  ['trava em texto vale como travado', 'travado: b.travado === true,', 'travado: !!b.travado,'],
  ['o poder de quem lê não é lido', 'eu: lerPoder(bruto.eu) };', 'eu: null };'],
  ['o pago entra no prazo como vencido', "  if (t.situacao === 'pago') return 'pago';\n  if (t.antes_do_inicio)", '  if (t.antes_do_inicio)'],
  ['o pago entra nos totais', "    if (p === 'pago') { r.pagos += 1; continue; }\n", "    if (p === 'pago') { r.pagos += 1; }\n"],
  ['"Em aberto" mostra o pago', "const vivo = p !== 'cancelado' && p !== 'pago' && p !== 'antes';", "const vivo = p !== 'cancelado' && p !== 'antes';"],
  ['"Travados" traz qualquer um', "case 'travados': return vivo && t.travado;", "case 'travados': return vivo;"],
  ['"A aprovar" traz o aprovado', "case 'a_aprovar': return vivo && etapaDoTitulo(t) === 'programado';", "case 'a_aprovar': return vivo && !!t.programado_para;"],
  ['o travado não é contado', '    if (t.travado) r.travados += 1;\n', ''],
  ['o pago vem depois do cancelado', 'const ORDEM_DA_SITUACAO: Record<SituacaoDoTitulo, number> = { aberto: 0, pago: 1, cancelado: 2 };', 'const ORDEM_DA_SITUACAO: Record<SituacaoDoTitulo, number> = { aberto: 0, pago: 3, cancelado: 2 };'],
  ['a etapa ignora a aprovação', "  if (t.aprovado_em) return 'aprovado';\n", ''],
  ['quem programou aprova o próprio', "  if (p!.eu_id && t.programado_por_id === p!.eu_id) return 'Você programou este título: quem programou não aprova o próprio.';\n", ''],
  ['o gerente aprova acima da alçada', 't.valor > p!.limite', 't.valor > p!.limite * 10'],
  ['alçada nula libera o gerente', '(p!.limite == null || t.valor > p!.limite)', '(p!.limite != null && t.valor > p!.limite)'],
  ['quem não é gerente aprova', "  if (!ehGerenteOuAdmin(p)) return 'Você não aprova pagamentos.';\n", ''],
  ['aprova travado', "  if (t.travado) return 'Travado pela diferença da nota com o pedido: libere antes.';\n", ''],
  ['aprova sem programar', "  if (!t.programado_para) return 'Programe o dia e a conta antes de aprovar.';\n", ''],
  ['programa com vencimento a confirmar', "  if (t.vencimento_a_confirmar) return 'Confirme o vencimento antes de programar o pagamento.';\n", ''],
  ['programa o aprovado', "  if (t.aprovado_em) return 'Já está aprovado: para mudar o dia ou a conta, tire da programação antes (a aprovação é desfeita).';\n", ''],
  ['programa para ontem', 'diaDoPagamento < hoje ||', ''],
  ['aceita conta de outra empresa', "  if (c.empresa !== t.empresa) return", "  if (false) return"],
  ['aceita conta desativada', "if (!c || !c.ativo) return 'Escolha uma conta bancária ativa.';", "if (!c) return 'Escolha uma conta bancária ativa.';"],
  ['cancela o programado', "export const podeCancelar = (t: Titulo): boolean => t.situacao === 'aberto' && !t.programado_para && ", "export const podeCancelar = (t: Titulo): boolean => t.situacao === 'aberto' && "],
  ['desprogramar do aprovado sem motivo', 'export const desprogramarPedeMotivo = (t: Titulo): boolean => !!t.aprovado_em;', 'export const desprogramarPedeMotivo = (t: Titulo): boolean => false;'],
  ['o gerente desaprova acima da alçada', '(p.gerente && p.limite != null && t.valor <= p.limite)', 'p.gerente'],
  ['qualquer um libera a trava', "export const podeLiberar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'aberto' && t.travado && ehGerenteOuAdmin(p);", "export const podeLiberar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'aberto' && t.travado;"],
  ['paga o travado', "export const podePagar = (t: Titulo): boolean => t.situacao === 'aberto' && !!t.aprovado_em && !t.travado;", "export const podePagar = (t: Titulo): boolean => t.situacao === 'aberto' && !!t.aprovado_em;"],
  ['qualquer um estorna', "export const podeEstornar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'pago' && ehGerenteOuAdmin(p);", "export const podeEstornar = (t: Titulo, p: PoderNasContas | null | undefined): boolean => t.situacao === 'pago';"],
  ['o desconto soma em vez de tirar', 'return centavos(t.valor) + j + m - d;', 'return centavos(t.valor) + j + m + d;'],
  ['juros com três casas passa', "if (!/^\\d+(\\.\\d{1,2})?$/.test(s)) return null;\n  return Math.round", "return Math.round"],
  ['baixa sem comprovante', "  if (!arquivo) return 'Anexe o comprovante do pagamento.';\n", "  if (!arquivo) return '';\n"],
  ['comprovante de qualquer tipo', "if (!/^(application\\/pdf|image\\/(png|jpe?g|webp))$/i.test(arquivo.type || '') && !/\\.(pdf|png|jpe?g|webp)$/i.test(arquivo.name || '')) return", "if (false) return"],
  ['baixa com pagamento no futuro', 'b.pago_em > hoje)', 'false)'],
  ['baixa do não aprovado', "  if (!t.aprovado_em) return 'Este título ainda não foi aprovado: só se paga título aprovado.';\n", ''],
  ['baixa com desconto do valor inteiro', "  if (v <= 0) return 'O desconto não pode deixar o valor pago em zero ou menos.';\n", ''],
  ['a trava não diz o lado', "d > 0 ? `${brPct(d)}% acima do` : `${brPct(d)}% abaixo do`", "`${brPct(d)}% acima do`"],
  ['travado não é vermelho', "if (t.travado) return { texto: 'Travado: nota × pedido', familia: 'erro' };", "if (t.travado) return { texto: 'Travado: nota × pedido', familia: 'atencao' };"],
  ['etapa nova não pede reler', "'CP050', 'CP052', 'CP057', 'CP060', 'CP061', 'CP064', 'CP065', 'CP068', 'CP071', 'CP073', 'CP080', 'CP081', 'CP082', 'CP090'", "'CP050'"],
  ['alçada aceita perfil vazio', "  if (!perfisDoTexto(perfisTexto).length) return 'Escolha ao menos um perfil que aprova até esse valor.';\n", ''],
  ['alçada sem motivo', "  return erroDoMotivo(motivo, 'mudar a alçada');", "  return '';"],
  ['alçada com histórico ruim vale', '    if (id == null || v == null) return null;', '    if (id == null || v == null) continue;'],
  // ── P4 (11/12/2026): pedido de terceiro, conhecimento de frete e verba de viagem ──
  ['origem nova recusada na leitura', "'cte_sem_parcela', 'cte_dividida', 'viagem_verba'];", "'cte_sem_parcela', 'cte_dividida'];"],
  ['cancelado pela viagem lido como nulo', "['pessoa', 'nota', 'troca', 'cte', 'viagem'];", "['pessoa', 'nota', 'troca', 'cte'];"],
  ['CT-e dividido vira nota', "if (o === 'cte_parcela' || o === 'cte_sem_parcela' || o === 'cte_dividida') return 'cte';", "if (o === 'cte_parcela' || o === 'cte_sem_parcela') return 'cte';"],
  ['verba de viagem vira nota', "  if (o === 'viagem_verba') return 'viagem';\n", ''],
  ['o filtro de origem é ignorado', "&& (!f.origem || f.origem === 'todas' || familiaDaOrigem(t.origem) === f.origem)", ''],
  ['a busca não acha o pedido de terceiro', "t.pedido_terceiro?.numero || '', t.pedido_terceiro?.nota_fiscal", "'', t.pedido_terceiro?.nota_fiscal"],
  ['a busca não acha a viagem', "    t.viagem?.titulo || ''].join(' '));", "    ''].join(' '));"],
  ['o CT-e sem parcela não se divide', "(t.origem === 'nota_sem_parcela' || t.origem === 'cte_sem_parcela')", "t.origem === 'nota_sem_parcela'"],
  ['a verba se cancela à mão', "!t.programado_para && t.origem !== 'viagem_verba';", '!t.programado_para;'],
  ['o pedido de terceiro reabre pelas contas', "t.cancelado_origem === 'pessoa' && t.origem !== 'terceiro';", "t.cancelado_origem === 'pessoa';"],
  ['o cancelamento pelo CT-e fala da nota', "t.cancelado_origem === 'cte' || fam === 'cte' ? 'do conhecimento de frete' : 'da nota'", "'da nota'"],
  ['o valor do CT-e não é lido', 'valor_prestacao: numero(v.valor_prestacao)', 'valor_prestacao: null'],
  ['serviço que não presta entra na lista', 'servicos: Array.isArray(v.servicos) ? v.servicos.filter(ehObjeto).map(', 'servicos: Array.isArray(v.servicos) ? v.servicos.map('],
  ['a viagem sem id é lida', 'if (!ehObjeto(v) || !texto(v.id)) return null;\n  return { id: String(v.id), titulo:', 'if (!ehObjeto(v)) return null;\n  return { id: String(v.id), titulo:'],
  ['o CT-e sem parcela diz "parcela 1"', "  if (t.origem === 'cte_sem_parcela') return 'CT-e sem parcela no XML';\n", ''],
  ['o nome do CT-e sai como nota', "  if (fam === 'cte') return `CT-e ", "  if (fam === 'xx') return `CT-e "],
  ['a verba não explica por que não se cancela', "(t.origem === 'viagem_verba' ? 'O título da verba", "(t.origem === 'xx' ? 'O título da verba"],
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
