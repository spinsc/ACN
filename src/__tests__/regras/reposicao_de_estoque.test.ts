// A busca do item e a gravação do pedido de reposição de estoque (ReposicaoDeEstoqueDados.ts, plano do Almoxarifado 6.7, nona parte).
// Banco de mentira: cada pedido é anotado (tabela, colunas, filtros e o que se grava) e responde o que o cenário mandar. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: unknown; error?: { message: string; code?: string } | null };
type Pedido = { tabela: string; colunas?: string; filtros: unknown[][]; gravado?: unknown };
interface Passo {
  select(colunas?: string): Passo;
  or(filtro: string): Passo;
  eq(coluna: string, valor: unknown): Passo;
  order(coluna: string): Passo;
  limit(n: number): Passo;
  insert(linhas: unknown): Passo;
  then(ok: (r: Resposta) => unknown): Promise<unknown>;
}

const pedidos: Pedido[] = [];
let resposta: Resposta = { data: [], error: null };

vi.mock('../../banco', () => {
  const de = (tabela: string): Passo => {
    const p: Pedido = { tabela, colunas: undefined, filtros: [], gravado: undefined };
    const passo: Passo = {
      select: (colunas) => { p.colunas = colunas; return passo; },
      or: (filtro) => { p.filtros.push(['or', filtro]); return passo; },
      eq: (coluna, valor) => { p.filtros.push(['eq', coluna, valor]); return passo; },
      order: (coluna) => { p.filtros.push(['order', coluna]); return passo; },
      limit: (n) => { p.filtros.push(['limit', n]); return passo; },
      insert: (linhas) => { p.gravado = linhas; return passo; },
      then: (ok) => { pedidos.push(p); return Promise.resolve(resposta).then(ok); },
    };
    return passo;
  };
  return { bancoAlmoxarifado: { from: de } };
});

import { buscarItensParaReposicao, opDaReposicao, solicitarReposicao, type ItemDaReposicao } from '../../ReposicaoDeEstoqueDados';
import { explicarErroDoBanco } from '../../ErroDoBanco';
import type { UsuarioLogado } from '../../UsuarioLogado';
import type { VinculoValue } from '../../VinculoPicker';

const parafuso: ItemDaReposicao = { id: 'i-1', codigo: 'ZZ-100', nome: 'ZZ PARAFUSO', origem_producao: 'compra', setor_fabricante: null };
const suporte: ItemDaReposicao = { id: 'i-2', codigo: 'ZZ-200', nome: 'ZZ SUPORTE', origem_producao: 'interna', setor_fabricante: 'Serralheria' };
const quem = { id: 'u-1', nome: 'ZZ Pessoa', email: 'zz@teste.local', perfil: 'Almoxarifado' } as unknown as UsuarioLogado;
const falhou = { data: null, error: { message: 'falha inventada' } };

beforeEach(() => { pedidos.length = 0; resposta = { data: [], error: null }; });

describe('a busca do item para a reposição', () => {
  it('pergunta só item ativo, por código ou nome, em ordem de nome e no máximo 8', async () => {
    resposta = { data: [parafuso, suporte], error: null };
    const r = await buscarItensParaReposicao('ZZ');
    expect(r).toEqual({ erro: '', itens: [parafuso, suporte] });
    expect(pedidos).toHaveLength(1);
    const p = pedidos[0];
    expect(p.tabela).toBe('cadastro_itens');
    expect(p.colunas).toBe('id,codigo,nome,origem_producao,setor_fabricante');
    expect(p.filtros).toEqual([['or', 'codigo.ilike.%ZZ%,nome.ilike.%ZZ%'], ['eq', 'ativo', true], ['order', 'nome'], ['limit', 8]]);
  });

  it('nada encontrado é lista vazia SEM erro (a janela diz "Nada encontrado.")', async () => {
    expect(await buscarItensParaReposicao('xx')).toEqual({ erro: '', itens: [] });
  });

  it('busca que falha volta com o erro e sem itens: nunca pode parecer "Nada encontrado."', async () => {
    resposta = falhou;
    expect(await buscarItensParaReposicao('ZZ')).toEqual({ erro: 'falha inventada', itens: [] });
  });
});

describe('a OP da solicitação (é por ela que o PCP confere a pausa do Comercial)', () => {
  it('é o vínculo escolhido pelo Almoxarifado, só quando ele é de OP', () => {
    expect(opDaReposicao({ vinculo_tipo: 'op', vinculo_id: 'op-1' })).toBe('op-1');
    expect(opDaReposicao({ vinculo_tipo: 'os', vinculo_id: 'os-1' })).toBeNull();
    expect(opDaReposicao({ vinculo_tipo: null, vinculo_id: null })).toBeNull();
    expect(opDaReposicao({ vinculo_tipo: 'op', vinculo_id: null })).toBeNull();
  });
});

describe('o pedido de reposição gravado', () => {
  it('grava uma linha "Aguardando Liberação PCP" com o item, a quantidade em número e quem pediu', async () => {
    const erro = await solicitarReposicao({ item: suporte, quantidade: '3', motivo: 'estoque mínimo', vinculo: null, usuario: quem });
    expect(erro).toBe('');
    expect(pedidos[0].tabela).toBe('almoxarifado_solicitacoes_reposicao');
    expect(pedidos[0].gravado).toEqual([{
      item_id: 'i-2', item_codigo: 'ZZ-200', item_nome: 'ZZ SUPORTE', quantidade: 3, motivo: 'estoque mínimo',
      status: 'Aguardando Liberação PCP', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null,
      criado_por: 'zz@teste.local', criado_por_nome: 'ZZ Pessoa',
    }]);
  });

  it('motivo em branco vai como nulo, não como texto vazio', async () => {
    await solicitarReposicao({ item: parafuso, quantidade: '12', motivo: '', vinculo: null, usuario: quem });
    expect((pedidos[0].gravado as { motivo: unknown }[])[0].motivo).toBeNull();
  });

  it('o processo ligado leva tipo, código e descrição', async () => {
    const vinculo = { tipo: 'op', id: 'op-9', descricao: 'A9999.2612' } as unknown as VinculoValue;
    await solicitarReposicao({ item: parafuso, quantidade: '1', motivo: 'x', vinculo, usuario: quem });
    expect(pedidos[0].gravado).toEqual([expect.objectContaining({ vinculo_tipo: 'op', vinculo_id: 'op-9', vinculo_descricao: 'A9999.2612' })]);
  });

  it('o banco recusar volta a frase do erro em português (a janela a mostra e não fecha)', async () => {
    resposta = falhou;
    const erro = await solicitarReposicao({ item: parafuso, quantidade: '1', motivo: '', vinculo: null, usuario: quem });
    expect(erro).toBe(explicarErroDoBanco({ message: 'falha inventada' }));
    expect(erro).not.toBe('');
  });
});
