// Planta defeitos nas contas do estoque comparado (um de cada vez) e confere que os testes pegam. Rodar da raiz: node ferramentas/teste_enderecos/plantar_defeitos_estoque_comparado.cjs
const fs = require('fs');
const { execSync } = require('child_process');
const ARQ = 'src/EstoqueComparado.ts';
const defeitos = [
  ['if (p.status !== COMPRADO) continue;', 'if (COMPRA_QUE_NAO_CHEGA.includes(p.status)) continue;', 'conta pedido ainda não comprado'],
  ['x.pedido_id === p.id && !x.encerrado_em', 'x.pedido_id === p.id', 'conta lote já encerrado'],
  ['Math.max(mil(dosLotes.get(l.indice) || 0), mil(entrada?.total_compra || 0))', 'mil(dosLotes.get(l.indice) || 0) + mil(entrada?.total_compra || 0)', 'desconta o lote duas vezes'],
  ['if (entregas.length && entregas.every(e => e.recebida)) continue;', 'if (entregas.some(e => e.recebida) && entregas.length > 1) continue;', 'ignora a linha pela entrega de outra'],
  ['const fator = entrada?.fator || fatores.get(item) || 1;', 'const fator = 1;', 'esquece o fator da unidade'],
  ["p.vinculo_tipo === 'estoque' && p.vinculo_id && p.linhas.length === 1", "p.vinculo_id && p.linhas.length === 1", 'usa o vínculo de qualquer pedido como item'],
  ['if (p.status === COMPRADO || COMPRA_QUE_NAO_CHEGA.includes(p.status)) continue;', 'if (COMPRA_QUE_NAO_CHEGA.includes(p.status)) continue;', 'comprado aparece também como não comprado'],
  ['const chegando = somar([compra, fabricacao]);', 'const chegando = compra;', 'esquece a fabricação'],
  ['const depois = necessidadeDeReposicao({ saldo: somar([item.saldo, chegando]), ...limites });', 'const depois = necessidadeDeReposicao({ saldo: item.saldo, ...limites });', 'vermelho sem contar o que chega'],
  ["depois.precisa ? 'falta' : agora.precisa ? 'coberto' : 'ok'", "agora.precisa ? 'falta' : depois.precisa ? 'coberto' : 'ok'", 'troca vermelho por âmbar'],
  ["if (!item.controla) return", "if (!item.controla && !chegando) return", 'item sem controle vira zero'],
  [".filter(i => i.controla || r.has(i.id) || c.has(i.id) || f.has(i.id))", ".filter(i => i.controla)", 'some o item sem controle com compra'],
  [".filter(i => i.controla || r.has(i.id) || c.has(i.id) || f.has(i.id))", ".filter(i => i.controla || r.has(i.id) || c.has(i.id) || p.has(i.id) || f.has(i.id))", 'entra item só com pedido não comprado'],
  ['atrasada: !!quando && quando < hoje', 'atrasada: false', 'não avisa atraso'],
  ['Math.max(0, mil(quantidade) - mil(consumida))', 'Math.max(0, mil(quantidade))', 'não desconta o que a separação já tirou'],
  ["if (f === 'chegando') return l.compra > 0 || l.fabricacao > 0;", "if (f === 'chegando') return l.compra > 0;", 'filtro ignora a fabricação'],
];
let pegos = 0;
for (const [antes, depois, nome] of defeitos) {
  const original = fs.readFileSync(ARQ, 'utf8');
  const lf = original.replace(/\r\n/g, '\n');
  if (lf.split(antes).length !== 2) { console.log('TRECHO NÃO ACHADO: ' + nome); continue; }
  fs.writeFileSync(ARQ, lf.replace(antes, () => depois));
  let falhou = false;
  try { execSync('npx vitest run estoque_comparado', { stdio: 'ignore', timeout: 240000 }); } catch { falhou = true; }
  finally { fs.writeFileSync(ARQ, original); }
  console.log((falhou ? 'pego    ' : 'ESCAPOU ') + nome);
  if (falhou) pegos++;
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos.`);
process.exit(pegos === defeitos.length ? 0 : 1);
