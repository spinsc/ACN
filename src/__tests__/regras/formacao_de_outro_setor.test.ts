// Etapa 17, onda 6e (25/12/2026): cada pessoa só vê as formações de preços que a regra permite, e a tela nunca chama de "sem formação" a que é de outro setor.
// Quem vê o quê é provado no banco (ferramentas/teste_formacao_setor/teste_banco.mjs); aqui ficam as contas da tela. Tudo inventado.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data: unknown; error: { message: string } | null };
const respostas: Record<string, Resposta> = {};
const funcoes: { nome: string; args: Record<string, unknown> }[] = [];
vi.mock('../../banco', () => {
  const pedido = (tabela: string) => {
    let faixa: [number, number] = [0, 999];
    const passo: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'order', 'or', 'not']) passo[m] = () => passo;
    let so: string[] | null = null;
    passo.in = (_: string, ids: string[]) => { so = ids; return passo; };
    passo.range = (a: number, b: number) => { faixa = [a, b]; return passo; };
    passo.then = (ok: (r: Resposta) => unknown) => {
      const r = respostas[tabela] ?? { data: [], error: null }; const l = (r.data as { id?: string }[] | null) || [];
      return Promise.resolve({ data: r.error ? null : (so ? l.filter(x => !x.id || so!.includes(x.id)) : l).slice(faixa[0], faixa[1] + 1), error: r.error }).then(ok);
    };
    return passo;
  };
  const banco = { from: pedido, rpc: (nome: string, args: Record<string, unknown>) => { funcoes.push({ nome, args }); return Promise.resolve(respostas[nome] ?? { data: [], error: null }); } };
  return new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : banco), has: () => true, getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true, value: banco }) });
});

import { idsQueNaoVieram, TEXTO_DE_OUTRO_SETOR } from '../../FormacaoFamilia';
import { carregarMarkupPorProcesso, faixaDoProcesso, OPCOES_FAIXA_MARKUP } from '../../MarkupTermometro';
import { formacaoDaLicitacao } from '../../FormacaoDaLicitacao';

beforeEach(() => { for (const k of Object.keys(respostas)) delete respostas[k]; funcoes.length = 0; });
const itens = (markup: number) => [{ tipo_calculo: 'CUSTO', custo_unit: 100, qt: 1, markup_pct: markup }];

describe('as formações que o banco não entregou', () => {
  it('conta cada uma uma vez e ignora as que vieram', () => {
    expect(idsQueNaoVieram(['a', 'b', 'b', 'c'], [{ id: 'a' }])).toEqual(['b', 'c']);
    expect(idsQueNaoVieram(['a'], [{ id: 'a' }, { id: 'z' }])).toEqual([]);
    expect(idsQueNaoVieram([], [])).toEqual([]);
  });
  it('o texto diz que existe e não fala em valor', () => { expect(TEXTO_DE_OUTRO_SETOR).toMatch(/^Tem formação de preços, de outro setor/); expect(TEXTO_DE_OUTRO_SETOR).not.toMatch(/R\$|%/); });
});

describe('o selo e o filtro de markup', () => {
  it('ligada e não entregue é "de outro setor", nunca "Sem cotação"', async () => {
    respostas.cotacoes_precos_vinculos = { data: [{ cotacao_id: 'f1', processo_id: 'card1' }, { cotacao_id: 'f2', processo_id: 'card2' }], error: null };
    respostas.cotacoes_precos = { data: [{ id: 'f1', itens: itens(80), versao: 1 }], error: null };
    const { mapa, erro } = await carregarMarkupPorProcesso('crm');
    expect(erro).toBe('');
    expect(mapa.card2).toEqual({ pct: null, outroSetor: true });
    expect(faixaDoProcesso(mapa.card2)).toBe('outro_setor');
    expect(faixaDoProcesso(undefined)).toBe('neutro');
    expect(mapa.card1.outroSetor).toBeUndefined();
    expect(mapa.card1.pct).toBeCloseTo(80, 5);
    expect(faixaDoProcesso(mapa.card1)).toBe('amarelo');
  });
  it('com uma que a pessoa vê e outra que não, em qualquer ordem, vale a que ela vê', async () => {
    respostas.cotacoes_precos = { data: [{ id: 'minha', itens: itens(100), versao: 1 }], error: null };
    for (const ordem of [['alheia', 'minha'], ['minha', 'alheia']]) {
      respostas.cotacoes_precos_vinculos = { data: ordem.map(cotacao_id => ({ cotacao_id, processo_id: 'lic1' })), error: null };
      const { mapa } = await carregarMarkupPorProcesso('licitacao');
      expect(mapa.lic1.pct).toBeCloseTo(100, 5); expect(mapa.lic1.outroSetor).toBeUndefined();
    }
  });
  it('leitura recusada é erro, não "de outro setor"', async () => {
    respostas.cotacoes_precos_vinculos = { data: [{ cotacao_id: 'f1', processo_id: 'card1' }], error: null };
    respostas.cotacoes_precos = { data: null, error: { message: 'recusada' } };
    const r = await carregarMarkupPorProcesso('crm');
    expect(r.erro).toMatch(/recusada/); expect(r.mapa).toEqual({});
  });
  it('o filtro oferece a faixa "De outro setor ou reservada"', () => { expect(OPCOES_FAIXA_MARKUP.map(o => o.id)).toContain('outro_setor'); });
});

