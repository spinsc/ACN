import { describe, expect, it } from 'vitest';
import { podeVerSaldos } from '../../utils/permissoes';
import { lerFluxo } from '../../FluxoDeCaixa';
import { extraLigada, TODOS_OS_EXTRAS, mudarExtra, resumoDosExtras } from '../../PermissoesCatalogo';

// "Ver saldos e extratos" (26/12/2026): só o Admin ou quem tem a marca; ter a aba Financeiro não basta.

describe('quem vê saldos e extratos', () => {
  it('o Admin sempre vê, com ou sem a marca', () => {
    expect(podeVerSaldos({ perfil: 'Admin' })).toBe(true);
    expect(podeVerSaldos({ perfil: 'Admin', ver_saldos: false })).toBe(true);
  });
  it('quem não é Admin só com a marca verdadeira', () => {
    expect(podeVerSaldos({ perfil: 'Gerente administrativo', abas_permitidas: ['financeiro'] })).toBe(false);
    expect(podeVerSaldos({ perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_saldos: false })).toBe(false);
    expect(podeVerSaldos({ perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_saldos: true })).toBe(true);
  });
  it('sem pessoa, ninguém vê', () => {
    expect(podeVerSaldos(null as never)).toBe(false);
  });
  it('a caixa existe no cadastro de usuários e começa desmarcada', () => {
    const caixa = TODOS_OS_EXTRAS.find(e => e.chave === 'ver_saldos')!;
    expect(caixa.campo).toBe('ver_saldos');
    expect(extraLigada({}, caixa)).toBe(false);
    expect(extraLigada({ ver_saldos: true }, caixa)).toBe(true);
    expect(mudarExtra({}, caixa, true)).toEqual({ ver_saldos: true });
    expect(resumoDosExtras({ ver_saldos: true })).toContain('Ver saldos e extratos dos bancos');
  });
});

describe('o fluxo de caixa lê a marca que o banco devolve', () => {
  const base = { hoje: '2026-12-26', inicio: '2026-12-01', config: { prazo_padrao_dias: 30 }, contas: [], saldos: [], extratos: [], movimentos: [], notas_licitacao: [], empenhos: [], ops: [] };
  it('sem a chave (banco anterior) vale como permitido, como antes', () => {
    expect(lerFluxo(base)?.verSaldos).toBe(true);
  });
  it('falso esconde o saldo', () => {
    expect(lerFluxo({ ...base, ver_saldos: false })?.verSaldos).toBe(false);
    expect(lerFluxo({ ...base, ver_saldos: true })?.verSaldos).toBe(true);
  });
});
