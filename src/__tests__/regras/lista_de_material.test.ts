// PCP 7.1: as contas que montam a lista de material de uma OP. Dados inventados, conta feita à mão.
import { describe, expect, it } from 'vitest';
import { avaliarRegras, montarMaterial } from '../../ConfigEstrutura';
import { aplicarDiferencaNaBom, avisoDoQueNaoFoiTirado, calcularDaEstrutura, textoDaDiferenca, type DiferencaDeMaterial } from '../../CalculoDaEstrutura';
import { bomPreenchida } from '../../BomPreenchida';

/** Uma linha da estrutura do carro: o material que instala o item. */
const mat = (item: string | null, material: string, quantidade: number | string, extra: Record<string, unknown> = {}) =>
  ({ item_id: item, material_item_id: material, quantidade, material: { nome: 'ZZ ' + material }, ...extra });
const curto = (linhas: Record<string, unknown>[]) => linhas.map((l) => `${l.pai_item_id || '-'}>${l.item_id}:${l.quantidade}`);

describe('o material que os itens vendidos consomem', () => {
  it('multiplica pela quantidade vendida e separa o mesmo material por item que ele instala', () => {
    const r = montarMaterial([
      mat('sirene', 'parafuso', 4, { material: { nome: 'ZZ Parafuso', codigo: '305', unidade: 'UN' } }),
      mat('sirene', 'suporte', '1', { material: { nome: 'ZZ Suporte' } }),
      mat('giro', 'parafuso', 2, { material: { nome: 'ZZ Parafuso', codigo: '305', unidade: 'UN' } }),
    ], {}, { sirene: 2, giro: 1 }, { sirene: 'ZZ SIRENE', giro: 'ZZ GIRO' });
    const linha = (item: string, nome: string, codigo: string, quantidade: number, pai: string, paiNome: string) =>
      ({ item_id: item, nome, codigo, unidade: 'UN', quantidade, nao_cadastrado: false, pai_item_id: pai, pai_nome: paiNome });
    expect(r).toEqual([
      linha('parafuso', 'ZZ Parafuso', '305', 8, 'sirene', 'ZZ SIRENE'),
      linha('suporte', 'ZZ Suporte', '', 2, 'sirene', 'ZZ SIRENE'),
      linha('parafuso', 'ZZ Parafuso', '305', 2, 'giro', 'ZZ GIRO'),
    ]);
  });
  it('o mesmo material sob o mesmo item soma numa linha só', () => {
    expect(curto(montarMaterial([mat('sirene', 'parafuso', 4), mat('sirene', 'parafuso', 1)], {}, { sirene: 2 }))).toEqual(['sirene>parafuso:10']);
  });
  it('sem quantidade vendida vale 1, e a quantidade com vírgula é lida', () => {
    expect(curto(montarMaterial([mat('sirene', 'fita', '0,5')], {}))).toEqual(['sirene>fita:0.5']);
    expect(curto(montarMaterial([mat('sirene', 'fita', '0,5')], {}, { sirene: 2 }))).toEqual(['sirene>fita:1']);
  });
  it('a linha presa a uma resposta só entra se a resposta foi escolhida', () => {
    const m = [mat('sirene', 'cabo', 1, { opcao_id: 'traseira' })];
    expect(montarMaterial(m, {})).toEqual([]);
    expect(montarMaterial(m, { onde: 'dianteira' })).toEqual([]);
    expect(curto(montarMaterial(m, { onde: 'traseira' }))).toEqual(['sirene>cabo:1']);
  });
  it('a linha que multiplica pela resposta ignora a quantidade vendida, e sem resposta não entra', () => {
    const m = [mat('slim', 'suporte', 1, { multiplicar_pergunta_id: 'frente' })];
    expect(curto(montarMaterial(m, { frente: 'q:2' }, { slim: 6 }))).toEqual(['slim>suporte:2']);
    expect(montarMaterial(m, {}, { slim: 6 })).toEqual([]);
    expect(montarMaterial(m, { frente: 'q:0' }, { slim: 6 })).toEqual([]);
  });
  it('quantidade zero ou negativa não entra', () => {
    expect(montarMaterial([mat('a', 'x', 0), mat('a', 'y', -2), mat('a', 'z', '')], {})).toEqual([]);
  });
  it('linha de regra (sem item) e sem Conjunto Elétrico fica solta, sem pai', () => {
    const [l] = montarMaterial([mat(null, 'chicote', 1)], {});
    expect(l).not.toHaveProperty('pai_item_id');
    expect(l).not.toHaveProperty('pai_nome');
  });
});

