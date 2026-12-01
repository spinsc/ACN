// Prova que o teste das regras do Rádio sem veículo (`teste_radio_sem_veiculo_regras.mjs`) não é de enfeite: planta, UM DE CADA VEZ, defeitos de propósito numa CÓPIA de src/RadioSemVeiculo.ts
// (a rota, a etapa em que a OP nasce e a que ela vai depois do Telecom) e de src/SeparacaoEnvio.ts (a fila do Telecom), e confere que o teste FALHA em cada um.
// As cópias ficam em saida/copias_contratos/, nunca em src/: nada do código de verdade é tocado.
// Defeito que passa = teste fraco: reforce o teste, não apague o defeito.
// Como rodar: node plantar_defeitos_radio_sem_veiculo.mjs   (não precisa de servidor nem de navegador; um id como argumento roda só os defeitos que casam)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGINAL_RADIO = path.resolve(AQUI, '../../src/RadioSemVeiculo.ts');
const ORIGINAL_SEPARACAO = path.resolve(AQUI, '../../src/SeparacaoEnvio.ts');
const COPIAS = path.join(AQUI, 'saida', 'copias_contratos');
fs.mkdirSync(COPIAS, { recursive: true });
const lerFonte = (arq) => fs.readFileSync(arq, 'utf8').replace(/\r\n/g, '\n');
const fonteRadio = lerFonte(ORIGINAL_RADIO);
const fonteSeparacao = lerFonte(ORIGINAL_SEPARACAO);

