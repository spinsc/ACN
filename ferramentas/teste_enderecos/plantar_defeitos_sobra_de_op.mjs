// Prova que `teste_sobra_de_op_regras.mjs` (16/12/2026) não é de enfeite: planta, um de cada vez, defeitos numa CÓPIA de src/SobraDeOp.ts (em saida/copias_contratos/) e confere que o teste falha.
// Como rodar: node plantar_defeitos_sobra_de_op.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const TESTE = 'teste_sobra_de_op_regras.mjs';

const DEFEITOS = [
  ['aa', 'resposta sem ok vale como vazia', 'if (!r || r.ok !== true || !Array.isArray(r.ops))', 'if (!r || !Array.isArray(r.ops))'],
  ['ab', 'op sem lista de itens passa', 'ops.some((o) => !o || !o.opl_id || !Array.isArray(o.itens))', 'ops.some((o) => !o || !o.opl_id)'],
  ['ac', 'a quantidade fica em texto', 'quantidade: Number(i.quantidade) || 0', 'quantidade: i.quantidade'],
  ['ad', 'excluída vira cancelada', "if (o.excluida) return 'Excluída';", ''],
  ['ae', 'a cancelada pode ficar guardada', "o.status !== 'Cancelado';", 'true;'],
  ['af', 'o campo vem com ponto', "String(i.quantidade).replace('.', ',')", 'String(i.quantidade)'],
  ['ag', 'campo vazio vale zero', 'if (v.vazio) return', 'if (v.vazio) continue; if (false) return'],
  ['ah', 'aceita mais que o baixado', 'v.valor! > i.quantidade + 0.0005', 'v.valor! > i.quantidade + 500'],
  ['ai', 'o zero entra na lista', 'if (v.valor! > 0) linhas.push', 'if (v.valor! >= 0) linhas.push'],
  ['aj', 'tudo zero grava mesmo assim', 'if (!linhas.length) return', 'if (false) return'],
  ['ak', 'a dica do botão é sempre a mesma', "podeFicarGuardado(o) ? 'Fica guardado com a OP' : 'Nada voltou'", "'Nada voltou'"],
  ['al', 'a pergunta lista o que não vai', 'o.itens.filter((i) => porItem.has(i.item_id))', 'o.itens'],
  ['am', 'a pergunta não fala do resto', 'const sobra = o.itens.some(', 'const sobra = false && o.itens.some('],
  ['an', 'o resto da cancelada fica "guardado"', "podeFicarGuardado(o) ? '\\n\\nO que não voltou continua guardado com a OP.' : '\\n\\nO que não voltou fica como usado.'", "'\\n\\nO que não voltou continua guardado com a OP.'"],
  ['ao', 'sem devolver diz o contrário', 'export const perguntaSemDevolver = (o: OpComSobra): string => podeFicarGuardado(o)', 'export const perguntaSemDevolver = (o: OpComSobra): string => !podeFicarGuardado(o)'],
];

const original = path.resolve(AQUI, '../../src/SobraDeOp.ts');
const fonte = fs.readFileSync(original, 'utf8').replace(/\r\n/g, '\n');
const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, ...env }, encoding: 'utf8' });
const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log(`sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `SobraDeOp.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar({ MODULO_SOBRA: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^SobraDeOp\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
