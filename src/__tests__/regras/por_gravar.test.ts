// O que falta salvar numa janela grande (PorGravar.tsx), 27/12/2026: o texto formatado que mudou de verdade e o endereço que tira, ou não, a janela da tela.
import { describe, expect, it } from 'vitest';
import { continuaNaTela, mesmoTextoRico, temTextoRico } from '../../PorGravar';

describe('texto formatado', () => {
  it('quebra e espaço que o editor acrescenta sozinho não são mudança', () => {
    expect(mesmoTextoRico('', '<br>')).toBe(true); expect(mesmoTextoRico(null, '<div><br></div>')).toBe(true); expect(mesmoTextoRico('uma nota', '<div>uma&nbsp;nota</div>')).toBe(true);
  });
  it('letra, formatação, cor e imagem são', () => {
    expect(mesmoTextoRico('uma nota', 'uma nota!')).toBe(false); expect(mesmoTextoRico('uma nota', 'uma <b>nota</b>')).toBe(false);
    expect(mesmoTextoRico('nota', '<span style="color: red">nota</span>')).toBe(false); expect(mesmoTextoRico('', '<img data-arquivo="privado:x.png">')).toBe(false);
  });
  it('caixa vazia, mesmo com marcas, não tem texto; imagem sozinha tem', () => {
    for (const v of ['', null, '<br>', '<div>&nbsp;</div>', '<b></b>']) expect(temTextoRico(v)).toBe(false);
    expect(temTextoRico('<b>oi</b>')).toBe(true); expect(temTextoRico('<div><img data-arquivo="x"></div>')).toBe(true);
  });
});

describe('o Voltar tira a janela da tela?', () => {
  const card = { tela: 'crm', tipo: 'card' as const, id: '0a000000-0000-4000-8000-000000000001' };
  it('o endereço dela e o de uma OP aberta por cima a mantêm', () => {
    expect(continuaNaTela('#/crm/card/' + card.id, card)).toBe(true); expect(continuaNaTela('#/op/A1850.2612', card)).toBe(true);
  });
  it('a tela sem o card, outro card e outra tela a tiram', () => {
    for (const h of ['#/crm', '#/crm/opls', '#/crm/card/0a000000-0000-4000-8000-000000000002', '#/licitacoes', '']) expect(continuaNaTela(h, card)).toBe(false);
  });
});
