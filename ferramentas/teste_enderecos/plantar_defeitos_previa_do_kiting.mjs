// Prova que o teste da prévia do kiting (`teste_previa_do_kiting_regras.mjs`, PCP 5.2) não é de enfeite: planta, UM DE CADA VEZ, defeitos numa cópia de src/PreviaDoKiting.ts e confere que o teste FALHA em cada um.
// As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_previa_do_kiting.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(AQUI, '../../src');
const ORIGINAL = path.join(SRC, 'PreviaDoKiting.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
// a cópia mora fora de src/: o import do vizinho passa a ser pelo endereço completo
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n').replace("'./PedidoDaOp'", `'${pathToFileURL(path.join(SRC, 'PedidoDaOp.ts')).href}'`);

const DEFEITOS = [
  ['a', 'o que já reservou gera pedido de novo', " && !op.jaReservados.includes(l.item_id));", ");"],
  ['b', 'item sem controle de estoque pede', "cadastro.get(l.item_id)?.controla && ", ""],
  ['c', 'a reserva desta OP não entra na conta', "for (const l of novas) reservado.set(l.item_id, num(reservado.get(l.item_id)) + l.quantidade);", ""],
  ['d', '"OP parada" sem carro nem prazo', "parada: !item.setor && op.carroOuPrazo", "parada: !item.setor"],
  ['e', 'fabricação marcada como "OP parada"', "parada: !item.setor && op.carroOuPrazo", "parada: op.carroOuPrazo"],
  ['f', 'o que outras OPs pediram não desconta', "jaPedido: jaPedidoParaOps(abertos, l.item_id) + num(planejadoParaOps.get(l.item_id)), ", "jaPedido: num(planejadoParaOps.get(l.item_id)), "],
  ['g', 'no lote, o que a unidade anterior pediu não desconta', "jaPedido: jaPedidoParaOps(abertos, l.item_id) + num(planejadoParaOps.get(l.item_id)), ", "jaPedido: jaPedidoParaOps(abertos, l.item_id), "],
  ['h', 'pedido da pessoa para a OP não segura', "    ?? abertos.compras.find(c => c.vinculo_tipo === 'op' && c.vinculo_id === op.id && temItem(c.itens, itemId));", ";"],
  ['i', 'demanda à mão não segura', "if (aMao) return aMao.titulo || aMao.setor || 'demanda aberta';\n  const fab = abertos.fabricacoes.find(f => f.item_id === itemId && f.opl_id === op.id);", "const fab = abertos.fabricacoes.find(f => f.item_id === itemId && f.opl_id === op.id);"],
  ['j', 'fabricação do sistema para a OP não segura', "const fab = abertos.fabricacoes.find(f => f.item_id === itemId && f.opl_id === op.id);\n  return fab ? fab.numero_demanda", "const fab = undefined;\n  return fab ? fab.numero_demanda"],
  ['k', 'a prateleira é pedida por cada unidade do lote', "if (n.reposicao > 0 && !jaViuPrateleira.has(l.item_id)) {", "if (n.reposicao > 0) {"],
  ['l', 'a prateleira ignora o que já está pedido', "const aberto = emAbertoDaPrateleira(abertos, l.item_id);", "const aberto = null;"],
  ['m', 'dois estados pede uma vez por unidade', "if (!jaViuPrateleira.has(l.item_id)) pedidos.push", "pedidos.push"],
  ['n', 'o lote junta "OP parada" com o resto', "const chave = `${p.para}|${p.item_id}|${p.parada}`;", "const chave = `${p.para}|${p.item_id}`;"],
  ['o', 'a demanda aberta vale para qualquer OP', "temItem(d.itens, itemId) && opIds.some(id => temOp(d.vinculos, id)));", "temItem(d.itens, itemId));"],
  ['p', 'o que é da prateleira conta como pedido sozinho', "p.item_id === itemId && p.para === 'op'", "p.item_id === itemId"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_previa_do_kiting_regras.mjs')], { env: { ...process.env, MODULO_PREVIA: modulo }, encoding: 'utf8' });
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }

const filtro = process.argv[2];
let pegos = 0, plantados = 0;
for (const [id, nome, de, para] of DEFEITOS) {
  if (filtro && !id.startsWith(filtro)) continue;
  if (fonte.split(de).length !== 2) { console.error(`ÂNCORA ${id}: não achei uma vez só — ${de.slice(0, 80)}`); process.exitCode = 1; continue; }
  plantados++;
  const copia = path.join(COPIAS, `previa_${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  if (r.status !== 0) { pegos++; console.log(`PEGO     ${id}  ${nome}`); }
  else { console.log(`PASSOU!  ${id}  ${nome}`); process.exitCode = 1; }
}
console.log(`\n${plantados} defeitos plantados, ${pegos} pegos`);
