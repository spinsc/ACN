# PLANO — Arquitetura de memória e guardrails (segunda fase de profissionalização)

Pedido do Matheus em 15/12/2026, depois do `PLANO_BLINDAGEM_AMBIENTE.md`: unir travas técnicas (hooks do Claude Code e testes de regra), uma memória do sistema que cabe na janela de contexto (mapa e diário de armadilhas), passagem de turno entre sessões e revisão cruzada (quem faz não é quem confere). **Nada aqui muda o que os usuários veem no sistema.**

## Decisões já tomadas com o Matheus (15/12/2026)

1. **Passagem de turno:** a skill `fechar-repositorio` existente serve para tornar o repositório privado (só roda quando se digita `/fechar-repositorio`), então **não é tocada**. O protocolo de encerramento vai para uma **skill nova, `encerrar-sessao`**, mais uma regra curta no `CLAUDE.md`.
2. **`ESTADO_ATUAL_PROJETO.md`** (331 linhas, parado em 26/11/2026, com trechos hoje falsos como "`@ts-nocheck` obrigatório" e "RLS desabilitado") **é reescrito nas 4 seções pedidas e o texto antigo é arquivado** em `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md`, sem perder nada.
3. **Golden datasets só com dados inventados, no formato real.** O repositório é público e custo, markup e preço são informação comercial. Dado real anonimizado só entra se o Matheus pedir e revisar cada arquivo.

## Decisões minhas, a confirmar na revisão

- **Matcher do hook = `Bash|PowerShell`** (o pedido dizia só `Bash`): esta máquina tem as duas ferramentas e o campo `command` é o mesmo; só com `Bash`, um `git push --force` pelo PowerShell passaria.
- **`rm -rf` só é barrado quando o alvo é a raiz** (`/`, `~`, `.`, `*`, raiz do disco) **ou as pastas `src`, `supabase`, `.git`** (também com `/` ou `/*` no fim). Subpasta (`src/__preview.tsx`, `node_modules`, `.claude/worktrees/x`) passa: é a limpeza do dia a dia.
- **`git push` com `--force-with-lease` passa** (não estava na lista); `--force`, `-f` e `+refspec` são barrados. `git reset --hard` é sempre barrado.
- **`DROP TABLE` / `TRUNCATE` só são barrados quando a mesma linha chama um cliente SQL** (`psql`, `supabase`, `sqlite3`, `mysql`, `sqlcmd`). Procurar o texto (`grep`), escrevê-lo num `.sql` ou citá-lo numa mensagem de commit passa. **Limite que fica dito:** o hook só vê o Bash/PowerShell; as migrações feitas pelo conector do Supabase (`apply_migration`, `execute_sql`) não passam por ele e continuam protegidas só pelas regras 4 e 5 do `CLAUDE.md` e pelos scripts com guarda.
- **O hook falha aberto:** se não conseguir ler a entrada, libera (um defeito nele nunca pode travar o trabalho todo) e avisa no `stderr`.
- **No `MAPA_SISTEMA.md` a coluna "Pasta em src/" vira "Arquivos em src/":** o `src/` é plano (648 arquivos soltos e só `assets`, `banco` e `utils` como pastas), então o domínio se acha pelo prefixo do nome (`Fiscal*`, `Terceiros*`…) e pela fatia `src/banco/tipos.<fatia>.ts`.
- **`/revisar-pr` compara com `origin/main`, não com `main`:** aqui se trabalha direto na `main`, então `git diff main...HEAD` é sempre vazio; vale `git diff origin/main...HEAD` (o que ainda não foi publicado) mais o que está no índice e na árvore.
- **Vitest em arquivo à parte (`vitest.config.ts`)**, para o `vite build` não carregar nada de teste.
- **A "seção de fluxo de trabalho" do `CLAUDE.md` não existe:** crio uma, curta, logo depois de "Como falar".

## Etapa 1 — Hooks nativos do Claude Code

