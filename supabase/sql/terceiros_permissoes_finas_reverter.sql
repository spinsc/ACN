-- Desfaz terceiros_permissoes_finas.sql (02/12/2026). A coluna auth_usuarios.permissoes_terceiros FICA (apagar coluna é decisão à parte); sem as funções novas ela não vale nada.
-- As funções grandes voltam a chamar as contas de três argumentos; a lista deixa de entrar no histórico de permissões.
do $rev$
declare
  v_alvos text[] := array[
    'terceiros_agendar|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id, ''agendar'')|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_voltar|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id, ''agendar'')|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_voltar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''realizar'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_realizar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''realizar'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_cancelar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''cancelar'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_atualizar|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id, ''editar'')|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id)',
    'terceiros_anexos_alterar|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id, ''editar'')|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id)',
    'terceiros_pagamento_pedir|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''pagamento'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_vistoria_ligar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''saida'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_vistoria_desligar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id, ''saida'')|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)',
    'terceiros_config_salvar|a is null or not (public.eh_admin() or public.terceiros_tem(a, ''contrato''))|a is null or not public.eh_admin()'
  ];
  x text; p text[]; v_def text; v_n int;
begin
  foreach x in array v_alvos loop
    p := string_to_array(x, '|');
    select pg_get_functiondef(f.oid) into v_def from pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = p[1] and f.prokind = 'f';
    v_n := (length(v_def) - length(replace(v_def, p[2], ''))) / length(p[2]);
    if v_n = 1 then execute replace(v_def, p[2], p[3]); end if;
  end loop;
  select pg_get_functiondef(f.oid) into v_def from pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = 'auth_usuarios_registrar_permissoes' and f.prokind = 'f';
  v_def := regexp_replace(v_def, E',\\s*\\(''permissoes_terceiros'', to_jsonb\\(old\\.permissoes_terceiros\\), to_jsonb\\(new\\.permissoes_terceiros\\)\\)', '');
  execute v_def;
end
$rev$;

create or replace function public.terceiros_pode_ordem(a jsonb)
returns boolean language sql stable set search_path to 'public', 'pg_temp' as $function$
  select a is not null and (coalesce((a ->> 'diretoria')::boolean, false) or coalesce((a ->> 'adaptacao')::boolean, false) or coalesce((a ->> 'gestao_terceiros')::boolean, false));
$function$;
revoke all on function public.terceiros_pode_ordem(jsonb) from public, anon, authenticated;

create or replace function public.terceiros_pode_gerir_prestadores()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select coalesce((select coalesce((q.x->>'diretoria')::boolean, false) or coalesce((q.x->>'adaptacao')::boolean, false) or coalesce((q.x->>'gestao_terceiros')::boolean, false)
                     from (select public.terceiros_ator() as x) q), false);
$function$;
revoke all on function public.terceiros_pode_gerir_prestadores() from public, anon;
grant execute on function public.terceiros_pode_gerir_prestadores() to authenticated;

create or replace function public.terceiros_pode_gerir_tipos()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select coalesce((select public.eh_admin()), false)
      or coalesce((select coalesce((q.x->>'gestao_terceiros')::boolean, false) from (select public.terceiros_ator() as x) q), false);
$function$;
revoke all on function public.terceiros_pode_gerir_tipos() from public, anon;
grant execute on function public.terceiros_pode_gerir_tipos() to authenticated;

drop function if exists public.terceiros_pode_mexer(jsonb, text, uuid, text);
drop function if exists public.terceiros_pode_marcar_data(jsonb, text, uuid, text);
drop function if exists public.terceiros_tem(jsonb, text);