describe('a linha que tira material', () => {
  const remover = (item: string, material: string, quantidade: number, extra: Record<string, unknown> = {}) => mat(item, material, quantidade, { acao: 'remover', ...extra });

  it('sem quantidade tira tudo, mesmo cadastrada antes da linha que põe', () => {
    const m = [remover('paraq', 'suporte', 0, { opcao_id: 'sem' }), mat('paraq', 'suporte', 3)];
    expect(montarMaterial(m, { p: 'sem' })).toEqual([]);
    expect(curto(montarMaterial(m, {}))).toEqual(['paraq>suporte:3']);
  });
  it('com quantidade tira primeiro do mesmo item e o resto dos outros', () => {
    const m = [mat('a', 'parafuso', 10), mat('b', 'parafuso', 5), remover('b', 'parafuso', 12)];
    expect(curto(montarMaterial(m, {}))).toEqual(['a>parafuso:3']);
    expect(curto(montarMaterial([mat('a', 'parafuso', 10), mat('b', 'parafuso', 5), remover('b', 'parafuso', 2)], {}))).toEqual(['a>parafuso:10', 'b>parafuso:3']);
  });
  it('a quantidade que se tira também multiplica pela vendida', () => {
    expect(curto(montarMaterial([mat('a', 'parafuso', 10), remover('a', 'parafuso', 3)], {}, { a: 2 }))).toEqual(['a>parafuso:14']);
  });
  it('tirar com a pergunta de quantidade sem resposta não tira nada', () => {
    expect(curto(montarMaterial([mat('a', 'parafuso', 10), remover('a', 'parafuso', 5, { multiplicar_pergunta_id: 'q' })], {}))).toEqual(['a>parafuso:10']);
  });
  it('tirar o que não está na lista não muda nada', () => {
    expect(curto(montarMaterial([mat('a', 'parafuso', 1), remover('a', 'cola', 1)], {}))).toEqual(['a>parafuso:1']);
  });
});

