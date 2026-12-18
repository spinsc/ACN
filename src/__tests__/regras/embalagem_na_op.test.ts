// O que a embalagem e o kit gravam NA OP e nas remessas (EmbalagemNaOp.ts, plano do Almoxarifado 6.7, sexta parte): a etapa que só grava se a OP ainda está onde a tela a viu,
// a parte de cada setor, a linha da remessa, o cancelamento da remessa na ordem certa e as frases. Banco de mentira: cada chamada é anotada e responde o que o cenário mandar. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data?: unknown; error?: { code?: string; message: string } | null };
type Chamada = { tabela: string; op: string; corpo?: unknown; filtros: [string, unknown][] };
const chamadas: Chamada[] = [];
let respostas: Record<string, Resposta> = {};
const resposta = (chave: string): Resposta => respostas[chave] ?? { data: [], error: null };

vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    const c: Chamada = { tabela, op: 'select', corpo: undefined, filtros: [] };
    const passo = {
      insert: (corpo: unknown) => { c.op = 'insert'; c.corpo = corpo; return passo; },
      update: (corpo: unknown) => { c.op = 'update'; c.corpo = corpo; return passo; },
      select: () => passo, maybeSingle: () => passo,
      eq: (k: string, v: unknown) => { c.filtros.push([k, v]); return passo; },
      then: (ok: (r: Resposta) => unknown) => { chamadas.push(c); return Promise.resolve(resposta(`${c.tabela}.${c.op}`)).then(ok); },
    };
    return passo;
  };
  const rpc = (nome: string, args: unknown) => { chamadas.push({ tabela: 'rpc', op: nome, corpo: args, filtros: [] }); return Promise.resolve(resposta(`rpc.${nome}`)); };
  return { bancoAlmoxarifado: { from: pedido, rpc } };
});
const historico = vi.fn(async (_m: unknown) => ({ error: null as null | { message: string } }));
const recado = vi.fn(async (_op: unknown, _texto: string, _quem: unknown) => '');
vi.mock('../../AlmoxarifadoHistorico', () => ({ registrarMovimentoDaOp: (m: unknown) => historico(m) }));
vi.mock('../../EmbalagemDados', () => ({ gravarRecadoDaOp: (op: unknown, texto: string, quem: unknown) => recado(op, texto, quem) }));

import { cancelarRemessaNoBanco, gravarDadosDaOp, gravarEtapaDaOp, gravarParteDeAdaptacao, gravarParteDeEnvio, gravarRemessa, reabrirMinhaParte } from '../../EmbalagemNaOp';
import { fraseDaRemessaNaoGravada, fraseDoComplementoConcluido, motivoQueNaoCancelaARemessa, statusDepoisDoComplemento } from '../../PlanoDaEmbalagem';
import { statusDeLiberacaoComercial } from '../../FluxoEntrega';
import { FRASE_OP_MUDOU } from '../../AlmoxarifadoSeguro';
import type { Opl } from '../../OpTipo';
import type { UsuarioLogado } from '../../UsuarioLogado';

const usuario = { id: 'u1', nome: 'Pessoa Teste', email: 'pessoa@teste.invalid' } as unknown as UsuarioLogado;
const quem = { setor: 'Almoxarifado', usuario };
const aOp = (extra: Record<string, unknown> = {}) => ({ id: 'op-1', opl: 'A9999.2612', status_geral: 'Aguardando Almox', tipo_projeto: 'Venda para Envio', fluxo_entrega: 'envio_material', itens_vendidos: [], seriais_itens: [], ...extra }) as unknown as Opl;
const itensComTelecom = [{ nome: 'ITEM DE TESTE', qtd: 1 }, { nome: 'RÁDIO TESTE', qtd: 1, setor: 'Telecom' }];
const feitas = () => chamadas.map(c => `${c.tabela}.${c.op}`);

beforeEach(() => { chamadas.length = 0; respostas = {}; historico.mockClear(); recado.mockClear(); recado.mockResolvedValue(''); historico.mockResolvedValue({ error: null }); });

