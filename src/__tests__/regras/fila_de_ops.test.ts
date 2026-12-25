// A fila de "OPs em aberto" (Onda 5 do PLANO_COMERCIAL.md; D29 a D32). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { pedeAcao, passaNaFila, contarFila, urgencia, ordenarPorUrgencia, quemMostrar, resumoDoLote, textoDoReenvioEmLote, textoDaEsperaDoComercial, FILA, type OpDaFila } from '../../FilaDeOps';
import type { UsuarioLogado } from '../../UsuarioLogado';

const HOJE = '2026-12-25';
const vendedor = { id: 'u1', nome: 'Vendedor Inventado', email: 'v@zz.invalid', perfil: 'Comercial' } as UsuarioLogado;
const gerente = { id: 'g1', nome: 'Gerente Inventado', email: 'g@zz.invalid', perfil: 'Gerente Comercial' } as UsuarioLogado;
const op = (id: string, status_geral: string, extra: Partial<OpDaFila> = {}): OpDaFila => ({ id, opl: id, status_geral, ...extra });

describe('o que cada OP pede do Comercial', () => {
  it('devolvida, com a prometida vencida e a devolução na frente', () => {
    expect(pedeAcao(op('a', 'Devolvida Comercial'), HOJE)).toEqual(['devolvidas']);
    expect(pedeAcao(op('b', 'Devolvida Comercial', { data_prometida: '2026-12-20' }), HOJE)).toEqual(['devolvidas', 'prometida']);
    expect(urgencia(op('b', 'Devolvida Comercial', { data_prometida: '2026-12-20' }), HOJE)).toBe(0);
  });
  it('pausada só conta como pausada (e a prometida, se já venceu)', () => {
    const p = { pausa_comercial_em: '2026-12-20T10:00:00Z' };
    expect(pedeAcao(op('a', 'Devolvida Comercial', p), HOJE)).toEqual(['pausadas']);
    expect(pedeAcao(op('b', 'Aguardando Liberacao Comercial', p), HOJE)).toEqual(['pausadas']);
    expect(pedeAcao(op('c', 'Em Producao', { ...p, data_prometida: '2026-12-24' }), HOJE)).toEqual(['prometida', 'pausadas']);
    expect(urgencia(op('c', 'Em Producao', { ...p, data_prometida: '2026-12-24' }), HOJE)).toBe(1);
  });
  it('faturada ou cancelada não pede nada, mesmo com prazo passado', () => {
    expect(pedeAcao(op('a', 'Faturado', { data_prometida: '2026-12-01' }), HOJE)).toEqual([]);
    expect(pedeAcao(op('b', 'Cancelado', { pausa_comercial_em: '2026-12-01' }), HOJE)).toEqual([]);
  });
  it('"passou da prometida" é só a data prometida (D30): a previsão vencida e o risco não contam', () => {
    expect(pedeAcao(op('a', 'Em Producao', { data_prevista_entrega: '2026-11-01' }), HOJE)).toEqual([]);
    expect(pedeAcao(op('b', 'Em Producao', { data_prometida: '2026-12-30', data_prevista_entrega: '2027-01-10' }), HOJE)).toEqual([]);
    expect(pedeAcao(op('c', 'Em Producao', { data_prometida: HOJE }), HOJE)).toEqual([]);   // vence hoje: ainda não passou
    expect(pedeAcao(op('d', 'Em Producao', { data_prometida: '2026-12-24' }), HOJE)).toEqual(['prometida']);
    expect(pedeAcao(op('e', 'Em Espera PCP', { prometida_dias: 10, data_chegada_veiculo: '2026-12-01' }), HOJE)).toEqual([]);   // em dias, sem a chegada registrada
    expect(pedeAcao(op('f', 'Faturado e Disponivel para Entrega', { data_prometida: '2026-12-24', data_emissao_nf: '2026-12-23' }), HOJE)).toEqual(['prometida']);
  });
  it('o Almoxarifado esperando o Comercial só conta na separação', () => {
    expect(pedeAcao(op('a', 'Aguardando Almox', { almox_motivo_espera: 'comercial' }), HOJE)).toEqual(['almox']);
    expect(pedeAcao(op('b', 'Aguardando Embalagem', { almox_motivo_espera: 'comercial' }), HOJE)).toEqual(['almox']);
    expect(pedeAcao(op('c', 'Aguardando Almox', { almox_motivo_espera: 'material' }), HOJE)).toEqual([]);
    expect(pedeAcao(op('d', 'Em Producao', { almox_motivo_espera: 'comercial' }), HOJE)).toEqual([]);
  });
  it('liberar ao Fiscal nas duas etapas de liberação', () => {
    expect(pedeAcao(op('a', 'Aguardando Liberacao Comercial'), HOJE)).toEqual(['liberar']);
    expect(pedeAcao(op('b', 'Aprovado CQ - Aguardando Liberacao Comercial'), HOJE)).toEqual(['liberar']);
  });
  it('confirmar entrega só com a nota de mais de 7 dias (D29)', () => {
    const e = (nota: string | null) => op('a', 'Faturado e Disponivel para Entrega', { data_emissao_nf: nota });
    expect(pedeAcao(e('2026-12-18T15:00:00Z'), HOJE)).toEqual([]);            // 7 dias: ainda não
    expect(pedeAcao(e('2026-12-17T15:00:00Z'), HOJE)).toEqual(['entrega']);   // 8 dias
    expect(pedeAcao(e(null), HOJE)).toEqual(['entrega']);                     // sem o dia da nota não se sabe há quanto espera
  });
});

