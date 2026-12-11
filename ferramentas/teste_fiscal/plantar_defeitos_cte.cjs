// Planta defeitos de propósito, um de cada vez, e confere que o teste do frete (CT-e) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_cte.cjs).
// Rode com o servidor de desenvolvimento PARADO. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const CTE = 'src/FiscalCte.ts', XML = 'src/FiscalXml.ts';
const defeitos = [
  // ── o leitor ──
  [XML, 'o frete é lido como nota', "if (infCte) return lerCte(arquivo, raiz, infCte);", ""],
  [XML, 'transportadora não é lida', "emitCnpj: texto(emit, 'CNPJ'), emitNome: limpar(texto(emit, 'xNome')), emitUf: texto(emit, 'enderEmit', 'UF'),", "emitCnpj: '', emitNome: '', emitUf: '',"],
  [XML, 'tomador sempre o destinatário', "const papel = PAPEIS_DO_TOMADOR[Number(texto(toma, 'toma') || '9')];", "const papel = PAPEIS_DO_TOMADOR[3];"],
  [XML, 'tomador "outro" se perde', "const tomador = papel ? filho(inf, papel[1]) : toma;", "const tomador = papel ? filho(inf, papel[1]) : undefined;"],
  [XML, 'valor do frete não é lido', "valorPrestacao: numero(texto(inf, 'vPrest', 'vTPrest'))", "valorPrestacao: null"],
  [XML, 'ICMS do frete não é lido', "valorICMS: numero(texto(filho(inf, 'imp', 'ICMS')?.filhos[0], 'vICMS'))", "valorICMS: null"],
  [XML, 'valor da carga não é lido', "valorCarga: numero(texto(norm, 'infCarga', 'vCarga'))", "valorCarga: null"],
  [XML, 'notas transportadas não são lidas', "filhos(filho(norm, 'infDoc'), 'infNFe')", "filhos(filho(norm, 'infDoc'), 'infNFeX')"],
  [XML, 'observação suja', "observacao: limpar(texto(inf, 'compl', 'xObs')).slice(0, 2000)", "observacao: texto(inf, 'compl', 'xObs').slice(0, 2000)"],
  [XML, 'não autorizado vira autorizado', "slice(0, 2000), autorizada: cStat ? (cStat === '100' || cStat === '150') : null", "slice(0, 2000), autorizada: cStat ? true : null"],
  [XML, 'evento do frete sem a chave', "chave: texto(infEvento, 'chNFe') || texto(infEvento, 'chCTe'),", "chave: texto(infEvento, 'chNFe'),"],
  [XML, 'situação do evento do frete se perde', "const ret = achar(raiz, 'retEvento') || achar(raiz, 'retEventoCTe');", "const ret = achar(raiz, 'retEvento');"],
  [XML, 'motivo do cancelamento do frete se perde', "texto: (achar(det, 'xCorrecao')?.texto || achar(det, 'xJust')?.texto || '').trim(),", "texto: texto(det, 'xCorrecao') || texto(det, 'xJust'),"],
  // ── a empresa e a conferência ──
  [CTE, 'tomador nosso não define a empresa', "if (tomador) return { codigo: tomador.codigo, pagoPorNos: true };", ""],
  [CTE, 'pago por outro aparece como pago por nós', "return parte ? { codigo: parte.codigo, pagoPorNos: false } : null;", "return parte ? { codigo: parte.codigo, pagoPorNos: true } : null;"],
  [CTE, 'chave errada não bloqueia', "if (!chaveDeCteValida(soDigitos(c.chave))) ach('C01'", "if (false) ach('C01'"],
  [CTE, 'dígito verificador não é conferido', "return (r < 2 ? 0 : 11 - r) === Number(chave[43]);", "return true;"],
  [CTE, 'frete alheio não bloqueia', "if (!dona) ach('C02'", "if (false) ach('C02'"],
  [CTE, 'não autorizado não bloqueia', "if (c.autorizada === false) ach('C03'", "if (false) ach('C03'"],
  [CTE, 'sem protocolo bloqueia', "ach('C04', 'alerta'", "ach('C04', 'bloqueia'"],
  [CTE, 'não avisa quando o outro lado paga', "if (dona && !dona.pagoPorNos) ach('C05'", "if (false) ach('C05'"],
  [CTE, 'não avisa sem valor', "if (c.valorPrestacao == null || c.valorPrestacao <= 0) ach('C06'", "if (false) ach('C06'"],
  [CTE, 'valor zero vale', "c.valorPrestacao == null || c.valorPrestacao <= 0", "c.valorPrestacao == null"],
  [CTE, 'complemento não avisa', "if (c.tpCTe && c.tpCTe !== '0') ach('C07'", "if (false) ach('C07'"],
  [CTE, 'futuro não avisa', "if (dia && hoje && dia > hoje) ach('C08'", "if (false) ach('C08'"],
  [CTE, 'emissão de hoje avisa', "dia > hoje) ach('C08'", "dia >= hoje) ach('C08'"],
  // ── o que vai ao banco ──
  [CTE, 'frete alheio gera registro', "|| !dona || !xml) return null;", "|| !xml) return null;"],
  [CTE, 'frete sem XML gera registro', "|| !dona || !xml) return null;", "|| !dona) return null;"],
  [CTE, 'as partes não vão', "partes: c.partes.map(soDigitos),", "partes: [],"],
  [CTE, 'as notas transportadas não vão', "nfe_chaves: c.nfeChaves.map(soDigitos).filter(k => k.length === 44),", "nfe_chaves: [],"],
  [CTE, 'o valor ausente vira zero', "const nulo = (v: number | null | undefined) => (v == null ? null : v);", "const nulo = (v: number | null | undefined) => (v == null ? 0 : v);"],
  [CTE, 'a série se perde', "serie: c.serie === '' ? null : Number(soDigitos(c.serie)),", "serie: null,"],
  // ── a lista ──
  [CTE, 'chave de nota vira de frete', "['57', '67'].includes(soDigitos(chave).slice(20, 22));", "['55', '57', '67'].includes(soDigitos(chave).slice(20, 22));"],
  [CTE, 'número da nota sai errado da chave', "numero: Number(k.slice(25, 34))", "numero: Number(k.slice(25, 33))"],
  [CTE, 'filtro de empresa é ignorado', "if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;", ""],
  [CTE, 'filtro de quem paga é ignorado', "if (f.pagador !== 'todos' && l.pago_por_nos !== (f.pagador === 'nos')) return false;", ""],
  [CTE, 'busca pelo número da nota transportada some', " || (l.nfe_chaves || []).some(k => String(notaDaChave(k).numero) === digitos)", ""],
  [CTE, 'busca não ignora o acento', ".normalize('NFD')", ""],
  [CTE, 'resumo soma o cancelado', "if (canceladas.has(l.chave)) { cancelados++; continue; }", "if (canceladas.has(l.chave)) { cancelados++; }"],
  [CTE, 'resumo soma o pago pelo outro lado', "if (!l.pago_por_nos) continue;", ""],
  [CTE, 'resumo soma em número quebrado', "else soma += Math.round(v * 100);", "else soma += v * 100;"],
  [CTE, 'resumo mostra total a quem não vê valores', "total: valores ? soma / 100 : null", "total: soma / 100"],
  [CTE, 'resumo esconde o que está sem valor', "if (v == null) semValor++; else", "if (v == null) soma += 0; else"],
  // ── P4 (11/12/2026): as duplicatas viram os títulos do frete ──
  [XML, 'as duplicatas não são lidas', "parcelas: filhos(filho(norm, 'cobr'), 'dup').map(", "parcelas: [].map("],
  [XML, 'o vencimento da duplicata leva a hora', "? texto(d, 'dVenc').slice(0, 10) : '', valor: numero(texto(d, 'vDup'))", "? texto(d, 'dVenc') : '', valor: numero(texto(d, 'vDup'))"],
  [CTE, 'as parcelas não vão ao banco', "parcelas: (c.parcelas || []).filter(", "parcelas: [].filter("],
  [CTE, 'a duplicata de valor zero vira título', '.filter(p => p.valor != null && p.valor > 0)', '.filter(p => p.valor != null)'],
  [CTE, 'o dia ilegível da duplicata vai ao banco', 'vencimento: diaDe(p.vencimento) || null', 'vencimento: p.vencimento || null'],
];
let pegos = 0, total = 0, semAncora = 0;
const originais = new Map();
try {
  for (const [arq, nome, de, para] of defeitos) {
    if (!originais.has(arq)) originais.set(arq, fs.readFileSync(arq, 'utf8'));
    const orig = originais.get(arq);
    if (!orig.includes(de)) { console.log('ÂNCORA NÃO ACHADA:', nome); semAncora++; continue; }
    total++;
    fs.writeFileSync(arq, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_cte.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of originais) fs.writeFileSync(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total && !semAncora ? 0 : 1;
