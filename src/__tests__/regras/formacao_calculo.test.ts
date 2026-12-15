import { describe, it, expect } from 'vitest'
import { custoComImpostos, precoUnitario } from '../../FormacaoCalculo'

// A conta oficial do preço (CLAUDE.md, "Regras de negócio que já foram decididas"):
//   preço = custo (com IPI e ST) × (1 + markup) ÷ (1 − DIFAL)
// Imposto sobre a venda e custo fixo NÃO entram no preço: descontam da margem.
// Todo valor esperado abaixo foi calculado À MÃO a partir dessa regra, não copiado da saída da função.

describe('custoComImpostos', () => {
  it('sem imposto, o custo é o custo', () => {
    expect(custoComImpostos(100, 0, 0)).toBe(100)
  })

  it('aplica o IPI sobre o custo', () => {
    expect(custoComImpostos(100, 10, 0)).toBeCloseTo(110, 6)
  })

  it('o ST incide sobre o custo já com IPI (multiplica, não soma os percentuais)', () => {
    // 100 × 1,10 × 1,20 = 132  (somar os percentuais daria 130)
    expect(custoComImpostos(100, 10, 20)).toBeCloseTo(132, 6)
  })

  it('multiplica pelo câmbio quando o custo é em moeda estrangeira', () => {
    expect(custoComImpostos(10, 0, 0, 5)).toBeCloseTo(50, 6)
  })

  it('câmbio vazio ou zero vale 1, não zera o custo', () => {
    expect(custoComImpostos(100, 0, 0, 0)).toBe(100)
    expect(custoComImpostos(100, 0, 0, undefined)).toBe(100)
  })

  it('aceita número escrito como texto', () => {
    expect(custoComImpostos('100', '10', '0')).toBeCloseTo(110, 6)
  })

  it('valor que não é número vale zero, nunca NaN', () => {
    expect(custoComImpostos('abc', 10, 10)).toBe(0)
    expect(custoComImpostos(null, null, null)).toBe(0)
    expect(custoComImpostos(100, 'x', undefined)).toBe(100)
  })
})

describe('precoUnitario', () => {
  it('markup de 50% sobre o custo com imposto', () => {
    // 110 × 1,5 ÷ 1 = 165
    expect(precoUnitario(110, 50, 0)).toBeCloseTo(165, 6)
  })

  it('sem markup nem DIFAL o preço é o custo', () => {
    expect(precoUnitario(110, 0, 0)).toBe(110)
  })

  it('o markup é multiplicador (por fora): 100% dobra o preço, não o zera', () => {
    // regressão registrada no código: o cálculo antigo "por dentro" dava preço zerado com markup de 100%
    expect(precoUnitario(100, 100, 0)).toBeCloseTo(200, 6)
  })

  it('o DIFAL divide o preço: 100 × 1,5 ÷ 0,9', () => {
    expect(precoUnitario(100, 50, 10)).toBeCloseTo(166.6667, 3)
  })

  it('DIFAL de 100% ou mais não tem preço possível: devolve zero', () => {
    expect(precoUnitario(100, 50, 100)).toBe(0)
    expect(precoUnitario(100, 50, 120)).toBe(0)
  })

  it('markup ou DIFAL que não são número valem zero', () => {
    expect(precoUnitario(100, 'abc', 'xyz')).toBe(100)
    expect(precoUnitario(100, null, undefined)).toBe(100)
  })

  it('custo que não é número dá preço zero, nunca NaN', () => {
    expect(precoUnitario(Number.NaN, 50, 10)).toBe(0)
  })

  describe('modo tabela: o percentual é DESCONTO sobre o preço de tabela', () => {
    it('20% de desconto sobre 1000 = 800', () => {
      expect(precoUnitario(1000, 20, 0, true)).toBeCloseTo(800, 6)
    })

    it('o DIFAL também divide: 800 ÷ 0,8 = 1000', () => {
      expect(precoUnitario(1000, 20, 20, true)).toBeCloseTo(1000, 6)
    })

    it('desconto de 100% zera o preço', () => {
      expect(precoUnitario(1000, 100, 0, true)).toBe(0)
    })
  })
})

describe('a conta oficial inteira (custo → preço)', () => {
  it('custo 200, IPI 5%, ST 10%, markup 30%, DIFAL 10%', () => {
    // custo com imposto = 200 × 1,05 × 1,10 = 231
    // preço = 231 × 1,30 ÷ 0,90 = 300,3 ÷ 0,9 = 333,6667
    const custo = custoComImpostos(200, 5, 10)
    expect(custo).toBeCloseTo(231, 6)
    expect(precoUnitario(custo, 30, 10)).toBeCloseTo(333.6667, 3)
  })
})
