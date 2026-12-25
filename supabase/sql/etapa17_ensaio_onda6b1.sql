-- ENSAIO da onda 6b1 (25/12/2026): aplica a mudança dentro de um bloco que termina em erro de propósito (NADA fica gravado) e confere com o crachá simulado das pessoas ativas.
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
declare tabs text[] := array['oples','pcp_pedidos_compra','demandas_avulsas','demandas_setoriais','sac_ordens_servico','pcp_fretes','pcp_pedidos_faturamento','pcp_aprovacoes','analise_solicitacoes','analise_setores','analise_anexos','cotacoes_precos','cotacoes_propostas','crm_vendas','engenharia_desenvolvimento','engenharia_horas_tarefas','estoque_reservas','op_remessas','op_remessa_complementos','garantia_atendimentos','vistorias_patio','veiculos','logs_movimentacao_opl','pcp_pedidos_compra_historico','analise_logs','logistica_manifestos','cq_auditorias','ajustes_trabalhos']; hist text[] := array['logs_movimentacao_opl','pcp_pedidos_compra_historico','analise_logs','logistica_manifestos','cq_auditorias','ajustes_trabalhos']::text[]; seminsert text[] := array['cotacoes_precos','pcp_pedidos_compra'];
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
  -- a OP com mais registros ligados, para a troca do número (os mesmos registros têm de acompanhar antes e depois)
  select l.opl_id into opt from public.logs_movimentacao_opl l join public.oples p on p.id = l.opl_id where p.excluida_em is null and p.opl !~ '/' group by l.opl_id order by count(*) desc limit 1;
  r1 := pg_temp.troca(ger, ger_email, opt);
  testes := testes + 1; got := pg_temp.troca(comum, adm_email, opt);
  if got not like 'ops %' then falhas := falhas + 1; achados := achados || E'\n  antes: a troca com o e-mail de outra pessoa veio ' || got || ' (o ensaio não enxerga o caso)'; end if;
  execute $aplica$
create or replace function public.renomear_opl(p_opl_id uuid, p_novo text, p_email text, p_incluir_desmembradas boolean default true)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $function$
declare
  refs constant text[] := array[
    'agendamentos_manutencao.numero_opl', 'ajustes_trabalhos.opl', 'ajustes_trabalhos.opl_referencia',
    'compras_requisicoes.opl', 'cotacoes_precos.opl_numero',
    'cotacoes_propostas.opl_numero', 'cq_auditorias.numero_opl', 'cq_auditorias.opl',
    'crm_vendas.numero_op', 'demandas_setoriais.numero_opl', 'demandas_setoriais.opl',
    'engenharia_desenvolvimento.numero_opl', 'engenharia_horas_tarefas.numero_opl',
    'laboratorio_equipamentos.opl',
    'licitacao_pedidos.opl', 'logs_movimentacao_opl.numero_opl', 'mkt_intervencoes.numero_opl',
    'mkt_pedidos_registro.numero_opl', 'opl_anexos.opl_numero',
    'pcp_pedidos_compra.opl', 'pcp_pedidos_serralheria.opl', 'qualidade_checklists.opl',
    'veiculos_nfc.opl_numero',
    'vistorias_patio.opl', 'vouchers_servico.numero_pvop'
  ];
  v_perfil text; v_nome text; v_flag boolean; v_email text; v_real text;
  v_antigo text;
  v_novo text := trim(coalesce(p_novo, ''));
  v_ref text; v_n int; v_refs int := 0; v_ops int := 0; v_colisao text;
  r record;
