// Regras da lista de Cotações no visual novo (etapa 17, 26/12/2026).
import { describe, expect, it } from 'vitest';
import { alternarMarcada, tomDaCotacao } from '../../CotacoesLista';

describe('Cotações: a cor de cada situação', () => {
  it('só o que deu certo é verde; a cancelada não é alerta', () => {
    expect(tomDaCotacao('aprovada')).toBe('bom');
    expect(tomDaCotacao('vinculada')).toBe('bom');
    expect(tomDaCotacao('ativa')).toBe('info');
    expect(tomDaCotacao('cancelada')).toBe('neutro');
    expect(['rascunho', 'ativa', 'aprovada', 'proposta_gerada', 'vinculada', 'cancelada'].map(tomDaCotacao)).not.toContain('ruim');
  });
  it('situação desconhecida ou vazia não afirma nada', () => {
    expect(tomDaCotacao('outra')).toBe('neutro');
    expect(tomDaCotacao(null)).toBe('neutro');
  });
});

describe('Cotações: marcar para combinar', () => {
  it('guarda a ordem em que se marcou (a primeira é a referência da proposta)', () => {
    expect(alternarMarcada(alternarMarcada([], 'b', true), 'a', true)).toEqual(['b', 'a']);
  });
  it('marcar duas vezes não repete, e desmarcar tira só aquela', () => {
    expect(alternarMarcada(['a'], 'a', true)).toEqual(['a']);
    expect(alternarMarcada(['a', 'b', 'c'], 'b', false)).toEqual(['a', 'c']);
  });
});
