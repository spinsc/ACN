// Prova as regras puras do "Rádio sem veículo" (src/RadioSemVeiculo.ts e SeparacaoEnvio.ts, pedido do usuário em 01/12/2026) sem abrir o sistema nem o banco: no tipo Rádio o veículo é sempre
// opcional e o fluxo continua sendo escolhido. A OP de Rádio SEM veículo do catálogo nasce direto na fila do Telecom (sem passar pelo PCP) quando o fluxo é envio de material (o Telecom separa,
// embala e abre o frete) ou adaptação na matriz/externa (o Telecom separa e a OP segue para a liberação do Comercial, sem frete). Com veículo, em outro fluxo ou em outro tipo de projeto,
// nada muda. Confere também que a OP que sai daqui é lida pela fila do Telecom e que as telas e a cópia da OP usam a regra de um lugar só (nenhuma refaz a conta por conta própria).
// Rodar: node teste_radio_sem_veiculo_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_RADIO e MODULO_SEPARACAO: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_radio_sem_veiculo.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const R = await import(pathToFileURL(process.env.MODULO_RADIO || (RAIZ + '/RadioSemVeiculo.ts')).href);
const S = await import(pathToFileURL(process.env.MODULO_SEPARACAO || (RAIZ + '/SeparacaoEnvio.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const fonte = (arq) => fs.readFileSync(`${RAIZ}/${arq}`, 'utf8');

const op = (extra = {}) => ({ tipo_projeto: 'Radio', fluxo_entrega: 'envio_material', veiculo_id: null, ...extra });
const emAdaptacao = (extra = {}) => op({ fluxo_entrega: 'adaptacao_matriz', ...extra });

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

// ── a rota: envio, adaptação ou o caminho de sempre ──
t('Rádio, sem veículo, em envio de material: rota "envio"', () => assert.equal(R.rotaDoRadioSemVeiculo(op()), 'envio'));
t('Rádio, sem veículo, em adaptação na matriz: rota "adaptacao"', () => assert.equal(R.rotaDoRadioSemVeiculo(emAdaptacao()), 'adaptacao'));
t('Rádio, sem veículo, em adaptação externa: rota "adaptacao"', () => assert.equal(R.rotaDoRadioSemVeiculo(emAdaptacao({ fluxo_entrega: 'adaptacao_externa' })), 'adaptacao'));
t('Rádio com veículo segue o caminho de sempre (PCP), em qualquer fluxo', () => {
  for (const f of ['envio_material', 'adaptacao_matriz', 'adaptacao_externa']) assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: f, veiculo_id: 'v1' })), null, f);
});
t('Rádio com envio para adaptação de terceiro não tem rota direta (ali o Almoxarifado segue como sempre)', () => assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: 'envio_adaptacao_terceiro' })), null));
t('Rádio com fabricação da serralheria e envio não tem rota direta', () => assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: 'fabricacao_serralheria_envio' })), null));
t('Rádio sem fluxo escolhido não tem rota direta (OP antiga sem rota)', () => { assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: '' })), null); assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: null })), null); });
t('Rádio só de serviço de terceiro não tem rota direta (tem a rota dela)', () => assert.equal(R.rotaDoRadioSemVeiculo(op({ fluxo_entrega: 'somente_servico_terceiro' })), null));
t('outro tipo de projeto, sem veículo, não tem rota direta em nenhum fluxo', () => {
  for (const tipo of ['Transformacao Veicular Ostensiva', 'Reboque']) for (const f of ['envio_material', 'adaptacao_matriz', 'adaptacao_externa']) assert.equal(R.rotaDoRadioSemVeiculo(op({ tipo_projeto: tipo, fluxo_entrega: f })), null, `${tipo} ${f}`);
});
t('Venda para Envio não é Rádio: não tem rota direta', () => assert.equal(R.rotaDoRadioSemVeiculo(op({ tipo_projeto: 'Venda para Envio', fluxo_entrega: null })), null));
t('sem OP não tem rota', () => { assert.equal(R.rotaDoRadioSemVeiculo(null), null); assert.equal(R.rotaDoRadioSemVeiculo(undefined), null); assert.equal(R.rotaDoRadioSemVeiculo({}), null); });

