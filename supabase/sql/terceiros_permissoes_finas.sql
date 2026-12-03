-- Serviços de terceiros: permissões finas, dadas pessoa a pessoa (pedido do usuário em 02/12/2026).
-- Antes: agendar, dar como realizado, cancelar, alterar e pedir pagamento valiam só para quem PEDIU o serviço, para a Adaptação (nos tipos dela) e para a diretoria;
-- cadastrar prestador, montar a ordem em lote e editar tipo valiam para a diretoria, a Adaptação e a caixa única "Pode gerir serviços de terceiros"; o modelo do contrato, só o Admin.
-- Agora o Admin liga, em Admin → Usuários, cada permissão separada (auth_usuarios.permissoes_terceiros, lista de texto, como permissoes_crm e permissoes_rh):
--   agendar     marcar, mudar e tirar a data e o prestador de QUALQUER serviço (agendar, reagendar, voltar para "A definir")
--   realizar    dar QUALQUER serviço como realizado (com o valor final) e reabrir o realizado
--   cancelar    cancelar QUALQUER serviço
--   editar      alterar os dados de QUALQUER serviço (descrição, peças, prestador, valor combinado, local, data desejada, observação, anexos)
--   pagamento   pedir ao Financeiro o pagamento de QUALQUER serviço realizado
--   saida       ligar e desligar a saída da Vistoria de pátio em QUALQUER serviço
--   ordem       montar, enviar, alterar, fechar e cancelar a ordem de serviço em lote
--   prestadores cadastrar e corrigir prestadores
--   tipos       cadastrar e corrigir tipos de serviço
--   contrato    editar e aprovar o modelo do contrato (cláusulas e dados das empresas)
-- SÓ SOMA ao que a pessoa já podia: a caixa "Pode gerir serviços de terceiros" segue valendo (prestadores + tipos + ordem), e quem pediu o serviço continua mexendo no dele.
-- Nada que já estava gravado muda: a coluna nasce vazia para todo mundo. A tela só esconde o botão; quem recusa é o banco (as funções terceiros_*).
-- Reverter: terceiros_permissoes_finas_reverter.sql.

alter table public.auth_usuarios add column if not exists permissoes_terceiros text[] default '{}'::text[];

-- a pessoa que age passa a trazer a lista (chave 'extras'); o resto da função é o de terceiros_permissao_extra.sql
create or replace function public.terceiros_ator()
returns jsonb language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select (
    select jsonb_build_object(
      'id', u.id, 'nome', u.nome, 'perfil', u.perfil,
      'diretoria', coalesce(u.perfil = 'Admin' or u.perfil ilike 'gerente%', false),
      'adaptacao', coalesce((select public.tem_aba('producao')), false),
      'gestao_terceiros', coalesce(u.pode_gerir_terceiros, false),
      'extras', coalesce(to_jsonb(u.permissoes_terceiros), '[]'::jsonb),
      'autor', case when auth.uid() is distinct from public.uid_efetivo()
                    then coalesce((select r.nome from public.auth_usuarios r where r.auth_id = auth.uid() limit 1), 'Admin') || ' (vendo como ' || u.nome || ')'
                    else u.nome end)
      from public.auth_usuarios u
     where u.auth_id = public.uid_efetivo() and coalesce(u.ativo, false)
     limit 1
  );
$function$;
revoke all on function public.terceiros_ator() from public, anon, authenticated;

-- a pessoa (resultado de terceiros_ator) tem esta permissão fina?
create or replace function public.terceiros_tem(a jsonb, p_perm text)
returns boolean language sql immutable set search_path to 'public', 'pg_temp' as $function$
  select a is not null and p_perm is not null and coalesce((a->'extras') ? p_perm, false);
$function$;
revoke all on function public.terceiros_tem(jsonb, text) from public, anon, authenticated;

-- as mesmas duas contas de sempre, com a permissão fina como quarto argumento (as de três argumentos seguem como estavam)
create or replace function public.terceiros_pode_mexer(a jsonb, p_quem text, p_sol uuid, p_perm text)
returns boolean language sql stable set search_path to 'public', 'pg_temp' as $function$
  select public.terceiros_pode_mexer(a, p_quem, p_sol) or public.terceiros_tem(a, p_perm);
$function$;
revoke all on function public.terceiros_pode_mexer(jsonb, text, uuid, text) from public, anon, authenticated;

create or replace function public.terceiros_pode_marcar_data(a jsonb, p_quem text, p_sol uuid, p_perm text)
returns boolean language sql stable set search_path to 'public', 'pg_temp' as $function$
  select public.terceiros_pode_marcar_data(a, p_quem, p_sol) or public.terceiros_tem(a, p_perm);
$function$;
revoke all on function public.terceiros_pode_marcar_data(jsonb, text, uuid, text) from public, anon, authenticated;

-- ordem em lote, prestadores, tipos
create or replace function public.terceiros_pode_ordem(a jsonb)
returns boolean language sql stable set search_path to 'public', 'pg_temp' as $function$
  select a is not null and (coalesce((a ->> 'diretoria')::boolean, false) or coalesce((a ->> 'adaptacao')::boolean, false) or coalesce((a ->> 'gestao_terceiros')::boolean, false)
                            or public.terceiros_tem(a, 'ordem'));
