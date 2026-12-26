// As regras da lista de Licitações no visual novo (etapa 16, 26/12/2026). Dados inventados; datas contadas a partir de agora.
import { describe, expect, it } from 'vitest';
import { disputaPassou, filtrosLigados, marcadoresDe, portalEhLink, seloDaDisputa, tomDoMarcador, tomDoStatus } from '../../LicitacoesLista';

const em = (dias: number) => new Date(Date.now() + dias * 86400000 - 60000).toISOString();
/** hoje às 23h59 (hora local): sempre no dia de hoje, seja qual for a hora do teste */
const hojeAoFim = () => { const d = new Date(); d.setHours(23, 59, 0, 0); return d.toISOString(); };

describe('a disputa', () => {
  it('passou só para a que continua Aberta ou Em Andamento', () => {
    for (const status of ['Aberta', 'Em Andamento']) expect(disputaPassou({ data_disputa: em(-3), status })).toBe(true);
    for (const status of ['Vencida', 'Perdida', 'Finalizada', 'Descartada', 'Suspenso']) expect(disputaPassou({ data_disputa: em(-3), status })).toBe(false);
    expect(disputaPassou({ data_disputa: null, status: 'Aberta' })).toBe(false);
  });
  it('conta pelo dia: a de ontem à noite já passou, nunca "em 0 dias"', () => {
    const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(23, 59, 0, 0);
    expect(seloDaDisputa({ data_disputa: d.toISOString(), status: 'Aberta' })?.texto).toBe('Disputa passou');
    expect(seloDaDisputa({ data_disputa: d.toISOString(), status: 'Vencida' })).toBeNull();
  });
  it('o selo: vermelho se passou, âmbar no dia, os dias que faltam, e nada quando não há o que avisar', () => {
    expect(seloDaDisputa({ data_disputa: em(-3), status: 'Aberta' })).toEqual({ tom: 'ruim', texto: 'Disputa passou' });
    expect(seloDaDisputa({ data_disputa: hojeAoFim(), status: 'Aberta' })).toEqual({ tom: 'atencao', texto: 'Disputa hoje' });
    expect(seloDaDisputa({ data_disputa: em(5), status: 'Aberta' })).toEqual({ tom: 'prazo', texto: 'Em 5 dias' });
    expect(seloDaDisputa({ data_disputa: em(-3), status: 'Perdida' })).toBeNull();
    expect(seloDaDisputa({ data_disputa: null, status: 'Aberta' })).toBeNull();
  });
});

describe('cores e filtros', () => {
  it('nem situação nem marcador usam vermelho (não são alerta)', () => {
    for (const s of ['Aberta', 'Em Andamento', 'Vencida', 'Finalizada', 'Perdida', 'Descartada', 'Suspenso', 'desconhecida']) expect(tomDoStatus(s)).not.toBe('ruim');
    for (const m of ['Em Recurso', 'Em Defesa', 'Impugnado', 'Cadastrado', 'Pendente', 'Pegar ATA', 'Esclarecimento', 'Arrematado', 'Perdida']) expect(tomDoMarcador(m)).not.toBe('ruim');
    expect(tomDoMarcador('Em Recurso')).toBe('atencao');
    expect(tomDoStatus('Vencida')).toBe('bom');
  });
  it('conta só os filtros ligados ("todas" não é filtro)', () => {
    const nada = { temp: '', markup: '', analise: 'todas', de: '', ate: '', agrupar: '' };
    expect(filtrosLigados(nada)).toBe(0);
    expect(filtrosLigados({ ...nada, temp: 'frio', analise: 'Telecom', ate: '2026-12-31' })).toBe(3);
  });
  it('portal só vira link quando é um endereço; marcadores que não são lista valem como nenhum', () => {
    expect(portalEhLink('https://x.invalid')).toBe(true);
    expect(portalEhLink('Portal Inventado')).toBe(false);
    expect(portalEhLink('javascript:alert(1)')).toBe(false);
    expect(marcadoresDe({ marcadores: null })).toEqual([]);
  });
});
