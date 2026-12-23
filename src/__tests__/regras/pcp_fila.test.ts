// A fila do PCP (Onda 1 do PLANO_PCP.md, 15/12/2026): prazo, tempo no PCP, ordem, carro e filtros. Conta feita à mão, OPs inventadas, dezembro de 2030
// (2 = segunda). Dia útil = 9,75 h (8h às 17h45).
import { describe, expect, it } from 'vitest';
import {
  MOTIVOS_DE_ESPERA_DO_PCP, separarNovas, carroJaDeviaTerChegado, ehFiltroDoPcp, erroDoMotivoDoPcp, podeMarcarMotivo, textoDaBom, textoDoMotivoDoPcp, ehOrdemDoPcp, horasNoPcp, maiorTempoNoPcp, ordenarTriagem, passaNoFiltroDoPcp, prazoMaisApertado, textoDoCarro, textoNoPcp, tomNoPcp,
  type OpDaFilaDoPcp, type SinaisDoPcp,
} from '../../PcpFila';

const agora = new Date(2030, 11, 6, 17, 45);   // sexta, fim do expediente
const HOJE = '2030-12-06';
// chegou ao PCP na segunda 2 às 8h: segunda a sexta inteiras = 5 × 9,75 = 48,75 h
const op = (id: string, extra: Partial<OpDaFilaDoPcp> = {}): OpDaFilaDoPcp & { id: string } => ({
  id, status_geral: 'Em Espera PCP', data_chegada_pcp: new Date(2030, 11, 2, 8).toISOString(), almox_horas_na_fila: 0, ...extra,
});

describe('tempo no PCP', () => {
  it('cinco dias úteis inteiros = 48,75 h; sem data de chegada não se inventa', () => {
    expect(horasNoPcp(op('a'), agora)).toBe(48.75);
    expect(horasNoPcp(op('b', { data_chegada_pcp: null }), agora)).toBeNull();
  });
  it('o tempo que o kit esteve no Almoxarifado sai da conta', () => {
    expect(horasNoPcp(op('a', { almox_horas_na_fila: 9.75 }), agora)).toBe(39);
  });
  it('o texto: menos de 1 h, horas no primeiro dia útil, depois dias úteis inteiros', () => {
    expect(textoNoPcp(0.5)).toBe('há menos de 1 h');
    expect(textoNoPcp(5.9)).toBe('há 5 h');
    expect(textoNoPcp(9.75)).toBe('há 1 dia útil');
    expect(textoNoPcp(48.75)).toBe('há 5 dias úteis');
    expect(textoNoPcp(null)).toBe('—');
    // horas que não fecham dias inteiros: o dia é o do relógio (9,75 h) e o resto é cortado, não arredondado
    expect(textoNoPcp(9.5)).toBe('há 9 h');
    expect(textoNoPcp(27)).toBe('há 2 dias úteis');
  });
  it('a cor segue a meta (24 h) e a tolerância (48 h): acima, e não no limite', () => {
    expect(tomNoPcp(24)).toBe('neutro');
    expect(tomNoPcp(24.1)).toBe('atencao');
    expect(tomNoPcp(48)).toBe('atencao');
    expect(tomNoPcp(48.1)).toBe('erro');
    expect(tomNoPcp(null)).toBe('neutro');
  });
});

describe('ordem da triagem', () => {
  const um = (o: OpDaFilaDoPcp) => [o];
  const ids = (l: { id: string }[]) => l.map((o) => o.id).join(',');
  const vencida = op('vencida', { data_prevista_entrega: '2030-12-01' });
  const vencendo = op('hoje', { data_prevista_entrega: HOJE });
  const longe = op('longe', { data_prevista_entrega: '2031-01-30' });
  const semPrazo = op('sem');

  it('por prazo: vencidas primeiro, depois por prazo, sem prazo por último', () => {
    expect(ids(ordenarTriagem([semPrazo, longe, vencendo, vencida], um, 'prazo', agora))).toBe('vencida,hoje,longe,sem');
  });
  it('a pausada pelo Comercial vai para o fim, mesmo vencida', () => {
    const pausada = op('pausada', { data_prevista_entrega: '2030-11-01', pausa_comercial_em: '2030-12-03T10:00:00Z' });
    expect(ids(ordenarTriagem([pausada, longe, semPrazo], um, 'prazo', agora))).toBe('longe,sem,pausada');
    expect(ids(ordenarTriagem([pausada, longe], um, 'antigas', agora))).toBe('longe,pausada');
  });
  it('no empate de prazo, quem está há mais tempo no PCP vem primeiro', () => {
    const nova = op('nova', { data_prevista_entrega: HOJE, data_chegada_pcp: new Date(2030, 11, 5, 8).toISOString() });
    expect(ids(ordenarTriagem([nova, vencendo], um, 'prazo', agora))).toBe('hoje,nova');
  });
  it('"mais antigas no PCP" olha o tempo no PCP e não o prazo; sem tempo conhecido fica por último', () => {
    const nova = op('nova', { data_prevista_entrega: '2030-12-01', data_chegada_pcp: new Date(2030, 11, 5, 8).toISOString() });
    const desconhecida = op('desconhecida', { data_chegada_pcp: null });
    expect(ids(ordenarTriagem([desconhecida, nova, longe], um, 'antigas', agora))).toBe('longe,nova,desconhecida');
  });
  it('no lote vale a unidade mais apertada, e a unidade pausada não conta enquanto houver outra que se mexa', () => {
    const lote = [op('u1', { data_prevista_entrega: '2030-12-20' }), op('u2', { data_prevista_entrega: '2030-12-07' }),
      op('u3', { data_prevista_entrega: '2030-11-01', pausa_comercial_em: 'x' })];
    expect(prazoMaisApertado(lote)).toBe('2030-12-07');
    expect(ids(ordenarTriagem([{ id: 'sozinha', u: [op('s', { data_prevista_entrega: '2030-12-10' })] }, { id: 'lote', u: lote }], (i) => i.u, 'prazo', agora))).toBe('lote,sozinha');
  });
  it('o tempo do lote é o da unidade que está há mais tempo', () => {
    expect(maiorTempoNoPcp([op('a', { data_chegada_pcp: new Date(2030, 11, 5, 8).toISOString() }), op('b')], agora)).toBe(48.75);
  });
});

