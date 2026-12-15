-- 00_ensure_rls.sql — cópia VERSIONADA do gatilho que liga o RLS em toda tabela nova do schema public.
-- Lida AO VIVO no banco de produção (qgemelnuqdilnggxmrdw) em 15/12/2026 (PLANO_BLINDAGEM_AMBIENTE.md, etapa 3). Até hoje o CLAUDE.md citava o "ensure_rls"
-- mas nenhum SQL do repositório o continha: ele só existia no banco, então não dava para auditá-lo nem recriar o ambiente (banco novo, servidor interno).
--
-- COMO SE CHAMA: o GATILHO DE EVENTO chama-se `ensure_rls`; a FUNÇÃO que ele executa chama-se `public.rls_auto_enable()` (dona: postgres, SECURITY DEFINER).
--
-- O QUE FAZ: depois de todo CREATE TABLE, CREATE TABLE AS ou SELECT INTO, liga `enable row level security` na tabela, se ela é do schema `public`.
--
-- O QUE NÃO FAZ (leia antes de confiar nele):
--   1. Só LIGA o RLS: NÃO cria política. Tabela nova fica sem acesso a quem entrou até receber a política (a `etapa17_logado` ou a da aba dona; ver CLAUDE.md, "Banco").
--   2. Não impede `alter table ... disable row level security` depois, nem cobre tabela criada antes do gatilho existir.
--   3. Engole o erro (RAISE LOG): se não conseguir ligar o RLS, o CREATE TABLE continua e só o log do Postgres fala. Por isso a skill saude-banco confere, de tempos em
--      tempos, se há tabela do public sem RLS (supabase/sql/checagem_rls_e_politicas.sql).
--
-- ESTE ARQUIVO NÃO PRECISA SER APLICADO NO BANCO DE HOJE (ele já tem tudo isto). Serve para recriar o ambiente e para conferir se o gatilho de produção continua igual.
-- É idempotente: reaplicar troca o gatilho pelo mesmo gatilho (por uma fração de segundo, uma tabela criada nesse intervalo ficaria sem RLS: não rode em horário de uso).

create or replace function public.rls_auto_enable()
 returns event_trigger
 language plpgsql
 security definer
 set search_path to 'pg_catalog'
as $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

-- quem executa: só o dono e a chave de serviço (a ACL de produção em 15/12/2026 é {postgres=X/postgres, service_role=X/postgres})
alter function public.rls_auto_enable() owner to postgres;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
grant execute on function public.rls_auto_enable() to postgres, service_role;

-- o gatilho de evento (em produção: dono postgres, evento ddl_command_end, ligado)
drop event trigger if exists ensure_rls;
create event trigger ensure_rls
  on ddl_command_end
  when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
  execute function public.rls_auto_enable();
alter event trigger ensure_rls owner to postgres;

-- CONFERÊNCIA (só leitura; deve devolver UMA linha, com ligado = 'O' e as três tags):
--   select evtname, evtevent, evtenabled, evttags, evtfoid::regprocedure
--   from pg_event_trigger where evtname = 'ensure_rls';
