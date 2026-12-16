// Prova que `teste_pedir_item_regras.mjs` (plano 2.1, 16/12/2026) não é de enfeite: planta, um de cada vez, defeitos numa CÓPIA de src/PedirItemDoKit.ts (em saida/copias_contratos/) e confere que o teste falha.
// Como rodar: node plantar_defeitos_pedir_item.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const TESTE = 'teste_pedir_item_regras.mjs';

const PEDIR = 'PedirItemDoKit';
const VARIAVEL = { [PEDIR]: 'MODULO_PEDIR_ITEM' };

const DEFEITOS = [
  ['aa', PEDIR, 'a falta ignora o separado', 'const f = arred(num(l?.planejado) - Math.max(0, num(l?.separado)));', 'const f = arred(num(l?.planejado));'],
  ['ab', PEDIR, 'separado a mais vira falta negativa', 'return f > 0 ? f : 0;', 'return f;'],
  ['ac', PEDIR, 'a vírgula do decimal não é lida', "const num = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.'));", 'const num = (v: unknown): number => { const n = Number(v ?? 0);'],
  ['ad', PEDIR, 'aceita quantidade zero', 'if (q.valor === undefined || q.valor <= 0)', 'if (q.valor === undefined || q.valor < 0)'],
  ['ae', PEDIR, 'aceita sem motivo', 'if (texto(motivo).length < 3)', 'if (texto(motivo).length < 0)'],
  ['af', PEDIR, 'o pedido do estoque conta de qualquer OP', 'return !!itemId && texto(p.vinculo_id) === itemId && texto(p.opl) === texto(opl);', 'return !!itemId && texto(p.vinculo_id) === itemId;'],
  ['ag', PEDIR, 'linha sem cadastro casa com pedido do estoque vazio', 'return !!itemId && texto(p.vinculo_id) === itemId', 'return texto(p.vinculo_id) === itemId'],
  ['ah', PEDIR, 'o pedido de outra OP conta', "if (p.vinculo_tipo !== 'op' || texto(p.vinculo_id) !== texto(opId)) return false;", "if (p.vinculo_tipo !== 'op') return false;"],
  ['ai', PEDIR, 'o nome é comparado sem ignorar espaço e maiúscula', "const norm = (v: unknown): string => texto(v).normalize('NFD')", "const norm = (v: unknown): string => String(v ?? '').normalize('NFD')"],
  ['aj', PEDIR, 'item pelo id não casa', '(!!itemId && texto(i?.item_id) === itemId) || ', ''],
  ['ak', PEDIR, 'pedido recebido continua valendo', 'const abertos = pedidos.filter((p) => !COMPRA_ENCERRADA.includes(texto(p?.status_compra)));', 'const abertos = pedidos;'],
  ['al', PEDIR, 'demanda entregue continua valendo', ' && !FABRICACAO_FECHADA.includes(texto(d?.status))', ''],
  ['am', PEDIR, 'a requisição não leva a prioridade', 'prioridade: PRIORIDADE_OP_PARADA,', "prioridade: '',"],
  ['an', PEDIR, 'a requisição não leva o prazo da OP', '    prazo,\n    vinculo', '    prazo: null,\n    vinculo'],
  ['ao', PEDIR, 'a requisição não é ligada à OP', "vinculo: { tipo: 'op',", "vinculo: { tipo: 'estoque',"],
  ['ap', PEDIR, 'o item perde o id do cadastro', "...(texto(linha?.item_id) ? { item_id: texto(linha?.item_id) } : {})", ''],
  ['aq', PEDIR, 'o motivo vai com os espaços', 'descricao: texto(motivo),', 'descricao: motivo,'],
  ['ar', PEDIR, 'o aviso não diz o setor', 'setor ? `pedido ao setor', 'false ? `pedido ao setor'],
];

const original = (nome) => path.resolve(AQUI, '../../src', `${nome}.ts`);
const fontes = Object.fromEntries([PEDIR].map(n => [n, fs.readFileSync(original(n), 'utf8').replace(/\r\n/g, '\n')]));
const rodar = (env) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, ...env }, encoding: 'utf8' });
const base = rodar({});
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log(`sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, arquivo, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fontes[arquivo].split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${arquivo}.${id}.ts`);
  fs.writeFileSync(copia, fontes[arquivo].replace(de, () => para));
  const r = rodar({ [VARIAVEL[arquivo]]: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^PedirItemDoKit\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
