// Prova as regras puras dos aditivos das atas e contratos das licitações (src/ContratosAditivos.ts, L4a, 30/11/2026) sem abrir o sistema nem o banco: os dois tipos (prazo e quantidade), a conta do que
// cada aditivo fez em cada item, as recusas que a tela repete antes de ir ao banco (LA010 a LA045) e as frases que a tela mostra. Confere também que a tela e o banco concordam no que o banco devolve.
// Rodar: node teste_contratos_aditivos_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_CONTRATOS_ADITIVOS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_aditivos.mjs` prova que este teste pega cada defeito
// (a cópia com defeito fica fora de src/)
const A = await import(pathToFileURL(process.env.MODULO_CONTRATOS_ADITIVOS || (RAIZ + '/ContratosAditivos.ts')).href);
const I = await import(pathToFileURL(RAIZ + '/ContratosItens.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-11-30';
let contador = 0;
const item = (extra = {}) => ({ id: 'it' + (++contador), instrumento_id: 'I1', ordem: 1, numero: '1', descricao: 'Carreta', unidade: 'un', quantidade_registrada: 100, situacao: 'ativo', observacao: null,
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', ...extra });
const linhaE = (item_id, quantidade) => ({ id: 'ln' + (++contador), empenho_id: 'E', item_id, quantidade });
const emp = (extra = {}) => ({ id: 'em' + (++contador), instrumento_id: 'I1', numero_ne: '2026NE1', forma: 'gerenciador', orgao: null, data_emissao: null, recebida_em: '2026-11-02', prazo_dias: null, prazo_unidade: null,
  data_limite: '2026-12-10', local_entrega: null, observacao: null, situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [],
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', linhas: [], entregas: [], ...extra });
const ln = (item_id, variacao, antes, depois) => ({ id: 'al' + (++contador), aditivo_id: 'A', item_id, variacao, quantidade_antes: antes, quantidade_depois: depois, criado_em: '2026-11-20T10:00:00Z' });
const ad = (extra = {}) => ({ id: 'ad' + (++contador), instrumento_id: 'I1', numero: 1, tipo: 'prazo', identificacao: null, data_assinatura: null, observacao: null,
  vigencia_fim_anterior: '2026-12-31', vigencia_fim_nova: '2027-12-31', situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [],
  criado_por_nome: 'X', criado_em: '2026-11-20T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-20T10:00:00Z', linhas: [], ...extra });
const adQ = (extra = {}) => ad({ tipo: 'quantidade', vigencia_fim_anterior: null, vigencia_fim_nova: null, ...extra });

const IT1 = item({ id: 'i1', ordem: 1, numero: '1', descricao: 'Carreta' });
const IT2 = item({ id: 'i2', ordem: 2, numero: '2', descricao: 'Cabo', unidade: 'm', quantidade_registrada: 1000 });
const IT3 = item({ id: 'i3', ordem: 3, numero: '3', descricao: 'Placa', quantidade_registrada: 50 });
const RETIRADO = item({ id: 'i4', ordem: 4, numero: '4', descricao: 'Parafuso', situacao: 'retirado' });
const INSTR = (extra = {}) => ({ tipo: 'ata_srp', situacao: 'em_vigor', vigencia_fim: '2026-12-31', prorrogavel: true, ...extra });
const contas = (itens, empenhos = []) => I.contasDosItens(itens, empenhos);
const fAd = (extra = {}) => ({ ...A.formDoNovoAditivo(), ...extra });
const ctx = (extra = {}) => { const itens = extra.itens || [IT1, IT2, IT3]; return { instrumento: INSTR(), itens, contas: contas(itens, extra.empenhos), hoje: HOJE, ...extra }; };

// ── rótulos e nome ──
t('rotuloDoTipoDeAditivo e rotuloCurtoDoTipoDeAditivo: os dois tipos; outro valor vira travessão', () => {
  assert.equal(A.rotuloDoTipoDeAditivo('prazo'), 'Prazo (prorrogação)');
  assert.equal(A.rotuloDoTipoDeAditivo('quantidade'), 'Quantidade (acréscimo ou supressão)');
  assert.equal(A.rotuloDoTipoDeAditivo('valor'), '—'); assert.equal(A.rotuloDoTipoDeAditivo(null), '—');
  assert.equal(A.rotuloCurtoDoTipoDeAditivo('prazo'), 'Prazo'); assert.equal(A.rotuloCurtoDoTipoDeAditivo('quantidade'), 'Quantidade'); assert.equal(A.rotuloCurtoDoTipoDeAditivo(undefined), '—');
});
t('TIPOS_DE_ADITIVO: só prazo e quantidade (o reajuste de preço fica para depois)', () => assert.deepEqual(A.TIPOS_DE_ADITIVO.map(x => x.valor), ['prazo', 'quantidade']));
t('nomeDoAditivo: "Aditivo 2" e, com a identificação, entre aspas', () => {
  assert.equal(A.nomeDoAditivo({ numero: 2, identificacao: null }), 'Aditivo 2');
  assert.equal(A.nomeDoAditivo({ numero: 2, identificacao: '2º Termo Aditivo' }), 'Aditivo 2 "2º Termo Aditivo"');
  assert.equal(A.nomeDoAditivo({ numero: 7, identificacao: '' }), 'Aditivo 7');
});

// ── os aditivos juntos ──
t('ordenarAditivos: o mais novo primeiro, sem mexer na lista de origem', () => {
  const lista = [ad({ id: 'a', numero: 1 }), ad({ id: 'c', numero: 3 }), ad({ id: 'b', numero: 2 })];
  assert.deepEqual(A.ordenarAditivos(lista).map(x => x.id), ['c', 'b', 'a']); assert.deepEqual(lista.map(x => x.id), ['a', 'c', 'b']);
});
t('aditivosAtivos: só os ativos', () => assert.deepEqual(A.aditivosAtivos([ad({ id: 'a' }), ad({ id: 'b', situacao: 'cancelado' })]).map(x => x.id), ['a']));
t('ultimoAditivoDePrazo: o ativo de maior número; o cancelado e o de quantidade não contam; sem nenhum devolve nulo', () => {
  assert.equal(A.ultimoAditivoDePrazo([ad({ numero: 1 }), ad({ numero: 3 }), ad({ numero: 2 })]), 3);
  assert.equal(A.ultimoAditivoDePrazo([ad({ numero: 1 }), ad({ numero: 3, situacao: 'cancelado' })]), 1);
  assert.equal(A.ultimoAditivoDePrazo([ad({ numero: 1 }), adQ({ numero: 5 })]), 1);
  assert.equal(A.ultimoAditivoDePrazo([adQ({ numero: 5 })]), null); assert.equal(A.ultimoAditivoDePrazo([]), null);
});
t('resumoDosAditivos: conta ativos, cancelados, prorrogações e de quantidade; a vigência original é a de ANTES da primeira prorrogação ativa', () => {
  const lista = [ad({ numero: 1, vigencia_fim_anterior: '2026-06-30', vigencia_fim_nova: '2026-12-31' }), ad({ numero: 2, vigencia_fim_anterior: '2026-12-31', vigencia_fim_nova: '2027-12-31' }),
    adQ({ numero: 3 }), ad({ numero: 4, situacao: 'cancelado' }), adQ({ numero: 5, situacao: 'cancelado' })];
  assert.deepEqual(A.resumoDosAditivos(lista), { ativos: 3, cancelados: 2, prorrogacoes: 2, deQuantidade: 1, vigenciaOriginal: '2026-06-30' });
});
t('resumoDosAditivos: cancelar a primeira prorrogação muda a vigência original para a de antes da segunda; sem aditivo não há original', () => {
  const lista = [ad({ numero: 1, situacao: 'cancelado', vigencia_fim_anterior: '2026-06-30' }), ad({ numero: 2, vigencia_fim_anterior: '2026-12-31' })];
  assert.equal(A.resumoDosAditivos(lista).vigenciaOriginal, '2026-12-31');
  assert.deepEqual(A.resumoDosAditivos([]), { ativos: 0, cancelados: 0, prorrogacoes: 0, deQuantidade: 0, vigenciaOriginal: null });
});
t('textoDoResumoDeAditivos: "Nenhum aditivo", singular e plural', () => {
  const r = (p, q, a = p + q) => ({ ativos: a, cancelados: 0, prorrogacoes: p, deQuantidade: q, vigenciaOriginal: null });
  assert.equal(A.textoDoResumoDeAditivos(r(0, 0)), 'Nenhum aditivo');
  assert.equal(A.textoDoResumoDeAditivos(r(1, 0)), '1 prorrogação');
  assert.equal(A.textoDoResumoDeAditivos(r(2, 1)), '2 prorrogações · 1 de quantidade');
  assert.equal(A.textoDoResumoDeAditivos(r(0, 3)), '3 de quantidade');
  // só aditivo cancelado: nenhum está em vigor
  assert.equal(A.textoDoResumoDeAditivos({ ativos: 0, cancelados: 2, prorrogacoes: 0, deQuantidade: 0, vigenciaOriginal: null }), 'Nenhum aditivo');
});
t('travaDaVigencia: com aditivo de prazo ATIVO o fim da vigência é travado e a frase diz até quando vai; sem ele (só quantidade, ou prazo cancelado) segue livre', () => {
  const livre = { travada: false, texto: '' };
  assert.deepEqual(A.travaDaVigencia([], '2026-12-31'), livre);
  assert.deepEqual(A.travaDaVigencia([adQ()], '2026-12-31'), livre);
  assert.deepEqual(A.travaDaVigencia([ad({ situacao: 'cancelado' })], '2026-12-31'), livre);
  const v = A.travaDaVigencia([ad()], '2027-12-31');
  assert.equal(v.travada, true); assert.match(v.texto, /31\/12\/2027/); assert.match(v.texto, /aditivos de prazo/);
});
t('motivoQueNaoRegistraAditivo (LA011): só a ata ou contrato ENCERRADO recusa; suspenso e em vigor recebem', () => {
  assert.equal(A.motivoQueNaoRegistraAditivo({ situacao: 'encerrado' }), 'Esta ata ou contrato está encerrado. Mude a situação para "em vigor" antes de registrar um aditivo.');
  assert.equal(A.motivoQueNaoRegistraAditivo({ situacao: 'suspenso' }), ''); assert.equal(A.motivoQueNaoRegistraAditivo({ situacao: 'em_vigor' }), '');
});

// ── datas ──
t('somarMeses: soma como o Postgres (o dia 31 que cai num mês curto vai para o último dia dele; ano bissexto; meses negativos)', () => {
  assert.equal(A.somarMeses('2026-12-31', 12), '2027-12-31');
  assert.equal(A.somarMeses('2026-01-31', 1), '2026-02-28');
  assert.equal(A.somarMeses('2028-01-31', 1), '2028-02-29');
  assert.equal(A.somarMeses('2026-11-30', 3), '2027-02-28');
  assert.equal(A.somarMeses('2026-12-31', 120), '2036-12-31');
  assert.equal(A.somarMeses('2026-03-15', -1), '2026-02-15');
  assert.equal(A.somarMeses('2026-03-15', 0), '2026-03-15');
});
t('somarMeses: dia que não existe, texto qualquer e número de meses com casa decimal devolvem vazio', () => {
  assert.equal(A.somarMeses('2026-02-30', 1), ''); assert.equal(A.somarMeses('abc', 1), ''); assert.equal(A.somarMeses('', 1), ''); assert.equal(A.somarMeses('2026-12-31', 1.5), '');
});

// ── o que os aditivos de quantidade fizeram em cada item ──
t('aditivosPorItem: soma os aditivos de quantidade ATIVOS por item (o cancelado e o de prazo não contam)', () => {
  const lista = [adQ({ numero: 1, linhas: [ln('i1', 5, 100, 105), ln('i2', -20, 1000, 980)] }), adQ({ numero: 2, linhas: [ln('i1', 10, 105, 115)] }),
    adQ({ numero: 3, situacao: 'cancelado', linhas: [ln('i1', 999, 115, 1114)] }), ad({ numero: 4 })];
  assert.deepEqual(A.aditivosPorItem(lista), { i1: { variacao: 15, quantos: 2 }, i2: { variacao: -20, quantos: 1 } });
});
t('aditivosPorItem: soma sem erro de ponto flutuante (0,1 + 0,2 = 0,3)', () => {
  const lista = [adQ({ numero: 1, linhas: [ln('k', 0.1, 1, 1.1)] }), adQ({ numero: 2, linhas: [ln('k', 0.2, 1.1, 1.3)] })];
  assert.deepEqual(A.aditivosPorItem(lista), { k: { variacao: 0.3, quantos: 2 } });
});
t('quantidadeAntesDosAditivos: a registrada de agora menos a variação líquida (sem erro de ponto flutuante)', () => {
  assert.equal(A.quantidadeAntesDosAditivos(15, 5), 10); assert.equal(A.quantidadeAntesDosAditivos(7, -3), 10); assert.equal(A.quantidadeAntesDosAditivos(5.3, 0.2), 5.1);
});
t('variacaoEmTexto: sinal sempre à frente, com a vírgula nas casas e o ponto no milhar', () => {
  assert.equal(A.variacaoEmTexto(5), '+5'); assert.equal(A.variacaoEmTexto(-3), '-3'); assert.equal(A.variacaoEmTexto(2.5), '+2,5'); assert.equal(A.variacaoEmTexto(-1250), '-1.250'); assert.equal(A.variacaoEmTexto(0), '0');
});
t('textoDosAditivosDoItem: "edital 10 · aditivos +5"; vazio sem aditivo, sem variação líquida ou sem registro de quem mexeu', () => {
  assert.equal(A.textoDosAditivosDoItem(15, { variacao: 5, quantos: 1 }), 'edital 10 · aditivos +5');
  assert.equal(A.textoDosAditivosDoItem(7, { variacao: -3, quantos: 2 }), 'edital 10 · aditivos -3');
  assert.equal(A.textoDosAditivosDoItem(15, undefined), '');
  assert.equal(A.textoDosAditivosDoItem(15, { variacao: 0, quantos: 2 }), '');
  assert.equal(A.textoDosAditivosDoItem(15, { variacao: 5, quantos: 0 }), '');
});
t('itensDeAditivo: só os itens ATIVOS (o retirado não recebe aditivo), na ordem da ata', () => {
  assert.deepEqual(A.itensDeAditivo([IT3, RETIRADO, IT1, IT2]).map(i => i.id), ['i1', 'i2', 'i3']);
});

// ── o formulário ──
t('formDoNovoAditivo e formDoAditivoMudou: nasce vazio (com o tipo, se o botão já sabia) e só "mudou" quando alguém digita', () => {
  assert.deepEqual(A.formDoNovoAditivo(), { tipo: '', identificacao: '', data_assinatura: '', observacao: '', vigencia_fim_nova: '', itens: {} });
  assert.equal(A.formDoNovoAditivo('prazo').tipo, 'prazo');
  assert.equal(A.formDoAditivoMudou(A.formDoNovoAditivo(), A.formDoNovoAditivo()), false);
  assert.equal(A.formDoAditivoMudou(A.formDoNovoAditivo(), fAd({ observacao: 'x' })), true);
});
t('linhasDoFormAditivo: na ordem dos itens, sem a linha sem quantidade; supressão vira variação negativa; quantidade ilegível fica marcada', () => {
  const f = fAd({ tipo: 'quantidade', itens: { i3: { sentido: 'acrescimo', quantidade: '5' }, i1: { sentido: 'supressao', quantidade: '2,5' }, i2: { sentido: 'acrescimo', quantidade: '  ' } } });
  const l = A.linhasDoFormAditivo(f, [IT1, IT2, IT3]);
  assert.deepEqual(l.map(x => [x.item.id, x.variacao, x.invalido]), [['i1', -2.5, false], ['i3', 5, false]]);
  const ruim = A.linhasDoFormAditivo(fAd({ itens: { i1: { sentido: 'acrescimo', quantidade: 'abc' } } }), [IT1]);
  assert.equal(ruim[0].invalido, true); assert.equal(ruim[0].variacao, null); assert.equal(ruim[0].quantidade, null);
  assert.equal(A.linhasDoFormAditivo(fAd({ itens: { i1: { sentido: 'acrescimo', quantidade: '1.250' } } }), [IT1])[0].variacao, 1250);
});
t('erroDosDadosDoAditivo (LA012 a LA014): identificação, observação e data de assinatura; hoje vale, o futuro não', () => {
  const d = (x = {}) => ({ identificacao: '', observacao: '', data_assinatura: '', ...x });
  assert.equal(A.erroDosDadosDoAditivo(d(), HOJE), '');
  assert.equal(A.erroDosDadosDoAditivo(d({ identificacao: 'x'.repeat(120) }), HOJE), ''); assert.equal(A.erroDosDadosDoAditivo(d({ identificacao: 'x'.repeat(121) }), HOJE), 'A identificação do aditivo aceita até 120 letras.');
  assert.equal(A.erroDosDadosDoAditivo(d({ observacao: 'x'.repeat(2000) }), HOJE), ''); assert.equal(A.erroDosDadosDoAditivo(d({ observacao: 'x'.repeat(2001) }), HOJE), 'A observação do aditivo aceita até 2.000 letras.');
  assert.equal(A.erroDosDadosDoAditivo(d({ data_assinatura: '2026-02-30' }), HOJE), 'A data de assinatura não é uma data válida.');
  assert.equal(A.erroDosDadosDoAditivo(d({ data_assinatura: '2026-12-01' }), HOJE), 'A data de assinatura do aditivo é no futuro. Confira o dia.');
  assert.equal(A.erroDosDadosDoAditivo(d({ data_assinatura: HOJE }), HOJE), ''); assert.equal(A.erroDosDadosDoAditivo(d({ data_assinatura: '2026-11-01' }), HOJE), '');
});

// ── a recusa do aditivo novo: prazo ──
t('erroDoAditivo: sem o tipo, e a ata ou contrato encerrado, são recusados antes de tudo', () => {
  assert.equal(A.erroDoAditivo(fAd(), ctx()), 'Diga se o aditivo é de prazo ou de quantidade.');
  assert.equal(A.erroDoAditivo(fAd({ tipo: 'valor' }), ctx()), 'Diga se o aditivo é de prazo ou de quantidade.');
  assert.equal(A.erroDoAditivo(fAd({ tipo: 'prazo', vigencia_fim_nova: '2027-12-31' }), ctx({ instrumento: INSTR({ situacao: 'encerrado' }) })), 'Esta ata ou contrato está encerrado. Mude a situação para "em vigor" antes de registrar um aditivo.');
});
t('erroDoAditivo (prazo, LA015 a LA021): a nova vigência é obrigatória, existe, é DEPOIS da atual e não passa de 10 anos', () => {
  const p = (nova, extra = {}) => A.erroDoAditivo(fAd({ tipo: 'prazo', vigencia_fim_nova: nova, ...extra }), ctx());
  assert.equal(p(''), 'Diga até quando vai a nova vigência.');
  assert.equal(p('2027-02-30'), 'A nova vigência não é uma data válida.');
  assert.equal(p('2026-12-31'), 'A nova vigência (31/12/2026) tem de ser depois da atual (31/12/2026).');
  assert.equal(p('2026-06-30'), 'A nova vigência (30/06/2026) tem de ser depois da atual (31/12/2026).');
  assert.equal(p('2027-01-01'), ''); assert.equal(p('2027-12-31'), '');
  assert.equal(p('2036-12-31'), ''); assert.equal(p('2037-01-01'), 'A nova vigência (01/01/2037) está a mais de 10 anos da atual: confira o ano.');
  assert.equal(p('2027-12-31', { data_assinatura: '2026-12-01' }), 'A data de assinatura do aditivo é no futuro. Confira o dia.');
  assert.equal(p('2027-12-31', { identificacao: 'x'.repeat(121) }), 'A identificação do aditivo aceita até 120 letras.');
});
t('erroDoAditivo (prazo): os itens digitados não interferem no aditivo de prazo', () => {
  assert.equal(A.erroDoAditivo(fAd({ tipo: 'prazo', vigencia_fim_nova: '2027-12-31', itens: { i1: { sentido: 'acrescimo', quantidade: 'abc' } } }), ctx()), '');
});

// ── a recusa do aditivo novo: quantidade ──
const q = (itens, c = ctx()) => A.erroDoAditivo(fAd({ tipo: 'quantidade', itens }), c);
t('erroDoAditivo (quantidade, LA030 a LA039): sem item, item demais, quantidade ilegível e quantidade zero', () => {
  assert.equal(q({}), 'Escolha ao menos um item e diga quanto acrescentar ou suprimir.');
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: '' } }), 'Escolha ao menos um item e diga quanto acrescentar ou suprimir.');
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: 'abc' } }), 'A quantidade "abc" do Item 1 (Carreta) não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.');
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: '1,2345' } }).startsWith('A quantidade "1,2345" do Item 1'), true);
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: '0' } }), 'Diga quanto acrescentar ou suprimir do Item 1 (Carreta) (não pode ser zero).');
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '0' } }), 'Diga quanto acrescentar ou suprimir do Item 1 (Carreta) (não pode ser zero).');
  const muitos = Array.from({ length: 201 }, (_, n) => item({ id: 'm' + n, ordem: n + 1, numero: String(n + 1) }));
  const f = Object.fromEntries(muitos.map(i => [i.id, { sentido: 'acrescimo', quantidade: '1' }]));
  assert.equal(q(f, ctx({ itens: muitos })), 'Itens demais de uma vez: registre no máximo 200 por aditivo.');
  assert.equal(q(Object.fromEntries(muitos.slice(0, 200).map(i => [i.id, { sentido: 'acrescimo', quantidade: '1' }])), ctx({ itens: muitos })), '');
});
t('erroDoAditivo (quantidade, LA034): o item não pode ficar com quantidade zero ou negativa', () => {
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '100' } }), 'O Item 1 (Carreta) ficaria com quantidade zero ou negativa. Para tirar um item da ata, retire-o na aba Itens e saldo.');
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '101' } }).startsWith('O Item 1 (Carreta) ficaria com quantidade zero'), true);
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '99,999' } }), '');
});
t('erroDoAditivo (quantidade, LA035): a supressão não deixa o item abaixo do que já foi empenhado; igual vale; a adesão não conta', () => {
  const c = ctx({ empenhos: [emp({ linhas: [linhaE('i1', 60)] })] });
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '50' } }, c), 'O Item 1 (Carreta) já tem 60 un empenhadas, então a supressão não pode deixar a quantidade registrada abaixo disso.');
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '40' } }, c), ''); assert.equal(q({ i1: { sentido: 'supressao', quantidade: '39' } }, c), '');
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: '500' } }, c), '');
  const adesao = ctx({ empenhos: [emp({ forma: 'adesao', orgao: 'Prefeitura', linhas: [linhaE('i1', 90)] })] });
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '50' } }, adesao), '');
  const cancelado = ctx({ empenhos: [emp({ situacao: 'cancelado', linhas: [linhaE('i1', 90)] })] });
  assert.equal(q({ i1: { sentido: 'supressao', quantidade: '50' } }, cancelado), '');
});
t('erroDoAditivo (quantidade): acréscimo e supressão em itens diferentes valem juntos; o primeiro problema é o da ordem dos itens', () => {
  assert.equal(q({ i1: { sentido: 'acrescimo', quantidade: '5' }, i3: { sentido: 'supressao', quantidade: '10' } }), '');
  assert.equal(q({ i3: { sentido: 'supressao', quantidade: '60' }, i1: { sentido: 'supressao', quantidade: '200' } }).startsWith('O Item 1 (Carreta) ficaria'), true);
  // o item retirado da lista nem é oferecido (a janela passa `itensDeAditivo`): a linha dele não entra, mesmo que alguém a digite
  assert.equal(q({ i4: { sentido: 'acrescimo', quantidade: '5' } }, ctx({ itens: A.itensDeAditivo([IT1, RETIRADO]) })), 'Escolha ao menos um item e diga quanto acrescentar ou suprimir.');
});

