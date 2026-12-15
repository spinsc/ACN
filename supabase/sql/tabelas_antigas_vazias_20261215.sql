-- Remove 6 tabelas antigas, VAZIAS e sem uso: chicotes_fabricacao, expedicao_envios, kpis_setores, pcp_pedidos_chicotes, serralheria_demandas, serralheria_trabalhos.
-- Pedido do usuário em 15/12/2026 (PLANO_BLINDAGEM_AMBIENTE.md, seção 7: "as que tiverem 0 registros: gere o backup/revert conforme a Regra 5 e remova-as").
-- Reversão: tabelas_antigas_vazias_20261215_reverter.sql (recria a estrutura, os gatilhos, os índices, o RLS e as concessões; as tabelas estavam vazias, então nada de dado se perde).
--
-- POR QUE NÃO É SÓ UM DROP: duas funções do banco citam essas tabelas e quebrariam no dia em que elas sumissem.
--   1. renomear_opl percorre uma lista fixa de "tabela.coluna" e roda um `execute format('update public.%I ...')` em cada uma: tabela que não existe derrubaria o
--      renomear de TODA OP. Saem da lista as cinco tabelas que têm coluna de OP (kpis_setores não tem). A `kiting_checklist` continua na lista até o script próprio dela.
--   2. op_excluir_conferir faz `select count(*) ... from public.pcp_pedidos_chicotes` (aviso de "pedidos de chicotes em aberto"): sem a tabela a conferência de exclusão
--      de QUALQUER OP daria erro. O aviso sai (a tabela estava vazia e nenhuma tela a alimentava).
--   3. O registro pessoa_colunas (que faz o renome de usuário acompanhar todas as colunas de pessoa) tem linhas dessas tabelas; sem apagá-las o renome de usuário erraria.
--   4. As funções de gatilho pessoa_trg_<tabela> (uma por tabela) ficariam sem dono.
-- A função aborta se alguma das tabelas tiver linha (nunca remove dado). Nada foi encontrado dependendo delas em visão, chave estrangeira, publicação de tempo real,
-- rotina agendada nem política (RLS ligado e nenhuma política, desde sempre).
-- Tudo numa transação só; o lock_timeout de 3 s faz a migração desistir (sem efeito) se alguma tabela estiver ocupada.
do $mig$
declare
  tabelas constant text[] := array['chicotes_fabricacao', 'expedicao_envios', 'kpis_setores', 'pcp_pedidos_chicotes', 'serralheria_demandas', 'serralheria_trabalhos'];
  t text; d text; n bigint; apagadas int;
begin
  set local lock_timeout = '3s';

  -- trava de segurança: só tabela vazia
  foreach t in array tabelas loop
    execute format('select count(*) from public.%I', t) into n;
    if n > 0 then raise exception 'Abortado: public.% tem % linha(s). Só se removem tabelas vazias.', t, n; end if;
  end loop;

  -- 1) renomear_opl sem as tabelas que vão sumir (cada trecho tem de aparecer exatamente uma vez)
  d := pg_get_functiondef('public.renomear_opl(uuid,text,text,boolean)'::regprocedure);
  foreach t in array array[
    $q$'chicotes_fabricacao.opl', $q$,
    $q$'expedicao_envios.opl', $q$,
    $q$ 'pcp_pedidos_chicotes.opl',$q$,
    $q$'serralheria_demandas.opl', 'serralheria_trabalhos.opl', $q$
  ] loop
    if (length(d) - length(replace(d, t, ''))) <> length(t) then raise exception 'renomear_opl: o trecho % não aparece exatamente uma vez', t; end if;
    d := replace(d, t, '');
  end loop;
  execute d;

  -- 2) op_excluir_conferir sem o aviso dos pedidos de chicotes (as duas linhas)
  d := pg_get_functiondef('public.op_excluir_conferir(uuid)'::regprocedure);
  t := E'  select count(*) into n from public.pcp_pedidos_chicotes where opl = o.opl and data_conclusao is null;\n'
    || E'  if n > 0 then avis := avis || format(''%s pedido(s) de chicotes em aberto continuam na fila'', n); end if;\n';
  if (length(d) - length(replace(d, t, ''))) <> length(t) then raise exception 'op_excluir_conferir: o trecho dos chicotes não aparece exatamente uma vez'; end if;
  execute replace(d, t, '');

  -- 3) o registro de colunas de pessoa
  delete from public.pessoa_colunas where tabela = any(tabelas);
  get diagnostics apagadas = row_count;
  raise notice 'pessoa_colunas: % linha(s) de registro apagada(s)', apagadas;

  -- 4) as tabelas (sem CASCADE: se algo ainda depender delas, a migração inteira falha) e as funções de gatilho delas
  foreach t in array tabelas loop
    execute format('drop table public.%I', t);
    execute format('drop function if exists public.%I()', 'pessoa_trg_' || t);
  end loop;
end
$mig$;
