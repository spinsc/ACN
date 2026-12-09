// Prova que o teste das regras do Simulador de viagens (`teste_viagem_simulador_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/ViagemSimulador.ts
// (valores lembrados, simulação em branco, o que falta, rota aplicada, dados da Nova viagem, texto) e de src/utils/permissoes.ts (quem abre só o Simulador), e confere que o teste FALHA em cada um.
// As cópias ficam em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado. Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_viagem_simulador.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL_SIM = path.resolve(AQUI, '../../src/ViagemSimulador.ts');
const ORIGINAL_PERM = path.resolve(AQUI, '../../src/utils/permissoes.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const lerFonte = (arq) => fs.readFileSync(arq, 'utf8').replace(/\r\n/g, '\n');
const fonteSim = lerFonte(ORIGINAL_SIM);
const fontePerm = lerFonte(ORIGINAL_PERM);

const DEFEITOS_SIM = [
  // ── valores lembrados ──
  ['sa', 'o valor negativo guardado passa a valer', 'Number.isFinite(x) && x >= 0)', 'Number.isFinite(x))'],
  ['sb', 'o valor que não é número finito (NaN, infinito) passa a valer', 'typeof x === \'number\' && Number.isFinite(x) && x >= 0)', 'typeof x === \'number\' && x >= 0)'],
  ['sc', 'o texto numérico guardado ("6,10") passa a valer como número', "typeof x === 'number' && Number.isFinite(x)", "x !== undefined && Number.isFinite(Number(x))"],
  ['sd', 'o km rodado nulo (= custo real) deixa de ser lembrado', "if (k === 'valor_km_rodado' && x === null) { saida[k] = null; continue; }", ''],
  ['se', 'o horário de saída deixa de ser conferido', "/^([01]\\d|2[0-3]):[0-5]\\d$/.test(bruto.hora_saida)", 'true'],
  ['sf', 'o horário de saída com hora 25 passa a valer', '2[0-3]', '2[0-9]'],
  ['sg', 'o texto estragado derruba a tela', 'try { bruto = JSON.parse(texto); } catch { return {}; }', 'bruto = JSON.parse(texto);'],
  ['si', 'os pedágios passam a ser guardados para a próxima simulação', "'valor_km_rodado', 'margem_pct',\n]", "'valor_km_rodado', 'margem_pct', 'pedagios',\n]"],
  ['sj', 'o horário de saída deixa de ser guardado', "if (custos && typeof custos.hora_saida === 'string') s.hora_saida = custos.hora_saida;", ''],
  // ── a simulação em branco ──
  ['sk', 'a simulação em branco deixa de levar os últimos valores lembrados', '...CUSTOS_PADRAO, ...lembrados, pedagios', '...CUSTOS_PADRAO, pedagios'],
  ['sl', 'os padrões passam por cima dos valores lembrados', '...CUSTOS_PADRAO, ...lembrados, pedagios', '...lembrados, ...CUSTOS_PADRAO, pedagios'],
  ['sm', 'os pedágios do uso anterior passam para a nova simulação', "pedagios: [], outros: [], noites: null", "pedagios: (lembrados as Livre).pedagios || [], outros: [], noites: null"],
  ['sn', 'as noites digitadas passam a valer na simulação nova', "pedagios: [], outros: [], noites: null", "pedagios: [], outros: [], noites: (lembrados as Livre).noites ?? null"],
  ['so', 'a simulação em branco começa com ida só (sem volta)', 'titulo: \'\', data_saida: \'\', pessoas: 1, origem: null, paradas: [] as Livre[], ida_e_volta: true,', 'titulo: \'\', data_saida: \'\', pessoas: 1, origem: null, paradas: [] as Livre[], ida_e_volta: false,'],
  // ── o que falta ──
  ['sp', 'a rota desatualizada deixa de ser percebida', "v.rota.assinatura !== assinaturaDoRoteiro(", "v.rota.assinatura === assinaturaDoRoteiro("],
  ['sq', 'a volta (ida_e_volta) deixa de contar na assinatura da rota', '(v.paradas || []) as Ponto[], !!v.ida_e_volta, !!v.otimizar_ordem);\n}', '(v.paradas || []) as Ponto[], true, !!v.otimizar_ordem);\n}'],
  ['sr', 'sem saída nem parada não falta nada', "if (!v?.origem) falta.push('o ponto de saída');", ''],
  ['ss', 'a falta de parada deixa de ser avisada', "if (!(v?.paradas || []).length) falta.push('ao menos uma parada');", ''],
  ['st', 'a rota por calcular deixa de ser avisada', "if (!v?.rota) falta.push('calcular a rota');", "if (!v?.rota) { /* nada */ }"],
  ['su', 'a rota velha deixa de pedir o recálculo', "else if (rotaDesatualizada(v)) falta.push('recalcular a rota (o roteiro mudou depois do último cálculo)');", ''],
  ['sv', 'pede a rota mesmo sem saída e parada', "if (v?.origem && (v?.paradas || []).length) {", "if (true) {"],
  // ── rota aplicada ──
  ['sw', 'a melhor ordem deixa de reordenar as paradas', 'if (rota.otimizada) {', 'if (false) {'],
  ['sx', 'a rota sempre reordena, mesmo sem melhor ordem', 'if (rota.otimizada) {', 'if (true) {'],
  ['sz', 'aplicar a rota muda a simulação de antes', 'return { ...v, paradas, rota: { ...rota, assinatura', 'v.rota = { ...rota }; return { ...v, paradas, rota: { ...rota, assinatura'],
  // ── criar a viagem ──
  ['ta', 'o título deixa de ser aparado', "titulo: String(v?.titulo || '').trim(),", "titulo: String(v?.titulo || ''),"],
  ['tb', 'a data de saída deixa de ir para a Nova viagem', "data_saida: v?.data_saida || '',", "data_saida: '',"],
  ['tc', 'pessoas zero vira zero na Nova viagem', 'pessoas: Math.max(1, Math.floor(Number(v?.pessoas) || 1)),', 'pessoas: Math.floor(Number(v?.pessoas) || 0),'],
  ['td', 'as paradas passam por referência (mexer na viagem mexe na simulação)', 'paradas: clonar(v?.paradas) || [],', 'paradas: v?.paradas || [],'],
  ['te', 'os custos passam por referência', 'custos: clonar(v?.custos) || {},', 'custos: v?.custos || {},'],
  ['tf', 'a rota calculada deixa de ir para a Nova viagem', 'rota: clonar(v?.rota) || null,', 'rota: null,'],
  ['tg', 'o ponto de saída passa por referência', 'origem: clonar(v?.origem) || null,', 'origem: v?.origem || null,'],
  ['th', 'o carro da simulação passa a ir para a Nova viagem', "titulo: String(v?.titulo || '').trim(),", "titulo: String(v?.titulo || '').trim(), veiculo_id: v?.veiculo_id,"],
  // ── o texto ──
  ['ti', 'o texto deixa de dizer que é simulação', "base[0] = base[0].replace('ORÇAMENTO DE VIAGEM', 'SIMULAÇÃO DE ORÇAMENTO DE VIAGEM');", ''],
  ['tj', 'o veículo deixa de constar no texto', "if (veiculo && i >= 0) base.splice(i + 1, 0, `Veículo: ${veiculo}`);", ''],
  ['tk', 'o veículo vai para o fim do texto, longe das pessoas', 'base.splice(i + 1, 0,', 'base.splice(base.length, 0,'],
  ['tl', 'a linha de veículo aparece mesmo sem veículo', 'if (veiculo && i >= 0)', 'if (i >= 0)'],
  ['tm', 'o aviso de valores estimados some', "base.push('', 'Valores estimados, sem pedágio automático: confira antes de fechar com o cliente.');", ''],
  ['tn', 'a simulação sem título deixa de ter nome no texto', "titulo: v?.titulo || 'simulação sem título'", "titulo: v?.titulo"],
];

const DEFEITOS_PERM = [
  ['pa', 'quem tem a aba Viagens também passa a abrir "só o Simulador"', "!abas.includes('viagens') && ['crm'", "['crm'"],
  ['pb', 'o Admin passa a abrir só o Simulador', "export const soSimuladorDeViagens = (u: Livre) => {\n  if (!u || u.perfil === 'Admin') return false;", "export const soSimuladorDeViagens = (u: Livre) => {\n  if (!u) return false;"],
  ['pd', 'o CRM deixa de valer como comercial', "['crm', 'licitacoes', 'comercial']", "['licitacoes', 'comercial']"],
  ['pe', 'as Licitações deixam de valer como comercial', "['crm', 'licitacoes', 'comercial']", "['crm', 'comercial']"],
  ['pf', 'a aba Comercial deixa de valer', "['crm', 'licitacoes', 'comercial']", "['crm', 'licitacoes']"],
  ['pg', 'qualquer pessoa sem a aba Viagens passa a abrir o Simulador (Compras, Almoxarifado)', "['crm', 'licitacoes', 'comercial'].some(a => abas.includes(a))", "true"],
  ['ph', 'a aba Compras passa a valer como comercial', "['crm', 'licitacoes', 'comercial']", "['crm', 'licitacoes', 'comercial', 'compras']"],
  ['pi', 'sem usuário estoura', "export const soSimuladorDeViagens = (u: Livre) => {\n  if (!u || u.perfil === 'Admin') return false;", "export const soSimuladorDeViagens = (u: Livre) => {\n  if (u.perfil === 'Admin') return false;"],
];

const rodar = (sim, perm) => spawnSync(process.execPath, [path.join(AQUI, 'teste_viagem_simulador_regras.mjs')],
  { env: { ...process.env, MODULO_VIAGEM_SIMULADOR: sim, MODULO_PERMISSOES: perm }, encoding: 'utf8' });

const base = rodar(ORIGINAL_SIM, ORIGINAL_PERM);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
const plantar = (lista, fonte, nomeArquivo, comoRodar) => {
  for (const [id, nome, de, para] of lista) {
    if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
    ids.add(id);
    if (filtro && !filtro.test(id)) continue;
    const n = de === '' ? 0 : fonte.split(de).length - 1;
    if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${nomeArquivo} (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
    const copia = path.join(COPIAS, `${nomeArquivo.replace(/\.ts$/, '')}.${id}.ts`);
    fs.writeFileSync(copia, fonte.replace(de, () => para));
    const r = comoRodar(copia);
    plantados++;
    const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
    const pego = r.status !== 0 && (falhas > 0 || /Error|erro/i.test(r.stderr));
    console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
    if (!pego) naoPegos++;
  }
};
plantar(DEFEITOS_SIM, fonteSim, 'ViagemSimulador.ts', (copia) => rodar(copia, ORIGINAL_PERM));
plantar(DEFEITOS_PERM, fontePerm, 'permissoes.ts', (copia) => rodar(ORIGINAL_SIM, copia));
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