// ── o que a tela avisa antes de gravar (o banco repete em `avisos`) ──
t('avisosDoAditivoNoForm: prazo em ata "não prorrogável"; acréscimo em ata de registro de preços; o resto não avisa', () => {
  const cod = (f, i = INSTR()) => A.avisosDoAditivoNoForm(f, { instrumento: i, itens: [IT1, IT2] }).map(a => a.codigo);
  assert.deepEqual(cod(fAd({ tipo: 'prazo' }), INSTR({ prorrogavel: false })), ['nao_prorrogavel']);
  assert.deepEqual(cod(fAd({ tipo: 'prazo' })), []);
  assert.deepEqual(cod(fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'acrescimo', quantidade: '5' } } })), ['acrescimo_em_ata']);
  assert.deepEqual(cod(fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'supressao', quantidade: '5' } } })), []);
  assert.deepEqual(cod(fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'acrescimo', quantidade: '5' } } }), INSTR({ tipo: 'contrato' })), []);
  assert.deepEqual(cod(fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'acrescimo', quantidade: 'abc' } } })), []);
  assert.deepEqual(cod(fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'acrescimo', quantidade: '5' } } }), INSTR({ prorrogavel: false })), ['acrescimo_em_ata']);
  const a = A.avisosDoAditivoNoForm(fAd({ tipo: 'prazo' }), { instrumento: INSTR({ prorrogavel: false }), itens: [] })[0];
  assert.match(a.texto, /NÃO prorrogável/);
});

