// Planta defeitos, um de cada vez, nas contas de tela da onda 6e e confere que `formacao_de_outro_setor.test.ts` os pega. O arquivo volta ao que era no fim, mesmo se der erro.
//   node ferramentas/teste_formacao_setor/plantar_defeitos_tela.cjs
const fs = require('fs'), path = require('path'); const { spawnSync } = require('child_process'); const raiz = path.resolve(__dirname, '../..');
const D = [   // nome, arquivo, de, para
  ['de outro setor vira "Sem cotação"', 'MarkupTermometro.tsx', `(m?.outroSetor ? 'outro_setor' : idFaixaMarkup(m?.pct, cfg))`, `idFaixaMarkup(m?.pct, cfg)`],
  ['a que não veio some calada', 'MarkupTermometro.tsx', `if (!c) { resultado[v.processo_id] ||= { pct: null, outroSetor: true }; return; }`, `if (!c) return;`],
  ['a alheia ganha da que a pessoa vê', 'MarkupTermometro.tsx', `Object.keys(cotacoesPorProcesso).forEach((id) => { delete resultado[id]; });`, `Object.keys(resultado).forEach((id) => { delete cotacoesPorProcesso[id]; });`],
  ['sem a faixa no filtro', 'MarkupTermometro.tsx', `  { id: 'outro_setor', label: 'De outro setor' },`, ``],
  ['conta a repetida', 'FormacaoFamilia.ts', `[...new Set(ligadas)].filter`, `[...ligadas].filter`],
  ['conta as que vieram', 'FormacaoFamilia.ts', `!vieram.has(id)`, `vieram.has(id)`],
  ['a ata lê sem dizer de quem', 'FormacaoDaLicitacao.ts', `{ p_licitacao: licitacaoId }`, `{}`],
  ['a ata esconde a leitura recusada', 'FormacaoDaLicitacao.ts', `if (error) return { formacao: null, erro: error };`, `if (error) return { formacao: null, erro: null };`],
  ['a ata esquece a oficial', 'FormacaoDaLicitacao.ts', `lista.find(x => x.vencedora) || `, ``],
  ['tela nova lê a tabela', 'KitEstrutura.ts', `supabase.rpc('formacao_que_usam_kit', { p_kit: produtoId }),`, `supabase.from('cotacoes_precos').select('id'),`],
];
let pegos = 0;
for (const [nome, arq, de, para] of D) {
  const p = path.join(raiz, 'src', arq); const antes = fs.readFileSync(p, 'utf8');
  if (antes.split(de).length !== 2) { console.log('NÃO PLANTADO', nome); continue; }
  try { fs.writeFileSync(p, antes.split(de).join(para)); const r = spawnSync('npx vitest run src/__tests__/regras/formacao_de_outro_setor.test.ts', { cwd: raiz, shell: true, encoding: 'utf8' });
    const ok = r.status !== 0 && /AssertionError|expected/.test(r.stdout + r.stderr); if (ok) pegos++; console.log((ok ? 'pegou      ' : 'NÃO PEGOU  ') + nome); } finally { fs.writeFileSync(p, antes); }
}
console.log(`${pegos} de ${D.length} defeitos pegos`); process.exit(pegos === D.length ? 0 : 1);
