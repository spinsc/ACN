// Planta defeitos nas contas da visão por empresa (um de cada vez) e confere que os testes pegam. Rodar da raiz: node ferramentas/teste_fiscal/plantar_defeitos_visao_por_empresa.cjs
const fs = require('fs');
const { execSync } = require('child_process');
const ARQ = 'src/VisaoPorEmpresa.ts';
const defeitos = [
  ["o.status_geral !== 'Cancelado' && o.tipo_projeto !== 'Garantia'", "o.status_geral !== 'Cancelado'", 'garantia vira faturamento'],
  ["o.dia && o.status_geral !== 'Cancelado' &&", 'o.dia &&', 'OP cancelada vira faturamento'],
  ['const valor = valorDaUnidade(o as unknown as Parameters<typeof valorDaUnidade>[0], divisor);', 'const valor = o.valor_total;', 'o lote conta o valor inteiro em cada unidade'],
  ['entre: cnpjsNossos.has(digitos(o.cliente_doc)) }];', 'entre: false }];', 'venda entre as duas soma'],
  [".filter(o => o.dia && o.status !== 'Cancelado' && centavos(o.valor_total) > 0)", '.filter(o => o.dia && centavos(o.valor_total) > 0)', 'OS cancelada conta'],
  ["return titulos.filter(t => t.situacao !== 'cancelado')", 'return titulos.filter(() => true)', 'conta cancelada conta'],
  ['dia: t.competencia || t.emissao_dia || null', 'dia: t.emissao_dia || null', 'ignora o mês de referência'],
  ['!d.titulo_id && !d.parcelado', '!d.parcelado', 'despesa conta duas vezes'],
  ['!d.titulo_id && !d.parcelado', '!d.titulo_id', 'contrato parcelado conta inteiro'],
  ["codigoDaEmpresa(d.empresa), centavos: centavos(d.valor)", "codigoDaEmpresa(d.empresa) ?? 'ACN', centavos: centavos(d.valor)", 'sem empresa vira ACN'],
  ["c.ACN + c.DETECH + c.sem : c[filtro]", 'c.ACN + c.DETECH : c[filtro]', 'o total esquece o sem empresa'],
  ['if (l.entre) { entre[l.tipo] += l.centavos; continue; }', '', 'o que é entre as duas entra na soma'],
  ['if (mes > mesAtual) { futuros += 1; continue; }', '', 'mês futuro aparece'],
  ['mes < PRIMEIRO_MES_COMPLETO', 'false', 'não marca os meses incompletos'],
  ["t.situacao === 'aberto' && !t.antes_do_inicio && !t.entre_empresas", "t.situacao === 'aberto' && !t.entre_empresas", 'em aberto soma o que era do sistema antigo'],
];
let pegos = 0;
for (const [antes, depois, nome] of defeitos) {
  const original = fs.readFileSync(ARQ, 'utf8');
  const lf = original.replace(/\r\n/g, '\n');
  if (lf.split(antes).length !== 2) { console.log('TRECHO NÃO ACHADO: ' + nome); continue; }
  fs.writeFileSync(ARQ, lf.replace(antes, () => depois));
  let falhou = false;
  try { execSync('npx vitest run visao_por_empresa', { stdio: 'ignore', timeout: 240000 }); } catch { falhou = true; }
  finally { fs.writeFileSync(ARQ, original); }
  console.log((falhou ? 'pego    ' : 'ESCAPOU ') + nome);
  if (falhou) pegos++;
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos.`);
process.exit(pegos === defeitos.length ? 0 : 1);
