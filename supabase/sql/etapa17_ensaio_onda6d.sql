-- ENSAIO da onda 6d (25/12/2026): aplica a mudança dentro de um bloco que termina em erro de propósito (NADA fica gravado) e confere com o crachá simulado de TODAS as pessoas ativas
--   e, na conta de teste, com CADA ABA SOZINHA (pessoa de verdade tem muitas abas juntas, e isso esconderia uma aba faltando na lista).
-- Para cada tabela e cada ação (ler, incluir, alterar, apagar): quem tem a aba da linha tem o mesmo resultado que o Admin tinha antes; quem não tem não lê nada, é recusado ao incluir e não alcança linha ao alterar
--   ou apagar. A conta de quem pode é refeita aqui, direto do cadastro de usuários, sem usar as funções das regras. As quatro tabelas vazias ganham uma linha inventada, que some no fim.
-- Confere também a Menção respondida, a mudança de etapa do card, as últimas visualizadas, o Calendário, o portal, o "Ver como", o texto das regras, o tempo de leitura e a reversão.
-- Cole o arquivo todo no SQL do banco; a mensagem de erro final é o resultado. Só fora do horário (as tabelas ficam travadas até o fim). Os blocos $aplica$ e $desfaz$ são os arquivos da onda, sem os cabeçalhos.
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
    m := 'ok:' || coalesce(n, 0);
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate; end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
-- faz a ação com o crachá da pessoa e olha o resultado com o poder do dono; tudo se desfaz
create function pg_temp.faz(p_uid uuid, p_acao text, p_ver text) returns text language plpgsql as $f$
declare m text;
begin
  perform pg_temp.entra(p_uid, null);
  begin
    execute p_acao; reset role; execute p_ver into m; m := coalesce(m, 'nulo');
    raise exception 'desfaz';
  exception when others then if sqlerrm <> 'desfaz' then m := 'ERRO ' || sqlstate || ' ' || left(sqlerrm, 70); end if; end;
  reset role; perform set_config('request.jwt.claims', '', true);
  return m;
end $f$;
create function pg_temp.regras(p text[]) returns text language sql as $f$
  select string_agg(concat_ws('|', tablename, policyname, permissive, cmd, roles::text, qual, with_check), E'\n' order by tablename, policyname) from pg_policies where schemaname = 'public' and tablename = any(p) $f$;
-- monta o comando com o poder do dono (a linha certa, pelo endereço dela), para quem não lê a tabela também ser testado de verdade
create function pg_temp.comando(p_tab text, p_op text) returns text language plpgsql as $f$
declare cols text; c text; j jsonb; e text;
begin
  select string_agg(quote_ident(attname), ', ' order by attnum), (array_agg(quote_ident(attname) order by attnum))[1] into cols, c from pg_attribute where attrelid = ('public.' || quote_ident(p_tab))::regclass and attnum > 0 and not attisdropped and attgenerated = '';
  if p_op = 'ler' then return format('select count(*) from public.%I', p_tab); end if;
  execute format('select to_jsonb(t), ctid::text from public.%I t %s limit 1', p_tab, case p_tab when 'crm_historico' then 'where tipo = ''conversao_op''' when 'licitacao_documentos' then 'where categoria <> ''andamento''' else '' end) into j, e;
  if j ? 'pin_acesso' then j := j || jsonb_build_object('pin_acesso', '000000', 'portal_token', gen_random_uuid()); end if;   -- o código e a senha reais do portal não entram no comando
  return case p_op when 'incluir' then format('insert into public.%I (%s) select %s from jsonb_populate_record(null::public.%I, %L::jsonb)', p_tab, cols, cols, p_tab, j)
    when 'alterar' then format('update public.%I set %s = %s where ctid = %L::tid', p_tab, c, c, e) else format('delete from public.%I where ctid = %L::tid', p_tab, e) end;
end $f$;

