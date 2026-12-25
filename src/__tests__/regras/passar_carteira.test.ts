// Passar cards e OPs para outra pessoa (Onda 7.3 do PLANO_COMERCIAL.md; D38 a D40). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { cardEmAberto, foraDoQuadro, pessoasComCarteira, cardsDaPessoa, opsDaPessoa, chaveDaPessoa, motivoQueNaoPassa, oQueVai, perguntaDaPassagem, textoDaMencaoDaPassagem, eventoNoHistorico, camposDaOp, SEM_RESPONSAVEL, type CardDaCarteira, type OpDaCarteira, type EtapaDaCarteira } from '../../PassarCarteira';
import { podeReceber } from '../../PassarCarteiraDados';
import { podePassarCarteira } from '../../utils/permissoes';

const etapas: EtapaDaCarteira[] = [
  { id: 'e-lead', tipo: 'lead', funil: 'venda_direta' },
  { id: 'e-ganho', tipo: 'ganho', funil: 'venda_direta' },
  { id: 'e-fat', tipo: 'faturado', funil: 'venda_direta' },
  { id: 'e-perd', tipo: 'perdido', funil: 'venda_direta' },
  { id: 'e-des', tipo: 'desistencia', funil: 'venda_direta' },
  { id: 'e-licit', tipo: null, funil: 'licitacao' },
];
const card = (id: string, responsavel_nome: string | null, estagio_id = 'e-lead'): CardDaCarteira => ({ id, responsavel_nome, estagio_id });
const op = (id: string, responsavel_comercial: string | null, vendedor: string | null = null): OpDaCarteira => ({ id, opl: id, responsavel_comercial, vendedor });

describe('o que entra na passagem', () => {
  it('card em aberto vai; ganho, faturado, perdido e desistência ficam com quem fez', () => {
    expect(cardEmAberto(card('a', 'Ana', 'e-lead'), etapas)).toBe(true);
    for (const e of ['e-ganho', 'e-fat', 'e-perd', 'e-des']) expect(cardEmAberto(card('a', 'Ana', e), etapas)).toBe(false);
  });
  it('card preso em etapa de outro funil vai junto, marcado como fora do quadro', () => {
    expect(cardEmAberto(card('a', 'Ana', 'e-licit'), etapas)).toBe(true);
    expect(foraDoQuadro(card('a', 'Ana', 'e-licit'), etapas)).toBe(true);
    expect(foraDoQuadro(card('a', 'Ana', 'e-lead'), etapas)).toBe(false);
  });
  it('a OP é de quem é o responsável comercial ou o vendedor, com ou sem acento e maiúscula', () => {
    const ops = [op('1', 'ANA ÁVILA'), op('2', 'Beto', 'ana avila'), op('3', 'Beto'), op('4', null)];
    expect(opsDaPessoa(ops, chaveDaPessoa('Ana Avila')).map(o => o.id)).toEqual(['1', '2']);
    expect(opsDaPessoa(ops, SEM_RESPONSAVEL)).toEqual([]);
  });
  it('o histórico diz o que mudou de fato na OP', () => {
    const ana = chaveDaPessoa('Ana');
    expect(camposDaOp(op('1', 'Ana', 'Ana'), ana)).toEqual(['responsavel_comercial', 'vendedor']);
    expect(camposDaOp(op('2', 'Beto', 'Ana'), ana)).toEqual(['vendedor']);
    expect(camposDaOp(op('3', 'Beto'), ana)).toEqual([]);
    expect(eventoNoHistorico('Ana', 'Beto')).toBe('Responsável passou de Ana para Beto (passagem de cards e OPs).');
    expect(eventoNoHistorico('Ana', 'Beto', ['vendedor'])).toBe('Vendedor passou de Ana para Beto (passagem de cards e OPs).');
    expect(eventoNoHistorico('Ana', 'Beto', ['responsavel_comercial'])).toContain('Responsável comercial passou');
    expect(eventoNoHistorico('Ana', 'Beto', ['responsavel_comercial', 'vendedor'])).toContain('Responsável comercial e vendedor passaram');
  });
  it('a lista de origem conta cards e OPs por pessoa; a OP em que a pessoa é os dois conta uma vez; sem responsável no fim', () => {
    const cards = [card('a', 'Beto'), card('b', 'ana'), card('c', 'Ana'), card('d', null), card('e', '')];
    const ops = [op('1', 'Ana', 'Ana'), op('2', 'Ana', 'Beto'), op('3', null)];
    expect(pessoasComCarteira(cards, ops).map(p => [p.nome.toUpperCase(), p.cards, p.ops])).toEqual([['ANA', 2, 2], ['BETO', 1, 1], [SEM_RESPONSAVEL.toUpperCase(), 2, 0]]);
    expect(cardsDaPessoa(cards, chaveDaPessoa('ANA')).map(c => c.id)).toEqual(['b', 'c']);
    expect(cardsDaPessoa(cards, SEM_RESPONSAVEL).map(c => c.id)).toEqual(['d', 'e']);
  });
});

describe('quando pode passar', () => {
  const base = { de: chaveDaPessoa('Ana'), para: 'Beto', nCards: 1, nOps: 0 };
  it('pede origem, destino diferente e pelo menos um marcado', () => {
    expect(motivoQueNaoPassa({ ...base, de: '' })).toContain('de quem');
    expect(motivoQueNaoPassa({ ...base, para: '' })).toContain('para quem');
    expect(motivoQueNaoPassa({ ...base, para: ' ANA ' })).toContain('diferente');
    expect(motivoQueNaoPassa({ ...base, nCards: 0 })).toContain('Marque');
    expect(motivoQueNaoPassa(base)).toBe('');
    expect(motivoQueNaoPassa({ ...base, nCards: 0, nOps: 2 })).toBe('');
  });
  it('os textos dizem o que vai', () => {
    expect(oQueVai(1, 0)).toBe('1 card');
    expect(oQueVai(0, 2)).toBe('2 OPs');
    expect(oQueVai(3, 1)).toBe('3 cards e 1 OP');
    expect(perguntaDaPassagem('Ana', 'Beto', 3, 1)).toContain('3 cards e 1 OP de Ana para Beto?');
    expect(textoDaMencaoDaPassagem('Ana', 1, 0, 'Gerente')).toBe('Gerente passou para você 1 card que era de Ana. Veja no Comercial.');
    expect(textoDaMencaoDaPassagem('Ana', 1, 1, 'Gerente')).toContain('que eram de Ana');
  });
  it('passa só Admin e Gerente Comercial', () => {
    expect(podePassarCarteira({ perfil: 'Admin' })).toBe(true);
    expect(podePassarCarteira({ perfil: 'Gerente Comercial' })).toBe(true);
    expect(podePassarCarteira({ perfil: 'Gerente Produção' })).toBe(false);
    expect(podePassarCarteira({ perfil: 'Comercial' })).toBe(false);
    expect(podePassarCarteira(null)).toBe(false);
  });
  it('recebe quem abre o Comercial, nunca a conta de teste', () => {
    const u = (nome: string, abas_permitidas: unknown) => ({ id: '1', nome, perfil: 'Comercial', abas_permitidas });
    expect(podeReceber(u('Vendedor', ['crm', 'telecom']))).toBe(true);
    expect(podeReceber(u('Sem lista de abas', []))).toBe(true);
    expect(podeReceber(u('Só almoxarifado', ['almoxarifado']))).toBe(false);
    expect(podeReceber(u('ZZTESTE (conta de teste)', []))).toBe(false);
  });
});
