// Prova que os testes das regras da Onda 4a (`teste_separacao_neutra_regras.mjs`, `teste_ultima_embalagem_regras.mjs` e `teste_atalho_da_busca_regras.mjs`, Onda 4 do Almoxarifado, itens 4.4, 4.3 e 4.2) não são de enfeite: planta, UM DE CADA
// VEZ, defeitos de propósito numa CÓPIA do módulo e confere que o teste dele FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco.
// Como rodar: node plantar_defeitos_onda4a.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });

const MODULOS = {
  neutra: { arquivo: 'SeparacaoNeutra.ts', teste: 'teste_separacao_neutra_regras.mjs', variavel: 'MODULO_NEUTRA' },
  ultima: { arquivo: 'UltimaEmbalagem.ts', teste: 'teste_ultima_embalagem_regras.mjs', variavel: 'MODULO_ULTIMA' },
  atalho: { arquivo: 'AtalhoDaBusca.ts', teste: 'teste_atalho_da_busca_regras.mjs', variavel: 'MODULO_ATALHO' },
};

const DEFEITOS = [
  // ── checklist neutro (4.4) ──
  ['na', 'neutra', 'o item em zero deixa de ser "não separado" (vira parcial)', "if (s === 0) return 'nao_separado';\n  return s < p", "return s < p"],
  ['nb', 'neutra', 'a separação a mais vira parcial', "return s < p ? 'parcial' : 'a_mais';", "return 'parcial';"],
  ['nc', 'neutra', 'a linha igual à BOM deixa de ser completa', "if (s === p) return 'completo';", ""],
  ['nd', 'neutra', 'o item em zero pede explicação logo (volta o vermelho antes da ação)', "estado === 'parcial' || estado === 'a_mais'", "estado !== 'completo'"],
  ['ne', 'neutra', 'a separação a mais deixa de pedir explicação', "estado === 'parcial' || estado === 'a_mais'", "estado === 'parcial'"],
  ['nf', 'neutra', 'a separação parcial deixa de pedir explicação', "estado === 'parcial' || estado === 'a_mais'", "estado === 'a_mais'"],
  ['ng', 'neutra', 'a observação em falta ignora o "tentou confirmar"', "return pedeExplicacaoJa(e) || tentouConfirmar;", "return pedeExplicacaoJa(e);"],
  ['nh', 'neutra', 'a observação com explicação continua vermelha', "if (String(l?.obs ?? '').trim()) return false;", ""],
  ['ni', 'neutra', 'a observação só de espaços vale como explicação', "if (String(l?.obs ?? '').trim()) return false;", "if (String(l?.obs ?? '')) return false;"],
  ['nj', 'neutra', 'a linha completa fica vermelha depois da tentativa', "if (e === 'completo') return false;\n  if (String(l?.obs", "if (String(l?.obs"],
  ['nk', 'neutra', 'a dica neutra some (sempre "obrigatório")', "if (pedeExplicacaoJa(e)) return 'Obrigatório: por que mudou?';", "if (e !== 'completo') return 'Obrigatório: por que mudou?';"],
  ['nl', 'neutra', 'a dica depois da tentativa não diz "por que não foi separado"', "if (e === 'nao_separado' && tentouConfirmar) return 'Obrigatório: por que não foi separado?';", ""],
  ['nm', 'neutra', 'o quadro recém-aberto fica âmbar', "titulo: comDiferenca ? 'atencao' : tudo ? 'ok' : 'neutro'", "titulo: tudo ? 'ok' : 'atencao'"],
  ['nn', 'neutra', 'a borda do quadro fica âmbar sem diferença', "quadro: comDiferenca ? 'pendente' : tudo ? 'tom-ok' : ''", "quadro: tudo ? 'tom-ok' : 'pendente'"],
  ['no', 'neutra', 'a separação a mais não pinta o quadro de âmbar', "const comDiferenca = parciais + aMais > 0;", "const comDiferenca = parciais > 0;"],
  ['np', 'neutra', 'a separação parcial não pinta o quadro de âmbar', "const comDiferenca = parciais + aMais > 0;", "const comDiferenca = aMais > 0;"],
  ['nq', 'neutra', '"pronta" exige igualdade exata (a mais deixa de contar)', "num(l.separado) >= num(l.planejado) && num(l.planejado) > 0", "num(l.separado) === num(l.planejado) && num(l.planejado) > 0"],
  ['nr', 'neutra', 'item que a BOM não pede conta como pronto', "num(l.separado) >= num(l.planejado) && num(l.planejado) > 0", "num(l.separado) >= num(l.planejado)"],
  ['ns', 'neutra', 'a vírgula decimal não é lida', "if (t.includes(',')) t = t.replace(/\\./g, '').replace(',', '.');", ""],
  ['nt', 'neutra', 'o ponto de milhar com vírgula não é tirado', "t.replace(/\\./g, '').replace(',', '.')", "t.replace(',', '.')"],
  ['nu', 'neutra', 'texto inválido vira "a mais" (NaN)', "return Number.isFinite(n) ? n : 0;\n};\n\n/** Em que pé", "return n;\n};\n\n/** Em que pé"],
  ['nv', 'neutra', 'a contagem de não separados erra', "const naoSeparados = estados.filter((e) => e === 'nao_separado').length;", "const naoSeparados = estados.filter((e) => e !== 'completo').length;"],
  // ── repetir a embalagem (4.3) ──
  ['ua', 'ultima', 'a venda não tira a parte do lote', ".split('/')[0].trim().toUpperCase()", ".trim().toUpperCase()"],
  ['ub', 'ultima', 'a venda diferencia maiúscula de minúscula', "String(opl ?? '').trim().split('/')[0].trim().toUpperCase()", "String(opl ?? '').trim().split('/')[0].trim()"],
  ['uc', 'ultima', 'guarda volume incompleto', "if (!venda || !volumes.length || validarCaixas(volumes)) return null;", "if (!venda || !volumes.length) return null;"],
  ['ud', 'ultima', 'guarda sem OP', "if (!venda || !volumes.length || validarCaixas(volumes)) return null;", "if (!volumes.length || validarCaixas(volumes)) return null;"],
  ['ue', 'ultima', 'guarda sem apará os espaços', "peso: String(c?.peso ?? '').trim()", "peso: String(c?.peso ?? '')"],
  ['uf', 'ultima', 'serve para outra venda', "guardada.venda !== vendaDaOp(opl)", "false"],
  ['ug', 'ultima', 'serve para a mesma OP', "if (String(guardada.opl).trim().toUpperCase() === String(opl ?? '').trim().toUpperCase()) return false;", ""],
  ['uh', 'ultima', 'a mesma OP em outra caixa de texto passa por outra', "String(guardada.opl).trim().toUpperCase() === String(opl ?? '').trim().toUpperCase()", "String(guardada.opl).trim() === String(opl ?? '').trim()"],
  ['ui', 'ultima', 'a validade passa de 12 horas', "export const VALIDADE_EM_HORAS = 12;", "export const VALIDADE_EM_HORAS = 48;"],
  ['uj', 'ultima', 'a validade nunca vence', "agora.getTime() - t < VALIDADE_EM_HORAS * 3600000", "true"],
  ['uk', 'ultima', 'relógio que voltou ainda vale', "agora.getTime() - t >= 0 &&", ""],
  // ul (tirar a conferência da data ilegível) é mutante EQUIVALENTE: com a data ilegível (NaN) as duas comparações da validade dão falso — por isso não está na lista
  ['um', 'ultima', 'repetir devolve a MESMA lista (mexer nela muda a guardada)', "guardada.caixas.map((c) => ({ ...c }))", "guardada.caixas"],
  ['un', 'ultima', 'um volume de campo digitado não conta como mexido', "(caixas || []).some((c) =>", "(caixas || []).some((c) => false &&"],
  ['uo', 'ultima', 'mais de um volume não conta como mexido', "(caixas || []).length > 1 ||", ""],
  ['up', 'ultima', 'só espaço conta como mexido', "String(c?.[k] ?? '').trim() !== ''", "String(c?.[k] ?? '') !== ''"],
  ['uq', 'ultima', 'o botão não diz a OP', "`Repetir a embalagem da OP ${g.opl} (", "`Repetir a embalagem ("],
  ['ur', 'ultima', 'o botão não pluraliza os volumes', "volume${v > 1 ? 's' : ''}", "volume"],
  ['us', 'ultima', 'o botão esquece o peso total', "${t.peso_total ? `, ${t.peso_total.replace('.', ',')} kg no total` : ''}", ""],
  ['ut', 'ultima', 'a leitura da memória aceita lixo', "if (!o || typeof o.venda !== 'string' || typeof o.opl !== 'string' || !Array.isArray(o.caixas) || typeof o.guardadaEm !== 'string') return null;", ""],
  ['uu', 'ultima', 'a leitura lança erro com memória bloqueada', "} catch { return null; }\n}\n\n/** Guarda", "} finally { /* sem catch */ }\n}\n\n/** Guarda"],
  ['uv', 'ultima', 'guardar com memória cheia lança erro', "try { armazem?.setItem(CHAVE, JSON.stringify(g)); return !!armazem; } catch { return false; }", "armazem?.setItem(CHAVE, JSON.stringify(g)); return !!armazem;"],
  ['uw', 'ultima', 'guardar sem memória diz que guardou', "return !!armazem; }", "return true; }"],
  // ── atalho "/" da busca (4.2) ──
  ['aa', 'atalho', 'qualquer tecla leva à busca', "if (t.key !== '/') return false;", ""],
  ['ab', 'atalho', 'Ctrl, Alt e Cmd deixam de ser respeitados', "if (t.ctrlKey || t.metaKey || t.altKey) return false;", ""],
  ['ac', 'atalho', 'o Alt deixa de ser respeitado', "t.ctrlKey || t.metaKey || t.altKey", "t.ctrlKey || t.metaKey"],
  ['ad', 'atalho', 'o Cmd deixa de ser respeitado', "t.ctrlKey || t.metaKey || t.altKey", "t.ctrlKey || t.altKey"],
  ['ae', 'atalho', 'o Ctrl deixa de ser respeitado', "t.ctrlKey || t.metaKey || t.altKey", "t.metaKey || t.altKey"],
  ['af', 'atalho', 'a tecla que outra peça já tratou ainda leva à busca', "if (t.defaultPrevented) return false;", ""],
  ['ag', 'atalho', 'com janela aberta ainda leva à busca de trás', "if (t.janelaAberta) return false;", ""],
  ['ah', 'atalho', 'o campo editável (contenteditable) deixa de ser respeitado', "if (t.alvoEditavel) return false;", ""],
  ['ai', 'atalho', 'a lista (select) deixa de ser respeitada', "['INPUT', 'TEXTAREA', 'SELECT']", "['INPUT', 'TEXTAREA']"],
  ['aj', 'atalho', 'a área de texto deixa de ser respeitada', "['INPUT', 'TEXTAREA', 'SELECT']", "['INPUT', 'SELECT']"],
  ['ak', 'atalho', 'o campo de texto (input) deixa de ser respeitado', "['INPUT', 'TEXTAREA', 'SELECT']", "['TEXTAREA', 'SELECT']"],
  ['al', 'atalho', 'a etiqueta em minúscula passa despercebida', "String(t.alvoTag || '').toUpperCase()", "String(t.alvoTag || '')"],
  ['am', 'atalho', 'nunca leva à busca (a resposta padrão vira falsa)', "return true;\n}", "return false;\n}"],
];

const rodar = (m, copia) => spawnSync(process.execPath, [path.join(AQUI, MODULOS[m].teste)], { env: { ...process.env, [MODULOS[m].variavel]: copia }, encoding: 'utf8' });
const originais = {}, fontes = {};
for (const m of Object.keys(MODULOS)) {
  originais[m] = path.resolve(AQUI, '../../src', MODULOS[m].arquivo);
  fontes[m] = fs.readFileSync(originais[m], 'utf8').replace(/\r\n/g, '\n');
  const base = rodar(m, originais[m]);
  if (base.status !== 0) { console.error(`O teste de ${m} já FALHA sem defeito nenhum; arrume antes.\n` + base.stdout + base.stderr); process.exit(2); }
  console.log(`${m}: sem defeito o teste passa (${base.stdout.trim().split('\n').pop()})`);
}

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, m, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fontes[m].split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `${MODULOS[m].arquivo.replace('.ts', '')}.${id}.ts`);
  fs.writeFileSync(copia, fontes[m].replace(de, () => para));
  const r = rodar(m, copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
