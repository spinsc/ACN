// Prova as regras puras da OP de garantia (src/GarantiaMaterial.ts, pedido do Matheus em 11/12/2026) sem abrir o sistema nem o banco: o número "<origem>-G<ficha>", a
// empresa da origem, a conferência da janela, o que a OP grava (valor zero, Almoxarifado direto, BOM pronta, ligada à ficha), a ida ao Fiscal sem o Comercial depois do
// frete (FluxoEntrega.statusDeLiberacaoComercial), a OS feita por terceiro (SacFluxo: fora da Produção, o SAC age) e o que segura o encerramento da ficha.
// Rodar: node teste_garantia_material_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const M = await import(pathToFileURL(process.env.MODULO_MATERIAL || (RAIZ + '/GarantiaMaterial.ts')).href);
const F = await import(pathToFileURL(RAIZ + '/FluxoEntrega.ts').href);
const S = await import(pathToFileURL(RAIZ + '/SacFluxo.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-12-11';
const ficha = (extra = {}) => ({
  id: 'g-2', numero: 'GAR-0002/2026', seq: 2, situacao: 'aberto', cliente_nome: 'MOTOMECANICA', cliente_contato: '(51) 8045-6646', veiculo_nome: 'Saveiro Robust', placa: 'ABC1234',
  origem_tipo: 'op', origem_ref: 'A1562.2610', opl_id: 'op-1', avaliacao: { cobertura: 'dentro' }, responsavel: { nome: 'LETICIA HINTZ', email: 'sac@x' },
  execucao: { tipo: 'terceiro', terceiro: { nome: 'TIAGO' } }, historico: [], ...extra,
});
const responsavel = { nome: 'LETICIA HINTZ', email: 'sac@x', perfil: 'SAC' };
const formOk = (extra = {}) => ({
  numero: 'A1562.2610-G0002', empresa: 'ACN', itens: [{ item_id: 'i1', codigo: '33', nome: 'TERMINAL SUPERSEAL MACHO', unidade: 'UN', quantidade: '300' }],
  destinatario: 'TIAGO SCHMITT', documento: '529.982.247-25', telefone: '(51) 98045-6646',
  cep: '93950-000', cidade: 'Dois Irmãos', uf: 'RS', logradouro: 'Rua Rolante', numero_endereco: '115', bairro: 'Floresta', complemento: 'Loja 1',
  prazo: '2026-12-18', observacao: '', ...extra,
});

// ── o número ──
t('número = origem + G + ficha com 4 dígitos', () => assert.equal(M.numeroSugerido(ficha(), 'A1562.2610'), 'A1562.2610-G0002'));
t('a unidade de lote /NN sai do número (com a barra viraria mais uma unidade do lote)', () => assert.equal(M.numeroSugerido(ficha(), 'A1749.2611/03'), 'A1749.2611-G0002'));
t('sem OP de origem não há sugestão', () => { assert.equal(M.numeroSugerido(ficha(), ''), null); assert.equal(M.numeroSugerido(ficha(), null), null); });
t('sem número legível usa o seq', () => assert.equal(M.sequenciaDaFicha({ numero: '', seq: 7 }), '0007'));
t('número já usado ganha -2, -3', () => {
  assert.equal(M.numeroLivre('A1562.2610-G0002', []), 'A1562.2610-G0002');
  assert.equal(M.numeroLivre('A1562.2610-G0002', ['a1562.2610-g0002']), 'A1562.2610-G0002-2');
  assert.equal(M.numeroLivre('A1562.2610-G0002', ['A1562.2610-G0002', 'A1562.2610-G0002-2']), 'A1562.2610-G0002-3');
});
t('número com barra é recusado', () => assert.match(M.erroDoNumero('A1562.2610/01'), /não pode ter "\/"/));
t('número vazio é recusado', () => assert.ok(M.erroDoNumero('  ')));

// ── a empresa ──
t('empresa: a que fatura a origem manda', () => assert.equal(M.empresaDaOrigem({ opl: 'A1562.2610', faturamento_empresa: 'Detech' }), 'DETECH'));
t('empresa: sem faturamento, a letra do número', () => { assert.equal(M.empresaDaOrigem({ opl: 'D0793.2610' }), 'DETECH'); assert.equal(M.empresaDaOrigem({ opl: 'A1562.2610' }), 'ACN'); });
t('empresa: sem pista nenhuma = null (nunca ACN por padrão)', () => { assert.equal(M.empresaDaOrigem(null), null); assert.equal(M.empresaDaOrigem({ opl: '1583.2608' }), null); });
t('a OP guarda o texto antigo da coluna (ACN ou Detech)', () => { assert.equal(M.textoDaEmpresaNaOp('DETECH'), 'Detech'); assert.equal(M.textoDaEmpresaNaOp('ACN'), 'ACN'); });

// ── quem pode ──
t('o responsável pode gerar', () => assert.equal(M.podeEnviarMaterial(ficha(), responsavel).ok, true));
t('sem avaliação não pode', () => assert.equal(M.podeEnviarMaterial(ficha({ avaliacao: null }), responsavel).ok, false));
t('ficha encerrada não pode', () => assert.equal(M.podeEnviarMaterial(ficha({ situacao: 'encerrado' }), responsavel).ok, false));
t('quem não conduz a ficha não pode', () => assert.equal(M.podeEnviarMaterial(ficha(), { nome: 'OUTRA', email: 'o@x', perfil: 'Almoxarifado' }).ok, false));
t('fora da garantia sem alinhamento e autorização não pode', () => assert.equal(M.podeEnviarMaterial(ficha({ avaliacao: { cobertura: 'fora' } }), responsavel).ok, false));

// ── a janela ──
t('formulário completo passa', () => assert.equal(M.erroDoMaterial(formOk(), HOJE), ''));
t('lista vazia é recusada', () => assert.match(M.erroDoMaterial(formOk({ itens: [] }), HOJE), /lista do material/));
t('item sem código é recusado (o Almoxarifado só dá baixa do que tem código)', () => assert.match(M.erroDoMaterial(formOk({ itens: [{ nome: 'PORTA FUSIVEL', quantidade: 5 }] }), HOJE), /PORTA FUSIVEL/));
t('quantidade zero é recusada', () => assert.match(M.erroDoMaterial(formOk({ itens: [{ item_id: 'i', nome: 'X', quantidade: '0' }] }), HOJE), /quantidade/));
t('quantidade com vírgula vale', () => assert.equal(M.erroDoMaterial(formOk({ itens: [{ item_id: 'i', nome: 'X', quantidade: '2,5' }] }), HOJE), ''));
t('sem empresa é recusado', () => assert.match(M.erroDoMaterial(formOk({ empresa: '' }), HOJE), /empresa/));
t('sem CPF/CNPJ é recusado e fala de quem recebe', () => assert.match(M.erroDoMaterial(formOk({ documento: '' }), HOJE), /quem recebe/));
t('CPF inválido é recusado', () => assert.ok(M.erroDoMaterial(formOk({ documento: '111.111.111-12' }), HOJE)));
t('endereço incompleto é recusado (frete por nossa conta)', () => assert.match(M.erroDoMaterial(formOk({ bairro: '' }), HOJE), /endereço/));
t('complemento vazio é recusado (a regra de endereço de sempre pede "sem complemento")', () => assert.match(M.erroDoMaterial(formOk({ complemento: '' }), HOJE), /complemento/));
t('prazo no passado é recusado', () => assert.match(M.erroDoMaterial(formOk({ prazo: '2026-12-10' }), HOJE), /já passou/));
t('as linhas em branco da lista não contam', () => assert.equal(M.erroDoMaterial(formOk({ itens: [...formOk().itens, { nome: '', item_id: null, quantidade: 1 }] }), HOJE), ''));

// ── formulário de partida ──
t('partida: número sugerido, empresa da origem, quem recebe e prazo de uma semana', () => {
  const f = M.formularioInicial(ficha(), { opl: 'A1562.2610', faturamento_empresa: 'ACN' }, [], HOJE);
  assert.equal(f.numero, 'A1562.2610-G0002'); assert.equal(f.empresa, 'ACN'); assert.equal(f.destinatario, 'MOTOMECANICA'); assert.equal(f.telefone, '(51) 8045-6646'); assert.equal(f.prazo, '2026-12-18');
  assert.equal(f.cep, ''); // o endereço começa vazio de propósito
});
t('partida: contato que é e-mail não vira telefone', () => assert.equal(M.formularioInicial(ficha({ cliente_contato: 'a@b.com' }), null, [], HOJE).telefone, ''));

// ── o que a OP grava ──
t('a OP nasce de garantia, valor zero, direto no Almoxarifado, sem PCP, ligada à ficha', () => {
  const p = M.payloadDaOpDeGarantia(ficha(), formOk(), responsavel, '2026-12-11T13:00:00Z', HOJE);
  assert.equal(p.tipo_projeto, 'Garantia'); assert.equal(p.valor_total, 0); assert.equal(p.status_geral, 'Aguardando Almox'); assert.equal(p.data_chegada_pcp, null);
  assert.equal(p.fluxo_entrega, 'envio_material'); assert.equal(p.frete_responsavel, 'CIF'); assert.equal(p.somar_frete, false); assert.equal(p.garantia_id, 'g-2');
  assert.equal(p.status_bom, 'BOM Liberado'); assert.equal(p.bom_itens.length, 1); assert.equal(p.bom_itens[0].quantidade, 300); assert.equal(p.bom_itens[0].item_id, 'i1');
  assert.equal(p.itens_vendidos[0].item_id, 'i1'); assert.equal(p.cliente_documento, '52998224725'); assert.equal(p.destino_cep, '93950-000');
  assert.equal(p.responsavel_comercial, 'LETICIA HINTZ'); assert.match(p.obs_fiscal, /REMESSA EM GARANTIA/); assert.equal(p.faturamento_empresa, 'ACN');
});
t('ehOpDeGarantia reconhece pelo tipo', () => { assert.equal(F.ehOpDeGarantia({ tipo_projeto: 'Garantia' }), true); assert.equal(F.ehOpDeGarantia({ tipo_projeto: 'Venda para Envio' }), false); assert.equal(F.ehOpDeGarantia(null), false); });

// ── depois do frete: Fiscal, sem o Comercial ──
t('OP de garantia vai direto ao Fiscal quando o frete sai', () => assert.equal(F.statusDeLiberacaoComercial({ tipo_projeto: 'Garantia' }), 'Aguarda Emissao NF'));
t('OP de garantia com nota já emitida vai à entrega', () => assert.equal(F.statusDeLiberacaoComercial({ tipo_projeto: 'Garantia', data_emissao_nf: '2026-12-12' }), 'Faturado e Disponivel para Entrega'));
t('OP de venda continua esperando o Comercial', () => assert.equal(F.statusDeLiberacaoComercial({ tipo_projeto: 'Venda para Envio' }), F.STATUS_AGUARDANDO_LIBERACAO_COMERCIAL));
t('OP de venda com faturamento antecipado continua como era', () => assert.equal(F.statusDeLiberacaoComercial({ tipo_projeto: 'Venda para Envio', fat_antecipado_em: 'x' }), 'Aguarda Emissao NF'));

// ── a OS feita por terceiro ──
t('a OS gerada da ficha com terceiro nasce marcada', () => { const c = S.formularioDaOsDeGarantia(ficha()); assert.equal(c.form.quem_executa, 'terceiro'); assert.equal(c.form._terceiro_nome, 'TIAGO'); });
t('a OS gerada da ficha com equipe própria não é marcada', () => assert.equal(S.formularioDaOsDeGarantia(ficha({ execucao: { tipo: 'propria' } })).form.quem_executa, ''));
t('OS de terceiro em provisionamento: quem age é o SAC, não a Produção', () => {
  assert.equal(S.quemTemQueAgir({ status: 'Em Provisionamento', is_manutencao_veicular: true, quem_executa: 'terceiro' }).quem, 'SAC');
  assert.equal(S.quemTemQueAgir({ status: 'Em Provisionamento', is_manutencao_veicular: true, quem_executa: null }).quem, 'Produção');
});
t('OS de terceiro ainda pode registrar o atendimento já realizado', () => assert.equal(S.podeRegistrarAtendimentoRealizado({ status: 'Em Provisionamento', is_manutencao_veicular: true, quem_executa: 'terceiro' }), true));

// ── o que segura o encerramento da ficha ──
t('leitura que falhou segura o encerramento', () => assert.equal(M.bloqueiosDoMaterial({ lido: false, ops: [], ordens: [] }).length, 1));
t('OP a caminho e OS sem execução seguram', () => {
  const f = M.bloqueiosDoMaterial({ lido: true, ops: [{ opl: 'A1562.2610-G0002', status_geral: 'Aguardando Cotacao Frete' }], ordens: [{ numero_os: 'OS-0075/2026', status: 'Em Provisionamento' }] });
  assert.equal(f.length, 2); assert.match(f[0], /A1562.2610-G0002/); assert.match(f[1], /OS-0075/);
});
t('OP entregue ou cancelada e OS concluída liberam', () => assert.deepEqual(M.bloqueiosDoMaterial({ lido: true, ops: [{ opl: 'x', status_geral: 'Faturado' }, { opl: 'y', status_geral: 'Cancelado' }], ordens: [{ numero_os: 'o', status: 'Concluído' }, { numero_os: 'p', status: 'Entregue' }] }), []));
t('a linha no histórico da ficha', () => {
  const r = M.registrarOpDeGarantia(ficha(), responsavel, 'A1562.2610-G0002', 3, '2026-12-11T13:00:00Z');
  assert.equal(r.patch.historico.at(-1).tipo, 'op_garantia'); assert.match(r.patch.historico.at(-1).texto, /3 itens/);
  assert.ok(M.registrarOpDeGarantia(ficha({ situacao: 'encerrado' }), responsavel, 'x', 1, 'agora').erro);
});

console.log(`${ok} conferências passaram${process.exitCode ? ' (houve falha)' : ''}.`);
