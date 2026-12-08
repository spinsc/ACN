-- Desfaz terceiros_local_no_cliente.sql. Só roda se NENHUM serviço ou tipo estiver com "cliente"
-- (se houver, a trava antiga não entra e nada muda: troque o local desses registros antes).
set local lock_timeout = '5s';

alter table public.terceiros_servicos drop constraint terceiros_servicos_onde_check;
alter table public.terceiros_servicos add constraint terceiros_servicos_onde_check check (onde = any (array['fabrica'::text, 'prestador'::text]));
alter table public.terceiros_tipos drop constraint terceiros_tipos_onde_padrao_check;
alter table public.terceiros_tipos add constraint terceiros_tipos_onde_padrao_check check (onde_padrao = any (array['fabrica'::text, 'prestador'::text]));

do $do$
declare
  f regprocedure; d text;
  antes  text := $a$if v_onde is not null and v_onde not in ('fabrica', 'prestador', 'cliente') then raise exception 'O local do serviço deve ser "na fábrica", "no prestador" ou "no cliente".'; end if;$a$;
  depois text := $a$if v_onde is not null and v_onde not in ('fabrica', 'prestador') then raise exception 'O local do serviço deve ser "na fábrica" ou "no prestador".'; end if;$a$;
begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'public'::regnamespace and proname in ('terceiros_solicitar', 'terceiros_atualizar') loop
    d := pg_get_functiondef(f);
    if position(antes in d) = 0 then raise exception '%: o trecho do local não foi achado', f; end if;
    execute replace(d, antes, depois);
  end loop;
end $do$;
