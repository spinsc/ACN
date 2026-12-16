// Onda 3, item 3.1 do PCP (16/12/2026): quem participa do sinal, quando duas OPs calculam uma vez só e o que a linha diz.
import { describe, it, expect } from 'vitest';
import { participaDoSinal, assinaturaDaEstrutura, sinalDaBase, textosDoSinal, resumoDoLote, type Sinal } from '../../SinaisDaEstrutura';

const nada: Sinal = { semVeiculo: false, semEstrutura: false, nunca: 0, perguntas: 0, semRegra: 0 };
const itens = [{ item_id: 'b', quantidade: 2 }, { item_id: 'a', quantidade: 1 }];

describe('quem participa', () => {
  it('adaptação participa; Venda para Envio e Rádio sem veículo não', () => {
    expect(participaDoSinal({ tipo_projeto: 'Adaptação' })).toBe(true);
    expect(participaDoSinal({ tipo_projeto: 'Venda para Envio' })).toBe(false);
    expect(participaDoSinal({ tipo_projeto: 'Radio', veiculo_id: null })).toBe(false);
    expect(participaDoSinal({ tipo_projeto: 'Radio', veiculo_id: 'v1' })).toBe(true);
  });
});

describe('assinatura (OPs iguais calculam uma vez)', () => {
  it('mesma venda em ordem diferente é a mesma assinatura', () => {
    expect(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: itens })).toBe(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: [...itens].reverse() }));
  });
  it('muda com o carro, a quantidade, o item ou a marca "sem estrutura"', () => {
    const base = assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: itens });
    expect(assinaturaDaEstrutura({ veiculo_id: 'w', itens_vendidos: itens })).not.toBe(base);
    expect(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: [{ item_id: 'b', quantidade: 3 }, { item_id: 'a', quantidade: 1 }] })).not.toBe(base);
    expect(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: [{ item_id: 'b', quantidade: 2, sem_estrutura: true }, { item_id: 'a', quantidade: 1 }] })).not.toBe(base);
  });
  it('linha sem código entra pelo nome; sem itens não há assinatura', () => {
    expect(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: [{ nome: 'CAIXA' }] })).toBe('v|txt:CAIXA:1');
    expect(assinaturaDaEstrutura({ veiculo_id: 'v', itens_vendidos: [] })).toBe('');
    expect(assinaturaDaEstrutura({ veiculo_id: 'v' })).toBe('');
  });
});

describe('o que a base calculada diz', () => {
  const base = { aplicavel: true, materiais: [{}], regras: [] as unknown[] };
  it('venda sem Conjunto: sem sinal; com Conjunto e sem carro: diz que falta o carro', () => {
    expect(sinalDaBase({ aplicavel: false, temConjunto: false }, null)).toBeNull();
    expect(sinalDaBase({ aplicavel: false, temConjunto: true, semVeiculo: true }, null)).toEqual({ ...nada, semVeiculo: true });
  });
  it('sem material nem regra = sem estrutura, e não conta "nunca adaptados"', () => {
    expect(sinalDaBase({ aplicavel: true, materiais: [], regras: [] }, { pendentes: 1, nunca: 3, semRegra: 0 })).toEqual({ ...nada, semEstrutura: true, perguntas: 1 });
  });
  it('só com regras já não é "sem estrutura"', () => {
    expect(sinalDaBase({ aplicavel: true, materiais: [], regras: [{}] }, { pendentes: 0, nunca: 2, semRegra: 1 })).toEqual({ ...nada, nunca: 2, semRegra: 1 });
  });
  it('sem o cálculo não inventa sinal', () => { expect(sinalDaBase(base, null)).toBeNull(); });
});

describe('o que a linha diz', () => {
  it('nada a dizer quando está tudo certo', () => { expect(textosDoSinal(nada)).toEqual([]); expect(textosDoSinal(null)).toEqual([]); });
  it('grave é o que impede o material de sair; pergunta e chicote são atenção', () => {
    expect(textosDoSinal({ ...nada, semEstrutura: true, perguntas: 2 })).toEqual([{ texto: 'sem estrutura neste carro', grave: true }, { texto: '2 perguntas sem resposta', grave: false }]);
    expect(textosDoSinal({ ...nada, nunca: 1, semRegra: 2 })).toEqual([{ texto: '1 item nunca adaptado', grave: true }, { texto: 'chicote a definir', grave: false }]);
    expect(textosDoSinal({ ...nada, semVeiculo: true, perguntas: 1, nunca: 2 }).map((t) => t.texto)).toEqual(['sem veículo do catálogo', '2 itens nunca adaptados', '1 pergunta sem resposta']);
  });
  it('o lote conta só as unidades com ponto e marca se alguma é grave', () => {
    expect(resumoDoLote([nada, undefined, { ...nada, perguntas: 1 }])).toEqual({ unidades: 1, grave: false });
    expect(resumoDoLote([{ ...nada, semEstrutura: true }, { ...nada, perguntas: 1 }])).toEqual({ unidades: 2, grave: true });
    expect(resumoDoLote([])).toEqual({ unidades: 0, grave: false });
  });
});
