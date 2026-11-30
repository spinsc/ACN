// Prova as regras puras das atas e contratos das licitações (src/ContratosAtas.ts, L2, 30/11/2026) sem abrir o sistema nem o banco.
// Rodar: node teste_contratos_regras.mjs   (o Node lê o .ts direto; não precisa de build)
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_CONTRATOS_ATAS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const C = await import(pathToFileURL(process.env.MODULO_CONTRATOS_ATAS || (RAIZ + '/ContratosAtas.ts')).href);
const { diasEntre, diaExiste, dataBR, faixaDeVencimento, contarFaixas, contarVencendo, textoDosDias, familiaDaVigencia, erroDoFormulario, payloadDoFormulario, formDaLicitacao, formDoInstrumento,
  FORM_VAZIO, filtrarInstrumentos, FILTROS_PADRAO, ordenarInstrumentos, licitacoesACadastrar, instrumentosDaLicitacao, motivoQueTravaALicitacao, textoDoPrazoDeEntrega, numeroLimpo, fmtReais,
  nomeDoInstrumento, rotuloDoTipo, rotuloDaSituacao, familiaDaSituacao, formMudou, textoDeBusca, textoDaEntradaDoHistorico } = C;

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-11-30';
const inst = (extra = {}) => ({ id: 'i' + Math.random().toString(36).slice(2, 8), licitacao_id: 'L1', tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Prefeitura de Teste', esfera: 'municipal', aceita_adesao: false, empresa: 'ACN',
  data_assinatura: null, vigencia_inicio: null, vigencia_fim: '2027-06-30', prorrogavel: false, prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: null, fluxo_entrega: null,
  destino_cidade: null, destino_uf: null, destino_cep: null, limite_adesao_pct: null, limite_adesoes_total_x: null, situacao: 'em_vigor', responsavel_nome: null, observacao: null, historico: [],
  criado_por_nome: 'X', criado_em: '2026-10-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-10-01T10:00:00Z', ...extra });

// ── datas ──
t('diasEntre: mesmo dia = 0, o seguinte = 1, o anterior = -1', () => { assert.equal(diasEntre('2026-11-30', '2026-11-30'), 0); assert.equal(diasEntre('2026-11-30', '2026-12-01'), 1); assert.equal(diasEntre('2026-11-30', '2026-11-29'), -1); });
t('diasEntre: vira o mês, o ano e o bissexto sem erro de fuso', () => { assert.equal(diasEntre('2026-12-31', '2027-01-01'), 1); assert.equal(diasEntre('2028-02-28', '2028-03-01'), 2); assert.equal(diasEntre('2027-02-28', '2027-03-01'), 1); assert.equal(diasEntre('2026-01-01', '2027-01-01'), 365); });
t('diasEntre: o horário de verão (mudança de relógio) não vira dia a mais nem a menos', () => { assert.equal(diasEntre('2026-10-01', '2026-11-01'), 31); assert.equal(diasEntre('2026-03-01', '2026-04-01'), 31); assert.equal(diasEntre('2026-02-01', '2026-11-30'), 302); });
t('diasEntre: o que não é data vira null (nunca zero)', () => ['', null, undefined, '2026-11', '30/11/2026', 'abc', '2026-1-1'].forEach(x => { assert.equal(diasEntre(x, '2026-11-30'), null, String(x)); assert.equal(diasEntre('2026-11-30', x), null, String(x)); }));
t('diaExiste: 31/02 não existe, 29/02 só em bissexto, mês 13 não existe', () => { assert.equal(diaExiste('2026-02-31'), false); assert.equal(diaExiste('2026-02-29'), false); assert.equal(diaExiste('2028-02-29'), true); assert.equal(diaExiste('2026-13-01'), false); assert.equal(diaExiste('2026-00-10'), false); assert.equal(diaExiste('2026-04-31'), false); assert.equal(diaExiste('2026-04-30'), true); });
t('diaExiste: formato errado ou vazio não vale', () => ['', null, undefined, '2026-1-1', '01/01/2026', '2026-01-01T00:00:00'].forEach(x => assert.equal(diaExiste(x), false, String(x))));
t('dataBR: AAAA-MM-DD vira DD/MM/AAAA e o resto vira traço', () => { assert.equal(dataBR('2026-11-30'), '30/11/2026'); assert.equal(dataBR(''), '—'); assert.equal(dataBR(null), '—'); assert.equal(dataBR('x'), '—'); });

