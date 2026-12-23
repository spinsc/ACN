// PLANO_PCP 7.2 (23/12/2026): uma fonte só para "o número do lote" e para "envio direto pelo tipo".
// A varredura falha se uma cópia da conta reaparecer em qualquer arquivo de src/ (o defeito que existia: mais de vinte cópias, algumas com trim e outras sem).
import { describe, expect, it } from 'vitest';
import { baseOplDe } from '../../BaseDoLote';
import { baseOplDe as reexportada } from '../../OpLotes';
import { ehEnvioDiretoDoTipo, TIPOS_ENVIO_DIRETO } from '../../EnvioDireto';

describe('baseOplDe: o número do lote', () => {
  it('tira o /NN da unidade', () => {
    expect(baseOplDe('A1234.2610/03')).toBe('A1234.2610');
    expect(baseOplDe('D0850.2612/12')).toBe('D0850.2612');
    expect(baseOplDe('A1234.2610/1')).toBe('A1234.2610');
  });
  it('a OP que não é de lote volta como veio', () => {
    expect(baseOplDe('A1234.2610')).toBe('A1234.2610');
    expect(baseOplDe('1685.2610')).toBe('1685.2610');
  });
  it('só o último /NN sai, e só se for número', () => {
    expect(baseOplDe('A1234.2610/03/04')).toBe('A1234.2610/03');
    expect(baseOplDe('A1234.2610/AB')).toBe('A1234.2610/AB');
    expect(baseOplDe('A1234.2610/')).toBe('A1234.2610/');
  });
  it('espaços nas pontas não separam a unidade do lote', () => {
    expect(baseOplDe('  A1234.2610/03 ')).toBe('A1234.2610');
    expect(baseOplDe(' A1234.2610 ')).toBe('A1234.2610');
  });
  it('vazio, nulo e indefinido dão texto vazio (nunca "null")', () => {
    for (const v of [null, undefined, '', '   ', 0, false]) expect(baseOplDe(v)).toBe('');
  });
  it('é a mesma função que o OpLotes reexporta', () => { expect(reexportada).toBe(baseOplDe); });
});

describe('ehEnvioDiretoDoTipo', () => {
  it('a marca item_envio ou o tipo de envio', () => {
    expect(ehEnvioDiretoDoTipo({ item_envio: true, tipo_projeto: 'Adaptação' })).toBe(true);
    for (const t of TIPOS_ENVIO_DIRETO) expect(ehEnvioDiretoDoTipo({ tipo_projeto: t })).toBe(true);
    expect(ehEnvioDiretoDoTipo({ tipo_projeto: 'Envio de Produto Vendido (lote)' })).toBe(true);   // o critério é "contém"
  });
  it('adaptação e rádio comuns não são', () => {
    expect(ehEnvioDiretoDoTipo({ item_envio: false, tipo_projeto: 'Adaptação' })).toBe(false);
    expect(ehEnvioDiretoDoTipo({ tipo_projeto: 'Rádio' })).toBe(false);
    expect(ehEnvioDiretoDoTipo({ item_envio: 'true' as unknown as boolean })).toBe(false);   // só `true` vale
  });
  it('sem OP ou sem tipo não é', () => {
    expect(ehEnvioDiretoDoTipo(null)).toBe(false);
    expect(ehEnvioDiretoDoTipo(undefined)).toBe(false);
    expect(ehEnvioDiretoDoTipo({ tipo_projeto: null })).toBe(false);
  });
});

// ── a varredura: nenhuma cópia nova ──
// o Vite entrega o texto de cada arquivo de src/ (menos os testes e o banco gerado); assim o teste não precisa dos tipos do Node
const fontes = import.meta.glob<string>(['../../**/*.{ts,tsx}', '!../../__tests__/**', '!../../banco/**'], { query: '?raw', import: 'default', eager: true });
const todos = Object.entries(fontes).map(([caminho, texto]) => ({ nome: caminho.replace('../../', ''), texto }));

describe('varredura: a conta do lote e do envio direto não se copia', () => {
  it('nenhum arquivo, fora BaseDoLote.ts, tira o /NN da OP por conta própria', () => {
    const copias = todos.filter((a) => a.nome !== 'BaseDoLote.ts' && a.texto.includes('replace(/\\/\\d+$/'));
    expect(copias.map((a) => a.nome)).toEqual([]);
  });
  it('nenhum arquivo, fora EnvioDireto.ts, repete a lista dos tipos de envio direto', () => {
    // a lista (os três tipos na mesma linha); as listas de OPÇÕES do tipo de projeto (CrmTab, NovaOpOsModal) têm um tipo por linha e não são cópia da regra
    const copias = todos.filter((a) => a.nome !== 'EnvioDireto.ts' && a.texto.split('\n').some((l) => l.includes('Envio de Produto Vendido') && l.includes('Demanda Direta para Engenharia')));
    expect(copias.map((a) => a.nome)).toEqual([]);
  });
  it('ninguém declara outra constante baseOplDe', () => {
    const copias = todos.filter((a) => a.nome !== 'BaseDoLote.ts' && /\bconst baseOplDe\b/.test(a.texto));
    expect(copias.map((a) => a.nome)).toEqual([]);
  });
});
