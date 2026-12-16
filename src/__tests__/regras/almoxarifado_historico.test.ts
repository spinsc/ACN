import { describe, expect, it } from 'vitest';
import { linhaDoHistorico } from '../../AlmoxarifadoHistorico';
import type { UsuarioLogado } from '../../UsuarioLogado';

// A linha do histórico da OP (plano do Almoxarifado, 6.7). Dados inventados.
const op = { id: 'op-1', opl: 'A9901.2612', status_geral: 'Aguardando Almox' };
const usuario = { nome: 'ZZ PESSOA' } as UsuarioLogado;

describe('linha do histórico da OP', () => {
  it('sem etapa nova, a de antes e a de depois são a mesma', () => {
    expect(linhaDoHistorico({ op, setor: 'Telecom', evento: 'Separação salva', usuario, agora: '2026-12-16T12:00:00.000Z' })).toEqual({
      opl_id: 'op-1', numero_opl: 'A9901.2612', setor: 'Telecom', evento: 'Separação salva',
      status_anterior: 'Aguardando Almox', status_novo: 'Aguardando Almox', usuario_nome: 'ZZ PESSOA', data_hora: '2026-12-16T12:00:00.000Z',
    });
  });

  it('com etapa nova, ela vai na de depois', () => {
    const linha = linhaDoHistorico({ op, setor: 'Almoxarifado', evento: 'Kiting: Kit OK', usuario, statusNovo: 'Kit OK - Aguardando PCP' });
    expect([linha.status_anterior, linha.status_novo]).toEqual(['Aguardando Almox', 'Kit OK - Aguardando PCP']);
  });

  it('sem instante informado, usa o de agora', () => {
    const antes = Date.now();
    const linha = linhaDoHistorico({ op, setor: 'Almoxarifado', evento: 'x', usuario });
    expect(Date.parse(linha.data_hora)).toBeGreaterThanOrEqual(antes);
  });
});