// ── as faixas de vencimento (a fronteira de cada uma) ──
const faixa = (fim, situacao = 'em_vigor') => faixaDeVencimento({ situacao, vigencia_fim: fim }, HOJE);
t('faixa: ontem já é vencido; hoje ainda vence (até 30)', () => { assert.equal(faixa('2026-11-29'), 'vencido'); assert.equal(faixa('2026-11-30'), 'ate30'); });
t('faixa: 30 dias é "até 30"; 31 é "31 a 60"', () => { assert.equal(faixa('2026-12-30'), 'ate30'); assert.equal(faixa('2026-12-31'), 'de31a60'); });
t('faixa: 60 dias é "31 a 60"; 61 é "61 a 90"', () => { assert.equal(faixa('2027-01-29'), 'de31a60'); assert.equal(faixa('2027-01-30'), 'de61a90'); });
t('faixa: 90 dias é "61 a 90"; 91 é "mais de 90"', () => { assert.equal(faixa('2027-02-28'), 'de61a90'); assert.equal(faixa('2027-03-01'), 'mais90'); });
t('faixa: só o que está "em vigor" tem faixa (suspenso e encerrado, não)', () => { assert.equal(faixa('2026-11-01', 'suspenso'), null); assert.equal(faixa('2026-11-01', 'encerrado'), null); });
t('faixa: data inválida não cai em faixa nenhuma', () => { assert.equal(faixa(''), null); assert.equal(faixa('xx'), null); });
t('contarFaixas e contarVencendo contam só o que está em vigor', () => {
  const lista = [inst({ vigencia_fim: '2026-11-20' }), inst({ vigencia_fim: '2026-12-10' }), inst({ vigencia_fim: '2026-12-31' }), inst({ vigencia_fim: '2027-03-30' }), inst({ vigencia_fim: '2026-11-01', situacao: 'encerrado' }), inst({ vigencia_fim: '2026-11-01', situacao: 'suspenso' })];
  assert.deepEqual(contarFaixas(lista, HOJE), { vencido: 1, ate30: 1, de31a60: 1, de61a90: 0, mais90: 1 });
  assert.equal(contarVencendo(lista, HOJE), 2);
  assert.equal(contarVencendo([], HOJE), 0);
});
t('textoDosDias: cada caso', () => { assert.equal(textoDosDias(null), 'sem data'); assert.equal(textoDosDias(0), 'vence hoje'); assert.equal(textoDosDias(1), 'vence amanhã'); assert.equal(textoDosDias(12), 'vence em 12 dias'); assert.equal(textoDosDias(-1), 'venceu ontem'); assert.equal(textoDosDias(-3), 'venceu há 3 dias'); });
t('familiaDaVigencia: vermelho para vencido e até 30; âmbar até 60; azul até 90; verde depois; neutro se não está em vigor', () => {
  const f = (fim, s) => familiaDaVigencia({ situacao: s || 'em_vigor', vigencia_fim: fim }, HOJE);
  assert.equal(f('2026-11-01'), 'erro'); assert.equal(f('2026-12-30'), 'erro'); assert.equal(f('2026-12-31'), 'atencao'); assert.equal(f('2027-01-30'), 'info'); assert.equal(f('2027-03-01'), 'ok'); assert.equal(f('2026-11-01', 'encerrado'), 'neutro');
});

