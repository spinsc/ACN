// Prova as regras puras das contas a pagar (src/ContasAPagar.ts, P1 e P2 de 10/12/2026), sem abrir o sistema e sem banco. Só títulos INVENTADOS.
// Rode da raiz: node ferramentas/teste_fiscal/teste_contas_a_pagar.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const C = await import(pathToFileURL(RAIZ + '/ContasAPagar.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

let seq = 0;
const bruto = (o = {}) => ({
  id: 'T' + (++seq), numero: 'TP-' + String(seq).padStart(5, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1,
  fornecedor_id: null, credor_nome: 'FORNECEDOR TESTE', credor_doc: '99999999000188', entre_empresas: false, nota_numero: 1000 + seq, nota_serie: 1, emissao_dia: '2026-12-01',
  vencimento: '2026-12-20', vencimento_original: '2026-12-20', vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, ajustado_em: null,
  cancelado_em: null, cancelado_motivo: null, cancelado_origem: null, criado_em: '2026-12-10T10:00:00Z', atualizado_em: '2026-12-10T10:00:00.123456+00:00', tipo_nota: 'revenda',
  pedidos: [], historico: null, nota: null, ...o,
});
const tit = (o = {}) => C.lerTitulo(bruto(o));
const HOJE = '2026-12-10';

// ── Ler a resposta ──
t('a resposta sem a lista de títulos não vale como "nenhum título"', () => { assert.equal(C.lerTitulos({}), null); assert.equal(C.lerTitulos(null), null); assert.equal(C.lerTitulos({ titulos: 'x' }), null); });
t('a lista vazia é lida como vazia (não como erro)', () => assert.deepEqual(C.lerTitulos({ titulos: [], hoje: HOJE, inicio: '2026-12-01' }), { titulos: [], hoje: HOJE, inicio: '2026-12-01', eu: null }));
t('um título sem valor ou sem vencimento invalida a leitura inteira', () => {
  assert.equal(C.lerTitulos({ titulos: [bruto(), bruto({ valor: null })] }), null);
  assert.equal(C.lerTitulos({ titulos: [bruto({ vencimento: 'x' })] }), null);
  assert.equal(C.lerTitulos({ titulos: [bruto({ origem: 'outra' })] }), null);
});
t('valor e números chegam como número mesmo vindo em texto', () => { const x = tit({ valor: '1234.56', nota_numero: '77' }); assert.equal(x.valor, 1234.56); assert.equal(x.nota_numero, 77); });
t('o vencimento com hora vira só o dia', () => assert.equal(tit({ vencimento: '2026-12-20T00:00:00' }).vencimento, '2026-12-20'));
t('"antes do início" que não vem do banco é calculado pela mesma data (01/12/2026)', () => {
  assert.equal(tit({ antes_do_inicio: undefined, vencimento: '2026-11-30' }).antes_do_inicio, true);
  assert.equal(tit({ antes_do_inicio: undefined, vencimento: '2026-12-01' }).antes_do_inicio, false);
});
t('pedidos sem id são descartados; histórico ausente fica nulo', () => { const x = tit({ pedidos: [{ id: 'P1', numero: 'PC-00001' }, { numero: 'x' }] }); assert.equal(x.pedidos.length, 1); assert.equal(x.historico, null); });

// ── Onde o título está ──
t('prazo: vencido, hoje, semana, mês, depois', () => {
  assert.equal(C.prazoDoTitulo(tit({ vencimento: '2026-12-09' }), HOJE), 'vencido');
  assert.equal(C.prazoDoTitulo(tit({ vencimento: HOJE }), HOJE), 'hoje');
  assert.equal(C.prazoDoTitulo(tit({ vencimento: '2026-12-17' }), HOJE), 'semana');
  assert.equal(C.prazoDoTitulo(tit({ vencimento: '2026-12-18' }), HOJE), 'mes');
  assert.equal(C.prazoDoTitulo(tit({ vencimento: '2027-01-09' }), HOJE), 'mes');
  assert.equal(C.prazoDoTitulo(tit({ vencimento: '2027-01-10' }), HOJE), 'depois');
});
t('cancelado e antes do início vencem a conta do prazo', () => {
  assert.equal(C.prazoDoTitulo(tit({ situacao: 'cancelado', vencimento: '2026-12-01' }), HOJE), 'cancelado');
  assert.equal(C.prazoDoTitulo(tit({ antes_do_inicio: true, vencimento: '2026-11-20' }), HOJE), 'antes');
});
t('selo: vencido e vence hoje em vermelho; a confirmar em vermelho', () => {
  assert.deepEqual(C.seloDoVencimento(tit({ vencimento: '2026-12-07' }), HOJE), { texto: 'Vencido há 3 dias', familia: 'erro' });
  assert.equal(C.seloDoVencimento(tit({ vencimento: '2026-12-09' }), HOJE).texto, 'Venceu ontem');
  assert.equal(C.seloDoVencimento(tit({ vencimento: HOJE }), HOJE).familia, 'erro');
  assert.deepEqual(C.seloDoVencimento(tit({ vencimento_a_confirmar: true }), HOJE), { texto: 'Vencimento a confirmar', familia: 'erro' });
  assert.equal(C.seloDoVencimento(tit({ vencimento: '2026-12-11' }), HOJE).texto, 'Vence amanhã');
});
t('selo do antes do início não é vermelho, nem com vencimento a confirmar', () => {
  const s = C.seloDoVencimento(tit({ antes_do_inicio: true, vencimento: '2026-11-05', vencimento_a_confirmar: true }), HOJE);
  assert.equal(s.familia, 'neutro'); assert.match(s.texto, /a confirmar/);
});

// ── Contas ──
const lista = () => [
  tit({ vencimento: '2026-12-01', valor: 100.10 }),                                  // vencido
  tit({ vencimento: HOJE, valor: 50 }),                                              // hoje
  tit({ vencimento: '2026-12-15', valor: 0.07 }),                                    // semana
  tit({ vencimento: '2026-12-15', valor: 1.1 }),                                     // semana
  tit({ vencimento: '2026-12-30', valor: 10, vencimento_a_confirmar: true }),        // mês, a confirmar
  tit({ vencimento: '2027-03-01', valor: 1000, empresa: 'DETECH' }),                 // depois, outra empresa
  tit({ vencimento: '2026-12-20', valor: 7, entre_empresas: true }),                 // entre as empresas
  tit({ vencimento: '2026-11-20', valor: 999, antes_do_inicio: true }),              // antes do início
  tit({ vencimento: '2026-12-20', valor: 888, situacao: 'cancelado', cancelado_em: 'x' }),
];
t('resumo em centavos: 0,07 + 1,10 é 1,17 (sem erro de vírgula)', () => { const r = C.resumoDosTitulos(lista(), HOJE, true); assert.equal(r.semana.centavos, 117); assert.equal(r.semana.qtd, 2); });
t('resumo: vencidos, hoje, 30 dias (com a semana), a confirmar, antes e cancelados', () => {
  const r = C.resumoDosTitulos(lista(), HOJE, true);
  assert.deepEqual(r.vencidos, { qtd: 1, centavos: 10010 });
  assert.deepEqual(r.hoje, { qtd: 1, centavos: 5000 });
  assert.equal(r.mes.qtd, 3); assert.equal(r.mes.centavos, 1117);
  assert.equal(r.confirmar, 1); assert.equal(r.antes, 1); assert.equal(r.cancelados, 1);
});
t('com "Todas", o que é entre as empresas fica fora dos números e do somado, mas no total da empresa', () => {
  const r = C.resumoDosTitulos(lista(), HOJE, true);
  assert.equal(r.mes.centavos, 1117);
  assert.deepEqual(r.entreEmpresas, { qtd: 1, centavos: 700 });
  assert.equal(r.somado.centavos, 10010 + 5000 + 117 + 1000 + 100000);
  assert.equal(r.porEmpresa.ACN.centavos, 10010 + 5000 + 117 + 1000 + 700);
  assert.equal(r.porEmpresa.DETECH.centavos, 100000);
});
t('escolhida uma empresa, o que é entre as empresas conta nos números', () => { const r = C.resumoDosTitulos(lista(), HOJE, false); assert.equal(r.mes.centavos, 1817); });
t('antes do início e cancelado ficam fora dos totais de empresa', () => { const r = C.resumoDosTitulos(lista(), HOJE, true); assert.equal(r.porEmpresa.ACN.qtd, 6); assert.equal(r.porEmpresa.DETECH.qtd, 1); });

// ── Filtro ──
t('"Em aberto" não mostra antes do início nem cancelado', () => assert.equal(C.filtrarTitulos(lista(), { ...C.FILTRO_DE_PARTIDA }, HOJE).length, 7));
t('cada "Mostrar" pega o que diz', () => {
  const l = lista(); const n = m => C.filtrarTitulos(l, { ...C.FILTRO_DE_PARTIDA, mostrar: m }, HOJE).length;
  assert.equal(n('vencidos'), 1); assert.equal(n('hoje'), 1); assert.equal(n('semana'), 2); assert.equal(n('mes'), 4); assert.equal(n('confirmar'), 1);
  assert.equal(n('antes'), 1); assert.equal(n('cancelados'), 1); assert.equal(n('todos'), 9);
});
t('"A confirmar" não traz o que está antes do início', () => assert.equal(C.filtrarTitulos([tit({ antes_do_inicio: true, vencimento: '2026-11-05', vencimento_a_confirmar: true })], { ...C.FILTRO_DE_PARTIDA, mostrar: 'confirmar' }, HOJE).length, 0));
t('período de vencimento inclui as duas pontas', () => assert.equal(C.filtrarTitulos(lista(), { ...C.FILTRO_DE_PARTIDA, de: '2026-12-15', ate: '2026-12-20' }, HOJE).length, 3));
t('busca por fornecedor sem acento, por CNPJ, pelo número da nota e pelo pedido', () => {
  const x = tit({ credor_nome: 'Ferragens São José', credor_doc: '12345678000190', nota_numero: 4567, pedidos: [{ id: 'P', numero: 'PC-00274' }] });
  for (const b of ['sao jose', 'SÃO', '12.345.678', '4567', '004567', 'pc-00274', x.numero.toLowerCase()]) assert.ok(C.tituloCombinaComABusca(x, b), b);
  assert.ok(!C.tituloCombinaComABusca(x, 'outro'));
});
t('ordem: abertos do vencimento mais antigo; no mesmo dia o maior valor; cancelados por último', () => {
  const l = C.ordenarTitulos([tit({ vencimento: '2026-12-20', valor: 1 }), tit({ situacao: 'cancelado', cancelado_em: '2026-12-01', vencimento: '2026-01-01' }), tit({ vencimento: '2026-12-20', valor: 9 }), tit({ vencimento: '2026-12-11' })]);
  assert.deepEqual(l.map(x => [x.vencimento, x.valor, x.situacao]), [['2026-12-11', 100, 'aberto'], ['2026-12-20', 9, 'aberto'], ['2026-12-20', 1, 'aberto'], ['2026-01-01', 100, 'cancelado']]);
});

// ── Textos ──
t('nome da nota e da parcela', () => {
  assert.equal(C.nomeDaNota({ nota_numero: 123, nota_serie: 2 }), 'NF 123/2');
  assert.equal(C.textoDaParcela({ origem: 'nota_parcela', parcela_n: 2, parcelas_total: 3, parcela_numero: '002' }), 'parcela 2 de 3 · nº 002');
  assert.equal(C.textoDaParcela({ origem: 'nota_parcela', parcela_n: 2, parcelas_total: 3, parcela_numero: '2' }), 'parcela 2 de 3');
  assert.equal(C.textoDaParcela({ origem: 'nota_sem_parcela', parcela_n: 0, parcelas_total: 1, parcela_numero: null }), 'nota sem parcela no XML');
  assert.equal(C.textoDaParcela({ origem: 'nota_dividida', parcela_n: 1, parcelas_total: 2, parcela_numero: null }), 'parcela 1 de 2 (dividida)');
});
t('tipo da nota sem classificação diz que não foi confirmado', () => { assert.equal(C.rotuloDoTipoDaNota(null), 'tipo ainda não confirmado'); assert.equal(C.rotuloDoTipoDaNota('uso_consumo'), 'Uso e consumo'); });
t('o cancelamento diz quem cancelou', () => {
  assert.match(C.textoDoCancelamento({ cancelado_origem: 'nota', cancelado_motivo: 'A nota foi cancelada na Fazenda.' }), /^Cancelado pelo sistema, por causa da nota: A nota/);
  assert.match(C.textoDoCancelamento({ cancelado_origem: 'pessoa', cancelado_motivo: 'pago no cartão' }), /^Cancelado por uma pessoa: pago/);
});

// ── O que a pessoa pode fazer ──
t('dividir só o título aberto da nota sem parcela', () => {
  assert.ok(C.podeDividir(tit({ origem: 'nota_sem_parcela' })));
  assert.ok(!C.podeDividir(tit({ origem: 'nota_parcela' })));
  assert.ok(!C.podeDividir(tit({ origem: 'nota_sem_parcela', situacao: 'cancelado', cancelado_em: 'x' })));
  assert.ok(!C.podeDividir(tit({ origem: 'nota_dividida' })));
});
t('reabrir só o que uma PESSOA cancelou', () => {
  assert.ok(C.podeReabrir(tit({ situacao: 'cancelado', cancelado_em: 'x', cancelado_origem: 'pessoa' })));
  assert.ok(!C.podeReabrir(tit({ situacao: 'cancelado', cancelado_em: 'x', cancelado_origem: 'nota' })));
  assert.ok(!C.podeReabrir(tit({ situacao: 'cancelado', cancelado_em: 'x', cancelado_origem: 'troca' })));
  assert.ok(!C.podeReabrir(tit()));
});
t('vencimento: confirmar o provisório não pede motivo; mudar o que veio da nota pede', () => {
  const prov = tit({ vencimento_a_confirmar: true, vencimento: '2026-12-01' });
  assert.equal(C.erroDoVencimento(prov, '2026-12-01', '', HOJE), '');
  assert.equal(C.erroDoVencimento(prov, '2026-12-15', '', HOJE), '');
  const certo = tit({ vencimento: '2026-12-20' });
  assert.match(C.erroDoVencimento(certo, '2026-12-22', 'abc', HOJE), /motivo/);
  assert.equal(C.erroDoVencimento(certo, '2026-12-22', 'boleto novo', HOJE), '');
  assert.match(C.erroDoVencimento(certo, '2026-12-20', 'boleto novo', HOJE), /Nada mudou/);
});
t('vencimento: dia que não existe, antes de 2020 ou mais de 5 anos à frente é recusado', () => {
  const x = tit({ vencimento_a_confirmar: true });
  for (const d of ['2026-02-30', '', '2019-12-31', '2032-12-31', '10/12/2026']) assert.match(C.erroDoVencimento(x, d, '', HOJE), /válido/, d);
  assert.equal(C.erroDoVencimento(x, '2031-12-01', '', HOJE), '');
});
t('parcelas iguais: a última leva o resto dos centavos e a soma fecha', () => {
  const p = C.parcelasIguais(10000, 3, '2026-12-15', 30);
  assert.deepEqual(p.map(x => x.valor), ['33.33', '33.33', '33.34']);
  assert.deepEqual(p.map(x => x.vencimento), ['2026-12-15', '2027-01-14', '2027-02-13']);
  assert.equal(C.erroDaDivisao(10000, p, HOJE), '');
});
t('o intervalo entre as parcelas é o pedido (15 dias)', () => assert.deepEqual(C.parcelasIguais(300, 3, '2026-12-20', 15).map(x => x.vencimento), ['2026-12-20', '2027-01-04', '2027-01-19']));
t('parcelas iguais atravessam o fim do mês e de fevereiro sem errar o dia', () => assert.deepEqual(C.parcelasIguais(200, 2, '2027-01-31', 30).map(x => x.vencimento), ['2027-01-31', '2027-03-02']));
t('dividir: 1 parcela ou mais de 36 é recusado', () => {
  assert.match(C.erroDaDivisao(100, [{ vencimento: '2026-12-20', valor: '1' }], HOJE), /2 a 36/);
  assert.match(C.erroDaDivisao(3700, Array.from({ length: 37 }, () => ({ vencimento: '2026-12-20', valor: '1' })), HOJE), /2 a 36/);
});
t('dividir: valor zero, negativo, vazio ou com três casas é recusado, com o número da parcela', () => {
  for (const v of ['0', '', '-1', '1.005', 'abc', '0.00']) assert.match(C.erroDaDivisao(200, [{ vencimento: '2026-12-20', valor: '1' }, { vencimento: '2026-12-21', valor: v }], HOJE), /^Parcela 2/, v);
});
t('dividir: soma diferente diz quanto falta ou sobra', () => {
  assert.match(C.erroDaDivisao(50000, [{ vencimento: '2026-12-20', valor: '200' }, { vencimento: '2027-01-20', valor: '200' }], HOJE), /faltam R\$\s?100,00/);
  assert.match(C.erroDaDivisao(50000, [{ vencimento: '2026-12-20', valor: '300' }, { vencimento: '2027-01-20', valor: '300' }], HOJE), /sobram R\$\s?100,00/);
  assert.equal(C.erroDaDivisao(50000, [{ vencimento: '2026-12-20', valor: '200.01' }, { vencimento: '2027-01-20', valor: '299.99' }], HOJE), '');
});
t('motivo de cancelar ou reabrir: 5 letras ou mais, sem contar os espaços das pontas', () => { assert.match(C.erroDoMotivo('  abc  ', 'cancelar'), /5 letras/); assert.equal(C.erroDoMotivo('pago no cartão', 'cancelar'), ''); });
t('tradução do erro: título que mudou ou sumiu pede reler; o resto não', () => {
  assert.deepEqual(C.traduzirErroDoTitulo('CP004', 'Este título mudou'), { texto: 'Este título mudou', reler: true });
  assert.equal(C.traduzirErroDoTitulo('CP003', '').reler, true);
  assert.equal(C.traduzirErroDoTitulo('CP013', 'motivo').reler, false);
  assert.equal(C.traduzirErroDoTitulo(null, '').texto, 'Não foi possível gravar. Tente de novo.');
});
t('datas: dias entre, somar dias e o dia que existe', () => {
  assert.equal(C.diasEntre('2026-12-10', '2026-12-01'), -9);
  assert.equal(C.somarDias('2026-12-31', 1), '2027-01-01');
  assert.ok(C.diaExiste('2028-02-29')); assert.ok(!C.diaExiste('2027-02-29')); assert.ok(!C.diaExiste('2026-12-1'));
  assert.equal(C.dataBR('2026-12-05'), '05/12/2026'); assert.equal(C.dataBR(null), '—');
});

// ═══ P2: programar, aprovar, travar e pagar ═══
const ADMIN = { admin: true, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-ADMIN' };
const GER = { admin: false, gerente: true, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-GER' };
const OUTRO = { admin: false, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-FIN' };
const CONTAS = [{ id: 'C-ACN', empresa: 'ACN', apelido: 'BB ACN', ativo: true }, { id: 'C-DET', empresa: 'DETECH', apelido: 'Sicredi DETECH', ativo: true }, { id: 'C-OFF', empresa: 'ACN', apelido: 'Antiga', ativo: false }];
const prog = (o = {}) => tit({ programado_para: '2026-12-15', programado_conta_id: 'C-ACN', programado_por_id: 'U-FIN', ...o });
const aprov = (o = {}) => prog({ aprovado_em: '2026-12-10T12:00:00Z', aprovado_por: 'Gerente', ...o });
const LINHA_FORA = { pedido_id: 'P1', numero_pedido: 'PC-00101', fornecedor: 'FORN', diferenca_pct: 10, tolerancia_pct: 2 };
const travado = (o = {}) => tit({ travado: true, trava: { linhas: [LINHA_FORA], liberada: false }, ...o });

t('lê os campos da P2 e o poder de quem lê; trava só vale se o banco disser', () => {
  const l = C.lerTitulos({ titulos: [bruto({ situacao: 'pago', pago_em: '2026-12-09', valor_pago: '100.5', comprovante: 'privado:contas-a-pagar/x/a.pdf' })], hoje: HOJE, eu: { admin: false, gerente: true, limite: '5000', perfis: ['G'], eu_id: 'U1' } });
  assert.equal(l.titulos[0].situacao, 'pago'); assert.equal(l.titulos[0].valor_pago, 100.5); assert.equal(l.titulos[0].travado, false);
  assert.deepEqual(l.eu, { admin: false, gerente: true, limite: 5000, perfis: ['G'], eu_id: 'U1' });
  assert.equal(C.lerTitulo(bruto({ travado: 'true' })).travado, false);
  assert.equal(C.lerPoder(null), null);
});
t('etapa: a pagar → programado → aprovado → pago; cancelado vence', () => {
  assert.equal(C.etapaDoTitulo(tit()), 'a_pagar'); assert.equal(C.etapaDoTitulo(prog()), 'programado'); assert.equal(C.etapaDoTitulo(aprov()), 'aprovado');
  assert.equal(C.etapaDoTitulo(aprov({ situacao: 'pago' })), 'pago'); assert.equal(C.etapaDoTitulo(aprov({ situacao: 'cancelado' })), 'cancelado');
});
t('o pago sai dos totais e dos vencidos; conta à parte', () => {
  const r = C.resumoDosTitulos([tit({ vencimento: '2026-12-05' }), tit({ vencimento: '2026-12-05', situacao: 'pago', pago_em: '2026-12-05' })], HOJE, true);
  assert.equal(r.vencidos.qtd, 1); assert.equal(r.pagos, 1); assert.equal(r.aberto.qtd, 1);
  assert.equal(C.prazoDoTitulo(tit({ situacao: 'pago', vencimento: '2026-12-01' }), HOJE), 'pago');
  assert.equal(C.seloDoVencimento(tit({ situacao: 'pago', pago_em: '2026-12-09' }), HOJE).familia, 'ok');
});
t('resumo: a aprovar, aprovados e travados', () => {
  const r = C.resumoDosTitulos([prog({ valor: 10 }), aprov({ valor: 20 }), travado(), tit()], HOJE, true);
  assert.equal(r.aAprovar.qtd, 1); assert.equal(r.aAprovar.centavos, 1000); assert.equal(r.aprovados.centavos, 2000); assert.equal(r.travados, 1);
});
t('filtros da P2: a aprovar, aprovados, travados, pagos; "em aberto" não traz o pago', () => {
  const lista = [tit(), prog(), aprov(), travado(), tit({ situacao: 'pago', pago_em: '2026-12-09' })];
  const f = m => C.filtrarTitulos(lista, { mostrar: m, busca: '', de: '', ate: '' }, HOJE).length;
  assert.equal(f('a_aprovar'), 1); assert.equal(f('aprovados'), 1); assert.equal(f('travados'), 1); assert.equal(f('pagos'), 1); assert.equal(f('abertos'), 4);
});
t('ordem: abertos, depois pagos (mais recente primeiro), depois cancelados', () => {
  const o = C.ordenarTitulos([tit({ situacao: 'cancelado', numero: 'C', cancelado_em: '2026-12-01' }), tit({ situacao: 'pago', numero: 'P1', pago_em: '2026-12-01' }), tit({ numero: 'A' }), tit({ situacao: 'pago', numero: 'P2', pago_em: '2026-12-08' })]);
  assert.deepEqual(o.map(x => x.numero), ['A', 'P2', 'P1', 'C']);
});
t('programar: só aberto, com vencimento confirmado, do início em diante e não aprovado', () => {
  assert.equal(C.podeProgramar(tit()), true); assert.equal(C.podeProgramar(prog()), true);
  assert.match(C.motivoQueNaoPrograma(tit({ vencimento_a_confirmar: true })), /Confirme o vencimento/);
  assert.match(C.motivoQueNaoPrograma(tit({ antes_do_inicio: true })), /antes de/);
  assert.match(C.motivoQueNaoPrograma(aprov()), /tire da programação/);
  assert.equal(C.podeProgramar(tit({ situacao: 'pago' })), false);
});
t('programar: o dia de hoje em diante e a conta ativa da mesma empresa', () => {
  assert.equal(C.erroDaProgramacao(tit(), '2026-12-15', 'C-ACN', CONTAS, HOJE), '');
  assert.match(C.erroDaProgramacao(tit(), '2026-12-09', 'C-ACN', CONTAS, HOJE), /de hoje em diante/);
  assert.match(C.erroDaProgramacao(tit(), '2026-12-15', 'C-DET', CONTAS, HOJE), /é da DETECH/);
  assert.match(C.erroDaProgramacao(tit(), '2026-12-15', 'C-OFF', CONTAS, HOJE), /ativa/);
  assert.match(C.erroDaProgramacao(tit(), '2026-12-15', '', CONTAS, HOJE), /ativa/);
  assert.deepEqual(C.contasDaEmpresa(CONTAS, 'ACN').map(c => c.id), ['C-ACN']);
  assert.equal(C.diaSugeridoParaProgramar(tit({ vencimento: '2026-12-05' }), HOJE), HOJE);
});
t('aprovar: Admin qualquer valor; gerente até a alçada; quem programou não aprova o próprio', () => {
  assert.equal(C.podeAprovar(prog({ valor: 99999 }), ADMIN), true);
  assert.equal(C.podeAprovar(prog({ valor: 5000 }), GER), true);
  assert.match(C.motivoQueNaoAprova(prog({ valor: 5000.01 }), GER), /alçada/);
  assert.match(C.motivoQueNaoAprova(prog({ programado_por_id: 'U-GER' }), GER), /programou/);
  assert.match(C.motivoQueNaoAprova(prog({ programado_por_id: 'U-ADMIN' }), ADMIN), /programou/);
  assert.match(C.motivoQueNaoAprova(prog(), OUTRO), /não aprova/);
  assert.match(C.motivoQueNaoAprova(prog(), null), /não aprova/);
});
t('aprovar: precisa estar programado, não aprovado e sem trava', () => {
  assert.match(C.motivoQueNaoAprova(tit(), ADMIN), /Programe/);
  assert.match(C.motivoQueNaoAprova(aprov(), ADMIN), /Já está aprovado/);
  assert.match(C.motivoQueNaoAprova(travado({ programado_para: '2026-12-15' }), ADMIN), /Travado/);
  assert.match(C.motivoQueNaoAprova(prog({ situacao: 'pago' }), ADMIN), /não está aberto/);
});
t('gerente sem alçada lida não aprova nada (alçada nula nunca libera)', () => assert.match(C.motivoQueNaoAprova(prog({ valor: 1 }), { ...GER, limite: null }), /alçada/));
t('desaprovar: Admin qualquer; gerente só dentro da alçada', () => {
  assert.equal(C.podeDesaprovar(aprov({ valor: 99999 }), ADMIN), true); assert.equal(C.podeDesaprovar(aprov({ valor: 6000 }), GER), false);
  assert.equal(C.podeDesaprovar(aprov({ valor: 10 }), GER), true); assert.equal(C.podeDesaprovar(prog(), ADMIN), false);
});
t('tirar da programação: só programado; pede motivo se já aprovado', () => {
  assert.equal(C.podeDesprogramar(prog()), true); assert.equal(C.podeDesprogramar(tit()), false);
  assert.equal(C.desprogramarPedeMotivo(prog()), false); assert.equal(C.desprogramarPedeMotivo(aprov()), true);
});
t('programado não se divide nem se cancela (tira da programação antes)', () => {
  assert.equal(C.podeCancelar(prog()), false); assert.equal(C.podeDividir(prog({ origem: 'nota_sem_parcela' })), false);
  assert.equal(C.podeDividir(tit({ origem: 'nota_sem_parcela' })), true);
});
t('liberar a trava: só travado, Admin ou gerente; pagar: aprovado e sem trava', () => {
  assert.equal(C.podeLiberar(travado(), ADMIN), true); assert.equal(C.podeLiberar(travado(), GER), true); assert.equal(C.podeLiberar(travado(), OUTRO), false); assert.equal(C.podeLiberar(tit(), ADMIN), false);
  assert.equal(C.podePagar(aprov()), true); assert.equal(C.podePagar(prog()), false); assert.equal(C.podePagar(aprov({ travado: true })), false);
});
t('estornar: só pago, Admin ou gerente', () => {
  assert.equal(C.podeEstornar(tit({ situacao: 'pago', pago_em: '2026-12-09' }), GER), true); assert.equal(C.podeEstornar(tit({ situacao: 'pago', pago_em: '2026-12-09' }), OUTRO), false);
  assert.equal(C.podeEstornar(aprov(), ADMIN), false);
});
t('selo da etapa: travado em vermelho; aprovado verde; a aprovar âmbar; a pagar sem selo', () => {
  assert.equal(C.seloDaEtapa(travado()).familia, 'erro'); assert.equal(C.seloDaEtapa(aprov()).familia, 'ok'); assert.equal(C.seloDaEtapa(prog()).familia, 'atencao');
  assert.equal(C.seloDaEtapa(tit()), null); assert.equal(C.seloDaEtapa(tit({ situacao: 'pago' })), null);
});
t('texto da trava diz o pedido, quanto e a tolerância', () => {
  assert.match(C.textoDaTrava(travado()), /10% acima do pedido PC-00101 \(FORN\), tolerância de 2%/);
  assert.match(C.textoDaTrava(tit({ travado: true, trava: { linhas: [{ ...LINHA_FORA, diferenca_pct: -3.5 }], liberada: false } })), /3,5% abaixo/);
  assert.equal(C.textoDaTrava(tit()), '');
});
const BX = (o = {}) => ({ pago_em: HOJE, conta_id: 'C-ACN', juros: '', multa: '', desconto: '', ...o });
const PDF = { name: 'comprovante.pdf', size: 1000, type: 'application/pdf' };
t('valor pago = valor + juros + multa − desconto (vazio = zero)', () => {
  assert.equal(C.valorPagoEmCentavos(tit({ valor: 100 }), BX()), 10000);
  assert.equal(C.valorPagoEmCentavos(tit({ valor: 100 }), BX({ juros: '1.5', multa: '2', desconto: '0.5' })), 10300);
  assert.equal(C.valorPagoEmCentavos(tit({ valor: 100 }), BX({ juros: '1.555' })), null);
  assert.equal(C.valorPagoEmCentavos(tit({ valor: 100 }), BX({ desconto: '-1' })), null);
});
t('baixa: só aprovado, sem trava, dia até hoje, conta da empresa, comprovante PDF ou imagem', () => {
  assert.equal(C.erroDaBaixa(aprov(), BX(), CONTAS, PDF, HOJE), '');
  assert.match(C.erroDaBaixa(prog(), BX(), CONTAS, PDF, HOJE), /não foi aprovado/);
  assert.match(C.erroDaBaixa(aprov({ travado: true }), BX(), CONTAS, PDF, HOJE), /travado/);
  assert.match(C.erroDaBaixa(aprov(), BX({ pago_em: '2026-12-11' }), CONTAS, PDF, HOJE), /até hoje/);
  assert.match(C.erroDaBaixa(aprov(), BX({ conta_id: 'C-DET' }), CONTAS, PDF, HOJE), /é da DETECH/);
  assert.match(C.erroDaBaixa(aprov(), BX(), CONTAS, null, HOJE), /Anexe o comprovante/);
  assert.match(C.erroDaBaixa(aprov(), BX(), CONTAS, { name: 'a.zip', size: 10, type: 'application/zip' }, HOJE), /PDF ou imagem/);
  assert.match(C.erroDaBaixa(aprov(), BX(), CONTAS, { ...PDF, size: 21 * 1024 * 1024 }, HOJE), /20 MB/);
  assert.match(C.erroDaBaixa(aprov({ valor: 10 }), BX({ desconto: '10' }), CONTAS, PDF, HOJE), /zero ou menos/);
  assert.match(C.erroDaBaixa(aprov(), BX({ juros: 'abc' }), CONTAS, PDF, HOJE), /Juros, multa e desconto/);
});
t('alçada: lê o histórico e confere valor, perfis e motivo', () => {
  const a = C.lerAlcada({ pode_mudar: true, historico: [{ id: 2, valor_limite: '5000', perfis: ['Gerente administrativo'], motivo: 'Decisão', definida_em: '2026-12-10', definida_por: 'Matheus' }] });
  assert.equal(a.pode_mudar, true); assert.equal(a.historico[0].valor_limite, 5000);
  assert.equal(C.lerAlcada({ historico: 'x' }), null); assert.equal(C.lerAlcada({ historico: [{ id: 'a' }] }), null);
  assert.equal(C.erroDaAlcada('5000', 'Gerente administrativo', 'mudança combinada'), '');
  assert.match(C.erroDaAlcada('', 'G', 'mudança combinada'), /valor/); assert.match(C.erroDaAlcada('5000', ' , ', 'mudança combinada'), /perfil/); assert.match(C.erroDaAlcada('5000', 'G', 'abc'), /5 letras/);
  assert.deepEqual(C.perfisDoTexto('A, B; A ,'), ['A', 'B']);
  assert.match(C.textoDaAlcada(GER), /Até R\$\s?5\.000,00 por título aprova Gerente administrativo/); assert.match(C.textoDaAlcada(null), /não foi lida/);
});
t('recusas que mostram a tela desatualizada pedem reler (P2)', () => {
  for (const c of ['CP024', 'CP032', 'CP050', 'CP057', 'CP060', 'CP061', 'CP064', 'CP065', 'CP068', 'CP071', 'CP080', 'CP081', 'CP082', 'CP090']) assert.equal(C.traduzirErroDoTitulo(c, 'x').reler, true, c);
  for (const c of ['CP053', 'CP058', 'CP066', 'CP067', 'CP085', 'CP086']) assert.equal(C.traduzirErroDoTitulo(c, 'x').reler, false, c);
});
t('soma dos marcados para aprovar', () => assert.deepEqual(C.somaDosTitulos([tit({ valor: 1.1 }), tit({ valor: 2.2 })]), { qtd: 2, centavos: 330 }));

console.log(`${ok} conferências OK${process.exitCode ? ' (com falhas acima)' : ''}`);
