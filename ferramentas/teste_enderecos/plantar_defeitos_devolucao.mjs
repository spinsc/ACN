// Prova que o teste das regras da devolução (`teste_devolucao_regras.mjs`, Onda 2 do Almoxarifado) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/Devolucao.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_devolucao.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/Devolucao.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['da', 'a categoria deixa de ser exigida na devolução ao PCP', "destino === 'pcp' || destino === 'comercial';", "destino === 'comercial';"],
  ['db', 'a categoria deixa de ser exigida na devolução ao Comercial', "destino === 'pcp' || destino === 'comercial';", "destino === 'pcp';"],
  ['dc', 'o PCP usa a lista do PCP ao devolver ao Comercial', "if (setorOrigem === 'PCP' && destino === 'comercial') return CATEGORIAS_DO_COMERCIAL;", ""],
  ['fa', 'a lista do Comercial vale para qualquer devolução ao Comercial', "if (setorOrigem === 'PCP' && destino === 'comercial') return CATEGORIAS_DO_COMERCIAL;", "if (destino === 'comercial') return CATEGORIAS_DO_COMERCIAL;"],
  ['fb', 'o PCP aceita categoria da lista do PCP ao devolver ao Comercial', "? CATEGORIAS_DO_COMERCIAL.some((x) => x.id === categoria) : categoriaValida(categoria);", "? categoriaValida(categoria) : categoriaValida(categoria);"],
  ['fc', 'o rótulo da categoria do Comercial some do texto', "...CATEGORIAS_DA_PRODUCAO, ...CATEGORIAS_DO_COMERCIAL.filter((c) => c.id !== 'outro'), CATEGORIA_DO_PCP];", "...CATEGORIAS_DA_PRODUCAO, CATEGORIA_DO_PCP];"],
  ['dd', 'categoria inventada é aceita', "[...CATEGORIAS_DE_DEVOLUCAO, ...CATEGORIAS_DA_PRODUCAO, ...CATEGORIAS_DO_COMERCIAL].some((x) => x.id === c)", "true"],
  ['de', 'motivo vazio é aceito', "if (!String(motivo || '').trim()) return 'Descreva o motivo da devolução.';", ""],
  ['df', '"Outro" passa sem explicação', "if (categoria === 'outro' && String(motivo || '').trim().length < 5) return 'Em \"Outro\", explique o que aconteceu (5 letras ou mais).';", ""],
  ['dg', 'o texto não leva a categoria', "return categoriaValida(categoria) ? `[${rotuloDaCategoria(categoria)}] ${m}` : m;", "return m;"],
  ['dh', 'o texto não corta os espaços do motivo', "const m = String(motivo || '').trim();\n  return categoriaValida", "const m = String(motivo || '');\n  return categoriaValida"],
  ['di', 'a devolução ao Comercial conta como devolução ao PCP', "if (l.destino && l.destino !== 'pcp') continue;", ""],
  ['dj', 'o "N×" não conta a devolução seguinte', "else { atual.n += 1; if", "else { if"],
  ['dk', 'a devolução mais antiga vira a "mais recente"', "if (String(l.criado_em) > String(atual.ultima.criado_em)) atual.ultima = l;", "if (String(l.criado_em) < String(atual.ultima.criado_em)) atual.ultima = l;"],
  ['dl', 'o selo sem devolução mostra "Devolvida 0×"', "(r ? `Devolvida ${r.n}×` : '')", "`Devolvida ${r ? r.n : 0}×`"],
  ['dm', 'a frase do PCP esquece quem devolveu', "${r.ultima.origem ? ` (${r.ultima.origem})` : ''}", ""],
  ['dn', 'a OP mista perde as partes sem avisar (parte não concluída também entra)', "if (partes?.[fase]?.[setor]?.concluida_em) saida.push", "if (partes?.[fase]?.[setor]) saida.push"],
  ['do', 'a OP mista não avisa da instalação', "['instalacao', 'instalação']", "['instalacao_x', 'instalação']"],
  ['dp', 'o PCP avisa quem devolveu', "if (autorId && String(u.id) === String(autorId)) continue;", ""],
  ['dq', 'o PCP avisa a conta de teste', "if (!u || u.ativo === false || ehContaDeTeste(u)) continue;", "if (!u || u.ativo === false) continue;"],
  ['dr', 'o PCP avisa usuário desativado', "if (!u || u.ativo === false || ehContaDeTeste(u)) continue;", "if (!u || ehContaDeTeste(u)) continue;"],
  ['ds', 'o responsável de outro perfil também é avisado', "String(r.perfil) === 'PCP' &&", ""],
  ['dt', 'o Admin só com a aba PCP não é avisado como os outros (a regra do veículo que chegou)', "(ehResp(u) || (u.perfil !== 'Admin' && abasDe(u).includes('pcp')))", "(ehResp(u) || abasDe(u).includes('pcp'))"],
  ['du', 'o aviso não diz para quem foi', "destino === 'pcp' ? 'ao PCP' : 'ao Comercial'", "'ao PCP'"],
  ['dv', 'veículos com o mesmo nome em maiúscula e minúscula viram dois grupos', "txt:${nome.toLowerCase()}", "txt:${nome}"],
  ['dw', 'a devolução sem veículo some do relatório', "const chave = l.veiculo_id ? `id:${l.veiculo_id}` : nome ? `txt:${nome.toLowerCase()}` : 'sem';", "const chave = l.veiculo_id ? `id:${l.veiculo_id}` : nome ? `txt:${nome.toLowerCase()}` : 'sem'; if (chave === 'sem') continue;"],
  ['dx', 'o relatório conta a mesma OP duas vezes em "OPs"', "g._opls.add(l.opl_id);", "g._opls.add(String(Math.random()));"],
  ['dy', 'o relatório ordena do que menos volta para o que mais', ".sort((a, b) => b.total - a.total || a.veiculo.localeCompare(b.veiculo))", ".sort((a, b) => a.total - b.total || a.veiculo.localeCompare(b.veiculo))"],
  ['dz', 'a devolução sem categoria é contada como uma categoria', "if (TODAS_AS_CATEGORIAS.some((x) => x.id === cat)) g.porCategoria[cat] = (g.porCategoria[cat] || 0) + 1; else g.semCategoria += 1;", "g.porCategoria[cat] = (g.porCategoria[cat] || 0) + 1;"],
  ['ea', 'o histórico antigo com outra frase vira devolução', "const m = /^Devolvida (?:ao PCP para rever a BOM|para PCP)\\. Motivo: (.*)$/s.exec(String(l.evento || ''));", "const m = /^Devolvida (.*)$/s.exec(String(l.evento || ''));"],
  ['eb', 'o histórico antigo sem motivo vira devolução', "if (!m || !m[1].trim()) return null;", "if (!m) return null;"],
  ['ec', 'a mesma devolução aparece duas vezes (o histórico não é descontado)', "!(tempos.get(h.opl_id) || []).some((x) => Math.abs(x - t) <= janelaEmMs)", "true"],
  ['ed', 'o histórico de outra OP é descontado só porque a hora coincide', "tempos.get(h.opl_id) || []", "[...tempos.values()].flat()"],
  ['ee', 'o desconto vale para um dia inteiro', "janelaEmMs = 120000", "janelaEmMs = 86400000"],
  ['ef', 'a mais nova não vem primeiro', "return [...registradas, ...soDoHistorico].sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));", "return [...registradas, ...soDoHistorico];"],
  ['eg', 'o Fiscal devolvido volta ao PCP', "if (setorQueDevolveu === 'Fiscal') return { setor: 'Fiscal', para: 'o Fiscal', status: 'Aguarda Emissao NF' };", ""],
  ['eh', 'a OP do Telecom que deixou de ser direta volta ao Telecom mesmo assim', "if (setorQueDevolveu === 'Telecom' && direta)", "if (setorQueDevolveu === 'Telecom')"],
  ['ei', 'a OP direta do Telecom volta ao PCP', "if (setorQueDevolveu === 'Telecom' && direta) return { setor: 'Telecom', para: 'o Telecom', status: 'Aguardando Almox' };", ""],
  ['ej', 'a OP direta volta ao Telecom na etapa errada', "status: 'Aguardando Almox' };\n  return { setor: 'PCP'", "status: 'Em Espera PCP' };\n  return { setor: 'PCP'"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_devolucao_regras.mjs')], { env: { ...process.env, MODULO_DEVOLUCAO: modulo }, encoding: 'utf8' });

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
  const copia = path.join(COPIAS, `Devolucao.${id}.ts`);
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
