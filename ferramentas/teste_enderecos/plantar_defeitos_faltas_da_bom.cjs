// Planta defeitos em src/FaltasDaBom.ts (Onda 2 do PCP), um de cada vez, roda o teste de regra (Vitest) e confere que cada um é pego. O arquivo volta ao normal no fim.
// Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_faltas_da_bom.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');
const alvo = path.join(raiz, 'src', 'FaltasDaBom.ts');
const guardado = fs.readFileSync(alvo);
const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');

const defeitos = [
  ['não desconta o que a BOM já tem (dobra)', 'falta[c] = arred(falta[c] - usa); sobra[i] = arred(sobra[i] - usa);', 'sobra[i] = arred(sobra[i] - usa);'],
  ['a mesma linha conta duas vezes', 'sobra[i] = arred(sobra[i] - usa);', ''],
  ['ignora o pai na primeira passada', 'chaveLinha(l) === chaveLinha(c)', 'false'],
  ['BOM antiga sem pai não conta', "chaveDoItem(l) === chaveDoItem(c) && !(!l.pai_item_id && vendidos.has(String(l.item_id)))", 'false'],
  ['linha vendida conta como instalação', ' && !(!l.pai_item_id && vendidos.has(String(l.item_id)))));', '));'],
  ['o Conjunto entra na lista', 'const pedidas = (calculado || []).filter((c) => !conj.has(String(c.item_id)));', 'const pedidas = [...(calculado || [])];'],
  ['não aponta o que está a mais', 'if (sobra[i] <= 0 || !daEstrutura.has(k)', 'if (true || !daEstrutura.has(k)'],
  ['a mais inclui o que não é da estrutura', '!daEstrutura.has(k) || ', ''],
  ['lista vazia passa', "if (!lista.length) return [{ tipo: 'vazia', texto: 'a lista de material está vazia' }];", ''],
  ['zero passa', "String(v ?? '').trim() !== '' && num(v) > 0", "String(v ?? '').trim() !== '' && num(v) >= 0"],
  ['vírgula não vale', ".replace(',', '.'))", ')'],
  ['desativado passa', 'desativados.has(String(l.item_id))', 'false'],
  ['Conjunto como linha passa', 'conj.has(String(l.item_id)));\n  const saida', 'false);\n  const saida'],
  ['pergunta sem resposta não avisa', 'if (situacao.pendentes) s.push', 'if (false) s.push'],
  ['chicote a definir não avisa', 'if (situacao.semRegra) s.push', 'if (false) s.push'],
  ['nunca adaptado não avisa', 'if (situacao.nunca) s.push', 'if (false) s.push'],
  ['sem veículo não avisa', 'if (situacao.semVeiculo) s.push', 'if (false) s.push'],
  ['item sem código não avisa', 'if (semCodigo.length) s.push', 'if (false) s.push'],
  ['a frase perde o "Não foi possível"', 'Não foi possível ${oQue}', 'Não deu para ${oQue}'],
];

let pegos = 0, semAlvo = 0;
try {
  for (const [nome, de, para] of defeitos) {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'src/__tests__/regras/faltas_da_bom.test.ts'], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
    if (r.status !== 0) pegos++; else console.log('ESCAPOU — ' + nome);
  }
} finally {
  fs.writeFileSync(alvo, guardado);
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === defeitos.length ? 0 : 1);
