// As vendas que esperam o Comercial liberar ao Fiscal (Onda 2 do PLANO_COMERCIAL.md). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { chaveDaVenda, ehMinhaVenda, veTodasAsVendas, diasUteisDesde, resumirVendas, fraseDasVendas, type OpDaVenda } from '../../VendasEsperando';
import type { UsuarioLogado } from '../../UsuarioLogado';

const vendedor = { id: 'u1', nome: 'Vendedor Inventado', email: 'v@zz.invalid', perfil: 'Comercial' } as UsuarioLogado;
const gerente = { id: 'g1', nome: 'Gerente Inventado', email: 'g@zz.invalid', perfil: 'Gerente Comercial' } as UsuarioLogado;
const op = (n: string, extra: Partial<OpDaVenda> = {}): OpDaVenda => ({ id: n, opl: n, ...extra });
const semFeriado = () => false;

describe('vendas esperando a liberação', () => {
  it('a venda é o card; sem card, o número sem o /NN', () => {
    expect(chaveDaVenda({ opl: 'A1.2612/07' })).toBe('A1.2612');
    expect(chaveDaVenda({ opl: 'A1.2612/07', crm_oportunidade_id: 'card-1' })).toBe('card-1');
    expect(chaveDaVenda({ opl: ' A2.2612 ' })).toBe('A2.2612');
  });
  it('é minha quando sou o responsável comercial ou o vendedor; sem nenhum, quando fui eu que abri', () => {
    expect(ehMinhaVenda(vendedor, op('1', { responsavel_comercial: 'Vendedor Inventado' }))).toBe(true);
    expect(ehMinhaVenda(vendedor, op('2', { vendedor: 'Outro', vendedor_pessoa_id: 'u1' }))).toBe(true);
    expect(ehMinhaVenda(vendedor, op('3', { responsavel_comercial: 'Outro', criado_por_nome: 'Vendedor Inventado' }))).toBe(false);
    expect(ehMinhaVenda(vendedor, op('4', { criado_por: 'V@zz.invalid' }))).toBe(true);
    expect(ehMinhaVenda(vendedor, op('5', { criado_por_nome: 'Outro' }))).toBe(false);
  });
  it('gerente vê todas; o vendedor não', () => {
    expect(veTodasAsVendas(gerente)).toBe(true);
    expect(veTodasAsVendas(vendedor)).toBe(false);
  });
  it('conta só dias úteis depois do dia em que entrou na etapa', () => {
    // 18/12/2026 é sexta: segunda 21, terça 22, quarta 23, quinta 24 = 4 dias úteis até quinta
    expect(diasUteisDesde('2026-12-18T09:00:00-03:00', new Date(2026, 11, 24, 10), semFeriado)).toBe(4);
    expect(diasUteisDesde('2026-12-18T09:00:00-03:00', new Date(2026, 11, 24, 10), d => d.getDate() === 22)).toBe(3);
    expect(diasUteisDesde('2026-12-24T08:00:00-03:00', new Date(2026, 11, 24, 18), semFeriado)).toBe(0);
    expect(diasUteisDesde(null, new Date(), semFeriado)).toBeNull();
  });
  it('soma vendas e OPs e pega a mais antiga; sem data, a idade não vira zero', () => {
    const ops = [op('A1.2612/01'), op('A1.2612/02'), op('A2.2612')];
    const desde = new Map([['A1.2612/01', '2026-12-23T09:00:00-03:00'], ['A2.2612', '2026-12-18T09:00:00-03:00']]);
    expect(resumirVendas(ops, desde, new Date(2026, 11, 24, 10), semFeriado)).toEqual({ vendas: 2, ops: 3, dias: 4 });
    expect(resumirVendas(ops, new Map(), new Date(2026, 11, 24), semFeriado).dias).toBeNull();
  });
  it('a frase diz se são as minhas, e some quando não há nada', () => {
    expect(fraseDasVendas({ vendas: 2, ops: 3, dias: 4 }, false)).toBe('2 vendas suas esperando a liberação ao Fiscal (3 OPs), a mais antiga há 4 dias úteis.');
    expect(fraseDasVendas({ vendas: 1, ops: 1, dias: 0 }, true)).toBe('1 venda esperando a liberação ao Fiscal (1 OP), a mais antiga desde hoje.');
    expect(fraseDasVendas({ vendas: 1, ops: 22, dias: null }, false)).toBe('1 venda sua esperando a liberação ao Fiscal (22 OPs).');
    expect(fraseDasVendas({ vendas: 0, ops: 0, dias: null }, false)).toBe('');
  });
});
