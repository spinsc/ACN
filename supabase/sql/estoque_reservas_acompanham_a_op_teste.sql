-- Teste do gatilho das reservas (estoque_reservas_acompanham_a_op.sql, 14/12/2026). Roda com itens, OPs e reservas ZZTESTE, dentro de um bloco que termina em erro de propósito:
-- o banco desfaz TUDO. O resultado vem na mensagem ("TESTE RESERVAS — N falha(s)"). Para ensaiar ANTES de aplicar, cole o conteúdo da migração na frente, na MESMA execução.
set local lock_timeout = '1500ms';
do $teste$
declare
  rel text := ''; falhas int := 0; ok boolean; s text; q numeric; c numeric; n int; t0 timestamptz; ms numeric; m text;
  a uuid := '00000000-0000-4000-8000-00000000ee01'; b uuid := '00000000-0000-4000-8000-00000000ee02'; semc uuid := '00000000-0000-4000-8000-00000000ee03';
  op1 uuid; op2 uuid; op3 uuid; op4 uuid; op5 uuid;
  lista jsonb;
begin
  insert into public.cadastro_itens (id, codigo, nome, unidade, ativo, controla_estoque, estoque_atual) values
    (a, 'ZZT-RS-A', 'ZZTESTE Reserva A', 'UN', true, true, 20), (b, 'ZZT-RS-B', 'ZZTESTE Reserva B', 'UN', true, true, 20), (semc, 'ZZT-RS-S', 'ZZTESTE sem controle', 'UN', true, false, 0);
  lista := jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 4), jsonb_build_object('item_id', b, 'quantidade', 2));
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, bom_itens) values ('ZZTESTE-RS-1', 'ZZTESTE', 'Aguardando Almox', 'Adaptação', lista) returning id into op1;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, bom_itens) values ('ZZTESTE-RS-2', 'ZZTESTE', 'Aguardando Almox', 'Adaptação', lista) returning id into op2;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, bom_itens) values ('ZZTESTE-RS-3', 'ZZTESTE', 'Em Espera PCP', 'Adaptação', lista) returning id into op3;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, bom_itens) values ('ZZTESTE-RS-4', 'ZZTESTE', 'Aguardando Almox', 'Adaptação', lista) returning id into op4;
  insert into public.oples (opl, cliente_nome, status_geral, tipo_projeto, bom_itens) values ('ZZTESTE-RS-5', 'ZZTESTE', 'Aguardando Almox', 'Adaptação', lista) returning id into op5;
  insert into public.estoque_reservas (item_id, opl_id, numero_opl, quantidade, quantidade_consumida) values
    (a, op1, 'ZZTESTE-RS-1', 4, 3), (b, op1, 'ZZTESTE-RS-1', 2, 0),
    (a, op2, 'ZZTESTE-RS-2', 4, 0), (b, op2, 'ZZTESTE-RS-2', 2, 0),
    (a, op4, 'ZZTESTE-RS-4', 4, 1), (b, op4, 'ZZTESTE-RS-4', 2, 0),
    (a, op5, 'ZZTESTE-RS-5', 4, 0);

  -- 1) kit fechado: o baixado vira consumido, o resto é solto
  t0 := clock_timestamp();
  update public.oples set status_almox = 'Kit OK', status_geral = 'Kit OK - Aguardando PCP' where id = op1;
  ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
  select situacao, quantidade, quantidade_consumida into s, q, c from public.estoque_reservas where opl_id = op1 and item_id = a;
  ok := s = 'consumida' and q = 3 and c = 3;
  rel := rel || format(E'1a parte baixada: %s %s/%s (consumida 3/3) em %s ms %s\n', s, c, q, ms, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  select situacao, motivo_encerramento into s, m from public.estoque_reservas where opl_id = op1 and item_id = b;
  ok := s = 'liberada' and m like 'Kit fechado%';
  rel := rel || format(E'1b o que não saiu: %s (liberada) %s\n', s, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  select count(*) into n from public.estoque_reservas where opl_id = op2 and situacao = 'reservada';
  ok := n = 2;
  rel := rel || format(E'1c outra OP não é tocada: %s abertas (2) %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 2) faturada e cancelada soltam; mudança de etapa comum não solta
  update public.oples set status_geral = 'Em Producao' where id = op2;
  select count(*) into n from public.estoque_reservas where opl_id = op2 and situacao = 'reservada';
  ok := n = 2;
  rel := rel || format(E'2a outra etapa qualquer não solta: %s (2) %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  update public.oples set status_geral = 'Faturado' where id = op2;
  select count(*) into n from public.estoque_reservas where opl_id = op2 and situacao = 'liberada' and motivo_encerramento = 'OP faturada' and encerrada_por = 'Sistema';
  ok := n = 2;
  rel := rel || format(E'2b faturada solta: %s (2) %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;
  update public.oples set status_geral = 'Cancelado' where id = op5;
  select count(*) into n from public.estoque_reservas where opl_id = op5 and situacao = 'liberada' and motivo_encerramento = 'OP cancelada';
  ok := n = 1;
  rel := rel || format(E'2c cancelada solta: %s (1) %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 3) a lista muda enquanto espera o kit: A sobe de 4 para 6 (1 já saiu), B sai da lista, entra um sem controle (não reserva)
  update public.oples set bom_itens = jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', '3'), jsonb_build_object('item_id', a, 'quantidade', '3,0'), jsonb_build_object('item_id', semc, 'quantidade', 9)) where id = op4;
  select quantidade, quantidade_consumida, situacao into q, c, s from public.estoque_reservas where opl_id = op4 and item_id = a and situacao = 'reservada';
  ok := q = 6 and c = 1 and s = 'reservada';
  rel := rel || format(E'3a A: %s reservado com %s baixado (6 com 1) %s\n', q, c, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  select situacao into s from public.estoque_reservas where opl_id = op4 and item_id = b;
  select count(*) into n from public.estoque_reservas where opl_id = op4 and item_id = semc;
  ok := s = 'liberada' and n = 0;
  rel := rel || format(E'3b B saiu da lista: %s (liberada); item sem controle: %s reserva(s) (0) %s\n', s, n, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;
  update public.oples set bom_itens = jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 1), jsonb_build_object('item_id', b, 'quantidade', 5)) where id = op4;
  select situacao, quantidade into s, q from public.estoque_reservas where opl_id = op4 and item_id = a;
  select quantidade into c from public.estoque_reservas where opl_id = op4 and item_id = b and situacao = 'reservada';
  ok := s = 'consumida' and q = 1 and c = 5;
  rel := rel || format(E'3c A caiu ao já baixado: %s %s (consumida 1); B voltou: %s (5) %s\n', s, q, c, case when ok then 'ok' else '<< FALHA' end); if not coalesce(ok, false) then falhas := falhas + 1; end if;

  -- 4) OP que o PCP ainda não liberou (sem reserva): a lista mudando ou a etapa indo para o Almoxarifado não cria reserva (quem cria é a tela, que também pede compra)
  update public.oples set bom_itens = jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 7)) where id = op3;
  update public.oples set status_geral = 'Aguardando Almox', bom_itens = jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 8)) where id = op3;
  update public.oples set bom_itens = jsonb_build_array(jsonb_build_object('item_id', a, 'quantidade', 9)) where id = op3;
  select count(*) into n from public.estoque_reservas where opl_id = op3;
  ok := n = 0;
  rel := rel || format(E'4 liberação do PCP não é atrapalhada: %s reserva(s) (0) %s\n', n, case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  -- 5) ninguém chama a função por fora
  ok := not has_function_privilege('anon', 'public.estoque_reservas_acompanhar_op()', 'execute') and not has_function_privilege('authenticated', 'public.estoque_reservas_acompanhar_op()', 'execute');
  rel := rel || format(E'5 função do gatilho fechada para fora: %s\n', case when ok then 'ok' else '<< FALHA' end); if not ok then falhas := falhas + 1; end if;

  raise exception E'TESTE RESERVAS — % falha(s)\n%', falhas, rel;
end
$teste$;