// ── nomes e rótulos ──
t('nomeDoInstrumento e rótulos', () => { assert.equal(nomeDoInstrumento({ tipo: 'ata_srp', numero: '12/2026' }), 'Ata 12/2026'); assert.equal(nomeDoInstrumento({ tipo: 'contrato', numero: '45/2025' }), 'Contrato 45/2025'); assert.equal(rotuloDoTipo('ata_srp'), 'Ata de registro de preços'); assert.equal(rotuloDoTipo('x'), '—'); assert.equal(rotuloDaSituacao('em_vigor'), 'Em vigor'); assert.equal(familiaDaSituacao('suspenso'), 'atencao'); assert.equal(familiaDaSituacao('nada'), 'neutro'); });

// ── o formulário: cada recusa, na ordem em que o banco as daria ──
const bom = () => ({ ...FORM_VAZIO, tipo: 'contrato', numero: '45/2025', empresa: 'ACN', vigencia_fim: '2027-06-30' });
t('formulário válido não tem erro', () => assert.equal(erroDoFormulario(bom()), ''));
t('sem tipo', () => assert.match(erroDoFormulario({ ...bom(), tipo: '' }), /ata de registro de preços ou contrato/));
t('número em branco (só espaços)', () => assert.match(erroDoFormulario({ ...bom(), numero: '   ' }), /número/));
t('empresa fora de ACN e Detech', () => { assert.match(erroDoFormulario({ ...bom(), empresa: '' }), /ACN ou Detech/); assert.match(erroDoFormulario({ ...bom(), empresa: 'ACN e Detech' }), /ACN ou Detech/); });
t('fim da vigência obrigatório e que exista', () => { assert.match(erroDoFormulario({ ...bom(), vigencia_fim: '' }), /obrigatório/); assert.match(erroDoFormulario({ ...bom(), vigencia_fim: '2026-02-30' }), /não é uma data válida/); });
t('início e assinatura, quando digitados, precisam existir', () => { assert.match(erroDoFormulario({ ...bom(), vigencia_inicio: '2026-13-01' }), /início/); assert.match(erroDoFormulario({ ...bom(), data_assinatura: '2026-02-30' }), /assinatura/); });
t('o fim não pode ser antes do início (o mesmo dia vale)', () => { assert.match(erroDoFormulario({ ...bom(), vigencia_inicio: '2027-07-01' }), /antes do início/); assert.equal(erroDoFormulario({ ...bom(), vigencia_inicio: '2027-06-30' }), ''); });
t('UF: duas letras', () => { assert.match(erroDoFormulario({ ...bom(), destino_uf: 'SCC' }), /UF/); assert.match(erroDoFormulario({ ...bom(), destino_uf: 'S1' }), /UF/); assert.equal(erroDoFormulario({ ...bom(), destino_uf: 'sc' }), ''); });
t('prazo de entrega: inteiro de dias', () => { assert.match(erroDoFormulario({ ...bom(), prazo_entrega_dias: '12,5' }), /inteiro/); assert.match(erroDoFormulario({ ...bom(), prazo_entrega_dias: '-3' }), /inteiro/); assert.equal(erroDoFormulario({ ...bom(), prazo_entrega_dias: '30' }), ''); });
t('limites de adesão: nunca negativos nem texto; zero vale', () => { assert.match(erroDoFormulario({ ...bom(), limite_adesao_pct: '-1' }), /limite de adesão/); assert.match(erroDoFormulario({ ...bom(), limite_adesoes_total_x: 'abc' }), /vezes/); assert.equal(erroDoFormulario({ ...bom(), limite_adesao_pct: '0' }), ''); assert.equal(erroDoFormulario({ ...bom(), limite_adesao_pct: '50', limite_adesoes_total_x: '2' }), ''); });
t('valor global negativo é recusado; zero e vazio, não', () => { assert.match(erroDoFormulario({ ...bom(), valor_global: '-5' }), /valor global/i); assert.equal(erroDoFormulario({ ...bom(), valor_global: '0' }), ''); assert.equal(erroDoFormulario({ ...bom(), valor_global: '' }), ''); });

