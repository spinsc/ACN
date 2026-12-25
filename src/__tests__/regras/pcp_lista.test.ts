// A linha da lista do PCP no visual novo (PcpLista.ts): o que ela diz de cada OP e do lote. Dados inventados.
import { describe, expect, it } from 'vitest';
import { ehVisaoDoPcp, linhasDeMaterial, resumoDoLoteNaLista, resumoNaLista, seloDoPrazo, type SituacaoNaLista } from '../../PcpLista';

const HOJE = '2026-12-25';
const s = (x: Partial<SituacaoNaLista>): string => resumoNaLista({ pausada: false, voltou: null, motivo: null, bomLiberada: false, statusGeral: 'Em Espera PCP', etapa: 'Em Espera PCP', podeProducao: false, podeEmbalar: false, ...x });

describe('selo do prazo na lista', () => {
  it('a mesma régua da coluna Prazo: passou ou vence hoje é vermelho, até 3 dias é âmbar', () => {
    expect(seloDoPrazo('2026-12-20', HOJE)).toEqual({ tom: 'ruim', texto: 'Atrasada 5 dias' });
    expect(seloDoPrazo('2026-12-25', HOJE)).toEqual({ tom: 'ruim', texto: 'Vence hoje' });
    expect(seloDoPrazo('2026-12-28', HOJE)).toEqual({ tom: 'atencao', texto: 'Vence em 3 dias' });
    expect(seloDoPrazo('2026-12-29', HOJE)).toEqual({ tom: 'prazo', texto: '29/12' });
    expect(seloDoPrazo(null, HOJE)).toEqual({ tom: 'neutro', texto: 'Sem prazo' });
  });
});

describe('o que a linha diz', () => {
  it('a pausa vem antes de tudo, depois o que voltou, depois o motivo da espera', () => {
    expect(s({ pausada: true, voltou: 'Devolvida 1×', motivo: 'Aguardando material' })).toBe('pausada pelo Comercial');
    expect(s({ voltou: 'Devolvida 1×', motivo: 'Aguardando material' })).toBe('devolvida 1×');
    expect(s({ motivo: 'Aguardando material', bomLiberada: true })).toBe('espera: Aguardando material');
  });
  it('o próximo passo do PCP', () => {
    expect(s({})).toBe('falta configurar');
    expect(s({ bomLiberada: true })).toBe('lista pronta, falta o kiting');
    expect(s({ statusGeral: 'Kit OK - Aguardando PCP', podeProducao: true })).toBe('pronta para a produção');
    expect(s({ statusGeral: 'Kit OK - Aguardando PCP', podeEmbalar: true })).toBe('pronta para a embalagem');
    expect(s({ statusGeral: 'Aguardando Almox', etapa: 'Aguardando Telecom', bomLiberada: true })).toBe('Aguardando Telecom');
  });
  it('o lote conta só o que existe', () => {
    expect(resumoDoLoteNaLista({ total: 10, espera: 6, almox: 0, producao: 3, embalagem: 0, outras: 1 })).toBe('Lote de 10 · 6 na triagem · 3 para a produção · 1 devolvida');
    expect(resumoDoLoteNaLista({ total: 2, espera: 0, almox: 2, producao: 0, embalagem: 0, outras: 0 })).toBe('Lote de 2 · 2 no Almoxarifado');
  });
});

describe('o material no detalhe', () => {
  it('tira a linha em branco, mostra o código e nunca inventa quantidade', () => {
    expect(linhasDeMaterial([{ nome: 'CABO', codigo: '12', quantidade: 2.5, unidade: 'M' }, { nome: '  ' }, { item: 'SIRENE' }, null]))
      .toEqual([{ nome: 'CABO', codigo: '12', quantidade: '2,5 M' }, { nome: 'SIRENE', codigo: '', quantidade: '—' }]);
    expect(linhasDeMaterial(null)).toEqual([]);
  });
  it('só as três visões valem no endereço', () => { expect(['lista', 'tabela', 'historico', 'x', ''].map(ehVisaoDoPcp)).toEqual([true, true, true, false, false]); });
});