// ── a prévia ──
t('previaDoAditivo: cada item com a quantidade de agora, o que já foi empenhado e a que fica; marca o que o banco recusaria', () => {
  const itens = [IT1, IT2, IT3];
  const c = contas(itens, [emp({ linhas: [linhaE('i1', 60), linhaE('i3', 10)] })]);
  const f = fAd({ tipo: 'quantidade', itens: { i1: { sentido: 'supressao', quantidade: '50' }, i2: { sentido: 'acrescimo', quantidade: '250,5' }, i3: { sentido: 'supressao', quantidade: '50' } } });
  const p = A.previaDoAditivo(f, itens, c);
  assert.deepEqual(p.map(x => [x.item.id, x.registrada, x.empenhada, x.variacao, x.depois, x.invalido, x.zerado, x.abaixoDoEmpenhado]), [
    ['i1', 100, 60, -50, 50, false, false, true], ['i2', 1000, 0, 250.5, 1250.5, false, false, false], ['i3', 50, 10, -50, 0, false, true, false]]);
});
t('previaDoAditivo: item sem digitação fica como está; quantidade ilegível ou zero é "inválida"', () => {
  const c = contas([IT1, IT2]);
  const p = A.previaDoAditivo(fAd({ itens: { i2: { sentido: 'acrescimo', quantidade: 'abc' }, i1: { sentido: 'acrescimo', quantidade: '0' } } }), [IT1, IT2], c);
  assert.deepEqual(p.map(x => [x.variacao, x.depois, x.invalido]), [[null, null, true], [null, null, true]]);
  const semNada = A.previaDoAditivo(fAd(), [IT1], contas([IT1]))[0];
  assert.deepEqual([semNada.variacao, semNada.depois, semNada.invalido, semNada.zerado, semNada.abaixoDoEmpenhado], [null, null, false, false, false]);
});
t('previaDoAditivo: soma sem erro de ponto flutuante', () => {
  const it = item({ id: 'k', quantidade_registrada: 0.1 });
  assert.equal(A.previaDoAditivo(fAd({ itens: { k: { sentido: 'acrescimo', quantidade: '0,2' } } }), [it], contas([it]))[0].depois, 0.3);
});
t('problemasDaPreviaDoAditivo: uma frase por item que o banco recusaria (zero primeiro, depois o abaixo do empenhado)', () => {
  const itens = [IT1, IT3];
  const c = contas(itens, [emp({ linhas: [linhaE('i1', 60)] })]);
  const p = A.previaDoAditivo(fAd({ itens: { i1: { sentido: 'supressao', quantidade: '50' }, i3: { sentido: 'supressao', quantidade: '50' } } }), itens, c);
  assert.deepEqual(A.problemasDaPreviaDoAditivo(p), [
    'O Item 1 (Carreta) já tem 60 un empenhadas: a supressão não pode deixar a quantidade registrada abaixo disso.',
    'O Item 3 (Placa) ficaria com quantidade zero ou negativa.']);
  assert.deepEqual(A.problemasDaPreviaDoAditivo(A.previaDoAditivo(fAd({ itens: { i1: { sentido: 'acrescimo', quantidade: '5' } } }), itens, c)), []);
});

