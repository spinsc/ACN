---
name: encerrar-sessao
description: Encerrar uma sessão de trabalho deixando a passagem de turno em dia: reescrever o ESTADO_ATUAL_PROJETO.md nas 4 seções (concluído com hash, pendências, próximo passo exato, alertas de banco e deploy) e anotar no ARMADILHAS_E_SOLUCOES.md o bug não trivial corrigido na sessão. Use ao fim de toda sessão que mexeu no repositório ou no banco, antes de dizer que terminou, ou quando o usuário digitar /encerrar-sessao. Não confundir com /fechar-repositorio (que torna o repositório privado).
---

# Encerrar a sessão — passagem de turno obrigatória

Criada em 15/12/2026 (`PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md`). A próxima sessão, em qualquer conta ou máquina, **começa sem memória**: o que ela lê para saber onde o trabalho parou é o `ESTADO_ATUAL_PROJETO.md`, e o que a impede de repetir um erro antigo é o `ARMADILHAS_E_SOLUCOES.md`. **Esta skill não é a `/fechar-repositorio`** (essa torna o repositório privado). Responda em português, em linguagem de processo. **Nada aqui autoriza commit nem push:** commit só quando o usuário pedir, push só com o OK explícito dele, a cada vez (regra 2 do `CLAUDE.md`).

## Passo 1 (obrigatório) — reescrever o `ESTADO_ATUAL_PROJETO.md`

Reescreva o arquivo todo, **não acumule** histórico nele (o passado está no git e nos planos).

1. **Levante os fatos antes de escrever, nunca de memória:** `git status --short`; `git log -20 --format='%h %ad %s' --date=format:'%d/%m %H:%M'`; `git fetch origin` e `git rev-list --count HEAD..origin/main` (o `origin` andou?); `gh run list --branch main --limit 3` (último deploy e verificação).
2. **Mantenha EXATAMENTE estas 4 seções, com estes títulos e nesta ordem:**
   - `## 1. Concluído (com hash do commit)` — só o que está **commitado**, cada item com o hash curto (8 caracteres) e o assunto em linguagem de processo; só a frente recente (o antigo já está no git). Trabalho sem commit **não entra aqui**.
   - `## 2. Em aberto / Pendências` — tudo que ficou pela metade ou depende de alguém, dizendo **quem** (o Matheus, o setor, outra sessão) e **onde** (o plano ou o arquivo). O que está no disco **sem commit** entra aqui, escrito "SEM COMMIT", com a lista dos arquivos.
   - `## 3. Próximo passo exato (arquivo ou comando)` — a lista numerada do que fazer, na ordem, cada passo um arquivo a abrir ou um comando a rodar. Nada de "continuar o trabalho". Se envolver publicar, lembre a regra 2.
   - `## 4. Alertas de banco / deploy` — o que pode morder quem chega: migração aplicada sem `npm run tipos-banco`, conector do Supabase instável, prazo com data, deploy em andamento ou falho, mudança que exige `package-lock.json` no mesmo commit. Se não há nada, escreva "Nenhum" (e não deixe em branco).
3. **Atualize a data** na frase do topo ("Atualizado em dd/mm/aaaa").
4. **Confira cada hash** antes de citar: `git cat-file -t <hash>` tem de responder `commit`. O commit que leva o próprio `ESTADO` não cita o próprio hash: chame-o de "este commit".
5. **Repositório público: nada sensível.** Sem token, senha, PIN, chave, nem valor, preço ou cliente de verdade.
6. Se o `ESTADO` e o `CLAUDE.md` se contradisserem, **vale o `CLAUDE.md`**: corrija o `ESTADO`.

## Passo 2 (obrigatório quando houve) — o diário de armadilhas

Se na sessão foi corrigido um **bug não trivial**, acrescente uma entrada **no topo** do `ARMADILHAS_E_SOLUCOES.md`, no formato fixo: `### [dd/mm/aaaa] Título curto`, depois **Sintoma**, **Causa Raiz** e **Regra de Prevenção**.

- **Não trivial** = o erro custaria tempo de novo a outra pessoa (a causa não era óbvia, ou o defeito apareceu longe de onde nasceu). Erro de digitação, ajuste de texto ou de cor **não** entram.
- Só fato conferido: o que não foi testado na tela diz que não foi.
- Se não houve bug assim, **diga na resposta "sem armadilha nova"**; não invente entrada.

## Passo 3 — fechar com o usuário

Mostre um resumo curto do que mudou nos dois arquivos e pergunte se quer o commit. Os arquivos da passagem de turno vão no último commit da sessão. **Nunca** inclua `PLANO_LICITACOES_CONTRATOS.md` (fica sem versionar, de propósito).

## Erros comuns

- Copiar para o `ESTADO` o que já está no `CLAUDE.md` (o `ESTADO` é só o que mudou e o que falta).
- Listar commits de dias atrás em "Concluído", ou pôr nele o que ainda não foi commitado.
- "Próximo passo" vago, sem arquivo ou comando.
- Esquecer a pendência que depende do usuário (teste na tela, decisão, OK).
