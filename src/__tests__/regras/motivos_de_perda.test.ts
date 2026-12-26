// Motivo de perda e desistência com lista (Onda 7.2 do PLANO_COMERCIAL.md; D41 a D44). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { partesDoMotivo, montarMotivo, arrumarMotivo, erroDaSaida, categoriaDoMotivo, MOTIVOS_DA_SAIDA, MOTIVO_POR_ENGANO, SEM_MOTIVO, ESCRITO_SEM_LISTA } from '../../MotivosDePerda';
import { resumoDasPerdas } from '../../VendasTelecom';
import type { CardCrm } from '../../DominioTipos';

describe('o motivo no campo', () => {
  it('junta e separa a lista e o detalhe sem aparar o que está sendo digitado', () => {
    expect(montarMotivo('Preço', 'queria fazer ')).toBe('Preço — queria fazer ');
    expect(partesDoMotivo('Preço — queria fazer ')).toEqual({ motivo: 'Preço', detalhe: 'queria fazer ' });
    expect(partesDoMotivo('Prazo')).toEqual({ motivo: 'Prazo', detalhe: '' });
    expect(montarMotivo('', 'só texto')).toBe('só texto');
    expect(partesDoMotivo('VALOR')).toEqual({ motivo: '', detalhe: 'VALOR' });
    expect(partesDoMotivo('Prazos longos')).toEqual({ motivo: '', detalhe: 'Prazos longos' });
    expect(partesDoMotivo(null)).toEqual({ motivo: '', detalhe: '' });
  });
  it('um espaço ou Enter no detalhe não apaga a escolha, e o que se grava vai aparado', () => {
    for (const t of ['Preço — ', 'Preço —', 'Preço — \n']) { expect(erroDaSaida(t)).toBe(''); expect(categoriaDoMotivo(t)).toBe('Preço'); expect(arrumarMotivo(t)).toBe('Preço'); }
    expect(arrumarMotivo('Outro —   mudou o projeto \n')).toBe('Outro — mudou o projeto');
    expect(arrumarMotivo('  VALOR  ')).toBe('VALOR');
    expect(arrumarMotivo(null)).toBe('');
  });
  it('só registra com motivo da lista; "Outro" pede o que aconteceu', () => {
    expect(erroDaSaida('')).toContain('lista');
    expect(erroDaSaida('texto solto')).toContain('lista');
    expect(erroDaSaida('Preço')).toBe('');
    expect(erroDaSaida('Outro')).toContain('Outro');
    expect(erroDaSaida('Outro — abc')).toContain('Outro');
    expect(erroDaSaida('Outro — mudou o projeto')).toBe('');
    // o pedido de cancelamento de OP pede 5 letras no motivo: todo motivo da lista tem
    expect(MOTIVOS_DA_SAIDA.every(m => m.length >= 5)).toBe(true);
  });
  it('a linha do relatório: lista, vazio, texto antigo e a marca "Pode excluir"', () => {
    expect(categoriaDoMotivo('Preço — caro')).toBe('Preço');
    expect(categoriaDoMotivo('   ')).toBe(SEM_MOTIVO);
    expect(categoriaDoMotivo('VALOR')).toBe(ESCRITO_SEM_LISTA);
    expect(categoriaDoMotivo('Lançado pela IA por engano: não é venda. Pode excluir.')).toBe(MOTIVO_POR_ENGANO);
    expect(categoriaDoMotivo('Não pode excluir ainda')).toBe(ESCRITO_SEM_LISTA);
  });
});

describe('o relatório de perdas', () => {
  const card = (id: string, motivo: string | null, valor: number, tipo: 'perdido' | 'desistencia' | 'lead' = 'perdido', atualizado_em = '2026-12-20T12:00:00Z') =>
    ({ id, tipo, valor_registrado: valor, atualizado_em, motivo_perda: tipo === 'desistencia' ? null : motivo, motivo_desistencia: tipo === 'desistencia' ? motivo : null }) as unknown as CardCrm;
  const tipoDe = (c: CardCrm) => (c as unknown as { tipo: string }).tipo;
  const cards = [
    card('1', 'Preço — caro', 100), card('2', 'Preço', 50, 'desistencia'), card('3', null, 10),
    card('4', 'Lançado por engano ou repetido', 999), card('5', 'Cliente não é venda. Pode excluir.', 888, 'desistencia'),
    card('6', 'Preço', 777, 'lead'), card('7', 'Prazo', 20, 'perdido', '2026-01-10T12:00:00Z'),
  ];
  it('soma por motivo, separa perdidas de desistências e deixa o lançado por engano fora', () => {
    const r = resumoDasPerdas(cards, tipoDe, '2026-12-25', 90);
    expect(r.total).toBe(3);
    expect(r.valor).toBe(160);
    expect(r.porEngano).toBe(2);
    expect(r.linhas).toHaveLength(5);
    expect(r.porMotivo).toEqual([
      { motivo: 'Preço', qtd: 2, valor: 150, perdidas: 1, desistencias: 1 },
      { motivo: SEM_MOTIVO, qtd: 1, valor: 10, perdidas: 1, desistencias: 0 },
    ]);
  });
  it('"tudo" traz também o antigo', () => {
    expect(resumoDasPerdas(cards, tipoDe, '2026-12-25', 0).total).toBe(4);
  });
});
