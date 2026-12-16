-- Teste de cartoes_c1.sql (16/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CARTOES"; o total e as falhas vêm na frente).
-- Roda como a conta de teste ZZTESTE com cartões INVENTADOS e um pedido comprado de verdade (só dentro do ensaio). Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; j jsonb; qtd int; v_cart uuid; v_cart_d uuid; v_id uuid; v_ped uuid; abas_antes jsonb; ver_antes boolean; total int; falhas int; v numeric[];
  v_ped2 uuid; v_esperado numeric;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
begin
  -- a conta das faturas: fecha dia 10, vence dia 17
  r := r || case when (select fatura_mes = date '2026-12-01' and vencimento = date '2026-12-17' from public.cartao_parcelas(date '2026-12-09', 10, 17, 1)) then 'OK    antes do fechamento cai no mês' else '<< FALHA antes do fechamento' end || E'\n';
  r := r || case when (select fatura_mes = date '2027-01-01' and vencimento = date '2027-01-17' from public.cartao_parcelas(date '2026-12-10', 10, 17, 1)) then 'OK    no dia do fechamento cai no seguinte, e vira o ano' else '<< FALHA no fechamento' end || E'\n';
  r := r || case when (select array_agg(vencimento order by n) from public.cartao_parcelas(date '2026-12-20', 25, 5, 3)) = array[date '2027-01-05', date '2027-02-05', date '2027-03-05'] then 'OK    vencimento antes do fechamento é no mês seguinte' else '<< FALHA vencimento no mês seguinte' end || E'\n';
  r := r || case when (select array_agg(vencimento order by n) from public.cartao_parcelas(date '2027-01-15', 31, 31, 3)) = array[date '2027-02-28', date '2027-03-31', date '2027-04-30'] then 'OK    dia que o mês não tem vale o último' else '<< FALHA fim de mês ' || (select array_agg(vencimento order by n)::text from public.cartao_parcelas(date '2027-01-15', 31, 31, 3)) end || E'\n';

  select id into v_ped from public.pcp_pedidos_compra where status_compra = 'Comprado' order by data_criacao desc nulls last limit 1;
  update public.pcp_pedidos_compra set empresa = 'ACN' where id = v_ped;
  select abas_permitidas, ver_valores into abas_antes, ver_antes from public.auth_usuarios where id = zz;
  update public.auth_usuarios set ver_valores = false where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ ACN', '1111', 10, 17) returning id into v_cart;
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('DETECH', 'ZZ DETECH', '2222', 10, 17) returning id into v_cart_d;
  r := r || 'OK    o Financeiro cadastra cartões' || E'\n';
  begin
    insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ ruim', '12345', 10, 17);
    r := r || '<< FALHA aceitou mais de 4 dígitos' || E'\n';
  exception when check_violation then r := r || 'OK    só os 4 últimos dígitos' || E'\n'; end;
  execute 'reset role';

  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into qtd from public.cartoes;
  r := r || case when qtd = 0 then 'OK    sem Compras nem Financeiro não vê cartão' else '<< FALHA logística vê ' || qtd end || E'\n';
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'pix'));
    r := r || '<< FALHA logística gravou' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    e não grava' || E'\n'; end;
  execute 'reset role';

  update public.auth_usuarios set abas_permitidas = '["compras"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin
    insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ compras', '3333', 10, 17);
    r := r || '<< FALHA o Compras cadastrou cartão' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    o Compras não cadastra cartão' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'seguro', 'cartao_id', v_cart, 'dia_compra', '2026-12-01', 'valor', '10'));
    r := r || '<< FALHA o Compras lançou avulso' || E'\n';
  exception when sqlstate '42501' then r := r || 'OK    gasto avulso é só do Financeiro' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', (now() + interval '3 day')::date, 'valor', '100'));
    r := r || '<< FALHA compra no futuro' || E'\n';
  exception when sqlstate 'CC005' then r := r || 'OK    dia da compra no futuro é recusado' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'credito', 'dia_compra', '2026-12-01', 'valor', '100'));
    r := r || '<< FALHA crédito sem cartão' || E'\n';
  exception when sqlstate 'CC003' then r := r || 'OK    crédito pede o cartão' || E'\n'; end;
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'credito', 'cartao_id', v_cart_d, 'parcelas', '3', 'dia_compra', '2026-12-05', 'valor', '100', 'mercado_livre', true, 'fornecedor', 'ZZ'));
  v_id := (j->>'id')::uuid;
  r := r || case when exists (select 1 from public.compras_pagamentos where id = v_id and empresa = 'DETECH' and empresa_compra = 'ACN' and mercado_livre and parcelas = 3 and criado_por_id = zz)
    then 'OK    cartão da outra empresa fica marcado (ACN comprou, DETECH paga)' else '<< FALHA entre empresas' end || E'\n';
  select count(*) into qtd from public.compras_pagamentos_parcelas where pagamento_id = v_id;
  r := r || case when qtd = 3 then 'OK    três parcelas gravadas' else '<< FALHA parcelas ' || qtd end || E'\n';
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'pix'));
    r := r || '<< FALHA gravou por cima sem ter lido' || E'\n';
  exception when sqlstate 'CC010' then r := r || 'OK    quem não leu o que há não grava por cima' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'pix', 'anterior_id', v_id));
    r := r || '<< FALHA corrigiu sem motivo' || E'\n';
  exception when sqlstate 'CC007' then r := r || 'OK    corrigir pede motivo' || E'\n'; end;
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'forma', 'pix', 'anterior_id', v_id, 'motivo', 'era pix mesmo'));
  r := r || case when (j->>'corrigiu')::boolean and exists (select 1 from public.compras_pagamentos where id = v_id and cancelado_em is not null and cancelado_motivo = 'era pix mesmo')
    and exists (select 1 from public.compras_pagamentos where id = (j->>'id')::uuid and empresa = 'ACN' and cartao_id is null) then 'OK    a correção guarda a anterior e grava a nova' else '<< FALHA correção ' || j::text end || E'\n';
  begin
    insert into public.compras_pagamentos (pedido_id, forma, empresa) values (v_ped, 'pix', 'ACN');
    r := r || '<< FALHA gravou direto na tabela' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    direto na tabela não grava' || E'\n'; end;
  execute 'reset role';

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'Seguro inventado', 'cartao_id', v_cart, 'dia_compra', '2026-12-05', 'valor', '100'));
    r := r || '<< FALHA quem não vê valores lançou gasto' || E'\n';
  exception when sqlstate 'CC006' then r := r || 'OK    quem não vê valores não lança gasto avulso' || E'\n'; end;
  select count(*) into qtd from public.compras_pagamentos_valores;
  r := r || case when qtd = 0 then 'OK    e não lê valor nenhum' else '<< FALHA lê ' || qtd || ' valores' end || E'\n';
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'Seguro inventado', 'cartao_id', v_cart, 'parcelas', '3', 'dia_compra', '2026-12-05', 'valor', '100'));
  select parcelas_valores into v from public.compras_pagamentos_valores where pagamento_id = (j->>'id')::uuid;
  r := r || case when v = array[33.34, 33.33, 33.33]::numeric[] then 'OK    o centavo que sobra vai na primeira' else '<< FALHA divisão ' || coalesce(v::text, 'sem valor') end || E'\n';
  perform public.compra_pagamento_cancelar((j->>'id')::uuid, 'lancado errado');
  r := r || 'OK    o Financeiro tira o gasto avulso' || E'\n';
  select c.id, q.valor into v_ped2, v_esperado from public.pcp_pedidos_compra c join public.pcp_cotacoes_fornecedores q on q.id = c.vencedora_id and q.pedido_id = c.id
   where c.status_compra in ('Comprado', 'Recebido') and q.valor > 0 and c.id <> v_ped limit 1;
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped2, 'cotacao_id', (select vencedora_id from public.pcp_pedidos_compra where id = v_ped2), 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', '2026-12-05'));
  r := r || case when (select valor from public.compras_pagamentos_valores where pagamento_id = (j->>'id')::uuid) = round(v_esperado, 2)
    then 'OK    sem valor digitado vale o da cotação escolhida' else '<< FALHA valor da cotação' end || E'\n';
  execute 'reset role';

  r := r || case when not has_function_privilege('anon', 'public.compra_pagamento_gravar(jsonb)', 'execute') and not has_function_privilege('anon', 'public.compra_pagamento_cancelar(uuid,text)', 'execute')
    then 'OK    a chave pública não executa' else '<< FALHA anon executa' end || E'\n';

  update public.auth_usuarios set abas_permitidas = abas_antes, ver_valores = ver_antes where id = zz;
  total := (length(r) - length(replace(r, E'\n', '')));
  falhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  raise exception E'TESTE CARTOES: % conferencias, % falha(s)\n%\n--\n%', total, falhas,
    coalesce((select string_agg(l, E'\n') from unnest(string_to_array(r, E'\n')) l where l like '<<%'), 'sem falhas'), r;
end
$teste$;
