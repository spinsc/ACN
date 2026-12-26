-- ENSAIO da onda 6c (25/12/2026): aplica a mudança dentro de um bloco que termina em erro de propósito (NADA fica gravado) e confere com o crachá simulado de TODAS as pessoas ativas.
-- Para cada tabela e cada ação (incluir, alterar, apagar): quem tem a aba da linha tem o mesmo resultado que o Admin tinha antes; quem não tem é recusado (incluir) ou não alcança nenhuma linha (alterar, apagar).
--   A conta de quem pode é refeita aqui, direto do cadastro de usuários, sem usar as funções das regras. LER tem de dar o mesmo antes e depois. Confere também as funções que gravam com o direito
--   de quem chama, os gatilhos, o "Ver como", o texto das regras e a reversão.
-- Cole o arquivo todo no SQL do banco; a mensagem de erro final é o resultado. Só fora do horário (as tabelas ficam travadas até o fim). Os blocos $aplica$ e $desfaz$ são os arquivos das duas partes, sem os cabeçalhos.
create function pg_temp.entra(p_uid uuid, p_sid text) returns void language plpgsql as $f$
begin
  if p_uid is null then perform set_config('request.jwt.claims', '', true); execute 'set local role anon';
  else perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated', 'session_id', p_sid)::text, true); execute 'set local role authenticated'; end if;
end $f$;
create function pg_temp.tenta(p_uid uuid, p_sql text, p_sid text default null) returns text language plpgsql as $f$
declare n bigint; m text;
begin
  perform pg_temp.entra(p_uid, p_sid);
  begin
    if p_sql ~* '^select count' then execute p_sql into n; else execute p_sql; get diagnostics n = row_count; end if;
    m := 'ok:' || n;
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
-- faz a ação com o crachá da pessoa e olha o resultado com o poder do dono; tudo se desfaz
create function pg_temp.faz(p_uid uuid, p_acao text, p_ver text, p_sid text default null) returns text language plpgsql as $f$
declare m text;
begin
  perform pg_temp.entra(p_uid, p_sid);
  begin
    execute p_acao; reset role; execute p_ver into m; m := coalesce(m, 'nulo');
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate || ' ' || left(sqlerrm, 70); end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
create function pg_temp.regras(p text[]) returns text language sql as $f$
  select string_agg(l, E'\n' order by l) from (
    select concat_ws('|', tablename, policyname, permissive, cmd, roles::text, qual, with_check) l from pg_policies where schemaname = 'public' and tablename = any(p)
    union all select concat_ws('|', c.relname, g.tgname, pg_get_triggerdef(g.oid)) from pg_trigger g join pg_class c on c.oid = g.tgrelid where not g.tgisinternal and c.relnamespace = 'public'::regnamespace and c.relname = any(p)
    union all select concat_ws('|', proname, prosecdef, md5(prosrc), proconfig::text, (select string_agg(d::text, ',' order by d::text) from unnest(proacl) d)) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('unificar_item', 'cadastro_itens_colunas_do_admin')) z $f$;
create function pg_temp.conta(p_tab text) returns bigint language plpgsql as $f$ declare n bigint; begin execute format('select count(*) from public.%I', p_tab) into n; return n; end $f$;
create function pg_temp.comando(p_tab text, p_op text) returns text language plpgsql as $f$
declare cols text; c text; onde text := case p_tab when 'cadastro_itens' then ' where coalesce(estoque_atual, 0) = 0 and coalesce(estoque_inacabado, 0) = 0 and codigo is not null and nome !~* ''conjunto''' else '' end;
begin
  select string_agg(quote_ident(attname), ', ' order by attnum), min(quote_ident(attname)) filter (where attnum = (select min(attnum) from pg_attribute z where z.attrelid = a.attrelid and z.attnum > 0 and not z.attisdropped)) into cols, c
    from pg_attribute a where attrelid = ('public.' || quote_ident(p_tab))::regclass and attnum > 0 and not attisdropped and attgenerated = '' and attidentity <> 'a';
  return case p_op
    when 'ler' then format('select count(*) from public.%I', p_tab)
    when 'alterar' then format('update public.%I set %s = %s where ctid = (select ctid from public.%I%s limit 1)', p_tab, c, c, p_tab, onde)
    when 'apagar' then format('delete from public.%I where ctid = (select ctid from public.%I%s limit 1)', p_tab, p_tab, onde)
    else format('insert into public.%I (%s) select %s from public.%I%s limit 1', p_tab, cols, cols, p_tab, onde) end;
end $f$;

