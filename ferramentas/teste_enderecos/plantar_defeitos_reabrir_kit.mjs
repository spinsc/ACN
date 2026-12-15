// Prova que o teste das regras do "Reabrir meu kit" (`teste_reabrir_kit_regras.mjs`, Onda 2 do Almoxarifado, item 2.6) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de
// src/ReabrirKit.ts e confere que o teste FALHA em cada um. As cópias ficam em saida/copias_contratos/, nunca em src/. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_reabrir_kit.mjs   (um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/ReabrirKit.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz, o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  ['ra', 'reabre a OP que a Produção já pegou (Em Producao entra nas etapas)', "['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao'] as const", "['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Em Producao'] as const"],
  ['rb', 'não reabre a OP que o PCP ainda não liberou', "['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao'] as const", "['Aguardando Inicio Producao'] as const"],
  ['rc', 'não reabre a OP esperando a Produção começar', "['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao'] as const", "['Kit OK - Aguardando PCP'] as const"],
  ['rd', 'a etapa deixa de ser conferida', "if (!(ETAPAS_QUE_REABREM as readonly string[]).includes(String(o.status_geral))) return", "if (false) return"],
  ['re', 'reabre kit que nem está fechado', "if (!(KITS_FECHADOS as readonly string[]).includes(String(o.status_almox))) return", "if (false) return"],
  ['rf', 'o kit liberado com pendência não reabre', "['Kit OK', 'Liberado com Pendencia'] as const", "['Kit OK'] as const"],
  ['rg', 'reabre OP pausada pelo Comercial', "if (o.pausa_comercial_em) return", "if (false) return"],
  ['rh', 'reabre OP em saída conjunta', "if (o.saida_conjunta_id) return", "if (false) return"],
  ['ri', 'reabre OP mista (as partes dos setores se perderiam)', "if (partesFeitas(o)) return", "if (false) return"],
  ['rj', 'fases vazias da OP viram OP mista', "Object.keys(fase as object).length > 0", "true"],
  ['rk', 'reabre OP excluída', "if (o.excluida_em) return", "if (false) return"],
  ['rl', 'a OP que não existe reabre', "if (!o) return 'Não achei a OP.';", ""],
  ['rm', 'o motivo vazio é aceito', "String(motivo ?? '').trim().length < 5", "false"],
  ['rn', 'o motivo só de espaços vale', "String(motivo ?? '').trim().length < 5", "String(motivo ?? '').length < 5"],
  ['ro', 'a reabertura manda a OP para a etapa errada', "export const ETAPA_DEPOIS_DE_REABRIR = 'Aguardando Almox';", "export const ETAPA_DEPOIS_DE_REABRIR = 'Em Espera PCP';"],
  ['rp', 'o kit continua fechado depois de reabrir', "status_almox: null, obs_almox:", "status_almox: 'Kit OK', obs_almox:"],
  ['rq', 'a observação esquece quem reabriu', "`Kit reaberto por ${nome}: ${String(motivo).trim()}`", "`Kit reaberto: ${String(motivo).trim()}`"],
  ['rr', 'a observação esquece o motivo', "`Kit reaberto por ${nome}: ${String(motivo).trim()}`", "`Kit reaberto por ${nome}`"],
  ['rs', 'o histórico esquece a etapa em que estava', "que estava em \"${etapaAntes}\". Motivo", "Motivo"],
  ['rt', 'o rótulo da espera do PCP troca com o da Produção', "status === 'Kit OK - Aguardando PCP' ? 'esperando o PCP liberar' : status === 'Aguardando Inicio Producao' ? 'esperando a Produção começar'", "status === 'Kit OK - Aguardando PCP' ? 'esperando a Produção começar' : status === 'Aguardando Inicio Producao' ? 'esperando o PCP liberar'"],
  ['ru', 'o relógio adiantado dá dias negativos', "return Math.max(0, Math.floor((agora.getTime() - t) / 86400000));", "return Math.floor((agora.getTime() - t) / 86400000);"],
  ['rv', 'dia sem data vira zero em vez de nulo', "if (Number.isNaN(t)) return null;", "if (Number.isNaN(t)) return 0;"],
  ['rw', 'a lista mostra o que não reabre', "    .filter((o) => !motivoQueNaoReabre(o))\n", ""],
  ['rx', 'a lista não corta os kits de mais de 7 dias', "return d !== null && d < dias; })", "return true; })"],
  ['ry', 'o kit sem data aparece na lista dos últimos dias', "return d !== null && d < dias; })", "return d === null || d < dias; })"],
  ['rz', 'a lista vai do mais antigo para o mais novo', "String(b.data_kiting ?? '').localeCompare(String(a.data_kiting ?? ''))", "String(a.data_kiting ?? '').localeCompare(String(b.data_kiting ?? ''))"],
  ['sa', '"todos" continua cortando pelos dias', "if (dias === null) return true;", ""],
  ['sb', 'o padrão deixa de ser 7 dias', "export const DIAS_DOS_KITS_FECHADOS = 7;", "export const DIAS_DOS_KITS_FECHADOS = 30;"],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_reabrir_kit_regras.mjs')], { env: { ...process.env, MODULO_REABRIR: modulo }, encoding: 'utf8' });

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
  const copia = path.join(COPIAS, `ReabrirKit.${id}.ts`);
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
