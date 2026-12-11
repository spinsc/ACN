-- Teste da baixa do kit (estoque_baixar_kit.sql, 11/12/2026). Roda com itens, reservas e OP ZZTESTE inventados, dentro de um bloco que termina em erro de propósito:
-- o banco desfaz TUDO (inclusive o gatilho de falha forçada). O resultado vem na mensagem ("TESTE BAIXA DO KIT — N falha(s)"). Cada linha: ok ou << FALHA.
-- Para ensaiar ANTES de aplicar a migração, cole o conteúdo de estoque_baixar_kit.sql na frente deste arquivo, na MESMA execução: a função nasce e some junto com o resto.
-- O gatilho de falha forçada trava `estoque_movimentos` por uns décimos de segundo (create trigger): o lock_timeout faz o teste desistir em vez de esperar, se a tabela estiver ocupada.
set local lock_timeout = '1500ms';
do $teste$
declare
  rel text := ''; falhas int := 0;
  a uuid := '00000000-0000-4000-8000-00000000aa01'; b uuid := '00000000-0000-4000-8000-00000000aa02'; c uuid := '00000000-0000-4000-8000-00000000aa03';
  d uuid := '00000000-0000-4000-8000-00000000aa04'; e uuid := '00000000-0000-4000-8000-00000000aa05';
  op1 uuid; op2 uuid; op3 uuid;
  r jsonb; n int; sa numeric; sb numeric; sc numeric; sd numeric; s text; q numeric; t0 timestamptz; ms numeric; ok boolean; cod text;
  linhas jsonb;
