import { describe, it, expect } from 'vitest';
import { soOQueMudou } from '../../SoOQueMudou';

describe('salvar só o que mudou', () => {
  const aberto = { etapa: 'lead', obs: null as string | null, pessoas: [{ nome: 'A' }], valor: 10 };
  it('não manda o que a pessoa não mexeu', () => {
    expect(soOQueMudou({ ...aberto }, aberto)).toEqual({});
    expect(soOQueMudou({ ...aberto, obs: 'ligar' }, aberto)).toEqual({ obs: 'ligar' });
  });
  it('percebe lista mudada e campo apagado', () => {
    expect(soOQueMudou({ ...aberto, pessoas: [{ nome: 'B' }], valor: null as unknown as number }, aberto)).toEqual({ pessoas: [{ nome: 'B' }], valor: null });
  });
});
