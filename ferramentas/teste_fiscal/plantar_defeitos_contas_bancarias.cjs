// Planta defeitos de propósito em src/ContasBancarias.ts, um de cada vez, e confere que o teste das regras os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_contas_bancarias.cjs).
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/ContasBancarias.ts';
const defeitos = [
  ['a conta nasce como da ACN', "empresa: '', apelido: '', banco_codigo: ''", "empresa: 'ACN', apelido: '', banco_codigo: ''"],
  ['a empresa não é conferida', "if (!codigosDeEmpresa.includes(form.empresa)) return 'Escolha a empresa dona da conta: ACN ou DETECH.';", ""],
  ['o nome da conta pode ficar vazio', "if (t(form.apelido).length < 2)", "if (t(form.apelido).length < 0)"],
  ['o banco pode ficar vazio', "if (!t(form.banco_nome)) return", "if (false) return"],
  ['o código do banco aceita qualquer coisa', "!/^\\d{3}$/.test(t(form.banco_codigo))", "false"],
  ['o código do banco virou obrigatório', "if (t(form.banco_codigo) && !/^\\d{3}$/", "if (!/^\\d{3}$/"],
  ['o tipo não é conferido', "if (!TIPOS_VALIDOS.includes(form.tipo)) return 'Escolha o tipo da conta.';", ""],
  ['o nome repetido passa', "if (outras.some(c => semAcento(c.apelido) === semAcento(form.apelido))) return", "if (false) return"],
  ['o nome repetido conta o acento e a caixa', "if (outras.some(c => semAcento(c.apelido) === semAcento(form.apelido)))", "if (outras.some(c => c.apelido === form.apelido))"],
  ['a conta em edição conta como repetida', "const outras = existentes.filter(c => c.id !== idAtual);", "const outras = existentes;"],
  ['a conta repetida passa', "const repetida = outras.find(c => chaveDaConta(c) === chaveDaConta(form));", "const repetida = undefined as ContaBancaria | undefined;"],
  ['a chave ignora a empresa', "return [t(c.empresa), t(c.banco_codigo) ||", "return [t(c.banco_codigo) ||"],
  ['a chave ignora a agência', "t(c.agencia), t(c.conta)].join('|');", "t(c.conta)].join('|');"],
  ['a chave ignora o número da conta', "t(c.agencia), t(c.conta)].join('|');", "t(c.agencia)].join('|');"],
  ['a chave conta a caixa do nome do banco', "t(c.banco_codigo) || t(c.banco_nome).toLowerCase()", "t(c.banco_codigo) || t(c.banco_nome)"],
  ['a repetida desativada não manda reativar', "repetida.ativo ? '' : ' (desativada: reative em vez de cadastrar de novo)'", "''"],
  ['o vazio é gravado como texto vazio', "const ouNulo = (v: string): string | null => t(v) || null;", "const ouNulo = (v: string): string | null => t(v);"],
  ['o texto não é aparado ao gravar', "empresa: t(form.empresa), apelido: t(form.apelido), banco_codigo: ouNulo(form.banco_codigo)", "empresa: t(form.empresa), apelido: form.apelido, banco_codigo: ouNulo(form.banco_codigo)"],
  ['o rótulo perde a empresa', "return [t(c.apelido), t(c.empresa), banco,", "return [t(c.apelido), banco,"],
  ['o rótulo repete o banco igual ao nome', "semAcento(c.banco_nome) !== semAcento(c.apelido) ? t(c.banco_nome) : ''", "t(c.banco_nome)"],
  ['a ordem não põe as ativas primeiro', "(a.ativo === b.ativo ? 0 : a.ativo ? -1 : 1) || ", ""],
  ['a ordem ignora a empresa', "t(a.empresa).localeCompare(t(b.empresa)) || ", ""],
  ['a desativada aparece para importar', "ordenarContas(lista.filter(c => c.ativo));", "ordenarContas(lista);"],
  ['a conta do arquivo escolhe a primeira de duas', "return batem.length === 1 ? batem[0] : null;", "return batem.length >= 1 ? batem[0] : null;"],
  ['a conta do arquivo aceita a desativada', "const batem = lista.filter(c => c.ativo && d(c.conta).length >= 4", "const batem = lista.filter(c => d(c.conta).length >= 4"],
  ['a conta do arquivo aceita número curto', "if (alvo.length < 4) return null;", ""],
  ['a conta do arquivo não entende agência + conta', " || alvo.endsWith(d(c.conta)) || d(c.conta).endsWith(alvo)", ""],
  ['os zeros à esquerda atrapalham', ".replace(/\\D/g, '').replace(/^0+/, '');", ".replace(/\\D/g, '');"],
  ['o formulário perde o Pix da conta lida', "chave_pix: t(c.chave_pix), observacao: t(c.observacao),", "chave_pix: '', observacao: t(c.observacao),"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_contas_bancarias.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos (${defeitos.length} na lista).`);
process.exitCode = pegos === total && total === defeitos.length ? 0 : 1;