describe('o carro na linha', () => {
  it('chegou: a data real vale sobre a previsão', () => {
    expect(textoDoCarro(op('a', { veiculo_chegou_em: '2030-12-03T13:00:00Z', data_chegada_veiculo: '2030-12-01' }), HOJE)).toEqual({ texto: 'Carro chegou em 03/12', atrasado: false });
  });
  it('previsão: no futuro, hoje e passada sem chegada (vermelha)', () => {
    expect(textoDoCarro(op('a', { data_chegada_veiculo: '2030-12-10' }), HOJE)).toEqual({ texto: 'Carro chega em 10/12', atrasado: false });
    expect(textoDoCarro(op('a', { data_chegada_veiculo: HOJE }), HOJE)).toEqual({ texto: 'Carro chega hoje', atrasado: false });
    expect(textoDoCarro(op('a', { data_chegada_veiculo: '2030-12-04' }), HOJE)).toEqual({ texto: 'Carro previsto para 04/12 e não chegou', atrasado: true });
    expect(textoDoCarro(op('a'), HOJE)).toBeNull();
  });
  it('só cobra chassi e placa quando o carro já devia ter chegado', () => {
    expect(carroJaDeviaTerChegado(op('a', { veiculo_chegou_em: '2030-12-03T13:00:00Z' }), HOJE)).toBe(true);
    expect(carroJaDeviaTerChegado(op('a', { data_chegada_veiculo: '2030-12-05' }), HOJE)).toBe(true);
    expect(carroJaDeviaTerChegado(op('a', { data_chegada_veiculo: HOJE }), HOJE)).toBe(false);
    expect(carroJaDeviaTerChegado(op('a', { data_chegada_veiculo: '2030-12-20' }), HOJE)).toBe(false);
    expect(carroJaDeviaTerChegado(op('a'), HOJE)).toBe(false);
  });
});

describe('os filtros', () => {
  const base: SinaisDoPcp = { pausada: false, precisaDoPcp: false, semBom: false, statusGeral: 'Em Espera PCP', bomLiberada: false, podeProducao: false, voltou: false, envioDireto: false };
  it('"Pedem ação" deixa a pausada de fora; "Pausadas" é o lugar dela', () => {
    expect(passaNoFiltroDoPcp('acao', { ...base, precisaDoPcp: true })).toBe(true);
    expect(passaNoFiltroDoPcp('acao', { ...base, precisaDoPcp: true, pausada: true })).toBe(false);
    expect(passaNoFiltroDoPcp('pausadas', { ...base, pausada: true })).toBe(true);
    expect(passaNoFiltroDoPcp('pausadas', base)).toBe(false);
  });
  it('"Faltam configurar", "Configuradas", "Liberadas no kiting" e "Prontas para a produção" como antes', () => {
    expect(passaNoFiltroDoPcp('faltam', { ...base, semBom: true })).toBe(true);
    expect(passaNoFiltroDoPcp('configuradas', { ...base, bomLiberada: true })).toBe(true);
    expect(passaNoFiltroDoPcp('configuradas', base)).toBe(false);
    expect(passaNoFiltroDoPcp('configuradas', { ...base, bomLiberada: true, statusGeral: 'Aguardando Almox' })).toBe(false);
    expect(passaNoFiltroDoPcp('kiting', { ...base, statusGeral: 'Aguardando Almox' })).toBe(true);
    expect(passaNoFiltroDoPcp('producao', { ...base, podeProducao: true })).toBe(true);
  });
  it('"O que voltou" deixa passar só quem tem algo que voltou (a conta de quem voltou é a do PcpVoltou)', () => {
    expect(passaNoFiltroDoPcp('voltou', { ...base, voltou: true })).toBe(true);
    expect(passaNoFiltroDoPcp('voltou', { ...base, voltou: true, statusGeral: 'Aguardando Almox' })).toBe(true);
    expect(passaNoFiltroDoPcp('voltou', base)).toBe(false);
    expect(passaNoFiltroDoPcp('devolvidas', { ...base, voltou: true })).toBe(false);   // o chip antigo saiu: um endereço velho vira o padrão
  });
  it('envio direto, todas e um filtro que não existe', () => {
    expect(passaNoFiltroDoPcp('envio', { ...base, envioDireto: true })).toBe(true);
    expect(passaNoFiltroDoPcp('todas', base)).toBe(true);
    expect(passaNoFiltroDoPcp('qualquer', base)).toBe(false);
  });
  it('o endereço só aceita filtro e ordem que existem', () => {
    expect(ehFiltroDoPcp('voltou')).toBe(true);
    expect(ehFiltroDoPcp('devolvidas')).toBe(false);
    expect(ehFiltroDoPcp('xyz')).toBe(false);
    expect(ehOrdemDoPcp('antigas')).toBe(true);
    expect(ehOrdemDoPcp('nova')).toBe(false);
  });
});

