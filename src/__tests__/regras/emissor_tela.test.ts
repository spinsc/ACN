// Regras da tela do emissor de notas (fatia F1, 23/12/2026): onde cada nota da espera cai, o estado de cada empresa e as frases. Dados inventados.
// O banco repete a conta de quem espera ciência e XML em supabase/sql/emissor_recebidas.sql; a posição aqui tem de dar o mesmo resultado.
import { describe, it, expect } from 'vitest';
import {
  posicaoDaNota, esperaDaEmpresa, prontasParaTrazer, quantasProntas, quandoFoi, situacaoDaEmpresa, fraseDoErroDoEmissor, fraseDaLeitura, nomeDoArquivoDaNota,
  ESPERA_VAZIA, problemasDoEmissor, fraseDaCanceladaTrazida, numeroDaChave, TENTATIVAS_DE_CIENCIA, TENTATIVAS_DE_XML, situacaoDoCertificado, textoDosTiposProntos, avisosDoCertificado, lerValidadeDigitada, diasAteOCertificado, dataBR, FRASE_DA_VALIDADE_INVALIDA, type DocDoEmissor, type EmpresaDoEmissor,
} from '../../EmissorRegras';

const AGORA = Date.parse('2026-12-23T15:00:00-03:00');
const doc = (extra: Partial<DocDoEmissor> = {}): DocDoEmissor => ({
  id: 'x', empresa: 'ACN', ambiente: 'producao', chave: '42261100000000000191550010000000011123456781', situacao: 'autorizada', manifestacao: 'nenhuma', estado: 'recebida',
  xml_em: null, ciencia_em: null, ciencia_definitiva: false, ciencia_erro: null, ciencia_tentativas: 0, xml_erro: null, xml_tentativas: 0, ...extra,
});
const empresa = (extra: Partial<EmpresaDoEmissor> = {}): EmpresaDoEmissor => ({
  empresa: 'ACN', ambiente: 'homologacao', receber: false, ciencia_automatica: false, versao_lida: 0, ultima_leitura_em: null, ultima_leitura_ok: null, ultima_leitura_erro: null,
  ultima_leitura_resumo: null, rodando_desde: null, certificado_valido_ate: null, atualizado_em: '2026-12-23T10:00:00Z', ...extra,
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

// ── F2: a validade do certificado ──
const HOJE = '2026-12-23';
const em = (dias: number): string => new Date(Date.UTC(2026, 11, 23 + dias)).toISOString().slice(0, 10);

describe('diasAteOCertificado e dataBR', () => {
  it('conta dias no calendário, também na virada de mês e de ano, e data que não existe dá nulo', () => {
    expect(diasAteOCertificado('2026-12-23', '2026-12-24')).toBe(1);
    expect(diasAteOCertificado('2026-12-31', '2027-01-01')).toBe(1);
    expect(diasAteOCertificado('2026-12-23', '2027-02-21')).toBe(60);
    expect(diasAteOCertificado('2026-12-23', '2026-12-20')).toBe(-3);
    for (const ruim of ['', null, undefined, '2026-02-31', '2026-13-01', 'amanhã', '23/12/2026']) expect(diasAteOCertificado('2026-12-23', ruim as string)).toBeNull();
    expect(diasAteOCertificado('x', '2026-12-23')).toBeNull();
  });
  it('dataBR vira dia/mês/ano e texto que não é data volta como veio', () => {
    expect(dataBR('2027-03-12')).toBe('12/03/2027');
    expect(dataBR('lixo')).toBe('lixo');
    expect(dataBR(null)).toBe('');
  });
});

describe('situacaoDoCertificado: a mesma régua do aviso do Calendário', () => {
  it('sem data informada é atenção e não afirma que está válido', () => {
    expect(situacaoDoCertificado(null, HOJE)).toMatchObject({ tom: 'atencao', rotulo: 'Validade não informada', dias: null });
    expect(situacaoDoCertificado('', HOJE).tom).toBe('atencao');
  });
  it('data ilegível também é atenção, nunca "válido"', () => {
    expect(situacaoDoCertificado('2026-02-31', HOJE)).toMatchObject({ tom: 'atencao', rotulo: 'Validade ilegível' });
  });
  it('vencido e vence hoje são vermelhos', () => {
    expect(situacaoDoCertificado(em(-1), HOJE)).toMatchObject({ tom: 'erro', rotulo: 'Certificado vencido' });
    expect(situacaoDoCertificado(em(-1), HOJE).detalhe).toContain('há 1 dia).');
    expect(situacaoDoCertificado(em(-10), HOJE).detalhe).toContain('há 10 dias)');
    expect(situacaoDoCertificado(em(0), HOJE)).toMatchObject({ tom: 'erro', rotulo: 'Vence hoje' });
  });
  it('até 30 dias é vermelho, de 31 a 60 é âmbar, acima de 60 é verde', () => {
    expect(situacaoDoCertificado(em(1), HOJE)).toMatchObject({ tom: 'erro', rotulo: 'Vence em 1 dia' });
    expect(situacaoDoCertificado(em(7), HOJE)).toMatchObject({ tom: 'erro', rotulo: 'Vence em 7 dias' });
    expect(situacaoDoCertificado(em(30), HOJE).tom).toBe('erro');
    expect(situacaoDoCertificado(em(31), HOJE)).toMatchObject({ tom: 'atencao', rotulo: 'Vence em 31 dias' });
    expect(situacaoDoCertificado(em(60), HOJE).tom).toBe('atencao');
    expect(situacaoDoCertificado(em(61), HOJE)).toMatchObject({ tom: 'ok', rotulo: 'Válido', dias: 61 });
    expect(situacaoDoCertificado(em(200), HOJE).detalhe).toBe(`Válido até ${dataBR(em(200))} (faltam 200 dias).`);
  });
});

describe('avisosDoCertificado: o topo do painel só diz o que está vermelho', () => {
  it('uma frase por empresa vermelha; verde, âmbar e sem data ficam de fora', () => {
    const lista = [
      { empresa: 'ACN', certificado_valido_ate: em(12) },
      { empresa: 'DETECH', certificado_valido_ate: em(300) },
      { empresa: 'OUTRA', certificado_valido_ate: null },
      { empresa: 'MAIS', certificado_valido_ate: em(45) },
    ];
    const f = avisosDoCertificado(lista, HOJE);
    expect(f).toHaveLength(1);
    expect(f[0]).toContain('Certificado digital da ACN: Vence em 12 dias (');
    expect(avisosDoCertificado([{ empresa: 'ACN', certificado_valido_ate: em(-4) }], HOJE)[0]).toContain('Certificado digital da ACN: Venceu em');
    expect(avisosDoCertificado([], HOJE)).toEqual([]);
  });
});

describe('lerValidadeDigitada: a mesma conta do banco (FE005)', () => {
  it('aceita dia/mês/ano com barra, traço ou ponto, e ano-mês-dia', () => {
    for (const ok of ['12/03/2027', '12-03-2027', '12.03.2027', '2027-03-12', ' 12/03/2027 ', '2/3/2027']) expect(lerValidadeDigitada(ok, HOJE)).toEqual({ ok: true, iso: ok.trim() === '2/3/2027' ? '2027-03-02' : '2027-03-12' });
  });
  it('vazio limpa a validade', () => {
    expect(lerValidadeDigitada('', HOJE)).toEqual({ ok: true, iso: null });
    expect(lerValidadeDigitada('   ', HOJE)).toEqual({ ok: true, iso: null });
  });
  it('data que não existe, texto solto, antes de 2020 e mais de 5 anos à frente são recusados com a frase do banco', () => {
    for (const ruim of ['31/02/2027', '2027-02-30', 'abc', '12/03/27', '1/1/2019', '31/12/2019', '01/01/2099', '2027/03/12', '12 de março']) {
      expect(lerValidadeDigitada(ruim, HOJE), ruim).toEqual({ ok: false, erro: FRASE_DA_VALIDADE_INVALIDA });
    }
  });
  it('o limite de 5 anos é o do banco: 1830 dias passam, 1831 não', () => {
    expect(lerValidadeDigitada(em(1830), HOJE).ok).toBe(true);
    expect(lerValidadeDigitada(em(1831), HOJE).ok).toBe(false);
  });
  it('vencida já pode ser informada (a pessoa corrige uma data errada)', () => {
    expect(lerValidadeDigitada('01/12/2026', HOJE)).toEqual({ ok: true, iso: '2026-12-01' });
  });
});

// ── Revisão independente de 23/12/2026: nota que parou aparece com o motivo ──
describe('notas que desistiram (I1)', () => {
  it('ciência esgotada ou XML esgotado viram "desistidas" (nunca ficam iguais às notas normais)', () => {
    expect(posicaoDaNota(doc({ ciencia_tentativas: TENTATIVAS_DE_CIENCIA }))).toBe('desistidas');
    expect(posicaoDaNota(doc({ ciencia_tentativas: TENTATIVAS_DE_CIENCIA - 1 }))).toBe('semCiencia');
    expect(posicaoDaNota(doc({ manifestacao: 'ciencia', xml_tentativas: TENTATIVAS_DE_XML }))).toBe('desistidas');
    expect(posicaoDaNota(doc({ manifestacao: 'ciencia', xml_tentativas: TENTATIVAS_DE_XML - 1 }))).toBe('aguardandoXml');
  });
  it('a ciência recusada de vez continua em "recusadas", e a nota com XML é pronta mesmo com tentativas gastas', () => {
    expect(posicaoDaNota(doc({ ciencia_definitiva: true, ciencia_tentativas: 9 }))).toBe('recusadas');
    expect(posicaoDaNota(doc({ manifestacao: 'ciencia', xml_em: '2026-12-23T10:00:00Z', xml_tentativas: 30 }))).toBe('prontas');
  });
  it('a espera da empresa conta as desistidas à parte', () => {
    const e = esperaDaEmpresa([doc({ id: 'a', ciencia_tentativas: 3 }), doc({ id: 'b', manifestacao: 'ciencia', xml_tentativas: 24 }), doc({ id: 'c' })], 'ACN', 'producao');
    expect(e).toMatchObject({ desistidas: 2, semCiencia: 1 });
  });
  it('numeroDaChave lê o número da nota na chave (posições 26 a 34) e, se a chave é torta, devolve o começo dela', () => {
    expect(numeroDaChave('42261100000000000191550010000000211123456781')).toBe('21');
    expect(numeroDaChave('abc')).toBe('abc');
  });
  it('problemasDoEmissor lista só as que pararam, cada uma com o motivo que veio do emissor ou da rede', () => {
    const lista = problemasDoEmissor([
      doc({ id: 'ok' }),
      doc({ id: 'r', ciencia_definitiva: true, ciencia_erro: 'O emissor recusou a ciência: não permitido', chave: '42261100000000000191550010000000211123456781' }),
      doc({ id: 'c', ciencia_tentativas: 3, ciencia_erro: 'tempo esgotado' }),
      doc({ id: 'x', manifestacao: 'ciencia', xml_tentativas: 24, xml_erro: 'falha de rede: tempo esgotado' }),
      doc({ id: 'y', manifestacao: 'ciencia', xml_tentativas: 24, xml_erro: null, ambiente: 'homologacao' }),
    ]);
    expect(lista.map(p => p.id)).toEqual(['r', 'c', 'x', 'y']);
    expect(lista[0].frase).toBe('Nota nº 21 (ACN, produção): o emissor recusou a ciência (O emissor recusou a ciência: não permitido).');
    expect(lista[1].frase).toContain('a ciência falhou 3 vezes (tempo esgotado)');
    expect(lista[2].frase).toContain('o XML não chegou depois de 24 tentativas (falha de rede: tempo esgotado)');
    expect(lista[3].frase).toContain('(ACN, teste)'); expect(lista[3].frase).toContain('sem detalhe do emissor');
  });
});

describe('nota já guardada e cancelada depois (I4)', () => {
  it('a frase diz o número, o fornecedor, a data e o que fazer', () => {
    const f = fraseDaCanceladaTrazida({ empresa: 'ACN', chave: '42261100000000000191550010000000211123456781', emitente_nome: 'FORNECEDOR INVENTADO', cancelada_em: '2026-12-11T09:00:00-03:00' });
    expect(f).toBe('A nota nº 21 de FORNECEDOR INVENTADO (ACN), que você já guardou, foi cancelada pelo fornecedor em 11/12/2026. Solte o XML do cancelamento (ou use "Conferir com o SAT") para o título a pagar dela sair.');
  });
  it('sem nome e sem data a frase continua inteira', () => {
    const f = fraseDaCanceladaTrazida({ empresa: 'DETECH', chave: '42261100000000000191550010000000011123456781', emitente_nome: null, cancelada_em: null });
    expect(f).toContain('A nota nº 1 (DETECH)'); expect(f).not.toContain(' em undefined'); expect(f).not.toContain(' de null');
  });
});

describe('frete e nota de serviço (24/12/2026)', () => {
  const chaveNfse = '42119002123456780001990000000000123312612123456789'.slice(0, 50);
  it('não têm ciência: sem XML estão esperando, com XML prontos, e desistem pelas tentativas do XML', () => {
    for (const tipo of ['cte', 'nfse'] as const) {
      expect(posicaoDaNota(doc({ tipo }))).toBe('aguardandoXml');
      expect(posicaoDaNota(doc({ tipo, xml_em: '2026-12-23T10:00:00Z' }))).toBe('prontas');
      expect(posicaoDaNota(doc({ tipo, xml_tentativas: TENTATIVAS_DE_XML }))).toBe('desistidas');
      expect(posicaoDaNota(doc({ tipo, situacao: 'substituida' }))).toBe('semXmlPorSituacao');
    }
    expect(posicaoDaNota(doc({ tipo: 'nfe' }))).toBe('semCiencia');
  });
  it('o número sai da chave: 44 dígitos (nota e frete) e 50 (serviço)', () => {
    expect(numeroDaChave('42261199888777000166570010000000021123456792')).toBe('2');
    expect(numeroDaChave('42119002112345678000199' + '0000000000123' + '2612' + '0000000017')).toBe('123');
  });
  it('o problema e a cancelada dizem que documento é', () => {
    const p = problemasDoEmissor([doc({ tipo: 'cte', xml_tentativas: TENTATIVAS_DE_XML, xml_erro: 'resposta 500' })]);
    expect(p[0].frase).toContain('Frete (CT-e) nº 1');
    expect(p[0].frase).toContain('o XML não chegou');
    const base = { empresa: 'ACN', chave: '42261199888777000166570010000000021123456792', emitente_nome: 'Transportadora X', cancelada_em: '2026-12-20T10:00:00Z' };
    expect(fraseDaCanceladaTrazida({ ...base, tipo: 'cte' })).toContain('O frete (CT-e) nº 2 de Transportadora X');
    expect(fraseDaCanceladaTrazida({ ...base, tipo: 'nfse', chave: chaveNfse })).toContain('visão Serviços (NFS-e)');
    expect(fraseDaCanceladaTrazida(base)).toContain('A nota nº 2');
  });
  it('o que vai no botão além das notas', () => {
    const pronta = (tipo?: 'cte' | 'nfse', extra: Partial<DocDoEmissor> = {}) => doc({ tipo, xml_em: '2026-12-23T10:00:00Z', manifestacao: 'ciencia', ...extra });
    expect(textoDosTiposProntos([pronta()])).toBe('');
    expect(textoDosTiposProntos([pronta('cte')])).toBe('incluindo 1 frete (CT-e)');
    expect(textoDosTiposProntos([pronta('cte'), pronta('nfse'), pronta('nfse'), pronta('nfse', { ambiente: 'homologacao' })])).toBe('incluindo 1 frete (CT-e) e 2 notas de serviço');
  });
});
