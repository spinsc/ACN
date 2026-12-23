// Planta defeitos no item 6.4 do PLANO_PCP.md (a carga do PCP por semana), um de cada vez, e confere que o teste certo pega cada um:
//  - as regras (src/CargaDoPcp.ts) são pegas pelo teste de regra (Vitest);
//  - a tela, a leitura e o chip dos Relatórios são pegos pelo teste de navegador (precisa do servidor de desenvolvimento DESTA pasta em BASE e do NODE_PATH com o puppeteer-core).
// Os arquivos voltam ao normal no fim, aconteça o que acontecer. Da raiz do projeto: BASE=... SEM_BANCO=1 NODE_PATH=... node ferramentas/teste_enderecos/plantar_defeitos_carga_do_pcp.cjs   (SO=texto roda só os defeitos cujo nome tem o texto)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const raiz = path.resolve(__dirname, '..', '..');

const REGRA = ['vitest', 'src/__tests__/regras/carga_do_pcp.test.ts'];
const TELA = (cenas) => ({ tela: cenas });
const defeitos = [
  // as regras
  ['src/CargaDoPcp.ts', REGRA, 'OP sem quantidade vira zero unidades', "return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;", "return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 0;"],
  ['src/CargaDoPcp.ts', REGRA, 'a quantidade fracionada arredonda para cima', "Math.floor(n)", "Math.ceil(n)"],
  ['src/CargaDoPcp.ts', REGRA, 'a semana começa no domingo', "-((diaDaSemana + 6) % 7)", "-(diaDaSemana % 7)"],
  ['src/CargaDoPcp.ts', REGRA, 'a semana atravessa mal o fim de semana (sábado vira a segunda seguinte)', "-((diaDaSemana + 6) % 7)", "-((diaDaSemana + 5) % 7)"],
  ['src/CargaDoPcp.ts', REGRA, 'a semana em curso não é marcada', "emCurso: i === 0 }", "emCurso: false }"],
  ['src/CargaDoPcp.ts', REGRA, 'a lista de semanas sai da mais nova para a mais antiga', "for (let i = quantas - 1; i >= 0; i--) {", "for (let i = 0; i < quantas; i++) {"],
  ['src/CargaDoPcp.ts', REGRA, 'a semana tem sete dias no lugar de seis até o fim', "const fim = somarDias(inicio, 6);", "const fim = somarDias(inicio, 7);"],
  ['src/CargaDoPcp.ts', REGRA, 'o rótulo da semana perde o mês', "`${ddmm(inicio)} a ${ddmm(fim)}`", "`${inicio.slice(8, 10)} a ${fim.slice(8, 10)}`"],
  ['src/CargaDoPcp.ts', REGRA, 'sem tipo vira ACN ou some', "const tipo = String(op.tipo_projeto || '').trim() || SEM_TIPO;", "const tipo = String(op.tipo_projeto || '').trim() || 'ACN';"],
  ['src/CargaDoPcp.ts', REGRA, 'a OP conta unidades a menos (sempre 1)', "c.unidades += unidadesDaOp(op.quantidade);", "c.unidades += 1;"],
  ['src/CargaDoPcp.ts', REGRA, 'a chegada é lida da data do kiting', "const c = achar(diaEmBrasilia(op.data_chegada_pcp)); if (c) somar(c.chegaram, op);", "const c = achar(diaEmBrasilia(op.pcp_kiting_em)); if (c) somar(c.chegaram, op);"],
  ['src/CargaDoPcp.ts', REGRA, 'a produção é contada na coluna do kiting', "const p = achar(diaEmBrasilia(op.pcp_producao_em)); if (p) somar(p.naProducao, op);", "const p = achar(diaEmBrasilia(op.pcp_producao_em)); if (p) somar(p.liberadas, op);"],
  ['src/CargaDoPcp.ts', REGRA, 'o dia é o de Londres (UTC) em vez do de Brasília', "const achar = (dia: string): LinhaDaSemana | undefined => (dia ? linhas.find((l) => dia >= l.semana.inicio && dia <= l.semana.fim) : undefined);\n  for (const op of ops || []) {\n    const c = achar(diaEmBrasilia(op.data_chegada_pcp));", "const achar = (dia: string): LinhaDaSemana | undefined => (dia ? linhas.find((l) => dia >= l.semana.inicio && dia <= l.semana.fim) : undefined);\n  const diaEmBrasilia = (iso: string | null | undefined) => String(iso || '').slice(0, 10);\n  for (const op of ops || []) {\n    const c = achar(diaEmBrasilia(op.data_chegada_pcp));"],
  ['src/CargaDoPcp.ts', REGRA, 'o último dia da semana fica de fora', "dia >= l.semana.inicio && dia <= l.semana.fim", "dia >= l.semana.inicio && dia < l.semana.fim"],
  ['src/CargaDoPcp.ts', REGRA, 'os tipos saem em ordem alfabética, não pelo que mais aparece', "Object.keys(total).sort((a, b) => total[b] - total[a] || a.localeCompare(b, 'pt-BR'))", "Object.keys(total).sort((a, b) => a.localeCompare(b, 'pt-BR'))"],
  ['src/CargaDoPcp.ts', REGRA, 'a média conta a semana em curso', "const fechadas = linhas.filter((l) => !l.semana.emCurso);", "const fechadas = linhas.slice();"],
  ['src/CargaDoPcp.ts', REGRA, 'a média não arredonda em uma casa', "Math.round((fechadas.reduce((s, l) => s + f(l), 0) / n) * 10) / 10", "Math.round(fechadas.reduce((s, l) => s + f(l), 0) / n)"],
  ['src/CargaDoPcp.ts', REGRA, 'o saldo vira liberadas menos chegaram', "l.chegaram.ops - l.liberadas.ops", "l.liberadas.ops - l.chegaram.ops"],
  ['src/CargaDoPcp.ts', REGRA, 'o número decimal sai com ponto', "String(n).replace('.', ',')", "String(n)"],
  ['src/CargaDoPcp.ts', REGRA, 'a leitura começa depois da primeira semana', "semanas[0]?.inicio || ''", "semanas[1]?.inicio || ''"],
  // a tela, a leitura e a fiação
  ['src/CargaDoPcpTela.tsx', TELA('A,B'), 'a semana em curso entra na média da tela', "const media = useMemo(() => mediaDasSemanasFechadas(linhas), [linhas]);", "const media = useMemo(() => mediaDasSemanasFechadas(linhas.map((l) => ({ ...l, semana: { ...l.semana, emCurso: false } }))), [linhas]);"],
  ['src/CargaDoPcpTela.tsx', TELA('A'), 'a tabela mostra a semana mais antiga primeiro', "{[...linhas].reverse().map((l) => {", "{[...linhas].map((l) => {"],
  ['src/CargaDoPcpTela.tsx', TELA('B'), 'o filtro de tipo não refaz a conta', "return contarPorSemana(ops.filter((o) => (String(o.tipo_projeto || '').trim() || SEM_TIPO) === tipoValido), semanas);", "return linhasDeTodos;"],
  ['src/CargaDoPcpTela.tsx', TELA('B'), 'com o tipo escolhido a célula repete a quebra por tipo', "<td><Celula c={l.chegaram} mostrarTipos={tipoValido === 'todos'} /></td>", "<td><Celula c={l.chegaram} mostrarTipos={true} /></td>"],
  ['src/CargaDoPcpTela.tsx', TELA('C'), 'a leitura que falha não mostra a faixa vermelha', "{erro && (\n          <Faixa tom=\"erro\"", "{false && erro && (\n          <Faixa tom=\"erro\""],
  ['src/CargaDoPcpTela.tsx', TELA('C'), 'a leitura que falha mostra os números (zerados)', "{carregando ? <div className=\"acn-empty\">Carregando…</div> : erro || !ops ? null : (", "{carregando ? <div className=\"acn-empty\">Carregando…</div> : ("],
  ['src/CargaDoPcpTela.tsx', TELA('C'), '"Tentar de novo" não lê de novo', "<Botao pequeno onClick={lerDeNovo}>Tentar de novo</Botao>", "<Botao pequeno onClick={() => undefined}>Tentar de novo</Botao>"],
  ['src/CargaDoPcpDados.ts', TELA('A'), 'a leitura não traz as OPs que só saíram nas semanas mostradas (só a chegada)', ".or(`data_chegada_pcp.gte.${marco},pcp_kiting_em.gte.${marco},pcp_producao_em.gte.${marco}`)", ".or(`data_chegada_pcp.gte.${marco}`)"],
  ['src/RelatoriosTab.tsx', TELA('A'), 'o chip da carga some dos relatórios', "    {id:'cargapcp',   label:'Carga do PCP'},", "    // sem o chip\n    {id:'xx_sem_chip', label:'zz'},"],
  ['src/RelatoriosTab.tsx', TELA('A'), 'o chip abre a tela errada', "{aba==='cargapcp'    && <CargaDoPcpTela />}", "{aba==='cargapcp'    && <BomCertaDePrimeiraTela />}"],
];

