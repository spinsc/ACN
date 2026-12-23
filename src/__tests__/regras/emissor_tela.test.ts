// Regras da tela do emissor de notas (fatia F1, 23/12/2026): onde cada nota da espera cai, o estado de cada empresa e as frases. Dados inventados.
// O banco repete a conta de quem espera ciência e XML em supabase/sql/emissor_recebidas.sql; a posição aqui tem de dar o mesmo resultado.
import { describe, it, expect } from 'vitest';
import {
  posicaoDaNota, esperaDaEmpresa, prontasParaTrazer, quantasProntas, quandoFoi, situacaoDaEmpresa, fraseDoErroDoEmissor, fraseDaLeitura, nomeDoArquivoDaNota,
  ESPERA_VAZIA, type DocDoEmissor, type EmpresaDoEmissor,
} from '../../EmissorRegras';

const AGORA = Date.parse('2026-12-23T15:00:00-03:00');
const doc = (extra: Partial<DocDoEmissor> = {}): DocDoEmissor => ({
  id: 'x', empresa: 'ACN', ambiente: 'producao', chave: '42261100000000000191550010000000011123456781', situacao: 'autorizada', manifestacao: 'nenhuma', estado: 'recebida',
  xml_em: null, ciencia_em: null, ciencia_definitiva: false, ciencia_erro: null, xml_erro: null, ...extra,
});
const empresa = (extra: Partial<EmpresaDoEmissor> = {}): EmpresaDoEmissor => ({
  empresa: 'ACN', ambiente: 'homologacao', receber: false, ciencia_automatica: false, versao_lida: 0, ultima_leitura_em: null, ultima_leitura_ok: null, ultima_leitura_erro: null,
  ultima_leitura_resumo: null, rodando_desde: null, atualizado_em: '2026-12-23T10:00:00Z', ...extra,
});

describe('posicaoDaNota: onde cada nota da espera cai', () => {
  it('autorizada com XML está pronta; com manifestação e sem XML espera o XML; sem manifestação está sem ciência', () => {
    expect(posicaoDaNota(doc({ xml_em: '2026-12-23T10:00:00Z', manifestacao: 'ciencia' }))).toBe('prontas');
    expect(posicaoDaNota(doc({ manifestacao: 'ciencia' }))).toBe('aguardandoXml');
    expect(posicaoDaNota(doc({ manifestacao: 'confirmacao' }))).toBe('aguardandoXml');
    expect(posicaoDaNota(doc())).toBe('semCiencia');
  });
  it('a ciência recusada de vez é à parte (não dá para resolver esperando)', () => {
    expect(posicaoDaNota(doc({ ciencia_definitiva: true }))).toBe('recusadas');
  });
  it('cancelada, denegada e sem situação ficam registradas sem XML', () => {
    for (const situacao of ['cancelada', 'denegada', null]) expect(posicaoDaNota(doc({ situacao }))).toBe('semXmlPorSituacao');
  });
  it('a de outro destinatário e a ilegível têm a sua própria conta, qualquer que seja o resto', () => {
    expect(posicaoDaNota(doc({ estado: 'ignorada', xml_em: '2026-12-23T10:00:00Z' }))).toBe('deOutroDestinatario');
    expect(posicaoDaNota(doc({ estado: 'ilegivel', situacao: null }))).toBe('ilegiveis');
  });
});

