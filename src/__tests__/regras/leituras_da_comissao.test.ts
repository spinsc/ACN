// A comissão dos técnicos e o aviso ao Compras quando uma leitura falha ou passa de 1.000 linhas (27/12/2026). Banco de mentira que filtra, ordena, corta em 1.000 e falha quando mandado.
// Dados inventados. Contas feitas à mão: lote de 4 carros com R$ 4.000 de mão de obra lançados em CADA carro = base de R$ 1.000 por carro; 2% = R$ 20.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Linha = Record<string, unknown>;
const banco = vi.hoisted(() => ({ tabelas: {} as Record<string, Record<string, unknown>[]>, falha: null as null | ((tabela: string, colunas: string) => boolean), inseridas: [] as Record<string, unknown>[], pedidos: [] as number[] }));

vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    let linhas = [...(banco.tabelas[tabela] || [])], colunas = '';
    const passo = {
      select: (c: string) => { colunas = c; return passo; },
      insert: (l: Linha[]) => { banco.inseridas.push(...l); return passo; },
      eq: (k: string, v: unknown) => { linhas = linhas.filter(x => x[k] === v); return passo; },
      in: (k: string, v: unknown[]) => { linhas = linhas.filter(x => v.includes(x[k])); return passo; },
      // a consulta "tem esta OP dentro da lista gravada": detalhes.cs."[{\"id\":\"…\"}]"
      or: (f: string) => { const ids = [...f.matchAll(/detalhes\.cs\."\[\{\\"id\\":\\"([^"\\]+)\\"\}\]"/g)].map(m => m[1]); banco.pedidos.push(ids.length); linhas = linhas.filter(x => ((x.detalhes as { id: string }[]) || []).some(i => ids.includes(i.id))); return passo; },
      not: (k: string) => { linhas = linhas.filter(x => x[k] != null); return passo; },
      is: (k: string) => { linhas = linhas.filter(x => x[k] == null); return passo; },
      gte: () => passo, lte: () => passo, lt: () => passo, order: () => passo,
      range: (de: number, ate: number) => { linhas = linhas.slice(de, ate + 1); return passo; },
      then: (ok: (r: unknown) => unknown) => Promise.resolve(banco.falha?.(tabela, colunas) ? { data: null, error: { message: 'recusada de propósito' } } : { data: linhas.slice(0, 1000), error: null }).then(ok),
    };
    return passo;
  };
  return new Proxy({}, { get: (_a, nome) => (nome === 'then' ? undefined : { from: pedido }), has: () => true, ownKeys: () => ['bancoProducao', 'bancoOp', 'bancoGeral', 'bancoLogistica', 'bancoPcp'], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
});

import { calcularComissaoTecnicos, lerAprovadasCom } from '../../ComissaoCalculo';
import { lerDivisorPorBaseDeLote } from '../../OpLotes';
import { avisarCompras } from '../../PausaDaOp';
import type { UsuarioLogado } from '../../UsuarioLogado';

const carro = (n: number, x: Linha = {}): Linha => ({ id: 'op' + n, opl: `A9001.2612/0${n}`, cliente_nome: 'Cliente Inventado', data_emissao_nf: '2026-12-05T12:00:00Z', fluxo_entrega: 'adaptacao_matriz', tipo_projeto: 'Adaptação', ...x });
const TECNICO = { id: 't1', nome: 'Ana Inventada', incide_em: 'Mão de Obra', percentual_comissao: 2, recebe_comissao: true };
const calcular = () => calcularComissaoTecnicos({ funcionarios: [TECNICO], inicio: '2026-12-01', fim: '2026-12-31', fechamento: { mes: 12, ano: 2026 } });

beforeEach(() => {
  banco.falha = null; banco.inseridas = [];
  const lote = [1, 2, 3, 4].map(n => carro(n));
  banco.tabelas = {
    oples: lote,
    oples_valores: lote.map(o => ({ op_id: o.id, valor_total: 40000, valor_mao_de_obra: 4000, valor_mao_de_obra_serralheria: null, frete_cobrado: null })),
    sac_ordens_servico: [],
    responsaveis_producao: [{ id: 'r1', referencia_id: 'op1', tecnico_id: 't1', tecnico_nome: 'Ana Inventada', papel: 'principal' }],
    rh_comissoes_fechamento: [{ id: 'f1', mes: 12, ano: 2026, tecnico_id: 't1', status: 'aprovado' }],
  };
});

describe('comissão dos técnicos: leitura que falha não vira valor errado', () => {
  it('com tudo lido, o carro do lote entra pela parte dele', async () => {
    const r = await calcular();
    expect(r.erro).toBeNull();
    expect(r.dados.map(t => [t.totalBase, t.totalComissao])).toEqual([[1000, 20]]);
    expect(r.fechamentos).toHaveLength(1);
  });
  it('sem as OPs para dividir o lote, nenhuma comissão sai (antes: R$ 4.000 de base, quatro vezes a certa, sem aviso)', async () => {
    banco.falha = (tabela, colunas) => tabela === 'oples' && colunas === 'id,opl,fluxo_entrega,tipo_projeto';
    const r = await calcular();
    expect(r.dados).toEqual([]);
    expect(r.erro).toMatch(/dividir o valor dos lotes.*recusada de propósito/);
    await expect(lerDivisorPorBaseDeLote()).rejects.toThrow(/dividir o valor dos lotes/);
  });
  it('sem os valores do lote, volta como erro e não como exceção (antes a tela ficava presa em "Calculando...")', async () => {
    let vez = 0;
    banco.falha = tabela => tabela === 'oples_valores' && ++vez > 1;   // a 1ª é a dos valores do período, a 2ª é a do lote
    await expect(calcular()).resolves.toMatchObject({ dados: [], erro: expect.stringMatching(/valores das OPs/) });
  });
  it('sem as comissões já aprovadas, avisa (antes todos apareciam como não aprovados, com o Aprovar ligado)', async () => {
    banco.falha = tabela => tabela === 'rh_comissoes_fechamento';
    expect((await calcular()).erro).toMatch(/já aprovadas não puderam ser lidas/);
  });
  it('passando de 1.000 OPs o lote continua inteiro', async () => {
    banco.tabelas.oples = [carro(1), carro(2), ...Array.from({ length: 1100 }, (_, i) => carro(1, { id: 'z' + i, opl: `A${i}.2611`, data_emissao_nf: null })), carro(3), carro(4)];
    expect((await lerDivisorPorBaseDeLote())['A9001.2612']).toBe(4);
  });
});

describe('a comissão em dobro aparece no cálculo', () => {
  const fechada = (x: Linha): Linha => ({ id: 'f9', mes: 11, ano: 2026, tecnico_id: 't1', tecnico_nome: 'Ana Inventada', status: 'aprovado', detalhes: [{ id: 'op1' }], ...x });
  it('a OP aprovada em outro mês vem marcada; a de um fechamento que não foi aprovado, não', async () => {
    banco.tabelas.rh_comissoes_fechamento.push(fechada({}));
    expect((await calcular()).jaPagas).toMatchObject({ t1: [{ itemId: 'op1', mes: 11, quem: 'a própria' }] });
    banco.tabelas.rh_comissoes_fechamento = [fechada({}), fechada({ id: 'f1', mes: 12, detalhes: [{ id: 'outra' }] })];   // dezembro já aprovado sem ela
    expect((await calcular()).jaPagas).toEqual({});
    banco.tabelas.rh_comissoes_fechamento = [fechada({ status: 'pendente' })];
    expect((await calcular()).jaPagas).toEqual({});
  });
  it('num intervalo de datas ou em "A Faturar" não se confere: ali a OP já paga é normal', async () => {
    banco.tabelas.rh_comissoes_fechamento = [fechada({})];
    const periodo = { funcionarios: [TECNICO], inicio: '2026-11-01', fim: '2026-12-31' };
    expect(await calcularComissaoTecnicos(periodo)).toMatchObject({ jaPagas: {}, erro: null });
    banco.tabelas.oples.forEach(o => { o.data_emissao_nf = null; });
    const aFaturar = await calcularComissaoTecnicos({ ...periodo, modoFatura: 'a_faturar', fechamento: { mes: 12, ano: 2026 } });
    expect(aFaturar.dados).toHaveLength(1); expect(aFaturar).toMatchObject({ jaPagas: {}, erro: null });
  });
  it('sem conseguir conferir, avisa', async () => {
    banco.falha = (tabela, colunas) => tabela === 'rh_comissoes_fechamento' && colunas !== '*';
    expect((await calcular()).erro).toMatch(/não foi possível conferir se alguma OP já está em outra comissão aprovada \(recusada de propósito\)/);
  });
  it('muitas OPs: pede de 40 em 40 e não repete a comissão achada em dois pedidos', async () => {
    banco.pedidos = []; banco.tabelas.rh_comissoes_fechamento = [fechada({ detalhes: [{ id: 'op1' }, { id: 'op85' }] })];
    const achadas = await lerAprovadasCom(Array.from({ length: 90 }, (_, i) => 'op' + i));
    expect(banco.pedidos).toEqual([40, 40, 10]); expect(achadas.map(a => a.id)).toEqual(['f9']);
    expect(await lerAprovadasCom([])).toEqual([]);
  });
});

describe('pausa da OP: o Compras também sabe do pedido que nasceu de uma reposição', () => {
  const eu = { id: 'u9', nome: 'Rui Exemplo' } as unknown as UsuarioLogado;
  beforeEach(() => {
    banco.tabelas = {
      auth_usuarios: [{ id: 'u1', nome: 'Compradora Exemplo', perfil: 'Compras', ativo: true, email: 'c@exemplo.invalid' }], notificacoes_responsaveis: [],
      pcp_pedidos_compra: [{ id: 'pc1', numero_pedido: 'PC-90001', status_compra: 'Pendente', opl: null, vinculo_tipo: null, vinculo_id: null }, { id: 'pc2', numero_pedido: 'PC-90002', status_compra: 'Recebido', opl: null }],
      almoxarifado_solicitacoes_reposicao: [
        { id: 's1', vinculo_tipo: 'op', vinculo_id: 'op1', pedido_compra_id: 'pc1' }, { id: 's2', vinculo_tipo: 'op', vinculo_id: 'op1', pedido_compra_id: 'pc2' },
        { id: 's3', vinculo_tipo: 'op', vinculo_id: 'outra', pedido_compra_id: 'pc1' }, { id: 's4', vinculo_tipo: 'op', vinculo_id: 'op1', pedido_compra_id: null },
      ],
    };
  });
  it('avisa pelo pedido em aberto, uma vez, e deixa o recebido de fora', async () => {
    expect(await avisarCompras([{ id: 'op1', opl: 'A9001.2612' }], 'OP PAUSADA.', eu)).toBe('');
    expect(banco.inseridas).toHaveLength(1);
    expect(banco.inseridas[0].texto_trecho).toBe('OP PAUSADA. Compras abertas: PC-90001.');
  });
  it('OP sem reposição nem compra não avisa ninguém', async () => {
    expect(await avisarCompras([{ id: 'op7', opl: 'A9007.2612' }], 'OP PAUSADA.', eu)).toBe('');
    expect(banco.inseridas).toHaveLength(0);
  });
  it('se a solicitação não puder ser lida, diz para avisar o Compras', async () => {
    banco.falha = tabela => tabela === 'almoxarifado_solicitacoes_reposicao';
    expect(await avisarCompras([{ id: 'op1', opl: 'A9001.2612' }], 'OP PAUSADA.', eu)).toMatch(/Não foi possível conferir se há compra aberta.*Avise o Compras/);
  });
});
