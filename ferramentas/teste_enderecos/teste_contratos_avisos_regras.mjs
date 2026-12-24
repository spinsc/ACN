// Prova as regras puras dos AVISOS das atas e dos contratos (L5, 01/12/2026): src/ContratosAvisos.ts (a configuração "Quando o sistema avisa": ler os dias que a pessoa digita, conferir com as mesmas frases do
// banco, montar só o que mudou, escrever o resumo e ler a resposta do banco), a parte do painel Avisos que fala de data (src/CalendarioAviso.ts: "Vence em 45 dias", "Pagamento atrasado", a chave do aviso)
// e o recado que abre a página da ata já na aba "Notas fiscais" (src/Rotas.ts). Sem abrir o sistema nem o banco. Confere também que a tela e o SQL da L5 concordam nos padrões, nos limites, nas frases
// de erro, nos códigos e nas chaves que a gravação aceita.
// Rodar: node teste_contratos_avisos_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const SQL = fileURLToPath(new URL('../../supabase/sql/licitacoes_instrumentos_l5.sql', import.meta.url));
// MODULO_*: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_avisos.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const carregar = (env, arquivo) => import(pathToFileURL(process.env[env] || `${RAIZ}/${arquivo}`).href);
const A = await carregar('MODULO_CONTRATOS_AVISOS', 'ContratosAvisos.ts');
const C = await carregar('MODULO_CALENDARIO_AVISO', 'CalendarioAviso.ts');
const R = await carregar('MODULO_ROTAS', 'Rotas.ts');

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const PADRAO = { vigencia_ativo: true, vigencia_dias: [60, 30, 7], entrega_ativo: true, entrega_dias: [15, 5], dias_apos: 15, sem_empenho_ativo: true, sem_empenho_dias: 60, pagamento_ativo: true, pagamento_tolerancia_dias: 0 };
const fP = (extra = {}) => ({ ...A.formDosAvisos(PADRAO), ...extra });
const UUID = '3b9f2c1e-7a44-4f0e-9d1a-0c5e6b7a8d90';
const EMP = '8a1d4e22-5b6c-4c3d-8e9f-1a2b3c4d5e6f';
const HOJE = '2026-12-01';
const sql = () => fs.readFileSync(SQL, 'utf8').replace(/\r\n/g, '\n');

// ── os dias, ditos e lidos ──
t('diasParaTexto: do jeito que se fala, em ordem decrescente, sem mexer na lista de origem', () => {
  assert.equal(A.diasParaTexto([60, 30, 7]), '60, 30 e 7');
  assert.equal(A.diasParaTexto([7, 60, 30]), '60, 30 e 7');
  assert.equal(A.diasParaTexto([15, 5]), '15 e 5');
  assert.equal(A.diasParaTexto([60]), '60');
  assert.equal(A.diasParaTexto([4, 3, 2, 1]), '4, 3, 2 e 1');
  assert.equal(A.diasParaTexto([]), '');
  const origem = [7, 60, 30]; A.diasParaTexto(origem);
  assert.deepEqual(origem, [7, 60, 30]);
});
t('lerDiasDoAviso: aceita vírgula, "e", espaço, ponto e vírgula e a palavra "dias", e devolve em ordem decrescente', () => {
  for (const [texto, esperado] of [
    ['60, 30 e 7', [60, 30, 7]], ['60 30 7', [60, 30, 7]], ['60;30;7', [60, 30, 7]], ['60,30,7', [60, 30, 7]], ['7, 30, 60', [60, 30, 7]], ['  15 e 5  ', [15, 5]],
    ['60 dias, 30 dias e 7 dias', [60, 30, 7]], ['60 DIAS, 30 Dias E 7 DIAS', [60, 30, 7]], ['15 E 5', [15, 5]], ['1 dia', [1]], ['007', [7]], ['365', [365]], ['7,5', [7, 5]], ['45', [45]], ['1 2 3 4', [4, 3, 2, 1]],
  ]) assert.deepEqual(A.lerDiasDoAviso(texto, 365, 'vigência'), { dias: esperado, erro: '' }, JSON.stringify(texto));
});
t('lerDiasDoAviso: a lista vazia, o excesso, o que não é número, o fora do limite e o repetido, com as frases do banco', () => {
  const v = (texto, max = 365, rotulo = 'vigência') => A.lerDiasDoAviso(texto, max, rotulo);
  const vazio = 'Diga pelo menos um dia para o aviso de vigência (por exemplo, 60, 30 e 7).';
  for (const x of ['', '   ', 'e', 'dias', ' e dias e ']) assert.deepEqual(v(x), { dias: [], erro: vazio }, JSON.stringify(x));
  assert.equal(v(undefined).erro, vazio); assert.equal(v(null).erro, vazio);
  assert.equal(v('1 2 3 4 5').erro, 'Use no máximo 4 dias para o aviso de vigência.');
  assert.equal(v('a b c d f').erro, 'Use no máximo 4 dias para o aviso de vigência.');   // a conta de quantos vem antes da conferência de cada um (a ordem do banco); o "e" sozinho é a palavra "e", não conta
  const numeros = 'Os dias do aviso de vigência são números inteiros (por exemplo, 60, 30 e 7).';
  for (const x of ['abc', '7.5', '-5', '1000', '1e2', '7x', '60, abc']) assert.equal(v(x).erro, numeros, JSON.stringify(x));
  assert.equal(v('0').erro, 'Os dias do aviso de vigência ficam entre 1 e 365.');
  assert.equal(v('366').erro, 'Os dias do aviso de vigência ficam entre 1 e 365.');
  assert.equal(v('181', 180, 'entrega').erro, 'Os dias do aviso de entrega ficam entre 1 e 180.');
  assert.equal(v('180', 180, 'entrega').erro, '');
  assert.equal(v('30, 30').erro, 'O dia 30 está repetido no aviso de vigência.');
  assert.equal(v('7 007').erro, 'O dia 7 está repetido no aviso de vigência.');
  assert.equal(v('30 abc 30').erro, numeros);   // o que não é número vem antes de o repetido ser notado: a mesma ordem do banco
  assert.equal(v('0 abc').erro, 'Os dias do aviso de vigência ficam entre 1 e 365.');
  assert.deepEqual(v('abc').dias, []);   // com erro nunca devolve dias pela metade
});
t('lerInteiroDoAviso: o número inteiro avulso e a frase do banco para o que não vale', () => {
  const li = (x, min = 0, max = 60, r = 'X') => A.lerInteiroDoAviso(x, min, max, r);
  assert.deepEqual(li('15'), { valor: 15, erro: '' });
  assert.equal(li('0').valor, 0); assert.equal(li('0').erro, '');   // zero vale e não é "vazio"
  assert.equal(li('60').valor, 60); assert.equal(li(' 7 ').valor, 7); assert.equal(li('15 dias').valor, 15); assert.equal(li('1 dia', 1, 365).valor, 1); assert.equal(li('007').valor, 7);
  for (const x of ['', ' ', '61', '1.5', '-1', 'abc', '1e2', '1000', undefined, null]) {
    const r = li(x); assert.equal(r.valor, null, JSON.stringify(x)); assert.equal(r.erro, 'X tem de ser um número inteiro entre 0 e 60.', JSON.stringify(x));
  }
  assert.equal(li('0', 1, 365, 'Y').erro, 'Y tem de ser um número inteiro entre 1 e 365.');
  assert.equal(li('366', 1, 365).valor, null); assert.equal(li('365', 1, 365).valor, 365);
});

