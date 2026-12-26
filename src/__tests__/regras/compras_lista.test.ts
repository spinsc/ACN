// Compras no visual novo (etapa 10): atraso, OP parada, selo e grupos. Dados inventados, conta feita à mão.
import { describe, expect, it } from 'vitest';
import { compraAtrasada, gruposDaLista, opEsperando, passaNoFoco, seloDoPedido, tomDoPedido } from '../../ComprasLista';
import type { PedidoCompra } from '../../PedidoCompraTipo';
import type { LinhaDeEntrega } from '../../ComprasTipos';

const HOJE = '2026-12-25';
const p = (x: Record<string, unknown>) => ({ id: 'p1', status_compra: 'Comprado', fornecedor: 'Fornecedor Exemplo', itens: [], vencedoras: null, vencedora_id: null, forma_recebimento: 'envio', coletado_em: null, observacoes_compra: null, ...x }) as unknown as PedidoCompra;
const SEM: LinhaDeEntrega[] = [];

describe('compra atrasada', () => {
  it('a data de ontem atrasa; a de hoje e a de amanhã, não', () => {
    expect(['2026-12-24', '2026-12-25', '2026-12-26'].map(d => compraAtrasada(p({ data_prevista_recebimento: d }), SEM, HOJE))).toEqual([true, false, false]);
  });
  it('só conta depois de comprada e antes de recebida', () => {
    expect(['Aprovado', 'Recebido', 'Descartada'].map(s => compraAtrasada(p({ status_compra: s, data_prevista_recebimento: '2026-12-01' }), SEM, HOJE))).toEqual([false, false, false]);
  });
});
describe('OP parada', () => {
  it('o pedido da falta de uma OP e o de prioridade "OP parada" contam; a reposição da prateleira, não', () => {
    expect(opEsperando(p({ vinculo_tipo: 'estoque', opl: 'A900.2612' }))).toBe(true);
    expect(opEsperando(p({ observacoes_compra: 'Prioridade: OP parada\nurgente' }))).toBe(true);
    expect(opEsperando(p({ vinculo_tipo: 'estoque', opl: null }))).toBe(false);
  });
  it('depois de recebida ou descartada a OP não espera mais', () => {
    expect(['Recebido', 'Descartada'].map(s => opEsperando(p({ status_compra: s, vinculo_tipo: 'estoque', opl: 'A900.2612' })))).toEqual([false, false]);
  });
});
describe('selo e tom', () => {
  it('atraso vale mais que OP parada, que vale mais que a data', () => {
    const op = { vinculo_tipo: 'estoque', opl: 'A900.2612' };
    expect(seloDoPedido(p({ ...op, data_prevista_recebimento: '2026-12-22' }), SEM, HOJE)?.texto).toBe('Atrasada desde 22/12');
    expect(seloDoPedido(p({ ...op, data_prevista_recebimento: '2026-12-30' }), SEM, HOJE)?.texto).toBe('OP parada');
    expect(seloDoPedido(p({ data_prevista_recebimento: '2026-12-30' }), SEM, HOJE)).toMatchObject({ texto: 'Chega 30/12', tom: 'prazo' });
  });
  it('a coleta de hoje é atenção, e a já coletada passa a dizer que chega', () => {
    expect(seloDoPedido(p({ forma_recebimento: 'coleta', data_prevista_recebimento: HOJE }), SEM, HOJE)).toMatchObject({ texto: 'Coleta hoje', tom: 'atencao' });
    expect(seloDoPedido(p({ forma_recebimento: 'coleta', coletado_em: '2026-12-24T10:00:00Z', data_prevista_recebimento: '2026-12-26' }), SEM, HOJE)?.texto).toBe('Chega 26/12');
  });
  it('comprada sem data não promete nada; as outras etapas não levam selo', () => {
    expect(seloDoPedido(p({ data_prevista_recebimento: null }), SEM, HOJE)?.texto).toBe('Sem data de entrega');
    expect(seloDoPedido(p({ status_compra: 'Pendente' }), SEM, HOJE)).toBeNull();
  });
  it('a borda: vermelha no atraso, âmbar esperando aprovação ou devolvida, verde recebida', () => {
    expect([{ data_prevista_recebimento: '2026-12-01' }, { status_compra: 'Aguardando Aprovação' }, { status_compra: 'Devolvida' }, { status_compra: 'Recebido' }, { status_compra: 'Pendente' }].map(x => tomDoPedido(p(x), SEM, HOJE))).toEqual(['ruim', 'atencao', 'atencao', 'bom', 'neutro']);
  });
});
describe('filtros e grupos', () => {
  it('cada filtro deixa passar só o seu', () => {
    const atrasada = p({ data_prevista_recebimento: '2026-12-01' }), parada = p({ status_compra: 'Pendente', vinculo_tipo: 'estoque', opl: 'A900.2612' });
    expect(['todas', 'atrasadas', 'op-parada'].map(f => [atrasada, parada].filter(x => passaNoFoco(f, x, SEM, HOJE)).length)).toEqual([2, 1, 1]);
  });
  it('Recebido e Descartada vêm recolhidos, menos quando se filtra por um status', () => {
    expect(gruposDaLista('').filter(g => g.fechado).map(g => g.id)).toEqual(['Recebido', 'Descartada']);
    expect(gruposDaLista('Recebido').some(g => g.fechado)).toBe(false);
  });
});
