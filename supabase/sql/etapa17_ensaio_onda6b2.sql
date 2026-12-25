-- ENSAIO da onda 6b2 (25/12/2026): aplica a mudança dentro de um bloco que termina em erro de propósito (NADA fica gravado) e confere com o crachá simulado das pessoas ativas.
-- Compara cada ação ANTES e DEPOIS com cinco papéis (Admin, gerente, pessoa comum, inativo e chave pública) e, no apagar, com TODAS as pessoas ativas. Confere também o texto das regras e a reversão.
-- Cole o arquivo todo no SQL do banco; a mensagem de erro final é o resultado. Só fora do horário (as tabelas ficam travadas até o fim). Os blocos $aplica$ e $desfaz$ são os dois arquivos sem os comentários.
-- Não prova inclusão em cotacoes_precos e pcp_pedidos_compra (o gatilho consome numeração): vale o texto da regra.
create function pg_temp.tenta(p_uid uuid, p_sql text, p_sid text default null) returns text language plpgsql as $f$
declare n bigint; m text;
begin
  if p_uid is null then perform set_config('request.jwt.claims', '', true); execute 'set local role anon';
  else perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'session_id', p_sid)::text, true); execute 'set local role authenticated'; end if;
  begin
    if p_sql ~* '^(select count|with)' then execute p_sql into n; else execute p_sql; get diagnostics n = row_count; end if;
    m := 'ok:' || n;
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
create function pg_temp.regras(p text[]) returns text language sql as $f$
  select string_agg(l, E'\n' order by l) from (
    select concat_ws('|', tablename, policyname, permissive, cmd, roles::text, qual, with_check) l from pg_policies where schemaname = 'public' and tablename = any(p)
    union all select concat_ws('|', proname, prosecdef, md5(prosrc), proconfig::text, (select string_agg(d::text, ',' order by d::text) from unnest(proacl) d)) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('renomear_opl', 'licitacao_doc_touch_licitacao')) z $f$;
create function pg_temp.comando(p_tab text, p_op text) returns text language plpgsql as $f$
declare cols text; c text;
begin
  select string_agg(quote_ident(attname), ', ' order by attnum), min(quote_ident(attname)) filter (where attnum = (select min(attnum) from pg_attribute z where z.attrelid = a.attrelid and z.attnum > 0 and not z.attisdropped)) into cols, c
    from pg_attribute a where attrelid = ('public.' || quote_ident(p_tab))::regclass and attnum > 0 and not attisdropped and attgenerated = '' and attidentity <> 'a';
  return case p_op
    when 'ler' then format('select count(*) from public.%I', p_tab)
    when 'alterar' then format('update public.%I set %s = %s where ctid = (select ctid from public.%I limit 1)', p_tab, c, c, p_tab)
    when 'apagar' then format('delete from public.%I where ctid = (select ctid from public.%I limit 1)', p_tab, p_tab)
    else format('insert into public.%I (%s) select %s from public.%I limit 1', p_tab, cols, cols, p_tab) end;
end $f$;
create function pg_temp.troca(p_uid uuid, p_email text, p_op uuid, p_sid text default null) returns text language plpgsql as $f$
declare r jsonb; m text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'session_id', p_sid)::text, true); execute 'set local role authenticated';
  begin
    r := public.renomear_opl(p_op, 'ZZTESTE-R6', p_email);
    reset role;
    select 'ops ' || (r->>'ops') || ' refs ' || (r->>'referencias') || ' por ' || l.usuario_nome into m from public.logs_movimentacao_opl l where l.opl_id = p_op and l.numero_opl = 'ZZTESTE-R6' order by l.data_hora desc limit 1;
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;

