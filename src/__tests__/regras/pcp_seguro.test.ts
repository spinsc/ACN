import { describe, it, expect } from 'vitest'
import {
  resultadoDaGravacao, fraseDaFalhaDeGravacao, fraseDoLoteQueParou, podeLiberarProducao, prontoParaEmbalagem, precisaDoPcp,
  desfechoDoKiting, somarLinhas, repetidasNaSoma, retratoDaBom, retratoDasLinhas, bomFoiMexida, bomMudouNoBanco, ETAPAS_DA_TRIAGEM, KIT_COM_PENDENCIA,
} from '../../PcpSeguro'

// Onda 0 do plano do PCP (PLANO_PCP.md, 15/12/2026): as regras que protegem o trabalho do PCP e as OPs.
// Todo valor esperado abaixo foi calculado À MÃO a partir da regra, não copiado da saída da função. A prova de que estes testes pegam cada defeito
// (67 defeitos plantados de propósito) está em ferramentas/teste_enderecos/plantar_defeitos_pcp_seguro.mjs; o mesmo teste, mais a fiação das telas, em teste_pcp_seguro_regras.mjs.

describe('gravar só vale se a linha foi gravada (0.1)', () => {
  it('"ok, 0 linhas" é OP que mudou: nada foi gravado, e a tela não pode dizer "liberada"', () => {
    expect(resultadoDaGravacao(null, [])).toBe('mudou')
    expect(resultadoDaGravacao(null, null)).toBe('mudou')
  })
  it('o erro do banco é erro, mesmo que venha uma lista; uma linha devolvida é gravada', () => {
    expect(resultadoDaGravacao({ message: 'falhou' }, [{ id: '1' }])).toBe('erro')
    expect(resultadoDaGravacao(null, [{ id: '1' }])).toBe('gravou')
  })
  it('as frases de falha são as vermelhas ("Não foi possível") e dizem a OP', () => {
    expect(fraseDaFalhaDeGravacao('erro', 'A1', 'liberar a OP A1 para a Produção', 'servidor fora')).toBe('Não foi possível liberar a OP A1 para a Produção: servidor fora')
    expect(fraseDaFalhaDeGravacao('mudou', 'A7', 'x', '')).toMatch(/A7.*mudou de etapa.*Nada foi gravado/)
    expect(fraseDoLoteQueParou('A1/03', 'erro', 'fora', 2, 'foram liberadas')).toMatch(/^Não foi possível concluir o lote: parou na OP A1\/03 \(fora\)\. 2 unidade\(s\) foram liberadas e as demais continuam como estavam/)
  })
})