describe('a OP muda de etapa', () => {
  it('grava os campos na ordem de sempre e só vale se a OP ainda está na etapa que a tela viu', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    const r = await gravarEtapaDaOp({ opl: aOp(), statusAlmox: 'Kit OK', statusGeral: 'Aguardando Cotacao Frete', obs: 'frágil', extra: { seriais_equipamentos: 'S1' }, responsavel: 'Pessoa Teste' });
    expect(r.ok).toBe(true);
    expect(chamadas).toHaveLength(1);
    const c = chamadas[0];
    expect(c.filtros).toEqual([['id', 'op-1'], ['status_geral', 'Aguardando Almox']]);
    const corpo = c.corpo as Record<string, unknown>;
    expect(Object.keys(corpo)).toEqual(['status_almox', 'status_geral', 'obs_almox', 'data_kiting', 'responsavel_almox', 'seriais_equipamentos']);
    expect(corpo).toMatchObject({ status_almox: 'Kit OK', status_geral: 'Aguardando Cotacao Frete', obs_almox: 'frágil', responsavel_almox: 'Pessoa Teste', seriais_equipamentos: 'S1' });
    if (r.ok) expect(corpo.data_kiting).toBe(r.agora);
  });
  it('o que a regra pura monta por último manda sobre os campos de sempre', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    await gravarEtapaDaOp({ opl: aOp(), statusAlmox: 'Kit OK', statusGeral: 'X', obs: '', extra: { obs_almox: 'da regra' }, responsavel: undefined });
    expect((chamadas[0].corpo as Record<string, unknown>).obs_almox).toBe('da regra');
  });
  it('OP sem etapa conhecida não leva o segundo filtro', async () => {
    respostas = { 'oples.update': { data: [{ id: 'op-1' }], error: null } };
    await gravarEtapaDaOp({ opl: aOp({ status_geral: '' }), statusAlmox: 'Kit OK', statusGeral: 'X', obs: '', extra: {}, responsavel: 'P' });
    expect(chamadas[0].filtros).toEqual([['id', 'op-1']]);
  });
  it('o banco recusa: a frase diz qual OP e por quê', async () => {
    respostas = { 'oples.update': { data: null, error: { message: 'falha inventada' } } };
    const r = await gravarEtapaDaOp({ opl: aOp(), statusAlmox: 'Kit OK', statusGeral: 'X', obs: '', extra: {}, responsavel: 'P' });
    expect(r).toMatchObject({ ok: false, motivo: 'erro' });
    expect(!r.ok && r.frase).toMatch(/^Não foi possível atualizar a OP A9999\.2612: .+/);
  });
  it('0 linhas devolvidas = alguém mexeu na OP antes: nada foi gravado e a frase é a de sempre', async () => {
    respostas = { 'oples.update': { data: [], error: null } };
    const r = await gravarEtapaDaOp({ opl: aOp(), statusAlmox: 'Kit OK', statusGeral: 'X', obs: '', extra: {}, responsavel: 'P' });
    expect(r).toEqual({ ok: false, motivo: 'mudou', frase: FRASE_OP_MUDOU('A9999.2612') });
  });
});

describe('a OP recebe dados sem andar', () => {
  it('grava pelo id e devolve nulo', async () => {
    expect(await gravarDadosDaOp('op-1', { obs_almox: 'x' })).toBeNull();
    expect(chamadas[0]).toMatchObject({ tabela: 'oples', op: 'update', corpo: { obs_almox: 'x' }, filtros: [['id', 'op-1']] });
  });
  it('o banco recusa: devolve o erro já explicado', async () => {
    respostas = { 'oples.update': { data: null, error: { message: 'falha inventada' } } };
    expect(await gravarDadosDaOp('op-1', {})).toBeTruthy();
  });
});

