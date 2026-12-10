// Prova as regras puras das contas a pagar (src/ContasAPagar.ts, P1 de 10/12/2026), sem abrir o sistema e sem banco. Só títulos INVENTADOS.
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
t('a lista vazia é lida como vazia (não como erro)', () => assert.deepEqual(C.lerTitulos({ titulos: [], hoje: HOJE, inicio: '2026-12-01' }), { titulos: [], hoje: HOJE, inicio: '2026-12-01' }));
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

console.log(`${ok} conferências OK${process.exitCode ? ' (com falhas acima)' : ''}`);
