// Serviços de terceiros no visual novo: a visão lembrada, a cor do cartão, os grupos e a escolha da Lista. Dados inventados.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { escolhaAgora, grupoDoItem, gruposDaLista, guardarVisao, guardarVisaoDoCadastro, itensDaLista, servicosDoItem, tomDoCartao, tomDoSelo, visaoDoCadastro, visaoGuardada } from '../../TerceirosVisoes';
import type { SeloDoServico, ServicoDeTerceiro } from '../../TerceirosFluxo';

const guardado = new Map<string, string>();
beforeEach(() => {
  guardado.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => { guardado.set(k, v); } });
});
const servico = (id: string, extra: Partial<ServicoDeTerceiro> = {}) => ({ id, numero: 'TS-' + id, status: 'solicitado', tipo_id: 't1', venda_base: null, prestador_id: null, descricao: 'Inventado', ...extra }) as ServicoDeTerceiro;
const selo = (id: string, familia: SeloDoServico['familia']) => ({ id, familia, rotulo: id }) as SeloDoServico;

describe('a visão lembrada', () => {
  it('sem nada guardado abre no Quadro', () => expect(visaoGuardada()).toBe('quadro'));
  it('quem usava a Lista antiga continua nela, que agora se chama Tabela', () => { guardado.set('acn_terceiros_visao', 'lista'); expect(visaoGuardada()).toBe('tabela'); });
  it('a Agenda antiga segue Agenda, e a escolha nova manda sobre a antiga', () => {
    guardado.set('acn_terceiros_visao', 'agenda'); expect(visaoGuardada()).toBe('agenda');
    guardarVisao('lista'); expect(visaoGuardada()).toBe('lista');
  });
  it('visão que não existe não se guarda nem se abre', () => { guardarVisao('ordens'); expect(guardado.size).toBe(0); guardado.set('acn_terceiros_visao_nova', 'zzz'); expect(visaoGuardada()).toBe('quadro'); });
  it('cada cadastro lembra a sua', () => { guardarVisaoDoCadastro('tipos', 'tabela'); expect([visaoDoCadastro('tipos'), visaoDoCadastro('ordens')]).toEqual(['tabela', 'lista']); });
  it('navegador sem armazenamento abre no Quadro e na lista', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } });
    guardarVisao('lista'); expect([visaoGuardada(), visaoDoCadastro('tipos')]).toEqual(['quadro', 'lista']);
  });
});

describe('as cores', () => {
  it('vermelho só para alerta, e ele ganha do âmbar', () => expect(tomDoCartao([selo('hoje', 'atencao'), selo('atrasado', 'erro')])).toBe('ruim'));
  it('hoje, data desejada passada e ordem montada pintam de âmbar', () => { for (const id of ['hoje', 'desejada_passou', 'ordem_montada']) expect(tomDoCartao([selo(id, 'atencao')])).toBe('atencao'); });
  it('sem prestador e sem data não pintam o cartão', () => expect(tomDoCartao([selo('sem_prestador', 'atencao'), selo('sem_data', 'atencao')])).toBe('neutro'));
  it('o selo de erro é o vermelho', () => expect([tomDoSelo({ familia: 'erro' }), tomDoSelo({ familia: 'ok' })]).toEqual(['ruim', 'bom']));
});

describe('a Lista', () => {
  const venda = { venda_base: 'A9001.2612' };
  const todos = [servico('1', venda), servico('2', venda), servico('3', { status: 'cancelado' }), servico('4', { status: 'realizado', pagamento_situacao: 'pago' } as Partial<ServicoDeTerceiro>)];
  it('leva todos os serviços uma vez só, com os carros da venda juntos', () => {
    const itens = itensDaLista(todos);
    expect(itens.map(c => servicosDoItem(c).map(s => s.id))).toEqual([['1', '2'], ['4'], ['3']]);
    expect(itens.map(grupoDoItem)).toEqual(['solicitado', 'pago', 'cancelado']);
  });
  it('Pago e Cancelado começam recolhidos; Cancelado abre no filtro dele', () => {
    const fechados = (ver?: string) => gruposDaLista(ver).filter(g => g.fechado).map(g => g.id);
    expect(fechados()).toEqual(['pago', 'cancelado']); expect(fechados('cancelados')).toEqual(['pago']); expect(gruposDaLista('', true).some(g => g.fechado)).toBe(false);
  });
  it('o serviço que andou continua escolhido, no cartão em que está agora', () => {
    const [grupo] = itensDaLista(todos), escolha = { chave: grupo.chave, ids: ['1', '2'] };
    expect(escolhaAgora(escolha, itensDaLista(todos))).toBe(grupo.chave);
    const depois = itensDaLista(todos.map(s => ({ ...s, status: s.id === '1' || s.id === '2' ? 'agendado' : s.status }) as ServicoDeTerceiro));
    const nova = depois.find(c => servicosDoItem(c).some(s => s.id === '1'))!.chave;
    expect(nova).not.toBe(grupo.chave); expect(escolhaAgora(escolha, depois)).toBe(nova);
    expect(escolhaAgora(escolha, [], nova)).toBe(nova);   // um filtro o escondeu: segue o que a pessoa via
    expect(escolhaAgora(escolha, [])).toBe(grupo.chave);
  });
  it('sem escolha não há detalhe', () => expect(escolhaAgora(null, itensDaLista(todos), 'x')).toBeNull());
});