describe('as regras "se… então" do carro', () => {
  const perguntas = [
    { id: 'carac', item_id: null, texto: 'ZZ Caracterizada?', opcoes: [{ id: 'sim', rotulo: 'Sim' }, { id: 'nao', rotulo: 'Não' }] },
    { id: 'frente', item_id: 'slim', tipo: 'quantidade', texto: 'ZZ Quantos na frente?' },
    { id: 'atras', item_id: 'slim', tipo: 'quantidade', texto: 'ZZ Quantos atrás?' },
    { id: 'cor', item_id: 'slim', texto: 'ZZ Cor?', opcoes: [{ id: 'azul', rotulo: 'Azul' }] },
  ];
  const regras = [
    { id: 'r1', condicoes: [{ tipo: 'resposta', opcao_id: 'sim' }, { tipo: 'item', item_id: 'sirene' }], materiais: [{ material_item_id: 'chicoteS', quantidade: 1 }] },
    { id: 'r2', condicoes: [{ tipo: 'quantidade', pergunta_id: 'frente', valor_numerico: 2 }], materiais: [{ material_item_id: 'chicote2', quantidade: 1, opcao_id: 'x', item_id: 'y' }] },
    { id: 'r3', condicoes: [], materiais: [{ material_item_id: 'nunca', quantidade: 1 }] },
  ];
  const tudo = { carac: 'sim', frente: 'q:2', atras: 'q:1', cor: 'azul' };
  const vendidos = ['sirene', 'slim'];
  const rodar = (respostas: Record<string, string>, ids = vendidos, materiais?: Record<string, unknown>[]) =>
    avaliarRegras(regras, { respostas, vendidosIds: ids, perguntas, materiais, conjuntoId: 'conj' });
  const sem = (r: ReturnType<typeof rodar>) => r.semRegra.map((s) => `${s.pergunta_id}=${s.resposta}`);

  it('vale a regra que tem TODAS as condições, e a regra sem condição nunca vale', () => {
    const r = rodar(tudo);
    expect(r.aplicadas.map((x) => x.id)).toEqual(['r1', 'r2']);
    expect(r.linhas).toEqual([
      { material_item_id: 'chicoteS', quantidade: 1, regra_id: 'r1', opcao_id: null, item_id: null, pai_item_id: 'sirene' },
      { material_item_id: 'chicote2', quantidade: 1, regra_id: 'r2', opcao_id: null, item_id: null, pai_item_id: 'conj' },
    ]);
    expect([...r.itensCobertos]).toEqual(['sirene']);
  });
  it('o "chicote a definir" é a pergunta respondida que nenhuma regra usa', () => {
    // a cor é pergunta de opção de um item (segue pelo material do item): não entra
    expect(sem(rodar(tudo))).toEqual(['atras=1']);
    expect(rodar(tudo).semRegra[0].texto).toBe('ZZ Quantos atrás?');
  });
  it('sem o item da condição a regra não vale e a resposta fica sem uso, com o rótulo', () => {
    const r = rodar(tudo, ['slim']);
    expect(r.aplicadas.map((x) => x.id)).toEqual(['r2']);
    expect(sem(r)).toEqual(['carac=Sim', 'atras=1']);
  });
  it('quantidade diferente da regra não a aplica', () => {
    const r = rodar({ ...tudo, frente: 'q:3' });
    expect(r.aplicadas.map((x) => x.id)).toEqual(['r1']);
    expect(sem(r)).toEqual(['frente=3', 'atras=1']);
  });
  it('quantidade 0 não pede chicote, e a que o material multiplica já tem uso', () => {
    expect(sem(rodar({ ...tudo, atras: 'q:0' }))).toEqual([]);
    expect(sem(rodar(tudo, vendidos, [{ multiplicar_pergunta_id: 'atras' }]))).toEqual([]);
  });
  it('nada respondido: nada aplica e nada fica pendente', () => {
    const r = rodar({});
    expect(r.aplicadas).toEqual([]);
    expect(r.semRegra).toEqual([]);
  });
});

describe('o material de uma OP, do começo ao fim', () => {
  const base = {
    perguntas: [
      { id: 'carac', item_id: null, texto: 'ZZ Caracterizada?', opcoes: [{ id: 'sim', rotulo: 'Sim' }, { id: 'nao', rotulo: 'Não' }] },
      { id: 'lado', item_id: null, texto: 'ZZ De que lado?', opcao_pai_id: 'sim', opcoes: [{ id: 'esq', rotulo: 'Esquerdo' }] },
    ],
    idsVendidos: ['sirene', 'conj'],
    vendidos: [{ item_id: 'sirene', nome: 'ZZ SIRENE' }],
    conj: [{ id: 'conj', nome: 'CONJUNTO ELÉTRICO' }],
    materiais: [mat('sirene', 'parafuso', 4), mat('sirene', 'caboEsq', 1, { opcao_id: 'esq' })],
    regras: [
      { id: 'r1', condicoes: [{ tipo: 'resposta', opcao_id: 'sim' }, { tipo: 'item', item_id: 'sirene' }], materiais: [mat(null, 'chicote', 1)] },
      { id: 'r2', condicoes: [{ tipo: 'resposta', opcao_id: 'sim' }], materiais: [mat(null, 'principal', 1)] },
    ],
    qtdPorItem: { sirene: 2 },
  };

  it('o material do item multiplica pela venda; o da regra é um por carro, sob o item ou o Conjunto Elétrico', () => {
    const r = calcularDaEstrutura(base, { carac: 'sim', lado: 'esq' });
    expect(curto(r.linhas)).toEqual(['sirene>parafuso:8', 'sirene>caboEsq:2', 'sirene>chicote:1', 'conj>principal:1']);
    expect(r.linhas[3].pai_nome).toBe('CONJUNTO ELÉTRICO');
  });
  it('a resposta da pergunta-filha que ficou para trás não vale', () => {
    const r = calcularDaEstrutura(base, { carac: 'nao', lado: 'esq' });
    expect(r.respostas).toEqual({ carac: 'nao' });
    expect(curto(r.linhas)).toEqual(['sirene>parafuso:8']);
  });
});

