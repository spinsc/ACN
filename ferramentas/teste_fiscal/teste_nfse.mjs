// Prova o leitor da nota de serviço (folha em PDF e XML) e as regras (src/FiscalNfse.ts), sem abrir o sistema e sem banco. Só dado INVENTADO.
// Rode da raiz: node ferramentas/teste_fiscal/teste_nfse.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { ACN, DETECH, PRESTADOR, FORA, chaveNfse, folhaV1, folhaV2, xmlNfse, xmlCancelamento, pdfDasLinhas } from './nfse_inventada.mjs';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const X = await import(pathToFileURL(RAIZ + '/FiscalXml.ts').href);
const N = await import(pathToFileURL(RAIZ + '/FiscalNfse.ts').href);
const P = await import(pathToFileURL(RAIZ + '/FiscalPdf.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const EMPRESAS = [{ cnpj: ACN, codigo: 'ACN' }, { cnpj: DETECH, codigo: 'DETECH' }];
const HOJE = '2026-12-08';
const ler = (o) => N.lerDanfse('a.pdf', folhaV2(o));
const doLote = (o) => N.juntarServicos([], [{ hash: 'h1', arquivo: 'a.pdf', nfse: ler(o) }], [])[0];
const regras = (s) => N.conferirServico(s, EMPRESAS, HOJE).map(a => `${a.regra}:${a.nivel}`);

t('a folha v2.0 entrega todos os campos', () => {
  const n = ler();
  assert.deepEqual(n, {
    origem: 'pdf', arquivo: 'a.pdf', chave: chaveNfse(PRESTADOR, 15), numero: '15', emissao: '2026-11-05', competencia: '2026-11-05', situacaoTexto: 'NFS-e Gerada', cancelada: false,
    prestDoc: PRESTADOR, prestNome: 'OFICINA INVENTADA LTDA', prestMunicipio: 'Palhoça / SC', tomaDoc: ACN, tomaNome: 'ACN COMERCIO INVENTADO LTDA',
    codigoServico: '141201', localPrestacao: 'Palhoça / SC', descricao: 'Serviço de pintura de peças conforme pedido inventado.', simples: 'Optante - Microempreendedor Individua...', issRetido: false,
    valorServico: 1234.5, desconto: null, retencaoISS: null, retencaoIRRF: null, retencaoINSS: null, retencaoSociais: null, totalRetencoes: null, valorLiquido: 1234.5,
    informacoes: 'Inf. Cont.: veículo inventado',
  });
});
t('ISS retido: valor do serviço, retenção e líquido separados', () => {
  const n = ler({ valor: 390, liquido: 382.2, iss: 7.8 });
  assert.deepEqual([n.issRetido, n.valorServico, n.retencaoISS, n.totalRetencoes, n.valorLiquido], [true, 390, 7.8, 7.8, 382.2]);
});
t('IRRF, INSS e contribuições retidas', () => {
  const n = ler({ irrf: 15, inss: 110, sociais: 46.5 });
  assert.deepEqual([n.retencaoIRRF, n.retencaoINSS, n.retencaoSociais], [15, 110, 46.5]);
});
t('CNPJ partido em dois pedaços é lido inteiro', () => assert.equal(ler({ partido: true }).prestDoc, PRESTADOR));
t('valor que sai um fio abaixo é lido', () => assert.equal(ler({ abaixo: true }).prestDoc, PRESTADOR));
t('nome que quebra em duas linhas', () => assert.equal(ler({ nomeQuebrado: true }).tomaNome, 'ACN COMERCIO INVENTADO LTDA SEGUNDA LINHA DO NOME'));
t('CPF de quem prestou', () => assert.equal(ler({ prest: '52998224725' }).prestDoc, '52998224725'));
t('o carimbo CANCELADA marca a nota, e não entra nas informações', () => {
  const n = ler({ cancelada: true });
  assert.deepEqual([n.cancelada, n.situacaoTexto, n.informacoes], [true, 'CANCELADA', 'Inf. Cont.: veículo inventado']);
});
t('a palavra cancelada no meio da descrição não cancela', () => assert.equal(ler({ descricao: ['Refazer a película cancelada na visita anterior'] }).cancelada, false));
t('o modelo antigo v1.0', () => {
  const n = N.lerDanfse('v1.pdf', folhaV1({ valor: 5005, inss: 20 }));
  assert.deepEqual([n.numero, n.prestDoc, n.prestNome, n.tomaDoc, n.codigoServico, n.valorServico, n.valorLiquido, n.retencaoINSS, n.issRetido, n.prestMunicipio, n.descricao],
    ['15', PRESTADOR, 'OFICINA INVENTADA LTDA', ACN, '160201', 5005, 5005, 20, false, 'Palhoça - SC', 'SERVIÇO DE ENTREGA INVENTADO']);
});
t('PDF que não é documento de nota de serviço não é lido', () => assert.equal(N.lerDanfse('x.pdf', folhaV2().slice(2)), null));
t('chave com o dígito errado não é lida', () => {
  const k = chaveNfse(PRESTADOR, 15); const errada = k.slice(0, 49) + String((Number(k[49]) + 1) % 10);
  assert.equal(ler({ chave: errada }), null);
  assert.equal(N.chaveDeNfsePlausivel(k), true);
  assert.equal(N.chaveDeNfsePlausivel(chaveNfse(PRESTADOR, 15, '2613')), false);
  assert.equal(N.chaveDeNfsePlausivel(chaveNfse(PRESTADOR, 0)), false);
});
t('os pedaços do PDF viram linhas de cima para baixo e da esquerda para a direita', () => {
  const i = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y] });
  assert.deepEqual(N.emLinhas([i('b', 100, 500), i('c', 10, 400), i('a', 10, 501), i('  ', 5, 300)]), [[{ x: 10, s: 'a' }, { x: 100, s: 'b' }], [{ x: 10, s: 'c' }]]);
});
t('valores da folha: traço e texto não viram zero', () => {
  assert.deepEqual(['R$ 1.234,56', '-', '', 'R$ 0,00', '12,00'].map(N.valorDoDanfse), [1234.56, null, null, 0, null]);
});
t('a chave de 50 dígitos não vira chave de nota de produto', () => {
  const dv = (b) => { let t = 0, p = 2; for (let i = b.length - 1; i >= 0; i--) { t += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = t % 11; return String(r < 2 ? 0 : 11 - r); };
  const base44 = '42' + '2611' + FORA + '55' + '001' + '000000007' + '1' + '12345678';
  const nota44 = base44 + dv(base44);
  assert.deepEqual(P.chavesNoTexto('chave ' + nota44), [nota44]);
  // uma chave de serviço que por acaso começa como uma chave de produto não é lida como produto
  const base50 = nota44 + '00000';
  assert.deepEqual(P.chavesNoTexto('boleto da nota ' + base50 + dv(base50) + ' vencimento'), []);
  // com o dígito errado não é chave de serviço: a de 44 dentro dela continua sendo achada
  assert.deepEqual(P.chavesNoTexto(base50 + String((Number(dv(base50)) + 1) % 10)), [nota44]);
});

t('o XML da nota', () => {
  const x = X.lerArquivoFiscal('n.xml', xmlNfse());
  assert.equal(x.tipo, 'nfse');
  assert.deepEqual([x.chave, x.numero, x.emissao, x.competencia, x.prestDoc, x.prestNome, x.prestMunicipio, x.tomaDoc, x.codigoServico, x.descricao, x.issRetido, x.valorServico, x.valorLiquido, x.retencaoISS, x.totalRetencoes, x.informacoes, x.origem],
    [chaveNfse(PRESTADOR, 15), '15', '2026-11-05', '2026-11-04', PRESTADOR, 'OFICINA INVENTADA LTDA', 'Palhoça / SC', ACN, '141201', 'Pintura & solda inventadas', false, 1234.5, 1234.5, null, null, 'veículo inventado', 'xml']);
  assert.match(x.simples, /Pequeno Porte/);
});
t('XML com ISS retido', () => {
  const x = X.lerArquivoFiscal('n.xml', xmlNfse({ retido: '2' }));
  assert.deepEqual([x.issRetido, x.retencaoISS, x.totalRetencoes, x.valorLiquido], [true, 30, 30, 1204.5]);
});
t('o XML de cancelamento; outro evento não cancela', () => {
  const k = chaveNfse(PRESTADOR, 15);
  const e = X.lerArquivoFiscal('c.xml', xmlCancelamento(k));
  assert.deepEqual([e.tipo, e.chave, e.texto], ['nfse_evento', k, 'emitida com erro']);
  assert.equal(X.lerArquivoFiscal('c.xml', xmlCancelamento(k, 'e105102')).tipo, 'nfse_evento');
  assert.equal(X.lerArquivoFiscal('c.xml', xmlCancelamento(k, 'e101103')).tipo, 'outro');
});
t('o XML manda nos dados; o PDF carimbado e o evento cancelam', () => {
  const x = { ...X.lerArquivoFiscal('n.xml', xmlNfse()), xml: '<x/>' };
  const pdf = (o, hash) => ({ hash, arquivo: hash + '.pdf', nfse: ler(o) });
  let [s] = N.juntarServicos([x, x], [pdf({ valor: 1 }, 'h1'), pdf({ cancelada: true }, 'h2'), pdf({}, 'h1')], []);
  assert.deepEqual([s.nota.origem, s.nota.valorServico, s.xml, s.cancelada, s.hashes], ['xml', 1234.5, '<x/>', true, ['h1', 'h2']]);
  [s] = N.juntarServicos([x], [], [{ chave: x.chave }]);
  assert.equal(s.cancelada, true);
  assert.equal(N.juntarServicos([], [pdf({}, 'h1'), pdf({ numero: 16 }, 'h3')], []).length, 2);
  assert.equal(N.juntarServicos([], [pdf({}, 'h1')], [])[0].cancelada, false);
  assert.equal(N.juntarServicos([], [pdf({ cancelada: true }, 'h1')], [])[0].cancelada, true);
});

t('nota boa não tem achado', () => assert.deepEqual(regras(doLote()), []));
t('barra: de outra empresa, nota que nós emitimos e dado faltando', () => {
  assert.deepEqual(regras(doLote({ toma: FORA })), ['S02:bloqueia']);
  const nossa = N.conferirServico(doLote({ toma: FORA, prest: ACN }), EMPRESAS, HOJE)[0];
  assert.match(nossa.texto, /NÓS emitimos/);
  assert.deepEqual(regras({ ...doLote(), nota: { ...ler(), prestNome: ' ' } }), ['S03:bloqueia']);
  assert.deepEqual(regras({ ...doLote(), nota: { ...ler(), prestDoc: '123' } }), ['S03:bloqueia']);
  assert.deepEqual(regras({ ...doLote(), nota: { ...ler(), numero: '' } }), ['S03:bloqueia']);
  assert.deepEqual(regras({ ...doLote(), nota: { ...ler(), chave: '1'.repeat(50) } }), ['S01:bloqueia']);
});
t('alerta: sem valor, cancelada, retenção e data no futuro', () => {
  assert.deepEqual(regras({ ...doLote(), nota: { ...ler(), valorServico: null } }), ['S04:alerta']);
  assert.deepEqual(regras(doLote({ cancelada: true })), ['S05:alerta']);
  assert.deepEqual(regras(doLote({ iss: 7.8 })), ['S06:alerta']);
  assert.deepEqual(regras(doLote({ irrf: 7.8 })), ['S06:alerta']);
  assert.deepEqual(regras(doLote({ emissao: '09/12/2026' })), ['S07:alerta']);
});
t('o registro que vai ao banco', () => {
  const s = doLote({ iss: 7.8, liquido: 1226.7 });
  const r = N.registroDoServico(s, EMPRESAS, N.conferirServico(s, EMPRESAS, HOJE));
  assert.deepEqual([r.chave, r.origem, r.numero, r.tomador_doc, r.prestador_doc, r.prestador_nome, r.emissao_dia, r.iss_retido, r.cancelada, r.regras, r.xml],
    [s.chave, 'pdf', '15', ACN, PRESTADOR, 'OFICINA INVENTADA LTDA', '2026-11-05', true, false, ['S06'], null]);
  assert.deepEqual([r.valores.valor_servico, r.valores.ret_iss, r.valores.valor_liquido, r.valores.descricao], [1234.5, 7.8, 1226.7, 'Serviço de pintura de peças conforme pedido inventado.']);
  const fora = doLote({ toma: FORA });
  assert.equal(N.registroDoServico(fora, EMPRESAS, N.conferirServico(fora, EMPRESAS, HOJE)), null);
  assert.equal(N.registroDoServico(fora, EMPRESAS, []), null);
  const comXml = N.juntarServicos([{ ...X.lerArquivoFiscal('n.xml', xmlNfse()), xml: '<x/>' }], [], [])[0];
  const rx = N.registroDoServico(comXml, EMPRESAS, []);
  assert.deepEqual([rx.origem, rx.xml], ['xml', '<x/>']);
  // cancelada só pelo evento (a folha em si não diz): o banco recebe como cancelada
  const porEvento = N.juntarServicos([], [{ hash: 'h1', arquivo: 'a.pdf', nfse: ler() }], [{ chave: chaveNfse(PRESTADOR, 15) }])[0];
  assert.equal(N.registroDoServico(porEvento, EMPRESAS, []).cancelada, true);
});

const linha = (o) => ({ chave: 'k' + o.numero, numero: o.numero, emissao_dia: '2026-11-05', empresa: 'ACN', prestador_doc: PRESTADOR, prestador_nome: 'Oficina Inventada', cancelada: false, ...o });
const val = (v, extra = {}) => ({ valor_servico: v, total_retencoes: null, ret_iss: null, ret_irrf: null, ret_inss: null, ret_sociais: null, valor_liquido: v, ...extra });
const L = [linha({ numero: 1 }), linha({ numero: 2, prestador_nome: 'Limpeza Inventada', empresa: 'DETECH', emissao_dia: '2026-12-01' }), linha({ numero: 3, cancelada: true }), linha({ numero: 4, prestador_doc: DETECH })];
const V = new Map([['k1', val(100.1)], ['k2', val(200.2, { total_retencoes: 6, valor_liquido: 194.2 })], ['k3', val(999)], ['k4', val(50)]]);
const nums = (f) => N.filtrarServicos(L, { ...N.FILTRO_VAZIO_DO_SERVICO, ...f }, V).map(l => l.numero);
t('filtros da lista', () => {
  assert.deepEqual(nums({}), [1, 2, 3, 4]);
  assert.deepEqual(nums({ empresa: 'DETECH' }), [2]);
  assert.deepEqual(nums({ de: '2026-12-01' }), [2]);
  assert.deepEqual(nums({ ate: '2026-11-30' }), [1, 3, 4]);
  assert.deepEqual(nums({ situacao: 'validas' }), [1, 2, 4]);
  assert.deepEqual(nums({ situacao: 'canceladas' }), [3]);
  assert.deepEqual(nums({ situacao: 'retencao' }), [2]);
  assert.deepEqual(nums({ busca: 'limpeza' }), [2]);
  assert.deepEqual(nums({ busca: '3' }), [3]);
  assert.deepEqual(nums({ busca: '3378' }), [4]);
});
t('somas sem as canceladas e sem o que é entre as duas', () => {
  const r = N.resumoDosServicos(L, V, EMPRESAS, 'todas');
  assert.deepEqual([r.notas, r.canceladas, r.entreNos, r.servico, r.retido, r.liquido], [4, 1, 1, 300.3, 6, 294.3]);
  // olhando uma empresa só, o que veio da outra conta
  assert.equal(N.resumoDosServicos(L, V, EMPRESAS, 'ACN').servico, 350.3);
  assert.deepEqual(N.resumoDosServicos(L, null, EMPRESAS, 'todas').servico, null);
  assert.equal(N.resumoDosServicos([linha({ numero: 9 })], V, EMPRESAS, 'todas').semValor, 1);
});
t('retido: o total manda; sem total, a soma das partes', () => {
  assert.equal(N.retidoDe(val(1, { total_retencoes: 10, ret_iss: 3 })), 10);
  assert.equal(N.retidoDe(val(1, { ret_iss: 3, ret_irrf: 2, ret_inss: 1, ret_sociais: 4 })), 10);
  assert.equal(N.retidoDe(undefined), 0);
});

// o PDF inventado que o teste de tela solta tem de ser lido pela mesma biblioteca do sistema
const pdfjs = await import(pathToFileURL(join(RAIZ, '..', 'node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
const tarefa = pdfjs.getDocument({ data: new Uint8Array(pdfDasLinhas(folhaV2({ cancelada: true }))), verbosity: 0 });
const doc = await tarefa.promise;
const linhas = N.emLinhas((await (await doc.getPage(1)).getTextContent()).items);
await tarefa.destroy();
t('de um PDF de verdade (inventado) até os dados', () => {
  const n = N.lerDanfse('p.pdf', linhas);
  assert.deepEqual([n.numero, n.prestDoc, n.tomaDoc, n.valorServico, n.cancelada, n.descricao], ['15', PRESTADOR, ACN, 1234.5, true, 'Serviço de pintura de peças conforme pedido inventado.']);
});

console.log(`${ok} conferências OK${process.exitCode ? ' (HÁ FALHAS)' : ''}`);
