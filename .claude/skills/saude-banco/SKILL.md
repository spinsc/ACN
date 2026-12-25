---
name: saude-banco
description: Checar a saúde do banco (Supabase) e medir o custo de uma mudança antes e depois de publicar, e conferir a segurança (RLS, políticas e scripts .sql fora do git). Use depois de qualquer deploy ou migração, quando o sistema estiver lento ou com timeout, quando uma tabela nova for criada, ou quando o usuário digitar /saude-banco.
---

# Saúde do banco — ensaio antes, checagem depois

Criada em 13/11/2026, depois que a migração "Ver como" (12/11) encareceu ~10x a conferência de acesso que as regras chamam por linha e o sistema deu timeout (instância pequena, CPU compartilhada que estoura e é limitada). Projeto Supabase: `qgemelnuqdilnggxmrdw`. **Só lê e mede; não grava nada.** Responda em português, em linguagem de processo. A parte C (segurança) foi acrescentada em 15/12/2026 (`PLANO_BLINDAGEM_AMBIENTE.md`, etapa 3).

As ferramentas do Supabase (`execute_sql`, `query_logs`) são deferidas: carregue-as numa só chamada de `ToolSearch` (`select:mcp__0efd1d0a-c7df-4fc5-86ed-4fd92cf82fc5__execute_sql,mcp__0efd1d0a-c7df-4fc5-86ed-4fd92cf82fc5__query_logs`).

## A) ANTES de aplicar uma migração (obrigatório se ela mexe em função de acesso, política/RLS, gatilho ou índice)

1. Rode `supabase/sql/ensaio_de_custo.sql` pelo `execute_sql`, **uma vez como o banco está** (a base) e **outra com o SQL da migração colado no lugar marcado** `-- >>> MIGRAÇÃO EM ENSAIO <<<`. Tudo é desfeito no fim; o relatório vem na mensagem de erro que começa com "ENSAIO DE CUSTO".
2. Qualquer linha com `<< FALHA` **barra a migração**: ache o porquê (a causa clássica é função chamada por linha dentro de política: troque `f()` por `(select f())`) e ensaie de novo. Compare as duas rodadas: o ensaio com a migração não pode ficar pior que a base.
3. Só então aplique com `apply_migration` e rode o ensaio de novo (deve ficar igual ao ensaiado).

## B) DEPOIS de publicar (ou quando reclamarem de lentidão)

Faça as quatro medidas e dê o veredito em poucas linhas:

1. **CPU do banco** (`execute_sql`): `do $$ declare t0 timestamptz; r text := ''; i int; x bigint; begin for i in 1..5 loop t0 := clock_timestamp(); select count(*) into x from generate_series(1,2000000); r := r || round(extract(epoch from clock_timestamp()-t0)*1000) || 'ms '; end loop; raise exception 'ciclos: %', r; end $$;` — a base saudável dá **~400 ms** cada; **1 a 2 s = CPU começando a ser limitada; 4 s ou mais = estrangulada** (foi o caso em 12/11/2026).
2. **Timeouts** (`query_logs`, janela das últimas 2 horas, `source='postgres_logs'`, `event_message ilike '%statement timeout%'`, contando por 10 minutos). Zero é o normal; as funções têm limite de 3 s (chave pública) e 8 s (quem entrou).
3. **Volume** (`query_logs`, `source='edge_logs'`, contagem por 10 minutos e, por `log_attributes['request.path']`, os caminhos que mais aparecem): com a equipe toda a base é ~100 pedidos por minuto; **mais de 300 por minuto sem motivo** = alguma tela voltou a consultar demais (cheque `setInterval` novo sem `intervaloVisivel`).
4. **Consultas mais caras** (`execute_sql`): `select calls, round(mean_exec_time::numeric,1) mean_ms, round(max_exec_time::numeric) max_ms, left(regexp_replace(query,'\s+',' ','g'),150) q from pg_stat_statements where query not ilike '%pg_stat%' and query not ilike 'SELECT wal%' order by total_exec_time desc limit 8;` — média acima de 100 ms numa consulta que roda muitas vezes é suspeita. `pg_stat_statements_reset()` só com pedido, porque zera o histórico.