// ── o que vai ao banco ──
t('payloadDoAditivo (prazo): só a vigência nova, sem itens; os textos vão sem os espaços das pontas', () => {
  const p = A.payloadDoAditivo(fAd({ tipo: 'prazo', identificacao: ' 1º Termo ', data_assinatura: ' 2026-11-20 ', observacao: ' ok ', vigencia_fim_nova: ' 2027-12-31 ', itens: { i1: { sentido: 'acrescimo', quantidade: '5' } } }), 'I1', [IT1]);
  assert.deepEqual(p, { instrumento_id: 'I1', tipo: 'prazo', identificacao: '1º Termo', data_assinatura: '2026-11-20', observacao: 'ok', vigencia_fim_nova: '2027-12-31' });
});
t('payloadDoAditivo (quantidade): a variação COM SINAL em texto canônico e o carimbo de cada item; sem a vigência; só as linhas digitadas, na ordem dos itens', () => {
  const f = fAd({ tipo: 'quantidade', itens: { i3: { sentido: 'supressao', quantidade: '2,5' }, i1: { sentido: 'acrescimo', quantidade: '5' }, i2: { sentido: 'acrescimo', quantidade: '' } }, vigencia_fim_nova: '2027-12-31' });
  const p = A.payloadDoAditivo(f, 'I1', [IT1, IT2, IT3]);
  assert.deepEqual(p, { instrumento_id: 'I1', tipo: 'quantidade', identificacao: '', data_assinatura: '', observacao: '', itens: [
    { item_id: 'i1', variacao: '5', item_atualizado_em: IT1.atualizado_em }, { item_id: 'i3', variacao: '-2.5', item_atualizado_em: IT3.atualizado_em }] });
  assert.equal('vigencia_fim_nova' in p, false);
});

