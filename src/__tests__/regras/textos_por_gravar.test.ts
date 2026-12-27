// O texto escrito num painel e ainda não gravado (TextosPorGravar.tsx) e a conclusão de uma análise que o banco recusa (AnaliseWidget.tsx), 27/12/2026. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Pedido = { tabela: string; acao: string; dados: unknown; filtros: Record<string, unknown> };
const banco = vi.hoisted(() => ({ pedidos: [] as Pedido[], responder: (_p: Pedido): { data: unknown; error: unknown } => ({ data: null, error: null }) }));
vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    const p: Pedido = { tabela, acao: 'ler', dados: null, filtros: {} };
    const passo = {
      select: () => passo, update: (d: unknown) => { p.acao = 'mudar'; p.dados = d; return passo; }, insert: (d: unknown) => { p.acao = 'incluir'; p.dados = d; return passo; },
      eq: (k: string, v: unknown) => { p.filtros[k] = v; return passo; }, is: (k: string, v: unknown) => { p.filtros[k] = v; return passo; }, neq: (k: string, v: unknown) => { p.filtros['não ' + k] = v; return passo; },
      then: (ok: (r: unknown) => unknown) => { banco.pedidos.push(p); return Promise.resolve(banco.responder(p)).then(ok); },
    };
    return passo;
  };
  return new Proxy({}, { get: (_a, nome) => (nome === 'then' ? undefined : { from: pedido, channel: () => ({}) }), has: () => true });
});

import { perguntaDeSaida, textosPorGravar } from '../../TextosPorGravar';
import { concluirAnaliseSetor, reabrirAnaliseSetor, type SetorDaAnalise } from '../../AnaliseWidget';
import { calcularAlertasCompras } from '../../ComprasFluxo';

describe('o texto que ainda não foi gravado', () => {
  it('só conta o que mudou de verdade', () => {
    expect(textosPorGravar([{ texto: '' }, { texto: '  ' }, { texto: 'oi' }, { texto: 'igual ', antes: 'igual' }, { texto: '', antes: 'apagou' }]).map(t => t.texto)).toEqual(['oi', '']);
  });
  it('a pergunta diz quantos são, e não fala em descartar o que já está indo', () => {
    expect(perguntaDeSaida([{ texto: '' }])).toBe('');
    expect(perguntaDeSaida([{ texto: 'a' }])).toMatch(/^Há um texto escrito e não gravado\. .*descartar o texto\?$/);
    expect(perguntaDeSaida([{ texto: 'a' }, { texto: 'b' }, { texto: 'c', indo: true }])).toMatch(/^Há 2 textos/);
    expect(perguntaDeSaida([{ texto: 'a', indo: true }])).toMatch(/ainda está sendo gravado/); expect(perguntaDeSaida([{ texto: 'a', indo: true }])).not.toMatch(/descartar/);
  });
});