describe('os chips', () => {
  const ops = [
    op('1', 'Devolvida Comercial'),
    op('2', 'Devolvida Comercial', { data_prometida: '2026-12-01' }),
    op('3', 'Aguardando Liberacao Comercial'),
    op('4', 'Em Producao'),
    op('5', 'Faturado e Disponivel para Entrega', { data_emissao_nf: '2026-12-01' }),
    op('6', 'Aguardando Almox', { pausa_comercial_em: '2026-12-02' }),
    op('7', 'Aguardando Almox', { almox_motivo_espera: 'comercial' }),
  ];
  it('o número de cada chip é o número de linhas que ele mostra', () => {
    const n = contarFila(ops, HOJE);
    expect(n).toEqual({ devolvidas: 2, prometida: 1, almox: 1, liberar: 1, entrega: 1, pausadas: 1 });
    for (const f of FILA) expect(ops.filter(o => passaNaFila(o, f.id, HOJE)).length).toBe(n[f.id]);
    expect(ops.filter(o => passaNaFila(o, '', HOJE)).length).toBe(7);
    expect(ops.filter(o => passaNaFila(o, 'inventado', HOJE)).length).toBe(7);
  });
});

describe('ordem por urgência', () => {
  it('devolvida, prometida, almoxarifado, liberar, entrega, pausada; no empate, a parada há mais tempo; o resto na ordem que veio', () => {
    const lista = [
      op('normal-novo', 'Em Producao'),
      op('pausada', 'Em Producao', { pausa_comercial_em: '2026-12-01' }),
      op('entrega', 'Faturado e Disponivel para Entrega', { data_emissao_nf: '2026-12-01' }),
      op('lib-nova', 'Aguardando Liberacao Comercial'),
      op('lib-velha', 'Aguardando Liberacao Comercial'),
      op('lib-sem-data', 'Aguardando Liberacao Comercial'),
      op('almox', 'Aguardando Almox', { almox_motivo_espera: 'comercial' }),
      op('devolvida', 'Devolvida Comercial'),
      op('venceu', 'Em Producao', { data_prometida: '2026-12-01' }),
      op('normal-velho', 'Em Espera PCP'),
    ];
    const desde: Record<string, string> = { 'lib-nova': '2026-12-20T10:00:00Z', 'lib-velha': '2026-12-02T10:00:00Z', 'normal-velho': '2026-01-01T10:00:00Z' };
    expect(ordenarPorUrgencia(lista, HOJE, o => desde[o.id]).map(o => o.id)).toEqual(
      ['devolvida', 'venceu', 'almox', 'lib-velha', 'lib-nova', 'lib-sem-data', 'entrega', 'pausada', 'normal-novo', 'normal-velho']);
  });
});

