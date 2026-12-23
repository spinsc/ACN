// "O que voltou" na triagem do PCP (item 4.4 do PLANO_PCP.md, 23/12/2026): o que conta como "voltou", o motivo, desde quando e a idade em horas úteis.
// Conta feita à mão, OPs inventadas, dezembro de 2030 (2 = segunda; dia útil = 9,75 h, das 8h às 17h45).
import { describe, expect, it } from 'vitest';
import { oQueVoltou, horasDesdeQueVoltou, idadeDoRetorno, type OpQueVoltou } from '../../PcpVoltou';
import { resumoPorOp, CARRO_NAO_CHEGOU, type LinhaDeDevolucao } from '../../Devolucao';
import { patchDaReabertura } from '../../ReabrirKit';
import { passaNoFiltroDoPcp } from '../../PcpFila';

const agora = new Date(2030, 11, 6, 17, 45);   // sexta, fim do expediente
const em = (dia: number, h: number, min = 0) => new Date(2030, 11, dia, h, min).toISOString();

const linha = (extra: Partial<LinhaDeDevolucao> = {}): LinhaDeDevolucao => ({
  opl_id: 'op1', opl: 'A9001.2630', destino: 'pcp', origem: 'Almoxarifado', categoria: 'chicote', motivo: 'chicote 64 errado', criado_em: em(2, 9), ...extra,
});
const resumoDe = (...linhas: LinhaDeDevolucao[]) => resumoPorOp(linhas).get('op1')!;

const op = (extra: OpQueVoltou = {}): OpQueVoltou => ({ status_geral: 'Em Espera PCP', ...extra });

describe('a OP devolvida', () => {
  it('com o PCP (Em Espera PCP ou Devolvida PCP): vale, com o motivo e o dia da última devolução', () => {
    const r = resumoDe(linha({ criado_em: em(2, 9), motivo: 'primeira' }), linha({ criado_em: em(4, 14), motivo: 'chicote 64 errado' }));
    const [c, ...resto] = oQueVoltou(op(), r);
    expect(resto).toEqual([]);
    expect(c.tipo).toBe('devolvida');
    expect(c.rotulo).toBe('Devolvida 2×');
    expect(c.motivo).toBe('Chicote: chicote 64 errado (Almoxarifado)');
    expect(c.desde).toBe(em(4, 14));
    expect(c.familia).toBe('erro');
    expect(oQueVoltou(op({ status_geral: 'Devolvida PCP' }), r).map((x) => x.tipo)).toEqual(['devolvida']);
  });
  it('a que já seguiu (o Almoxarifado, a produção) deixa de contar: o histórico fica só no selo da linha', () => {
    const r = resumoDe(linha());
    expect(oQueVoltou(op({ status_geral: 'Aguardando Almox' }), r)).toEqual([]);
    expect(oQueVoltou(op({ status_geral: 'Aguardando Inicio Producao' }), r)).toEqual([]);
  });
  it('"O carro não chegou" volta com o kit pronto e conta; outra categoria nesse ponto não', () => {
    const chegou = resumoDe(linha({ categoria: CARRO_NAO_CHEGOU, motivo: 'o carro nao veio', origem: 'Produção' }));
    expect(oQueVoltou(op({ status_geral: 'Kit OK - Aguardando PCP' }), chegou).map((x) => x.tipo)).toEqual(['devolvida']);
    expect(oQueVoltou(op({ status_geral: 'Kit OK - Aguardando PCP' }), resumoDe(linha())).map((x) => x.tipo)).toEqual([]);
  });
  it('sem devolução registrada não há o que mostrar', () => {
    expect(oQueVoltou(op(), undefined)).toEqual([]);
    expect(oQueVoltou(op(), null)).toEqual([]);
  });
});