describe('a parte de cada setor', () => {
  it('envio: chama a função do banco com os três parâmetros e devolve as partes de agora', async () => {
    respostas = { 'rpc.oples_gravar_parte_envio': { data: { Almoxarifado: { volumes: 1 } }, error: null } };
    const r = await gravarParteDeEnvio('op-1', 'Almoxarifado', { volumes: 1 });
    expect(r).toEqual({ ok: true, partes: { Almoxarifado: { volumes: 1 } } });
    expect(chamadas[0]).toMatchObject({ tabela: 'rpc', op: 'oples_gravar_parte_envio', corpo: { p_id: 'op-1', p_setor: 'Almoxarifado', p_parte: { volumes: 1 } } });
    expect(Object.keys(chamadas[0].corpo as object)).toEqual(['p_id', 'p_setor', 'p_parte']);
  });
  it('kit dividido: a fase é sempre o kit e os parâmetros vão na ordem de sempre', async () => {
    respostas = { 'rpc.oples_gravar_parte_adaptacao': { data: { kit: {} }, error: null } };
    const r = await gravarParteDeAdaptacao('op-1', 'Telecom', { concluida_em: 'x', por: 'P', seriais: null });
    expect(r).toEqual({ ok: true, partes: { kit: {} } });
    expect(Object.keys(chamadas[0].corpo as object)).toEqual(['p_id', 'p_fase', 'p_setor', 'p_parte']);
    expect(chamadas[0].corpo).toMatchObject({ p_fase: 'kit', p_setor: 'Telecom' });
  });
  it('erro do banco e resposta vazia viram frase; nunca "gravou"', async () => {
    respostas = { 'rpc.oples_gravar_parte_envio': { data: null, error: { message: 'falha inventada' } } };
    const a = await gravarParteDeEnvio('op-1', 'Almoxarifado', null);
    expect(a.ok).toBe(false);
    expect(!a.ok && a.erro).toBeTruthy();
    respostas = { 'rpc.oples_gravar_parte_adaptacao': { data: null, error: null } };
    expect(await gravarParteDeAdaptacao('op-1', 'Almoxarifado', null)).toEqual({ ok: false, erro: 'sem resposta' });
  });
  it('refazer a parte: o kit dividido usa a função da adaptação e o envio a da venda composta, as duas com a parte nula', async () => {
    expect(await reabrirMinhaParte(aOp({ tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', itens_vendidos: itensComTelecom }), 'Almoxarifado')).toBeNull();
    expect(chamadas[0]).toMatchObject({ op: 'oples_gravar_parte_adaptacao', corpo: { p_id: 'op-1', p_fase: 'kit', p_setor: 'Almoxarifado', p_parte: null } });
    expect(await reabrirMinhaParte(aOp({ itens_vendidos: itensComTelecom }), 'Telecom')).toBeNull();
    expect(chamadas[1]).toMatchObject({ op: 'oples_gravar_parte_envio', corpo: { p_id: 'op-1', p_setor: 'Telecom', p_parte: null } });
  });
  it('refazer a parte: só o erro conta (a resposta vazia da função não é falha)', async () => {
    respostas = { 'rpc.oples_gravar_parte_envio': { data: null, error: null } };
    expect(await reabrirMinhaParte(aOp(), 'Almoxarifado')).toBeNull();
    respostas = { 'rpc.oples_gravar_parte_envio': { data: null, error: { message: 'falha inventada' } } };
    expect(await reabrirMinhaParte(aOp(), 'Almoxarifado')).toBeTruthy();
  });
});

describe('a remessa', () => {
  const linha = { opl_id: 'op-1', numero: 2, unidades: 1 } as unknown as Parameters<typeof gravarRemessa>[0];
  it('grava a linha e devolve o id', async () => {
    respostas = { 'op_remessas.insert': { data: [{ id: 'rem-9' }], error: null } };
    expect(await gravarRemessa(linha, 2)).toEqual({ ok: true, id: 'rem-9' });
    expect(chamadas[0]).toMatchObject({ tabela: 'op_remessas', op: 'insert', corpo: [linha] });
  });
  it('número repetido (23505): diz que outra pessoa embalou ao mesmo tempo', async () => {
    respostas = { 'op_remessas.insert': { data: null, error: { code: '23505', message: 'duplicate key' } } };
    const r = await gravarRemessa(linha, 2);
    expect(!r.ok && r.frase).toMatch(/^A remessa 2 desta OP já foi gravada/);
  });
  it('outro erro, ou resposta sem id: "nada foi enviado"', async () => {
    respostas = { 'op_remessas.insert': { data: null, error: { message: 'falha inventada' } } };
    const a = await gravarRemessa(linha, 2);
    expect(!a.ok && a.frase).toMatch(/^Não foi possível gravar a remessa: .+\n\nNada foi enviado; tente de novo\.$/);
    respostas = { 'op_remessas.insert': { data: [], error: null } };
    expect(await gravarRemessa(linha, 2)).toEqual({ ok: false, frase: 'Não foi possível gravar a remessa: sem resposta\n\nNada foi enviado; tente de novo.' });
  });
});

describe('cancelar a remessa', () => {
  const pedido = { op: aOp({ seriais_itens: [{ produto: 'RÁDIO TESTE', serial: 'SN-A' }, { produto: 'RÁDIO TESTE', serial: 'SN-B' }] }), remessaId: 'rem-1', numero: 1, unidades: 1, freteId: 'fr-1' as string | null, itens: [{ produto: 'RÁDIO TESTE', serial: 'SN-A' }], motivo: '  erro de contagem ', quem };
  const frete = (status: string) => ({ data: { id: 'fr-1', status, observacoes: 'obs do frete' }, error: null });

  it('na ordem: lê o frete, cancela o frete, cancela a remessa, tira os seriais, histórico e recado', async () => {
    respostas = { 'pcp_fretes.select': frete('Cotação') };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(r).toEqual({ ok: true, sobraram: [{ produto: 'RÁDIO TESTE', serial: 'SN-B' }], avisos: [] });
    expect(feitas()).toEqual(['pcp_fretes.select', 'pcp_fretes.update', 'op_remessas.update', 'oples.update']);
    expect(chamadas[1].corpo).toEqual({ status: 'Cancelado', observacoes: 'obs do frete · Cancelado: remessa 1 cancelada no Almoxarifado — erro de contagem' });
    expect(chamadas[1].filtros).toEqual([['id', 'fr-1']]);
    expect(chamadas[2].corpo).toMatchObject({ cancelada: true, cancelada_por_nome: 'Pessoa Teste', motivo_cancelamento: 'erro de contagem' });
    expect(chamadas[2].filtros).toEqual([['id', 'rem-1']]);
    expect(chamadas[3].corpo).toEqual({ seriais_itens: [{ produto: 'RÁDIO TESTE', serial: 'SN-B' }], seriais_equipamentos: 'RÁDIO TESTE: SN-B' });
    expect(historico.mock.calls[0][0]).toMatchObject({ setor: 'Almoxarifado', evento: 'Remessa 1 cancelada (1 unidade(s) voltam ao saldo) — erro de contagem' });
    expect(recado).toHaveBeenCalledWith(pedido.op, 'Remessa 1 cancelada (1 unidade(s) voltam ao saldo): erro de contagem.', quem);
  });
  it('frete já entregue: recusa sem gravar nada', async () => {
    respostas = { 'pcp_fretes.select': frete('Entregue') };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(r).toEqual({ ok: false, frase: 'O frete da remessa 1 já foi entregue — não dá para cancelar a remessa.' });
    expect(feitas()).toEqual(['pcp_fretes.select']);
  });
  it('não conseguiu ler o frete: recusa sem gravar nada', async () => {
    respostas = { 'pcp_fretes.select': { data: null, error: { message: 'falha inventada' } } };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(!r.ok && r.frase).toMatch(/^Não consegui conferir o frete desta remessa: .+/);
    expect(feitas()).toEqual(['pcp_fretes.select']);
  });
  it('não conseguiu cancelar o frete: a remessa não é tocada', async () => {
    respostas = { 'pcp_fretes.select': frete('Cotação'), 'pcp_fretes.update': { data: null, error: { message: 'falha inventada' } } };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(!r.ok && r.frase).toMatch(/^Não consegui cancelar o frete desta remessa: .+\n\nNada foi cancelado\.$/);
    expect(feitas()).toEqual(['pcp_fretes.select', 'pcp_fretes.update']);
  });
  it('frete já cancelado ou remessa sem frete: o frete não é mexido', async () => {
    respostas = { 'pcp_fretes.select': frete('Cancelado') };
    await cancelarRemessaNoBanco(pedido);
    expect(feitas()).toEqual(['pcp_fretes.select', 'op_remessas.update', 'oples.update']);
    chamadas.length = 0;
    await cancelarRemessaNoBanco({ ...pedido, freteId: null });
    expect(feitas()).toEqual(['op_remessas.update', 'oples.update']);
  });
  it('a remessa não cancela: frase e nada mais foi mexido', async () => {
    respostas = { 'pcp_fretes.select': frete('Cotação'), 'op_remessas.update': { data: null, error: { message: 'falha inventada' } } };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(!r.ok && r.frase).toMatch(/^Não foi possível cancelar a remessa: .+/);
    expect(feitas()).toEqual(['pcp_fretes.select', 'pcp_fretes.update', 'op_remessas.update']);
    expect(historico).not.toHaveBeenCalled();
  });
  it('os seriais não saem da OP: a remessa JÁ foi cancelada, vira aviso e o resto segue', async () => {
    respostas = { 'pcp_fretes.select': frete('Cotação'), 'oples.update': { data: null, error: { message: 'falha inventada' } } };
    const r = await cancelarRemessaNoBanco(pedido);
    expect(r.ok).toBe(true);
    expect(r.ok && r.avisos[0]).toMatch(/^A remessa foi cancelada, mas não consegui tirar os seriais dela da OP: .+/);
    expect(historico).toHaveBeenCalledTimes(1);
    expect(recado).toHaveBeenCalledTimes(1);
  });
  it('o recado que não grava entra nos avisos, depois do aviso dos seriais', async () => {
    respostas = { 'pcp_fretes.select': frete('Cotação'), 'oples.update': { data: null, error: { message: 'falha inventada' } } };
    recado.mockResolvedValue('O recado ao andamento da OP A9999.2612 não foi gravado (x); avise o vendedor por outro meio.');
    const r = await cancelarRemessaNoBanco(pedido);
    expect(r.ok && r.avisos).toHaveLength(2);
    expect(r.ok && r.avisos[1]).toMatch(/^O recado ao andamento/);
  });
});

describe('frases e regras puras', () => {
  it('remessa que não gravou', () => {
    expect(fraseDaRemessaNaoGravada({ numero: 3, codigo: '23505', erro: 'x' })).toBe('A remessa 3 desta OP já foi gravada (outra pessoa embalou ao mesmo tempo, ou esta janela ficou aberta). Feche a janela e abra "EMBALAR" de novo.');
    expect(fraseDaRemessaNaoGravada({ numero: 3, codigo: '42501', erro: 'sem permissão' })).toBe('Não foi possível gravar a remessa: sem permissão\n\nNada foi enviado; tente de novo.');
    expect(fraseDaRemessaNaoGravada({ numero: 3, codigo: undefined, erro: null })).toBe('Não foi possível gravar a remessa: sem resposta\n\nNada foi enviado; tente de novo.');
  });
  it('o último complemento: espera os fretes que não saíram ou segue para a liberação comercial', () => {
    const op = aOp();
    expect(statusDepoisDoComplemento(op, 2)).toBe('Aguardando Cotacao Frete');
    expect(statusDepoisDoComplemento(op, 0)).toBe(statusDeLiberacaoComercial(op));
    expect(fraseDoComplementoConcluido('A9999.2612', 1)).toBe('Não falta mais nada da OP A9999.2612: ela espera os fretes das remessas saírem para seguir para o Comercial.');
    expect(fraseDoComplementoConcluido('A9999.2612', 0)).toBe('Não falta mais nada da OP A9999.2612: ela segue para a liberação comercial.');
  });
  it('o que impede cancelar a remessa: complemento ainda ativo ou leitura que falhou', () => {
    const ativo = { cancelado: false, remessa_id: 'rem-1' };
    expect(motivoQueNaoCancelaARemessa({ complementos: [], erro: null }, 'rem-1', 1)).toBe('');
    expect(motivoQueNaoCancelaARemessa({ complementos: [{ cancelado: true, remessa_id: 'rem-1' }, { cancelado: false, remessa_id: 'rem-2' }], erro: null }, 'rem-1', 1)).toBe('');
    expect(motivoQueNaoCancelaARemessa({ complementos: [ativo], erro: null }, 'rem-1', 1)).toBe('A remessa 1 tem complemento registrado: cancele o complemento antes (botão REGISTRAR COMPLEMENTO na fila).');
    expect(motivoQueNaoCancelaARemessa({ complementos: [], erro: 'falha inventada' }, 'rem-1', 1)).toBe('Não consegui conferir os complementos desta remessa (falha inventada). Nada foi cancelado.');
    // a leitura que falhou vale antes: nunca "sem complemento"
    expect(motivoQueNaoCancelaARemessa({ complementos: [ativo], erro: 'falha inventada' }, 'rem-1', 1)).toMatch(/^Não consegui conferir/);
  });
});
