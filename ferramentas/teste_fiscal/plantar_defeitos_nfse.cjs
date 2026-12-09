// Planta defeitos de propósito, um de cada vez, e confere que o teste da nota de serviço os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_nfse.cjs).
// Rode com o servidor de desenvolvimento PARADO. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const N = 'src/FiscalNfse.ts', X = 'src/FiscalXml.ts', P = 'src/FiscalPdf.ts';
const defeitos = [
  // ── a chave ──
  [N, 'dígito verificador não é conferido', "p.numero > 0 && digitoDaNfseConfere(chave);", "p.numero > 0;"],
  [N, 'mês 13 vale', "mes >= 1 && mes <= 12 && p.numero > 0", "p.numero > 0"],
  [N, 'número zero vale', "&& p.numero > 0 && digito", "&& digito"],
  // ── ler a folha ──
  [N, 'CNPJ partido perde o fim', "p.x >= c.x - MARGEM_DA_COLUNA && p.x < c.ate - MARGEM_DA_COLUNA", "Math.abs(p.x - c.x) <= MARGEM_DA_COLUNA"],
  [N, 'valor um fio abaixo se perde', "naColuna(linhas[r.i + 1], r) || naColuna(linhas[r.i + 2], r)", "naColuna(linhas[r.i + 1], r)"],
  [N, 'nome quebrado perde a segunda linha', "if (t) partes.push(t); }", "if (t && !partes.length) partes.push(t); }"],
  [N, 'tomador lido no quadro do prestador', "tomaDoc: doc(tomador)", "tomaDoc: doc(prestador)"],
  [N, 'o carimbo de cancelada é ignorado', "cancelada: !!carimbo,", "cancelada: false,"],
  [N, 'qualquer menção a cancelada cancela', "/^(cancelada|substituida)$/.test(semAcento(p.s))", "/(cancelada|substituida)/.test(semAcento(p.s))"],
  [N, 'traço vira zero', "return m ? Number(m[1].replace(/\\./g, '').replace(',', '.')) : null;", "return m ? Number(m[1].replace(/\\./g, '').replace(',', '.')) : 0;"],
  [N, 'milhar vira decimal', "m[1].replace(/\\./g, '').replace(',', '.')", "m[1].replace(',', '.')"],
  [N, 'retenção do ISS lida como não retido', "issRetido: !retISS ? null : !/^nao retido/.test(retISS),", "issRetido: false,"],
  [N, 'modelo antigo sem o valor', ", /^valor do servico$/)), desconto", ")), desconto"],
  [N, 'modelo antigo sem o tomador', "(tomador \\/ adquirente|tomador do servico)", "(tomador \\/ adquirente)"],
  [N, 'modelo antigo sem o INSS', "/^contribuicao previdenciaria - retida$/, /^cp$/", "/^contribuicao previdenciaria - retida$/"],
  [N, 'data trocada', "return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };", "return m ? `${m[3]}-${m[1]}-${m[2]}` : ''; };"],
  [N, 'linhas de baixo para cima', "linhas.sort((a, b) => b.y - a.y)", "linhas.sort((a, b) => a.y - b.y)"],
  // ── o lote ──
  [N, 'o PDF manda no lugar do XML', "for (const x of xmls) if (!por.has(x.chave))", "for (const x of xmls) if (!pdfs.some(p => p.nfse.chave === x.chave) && !por.has(x.chave))"],
  [N, 'PDF carimbado não cancela o XML', "if (p.nfse.cancelada) s.cancelada = true;", ""],
  [N, 'evento não cancela', "|| canceladas.has(s.chave)) s.cancelada = true;", ") s.cancelada = true;"],
  [N, 'o mesmo PDF entra duas vezes', "if (!s.hashes.includes(p.hash)) s.hashes.push(p.hash);", "s.hashes.push(p.hash);"],
  // ── a conferência ──
  [N, 'nota de fora passa', "ach('S02', 'bloqueia',", "ach('S02', 'alerta',"],
  [N, 'dona pelo prestador', "nossaPorDoc(n.tomaDoc, empresas)?.codigo || null;", "nossaPorDoc((n as unknown as { prestDoc: string }).prestDoc, empresas)?.codigo || null;"],
  [N, 'sem nome passa', "!n.prestNome.trim() && 'o nome de quem prestou', ", ""],
  [N, 'documento de qualquer tamanho passa', "doc.length !== 11 && doc.length !== 14 && 'o CPF ou CNPJ de quem prestou'", "false"],
  [N, 'cancelada sem alerta', "if (s.cancelada) ach('S05'", "if (false) ach('S05'"],
  [N, 'retenção sem alerta', "if (temRetencao(n)) ach('S06'", "if (false) ach('S06'"],
  [N, 'futuro sem alerta', "n.emissao > hoje) ach('S07'", "n.emissao > '9999') ach('S07'"],
  [N, 'barrada vai ao banco', "if (achados.some(x => x.nivel === 'bloqueia') || !empresaDoServico(n, empresas)) return null;", ""],
  [N, 'origem sempre PDF', "origem: s.xml ? 'xml' : 'pdf',", "origem: 'pdf',"],
  [N, 'cancelamento não vai ao banco', "cancelada: s.cancelada, regras:", "cancelada: n.cancelada, regras:"],
  [N, 'líquido não vai ao banco', "valor_liquido: n.valorLiquido,", "valor_liquido: n.valorServico,"],
  // ── a lista ──
  [N, 'filtro de empresa ignorado', "if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;", ""],
  [N, 'data inicial ignorada', "if (f.de && (!l.emissao_dia || l.emissao_dia < f.de)) return false;", ""],
  [N, 'canceladas entre as válidas', "if (f.situacao === 'validas' && l.cancelada) return false;", ""],
  [N, 'com retenção traz todas', "if (f.situacao === 'retencao' && !(retidoDe(valores.get(l.chave)) > 0)) return false;", ""],
  [N, 'cancelada entra na soma', "if (l.cancelada) { canceladas++; continue; }", "if (l.cancelada) { canceladas++; }"],
  [N, 'entre as duas entra na soma', "{ entreNos++; continue; }", "{ entreNos++; }"],
  [N, 'entre as duas some também na empresa', "filtroEmpresa === 'todas' && nossaPorDoc", "nossaPorDoc"],
  [N, 'sem total de retenção não soma as partes', "return total || [v.ret_iss", "return total || 0 * [v.ret_iss"],
  // ── o XML ──
  [X, 'nota de serviço não é reconhecida', "if (infNFSe) return lerNfse(arquivo, infNFSe);", ""],
  [X, 'cancelamento vira evento de nota de produto', "if (pedido && texto(pedido, 'chNFSe')) {", "if (false) {"],
  [X, 'qualquer evento cancela', "if (!cancela) return { tipo: 'outro'", "if (!cancela && !pedido) return { tipo: 'outro'"],
  [X, 'cancelamento por substituição não vale', "['e101101', 'e105102',", "['e101101',"],
  [X, 'não retido vira retido', "const issRetido = retencao ? retencao !== '1' : null;", "const issRetido = retencao ? true : null;"],
  [X, 'ISS apurado conta como retido', "retencaoISS: issRetido ? numero(texto(apurado, 'vISSQN')) : null,", "retencaoISS: numero(texto(apurado, 'vISSQN')),"],
  [X, 'competência pela emissão', "competencia: dia(texto(dps, 'dCompet'))", "competencia: dia(texto(dps, 'dhEmi'))"],
  [X, 'texto escapado duas vezes fica assim', "descricao: limpar(texto(serv, 'cServ', 'xDescServ'))", "descricao: (texto(serv, 'cServ', 'xDescServ'))"],
  // ── o PDF de produto ──
  [P, 'chave de serviço vira chave de produto', "if (d.length === 50 && chaveDeServico(d)) continue;", ""],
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
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_nfse.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of originais) fs.writeFileSync(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total && !semAncora ? 0 : 1;
