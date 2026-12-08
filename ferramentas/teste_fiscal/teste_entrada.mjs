// Prova as regras puras da entrada de notas (src/FiscalEntrada.ts) e o que o leitor de XML passou a tirar para ela (src/FiscalXml.ts), sem abrir o sistema e sem banco.
// Usa só XML INVENTADO (montado aqui): nenhum XML real entra no repositório. Rode da raiz: node ferramentas/teste_fiscal/teste_entrada.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const X = await import(pathToFileURL(RAIZ + '/FiscalXml.ts').href);
const E = await import(pathToFileURL(RAIZ + '/FiscalEntrada.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const dv = (b43) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = ({ cnpj, serie = 1, numero = 1 }) => { const b = '42' + '2611' + cnpj + '55' + String(serie).padStart(3, '0') + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
const ACN = '73628307000105', DETECH = '33785289000150', FORNECEDOR = '00000000000191', OUTRO = '05481897000136';
const EMPRESAS = [{ cnpj: ACN, codigo: 'ACN' }, { cnpj: DETECH, codigo: 'DETECH' }];
const HOJE = '2026-12-03';

function nota(o = {}) {
  const d = { emit: FORNECEDOR, dest: ACN, serie: 1, numero: 10, prot: '100', modelo: '55', dia: '2026-11-20', parcelas: [['001', '2026-12-20', '150.25'], ['002', '2027-01-20', '150.25']],
    itens: [{ cod: 'P1', desc: 'Item 1', un: 'UN', q: '2.0000', vu: '100.0000000000', v: '200.00', ean: 'SEM GTIN', ipi: '10.00', st: '5.00', frete: '1.00', desc2: '2.00', outro: '3.00', xped: 'PC-1' },
      { cod: 'P2', desc: 'Item 2', un: 'CX', q: '1.0000', vu: '100.50', v: '100.50', ean: '7891234567895' }],
    vNF: '300.50', vProd: '300.50', ...o };
  const chave = d.chave || chaveDe({ cnpj: d.emit, serie: d.serie, numero: d.numero });
  const det = (i, n) => `<det nItem="${n}"><prod><cProd>${i.cod}</cProd><cEAN>${i.ean || 'SEM GTIN'}</cEAN><xProd>${i.desc}</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>${i.un}</uCom>`
    + (i.q === undefined ? '' : `<qCom>${i.q}</qCom>`) + `<vUnCom>${i.vu}</vUnCom>` + (i.v === undefined ? '' : `<vProd>${i.v}</vProd>`) + `<cEANTrib>${i.ean || 'SEM GTIN'}</cEANTrib>`
    + (i.frete ? `<vFrete>${i.frete}</vFrete>` : '') + (i.desc2 ? `<vDesc>${i.desc2}</vDesc>` : '') + (i.outro ? `<vOutro>${i.outro}</vOutro>` : '') + (i.xped ? `<xPed>${i.xped}</xPed>` : '') + `</prod>`
    + `<imposto><ICMS><ICMS10><orig>0</orig><CST>10</CST>${i.st ? `<vICMSST>${i.st}</vICMSST>` : ''}</ICMS10></ICMS>${i.ipi ? `<IPI><IPITrib><CST>00</CST><vIPI>${i.ipi}</vIPI></IPITrib></IPI>` : ''}</imposto></det>`;
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00">`
    + `<ide><mod>${d.modelo}</mod><serie>${d.serie}</serie><nNF>${d.numero}</nNF><dhEmi>${d.dia}T${d.hora || '10:00:00'}-03:00</dhEmi><tpNF>1</tpNF><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${d.emit}</CNPJ><xNome>FORNECEDOR INVENTADO</xNome><enderEmit><UF>SP</UF></enderEmit><IE>123456</IE><CRT>3</CRT></emit>`
    + `<dest><CNPJ>${d.dest}</CNPJ><xNome>DESTINO</xNome></dest>`
    + d.itens.map((i, k) => det(i, k + 1)).join('')
    + `<total><ICMSTot><vProd>${d.vProd}</vProd><vFrete>1.00</vFrete><vDesc>2.00</vDesc><vOutro>3.00</vOutro><vIPI>10.00</vIPI><vST>5.00</vST><vNF>${d.vNF}</vNF></ICMSTot></total>`
    + (d.parcelas.length ? `<cobr><fat><nFat>1</nFat></fat>${d.parcelas.map(([n, v, val]) => `<dup><nDup>${n}</nDup><dVenc>${v}</dVenc><vDup>${val}</vDup></dup>`).join('')}</cobr>` : '')
    + `<infAdic><infCpl>Chassi 9BWZZZ377VT004251</infCpl></infAdic></infNFe></NFe>`
    + (d.prot ? `<protNFe><infProt><cStat>${d.prot}</cStat><chNFe>${chave}</chNFe></infProt></protNFe>` : '') + `</nfeProc>`;
}
const le = (xml) => X.lerArquivoFiscal('a.xml', xml);
const achar = (n, regra) => E.conferirEntrada(n, EMPRESAS, HOJE).find(a => a.regra === regra);

// ── o leitor ampliado ──
const base = le(nota());
t('o leitor lê a nota de entrada', () => { assert.equal(base.tipo, 'nota'); assert.equal(base.emitCnpj, FORNECEDOR); assert.equal(base.destDoc, ACN); });
t('lê quantidade, unidade e valor unitário do item', () => { const i = base.itens[0]; assert.equal(i.unidade, 'UN'); assert.equal(i.quantidade, 2); assert.equal(i.valorUnit, 100); assert.equal(base.itens[1].unidade, 'CX'); });
t('código de barras "SEM GTIN" fica vazio; o verdadeiro é lido', () => { assert.equal(base.itens[0].ean, ''); assert.equal(base.itens[1].ean, '7891234567895'); });
t('lê IPI, ST, frete, desconto, outras despesas e o pedido do fornecedor do item', () => { const i = base.itens[0]; assert.equal(i.vIPI, 10); assert.equal(i.vST, 5); assert.equal(i.vFrete, 1); assert.equal(i.vDesc, 2); assert.equal(i.vOutro, 3); assert.equal(i.xPed, 'PC-1'); });
t('item sem IPI nem ST fica com nulo, nunca com zero', () => { const i = base.itens[1]; assert.equal(i.vIPI, null); assert.equal(i.vST, null); assert.equal(i.vFrete, null); });
t('lê os totais da nota', () => { assert.equal(base.valorNF, 300.5); assert.equal(base.valorProdutos, 300.5); assert.equal(base.valorIPI, 10); assert.equal(base.valorST, 5); assert.equal(base.valorFrete, 1); assert.equal(base.valorDesc, 2); assert.equal(base.valorOutras, 3); });
t('lê as parcelas com vencimento e valor', () => { assert.equal(base.parcelas.length, 2); assert.deepEqual(base.parcelas[0], { n: 1, numero: '001', vencimento: '2026-12-20', valor: 150.25 }); });
t('nota sem cobrança tem lista de parcelas vazia', () => assert.equal(le(nota({ parcelas: [] })).parcelas.length, 0));
t('lê a IE do emitente, o tpNF e o texto livre', () => { assert.equal(base.emitIe, '123456'); assert.equal(base.tpNF, '1'); assert.match(base.infAdic, /9BWZZZ377VT004251/); });
t('quantidade ausente no XML fica nula', () => assert.equal(le(nota({ itens: [{ cod: 'X', desc: 'x', un: 'UN', vu: '1', v: '1' }], vProd: '1', vNF: '1', parcelas: [] })).itens[0].quantidade, null));

// ── destino: qual das nossas empresas ──
t('o CNPJ do destinatário diz a empresa (ACN)', () => assert.equal(E.empresaDoDestino(ACN, EMPRESAS).codigo, 'ACN'));
t('o CNPJ do destinatário diz a empresa (DETECH)', () => assert.equal(E.empresaDoDestino(DETECH, EMPRESAS).codigo, 'DETECH'));
t('CNPJ com pontuação também vale', () => assert.equal(E.empresaDoDestino('73.628.307/0001-05', EMPRESAS).codigo, 'ACN'));
t('CNPJ de fora não é nosso', () => assert.equal(E.empresaDoDestino(OUTRO, EMPRESAS), null));
t('CPF nunca é uma das nossas empresas', () => assert.equal(E.empresaDoDestino('12345678909', EMPRESAS), null));
t('destino vazio não é nosso', () => assert.equal(E.empresaDoDestino('', EMPRESAS), null));

// ── a conferência ──
t('nota certa para a ACN passa sem achado', () => assert.deepEqual(E.conferirEntrada(base, EMPRESAS, HOJE), []));
t('E01: chave com dígito verificador errado bloqueia', () => { const n = { ...base, chave: base.chave.slice(0, 43) + (base.chave[43] === '0' ? '1' : '0') }; assert.equal(achar(n, 'E01').nivel, 'bloqueia'); });
t('E01: chave de 45 dígitos bloqueia mesmo com os 44 primeiros certos', () => assert.equal(achar({ ...base, chave: base.chave + '7' }, 'E01').nivel, 'bloqueia'));
t('E01: chave curta bloqueia', () => assert.equal(achar({ ...base, chave: '123' }, 'E01').nivel, 'bloqueia'));
t('E02: nota para outro CNPJ bloqueia', () => assert.equal(achar(le(nota({ dest: OUTRO })), 'E02').nivel, 'bloqueia'));
t('E02: nota sem destinatário bloqueia', () => assert.equal(achar({ ...base, destDoc: '' }, 'E02').nivel, 'bloqueia'));
t('E03: nota não autorizada (cStat 110) bloqueia', () => assert.equal(achar(le(nota({ prot: '110' })), 'E03').nivel, 'bloqueia'));
t('E03: nota autorizada (100) não bloqueia', () => assert.equal(achar(base, 'E03'), undefined));
t('E04: sem protocolo só alerta', () => { const a = achar(le(nota({ prot: '' })), 'E04'); assert.equal(a.nivel, 'alerta'); assert.equal(achar(le(nota({ prot: '' })), 'E03'), undefined); });
t('E05: modelo diferente de 55 alerta', () => assert.equal(achar(le(nota({ modelo: '65' })), 'E05').nivel, 'alerta'));
t('E06: nota emitida por uma das nossas empresas alerta (entre as duas)', () => assert.equal(achar(le(nota({ emit: DETECH, dest: ACN })), 'E06').nivel, 'alerta'));
t('E07: nota sem itens alerta', () => assert.equal(achar(le(nota({ itens: [], vProd: '0', vNF: '0', parcelas: [] })), 'E07').nivel, 'alerta'));
t('E08: item sem quantidade alerta e diz qual', () => { const a = achar(le(nota({ itens: [{ cod: 'X', desc: 'x', un: 'UN', vu: '1', v: '1' }], vProd: '1', vNF: '1', parcelas: [] })), 'E08'); assert.equal(a.nivel, 'alerta'); assert.match(a.texto, /1/); });
t('E08: item com quantidade zero alerta', () => assert.equal(achar(le(nota({ itens: [{ cod: 'X', desc: 'x', un: 'UN', q: '0', vu: '1', v: '1' }], vProd: '1', vNF: '1', parcelas: [] })), 'E08').nivel, 'alerta'));
t('E09: data de emissão depois de hoje alerta', () => assert.equal(achar(le(nota({ dia: '2026-12-25' })), 'E09').nivel, 'alerta'));
t('E09: emissão de hoje não alerta', () => assert.equal(achar(le(nota({ dia: HOJE })), 'E09'), undefined));
t('E10: soma dos itens diferente do total dos produtos alerta', () => assert.equal(achar(le(nota({ vProd: '999.00' })), 'E10').nivel, 'alerta'));
t('E10: diferença de centavos de arredondamento não alerta', () => assert.equal(achar(le(nota({ vProd: '300.52' })), 'E10'), undefined));
t('E11: soma das parcelas diferente do valor da nota alerta', () => assert.equal(achar(le(nota({ parcelas: [['001', '2026-12-20', '100.00']] })), 'E11').nivel, 'alerta'));
t('E11: nota sem parcelas não alerta', () => assert.equal(achar(le(nota({ parcelas: [] })), 'E11'), undefined));
t('todas as regras têm nome para a tela', () => { for (const r of ['E01', 'E02', 'E03', 'E04', 'E05', 'E06', 'E07', 'E08', 'E09', 'E10', 'E11']) assert.ok(E.NOMES_DAS_REGRAS_DE_ENTRADA[r], r); });

// ── o que vai ao banco ──
const reg = (n = base, achados = E.conferirEntrada(n, EMPRESAS, HOJE)) => E.registroDaEntrada(n, EMPRESAS, achados, '<xml/>');
t('o registro leva a empresa decidida pelo CNPJ do destinatário', () => assert.equal(reg().empresa, 'ACN'));
t('o registro leva cabeçalho, contagens e o XML', () => { const r = reg(); assert.equal(r.chave, base.chave); assert.equal(r.numero, 10); assert.equal(r.qtd_itens, 2); assert.equal(r.qtd_parcelas, 2); assert.equal(r.xml, '<xml/>'); assert.equal(r.emissao_dia, '2026-11-20'); });
t('o dia de emissão às 23h30 de Brasília continua o mesmo dia', () => assert.equal(reg(le(nota({ dia: '2026-11-30', hora: '23:30:00' }))).emissao_dia, '2026-11-30'));
t('o dia de emissão não passa por fuso', () => assert.equal(reg(le(nota({ dia: '2026-11-30' }))).emissao_dia, '2026-11-30'));
t('o dinheiro vai separado, no objeto valores', () => { const r = reg(); assert.equal(r.valores.valor_nf, 300.5); assert.equal(r.valores.valor_ipi, 10); assert.equal('valor_nf' in r, false); });
t('o preço de cada item vai no próprio item', () => { const i = reg().itens[0]; assert.equal(i.valor_unitario, 100); assert.equal(i.valor_total, 200); assert.equal(i.valor_ipi, 10); assert.equal(i.quantidade, 2); assert.equal(i.x_ped, 'PC-1'); });
t('item sem IPI vai com nulo no registro, nunca com zero', () => { const i = reg().itens[1]; assert.equal(i.valor_ipi, null); assert.equal(i.valor_st, null); assert.equal(i.valor_frete, null); });
t('regra repetida entre os achados vai uma vez só', () => assert.deepEqual(reg(base, [{ regra: 'E04', nivel: 'alerta', texto: 'a' }, { regra: 'E04', nivel: 'alerta', texto: 'b' }]).regras, ['E04']));
t('item sem código de barras vai com nulo', () => assert.equal(reg().itens[0].ean, null));
t('as parcelas vão com vencimento e valor', () => { const p = reg().parcelas; assert.equal(p.length, 2); assert.equal(p[1].vencimento, '2027-01-20'); assert.equal(p[1].valor, 150.25); });
t('o registro conta bloqueios e alertas e lista as regras sem repetir', () => { const n = le(nota({ prot: '', dia: '2026-12-25' })); const r = reg(n); assert.equal(r.alertas, 2); assert.equal(r.bloqueios, 0); assert.deepEqual([...r.regras].sort(), ['E04', 'E09']); });
t('o texto livre da nota vai junto', () => assert.match(reg().inf_adicional, /9BWZZZ/));
t('nota para outro CNPJ não gera registro', () => assert.equal(reg(le(nota({ dest: OUTRO }))), null));
t('nota sem XML não gera registro', () => assert.equal(E.registroDaEntrada(base, EMPRESAS, [], ''), null));
t('chave de 3 dígitos não gera registro', () => assert.equal(reg({ ...base, chave: '123' }), null));
t('nota sem número não gera registro', () => assert.equal(reg({ ...base, numero: '' }), null));

// ── a lista ──
const linha = (o) => ({ chave: '1'.repeat(44), empresa: 'ACN', emitente_nome: 'ALFA PEÇAS', emitente_cnpj: '00000000000191', numero: 10, serie: 1, emissao_dia: '2026-11-20', natureza: 'VENDA', autorizada: true, bloqueios: 0, alertas: 0, qtd_itens: 1, qtd_parcelas: 0, ...o });
const A = linha({ chave: 'A'.repeat(44), numero: 1 });
const B = linha({ chave: 'B'.repeat(44), numero: 2, empresa: 'DETECH', emitente_nome: 'BETA ELÉTRICA', emitente_cnpj: '11222333000181', emissao_dia: '2026-11-25' });
const C = linha({ chave: 'C'.repeat(44), numero: 3, autorizada: null, emissao_dia: '2026-12-01' });
const LISTA = [A, B, C];
const SEM = new Set();
const filtro = (o) => ({ ...E.FILTRO_VAZIO_DA_ENTRADA, ...o });
t('situação: com evento de cancelamento vale cancelada', () => assert.equal(E.situacaoDaEntrada(A, new Set([A.chave])), 'cancelada'));
t('situação: sem protocolo', () => assert.equal(E.situacaoDaEntrada(C, SEM), 'sem_protocolo'));
t('situação: cancelada ganha de sem protocolo', () => assert.equal(E.situacaoDaEntrada(C, new Set([C.chave])), 'cancelada'));
t('situação: válida', () => assert.equal(E.situacaoDaEntrada(A, SEM), 'valida'));
t('filtro vazio devolve tudo', () => assert.equal(E.filtrarEntradas(LISTA, filtro({}), SEM).length, 3));
t('filtra por empresa', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ empresa: 'DETECH' }), SEM).map(l => l.numero), [2]));
t('busca o nome sem acento nem maiúscula', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ busca: 'beta eletrica' }), SEM).map(l => l.numero), [2]));
t('busca com acento acha o nome sem acento', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ busca: 'elétrica' }), SEM).map(l => l.numero), [2]));
t('busca pelo CNPJ com pontuação', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ busca: '11.222.333' }), SEM).map(l => l.numero), [2]));
t('busca pelo número da nota', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ busca: '3' }), SEM).map(l => l.numero), [3]));
t('filtra por período (as duas pontas valem)', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ de: '2026-11-25', ate: '2026-12-01' }), SEM).map(l => l.numero), [2, 3]));
t('nota sem data não passa por filtro de período', () => assert.equal(E.filtrarEntradas([linha({ emissao_dia: null })], filtro({ de: '2026-01-01' }), SEM).length, 0));
t('filtra por situação', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ situacao: 'sem_protocolo' }), SEM).map(l => l.numero), [3]));
t('filtra canceladas', () => assert.deepEqual(E.filtrarEntradas(LISTA, filtro({ situacao: 'cancelada' }), new Set([A.chave])).map(l => l.numero), [1]));
t('resumo conta e soma em centavos sem as canceladas', () => {
  const valores = new Map([[A.chave, 0.29], [B.chave, 0.57], [C.chave, 100]]);
  const r = E.resumoDasEntradas(LISTA, new Set([C.chave]), valores);
  assert.equal(r.notas, 3); assert.equal(r.canceladas, 1); assert.equal(r.validas, 2); assert.equal(r.total, 0.86);
});
t('resumo sem permissão de valores devolve total nulo', () => assert.equal(E.resumoDasEntradas(LISTA, SEM, null).total, null));
t('resumo diz quantas válidas estão sem valor', () => assert.equal(E.resumoDasEntradas(LISTA, SEM, new Map([[A.chave, 10]])).semValor, 2));
t('resumo conta bloqueios e alertas sem contar duas vezes', () => { const r = E.resumoDasEntradas([linha({ bloqueios: 1, alertas: 2 }), linha({ alertas: 1 })], SEM, null); assert.equal(r.comBloqueio, 1); assert.equal(r.comAlerta, 1); });
// 08/12/2026: cópia remontada do XML (não é o original assinado): o número do item vem como elemento e o texto vem escapado duas vezes. Com o leitor antigo todo item saía com 0 e o banco recusava.
const remontada = (xml) => xml.replace(/<det nItem="(\d+)">/g, '<det><nItem>$1</nItem>');
t('número do item como elemento é lido', () => assert.deepEqual(le(remontada(nota())).itens.map(i => i.n), [1, 2]));
t('o número dito no arquivo vale, mesmo fora de ordem', () => assert.deepEqual(le(remontada(nota()).replace('<nItem>1</nItem>', '<nItem>7</nItem>')).itens.map(i => i.n), [7, 2]));
t('item sem número nenhum conta pela ordem', () => assert.deepEqual(le(nota().replace(/<det nItem="\d+">/g, '<det>')).itens.map(i => i.n), [1, 2]));
t('número repetido no arquivo nunca chega repetido ao banco', () => assert.deepEqual(le(nota().replace('<det nItem="2">', '<det nItem="1">')).itens.map(i => i.n), [1, 2]));
t('o que vai ao banco não tem dois itens com o mesmo número', () => {
  const n = le(remontada(nota()));
  const r = E.registroDaEntrada(n, EMPRESAS, E.conferirEntrada(n, EMPRESAS, HOJE), 'x');
  assert.equal(new Set(r.itens.map(i => i.n)).size, r.itens.length);
});
t('nome e descrição escapados duas vezes saem limpos', () => {
  const n = le(nota().replace('FORNECEDOR INVENTADO', 'SILVA &amp;amp; SOUZA').replace('<xProd>Item 1</xProd>', '<xProd>PORCA &amp;amp; ARRUELA 1/4&amp;quot;</xProd>'));
  assert.equal(n.emitNome, 'SILVA & SOUZA'); assert.equal(n.itens[0].descricao, 'PORCA & ARRUELA 1/4"');
});

t('próximo vencimento é o primeiro que ainda vem', () => assert.equal(E.proximoVencimento([{ vencimento: '2026-12-20' }, { vencimento: '2026-11-20' }, { vencimento: '2027-01-20' }], '2026-12-03'), '2026-12-20'));
t('se todos passaram, o último', () => assert.equal(E.proximoVencimento([{ vencimento: '2026-10-20' }, { vencimento: '2026-11-20' }], '2026-12-03'), '2026-11-20'));
t('sem parcelas, vazio', () => assert.equal(E.proximoVencimento([], '2026-12-03'), ''));

console.log(`${ok} conferências passaram.`);
