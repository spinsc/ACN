import { describe, expect, it } from 'vitest';
import {
  avisoDeEstoqueNegativo, avisoDeItemSemSaldo, camposDeSerialDoKit, ehKitDividido, faltaDoSerialDoRadio, fechaEmPartes, fechamentoDoKit, gradeDeSeriaisDoLote,
  itensProntos, juncaoDasPartes, loteSoDeMistaDoMaterial, obsDoKitEmLote, quantasRecebemOKit, separacaoComOsSeriaisDoLote, seriaisForaDaSeparacao, setorConfereMaterial,
  temItemSeparado, unidadesDaAcaoEmLote, unidadesSemKit,
} from '../../PlanoDoKit';
import type { Opl } from '../../OpTipo';

// O que o kit barra, grava e diz (plano do Almoxarifado, 6.7). Dados inventados; as contas estão feitas à mão.
const op: Opl = { id: 'op-1', opl: 'A9901.2612', status_geral: 'Aguardando Almox', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', veiculo_id: 'v1', data_chegada_pcp: '2026-12-01' };
// venda composta em adaptação: uma linha do Almoxarifado e uma do Telecom
const mista: Opl = { ...op, id: 'op-2', opl: 'A9902.2612', itens_vendidos: [{ nome: 'BARRA', quantidade: 1, setor: 'Almoxarifado' }, { nome: 'RADIO', quantidade: 1, setor: 'Telecom' }] };

describe('a OP mista (adaptação + rádio)', () => {
  it('é dividida; só quem cuida do material confere a lista', () => {
    expect(ehKitDividido(mista)).toBe(true);
    expect(ehKitDividido(op)).toBe(false);
    expect(setorConfereMaterial(mista, true)).toBe(true);
    expect(setorConfereMaterial(mista, false)).toBe(false);
    expect(setorConfereMaterial(op, false)).toBe(true);
  });
  it('fecha em partes enquanto está na fila; fora dela fecha direto', () => {
    expect(fechaEmPartes(mista)).toBe(true);
    expect(fechaEmPartes({ ...mista, status_geral: 'Em Producao' })).toBe(false);
    expect(fechaEmPartes(op)).toBe(false);
  });
  it('só junta quando o outro setor já concluiu, com os seriais na ordem dos setores', () => {
    expect(juncaoDasPartes({ kit: { Telecom: { seriais: 'R: 1' } } }, 'Telecom')).toEqual({ outro: 'Almoxarifado', outroConcluiu: false, seriaisJuntos: 'R: 1' });
    const partes = { kit: { Telecom: { concluida_em: '2026-12-10', seriais: 'R: 1' }, Almoxarifado: { concluida_em: '2026-12-11', seriais: 'B: 2' } } };
    expect(juncaoDasPartes(partes, 'Almoxarifado')).toEqual({ outro: 'Telecom', outroConcluiu: true, seriaisJuntos: 'B: 2\nR: 1' });
    expect(juncaoDasPartes(null, 'Almoxarifado')).toEqual({ outro: 'Telecom', outroConcluiu: false, seriaisJuntos: '' });
  });
});

describe('o que barra e o que se diz', () => {
  it('só o Telecom exige pelo menos um serial', () => {
    expect(faltaDoSerialDoRadio(false, '', 3)).toBe('');
    expect(faltaDoSerialDoRadio(true, 'R: 1', 3)).toBe('');
    expect(faltaDoSerialDoRadio(true, '', 3)).toContain('pelo menos um item do kit');
    expect(faltaDoSerialDoRadio(true, '', 0)).toBe('Informe os números de série dos equipamentos deste kit.');
  });
  it('sem saldo: quem gere o estoque conta na linha; os outros, no painel', () => {
    expect(avisoDeItemSemSaldo(1, '• CABO', true)).toContain('use "Contar agora" na linha do item. Se não estiver');
    expect(avisoDeItemSemSaldo(1, '• CABO', false)).toContain('faça uma contagem no painel de estoque. Se não estiver');
  });
  it('estoque negativo: um item por linha, com o saldo', () => {
    expect(avisoDeEstoqueNegativo('Kit confirmado', [{ nome: 'CABO', saldo: -2 }, { nome: 'FITA', saldo: -1 }]))
      .toBe('Kit confirmado, mas o estoque ficou negativo em:\n• CABO (saldo -2)\n• FITA (saldo -1)\n\nVale conferir a prateleira e fazer uma contagem.');
  });
});

describe('o que a OP grava quando o kit fecha', () => {
  const base = { setor: 'Almoxarifado', temConferencia: true, telecom: false };
  it('grava os seriais digitados', () => {
    expect(camposDeSerialDoKit({ ...base, op, textoSeriais: 'B: 2' })).toEqual({ seriais_equipamentos: 'B: 2' });
  });
  it('apagou tudo: o serial velho sai; sem lista, no Telecom ou na OP mista, não mexe', () => {
    const comSerial = { ...op, seriais_equipamentos: 'B: 1' };
    expect(camposDeSerialDoKit({ ...base, op: comSerial, textoSeriais: '' })).toEqual({ seriais_equipamentos: null });
    expect(camposDeSerialDoKit({ ...base, op: comSerial, textoSeriais: '', temConferencia: false })).toEqual({});
    expect(camposDeSerialDoKit({ ...base, op: comSerial, textoSeriais: '', telecom: true })).toEqual({});
    expect(camposDeSerialDoKit({ ...base, op: { ...mista, seriais_equipamentos: 'R: 1' }, textoSeriais: '' })).toEqual({});
  });
  it('OP mista: junta com o que o outro setor gravou', () => {
    const o = { ...mista, partes_adaptacao: { kit: { Telecom: { seriais: 'R: 1' } } } };
    expect(camposDeSerialDoKit({ ...base, op: o, textoSeriais: 'B: 2' })).toEqual({ seriais_equipamentos: 'B: 2\nR: 1' });
  });
  it('kit completo vai ao PCP; pendência sanada entra na observação', () => {
    expect(fechamentoDoKit({ op, diferencas: '', recado: 'baixou 3' })).toEqual({ statusAlmox: 'Kit OK', etapa: 'Kit OK - Aguardando PCP', obs: 'baixou 3' });
    expect(fechamentoDoKit({ op: { ...op, _pendenciaSanada: true }, diferencas: '', recado: '' }).obs).toBe('Pendencia sanada');
  });
  it('diferente da BOM: libera com pendência e a OP continua no Almoxarifado', () => {
    expect(fechamentoDoKit({ op, diferencas: 'CABO: BOM 2, separado 1', recado: 'baixou 1' }))
      .toEqual({ statusAlmox: 'Liberado com Pendencia', etapa: 'Aguardando Almox', obs: 'Diferença com a BOM — CABO: BOM 2, separado 1 · baixou 1' });
  });
  it('OP que já saiu da fila fecha sem mudar de etapa, com ou sem diferença', () => {
    const fora = { ...op, status_geral: 'Em Producao' };
    expect(fechamentoDoKit({ op: fora, diferencas: '', recado: '' }).etapa).toBe('Em Producao');
    expect(fechamentoDoKit({ op: fora, diferencas: 'X', recado: '' }).etapa).toBe('Em Producao');
  });
});

describe('separação salva pela metade', () => {
  it('precisa de algo separado e conta só o que já está completo', () => {
    const linhas = [{ planejado: 2, separado: 2 }, { planejado: 3, separado: 1 }, { planejado: 1, separado: 0 }];
    expect(temItemSeparado(linhas)).toBe(true);
    expect(temItemSeparado([{ planejado: 1, separado: 0 }])).toBe(false);
    expect(itensProntos(linhas)).toBe(1);
  });
});

describe('kit em lote', () => {
  const unidade = (n: number, extra: Partial<Opl> = {}): Opl => ({ ...op, id: `u${n}`, opl: `A9903.2612/0${n}`, ...extra });
  it('fica de fora quem já tem kit e a parte que o setor já concluiu', () => {
    const irmaos = [unidade(1, { status_almox: 'Kit OK' }), unidade(2), { ...mista, id: 'u3', partes_adaptacao: { kit: { Almoxarifado: { concluida_em: '2026-12-10' } } } }];
    expect(unidadesSemKit(irmaos, 'Almoxarifado').map(o => o.id)).toEqual(['u2']);
    expect(unidadesSemKit(irmaos, 'Telecom').map(o => o.id)).toEqual(['u2', 'u3']);
  });
  it('a grade tem uma linha por item marcado; sem nenhum, segue a colagem', () => {
    const separacaoDe = (o: Opl) => (o.id === 'u1' ? [{ nome: 'CABO', chave: 'c', item_id: 'i1', unidade: 'UN', separado: 2 }, { nome: 'FITA', chave: 'f', item_id: 'i2', unidade: 'M', separado: 3 }] : []);
    const unidades = [unidade(1), unidade(2)];
    expect(gradeDeSeriaisDoLote({ unidades, separacaoDe, marcados: new Set(['i1']), telecom: false }))
      .toEqual({ temMarcado: true, modelos: { u1: [{ produto: 'CABO', qtd: 2, item: 'c' }], u2: [] } });
    expect(gradeDeSeriaisDoLote({ unidades, separacaoDe, marcados: new Set(['i1']), telecom: true }).modelos.u2).toEqual([{ produto: 'Equipamento', qtd: 1 }]);
    expect(gradeDeSeriaisDoLote({ unidades, separacaoDe, marcados: new Set(), telecom: true })).toEqual({ temMarcado: false, modelos: { u1: [], u2: [] } });
  });
  it('cada serial volta para a sua linha; o que não é de item vai como texto', () => {
    const digitados = [{ produto: 'CABO', serial: 'S1', item: 'c' }, { produto: 'CABO', serial: '', sem_serial: 'sem etiqueta', item: 'c' }, { produto: 'Equipamento', serial: 'E9' }];
    expect(separacaoComOsSeriaisDoLote([{ chave: 'c', nome: 'CABO' }, { chave: 'f', nome: 'FITA' }], digitados))
      .toEqual([{ chave: 'c', nome: 'CABO', seriais: 'S1', sem_serial: 'sem etiqueta' }, { chave: 'f', nome: 'FITA' }]);
    expect(seriaisForaDaSeparacao(digitados)).toBe('Equipamento: E9');
  });
  it('quantas unidades fecham com os seriais colados', () => {
    expect(quantasRecebemOKit(2, 5, false)).toBe(2);
    expect(quantasRecebemOKit(9, 5, false)).toBe(5);
    expect(quantasRecebemOKit(0, 5, false)).toBe(5);
    expect(quantasRecebemOKit(2, 5, true)).toBe(5);
    expect(loteSoDeMistaDoMaterial([mista], true)).toBe(true);
    expect(loteSoDeMistaDoMaterial([mista, op], true)).toBe(false);
    expect(loteSoDeMistaDoMaterial([mista], false)).toBe(false);
  });
  it('a observação e quem a ação em lote ainda muda', () => {
    expect(obsDoKitEmLote(3, 'A9903.2612', '')).toBe('Kit 100% em lote (3 unidades de A9903.2612)');
    expect(obsDoKitEmLote(3, 'A9903.2612', 'baixou')).toBe('Kit 100% em lote (3 unidades de A9903.2612) · baixou');
    const irmaos = [unidade(1, { status_almox: 'Falta de Material' }), unidade(2, { status_almox: 'Liberado com Pendencia' })];
    expect(unidadesDaAcaoEmLote(irmaos, 'falta').map(o => o.id)).toEqual(['u2']);
    expect(unidadesDaAcaoEmLote(irmaos, 'pend').map(o => o.id)).toEqual(['u1']);
  });
});
