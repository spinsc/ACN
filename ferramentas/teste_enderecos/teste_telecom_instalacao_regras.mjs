// Prova as regras puras do Telecom que separa e INSTALA (pedido do usuário em 03/12/2026): todo projeto de Rádio é separado pelo Telecom e o Rádio em adaptação (matriz ou externa) também
// é instalado por ele, na aba Instalação (a mesma tela de produção, filtrada). Confere: de quem é a linha vendida, quem separa, quem instala, a etapa do Telecom de cada status, o nome do
// setor na barra de etapas da OP e que as telas leem a regra de um lugar só. Sem abrir o sistema nem o banco.
// Rodar: node teste_telecom_instalacao_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` ensina a achar os vizinhos sem a extensão)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_*: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_telecom_instalacao.mjs` prova que este teste pega cada defeito
const S = await import(pathToFileURL(process.env.MODULO_SEPARACAO || (RAIZ + '/SeparacaoEnvio.ts')).href);
const C = await import(pathToFileURL(process.env.MODULO_CAMPO_TELECOM || (RAIZ + '/TelecomCampo.ts')).href);
const E = await import(pathToFileURL(process.env.MODULO_ETAPAS_TELECOM || (RAIZ + '/TelecomEtapas.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const fonte = (arq) => fs.readFileSync(`${RAIZ}/${arq}`, 'utf8');

const radio = (extra = {}) => ({ tipo_projeto: 'Radio', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1', data_chegada_pcp: '2026-12-01T10:00:00Z', itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 1 }], ...extra });
const viatura = (extra = {}) => ({ tipo_projeto: 'Transformacao Veicular Ostensiva', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1', data_chegada_pcp: '2026-12-01T10:00:00Z', itens_vendidos: [{ nome: 'Barra', quantidade: 1 }], ...extra });

// ── quem separa ──
t('projeto de Rádio: o setor da linha sem marca é o Telecom, em qualquer fluxo e com ou sem veículo', () => {
  for (const f of ['adaptacao_matriz', 'adaptacao_externa', 'envio_material', 'envio_adaptacao_terceiro']) for (const v of ['v1', null]) {
    assert.equal(S.setorPadraoDaVenda(radio({ fluxo_entrega: f, veiculo_id: v })), S.SETOR_TELECOM, `${f} ${v}`);
  }
});
t('outro tipo de projeto: o setor da linha sem marca é o Almoxarifado', () => {
  assert.equal(S.setorPadraoDaVenda(viatura()), S.SETOR_ALMOXARIFADO);
  assert.equal(S.setorPadraoDaVenda({ tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material' }), S.SETOR_ALMOXARIFADO);
});
t('Rádio com veículo em adaptação: só o Telecom separa e não é venda composta', () => {
  const o = radio();
  assert.deepEqual(S.setoresDaSeparacao(o), [S.SETOR_TELECOM]);
  assert.equal(S.ehVendaComposta(o), false);
  assert.equal(S.setorDaSeparacao(o), S.SETOR_TELECOM);
  assert.equal(S.separaNoTelecom(o), true);
});
t('viatura em adaptação: só o Almoxarifado separa (nada mudou)', () => {
  assert.deepEqual(S.setoresDaSeparacao(viatura()), [S.SETOR_ALMOXARIFADO]);
  assert.equal(S.separaNoTelecom(viatura()), false);
});
t('o Rádio em envio de material continua do Telecom, e a Venda para Envio continua do Almoxarifado quando as linhas não são marcadas', () => {
  assert.deepEqual(S.setoresDaSeparacao(radio({ fluxo_entrega: 'envio_material' })), [S.SETOR_TELECOM]);
  assert.deepEqual(S.setoresDaSeparacao({ tipo_projeto: 'Venda para Envio', itens_vendidos: [{ nome: 'x' }] }), [S.SETOR_ALMOXARIFADO]);
});
t('o Rádio com veículo, em adaptação, entra na fila do Telecom e sai da do Almoxarifado', () => {
  const o = { ...radio(), status_geral: 'Aguardando Almox' };
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaFilaDe(o, S.SETOR_ALMOXARIFADO), false);
});

// ── quem instala ──
t('o Rádio em adaptação na matriz ou externa, com veículo, é instalado pelo Telecom', () => {
  assert.equal(S.instalaNoTelecom(radio()), true);
  assert.equal(S.instalaNoTelecom(radio({ fluxo_entrega: 'adaptacao_externa' })), true);
});
t('o Rádio sem veículo que JÁ passou pelo PCP também é instalado pelo Telecom', () => assert.equal(S.instalaNoTelecom(radio({ veiculo_id: null })), true));
t('o Rádio sem veículo que nasceu direto no Telecom (relógio do PCP vazio) NÃO instala: termina no Comercial depois da separação', () => {
  assert.equal(S.instalaNoTelecom(radio({ veiculo_id: null, data_chegada_pcp: null })), false);
  assert.equal(S.ehRadioSemVeiculoEmAdaptacao(radio({ veiculo_id: null, data_chegada_pcp: null })), true);
});
t('Rádio em envio de material, envio para terceiro ou sem fluxo não é instalado pelo Telecom', () => {
  for (const f of ['envio_material', 'envio_adaptacao_terceiro', 'fabricacao_serralheria_envio', '', null, undefined, 'somente_servico_terceiro']) assert.equal(S.instalaNoTelecom(radio({ fluxo_entrega: f })), false, String(f));
});
t('outro tipo de projeto nunca é instalado pelo Telecom', () => {
  for (const tp of ['Transformacao Veicular Ostensiva', 'Venda para Envio', 'Reboque', '', null, undefined, 'radio']) assert.equal(S.instalaNoTelecom(radio({ tipo_projeto: tp })), false, String(tp));
});
t('OP nula ou vazia não é instalada pelo Telecom', () => { assert.equal(S.instalaNoTelecom(null), false); assert.equal(S.instalaNoTelecom(undefined), false); assert.equal(S.instalaNoTelecom({}), false); });
t('quem instala é a Adaptação para o resto: viatura em adaptação não é do Telecom', () => assert.equal(S.instalaNoTelecom(viatura()), false));

// ── a etapa do Telecom ──
const em = (status, base = radio()) => ({ ...base, status_geral: status });
t('cada status do caminho do Rádio em adaptação tem a sua etapa no Telecom', () => {
  assert.equal(E.etapaDoTelecom(em('Em Espera PCP')), 'com_pcp');
  assert.equal(E.etapaDoTelecom(em('Devolvida PCP')), 'com_pcp');
  assert.equal(E.etapaDoTelecom(em('Aguardando Almox')), 'separar');
  assert.equal(E.etapaDoTelecom(em('Kit OK - Aguardando PCP')), 'kit_pronto');
  assert.equal(E.etapaDoTelecom(em('Aguardando Inicio Producao')), 'instalar');
  assert.equal(E.etapaDoTelecom(em('Em Producao')), 'instalando');
  assert.equal(E.etapaDoTelecom(em('Retrabalho')), 'retrabalho');
  assert.equal(E.etapaDoTelecom(em('Em Retrabalho')), 'retrabalho');
  assert.equal(E.etapaDoTelecom(em('Aguardando CQ')), 'cq');
});
t('a embalagem do Rádio em envio é a etapa "embalar"', () => assert.equal(E.etapaDoTelecom(em('Aguardando Embalagem', radio({ fluxo_entrega: 'envio_material' }))), 'embalar'));
t('etapas que o Telecom não acompanha (frete, Comercial, Fiscal, faturado…) e status desconhecido dão nulo', () => {
  for (const s of ['Aguardando Cotacao Frete', 'Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado', 'Cancelado', '', 'qualquer coisa']) assert.equal(E.etapaDoTelecom(em(s)), null, s);
});
t('OP que não é do Telecom nunca tem etapa nele (viatura, Venda para Envio sem marca)', () => {
  for (const s of E.STATUS_DO_TELECOM) assert.equal(E.etapaDoTelecom(em(s, viatura())), null, s);
  assert.equal(E.etapaDoTelecom({ tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', itens_vendidos: [{ nome: 'x' }] }), null);
});
t('Rádio em envio não tem a etapa "instalar": a produção só vale para quem instala', () => {
  for (const s of ['Aguardando Inicio Producao', 'Em Producao', 'Aguardando CQ']) assert.equal(E.etapaDoTelecom(em(s, radio({ fluxo_entrega: 'envio_material' }))), null, s);
});
t('o Rádio sem veículo que nasceu direto não tem etapa de instalação nem de CQ no Telecom', () => {
  const direto = radio({ veiculo_id: null, data_chegada_pcp: null });
  for (const s of ['Aguardando Inicio Producao', 'Em Producao', 'Aguardando CQ']) assert.equal(E.etapaDoTelecom(em(s, direto)), null, s);
  assert.equal(E.etapaDoTelecom(em('Aguardando Almox', direto)), 'separar');
});
t('a linha vendida marcada Telecom numa venda de envio põe a OP na etapa do Telecom', () => {
  const o = { tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', itens_vendidos: [{ nome: 'Rádio', setor: 'Telecom' }, { nome: 'Cabo', setor: 'Almoxarifado' }] };
  assert.equal(E.etapaDoTelecom(o), 'separar');
});
t('as etapas cobrem todos os status da leitura e cada uma tem rótulo, ajuda e família', () => {
  assert.equal(new Set(E.ETAPAS_DO_TELECOM.map(e => e.id)).size, E.ETAPAS_DO_TELECOM.length);
  for (const e of E.ETAPAS_DO_TELECOM) { assert.ok(e.rotulo && e.ajuda && e.familia, e.id); assert.ok(typeof E.abaDaEtapa(e.id) === 'string'); }
  const vistos = new Set(E.STATUS_DO_TELECOM.map(s => E.etapaDoTelecom(em(s, s === 'Aguardando Embalagem' ? radio({ fluxo_entrega: 'envio_material' }) : radio()))));
  // 'aguardando_outro' só existe na OP mista (a parte do Telecom concluída): a cobertura dela está no teste da OP mista, mais abaixo
  for (const e of E.ETAPAS_DO_TELECOM.filter(x => x.id !== 'aguardando_outro')) assert.ok(vistos.has(e.id), `nenhum status leva à etapa ${e.id}`);
});
t('agruparPorEtapa conta cada OP uma vez, lista na ordem e traz zero nas etapas vazias', () => {
  const ops = [em('Aguardando Almox'), em('Aguardando Inicio Producao'), em('Aguardando Inicio Producao'), em('Faturado'), em('Em Producao', viatura())];
  const g = E.agruparPorEtapa(ops);
  assert.equal(g.total, 3);
  assert.equal(g.contagem.separar, 1); assert.equal(g.contagem.instalar, 2); assert.equal(g.contagem.cq, 0);
  assert.equal(g.porEtapa.instalar.length, 2);
  assert.deepEqual(E.agruparPorEtapa([]).total, 0);
});
t('a aba de cada etapa: separar e embalar na Separação; instalar, instalando e retrabalho na Instalação; o resto só se acompanha', () => {
  assert.equal(E.abaDaEtapa('separar'), 'separacao'); assert.equal(E.abaDaEtapa('embalar'), 'separacao');
  for (const x of ['instalar', 'instalando', 'retrabalho']) assert.equal(E.abaDaEtapa(x), 'instalacao');
  for (const x of ['com_pcp', 'kit_pronto', 'cq']) assert.equal(E.abaDaEtapa(x), '');
});

// ── a OP mista: adaptação e rádio na mesma venda, uma OP e duas partes ──
const mistaViatura = (extra = {}) => viatura({ itens_vendidos: [{ nome: 'Barra', quantidade: 1 }, { nome: 'Rádio ZZ', quantidade: 1, setor: 'Telecom' }], ...extra });
const mistaRadio = (extra = {}) => radio({ itens_vendidos: [{ nome: 'Rádio ZZ', quantidade: 1 }, { nome: 'Cabo de adaptação', quantidade: 1, setor: 'Almoxarifado' }], ...extra });
t('viatura em adaptação com uma linha marcada Telecom é mista: o Almoxarifado e o Telecom separam, a Adaptação e o Telecom instalam', () => {
  for (const o of [mistaViatura(), mistaViatura({ fluxo_entrega: 'adaptacao_externa' })]) {
    assert.deepEqual(S.setoresDaSeparacao(o), [S.SETOR_ALMOXARIFADO, S.SETOR_TELECOM]);
    assert.equal(S.ehVendaComposta(o), true);
    assert.deepEqual(S.setoresDaInstalacao(o), [S.SETOR_ADAPTACAO, S.SETOR_TELECOM]);
    assert.equal(S.ehInstalacaoDividida(o), true);
    assert.equal(S.instalaNoTelecom(o), true);
  }
});
t('Rádio com uma linha marcada Almoxarifado também é mista', () => {
  const o = mistaRadio();
  assert.deepEqual(S.setoresDaSeparacao(o), [S.SETOR_ALMOXARIFADO, S.SETOR_TELECOM]);
  assert.deepEqual(S.setoresDaInstalacao(o), [S.SETOR_ADAPTACAO, S.SETOR_TELECOM]);
});
t('a marca da linha só divide a OP em adaptação e em envio de material: nos outros fluxos a OP é inteira de um setor', () => {
  const o = mistaViatura({ fluxo_entrega: 'fabricacao_serralheria_envio' });
  assert.deepEqual(S.setoresDaSeparacao(o), [S.SETOR_ALMOXARIFADO]);
  assert.deepEqual(S.setoresDaInstalacao(o), [S.SETOR_ADAPTACAO]);
  assert.deepEqual(S.setoresDaInstalacao(mistaViatura({ fluxo_entrega: '' })), [S.SETOR_ADAPTACAO]);
});
t('a marca vale também sem a coluna de partes: a OP mista só diz que a OP existe, não grava nada a mais', () => {
  const o = mistaViatura();
  assert.equal(S.estaNaFilaDe({ ...o, status_geral: 'Aguardando Almox' }, S.SETOR_ALMOXARIFADO), true);
  assert.equal(S.estaNaFilaDe({ ...o, status_geral: 'Aguardando Almox' }, S.SETOR_TELECOM), true);
});
t('no kit da OP mista em adaptação a parte concluída é a de partes_adaptacao.kit (e NÃO a de envio_partes, que é a embalagem)', () => {
  const kitTelecom = { kit: { Telecom: { concluida_em: '2026-12-03T10:00:00Z' } } };
  const o = { ...mistaViatura(), status_geral: 'Aguardando Almox', partes_adaptacao: kitTelecom };
  assert.equal(S.parteConcluida(o, S.SETOR_TELECOM), true);
  assert.equal(S.parteConcluida(o, S.SETOR_ALMOXARIFADO), false);
  assert.equal(S.estaNaFilaDe(o, S.SETOR_TELECOM), false);        // sai da fila de quem já concluiu
  assert.equal(S.estaNaFilaDe(o, S.SETOR_ALMOXARIFADO), true);    // e segue na do outro
  assert.equal(S.aguardaOutroSetor(o, S.SETOR_TELECOM), true);
  assert.equal(S.aguardaOutroSetor(o, S.SETOR_ALMOXARIFADO), false);
  const embaladaNaoConta = { ...mistaViatura(), status_geral: 'Aguardando Almox', envio_partes: { Telecom: { concluida_em: '2026-12-03T10:00:00Z' } } };
  assert.equal(S.parteConcluida(embaladaNaoConta, S.SETOR_TELECOM), false);
});
t('no envio de material a parte concluída continua sendo a de envio_partes (a embalagem), não a de partes_adaptacao', () => {
  const envio = { tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', itens_vendidos: [{ nome: 'a' }, { nome: 'Rádio', setor: 'Telecom' }] };
  assert.equal(S.parteConcluida({ ...envio, envio_partes: { Telecom: { concluida_em: 'x' } } }, S.SETOR_TELECOM), true);
  assert.equal(S.parteConcluida({ ...envio, partes_adaptacao: { kit: { Telecom: { concluida_em: 'x' } } } }, S.SETOR_TELECOM), false);
});
t('quando as duas partes do kit estão concluídas e a OP ainda está na separação, ela volta para os dois (nunca fica sem dono)', () => {
  const o = { ...mistaViatura(), status_geral: 'Aguardando Almox', partes_adaptacao: { kit: { Almoxarifado: { concluida_em: 'a' }, Telecom: { concluida_em: 'b' } } } };
  assert.deepEqual(S.setoresPendentes(o), [S.SETOR_ALMOXARIFADO, S.SETOR_TELECOM]);
});
t('na instalação da OP mista, o setor que concluiu a parte sai da fila de instalação e o outro continua', () => {
  const o = { ...mistaViatura(), status_geral: 'Em Producao', partes_adaptacao: { instalacao: { Telecom: { concluida_em: '2026-12-03T10:00:00Z' } } } };
  assert.equal(S.instalacaoConcluida(o, S.SETOR_TELECOM), true);
  assert.equal(S.instalacaoConcluida(o, S.SETOR_ADAPTACAO), false);
  assert.equal(S.estaNaInstalacaoDe(o, S.SETOR_TELECOM), false);
  assert.equal(S.estaNaInstalacaoDe(o, S.SETOR_ADAPTACAO), true);
  assert.equal(S.aguardaOutraInstalacao(o, S.SETOR_TELECOM), true);
  assert.equal(S.aguardaOutraInstalacao(o, S.SETOR_ADAPTACAO), false);
  assert.equal(S.outraInstalacao(S.SETOR_TELECOM), S.SETOR_ADAPTACAO);
  assert.equal(S.outraInstalacao(S.SETOR_ADAPTACAO), S.SETOR_TELECOM);
});
t('OP mista sem nenhuma parte concluída está na fila dos dois setores de instalação', () => {
  const o = { ...mistaViatura(), status_geral: 'Aguardando Inicio Producao' };
  assert.equal(S.estaNaInstalacaoDe(o, S.SETOR_TELECOM), true);
  assert.equal(S.estaNaInstalacaoDe(o, S.SETOR_ADAPTACAO), true);
});
t('a parte concluída só vale na OP mista (OP que deixou de ser mista não fica presa pela marca antiga)', () => {
  const o = { ...viatura(), partes_adaptacao: { instalacao: { Adaptação: { concluida_em: 'x' } }, kit: { Almoxarifado: { concluida_em: 'x' } } } };
  assert.equal(S.instalacaoConcluida(o, S.SETOR_ADAPTACAO), false);
  assert.equal(S.estaNaInstalacaoDe(o, S.SETOR_ADAPTACAO), true);
  assert.equal(S.parteConcluida(o, S.SETOR_ALMOXARIFADO), false);
});
t('partes_adaptacao ilegível (texto, lista, nulo) vale como nenhuma parte concluída', () => {
  for (const ruim of ['x', [], null, 5, { kit: 'x', instalacao: [] }]) {
    const p = S.partesDaAdaptacao({ partes_adaptacao: ruim });
    assert.deepEqual(p, { kit: {}, instalacao: {} }, JSON.stringify(ruim));
  }
  assert.deepEqual(S.partesDaAdaptacao(null), { kit: {}, instalacao: {} });
});
t('a Adaptação instala tudo o que não é do Telecom: viatura sem rádio, serralheria, OP sem fluxo e o Rádio sem veículo que nasceu direto', () => {
  for (const o of [viatura(), viatura({ fluxo_entrega: '' }), viatura({ fluxo_entrega: 'fabricacao_serralheria_envio' }), radio({ veiculo_id: null, data_chegada_pcp: null })]) assert.deepEqual(S.setoresDaInstalacao(o), [S.SETOR_ADAPTACAO]);
  assert.deepEqual(S.setoresDaInstalacao(null), [S.SETOR_ADAPTACAO]);
});
t('na Visão geral, a OP mista com a parte do Telecom concluída é "parte pronta, espera o outro setor" (kit e instalação)', () => {
  const kit = { ...mistaViatura(), status_geral: 'Aguardando Almox', partes_adaptacao: { kit: { Telecom: { concluida_em: 'x' } } } };
  assert.equal(E.etapaDoTelecom(kit), 'aguardando_outro');
  const inst = { ...mistaViatura(), status_geral: 'Em Producao', partes_adaptacao: { instalacao: { Telecom: { concluida_em: 'x' } } } };
  assert.equal(E.etapaDoTelecom(inst), 'aguardando_outro');
  const inst2 = { ...mistaViatura(), status_geral: 'Aguardando Inicio Producao' };
  assert.equal(E.etapaDoTelecom(inst2), 'instalar');
  assert.equal(E.etapaDoTelecom({ ...mistaViatura(), status_geral: 'Aguardando Almox' }), 'separar');
});
t('a parte do Almoxarifado concluída não tira a OP mista da fila de separação do Telecom', () => {
  const o = { ...mistaViatura(), status_geral: 'Aguardando Almox', partes_adaptacao: { kit: { Almoxarifado: { concluida_em: 'x' } } } };
  assert.equal(E.etapaDoTelecom(o), 'separar');
});

// ── a barra de etapas da OP diz o setor certo ──
// EtapasOp.ts importa o cliente do banco, que o Node puro não carrega: aqui se confere o texto do código (a regra que ele chama, `instalaNoTelecom`, está provada acima)
t('na barra de etapas (EtapasOp.ts), produção e retrabalho do Rádio em adaptação são do Telecom e o resto segue da Produção', () => {
  const f = fonte('EtapasOp.ts');
  assert.ok(f.includes("const ETAPAS_DE_INSTALACAO = ['Aguardando Inicio Producao', 'Em Producao', 'Em Retrabalho', 'Retrabalho']"), 'as etapas de produção que o Telecom instala mudaram');
  assert.ok(f.includes('op && achou && ETAPAS_DE_INSTALACAO.includes(status) && instalaNoTelecom(op)'), 'a barra de etapas não confere instalaNoTelecom(op) antes de chamar a produção de Telecom');
  assert.ok(f.includes("replace('Produção', 'Instalação — Telecom')") && f.includes('setor: SETOR_TELECOM'), 'o rótulo e o setor do Telecom mudaram');
});

// ── as telas leem a regra de um lugar só ──
t('a tela de produção tem o `setor`: a Instalação do Telecom só vê quem instala e a Adaptação não vê o Rádio', () => {
  const f = fonte('ProducaoTab.tsx');
  assert.ok(f.includes("setor = ''"), 'ProducaoTab perdeu a prop setor');
  assert.ok(f.includes('estaNaInstalacaoDe(o, setorDaTela)') && f.includes('setoresDaInstalacao(o).includes(setorDaTela)'), 'a fila da produção não divide pelas regras de instalação');
  assert.ok(f.includes("tela: doTelecom ? '' : 'producao'"), 'dentro do Telecom a aba da produção não pode escrever no endereço');
  assert.ok(/!doTelecom && <Chips rotulo="Fila"/.test(f), 'as filas Adaptação/Fabricação/Envio não devem aparecer na Instalação do Telecom');
});
t('a produção conclui a parte do setor na OP mista (função do banco) e só a última leva a OP ao CQ; devolver ao PCP apaga as partes', () => {
  const f = fonte('ProducaoTab.tsx');
  assert.ok(f.includes("rpc('oples_gravar_parte_adaptacao'") && f.includes("p_fase: 'instalacao'"), 'a produção não grava a parte pela função do banco');
  assert.ok(f.includes('ehInstalacaoDividida(opl) && opl.status_geral ===') , 'a conclusão por parte não confere se a OP é mista');
  assert.ok(f.includes('...(opl.partes_adaptacao ? { partes_adaptacao: null } : {})'), 'devolver ao PCP não apaga as partes');
  assert.ok(fonte('DevolverOp.tsx').includes('upd.partes_adaptacao = null'), 'devolver a OP não apaga as partes');
});
t('o Almoxarifado e o Telecom fecham o kit por parte na OP mista (função do banco); o lote não fecha OP mista', () => {
  const f = fonte('AlmoxarifadoTab.tsx');
  assert.ok(f.includes("rpc('oples_gravar_parte_adaptacao'") && f.includes("p_fase: 'kit'"), 'o kit não grava a parte pela função do banco');
  assert.ok(f.includes('if (kitDividido) { await concluirParteDoKit('), 'o kit da OP mista não passa pela conclusão por parte');
  assert.ok(f.includes('grupo.irmaos.some((o: Opl) => ehKitDividido(o))'), 'o lote de OP mista não é barrado');
});
t('o SQL da OP mista só mexe na coluna nova e na função nova, e a função não vai para a chave pública', () => {
  const sql = fs.readFileSync(fileURLToPath(new URL('../../supabase/sql/telecom_op_mista_partes.sql', import.meta.url)), 'utf8');
  assert.ok(sql.includes('add column if not exists partes_adaptacao jsonb'));
  assert.ok(/revoke all on function public\.oples_gravar_parte_adaptacao\(uuid, text, text, jsonb\) from public, anon/.test(sql), 'a função deve negar a chave pública');
  assert.ok(sql.includes("for update"), 'a linha da OP precisa ser travada na gravação da parte');
  assert.ok(!/alter table public\.oples (alter|drop)/i.test(sql.replace(/--[^\n]*/g, '')), 'o SQL não pode mexer em outras colunas');
});
t('a tela do Telecom tem as seis abas e a Instalação usa a produção do setor Telecom', () => {
  const f = fonte('TelecomTab.tsx');
  for (const id of ["id: 'visao'", "id: 'vendas'", "id: 'separacao'", "id: 'instalacao'", "id: 'campo'", "id: 'demandas'"]) assert.ok(f.includes(id), `TelecomTab perdeu ${id}`);
  assert.ok(f.includes('<ProducaoTab currentUser={currentUser} setor={SETOR_TELECOM} />'), 'a aba Instalação não usa a produção do Telecom');
  assert.ok(f.includes("eq('tipo_projeto', 'Radio')") && f.includes("contains('itens_vendidos'"), 'a leitura do Telecom não busca o Rádio e as linhas marcadas');
  assert.ok(!/if \(esperando > 0/.test(f), 'o Telecom não deve mais abrir sozinho em outra aba');
});
t('o quadro de abas do Telecom (Rotas.ts) tem a Visão geral como padrão e a Instalação', () => {
  const r = fonte('Rotas.ts');
  assert.ok(r.includes("telecom: { padrao: 'visao', abas: ['visao', 'vendas', 'separacao', 'instalacao', 'campo', 'demandas']"), 'o quadro de abas do Telecom mudou');
});
t('a Visão geral mostra a falha de leitura (nunca "nenhuma OP") e usa só a regra das etapas', () => {
  const f = fonte('TelecomVisaoGeral.tsx');
  assert.ok(f.includes('Não foi possível ler as OPs do Telecom'), 'a Visão geral não avisa leitura que falha');
  assert.ok(f.includes('agruparPorEtapa') && f.includes('abaDaEtapa'), 'a Visão geral refaz a conta das etapas por conta própria');
});

// ── o Campo: as viagens que levam OP do Telecom (03/12/2026) ──
const externa = (id, extra = {}) => radio({ id, opl: 'A' + id, fluxo_entrega: 'adaptacao_externa', status_geral: 'Aguardando Inicio Producao', ...extra });
t('Campo: viagem em curso com OP do Telecom aparece; finalizada e recusada não', () => {
  const ops = [externa('1')];
  const v = (id, status, extra = {}) => ({ id, titulo: 'V' + id, status, data_saida: '2026-12-10', op_ids: ['1'], ...extra });
  const r = C.viagensDoTelecom([v('a', 'em_aprovacao'), v('b', 'provisionamento'), v('c', 'andamento'), v('d', 'finalizada'), v('e', 'nao_aprovada')], ops);
  assert.deepEqual(r.map(x => x.viagem.id).sort(), ['a', 'b', 'c']);
});
t('Campo: a OP ligada à mão (vínculo do tipo op) também conta, e vínculo de outro tipo não', () => {
  const ops = [externa('1')];
  assert.equal(C.viagensDoTelecom([{ id: 'a', status: 'aberta', op_ids: [], vinculos: [{ tipo: 'op', id: '1' }] }], ops).length, 1);
  assert.equal(C.viagensDoTelecom([{ id: 'a', status: 'aberta', op_ids: [], vinculos: [{ tipo: 'os', id: '1' }] }], ops).length, 0);
});
t('Campo: viagem sem OP do Telecom não aparece e a mais próxima de sair vem primeiro, sem data no fim', () => {
  const ops = [externa('1'), externa('2')];
  const r = C.viagensDoTelecom([
    { id: 'x', status: 'aberta', op_ids: ['9'] },
    { id: 'tarde', status: 'aberta', op_ids: ['1'], data_saida: '2026-12-20' },
    { id: 'semdata', status: 'aberta', op_ids: ['2'], data_saida: null },
    { id: 'cedo', status: 'aberta', op_ids: ['1'], data_saida: '2026-12-05' },
  ], ops);
  assert.deepEqual(r.map(x => x.viagem.id), ['cedo', 'tarde', 'semdata']);
});
t('Campo: OP de instalação externa depois do kit e sem viagem é apontada; com viagem, ou antes do kit, não', () => {
  const kit = externa('1', { status_geral: 'Kit OK - Aguardando PCP' });
  const antes = externa('2', { status_geral: 'Aguardando Almox' });
  const comViagem = externa('3');
  const matriz = radio({ id: '4', opl: 'A4', status_geral: 'Aguardando Inicio Producao' });
  const lista = C.opsDeCampoSemViagem([kit, antes, comViagem, matriz], [{ id: 'v', status: 'andamento', op_ids: ['3'] }]);
  assert.deepEqual(lista.map(o => o.id), ['1']);
});
t('Campo: a viagem recusada não cobre a OP (ela segue sem saída)', () => {
  const o = externa('1');
  assert.equal(C.opsDeCampoSemViagem([o], [{ id: 'v', status: 'nao_aprovada', op_ids: ['1'] }]).length, 1);
  assert.equal(C.opsDeCampoSemViagem([o], [{ id: 'v', status: 'finalizada', op_ids: ['1'] }]).length, 0);
});
t('Campo: a tela não grava nada (só lê viagens) e abre a viagem pelo endereço', () => {
  const f = fonte('TelecomCampoTela.tsx');
  assert.ok(!/\.(insert|update|delete|upsert)\(/.test(f), 'a aba Campo não deve gravar');
  assert.ok(f.includes('abrirViagemPeloEndereco') && f.includes('Não foi possível ler as viagens'), 'a aba Campo perdeu o link da viagem ou o aviso de leitura que falha');
});

console.log(`teste_telecom_instalacao_regras: ${ok} conferências passaram${process.exitCode ? ' (HÁ FALHAS)' : ''}.`);
