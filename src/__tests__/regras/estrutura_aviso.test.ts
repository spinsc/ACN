// PCP D12 (16/12/2026): quando o PCP muda a estrutura do veículo, a Engenharia é avisada, com UM aviso por rodada de mudanças. Pessoas e mudanças inventadas; conta feita à mão.
import { beforeEach, describe, expect, it } from 'vitest';
import { ehDoPcp, anotarMudanca, levarMudancas, devolverMudancas, quantasNaFila, resumirMudancas, textoDoAviso, destinatarios, ESPERA_DO_AVISO_MS } from '../../EstruturaAviso';

beforeEach(() => { levarMudancas(); });

describe('ehDoPcp: de quem é a mudança', () => {
  it('o perfil PCP e o gerente do PCP são do PCP', () => {
    expect(ehDoPcp({ perfil: 'PCP' })).toBe(true);
    expect(ehDoPcp({ perfil: 'Gerente PCP' })).toBe(true);
    expect(ehDoPcp({ perfil: ' pcp ' })).toBe(true);
  });
  it('Admin, Engenharia e os outros perfis não são', () => {
    for (const perfil of ['Admin', 'Engenharia', 'Almoxarifado', 'Gerente Comercial', 'Producao', '', null, undefined]) expect(ehDoPcp({ perfil })).toBe(false);
    expect(ehDoPcp(null)).toBe(false);
    expect(ehDoPcp(undefined)).toBe(false);
  });
  it('uma palavra que só contém as letras não vale (nada de "pcpx")', () => {
    expect(ehDoPcp({ perfil: 'pcpx' })).toBe(false);
    expect(ehDoPcp({ perfil: 'xpcp' })).toBe(false);
  });
});

describe('a fila de mudanças', () => {
  it('só guarda a mudança de quem é do PCP e só com texto', () => {
    expect(anotarMudanca({ perfil: 'PCP' }, 'Incluiu o material 123 no Onix')).toBe(true);
    expect(anotarMudanca({ perfil: 'Engenharia' }, 'Incluiu o material 9')).toBe(false);
    expect(anotarMudanca({ perfil: 'PCP' }, '   ')).toBe(false);
    expect(anotarMudanca({ perfil: 'PCP' }, null)).toBe(false);
    expect(quantasNaFila()).toBe(1);
  });
  it('levar entrega tudo e esvazia', () => {
    anotarMudanca({ perfil: 'PCP' }, 'a');
    anotarMudanca({ perfil: 'PCP' }, 'b');
    expect(levarMudancas()).toEqual(['a', 'b']);
    expect(quantasNaFila()).toBe(0);
    expect(levarMudancas()).toEqual([]);
  });
  it('o aviso que falha devolve as mudanças à frente das que chegaram depois', () => {
    anotarMudanca({ perfil: 'PCP' }, 'c');
    devolverMudancas(['a', 'b']);
    expect(levarMudancas()).toEqual(['a', 'b', 'c']);
  });
  it('espaços repetidos viram um só', () => {
    anotarMudanca({ perfil: 'PCP' }, '  Mudou   o  chicote\n 64 ');
    expect(levarMudancas()).toEqual(['Mudou o chicote 64']);
  });
});

describe('resumirMudancas', () => {
  it('a mesma frase repetida vira "(×N)" e a ordem da primeira aparição se mantém', () => {
    expect(resumirMudancas(['b', 'a', 'b', 'b', ''])).toEqual(['b (×3)', 'a']);
  });
});

describe('textoDoAviso', () => {
  it('diz quem, onde e o que mudou', () => {
    expect(textoDoAviso({ quem: 'Ana', veiculo: 'ONIX HATCH', mudancas: ['Incluiu o material 123', 'Tirou a regra do chicote 64'] }))
      .toBe('Ana (PCP) mudou a estrutura de instalação do veículo ONIX HATCH: Incluiu o material 123; Tirou a regra do chicote 64.');
  });
  it('sem veículo escolhido não inventa um', () => {
    expect(textoDoAviso({ quem: 'Ana', veiculo: '', mudancas: ['x'] })).toBe('Ana (PCP) mudou a estrutura de instalação: x.');
    expect(textoDoAviso({ quem: 'Ana', veiculo: null, mudancas: ['x'] })).toBe('Ana (PCP) mudou a estrutura de instalação: x.');
  });
  it('sem nome usa "O PCP"', () => {
    expect(textoDoAviso({ quem: '', mudancas: ['x'] })).toBe('O PCP (PCP) mudou a estrutura de instalação: x.');
  });
  it('lista até seis e diz "e mais N"', () => {
    const nove = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    expect(textoDoAviso({ quem: 'Ana', mudancas: nove })).toBe('Ana (PCP) mudou a estrutura de instalação: 1; 2; 3; 4; 5; 6; e mais 3.');
    expect(textoDoAviso({ quem: 'Ana', mudancas: nove.slice(0, 6) })).not.toContain('e mais');
  });
  it('junta a frase das OPs desatualizadas quando ela existe', () => {
    const t = textoDoAviso({ quem: 'Ana', mudancas: ['x'], afetadas: 'A estrutura mudou e 2 OPs ficaram com a lista de material desatualizada.' });
    expect(t).toBe('Ana (PCP) mudou a estrutura de instalação: x. A estrutura mudou e 2 OPs ficaram com a lista de material desatualizada.');
    expect(textoDoAviso({ quem: 'Ana', mudancas: ['x'], afetadas: '  ' })).toBe('Ana (PCP) mudou a estrutura de instalação: x.');
  });
});

describe('destinatarios', () => {
  const eng = [{ id: '1', nome: 'Bia' }, { id: '2', nome: 'Caio' }];
  it('a Engenharia toda, menos quem mudou', () => {
    expect(destinatarios(eng, '1')).toEqual([{ id: '2', nome: 'Caio' }]);
    expect(destinatarios(eng, 999)).toEqual(eng);
    expect(destinatarios(eng, null)).toEqual(eng);
  });
  it('sem ninguém sobra lista vazia', () => {
    expect(destinatarios([], '1')).toEqual([]);
    expect(destinatarios([{ id: '1', nome: 'Bia' }], '1')).toEqual([]);
  });
});

describe('o tempo de espera', () => {
  it('é de 45 segundos', () => { expect(ESPERA_DO_AVISO_MS).toBe(45000); });
});
