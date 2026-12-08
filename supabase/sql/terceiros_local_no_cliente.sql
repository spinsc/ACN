-- Pedido do Matheus Spinelli em 08/12/2026: em Serviços de terceiros, "Onde é feito" ganha a opção "No cliente".
-- Muda: as duas travas de coluna (terceiros_servicos.onde e terceiros_tipos.onde_padrao) e a conferência das duas funções
-- que gravam o local (terceiros_solicitar e terceiros_atualizar). Nenhum registro é regravado.
-- A troca no texto da função confere que achou o trecho UMA vez e que ele mudou; senão, nada é aplicado.
set local lock_timeout = '5s';

alter table public.terceiros_servicos drop constraint terceiros_servicos_onde_check;
alter table public.terceiros_servicos add constraint terceiros_servicos_onde_check check (onde = any (array['fabrica'::text, 'prestador'::text, 'cliente'::text]));
alter table public.terceiros_tipos drop constraint terceiros_tipos_onde_padrao_check;
alter table public.terceiros_tipos add constraint terceiros_tipos_onde_padrao_check check (onde_padrao = any (array['fabrica'::text, 'prestador'::text, 'cliente'::text]));

do $do$
declare
  f regprocedure; d text; n int := 0;
  antes  text := $a$if v_onde is not null and v_onde not in ('fabrica', 'prestador') then raise exception 'O local do serviço deve ser "na fábrica" ou "no prestador".'; end if;$a$;
  depois text := $a$if v_onde is not null and v_onde not in ('fabrica', 'prestador', 'cliente') then raise exception 'O local do serviço deve ser "na fábrica", "no prestador" ou "no cliente".'; end if;$a$;
begin
  for f in select oid::regprocedure from pg_proc where pronamespace = 'public'::regnamespace and proname in ('terceiros_solicitar', 'terceiros_atualizar') loop
    d := pg_get_functiondef(f);
    if (length(d) - length(replace(d, antes, ''))) / length(antes) <> 1 then raise exception '%: o trecho do local não foi achado uma única vez', f; end if;
    execute replace(d, antes, depois);
    if position(depois in pg_get_functiondef(f)) = 0 then raise exception '%: a troca não entrou', f; end if;
    n := n + 1;
  end loop;
  if n <> 2 then raise exception 'esperava mudar 2 funções, mudei %', n; end if;
end $do$;