// ── direto ao Telecom ──
t('Rádio, sem veículo, em envio de material: vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(op()), true));
t('Rádio, sem veículo, em adaptação na matriz: vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(emAdaptacao()), true));
t('Rádio, sem veículo, em adaptação externa: vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(emAdaptacao({ fluxo_entrega: 'adaptacao_externa' })), true));
t('Rádio com veículo segue o caminho de sempre (PCP)', () => assert.equal(R.vaiDiretoAoTelecom(op({ veiculo_id: 'v1' })), false));
t('Rádio com veículo em adaptação segue pelo PCP', () => assert.equal(R.vaiDiretoAoTelecom(emAdaptacao({ veiculo_id: 'v1' })), false));
t('Rádio com envio para adaptação de terceiro não vai direto', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: 'envio_adaptacao_terceiro' })), false));
t('Rádio sem fluxo escolhido não vai direto', () => assert.equal(R.vaiDiretoAoTelecom(op({ fluxo_entrega: '' })), false));
t('outro tipo de projeto não vai direto ao Telecom', () => assert.equal(R.vaiDiretoAoTelecom(emAdaptacao({ tipo_projeto: 'Transformacao Veicular Ostensiva' })), false));
t('sem OP não vai a lugar nenhum', () => { assert.equal(R.vaiDiretoAoTelecom(null), false); assert.equal(R.vaiDiretoAoTelecom(undefined), false); assert.equal(R.vaiDiretoAoTelecom({}), false); });

// ── onde a OP termina no Telecom: Comercial sem frete (só a adaptação) ──
t('na adaptação, depois do Telecom a OP vai ao Comercial, sem frete', () => assert.equal(R.terminaNoComercialSemFrete(emAdaptacao()), true));
t('na adaptação externa também', () => assert.equal(R.terminaNoComercialSemFrete(emAdaptacao({ fluxo_entrega: 'adaptacao_externa' })), true));
t('em envio de material o Telecom embala e abre o frete: não termina no Comercial', () => assert.equal(R.terminaNoComercialSemFrete(op()), false));
t('Rádio com veículo não termina no Comercial', () => assert.equal(R.terminaNoComercialSemFrete(emAdaptacao({ veiculo_id: 'v1' })), false));
t('sem OP não termina no Comercial', () => { assert.equal(R.terminaNoComercialSemFrete(null), false); assert.equal(R.terminaNoComercialSemFrete({}), false); });

// ── a etapa em que a OP nasce ──
t('Rádio sem veículo em envio nasce "Aguardando Almox", a etapa que a fila do Telecom lê', () => assert.equal(R.statusInicialDaOpNova(op()), 'Aguardando Almox'));
t('Rádio sem veículo em adaptação também nasce "Aguardando Almox"', () => assert.equal(R.statusInicialDaOpNova(emAdaptacao()), 'Aguardando Almox'));
t('a etapa do Telecom é a constante da regra', () => assert.equal(R.STATUS_DIRETO_AO_TELECOM, 'Aguardando Almox'));
t('Rádio com veículo nasce no PCP', () => { assert.equal(R.statusInicialDaOpNova(op({ veiculo_id: 'v1' })), 'Em Espera PCP'); assert.equal(R.statusInicialDaOpNova(emAdaptacao({ veiculo_id: 'v1' })), 'Em Espera PCP'); });
t('adaptação comum nasce no PCP', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1' }), 'Em Espera PCP'));
t('adaptação de outro tipo, sem veículo, continua no PCP', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: null }), 'Em Espera PCP'));
t('Rádio com envio para adaptação de terceiro, sem veículo, nasce no PCP', () => assert.equal(R.statusInicialDaOpNova(op({ fluxo_entrega: 'envio_adaptacao_terceiro' })), 'Em Espera PCP'));
t('a OP só de serviço de terceiro continua nascendo na espera do prestador', () => assert.equal(R.statusInicialDaOpNova({ tipo_projeto: 'Radio', fluxo_entrega: 'somente_servico_terceiro', veiculo_id: null }), 'Aguardando Servico de Terceiro'));
t('OP sem nada nasce no PCP, como sempre', () => assert.equal(R.statusInicialDaOpNova({}), 'Em Espera PCP'));

