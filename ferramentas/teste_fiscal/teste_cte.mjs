// Prova o leitor do conhecimento de frete (src/FiscalXml.ts) e as regras (src/FiscalCte.ts), sem abrir o sistema e sem banco. Só XML INVENTADO.
// Rode da raiz: node ferramentas/teste_fiscal/teste_cte.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const X = await import(pathToFileURL(RAIZ + '/FiscalXml.ts').href);
const C = await import(pathToFileURL(RAIZ + '/FiscalCte.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero, mod = '57') => { const b = '42' + '2611' + cnpj + mod + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
const ACN = '73628307000105', DETECH = '33785289000150', TRANSP = '00000000000191', FORA = '05481897000136';
const EMPRESAS = [{ cnpj: ACN, codigo: 'ACN' }, { cnpj: DETECH, codigo: 'DETECH' }];
const HOJE = '2026-12-08';
const NFE = chaveDe(FORA, 4321, '55');

function cte(o = {}) {
  const d = { numero: 10, toma: '3', rem: FORA, dest: ACN, prot: '100', tp: '0', valor: '235.61', ...o };
  const chave = d.chave || chaveDe(TRANSP, d.numero);
  const parte = (marca, cnpj, nome) => `<${marca}><CNPJ>${cnpj}</CNPJ><xNome>${nome}</xNome></${marca}>`;
  const toma = d.toma === '4' ? `<toma4><toma>4</toma><CNPJ>${d.toma4}</CNPJ><xNome>PAGADOR DE FORA</xNome></toma4>` : `<toma3><toma>${d.toma}</toma></toma3>`;
  return `<?xml version="1.0"?><cteProc xmlns="http://www.portalfiscal.inf.br/cte"><CTe><infCte Id="CTe${chave}"><ide><CFOP>5353</CFOP><natOp>TRANSPORTE</natOp><mod>57</mod><serie>1</serie><nCT>${d.numero}</nCT><dhEmi>2026-11-06T18:25:47-03:00</dhEmi><tpCTe>${d.tp}</tpCTe>`
    + `<xMunIni>BIGUACU</xMunIni><UFIni>SC</UFIni><xMunFim>PALHOCA</xMunFim><UFFim>SC</UFFim>${toma}</ide><compl><xObs>Obs &amp;amp; volumes</xObs></compl>`
    + `<emit><CNPJ>${TRANSP}</CNPJ><xNome>TRANSPORTADORA INVENTADA</xNome><enderEmit><UF>SC</UF></enderEmit></emit>${parte('rem', d.rem, 'REMETENTE INVENTADO')}${parte('dest', d.dest, 'DESTINATARIO INVENTADO')}`
    + `<vPrest>${d.valor == null ? '' : `<vTPrest>${d.valor}</vTPrest>`}<vRec>200.00</vRec></vPrest><imp><ICMS><ICMS00><CST>00</CST><vICMS>40.05</vICMS></ICMS00></ICMS></imp>`
    + `<infCTeNorm><infCarga><vCarga>1000.50</vCarga></infCarga><infDoc><infNFe><chave>${NFE}</chave></infNFe></infDoc>${d.cobr || ''}</infCTeNorm></infCte></CTe>`
    + (d.prot ? `<protCTe><infProt><chCTe>${chave}</chCTe><cStat>${d.prot}</cStat></infProt></protCTe>` : '') + `</cteProc>`;
}
const le = (xml) => X.lerArquivoFiscal('c.xml', xml);
const regras = (o) => C.conferirCte(le(cte(o)), EMPRESAS, HOJE).map(a => a.regra + ':' + a.nivel);
const achar = (o, r) => C.conferirCte(le(cte(o)), EMPRESAS, HOJE).find(a => a.regra === r);

t('o CT-e é lido como frete, não como nota quebrada', () => { const c = le(cte()); assert.equal(c.tipo, 'cte'); assert.match(c.motivo, /conhecimento de frete/); });
t('cabeçalho: transportadora, número, série, dia, lugares e CFOP', () => { const c = le(cte()); assert.deepEqual([c.emitCnpj, c.emitNome, c.emitUf, c.numero, c.serie, c.modelo, c.cfop, c.origem, c.destino], [TRANSP, 'TRANSPORTADORA INVENTADA', 'SC', '10', '1', '57', '5353', 'BIGUACU/SC', 'PALHOCA/SC']); });
t('dinheiro: prestação, a receber, ICMS e carga', () => { const c = le(cte()); assert.deepEqual([c.valorPrestacao, c.valorReceber, c.valorICMS, c.valorCarga], [235.61, 200, 40.05, 1000.5]); });
t('as notas transportadas vêm pela chave', () => assert.deepEqual(le(cte()).nfeChaves, [NFE]));
t('texto livre escapado duas vezes sai limpo', () => assert.equal(le(cte()).observacao, 'Obs & volumes'));
t('tomador destinatário', () => { const c = le(cte({ toma: '3' })); assert.deepEqual([c.tomadorPapel, c.tomadorDoc], ['destinatario', ACN]); });
t('tomador remetente', () => { const c = le(cte({ toma: '0' })); assert.deepEqual([c.tomadorPapel, c.tomadorDoc, c.tomadorNome], ['remetente', FORA, 'REMETENTE INVENTADO']); });
t('tomador "outro" vem com o CNPJ próprio', () => { const c = le(cte({ toma: '4', toma4: DETECH })); assert.deepEqual([c.tomadorPapel, c.tomadorDoc], ['outro', DETECH]); });
t('as telas de nota continuam recusando o frete com o motivo', () => { const l = X.montarLote([le(cte())]); assert.equal(l.notas.length, 0); assert.match(l.outros[0].motivo, /conhecimento de frete/); });
t('evento de cancelamento do CT-e traz a chave, o motivo e a situação', () => {
  const chave = chaveDe(TRANSP, 10);
  const e = le(`<?xml version="1.0"?><procEventoCTe><eventoCTe><infEvento><chCTe>${chave}</chCTe><dhEvento>2026-11-07T10:00:00-03:00</dhEvento><tpEvento>110111</tpEvento><nSeqEvento>1</nSeqEvento><detEvento><evCancCTe><xJust>Emitido errado</xJust></evCancCTe></detEvento></infEvento></eventoCTe><retEventoCTe><infEvento><cStat>135</cStat></infEvento></retEventoCTe></procEventoCTe>`);
  assert.deepEqual([e.tipo, e.chave, e.tpEvento, e.texto, e.cStat], ['evento', chave, '110111', 'Emitido errado', '135']);
});

t('frete pago por nós e autorizado: nenhum achado', () => assert.deepEqual(regras(), []));
t('a empresa é a do tomador quando ele é nosso', () => assert.deepEqual(C.empresaDoCte(le(cte({ toma: '4', toma4: DETECH })), EMPRESAS), { codigo: 'DETECH', pagoPorNos: true }));
t('tomador de fora: vale o nosso CNPJ que é parte, como não pago por nós', () => assert.deepEqual(C.empresaDoCte(le(cte({ toma: '0' })), EMPRESAS), { codigo: 'ACN', pagoPorNos: false }));
t('não pago por nós só alerta', () => assert.deepEqual(regras({ toma: '0' }), ['C05:alerta']));
t('sem nenhum CNPJ nosso bloqueia', () => assert.equal(achar({ toma: '0', dest: FORA }, 'C02').nivel, 'bloqueia'));
t('chave errada bloqueia', () => { const c = chaveDe(TRANSP, 10); assert.equal(achar({ chave: c.slice(0, 43) + ((Number(c[43]) + 1) % 10) }, 'C01').nivel, 'bloqueia'); });
t('não autorizado bloqueia', () => assert.equal(achar({ prot: '110' }, 'C03').nivel, 'bloqueia'));
t('sem protocolo só alerta', () => assert.deepEqual(regras({ prot: '' }), ['C04:alerta']));
t('sem valor avisa', () => assert.equal(achar({ valor: null }, 'C06').nivel, 'alerta'));
t('valor zero avisa', () => assert.ok(achar({ valor: '0.00' }, 'C06')));
t('complemento ou substituto avisa', () => assert.ok(achar({ tp: '3' }, 'C07')));
t('emissão no futuro avisa, a de hoje não', () => { assert.ok(C.conferirCte(le(cte()), EMPRESAS, '2026-11-05').find(a => a.regra === 'C08')); assert.ok(!C.conferirCte(le(cte()), EMPRESAS, '2026-11-06').find(a => a.regra === 'C08')); });

const reg = (o, xml = 'x') => { const c = le(cte(o)); return C.registroDoCte(c, EMPRESAS, C.conferirCte(c, EMPRESAS, HOJE), xml); };
t('o que vai ao banco: empresa, dia sem fuso, partes, notas e valores', () => { const r = reg(); assert.deepEqual([r.empresa, r.emissao_dia, r.numero, r.serie, r.nfe_chaves.length, r.valores.valor_prestacao, r.alertas, r.bloqueios], ['ACN', '2026-11-06', 10, 1, 1, 235.61, 0, 0]); assert.deepEqual(r.partes, [FORA, ACN]); });
t('valor ausente vai nulo, nunca zero', () => assert.equal(reg({ valor: null }).valores.valor_prestacao, null));
t('o que não é nosso não gera registro', () => assert.equal(reg({ toma: '0', dest: FORA }), null));
t('sem XML não gera registro', () => assert.equal(reg({}, ''), null));

const linha = (o = {}) => ({ chave: 'k1', numero: 10, emissao_dia: '2026-11-06', empresa: 'ACN', pago_por_nos: true, emitente_cnpj: TRANSP, emitente_nome: 'Expresso São João', remetente_nome: 'Plaquimet', destinatario_nome: 'ACN', nfe_chaves: [NFE], autorizada: true, ...o });
const LISTA = [linha(), linha({ chave: 'k2', numero: 11, empresa: 'DETECH', pago_por_nos: false, emitente_nome: 'Arlete', remetente_nome: 'Outra', nfe_chaves: [] }), linha({ chave: 'k3', numero: 12, emitente_nome: 'Aceville' })];
const numeros = (f) => C.filtrarCtes(LISTA, { ...C.FILTRO_VAZIO_DO_CTE, ...f }).map(l => l.numero);
t('filtro vazio devolve tudo', () => assert.deepEqual(numeros({}), [10, 11, 12]));
t('por empresa e por quem paga', () => { assert.deepEqual(numeros({ empresa: 'DETECH' }), [11]); assert.deepEqual(numeros({ pagador: 'nos' }), [10, 12]); assert.deepEqual(numeros({ pagador: 'outros' }), [11]); });
t('busca sem acento pelo nome', () => assert.deepEqual(numeros({ busca: 'sao joao' }), [10]));
t('busca pelo número da nota transportada', () => assert.deepEqual(numeros({ busca: '4321' }), [10, 12]));
t('busca pelo número do frete', () => assert.deepEqual(numeros({ busca: '11' }), [11]));
t('número e CNPJ da nota saem da chave', () => assert.deepEqual(C.notaDaChave(NFE), { numero: 4321, cnpj: FORA }));
t('resumo soma em centavos só o pago por nós e não cancelado', () => { const r = C.resumoDosCtes(LISTA, new Set(['k3']), new Map([['k1', 0.29], ['k2', 100], ['k3', 100]])); assert.deepEqual([r.fretes, r.nossos, r.cancelados, r.total], [3, 1, 1, 0.29]); });
t('quem não vê valores não recebe total', () => assert.equal(C.resumoDosCtes(LISTA, new Set(), null).total, null));
t('resumo diz quantos estão sem valor', () => assert.equal(C.resumoDosCtes(LISTA, new Set(), new Map([['k1', 1]])).semValor, 1));

t('a chave diz se é de frete (57 ou 67) ou de nota (55)', () => { assert.equal(C.ehChaveDeCte(chaveDe(TRANSP, 1)), true); assert.equal(C.ehChaveDeCte(chaveDe(TRANSP, 1, '67')), true); assert.equal(C.ehChaveDeCte(NFE), false); assert.equal(C.ehChaveDeCte(''), false); });
t('a soma de vários fretes fecha nos centavos', () => assert.equal(C.resumoDosCtes([linha(), linha({ chave: 'k2' }), linha({ chave: 'k3' })], new Set(), new Map([['k1', 1.15], ['k2', 1.15], ['k3', 1.15]])).total, 3.45));

// ── P4 das contas a pagar (11/12/2026): as duplicatas da cobrança viram os títulos do frete ──
const COBR = '<cobr><fat><nFat>F1</nFat><vOrig>235.61</vOrig><vLiq>235.61</vLiq></fat><dup><nDup>001</nDup><dVenc>2026-12-20</dVenc><vDup>100.00</vDup></dup><dup><nDup>002</nDup><dVenc>2027-01-20T00:00:00</dVenc><vDup>135.61</vDup></dup></cobr>';
t('P4: o CT-e sem cobrança não traz parcelas', () => assert.deepEqual(le(cte()).parcelas, []));
t('P4: as duplicatas vêm com número, dia (sem hora) e valor', () => assert.deepEqual(le(cte({ cobr: COBR })).parcelas, [
  { n: 1, numero: '001', vencimento: '2026-12-20', valor: 100 }, { n: 2, numero: '002', vencimento: '2027-01-20', valor: 135.61 }]));
t('P4: duplicata com dia ilegível fica sem dia (o banco dá vencimento "a confirmar")', () => assert.equal(le(cte({ cobr: '<cobr><dup><nDup>1</nDup><dVenc>20/12/2026</dVenc><vDup>5</vDup></dup></cobr>' })).parcelas[0].vencimento, ''));
t('P4: o registro leva as parcelas ao banco, sem a de valor zero ou sem valor', () => {
  const r = reg({ cobr: '<cobr><dup><nDup>1</nDup><dVenc>2026-12-20</dVenc><vDup>10.00</vDup></dup><dup><nDup>2</nDup><dVenc>2026-12-21</dVenc><vDup>0</vDup></dup><dup><nDup>3</nDup><dVenc>xx</dVenc></dup><dup><dVenc>xx</dVenc><vDup>7</vDup></dup></cobr>' });
  assert.deepEqual(r.parcelas, [{ numero: '1', vencimento: '2026-12-20', valor: 10 }, { numero: null, vencimento: null, valor: 7 }]);
});
t('P4: o registro guarda só o dia da duplicata e deixa nulo o dia ilegível, mesmo vindo de outra leitura', () => { const x = le(cte()); x.parcelas = [{ numero: '1', vencimento: '2026-12-20T00:00:00', valor: 5 }, { numero: '2', vencimento: '20/12/2026', valor: 6 }]; assert.deepEqual(C.registroDoCte(x, EMPRESAS, [], 'x').parcelas.map(p => p.vencimento), ['2026-12-20', null]); });
t('P4: o CT-e lido sem a lista de parcelas (registrado só pelo PDF) manda a lista vazia', () => { const x = le(cte()); delete x.parcelas; assert.deepEqual(C.registroDoCte(x, EMPRESAS, [], 'x').parcelas, []); });

console.log(`${ok} conferências passaram.`);