describe('a formação da licitação vem pela função sem preço', () => {
  const f = (id: string, extra = {}) => ({ id, nome: id, versao: 1, status: 'rascunho', vencedora: false, criado_em: '2026-12-01', itens: [{ produto: 'BARRA', qt: 2 }], parametros_globais: { lote_por_grupo: { a: 3 } }, por_vinculo: true, ...extra });
  it('escolhe a oficial; sem ela, a finalizada; senão a primeira', async () => {
    respostas.formacao_itens_da_venda = { data: [f('nova'), f('final', { status: 'finalizada' }), f('oficial', { vencedora: true })], error: null };
    expect((await formacaoDaLicitacao('lic1')).formacao?.id).toBe('oficial');
    expect(funcoes).toEqual([{ nome: 'formacao_itens_da_venda', args: { p_licitacao: 'lic1' } }]);
    respostas.formacao_itens_da_venda = { data: [f('nova'), f('final', { status: 'finalizada' })], error: null };
    expect((await formacaoDaLicitacao('lic1')).formacao?.id).toBe('final');
    respostas.formacao_itens_da_venda = { data: [f('nova'), f('velha')], error: null };
    const { formacao } = await formacaoDaLicitacao('lic1');
    expect(formacao?.id).toBe('nova'); expect(formacao?.itens).toEqual([{ produto: 'BARRA', qt: 2 }]); expect(formacao?.parametros_globais).toEqual({ lote_por_grupo: { a: 3 } });
  });
  it('leitura recusada devolve o erro; sem formação, nulo', async () => {
    respostas.formacao_itens_da_venda = { data: null, error: { message: 'recusada' } };
    expect(await formacaoDaLicitacao('lic1')).toEqual({ formacao: null, erro: { message: 'recusada' } });
    respostas.formacao_itens_da_venda = { data: [], error: null };
    expect(await formacaoDaLicitacao('lic1')).toEqual({ formacao: null, erro: null });
  });
});

describe('quem lê a formação inteira', () => {
  // Quem só precisa do nome, dos itens ou de saber que existe usa as funções sem preço (`formacao_fichas`, `formacao_itens_da_venda`, `formacao_buscar`, `formacao_que_usam_kit`):
  // a tabela devolve vazio, sem erro, a quem não é do setor. Tela nova que leia a tabela tem de tratar isso ("de outro setor") antes de entrar aqui.
  const PODEM = ['AdminPainelPlataformas.tsx', 'CotacoesTab.tsx', 'ExclusaoDeCard.ts', 'ExclusaoDeFormacao.ts', 'FormacaoOrdensCompra.tsx', 'FormacaoPrecosTab.tsx', 'LicitacaoJanela.tsx', 'MarkupTermometro.tsx', 'RelatoriosDeSetores.tsx'];
  it('só as telas conhecidas leem a tabela', () => {
    const fontes = import.meta.glob('../../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    // rascunho (`__Nome.tsx`, fora do git) não é tela do sistema: não derruba a conferência de ninguém
    const achados = Object.entries(fontes).filter(([arq, fonte]) => !/__tests__|\/banco\/|\/__[^/]*$/.test(arq) && /from\(\s*'cotacoes_precos'\s*\)/.test(fonte)).map(([arq]) => arq.split('/').pop());
    expect(achados.sort()).toEqual(PODEM);
  });
});