// ── a edição: só os textos ──
t('edição do aditivo: o formulário parte do que está gravado (nulo vira vazio), só "mudou" quando alguém digita e só vão os três textos, sem as pontas', () => {
  const f = A.formDaEdicaoDoAditivo(ad({ identificacao: null, data_assinatura: '2026-11-20', observacao: 'x' }));
  assert.deepEqual(f, { identificacao: '', data_assinatura: '2026-11-20', observacao: 'x' });
  assert.equal(A.edicaoDoAditivoMudou(f, { ...f }), false); assert.equal(A.edicaoDoAditivoMudou(f, { ...f, observacao: 'y' }), true);
  assert.deepEqual(A.payloadDaEdicaoDoAditivo({ identificacao: ' T ', data_assinatura: '', observacao: ' o ' }), { identificacao: 'T', data_assinatura: '', observacao: 'o' });
  assert.equal(A.erroDaEdicaoDoAditivo({ identificacao: '', data_assinatura: '2026-12-31', observacao: '' }, HOJE), 'A data de assinatura do aditivo é no futuro. Confira o dia.');
  assert.equal(A.erroDaEdicaoDoAditivo({ identificacao: 'x'.repeat(121), data_assinatura: '', observacao: '' }, HOJE), 'A identificação do aditivo aceita até 120 letras.');
  assert.equal(A.erroDaEdicaoDoAditivo({ identificacao: 'a', data_assinatura: '', observacao: '' }, HOJE), '');
});

