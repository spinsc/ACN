---
name: visual-novo
description: INICIAR ou CONTINUAR a migração de todo o sistema para o visual novo (modelo Q), que roda sozinha e publica tela por tela até o usuário pausar. Use quando o usuário digitar /visual-novo, pedir para iniciar/continuar o visual novo, ou quando a tarefa agendada "visual-novo-continuar" rodar. Para parar existe /visual-novo-pausar.
---

# Visual novo: iniciar ou continuar

A fonte da verdade é o `PLANO_VISUAL_NOVO.md` (raiz). Leia-o inteiro, e o `CLAUDE.md`, antes de mexer em qualquer coisa. Responda em português.

- **PASTA** = `C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo`. Todo comando roda nela (`cd PASTA && …`). Nunca na pasta principal nem na de outra sessão.
- **ESTADO** = `node C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo/ferramentas/visual_novo/estado.cjs`.
- **Navegador de teste:** `NODE_PATH=C:/Users/comp/.acn-teste/node_modules` em todo teste, foto e auditoria.
- **Só a saída 0 do ESTADO deixa seguir.** 1 = não conseguiu conferir (nome errado, erro do git): leia, corrija e repita, nunca trate como livre. 2 = outra execução é a dona. 3 = tela ocupada. 4 = pausado.

## 0) Ligar

**Se você é a tarefa agendada**, pule para a seção 1.

**Se foi o usuário que digitou o comando:**
1. **Primeira vez** (a PASTA não existe):
   - `git fetch origin && git worktree add --detach PASTA origin/main && git tag vn-conferida origin/main` (etiqueta local, nunca enviada: marca até onde já se conferiu no ar).
   - `cd PASTA && npm ci` (repita quando um merge mudar o `package-lock.json`) e `npm install puppeteer-core --prefix C:/Users/comp/.acn-teste`.
2. `ESTADO ligar`, **sempre**, antes de olhar se já há execução: depois de uma pausa pode sobrar uma terminando.
3. **Tarefa agendada** `visual-novo-continuar`, também sempre: se já existe (`mcp__scheduled-tasks__list_scheduled_tasks`), `enabled: true`. Senão, entre na PASTA (`EnterWorktree` com `path`) e crie-a de hora em hora (`cronExpression: "7 * * * *"`) com o texto do fim deste arquivo, que você mostra ao usuário antes.
4. **Na primeira vez, pare aqui** e não vá à seção 1: quem pega a vez é a tarefa, com o usuário por perto para aceitar os pedidos de permissão. Diga a ele: "Na página da tarefa, em Editar, confira se a pasta é a PASTA e se a permissão é a automática; depois clique em Executar agora e aceite os pedidos até a primeira tela ir ao ar." E: "Para pausar de uma conversa que não tenha o `/visual-novo-pausar`, peça para rodar `ESTADO pausar`, com o caminho completo."
5. **Nas outras vezes:** mostre as perguntas das telas `espera o usuário`. Guarde cada resposta com `ESTADO tela <nº> espera-usuario "RESPONDIDA <data>: <resposta>"`; não escreva no plano agora (a PASTA pode estar na branch de outra tela). Depois, `ESTADO status`: se `rodando` não for nulo, diga que ela continua, ou que a tarefa assume em até 1h30 se tiver morrido, e encerre. Se for nulo, siga para a seção 1.

## 1) Pegar a vez

1. `git -C PASTA rev-parse --show-toplevel` tem de responder a PASTA.
2. `ESTADO pegar`: a linha impressa é o **NOME** desta execução (guarde; também aparece no `status`, campo `rodando`). Saída 2 ou 4: encerre em uma linha. Rode `pegar` uma vez só; depois, só `bater`.
3. Trabalhe num turno só: não encerre a resposta com comando em segundo plano rodando. Não chame `request_keep_awake` (o aplicativo já mantém o computador acordado durante o turno, e o pedido pode travar esperando permissão).
4. **Como a execução anterior acabou:**
   - **Morreu num conflito** (`git rev-parse -q --verify MERGE_HEAD` ou `REVERT_HEAD` responde): `git merge --abort` ou `git revert --abort`, e refaça depois; o trabalho já estava commitado. Nunca `git add -A` com conflito aberto.
   - Arquivo sem commit na PASTA: PRIMEIRO `git add -A && git commit -m "Visual novo: <nº> <tela> (parcial)"` na branch em que ele está. Se a pasta está sem branch, crie a da tela antes.
   - `git fetch origin && git log --oneline vn-conferida..origin/main --grep="^Visual novo"`: se sair algo, essa tela foi publicada e ninguém a conferiu no ar. Faça o passo 8 dela antes de tudo.
   - Tela `feita` no quadro publicado (`git show origin/main:PLANO_VISUAL_NOVO.md`) não se refaz.

