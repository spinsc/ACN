// Planta defeitos nas regras das notas de serviço (um de cada vez) e confere que os testes pegam. Rodar da raiz: node ferramentas/teste_fiscal/plantar_defeitos_notas_de_servico.cjs
const fs = require('fs');
const { execSync } = require('child_process');
const defeitos = [
  ['src/NotasDeServicoAPagar.ts', "!['segurada', 'ligada', 'dispensada'].includes(situacao)", 'false', 'aceita situação desconhecida'],
  ['src/NotasDeServicoAPagar.ts', 'ligar: esperando && !n.cancelada && n.contas.length > 0', 'ligar: esperando && n.contas.length > 0', 'liga nota cancelada'],
  ['src/NotasDeServicoAPagar.ts', 'criar: esperando && !n.cancelada && (n.valor_liquido ?? 0) > 0', 'criar: esperando && !n.cancelada', 'cria título sem valor'],
  ['src/NotasDeServicoAPagar.ts', 'desfazer: n.situacao === \'ligada\' || n.situacao === \'dispensada\'', "desfazer: n.situacao === 'ligada'", 'dispensada não volta'],
  ['src/NotasDeServicoAPagar.ts', 'esperando.filter(n => !n.cancelada)', 'esperando.filter(() => true)', 'soma a cancelada'],
  ['src/NotasDeServicoAPagar.ts', 'centavos(c.valor) === centavos(n.valor_liquido)) return', 'Math.round(c.valor) === Math.round(n.valor_liquido)) return', 'não vê diferença de centavos'],
  ['src/NotasDeServicoAPagar.ts', 'm.trim().length >= MOTIVO_MINIMO_DA_NOTA', 'm.length >= MOTIVO_MINIMO_DA_NOTA', 'aceita motivo só de espaços'],
  ['src/NotasDeServicoAPagar.ts', "return { texto: m, reler: PEDEM_RELER.includes(c) }", 'return { texto: m, reler: false }', 'não manda ler de novo'],
  ['src/ContasAPagar.ts', "if (o === 'nfse') return 'servico';", "if (o === 'nfse') return 'nota';", 'nota de serviço vira nota de entrada'],
  ['src/ContasAPagar.ts', '<= 60);\n}', '<= 61);\n}', 'janela de 61 dias'],
  ['src/ContasAPagar.ts', "if (!doc || t.situacao === 'cancelado') return [];", 'if (!doc) return [];', 'conta cancelada avisa'],
  ['src/ContasAPagar.ts', "(t.origem === 'nfse' ? outroCaminho(o.origem) : o.origem === 'nfse')", 'true', 'avisa qualquer conta do mesmo prestador'],
  ['src/ContasAPagar.ts', "servico: lerServicoDoTitulo(b.servico),", 'servico: null,', 'perde a nota do título'],
];
let pegos = 0;
for (const [arq, antes, depois, nome] of defeitos) {
  const original = fs.readFileSync(arq, 'utf8');
  const lf = original.replace(/\r\n/g, '\n');
  if (lf.split(antes).length !== 2) { console.log('TRECHO NÃO ACHADO: ' + nome); continue; }
  fs.writeFileSync(arq, lf.replace(antes, () => depois));
  let falhou = false;
  try { execSync('npx vitest run notas_de_servico', { stdio: 'ignore', timeout: 240000 }); } catch { falhou = true; }
  finally { fs.writeFileSync(arq, original); }
  console.log((falhou ? 'pego    ' : 'ESCAPOU ') + nome);
  if (falhou) pegos++;
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos.`);
process.exit(pegos === defeitos.length ? 0 : 1);