// ── o que vai ao banco ──
t('payload: aparado, UF em maiúscula, e a licitação só quando é cadastro novo', () => {
  const p = payloadDoFormulario({ ...bom(), numero: '  45/2025 ', destino_uf: 'sc', destino_cidade: ' Palhoça ' }, true, 'LIC-1');
  assert.equal(p.numero, '45/2025'); assert.equal(p.destino_uf, 'SC'); assert.equal(p.destino_cidade, 'Palhoça'); assert.equal(p.licitacao_id, 'LIC-1');
  assert.equal('licitacao_id' in payloadDoFormulario(bom(), true), false);
});
t('payload: o valor só vai se a pessoa vê valores (quem não vê nem sabe que existe)', () => { assert.equal('valor_global' in payloadDoFormulario({ ...bom(), valor_global: '100' }, false), false); assert.equal(payloadDoFormulario({ ...bom(), valor_global: ' 100 ' }, true).valor_global, '100'); });
t('payload: adesão só vale para ata', () => { assert.equal(payloadDoFormulario({ ...bom(), tipo: 'contrato', aceita_adesao: true }, true).aceita_adesao, false); assert.equal(payloadDoFormulario({ ...bom(), tipo: 'ata_srp', aceita_adesao: true }, true).aceita_adesao, true); });
t('payload: sem dias de prazo não vai a unidade', () => { assert.equal(payloadDoFormulario(bom(), true).prazo_entrega_unidade, ''); assert.equal(payloadDoFormulario({ ...bom(), prazo_entrega_dias: '10', prazo_entrega_unidade: 'uteis' }, true).prazo_entrega_unidade, 'uteis'); });
t('payload: campo apagado vai como texto vazio (o banco grava "sem valor")', () => { const p = payloadDoFormulario({ ...bom(), observacao: '   ' }, true); assert.equal(p.observacao, ''); assert.equal(p.destino_cep, ''); });
t('formDoInstrumento: ida e volta sem perder nada, e formMudou enxerga a diferença', () => {
  const i = inst({ numero: '9/2026', prazo_entrega_dias: 30, prazo_entrega_unidade: 'uteis', limite_adesao_pct: 50, valor_global: 1234.5, destino_uf: 'SC' });
  const f = formDoInstrumento(i);
  assert.equal(f.prazo_entrega_dias, '30'); assert.equal(f.limite_adesao_pct, '50'); assert.equal(f.valor_global, '1234.5'); assert.equal(f.destino_uf, 'SC');
  assert.equal(formMudou(f, formDoInstrumento(i)), false); assert.equal(formMudou(f, { ...f, numero: '10/2026' }), true);
  assert.equal(erroDoFormulario(f), '');
});

