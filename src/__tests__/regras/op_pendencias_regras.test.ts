// PCP 7.1 (23/12/2026): a rede de testes das pendências de fabricação e compra, ANTES de mexer nelas (a regra saiu de OpPendencias.tsx para OpPendenciasRegras.ts sem mudar nada).
// Pendências e OPs inventadas; cada conta feita à mão. As regras são as decididas com o usuário (21/09, 12/10, 27/10, 17/11 e 19/11/2026), citadas no arquivo das regras.
import { describe, expect, it } from 'vitest';
import {
  SETORES_QUE_SEGURAM, ehDesenvolvimentoDoPcp, compraJaRecebida, seguraAOp, etapasDaPendencia, pendenciaFechada, pendenciasDaOp, progressoPendencias, frasePendenciasNaoLidas,
  motivoBloqueio, registroDaPendencia, naoTravaOKit, travaKit100, travaRecebimento, liberaveisPeloPcp, travaConclusaoProducao, textoFaltando, linhaDoHistorico,
} from '../../OpPendenciasRegras';
import type { Opl } from '../../OpTipo';

const op = (pendencias_kit?: unknown) => ({ id: 'op1', opl: 'ZZ1', pendencias_kit } as unknown as Opl);
const MARCA = { por: 'Ana', em: '2026-12-01T10:00:00.000Z' };

// o vínculo como o dossiê (OpVinculos) o monta: demandas de setor e compras
const chicote = (extra = {}) => ({ id: 'c1', grupo: 'demanda', setor: 'Chicotes', titulo: 'Chicote da sirene', aberto: true, status: 'Pendente', ...extra });
const serralheria = (extra = {}) => ({ id: 's1', grupo: 'demanda', setor: 'Serralheria', titulo: 'Suporte', aberto: true, status: 'Pendente', ...extra });
const compra = (extra = {}) => ({ id: 'p1', grupo: 'compra', setor: 'Compras', titulo: 'Pedido PC-1', aberto: true, status: 'Em andamento', statusBruto: 'Em andamento', ...extra });
const desenvolvimento = (extra = {}) => ({ id: 'd1', tipo: 'engenharia_desenvolvimento', origem: 'pcp', setor: 'Engenharia', titulo: 'Suporte novo', aberto: true, semRecebimento: true, ...extra });

describe('quem segura a OP (seguraAOp)', () => {
  it('chicotes, serralheria e compras seguram', () => {
    expect(SETORES_QUE_SEGURAM).toEqual(['Serralheria', 'Chicotes', 'Compras']);
    expect(seguraAOp(chicote())).toBe(true);
    expect(seguraAOp(serralheria())).toBe(true);
    expect(seguraAOp(compra())).toBe(true);
  });
  it('o setor é comparado sem acento nem maiúscula', () => {
    expect(seguraAOp(chicote({ setor: 'CHICOTES' }))).toBe(true);
    expect(seguraAOp(chicote({ setor: ' chicotes' }))).toBe(false);   // espaço de sobra não vale: o cadastro de setor é fixo
  });
  it('Engenharia e Laboratório (apoio) não seguram, nem demanda de outro grupo', () => {
    expect(seguraAOp(chicote({ setor: 'Engenharia' }))).toBe(false);
    expect(seguraAOp(chicote({ setor: 'Laboratório' }))).toBe(false);
    expect(seguraAOp({ id: 'x', grupo: 'outra', setor: 'Chicotes' })).toBe(false);
  });
  it('a demanda ou a compra cancelada ou descartada não é pendência', () => {
    expect(seguraAOp(chicote({ status: 'Cancelada' }))).toBe(false);
    expect(seguraAOp(compra({ status: 'Descartada' }))).toBe(false);
    expect(seguraAOp(compra({ status: 'CANCELADO' }))).toBe(false);
  });
  it('o aviso "[COMPRA RECEBIDA]" do Compras é só acompanhamento e não segura', () => {
    expect(seguraAOp(chicote({ setor: 'Compras', titulo: '[COMPRA RECEBIDA] PC-1' }))).toBe(false);
    expect(seguraAOp(chicote({ setor: 'Compras', titulo: '  [compra recebida] PC-1' }))).toBe(false);
    expect(seguraAOp(chicote({ setor: 'Compras', titulo: 'Comprar parafuso' }))).toBe(true);
  });
  it('desenvolvimento só segura se o pedido é do PCP', () => {
    expect(seguraAOp(desenvolvimento())).toBe(true);
    expect(seguraAOp(desenvolvimento({ origem: 'engenharia' }))).toBe(false);
  });
});

