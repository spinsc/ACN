import { describe, it, expect } from 'vitest';
import {
  chaveDoGrupo, resumoDoGrupo, gruposIguais, faltaABom, grupoDeAbertura, proximoGrupo, separarProntasDoKiting, perguntaSoAsProntas, numerosCurtos, textoDaDevolucaoDoLote,
} from '../../LoteDoPcp';

// PCP 2.6: as ações em lote. Dados inventados.
const item = (item_id: string | null, nome: string, quantidade = 1, extra = {}) => ({ item_id, nome, quantidade, ...extra });
const op = (n: number, itens: ReturnType<typeof item>[], extra = {}) => ({ id: 'u' + n, opl: `A1.2612/0${n}`, veiculo_id: 'v1', modelo: 'ZZ CARRO', status_bom: null as string | null, itens_vendidos: itens, ...extra });

describe('o que faz duas unidades serem do mesmo grupo', () => {
  it('mesmo carro e mesmos itens, em qualquer ordem', () => {
    const a = op(1, [item('i1', 'Sirene'), item('i2', 'Barra', 2)]);
    const b = op(2, [item('i2', 'Barra', 2), item('i1', 'Sirene')]);
    expect(chaveDoGrupo(a)).toBe(chaveDoGrupo(b));
  });
  it('quantidade, item, carro ou "sem estrutura" diferentes separam', () => {
    const a = op(1, [item('i1', 'Sirene')]);
    expect(chaveDoGrupo(op(2, [item('i1', 'Sirene', 2)]))).not.toBe(chaveDoGrupo(a));
    expect(chaveDoGrupo(op(2, [item('i9', 'Sirene')]))).not.toBe(chaveDoGrupo(a));
    expect(chaveDoGrupo(op(2, [item('i1', 'Sirene')], { veiculo_id: 'v2' }))).not.toBe(chaveDoGrupo(a));
    expect(chaveDoGrupo(op(2, [item('i1', 'Sirene', 1, { sem_estrutura: true })]))).not.toBe(chaveDoGrupo(a));
  });
  it('item digitado à mão (sem cadastro) conta pelo nome, sem maiúscula nem espaço nas pontas', () => {
    expect(chaveDoGrupo(op(1, [item(null, 'Suporte Especial')]))).toBe(chaveDoGrupo(op(2, [item(null, '  suporte especial ')])));
    expect(chaveDoGrupo(op(1, [item(null, 'Suporte A')]))).not.toBe(chaveDoGrupo(op(2, [item(null, 'Suporte B')])));
  });
  it('o resumo diz o carro e até três itens', () => {
    expect(resumoDoGrupo(op(1, [item('i1', 'Sirene', 2), item('i2', 'Barra')]))).toBe('ZZ CARRO · 2× Sirene, 1× Barra');
    expect(resumoDoGrupo(op(1, [item('i1', 'A'), item('i2', 'B'), item('i3', 'C'), item('i4', 'D'), item('i5', 'E')], { modelo: '' }))).toBe('1× A, 1× B, 1× C (+2)');
    expect(resumoDoGrupo(op(1, [item('i1', 'A', 1, { sem_estrutura: true })]))).toBe('ZZ CARRO · 1× A (sem estrutura)');
    expect(resumoDoGrupo(op(1, []))).toBe('ZZ CARRO · sem itens vendidos');
  });
});

const SIRENE = [item('i1', 'Sirene')], BARRA = [item('i2', 'Barra')];

