// Prova que o teste das regras da Onda 0 do Almoxarifado (`teste_almox_seguro_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/AlmoxarifadoSeguro.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_almox_seguro.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/AlmoxarifadoSeguro.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['ua', 'a trava não se solta quando a ação falha (o botão ficava morto)', "finally { trava.delete(chave); aoMudar?.([...trava]); }", "finally { aoMudar?.([...trava]); }"],
  ['ub', 'o segundo clique roda a ação de novo (a trava é ignorada)', "  if (trava.has(chave)) return undefined;\n", ''],
  ['uc', 'a ação não entra na trava (nada a segura)', "  trava.add(chave);\n", ''],
  ['ud', 'o aviso de "em curso" nunca avisa a entrada (o botão não desliga)', "  trava.add(chave);\n  aoMudar?.([...trava]);\n", "  trava.add(chave);\n"],
  ['ue', 'etapa vazia passa a ser conferida (barraria por falta de dado)', "typeof statusGeral === 'string' && statusGeral.trim() !== ''", "typeof statusGeral === 'string'"],
  ['uf', 'a frase da OP que mudou deixa de dizer que nada foi gravado', "Nada foi gravado. ", ''],
  ['ug', 'lista de erros vazia vira falha', "!!b?.erros?.length;", "!!b?.erros;"],
  ['uh', 'a marca nasce mesmo sem falha', "  if (!baixaFalhou(b)) return null;\n", ''],
  ['ui', 'a marca é posta no objeto original (muta o que a tela segura)', "return { ...extra, kit_conferencia: { ...(reg as Livre), baixa_pendente: marca } };", "(reg as Livre).baixa_pendente = marca; return extra;"],
  ['uj', 'a marca apaga o resto da conferência', "{ ...(reg as Livre), baixa_pendente: marca }", "{ baixa_pendente: marca }"],
  ['uk', 'marca com erros vazios é aceita na leitura', " || !m.erros.length) return null;", ") return null;"],
  ['ul', 'marca com erros que não é lista é aceita na leitura', "!Array.isArray(m.erros) || ", ''],
  ['um', 'tirar a marca não tira', "const { baixa_pendente: _tirada, ...resto } =", "const { ...resto } ="],
  ['un', 'o aviso da baixa não aponta o caminho (refazer a baixa)', 'até você usar "Refazer a baixa"', 'até alguém resolver'],
  ['uo', 'o aviso da baixa deixa de dizer "falha" (não ficaria vermelho e parado)', "Houve falha na baixa", "Houve problema na baixa"],
  ['up', 'o retrato ignora o que foi separado', "Number(l?.separado) || 0", "0"],
  ['uq', 'o retrato ignora os seriais', "String(l?.seriais ?? '').trim()", "''"],
  ['ur', 'o retrato ignora os "outros seriais"', "o: String(outros ?? '').trim(),", "o: '',"],
  ['us', 'o lote que parou mantém todas as linhas coladas (repetiria seriais)', "const resto = linhas.slice(n);", "const resto = linhas;"],
  ['ut', 'o lote que parou mantém todas as OPs (regravaria as que já fecharam)', "irmaos: irmaos.slice(n),", "irmaos,"],
  ['uu', 'aplicadas negativo corta pelo fim', "Math.max(0, Math.floor(aplicadas) || 0)", "Math.floor(aplicadas) || 0"],
  ['uv', 'a frase do lote que parou não diz em que OP', "parou na OP ${parouEm}", "parou"],
  ['uw', 'o frete que abriu continua na lista', "if (deuCerto) return lista.filter(f => f.opId !== opId);", "if (deuCerto) return lista;"],
  ['ux', 'a tentativa que falhou troca o motivo de todas as OPs', "f.opId === opId ? {", "true ? {"],
  ['uy', 'sem motivo novo o motivo antigo some', "motivoNovo || f.motivo", "motivoNovo"],
  ['uz', 'o texto do frete não diz a remessa', "(remessa ${f.numeroRemessa})", ""],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_almox_seguro_regras.mjs')], { env: { ...process.env, MODULO_ALMOX: modulo }, encoding: 'utf8' });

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
  const copia = path.join(COPIAS, `AlmoxarifadoSeguro.${id}.ts`);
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
