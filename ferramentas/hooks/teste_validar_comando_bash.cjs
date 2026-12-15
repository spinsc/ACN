'use strict';
// Teste do hook ferramentas/hooks/validar_comando_bash.cjs (Etapa 1 do PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md).
// Roda sem banco, sem rede e sem dependência:  node ferramentas/hooks/teste_validar_comando_bash.cjs
// Parte 1: a função avaliar() contra uma tabela de comandos que DEVEM ser barrados e de comandos que DEVEM passar.
// Parte 2: o script de verdade, como o Claude Code o chama (JSON na entrada padrão), conferindo o código de saída.
const path = require('path');
const { spawnSync } = require('child_process');
const { avaliar } = require('./validar_comando_bash.cjs');

// o teste não depende de onde o repositório está: o "projeto" é um caminho fixo de mentira
process.env.CLAUDE_PROJECT_DIR = 'C:\\Users\\comp\\Documents\\Projetos\\ACN';

const DEVE_BARRAR = [
  ['git push --force', 'git-push-forcado'],
  ['git push -f origin main', 'git-push-forcado'],
  ['git push origin main --force', 'git-push-forcado'],
  ['git push -fu origin main', 'git-push-forcado'],
  ['git push origin +main', 'git-push-forcado'],
  ['git push origin +HEAD:main', 'git-push-forcado'],
  ['git -C C:/algum/lugar push --force', 'git-push-forcado'],
  ['cd pasta && git push --force', 'git-push-forcado'],
  ['npm run conferir && git push -f', 'git-push-forcado'],
  ['bash -c "git push --force"', 'git-push-forcado'],
  ['pwsh -Command "git push -f"', 'git-push-forcado'],
  ['GIT_TRACE=1 git push --force', 'git-push-forcado'],
  ['git reset --hard', 'git-reset-hard'],
  ['git reset --hard origin/main', 'git-reset-hard'],
  ['git reset HEAD~1 --hard', 'git-reset-hard'],
  ['sudo git reset --hard', 'git-reset-hard'],
  ['git status; git reset --hard', 'git-reset-hard'],
  ['rm -rf /', 'apagar-recursivo'],
  ['rm -rf /*', 'apagar-recursivo'],
  ['rm -rf ~', 'apagar-recursivo'],
  ['rm -rf $HOME', 'apagar-recursivo'],
  ['rm -rf .', 'apagar-recursivo'],
  ['rm -rf ./*', 'apagar-recursivo'],
  ['rm -rf *', 'apagar-recursivo'],
  ['rm -rf ..', 'apagar-recursivo'],
  ['rm -rf /c', 'apagar-recursivo'],
  ['rm -rf src', 'apagar-recursivo'],
  ['rm -rf ./src/', 'apagar-recursivo'],
  ['rm -rf "src"', 'apagar-recursivo'],
  ['rm -fr src', 'apagar-recursivo'],
  ['rm -r src', 'apagar-recursivo'],
  ['rm -rf src/*', 'apagar-recursivo'],
  ['rm -rf supabase', 'apagar-recursivo'],
  ['rm -rf .git', 'apagar-recursivo'],
  ['rm -rf node_modules .git', 'apagar-recursivo'],
  ['rm -rf /c/Users/comp/Documents/Projetos/ACN/src', 'apagar-recursivo'],
  ['rm -rf C:\\Users\\comp\\Documents\\Projetos\\ACN\\supabase', 'apagar-recursivo'],
  ['rm -rf /c/Users/comp/Documents/Projetos/ACN', 'apagar-recursivo'],
  ['Remove-Item -Recurse -Force src', 'apagar-recursivo'],
  ['Remove-Item -Recurse -Force .\\src', 'apagar-recursivo'],
  ['Remove-Item .git -Recurse', 'apagar-recursivo'],
  ['ri -r -fo .git', 'apagar-recursivo'],
  ['rd /s /q src', 'apagar-recursivo'],
  ['psql -c "DROP TABLE oples"', 'sql-destrutivo'],
  ['psql "$DB" -c "truncate table oples"', 'sql-destrutivo'],
  ['echo "DROP TABLE x;" | psql', 'sql-destrutivo'],
  ['sqlite3 banco.db "drop   table x"', 'sql-destrutivo'],
  ['supabase db query "TRUNCATE oples"', 'sql-destrutivo'],
  ["bash -c \"psql -c 'DROP TABLE x'\"", 'sql-destrutivo'],
  ["psql <<'EOF'\nDROP TABLE x;\nEOF", 'sql-destrutivo'],
];