describe('o que o Almoxarifado mandou de volta', () => {
  const noAlmox = (extra: OpQueVoltou = {}) => op({ status_geral: 'Aguardando Almox', ...extra });

  it('falta de material: o que ele escreveu, desde o dia em que marcou, em vermelho', () => {
    const [c] = oQueVoltou(noAlmox({ status_almox: 'Falta de Material', obs_almox: '  5 m CABO — acabou  ', data_kiting: em(3, 10) }));
    expect(c).toEqual({ tipo: 'falta', rotulo: 'Falta de material', motivo: '5 m CABO — acabou', desde: em(3, 10), familia: 'erro' });
  });
  it('liberado com pendência: em âmbar', () => {
    const [c] = oQueVoltou(noAlmox({ status_almox: 'Liberado com Pendencia', obs_almox: 'falta o conector', data_kiting: em(4, 11) }));
    expect(c).toMatchObject({ tipo: 'pendencia', rotulo: 'Liberado com pendência', motivo: 'falta o conector', desde: em(4, 11), familia: 'atencao' });
  });
  it('kit reaberto: reconhecido pelo texto que a própria reabertura grava, e só com o kit sem marca', () => {
    const grava = patchDaReabertura({ nome: 'Ana', motivo: 'serial trocado', agora: em(5, 9) });
    const [c] = oQueVoltou(noAlmox({ status_almox: grava.status_almox, obs_almox: grava.obs_almox, data_kiting: grava.data_kiting }));
    expect(c).toMatchObject({ tipo: 'reaberto', rotulo: 'Kit reaberto', motivo: 'Kit reaberto por Ana: serial trocado', desde: em(5, 9), familia: 'atencao' });
    expect(oQueVoltou(noAlmox({ status_almox: 'Kit OK', obs_almox: grava.obs_almox }))).toEqual([]);
    expect(oQueVoltou(noAlmox({ status_almox: null, obs_almox: 'Separando o material' }))).toEqual([]);
  });
  it('o Almoxarifado espera o PCP: o motivo da espera do kit, desde que a OP entrou na fila dele', () => {
    const [c] = oQueVoltou(noAlmox({ almox_motivo_espera: 'pcp', almox_motivo_obs: 'lista sem o suporte', data_liberacao_almox: em(2, 15) }));
    expect(c).toEqual({ tipo: 'espera_pcp', rotulo: 'Almoxarifado espera o PCP', motivo: 'Aguardando o PCP (BOM) — lista sem o suporte', desde: em(2, 15), familia: 'erro' });
    expect(oQueVoltou(noAlmox({ almox_motivo_espera: 'pcp', data_liberacao_almox: null, data_liberacao_pcp: em(3, 9) }))[0].desde).toBe(em(3, 9));   // sem a data da fila, a da liberação
    expect(oQueVoltou(noAlmox({ almox_motivo_espera: 'material', data_liberacao_almox: em(2, 15) }))).toEqual([]);   // outro motivo de espera não é do PCP
  });
  it('a marca que sobrou fora da fila do Almoxarifado não conta (a OP devolvida ao PCP ainda guarda a marca antiga)', () => {
    expect(oQueVoltou(op({ status_geral: 'Em Espera PCP', status_almox: 'Falta de Material', obs_almox: 'velha' }))).toEqual([]);
    expect(oQueVoltou(op({ status_geral: 'Devolvida PCP', status_almox: 'Liberado com Pendencia' }))).toEqual([]);
    expect(oQueVoltou(op({ status_geral: 'Kit OK - Aguardando PCP', almox_motivo_espera: 'pcp' }))).toEqual([]);
  });
  it('mais de uma coisa ao mesmo tempo: a espera do PCP vem antes da falta', () => {
    const lista = oQueVoltou(noAlmox({ status_almox: 'Falta de Material', obs_almox: 'sem cabo', data_kiting: em(3, 10), almox_motivo_espera: 'pcp', data_liberacao_almox: em(2, 15) }));
    expect(lista.map((x) => x.tipo)).toEqual(['espera_pcp', 'falta']);
  });
  it('data que não se entende vira "sem data", nunca zero hora', () => {
    expect(oQueVoltou(noAlmox({ status_almox: 'Falta de Material', obs_almox: 'x', data_kiting: 'ontem' }))[0].desde).toBeNull();
    expect(oQueVoltou(noAlmox({ status_almox: 'Falta de Material', obs_almox: 'x', data_kiting: null }))[0].desde).toBeNull();
  });
  it('sem motivo escrito o selo aparece e o motivo fica vazio', () => {
    expect(oQueVoltou(noAlmox({ status_almox: 'Falta de Material', obs_almox: null, data_kiting: em(3, 10) }))[0].motivo).toBe('');
  });
});

describe('há quanto tempo voltou', () => {
  it('em horas úteis: segunda 8h até sexta 17h45 = 48,75 h', () => {
    expect(horasDesdeQueVoltou({ desde: em(2, 8) }, agora)).toBe(48.75);
    expect(horasDesdeQueVoltou({ desde: null }, agora)).toBeNull();
  });
  it('o texto e a cor seguem a régua do "No PCP": até 24 h neutro, até 48 h âmbar, acima vermelho', () => {
    expect(idadeDoRetorno({ desde: em(6, 13, 45) }, agora)).toEqual({ texto: 'voltou há 4 h', tom: 'neutro' });
    expect(idadeDoRetorno({ desde: em(3, 8) }, agora)).toEqual({ texto: 'voltou há 4 dias úteis', tom: 'atencao' });   // terça a sexta = 4 × 9,75 = 39 h
    expect(idadeDoRetorno({ desde: em(2, 8) }, agora)).toEqual({ texto: 'voltou há 5 dias úteis', tom: 'erro' });
    expect(idadeDoRetorno({ desde: em(6, 17, 40) }, agora)).toEqual({ texto: 'voltou há menos de 1 h', tom: 'neutro' });
  });
  it('sem data não se inventa idade', () => {
    expect(idadeDoRetorno({ desde: null }, agora)).toBeNull();
  });
});

describe('o chip "O que voltou" usa a mesma conta', () => {
  const sinais = (voltou: boolean) => ({ pausada: false, precisaDoPcp: false, semBom: false, statusGeral: 'Aguardando Almox', bomLiberada: false, podeProducao: false, voltou, envioDireto: false });
  it('passa quem tem algo que voltou e só ele', () => {
    const tem = oQueVoltou(op({ status_geral: 'Aguardando Almox', status_almox: 'Falta de Material', obs_almox: 'sem cabo' })).length > 0;
    const nao = oQueVoltou(op({ status_geral: 'Aguardando Almox', status_almox: null })).length > 0;
    expect(passaNoFiltroDoPcp('voltou', sinais(tem))).toBe(true);
    expect(passaNoFiltroDoPcp('voltou', sinais(nao))).toBe(false);
  });
});
