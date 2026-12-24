---
name: visual-novo
description: INICIAR ou CONTINUAR a migração de todo o sistema para o visual novo (modelo Q), que roda sozinha e publica tela por tela até o usuário pausar. Use quando o usuário digitar /visual-novo, pedir para iniciar/continuar o visual novo, ou quando a tarefa agendada "visual-novo-continuar" rodar. Para parar existe /visual-novo-pausar.
---

# Visual novo: iniciar ou continuar

A fonte da verdade é o `PLANO_VISUAL_NOVO.md` (raiz). Leia-o inteiro, e o `CLAUDE.md`, antes de qualquer coisa. Responda em português.

## 0) Ligar

- **Primeira vez:** crie a pasta de trabalho da seção 2 antes de tudo. Os comandos `estado.cjs` rodam dela (o estado é um só para todas as pastas).

- Se foi o **usuário** que digitou o comando: `node ferramentas/visual_novo/estado.cjs ligar`, e crie (ou reative) a tarefa agendada `visual-novo-continuar` (`mcp__scheduled-tasks__list_scheduled_tasks`, depois `create_scheduled_task` ou `update_scheduled_task` com `enabled: true`), de hora em hora (`cronExpression: "7 * * * *"`), com o texto da seção "Tarefa agendada" abaixo. Ela é o que faz o trabalho voltar depois de um limite de uso ou de um reinício.
- Se foi a **tarefa agendada**: não ligue nada. Rode `estado.cjs status`; se `ligado` for falso, encerre sem fazer nada.

## 1) Pegar a vez

Escolha um nome para esta execução (`vn-<data>-<hora>`) e rode `estado.cjs pegar <nome>`. Saída 2 (outra execução viva) ou 4 (pausado): encerre em uma linha.
Peça `mcp__ccd_host__request_keep_awake` (`until: "session_idle"`).

## 2) Pasta de trabalho

Trabalhe só em `C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo` (branch `visual-novo`; crie de `origin/main` se não existir). Nunca na pasta principal nem na de outra sessão. `git fetch` e `git merge origin/main` antes de cada tela. Se houver trabalho seu sem commit de uma execução que morreu, continue dele.

## 3) O ciclo de cada tela (ou fatia de tela grande)

Antes de cada passo marcado com ⛔, e pelo menos a cada 30 minutos de trabalho (sem batida por 1h30, outra execução assume a vez), rode `estado.cjs bater <nome>`: saída 4 (pausaram) ou 2 = pare ali, deixe commitado localmente, **não publique**, anote no plano.

1. ⛔ Pegue a primeira tela do quadro que esteja `a fazer`, `em andamento` ou `pulada`. Liste os arquivos dela e rode `estado.cjs ocupadas <arquivos>`. Saída 3 (outra sessão mexendo): marque `pulada` com o motivo e vá à próxima; volte nela depois.
2. **Inventário antes de mexer**: `VISUAL_NOVO/inventarios/<tela>.md` com todo botão, item de menu, campo, coluna, filtro, ordem, aba, janela, atalho, link/endereço, permissão, aviso, impressão, exportação e comportamento de celular. Cada linha com `arquivo:linha`. Commit do inventário sozinho.
3. ⛔ Migre para o formato novo (regras R1 a R14 do plano). Só visual e organização: regra de negócio, consulta, gravação e permissão não mudam.
4. **Conferir**: `npm run conferir` e `npx vite build` (ao mesmo tempo, os dois verdes); os testes que já existem da tela (`ferramentas/`), com gravações bloqueadas (`SEM_BANCO=1` em dia útil das 7h às 19h); fotos em computador, tablet, celular e modo escuro, e olhe-as; auditoria de layout (`ferramentas/auditoria_layout`); marque o inventário item a item com onde cada função ficou. **Item sem destino = não publica.**
5. **Segunda opinião**: um subagente recebe só o diff e o inventário e procura função perdida ou comportamento mudado. Corrija o que achar.
6. Manual do setor atualizado no mesmo commit (texto e fotos), se a tela tiver manual.
7. ⛔ **Publicar** (autorização permanente do plano, seção 2): `git fetch`, `merge origin/main`, conferir de novo se mudou algo, `estado.cjs ocupadas` de novo, `git log origin/main..HEAD` só com commits deste plano (e merges), `git push origin HEAD:main`. Nunca `--no-verify` nem `--force`.
8. Acompanhe o deploy (`gh run watch`) e abra o sistema no ar. Falhou ou quebrou: `git revert` dos commits da tela, publique a volta e marque `voltou atrás` com o porquê.
9. Atualize o quadro do plano (situação, commit, data) e o diário. Próxima tela.

## 4) Dúvida

Não pergunte e não espere (`AskUserQuestion` proibido nesta execução). Escolha o caminho que **não muda nenhum comportamento**, anote em "Decisões tomadas sozinho" no plano e siga. Se não houver caminho assim, marque a tela `pulada` e siga.

## 5) Parar

Pare quando: pausarem; o quadro acabar (desative a tarefa agendada, `estado.cjs pausar`, escreva o fechamento); ou tudo que sobrou estiver `pulada` por ocupação (encerre; a tarefa agendada tenta de novo). Sempre termine com `estado.cjs soltar <nome>`.

## Tarefa agendada (texto exato)

> Continue o plano do visual novo da ACN. Vá para a pasta C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo, leia .claude/skills/visual-novo/SKILL.md e siga. Você é a tarefa agendada: se `node ferramentas/visual_novo/estado.cjs status` disser ligado = falso, ou já houver execução rodando, encerre sem fazer nada. Não faça perguntas.
