// Onda 4, item 4.1 (16/12/2026, D3): quem pode puxar de volta, quem recebe o pedido e o que se diz. A regra de "o kit já começou" mora no banco (pcp_puxar_de_volta_teste.sql).
import { describe, it, expect } from 'vitest';
import { podePuxarDeVolta, erroDoMotivo, quemRecebeNoSetor, textoDoPedido, textoDoAvisoDePuxada, perguntaDoPedido } from '../../PuxarDeVolta';
import { resumoPorOp, rotuloDaCategoria, agruparPorVeiculo, CATEGORIAS_DE_DEVOLUCAO } from '../../Devolucao';

const u = (id: string, extra: object = {}) => ({ id, nome: `P ${id}`, ativo: true, perfil: 'Comercial', abas_permitidas: [] as string[], ...extra });

describe('quando aparece', () => {
  it('só na fila do Almoxarifado, sem pausa e fora da OP que nasceu no Telecom', () => {
    expect(podePuxarDeVolta({ status_geral: 'Aguardando Almox' }, false)).toBe(true);
    expect(podePuxarDeVolta({ status_geral: 'Em Espera PCP' }, false)).toBe(false);
    expect(podePuxarDeVolta({ status_geral: 'Aguardando Almox', pausa_comercial_em: '2026-12-16' }, false)).toBe(false);
    expect(podePuxarDeVolta({ status_geral: 'Aguardando Almox' }, true)).toBe(false);
  });
  it('o motivo precisa de 5 letras', () => {
    expect(erroDoMotivo('  ab  ')).toMatch(/5 letras/);
    expect(erroDoMotivo(null)).toMatch(/5 letras/);
    expect(erroDoMotivo('lista errada')).toBe('');
  });
});

describe('quem recebe', () => {
  const todos = [u('a', { perfil: 'Almoxarifado' }), u('b', { perfil: 'Almoxarifado', ativo: false }), u('c', { abas_permitidas: ['telecom', 'almoxarifado'] }), u('d', { perfil: 'Admin', abas_permitidas: ['telecom'] }), u('z', { nome: 'ZZTESTE x', perfil: 'Almoxarifado' })];
  it('Almoxarifado sem responsável cadastrado: quem tem o perfil (nunca quem só tem a aba)', () => {
    expect(quemRecebeNoSetor('Almoxarifado', todos, []).map((x) => x.id)).toEqual(['a']);
  });
  it('com responsável cadastrado vale só ele', () => {
    expect(quemRecebeNoSetor('Almoxarifado', todos, [{ perfil: 'Almoxarifado', usuario_id: 'c' }]).map((x) => x.id)).toEqual(['c']);
  });
  it('Telecom: quem tem a aba, fora o Admin; nunca quem pede', () => {
    expect(quemRecebeNoSetor('Telecom', todos, []).map((x) => x.id)).toEqual(['c']);
    expect(quemRecebeNoSetor('Telecom', todos, [], 'c')).toEqual([]);
  });
});

describe('o que se diz', () => {
  it('o pedido leva o motivo e por que não voltou sozinha; o aviso de puxada manda não separar', () => {
    expect(textoDoPedido('A1', ' lista errada ', 'há itens separados e salvos')).toBe('O PCP pede para devolver a OP A1 (o kit já começou: há itens separados e salvos). Motivo: lista errada. Use "Devolver ao PCP" na fila.');
    expect(textoDoAvisoDePuxada('A1', 'x y z')).toContain('não separar');
  });
  it('a pergunta lista as OPs e a razão de cada uma', () => {
    const p = perguntaDoPedido([{ opl: 'A1', porque: 'há itens separados e salvos' }, { opl: 'A2', porque: 'já saiu material do estoque para esta OP' }]);
    expect(p).toContain('• OP A1: há itens separados e salvos');
    expect(p).toContain('• OP A2: já saiu material');
    expect(p).toContain('nestas OPs');
  });
});

describe('a volta do PCP no histórico de devoluções', () => {
  const linha = (categoria: string | null) => ({ opl_id: '1', destino: 'pcp', categoria, motivo: 'm', criado_em: '2026-12-16T10:00:00Z' });
  it('não conta no "Devolvida N×"', () => {
    expect(resumoPorOp([linha('pcp_corrigiu')]).size).toBe(0);
    expect(resumoPorOp([linha('chicote'), linha('pcp_corrigiu')]).get('1')?.n).toBe(1);
  });
  it('aparece no relatório com o seu nome, sem ser uma opção da janela de devolver', () => {
    expect(rotuloDaCategoria('pcp_corrigiu')).toBe('O PCP corrigiu');
    expect(CATEGORIAS_DE_DEVOLUCAO.map((c) => c.id as string)).not.toContain('pcp_corrigiu');
    const g = agruparPorVeiculo([{ ...linha('pcp_corrigiu'), veiculo: 'X' }])[0];
    expect(g.porCategoria.pcp_corrigiu).toBe(1);
    expect(g.semCategoria).toBe(0);
  });
});