do $ensaio$
declare tabs text[] := array['veiculo_item_materiais', 'veiculo_regras', 'veiculo_regra_condicoes', 'veiculo_regra_materiais', 'item_perguntas', 'item_pergunta_opcoes', 'cadastro_itens', 'chicote_materiais', 'cadastro_produtos', 'cadastro_produtos_itens', 'estoque_categorias', 'estoque_reservas', 'almoxarifado_solicitacoes_reposicao', 'fiscal_itens', 'fiscal_clientes', 'engenharia_horas_tarefas', 'engenharia_tarefas_anexos', 'engenharia_desenvolvimento_itens', 'horas_extras', 'op_remessa_complementos', 'producao_equipes', 'tipos_servico_voucher', 'sac_categorias', 'sac_equipamentos', 'sac_tipos_servico', 'frota_veiculos', 'frota_manutencoes', 'centro_custo_categorias', 'licitacao_pedidos', 'crm_estagios_funil', 'veiculos_fipe_marcas', 'veiculos_fipe_modelos', 'veiculos_fipe_sync'];
  achados text := ''; testes int := 0; falhas int := 0; fechadas int := 0; vazias text; pessoas int := 0; barradas int := 0; antes_regras text; t text; o text; got text; esp text; cmd text; r1 text; r2 text; x record; u record; g record; pode boolean;
  adm uuid; ger uuid; comum uuid; inativo uuid; alm uuid; pcp uuid; eng uuid; sac uuid; crm uuid; fora uuid; opt uuid; it uuid; rg uuid; t0 timestamptz := clock_timestamp();
