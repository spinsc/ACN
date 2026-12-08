// Planta defeitos de propósito, um de cada vez, e confere que o teste do PDF os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_pdf.cjs).
// Rode com o servidor de desenvolvimento PARADO. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const PDF = 'src/FiscalPdf.ts', ENT = 'src/FiscalEntrada.ts';
const defeitos = [
  // ── achar a chave ──
  [PDF, 'chave pontuada com barra não é achada', "/\\d(?:[\\d .\\-/]*\\d)?/g", "/\\d(?:[\\d .\\-]*\\d)?/g"],
  [PDF, 'chave em blocos não é achada', "/\\d(?:[\\d .\\-/]*\\d)?/g", "/\\d(?:[\\d.\\-/]*\\d)?/g"],
  [PDF, 'só olha o começo da sequência', "for (let i = 0; i + 44 <= d.length; i++) {", "for (let i = 0; i < 1 && d.length >= 44; i++) {"],
  [PDF, 'chave repetida aparece duas vezes', "if (!achadas.includes(c)) achadas.push(c);", "achadas.push(c);"],
  [PDF, 'dígito verificador não é conferido', "tipoDaChave(c) !== null && digitoConfere(c)", "tipoDaChave(c) !== null"],
  [PDF, 'CNPJ da chave não é conferido', "(emitente.startsWith('000') || cnpjConfere(emitente)) && ", ""],
  [PDF, 'CPF deixa de valer', "emitente.startsWith('000') || ", ""],
  [PDF, 'estado inexistente vale', "UFS.includes(c.slice(0, 2)) && ", ""],
  [PDF, 'mês 13 vale', "mes >= 1 && mes <= 12 && ", ""],
  [PDF, 'cupom (65) vira nota', "return modelo === '55' ? 'nota'", "return modelo === '55' || modelo === '65' ? 'nota'"],
  [PDF, 'o CT-e OS deixa de ser frete', "modelo === '57' || modelo === '67' ? 'frete'", "modelo === '57' ? 'frete'"],
  // ── de que documento é ──
  [PDF, 'o DACTE vira a nota transportada', "if (fretes.length) return { tipo: 'frete', chaves: fretes };", ""],
  [PDF, 'qualquer texto vale como DANFE', "/DANFE|Documento\\s+Auxiliar\\s+da\\s+Nota\\s+Fiscal/i.test(texto)", "true"],
  [PDF, 'qualquer texto vale como DACTE', "/DACTE|Conhecimento\\s+de\\s+Transporte/i.test(texto)", "true"],
  [PDF, 'as notas citadas se perdem', "notasCitadas: d?.tipo === 'frete' ? todas.filter(c => tipoDaChave(c) === 'nota') : [],", "notasCitadas: [],"],
  [PDF, 'PDF sem texto não é marcado', ".length < 100, erro,", ".length < 0, erro,"],
  // ── o plano ──
  [PDF, 'o mesmo arquivo conta duas vezes', "if (p.hash && vistos.has(p.hash)) continue;", ""],
  [PDF, 'o lote não conta como documento', "temDocumento: guardados.has(chave) || noLote.has(chave),", "temDocumento: guardados.has(chave),"],
  [PDF, 'o anexado volta a ir', "jaAnexado: anexados.has(`${chave}|${p.hash}`)", "jaAnexado: false"],
  [PDF, 'sem chave é tratado como sem documento', "!destinos.length ? 'sem_chave'", "!destinos.length ? 'sem_documento'"],
  [PDF, 'o que só cita a chave é anexado sozinho', ": !p.auxiliar ? 'nao_auxiliar'", ": false ? 'nao_auxiliar'"],
  [PDF, 'sem documento vai junto', "destinos.some(d => d.temDocumento && !d.jaAnexado) ? 'vai' : 'sem_documento';", "'vai';"],
  [PDF, 'liga também o que não tem documento', "l.destinos.filter(d => d.temDocumento && !d.jaAnexado)", "l.destinos.filter(d => !d.jaAnexado)"],
  [PDF, 'repete a ligação já feita', "l.destinos.filter(d => d.temDocumento && !d.jaAnexado)", "l.destinos.filter(d => d.temDocumento)"],
  [PDF, 'documento que existe é oferecido para registrar', "if (d.temDocumento) continue;", ""],
  [PDF, 'o que não é DANFE é oferecido para registrar', "if (!l.tipo || !l.auxiliar) continue;", "if (!l.tipo) continue;"],
  [PDF, 'mês sai errado da chave', "mes: `20${d.chave.slice(2, 4)}-${d.chave.slice(4, 6)}`", "mes: `20${d.chave.slice(4, 6)}-${d.chave.slice(2, 4)}`"],
  [PDF, 'número sai errado', "numero: Number(d.chave.slice(25, 34))", "numero: Number(d.chave.slice(25, 33))"],
  [PDF, 'dois fretes no mesmo PDF dividem as notas', "notasCitadas: l.chaves.length === 1 ? l.notasCitadas : [] }", "notasCitadas: l.notasCitadas }"],
  [PDF, 'o segundo arquivo do documento se perde', "doc.hashes.push(l.hash); doc.arquivos.push(l.arquivo);", "if (!doc.hashes.length) { doc.hashes.push(l.hash); doc.arquivos.push(l.arquivo); }"],
  // ── a situação da nota só em PDF ──
  [ENT, 'só PDF aparece como sem protocolo', "if (n.so_pdf) return 'so_pdf';", ""],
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
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_pdf.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of originais) fs.writeFileSync(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total && !semAncora ? 0 : 1;
