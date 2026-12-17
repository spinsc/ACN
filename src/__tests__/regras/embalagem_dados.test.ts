// O que a embalagem grava fora da OP (EmbalagemDados.ts, plano do Almoxarifado 6.7): o pedido de frete que abre ou não abre, o "Tentar de novo" que nunca abre
// dois, a ligação com a remessa, o recado e o endereço ajustado. Banco de mentira: cada chamada é anotada e responde o que o cenário mandar. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: { id: string }[] | null; error?: { code?: string; message: string } | null };
const chamadas: { tabela: string; op: string; corpo?: unknown; filtros: [string, unknown][] }[] = [];
let respostas: Record<string, Resposta> = {};

vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    const c = { tabela, op: 'select', corpo: undefined as unknown, filtros: [] as [string, unknown][] };
    const passo = {
      insert: (corpo: unknown) => { c.op = 'insert'; c.corpo = corpo; return passo; },
      update: (corpo: unknown) => { c.op = 'update'; c.corpo = corpo; return passo; },
      select: () => passo, limit: () => passo,
      eq: (k: string, v: unknown) => { c.filtros.push([k, v]); return passo; },
      neq: (k: string, v: unknown) => { c.filtros.push(['!' + k, v]); return passo; },
      then: (ok: (r: Resposta) => unknown) => { chamadas.push(c); return Promise.resolve(respostas[`${c.tabela}.${c.op}`] ?? { data: [], error: null }).then(ok); },
    };
    return passo;
  };
  return { bancoAlmoxarifado: { from: pedido } };
});
const historico = vi.fn(async (_m: unknown) => ({ error: null as null | { message: string } }));
const aLogistica = vi.fn(async (_d: unknown) => ({ avisados: [], erro: '' }));
const aosEnvolvidos = vi.fn(async (_d: unknown) => 1);
vi.mock('../../AlmoxarifadoHistorico', () => ({ registrarMovimentoDaOp: (m: unknown) => historico(m) }));
vi.mock('../../FreteNovoAvisoDados', () => ({ avisarLogisticaDoFrete: (d: unknown) => aLogistica(d) }));
vi.mock('../../NotificarEnvolvidos', () => ({ notificarEnvolvidosOp: (d: unknown) => aosEnvolvidos(d) }));

import { abrirPedidoDeFrete, avisarDaEmbalagem, gravarRecadoDaOp, registrarEnderecoAjustado, tentarAbrirOFrete } from '../../EmbalagemDados';
import type { PedidoDeFreteMontado } from '../../PlanoDaEmbalagem';
import type { UsuarioLogado } from '../../UsuarioLogado';

const usuario = { id: 'u1', nome: 'Pessoa Teste', email: 'pessoa@teste.invalid' } as unknown as UsuarioLogado;
const quem = { setor: 'Almoxarifado', usuario };
const op = { id: 'op-1', opl: 'A9999.2612' };
const pedido = { vinculo_id: 'op-1', vinculo_desc: 'OP A9999.2612', quantidade_volumes: 2, peso_total: 10, destino: 'Cidade / SC', data_prevista: null } as unknown as PedidoDeFreteMontado;
const falta = { opId: 'op-1', numeroOp: 'A9999.2612', payload: pedido, remessaId: 'rem-1', numeroRemessa: 2, motivo: 'falhou antes' };
const feitas = () => chamadas.map(c => `${c.tabela}.${c.op}`);

beforeEach(() => { chamadas.length = 0; respostas = {}; historico.mockClear(); aLogistica.mockClear(); aosEnvolvidos.mockClear(); aLogistica.mockResolvedValue({ avisados: [], erro: '' }); });

describe('abrir o pedido de frete da embalagem', () => {
  it('abre, avisa a Logística e liga o pedido à remessa', async () => {
    respostas = { 'pcp_fretes.insert': { data: [{ id: 'f1' }], error: null } };
    const r = await abrirPedidoDeFrete({ op, pedido, remessaId: 'rem-1', numeroRemessa: 2, quem });
    expect(r).toEqual({ porAbrir: null, avisos: [] });
    expect(feitas()).toEqual(['pcp_fretes.insert', 'op_remessas.update']);
    expect(chamadas[1].corpo).toEqual({ frete_id: 'f1' });
    expect(chamadas[1].filtros).toEqual([['id', 'rem-1']]);
    expect(aLogistica).toHaveBeenCalledTimes(1);
    expect(aLogistica.mock.calls[0][0]).toMatchObject({ setorOrigem: 'Almoxarifado', carga: { volumes: 2, pesoKg: 10, destino: 'Cidade / SC', remessa: 2 } });
  });
  it('pedido que não abre volta para a faixa "Tentar de novo", sem avisar nem ligar', async () => {
    respostas = { 'pcp_fretes.insert': { data: null, error: { message: 'falha inventada' } } };
    const r = await abrirPedidoDeFrete({ op, pedido, remessaId: 'rem-1', numeroRemessa: 2, quem });
    expect(r.porAbrir).toMatchObject({ opId: 'op-1', numeroOp: 'A9999.2612', remessaId: 'rem-1', numeroRemessa: 2, payload: pedido });
    expect(r.porAbrir?.motivo).toBeTruthy();
    expect(feitas()).toEqual(['pcp_fretes.insert']);
    expect(aLogistica).not.toHaveBeenCalled();
  });
  it('aviso que não sai e ligação que falha viram frases, sem desfazer o pedido', async () => {
    respostas = { 'pcp_fretes.insert': { data: [{ id: 'f1' }], error: null }, 'op_remessas.update': { error: { message: 'x' } } };
    aLogistica.mockResolvedValue({ avisados: [], erro: 'ninguém cadastrado.' });
    const r = await abrirPedidoDeFrete({ op, pedido, remessaId: 'rem-1', numeroRemessa: 2, quem });
    expect(r.porAbrir).toBeNull();
    expect(r.avisos[0]).toBe('O pedido de frete da OP A9999.2612 abriu, mas a Logística não foi avisada: ninguém cadastrado.');
    expect(r.avisos[1]).toContain('O frete da remessa 2 foi aberto, mas não consegui ligá-lo à remessa');
    expect(r.avisos[1]).toContain('o cancelamento da remessa não conseguirá cancelar o frete sozinho.');
  });
});