// ── o relógio do PCP ──
t('Rádio sem veículo (envio ou adaptação) não começa o relógio do PCP', () => { assert.equal(R.naoPassaPeloPcp(op()), true); assert.equal(R.naoPassaPeloPcp(emAdaptacao()), true); });
t('Rádio com veículo começa o relógio do PCP', () => assert.equal(R.naoPassaPeloPcp(op({ veiculo_id: 'v1' })), false));
t('a OP só de serviço de terceiro também não passa pelo PCP', () => assert.equal(R.naoPassaPeloPcp({ fluxo_entrega: 'somente_servico_terceiro' }), true));
t('adaptação comum passa pelo PCP', () => assert.equal(R.naoPassaPeloPcp({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz' }), false));

// ── a etapa depois que o Telecom fecha a separação ──
t('na adaptação a OP vai à liberação do Comercial', () => assert.equal(R.statusDepoisDoKit(emAdaptacao()), 'Aguardando Liberacao Comercial'));
t('na adaptação com faturamento antecipado e sem nota vai direto à fila do Fiscal', () => assert.equal(R.statusDepoisDoKit(emAdaptacao({ fat_antecipado_em: '2026-12-01T10:00:00Z' })), 'Aguarda Emissao NF'));
t('na adaptação com faturamento antecipado e nota registrada vai à entrega', () => assert.equal(R.statusDepoisDoKit(emAdaptacao({ fat_antecipado_em: '2026-12-01T10:00:00Z', data_emissao_nf: '2026-12-01' })), 'Faturado e Disponivel para Entrega'));
t('Rádio com veículo segue ao PCP depois do kit, como sempre', () => assert.equal(R.statusDepoisDoKit(emAdaptacao({ veiculo_id: 'v1' })), 'Kit OK - Aguardando PCP'));
t('em envio de material o kit também segue como sempre (o Telecom embala e abre o frete)', () => assert.equal(R.statusDepoisDoKit(op()), 'Kit OK - Aguardando PCP'));
t('a OP sem nada segue ao PCP depois do kit', () => { assert.equal(R.statusDepoisDoKit({}), 'Kit OK - Aguardando PCP'); assert.equal(R.statusDepoisDoKit(null), 'Kit OK - Aguardando PCP'); });
t('a etapa "Kit OK - Aguardando PCP" é a constante da regra', () => assert.equal(R.STATUS_KIT_AGUARDANDO_PCP, 'Kit OK - Aguardando PCP'));

// ── o que o histórico da OP diz ──
t('em envio o histórico diz que foi direto ao Telecom', () => assert.equal(R.eventoDaOpDireta(op()), R.EVENTO_DIRETO_AO_TELECOM));
t('na adaptação o histórico diz também para onde ela vai depois do Telecom', () => {
  const e = R.eventoDaOpDireta(emAdaptacao());
  assert.equal(e, R.EVENTO_DIRETO_AO_TELECOM_ADAPTACAO);
  assert.notEqual(e, R.EVENTO_DIRETO_AO_TELECOM);
  assert.ok(/Comercial/.test(e) && /Adaptação/.test(e) && /frete/.test(e), e);
});
t('a OP que não vai direto não ganha linha de histórico', () => { assert.equal(R.eventoDaOpDireta(op({ veiculo_id: 'v1' })), ''); assert.equal(R.eventoDaOpDireta({}), ''); assert.equal(R.eventoDaOpDireta(null), ''); });

// ── a fila do Telecom lê a OP que sai daqui (SeparacaoEnvio.ts) ──
t('a OP direta em envio aparece na fila do Telecom e não na do Almoxarifado', () => {
  const nova = { ...op(), status_geral: R.statusInicialDaOpNova(op()), itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 2 }] };
  assert.ok(S.STATUS_DE_SEPARACAO.includes(nova.status_geral), 'a etapa precisa ser uma das que o Telecom lê');
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_ALMOXARIFADO), false);
  assert.equal(S.separaNoTelecom(nova), true);
});
t('a OP direta em adaptação também aparece na fila do Telecom e não na do Almoxarifado', () => {
  const nova = { ...emAdaptacao(), status_geral: R.statusInicialDaOpNova(emAdaptacao()), itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 1 }] };
  assert.ok(S.STATUS_DE_SEPARACAO.includes(nova.status_geral), 'a etapa precisa ser uma das que o Telecom lê');
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_ALMOXARIFADO), false);
  assert.equal(S.separaNoTelecom(nova), true);
  assert.deepEqual(S.setoresDaSeparacao(nova), ['Telecom']);
});
t('na adaptação a marca de quem separa a linha não leva a OP para o Almoxarifado (a OP inteira é do Telecom)', () => {
  const nova = { ...emAdaptacao(), status_geral: 'Aguardando Almox', itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 1, setor: 'Almoxarifado' }, { nome: 'Antena', quantidade: 1 }] };
  assert.deepEqual(S.setoresDaSeparacao(nova), ['Telecom']);
  assert.equal(S.ehVendaComposta(nova), false);
  assert.equal(S.estaNaFilaDe(nova, S.SETOR_ALMOXARIFADO), false);
});
t('o setor padrão da venda em adaptação sem veículo é o Telecom', () => assert.equal(S.setorPadraoDaVenda(emAdaptacao()), 'Telecom'));
t('sem linhas vendidas a OP direta ainda é do Telecom', () => {
  assert.equal(S.separaNoTelecom({ ...op(), status_geral: 'Aguardando Almox', itens_vendidos: [] }), true);
  assert.equal(S.separaNoTelecom({ ...emAdaptacao(), status_geral: 'Aguardando Almox', itens_vendidos: [] }), true);
});
// 03/12/2026 (pedido do usuário): o Rádio com veículo em adaptação passou a ser separado e instalado pelo Telecom (antes: Almoxarifado e Adaptação). Veja teste_telecom_instalacao_regras.mjs.
t('Rádio com veículo em adaptação é do Telecom (desde 03/12/2026), passa pelo PCP e depois do kit volta ao PCP para liberar a instalação', () => {
  const o = { ...emAdaptacao({ veiculo_id: 'v1' }), status_geral: 'Aguardando Almox', itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 1 }] };
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(o, S.SETOR_ALMOXARIFADO), false);
  assert.equal(R.vaiDiretoAoTelecom(o), false);
  assert.equal(R.statusDepoisDoKit(o), 'Kit OK - Aguardando PCP');
});
t('outro tipo de projeto em adaptação, sem veículo, continua no Almoxarifado', () => {
  const o = { tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: null, status_geral: 'Aguardando Almox', itens_vendidos: [] };
  assert.equal(S.estaNaFilaDe(o, S.SETOR_ALMOXARIFADO), true);
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), false);
});
t('Rádio com envio para adaptação de terceiro, sem veículo, também é separado pelo Telecom (todo projeto de Rádio, desde 03/12/2026), sem pular o PCP', () => {
  const o = op({ fluxo_entrega: 'envio_adaptacao_terceiro', status_geral: 'Aguardando Almox', itens_vendidos: [] });
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(o, S.SETOR_ALMOXARIFADO), false);
  assert.equal(R.vaiDiretoAoTelecom(o), false);
});
t('a OP de Rádio em adaptação que JÁ passou pelo PCP (relógio do PCP preenchido) segue o caminho de sempre, pelo PCP e pela produção (agora a instalação do Telecom, desde 03/12/2026)', () => {
  const passou = { ...emAdaptacao({ data_chegada_pcp: '2026-12-01T10:00:00Z' }), status_geral: 'Aguardando Almox', itens_vendidos: [] };
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(passou), false);
  assert.equal(S.estaNaFilaDe(passou, S.SETOR_TELECOM), true);
  assert.equal(S.instalaNoTelecom(passou), true);
  assert.equal(R.rotaDoRadioSemVeiculo(passou), null);
  assert.equal(R.vaiDiretoAoTelecom(passou), false);
  assert.equal(R.terminaNoComercialSemFrete(passou), false);
  assert.equal(R.statusDepoisDoKit(passou), 'Kit OK - Aguardando PCP');
});
t('a OP direta guarda o relógio do PCP vazio (null) e é do Telecom; o relógio vazio sem a coluna lida também', () => {
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao({ data_chegada_pcp: null })), true);
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao()), true);
});
t('a OP em envio de material do Rádio sem veículo segue sendo do Telecom mesmo tendo passado pelo PCP (regra de antes de 01/12/2026)', () => {
  const o = { ...op({ data_chegada_pcp: '2026-11-20T10:00:00Z' }), status_geral: 'Aguardando Almox', itens_vendidos: [] };
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), true);
});
t('Rádio sem veículo em adaptação é reconhecido só pelas duas adaptações', () => {
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao()), true);
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao({ fluxo_entrega: 'adaptacao_externa' })), true);
  for (const f of ['envio_material', 'envio_adaptacao_terceiro', 'fabricacao_serralheria_envio', 'somente_servico_terceiro', '', null]) assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao({ fluxo_entrega: f })), false, String(f));
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao({ veiculo_id: 'v1' })), false);
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(emAdaptacao({ tipo_projeto: 'Reboque' })), false);
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(null), false);
});