- [x] 1.1 `.claude/settings.json` não existia (só `launch.json` e `skills/` são versionados): criado, versionado.
- [x] 1.2 `ferramentas/hooks/validar_comando_bash.cjs`: lê o JSON do `PreToolUse` na entrada padrão e olha `tool_input.command`; função pura exportada (`avaliar`) e uso direto por linha de comando; `exit 2` + motivo no `stderr` quando barra, `exit 0` quando libera.
- [x] 1.3 Padrões barrados (e o que passa) como nas decisões acima; aspas e corpos de `<<EOF` não contam para git e `rm`, para a mensagem de um commit poder citar "git reset --hard".
- [x] 1.4 Registrado em `hooks.PreToolUse` (`matcher: "Bash|PowerShell"`, `shell: "bash"`, caminho por `${CLAUDE_PROJECT_DIR:-.}`, tempo limite de 10 s). Se o hook falhar por qualquer motivo, o comando segue (padrão do Claude Code: `onFailure: continue`).
- [x] 1.5 Teste (**110 conferências, 20 defeitos plantados no hook e os 20 pegos; simulado por `echo` com o comando exato do `settings.json` nas 4 grafias do caminho; disparo confirmado ao vivo nesta sessão, pelo Bash e pelo PowerShell, com um push forçado simulado para um remoto inexistente**): `ferramentas/hooks/teste_validar_comando_bash.cjs` (casos que barram, casos que passam, entrada inválida) e simulação por `echo` com o `exit` conferido. **O Claude Code só lê o `settings.json` ao abrir a sessão: o disparo de verdade só se confirma numa sessão nova.**

## Etapa 2 — Vitest e golden datasets

- [x] 2.1 `vitest` como `devDependency` (versão compatível com o Vite 8 do projeto), `package-lock.json` junto. **Feito:** vitest 5.1.2 (usa o mesmo Vite 8.1.0; pede Node 22.12 ou 24, e o CI usa o 24).
- [x] 2.2 `vitest.config.ts` com `include: ['src/__tests__/**/*.test.ts']`; garantir que `tsconfig`, `escopo_git.cjs` e as travas de `any` e `Livre` do `conferir` não quebram com os arquivos de teste (eles ficam dentro de `src/`, então passam pela checagem estrita). **Feito:** `vitest.config.ts` (também listado em `tsconfig.node.json`); o `conferir` roda o `tsc` estrito sobre os testes (sem `any`, sem `Livre`, sem módulo do Node: os JSONs entram por `import.meta.glob`).
- [x] 2.3 `src/__tests__/golden/README.md` (15 linhas) e um caso de exemplo `golden/formacao_preco/` (`entrada.json` inventada, `esperado.json` conferido à mão contra a regra oficial) com o teste que o lê. **Feito** (`golden/formacao_preco/`, 6 itens inventados; o teste falha de propósito se uma pasta não tiver calculador).
- [x] 2.4 `src/__tests__/regras/formacao_calculo.test.ts`: `custoComImpostos` e `precoUnitario` (a conta oficial do preço); valores esperados calculados à mão, não pela própria função. **Feito:** 18 testes; valores à mão a partir da regra do `CLAUDE.md`.
- [x] 2.5 `"test:regras": "vitest run"` no `package.json` e `npm run test:regras` encadeado no fim do `conferir` (o `.githooks/pre-push` e o CI já rodam o `conferir`). **Feito:** `npm run conferir` completo verde, com os 22 testes dentro dele.
- [x] 2.6 Defeito plantado: estragar a fórmula de propósito, ver o teste falhar, restaurar. **Feito:** 8 defeitos plantados na conta de preço e no `esperado.json`, os 8 pegos; arquivos restaurados (sem diferença no git).

## Etapa 3 — Palácio da Memória, diário de cicatrizes e passagem de turno

