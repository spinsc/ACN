---
name: visual-novo-pausar
description: PAUSAR a migração do visual novo que roda sozinha. Use quando o usuário digitar /visual-novo-pausar ou pedir para pausar/parar o visual novo.
---

# Visual novo: pausar

1. `node ferramentas/visual_novo/estado.cjs pausar` (da raiz do projeto).
2. Desative a tarefa agendada `visual-novo-continuar` (`mcp__scheduled-tasks__update_scheduled_task`, `enabled: false`), se existir.
3. `node ferramentas/visual_novo/estado.cjs status`: se houver execução rodando, avise que ela para no próximo ponto de parada (antes de publicar ou de começar outra tela) e não publica mais nada. Se puder enxergá-la (`list_sessions`), mande a ela a ordem de parar; não a derrube no meio de um envio.
4. Diga em poucas linhas: o que já está no ar, o que ficou no meio e que `/visual-novo` continua de onde parou.

Não publique, não commite e não continue o trabalho.
