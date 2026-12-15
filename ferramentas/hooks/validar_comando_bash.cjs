#!/usr/bin/env node
'use strict';
// Hook PreToolUse do Claude Code (plano PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md, Etapa 1, 15/12/2026).
// Lê da entrada padrão o JSON que o Claude Code manda antes de cada comando do Bash e do PowerShell
// ({ tool_name, tool_input: { command } }) e BLOQUEIA (exit 2, motivo no stderr, que volta para o Claude) o comando
// destrutivo que o projeto não aceita sem o usuário:
//   1. git push forçado (--force, -f, +ref)         2. git reset --hard
//   3. rm -rf (e equivalentes do PowerShell) na raiz ou em src, supabase, .git
//   4. DROP TABLE / TRUNCATE jogado direto num cliente SQL do terminal.
// É uma rede de proteção contra engano, NÃO uma fronteira de segurança (quem quer contornar contorna). Por isso:
// - o comando é lido por PALAVRAS, respeitando aspas e blocos <<EOF: a mensagem de um commit que cita "git reset --hard" passa;
// - se o script não entender a entrada, LIBERA (exit 0) e avisa no stderr: um defeito aqui nunca pode travar o trabalho todo.
// Limite dito de propósito: só enxerga Bash e PowerShell. As migrações feitas pelo conector do Supabase (apply_migration,
// execute_sql) não passam por aqui e seguem protegidas pelas regras 4 e 5 do CLAUDE.md e pelos scripts com guarda.
// Arquivo .cjs e Node puro (sem dependência) para rodar igual no Git Bash, no PowerShell e no CI, sem problema de CRLF.
// Teste: node ferramentas/hooks/teste_validar_comando_bash.cjs

const CLIENTES_SQL = new Set(['psql', 'pgcli', 'sqlite3', 'sqlite', 'mysql', 'mariadb', 'sqlcmd']);
const ENVOLTORIOS = new Set(['sudo', 'time', 'nohup', 'command', 'exec', 'env', 'nice', 'builtin']);
const SHELLS_BASH = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const SHELLS_PS = new Set(['pwsh', 'powershell']);
const COMANDOS_DE_APAGAR = new Set(['rm', 'remove-item', 'ri', 'rd', 'rmdir', 'del', 'erase']);
const COMANDOS_ESTILO_CMD = new Set(['rd', 'rmdir', 'del', 'erase']);
const PASTAS_CENTRAIS = ['src', 'supabase', '.git'];
const RAIZES = new Set(['/', '~', '$home', '${home}', '.', '..', '*', '.*', '%userprofile%', '$env:userprofile', '$pwd', '${pwd}']);
const PERIGO_SQL = /\b(drop\s+table|truncate)\b/i;
const PROFUNDIDADE_MAXIMA = 3;

// ───────────── leitura do comando em palavras ─────────────

