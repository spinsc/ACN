// Prova as regras do PDF dos documentos que chegam (src/FiscalPdf.ts), sem abrir o sistema e sem banco. Só chaves INVENTADAS.
// Rode da raiz: node ferramentas/teste_fiscal/teste_pdf.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(RAIZ + '/FiscalPdf.ts').href);
const E = await import(pathToFileURL(RAIZ + '/FiscalEntrada.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chave = (numero, mod = '55', cnpj = '00000000000191', uf = '42', aamm = '2611') => { const b = uf + aamm + cnpj + mod + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
const blocos = (c) => c.match(/.{4}/g).join(' ');
// o formato pontuado de algumas transportadoras: 42.2611.00.000.000/0001-91-57-001-000.000.010-112.345.678-9
const pontuada = (c) => `${c.slice(0, 2)}.${c.slice(2, 6)}.${c.slice(6, 8)}.${c.slice(8, 11)}.${c.slice(11, 14)}/${c.slice(14, 18)}-${c.slice(18, 20)}-${c.slice(20, 22)}-${c.slice(22, 25)}-${c.slice(25, 28)}.${c.slice(28, 31)}.${c.slice(31, 34)}-${c.slice(34, 37)}.${c.slice(37, 40)}.${c.slice(40, 43)}-${c.slice(43)}`;
const NF = chave(10), NF2 = chave(11), CT = chave(700, '57', '11222333000181'), CT2 = chave(701, '57', '11222333000181');

t('chave em blocos de 4', () => assert.deepEqual(P.chavesNoTexto('CHAVE DE ACESSO\n' + blocos(NF)), [NF]));
t('chave corrida', () => assert.deepEqual(P.chavesNoTexto('x ' + NF + ' y'), [NF]));
t('chave pontuada com barra, como a de algumas transportadoras', () => assert.deepEqual(P.chavesNoTexto(pontuada(CT) + ' ' + pontuada(CT)), [CT]));
t('duas chaves coladas na mesma sequência de dígitos', () => assert.deepEqual(P.chavesNoTexto(NF + ' ' + NF2), [NF, NF2]));
t('chave colada depois de outro número (protocolo)', () => assert.deepEqual(P.chavesNoTexto('342260636552243 ' + NF), [NF]));
t('número comprido que não é chave não vira chave', () => assert.deepEqual(P.chavesNoTexto('34191.79001 01043.510047 91020.150008 5 12340000010000 ' + '1234567890'.repeat(9)), []));
t('dígito verificador errado não vale', () => assert.deepEqual(P.chavesNoTexto(NF.slice(0, 43) + ((Number(NF[43]) + 1) % 10)), []));
t('CNPJ inválido dentro da chave não vale', () => assert.deepEqual(P.chavesNoTexto(chave(10, '55', '11222333000199')), []));
t('CPF (três zeros na frente) vale', () => assert.equal(P.chavePlausivel(chave(10, '55', '00012345678909')), true));
t('estado que não existe, mês 13 e modelo de cupom não valem', () => { assert.equal(P.chavePlausivel(chave(10, '55', '00000000000191', '99')), false); assert.equal(P.chavePlausivel(chave(10, '55', '00000000000191', '42', '2613')), false); assert.equal(P.chavePlausivel(chave(10, '65')), false); });
t('o modelo diz se é nota ou frete', () => { assert.equal(P.tipoDaChave(NF), 'nota'); assert.equal(P.tipoDaChave(CT), 'frete'); assert.equal(P.tipoDaChave(chave(1, '67')), 'frete'); assert.equal(P.tipoDaChave(chave(1, '65')), null); });
t('o DACTE traz as notas transportadas, mas é do frete', () => assert.deepEqual(P.documentosDoPdf([NF, CT, NF2]), { tipo: 'frete', chaves: [CT] }));
t('sem chave não há documento', () => assert.equal(P.documentosDoPdf([]), null));
t('DANFE e DACTE são reconhecidos; boleto que cita a chave não', () => { assert.equal(P.ehDocumentoAuxiliar('DANFE', 'nota'), true); assert.equal(P.ehDocumentoAuxiliar('Documento Auxiliar da\nNota Fiscal Eletrônica', 'nota'), true); assert.equal(P.ehDocumentoAuxiliar('DACTE', 'frete'), true); assert.equal(P.ehDocumentoAuxiliar('BOLETO referente à nota', 'nota'), false); assert.equal(P.ehDocumentoAuxiliar('DANFE', 'frete'), false); });

const cheio = 'x'.repeat(200);
const pdf = (nome, hash, texto) => P.pdfLido(nome, hash, 10, texto);
const danfe = (c, hash = 'h' + c.slice(25, 34)) => pdf('n.pdf', hash, `DANFE ${cheio} ${blocos(c)}`);
const dacte = (cs, notas = [NF], hash = 'd1') => pdf('c.pdf', hash, `DACTE ${cheio} ${cs.map(blocos).join(' x ')} x ${notas.map(blocos).join(' x ')}`);
t('o PDF lido separa o documento das notas citadas', () => { const p = dacte([CT]); assert.deepEqual([p.tipo, p.chaves, p.notasCitadas, p.auxiliar, p.semTexto], ['frete', [CT], [NF], true, false]); });
t('PDF só de imagem fica marcado sem texto e sem chave', () => { const p = pdf('i.pdf', 'z', ''); assert.deepEqual([p.semTexto, p.tipo, p.chaves], [true, null, []]); });

const situacoes = (linhas) => linhas.map(l => l.situacao);
t('documento guardado ou no lote: o PDF vai junto', () => assert.deepEqual(situacoes(P.planoDosPdfs([danfe(NF), danfe(NF2)], new Set([NF]), new Set([NF2]), new Set())), ['vai', 'vai']));
t('sem documento: falta o XML', () => assert.deepEqual(situacoes(P.planoDosPdfs([danfe(NF)], new Set(), new Set(), new Set())), ['sem_documento']));
t('já anexado não vai de novo', () => assert.deepEqual(situacoes(P.planoDosPdfs([danfe(NF, 'h1')], new Set([NF]), new Set(), new Set([`${NF}|h1`]))), ['ja_anexado']));
t('outro arquivo do mesmo documento ainda vai', () => assert.deepEqual(situacoes(P.planoDosPdfs([danfe(NF, 'h2')], new Set([NF]), new Set(), new Set([`${NF}|h1`]))), ['vai']));
t('o mesmo arquivo solto duas vezes conta uma', () => assert.equal(P.planoDosPdfs([danfe(NF, 'h1'), danfe(NF, 'h1')], new Set([NF]), new Set(), new Set()).length, 1));
t('sem chave e o que só cita a chave não são anexados sozinhos', () => { const l = P.planoDosPdfs([pdf('i.pdf', 'z', ''), pdf('b.pdf', 'b', `BOLETO ${cheio} ${blocos(NF)}`)], new Set([NF]), new Set(), new Set()); assert.deepEqual(situacoes(l), ['sem_chave', 'nao_auxiliar']); assert.deepEqual(P.ligacoesDosPdfs(l), []); });
t('boleto que cita a chave de um documento que não temos não é oferecido para registrar', () => assert.deepEqual(P.documentosSoEmPdf(P.planoDosPdfs([pdf('b.pdf', 'b', 'BOLETO ' + cheio + ' ' + blocos(NF))], new Set(), new Set(), new Set())), []));
t('um PDF com dois fretes é ligado só ao que existe', () => { const l = P.planoDosPdfs([dacte([CT, CT2])], new Set([CT]), new Set(), new Set()); assert.deepEqual(P.ligacoesDosPdfs(l), [{ chave: CT, hash: 'd1' }]); assert.deepEqual(P.documentosSoEmPdf(l).map(d => d.chave), [CT2]); });
t('o que já tem o anexo não repete a ligação', () => { const l = P.planoDosPdfs([dacte([CT, CT2])], new Set([CT, CT2]), new Set(), new Set([`${CT}|d1`])); assert.deepEqual(P.ligacoesDosPdfs(l), [{ chave: CT2, hash: 'd1' }]); });
t('documento só em PDF: número, CNPJ e mês saem da chave; um frete só leva as notas', () => { const d = P.documentosSoEmPdf(P.planoDosPdfs([dacte([CT])], new Set(), new Set(), new Set()))[0]; assert.deepEqual([d.tipo, d.numero, d.cnpj, d.mes, d.notasCitadas], ['frete', 700, '11222333000181', '2026-11', [NF]]); });
t('com dois fretes no mesmo PDF nenhuma nota é atribuída', () => assert.deepEqual(P.documentosSoEmPdf(P.planoDosPdfs([dacte([CT, CT2])], new Set(), new Set(), new Set())).map(d => d.notasCitadas), [[], []]));
t('o mesmo documento em dois arquivos aparece uma vez, com os dois', () => { const d = P.documentosSoEmPdf(P.planoDosPdfs([danfe(NF, 'a'), danfe(NF, 'b')], new Set(), new Set(), new Set())); assert.deepEqual([d.length, d[0].hashes], [1, ['a', 'b']]); });

t('a nota registrada só pelo PDF tem situação própria; cancelada vale mais', () => { assert.equal(E.situacaoDaEntrada({ chave: 'a', autorizada: null, so_pdf: true }, new Set()), 'so_pdf'); assert.equal(E.situacaoDaEntrada({ chave: 'a', autorizada: null, so_pdf: true }, new Set(['a'])), 'cancelada'); assert.equal(E.situacaoDaEntrada({ chave: 'a', autorizada: null, so_pdf: false }, new Set()), 'sem_protocolo'); });

console.log(`${ok} conferências passaram.`);
