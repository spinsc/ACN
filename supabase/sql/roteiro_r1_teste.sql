-- Ensaio da R1 do roteiro de montagem, com a conta de teste. NADA fica gravado (termina em erro de propósito).
-- Rodar DEPOIS de roteiro_r1.sql, ou antes de aplicar, com o conteúdo dele no lugar, dentro de begin; ... rollback;
create or replace function pg_temp.tenta(p_uid uuid, p_sql text) returns text language plpgsql as $f$
declare r text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  begin
    set local role authenticated;
    execute p_sql into r;
    reset role;
    return coalesce(r, 'ok');
  exception when others then
    reset role;
    return 'ERRO ' || sqlstate;
  end;
end
$f$;
do $t$
declare
  r text := ''; falhas int := 0; n int := 0;
  z_auth uuid; z_id uuid; v1 uuid; v2 uuid; it uuid; it2 uuid; mat uuid; got text; e1 uuid; e2 uuid; t1 timestamptz;
  g text := 'select public.roteiro_gravar(%L::jsonb)::text';
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  select id into v1 from public.veiculos order by id limit 1;
  select id into v2 from public.veiculos order by id offset 1 limit 1;
  select item_id into it from public.veiculo_item_materiais order by item_id limit 1;
  select id into it2 from public.cadastro_itens where id <> it order by id limit 1;
  select material_item_id into mat from public.veiculo_item_materiais where material_item_id is not null limit 1;
  if z_auth is null or v2 is null or it is null or mat is null then raise exception 'ENSAIO: faltou dado base'; end if;
  n := n + 1; if has_function_privilege('anon', 'public.roteiro_gravar(jsonb)', 'execute') or has_function_privilege('authenticated', 'public.roteiro_ator()', 'execute')
     or has_function_privilege('authenticated', 'public.roteiro_anotar(jsonb, text, uuid, uuid, uuid, text)', 'execute') then falhas := falhas + 1; r := r || E'\n direito sobrando'; end if;

  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["compras"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', 'ZZ etapa')));
  n := n + 1; if got <> 'ERRO RM001' then falhas := falhas + 1; r := r || E'\n 1 quem nao e da engenharia: ' || got; end if;
  got := pg_temp.tenta(z_auth, 'select count(*)::text from public.roteiro_etapas');
  n := n + 1; if got <> '0' then falhas := falhas + 1; r := r || E'\n 2 leitura de quem entrou: ' || got; end if;

  update public.auth_usuarios set abas_permitidas = '["engenharia"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, 'insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto) values (' || quote_literal(v1) || ', ' || quote_literal(it) || ', 1, ''direto'') returning ''gravou''');
  n := n + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; r := r || E'\n 3 gravacao direta: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', '  Passar o chicote  ', 'tempo_min', '15', 'materiais', jsonb_build_array(mat), 'foto', 'privado:roteiros/x/y.jpg')));
  select id, atualizado_em into e1, t1 from public.roteiro_etapas where veiculo_id = v1 and item_id = it;
  n := n + 1; if e1 is null or (select texto || '|' || ordem || '|' || tempo_min || '|' || jsonb_array_length(materiais) || '|' || (materiais -> 0 ->> 'nome' is not null) from public.roteiro_etapas where id = e1) <> 'Passar o chicote|1|15.0|1|true'
    then falhas := falhas + 1; r := r || E'\n 4 incluir: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', 'Fixar a sirene')));
  select id into e2 from public.roteiro_etapas where veiculo_id = v1 and item_id = it and ordem = 2;
  n := n + 1; if e2 is null then falhas := falhas + 1; r := r || E'\n 5 segunda etapa: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'mover', 'id', e2, 'para', 'cima')));
  n := n + 1; if (select string_agg(texto, ',' order by ordem) from public.roteiro_etapas where veiculo_id = v1 and item_id = it) <> 'Fixar a sirene,Passar o chicote' then falhas := falhas + 1; r := r || E'\n 6 mover: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'id', e1, 'atualizado_em', now() - interval '1 day', 'texto', 'outra')));
  n := n + 1; if got <> 'ERRO RM004' then falhas := falhas + 1; r := r || E'\n 7 carimbo velho: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', 'x', 'tempo_min', '0')));
  n := n + 1; if got <> 'ERRO RM005' then falhas := falhas + 1; r := r || E'\n 8 texto curto: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', 'ok ok', 'foto', 'http://fora/x.jpg')));
  n := n + 1; if got <> 'ERRO RM008' then falhas := falhas + 1; r := r || E'\n 9 foto de fora: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'salvar', 'veiculo_id', v1, 'item_id', it, 'texto', 'ok ok', 'materiais', jsonb_build_array(gen_random_uuid()))));
  n := n + 1; if got <> 'ERRO RM006' then falhas := falhas + 1; r := r || E'\n 10 material inventado: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'copiar', 'de_veiculo_id', v1, 'de_item_id', it, 'veiculo_id', v2, 'item_id', it)));
  n := n + 1; if (select string_agg(texto || ':' || ordem, ',' order by ordem) from public.roteiro_etapas where veiculo_id = v2 and item_id = it) <> 'Fixar a sirene:1,Passar o chicote:2' then falhas := falhas + 1; r := r || E'\n 11 copiar: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'copiar', 'de_veiculo_id', v1, 'de_item_id', it2, 'veiculo_id', v2, 'item_id', it)));
  n := n + 1; if got <> 'ERRO RM010' then falhas := falhas + 1; r := r || E'\n 12 copiar de quem nao tem: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'varias', 'veiculo_id', v2, 'item_id', it, 'etapas', jsonb_build_array(jsonb_build_object('texto', 'Testar'), jsonb_build_object('texto', 'Limpar')))));
  n := n + 1; if (select max(ordem) from public.roteiro_etapas where veiculo_id = v2 and item_id = it) <> 4 then falhas := falhas + 1; r := r || E'\n 13 varias: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('acao', 'remover', 'id', e2, 'atualizado_em', (select atualizado_em from public.roteiro_etapas where id = e2))));
  n := n + 1; if (select string_agg(texto || ':' || ordem, ',' order by ordem) from public.roteiro_etapas where veiculo_id = v1 and item_id = it and removida_em is null) <> 'Passar o chicote:1'
     or (select removida_em from public.roteiro_etapas where id = e2) is null then falhas := falhas + 1; r := r || E'\n 14 remover guarda e renumera: ' || got; end if;
  n := n + 1; if (select count(*) from public.audit_log where module = 'estrutura' and entity_type = 'roteiro_etapas' and metadata ->> 'veiculo_id' = v1::text and metadata ->> 'descricao' like 'Roteiro de montagem · %') < 4
    then falhas := falhas + 1; r := r || E'\n 15 historico'; end if;
  raise exception 'ENSAIO roteiro R1 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
