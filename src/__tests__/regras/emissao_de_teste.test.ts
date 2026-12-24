// As regras da tela "Emissão de teste" (F3, 23/12/2026): o selo de cada situação, a leitura do corpo colado, os números do topo e a frase que a pessoa lê. Dados inventados.
import { describe, it, expect } from 'vitest';
import {
  seloDaEmissao, estaEmAndamento, lerCorpoDaNota, resumoDasEmissoes, emOrdemDeTela, fraseDaRodada, empresasLigadas, LIMITE_DO_CORPO, FRASE_PEDIDO_GUARDADO,
  type SituacaoDaEmissao, type EmpresaDaEmissao,
} from '../../EmissaoDeTesteRegras';
import { fraseDoErroDoEmissor } from '../../EmissorRegras';

describe('seloDaEmissao', () => {
  it('o que deu errado e a pessoa precisa ver é vermelho; autorizada em teste é verde; o que ainda anda só informa', () => {
    expect(seloDaEmissao('autorizada')).toEqual({ rotulo: 'Autorizada (teste)', tom: 'ok' });
    for (const s of ['rejeitada', 'denegada', 'erro'] as SituacaoDaEmissao[]) expect(seloDaEmissao(s).tom, s).toBe('erro');
    expect(seloDaEmissao('processando').tom).toBe('info');
    expect(seloDaEmissao('pedida').tom).toBe('neutro');
    expect(seloDaEmissao('cancelada').tom).toBe('atencao');
  });
  it('situação que a tela não conhece nunca vira verde', () => {
    expect(seloDaEmissao('inventada' as SituacaoDaEmissao)).toEqual({ rotulo: 'Situação desconhecida', tom: 'erro' });
  });
  it('só "pedida" e "processando" ainda andam sozinhas', () => {
    const andam = (['pedida', 'processando', 'autorizada', 'rejeitada', 'denegada', 'cancelada', 'erro'] as SituacaoDaEmissao[]).filter(estaEmAndamento);
    expect(andam).toEqual(['pedida', 'processando']);
  });
});

describe('lerCorpoDaNota', () => {
  it('aceita um objeto JSON preenchido e devolve o objeto, sem mexer em nada', () => {
    const r = lerCorpoDaNota(' {"natureza_operacao":"VENDA TESTE","items":[{"numero_item":1}]} ');
    expect(r).toEqual({ ok: true, corpo: { natureza_operacao: 'VENDA TESTE', items: [{ numero_item: 1 }] } });
  });
  it('recusa vazio, texto que não é JSON, lista, valor solto, null e objeto vazio, cada um com a sua frase', () => {
    const erro = (t: string) => { const r = lerCorpoDaNota(t); return r.ok ? '' : r.erro; };
    expect(erro('')).toContain('Cole o corpo');
    expect(erro('   ')).toContain('Cole o corpo');
    expect(erro('{ torto')).toContain('não é um JSON válido');
    expect(erro('[1,2]')).toContain('objeto JSON');
    expect(erro('"texto"')).toContain('objeto JSON');
    expect(erro('12')).toContain('objeto JSON');
    expect(erro('null')).toContain('objeto JSON');
    expect(erro('{}')).toContain('vazio');
  });
  it('corpo acima de 300 mil caracteres é recusado ANTES de tentar ler (o banco repete a conta)', () => {
    const grande = '{"x":"' + 'a'.repeat(LIMITE_DO_CORPO) + '"}';
    const r = lerCorpoDaNota(grande);
    expect(r.ok).toBe(false); expect(r.ok ? '' : r.erro).toContain('300 mil');
    expect(LIMITE_DO_CORPO).toBe(300000);
  });
  it('texto nulo ou indefinido não derruba a tela', () => {
    expect(lerCorpoDaNota(undefined as unknown as string).ok).toBe(false);
    expect(lerCorpoDaNota(null as unknown as string).ok).toBe(false);
  });
});

