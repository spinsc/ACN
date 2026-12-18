// O que o kit grava NA OP sem fechar (KitNaOp.ts, plano do Almoxarifado 6.7, sétima parte): a conferência da etapa, a separação pela metade, a marca da baixa que falhou
// e o motivo da espera, mais as contas puras deles. Banco de mentira: cada chamada é anotada e responde o que o cenário mandar. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: unknown; error?: { code?: string; message: string } | null };
type Chamada = { tabela: string; op: string; corpo?: unknown; colunas?: string; filtros: [string, unknown][] };
const chamadas: Chamada[] = [];
let respostas: Record<string, Resposta> = {};
const resposta = (chave: string): Resposta => respostas[chave] ?? { data: [], error: null };

vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    const c: Chamada = { tabela, op: 'select', corpo: undefined, filtros: [] };
    const passo = {
      update: (corpo: unknown) => { c.op = 'update'; c.corpo = corpo; return passo; },
      select: (colunas?: string) => { c.colunas = colunas; return passo; }, maybeSingle: () => passo,
      eq: (k: string, v: unknown) => { c.filtros.push([k, v]); return passo; },
      then: (ok: (r: Resposta) => unknown) => { chamadas.push(c); return Promise.resolve(resposta(`${c.tabela}.${c.op}`)).then(ok); },
    };
    return passo;
  };
  return { bancoAlmoxarifado: { from: pedido } };
});

import { conferirEtapaDaOp, gravarMotivoNaOp, gravarRegistroDaBaixa, gravarSeparacaoNaOp, lerBaixaPendente } from '../../KitNaOp';
import { camposDoMotivo, eventoDoMotivo } from '../../AlmoxFila';
import { eventoDaBaixaRefeita, FRASE_OP_MUDOU, registroDepoisDeRefazerABaixa } from '../../AlmoxarifadoSeguro';
import type { Opl } from '../../OpTipo';

const aOp = (extra: Record<string, unknown> = {}) => ({ id: 'op-1', opl: 'A9999.2612', status_geral: 'Aguardando Almox', ...extra }) as unknown as Opl;
const falhou = { data: null, error: { message: 'falha inventada' } };
const AGORA = '2026-12-18T12:00:00.000Z';
const pendente = { em: '2026-12-10T10:00:00Z', por: 'Antes', erros: ['falha antiga'] };

beforeEach(() => { chamadas.length = 0; respostas = {}; });

describe('antes de mexer, a etapa da OP é relida', () => {
  it('a OP continua onde a tela a viu: pode seguir', async () => {
    respostas = { 'oples.select': { data: { status_geral: 'Aguardando Almox' }, error: null } };
    expect(await conferirEtapaDaOp(aOp())).toBeNull();
    expect(chamadas[0]).toMatchObject({ colunas: 'status_geral', filtros: [['id', 'op-1']] });
  });
  it('mudou de etapa, ou sumiu: a frase de sempre', async () => {
    for (const data of [{ status_geral: 'Cancelado' }, null]) {
      respostas = { 'oples.select': { data, error: null } };
      expect(await conferirEtapaDaOp(aOp())).toEqual({ motivo: 'mudou', frase: FRASE_OP_MUDOU('A9999.2612') });
    }
  });
  it('leitura recusada não vale como "está tudo certo"', async () => {
    respostas = { 'oples.select': falhou };
    const r = await conferirEtapaDaOp(aOp());
    expect(r?.motivo).toBe('erro');
    expect(r?.frase).toMatch(/^Não foi possível conferir a etapa da OP A9999\.2612 agora: .+Nada foi gravado; tente de novo\.$/);
  });
  it('OP sem etapa conhecida não é relida', async () => {
    expect(await conferirEtapaDaOp(aOp({ status_geral: '' }))).toBeNull();
    expect(chamadas).toHaveLength(0);
  });
});

describe('a separação pela metade', () => {
  it('grava o que foi marcado e quem separou, sem mudar a etapa', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    expect(await gravarSeparacaoNaOp('op-1', { kit_conferencia: { linhas: [] } }, 'Pessoa Teste')).toEqual({ ok: true });
    expect(chamadas[0].corpo).toEqual({ kit_conferencia: { linhas: [] }, responsavel_almox: 'Pessoa Teste' });
    expect(chamadas[0].filtros).toEqual([['id', 'op-1']]);
    expect(chamadas[0].colunas).toBe('id');
  });
  it('0 linhas é falha ("sumiu"), e a recusa do banco volta explicada', async () => {
    respostas = { 'oples.update': { data: [], error: null } };
    expect(await gravarSeparacaoNaOp('op-1', {}, 'P')).toEqual({ ok: false, motivo: 'sumiu' });
    respostas = { 'oples.update': falhou };
    const r = await gravarSeparacaoNaOp('op-1', {}, 'P');
    expect(r).toMatchObject({ ok: false, motivo: 'erro' });
    expect(!r.ok && r.motivo === 'erro' && r.erro).toBeTruthy();
  });
});

