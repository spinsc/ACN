// Planta defeitos de propósito, um de cada vez, e confere que os testes da carga do Focco (24/12/2026) os pegam
// (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_carga_do_focco.cjs). O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ARQ = 'src/CargaDoFocco.ts';
const defeitos = [
  ['títulos só pelo vencimento', ' && t.some(c => /valor|saldo|aberto|vlr/.test(c) && c.length < 40)', ''],
  ['prefere o valor original ao saldo', 'achar(/saldo/, /aberto/,', 'achar('],
  ['o fornecedor não se sugere', "? achar(/fornec/, /favorecido|credor|cedente/, /raz[a]?o social/, /^nome/)", '? -1'],
  ['o cliente do a receber sugere o fornecedor', ': achar(/cliente/, /sacado|devedor/', ': achar(/sacado|devedor/'],
  ['dia que não existe passa', 'x.getUTCFullYear() !== a || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d || ', ''],
  ['mês e dia trocados', 'Number(br[2]), Number(br[1]))', 'Number(br[1]), Number(br[2]))'],
  ['o número do Excel um dia adiantado', 'Date.UTC(1899, 11, 30)', 'Date.UTC(1899, 11, 31)'],
  ['ano antigo passa', ' || a < 2000 || a > 2100', ''],
  ['negativo vira positivo', 'lido.valor * sinal', 'lido.valor'],
  ['sem arredondar o centavo', 'const arredonda = (n: number) => Math.round(n * 100) / 100;', 'const arredonda = (n: number) => n;'],
  ['CNPJ numérico sem o zero', "if (d.length >= 12 && d.length < 14) d = d.padStart(14, '0');", 'if (false) d = d;'],
  ['documento pela metade passa', "return d.length === 11 || d.length === 14 ? d : '';", 'return d;'],
  ['a parcela junta não se separa', 'if (junto) { n = junto[1];', 'if (false) { n = junto![1];'],
  ['zeros da frente ficam', ".replace(/^0+/, '')", ''],
  ['chave da nota vira número', "digitos.length > 12 ? '' : digitos", 'digitos'],
  ['total entra como conta', '|| /^(sub)?total/.test(semAcento(nome))', ''],
  ['linha sem vencimento entra', "if (!vencimento) problema =", 'if (false) problema ='],
  ['valor zero entra', 'else if (v.valor <= 0)', 'else if (v.valor < 0)'],
  ['sem nome entra', "else if (nome.length < 2) problema = 'Sem o nome.';", ''],
  ['antes do início entra', "antes: !problema && !!vencimento && vencimento < INICIO_DA_CARGA,", 'antes: false,'],
  ['o 1º de dezembro fica de fora', 'vencimento < INICIO_DA_CARGA', 'vencimento <= INICIO_DA_CARGA'],
  ['prontas com problema', '!l.problema && !l.antes', '!l.antes'],
  ['sem empresa confere', "if (!empresa) return 'Escolha a empresa desta planilha.';", ''],
  ['sem coluna obrigatória confere', 'if (falta.length) return', 'if (false) return'],
  ['sem limite de linhas', 'if (boas > LIMITE_DA_CARGA)', 'if (boas > 999999)'],
  ['o banco recebe o nº da parcela no lugar do texto', 'parcela_texto: l.parcelaTexto,', 'parcela_texto: String(l.parcela ?? \'\'),'],
  ['resposta sem linhas vale', ' || !Array.isArray(d.linhas)', ''],
  ['situação estranha passa', " || (x.situacao !== 'entra' && x.situacao !== 'repetida')", ''],
  ['o problema some na tela', "l.problema ? 'problema' :", ''],
  ['a soma do resumo em reais', 'r[s].centavos += Math.round((l.valor || 0) * 100);', 'r[s].centavos += l.valor || 0;'],
  ['o que pede atenção não vem primeiro', 'ORDEM[situacaoNaTela(a, c)] - ORDEM[situacaoNaTela(b, c)] || ', ''],
  ['a coluna 26 errada', 'n = Math.floor((n - 1) / 26)', 'n = Math.floor(n / 26)'],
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
    const r = spawnSync('npx', ['vitest', 'run', 'src/__tests__/regras/carga_do_focco.test.ts'], { encoding: 'utf8', shell: true });
    fs.writeFileSync(ARQ, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(ARQ, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
