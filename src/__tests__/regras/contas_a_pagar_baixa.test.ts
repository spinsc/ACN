import { describe, it, expect } from 'vitest'
import {
  comprovanteEscolhido, comprovantesDoCartao, contaDaBaixaEmLote, erroDaBaixa, erroDaBaixaEmLote, erroDoRegistro, idDoPagamentoDoTitulo, observacaoDoPagoFora, MAXIMO_POR_BAIXA,
  type ContaParaPagar, type Titulo,
} from '../../ContasAPagar'

// 15/12/2026 (pedido do Financeiro): baixa de vários títulos de uma vez, o comprovante do cartão do pagamento de terceiro e a observação opcional do "já pago".
// Todo valor esperado abaixo foi decidido À MÃO pela regra, não copiado da saída da função. Os dados são inventados.

const HOJE = '2026-12-15'
let n = 0
const titulo = (o: Partial<Titulo> = {}): Titulo => ({
  id: 'id-' + ++n, numero: 'TP-9000' + n, empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + n, valor: 100, situacao: 'aberto', aprovado_em: '2026-12-14T10:00:00Z', travado: false,
  programado_para: HOJE, programado_conta_id: 'C1', vencimento: HOJE, pedido_terceiro: null, pago_fora: null, ...o,
} as Titulo)
const CONTAS: ContaParaPagar[] = [{ id: 'C1', empresa: 'ACN', apelido: 'BB ACN', ativo: true }, { id: 'C2', empresa: 'DETECH', apelido: 'Sicredi DETECH', ativo: true }, { id: 'C3', empresa: 'ACN', apelido: 'Outra', ativo: true }]
const PDF = { name: 'comprovante.pdf', size: 1000, type: 'application/pdf' }
const lote = (titulos: Titulo[], o: Partial<Parameters<typeof erroDaBaixaEmLote>[0]> = {}) =>
  erroDaBaixaEmLote({ titulos, linhas: {}, pago_em: HOJE, contaPorEmpresa: { ACN: 'C1', DETECH: 'C2' }, comCartao: {}, arquivo: PDF, ...o }, CONTAS, HOJE)

describe('o comprovante que já está no cartão do pagamento de terceiro', () => {
  const anexo = (id: string, tipo: string, nome: string, criado_em: string) => ({ id, tipo, nome, url: 'privado:terceiros/pagamentos/p1/' + nome, criado_em })
  it('só vale o anexado como comprovante, em PDF ou imagem, e o mais novo vem primeiro', () => {
    const lista = comprovantesDoCartao([
      anexo('1', 'comprovante', 'antigo.pdf', '2026-12-01T10:00:00Z'), anexo('2', 'nota_fiscal', 'nota.pdf', '2026-12-09T10:00:00Z'),
      anexo('3', 'comprovante', 'novo.JPG', '2026-12-10T10:00:00Z'), anexo('4', 'comprovante', 'planilha.xlsx', '2026-12-11T10:00:00Z'), anexo('5', 'outro', 'x.pdf', '2026-12-12T10:00:00Z'),
    ])
    expect(lista.map(a => a.id)).toEqual(['3', '1'])
    expect(lista[0].valor).toBe('privado:terceiros/pagamentos/p1/novo.JPG')
  })
  it('sem a pessoa mexer vem o primeiro; "outro arquivo" é nenhum; o que sumiu volta ao primeiro', () => {
    const op = [{ id: 'a', nome: 'a.pdf', valor: 'x' }, { id: 'b', nome: 'b.pdf', valor: 'y' }]
    expect(comprovanteEscolhido(op, undefined)?.id).toBe('a')
    expect(comprovanteEscolhido(op, 'b')?.id).toBe('b')
    expect(comprovanteEscolhido(op, '')).toBeNull()
    expect(comprovanteEscolhido(op, 'sumiu')?.id).toBe('a')
    expect(comprovanteEscolhido([], undefined)).toBeNull()
  })
  it('o pedido de terceiro é achado pelo resumo ou pela chave do título; nas outras origens não há', () => {
    expect(idDoPagamentoDoTitulo(titulo({ origem: 'terceiro', chave: 'terceiro:abc' }))).toBe('abc')
    expect(idDoPagamentoDoTitulo(titulo({ origem: 'nota_parcela', chave: 'terceiro:abc' }))).toBeNull()
  })
  it('na baixa, o do cartão dispensa o arquivo; sem nenhum dos dois, pede o comprovante', () => {
    const b = { pago_em: HOJE, conta_id: 'C1', juros: '', multa: '', desconto: '' }
    expect(erroDaBaixa(titulo(), b, CONTAS, null, HOJE, true)).toBe('')
    expect(erroDaBaixa(titulo(), b, CONTAS, null, HOJE, false)).toBe('Anexe o comprovante do pagamento.')
  })
})

