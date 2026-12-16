// Controle dos veículos (16/12/2026): quem é remessa, quem já teve retorno, o que é urgente e quais OPs estão sem nota. Tudo com dados inventados, conta feita à mão.
import { describe, it, expect } from 'vitest';
import {
  lerLeituraDosVeiculos, chassisNoXml, chassiValido, entradaEhRemessa, naturezaDaRemessa, montarLinhas, opsSemRemessa, resumoDosVeiculos, porConcessionaria,
  passaNoMostrar, ordenarLinhas, combinaComABusca, textoDaLinha, diasDesde, erroDoRetornoDigitado, erroDoMotivoDoVeiculo,
  type EntradaDeVeiculo, type EmitidaDeVeiculo, type RegistroDeVeiculo, type OpDoVeiculo, type LeituraDosVeiculos,
} from '../../FiscalVeiculos';

const A = '9BWZZZ377VT000001', B = '9BWZZZ377VT000002', C = '9BWZZZ377VT000003';
const K1 = '1'.repeat(44), K2 = '2'.repeat(44), R1 = '3'.repeat(44), R2 = '4'.repeat(44);

const entrada = (x: Partial<EntradaDeVeiculo> = {}): EntradaDeVeiculo => ({
  chave: K1, chassi: A, numero: '10', serie: '1', dia: '2026-11-10', emitente: 'Concessionária Um', emitente_cnpj: '11111111000111', empresa: 'ACN',
  autorizada: true, tipo_classificado: '', cfops: ['5901'], cancelada: false, ...x,
});
const emitida = (x: Partial<EmitidaDeVeiculo> = {}): EmitidaDeVeiculo => ({
  chave: R1, numero: '900', serie: '4', dia: '2026-12-01', empresa: 'ACN', destinatario: 'Concessionária Um', autorizada: true, chassis: [A], refs: [K1], cfops: ['5902'], cancelada: false, ...x,
});
const registro = (x: Partial<RegistroDeVeiculo>): RegistroDeVeiculo => ({
  id: 'g1', tipo: 'retorno', chassi: A, remessa_chave: '', op_id: '', empresa: 'ACN', numero: '', serie: '', emitente: '', emitente_cnpj: '', dia: '', natureza: '', arquivo: '', motivo: '', por: '', por_id: '', em: '', ...x,
});
const op = (x: Partial<OpDoVeiculo> = {}): OpDoVeiculo => ({
  id: 'o1', opl: 'A1000.2611', chassi: A, status: 'Em Producao', fluxo: 'adaptacao_matriz', cliente: 'Prefeitura Azul', numero_nf: '', nf_em: '', empresa: 'ACN', chegou_em: '', criada_em: '2026-11-01', ...x,
});
const dados = (x: Partial<LeituraDosVeiculos> = {}): LeituraDosVeiculos => ({ entradas: [], emitidas: [], registros: [], ops: [], ...x });

describe('chassi e remessa', () => {
  it('lê o chassi da etiqueta e do texto, sem repetir e sem aceitar 16 ou 18', () => {
    expect(chassisNoXml(`<chassi>${A.toLowerCase()}</chassi><x>CHASSI: ${A}</x><y>Chassi - ${B} RENAVAM</y>`)).toEqual([A, B]);
    expect(chassisNoXml(`CHASSI ${A}9`)).toEqual([]);
    expect(chassisNoXml('CHASSI 9BWZZZ377VT0000')).toEqual([]);
    expect(chassiValido(A)).toBe(true);
    expect(chassiValido('9BWZZZ377VT00000I')).toBe(false);
  });
  it('o que a pessoa classificou manda; sem classificação vale o CFOP; carro comprado não é remessa', () => {
    expect(entradaEhRemessa(entrada())).toBe(true);
    expect(entradaEhRemessa(entrada({ cfops: ['6912'] }))).toBe(true);
    expect(entradaEhRemessa(entrada({ cfops: ['5102'] }))).toBe(false);
    expect(entradaEhRemessa(entrada({ tipo_classificado: 'revenda' }))).toBe(false);
    expect(entradaEhRemessa(entrada({ cfops: ['5949'], tipo_classificado: 'remessa_cliente' }))).toBe(true);
    expect(entradaEhRemessa(entrada({ autorizada: false }))).toBe(false);
    expect([naturezaDaRemessa(['5912']), naturezaDaRemessa(['5901']), naturezaDaRemessa(['5915'])]).toEqual(['demonstracao', 'industrializacao', 'outra']);
  });
});

