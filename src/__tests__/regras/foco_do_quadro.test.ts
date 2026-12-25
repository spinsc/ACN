// O filtro "Acompanhar" do quadro do CRM (Onda 7.1 do PLANO_COMERCIAL.md; D37). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { passaNoFocoDoQuadro, diasSemMexer, emAberto, FOCOS_DO_QUADRO, PRAZO_PARADO_CRM_DIAS } from '../../FocoDoQuadro';

const HOJE = '2026-12-25';
const em = (dia: string) => `${dia}T15:00:00Z`;   // meio-dia em Brasília: o dia não muda

describe('quadro do CRM: o que está em aberto', () => {
  it('ganho, faturado, perdido e desistência encerram; o resto (até etapa sem tipo) é aberto', () => {
    for (const t of ['ganho', 'faturado', 'perdido', 'desistencia']) expect(emAberto(t)).toBe(false);
    for (const t of ['estimativa', 'lead', 'enviado', 'aguardando_empenho', '', null, undefined]) expect(emAberto(t)).toBe(true);
  });
});

describe('quadro do CRM: os três focos', () => {
  const atrasado = { prox_contato: '2026-12-24', atualizado_em: em('2026-12-24') };
  const hojeMesmo = { prox_contato: '2026-12-25', atualizado_em: em('2026-09-01') };
  const semData = { prox_contato: null, atualizado_em: em('2026-12-20') };

  it('retorno atrasado: data antes de hoje; o de hoje não é atraso', () => {
    expect(passaNoFocoDoQuadro('atrasados', atrasado, 'lead', HOJE)).toBe(true);
    expect(passaNoFocoDoQuadro('atrasados', hojeMesmo, 'lead', HOJE)).toBe(false);
    expect(passaNoFocoDoQuadro('atrasados', semData, 'lead', HOJE)).toBe(false);
  });

  it('sem próximo contato: só quem não tem data', () => {
    expect(passaNoFocoDoQuadro('semcontato', semData, 'enviado', HOJE)).toBe(true);
    expect(passaNoFocoDoQuadro('semcontato', atrasado, 'enviado', HOJE)).toBe(false);
  });

  it('parado: 30 dias sem mexer conta (25/11 a 25/12); 29 não', () => {
    expect(PRAZO_PARADO_CRM_DIAS).toBe(30);
    expect(diasSemMexer({ atualizado_em: em('2026-11-25') }, HOJE)).toBe(30);
    expect(passaNoFocoDoQuadro('parados', { atualizado_em: em('2026-11-25') }, 'lead', HOJE)).toBe(true);
    expect(passaNoFocoDoQuadro('parados', { atualizado_em: em('2026-11-26') }, 'lead', HOJE)).toBe(false);
  });

  it('parado: retorno marcado de hoje em diante tira o card da lista; o vencido não', () => {
    const velho = em('2026-09-01');
    expect(passaNoFocoDoQuadro('parados', { prox_contato: '2026-12-25', atualizado_em: velho }, 'lead', HOJE)).toBe(false);
    expect(passaNoFocoDoQuadro('parados', { prox_contato: '2027-01-10', atualizado_em: velho }, 'lead', HOJE)).toBe(false);
    expect(passaNoFocoDoQuadro('parados', { prox_contato: '2026-12-01', atualizado_em: velho }, 'lead', HOJE)).toBe(true);
  });

  it('parado: sem data de alteração conta da criação; sem nenhuma, não vale como parado', () => {
    expect(passaNoFocoDoQuadro('parados', { criado_em: em('2026-10-01') }, 'lead', HOJE)).toBe(true);
    expect(passaNoFocoDoQuadro('parados', {}, 'lead', HOJE)).toBe(false);
    expect(diasSemMexer({ atualizado_em: 'não é data' }, HOJE)).toBeNull();
  });

  it('card encerrado não entra em foco nenhum; sem foco escolhido, todos passam', () => {
    for (const f of FOCOS_DO_QUADRO) expect(passaNoFocoDoQuadro(f.id, atrasado, 'ganho', HOJE)).toBe(false);
    expect(passaNoFocoDoQuadro('', atrasado, 'perdido', HOJE)).toBe(true);
    expect(passaNoFocoDoQuadro('qualquer', atrasado, 'ganho', HOJE)).toBe(true);
  });
});