- [x] 3.1 `MAPA_SISTEMA.md` (máximo 100 linhas, tabela de 4 colunas) montado a partir de `ferramentas/tipagem/fatias_do_banco.json`, dos prefixos de `src/` e dos tipos do banco; cada tabela e RPC citada é conferida contra o esquema. **Feito:** 54 linhas, 34 domínios; cada arquivo, tabela e RPC citados foi conferido contra o esquema real (291 tabelas, 270 funções) e contra `src/`.
- [x] 3.2 `ARMADILHAS_E_SOLUCOES.md` com as 4 lições (RPC sem valor padrão no PostgREST, remover tabela, `NonNullable<Json>` na tipagem, hooks no Windows), cada fato conferido no código antes de escrever. **Feito:** as 4 lições, cada fato conferido no código e no plano da blindagem; a das RPCs diz que ainda não foi testada na tela.
- [x] 3.3 `ESTADO_ATUAL_PROJETO.md` reescrito nas 4 seções (`1. Concluído (com hash do commit)`, `2. Em aberto / Pendências`, `3. Próximo passo exato (arquivo ou comando)`, `4. Alertas de banco / deploy`); o antigo arquivado em `PLANOS CONCLUIDOS/`. **Feito:** o texto antigo (331 linhas, até 26/11/2026) foi para `PLANOS CONCLUIDOS/ESTADO_ATUAL_PROJETO_ate_20261126.md` com aviso no topo; o `CURSOR_PARALLEL_SYNC.md` (que mandava ignorar o `ESTADO_ATUAL`) teve a linha 4 corrigida e ganhou as linhas dos dois arquivos novos.
- [x] 3.4 Skill `.claude/skills/encerrar-sessao/SKILL.md` com os dois passos obrigatórios (atualizar o estado; anotar a armadilha se houve correção de bug não trivial). **Feito** (decisão do Matheus: skill nova `encerrar-sessao`, a `fechar-repositorio` não foi tocada).

## Etapa 4 — Revisão cruzada e entrevista de requisitos

- [x] 4.1 Skill `.claude/skills/revisar-pr/SKILL.md` com o checklist de 6 pontos, lendo `git diff origin/main...HEAD` mais o índice e a árvore, com a mentalidade de revisor externo e o relatório no formato "ponto, achado, arquivo e linha". **Feito:** o checklist tem os 6 pontos, cada um com o que procurar neste projeto (RLS `etapa17_*`, `uid_efetivo`, dois CNPJ, parâmetros de `.rpc()`, `intervaloVisivel`, `// any-ok`, `// livre-ok`), e o relatório pede `arquivo:linha` e o que não foi possível conferir.
- [x] 4.2 `CLAUDE.md`: **Regra de Entrevista Antes do Plano** (3 a 5 perguntas curtas sobre casos de borda, permissões e exceções antes de redigir qualquer `PLANO_*.md` ou iniciar módulo complexo), seção "Fluxo de trabalho" (ler `MAPA_SISTEMA.md` e `ARMADILHAS_E_SOLUCOES.md` antes de começar; rodar `/revisar-pr` antes de dar um módulo grande por concluído; usar `/encerrar-sessao` ao fim) e este plano na tabela de planos em andamento. **Feito:** regra 9 (entrevista antes do plano), seção "Fluxo de trabalho" (ler `ESTADO_ATUAL_PROJETO.md`, `MAPA_SISTEMA.md` e `ARMADILHAS_E_SOLUCOES.md`; `/revisar-pr` antes de concluir módulo grande; `/encerrar-sessao` ao fim), `npm run test:regras` no Ambiente, na regra 1 e na tabela de utilitários, e o hook na tabela de utilitários.

## Validação final (antes do commit)

- [x] `npm run conferir && npx vite build` verdes juntos (Vitest, tipagem, travas e build): **0 erros de tipo, 0 `any`, 22 testes, build em 1 min 6 s; `npm ci --dry-run` aceita o `package-lock.json`; teste do hook com 110 conferências.**
- [x] Resumo e `MAPA_SISTEMA.md` apresentados ao Matheus em 15/12/2026. **Nada foi commitado nem publicado: falta a revisão e o pedido dele.**

## Fora do escopo (ficam para pedido)

- Migrar os testes de `ferramentas/teste_enderecos/` e `ferramentas/teste_fiscal/` (centenas de conferências em `.mjs`) para o Vitest.
- Hook também para as ferramentas do conector do Supabase.
- Golden datasets com dado real anonimizado.
