// O prazo da demanda geral vira pelo dia do calendário (PrazoDaDemanda.ts, 27/12/2026). Antes, 24 horas depois do meio-dia do prazo.
import { describe, it, expect } from 'vitest';
import { alertaDoPrazo, diasAteOPrazo, prazoAoMeioDia, textoDoPrazoPerto } from '../../PrazoDaDemanda';

const prazo = new Date(2026, 11, 22, 12, 0).toISOString();   // terça, 22/12, gravado ao meio-dia como a tela grava
const em = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m);

describe('prazo da demanda', () => {
  it('no dia do prazo ainda é urgente, da primeira à última hora', () => {
    for (const h of [0, 8, 12, 17, 23]) { expect(alertaDoPrazo(prazo, 'Pendente', em(22, h, 59))).toBe('urgente'); expect(textoDoPrazoPerto(prazo, em(22, h, 59))).toBe('Vence hoje'); }
  });
  it('na manhã seguinte já está vencida (era o defeito: ficava urgente até o meio-dia do segundo dia)', () => {
    expect(alertaDoPrazo(prazo, 'Pendente', em(23, 0, 1))).toBe('vencida');
    expect(alertaDoPrazo(prazo, 'Em Andamento', em(23, 8))).toBe('vencida');
    expect(diasAteOPrazo(prazo, em(23, 8))).toBe(-1);
  });
  it('o dia escolhido é gravado ao meio-dia, e assim vence no dia certo (a demanda que nascia da liberação do PCP ia só com o dia e vencia na véspera)', () => {
    expect(prazoAoMeioDia('2026-12-22')).toBe(prazo);
    expect(alertaDoPrazo(prazoAoMeioDia('2026-12-22'), 'Pendente', em(22, 0, 1))).toBe('urgente');
    expect(prazoAoMeioDia(null)).toBeNull();
    expect(prazoAoMeioDia('')).toBeNull();
  });
  it('fica urgente dois dias antes, e antes disso não diz nada', () => {
    expect(alertaDoPrazo(prazo, 'Pendente', em(20, 8))).toBe('urgente');
    expect(alertaDoPrazo(prazo, 'Pendente', em(19, 23, 59))).toBeNull();
    expect(textoDoPrazoPerto(prazo, em(21, 23))).toBe('Vence amanhã');
    expect(textoDoPrazoPerto(prazo, em(20, 8))).toBe('Vence em 2 dias');
  });
  it('concluída e cancelada não vencem; sem prazo ou com prazo que não é data, nada', () => {
    for (const s of ['Concluída', 'Cancelada']) expect(alertaDoPrazo(prazo, s, em(30, 8))).toBeNull();
    for (const p of [null, undefined, '', 'amanhã']) expect(alertaDoPrazo(p, 'Pendente', em(30, 8))).toBeNull();
  });
  it('só a data vale pelo dia escrito (sem voltar um dia pelo fuso)', () => {
    expect(diasAteOPrazo('2026-12-22', em(22, 9))).toBe(0);
    expect(alertaDoPrazo('2026-12-22', 'Pendente', em(22, 23))).toBe('urgente');
  });
});
