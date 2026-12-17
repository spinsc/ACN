import { describe, it, expect } from 'vitest';
import { fatosDoTopo, textoLongo } from '../../TopoDaOp';

const HOJE = '2026-12-17';
const op = (extra: Record<string, unknown> = {}) => ({ opl: 'ZZ1', cliente_nome: 'ZZ Cliente', modelo: 'ZZ Modelo', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz',
  quantidade: 1, chassi: 'ZZCHASSI', data_prevista_entrega: '2027-01-15', ...extra });

describe('PCP 2.3: o topo da janela Configurar OP', () => {
  it('uma OP: cliente, modelo, quantidade, prazo e identificação', () => {
    const f = fatosDoTopo([op()], HOJE);
    expect(f).toMatchObject({ cliente: 'ZZ Cliente', modelo: 'ZZ Modelo', quantidade: '1 veíc.', identificacao: 'Tipo: Adaptação · Chassi: ZZCHASSI' });
    expect(f.prazo).toEqual({ texto: 'entrega 15/01/2027', atrasado: false, sem: false });
  });
  it('prazo vencido fica atrasado; o de hoje ainda não; sem prazo se diz', () => {
    expect(fatosDoTopo([op({ data_prevista_entrega: '2026-12-16' })], HOJE).prazo).toMatchObject({ texto: 'entrega 16/12/2026 (atrasada)', atrasado: true });
    expect(fatosDoTopo([op({ data_prevista_entrega: HOJE })], HOJE).prazo.atrasado).toBe(false);
    expect(fatosDoTopo([op({ data_prevista_entrega: null })], HOJE).prazo).toEqual({ texto: 'sem prazo de entrega', atrasado: false, sem: true });
  });
  it('sem cliente, sem modelo (usa o campo veículo) e sem chassi', () => {
    const f = fatosDoTopo([op({ cliente_nome: ' ', modelo: '', veiculo: 'ZZ Carro', chassi: null, placa: 'ZZP1234' })], HOJE);
    expect(f.cliente).toBe('cliente não informado');
    expect(f.modelo).toBe('ZZ Carro');
    expect(f.identificacao).toBe('Tipo: Adaptação · Chassi: — · Placa: ZZP1234');
    expect(fatosDoTopo([op({ modelo: '' })], HOJE).modelo).toBe('sem modelo');
  });
  it('lote: soma as unidades, usa o prazo mais próximo e avisa o que difere', () => {
    const f = fatosDoTopo([op(), op({ modelo: 'ZZ Outro', data_prevista_entrega: '2026-12-20' }), op({ data_prevista_entrega: null })], HOJE);
    expect(f.quantidade).toBe('3 OPs · 3 veíc.');
    expect(f.modelo).toBe('ZZ Modelo e mais 1');
    expect(f.cliente).toBe('ZZ Cliente');
    expect(f.prazo.texto).toBe('entrega 20/12/2026 — a mais próxima de 2 datas, 1 sem prazo');
    expect(f.identificacao).toBe('Tipo: Adaptação');
  });
  it('envio conta em unidades, e a quantidade da OP vale', () => {
    expect(fatosDoTopo([op({ fluxo_entrega: 'envio_material', quantidade: 5 })], HOJE).quantidade).toBe('5 un');
    expect(fatosDoTopo([op({ quantidade: null })], HOJE).quantidade).toBe('1 veíc.');
  });
  it('texto curto não pede "ver tudo"; longo, com muitas linhas ou três textos pede', () => {
    expect(textoLongo(['curto', 'outro'])).toBe(false);
    expect(textoLongo(['x'.repeat(111)])).toBe(true);
    expect(textoLongo(['a\nb\nc'])).toBe(true);
    expect(textoLongo(['a', 'b', 'c'])).toBe(true);
  });
});
