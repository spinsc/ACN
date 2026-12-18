// PCP 3.4: a lista desatualizada em relação à estrutura. Dados inventados.
import { describe, expect, it } from 'vitest';
import { diferencaPendente, lerFoto, mudancaDesdeAFoto, novaFoto } from '../../BomDefasada';
import { diferencaDeMaterial } from '../../CalculoDaEstrutura';
import { alcancadaPelaMudanca, textoDasAfetadas } from '../../OpsAfetadas';
import { fraseDaListaNaEntrega, textoDaEntregaDoItem } from '../../PedidoDevRegras';

const l = (item_id: string, quantidade: number, extra: Record<string, unknown> = {}) => ({ item_id, nome: 'ZZ ' + item_id, unidade: 'UN', quantidade, ...extra });
const resumo = (d: { item_id: string | null; delta: number }[]) => d.map((x) => `${x.item_id}:${x.delta}`).sort();

describe('a foto da estrutura', () => {
  it('guarda só o que a comparação usa, com o pai quando há', () => {
    const f = novaFoto('carro', [l('chicote', 1, { pai_item_id: 'sirene', pai_nome: 'SIRENE', preco: 99 })], new Date('2026-12-18T12:00:00Z'));
    expect(f).toEqual({ em: '2026-12-18T12:00:00.000Z', veiculo_id: 'carro', linhas: [{ item_id: 'chicote', nome: 'ZZ chicote', codigo: '', unidade: 'UN', quantidade: 1, pai_item_id: 'sirene', pai_nome: 'SIRENE' }] });
  });
  it('o que não é foto vale como "ninguém guardou"', () => {
    for (const v of [null, undefined, 'x', {}, { linhas: 'x' }]) expect(lerFoto(v)).toBeNull();
    expect(lerFoto({ linhas: [] })?.linhas).toEqual([]);
  });
});

describe('o que mudou desde que a lista foi montada', () => {
  const foto = novaFoto('carro', [l('chicoteA', 1), l('parafuso', 4)]);
  const hoje = [l('chicoteB', 1), l('parafuso', 4)];

  it('sai o que a estrutura deixou de pedir e entra o novo', () => {
    expect(resumo(mudancaDesdeAFoto(foto, hoje, [l('chicoteA', 1), l('parafuso', 4)]))).toEqual(['chicoteA:-1', 'chicoteB:1']);
  });
  it('estrutura igual: nada, mesmo que o PCP tenha mexido na lista', () => {
    expect(mudancaDesdeAFoto(foto, [l('chicoteA', 1), l('parafuso', 4)], [l('parafuso', 2)])).toEqual([]);
  });
  it('sem foto (lista montada antes): não avisa', () => {
    expect(mudancaDesdeAFoto(null, hoje, [l('chicoteA', 1)])).toEqual([]);
  });
  it('lista vazia não está desatualizada', () => {
    expect(mudancaDesdeAFoto(foto, hoje, [])).toEqual([]);
    expect(mudancaDesdeAFoto(foto, hoje, [{ item_id: null, nome: '  ', quantidade: 1 }])).toEqual([]);
  });
  it('a lista que já acompanhou não avisa', () => {
    expect(mudancaDesdeAFoto(foto, hoje, [l('chicoteB', 1), l('parafuso', 4)])).toEqual([]);
  });
  it('não manda pôr o que o PCP já pôs à mão', () => {
    expect(resumo(mudancaDesdeAFoto(foto, hoje, [l('chicoteA', 1), l('chicoteB', 1), l('parafuso', 4)]))).toEqual(['chicoteA:-1']);
  });
  it('a quantidade que só aumentou entra pela diferença que falta', () => {
    const mais = [l('chicoteA', 1), l('parafuso', 6)];
    expect(resumo(mudancaDesdeAFoto(foto, mais, [l('chicoteA', 1), l('parafuso', 5)]))).toEqual(['parafuso:1']);
  });
  it('não manda tirar mais do que a lista tem', () => {
    const menos = [l('chicoteA', 1)];
    expect(resumo(mudancaDesdeAFoto(foto, menos, [l('chicoteA', 1), l('parafuso', 3)]))).toEqual(['parafuso:-3']);
  });
  it('o mesmo item sob dois pais não conta a falta duas vezes', () => {
    const antes = [l('parafuso', 2, { pai_item_id: 'a' }), l('parafuso', 2, { pai_item_id: 'b' })];
    const depois = [l('parafuso', 4, { pai_item_id: 'a' }), l('parafuso', 4, { pai_item_id: 'b' })];
    expect(diferencaPendente(diferencaDeMaterial(antes, depois), [l('parafuso', 7)], depois).map((d) => d.delta)).toEqual([1]);
  });
});

describe('o aviso da Engenharia e da entrega do desenvolvimento', () => {
  const op = (opl: string, status_geral: string) => ({ opl, status_geral });
  it('separa quem está no PCP, no Almoxarifado e com o kit separado', () => {
    const t = textoDasAfetadas([op('A2', 'Em Espera PCP'), op('A1', 'Em Espera PCP'), op('A3', 'Aguardando Almox'), op('A4', 'Kit OK - Aguardando PCP')]);
    expect(t).toContain('4 OPs ficaram');
    expect(t).toContain('Na fila do PCP (ele vê "BOM defasada"): A1, A2.');
    expect(t).toContain('No Almoxarifado: A3.');
    expect(t).toContain('Com o kit já separado: A4.');
    expect(t).toContain('puxa a OP de volta');
  });
  it('só na fila do PCP não manda puxar de volta; nenhuma OP não avisa', () => {
    expect(textoDasAfetadas([op('A1', 'Devolvida PCP')])).not.toContain('puxa a OP de volta');
    expect(textoDasAfetadas([])).toBe('');
  });
  it('a mudança alcança pelo carro ou pelo item vendido; sem nenhum dos dois, todas', () => {
    const o = { veiculo_id: 'carro', itens_vendidos: [{ item_id: 'sirene' }] };
    expect(alcancadaPelaMudanca(o, { veiculoId: 'carro' })).toBe(true);
    expect(alcancadaPelaMudanca(o, { itemId: 'sirene' })).toBe(true);
    expect(alcancadaPelaMudanca(o, { veiculoId: 'outro', itemId: 'barra' })).toBe(false);
    expect(alcancadaPelaMudanca(o, {})).toBe(true);
  });
  it('a frase da entrega diz o que sai e entra, e diz quando não conferiu', () => {
    expect(fraseDaListaNaEntrega([])).toBe('');
    expect(fraseDaListaNaEntrega([{ opl: 'A1', mudou: 'entra 1 UN ZZ' }])).toContain('A1 (entra 1 UN ZZ)');
    expect(fraseDaListaNaEntrega([1, 2, 3, 4].map((n) => ({ opl: 'A' + n, mudou: 'x' })))).toContain('e mais 1 OP.');
    expect(fraseDaListaNaEntrega([], true)).toContain('Não foi possível conferir');
    expect(textoDaEntregaDoItem({ opl: 'A1', item: 'ZZ', entregues: 1, total: 2, lista: 'Frase.' }).endsWith('(1 de 2). Frase.')).toBe(true);
  });
});
