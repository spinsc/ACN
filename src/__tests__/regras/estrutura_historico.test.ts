// Histórico da estrutura de instalação (24/12/2026). Mudanças inventadas, com o esperado escrito à mão.
import { describe, expect, it } from 'vitest';
import { agruparMudancas, filtrarMudancas, fraseDaLinha, semVeiculo, veiculoDaLinha, type LinhaDoHistorico } from '../../EstruturaHistorico';

const V1 = '11111111-1111-4111-8111-111111111111', V2 = '22222222-2222-4222-8222-222222222222', X = '99999999-9999-4999-8999-999999999999';
const linha = (id: string, resto: Partial<LinhaDoHistorico>): LinhaDoHistorico => ({
  id, created_at: '2026-12-01T13:00:00Z', user_nome: 'ZZ Ana', entity_type: 'veiculo_item_materiais', entity_id: X, change_type: 'CREATE', field_name: null, old_value: null, new_value: null, metadata: null, ...resto,
});

describe('de que veículo é a mudança', () => {
  it('vale o código gravado nos dados, com os dois nomes que já foram usados', () => {
    expect(veiculoDaLinha(linha('a', { metadata: { veiculo_id: V1 } }))).toBe(V1);
    expect(veiculoDaLinha(linha('b', { metadata: { veiculo: V2 } }))).toBe(V2);
  });
  it('mudança no próprio veículo usa o código do registro', () => {
    expect(veiculoDaLinha(linha('c', { entity_type: 'veiculo', entity_id: V1 }))).toBe(V1);
    expect(veiculoDaLinha(linha('d', { entity_type: 'veiculos', entity_id: V2 }))).toBe(V2);
  });
  it('sem código de veículo não inventa: nem do registro de outra coisa, nem de um nome escrito', () => {
    expect(veiculoDaLinha(linha('e', { entity_type: 'item_perguntas', entity_id: V1 }))).toBeNull();
    expect(veiculoDaLinha(linha('f', { metadata: { veiculo: 'Creta' } }))).toBeNull();
    expect(veiculoDaLinha(linha('g', { metadata: ['x'] }))).toBeNull();
  });
});

describe('a frase da mudança', () => {
  it('é a que foi gravada', () => expect(fraseDaLinha(linha('a', { metadata: { descricao: ' Apagou a regra X ', motivo: 'outro' } }))).toBe('Apagou a regra X'));
  it('sem frase, diz a pergunta, a OP e o motivo', () => {
    expect(fraseDaLinha(linha('b', { metadata: { opl: 'A1.2612', pergunta: 'Tem rack?', motivo: 'sem rack' } }))).toBe('Pergunta "Tem rack?" · na OP A1.2612 · sem rack');
    expect(fraseDaLinha(linha('c', { metadata: { motivo: 'planilha 1' } }))).toBe('planilha 1');
  });
  it('sem nada, diz que não há descrição (nunca vazia)', () => {
    expect(fraseDaLinha(linha('d', {}))).toBe('Mudança sem descrição gravada');
    expect(fraseDaLinha(linha('e', { metadata: { opcoes_apagadas: 4 } }))).toBe('Mudança sem descrição gravada');
  });
});

describe('juntar os campos de uma mudança', () => {
  const mudou = { change_type: 'UPDATE', metadata: { descricao: 'Mudou o material', veiculo_id: V1 } };
  it('as linhas do mesmo instante, pessoa, registro e frase viram uma, com os campos na ordem', () => {
    const r = agruparMudancas([
      linha('1', { ...mudou, field_name: 'quantidade', old_value: '1', new_value: '2' }),
      linha('2', { ...mudou, field_name: 'material_item_id', old_value: '10 A', new_value: null }),
      linha('3', { created_at: '2026-11-30T13:00:00Z', metadata: { descricao: 'Criou' } }),
    ]);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ id: '1', acao: 'Mudou', assunto: 'Material do item', quem: 'ZZ Ana', veiculoId: V1 });
    expect(r[0].campos).toEqual([{ campo: 'Quantidade', antes: '1', depois: '2' }, { campo: 'Material', antes: '10 A', depois: '—' }]);
    expect(r[1]).toMatchObject({ acao: 'Criou', campos: [] });
  });
  it('outra pessoa, outro registro ou outra hora não se misturam', () => {
    const base = { ...mudou, field_name: 'quantidade', old_value: '1', new_value: '2' };
    expect(agruparMudancas([linha('1', base), linha('2', { ...base, user_nome: 'ZZ Bia' }), linha('3', { ...base, entity_id: V2 }), linha('4', { ...base, created_at: '2026-12-01T13:00:01Z' })])).toHaveLength(4);
  });
  it('campo e assunto que a tela não conhece aparecem mesmo assim', () => {
    const [m] = agruparMudancas([linha('1', { entity_type: 'coisa_nova', change_type: 'DELETE', field_name: 'campo_novo', old_value: 'a', new_value: 'b', user_nome: null })]);
    expect(m).toMatchObject({ assunto: 'Estrutura', acao: 'Apagou', quem: '—' });
    expect(m.campos[0].campo).toBe('campo novo');
  });
});

describe('o que a tela mostra', () => {
  const todas = agruparMudancas([
    linha('1', { metadata: { descricao: 'Sirene no Creta', veiculo_id: V1 } }), linha('2', { user_nome: 'ZZ José', metadata: { descricao: 'Chicote do Onix', veiculo_id: V2 } }),
    linha('3', { entity_type: 'item_perguntas', metadata: { descricao: 'Criou a pergunta' } }),
  ]);
  it('só o veículo escolhido, ou todos', () => {
    expect(filtrarMudancas(todas, V1, '').map(m => m.id)).toEqual(['1']);
    expect(filtrarMudancas(todas, null, '').map(m => m.id)).toEqual(['1', '2', '3']);
  });
  it('a busca ignora acento e olha a pessoa, a frase e o assunto', () => {
    expect(filtrarMudancas(todas, null, 'jose chicote').map(m => m.id)).toEqual(['2']);
    expect(filtrarMudancas(todas, null, 'pergunta').map(m => m.id)).toEqual(['3']);
    expect(filtrarMudancas(todas, V1, 'chicote')).toEqual([]);
  });
  it('conta as que não dizem o veículo', () => expect(semVeiculo(todas)).toBe(1));
});
