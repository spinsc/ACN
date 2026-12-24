import { describe, expect, it } from 'vitest';
import {
  acoesDaNota, avisoDeValor, erroDoMotivoDaNota, filtrarFila, lerFila, resumoDaFila, rotuloDaConta, traduzirErroDaNota, type NotaNaFila,
} from '../../NotasDeServicoAPagar';
import { familiaDaOrigem, filtrarTitulos, lerTitulo, nomeDoDocumento, outrasContasDoServico, textoDoCancelamento, type Titulo } from '../../ContasAPagar';

// Dados inventados.
const bruta = (mais: Record<string, unknown> = {}) => ({
  chave: '1'.repeat(50), situacao: 'segurada', motivo_segurada: 'Há conta.', numero: 93, emissao_dia: '2026-12-10', empresa: 'ACN', prestador_nome: 'PRESTADOR INVENTADO',
  prestador_doc: '33333333000133', cancelada: false, valor_servico: 1000, total_retencoes: 100, valor_liquido: 900, descricao: 'pintura', conta: null,
  contas: [{ id: 'c1', numero: 'TP-00001', origem: 'avulso', valor: 900, vencimento: '2026-12-20', situacao: 'aberto', pago_em: null, descricao: 'aluguel de máquina' }],
  pedidos: [{ numero: 'PT-00001', status: 'em_analise', valor: 900 }], ...mais,
});
const nota = (mais: Record<string, unknown> = {}): NotaNaFila => lerFila({ hoje: '2026-12-24', notas: [bruta(mais)] })!.notas[0];

describe('fila das notas de serviço', () => {
  it('lê a resposta do banco e recusa formato inesperado (nunca "fila vazia")', () => {
    expect(lerFila({ hoje: '2026-12-24', notas: [bruta()] })!.notas[0]).toMatchObject({ numero: 93, valor_liquido: 900, contas: [{ numero: 'TP-00001' }], pedidos: [{ numero: 'PT-00001' }] });
    expect(lerFila({ notas: [] })).toEqual({ hoje: null, notas: [] });
    expect(lerFila(null)).toBeNull();
    expect(lerFila({})).toBeNull();
    expect(lerFila({ notas: [bruta({ situacao: 'sumida' })] })).toBeNull();
    expect(lerFila({ notas: [bruta({ chave: '' })] })).toBeNull();
  });

  it('o que dá para fazer: cancelada só se dispensa; sem conta não se liga; ligada e dispensada se desfazem', () => {
    expect(acoesDaNota(nota())).toEqual({ ligar: true, criar: true, dispensar: true, desfazer: false });
    expect(acoesDaNota(nota({ cancelada: true }))).toEqual({ ligar: false, criar: false, dispensar: true, desfazer: false });
    expect(acoesDaNota(nota({ contas: [] }))).toEqual({ ligar: false, criar: true, dispensar: true, desfazer: false });
    expect(acoesDaNota(nota({ valor_liquido: 0 }))).toMatchObject({ criar: false });
    expect(acoesDaNota(nota({ situacao: 'ligada' }))).toEqual({ ligar: false, criar: false, dispensar: false, desfazer: true });
    expect(acoesDaNota(nota({ situacao: 'dispensada' }))).toEqual({ ligar: false, criar: false, dispensar: false, desfazer: true });
  });

  it('os números somam só as que esperam e não contam a cancelada', () => {
    const notas = [nota(), nota({ cancelada: true }), nota({ situacao: 'ligada' }), nota({ situacao: 'dispensada' }), nota({ valor_liquido: 0.1 }), nota({ valor_liquido: 0.2 })];
    expect(resumoDaFila(notas)).toEqual({ esperando: 4, centavosEsperando: 90030, ligadas: 1, dispensadas: 1 });
  });

  it('filtra por situação, empresa e busca', () => {
    const notas = [nota(), nota({ empresa: 'DETECH', numero: 7, prestador_nome: 'OUTRO' }), nota({ situacao: 'ligada', numero: 5 })];
    expect(filtrarFila(notas, 'esperando', '', 'todas').map(n => n.numero)).toEqual([93, 7]);
    expect(filtrarFila(notas, 'todas', '', 'DETECH').map(n => n.numero)).toEqual([7]);
    expect(filtrarFila(notas, 'ligadas', '', 'todas').map(n => n.numero)).toEqual([5]);
    expect(filtrarFila(notas, 'todas', 'outro', 'todas').map(n => n.numero)).toEqual([7]);
    expect(filtrarFila(notas, 'todas', '33.333.333', 'todas')).toHaveLength(3);
    expect(filtrarFila(notas, 'todas', 'TP-00001', 'todas')).toHaveLength(3);
    expect(filtrarFila(notas, 'todas', 'nada disso', 'todas')).toHaveLength(0);
  });

  it('avisa quando o valor da conta é outro e mostra a conta por extenso', () => {
    expect(avisoDeValor(nota(), { valor: 900 })).toBe('');
    expect(avisoDeValor(nota(), { valor: 899.99 })).toContain('diferente do líquido');
    expect(avisoDeValor(nota(), null)).toBe('');
    expect(rotuloDaConta(nota().contas[0]).replace(/\u00a0/g, ' ')).toBe('TP-00001 · R$ 900,00 · vence 20/12/2026 · conta lançada · aluguel de máquina');
    expect(rotuloDaConta({ ...nota().contas[0], situacao: 'pago', pago_em: '2026-12-11', descricao: null })).toContain('paga em 11/12/2026');
  });

  it('motivo curto não passa e o erro do banco chega em português', () => {
    expect(erroDoMotivoDaNota('  pago ')).not.toBe('');
    expect(erroDoMotivoDaNota('no cartão')).toBe('');
    expect(traduzirErroDaNota('NS014', 'A conta TP-1 é de outro fornecedor.')).toEqual({ texto: 'A conta TP-1 é de outro fornecedor.', reler: false });
    expect(traduzirErroDaNota('NS004', 'Outra pessoa mexeu.').reler).toBe(true);
    expect(traduzirErroDaNota('42501', 'permission denied').texto).toContain('Não foi possível gravar');
  });
});

