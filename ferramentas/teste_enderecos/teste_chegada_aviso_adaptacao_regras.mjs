// Prova a regra de 04/12/2026: a OP que não passa, nem está programada para passar, pela ADAPTAÇÃO não avisa a Adaptação (o gerente dela recebia "veículo chegou à matriz" de OP só de
// plotagem, a A1812.2611). `passaPelaAdaptacao` (SeparacaoEnvio.ts) diz quem passa e `quemMencionar` (ChegadaDoVeiculo.ts) só põe a Adaptação na lista dessas OPs; PCP e vendedor seguem.
// Rodar: node teste_chegada_aviso_adaptacao_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` ensina a achar os vizinhos sem a extensão; não precisa de build nem de banco)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
register('./resolver_banco_falso.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_SEPARACAO e MODULO_CHEGADA: caminho de um .ts no lugar do código de verdade (é assim que o plantador de defeitos prova que este teste pega cada defeito)
const S = await import(pathToFileURL(process.env.MODULO_SEPARACAO || (RAIZ + '/SeparacaoEnvio.ts')).href);
const C = await import(pathToFileURL(process.env.MODULO_CHEGADA || (RAIZ + '/ChegadaDoVeiculo.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const op = (extra = {}) => ({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1', data_chegada_pcp: '2026-12-01', itens_vendidos: [], ...extra });

// ── quem passa pela Adaptação ──
t('adaptação na matriz passa', () => assert.equal(S.passaPelaAdaptacao(op()), true));
t('adaptação externa passa', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: 'adaptacao_externa' })), true));
t('fluxo vazio é o comportamento antigo: passa', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: '' })), true));
t('fabricação da serralheria termina na adaptação: passa', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: 'fabricacao_serralheria_envio' })), true));
t('envio de material não passa', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: 'envio_material' })), false));
t('envio para adaptação de terceiro não passa', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: 'envio_adaptacao_terceiro' })), false));
t('Venda para Envio não passa, qualquer que seja o fluxo escrito', () => assert.equal(S.passaPelaAdaptacao(op({ tipo_projeto: 'Venda para Envio', fluxo_entrega: 'adaptacao_matriz' })), false));
t('somente serviço de terceiro não passa (a A1812.2611)', () => assert.equal(S.passaPelaAdaptacao(op({ fluxo_entrega: 'somente_servico_terceiro' })), false));
t('Rádio com veículo em adaptação é instalado pelo Telecom: não passa', () => assert.equal(S.passaPelaAdaptacao(op({ tipo_projeto: 'Radio' })), false));
t('Rádio sem veículo direto no Telecom não passa', () => assert.equal(S.passaPelaAdaptacao(op({ tipo_projeto: 'Radio', veiculo_id: null, data_chegada_pcp: null })), false));
t('OP mista (adaptação + rádio): a Adaptação instala a sua parte, passa', () => assert.equal(S.passaPelaAdaptacao(op({ itens_vendidos: [{ nome: 'Barra' }, { nome: 'Rádio', setor: 'Telecom' }] })), true));
t('sem OP para ler, vale o comportamento antigo (fluxo vazio cai na Adaptação)', () => assert.equal(S.passaPelaAdaptacao(null), true));

// ── quem recebe o aviso de que o veículo chegou ──
const usuarios = [
  { id: 'felipe', nome: 'FELIPE OLIVEIRA', perfil: 'Gerente Produção', abas_permitidas: ['producao'] },
  { id: 'pcp', nome: 'PCP UM', perfil: 'PCP', abas_permitidas: ['pcp'] },
  { id: 'thiago', nome: 'THIAGO MEDEIROS', perfil: 'Comercial', abas_permitidas: ['crm'] },
  { id: 'sac', nome: 'ISA', perfil: 'SAC', abas_permitidas: ['sac'] },
];
const responsaveis = [{ perfil: 'Produção', usuario_id: 'felipe' }, { perfil: 'PCP', usuario_id: 'pcp' }];
const quem = (o) => C.quemMencionar({ op: { vendedor: 'THIAGO MEDEIROS', ...o }, usuarios, responsaveis, autorId: 'sac' }).map(d => d.id).sort();

t('OP de adaptação avisa PCP, Adaptação e vendedor, como sempre', () => assert.deepEqual(quem(op()), ['felipe', 'pcp', 'thiago']));
t('OP só de serviço de terceiro avisa PCP e vendedor, nunca o Felipe', () => assert.deepEqual(quem(op({ fluxo_entrega: 'somente_servico_terceiro' })), ['pcp', 'thiago']));
t('Rádio do Telecom avisa PCP e vendedor, nunca o Felipe', () => assert.deepEqual(quem(op({ tipo_projeto: 'Radio' })), ['pcp', 'thiago']));
t('OP de envio avisa PCP e vendedor, nunca o Felipe', () => assert.deepEqual(quem(op({ fluxo_entrega: 'envio_material' })), ['pcp', 'thiago']));
t('quem registrou a chegada nunca recebe o próprio aviso', () => assert.equal(quem(op()).includes('sac'), false));
t('o Felipe fica de fora mesmo marcado como responsável da Produção', () => assert.equal(quem(op({ fluxo_entrega: 'somente_servico_terceiro' })).includes('felipe'), false));

console.log(ok === 0 ? 'nenhuma conferência rodou' : `${ok} conferências passaram${process.exitCode ? ', mas houve falhas' : ''}`);