const filtro = process.env.SO ? process.env.SO.toLowerCase() : '';
let pegos = 0, total = 0, semAlvo = 0;
for (const [arquivo, como, nome, de, para] of defeitos) {
  if (filtro && !nome.toLowerCase().includes(filtro)) continue;
  total++;
  const alvo = path.join(raiz, arquivo);
  const guardado = fs.readFileSync(alvo);
  const limpo = guardado.toString('utf8').replace(/\r\n/g, '\n');
  try {
    const partes = limpo.split(de);
    if (partes.length !== 2) { semAlvo++; console.log('NÃO APLICÁVEL (' + (partes.length - 1) + '): ' + nome); continue; }
    fs.writeFileSync(alvo, partes.join(para));
    let r;
    if (Array.isArray(como)) r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', como[1]], { cwd: raiz, encoding: 'utf8', timeout: 180000 });
    else r = spawnSync(process.execPath, ['ferramentas/teste_enderecos/teste_pcp_carga.cjs', process.env.TEMP || '.'], { cwd: raiz, encoding: 'utf8', timeout: 400000, env: { ...process.env, SO: como.tela } });
    if (r.status !== 0) { pegos++; console.log('pego   — ' + nome); } else console.log('ESCAPOU — ' + nome);
  } finally {
    fs.writeFileSync(alvo, guardado);
  }
}
console.log(`\n${pegos} de ${total} defeitos pegos${semAlvo ? ` (${semAlvo} sem alvo)` : ''}`);
process.exit(pegos === total ? 0 : 1);
