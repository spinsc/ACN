import { describe, it, expect } from 'vitest'
import { custoComImpostos, precoUnitario } from '../../FormacaoCalculo'

// Golden datasets (ver README.md desta pasta): cada pasta tem entrada.json e esperado.json, e o calculador da pasta
// (o MESMO nome) roda a função do sistema sobre a entrada. O esperado foi conferido à mão; nunca se copia a saída do código para ele.

interface ItemDeEntrada {
  nome: string
  custo_unit: number
  ipi_pct: number
  st_pct: number
  fx: number
  markup_pct: number
  difal_pct: number
  modoTabela?: boolean
}

interface ItemDeSaida {
  nome: string
  custoComImpostos: number
  precoUnitario: number
}

type Calculador = (entrada: unknown) => unknown

/** O JSON vem sem tipo: confere o formato aqui, para um arquivo mal escrito dar erro claro e não um NaN. */
function itensDeEntrada(entrada: unknown): ItemDeEntrada[] {
  const itens = (entrada as { itens?: unknown } | null)?.itens
  if (!Array.isArray(itens)) throw new Error('entrada.json sem a lista "itens"')
  return itens as ItemDeEntrada[]
}

// um calculador por pasta de caso
const calculadores: Record<string, Calculador> = {
  formacao_preco: (entrada) => ({
    itens: itensDeEntrada(entrada).map((it): ItemDeSaida => {
      const custo = custoComImpostos(it.custo_unit, it.ipi_pct, it.st_pct, it.fx)
      return {
        nome: it.nome,
        custoComImpostos: custo,
        precoUnitario: precoUnitario(custo, it.markup_pct, it.difal_pct, it.modoTabela === true),
      }
    }),
  }),
}

const entradas = import.meta.glob('./*/entrada.json', { eager: true, import: 'default' })
const esperados = import.meta.glob('./*/esperado.json', { eager: true, import: 'default' })

const pastaDe = (caminho: string) => caminho.split('/')[1]

/** Compara em 4 casas: a conta é de ponto flutuante, o esperado é escrito à mão. */
function arredondar(valor: unknown): unknown {
  if (typeof valor === 'number') return Number(valor.toFixed(4))
  if (Array.isArray(valor)) return valor.map(arredondar)
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, arredondar(v)]))
  }
  return valor
}

describe('golden datasets', () => {
  const pastas = Object.keys(entradas).map(pastaDe)

  it('existe pelo menos um caso', () => {
    expect(pastas.length).toBeGreaterThan(0)
  })

  it('toda pasta de caso tem entrada.json E esperado.json', () => {
    const comEsperado = Object.keys(esperados).map(pastaDe).sort()
    expect([...pastas].sort()).toEqual(comEsperado)
  })

  it('toda pasta de caso tem o seu calculador neste arquivo', () => {
    const semCalculador = pastas.filter((p) => !(p in calculadores))
    expect(semCalculador, 'pasta sem calculador em golden.test.ts').toEqual([])
  })

  it.each(pastas)('%s: o resultado do sistema bate com o esperado.json', (pasta) => {
    const calcular = calculadores[pasta]
    if (!calcular) throw new Error(`falta o calculador de "${pasta}"`)
    const entrada = entradas[`./${pasta}/entrada.json`]
    const esperado = esperados[`./${pasta}/esperado.json`]
    expect(arredondar(calcular(entrada))).toEqual(arredondar(esperado))
  })
})
