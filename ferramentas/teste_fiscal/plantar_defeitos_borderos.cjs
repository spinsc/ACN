// Planta defeitos de propósito, um de cada vez, e confere que os testes do borderô de antecipação (24/12/2026) os pegam
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_borderos.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ARQ = 'src/Borderos.ts';
const defeitos = [
  ['resposta sem lista vira vazia', '!Array.isArray(data.borderos) || ', ''],
  ['situação estranha passa', " || !['montado', 'creditado', 'cancelado'].includes(String(b.situacao))", ''],
  ['quantidade ausente passa', 'if (qtd == null || a === undefined', 'if (a === undefined'],
  ['número ilegível passa', 'a === undefined || bruto === undefined || liquido === undefined) return null;', 'false) return null;'],
  ['saldo do item ausente passa', 'if (saldo == null || bruto === undefined', 'if (bruto === undefined'],
  ['a outra empresa entra', "  if (t.empresa !== empresa) return 'É da outra empresa';\n", ''],
  ['fechada entra', "  if (t.situacao !== 'aberto') return 'Não está aberta';\n", ''],
  ['antes do início entra', "  if (t.antes_do_inicio) return 'É de antes do início';\n", ''],
  ['entre as empresas entra', "  if (t.entre_empresas) return 'É entre as empresas do grupo';\n", ''],
  ['antecipada entra', "  if (t.onde === 'antecipado') return 'Já está antecipada';\n", ''],
  ['reservada entra em outro', "if (t.bordero_id && t.bordero_situacao !== 'cancelado') return", 'if (false) return'],
  ['cancelado prende a conta', "if (t.bordero_id && t.bordero_situacao !== 'cancelado') return", 'if (t.bordero_id) return'],
  ['sem vencimento entra', "  if (!t.vencimento) return 'Sem vencimento';\n", ''],
  ['vencida entra', "  if (t.vencimento < hoje) return 'Vencida';\n", ''],
  ['vence hoje fica de fora', "if (t.vencimento < hoje) return 'Vencida';", "if (t.vencimento <= hoje) return 'Vencida';"],
  ['nota cancelada entra', "  if (t.nota_cancelada_com_recebimento) return 'Nota cancelada';\n", ''],
  ['valor a confirmar entra', "  if (t.valor_a_confirmar) return 'Valor a confirmar';\n", ''],
  ['sem saldo entra', "  if (saldoEmCentavos(t) <= 0) return 'Nada a receber';\n", ''],
  ['as que entram fora de ordem', 'String(a.vencimento).localeCompare(String(b.vencimento)) || ', ''],
  ['o "já está" não se agrupa', "m.startsWith('Já está no borderô') ? 'Já está em um borderô' : m", 'm'],
  ['as de fora contam as fechadas', "t.situacao !== 'aberto' || t.antes_do_inicio) continue;", 't.antes_do_inicio) continue;'],
  ['órgão sem aceite não avisa', "t.orgao && !t.aceite_dia ? 'Órgão sem aceite' : ''", "''"],
  ['montar sem empresa', "    if (!empresa) return 'Escolha a empresa.';\n", ''],
  ['montar com conta de outra empresa', "if (!contasDaEmpresa([...contas], empresa).some(c => c.id === contaId)) return", 'if (!contaId) return'],
  ['montar sem contas', "  if (!marcadas) return 'Marque ao menos uma conta.';\n", ''],
  ['montar com 201', 'if (marcadas > MAXIMO_DE_CONTAS) return', 'if (marcadas > 999) return'],
  ['custo com líquido maior', 'l <= 0 || l > totalCentavos ||', 'l <= 0 ||'],
  ['percentual sem casas', '* 10000) / 100', '* 100)'],
  ['crédito no futuro', "  if (dia > hoje) return 'O dia não pode ser no futuro.';\n", ''],
  ['valor do montado é o líquido', "b.situacao === 'montado' ? (b.a_creditar == null ? null : centavos(b.a_creditar))", "b.situacao === 'montado' ? (b.liquido == null ? null : centavos(b.liquido))"],
  ['a planilha sem a chave', "i.chave || '', dataBR", "'', dataBR"],
  ['o custo da planilha invertido', '(centavos(valor) - centavos(i.liquido ?? 0)) / 100', '(centavos(i.liquido ?? 0) - centavos(valor)) / 100'],
  ['depois do crédito usa o saldo', 'const valor = creditado && i.bruto != null ? i.bruto : i.saldo;', 'const valor = i.saldo;'],
];
const orig = fs.readFileSync(ARQ, 'utf8');
const crlf = orig.includes('\r\n');
const linhas = x => (crlf ? x.replace(/\r?\n/g, '\r\n') : x);
let pegos = 0, total = 0;
try {
  for (const [nome, de0, para0] of defeitos) {
    const de = linhas(de0), para = linhas(para0);
    total++;
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    fs.writeFileSync(ARQ, orig.replace(de, () => para));
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/borderos.test.ts'], { encoding: 'utf8', shell: true });
    fs.writeFileSync(ARQ, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(ARQ, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
