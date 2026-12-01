// Prova que o teste das regras do Rádio sem veículo (`teste_radio_sem_veiculo_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/RadioSemVeiculo.ts
// e confere que o teste FALHA em cada um. A cópia fica em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_radio_sem_veiculo.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL = path.resolve(AQUI, '../../src/RadioSemVeiculo.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const fonte = fs.readFileSync(ORIGINAL, 'utf8').replace(/\r\n/g, '\n');

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS = [
  // ── o tipo ──
  ['ra', 'só o que NÃO é Rádio passa a valer como Rádio', 'tipoProjeto === TIPO_RADIO;', 'tipoProjeto !== TIPO_RADIO;'],
  ['rb', 'todo tipo de projeto passa a valer como Rádio', 'tipoProjeto === TIPO_RADIO;', 'true;'],
  // ── há veículo vinculado? ──
  ['rc', 'o veículo do cabeçalho deixa de contar', 'return !!form?.veiculo_id || (form?.veiculos', 'return (form?.veiculos'],
  ['rd', 'o veículo das unidades do lote deixa de contar', "return !!form?.veiculo_id || (form?.veiculos || []).some((u) => !!u?.veiculo_id);", 'return !!form?.veiculo_id;'],
  ['re', 'a unidade sem veículo escolhido passa a contar', '.some((u) => !!u?.veiculo_id)', '.some((u) => !!u)'],
  ['rf', 'o modelo escrito à mão passa a valer como veículo vinculado', '.some((u) => !!u?.veiculo_id)', '.some((u) => !!(u?.veiculo_id || (u as { modelo?: string })?.modelo))'],
  ['rg', 'o formulário nulo estoura', 'return !!form?.veiculo_id || (form?.veiculos || [])', 'return !!form.veiculo_id || (form.veiculos || [])'],
  // ── Rádio sem veículo ──
  ['rh', 'Rádio com veículo passa a valer como "sem veículo"', 'ehTipoRadio(tipoProjeto) && !temVeiculo;', 'ehTipoRadio(tipoProjeto);'],
  ['ri', 'qualquer tipo sem veículo passa a valer como Rádio sem veículo', 'ehTipoRadio(tipoProjeto) && !temVeiculo;', '!temVeiculo;'],
  // ── o veículo no Rádio é sempre opcional ──
  ['rj', 'no Rádio o veículo obrigatório da Administração continua obrigatório', "ehTipoRadio(tipoProjeto) ? 'opcional' : modoDoFluxo", "ehTipoRadio(tipoProjeto) && modoDoFluxo !== 'obrigatorio' ? 'opcional' : modoDoFluxo"],
  ['rk', 'no Rádio o veículo escondido continua escondido', "ehTipoRadio(tipoProjeto) ? 'opcional' : modoDoFluxo", "ehTipoRadio(tipoProjeto) && modoDoFluxo !== 'oculto' ? 'opcional' : modoDoFluxo"],
  ['rl', 'o veículo passa a ser opcional em todo tipo de projeto', "ehTipoRadio(tipoProjeto) ? 'opcional' : modoDoFluxo", "'opcional'"],
  ['rm', 'o Rádio sem a regra lida deixa de ser opcional', "ehTipoRadio(tipoProjeto) ? 'opcional' : modoDoFluxo", "ehTipoRadio(tipoProjeto) && modoDoFluxo ? 'opcional' : modoDoFluxo"],
  // ── direto ao Telecom ──
  ['rn', 'a OP de Rádio com veículo passa a ir direto ao Telecom', 'ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)', 'ehRadioSemVeiculo(op.tipo_projeto, false)'],
  ['ro', 'o fluxo deixa de ser conferido: Rádio sem veículo em adaptação vai direto', "return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === FLUXO_DO_RADIO_SEM_VEICULO;", 'return true;'],
  ['rp', 'o fluxo vazio passa a valer como envio de material', "return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === FLUXO_DO_RADIO_SEM_VEICULO;", "return !op.fluxo_entrega || fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === FLUXO_DO_RADIO_SEM_VEICULO;"],
  ['rq', 'o fluxo do Rádio sem veículo deixa de ser o envio de material', "export const FLUXO_DO_RADIO_SEM_VEICULO = 'envio_material';", "export const FLUXO_DO_RADIO_SEM_VEICULO = 'adaptacao_matriz';"],
  ['rr', 'a OP nula passa a ir direto ao Telecom', 'if (!op || !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return false;', 'if (op && !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return false;'],
  // ── a etapa em que a OP nasce ──
  ['rs', 'a OP direta nasce no PCP', "export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';", "export const STATUS_DIRETO_AO_TELECOM = 'Em Espera PCP';"],
  ['rt', 'a OP direta nasce numa etapa que o Telecom não lê', "export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';", "export const STATUS_DIRETO_AO_TELECOM = 'Kit OK - Aguardando PCP';"],
  ['ru', 'a etapa inicial deixa de olhar o Rádio sem veículo', 'vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);', 'statusInicialDaOp(op?.fluxo_entrega);'],
  ['rv', 'a OP só de serviço de terceiro deixa de nascer na espera do prestador', ': statusInicialDaOp(op?.fluxo_entrega);', ": 'Em Espera PCP';"],
  ['rw', 'toda OP nova passa a ir direto ao Telecom', 'vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);', 'STATUS_DIRETO_AO_TELECOM;'],
  // ── o relógio do PCP ──
  ['rx', 'toda OP passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'false;'],
  ['ry', 'a OP de serviço de terceiro passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'vaiDiretoAoTelecom(op);'],
  ['rz', 'a OP direta passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", "statusInicialDaOp(op?.fluxo_entrega) !== 'Em Espera PCP';"],
  ['sa', 'toda OP passa a pular o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'true;'],
];

const rodar = (modulo) => spawnSync(process.execPath, [path.join(AQUI, 'teste_radio_sem_veiculo_regras.mjs')], { env: { ...process.env, MODULO_RADIO: modulo }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
for (const [id, nome, de, para] of DEFEITOS) {
  if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
  ids.add(id);
  if (filtro && !filtro.test(id)) continue;
  const n = fonte.split(de).length - 1;
  if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em RadioSemVeiculo.ts (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
  const copia = path.join(COPIAS, `RadioSemVeiculo.${id}.ts`);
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