describe('a espera de cada empresa e o que o botão leva', () => {
  const docs = [
    doc({ id: '1', xml_em: 'x', manifestacao: 'ciencia' }),
    doc({ id: '2', xml_em: 'x', manifestacao: 'ciencia', empresa: 'DETECH' }),
    doc({ id: '3' }),
    doc({ id: '4', manifestacao: 'ciencia' }),
    doc({ id: '5', ambiente: 'homologacao', xml_em: 'x', manifestacao: 'ciencia' }),
    doc({ id: '6', situacao: 'cancelada' }),
  ];
  it('conta por empresa e por ambiente, sem misturar', () => {
    expect(esperaDaEmpresa(docs, 'ACN', 'producao')).toEqual({ ...ESPERA_VAZIA, prontas: 1, semCiencia: 1, aguardandoXml: 1, semXmlPorSituacao: 1 });
    expect(esperaDaEmpresa(docs, 'DETECH', 'producao')).toEqual({ ...ESPERA_VAZIA, prontas: 1 });
    expect(esperaDaEmpresa(docs, 'ACN', 'homologacao')).toEqual({ ...ESPERA_VAZIA, prontas: 1 });
    expect(esperaDaEmpresa([], 'ACN', 'producao')).toEqual(ESPERA_VAZIA);
  });
  it('o botão leva SÓ nota de produção com XML (a de teste nunca entra nas notas de entrada)', () => {
    expect(prontasParaTrazer(docs).map(d => d.id)).toEqual(['1', '2']);
    expect(quantasProntas(docs)).toBe(2);
    expect(quantasProntas([doc({ ambiente: 'homologacao', xml_em: 'x', manifestacao: 'ciencia' })])).toBe(0);
  });
  it('o arquivo montado leva a chave no nome', () => {
    expect(nomeDoArquivoDaNota('123')).toBe('123.xml');
  });
});

describe('quandoFoi', () => {
  it('diz minutos, horas ou dias, e data ilegível não vira "agora"', () => {
    expect(quandoFoi('2026-12-23T14:59:40-03:00', AGORA)).toBe('agora há pouco');
    expect(quandoFoi('2026-12-23T14:55:00-03:00', AGORA)).toBe('há 5 minutos');
    expect(quandoFoi('2026-12-23T14:59:00-03:00', AGORA)).toBe('há 1 minuto');
    expect(quandoFoi('2026-12-23T12:00:00-03:00', AGORA)).toBe('há 3 horas');
    expect(quandoFoi('2026-12-20T15:00:00-03:00', AGORA)).toBe('há 3 dias');
    expect(quandoFoi('não é data', AGORA)).toBe('');
    expect(quandoFoi(null, AGORA)).toBe('');
  });
  it('data no futuro não dá número negativo', () => {
    expect(quandoFoi('2026-12-23T16:00:00-03:00', AGORA)).toBe('agora há pouco');
  });
});

describe('situacaoDaEmpresa', () => {
  it('desligada é neutra, e diz quando leu pela última vez', () => {
    expect(situacaoDaEmpresa(empresa(), AGORA)).toMatchObject({ tom: 'neutro', rotulo: 'Desligada', detalhe: 'Ainda não leu nada.' });
    expect(situacaoDaEmpresa(empresa({ ultima_leitura_em: '2026-12-23T12:00:00-03:00' }), AGORA).detalhe).toBe('Última leitura há 3 horas.');
  });
  it('ligada e sem leitura é atenção', () => {
    expect(situacaoDaEmpresa(empresa({ receber: true }), AGORA)).toMatchObject({ tom: 'atencao', rotulo: 'Ligada, ainda sem leitura' });
  });
  it('ligada com leitura boa diz o resumo; com leitura que falhou fica VERMELHA e diz o motivo', () => {
    const boa = situacaoDaEmpresa(empresa({ receber: true, ultima_leitura_ok: true, ultima_leitura_em: '2026-12-23T14:30:00-03:00', ultima_leitura_resumo: 'ACN: 3 nota(s) lida(s).' }), AGORA);
    expect(boa).toMatchObject({ tom: 'ok', rotulo: 'Lendo' }); expect(boa.detalhe).toContain('ACN: 3 nota(s) lida(s).');
    const ruim = situacaoDaEmpresa(empresa({ receber: true, ultima_leitura_ok: false, ultima_leitura_erro: 'O emissor recusou o token desta empresa.', ultima_leitura_em: '2026-12-23T14:30:00-03:00' }), AGORA);
    expect(ruim).toMatchObject({ tom: 'erro', rotulo: 'A última leitura falhou' }); expect(ruim.detalhe).toContain('recusou o token');
  });
  it('rodada em andamento é "lendo agora"; a travada há mais de 10 minutos não conta', () => {
    expect(situacaoDaEmpresa(empresa({ receber: true, rodando_desde: '2026-12-23T14:58:00-03:00' }), AGORA).rotulo).toBe('Lendo agora');
    expect(situacaoDaEmpresa(empresa({ receber: true, rodando_desde: '2026-12-23T14:40:00-03:00' }), AGORA).rotulo).not.toBe('Lendo agora');
  });
  it('a falha aparece mesmo com rodada em andamento antiga, e a desligada nunca fica "lendo"', () => {
    expect(situacaoDaEmpresa(empresa({ receber: false, rodando_desde: '2026-12-23T14:58:00-03:00' }), AGORA).rotulo).toBe('Desligada');
  });
});

