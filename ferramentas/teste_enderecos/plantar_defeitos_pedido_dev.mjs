// Prova que o teste das regras do pedido de desenvolvimento (`teste_pedido_dev_regras.mjs`, PCP 3.3) não é de enfeite: planta, UM DE CADA VEZ, defeitos numa cópia de src/PedidoDevRegras.ts.
// As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_pedido_dev.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/PedidoDevRegras.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

const DEFEITOS = [
  ['a', 'o desativado é avisado', 'u && u.ativo !== false && ', 'u && '],
  ['b', 'a conta de teste é avisada', ' && !ehContaDeTeste(u)', ''],
  ['c', 'sem o perfil, ninguém é avisado', "if (!daqui.length) daqui =", "if (false) daqui ="],
  ['d', 'o Admin com a aba entra', "u.perfil !== 'Admin' && ", ''],
  ['e', 'quem tem a aba entra mesmo havendo o perfil', "if (!daqui.length) daqui = validos", "daqui = validos"],
  ['f', 'o pedido esquece o "preciso para"', "${precisoPara ? `, preciso para ${dataBR(precisoPara)}` : ''}", ''],
  ['g', 'o pedido esquece a prioridade', "${prioridade ? ` — ${prioridade}` : ''}", ''],
  ['h', 'a entrega sempre diz que o PCP pode liberar', "entregues === total ? ", 'true ? '],
  ['i', 'o lote não vê o pedido', " || (p.opl_ids || []).includes(opId)", ''],
  ['j', 'item cancelado conta', " && i.situacao !== 'cancelado'", ''],
  ['k', 'previsão antes do preciso vira atraso', "previsao > preciso && ", ''],
  ['l', 'depois do preciso não é atraso', "atrasado: atrasado || depois", 'atrasado'],
  ['m', 'tudo entregue atrasa', "entregues < meus.length && !!limite", '!!limite'],
  ['n', 'vence hoje já atrasa', "limite < hoje;", 'limite <= hoje;'],
  ['o', 'a previsão mais cedo vence', "previsoes[previsoes.length - 1]", 'previsoes[0]'],
  ['p', 'o preciso mais tarde vence', "const preciso = precisos[0] || '';", "const preciso = precisos[precisos.length - 1] || '';"],
  ['q', 'a lista não vem em ordem', ".sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))", ''],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_pedido_dev_regras.mjs')], { env: { ...process.env, MODULO_PEDIDO_DEV: modulo }, encoding: 'utf8' });
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
let pegos = 0, plantados = 0;
for (const [id, nome, de, para] of DEFEITOS) {
  if (fonte.split(de).length !== 2) { console.error(`ÂNCORA ${id}: não achei uma vez só — ${de.slice(0, 80)}`); process.exitCode = 1; continue; }
  plantados++;
  const copia = path.join(COPIAS, `pedidodev_${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  if (r.status !== 0) { pegos++; console.log(`PEGO     ${id}  ${nome}`); }
  else { console.log(`PASSOU!  ${id}  ${nome}`); process.exitCode = 1; }
}
console.log(`\n${plantados} defeitos plantados, ${pegos} pegos`);