describe('resumoDasEmissoes', () => {
  it('conta o que espera, o que deu certo e o que tem problema (cancelada não é problema nem sucesso)', () => {
    const l = (['pedida', 'processando', 'autorizada', 'autorizada', 'rejeitada', 'denegada', 'erro', 'cancelada'] as SituacaoDaEmissao[]).map(situacao => ({ situacao }));
    expect(resumoDasEmissoes(l)).toEqual({ total: 8, emAndamento: 2, autorizadas: 2, comProblema: 3 });
  });
  it('lista vazia dá zeros', () => { expect(resumoDasEmissoes([])).toEqual({ total: 0, emAndamento: 0, autorizadas: 0, comProblema: 0 }); });
});

describe('emOrdemDeTela', () => {
  it('do mais novo para o mais velho, sem mexer na lista de origem; data ilegível vai para o fim', () => {
    const origem = [{ pedida_em: '2026-12-01T10:00:00Z', id: 'a' }, { pedida_em: 'ontem', id: 'x' }, { pedida_em: '2026-12-03T10:00:00Z', id: 'c' }, { pedida_em: '2026-12-02T10:00:00Z', id: 'b' }];
    expect(emOrdemDeTela(origem).map(e => e.id)).toEqual(['c', 'b', 'a', 'x']);
    expect(origem.map(e => e.id)).toEqual(['a', 'x', 'c', 'b']);
  });
});

describe('fraseDaRodada (o "Atualizar agora")', () => {
  it('função ainda não publicada (404) avisa com calma; sem permissão (403) é vermelho', () => {
    expect(fraseDaRodada(null, 404)).toMatchObject({ tom: 'atencao' });
    expect(fraseDaRodada(null, 404).texto).toContain('ainda não foi publicado');
    expect(fraseDaRodada(null, 403)).toEqual({ tom: 'erro', texto: 'Você não tem permissão para a emissão de teste.' });
  });
  it('sem resposta é falha; erro da função aparece; rodada com erro dentro (ok falso) é vermelha e leva o resumo', () => {
    expect(fraseDaRodada(null).tom).toBe('erro');
    expect(fraseDaRodada({ erro: 'banco fora' })).toEqual({ tom: 'erro', texto: 'Falha ao falar com o emissor: banco fora' });
    const r = fraseDaRodada({ ok: false, erro: null, resumo: 'O emissor recusou o token desta empresa.' });
    expect(r.tom).toBe('erro'); expect(r.texto).toContain('recusou o token');
  });
  it('rodada parcial é atenção, e a boa diz o resumo; nunca devolve texto vazio', () => {
    expect(fraseDaRodada({ ok: true, parcial: true, resumo: 'Emissão de teste: 2 enviada(s), rodada parcial.' }).tom).toBe('atencao');
    expect(fraseDaRodada({ ok: true, resumo: 'Emissão de teste: 1 autorizada(s).' })).toEqual({ tom: 'ok', texto: 'Emissão de teste: 1 autorizada(s).' });
    expect(fraseDaRodada({ ok: true }).texto).toBe('Atualizado.');
  });
});

describe('empresas e frases', () => {
  it('só as empresas com a emissão de teste ligada aparecem na janela de pedir', () => {
    const e: EmpresaDaEmissao[] = [{ empresa: 'ACN', emissao_teste: true, atualizado_em: 'x' }, { empresa: 'DETECH', emissao_teste: false, atualizado_em: 'x' }];
    expect(empresasLigadas(e).map(x => x.empresa)).toEqual(['ACN']);
    expect(empresasLigadas([])).toEqual([]);
  });
  it('a frase do pedido guardado diz que o pedido não se perde', () => { expect(FRASE_PEDIDO_GUARDADO).toContain('foi guardado'); });
  it('o erro FX do banco vira a frase em português, sem o código (e só o FE003 manda reler)', () => {
    expect(fraseDoErroDoEmissor({ message: 'FX003: A emissão de teste desta empresa está desligada.' })).toEqual({ texto: 'A emissão de teste desta empresa está desligada.', reler: false });
    expect(fraseDoErroDoEmissor({ message: 'FX006: Já há 20 emissões desta empresa esperando o emissor. Espere terminarem.' }).texto).toContain('20 emissões');
    expect(fraseDoErroDoEmissor({ message: 'FE003: Outra pessoa mudou a configuração.' }).reler).toBe(true);
  });
});