// ── o que a licitação passa ao instrumento novo ──
t('formDaLicitacao: o tipo vem do objeto (Registro de Preços = ata; Contrato = contrato; o resto, a pessoa escolhe)', () => { assert.equal(formDaLicitacao({ tipo_objeto: 'Registro de Preços' }).tipo, 'ata_srp'); assert.equal(formDaLicitacao({ tipo_objeto: 'Contrato' }).tipo, 'contrato'); assert.equal(formDaLicitacao({ tipo_objeto: null }).tipo, ''); assert.equal(formDaLicitacao({ tipo_objeto: 'Outro' }).tipo, ''); });
t('formDaLicitacao: "ACN e Detech" não diz qual empresa fatura, então fica em branco', () => { assert.equal(formDaLicitacao({ faturamento_empresa: 'ACN' }).empresa, 'ACN'); assert.equal(formDaLicitacao({ faturamento_empresa: 'Detech' }).empresa, 'Detech'); assert.equal(formDaLicitacao({ faturamento_empresa: 'ACN e Detech' }).empresa, ''); assert.equal(formDaLicitacao({}).empresa, ''); });
t('formDaLicitacao: o órgão vem do nome do projeto, o número NÃO vem (o "numero" da licitação é o título do processo)', () => {
  const f = formDaLicitacao({ numero: 'PE 58/2026 - PREF. BOITUVA - RÁDIOS', nome_projeto: 'PREF. BOITUVA - SECRETÁRIA DE TRÂNSITO (SP)', prazo_entrega: '30 dias após o empenho', fluxo_entrega: 'envio_material', destino_cidade: 'Boituva', destino_uf: 'SP', destino_cep: '18550-000' });
  assert.equal(f.numero, ''); assert.equal(f.orgao_gerenciador, 'PREF. BOITUVA - SECRETÁRIA DE TRÂNSITO (SP)');
  assert.equal(f.prazo_entrega_regra, '30 dias após o empenho'); assert.equal(f.prazo_entrega_dias, ''); assert.equal(f.fluxo_entrega, 'envio_material'); assert.equal(f.destino_cidade, 'Boituva'); assert.equal(f.destino_uf, 'SP'); assert.equal(f.destino_cep, '18550-000');
  assert.equal(f.situacao, 'em_vigor'); assert.equal(f.vigencia_fim, '');   // o fim da vigência é sempre digitado
});
t('formDaLicitacao: licitação nula ou vazia não derruba', () => { assert.doesNotThrow(() => formDaLicitacao(null)); assert.doesNotThrow(() => formDaLicitacao(undefined)); assert.deepEqual(formDaLicitacao({}), { ...FORM_VAZIO }); });

