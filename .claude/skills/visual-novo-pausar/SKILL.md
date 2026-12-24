---
name: visual-novo-pausar
description: PAUSAR a migração do visual novo que roda sozinha. Use quando o usuário digitar /visual-novo-pausar ou pedir para pausar/parar o visual novo.
---

# Visual novo: pausar

ESTADO = `node C:/Users/comp/Documents/Projetos/ACN/.claude/worktrees/visual-novo/ferramentas/visual_novo/estado.cjs` (vale de qualquer pasta).

1. **`ESTADO pausar`** e, em seguida, `ESTADO status`. Só diga que pausou depois de ver `"ligado": false`. Se o arquivo não existir, o plano nunca foi iniciado **neste computador**: a pausa só vale para a máquina em que ele roda. Diga que nada foi pausado e que o comando tem de ser dado no outro computador.
2. Desative a tarefa agendada `visual-novo-continuar` (`mcp__scheduled-tasks__update_scheduled_task`, `enabled: false`), se existir.
3. Se `status` mostrar `rodando`, avise: a execução para no próximo ponto de parada e não começa outra publicação; se um envio já tinha começado, ele termina. Não a derrube no meio de um envio.
4. **Confira a última publicação do plano:** `git fetch origin` e `git log --oneline vn-conferida..origin/main --grep="^Visual novo"`. Se sair algo, veja o deploy (`gh run list --workflow deploy.yml --branch main --limit 10 --json headSha,status,conclusion`; `cancelled` não é falha, vale o mais novo que contenha o commit; se o git não conhecer o commit, repita o fetch) e abra a tela no ar, com gravações bloqueadas. Quebrou: diga isso **em primeiro lugar** e pergunte se ele quer a volta atrás agora.
5. Conte em poucas linhas: o que já está no ar, o que ficou no meio (`status`, campo `telas`) e que `/visual-novo` continua de onde parou.

Fora a volta atrás de uma tela quebrada, com o OK dele, não publique, não commite e não continue o trabalho.
