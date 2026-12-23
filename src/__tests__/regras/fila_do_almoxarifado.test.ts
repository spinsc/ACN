// As leituras da fila do Almoxarifado e do Telecom (FilaDoAlmoxarifadoDados.ts, plano do Almoxarifado 6.7, oitava parte) e a regra de "OP nova na fila" (separarOpsNovas).
// Banco de mentira: cada pedido é anotado (tabela, colunas e filtros) e responde o que o cenário mandar. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: unknown; error?: { message: string } | null };
type Filtro = [string, ...unknown[]];
type Pedido = { tabela: string; colunas?: string; filtros: Filtro[] };
interface Passo {
  select(colunas?: string): Passo;
  in(coluna: string, valores: unknown): Passo;
  order(coluna: string, opcoes?: unknown): Passo;
  gte(coluna: string, valor: unknown): Passo;
  like(coluna: string, padrao: string): Passo;
  not(coluna: string, operador: string, valor: unknown): Passo;
  limit(n: number): Passo;
  then(ok: (r: Resposta) => unknown): Promise<unknown>;
}

const pedidos: Pedido[] = [];
const funcoes: { nome: string; argumentos: unknown }[] = [];
let responder: (p: Pedido) => Resposta = () => ({ data: [], error: null });
let marcasDoBanco: Resposta = { data: [], error: null };

vi.mock('../../banco', () => {
  const de = (tabela: string): Passo => {
    const p: Pedido = { tabela, colunas: undefined, filtros: [] };
    const passo: Passo = {
      select: (colunas) => { p.colunas = colunas; return passo; },
      in: (coluna, valores) => { p.filtros.push(['in', coluna, valores]); return passo; },
      order: (coluna) => { p.filtros.push(['order', coluna]); return passo; },
      gte: (coluna, valor) => { p.filtros.push(['gte', coluna, valor]); return passo; },
      like: (coluna, padrao) => { p.filtros.push(['like', coluna, padrao]); return passo; },
      not: (coluna, operador, valor) => { p.filtros.push(['not', coluna, operador, valor]); return passo; },
      limit: (n) => { p.filtros.push(['limit', n]); return passo; },
      then: (ok) => { pedidos.push(p); return Promise.resolve(responder(p)).then(ok); },
    };
    return passo;
  };
  return { bancoAlmoxarifado: { from: de, rpc: (nome: string, argumentos: unknown) => { funcoes.push({ nome, argumentos }); return Promise.resolve(marcasDoBanco); } } };
});

import { lerBaixasPendentes, lerFilaDoSetor, lerOpsComPendencia, lerSanadasForaDaFila, lerTempoDoKit } from '../../FilaDoAlmoxarifadoDados';
import { medianaDosKits, separarOpsNovas } from '../../AlmoxFila';
import { MARCA_DO_PCP } from '../../PendenciaSanadaPeloPcp';
import { setoresDaSeparacao, STATUS_DE_SEPARACAO } from '../../SeparacaoEnvio';
import type { Guardadas } from '../../FilaLeve';
import type { Opl } from '../../OpTipo';

const op = (id: string, extra: Record<string, unknown> = {}) => ({ id, opl: `A${id}.2612`, status_geral: 'Aguardando Almox', data_entrada: '2026-12-01T12:00:00Z', ...extra }) as unknown as Opl;
const falhou = { data: null, error: { message: 'falha inventada' } };
const novaGuardada = () => ({ current: new Map() as Guardadas<Opl> });
const soDoBanco = (tabela: string) => pedidos.filter(p => p.tabela === tabela);

beforeEach(() => { pedidos.length = 0; funcoes.length = 0; responder = () => ({ data: [], error: null }); marcasDoBanco = { data: [], error: null }; });

