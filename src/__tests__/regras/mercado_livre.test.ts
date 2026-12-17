// Mercado Livre (17/12/2026): o que é "sem nota", o que pode ser juntado numa cobrança e os totais. Dados inventados, contas feitas à mão.
import { describe, expect, it } from 'vitest';
import {
  ehMercadoLivre, lerResposta, situacaoDaNota, passaNoFiltroDoMl, combinaComABusca, totalDasCompras, resumoDoMl, motivoQueNaoMarca, erroDaJuncao, emBlocos, avisoDoTitulo,
  erroDoMotivoSemNota, type CompraML, type NotaDaCompra,
} from '../../MercadoLivreRegras';

const nota = (mais: Partial<NotaDaCompra> = {}): NotaDaCompra => ({
  chave: 'k1', numero: 123, serie: 1, emitente_nome: 'Loja Ímã Ltda', emissao_dia: '2026-12-03', valor: 80, cancelada: false, titulos: [], ...mais,
});
const compra = (mais: Partial<CompraML> = {}): CompraML => ({
  compra: 'p:1:a', tipo: 'pedido', pagamento_id: 'g1', pedido_id: '1', cotacao_id: 'a', numero_pedido: 'PC-00001', fornecedor: 'Mercado Livre', descricao: '', forma: 'credito', cartao_id: 'c1',
  cartao: 'Cartão A', parcelas: 1, dia: '2026-12-02', empresa: 'ACN', empresa_compra: 'ACN', estorno: false, valor: 80, comprador: 'Pessoa Um', fatura_mes: '2026-12-01',
  notas: [], sem_nota: null, cobranca: null, ...mais,
});

describe('o que é Mercado Livre', () => {
  it('reconhece o nome como o Compras escreve, sem confundir supermercado', () => {
    expect(ehMercadoLivre('Mercado Livre')).toBe(true);
    expect(ehMercadoLivre('MERCADOLIVRE - loja x')).toBe(true);
    expect(ehMercadoLivre('Giassi Supermercados')).toBe(false);
    expect(ehMercadoLivre('Mercado Gesso')).toBe(false);
    expect(ehMercadoLivre(null)).toBe(false);
  });
});

describe('situação da nota', () => {
  it('sem nada é sem nota; com nota válida tem nota; nota cancelada não vale', () => {
    expect(situacaoDaNota(compra())).toBe('sem_nota');
    expect(situacaoDaNota(compra({ notas: [nota()] }))).toBe('com_nota');
    expect(situacaoDaNota(compra({ notas: [nota({ cancelada: true })] }))).toBe('sem_nota');
  });
  it('o motivo justifica; a nota vale mais que o motivo; estorno não pede nota', () => {
    const motivo = { motivo: 'pessoa física', por: 'Alguém', em: '2026-12-05' };
    expect(situacaoDaNota(compra({ sem_nota: motivo }))).toBe('justificada');
    expect(situacaoDaNota(compra({ sem_nota: motivo, notas: [nota()] }))).toBe('com_nota');
    expect(situacaoDaNota(compra({ estorno: true, valor: -10 }))).toBe('estorno');
    expect(erroDoMotivoSemNota(' abc ')).toContain('5 letras');
    expect(erroDoMotivoSemNota('pessoa física')).toBe('');
  });
});

describe('totais e filtros', () => {
  const lista = [
    compra({ compra: 'a', valor: 80.1 }),
    compra({ compra: 'b', valor: 0.2, notas: [nota()] }),
    compra({ compra: 'c', valor: -10, estorno: true }),
    compra({ compra: 'd', valor: 50, forma: '', cartao_id: '', cartao: '' }),
  ];
  it('soma em centavos (o estorno diminui) e não inventa total quando falta um valor', () => {
    expect(totalDasCompras(lista)).toBe(120.3);
    expect(totalDasCompras([...lista, compra({ valor: null })])).toBeNull();
  });
  it('resumo: sem nota são as sem nota nem motivo (estorno fora)', () => {
    expect(resumoDoMl(lista)).toEqual({ total: 4, semNota: 2, valorSemNota: 130.1, semForma: 1, valor: 120.3 });
  });
  it('filtros e busca sem acento, pelo vendedor e pelo número da nota', () => {
    expect(lista.filter(c => passaNoFiltroDoMl(c, 'sem_nota')).map(c => c.compra)).toEqual(['a', 'd']);
    expect(lista.filter(c => passaNoFiltroDoMl(c, 'sem_forma')).map(c => c.compra)).toEqual(['d']);
    expect(lista.filter(c => passaNoFiltroDoMl(c, 'com_nota')).map(c => c.compra)).toEqual(['b']);
    expect(lista.filter(c => combinaComABusca(c, 'ima 123')).map(c => c.compra)).toEqual(['b']);
    expect(combinaComABusca(compra(), '')).toBe(true);
    expect(combinaComABusca(compra(), 'pc-00001 pessoa')).toBe(true);
  });
});