// ── o formulário ──
t('formDosAvisos: os dias viram texto como se fala e os números viram texto', () => {
  assert.deepEqual(A.formDosAvisos(PADRAO), { vigencia_ativo: true, vigencia_dias: '60, 30 e 7', entrega_ativo: true, entrega_dias: '15 e 5', dias_apos: '15', sem_empenho_ativo: true, sem_empenho_dias: '60',
    pagamento_ativo: true, pagamento_tolerancia_dias: '0' });
  const f = A.formDosAvisos({ ...PADRAO, vigencia_ativo: false, vigencia_dias: [90], pagamento_ativo: false, pagamento_tolerancia_dias: 3 });
  assert.equal(f.vigencia_ativo, false); assert.equal(f.vigencia_dias, '90'); assert.equal(f.pagamento_ativo, false); assert.equal(f.pagamento_tolerancia_dias, '3');
});
t('erroDoFormDosAvisos: os padrões não têm erro e cada campo diz a frase do banco', () => {
  assert.equal(A.erroDoFormDosAvisos(fP()), '');
  assert.equal(A.erroDoFormDosAvisos(fP({ vigencia_dias: 'abc' })), 'Os dias do aviso de vigência são números inteiros (por exemplo, 60, 30 e 7).');
  assert.equal(A.erroDoFormDosAvisos(fP({ vigencia_dias: '366' })), 'Os dias do aviso de vigência ficam entre 1 e 365.');
  assert.equal(A.erroDoFormDosAvisos(fP({ entrega_dias: '' })), 'Diga pelo menos um dia para o aviso de entrega (por exemplo, 60, 30 e 7).');
  assert.equal(A.erroDoFormDosAvisos(fP({ entrega_dias: '181' })), 'Os dias do aviso de entrega ficam entre 1 e 180.');
  assert.equal(A.erroDoFormDosAvisos(fP({ entrega_dias: '5 5' })), 'O dia 5 está repetido no aviso de entrega.');
  assert.equal(A.erroDoFormDosAvisos(fP({ dias_apos: '61' })), 'A quantidade de dias de aviso depois da data tem de ser um número inteiro entre 0 e 60.');
  assert.equal(A.erroDoFormDosAvisos(fP({ dias_apos: '' })), 'A quantidade de dias de aviso depois da data tem de ser um número inteiro entre 0 e 60.');
  assert.equal(A.erroDoFormDosAvisos(fP({ sem_empenho_dias: '0' })), 'A quantidade de dias do aviso de ata sem empenho tem de ser um número inteiro entre 1 e 365.');
  assert.equal(A.erroDoFormDosAvisos(fP({ sem_empenho_dias: '366' })), 'A quantidade de dias do aviso de ata sem empenho tem de ser um número inteiro entre 1 e 365.');
  assert.equal(A.erroDoFormDosAvisos(fP({ pagamento_tolerancia_dias: '61' })), 'A tolerância do aviso de pagamento atrasado (em dias) tem de ser um número inteiro entre 0 e 60.');
  assert.equal(A.erroDoFormDosAvisos(fP({ dias_apos: '0', pagamento_tolerancia_dias: '0', sem_empenho_dias: '1' })), '');   // os limites de baixo valem
  assert.equal(A.erroDoFormDosAvisos(fP({ dias_apos: '60', pagamento_tolerancia_dias: '60', sem_empenho_dias: '365', vigencia_dias: '365', entrega_dias: '180' })), '');   // e os de cima
});
t('erroDoFormDosAvisos: a primeira falha na ordem do banco, e o aviso desligado também é conferido', () => {
  const tudoErrado = fP({ vigencia_dias: 'x', entrega_dias: 'x', dias_apos: 'x', sem_empenho_dias: 'x', pagamento_tolerancia_dias: 'x' });
  assert.match(A.erroDoFormDosAvisos(tudoErrado), /aviso de vigência/);
  assert.match(A.erroDoFormDosAvisos({ ...tudoErrado, vigencia_dias: '60' }), /aviso de entrega/);
  assert.match(A.erroDoFormDosAvisos({ ...tudoErrado, vigencia_dias: '60', entrega_dias: '5' }), /depois da data/);
  assert.match(A.erroDoFormDosAvisos({ ...tudoErrado, vigencia_dias: '60', entrega_dias: '5', dias_apos: '1' }), /ata sem empenho/);
  assert.match(A.erroDoFormDosAvisos({ ...tudoErrado, vigencia_dias: '60', entrega_dias: '5', dias_apos: '1', sem_empenho_dias: '9' }), /tolerância/);
  assert.notEqual(A.erroDoFormDosAvisos(fP({ vigencia_ativo: false, vigencia_dias: 'abc' })), '');   // o banco confere tudo o que vai, mesmo de um aviso desligado
  assert.notEqual(A.erroDoFormDosAvisos(fP({ pagamento_ativo: false, pagamento_tolerancia_dias: '99' })), '');
});

