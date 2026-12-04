// Planta defeitos de propósito em src/FiscalEntradaSat.ts, um de cada vez, e confere que o teste das regras os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_entrada_sat.cjs).
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/FiscalEntradaSat.ts';
const defeitos = [
  ['a chave com dígito verificador errado é aceita', "return (r < 2 ? 0 : 11 - r) === Number(chave[43]);", "return true;"],
  ['o dia do Excel sai um dia depois', "Date.UTC(1899, 11, 30)", "Date.UTC(1899, 11, 31)"],
  ['número pequeno vira data', "if (v < 20000 || v > 80000) return '';", ""],
  ['dia/mês trocados (formato americano)', "Number(m[3]), Number(m[2]), Number(m[1]));", "Number(m[3]), Number(m[1]), Number(m[2]));"],
  ['o ano de dois dígitos não vira 20xx', "m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])", "Number(m[3])"],
  ['31/02 é aceito', "return d.getUTCMonth() === mes - 1 ? `${ano}-${dois(mes)}-${dois(dia)}` : '';", "return `${ano}-${dois(mes)}-${dois(dia)}`;"],
  ['o valor do SAT (1,225.68) é lido como brasileiro', "return Number(t.replace(/,/g, ''));", "return Number(t.replace(/\\./g, '').replace(',', '.'));"],
  ['o valor brasileiro (1.225,68) é lido errado', "return Number(t.replace(/\\./g, '').replace(',', '.'));   // milhar com ponto", "return Number(t.replace(/,/g, ''));   // milhar com ponto"],
  ['a vírgula decimal sem milhar não é entendida', "return Number(t.replace(',', '.'));", "return Number(t);"],
  ['valor vazio vira zero', "if (!t) return null;", "if (!t) return 0;"],
  ['valor ilegível vira zero', "  return null;\n}\n\nexport type SituacaoNaFazenda", "  return 0;\n}\n\nexport type SituacaoNaFazenda"],
  ['o R$ na frente quebra o valor', ".replace(/^R\\$\\s*/i, '')", ""],
  ['cancelada vale como autorizada', "if (/CANCEL/.test(t)) return 'cancelada';", ""],
  ['situação desconhecida vale como autorizada', "return 'outra';     // denegada", "return 'autorizada';     // denegada"],
  ['planilha vazia não dá erro', "if (!Array.isArray(linhas) || !linhas.length) return vazia('A planilha está vazia.');", "if (!Array.isArray(linhas)) return vazia('A planilha está vazia.');"],
  ['planilha sem a coluna da chave é aceita', "if (!colunas.has('ChaveAcesso')) return vazia(", "if (false) return vazia("],
  ['planilha sem as colunas essenciais é aceita', "if (faltam.length) return vazia(", "if (false) return vazia("],
  ['linha em branco conta como sem chave', "if (Object.values(l).some(v => limpo(v))) semChave++;", "semChave++;"],
  ['linha sem chave válida entra', "if (!chaveValida(chave)) {", "if (!chave) {"],
  ['linha repetida conta duas vezes', "if (vistas.has(chave)) { repetidas++; continue; }", ""],
  ['a pontuação da chave não sai', "const chave = soDigitos(l.ChaveAcesso);", "const chave = String(l.ChaveAcesso ?? '');"],
  ['a UF fica em minúscula', "limpo(l.UfEmitente).toUpperCase()", "limpo(l.UfEmitente)"],
  ['a série não sai da chave', "limpo(l.SerieDocumento) || String(Number(chave.slice(22, 25)))", "limpo(l.SerieDocumento)"],
  ['o número sai do lugar errado da chave', "String(Number(chave.slice(25, 34)))", "String(Number(chave.slice(24, 33)))"],
  ['nenhuma chave válida não dá erro', "if (!notas.length) return vazia(", "if (false) return vazia("],
  ['o período usa a ordem das linhas', "const dias = notas.map(n => n.dia).filter(Boolean).sort();", "const dias = notas.map(n => n.dia).filter(Boolean).reverse();"],
  ['o erro da leitura não chega a quem pergunta a empresa', "if (relacao.erro) return { empresa: null, erro: relacao.erro };", ""],
  ['sem as empresas lidas a relação é aceita', "if (!nossos.size) return { empresa: null, erro:", "if (false) return { empresa: null, erro:"],
  ['relação das notas emitidas por nós é aceita', "if (emitidasPorNos === relacao.notas.length) return", "if (false) return"],
  ['dois destinatários são aceitos', "if (relacao.destinatarios.length !== 1) return", "if (relacao.destinatarios.length < 1) return"],
  ['destinatário de fora é aceito', "if (!e) return { empresa: null, erro:", "if (false) return { empresa: null, erro:"],
  ['a pontuação do CNPJ do cadastro atrapalha', "new Map(empresas.map(e => [soDigitos(e.cnpj), e]))", "new Map(empresas.map(e => [String(e.cnpj), e]))"],
  ['a nota guardada aparece como "falta"', "(temXml ? 'guardada' : 'falta')", "(temXml ? 'falta' : 'guardada')"],
  ['cancelada sem XML vira "vale no sistema"', "(temXml && !canceladas.has(n.chave) ? 'cancelada_vale' : 'cancelada')", "(!canceladas.has(n.chave) ? 'cancelada_vale' : 'cancelada')"],
  ['cancelada já sabida pelo sistema vira alerta', "(temXml && !canceladas.has(n.chave) ? 'cancelada_vale' : 'cancelada')", "(temXml ? 'cancelada_vale' : 'cancelada')"],
  ['nota não autorizada vira "falta"', ": n.situacao === 'autorizada' ? (temXml ? 'guardada' : 'falta') : 'outra';", ": (temXml ? 'guardada' : 'falta');"],
  ['o valor é comparado sem arredondar para centavos', "centavos(guardado) !== centavos(n.valor)", "guardado !== n.valor"],
  ['valor guardado desconhecido vira "diferente"', "guardado != null && n.valor != null &&", "n.valor != null &&"],
  ['o valor guardado aparece sem a pessoa ver valores', "temXml && valores ? valores.get(n.chave) ?? null : null", "temXml ? (valores || new Map([[n.chave, 0]])).get(n.chave) ?? null : null"],
  ['guardada de outra empresa conta como fora da relação', "g.empresa === empresa.codigo && ", ""],
  ['guardada fora do período conta', "g.emissao_dia >= de && g.emissao_dia <= ate && ", ""],
  ['a nota que está na relação aparece como fora', "!naRelacao.has(g.chave) && ", ""],
  ['outro modelo de documento conta como fora', " && (g.modelo == null || String(g.modelo) === '55')", ""],
  ['sem empresa a lista de fora não fica vazia', "if (!empresa || !relacao.periodo) return [];", "if (!relacao.periodo) return []; empresa = empresa || { cnpj: '', codigo: 'ACN' };"],
  ['as canceladas contam como autorizadas', "if (l.situacao === 'autorizada') autorizadas++; else if (l.situacao === 'cancelada') canc++; else outras++;", "autorizadas++;"],
  ['as guardadas não são contadas', "if (l.estado === 'guardada') guardadas++;", ""],
  ['a cancelada que vale não é contada', "if (l.estado === 'cancelada_vale') valem++;", ""],
  ['o valor diferente não é contado', "if (l.valorDiverge) diferentes++;", ""],
  ['a soma do que falta inclui o que já está guardado', "if (l.estado === 'falta') { faltam++;", "{ if (l.estado === 'falta') faltam++;"],
  ['a nota sem valor entra na soma como zero sem aviso', "if (l.valor == null) semValor++; else soma += centavos(l.valor);", "soma += centavos(l.valor || 0);"],
  ['a soma do que falta sai em centavos', "valorQueFalta: soma / 100,", "valorQueFalta: soma,"],
  ['os fornecedores que faltam contam notas', "fornecedoresQueFaltam: fornecedores.size", "fornecedoresQueFaltam: faltam"],
  ['o que falta por fornecedor inclui o guardado', "if (l.estado !== 'falta') continue;", ""],
  ['o que falta por fornecedor sai fora de ordem', ".sort((a, b) => b.notas - a.notas || a.nome.localeCompare(b.nome, 'pt-BR'));", ";"],
  ['o valor por fornecedor sai em centavos', "notas: f.notas, valor: f.c / 100 }", "notas: f.notas, valor: f.c }"],
  ['a tela abre em "todas" e não no que falta', "{ estado: 'falta', busca: '' }", "{ estado: 'todas', busca: '' }"],
  ['o filtro "falta" não filtra', "if (f.estado === 'falta' && l.estado !== 'falta') return false;", ""],
  ['o filtro "guardadas" não filtra', "if (f.estado === 'guardada' && l.estado !== 'guardada') return false;", ""],
  ['o filtro "canceladas" esquece a que vale no sistema', "l.estado !== 'cancelada' && l.estado !== 'cancelada_vale'", "l.estado !== 'cancelada'"],
  ['o filtro "atenção" esquece o valor diferente', "l.estado !== 'cancelada_vale' && !l.valorDiverge", "l.estado !== 'cancelada_vale'"],
  ['a busca não ignora acento', "const busca = normalizar(f.busca);", "const busca = limpo(f.busca).toUpperCase();"],
  ['a busca por chave e por CNPJ não funciona', "(l.chave.includes(digitos) || ", "("],
  ['a frase de quem falta esquece o resto', "(resto > 0 ? ` e mais ${resto} fornecedor(es)` : '')", "''"],
  ['a frase de quem falta não respeita o limite', "porFornecedor.slice(0, limite)", "porFornecedor.slice(0)"],
  ['falta o rótulo de um estado', "cancelada: 'Cancelada', outra: 'Não autorizada',", "cancelada: 'Cancelada',"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_entrada_sat.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos (${defeitos.length} na lista).`);
process.exitCode = pegos === total && total === defeitos.length ? 0 : 1;
