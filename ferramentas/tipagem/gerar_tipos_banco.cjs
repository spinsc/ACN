// Gerador das FATIAS de tipos do banco (PLANO_TIPAGEM.md, etapa 3, 27/11/2026).
//
// Por que fatias e não o banco inteiro: com todas as ~600 tabelas no `createClient<Database>`, o `tsc` foi de 42 s para mais de 4 min (medido em
// 27/11/2026) e apareceram 154 erros de ruído (funções que devolvem `Json`, colunas `Json`, `insert` com objeto montado em tempo de execução).
// Com a fatia de UM módulo o `tsc` continua em 42 s e o módulo ganha a checagem de nome de tabela, de coluna e de função.
//
// uso (da raiz do projeto):
//   1. peça os tipos completos ao Supabase (ferramenta `generate_typescript_types` do Claude, ou `npx supabase gen types typescript --project-id qgemelnuqdilnggxmrdw`)
//      e grave o texto em  ferramentas/tipagem/banco.completo.ts  (esse arquivo NÃO vai para o repositório);
//   2. node ferramentas/tipagem/gerar_tipos_banco.cjs            → reescreve src/banco/tipos.<fatia>.ts de cada fatia de fatias_do_banco.json;
//   3. npm run conferir.
// Rode de novo a cada migração que mexa em tabela ou função de uma fatia (acrescentar coluna, mudar o retorno de uma função…).
// Só entra no arquivo gerado o ESQUEMA (nomes e tipos de coluna); nenhum dado, nenhuma linha.
const fs = require('fs');
const path = require('path');

const raiz = path.resolve(__dirname, '..', '..');
const entrada = path.join(__dirname, 'banco.completo.ts');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'fatias_do_banco.json'), 'utf8'));

if (!fs.existsSync(entrada)) {
  console.error('Falta ferramentas/tipagem/banco.completo.ts (os tipos completos do banco). Veja o passo 1 no começo deste arquivo.');
  process.exit(1);
}
const L = fs.readFileSync(entrada, 'utf8').replace(/\r\n/g, '\n').split('\n');
const achar = (re, de = 0) => { for (let k = de; k < L.length; k++) if (re.test(L[k])) return k; return -1; };
const iPublic = achar(/^  public: \{/);
if (iPublic < 0) { console.error('Não achei "public: {" no arquivo de tipos completos.'); process.exit(1); }

// um bloco (Tables ou Functions) tem entradas com 6 espaços; a entrada pode ter uma linha só ou várias
function entradasDoBloco(nome) {
  const ini = achar(new RegExp('^    ' + nome + ': \\{'), iPublic);
  const mapa = new Map();
  let k = ini + 1;
  while (!/^    \}/.test(L[k])) {
    const m = /^      ([a-zA-Z0-9_]+): /.exec(L[k]);
    if (m) {
      let f = k;
      const abre = /\{\s*$/.test(L[k]);          // termina em "{": entrada de várias linhas, fecha em "      }"
      if (abre) while (!/^      \}/.test(L[f])) f++;
      mapa.set(m[1], L.slice(k, f + 1));
      k = f + 1;
    } else k++;
  }
  return mapa;
}
const todasTabelas = entradasDoBloco('Tables');
const todasFuncoes = entradasDoBloco('Functions');
const todasVisoes = entradasDoBloco('Views');   // leva 14 (30/11/2026): visões (`*_basico`, `vw_*`) que o módulo lê entram na fatia por `visoes`
const cabecalho = L.slice(0, iPublic + 1).join('\n');   // o tipo Json, o começo de Database e a versão do PostgREST

let falhou = false;
const pasta = path.join(raiz, 'src', 'banco');
fs.mkdirSync(pasta, { recursive: true });
for (const [nome, def] of Object.entries(config)) {
  if (nome.startsWith('_')) continue;
  const faltam = [];
  const linhasTabelas = [], linhasFuncoes = [], linhasVisoes = [];
  for (const v of def.visoes || []) { const e = todasVisoes.get(v); if (!e) faltam.push('visão ' + v); else linhasVisoes.push(...e); }
  for (const t of def.tabelas || []) { const e = todasTabelas.get(t); if (!e) faltam.push('tabela ' + t); else linhasTabelas.push(...(def.jsonComoAny ? e.map(l => l.replace(/^(\s+[a-z_0-9]+\??: )(?:NonNullable<Json>|Json)( \| null)?(\s*)$/, '$1any$3')) : e)); }   // 15/12/2026: a Supabase CLI 3.6 escreve a coluna jsonb NOT NULL como `NonNullable<Json>` (o gerador antigo escrevia `Json`); sem aceitar essa forma metade das colunas jsonb deixava de virar `any`.
  // `jsonComoAny` (leva 15): coluna jsonb vira `any`, porque a tela lê a lista ou o objeto de dentro dela sem cast em cada uso
  for (const f of def.funcoes || []) {
    let e = todasFuncoes.get(f);
    if (!e) { faltam.push('função ' + f); continue; }
    // `retornos`: função que devolve `Json` ganha o tipo do que a tela de fato lê (o gerador do Supabase só sabe dizer `Json`)
    const ret = (def.retornos || {})[f];
    if (ret) {
      // o gerador do Supabase escreve a função de duas formas: com `Returns: Json` numa linha só dele (várias linhas) ou tudo numa linha, `{ Args: { p_id: string }; Returns: Json }`
      // (a função sem argumento opcional); a primeira a usar a segunda foi `licitacao_instrumento_detalhe`, em 30/11/2026, e a regra antiga (linha SÓ com o retorno) a recusava
      // dizendo que "o retorno já não é Json". O `Json` tem de vir seguido de `}` ou do fim da linha, para não pegar `Json[]` nem `Json | null`.
      const ehRetornoJson = /Returns: Json(?=\s*(?:\}|$))/;
      const i = e.findIndex(l => ehRetornoJson.test(l));
      if (i < 0) { faltam.push('função ' + f + ' (o retorno dela já não é Json: tire o ajuste de "retornos")'); continue; }
      e = e.slice(); e[i] = e[i].replace(ehRetornoJson, 'Returns: ' + ret);
    }
    linhasFuncoes.push(...e);
  }
  if (faltam.length) { console.error(`Fatia "${nome}": não existem nos tipos completos: ${faltam.join(', ')}`); falhou = true; continue; }
  const texto = [
    `// GERADO por ferramentas/tipagem/gerar_tipos_banco.cjs — NÃO editar à mão. Fatia "${nome}" do esquema do banco (só nomes e tipos de coluna).`,
    '// Para mudar o que entra aqui: ferramentas/tipagem/fatias_do_banco.json. Para atualizar depois de uma migração: ver o começo do gerador.',
    cabecalho,
    '    Tables: {',
    ...linhasTabelas,
    '    }',
    '    Views: {',
    ...(linhasVisoes.length ? linhasVisoes : ['      [_ in never]: never']),
    '    }',
    '    Functions: {',
    ...linhasFuncoes,
    '    }',
    '    Enums: {',
    '      [_ in never]: never',
    '    }',
    '    CompositeTypes: {',
    '      [_ in never]: never',
    '    }',
    '  }',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(pasta, `tipos.${nome}.ts`), texto);
  console.log(`Fatia "${nome}": ${linhasTabelas.length ? (def.tabelas || []).length : 0} tabela(s), ${(def.funcoes || []).length} função(ões), ${texto.split('\n').length} linhas → src/banco/tipos.${nome}.ts`);
}
process.exit(falhou ? 1 : 0);
