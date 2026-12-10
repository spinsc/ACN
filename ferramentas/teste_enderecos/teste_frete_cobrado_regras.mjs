// As regras do frete cobrado somado ao valor da OP (09/12/2026): `node ferramentas/teste_enderecos/teste_frete_cobrado_regras.mjs`
import {
  lerPercentualDoFrete, erroDoPercentualDoFrete, opPedeRespostaDoFrete, freteCobradoDe, valorCongelado, composicaoDoValor,
  textoDaRespostaDoFrete, avisoDoFrete, erroDosValores, textoDoPercentual, valorSemFrete,
} from '../../src/FreteCobrado.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};

eq(lerPercentualDoFrete('30'), 30, 'percentual inteiro');
eq(lerPercentualDoFrete(' 12,5 '), 12.5, 'vírgula');
eq(lerPercentualDoFrete('abc'), 30, 'ilegível vale 30 (igual ao banco)');
eq(lerPercentualDoFrete(null), 30, 'sem configuração vale 30');
eq(lerPercentualDoFrete('1000'), 30, 'quatro dígitos é ilegível');
eq(erroDoPercentualDoFrete('40'), '', '40 serve');
eq(erroDoPercentualDoFrete('') !== '', true, 'vazio recusa');
eq(erroDoPercentualDoFrete('-5') !== '', true, 'negativo recusa');
eq(erroDoPercentualDoFrete('1,234') !== '', true, 'três casas recusa');
eq(textoDoPercentual(12.5), '12,5%', 'texto do percentual');

eq(opPedeRespostaDoFrete('Venda para Envio', ''), true, 'venda para envio pede a resposta');
eq(opPedeRespostaDoFrete('Transformação Veicular', 'envio_material'), true, 'envio de material pede');
eq(opPedeRespostaDoFrete('Transformação Veicular', 'adaptacao_matriz'), false, 'adaptação na matriz não tem frete');
eq(opPedeRespostaDoFrete('Transformação Veicular', ''), false, 'sem fluxo não pede');

eq(freteCobradoDe(100, 30), 130, '100 + 30%');
eq(freteCobradoDe(123.45, 30), 160.49, 'arredonda em centavos');
eq(freteCobradoDe(200, 0), 200, 'percentual zero');

eq(valorCongelado({ numero_nf: '123' }), true, 'nota emitida congela');
eq(valorCongelado({ numero_nf: '  ', status_geral: 'Aguarda Emissao NF' }), false, 'nota em branco não congela');
eq(valorCongelado({ data_emissao_nf: '2026-12-01' }), true, 'data da nota congela');
eq(valorCongelado({ status_geral: 'Cancelado' }), true, 'cancelada congela');
eq(valorCongelado({ status_geral: 'Aguardando Liberacao Comercial' }), false, 'liberação comercial não congela');

const c = composicaoDoValor({ valor_total: '1260', frete_cotado: '200', frete_markup_pct: '30', frete_cobrado: '260', atualizado_em: 'x' });
eq([c.total, c.venda, c.freteCotado, c.percentual, c.freteCobrado, c.carimbo], [1260, 1000, 200, 30, 260, 'x'], 'composição');
const vazio = composicaoDoValor(null);
eq([vazio.total, vazio.venda, vazio.freteCobrado, vazio.carimbo], [null, null, 0, null], 'sem linha de valores');

eq(textoDaRespostaDoFrete(true, 30).startsWith('Sim'), true, 'resposta sim');
eq(textoDaRespostaDoFrete(null, 30).startsWith('Ninguém'), true, 'sem resposta');
eq(avisoDoFrete(false, vazio, 0), '', 'não soma: nada a avisar');
eq(avisoDoFrete(true, vazio, 0).includes('ainda não foi cotado'), true, 'soma sem cotação avisa');
eq(avisoDoFrete(true, c, 1).includes('ainda está em cotação'), true, 'frete aberto avisa');
eq(avisoDoFrete(true, c, 0), '', 'cotado e fechado');

eq(erroDosValores(1000, 260, true), '', 'valores bons');
eq(erroDosValores(null, 0, false) !== '', true, 'venda vazia');
eq(erroDosValores(1000, 10, false) !== '', true, 'frete sem somar recusa (igual ao banco, LF003)');
eq(erroDosValores(-1, 0, true) !== '', true, 'venda negativa');

// 10/12/2026 (correção do Matheus): o frete cobrado soma no valor, mas NÃO entra em comissão
eq(valorSemFrete({ valor_total: 1260, frete_cobrado: 260 }), 1000, 'comissão: tira o frete cobrado');
eq(valorSemFrete({ valor_total: '1260.50', frete_cobrado: '260.25' }), 1000.25, 'comissão: valores em texto');
eq(valorSemFrete({ valor_total: 5000, frete_cobrado: null }), 5000, 'sem frete cobrado = o valor total');
eq(valorSemFrete({ valor_total: 5000 }), 5000, 'OP sem a coluna do frete (OS do SAC) = o valor total');
eq(valorSemFrete({ valor_total: null, frete_cobrado: 260 }), null, 'sem valor total = nulo, nunca zero ou negativo');
eq(valorSemFrete(null), null, 'sem OP = nulo');
eq(valorSemFrete({ valor_total: 'abc' }), null, 'valor ilegível = nulo');
// a conta do lote compara as unidades SEM o frete: a unidade com frete somado continua igual às irmãs
eq(new Set([{ valor_total: 46636.32, frete_cobrado: 0 }, { valor_total: 46896.32, frete_cobrado: 260 }].map(valorSemFrete)).size, 1, 'lote: unidades iguais sem o frete');

console.log(`${ok} conferências certas, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