describe('o que o PCP pode liberar (0.5)', () => {
  const op = (status_geral: string, status_almox: string | null = null) => ({ status_geral, status_almox })
  it('kit 100% libera a produção; kit com pendência libera só com a OP ainda na fila do Almoxarifado', () => {
    expect(podeLiberarProducao(op('Kit OK - Aguardando PCP', 'Kit OK'), false)).toBe(true)
    expect(podeLiberarProducao(op('Aguardando Almox', KIT_COM_PENDENCIA), false)).toBe(true)
  })
  it('a marca de pendência que sobrou numa OP devolvida ao PCP ou em retrabalho NÃO dá o botão', () => {
    for (const e of ['Em Espera PCP', 'Devolvida PCP', 'Retrabalho']) expect(podeLiberarProducao(op(e, KIT_COM_PENDENCIA), false)).toBe(false)
  })
  it('OP de envio nunca vai à produção; com o kit fechado segue para a embalagem', () => {
    expect(podeLiberarProducao(op('Kit OK - Aguardando PCP', 'Kit OK'), true)).toBe(false)
    expect(prontoParaEmbalagem(op('Kit OK - Aguardando PCP', 'Kit OK'), true)).toBe(true)
    expect(prontoParaEmbalagem(op('Kit OK - Aguardando PCP', 'Kit OK'), false)).toBe(false)
  })
  it('pede ação do PCP: triagem nova, produção ou embalagem pronta; devolvida e retrabalho só acompanham', () => {
    expect(precisaDoPcp(op('Em Espera PCP'), false)).toBe(true)
    expect(precisaDoPcp(op('Kit OK - Aguardando PCP', 'Kit OK'), true)).toBe(true)
    expect(precisaDoPcp(op('Devolvida PCP'), false)).toBe(false)
    expect(precisaDoPcp(op('Retrabalho'), false)).toBe(false)
  })
  it('as etapas da triagem são as cinco do banco, sem acento', () => {
    expect([...ETAPAS_DA_TRIAGEM]).toEqual(['Em Espera PCP', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Devolvida PCP', 'Retrabalho'])
  })
})

describe('liberar o kiting (0.3)', () => {
  const tres = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  it('a janela só fecha quando não sobra nada: nenhuma saiu = continua; o lote parou no meio = continua só com as que faltam', () => {
    expect(desfechoDoKiting(tres, tres).fechar).toBe(true)
    expect(desfechoDoKiting(tres, []).fechar).toBe(false)
    const meio = desfechoDoKiting(tres, [tres[0]])
    expect(meio.fechar).toBe(false)
    expect(meio.restantes.map(o => o.id)).toEqual(['b', 'c'])
  })
  it('a unidade que outra pessoa já moveu (pulada) não segura a janela', () => {
    expect(desfechoDoKiting(tres, [tres[0], tres[2]], [tres[1]]).fechar).toBe(true)
  })
})

describe('a BOM da janela Configurar OP (0.2)', () => {
  const bom = () => [
    { item_id: 'i1', nome: 'Cabo', quantidade: 2 },
    { item_id: 'i2', nome: 'Terminal', quantidade: 4, pai_item_id: 'p1' },
  ]
  it('somar o mesmo item soma a quantidade: 2 + 3 = 5; outro pai é outra linha; a lista de entrada não muda', () => {
    const atuais = bom()
    const r = somarLinhas(atuais, [{ item_id: 'i1', nome: 'Cabo', quantidade: 3 }, { item_id: 'i2', nome: 'Terminal', quantidade: 1 }])
    expect(r.find(l => l.item_id === 'i1')?.quantidade).toBe(5)
    expect(r).toHaveLength(3)
    expect(atuais[0].quantidade).toBe(2)
  })
  it('o aviso de soma conta as linhas que já estão na BOM (mesmo item e mesmo pai), uma vez cada', () => {
    expect(repetidasNaSoma([{ item_id: '1' }, { item_id: '2' }], [{ item_id: '2' }, { item_id: '3' }, { item_id: '2' }])).toBe(1)
    expect(repetidasNaSoma([{ item_id: '1' }], [{ item_id: '1', pai_item_id: 'p' }])).toBe(0)
  })
  it('linha vazia e observação em branco não são trabalho; quantidade, ordem e observação são', () => {
    const base = retratoDaBom(bom(), '')
    expect(retratoDaBom([...bom(), { item_id: null, nome: ' ', quantidade: '' }], '  ')).toBe(base)
    expect(retratoDaBom([{ ...bom()[0], quantidade: 3 }, bom()[1]], '')).not.toBe(base)
    expect(retratoDaBom([bom()[1], bom()[0]], '')).not.toBe(base)
    expect(retratoDaBom(bom(), 'cuidado')).not.toBe(base)
  })
  it('"foi mexida" só vale depois de a BOM da janela ficar pronta; "mudou no banco" compara com o que a janela viu', () => {
    const aoAbrir = retratoDaBom(bom(), '')
    expect(bomFoiMexida(null, bom(), 'x')).toBe(false)
    expect(bomFoiMexida(aoAbrir, bom(), '')).toBe(false)
    expect(bomFoiMexida(aoAbrir, bom(), 'obs')).toBe(true)
    const viu = retratoDasLinhas(bom())
    expect(bomMudouNoBanco(viu, bom())).toBe(false)
    expect(bomMudouNoBanco(viu, [{ ...bom()[0], quantidade: 9 }, bom()[1]])).toBe(true)
    expect(bomMudouNoBanco(null, bom())).toBe(false)
  })
})