const tituloBruto = (mais: Record<string, unknown> = {}) => ({
  id: 't1', numero: 'TP-00010', empresa: 'ACN', origem: 'nfse', chave: '1'.repeat(50), credor_nome: 'PRESTADOR INVENTADO', credor_doc: '33333333000133', nota_numero: 93,
  emissao_dia: '2026-12-10', vencimento: '2026-12-10', vencimento_a_confirmar: true, valor: 900, situacao: 'aberto', pedidos: [], ...mais,
});
const titulo = (mais: Record<string, unknown> = {}): Titulo => lerTitulo(tituloBruto(mais))!;

describe('título de nota de serviço', () => {
  it('é uma origem conhecida, com nome próprio, e traz a nota', () => {
    const t = titulo({ servico: { chave: 'x', numero: 93, valor_servico: 1000, total_retencoes: 100, ret_iss: 100, valor_liquido: 900 } });
    expect(familiaDaOrigem(t.origem)).toBe('servico');
    expect(nomeDoDocumento(t)).toBe('NFS-e 93');
    expect(t.servico).toMatchObject({ numero: 93, ret_iss: 100, valor_liquido: 900, cancelada: false });
    expect(titulo().servico).toBeNull();
    expect(textoDoCancelamento({ cancelado_origem: 'nota', cancelado_motivo: 'x', origem: 'nfse' })).toContain('da nota de serviço');
    expect(filtrarTitulos([t], { mostrar: 'todos', busca: '', de: '', ate: '', origem: 'servico' }, '2026-12-24')).toHaveLength(1);
    expect(filtrarTitulos([t], { mostrar: 'todos', busca: '', de: '', ate: '', origem: 'nota' }, '2026-12-24')).toHaveLength(0);
  });

  it('avisa a outra conta do mesmo prestador, dos dois lados, só quando uma das duas é nota de serviço', () => {
    const s = titulo();
    const avulsa = titulo({ id: 't2', numero: 'TP-00011', origem: 'avulso', chave: 'a', vencimento: '2027-02-08' });
    const longe = titulo({ id: 't3', numero: 'TP-00012', origem: 'terceiro', chave: 'b', vencimento: '2027-02-09' });
    const nfe = titulo({ id: 't4', numero: 'TP-00013', origem: 'nota_parcela', chave: 'c' });
    const cancelada = titulo({ id: 't5', numero: 'TP-00014', origem: 'avulso', chave: 'd', situacao: 'cancelado' });
    const outra = titulo({ id: 't6', numero: 'TP-00015', origem: 'avulso', chave: 'e', credor_doc: '44444444000144' });
    const todos = [s, avulsa, longe, nfe, cancelada, outra];
    expect(outrasContasDoServico(s, todos).map(t => t.numero)).toEqual(['TP-00011']);        // 60 dias entra, 61 não
    expect(outrasContasDoServico(avulsa, todos).map(t => t.numero)).toEqual(['TP-00010']);
    expect(outrasContasDoServico(nfe, todos)).toEqual([]);
    expect(outrasContasDoServico(titulo({ credor_doc: null }), todos)).toEqual([]);
    expect(outrasContasDoServico(cancelada, todos)).toEqual([]);
  });
});