begin
  -- quem é a pessoa vem do crachá (uid_efetivo, com o "Ver como"); o p_email segue na assinatura só porque a tela o manda
  select a.perfil, a.nome, coalesce(a.pode_alterar_numero_op, false), a.email into v_perfil, v_nome, v_flag, v_email
    from auth_usuarios a where a.auth_id = public.uid_efetivo() and coalesce(a.ativo, false) limit 1;
  if v_perfil is null or not (v_perfil = 'Admin' or v_perfil ilike 'gerente%' or v_perfil in ('Comercial', 'CRM', 'Licitações') or v_flag) then
    raise exception 'Somente administradores, gerentes e as equipes de Comercial e Licitações e quem recebeu essa permissão podem alterar o número da OP.';
  end if;

  if auth.uid() is distinct from public.uid_efetivo() then
    select a.nome, a.email into v_real, v_email from auth_usuarios a where a.auth_id = auth.uid() limit 1;
    v_nome := coalesce(v_real, 'Admin') || ' (vendo como ' || v_nome || ')';
  end if;

  -- a função roda com o poder do dono e não passa pela regra que esconde a OP excluída: o filtro vai escrito
  select opl into v_antigo from oples where id = p_opl_id and excluida_em is null for update;
  if v_antigo is null then raise exception 'OP não encontrada.'; end if;
  if v_novo = '' then raise exception 'Informe o novo número da OP.'; end if;
  if v_novo = trim(v_antigo) then raise exception 'O número novo é igual ao atual.'; end if;

  create temp table if not exists _renomear_opl (id uuid, antigo text, novo text) on commit drop;
  truncate _renomear_opl;
  insert into _renomear_opl values (p_opl_id, v_antigo, v_novo);
  if p_incluir_desmembradas and v_antigo !~ '/[0-9]+$' then
    insert into _renomear_opl
      select id, opl, v_novo || substring(opl from length(v_antigo) + 1)
        from oples
       where id <> p_opl_id and excluida_em is null
         and left(opl, length(v_antigo)) = v_antigo
         and substring(opl from length(v_antigo) + 1) ~ '^/[0-9]+$';
  end if;

  select x.novo into v_colisao
    from _renomear_opl x join oples o on trim(o.opl) = trim(x.novo)
   where o.id not in (select id from _renomear_opl) limit 1;
  if v_colisao is not null then
    raise exception 'Já existe uma OP com o número %.', v_colisao;
  end if;

  for r in select * from _renomear_opl loop
    update oples set opl = r.novo, data_atualizacao = now() where id = r.id;
    v_ops := v_ops + 1;
    foreach v_ref in array refs loop
      execute format('update public.%I set %I = $1 where trim(%I::text) = trim($2)',
                     split_part(v_ref, '.', 1), split_part(v_ref, '.', 2), split_part(v_ref, '.', 2))
        using r.novo, r.antigo;
      get diagnostics v_n = row_count;
      v_refs := v_refs + v_n;
    end loop;
    update pcp_fretes set vinculo_desc = replace(vinculo_desc, trim(r.antigo), r.novo)
     where vinculo_id = r.id and vinculo_desc like '%' || trim(r.antigo) || '%';
    get diagnostics v_n = row_count;
    v_refs := v_refs + v_n;

    insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo,
                                       usuario_nome, usuario_email, usuario_setor, data_hora)
    select r.id, r.novo, v_perfil,
           'Número da OP alterado de ' || trim(r.antigo) || ' para ' || r.novo || ' por ' || coalesce(v_nome, v_email) || '.',
           o.status_geral, o.status_geral, coalesce(v_nome, v_email), v_email, v_perfil, now()
      from oples o where o.id = r.id;
  end loop;

  return jsonb_build_object('antigo', trim(v_antigo), 'novo', v_novo, 'ops', v_ops, 'referencias', v_refs);
end $function$;
revoke all on function public.renomear_opl(uuid, text, text, boolean) from public, anon;
grant execute on function public.renomear_opl(uuid, text, text, boolean) to authenticated;