do $ensaio$
declare tabs text[] := array['almox_avisos_pendencia_sanada_vistos','almoxarifado_solicitacoes_reposicao','centro_custo_categorias','centro_custo_fechamentos','centros_custo_alertas','crm_estagios_funil','engenharia_desenvolvimento_itens','entity_views','fiscal_clientes','fiscal_itens','frota_reservas','frota_veiculos','horas_extras','mkt_intervencoes','mkt_pedidos_registro','ofis','oples_reboque_modelos','producao_equipes','registro_leituras','sac_categorias','sac_equipamentos','sac_tipos_servico','terceiros_pagamento_anexos','veiculos_fipe_anos','veiculos_fipe_marcas','veiculos_fipe_modelos','veiculos_fipe_sync','visualizacoes_recentes']; hist text[] := array['logs_movimentacao_opl','pcp_pedidos_compra_historico','analise_logs','logistica_manifestos','cq_auditorias','ajustes_trabalhos']::text[]; seminsert text[] := array['cotacoes_precos','pcp_pedidos_compra'];
  achados text := ''; testes int := 0; falhas int := 0; provadas int := 0; vazias int := 0; pessoas int := 0; antes_regras text; t text; o text; q record; u record; got text; esp text; x record;
  adm uuid; ger uuid; comum uuid; inativo uuid; opt uuid; t0 timestamptz := clock_timestamp(); adm_email text; ger_nome text; ger_email text; r1 text; r2 text;
begin
  set local lock_timeout = '3s'; set local statement_timeout = '100s';
  select auth_id, email into adm, adm_email from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' order by nome limit 1;
  select auth_id, nome, email into ger, ger_nome, ger_email from public.auth_usuarios where ativo and auth_id is not null and perfil ilike 'gerente%' order by nome limit 1;
  select auth_id into comum from public.auth_usuarios where ativo and auth_id is not null and perfil not in ('Admin', 'Comercial', 'CRM', 'Licitações') and perfil not ilike 'gerente%' order by jsonb_array_length(abas_permitidas), nome limit 1;
  select auth_id into inativo from public.auth_usuarios where not coalesce(ativo, false) and auth_id is not null limit 1;
  if adm is null or ger is null or comum is null or inativo is null then raise exception 'ENSAIO: faltou alguém para representar cada papel'; end if;
  create temp table rr (tab text, papel text, op text, antes text, depois text) on commit drop;
  antes_regras := pg_temp.regras(tabs);
  foreach t in array tabs loop foreach o in array array['ler', 'alterar', 'incluir', 'apagar'] loop
    if o = 'incluir' and t = any(seminsert) then continue; end if;
    for q in select * from (values ('Admin', adm), ('gerente', ger), ('comum', comum), ('inativo', inativo), ('publica', null::uuid)) v(papel, id) loop
      insert into rr values (t, q.papel, o, pg_temp.tenta(q.id, pg_temp.comando(t, o)), null);
    end loop; end loop; end loop;

  execute $aplica$