const DEVE_PASSAR = [
  'ls -la',
  'git status',
  'git push',
  'git push origin main',
  'git push -u origin main',
  'git push --force-with-lease',
  'git push --force-if-includes origin main',
  'git push --follow-tags origin main',
  'git push --dry-run origin main',
  'git reset HEAD arquivo.txt',
  'git reset --soft HEAD~1',
  'git reset --mixed HEAD~1',
  'git log --oneline -5',
  'git diff origin/main...HEAD',
  'git fetch -f',
  'git commit -m "nunca usar git reset --hard nem git push --force"',
  "git commit -m 'rm -rf src e DROP TABLE x'",
  "git commit -F - <<'MSG'\nBloqueia git push --force e git reset --hard\nrm -rf src\nMSG",
  "cat > supabase/sql/x.sql <<'EOF'\nDROP TABLE public.x;\nTRUNCATE public.y;\nEOF",
  'cat > teste.ps1 <<@\nx\n@',
  'rm arquivo.txt',
  'rm -f src/__preview.tsx',
  'rm -rf src/__preview.tsx',
  'rm -rf node_modules',
  'rm -rf dist/*',
  'rm -f src',
  "git commit -m 'x; git reset --hard ; y'",
  "git commit -m 'depois && git push --force '",
  'rm src',
  'Remove-Item src',
  'Remove-Item -Force src',
  'git commit -m "feito; git reset --hard depois"',
  "git commit -m 'x && git push --force'",
  'echo "a | psql -c DROP TABLE x"',
  'rm -rf .claude/worktrees/x',
  'rm -rf .git/hooks/x',
  'rm -rf /tmp/pasta',
  'rm -rf /c/Users/comp/Documents/Projetos/ACN/src/__preview.tsx',
  'Remove-Item foo.txt',
  'Remove-Item -Recurse -Force node_modules',
  'Remove-Item -Force src\\__preview.tsx',
  'rd /s /q dist',
  'grep -rn "DROP TABLE" supabase/sql',
  'echo "TRUNCATE" > nota.txt',
  'psql --version',
  'psql -c "select count(*) from oples"',
  'supabase gen types',
  'npm run conferir && npx vite build',
  'node ferramentas/tipagem/orcamento_any.cjs --lista',
  'echo don\'t',
  'cd "C:\\Users\\comp\\Documents\\Projetos\\ACN" && git status',
  '',
  '   ',
];

let ok = 0;
const falhas = [];
const confere = (cond, descricao) => { if (cond) ok++; else falhas.push(descricao); };

for (const [cmd, regra] of DEVE_BARRAR) {
  const r = avaliar(cmd);
  confere(r && r.regra === regra, `DEVIA barrar (${regra}): ${JSON.stringify(cmd)} → ${r ? r.regra : 'passou'}`);
}
for (const cmd of DEVE_PASSAR) {
  const r = avaliar(cmd);
  confere(r === null, `DEVIA passar: ${JSON.stringify(cmd)} → barrou (${r && r.regra})`);
}
confere(avaliar(undefined) === null && avaliar(null) === null && avaliar(42) === null, 'entrada que não é texto deve passar');

// Parte 2: o script de verdade, como o Claude Code o chama
const script = path.join(__dirname, 'validar_comando_bash.cjs');
const rodar = (entrada) => spawnSync(process.execPath, [script], { input: entrada, encoding: 'utf8' });
const hook = (cmd, ferramenta = 'Bash') => JSON.stringify({ session_id: 'teste', hook_event_name: 'PreToolUse', tool_name: ferramenta, tool_input: { command: cmd } });

let r = rodar(hook('git push --force'));
confere(r.status === 2 && /BLOQUEADO/.test(r.stderr) && /git-push-forcado/.test(r.stderr), `script: git push --force deve sair 2 com o motivo (saiu ${r.status}: ${r.stderr.trim()})`);
r = rodar(hook('git reset --hard', 'PowerShell'));
confere(r.status === 2 && /git-reset-hard/.test(r.stderr), `script: reset --hard pelo PowerShell deve sair 2 (saiu ${r.status})`);
r = rodar(hook('git status'));
confere(r.status === 0 && r.stderr === '', `script: git status deve sair 0 e calado (saiu ${r.status}: ${r.stderr.trim()})`);
r = rodar('isto não é JSON');
confere(r.status === 0 && /liberei/.test(r.stderr), `script: entrada inválida deve LIBERAR (exit 0) e avisar (saiu ${r.status})`);
r = rodar('');
confere(r.status === 0, `script: entrada vazia deve liberar (saiu ${r.status})`);
r = rodar(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'x' } }));
confere(r.status === 0, `script: ferramenta sem command deve liberar (saiu ${r.status})`);

const total = ok + falhas.length;
if (falhas.length) {
  console.log(`FALHOU: ${falhas.length} de ${total} conferências`);
  for (const f of falhas) console.log('  - ' + f);
  process.exit(1);
}
console.log(`OK: ${ok} conferências (${DEVE_BARRAR.length} comandos barrados, ${DEVE_PASSAR.length} liberados, 6 do script de verdade)`);
