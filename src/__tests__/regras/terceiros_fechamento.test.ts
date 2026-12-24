// Fechamento do mês do prestador (24/12/2026). Serviços INVENTADOS; as somas estão feitas à mão.
import { describe, expect, it } from 'vitest';
import { aFechar, contaDoFechamento, erroDoFechamento, mesesComPendencia, prestadoresDoMes, rotuloDoMes, servicosDoFechamento } from '../../TerceirosFechamento';
import type { ServicoDeTerceiro } from '../../TerceirosFluxo';

const s = (o: Partial<ServicoDeTerceiro>): ServicoDeTerceiro => ({
  id: o.numero || 'x', numero: 'TS-00001', tipo_id: 't', descricao: '', status: 'realizado', status_desde: '', prestador_id: 'P1', data_realizada: '2026-12-10', valor_final: 100,
  ...o,
} as ServicoDeTerceiro);
const lista = [
  s({ numero: 'TS-3', data_realizada: '2026-12-20', valor_final: 300.1 }),
  s({ numero: 'TS-1', data_realizada: '2026-12-05', valor_final: 100.2 }),
  s({ numero: 'TS-2', data_realizada: '2026-11-28', valor_final: 50 }),
  s({ numero: 'TS-4', prestador_id: 'P2', valor_final: 900 }),
  s({ numero: 'TS-5', status: 'agendado' }),
  s({ numero: 'TS-6', valor_final: 0 }),
  s({ numero: 'TS-7', pagamento_demanda_id: 'd1', pagamento_situacao: 'pedido' } as Partial<ServicoDeTerceiro>),
  s({ numero: 'TS-8', prestador_id: null }),
  s({ numero: 'TS-9', data_realizada: '2027-01-03' }),
];

describe('o que entra no fechamento', () => {
  it('só realizado, com valor, sem pedido e com prestador', () => {
    expect(aFechar(lista).map(x => x.numero).sort()).toEqual(['TS-1', 'TS-2', 'TS-3', 'TS-4', 'TS-9']);
  });
  it('os meses, do mais novo para o mais antigo, e o nome do mês', () => {
    expect(mesesComPendencia(lista)).toEqual(['2027-01', '2026-12', '2026-11']);
    expect(rotuloDoMes('2026-12')).toBe('dezembro de 2026');
  });
  it('os prestadores do mês com a soma só do mês (o mais caro primeiro); quem só tem serviço depois do mês fica fora', () => {
    expect(prestadoresDoMes(lista, '2026-12')).toEqual([{ id: 'P2', servicos: 1, centavos: 90000 }, { id: 'P1', servicos: 2, centavos: 40030 }]);
    expect(prestadoresDoMes(lista, '2026-11')).toEqual([{ id: 'P1', servicos: 1, centavos: 5000 }]);
  });
  it('separa os do mês (em ordem de data) dos anteriores', () => {
    const r = servicosDoFechamento(lista, 'P1', '2026-12');
    expect(r.doMes.map(x => x.numero)).toEqual(['TS-1', 'TS-3']);
    expect(r.anteriores.map(x => x.numero)).toEqual(['TS-2']);
  });
});

describe('a conta com a nota', () => {
  const marcados = servicosDoFechamento(lista, 'P1', '2026-12').doMes;
  it('soma em centavos, sem erro de arredondamento', () => {
    expect(contaDoFechamento(marcados, 400.3)).toEqual({ somaCentavos: 40030, notaCentavos: 40030, diferencaCentavos: 0 });
    expect(contaDoFechamento(marcados, 401).diferencaCentavos).toBe(70);
    expect(contaDoFechamento(marcados, null).diferencaCentavos).toBeNull();
  });
  it('só libera quando bate, e diz para que lado está a diferença', () => {
    expect(erroDoFechamento(marcados, '123', 400.3)).toBe('');
    expect(erroDoFechamento(marcados, '123', 401)).toContain('a mais');
    expect(erroDoFechamento(marcados, '123', 400.29)).toContain('a menos');
    expect(erroDoFechamento(marcados, '123', null)).toBe('Informe o total da nota.');
    expect(erroDoFechamento(marcados, ' ', 400.3)).toBe('Informe o número da nota.');
    expect(erroDoFechamento(marcados, 'x'.repeat(41), 400.3)).toContain('40 letras');
    expect(erroDoFechamento([], '1', 1)).toBe('Marque os serviços que a nota cobre.');
    expect(erroDoFechamento(Array.from({ length: 101 }, () => marcados[0]), '1', 1)).toContain('no máximo 100');
  });
});
