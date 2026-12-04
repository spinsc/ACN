// Teste das regras puras de src/FiscalEntradaSat.ts (04/12/2026): a conferência das notas de entrada com a planilha que o SAT gera.
// Rode da raiz: node ferramentas/teste_fiscal/teste_entrada_sat.mjs    Os dados são inventados (nenhum fornecedor nem CNPJ real).
import assert from 'node:assert/strict';
import * as S from '../../src/FiscalEntradaSat.ts';

let n = 0;
const t = (nome, f) => { try { f(); n++; } catch (e) { console.log('FALHOU ' + nome + '\n  ' + (e && e.message)); process.exitCode = 1; } };

// ── ajudantes: chave de acesso com o dígito verificador certo ──
const dv = c43 => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(c43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
const chave = (cnpj, numero, serie = 1) => { const c = '42' + '2611' + cnpj + '55' + String(serie).padStart(3, '0') + String(numero).padStart(9, '0') + '1' + String(numero).padStart(8, '0'); return c + dv(c); };
const NOSSA = '11222333000181', OUTRA_NOSSA = '44555666000172', FORN_A = '55666777000109', FORN_B = '66777888000155';
const EMPRESAS = [{ cnpj: '11.222.333/0001-81', codigo: 'ACN' }, { cnpj: OUTRA_NOSSA, codigo: 'DETECH' }];
const linha = (o = {}) => ({
  PeriodoDeReferencia: '11/2026', ModeloDocumento: '55', Situacao: 'Autorizado', ChaveAcesso: chave(FORN_A, 100), DataEmissao: 46329, CnpjDoEmitente: FORN_A, NomeEmitente: 'Alfa Pecas Inventada Ltda', UfEmitente: 'sc',
  CnpjDoDestinatario: NOSSA, SerieDocumento: 1, NumeroDocumento: 100, ValorTotalNota: 1225.68, UltimoEventoDestinatario: 'Ciencia da Operacao', ...o,
});
const planilha = () => [
  linha(),
  linha({ ChaveAcesso: chave(FORN_A, 101), NumeroDocumento: 101, DataEmissao: 46332, ValorTotalNota: 300 }),
  linha({ ChaveAcesso: chave(FORN_B, 7), NumeroDocumento: 7, CnpjDoEmitente: FORN_B, NomeEmitente: 'Beta Tintas Inventada', DataEmissao: 46340, ValorTotalNota: 50.5 }),
  linha({ ChaveAcesso: chave(FORN_B, 8), NumeroDocumento: 8, CnpjDoEmitente: FORN_B, NomeEmitente: 'Beta Tintas Inventada', Situacao: 'Cancelado', DataEmissao: 46341, ValorTotalNota: 80, UltimoEventoDestinatario: 'Sem evento' }),
  linha({ ChaveAcesso: chave(FORN_B, 9), NumeroDocumento: 9, CnpjDoEmitente: FORN_B, NomeEmitente: 'Beta Tintas Inventada', Situacao: 'Cancelado', DataEmissao: 46342, ValorTotalNota: 90 }),
];

t('o dia: número de série do Excel, dd/mm/aa, dd/mm/aaaa e aaaa-mm-dd; o que não é dia volta vazio', () => {
  assert.equal(S.diaDoSat(46329), '2026-11-03');
  assert.equal(S.diaDoSat(46329.7), '2026-11-03');
  assert.equal(S.diaDoSat('03/11/26'), '2026-11-03');
  assert.equal(S.diaDoSat('3/11/2026'), '2026-11-03');
  assert.equal(S.diaDoSat('2026-11-03T10:00:00'), '2026-11-03');
  assert.equal(S.diaDoSat('31/02/2026'), '');
  assert.equal(S.diaDoSat(''), '');
  assert.equal(S.diaDoSat(12), '');
  assert.equal(S.diaDoSat('ontem'), '');
});
t('o valor: número, formato do SAT (1,225.68), formato brasileiro e sem milhar; vazio ou ilegível é nulo, nunca zero', () => {
  assert.equal(S.valorDoSat(1225.68), 1225.68);
  assert.equal(S.valorDoSat('1,225.68'), 1225.68);
  assert.equal(S.valorDoSat('189,490.00'), 189490);
  assert.equal(S.valorDoSat('1.225,68'), 1225.68);
  assert.equal(S.valorDoSat('1225.68'), 1225.68);
  assert.equal(S.valorDoSat('1225,68'), 1225.68);
  assert.equal(S.valorDoSat('R$ 30,25'), 30.25);
  assert.equal(S.valorDoSat('0.00'), 0);
  assert.equal(S.valorDoSat(''), null);
  assert.equal(S.valorDoSat('abc'), null);
  assert.equal(S.valorDoSat(null), null);
});
t('a relação é lida: chave, situação, dia, fornecedor, valor, período e destinatário', () => {
  const r = S.lerRelacaoDoSat(planilha());
  assert.equal(r.erro, null);
  assert.equal(r.notas.length, 5);
  assert.deepEqual(r.periodo, { de: '2026-11-03', ate: '2026-11-16' });
  assert.deepEqual(r.destinatarios, [NOSSA]);
  const a = r.notas[0];
  assert.equal(a.situacao, 'autorizada'); assert.equal(a.dia, '2026-11-03'); assert.equal(a.emitCnpj, FORN_A); assert.equal(a.emitUf, 'SC');
  assert.equal(a.numero, '100'); assert.equal(a.serie, '1'); assert.equal(a.valor, 1225.68); assert.equal(a.manifestacao, 'Ciencia da Operacao');
  assert.equal(r.notas[3].situacao, 'cancelada');
});
t('situação que não é "Autorizado" nem cancelamento nunca vale como autorizada', () => {
  const r = S.lerRelacaoDoSat([linha({ Situacao: 'Denegado' }), linha({ ChaveAcesso: chave(FORN_A, 2), Situacao: '' })]);
  assert.deepEqual(r.notas.map(x => x.situacao), ['outra', 'outra']);
});
t('planilha que não é a do SAT, vazia ou sem as colunas é recusada com o motivo', () => {
  assert.match(S.lerRelacaoDoSat([]).erro, /vazia/);
  assert.match(S.lerRelacaoDoSat([{ Nome: 'x', Valor: 1 }]).erro, /ChaveAcesso/);
  assert.match(S.lerRelacaoDoSat([{ ChaveAcesso: chave(FORN_A, 1), Situacao: 'Autorizado' }]).erro, /CnpjDoEmitente/);
  assert.match(S.lerRelacaoDoSat([linha({ ChaveAcesso: '123' })]).erro, /chave de acesso válida/);
});
t('linha sem chave válida fica de fora e é contada; linha repetida conta uma vez; linha toda em branco não conta', () => {
  const errada = chave(FORN_A, 55).slice(0, 43) + ((Number(chave(FORN_A, 55)[43]) + 1) % 10);
  const r = S.lerRelacaoDoSat([...planilha(), linha({ ChaveAcesso: errada }), linha(), { ChaveAcesso: '', Situacao: '', CnpjDoEmitente: '', CnpjDoDestinatario: '' }]);
  assert.equal(r.notas.length, 5); assert.equal(r.semChave, 1); assert.equal(r.repetidas, 1);
});
t('a chave com pontuação ou espaço é entendida, e série e número saem da chave quando a coluna vem vazia', () => {
  const c = chave(FORN_A, 4321, 12);
  const r = S.lerRelacaoDoSat([linha({ ChaveAcesso: ' ' + c.replace(/(\d{4})/g, '$1 ') + ' ', SerieDocumento: '', NumeroDocumento: '' })]);
  assert.equal(r.notas[0].chave, c); assert.equal(r.notas[0].serie, '12'); assert.equal(r.notas[0].numero, '4321');
});
t('de quem é a relação: a empresa pelo CNPJ do destinatário, com ou sem pontuação no cadastro', () => {
  const d = S.empresaDaRelacao(S.lerRelacaoDoSat(planilha()), EMPRESAS);
  assert.equal(d.erro, null); assert.equal(d.empresa.codigo, 'ACN');
});
t('relação de outro CNPJ, de dois destinatários, das notas emitidas por nós ou sem as empresas lidas não serve', () => {
  assert.match(S.empresaDaRelacao(S.lerRelacaoDoSat([linha({ CnpjDoDestinatario: '99888777000166' })]), EMPRESAS).erro, /não é uma das empresas/);
  assert.match(S.empresaDaRelacao(S.lerRelacaoDoSat([linha(), linha({ ChaveAcesso: chave(FORN_A, 2), CnpjDoDestinatario: OUTRA_NOSSA })]), EMPRESAS).erro, /2 destinatários/);
  assert.match(S.empresaDaRelacao(S.lerRelacaoDoSat([linha({ ChaveAcesso: chave(NOSSA, 5), CnpjDoEmitente: NOSSA, CnpjDoDestinatario: '99888777000166' })]), EMPRESAS).erro, /EMITIDAS/);
  assert.match(S.empresaDaRelacao(S.lerRelacaoDoSat(planilha()), []).erro, /ler as empresas cadastradas/);
  assert.match(S.empresaDaRelacao(S.lerRelacaoDoSat([]), EMPRESAS).erro, /vazia/);
});

const relacao = S.lerRelacaoDoSat(planilha());
const guardadas = [
  { chave: chave(FORN_A, 100), empresa: 'ACN', emissao_dia: '2026-11-03', numero: 100, modelo: '55' },
  { chave: chave(FORN_B, 8), empresa: 'ACN', emissao_dia: '2026-11-15', numero: 8, modelo: '55' },   // cancelada na Fazenda, guardada como válida
  { chave: chave(FORN_B, 9), empresa: 'ACN', emissao_dia: '2026-11-16', numero: 9, modelo: '55' },   // cancelada na Fazenda e no sistema
  { chave: chave(FORN_A, 999), empresa: 'ACN', emissao_dia: '2026-11-10', numero: 999, modelo: '55', emitente_nome: 'Alfa' },   // guardada e fora da relação
  { chave: chave(FORN_A, 998), empresa: 'DETECH', emissao_dia: '2026-11-10', numero: 998, modelo: '55' },   // de outra empresa: não conta
  { chave: chave(FORN_A, 997), empresa: 'ACN', emissao_dia: '2026-12-01', numero: 997, modelo: '55' },      // fora do período: não conta
];
const canceladasNoSistema = new Set([chave(FORN_B, 9)]);

t('comparar: falta o XML, guardada, cancelada que vale no sistema e cancelada', () => {
  const l = S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, null);
  assert.deepEqual(l.map(x => x.estado), ['guardada', 'falta', 'falta', 'cancelada_vale', 'cancelada']);
  assert.deepEqual(l.map(x => x.temXml), [true, false, false, true, true]);
});
t('cancelada na Fazenda e sem XML guardado não é "falta": não há o que lançar', () => {
  const l = S.compararComOSat(relacao.notas, [], new Set(), null);
  assert.deepEqual(l.map(x => x.estado), ['falta', 'falta', 'falta', 'cancelada', 'cancelada']);
});
t('nota que não é autorizada nem cancelada nunca aparece como "falta o XML"', () => {
  const r = S.lerRelacaoDoSat([linha({ Situacao: 'Denegado' })]);
  assert.equal(S.compararComOSat(r.notas, [], new Set(), null)[0].estado, 'outra');
});
t('valor diferente: só com os dois valores conhecidos, comparados em centavos, e só em nota guardada', () => {
  const v = new Map([[chave(FORN_A, 100), 1225.68]]);
  assert.equal(S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, v)[0].valorDiverge, false);
  v.set(chave(FORN_A, 100), 1225.6800000001);
  assert.equal(S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, v)[0].valorDiverge, false);
  v.set(chave(FORN_A, 100), 1225.69);
  const l = S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, v);
  assert.equal(l[0].valorDiverge, true); assert.equal(l[0].valorGuardado, 1225.69);
  assert.equal(l[1].valorDiverge, false);                                                   // falta o XML: não há valor guardado
  v.set(chave(FORN_A, 100), null);
  assert.equal(S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, v)[0].valorDiverge, false);   // valor guardado desconhecido não é "diferente"
  assert.equal(S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, null)[0].valorDiverge, false);  // quem não vê valores não compara
});
t('os números do alto: contagens, soma do que falta em centavos e fornecedores', () => {
  const r = S.resumoDaConferencia(S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, new Map([[chave(FORN_A, 100), 1]])));
  assert.equal(r.naRelacao, 5); assert.equal(r.autorizadas, 3); assert.equal(r.canceladas, 2); assert.equal(r.outras, 0);
  assert.equal(r.guardadas, 1); assert.equal(r.faltam, 2); assert.equal(r.canceladasQueValem, 1); assert.equal(r.valoresDiferentes, 1);
  assert.equal(r.valorQueFalta, 350.5); assert.equal(r.fornecedoresQueFaltam, 2); assert.equal(r.faltamSemValor, 0);
});
t('a nota que falta e não tem valor na planilha fica fora da soma e é contada à parte', () => {
  const r = S.lerRelacaoDoSat([linha({ ValorTotalNota: '' }), linha({ ChaveAcesso: chave(FORN_A, 2), ValorTotalNota: 0.1 }), linha({ ChaveAcesso: chave(FORN_A, 3), ValorTotalNota: 0.2 })]);
  const s = S.resumoDaConferencia(S.compararComOSat(r.notas, [], new Set(), null));
  assert.equal(s.faltam, 3); assert.equal(s.faltamSemValor, 1); assert.equal(s.valorQueFalta, 0.3);
});
t('o que falta por fornecedor: quem deve mais notas vem primeiro; só entra o que falta', () => {
  const r = S.lerRelacaoDoSat([...planilha(), linha({ ChaveAcesso: chave(FORN_B, 10), CnpjDoEmitente: FORN_B, NomeEmitente: 'Beta Tintas Inventada', ValorTotalNota: 9.5 })]);
  const p = S.faltamPorFornecedor(S.compararComOSat(r.notas, guardadas, canceladasNoSistema, null));
  assert.deepEqual(p.map(x => [x.cnpj, x.notas, x.valor]), [[FORN_B, 2, 60], [FORN_A, 1, 300]]);
  const s = S.resumoDaConferencia(S.compararComOSat(r.notas, guardadas, canceladasNoSistema, null));
  assert.equal(s.faltam, 3); assert.equal(s.fornecedoresQueFaltam, 2);
  assert.equal(S.fraseDeQuemFalta(p), 'Beta Tintas Inventada (2), Alfa Pecas Inventada Ltda (1)');
  assert.equal(S.fraseDeQuemFalta(p, 1), 'Beta Tintas Inventada (2) e mais 1 fornecedor(es)');
  assert.equal(S.fraseDeQuemFalta([]), '');
});
t('guardadas fora da relação: só da mesma empresa, dentro do período e de modelo 55', () => {
  const dono = S.empresaDaRelacao(relacao, EMPRESAS).empresa;
  assert.deepEqual(S.guardadasForaDaRelacao(relacao, dono, guardadas).map(g => g.numero), [999]);
  assert.deepEqual(S.guardadasForaDaRelacao(relacao, dono, [{ chave: 'x', empresa: 'ACN', emissao_dia: '2026-11-10', modelo: '65' }]), []);
  assert.deepEqual(S.guardadasForaDaRelacao(relacao, null, guardadas), []);
});
t('o filtro: a tela abre no que falta; canceladas juntam as duas; "atenção" traz a cancelada que vale e o valor diferente', () => {
  const l = S.compararComOSat(relacao.notas, guardadas, canceladasNoSistema, new Map([[chave(FORN_A, 100), 1]]));
  assert.equal(S.FILTRO_VAZIO_DA_CONFERENCIA.estado, 'falta');
  const num = f => S.filtrarConferencia(l, { busca: '', ...f }).map(x => x.numero);
  assert.deepEqual(num({ estado: 'falta' }), ['101', '7']);
  assert.deepEqual(num({ estado: 'guardada' }), ['100']);
  assert.deepEqual(num({ estado: 'cancelada' }), ['8', '9']);
  assert.deepEqual(num({ estado: 'atencao' }), ['100', '8']);
  assert.deepEqual(num({ estado: 'todas' }), ['100', '101', '7', '8', '9']);
});
t('a busca: nome sem acento nem caixa, CNPJ, número e chave', () => {
  const l = S.compararComOSat(relacao.notas, [], new Set(), null);
  const num = busca => S.filtrarConferencia(l, { estado: 'todas', busca }).map(x => x.numero);
  assert.deepEqual(num('béta TINTAS'), ['7', '8', '9']);
  assert.deepEqual(num('55.666.777/0001-09'), ['100', '101']);
  assert.deepEqual(num('101'), ['101']);
  assert.deepEqual(num(chave(FORN_B, 7)), ['7']);
  assert.deepEqual(num('nada disso'), []);
});
t('os rótulos existem para todos os estados', () => {
  for (const e of ['falta', 'guardada', 'cancelada_vale', 'cancelada', 'outra']) assert.ok(S.ROTULO_DO_ESTADO[e]);
});

console.log(`${n} conferências passaram.`);