describe('desenvolvimento do PCP e compra já recebida', () => {
  it('ehDesenvolvimentoDoPcp', () => {
    expect(ehDesenvolvimentoDoPcp(desenvolvimento())).toBe(true);
    expect(ehDesenvolvimentoDoPcp(desenvolvimento({ origem: 'x' }))).toBe(false);
    expect(ehDesenvolvimentoDoPcp(null)).toBe(false);
  });
  it('compraJaRecebida: OC "Recebido" (qualquer grafia) em compra', () => {
    expect(compraJaRecebida(compra({ statusBruto: 'Recebido' }))).toBe(true);
    expect(compraJaRecebida(compra({ statusBruto: 'Recebida' }))).toBe(true);
    expect(compraJaRecebida(compra({ statusBruto: 'recebido', status: 'qualquer' }))).toBe(true);
    expect(compraJaRecebida(compra({ statusBruto: 'Comprado' }))).toBe(false);
    expect(compraJaRecebida(compra({ statusBruto: undefined, status: 'Recebido' }))).toBe(true);   // sem statusBruto vale o status
  });
  it('fabricação recebida não vale: Serralheria e Chicotes continuam pedindo o "Recebi"', () => {
    expect(compraJaRecebida(chicote({ statusBruto: 'Recebido' }))).toBe(false);
    expect(compraJaRecebida(null)).toBe(false);
  });
});

describe('as três etapas de uma pendência (etapasDaPendencia)', () => {
  it('sem nada marcado e a demanda aberta: nenhuma etapa', () => {
    expect(etapasDaPendencia(chicote(), op())).toEqual({ setor: false, recebido: false, liberado: false, quemRecebeu: null, quemLiberou: null });
  });
  it('o setor concluiu (a demanda fechou)', () => {
    expect(etapasDaPendencia(chicote({ aberto: false }), op()).setor).toBe(true);
  });
  it('a marca de recebido e de liberado vem da coluna da OP, pela chave da pendência', () => {
    const e = etapasDaPendencia(chicote({ aberto: false }), op({ c1: { recebido: MARCA, liberado: { ...MARCA, por: 'Bia' } }, outra: { recebido: MARCA } }));
    expect(e).toEqual({ setor: true, recebido: true, liberado: true, quemRecebeu: MARCA, quemLiberou: { ...MARCA, por: 'Bia' } });
    expect(etapasDaPendencia(chicote(), op({ outra: { recebido: MARCA } })).recebido).toBe(false);
  });
  it('o desenvolvimento do PCP e a compra recebida já vêm com o recebimento cumprido', () => {
    expect(etapasDaPendencia(desenvolvimento({ aberto: false }), op()).recebido).toBe(true);
    expect(etapasDaPendencia(compra({ statusBruto: 'Recebido' }), op()).recebido).toBe(true);
  });
  it('a coluna da OP pode ser nula, vazia ou não ser objeto', () => {
    for (const col of [null, undefined, {}]) expect(etapasDaPendencia(chicote(), op(col)).recebido).toBe(false);
    expect(etapasDaPendencia(chicote(), null as unknown as Opl).recebido).toBe(false);
  });
  it('só fecha com as três', () => {
    expect(pendenciaFechada(chicote({ aberto: false }), op({ c1: { recebido: MARCA, liberado: MARCA } }))).toBe(true);
    expect(pendenciaFechada(chicote({ aberto: false }), op({ c1: { recebido: MARCA } }))).toBe(false);
    expect(pendenciaFechada(chicote({ aberto: true }), op({ c1: { recebido: MARCA, liberado: MARCA } }))).toBe(false);
  });
});

