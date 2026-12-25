import { describe, expect, it } from 'vitest';
import { avisoDoCustoDaNota } from '../../AvisoDoCustoDaNota';

const e = (totalUnit: number, emissao_dia = '2026-12-10', empresa: string | null = 'ACN') => ({ totalUnit, emissao_dia, empresa });

describe('aviso do custo da última nota na formação', () => {
  it('sem entrada não avisa', () => {
    expect(avisoDoCustoDaNota(100, 200, [])).toBeNull();
    expect(avisoDoCustoDaNota(100, 200, [e(0)])).toBeNull();
  });
  it('custo orçado mais de 2% abaixo da nota avisa; dentro da tolerância, não', () => {
    expect(avisoDoCustoDaNota(98, 200, [e(100)])).toBeNull();
    expect(avisoDoCustoDaNota(97.9, 200, [e(100)])).toMatchObject({ vendendoAbaixo: false });
    expect(avisoDoCustoDaNota(90, 200, [e(100)])?.pct).toBeCloseTo(10);
  });
  it('vender abaixo do custo da nota é o aviso mais forte', () => {
    expect(avisoDoCustoDaNota(100, 99, [e(100)])).toMatchObject({ vendendoAbaixo: true });
    expect(avisoDoCustoDaNota(100, 99, [e(100)])?.pct).toBeCloseTo(1);
  });
  it('vale a nota mais nova, de qualquer empresa', () => {
    const r = avisoDoCustoDaNota(80, 200, [e(60, '2026-10-01', 'ACN'), e(100, '2026-12-01', 'DETECH')]);
    expect(r?.entrada.empresa).toBe('DETECH');
    expect(avisoDoCustoDaNota(80, 200, [e(100, '2026-10-01'), e(70, '2026-12-01')])).toBeNull();
  });
  it('linha sem custo digitado nem preço não avisa', () => {
    expect(avisoDoCustoDaNota(0, 0, [e(100)])).toBeNull();
  });
});
