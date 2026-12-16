-- Teste de cartoes_c2.sql (16/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CARTOES C2"; o total e as falhas vêm na frente).
-- Roda como a conta de teste ZZTESTE com cartão e gastos INVENTADOS; usa um título de nota aberto e dois pedidos comprados de verdade SÓ dentro do ensaio.
do $teste$
declare
  r text := ''; j jsonb; qtd int; total int; falhas int; abas_antes jsonb; ver_antes boolean; perfil_antes text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  v_cart uuid; v_c1 uuid; v_c2 uuid; v_a uuid; v_est uuid; v_tit uuid; v_num text; v_valor numeric; v_venc date; v_conta uuid; v_car timestamptz;
  v_chave text; v_ped uuid; v_ped2 uuid; v_cot uuid; v_notas int; v_link uuid;
  v_mes date := date '2026-12-01';
begin
  select abas_permitidas, ver_valores, perfil into abas_antes, ver_antes, perfil_antes from public.auth_usuarios where id = zz;
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, ver_valores = true, perfil = 'Almoxarifado' where id = zz;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  select id into v_c1 from public.centros_custo order by id limit 1;
  select id into v_c2 from public.centros_custo order by id desc limit 1;

  execute 'set local role authenticated';
  insert into public.cartoes (empresa, apelido, final4, dia_fechamento, dia_vencimento) values ('ACN', 'ZZ C2', '9999', 10, 17) returning id into v_cart;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ sem centro', 'cartao_id', v_cart, 'dia_compra', '2026-12-05', 'valor', '10'));
    r := r || '<< FALHA aceitou gasto sem centro de custo' || E'\n';
  exception when sqlstate 'CC011' then r := r || 'OK    gasto à mão pede o centro de custo' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ 90', 'cartao_id', v_cart, 'dia_compra', '2026-12-05', 'valor', '10',
      'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 90))));
    r := r || '<< FALHA aceitou rateio que não soma 100' || E'\n';
  exception when sqlstate 'CC011' then r := r || 'OK    o rateio tem de somar 100' || E'\n'; end;
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ seguro', 'cartao_id', v_cart, 'parcelas', '3', 'dia_compra', '2026-12-05', 'valor', '100',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
  v_a := (j->>'id')::uuid;
  perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ assinatura', 'cartao_id', v_cart, 'dia_compra', '2026-12-05', 'valor', '50',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 60), jsonb_build_object('centro_custo_id', v_c2, 'percentual', 40))));
  j := public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ estorno', 'cartao_id', v_cart, 'dia_compra', '2026-12-15', 'valor', '10', 'estorno', true, 'fatura_mes', '2026-12-01',
    'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
  v_est := (j->>'id')::uuid;
  r := r || case when (select valor from public.compras_pagamentos_valores where pagamento_id = v_est) = -10 and (select fatura_mes from public.compras_pagamentos_parcelas where pagamento_id = v_est) = v_mes
    then 'OK    o estorno entra negativo na fatura escolhida, mesmo com data depois do fechamento' else '<< FALHA estorno' end || E'\n';
  begin
    perform public.cartao_fatura_fechar(v_cart, date '2027-01-01');
    r := r || '<< FALHA fechou fatura que ainda não fechou no banco' || E'\n';
  exception when sqlstate 'CC022' then r := r || 'OK    não fecha antes do dia do fechamento' || E'\n'; end;
  j := public.cartao_fatura_fechar(v_cart, v_mes);
  v_tit := (j->>'id')::uuid; v_num := j->>'numero';
  select valor, vencimento into v_valor, v_venc from public.financeiro_titulos where id = v_tit;
  r := r || case when v_valor = 73.34 and v_venc = date '2026-12-17' and exists (select 1 from public.financeiro_titulos where id = v_tit and empresa = 'ACN' and origem = 'cartao_fatura' and situacao = 'aberto' and not coalesce(antes_do_inicio, false))
    then 'OK    fechar cria um título com a soma (33,34 + 50 - 10) e o vencimento do cartão' else '<< FALHA título ' || coalesce(v_valor::text, '?') || ' ' || coalesce(v_venc::text, '?') end || E'\n';
  begin
    perform public.cartao_fatura_fechar(v_cart, v_mes);
    r := r || '<< FALHA fechou duas vezes' || E'\n';
  exception when sqlstate 'CC021' then r := r || 'OK    não fecha duas vezes' || E'\n'; end;
  begin
    perform public.compra_pagamento_gravar(jsonb_build_object('forma', 'credito', 'descricao', 'ZZ tarde', 'cartao_id', v_cart, 'dia_compra', '2026-12-02', 'valor', '5',
      'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', v_c1, 'percentual', 100))));
    r := r || '<< FALHA lançou em fatura fechada' || E'\n';
  exception when sqlstate 'CC020' then r := r || 'OK    fatura fechada não recebe linha nova' || E'\n'; end;
  begin
    perform public.compra_pagamento_cancelar(v_a, 'teste de tirar');
    r := r || '<< FALHA tirou linha de fatura fechada' || E'\n';
  exception when sqlstate 'CC020' then r := r || 'OK    nem perde linha' || E'\n'; end;

  select atualizado_em into v_car from public.financeiro_titulos where id = v_tit;
  perform public.financeiro_titulo_gravar(jsonb_build_object('acao', 'cancelar', 'id', v_tit, 'motivo', 'conferir de novo', 'atualizado_em', v_car));
  r := r || case when not exists (select 1 from public.financeiro_titulos where id = v_tit and situacao <> 'cancelado') then 'OK    cancelar o título reabre a fatura' else '<< FALHA cancelar' end || E'\n';
  begin
    select atualizado_em into v_car from public.financeiro_titulos where id = v_tit;
    perform public.financeiro_titulo_gravar(jsonb_build_object('acao', 'reabrir', 'id', v_tit, 'motivo', 'voltar o mesmo', 'atualizado_em', v_car));
    r := r || '<< FALHA reabriu o título antigo' || E'\n';
  exception when sqlstate 'CC030' then r := r || 'OK    o título cancelado não volta: fecha-se de novo' || E'\n'; end;
  j := public.cartao_fatura_fechar(v_cart, v_mes);
  v_tit := (j->>'id')::uuid;
  r := r || case when (j->>'valor')::numeric = 73.34 then 'OK    fecha de novo depois de cancelar' else '<< FALHA refechar ' || j::text end || E'\n';
  execute 'reset role';

  -- pagar a fatura (direto, como faria a baixa): despesas dos gastos nos centros
  select id into v_conta from public.contas_bancarias where empresa = 'ACN' limit 1;
  if v_conta is null then insert into public.contas_bancarias (empresa, apelido) values ('ACN', 'ZZ conta') returning id into v_conta; end if;
  update public.financeiro_titulos set situacao = 'pago', pago_em = date '2026-12-16', pago_conta_id = v_conta, valor_pago = valor, comprovante = 'privado:contas-a-pagar/zz/comprovante.pdf', baixa_por_id = zz where id = v_tit;
  select count(*), coalesce(sum(valor), 0) into qtd, v_valor from public.centro_custo_despesas where titulo_id = v_tit;
  r := r || case when qtd = 4 and v_valor = 73.34 then 'OK    paga a fatura: 4 despesas nos centros somando 73,34 (rateio e estorno)' else '<< FALHA despesas ' || qtd || ' ' || v_valor end || E'\n';
  update public.financeiro_titulos set situacao = 'aberto', pago_em = null, pago_conta_id = null, valor_pago = null, comprovante = null, baixa_por_id = null where id = v_tit;
  r := r || case when not exists (select 1 from public.centro_custo_despesas where titulo_id = v_tit) then 'OK    o estorno da baixa tira as despesas' else '<< FALHA estorno da baixa' end || E'\n';

  -- a nota de compra paga no cartão
  select t.chave into v_chave from public.financeiro_titulos t
   where t.origem = 'nota_sem_parcela' and t.situacao = 'aberto' and t.programado_para is null and not exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave)
   order by t.criado_em desc limit 1;
  select c.id, c.vencedora_id into v_ped, v_cot from public.pcp_pedidos_compra c
   where c.status_compra in ('Comprado', 'Recebido') and c.vencedora_id is not null and coalesce(jsonb_array_length(c.vencedoras), 0) <= 1
     and not exists (select 1 from public.compras_pagamentos g where g.pedido_id = c.id and g.cancelado_em is null)
     and not exists (select 1 from public.compras_entregas_notas l where l.pedido_id = c.id and l.desligada_em is null)
     and exists (select 1 from public.pcp_pedidos_faturamento f where f.pedido_id = c.id and f.status_faturamento <> 'pago')
   order by c.data_criacao desc nulls last limit 1;
  update public.pcp_pedidos_compra set empresa = 'ACN' where id = v_ped;
  insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (v_ped, v_cot, v_chave, 'manual');
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    nota ligada a compra sem cartão segue a pagar' else '<< FALHA sumiu sem cartão' end || E'\n';

  execute 'set local role authenticated';
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'cotacao_id', v_cot, 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', '2026-11-05', 'valor', '80'));
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  r := r || case when not exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto')
    and exists (select 1 from public.financeiro_titulos where chave = v_chave and cancelado_origem = 'cartao') then 'OK    pago no cartão: o título da nota sai sozinho' else '<< FALHA título da nota continua' end || E'\n';
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'cotacao_id', v_cot, 'forma', 'pix', 'anterior_id', j->>'id', 'motivo', 'era pix'));
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    corrigido para pix: o título volta' else '<< FALHA não voltou' end || E'\n';
  j := public.compra_pagamento_gravar(jsonb_build_object('pedido_id', v_ped, 'cotacao_id', v_cot, 'forma', 'credito', 'cartao_id', v_cart, 'dia_compra', '2026-11-05', 'valor', '80', 'anterior_id', j->>'id', 'motivo', 'era cartão'));
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  execute 'reset role';
  select c.id into v_ped2 from public.pcp_pedidos_compra c
   where c.status_compra in ('Comprado', 'Recebido') and c.id <> v_ped and not exists (select 1 from public.compras_pagamentos g where g.pedido_id = c.id and g.cancelado_em is null) limit 1;
  insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (v_ped2, null, v_chave, 'manual') returning id into v_link;
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  r := r || case when exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    nota de duas compras, uma fora do cartão: continua a pagar' else '<< FALHA duas compras' end || E'\n';
  update public.compras_entregas_notas set desligada_em = now(), desligada_motivo = 'teste' where id = v_link;
  execute 'set constraints all immediate';
  execute 'set constraints all deferred';
  r := r || case when not exists (select 1 from public.financeiro_titulos where chave = v_chave and situacao = 'aberto') then 'OK    desligada a outra, sai de novo' else '<< FALHA não saiu' end || E'\n';

  -- pagar a fatura de novembro: o pedido vira pago
  execute 'set local role authenticated';
  j := public.cartao_fatura_fechar(v_cart, date '2026-11-01');
  execute 'reset role';
  update public.financeiro_titulos set situacao = 'pago', pago_em = date '2026-12-16', pago_conta_id = v_conta, valor_pago = valor, comprovante = 'privado:contas-a-pagar/zz/comprovante.pdf', baixa_por_id = zz where id = (j->>'id')::uuid;
  r := r || case when not exists (select 1 from public.pcp_pedidos_faturamento where pedido_id = v_ped and status_faturamento <> 'pago') then 'OK    fatura paga: o pedido vira pago' else '<< FALHA pedido não virou pago' end || E'\n';
  r := r || case when (select count(*) from public.centro_custo_despesas where titulo_id = (j->>'id')::uuid) = 0 then 'OK    compra de pedido não duplica despesa (o centro conta o pedido)' else '<< FALHA despesa de pedido' end || E'\n';

  r := r || case when not has_function_privilege('anon', 'public.cartao_fatura_fechar(uuid,date)', 'execute') and not has_function_privilege('authenticated', 'public.cartao_sincronizar_nota(text)', 'execute')
    then 'OK    a chave pública não fecha fatura, e o resto é interno' else '<< FALHA direitos' end || E'\n';

  update public.auth_usuarios set abas_permitidas = abas_antes, ver_valores = ver_antes, perfil = perfil_antes where id = zz;
  total := (length(r) - length(replace(r, E'\n', '')));
  falhas := (length(r) - length(replace(r, '<< FALHA', ''))) / length('<< FALHA');
  raise exception E'TESTE CARTOES C2: % conferencias, % falha(s)\n%\n--\n%', total, falhas,
    coalesce((select string_agg(l, E'\n') from unnest(string_to_array(r, E'\n')) l where l like '<<%'), 'sem falhas'), r;
end
$teste$;