begin
  -- itens: A, B e C sob controle; D SEM controle; E sob controle (o da falha forçada)
  insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, controla_estoque, estoque_atual, estoque_minimo, estoque_ideal) values
    (a, 'ZZT-A', 'ZZTESTE Item A', 'UN', true, true, 10, 2, 8),
    (b, 'ZZT-B', 'ZZTESTE Item B', 'UN', true, true, 5, null, null),
    (c, 'ZZT-C', 'ZZTESTE Item C', 'UN', true, true, 1, null, null),
    (d, 'ZZT-D', 'ZZTESTE Item D (sem controle)', 'UN', true, false, 3, null, null),
    (e, 'ZZT-FALHA', 'ZZTESTE Item E', 'UN', true, true, 9, null, null);
  -- a reserva aponta para uma OP de verdade (chave estrangeira): três OPs ZZTESTE inventadas
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-BK-1', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op1;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-BK-2', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op2;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto) values ('ZZTESTE-BK-3', 'ZZTESTE', 'Aguardando Almox', 'Adaptação') returning id into op3;
  insert into public.estoque_reservas (item_id, opl_id, numero_opl, quantidade, situacao) values (a, op1, 'ZZTESTE-OP1', 6, 'reservada'), (b, op1, 'ZZTESTE-OP1', 3, 'reservada');

  -- 1) a primeira baixa: A 4, B 2, D (sem controle) 1, uma linha sem item e um item que não existe
  r := public.estoque_baixar_kit(op1, 'ZZTESTE-OP1', jsonb_build_array(
    jsonb_build_object('item_id', a, 'nome', 'A', 'separado', 4), jsonb_build_object('item_id', b, 'nome', 'B', 'separado', 2),
    jsonb_build_object('item_id', d, 'nome', 'D', 'separado', 1), jsonb_build_object('item_id', null, 'nome', 'sem cadastro', 'separado', 1),
    jsonb_build_object('item_id', gen_random_uuid(), 'nome', 'sumiu', 'separado', 1)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select estoque_atual into sb from public.cadastro_itens where id = b; select estoque_atual into sd from public.cadastro_itens where id = d;
  ok := (r ->> 'ok')::boolean and sa = 6 and sb = 3 and sd = 3;
  rel := rel || format(E'1a baixa: A=%s (6), B=%s (3), D sem controle=%s (3 intacto) %s\n', sa, sb, sd, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  ok := jsonb_array_length(r -> 'movimentados') = 2 and (r ->> 'ignorados')::int = 1 and (r ->> 'sem_cadastro')::int = 1 and jsonb_array_length(r -> 'nao_encontrados') = 1;
  rel := rel || format(E'1b resumo: 2 movimentados, 1 ignorado, 1 sem cadastro, 1 não encontrado: %s %s\n', r - 'ok', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  select count(*) into n from public.estoque_movimentos where vinculo_id = op1::text and motivo = 'kiting' and tipo = 'saida';
  rel := rel || format(E'1c extrato: %s saídas de kiting (2) %s\n', n, case when n = 2 then 'ok' else '<< FALHA' end); if n <> 2 then falhas := falhas + 1; end if;
  select quantidade_consumida, situacao into q, s from public.estoque_reservas where opl_id = op1 and item_id = a;
  rel := rel || format(E'1d reserva de A: consumida %s (4), %s (reservada) %s\n', q, s, case when q = 4 and s = 'reservada' then 'ok' else '<< FALHA' end); if not (q = 4 and s = 'reservada') then falhas := falhas + 1; end if;
  select quantidade_consumida, situacao into q, s from public.estoque_reservas where opl_id = op1 and item_id = b;
  rel := rel || format(E'1e reserva de B: consumida %s (2), %s (reservada) %s\n', q, s, case when q = 2 and s = 'reservada' then 'ok' else '<< FALHA' end); if not (q = 2 and s = 'reservada') then falhas := falhas + 1; end if;
  select count(*) into n from pg_locks where locktype = 'advisory' and pid = pg_backend_pid();
  rel := rel || format(E'1f a trava por OP foi tomada (locks advisory desta transação: %s) %s\n', n, case when n >= 1 then 'ok' else '<< FALHA' end); if n < 1 then falhas := falhas + 1; end if;

  -- 2) repetir a mesma conferência não baixa de novo (clique duplo, segunda pessoa)
  r := public.estoque_baixar_kit(op1, 'ZZTESTE-OP1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 4), jsonb_build_object('item_id', b, 'separado', 2)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select count(*) into n from public.estoque_movimentos where vinculo_id = op1::text and motivo = 'kiting';
  ok := jsonb_array_length(r -> 'movimentados') = 0 and (r ->> 'ja_estavam_certos')::int = 2 and sa = 6 and n = 2;
  rel := rel || format(E'2 repetir: 0 movimentados, 2 já certos, A=%s (6), extrato=%s (2) %s\n', sa, n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 3) a conferência aumentou: só a diferença sai, e a reserva fecha
  r := public.estoque_baixar_kit(op1, 'ZZTESTE-OP1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 6)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select quantidade_consumida, situacao into q, s from public.estoque_reservas where opl_id = op1 and item_id = a;
  ok := sa = 4 and q = 6 and s = 'consumida' and ((r -> 'movimentados' -> 0) ->> 'delta')::numeric = 2;
  rel := rel || format(E'3 aumentou 4→6: A=%s (4), reserva consumida %s (6) %s (consumida), delta %s (2) %s\n', sa, q, s, (r -> 'movimentados' -> 0) ->> 'delta', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 4) a conferência diminuiu: o material volta ao estoque e à reserva
  r := public.estoque_baixar_kit(op1, 'ZZTESTE-OP1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 5)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a; select quantidade_consumida, situacao into q, s from public.estoque_reservas where opl_id = op1 and item_id = a;
  select count(*) into n from public.estoque_movimentos where vinculo_id = op1::text and item_id = a and tipo = 'entrada' and observacoes like 'Devolução%';
  ok := sa = 5 and q = 5 and s = 'reservada' and n = 1;
  rel := rel || format(E'4 diminuiu 6→5: A=%s (5), reserva consumida %s (5) volta a %s (reservada), entrada de devolução %s (1) %s\n', sa, q, s, n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 5) o mesmo item em duas linhas soma (a tela já agrupa, o banco não confia)
  r := public.estoque_baixar_kit(op1, 'ZZTESTE-OP1', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 2), jsonb_build_object('item_id', a, 'separado', 3)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sa from public.cadastro_itens where id = a;
  ok := sa = 5 and jsonb_array_length(r -> 'movimentados') = 0;
  rel := rel || format(E'5 duas linhas do mesmo item (2+3=5): nada a baixar, A=%s (5) %s\n', sa, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 6) saldo que fica negativo é dito, não escondido
  r := public.estoque_baixar_kit(op2, 'ZZTESTE-OP2', jsonb_build_array(jsonb_build_object('item_id', c, 'nome', 'C', 'separado', 3)), 'zz@teste', 'ZZTESTE');
  select estoque_atual into sc from public.cadastro_itens where id = c;
  ok := sc = -2 and jsonb_array_length(r -> 'negativos') = 1 and (((r -> 'movimentados' -> 0) ->> 'negativo')::boolean);
  rel := rel || format(E'6 saldo negativo: C=%s (-2), negativos=%s %s\n', sc, r -> 'negativos', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 7) entrada inválida não faz NADA
  for s, linhas in select * from (values
    ('quantidade negativa', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 9), jsonb_build_object('item_id', b, 'separado', -1))),
    ('quantidade em texto', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', '9'))),
    ('quantidade ausente', jsonb_build_array(jsonb_build_object('item_id', a))),
    ('lista que não é lista', '{"item_id":"x"}'::jsonb)) v(rotulo, l)
  loop
    r := public.estoque_baixar_kit(op3, 'ZZTESTE-OP3', linhas, 'zz@teste', 'ZZTESTE');
    select estoque_atual into sa from public.cadastro_itens where id = a; select count(*) into n from public.estoque_movimentos where vinculo_id = op3::text;
    ok := r ? 'erro' and sa = 5 and n = 0;
    rel := rel || format(E'7 %s: recusada (%s), A=%s (5), movimentos=%s (0) %s\n', s, r ->> 'erro', sa, n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  end loop;
  r := public.estoque_baixar_kit(null, 'x', '[]'::jsonb, null, null);
  rel := rel || format(E'7e OP vazia: %s %s\n', r ->> 'erro', case when r ? 'erro' then 'ok' else '<< FALHA' end); if not (r ? 'erro') then falhas := falhas + 1; end if;

  -- 8) TUDO OU NADA: o terceiro item falha (gatilho de falha forçada); a baixa dos dois primeiros tem de ser desfeita
  create function public.zzteste_falha_mov() returns trigger language plpgsql as $g$ begin if new.item_codigo = 'ZZT-FALHA' then raise exception 'falha forçada do teste' using errcode = 'ZZ001'; end if; return new; end $g$;
  create trigger zzteste_falha_mov before insert on public.estoque_movimentos for each row execute function public.zzteste_falha_mov();
  begin
    perform public.estoque_baixar_kit(op3, 'ZZTESTE-OP3', jsonb_build_array(jsonb_build_object('item_id', a, 'separado', 1), jsonb_build_object('item_id', b, 'separado', 1), jsonb_build_object('item_id', e, 'separado', 1)), 'zz@teste', 'ZZTESTE');
    s := 'não falhou';
  exception when others then s := sqlstate;
  end;
  select estoque_atual into sa from public.cadastro_itens where id = a; select estoque_atual into sb from public.cadastro_itens where id = b; select count(*) into n from public.estoque_movimentos where vinculo_id = op3::text;
  ok := s = 'ZZ001' and sa = 5 and sb = 3 and n = 0;
  rel := rel || format(E'8 falha no 3º item (%s): A=%s (5) e B=%s (3) voltaram, movimentos da OP=%s (0) %s\n', s, sa, sb, n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  drop trigger zzteste_falha_mov on public.estoque_movimentos; drop function public.zzteste_falha_mov();

  -- 9) quem executa: a chave pública não
  ok := not has_function_privilege('anon', 'public.estoque_baixar_kit(uuid,text,jsonb,text,text)', 'execute') and has_function_privilege('authenticated', 'public.estoque_baixar_kit(uuid,text,jsonb,text,text)', 'execute');
  rel := rel || format(E'9 permissão: anon não executa, authenticated executa %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 10) o kit grande: 19 itens sob controle numa chamada só (o que o lote de 27 OPs fazia em ~500 idas)
  insert into public.cadastro_itens (codigo, nome, unidade, ativo, controla_estoque, estoque_atual)
    select 'ZZT-G' || g, 'ZZTESTE Grande ' || g, 'UN', true, true, 100 from generate_series(1, 19) g;
  select jsonb_agg(jsonb_build_object('item_id', id, 'separado', 2)) into linhas from public.cadastro_itens where codigo like 'ZZT-G%';
  t0 := clock_timestamp();
  r := public.estoque_baixar_kit(gen_random_uuid(), 'ZZTESTE-GRANDE', linhas, 'zz@teste', 'ZZTESTE');
  ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
  ok := jsonb_array_length(r -> 'movimentados') = 19 and ms < 1500;
  rel := rel || format(E'10 kit de 19 itens: %s movimentados em %s ms (limite 1500) %s\n', jsonb_array_length(r -> 'movimentados'), ms, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  raise exception E'TESTE BAIXA DO KIT — % falha(s)\n%', falhas, rel;
end
$teste$;