describe('o registro da pendência do índice (registroDaPendencia)', () => {
  it('o pedido de desenvolvimento do PCP já vem recebido, "não se aplica"', () => {
    expect(registroDaPendencia(desenvolvimento(), op()).recebido).toEqual({ por: 'não se aplica', em: null });
  });
  it('a compra recebida já vem recebida, "compra recebida"', () => {
    expect(registroDaPendencia(compra({ statusBruto: 'Recebido' }), op()).recebido).toEqual({ por: 'compra recebida', em: null });
  });
  it('a marca de uma pessoa não é trocada pelo "já vem recebida"', () => {
    expect(registroDaPendencia(compra({ statusBruto: 'Recebido' }), op({ p1: { recebido: MARCA } })).recebido).toEqual(MARCA);
  });
  it('não muda a coluna da OP (devolve cópia)', () => {
    const o = op({ c1: { recebido: MARCA } });
    const reg = registroDaPendencia(chicote(), o);
    reg.liberado = MARCA;
    expect((o.pendencias_kit as Record<string, Record<string, unknown>>).c1.liberado).toBeUndefined();
  });
});

describe('o que cada tela trava', () => {
  // uma pendência em cada ponto do caminho, todas de Chicotes (que segura o kit)
  const aberta = chicote({ id: 'a' });                                           // o setor ainda não concluiu
  const esperaAlmox = chicote({ id: 'b', aberto: false });                       // o setor concluiu; falta o Almoxarifado receber
  const esperaPcp = chicote({ id: 'c', aberto: false });                         // o Almoxarifado recebeu; falta o PCP liberar
  const fechada = chicote({ id: 'd', aberto: false });                           // as três
  const o = op({ c: { recebido: MARCA }, d: { recebido: MARCA, liberado: MARCA } });
  const todas = [aberta, esperaAlmox, esperaPcp, fechada];
  const ids = (l: { id?: unknown }[]) => l.map((p) => p.id);

  it('travaKit100: o que o setor ainda não fez e o que o Almoxarifado ainda não recebeu', () => {
    expect(ids(travaKit100(todas, o))).toEqual(['a', 'b']);
  });
  it('a Serralheria NÃO trava o Kit 100% (17/11/2026), mas segura a conclusão da Produção', () => {
    const s = serralheria({ id: 's' });
    expect(naoTravaOKit(s)).toBe(true);
    expect(naoTravaOKit(chicote())).toBe(false);
    expect(travaKit100([s], op())).toEqual([]);
    expect(ids(travaConclusaoProducao([s], op()))).toEqual(['s']);
  });
  it('travaRecebimento: só o que o setor concluiu e o Almoxarifado ainda não recebeu', () => {
    expect(ids(travaRecebimento(todas, o))).toEqual(['b']);
  });
  it('liberaveisPeloPcp: o setor concluiu, o Almoxarifado recebeu e falta só o PCP', () => {
    expect(ids(liberaveisPeloPcp(todas, o))).toEqual(['c']);
  });
  it('travaConclusaoProducao: tudo menos o que fechou as três etapas', () => {
    expect(ids(travaConclusaoProducao(todas, o))).toEqual(['a', 'b', 'c']);
  });
  it('a compra recebida pula o "Recebi" mas o PCP ainda precisa liberar', () => {
    const c = compra({ aberto: false, statusBruto: 'Recebido' });
    expect(travaKit100([c], op())).toEqual([]);
    expect(travaRecebimento([c], op())).toEqual([]);
    expect(liberaveisPeloPcp([c], op())).toEqual([c]);
    expect(travaConclusaoProducao([c], op())).toEqual([c]);
  });
  it('lista nula ou vazia não trava nada', () => {
    for (const f of [travaKit100, travaRecebimento, liberaveisPeloPcp, travaConclusaoProducao]) { expect(f(null, op())).toEqual([]); expect(f(undefined, op())).toEqual([]); expect(f([], op())).toEqual([]); }
  });
});

