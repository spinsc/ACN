// Planta defeitos de propósito, um de cada vez, nas regras do quadro de pagamentos de terceiros (src/PagamentosTerceiros.ts, P4 das contas a pagar, 11/12/2026) e confere que
// teste_pagamentos_terceiros_regras.mjs os pega. A cópia com defeito fica FORA de src/ (na pasta temporária do sistema), então o servidor de desenvolvimento não a vê e o arquivo
// de verdade nunca é tocado. Rode da raiz: node ferramentas/teste_enderecos/plantar_defeitos_pagamentos_terceiros.cjs
const fs = require('fs'); const os = require('os'); const path = require('path'); const { spawnSync } = require('child_process'); const { pathToFileURL } = require('url');
const SRC = path.resolve('src');
const ORIGINAL = fs.readFileSync(path.join(SRC, 'PagamentosTerceiros.ts'), 'utf8')
  // a cópia mora fora de src/: os vizinhos passam a ser apontados pelo caminho inteiro
  .replace("from './Empresas'", `from '${pathToFileURL(path.join(SRC, 'Empresas.ts')).href}'`);
const PASTA = fs.mkdtempSync(path.join(os.tmpdir(), 'acn-pgt-'));
const COPIA = path.join(PASTA, 'PagamentosTerceiros.ts');
const defeitos = [
  ['a coluna "Nas contas a pagar" some', "  { id: 'aceito', rotulo: 'Nas contas a pagar',", "  { id: 'xx', rotulo: 'Nas contas a pagar',"],
  ['o aceito não está em aberto', "['solicitado', 'em_analise', 'aceito', 'programado'].includes(p.status)", "['solicitado', 'em_analise', 'programado'].includes(p.status)"],
  ['o quadro ainda programa', "  solicitado: ['em_analise', 'aceito', 'devolvido'],", "  solicitado: ['em_analise', 'aceito', 'programado', 'devolvido'],"],
  ['em análise não aceita', "  em_analise: ['solicitado', 'aceito', 'devolvido'],", "  em_analise: ['solicitado', 'devolvido'],"],
  ['o aceito volta para análise', "  aceito: ['devolvido'],", "  aceito: ['em_analise', 'devolvido'],"],
  ['o programado antigo não vai às contas', "  programado: ['aceito', 'devolvido'],", "  programado: ['devolvido'],"],
  ['o pago antigo reabre para Programado', "  pago: ['em_analise'],", "  pago: ['programado'],"],
  ['com título, o quadro move livre', "comTitulo ? (de === 'aceito' ? ['devolvido'] : []) : DESTINOS[de]", "DESTINOS[de]"],
  ['com título programado, o quadro devolve', "    if (de === 'programado') return { pode: false, porque: 'O título está programado", "    if (de === 'xx') return { pode: false, porque: 'O título está programado"],
  ['com título pago, o quadro devolve', "    if (de === 'pago') return { pode: false, porque: 'O título já foi pago", "    if (de === 'xx') return { pode: false, porque: 'O título já foi pago"],
  ['com título, o quadro programa', "    if (para !== 'devolvido') return { pode: false, porque: FRASE_ANDA_NAS_CONTAS };", ""],
  ['sem título, pagar pelo quadro volta', "  if (para === 'programado' || para === 'pago') return { pode: false, porque: 'Programar e pagar agora", "  if (para === 'xx') return { pode: false, porque: 'Programar e pagar agora"],
  ['aceitar não pede nada', "  if (para === 'aceito') return { pode: true, pede: 'aceitar' };", "  if (para === 'aceito') return { pode: true, pede: 'nada' };"],
  ['reabrir sem motivo', "  if (de === 'pago') return { pode: true, pede: 'reabrir' };", "  if (de === 'pago') return { pode: true, pede: 'nada' };"],
  ['aceitar sem a empresa', "export const passoPedeEmpresa = (pede: PedidoDoPasso): boolean => pede === 'aceitar';", "export const passoPedeEmpresa = (pede: PedidoDoPasso): boolean => false;"],
  ['devolver sem motivo', "if ((pede === 'devolver' || pede === 'reabrir') && motivo.length < 5)", "if (pede === 'reabrir' && motivo.length < 5)"],
  ['a empresa vai ao banco em todo passo', "  if (passoPedeEmpresa(pede)) r.empresa = empresaParaGravar(d.empresa) || '';", "  r.empresa = empresaParaGravar(d.empresa) || '';"],
  ['vencimento antigo vale para o título', "  if (!v || v < INICIO_DAS_CONTAS_A_PAGAR) return { dia: hoje, aConfirmar: true };", "  if (!v) return { dia: hoje, aConfirmar: true };"],
  ['o selo do título some', "  if (p.titulo_numero) r.push({ texto: p.titulo_numero,", "  if (false) r.push({ texto: p.titulo_numero,"],
  ['a frase da coluna nova é outra', "aceito: 'Nas contas a pagar', programado: 'Programado'", "aceito: 'Aceito', programado: 'Programado'"],
];
let pegos = 0, total = 0;
try {
  for (const [nome, de, para] of defeitos) {
    total++;
    const n = ORIGINAL.split(de).length - 1;
    if (n !== 1) { console.log(`ÂNCORA ${n === 0 ? 'NÃO ACHADA' : 'REPETIDA (' + n + ')'}: ${nome}`); continue; }
    fs.writeFileSync(COPIA, ORIGINAL.replace(de, () => para));
    const r = spawnSync('node', ['ferramentas/teste_enderecos/teste_pagamentos_terceiros_regras.mjs'], { encoding: 'utf8', env: { ...process.env, MODULO_PAGAMENTOS: COPIA } });
    const pego = r.status !== 0; if (pego) pegos++;
    console.log((pego ? 'PEGO    ' : 'PASSOU!! ') + nome);
  }
  // a cópia SEM defeito tem de passar (senão o teste falha por outro motivo e "pegaria" tudo)
  fs.writeFileSync(COPIA, ORIGINAL);
  const limpo = spawnSync('node', ['ferramentas/teste_enderecos/teste_pagamentos_terceiros_regras.mjs'], { encoding: 'utf8', env: { ...process.env, MODULO_PAGAMENTOS: COPIA } });
  if (limpo.status !== 0) { console.log('A CÓPIA SEM DEFEITO FALHOU:\n' + limpo.stdout + limpo.stderr); process.exitCode = 1; }
} finally { fs.rmSync(PASTA, { recursive: true, force: true }); }
console.log(`\n${pegos} de ${total} defeitos pegos.`);
if (pegos !== total) process.exitCode = 1;