## 2) Uma branch por tela

- Tela nova: `git fetch origin && git switch --no-track -c vn-<nº>-<tela> origin/main`. Tela já começada: `git switch vn-<nº>-<tela> && git merge origin/main` (antes do merge, o passo 7a).
- Commite tudo na branch da tela antes de trocar de tela. Assim uma tela parada nunca vai ao ar junto com outra.
- **Todo commit começa com `Visual novo: <nº> <tela>`** e termina com a linha de atribuição de sempre. Só os do `git revert` ficam com o título que o git dá.
- `ESTADO tela <nº> em-andamento "passo N feito em <commit>"` ao fim de cada passo; é o que a próxima execução lê se esta morrer. Sem registro de que os passos 4 e 5 passaram no commit atual, refaça os dois.

## 3) O ciclo de cada tela (ou fatia de tela grande)

Antes de cada passo com ⛔, e pelo menos a cada 30 minutos (sem batida por 1h30 outra execução assume a vez), rode `ESTADO bater NOME`. **Saída 4** (pausaram): commite na branch da tela, anote com `ESTADO tela`, **não publique** e vá à seção 5. **Saída 2** (a vez passou a outra execução): a PASTA já é dela; não commite, não troque de branch, não edite, não rode `ESTADO tela`: encerre na hora.

**1. ⛔ Escolher.** Nesta ordem: (a) `em-andamento` ou `pronta-esperando` no `ESTADO status`, e a `espera-usuario` cujo motivo começa com `RESPONDIDA` (já na branch dela, escreva a resposta na seção 1 do plano, com a data, volte a linha para `a fazer` e siga); (b) a primeira `em andamento` ou `a fazer` do quadro; (c) as `ocupada` do status; (d) as `voltou atrás` com menos de 2 tentativas (comece com `git revert --no-edit` de cada commit da volta, do mais novo ao mais velho, e corrija a causa anotada; o conflito no plano é esperado: no quadro fica a linha `voltou atrás`, no diário ficam as dos dois lados, depois `git add` e `git revert --continue`, ou `git revert --skip` se o git disser que ficou vazio). `espera o usuário` sem resposta não se pega.
   - Tela ocupada se tenta no máximo uma vez por execução, menos a **etapa 1**, conferida de novo antes de cada tela nova enquanto não for `feita`. Tela em fatias segue até ficar `feita` antes de passar à próxima.
   - **Etapa 0:** não use a lista de arquivos; confira e reserve só `src/main.tsx`. Ocupado: `soltar` e encerre, sem ir a outra tela. **Etapa 31:** passe os nomes escritos na linha.
   - `node ferramentas/visual_novo/arquivos_da_tela.cjs <principais do quadro>` dá três listas: **só desta tela**, **também usados fora** e **dentro das compartilhadas**. Arquivo que ainda vai ser criado fica fora dela, do `ocupadas` e do `reservar`.
   - `ESTADO ocupadas <os só desta tela + os compartilhados que você vai editar>` (não a lista inteira de compartilhados: `design.css` está sempre em uso). Saída 3: `ESTADO tela <nº> ocupada "<motivo>"` e vá à próxima.
   - Livre: `ESTADO reservar visual-novo <os mesmos arquivos>`.

**2. Inventário, antes de mexer.** `VISUAL_NOVO/inventarios/<nº>-<tela>.md`, com o commit de `origin/main` em que foi feito e as três listas de arquivos no topo. Colunas: **função | arquivo:linha | condição em que aparece ou fica ligada (copie a expressão do código, inclusive a permissão) | destino novo arquivo:linha**. Entram: botão, item de menu, campo, coluna, filtro, ordem, aba, janela (e o que o clicar fora faz nela), ação em lote, atalho de teclado, arrastar, link e endereço, o que chega de fora (`acn:…`, `__acnDeepLink`), aviso, faixa e selo de exceção, estados vazio, erro e "não consegui ler", impressão, exportação, atualização periódica e o comportamento de celular. Arquivo que aparece em mais de uma tela: uma seção por tela. Commit do inventário sozinho. Inventário que já existe se completa, não se refaz.
   Rode agora os testes que já existem da tela e anote quantas conferências passam.