describe('a fila baixa só o que mudou', () => {
  const A = op('1', { data_entrada: '2026-12-01T12:00:00Z' });
  const B = op('2', { data_entrada: '2026-12-03T12:00:00Z' });
  const C = op('3', { data_entrada: '2026-12-02T12:00:00Z' });
  const porId = (ids: unknown) => [A, B, C].filter(o => (ids as string[]).includes(String(o.id)));

  it('primeira leitura: pergunta as marcas com as etapas da fila, baixa todas e entrega da entrada mais recente para a mais antiga', async () => {
    marcasDoBanco = { data: [{ id: '1', marca: 'm1' }, { id: '2', marca: 'm1' }, { id: '3', marca: 'm1' }], error: null };
    responder = (p) => ({ data: porId((p.filtros.find(f => f[1] === 'id') as Filtro)[2]), error: null });
    const guardadas = novaGuardada();
    const r = await lerFilaDoSetor(guardadas);
    expect(funcoes).toEqual([{ nome: 'almox_fila_marcas', argumentos: { p_status: [...STATUS_DE_SEPARACAO] } }]);
    expect(r.erro).toBe('');
    expect(r.linhas.map(o => o.id)).toEqual(['2', '3', '1']);
    expect(guardadas.current.size).toBe(3);
  });

  it('segunda leitura com as marcas iguais: não baixa nada e a fila é a mesma', async () => {
    marcasDoBanco = { data: [{ id: '1', marca: 'm1' }, { id: '2', marca: 'm1' }, { id: '3', marca: 'm1' }], error: null };
    responder = (p) => ({ data: porId((p.filtros.find(f => f[1] === 'id') as Filtro)[2]), error: null });
    const guardadas = novaGuardada();
    const primeira = await lerFilaDoSetor(guardadas);
    pedidos.length = 0;
    const segunda = await lerFilaDoSetor(guardadas);
    expect(soDoBanco('oples')).toEqual([]);
    expect(segunda).toEqual(primeira);
  });

  it('uma marca mudou: baixa só essa OP', async () => {
    marcasDoBanco = { data: [{ id: '1', marca: 'm1' }, { id: '2', marca: 'm1' }], error: null };
    responder = (p) => ({ data: porId((p.filtros.find(f => f[1] === 'id') as Filtro)[2]), error: null });
    const guardadas = novaGuardada();
    await lerFilaDoSetor(guardadas);
    pedidos.length = 0;
    marcasDoBanco = { data: [{ id: '1', marca: 'm2' }, { id: '2', marca: 'm1' }], error: null };
    await lerFilaDoSetor(guardadas);
    expect(soDoBanco('oples')).toHaveLength(1);
    expect(soDoBanco('oples')[0].filtros).toContainEqual(['in', 'id', ['1']]);
  });

  it('uma OP saiu da fila: some da lista e do que está guardado', async () => {
    marcasDoBanco = { data: [{ id: '1', marca: 'm1' }, { id: '2', marca: 'm1' }], error: null };
    responder = (p) => ({ data: porId((p.filtros.find(f => f[1] === 'id') as Filtro)[2]), error: null });
    const guardadas = novaGuardada();
    await lerFilaDoSetor(guardadas);
    marcasDoBanco = { data: [{ id: '2', marca: 'm1' }], error: null };
    const r = await lerFilaDoSetor(guardadas);
    expect(r.linhas.map(o => o.id)).toEqual(['2']);
    expect([...guardadas.current.keys()]).toEqual(['2']);
  });

  it('a função do banco responde com erro: lê a fila inteira como antes e esquece o que estava guardado', async () => {
    const guardadas = novaGuardada();
    guardadas.current.set('9', { marca: 'velha', linha: op('9') });
    marcasDoBanco = falhou;
    responder = () => ({ data: [A, B], error: null });
    const r = await lerFilaDoSetor(guardadas);
    const inteira = soDoBanco('oples')[0];
    expect(inteira.colunas).toBe('*');
    expect(inteira.filtros).toContainEqual(['in', 'status_geral', STATUS_DE_SEPARACAO]);
    expect(inteira.filtros).toContainEqual(['order', 'data_entrada']);
    expect(r).toEqual({ linhas: [A, B], erro: '' });
    expect(guardadas.current.size).toBe(0);
  });

  it('a função do banco não existe (resposta vazia sem erro): também lê a fila inteira', async () => {
    marcasDoBanco = { data: null, error: null };
    responder = () => ({ data: [A], error: null });
    const r = await lerFilaDoSetor(novaGuardada());
    expect(r.linhas).toEqual([A]);
    expect(soDoBanco('oples')[0].colunas).toBe('*');
  });

  it('a leitura da fila inteira recusada: devolve o erro, nunca "fila vazia" calada', async () => {
    marcasDoBanco = falhou;
    responder = () => falhou;
    const r = await lerFilaDoSetor(novaGuardada());
    expect(r.erro).toBe('falha inventada');
    expect(r.linhas).toEqual([]);
  });

  it('erro ao baixar as que mudaram: devolve o erro e NÃO atualiza o que está guardado (a próxima leitura tenta de novo)', async () => {
    marcasDoBanco = { data: [{ id: '1', marca: 'm1' }], error: null };
    responder = () => falhou;
    const guardadas = novaGuardada();
    const r = await lerFilaDoSetor(guardadas);
    expect(r).toEqual({ linhas: [], erro: 'falha inventada' });
    expect(guardadas.current.size).toBe(0);
  });
});

