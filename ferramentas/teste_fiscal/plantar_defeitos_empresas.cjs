// Planta defeitos de propósito em src/Empresas.ts, um de cada vez, e confere que o teste das regras os pega (rode da raiz: node ferramentas/teste_fiscal/plantar_defeitos_empresas.cjs).
// O arquivo é sempre restaurado no fim, mesmo se algo falhar.
const fs = require('fs'); const { spawnSync } = require('child_process');
const R = 'src/Empresas.ts';
const defeitos = [
  ['o acento não sai', ".normalize('NFD')", ""],
  ['a caixa não é igualada', ".toUpperCase().replace(/[^A-Z0-9]+/g, ' ')", ".replace(/[^A-Za-z0-9]+/g, ' ')"],
  ['pedaço de palavra vale (ACNE vira ACN)', "alvo.includes(` ${n} `)", "alvo.includes(n)"],
  ['os apelidos não contam', "[e.codigo, ...e.apelidos].some(", "[e.codigo].some("],
  ['as duas empresas viram a primeira', "return lista.length === 1 ? lista[0] : null;", "return lista.length >= 1 ? lista[0] : null;"],
  ['vazio com vazio é a mesma empresa', "return x !== null && x === codigoDaEmpresa(b);", "return x === codigoDaEmpresa(b);"],
  ['o rótulo esconde o texto desconhecido', "if (!lista.length) return String(texto ?? '').trim();", "if (!lista.length) return '';"],
  ['o rótulo das duas mostra só uma', ".join(' e ');", "[0];"],
  ['a letra da OP vale sem número depois', "/^\\s*([A-Za-z])\\s*\\d/", "/^\\s*([A-Za-z])/"],
  ['a letra minúscula da OP não vale', "const letra = m[1].toUpperCase();", "const letra = m[1];"],
  ['CNPJ incompleto casa', "if (alvo.length !== 14) return null;", ""],
  ['a pontuação do CNPJ do perfil atrapalha', "perfis.find(p => soDigitos(p.cnpj) === alvo)", "perfis.find(p => String(p.cnpj) === alvo)"],
  ['perfil de código desconhecido vira empresa', "return achado ? codigoDaEmpresa(achado.codigo) : null;", "return achado ? (achado.codigo) : null;"],
  ['o filtro Todas esconde o sem empresa', "if (filtro === TODAS_AS_EMPRESAS) return true;", "if (filtro === TODAS_AS_EMPRESAS) return empresasDoTexto(textoDaEmpresa).length > 0;"],
  ['o registro das duas não passa no filtro de uma', "return empresasDoTexto(textoDaEmpresa).includes(filtro);", "return codigoDaEmpresa(textoDaEmpresa) === filtro;"],
  ['o filtro aceita valor de fora', "return v === TODAS_AS_EMPRESAS || CODIGOS_DE_EMPRESA.includes(v as CodigoDeEmpresa);", "return true;"],
  ['o que não diz empresa cai na ACN', "if (c) porEmpresa[c].push(item); else semEmpresa.push(item);", "porEmpresa[c || 'ACN'].push(item);"],
  ['a letra da DETECH está errada', "letraDaOp: 'D'", "letraDaOp: 'E'"],
];
let pegos = 0, total = 0;
const orig = fs.readFileSync(R, 'utf8');
try {
  for (const [nome, de, para] of defeitos) {
    const partes = orig.split(de).length - 1;
    if (partes !== 1) { console.log(`ÂNCORA ${partes === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + partes + ')'}:`, nome); continue; }
    total++;
    fs.writeFileSync(R, orig.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_fiscal/teste_empresas.mjs'], { encoding: 'utf8' });
    fs.writeFileSync(R, orig);
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO   ' : 'PASSOU!!') + ' ' + nome);
  }
} finally { fs.writeFileSync(R, orig); }
console.log(`\n${pegos} de ${total} defeitos pegos (${defeitos.length} na lista).`);
process.exitCode = pegos === total && total === defeitos.length ? 0 : 1;