do $mig$
declare t text;
begin
  foreach t in array array[
    'logs_movimentacao_opl', 'pcp_pedidos_compra_historico', 'analise_logs', 'logistica_manifestos', 'cq_auditorias',
    'ajustes_trabalhos'] loop
    execute format('drop policy if exists etapa17_logado on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_u on public.%I for update to authenticated using ((select public.eh_admin())) with check ((select public.eh_admin()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $mig$;

do $mig$
declare t text;
begin
  foreach t in array array[
    'oples', 'pcp_pedidos_compra', 'demandas_avulsas', 'demandas_setoriais', 'sac_ordens_servico',
    'pcp_fretes', 'pcp_pedidos_faturamento', 'pcp_aprovacoes', 'analise_solicitacoes', 'analise_setores',
    'analise_anexos', 'cotacoes_precos', 'cotacoes_propostas', 'crm_vendas', 'engenharia_desenvolvimento',
    'engenharia_horas_tarefas', 'estoque_reservas', 'op_remessas', 'op_remessa_complementos', 'garantia_atendimentos',
    'vistorias_patio', 'veiculos'] loop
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
    testes := testes + 1; got := pg_temp.troca(u.auth_id, adm_email, opt);   -- manda o e-mail do Admin: vale quem entrou
    if (got like 'ops %') is distinct from (u.perfil = 'Admin' or u.perfil ilike 'gerente%' or u.perfil in ('Comercial', 'CRM', 'Licitações') or u.alt) then falhas := falhas + 1; achados := achados || E'\n  troca do número / ' || u.perfil || ' veio ' || got; end if;
    if got like 'ops %' and got not like '% por ' || u.nome then falhas := falhas + 1; achados := achados || E'\n  troca do número: autor errado para ' || u.perfil; end if;
  end loop;
  r2 := pg_temp.troca(ger, ger_email, opt); testes := testes + 1;
  if r1 is distinct from r2 or r1 not like 'ops %' then falhas := falhas + 1; achados := achados || E'\n  troca do número pelo gerente: ' || regexp_replace(coalesce(r1, 'nulo'), ' por .*', '') || ' antes, ' || regexp_replace(coalesce(r2, 'nulo'), ' por .*', '') || ' depois'; end if;
  insert into public.ver_como_sessoes (session_id, admin_auth_id, como_auth_id, expira_em) values ('zzteste-6b', adm, comum, now() + interval '1 hour'), ('zzteste-6b-g', adm, ger, now() + interval '1 hour');
  testes := testes + 2;
  got := pg_temp.troca(adm, adm_email, opt, 'zzteste-6b'); if got like 'ops %' then falhas := falhas + 1; achados := achados || E'\n  vendo como pessoa sem permissão, trocou o número'; end if;
  got := pg_temp.troca(adm, adm_email, opt, 'zzteste-6b-g'); if got not like '%(vendo como ' || ger_nome || ')' then falhas := falhas + 1; achados := achados || E'\n  vendo como gerente, o autor saiu sem a marca'; end if;
  testes := testes + 1; got := pg_temp.tenta(null, format('select count(public.renomear_opl(%L, ''ZZ'', ''x'')::text)', opt)); if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  chave pública e a troca do número: ' || got; end if;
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
    'oples', 'pcp_pedidos_compra', 'demandas_avulsas', 'demandas_setoriais', 'sac_ordens_servico',
    'pcp_fretes', 'pcp_pedidos_faturamento', 'pcp_aprovacoes', 'analise_solicitacoes', 'analise_setores',
    'analise_anexos', 'cotacoes_precos', 'cotacoes_propostas', 'crm_vendas', 'engenharia_desenvolvimento',
    'engenharia_horas_tarefas', 'estoque_reservas', 'op_remessas', 'op_remessa_complementos', 'garantia_atendimentos',
    'vistorias_patio', 'veiculos', 'logs_movimentacao_opl', 'pcp_pedidos_compra_historico', 'analise_logs',
    'logistica_manifestos', 'cq_auditorias', 'ajustes_trabalhos'] loop
    foreach p in array array['etapa17_le', 'etapa17_logado_i', 'etapa17_logado_u', 'etapa17_admin_u', 'etapa17_admin_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
end $rev$;

create or replace function public.renomear_opl(p_opl_id uuid, p_novo text, p_email text, p_incluir_desmembradas boolean default true)
returns jsonb language plpgsql as $function$
declare
  refs constant text[] := array[
    'agendamentos_manutencao.numero_opl', 'ajustes_trabalhos.opl', 'ajustes_trabalhos.opl_referencia',
    'compras_requisicoes.opl', 'cotacoes_precos.opl_numero',
    'cotacoes_propostas.opl_numero', 'cq_auditorias.numero_opl', 'cq_auditorias.opl',
    'crm_vendas.numero_op', 'demandas_setoriais.numero_opl', 'demandas_setoriais.opl',
    'engenharia_desenvolvimento.numero_opl', 'engenharia_horas_tarefas.numero_opl',
    'laboratorio_equipamentos.opl',
    'licitacao_pedidos.opl', 'logs_movimentacao_opl.numero_opl', 'mkt_intervencoes.numero_opl',
    'mkt_pedidos_registro.numero_opl', 'opl_anexos.opl_numero',
    'pcp_pedidos_compra.opl', 'pcp_pedidos_serralheria.opl', 'qualidade_checklists.opl',
    'veiculos_nfc.opl_numero',
    'vistorias_patio.opl', 'vouchers_servico.numero_pvop'
  ];
  v_perfil text; v_nome text; v_flag boolean;
  v_antigo text;
  v_novo text := trim(coalesce(p_novo, ''));
  v_ref text; v_n int; v_refs int := 0; v_ops int := 0; v_colisao text;
  r record;
begin
  select perfil, nome, coalesce(pode_alterar_numero_op, false) into v_perfil, v_nome, v_flag
    from auth_usuarios where lower(email) = lower(trim(coalesce(p_email, ''))) and ativo;
  if v_perfil is null or not (v_perfil = 'Admin' or v_perfil ilike 'gerente%' or v_perfil in ('Comercial', 'CRM', 'Licitações') or v_flag) then
    raise exception 'Somente administradores, gerentes e as equipes de Comercial e Licitações e quem recebeu essa permissão podem alterar o número da OP.';
  end if;

  select opl into v_antigo from oples where id = p_opl_id for update;
  if v_antigo is null then raise exception 'OP não encontrada.'; end if;
  if v_novo = '' then raise exception 'Informe o novo número da OP.'; end if;
  if v_novo = trim(v_antigo) then raise exception 'O número novo é igual ao atual.'; end if;

  create temp table if not exists _renomear_opl (id uuid, antigo text, novo text) on commit drop;
  truncate _renomear_opl;
  insert into _renomear_opl values (p_opl_id, v_antigo, v_novo);
  if p_incluir_desmembradas and v_antigo !~ '/[0-9]+$' then
    insert into _renomear_opl
      select id, opl, v_novo || substring(opl from length(v_antigo) + 1)
        from oples
       where id <> p_opl_id
         and left(opl, length(v_antigo)) = v_antigo
         and substring(opl from length(v_antigo) + 1) ~ '^/[0-9]+$';
  end if;

  select x.novo into v_colisao
    from _renomear_opl x join oples o on trim(o.opl) = trim(x.novo)
   where o.id not in (select id from _renomear_opl) limit 1;
  if v_colisao is not null then
    raise exception 'Já existe uma OP com o número %.', v_colisao;
  end if;

  for r in select * from _renomear_opl loop
    update oples set opl = r.novo, data_atualizacao = now() where id = r.id;
    v_ops := v_ops + 1;
    foreach v_ref in array refs loop
      execute format('update public.%I set %I = $1 where trim(%I::text) = trim($2)',
                     split_part(v_ref, '.', 1), split_part(v_ref, '.', 2), split_part(v_ref, '.', 2))
        using r.novo, r.antigo;
      get diagnostics v_n = row_count;
      v_refs := v_refs + v_n;
    end loop;
    update pcp_fretes set vinculo_desc = replace(vinculo_desc, trim(r.antigo), r.novo)
     where vinculo_id = r.id and vinculo_desc like '%' || trim(r.antigo) || '%';
    get diagnostics v_n = row_count;
    v_refs := v_refs + v_n;

    insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo,
                                       usuario_nome, usuario_email, usuario_setor, data_hora)
    select r.id, r.novo, v_perfil,
           'Número da OP alterado de ' || trim(r.antigo) || ' para ' || r.novo || ' por ' || coalesce(v_nome, p_email) || '.',
           o.status_geral, o.status_geral, coalesce(v_nome, p_email), p_email, v_perfil, now()
      from oples o where o.id = r.id;
  end loop;

  return jsonb_build_object('antigo', trim(v_antigo), 'novo', v_novo, 'ops', v_ops, 'referencias', v_refs);
end $function$;
revoke all on function public.renomear_opl(uuid, text, text, boolean) from public, anon;
grant execute on function public.renomear_opl(uuid, text, text, boolean) to authenticated;
$desfaz$;
  testes := testes + 1;
  if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  a reversão não devolveu as mesmas regras'; end if;
  raise exception E'ENSAIO DA ONDA 6b1 (tudo desfeito): % pessoas, % conferências, % falhas; apagar por pessoa comum: % tabelas aceitavam antes, % sem linha para provar (vale o texto da regra); % s %', pessoas, testes, falhas, provadas, vazias, round(extract(epoch from clock_timestamp() - t0)::numeric, 1), left(achados, 6000);
end
$ensaio$;