**3. ⛔ Migrar** (regras R1 a R16 e seção 4 do plano). Tela grande: fatias, cada uma publicada inteira.

**4. Conferir.** Tudo verde:
   - `npm run conferir` e `npx vite build`, ao mesmo tempo, em segundo plano (podem passar de 10 minutos), mais `npx oxlint --quiet src`, `node ferramentas/teste_enderecos/teste_rotas.mjs` e `node ferramentas/comum/rede_de_teste.teste.cjs` (estes três só o GitHub roda).
   - Servidor próprio: `npm run dev -- --port 5230 --strictPort` em segundo plano, e testes, fotos e auditoria com `BASE=http://localhost:5230/ACN/` (as portas de partida das ferramentas costumam ser de outra pasta). Confirme na página uma classe que só existe na tela nova. No fim, encerre só esse servidor.
   - Os testes da tela, com gravações bloqueadas. **Só o seletor pode mudar: nenhuma conferência sai nem afrouxa, e o total não cai.** Conferência que não acha o elemento é função possivelmente perdida: ache o destino dela no inventário primeiro. Mantenha os `data-teste`. Teste que lê o banco só de segunda a sexta depois das 19h ou no fim de semana, um por vez.
   - Fotos em computador, tablet, celular e modo escuro, mais o PDF da página (`page.pdf()`) se a tela imprime. **Sempre com dados inventados (`SEM_BANCO=1` a qualquer hora) e fora do repositório** (pasta temporária). Como Admin e como operador do setor sem "Ver valores", e uma para cada condição do inventário. Olhe as fotos.
   - `ferramentas/auditoria_layout`, com 0 achados "alta".
   - Inventário inteiro com destino e a mesma condição da original. **Função sem destino, ou com condição diferente = não publica.**
   - **Não passou em 2 execuções seguidas pelo mesmo motivo** (também o das travas): commite, `ESTADO tela <nº> espera-usuario "<o que não passa>"`, marque no quadro como na seção 4 e vá à próxima. Vermelho que já existe em `origin/main` sem a sua tela não conta: `ESTADO tela <nº> pronta-esperando "main vermelha"`, `soltar` e encerre.

**5. Segunda opinião.** Um subagente recebe a lista de arquivos da tela e, ANTES de abrir o nosso inventário, monta a lista de funções dele lendo a versão no ar (`git show origin/main:<arquivo>`, também dos componentes que deixaram de ser usados). Depois compara as duas listas e o código novo, procurando função perdida ou comportamento mudado. Cada diferença se resolve antes de publicar.

**6. Fechar o commit.** No mesmo commit da tela: quadro com `feita (<data>)` (ou `em andamento (feito: …)`), diário (com "conferências: antes N, depois N"), decisões da seção 7, inventário completo e o manual do setor, texto e fotos, se a tela tiver manual. Nada de cliente, valor ou pessoa real em arquivo nenhum: o repositório é público.

**7. ⛔ Publicar** (autorização permanente, seção 2 do plano):
   a. `git fetch origin`. Antes de QUALQUER merge feito depois do inventário: `git diff HEAD...origin/main -- <arquivos da tela>`. O que os outros publicaram ali entra no inventário e no formato novo, e os passos 4 e 5 se repetem. Conflito em arquivo da tela junta os dois lados, nunca `--ours` nem `--theirs`.
   b. `git merge origin/main`; se trouxe código, repita `conferir` e `build`.
   c. `ESTADO ocupadas` de novo. Saída 3: **não publique**; commite, `ESTADO tela <nº> pronta-esperando "<quem>"`, `ESTADO liberar visual-novo` e vá à próxima.
   d. `node ferramentas/visual_novo/travas.cjs`. Saída 1: não publica. Saída 6: cada diferença de consulta, gravação ou permissão tem de estar explicada no inventário; então rode com `--explicadas` (na volta atrás, a explicação é a própria volta).
   e. Num comando só, em segundo plano (a trava do push roda tudo de novo e pode passar de 10 minutos; não mexa na PASTA enquanto isso): `cd PASTA && ESTADO bater NOME && git push origin HEAD:main`. Nunca `--no-verify` nem `--force`.
   f. Chegou? `git fetch origin && git merge-base --is-ancestor HEAD origin/main`: só a saída 0 é publicado. Recusado porque a main andou: volte ao "a". Negado pelo aplicativo: não contorne; `ESTADO tela <nº> pronta-esperando "push negado"` e seção 5.