describe('retorno', () => {
  it('a nota de retorno que cita a remessa dá a baixa; a de venda não', () => {
    const [l] = montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida()], ops: [op()] }));
    expect([l.situacao, l.retorno?.numero, l.retorno?.manual, l.op?.opl]).toEqual(['retornado', '900', false, 'A1000.2611']);
    const [v] = montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida({ cfops: ['5102'] })] }));
    expect([v.situacao, v.retorno]).toEqual(['em_posse', null]);
  });
  it('nota cancelada ou não autorizada não baixa', () => {
    expect(montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida({ cancelada: true })] }))[0].situacao).toBe('em_posse');
    expect(montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida({ autorizada: false })] }))[0].situacao).toBe('em_posse');
  });
  it('remessa com dois carros: o retorno de um não baixa o outro', () => {
    const linhas = montarLinhas(dados({ entradas: [entrada(), entrada({ chassi: B })], emitidas: [emitida()] }));
    expect(linhas.map(l => [l.chassi, l.situacao])).toEqual([[A, 'retornado'], [B, 'em_posse']]);
    expect(montarLinhas(dados({ entradas: [entrada(), entrada({ chassi: B })], emitidas: [emitida({ chassis: [] })] })).filter(l => l.retorno)).toHaveLength(0);
    expect(montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida({ chassis: [] })] }))[0].situacao).toBe('retornado');
  });
  it('sem citar a chave vale o chassi, da mesma empresa e depois da remessa', () => {
    const so = (x: Partial<EmitidaDeVeiculo>) => montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida({ refs: [], ...x })] }))[0].situacao;
    expect(so({})).toBe('retornado');
    expect(so({ dia: '2026-11-01' })).toBe('em_posse');
    expect(so({ empresa: 'DETECH' })).toBe('em_posse');
    expect(so({ refs: [K2] })).toBe('em_posse');   // cita outra remessa: não é deste carro nesta nota
  });
  it('o carro que volta: cada remessa fica com a OP mais perto do dia dela', () => {
    const linhas = montarLinhas(dados({
      entradas: [entrada({ dia: '2026-03-10' }), entrada({ chave: K2, numero: '20', dia: '2026-11-20' })],
      ops: [op({ id: 'velha', opl: 'A1.2603', status: 'Faturado', criada_em: '2026-03-08' }), op({ id: 'nova', opl: 'A2.2611', criada_em: '2026-11-19' })],
    }));
    expect(linhas.map(l => [l.op?.id, l.situacao])).toEqual([['velha', 'falta_faturada'], ['nova', 'em_posse']]);
  });
  it('o mesmo carro que volta: cada retorno baixa uma remessa, a da chave citada primeiro', () => {
    const duas = [entrada(), entrada({ chave: K2, numero: '20', dia: '2026-11-20' })];
    const linhas = montarLinhas(dados({ entradas: duas, emitidas: [emitida({ refs: [K2] })] }));
    expect(linhas.map(l => [l.numero, l.situacao])).toEqual([['10', 'em_posse'], ['20', 'retornado']]);
    const semChave = montarLinhas(dados({ entradas: duas, emitidas: [emitida({ refs: [] }), emitida({ chave: R2, numero: '901', refs: [] })] }));
    expect(semChave.map(l => l.retorno?.numero)).toEqual(['900', '901']);
  });
  it('o retorno digitado baixa; o XML, quando existe, vale mais', () => {
    const digitado = registro({ numero: '777', dia: '2026-12-02', remessa_chave: K1, por: 'Fulana' });
    const [l] = montarLinhas(dados({ entradas: [entrada()], registros: [digitado] }));
    expect([l.retorno?.numero, l.retorno?.manual, l.retorno?.por]).toEqual(['777', true, 'Fulana']);
    expect(montarLinhas(dados({ entradas: [entrada()], emitidas: [emitida()], registros: [digitado] }))[0].retorno?.numero).toBe('900');
  });
});

describe('a remessa anexada na OP', () => {
  const anexo = registro({ id: 'a1', tipo: 'remessa', remessa_chave: K1, numero: '10', emitente: 'Concessionária Um', op_id: 'o2', arquivo: 'privado:x', por: 'Comercial' });
  it('junta com a nota que chegou depois: uma linha só, com o arquivo e a OP do anexo', () => {
    const linhas = montarLinhas(dados({ entradas: [entrada()], registros: [anexo], ops: [op(), op({ id: 'o2', opl: 'A2000.2611', chassi: '' })] }));
    expect(linhas).toHaveLength(1);
    expect([linhas[0].origem, linhas[0].arquivo, linhas[0].op?.opl]).toEqual(['entrada', 'privado:x', 'A2000.2611']);
  });
  it('sem a nota guardada, o anexo é a linha', () => {
    const [l] = montarLinhas(dados({ registros: [anexo], ops: [op({ id: 'o2', chassi: '' })] }));
    expect([l.origem, l.numero, l.situacao, l.op?.id]).toEqual(['anexo', '10', 'em_posse', 'o2']);
  });
  it('sem chave, junta pelo número e pelo CNPJ', () => {
    const semChave = registro({ id: 'a2', tipo: 'remessa', numero: '0010', emitente_cnpj: '11111111000111' });
    expect(montarLinhas(dados({ entradas: [entrada()], registros: [semChave] }))).toHaveLength(1);
  });
  it('a ligação feita à mão vale mais que o chassi', () => {
    const vinc = registro({ id: 'v1', tipo: 'vinculo_op', op_id: 'o2', remessa_chave: K1 });
    const [l] = montarLinhas(dados({ entradas: [entrada()], registros: [vinc], ops: [op(), op({ id: 'o2', opl: 'A2000.2611', chassi: '' })] }));
    expect([l.op?.opl, l.vinculoId, l.outrasOps]).toEqual(['A2000.2611', 'v1', 1]);
  });
});

