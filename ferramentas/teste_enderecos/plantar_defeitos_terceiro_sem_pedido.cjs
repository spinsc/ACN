// Planta defeitos em src/TerceiroSemPedido.ts (item 5.5 do PLANO_PCP.md), um de cada vez, roda o teste de regra (Vitest) e confere que cada um é pego.
// O arquivo volta ao normal no fim, aconteça o que acontecer. Da raiz do projeto: node ferramentas/teste_enderecos/plantar_defeitos_terceiro_sem_pedido.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const defeitos = [
  ['a marca vale com qualquer valor verdadeiro-ish', "op.servico_terceiro === true", "!!op.servico_terceiro"],
  ['OP sem a marca é conferida', "if (estaMarcada(o) && o.id != null && !encerrada(o))", "if (o.id != null && !encerrada(o))"],
  ['OP sem id é conferida', "if (estaMarcada(o) && o.id != null && !encerrada(o))", "if (estaMarcada(o) && !encerrada(o))"],
  ['OP encerrada é conferida', "if (estaMarcada(o) && o.id != null && !encerrada(o))", "if (estaMarcada(o) && o.id != null)"],
  ['a lista de ids repete', "return [...new Set(ids)];", "return ids;"],
  ['"Faturado e Disponivel para Entrega" deixa de ser encerrada', "ETAPAS_SEM_KIT.includes(String(op.status_geral))", "String(op.status_geral) === 'Faturado' || String(op.status_geral) === 'Cancelado'"],
  ['serviço cancelado conta como pedido', "(lista || []).some((s) => s && s.status !== 'cancelado')", "(lista || []).some((s) => !!s)"],
  ['lista vazia conta como pedido', "(lista || []).some((s) => s && s.status !== 'cancelado')", "!lista || lista.length === 0 || (lista || []).some((s) => s && s.status !== 'cancelado')"],
  ['sem a leitura afirma "sem pedido"', "if (!op || !comPedido || !estaMarcada(op) || op.id == null || encerrada(op)) return false;\n  return !comPedido.has(String(op.id));", "if (!op || !estaMarcada(op) || op.id == null || encerrada(op)) return false;\n  return !comPedido || !comPedido.has(String(op.id));"],
  ['OP sem a marca leva o selo', "if (!op || !comPedido || !estaMarcada(op) || op.id == null || encerrada(op)) return false;", "if (!op || !comPedido || op.id == null || encerrada(op)) return false;"],
  ['OP encerrada leva o selo', "if (!op || !comPedido || !estaMarcada(op) || op.id == null || encerrada(op)) return false;", "if (!op || !comPedido || !estaMarcada(op) || op.id == null) return false;"],
  ['o selo some de quem tem pedido ao contrário', "return !comPedido.has(String(op.id));", "return comPedido.has(String(op.id));"],
  ['o id numérico não casa com o texto', "return !comPedido.has(String(op.id));", "return !comPedido.has(op.id as string);"],
  ['o lote conta todas as unidades', "(ops || []).filter((o) => semPedido(o, comPedido)).length", "(ops || []).length"],
  ['singular no plural', "n === 1 ? '1 unidade com terceiro sem pedido'", "n === 0 ? '1 unidade com terceiro sem pedido'"],
  ['o selo muda de nome', "export const TEXTO_DO_SELO = 'Terceiro sem pedido';", "export const TEXTO_DO_SELO = 'Sem terceiro';"],
  ['a dica esquece de dizer que não trava', " Não trava nada.';", "';"],
];

let pegos = 0, semAlvo = 0;
const alvo = path.join(raiz, 'src/TerceiroSemPedido.ts');
const guardado = fs.readFileSync(alvo);
const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', 'src/__tests__/regras/terceiro_sem_pedido.test.ts'], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
    if (r.status !== 0) pegos++; else console.log('ESCAPOU — ' + nome);
  }
} finally {
  fs.writeFileSync(alvo, guardado);
}
console.log(`\n${pegos} de ${defeitos.length} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === defeitos.length ? 0 : 1);
