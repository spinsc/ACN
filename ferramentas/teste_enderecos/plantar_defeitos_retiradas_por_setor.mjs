// Prova que `teste_retiradas_por_setor_regras.mjs` (16/12/2026) não é de enfeite: planta, um de cada vez, defeitos numa CÓPIA de src/RetiradasPorSetor.ts (em saida/copias_contratos/)
// e confere que o teste falha. Como rodar: node plantar_defeitos_retiradas_por_setor.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const TESTE = 'teste_retiradas_por_setor_regras.mjs';

const DEFEITOS = [
  ['aa', 'este mês começa no dia de hoje', "if (opcao === 'este_mes') return { de: primeiro,", "if (opcao === 'este_mes') return { de: hoje,"],
  ['ab', 'mês passado vira os últimos 30 dias', "const fim = somarDias(primeiro, -1); return { de: fim.slice(0, 8) + '01', ate: fim, erro: '' };", "const fim = somarDias(primeiro, -1); return { de: somarDias(hoje, -30), ate: fim, erro: '' };"],
  ['ac', '90 dias conta um a mais', 'somarDias(hoje, -89)', 'somarDias(hoje, -90)'],
  ['ad', 'datas invertidas passam', 'if (de > ate) return', 'if (de === ate + 1) return'],
  ['ae', 'data que não existe passa', 'if (!diaExiste(de) || !diaExiste(ate))', 'if (false)'],
  ['af', 'o último dia fica de fora', "antes: p.ate ? `${somarDias(p.ate, 1)}T00:00:00-03:00` : null,", "antes: p.ate ? `${p.ate}T00:00:00-03:00` : null,"],
  ['ag', 'o dia é o de Londres', "desde: p.de ? `${p.de}T00:00:00-03:00` : null,", "desde: p.de ? `${p.de}T00:00:00Z` : null,"],
  ['ah', 'centro sem id vira centro', "if (m.vinculo_tipo === 'centro_custo' && m.vinculo_id)", "if (m.vinculo_tipo === 'centro_custo')  "],
  ['ai', 'cada OP vira um destino', "return { chave: 'op', tipo: 'op',", "return { chave: 'op:' + m.vinculo_id, tipo: 'op',"],
  ['aj', 'outro tipo de destino vira sem destino', 'if (m.vinculo_tipo) return', 'if (false) return'],
  ['ak', 'o sem destino vem primeiro', 'sem: 3 };', 'sem: -1 };'],
  ['al', 'o nome do centro fica o mais antigo', 'if (m.criado_em > g.ultima) {', "if (!g.ultima || m.criado_em < g.ultima) {"],
  ['am', 'soma em ponto flutuante', 'item.milesimos += Math.round((Number(m.quantidade) || 0) * 1000);', 'item.milesimos += (Number(m.quantidade) || 0) * 1000;'],
  ['an', 'a unidade do cadastro é ignorada', "unidades.get(itemId) || 'UN'", "'UN'"],
  ['ao', 'quem retirou se repete', 'if (pessoa) g.pessoas.add(pessoa);', 'if (pessoa) g.pessoas.add(pessoa + g.lancamentos);'],
  ['ap', 'as OPs do item não são guardadas', "if (d.tipo === 'op' && m.vinculo_descricao) item.ops.add(m.vinculo_descricao);", ''],
  ['aq', 'conta um lançamento por item', 'g.lancamentos += 1;', 'g.lancamentos = g.itens.size + 1;'],
  ['ar', 'a planilha leva a quantidade como texto', 'Number(m.quantidade) || 0, unidadeDe', 'String(m.quantidade), unidadeDe'],
  ['as', 'a planilha sai do mais novo para o mais antigo', 'a.criado_em.localeCompare(b.criado_em)', 'b.criado_em.localeCompare(a.criado_em)'],
  ['at', 'o dia da planilha é o de Londres', "const FUSO = 'America/Sao_Paulo';", "const FUSO = 'UTC';"],
  ['au', 'sem destino fica em branco na planilha', 'm.vinculo_descricao || SEM_DESTINO, m.retirado_por_nome', "m.vinculo_descricao || '', m.retirado_por_nome"],
];

const original = path.resolve(AQUI, '../../src/RetiradasPorSetor.ts');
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
  const copia = path.join(COPIAS, `RetiradasPorSetor.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar({ MODULO_RETIRADAS_SETOR: copia });
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^RetiradasPorSetor\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
