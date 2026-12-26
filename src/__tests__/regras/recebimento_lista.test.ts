import { describe, expect, it } from 'vitest';
import { chaveNaLista, grupoDoRecebimento, GRUPOS_DO_RECEBIMENTO } from '../../RecebimentoLista';
import type { DadosDaLinha } from '../../RecebimentoFila';

const linha = (x: Partial<DadosDaLinha>): DadosDaLinha => ({ pedidoId: 'p1', cotacaoId: null, numeroPedido: 'PC-1', numeroOc: '', codigoAntigo: '', fornecedor: 'Exemplo', nome: '', itens: [], para: '', previsao: null, coletada: false, divergencia: false, parcial: false, criadoEm: null, ...x });
const HOJE = '2026-12-28';

describe('grupos da fila de recebimento', () => {
  it.each([['2026-12-27', 'atrasada'], ['2026-12-28', 'hoje'], ['2026-12-29', 'semana'], ['2027-01-04', 'semana'], ['2027-01-05', 'depois'], [null, 'sem']])('previsão %s cai em %s', (previsao, grupo) => {
    expect(grupoDoRecebimento(linha({ previsao }), HOJE)).toBe(grupo);
  });
  it('a coletada não atrasa: está aqui, esperando a conferência', () => { expect(grupoDoRecebimento(linha({ previsao: '2026-12-01', coletada: true }), HOJE)).toBe('coletada'); });
  it('todo grupo possível existe na tela', () => { expect(GRUPOS_DO_RECEBIMENTO.map(g => g.id).sort()).toEqual(['atrasada', 'coletada', 'depois', 'hoje', 'sem', 'semana']); });
});
describe('a chave da entrega aberta', () => {
  it('é a cotação; sem ela, o fornecedor; e separa dois fornecedores do mesmo pedido', () => {
    expect(chaveNaLista(linha({ cotacaoId: 'c1' }))).toBe('p1:c1');
    expect(chaveNaLista(linha({}))).toBe('p1:Exemplo');
    expect(chaveNaLista(linha({ fornecedor: 'Outro' }))).not.toBe(chaveNaLista(linha({})));
  });
});