describe('concluir e reabrir uma análise', () => {
  const setor = { id: 's1', solicitacao_id: 'sol', setor: 'Engenharia', status: 'analisado', analisado_em: '2026-12-27T10:00:00+00:00', notas_editado_em: null } as unknown as SetorDaAnalise, sol = { id: 'sol', origem: 'crm' } as never;
  const concluir = () => concluirAnaliseSetor(setor, sol, { notas: ' Viável ', usuario: 'Ana Inventada' });
  const avisos: string[] = [];
  let recusa = '', situacao: string[] | null = ['analisado', 'pendente'], linhas: { id: string }[] = [{ id: 's1' }], solicitacao = 'em_andamento', noBanco: object | null = null;
  beforeEach(() => {
    avisos.length = 0; banco.pedidos = []; recusa = ''; solicitacao = 'em_andamento'; noBanco = { status: 'analisado', analisado_por: 'Beto Inventado', notas: 'dele' }; situacao = ['analisado', 'pendente']; linhas = [{ id: 's1' }];
    vi.stubGlobal('alert', (t: string) => { avisos.push(t); });
    banco.responder = p => {
      if (recusa === p.tabela + ':' + p.acao) return { data: null, error: { message: 'statement timeout' } };
      if (p.tabela === 'analise_solicitacoes' && p.acao === 'ler') return { data: [{ status: solicitacao }], error: null };
      if (p.tabela === 'analise_setores' && p.acao === 'ler' && p.filtros.id) return { data: noBanco ? [noBanco] : [], error: null };
      return p.tabela === 'analise_setores' && p.acao === 'mudar' ? { data: linhas, error: null } : { data: (situacao || []).map(status => ({ status })), error: null };
    };
  });
  const fechou = () => banco.pedidos.some(p => p.tabela === 'analise_solicitacoes' && (p.dados as { status?: string })?.status === 'finalizada');

  it('grava só a análise que ainda está pendente, e fecha a solicitação só com todos', async () => {
    expect((await concluir()).todosOk).toBe(false); expect(fechou()).toBe(false);
    expect(banco.pedidos[0]).toMatchObject({ dados: { status: 'analisado', notas: 'Viável' }, filtros: { id: 's1', status: 'pendente' } });
    situacao = ['analisado', 'analisado']; expect((await concluir()).todosOk).toBe(true); expect(fechou()).toBe(true); expect(avisos).toEqual([]);
  });
  it('recusada pelo banco: lança erro (antes passava calada, e a tela apagava o texto)', async () => {
    recusa = 'analise_setores:mudar'; await expect(concluir()).rejects.toThrow(/Não foi possível concluir a análise: [^]*não foi gravado:\nViável/);
    expect(banco.pedidos.map(p => p.acao)).toEqual(['mudar', 'ler']);   // nem histórico, nem solicitação
    noBanco = null; await expect(concluir()).rejects.toThrow(/Não foi possível saber se a análise foi concluída: [^]*O que você escreveu:\nViável/);
  });
  it('gravou, mas a resposta se perdeu: o banco confirma e ela segue, fechando a solicitação', async () => {
    recusa = 'analise_setores:mudar'; situacao = ['analisado', 'analisado']; noBanco = { status: 'analisado', analisado_por: 'Ana Inventada', notas: 'Viável' };
    expect((await concluir()).todosOk).toBe(true); expect(fechou()).toBe(true); expect(avisos).toEqual([]);
  });
  it('outra pessoa já concluiu ou cancelou: não passa por cima e devolve o texto na mensagem', async () => {
    linhas = []; await expect(concluir()).rejects.toThrow(/Beto Inventado já concluiu esta análise[^]*não foi gravado:\nViável/);
    noBanco = { status: 'cancelado', analisado_por: null, notas: null }; await expect(concluir()).rejects.toThrow(/foi cancelada[^]*Viável/);
    noBanco = null; await expect(concluir()).rejects.toThrow(/Não foi possível saber se a análise foi concluída/);
    expect(fechou()).toBe(false); expect(banco.pedidos.some(p => p.tabela === 'analise_logs')).toBe(false);
  });
  it('já estava concluída por ela mesma, com o mesmo texto (a resposta de antes se perdeu): segue e fecha a solicitação', async () => {
    linhas = []; situacao = ['analisado', 'analisado']; noBanco = { status: 'analisado', analisado_por: 'Ana Inventada', notas: 'Viável' };
    expect((await concluir()).todosOk).toBe(true); expect(fechou()).toBe(true); expect(banco.pedidos.some(p => p.tabela === 'analise_logs')).toBe(true);
    noBanco = { status: 'analisado', analisado_por: 'Ana Inventada', notas: 'outro texto' }; await expect(concluir()).rejects.toThrow(/não foi gravado:\nViável/);
    noBanco = { status: 'analisado', analisado_por: 'Beto Inventado', notas: 'Viável' }; await expect(concluir()).rejects.toThrow(/Beto Inventado já concluiu/);   // o mesmo texto, de outra pessoa
  });
  it('não conseguiu ler os outros setores: não dá a solicitação por terminada, e avisa que o setor foi gravado', async () => {
    recusa = 'analise_setores:ler'; expect((await concluir()).todosOk).toBe(false); expect(fechou()).toBe(false); expect(avisos.join()).toMatch(/A análise do setor foi gravada, mas/);
    expect(banco.pedidos.filter(p => p.tabela === 'analise_setores' && p.acao === 'ler')).toHaveLength(2);   // tentou duas vezes
    recusa = ''; situacao = []; expect((await concluir()).todosOk).toBe(false);
  });
  it('reabrir recusado lança erro e não mexe na solicitação', async () => {
    recusa = 'analise_setores:mudar'; await expect(reabrirAnaliseSetor(setor)).rejects.toThrow(/Não foi possível reabrir/); expect(banco.pedidos.filter(p => p.tabela === 'analise_solicitacoes' && p.acao === 'mudar')).toHaveLength(0);
    recusa = ''; linhas = []; await expect(reabrirAnaliseSetor(setor)).rejects.toThrow(/o parecer mudou depois que esta tela foi lida/);
    expect(banco.pedidos.at(-1)).toMatchObject({ acao: 'mudar', filtros: { id: 's1', status: 'analisado', analisado_em: '2026-12-27T10:00:00+00:00', notas_editado_em: null } });
    solicitacao = 'cancelada'; banco.pedidos = []; await expect(reabrirAnaliseSetor(setor)).rejects.toThrow(/esta solicitação foi cancelada/); expect(banco.pedidos.some(p => p.acao === 'mudar')).toBe(false);
    solicitacao = 'em_andamento'; recusa = 'analise_solicitacoes:ler'; await expect(reabrirAnaliseSetor(setor)).rejects.toThrow(/Não foi possível reabrir/); expect(banco.pedidos.some(p => p.acao === 'mudar')).toBe(false); recusa = '';
    linhas = [{ id: 's1' }]; await reabrirAnaliseSetor(setor); expect(banco.pedidos.at(-1)).toMatchObject({ tabela: 'analise_solicitacoes', dados: { status: 'em_andamento' } });
  });
});

describe('avisos de compras: a chave do cartão', () => {
  it('registrar a posição de um fornecedor cria as linhas de todos: a chave do outro não muda, e o texto escrito nele fica', () => {
    const pedido = { id: 'P1', status_compra: 'Comprado', ultima_movimentacao_em: '2026-12-01T10:00:00Z', data_prevista_recebimento: '2026-12-10', vencedoras: [{ cotacao_id: 'c1', fornecedor: 'Alfa', itens: [0] }, { cotacao_id: 'c2', fornecedor: 'Beta', itens: [1] }], itens: [{ nome: 'a', quantidade: 1 }, { nome: 'b', quantidade: 1 }] };
    const linha = (id: string, cotacao_id: string, fornecedor: string, posicao_em: string | null) => ({ id, pedido_id: 'P1', cotacao_id, fornecedor, data_prevista: '2026-12-10', situacao: 'aguardando', posicao_em });
    const agora = new Date('2026-12-22T15:00:00-03:00'), chaves = (l: object[]) => calcularAlertasCompras([pedido], agora, l).map(a => a.chave);
    const antes = chaves([]), depois = chaves([linha('u1', 'c1', 'Alfa', '2026-12-22T14:00:00-03:00'), linha('u2', 'c2', 'Beta', null)]);
    expect(new Set(antes).size).toBe(2); expect(depois).toHaveLength(1); expect(antes).toContain(depois[0]);
  });
});
