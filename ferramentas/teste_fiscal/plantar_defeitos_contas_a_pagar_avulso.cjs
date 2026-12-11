// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da conta lançada à mão e da conta fixa (P3b das contas a pagar, 11/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_a_pagar_avulso.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/ContasAPagarAvulso.ts';
const defeitos = [
  // ── datas ──
  ['somar meses não segura o mês curto', 'return vencimentoNoMes(a, m, dia);', "return `${a}-${p2(m)}-${p2(dia)}`;"],
  ['o dia 31 não vira o último dia', 'Math.min(dia, ultimoDiaDoMes(ano, mes))', 'dia'],
  ['dia que não existe passa', "return t.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3]);", 'return true;'],
  ['mês 13 vira primeiro dia', "if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return '';", "if (!m) return '';"],
  // ── dinheiro ──
  ['três casas de centavo passam', "if (!/^\\d+(\\.\\d{1,2})?$/.test(s)) return null;", "if (!/^\\d+(\\.\\d{1,3})?$/.test(s)) return null;"],
  ['valor zero vale', 'return c > 0 ? c : null;', 'return c >= 0 ? c : null;'],
  // ── rateio ──
  ['percentual com 4 casas passa', "if (!/^\\d{1,3}(\\.\\d{1,3})?$/.test(s)) return null;", "if (!/^\\d{1,3}(\\.\\d{1,4})?$/.test(s)) return null;"],
  ['um centro só não vira 100%', "partes[0]?.centro_custo_id ? [{ centro_custo_id: partes[0].centro_custo_id, percentual: 100 }] : []", "partes[0]?.centro_custo_id ? [{ centro_custo_id: partes[0].centro_custo_id, percentual: lerPercentual(partes[0].pct) ?? 100 }] : []"],
  ['sem centro passa', "if (!partes.length || !partes[0].centro_custo_id) return 'Escolha o centro de custo (um, ou vários em porcentagem).';", ''],
  ['o mesmo centro duas vezes passa', "  if (new Set(partes.map(p => p.centro_custo_id)).size !== partes.length) return 'O mesmo centro de custo aparece duas vezes no rateio.';\n", ''],
  ['percentual zero passa', 'p.percentual <= 0 ||', 'p.percentual < 0 ||'],
  ['soma diferente de 100 passa', 'if (Math.abs(soma - 100) > 0.0005)', 'if (Math.abs(soma - 100) > 50)'],
  ['mais de 10 centros passa', "  if (partes.length > MAXIMO_DE_CENTROS_NO_RATEIO) return `No máximo ${MAXIMO_DE_CENTROS_NO_RATEIO} centros de custo no rateio.`;\n", ''],
  ['a sobra vai para a primeira parte', 'if (p.percentual > partes[maior].percentual) maior = i;', 'if (false) maior = i;'],
  ['o empate vai para a última', 'if (p.percentual > partes[maior].percentual) maior = i;', 'if (p.percentual >= partes[maior].percentual) maior = i;'],
  ['a sobra se perde', 'base[maior] += centavos - base.reduce((a, b) => a + b, 0);', ''],
  ['o rateio arredonda em vez de cortar', 'Math.floor(centavos * p.percentual / 100 + 1e-9)', 'Math.round(centavos * p.percentual / 100)'],
  ['percentuais iguais sem a sobra na última', '(i === n - 1 ? Math.round((100 - base * (n - 1)) * 1000) / 1000 : base)', '(base)'],
  // ── a conta ──
  ['sem empresa passa', "  if (!f.empresa) return 'Escolha a empresa que paga a conta (ACN ou DETECH).';\n  if (f.credor_nome.trim().length < 2) return 'Informe a quem se paga (o credor).';\n  if (!docValido(f.credor_doc)) return 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.';\n  if (f.descricao.trim().length < 3) return 'Descreva a conta (3 letras ou mais): aluguel de dezembro, DAS, tarifa…';",
    "  if (f.credor_nome.trim().length < 2) return 'Informe a quem se paga (o credor).';\n  if (!docValido(f.credor_doc)) return 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.';\n  if (f.descricao.trim().length < 3) return 'Descreva a conta (3 letras ou mais): aluguel de dezembro, DAS, tarifa…';"],
  ['CNPJ de 13 dígitos passa', "x === '' || x.length === 11 || x.length === 14", "x === '' || x.length >= 11"],
  ['vencimento de novembro passa', 'f.vencimento < INICIO_DAS_CONTAS_AVULSAS ||', ''],
  ['sem competência passa', "  if (!primeiroDiaDoMes(f.competencia)) return 'Informe o mês de competência (o mês a que a conta pertence).';\n", ''],
  ['o rateio não entra na conta', "  const er = erroDoRateio(rateioParaGravar(f.partes, f.dividir));\n  if (er) return er;\n", ''],
  ['37 parcelas passam', 'if (!Number.isInteger(n) || n < 1 || n > MAXIMO_DE_PARCELAS_DA_CONTA) return `As parcelas vão de 1 a ${MAXIMO_DE_PARCELAS_DA_CONTA}.`;\n    if (somarMeses', 'if (!Number.isInteger(n) || n < 1) return `As parcelas vão de 1 a ${MAXIMO_DE_PARCELAS_DA_CONTA}.`;\n    if (somarMeses'],
  ['valor menor que as parcelas passa', "    if (c < n) return 'O valor é pequeno demais para tantas parcelas.';\n", ''],
  ['as parcelas não andam o mês', 'vencimento: somarMeses(f.vencimento, i), competencia: somarMeses(comp, i)', 'vencimento: f.vencimento, competencia: comp'],
  ['a sobra das parcelas vai para a primeira', 'centavos: i === n - 1 ? total - cada * (n - 1) : cada', 'centavos: i === 0 ? total - cada * (n - 1) : cada'],
  // ── editar ──
  ['confirmar o "a confirmar" pede motivo', 'return (mudouValor && !original.valor_a_confirmar) || f.vencimento !== original.vencimento;', 'return mudouValor || f.vencimento !== original.vencimento;'],
  ['mudar o vencimento não pede motivo', 'return (mudouValor && !original.valor_a_confirmar) || f.vencimento !== original.vencimento;', 'return mudouValor && !original.valor_a_confirmar;'],
  ['motivo de 4 letras passa', 'export const MOTIVO_MINIMO = 5;', 'export const MOTIVO_MINIMO = 4;'],
  ['a edição confere parcelas', '  if (!original) {\n    const n = Number(f.parcelas', '  {\n    const n = Number(f.parcelas'],
  // ── o que vai ao banco ──
  ['a competência não vai no dia 1', "competencia: primeiroDiaDoMes(f.competencia),\n    rateio: rateioParaGravar(f.partes, f.dividir), referente_tipo", "competencia: f.competencia,\n    rateio: rateioParaGravar(f.partes, f.dividir), referente_tipo"],
  ['o CNPJ vai com pontuação', "credor_doc: soDigitos(f.credor_doc), fornecedor_id: f.fornecedor_id || '',\n    descricao: f.descricao.trim(), categoria_id", "credor_doc: f.credor_doc, fornecedor_id: f.fornecedor_id || '',\n    descricao: f.descricao.trim(), categoria_id"],
  ['a edição leva parcelas', "  else base.parcelas = Number(f.parcelas || '1');", "  base.parcelas = Number(f.parcelas || '1');"],
  ['a edição não leva o carimbo', 'if (original) { base.id = original.id; base.atualizado_em = original.atualizado_em; base.motivo = f.motivo.trim(); }', 'if (original) { base.id = original.id; base.motivo = f.motivo.trim(); }'],
  ['anexo de 21 MB passa', 'if (a.size > MAXIMO_DO_ANEXO_MB * 1024 * 1024)', 'if (a.size > 30 * 1024 * 1024)'],
  // ── a conta fixa ──
  ['dia 32 passa', "if (!/^\\d{1,2}$/.test(f.dia.trim()) || d < 1 || d > 31)", "if (!/^\\d{1,2}$/.test(f.dia.trim()) || d < 1)"],
  ['primeiro mês de novembro passa', "if (!ini || ini < INICIO_DAS_CONTAS_AVULSAS || ini > limiteDoFuturo(hoje)) return 'O primeiro mês", "if (!ini || ini > limiteDoFuturo(hoje)) return 'O primeiro mês"],
  ['último mês antes do primeiro passa', " || primeiroDiaDoMes(f.fim) < ini)) return 'O último mês", ")) return 'O último mês"],
  ['o primeiro mês sugerido ignora o dia que passou', 'const venceEsteMes = Number.isInteger(diaDoVencimento) && Math.min(diaDoVencimento, ultimoDiaDoMes(ano, mes)) >= d;', 'const venceEsteMes = true;'],
  ['o primeiro mês sugerido vai antes de 12/2026', 'return alvo < INICIO_DAS_CONTAS_AVULSAS.slice(0, 7) ? INICIO_DAS_CONTAS_AVULSAS.slice(0, 7) : alvo;', 'return alvo;'],
  ['a lista fora do formato vale como vazia', "if (!ehObjeto(b) || !Array.isArray(b.contas)) return null;", "if (!ehObjeto(b)) return null; if (!Array.isArray(b.contas)) return { hoje: null, contas: [] };"],
  ['a conta fixa ruim some calada', "if (!ehObjeto(c) || !texto(c.id) || !texto(c.numero) || numero(c.valor) == null || numero(c.dia_vencimento) == null || !dia(c.inicio)) return null;", "if (!ehObjeto(c) || !texto(c.id) || !texto(c.numero) || numero(c.valor) == null || numero(c.dia_vencimento) == null || !dia(c.inicio)) continue;"],
  // ── o comprometido ──
  ['o comprometido fora do formato vale como vazio', 'if (!Array.isArray(b)) return null;\n  const out: ContaNoCentro[]', 'if (!Array.isArray(b)) return [];\n  const out: ContaNoCentro[]'],
  ['a conta em aberto conta como realizado', 'valor: v, realizado: 0, comprometido: v, previsto: 0,', 'valor: v, realizado: v, comprometido: 0, previsto: 0,'],
  ['as partes do mesmo título têm a mesma chave', 'chave: `t${c.titulo_id}:${c.centro_custo_id}`', 'chave: `t${c.titulo_id}`'],
  // ── erros ──
  ['título programado não pede reler', "export const CODIGOS_DA_CONTA_QUE_PEDEM_RELER = ['CP003', 'CP004', 'CP141', 'CP142', 'CP150'];", "export const CODIGOS_DA_CONTA_QUE_PEDEM_RELER = ['CP003', 'CP004'];"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    total++;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_contas_a_pagar_avulso.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
