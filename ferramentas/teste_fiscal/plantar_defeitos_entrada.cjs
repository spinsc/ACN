// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da entrada os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_entrada.cjs).
// Cada defeito diz o arquivo, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const ENT = 'src/FiscalEntrada.ts', XML = 'src/FiscalXml.ts';
const defeitos = [
  // ── a conferência ──
  [ENT, 'chave errada não bloqueia', "if (!chaveDeNotaValida(soDigitos(n.chave))) ach('E01', 'bloqueia'", "if (false) ach('E01', 'bloqueia'"],
  [ENT, 'dígito verificador não é conferido', "return (r < 2 ? 0 : 11 - r) === Number(chave[43]);", "return true;"],
  [ENT, 'chave curta passa', "if (!/^\\d{44}$/.test(chave)) return false;", "if (false) return false;"],
  [ENT, 'nota de outro CNPJ não bloqueia', "if (!empresaDoDestino(n.destDoc, empresas)) {", "if (false) {"],
  [ENT, 'destino compara com pontuação', "return empresas.find(e => soDigitos(e.cnpj) === d) || null;", "return empresas.find(e => e.cnpj === String(destDoc)) || null;"],
  [ENT, 'nota não autorizada não bloqueia', "if (n.autorizada === false) ach('E03', 'bloqueia'", "if (false) ach('E03', 'bloqueia'"],
  [ENT, 'sem protocolo bloqueia', "if (n.autorizada === null) ach('E04', 'alerta'", "if (n.autorizada === null) ach('E04', 'bloqueia'"],
  [ENT, 'sem protocolo é tratado como não autorizada', "if (n.autorizada === false) ach('E03'", "if (n.autorizada !== true) ach('E03'"],
  [ENT, 'modelo diferente de 55 passa', "if (n.modelo && n.modelo !== '55') ach('E05'", "if (false) ach('E05'"],
  [ENT, 'nota entre as duas empresas não avisa', "if (emissora) ach('E06'", "if (false) ach('E06'"],
  [ENT, 'nota sem itens não avisa', "if (!n.itens.length) ach('E07'", "if (false) ach('E07'"],
  [ENT, 'item sem quantidade não avisa', "if (semDado.length) ach('E08'", "if (false) ach('E08'"],
  [ENT, 'quantidade zero vale', "i.quantidade == null || i.quantidade <= 0 || i.valor == null", "i.quantidade == null || i.valor == null"],
  [ENT, 'emissão no futuro não avisa', "if (dia && hoje && dia > hoje) ach('E09'", "if (false) ach('E09'"],
  [ENT, 'emissão de hoje avisa', "dia > hoje) ach('E09'", "dia >= hoje) ach('E09'"],
  [ENT, 'soma dos itens não é conferida', "if (Math.abs(soma - centavos(n.valorProdutos)) > 5) ach('E10'", "if (false) ach('E10'"],
  [ENT, 'tolerância de centavos some', "if (Math.abs(soma - centavos(n.valorProdutos)) > 5)", "if (Math.abs(soma - centavos(n.valorProdutos)) > 0)"],
  [ENT, 'soma das parcelas não é conferida', "if (Math.abs(soma - centavos(n.valorNF)) > 5) ach('E11'", "if (false) ach('E11'"],
  // ── o que vai ao banco ──
  [ENT, 'a empresa não vai no registro', "destinatario_doc: soDigitos(n.destDoc), destinatario_nome: n.destNome || null, empresa: empresa.codigo,", "destinatario_doc: soDigitos(n.destDoc), destinatario_nome: n.destNome || null, empresa: '',"],
  [ENT, 'nota de outro CNPJ gera registro', "if (chave.length !== 44 || numero == null || !soDigitos(n.emitCnpj) || !empresa || !xml) return null;", "if (chave.length !== 44 || numero == null || !soDigitos(n.emitCnpj) || !xml) return null;"],
  [ENT, 'nota sem XML gera registro', "|| !empresa || !xml) return null;", "|| !empresa) return null;"],
  [ENT, 'o dia de emissão passa por fuso', "const emissaoDia = (s: unknown): string => { const m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(String(s ?? '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };", "const emissaoDia = (s: unknown): string => { const d = new Date(String(s ?? '')); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10); };"],
  [ENT, 'o dinheiro da nota some', "valor_nf: nulo(n.valorNF),", "valor_nf: null,"],
  [ENT, 'o valor ausente vira zero', "const nulo = (v: number | null | undefined) => (v == null ? null : v);", "const nulo = (v: number | null | undefined) => (v == null ? 0 : v);"],
  [ENT, 'as parcelas não vão', "parcelas: n.parcelas.map(p => ({", "parcelas: [].map((p: ParcelaLida) => ({"],
  [ENT, 'regras se repetem no registro', "regras: [...new Set(achados.map(a => a.regra))],", "regras: achados.map(a => a.regra),"],
  [ENT, 'o número da nota não é conferido', "const numero = numeroInteiro(n.numero);", "const numero = Number(n.numero) || 1;"],
  // ── a lista ──
  [ENT, 'cancelada não ganha de sem protocolo', "if (canceladas.has(n.chave)) return 'cancelada';", ""],
  [ENT, 'filtro de empresa é ignorado', "if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;", ""],
  [ENT, 'filtro de situação é ignorado', "if (f.situacao !== 'todas' && situacaoDaEntrada(l, canceladas) !== f.situacao) return false;", ""],
  [ENT, 'período não vale na ponta final', "if (f.ate && (!l.emissao_dia || l.emissao_dia > f.ate)) return false;", "if (f.ate && (!l.emissao_dia || l.emissao_dia >= f.ate)) return false;"],
  [ENT, 'nota sem data passa pelo período', "if (f.de && (!l.emissao_dia || l.emissao_dia < f.de)) return false;", "if (f.de && l.emissao_dia && l.emissao_dia < f.de) return false;"],
  [ENT, 'busca não ignora o acento', "const busca = normalizar(f.busca);", "const busca = String(f.busca || '').toUpperCase().trim();"],
  [ENT, 'busca pelo CNPJ some', "soDigitos(l.emitente_cnpj).includes(digitos) || ", ""],
  [ENT, 'resumo soma em número quebrado', "soma += centavos(v); }", "soma += v * 100; }"],
  [ENT, 'resumo soma nota cancelada', "if (valores && s !== 'cancelada') {", "if (valores) {"],
  [ENT, 'resumo mostra total a quem não vê valores', "total: valores ? soma / 100 : null,", "total: soma / 100,"],
  [ENT, 'resumo esconde valor que falta', "if (v == null) semValor++; else", "if (v == null) soma += 0; else"],
  // ── o leitor ──
  [XML, 'quantidade não é lida', "quantidade: numero(texto(prod, 'qCom'))", "quantidade: null"],
  [XML, 'SEM GTIN vira código de barras', "ean: /^\\d{8,14}$/.test(texto(prod, 'cEAN')) ? texto(prod, 'cEAN') :", "ean: texto(prod, 'cEAN') ? texto(prod, 'cEAN') :"],
  [XML, 'IPI do item não é lido', "vIPI: numero(texto(imposto, 'IPI', 'IPITrib', 'vIPI'))", "vIPI: null"],
  [XML, 'ST do item não é lida', "vST: numero(texto(icmsGrupo, 'vICMSST'))", "vST: null"],
  [XML, 'parcelas não são lidas', "parcelas: filhos(filho(infNFe, 'cobr'), 'dup')", "parcelas: filhos(filho(infNFe, 'cobr'), 'dupX')"],
  [XML, 'vencimento da parcela não é lido', "vencimento: /^\\d{4}-\\d{2}-\\d{2}/.test(texto(d, 'dVenc')) ? texto(d, 'dVenc').slice(0, 10) : ''", "vencimento: ''"],
  [XML, 'texto livre não é lido', "infAdic: limpar(texto(infNFe, 'infAdic', 'infCpl')).slice(0, 4000),", "infAdic: '',"],
  [XML, 'número do item só pelo atributo', "d.attrs.nItem || texto(d, 'nItem')", "d.attrs.nItem"],
  [XML, 'número repetido passa para o banco', " && new Set(ditos).size === ditos.length;", ";"],
  [XML, 'item sem número fica com zero', "return servem ? ditos : dets.map((_, i) => i + 1);", "return ditos;"],
  [XML, 'a ordem substitui o número dito', "return servem ? ditos : dets.map((_, i) => i + 1);", "return dets.map((_, i) => i + 1);"],
  [XML, 'nome com marca dupla fica sujo', "emitNome: limpar(texto(emit, 'xNome')), emitUf: texto(emit, 'enderEmit', 'UF'), crt", "emitNome: texto(emit, 'xNome'), emitUf: texto(emit, 'enderEmit', 'UF'), crt"],
  [XML, 'descrição com marca dupla fica suja', "descricao: limpar(texto(prod, 'xProd'))", "descricao: texto(prod, 'xProd')"],
  [XML, 'total dos produtos não é lido', "valorProdutos: numero(texto(infNFe, 'total', 'ICMSTot', 'vProd'))", "valorProdutos: null"],
  [XML, 'valor unitário não é lido', "valorUnit: numero(texto(prod, 'vUnCom'))", "valorUnit: null"],
];
let pegos = 0, total = 0;
const originais = new Map();
try {
  for (const [arq, nome, de, para] of defeitos) {
    if (!originais.has(arq)) originais.set(arq, fs.readFileSync(arq, 'utf8'));
    const orig = originais.get(arq);
    if (!orig.includes(de)) { console.log('ÂNCORA NÃO ACHADA:', nome); continue; }
    total++;
    fs.writeFileSync(arq, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_entrada.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of originais) fs.writeFileSync(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
