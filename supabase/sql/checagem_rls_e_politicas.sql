-- Checagem de RLS e de políticas do schema public (SÓ LEITURA, nada é gravado). Usada pela skill saude-banco (item C).
-- Criada em 15/12/2026 (PLANO_BLINDAGEM_AMBIENTE.md, etapa 3). Roda pelo execute_sql do Supabase; é um catálogo (pg_class, pg_policy), não lê linha de dado.
--
-- Cada linha devolvida é um achado, com uma SEVERIDADE:
--   1-PROBLEMA   tabela do public SEM RLS ligado: qualquer chave com direito na tabela lê tudo. Corrigir já (alter table ... enable row level security + política).
--   1-PROBLEMA   o gatilho `ensure_rls` sumiu, ficou desligado ou perdeu uma tag (ver supabase/sql/00_ensure_rls.sql).
--   2-REVISAR    RLS ligado e NENHUMA política: ninguém (exceto o dono e a chave de serviço) lê ou grava. Pode ser proposital ou esquecimento: a tabela nova que nasceu assim
--                está invisível para o sistema. Decidir caso a caso (política ou apagar).
--   3-ESPERADO   RLS ligado, sem política, de propósito: tabela que só o servidor (função de banco, função de servidor, rotina) toca.
--   4-COPIA      RLS ligado, sem política, com cara de cópia de segurança de uma correção em massa (nome com _antes, _backup, _apagadas, data AAAAMMDD...): protegida, mas é dado
--                real parado; vale uma decisão de quando apagar (CLAUDE.md, regra 5: nunca apagar dado sem confirmar).
-- Resultado vazio = tudo certo. As listas abaixo (servidor, cópia) são o que se conhecia em 15/12/2026; tabela nova nessa situação aparece como 2-REVISAR até alguém classificar.
with tabelas as (
  select c.oid, c.relname as tabela, c.relrowsecurity as rls,
         (select count(*) from pg_policy p where p.polrelid = c.oid) as politicas
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
),
so_servidor(tabela) as (
  values ('configuracoes_email_smtp'), ('emissor_rotina_segredo'), ('nfc_pin_tentativas'), ('pessoa_colunas_lista'), ('ponto_rotina_segredo'), ('sac_os_sequence'), ('ver_como_sessoes')
)
select '1-PROBLEMA' as severidade, t.tabela, 'RLS DESLIGADO (políticas: ' || t.politicas || ')' as situacao
from tabelas t where not t.rls
union all
select case
         when t.tabela in (select tabela from so_servidor) then '3-ESPERADO'
         when t.tabela ~ '(_antes(_|$)|_backup_|_apagad[oa]s?_|_20[0-9]{6}(_|$)|^unificacao_nomes_|_pares$)' then '4-COPIA'
         else '2-REVISAR'
       end,
       t.tabela,
       'RLS ligado e nenhuma política'
from tabelas t where t.rls and t.politicas = 0
union all
select '1-PROBLEMA', 'ensure_rls (gatilho de evento)',
       case when not exists (select 1 from pg_event_trigger where evtname = 'ensure_rls') then 'NÃO EXISTE'
            else 'existe, mas está desligado ou sem as três tags (CREATE TABLE, CREATE TABLE AS, SELECT INTO)' end
where not exists (
  select 1 from pg_event_trigger e
  where e.evtname = 'ensure_rls' and e.evtenabled = 'O' and e.evtevent = 'ddl_command_end'
    and e.evttags @> array['CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO']::text[]
)
order by 1, 2;