do $ensaio$
declare tabs text[] := array['crm_historico', 'licitacao_documentos', 'crm_vendas', 'cotacoes_propostas', 'cotacoes_precos_ordens_compra', 'registro_leituras', 'financeiro_tarefas', 'centros_custo_alertas', 'centro_custo_fechamentos', 'veiculos_nfc', 'servicos_executados_nfc', 'chamados_suporte', 'vouchers_servico', 'mkt_intervencoes', 'mkt_pedidos_registro', 'visualizacoes_recentes'];
  achados text := ''; testes int := 0; falhas int := 0; pessoas int := 0; barradas int := 0; antes_regras text; t text; o text; got text; esp text; cmd text; nome_outro text; x record; u record; g record; pode boolean; n bigint; i int;
  adm uuid; crm uuid; fora uuid; zz uuid; inativo uuid; card uuid; outro uuid; lic uuid; t0 timestamptz := clock_timestamp(); t1 timestamptz; tempos text := '';
begin
  set local lock_timeout = '3s'; set local statement_timeout = '110s';
  create temp table gente on commit drop as select auth_id, perfil, coalesce(abas_permitidas, '[]'::jsonb) abas, coalesce(ativo, false) ativo, email ilike 'zzteste%' teste, nome from public.auth_usuarios where auth_id is not null;
  select auth_id into adm from gente where ativo and perfil = 'Admin' order by nome limit 1;
  select auth_id into zz from gente where ativo and teste limit 1;
  select auth_id into inativo from gente where not ativo limit 1;
  select auth_id into crm from gente where ativo and not teste and perfil <> 'Admin' and abas ? 'crm' order by jsonb_array_length(abas), nome limit 1;
  select auth_id into fora from gente where ativo and not teste and perfil <> 'Admin' and jsonb_array_length(abas) > 0 and not abas ?| array['compras', 'cotacoes', 'crm', 'financeiro', 'formacao_precos', 'licitacoes', 'marketing', 'nfc', 'producao', 'sac', 'telecom'] order by nome limit 1;
  select c.id, y.id, y.nome into card, outro, nome_outro from public.crm_oportunidades c join public.crm_estagios_funil s on s.id = c.estagio_id join public.crm_estagios_funil y on y.tipo = 'lead' where s.tipo in ('estimativa', 'enviado') order by c.id limit 1;
  select id into lic from public.licitacoes order by id limit 1;
  if adm is null or zz is null or crm is null or fora is null or card is null or lic is null then raise exception 'ENSAIO: faltou alguém ou algum registro (%, %, %, %, %, %)', adm is null, zz is null, crm is null, fora is null, card is null, lic is null; end if;
  insert into public.ver_como_sessoes (session_id, admin_auth_id, como_auth_id, expira_em) values ('zzteste-6d', adm, fora, now() + interval '1 hour');
  -- uma linha inventada em cada tabela vazia (some no fim)
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  if not exists (select 1 from public.centro_custo_fechamentos) then insert into public.centro_custo_fechamentos (ano, mes) values (2099, 1); end if;
  if not exists (select 1 from public.centros_custo_alertas) then insert into public.centros_custo_alertas (centro_id, ano, mes, faixa) select id, 2099, 1, 80 from public.centros_custo order by id limit 1; end if;
  if not exists (select 1 from public.servicos_executados_nfc) then insert into public.servicos_executados_nfc (veiculo_id, item_servico) select id, 'ZZTESTE' from public.veiculos_nfc limit 1; end if;
  if not exists (select 1 from public.cotacoes_precos_ordens_compra) then insert into public.cotacoes_precos_ordens_compra (raiz_id, pedido_id) select (select id from public.cotacoes_precos order by id limit 1), (select id from public.pcp_pedidos_compra order by id limit 1); end if;
  perform set_config('request.jwt.claims', '', true);
  create temp table regra (tab text, op text, abas text[], todos boolean) on commit drop;
  insert into regra select v.t, k.op, case when k.quem in ('admin', 'todos') then null else string_to_array(k.quem, ' ') end, k.quem = 'todos' from (values   -- tabela, quem lê, inclui, altera, apaga
    ('crm_historico', 'crm licitacoes telecom', 'crm licitacoes telecom', 'crm telecom', 'admin'),
    ('licitacao_documentos', 'crm licitacoes telecom', 'crm licitacoes', 'licitacoes', 'crm licitacoes'),
    ('crm_vendas', 'crm', 'crm', 'crm', 'admin'),
    ('cotacoes_propostas', 'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes', 'admin'),
    ('cotacoes_precos_ordens_compra', 'compras telecom crm licitacoes formacao_precos', 'telecom crm licitacoes formacao_precos', 'admin', 'telecom crm licitacoes formacao_precos'),
    ('registro_leituras', 'licitacoes', 'licitacoes', 'licitacoes', 'admin'),
    ('financeiro_tarefas', 'financeiro', 'financeiro', 'financeiro', 'financeiro'),
    ('centros_custo_alertas', 'financeiro', 'financeiro', 'financeiro', 'admin'),
    ('centro_custo_fechamentos', 'todos', 'financeiro', 'financeiro', 'admin'),
    ('veiculos_nfc', 'nfc', 'nfc', 'nfc', 'nfc'),
    ('servicos_executados_nfc', 'nfc', 'nfc', 'admin', 'nfc'),
    ('chamados_suporte', 'nfc sac', 'admin', 'sac', 'nfc'),
    ('vouchers_servico', 'producao', 'producao', 'admin', 'producao'),
    ('mkt_intervencoes', 'marketing', 'marketing', 'admin', 'admin'),
    ('mkt_pedidos_registro', 'marketing', 'marketing', 'marketing', 'admin')
  ) v(t, l, i, u, d) cross join lateral (values ('ler', v.l), ('incluir', v.i), ('alterar', v.u), ('apagar', v.d)) k(op, quem);
  create temp table base (tab text, op text, cmd text, como_admin text) on commit drop;
  insert into base select r.tab, r.op, pg_temp.comando(r.tab, r.op), null from regra r;
  update base set como_admin = pg_temp.tenta(adm, base.cmd);
  create temp table funcoes (caso text, id uuid, cmd text, antes text) on commit drop;
  insert into funcoes select 'Calendário, ' || v.c, v.id, 'select count(*) from public.calendario_eventos(date ''2026-12-01'', date ''2027-01-31'', true, null)', null from (values ('Admin', adm), ('sem a aba', fora), ('CRM', crm)) v(c, id);
  insert into funcoes select 'portal, veículo pelo chassi, chave pública', null, format('select count(*) from (select public.nfc_veiculo_por_chassi(%L)::text z) y where z is not null', chassi), null from public.veiculos_nfc limit 1;
  update funcoes set antes = pg_temp.tenta(funcoes.id, funcoes.cmd);
  foreach t in array array['crm_historico', 'licitacao_documentos'] loop
    perform pg_temp.entra(crm, null); execute format('select count(*) from public.%I', t); t1 := clock_timestamp(); execute format('select length(json_agg(z)::text) from public.%I z', t) into n; tempos := tempos || t || ' antes ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
  end loop;
  antes_regras := pg_temp.regras(tabs);
  execute $aplica$
