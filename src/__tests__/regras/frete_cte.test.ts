import { describe, expect, it } from 'vitest';
import {
  comparacaoDoFrete, compararValores, lerLeituraDoFrete, mesmaTransportadora, sugerirFretes, type CteParaFrete, type FreteDaLogistica, type LeituraDoFrete,
} from '../../FreteCte';

const cte = (extra: Partial<CteParaFrete> = {}): CteParaFrete => ({
  chave: 'k1', numero: 1234, emissao_dia: '2026-12-10', emitente_nome: 'TRANSPORTES AGUIA LTDA', destino: 'Lages - SC', valor_receber: 510, valor_prestacao: 500, ...extra,
});
const frete = (id: string, extra: Partial<FreteDaLogistica> = {}): FreteDaLogistica => ({
  id, status: 'Entregue', direcao: 'outbound', descricao: null, destino: 'Lages/SC', origem: null, transportadora: 'Águia Transportes', numero_cte: null,
  data_coleta: '2026-12-09', data_entrega: null, criado_em: '2026-12-08T10:00:00Z', referente: 'OP A1', valor: 500, ...extra,
});

describe('a transportadora é a mesma', () => {
  it('sem acento e sem as palavras que toda transportadora tem', () => {
    expect(mesmaTransportadora('TRANSPORTES AGUIA LTDA', 'Águia Transportes')).toBe(true);
    expect(mesmaTransportadora('Transportes Rápido Ltda', 'Transportes Lento')).toBe(false);
    expect(mesmaTransportadora(null, 'Águia')).toBe(false);
  });
});

describe('o cobrado contra o cotado', () => {
  it('dentro da tolerância bate; fora avisa com o percentual', () => {
    expect(compararValores(500, 510, 2)).toMatchObject({ diferenca: 10, pct: 2, situacao: 'dentro' });
    expect(compararValores(500, 510.1, 2)).toMatchObject({ pct: 2.02, situacao: 'fora' });
    expect(compararValores(500, 450, 2)).toMatchObject({ pct: -10, situacao: 'fora' });
  });
  it('sem cotado, sem cobrado ou sem tolerância lida não julga', () => {
    expect(compararValores(null, 500, 2).situacao).toBe('nao_confere');
    expect(compararValores(500, null, 2).situacao).toBe('nao_confere');
    expect(compararValores(500, 500, null).situacao).toBe('nao_confere');
  });
  it('vários conhecimentos do mesmo frete somam; o cancelado fica de fora', () => {
    const lido: LeituraDoFrete = { tolerancia: 2, fretes: [frete('f1', { valor: 1000 })], ligacoes: [{ chave: 'k1', frete_id: 'f1', ligado_em: '', por: null }, { chave: 'k2', frete_id: 'f1', ligado_em: '', por: null }, { chave: 'k3', frete_id: 'f1', ligado_em: '', por: null }] };
    const ctes = [cte({ valor_receber: 600 }), cte({ chave: 'k2', valor_receber: null, valor_prestacao: 400 }), cte({ chave: 'k3', valor_receber: 999 })];
    expect(comparacaoDoFrete('f1', lido, ctes, new Set(['k3']))).toMatchObject({ cotado: 1000, cobrado: 1000, situacao: 'dentro' });
    expect(comparacaoDoFrete('f1', lido, [cte({ valor_receber: null, valor_prestacao: null })], new Set())).toMatchObject({ cobrado: null, situacao: 'nao_confere' });
  });
});

describe('a sugestão', () => {
  it('ordena pelo que mais combina e não sugere o que quase nada combina', () => {
    const s = sugerirFretes(cte(), [
      frete('longe', { transportadora: 'Outra', destino: 'Porto Alegre', data_coleta: '2026-10-01', criado_em: '2026-10-01T00:00:00Z', valor: 90 }),
      frete('quase', { transportadora: 'Outra Qualquer', valor: 500 }),
      frete('certo'),
      frete('numero', { numero_cte: '001234', transportadora: null, destino: null, data_coleta: null, criado_em: '2026-01-01T00:00:00Z' }),
    ], 2);
    expect(s.map(x => x.frete.id)).toEqual(['certo', 'numero', 'quase']);
    expect(s[0].motivos).toEqual(['mesma transportadora', 'mesma semana', 'mesmo destino', 'valor parecido']);
  });
  it('lê a resposta do banco e recusa a que não é', () => {
    expect(lerLeituraDoFrete(null)).toBeNull();
    expect(lerLeituraDoFrete({ ligacoes: [{ chave: 1 }], fretes: [] })).toBeNull();
    expect(lerLeituraDoFrete({ tolerancia: '2.00', ligacoes: [], fretes: [{ id: 'f', valor: null }] })).toMatchObject({ tolerancia: 2, fretes: [{ id: 'f', valor: null }] });
  });
});
