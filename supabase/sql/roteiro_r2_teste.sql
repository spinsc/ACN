-- Ensaio da R2 do roteiro de montagem, com a conta de teste. NADA fica gravado (termina em erro de propósito).
-- Rodar DEPOIS de roteiro_r2.sql, ou antes de aplicar, com o conteúdo dele no lugar, dentro de begin; ... rollback;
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
  z_auth uuid; z_id uuid; v1 uuid; v2 uuid; it uuid; e1 uuid; e2 uuid; op uuid; got text;
  g text := 'select public.roteiro_marcar(%L::jsonb)::text';
  l text := 'select public.roteiro_marcas_da_op(%L::uuid)::text';
begin
  select u.auth_id, u.id into z_auth, z_id from public.auth_usuarios u where u.email = 'zzteste@teste.acn.invalid';
  -- uma OP com carro e um segundo carro qualquer; a OP é posta "Em Producao" SÓ dentro do ensaio
  select o.id, o.veiculo_id into op, v1 from public.oples o where o.veiculo_id is not null and o.excluida_em is null order by o.id limit 1;
  select id into v2 from public.veiculos where id <> v1 order by id limit 1;
  select id into it from public.cadastro_itens order by id limit 1;
  if z_auth is null or op is null or v2 is null or it is null then raise exception 'ENSAIO: faltou dado base'; end if;
  insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto) values (v1, it, 1, 'ZZ passo do carro') returning id into e1;
  insert into public.roteiro_etapas (veiculo_id, item_id, ordem, texto) values (v2, it, 1, 'ZZ passo de outro carro') returning id into e2;
  update public.oples set status_geral = 'Em Producao' where id = op;

  n := n + 1; if has_function_privilege('anon', 'public.roteiro_marcar(jsonb)', 'execute') or has_function_privilege('anon', 'public.roteiro_marcas_da_op(uuid)', 'execute')
     or has_table_privilege('authenticated', 'public.roteiro_marcas', 'insert, update, delete') then falhas := falhas + 1; r := r || E'\n direito sobrando'; end if;

  update public.auth_usuarios set perfil = 'Compras', abas_permitidas = '["compras"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if got <> 'ERRO RM020' then falhas := falhas + 1; r := r || E'\n 1 quem nao monta: ' || got; end if;

  update public.auth_usuarios set abas_permitidas = '["producao"]'::jsonb where id = z_id;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if (select count(*) from public.roteiro_marcas where opl_id = op and etapa_id = e1 and marcada_por_id = z_id and desmarcada_em is null) <> 1 then falhas := falhas + 1; r := r || E'\n 2 marcar: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if got not like '%ja_marcada%' or (select count(*) from public.roteiro_marcas where opl_id = op) <> 1 then falhas := falhas + 1; r := r || E'\n 3 marcar de novo nao duplica: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(l, op));
  n := n + 1; if got not like '%' || e1 || '%' or got not like '%ZZTESTE%' then falhas := falhas + 1; r := r || E'\n 4 ler com o nome: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', false)));
  n := n + 1; if (select count(*) from public.roteiro_marcas where opl_id = op and desmarcada_em is not null and desmarcada_por_id = z_id) <> 1 then falhas := falhas + 1; r := r || E'\n 5 desmarcar guarda: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(l, op));
  n := n + 1; if got <> '[]' then falhas := falhas + 1; r := r || E'\n 6 desmarcada some: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if (select count(*) from public.roteiro_marcas where opl_id = op) <> 2 then falhas := falhas + 1; r := r || E'\n 7 marcar depois de desmarcar: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e2, 'marcar', true)));
  n := n + 1; if got <> 'ERRO RM023' then falhas := falhas + 1; r := r || E'\n 8 etapa de outro carro: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', gen_random_uuid(), 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if got <> 'ERRO RM021' then falhas := falhas + 1; r := r || E'\n 9 OP inexistente: ' || got; end if;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1)));
  n := n + 1; if got <> 'ERRO RM002' then falhas := falhas + 1; r := r || E'\n 10 sem dizer marcar ou desmarcar: ' || got; end if;
  got := pg_temp.tenta(z_auth, 'insert into public.roteiro_marcas (opl_id, etapa_id, marcada_por_id) values (' || quote_literal(op) || ', ' || quote_literal(e1) || ', ' || quote_literal(z_id) || ') returning ''gravou''');
  n := n + 1; if got <> 'ERRO 42501' then falhas := falhas + 1; r := r || E'\n 11 gravacao direta: ' || got; end if;

  update public.roteiro_etapas set removida_em = now() where id = e1;
  update public.roteiro_marcas set desmarcada_em = now() where opl_id = op and desmarcada_em is null;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if got <> 'ERRO RM003' then falhas := falhas + 1; r := r || E'\n 12 etapa tirada nao se marca: ' || got; end if;

  update public.oples set status_geral = 'Aguardando Inicio Producao' where id = op;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', false)));
  n := n + 1; if got <> 'ERRO RM022' then falhas := falhas + 1; r := r || E'\n 13 sem iniciar: ' || got; end if;

  update public.auth_usuarios set abas_permitidas = '["telecom"]'::jsonb where id = z_id;
  update public.oples set status_geral = 'Em Producao' where id = op;
  update public.roteiro_etapas set removida_em = null where id = e1;
  got := pg_temp.tenta(z_auth, format(g, jsonb_build_object('opl_id', op, 'etapa_id', e1, 'marcar', true)));
  n := n + 1; if got not like '%"ok": true%' then falhas := falhas + 1; r := r || E'\n 14 o Telecom marca: ' || got; end if;
  raise exception 'ENSAIO roteiro R2 (tudo desfeito): % conferências, % falha(s)%', n, falhas, r;
end
$t$;
