import { describe, expect, it } from 'vitest';
import {
  CATEGORIAS_QUE_CONTAM, chaveDoVeiculo, contaComoBomErrada, diaEmBrasilia, diasEntre, fraseDoCartao, mesesDoRelatorio, noPeriodo, porItem, porPeriodo, porVeiculo, primeiroDia, resumoDoPeriodo,
  somarDias, taxaDeBomCerta, textoDaTaxa, ultimosDias, type OpLiberada,
} from '../../BomCertaDePrimeira';
import type { LinhaDeDevolucao } from '../../Devolucao';
import type { ItemDaDevolucao } from '../../DevolucaoItens';

// tudo com dados inventados; as contas estão feitas à mão nos comentários
const dez = { id: '2026-12', rotulo: 'dez/2026', de: '2026-12-01', ate: '2027-01-01' };
const lib = (opl_id: string, liberada_em: string, veiculo_id: string | null = null, veiculo: string | null = null): OpLiberada => ({ opl_id, opl: opl_id, veiculo_id, veiculo, liberada_em });
const dev = (opl_id: string, criado_em: string, categoria: string | null, extra: Partial<LinhaDeDevolucao> = {}): LinhaDeDevolucao => ({ opl_id, opl: opl_id, destino: 'pcp', origem: 'Almoxarifado', categoria, motivo: 'm', criado_em, ...extra });
const item = (id: string | null, nome: string): ItemDaDevolucao => ({ chave: id ? `id:${id}` : `txt:${nome.toLowerCase()}`, item_id: id, nome, codigo: null });

describe('PCP 3.5 — dias e períodos', () => {
  it('o dia de Brasília, não o de Londres', () => {
    expect(diaEmBrasilia('2026-12-01T02:00:00Z')).toBe('2026-11-30');   // 23h do dia 30 em Brasília
    expect(diaEmBrasilia('2026-12-01T03:00:00Z')).toBe('2026-12-01');
    expect(diaEmBrasilia('2027-01-01T02:00:00Z')).toBe('2026-12-31');
    expect(diaEmBrasilia('')).toBe('');
    expect(diaEmBrasilia('não é data')).toBe('');
  });
  it('somar dias atravessa mês e ano', () => {
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(somarDias('lixo', 1)).toBe('');
    expect(diasEntre('2026-11-24', '2026-12-23')).toBe(29);
    expect(diasEntre('x', '2026-12-23')).toBe(0);
  });
  it('os últimos 30 dias contam hoje: de hoje − 29 até hoje', () => {
    expect(ultimosDias('2026-12-23', 30)).toEqual({ id: 'ult30', rotulo: 'Últimos 30 dias', de: '2026-11-24', ate: '2026-12-24' });
  });
  it('os meses: o corrente vai até hoje, os outros inteiros, e virar o ano funciona', () => {
    expect(mesesDoRelatorio('2026-12-23', 3).map((m) => [m.id, m.de, m.ate])).toEqual([
      ['2026-12', '2026-12-01', '2026-12-24'], ['2026-11', '2026-11-01', '2026-12-01'], ['2026-10', '2026-10-01', '2026-11-01'],
    ]);
    expect(mesesDoRelatorio('2027-01-10', 2).map((m) => [m.id, m.de, m.ate])).toEqual([['2027-01', '2027-01-01', '2027-01-11'], ['2026-12', '2026-12-01', '2027-01-01']]);
    expect(mesesDoRelatorio('2026-12-23', 1)[0].rotulo).toBe('dez/2026 (até hoje)');
    expect(mesesDoRelatorio('lixo', 3)).toEqual([]);
  });
  it('o período inclui o primeiro dia e NÃO inclui o último', () => {
    expect(noPeriodo('2026-12-01', dez)).toBe(true);
    expect(noPeriodo('2026-12-31', dez)).toBe(true);
    expect(noPeriodo('2027-01-01', dez)).toBe(false);
    expect(noPeriodo('2026-11-30', dez)).toBe(false);
    expect(noPeriodo('', dez)).toBe(false);
    expect(primeiroDia(mesesDoRelatorio('2026-12-23', 6))).toBe('2026-07-01');
  });
});