/** Tira o corpo dos blocos <<EOF (bash) e @' '@ (PowerShell): é texto de arquivo ou de mensagem, não comando. */
function tirarCorposDeBloco(texto) {
  let t = texto.replace(/@(['"])[ \t]*\r?\n[\s\S]*?\r?\n[ \t]*\1@/g, ' ');
  for (let n = 0; n < 20; n++) {
    const m = /(?<!<)<<(?!<)-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(t);
    if (!m) break;
    const fimMarcador = m.index + m[0].length;
    const quebra = t.indexOf('\n', fimMarcador);
    if (quebra === -1) { t = t.slice(0, m.index); break; }
    const fim = new RegExp('^[ \\t]*' + m[2] + '[ \\t]*\\r?$', 'm').exec(t.slice(quebra + 1));
    const depois = fim ? quebra + 1 + fim.index + fim[0].length : t.length;
    // o marcador some e o resto da linha (um "&& outro comando") continua valendo
    t = t.slice(0, m.index) + ' ' + t.slice(fimMarcador, quebra) + '\n' + t.slice(depois);
  }
  return t;
}

/** Divide em comandos (por ; && || | & e quebra de linha) e cada comando em palavras, sem as aspas. */
function segmentar(texto) {
  const segs = [];
  let toks = [];
  let cur = '';
  let temPalavra = false;
  const fimPalavra = () => { if (temPalavra) { toks.push(cur); cur = ''; temPalavra = false; } };
  const fimComando = () => { fimPalavra(); if (toks.length) segs.push(toks); toks = []; };
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c === "'") {
      const j = texto.indexOf("'", i + 1);
      if (j === -1) { cur += texto.slice(i + 1); temPalavra = true; break; }   // aspa sem par: trata o resto como texto comum (erra para o lado de barrar)
      cur += texto.slice(i + 1, j); temPalavra = true; i = j; continue;
    }
    if (c === '"') {
      let j = i + 1, s = '';
      while (j < texto.length && texto[j] !== '"') {
        if (texto[j] === '\\' && '"\\$`'.includes(texto[j + 1] || '')) { s += texto[j + 1]; j += 2; continue; }   // barra de caminho do Windows ("C:\Users") fica como está
        s += texto[j]; j++;
      }
      cur += s; temPalavra = true; i = j; continue;
    }
    if (c === '#' && !temPalavra) { while (i < texto.length && texto[i] !== '\n') i++; i--; continue; }   // comentário
    if (c === ';' || c === '&' || c === '|' || c === '\n' || c === '\r' || c === '(' || c === ')') { fimComando(); continue; }
    if (c === ' ' || c === '\t') { fimPalavra(); continue; }
    cur += c; temPalavra = true;
  }
  fimComando();
  return segs;
}

const nomeBase = (p) => String(p).replace(/\\/g, '/').split('/').pop().replace(/\.(exe|cmd|bat|ps1)$/i, '').toLowerCase();

/** Acha o comando de verdade: pula VAR=valor e envoltórios (sudo, time, env...). */
function comandoDe(toks) {
  let i = 0;
  for (;;) {
    while (i < toks.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(toks[i])) i++;
    if (i < toks.length && ENVOLTORIOS.has(nomeBase(toks[i]))) {
      i++;
      while (i < toks.length && toks[i].startsWith('-')) i++;
      continue;
    }
    break;
  }
  if (i >= toks.length) return null;
  return { nome: nomeBase(toks[i]), args: toks.slice(i + 1) };
}

// ───────────── as regras ─────────────

function regraGit(args) {
  let i = 0;
  while (i < args.length) {
    const a = args[i];
    if (a === '-C' || a === '-c' || a === '--git-dir' || a === '--work-tree' || a === '--namespace') { i += 2; continue; }
    if (a.startsWith('-')) { i++; continue; }
    break;
  }
  const sub = args[i];
  const resto = args.slice(i + 1);
  if (sub === 'push') {
    // --force-with-lease e --force-if-includes são as formas seguras e passam
    const forcado = resto.some((a) => a === '--force' || /^-[A-Za-z]*f[A-Za-z]*$/.test(a) || /^\+[^\s+]/.test(a));
    if (forcado) {
      return {
        regra: 'git-push-forcado',
        motivo: 'git push forçado (--force, -f ou +ref) reescreve o histórico publicado e pode derrubar o trabalho de outras sessões. '
          + 'O projeto só publica com push normal e com o OK do usuário (regra 2 do CLAUDE.md). Se a reescrita for mesmo necessária, peça ao usuário para rodar o comando no terminal dele.',
      };
    }
  }
  if (sub === 'reset' && resto.includes('--hard')) {
    return {
      regra: 'git-reset-hard',
      motivo: 'git reset --hard joga fora, sem volta, tudo o que não foi commitado (e a árvore pode ter trabalho de outra sessão). '
        + 'Use git stash, git restore <arquivo> ou git reset --soft; se for mesmo preciso, peça ao usuário para rodar no terminal dele.',
    };
  }
  return null;
}

/** Deixa o caminho comparável: barras para frente, /c/ vira c:/, sem barra, "/*" nem "/." no fim, sem "./" na frente, minúsculo. */
function canon(p) {
  let t = String(p).trim().replace(/\\/g, '/');
  t = t.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:');
  let antes;
  do { antes = t; t = t.replace(/\/+$/, '').replace(/\/\*$/, '').replace(/\/\.$/, ''); } while (t !== antes);
  if (t === '') return '/';
  return t.replace(/^\.\//, '').toLowerCase();
}

function alvoCentral(alvo) {
  const c = canon(alvo);
  if (RAIZES.has(c) || /^[a-z]:$/.test(c)) return 'a raiz';
  if (PASTAS_CENTRAIS.includes(c)) return c;
  const projeto = canon(process.env.CLAUDE_PROJECT_DIR || process.cwd());
  if (c === projeto) return 'a raiz do projeto';
  for (const p of PASTAS_CENTRAIS) if (c === projeto + '/' + p) return p;
  return null;
}

function regraApagar(nome, args) {
  const recursivo = args.some((a) => a === '--recursive'
    || (/^-[fiIrRdvx]+$/.test(a) && /[rR]/.test(a))
    || /^-(r|re|rec|recu|recur|recurs|recurse)$/i.test(a)
    || (COMANDOS_ESTILO_CMD.has(nome) && /^\/s$/i.test(a)));
  if (!recursivo) return null;
  for (const a of args) {
    if (a.startsWith('-')) continue;
    if (COMANDOS_ESTILO_CMD.has(nome) && /^\/[a-z]$/i.test(a)) continue;   // /s /q do cmd (num rm, "/c" é o disco C: do Git Bash e continua valendo)
    const onde = alvoCentral(a);
    if (onde) {
      return {
        regra: 'apagar-recursivo',
        motivo: `Apagar de forma recursiva "${a}" levaria ${onde === 'a raiz' || onde === 'a raiz do projeto' ? onde : 'a pasta central ' + onde}. `
          + 'Apague só o subcaminho que precisa (por exemplo src/__preview.tsx) ou peça ao usuário para fazer no terminal dele.',
      };
    }
  }
  return null;
}

function ehClienteSql(toks) {
  const c = comandoDe(toks);
  if (!c) return false;
  if (CLIENTES_SQL.has(c.nome)) return true;
  return c.nome === 'supabase' && c.args.some((a) => a === 'db' || a === 'sql' || a === 'migration');
}

function avaliarSegmento(toks, profundidade) {
  const c = comandoDe(toks);
  if (!c) return null;
  if (c.nome === 'git') return regraGit(c.args);
  if (COMANDOS_DE_APAGAR.has(c.nome)) return regraApagar(c.nome, c.args);
  if (profundidade >= PROFUNDIDADE_MAXIMA) return null;
  // bash -c "...", pwsh -Command "...", cmd /c ..., eval ...: o que vem dentro vale como comando
  if (SHELLS_BASH.has(c.nome)) {
    const i = c.args.findIndex((a) => /^-[a-zA-Z]*c$/.test(a));
    if (i >= 0 && c.args[i + 1] != null) return avaliarTexto(c.args[i + 1], profundidade + 1);
  }
  if (SHELLS_PS.has(c.nome)) {
    const i = c.args.findIndex((a) => /^-c(o(m(m(a(n(d)?)?)?)?)?)?$/i.test(a));
    const resto = i >= 0 ? c.args.slice(i + 1) : c.args.filter((a) => !a.startsWith('-'));
    if (resto.length) return avaliarTexto(resto.join(' '), profundidade + 1);
  }
  if (c.nome === 'cmd') {
    const i = c.args.findIndex((a) => /^\/[ck]$/i.test(a));
    if (i >= 0) return avaliarTexto(c.args.slice(i + 1).join(' '), profundidade + 1);
  }
  if (c.nome === 'eval') return avaliarTexto(c.args.join(' '), profundidade + 1);
  return null;
}

function avaliarTexto(texto, profundidade) {
  const segs = segmentar(tirarCorposDeBloco(texto));
  for (const toks of segs) {
    const r = avaliarSegmento(toks, profundidade);
    if (r) return r;
  }
  // DROP TABLE / TRUNCATE só preocupam quando a MESMA linha chama um cliente SQL (vale também o "echo ... | psql"):
  // procurar o texto (grep), escrevê-lo num .sql ou citá-lo numa mensagem de commit passa
  if (segs.some(ehClienteSql) && PERIGO_SQL.test(texto)) {
    return {
      regra: 'sql-destrutivo',
      motivo: 'DROP TABLE / TRUNCATE direto num cliente SQL do terminal. Pelas regras 4 e 5 do CLAUDE.md, tabela só some com o OK explícito do usuário, '
        + 'por um script versionado com guarda (supabase/sql/...) e com a reversão ao lado.',
    };
  }
  return null;
}

/** @returns {{regra: string, motivo: string} | null} null = pode rodar */
function avaliar(comando) {
  if (typeof comando !== 'string' || !comando.trim()) return null;
  return avaliarTexto(comando, 0);
}

module.exports = { avaliar };

// ───────────── uso como hook (entrada padrão) ─────────────

if (require.main === module) {
  let entrada = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { entrada += d; });
  process.stdin.on('end', () => {
    let achado = null;
    try {
      const dados = JSON.parse(entrada);
      achado = avaliar(dados && dados.tool_input && dados.tool_input.command);
    } catch (e) {
      process.stderr.write('validar_comando_bash: não entendi a entrada do hook, liberei o comando (' + (e && e.message) + ')\n');
      process.exit(0);
    }
    if (!achado) process.exit(0);
    // o exit só depois de o texto sair: no Windows a escrita em pipe pode ser assíncrona
    process.stderr.write('BLOQUEADO pelo hook do projeto (' + achado.regra + '): ' + achado.motivo + '\n', () => process.exit(2));
  });
}