Se algo estiver fora do normal: diga qual das quatro, o que mudou por último (`select version, name from supabase_migrations.schema_migrations order by version desc limit 10` e `git log`), e proponha a correção — **não aplique migração sem o OK do usuário**. O último recurso, que é do usuário, é subir a instância no painel do Supabase (Settings → Compute and Disk).

## C) SEGURANÇA — RLS, políticas e scripts SQL fora do git (rode junto da parte B, depois de criar tabela nova e, se ninguém pedir, uma vez por semana)

Duas conferências, **as duas só de leitura**. Responda com o veredito das duas em poucas linhas.

1. **RLS e políticas do `public`.** Rode `supabase/sql/checagem_rls_e_politicas.sql` pelo `execute_sql` (projeto `qgemelnuqdilnggxmrdw`) e leia a coluna `severidade`:
   - **`1-PROBLEMA`** = tabela SEM RLS, ou o gatilho `ensure_rls` sumiu/foi desligado (a cópia dele está em `supabase/sql/00_ensure_rls.sql`). **Abra a resposta com isto, em destaque**, diga qual tabela e proponha a correção (`alter table … enable row level security` + a política do padrão do projeto, ver CLAUDE.md, Banco). **Não aplique sem o OK do usuário.**
   - **`2-REVISAR`** = RLS ligado e nenhuma política: a tabela está invisível para o sistema. Compare com a linha de base abaixo; tabela que não estava lá é tabela nova esquecida (a causa comum: o gatilho liga o RLS, mas não cria a política). Liste os nomes e pergunte o que fazer (política, ou apagar com confirmação; CLAUDE.md, regra 5).
   - **`3-ESPERADO`** (só o servidor toca: `configuracoes_email_smtp`, `emissor_rotina_segredo` (rotina do emissor de notas, 23/12/2026), `nfc_pin_tentativas`, `pessoa_colunas_lista`, `ponto_rotina_segredo`, `sac_os_sequence` (o contador das OS do SAC), `ver_como_sessoes`) e **`4-COPIA`** (cópia de segurança de correção em massa): só conte. Tabela nova que for proposital sem política entra na lista `so_servidor` do próprio arquivo SQL.
   - **Linha de base de 15/12/2026 (depois da limpeza):** 291 tabelas no `public`, 291 com RLS, **0 problemas**; 34 sem política = **nenhuma a revisar**, 6 esperadas e 28 cópias de segurança. Sete tabelas antigas, vazias, foram apagadas em 15/12/2026 (`chicotes_fabricacao`, `expedicao_envios`, `kpis_setores`, `pcp_pedidos_chicotes`, `serralheria_demandas`, `serralheria_trabalhos`: `supabase/sql/tabelas_antigas_vazias_20261215.sql`; e a `kiting_checklist`: `supabase/sql/tabela_kiting_checklist_vazia_20261215.sql`; cada script tem a reversão ao lado). Também em 15/12/2026, com o OK do usuário, foram apagadas 14 cópias de segurança com mais de 30 dias (`supabase/sql/copias_de_seguranca_antigas_20261215.sql`, sem reversão). **Cópia de segurança é dado real parado (valores, nomes, telefones): proteger já está, mas o prazo para apagar é decisão do usuário.**
2. **Scripts `.sql` fora do git** (Bash, da raiz do projeto): `git status --short -- '*.sql'` — `??` = o script nunca foi versionado, `M` = foi alterado e não commitado. Em seguida compare o que o banco aplicou com o que o repositório tem: `select version, name from supabase_migrations.schema_migrations order by version desc limit 15` e `ls -t supabase/sql | head -20`; migração aplicada pelo MCP cujo SQL não está em `supabase/sql/` é **deriva** (o repositório não consegue recriar o banco). Diga quantos e quais; **não commite sozinha**, peça ao usuário (o commit dos scripts é decisão dele).


## Regras que evitam o problema desde o começo

- Política nova: `(select public.esta_logado())`, `(select public.tem_alguma_aba(...))`, nunca a função solta (vale para `eh_admin`, `tem_aba`, `pode_*`).
- Atualização periódica nova: `intervaloVisivel` (`src/IntervaloVisivel.ts`), nunca `setInterval` para dado do banco; prefira o tempo real ao "perguntar de novo".
- Consulta nova que roda em toda tela (selo, contador): conte quantas linhas ela lê e se usa índice; `ilike` com `or` não usa índice.