// ── as telas e a cópia usam a regra de um lugar só ──
t('a Nova OP usa a regra (etapa, relógio do PCP, veículo opcional, rota e histórico) e o fluxo volta a ser escolhido', () => {
  const f = fonte('NovaOpOsModal.tsx');
  for (const trecho of ['statusInicialDaOpNova(', 'naoPassaPeloPcp(', 'rotaDoRadioSemVeiculo(', 'eventoDaOpDireta(', 'modoDoVeiculoDoTipo(', 'formTemVeiculo(', 'data-teste="radio-sem-veiculo"'])
    assert.ok(f.includes(trecho), `NovaOpOsModal.tsx perdeu ${trecho}`);
  assert.ok(!/status_geral:\s*statusInicialDaOp\(/.test(f), 'a Nova OP voltou a ler a etapa inicial sem olhar o Rádio sem veículo');
  assert.ok(!f.includes('FLUXO_DO_RADIO_SEM_VEICULO'), 'a Nova OP voltou a forçar o fluxo "envio de material" no Rádio sem veículo (o fluxo é escolhido)');
});
t('a Nova OP grava o histórico da OP direta também no lote e no fluxo misto', () => {
  const f = fonte('NovaOpOsModal.tsx');
  assert.ok(f.includes('const registrarEventoDireto = async ('), 'a função que grava o histórico da OP direta sumiu');
  assert.equal(f.split('await registrarEventoDireto(').length - 1, 2, 'a função precisa ser usada na OP única e em cada unidade do lote');
  assert.ok(f.includes('await registrarEventoDireto(data, opParaOStatus(veiculos[i]))'), 'o histórico de cada unidade tem de usar a mesma OP que decidiu a etapa dela');
});
t('a Nova OP: lote com veículo em alguma unidade segue pelo PCP, e o prazo do Rádio sem carro em adaptação é uma DATA', () => {
  const f = fonte('NovaOpOsModal.tsx');
  assert.ok(f.includes("formTemVeiculo(form) ? ((veiculo?.veiculo_id || form.veiculo_id) || 'outra-unidade-do-lote') : null"), 'a decisão da etapa não olha o lote inteiro');
  assert.ok(f.includes("const semCarroNaAdaptacao = rotaDoRadio === 'adaptacao';"), 'o prazo do Rádio sem veículo em adaptação deixou de ser por data');
  assert.ok(/temUnidadeDeAdaptacao = [^\n]*!semCarroNaAdaptacao/.test(f) && /temUnidadeDeEnvio = [^\n]*semCarroNaAdaptacao/.test(f), 'a regra do prazo não usa semCarroNaAdaptacao nas duas pontas');
});
t('a cópia da OP usa a mesma regra', () => {
  const f = fonte('CopiarOpOs.ts');
  assert.ok(f.includes('statusInicialDaOpNova(origem)') && f.includes('naoPassaPeloPcp(origem)') && f.includes('statusInicialDaOpNova(lida)'), 'CopiarOpOs.ts não usa a regra nos três pontos');
});
t('a conferência "o que falta para seguir ao PCP" não exige veículo no Rádio', () => assert.ok(fonte('OpObrigatorios.ts').includes('!ehTipoRadio(o?.tipo_projeto)')));
t('a troca de fluxo da unidade não exige veículo no Rádio', () => assert.ok(fonte('TrocarFluxoModal.tsx').includes('ehTipoRadio(o.tipo_projeto)')));
t('a tela do Telecom e do Almoxarifado sabe que a OP direta não tem BOM', () => assert.ok(fonte('AlmoxarifadoTab.tsx').includes('vaiDiretoAoTelecom(o)')));
t('o Telecom fecha a separação pela etapa da regra (Comercial na adaptação, PCP no resto), no kit unitário e no em lote', () => {
  const f = fonte('AlmoxarifadoTab.tsx');
  // 14/12/2026 (Almoxarifado 5.6): a OP que já saiu da fila fecha o kit sem mudar de etapa, então a etapa da regra passa por etapaAoFecharOKit; a regra (statusDepoisDoKit) segue sendo a base
  assert.ok(f.includes("setAlmox(modalSeriais!, 'Kit OK', etapaAoFecharOKit(modalSeriais!, statusDepoisDoKit(modalSeriais))"), 'o kit unitário não usa statusDepoisDoKit');
  assert.ok(f.includes("setAlmox(irmaos[i], 'Kit OK', statusDepoisDoKit(irmaos[i])"), 'o kit em lote não usa statusDepoisDoKit');
  assert.ok(!/setAlmox\([^)]*'Kit OK - Aguardando PCP'/.test(f), 'o Almoxarifado voltou a mandar toda OP ao PCP depois do kit');
});
t('o Telecom não confere nem baixa estoque ao fechar o kit', () => {
  const f = fonte('AlmoxarifadoTab.tsx');
  for (const trecho of ['doTelecom ? [] : await faltaDeEstoqueNoKit(', 'doTelecom ? [] : await reservaDeOutrasNoKit(', 'doTelecom ? null : await baixarKitDaOp('])
    assert.ok(f.includes(trecho), `AlmoxarifadoTab.tsx perdeu ${trecho}`);
});
t('a fila do Telecom mostra o botão e o aviso da rota até o Comercial', () => {
  const f = fonte('AlmoxarifadoTab.tsx');
  for (const trecho of ['Separar e liberar', 'Confirmar e liberar ao Comercial', 'data-teste="telecom-segue-ao-comercial"']) assert.ok(f.includes(trecho), `AlmoxarifadoTab.tsx perdeu ${trecho}`);
});
t('as telas que contam ou rotulam a OP da fila leem o veículo e o relógio do PCP (sem eles a OP do Almoxarifado seria contada ou chamada de Telecom)', () => {
  assert.ok(/const COLUNAS = '[^']*veiculo_id[^']*data_chegada_pcp[^']*'/.test(fonte('TelecomTab.tsx')), 'a leitura da tela do Telecom não lê veiculo_id e data_chegada_pcp');
  const crm = fonte('CrmTab.tsx');
  assert.ok(crm.includes("crm_oportunidade_id,frete_responsavel,veiculo_id,data_chegada_pcp,' + COLUNAS_MARCOS_OP"), 'a lista de OPs dos cards do CRM não lê veiculo_id e data_chegada_pcp');
  assert.ok(crm.includes("fat_antecipado_motivo,data_emissao_nf,data_chegada_pcp,' + COLUNAS_MARCOS_OP"), 'a lista de OPs em aberto do CRM não lê data_chegada_pcp');
});
t('a coluna do veículo não alerta "sem modelo, chassi e placa" no Rádio sem veículo em adaptação', () => assert.ok(fonte('AcnTabShared.tsx').includes('ehRadioSemVeiculoEmAdaptacao(o)')));

console.log(`teste_radio_sem_veiculo_regras: ${ok} conferências passaram${process.exitCode ? ' (HÁ FALHAS)' : ''}.`);