describe('juntar numa cobrança', () => {
  const a = compra({ compra: 'a' }); const b = compra({ compra: 'b', valor: 20 });
  it('pede duas, a mesma forma, o mesmo cartão e as mesmas parcelas', () => {
    expect(erroDaJuncao([a])).toContain('duas');
    expect(erroDaJuncao([a, b])).toBe('');
    expect(erroDaJuncao([a, compra({ compra: 'x', forma: 'pix', cartao_id: '' })])).toContain('forma só');
    expect(erroDaJuncao([a, compra({ compra: 'x', cartao_id: 'c2' })])).toContain('forma só');
    expect(erroDaJuncao([a, compra({ compra: 'x', parcelas: 3 })])).toContain('parcelas');
  });
  it('no Pix as parcelas não contam', () => {
    const pix = { forma: 'pix', cartao_id: '', cartao: '' };
    expect(erroDaJuncao([compra({ compra: 'x', ...pix }), compra({ compra: 'y', ...pix, parcelas: 2 })])).toBe('');
  });
  it('não marca o que já está junto, o estorno e o que não tem forma', () => {
    expect(motivoQueNaoMarca(a)).toBe('');
    expect(motivoQueNaoMarca(compra({ cobranca: { id: 'z', identificacao: '' } }))).toContain('Já está');
    expect(motivoQueNaoMarca(compra({ estorno: true }))).toContain('Estorno');
    expect(motivoQueNaoMarca(compra({ forma: '' }))).toContain('forma');
  });
  it('a cobrança vira um bloco só, com o total de todas mesmo que o filtro esconda uma', () => {
    const cob = { id: 'z', identificacao: 'ML 9' };
    const todas = [compra({ compra: 'a', cobranca: cob }), compra({ compra: 'b', valor: 20, cobranca: cob, notas: [nota()] }), compra({ compra: 'c', valor: 5 })];
    const blocos = emBlocos(todas.filter(c => passaNoFiltroDoMl(c, 'sem_nota')), todas);
    expect(blocos.map(x => [x.chave, x.compras.length, x.total])).toEqual([['cob:z', 2, 100], ['c', 1, 5]]);
  });
});

describe('o título da nota em Contas a pagar', () => {
  const t = (situacao: string, no_cartao = false) => ({ numero: 'TP-00009', situacao, no_cartao });
  it('compra no cartão com título aberto é alerta; no Pix é só informação', () => {
    expect(avisoDoTitulo(compra(), nota({ titulos: [t('aberto')] }))).toMatchObject({ alerta: true });
    expect(avisoDoTitulo(compra({ forma: 'pix' }), nota({ titulos: [t('aberto')] }))).toEqual({ texto: 'TP-00009 em Contas a pagar: se já foi pago no Mercado Livre, dê só a baixa.', alerta: false });
  });
  it('saiu pelo cartão, pago, ou a pessoa não vê as contas', () => {
    expect(avisoDoTitulo(compra(), nota({ titulos: [t('cancelado', true)] }))?.texto).toContain('fatura');
    expect(avisoDoTitulo(compra({ forma: 'pix' }), nota({ titulos: [t('pago')] }))?.texto).toBe('TP-00009 pago.');
    expect(avisoDoTitulo(compra(), nota({ titulos: null }))).toBeNull();
  });
});

describe('a resposta do banco', () => {
  it('fora do formato é erro, nunca "nenhuma compra"', () => {
    expect(lerResposta(null)).toBeNull();
    expect(lerResposta({ ver_valores: true })).toBeNull();
    expect(lerResposta({ ver_valores: true, compras: [{ compra: 'a' }] })).toBeNull();
    expect(lerResposta({ ver_valores: true, compras: [] })).toEqual({ compras: [], verValores: true });
  });
  it('lê os campos e deixa sem valor o que não veio', () => {
    const r = lerResposta({ ver_valores: false, compras: [{ compra: 'p:1:a', tipo: 'pedido', numero_pedido: 'PC-1', valor: null, parcelas: null, sem_nota: null, cobranca: null,
      notas: [{ chave: 'k', numero: '7', emitente_nome: 'V', titulos: null }] }] });
    expect(r?.compras[0]).toMatchObject({ compra: 'p:1:a', valor: null, parcelas: 1, forma: '', notas: [{ numero: 7, titulos: null, cancelada: false }] });
  });
});