// ── só o que mudou ──
t('payloadDosAvisos: sem mudança não manda nada, e dias na outra ordem ou com a palavra "dias" não são mudança', () => {
  assert.deepEqual(A.payloadDosAvisos(fP(), PADRAO), {});
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_dias: '7, 30, 60' }), PADRAO), {});
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_dias: '60 dias, 30 dias e 7 dias', entrega_dias: '5 15' }), PADRAO), {});
  assert.deepEqual(A.payloadDosAvisos(fP({ dias_apos: '015' }), PADRAO), {});
});
t('payloadDosAvisos: cada campo mudado vai sozinho, com o tipo certo (números, listas de números, verdadeiro ou falso)', () => {
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_ativo: false }), PADRAO), { vigencia_ativo: false });
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_dias: '45, 15 e 3' }), PADRAO), { vigencia_dias: [45, 15, 3] });
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_dias: '3 15 45' }), PADRAO), { vigencia_dias: [45, 15, 3] });
  assert.deepEqual(A.payloadDosAvisos(fP({ vigencia_dias: '60 30' }), PADRAO), { vigencia_dias: [60, 30] });   // tirar um dia também é mudança
  assert.deepEqual(A.payloadDosAvisos(fP({ entrega_ativo: false }), PADRAO), { entrega_ativo: false });
  assert.deepEqual(A.payloadDosAvisos(fP({ entrega_dias: '10, 5 e 1' }), PADRAO), { entrega_dias: [10, 5, 1] });
  assert.deepEqual(A.payloadDosAvisos(fP({ dias_apos: '20' }), PADRAO), { dias_apos: 20 });
  assert.deepEqual(A.payloadDosAvisos(fP({ dias_apos: '0' }), PADRAO), { dias_apos: 0 });   // zero é um valor, não "nada mudou"
  assert.deepEqual(A.payloadDosAvisos(fP({ sem_empenho_ativo: false }), PADRAO), { sem_empenho_ativo: false });
  assert.deepEqual(A.payloadDosAvisos(fP({ sem_empenho_dias: '90' }), PADRAO), { sem_empenho_dias: 90 });
  assert.deepEqual(A.payloadDosAvisos(fP({ pagamento_ativo: false }), PADRAO), { pagamento_ativo: false });
  assert.deepEqual(A.payloadDosAvisos(fP({ pagamento_tolerancia_dias: '3' }), PADRAO), { pagamento_tolerancia_dias: 3 });
  for (const v of Object.values(A.payloadDosAvisos(fP({ dias_apos: '20', sem_empenho_dias: '90', pagamento_tolerancia_dias: '3' }), PADRAO))) assert.equal(typeof v, 'number');
});
t('payloadDosAvisos: as nove chaves juntas, nada além delas, e a configuração de origem fica como estava', () => {
  const origem = JSON.parse(JSON.stringify(PADRAO));
  const form = { vigencia_ativo: false, vigencia_dias: '90, 45', entrega_ativo: false, entrega_dias: '20', dias_apos: '30', sem_empenho_ativo: false, sem_empenho_dias: '120', pagamento_ativo: false, pagamento_tolerancia_dias: '5' };
  const p = A.payloadDosAvisos(form, origem);
  assert.deepEqual(p, { vigencia_ativo: false, vigencia_dias: [90, 45], entrega_ativo: false, entrega_dias: [20], dias_apos: 30, sem_empenho_ativo: false, sem_empenho_dias: 120, pagamento_ativo: false, pagamento_tolerancia_dias: 5 });
  assert.deepEqual(origem, PADRAO);
  const aceitas = [...sql().matchAll(/if d \? '([a-z_]+)' then/g)].map(m => m[1]).sort();
  assert.deepEqual(Object.keys(p).sort(), aceitas, 'as chaves que a tela manda precisam ser as que a função do banco aceita');
});
t('payloadDosAvisos: o formulário com erro nunca manda um valor inventado (lista vazia ou nulo, que o banco recusa)', () => {
  const p = A.payloadDosAvisos(fP({ vigencia_dias: 'abc', dias_apos: 'x' }), PADRAO);
  assert.deepEqual(p.vigencia_dias, []); assert.equal(p.dias_apos, null);
});
t('formDosAvisosMudou e formEstaNosPadroes', () => {
  const a = fP();
  assert.equal(A.formDosAvisosMudou(a, fP()), false);
  assert.equal(A.formDosAvisosMudou(fP({ vigencia_ativo: false }), a), true);
  assert.equal(A.formDosAvisosMudou(fP({ dias_apos: '16' }), a), true);
  assert.equal(A.formDosAvisosMudou(fP({ vigencia_dias: '60,30,7' }), a), true);   // compara o texto: já é mexer
  assert.equal(A.formEstaNosPadroes(fP()), true);
  assert.equal(A.formEstaNosPadroes(fP({ pagamento_tolerancia_dias: '1' })), false);
  assert.equal(A.formEstaNosPadroes(fP({ entrega_ativo: false })), false);
  assert.equal(A.formEstaNosPadroes(A.formDosAvisos({ ...PADRAO, vigencia_dias: [90] })), false);
});
t('modoDeReleituraDosAvisos: só a outra pessoa que ajustou antes (LC002) manda ler de novo', () => {
  assert.equal(A.modoDeReleituraDosAvisos('LC002', false), 'atualizar');
  assert.equal(A.modoDeReleituraDosAvisos(undefined, true), 'atualizar');
  for (const c of ['LC000', 'LC001', 'LC003', 'LC010', 'LC011', 'LC012', 'LC013', undefined]) assert.equal(A.modoDeReleituraDosAvisos(c, false), '', String(c));
  assert.equal(A.modoDeReleituraDosAvisos(undefined, undefined), '');
});