describe('pendenciasDaOp e progressoPendencias', () => {
  it('pendenciasDaOp: só o que segura a OP e ainda não fechou', () => {
    const vinculos = [chicote({ id: 'a' }), chicote({ id: 'b', aberto: false }), chicote({ id: 'x', setor: 'Engenharia' }), chicote({ id: 'f', aberto: false })];
    const o = op({ f: { recebido: MARCA, liberado: MARCA } });
    expect(pendenciasDaOp(vinculos, o).map((p) => p.id)).toEqual(['a', 'b']);
    expect(pendenciasDaOp(null, o)).toEqual([]);
  });
  it('sem nada segurando: 100%', () => {
    expect(progressoPendencias([], op())).toEqual({ total: 0, feitas: 0, pct: 100, pendentes: [] });
    expect(progressoPendencias([chicote({ setor: 'Engenharia' })], op())).toEqual({ total: 0, feitas: 0, pct: 100, pendentes: [] });
  });
  it('cada pendência vale 3 etapas (2 no desenvolvimento do PCP, que não tem recebimento)', () => {
    // chicote: setor concluiu + recebido = 2 de 3; desenvolvimento: setor concluiu + liberado = 2 de 2
    const vinculos = [chicote({ id: 'a', aberto: false }), desenvolvimento({ id: 'd', aberto: false })];
    const p = progressoPendencias(vinculos, op({ a: { recebido: MARCA }, d: { liberado: MARCA } }));
    expect(p).toMatchObject({ total: 5, feitas: 4, pct: 80 });
    expect(p.pendentes.map((x) => x.id)).toEqual(['a']);
  });
  it('o recebimento do desenvolvimento do PCP não soma ponto (a etapa não se aplica)', () => {
    expect(progressoPendencias([desenvolvimento({ id: 'd', aberto: false })], op())).toMatchObject({ total: 2, feitas: 1, pct: 50 });
  });
});

describe('as frases', () => {
  it('motivoBloqueio lista as pendências ou devolve vazio', () => {
    expect(motivoBloqueio([], 'Fechar o kit')).toBe('');
    expect(motivoBloqueio(null, 'Fechar o kit')).toBe('');
    expect(motivoBloqueio([chicote(), compra()], 'Fechar o kit')).toBe('Fechar o kit com 2 pendência(s) de fabricação/compra em aberto:\n\n• Chicotes: Chicote da sirene\n• Compras: Pedido PC-1');
    expect(motivoBloqueio([{ titulo: 'Sem setor' }], 'Concluir')).toContain('• Setor: Sem setor');
  });
  it('textoFaltando', () => {
    expect(textoFaltando([chicote(), compra()])).toBe('• Chicotes: Chicote da sirene\n• Compras: Pedido PC-1');
    expect(textoFaltando(null)).toBe('');
  });
  it('frasePendenciasNaoLidas diz o que não foi lido e que isso não é "nenhuma pendência"', () => {
    const f = frasePendenciasNaoLidas(['compras', 'demandas gerais']);
    expect(f).toContain('(não li: compras, demandas gerais)');
    expect(f).toContain('não dá para dizer que não há nenhuma');
    expect(frasePendenciasNaoLidas(null)).toContain('(não li: )');
  });
  it('a linha do histórico diz quem marcou e qual pendência', () => {
    expect(linhaDoHistorico('recebido', 'Chicote da sirene', 'Chicotes')).toEqual({ setor: 'Almoxarifado', evento: 'Almoxarifado confirmou o recebimento de "Chicote da sirene" (Chicotes).' });
    expect(linhaDoHistorico('liberado', 'Pedido PC-1', null)).toEqual({ setor: 'PCP', evento: 'PCP liberou a pendência "Pedido PC-1" (—) para a produção.' });
  });
});