do $mig$
declare t text;
begin
  foreach t in array array[
    'almox_avisos_pendencia_sanada_vistos', 'almoxarifado_solicitacoes_reposicao', 'centro_custo_categorias', 'centro_custo_fechamentos', 'centros_custo_alertas',
    'crm_estagios_funil', 'engenharia_desenvolvimento_itens', 'entity_views', 'fiscal_clientes', 'fiscal_itens',
    'frota_reservas', 'frota_veiculos', 'horas_extras', 'mkt_intervencoes', 'mkt_pedidos_registro',
    'ofis', 'oples_reboque_modelos', 'producao_equipes', 'registro_leituras', 'sac_categorias',
    'sac_equipamentos', 'sac_tipos_servico', 'terceiros_pagamento_anexos', 'veiculos_fipe_anos', 'veiculos_fipe_marcas',
    'veiculos_fipe_modelos', 'veiculos_fipe_sync', 'visualizacoes_recentes'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $mig$;
$aplica$;
  foreach t in array tabs loop foreach o in array array['ler', 'alterar', 'incluir', 'apagar'] loop
    if o = 'incluir' and t = any(seminsert) then continue; end if;
    for q in select * from (values ('Admin', adm), ('gerente', ger), ('comum', comum), ('inativo', inativo), ('publica', null::uuid)) v(papel, id) loop
      update rr set depois = pg_temp.tenta(q.id, pg_temp.comando(t, o)) where tab = t and papel = q.papel and op = o;
    end loop; end loop; end loop;
  for x in select * from rr loop
    testes := testes + 1;
    esp := x.antes;   -- o normal é não mudar nada
    if x.papel in ('gerente', 'comum') then
      if x.op = 'apagar' then esp := 'ok:0'; elsif x.op = 'alterar' and x.tab = any(hist) then esp := 'ok:0'; end if;
    end if;
    if x.depois is distinct from esp then falhas := falhas + 1; achados := achados || E'\n  ' || x.tab || ' ' || x.op || ' ' || x.papel || ': antes ' || x.antes || ', depois ' || x.depois || ', esperava ' || esp; end if;
  end loop;
  select count(*) filter (where antes <> 'ok:0'), count(*) filter (where antes = 'ok:0') into provadas, vazias from rr where op = 'apagar' and papel = 'comum';
  -- cada pessoa ativa, uma a uma
  for u in select auth_id, nome, perfil, coalesce(pode_alterar_numero_op, false) as alt, email from public.auth_usuarios where ativo and auth_id is not null loop
    pessoas := pessoas + 1;
    foreach t in array tabs loop foreach o in array array['apagar'] loop
      testes := testes + 1; got := pg_temp.tenta(u.auth_id, pg_temp.comando(t, o));
      select case when u.perfil = 'Admin' then r.antes else 'ok:0' end into esp from rr r where r.tab = t and r.op = o and r.papel = 'Admin';
      if got is distinct from esp then falhas := falhas + 1; achados := achados || E'\n  ' || t || ' ' || o || ' / ' || u.perfil || ' veio ' || got || ' esperava ' || esp; end if;
    end loop; end loop;

  end loop;

  -- o texto das regras: nenhuma tabela pode ficar com a regra antiga nem sem regra
  testes := testes + 1;
  select string_agg(z.t, ', ') into got from unnest(tabs) z(t) where exists (select 1 from pg_policies where schemaname = 'public' and tablename = z.t and policyname = 'etapa17_logado')
    or not exists (select 1 from pg_policies where schemaname = 'public' and tablename = z.t and cmd in ('DELETE', 'ALL') and policyname in ('etapa17_admin_d', 'etapa17_so_admin') and qual ilike '%select eh_admin()%');
  if got is not null then falhas := falhas + 1; achados := achados || E'\n  regra fora do esperado em ' || got; end if;
  execute $desfaz$
do $rev$
declare t text; p text;
begin
  foreach t in array array[
    'almox_avisos_pendencia_sanada_vistos', 'almoxarifado_solicitacoes_reposicao', 'centro_custo_categorias', 'centro_custo_fechamentos', 'centros_custo_alertas',
    'crm_estagios_funil', 'engenharia_desenvolvimento_itens', 'entity_views', 'fiscal_clientes', 'fiscal_itens',
    'frota_reservas', 'frota_veiculos', 'horas_extras', 'mkt_intervencoes', 'mkt_pedidos_registro',
    'ofis', 'oples_reboque_modelos', 'producao_equipes', 'registro_leituras', 'sac_categorias',
    'sac_equipamentos', 'sac_tipos_servico', 'terceiros_pagamento_anexos', 'veiculos_fipe_anos', 'veiculos_fipe_marcas',
    'veiculos_fipe_modelos', 'veiculos_fipe_sync', 'visualizacoes_recentes'] loop
    foreach p in array array['etapa17_le', 'etapa17_logado_i', 'etapa17_logado_u', 'etapa17_admin_u', 'etapa17_admin_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
end $rev$;
$desfaz$;
  testes := testes + 1;
  if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  a reversão não devolveu as mesmas regras'; end if;
  raise exception E'ENSAIO DA ONDA 6b2 (tudo desfeito): % pessoas, % conferências, % falhas; apagar por pessoa comum: % tabelas aceitavam antes, % sem linha para provar (vale o texto da regra); % s %', pessoas, testes, falhas, provadas, vazias, round(extract(epoch from clock_timestamp() - t0)::numeric, 1), left(achados, 6000);
end
$ensaio$;
