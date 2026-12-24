// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras das contas a receber (24/12/2026) os pega
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_a_receber.cjs). Cada defeito diz o nome, o trecho que existe e o trecho estragado.
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ARQ = 'src/ContasAReceber.ts';
const defeitos = [
  ['o saldo não soma os juros', 'centavos(t.valor) + centavos(t.juros) - centavos(t.recebido)', 'centavos(t.valor) - centavos(t.recebido)'],
  ['o retido não abate', '- centavos(t.retido) - centavos(t.desconto));', '- centavos(t.desconto));'],
  ['o desconto não abate', '- centavos(t.retido) - centavos(t.desconto));', '- centavos(t.retido));'],
  ['o saldo pode ficar negativo', 'Math.max(0, centavos(t.valor)', 'Number(centavos(t.valor)'],
  ['antes do início entra nos totais', 'aberta(t) && !t.antes_do_inicio;', 'aberta(t);'],
  ['a antecipada conta como vencida', "t.vencimento < hoje && t.onde !== 'antecipado';", 't.vencimento < hoje;'],
  ['vence hoje vira vencida', '!!t.vencimento && t.vencimento < hoje && t.onde', '!!t.vencimento && t.vencimento <= hoje && t.onde'],
  ['a data a confirmar não pede ninguém', 'aberta(t) && (t.vencimento_a_confirmar || t.valor_a_confirmar || !t.vencimento);', 'aberta(t) && (t.valor_a_confirmar || !t.vencimento);'],
  ['o selo sem data some', "  if (!t.vencimento) return { familia: 'erro', texto: 'Sem data: defina o prazo' };\n", "  if (!t.vencimento) return { familia: 'neutro', texto: 'A receber' };\n"],
  ['a nota cancelada com dinheiro não avisa', "  if (t.nota_cancelada_com_recebimento) return { familia: 'erro', texto: 'Nota cancelada: confira' };\n", ''],
  ['o parcial some depois de recebida', 'aberta(t) && (t.recebido > 0 || t.retido > 0 || t.desconto > 0);', '(t.recebido > 0 || t.retido > 0 || t.desconto > 0);'],
  ['o somado conta o que é entre as duas', '(empresa !== TODAS_AS_EMPRESAS || !t.entre_empresas)', 'true'],
  ['o somado tira o entre-empresas até de uma só', '(empresa !== TODAS_AS_EMPRESAS || !t.entre_empresas)', '!t.entre_empresas'],
  ['a antecipada entra no "a receber"', "aReceber: somar(abertas.filter(t => t.onde !== 'antecipado')),", 'aReceber: somar(abertas),'],
  ['o total por empresa conta o que não está aberto', 'aReceber: somar(lista.filter(t => t.empresa === e && contaNosTotais(t)', 'aReceber: somar(lista.filter(t => t.empresa === e'],
  ['o filtro "antes do início" mostra cancelada', "t.antes_do_inicio && t.situacao !== 'cancelado';", 't.antes_do_inicio;'],
  ['o filtro "A confirmar" mostra o antes do início', "case 'confirmar': return precisaConfirmar(t) && !t.antes_do_inicio;", "case 'confirmar': return precisaConfirmar(t);"],
  ['a busca não ignora o acento e a maiúscula', ".normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();", ".normalize('NFD').replace(/[̀-ͯ]/g, '');"],
  ['a ordem ignora o vencimento', "String(a.vencimento || '').localeCompare(String(b.vencimento || '')) || ", ''],
  ['o campo ruim vale zero', 'return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;', 'return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;'],
  ['recebe acima do que falta', 'if (r + i + d > saldoEmCentavos(t) + j) return', 'if (r + i + d > saldoEmCentavos(t) * 2 + j) return'],
  ['os juros não ampliam o limite', 'if (r + i + d > saldoEmCentavos(t) + j) return', 'if (r + i + d > saldoEmCentavos(t)) return'],
  ['a baixa aceita conta de outra empresa', "contas.filter(c => c.ativo && c.empresa === empresa)", 'contas.filter(c => c.ativo)'],
  ['a baixa aceita conta desativada', 'contas.filter(c => c.ativo && c.empresa === empresa)', 'contas.filter(c => c.empresa === empresa)'],
  ['dia no futuro passa', "  if (b.dia > hoje) return 'O dia não pode ser no futuro.';\n", ''],
  ['baixa vazia passa', "  if (r + i + d <= 0) return 'Informe o que entrou, o que foi retido ou o desconto.';\n", ''],
  ['o lançamento aceita sem empresa', "  if (!m.empresa) return 'Escolha a empresa que vai receber.';\n", ''],
  ['documento incompleto passa', 'if (doc && doc.length !== 11 && doc.length !== 14) return', 'if (doc && doc.length < 3) return'],
  ['prazo de 400 dias passa', 'Number(prazo) > 365', 'Number(prazo) > 999'],
  ['antecipação maior que a conta', "if (l == null || l <= 0 || l > saldoEmCentavos(t)) return", 'if (l == null || l <= 0) return'],
  ['sair da antecipação não pede motivo', "  if (t.onde === 'antecipado' && o.onde !== 'antecipado') return erroDoMotivo(motivo);\n", ''],
  ['o erro de conta mudada não pede reler', "const PEDEM_RELER = ['CR002', 'CR003', 'CR004', 'CR040', 'CR051', 'CR055'];", "const PEDEM_RELER = ['CR002'];"],
  ['o formato ruim vira lista vazia', '|| !Array.isArray(data.titulos) ||', '||'],
  ['valor ilegível vira zero', 'if (Object.values(n).some(x => !Number.isFinite(x))) return null;', 'if (false) return null;'],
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
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/contas_a_receber.test.ts'], { encoding: 'utf8', shell: true });
    fs.writeFileSync(ARQ, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(ARQ, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