// ── cancelar ──
t('erroDoMotivoDoCancelamento (LA040): 5 letras ou mais, sem contar os espaços das pontas', () => {
  assert.equal(A.erroDoMotivoDoCancelamento(''), 'Diga o motivo do cancelamento (5 letras ou mais).');
  assert.equal(A.erroDoMotivoDoCancelamento('  abcd  '), 'Diga o motivo do cancelamento (5 letras ou mais).');
  assert.equal(A.erroDoMotivoDoCancelamento('abcde'), ''); assert.equal(A.erroDoMotivoDoCancelamento(' errado '), '');
});
const cc = (aditivos, instrumento, itens = [IT1, IT2, IT3], empenhos = []) => ({ aditivos, instrumento, itens, contas: contas(itens, empenhos) });
t('motivoQueNaoCancelaOAditivo (prazo, LA041 a LA043): só o último de prazo ativo, e só se a vigência da ata ainda é a que ele gravou', () => {
  const a1 = ad({ numero: 1, vigencia_fim_nova: '2027-12-31' }), a2 = ad({ numero: 2, vigencia_fim_anterior: '2027-12-31', vigencia_fim_nova: '2028-12-31' });
  assert.equal(A.motivoQueNaoCancelaOAditivo({ ...a1, situacao: 'cancelado' }, cc([a1], { vigencia_fim: '2027-12-31' })), 'Este aditivo já está cancelado.');
  assert.equal(A.motivoQueNaoCancelaOAditivo(a1, cc([a1, a2], { vigencia_fim: '2028-12-31' })), 'Há um aditivo de prazo mais novo (o aditivo 2) que parte da vigência deste. Cancele primeiro o mais novo.');
  assert.equal(A.motivoQueNaoCancelaOAditivo(a2, cc([a1, a2], { vigencia_fim: '2028-12-31' })), '');
  assert.equal(A.motivoQueNaoCancelaOAditivo(a1, cc([a1, { ...a2, situacao: 'cancelado' }], { vigencia_fim: '2027-12-31' })), '');
  assert.equal(A.motivoQueNaoCancelaOAditivo(a1, cc([a1, adQ({ numero: 2 })], { vigencia_fim: '2027-12-31' })), '');
  assert.equal(A.motivoQueNaoCancelaOAditivo(a2, cc([a1, a2], { vigencia_fim: '2029-06-30' })),
    'O fim da vigência da ata (30/06/2029) não é o que este aditivo gravou (31/12/2028). Confira o fim da vigência antes de cancelar.');
});
t('motivoQueNaoCancelaOAditivo (quantidade, LA044 e LA045): cancelar o acréscimo não pode deixar o item abaixo do empenhado nem zerado; cancelar a supressão devolve quantidade e nunca barra', () => {
  const itens = [item({ id: 'i1', quantidade_registrada: 150 }), item({ id: 'i3', ordem: 3, numero: '3', descricao: 'Placa', quantidade_registrada: 30 })];
  const acre = adQ({ numero: 1, linhas: [ln('i1', 50, 100, 150)] });
  const lim = (empenhada) => cc([acre], { vigencia_fim: '2026-12-31' }, itens, [emp({ linhas: [linhaE('i1', empenhada)] })]);
  assert.equal(A.motivoQueNaoCancelaOAditivo(acre, lim(120)), 'O Item 1 (Carreta) já tem 120 un empenhadas, então cancelar este acréscimo deixaria a quantidade registrada abaixo disso. Cancele antes o empenho que passa do que sobraria.');
  assert.equal(A.motivoQueNaoCancelaOAditivo(acre, lim(100)), ''); assert.equal(A.motivoQueNaoCancelaOAditivo(acre, lim(0)), '');
  const zera = adQ({ numero: 2, linhas: [ln('i3', 30, 0, 30)] });
  assert.equal(A.motivoQueNaoCancelaOAditivo(zera, cc([zera], { vigencia_fim: '2026-12-31' }, itens)), 'O Item 3 (Placa) ficaria com quantidade zero ou negativa se este aditivo fosse cancelado. Confira a quantidade registrada na aba Itens e saldo.');
  const supr = adQ({ numero: 3, linhas: [ln('i1', -40, 190, 150)] });
  assert.equal(A.motivoQueNaoCancelaOAditivo(supr, cc([supr], { vigencia_fim: '2026-12-31' }, itens, [emp({ linhas: [linhaE('i1', 150)] })])), '');
  // cancelar a supressão devolve quantidade ao item: nunca barra, nem se (por dado antigo) o item já estivesse com menos do que o empenhado
  const apertado = [item({ id: 'i1', quantidade_registrada: 100 })];
  const supr2 = adQ({ numero: 5, linhas: [ln('i1', -10, 110, 100)] });
  assert.equal(A.motivoQueNaoCancelaOAditivo(supr2, cc([supr2], { vigencia_fim: '2026-12-31' }, apertado, [emp({ linhas: [linhaE('i1', 130)] })])), '');
  const adesao = cc([acre], { vigencia_fim: '2026-12-31' }, itens, [emp({ forma: 'adesao', orgao: 'X', linhas: [linhaE('i1', 140)] })]);
  assert.equal(A.motivoQueNaoCancelaOAditivo(acre, adesao), '');
  const outroItem = adQ({ numero: 4, linhas: [ln('naoexiste', 5, 1, 6)] });
  assert.equal(A.motivoQueNaoCancelaOAditivo(outroItem, cc([outroItem], { vigencia_fim: '2026-12-31' }, itens)), '');
});

