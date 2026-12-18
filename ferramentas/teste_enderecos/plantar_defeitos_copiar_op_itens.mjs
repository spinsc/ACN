// Prova que o teste das regras de "Copiar OP: copiar ou não os itens vendidos" (`teste_copiar_op_itens_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/CopiarOpItens.ts (o que sai quando os itens não vão, a resposta de partida, o texto da janela) e confere que o teste FALHA em cada um.
// A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_copiar_op_itens.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/CopiarOpItens.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── o que sai quando os itens não vão ──
  ['ia', 'sem resposta (undefined) a cópia passa a tirar os itens', 'if (copiarItens !== false) return dados;', 'if (copiarItens === true) return dados;'],
  ['ib', 'a escolha "não copiar" deixa de tirar os itens', 'if (copiarItens !== false) return dados;', 'return dados;'],
  ['ic', 'a OP sem itens continua com a lista de material (BOM) da origem', 'itens_vendidos: [], bom_itens: [], composicao_comercial: [],', 'itens_vendidos: [], composicao_comercial: [],'],
  ['id', 'a OP sem itens continua com os itens vendidos da origem', 'itens_vendidos: [], bom_itens: [], composicao_comercial: [],', 'bom_itens: [], composicao_comercial: [],'],
  ['ie', 'a OP sem itens continua com a composição comercial da origem', 'itens_vendidos: [], bom_itens: [], composicao_comercial: [],', 'itens_vendidos: [], bom_itens: [],'],
  ['if', 'a OP sem itens continua com o kit da origem', 'kit_produto_id: null, kit_nome: null, kit_itens: null,', 'kit_produto_id: null, kit_nome: null,'],
  ['ig', 'a lista vazia vira texto em vez de lista', 'itens_vendidos: [], bom_itens: [],', "itens_vendidos: '', bom_itens: [],"],
  ['ih', 'a cópia estraga os dados que recebeu (em vez de devolver um objeto novo)', 'return { ...dados, ...vazioDosItensVendidos() } as T;', 'Object.assign(dados, vazioDosItensVendidos()); return dados;'],
  ['ii', 'as OPs do lote passam a dividir a mesma lista vazia', 'export const vazioDosItensVendidos = (): Record<string, unknown> => ({', 'const FIXO = { itens_vendidos: [], bom_itens: [], composicao_comercial: [], kit_produto_id: null, kit_nome: null, kit_itens: null };\nexport const vazioDosItensVendidos = (): Record<string, unknown> => FIXO || ({'],
  ['ij', 'a lista das colunas dos itens perde o kit', "export const CAMPOS_DOS_ITENS_VENDIDOS = ['itens_vendidos', 'bom_itens', 'composicao_comercial', 'kit_produto_id', 'kit_nome', 'kit_itens', 'bom_estrutura'];", "export const CAMPOS_DOS_ITENS_VENDIDOS = ['itens_vendidos', 'bom_itens', 'composicao_comercial'];"],
  // ── as respostas sobre o carro ──
  ['ik', 'sem os itens, as respostas sobre o carro continuam indo', 'boolean => copiarItens !== false;', 'boolean => true;'],
  ['il', 'com os itens, as respostas sobre o carro deixam de ir', 'boolean => copiarItens !== false;', 'boolean => false;'],
  ['im', 'sem resposta (undefined), as respostas sobre o carro deixam de ir', 'boolean => copiarItens !== false;', 'boolean => copiarItens === true;'],
  // ── a janela só pergunta quando há o que copiar ──
  ['in', 'a contagem de itens aceita o que não é lista', 'return Array.isArray(lista) ? lista.length : 0;', 'return lista ? (lista as { length: number }).length : 0;'],
  ['io', 'a contagem de itens estoura com a OP nula', '(origem as { itens_vendidos?: unknown } | null | undefined)?.itens_vendidos', '(origem as { itens_vendidos?: unknown }).itens_vendidos'],
  ['ip', 'a contagem de itens conta sempre um a mais', 'Array.isArray(lista) ? lista.length : 0;', 'Array.isArray(lista) ? lista.length + 1 : 0;'],
  // ── o texto da janela ──
  ['iq', 'sem os itens, a janela continua dizendo que leva a lista de material e as respostas', "...(comItens ? ['lista de material (BOM) e as respostas sobre o carro'] : []),", "'lista de material (BOM) e as respostas sobre o carro',"],
  ['ir', 'com os itens, a janela deixa de dizer que leva a lista de material e as respostas', "...(comItens ? ['lista de material (BOM) e as respostas sobre o carro'] : []),", '...[],'],
  ['is', 'sem os itens, a janela continua dizendo que leva os itens vendidos', "      : 'resumo dos serviços, especificações, serviço de terceiro e observações',", "      : 'itens vendidos (com quem separa cada linha), resumo dos serviços, especificações, serviço de terceiro e observações',"],
  ['it', 'sem resposta, o texto da janela passa a ser o de "sem itens"', 'const comItens = copiarItens !== false;', 'const comItens = copiarItens === true;'],
  ['iu', 'o "não leva" diz que os itens ficam para trás mesmo quando eles vão', "...(copiarItens === false ? ['os itens vendidos,", "...(copiarItens !== false ? ['os itens vendidos,"],
  ['iv', 'sem os itens, o "não leva" não diz onde lançá-los', 'quem copia lança os itens de cada OP em "Editar OP"', 'quem copia resolve depois'],
  ['iw', 'o "não leva" esquece de dizer o que é de cada carro (chassi e placa)', "    'chassi, placa, seriais dos itens e a data de chegada do veículo',\n", ''],
  // ── o histórico ──
  ['ix', 'o histórico não diz que os itens ficaram para trás', "${copiarItens === false ? ' (sem os itens vendidos: lançar os itens desta OP)' : ''}", "${''}"],
  ['iy', 'o histórico diz que os itens ficaram para trás mesmo quando eles foram', "${copiarItens === false ? ' (sem os itens vendidos", "${copiarItens !== false ? ' (sem os itens vendidos"],
];

const rodar = (copia) => spawnSync(process.execPath, ['teste_copiar_op_itens_regras.mjs'], { cwd: AQUI, encoding: 'utf8', env: { ...process.env, MODULO_COPIAR_OP_ITENS: copia } });

// 1) o teste passa no código de verdade
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já falha no código de verdade; conserte antes de plantar defeitos.\n' + base.stderr); process.exit(2); }
console.log('Linha de base: ' + base.stdout.trim());

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em CopiarOpItens.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `CopiarOpItens.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
