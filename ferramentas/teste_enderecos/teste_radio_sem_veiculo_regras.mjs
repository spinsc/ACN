// Prova as regras puras do "Rádio sem veículo" (src/RadioSemVeiculo.ts, pedido do usuário em 01/12/2026) sem abrir o sistema nem o banco: no tipo Rádio o veículo é sempre opcional; a OP de
// Rádio SEM veículo do catálogo e em envio de material nasce direto na fila do Telecom (sem passar pelo PCP); com veículo, em outro fluxo ou em outro tipo de projeto, nada muda. Confere também
// que a OP que sai daqui é lida pela fila do Telecom (SeparacaoEnvio.ts) e que as telas e a cópia da OP usam a regra de um lugar só (nenhuma refaz a conta por conta própria).
// Rodar: node teste_radio_sem_veiculo_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_RADIO: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_radio_sem_veiculo.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const R = await import(pathToFileURL(process.env.MODULO_RADIO || (RAIZ + '/RadioSemVeiculo.ts')).href);
const S = await import(pathToFileURL(RAIZ + '/SeparacaoEnvio.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const fonte = (arq) => fs.readFileSync(`${RAIZ}/${arq}`, 'utf8');

const op = (extra = {}) => ({ tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: null, ...extra });

// ── o tipo ──
t('Radio é o tipo Rádio (grafado sem acento, como fica gravado)', () => assert.equal(R.ehTipoRadio('Radio'), true));
t('os outros tipos não são Rádio', () => {
  for (const x of ['Transformacao Veicular Ostensiva', 'Venda para Envio', 'Reboque', '', null, undefined, 'radio', 'Rádio']) assert.equal(R.ehTipoRadio(x), false, String(x));
});

// ── há veículo vinculado? ──
t('formulário vazio não tem veículo', () => assert.equal(R.formTemVeiculo({}), false));
t('formulário sem nada (nulo) não tem veículo', () => { assert.equal(R.formTemVeiculo(null), false); assert.equal(R.formTemVeiculo(undefined), false); });
t('o veículo do cabeçalho conta', () => assert.equal(R.formTemVeiculo({ veiculo_id: 'v1' }), true));
t('o veículo de uma unidade do lote conta', () => assert.equal(R.formTemVeiculo({ veiculo_id: '', veiculos: [{ veiculo_id: '' }, { veiculo_id: 'v2' }] }), true));
t('unidades sem veículo escolhido não contam', () => assert.equal(R.formTemVeiculo({ veiculo_id: '', veiculos: [{ veiculo_id: '' }, {}, null, undefined] }), false));
t('modelo escrito à mão não é veículo vinculado', () => assert.equal(R.formTemVeiculo({ veiculo_id: '', modelo: 'Hilux', veiculos: [{ modelo: 'Hilux' }] }), false));

// ── Rádio sem veículo ──
t('Rádio sem veículo', () => assert.equal(R.ehRadioSemVeiculo('Radio', false), true));
t('Rádio com veículo não é "sem veículo"', () => assert.equal(R.ehRadioSemVeiculo('Radio', true), false));
t('outro tipo sem veículo não é Rádio sem veículo', () => assert.equal(R.ehRadioSemVeiculo('Transformacao Veicular Ostensiva', false), false));

// ── o veículo no Rádio é sempre opcional ──
t('no Rádio o veículo obrigatório da Administração vira opcional', () => assert.equal(R.modoDoVeiculoDoTipo('Radio', 'obrigatorio'), 'opcional'));
t('no Rádio o veículo escondido vira opcional (a pessoa precisa poder escolhê-lo)', () => assert.equal(R.modoDoVeiculoDoTipo('Radio', 'oculto'), 'opcional'));
t('no Rádio o opcional continua opcional', () => assert.equal(R.modoDoVeiculoDoTipo('Radio', 'opcional'), 'opcional'));
t('no Rádio, mesmo sem a regra lida, o veículo é opcional', () => assert.equal(R.modoDoVeiculoDoTipo('Radio', undefined), 'opcional'));
t('nos outros tipos vale a regra da Administração', () => {
  assert.equal(R.modoDoVeiculoDoTipo('Transformacao Veicular Ostensiva', 'obrigatorio'), 'obrigatorio');
  assert.equal(R.modoDoVeiculoDoTipo('Reboque', 'oculto'), 'oculto');
  assert.equal(R.modoDoVeiculoDoTipo('Reboque', 'opcional'), 'opcional');
  assert.equal(R.modoDoVeiculoDoTipo('Reboque', undefined), undefined);
});

// ── direto ao Telecom ──
t('Rádio, sem veículo, em envio de material: vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(op()), true));
t('Rádio com veículo segue o caminho de sempre (PCP)', () => assert.equal(R.vaiDiretoAoTelecom(op({ veiculo_id: 'v1' })), false));
t('Rádio em adaptação na matriz, sem veículo, não vai direto (o Telecom não a leria)', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: 'adaptacao_matriz' })), false));
t('Rádio em adaptação externa não vai direto', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: 'adaptacao_externa' })), false));
t('Rádio com envio para adaptação de terceiro não vai direto (ali o Almoxarifado segue como sempre)', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: 'envio_adaptacao_terceiro' })), false));
t('Rádio sem fluxo escolhido não vai direto (OP antiga sem rota)', () => { assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: '' })), false); assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: null })), false); });
t('Rádio só de serviço de terceiro não vai direto (tem a rota dela)', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: 'somente_servico_terceiro' })), false));
t('outro tipo de projeto em envio, sem veículo, não vai direto ao Telecom', () => {
  assert.equal(R.vaiDiretoAoTelecom(op({ tipo_projeto: 'Transformacao Veicular Ostensiva' })), false);
  assert.equal(R.vaiDiretoAoTelecom(op({ tipo_projeto: 'Reboque' })), false);
});
t('Venda para Envio não é Rádio: não vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(op({ tipo_projeto: 'Venda para Envio', fluxo_entrega: null })), false));
t('sem OP não vai a lugar nenhum', () => { assert.equal(R.vaiDiretoAoTelecom(null), false); assert.equal(R.vaiDiretoAoTelecom(undefined), false); assert.equal(R.vaiDiretoAoTelecom({}), false); });

// ── a etapa em que a OP nasce ──
t('Rádio sem veículo nasce "Aguardando Almox", a etapa que a fila do Telecom lê', () => assert.equal(R.statusInicialDaOpNova(op()), 'Aguardando Almox'));
t('a etapa do Telecom é a constante da regra', () => assert.equal(R.STATUS_DIRETO_AO_TELECOM, 'Aguardando Almox'));
t('Rádio com veículo nasce no PCP', () => assert.equal(R.statusInicialDaOpNova(op({ veiculo_id: 'v1' })), 'Em Espera PCP'));
t('adaptação comum nasce no PCP', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1' }), 'Em Espera PCP'));
t('adaptação sem veículo (tipo que exige veículo) continua no PCP', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'envio_material', veiculo_id: null }), 'Em Espera PCP'));
t('a OP só de serviço de terceiro continua nascendo na espera do prestador', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Radio', fluxo_entrega: 'somente_servico_terceiro', veiculo_id: null }), 'Aguardando Servico de Terceiro'));
t('OP sem nada nasce no PCP, como sempre', () => assert.equal(R.statusInicialDaOpNova({}), 'Em Espera PCP'));

// ── o relógio do PCP ──
t('Rádio sem veículo não começa o relógio do PCP', () => assert.equal(R.naoPassaPeloPcp(op()), true));
t('Rádio com veículo começa o relógio do PCP', () => assert.equal(R.naoPassaPeloPcp(op({ veiculo_id: 'v1' })), false));
t('a OP só de serviço de terceiro também não passa pelo PCP', () => assert.equal(R.naoPassaPeloPcp({ fluxo_entrega: 'somente_servico_terceiro' }), true));
t('adaptação comum passa pelo PCP', () => assert.equal(R.naoPassaPeloPcp({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz' }), false));

// ── a fila do Telecom lê a OP que sai daqui ──
t('a OP direta aparece na fila do Telecom e não na do Almoxarifado', () => {
  const nova = { ...op(), status_geral: R.statusInicialDaOpNova(op()), itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 2 }] };
  assert.ok(S.STATUS_DE_SEPARACAO.includes(nova.status_geral), 'a etapa precisa ser uma das que o Telecom lê');
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_ALMOXARIFADO), false);
  assert.equal(S.separaNoTelecom(nova), true);
});
t('sem linhas vendidas a OP direta ainda é do Telecom', () => assert.equal(S.separaNoTelecom({ ...op(), status_geral: 'Aguardando Almox', itens_vendidos: [] }), true));

// ── as telas e a cópia usam a regra de um lugar só ──
t('a Nova OP usa a regra (etapa, relógio do PCP, veículo opcional e fluxo automático)', () => {
  const f = fonte('NovaOpOsModal.tsx');
  for (const trecho of ['statusInicialDaOpNova(', 'naoPassaPeloPcp(', 'vaiDiretoAoTelecom(', 'modoDoVeiculoDoTipo(', 'ehRadioSemVeiculo(', 'formTemVeiculo(', 'FLUXO_DO_RADIO_SEM_VEICULO', 'data-teste="radio-sem-veiculo"'])
    assert.ok(f.includes(trecho), `NovaOpOsModal.tsx perdeu ${trecho}`);
  assert.ok(!/status_geral:\s*statusInicialDaOp\(/.test(f), 'a Nova OP voltou a ler a etapa inicial sem olhar o Rádio sem veículo');
});
t('a cópia da OP usa a mesma regra', () => {
  const f = fonte('CopiarOpOs.ts');
  assert.ok(f.includes('statusInicialDaOpNova(origem)') && f.includes('naoPassaPeloPcp(origem)') && f.includes('statusInicialDaOpNova(lida)'), 'CopiarOpOs.ts não usa a regra nos três pontos');
});
t('a conferência "o que falta para seguir ao PCP" não exige veículo no Rádio', () => assert.ok(fonte('OpObrigatorios.ts').includes('!ehTipoRadio(o?.tipo_projeto)')));
t('a troca de fluxo da unidade não exige veículo no Rádio', () => assert.ok(fonte('TrocarFluxoModal.tsx').includes('ehTipoRadio(o.tipo_projeto)')));
t('a tela do Telecom e do Almoxarifado sabe que a OP direta não tem BOM', () => assert.ok(fonte('AlmoxarifadoTab.tsx').includes('vaiDiretoAoTelecom(o)')));

console.log(`teste_radio_sem_veiculo_regras: ${ok} conferências passaram${process.exitCode ? ' (HÁ FALHAS)' : ''}.`);
