// Teste de NAVEGADOR da aba "Notas de entrada" do Fiscal (03/12/2026, E1 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md). TODA gravação é abortada pelo teste (padrão do projeto): só se confere o que
// SERIA gravado. As tabelas novas estão VAZIAS no banco, então a leitura delas é SIMULADA aqui; as empresas (ACN e DETECH) também. Só XML INVENTADO.
// Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE, NODE_PATH com puppeteer-core).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

const ACN = '73628307000105', DETECH = '33785289000150', FORNECEDOR = '00000000000191', OUTRO = '05481897000136';
const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, numero) => { const b = '42' + '2611' + cnpj + '55' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
function nota({ numero = 10, dest = ACN, prot = '100', itens = 2 } = {}) {
  const chave = chaveDe(FORNECEDOR, numero);
  const det = (n) => `<det nItem="${n}"><prod><cProd>P${n}</cProd><cEAN>SEM GTIN</cEAN><xProd>Item ${n}</xProd><NCM>85258929</NCM><CFOP>5102</CFOP><uCom>UN</uCom><qCom>2.0000</qCom><vUnCom>50.0000000000</vUnCom><vProd>100.00</vProd></prod><imposto><ICMS><ICMS00><orig>0</orig><CST>00</CST></ICMS00></ICMS></imposto></det>`;
  const lista = Array.from({ length: itens }, (_, i) => det(i + 1)).join('');
  return `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><mod>55</mod><serie>1</serie><nNF>${numero}</nNF><dhEmi>2026-11-20T10:00:00-03:00</dhEmi><natOp>VENDA</natOp><finNFe>1</finNFe></ide>`
    + `<emit><CNPJ>${FORNECEDOR}</CNPJ><xNome>ALFA PECAS INVENTADA LTDA</xNome><xFant>Alfa Inventada</xFant><enderEmit><xLgr>Rua Inventada</xLgr><nro>100</nro><xBairro>Centro Falso</xBairro><xMun>Cidade Inventada</xMun><UF>SP</UF><CEP>01001000</CEP><fone>1134567890</fone></enderEmit><CRT>3</CRT></emit><dest><CNPJ>${dest}</CNPJ><xNome>DESTINO</xNome></dest>${lista}`
    + `<total><ICMSTot><vProd>${itens * 100}.00</vProd><vNF>${itens * 100}.00</vNF></ICMSTot></total><cobr><dup><nDup>001</nDup><dVenc>2026-12-20</dVenc><vDup>${itens * 100}.00</vDup></dup></cobr></infNFe></NFe>`
    + (prot ? `<protNFe><infProt><cStat>${prot}</cStat><chNFe>${chave}</chNFe></infProt></protNFe>` : '') + `</nfeProc>`;
}

// ── conhecimentos de frete inventados (cena S12, 08/12/2026) ──
const TRANSP = '11222333000181';
const chaveCte = (numero) => { const b = '42' + '2611' + TRANSP + '57' + '001' + String(numero).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
function cte({ numero = 700, dest = ACN, toma = '3', rem = FORNECEDOR } = {}) {
  const chave = chaveCte(numero);
  const parte = (m, c, n) => `<${m}><CNPJ>${c}</CNPJ><xNome>${n}</xNome></${m}>`;
  return `<?xml version="1.0"?><cteProc xmlns="http://www.portalfiscal.inf.br/cte"><CTe><infCte Id="CTe${chave}"><ide><CFOP>5353</CFOP><natOp>TRANSPORTE</natOp><mod>57</mod><serie>1</serie><nCT>${numero}</nCT><dhEmi>2026-11-22T08:00:00-03:00</dhEmi><tpCTe>0</tpCTe><xMunIni>BIGUACU</xMunIni><UFIni>SC</UFIni><xMunFim>PALHOCA</xMunFim><UFFim>SC</UFFim><toma3><toma>${toma}</toma></toma3></ide>`
    + `<emit><CNPJ>${TRANSP}</CNPJ><xNome>TRANSPORTES INVENTADOS</xNome><enderEmit><UF>SC</UF></enderEmit></emit>${parte('rem', rem, 'ALFA PECAS INVENTADA')}${parte('dest', dest, 'DESTINO')}`
    + `<vPrest><vTPrest>235.61</vTPrest><vRec>235.61</vRec></vPrest><imp><ICMS><ICMS00><vICMS>28.27</vICMS></ICMS00></ICMS></imp><infCTeNorm><infCarga><vCarga>200.00</vCarga></infCarga><infDoc><infNFe><chave>${chaveDe(FORNECEDOR, 10)}</chave></infNFe></infDoc></infCTeNorm></infCte></CTe>`
    + `<protCTe><infProt><chCTe>${chave}</chCTe><cStat>100</cStat></infProt></protCTe></cteProc>`;
}
const cancelamentoCte = (numero) => `<?xml version="1.0"?><procEventoCTe><eventoCTe><infEvento><chCTe>${chaveCte(numero)}</chCTe><dhEvento>2026-11-23T10:00:00-03:00</dhEvento><tpEvento>110111</tpEvento><nSeqEvento>1</nSeqEvento><detEvento><evCancCTe><xJust>Emitido errado</xJust></evCancCTe></detEvento></infEvento></eventoCTe><retEventoCTe><infEvento><cStat>135</cStat></infEvento></retEventoCTe></procEventoCTe>`;
const cabCte = (numero, extra = {}) => ({ id: 'cte' + numero, chave: chaveCte(numero), emitente_cnpj: TRANSP, emitente_nome: 'TRANSPORTES INVENTADOS', emitente_uf: 'SC', modelo: '57', serie: 1, numero, emissao_dia: '2026-11-22', tp_cte: '0', natureza: 'TRANSPORTE', cfop: '5353',
  empresa: 'ACN', pago_por_nos: true, tomador_nome: 'ACN', tomador_papel: 'destinatario', remetente_nome: 'ALFA PECAS INVENTADA', destinatario_nome: 'ACN', origem: 'BIGUACU/SC', destino: 'PALHOCA/SC', nfe_chaves: [chaveDe(FORNECEDOR, 10)], autorizada: true, cstat: '100', bloqueios: 0, alertas: 0, regras: [], arquivo: 'c' + numero + '.xml', observacao: 'Volumes 2', ...extra });
let modoFretes = 'vazia';       // 'vazia' | 'cheia' | 'erro'
let modoGravacaoFrete = 'ok';   // 'ok' | 'erro'
const FRETES = [cabCte(700), cabCte(701, { pago_por_nos: false, tomador_nome: 'ALFA PECAS INVENTADA', tomador_papel: 'remetente', nfe_chaves: [chaveDe('05481897000136', 99)] }), cabCte(702)];

// ── PDFs inventados (cena S13, 08/12/2026) ──
const { jsPDF } = require('jspdf');
const emBlocos = (c) => c.match(/.{4}/g).join(' ');
// `linhas` vazio = página sem texto nenhum (o PDF que é só imagem)
const pdfDe = (linhas) => { const d = new jsPDF(); d.setFontSize(9); linhas.forEach((l, i) => d.text(l, 10, 15 + i * 7)); if (!linhas.length) d.rect(20, 20, 60, 40, 'F'); return Buffer.from(d.output('arraybuffer')); };
const ENCHE = 'Documento inventado para o teste automatico, sem nenhum dado real de empresa alguma, so para ter texto.';
const danfeDe = (numero, extra = '') => pdfDe(['DANFE Documento Auxiliar da Nota Fiscal Eletronica ' + extra, ENCHE, 'CHAVE DE ACESSO', emBlocos(chaveDe(FORNECEDOR, numero))]);
let pdfsSimulados = [];         // as linhas de fiscal_entradas_pdfs
let modoSoPdf = 'ok';           // 'ok' | 'erro'

// ── notas de serviço inventadas (cena S14, 08/12/2026) ──
let modoServicos = 'vazia';        // 'vazia' | 'cheia' | 'erro'
let SERVICOS = [], VALORES_SERVICO = [], ARQUIVOS_SERVICO = [];

// ── o banco SIMULADO ──
let modoLista = 'vazia';        // 'vazia' | 'cheia' | 'erro'
let modoGravacao = 'ok';        // 'ok' | 'erro'
let modoCadastros = 'ok';       // 'ok' | 'erro' (a leitura de compras_fornecedores, E2)
let ligacao = 'nenhuma';        // 'nenhuma' | 'alfa' (as notas 10 e 12 ligadas ao cadastro c1)
let ligacaoParcial = false;     // só a nota 10 ligada (a 12 não)
const cab = (numero, extra = {}) => ({ id: 'id' + numero, chave: chaveDe(FORNECEDOR, numero), emitente_cnpj: FORNECEDOR, emitente_nome: 'ALFA PECAS INVENTADA', emitente_uf: 'SP', modelo: '55', serie: 1, numero, emissao_dia: '2026-11-20',
  destinatario_doc: ACN, empresa: 'ACN', natureza: 'VENDA', fin_nfe: '1', autorizada: true, cstat: '100', qtd_itens: 2, qtd_parcelas: 1, bloqueios: 0, alertas: 0, regras: [], arquivo: 'n' + numero + '.xml', inf_adicional: 'Chassi 9BWZZZ377VT004251', ...extra });
const BETA = '05481897000136';
const NOTAS = [cab(10), cab(11, { empresa: 'DETECH', destinatario_doc: DETECH, autorizada: null, cstat: '', alertas: 1, regras: ['E04'], emitente_nome: 'BETA ELETRICA INVENTADA', emitente_cnpj: BETA }), cab(12, { emissao_dia: '2026-11-05' })];
const notasAgora = () => NOTAS.map(n => ((ligacao === 'alfa' && (n.numero === 10 || n.numero === 12)) || (ligacaoParcial && n.numero === 10)) ? { ...n, fornecedor_id: 'c1', fornecedor_ligado_em: '2026-12-03T12:00:00Z' } : n);
const CADASTROS = [
  { id: 'c1', nome: 'Alfa Pecas', nome_norm: 'alfa pecas', razao_social: null, cnpj_cpf: null, ativo: true, categorias: [] },
  { id: 'c2', nome: 'Beta Distribuidora', nome_norm: 'beta distribuidora', razao_social: 'Beta Eletrica Inventada Ltda', cnpj_cpf: BETA, ativo: true, categorias: [] },
  { id: 'c3', nome: 'Gama Material', nome_norm: 'gama material', razao_social: null, cnpj_cpf: null, ativo: true, categorias: [] },
  { id: 'c4', nome: 'Alfa Pecas Antiga', nome_norm: 'alfa pecas antiga', razao_social: null, cnpj_cpf: null, ativo: false, categorias: [] },
  { id: 'c5', nome: 'Epsilon Com CNPJ', nome_norm: 'epsilon com cnpj', razao_social: null, cnpj_cpf: '11222333000181', ativo: true, categorias: [] },
];
// ── o tipo da nota (cena S16, 08/12/2026) ──
let modoTipos = 'vazio';     // 'vazio' | 'cheio' | 'erro'
let modoClassificar = 'ok';  // 'ok' | 'erro'
const TIPO_EM = '2026-12-07T15:30:00.123456+00:00';
const simular = (url) => {
  const ok = (body) => ({ status: 200, body });
  if (/\/rest\/v1\/fiscal_entradas_tipos\?/.test(url)) return modoTipos === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(modoTipos === 'cheio' ? [{ chave: chaveDe(FORNECEDOR, 10), tipo: 'uso_consumo', detalhe: 'combustivel', itens: {}, cfop_planilha: '2101', origem: 'planilha', confirmado_em: TIPO_EM, confirmado_por_id: null }] : []);
  if (/rpc\/fiscal_entradas_cfops/.test(url)) return ok({ [chaveDe(FORNECEDOR, 10)]: ['5901'], [chaveDe(FORNECEDOR, 11)]: ['5102'], [chaveDe(FORNECEDOR, 12)]: ['5102'] });
  if (/\/rest\/v1\/fiscal_entradas_veiculos\?/.test(url)) return ok([{ chave: chaveDe(FORNECEDOR, 10), chassi: '9BWZZZ377VT004251' }]);
  if (/\/rest\/v1\/oples\?.*chassi=not/.test(url)) return ok([{ id: 'o1', opl: 'A9999.2611', chassi: '9bwzzz377vt004251', status_geral: 'Em Producao' }, { id: 'o2', opl: 'A1111.2611', chassi: '9BWZZZ377VT004251', status_geral: 'Cancelado' }]);
  if (/\/rest\/v1\/fiscal_emitentes\?/.test(url)) return ok([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN', cnpj: ACN, crt: 3, ativo: true, uf: 'SC' }, { id: 'e2', codigo: 'DETECH', razao_social: 'DETECH', cnpj: DETECH, crt: 1, ativo: true, uf: 'SC' }]);
  if (/\/rest\/v1\/fiscal_ctes\?/.test(url)) return modoFretes === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(modoFretes === 'cheia' ? FRETES : []);
  if (/\/rest\/v1\/fiscal_ctes_eventos\?/.test(url)) return ok(modoFretes === 'cheia' ? [{ chave: chaveCte(702), tp_evento: '110111', sequencia: 1, data_dia: '2026-11-23', texto: 'Emitido errado', cstat: '135' }] : []);
  if (/\/rest\/v1\/fiscal_ctes_valores\?/.test(url)) return ok(modoFretes === 'cheia' ? FRETES.map(f => ({ chave: f.chave, valor_prestacao: '235.61', valor_receber: '235.61', valor_icms: '28.27', valor_carga: '200.00' })) : []);
  if (/\/rest\/v1\/fiscal_entradas_pdfs\?/.test(url)) return ok(pdfsSimulados);
  if (/\/rest\/v1\/fiscal_servicos\?/.test(url)) return modoServicos === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(modoServicos === 'cheia' ? SERVICOS : []);
  if (/\/rest\/v1\/fiscal_servicos_valores\?/.test(url)) return ok(modoServicos === 'cheia' ? VALORES_SERVICO : []);
  if (/\/rest\/v1\/fiscal_servicos_arquivos\?/.test(url)) return ok(modoServicos === 'cheia' ? ARQUIVOS_SERVICO : []);
  if (/\/rest\/v1\/compras_fornecedores\?/.test(url)) return modoCadastros === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(CADASTROS);
  if (/\/rest\/v1\/fiscal_entradas\?/.test(url)) return modoLista === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : ok(modoLista === 'cheia' ? notasAgora() : []);
  if (/\/rest\/v1\/fiscal_entradas_eventos\?.*select=chave/.test(url) && !/chave=eq/.test(url)) return ok(modoLista === 'cheia' ? [{ chave: chaveDe(FORNECEDOR, 12), tp_evento: '110111', sequencia: 1, data_dia: '2026-11-21', texto: 'Erro', cstat: '135' }] : []);
  if (/\/rest\/v1\/fiscal_entradas_eventos\?/.test(url)) return ok([]);
  if (/\/rest\/v1\/fiscal_entradas_valores\?.*chave=eq/.test(url)) return ok({ chave: chaveDe(FORNECEDOR, 10), valor_nf: '200.00', valor_produtos: '200.00', valor_ipi: null });
  if (/\/rest\/v1\/fiscal_entradas_valores\?/.test(url)) return ok(modoLista === 'cheia' ? NOTAS.map((n, i) => ({ chave: n.chave, valor_nf: ['200.00', '1.15', '1.15'][i] })) : []);
  if (/\/rest\/v1\/fiscal_entradas_itens_valores\?/.test(url)) return ok([{ chave: 'x', n: 1, valor_unitario: '50.0000000000', valor_total: '100.00' }, { chave: 'x', n: 2, valor_unitario: '50.0000000000', valor_total: '100.00' }]);
  if (/\/rest\/v1\/fiscal_entradas_itens\?/.test(url)) return ok([{ chave: 'x', n: 1, codigo: 'P1', descricao: 'Item 1', ncm: '85258929', unidade: 'UN', quantidade: '2.0000' }, { chave: 'x', n: 2, codigo: 'P2', descricao: 'Item 2', ncm: '85258929', unidade: 'UN', quantidade: '2.0000' }]);
  if (/\/rest\/v1\/fiscal_entradas_parcelas\?/.test(url)) return ok([{ chave: 'x', n: 1, numero: '001', vencimento: '2026-12-20', valor: '200.00' }]);
  if (/\/rest\/v1\/fiscal_entradas_arquivos\?/.test(url)) return ok({ xml: nota({ numero: 10 }) });
  return null;
};
const respostaDaGravacao = (url, metodo, corpo) => {
  if (/rpc\/fiscal_entrada_fornecedor_ligar/.test(url)) {
    if (modoGravacao === 'erro') return { status: 400, body: { message: 'LF013: Este CNPJ já está no cadastro "Outro". Ligue a esse cadastro.', code: 'P0001' } };
    const c = JSON.parse(corpo || '{}');
    return { status: 200, body: { fornecedor_id: c.p_fornecedor_id || 'novo1', fornecedor_nome: c.p_novo ? c.p_novo.nome : 'Alfa Pecas', criado: !!c.p_novo, cnpj_gravado: true, ligadas: 2, ja_ligadas_a_outro: 0 } };
  }
  if (/rpc\/fiscal_entrada_fornecedor_desligar/.test(url)) return { status: 200, body: { desligadas: 2 } };
  if (/\/storage\/v1\/object\/acn-privado\/notas-servico\//.test(url)) return { status: 200, body: { Key: 'acn-privado/x', Id: 'x' } };
  if (/rpc\/fiscal_servico_pdf_anexar/.test(url)) return { status: 200, body: { anexados: (JSON.parse(corpo || '{}').p || []).length, repetidos: 0, sem_documento: [] } };
  if (/rpc\/fiscal_servico_guardar/.test(url)) {
    const c = JSON.parse(corpo || '{}');
    return { status: 200, body: { novas: (c.p_notas || []).length, completadas: 0, canceladas: 0, repetidas: 0, recusadas: [], eventos_aplicados: (c.p_eventos || []).length, eventos_repetidos: 0, eventos_sem_nota: 0 } };
  }
  if (/\/storage\/v1\/object\/acn-privado\/notas-entrada\//.test(url)) return { status: 200, body: { Key: 'acn-privado/x', Id: 'x' } };
  if (/rpc\/fiscal_entrada_pdf_anexar/.test(url)) return { status: 200, body: { anexados: (JSON.parse(corpo || '{}').p || []).length, repetidos: 0, sem_documento: [] } };
  if (/rpc\/fiscal_entrada_so_pdf/.test(url)) return modoSoPdf === 'erro' ? { status: 400, body: { message: 'LP006: a chave diz que o documento é de 11/2026; o dia informado é de outro mês.', code: 'P0001' } } : { status: 200, body: { tipo: 'frete', empresa: 'ACN' } };
  if (/rpc\/fiscal_cte_guardar/.test(url)) {
    if (modoGravacaoFrete === 'erro') return { status: 400, body: { message: 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda conhecimentos de frete.', code: '42501' } };
    const f = JSON.parse(corpo || '{}');
    return { status: 200, body: { novos: (f.p_ctes || []).length, atualizados: 0, repetidos: 0, recusados: [], eventos_novos: (f.p_eventos || []).length, eventos_repetidos: 0, eventos_sem_cte: 0 } };
  }
  if (/rpc\/fiscal_entrada_classificar/.test(url)) return modoClassificar === 'erro' ? { status: 400, body: { message: 'Outra pessoa mudou o tipo desta nota. Atualize a lista e confira.', code: 'LT002' } } : { status: 200, body: { gravadas: (JSON.parse(corpo || '{}').p_linhas || []).length, ignoradas: 0 } };
  // E7 (09/12/2026): depois de guardar notas NOVAS o sistema procura os pedidos de compra a que elas pertencem (a função só liga com prova do fornecedor)
  if (/rpc\/compras_notas_ligar_sozinhas/.test(url)) return { status: 200, body: { ligadas: 1, ambiguas: 0, avaliadas: 3 } };
  if (!/rpc\/fiscal_entrada_guardar/.test(url)) return null;
  if (modoGravacao === 'erro') return { status: 400, body: { message: 'Sem permissão: só quem tem a aba Fiscal, Financeiro ou Compras guarda notas de entrada.', code: '42501' } };
  const c = JSON.parse(corpo || '{}');
  return { status: 200, body: { novas: (c.p_notas || []).length, atualizadas: 0, repetidas: 0, recusadas: [], eventos_novos: (c.p_eventos || []).length, eventos_repetidos: 0, eventos_sem_nota: 0 } };
};

const clicarTexto = (page, seletor, texto) => page.evaluate((s, t) => { const el = [...document.querySelectorAll(s)].find(e => (e.innerText || e.textContent || '').trim() === t || (e.getAttribute('aria-label') || '') === t); if (el) { el.click(); return true; } return false; }, seletor, texto);
const textoDaTela = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const daLista = (t) => t.slice(Math.max(0, t.indexOf('Notas guardadas')), Math.max(0, t.indexOf('Notas guardadas')) + 700);
const fiscais = (lista) => lista.filter(g => /fiscal_entrada/.test(g.url) && !/fiscal_entradas_cfops/.test(g.url));
// A tela só lê o banco ao montar: mudar só o '#' não a remonta, então recarrega a página para valer o modo simulado de agora.
const abrirAba = async (page) => { await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await page.waitForFunction(() => /Notas guardadas/.test(document.body.innerText), { timeout: 25000 }); };

(async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'xml-entrada-'));
  const arq = (nome, texto) => { const p = path.join(pasta, nome); fs.writeFileSync(p, texto); return p; };
  const arqs = {
    acn: arq('acn.xml', nota({ numero: 10 })),
    detech: arq('detech.xml', nota({ numero: 11, dest: DETECH, prot: '' })),
    alheia: arq('alheia.xml', nota({ numero: 12, dest: OUTRO })),
    negada: arq('negada.xml', nota({ numero: 13, prot: '110' })),
    lixo: arq('lixo.xml', '<isto nao e uma nota>'),
  };
  // As planilhas "do SAT" da cena S10 (04/12/2026), com os mesmos títulos de coluna do arquivo que a Fazenda gera; os dados são inventados.
  const XLSX = require('xlsx');
  const linhaSat = (cnpj, nome, numero, situacao, dia, valor, extra = {}) => ({ PeriodoDeReferencia: '11/2026', ModeloDocumento: '55', TipoDocumento: 'Nfe', Situacao: situacao, ChaveAcesso: chaveDe(cnpj, numero), DataEmissao: dia,
    CnpjDoEmitente: cnpj, NomeEmitente: nome, UfEmitente: 'SP', CnpjDoDestinatario: ACN, SerieDocumento: 1, NumeroDocumento: numero, ValorTotalNota: valor, UltimoEventoDestinatario: 'Ciencia da Operacao', ...extra });
  const planilhaSat = (nome, linhas) => { const p = path.join(pasta, nome); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(linhas), 'Documentos'); XLSX.writeFile(wb, p); return p; };
  const sat = {
    // 46346 = 20/11/2026, 46331 = 05/11/2026 (número de série do Excel, como vem no arquivo de verdade)
    mes: planilhaSat('sat_nov.xlsx', [
      linhaSat(FORNECEDOR, 'ALFA PECAS INVENTADA', 10, 'Autorizado', 46346, 200),
      linhaSat(FORNECEDOR, 'ALFA PECAS INVENTADA', 12, 'Cancelado', 46331, 1.15),
      linhaSat(FORNECEDOR, 'ALFA PECAS INVENTADA', 20, 'Autorizado', 46330, 1500.5),
      linhaSat(BETA, 'BETA ELETRICA INVENTADA', 21, 'Autorizado', 46335, 99.9),
      linhaSat(BETA, 'BETA ELETRICA INVENTADA', 22, 'Autorizado', 46336, 0.1),
      linhaSat(BETA, 'BETA ELETRICA INVENTADA', 23, 'Cancelado', 46337, 80),
    ]),
    atencao: planilhaSat('sat_atencao.xlsx', [
      linhaSat(FORNECEDOR, 'ALFA PECAS INVENTADA', 10, 'Cancelado', 46346, 200),      // cancelada na Fazenda, guardada como válida
      linhaSat(FORNECEDOR, 'ALFA PECAS INVENTADA', 12, 'Autorizado', 46331, 9.99),    // guardada com outro valor (1,15)
    ]),
    emitidas: planilhaSat('sat_emitidas.xlsx', [linhaSat(ACN, 'ACN', 500, 'Autorizado', 46346, 10, { CnpjDoDestinatario: OUTRO })]),
    outra: planilhaSat('outra_coisa.xlsx', [{ Nome: 'x', Valor: 1 }]),
  };

  const ctx = await abrir({ simular: (url) => simular(url), escritaSimulada: (url, metodo, corpo) => respostaDaGravacao(url, metodo, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  try {
    // ═══ S1: aba vazia ═══
    await abrirAba(page);
    await page.waitForFunction(() => /Nenhuma nota de entrada guardada ainda/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    let t = await textoDaTela(page);
    confere('S1: a aba "Notas de entrada" existe na casca do Fiscal e o endereço é #/fiscal/entrada', /Notas de entrada/.test(t) && (await page.evaluate(() => location.hash)) === '#/fiscal/entrada', t.slice(0, 200));
    confere('S1: sem nota guardada diz isso (leitura boa e vazia)', /Nenhuma nota de entrada guardada ainda/.test(t), t.slice(0, 400));
    confere('S1: diz que nada é gravado enquanto não clicar em Guardar', /nada é gravado enquanto você não clicar em "Guardar"/.test(t));
    confere('S1: a área de soltar XML existe para quem lança', !!(await page.$('input[type="file"][aria-label="Escolher arquivos XML"]')));

    // ═══ S2: soltar um mês de notas ═══
    const entrada = await page.$('input[type="file"][aria-label="Escolher arquivos XML"]');
    await entrada.uploadFile(arqs.acn, arqs.detech, arqs.alheia, arqs.negada, arqs.lixo);
    await page.waitForFunction(() => /Arquivos lidos\s*5/.test(document.body.innerText), { timeout: 20000 });
    t = await textoDaTela(page);
    confere('S2: conta as 5 leituras, 2 prontas e 2 barradas', /Prontas para guardar\s*2/.test(t) && /Barradas\s*2/.test(t), t.slice(0, 500));
    confere('S2: a nota de outro CNPJ aparece barrada, com o motivo (não é de nenhuma das nossas empresas)', /Barrada/.test(t) && /não é o CNPJ de nenhuma das empresas cadastradas/.test(t));
    confere('S2: a nota não autorizada aparece barrada, com o motivo', /não autorizou esta nota/.test(t));
    confere('S2: a nota sem protocolo fica pronta com alerta (e a empresa DETECH decidida pelo CNPJ)', /Alerta/.test(t) && /Arquivo sem o protocolo de autorização/.test(t) && /DETECH/.test(t));
    confere('S2: o arquivo que não é nota é apontado', /não foram lidos como nota, frete ou evento/.test(t) && /lixo\.xml/.test(t));
    confere('S2: nada foi gravado só por ler', fiscais(gravacoes).length === 0, JSON.stringify(fiscais(gravacoes).map(g => g.url)));

    const antes = gravacoes.length;
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Guardado: /.test(document.body.innerText), { timeout: 15000 });
    const env = gravacoes.slice(antes).filter(x => /rpc\/fiscal_entrada_guardar/.test(x.url));
    confere('S2: UMA chamada à função fiscal_entrada_guardar', env.length === 1, JSON.stringify(gravacoes.slice(antes).map(x => x.url)));
    const corpo = JSON.parse(env[0].corpo || '{}');
    confere('S2: leva só as 2 notas prontas (as barradas não são enviadas)', corpo.p_notas.length === 2 && corpo.p_notas.every(n => /^\d{44}$/.test(n.chave) && n.xml && n.xml.includes('<nfeProc')), JSON.stringify((corpo.p_notas || []).map(n => n.numero)));
    const n10 = corpo.p_notas.find(n => n.numero === 10), n11 = corpo.p_notas.find(n => n.numero === 11);
    confere('S2: a empresa vai decidida pelo CNPJ do destinatário (ACN e DETECH)', n10 && n10.empresa === 'ACN' && n11 && n11.empresa === 'DETECH', JSON.stringify([n10 && n10.empresa, n11 && n11.empresa]));
    confere('S2: o dinheiro vai no objeto valores e os itens e as parcelas vão junto', n10 && n10.valores.valor_nf === 200 && n10.itens.length === 2 && n10.itens[0].quantidade === 2 && n10.itens[0].valor_unitario === 50 && n10.parcelas.length === 1 && n10.parcelas[0].vencimento === '2026-12-20', JSON.stringify(n10 && [n10.valores, n10.itens && n10.itens[0], n10.parcelas]));
    confere('S2: a nota sem protocolo vai com autorizada nula e o alerta contado', n11 && n11.autorizada === null && n11.alertas >= 1 && n11.regras.includes('E04'), JSON.stringify(n11 && [n11.autorizada, n11.alertas, n11.regras]));
    t = await textoDaTela(page);
    confere('S2: a resposta mostra o que entrou e o que foi barrado', /2 nota\(s\) nova\(s\)/.test(t) && /2 nota\(s\) barrada\(s\) pela conferência/.test(t), t.slice(0, 600));
    confere('S2: depois de guardar a área de leitura esvazia', !/Arquivos lidos/.test(t));
    const varreduras = gravacoes.slice(antes).filter(x => /rpc\/compras_notas_ligar_sozinhas/.test(x.url));
    confere('S2 (E7): depois de guardar notas novas o sistema procura os pedidos a que elas pertencem (uma vez, sem lista) e diz quantas ligou', varreduras.length === 1 && !('p_pedido_ids' in JSON.parse(varreduras[0].corpo || '{}')) && /1 ligada\(s\) sozinha\(s\) a pedidos de compra/.test(t), JSON.stringify(varreduras.map(x => x.corpo)) + ' ' + t.slice(0, 500));

    // ═══ S3: o banco recusa ═══
    modoGravacao = 'erro';
    await abrirAba(page);
    const entrada3 = await page.$('input[type="file"][aria-label="Escolher arquivos XML"]');
    await entrada3.uploadFile(arqs.acn);
    await page.waitForFunction(() => /Arquivos lidos\s*1/.test(document.body.innerText), { timeout: 20000 });
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Falha ao guardar/.test(document.body.innerText), { timeout: 15000 });
    t = await textoDaTela(page);
    confere('S3: a falha do banco aparece em vermelho, em português, e não diz que guardou', !/Guardado: /.test(t) && /não tem permissão/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')), t.slice(Math.max(0, t.indexOf('Falha')), t.indexOf('Falha') + 300));
    confere('S3: os arquivos continuam na tela para tentar de novo', /Arquivos lidos\s*1/.test(t));
    modoGravacao = 'ok';

    // ═══ S4: a lista guardada ═══
    modoLista = 'cheia';
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    t = await textoDaTela(page);
    confere('S4: lista as 3 notas com fornecedor, empresa e CNPJ formatado', /ALFA PECAS INVENTADA/.test(t) && /BETA ELETRICA INVENTADA/.test(t) && /00\.000\.000\/0001-91/.test(t) && /DETECH/.test(t), daLista(t));
    confere('S4: o cancelamento marca a nota 12 como Cancelada e o KPI conta 1', /Cancelada/.test(t) && /Notas na lista\s*3\s*1 cancelada/.test(t), daLista(t));
    confere('S4: a nota sem protocolo é sinalizada', /Sem protocolo/.test(t) && /1 alerta/.test(t));
    confere('S4: o valor da lista soma em centavos e sem as canceladas (200,00 + 1,15 = 201,15)', /Valor da lista\s*R\$\s*201,15/.test(t), (t.match(/Valor da lista[^A-Z]{0,40}/) || [''])[0]);
    // filtros
    await page.type('input[aria-label="Buscar nota"]', 'elétrica');
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: a busca com acento acha o fornecedor sem acento e esconde os outros', /BETA ELETRICA/.test(t) && !/ALFA PECAS/.test(t) && /Notas na lista\s*1/.test(t), t.slice(0, 300));
    await page.evaluate(() => { const i = document.querySelector('input[aria-label="Buscar nota"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ''); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await clicarTexto(page, 'button', 'Canceladas');
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: o chip Canceladas mostra só a cancelada', /Notas na lista\s*1\s*1 cancelada/.test(t), t.slice(0, 300));
    await clicarTexto(page, 'button', 'Todas');
    await page.evaluate(() => { const s = document.querySelector('select[aria-label="Empresa"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, 'DETECH'); s.dispatchEvent(new Event('change', { bubbles: true })); });
    await espera(300);
    t = await textoDaTela(page);
    confere('S4: o filtro de empresa mostra só a DETECH', /Notas na lista\s*1/.test(t) && /BETA ELETRICA/.test(t) && !/ALFA PECAS/.test(t), t.slice(0, 300));
    await page.evaluate(() => { const s = document.querySelector('select[aria-label="Empresa"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, 'todas'); s.dispatchEvent(new Event('change', { bubbles: true })); });
    // a janela da nota
    await clicarTexto(page, 'button', 'Abrir');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await page.waitForFunction(() => /Itens \(2\)/i.test(document.querySelector('.acn-fcad-box').innerText), { timeout: 8000 });
    t = await page.evaluate(() => document.querySelector('.acn-fcad-box').innerText.replace(/\s+/g, ' '));
    confere('S4: a janela mostra os itens com código do fornecedor, unidade, quantidade e preço', /P1/.test(t) && /UN/.test(t) && /2/.test(t) && /R\$\s*50,00/.test(t) && /R\$\s*100,00/.test(t), t.slice(0, 600));
    confere('S4: a janela mostra a cobrança com o vencimento', /Cobrança \(1 parcela/i.test(t) && /20\/12\/2026/.test(t));
    confere('S4: a janela mostra o texto livre da nota (chassi) e o botão de baixar o XML', /9BWZZZ377VT004251/.test(t) && /Baixar o XML/.test(t));
    await page.evaluate(() => document.querySelector('.acn-fcad-box button[aria-label="Fechar"]').click());

    // ═══ S5: leitura recusada ═══
    modoLista = 'erro';
    await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(page);
    await page.waitForFunction(() => /Não foi possível ler/.test(document.body.innerText), { timeout: 25000 });
    t = await textoDaTela(page);
    confere('S5: leitura recusada avisa em vermelho e NUNCA diz que não há nota guardada', /Não foi possível ler as notas/.test(t) && !/Nenhuma nota de entrada guardada ainda/.test(t) && /Tentar de novo/.test(t), t.slice(0, 400));
    modoLista = 'cheia';

    // ═══ S6: layout estreito ═══
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    confere('S6: em 390 px a página não ganha rolagem lateral', await semRolagemLateral(page));

    // ═══ S9: a visão "Fornecedores" (E2, 03/12/2026): ligar o fornecedor da nota ao cadastro do Compras ═══
    await page.setViewport({ width: 1280, height: 900 });
    const abrirFornecedores = async () => {
      await abrirAba(page);
      await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => /^Fornecedores(\s|$)/.test((x.innerText || '').trim())); if (b) b.click(); });
      await page.waitForFunction(() => /Fornecedores nas notas/.test(document.body.innerText), { timeout: 15000 });
      await espera(400);
    };
    const botaoNaLinha = (texto, botao) => page.evaluate((tx, bt) => {
      const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(r => (r.innerText || '').includes(tx));
      const b = tr && [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim() === bt);
      if (b) { b.click(); return true; } return false;
    }, texto, botao);
    const confirmarDialogo = async () => { await page.waitForSelector('.acn-dialogo', { timeout: 8000 }); const txt = await page.evaluate(() => document.querySelector('.acn-dialogo-texto').innerText.replace(/\s+/g, ' ')); await page.evaluate(() => document.querySelector('.acn-dialogo-rodape button:last-child').click()); return txt; };
    const textoDaJanela = () => page.evaluate(() => { const j = document.querySelector('.acn-fcad-box'); return j ? j.innerText.replace(/\s+/g, ' ') : ''; });
    const botaoLigarHabilitado = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim() === 'Ligar'); return b ? !b.disabled : null; });
    const clicarNaJanela = (texto) => page.evaluate((tx) => { const b = [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim().startsWith(tx)); if (b) { b.click(); return true; } return false; }, texto);
    const fechaJanela = () => page.evaluate(() => { const b = document.querySelector('.acn-fcad-box button[aria-label="Fechar"]'); if (b) b.click(); });
    const rpcs = (lista, nome) => lista.filter(x => new RegExp('rpc/' + nome).test(x.url));

    modoLista = 'cheia'; ligacao = 'nenhuma'; ligacaoParcial = false; modoCadastros = 'ok'; modoGravacao = 'ok';
    await abrirFornecedores();
    t = await textoDaTela(page);
    confere('S9: o chip "Fornecedores" mostra quantos ainda estão sem cadastro ligado (2)', await page.evaluate(() => [...document.querySelectorAll('.acn-main button')].some(x => /^Fornecedores\s*2$/.test((x.innerText || '').trim()))), t.slice(0, 300));
    confere('S9: os KPIs contam 2 fornecedores, 2 sem ligação, 0 ligados e 3 cadastros sem CNPJ (de 5)', /Fornecedores nas notas\s*2/.test(t) && /Sem cadastro ligado\s*2/.test(t) && /Ligados\s*0/.test(t) && /Cadastros sem CNPJ\s*3\s*de 5/.test(t), t.slice(0, 500));
    confere('S9: lista os dois fornecedores, com CNPJ formatado e a situação em vermelho', /ALFA PECAS INVENTADA/.test(t) && /BETA ELETRICA INVENTADA/.test(t) && /05\.481\.897\/0001-36/.test(t) && (t.match(/Sem cadastro ligado/g) || []).length >= 2);
    confere('S9: o fornecedor cujo CNPJ já está num cadastro mostra "Já tem este CNPJ" e o nome do cadastro', /Já tem este CNPJ\s*Beta Distribuidora/.test(t), t.slice(t.indexOf('BETA'), t.indexOf('BETA') + 200));
    confere('S9: o de nome parecido diz que há cadastro parecido (o inativo não conta)', /1 cadastro\(s\) de nome parecido/.test(t));
    confere('S9: nada foi ligado só por abrir a visão', rpcs(gravacoes, 'fiscal_entrada_fornecedor').length === 0);

    // — ligar ao cadastro de nome parecido —
    confere('S9: o botão "Ligar…" existe na linha do fornecedor', await botaoNaLinha('ALFA PECAS INVENTADA', 'Ligar…'));
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    let j = await textoDaJanela();
    confere('S9: a janela mostra o fornecedor, as 2 notas sem ligação e sugere o cadastro parecido', /Ligar o fornecedor ALFA PECAS INVENTADA/.test(j) && /Notas guardadas\s*2 \(2 sem cadastro ligado\)/.test(j) && /Alfa Pecas/.test(j) && /Nome parecido/.test(j), j.slice(0, 500));
    confere('S9: o cadastro inativo (nome parecido) NÃO é sugerido', !/Alfa Pecas Antiga/.test(j));
    confere('S9: sem escolher nada o botão Ligar fica desligado', (await botaoLigarHabilitado()) === false);
    await page.evaluate(() => document.querySelector('.acn-fent-sug').click());
    await espera(200);
    j = await textoDaJanela();
    confere('S9: ao escolher, a janela diz o que vai acontecer (liga as notas e grava o CNPJ no cadastro sem CNPJ) e o Ligar libera', (await botaoLigarHabilitado()) === true && /00\.000\.000\/0001-91/.test(j) && /Alfa Pecas/.test(j), j.slice(-400));
    await clicarNaJanela('Ligar');
    const pergunta = await confirmarDialogo();
    confere('S9: pede a confirmação com o texto da ligação antes de gravar', /Confirma\?/.test(pergunta) && /Alfa Pecas/.test(pergunta), pergunta.slice(0, 300));
    await page.waitForFunction(() => /ligada\(s\) ao cadastro/.test(document.body.innerText), { timeout: 10000 });
    let r = rpcs(gravacoes, 'fiscal_entrada_fornecedor_ligar');
    const c1 = JSON.parse((r[r.length - 1] || {}).corpo || '{}');
    confere('S9: UMA chamada à função de ligar, com o CNPJ da nota e o cadastro escolhido (nada de cadastro novo)', r.length === 1 && c1.p_cnpj === FORNECEDOR && c1.p_fornecedor_id === 'c1' && !c1.p_novo, JSON.stringify(c1));
    t = await textoDaTela(page);
    confere('S9: a resposta diz quantas notas foram ligadas e que o CNPJ foi gravado no cadastro, em faixa de sucesso', /2 nota\(s\) de ALFA PECAS INVENTADA ligada\(s\) ao cadastro "Alfa Pecas"/.test(t) && /O CNPJ foi gravado no cadastro/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-ok')), t.slice(0, 400));
    confere('S9: a janela fecha depois de ligar', !(await page.$('.acn-fcad-box')));

    // — o cadastro que já tem o CNPJ é a primeira sugestão —
    await abrirFornecedores();
    await botaoNaLinha('BETA ELETRICA INVENTADA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    j = await textoDaJanela();
    const primeira = await page.evaluate(() => (document.querySelector('.acn-fent-sug') || {}).innerText || '');
    confere('S9: para o BETA a primeira sugestão é o cadastro que já tem o CNPJ', /Beta Distribuidora/.test(primeira) && /Já tem este CNPJ/.test(primeira), primeira);
    await fechaJanela();

    // — criar um cadastro novo com os dados do XML —
    await botaoNaLinha('ALFA PECAS INVENTADA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await clicarNaJanela('Criar um cadastro novo');
    await page.waitForSelector('.acn-fent-novo input[aria-label="Nome do fornecedor novo"]', { timeout: 10000 });
    const nomeNovo = await page.$eval('.acn-fent-novo input[aria-label="Nome do fornecedor novo"]', e => e.value);
    j = await textoDaJanela();
    confere('S9: o cadastro novo vem com o nome fantasia da nota como nome de trabalho', nomeNovo === 'Alfa Inventada', nomeNovo);
    confere('S9: mostra razão social, endereço, cidade, CEP e telefone lidos do XML', /ALFA PECAS INVENTADA LTDA/.test(j) && /Rua Inventada, 100, Centro Falso/.test(j) && /Cidade Inventada \/ SP/.test(j) && /01001-000/.test(j) && /\(11\) 3456-7890/.test(j), j.slice(j.indexOf('Razão social'), j.indexOf('Razão social') + 400));
    await clicarNaJanela('Ligar');
    await confirmarDialogo();
    await page.waitForFunction(() => /ligada\(s\) ao cadastro/.test(document.body.innerText), { timeout: 10000 });
    r = rpcs(gravacoes, 'fiscal_entrada_fornecedor_ligar');
    const c2 = JSON.parse((r[r.length - 1] || {}).corpo || '{}');
    confere('S9: o pedido de cadastro novo leva os dados do XML e NÃO leva fornecedor existente', r.length === 2 && !c2.p_fornecedor_id && c2.p_novo && c2.p_novo.nome === 'Alfa Inventada' && c2.p_novo.uf === 'SP' && c2.p_novo.cidade === 'Cidade Inventada' && c2.p_novo.telefone === '(11) 3456-7890', JSON.stringify(c2));
    t = await textoDaTela(page);
    confere('S9: diz que o cadastro novo foi criado', /O cadastro novo foi criado/.test(t));

    // — o banco recusa —
    modoGravacao = 'erro';
    await abrirFornecedores();
    await botaoNaLinha('ALFA PECAS INVENTADA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await page.evaluate(() => document.querySelector('.acn-fent-sug').click());
    await clicarNaJanela('Ligar');
    await confirmarDialogo();
    await page.waitForFunction(() => /já está no cadastro/.test((document.querySelector('.acn-fcad-box') || {}).innerText || ''), { timeout: 10000 });
    j = await textoDaJanela();
    confere('S9: a recusa do banco aparece na janela, em vermelho e sem o código interno (LF013), e a janela fica aberta', /Este CNPJ já está no cadastro "Outro"/.test(j) && !/LF013/.test(j) && !!(await page.$('.acn-fcad-box .acn-faixa.tom-erro')), j.slice(0, 400));
    await fechaJanela();
    modoGravacao = 'ok';

    // — o que já está ligado: situação, desligar e a visão de notas —
    ligacao = 'alfa';
    await abrirFornecedores();
    t = await textoDaTela(page);
    confere('S9: o fornecedor ligado mostra a situação "Ligado" e o nome do cadastro, e os KPIs acompanham', /Ligado\b/.test(t) && /Alfa Pecas/.test(t) && /Ligados\s*1/.test(t) && /Sem cadastro ligado\s*1/.test(t), t.slice(0, 500));
    confere('S9: o fornecedor ligado não tem o botão "Ligar…" e tem "Desligar"', await page.evaluate(() => {
      const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(x => (x.innerText || '').includes('ALFA PECAS INVENTADA'));
      const bs = tr ? [...tr.querySelectorAll('button')].map(b => (b.innerText || '').trim()) : [];
      return !bs.includes('Ligar…') && bs.includes('Desligar');
    }));
    await botaoNaLinha('ALFA PECAS INVENTADA', 'Desligar');
    const perguntaD = await confirmarDialogo();
    confere('S9: desligar pergunta antes e avisa que o CNPJ gravado no cadastro não é apagado', /Desligar as 2 nota\(s\)/.test(perguntaD) && /não é apagado/.test(perguntaD), perguntaD);
    await page.waitForFunction(() => /desligada\(s\) do cadastro/.test(document.body.innerText), { timeout: 10000 });
    const d = rpcs(gravacoes, 'fiscal_entrada_fornecedor_desligar');
    confere('S9: UMA chamada à função de desligar, com o CNPJ da nota', d.length === 1 && JSON.parse(d[0].corpo || '{}').p_cnpj === FORNECEDOR, JSON.stringify(d.map(x => x.corpo)));
    // visão das notas mostra o cadastro ligado
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Notas'); if (b) b.click(); });
    await espera(400);
    t = await textoDaTela(page);
    confere('S9: na visão das notas cada nota diz o cadastro ligado ("Cadastro: Alfa Pecas") ou "Sem cadastro ligado"', /Cadastro: Alfa Pecas/.test(t) && /Sem cadastro ligado/.test(t), daLista(t));

    // — ligado em parte —
    ligacao = 'nenhuma'; ligacaoParcial = true;
    await abrirFornecedores();
    t = await textoDaTela(page);
    confere('S9: com só uma das duas notas ligada a situação é "Ligado em parte" e diz "1 de 2 notas ligadas"', /Ligado em parte/.test(t) && /1 de 2 notas ligadas/.test(t), t.slice(0, 500));
    ligacaoParcial = false;

    // — filtros —
    ligacao = 'alfa';
    await abrirFornecedores();
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Sem ligação'); if (b) b.click(); });
    await espera(300);
    t = await textoDaTela(page);
    confere('S9: o chip "Sem ligação" deixa só o fornecedor sem cadastro', /BETA ELETRICA INVENTADA/.test(t) && !/ALFA PECAS INVENTADA/.test(t), t.slice(0, 400));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Todos'); if (b) b.click(); });
    await page.type('input[aria-label="Buscar fornecedor"]', 'alfa pecas');
    await espera(300);
    t = await textoDaTela(page);
    confere('S9: a busca acha o fornecedor também pelo nome do cadastro ligado e esconde o outro', /ALFA PECAS INVENTADA/.test(t) && !/BETA ELETRICA INVENTADA/.test(t), t.slice(0, 400));
    await page.evaluate(() => { const i = document.querySelector('input[aria-label="Buscar fornecedor"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '05.481.897'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await espera(300);
    t = await textoDaTela(page);
    confere('S9: a busca pelo CNPJ (com pontuação) acha o fornecedor', /BETA ELETRICA INVENTADA/.test(t) && !/ALFA PECAS INVENTADA/.test(t), t.slice(0, 400));

    // — leitura dos cadastros recusada —
    ligacao = 'nenhuma'; modoCadastros = 'erro';
    await abrirFornecedores();
    t = await textoDaTela(page);
    confere('S9: leitura dos cadastros recusada avisa em vermelho, mostra "—" e NÃO oferece ligar (nem diz "nenhum parecido")', /Não foi possível ler os cadastros de fornecedor/.test(t) && /Cadastros sem CNPJ\s*—/.test(t) && !/nenhum parecido/.test(t) && !(await page.evaluate(() => [...document.querySelectorAll('.acn-main table button')].some(b => /Ligar/.test(b.innerText || '')))), t.slice(0, 500));
    modoCadastros = 'ok';

    // — layout estreito, com a janela aberta —
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirFornecedores();
    confere('S9: em 390 px a visão Fornecedores não ganha rolagem lateral', await semRolagemLateral(page));
    await botaoNaLinha('ALFA PECAS INVENTADA', 'Ligar…');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await clicarNaJanela('Criar um cadastro novo');
    await page.waitForSelector('.acn-fent-novo input[aria-label="Nome do fornecedor novo"]', { timeout: 10000 });
    await espera(300);
    confere('S9: em 390 px a janela de ligar (com o cadastro novo aberto) cabe na tela', await semRolagemLateral(page) && await page.evaluate(() => { const b = document.querySelector('.acn-fcad-box').getBoundingClientRect(); return b.left >= -1 && b.right <= window.innerWidth + 1; }));
    await fechaJanela();
    confere('S9: nenhuma gravação fora das duas funções de ligar e desligar (e do histórico)', gravacoes.filter(g => !/rpc\/fiscal_entrada_fornecedor_(ligar|desligar)|rpc\/fiscal_entrada_guardar|rpc\/compras_notas_ligar_sozinhas|rpc\/ver_como_encerrar|audit_log|\/auth\//.test(g.url)).length === 0, JSON.stringify(gravacoes.map(g => g.url).filter(u => !/rpc\/fiscal_entrada|ver_como_encerrar|audit_log|auth/.test(u))));
    modoLista = 'cheia'; ligacao = 'nenhuma';
    await page.setViewport({ width: 1280, height: 900 });

    // ═══ S11: ligar de uma vez os de CNPJ igual (08/12/2026) ═══
    await page.setViewport({ width: 1280, height: 900 });
    modoLista = 'cheia'; ligacao = 'nenhuma'; ligacaoParcial = false; modoCadastros = 'ok'; modoGravacao = 'ok';
    await abrirFornecedores();
    const abrirLote = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => /de CNPJ igual/.test(x.innerText || '')); if (b) { b.click(); return (b.innerText || '').trim(); } return ''; });
    let antesLote = rpcs(gravacoes, 'fiscal_entrada_fornecedor_ligar').length;
    const rotulo = await abrirLote();
    confere('S11: há o botão do CNPJ igual, no singular quando é um só', rotulo === 'Ligar o de CNPJ igual…', rotulo);
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    let jl = await textoDaJanela();
    confere('S11: a janela lista o nome na nota ao lado do cadastro, só de CNPJ igual', /BETA ELETRICA INVENTADA/.test(jl) && /Beta Distribuidora/.test(jl) && !/ALFA PECAS/.test(jl) && /Ligar 1 marcado/.test(jl), jl.slice(0, 400));
    confere('S11: abrir a lista não grava nada', rpcs(gravacoes, 'fiscal_entrada_fornecedor_ligar').length === antesLote);
    await page.evaluate(() => document.querySelector('.acn-fcad-box input[type="checkbox"]').click());
    await espera(200);
    confere('S11: desmarcando tudo o botão de ligar desliga', await page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box button')].some(x => /marcados/.test(x.innerText || '') && x.disabled)));
    await page.evaluate(() => document.querySelector('.acn-fcad-box input[type="checkbox"]').click());
    await espera(200);
    await clicarNaJanela('Ligar 1 marcado');
    await page.waitForFunction(() => /fornecedor\(es\) ligado\(s\)/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    let rl = rpcs(gravacoes, 'fiscal_entrada_fornecedor_ligar').slice(antesLote);
    const cl = JSON.parse((rl[0] && rl[0].corpo) || '{}');
    confere('S11: UMA chamada, com o CNPJ da nota e o cadastro de CNPJ igual', rl.length === 1 && cl.p_cnpj === BETA && cl.p_fornecedor_id === 'c2' && !cl.p_novo, JSON.stringify(cl));
    t = await textoDaTela(page);
    confere('S11: diz quantos ligou, em faixa de sucesso, e fecha a janela', /1 fornecedor\(es\) ligado\(s\), com 2 nota\(s\)/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-ok')) && !(await page.$('.acn-fcad-box')), t.slice(0, 300));
    modoGravacao = 'erro';
    await abrirFornecedores();
    await abrirLote();
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await clicarNaJanela('Ligar 1 marcado');
    await page.waitForFunction(() => /Falha em 1/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    t = await textoDaTela(page);
    confere('S11: recusa do banco aparece em vermelho, com o motivo, e não diz que ligou', /0 fornecedor\(es\) ligado\(s\)/.test(t) && /Falha em 1: BETA ELETRICA INVENTADA/.test(t) && /já está no cadastro/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')), t.slice(0, 400));
    modoGravacao = 'ok';

    // ═══ S12: os fretes (CT-e), 08/12/2026 ═══
    await page.setViewport({ width: 1280, height: 900 });
    modoLista = 'cheia'; ligacao = 'nenhuma'; ligacaoParcial = false; modoGravacao = 'ok'; modoFretes = 'vazia';
    const arqsCte = {
      nosso: arq('cte700.xml', cte({ numero: 700 })),
      alheio: arq('cte701.xml', cte({ numero: 701, dest: OUTRO })),
      cancel: arq('cancel700.xml', cancelamentoCte(700)),
      notaNova: arq('nota14.xml', nota({ numero: 14 })),
    };
    const chipFretes = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Fretes (CT-e)'); if (b) { b.click(); return true; } return false; });
    const abrirFretes = async () => { await abrirAba(page); confere('S12: existe o chip "Fretes (CT-e)"', await chipFretes()); await page.waitForFunction(() => /Fretes guardados/.test(document.body.innerText), { timeout: 15000 }); await espera(500); };
    const soltarArquivos = async (...lista) => { const campo = await page.$('input[type="file"][aria-label="Escolher arquivos XML"]'); await campo.uploadFile(...lista); await page.waitForFunction((q) => new RegExp('Arquivos lidos\\s*' + q).test(document.body.innerText), { timeout: 20000 }, lista.length); await espera(300); };
    const doBanco = (lista) => lista.filter(x => /rpc\/fiscal_(cte|entrada)_guardar/.test(x.url));

    await abrirFretes();
    t = await textoDaTela(page);
    confere('S12: sem frete guardado diz isso e a área de soltar está na mesma visão', /Nenhum frete guardado ainda/.test(t) && !!(await page.$('input[type="file"][aria-label="Escolher arquivos XML"]')) && !/Notas guardadas/.test(t), t.slice(0, 500));
    await soltarArquivos(arqsCte.nosso, arqsCte.alheio, arqsCte.cancel, arqsCte.notaNova);
    t = await textoDaTela(page);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'frete-lidos.png') });
    confere('S12: separa os 2 fretes da nota, com 1 barrado (nenhum CNPJ nosso)', /Fretes \(CT-e\) lidos \(2\)/.test(t) && /Barrado/.test(t) && /O frete não envolve nenhuma das nossas empresas/.test(t) && /TRANSPORTES INVENTADOS/.test(t), t.slice(0, 700));
    confere('S12: o título do guardar fala em notas e fretes, com 1 frete novo', /Guardar as notas e os fretes/.test(t) && /Grava 1 nota\(s\) nova\(s\), 1 frete\(s\) novo\(s\) e 1 evento\(s\)/.test(t), (t.match(/Guardar as notas e os fretes.{0,160}/) || [''])[0]);
    confere('S12: os quadros contam notas e fretes juntos (2 prontas, 1 barrada)', /Prontas para guardar\s*2\s*1 nota\(s\) · 1 frete\(s\)/.test(t) && /Barradas\s*1\s*0 nota\(s\) · 1 frete\(s\)/.test(t) && /Notas lidas \(1\)/.test(t), t.slice(t.indexOf('Arquivos lidos'), t.indexOf('Arquivos lidos') + 300));
    confere('S12: o frete não é apontado como arquivo que não é nota', !/não foram lidos como nota, frete ou evento/.test(t));
    let antesF = gravacoes.length;
    confere('S12: nada gravado só por ler', doBanco(gravacoes.slice(antesF)).length === 0);
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Guardado: /.test(document.body.innerText), { timeout: 15000 });
    const envF = doBanco(gravacoes.slice(antesF));
    const paraNotas = envF.filter(x => /fiscal_entrada_guardar/.test(x.url)).map(x => JSON.parse(x.corpo));
    const paraFretes = envF.filter(x => /fiscal_cte_guardar/.test(x.url)).map(x => JSON.parse(x.corpo));
    confere('S12: o cancelamento do frete NÃO vai para a função das notas', paraNotas.length === 1 && paraNotas[0].p_notas.length === 1 && paraNotas.every(c => (c.p_eventos || []).length === 0), JSON.stringify(paraNotas.map(c => [c.p_notas.length, c.p_eventos.length])));
    confere('S12: a função dos fretes leva o frete e, depois, o evento (nesta ordem)', paraFretes.length === 2 && paraFretes[0].p_ctes.length === 1 && paraFretes[0].p_eventos.length === 0 && paraFretes[1].p_ctes.length === 0 && paraFretes[1].p_eventos.length === 1, JSON.stringify(paraFretes.map(c => [c.p_ctes.length, c.p_eventos.length])));
    const f700 = paraFretes[0] && paraFretes[0].p_ctes[0];
    confere('S12: o frete vai com chave, empresa, quem paga, nota transportada, valor e o XML', f700 && f700.chave === chaveCte(700) && f700.empresa === 'ACN' && f700.tomador_doc === ACN && f700.nfe_chaves[0] === chaveDe(FORNECEDOR, 10) && f700.valores.valor_prestacao === 235.61 && f700.valores.valor_icms === 28.27 && f700.xml.includes('<cteProc'), JSON.stringify(f700 && [f700.empresa, f700.tomador_doc, f700.valores]));
    t = await textoDaTela(page);
    confere('S12: a resposta conta notas, fretes, evento e o barrado', /1 nota\(s\) nova\(s\)/.test(t) && /1 frete\(s\) novo\(s\)/.test(t) && /1 evento\(s\) de frete/.test(t) && /1 frete\(s\) barrado\(s\)/.test(t), t.slice(0, 700));

    modoGravacaoFrete = 'erro';
    await abrirFretes();
    await soltarArquivos(arqsCte.nosso, arqsCte.notaNova);
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /os fretes falharam/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    t = await textoDaTela(page);
    confere('S12: se só os fretes falham, diz em vermelho que as notas foram, mantém os arquivos e não diz "Guardado:"', /As notas foram, mas os fretes falharam/.test(t) && !/Guardado: /.test(t) && /Arquivos lidos\s*2/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')), t.slice(0, 700));
    modoGravacaoFrete = 'ok';

    modoFretes = 'cheia';
    await abrirFretes();
    await page.waitForFunction(() => /TRANSPORTES INVENTADOS/.test(document.body.innerText), { timeout: 15000 });
    t = await textoDaTela(page);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'frete-lista.png') });
    confere('S12: a lista mostra os 3 fretes, 1 cancelado, 1 pago por nós e o valor (235,61)', /Fretes na lista\s*3\s*1 cancelado/.test(t) && /Pagos por nós\s*1/.test(t) && /Valor pago por nós\s*R\$\s*235,61/.test(t) && /BIGUACU\/SC → PALHOCA\/SC/.test(t) && /NF 10/.test(t), t.slice(t.indexOf('Fretes na lista'), t.indexOf('Fretes na lista') + 400));
    await page.evaluate(() => { const sel = document.querySelector('select[aria-label="Quem paga"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, 'outros'); sel.dispatchEvent(new Event('change', { bubbles: true })); });
    await espera(300);
    t = await textoDaTela(page);
    confere('S12: o filtro "pagos pelo outro lado" deixa só o 701', /Fretes na lista\s*1/.test(t) && /701/.test(t) && /Pagos por nós\s*0/.test(t), t.slice(t.indexOf('Fretes na lista'), t.indexOf('Fretes na lista') + 300));
    await page.evaluate(() => { const sel = document.querySelector('select[aria-label="Quem paga"]'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, 'nos'); sel.dispatchEvent(new Event('change', { bubbles: true })); });
    await espera(300);
    await clicarTexto(page, 'button', 'Abrir');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    let jf = await textoDaJanela();
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'frete-janela.png') });
    confere('S12: a janela do frete mostra transportadora, quem paga, trajeto, valores e a nota transportada que está guardada', /TRANSPORTES INVENTADOS/.test(jf) && /ACN \(destinatário\)/.test(jf) && /R\$\s*235,61/.test(jf) && /R\$\s*28,27/.test(jf) && /NF 10\s*ALFA PECAS INVENTADA/.test(jf) && /Volumes 2/.test(jf) && /Baixar o XML/.test(jf), jf.slice(0, 900));
    await fechaJanela();
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Notas'); if (b) b.click(); });
    await espera(400);
    await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(r => /^10 \//.test((r.innerText || '').trim())); const b = tr && [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim() === 'Abrir'); if (b) b.click(); });
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    jf = await textoDaJanela();
    confere('S12: a janela da nota 10 mostra o frete que a trouxe', /Frete desta nota/i.test(jf) && /CT-e 700/.test(jf) && /TRANSPORTES INVENTADOS/.test(jf), jf.slice(0, 900));
    await fechaJanela();

    modoFretes = 'erro';
    await abrirFretes();
    t = await textoDaTela(page);
    confere('S12: leitura dos fretes recusada avisa em vermelho e NUNCA diz que não há frete', /Não foi possível ler os fretes/.test(t) && !/Nenhum frete guardado ainda/.test(t) && /Tentar de novo/.test(t), t.slice(0, 500));
    modoFretes = 'cheia';
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirFretes();
    await page.waitForFunction(() => /TRANSPORTES INVENTADOS/.test(document.body.innerText), { timeout: 15000 });
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'frete-celular.png') });
    confere('S12: em 390 px a visão de fretes não ganha rolagem lateral', await semRolagemLateral(page));
    await soltarArquivos(arqsCte.nosso);
    confere('S12: em 390 px a leitura de um frete também não ganha rolagem lateral', await semRolagemLateral(page));
    await page.setViewport({ width: 1280, height: 900 });
    modoFretes = 'vazia';

    // ═══ S13: os PDFs, 08/12/2026 ═══
    await page.setViewport({ width: 1280, height: 900 });
    modoLista = 'cheia'; modoFretes = 'vazia'; ligacao = 'nenhuma'; modoGravacao = 'ok'; modoGravacaoFrete = 'ok'; pdfsSimulados = [];
    const bin = (nome, dados) => { const p = path.join(pasta, nome); fs.writeFileSync(p, dados); return p; };
    const arqsPdf = {
      guardada: bin('danfe10.pdf', danfeDe(10)),
      semXml: bin('danfe99.pdf', danfeDe(99)),
      imagem: bin('imagem.pdf', pdfDe([])),
      frete: bin('dacte800.pdf', pdfDe(['DACTE Documento Auxiliar do Conhecimento de Transporte', ENCHE, emBlocos(chaveCte(800)), 'NOTAS', emBlocos(chaveDe(FORNECEDOR, 10))])),
      nota14: bin('danfe14.pdf', danfeDe(14)),
      outro: bin('danfe11.pdf', danfeDe(11)),
      xml14: arq('nota14b.xml', nota({ numero: 14 })),
    };
    const campoArq = 'input[type="file"][aria-label="Escolher arquivos XML"]';
    const soltarPdfs = async (...lista) => { const campo = await page.$(campoArq); await campo.uploadFile(...lista); await page.waitForFunction((q) => new RegExp('Arquivos lidos\\s*' + q).test(document.body.innerText), { timeout: 40000 }, lista.length); await espera(500); };
    const doPdf = (lista) => lista.filter(x => /storage\/v1\/object\/acn-privado|rpc\/fiscal_(entrada_pdf_anexar|entrada_so_pdf|entrada_guardar|cte_guardar)/.test(x.url));
    await abrirAba(page);
    let antesP = gravacoes.length;
    await soltarPdfs(arqsPdf.guardada, arqsPdf.semXml, arqsPdf.imagem, arqsPdf.frete, arqsPdf.nota14, arqsPdf.xml14);
    t = await textoDaTela(page);
    confere('S13: lê os 5 PDFs: 2 vão junto, 2 sem XML, 1 sem chave', /PDFs lidos \(5\)/.test(t) && (t.match(/Vai junto/g) || []).length === 2 && (t.match(/Falta o XML É|Falta o XML Não há/g) || []).length === 2 && /Sem chave/.test(t), t.slice(t.indexOf('PDFs lidos'), t.indexOf('PDFs lidos') + 900));
    confere('S13: diz que 2 documentos só apareceram em PDF (a NF 99 e o CT-e 800)', /2 documento\(s\) só apareceu\(ram\) em PDF/.test(t) && /NF 99/.test(t) && /CT-e 800/.test(t));
    confere('S13: o título do guardar conta os PDFs que serão anexados (2)', /anexa 2 PDF\(s\)/.test(t), (t.match(/Grava .{0,120}/) || [''])[0]);
    confere('S13: nada vai ao armazenamento nem ao banco só por ler', doPdf(gravacoes.slice(antesP)).length === 0);
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Guardado: /.test(document.body.innerText), { timeout: 30000 });
    let envP = doPdf(gravacoes.slice(antesP));
    const ordem = envP.map(x => /storage/.test(x.url) ? 'arquivo' : x.url.split('rpc/')[1].split('?')[0]);
    confere('S13: primeiro a nota, depois os 2 arquivos, depois a ligação', JSON.stringify(ordem) === JSON.stringify(['fiscal_entrada_guardar', 'arquivo', 'arquivo', 'fiscal_entrada_pdf_anexar']), JSON.stringify(ordem));
    const lig = JSON.parse((envP.find(x => /pdf_anexar/.test(x.url)) || {}).corpo || '{}').p || [];
    confere('S13: a ligação leva a nota 10 (guardada) e a 14 (do lote), com o caminho privado e a impressão digital', lig.length === 2 && lig.map(l => Number(l.chave.slice(25, 34))).sort().join(',') === '10,14' && lig.every(l => l.arquivo.startsWith('privado:notas-entrada/' + l.chave + '/') && /^[0-9a-f]{64}$/.test(l.hash) && l.nome.endsWith('.pdf')), JSON.stringify(lig));
    t = await textoDaTela(page);
    confere('S13: a resposta conta os PDFs e ficam na tela só os que pedem algo (2 sem XML e a imagem)', /2 PDF\(s\) anexado\(s\)/.test(t) && /PDFs lidos \(3\)/.test(t) && !/danfe10\.pdf/.test(t), t.slice(0, 900));

    // registrar o frete que só veio em PDF
    const abrirRegistro = () => page.evaluate(() => { const l = [...document.querySelectorAll('.acn-main .acn-fcad-achado')].find(x => /^CT-e 800/.test((x.innerText || '').trim())); const b = l && [...l.querySelectorAll('button')].find(x => /Registrar só pelo PDF/.test(x.innerText)); if (b) { b.click(); return true; } return false; });
    confere('S13: há o botão "Registrar só pelo PDF" no CT-e 800', await abrirRegistro());
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    let jp = await textoDaJanela();
    const botaoRegistrar = () => page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box button')].find(x => (x.innerText || '').trim() === 'Registrar'); return b ? !b.disabled : null; });
    confere('S13: a janela traz o CNPJ e o mês da chave, a nota citada e diz o que falta; Registrar desligado', /11\.222\.333\/0001-81/.test(jp) && /11\/2026/.test(jp) && /cita a\(s\) nota\(s\) 10/.test(jp) && /Falta: /.test(jp) && (await botaoRegistrar()) === false, jp.slice(0, 700));
    await page.evaluate(() => { const i = document.querySelector('.acn-fcad-box input[aria-label="Nome de quem emitiu"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'TRANSPORTES DO PDF'); i.dispatchEvent(new Event('input', { bubbles: true })); const d = document.querySelector('.acn-fcad-box input[aria-label="Dia de emissão"]'); set.call(d, '2026-11-18'); d.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.acn-fcad-box input[aria-label="Valor do documento"]', '123,45');
    await page.evaluate(() => { [...document.querySelectorAll('.acn-fcad-box .acn-emp-escolha button')].find(b => (b.innerText || '').trim() === 'ACN').click(); document.querySelector('.acn-fcad-box input[type="radio"]').click(); });
    await espera(300);
    confere('S13: com tudo preenchido o Registrar libera', (await botaoRegistrar()) === true, await textoDaJanela());
    modoSoPdf = 'erro';
    antesP = gravacoes.length;
    await clicarNaJanela('Registrar');
    await page.waitForFunction(() => /outro mês/.test((document.querySelector('.acn-fcad-box') || {}).innerText || ''), { timeout: 10000 }).catch(() => {});
    jp = await textoDaJanela();
    confere('S13: recusa do banco aparece na janela em vermelho, sem o código, e nenhum arquivo sobe', /o dia informado é de outro mês/.test(jp) && !/LP006/.test(jp) && !gravacoes.slice(antesP).some(x => /storage\/v1/.test(x.url)) && !!(await page.$('.acn-fcad-box .acn-faixa.tom-erro')), jp.slice(0, 700));
    modoSoPdf = 'ok';
    antesP = gravacoes.length;
    await clicarNaJanela('Registrar');
    await page.waitForFunction(() => /registrado só pelo PDF/.test(document.body.innerText), { timeout: 15000 });
    envP = doPdf(gravacoes.slice(antesP));
    const reg = JSON.parse((envP.find(x => /so_pdf/.test(x.url)) || {}).corpo || '{}').p || {};
    confere('S13: registra com chave, empresa, nome, dia, valor, quem paga e a nota transportada', reg.chave === chaveCte(800) && reg.empresa === 'ACN' && reg.emitente_nome === 'TRANSPORTES DO PDF' && reg.emissao_dia === '2026-11-18' && reg.valor === '123.45' && reg.pago_por_nos === true && reg.nfe_chaves.length === 1 && reg.nfe_chaves[0] === chaveDe(FORNECEDOR, 10), JSON.stringify(reg));
    const lig2 = JSON.parse((envP.find(x => /pdf_anexar/.test(x.url)) || {}).corpo || '{}').p || [];
    confere('S13: e em seguida anexa o PDF dele', lig2.length === 1 && lig2[0].chave === chaveCte(800) && envP.filter(x => /storage/.test(x.url)).length === 1, JSON.stringify(lig2));
    await page.waitForFunction(() => !document.querySelector('.acn-fcad-box'), { timeout: 15000 }).catch(() => {});
    confere('S13: a janela fecha', !(await page.$('.acn-fcad-box')));

    // o que já está guardado: link na lista, quadro na janela, anexar à mão
    pdfsSimulados = [{ chave: chaveDe(FORNECEDOR, 10), tipo: 'nota', arquivo: 'privado:notas-entrada/x/abc_danfe10.pdf', nome: 'danfe-guardada.pdf', hash: 'abc', anexado_em: '2026-12-08T12:00:00Z' }];
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    t = await textoDaTela(page);
    confere('S13: o alto da lista diz quantas notas têm PDF (1)', /1 com PDF/.test(t), daLista(t));
    const abrirNota10 = async () => { await page.evaluate(() => { const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(r => /^10 \//.test((r.innerText || '').trim())); [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim() === 'Abrir').click(); }); await page.waitForSelector('.acn-fcad-box', { timeout: 8000 }); await espera(300); };
    confere('S13: a linha da nota 10 tem o link "PDF"; as outras não', await page.evaluate(() => { const linhas = [...document.querySelectorAll('.acn-main table tbody tr')]; return linhas.filter(r => [...r.querySelectorAll('a')].some(a => (a.innerText || '').trim() === 'PDF')).length === 1; }));
    await abrirNota10();
    jp = await textoDaJanela();
    confere('S13: a janela da nota tem o quadro PDF com o arquivo e o botão de anexar', /danfe-guardada\.pdf/.test(jp) && /Anexar PDF/.test(jp), jp.slice(0, 900));
    const campoJanela = await page.$('.acn-fcad-box input[aria-label="Escolher o PDF do documento"]');
    antesP = gravacoes.length;
    await campoJanela.uploadFile(arqsPdf.outro);
    await page.waitForFunction(() => /é de outro documento/.test((document.querySelector('.acn-fcad-box') || {}).innerText || ''), { timeout: 20000 }).catch(() => {});
    confere('S13: PDF que é de OUTRA nota é recusado na janela, sem subir nada', /é de outro documento \(11\)/.test(await textoDaJanela()) && doPdf(gravacoes.slice(antesP)).length === 0);
    await campoJanela.uploadFile(arqsPdf.imagem);
    for (let i = 0; i < 40 && !gravacoes.slice(antesP).some(x => /pdf_anexar/.test(x.url)); i++) await espera(300);
    const lig3 = JSON.parse((gravacoes.slice(antesP).find(x => /pdf_anexar/.test(x.url)) || {}).corpo || '{}').p || [];
    confere('S13: o PDF que é só imagem entra pela janela', lig3.length === 1 && lig3[0].chave === chaveDe(FORNECEDOR, 10) && lig3[0].nome === 'imagem.pdf', JSON.stringify(lig3));
    await fechaJanela();

    // o documento que está só em PDF aparece como tal
    NOTAS.push(cab(99, { so_pdf: true, autorizada: null, cstat: null, qtd_itens: 0, qtd_parcelas: 0, alertas: 1, regras: ['P01'] }));
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    await clicarTexto(page, 'button', 'Só PDF');
    await espera(300);
    t = await textoDaTela(page);
    confere('S13: o filtro "Só PDF" mostra só a registrada sem XML', /Notas na lista\s*1/.test(t) && /Só PDF/.test(t), t.slice(t.indexOf('Notas na lista'), t.indexOf('Notas na lista') + 300));
    await clicarTexto(page, 'button', 'Abrir');
    await page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    jp = await textoDaJanela();
    confere('S13: a janela dela não oferece baixar XML e explica o achado', !/Baixar o XML/.test(jp) && /Registrada só pelo PDF/.test(jp), jp.slice(0, 700));
    await fechaJanela();
    NOTAS.pop();

    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirAba(page);
    await soltarPdfs(arqsPdf.semXml, arqsPdf.imagem);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'pdf-celular.png'), fullPage: true });
    confere('S13: em 390 px os PDFs lidos não criam rolagem lateral', await semRolagemLateral(page));
    await page.setViewport({ width: 1280, height: 900 });
    await abrirAba(page);
    await soltarPdfs(arqsPdf.guardada, arqsPdf.semXml, arqsPdf.imagem, arqsPdf.frete);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'pdf-lidos.png') , fullPage: true });
    pdfsSimulados = [];

    // ═══ S14: as notas de serviço (NFS-e), 08/12/2026 ═══
    const NF = await import(require('url').pathToFileURL(path.join(__dirname, 'nfse_inventada.mjs')).href);
    const folha = (o) => NF.pdfDasLinhas(NF.folhaV2(o));
    const arqsNfse = {
      boa: bin('servico15.pdf', folha({ numero: 15 })),
      retida: bin('servico16.pdf', folha({ numero: 16, valor: 390, liquido: 382.2, iss: 7.8, descricao: ['Retirada de entulho inventado'] })),
      cancelada: bin('servico17.pdf', folha({ numero: 17, valor: 9000, cancelada: true })),
      fora: bin('servico18.pdf', folha({ numero: 18, toma: NF.FORA })),
      xml15: arq('servico15.xml', NF.xmlNfse({ numero: 15 })),
      xml19: arq('servico19.xml', NF.xmlNfse({ numero: 19 })),
      cancelada15: bin('servico15c.pdf', folha({ numero: 15, cancelada: true })),
    };
    const k = (n) => NF.chaveNfse(NF.PRESTADOR, n);
    const doServico = (lista) => lista.filter(x => /storage\/v1\/object\/acn-privado|rpc\/fiscal_/.test(x.url));
    const verServicosDaTela = async () => { await abrirAba(page); const ok = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim() === 'Serviços (NFS-e)'); if (b) { b.click(); return true; } return false; }); await page.waitForFunction(() => /Notas de serviço guardadas/.test(document.body.innerText), { timeout: 15000 }); await espera(600); return ok; };
    modoLista = 'cheia'; modoFretes = 'vazia'; modoServicos = 'vazia'; pdfsSimulados = [];
    await page.setViewport({ width: 1280, height: 900 });
    confere('S14: existe a visão "Serviços (NFS-e)"', await verServicosDaTela());
    t = await textoDaTela(page);
    confere('S14: sem nota guardada diz isso, com a área de soltar na mesma visão', /Nenhuma nota de serviço guardada ainda/.test(t) && !!(await page.$(campoArq)) && !/Notas guardadas/.test(t) && /notas de serviço \(NFS-e\)/.test(t), t.slice(0, 500));

    let antesS = gravacoes.length;
    await soltarPdfs(arqsNfse.boa, arqsNfse.retida, arqsNfse.cancelada, arqsNfse.fora, arqsNfse.xml15, arqsNfse.xml19);
    t = await textoDaTela(page);
    confere('S14: o XML e o PDF da mesma nota viram uma só: 5 notas de serviço lidas, 4 prontas, 1 barrada', /Notas de serviço lidas \(5\)/.test(t) && /Prontas para guardar\s*4/.test(t) && /Barradas\s*1/.test(t) && /XML e PDF/.test(t), t.slice(t.indexOf('Arquivos lidos'), t.indexOf('Arquivos lidos') + 500));
    confere('S14: diz o motivo da barrada, o alerta de retenção e o de cancelada', /Quem tomou o serviço é/.test(t) && /Com imposto retido/.test(t) && /Nota cancelada/.test(t) && /líquido\s*R\$\s*382,20/.test(t), t.slice(t.indexOf('Notas de serviço lidas'), t.indexOf('Notas de serviço lidas') + 900));
    confere('S14: o botão fala só das notas de serviço (4 novas e 3 PDFs)', /Guardar as notas de serviço/.test(t) && /Grava 4 nota\(s\) de serviço nova\(s\), e anexa 3 PDF\(s\)/.test(t), (t.match(/Guardar as notas de serviço.{0,160}/) || [''])[0]);
    confere('S14: não aparece a tabela de notas de produto nem a lista de PDFs delas', !/PDFs lidos/.test(t) && !/Nenhuma nota entre os arquivos lidos/.test(t));
    confere('S14: nada vai ao banco nem ao armazenamento só por ler', doServico(gravacoes.slice(antesS)).length === 0);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'servicos-lidos.png'), fullPage: true });
    await clicarTexto(page, '.acn-fcad-guardar button', 'Guardar');
    await page.waitForFunction(() => /Guardado: /.test(document.body.innerText), { timeout: 30000 });
    let envS = doServico(gravacoes.slice(antesS));
    const ordemS = envS.map(x => /storage/.test(x.url) ? 'arquivo' : x.url.split('rpc/')[1].split('?')[0]);
    confere('S14: primeiro as notas, depois os 3 arquivos, depois a ligação; nada vai à função das notas de produto', JSON.stringify(ordemS) === JSON.stringify(['fiscal_servico_guardar', 'arquivo', 'arquivo', 'arquivo', 'fiscal_servico_pdf_anexar']), JSON.stringify(ordemS));
    const corpoS = JSON.parse((envS.find(x => /servico_guardar/.test(x.url)) || {}).corpo || '{}');
    const por = new Map((corpoS.p_notas || []).map(n => [Number(n.numero), n]));
    confere('S14: vão as 4 (15, 16, 17 e 19); a de fora não vai', [...por.keys()].sort().join(',') === '15,16,17,19', [...por.keys()].join(','));
    confere('S14: a 15 vai pelo XML, com o XML junto; a 16 pelo PDF, sem', por.get(15)?.origem === 'xml' && /<NFSe/.test(por.get(15)?.xml || '') && por.get(16)?.origem === 'pdf' && por.get(16)?.xml === null, JSON.stringify([por.get(15)?.origem, por.get(16)?.origem]));
    confere('S14: a 16 leva a retenção e o líquido; a 17 vai como cancelada; o tomador é a ACN', por.get(16)?.iss_retido === true && por.get(16)?.valores.ret_iss === 7.8 && por.get(16)?.valores.valor_liquido === 382.2 && por.get(17)?.cancelada === true && por.get(15)?.cancelada === false && por.get(16)?.tomador_doc === NF.ACN, JSON.stringify(por.get(16)));
    const ligS = JSON.parse((envS.find(x => /pdf_anexar/.test(x.url)) || {}).corpo || '{}').p || [];
    confere('S14: os PDFs vão para a pasta privada das notas de serviço, cada um na sua nota', ligS.length === 3 && ligS.map(l => l.chave).sort().join() === [k(15), k(16), k(17)].sort().join() && ligS.every(l => l.arquivo.startsWith('privado:notas-servico/' + l.chave + '/')), JSON.stringify(ligS));
    t = await textoDaTela(page);
    confere('S14: a resposta conta as 4 novas, os 3 PDFs e a barrada; só a barrada fica na tela', /4 nota\(s\) de serviço nova\(s\)/.test(t) && /3 PDF\(s\) de serviço anexado\(s\)/.test(t) && /1 de serviço barrada\(s\)/.test(t) && /Notas de serviço lidas \(1\)/.test(t), t.slice(0, 900));

    // a lista guardada
    const cabS = (numero, extra = {}) => ({ chave: k(numero), numero, emissao_dia: '2026-11-05', competencia: '2026-11-05', empresa: 'ACN', prestador_doc: NF.PRESTADOR, prestador_nome: 'OFICINA INVENTADA LTDA', prestador_municipio: 'Palhoça / SC', codigo_servico: '141201', local_prestacao: 'Palhoça / SC', simples: 'MEI', iss_retido: false, cancelada: false, so_pdf: true, regras: [], arquivo: 's' + numero + '.pdf', ...extra });
    const valS = (numero, v, extra = {}) => ({ chave: k(numero), valor_servico: String(v), total_retencoes: null, ret_iss: null, ret_irrf: null, ret_inss: null, ret_sociais: null, valor_liquido: String(v), descricao: 'Serviço inventado ' + numero, informacoes: null, ...extra });
    SERVICOS = [cabS(15, { so_pdf: false }), cabS(16, { iss_retido: true }), cabS(17, { cancelada: true })];
    VALORES_SERVICO = [valS(15, 1234.5), valS(16, 390, { total_retencoes: '7.80', ret_iss: '7.80', valor_liquido: '382.20' }), valS(17, 9000)];
    ARQUIVOS_SERVICO = [{ chave: k(15), tipo: 'xml', hash: 'x15', nome: 's15.xml', arquivo: null, anexado_em: '2026-12-08T12:00:00Z' }, { chave: k(16), tipo: 'pdf', hash: 'p16', nome: 'servico-guardado.pdf', arquivo: 'privado:notas-servico/x/p16.pdf', anexado_em: '2026-12-08T12:00:00Z' }];
    modoServicos = 'cheia';
    await verServicosDaTela();
    t = await textoDaTela(page);
    confere('S14: os quadros somam sem a cancelada (1.624,50; retido 7,80; líquido 1.616,70)', /Notas na lista\s*3\s*1 cancelada/.test(t) && /Valor dos serviços\s*R\$\s*1\.624,50/.test(t) && /Impostos retidos\s*R\$\s*7,80/.test(t) && /Líquido\s*R\$\s*1\.616,70/.test(t), t.slice(t.indexOf('Notas na lista'), t.indexOf('Notas na lista') + 400));
    confere('S14: só a linha com PDF tem o link', await page.evaluate(() => [...document.querySelectorAll('.acn-main table tbody tr')].filter(r => [...r.querySelectorAll('a')].some(a => (a.innerText || '').trim() === 'PDF')).length === 1));
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'servicos-lista.png'), fullPage: true });
    await clicarTexto(page, 'button', 'Com retenção'); await espera(300); t = await textoDaTela(page);
    confere('S14: o filtro "Com retenção" deixa só a 16', /Notas na lista\s*1/.test(t) && /Serviço inventado 16/.test(t) && !/Serviço inventado 15/.test(t), t.slice(t.indexOf('Notas na lista'), t.indexOf('Notas na lista') + 300));
    const abrirServico = async (n) => { await page.evaluate((n) => { const tr = [...document.querySelectorAll('.acn-main table tbody tr')].find(r => new RegExp('Serviço inventado ' + n).test(r.innerText)); [...tr.querySelectorAll('button')].find(x => (x.innerText || '').trim() === 'Abrir').click(); }, n); await page.waitForSelector('.acn-fcad-box', { timeout: 8000 }); await espera(300); };
    await abrirServico(16);
    jp = await textoDaJanela();
    confere('S14: a janela mostra quem prestou, o ISS retido, o líquido, a descrição e o PDF; sem XML não oferece baixar', /OFICINA INVENTADA/.test(jp) && /ISS R\$\s*7,80/.test(jp) && /R\$\s*382,20/.test(jp) && /Serviço inventado 16/.test(jp) && /servico-guardado\.pdf/.test(jp) && /Lida do PDF, sem o XML/.test(jp) && !/Baixar o XML/.test(jp), jp.slice(0, 900));
    await fechaJanela();
    await clicarTexto(page, 'button', 'Canceladas'); await espera(300);
    await abrirServico(17);
    confere('S14: a janela da cancelada avisa em vermelho para não pagar', /não pague/.test(await textoDaJanela()) && !!(await page.$('.acn-fcad-box .acn-faixa.tom-erro')));
    await fechaJanela();
    await clicarTexto(page, 'button', 'Todas'); await espera(300);
    await abrirServico(15);
    confere('S14: a que tem XML oferece baixar', /Baixar o XML/.test(await textoDaJanela()));
    const campoS = await page.$('.acn-fcad-box input[aria-label="Escolher o PDF do documento"]');
    antesS = gravacoes.length;
    await campoS.uploadFile(arqsNfse.retida);
    await page.waitForFunction(() => /outra nota de serviço/.test((document.querySelector('.acn-fcad-box') || {}).innerText || ''), { timeout: 20000 }).catch(() => {});
    confere('S14: PDF de OUTRA nota de serviço é recusado, sem subir nada', /é de outra nota de serviço \(16\)/.test(await textoDaJanela()) && doServico(gravacoes.slice(antesS)).length === 0);
    await campoS.uploadFile(arqsNfse.cancelada15);
    for (let i = 0; i < 40 && !gravacoes.slice(antesS).some(x => /servico_pdf_anexar/.test(x.url)); i++) await espera(300);
    envS = doServico(gravacoes.slice(antesS));
    const canc = JSON.parse((envS.find(x => /servico_guardar/.test(x.url)) || {}).corpo || '{}').p_notas || [];
    confere('S14: anexar o PDF carimbado como CANCELADA manda cancelar a nota e depois anexa', canc.length === 1 && canc[0].cancelada === true && canc[0].chave === k(15) && envS.some(x => /pdf_anexar/.test(x.url)), JSON.stringify(envS.map(x => x.url.slice(-40))));
    await fechaJanela();

    await soltarPdfs(arqsNfse.retida);
    t = await textoDaTela(page);
    confere('S14: soltar de novo o que está guardado com outro arquivo diz "Completa a guardada"; nada de "Pronta"', /Completa a guardada/.test(t) && /Anexar os PDFs/.test(t) && /Anexa 1 PDF\(s\)/.test(t), t.slice(0, 900));

    // a janela de uma nota de PRODUTO recusa o PDF de serviço
    await abrirAba(page);
    await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
    await abrirNota10();
    antesS = gravacoes.length;
    await (await page.$('.acn-fcad-box input[aria-label="Escolher o PDF do documento"]')).uploadFile(arqsNfse.boa);
    await page.waitForFunction(() => /nota de SERVIÇO/.test((document.querySelector('.acn-fcad-box') || {}).innerText || ''), { timeout: 20000 }).catch(() => {});
    confere('S14: a janela da nota de produto recusa o PDF de serviço', /este PDF é de uma nota de SERVIÇO \(15\)/.test(await textoDaJanela()) && doServico(gravacoes.slice(antesS)).length === 0);
    await fechaJanela();

    modoServicos = 'erro';
    await verServicosDaTela();
    t = await textoDaTela(page);
    confere('S14: leitura recusada avisa em vermelho e NUNCA diz que não há nota', /Não foi possível ler as notas de serviço/.test(t) && !/Nenhuma nota de serviço guardada ainda/.test(t) && /Tentar de novo/.test(t), t.slice(0, 600));
    modoServicos = 'cheia';

    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await verServicosDaTela();
    confere('S14: em 390 px a lista de serviços não ganha rolagem lateral', await semRolagemLateral(page));
    await soltarPdfs(arqsNfse.fora, arqsNfse.boa);
    confere('S14: em 390 px os serviços lidos também não', await semRolagemLateral(page));
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'servicos-celular.png'), fullPage: true });
    await page.setViewport({ width: 1280, height: 900 });
    modoServicos = 'vazia';

    // ═══ S16: o tipo da nota (08/12/2026): sugestão, confirmação, a planilha antiga e a OP do chassi ═══
    const doTipo = (lista) => lista.filter(g => /rpc\/fiscal_entrada_classificar/.test(g.url));
    const mandado = (lista) => doTipo(lista).flatMap(g => JSON.parse(g.corpo || '{}').p_linhas || []);
    const k10 = chaveDe(FORNECEDOR, 10), k11 = chaveDe(FORNECEDOR, 11), k12 = chaveDe(FORNECEDOR, 12);
    const linhaDaNota = (n) => page.evaluate((num) => { const r = [...document.querySelectorAll('.acn-main table tbody tr')].find(x => (x.innerText || '').trim().startsWith(num + ' / série')); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }, String(n));
    const abrirNota = async (n) => { await page.evaluate((num) => { const r = [...document.querySelectorAll('.acn-main table tbody tr')].find(x => (x.innerText || '').trim().startsWith(num + ' / série')); [...r.querySelectorAll('button')].find(b => (b.innerText || '').trim() === 'Abrir').click(); }, String(n)); await page.waitForSelector('.acn-fcad-box select[aria-label="Tipo da nota"], .acn-fcad-box .acn-fcad-resultado', { timeout: 10000 }); await page.waitForFunction(() => /Tipo da nota/i.test(document.querySelector('.acn-fcad-box')?.innerText || '') && /Itens \(/i.test(document.querySelector('.acn-fcad-box')?.innerText || ''), { timeout: 15000 }); await espera(400); };
    const janela = () => page.evaluate(() => (document.querySelector('.acn-fcad-box')?.innerText || '').replace(/\s+/g, ' '));
    const fecharJanela = () => page.evaluate(() => document.querySelector('.acn-fcad-box button[aria-label="Fechar"]')?.click());
    const botao = (rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('button')].find(x => (x.innerText || '').trim() === r); return b ? { existe: true, desligado: b.disabled } : { existe: false }; }, rotulo);
    const abrirLista = async () => { await abrirAba(page); await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 }); await espera(900); };
    modoLista = 'cheia'; modoTipos = 'vazio'; ligacao = 'nenhuma'; ligacaoParcial = false;
    const antesTipo = gravacoes.length;
    await abrirLista();
    t = await textoDaTela(page);
    confere('S16: a lista ganha a coluna Tipo: a remessa já vem com sugestão, a outra "A classificar" e a cancelada sem nada', /Sugestão: Remessa de cliente/.test(await linhaDaNota(10)) && /A classificar/.test(await linhaDaNota(11)) && !/Sugestão|A classificar/.test(await linhaDaNota(12)), [await linhaDaNota(10), await linhaDaNota(11), await linhaDaNota(12)].join(' | '));
    confere('S16: o quadro conta 2 a classificar, 1 com sugestão, e o botão fala em 1', /A classificar\s*2\s*1 com sugestão/.test(t) && (await botao('Confirmar sugestões (1)')).existe, t.slice(t.indexOf('Notas na lista'), t.indexOf('Notas na lista') + 250));
    await abrirNota(10);
    let jt = await janela();
    confere('S16: a janela diz a sugestão e o porquê, o CFOP de entrada (2901, fornecedor de fora) e a OP do chassi', /Sugestão: Remessa de cliente/.test(jt) && /CFOP 5901/.test(jt) && /CFOP de entrada: 2901/.test(jt) && /OP A9999\.2611/.test(jt) && /9BWZZZ377VT004251/.test(jt) && !/OP A1111/.test(jt), jt.slice(0, 900));
    confere('S16: só abrir não grava nada', doTipo(gravacoes.slice(antesTipo)).length === 0);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'tipo-janela.png') });
    await clicarTexto(page, '.acn-fcad-box button', 'Confirmar o tipo');
    await page.waitForFunction(() => /Tipo guardado\./.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    let m = mandado(gravacoes.slice(antesTipo));
    confere('S16: confirmar manda o tipo sugerido, como pessoa e sem classificação anterior', m.length === 1 && m[0].chave === k10 && m[0].tipo === 'remessa_cliente' && m[0].origem === 'pessoa' && m[0].antes === null && m[0].detalhe === null, JSON.stringify(m));
    await fecharJanela();

    // com uma classificação guardada
    modoTipos = 'cheio';
    await abrirLista();
    confere('S16: a nota classificada mostra o tipo com o detalhe e o CFOP calculado (2556)', /Uso e consumo · Combustível/.test(await linhaDaNota(10)) && /CFOP 2556/.test(await linhaDaNota(10)), await linhaDaNota(10));
    await abrirNota(10);
    jt = await janela();
    confere('S16: a janela diz que veio da planilha e mostra o CFOP que ela trazia, diferente do calculado', /veio da planilha em 07\/12\/2026/.test(jt) && /Na planilha o CFOP era 2101/.test(jt), jt.slice(0, 700));
    confere('S16: sem mudar nada o "Salvar o tipo" fica desligado', (await botao('Salvar o tipo')).desligado === true);
    await page.select('.acn-fcad-box select[aria-label="Tipo da nota"]', 'revenda');
    await page.click('.acn-fcad-box input[type="checkbox"]');
    await page.waitForSelector('.acn-fcad-box select[aria-label="Tipo do item 2"]', { timeout: 8000 });
    await page.select('.acn-fcad-box select[aria-label="Tipo do item 2"]', 'ativo');
    await espera(300);
    confere('S16: com um item diferente o CFOP mostra os dois', /CFOP de entrada: 2102, 2551/.test(await janela()), (await janela()).slice(0, 900));
    const antesMuda = gravacoes.length;
    await clicarTexto(page, '.acn-fcad-box button', 'Salvar o tipo');
    await page.waitForFunction(() => /Tipo guardado\./.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    m = mandado(gravacoes.slice(antesMuda));
    confere('S16: mudar leva o horário que a tela leu, o item diferente e tira o detalhe do uso e consumo', m.length === 1 && m[0].tipo === 'revenda' && m[0].detalhe === null && m[0].antes === TIPO_EM && m[0].itens?.['2']?.tipo === 'ativo', JSON.stringify(m));
    modoClassificar = 'erro';
    await page.select('.acn-fcad-box select[aria-label="Tipo da nota"]', 'industrializacao');
    await clicarTexto(page, '.acn-fcad-box button', 'Salvar o tipo');
    await page.waitForFunction(() => /Outra pessoa mudou/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
    confere('S16: a recusa do banco aparece em vermelho, sem dizer que guardou', /Outra pessoa mudou o tipo desta nota/.test(await janela()) && !/Tipo guardado/.test(await janela()) && !!(await page.$('.acn-fcad-box .acn-faixa.tom-erro')), (await janela()).slice(0, 900));
    modoClassificar = 'ok';
    await fecharJanela();

    // filtro
    modoTipos = 'vazio';
    await abrirLista();
    await page.select('.acn-main select[aria-label="Tipo da nota"]', 'a_classificar');
    await espera(500);
    confere('S16: o filtro "A classificar" tira a cancelada', (await linhaDaNota(10)) !== '' && (await linhaDaNota(11)) !== '' && (await linhaDaNota(12)) === '');
    await page.select('.acn-main select[aria-label="Tipo da nota"]', 'todos');

    // confirmar em lote
    const antesLoteT = gravacoes.length;
    await clicarTexto(page, 'button', 'Confirmar sugestões (1)');
    await page.waitForSelector('.acn-fcad-box input[aria-label="Confirmar a nota 10"]', { timeout: 10000 });
    jt = await janela();
    confere('S16: a janela das sugestões traz a nota marcada, com o CFOP e o porquê', await page.evaluate(() => document.querySelector('.acn-fcad-box input[aria-label="Confirmar a nota 10"]').checked) && /2901/.test(jt) && /Remessa para industrialização/.test(jt) && !/BETA ELETRICA/.test(jt), jt.slice(0, 600));
    await page.click('.acn-fcad-box input[aria-label="Confirmar a nota 10"]');
    await espera(200);
    confere('S16: desmarcando, não há o que confirmar', (await botao('Confirmar 0 nota(s)')).desligado === true);
    await page.click('.acn-fcad-box input[aria-label="Confirmar a nota 10"]');
    await clicarTexto(page, '.acn-fcad-box button', 'Confirmar 1 nota(s)');
    await page.waitForFunction(() => /Tipo guardado em 1 nota/.test(document.body.innerText) && !document.querySelector('.acn-fcad-box'), { timeout: 15000 }).catch(() => {});
    m = mandado(gravacoes.slice(antesLoteT));
    confere('S16: o lote manda só a marcada, e a janela fecha', m.length === 1 && m[0].chave === k10 && m[0].origem === 'pessoa' && !(await page.$('.acn-fcad-box')), JSON.stringify(m));

    // a planilha antiga
    const XL = require('xlsx');
    const planilhaTipos = (nome, linhas) => { const p = path.join(pasta, nome); const wb = XL.utils.book_new(); XL.utils.book_append_sheet(wb, XL.utils.json_to_sheet(linhas), 'Documentos'); XL.writeFile(wb, p); return p; };
    const lt = (chave, desc, cfop) => ({ 'TIPO NF': 2001, CFOP: cfop, 'DESCRIÇÃO TIPO NF': desc, ChaveAcesso: chave, NumeroDocumento: Number(chave.slice(25, 34)) });
    const ptipos = planilhaTipos('tipos.xlsx', [lt(k10, 'INDUSTRIALIZAÇÃO', 2101), lt(k11, 'INDUSTRIALIZAÇÃO', '1556 / 1101'), lt(k12, 'REVENDA', 2102), lt(chaveDe(FORNECEDOR, 77), 'REVENDA', 2102)]);
    const antesPlan = gravacoes.length;
    await clicarTexto(page, 'button', 'Trazer da planilha');
    await page.waitForSelector('input[type="file"][aria-label="Escolher a planilha de tipos"]', { timeout: 10000 });
    await (await page.$('input[type="file"][aria-label="Escolher a planilha de tipos"]')).uploadFile(ptipos);
    await page.waitForFunction(() => /Nota não guardada: 1/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
    jt = await janela();
    confere('S16: a planilha mostra o que é pronto, o que pede conferência e o que fica de fora', /Conferir: 1/.test(jt) && /Pronta: 1/.test(jt) && /Nota cancelada: 1/.test(jt) && /Nota não guardada: 1/.test(jt) && /A planilha traz dois CFOPs/.test(jt), jt.slice(0, 900));
    confere('S16: a que pede conferência vem desmarcada e a pronta marcada', await page.evaluate(() => document.querySelector('.acn-fcad-box input[aria-label="Guardar a nota 10"]').checked && !document.querySelector('.acn-fcad-box input[aria-label="Guardar a nota 11"]').checked));
    confere('S16: só ler a planilha não grava', doTipo(gravacoes.slice(antesPlan)).length === 0);
    if (process.env.FOTOS) await page.screenshot({ path: path.join(process.env.FOTOS, 'tipo-planilha.png') });
    await clicarTexto(page, '.acn-fcad-box button', 'Guardar o tipo de 1 nota(s)');
    await page.waitForFunction(() => /pela planilha./.test(document.body.innerText) && !document.querySelector('.acn-fcad-box'), { timeout: 15000 }).catch(() => {});
    m = mandado(gravacoes.slice(antesPlan));
    confere('S16: vai só a pronta, como "planilha", com o CFOP dela', m.length === 1 && m[0].chave === k10 && m[0].origem === 'planilha' && m[0].tipo === 'industrializacao' && m[0].cfop_planilha === '2101', JSON.stringify(m));
    await clicarTexto(page, 'button', 'Trazer da planilha');
    await page.waitForSelector('input[type="file"][aria-label="Escolher a planilha de tipos"]', { timeout: 10000 });
    await (await page.$('input[type="file"][aria-label="Escolher a planilha de tipos"]')).uploadFile(sat.outra);
    await page.waitForFunction(() => /não é a planilha com a classificação/.test(document.body.innerText), { timeout: 20000 }).catch(() => {});
    confere('S16: planilha de outra coisa é recusada com o motivo', /não é a planilha com a classificação/.test(await janela()) && !/Guardar o tipo de/.test(await janela()));
    await fecharJanela();
    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirLista();
    confere('S16: em 390 px a lista com a coluna Tipo não ganha rolagem lateral', await semRolagemLateral(page));
    await page.setViewport({ width: 1280, height: 900 });
    modoTipos = 'erro';
    await abrirLista();
    t = await textoDaTela(page);
    confere('S16: leitura recusada avisa em vermelho, não diz "a classificar" nem oferece gravar', /Não foi possível ler tudo sobre o tipo/.test(t) && /não lido/.test(await linhaDaNota(10)) && /A classificar\s*—/.test(t) && !(await botao('Trazer da planilha')).existe, t.slice(0, 800));
    modoTipos = 'vazio';

    // ═══ S10: a visão "Conferir com o SAT" (04/12/2026): a planilha da Fazenda cruzada com os XMLs guardados ═══
    const abrirSat = async (comLista = true) => {
      await page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForFunction(() => /Notas guardadas|Não foi possível ler/.test(document.body.innerText), { timeout: 25000 });
      if (comLista) await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 20000 });
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => /^Conferir com o SAT/.test((x.innerText || '').trim())); if (b) b.click(); });
      await page.waitForSelector('input[type="file"][aria-label="Escolher a planilha do SAT"]', { timeout: 15000 });
    };
    const soltarSat = async (arquivo, esperar) => {
      const campo = await page.$('input[type="file"][aria-label="Escolher a planilha do SAT"]');
      await campo.uploadFile(arquivo);
      await page.waitForFunction((re) => new RegExp(re).test(document.body.innerText), { timeout: 20000 }, esperar);
      await espera(400);
    };
    const linhasSat = () => page.evaluate(() => [...document.querySelectorAll('table[data-teste="sat-tabela"] tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    const chipSat = (rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main button')].find(x => (x.innerText || '').trim().replace(/\s*\d+$/, '') === r); if (b) { b.click(); return true; } return false; }, rotulo);
    modoLista = 'cheia'; ligacao = 'nenhuma'; ligacaoParcial = false;
    const antesSat = gravacoes.length;
    await abrirSat();
    t = await textoDaTela(page);
    confere('S10: a visão "Conferir com o SAT" abre com a área de soltar a planilha e diz que nada é gravado nem enviado', /Solte a planilha do SAT aqui/.test(t) && /nada dela é gravado nem enviado/.test(t) && !/Na relação da Fazenda/.test(t), t.slice(0, 400));
    await soltarSat(sat.mes, 'Na relação da Fazenda');
    t = await textoDaTela(page);
    confere('S10: diz de quem é a relação e o período (6 notas contra a ACN, de 04/11 a 20/11/2026)', /sat_nov\.xlsx: 6 nota\(s\) emitida\(s\) contra a ACN, de 04\/11\/2026 a 20\/11\/2026/.test(t), t.slice(t.indexOf('sat_nov'), t.indexOf('sat_nov') + 200));
    confere('S10: os KPIs contam 6 na relação (4 autorizadas, 2 canceladas), 1 com XML e 3 sem', /Na relação da Fazenda\s*6\s*4 autorizada\(s\) · 2 cancelada\(s\)/.test(t) && /Com XML guardado\s*1\s*de 4/.test(t) && /Falta o XML\s*3/.test(t), t.slice(t.indexOf('Na relação'), t.indexOf('Na relação') + 300));
    confere('S10: o que falta soma em centavos (1.500,50 + 99,90 + 0,10 = 1.600,50) e conta 2 fornecedores', /2 fornecedor\(es\) · R\$\s*1\.600,50/.test(t), (t.match(/Falta o XML[^P]{0,80}/) || [''])[0]);
    confere('S10: a faixa vermelha diz quantas faltam e a quem pedir (quem deve mais vem primeiro)', /3 nota\(s\) autorizada\(s\) na Fazenda ainda não têm XML guardado/.test(t) && /Quem mais deve: BETA ELETRICA INVENTADA \(2\), ALFA PECAS INVENTADA \(1\)/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')), t.slice(t.indexOf('3 nota'), t.indexOf('3 nota') + 250));
    let ls = await linhasSat();
    confere('S10: a tela abre mostrando só as 3 notas sem XML, cada uma com o selo "Falta o XML"', ls.length === 3 && ls.every(x => /Falta o XML/.test(x)) && ls.some(x => /^20 \/ série 1/.test(x)) && !ls.some(x => /^10 \//.test(x)), JSON.stringify(ls));
    confere('S10: a cancelada na Fazenda e sem XML NÃO aparece como falta', !ls.some(x => /^23 \//.test(x)));
    confere('S10: a emissão sai do número de série do Excel no dia certo (04/11/2026)', ls.some(x => /^20 \/ série 1 04\/11\/2026/.test(x)), ls[0]);
    await chipSat('Guardadas'); await espera(300); ls = await linhasSat();
    confere('S10: o chip "Guardadas" mostra a nota 10, sem "valor diferente" (200,00 nos dois lados)', ls.length === 1 && /^10 \//.test(ls[0]) && /Guardada/.test(ls[0]) && !/Valor diferente/.test(ls[0]), JSON.stringify(ls));
    await chipSat('Canceladas'); await espera(300); ls = await linhasSat();
    confere('S10: o chip "Canceladas" mostra as 2 canceladas, e a que o sistema já sabe cancelada não vira alerta', ls.length === 2 && ls.every(x => /Cancelada/.test(x) && !/vale no sistema/.test(x)), JSON.stringify(ls));
    await chipSat('Todas'); await espera(300); ls = await linhasSat();
    confere('S10: o chip "Todas" mostra as 6', ls.length === 6, String(ls.length));
    await page.type('input[aria-label="Buscar na relação"]', 'béta'); await espera(400); ls = await linhasSat();
    confere('S10: a busca com acento acha o fornecedor sem acento (3 notas da BETA)', ls.length === 3 && ls.every(x => /BETA ELETRICA/.test(x)), JSON.stringify(ls));

    await soltarSat(sat.atencao, 'sat_atencao\\.xlsx');
    t = await textoDaTela(page);
    confere('S10: cancelada na Fazenda e válida no sistema vira alerta vermelho, com o que fazer', /Pedem atenção\s*2/.test(t) && /1 nota\(s\) foram canceladas na Fazenda e continuam valendo no sistema/.test(t) && /Lance o XML do cancelamento/.test(t), t.slice(t.indexOf('Pedem atenção'), t.indexOf('Pedem atenção') + 200));
    confere('S10: sem nada faltando a faixa verde diz que todas as autorizadas têm XML', /Todas as 1 notas autorizadas desta relação têm o XML guardado/.test(t) && /Falta o XML\s*0/.test(t), t.slice(0, 600));
    await chipSat('Pedem atenção'); await espera(300); ls = await linhasSat();
    confere('S10: "Pedem atenção" traz a cancelada que vale e a de valor diferente, com o valor guardado ao lado', ls.length === 2 && ls.some(x => /Cancelada na Fazenda, vale no sistema/.test(x)) && ls.some(x => /R\$\s*9,99\s*guardado: R\$\s*1,15/.test(x) && /Valor diferente/.test(x)), JSON.stringify(ls));

    await soltarSat(sat.emitidas, 'EMITIDAS');
    t = await textoDaTela(page);
    confere('S10: relação das notas EMITIDAS pela empresa é recusada em vermelho e nada é comparado', /Esta relação é das notas EMITIDAS pela empresa/.test(t) && !/Na relação da Fazenda/.test(t) && await page.evaluate(() => !!document.querySelector('.acn-faixa.tom-erro')));
    await soltarSat(sat.outra, 'ChaveAcesso');
    t = await textoDaTela(page);
    confere('S10: planilha que não é a do SAT é recusada com o motivo', /não parece a relação de notas do SAT/.test(t) && !/Na relação da Fazenda/.test(t));

    modoLista = 'erro';
    await abrirSat(false);
    await soltarSat(sat.mes, 'Não foi possível ler as notas guardadas no sistema');
    t = await textoDaTela(page);
    confere('S10: com a leitura das notas guardadas recusada NADA é comparado (nunca diz que falta XML)', /nada foi comparado/.test(t) && !/Falta o XML\s*\d/.test(t) && !/ainda não têm XML guardado/.test(t) && /Tentar de novo/.test(t), t.slice(0, 500));
    modoLista = 'cheia';

    await page.setViewport({ width: 390, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await abrirSat();
    await soltarSat(sat.mes, 'Na relação da Fazenda');
    confere('S10: em 390 px a conferência não ganha rolagem lateral', await semRolagemLateral(page));
    await page.setViewport({ width: 1280, height: 900 });
    confere('S10: a conferência não grava nada (nenhuma gravação desde que a visão abriu)', gravacoes.slice(antesSat).filter(g => !/ver_como_encerrar|\/auth\//.test(g.url)).length === 0, JSON.stringify(gravacoes.slice(antesSat).map(g => g.url)));

    // ═══ S8: a mesma aba dentro de Compras e do Financeiro (03/12/2026) ═══
    await page.setViewport({ width: 1280, height: 900 });
    for (const [tela, rotulo] of [['compras', 'Notas de entrada'], ['financeiro', 'Notas de entrada']]) {
      await page.goto(BASE + '#/' + tela + '/entrada', { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await esperarSistema(page);
      await page.waitForFunction(() => /Notas guardadas/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
      await page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
      t = await textoDaTela(page);
      const abaMarcada = await page.evaluate(() => [...document.querySelectorAll('.acn-main [role="tab"][aria-selected="true"]')].map(b => (b.innerText || '').trim()));
      confere(`S8: ${tela}: o endereço #/${tela}/entrada abre a aba com a lista e a aba "${rotulo}" fica marcada`, /ALFA PECAS INVENTADA/.test(t) && abaMarcada.some(x => x.startsWith(rotulo)), JSON.stringify(abaMarcada) + ' ' + daLista(t).slice(0, 200));
      confere(`S8: ${tela}: tem a área de soltar XML (quem vê valores lança)`, !!(await page.$('input[type="file"][aria-label="Escolher arquivos XML"]')));
    }

    confere('sem erro de console nem exceção de página', consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d|Histórico de alterações NÃO gravado/.test(e)).length === 0 && falhasDePagina.length === 0, JSON.stringify([consoleErros.filter(e => !/Failed to load resource|net::ERR|status of 5\d\d|status of 4\d\d|Histórico de alterações NÃO gravado/.test(e)).slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
  } finally {
    await ctx.browser.close();
  }

  // ═══ S7: quem não vê valores (outra sessão) ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Admin', ver_valores: false }, simular: (url) => simular(url), escritaSimulada: (url, metodo, corpo) => respostaDaGravacao(url, metodo, corpo) });
  try {
    modoLista = 'cheia';
    await semValores.page.goto(BASE + '#/fiscal/entrada', { waitUntil: 'domcontentloaded' });
    await semValores.page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(semValores.page);
    await semValores.page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 25000 });
    const t = await textoDaTela(semValores.page);
    confere('S7: quem não vê valores consulta a lista mas não tem a área de soltar XML (o XML traz valores)', !(await semValores.page.$('input[type="file"][aria-label="Escolher arquivos XML"]')) && /Carregar XML é só de quem tem a aba/.test(t), t.slice(0, 300));
    confere('S7: nenhum valor em reais aparece (sem coluna Valor nem KPI de valor)', !/Valor da lista/.test(t) && !/R\$\s*\d/.test(t) && !/<th>Valor<\/th>/.test(await semValores.page.content()), t.slice(0, 300));
    await clicarTexto(semValores.page, 'button', 'Abrir');
    await semValores.page.waitForSelector('.acn-fcad-box', { timeout: 8000 });
    await espera(600);
    const j = await semValores.page.evaluate(() => document.querySelector('.acn-fcad-box').innerText.replace(/\s+/g, ' '));
    confere('S7: a janela da nota sem valores não traz preço, cobrança nem o botão do XML', !/R\$/.test(j) && !/Cobrança/i.test(j) && !/Baixar o XML/.test(j), j.slice(0, 300));
    // a conferência com o SAT, para quem não vê valores: conta o que falta, sem nenhum valor em reais
    await semValores.page.evaluate(() => { const b = document.querySelector('.acn-fcad-box button[aria-label="Fechar"]'); if (b) b.click(); });
    await semValores.page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main button')].find(x => /^Conferir com o SAT/.test((x.innerText || '').trim())); if (b) b.click(); });
    await semValores.page.waitForSelector('input[type="file"][aria-label="Escolher a planilha do SAT"]', { timeout: 15000 });
    await (await semValores.page.$('input[type="file"][aria-label="Escolher a planilha do SAT"]')).uploadFile(sat.mes);
    await semValores.page.waitForFunction(() => /Na relação da Fazenda/.test(document.body.innerText), { timeout: 20000 });
    await espera(400);
    const ts = await textoDaTela(semValores.page);
    confere('S7: a conferência com o SAT conta as 3 que faltam e não mostra nenhum valor em reais (nem coluna Valor)', /Falta o XML\s*3\s*2 fornecedor\(es\)/.test(ts) && !/R\$/.test(ts) && !(await semValores.page.evaluate(() => [...document.querySelectorAll('table[data-teste="sat-tabela"] th')].some(th => /Valor/.test(th.innerText)))), ts.slice(ts.indexOf('Falta o XML'), ts.indexOf('Falta o XML') + 150));
    confere('S7: nada foi gravado', fiscais(semValores.gravacoes).length === 0, JSON.stringify(fiscais(semValores.gravacoes).map(g => g.url)));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S7): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  // ═══ S15: quem só tem o Compras não vê as notas de serviço (08/12/2026) ═══
  const compras = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Compras', ver_valores: true, abas_permitidas: ['compras'] }, simular: (url) => simular(url), escritaSimulada: (url, metodo, corpo) => respostaDaGravacao(url, metodo, corpo) });
  try {
    modoLista = 'cheia'; modoServicos = 'cheia';
    const lidosDoBanco = [];
    compras.page.on('request', (r) => { if (/rest\/v1\/fiscal_servicos/.test(r.url())) lidosDoBanco.push(r.url()); });
    await compras.page.goto(BASE + '#/compras/entrada', { waitUntil: 'domcontentloaded' });
    await compras.page.reload({ waitUntil: 'domcontentloaded' });
    await esperarSistema(compras.page);
    await compras.page.waitForFunction(() => /ALFA PECAS INVENTADA/.test(document.body.innerText), { timeout: 30000 });
    let t = await textoDaTela(compras.page);
    confere('S15: o Compras vê a coluna Tipo com a sugestão, mas não confirma nem traz planilha', /Sugestão: Remessa de cliente/.test(t) && !/Confirmar sugestões/.test(t) && !/Trazer da planilha/.test(t), t.slice(0, 900));
    confere('S15: o Compras não tem a visão "Serviços (NFS-e)" nem lê as tabelas delas', !/Serviços \(NFS-e\)/.test(t) && !/notas de serviço \(NFS-e\)/.test(t) && lidosDoBanco.length === 0, t.slice(0, 300) + ' ' + lidosDoBanco.length);
    const NF = await import(require('url').pathToFileURL(path.join(__dirname, 'nfse_inventada.mjs')).href);
    const p = path.join(pasta, 'servico-compras.pdf'); fs.writeFileSync(p, NF.pdfDasLinhas(NF.folhaV2({ numero: 15 })));
    const antes = compras.gravacoes.length;
    await (await compras.page.$('input[type="file"][aria-label="Escolher arquivos XML"]')).uploadFile(p);
    await compras.page.waitForFunction(() => /ficaram de fora/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
    t = await textoDaTela(compras.page);
    confere('S15: soltando uma, a tela diz que ficou de fora e o Guardar fica desligado', /1 nota\(s\) de serviço ficaram de fora/.test(t) && !/Notas de serviço lidas/.test(t) && await compras.page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-guardar button')].find(x => (x.innerText || '').trim() === 'Guardar'); return !!b && b.disabled; }) && compras.gravacoes.slice(antes).filter(g => /rpc\/fiscal_|storage/.test(g.url)).length === 0, t.slice(0, 700));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S15): ' + (e && e.stack || e));
  } finally {
    await compras.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