**8. Conferir no ar.**
   - `gh run list --workflow deploy.yml --branch main --limit 10 --json databaseId,headSha,status,conclusion` e `gh run watch <databaseId> --exit-status`. **`cancelled` não é falha**: outra sessão publicou por cima; siga o deploy mais novo que contenha o seu commit (`git fetch origin && git merge-base --is-ancestor <meu> <headSha>`; 0 = contém, 1 = não contém, qualquer outra saída = commit ainda não baixado, repita o fetch). Falha de rede ou tempo: `gh run rerun <id> --failed`, até 2 vezes. Erro que veio do commit de outra sessão: não reverta a sua tela, anote no diário.
   - A `Verificação` do mesmo commit (`gh run list --workflow verificacao.yml --branch main --limit 5`): vermelha por sua causa se corrige antes de outra tela; não é motivo para reverter.
   - Abra a tela publicada (`BASE` = endereço do site, gravações bloqueadas).
   - **Só reverta se o erro vier desta tela ou se ela estiver quebrada no ar:** `git revert --no-edit` dos commits dela, do mais novo ao mais velho, com `voltou atrás (motivo, nº de tentativas)` no quadro, e publique a volta pelo passo 7, **sem o 7c**: tela quebrada volta mesmo com outra sessão nela (o trabalho dela não se perde; no conflito fica o que ela já publicou, e o diário diz quem era). Pausaram depois do push? Termine só esta conferência, anote com `ESTADO tela` e deixe a volta para o usuário.
   - Conferida, ou com a volta no ar: `git tag -f vn-conferida <commit publicado>`.

**9.** `ESTADO tela <nº> limpa`, `ESTADO liberar visual-novo` e próxima tela.

## 4) Dúvida

Não pergunte e não espere: nada de `AskUserQuestion` nesta execução. Escolha o caminho que **não muda nenhum comportamento**, anote na seção 7 do plano e siga. Se não houver caminho assim, `ESTADO tela <nº> espera-usuario "<pergunta>"`, marque `espera o usuário (pergunta)` no quadro (na branch da tela seguinte, para chegar à main) e siga.

## 5) Parar

Não rode `/encerrar-sessao` nem edite o `ESTADO_ATUAL_PROJETO.md`: aqui a passagem de turno é o diário do plano e o `ESTADO status`.

- Pausaram: `ESTADO soltar NOME` e encerre em poucas linhas.
- Só sobraram telas ocupadas ou prontas esperando: `soltar` e encerre; a tarefa agendada tenta de novo.
- Só sobraram `feita`, `espera o usuário` sem resposta e `voltou atrás` com 2 tentativas: escreva no topo do plano o que espera o usuário e publique isso pelo passo 7; depois desative a tarefa agendada, `ESTADO pausar`, `soltar` e avise-o (`PushNotification`, se existir).

## Tarefa agendada (texto exato)

> Continue o plano do visual novo da ACN. Primeiro comando, antes de ler qualquer arquivo: `node C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo/ferramentas/visual_novo/estado.cjs status`. Se `ligado` for falso, ou `rodando` não for nulo, ou o comando falhar, encerre em uma linha. Senão, vá para a pasta C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo, leia .claude/skills/visual-novo/SKILL.md e siga; você é a tarefa agendada. Autorização registrada: em 24/12/2026 o Matheus escolheu "Publicar sozinho" (PLANO_VISUAL_NOVO.md, seção 2), que permite commitar e publicar na main, com `git push origin HEAD:main`, só os commits deste plano e só enquanto o estado estiver ligado; nunca `--force`, `--no-verify` nem commit de outra frente. Se o aplicativo negar o push, não contorne: anote, solte a trava e encerre dizendo isso. Não faça perguntas.
