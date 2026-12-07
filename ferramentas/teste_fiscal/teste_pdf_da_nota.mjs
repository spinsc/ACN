// As regras do PDF da nota emitida (07/12/2026): `node ferramentas/teste_fiscal/teste_pdf_da_nota.mjs`
import { numerosDaNota, notasInformadas, erroDoPdf, faltaDePdf, textoDaEmpresaDaNota, opTemANota, pdfDaNota, notasDaOpComPdf, MAXIMO_DO_PDF } from '../../src/FiscalNotaPdf.ts';

let ok = 0, falhas = 0;
const eq = (obtido, esperado, nome) => {
  if (JSON.stringify(obtido) === JSON.stringify(esperado)) ok++;
  else { falhas++; console.log('FALHA', nome, '→', JSON.stringify(obtido), 'esperado', JSON.stringify(esperado)); }
};

eq(numerosDaNota(' 11217 ', 'nfe'), ['11217'], 'um número');
eq(numerosDaNota('111 / 222 / 111', 'nfe'), ['111', '222'], 'remessas: números distintos');
eq(numerosDaNota('2026/45', 'nfe'), ['2026/45'], 'barra sem espaço faz parte do número');
eq(numerosDaNota('10 / 20', 'nfse'), ['10 / 20'], 'a NFS-e é um número só');
eq(numerosDaNota(null, 'nfe'), [], 'vazio');
eq(notasInformadas('11217', '1329'), [{ tipo: 'nfe', numero: '11217' }, { tipo: 'nfse', numero: '1329' }], 'as duas notas');
eq(notasInformadas('', '1329'), [{ tipo: 'nfse', numero: '1329' }], 'só serviço');

eq(erroDoPdf({ name: 'nota.pdf', size: 10, type: 'application/pdf' }), '', 'PDF serve');
eq(erroDoPdf({ name: 'NOTA.PDF', size: 10, type: '' }), '', 'extensão em maiúscula, sem tipo');
eq(erroDoPdf({ name: 'nota.xml', size: 10, type: 'text/xml' }), 'O arquivo da nota tem de ser um PDF.', 'XML não');
eq(erroDoPdf({ name: 'nota.pdf', size: 0, type: 'application/pdf' }), 'O arquivo está vazio.', 'vazio');
eq(erroDoPdf({ name: 'nota.pdf', size: MAXIMO_DO_PDF + 1, type: 'application/pdf' }), 'O PDF passa de 20 MB.', 'grande');
eq(erroDoPdf(null), 'Escolha o arquivo.', 'sem arquivo');

const duas = notasInformadas('11217', '1329');
eq(faltaDePdf(duas, () => false), 'Anexe o PDF da NF-e 11217 e da NFS-e 1329: sem o PDF a OP não é faturada.', 'faltam os dois');
eq(faltaDePdf(duas, k => k === 'nfe:11217'), 'Anexe o PDF da NFS-e 1329: sem o PDF a OP não é faturada.', 'falta o de serviço');
eq(faltaDePdf(duas, () => true), '', 'completo');
eq(faltaDePdf([], () => false), '', 'sem nota não falta PDF');

eq(textoDaEmpresaDaNota({ faturamento_empresa: 'ACN' }, 'nfe'), 'ACN', 'material');
eq(textoDaEmpresaDaNota({ faturamento_empresa: 'ACN' }, 'nfse'), 'ACN', 'serviço vazio = a mesma');
eq(textoDaEmpresaDaNota({ faturamento_empresa: 'ACN', faturamento_empresa_servico: 'DETECH' }, 'nfse'), 'DETECH', 'serviço por outra');
eq(textoDaEmpresaDaNota({ faturamento_empresa: 'ACN', faturamento_empresa_servico: 'DETECH' }, 'nfe'), 'ACN', 'material não muda');

const op = { id: 'a', numero_nf: '111 / 222', numero_nf_servico: '9' };
const linhas = [{ opl_id: 'a', tipo: 'nfe', numero: '222' }, { opl_id: 'b', tipo: 'nfe', numero: '111' }, { opl_id: 'a', tipo: 'nfse', numero: '8' }];
eq(opTemANota(op, { tipo: 'nfe', numero: '111' }), true, 'cita a remessa');
eq(opTemANota(op, { tipo: 'nfse', numero: '111' }), false, 'número de material não é de serviço');
eq(pdfDaNota(op, { tipo: 'nfe', numero: '111' }, linhas), null, 'PDF de outra OP não vale');
eq(notasDaOpComPdf(op, linhas).map(x => [x.nota.numero, !!x.pdf]), [['111', false], ['222', true], ['9', false]], 'PDF de número antigo (8) não aparece');

console.log(`${ok} conferências certas, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