describe('a diferença aplicada na lista ("sai este, entra aquele")', () => {
  const dif = (item: string | null, delta: number, extra: Partial<DiferencaDeMaterial> = {}): DiferencaDeMaterial =>
    ({ item_id: item, nome: 'ZZ ' + item, codigo: '', unidade: 'UN', antes: 0, depois: 0, delta, ...extra });
  const linha = (item: string | null, quantidade: number, extra: Record<string, unknown> = {}) => ({ item_id: item, nome: 'ZZ ' + item, unidade: 'UN', quantidade, ...extra });

  it('soma na linha do mesmo item sob o mesmo pai', () => {
    const r = aplicarDiferencaNaBom([linha('parafuso', 8, { pai_item_id: 'sirene' }), linha('parafuso', 2, { pai_item_id: 'giro' })], [dif('parafuso', 3, { pai_item_id: 'giro' })]);
    expect(curto(r.bom)).toEqual(['sirene>parafuso:8', 'giro>parafuso:5']);
    expect(r.naoAchou).toEqual([]);
  });
  it('lista antiga, sem pai: cai no mesmo item', () => {
    expect(curto(aplicarDiferencaNaBom([linha('parafuso', 4)], [dif('parafuso', 2, { pai_item_id: 'sirene' })]).bom)).toEqual(['->parafuso:6']);
  });
  it('o que não está na lista entra como linha nova, dizendo de quem é', () => {
    const solta = aplicarDiferencaNaBom([], [dif('chicote', 1, { codigo: '9' })]).bom;
    expect(solta).toEqual([{ item_id: 'chicote', nome: 'ZZ chicote', codigo: '9', unidade: 'UN', quantidade: 1, nao_cadastrado: false, descricao: 'do CONJUNTO ELÉTRICO' }]);
    expect(aplicarDiferencaNaBom([], [dif('chicote', 1)], 'ZZ CONJ').bom[0].descricao).toBe('do ZZ CONJ');
    const filha = aplicarDiferencaNaBom([], [dif('cabo', 2, { pai_item_id: 'sirene', pai_nome: 'ZZ SIRENE' })]).bom[0];
    expect(filha).toMatchObject({ pai_item_id: 'sirene', pai_nome: 'ZZ SIRENE', descricao: '', quantidade: 2 });
  });
  it('tira em parte ou a linha inteira', () => {
    expect(curto(aplicarDiferencaNaBom([linha('cabo', 5)], [dif('cabo', -2)]).bom)).toEqual(['->cabo:3']);
    const r = aplicarDiferencaNaBom([linha('cabo', 2)], [dif('cabo', -2)]);
    expect(r.bom).toEqual([]);
    expect(r.naoAchou).toEqual([]);
  });
  it('a sobra de casa decimal não vira "faltou tirar"', () => {
    const r = aplicarDiferencaNaBom([linha('fita', 0.3)], [dif('fita', -(0.1 + 0.2))]);
    expect(r.bom).toEqual([]);
    expect(r.naoAchou).toEqual([]);
  });
  it('o que mandou tirar e não está na lista é devolvido', () => {
    const r = aplicarDiferencaNaBom([linha('cabo', 1)], [dif('cola', -2)]);
    expect(curto(r.bom)).toEqual(['->cabo:1']);
    expect(r.naoAchou.map((d) => `${d.item_id}:${d.delta}`)).toEqual(['cola:-2']);
  });
  it('linha escrita à mão casa pelo nome', () => {
    const lista = [linha(null, 2, { nome: 'ZZ Fita' })];
    expect(aplicarDiferencaNaBom(lista, [dif(null, -1, { nome: 'ZZ Fita' })]).bom[0].quantidade).toBe(1);
    expect(aplicarDiferencaNaBom(lista, [dif(null, -1, { nome: 'ZZ Cola' })]).bom[0].quantidade).toBe(2);
  });
  it('não muda a lista que recebeu', () => {
    const lista = [linha('cabo', 5)];
    aplicarDiferencaNaBom(lista, [dif('cabo', -2), dif('novo', 1)]);
    expect(lista).toEqual([linha('cabo', 5)]);
  });
  it('o resumo diz o que sai e o que entra', () => {
    expect(textoDaDiferenca([dif('A', -1, { nome: 'A' }), dif('B', 2.5, { nome: 'B', unidade: 'M' })])).toBe('sai 1 UN A; entra 2,50 M B');
    expect(textoDaDiferenca([])).toBe('');
  });
});

