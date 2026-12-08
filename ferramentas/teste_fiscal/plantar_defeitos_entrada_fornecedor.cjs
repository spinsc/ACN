// Planta defeitos de propósito, um de cada vez, e confere que o teste das regras da ligação nota ↔ fornecedor (E2) os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_entrada_fornecedor.cjs).
// Cada defeito diz o arquivo, o trecho que existe e o trecho estragado. O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/FiscalEntradaFornecedor.ts', XML = 'src/FiscalXml.ts';
const defeitos = [
  [R, 'lote leva o já ligado', "if (emitente.situacao === 'ligado') continue;", ""],
  [R, 'lote aceita cadastro inativo', "if (mesmos.length !== 1 || impedimentoDeLigar(cnpj, mesmos[0])) continue;", "if (mesmos.length !== 1) continue;"],
  [R, 'lote escolhe sozinho entre dois cadastros', "if (mesmos.length !== 1 || impedimentoDeLigar", "if (!mesmos.length || impedimentoDeLigar"],
  [R, 'lote troca a ligação feita a outro cadastro', "if (emitente.fornecedorIds.some(id => id !== mesmos[0].id)) continue;", ""],
  [R, 'lote casa CNPJ vazio', "=== cnpj && cnpj !== '');\n    if (mesmos", "=== cnpj);\n    if (mesmos"],
  // ── comparar nomes ──
  [R, 'ltda conta como palavra', "new Set(['ltda', 'me', 'epp',", "new Set(['me', 'epp',"],
  [R, 'acento não sai do nome', ".normalize('NFD')", ""],
  [R, 'número sozinho não conta', "(p.length > 1 || /\\d/.test(p))", "(p.length > 1)"],
  [R, 'mesmas palavras não dão 1', "if (pa.length === pb.length && comum === pa.length) return 1;", ""],
  [R, 'palavras de um dentro do outro não dão 0,85', "if (comum === menor.length && menor.join('').length >= 4) return 0.85;", ""],
  [R, 'nome curtíssimo ganha o 0,85', "menor.join('').length >= 4", "menor.join('').length >= 1"],
  // ── impedimentos ──
  [R, 'cadastro inativo pode receber', "if (!f.ativo) return 'o cadastro está inativo", "if (false) return 'o cadastro está inativo"],
  [R, 'cadastro com outro CNPJ pode receber', "if (doc && doc !== soDigitos(cnpj)) return", "if (doc && false) return"],
  [R, 'CNPJ da nota é comparado com pontuação', "if (doc && doc !== soDigitos(cnpj)) return", "if (doc && doc !== cnpj) return"],
  // ── sugestões ──
  [R, 'o cadastro com o CNPJ não vem primeiro', "return [...saida, ...porNome].slice(0, limite);", "return [...porNome, ...saida].slice(0, limite);"],
  [R, 'nome parecido sugere cadastro que já tem CNPJ', "if (!f.ativo || soDigitos(f.cnpj_cpf)) continue;", "if (!f.ativo) continue;"],
  [R, 'nome parecido sugere cadastro inativo', "if (!f.ativo || soDigitos(f.cnpj_cpf)) continue;", "if (soDigitos(f.cnpj_cpf)) continue;"],
  [R, 'razão social não conta na comparação', "Math.max(semelhancaDeNomes(emitente.nome, f.nome), semelhancaDeNomes(emitente.nome, f.razao_social))", "semelhancaDeNomes(emitente.nome, f.nome)"],
  [R, 'sugestões fora de ordem', "porNome.sort((x, y) => y.pontos - x.pontos || ", "porNome.sort((x, y) => "],
  [R, 'limite das sugestões ignorado', ".slice(0, limite);", ".slice(0, 99);"],
  [R, 'mínimo das sugestões ignorado', "if (pontos >= minimo)", "if (pontos > 0)"],
  [R, 'CNPJ vazio casa com cadastro sem CNPJ', "fornecedores.find(f => soDigitos(f.cnpj_cpf) === cnpj && cnpj !== '')", "fornecedores.find(f => soDigitos(f.cnpj_cpf) === cnpj)"],
  // ── agrupar ──
  [R, 'a pontuação do CNPJ separa fornecedores', "const c = soDigitos(n.emitente_cnpj); if (!c) continue;", "const c = String(n.emitente_cnpj || ''); if (!c) continue;"],
  [R, 'o nome não é o da nota mais recente', "String(b.emissao_dia || '').localeCompare(String(a.emissao_dia || ''))", "String(a.emissao_dia || '').localeCompare(String(b.emissao_dia || ''))"],
  [R, 'dois cadastros diferentes contam como ligado', "ids.length === 1 ? 'ligado'", "true ? 'ligado'"],
  [R, 'ligado em parte vira ligado', "ligadas === g.n.length && ids.length === 1", "ids.length === 1"],
  [R, 'o que pede ação não vem primeiro', "{ sem_ligacao: 0, parcial: 1, ligado: 2 }", "{ sem_ligacao: 2, parcial: 1, ligado: 0 }"],
  [R, 'mais notas não vem antes', "|| b.notas - a.notas ||", "||"],
  // ── filtrar e resumir ──
  [R, 'busca pelo CNPJ some', "if (digitos && e.cnpj.includes(digitos)) return true;", ""],
  [R, 'busca pelo nome do cadastro some', "|| e.fornecedorIds.some(id => semAcento(nomeDoCadastro(id)).includes(busca))", ""],
  [R, 'busca não ignora o acento', "return semAcento(e.nome).includes(busca)", "return String(e.nome).toLowerCase().includes(busca)"],
  [R, 'filtro de situação ignorado', "if (f.situacao !== 'todos' && e.situacao !== f.situacao) return false;", ""],
  [R, 'resumo conta cadastro com CNPJ como sem CNPJ', "fornecedores.filter(f => !soDigitos(f.cnpj_cpf))", "fornecedores.filter(f => true)"],
  [R, 'resumo conta resolvidos pelas linhas', "cadastrosResolvidos: [...ligados].length,", "cadastrosResolvidos: lista.length,"],
  // ── cadastro novo ──
  [R, 'razão social manda no nome de trabalho', "nome: fantasia || razao,", "nome: razao || fantasia,"],
  [R, 'telefone de 11 dígitos sem 9 passa', "d.length === 11 && d[2] === '9'", "d.length === 11"],
  [R, 'telefone com 55 na frente fica errado', "if (d.length > 11 && d.startsWith('55')) d = d.slice(2);", ""],
  [R, 'CEP incompleto passa', "return d.length === 8 ? ", "return d.length > 0 ? "],
  [R, 'UF inválida passa', "uf: /^[A-Z]{2}$/.test(uf) ? uf : '',", "uf,"],
  [R, 'cadastro novo sem nome passa', "if (!f.nome.trim()) return 'Informe o nome do fornecedor.';", ""],
  [R, 'cadastro novo com nome repetido passa', "if (igual) return `Já existe", "if (false) return `Já existe"],
  [R, 'cadastro novo com CNPJ de outro passa', "if (dono) return `Esse CNPJ", "if (false) return `Esse CNPJ"],
  // ── pergunta e frase ──
  [R, 'a pergunta diz que grava CNPJ em cadastro que já tem', "if (!soDigitos(f.cnpj_cpf)) linhas.push(", "if (true) linhas.push("],
  [R, 'a pergunta conta todas as notas, não as que faltam', "const aLigar = emitente.notas - emitente.ligadas;", "const aLigar = emitente.notas;"],
  [R, 'o código LF não é reconhecido', "LF\\d{3}:\\s*([\\s\\S]+)$/", "LF\\d{2}:\\s*([\\s\\S]+)$/"],
  [R, 'CPF sai sem formatar', "if (d.length === 11) return `${d.slice(0, 3)}", "if (d.length === 99) return `${d.slice(0, 3)}"],
  // ── o leitor ──
  [XML, 'nome fantasia não é lido', "emitFantasia: limpar(texto(emit, 'xFant')),", "emitFantasia: '',"],
  [XML, 'telefone do emitente não é lido', "fone: texto(emit, 'enderEmit', 'fone') },", "fone: '' },"],
  [XML, 'cidade do emitente não é lida', "cidade: limpar(texto(emit, 'enderEmit', 'xMun'))", "cidade: limpar(texto(emit, 'enderEmit', 'xMunX'))"],
  [XML, 'número do endereço não é lido', "numero: texto(emit, 'enderEmit', 'nro')", "numero: texto(emit, 'enderEmit', 'nroX')"],
  [XML, 'CEP do emitente não é lido', "cep: texto(emit, 'enderEmit', 'CEP')", "cep: ''"],
];
let pegos = 0, total = 0;
const originais = new Map();
try {
  for (const [arq, nome, de, para] of defeitos) {
    if (!originais.has(arq)) originais.set(arq, fs.readFileSync(arq, 'utf8'));
    const orig = originais.get(arq);
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    total++;
    fs.writeFileSync(arq, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_entrada_fornecedor.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(arq, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { for (const [arq, orig] of originais) fs.writeFileSync(arq, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
process.exitCode = pegos === total ? 0 : 1;