do $mig$
declare r record; p text; v text[];
begin
  for r in
    select * from (values
      ('crm_historico',                 'crm licitacoes telecom',                          'crm licitacoes telecom',                          'crm telecom', 'admin',                                  'tipo = ''observacao'''),
      ('licitacao_documentos',          'crm licitacoes telecom',                          'crm licitacoes',                                  'licitacoes',  'crm licitacoes',                         'categoria = ''andamento'''),
      ('crm_vendas',                    'crm',                                             'crm',                                             'crm',         'admin',                                  ''),
      ('cotacoes_propostas',            'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes telecom crm licitacoes formacao_precos', 'cotacoes',    'admin',                                  ''),
      ('cotacoes_precos_ordens_compra', 'compras telecom crm licitacoes formacao_precos',  'telecom crm licitacoes formacao_precos',          'admin',       'telecom crm licitacoes formacao_precos', ''),
      ('registro_leituras',             'licitacoes',                                      'licitacoes',                                      'licitacoes',  'admin',                                  ''),
      ('financeiro_tarefas',            'financeiro',                                      'financeiro',                                      'financeiro',  'financeiro',                             ''),
      ('centros_custo_alertas',         'financeiro',                                      'financeiro',                                      'financeiro',  'admin',                                  ''),
      ('centro_custo_fechamentos',      'todos',                                           'financeiro',                                      'financeiro',  'admin',                                  ''),
      ('veiculos_nfc',                  'nfc',                                             'nfc',                                             'nfc',         'nfc',                                    ''),
      ('servicos_executados_nfc',       'nfc',                                             'nfc',                                             'admin',       'nfc',                                    ''),
      ('chamados_suporte',              'nfc sac',                                         'admin',                                           'sac',         'nfc',                                    ''),
      ('vouchers_servico',              'producao',                                        'producao',                                        'admin',       'producao',                               ''),
      ('mkt_intervencoes',              'marketing',                                       'marketing',                                       'admin',       'admin',                                  ''),
      ('mkt_pedidos_registro',          'marketing',                                       'marketing',                                       'marketing',   'admin',                                  '')
    ) as t(tabela, le, inclui, altera, apaga, qualquer_um_inclui)
  loop
    -- 'admin' = só o Admin; 'todos' = quem entrou; senão, as abas da lista
    select array_agg(case q when 'admin' then '(select public.eh_admin())' when 'todos' then '(select public.esta_logado())'
                            else format('(select public.tem_alguma_aba(%L::text[]))', string_to_array(q, ' ')) end order by k) into v
      from unnest(array[r.le, r.inclui, r.altera, r.apaga]) with ordinality x(q, k);
    if r.qualquer_um_inclui <> '' then v[2] := v[2] || format(' or ((select public.esta_logado()) and %s)', r.qualquer_um_inclui); end if;
    foreach p in array array['etapa17_logado', 'etapa17_logado_i', 'etapa17_logado_u', 'etapa17_admin_d', 'etapa17_le',
      'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d'] loop
      execute format('drop policy if exists %I on public.%I', p, r.tabela);
    end loop;
    execute format('create policy %I on public.%I for select to authenticated using (%s)', case when r.le = 'todos' then 'etapa17_le' else 'etapa17_le_aba' end, r.tabela, v[1]);
    execute format('create policy etapa17_grava_aba_i on public.%I for insert to authenticated with check (%s)', r.tabela, v[2]);
    execute format('create policy etapa17_grava_aba_u on public.%I for update to authenticated using (%s) with check (%s)', r.tabela, v[3], v[3]);
    execute format('create policy etapa17_grava_aba_d on public.%I for delete to authenticated using (%s)', r.tabela, v[4]);
  end loop;
