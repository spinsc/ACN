import { describe, it, expect } from 'vitest';
import { portaDaMudanca, portaDoCardNovo, temObrigatorioPendente, isGanho, isPerdido, isFinalizada } from '../../PortasDoFunil';

const etapa = (tipo: string, nome = '') => ({ tipo, nome });
const porta = (destino: ReturnType<typeof etapa>, contatoOk = true, temObrigatorioPendente = false) => portaDaMudanca({ destino, contatoOk, temObrigatorioPendente });

describe('as portas do funil valem para todo caminho', () => {
  it('cada destino tem a sua porta', () => {
    expect(porta(etapa('enviado'))).toBe('enviado');
    expect(porta(etapa('faturado'))).toBe('faturado');
    expect(porta(etapa('ganho'))).toBe('empresa');
    expect(porta(etapa('desistencia'))).toBe('desistencia');
    expect(porta(etapa('perdido'))).toBe('perda');
    expect(porta(etapa('lead'))).toBe('livre');
  });
  it('o checklist da etapa de saída segura o que não tem janela própria', () => {
    expect(porta(etapa('lead'), true, true)).toBe('checklist');
    expect(porta(etapa('enviado'), true, true)).toBe('enviado');
    expect(porta(etapa('ganho'), true, true)).toBe('empresa');
  });
  it('sem contato do cliente, nada anda; perder e desistir não pedem', () => {
    expect(porta(etapa('enviado'), false)).toBe('contato');
    expect(porta(etapa('lead'), false)).toBe('contato');
    expect(porta(etapa('perdido'), false)).toBe('perda');
    expect(porta(etapa('desistencia'), false)).toBe('desistencia');
  });
  it('card novo numa coluna com porta precisa passar por ela (sem checklist)', () => {
    expect(portaDoCardNovo(etapa('ganho'))).toBe('empresa');
    expect(portaDoCardNovo(etapa('enviado'))).toBe('enviado');
    expect(portaDoCardNovo(etapa('faturado'))).toBe('faturado');
    expect(portaDoCardNovo(etapa('estimativa'))).toBe('livre');
  });
  it('item obrigatório sem marcar segura', () => {
    const itens = [{ id: 'a', obrigatorio: true }, { id: 'b', obrigatorio: false }];
    expect(temObrigatorioPendente(itens, [])).toBe(true);
    expect(temObrigatorioPendente(itens, [{ item_id: 'a', concluido: false }])).toBe(true);
    expect(temObrigatorioPendente(itens, [{ item_id: 'a', concluido: true }])).toBe(false);
    expect(temObrigatorioPendente([], [])).toBe(false);
  });
  it('estágio antigo sem tipo é reconhecido pelo nome', () => {
    expect(isGanho({ nome: 'Vencida' })).toBe(true);
    expect(isGanho({ nome: 'Não vencida' })).toBe(false);
    expect(isPerdido({ nome: 'Perdido', is_final: true })).toBe(true);
    expect(isFinalizada({ nome: 'Finalizada' })).toBe(true);
  });
});
