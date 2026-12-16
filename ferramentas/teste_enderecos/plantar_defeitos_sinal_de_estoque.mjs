// Prova que o teste das regras do sinal de falta de estoque (`teste_sinal_de_estoque_regras.mjs`, Onda 2 do Almoxarifado, item 2.4) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa
// CÓPIA de src/SinalDeEstoque.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_sinal_de_estoque.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/SinalDeEstoque.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

const DEFEITOS = [
  ['sa', 'o estoque igual à necessidade vira falta', "if (precisa > saldo + 1e-9)", "if (precisa >= saldo)"],
  ['sb', 'a falta só aparece quando passa de uma unidade inteira', "if (precisa > saldo + 1e-9)", "if (precisa > saldo + 1)"],
  ['sc', 'item sem controle de estoque acusa falta', "if (!item || !item.controla_estoque) continue;", "if (!item) continue;"],
  ['sd', 'item que não veio na leitura acusa falta (cai em "sem saldo")', "if (!item || !item.controla_estoque) continue;", "if (item && !item.controla_estoque) continue;"],
  ['se', 'o que a OP já baixou não é descontado', "num(l.quantidade) - (jaBaixado.get(id) || 0)", "num(l.quantidade)"],
  ['sf', 'o que a OP já baixou é somado em vez de descontado', "num(l.quantidade) - (jaBaixado.get(id) || 0)", "num(l.quantidade) + (jaBaixado.get(id) || 0)"],
  ['sg', 'os itens iguais da lista não são somados', "for (const l of agruparItensIguais(o!.bom_itens as never)) {", "for (const l of (o!.bom_itens as never[])) {"],
  ['sh', 'a falta é calculada ao contrário', "falta: arred(precisa - saldo)", "falta: arred(saldo - precisa)"],
  ['si', 'o saldo em texto com vírgula não é lido', "const num = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.'));", "const num = (v: unknown): number => { const n = Number(String(v ?? ''));"],
  ['sj', 'OP fora da etapa de separar entra na conta', "if (o.status_geral !== etapa) return false;", ""],
  ['sk', 'Venda para Envio entra na conta', "if (o.tipo_projeto === TIPO_VENDA_ENVIO) return false;", ""],
  ['sl', 'o Telecom entra na conta (não tem estoque)', "if (!o || doTelecom) return false;", "if (!o) return false;"],
  ['sm', 'OP sem lista de material entra na conta', "return Array.isArray(o.bom_itens) && o.bom_itens.length > 0;", "return true;"],
  ['sn', 'a leitura pede os cadastros de OP que não entra', "    if (!entraNoSinalDeEstoque(o, doTelecom, etapa)) continue;\n    for (const l of o.bom_itens", "    for (const l of (o.bom_itens as never[]) || []"],
  ['so', 'a leitura repete o mesmo cadastro', "const ids = new Set<string>();", "const ids: string[] = [];"],
  ['sp', 'o mapa traz também as OPs sem falta', "if (f.length) mapa.set(String(o.id), f);", "mapa.set(String(o.id), f);"],
  ['sq', 'o mapa busca o que a OP baixou no id errado', "baixadoPorOp.get(String(o.id)) || new Map()", "baixadoPorOp.get(String(o.opl)) || new Map()"],
  ['sr', 'o selo de um item não diz o nome', "f.length === 1 ? `Estoque não cobre: ${f[0].nome}`", "f.length === 1 ? `Estoque não cobre`"],
  ['ss', 'o selo de vários itens erra a contagem', "`Estoque não cobre ${f.length} itens`", "`Estoque não cobre ${f.length + 1} itens`"],
  ['sx', 'no PCP a fila do Almoxarifado passaria a somar OPs do PCP', "const ETAPA_DA_SEPARACAO = 'Aguardando Almox';", "const ETAPA_DA_SEPARACAO = 'Em Espera PCP';"],
  ['sy', 'o selo do PCP não diz que o saldo é o livre', "${noPcp ? ' livre' : ''}", ""],
  ['st', 'o detalhe esquece de avisar que é só um aviso', "'É só um aviso: confira na separação.'", "''"],
  ['su', 'o detalhe esquece o código do item', "${x.codigo ? ` (cód ${x.codigo})` : ''}", ""],
  ['sv', 'o detalhe esquece quanto falta', " — faltam ${fmt(x.falta)}", ""],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_sinal_de_estoque_regras.mjs')], { env: { ...process.env, MODULO_SINAL: modulo }, encoding: 'utf8' });

const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `SinalDeEstoque.${id}.ts`);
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