// ── o resumo ──
t('resumoDosAvisos: as quatro linhas, nesta ordem, com os dias de agora', () => {
  const l = A.resumoDosAvisos(PADRAO);
  assert.deepEqual(l.map(x => x.id), ['vigencia', 'entrega', 'sem_empenho', 'pagamento']);
  assert.deepEqual(l.map(x => x.titulo), ['Fim da vigência', 'Entrega dos empenhos', 'Sem nenhum empenho', 'Pagamento atrasado']);
  assert.ok(l.every(x => x.ativo));
  assert.equal(l[0].texto, 'Avisa 60, 30 e 7 dias antes do fim da vigência e continua por mais 15 dias depois do fim. Cada etapa tem o seu "Já cuidei".');
  assert.equal(l[1].texto, 'Avisa 15 e 5 dias antes da data limite de cada empenho que ainda deve item e continua por mais 15 dias depois dela.');
  assert.equal(l[2].texto, 'Avisa quando a ata ou o contrato em vigor chega a 60 dias do fim sem nenhum empenho registrado e continua por mais 15 dias depois do fim.');
  assert.equal(l[3].texto, 'Avisa quando uma nota fiscal fica sem pagamento depois do dia previsto (a partir do dia seguinte), num aviso só por ata ou contrato.');
});
t('resumoDosAvisos: o singular, o zero, a tolerância e o aviso desligado', () => {
  const l = A.resumoDosAvisos({ ...PADRAO, vigencia_dias: [1], entrega_dias: [1], dias_apos: 1, sem_empenho_dias: 1, pagamento_tolerancia_dias: 1 });
  assert.match(l[0].texto, /Avisa 1 dia antes do fim da vigência e continua por mais 1 dia depois do fim/);
  assert.match(l[1].texto, /Avisa 1 dia antes da data limite/); assert.match(l[1].texto, /por mais 1 dia depois dela/);
  assert.match(l[2].texto, /chega a 1 dia do fim/);
  assert.match(l[3].texto, /\(com 1 dia de tolerância\)/);
  const z = A.resumoDosAvisos({ ...PADRAO, dias_apos: 0, pagamento_tolerancia_dias: 3 });
  assert.match(z[0].texto, /\(não avisa depois do fim\)/); assert.match(z[1].texto, /\(não avisa depois dela\)/); assert.match(z[2].texto, /\(não avisa depois do fim\)/);
  assert.match(z[3].texto, /\(com 3 dias de tolerância\)/);
  const d = A.resumoDosAvisos({ ...PADRAO, vigencia_ativo: false, entrega_ativo: false, sem_empenho_ativo: false, pagamento_ativo: false });
  for (const x of d) { assert.equal(x.ativo, false); assert.equal(x.texto, 'Desligado: este aviso não é enviado.'); }
  const mista = A.resumoDosAvisos({ ...PADRAO, entrega_ativo: false });
  assert.deepEqual(mista.map(x => x.ativo), [true, false, true, true]);
});
t('o texto fixo diz quem recebe, onde aparece e que não leva valor; nenhuma frase do resumo fala em dinheiro', () => {
  assert.match(A.QUEM_RECEBE_OS_AVISOS, /perfil Licitações/); assert.match(A.QUEM_RECEBE_OS_AVISOS, /Gerente de Licitações/); assert.match(A.QUEM_RECEBE_OS_AVISOS, /responsável/);
  assert.match(A.QUEM_RECEBE_OS_AVISOS, /painel Avisos/); assert.match(A.QUEM_RECEBE_OS_AVISOS, /segunda a sexta às 8h/); assert.match(A.QUEM_RECEBE_OS_AVISOS, /não mostram valores em reais/);
  for (const x of A.resumoDosAvisos(PADRAO)) assert.doesNotMatch(x.texto, /R\$|reais|valor/i);
});

