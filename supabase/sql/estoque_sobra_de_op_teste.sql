-- Ensaio da sobra de OP (estoque_sobra_de_op.sql, 16/12/2026). Itens e OPs ZZTESTE inventados, dentro de um bloco que termina em erro de propósito: o banco desfaz TUDO.
-- O resultado vem na mensagem ("TESTE SOBRA DE OP — N falha(s)"). Para ensaiar ANTES de aplicar, cole estoque_sobra_de_op.sql na frente, na MESMA execução.
set local lock_timeout = '1500ms';
do $teste$
declare
  rel text := ''; falhas int := 0;
  a uuid := '00000000-0000-4000-8000-00000000bb01'; b uuid := '00000000-0000-4000-8000-00000000bb02'; c uuid := '00000000-0000-4000-8000-00000000bb03';
  op1 uuid; op2 uuid; op3 uuid;
  r jsonb; j jsonb; sa numeric; sb numeric; n int; s text; ok boolean;
begin
  insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, controla_estoque, estoque_atual) values
    (a, 'ZZS-A', 'ZZTESTE Sobra A', 'UN', true, true, 20), (b, 'ZZS-B', 'ZZTESTE Sobra B', 'M', true, true, 10), (c, 'ZZS-C', 'ZZTESTE Sobra C', 'UN', true, true, 5);
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, kit_conferencia) values ('ZZTESTE-SB-1', 'ZZTESTE', 'Aguardando Almox', 'Adaptação',
    jsonb_build_object('agrupado', true, 'linhas', jsonb_build_array(jsonb_build_object('item_id', a, 'nome', 'A', 'planejado', 4, 'separado', 4, 'seriais', 'SN1'), jsonb_build_object('item_id', b, 'nome', 'B', 'planejado', 2.5, 'separado', 2.5)))) returning id into op1;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-SB-2', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op2;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-SB-3', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op3;
  perform public.estoque_baixar_kit(op1, 'ZZTESTE-SB-1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 4), jsonb_build_object('item_id', b, 'separado', 2.5)), 'zz@teste', 'ZZTESTE');
  perform public.estoque_baixar_kit(op2, 'ZZTESTE-SB-2', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 1)), 'zz@teste', 'ZZTESTE');
  perform public.estoque_baixar_kit(op3, 'ZZTESTE-SB-3', jsonb_build_array(jsonb_build_object('item_id', c, 'separado', 2)), 'zz@teste', 'ZZTESTE');

  -- 1) OP andando não aparece; decidir nela é recusado sem gravar
  j := public.estoque_sobras_de_op();
  ok := not exists (select 1 from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' like 'ZZTESTE-SB-%');
  rel := rel || format(E'1a OP andando fora da lista %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  r := public.estoque_sobra_decidir(op1, jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 1)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a;
  ok := r ? 'erro' and (r ->> 'reler')::boolean and sa = 15;
  rel := rel || format(E'1b decidir OP andando: recusado, A=%s (15) %s\n', sa, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  update public.oples set status_geral = 'Devolvida PCP' where id = op1;
  update public.oples set status_geral = 'Cancelado' where id = op2;
  update public.oples set status_geral = 'Cancelado', excluida_em = now(), excluida_por = 'ZZTESTE', excluida_motivo = 'ensaio', excluida_status_anterior = 'Aguardando Almox' where id = op3;

  -- 2) as três aparecem (a excluída também), com o que está baixado
  j := public.estoque_sobras_de_op();
  select count(*) into n from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' like 'ZZTESTE-SB-%';
  select o into r from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' = 'ZZTESTE-SB-1';
  ok := n = 3 and jsonb_array_length(r -> 'itens') = 2 and (r -> 'itens' -> 0 ->> 'quantidade')::numeric = 4 and (r -> 'itens' -> 1 ->> 'quantidade')::numeric = 2.5
        and exists (select 1 from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' = 'ZZTESTE-SB-3' and (o ->> 'excluida')::boolean);
  rel := rel || format(E'2 lista: %s OPs (3), itens e quantidades, excluída marcada %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 3) não se devolve mais do que está baixado; nada é gravado, nem o outro item
  r := public.estoque_sobra_decidir(op1, jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 1), jsonb_build_object('item_id', b, 'quantidade', 3)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select estoque_atual into sb from public.cadastro_itens where id = b;
  ok := r ? 'erro' and sa = 15 and sb = 7.5;
  rel := rel || format(E'3 mais do que o baixado: recusado, A=%s (15) B=%s (7,5) %s | %s\n', sa, sb, case when ok then 'ok' else '<< FALHA' end, r ->> 'erro'); if not ok then falhas := falhas + 1; end if;

  -- 4) quantidade inválida é recusada
  r := public.estoque_sobra_decidir(op1, jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', '1')), 'zz@teste', 'ZZTESTE');
  j := public.estoque_sobra_decidir(op1, jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', -1)), 'zz@teste', 'ZZTESTE');
  ok := r ? 'erro' and j ? 'erro';
  rel := rel || format(E'4 texto e negativo recusados %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 5) devolve 3 de A e 2,5 de B: estoque, separação, marca e histórico
  r := public.estoque_sobra_decidir(op1, jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 3), jsonb_build_object('item_id', b, 'quantidade', 2.5)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select estoque_atual into sb from public.cadastro_itens where id = b;
  select kit_conferencia into j from public.oples where id = op1;
  ok := (r ->> 'ok')::boolean and sa = 18 and sb = 10 and (j -> 'linhas' -> 0 ->> 'separado')::numeric = 1 and (j -> 'linhas' -> 0) ? 'seriais'
        and (j -> 'linhas' -> 1 ->> 'separado')::numeric = 0 and j -> 'sobra' ->> 'status' = 'Devolvida PCP' and (j -> 'sobra' ->> 'em') is not null;
  rel := rel || format(E'5a devolve: A=%s (18) B=%s (10), separado %s/%s (1/0), marca %s\n', sa, sb, j -> 'linhas' -> 0 ->> 'separado', j -> 'linhas' -> 1 ->> 'separado', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  select evento into s from public.logs_movimentacao_opl where opl_id = op1 order by data_hora desc, criado_em desc limit 1;
  ok := s like 'Sobra conferida pelo Almoxarifado, voltou à prateleira: %3 UN ZZTESTE Sobra A%' and s like '%2,5 M ZZTESTE Sobra B%';
  rel := rel || format(E'5b histórico: %s %s\n', s, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  j := public.estoque_sobras_de_op();
  ok := not exists (select 1 from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' = 'ZZTESTE-SB-1');
  rel := rel || format(E'5c respondida sai da lista, mesmo com 1 de A ainda baixado %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 6) se a OP volta e é separada de novo, a baixa tira só o que faltar
  update public.oples set status_geral = 'Aguardando Almox' where id = op1;
  perform public.estoque_baixar_kit(op1, 'ZZTESTE-SB-1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 4)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a;
  ok := sa = 15;
  rel := rel || format(E'6 voltou e separou de novo: A=%s (15, baixou só os 3 que tinham voltado) %s\n', sa, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  -- e, cancelada depois, pergunta de novo (a marca era da devolução)
  update public.oples set status_geral = 'Cancelado' where id = op1;
  j := public.estoque_sobras_de_op();
  ok := exists (select 1 from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' = 'ZZTESTE-SB-1');
  rel := rel || format(E'7 cancelada depois de "guardado": pergunta de novo %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 8) "nada voltou" (lista vazia) marca e sai da lista, sem mexer no estoque
  r := public.estoque_sobra_decidir(op2, '[]'::jsonb, 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a;
  j := public.estoque_sobras_de_op();
  select evento into s from public.logs_movimentacao_opl where opl_id = op2 order by data_hora desc, criado_em desc limit 1;
  ok := (r ->> 'ok')::boolean and sa = 15 and s like '%nada voltou%' and not exists (select 1 from jsonb_array_elements(j -> 'ops') o where o ->> 'opl' = 'ZZTESTE-SB-2');
  rel := rel || format(E'8 nada voltou: A=%s (15), fora da lista %s\n', sa, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 9) a excluída também se devolve
  r := public.estoque_sobra_decidir(op3, jsonb_build_array(jsonb_build_object('item_id', c, 'quantidade', 2)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = c;
  ok := (r ->> 'ok')::boolean and sa = 5;
  rel := rel || format(E'9 excluída devolve: C=%s (5) %s\n', sa, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 10) permissões: a chave pública não executa
  ok := not has_function_privilege('anon', 'public.estoque_sobra_decidir(uuid, jsonb, text, text)', 'execute') and not has_function_privilege('anon', 'public.estoque_sobras_de_op()', 'execute')
        and has_function_privilege('authenticated', 'public.estoque_sobra_decidir(uuid, jsonb, text, text)', 'execute');
  rel := rel || format(E'10 chave pública sem direito, quem entrou com direito %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 11) só Almoxarifado, Admin e gerentes (a sessão é montada com um usuário de cada perfil, sem mostrar quem é)
  declare v_fora uuid; v_alm uuid;
  begin
    select auth_id into v_fora from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and perfil <> 'Almoxarifado' and perfil !~* '^gerente' limit 1;
    select auth_id into v_alm from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Almoxarifado' limit 1;
    perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', v_fora)::text, true);
    r := public.estoque_sobras_de_op(); j := public.estoque_sobra_decidir(op1, '[]'::jsonb, 'zz@teste', 'ZZTESTE');
    ok := v_fora is not null and r ->> 'erro' like 'Só o Almoxarifado%' and j ->> 'erro' like 'Só o Almoxarifado%';
    perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', v_alm)::text, true);
    r := public.estoque_sobras_de_op();
    ok := ok and v_alm is not null and coalesce((r ->> 'ok')::boolean, false);
    perform set_config('request.jwt.claims', '', true);
    rel := rel || format(E'11 outro perfil é recusado e o Almoxarifado lê %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  end;
  raise exception E'TESTE SOBRA DE OP — % falha(s)\n%', falhas, rel;
end;
$teste$;