describe('o tempo do kit', () => {
  it('a mediana dos últimos 30 dias, só com a coluna do tempo e sem passar de mil linhas', async () => {
    const linhas = [{ tempo_almoxarifado_horas: 2 }, { tempo_almoxarifado_horas: 6 }, { tempo_almoxarifado_horas: 10 }];
    responder = () => ({ data: linhas, error: null });
    const r = await lerTempoDoKit();
    expect(r).toEqual(medianaDosKits(linhas));
    expect(r).toEqual({ mediana: 6, n: 3 });
    const p = soDoBanco('oples')[0];
    expect(p.colunas).toBe('tempo_almoxarifado_horas');
    expect(p.filtros).toContainEqual(['gte', 'data_recebimento_almox', expect.any(String)]);
    expect(p.filtros).toContainEqual(['not', 'tempo_almoxarifado_horas', 'is', null]);
    expect(p.filtros).toContainEqual(['limit', 1000]);
  });

  it('leitura recusada devolve nulo (o painel mostra "—"), nunca zero', async () => {
    responder = () => falhou;
    expect(await lerTempoDoKit()).toBeNull();
  });
});

describe('as pendências sanadas que já saíram da fila', () => {
  const doAlmox = op('s1', { status_geral: 'Em Producao', status_almox: 'Falta de Material', obs_almox: `${MARCA_DO_PCP} por ZZ`, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz' });
  const doTelecom = op('s2', { status_geral: 'Em Producao', status_almox: 'Liberado com Pendencia', obs_almox: `${MARCA_DO_PCP} por ZZ`, tipo_projeto: 'Radio', fluxo_entrega: 'adaptacao_matriz' });
  const semAviso = op('s3', { status_geral: 'Em Producao', status_almox: 'Falta de Material', obs_almox: 'outra coisa', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz' });

  it('antes de tudo, o desenho das três OPs de teste', () => {
    expect(setoresDaSeparacao(doAlmox)).toEqual(['Almoxarifado']);
    expect(setoresDaSeparacao(doTelecom)).toEqual(['Telecom']);
  });

  it('pergunta só o que tem a marca do PCP e já saiu das etapas de separação e das sem kit', async () => {
    responder = () => ({ data: [doAlmox], error: null });
    await lerSanadasForaDaFila('Almoxarifado');
    const p = soDoBanco('oples')[0];
    expect(p.colunas).toBe('*');
    expect(p.filtros).toContainEqual(['in', 'status_almox', ['Falta de Material', 'Liberado com Pendencia']]);
    expect(p.filtros).toContainEqual(['like', 'obs_almox', `${MARCA_DO_PCP}%`]);
    expect(p.filtros).toContainEqual(['not', 'status_geral', 'in', '("Aguardando Almox","Aguardando Embalagem","Faturado","Faturado e Disponivel para Entrega","Cancelado")']);
  });

  it('cada setor fica com as suas, e a que não tem o aviso do PCP é descartada', async () => {
    responder = () => ({ data: [doAlmox, doTelecom, semAviso], error: null });
    expect((await lerSanadasForaDaFila('Almoxarifado')).ops.map(o => o.id)).toEqual(['s1']);
    expect((await lerSanadasForaDaFila('Telecom')).ops.map(o => o.id)).toEqual(['s2']);
  });

  it('leitura recusada: a frase do erro vem pronta e a lista é vazia', async () => {
    responder = () => falhou;
    const r = await lerSanadasForaDaFila('Almoxarifado');
    expect(r.erro).not.toBe('');
    expect(r.ops).toEqual([]);
  });
});

describe('as OPs que têm pendência a receber', () => {
  it('lê só as colunas do índice, das OPs pedidas e ainda vivas', async () => {
    const linhas = [{ id: 'p1', opl: 'A1.2612', cliente_nome: 'ZZ', modelo: 'M', status_geral: 'Em Producao', pendencias_kit: [] }];
    responder = () => ({ data: linhas, error: null });
    const r = await lerOpsComPendencia(['p1', 'p2']);
    expect(r).toEqual({ erro: '', ops: linhas });
    const p = soDoBanco('oples')[0];
    expect(p.colunas).toBe('id,opl,cliente_nome,modelo,status_geral,pendencias_kit');
    expect(p.filtros).toContainEqual(['in', 'id', ['p1', 'p2']]);
    expect(p.filtros).toContainEqual(['not', 'status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")']);
  });

  it('leitura recusada: o erro volta com a mensagem do banco, e não "nenhuma pendência"', async () => {
    responder = () => falhou;
    expect(await lerOpsComPendencia(['p1'])).toEqual({ erro: 'falha inventada', ops: [] });
  });
});

describe('as baixas de estoque por refazer', () => {
  const comMarca = op('b1', { kit_conferencia: { baixa_pendente: { em: '2026-12-10T10:00:00Z', por: 'Antes', erros: ['falha antiga'] } } });
  const marcaVazia = op('b2', { kit_conferencia: { baixa_pendente: { em: '2026-12-10T10:00:00Z', erros: [] } } });
  const semMarca = op('b3', { kit_conferencia: { linhas: [] } });

  it('só ficam as que têm a marca com algum erro anotado', async () => {
    responder = () => ({ data: [comMarca, marcaVazia, semMarca], error: null });
    const r = await lerBaixasPendentes();
    expect(r.erro).toBe('');
    expect(r.ops.map(o => o.id)).toEqual(['b1']);
    const p = soDoBanco('oples')[0];
    expect(p.colunas).toBe('id,opl,cliente_nome,status_geral,kit_conferencia');
    expect(p.filtros).toContainEqual(['not', 'kit_conferencia->baixa_pendente', 'is', null]);
    expect(p.filtros).toContainEqual(['not', 'status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")']);
  });

  it('leitura recusada: erro em português e lista vazia', async () => {
    responder = () => falhou;
    const r = await lerBaixasPendentes();
    expect(r.erro).not.toBe('');
    expect(r.ops).toEqual([]);
  });
});

describe('OP nova na fila: a atualização sozinha não mexe na lista debaixo do mouse', () => {
  const lista = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  it('sem segurar (a primeira leitura e o clique em "Atualizar a lista"): mostra tudo', () => {
    expect(separarOpsNovas(lista, new Set(['a']), false)).toEqual({ mostrar: lista, novas: [] });
  });

  it('segurando: a OP que chegou fica de fora e é avisada à parte', () => {
    expect(separarOpsNovas(lista, new Set(['a', 'b']), true)).toEqual({ mostrar: [{ id: 'a' }, { id: 'b' }], novas: [{ id: 'c' }] });
  });

  it('nada chegou: mostra tudo e não avisa', () => {
    expect(separarOpsNovas(lista, new Set(['a', 'b', 'c']), true)).toEqual({ mostrar: lista, novas: [] });
  });

  it('sem nenhuma linha antiga para proteger (tudo é novo): mostra tudo de uma vez', () => {
    expect(separarOpsNovas(lista, new Set(), true)).toEqual({ mostrar: lista, novas: [] });
  });

  it('a OP que estava na tela e saiu da fila não aparece nem como nova', () => {
    expect(separarOpsNovas(lista, new Set(['a', 'x']), true)).toEqual({ mostrar: [{ id: 'a' }], novas: [{ id: 'b' }, { id: 'c' }] });
  });

  it('o código da OP pode vir como número: a comparação é pelo texto', () => {
    expect(separarOpsNovas([{ id: 1 }, { id: 2 }], new Set(['1']), true)).toEqual({ mostrar: [{ id: 1 }], novas: [{ id: 2 }] });
  });
});
