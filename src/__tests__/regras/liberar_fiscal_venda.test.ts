// "Usar em todas as OPs desta venda", no Liberar Fiscal (Onda 2 do PLANO_COMERCIAL.md). Dados inventados.
import { describe, it, expect } from 'vitest';
import { clienteDaVenda, clienteParaGravar, podeUsarNaVenda, aceitaOCliente, outrasDaVenda, listaCurta, type OpIrma } from '../../LiberarFiscalVenda';
import { formDaOp, mudancasDaConferencia } from '../../LiberarFiscal';

const form = { ...formDaOp({ id: 'x', opl: 'x' }), cliente_id: 'c1', cliente_nome: ' Cliente ZZ ', cliente_documento: '11.222.333/0001-81' };
const irma = (id: string, opl: string, extra: Partial<OpIrma> = {}): OpIrma => ({ id, opl, status_geral: 'Em Producao', ...extra });

describe('cliente para todas as OPs da venda', () => {
  it('leva cliente, nome e documento; o da nota só quando preenchido', () => {
    expect(clienteDaVenda(form)).toEqual({ cliente_id: 'c1', cliente_nome: ' Cliente ZZ ', cliente_documento: '11.222.333/0001-81' });
    expect(clienteDaVenda({ ...form, razao_social_faturamento: 'Outra ZZ', cnpj_faturamento: '11222333000181' }).razao_social_faturamento).toBe('Outra ZZ');
  });
  it('só se usa em todas com o nome escrito e um CPF/CNPJ válido', () => {
    expect(podeUsarNaVenda(form)).toBe(true);
    expect(podeUsarNaVenda({ ...form, cliente_documento: '' })).toBe(false);
    expect(podeUsarNaVenda({ ...form, cliente_documento: '11.222.333/0001-99' })).toBe(false);   // dígito errado
    expect(podeUsarNaVenda({ ...form, cliente_nome: '  ' })).toBe(false);
    expect(podeUsarNaVenda(undefined)).toBe(false);
  });
  it('grava o documento só com os dígitos e nunca manda campo vazio (apagaria o das outras)', () => {
    expect(clienteParaGravar(form)).toEqual({ cliente_id: 'c1', cliente_nome: 'Cliente ZZ', cliente_documento: '11222333000181' });
    expect(clienteParaGravar({ ...form, cliente_id: '', razao_social_faturamento: '  ', cnpj_faturamento: '' })).toEqual({ cliente_nome: 'Cliente ZZ', cliente_documento: '11222333000181' });
    expect(clienteParaGravar({ ...form, cnpj_faturamento: '123' })).not.toHaveProperty('cnpj_faturamento');   // CNPJ da nota inválido não se espalha
  });
  it('quem já tem nota, saiu faturada, cancelada ou excluída não recebe', () => {
    expect(aceitaOCliente(irma('1', 'A1/01'))).toBe(true);
    for (const extra of [{ numero_nf: '10' }, { numero_nf_servico: '5' }, { data_emissao_nf: '2026-12-01' }, { status_geral: 'Faturado' }, { status_geral: 'Faturado e Disponivel para Entrega' }, { status_geral: 'Cancelado' }, { excluida_em: '2026-12-01' }])
      expect(aceitaOCliente(irma('1', 'A1/01', extra))).toBe(false);
  });
  it('as outras da venda são as do mesmo card ou do mesmo número, nunca ela mesma nem a de outro card', () => {
    const origem = irma('o', 'A1.2612/01', { crm_oportunidade_id: 'card' });
    const todas = [origem, irma('2', 'A1.2612/02'), irma('3', 'A7.2612', { crm_oportunidade_id: 'card' }), irma('4', 'A1.2613/01'), irma('5', 'A1.2612/03', { numero_nf: '9' })];
    expect(outrasDaVenda(origem, todas).map(o => o.id)).toEqual(['2', '3']);
    expect(outrasDaVenda(irma('o2', 'A1.2612'), todas).map(o => o.id)).toEqual(['o', '2']);   // sem card: só pelo número
    expect(outrasDaVenda(origem, [irma('9', 'A1.2612/09', { crm_oportunidade_id: 'outro card' })])).toEqual([]);   // mesmo número, outra venda
  });
  it('a lista curta ordena pelos números e conta o resto', () => {
    expect(listaCurta([{ opl: 'A1/10' }, { opl: 'A1/2' }])).toBe('A1/2, A1/10');
    expect(listaCurta([{ opl: 'A1/3' }, { opl: 'A1/1' }, { opl: 'A1/2' }], 2)).toBe('A1/1, A1/2 e mais 1');
  });
  it('a ligação com o cadastro vai como mudança da OP (e some quando o nome é digitado)', () => {
    const op = { id: 'x', opl: 'A1', cliente_id: 'c1', cliente_nome: 'Cliente ZZ' };
    expect(mudancasDaConferencia(op, { ...formDaOp(op), cliente_id: '', cliente_nome: 'Outro' })).toEqual({ cliente_id: null, cliente_nome: 'Outro' });
  });
});