end $mig$;

-- "Últimas visualizadas" (CRM e Licitações) é de cada pessoa: ela lê e grava só o que ela mesma abriu
drop policy if exists etapa17_le on public.visualizacoes_recentes;
drop policy if exists etapa17_logado_i on public.visualizacoes_recentes;
drop policy if exists etapa17_logado_u on public.visualizacoes_recentes;
create policy etapa17_proprio_le on public.visualizacoes_recentes for select to authenticated using (usuario_id = (select public.usuario_atual_id()));
create policy etapa17_proprio_i on public.visualizacoes_recentes for insert to authenticated with check (usuario_id = (select public.usuario_atual_id()));
create policy etapa17_proprio_u on public.visualizacoes_recentes for update to authenticated using (usuario_id = (select public.usuario_atual_id())) with check (usuario_id = (select public.usuario_atual_id()));
$aplica$;
  foreach t in array array['crm_historico', 'licitacao_documentos'] loop
    perform pg_temp.entra(crm, null); execute format('select count(*) from public.%I', t); t1 := clock_timestamp(); execute format('select length(json_agg(z)::text) from public.%I z', t) into n; tempos := tempos || t || ' depois ' || round(extract(epoch from clock_timestamp() - t1) * 1000) || ' ms; '; reset role; perform set_config('request.jwt.claims', '', true);
  end loop;
  for u in select auth_id, perfil, abas, false simula, 0 ord from gente where ativo
     union all select zz, 'só a aba ' || a, jsonb_build_array(a), true, 1 from unnest(array['compras', 'cotacoes', 'crm', 'financeiro', 'formacao_precos', 'licitacoes', 'marketing', 'nfc', 'producao', 'sac', 'telecom', 'almoxarifado']) a order by 5, 2 loop
    pessoas := pessoas + 1;
    if u.simula then update public.auth_usuarios set abas_permitidas = u.abas where auth_id = zz; end if;
    for g in select r.*, b.cmd, b.como_admin from regra r join base b using (tab, op) loop
      pode := u.perfil = 'Admin' or g.todos or (g.abas is not null and (jsonb_array_length(u.abas) = 0 or u.abas ?| g.abas));
      esp := case when pode then g.como_admin when g.op = 'incluir' then 'ERRO 42501' else 'ok:0' end;
      if g.tab = 'centro_custo_fechamentos' and g.op = 'incluir' and u.perfil <> 'Admin' and u.perfil not ilike 'gerente%' then esp := 'ERRO FM010'; end if;   -- o gatilho dela responde antes: fechar o mês é do Admin e dos gerentes
      if not pode then barradas := barradas + 1; end if;
      testes := testes + 1; got := pg_temp.tenta(u.auth_id, g.cmd);
      if got is distinct from esp then falhas := falhas + 1; achados := achados || E'\n  ' || g.tab || ' ' || g.op || ' / ' || u.perfil || ' (pode: ' || pode || ') veio ' || got || ', esperava ' || esp; end if;
    end loop;
  end loop;
  -- quem está inativo e a chave pública não alcançam nada
  for g in select * from base loop
    for x in select * from (values ('inativo', inativo), ('chave pública', null::uuid)) v(papel, id) loop
      testes := testes + 1; got := pg_temp.tenta(x.id, g.cmd);
      if got not in ('ok:0', 'ERRO 42501', 'ERRO FM010') then falhas := falhas + 1; achados := achados || E'\n  ' || g.tab || ' ' || g.op || ' / ' || x.papel || ' veio ' || got; end if;
    end loop;
  end loop;
  begin
  -- [observação e andamento] qualquer pessoa que entrou ainda responde a uma Menção (e a Logística anota o frete entregue), sem ler o resto
  for u in select * from gente where ativo loop
    testes := testes + 2;
    got := pg_temp.tenta(u.auth_id, format('insert into public.crm_historico (oportunidade_id, tipo, texto, usuario_nome) values (%L, ''observacao'', ''ZZTESTE'', ''ZZTESTE'')', card));
    if got <> 'ok:1' then falhas := falhas + 1; achados := achados || E'\n  responder Menção no card / ' || u.perfil || ': ' || got; end if;
    got := pg_temp.tenta(u.auth_id, format('insert into public.licitacao_documentos (licitacao_id, categoria, nome, conteudo, criado_por, criado_por_nome) values (%L, ''andamento'', ''Andamento'', ''ZZTESTE'', ''zz'', ''ZZTESTE'')', lic));
    if got <> 'ok:1' then falhas := falhas + 1; achados := achados || E'\n  andamento da licitação / ' || u.perfil || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em observação e andamento: ' || sqlerrm; end;
  begin
  -- [mudança de etapa] o card muda de etapa e a segunda linha se junta à primeira, com o CRM e com o Telecom sozinhos; quem não tem a aba não escreve mudança de etapa
  for x in select * from (values ('CRM', 'crm', '1 linha, 1 com o texto'), ('Telecom', 'telecom', '1 linha, 1 com o texto')) v(caso, aba, espera) loop
    update public.auth_usuarios set abas_permitidas = jsonb_build_array(x.aba) where auth_id = zz;
    testes := testes + 1;
    got := pg_temp.faz(zz, format('do $c$ begin update public.crm_oportunidades set estagio_id = %L where id = %L; insert into public.crm_historico (oportunidade_id, tipo, estagio_novo, conteudo, usuario_nome) values (%L, ''status_change'', %L, ''ZZTESTE 6d'', ''ZZTESTE''); end $c$', outro, card, card, nome_outro),
      format('select count(*) || '' linha, '' || count(*) filter (where conteudo = ''ZZTESTE 6d'' and estagio_anterior is not null) || '' com o texto'' from public.crm_historico where oportunidade_id = %L and criado_em >= now()', card));
    if got is distinct from x.espera then falhas := falhas + 1; achados := achados || E'\n  mudança de etapa, ' || x.caso || ': ' || got; end if;
  end loop;
  testes := testes + 1; got := pg_temp.tenta(fora, format('insert into public.crm_historico (oportunidade_id, tipo, estagio_novo, conteudo, usuario_nome) values (%L, ''status_change'', %L, ''ZZTESTE'', ''ZZTESTE'')', card, nome_outro));
  if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  mudança de etapa escrita por quem não tem a aba: ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em mudança de etapa: ' || sqlerrm; end;
  begin
  -- [últimas visualizadas] cada pessoa lê, inclui e renova só o que é dela, do jeito que a tela grava
  for u in select gt.*, a.id pid from gente gt join public.auth_usuarios a on a.auth_id = gt.auth_id where gt.ativo loop
    testes := testes + 5;
    execute 'select count(*) from public.visualizacoes_recentes where usuario_id = $1' into n using u.pid;
    got := pg_temp.tenta(u.auth_id, 'select count(*) from public.visualizacoes_recentes'); if got <> 'ok:' || n then falhas := falhas + 1; achados := achados || E'\n  visualizadas, ler / ' || u.perfil || ': ' || got || ', esperava ' || n; end if;
    cmd := 'insert into public.visualizacoes_recentes (usuario_id, tipo, registro_id, visualizado_em) values (%L, ''crm'', %L, now()) on conflict (usuario_id, tipo, registro_id) do update set visualizado_em = excluded.visualizado_em';
    got := pg_temp.tenta(u.auth_id, format(cmd, u.pid, card)); if got <> 'ok:1' then falhas := falhas + 1; achados := achados || E'\n  visualizadas, abrir um card / ' || u.perfil || ': ' || got; end if;
    got := pg_temp.tenta(u.auth_id, format('do $c$ begin ' || cmd || '; ' || cmd || '; end $c$', u.pid, card, u.pid, card)); if got not like 'ok:%' then falhas := falhas + 1; achados := achados || E'\n  visualizadas, abrir de novo / ' || u.perfil || ': ' || got; end if;
    got := pg_temp.tenta(u.auth_id, format('insert into public.visualizacoes_recentes (usuario_id, tipo, registro_id) values (%L, ''crm'', %L)', (select id from public.auth_usuarios where auth_id <> u.auth_id order by id limit 1), gen_random_uuid())); if got <> 'ERRO 42501' then falhas := falhas + 1; achados := achados || E'\n  visualizadas, gravar por outra pessoa / ' || u.perfil || ': ' || got; end if;
    got := pg_temp.tenta(u.auth_id, format('update public.visualizacoes_recentes set visualizado_em = visualizado_em where usuario_id <> %L', u.pid)); if got <> 'ok:0' then falhas := falhas + 1; achados := achados || E'\n  visualizadas, mexer na de outra pessoa / ' || u.perfil || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em últimas visualizadas: ' || sqlerrm; end;
  begin
  -- [Calendário e portal] leem por função com o poder do dono: o mesmo antes e depois
  for x in select * from funcoes loop
    testes := testes + 1; got := pg_temp.tenta(x.id, x.cmd);
    if got is distinct from x.antes then falhas := falhas + 1; achados := achados || E'\n  ' || x.caso || ': antes ' || x.antes || ', depois ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em Calendário e portal: ' || sqlerrm; end;
  begin
  -- [Ver como] o Admin vendo uma pessoa sem a aba não lê nem grava no lugar dela
  for x in select tab from base where op = 'ler' and tab <> 'centro_custo_fechamentos' loop
    testes := testes + 1; got := pg_temp.tenta(adm, format('select count(*) from public.%I', x.tab), 'zzteste-6d');
    if got <> 'ok:0' then falhas := falhas + 1; achados := achados || E'\n  vendo como pessoa sem a aba, ler ' || x.tab || ': ' || got; end if;
  end loop;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em Ver como: ' || sqlerrm; end;
  begin
  -- [quem mais toca] nenhuma função que qualquer um chama lê ou grava aqui com o direito de quem chama; gatilhos, só os dois do histórico do CRM; visão, só a de comissões, sem uso
  testes := testes + 3;
  select string_agg(distinct p.proname, ', ' order by p.proname) into got from pg_proc p join unnest(tabs) z(t) on p.prosrc ~* ('\m' || z.t || '\M') where p.pronamespace = 'public'::regnamespace and not p.prosecdef and p.prorettype <> 'trigger'::regtype;
  if got is not null then falhas := falhas + 1; achados := achados || E'\n  função com o direito de quem chama: ' || got; end if;
  select string_agg(distinct p.proname, ', ' order by p.proname) into got from pg_proc p join unnest(tabs) z(t) on p.prosrc ~* ('\m' || z.t || '\M') where p.pronamespace = 'public'::regnamespace and not p.prosecdef and p.prorettype = 'trigger'::regtype;
  if got is distinct from 'crm_historico_junta_etapa, fn_crm_audit_estagio' then falhas := falhas + 1; achados := achados || E'\n  gatilho com o direito de quem grava: ' || coalesce(got, 'nenhum'); end if;
  select string_agg(distinct v.viewname, ', ') into got from pg_views v join unnest(tabs) z(t) on v.definition ~* ('\m' || z.t || '\M') where v.schemaname = 'public';
  if got is distinct from 'rh_comissoes' then falhas := falhas + 1; achados := achados || E'\n  visão que lê daqui: ' || coalesce(got, 'nenhuma'); end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em quem mais toca: ' || sqlerrm; end;
  begin
  -- [texto das regras] quatro por tabela, nenhuma antiga, nenhuma função solta (sem o select em volta)
  testes := testes + 1;
  select string_agg(z.t, ', ') into got from unnest(tabs) z(t) where (select count(*) from pg_policies where schemaname = 'public' and tablename = z.t) <> 4
    or exists (select 1 from pg_policies where schemaname = 'public' and tablename = z.t and (policyname like 'etapa17_logado%' or policyname not like 'etapa17%' or permissive <> 'PERMISSIVE' or roles::text <> '{authenticated}'
      or regexp_replace(coalesce(qual, '') || coalesce(with_check, ''), 'SELECT (public\.)?(esta_logado|eh_admin|tem_alguma_aba|usuario_atual_id)\(', '', 'g') ~ '(esta_logado|eh_admin|tem_alguma_aba|usuario_atual_id)\('));
  if got is not null then falhas := falhas + 1; achados := achados || E'\n  regra fora do esperado em ' || got; end if;
  exception when others then falhas := falhas + 1; achados := achados || E'\n  o ensaio parou em texto das regras: ' || sqlerrm; end;
  execute $desfaz$
