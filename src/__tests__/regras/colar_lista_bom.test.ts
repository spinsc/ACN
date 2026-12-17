import { describe, it, expect } from 'vitest';
import { lerColado, conferirColado, avisarOQueJaEsta, paraABom, resumoDoColado, LIMITE_DE_LINHAS_COLADAS } from '../../ColarListaDaBom';
import type { ItemDaCarga } from '../../CargaDeSaldo';

const item = (id: string, codigo: string, extra: Partial<ItemDaCarga> = {}): ItemDaCarga => ({
  id, codigo, nome: 'ZZ ITEM ' + codigo, unidade: 'UN', categoria: 'PECA', ativo: true, controla_estoque: false, estoque_atual: 0, local_estoque: null, tem_inacabado: false, eh_conjunto_instalacao: false, ...extra,
});
const ITENS = [item('a', '33'), item('b', '305'), item('c', '1687', { eh_conjunto_instalacao: true }), item('d', '900', { ativo: false }),
  item('e', '50', { unidade: 'MT' }), item('f', '70', { categoria: 'GENERICO' }), item('g', '80'), item('h', '80')];
const conferir = (texto: string) => conferirColado(lerColado(texto).linhas, ITENS);

describe('PCP 2.4: ler a lista colada', () => {
  it('ponto e vírgula, tabulação do Excel e espaço', () => {
    for (const t of ['33;2\n305;8', '33\t2\n305\t8', '33 2\n305 8']) {
      expect(lerColado(t).linhas.map((l) => [l.codigo, l.quantidade])).toEqual([['33', '2'], ['305', '8']]);
    }
  });
  it('com os títulos aceita outras colunas, em qualquer ordem', () => {
    const r = lerColado('Descrição\tCódigo\tQtd\tUn\nsirene\t33\t2\tUN');
    expect(r.erro).toBe('');
    expect(r.linhas).toEqual([{ linha: 2, codigo: '33', quantidade: '2', unidade: 'UN' }]);
  });
  it('sem títulos, mais de duas colunas é recusado; títulos sem quantidade também', () => {
    expect(lerColado('33;sirene;2').erro).toMatch(/copie também os títulos/);
    expect(lerColado('Código;Nome\n33;x').erro).toMatch(/coluna da quantidade/);
    expect(lerColado('   ').erro).toBe('Não há nada para ler.');
    expect(lerColado('Código;Quantidade').erro).toMatch(/só achei os títulos/i);
  });
  it('tem um limite de linhas', () => {
    expect(lerColado(Array.from({ length: LIMITE_DE_LINHAS_COLADAS + 1 }, () => '33;1').join('\n')).erro).toMatch(/no máximo 500/);
  });
});

describe('PCP 2.4: conferir com o cadastro', () => {
  it('casa pelo código e a quantidade em branco nunca vale zero', () => {
    const r = conferir('33;2\n305;\n305;1,5');
    expect(r.semQuantidade).toBe(1);
    expect(r.prontas.map((p) => [p.item_id, p.quantidade])).toEqual([['a', 2], ['b', 1.5]]);
    expect(r.problemas).toEqual([]);
  });
  it('o mesmo código em duas linhas é somado e a tela diz', () => {
    const r = conferir('33;2\n33;3');
    expect(r.prontas).toHaveLength(1);
    expect(r.prontas[0].quantidade).toBe(5);
    expect(r.prontas[0].avisos).toEqual(['somei as 2 linhas deste código']);
  });
  it('barra o que não pode entrar, com o motivo e a linha', () => {
    const r = conferir('999;1\n900;1\n1687;1\n80;1\n33;0\n33;abc\n33;-1\n;2');
    expect(r.prontas).toEqual([]);
    expect(r.problemas.map((p) => [p.linha, p.motivo.split(/[.:]/)[0]])).toEqual([
      [1, 'Código não encontrado no cadastro de itens (kit ou produto se busca pelo nome)'],
      [2, 'Item desativado no cadastro'],
      [3, 'O Conjunto Elétrico não é material'],
      [4, 'Há 2 itens com este código no cadastro'],
      [5, 'Quantidade zero'],
      [6, 'Quantidade inválida'],
      [7, 'Quantidade inválida'],
      [8, 'Linha sem código'],
    ]);
  });
  it('unidade diferente barra; a mesma unidade com outro nome passa; serviço só avisa', () => {
    const r = conferirColado(lerColado('Código;Quantidade;Un\n50;3;UN\n50;3;metros\n70;1;und').linhas, ITENS);
    expect(r.problemas).toHaveLength(1);
    expect(r.problemas[0].motivo).toMatch(/Unidade diferente/);
    expect(r.prontas.map((p) => p.item_id)).toEqual(['e', 'f']);
    expect(r.prontas[1].avisos.join()).toMatch(/GENERICO/);
  });
  it('avisa o que a BOM da janela já tem (mesmo sob outro pai) e a linha que entra não leva o aviso', () => {
    const r = avisarOQueJaEsta(conferir('33;2\n305;1'), [{ item_id: 'a', quantidade: 4 }, { item_id: 'a', quantidade: 2 }]);
    expect(r.prontas[0].avisos.join()).toMatch(/a BOM já tem 6 deste item/);
    expect(r.prontas[1].avisos).toEqual([]);
    expect(paraABom(r.prontas)[0]).toEqual({ item_id: 'a', codigo: '33', nome: 'ZZ ITEM 33', unidade: 'UN', quantidade: 2, descricao: '', nao_cadastrado: false });
  });
  it('o resumo conta as três coisas', () => {
    expect(resumoDoColado(conferir('33;2\n999;1\n305;'))).toBe('1 item pronto · 1 linha com problema · 1 linha sem quantidade (fica de fora)');
  });
});