// ── a lista: filtros, busca e ordem ──
const A = inst({ id: 'A', tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Município de Palhoça', vigencia_fim: '2026-12-10', empresa: 'ACN', licitacao_id: 'L1', criado_em: '2026-10-01T10:00:00Z' });
const B = inst({ id: 'B', tipo: 'contrato', numero: '45/2025', orgao_gerenciador: 'Secretaria Beta', vigencia_fim: '2026-11-20', empresa: 'Detech', licitacao_id: 'L2', criado_em: '2026-10-05T10:00:00Z' });
const E = inst({ id: 'E', tipo: 'contrato', numero: '002/2026', orgao_gerenciador: 'Município de Palhoça', vigencia_fim: '2026-08-01', situacao: 'encerrado', empresa: 'ACN', licitacao_id: 'L1', criado_em: '2026-09-01T10:00:00Z' });
const S = inst({ id: 'S', tipo: 'ata_srp', numero: '10/2026', orgao_gerenciador: 'Câmara Gama', vigencia_fim: '2027-05-01', situacao: 'suspenso', empresa: 'Detech', responsavel_nome: 'João da Silva', licitacao_id: 'L3', criado_em: '2026-10-10T10:00:00Z' });
const TODOS = [A, B, E, S];
const LIC = { L1: { numero: 'DL 05/2026 - PREF. DE PALHOÇA', nome_projeto: 'MUNICÍPIO DE PALHOÇA' }, L2: { numero: 'PE 58/2026 - BOITUVA', nome_projeto: 'PREF. BOITUVA' }, L3: { numero: 'PE 9/2026', nome_projeto: 'CÂMARA GAMA' } };
const ids = (l) => l.map(x => x.id).join('');
const fil = (f) => filtrarInstrumentos(TODOS, { ...FILTROS_PADRAO, ...f }, HOJE, LIC);
t('filtro padrão: o encerrado fica de fora, o suspenso aparece', () => assert.equal(ids(fil({})), 'ABS'));
t('situação "todas" mostra tudo; uma situação mostra só ela', () => { assert.equal(ids(fil({ situacao: 'todas' })), 'ABES'); assert.equal(ids(fil({ situacao: 'encerrado' })), 'E'); assert.equal(ids(fil({ situacao: 'suspenso' })), 'S'); assert.equal(ids(fil({ situacao: 'em_vigor' })), 'AB'); });
t('filtro por faixa (o suspenso e o encerrado nunca estão em faixa)', () => { assert.equal(ids(fil({ faixa: 'vencido' })), 'B'); assert.equal(ids(fil({ faixa: 'ate30' })), 'A'); assert.equal(ids(fil({ faixa: 'mais90' })), ''); assert.equal(ids(fil({ faixa: 'todas' })), 'ABS'); });
t('filtro por tipo e por empresa', () => { assert.equal(ids(fil({ tipo: 'ata_srp' })), 'AS'); assert.equal(ids(fil({ tipo: 'contrato', situacao: 'todas' })), 'BE'); assert.equal(ids(fil({ empresa: 'Detech' })), 'BS'); assert.equal(ids(fil({ empresa: 'ACN', situacao: 'todas' })), 'AE'); });
t('busca: sem acento, sem maiúscula, achando pelo órgão do instrumento', () => { assert.equal(ids(fil({ busca: 'MUNICIPIO palhoca' })), 'A'); assert.equal(ids(fil({ busca: 'palhoça', situacao: 'todas' })), 'AE'); assert.equal(ids(fil({ busca: 'secretaria BETA' })), 'B'); });
t('busca: todos os termos precisam casar (E, não OU)', () => { assert.equal(ids(fil({ busca: 'palhoca beta' })), ''); assert.equal(ids(fil({ busca: '   ' })), 'ABS'); });
t('busca: pelo número do instrumento, pelo responsável e pelo texto da licitação de origem', () => { assert.equal(ids(fil({ busca: '45/2025' })), 'B'); assert.equal(ids(fil({ busca: 'joao silva' })), 'S'); assert.equal(ids(fil({ busca: 'boituva' })), 'B'); assert.equal(ids(fil({ busca: 'ata de registro' })), 'AS'); });
t('busca: a licitação que não está na lista não derruba (sem o texto dela)', () => assert.doesNotThrow(() => filtrarInstrumentos(TODOS, { ...FILTROS_PADRAO, busca: 'x' }, HOJE, {})));
t('filtros somam (faixa + tipo + busca)', () => assert.equal(ids(fil({ faixa: 'ate30', tipo: 'ata_srp', busca: 'palhoca' })), 'A'));
t('textoDeBusca não vaza acento nem maiúscula', () => assert.equal(textoDeBusca(A, LIC.L1), textoDeBusca(A, LIC.L1).toLowerCase()));
t('ordem "vence primeiro": quem está em vigor antes, por data; suspenso e encerrado no fim', () => assert.equal(ids(ordenarInstrumentos(TODOS, 'vencimento')), 'BAES'));
t('ordem por número entende números dentro do texto (2 antes de 10)', () => { const l = [inst({ id: 'x10', numero: '10/2026' }), inst({ id: 'x2', numero: '2/2026' }), inst({ id: 'x1', numero: '1/2026' })]; assert.equal(ids(ordenarInstrumentos(l, 'numero')), 'x1x2x10'); });
t('ordem por órgão e por cadastro mais recente', () => { assert.equal(ordenarInstrumentos(TODOS, 'orgao')[0].id, 'S'); assert.equal(ids(ordenarInstrumentos(TODOS, 'recentes')), 'SBAE'); });
t('ordenar não muda a lista de origem', () => { const copia = TODOS.map(x => x.id).join(''); ordenarInstrumentos(TODOS, 'vencimento'); ordenarInstrumentos(TODOS, 'numero'); assert.equal(TODOS.map(x => x.id).join(''), copia); });

// ── a fila "A cadastrar" e o bloqueio da licitação ──
t('A cadastrar: só a Vencida sem instrumento, a mais mexida primeiro', () => {
  const lics = [{ id: 'L1', status: 'Vencida', atualizado_em: '2026-11-01' }, { id: 'L2', status: 'Vencida', atualizado_em: '2026-11-20' }, { id: 'L3', status: 'Aberta', atualizado_em: '2026-11-29' }, { id: 'L4', status: 'Finalizada', atualizado_em: '2026-11-29' }, { id: 'L5', status: 'Vencida', atualizado_em: '2026-11-10' }, { id: 'L6', status: 'Perdida' }];
  assert.deepEqual(licitacoesACadastrar(lics, [{ licitacao_id: 'L1' }]).map(l => l.id), ['L2', 'L5']);
  assert.deepEqual(licitacoesACadastrar(lics, []).map(l => l.id), ['L2', 'L5', 'L1']);
  assert.deepEqual(licitacoesACadastrar([], []), []);
});
t('A cadastrar: vários instrumentos da mesma licitação não a trazem de volta', () => assert.deepEqual(licitacoesACadastrar([{ id: 'L1', status: 'Vencida' }], [{ licitacao_id: 'L1' }, { licitacao_id: 'L1' }]), []));
t('instrumentosDaLicitacao filtra pelo código da licitação', () => assert.equal(ids(instrumentosDaLicitacao(TODOS, 'L1')), 'AE'));
t('motivoQueTravaALicitacao: nenhum = livre; um e vários, no singular e no plural', () => { assert.equal(motivoQueTravaALicitacao(0), ''); assert.match(motivoQueTravaALicitacao(1), /1 ata ou contrato cadastrado\./); assert.match(motivoQueTravaALicitacao(3), /3 atas ou contratos cadastrados/); });

// ── o resto dos textos ──
t('textoDoPrazoDeEntrega', () => { assert.equal(textoDoPrazoDeEntrega({ prazo_entrega_dias: 30, prazo_entrega_unidade: 'corridos', prazo_entrega_regra: 'após o empenho' }), '30 dias corridos · após o empenho'); assert.equal(textoDoPrazoDeEntrega({ prazo_entrega_dias: 1, prazo_entrega_unidade: 'uteis', prazo_entrega_regra: null }), '1 dia úteis'); assert.equal(textoDoPrazoDeEntrega({ prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: '  ' }), '—'); assert.equal(textoDoPrazoDeEntrega({ prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: 'a combinar' }), 'a combinar'); });
t('numeroLimpo e fmtReais', () => { assert.equal(numeroLimpo('30.00'), '30'); assert.equal(numeroLimpo(12.5), '12,5'); assert.equal(numeroLimpo(null), '—'); assert.equal(numeroLimpo(''), '—'); assert.equal(fmtReais(null), '—'); assert.equal(fmtReais(undefined), '—'); assert.match(fmtReais(1000000.5), /R\$\s?1\.000\.000,50/); assert.match(fmtReais(0), /R\$\s?0,00/); });

// ── o histórico (L3a, 30/11/2026: os fatos dos itens e dos empenhos chegam já em frase, escrita pelo banco, sem dinheiro) ──
t('textoDaEntradaDoHistorico: cadastro, alteração com mudança de situação e o texto pronto que o banco escreve', () => {
  const h = (extra) => textoDaEntradaDoHistorico({ em: 'x', por: 'a', ...extra });
  assert.equal(h({ acao: 'criado' }), 'cadastrou o instrumento');
  assert.equal(h({ acao: 'editado', campos: ['vigência', 'responsável'] }), 'alterou: vigência, responsável');
  assert.equal(h({ acao: 'editado' }), 'alterou: dados');
  assert.equal(h({ acao: 'editado', campos: ['situação'], situacao_de: 'em_vigor', situacao_para: 'suspenso' }), 'alterou: situação (situação: Em vigor → Suspenso)');
  assert.equal(h({ acao: 'editado', campos: ['x'], situacao_de: 'em_vigor', situacao_para: 'em_vigor' }), 'alterou: x');
  assert.equal(h({ acao: 'empenho_registrado', texto: 'registrou o empenho NE1' }), 'registrou o empenho NE1');
  assert.equal(h({ acao: 'itens', texto: 'incluiu 3 itens' }), 'incluiu 3 itens');
  assert.equal(h({ acao: 'criado', texto: 'o texto pronto vence' }), 'o texto pronto vence');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