begin
  set local lock_timeout = '3s'; set local statement_timeout = '100s';
  create temp table gente on commit drop as select auth_id, nome, perfil, coalesce(abas_permitidas, '[]'::jsonb) abas, coalesce(ativo, false) ativo, email ilike 'zzteste%' teste from public.auth_usuarios where auth_id is not null;
  select auth_id into adm from gente where ativo and perfil = 'Admin' order by nome limit 1;
  select auth_id into ger from gente where ativo and perfil ilike 'gerente%' order by nome limit 1;
  select auth_id into comum from gente where ativo and not teste and perfil <> 'Admin' and perfil not ilike 'gerente%' order by jsonb_array_length(abas), nome limit 1;
  select auth_id into inativo from gente where not ativo limit 1;
  select auth_id into alm from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'almoxarifado' order by nome limit 1;
  select auth_id into pcp from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'pcp' order by nome limit 1;
  select auth_id into eng from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'engenharia' and not abas ? 'pcp' order by nome limit 1;
  select auth_id into sac from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'sac' and not abas ?| array['almoxarifado', 'pcp'] order by nome limit 1;
  select auth_id into crm from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'crm' and not abas ?| array['almoxarifado', 'telecom', 'pcp', 'producao', 'fiscal'] order by nome limit 1;
  select auth_id into fora from gente where ativo and not teste and perfil <> 'Admin' and perfil not ilike 'gerente%' and jsonb_array_length(abas) > 0
    and not abas ?| array['almoxarifado', 'telecom', 'pcp', 'engenharia', 'producao', 'fiscal', 'sac', 'cadastro_produtos', 'viagens', 'licitacoes'] order by nome limit 1;
  if adm is null or ger is null or comum is null or inativo is null or alm is null or pcp is null or eng is null or sac is null or crm is null or fora is null then raise exception 'ENSAIO: faltou alguém para representar cada papel'; end if;
  insert into public.ver_como_sessoes (session_id, admin_auth_id, como_auth_id, expira_em) values ('zzteste-6c', adm, alm, now() + interval '1 hour'), ('zzteste-6c-f', adm, fora, now() + interval '1 hour');
  create temp table regra (tab text, op text, abas text[], gerente boolean) on commit drop;
  insert into regra select v.t, k.op, case when k.quem = 'admin' then null else array_remove(string_to_array(k.quem, ' '), '+gerente') end, k.quem like '%+gerente%' from (values   -- tabela, quem inclui, quem altera, quem apaga
    ('veiculo_item_materiais', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('veiculo_regras', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('veiculo_regra_condicoes', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('veiculo_regra_materiais', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('item_perguntas', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('item_pergunta_opcoes', 'engenharia pcp', 'engenharia pcp', 'engenharia pcp'),
    ('cadastro_itens', 'admin', 'almoxarifado pcp sac', 'admin'),
    ('chicote_materiais', 'admin', 'admin', 'admin'),
    ('cadastro_produtos', 'cadastro_produtos', 'cadastro_produtos', 'cadastro_produtos'),
    ('cadastro_produtos_itens', 'cadastro_produtos', 'cadastro_produtos', 'cadastro_produtos'),
    ('estoque_categorias', 'almoxarifado', 'almoxarifado', 'almoxarifado'),
    ('estoque_reservas', 'pcp', 'almoxarifado telecom pcp producao fiscal', 'admin'),
    ('almoxarifado_solicitacoes_reposicao', 'almoxarifado', 'pcp', 'admin'),
    ('fiscal_itens', 'fiscal +gerente', 'fiscal +gerente', 'admin'),
    ('fiscal_clientes', 'fiscal +gerente', 'fiscal +gerente', 'admin'),
    ('engenharia_horas_tarefas', 'engenharia', 'engenharia', 'admin'),
    ('engenharia_tarefas_anexos', 'engenharia', 'engenharia', 'engenharia'),
    ('engenharia_desenvolvimento_itens', 'pcp', 'engenharia', 'admin'),
    ('horas_extras', 'engenharia', 'engenharia', 'admin'),
    ('op_remessa_complementos', 'almoxarifado telecom', 'almoxarifado telecom', 'admin'),
    ('producao_equipes', 'producao', 'producao', 'admin'),
    ('tipos_servico_voucher', 'producao', 'producao', 'producao'),
    ('sac_categorias', 'sac', 'sac', 'admin'),
    ('sac_equipamentos', 'sac', 'sac', 'admin'),
    ('sac_tipos_servico', 'sac', 'sac', 'admin'),
    ('frota_veiculos', 'viagens', 'viagens', 'admin'),
    ('frota_manutencoes', 'viagens', 'viagens', 'viagens'),
    ('centro_custo_categorias', 'financeiro compras', 'financeiro compras', 'admin'),
    ('licitacao_pedidos', 'licitacoes', 'licitacoes', 'licitacoes'),
    ('crm_estagios_funil', 'admin', 'admin', 'admin'),
    ('veiculos_fipe_marcas', 'admin', 'admin', 'admin'),
    ('veiculos_fipe_modelos', 'admin', 'admin', 'admin'),
    ('veiculos_fipe_sync', 'admin', 'admin', 'admin')
  ) v(t, i, u, d) cross join lateral (values ('incluir', v.i), ('alterar', v.u), ('apagar', v.d)) k(op, quem);
  create temp table base (tab text, op text, linhas bigint, como_admin text, como_comum text) on commit drop;
  create temp table leitura (tab text, papel text, id uuid, antes text) on commit drop;
  antes_regras := pg_temp.regras(tabs);
  foreach t in array tabs loop
    foreach o in array array['incluir', 'alterar', 'apagar'] loop
      insert into base values (t, o, pg_temp.conta(t), pg_temp.tenta(adm, pg_temp.comando(t, o)), pg_temp.tenta(comum, pg_temp.comando(t, o)));
    end loop;
    insert into leitura select t, v.papel, v.id, pg_temp.tenta(v.id, pg_temp.comando(t, 'ler')) from (values ('Admin', adm), ('gerente', ger), ('comum', comum), ('sem a aba', fora), ('inativo', inativo), ('chave pública', null::uuid)) v(papel, id);
  end loop;
  -- a OP cancelada por quem não tem a aba do estoque continua soltando a reserva (gatilho com o poder do dono): o mesmo resultado antes e depois
  select r.opl_id into opt from public.estoque_reservas r join public.oples p on p.id = r.opl_id where r.situacao = 'reservada' and p.excluida_em is null and p.status_geral = 'Aguardando Almox' group by r.opl_id order by count(*) desc limit 1;
  if opt is not null then r1 := pg_temp.faz(crm, format('update public.oples set status_geral = ''Cancelado'' where id = %L', opt), format('select status_geral || '' '' || (select count(*) from public.estoque_reservas where opl_id = p.id and situacao = ''reservada'') from public.oples p where id = %L', opt)); end if;
  execute $aplica$
do $mig$
declare r record; v_i text; v_u text; v_d text;
begin
  for r in
    select * from (values
      ('veiculo_item_materiais',              'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regras',                      'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regra_condicoes',             'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('veiculo_regra_materiais',             'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('item_perguntas',                      'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('item_pergunta_opcoes',                'engenharia pcp',    'engenharia pcp',                           'engenharia pcp'),
      ('cadastro_itens',                      'admin',             'almoxarifado pcp sac',                     'admin'),
      ('chicote_materiais',                   'admin',             'admin',                                    'admin'),
      ('cadastro_produtos',                   'cadastro_produtos', 'cadastro_produtos',                        'cadastro_produtos'),
      ('cadastro_produtos_itens',             'cadastro_produtos', 'cadastro_produtos',                        'cadastro_produtos'),
      ('estoque_categorias',                  'almoxarifado',      'almoxarifado',                             'almoxarifado'),
      ('estoque_reservas',                    'pcp',               'almoxarifado telecom pcp producao fiscal', 'admin'),
      ('almoxarifado_solicitacoes_reposicao', 'almoxarifado',      'pcp',                                      'admin'),
      ('fiscal_itens',                        'fiscal +gerente',   'fiscal +gerente',                          'admin')
    ) as t(tabela, inclui, altera, apaga)
  loop
    -- 'admin' = só o Admin; senão, as abas da lista; '+gerente' = também o perfil de gerente
    select max(x.regra) filter (where x.k = 1), max(x.regra) filter (where x.k = 2), max(x.regra) filter (where x.k = 3) into v_i, v_u, v_d
      from (select k, case when q = 'admin' then '(select public.eh_admin())'
                           else format('(select public.tem_alguma_aba(%L::text[]))', array_remove(string_to_array(q, ' '), '+gerente')) || case when q like '%+gerente%' then ' or (select public.op_eh_gerente())' else '' end end as regra
              from (values (1, r.inclui), (2, r.altera), (3, r.apaga)) v(k, q)) x;
    execute format('drop policy if exists etapa17_logado on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_i on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_u on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_admin_d on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_le on public.%I', r.tabela);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', r.tabela);
    execute format('create policy etapa17_grava_aba_i on public.%I for insert to authenticated with check (%s)', r.tabela, v_i);
    execute format('create policy etapa17_grava_aba_u on public.%I for update to authenticated using (%s) with check (%s)', r.tabela, v_u, v_u);
    execute format('create policy etapa17_grava_aba_d on public.%I for delete to authenticated using (%s)', r.tabela, v_d);
  end loop;
end $mig$;

-- A regra por linha não enxerga coluna: Almoxarifado, PCP e SAC alteram o item, mas só no que as telas deles mudam. O resto (nome, código, unidade, NCM, impostos…) é do Admin.
-- O saldo (estoque_atual, estoque_inacabado) está na lista porque já tem o seu próprio gatilho, com a mensagem dele (cadastro_itens_protege_saldo).
-- Função que roda com o poder do dono (movimento de estoque, aplicar o custo da nota) não passa por aqui: ela mesma confere quem chama.
create or replace function public.cadastro_itens_colunas_do_admin()
returns trigger language plpgsql set search_path to 'public', 'pg_temp' as $function$
declare v_livres text[] := array['controla_estoque', 'estoque_minimo', 'estoque_ideal', 'categoria_estoque_id', 'local_estoque', 'tem_serial', 'atualizado_em', 'estoque_atual', 'estoque_inacabado'];
begin
  if current_user = 'authenticated' and (to_jsonb(new) - v_livres) is distinct from (to_jsonb(old) - v_livres) and not (select public.eh_admin()) then
    raise exception 'Só o Admin altera o cadastro do item. O seu setor muda o controle de estoque, o mínimo, o ideal, a categoria, o endereço e a marca de serial.';
  end if;
  return new;
end;
$function$;
revoke all on function public.cadastro_itens_colunas_do_admin() from public, anon, authenticated;
drop trigger if exists cadastro_itens_colunas_do_admin on public.cadastro_itens;
create trigger cadastro_itens_colunas_do_admin before update on public.cadastro_itens for each row execute function public.cadastro_itens_colunas_do_admin();

-- Juntar dois itens repetidos mexe em onze tabelas com o direito de quem chama, nenhuma tela usa e qualquer pessoa que entrou podia chamar: sai de quem entrou (as sessões de manutenção rodam como dono).
revoke all on function public.unificar_item(uuid, uuid, text, boolean) from public, anon, authenticated;

do $mig$
declare r record; v_i text; v_u text; v_d text;
begin
  for r in
    select * from (values
      ('fiscal_clientes',                  'fiscal +gerente',      'fiscal +gerente',      'admin'),
      ('engenharia_horas_tarefas',         'engenharia',           'engenharia',           'admin'),
      ('engenharia_tarefas_anexos',        'engenharia',           'engenharia',           'engenharia'),
      ('engenharia_desenvolvimento_itens', 'pcp',                  'engenharia',           'admin'),
      ('horas_extras',                     'engenharia',           'engenharia',           'admin'),
      ('op_remessa_complementos',          'almoxarifado telecom', 'almoxarifado telecom', 'admin'),
      ('producao_equipes',                 'producao',             'producao',             'admin'),
      ('tipos_servico_voucher',            'producao',             'producao',             'producao'),
      ('sac_categorias',                   'sac',                  'sac',                  'admin'),
      ('sac_equipamentos',                 'sac',                  'sac',                  'admin'),
      ('sac_tipos_servico',                'sac',                  'sac',                  'admin'),
      ('frota_veiculos',                   'viagens',              'viagens',              'admin'),
      ('frota_manutencoes',                'viagens',              'viagens',              'viagens'),
      ('centro_custo_categorias',          'financeiro compras',   'financeiro compras',   'admin'),
      ('licitacao_pedidos',                'licitacoes',           'licitacoes',           'licitacoes'),
      ('crm_estagios_funil',               'admin',                'admin',                'admin'),
      ('veiculos_fipe_marcas',             'admin',                'admin',                'admin'),
      ('veiculos_fipe_modelos',            'admin',                'admin',                'admin'),
      ('veiculos_fipe_sync',               'admin',                'admin',                'admin')
    ) as t(tabela, inclui, altera, apaga)
  loop
    -- 'admin' = só o Admin; senão, as abas da lista; '+gerente' = também o perfil de gerente
    select max(x.regra) filter (where x.k = 1), max(x.regra) filter (where x.k = 2), max(x.regra) filter (where x.k = 3) into v_i, v_u, v_d
      from (select k, case when q = 'admin' then '(select public.eh_admin())'
                           else format('(select public.tem_alguma_aba(%L::text[]))', array_remove(string_to_array(q, ' '), '+gerente')) || case when q like '%+gerente%' then ' or (select public.op_eh_gerente())' else '' end end as regra
              from (values (1, r.inclui), (2, r.altera), (3, r.apaga)) v(k, q)) x;
    execute format('drop policy if exists etapa17_logado on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_i on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_logado_u on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_admin_d on public.%I', r.tabela);
    execute format('drop policy if exists etapa17_le on public.%I', r.tabela);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', r.tabela);
    execute format('create policy etapa17_grava_aba_i on public.%I for insert to authenticated with check (%s)', r.tabela, v_i);
    execute format('create policy etapa17_grava_aba_u on public.%I for update to authenticated using (%s) with check (%s)', r.tabela, v_u, v_u);
    execute format('create policy etapa17_grava_aba_d on public.%I for delete to authenticated using (%s)', r.tabela, v_d);
  end loop;
end $mig$;
$aplica$;
  for x in select * from leitura loop
    testes := testes + 1; got := pg_temp.tenta(x.id, pg_temp.comando(x.tab, 'ler'));
    if got is distinct from x.antes then falhas := falhas + 1; achados := achados || E'\n  LER ' || x.tab || ' / ' || x.papel || ': antes ' || x.antes || ', depois ' || got; end if;
  end loop;
  for u in select * from gente where ativo loop
    pessoas := pessoas + 1;
    for g in select r.*, b.linhas, b.como_admin from regra r join base b using (tab, op) where b.linhas > 0 loop
      pode := u.perfil = 'Admin' or (g.abas is not null and (jsonb_array_length(u.abas) = 0 or u.abas ?| g.abas)) or (g.gerente and u.perfil ilike 'gerente%');
      esp := case when pode then g.como_admin when g.op = 'incluir' then 'ERRO 42501' else 'ok:0' end;
      testes := testes + 1; got := pg_temp.tenta(u.auth_id, pg_temp.comando(g.tab, g.op));
      if not pode then barradas := barradas + 1; end if;
      if got is distinct from esp then falhas := falhas + 1; achados := achados || E'\n  ' || g.tab || ' ' || g.op || ' / ' || u.perfil || ' (pode: ' || pode || ') veio ' || got || ', esperava ' || esp; end if;
    end loop;
  end loop;
  -- quem está inativo e a chave pública não gravam nada
  for g in select r.tab, r.op, b.linhas from regra r join base b using (tab, op) where b.linhas > 0 loop
    for x in select * from (values ('inativo', inativo), ('chave pública', null::uuid)) v(papel, id) loop
      testes := testes + 1; got := pg_temp.tenta(x.id, pg_temp.comando(g.tab, g.op));
      if got not in ('ok:0', 'ERRO 42501') then falhas := falhas + 1; achados := achados || E'\n  ' || g.tab || ' ' || g.op || ' / ' || x.papel || ' veio ' || got; end if;
    end loop;
  end loop;
  select count(*) into fechadas from base b join regra r using (tab, op) where b.linhas > 0 and b.como_comum = b.como_admin and not exists (select 1 from gente z where z.auth_id = comum and (z.abas ?| coalesce(r.abas, array[]::text[])));
  select string_agg(distinct tab, ', ') into vazias from base where linhas = 0;
  begin
  if opt is null then achados := achados || E'\n  aviso: nenhuma OP com reserva aberta para provar o cancelamento';
  else
    testes := testes + 1; r2 := pg_temp.faz(crm, format('update public.oples set status_geral = ''Cancelado'' where id = %L', opt), format('select status_geral || '' '' || (select count(*) from public.estoque_reservas where opl_id = p.id and situacao = ''reservada'') from public.oples p where id = %L', opt));
    if r1 is distinct from r2 or r2 is distinct from 'Cancelado 0' then falhas := falhas + 1; achados := achados || E'\n  cancelar a OP e soltar a reserva: antes ' || coalesce(r1, 'nulo') || ', depois ' || coalesce(r2, 'nulo'); end if;
  end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 1: ' || sqlerrm; end;
  begin
  -- as colunas do cadastro de itens: cada um muda o que a tela dele muda, e só o Admin muda o resto
  select id into it from public.cadastro_itens where coalesce(ativo, false) and coalesce(controla_estoque, false) and codigo is not null order by codigo limit 1;
  for x in select * from (values
      ('Almoxarifado, mínimo, endereço e serial', alm, null::text, 'estoque_minimo = 7, estoque_ideal = 9, local_estoque = ''ZZ-99'', tem_serial = true, controla_estoque = true', true),
      ('PCP, serial', pcp, null, 'local_estoque = ''ZZ-99'', tem_serial = true', true),
      ('SAC, serial', sac, null, 'local_estoque = ''ZZ-99'', tem_serial = true', true),
      ('Admin, nome e unidade', adm, null, 'local_estoque = ''ZZ-99'', nome = ''ZZTESTE'', unidade = ''ZZ''', true),
      ('Almoxarifado, nome', alm, null, 'local_estoque = ''ZZ-99'', nome = ''ZZTESTE''', false),
      ('PCP, unidade', pcp, null, 'local_estoque = ''ZZ-99'', unidade = ''ZZ''', false),
      ('SAC, desativar', sac, null, 'local_estoque = ''ZZ-99'', ativo = false', false),
      ('Admin vendo como o Almoxarifado, nome', adm, 'zzteste-6c', 'local_estoque = ''ZZ-99'', nome = ''ZZTESTE''', false),
      ('sem a aba, serial', fora, null, 'local_estoque = ''ZZ-99'', tem_serial = true', null)) v(caso, id, sid, muda, vale) loop
    testes := testes + 1; got := pg_temp.faz(x.id, format('update public.cadastro_itens set %s where id = %L', x.muda, it), format('select coalesce(local_estoque, ''-'') from public.cadastro_itens where id = %L', it), x.sid);
    if (case when x.vale then got is distinct from 'ZZ-99' when x.vale is null then got = 'ZZ-99' or got like 'ERRO%' else got not like 'ERRO P0001 Só o Admin%' end) then falhas := falhas + 1; achados := achados || E'\n  item: ' || x.caso || ' veio ' || got; end if;
  end loop;
  testes := testes + 1; got := pg_temp.faz(alm, format('update public.cadastro_itens set estoque_atual = 999 where id = %L', it), 'select ''passou''');   -- o saldo segue com o gatilho e a mensagem dele
  if got not like 'ERRO P0001 O saldo do estoque%' then falhas := falhas + 1; achados := achados || E'\n  saldo direto no cadastro veio ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 2: ' || sqlerrm; end;
  begin
  -- a carga de saldo por planilha, com o crachá do Almoxarifado (a função roda com o direito dele)
  testes := testes + 1; got := pg_temp.faz(alm, format('do $c$ declare r jsonb; begin r := public.estoque_carregar_saldo(%L::jsonb); if r ? ''erro'' then raise exception ''%%'', r->>''erro''; end if; end $c$', (select jsonb_build_array(jsonb_build_object('item_id', id, 'quantidade', coalesce(estoque_atual, 0), 'saldo_visto', coalesce(estoque_atual, 0), 'local', 'ZZ-98')) from public.cadastro_itens where id = it)), format('select local_estoque from public.cadastro_itens where id = %L', it));
  if got is distinct from 'ZZ-98' then falhas := falhas + 1; achados := achados || E'\n  carga de saldo pelo Almoxarifado veio ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 3: ' || sqlerrm; end;
  begin
  -- gravar uma regra do carro (a função grava em três tabelas e apaga a antiga com o direito de quem chama)
  select r.id into rg from public.veiculo_regras r where exists (select 1 from public.veiculo_regra_condicoes c where c.regra_id = r.id) and exists (select 1 from public.veiculo_regra_materiais m where m.regra_id = r.id) order by r.id limit 1;
  select format('do $c$ begin perform public.estrutura_gravar_regra(%L, ''ZZTESTE'', 0, %L::jsonb, %L::jsonb, ''ZZ'', %L); end $c$', r.veiculo_id,
      (select jsonb_agg(jsonb_build_object('tipo', c.tipo, 'opcao_id', c.opcao_id, 'item_id', c.item_id, 'pergunta_id', c.pergunta_id, 'valor_numerico', c.valor_numerico)) from public.veiculo_regra_condicoes c where c.regra_id = r.id),
      (select jsonb_agg(jsonb_build_object('material_item_id', m.material_item_id, 'quantidade', m.quantidade, 'acao', m.acao)) from public.veiculo_regra_materiais m where m.regra_id = r.id), r.id) into cmd from public.veiculo_regras r where r.id = rg;
  for x in select * from (values ('Engenharia', eng, true), ('PCP', pcp, true), ('Admin', adm, true), ('sem a aba', fora, false)) v(caso, id, vale) loop
    testes := testes + 1; got := pg_temp.faz(x.id, cmd, format('select (select count(*) from public.veiculo_regras where nome = ''ZZTESTE'') || '' nova, '' || (select count(*) from public.veiculo_regras where id = %L) || '' antiga''', rg));
    if (case when x.vale then got is distinct from '1 nova, 0 antiga' else got not like 'ERRO 42501%' end) then falhas := falhas + 1; achados := achados || E'\n  gravar regra do carro, ' || x.caso || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 4: ' || sqlerrm; end;
  begin
  -- juntar item repetido sai de quem entrou, inclusive do Admin (só a manutenção chama)
  for x in select * from (values ('Admin', adm), ('sem a aba', fora), ('chave pública', null::uuid)) v(caso, id) loop
    testes := testes + 1; got := pg_temp.tenta(x.id, format('select count(public.unificar_item(%L, %L, ''zz'', false)::text)', it, it));
    if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  unificar_item, ' || x.caso || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 5: ' || sqlerrm; end;
  begin
  -- o pedido de desenvolvimento do PCP grava os itens com o direito de quem chama
  if exists (select 1 from pg_attrdef d where d.adrelid = 'public.engenharia_desenvolvimento'::regclass and pg_get_expr(d.adbin, d.adrelid) ilike '%nextval%')
     or exists (select 1 from pg_trigger gt join pg_proc p on p.oid = gt.tgfoid where gt.tgrelid = 'public.engenharia_desenvolvimento'::regclass and not gt.tgisinternal and p.prosrc ilike '%nextval%') then
    achados := achados || E'\n  aviso: pedido de desenvolvimento não ensaiado (consumiria numeração)';
  else
    cmd := 'do $c$ begin perform public.pcp_pedir_desenvolvimento(''{"titulo":"ZZTESTE 6c","criado_por_nome":"ZZTESTE"}''::jsonb, ''[{"tipo":"suporte","descricao":"ZZTESTE"}]''::jsonb, ''[]''::jsonb); end $c$';
    select format('do $c$ begin perform public.pcp_pedir_desenvolvimento(''{"titulo":"ZZTESTE 6c","criado_por_nome":"ZZTESTE"}''::jsonb, %L::jsonb, ''[]''::jsonb); end $c$', jsonb_build_array(jsonb_build_object('tipo', i.tipo, 'descricao', 'ZZTESTE'))) into got from public.engenharia_desenvolvimento_itens i limit 1;
    cmd := coalesce(got, cmd);
    for x in select * from (values ('PCP', pcp, true), ('Admin', adm, true), ('sem a aba', fora, false)) v(caso, id, vale) loop
      testes := testes + 1; got := pg_temp.faz(x.id, cmd, 'select count(*)::text from public.engenharia_desenvolvimento_itens where descricao = ''ZZTESTE''');
      if (case when x.vale then got is distinct from '1' else got not like 'ERRO 42501%' end) then falhas := falhas + 1; achados := achados || E'\n  pedido de desenvolvimento, ' || x.caso || ': ' || got; end if;
    end loop;
  end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 6: ' || sqlerrm; end;
  begin
  -- "Ver como": o Admin vendo uma pessoa sem a aba não grava no lugar dela
  testes := testes + 1; got := pg_temp.tenta(adm, pg_temp.comando('sac_categorias', 'alterar'), 'zzteste-6c-f');
  if got <> 'ok:0' then falhas := falhas + 1; achados := achados || E'\n  vendo como pessoa sem a aba SAC: ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou na parte 7: ' || sqlerrm; end;
  -- função que grava nestas tabelas com o direito de quem chama: só as conhecidas; gatilho, nenhum (falharia calado para quem não tem a aba)
  testes := testes + 2;
  select string_agg(distinct p.proname, ', ' order by p.proname) into got from pg_proc p join unnest(tabs) z(t) on p.prosrc ~* ('(insert\s+into|update|delete\s+from)\s+(only\s+)?(public\.)?' || z.t || '\M')
    where p.pronamespace = 'public'::regnamespace and not p.prosecdef and p.prorettype <> 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute');
  if got is distinct from 'estoque_baixar_kit, estoque_carregar_saldo, estrutura_copiar_item, estrutura_copiar_regras, estrutura_gravar_regra, pcp_pedir_desenvolvimento' then falhas := falhas + 1; achados := achados || E'\n  funções com o direito de quem chama: ' || coalesce(got, 'nenhuma'); end if;
  select string_agg(distinct p.proname, ', ' order by p.proname) into got from pg_proc p join unnest(tabs) z(t) on p.prosrc ~* ('(insert\s+into|update|delete\s+from)\s+(only\s+)?(public\.)?' || z.t || '\M')
    where p.pronamespace = 'public'::regnamespace and not p.prosecdef and p.prorettype = 'trigger'::regtype;
  if got is not null then falhas := falhas + 1; achados := achados || E'\n  gatilho que grava aqui com o direito de quem chama: ' || got; end if;
  -- o texto das regras: quatro por tabela, sem a antiga e sem função solta
  testes := testes + 1;
  select string_agg(z.t, ', ') into got from unnest(tabs) z(t) where (select count(*) from pg_policies where schemaname = 'public' and tablename = z.t) <> 4
    or exists (select 1 from pg_policies where schemaname = 'public' and tablename = z.t and (policyname not in ('etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d')
      or regexp_replace(coalesce(qual, '') || coalesce(with_check, ''), 'SELECT (public\.)?(esta_logado|eh_admin|tem_alguma_aba|op_eh_gerente)\(', '', 'g') ~ '(esta_logado|eh_admin|tem_alguma_aba|op_eh_gerente)\('));
  if got is not null then falhas := falhas + 1; achados := achados || E'\n  regra fora do esperado em ' || got; end if;
  execute $desfaz$
do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array[
    'engenharia_tarefas_anexos', 'tipos_servico_voucher', 'frota_manutencoes', 'licitacao_pedidos']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array[
    'fiscal_clientes', 'engenharia_horas_tarefas', 'engenharia_desenvolvimento_itens', 'horas_extras', 'op_remessa_complementos',
    'producao_equipes', 'sac_categorias', 'sac_equipamentos', 'sac_tipos_servico', 'frota_veiculos',
    'centro_custo_categorias', 'crm_estagios_funil', 'veiculos_fipe_marcas', 'veiculos_fipe_modelos', 'veiculos_fipe_sync']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;

do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array[
    'veiculo_item_materiais', 'veiculo_regras', 'veiculo_regra_condicoes', 'veiculo_regra_materiais', 'item_perguntas',
    'item_pergunta_opcoes', 'cadastro_itens', 'chicote_materiais', 'cadastro_produtos', 'cadastro_produtos_itens',
    'estoque_categorias']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array[
    'estoque_reservas', 'almoxarifado_solicitacoes_reposicao', 'fiscal_itens']::text[] loop
    foreach p in array array['etapa17_le', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop execute format('drop policy if exists %I on public.%I', p, t); end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;

drop trigger if exists cadastro_itens_colunas_do_admin on public.cadastro_itens;
drop function if exists public.cadastro_itens_colunas_do_admin();
grant execute on function public.unificar_item(uuid, uuid, text, boolean) to authenticated;
$desfaz$;
  testes := testes + 1;
  if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  a reversão não devolveu as mesmas regras'; end if;
  raise exception E'ENSAIO DA ONDA 6c (tudo desfeito): % pessoas, % conferências, % falhas; % recusas conferidas; % ações que a pessoa comum fazia e deixa de fazer; sem linha para provar (vale o texto da regra): %; % s %', pessoas, testes, falhas, barradas, fechadas, coalesce(vazias, 'nenhuma'), round(extract(epoch from clock_timestamp() - t0)::numeric, 1), left(achados, 6000);
end
$ensaio$;