describe('"Tentar de novo"', () => {
  it('se o pedido já existe (resposta perdida), não abre outro: só liga à remessa', async () => {
    respostas = { 'pcp_fretes.select': { data: [{ id: 'f9' }], error: null } };
    const r = await tentarAbrirOFrete(falta, quem);
    expect(r).toEqual({ aberto: true, avisos: [] });
    expect(feitas()).toEqual(['pcp_fretes.select', 'op_remessas.update']);
    expect(chamadas[0].filtros).toEqual([['vinculo_id', 'op-1'], ['vinculo_desc', 'OP A9999.2612'], ['!status', 'Cancelado']]);
    expect(aLogistica).not.toHaveBeenCalled();
  });
  it('se não existe, abre um, avisa a Logística e liga', async () => {
    respostas = { 'pcp_fretes.insert': { data: [{ id: 'f1' }], error: null } };
    const r = await tentarAbrirOFrete(falta, quem);
    expect(r.aberto).toBe(true);
    expect(feitas()).toEqual(['pcp_fretes.select', 'pcp_fretes.insert', 'op_remessas.update']);
    expect(aLogistica).toHaveBeenCalledTimes(1);
  });
  it('sem conseguir conferir, não insere e a faixa fica como estava', async () => {
    respostas = { 'pcp_fretes.select': { data: null, error: { message: 'x' } } };
    const r = await tentarAbrirOFrete(falta, quem);
    expect(r).toMatchObject({ aberto: false, motivo: null });
    expect(feitas()).toEqual(['pcp_fretes.select']);
  });
  it('banco que não devolve a linha é falha, nunca "aberto"', async () => {
    respostas = { 'pcp_fretes.insert': { data: [], error: null } };
    const r = await tentarAbrirOFrete(falta, quem);
    expect(r.aberto).toBe(false);
    expect(!r.aberto && r.motivo).toBeTruthy();
    expect(!r.aberto && r.erro).toContain('Não foi possível abrir o pedido de frete da OP A9999.2612');
    expect(feitas()).toEqual(['pcp_fretes.select', 'pcp_fretes.insert']);
  });
});

describe('recado e endereço', () => {
  it('o recado vai ao andamento da OP em nome de quem gravou', async () => {
    expect(await gravarRecadoDaOp(op, 'Embalado.', quem)).toBe('');
    expect(chamadas[0].corpo).toMatchObject({ referencia_id: 'A9999.2612', referencia_tipo: 'op', setor: 'Almoxarifado', texto: 'Embalado.', usuario_nome: 'Pessoa Teste' });
  });
  it('recado que não grava é dito, e quem acompanha é avisado do mesmo jeito', async () => {
    respostas = { 'op_acompanhamentos.insert': { error: { message: 'x' } } };
    const aviso = await avisarDaEmbalagem(op, 'Embalado.', 'Embalagem e frete', quem);
    expect(aviso).toContain('O recado ao andamento da OP A9999.2612 não foi gravado');
    expect(aosEnvolvidos).toHaveBeenCalledWith({ ref: 'A9999.2612', texto: 'Embalado.', assunto: 'Embalagem e frete', autorId: 'u1', autorNome: 'Pessoa Teste' });
  });
  it('o histórico do endereço só ganha linha quando algo mudou', async () => {
    const base = { ...op, destino_cep: '88130-000', destino_cidade: 'Cidade', destino_uf: 'SC' };
    expect(await registrarEnderecoAjustado(base, { destino_cep: '88130000', destino_cidade: 'Cidade ', destino_uf: 'SC' }, quem)).toBe('');
    expect(historico).not.toHaveBeenCalled();
    expect(await registrarEnderecoAjustado(base, { destino_cep: '88130-000', destino_cidade: 'Outra', destino_uf: 'SC' }, quem)).toBe('');
    expect(historico).toHaveBeenCalledTimes(1);
    expect((historico.mock.calls[0][0] as { evento: string }).evento).toContain('cidade: Cidade → Outra');
  });
});
