import { describe, it, expect } from 'vitest';
import { escHtml, escDados } from '../../EscaparHtml';

describe('texto que vai para folha de impressão', () => {
  it('não deixa abrir marca nem sair de um atributo', () => {
    expect(escHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(escHtml(`a" onerror='x' &`)).toBe('a&quot; onerror=&#39;x&#39; &amp;');
  });
  it('escapa o registro inteiro e não mexe no que não é texto', () => {
    const r = escDados({ cliente: '<b>', qtd: 2, ok: true, vazio: null, itens: [{ nome: 'a<b' }] });
    expect(r).toEqual({ cliente: '&lt;b&gt;', qtd: 2, ok: true, vazio: null, itens: [{ nome: 'a&lt;b' }] });
  });
});
