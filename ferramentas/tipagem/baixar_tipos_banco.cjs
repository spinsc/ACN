// Baixa o ESQUEMA do banco (só nomes e tipos de coluna, nenhuma linha de dado) para ferramentas/tipagem/banco.completo.ts,
// que é a entrada do gerar_tipos_banco.cjs. Primeiro passo do `npm run tipos-banco` (PLANO_BLINDAGEM_AMBIENTE.md, etapa 2, 15/12/2026).
//
// Por que um script e não um `... > banco.completo.ts` direto no package.json: o `>` do shell apaga o arquivo ANTES de o comando rodar;
// com a CLI sem login ou sem rede o banco.completo.ts ficava vazio e o gerador perdia a entrada. Aqui o arquivo só é trocado depois
// de a CLI responder bem e de a resposta parecer mesmo com os tipos do Supabase.
//
// Pré-requisito (uma vez por máquina): a Supabase CLI precisa de uma sessão. Rode `npx supabase@<versão abaixo> login` (abre o navegador)
// ou ponha SUPABASE_ACCESS_TOKEN no ambiente da SUA conta. O token NUNCA vai para o chat nem para o repositório.
//
// Uso (da raiz do projeto):   npm run tipos-banco     (baixa + gera as fatias; depois rode `npm run conferir`)
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const raiz = path.resolve(__dirname, '..', '..');
const destino = path.join(__dirname, 'banco.completo.ts');

// Versão da CLI FIXADA de propósito: o formato dos tipos já mudou uma vez (e quebrou o gerar_tipos_banco.cjs). Mudar só testando o gerador junto.
const VERSAO_DA_CLI = '3.6.0';

// O project-id é o do endereço que o sistema já usa (src/supabaseClient.ts): uma fonte só, nada repetido aqui.
const codigoDoCliente = fs.readFileSync(path.join(raiz, 'src', 'supabaseClient.ts'), 'utf8');
const achado = /https:\/\/([a-z0-9]+)\.supabase\.co/.exec(codigoDoCliente);
if (!achado) {
  console.error('Não achei o endereço do banco (https://<projeto>.supabase.co) em src/supabaseClient.ts, então não sei qual projeto consultar.');
  process.exit(1);
}
const projeto = achado[1];

console.log(`Baixando o esquema do projeto ${projeto} pela Supabase CLI ${VERSAO_DA_CLI} (a primeira vez baixa a CLI, pode demorar)...`);
const r = spawnSync(`npx --yes supabase@${VERSAO_DA_CLI} gen types typescript --project-id ${projeto}`, {
  cwd: raiz, encoding: 'utf8', shell: true, maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
});

const saida = r.stdout || '';
const erro = (r.stderr || '').trim();
const pareceTipos = saida.includes('public: {') && saida.includes('Tables: {');

if (r.status !== 0 || !pareceTipos) {
  console.error('\nNÃO foi possível baixar o esquema do banco. O banco.completo.ts anterior ficou como estava (nada foi trocado).');
  if (erro) console.error('\nResposta da CLI:\n' + erro.split('\n').slice(-12).join('\n'));
  else if (r.status === 0) console.error('\nA CLI respondeu, mas o texto não parece o arquivo de tipos (falta "public: {" ou "Tables: {").');
  if (/access token|not logged in|login|unauthori[sz]ed|401|403|forbidden/i.test(erro)) {
    console.error(`\nParece falta de sessão da CLI. Rode, no seu terminal:   npx supabase@${VERSAO_DA_CLI} login\n(ou defina SUPABASE_ACCESS_TOKEN na sua conta; nunca no chat nem no repositório) e repita:  npm run tipos-banco`);
  }
  process.exit(1);
}

// troca atômica: escreve ao lado e renomeia, para uma queda no meio não deixar o arquivo pela metade
const provisorio = destino + '.novo';
fs.writeFileSync(provisorio, saida, 'utf8');
fs.renameSync(provisorio, destino);
console.log(`Esquema gravado em ferramentas/tipagem/banco.completo.ts (${(saida.length / 1024).toFixed(0)} KB, fora do git).`);