// id, o que o defeito faz (em português de processo), o trecho que precisa aparecer UMA vez e o que entra no lugar
const DEFEITOS_RADIO = [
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
  // ── a rota ──
  ['rn', 'a OP de Rádio com veículo passa a ter rota direta', 'ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)', 'ehRadioSemVeiculo(op.tipo_projeto, false)'],
  ['ro', 'o fluxo deixa de ser conferido: Rádio sem veículo em qualquer outro fluxo (serralheria, terceiro) ganha rota de envio', "return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'envio_material' ? 'envio' : null;", "return 'envio';"],
  ['rp', 'o fluxo vazio passa a valer como envio de material', "return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'envio_material' ? 'envio' : null;", "return !op.fluxo_entrega || fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'envio_material' ? 'envio' : null;"],
  ['rq', 'a adaptação sem veículo passa a ser tratada como envio (embala e abre o frete)', "if (ehRadioSemVeiculoEmAdaptacao(op)) return 'adaptacao';", "if (ehRadioSemVeiculoEmAdaptacao(op)) return 'envio';"],
  ['rr', 'a adaptação sem veículo deixa de ser reconhecida (volta ao PCP)', "if (ehRadioSemVeiculoEmAdaptacao(op)) return 'adaptacao';", "if (ehRadioSemVeiculoEmAdaptacao(op) && false) return 'adaptacao';"],
  ['rs', 'a OP nula passa a ter rota', 'if (!op || !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return null;', 'if (op && !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return null;'],
  // ── direto ao Telecom e ao Comercial ──
  ['rt', 'quem tem rota direta passa a seguir pelo PCP (e o resto vai direto)', 'rotaDoRadioSemVeiculo(op) !== null;', 'rotaDoRadioSemVeiculo(op) === null;'],
  ['ru', 'toda OP passa a ir direto ao Telecom', 'rotaDoRadioSemVeiculo(op) !== null;', 'true;'],
  ['rv', 'o envio de material passa a terminar no Comercial, sem frete', "rotaDoRadioSemVeiculo(op) === 'adaptacao';", 'rotaDoRadioSemVeiculo(op) !== null;'],
  ['rw', 'a adaptação passa a embalar e abrir frete (não termina no Comercial)', "rotaDoRadioSemVeiculo(op) === 'adaptacao';", "rotaDoRadioSemVeiculo(op) === 'envio';"],
  // ── a etapa em que a OP nasce ──
  ['rx', 'a OP direta nasce no PCP', "export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';", "export const STATUS_DIRETO_AO_TELECOM = 'Em Espera PCP';"],
  ['ry', 'a OP direta nasce numa etapa que o Telecom não lê', "export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';", "export const STATUS_DIRETO_AO_TELECOM = 'Kit OK - Aguardando PCP';"],
  ['rz', 'a etapa inicial deixa de olhar o Rádio sem veículo', 'vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);', 'statusInicialDaOp(op?.fluxo_entrega);'],
  ['sa', 'a OP só de serviço de terceiro deixa de nascer na espera do prestador', ': statusInicialDaOp(op?.fluxo_entrega);', ": 'Em Espera PCP';"],
  ['sb', 'toda OP nova passa a ir direto ao Telecom', 'vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);', 'STATUS_DIRETO_AO_TELECOM;'],
  // ── o relógio do PCP ──
  ['sc', 'toda OP passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'false;'],
  ['sd', 'a OP de serviço de terceiro passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'vaiDiretoAoTelecom(op);'],
  ['se', 'a OP direta passa a começar o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", "statusInicialDaOp(op?.fluxo_entrega) !== 'Em Espera PCP';"],
  ['sf', 'toda OP passa a pular o relógio do PCP', "statusInicialDaOpNova(op) !== 'Em Espera PCP';", 'true;'],
  // ── a etapa depois que o Telecom fecha a separação ──
  ['sg', 'a adaptação sem veículo segue ao PCP depois do kit (não vai ao Comercial)', 'terminaNoComercialSemFrete(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;', 'STATUS_KIT_AGUARDANDO_PCP;'],
  ['sh', 'o envio de material também vai ao Comercial depois do kit', 'terminaNoComercialSemFrete(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;', 'vaiDiretoAoTelecom(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;'],
  ['si', 'o faturamento antecipado deixa de ser respeitado (sempre espera o Comercial)', 'terminaNoComercialSemFrete(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;', "terminaNoComercialSemFrete(op) ? 'Aguardando Liberacao Comercial' : STATUS_KIT_AGUARDANDO_PCP;"],
  ['sj', 'toda OP vai ao Comercial depois do kit', 'terminaNoComercialSemFrete(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;', 'statusDeLiberacaoComercial(op);'],
  ['sk', 'a etapa do PCP depois do kit muda', "export const STATUS_KIT_AGUARDANDO_PCP = 'Kit OK - Aguardando PCP';", "export const STATUS_KIT_AGUARDANDO_PCP = 'Em Espera PCP';"],
  // ── o que o histórico da OP diz ──
  ['sl', 'na adaptação o histórico diz só que foi ao Telecom, sem dizer que segue ao Comercial', "return rota === 'adaptacao' ? EVENTO_DIRETO_AO_TELECOM_ADAPTACAO : rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM : '';", "return rota === 'adaptacao' ? EVENTO_DIRETO_AO_TELECOM : rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM : '';"],
  ['sm', 'a OP que não vai direto ganha uma linha de histórico', "rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM : '';", 'EVENTO_DIRETO_AO_TELECOM;'],
  ['sn', 'o envio ganha o texto da adaptação no histórico', "rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM : '';", "rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM_ADAPTACAO : '';"],
];

// os defeitos da fila do Telecom (SeparacaoEnvio.ts): quem é o "Rádio sem veículo em adaptação" e para onde a OP vai
const DEFEITOS_SEPARACAO = [
  ['ta', 'o envio para adaptação de terceiro passa a valer como adaptação do Rádio sem veículo', "['adaptacao_matriz', 'adaptacao_externa'];", "['adaptacao_matriz', 'adaptacao_externa', 'envio_adaptacao_terceiro'];"],
  ['tb', 'a adaptação externa deixa de valer', "['adaptacao_matriz', 'adaptacao_externa'];", "['adaptacao_matriz'];"],
  ['tc', 'a adaptação na matriz deixa de valer', "['adaptacao_matriz', 'adaptacao_externa'];", "['adaptacao_externa'];"],
  ['td', 'o Rádio COM veículo em adaptação passa a ser do Telecom', '!o?.veiculo_id && o?.data_chegada_pcp == null', 'o?.data_chegada_pcp == null'],
  ['te', 'qualquer tipo de projeto sem veículo em adaptação passa a ser do Telecom', 'return o?.tipo_projeto === TIPO_RADIO && !o?.veiculo_id &&', 'return !o?.veiculo_id &&'],
  ['tf', 'o Rádio sem veículo em adaptação deixa de ser do Telecom', 'if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_TELECOM];', 'if (false) return [SETOR_TELECOM];'],
  ['tg', 'o Rádio sem veículo em adaptação passa a ser do Almoxarifado', 'if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_TELECOM];', 'if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_ALMOXARIFADO];'],
  ['th', 'o setor padrão da venda deixa de olhar o Rádio sem veículo em adaptação', '(ehRadioEmEnvio(o) || ehRadioSemVeiculoEmAdaptacao(o) ? SETOR_TELECOM', '(ehRadioEmEnvio(o) ? SETOR_TELECOM'],
  ['ti', 'a fila do Telecom passa a ler a OP em adaptação como venda composta', 'if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_TELECOM];', 'if (ehRadioSemVeiculoEmAdaptacao(o)) return [SETOR_ALMOXARIFADO, SETOR_TELECOM];'],
  ['tj', 'a OP de Rádio em adaptação que já passou pelo PCP passa a ser levada ao Telecom e ao Comercial (sem produzir)', 'o?.data_chegada_pcp == null && ', ''],
  ['tk', 'só a OP que já passou pelo PCP passa a valer como direta', 'o?.data_chegada_pcp == null && ', 'o?.data_chegada_pcp != null && '],
];

const rodar = (moduloRadio, moduloSeparacao) => spawnSync(process.execPath, [path.join(AQUI, 'teste_radio_sem_veiculo_regras.mjs')],
  { env: { ...process.env, MODULO_RADIO: moduloRadio, MODULO_SEPARACAO: moduloSeparacao }, encoding: 'utf8' });

// 1) sem defeito o teste tem de passar (senão a prova não vale)
const base = rodar(ORIGINAL_RADIO, ORIGINAL_SEPARACAO);
if (base.status !== 0) { console.error('O teste já FALHA sem defeito nenhum; arrume antes.\n' + base.stdout + base.stderr); process.exit(2); }
console.log('sem defeito: o teste passa (' + base.stdout.trim().split('\n').pop() + ')');

// 2) um defeito de cada vez
const filtro = process.argv[2] ? new RegExp(process.argv[2]) : null;
let naoPegos = 0, plantados = 0;
const ids = new Set();
const plantar = (lista, fonte, nomeArquivo, original, comoRodar) => {
  for (const [id, nome, de, para] of lista) {
    if (ids.has(id)) { console.error(`ID REPETIDO ${id}`); naoPegos++; continue; }
    ids.add(id);
    if (filtro && !filtro.test(id)) continue;
    const n = fonte.split(de).length - 1;
    if (n !== 1) { console.error(`PULADO ${id}: o trecho aparece ${n} vez(es) em ${nomeArquivo} (precisa ser uma): ${de.slice(0, 70)}`); naoPegos++; continue; }
    const copia = path.join(COPIAS, `${nomeArquivo.replace(/\.ts$/, '')}.${id}.ts`);
    fs.writeFileSync(copia, fonte.replace(de, () => para));
    const r = comoRodar(copia);
    plantados++;
    const falhas = (r.stderr.match(/^FALHOU:/gm) || []).length;
    const pego = r.status !== 0 && falhas > 0;
    console.log(`${pego ? 'PEGO    ' : 'NÃO PEGO'} ${id}  ${nome}${pego ? `  (${falhas} conferência(s) falharam)` : ''}`);
    if (!pego) naoPegos++;
  }
};
plantar(DEFEITOS_RADIO, fonteRadio, 'RadioSemVeiculo.ts', ORIGINAL_RADIO, (copia) => rodar(copia, ORIGINAL_SEPARACAO));
plantar(DEFEITOS_SEPARACAO, fonteSeparacao, 'SeparacaoEnvio.ts', ORIGINAL_SEPARACAO, (copia) => rodar(ORIGINAL_RADIO, copia));
console.log(`\n${plantados} defeitos plantados, ${plantados - naoPegos} pegos` + (naoPegos ? `, ${naoPegos} NÃO PEGOS ou pulados` : ''));
process.exit(naoPegos ? 1 : 0);