describe('as frases de erro', () => {
  it('tira o código do banco e diz se a tela deve ler de novo', () => {
    expect(fraseDoErroDoEmissor({ message: 'FE003: Outra pessoa mudou esta configuração antes. Leia de novo.' })).toEqual({ texto: 'Outra pessoa mudou esta configuração antes. Leia de novo.', reler: true });
    expect(fraseDoErroDoEmissor({ message: 'FE001: Só o Admin muda a configuração do emissor.' })).toEqual({ texto: 'Só o Admin muda a configuração do emissor.', reler: false });
    expect(fraseDoErroDoEmissor({ message: 'FM001: Você não tem permissão para lançar notas de entrada.' }).texto).toBe('Você não tem permissão para lançar notas de entrada.');
  });
  it('permissão negada vira frase, e erro sem texto não vira "nada"', () => {
    expect(fraseDoErroDoEmissor({ message: 'permission denied for table emissor_empresas' }).texto).toBe('Você não tem permissão para fazer isso.');
    expect(fraseDoErroDoEmissor(null).texto).toBe('O banco não respondeu.');
    expect(fraseDoErroDoEmissor('texto solto').texto).toBe('texto solto');
  });
});

describe('fraseDaLeitura', () => {
  it('função ainda não publicada (404) e sem permissão (403) viram frase clara, não erro técnico', () => {
    expect(fraseDaLeitura(null, 404)).toMatchObject({ tom: 'atencao' });
    expect(fraseDaLeitura(null, 404).texto).toContain('ainda não foi publicada');
    expect(fraseDaLeitura(null, 403)).toMatchObject({ tom: 'erro' });
  });
  it('sem resposta, ou com erro, é falha vermelha com a palavra "falha"', () => {
    expect(fraseDaLeitura(null)).toMatchObject({ tom: 'erro' });
    expect(fraseDaLeitura(null).texto).toMatch(/falha/i);
    expect(fraseDaLeitura({ erro: 'tempo esgotado' })).toEqual({ tom: 'erro', texto: 'Falha ao ler as notas do emissor: tempo esgotado' });
  });
  it('nenhuma empresa ligada é atenção; tudo certo é ok; uma que falhou deixa o conjunto vermelho', () => {
    expect(fraseDaLeitura({ resultados: [], aviso: 'Nenhuma empresa está ligada para receber.' })).toEqual({ tom: 'atencao', texto: 'Nenhuma empresa está ligada para receber.' });
    expect(fraseDaLeitura({ resultados: [{ empresa: 'ACN', ok: true, resumo: 'ACN: 2 nota(s) lida(s).' }] })).toEqual({ tom: 'ok', texto: 'ACN: 2 nota(s) lida(s).' });
    const mista = fraseDaLeitura({ resultados: [{ empresa: 'ACN', ok: true, resumo: 'ACN: 2 nota(s) lida(s).' }, { empresa: 'DETECH', ok: false, erro: 'sem token' }] });
    expect(mista.tom).toBe('erro'); expect(mista.texto).toContain('DETECH: sem token'); expect(mista.texto).toMatch(/falha/i);
  });
});