describe('dar baixa em vários títulos de uma vez', () => {
  it('um arquivo vale para os que não têm o do cartão; com todos no cartão não precisa de arquivo', () => {
    const a = titulo(), b = titulo({ valor: 50 })
    expect(lote([a, b])).toBe('')
    expect(lote([a, b], { arquivo: null, comCartao: { [a.id]: true, [b.id]: true } })).toBe('')
    expect(lote([a, b], { arquivo: null, comCartao: { [a.id]: true } })).toBe(`${b.numero}: Anexe o comprovante do pagamento.`)
    expect(lote([a], { arquivo: { name: 'x.exe', size: 10, type: 'application/x-msdownload' } })).toContain('PDF ou imagem')
  })
  it('as recusas da baixa de um valem em cada linha, com o número do título na frente', () => {
    const a = titulo(), b = titulo({ aprovado_em: null })
    expect(lote([a, b])).toBe(`${b.numero}: Este título ainda não foi aprovado: só se paga título aprovado.`)
    expect(lote([titulo({ travado: true })])).toContain('travado')
    expect(lote([a], { pago_em: '2026-12-16' })).toContain('até hoje')
    expect(lote([titulo({ empresa: 'DETECH' })], { contaPorEmpresa: { DETECH: 'C1' } })).toContain('é da ACN; o título é da DETECH')
    expect(lote([a], { linhas: { [a.id]: { juros: '', multa: '', desconto: '100' } } })).toContain('zero ou menos')
  })
  it('lista vazia e mais de 50 são recusadas', () => {
    expect(lote([])).toBe('Nenhum título para dar baixa.')
    expect(MAXIMO_POR_BAIXA).toBe(50)
    expect(lote(Array.from({ length: 51 }, () => titulo()))).toBe('Dê baixa em até 50 títulos de uma vez.')
    expect(lote(Array.from({ length: 50 }, () => titulo()))).toBe('')
  })
  it('a conta sugerida é a programada só quando todos da empresa estão na mesma', () => {
    expect(contaDaBaixaEmLote([titulo(), titulo()], 'ACN')).toBe('C1')
    expect(contaDaBaixaEmLote([titulo(), titulo({ programado_conta_id: 'C3' })], 'ACN')).toBe('')
    expect(contaDaBaixaEmLote([titulo(), titulo({ empresa: 'DETECH', programado_conta_id: 'C2' })], 'DETECH')).toBe('C2')
  })
})

describe('"já pago" sem observação', () => {
  const poder = { admin: true, gerente: false, limite: 5000, perfis: [], eu_id: 'U', pagos_fora_ate: '2026-12-31' }
  it('registra sem observação nenhuma, e o texto fixo do banco não aparece como observação', () => {
    const a = titulo({ aprovado_em: null, programado_para: null })
    expect(erroDoRegistro({ titulos: [a], linhas: { [a.id]: { pago_em: HOJE, juros: '', desconto: '' } }, contaPorEmpresa: { ACN: 'C1' }, motivo: '', arquivo: null }, CONTAS, poder, HOJE)).toBe('')
    expect(observacaoDoPagoFora({ pago_fora: 'Sem observação' })).toBe('')
    expect(observacaoDoPagoFora({ pago_fora: null })).toBe('')
    expect(observacaoDoPagoFora({ pago_fora: 'pago via pix' })).toBe('pago via pix')
  })
})