describe('o motivo da espera', () => {
  it('a lista fixa tem os quatro motivos e "Outro"', () => {
    expect(MOTIVOS_DE_ESPERA_DO_PCP.map((m) => m.id)).toEqual(['carro', 'comercial', 'engenharia', 'material', 'outro']);
  });
  it('o texto: rótulo, com o detalhe; "Outro" mostra o que foi escrito', () => {
    expect(textoDoMotivoDoPcp('carro', null)).toBe('Aguardando o carro');
    expect(textoDoMotivoDoPcp('material', ' chicote ')).toBe('Aguardando material: chicote');
    expect(textoDoMotivoDoPcp('outro', 'sem BOM do cliente')).toBe('sem BOM do cliente');
    expect(textoDoMotivoDoPcp(null, 'x')).toBe('');
  });
  it('não grava sem escolher, nem "Outro" sem escrever', () => {
    expect(erroDoMotivoDoPcp('', '')).not.toBe('');
    expect(erroDoMotivoDoPcp('outro', 'ab')).not.toBe('');
    expect(erroDoMotivoDoPcp('outro', ' ab ')).not.toBe('');
    expect(erroDoMotivoDoPcp('outro', 'abc')).toBe('');
    expect(erroDoMotivoDoPcp('carro', '')).toBe('');
  });
  it('só nas etapas em que o PCP espera', () => {
    for (const s of ['Em Espera PCP', 'Devolvida PCP', 'Kit OK - Aguardando PCP', 'Retrabalho']) expect(podeMarcarMotivo({ status_geral: s })).toBe(true);
    expect(podeMarcarMotivo({ status_geral: 'Aguardando Almox' })).toBe(false);
  });
});

describe('BOM por/em', () => {
  const liberada = { status_bom: 'BOM Liberado', data_liberacao_bom: '2030-12-01T12:00:00Z' };
  it('quem e a última liberação valem sobre a primeira data', () => {
    expect(textoDaBom({ ...liberada, usuario_liberacao_bom: 'ZZ Fulano', bom_liberada_em: '2030-12-05T12:00:00Z' })).toBe('BOM por ZZ Fulano em 05/12');
  });
  it('BOM antiga, sem quem, mostra a data; BOM não liberada não mostra nada', () => {
    expect(textoDaBom(liberada)).toBe('BOM em 01/12');
    expect(textoDaBom({ ...liberada, status_bom: null, usuario_liberacao_bom: 'ZZ' })).toBeNull();
    expect(textoDaBom({ status_bom: 'BOM Liberado' })).toBeNull();
  });
});

describe('a lista que se atualiza sozinha', () => {
  const l = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const ids = (x: { id: string }[]) => x.map((o) => o.id).join(',');
  it('a OP que não estava na tela fica de fora até a pessoa pedir; as que estavam continuam, atualizadas', () => {
    const r = separarNovas(l, new Set(['a', 'c']));
    expect(ids(r.mostrar)).toBe('a,c');
    expect(ids(r.novas)).toBe('b');
  });
  it('sem novidade, ou com tudo novo (tela vazia), mostra tudo', () => {
    expect(ids(separarNovas(l, new Set(['a', 'b', 'c'])).mostrar)).toBe('a,b,c');
    expect(separarNovas(l, new Set()).novas).toEqual([]);
    expect(ids(separarNovas(l, new Set()).mostrar)).toBe('a,b,c');
  });
});