// ── as frases que a tela mostra ──
t('textoDaLinhaDoAditivo: "Item 3 (Placa): -3 un (5 → 2)"; item que sumiu da lista é dito, sem derrubar', () => {
  assert.equal(A.textoDaLinhaDoAditivo(ln('i3', -3, 5, 2), IT3), 'Item 3 (Placa): -3 un (5 → 2)');
  assert.equal(A.textoDaLinhaDoAditivo(ln('i2', 250.5, 1000, 1250.5), IT2), 'Item 2 (Cabo): +250,5 m (1.000 → 1.250,5)');
  assert.equal(A.textoDaLinhaDoAditivo(ln('x', 5, 1, 6), undefined), 'Item que não está mais na lista: +5 (1 → 6)');
});
t('resumoDoAditivo: a vigência de antes e a de depois, ou os itens com a variação (com "e mais N" acima do limite)', () => {
  assert.equal(A.resumoDoAditivo(ad(), []), 'Vigência: 31/12/2026 → 31/12/2027');
  const itens = [IT1, IT2, IT3, item({ id: 'i9', ordem: 9, numero: '9' })];
  assert.equal(A.resumoDoAditivo(adQ({ linhas: [ln('i1', 5, 100, 105), ln('i3', -3, 50, 47)] }), itens), '2 itens: item 1 +5, item 3 -3');
  assert.equal(A.resumoDoAditivo(adQ({ linhas: [ln('i1', 5, 100, 105)] }), itens), '1 item: item 1 +5');
  assert.equal(A.resumoDoAditivo(adQ({ linhas: [ln('i1', 1, 1, 2), ln('i2', 1, 1, 2), ln('i3', 1, 1, 2), ln('i9', 1, 1, 2)] }), itens), '4 itens: item 1 +1, item 2 +1, item 3 +1 e mais 1');
  assert.equal(A.resumoDoAditivo(adQ({ linhas: [ln('i1', 1, 1, 2), ln('i2', 1, 1, 2), ln('i3', 1, 1, 2), ln('i9', 1, 1, 2)] }), itens, 4), '4 itens: item 1 +1, item 2 +1, item 3 +1, item 9 +1');
  assert.equal(A.resumoDoAditivo(adQ({ linhas: [ln('fantasma', 2, 1, 3)] }), itens), '1 item: item ? +2');
});
t('textoDaEntradaDoAditivo: o que cada entrada do histórico do aditivo diz', () => {
  assert.equal(A.textoDaEntradaDoAditivo({ em: '', por: 'X', acao: 'criado' }), 'registrou o aditivo');
  assert.equal(A.textoDaEntradaDoAditivo({ em: '', por: 'X', acao: 'cancelado', motivo: 'digitado errado' }), 'cancelou o aditivo (digitado errado)');
  assert.equal(A.textoDaEntradaDoAditivo({ em: '', por: 'X', acao: 'cancelado' }), 'cancelou o aditivo (sem motivo informado)');
  assert.equal(A.textoDaEntradaDoAditivo({ em: '', por: 'X', acao: 'editado', campos: ['observação', 'identificação'] }), 'alterou: observação, identificação');
  assert.equal(A.textoDaEntradaDoAditivo({ em: '', por: 'X', acao: 'editado' }), 'alterou: dados');
});

// ── o que fazer com a tela quando o banco recusa ──
t('modoDeReleituraDoAditivo: a tela estava velha (atualiza sem fechar), o aditivo mudou (fecha e lê) ou o erro é do que foi digitado (nada)', () => {
  for (const c of ['LA035', 'LA036', 'LA052', 'LA042', 'LA043', 'LA044', 'LA045']) assert.equal(A.modoDeReleituraDoAditivo(c, c === 'LA036' || c === 'LA052'), 'atualizar', c);
  for (const c of ['LA001', 'LA002', 'LA003']) assert.equal(A.modoDeReleituraDoAditivo(c, true), 'fechar', c);
  for (const c of ['LA010', 'LA020', 'LA030', 'LA034', 'LA040', 'LA050']) assert.equal(A.modoDeReleituraDoAditivo(c, false), '', c);
  assert.equal(A.modoDeReleituraDoAditivo(undefined, false), ''); assert.equal(A.modoDeReleituraDoAditivo(undefined, true), 'fechar'); assert.equal(A.modoDeReleituraDoAditivo('LA999', true), 'fechar');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