$function$;
revoke all on function public.terceiros_pode_ordem(jsonb) from public, anon, authenticated;

create or replace function public.terceiros_pode_gerir_prestadores()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select coalesce((select coalesce((q.x->>'diretoria')::boolean, false) or coalesce((q.x->>'adaptacao')::boolean, false) or coalesce((q.x->>'gestao_terceiros')::boolean, false)
                          or public.terceiros_tem(q.x, 'prestadores')
                     from (select public.terceiros_ator() as x) q), false);
$function$;
revoke all on function public.terceiros_pode_gerir_prestadores() from public, anon;
grant execute on function public.terceiros_pode_gerir_prestadores() to authenticated;

create or replace function public.terceiros_pode_gerir_tipos()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select coalesce((select public.eh_admin()), false)
      or coalesce((select coalesce((q.x->>'gestao_terceiros')::boolean, false) or public.terceiros_tem(q.x, 'tipos') from (select public.terceiros_ator() as x) q), false);
$function$;
revoke all on function public.terceiros_pode_gerir_tipos() from public, anon;
grant execute on function public.terceiros_pode_gerir_tipos() to authenticated;

-- as funções grandes são reescritas a partir da definição que está no banco, trocando só a linha da conferência (o texto exato tem de aparecer UMA vez, senão a migração para);
-- rodar de novo não faz nada (se o texto novo já está lá, pula).
do $mig$
declare
  v_alvos text[] := array[
    'terceiros_agendar|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id)|agendar',
    'terceiros_voltar|terceiros_pode_marcar_data(a, r.quem_marca_data, r.solicitante_id)|agendar',
    'terceiros_voltar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|realizar',
    'terceiros_realizar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|realizar',
    'terceiros_cancelar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|cancelar',
    'terceiros_atualizar|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id)|editar',
    'terceiros_anexos_alterar|terceiros_pode_mexer(a, t.quem_marca_data, s.solicitante_id)|editar',
    'terceiros_pagamento_pedir|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|pagamento',
    'terceiros_vistoria_ligar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|saida',
    'terceiros_vistoria_desligar|terceiros_pode_mexer(a, r.quem_marca_data, r.solicitante_id)|saida'
  ];
  x text; p text[]; v_def text; v_novo_trecho text; v_n int; v_achadas int;
begin
  foreach x in array v_alvos loop
    p := string_to_array(x, '|');
    select count(*), max(pg_get_functiondef(f.oid)) into v_achadas, v_def
      from pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = p[1] and f.prokind = 'f';
    if v_achadas <> 1 then raise exception 'Esperava uma função %, achei %', p[1], v_achadas; end if;
    v_novo_trecho := left(p[2], length(p[2]) - 1) || ', ''' || p[3] || ''')';
    if position(v_novo_trecho in v_def) > 0 then continue; end if;   -- já feito
    v_n := (length(v_def) - length(replace(v_def, p[2], ''))) / length(p[2]);
    if v_n <> 1 then raise exception 'Em % o trecho "%" aparece % vez(es), esperava 1', p[1], p[2], v_n; end if;
    execute replace(v_def, p[2], v_novo_trecho);
  end loop;

  -- modelo do contrato: o Admin OU quem tem a permissão fina "contrato"
  select count(*), max(pg_get_functiondef(f.oid)) into v_achadas, v_def
    from pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = 'terceiros_config_salvar' and f.prokind = 'f';
  if v_achadas <> 1 then raise exception 'Esperava uma função terceiros_config_salvar, achei %', v_achadas; end if;
  if position('terceiros_tem(a, ''contrato'')' in v_def) = 0 then
    v_n := (length(v_def) - length(replace(v_def, 'a is null or not public.eh_admin()', ''))) / length('a is null or not public.eh_admin()');
    if v_n <> 1 then raise exception 'Em terceiros_config_salvar a conferência do Admin aparece % vez(es), esperava 1', v_n; end if;
    execute replace(v_def, 'a is null or not public.eh_admin()', 'a is null or not (public.eh_admin() or public.terceiros_tem(a, ''contrato''))');
  end if;

  -- o histórico de permissões passa a registrar a lista nova
  select count(*), max(pg_get_functiondef(f.oid)) into v_achadas, v_def
    from pg_proc f where f.pronamespace = 'public'::regnamespace and f.proname = 'auth_usuarios_registrar_permissoes' and f.prokind = 'f';
  if v_achadas <> 1 then raise exception 'Esperava uma função auth_usuarios_registrar_permissoes, achei %', v_achadas; end if;
  if position('permissoes_terceiros' in v_def) = 0 then
    p := array['(''permissoes_rh'', to_jsonb(old.permissoes_rh), to_jsonb(new.permissoes_rh))'];
    v_n := (length(v_def) - length(replace(v_def, p[1], ''))) / length(p[1]);
    if v_n <> 1 then raise exception 'No histórico de permissões o trecho das permissões do RH aparece % vez(es), esperava 1', v_n; end if;
    execute replace(v_def, p[1], p[1] || E',\n      (''permissoes_terceiros'', to_jsonb(old.permissoes_terceiros), to_jsonb(new.permissoes_terceiros))');
  end if;
end
$mig$;