describe('grupos do lote e qual a janela marca', () => {
  it('mantém a ordem em que aparecem', () => {
    const g = gruposIguais([op(1, SIRENE), op(2, BARRA), op(3, SIRENE)]);
    expect(g.map((x) => x.ops.map((o) => o.id))).toEqual([['u1', 'u3'], ['u2']]);
  });
  it('abre no primeiro grupo que ainda tem unidade sem BOM', () => {
    const g = gruposIguais([op(1, SIRENE, { status_bom: 'BOM Liberado' }), op(2, BARRA)]);
    expect(grupoDeAbertura(g)?.ops[0].id).toBe('u2');
  });
  it('com tudo configurado (rever), abre no primeiro; sem OP, nada', () => {
    const g = gruposIguais([op(1, SIRENE, { status_bom: 'BOM Liberado' }), op(2, BARRA, { status_bom: 'BOM Liberado' })]);
    expect(grupoDeAbertura(g)?.ops[0].id).toBe('u1');
    expect(grupoDeAbertura([])).toBeNull();
  });
  it('o que foi salvo nesta janela deixa de faltar', () => {
    expect(faltaABom(op(1, SIRENE), new Set())).toBe(true);
    expect(faltaABom(op(1, SIRENE), new Set(['u1']))).toBe(false);
    expect(faltaABom(op(1, SIRENE, { status_bom: 'BOM Liberado' }), new Set())).toBe(false);
  });
});

describe('depois de salvar, qual o próximo grupo', () => {
  const lote = () => gruposIguais([op(1, SIRENE), op(2, SIRENE), op(3, BARRA), op(4, [item('i3', 'Radio')])]);

  it('vai ao próximo que ainda não foi tocado', () => {
    expect(proximoGrupo(lote(), new Set(['u1', 'u2']))?.ops[0].id).toBe('u3');
    expect(proximoGrupo(lote(), new Set(['u1', 'u2', 'u3']))?.ops[0].id).toBe('u4');
    expect(proximoGrupo(lote(), new Set(['u1', 'u2', 'u3', 'u4']))).toBeNull();
  });
  it('quem a pessoa desmarcou dentro do mesmo grupo não segura a janela', () => {
    expect(proximoGrupo(gruposIguais([op(1, SIRENE), op(2, SIRENE)]), new Set(['u1']))).toBeNull();
  });
  it('grupo já configurado não entra', () => {
    const g = gruposIguais([op(1, SIRENE), op(2, BARRA, { status_bom: 'BOM Liberado' })]);
    expect(proximoGrupo(g, new Set(['u1']))).toBeNull();
  });
});

describe('liberar o kiting só das prontas', () => {
  const tres = [op(1, SIRENE, { status_bom: 'BOM Liberado' }), op(2, SIRENE), op(3, SIRENE, { status_bom: 'BOM Liberado' })];
  it('separa quem tem BOM de quem não tem', () => {
    const r = separarProntasDoKiting(tres);
    expect(r.prontas.map((o) => o.id)).toEqual(['u1', 'u3']);
    expect(r.semBom.map((o) => o.id)).toEqual(['u2']);
  });
  it('a pergunta diz quem fica e quantas vão', () => {
    const { prontas, semBom } = separarProntasDoKiting(tres);
    expect(perguntaSoAsProntas(prontas, semBom)).toBe('Uma unidade ainda não tem BOM:\n\n• A1.2612/02\n\nLiberar o kiting só das 2 que já têm? As outras continuam na triagem.');
    expect(perguntaSoAsProntas([tres[0]], [tres[1], tres[2]])).toContain('2 unidades ainda não têm BOM');
    expect(perguntaSoAsProntas([tres[0]], [tres[1]])).toContain('só da unidade que já tem');
  });
  it('lista grande é resumida', () => {
    const muitas = Array.from({ length: 13 }, (_, i) => ({ id: 'x' + i, opl: 'B' + i }));
    expect(perguntaSoAsProntas([tres[0]], muitas)).toContain('… e mais 3');
  });
});

describe('a devolução do lote ao Comercial', () => {
  it('números curtos', () => {
    expect(numerosCurtos(['A1.2612/01', 'A1.2612/02', 'A1.2612/03'])).toBe('A1.2612/01, /02 e /03');
  });
  it('uma frase só, com as unidades e o motivo', () => {
    expect(textoDaDevolucaoDoLote(['A1.2612/01', 'A1.2612/02'], '[Falta o veículo] sem carro')).toBe('2 OPs devolvidas (A1.2612/01 e /02) ao Comercial pelo PCP: [Falta o veículo] sem carro');
    expect(textoDaDevolucaoDoLote(['A1.2612/01'], 'x')).toBe('OP A1.2612/01 devolvida ao Comercial pelo PCP: x');
  });
});
