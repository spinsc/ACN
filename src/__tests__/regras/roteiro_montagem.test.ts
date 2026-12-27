// Roteiro de montagem (R1, 27/12/2026): regras puras, com dados inventados.
import { describe, expect, it } from 'vitest';
import {
  erroDaFoto, erroDoTextoDaEtapa, itensDoCarro, lerMateriais, lerTempo, linhasColadas, ordenarEtapas, semTempo, tempoTexto, tempoTotal,
  MAXIMO_DA_FOTO, type EtapaDoRoteiro,
} from '../../RoteiroMontagem';
import { podeEscreverRoteiro } from '../../utils/permissoes';
import { caminhoEhPrivado } from '../../ArquivoPrivadoRegras';

const etapa = (item: string, ordem: number, tempo: number | null): EtapaDoRoteiro => ({
  id: `${item}-${ordem}`, veiculo_id: 'v', item_id: item, ordem, texto: 'x x', foto: null, materiais: [], tempo_min: tempo, atualizado_em: '2026-12-27T00:00:00Z',
});

describe('tempo previsto', () => {
  it('soma sem arredondar errado, conta o que está sem tempo e escreve em horas', () => {
    const e = [etapa('a', 1, 7.5), etapa('a', 2, 0.1), etapa('a', 3, 0.2), etapa('a', 4, null)];
    expect([tempoTotal(e), semTempo(e)]).toEqual([7.8, 1]);
    expect([tempoTexto(0), tempoTexto(45), tempoTexto(60), tempoTexto(65), tempoTexto(130.5)]).toEqual(['—', '45 min', '1 h', '1 h 05 min', '2 h 10,5 min']);
  });
  it('o digitado vazio é "sem tempo"; o que não é número maior que zero é erro, nunca zero', () => {
    expect(lerTempo('')).toEqual({ valor: null });
    expect(lerTempo(' 7,5 ')).toEqual({ valor: 7.5 });
    for (const ruim of ['0', '-3', 'abc', '1.2.3', '20000', '15 min']) expect('erro' in lerTempo(ruim)).toBe(true);
  });
});

describe('itens do carro', () => {
  const nomes = new Map([['a', { codigo: '10', nome: 'BARRA' }], ['b', { codigo: null, nome: 'SIRENE' }], ['c', { codigo: '3', nome: 'CAMERA' }]]);
  it('quem não tem roteiro vem primeiro; entram os da estrutura e os que já têm etapa, sem repetir', () => {
    const r = itensDoCarro(['a', 'b'], [etapa('a', 1, 10), etapa('a', 2, 5), etapa('c', 1, null)], nomes);
    expect(r.map(i => [i.item_id, i.etapas, i.minutos, i.temEstrutura])).toEqual([['b', 0, 0, true], ['a', 2, 15, true], ['c', 1, 0, false]]);
  });
  it('item que não está no catálogo lido aparece dizendo isso', () => {
    expect(itensDoCarro(['z'], [], nomes)[0].nome).toBe('item desativado ou não lido');
  });
  it('as etapas saem na ordem', () => {
    expect(ordenarEtapas([etapa('a', 3, 1), etapa('a', 1, 1), etapa('a', 2, 1)]).map(e => e.ordem)).toEqual([1, 2, 3]);
  });
});

describe('texto, colar e foto', () => {
  it('uma etapa por linha, sem o número ou marcador do começo', () => {
    expect(linhasColadas('1. Soltar o revestimento\n 2) Passar o chicote\r\n\n- Fixar\n• Testar\n10 - Limpar\n3M de fita')).toEqual(
      ['Soltar o revestimento', 'Passar o chicote', 'Fixar', 'Testar', 'Limpar', '3M de fita']);
  });
  it('a etapa tem de 2 a 600 letras', () => {
    expect(erroDoTextoDaEtapa(' a ')).toBeTruthy();
    expect(erroDoTextoDaEtapa('ok')).toBe('');
    expect(erroDoTextoDaEtapa('x'.repeat(601))).toBeTruthy();
  });
  it('a foto é imagem de até 10 MB e vai para a pasta privada', () => {
    expect(erroDaFoto({ type: 'image/png', size: 100 })).toBe('');
    expect(erroDaFoto({ type: 'application/pdf', size: 100 })).toBeTruthy();
    expect(erroDaFoto({ type: 'image/jpeg', size: MAXIMO_DA_FOTO + 1 })).toBeTruthy();
    expect(caminhoEhPrivado('roteiros/v/i/foto.jpg')).toBe(true);
  });
  it('material fora do formato fica de fora', () => {
    expect(lerMateriais([{ item_id: 'm', nome: 'CABO' }, { nome: 'sem id' }, null, 'x'])).toEqual([{ item_id: 'm', codigo: null, nome: 'CABO', unidade: null }]);
    expect(lerMateriais(null)).toEqual([]);
  });
});

describe('quem escreve (decisão: Engenharia e Admin)', () => {
  it('aba Engenharia ou Admin; outra aba não', () => {
    expect(podeEscreverRoteiro({ perfil: 'Admin', abas_permitidas: ['compras'] })).toBe(true);
    expect(podeEscreverRoteiro({ perfil: 'Engenharia', abas_permitidas: ['engenharia'] })).toBe(true);
    expect(podeEscreverRoteiro({ perfil: 'PCP', abas_permitidas: ['pcp'] })).toBe(false);
  });
});
