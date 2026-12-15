// Prova que o teste das regras da falta de material (`teste_falta_de_material_regras.mjs`, Onda 2 do Almoxarifado, itens 2.1 e 2.2) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa
// CÓPIA de src/FaltaDeMaterial.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_falta_de_material.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/FaltaDeMaterial.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar. (Dois defeitos pensados — planejado zero oferecido e quantidade vazia aceita — são EQUIVALENTES ao código
// certo, porque outra conta da mesma regra já os barra: não mudam o comportamento e por isso saíram.)
const DEFEITOS = [
  ['fa', 'o item completo continua sendo oferecido', "if (planejado <= 0 || falta <= 0) return;", "if (planejado <= 0) return;"],
  ['fc', 'a quantidade que falta é o planejado inteiro (ignora o já separado)', "const falta = arred(planejado - separado);", "const falta = planejado;"],
  ['fd', 'separado negativo aumenta o que falta', "const separado = arred(Math.max(0, num(l?.separado)));", "const separado = arred(num(l?.separado));"],
  ['fe', 'a vírgula da quantidade digitada não vale', "const n = Number(String(v ?? '').replace(',', '.'));", "const n = Number(String(v ?? ''));"],
  ['ff', 'a linha sem nome some em vez de aparecer como item sem nome', "|| 'Item sem nome'", "|| ''"],
  ['fg', 'a OP com lista deixa confirmar sem marcar item (falta)', "if (temLista && !escolhidos.length) return tipo === 'falta' ?", "if (false && temLista && !escolhidos.length) return tipo === 'falta' ?"],
  ['fh', 'a pendência com lista deixa confirmar sem marcar item', "'Marque os itens que ficam pendentes na lista.'", "''"],
  ['fi', 'a quantidade zero é aceita', "e.quantidade === null || !Number.isFinite(e.quantidade) || e.quantidade <= 0", "e.quantidade === null || !Number.isFinite(e.quantidade)"],
  ['fk', 'o motivo deixa de ser obrigatório', "if (!String(texto || '').trim()) return tipo === 'falta' ?", "if (false) return tipo === 'falta' ?"],
  ['fl', 'o motivo só de espaços vale', "if (!String(texto || '').trim()) return", "if (!String(texto || '')) return"],
  ['fm', 'a OP sem lista passa a exigir item', "if (temLista && !escolhidos.length)", "if (!escolhidos.length)"],
  ['fn', 'o texto esquece o código do item', "${e.codigo ? ` (cód ${e.codigo})` : ''}", ""],
  ['fo', 'o texto esquece a unidade', "${e.unidade ? ' ' + e.unidade : ''}", ""],
  ['fp', 'o texto esquece o motivo', "return [itens, motivo].filter(Boolean).join(' — ');", "return itens;"],
  ['fq', 'o texto usa ponto decimal', "n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })", "String(n)"],
  ['fr', 'o texto com o item sem quantidade escreve "null"', "e.quantidade !== null && Number.isFinite(e.quantidade) ? `${fmtQuantidade(e.quantidade)}${e.unidade ? ' ' + e.unidade : ''} ` : ''", "`${e.quantidade} `"],
  ['fs', 'quem aponta a falta também é avisado', "!(autorId && String(u.id) === String(autorId))", "true"],
  ['ft', 'o usuário desativado é avisado', "u && u.ativo !== false && !ehContaDeTeste(u)", "u && !ehContaDeTeste(u)"],
  ['fu', 'a conta de teste é avisada', "u && u.ativo !== false && !ehContaDeTeste(u)", "u && u.ativo !== false"],
  ['fv', 'o Admin só com a aba PCP é avisado como PCP', "(u.perfil !== 'Admin' && abasDe(u).includes('pcp'))", "abasDe(u).includes('pcp')"],
  ['fw', 'o PCP só avisa quem tem a aba (o responsável cadastrado não)', "respDe('PCP')(u) || (u.perfil", "(u.perfil"],
  ['fx', 'o responsável de outro perfil vale como o do Compras', "responsaveis.some((r) => String(r.perfil) === perfil && String(r.usuario_id) === String(u.id))", "responsaveis.some((r) => String(r.usuario_id) === String(u.id))"],
  ['fy', 'com responsável de Compras cadastrado, o perfil Compras também é avisado', "const compras = comprasResp.length ? comprasResp : valem.filter((u) => u.perfil === 'Compras');", "const compras = [...comprasResp, ...valem.filter((u) => u.perfil === 'Compras')];"],
  ['fz', 'sem responsável de Compras, quem só tem a aba Compras é avisado', "valem.filter((u) => u.perfil === 'Compras')", "valem.filter((u) => u.perfil === 'Compras' || abasDe(u).includes('compras'))"],
  ['ga', 'sem responsável de Compras, ninguém do Compras é avisado', "const compras = comprasResp.length ? comprasResp : valem.filter((u) => u.perfil === 'Compras');", "const compras = comprasResp;"],
  ['gb', 'quem cai nos dois papéis é avisado duas vezes (o Compras sobrescreve o PCP)', "for (const u of compras) if (!saida.has(String(u.id))) saida.set(", "for (const u of compras) saida.set("],
  ['gc', 'o aviso ao Compras abre a aba errada', "papel: 'Compras', aba: 'compras'", "papel: 'Compras', aba: 'pcp'"],
  ['gd', 'o aviso da pendência diz "falta de material"', "tipo === 'falta' ? 'falta de material' : 'liberada com pendência'", "'falta de material'"],
  ['ge', 'o aviso esquece quem apontou', "(${origem}): ${texto}", ": ${texto}"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_falta_de_material_regras.mjs')], { env: { ...process.env, MODULO_FALTA: modulo }, encoding: 'utf8' });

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
  const copia = path.join(COPIAS, `FaltaDeMaterial.${id}.ts`);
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