describe('PCP 3.5 — o que conta como BOM errada', () => {
  it('só os erros da lista; sem categoria (de antes de 15/12) também conta', () => {
    for (const c of ['quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'peca_nao_instala', 'outro', null, '']) expect(contaComoBomErrada({ destino: 'pcp', categoria: c })).toBe(true);
    for (const c of ['venda', 'radio_telecom', 'carro_nao_chegou', 'pcp_corrigiu', 'categoria_nova_que_ninguem_conhece']) expect(contaComoBomErrada({ destino: 'pcp', categoria: c })).toBe(false);
    expect(CATEGORIAS_QUE_CONTAM).toHaveLength(7);
  });
  it('a devolução ao Comercial nunca conta', () => {
    expect(contaComoBomErrada({ destino: 'comercial', categoria: 'outro' })).toBe(false);
    expect(contaComoBomErrada({ categoria: 'outro' })).toBe(true);   // sem destino: a lista antiga do histórico só tinha as ao PCP
  });
});

describe('PCP 3.5 — a taxa', () => {
  it('(liberadas − voltaram) ÷ liberadas, uma casa', () => {
    expect(taxaDeBomCerta(87, 3)).toBe(96.6);   // 84 ÷ 87 = 0,96551…
    expect(taxaDeBomCerta(10, 0)).toBe(100);
    expect(taxaDeBomCerta(4, 1)).toBe(75);
    expect(taxaDeBomCerta(3, 5)).toBe(0);       // nunca negativa
    expect(taxaDeBomCerta(0, 0)).toBeNull();    // sem liberada nenhuma não há taxa
  });
  it('o texto: vírgula brasileira; sem taxa, traço', () => {
    expect(textoDaTaxa(96.6)).toBe('96,6%');
    expect(textoDaTaxa(100)).toBe('100,0%');
    expect(textoDaTaxa(null)).toBe('—');
    expect(fraseDoCartao({ liberadas: 87, voltaram: 3 })).toBe('84 de 87 OPs liberadas não voltaram ao PCP.');
    expect(fraseDoCartao({ liberadas: 0, voltaram: 0 })).toBe('Nenhuma OP foi liberada ao kiting neste período.');
  });
});

describe('PCP 3.5 — o resumo do período (dez/2026)', () => {
  // liberadas em dezembro: A, B, C, D; E foi liberada em 30/11 e voltou em dezembro; F nunca teve liberação medida e voltou em dezembro
  const liberadas = [
    lib('A', '2026-12-02T15:00:00Z'), lib('B', '2026-12-05T15:00:00Z'), lib('C', '2026-12-10T15:00:00Z'), lib('D', '2026-12-20T15:00:00Z'),
    lib('E', '2026-11-30T15:00:00Z'),
  ];
  const devolucoes = [
    dev('A', '2026-12-03T15:00:00Z', 'quantidade'),
    dev('A', '2026-12-04T15:00:00Z', 'item_faltando'),                 // a mesma OP de novo: conta uma vez em "voltaram", duas em "devoluções"
    dev('B', '2026-12-06T15:00:00Z', 'venda'),                         // erro do Comercial: fora da conta
    dev('F', '2026-12-07T15:00:00Z', 'chicote'),
    dev('C', '2026-12-11T15:00:00Z', 'carro_nao_chegou'),              // fora da conta
    dev('D', '2026-12-12T15:00:00Z', null),                            // de antes da categoria: conta, "sem categoria"
    dev('A', '2026-12-08T15:00:00Z', 'pcp_corrigiu'),                  // o PCP puxou: fora da conta
    dev('G', '2026-12-09T15:00:00Z', 'venda_errada', { destino: 'comercial' }),   // outro assunto: nem aparece
    dev('E', '2026-12-02T12:00:00Z', 'outro'),                         // liberada em novembro e voltou em dezembro: entra nas duas pontas
    dev('H', '2026-11-20T15:00:00Z', 'quantidade'),                    // de novembro: não é deste período
  ];
  const r = resumoDoPeriodo(liberadas, devolucoes, dez);
  it('o universo é as liberadas do mês mais as que voltaram nele; a taxa fecha', () => {
    expect(r.liberadas).toBe(6);   // A, B, C, D (liberadas) + E e F (só voltaram) = 6
    expect(r.voltaram).toBe(4);    // A, F, D, E
    expect(r.taxa).toBe(33.3);     // (6 − 4) ÷ 6
  });
  it('as devoluções que contam, por categoria', () => {
    expect(r.devolucoes).toBe(5);  // A×2, F, D, E
    expect(r.porCategoria).toEqual({ quantidade: 1, item_faltando: 1, chicote: 1, outro: 1 });
    expect(r.semCategoria).toBe(1);
  });
  it('o que ficou fora da conta aparece à parte; a devolução ao Comercial nem isso', () => {
    expect(r.foraDaConta).toEqual({ venda: 1, carro_nao_chegou: 1, pcp_corrigiu: 1 });
    expect(r.foraDaContaTotal).toBe(3);
  });
  it('a taxa nunca passa de 100% nem fica negativa, mesmo com OP devolvida sem liberação medida', () => {
    const so = resumoDoPeriodo([], [dev('X', '2026-12-03T15:00:00Z', 'quantidade')], dez);
    expect(so.liberadas).toBe(1); expect(so.voltaram).toBe(1); expect(so.taxa).toBe(0);
  });
  it('período vazio: sem taxa, sem zero inventado', () => {
    const v = resumoDoPeriodo([], [], dez);
    expect(v.taxa).toBeNull(); expect(v.liberadas).toBe(0);
  });
  it('a virada do dia usa o horário de Brasília', () => {
    // 02:00 UTC de 01/12 ainda é 30/11 em Brasília: fora de dezembro; 02:00 UTC de 01/01 é 31/12: dentro
    const fora = resumoDoPeriodo([], [dev('Y', '2026-12-01T02:00:00Z', 'quantidade')], dez);
    const dentro = resumoDoPeriodo([], [dev('Y', '2027-01-01T02:00:00Z', 'quantidade')], dez);
    expect(fora.voltaram).toBe(0); expect(dentro.voltaram).toBe(1);
  });
  it('mês a mês: cada período com a sua conta', () => {
    const nov = { id: '2026-11', rotulo: 'nov/2026', de: '2026-11-01', ate: '2026-12-01' };
    const [a, b] = porPeriodo(liberadas, devolucoes, [dez, nov]);
    expect(a.resumo.liberadas).toBe(6);
    expect(b.resumo.voltaram).toBe(1);        // só H
    expect(b.resumo.liberadas).toBe(2);       // E (liberada em 30/11) e H (voltou em novembro)
    expect(b.resumo.taxa).toBe(50);
  });
});

describe('PCP 3.5 — por veículo', () => {
  const liberadas = [
    lib('O1', '2026-12-02T15:00:00Z', 'vx', 'Hilux'), lib('O2', '2026-12-03T15:00:00Z', 'vx', 'Hilux'), lib('O3', '2026-12-04T15:00:00Z', 'vy', 'Strada'),
    lib('O4', '2026-12-05T15:00:00Z', null, 'RANGER'),
  ];
  const devolucoes = [
    dev('O1', '2026-12-06T15:00:00Z', 'quantidade', { veiculo_id: 'vx', veiculo: 'Hilux' }),
    dev('O2', '2026-12-07T15:00:00Z', 'chicote', { veiculo_id: 'vx', veiculo: 'Hilux' }),
    dev('O5', '2026-12-08T15:00:00Z', 'outro', { veiculo_id: null, veiculo: 'Ranger' }),       // sem id: junta pelo nome, sem maiúscula
    dev('O3', '2026-12-09T15:00:00Z', 'venda', { veiculo_id: 'vy', veiculo: 'Strada' }),       // fora da conta: a Strada continua 100%
    dev('O6', '2026-12-10T15:00:00Z', 'quantidade', { veiculo_id: null, veiculo: null }),
  ];
  const v = porVeiculo(liberadas, devolucoes, dez);
  it('quem mais volta vem primeiro (entre os que voltaram o mesmo tanto, a menor taxa); a taxa é por veículo', () => {
    // o nome mostrado é o da primeira OP vista do grupo: aqui "RANGER", da liberada, e não "Ranger", da devolvida
    expect(v.map((x) => [x.veiculo, x.liberadas, x.voltaram, x.taxa])).toEqual([
      ['Hilux', 2, 2, 0], ['Sem veículo do catálogo', 1, 1, 0], ['RANGER', 2, 1, 50], ['Strada', 1, 0, 100],
    ]);
  });
  it('a categoria de cada um', () => {
    expect(v.find((x) => x.veiculo === 'Hilux')?.porCategoria).toEqual({ quantidade: 1, chicote: 1 });
    expect(v.find((x) => x.veiculo === 'Strada')?.devolucoes).toBe(0);
  });
  it('a chave: cadastro, senão o nome sem maiúscula, senão "sem"', () => {
    expect(chaveDoVeiculo('vx', 'Hilux')).toBe('id:vx');
    expect(chaveDoVeiculo(null, 'RANGER')).toBe('txt:ranger');
    expect(chaveDoVeiculo(null, '  ')).toBe('sem');
  });
});

describe('PCP 3.5 — por item', () => {
  const devolucoes = [
    dev('O1', '2026-12-06T15:00:00Z', 'quantidade', { veiculo: 'Hilux', itens: [item('c', 'Cabo'), item('k', 'Conector')] }),
    dev('O2', '2026-12-07T15:00:00Z', 'item_faltando', { veiculo: 'Strada', itens: [item('c', 'Cabo')] }),
    dev('O3', '2026-12-08T15:00:00Z', 'venda', { veiculo: 'Hilux', itens: [item('c', 'Cabo')] }),      // fora da conta: o item não conta
    dev('O4', '2026-12-09T15:00:00Z', 'outro', { veiculo: 'Hilux' }),                                // sem itens
    dev('O5', '2026-12-10T15:00:00Z', 'chicote', { veiculo: 'Hilux', itens: [] }),                   // lista vazia = sem itens
    dev('O6', '2026-11-10T15:00:00Z', 'quantidade', { itens: [item('c', 'Cabo')] }),                   // de outro mês
  ];
  const r = porItem(devolucoes, dez);
  it('conta as vezes, as OPs e os veículos de cada item', () => {
    expect(r.itens.map((i) => [i.nome, i.vezes, i.ops, i.veiculos])).toEqual([['Cabo', 2, 2, ['Hilux', 'Strada']], ['Conector', 1, 1, ['Hilux']]]);
    expect(r.itens[0].porCategoria).toEqual({ quantidade: 1, item_faltando: 1 });
  });
  it('as devoluções sem item são contadas à parte', () => {
    expect(r.devolucoesComItem).toBe(2);
    expect(r.devolucoesSemItem).toBe(2);
  });
});