// ── a resposta do banco ──
const doBanco = (extra = {}) => ({ vigencia_ativo: true, vigencia_dias: [7, 60, 30], entrega_ativo: true, entrega_dias: [5, 15], dias_apos: 15, sem_empenho_ativo: true, sem_empenho_dias: 60,
  pagamento_ativo: true, pagamento_tolerancia_dias: 0, atualizado_por_nome: null, atualizado_em: '2026-12-01T17:00:00+00:00', ...extra });
t('normalizarConfigDosAvisos: lê a resposta do banco, põe os dias em ordem e nunca altera o que recebeu', () => {
  const entrada = doBanco();
  const c = A.normalizarConfigDosAvisos(entrada);
  assert.deepEqual(c, { ...PADRAO, atualizado_por_nome: null, atualizado_em: '2026-12-01T17:00:00+00:00' });
  assert.deepEqual(entrada.vigencia_dias, [7, 60, 30]);   // a lista de origem não é embaralhada
  assert.equal(A.normalizarConfigDosAvisos(doBanco({ atualizado_por_nome: 'Renata' })).atualizado_por_nome, 'Renata');
  assert.equal(A.normalizarConfigDosAvisos(doBanco({ atualizado_por_nome: '' })).atualizado_por_nome, null);
  assert.equal(A.normalizarConfigDosAvisos(doBanco({ vigencia_ativo: false, pagamento_tolerancia_dias: 0, dias_apos: 0 })).vigencia_ativo, false);
  assert.equal(A.normalizarConfigDosAvisos(doBanco({ dias_apos: 0 })).dias_apos, 0);   // zero é um número válido, não "ausente"
  assert.equal(A.normalizarConfigDosAvisos(doBanco({ atualizado_em: undefined })).atualizado_em, '');
});
t('normalizarConfigDosAvisos: resposta fora do formato vale como leitura incompleta, nunca como "tudo desligado"', () => {
  for (const x of [null, undefined, '', 0, [], 'texto']) assert.equal(A.normalizarConfigDosAvisos(x), null, JSON.stringify(x));
  for (const [campo, valor] of [
    ['vigencia_dias', undefined], ['vigencia_dias', []], ['vigencia_dias', null], ['vigencia_dias', '60'], ['vigencia_dias', [60, '30']], ['vigencia_dias', [60.5]], ['vigencia_dias', [60, null]],
    ['entrega_dias', undefined], ['entrega_dias', []], ['entrega_dias', [15, 'x']],
    ['dias_apos', undefined], ['dias_apos', null], ['dias_apos', '15'], ['dias_apos', 1.5],
    ['sem_empenho_dias', undefined], ['sem_empenho_dias', '60'], ['pagamento_tolerancia_dias', undefined], ['pagamento_tolerancia_dias', null],
    ['vigencia_ativo', undefined], ['vigencia_ativo', 'true'], ['entrega_ativo', 1], ['sem_empenho_ativo', null], ['pagamento_ativo', 'false'],
  ]) assert.equal(A.normalizarConfigDosAvisos(doBanco({ [campo]: valor })), null, `${campo} = ${JSON.stringify(valor)}`);
});