describe('a lista que vai ser gravada', () => {
  it('tira a linha sem nome e lê a quantidade em número brasileiro', () => {
    const r = bomPreenchida([
      { item_id: 'a', nome: '  ZZ Cabo  ', quantidade: '2,5', descricao: ' x ', pai_item_id: 'sirene' },
      { item_id: null, nome: '   ', quantidade: 3 },
      { nome: 'ZZ Solto', quantidade: '1.234,5' },
      { item_id: 'b', nome: 'ZZ Zero', quantidade: 0 },
      { item_id: 'c', nome: 'ZZ Vazio', quantidade: '' },
    ]);
    expect(r.map((l) => [l.nome, l.quantidade, l.descricao, l.nao_cadastrado])).toEqual([
      ['ZZ Cabo', 2.5, 'x', false], ['ZZ Solto', 1234.5, '', true], ['ZZ Zero', 1, '', false], ['ZZ Vazio', 1, '', false],
    ]);
    expect(r[0]).toMatchObject({ item_id: 'a', pai_item_id: 'sirene' });
  });
  it('lista que não existe vira lista vazia, e a recebida não muda', () => {
    expect(bomPreenchida(null)).toEqual([]);
    const lista = [{ item_id: 'a', nome: ' ZZ ', quantidade: '2' }];
    bomPreenchida(lista);
    expect(lista).toEqual([{ item_id: 'a', nome: ' ZZ ', quantidade: '2' }]);
  });
});

describe('o aviso do que não foi tirado', () => {
  it('sem nada de fora não há aviso', () => {
    expect(avisoDoQueNaoFoiTirado([])).toBe('');
  });
  it('diz o que FALTOU: a lista tinha 1 e mandava tirar 3, faltaram 2', () => {
    const r = aplicarDiferencaNaBom([{ item_id: 'chicote', nome: 'ZZ Chicote', unidade: 'UN', quantidade: 1 }],
      [{ item_id: 'chicote', nome: 'ZZ Chicote', codigo: '', unidade: 'UN', antes: 3, depois: 0, delta: -3 }]);
    expect(r.bom).toEqual([]);
    expect(avisoDoQueNaoFoiTirado(r.naoAchou))
      .toBe('A BOM não tinha tudo o que devia sair (provavelmente foi ajustada à mão): 2 UN ZZ Chicote. Confira a lista.');
  });
});