describe('o que é urgente, os números e os filtros', () => {
  const linhas = ordenarLinhas(montarLinhas(dados({
    entradas: [
      entrada(),
      entrada({ chave: K2, chassi: B, numero: '20', dia: '2026-11-05', emitente: 'Outra Ltda', emitente_cnpj: '22222222000122' }),
      entrada({ chave: R2, chassi: C, numero: '30', dia: '2026-11-01', cancelada: true }),
    ],
    ops: [op({ status: 'Faturado', numero_nf: '555' })],
  })));
  it('OP faturada sem retorno vem primeiro e em vermelho', () => {
    expect(linhas.map(l => l.situacao)).toEqual(['falta_faturada', 'em_posse', 'remessa_cancelada']);
  });
  it('a remessa cancelada não conta', () => {
    expect(resumoDosVeiculos(linhas)).toEqual({ recebidos: 2, comRetorno: 0, faltam: 2, urgentes: 1, semOp: 1 });
    expect(porConcessionaria(linhas).map(g => [g.nome, g.recebidos, g.faltam, g.urgentes])).toEqual([['Concessionária Um', 1, 1, 1], ['Outra Ltda', 1, 1, 0]]);
  });
  it('filtros e busca', () => {
    expect(linhas.filter(l => passaNoMostrar(l, 'faltam'))).toHaveLength(2);
    expect(linhas.filter(l => passaNoMostrar(l, 'urgentes'))).toHaveLength(1);
    expect(linhas.filter(l => passaNoMostrar(l, 'sem_op')).map(l => l.chassi)).toEqual([B]);
    expect(linhas.filter(l => combinaComABusca('concessionaria 555', ...textoDaLinha(l)))).toHaveLength(1);
    expect(diasDesde('2026-11-10', '2026-12-16')).toBe(36);
    expect(diasDesde('', '2026-12-16')).toBeNull();
  });
});

describe('OPs com o carro aqui e sem nota', () => {
  const ops = [
    op({ id: 'com', chassi: A }),
    op({ id: 'sem', opl: 'A1001.2611', chassi: B }),
    op({ id: 'envio', chassi: C, fluxo: 'envio_material' }),
    op({ id: 'faturada', chassi: C, status: 'Faturado' }),
    op({ id: 'cancelada', chassi: C, status: 'Cancelado' }),
    op({ id: 'ruim', opl: 'A1002.2611', chassi: '123', fluxo: '' }),
    op({ id: 'semchassi', chassi: '' }),
  ];
  const d = dados({ entradas: [entrada()], ops, registros: [registro({ id: 's1', tipo: 'sem_remessa', chassi: '', op_id: 'sem', motivo: 'não enviou', por: 'Fulana' })] });
  it('só as vivas, de adaptação na matriz, sem nota; o chassi incompleto é apontado', () => {
    const r = opsSemRemessa(d, montarLinhas(d));
    expect(r.map(x => [x.op.id, x.chassiRuim, x.semNotaId])).toEqual([['sem', false, 's1'], ['ruim', true, '']]);
  });
});

describe('a resposta do banco e o que se digita', () => {
  it('resposta fora do formato é erro, nunca lista vazia', () => {
    expect(lerLeituraDosVeiculos(null).erro).toMatch(/não respondeu/);
    expect(lerLeituraDosVeiculos({ entradas: [] }).erro).toMatch(/não respondeu/);
    const ok = lerLeituraDosVeiculos({ entradas: [{ chassi: A.toLowerCase(), numero: 10, cfops: ['5901'] }], emitidas: [], registros: [], ops: [] });
    expect([ok.erro, ok.dados?.entradas[0].chassi, ok.dados?.entradas[0].numero, ok.dados?.entradas[0].cancelada]).toEqual(['', A, '10', false]);
  });
  it('retorno digitado e motivo', () => {
    const ok = { numero: '900', dia: '2026-12-01', empresa: 'ACN' };
    expect(erroDoRetornoDigitado(ok, '2026-12-16')).toBe('');
    expect(erroDoRetornoDigitado({ ...ok, numero: 'abc' }, '2026-12-16')).toMatch(/número/);
    expect(erroDoRetornoDigitado({ ...ok, empresa: '' }, '2026-12-16')).toMatch(/empresa/);
    expect(erroDoRetornoDigitado({ ...ok, dia: '2026-12-17' }, '2026-12-16')).toMatch(/futuro/);
    expect(erroDoMotivoDoVeiculo(' ab ')).toMatch(/5 letras/);
    expect(erroDoMotivoDoVeiculo('não enviou')).toBe('');
  });
});