describe('a baixa que falhou', () => {
  it('relê a OP: diz se ainda há o que refazer e devolve as linhas gravadas agora', async () => {
    const linhas = [{ item_id: 'i1', separado: 2 }];
    respostas = { 'oples.select': { data: { id: 'op-1', opl: 'A9999.2612', status_geral: 'Kit OK - Aguardando PCP', kit_conferencia: { linhas, baixa_pendente: pendente } }, error: null } };
    const r = await lerBaixaPendente(aOp());
    expect(chamadas[0].colunas).toBe('id,opl,status_geral,kit_conferencia');
    expect(r).toMatchObject({ ok: true, pendente: true, linhas, op: { status_geral: 'Kit OK - Aguardando PCP' } });
  });
  it('outra pessoa já refez: não há o que fazer', async () => {
    respostas = { 'oples.select': { data: { id: 'op-1', kit_conferencia: { linhas: [] } }, error: null } };
    expect(await lerBaixaPendente(aOp())).toMatchObject({ ok: true, pendente: false, linhas: [] });
  });
  it('leitura recusada ou OP que não existe: frase, nunca "nada pendente"', async () => {
    respostas = { 'oples.select': { data: null, error: null } };
    expect(await lerBaixaPendente(aOp())).toEqual({ ok: false, frase: 'Não foi possível reler a OP A9999.2612 para refazer a baixa: a OP não foi encontrada.' });
    respostas = { 'oples.select': falhou };
    const r = await lerBaixaPendente(aOp());
    expect(!r.ok && r.frase).toMatch(/^Não foi possível reler a OP A9999\.2612 para refazer a baixa: .+\.$/);
  });
  it('deu certo: o registro sai sem a marca, e o resto fica como estava', () => {
    expect(registroDepoisDeRefazerABaixa({ linhas: [1], baixa_pendente: pendente }, { erros: [] }, AGORA, 'Eu')).toEqual({ linhas: [1] });
    expect(registroDepoisDeRefazerABaixa(null, null, AGORA, 'Eu')).toEqual({});
  });
  it('falhou de novo: a marca antiga é trocada pela de agora', () => {
    expect(registroDepoisDeRefazerABaixa({ linhas: [1], baixa_pendente: pendente }, { erros: ['falha nova'] }, AGORA, 'Eu'))
      .toEqual({ linhas: [1], baixa_pendente: { em: AGORA, por: 'Eu', erros: ['falha nova'] } });
  });
  it('a linha do histórico diz se ficou falha', () => {
    expect(eventoDaBaixaRefeita({ erros: [] })).toBe('Baixa do estoque refeita com sucesso (o kit já estava fechado)');
    expect(eventoDaBaixaRefeita({ erros: ['a', 'b'] })).toBe('Baixa do estoque refeita, mas ainda com falha: a · b');
  });
  it('grava a marca na OP; 0 linhas ou recusa viram a frase que manda clicar de novo', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    expect(await gravarRegistroDaBaixa(aOp(), { linhas: [] })).toBeNull();
    expect(chamadas[0]).toMatchObject({ corpo: { kit_conferencia: { linhas: [] } }, filtros: [['id', 'op-1']], colunas: 'id' });
    for (const r of [{ data: [], error: null }, falhou]) {
      respostas = { 'oples.update': r };
      const frase = await gravarRegistroDaBaixa(aOp(), {});
      expect(frase).toMatch(/^A baixa foi tentada, mas não foi possível atualizar a marca da OP A9999\.2612: .+Clique em "Refazer a baixa" de novo \(o estoque não baixa duas vezes\)\.$/);
    }
  });
});

describe('o motivo da espera', () => {
  it('as colunas: detalhe vazio vira nulo, e tirar o motivo limpa os dois', () => {
    expect(camposDoMotivo('pcp', 'BOM')).toEqual({ almox_motivo_espera: 'pcp', almox_motivo_obs: 'BOM' });
    expect(camposDoMotivo('pcp', '')).toEqual({ almox_motivo_espera: 'pcp', almox_motivo_obs: null });
    expect(camposDoMotivo(null, 'sobrou na caixa')).toEqual({ almox_motivo_espera: null, almox_motivo_obs: null });
  });
  it('a linha do histórico', () => {
    expect(eventoDoMotivo('lote', 'Aguardando o lote')).toBe('Motivo da espera do kit: Aguardando o lote');
    expect(eventoDoMotivo(null, '')).toBe('Motivo da espera do kit retirado');
  });
  it('só grava se a OP ainda está na etapa que a tela viu', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    expect(await gravarMotivoNaOp(aOp(), camposDoMotivo('material', ''))).toBeNull();
    expect(chamadas[0].filtros).toEqual([['id', 'op-1'], ['status_geral', 'Aguardando Almox']]);
    expect(chamadas[0].corpo).toEqual({ almox_motivo_espera: 'material', almox_motivo_obs: null });
  });
  it('mudou de etapa ou o banco recusou', async () => {
    respostas = { 'oples.update': { data: [], error: null } };
    expect(await gravarMotivoNaOp(aOp(), camposDoMotivo('material', ''))).toEqual({ motivo: 'mudou', frase: FRASE_OP_MUDOU('A9999.2612') });
    respostas = { 'oples.update': falhou };
    const r = await gravarMotivoNaOp(aOp(), camposDoMotivo('material', ''));
    expect(r?.motivo).toBe('erro');
    expect(r?.frase).toMatch(/^Não foi possível gravar o motivo da OP A9999\.2612: .+/);
  });
});