describe('quem a lista mostra ao abrir (D31)', () => {
  const minha = op('a', 'Em Producao', { responsavel_comercial: 'Vendedor Inventado' });
  const de_outro = op('b', 'Em Producao', { responsavel_comercial: 'Outra Pessoa' });
  it('gerente abre em todas; vendedor com OP sua abre nas dele; sem nenhuma, em todas', () => {
    expect(quemMostrar('auto', gerente, [minha])).toBe('todas');
    expect(quemMostrar('auto', vendedor, [minha, de_outro])).toBe('minhas');
    expect(quemMostrar('auto', vendedor, [de_outro])).toBe('todas');
    expect(quemMostrar('', vendedor, [])).toBe('todas');
  });
  it('a escolha da pessoa vale sobre o padrão', () => {
    expect(quemMostrar('todas', vendedor, [minha])).toBe('todas');
    expect(quemMostrar('minhas', gerente, [de_outro])).toBe('minhas');
  });
});

describe('a linha do lote', () => {
  it('conta o que cada unidade pede e pega o menor prazo entre as que ainda não foram entregues (prometida; sem ela, a previsão)', () => {
    const irmaos = [
      op('L/01', 'Devolvida Comercial', { data_prevista_entrega: '2027-01-20' }),
      op('L/02', 'Devolvida Comercial', { data_prometida: '2027-01-05', data_prevista_entrega: '2027-02-01' }),
      op('L/03', 'Faturado', { data_prometida: '2026-12-01' }),
    ];
    const r = resumoDoLote(irmaos, HOJE);
    expect(r.contagem.devolvidas).toBe(2);
    expect(r.contagem.prometida).toBe(0);
    expect(r.menorPrazo).toBe('2027-01-05');
    expect(resumoDoLote([op('x', 'Em Producao')], HOJE).menorPrazo).toBe(null);
  });
});

describe('os textos dos avisos', () => {
  it('um aviso do reenvio em lote, com o motivo junto quando é o mesmo', () => {
    expect(textoDoReenvioEmLote([])).toBe('');
    expect(textoDoReenvioEmLote([{ opl: 'A1', motivo: 'falta chassi' }])).toBe('OP A1 reenviada ao PCP pelo Comercial, corrigida. O que o PCP tinha apontado: falta chassi');
    expect(textoDoReenvioEmLote([{ opl: 'A1', motivo: 'x' }, { opl: 'A2', motivo: 'x' }])).toBe('2 OPs reenviadas ao PCP pelo Comercial, corrigidas: A1, A2. O que o PCP tinha apontado: x');
    expect(textoDoReenvioEmLote([{ opl: 'A1', motivo: 'x' }, { opl: 'A2', motivo: 'y' }])).toContain('A1: x; A2: y');
  });
  it('a espera do kit diz o setor e o detalhe', () => {
    expect(textoDaEsperaDoComercial(['A1'], '  confirmar a cor ', 'Almoxarifado')).toBe('OP A1 parada no Almoxarifado esperando o Comercial ou o cliente: confirmar a cor. Veja na lista "OPs em aberto".');
    expect(textoDaEsperaDoComercial(['A1', 'A2'], '', 'Telecom')).toBe('2 OPs paradas (A1, A2) no Telecom esperando o Comercial ou o cliente. Veja na lista "OPs em aberto".');
  });
});
