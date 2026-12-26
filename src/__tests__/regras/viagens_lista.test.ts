// O que o cartão, a Lista e a Tabela das Viagens dizem (etapa 14 do visual novo). Viagens inventadas; "hoje" = 10/12/2026.
import { describe, expect, it } from 'vitest';
import { diasParada, faltaParaSair, gruposDaLista, motivoDaRecusa, passaNaSaida, recadoDaSaida, resumoRoteiro, tomDaEtapa, tomDaViagem } from '../../ViagensLista';
import type { Viagem } from '../../ViagemTipos';

const HOJE = '2026-12-10';
const viagem = (x: Partial<Viagem>): Viagem => ({ id: 'v', titulo: 'Inventada', status: 'provisionamento', data_saida: null, paradas: [], historico: [], ida_e_volta: true, ...x }) as Viagem;
const pronta = { equipe: [{ id: '1', nome: 'A' }], frota_id: 'f', km_saida: 10, verba_total: 100, verba_liberada_em: '2026-12-01', verba_liberada_valor: 100 };

describe('o recado da saída', () => {
  it('atrasada em vermelho, hoje e amanhã em âmbar, o resto no prazo', () => {
    expect(recadoDaSaida(viagem({ data_saida: '2026-12-08' }), HOJE)).toEqual({ texto: 'Saída atrasada há 2 dia(s)', atraso: true, tom: 'ruim' });
    expect(recadoDaSaida(viagem({ data_saida: '2026-12-10' }), HOJE)).toMatchObject({ texto: 'Sai hoje', tom: 'atencao' });
    expect(recadoDaSaida(viagem({ data_saida: '2026-12-11' }), HOJE)).toMatchObject({ texto: 'Sai amanhã', tom: 'atencao' });
    expect(recadoDaSaida(viagem({ data_saida: '2026-12-12' }), HOJE)).toMatchObject({ texto: 'Sai em 2 dias', tom: 'prazo' });
  });
  it('sem data, ou já fora do caminho, não diz nada', () => {
    expect(recadoDaSaida(viagem({}), HOJE)).toBeNull();
    for (const status of ['andamento', 'finalizada', 'nao_aprovada']) expect(recadoDaSaida(viagem({ status, data_saida: '2026-12-01' }), HOJE)).toBeNull();
  });
});

describe('o que falta para sair e a cor do cartão', () => {
  it('só em Provisionamento e a até 2 dias da saída; o selo é curto e a dica traz o setor', () => {
    const f = faltaParaSair(viagem({ data_saida: '2026-12-12' }), HOJE, []);
    expect(f?.texto).toBe('Falta para sair: a equipe, o veículo da frota, o km de saída, a verba total');
    expect(f?.falta[0]).toBe('a equipe (Adaptação)');
    expect(faltaParaSair(viagem({ data_saida: '2026-12-13' }), HOJE, [])).toBeNull();
    expect(faltaParaSair(viagem({ data_saida: '2026-12-11', status: 'aberta' }), HOJE, [])).toBeNull();
  });
  it('o carro reservado para uso interno também falta', () => {
    expect(faltaParaSair(viagem({ data_saida: '2026-12-11', ...pronta }), HOJE, [])).toBeNull();
    expect(faltaParaSair(viagem({ data_saida: '2026-12-11', ...pronta }), HOJE, ['liberar o veículo (Adaptação)'])?.texto).toBe('Falta para sair: liberar o veículo');
  });
  it('vermelho = falta ou atraso; âmbar = sai hoje ou amanhã com tudo pronto', () => {
    expect(tomDaViagem(viagem({ data_saida: '2026-12-11' }), HOJE, [])).toBe('ruim');
    expect(tomDaViagem(viagem({ data_saida: '2026-12-09', status: 'aberta' }), HOJE, [])).toBe('ruim');
    expect(tomDaViagem(viagem({ data_saida: '2026-12-11', ...pronta }), HOJE, [])).toBe('atencao');
    expect(tomDaViagem(viagem({ data_saida: '2026-12-30' }), HOJE, [])).toBe('neutro');
  });
});

describe('os filtros, os grupos e o resto da linha', () => {
  it('filtro da data de saída', () => {
    const passa = (x: Partial<Viagem>) => ['todas', 'atrasadas', 'semana', 'sem_data'].filter(s => passaNaSaida(viagem(x), s, HOJE)).join();
    expect(passa({})).toBe('todas,sem_data');
    expect(passa({ data_saida: '2026-12-09' })).toBe('todas,atrasadas');
    expect(passa({ data_saida: '2026-12-10' })).toBe('todas,semana');
    expect(passa({ data_saida: '2026-12-17' })).toBe('todas,semana');
    expect(passa({ data_saida: '2026-12-18' })).toBe('todas');
    expect(passa({ data_saida: '2026-12-12', status: 'andamento' })).toBe('todas');
  });
  it('as terminadas começam recolhidas, menos quando a pessoa procura', () => {
    expect(gruposDaLista(false).filter(g => g.fechado).map(g => g.id)).toEqual(['finalizada', 'nao_aprovada']);
    expect(gruposDaLista(true).some(g => g.fechado)).toBe(false);
    expect(gruposDaLista(false)).toHaveLength(6);
  });
  it('a não aprovada não é alerta', () => { expect(tomDaEtapa('nao_aprovada')).toBe('neutro'); expect(tomDaEtapa('em_aprovacao')).toBe('atencao'); expect(tomDaEtapa('finalizada')).toBe('bom'); });
  it('o motivo é o da última recusa, só enquanto está recusada', () => {
    const historico = [{ para: 'nao_aprovada', motivo: 'primeiro' }, { para: 'aberta', motivo: 'reabriu' }, { para: 'nao_aprovada', motivo: 'segundo' }];
    expect(motivoDaRecusa(viagem({ status: 'nao_aprovada', historico }))).toBe('segundo');
    expect(motivoDaRecusa(viagem({ status: 'aberta', historico }))).toBeNull();
  });
  it('parada na etapa: a partir de 3 dias e só quem ainda anda', () => {
    const ha = (n: number) => new Date(Date.now() - n * 86400000 - 60000).toISOString();
    expect(diasParada(viagem({ status_desde: ha(2) }))).toBe(0);
    expect(diasParada(viagem({ status_desde: ha(3) }))).toBe(3);
    expect(diasParada(viagem({ status: 'finalizada', status_desde: ha(9) }))).toBe(0);
  });
  it('o roteiro em uma linha', () => {
    const v = { origem: { texto: 'Itatiba' }, paradas: [{ texto: 'Campinas' }, { texto: 'Sorocaba' }] };
    expect(resumoRoteiro(viagem(v))).toBe('Itatiba → Campinas → Sorocaba → volta');
    expect(resumoRoteiro(viagem({ ...v, ida_e_volta: false }))).toBe('Itatiba → Campinas → Sorocaba');
    expect(resumoRoteiro(viagem({}))).toBe('');
  });
});
