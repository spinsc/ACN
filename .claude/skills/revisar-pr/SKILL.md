---
name: revisar-pr
description: Revisão cruzada (quem faz não é quem confere). Audita, com olhar de revisor externo, tudo o que ainda não foi publicado (git diff origin/main...HEAD mais o índice e a árvore) contra o checklist de 6 pontos do projeto: RLS e isolamento por empresa e usuário, parâmetros de .rpc(), operação atômica de dinheiro e estoque, loop em useEffect, erro tratado e mostrado, tipagem e rascunhos. Use antes de dar por concluído um módulo grande (mexeu em banco, dinheiro, estoque, permissão ou mais de uns 5 arquivos), antes de pedir o OK do push, ou quando o usuário digitar /revisar-pr. Só lê e relata; não corrige nem commita.
---

# Revisar antes de concluir — o revisor externo (Maker-Checker)

Criada em 15/12/2026 (`PLANO_ARQUITETURA_MEMORIA_E_GUARDRAILS.md`). Quem escreveu o código tende a confirmar o que escreveu. Aqui você **recomeça como um revisor que não viu o código nascer**: não confia no resumo, no comentário nem na mensagem de commit; lê o diff. Procure o que **quebra**, não o que confirma. Responda em português, em linguagem de processo, citando `arquivo:linha`. **Esta skill só LÊ e relata:** quem corrige é o passo seguinte, com o usuário; nada de commit nem push (regra 2 do `CLAUDE.md`).

## 0) O escopo (o que revisar)

Aqui se trabalha direto na `main`, então `git diff main...HEAD` é **sempre vazio**. Use:

1. `git fetch origin` e `git diff origin/main...HEAD --stat` — commits locais ainda não publicados.
2. `git diff HEAD --stat` — o que está no índice e na árvore, sem commit.
3. `git status --short` — os arquivos **novos** que o `git diff` não mostra: leia cada um com `Read`.

Se a sessão é numa branch de PR, `git diff origin/main...HEAD` já basta. **Fica de fora:** `package-lock.json`, `src/banco/tipos.*.ts` (gerados: só confira que `npm run tipos-banco` foi rodado depois de qualquer mudança de esquema), `public/manuais/**` (gerado). Antes de ler o diff, olhe `MAPA_SISTEMA.md` (a que domínio pertence) e `ARMADILHAS_E_SOLUCOES.md` (se o diff repete um erro já conhecido).

## 1) O checklist de 6 pontos

Para cada ponto: **OK**, **ATENÇÃO**, **FALHA** ou **não se aplica** (diga por quê, em meia linha).

1. **RLS e isolamento (empresa e usuário).** Tabela nova tem política (`etapa17_logado`, `etapa17_abas` ou `etapa17_valores`) com `(select public.esta_logado())` (nunca `public.f()` solto, que reencarece cada linha), e **nunca** direito ou política para `anon`. Visão nova com `revoke` de escrita; função nova executável por quem entrou e não pela chave pública; "quem chama" por `public.uid_efetivo()`, não `auth.uid()`. Documento fiscal, financeiro ou de custo leva `empresa text not null references public.fiscal_emitentes(codigo)`, filtro Todas/ACN/DETECH e empresa lida de `Empresas.ts` (regra "Uma operação, dois CNPJ"). Dinheiro vai para a tabela `*_valores`; arquivo sensível pelo bucket privado (`enviarArquivoPrivado`, `LinkDeArquivo`). *Procure:* `create table`, `create policy`, `grant`, `anon`, `getPublicUrl`, `auth.uid()`, `empresa`.
2. **`.rpc()` com todos os parâmetros.** Para cada chamada nova ou alterada, abra a assinatura em `src/banco/tipos.<fatia>.ts` e confira que **toda chave** que a função declara vai, com `null` explícito nos que aceitam (o PostgREST acha a função pelos nomes enviados; ver a armadilha de 15/12/2026). `as string` sem comentário de por quê é suspeito.
3. **Dinheiro e estoque atômicos.** Dois ou mais `.insert`/`.update`/`.delete` seguidos no front mexendo em dinheiro, estoque, etapa de OP ou título é defeito: o padrão do projeto é **uma função do banco, tudo ou nada** (`estoque_baixar_kit`, `financeiro_titulo_gravar`…; o saldo só por `movimentarEstoque`). Gravação de etapa confere a etapa de antes (`.eq('status', antes).select('id')`) e **a linha devolvida**: "ok, 0 linhas" é falha.
4. **Loop e renderização.** `useEffect` sem lista de dependências, ou com objeto, lista ou função criados no corpo do componente na lista; `setState` dentro de efeito sem condição de parada; `setInterval` solto (o projeto exige `intervaloVisivel`) ou consulta periódica a menos de 1 minuto; ouvinte sem limpeza; efeito com `[]` lendo estado velho.
5. **Erro tratado e mostrado.** Todo `await` do Supabase checa `error`. **Leitura recusada nunca vale como "vazio" nem "nenhum"** (a regra do projeto é devolver `erro` e a tela avisar). `catch {}` vazio, `.catch(() => {})` e `try` que engole a falha são falha. Mensagem em português (`explicarErroDoBanco`), alerta em vermelho, texto de falha com "falha" ou "não foi possível" para ficar parado na tela.
6. **Tipagem e rascunhos.** `any` explícito sem `// any-ok`, `Livre` novo sem `// livre-ok` (e, na parte mexida, o `Livre` tem de sair), `@ts-nocheck`, `as` forçando tipo; `npm run conferir` verde. **Rascunhos fora do escopo:** `src/__*.tsx`, `console.log`, `debugger`, `.only` em teste, arquivo de scratch, `.env` ou chave, e o `PLANO_LICITACOES_CONTRATOS.md` (nunca vai para commit).

**De relance, porque custam caro aqui:** autoria "Claude" em texto de tela, histórico ou coluna de autor (regra 7: o registro leva o nome de quem pediu); data por `toISOString` (use `hojeISO`/`diaISO`); dado real alterado sem pedido (regra 4); tela com manual (`MANUAIS/`) mudada sem atualizar o manual.

## 2) O relatório

1. Uma tabela de 6 linhas: **Ponto | Veredito | O que olhei e achei | `arquivo:linha`**.
2. Depois, os achados por gravidade: **bloqueia o commit** (FALHA), **importante** (ATENÇÃO) e **detalhe**. Sem achado inventado: ponto limpo diz OK e o que foi olhado.
3. **O que NÃO foi possível conferir** (não testado no navegador, política conferida só pelo SQL e não ao vivo, etc.).
4. Uma frase final: com FALHA, **não siga para o push**; a correção é o próximo passo, com o usuário.

Para um olhar ainda mais independente, o usuário pode pedir esta mesma revisão a um subagente que receba **só o diff e este checklist**, sem o seu resumo do que foi feito.