do $rev$
declare t text; p text;
begin
  -- estas voltam ao "quem entrou faz tudo"
  foreach t in array array['crm_historico', 'licitacao_documentos', 'cotacoes_precos_ordens_compra', 'financeiro_tarefas',
      'veiculos_nfc', 'servicos_executados_nfc', 'chamados_suporte', 'vouchers_servico'] loop
    foreach p in array array['etapa17_le', 'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d',
      'etapa17_admin_d', 'etapa17_proprio_le', 'etapa17_proprio_i', 'etapa17_proprio_u'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
    execute format('create policy etapa17_logado on public.%I for all to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
  end loop;
  -- estas voltam ao que a onda 6b deixou (apagar só o Admin)
  foreach t in array array['crm_vendas', 'cotacoes_propostas', 'registro_leituras', 'centros_custo_alertas',
      'centro_custo_fechamentos', 'mkt_intervencoes', 'mkt_pedidos_registro', 'visualizacoes_recentes'] loop
    foreach p in array array['etapa17_le', 'etapa17_le_aba', 'etapa17_grava_aba_i', 'etapa17_grava_aba_u', 'etapa17_grava_aba_d',
      'etapa17_admin_d', 'etapa17_proprio_le', 'etapa17_proprio_i', 'etapa17_proprio_u'] loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_i on public.%I for insert to authenticated with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_logado_u on public.%I for update to authenticated using ((select public.esta_logado())) with check ((select public.esta_logado()))', t);
    execute format('create policy etapa17_admin_d on public.%I for delete to authenticated using ((select public.eh_admin()))', t);
  end loop;
end $rev$;
$desfaz$;
  testes := testes + 1;
  if pg_temp.regras(tabs) is distinct from antes_regras then falhas := falhas + 1; achados := achados || E'\n  a reversão não devolveu as mesmas regras'; end if;
  raise exception E'ENSAIO DA ONDA 6d (tudo desfeito): % pessoas e abas sozinhas, % conferências, % falhas; % recusas conferidas; Admin sem resultado: %; leitura inteira: %no total % s %', pessoas, testes, falhas, barradas,
    coalesce((select string_agg(tab || ' ' || op || ' ' || como_admin, ', ') from base where como_admin like 'ERRO%' and como_admin not in ('ERRO 23505', 'ERRO FM011')), 'nenhum'), tempos, round(extract(epoch from clock_timestamp() - t0)::numeric, 1), left(achados, 6000);
end
$ensaio$;