// ── o painel Avisos: a data e a situação ──
t('diasAteODia: dias de calendário entre duas datas, negativo se já passou, nulo se não é data', () => {
  assert.equal(C.diasAteODia(HOJE, HOJE), 0); assert.equal(C.diasAteODia(HOJE, '2026-12-02'), 1); assert.equal(C.diasAteODia(HOJE, '2026-11-30'), -1);
  assert.equal(C.diasAteODia(HOJE, '2027-01-30'), 60); assert.equal(C.diasAteODia('2028-02-28', '2028-03-01'), 2); assert.equal(C.diasAteODia('2027-02-28', '2027-03-01'), 1);
  assert.equal(C.diasAteODia('2026-10-24', '2026-10-26'), 2);   // a virada do horário de verão não muda a contagem de dias
  assert.equal(C.diasAteODia('2026-12-31', '2027-01-01'), 1);
  for (const [a, b] of [['', HOJE], [HOJE, ''], [HOJE, 'x'], ['x', HOJE], [HOJE, '2026-12'], [undefined, HOJE], [HOJE, null]]) assert.equal(C.diasAteODia(a, b), null, JSON.stringify([a, b]));
});
t('situacaoDoAvisoDoCalendario: a vigência chega antes da data e o selo diz quantos dias faltam', () => {
  const s = (dia, fonte = 'contrato_vigencia', etapa = '#60') => C.situacaoDoAvisoDoCalendario(`${fonte}:${UUID}${etapa}:${dia}`, HOJE);
  assert.deepEqual(s('2027-01-30'), { texto: 'Vence em 60 dias', tom: 'atencao' });
  assert.deepEqual(s('2026-12-31', 'contrato_vigencia', '#30'), { texto: 'Vence em 30 dias', tom: 'atencao' });
  assert.deepEqual(s('2026-12-08', 'contrato_vigencia', '#7'), { texto: 'Vence em 7 dias', tom: 'atencao' });
  assert.deepEqual(s('2026-12-02'), { texto: 'Vence amanhã', tom: 'atencao' });
  assert.deepEqual(s('2026-12-01'), { texto: 'Vence hoje', tom: 'atencao' });
  assert.deepEqual(s('2026-11-30'), { texto: 'Vigência vencida', tom: 'erro' });
  assert.deepEqual(s('2026-11-16'), { texto: 'Vigência vencida', tom: 'erro' });
});
t('situacaoDoAvisoDoCalendario: entrega, ata sem empenho e pagamento atrasado', () => {
  const e = (dia) => C.situacaoDoAvisoDoCalendario(`contrato_entrega:${UUID}#${EMP}#15:${dia}`, HOJE);
  assert.deepEqual(e('2026-12-16'), { texto: 'Vence em 15 dias', tom: 'atencao' });
  assert.deepEqual(e('2026-12-06'), { texto: 'Vence em 5 dias', tom: 'atencao' });
  assert.deepEqual(e('2026-12-01'), { texto: 'Vence hoje', tom: 'atencao' });
  assert.deepEqual(e('2026-11-25'), { texto: 'Entrega atrasada', tom: 'erro' });
  const se = (dia) => C.situacaoDoAvisoDoCalendario(`contrato_sem_empenho:${UUID}:${dia}`, HOJE);
  assert.deepEqual(se('2027-01-10'), { texto: 'Vence em 40 dias', tom: 'atencao' });
  assert.deepEqual(se('2026-11-20'), { texto: 'Vigência vencida', tom: 'erro' });
  for (const dia of ['2026-11-20', '2026-12-01', '2027-01-10']) assert.deepEqual(C.situacaoDoAvisoDoCalendario(`contrato_pagamento:${UUID}:${dia}`, HOJE), { texto: 'Pagamento atrasado', tom: 'erro' }, dia);
  assert.deepEqual(C.situacaoDoAvisoDoCalendario(`contrato_pagamento:${UUID}`, HOJE), { texto: 'Pagamento atrasado', tom: 'erro' });   // o pagamento nunca depende da data da chave
});
t('situacaoDoAvisoDoCalendario: as outras fontes seguem como sempre foram ("Data vencida" e "Vence hoje")', () => {
  for (const fonte of ['licitacao', 'crm_retorno', 'compra_entrega', 'demanda_avulsa', 'op_entrega', 'terceiro_servico', 'tarefa_financeiro']) {
    assert.deepEqual(C.situacaoDoAvisoDoCalendario(`${fonte}:${UUID}:2026-11-30`, HOJE), { texto: 'Data vencida', tom: 'erro' }, fonte);
    assert.deepEqual(C.situacaoDoAvisoDoCalendario(`${fonte}:${UUID}:2026-12-01`, HOJE), { texto: 'Vence hoje', tom: 'atencao' }, fonte);
  }
  assert.deepEqual(C.situacaoDoAvisoDoCalendario('licitacao:abc#disputa:2026-11-16', HOJE), { texto: 'Data vencida', tom: 'erro' });
});
t('situacaoDoAvisoDoCalendario: o certificado digital chega antes (60, 30 e 7 dias) e vencido diz "Certificado vencido" (Fiscal F2, 23/12/2026)', () => {
  const c = (dia, etapa = '#60') => C.situacaoDoAvisoDoCalendario(`certificado_vencimento:ACN${etapa}:${dia}`, HOJE);
  assert.deepEqual(c('2027-01-30'), { texto: 'Vence em 60 dias', tom: 'atencao' });
  assert.deepEqual(c('2026-12-31', '#30'), { texto: 'Vence em 30 dias', tom: 'atencao' });
  assert.deepEqual(c('2026-12-08', '#7'), { texto: 'Vence em 7 dias', tom: 'atencao' });
  assert.deepEqual(c('2026-12-01', '#7'), { texto: 'Vence hoje', tom: 'atencao' });
  assert.deepEqual(c('2026-11-30', '#7'), { texto: 'Certificado vencido', tom: 'erro' });
  assert.equal(C.rotuloDoAvisoDoCalendario('certificado_vencimento:ACN#60:2027-01-30'), 'Vencimento do certificado digital');
});
t('o resumo do dia do Financeiro (24/12/2026): vermelho com vencida ou saldo negativo, e o rótulo', () => {
  assert.deepEqual(C.situacaoDoAvisoDoCalendario('financeiro_resumo:alerta:2026-12-01', HOJE), { texto: 'Vencidas ou saldo negativo', tom: 'erro' });
  assert.deepEqual(C.situacaoDoAvisoDoCalendario('financeiro_resumo:dia:2026-12-01', HOJE), { texto: 'Contas a vencer', tom: 'atencao' });
  assert.equal(C.rotuloDoAvisoDoCalendario('financeiro_resumo:dia:2026-12-01'), 'Contas do dia (Financeiro)');
  assert.equal(C.alvoDoAvisoDoCalendario('financeiro_resumo:dia:2026-12-01'), null);
});
t('situacaoDoAvisoDoCalendario: chave sem data legível continua valendo como "Vence hoje" (o que o painel sempre fez)', () => {
  for (const chave of [null, undefined, '', 'licitacao:abc', 'ponto_dia:x', 'sem-dois-pontos']) assert.deepEqual(C.situacaoDoAvisoDoCalendario(chave, HOJE), { texto: 'Vence hoje', tom: 'atencao' }, String(chave));
  assert.deepEqual(C.situacaoDoAvisoDoCalendario(`contrato_vigencia:${UUID}#60:2027-01-30`, 'x'), { texto: 'Vence hoje', tom: 'atencao' });   // "hoje" ilegível não inventa dias
});
t('o alvo do aviso: o instrumento sai da chave (o que vem antes do "#"), e as duas fontes novas abrem a página', () => {
  assert.deepEqual(C.alvoDoAvisoDoCalendario(`contrato_vigencia:${UUID}#60:2027-01-30`), { contexto: 'contrato_vigencia', id: UUID });
  assert.deepEqual(C.alvoDoAvisoDoCalendario(`contrato_vigencia:${UUID}#7:2026-12-08`), { contexto: 'contrato_vigencia', id: UUID });
  assert.deepEqual(C.alvoDoAvisoDoCalendario(`contrato_entrega:${UUID}#${EMP}#5:2026-12-06`), { contexto: 'contrato_entrega', id: UUID });
  assert.deepEqual(C.alvoDoAvisoDoCalendario(`contrato_sem_empenho:${UUID}:2027-01-30`), { contexto: 'contrato_sem_empenho', id: UUID });
  assert.deepEqual(C.alvoDoAvisoDoCalendario(`contrato_pagamento:${UUID}:2026-11-20`), { contexto: 'contrato_pagamento', id: UUID });
  assert.equal(C.alvoDoAvisoDoCalendario('contrato_xpto:abc:2026-11-20'), null);
  assert.equal(C.alvoDoAvisoDoCalendario(null), null);
});
t('o rótulo do aviso no painel: as duas fontes novas têm nome próprio', () => {
  assert.equal(C.rotuloDoAvisoDoCalendario(`contrato_sem_empenho:${UUID}:2027-01-30`), 'Ata ou contrato sem empenho');
  assert.equal(C.rotuloDoAvisoDoCalendario(`contrato_pagamento:${UUID}:2026-11-20`), 'Pagamento de nota fiscal (ata ou contrato)');
  assert.equal(C.rotuloDoAvisoDoCalendario(`contrato_vigencia:${UUID}#60:2027-01-30`), 'Vigência de ata ou contrato');
  assert.equal(C.rotuloDoAvisoDoCalendario(`contrato_entrega:${UUID}#${EMP}#15:2026-12-16`), 'Entrega de empenho (ata ou contrato)');
  assert.equal(C.rotuloDoAvisoDoCalendario('contrato_nada:x:2026-11-20'), 'Data do calendário');
});
t('o dia da chave de um aviso por etapa é o do fim da vigência (o último pedaço)', () => {
  assert.equal(C.diaDoAvisoDoCalendario(`contrato_vigencia:${UUID}#60:2027-01-30`), '2027-01-30');
  assert.equal(C.diaDoAvisoDoCalendario(`contrato_entrega:${UUID}#${EMP}#15:2026-12-16`), '2026-12-16');
  assert.equal(C.diaDoAvisoDoCalendario(`contrato_sem_empenho:${UUID}:2027-01-30`), '2027-01-30');
  assert.equal(C.diaDoAvisoDoCalendario('licitacao:abc'), '');
});

