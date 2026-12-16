// Prova que o teste das regras da 4.6 (`teste_retiradas_regras.mjs`, coleta combinada e carga retirada, Onda 4 do Almoxarifado, 15/12/2026) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito
// numa CÓPIA de src/Retiradas.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco.
// Como rodar: node plantar_defeitos_retiradas.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });

const TESTE = 'teste_retiradas_regras.mjs';
const ARQUIVO = 'Retiradas.ts';
const VARIAVEL = 'MODULO_RETIRADAS';

const DEFEITOS = [
  // ── datas e horas ──
  ['db', 'o fuso de Brasília vira o de Londres', "timeZone: 'America/Sao_Paulo', year", "timeZone: 'UTC', year"],
  ['dc', 'o campo de data e hora vai ao banco com o fuso errado', "const iso = `${a}-${me}-${d}T${h}:${mi}:00-03:00`;", "const iso = `${a}-${me}-${d}T${h}:${mi}:00+00:00`;"],
  ['dd', '30/02 passa como data válida', "return instanteParaCampo(x.toISOString()) === t ? iso : null;", "return iso;"],
  ['de', 'texto sem o formato do campo passa', "if (!m) return null;\n  const [, a, me, d, h, mi] = m;", "if (!m) return campoParaInstante('2026-01-01T00:00');\n  const [, a, me, d, h, mi] = m;"],
  ['df', 'o dia e a hora saem trocados na frase (hora antes do dia)', "return p ? `${p.day}/${p.month} ${p.hour}:${p.minute}` : '';", "return p ? `${p.hour}:${p.minute} ${p.day}/${p.month}` : '';"],
  // ── situação ──
  ['sa', 'carga retirada ainda aparece como aguardando', "if (r.retirada_em) return 'retirada';", "if (false) return 'retirada';"],
  ['sb', 'a coleta de agora mesmo já conta como vencida', "return Number.isFinite(c) && c < agoraMs ? 'atrasada' : 'aguardando';", "return Number.isFinite(c) && c <= agoraMs ? 'atrasada' : 'aguardando';"],
  ['sc', 'a coleta vencida nunca vira atrasada', "return Number.isFinite(c) && c < agoraMs ? 'atrasada' : 'aguardando';", "return 'aguardando';"],
  ['sd', 'data de coleta ilegível vira atrasada', "return Number.isFinite(c) && c < agoraMs ? 'atrasada' : 'aguardando';", "return !(c >= agoraMs) ? 'atrasada' : 'aguardando';"],
  ['se', 'zeros contam como número de nota', "/[1-9a-zA-Z]/.test(String(numeroNf ?? ''))", "String(numeroNf ?? '').trim() !== ''"],
  ['sf', 'nota vazia conta como nota', "/[1-9a-zA-Z]/.test(String(numeroNf ?? ''))", "true"],
  // ── selos ──
  ['ea', 'sem registro tem selo', "if (!r) return [];\n  const s = situacaoDaRetirada(r, agoraMs);", "if (!r) return [{ chave: 'x', texto: 'x', familia: 'info' }];\n  const s = situacaoDaRetirada(r, agoraMs);"],
  ['eb', 'a retirada sem NF aparece mesmo com a OP já com nota', "if (op && !temNota(op.numero_nf)) selos.push", "if (op) selos.push"],
  ['ec', 'a retirada sem NF é afirmada sem a OP lida', "if (op && !temNota(op.numero_nf)) selos.push", "if (!op || !temNota(op.numero_nf)) selos.push"],
  ['ed', 'a retirada sem NF deixa de ser vermelha', "texto: 'Retirada sem NF', familia: 'erro'", "texto: 'Retirada sem NF', familia: 'atencao'"],
  ['ee', 'a coleta vencida deixa de ser vermelha', "já passou`, familia: 'erro'", "já passou`, familia: 'atencao'"],
  ['ef', 'a coleta combinada em dia deixa de ser azul', "texto: `Coleta combinada ${dataHoraBR(r.combinada_para)}`, familia: 'info'", "texto: `Coleta combinada ${dataHoraBR(r.combinada_para)}`, familia: 'ok'"],
  ['eg', 'a carga retirada deixa de ser verde', "familia: 'ok', dica: `Retirada por", "familia: 'info', dica: `Retirada por"],
  ['eh', 'sem dia combinado não há selo de aguardando', "} else {\n    selos.push({ chave: 'coleta', texto: 'Aguardando retirada'", "} else if (false) {\n    selos.push({ chave: 'coleta', texto: 'Aguardando retirada'"],
  ['ei', 'o selo da carga retirada diz o dia da coleta combinada no lugar do dia da retirada', "texto: `Carga retirada ${dataHoraBR(r.retirada_em).slice(0, 5)}`", "texto: `Carga retirada ${dataHoraBR(r.combinada_para).slice(0, 5)}`"],
  // ── as linhas ──
  ['la', 'FOB e CIF trocados', "tipo: r.frete_id ? 'CIF' : 'FOB'", "tipo: r.frete_id ? 'FOB' : 'CIF'"],
  ['lb', 'o frete que já tem registro aparece duas vezes', "|| fretesComRegistro.has(String(f.id))) continue;", "|| false) continue;"],
  ['lc', 'frete de entrada vira linha', "if (String(f.direcao) !== 'outbound' || !STATUS", "if (!STATUS"],
  ['ld', 'frete ainda em cotação vira linha', "['Em Trânsito', 'Pronto para Sair'];", "['Em Trânsito', 'Pronto para Sair', 'Cotação'];"],
  ['le', 'frete pronto para sair não vira linha', "['Em Trânsito', 'Pronto para Sair'];", "['Em Trânsito'];"],
  ['lf', 'frete já entregue vira linha', "['Em Trânsito', 'Pronto para Sair'];", "['Em Trânsito', 'Pronto para Sair', 'Entregue'];"],
  ['lg', 'o sem NF não considera a situação (aguardando também)', "semNf: situacao === 'retirada' && !!op && !temNota(op.numero_nf),", "semNf: !!op && !temNota(op.numero_nf),"],
  ['lh', 'o sem NF vale sem a OP lida', "semNf: situacao === 'retirada' && !!op && !temNota(op.numero_nf),", "semNf: situacao === 'retirada' && !temNota(op?.numero_nf),"],
  ['li', 'a linha do frete sem registro nasce como aguardando', "situacao: 'sem-registro', semNf: false,", "situacao: 'aguardando', semNf: false,"],
  // ── filtros, busca e ordem ──
  ['fa', 'o aguardando não inclui a coleta vencida', "case 'aguardando': return l.situacao === 'aguardando' || l.situacao === 'atrasada';", "case 'aguardando': return l.situacao === 'aguardando';"],
  ['fb', 'o sem registro inclui o que já foi retirado', "case 'sem-registro': return l.situacao === 'sem-registro';", "case 'sem-registro': return l.situacao === 'sem-registro' || l.situacao === 'retirada';"],
  ['fc', 'o filtro "Retiradas" mostra o aguardando', "case 'retiradas': return l.situacao === 'retirada';", "case 'retiradas': return l.situacao !== 'sem-registro';"],
  ['fd', 'o filtro "sem NF" mostra tudo', "case 'sem-nf': return l.semNf;", "case 'sem-nf': return true;"],
  ['fe', 'a contagem do "Todas" não conta tudo', "todas: linhas.length }", "todas: 0 }"],
  ['ff', 'a busca não ignora acento', ".normalize('NFD')", ""],
  ['fg', 'a busca por quem retira não existe', "l.retirada?.quem_retira, l.retirada?.retirou_nome,", "l.retirada?.retirou_nome,"],
  ['fh', 'a busca aceita qualquer palavra (e não todas)', "return termos.every(t => texto.includes(t));", "return termos.some(t => texto.includes(t));"],
  ['fi', 'a coleta vencida não vem primeiro', "const grupo = (l: LinhaDaRetirada) => l.situacao === 'atrasada' ? 0 : l.situacao === 'aguardando' ? 1", "const grupo = (l: LinhaDaRetirada) => l.situacao === 'atrasada' ? 1 : l.situacao === 'aguardando' ? 0"],
  ['fj', 'o aguardando sem dia vem antes do que tem dia', "return Number.isFinite(c) ? c : Number.MAX_SAFE_INTEGER;\n  };", "return Number.isFinite(c) ? c : 0;\n  };"],
  ['fk', 'a carga retirada mais velha vem antes', "return -(Date.parse(String(r?.retirada_em)) || 0);", "return (Date.parse(String(r?.retirada_em)) || 0);"],
  ['fl', 'o resumo não conta as atrasadas', "if (l.situacao === 'atrasada') r.atrasadas++;", "if (false) r.atrasadas++;"],
  // ── o que se digita ──
  ['ca', 'a combinação aceita dia de mais de 7 dias atrás', "DIAS_PARA_TRAS_DA_COMBINACAO = 7;", "DIAS_PARA_TRAS_DA_COMBINACAO = 700;"],
  ['cb', 'a combinação aceita dia de daqui a anos', "DIAS_PARA_FRENTE_DA_COMBINACAO = 365;", "DIAS_PARA_FRENTE_DA_COMBINACAO = 36500;"],
  ['cc', 'a combinação aceita data que não existe', "if (!iso) return 'O dia e a hora combinados não são válidos.';", "if (false) return 'O dia e a hora combinados não são válidos.';"],
  ['cd', 'volume zero passa na combinação', "/^\\d+$/.test(t) && Number(t) >= 1 && Number(t) <= LIMITE_DE_VOLUMES", "/^\\d+$/.test(t) && Number(t) >= 0 && Number(t) <= LIMITE_DE_VOLUMES"],
  ['ce', 'volume acima de 999 passa', "LIMITE_DE_VOLUMES = 999;", "LIMITE_DE_VOLUMES = 99999;"],
  ['cf', 'volume com ponto decimal passa', "/^\\d+$/.test(t)", "/^[\\d.]+$/.test(t)"],
  ['cg', 'nome de quem retira sem limite', "LIMITE_DO_NOME = 120;", "LIMITE_DO_NOME = 99999;"],
  ['ch', 'o registro aceita dia no futuro', "if (t > agoraMs + MINUTOS_DE_FOLGA_DO_RELOGIO * 60000) return 'A retirada não pode ser no futuro.';", "if (false) return 'A retirada não pode ser no futuro.';"],
  ['ci', 'o registro não dá folga ao relógio', "MINUTOS_DE_FOLGA_DO_RELOGIO = 10;", "MINUTOS_DE_FOLGA_DO_RELOGIO = 0;"],
  ['cj', 'o registro aceita retirada de meses atrás', "DIAS_PARA_TRAS_DA_RETIRADA = 60;", "DIAS_PARA_TRAS_DA_RETIRADA = 6000;"],
  ['ck', 'o registro aceita dia vazio (o banco assumiria agora)', "if (!dia) return 'Diga quando a carga saiu.';", "if (false) return 'Diga quando a carga saiu.';"],
  ['cl', 'o registro aceita nome de uma letra', "if (nome.length < 2) return", "if (nome.length < 1) return"],
  ['cm', 'o registro aceita nome só de espaços', "const nome = String(f.retirou_nome ?? '').trim();", "const nome = String(f.retirou_nome ?? '');"],
  ['cn', 'a observação não tem limite', "LIMITE_DA_OBSERVACAO = 500;", "LIMITE_DA_OBSERVACAO = 99999;"],
  // ── o que vai ao banco ──
  ['pa', 'na embalagem do FOB vão chaves vazias (apagaria o que já existia)', "if (modo === 'tudo' || dia) p.combinada_para = dia;", "p.combinada_para = dia;"],
  ['pb', 'na embalagem do FOB o nome vazio também vai', "if (modo === 'tudo' || quem) p.quem_retira = quem || null;", "p.quem_retira = quem || null;"],
  ['pc', 'na janela de combinar o campo vazio não limpa', "if (modo === 'tudo' || dia) p.combinada_para = dia;", "if (dia) p.combinada_para = dia;"],
  ['pd', 'o nome de quem retira vai sem aparar', "const dia = campoParaInstante(c.combinada_para);\n  const quem = String(c.quem_retira ?? '').trim();", "const dia = campoParaInstante(c.combinada_para);\n  const quem = String(c.quem_retira ?? '');"],
  ['pe', 'os volumes vão como texto', "p.volumes_embalados = vol ? Number(vol) : null;", "p.volumes_embalados = vol || null;"],
  ['pf', 'o registro com a linha existente não leva o id', "const p: Record<string, unknown> = alvo.id ? { id: alvo.id } :", "const p: Record<string, unknown> = false ? { id: alvo.id } :"],
  ['pg', 'o registro sem linha não leva o frete', "{ opl_id: alvo.opl_id, frete_id: alvo.frete_id ?? null, remessa_id: alvo.remessa_id ?? null };\n  p.retirada_em", "{ opl_id: alvo.opl_id, remessa_id: alvo.remessa_id ?? null };\n  p.retirada_em"],
  ['ph', 'o nome de quem retirou vai sem aparar', "p.retirou_nome = String(f.retirou_nome).trim();", "p.retirou_nome = String(f.retirou_nome);"],
  ['pi', 'a observação vazia vai como texto vazio', "p.observacao = obs || null;", "p.observacao = obs;"],
  ['pj', 'os volumes conferidos vazios viram zero', "p.volumes_conferidos = vol ? Number(vol) : null;", "p.volumes_conferidos = Number(vol);"],
  ['pk', 'os volumes sugeridos esquecem o do pedido de frete', "const n = r?.volumes_embalados ?? frete?.quantidade_volumes ?? null;", "const n = r?.volumes_embalados ?? null;"],
  ['pl', 'os volumes sugeridos preferem o do pedido de frete', "const n = r?.volumes_embalados ?? frete?.quantidade_volumes ?? null;", "const n = frete?.quantidade_volumes ?? r?.volumes_embalados ?? null;"],
  // ── frases e leitura ──
  ['ra', 'aviso desconhecido do banco some', "FRASES_DOS_AVISOS[String(a)] ?? `Atenção: ${String(a)}.`", "FRASES_DOS_AVISOS[String(a)] ?? ''"],
  ['rb', 'a frase do "sem NF" não diz isso', "sem_nf: 'A OP ainda não tem número de nota fiscal: a carga saiu sem NF. O Fiscal precisa lançar a nota.',", "sem_nf: 'Tudo certo.',"],
  ['rc', 'a frase da combinação no recado sai com campos vazios', "if (!iso && !quem) return '';", "if (false) return '';"],
  ['rd', 'a leitura aceita resposta que não é lista', "if (!Array.isArray(dados)) return { retiradas: [], erro: 'o banco não respondeu o que era esperado' };", "if (!Array.isArray(dados)) return { retiradas: [], erro: '' };"],
  ['re', 'a leitura aceita linha sem identificação', "return { retiradas: [], erro: 'uma linha veio sem identificação' };", "continue;"],
  ['rf', 'volumes de texto vazio viram zero na leitura', "const num = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));", "const num = (v: unknown): number | null => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));"],
  ['rg', 'a lista dos erros que pedem reler perde um código', "['RT002', 'RT003', 'RT004', 'RT007', 'RT008']", "['RT002', 'RT003', 'RT004', 'RT007']"],
];

const rodar = (copia) => spawnSync(process.execPath, [path.join(AQUI, TESTE)], { env: { ...process.env, [VARIAVEL]: copia }, encoding: 'utf8' });
const original = path.resolve(AQUI, '../../src', ARQUIVO);
const fonte = fs.readFileSync(original, 'utf8').replace(/\r\n/g, '\n');
const base = spawnSync(process.execPath, [path.join(AQUI, TESTE)], { encoding: 'utf8' });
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
  const copia = path.join(COPIAS, `Retiradas.${id}.ts`);
  fs.writeFileSync(copia, fonte.replace(de, () => para));
  const r = rodar(copia);
  plantados++;
  const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
  const pego = r.status !== 0 && falhas > 0;
  console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
  if (!pego) naoPegos++;
}
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
// as cópias são só deste plantador: saem daqui para nada ficar solto
for (const f of fs.readdirSync(COPIAS)) if (/^Retiradas\.[a-z]{2}\.ts$/.test(f)) fs.rmSync(path.join(COPIAS, f));
process.exit(naoPegos ? 1 : 0);