// ── o recado que abre a página da ata ──
t('o aviso de pagamento atrasado abre a página já na aba "Notas fiscais", os de entrega e de ata sem empenho em "Empenhos e entregas" e o de vigência na aba de partida', () => {
  assert.deepEqual(R.registroDoRecado({ contexto: 'contrato_pagamento', contextoId: UUID }, 'licitacoes'), { tela: 'licitacoes', tipo: 'contrato', chave: UUID, dica: 'notas' });
  for (const contexto of ['contrato_entrega', 'contrato_sem_empenho']) {
    assert.deepEqual(R.registroDoRecado({ contexto, contextoId: UUID }, 'licitacoes'), { tela: 'licitacoes', tipo: 'contrato', chave: UUID, dica: 'empenhos' }, contexto);
  }
  const r = R.registroDoRecado({ contexto: 'contrato_vigencia', contextoId: UUID }, 'licitacoes');
  assert.deepEqual(r, { tela: 'licitacoes', tipo: 'contrato', chave: UUID });
  assert.equal('dica' in r, false);
});
t('o recado da ata só vale na tela das Licitações e com o código interno de verdade', () => {
  for (const contexto of ['contrato_pagamento', 'contrato_sem_empenho']) {
    assert.equal(R.registroDoRecado({ contexto, contextoId: UUID }, 'crm'), null, contexto);
    assert.equal(R.registroDoRecado({ contexto, contextoId: '1234' }, 'licitacoes'), null, contexto);
    assert.equal(R.registroDoRecado({ contexto, contextoId: '' }, 'licitacoes'), null, contexto);
  }
  assert.equal(R.registroDoRecado({ contexto: 'contrato_xpto', contextoId: UUID }, 'licitacoes'), null);
  assert.equal(R.registroDoRecado(null, 'licitacoes'), null);
});

// ── a tela e o banco concordam ──
t('os padrões da tela são os da tabela do banco', () => {
  const s = sql();
  assert.ok(s.includes("vigencia_dias integer[] not null default '{60,30,7}'"), 'os dias da vigência mudaram no SQL');
  assert.ok(s.includes("entrega_dias integer[] not null default '{15,5}'"), 'os dias da entrega mudaram no SQL');
  assert.ok(s.includes('dias_apos integer not null default 15'), 'os dias depois da data mudaram no SQL');
  assert.ok(s.includes('sem_empenho_dias integer not null default 60'), 'os dias do "sem empenho" mudaram no SQL');
  assert.ok(s.includes('pagamento_tolerancia_dias integer not null default 0'), 'a tolerância do pagamento mudou no SQL');
  for (const campo of ['vigencia_ativo', 'entrega_ativo', 'sem_empenho_ativo', 'pagamento_ativo']) assert.ok(s.includes(`${campo} boolean not null default true`), `o ${campo} nasce ligado no SQL`);
  assert.deepEqual(A.PADRAO_DOS_AVISOS, PADRAO);
});
t('os limites da tela são os do banco (4 dias, 1 a 365 e 1 a 180, 0 a 60, 1 a 365, 0 a 60)', () => {
  const s = sql();
  assert.ok(s.includes('check (public.licitacao_dias_validos(vigencia_dias, 365))'), 'o limite dos dias da vigência mudou no SQL');
  assert.ok(s.includes('check (public.licitacao_dias_validos(entrega_dias, 180))'), 'o limite dos dias da entrega mudou no SQL');
  assert.ok(s.includes('check (dias_apos between 0 and 60)'), 'o limite dos dias depois da data mudou no SQL');
  assert.ok(s.includes('check (sem_empenho_dias between 1 and 365)'), 'o limite do "sem empenho" mudou no SQL');
  assert.ok(s.includes('check (pagamento_tolerancia_dias between 0 and 60)'), 'o limite da tolerância mudou no SQL');
  assert.ok(s.includes('cardinality(a) between 1 and 4') && s.includes('jsonb_array_length(p) > 4'), 'o máximo de dias por aviso mudou no SQL');
  assert.ok(s.includes("(d->'vigencia_dias', 365, 'vigência')") && s.includes("(d->'entrega_dias', 180, 'entrega')"), 'os rótulos ou os máximos dos dias mudaram no SQL');
  assert.deepEqual(A.LIMITES_DOS_AVISOS, { maximoDeDias: 4, diasDaVigencia: 365, diasDaEntrega: 180, diasApos: { minimo: 0, maximo: 60 }, diasSemEmpenho: { minimo: 1, maximo: 365 }, tolerancia: { minimo: 0, maximo: 60 } });
});
t('as frases de erro da tela são as do banco (LC010 a LC012) e os nomes dos números também', () => {
  const s = sql();
  for (const trecho of [
    "'LC010|Diga pelo menos um dia para o aviso de ' || p_rotulo || ' (por exemplo, 60, 30 e 7).'", "'LC010|Use no máximo 4 dias para o aviso de ' || p_rotulo || '.'",
    "'LC011|Os dias do aviso de ' || p_rotulo || ' são números inteiros (por exemplo, 60, 30 e 7).'", "'LC011|Os dias do aviso de ' || p_rotulo || ' ficam entre 1 e ' || p_maximo || '.'",
    "'LC012|O dia ' || n || ' está repetido no aviso de ' || p_rotulo || '.'", "'LC011|' || p_rotulo || ' tem de ser um número inteiro entre ' || p_minimo || ' e ' || p_maximo || '.'",
    "'A quantidade de dias de aviso depois da data'", "'A quantidade de dias do aviso de ata sem empenho'", "'A tolerância do aviso de pagamento atrasado (em dias)'",
  ]) assert.ok(s.includes(trecho), `o SQL não tem a frase: ${trecho}`);
});
t('os códigos de erro e o que manda ler de novo (só o LC002) são os mesmos no banco e na tela', () => {
  const s = sql();
  for (const c of ['LC000', 'LC001', 'LC002', 'LC003', 'LC010', 'LC011', 'LC012', 'LC013']) assert.ok(s.includes(`'${c}`), `o SQL não tem o código ${c}`);
  assert.ok(s.includes("'reler', left(sqlerrm, 5) = 'LC002'"), 'o banco passou a mandar reler em outros códigos: reveja modoDeReleituraDosAvisos');
  assert.ok(s.includes("u.perfil in ('Admin', 'Gerente de Licitações')"), 'quem ajusta os avisos mudou no SQL: reveja o texto da tela');
});
t('o banco devolve o que a tela lê e só isso (sem o que é interno)', () => {
  const s = sql();
  assert.ok(s.includes("select to_jsonb(c) - 'unica' - 'anterior' - 'atualizado_por_nome_pessoa_id'"), 'a configuração que o banco devolve mudou: reveja normalizarConfigDosAvisos');
  assert.ok(s.includes("jsonb_build_object('ok', true, 'pode_ajustar', coalesce(v_pode, false), 'config', public.licitacao_alertas_config_json(c))"), 'a resposta da leitura mudou no SQL');
  assert.ok(s.includes("'ok', true, 'sem_mudanca', true, 'pode_ajustar', true, 'config'"), 'a resposta da gravação sem mudança mudou no SQL');
});
t('as fontes novas do aviso são as que a rotina das 8h cria (o nome e a chave)', () => {
  const s = sql();
  assert.ok(s.includes("'contrato_sem_empenho'::text, i.id::text, i.vigencia_fim"), 'a chave do aviso de ata sem empenho mudou no SQL');
  assert.ok(s.includes("'contrato_pagamento'::text, i.id::text, a.ultimo_previsto"), 'a chave do aviso de pagamento atrasado mudou no SQL');
  assert.ok(s.includes("'contrato_vigencia'::text, i.id::text || '#' || et.etapa, i.vigencia_fim"), 'a chave do aviso de vigência por etapa mudou no SQL');
  assert.ok(s.includes("'contrato_entrega'::text,\n         i.id::text || '#' || e.id::text || '#' || et.etapa,"), 'a chave do aviso de entrega por etapa mudou no SQL');
  assert.ok(s.includes("'Pagamento atrasado — '"), 'o título do aviso de pagamento mudou no SQL');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
